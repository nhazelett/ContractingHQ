/* Top Priority live 3D test: loading, materials, characters, camera and the scene runner.
   Everything uses Blender's axes (z is up, characters face -y) so shots copied from Blender keep their numbers. */
var TP = {};
(function () {
  var T = THREE;
  T.Object3D.DEFAULT_UP.set(0, 0, 1);
  T.ColorManagement.enabled = true;

  /* ---------- small maths ---------- */
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var damp = function (a, b, k, dt) { return lerp(a, b, 1 - Math.exp(-k * dt)); };
  var near = function (a, b) { var d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d; };
  var facing = function (from, to) { return Math.atan2(to[0] - from[0], -(to[1] - from[1])); };   // characters face -y at angle 0
  var hex = function (h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2); }); };
  Object.assign(TP, { clamp: clamp, lerp: lerp, smooth: smooth, damp: damp, near: near, facing: facing, hex: hex, rad: function (d) { return d * Math.PI / 180; } });

  /* ---------- assets ---------- */
  function bytes(b64) { var s = atob(b64), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  var A = TP.assets = { sets: {}, tex: {} };
  function gunzip(u8) {
    return new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  function geometry(buf, m) {
    var g = new T.BufferGeometry(), i, q = new Uint16Array(buf, m.p, m.n * 3), p = new Float32Array(m.n * 3);
    for (i = 0; i < q.length; i++) p[i] = q[i] * m.s + m.o[i % 3];
    var c = new Uint8Array(buf, m.c, m.n * 4), col = new Float32Array(m.n * 4);
    for (i = 0; i < c.length; i++) col[i] = i % 4 === 3 ? c[i] / 16 : Math.pow(c[i] / 255, 2.2);
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(buf, m.nr, m.n * 3).slice(), 3, true));
    var ib = new T.InterleavedBuffer(col, 4);
    g.setAttribute('color', new T.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('glow', new T.InterleavedBufferAttribute(ib, 1, 3));
    if (m.uv !== undefined) g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(buf, m.uv, m.n * 2).slice(), 2, true));
    g.setIndex(new T.BufferAttribute(m.i32 ? new Uint32Array(buf, m.i, m.t).slice() : new Uint16Array(buf, m.i, m.t).slice(), 1));
    g.computeBoundingSphere();
    return g;
  }
  function image(src) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = src; }); }
  function texture(im, srgb) {
    var t = new T.Texture(im); t.flipY = false; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  TP.load = async function (progress) {
    var names = Object.keys(TP_GEO), tex = Object.keys(TP_TEX), n = 0, all = names.length + tex.length;
    await Promise.all(names.map(async function (k) {
      var buf = await gunzip(bytes(TP_GEO[k].bin)), meta = TP_GEO[k].meta, set = { meta: meta, geo: {} };
      Object.keys(meta.mesh).forEach(function (id) { set.geo[id] = geometry(buf, meta.mesh[id]); });
      A.sets[k] = set; progress(++n / all);
    }).concat(tex.map(async function (k) {
      A.tex[k] = texture(await image(TP_TEX[k]), k.indexOf('lm_') !== 0); progress(++n / all);
    })));
    TP_GEO = null; TP_TEX = null;
  };

  /* ---------- renderer: Blender's AgX "Punchy" look ---------- */
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('// Apply AgX look',
    'color = pow( max( color, 0.0 ), vec3( TP_CONTRAST ) ); float tpl = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ); color = tpl + TP_SAT * ( color - tpl );'
      .replace('TP_CONTRAST', '1.0').replace('TP_SAT', '1.0'));
  TP.makeRenderer = function (canvas) {
    var r = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.TP_TEST });
    /* a little more colour than the plain film curve gives */
    T.ShaderChunk.tonemapping_fragment = '#if defined( TONE_MAPPING )\n gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );\n float lum = dot( gl_FragColor.rgb, vec3( .2126, .7152, .0722 ) ); gl_FragColor.rgb = clamp( mix( vec3( lum ), gl_FragColor.rgb, 1.16 ), 0., 1. );\n#endif';
    r.toneMapping = T.AgXToneMapping; r.toneMappingExposure = 1.25;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    TP.renderer = r; return r;
  };

  /* ---------- materials ---------- */
  function glowing(m) {
    m.onBeforeCompile = function (s) {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vGlow;');
    };
    return m;
  }
  var M = TP.mat = {
    solid: glowing(new T.MeshLambertMaterial({ vertexColors: true })),
    basic: function (h) { return new T.MeshBasicMaterial({ color: h }); }
  };
  TP.mesh = function (geo, mat, shadow) { var m = new T.Mesh(geo, mat || M.solid); m.castShadow = m.receiveShadow = shadow !== false; return m; };

  /* ---------- boxes and cylinders for props, merged into one mesh ---------- */
  TP.Parts = function () { this.list = []; };
  TP.Parts.prototype = {
    add: function (g, loc, color, rot, glow) {
      g = g.index ? g.toNonIndexed() : g;
      var m = new T.Matrix4().compose(new T.Vector3().fromArray(loc), new T.Quaternion().setFromEuler(new T.Euler((rot || [0])[0], (rot || [0, 0])[1] || 0, (rot || [0, 0, 0])[2] || 0, 'ZYX')), new T.Vector3(1, 1, 1));
      g.applyMatrix4(m); this.list.push([g, hex(color), glow || 0]); return this;
    },
    box: function (size, loc, color, rot, glow) { return this.add(new T.BoxGeometry(size[0], size[1], size[2]), loc, color, rot, glow); },
    cyl: function (r, d, loc, color, rot, r2) { var g = new T.CylinderGeometry(r2 === undefined ? r : r2, r, d, 14); g.rotateX(Math.PI / 2); return this.add(g, loc, color, rot); },
    mesh: function () {
      var n = 0; this.list.forEach(function (x) { n += x[0].attributes.position.count; });
      var p = new Float32Array(n * 3), q = new Float32Array(n * 3), c = new Float32Array(n * 3), e = new Float32Array(n), o = 0;
      this.list.forEach(function (x) {
        var k = x[0].attributes.position.count; p.set(x[0].attributes.position.array, o * 3); q.set(x[0].attributes.normal.array, o * 3);
        for (var i = 0; i < k; i++) { c.set(x[1], (o + i) * 3); e[o + i] = x[2]; } o += k;
      });
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3));
      g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('glow', new T.BufferAttribute(e, 1));
      return TP.mesh(g);
    }
  };

  /* ---------- characters ---------- */
  var FACE = TP.FACE = { neutral: 0, talk: 1, wide: 2, impatient: 3, frustrated: 4, confused: 5, surprised: 6, pleased: 7, blink: 8 };
  var charMats = {};
  /* the soft sheen Blender's surfaces put over dark cloth */
  TP.haze = function (v) { M.solid.emissive.setScalar(v); for (var k in charMats) charMats[k].emissive.setScalar(v); };
  TP.Actor = function (who) {
    var S = A.sets.cast, meta = S.meta.cast[who], self = this;
    var mat = charMats[who] || (charMats[who] = new T.MeshLambertMaterial({ map: A.tex[who], vertexColors: true }));
    this.who = who; this.nodes = []; this.meta = meta;
    meta.nodes.forEach(function (n, i) {
      var o = new T.Object3D(); o.rotation.order = 'ZYX'; o.position.fromArray(n.at); o.rotation.set(n.r[0], n.r[1], n.r[2], 'ZYX'); o.userData.rest = n.r;
      if (n.m) o.add(TP.mesh(S.geo[n.m], mat));
      if (n.p >= 0) self.nodes[n.p].add(o); self.nodes[i] = o;
    });
    var by = function (re) { return meta.nodes.map(function (n, i) { return re.test(n.n) ? self.nodes[i] : null; }).filter(Boolean); };
    this.root = this.nodes[0]; this.body = by(/_body$/)[0] || this.root; this.head = by(/_head$/)[0]; this.legs = by(/_hip$/); this.arms = by(/_sh$/); this.tail = by(/_tail$/)[0];
    this.scale = meta.scale; this.root.scale.setScalar(meta.scale); this.height = who === 'raccoon' ? 2.2 : who === 'squirrel' ? .6 : 2.25 * meta.scale;
    if (meta.faces.length) {
      var f = meta.face, h = f.size / 2, g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([-h, f.y, f.z - h, h, f.y, f.z - h, h, f.y, f.z + h, -h, f.y, f.z + h], 3));
      g.setAttribute('normal', new T.Float32BufferAttribute([0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0], 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(8), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(12).fill(1), 3));
      this.face = new T.Mesh(g, mat); this.face.receiveShadow = true; this.head.add(this.face);
    }
    this.mood = 0; this.shown = -1; this.talking = 0; this.blinkIn = 1 + Math.random() * 3; this.clock = Math.random() * 9;
    this.yaw = 0; this.yawTo = 0; this.speed = 0; this.phase = 0; this.hx = this.hz = 0; this.look = [0, 0]; this.pose = [[0, 0, 0], [0, 0, 0]]; this.legPose = null; this.bob = 0; this.manual = false;
    this.setFace(0);
  };
  TP.Actor.prototype = {
    setFace: function (i) {
      if (!this.face || i === this.shown) return; this.shown = i;
      var r = this.meta.faces[Math.min(i, this.meta.faces.length - 1)], u = this.face.geometry.attributes.uv;
      u.setXY(0, r[0], r[1] + r[3]); u.setXY(1, r[0] + r[2], r[1] + r[3]); u.setXY(2, r[0] + r[2], r[1]); u.setXY(3, r[0], r[1]); u.needsUpdate = true;
    },
    at: function (x, y, yaw) { this.trip = (this.trip || 0) + 1; this.speed = 0; this.root.position.set(x, y, 0); if (yaw !== undefined) { this.yaw = this.yawTo = yaw; this.root.rotation.z = yaw; } return this; },
    get xy() { return [this.root.position.x, this.root.position.y]; },
    turnTo: function (p) { this.yawTo = facing(this.xy, p.root ? p.xy : p); return this; },
    feel: function (name) { this.mood = FACE[name]; return this; },
    /* arm poses in degrees; a negative first number swings the arm forward */
    armsTo: function (l, r) { if (l) this.pose[0] = l; if (r) this.pose[1] = r; return this; },
    rest: function () { this.pose = [[0, 0, 0], [0, 0, 0]]; this.look = [0, 0]; return this; },
    snap: function () { for (var i = 0; i < 40; i++) this.update(.05); return this; },
    update: function (dt) {
      this.clock += dt; if (this.manual) return;
      this.yawTo = near(this.yaw, this.yawTo); this.yaw = damp(this.yaw, this.yawTo, 9, dt); this.root.rotation.z = this.yaw;
      var w = clamp(this.speed / 1.4, 0, 1), short = this.who === 'raccoon'; this.gait = damp(this.gait || 0, w, 12, dt);
      this.phase += this.speed * dt * (short ? 4.1 : 3.1);
      var s = Math.sin(this.phase), a = this.gait * (short ? .75 : .58), k = Math.PI / 180, self = this;
      this.legs.forEach(function (l, i) { l.rotation.x = self.legPose !== null ? self.legPose * k : (i ? -s : s) * a; });
      this.arms.forEach(function (m, i) {
        var p = self.pose[i], q = m.userData.q || (m.userData.q = [0, 0, 0]);
        for (var j = 0; j < 3; j++) q[j] = damp(q[j], p[j] * k, 9, dt);
        var free = Math.abs(p[0]) < 1 ? 1 : 0; m.rotation.set(q[0] + free * (i ? s : -s) * a * .8, q[1], q[2]);
      });
      this.bob = Math.abs(Math.cos(this.phase)) * .07 * this.gait; if (this.body !== this.root) this.body.position.z = this.bob + Math.sin(this.clock * 1.9) * .004;
      if (this.body !== this.root) this.body.rotation.x = damp(this.body.rotation.x, this.gait * .06, 8, dt);
      if (this.head) { this.hx = damp(this.hx, this.look[0] * k, 8, dt); this.hz = damp(this.hz, this.look[1] * k, 8, dt); this.head.rotation.set(this.hx, 0, this.hz); }
      if (this.tail) this.tail.rotation.z = Math.sin(this.clock * 2.4) * .2;
      this.blinkIn -= dt; if (this.blinkIn < -.12) this.blinkIn = 2 + Math.random() * 3.5;
      this.setFace(this.talking > 0 ? (this.clock * 7 % 1 < .5 ? FACE.talk : (this.mood || FACE.wide)) : this.blinkIn < 0 ? FACE.blink : this.mood);
      if (this.talking > 0) this.talking -= dt;
    }
  };

  /* ---------- camera: Blender lens numbers, sized for a tall phone frame ---------- */
  var cam = TP.camera = new T.PerspectiveCamera(60, 9 / 16, .1, 500);
  TP.cam = { p: [0, 0, 5], t: [0, 0, 0], l: 30, move: null, nudge: [0, 0] };
  TP.setCam = function (p, t, l) { var c = TP.cam; c.p = p.slice(); c.t = t.slice(); if (l) c.l = l; c.move = null; };
  TP.applyCam = function (dt) {
    var c = TP.cam, m = c.move;
    if (m) { m.k = Math.min(1, m.k + dt / m.d); var e = m.ease ? smooth(m.k) : m.k; for (var i = 0; i < 3; i++) { c.p[i] = lerp(m.a.p[i], m.b.p[i], e); c.t[i] = lerp(m.a.t[i], m.b.t[i], e); } c.l = lerp(m.a.l, m.b.l, e); if (m.k >= 1) c.move = null; }
    var v = 2 * Math.atan(18 / c.l), asp = cam.aspect, want = 9 / 16;
    cam.fov = (asp < want ? 2 * Math.atan(Math.tan(v / 2) * want / asp) : v) * 180 / Math.PI;
    var d = new T.Vector3().fromArray(c.p).sub(new T.Vector3().fromArray(c.t));
    if (c.nudge[0] || c.nudge[1]) { var sph = Math.hypot(d.x, d.y), r = d.length(), az = Math.atan2(d.y, d.x) + c.nudge[0], el = clamp(Math.atan2(d.z, sph) + c.nudge[1], .05, 1.35); d.set(Math.cos(az) * Math.cos(el) * r, Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r); }
    cam.position.fromArray(c.t).add(d); cam.up.set(0, 0, 1); cam.lookAt(c.t[0], c.t[1], c.t[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  };

  /* ---------- scene runner: a scene is a generator that yields waits, moves, lists of them, or other scenes ---------- */
  function Task(gen) { this.stack = [gen]; this.cur = null; this.done = false; }
  function wrap(x) {
    if (typeof x === 'number') return { left: x, update: function (dt) { this.left -= dt; return this.left <= 0; } };
    if (Array.isArray(x)) { var l = x.map(wrap); return { update: function (dt) { l = l.filter(function (i) { return !i.update(dt); }); return !l.length; } }; }
    if (x && typeof x.next === 'function') return new Task(x);
    return x;
  }
  Task.prototype.update = function (dt) {
    for (var guard = 0; guard < 200; guard++) {
      if (this.cur) { if (!this.cur.update(dt)) return false; this.cur = null; dt = 0; }
      var r = this.stack[0].next(); if (r.done) { this.done = true; return true; }
      this.cur = r.value === undefined ? null : wrap(r.value);
    }
    return false;
  };
  TP.play = function (gen, then) { TP.scene = { task: new Task(gen), then: then, side: [] }; };
  TP.spawn = function (gen) { if (TP.scene) TP.scene.side.push(wrap(gen)); };
  TP.stepScene = function (dt) {
    var s = TP.scene; if (!s) return;
    s.side = s.side.filter(function (t) { return !t.update(dt); });
    if (s.task.update(dt) && TP.scene === s) { TP.scene = null; if (s.then) s.then(); }
  };
  TP.skipScene = function () { TP.skipping = true; for (var i = 0, was = TP.scene; was && TP.scene === was && i < 4000; i++) { TP.stepScene(.1); TP.tickActors(.1); TP.applyCam(.1); } TP.skipping = false; };

  /* ---------- the kit: moves any scene can use ---------- */
  TP.kit = {
    tween: function (d, fn, ease) { var t = 0; return { update: function (dt) { t = Math.min(1, t + dt / d); fn(ease === false ? t : smooth(t)); return t >= 1; } }; },
    cut: function (p, t, l) { TP.setCam(p, t, l || TP.cam.l); },
    /* start a camera move and carry on; the scene does not wait for it */
    move: function (p, t, d, l, linear) { var c = TP.cam; c.move = { a: { p: c.p.slice(), t: c.t.slice(), l: c.l }, b: { p: p, t: t, l: l || c.l }, d: d, k: 0, ease: !linear }; },
    walk: function (a, pts, speed) {
      var i = 0, trip = null; pts = pts.slice(); speed = speed || 2.2;
      return { update: function (dt) {
        if (trip === null) trip = a.trip; if (trip !== a.trip) return true;   // moved by a cut: this walk is over
        var go = speed * dt, p = a.root.position;
        while (i < pts.length) {
          var dx = pts[i][0] - p.x, dy = pts[i][1] - p.y, d = Math.hypot(dx, dy);
          if (d > .02) a.yawTo = Math.atan2(dx, -dy);
          if (d > go) { p.x += dx / d * go; p.y += dy / d * go; a.speed = speed; return false; }
          p.x = pts[i][0]; p.y = pts[i][1]; go -= d; i++;
        }
        a.speed = 0; return true;
      } };
    },
    keys: function (track, f) {   // [[frame, value or list], ...] eased between keys, like Blender's default curves
      if (f <= track[0][0]) return track[0][1];
      for (var i = 1; i < track.length; i++) if (f <= track[i][0]) {
        var a = track[i - 1], b = track[i], t = smooth((f - a[0]) / (b[0] - a[0]));
        return Array.isArray(a[1]) ? a[1].map(function (v, j) { return lerp(v, b[1][j], t); }) : lerp(a[1], b[1], t);
      }
      return track[track.length - 1][1];
    }
  };
})();
