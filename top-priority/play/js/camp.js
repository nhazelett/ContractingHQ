/* The camp: ground, sky, time of day, every upgrade layer, the props for day 1, and the map used for walking. */
(function () {
  var T = THREE, W = TP.camp = { on: {}, layers: {}, time: .3, props: {}, actors: [], blocks: {} };
  var lerp = TP.lerp, clamp = TP.clamp, hex = TP.hex;
  var scene = W.scene = new T.Scene();

  /* time of day: sun height and side, colours, light levels. 0 is dawn, 1 is night. */
  var DAY = [
    { t: 0,   sun: [.95, -.25, .3], c: '#ffc58a', i: 5.2, sky: '#4f97de', hor: '#ffd3a0', gnd: '#b58d62', h: 1.0, e: 1.2 },
    { t: .22, sun: [.55, -.72, .72], c: '#ffe6bd', i: 6.4, sky: '#1f7de0', hor: '#cfe6f5', gnd: '#c39b69', h: 1.35, e: 1.2 },
    { t: .5,  sun: [-.3, -.72, .82], c: '#ffeccb', i: 6.6, sky: '#1a78dc', hor: '#cfe6f5', gnd: '#c39b69', h: 1.4, e: 1.2 },
    { t: .74, sun: [-.95, -.42, .36], c: '#ffa95c', i: 6, sky: '#3f74c8', hor: '#ffc58c', gnd: '#a87850', h: 1.0, e: 1.2 },
    { t: .86, sun: [-1, -.3, .13], c: '#ff8a4a', i: 3.4, sky: '#39477f', hor: '#f28a5c', gnd: '#6b4a4a', h: .75, e: 1.25 },
    { t: 1,   sun: [.45, -.6, .7], c: '#86a8ff', i: 1.0, sky: '#070d22', hor: '#1d2c52', gnd: '#1b2136', h: .5, e: 1.35 }
  ].map(function (k) { ['c', 'sky', 'hor', 'gnd'].forEach(function (n) { k[n] = hex(k[n]); }); return k; });
  function mix(a, b, t) { return a.map(function (v, i) { return lerp(v, b[i], t); }); }

  /* one tileable patch of soft noise, read twice by the sky to make thin cloud */
  function cloudTex(T) {
    var N = 256, d = new Uint8Array(N * N * 4), seed = 11, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, g = [8, 16, 32, 64].map(function (n) { var a = new Float32Array(n * n); for (var i = 0; i < n * n; i++) a[i] = rnd(); return { n: n, a: a }; });
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) { var v = 0, k = .52; g.forEach(function (o) { var u = x / N * o.n, w = y / N * o.n, i = u | 0, j = w | 0, fx = u - i, fy = w - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); var i1 = (i + 1) % o.n, j1 = (j + 1) % o.n; v += k * ((o.a[j * o.n + i] * (1 - fx) + o.a[j * o.n + i1] * fx) * (1 - fy) + (o.a[j1 * o.n + i] * (1 - fx) + o.a[j1 * o.n + i1] * fx) * fy); k *= .5; }); var p = (y * N + x) * 4; d[p] = d[p + 1] = d[p + 2] = Math.min(255, v * 262); d[p + 3] = 255; }
    var t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  /* stones and dry scrub over the open sand, all drawn in two calls. Nothing sits where people or trucks go */
  function scatter(T) {
    var seed = 23, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), col = new T.Color();
    function clear(x, y, far) { if (Math.abs(x) < 3.2 && y > -40 && y < 31) return false; if (Math.abs(y - 6.2) < 1.5 && Math.abs(x) < 15) return false; if (y > 29 && y < 72 && x > -62 && x < 62) return false; if (!far) return true; return x < -17 || x > 17 || y < -11 || y > 72; }
    function lay(geo, n, area, size, cols, lie, far) {
      var m = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ flatShading: true }), n); for (var i = 0; i < n; i++) { var x, y, k = 0; do { x = area[0] + rnd() * (area[1] - area[0]); y = area[2] + rnd() * (area[3] - area[2]); } while (!clear(x, y, far) && k++ < 40); var s = size[0] + Math.pow(rnd(), 3) * (size[1] - size[0]); E.set(lie ? 0 : rnd() * 3, 0, rnd() * 6.3); Q.setFromEuler(E); M.compose(new T.Vector3(x, y, lie ? 0 : s * .12), Q, new T.Vector3(s, s * (.7 + rnd() * .5), s * (lie ? .8 + rnd() * .5 : .55))); m.setMatrixAt(i, M); m.setColorAt(i, col.set(cols[rnd() * cols.length | 0])); }
      m.receiveShadow = true; m.castShadow = lie; m.frustumCulled = false; W.scene.add(m); return m;
    }
    var stone = new T.IcosahedronGeometry(1, 0); lay(stone, 700, [-17, 17, -12, 30], [.025, .1], ['#b08d62', '#c7a477', '#9b7b56', '#d3b58a'], false); lay(stone, 420, [-46, 46, -58, 52], [.05, .42], ['#a9875d', '#b8935f', '#97774f'], false, true);
    var P = [], N = []; for (var b = 0; b < 9; b++) { var a = b / 9 * 6.283 + .3 * Math.sin(b * 3), h = .55 + .35 * Math.sin(b * 5 + 1), o = .32 + .14 * Math.cos(b * 7), c = Math.cos(a), s = Math.sin(a), w = .035; P.push(c * .05 - s * w, s * .05 + c * w, 0, c * .05 + s * w, s * .05 - c * w, 0, c * o, s * o, h, c * .05 + s * w, s * .05 - c * w, 0, c * .05 - s * w, s * .05 + c * w, 0, c * o, s * o, h); for (var q = 0; q < 6; q++) N.push(c * .3, s * .3, .9); }
    var tuft = new T.BufferGeometry(); tuft.setAttribute('position', new T.Float32BufferAttribute(P, 3)); tuft.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); var u = lay(tuft, 420, [-48, 48, -58, 50], [.35, 1.15], ['#8d8a55', '#a3975f', '#7d7a4c', '#b3a06a'], true, true); u.material.flatShading = false;
  }

  /* low, broken ridges on the horizon */
  function ridges(T) {
    var P = [], C = [], N = 132, R = [118, 128, 140, 156], H = [0, 1, .92, 0], tan = new T.Color('#b5916a'), sand = new T.Color('#c9a77c'), k = new T.Color();
    function at(i, j) { var a = (i % N) / N * Math.PI * 2, n = 5.5 + 4.5 * Math.sin(a * 5 + 1) + 3 * Math.sin(a * 11 + 2.2) + 1.6 * Math.sin(a * 23) + 1.3 * Math.sin(a * 47 + j * 2), r = R[j] + 5 * Math.sin(a * 17 + j) ; return [Math.cos(a) * r, 11 + Math.sin(a) * r, j === 0 || j === 3 ? -1 : Math.max(-1, Math.min(7.4, n) * H[j])]; }
    for (var i = 0; i < N; i++) for (var j = 0; j < 3; j++) [[i, j], [i, j + 1], [i + 1, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].forEach(function (q) { var p = at(q[0], q[1]); P.push(p[0], p[1], p[2]); k.copy(sand).lerp(tan, Math.max(0, p[2]) / 9.5); C.push(k.r, k.g, k.b); });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  }
  W.build = function () {
    var S = TP.assets.sets.camp;
    /* sky dome */
    W.skyU = { top: { value: new T.Color() }, hor: { value: new T.Color() }, star: { value: 0 }, sun: { value: new T.Vector3(0, 0, 1) }, glow: { value: new T.Color() }, lit: { value: new T.Color() }, time: { value: 0 }, fluff: { value: cloudTex(T) } };
    var sky = new T.Mesh(new T.SphereGeometry(300, 24, 14), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: W.skyU,
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'varying vec3 d; uniform vec3 top, hor, sun, glow, lit; uniform float star, time; uniform sampler2D fluff; float h(vec3 p){ return fract(sin(dot(p, vec3(12.99,78.23,37.72)))*43758.5); } void main(){ vec3 n = normalize(d); float k = pow(clamp(n.z*1.9,0.,1.),.7); vec3 c = mix(hor, top, k); vec3 g = floor(n*90.); float s = step(.9965, h(g)) * smoothstep(.55, .0, length(fract(n*90.)-.5)); c += s * star * smoothstep(.05,.3,n.z); float a = max(dot(n, sun), 0.); c += glow * (pow(a, 7.) * .22 + pow(a, 90.) * .5 + smoothstep(.9991, .9995, a) * 5.); vec2 q = n.xy / (max(n.z, 0.) + .16); float w = texture2D(fluff, q * .07 + time * .0006).r * .62 + texture2D(fluff, q * .19 - time * .0009).r * .38; float m = smoothstep(.46, .72, w) * smoothstep(.015, .16, n.z); c = mix(c, lit + glow * pow(a, 5.) * .35, m * .8); gl_FragColor = vec4(c,1.); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' }));
    sky.rotation.x = 0; W.sky = sky; scene.add(sky);
    scene.fog = new T.Fog(0xffffff, 60, 230);

    /* sand, with a little grain so it doesn't read as a flat sheet */
    var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d'), i, seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512);
    for (i = 0; i < 26; i++) { var r = 40 + rnd() * 90, px = rnd() * 512, py = rnd() * 512, d = rnd() < .5; [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]].forEach(function (o) { var g = x.createRadialGradient(px + o[0], py + o[1], 0, px + o[0], py + o[1], r); g.addColorStop(0, d ? 'rgba(150,120,84,.07)' : 'rgba(255,246,224,.16)'); g.addColorStop(1, 'rgba(200,170,130,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); }); }
    for (i = 0; i < 1500; i++) { x.fillStyle = rnd() < .6 ? 'rgba(120,92,60,' + (.08 + rnd() * .2) + ')' : 'rgba(255,250,235,.5)'; var s = rnd() * 1.8 + .5; x.fillRect(rnd() * 512, rnd() * 512, s, s * .7); }
    var tx = new T.CanvasTexture(c); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(36, 36); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
    var sand = hex('#deb47c'), ground = new T.Mesh(new T.PlaneGeometry(420, 420), new T.MeshLambertMaterial({ color: new T.Color(sand[0], sand[1], sand[2]), map: tx }));
    ground.receiveShadow = true; scene.add(ground);

    /* soft contact shadows under everything that is standing, redrawn when an upgrade lands */
    var k = W.contact = document.createElement('canvas'); k.width = 256; k.height = 340; W.contactTex = new T.CanvasTexture(k);
    var cp = new T.Mesh(new T.PlaneGeometry(32, 42.5), new T.MeshBasicMaterial({ map: W.contactTex, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    cp.position.set(0, 12.25, .046); cp.renderOrder = 1; scene.add(cp);

    var base = TP.mesh(S.geo.base); scene.add(base);
    scene.add(W.ridges = ridges(T));
    W.cracks = TP.mesh(S.geo.cracks, null, false); scene.add(W.cracks);
    Object.keys(S.meta.layers).forEach(function (n) {
      if (n === 'base') return;
      var g = new T.Group(), L = S.meta.layers[n]; g.visible = false;
      g.parts = L.parts.map(function (id) { var m = TP.mesh(S.geo[id]), p = new T.Group(); p.position.fromArray(S.meta.mesh[id].at); p.add(m); g.add(p); return p; });
      if (n === 'runway') g.parts.forEach(function (p) { p.children[0].castShadow = false; });
      scene.add(g); W.layers[n] = { group: g, parts: g.parts, foot: L.foot };
    });
    W.foot = S.meta.layers.base.foot;
    W.layers.shade.parts.forEach(function (p) { p.children[0].material = p.children[0].material.clone(); });
    /* the three vehicles: wheels turn about their own axles */
    W.cars = {}; [['car', .35, 1.9, 4.6], ['van', .36, 2, 4.9], ['truck', .5, 2.1, 5.5]].forEach(function (v) {
      var L = W.layers['veh_' + v[0]], wheels = L.parts.slice(1); wheels.forEach(function (p) { p.position.z = v[1]; p.children[0].position.z = -v[1]; });
      W.cars[v[0]] = { group: L.group, wheels: wheels, r: v[1], w: v[2], l: v[3], name: v[0] };
    });

    /* one jet, one sweeper: cloned here. The twelve jets park in two rows on the ramp north of the wall */
    function twin(n, count) { var m = W.layers[n].parts[0].children[0], out = []; for (var i = 0; i < count; i++) { var g = new T.Group(); g.add(new T.Mesh(m.geometry, m.material)); g.children[0].castShadow = g.children[0].receiveShadow = true; g.visible = false; scene.add(g); out.push(g); } return out; }
    W.jets = twin('jet', 12); W.sweepers = twin('sweeper', 2); W.cargo = twin('cargo', 1)[0];
    /* the CONTRACTING sign on the office */
    var sg = new T.Mesh(new T.PlaneGeometry(2.8, .7), new T.MeshLambertMaterial({ map: TP.assets.tex.sign, transparent: true, alphaTest: .4 }));
    var uv = sg.geometry.attributes.uv; for (i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    sg.rotation.x = Math.PI / 2; sg.position.set(-5.4, -4.465, 2.15); scene.add(sg);

    /* the legal office: one more unit of the kind people live in, with its own sign on the roof */
    var lg = W.legal = new T.Group(), unit = W.layers.housing.parts[0].children[0], lm = unit.material.clone(); lm.color.set('#d9e2f2'); var lu = new T.Mesh(unit.geometry, lm); lu.castShadow = lu.receiveShadow = true; lg.add(lu, new TP.Parts().box([.07, .07, .8], [-.85, -1.5, 2.8], '#5a3a22').box([.07, .07, .8], [.85, -1.5, 2.8], '#5a3a22').box([2.3, .07, .72], [0, -1.56, 3.02], '#7a4420').mesh());
    function board(w, h, px, draw) { var cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round(px * h / w); draw(cv.getContext('2d'), cv.width, cv.height); var t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: t })); m.rotation.x = Math.PI / 2; lg.add(m); return m; }
    function scales(q, x, y, r) { q.strokeStyle = q.fillStyle = '#120a06'; q.lineWidth = r * .16; q.lineCap = 'round'; q.beginPath(); q.moveTo(x, y - r); q.lineTo(x, y + r * .85); q.moveTo(x - r * .5, y + r * .9); q.lineTo(x + r * .5, y + r * .9); q.moveTo(x - r * .85, y - r * .62); q.lineTo(x + r * .85, y - r * .62); q.stroke(); [-1, 1].forEach(function (k) { var a = x + k * r * .85; q.lineWidth = r * .07; q.beginPath(); q.moveTo(a, y - r * .62); q.lineTo(a - r * .38, y + r * .15); q.moveTo(a, y - r * .62); q.lineTo(a + r * .38, y + r * .15); q.stroke(); q.beginPath(); q.arc(a, y + r * .15, r * .44, 0, Math.PI); q.fill(); }); }
    board(2.16, .58, 768, function (q, w, h) { q.fillStyle = '#120a06'; q.fillRect(0, 0, w, h); q.fillStyle = '#fdf0dc'; q.fillRect(9, 9, w - 18, h - 18); scales(q, 118, h / 2, 62); q.fillStyle = '#120a06'; q.font = '900 158px "Arial Black", "Archivo Black", Arial, sans-serif'; q.textBaseline = 'middle'; q.textAlign = 'center'; q.fillText('LEGAL', w * .61, h * .54, w - 270); }).position.set(0, -1.6, 3.02);
    board(.5, .42, 160, function (q, w, h) { q.fillStyle = '#fdf0dc'; q.fillRect(0, 0, w, h); q.strokeStyle = '#120a06'; q.lineWidth = 8; q.strokeRect(4, 4, w - 8, h - 8); scales(q, w / 2, h / 2, 44); }).position.set(.09, -1.6, 1.94);
    lg.position.set(12.7, 27.6, 0); scene.add(lg); W.foot = W.foot.concat([[11.35, 25.75, 14.05, 29.3], [13, 25.45, 14.25, 25.8]]);

    /* lights: sun or moon, sky fill, three tower lamps, the office door */
    var sun = W.sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .04; sun.shadow.bias = -.0008; scene.add(sun, sun.target);
    W.hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1); W.hemi.position.set(0, 0, 1); scene.add(W.hemi);
    W.towers = [[14, -2.2, 5.6], [-13.4, 4.6, 5.6], [8, 17.2, 5.6]].map(function (p) { var l = new T.PointLight(hex2('#ffdf9e'), 0, 30, 1.5); l.position.fromArray(p); scene.add(l); return l; });
    W.door = new T.PointLight(hex2('#ffc777'), 0, 9, 1.6); W.door.position.set(-3.3, -5.4, 2.3); scene.add(W.door);

    /* lit doorways on the tents and housing, one material per row so rows can come on in turn */
    W.rows = [0, 1, 2].map(function () { return new T.MeshBasicMaterial({ color: 0x000000 }); }); W.rowGlow = [0, 0, 0];
    W.tentDoors = new T.Group();
    for (i = 0; i < 9; i++) { var dm = new T.Mesh(new T.PlaneGeometry(.62, 1.14), W.rows[i / 3 | 0]); dm.rotation.x = Math.PI / 2; dm.position.set(-12.2 + (i % 3) * 3.3, 16 + (i / 3 | 0) * 4.2 - 2.335, .6); W.tentDoors.add(dm); }
    scene.add(W.tentDoors);
    /* and the windows of the housing units that replace the tents */
    W.houseWin = new T.Group(); W.winMat = [0, 1, 2].map(function () { return new T.MeshBasicMaterial({ color: 0x000000 }); });
    for (i = 0; i < 9; i++) { var wm = new T.Mesh(new T.PlaneGeometry(.7, .5), W.winMat[i / 3 | 0]); wm.rotation.x = Math.PI / 2; wm.position.set(-12.2 + (i % 3) * 3.3 - .62, 16 + (i / 3 | 0) * 4.2 - 1.802, 1.45); W.houseWin.add(wm); }
    W.houseWin.visible = false; scene.add(W.houseWin);

    makeProps(); makeDust(); scatter(T);
    W.set('tents', true); W.set('field', true); W.set('wpoint', true); W.set('oldclinic', true); W.set('fieldold', true); W.refresh(); W.setTime(.22);
  };
  function hex2(h) { return new T.Color(h); }

  W.setTime = function (t) {
    W.time = t; var i = 1; while (i < DAY.length - 1 && t > DAY[i].t) i++;
    var a = DAY[i - 1], b = DAY[i], k = clamp((t - a.t) / (b.t - a.t), 0, 1), s = mix(a.sun, b.sun, k), dark = clamp((t - .78) / .16, 0, 1);
    W.sunDir = new T.Vector3().fromArray(s).normalize(); W.sun.color.setRGB.apply(W.sun.color, mix(a.c, b.c, k)); W.sun.intensity = lerp(a.i, b.i, k);
    var sky = mix(a.sky, b.sky, k), hor = mix(a.hor, b.hor, k);
    W.skyU.top.value.setRGB(sky[0], sky[1], sky[2]); W.skyU.hor.value.setRGB(hor[0], hor[1], hor[2]); W.skyU.star.value = clamp((t - .88) / .12, 0, 1);
    scene.fog.color.setRGB(hor[0], hor[1], hor[2]); W.hemi.color.setRGB.apply(W.hemi.color, mix(sky, [1, 1, 1], .35 * (1 - dark))); W.hemi.groundColor.setRGB.apply(W.hemi.groundColor, mix(a.gnd, b.gnd, k)); W.hemi.intensity = lerp(a.h, b.h, k) * 1.25;
    W.skyU.sun.value.copy(W.sunDir); W.skyU.glow.value.setRGB.apply(W.skyU.glow.value, mix(a.c, b.c, k)).multiplyScalar(lerp(1, .12, dark)); W.skyU.lit.value.setRGB.apply(W.skyU.lit.value, mix(mix(hor, [1, 1, 1], .55 * (1 - dark)), mix(a.c, b.c, k), .35)).multiplyScalar(lerp(1.05, .5, dark));
    W.dark = dark; W.exposure = lerp(a.e, b.e, k); W.lights();
  };
  W.lights = function () {
    var p = W.on.power ? W.dark : 0;
    W.towers.forEach(function (l, i) { l.intensity = 95 * p * (W.rowGlow[i] !== undefined && W.forceRows ? W.rowGlow[i] : 1); });
    W.door.intensity = W.on.power ? 22 * W.dark : 5 * W.dark;
    W.winMat.forEach(function (m, i) { var g = p * (W.forceRows ? W.rowGlow[i] : 1), d = (1 - g) * (1 - W.dark * .9); m.color.setRGB(.03 * d + 1.6 * g, .06 * d + 1.0 * g, .09 * d + .42 * g); });
    W.rows.forEach(function (m, i) { var g = p * (W.forceRows ? W.rowGlow[i] : 1); m.color.setRGB(.33 * (1 - g) * (1 - W.dark * .9) + 1.7 * g, .27 * (1 - g) * (1 - W.dark * .9) + 1.05 * g, .16 * (1 - g) * (1 - W.dark * .9) + .42 * g); });
  };

  /* ---------- upgrades ---------- */
  /* the bunkers part way through: n of their twelve pieces are standing. 0 goes back to all or nothing */
  W.site = function (n) { var L = W.layers.bunkers, order = [0, 6, 1, 7, 2, 8, 3, 9, 4, 10, 5, 11]; n = W.on.bunkers ? 0 : n; L.group.visible = !!(n || W.on.bunkers); L.parts.forEach(function (p, i) { p.scale.set(1, 1, 1); p.visible = !n || order.indexOf(i) < n; }); };
  W.setJets = function (n) { W.jets.forEach(function (g, i) { g.visible = i < n; g.position.set(-10.5 + (i % 6) * 4.2, i < 6 ? 41 : 49, .05); g.rotation.set(0, 0, 0); g.children[0].rotation.x = 0; }); };
  W.set = function (n, on) {
    W.on[n] = on; if (W.layers[n]) W.layers[n].group.visible = on;
    if (n === 'tents') W.tentDoors.visible = on; if (n === 'housing') W.houseWin.visible = on; if (n === 'runway') { W.cracks.visible = !on; W.layers.fieldold.group.visible = !on; }
    if (W.layers[n]) W.layers[n].parts.forEach(function (p) { p.scale.set(1, 1, 1); p.visible = true; });
  };
  /* a sail goes see-through while you walk under it, so you never lose yourself */
  W.fadeSails = function (p, dt) {
    if (!W.on.shade) return; W.layers.shade.parts.forEach(function (q) { var m = q.children[0].material, y = q.position.y, want = p && Math.abs(p[0]) < 3.2 && y > p[1] - 4.2 && y < p[1] + 1.4 ? .22 : 1, o = p ? TP.damp(m.opacity, want, 8, dt) : 1; if (Math.abs(o - m.opacity) < .001 && o === want) return; m.opacity = Math.abs(o - want) < .01 ? want : o; if (m.transparent !== m.opacity < 1) { m.transparent = m.opacity < 1; m.depthWrite = !m.transparent; m.needsUpdate = true; } });
  };
  /* park a vehicle, or take it away with no position */
  W.park = function (n, x, y, rz) {
    var v = W.cars[n]; delete W.blocks['veh_' + n]; v.group.visible = x !== undefined; if (x === undefined) return v; v.group.position.set(x, y, 0); v.group.rotation.z = rz || 0;
    var side = Math.abs(Math.sin(rz || 0)) > .7, a = (side ? v.l : v.w) / 2, b = (side ? v.w : v.l) / 2; W.blocks['veh_' + n] = [x - a, y - b, x + a, y + b]; return v;
  };
  /* build an upgrade up out of the ground, piece by piece */
  W.pop = function (n, gap, onPiece) {
    W.set(n, true); W.refresh(); var ps = W.layers[n].parts, t = 0, said = -1; gap = gap || .12; ps.forEach(function (p) { p.scale.set(.001, .001, .001); });
    return { update: function (dt) { t += dt; var done = true; ps.forEach(function (p, i) { var k = clamp((t - i * gap) / .42, 0, 1); p.visible = k > 0; if (k < 1) done = false; if (k > 0 && i > said) { said = i; if (onPiece) onPiece(p); if (!TP.skipping) TP.sound('thunk', i); }
      var b = k < .65 ? TP.smooth(k / .65) * 1.12 : lerp(1.12, 1, TP.smooth((k - .65) / .35)); p.scale.set(lerp(.7, 1, TP.smooth(k)) || .001, lerp(.7, 1, TP.smooth(k)) || .001, Math.max(.001, b)); }); if (n === 'housing') W.houseWin.visible = done; return done; } };
  };
  /* take a layer down, piece by piece */
  W.unpop = function (n, gap, onPiece) {
    var ps = W.layers[n].parts, t = 0, said = -1; return { update: function (dt) { t += dt; var done = true; ps.forEach(function (p, i) { var k = clamp((t - i * gap) / .4, 0, 1); if (k < 1) done = false; if (k > 0 && i > said) { said = i; if (onPiece) onPiece(p); } p.scale.set(1 + .06 * TP.smooth(k), 1 + .06 * TP.smooth(k), Math.max(.001, 1 - TP.smooth(k))); }); if (done) W.set(n, false); return done; } };
  };
  W.refresh = function () {
    var rects = W.foot.slice(); Object.keys(W.layers).forEach(function (n) { if (W.on[n]) rects = rects.concat(W.layers[n].foot); });
    Object.keys(W.blocks).forEach(function (n) { rects.push(W.blocks[n]); });
    var x = W.contact.getContext('2d'), s = 8; x.clearRect(0, 0, 256, 340);
    for (var g = 5; g >= 0; g--) { x.fillStyle = 'rgba(58,34,20,.085)'; x.beginPath(); rects.forEach(function (r) { if (r[2] - r[0] < .12) return; var o = g * .13; x.rect((r[0] + 16 - o) * s, 340 - (r[3] + 9 + o) * s, (r[2] - r[0] + 2 * o) * s, (r[3] - r[1] + 2 * o) * s); }); x.fill('nonzero'); }
    W.contactTex.needsUpdate = true;
    /* walking map: half-metre cells */
    var N = W.nav = { w: 62, h: 84, x: -15.5, y: -9, c: new Uint8Array(62 * 84) }, i, j;
    for (i = 0; i < N.w; i++) for (j = 0; j < N.h; j++) { var px = N.x + i * .5 + .25, py = N.y + j * .5 + .25; if (px < -14.6 || px > 14.6 || py < -7.6 || py > 32.1) N.c[j * N.w + i] = 1; }
    rects.forEach(function (r) { if (r[2] - r[0] < .12 && r[3] - r[1] < .12) return; var m = .28; for (i = Math.max(0, Math.floor((r[0] - m - N.x) * 2)); i <= Math.min(N.w - 1, Math.floor((r[2] + m - N.x) * 2)); i++) for (j = Math.max(0, Math.floor((r[1] - m - N.y) * 2)); j <= Math.min(N.h - 1, Math.floor((r[3] + m - N.y) * 2)); j++) N.c[j * N.w + i] = 1; });
  };
  W.free = function (x, y) { var N = W.nav, i = Math.floor((x - N.x) * 2), j = Math.floor((y - N.y) * 2); return i >= 0 && j >= 0 && i < N.w && j < N.h && !N.c[j * N.w + i]; };
  function open(p) { if (W.free(p[0], p[1])) return p; for (var r = .5; r < 6; r += .5) for (var a = 0; a < 16; a++) { var q = [p[0] + Math.sin(a * .3927) * r, p[1] - Math.cos(a * .3927) * r]; if (W.free(q[0], q[1])) return q; } return p; }
  function clear(a, b) { var d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .2); for (var i = 1; i < n; i++) if (!W.free(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n))) return false; return true; }
  W.path = function (from, to) {
    var N = W.nav, end = open(to), beg = open(from), S = Math.floor((beg[1] - N.y) * 2) * N.w + Math.floor((beg[0] - N.x) * 2), G = Math.floor((end[1] - N.y) * 2) * N.w + Math.floor((end[0] - N.x) * 2);
    var dist = new Float32Array(N.c.length).fill(1e9), prev = new Int32Array(N.c.length).fill(-1), heap = [[0, S]], gx = G % N.w, gy = G / N.w | 0; dist[S] = 0;
    while (heap.length) {
      var bi = 0; for (var q = 1; q < heap.length; q++) if (heap[q][0] < heap[bi][0]) bi = q; var u = heap.splice(bi, 1)[0][1]; if (u === G) break;
      var ux = u % N.w, uy = u / N.w | 0;
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) { if (!dx && !dy) continue; var vx = ux + dx, vy = uy + dy, v = vy * N.w + vx; if (vx < 0 || vy < 0 || vx >= N.w || vy >= N.h || N.c[v]) continue; if (dx && dy && (N.c[uy * N.w + vx] || N.c[vy * N.w + ux])) continue;
        var nd = dist[u] + (dx && dy ? 1.414 : 1); if (nd < dist[v]) { dist[v] = nd; prev[v] = u; heap.push([nd + Math.hypot(vx - gx, vy - gy), v]); } }
    }
    if (prev[G] < 0 && G !== S) return [];
    var pts = [end], cur = G; while (cur !== S && cur >= 0) { cur = prev[cur]; if (cur >= 0) pts.unshift([N.x + (cur % N.w) * .5 + .25, N.y + (cur / N.w | 0) * .5 + .25]); }
    pts[0] = from; var out = [], at = 0; while (at < pts.length - 1) { var n = pts.length - 1; while (n > at + 1 && !clear(pts[at], pts[n])) n--; out.push(pts[n]); at = n; }
    return out;
  };

  /* ---------- props for day 1 ---------- */
  function makeProps() {
    var P = TP.Parts, G = W.props, add = function (n, m, x, y, rz) { m.position.set(x || 0, y || 0, 0); m.rotation.z = rz || 0; scene.add(m); G[n] = m; return m; };
    var ply = '#c99a5b', ply2 = '#a8773f', dark = '#3c3d44', black = '#1d1d22', steel = '#8f969c';
    /* finance: a folding table, a safe and a flowchart on an easel */
    var f = new P().box([2.2, .9, .06], [0, 0, .92], '#e8e4da').box([2.22, .92, .04], [0, 0, .87], '#6f767c');
    [-1, 1].forEach(function (sx) { [-.36, .36].forEach(function (sy) { f.box([.06, .06, .88], [sx, sy, .44], '#6f767c'); }); });
    f.box([.95, .85, 1.15], [1.95, .15, .575], '#4c545c').box([.8, .03, .98], [1.95, -.29, .58], '#5e6871').cyl(.13, .06, [1.95, -.33, .66], '#c9ced2', [Math.PI / 2, 0, 0]).box([.05, .07, .24], [1.7, -.33, .6], '#c9ced2');
    f.box([.34, .26, .1], [-.7, .05, 1], '#3e9b4f').box([.12, .27, .102], [-.7, .05, 1], '#f2efe6').box([.42, .3, .02], [.05, -.1, .96], '#f2efe6', [0, 0, .1]).box([.42, .3, .02], [.62, 0, .96], '#e2c27f', [0, 0, -.12]);
    f.box([.05, .05, 2], [-2.35, .3, 1], ply2, [.1, 0, 0]).box([.05, .05, 2], [-1.45, .3, 1], ply2, [.1, 0, 0]).box([1.15, .04, .95], [-1.9, .2, 1.5], '#f7f7f4', [.1, 0, 0]);
    [[-2.2, 1.72, '#2f5f8f'], [-1.6, 1.72, '#3e9b4f'], [-2.2, 1.3, '#c4372f'], [-1.6, 1.3, '#2f5f8f']].forEach(function (b) { f.box([.32, .03, .18], [b[0], .165 + (b[1] - 1.5) * .1, b[1]], b[2], [.1, 0, 0]); });
    f.box([.28, .03, .03], [-1.9, .185, 1.72], dark).box([.03, .03, .22], [-1.6, .165, 1.51], dark).box([.28, .03, .03], [-1.9, .145, 1.3], dark);
    add('finance', f.mesh(), 4.7, 1.9); W.blocks.finance = [2.2, 1.45, 7.2, 2.5];
    /* a flatbed truck */
    var copy = function (n) { var m = W.layers[n].parts[0], q = m.children[0], o = new T.Mesh(q.geometry, q.material); o.position.copy(m.position); o.castShadow = o.receiveShadow = true; return o; };
    var lorry = new T.Group(); lorry.add(copy('lorry')); var truck = add('truck', lorry, 0, -30); W.wheels = [];
    [-2, .9, 2.1].forEach(function (y) { [-1, 1].forEach(function (s) { var w = new P().cyl(.42, .3, [0, 0, 0], black, [0, Math.PI / 2, 0]).cyl(.25, .31, [0, 0, 0], '#b9bcbd', [0, Math.PI / 2, 0]).cyl(.19, .316, [0, 0, 0], '#6d7175', [0, Math.PI / 2, 0]).cyl(.08, .34, [0, 0, 0], '#c9ced2', [0, Math.PI / 2, 0]).box([.32, .4, .05], [0, 0, 0], '#8e9296').box([.32, .05, .4], [0, 0, 0], '#8e9296').mesh(); w.position.set(s * .78, y, .42); truck.add(w); W.wheels.push(w); }); });
    truck.visible = false;
    var gens = new T.Group(), lat = new T.Group(); [0, 1].forEach(function (i) { var g = copy('genset'); g.position.y += .1 + i * 1.6; g.position.z = .98; gens.add(g); });
    [0, 1, 2].forEach(function (i) { var g = copy(i < 2 ? 'loo' : 'loo2'); g.position.y += -.2 + i * 1.12; g.position.z = .98; lat.add(g); });
    var wtr = new P().cyl(.82, 3.3, [0, 1, 1.75], '#e8ecec', [Math.PI / 2, 0, 0]).cyl(.84, .12, [0, 0, 1.75], '#2f6fb5', [Math.PI / 2, 0, 0]).cyl(.84, .12, [0, 2, 1.75], '#2f6fb5', [Math.PI / 2, 0, 0]).cyl(.22, .16, [0, 1, 2.6], '#8e8f96').box([1.5, 3.4, .14], [0, 1, 1.02], '#6f767c').cyl(.16, .5, [.5, 2.75, 1.3], '#8e8f96', [Math.PI / 2, 0, 0]); G.loadTank = wtr.mesh(); G.loadTank.visible = false; truck.add(G.loadTank);
    var bx = new P(); [[-.42, -.35, 0, .78], [.42, -.35, 0, .74], [-.42, .55, 0, .74], [.42, .55, 0, .78], [-.42, 1.45, 0, .78], [.42, 1.45, 0, .72], [0, -.3, .62, .8], [-.1, .7, .62, .76]].forEach(function (q, i) { var h = .58, z = 1.0 + q[2] + h / 2, col = ['#8a7446', '#6d7850', '#a58a56'][i % 3]; bx.box([q[3], .8, h], [q[0], q[1], z], col).box([q[3] + .02, .1, h + .02], [q[0], q[1], z], '#3a3a36').box([.26, .82, .14], [q[0], q[1], z + .08], '#efe9d6'); }); G.loadBox = bx.mesh(); G.loadBox.visible = false; truck.add(G.loadBox);
    var ac = new P(); for (var ai = 0; ai < 40; ai++) { var ax = -.6 + (ai % 4) * .4, ay = -.5 + ((ai / 4 | 0) % 5) * .52, az = 1.17 + (ai / 20 | 0) * .37; ac.box([.37, .48, .34], [ax, ay, az], ai % 7 === 3 ? '#d9d6cc' : '#eceae2'); if (ai % 4 === 0 || ai % 4 === 3) ac.cyl(.11, .012, [ax + (ai % 4 ? .19 : -.19), ay - .06, az], '#3b4248', [0, Math.PI / 2, 0]); } G.loadAC = ac.mesh(); G.loadAC.visible = false; truck.add(G.loadAC);
    G.loadGens = gens; G.loadLat = lat; truck.add(G.loadGens, G.loadLat);
    /* clipboard for the office door */
    var cb = new P().box([.5, .05, .68], [0, 0, 0], ply2).box([.42, .03, .54], [0, -.03, -.03], '#f2efe6').box([.2, .06, .08], [0, -.03, .3], '#8e8f96'); [0, 1, 2, 3].forEach(function (i) { cb.box([.3, .012, .025], [0, -.048, .12 - i * .11], '#7a7a7a'); });
    add('clip', cb.mesh(), -3.3, -4.5); G.clip.position.z = 1.45; G.clip.visible = false;
    /* cable spool, cable, comms mast */
    var sp = new P().cyl(.34, .06, [-.2, 0, 0], ply, [0, Math.PI / 2, 0]).cyl(.34, .06, [.2, 0, 0], ply, [0, Math.PI / 2, 0]).cyl(.2, .4, [0, 0, 0], '#2f5f8f', [0, Math.PI / 2, 0]); add('spool', sp.mesh(), -8.2, .8); G.spool.position.z = .34;
    G.cable = new T.Mesh(new T.BufferGeometry(), new T.MeshLambertMaterial({ color: 0x1d4f8f })); scene.add(G.cable); G.cable.castShadow = true;
    G.phone = new P().box([.04, .1, .3], [0, 0, 0], '#1d1d22').box([.01, .08, .22], [-.022, 0, .01], '#8fc6e8').mesh(); G.phone.visible = false; scene.add(G.phone);
    /* folding table the raccoon carries in, tape measure, survey flags */
    G.carry = new P().box([1.7, .72, .05], [0, 0, 0], '#e8e4da').box([1.72, .74, .03], [0, 0, -.035], '#6f767c').box([1.2, .05, .05], [0, .28, -.075], '#6f767c').box([1.2, .05, .05], [0, -.28, -.075], '#6f767c').mesh();
    G.tape = new T.Mesh(new T.BoxGeometry(1, .05, .012), new T.MeshLambertMaterial({ color: 0xf2c21b })); G.tape.visible = false; scene.add(G.tape);
    G.flags = new P(); [[-6.9, 8.2], [-1.5, 8.2], [-6.9, 12.6], [-1.5, 12.6]].forEach(function (p) { G.flags.box([.05, .05, 1.3], [p[0], p[1], .65], ply2).box([.42, .03, .26], [p[0] + .22, p[1], 1.15], '#ff7a2f'); }); G.flags = G.flags.mesh(); G.flags.visible = false; scene.add(G.flags);
    /* the class for field ordering officers: three folding chairs, a flip chart, notebooks */
    var ch = new P(); [-1.3, 0, 1.3].forEach(function (x) { ch.box([.52, .5, .05], [x, -.02, .5], '#6f767c').box([.52, .05, .42], [x, -.3, .92], '#6f767c', [-.12, 0, 0]); [-1, 1].forEach(function (s) { ch.box([.04, .04, .95], [x + s * .24, -.26, .48], dark, [-.1, 0, 0]).box([.04, .04, .5], [x + s * .24, .2, .25], dark); }); });
    ch.box([.06, .06, 2.1], [-.45, 2.9, 1.02], ply2, [-.1, 0, 0]).box([.06, .06, 2.1], [.45, 2.9, 1.02], ply2, [-.1, 0, 0]).box([1.25, .05, 1.05], [0, 2.82, 1.55], '#f7f7f4', [-.1, 0, 0]).box([1.29, .07, .09], [0, 2.86, 2.08], dark, [-.1, 0, 0]);
    [[1.92, .8, '#2f5f8f'], [1.68, .62, '#7a7a7a'], [1.5, .7, '#7a7a7a'], [1.32, .5, '#c4372f']].forEach(function (l) { ch.box([l[1], .02, .06], [-(1.0 - l[1]) / 2 * -1, 2.785 + (l[0] - 1.55) * .1, l[0]], l[2], [-.1, 0, 0]); });
    add('school', ch.mesh(), 10.6, .7); G.school.visible = false;
    G.pads = [0, 1, 2].map(function () { var m = new P().box([.3, .24, .03], [0, 0, 0], '#f2efe6').box([.3, .05, .035], [0, .1, .002], '#c4372f').mesh(); m.visible = false; scene.add(m); return m; });
    /* the builder's load, and the same panels stacked on the lot once they are delivered */
    var pan = new P(); [0, 1].forEach(function (i) { for (var j = 0; j < 4; j++) pan.box([1.7, 1.45, .2], [0, .15 + i * 1.6, 1.12 + j * .25], j % 2 ? '#bdb6a8' : '#aaa396').box([.12, 1.45, .05], [.5, .15 + i * 1.6, 1.245 + j * .25], ply2).box([.12, 1.45, .05], [-.5, .15 + i * 1.6, 1.245 + j * .25], ply2); });
    G.loadPan = pan.mesh(); G.loadPan.visible = false; truck.add(G.loadPan);
    var st = new P(); [[-5.6, 11.1, 0], [-2.9, 11.3, .12], [-5.3, 9.3, -.08]].forEach(function (q, n) { for (var j = 0; j < 4 - n; j++) st.box([1.9, 1.35, .2], [q[0], q[1], .2 + j * .25], j % 2 ? '#bdb6a8' : '#aaa396', [0, 0, q[2]]).box([.12, 1.4, .05], [q[0] - .55, q[1], .325 + j * .25], ply2, [0, 0, q[2]]).box([.12, 1.4, .05], [q[0] + .55, q[1], .325 + j * .25], ply2, [0, 0, q[2]]); st.box([1.9, .12, .1], [q[0], q[1], .05], ply2); });
    for (var bg = 0; bg < 6; bg++) st.box([.5, .32, .16], [-2.7 + (bg % 2) * .52, 9.2, .1 + (bg / 2 | 0) * .16], bg % 3 ? '#d8d3c4' : '#c9c2ae', [0, 0, bg * .05]);
    add('mats', st.mesh()); G.mats.visible = false;
  }
  W.setCable = function (pts) {
    var g = W.props.cable; g.visible = pts.length > 1; if (!g.visible) return; g.geometry.dispose();
    g.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2] === undefined ? .06 : p[2]); }), false, 'centripetal'), 40, .04, 5);
  };

  /* ---------- dust ---------- */
  function makeDust() {
    var n = 60, g = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xe2c79c, transparent: true, opacity: .55, depthWrite: false }), n), L = []; g.frustumCulled = false;
    for (var i = 0; i < n; i++) L.push({ k: 1, p: [0, 0, 0], v: [0, 0, 0], s: 0 }); var at = 0, m = new T.Matrix4(); scene.add(g);
    W.puff = function (x, y, size, count) { if (TP.skipping || TP.calm) return; for (var c = 0; c < (count || 1); c++) { var a = Math.random() * 6.28, q = L[at = (at + 1) % n]; q.k = 0; q.p = [x + Math.cos(a) * size * .5, y + Math.sin(a) * size * .5, .05]; q.v = [Math.cos(a) * size, Math.sin(a) * size, .5 + Math.random() * .4]; q.s = size * (.25 + Math.random() * .2); } };
    W.tickDust = function (dt) { W.skyU.time.value += dt; L.forEach(function (q, i) { q.k = Math.min(1, q.k + dt * 1.4); for (var j = 0; j < 3; j++) q.p[j] += q.v[j] * dt * (1 - q.k); var s = q.k >= 1 ? 0 : q.s * Math.sin(Math.PI * Math.sqrt(q.k)); m.makeScale(s, s, s).setPosition(q.p[0], q.p[1], q.p[2]); g.setMatrixAt(i, m); }); g.instanceMatrix.needsUpdate = true; };
  }

  /* keep the shadow map where the camera is looking */
  W.aim = function (x, y, half) {
    var c = W.sun.shadow.camera; if (c.right !== half) { c.left = c.bottom = -half; c.right = c.top = half; c.near = 1; c.far = 120; c.updateProjectionMatrix(); }
    var s = half * 2 / 2048 * 4; x = Math.round(x / s) * s; y = Math.round(y / s) * s; W.sun.target.position.set(x, y, 0); W.sun.position.set(x, y, 0).addScaledVector(W.sunDir, 60); W.sun.target.updateMatrixWorld();
  };
  W.add = function (a) { scene.add(a.root); W.actors.push(a); return a; };
})();
