/* The scenes of days 1 to 7. The rest are in finale.js. Each one is a short script: who is there, where the camera sits, what they do and say.
   Copy one, change the lines and the marks, and you have a new scene. No rendering. */
(function () {
  var S = TP.scenes = {}, K = TP.kit, W = TP.camp, PI = Math.PI, c = TP.cast = {};
  var say = function (a, who, text) { return TP.ui.say(a, who, text); }, tell = function (text) { return TP.ui.tell(text); };
  function show() { for (var i = 0; i < arguments.length; i++) arguments[i].root.visible = true; }

  S.cable = [[-13.6, 5.8], [-11.8, 4.3], [-10.4, 2.3], [-8.6, -.2], [-7.7, -2.3], [-7.25, -2.9, .1], [-7.06, -3.1, .9]];
  /* where everyone stands between scenes */
  S.marks = function () {
    var g = TP.game.s;
    Object.keys(c).forEach(function (n) { if (n !== 'coon') { c[n].speed = 0; c[n].rest(); c[n].talking = 0; c[n].look = [0, 0]; c[n].legPose = null; c[n].root.position.z = 0; c[n].root.visible = false; } });
    if (g.done.network) W.props.cable.visible = true;
    c.coon.rest(); c.coon.root.visible = true; c.coon.speed = 0; c.coon.feel('neutral');
    c.rick.at(7.3, -5.9, -.4).feel(g.done.power && g.done.latrines ? 'pleased' : 'impatient'); c.penny.at(4.7, 2.85, 0).feel('neutral');
    c.kurt.at(-1.9, 7.6, .7).feel('neutral'); c.brandi.at(W.on.internet ? -10 : -7.9, W.on.internet ? .1 : 1.7, -.3).feel('neutral'); c.sq.root.position.set(15.5, 1.2, 1.42); c.sq.yaw = c.sq.yawTo = -1.3; c.sq.root.rotation.z = -1.3;
    show(c.rick, c.penny, c.kurt, c.brandi, c.air1, c.air2, c.sq); c.air1.at(-10, 12.9, 0); c.air2.at(1.4, 13, 0);
    W.props.truck.visible = false; W.props.spool.visible = !g.done.network; W.props.spool.position.set(-8.7, .8, .34); W.props.tape.visible = false; W.props.truck.position.set(0, -30, 0); W.layers.market.group.visible = false; c.coon.root.position.z = 0; c.coon.legPose = null; W.props.phone.visible = false; W.scene.add(W.props.phone);
    S.hideProps(); W.setJets(g.day >= 5 ? g.flew && !g.dryJets ? 8 : 12 : 0); W.cargo.visible = false; W.sweepers.forEach(function (x) { x.visible = false; });
    W.props.school.visible = W.props.loadPan.visible = W.props.loadTank.visible = W.props.loadBox.visible = W.props.loadAC.visible = false; W.props.pads.forEach(function (p) { p.visible = false; }); var on = g.bk === 5 && g.day < g.built, up = on && g.day >= g.deliver ? Math.round(12 * (g.day - g.deliver + 1) / (g.built - g.deliver + 1)) : 0; S.site = up; W.site(up);
    W.props.mats.visible = on && !up; if (on) { W.blocks.mats = up ? [-7.1, 7.9, -1.3, 12.6] : [-6.7, 8.5, -1.9, 12.1]; c.kurt.at(-.7, 7.3, .7); } else delete W.blocks.mats;
  };
  /* drive the truck along a list of points, wheels turning */
  function drive(pts, speed, car) {
    var t = car ? car.group : W.props.truck, wheels = car ? car.wheels : W.wheels, r = car ? car.r : .42, i = 1, v = speed; t.position.set(pts[0][0], pts[0][1], 0); t.rotation.z = TP.facing(pts[0], pts[1]); t.visible = true; TP.sound('engine', true);
    return { update: function (dt) {
      if (this.done) return true; var left = 0, p = t.position, q = [p.x, p.y]; for (var j = i; j < pts.length; j++) { left += Math.hypot(pts[j][0] - q[0], pts[j][1] - q[1]); q = pts[j]; }
      v = Math.min(speed, .35 + left * 1.2); var go = v * dt;
      while (i < pts.length) { var dx = pts[i][0] - p.x, dy = pts[i][1] - p.y, d = Math.hypot(dx, dy); if (d > go) { p.x += dx / d * go; p.y += dy / d * go; t.rotation.z = TP.damp(t.rotation.z, TP.near(t.rotation.z, Math.atan2(dx, -dy)), 5, dt); break; } go -= d; p.x = pts[i][0]; p.y = pts[i][1]; i++; }
      wheels.forEach(function (w) { w.rotation.x += v * dt / r; }); if (Math.random() < dt * 14) W.puff(p.x - Math.sin(t.rotation.z) * 2.6, p.y + Math.cos(t.rotation.z) * 2.6, .8);
      if (i >= pts.length) { TP.sound('engine', false); this.done = true; return true; } return false;
    } };
  }
  function until(d) { return { update: function () { return !!d.done; } }; }
  /* the truck comes through the gate toward us, then we cut to where it stops */
  function* gate(d, p, t, l) { K.cut([.3, 1.6, 2.3], [0, -14, 1.3], 34); K.move([.2, .6, 2.5], [0, -14, 1.2], 4); TP.spawn(d); yield 2.75; K.cut(p, t, l); }
  function bend(a, corner, b) { var out = [a]; for (var i = 0; i <= 6; i++) { var k = i / 6, l = TP.lerp, p = [l(corner[0], a[0], 0), corner[1] - 2.6], q = [corner[0] + Math.sign(b[0] - corner[0]) * 2.6, corner[1]]; out.push([l(l(p[0], corner[0], k), l(corner[0], q[0], k), k), l(l(p[1], corner[1], k), l(corner[1], q[1], k), k)]); } out.push(b); return out; }
  function* nod(a, n) { for (var i = 0; i < (n || 2); i++) { a.look = [16, a.look[1]]; yield .2; a.look = [0, a.look[1]]; yield .2; } }
  function* later(s, fn) { yield s; fn(); }

  /* ---------- arrival ---------- */
  S.arrive = function* () {
    var P = W.props; W.setTime(.1); S.marks(); [c.penny, c.kurt, c.brandi].forEach(function (a) { a.root.visible = false; });
    c.coon.at(0, -15, PI); c.coon.body.add(P.carry); P.carry.position.set(0, -.5, .8); P.carry.rotation.z = TP.rad(22); c.coon.armsTo([-55, 0, 0], [-55, 0, 0]); c.rick.at(1.1, -17, PI).feel('impatient');
    K.cut([3.4, -21, 3.1], [0, -12, 1.4], 32); K.move([1.4, -14.5, 3.4], [-1.4, -4, 1.3], 6.5);
    TP.spawn(K.walk(c.coon, [[0, -7.6], [-2.6, -6.4]], 1.7)); TP.spawn(K.walk(c.rick, [[.9, -8], [-1.1, -6.5]], 1.75));
    yield tell("You land. There is no network, no desk and nowhere to plug in."); yield 1.1;
    c.coon.at(-3.2, -6.1, PI); c.coon.speed = 0; c.rick.at(-1.55, -6.5, 0); c.rick.speed = 0; c.rick.turnTo(c.coon).snap(); c.coon.snap();
    K.cut([-6.1, -7.7, 1.9], [-2.5, -6, 1.35], 30); K.move([-5.7, -7.7, 1.8], [-2.4, -6, 1.4], 6);
    yield .4; c.rick.armsTo([-62, 0, -14], null); c.coon.look = [0, 50]; c.coon.feel('impatient');
    yield say(c.rick, 'Customer', "Finally. Power and latrines. That's my top priority, and I needed it yesterday.");
    c.rick.rest(); c.coon.look = [0, 0]; yield .3; c.rick.at(1.2, -6.6, -1.2); K.cut([-1.4, -7.8, 2.3], [-3.4, -4.6, 1.2], 30); yield K.walk(c.coon, [[-3.3, -5]], 1.5); c.coon.root.visible = false; TP.sound('thunk');
    yield tell("You find an empty Conex by the motor pool, drag in a desk and put a lock on the door. Now there is somewhere to work.");
    c.coon.body.remove(P.carry); c.coon.rest(); c.coon.root.visible = true; c.coon.at(-3.3, -5, 0).feel('pleased'); yield K.walk(c.coon, [[-3.2, -5.9]], 1.5); yield .7; c.coon.feel('neutral');
  };
  /* ---------- the commander's priority ---------- */
  S.brief = function* (warned) {
    S.marks(); c.kurt.at(-5.1, 7.3, PI); c.coon.at(-3.4, 7.2, PI); c.kurt.snap(); c.coon.snap();
    K.cut([-3.1, 12.6, 2], [-4.3, 7.2, 1.35], 30); K.move([-4.4, 11.8, 1.9], [-4.3, 7.2, 1.4], 7);
    yield tell("The commander stops you and points at an empty patch of gravel." + (warned ? " It's what the person before you warned you about." : ""));
    c.kurt.look = [0, -30]; c.coon.look = [0, 28]; yield .4; c.kurt.feel('impatient'); c.kurt.armsTo([-78, 0, 0], null);
    yield say(c.kurt, 'Commander', "Bunkers. Nobody has touched them and we're exposed. They're a top priority.");
    c.kurt.look = [0, 0]; c.coon.look = [6, 0]; K.cut([-1.5, 3.2, 3.6], [-4.4, 9.6, .5], 30); K.move([-2.1, 3.9, 4.1], [-4.4, 10.4, .1], 3.2); yield 2.6; c.kurt.rest();
  };
  /* ---------- finance ---------- */
  S.finance = function* () {
    c.coon.at(4.5, .75, PI); c.penny.at(4.7, 2.85, 0); K.cut([7, -1, 2.35], [4.2, 2.3, 1.2], 30); K.move([6.3, -.8, 2.1], [4.2, 2.4, 1.3], 8);
    yield .5; c.penny.armsTo([-60, 0, -30], null); c.penny.look = [0, -25]; yield say(c.penny, 'Finance officer', "This is how the money moves. You bring me the paperwork, I open the safe.");
    c.penny.rest(); yield nod(c.coon, 2); K.cut([3.2, 4.6, 2.2], [4.6, 1, 1.15], 30); c.coon.feel('pleased'); c.coon.armsTo([-60, 0, 0], null); c.penny.armsTo([-60, 0, 0], null); yield 1.3; c.coon.rest(); c.penny.rest(); c.coon.feel('neutral');
  };
  /* ---------- power and fuel: sign for it, watch it arrive, see the camp light up ---------- */
  S.power = function* () {
    var P = W.props, back = W.time; yield TP.office.sign(false);
    P.loadGens.visible = true; P.loadLat.visible = false; c.rick.at(9.2, -5.4, 1.5).feel('impatient'); c.coon.at(8.1, -5.5, 1.5);
    var d = drive(bend([0, -26], [0, -7.1], [5.6, -7.3]), 6.2); yield gate(d, [12, .8, 5], [8.6, -6.2, .7], 56); K.move([11.6, .4, 4.6], [9, -6.2, .7], 5); yield until(d); yield .3;
    P.loadGens.visible = false; yield W.pop('power', .16, function (p) { W.puff(11, -6.6, 1.2, 5); }); TP.sound('hum', true); yield .7;
    TP.ui.card("That evening"); W.forceRows = true; W.rowGlow = [0, 0, 0]; W.props.truck.visible = false; W.setTime(.93); K.cut([-3.2, 1.5, 6.6], [-8, 16.5, .9], 30); K.move([-2.2, 3.5, 7.8], [-8.2, 18, .4], 7);
    yield 1.7; for (var r = 0; r < 3; r++) { TP.sound('lights'); (function (r) { TP.spawn(K.tween(.35, function (k) { W.rowGlow[r] = k; W.lights(); })); })(r); yield .85; }
    W.forceRows = false; c.rick.at(-1.5, 11.6, 0).feel('pleased'); c.coon.at(-.1, 11.5, 0); c.rick.turnTo(c.coon).snap(); c.coon.turnTo(c.rick).snap(); K.cut([.9, 7.6, 1.9], [-.9, 11.8, 1.45], 30);
    yield say(c.rick, 'Customer', "Finally."); c.coon.feel('pleased'); yield .5; W.setTime(back);
  };
  /* ---------- latrines and showers ---------- */
  S.latrines = function* () {
    var P = W.props; yield TP.office.sign(!!W.on.power); P.loadGens.visible = false; P.loadLat.visible = true; c.rick.at(-10.3, -4.3, 0); c.coon.at(-9.2, -4.2, 0); c.rick.turnTo([-6, -6.4]).snap(); c.coon.turnTo([-6, -6.4]).snap();
    var d = drive(bend([0, -26], [0, -6.6], [-4.9, -6.6]), 6.2); yield gate(d, [-11.8, 2, 5], [-9, -6, .6], 48); K.move([-11, 1.6, 4.5], [-9.9, -6, .7], 5); yield until(d); yield .2; P.loadLat.visible = false; yield W.pop('latrines', .14, function (p) { W.puff(p.position.x, -7, .8, 2); });
    c.rick.at(-7.6, 3, 0); c.coon.at(-6.6, 3.4, 0); c.air1.at(-11, .5, 0); c.air2.at(-10.3, -.3, 0); c.brandi.at(-10.4, 3, 0); K.cut([-10.4, 3.4, 3.8], [-12.6, -5, .8], 42); K.move([-10.8, 2.6, 3.2], [-12.6, -5, .9], 5);
    TP.spawn(K.walk(c.air1, [[-12.8, -3.2], [-12.85, -5.1]], 3.2)); TP.spawn(K.walk(c.air2, [[-12.4, -3.6]], 3.2)); TP.spawn(K.walk(c.brandi, [[-11.7, -2.2]], 3)); yield 2.4;
    c.rick.at(-9.7, -3.6, 0).feel('pleased'); c.rick.turnTo([-8.4, -.4]).snap(); c.coon.at(-10.9, -3.4, 0); c.coon.turnTo(c.rick).snap(); K.cut([-8.1, .2, 2], [-10.2, -4, 1.35], 32); yield say(c.rick, 'Customer', "About time."); yield .4;
  };
  /* ---------- a buying process ---------- */
  S.process = function* () {
    var P = W.props; c.coon.at(-3.3, -5.15, PI); c.rick.at(1.2, -7, 0); K.cut([-1.1, -7.7, 2], [-3.5, -5, 1.35], 30); K.move([-1.5, -7.7, 1.9], [-3.3, -5, 1.4], 4); P.clip.visible = true;
    for (var i = 0; i < 3; i++) { c.coon.armsTo([-130, 0, 0], null); yield .22; c.coon.armsTo([-88, 0, 0], null); yield .16; TP.sound('hammer'); }
    c.coon.rest(); yield K.walk(c.coon, [[-4.7, -5.7]], 1.8); c.coon.yawTo = 1.2; yield K.walk(c.rick, [[-2.9, -5.5]], 2.2); c.rick.yawTo = PI; c.rick.feel('confused'); K.cut([-6.7, -7.6, 1.9], [-3.6, -5.4, 1.4], 30); yield .6; c.rick.look = [10, 0]; yield .7; c.rick.look = [0, 0]; yield .3; c.rick.look = [12, 0]; yield .7;
    c.rick.look = [0, 0]; c.rick.turnTo(c.coon).feel('frustrated'); c.rick.armsTo([-50, 0, 20], [-50, 0, -20]); yield .3; yield say(c.rick, 'Customer', "A form? I told you what I need."); c.rick.rest(); yield nod(c.coon, 1); yield .3;
  };
  /* ---------- the network ---------- */
  S.network = function* () {
    var P = W.props, end = [-9.7, 2.2]; c.coon.at(-10.4, 2.9, 0); c.coon.yawTo = c.coon.yaw = .7; c.coon.body.add(P.spool); P.spool.position.set(0, -.5, .72); P.spool.visible = true; c.coon.armsTo([-58, 0, 0], [-58, 0, 0]); c.brandi.at(-9.6, 1.9, 0); c.air1.at(-7.7, -.6, PI);
    K.cut([-13.4, -2.4, 3.2], [-9.2, 1.2, 1], 30); K.move([-12.6, -5.6, 2.9], [-8, -1.4, 1], 5); c.brandi.armsTo([-50, 0, 0], null); var on = true;
    TP.spawn({ next: function () { if (!on) return { done: true }; var b = c.brandi.xy, m = [(b[0] - 10.1) / 2, (b[1] + 2.4) / 2]; W.setCable([[-13.6, 5.8], [-11.8, 4.3], [-10.6, 3.1, .5], [-10.1, 2.4, .85], [m[0], m[1], Math.max(.08, .5 - Math.hypot(b[0] + 10.1, b[1] - 2.4) * .12)], [b[0] - .1, b[1] - .3, .9]]); P.spool.rotation.x += .12; return { done: false, value: .02 }; } });
    yield K.walk(c.brandi, [[-7.9, -1.4], [-7.6, -2.9]], 1.9); c.brandi.yawTo = PI / 2; yield .5; on = false; TP.sound('thunk');
    W.setCable(S.cable); c.brandi.rest(); c.brandi.turnTo([-11.5, -4.6]).feel('pleased'); TP.sound('ding'); yield .3;
    yield say(c.brandi, 'Comms airman', "The line you asked for is already in. You're online."); c.coon.body.remove(P.spool); W.scene.add(P.spool); P.spool.rotation.x = 0; P.spool.position.set(-8.7, .8, .34); P.spool.visible = false; c.coon.rest(); c.coon.feel('pleased'); yield .7; c.coon.feel('neutral');
  };
  /* ---------- bunkers: define the requirement ---------- */
  S.define = function* () {
    var P = W.props, t = P.tape; c.kurt.root.visible = false; c.air2.at(-6.7, 8.9, PI / 2 * 1); c.air1.at(-6.1, 8.9, 0); c.coon.at(-4.3, 7.2, PI); c.coon.armsTo([-60, 0, 18], [-48, 0, -22]); c.air2.armsTo([-45, 0, 0], null); c.air1.armsTo([-40, 0, 0], null);
    K.cut([-7.6, 3.6, 3.3], [-4.4, 9, .9], 30); K.move([-1.6, 3.8, 3.8], [-4.2, 9.4, .7], 7); t.visible = true; var on = true;
    TP.spawn({ next: function () { if (!on) return { done: true }; var a = c.air2.xy, b = c.air1.xy; t.scale.x = Math.max(.1, Math.abs(b[0] - a[0]) - .6); t.position.set((a[0] + b[0]) / 2, 8.75, .95); return { done: false, value: .02 }; } });
    yield K.walk(c.air1, [[-1.8, 8.9]], 1.5); c.air1.yawTo = -PI / 2; c.air2.yawTo = PI / 2; yield .4; TP.sound('pen'); P.flags.visible = true; P.flags.scale.z = .01; yield K.tween(.35, function (k) { P.flags.scale.z = Math.max(.01, k); }); yield .5;
    yield tell("Two engineers pace off the lot while you write it down. Size, number, location, when. Nobody looks up."); on = false; t.visible = false;
  };
  S.funds = function* () {
    c.coon.at(4.5, .75, PI); c.penny.at(4.7, 2.85, 0); K.cut([1.5, .3, 2.2], [4.75, 1.9, 1.1], 30); K.move([1.9, .3, 2.1], [4.75, 1.9, 1.15], 5); yield .4; c.penny.look = [22, 0]; c.penny.armsTo([-52, 0, 10], null); TP.sound('pen');
    for (var i = 0; i < 5; i++) { c.penny.armsTo([-54, 0, i % 2 ? 6 : 16], null); yield .22; } c.penny.rest(); yield tell("Finance signs the funding document. Nobody looks up. The money certifies tomorrow.");
  };
  /* ---------- day 2: everyone has found your door ---------- */
  S.morning = function* () {
    W.setTime(.06); S.marks(); c.coon.root.visible = false; var line = [['rick', -3, -6.5, 3], ['brandi', -1.95, -6.75, 5], ['air1', -.85, -6.6, 0], ['mae', .2, -6.85, 3], ['air2', 1.25, -6.6, 0], ['kurt', 2.3, -6.8, 3]];
    [c.penny, c.kurt, c.brandi].forEach(function (a) { a.root.visible = false; }); line.forEach(function (l, i) { var a = c[l[0]]; a.root.visible = true; a.at(l[1], l[2], 0); a.mood = l[3]; a.turnTo(i ? [l[1] - 2, l[2] + .3] : [-3.3, -4.4]).snap(); });
    K.cut([-5.6, -5.3, 2.5], [.3, -6.9, 1.25], 32); K.move([-6.3, -5.7, 2.2], [-.6, -6.8, 1.35], 5.5); TP.spawn(later(1.2, function () { c.brandi.look = [0, 40]; c.air1.look = [0, -35]; })); TP.spawn(later(2.4, function () { c.mae.look = [18, 0]; c.brandi.look = [0, 0]; }));
    yield tell("The requests have started. Everyone has found out where you sit.");
    c.rick.at(-2.75, -6.1, 0); c.coon.root.visible = true; c.coon.at(-3.35, -4.85, 0).feel('neutral'); c.rick.turnTo(c.coon).snap(); c.coon.turnTo(c.rick).snap(); TP.sound('thunk');
    K.cut([-4.9, -7.8, 2], [-2.9, -5.2, 1.45], 30); K.move([-4.6, -7.4, 1.9], [-2.9, -5.2, 1.5], 4); yield .5; c.coon.feel('surprised'); c.coon.look = [0, 12]; yield .7;
    yield say(c.rick, 'Customer', "Got a minute?"); c.coon.feel('impatient'); c.coon.look = [0, 0]; yield .7;
  };
  /* ---------- pick a vehicle ---------- */
  S.lot = function* () {
    W.layers.dining.group.visible = W.layers.pizza.group.visible = false; ['car', 'van', 'truck'].forEach(function (n, i) { W.park(n, 6.6 + i * 3, 9.6, 0); });
    c.coon.at(8.4, 5.9, PI); c.air1.at(9.9, 5.6, PI); c.air2.at(11, 6, PI); K.cut([7, 1.6, 2.2], [9.6, 9.6, 1.1], 30); K.move([9, 1.2, 2.5], [9.8, 9.6, 1], 3.6);
    c.coon.look = [0, 30]; yield 1.2; c.coon.look = [0, -30]; yield tell("Three vehicles are on the lot."); c.coon.look = [0, 0]; K.move([7.7, -5.2, 7.6], [9.4, 7.2, -1.9], 1.2, 30); yield 1.25;
  };
  S.take = function* (n) {
    var v = W.cars[n], x = v.group.position.x, team = [c.coon, c.air1, c.air2], sd = x < 9 ? 1 : -1; delete W.blocks['veh_' + n];
    c.coon.at(x + sd * 1.6, 6.1, PI); c.air1.at(x + sd * 2.5, 5.3, PI); c.air2.at(x + sd * 1.6, 4.4, PI); K.cut([x - sd * 1.5, .2, 2.6], [x + sd * .5, 9.2, 1], 30); K.move([x - sd * 1.2, .9, 2.3], [x + sd * .4, 9.2, 1], 5);
    if (n === 'truck') { c.brandi.at(x - sd * 1.1, 5.7, 0); c.brandi.turnTo([x, 8]).feel('pleased').armsTo([-85, 0, 14], [-85, 0, -14]).snap(); W.props.phone.visible = true; W.props.phone.position.set(x - sd * .82, 6.3, 1.5); W.props.phone.rotation.set(0, 0, PI / 2 - sd * .4); }
    function* hop(a, wait) { yield wait; yield K.walk(a, [[x + sd * (v.w / 2 + .45), 9.1]], 2.6); a.root.visible = false; TP.sound('thunk'); yield K.tween(.35, function (k) { v.group.rotation.y = Math.sin(k * PI * 2) * .05 * sd * (1 - k); v.group.position.z = -Math.sin(k * PI) * .05; }); }
    var line = { car: "Your team piles into a clean sedan. It's a tight fit.", van: "Your team climbs into a dented van the color of old mustard.", truck: "Your team climbs into a brand new pickup. Someone takes a photo of it." }[n];
    yield [hop(c.coon, .1), hop(c.air1, .9), hop(c.air2, 1.7), tell(line)]; W.props.phone.visible = false; c.brandi.root.visible = false;
    c.rick.at(-6.7, 1.25, 0).feel(n === 'truck' ? 'pleased' : n === 'van' ? 'confused' : 'neutral'); c.rick.turnTo([-5, -1]).snap(); W.props.cable.visible = false; K.cut([-11.3, -1.9, 2.3], [-3.6, .8, 1.1], 28); K.move([-11, -1.9, 2], [-5.4, .4, 1.15], 4);
    yield drive([[0, 9.4], [0, 3], [-.4, 1.1], [-1.3, .1], [-2.6, -.4], [-4.4, -.5]], 5, v); v.group.rotation.z = TP.facing([0, 0], [-1, 0]); yield .3;
    var out = n === 'truck' ? "Now that's a truck." : n === 'van' ? "You're driving that?" : null; if (out) { yield say(c.rick, 'Customer', out); yield .4; } else { c.rick.look = [0, 25]; yield 1.4; }
    W.park(n, -4.4, -.5, TP.facing([0, 0], [-1, 0])); W.layers.dining.group.visible = !!W.on.dining; W.layers.pizza.group.visible = !!W.on.pizza; if (W.on.dining || W.on.pizza) ['car', 'van', 'truck'].forEach(function (x) { if (x !== n) W.park(x); });
  };
  /* ---------- downtown ---------- */
  S.survey = function* () {
    var g = TP.game.s, v = W.cars[g.vehicle], k = W.time, all = [c.coon, c.khalid, c.air1, c.air2]; W.layers.market.group.visible = true; [c.rick, c.penny, c.kurt, c.brandi].forEach(function (a) { a.root.visible = false; }); all.forEach(function (a) { a.root.visible = false; });
    K.cut([-.9, .2, 2.9], [0, -14, 1.2], 32); K.move([-.5, -1.4, 2.7], [0, -14, 1.1], 3); var d = drive([[0, -4.5], [0, -40]], 7, v); TP.spawn(d); yield 2.5; d.done = true; v.group.position.set(0, -200, 0); TP.sound('engine', false);
    W.setTime(.3); yield 0; W.park(g.vehicle, 2.6, -59.4, .25); delete W.blocks['veh_' + g.vehicle]; [[c.shop1, -2.35, -70.9, PI / 2], [c.shop2, 2.3, -76.4, -PI / 2], [c.shop3, -2.2, -79.6, PI / 2]].forEach(function (s) { s[0].root.visible = true; s[0].at(s[1], s[2], s[3]).feel('neutral').snap(); });
    all.forEach(function (a, i) { a.root.visible = true; a.at([-.3, .75, -.9, .5][i], [-63.4, -63.2, -61.7, -61.4][i], 0); }); c.khalid.feel('pleased');
    K.cut([2.5, -58.6, 4.6], [-.2, -76, 1.2], 30); K.move([1.5, -61.6, 2.7], [-.2, -76, 1.5], 4.2); TP.spawn(K.walk(c.shop3, [[-.8, -84], [2, -88]], 1.2)); yield [K.walk(c.coon, [[-.3, -69.4]], 1.6), K.walk(c.khalid, [[.75, -69.2]], 1.6), K.walk(c.air1, [[-.9, -67.4]], 1.6), K.walk(c.air2, [[.6, -67.2]], 1.6)];
    /* first shop */
    c.coon.at(-.75, -70.9, -PI / 2); c.khalid.at(-1.5, -69.5, 0); c.khalid.turnTo([-1.6, -71]); c.air1.at(1.2, -69.2, -PI / 2); c.air2.at(1.7, -70.4, -PI / 2); all.forEach(function (a) { a.snap(); }); K.cut([1.35, -74.5, 2.05], [-1.35, -70, 1.4], 30); K.move([.9, -74.1, 2], [-1.4, -70, 1.4], 4);
    c.khalid.armsTo([-60, 0, 25], [-60, 0, -25]); yield .8; c.shop1.feel('pleased'); c.shop1.armsTo([-62, 0, 0], null); c.coon.armsTo([-62, 0, 0], null); c.khalid.rest(); yield .6; yield nod(c.shop1, 2); c.coon.rest(); c.shop1.rest(); yield .4;
    /* second shop */
    c.coon.at(.75, -76.4, PI / 2); c.khalid.at(1.5, -75, 0); c.khalid.turnTo([1.6, -76.5]); c.air1.at(-.9, -74.9, PI / 2); c.air2.at(-1.6, -75.9, PI / 2); all.forEach(function (a) { a.snap(); }); K.cut([-1.4, -79.8, 2], [1.35, -75.5, 1.4], 30); K.move([-.9, -79.5, 2], [1.4, -75.5, 1.4], 6);
    c.shop2.feel('pleased'); c.shop2.armsTo([-62, 0, 0], null); c.coon.armsTo([-62, 0, 0], null); yield nod(c.coon, 2); c.coon.rest(); c.shop2.rest(); yield .3; c.khalid.turnTo(c.coon); c.coon.turnTo(c.khalid); K.cut([-1.9, -76.7, 2.05], [1.2, -75.8, 1.35], 30); K.move([-1.7, -76.6, 2], [1.2, -75.8, 1.35], 4); yield say(c.khalid, 'Local contractor', "Now they know your face. Next time they answer your call."); c.coon.feel('pleased'); yield .6;
    W.layers.market.group.visible = false; W.setTime(k);
  };
  /* ---------- water and ice ---------- */
  S.waterrun = function* () {
    var g = TP.game.s, v = g.vehicle ? W.cars[g.vehicle] : null, t = v ? v.group : W.props.truck, old = [t.position.x, t.position.y, t.rotation.z]; if (v) delete W.blocks['veh_' + g.vehicle]; W.props.loadGens.visible = W.props.loadLat.visible = false;
    c.coon.at(1.7, 13.1, .9); c.air1.at(3.5, 15.3, 0); c.air2.at(5.3, 15.6, 0); c.mae.root.visible = true; c.mae.at(1.9, 14.7, 0); c.mae.turnTo([4, 14]).feel('impatient').snap(); c.rick.root.visible = c.penny.root.visible = false; c.kurt.root.visible = false;
    K.cut([1.6, 8, 3.2], [4.2, 14.6, .8], 30); K.move([2.4, 8.3, 2.8], [4.4, 14.6, .8], 6.5); yield drive([[0, 9], [.6, 13], [1.6, 16.2], [3.4, 17.4], [5, 17.6]], 5, v); yield .2;
    var done = W.pop('water', .75, function (p) { W.puff(p.position.x, 13.5, .8, 4); }); c.air1.armsTo([-60, 0, 0], [-60, 0, 0]); c.air2.armsTo([-60, 0, 0], [-60, 0, 0]); yield [done, tell("Your team unloads pallets of water and bags of ice." + (g.vehicle === 'car' ? " In the car, it takes two trips." : ""))]; c.air1.rest(); c.air2.rest(); c.mae.feel('pleased'); yield nod(c.mae, 2); yield .4;
    if (v) W.park(g.vehicle, old[0], old[1], old[2]); else t.visible = false;
  };
  /* ---------- agreements with suppliers ---------- */
  S.bpa = function* () {
    var L = [c.shop1, c.shop2, c.shop3]; L.forEach(function (a, i) { a.root.visible = true; a.at(-2.1 + i * 1.15, -6.3 - i * .12, 0).feel(['pleased', 'neutral', 'neutral'][i]); a.turnTo([-3.6, -5.6]).snap(); }); c.rick.root.visible = false; c.coon.at(-3.35, -5.2, 0); c.coon.turnTo(c.shop1).snap();
    K.cut([-6.5, -8.4, 2.1], [-2.6, -5.7, 1.3], 28); K.move([-6.1, -8.4, 2], [-2.5, -5.7, 1.3], 4); yield .5; c.coon.armsTo([-60, 0, 0], null); c.shop1.armsTo([-60, 0, 0], null); yield 1.1; c.coon.rest(); c.shop1.rest(); yield .5;
    yield TP.office.sign(!!W.on.power, tell("Three local suppliers sign agreements at your desk, one after another. Nobody else notices."));
  };
  S.solicit = function* () { yield TP.office.sign(!!W.on.power, tell("You post the solicitation and send it to every builder in the market.")); };
  /* ---------- a phone call home ---------- */
  S.callhome = function* () {
    var k = W.time, P = W.props.phone, a = c.coon; W.setTime(.79); [c.rick, c.penny, c.brandi].forEach(function (x) { x.root.visible = false; }); a.at(-3.3, -4.95, 0); a.root.position.z = -.44; a.legPose = -82; a.armsTo([-158, 0, 20], null); a.look = [0, 14]; a.snap(); P.visible = true; a.head.add(P); P.position.set(-.36, -.05, .25); P.rotation.set(0, 0, 0);
    K.cut([-6.6, -7.7, 1.5], [-3.2, -4.9, .95], 34); K.move([-5.8, -7.7, 1.35], [-3.2, -4.9, .95], 6); a.talking = 1.6; yield 1.8; a.feel('pleased'); yield tell("It's evening there. You stay on the phone a little longer than you planned."); a.talking = 1.2; yield 1.3;
    K.cut([-6.9, -7.4, 1.8], [-1.6, -4.9, 1.2], 27); K.move([-7.4, -7.6, 2.1], [-1.6, -4.9, 1.4], 4); yield 2.4; W.scene.add(P); P.visible = false; a.root.position.z = 0; a.legPose = null; a.rest(); a.feel('neutral'); W.setTime(k);
  };
  /* ================= day 3 ================= */
  /* ---------- the power fails, if nobody fixed it ---------- */
  S.powerfail = function* () {
    S.marks(); [c.rick, c.penny, c.kurt, c.brandi, c.coon].forEach(function (a) { a.root.visible = false; }); W.setTime(.97); var L = [W.towers[0], W.towers[1]], old = L.map(function (l) { return l.position.clone(); }), who = [c.air1, c.air2], on = true;
    c.air1.at(-3.4, 12.6, 0); c.air2.at(-9.5, 13.2, 0); who.forEach(function (a) { a.armsTo([-70, 0, 0], null); });
    /* two of the tower lamps play flashlights while the towers are dark */
    TP.spawn({ next: function () { if (!on) return { done: true }; who.forEach(function (a, i) { var p = a.xy, y = a.yaw; L[i].position.set(p[0] + Math.sin(y) * 1.5, p[1] - Math.cos(y) * 1.5, .9); L[i].intensity = 9; L[i].distance = 6; }); return { done: false, value: .02 }; } });
    TP.sound('lights'); K.cut([1.6, 9.2, 3.6], [-6.4, 14.8, .7], 28); K.move([.2, 9.6, 3], [-6.6, 14.8, .8], 7); TP.spawn(K.walk(c.air1, [[-7.2, 13.1], [-10.8, 12.7]], 1.3)); TP.spawn(K.walk(c.air2, [[-6, 12.6], [-2.4, 13.4]], 1.15));
    yield tell("The camp goes dark at dinner. You spend the morning on emergency generators and fuel."); yield .6; on = false; L.forEach(function (l, i) { l.position.copy(old[i]); l.distance = 30; l.intensity = 0; });
    var P = W.props; W.setTime(.05); P.loadGens.visible = true; P.loadLat.visible = P.loadPan.visible = false; c.rick.root.visible = c.coon.root.visible = true; c.rick.at(9.2, -5.4, 1.5).feel('frustrated'); c.coon.at(8.1, -5.5, 1.5).feel('impatient'); K.cut([12, .8, 5], [8.6, -6.2, .7], 52); K.move([11.6, .4, 4.6], [9, -6.2, .7], 5);
    yield drive([[2.4, -7.2], [5.6, -7.3]], 4); P.loadGens.visible = false; yield W.pop('power', .16, function () { W.puff(11, -6.6, 1.2, 5); }); TP.sound('hum', true); TP.sound('lights'); yield say(c.rick, 'Customer', "I had to shave in the dark."); P.truck.visible = false;
  };
  /* ---------- morning of day 3 ---------- */
  S.morning3 = function* () {
    W.setTime(.1); S.marks(); [c.penny, c.brandi].forEach(function (a) { a.root.visible = false; }); c.coon.at(-.3, 4.6, PI).feel('pleased'); c.air1.at(.9, 13.4, 0); c.air2.at(-1.5, 14.6, 0); c.mae.root.visible = true; c.mae.at(1, 18, 0).feel('pleased'); c.rick.at(-1.9, 9.6, 0).feel('neutral'); c.kurt.root.visible = false;
    K.cut([1.9, 1.2, 2.5], [-1.4, 11, 1.2], 28); K.move([2.3, 1.9, 2.3], [-1.9, 12.5, 1.2], 6); TP.spawn(K.walk(c.coon, [[-.4, 11]], 1.35)); TP.spawn(K.walk(c.air1, [[.95, 6.4]], 1.4)); TP.spawn(K.walk(c.air2, [[-1.4, 11.2], [-1.5, 6.5]], 1.4)); TP.spawn(K.walk(c.mae, [[.9, 9.5]], 1.4)); TP.spawn(later(1.6, function () { c.air1.look = [0, 30]; c.coon.look = [0, -25]; })); TP.spawn(later(2.8, function () { c.coon.look = [0, 0]; }));
    yield tell("Day 3. The camp is starting to look like it might work."); yield .8;
  };
  /* ---------- a small box ---------- */
  S.gift = function* () {
    var O = TP.office, a = O.coon, r = O.rep, B = O.box; yield O.free(!!W.on.power, (function* () {
      r.root.visible = true; r.at(1.9, 3.1, 0).rest().feel('pleased'); B.visible = true; r.body.add(B); B.position.set(0, -.52, .92); B.rotation.set(0, 0, 0); r.armsTo([-62, 0, 14], [-62, 0, -14]); r.yaw = r.yawTo = TP.facing([1.9, 3.1], [.7, 4.2]); r.snap(); a.look = [0, 24];
      K.cut([-1.15, 2.35, 2.35], [.55, 5.1, 1.2], 25); K.move([-1.3, 2.75, 2.2], [.55, 5.2, 1.2], 5); yield K.walk(r, [[.62, 4.1]], 1.3); r.turnTo([.1, 6.2]); yield .45; r.armsTo([-74, 0, 6], [-74, 0, -6]); yield .35; O.scene.add(B); B.position.set(.05, 5.14, .952); B.rotation.set(0, 0, .12); TP.sound('thunk'); r.rest(); a.feel('surprised'); a.look = [16, 6]; yield .7; a.look = [0, 14];
      yield say(r, 'Contractor', "Just a thank-you for the business. And say the word, I'll move your delivery to the front of the line."); a.look = [14, 4]; a.feel('neutral'); K.cut([.9, 2.95, 2.25], [0, 5.9, 1.25], 30); K.move([.55, 3.35, 2.1], [.02, 5.6, 1.15], 2.6); r.root.visible = false; yield 1.6;
    })());
  };
  /* he doesn't take no for an answer the first time */
  S.giftUpset = function* () {
    var O = TP.office, a = O.coon, r = O.rep, B = O.box; yield O.free(!!W.on.power, (function* () {
      r.root.visible = true; B.visible = true; B.position.set(.05, 5.14, .952); B.rotation.set(0, 0, .12); r.at(.62, 4.1, 0).rest().feel('pleased'); r.turnTo([.1, 6.2]).snap(); K.cut([-1.3, 2.75, 2.2], [.55, 5.2, 1.2], 25); K.move([-1.15, 2.5, 2.3], [.6, 5, 1.25], 9); a.look = [10, 6]; a.armsTo(null, [-78, 0, 0]); yield .4; TP.sound('paper');
      yield K.tween(.6, function (k) { B.position.y = TP.lerp(5.14, 5.08, k); B.position.x = TP.lerp(.05, .24, k); }); a.rest(); a.look = [0, 12]; r.look = [18, 0]; yield .5; r.look = [0, 0]; r.feel('neutral');
      yield say(r, 'Contractor', "Oh, please. It's nothing. Everybody does this."); r.feel('frustrated'); a.feel('surprised'); r.armsTo([-58, 0, 26], [-58, 0, -26]); yield .35; K.cut([1.15, 6.7, 1.95], [.55, 4.1, 1.3], 30); K.move([1.1, 6.3, 1.9], [.58, 4.1, 1.35], 6);
      yield say(r, 'Contractor', "I pulled my crew off another job for you. And you hand it back like I'm a criminal?"); r.rest(); yield .6;
    })());
  };
  /* late: he had to push for it */
  S.giftTake = function* (late) {
    var O = TP.office, a = O.coon, r = O.rep, B = O.box; r.root.visible = false; yield O.free(!!W.on.power, (function* () {
      B.visible = true; B.position.set(.05, 5.14, .952); B.rotation.set(0, 0, .12);
      if (late) { r.root.visible = true; r.at(.62, 4.1, 0).rest().feel('pleased'); r.turnTo([.1, 6.2]).snap(); a.look = [10, 6]; K.cut([-1.3, 2.75, 2.2], [.55, 5.2, 1.2], 25); K.move([-1.2, 2.6, 2.25], [.6, 5.1, 1.2], 5); yield say(r, 'Contractor', "There. Was that so hard?"); TP.spawn(K.walk(r, [[2.6, 2.6]], 1.7)); yield 1.3; r.root.visible = false; }
      K.cut([-1.1, 3.1, 2.25], [.1, 5.5, 1.1], 30); K.move([-1.1, 3.4, 2.15], [.1, 5.6, 1.1], 4); a.look = [18, 8]; yield .3; a.armsTo([-66, 0, 0], [-66, 0, 0]); yield .45; TP.spawn(tell("You slide the box into the desk drawer and close it.")); TP.sound('paper');
      yield K.tween(.9, function (k) { B.position.set(TP.lerp(.05, 0, k), TP.lerp(5.14, 5.9, k), .952 + .13 * Math.sin(PI * Math.min(1, k * 1.4) / 2)); a.pose[0] = [-66 + 26 * k, 0, 0]; a.pose[1] = [-66 + 26 * k, 0, 0]; }); yield K.tween(.35, function (k) { B.position.z = 1.08 - .62 * k; }); B.visible = false; TP.sound('thunk'); a.rest(); a.look = [0, -30]; yield 1; a.look = [0, 25]; yield 1; a.look = [0, 0]; yield 1;
    })());
  };
  /* he picks the box up off the desk and goes */
  function* boxBack(line, mood) {
    var O = TP.office, a = O.coon, r = O.rep, B = O.box; a.look = [0, 12]; r.look = [18, 0]; yield .6; r.look = [0, 0]; r.feel(mood); r.armsTo([-62, 0, 14], [-62, 0, -14]); yield .4; r.body.add(B); B.position.set(0, -.52, .92); B.rotation.set(0, 0, 0);
    yield say(r, 'Contractor', line); TP.spawn(K.walk(r, [[2.6, 2.6]], 1.7)); yield 1.5; a.look = [0, 0]; O.scene.add(B); B.visible = false;
  }
  S.giftBack = function* () {
    var O = TP.office, a = O.coon, r = O.rep, B = O.box; yield O.free(!!W.on.power, (function* () {
      r.root.visible = true; B.visible = true; B.position.set(.24, 5.08, .952); B.rotation.set(0, 0, .12); r.at(.62, 4.1, 0).rest().feel('frustrated'); r.turnTo([.1, 6.2]).snap(); K.cut([-1.3, 2.75, 2.2], [.55, 5.2, 1.2], 25); K.move([-1.15, 2.35, 2.35], [.6, 5, 1.2], 6); a.look = [0, 24]; yield .3; a.look = [0, -24]; yield .35; a.look = [0, 24]; yield .35;
      yield boxBack("Suit yourself.", 'impatient'); a.feel('pleased'); yield .8;
    })());
  };
  /* the box comes back out of the drawer, across camp to legal, back to the man who gave it, and onto the record */
  S.box = function* () {
    var O = TP.office, a = O.coon, r = O.rep, B = O.box, on = true, t = 0; yield O.free(!!W.on.power, (function* () {
      K.cut([-1.1, 3.1, 2.25], [.1, 5.5, 1.1], 30); K.move([-1.1, 3.4, 2.15], [.1, 5.6, 1.1], 5); B.rotation.set(0, 0, .12); a.look = [18, 8]; a.armsTo([-44, 0, 0], [-44, 0, 0]); yield .5; TP.sound('thunk'); B.visible = true; TP.spawn(tell("You take the box out of the drawer and walk it over to legal."));
      yield K.tween(.35, function (k) { B.position.set(0, 5.9, .46 + .62 * k); }); yield K.tween(.9, function (k) { B.position.set(TP.lerp(0, .05, k), TP.lerp(5.9, 5.14, k), 1.08 - .128 * k * k); a.pose[0] = [-40 - 26 * k, 0, 0]; a.pose[1] = [-40 - 26 * k, 0, 0]; }); TP.sound('paper'); a.look = [14, 6]; yield .7; B.visible = false;
    })());
    TP.show('camp'); nobody(); var L = c.law, me = c.coon, box = prop('giftbox', function () { return new THREE.Mesh(B.children[0] ? B.children[0].geometry : B.geometry, new THREE.MeshLambertMaterial({ vertexColors: true })); });
    put(me, 10.3, 29.9, [10.3, 24]); me.body.add(box); box.position.set(0, -.6, .84); me.armsTo([-58, 0, 12], [-58, 0, -12]); me.snap(); put(L, 12.75, 24.75, [10.3, 26]);
    K.cut([10, 19, 3.2], [12.35, 26, 1.9], 50); K.move([10.05, 19.5, 2.8], [12.2, 25.4, 1.7], 4.5); yield K.walk(me, [[10.35, 25.3], [11.5, 24.45]], 2.1); me.turnTo(L); L.turnTo(me); yield .4;
    me.armsTo([-74, 0, 8], [-74, 0, -8]); L.armsTo([-62, 0, 14], [-62, 0, -14]); yield .5; L.body.add(box); box.position.set(0, -.56, .88); TP.sound('paper'); me.rest(); L.look = [22, 0]; me.look = [0, 12]; yield .7;
    K.cut([11.25, 22.2, 1.95], [12.6, 24.8, 1.45], 34); K.move([11.4, 22.4, 1.9], [12.6, 24.8, 1.5], 5); L.look = [0, 0]; L.feel('surprised'); yield say(L, 'Legal officer', "How long has this been in your drawer?"); me.feel('confused'); me.look = [14, -14]; yield .3;
    L.rest(); box.visible = false; K.cut([13.6, 22.3, 2.05], [11.75, 24.5, 1.4], 34); K.move([13.4, 22.3, 2], [11.7, 24.5, 1.4], 5); yield tell("They tell you to give it back and write down what happened."); S.hideProps(); L.rest(); L.root.visible = false;
    yield O.free(!!W.on.power, (function* () {
      B.visible = true; r.root.visible = true; r.at(.62, 4.1, 0).rest().feel('confused'); r.turnTo([.1, 6.2]).snap(); B.position.set(.24, 5.08, .952); K.cut([-1.3, 2.75, 2.2], [.55, 5.2, 1.2], 25); K.move([-1.15, 2.35, 2.35], [.6, 5, 1.2], 6); yield boxBack("Rules are rules. No hard feelings.", 'neutral'); r.root.visible = false;
      O.laptop.visible = true; O.laptop.position.set(0, 5.12, .952); a.look = [16, 0]; a.armsTo([-58, 0, 12], [-58, 0, -12]); K.cut([1.1, 2.7, 2.3], [-.1, 5.5, 1.15], 30); K.move([.9, 3, 2.1], [-.1, 5.6, 1.2], 4);
      TP.spawn({ next: function () { if (!on) return { done: true }; t += .11; var s = Math.floor(t * 9) % 2; a.pose[0] = [-58 - 7 * s, 0, 12]; a.pose[1] = [-65 + 7 * s, 0, -12]; if (!TP.skipping) TP.sound('key'); return { done: false, value: .11 }; } }); yield 2.4; on = false; a.feel('pleased'); yield .6;
    })());
  };
  /* ---------- field ordering officers ---------- */
  S.foo = function* () {
    var P = W.props, X = 7.4, Y = 3.6, kids = [c.air1, c.mae, c.air2], on = true, t = 0; P.school.visible = true; P.school.position.set(X, Y, P.school.position.z); kids.forEach(function (a, i) { a.root.visible = true; a.at(X + [-1.3, 0, 1.3][i], Y - .1, PI).rest().feel('neutral'); a.root.position.z = -.33; a.legPose = -84; a.armsTo([-48, 0, 16], [-40, 0, -20]); a.look = [6, 0]; a.snap(); var p = P.pads[i]; p.visible = true; p.position.set(X + [-1.3, 0, 1.3][i], Y + .42, .83); p.rotation.set(.25, 0, PI); });
    c.coon.at(X - 1.25, Y + 2.75, 0).feel('neutral'); c.coon.turnTo([X, Y]).snap(); c.coon.armsTo(null, [-95, 0, -50]); c.coon.talking = 3;
    TP.spawn({ next: function () { if (!on) return { done: true }; t += .1; kids.forEach(function (a, i) { a.pose[1] = [-40, 0, -20 + 7 * Math.sin(t * 9 + i * 2)]; a.look = [Math.sin(t * .9 + i * 1.7) > 0 ? 24 : 2, 0]; }); return { done: false, value: .1 }; } });
    K.cut([X - 3.5, Y + 3.8, 2.6], [X + .1, Y + .3, 1], 29); K.move([X - 3.1, Y + 3.9, 2.4], [X + .1, Y + .3, 1], 4); yield 2.6; K.cut([X + 1.9, Y - 3.3, 2.5], [X - .4, Y + 1.9, 1.25], 28); K.move([X + 1.4, Y - 3.5, 2.3], [X - .4, Y + 1.9, 1.3], 5); c.coon.talking = 2.4;
    yield tell("Three people from the units sit through your training in folding chairs, taking notes."); c.mae.look = [0, 0]; c.coon.armsTo(null, [0, 0, 0]); c.coon.feel('pleased'); yield .6; on = false; kids.forEach(function (a) { a.root.position.z = 0; a.legPose = null; a.rest(); });
  };
  /* ---------- the construction agreement: a site walk, tape measures, then the signature ---------- */
  S.idiq = function* () {
    var P = W.props, t = P.tape, crew = [c.moe, c.shop1, c.shop2, c.khalid, c.shop3]; [c.rick, c.brandi, c.kurt, c.penny].forEach(function (a) { a.root.visible = false; }); c.coon.at(-3.35, -5.1, 0).feel('neutral'); c.coon.armsTo([-60, 0, 18], [-48, 0, -22]);
    crew.forEach(function (a, i) { a.root.visible = true; a.at([-4.7, -3.6, -2.4, -1.5, -5.5][i], [-6.5, -7, -6.8, -6.1, -5.9][i], 0).rest().feel(['pleased', 'neutral', 'neutral', 'pleased', 'neutral'][i]); a.turnTo(c.coon).snap(); });
    K.cut([-1.2, -10.4, 4.3], [-3.4, -5.5, 1.1], 28); K.move([-1.9, -10.5, 4], [-3.4, -5.5, 1.15], 5); c.coon.talking = 1.8; yield 1.1; TP.spawn(nod(c.moe, 2)); TP.spawn(later(.5, function () { TP.spawn(nod(c.shop2, 2)); })); yield 1.5;
    /* out across the camp */
    c.moe.at(-4.4, 13.2, PI / 2); c.shop1.at(-5, 13.2, -PI / 2); c.moe.armsTo([-45, 0, 0], null); c.shop1.armsTo([-40, 0, 0], null); c.shop2.at(-1.1, 11.8, PI); c.khalid.at(-.2, 12.3, PI); c.shop3.at(-7.6, 13.1, PI); c.shop3.look = [-18, 0]; c.shop2.armsTo([-90, 0, 0], null); c.coon.at(-2.6, 12.1, 0); c.coon.turnTo([-6, 15]).snap(); crew.forEach(function (a) { a.snap(); }); t.visible = true; var on = true;
    TP.spawn({ next: function () { if (!on) return { done: true }; var a = c.shop1.xy, b = c.moe.xy; t.scale.x = Math.max(.1, Math.abs(b[0] - a[0]) - .6); t.position.set((a[0] + b[0]) / 2, 13.05, .95); return { done: false, value: .02 }; } });
    var sails = W.layers.shade.group, had = sails.visible; sails.visible = false; if (W.layers.bunkers.group.visible) { K.cut([-.4, 13.6, 2.7], [-7, 13.3, .8], 26); K.move([-.8, 13.5, 2.9], [-8, 13.2, .7], 6); } else { K.cut([.6, 8, 3.6], [-6.4, 15, .7], 28); K.move([-.3, 7.6, 4], [-7, 15, .7], 6); } TP.spawn(K.walk(c.shop1, [[-9.4, 13.2]], 1.5)); TP.spawn(K.walk(c.shop3, [[-11.2, 13.1]], 1.2));
    yield tell("Contractors crowd your Conex for a site walk, then fan out across the camp with tape measures."); on = false; t.visible = false; sails.visible = had; yield TP.office.sign(!!W.on.power, tell("One contract, competed once. From here on, you just order against it."));
  };
  /* ---------- tents out, housing in ---------- */
  S.housing = function* () {
    var P = W.props, k = W.time; yield TP.office.sign(!!W.on.power); W.setTime(.3); [c.air1, c.air2, c.brandi, c.kurt, c.penny, c.rick].forEach(function (a) { a.root.visible = false; }); c.coon.at(-1.9, 13.2, 0); c.coon.turnTo([-8, 17]).snap(); K.cut([4.4, 7.6, 8.4], [-7.4, 18.6, .3], 28); K.move([2.6, 8, 7.4], [-7.6, 18.6, .5], 7); yield .6;
    TP.spawn(tell("The tent rows come down and housing units go up in their place.")); yield W.unpop('tents', .13, function (p) { W.puff(p.position.x, p.position.y, 1.5, 4); TP.sound('paper'); }); yield .25; yield W.pop('housing', .2, function (p) { W.puff(p.position.x, p.position.y - 1.6, 1.3, 4); }); yield .7;
    /* first night's owner tries the door */
    c.air1.root.visible = c.rick.root.visible = true; c.air1.at(-5.05, 13.7, 0).rest().feel('pleased'); c.rick.at(-6.6, 12.9, 0).feel('pleased'); c.rick.turnTo(c.air1).snap(); c.coon.at(-7.7, 13, 0); c.coon.turnTo(c.air1).snap(); K.cut([-1.2, 12.9, 2.3], [-5.7, 13.5, 1.35], 27); K.move([-1.5, 12.9, 2.1], [-5.7, 13.5, 1.35], 4); yield .8; c.air1.armsTo([-150, 0, 0], null);
    if (TP.game.idiqLive()) yield tell("The order came with air conditioning in every unit."); else yield 1.6; c.air1.rest(); c.coon.feel('pleased'); yield .5; W.setTime(k);
  };
  /* ---------- a late night with the receipts ---------- */
  S.files = function* () {
    var O = TP.office, a = O.coon, on = true, t = 0; yield O.free(false, (function* () {
      O.laptop.visible = O.receipts.visible = true; O.laptop.position.set(0, 5.12, .952); O.receipts.position.set(-.55, 5.05, .952); a.look = [16, 0]; a.armsTo([-58, 0, 12], [-58, 0, -12]);
      TP.spawn({ next: function () { if (!on) return { done: true }; t += .11; var s = Math.floor(t * 9) % 2, rest = Math.sin(t * .8) > .75; a.pose[0] = [rest ? -50 : -58 - 7 * s, 0, 12]; a.pose[1] = [rest ? -50 : -65 + 7 * s, 0, -12]; if (!rest && !TP.skipping) TP.sound('key'); return { done: false, value: .11 }; } });
      K.cut([1.1, 2.7, 2.3], [-.1, 5.5, 1.15], 30); K.move([.8, 3.1, 2.05], [-.1, 5.6, 1.2], 7); yield 1.2; TP.spawn(later(1.6, function () { a.look = [14, 34]; })); TP.spawn(later(2.6, function () { a.look = [16, 0]; })); yield tell("Late at night, one lamp on, you type with a stack of receipts beside you."); a.look = [-6, 0]; a.feel('impatient'); yield .9; on = false;
    })()); TP.show('camp');
  };
  /* ---------- bunkers: award, then get the builder through the gate ---------- */
  S.award = function* () { yield TP.office.sign(!!W.on.power, tell("You sign the award at your desk, alone.")); };
  S.access = function* () {
    var P = W.props; W.layers.shade.group.visible = false; P.loadGens.visible = P.loadLat.visible = false; P.loadPan.visible = true; [c.rick, c.brandi, c.kurt, c.penny].forEach(function (a) { a.root.visible = false; }); c.air2.at(1.95, -7.2, 0).rest().feel('neutral'); c.air2.turnTo([0, -14]).snap(); c.coon.at(-1.75, -8.7, 0); c.coon.turnTo([0, -14]).snap();
    K.cut([1.35, -.8, 2.6], [.2, -11, 1.2], 30); K.move([1.4, -1.4, 2.5], [.2, -11, 1.2], 5); var d = drive([[0, -27], [0, 10.8]], 5.2), on = true, n = 0; TP.spawn(d); yield .7;
    TP.spawn({ next: function () { if (!on) return { done: true }; n++; c.air2.armsTo(null, n % 2 ? [-150, 0, -20] : [-80, 0, -10]); return { done: false, value: .34 }; } }); yield tell("A gate guard waves the builder's trucks onto the base."); on = false; c.air2.rest();
    c.coon.at(-1.2, 7.3, 0); c.coon.turnTo([-3, 11]).snap(); K.cut([2.6, 4.4, 3.6], [-2.8, 10.4, .8], 28); K.move([2.2, 5, 3.3], [-3, 10.4, .8], 4); yield until(d); yield .3; P.loadPan.visible = false; c.coon.at(-4.3, 7.3, 0); c.coon.turnTo([-4.6, 11]).snap(); K.cut([-8.6, 4.2, 3.3], [-4.2, 10.3, .7], 27); K.move([-8.9, 4.6, 3], [-4.3, 10.3, .7], 3.5); P.mats.visible = true; TP.sound('thunk'); W.puff(-5.4, 11, 1.4, 6); W.puff(-3, 11, 1.4, 6); yield K.tween(.4, function (k) { P.mats.scale.z = Math.max(.01, k); }); yield 1.4; W.layers.shade.group.visible = !!W.on.shade;
  };
  /* ================= day 4 ================= */
  function nobody() { Object.keys(c).forEach(function (n) { c[n].root.visible = false; }); }
  /* stand someone somewhere, looking at a point or a person */
  function put(a, x, y, face, mood) { a.root.visible = true; a.root.position.z = 0; a.legPose = null; a.speed = 0; a.at(x, y, 0).rest().feel(mood || 'neutral'); a.look = [0, 0]; a.turnTo(face).snap(); return a; }
  function sit(a, x, y, yaw, z, mood) { put(a, x, y, [x + Math.sin(yaw), y - Math.cos(yaw)], mood); a.root.position.z = z; a.legPose = -84; a.snap(); return a; }
  /* the vehicles nobody picked leave when something gets built on the lot */
  function clearLot() { ['car', 'van', 'truck'].forEach(function (n) { if (n !== TP.game.s.vehicle) W.park(n); }); }
  /* repeat something until the scene says stop */
  function loop(every, fn) { var L = { on: true }, n = 0; TP.spawn({ next: function () { if (!L.on) return { done: true }; fn(n++); return { done: false, value: every }; } }); return L; }
  /* one-night events come out of the shot when something else happens on the same ground */
  function stash() { var L = ['movie', 'cookout', 'bazaar', 'band'].filter(function (n) { return W.on[n]; }); L.forEach(function (n) { W.layers[n].group.visible = false; }); return function () { L.forEach(function (n) { W.layers[n].group.visible = true; }); }; }
  var made = {}; function prop(n, build) { if (!made[n]) { made[n] = build(new TP.Parts()); W.scene.add(made[n]); } made[n].visible = true; return made[n]; }
  S.hideProps = function () { Object.keys(made).forEach(function (n) { made[n].visible = false; made[n].rotation.set(0, 0, 0); W.scene.add(made[n]); }); };
  function jug(P, x, y, z, col) { return P.box([.3, .2, .38], [x, y, z + .19], col).box([.16, .06, .05], [x, y, z + .42], col).cyl(.035, .06, [x + .1, y, z + .41], '#f4f1ea'); }

  S.morning4 = function* () {
    W.setTime(.09); S.marks(); nobody(); put(c.coon, -1.2, -5, [-.4, -9], 'neutral'); put(c.air1, .25, 10, [.25, -20]); put(c.mae, 1.15, 11.1, [1.15, -20], 'pleased'); put(c.air2, .3, 12.6, [.3, -20], 'impatient');
    K.cut([-.7, -10.6, 2.2], [-.3, 0, 1.1], 30); K.move([-.9, -10.2, 2], [-.4, 0, 1.15], 5.5); TP.spawn(K.walk(c.air1, [[.25, -9]], 3.4)); TP.spawn(K.walk(c.mae, [[1.15, -8]], 3.4)); TP.spawn(K.walk(c.air2, [[.3, -6.5]], 3.4));
    TP.spawn(tell("Day 4.")); yield 1.2; c.coon.armsTo([-165, 0, -14], [-165, 0, 14]); c.coon.look = [-14, 0]; yield 1.3; c.coon.rest(); c.coon.look = [0, 40]; yield 1.4; c.coon.look = [0, 20]; yield .8;
  };
  /* ---------- trouble at home ---------- */
  S.homeRing = function* (line) {
    var O = TP.office, a = O.coon, P = W.props.phone; yield O.free(!!W.on.power, (function* () {
      O.scene.add(P); P.visible = true; P.position.set(.3, 4.93, .975); P.rotation.set(0, PI / 2, .25); O.laptop.visible = true; O.laptop.position.set(-.18, 5.14, .952); a.look = [16, 0]; a.armsTo([-58, 0, 12], [-58, 0, -12]);
      K.cut([1.05, 3.05, 2.1], [.05, 5.4, 1.1], 28); K.move([.85, 3.35, 1.95], [.08, 5.4, 1.1], 5); yield .9;
      var L = loop(.045, function (n) { var on = n % 36 < 20; P.position.x = .3 + (on ? (n % 2 ? .008 : -.008) : 0); P.rotation.z = .25 + (on ? (n % 2 ? .03 : -.03) : 0); if (on && n % 5 === 0) TP.sound('key'); }); yield .8; a.look = [18, 16]; a.feel('surprised'); a.rest(); yield .5;
      yield tell(line || "Your phone is buzzing on the desk. It's a number from home."); a.feel('impatient'); yield .4; L.on = false;
    })());
  };
  S.homeDeal = function* () {
    var P = W.props.phone, a = c.coon; TP.show('camp'); S.marks(); nobody(); put(a, -1.5, -5.7, [-6, -5.9], 'impatient'); P.visible = true; a.head.add(P); P.position.set(-.36, -.05, .25); P.rotation.set(0, 0, 0); a.armsTo([-158, 0, 20], null); a.talking = 9; a.snap();
    K.cut([-7.2, -7.8, 2], [-2.6, -5.6, 1.25], 30); K.move([-7.5, -7.4, 1.8], [-2.7, -5.6, 1.25], 8.5); TP.spawn(tell("You pace outside the Conex on the phone, sorting it out."));
    yield K.walk(a, [[-4.3, -5.9]], 1.5); a.turnTo([4, -6]); a.armsTo([-158, 0, 20], [-55, 0, 20]); yield .7; a.armsTo([-158, 0, 20], [0, 0, 0]); yield K.walk(a, [[-2, -5.7]], 1.5); a.turnTo([-6, -8.5]); a.talking = 0; a.feel('neutral'); a.look = [12, 0]; yield 1; a.look = [0, 0]; a.rest(); a.feel('pleased'); P.visible = false; W.scene.add(P); yield .9; a.feel('neutral');
  };
  S.homeLeave = function* () {
    var O = TP.office, a = O.coon, P = W.props.phone; yield O.free(!!W.on.power, (function* () {
      O.scene.add(P); P.visible = true; P.position.set(.3, 4.93, .975); P.rotation.set(0, PI / 2, .25); O.laptop.visible = true; O.laptop.position.set(-.18, 5.14, .952); a.look = [18, 16]; a.feel('impatient'); K.cut([.95, 3.2, 2], [.08, 5.4, 1.1], 28); K.move([1.1, 2.9, 2.2], [.02, 5.4, 1.1], 6); yield .5; a.armsTo(null, [-74, 0, 4]); yield .45; TP.sound('paper');
      yield K.tween(.5, function (k) { P.rotation.y = PI / 2 - PI * k; P.position.z = .975 + .14 * Math.sin(PI * k); }); TP.sound('thunk'); TP.spawn(tell("You turn the phone face down and go back to work.")); a.rest(); yield .5; a.look = [16, 0]; a.feel('neutral');
      var L = loop(.11, function (n) { a.pose[0] = [-58 - 7 * (n % 2), 0, 12]; a.pose[1] = [-65 + 7 * (n % 2), 0, -12]; TP.sound('key'); }); yield 2; a.look = [18, 16]; yield .8; a.look = [16, 0]; yield 1; L.on = false;
    })()); P.visible = false; W.scene.add(P); TP.show('camp');
  };
  /* ---------- shade over the walkways ---------- */
  S.shade = function* () {
    var k = W.time; W.setTime(.4); nobody(); put(c.shop1, -3.3, 1.6, [0, 1]); put(c.shop2, 3.4, 6.2, [0, 6]); put(c.khalid, 1.7, -2.4, [0, 2], 'pleased'); put(c.coon, .8, -2.7, [0, 2]);
    K.cut([2.6, -9.4, 6.4], [0, 3, 1.4], 30); K.move([1.6, -8.4, 5.6], [0, 3.4, 1.6], 6); yield .5; TP.spawn(tell("Shade sails go up over the main walkways.")); yield W.pop('shade', .34, function (p) { W.puff(p.position.x + (Math.random() - .5) * 3, p.position.y, .8, 2); }); yield .7;
    /* the same road at noon, now with people on it */
    put(c.rick, .55, 2.9, [-.5, 2.6], 'pleased'); put(c.coon, -.6, 2.6, c.rick); put(c.air1, -.8, 13, [-.8, 0]); put(c.mae, .2, 12, [.2, 0], 'pleased'); put(c.air2, 1.1, -1.5, [1.1, 10]); c.shop1.root.visible = c.shop2.root.visible = c.khalid.root.visible = false; K.cut([-2.1, -2.2, 1.7], [.2, 3.6, 1.45], 30); K.move([-1.9, -1.6, 1.65], [.2, 3.6, 1.5], 5); TP.spawn(K.walk(c.air1, [[-.8, 5.5]], 1.5)); TP.spawn(K.walk(c.mae, [[.2, 5]], 1.5)); TP.spawn(K.walk(c.air2, [[1.2, 7]], 1.4)); c.rick.look = [-22, 0]; yield .9; c.rick.look = [0, 0];
    yield tell(TP.game.idiqLive() ? "People stop walking the long way around. The order came with misting fans." : "People stop walking the long way around."); yield .5; W.setTime(k);
  };
  /* ---------- the dining facility ---------- */
  S.dining = function* () {
    var k = W.time, back = stash(); clearLot(); W.setTime(.34); nobody(); put(c.coon, 6.4, 4.2, [8.6, 9]); put(c.shop3, 7.5, 4.5, [8.6, 9]);
    K.cut([2.6, 1.8, 4.6], [8.4, 9.4, .8], 28); K.move([3.4, 2.4, 4], [8.4, 9.4, .9], 6); yield .5; yield W.pop('dining', .4, function (p) { W.puff(p.position.x, 7.8, 1.6, 5); }); yield .5;
    W.setTime(.46); c.shop3.root.visible = false; put(c.rick, 6.1, 7.35, [6.3, 9], 'pleased'); put(c.air1, 5.25, 7.0, c.rick); put(c.penny, 4.5, 6.5, c.air1); sit(c.brandi, 8.25, 6.68, PI, -.36, 'pleased'); sit(c.kurt, 8.95, 8.02, 0, -.36, 'pleased'); sit(c.air2, 9.05, 6.68, PI, -.36); sit(c.coon, 8.15, 8.02, 0, -.36, 'pleased');
    [c.brandi, c.kurt, c.air2, c.coon].forEach(function (a) { a.armsTo([-50, 0, 12], [-50, 0, -12]); a.snap(); }); c.kurt.talking = 3; c.air2.look = [0, 25]; K.cut([5.9, 1.9, 3.3], [7.2, 8, 1], 30); K.move([6.5, 2, 3], [7.25, 8, 1], 6); TP.spawn(later(.7, function () { c.rick.armsTo([-62, 0, 0], [-62, 0, 0]); }));
    yield tell("A second serving line opens and the tables fill up." + (TP.game.idiqLive() ? " The order came with a dessert bar." : "")); yield .7; back(); W.setTime(k);
  };
  /* ---------- armored vehicles ---------- */
  S.armor = function* () {
    var k = W.time, back = stash(); yield TP.office.sign(!!W.on.power); W.setTime(.3); nobody(); put(c.coon, 3.6, 20.6, [6, 25]); put(c.kurt, 4.7, 20.3, [6, 25]); K.cut([1, 14.6, 4.8], [6, 24.6, .9], 28); K.move([1.8, 14.8, 4.2], [6.1, 24.6, 1], 5); yield .3; yield W.pop('armor', .55, function (p) { W.puff(p.position.x, 24, 1.8, 7); }); c.kurt.feel('pleased'); c.coon.look = [0, -20]; yield .9;
    var V = W.layers.armor.parts, home = V.map(function (p) { return p.position.clone(); }), y = [-1, 6.4, 13.8], on = true; put(c.coon, -2.1, -9.4, [0, -12], 'pleased'); put(c.air2, 2, -8, [0, -10]); c.kurt.root.visible = false; V.forEach(function (p, i) { p.position.set(0, y[i], 0); }); TP.sound('engine', true);
    TP.spawn({ next: function () { if (!on) return { done: true }; return { done: false, value: { update: function (dt) { V.forEach(function (p, i) { p.position.y -= 5.2 * dt; p.position.z = .03 * Math.sin(p.position.y * 2.3 + i); if (Math.random() < dt * 14) W.puff(p.position.x, p.position.y + 2.4, .9, 2); }); return true; } } }; } });
    K.cut([3.4, -21.5, 1.5], [0, -8, 1.5], 32); K.move([3.7, -23.5, 1.7], [-.2, -12, 1.4], 6); c.coon.armsTo([-150, 0, 0], null); TP.spawn(tell("A convoy of armored vehicles rolls out the gate.")); yield 3.6; c.coon.root.visible = false; K.cut([-2.7, -6.9, 3.1], [.3, -24, .6], 30); yield 2.2; on = false; TP.sound('engine', false); V.forEach(function (p, i) { p.position.copy(home[i]); }); back(); W.setTime(k);
  };
  /* ---------- the overdue invoice ---------- */
  S.invoice = function* () {
    var k = W.time, P = W.props.pads[0], a = c.coon, h = c.khalid; W.layers.market.group.visible = true; W.setTime(.32); nobody(); put(h, -2.35, -70.9, [0, -70.9]); put(c.shop2, 2.3, -76.4, [0, -76.4]); put(c.shop3, -2.2, -79.6, [0, -79.6]); put(a, .3, -66.4, [-.4, -71]); put(c.air1, 1, -65.2, [0, -71]); put(c.air2, -.4, -64.6, [0, -71]);
    K.cut([2.3, -62.4, 3], [-.7, -71, 1.2], 30); K.move([1.9, -63.6, 2.6], [-.8, -71, 1.3], 3); TP.spawn(K.walk(c.air1, [[1.2, -69]], 1.6)); TP.spawn(K.walk(c.air2, [[.5, -67.6]], 1.4)); yield K.walk(a, [[-.75, -70.9]], 1.7); a.turnTo(h); yield .3;
    K.cut([.7, -74, 2], [-1.5, -70.7, 1.35], 29); K.move([.35, -73.6, 1.95], [-1.55, -70.7, 1.4], 7); P.visible = true; P.rotation.set(0, 0, PI / 2); a.armsTo([-64, 0, 0], [-64, 0, 0]); P.position.set(-1.2, -70.9, 1.12); h.look = [14, 0]; yield .7; h.feel('surprised'); h.armsTo([-62, 0, 0], [-62, 0, 0]); yield .4; TP.sound('paper'); yield K.tween(.5, function (t) { P.position.x = TP.lerp(-1.2, -1.86, t); }); a.rest(); yield .5; P.visible = false; h.rest(); h.look = [0, 0]; h.feel('pleased');
    yield say(h, 'Local contractor', "Thank you. I wasn't going to ask."); yield nod(a, 1); a.feel('pleased'); yield .6; W.layers.market.group.visible = false; W.setTime(k);
  };
  /* ---------- resupply: one call if the agreements are in place, a trip downtown if not ---------- */
  S.resupply = function* () {
    var g = TP.game.s, k = W.time, back = stash(); nobody();
    if (g.done.bpa) {
      var t = W.props.truck; W.props.loadGens.visible = W.props.loadLat.visible = W.props.loadPan.visible = false; put(c.coon, 2.4, 12, [4, 15]); put(c.air1, 7.3, 15.4, [5, 14.4]); put(c.shop1, 5.9, 15.6, [4.5, 14]); c.shop1.root.visible = false; K.cut([1.6, 6.8, 3.4], [4.4, 14.8, .8], 30); K.move([2.6, 6.9, 3], [4.7, 14.8, .8], 6); yield drive([[0, 7], [.5, 13], [1.6, 16.2], [3.4, 17.4], [5, 17.6]], 5.4); yield .2; c.shop1.root.visible = true; c.shop1.armsTo([-60, 0, 0], [-60, 0, 0]);
      yield [W.pop('water', .6, function (p) { W.puff(p.position.x, 13.5, .8, 4); }), tell("A supplier's truck pulls into the yard on its own and starts unloading.")]; c.shop1.rest(); c.coon.feel('pleased'); yield .8; t.visible = false;
    } else {
      var v = g.vehicle ? W.cars[g.vehicle] : null, m = v ? v.group : W.props.truck, old = [m.position.x, m.position.y, m.rotation.z]; if (v) delete W.blocks['veh_' + g.vehicle]; W.props.loadGens.visible = W.props.loadLat.visible = W.props.loadPan.visible = false;
      W.layers.market.group.visible = true; W.setTime(.3); m.visible = true; m.position.set(2.5, -59.6, 0); m.rotation.z = .2;
      var pile = prop('pile', function (P) { for (var i = 0; i < 9; i++) jug(P, -.35 + (i % 3) * .35, (i / 3 | 0) * .26 - .26, 0, i % 3 === 2 ? '#c4372f' : '#4f9fd0'); for (i = 0; i < 4; i++) jug(P, -.18 + (i % 2) * .36, (i / 2 | 0) * .26 - .13, .4, i % 2 ? '#c4372f' : '#4f9fd0'); return P.mesh(); }); pile.position.set(-1.5, -61.8, 0);
      var one = prop('jug1', function (P) { return jug(P, 0, 0, 0, '#4f9fd0').mesh(); }), two = prop('jug2', function (P) { return jug(P, 0, 0, 0, '#c4372f').mesh(); }); put(c.shop1, -2.5, -61.6, [0, -61.2], 'pleased'); put(c.coon, -.5, -60.2, [-1.6, -61.6]); put(c.air1, -.9, -61.6, [2.4, -61.8]); put(c.air2, -1.2, -62.6, [2.4, -62.4]);
      [[c.air1, one], [c.air2, two]].forEach(function (q) { q[0].body.add(q[1]); q[1].position.set(0, -.48, .74); q[0].armsTo([-58, 0, 0], [-58, 0, 0]); q[0].snap(); }); K.cut([-.7, -67.6, 2.7], [.1, -61, .95], 30); K.move([-.1, -67.6, 2.5], [.5, -61, .95], 6.5); TP.spawn(tell("Your team loads water and fuel cans into the vehicle in a market lot." + (g.vehicle === 'car' ? " In the car, it takes two trips." : "")));
      yield [K.walk(c.air1, [[1.2, -62], [1.7, -62.4]], 1.4), K.walk(c.air2, [[.6, -63.2], [2.5, -63.4]], 1.3)]; c.air1.turnTo([2.4, -60]); c.air2.turnTo([2.5, -60]); yield .4; one.visible = false; TP.sound('thunk'); c.air1.rest(); yield .4; two.visible = false; TP.sound('thunk'); c.air2.rest(); c.shop1.armsTo([-140, 0, 0], null); yield 1.5;
      S.hideProps(); W.layers.market.group.visible = false; if (v) W.park(g.vehicle, old[0], old[1], old[2]); else m.visible = false; W.set('water', true); W.setTime(k);
    }
    back();
  };
  /* ================= camp upgrades and one-night events ================= */
  S.gym = function* () {
    nobody(); put(c.coon, -9.2, 29, [-12, 29.6]); K.cut([-7.9, 27.3, 2.5], [-12.3, 29.9, 1], 30); K.move([-8.3, 27.4, 2.3], [-12.3, 29.9, 1.05], 7); yield W.pop('gym', .1, function () { W.puff(-12, 28.4, 2, 8); }); yield .5; c.coon.root.visible = false; K.cut([-6.9, 28.3, 2.5], [-12.1, 29.7, 1], 30); K.move([-7.3, 27.9, 2.3], [-12.1, 29.7, 1.05], 6);
    put(c.air1, -12.4, 30.02, [-12.4, 28]); put(c.rick, -10.95, 30.02, [-10.95, 28], 'frustrated'); put(c.mae, -10.65, 28.15, [-10.65, 29], 'impatient'); [c.air1, c.rick].forEach(function (a) { a.armsTo([-95, 0, 0], [-95, 0, 0]); });
    var L = loop(.42, function (n) { c.air1.armsTo(n % 2 ? [-168, 0, 0] : [-105, 0, 14], n % 2 ? [-168, 0, 0] : [-105, 0, -14]); if (n % 2) c.rick.armsTo([-60, 0, 0], [-60, 0, 0]); else c.rick.armsTo([-20, 0, 0], [-20, 0, 0]); c.mae.armsTo(n % 2 ? [-88, 0, 0] : [-40, 0, 0], n % 2 ? [-40, 0, 0] : [-88, 0, 0]); TP.sound('step'); }); yield tell("Racks and weights go in. By evening people are lifting."); yield .7; L.on = false;
  };
  S.coffee = function* () {
    nobody(); put(c.coon, -1.2, 1.4, [-3.4, 2.6]); var car = W.cars[TP.game.s.vehicle || 'van'].group, was = car.visible; car.visible = false; K.cut([-4.7, -1.7, 2.5], [-2.9, 2.6, 1.2], 26); K.move([-4.3, -1.8, 2.3], [-2.8, 2.6, 1.25], 7); yield W.pop('coffee', .4, function (p) { W.puff(-3.4, 2.3, 1.3, 6); }); yield .3;
    put(c.mae, -3.4, 3.62, [-3.3, 1], 'pleased'); put(c.rick, -3.2, 1.75, c.mae, 'pleased'); put(c.air1, -2.5, .95, c.rick); put(c.air2, -1.6, .8, [-4, 1.2]); put(c.coon, -.75, .7, [-4, 1.1]); c.mae.armsTo([-62, 0, 0], null); yield .5; c.rick.armsTo([-62, 0, 0], null); TP.spawn(later(1.2, function () { c.air2.look = [0, -30]; c.rick.rest(); c.mae.rest(); }));
    yield tell("A plywood counter, an espresso machine and a line out the door."); yield .5; car.visible = was;
  };
  S.sports = function* () {
    nobody(); put(c.coon, -9.3, 28.2, [-6.8, 29.6]); K.cut([-3.6, 25.9, 3.4], [-6.9, 29.5, 1.2], 30); K.move([-3.9, 26.2, 3], [-6.9, 29.5, 1.3], 7); yield W.pop('sports', .5, function () { W.puff(-6.8, 28.2, 2, 8); }); c.coon.root.visible = false;
    var T = [[c.air1, -7.7, 28.2], [c.rick, -6, 31], [c.mae, -5.9, 28.3], [c.air2, -7.8, 30.9]]; T.forEach(function (q) { put(q[0], q[1], q[2], [q[1], 29.6], 'pleased'); }); var ball = prop('ball', function () { return new THREE.Mesh(new THREE.SphereGeometry(.13, 14, 10), new THREE.MeshLambertMaterial({ color: 0xf4f1ea })); }); ball.castShadow = true;
    TP.spawn(tell("A net goes up on the gravel and a game starts before it's tied off.")); for (var i = 0; i < 5; i++) { var a = T[i % 4], b = T[(i + 1) % 4]; a[0].armsTo([-160, 0, 6], [-160, 0, -6]); TP.sound('step'); (function (a, b) { TP.spawn(later(.25, function () { a[0].rest(); })); TP.spawn(later(.55, function () { b[0].armsTo([-150, 0, 6], [-150, 0, -6]); })); })(a, b); yield K.tween(.85, function (k) { ball.position.set(TP.lerp(a[1], b[1], k), TP.lerp(a[2] + (a[2] < 29.6 ? .3 : -.3), b[2] + (b[2] < 29.6 ? .3 : -.3), k), 1.95 + 1.5 * 4 * k * (1 - k) * .9); }, false); }
    S.hideProps(); T.forEach(function (q) { q[0].rest(); }); yield .4;
  };
  S.barber = function* () {
    nobody(); put(c.coon, 10.6, 13.8, [12.6, 16]); K.cut([6.6, 14.4, 2.5], [12.4, 15.6, 1.2], 26); K.move([7.1, 14.6, 2.2], [12.4, 15.5, 1.3], 7); yield W.pop('barber', .4, function () { W.puff(11.8, 16, 1.5, 6); }); yield .3; sit(c.rick, 12.67, 16, -PI / 2, -.32, 'neutral'); put(c.shop2, 12.8, 15.25, c.rick, 'pleased'); put(c.air1, 11.5, 14.4, c.rick); put(c.air2, 11.9, 13.7, c.air1); c.coon.root.visible = false;
    var L = loop(.24, function (n) { c.shop2.armsTo([-105 - 10 * (n % 2), 0, 14], [-95, 0, -10]); if (n % 3 === 0) TP.sound('key'); }); TP.spawn(later(1.4, function () { c.rick.feel('pleased'); })); yield tell("A barber chair under an awning, a local barber, and a line of people waiting."); L.on = false; yield .5;
  };
  S.laundry = function* () {
    var g = W.props.cable.visible; W.props.cable.visible = false; nobody(); put(c.coon, -9.4, 3.2, [-12.6, 1.8]); K.cut([-6.8, -.9, 2.8], [-12.2, 1.8, 1], 28); K.move([-7.3, -.4, 2.5], [-12.2, 1.8, 1.05], 7); yield W.pop('laundry', .3, function () { W.puff(-11.8, 1.7, 1.8, 7); }); yield .3;
    put(c.shop3, -11.95, .8, [-9, 1.4], 'pleased'); put(c.air1, -9.6, -.5, [-12, 1.2], 'pleased'); put(c.mae, -11.3, 3.9, [-9, 2], 'pleased'); var bag = prop('bag', function (P) { return P.box([.52, .42, .5], [0, 0, .25], '#e8e4da').box([.2, .16, .14], [0, 0, .56], '#d8d3c4').box([.54, .44, .05], [0, 0, .3], '#2f5f8f').mesh(); }); c.air1.body.add(bag); bag.position.set(0, -.55, .7); c.air1.armsTo([-60, 0, 0], [-60, 0, 0]); c.air1.snap(); TP.spawn(tell("Bags of laundry go out on a truck and come back folded."));
    yield K.walk(c.air1, [[-10.9, 1.2]], 1.4); c.air1.turnTo(c.shop3); c.shop3.armsTo([-60, 0, 0], [-60, 0, 0]); yield .4; c.shop3.body.add(bag); bag.position.set(0, -.55, .7); c.air1.rest(); yield nod(c.shop3, 1); c.mae.look = [0, -20]; yield 1.4; S.hideProps(); W.props.cable.visible = g;
  };
  S.gaming = function* () {
    nobody(); put(c.coon, -4.3, 27, [-3, 29.6]); K.cut([-1.7, 23.4, 2.4], [-3, 29.8, 1.2], 30); K.move([-2, 24, 2.1], [-3, 29.8, 1.25], 4); yield W.pop('gaming', .3, function () { W.puff(-3, 27.8, 1.8, 7); }); yield .3; var T = [sit(c.air1, -3.65, 29.7, PI, -.44, 'impatient'), sit(c.mae, -2.95, 29.6, PI, -.44, 'pleased'), sit(c.air2, -2.25, 29.7, PI, -.44, 'surprised')]; T.forEach(function (a) { a.armsTo([-48, 0, 24], [-48, 0, -24]); a.snap(); }); put(c.rick, -4.15, 28.5, [-3, 31]); put(c.brandi, -1.75, 28.5, [-3, 31], 'pleased'); var glow = W.door, gp = glow.position.clone(), gi = glow.intensity; glow.position.set(-2.95, 31, 1.5); glow.intensity = 9; c.coon.root.visible = false;
    TP.spawn(tell("TVs, consoles and a crowd on the floor yelling at a screen.")); yield 1.5; K.cut([-2.75, 31.35, 2], [-2.95, 28.6, 1], 19); K.move([-2.95, 31.35, 1.9], [-2.95, 28.6, 1.05], 4); yield 1.1; c.rick.feel('surprised'); c.rick.armsTo([-165, 0, -10], [-165, 0, 10]); c.brandi.armsTo([-165, 0, -10], [-165, 0, 10]); c.mae.armsTo([-150, 0, 0], [-150, 0, 0]); c.air1.feel('frustrated'); c.air1.look = [22, 0]; yield 1.9; glow.position.copy(gp); glow.intensity = gi;
  };
  S.pizza = function* () {
    nobody(); clearLot(); K.cut([12.5, 5.7, 2.4], [13.2, 10.2, 1.1], 30); K.move([12.6, 6.2, 2.1], [13.2, 10.2, 1.15], 7); yield W.pop('pizza', .3, function () { W.puff(13.4, 9.6, 1.5, 6); }); yield .3; put(c.mae, 14.1, 9.05, [13.6, 10.4], 'pleased'); put(c.rick, 12.35, 9.5, [13.4, 9.3]); put(c.coon, 12.35, 8.75, [13.4, 9.3]);
    var pie = prop('pie', function (P) { P.box([.5, .5, .025], [0, 0, 0], '#a8773f').box([.07, .95, .03], [0, -.7, 0], '#a8773f').cyl(.22, .035, [0, 0, .03], '#d99a4a').cyl(.18, .03, [0, 0, .045], '#e8b93f'); for (var i = 0; i < 6; i++) P.cyl(.035, .012, [Math.cos(i) * .11, Math.sin(i * 1.05) * .11, .064], '#b5342a'); return P.mesh(); }); pie.position.set(13.5, 10.15, 1.13); c.mae.armsTo([-62, 0, 0], [-62, 0, 0]); TP.spawn(tell("A brick oven behind the dining tent and the cook sliding out the first pie.")); yield .8;
    yield K.tween(.9, function (k) { pie.position.y = TP.lerp(10.15, 9.62, k); }); c.mae.turnTo([12.7, 9.2]); c.mae.body.updateWorldMatrix(true, false); yield .2; c.rick.feel('pleased'); c.rick.armsTo([-60, 0, 0], null); yield nod(c.rick, 2); yield 1.6; S.hideProps();
  };
  S.movie = function* () {
    var L = W.towers[2], old = L.position.clone(), col = L.color.clone(), back = stash(); W.set('movie', true); W.refresh(); W.setTime(1); nobody(); [[c.air1, 4.1, 18.2], [c.rick, 5.1, 18.35], [c.mae, 6.1, 18.35], [c.air2, 7.1, 18.2], [c.brandi, 4.55, 17.1], [c.kurt, 6.65, 17.1]].forEach(function (q, i) { sit(q[0], q[1], q[2] - .02, PI, -.33, i % 2 ? 'pleased' : 'neutral'); }); put(c.coon, 7.9, 16.8, [5.6, 20], 'pleased');
    var F = loop(.16, function (n) { L.position.set(5.6, 18.95, 1.7); L.color.setRGB(.55, .72, 1); L.intensity = 13 + 3 * Math.sin(n * 2.3) + 2 * Math.sin(n * 5.1); }); K.cut([2.5, 12.6, 3.2], [5.5, 19.4, 1.15], 30); K.move([3.4, 13.2, 2.7], [5.6, 19.4, 1.2], 6); yield tell("A projector on the side of a Conex and a crowd in camp chairs."); K.cut([3.1, 20, 1.6], [5.6, 17.6, 1.1], 34); K.move([3.3, 20, 1.5], [5.7, 17.5, 1.1], 3.4); yield 1; c.mae.look = [0, 30]; c.rick.feel('surprised'); yield 1.9;
    F.on = false; L.position.copy(old); L.color.copy(col); W.lights(); back();
  };
  S.cookout = function* () {
    var back = stash(); W.set('cookout', true); W.refresh(); W.setTime(.79); nobody(); put(c.mae, 2.6, 15.95, [2.6, 17], 'pleased'); put(c.air2, 4.6, 15.95, [4.7, 17]); put(c.air1, 6.5, 15.6, [6.6, 17], 'pleased'); put(c.brandi, 7.4, 15.55, [7.4, 17], 'pleased'); put(c.penny, 8.3, 15.5, [7.8, 17]); sit(c.kurt, 5.5, 18.72, PI, -.36, 'pleased'); put(c.rick, 9.2, 14.9, [9.2, 13], 'pleased'); put(c.coon, 9.2, 13.6, c.rick);
    var plates = [c.air1, c.brandi, c.penny].map(function (a, i) { var p = prop('plate' + i, function (P) { return P.cyl(.17, .02, [0, 0, 0], '#f4f1ea').box([.13, .1, .05], [0, 0, .03], '#8a4a26').mesh(); }); a.body.add(p); p.position.set(0, -.5, 1.0); a.armsTo([-62, 0, 14], [-62, 0, -14]); a.snap(); return p; }), L = loop(.5, function (n) { c.mae.armsTo([n % 2 ? -70 : -52, 0, 0], null); c.air2.armsTo(null, [n % 3 ? -52 : -72, 0, 0]); TP.sound('step'); });
    K.cut([.6, 11.4, 3.1], [5.2, 17.2, .9], 32); K.move([1.4, 11.2, 2.8], [5.6, 17, .95], 5); yield tell("Grills going and a line of people holding plates."); K.cut([6, 14, 2.1], [9.2, 14.25, 1.4], 29); yield say(c.rick, 'Customer', "I owe you one."); c.coon.feel('pleased'); yield .6; L.on = false; S.hideProps(); back();
  };
  S.bazaar = function* () {
    var back = stash(), flags = W.props.flags.visible; W.set('bazaar', true); W.refresh(); W.setTime(.5); nobody(); put(c.khalid, -4.4, 7.15, [-4.4, 4], 'pleased'); put(c.shop1, -6.7, 7.15, [-6.7, 4], 'pleased'); put(c.shop3, -9, 7.15, [-9, 4]); put(c.rick, -8.7, 5.15, [-9, 7]); put(c.mae, -7.1, 5.1, [-6.8, 7], 'pleased'); put(c.air1, -6.1, 5, [-6.6, 7]); put(c.brandi, -9.9, 5, [-9.2, 7]); put(c.air2, -10.6, 4.6, [-6, 4.6]); put(c.coon, -4.1, 5.05, c.khalid);
    var out = [W.layers.coffee.group, W.layers.shade.group], had = out.map(function (o) { return o.visible; }); out.forEach(function (o) { o.visible = false; }); K.cut([-1.1, .8, 4.6], [-6.4, 6.3, .8], 28); K.move([-1.9, 1.4, 4], [-6.5, 6.3, .9], 5); TP.spawn(K.walk(c.air2, [[-7.8, 4.3]], 1)); yield tell("Tables of rugs, phone cases and sweets inside the gate, and the whole camp browsing."); c.air1.root.visible = c.air2.root.visible = c.mae.root.visible = false;
    out.forEach(function (o, i) { o.visible = had[i]; }); K.cut([-6.3, 3.6, 2], [-4.2, 6.4, 1.4], 32); c.khalid.armsTo([-50, 0, 24], [-50, 0, -24]); yield say(c.khalid, 'Local contractor', "They will talk about this for a month."); c.coon.feel('pleased'); yield .6; W.props.flags.visible = flags; back();
  };
  /* ================= day 5 ================= */
  /* move a whole aircraft or vehicle: fn gets seconds and seconds since last time, and returns true when it is finished */
  function fly(fn) { var t = 0; return { update: function (dt) { t += dt; return !!fn(t, dt); } }; }
  /* a jet comes in along the runway toward -x and rolls out */
  function land(j, x0, speed, stop) { var v = speed, x = x0, down = false; j.visible = true; j.rotation.set(0, 0, -PI / 2); return fly(function (t, dt) { x -= v * dt; var up = Math.max(0, x - 8) * .2; j.position.set(x, 62, .05 + up); j.children[0].rotation.x = up ? -.13 : TP.damp(j.children[0].rotation.x, 0, 3, dt); if (!up) { if (!down) { down = true; TP.sound('step'); W.puff(x, 62, 1.6, 6); } v = Math.max(8, v - 9 * dt); } return x < stop; }); }
  S.jets = function* () {
    S.marks(); nobody(); W.setTime(.04); W.setJets(0); var J = W.jets; TP.sound('engine', true); K.cut([-19, 54.5, 2.2], [9, 62, 3.4], 26); K.move([-19, 54.2, 2], [2, 62, 2.2], 4.6); TP.spawn(land(J[0], 44, 21, -46)); TP.spawn((function* () { yield 1.5; yield land(J[1], 44, 21, -46); })()); TP.spawn((function* () { yield 3; yield land(J[2], 44, 21, -46); })());
    yield tell("A flying unit lands at dawn with twelve jets and nothing to support them."); yield .7; TP.sound('engine', false); W.setTime(.12); W.setJets(12); J.forEach(function (j) { j.children[0].rotation.x = 0; });
    /* on the ramp */
    put(c.pilot, -4.3, 37.2, [-5.6, 35.9], 'impatient'); put(c.coon, -5.7, 36.2, c.pilot); put(c.air1, -1, 38.2, [-1, 44], 'confused'); put(c.air2, .4, 37.6, [0, 44]); put(c.mae, 4, 38, [6, 42], 'impatient'); c.mae.armsTo([-30, 0, 40], [-30, 0, -40]); K.cut([-10.6, 33.4, 4.8], [1, 44, .8], 28); K.move([-9.4, 33.2, 3.6], [-1, 42, 1], 4); yield 3;
    K.cut([-4.9, 33.7, 1.9], [-4.75, 37.2, 1.5], 28); yield .3; yield say(c.pilot, 'Flying unit commander', "Our beddown is the top priority. We fly the minute we can."); c.pilot.rest(); c.coon.look = [0, -30]; yield .7;
    /* the pump */
    nobody(); W.setTime(.18); put(c.air1, 9.5, 20.4, [10.8, 20], 'confused'); put(c.rick, 12.2, 18.6, [10.8, 19.9], 'frustrated'); K.cut([9.8, 14.6, 2.5], [11.1, 20.2, 1.05], 28); K.move([9.9, 15.1, 2.2], [11, 20.2, 1.05], 5); var L = loop(.16, function (n) { if (n < 14) { TP.sound(n % 3 ? 'step' : 'thunk'); W.puff(10.7, 19.8, .35 + n * .02, 2); } }); TP.spawn(tell("An hour later, the water point fails.")); yield 1.6; c.air1.armsTo([-80, 0, 0], null); yield .5; c.air1.rest(); yield 1; c.rick.look = [20, 0]; yield 1; L.on = false;
  };
  /* ---------- the beddown, one part at a time ---------- */
  S.beddown = function* () { yield [S.shelters, S.aircrew, S.launch][Math.min(2, TP.game.s.bed || 0)](); };
  S.shelters = function* () {
    var k = W.time; nobody(); W.setTime(.34); put(c.pilot, -7.3, 36.4, [0, 42]); put(c.coon, -8.6, 36.2, [0, 42]); put(c.shop2, 4.2, 36.4, [6, 41]); K.cut([-14.6, 31.6, 6], [0, 42.2, .6], 28); K.move([-12.6, 31.4, 5], [.4, 42.2, .9], 5.5); yield .5; TP.spawn(tell("Shelters go up on the ramp.")); yield W.pop('jets', .42, function (p) { W.puff(p.position.x, 38.4, 1.7, 6); }); yield .4;
    c.shop2.root.visible = false; put(c.air1, -5.4, 37.2, [-6, 41]); put(c.air2, -7.4, 37.1, [-6, 41]); put(c.pilot, -3.4, 36.6, [-4.3, 35.5], 'pleased'); put(c.coon, -4.5, 35.6, c.pilot, 'pleased'); K.cut([-1.8, 33.8, 2], [-4.4, 38, 1.5], 27); K.move([-2, 33.8, 1.9], [-4.5, 38, 1.5], 4); c.air1.armsTo([-120, 0, 0], null); yield nod(c.pilot, 2); yield 1.6; W.setTime(k);
  };
  S.aircrew = function* () {
    var k = W.time, P = W.props, d; nobody(); W.setTime(.4); P.loadGens.visible = true; P.loadLat.visible = P.loadPan.visible = P.loadTank.visible = false; put(c.pilot, -13.6, 39.4, [-20, 37]); put(c.coon, -14.6, 40.4, [-20, 37]); K.cut([-11.6, 33.9, 3], [-19.5, 38, 1.1], 26); K.move([-11.2, 34, 2.6], [-15.6, 37.6, 1.2], 4);
    d = drive([[-30, 38.4], [-22, 37.8], [-15.4, 37.4]], 4.4); TP.spawn(tell("Generators and lodging tents arrive for the aircrews.")); yield d; yield .5; P.loadGens.visible = P.truck.visible = false; put(c.pilot, -12.6, 37.6, [-16, 42]); put(c.coon, -13.8, 36.9, [-16, 42]); K.cut([-9.4, 33.9, 4.6], [-16, 42.6, .8], 26); K.move([-9.9, 34, 4], [-16, 42.6, 1], 4.5); yield W.pop('aircrew', .32, function (p) { W.puff(p.position.x, p.position.y, 1.5, 5); }); TP.sound('hum', true); yield .4;
    put(c.air1, -13.9, 42.4, [-17, 43.4]); put(c.air2, -13.4, 40.6, [-17, 39.4], 'pleased'); TP.spawn(K.walk(c.air1, [[-14.6, 43.4]], 1.4)); TP.spawn(K.walk(c.air2, [[-14.7, 39.4]], 1.4)); c.pilot.feel('pleased'); yield 1.5; P.truck.visible = false; if (!W.on.power) TP.sound('hum', false); W.setTime(k);
  };
  S.launch = function* () {
    var k = W.time, J = W.jets, r = [], on = true; nobody(); W.setTime(.3); yield TP.office.sign(!!W.on.power); W.setJets(12);
    /* out of the shelters and around the ramp */
    put(c.air1, -3.4, 47.6, [-2, 55]); put(c.air2, 4.6, 47.2, [3, 55]); c.air1.armsTo([-150, 0, 20], [-150, 0, -20]); TP.sound('engine', true); K.cut([4, 60.4, 2.2], [-4, 53.6, 1], 26); K.move([5.5, 60.2, 2.1], [0, 54, 1.1], 4.2);
    var taxi = [6, 7, 8, 9].map(function (n, i) { var j = J[n], x0 = j.position.x; j.rotation.z = PI / 2; j.position.set(9.5 - i * 6.2 + 1, 55.2, .05); return { j: j, x: 9.5 - i * 6.2 + 1 }; });
    TP.spawn(fly(function (t, dt) { taxi.forEach(function (q) { q.j.position.x += 2.6 * dt; q.j.position.z = .05 + .008 * Math.sin(q.j.position.x * 6); }); return !on; })); TP.spawn(tell("Twelve jets taxi out and launch, one after another.")); yield 3.2; on = false;
    /* down the runway */
    nobody(); K.cut([15, 53.4, 1.7], [-22, 62, 1.4], 26); W.setJets(12); [6, 7, 8, 9, 10, 11].forEach(function (n) { J[n].visible = false; }); var go = function (n) { var j = J[n], x = -46, v = 13, z = 0; j.visible = true; j.rotation.set(0, 0, PI / 2); return fly(function (t, dt) { v += 14 * dt; x += v * dt; if (x > -6) z += (x + 6) * .16 * dt * 4; j.position.set(x, 62, .05 + z); j.children[0].rotation.x = z > 0 ? Math.max(-.34, j.children[0].rotation.x - dt * .5) : 0; if (z < .5 && Math.random() < dt * 20) W.puff(x - 3, 62, 1.1, 2); if (x > 95) { j.visible = false; j.children[0].rotation.x = 0; return true; } }); };
    for (var i = 0; i < 4; i++) { TP.spawn(go(6 + i)); if (i === 0) TP.spawn(fly(function (t) { var j = J[6]; TP.cam.move = null; TP.cam.t = [Math.max(-24, Math.min(40, j.position.x + 2)), 62, 1.3 + j.position.z * .9]; return t > 2.2; })); if (i === 1) { K.cut([-2.4, 45.4, 2], [7, 62, 3.6], 23); K.move([-2.4, 45.4, 2], [13, 62, 5], 5); put(c.pilot, .5, 48.8, [16, 62], 'pleased'); put(c.coon, 1.8, 48.9, [16, 62], 'pleased'); c.pilot.look = c.coon.look = [-10, 0]; } yield i ? 1.05 : 2.3; }
    yield .9; TP.sound('engine', false); W.setJets(8); c.pilot.look = c.coon.look = [0, 0]; put(c.pilot, 1.1, 49.4, c.coon, 'pleased'); put(c.coon, -.3, 48.6, c.pilot, 'pleased'); put(c.pilot, 1.1, 49.4, c.coon, 'pleased'); K.cut([.4, 45, 1.9], [.45, 49, 1.5], 28); yield .3; yield say(c.pilot, 'Flying unit commander', "That's what we came here for."); yield .6; J.forEach(function (j) { j.children[0].rotation.x = 0; }); W.setTime(k);
  };
  /* ---------- the water point ---------- */
  S.waterpoint = function* () {
    var k = W.time, P = W.props, back = stash(); nobody(); W.setTime(.42); P.loadGens.visible = P.loadLat.visible = P.loadPan.visible = false; P.loadTank.visible = true; put(c.coon, 12.4, 18.3, [10.8, 20.6]); put(c.shop2, 10.75, 18.95, [10.75, 20]); c.shop2.root.position.z = -.28; c.shop2.legPose = -60; c.shop2.armsTo([-60, 0, 8], [-60, 0, -8]); c.shop2.snap();
    K.cut([10.5, 14, 3.2], [9.7, 20.8, 1.1], 25); K.move([10.3, 14.2, 2.9], [10.9, 20.8, 1.1], 6); var L = loop(.35, function (n) { c.shop2.armsTo([n % 2 ? -72 : -52, 0, 8], [-60, 0, -8]); TP.sound('hammer'); }); TP.spawn(tell("A water truck backs up to the tank and fills it while a mechanic swaps the pump."));
    var t = P.truck, x = 1.5; t.visible = true; TP.sound('engine', true); t.position.set(x, 21.1, 0); t.rotation.z = -PI / 2; yield fly(function (q, dt) { var v = Math.min(3.4, .3 + (8 - t.position.x) * 1.1); t.position.x += v * dt; W.wheels.forEach(function (w) { w.rotation.x -= v * dt / .42; }); return t.position.x > 7.9; }); TP.sound('engine', false); TP.sound('thunk');
    var hose = prop('hose', function () { return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[10.9, 21.05, 1.25], [11.15, 21.15, .55], [11.35, 21.3, .5], [11.5, 21.1, 1.2], [11.6, 21.0, 2.2], [11.9, 20.9, 2.36]].map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); })), 24, .06, 6), new THREE.MeshLambertMaterial({ color: 0x2f6fb5 })); }); TP.sound('hum', true); yield 2; L.on = false; c.shop2.root.position.z = 0; c.shop2.legPose = null; put(c.shop2, 10.7, 18.7, c.coon, 'pleased'); c.shop2.armsTo([-62, 0, 18], null); c.coon.feel('pleased'); yield 1.5; if (!W.on.power) TP.sound('hum', false); S.hideProps(); t.visible = false; t.rotation.z = 0; P.loadTank.visible = false; back(); W.setTime(k);
  };
  /* ---------- the runway ---------- */
  S.airfield = function* () {
    var k = W.time, A = W.sweepers; nobody(); W.setTime(.3); A.forEach(function (a, i) { a.visible = true; a.rotation.z = PI / 2; a.position.set(-22 - i * 5.4, 60.4 + i * 3.1, .05); }); TP.sound('engine', true); K.cut([4, 55, 2.6], [-14, 61.6, .8], 28); K.move([7, 54.8, 2.4], [-4, 61.6, .9], 4.2);
    TP.spawn(fly(function (t, dt) { A.forEach(function (a) { a.position.x += 6 * dt; if (Math.random() < dt * 16) W.puff(a.position.x + 1.6, a.position.y, .8, 2); }); return !A[0].visible; })); yield tell("Sweeper trucks run the length of the runway."); W.set('runway', true); yield .5; A.forEach(function (a) { a.visible = false; });
    var C = W.cargo, v = 25, x = 74, down = 0; C.visible = true; C.rotation.set(0, 0, -PI / 2); A.forEach(function (a, i) { a.visible = i === 0; a.position.set(-27, 55.4, .05); }); A[0].visible = false; put(c.coon, -14.3, 55.6, [10, 62]); put(c.air1, -15.6, 55.9, [10, 62]); K.cut([-19, 52.6, 2.3], [20, 62, 5.4], 26); K.move([-19, 52.4, 2.2], [-8, 62, 2], 3.7);
    TP.spawn(tell("A cargo aircraft lands behind them.")); yield fly(function (t, dt) { x -= v * dt; var up = Math.max(0, x - 10) * .16; C.position.set(x, 62, .05 + up); C.children[0].rotation.x = up ? -.07 : TP.damp(C.children[0].rotation.x, 0, 3, dt); if (!up) { if (!down) { down = 1; TP.sound('thunk'); W.puff(x, 60.8, 2, 8); W.puff(x, 63.2, 2, 8); c.air1.armsTo([-160, 0, 0], [-160, 0, 0]); c.coon.feel('pleased'); } v = Math.max(5, v - 9 * dt); } return x < -10 || t > 7; }); yield .9; TP.sound('engine', false); C.visible = false; W.setTime(k);
  };
  /* ---------- the drone pad ---------- */
  S.drone = function* () {
    var k = W.time; nobody(); W.setTime(.4); put(c.coon, -11.5, 7.4, [-12.4, 10]); put(c.air2, -8.7, 10.4, [-12, 10]); K.cut([-6.4, 4.6, 3.6], [-12.3, 10.6, .8], 28); K.move([-6.9, 5.1, 3], [-12.3, 10.6, 1], 5); yield W.pop('drone', .5, function () { W.puff(-12.4, 8.6, 1.6, 7); }); yield .4; put(c.air1, -9.7, 9.2, [-12.4, 10.4]); c.air1.armsTo([-58, 0, 14], [-58, 0, -14]);
    var ps = W.layers.drone.parts, d = ps.reduce(function (a, b) { return Math.hypot(b.position.x + 12.4, b.position.y - 10.4) < .4 && b.children[0].geometry.boundingBox !== undefined && b !== ps[0] ? b : a; }, ps[ps.length - 1]), z0 = d.position.z, y0 = d.position.y, x0 = d.position.x; TP.sound('hum', true); TP.spawn(tell("A drone lifts off its new pad inside a fresh fence line.")); W.puff(-12.4, 10.4, 1.4, 8); K.move([-6.6, 4.4, 2], [-12.3, 10.8, 3], 3.6);
    [c.coon, c.air1, c.air2].forEach(function (a) { TP.spawn(later(1.1, function () { a.look = [-20, 0]; })); }); yield fly(function (t) { d.position.z = z0 + 3.4 * TP.smooth(TP.clamp(t / 2.6, 0, 1)) + .06 * Math.sin(t * 4); d.rotation.x = .05 * Math.sin(t * 2.3); d.rotation.y = .06 * Math.sin(t * 1.7); return t > 3; }); c.coon.feel('pleased'); yield fly(function (t) { d.position.y = y0 + t * t * 1.6; d.position.x = x0 - t * t * .4; d.position.z = z0 + 3.4 + t * .8; d.rotation.x = -.22; return t > 1.8; });
    d.position.set(x0, y0, z0); d.rotation.set(0, 0, 0); if (!W.on.power) TP.sound('hum', false); W.setTime(k);
  };
  /* ================= day 6 ================= */
  S.morning6 = function* () {
    W.setTime(.12); S.marks(); nobody(); var a = c.coon, mug = prop('mug', function (P) { return P.cyl(.075, .17, [0, 0, 0], '#2f6fb5').cyl(.062, .01, [0, 0, .083], '#4a2f1c').box([.05, .025, .1], [.095, 0, 0], '#2f6fb5').mesh(); }); mug.visible = false; a.root.visible = false;
    K.cut([-6.3, -7.7, 2.1], [-2.7, -5.3, 1.25], 32); K.move([-5.7, -7.9, 1.95], [-2.6, -5.3, 1.25], 6.5); yield .5; TP.sound('thunk'); put(a, -3.3, -5, [-3.3, -9]); TP.spawn(tell("For the first time, nobody is standing at your door.")); yield K.walk(a, [[-3.2, -5.9]], 1.4); a.turnTo([-3.2, -9]); yield .4; a.look = [0, 42]; yield .9; a.look = [0, -42]; a.feel('surprised'); yield 1.1; a.look = [0, 0]; yield .4;
    /* so, coffee on the step */
    a.at(-3.3, -4.95, 0); a.feel('pleased'); a.root.position.z = -.44; a.legPose = -82; a.armsTo([-62, 0, 6], null); a.snap(); mug.visible = true; a.body.children[4].add(mug); mug.position.set(0, -.06, -.66); mug.rotation.set(TP.rad(62), 0, 0); K.cut([-6.2, -7.9, 1.5], [-3.1, -4.9, .95], 30); K.move([-5.7, -8, 1.45], [-3.1, -4.9, .95], 4); yield 1; a.look = [0, 24]; yield .5; a.armsTo([-112, 0, 14], null); yield .7; a.armsTo([-62, 0, 6], null); yield .7; S.hideProps(); a.root.position.z = 0; a.legPose = null;
  };
  /* ---------- internet for the camp ---------- */
  S.internet = function* () {
    var k = W.time, back = stash(), cable = W.props.cable.visible; nobody(); W.setTime(.4); put(c.coon, -9.9, -.9, [-8.4, 2]); put(c.brandi, -10.9, -.3, [-8.4, 2], 'pleased'); K.cut([-12.6, -5.2, 3.4], [-8.2, 1.9, 2.1], 27); K.move([-12.2, -5.6, 2.8], [-8.2, 1.9, 2.5], 4); yield W.pop('internet', .5, function (p) { W.puff(p.position.x, p.position.y - .6, 1, 5); }); c.brandi.armsTo([-150, 0, 0], null); yield 1; W.props.cable.visible = cable;
    /* evening on the steps, a screen in every hand */
    nobody(); W.setTime(.8); var on = !!W.on.housing, z = on ? -.5 : -.6, T = [[c.air1, -5.05, 'pleased'], [c.mae, -8.35, 'pleased'], [c.air2, -11.65, 'neutral']], n = 0; T.forEach(function (q) { var a = sit(q[0], q[1], on ? 13.95 : 13.45, 0, z, q[2]); a.armsTo([-66, 0, 16], [-66, 0, -16]); a.look = [10, 0]; a.snap(); var s = prop('call' + n++, function (P) { return P.box([.34, .03, .22], [0, 0, 0], '#22262a').mesh(); }), g = s.children[0]; if (!g || !g.isMesh) { g = new THREE.Mesh(new THREE.PlaneGeometry(.3, .18), new THREE.MeshBasicMaterial({ color: 0xbfe4ff })); g.rotation.x = -PI / 2; g.rotation.y = PI; g.position.y = .02; s.add(g); } a.body.add(s); s.position.set(0, -.72, 1.18); s.rotation.set(-.5, 0, 0); });
    var glow = W.door, gp = glow.position.clone(), gi = glow.intensity, gc = glow.color.getHex(); glow.color.set('#bfe4ff'); glow.position.set(-8.35, 12.5, 1.1); glow.intensity = 5; K.cut([-2.7, 12.75, 1.85], [-7.4, 13.8, .8], 24); K.move([-3, 12.75, 1.7], [-7.6, 13.8, .8], 4.6); c.mae.talking = 2; c.air1.talking = 1; yield tell("Troops on video calls home, sitting on the steps of their " + (on ? "units." : "tents.")); yield .6;
    K.cut([-7.1, 10.7, 1.7], [-8.3, 13.9, .98], 29); K.move([-7.3, 10.9, 1.6], [-8.3, 13.9, 1], 3.4); c.mae.armsTo([-66, 0, 16], [-150, 0, -14]); c.mae.talking = 1.4; yield .5; c.mae.armsTo([-66, 0, 16], [-135, 0, 10]); yield .3; c.mae.armsTo([-66, 0, 16], [-150, 0, -14]); yield .3; c.mae.armsTo([-66, 0, 16], [-66, 0, -16]); yield 1.6; S.hideProps(); glow.position.copy(gp); glow.intensity = gi; glow.color.setHex(gc); back(); W.setTime(k);
  };
  /* ---------- tea with the local contractor ---------- */
  S.tea = function* () {
    var g = TP.game.s, k = W.time, v = W.cars[g.vehicle || 'van'].group, old = [v.position.x, v.position.y, v.rotation.z], a = c.coon, h = c.khalid; W.layers.market.group.visible = true; W.setTime(.42); nobody(); v.position.set(2.6, -59.6, 0); v.rotation.z = .2; put(h, -1.6, -70.6, [0, -66], 'pleased'); put(a, .1, -62.6, h); put(c.air1, 1.0, -60.7, [0, -66]); put(c.air2, 1.05, -58.9, [0, -66]); put(c.shop2, 2.3, -76.4, [0, -76.4]); put(c.shop3, -2.2, -79.6, [0, -79.6]);
    K.cut([.4, -56.2, 3], [-.2, -68, 1.1], 28); K.move([.2, -57.4, 2.6], [-.5, -69, 1.2], 4); h.armsTo([-150, 0, 0], null); yield K.walk(a, [[-.6, -68.8]], 2.1); h.rest(); a.turnTo(h); yield nod(h, 1);
    /* the back room */
    W.set('tearoom', true); W.setTime(.5); var glow = W.door, gp = glow.position.clone(), gi = glow.intensity; glow.position.set(-29.6, -70.2, 2.2); glow.intensity = 14; [c.air1, c.air2, c.shop2, c.shop3].forEach(function (x) { x.root.visible = false; }); sit(h, -31.3, -69.65, PI / 2, -.46, 'pleased'); sit(a, -29.75, -68.3, 0, -.46, 'neutral'); h.turnTo([-29.6, -69.6]); h.snap();
    var cup = function (n) { return prop(n, function (P) { return P.cyl(.045, .11, [0, 0, 0], '#b5551c').cyl(.047, .02, [0, 0, .05], '#efe9da').mesh(); }); }, c1 = cup('cup1'), c2 = cup('cup2'); [[h, c1], [a, c2]].forEach(function (q) { q[0].body.children[4].add(q[1]); q[1].position.set(0, -.05, -.66); q[1].rotation.set(TP.rad(64), 0, 0); }); h.armsTo([-64, 0, 4], null); a.armsTo([-64, 0, 4], null); h.snap(); a.snap();
    K.cut([-27.5, -72.4, 1.75], [-30.3, -69.2, .95], 25); K.move([-27.8, -72.1, 1.6], [-30.4, -69.2, 1], 5); TP.spawn(tell("Two glasses of tea on a low table at the back of his shop. Your team waits by the vehicle.")); yield 1.3; h.armsTo([-108, 0, 12], null); h.look = [-8, 0]; yield .8; h.armsTo([-64, 0, 4], null); h.look = [0, 0]; a.armsTo([-108, 0, 12], null); yield .8; a.armsTo([-64, 0, 4], null); a.feel('pleased'); yield .6;
    /* the team, still outside */
    W.setTime(.68); put(c.air1, 1.0, -60.6, [-2, -62], 'impatient'); put(c.air2, 1.0, -59, [-2, -60]); c.air2.armsTo([-30, 0, 40], [-30, 0, -40]); K.cut([-2.7, -62.8, 1.8], [1.7, -59.7, 1.15], 27); K.move([-2.5, -63, 1.8], [1.6, -59.7, 1.2], 3); yield .7; c.air1.look = [0, 40]; yield 1.3; c.air1.root.visible = c.air2.root.visible = false; W.setTime(.5);
    /* the photo on his wall */
    K.cut([-28.4, -71.1, 1.5], [-30.75, -69.4, 1.1], 27); K.move([-28.6, -70.95, 1.45], [-30.75, -69.4, 1.12], 5); h.look = [0, 34]; yield .5; yield say(h, 'Local contractor', "My brother drove a truck for your army, years ago."); h.look = [0, 0]; h.feel('neutral'); yield .5; K.cut([-28.2, -71, 1.6], [-29.9, -68.3, 1.25], 27); K.move([-28.4, -70.7, 1.55], [-29.9, -68.2, 1.35], 3); a.feel('neutral'); a.look = [0, -10]; yield nod(a, 1); yield 1.3;
    S.hideProps(); glow.position.copy(gp); glow.intensity = gi; W.set('tearoom', false); W.layers.market.group.visible = false; v.position.set(old[0], old[1], 0); v.rotation.z = old[2]; W.setTime(k);
  };
  /* ---------- a supply run ---------- */
  S.supplyrun = function* () {
    var k = W.time, P = W.props, t = P.truck, back = stash(), V = [W.layers.armor.parts[0], t, W.layers.armor.parts[1]], home = V.map(function (p) { return p.position.clone(); }), third = W.layers.armor.parts[2]; nobody(); W.setTime(.26); P.loadGens.visible = P.loadLat.visible = P.loadPan.visible = P.loadTank.visible = false; P.loadBox.visible = true; t.visible = true; t.rotation.z = 0;
    function line(y, yaw) { V.forEach(function (p, i) { p.position.set(0, y + i * 7.4 * (yaw ? -1 : 1), 0); p.rotation.z = yaw; }); }
    function roll(speed, dir, ok) { return { next: function () { if (!ok.on) return { done: true }; return { done: false, value: { update: function (dt) { V.forEach(function (p, i) { p.position.y += dir * speed * dt; p.position.z = .025 * Math.sin(p.position.y * 2.3 + i); if (Math.random() < dt * 12) W.puff(p.position.x, p.position.y - dir * 2.4, .9, 2); }); W.wheels.forEach(function (w) { w.rotation.x += speed * dt / .42; }); return true; } } }; } }; }
    /* the last box goes on */
    line(-.6, 0); var box = prop('box', function (P) { return P.box([.74, .5, .46], [0, 0, 0], '#8a7446').box([.76, .1, .48], [0, 0, 0], '#3a3a36').mesh(); }); put(c.air1, 3.3, 7.3, [0, 7.8]); c.air1.body.add(box); box.position.set(0, -.68, .82); c.air1.armsTo([-64, 0, 0], [-64, 0, 0]); c.air1.snap(); put(c.coon, 1.4, 5.2, [.4, 8.4]); K.cut([5.3, 3.7, 2.9], [.7, 7.7, 1.25], 27); K.move([5.1, 4.4, 2.6], [.7, 7.8, 1.25], 4); yield K.walk(c.air1, [[1.65, 7.75]], 1.4); c.air1.turnTo([0, 7.75]); c.air1.armsTo([-120, 0, 0], [-120, 0, 0]); yield .5; W.scene.add(box); box.position.set(.35, 8.35, 1.92); box.rotation.set(0, 0, .1); TP.sound('thunk'); c.air1.rest(); c.coon.armsTo([-150, 0, 0], null); yield .8; box.visible = false; c.coon.rest();
    /* out the gate */
    var go = { on: true }; TP.sound('engine', true); TP.spawn(roll(5.6, -1, go)); nobody(); put(c.coon, -2.1, -9.4, [0, -12]); put(c.air2, 2, -8, [0, -10]); K.cut([3.7, -22, 1.6], [0, -8, 1.4], 30); K.move([4, -24, 1.8], [-.2, -12, 1.3], 6); TP.spawn(tell("The convoy rolls out loaded and comes back through the gate empty.")); yield 3.6; go.on = false; TP.sound('engine', false);
    /* a small place a long way out */
    W.set('fob', true); nobody(); W.setTime(.5); t.position.set(41.5, -30, 0); t.rotation.z = PI / 2; V[0].position.set(47.6, -30.8, 0); V[0].rotation.z = PI / 2 + .1; V[2].position.set(34, -30, 0); V[2].rotation.z = PI / 2; P.loadBox.visible = false; var pile = prop('drop', function (P) { [[0, 0, 0], [.85, .05, 0], [.4, .9, 0], [.42, .1, .6], [1.7, .4, 0]].forEach(function (q, i) { P.box([.78, .78, .58], [q[0], q[1], q[2] + .29], ['#8a7446', '#6d7850', '#a58a56'][i % 3]).box([.8, .1, .6], [q[0], q[1], q[2] + .29], '#3a3a36'); }); return P.mesh(); }); pile.position.set(39.6, -34.1, 0);
    put(c.rick, 43.6, -32.9, [41, -33.6], 'pleased'); put(c.mae, 42.2, -34.9, [40.6, -33.8], 'pleased'); put(c.air1, 38.2, -32.7, [39.8, -33.8]); box.visible = true; c.air1.body.add(box); box.position.set(0, -.68, .82); box.rotation.set(0, 0, 0); c.air1.armsTo([-64, 0, 0], [-64, 0, 0]); c.air1.snap(); K.cut([49.8, -39.6, 5.2], [42, -31.4, .7], 27); K.move([48.4, -36.2, 3.2], [41.4, -32, .9], 4.4); yield 1.8; c.rick.armsTo([-150, 0, 0], null); yield 2.2;
    /* home, light */
    W.set('fob', false); S.hideProps(); nobody(); W.setTime(.7); line(-16.5, PI); put(c.coon, -1.75, -11, [0, -16], 'pleased'); put(c.air2, -2, -12.6, [0, -17]); var home2 = { on: true }; TP.sound('engine', true); TP.spawn(roll(3.6, 1, home2)); K.cut([2.5, -4.6, 2.7], [-.4, -14, 1.1], 28); K.move([2.7, -4.2, 2.8], [-.3, -12, 1.1], 4.4); yield 2; c.coon.armsTo([-150, 0, 0], null); yield 2; home2.on = false; TP.sound('engine', false);
    V.forEach(function (p, i) { p.position.copy(home[i]); p.rotation.z = 0; }); t.visible = false; back(); W.setTime(k);
  };
  /* ---------- the bunkers, ordered against the IDIQ ---------- */
  S.order = function* () {
    var P = W.props; yield TP.office.sign(!!W.on.power, tell("You email an order to the IDIQ contractor.")); W.setTime(.42); nobody(); P.loadGens.visible = P.loadLat.visible = P.loadTank.visible = P.loadBox.visible = false; P.loadPan.visible = true; put(c.coon, -3.1, 7.8, [-2.6, 11]); put(c.shop2, -2, 7.6, [-2.6, 11]); K.cut([-8.3, 4, 3.5], [-2.7, 10.4, .8], 27); K.move([-8, 4.4, 3.1], [-3, 10.4, .8], 6);
    var d = drive([[.4, 1], [.3, 8], [.1, 14.4]], 4.4); TP.spawn(d); TP.spawn(tell("Within the hour their trucks, already on base, are rolling to the lot.")); yield until(d); yield .4; P.loadPan.visible = false; P.mats.visible = true; TP.sound('thunk'); W.puff(-5.4, 11, 1.4, 6); W.puff(-3, 11, 1.4, 6); yield K.tween(.4, function (k) { P.mats.scale.z = Math.max(.01, k); }); c.coon.feel('pleased'); yield 1.4;
  };
  /* ================= day 7 ================= */
  /* bring people from the camp into the office for a scene, and send them back afterwards */
  function* visit(who, run) {
    var O = TP.office, on = true; who.forEach(function (a) { O.scene.add(a.root); a.root.visible = true; });
    TP.spawn({ next: function () { if (!on) return { done: true }; return { done: false, value: { update: function (dt) { who.forEach(function (a) { a.update(dt); }); return !on; } } }; } });
    yield O.free(!!W.on.power, run); on = false; who.forEach(function (a) { W.scene.add(a.root); a.root.visible = false; });
  }
  S.ucc = function* () {
    var P = W.props, t = P.truck, pad = P.pads[0]; W.setTime(.1); S.marks(); nobody(); P.loadGens.visible = P.loadLat.visible = P.loadPan.visible = false; P.loadAC.visible = true; put(c.air2, 2, -7.6, [0, -14]);
    K.cut([-2.6, -3.9, 2.9], [.1, -14, 1.1], 28); K.move([-2.3, -4.8, 2.6], [.1, -11.6, 1.3], 4); var d = drive([[0, -32], [0, -13.6]], 6.4); TP.spawn(d); TP.spawn(tell("A truck pulls up with forty air conditioners. Nobody in your office ordered them.")); yield 1.6; c.air2.armsTo([-92, 0, 0], null); yield until(d); TP.sound('thunk'); c.air2.rest(); yield .5;
    K.cut([4.9, -10.9, 3], [0, -14.6, 1.6], 27); K.move([4.7, -11.6, 2.8], [0, -14.8, 1.6], 3); yield 1.6;
    put(c.shop3, .75, -9.7, [-1.2, -9.1]); c.shop3.armsTo([-64, 0, 0], null); pad.visible = true; pad.position.set(-.1, -9.45, 1.14); pad.rotation.set(0, 0, -.7); put(c.coon, -1.25, -9.1, c.shop3, 'surprised'); put(c.rick, 1.35, -7.5, c.coon); c.air2.root.visible = false; K.cut([-2.3, -5.2, 2.5], [.4, -9.6, 1.3], 27); K.move([-2.2, -5.4, 2.4], [.4, -9.6, 1.3], 5); yield 1.8; c.coon.turnTo(c.rick); c.coon.feel('impatient'); K.cut([-.7, -9.3, 1.95], [1.25, -7.5, 1.5], 29); yield .3;
    yield say(c.rick, 'Customer', "I told him to bring them. We needed them and you were busy."); yield .3; K.cut([-2.2, -5.4, 2.4], [.4, -9.6, 1.3], 26); yield .2;
  };
  S.uccFix = function* () {
    var O = TP.office, a = O.coon, r = c.rick, v = c.shop3, P = W.props.pads[0]; nobody(); W.props.truck.visible = W.props.loadAC.visible = false;
    yield visit([r, v], (function* () {
      r.at(-1.05, 4.15, 0).rest().feel('frustrated'); r.turnTo([0, 5.6]).snap(); v.at(1.05, 4.1, 0).rest().feel('neutral'); v.turnTo([.1, 5.5]).snap(); a.look = [8, 24]; O.scene.add(P); P.visible = true; P.rotation.set(0, 0, 0); P.position.set(.05, 4.75, .965); K.cut([.15, .5, 2.15], [0, 5, 1.0], 23); K.move([.1, .9, 2.1], [0, 5, 1.05], 7); TP.spawn(tell("You, the customer and the vendor sign at the desk."));
      yield .6; a.armsTo([-62, 0, 14], null); TP.sound('pen'); yield .8; a.rest(); a.look = [6, -24]; r.armsTo([-62, 0, 24], null); TP.sound('pen'); yield .8; r.rest(); v.armsTo(null, [-62, 0, -24]); TP.sound('pen'); yield .8; v.rest(); v.feel('pleased'); yield .3;
      TP.spawn(tell("The vendor shakes hands and leaves.")); v.armsTo([-72, 0, 0], null); a.armsTo([-72, 0, -8], null); a.look = [0, -24]; yield .5; for (var i = 0; i < 3; i++) { v.armsTo([i % 2 ? -78 : -64, 0, 0], null); a.armsTo([i % 2 ? -78 : -64, 0, -8], null); yield .16; } v.rest(); a.rest(); yield .3; TP.spawn(K.walk(v, [[2.2, 1.6], [2.2, -1]], 1.7)); yield .7; a.look = [0, 26]; a.feel('impatient'); r.feel('surprised'); r.look = [0, 20]; yield 1.4; P.visible = false; W.scene.add(P); a.feel('neutral');
    })());
    W.set('acunits', true);
  };
  S.uccLeave = function* () {
    var P = W.props, back = stash(); TP.show('camp'); S.marks(); nobody(); W.setTime(.3); put(c.air1, -7.7, 12.6, [-9, 15]); put(c.rick, -6.5, 12.6, [-8, 15], 'pleased'); K.cut([-3, 12.6, 2.2], [-8.6, 14.2, .8], 26); K.move([-3.4, 12.6, 2.1], [-8.8, 14.2, .8], 4.4); TP.spawn(tell("The air conditioners go into the " + (W.on.housing ? "units." : "tents."))); yield W.pop('acunits', .16, function (p) { W.puff(p.position.x, p.position.y - .5, .5, 2); }); TP.sound('hum', true); yield .9;
    nobody(); P.loadAC.visible = P.loadGens.visible = P.loadLat.visible = P.loadPan.visible = false; put(c.coon, 1.15, -8.6, [0, -16]); K.cut([-.7, -4.3, 3.1], [.2, -12, 1.2], 28); K.move([-.6, -5, 2.9], [.2, -14, 1.1], 4); var pad = P.pads[0]; P.truck.add(pad); pad.visible = true; pad.position.set(1.02, -1.35, 1.75); pad.rotation.set(PI / 2, 0, PI / 2); TP.spawn(tell("The vendor drives off, still holding his invoice.")); var d = drive([[0, -7], [0, -46]], 5.4); TP.spawn(d); yield 3.4; d.done = true; TP.sound('engine', false); P.truck.visible = false; pad.visible = false; W.scene.add(pad); if (!W.on.power) TP.sound('hum', false); c.coon.look = [12, 0]; yield .7; back();
  };
  /* ---------- the band ---------- */
  S.band = function* () {
    var k = W.time, L = W.towers[2], old = L.position.clone(), col = L.color.clone(), hues = [0xff5a4a, 0xffc04a, 0x4aa8ff, 0xff5ab0, 0x6fe39a]; W.set('water', false); W.set('band', true); W.refresh(); W.setTime(1); nobody();
    var crew = [[c.band1, 3.2, 17.05, .9], [c.band2, 1.45, 17.1, .9], [c.band3, 3.2, 19.7, 1.0]]; crew.forEach(function (q) { put(q[0], q[1], q[2], [q[1], 10], 'pleased'); q[0].root.position.z = q[3]; });
    var gt = prop('guitar', function (P) { return P.cyl(.2, .09, [-.12, 0, -.05], '#c4372f', [PI / 2, 0, 0]).cyl(.15, .09, [.1, 0, .08], '#c4372f', [PI / 2, 0, 0]).box([.72, .05, .07], [.5, -.02, .3], '#4a2f1c', [0, -.52, 0]).box([.16, .06, .1], [.86, -.02, .5], '#1d1d22', [0, -.52, 0]).mesh(); }); c.band2.body.add(gt); gt.position.set(0, -.36, .98); c.band2.armsTo([-34, 0, 26], [-62, 0, -26]); c.band1.armsTo([-98, 0, 20], null); c.band3.armsTo([-70, 0, 10], [-70, 0, -10]); crew.forEach(function (q) { q[0].snap(); });
    var fans = [[c.rick, 1.2, 14.6], [c.mae, 2.4, 15], [c.air1, 3.7, 14.8], [c.air2, 5, 14.5], [c.brandi, .5, 13.3], [c.kurt, 5.8, 13.2], [c.pilot, 4.4, 13.3], [c.penny, 1.8, 13.4], [c.coon, 3.1, 13.2]]; fans.forEach(function (q, i) { put(q[0], q[1], q[2], [3.2, 18], 'pleased'); });
    var beams = prop('beams', function (P) { var m = P.cyl(.001, .001, [0, 0, 0], '#000000').mesh(); hues.forEach(function (h, i) { var g = new THREE.ConeGeometry(.85, 4.4, 18, 1, true); g.translate(0, -2.2, 0); var b = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: h, transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); b.position.set(.8 + i * 1.2, 17.1, 3.7); m.add(b); }); return m; });
    var on = true; TP.spawn(fly(function (t) { beams.children.forEach(function (b, i) { b.rotation.set(PI / 2 + -.9 + .22 * Math.sin(t * 1.7 + i), 0, .4 * Math.sin(t * 1.3 + i * 1.9)); }); var h = Math.floor(t / .96) % 5; L.position.set(3.2, 15.2, 3.4); L.color.setHex(hues[h]); L.intensity = 30; crew.forEach(function (q, i) { q[0].root.position.z = q[3] + .05 * Math.abs(Math.sin(t * 6.5 + i)); }); fans.forEach(function (q, i) { q[0].root.position.z = .09 * Math.abs(Math.sin(t * 6.5 + i * .4)); }); return !on; }));
    var B = loop(.24, function (n) { TP.sound(n % 4 === 0 ? 'thunk' : n % 4 === 2 ? 'hammer' : 'key'); c.band3.armsTo([n % 2 ? -58 : -88, 0, 10], [n % 2 ? -88 : -58, 0, -10]); c.band2.armsTo([n % 2 ? -30 : -46, 0, 26], [-62, 0, -26]); if (n % 8 === 0) fans.forEach(function (q, i) { if ((i + n / 8) % 3) q[0].armsTo([-160, 0, -8], [-160, 0, 8]); else q[0].rest(); }); });
    K.cut([4.9, 7.9, 5], [3.2, 17.4, 1.6], 24); K.move([3.6, 9.2, 4], [3.2, 17.6, 1.8], 5.5); yield tell("A show under lights with the whole camp in front of the stage."); yield .3; K.cut([4.8, 14.9, 2.95], [2.5, 17.5, 2.05], 23); K.move([4.4, 14.9, 2.9], [2.5, 17.5, 2.1], 3); c.band1.armsTo([-98, 0, 20], [-165, 0, 0]); yield 2.4;
    K.cut([5.2, 17, 3.3], [2.8, 13.6, 1.1], 26); K.move([4.7, 16.9, 3.1], [2.8, 13.6, 1.2], 3.4); yield 2.8; on = false; B.on = false; S.hideProps(); fans.forEach(function (q) { q[0].root.position.z = 0; q[0].rest(); }); L.position.copy(old); L.color.copy(col); W.setTime(k); W.lights();
  };
  /* ---------- a seat on a tanker flight ---------- */
  S.tanker = function* () {
    var k = W.time, J = W.jets, a = c.coon, P = W.props.phone, T, on = true, y = 96, Z = 30, C = { p: [.42, 3.5, 1.95], t: [-.12, -2, 1.35], l: 23 }, C1 = { p: [.35, 2.6, 1.9], t: [-.1, -2, 1.32] }, mix = 0; W.setTime(.46); nobody(); W.set('tanker', true); T = W.layers.tanker.parts[0]; var home = T.position.clone(), off = home.y - 80; TP.haze(.0018);
    sit(a, 0, 0, 0, -.18, 'neutral'); T.add(a.root); a.root.position.set(-.5, -.62 - off, -.15); a.root.rotation.z = a.yaw = a.yawTo = 0; TP.sound('engine', true); J.forEach(function (j) { j.visible = false; }); [6, 7].forEach(function (n) { J[n].visible = true; J[n].rotation.set(0, 0, PI); });
    TP.spawn(fly(function (t, dt) { if (!on) return true; y += 7 * dt; mix = Math.min(1, mix + dt / 6); var bob = .06 * Math.sin(t * 1.1), s = TP.smooth(mix), cp = [0, 1, 2].map(function (i) { return TP.lerp(C.p[i], C1.p[i], s); }), ct = [0, 1, 2].map(function (i) { return TP.lerp(C.t[i], C1.t[i], s); }); T.position.set(home.x, y + off, Z + bob); T.rotation.y = .012 * Math.sin(t * .7); TP.cam.move = null; TP.cam.p = [cp[0], y + cp[1], Z + bob + cp[2]]; TP.cam.t = [ct[0], y + ct[1], Z + bob + ct[2]]; TP.cam.l = C.l; J[6].position.set(1.2 + .25 * Math.sin(t * .8), y - 12 + .5 * Math.sin(t * .6), Z - .9 + .2 * Math.sin(t * 1.3)); J[7].position.set(-5.2 + .3 * Math.sin(t * .7 + 1), y - 21, Z - 1.6 + .3 * Math.sin(t + 2)); J[6].rotation.y = .05 * Math.sin(t * .9); return false; }));
    yield 1.2; TP.spawn(tell("The view from the back of a tanker.")); yield .8; a.look = [4, 20]; yield 1.4; C = { p: [.2, -.95, 1.62], t: [.05, -4, 1.05], l: 24 }; C1 = { p: [.16, -1.2, 1.58], t: [.05, -4, 1.05] }; mix = 0; yield 2.4; P.visible = true; a.body.children[4].add(P); P.position.set(0, -.04, -.7); P.rotation.set(PI / 2, 0, PI / 2); a.armsTo([-96, 0, 12], null); yield .7; C = { p: [.72, -1.84, 1.72], t: [-.5, -.62, 1.28], l: 24 }; C1 = { p: [.62, -1.84, 1.7], t: [-.5, -.62, 1.3] }; mix = 0; a.feel('pleased'); TP.spawn(tell("You take one photo to send home.")); yield 1; TP.sound('key'); yield 1.5;
    on = false; yield 0; TP.sound('engine', false); a.armsTo([0, 0, 0], null); P.visible = false; W.scene.add(P); W.scene.add(a.root); T.position.copy(home); T.rotation.y = 0; W.set('tanker', false); TP.haze(.004); J.forEach(function (j) { j.rotation.set(0, 0, 0); }); a.root.position.set(0, 0, 0); a.legPose = null; S.marks(); W.setTime(k);
  };
  /* ---------- fuel for the jets ---------- */
  S.fuel = function* () {
    var k = W.time, V; nobody(); W.setTime(.34); W.set('fuel', true); W.refresh(); V = W.layers.fuel.parts; var home = V.map(function (p) { return p.position.y; }); put(c.coon, 13.2, 36, [15, 43]); put(c.pilot, 13.4, 34.9, [15, 43], 'pleased'); K.cut([19.6, 32.2, 3.4], [15, 43, 1.2], 27); K.move([19, 32.6, 2.9], [15, 41, 1.3], 5); TP.sound('engine', true); TP.spawn(tell("Fuel trucks line up on the flight line."));
    yield fly(function (t, dt) { var q = TP.smooth(TP.clamp(t / 4.2, 0, 1)); V.forEach(function (p, i) { p.position.y = home[i] + (1 - q) * 15; if (q < .96 && Math.random() < dt * 9) W.puff(p.position.x, p.position.y + 3, .9, 2); }); return t > 4.2; }); TP.sound('engine', false); TP.sound('thunk'); yield .3;
    /* first hose out */
    var h = prop('fuelhose', function () { return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[14.6, 38.6, 1], [14, 38.4, .3], [13, 38.9, .07], [12.1, 39.6, .1], [11.5, 40, .5], [11, 40.4, .95]].map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); })), 30, .055, 6), new THREE.MeshLambertMaterial({ color: 0x26262a })); }); put(c.air1, 13.2, 39.1, [11.8, 40.4]); c.air1.armsTo([-64, 0, 0], [-64, 0, 0]); c.air1.snap(); c.coon.root.visible = false; put(c.pilot, 13, 36.7, [11, 40], 'pleased'); K.cut([13.7, 43.3, 2.3], [12.9, 38.8, 1.1], 27); K.move([13.6, 42.8, 2.1], [12.9, 38.8, 1.1], 3.4); yield .8; yield nod(c.pilot, 2); yield 1.1; S.hideProps(); W.setTime(k);
  };
  /* ---------- the clinic ---------- */
  S.clinic = function* () {
    var k = W.time, live = TP.game.idiqLive(); yield TP.office.sign(!!W.on.power); W.setTime(.36); nobody(); put(c.coon, 9.1, -1.1, [12, 2]); put(c.mae, 8.6, .3, [12, 2], 'pleased'); K.cut([7.6, -5.9, 4], [12.2, 1.4, 1.1], 28); K.move([8, -5.7, 3.5], [12.3, 1.5, 1.3], 6); yield .5; TP.spawn(tell("The clinic tent comes down and a real clinic with beds goes up.")); yield W.unpop('oldclinic', .2, function () { W.puff(12.4, .4, 2, 8); TP.sound('paper'); }); yield .3; yield W.pop('clinic', .4, function () { W.puff(11.4, -1.4, 2.2, 10); }); yield 1.2;
    W.set('ward', true); var glow = W.door, gp = glow.position.clone(), gi = glow.intensity, gc = glow.color.getHex(), D = W.layers.ward.parts.filter(function (p) { return p.position.x > -29; })[0]; if (D) D.visible = live; glow.color.set('#eef8ff'); glow.position.set(-29.6, -90.6, 2.3); glow.intensity = 16; nobody(); sit(c.air1, -32.2, -88.25, 0, -.02, 'neutral'); put(c.mae, -31.2, -89.9, c.air1, 'pleased'); sit(c.rick, -30.3, -88.25, 0, -.02, 'frustrated'); c.rick.armsTo([-58, 0, 20], [-58, 0, -20]); put(c.coon, -31.4, -91.2, [-31, -88.5], 'pleased');
    K.cut([-27.6, -94.2, 2], [-30.8, -89.2, 1], 25); K.move([-28.1, -93.7, 1.85], [-30.9, -89.2, 1.05], 5); yield .7; c.mae.armsTo([-70, 0, 0], null); yield .7; c.air1.feel('pleased'); c.mae.rest(); yield 1.2;
    if (live) { c.coon.root.visible = false; sit(c.air2, -28, -91.05, -.61, -.1, 'surprised'); c.air2.look = [-14, 0]; put(c.shop2, -28.75, -90.35, c.air2, 'pleased'); c.shop2.armsTo([-92, 0, 14], null); K.cut([-29.6, -94.4, 2], [-27.9, -90.6, 1.1], 28); K.move([-29.4, -94.1, 1.85], [-27.9, -90.6, 1.15], 3.4); yield tell("The order came with a dental chair."); yield .4; }
    glow.position.copy(gp); glow.intensity = gi; glow.color.setHex(gc); W.set('ward', false); W.setTime(k);
  };
  /* the shade cloth over the road is in the way of these cameras, so it stays out of the shot */
  ['housing', 'resupply', 'waterrun', 'survey', 'cookout', 'powerfail', 'order'].forEach(function (n) { var run = S[n]; S[n] = function* () { W.layers.shade.group.visible = false; yield run(); W.layers.shade.group.visible = !!W.on.shade; }; });
  /* ---------- night ---------- */
  S.night = function* () {
    var t0 = W.time; S.marks(); [c.penny, c.brandi, c.rick, c.kurt].forEach(function (a) { a.root.visible = false; }); c.coon.at(-3.3, -5.3, 0); K.cut([-1.8, -10.6, 2.2], [-3.5, -4.9, 1.5], 30); K.move([-1.5, -31, 27], [-1.5, 9, 0], 9.5);
    TP.spawn(K.tween(5, function (k) { W.setTime(TP.lerp(t0, 1, k)); })); c.coon.look = [-10, 0]; yield 1.6; if (W.on.power) TP.sound('lights'); yield 6;
  };
  /* the helpers above, for the scenes in finale.js */
  S.kit = { nobody: nobody, put: put, sit: sit, loop: loop, stash: stash, clearLot: clearLot, prop: prop, fly: fly, drive: drive, until: until, gate: gate, bend: bend, nod: nod, later: later, visit: visit, say: say, tell: tell };
})();
