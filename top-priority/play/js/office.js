/* The office set and shot B-05. The walls, desk and shelves carry light baked in Blender; people, paper and pen are lit live. */
(function () {
  var T = THREE, O = TP.office = { mix: 1 }, rad = TP.rad, key = TP.kit.keys, DESK_Y = 5, TOP = .95;
  var scene = O.scene = new T.Scene(); scene.background = new T.Color(0xbfe0f5);
  O.build = function () {
    var tx = TP.assets.tex;
    O.u = { on: { value: tx.lm_on }, lamp: { value: tx.lm_lamp }, k: { value: 1 } };
    var mat = new T.ShaderMaterial({ uniforms: O.u, vertexShader: 'attribute vec3 color; attribute float glow; varying vec3 c; varying float g; varying vec2 u; void main(){ c = color; g = glow; u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform sampler2D on, lamp; uniform float k; varying vec3 c; varying float g; varying vec2 u; void main(){ vec3 a = texture2D(on, u).rgb, b = texture2D(lamp, u).rgb; vec3 l = mix(b * b * LMAX_L, a * a * LMAX_O, k); vec3 e = c * g * mix(c.b > .6 ? .02 : .9, 1., k); gl_FragColor = vec4(c * l + e, 1.); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }'.replace('LMAX_L', TP_LMAX.lamp.toFixed(3)).replace('LMAX_O', TP_LMAX.on.toFixed(3)) });
    scene.add(new T.Mesh(TP.assets.sets.office.geo.set, mat));
    O.key = new T.DirectionalLight(0xfff3df, 1); O.key.position.set(-.5, 1.5, 5.2); O.key.target.position.set(-.1, DESK_Y + .8, .9); O.key.castShadow = true; O.key.shadow.mapSize.set(1024, 1024); O.key.shadow.radius = 6; O.key.shadow.normalBias = .01;
    var c = O.key.shadow.camera; c.left = c.bottom = -1.8; c.right = c.top = 1.8; c.near = .5; c.far = 9; scene.add(O.key, O.key.target);
    O.hemi = new T.HemisphereLight(0xffffff, 0xc09a72, 1); O.hemi.position.set(0, 0, 1); scene.add(O.hemi);
    O.lamp = new T.PointLight(0xffb560, 0, 5, 1.6); O.lamp.position.set(-.8, DESK_Y + .52, 1.42); scene.add(O.lamp);
    /* the desk takes live shadows from the arm, pen and paper */
    O.catch = new T.Mesh(new T.PlaneGeometry(2.08, .88), new T.ShadowMaterial({ opacity: .3 })); O.catch.position.set(0, DESK_Y + .45, TOP + .0015); O.catch.receiveShadow = true; scene.add(O.catch);
    var coon = O.coon = new TP.Actor('raccoon'); coon.at(0, DESK_Y + 1.2, 0); coon.manual = true; coon.legs.forEach(function (l) { l.rotation.x = rad(-80); }); scene.add(coon.root);
    /* the award: paper, lines, signature line, six pen strokes */
    var P = new TP.Parts().box([.44, .32, .004], [-.27, DESK_Y + .72, TOP + .004], '#f2efe6', [0, 0, rad(4)]);
    for (var i = 0; i < 5; i++) P.box([.3 - (i % 2) * .08, .012, .002], [-.29, DESK_Y + .62 + i * .035, TOP + .0075], '#9a9a9a');
    P.box([.2, .006, .002], [-.22, DESK_Y + .83, TOP + .0075], '#333333'); var doc = P.mesh(); doc.castShadow = false; scene.add(doc);
    O.sig = []; for (i = 0; i < 6; i++) { var s = new TP.Parts().box([.035, .009, .002], [0, 0, 0], '#1f3f8f').mesh(); s.castShadow = false; s.position.set(-.302 + i * .033, DESK_Y + .815 + (i % 2 ? .006 : -.006), TOP + .0085); s.rotation.z = rad(i % 2 ? 25 : -25); scene.add(s); O.sig.push(s); }
    O.pen = new TP.Parts().cyl(.018, .2, [0, -.06, -.5], '#1d1d22', [rad(20), 0, 0]).mesh(); coon.arms[0].add(O.pen);
    O.penDown = new TP.Parts().cyl(.018, .2, [0, 0, 0], '#1d1d22', [0, rad(90), 0]).mesh(); O.penDown.rotation.z = rad(30); O.penDown.position.set(.12, DESK_Y + .62, TOP + .02); scene.add(O.penDown);
    /* a visitor, a small gift box, a pile of receipts and an open laptop for the other office scenes */
    O.rep = new TP.Actor('moe'); O.rep.root.visible = false; scene.add(O.rep.root); O.box = new TP.Parts().box([.3, .22, .17], [0, 0, .085], '#2f5f8f').box([.31, .05, .175], [0, 0, .086], '#f1e2b8').box([.05, .23, .175], [0, 0, .087], '#f1e2b8').box([.13, .07, .05], [0, 0, .19], '#f1e2b8', [0, 0, .5]).mesh(); O.box.visible = false; scene.add(O.box);
    var rc = new TP.Parts(); for (i = 0; i < 16; i++) rc.box([.13 + (i % 3) * .02, .22 + (i % 4) * .02, .012], [Math.sin(i * 2.1) * .03, Math.cos(i * 1.7) * .03, .006 + i * .013], ['#f2efe6', '#e9e4d3', '#f6e9c8'][i % 3], [0, 0, Math.sin(i * 3.3) * .5]); O.receipts = rc.mesh(); O.receipts.visible = false; scene.add(O.receipts);
    O.laptop = new TP.Parts().box([.56, .38, .03], [0, 0, .015], '#3c4047').box([.5, .2, .004], [0, .05, .032], '#22252a').box([.56, .03, .37], [0, -.23, .2], '#3c4047', [.22, 0, 0]).mesh(); O.laptop.visible = false; scene.add(O.laptop);
    O.light(1); O.frame(1);
  };
  /* 1 is the lit office from the clip, 0 is the same room before the power came on */
  O.light = function (k) {
    var l = TP.lerp; O.mix = O.u.k.value = k; TP.haze(l(.002, .03, k)); O.key.intensity = l(.12, 2.0, k); O.key.color.setRGB(l(.5, 1, k), l(.65, .93, k), l(1, .82, k)); O.hemi.intensity = l(.5, 4.3, k); O.hemi.color.setRGB(l(.35, 1, k), l(.5, .97, k), 1 * l(1, .92, k)); O.hemi.groundColor.setRGB(l(.3, .5, k), l(.2, .42, k), l(.12, .34, k)); O.lamp.intensity = l(3.2, 0, k); O.catch.material.opacity = l(.12, .3, k); scene.background.setRGB(l(.01, .52, k), l(.02, .75, k), l(.06, .92, k));
  };
  /* Every number below is copied from clips/B-05.py: frame, then value. 24 frames a second, 72 frames. */
  var ARM = [[1, [0, 0, 0]], [14, [-52, 0, 8]]]; for (var f = 24, i = 0; f < 52; f += 4, i++) ARM.push([f, [-54, 0, 8 + (i % 2 ? 5 : -5)]]); ARM.push([54, [-52, 0, 4]], [66, [0, 0, 0]]);
  var HEAD = [[1, 0], [12, .24], [52, .26], [62, 0]], SIT = [[58, [0, 0, 0]], [64, [0, .04, -.02]], [72, [0, .03, -.015]]];
  O.frame = function (f) {
    var c = O.coon, a = key(ARM, f), k = Math.PI / 180, b = key(SIT, f); c.arms[0].rotation.set(a[0] * k, a[1] * k, a[2] * k); c.head.rotation.x = key(HEAD, f); c.body.position.set(b[0], b[1], b[2]);
    var F = TP.FACE; c.setFace((f >= 18 && f < 21) || (f >= 63 && f < 66) ? F.blink : F.neutral);
    var t = ((f - 1) / 16) % 1; c.tail.rotation.z = TP.lerp(.2, -.2, TP.smooth(t < .5 ? t * 2 : 2 - t * 2));
    O.sig.forEach(function (s, i) { s.scale.x = Math.max(.001, TP.clamp((f - 26 - i * 4) / 2, 0, 1)); }); O.pen.visible = f < 59; O.penDown.visible = f >= 59;
  };
  O.camAt = function (f) { var k = TP.clamp((f - 1) / 71, 0, 1), l = TP.lerp; TP.cam.move = null; TP.cam.p = [l(.3, .18, k), l(3, 3.6, k), l(2.55, 2.35, k)]; TP.cam.t = [l(-.08, -.1, k), DESK_Y + l(.85, .8, k), l(1.25, 1.15, k)]; TP.cam.l = 30; };
  /* let the office people move freely while a scene runs. Pass what happens, get the room back afterwards */
  O.free = function* (lit, run) {
    var a = O.coon, on = true; TP.show('office'); O.light(lit ? 1 : 0); a.manual = false; a.at(0, DESK_Y + 1.2, 0).rest().feel('neutral'); a.legPose = -80; a.body.position.set(0, 0, 0); a.snap(); O.pen.visible = O.penDown.visible = false; O.sig.forEach(function (s) { s.scale.x = .001; });
    TP.spawn({ next: function () { if (!on) return { done: true }; return { done: false, value: { update: function (dt) { a.update(dt); if (O.rep.root.visible) O.rep.update(dt); return !on; } } }; } });
    yield run; on = false; O.rep.root.visible = O.receipts.visible = O.laptop.visible = false; a.rest(); a.look = [0, 0]; a.snap(); a.manual = true; TP.haze(.004);
  };
  /* the shot as a scene, so the day can use it whenever something gets signed */
  O.sign = function* (lit, also) {
    TP.show('office'); O.light(lit ? 1 : 0); var f = 1; TP.sound('paper');
    yield { update: function (dt) { var was = f; f += dt * 24; if (was < 26 && f >= 26) TP.sound('pen'); O.frame(Math.min(72, f)); O.camAt(Math.min(72, f)); var free = !also || also.update(dt); if (free) also = null; return f >= 74 && free; } };
    TP.haze(.004); TP.show('camp');
  };
})();
