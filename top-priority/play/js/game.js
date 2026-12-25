/* The rules, the board, walking around, the endings, and the award-scene comparison. Rules and costs follow the prototype. */
(function () {
  var W = TP.camp, K = TP.kit, S = TP.scenes, c = TP.cast, $ = function (id) { return document.getElementById(id); }, G = TP.game = { mode: 'load', s: null }, ui = TP.ui = {};
  var V3 = THREE.Vector3; TP.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; TP.view = 'camp';
  TP.show = function (v) { TP.view = v; };
  TP.tickActors = function (dt) { W.actors.forEach(function (a) { if (a.root.visible) a.update(dt); }); };

  /* ---------- sound: small synthesised effects, nothing to download ---------- */
  var ac = null, master, out, loops = {}, muted = false;
  function noise(d) { var b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (var i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; return b; }
  TP.wake = function () { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination); out = ac.createGain(); out.gain.value = .5; out.connect(master); loop('wind', 300, .05, 'lowpass'); };
  function loop(n, f, g, type) { var s = ac.createBufferSource(), q = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise(2); s.loop = true; q.type = type; q.frequency.value = f; v.gain.value = 0; v.gain.linearRampToValueAtTime(g, ac.currentTime + .5); s.connect(q); q.connect(v); v.connect(out); s.start(); loops[n] = [s, v]; }
  function hit(f, d, g, freq, type) { var s = ac.createBufferSource(), q = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime; s.buffer = noise(d); q.type = type || 'bandpass'; q.frequency.value = freq; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q); q.connect(v); v.connect(out); s.start(); if (f) tone(f, d, g * .7, f * .5); }
  function tone(f, d, g, to, w, at) { var o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + (at || 0); o.type = w || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(v); v.connect(out); o.start(t); o.stop(t + d); }
  TP.sound = function (n, x) {
    if (!ac || TP.skipping && x !== false) return;
    if (n === 'key') hit(0, .03, .07, 2600 + Math.random() * 900); else if (n === 'step') hit(0, .07, .1, 500 + Math.random() * 300); else if (n === 'thunk') hit(120, .16, .45, 220, 'lowpass'); else if (n === 'hammer') hit(210, .1, .6, 1500); else if (n === 'ui') tone(660, .07, .12, 880);
    else if (n === 'lights') { tone(90, .3, .3, 60, 'square'); hit(0, .08, .4, 2600); } else if (n === 'ding') { tone(784, .3, .18); tone(1175, .5, .16, 0, 'sine', .12); } else if (n === 'paper') hit(0, .18, .16, 3400); else if (n === 'pen') for (var i = 0; i < 6; i++) setTimeout(function () { hit(0, .09, .13, 4200); }, i * 150);
    else if (n === 'boom') { hit(70, .9, .8, 160, 'lowpass'); hit(0, .5, .35, 420, 'lowpass'); } else if (n === 'pluck') tone([196, 247, 294, 392, 330, 294, 247, 220][x % 8], .5, .12, 0, 'triangle');
    else if (n === 'siren') { if (x && !loops.siren) { var o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime; o.type = 'sawtooth'; for (var j = 0; j < 14; j++) { o.frequency.linearRampToValueAtTime(330, t + j * 3); o.frequency.linearRampToValueAtTime(620, t + j * 3 + 1.3); o.frequency.setValueAtTime(620, t + j * 3 + 2); } v.gain.value = .05; o.connect(v); v.connect(out); o.start(); loops.siren = [o, v]; } else if (!x && loops.siren) { loops.siren[1].gain.linearRampToValueAtTime(0, ac.currentTime + 1.5); loops.siren[0].stop(ac.currentTime + 1.6); delete loops.siren; } }
    else if (n === 'engine' || n === 'hum') { var L = loops[n]; if (x && !L) loop(n, n === 'hum' ? 110 : 160, n === 'hum' ? .1 : .7, 'lowpass'); else if (!x && L) { L[1].gain.linearRampToValueAtTime(0, ac.currentTime + .6); L[0].stop(ac.currentTime + .7); delete loops[n]; } }
  };

  /* ---------- speech, narration, cards ---------- */
  var bub = null, tapped = false;
  function hold(el, text, line) { var t = 0, need = Math.max(1.7, text.split(' ').length / 2.9 + .9); tapped = false; return { update: function (dt) { t += dt; if (TP.skipping || (t > need && !(line && voice.left > 0)) || (tapped && t > .25)) { el.hidden = true; if (el === $('bubble')) bub = null; tapped = false; return true; } return false; } }; }
  ui.say = function (a, who, text) { var el = $('bubble'); el.innerHTML = '<b></b><span></span>'; el.firstChild.textContent = who; el.lastChild.textContent = text; el.hidden = false; bub = a; var h = hold(el, text); a.talking = Math.max(.8, text.split(' ').length / 3.2); return { update: function (dt) { var d = h.update(dt); if (d) a.talking = 0; return d; } }; };
  /* the narrator reads the story text. assets/voice.js lists the lines: text -> [file, seconds]. Game time decides when a line is over, so a slow phone never gets ahead of it.
     A new line waits for the one before it, and a scene doesn't end in the middle of a sentence. A tap or Skip cuts the line off. */
  var voice = { left: 0, src: null, buf: {}, gain: null };
  function lineOf(text) { return (window.TP_VOICE || {})[text]; }
  function fetchLine(f) { return voice.buf[f] || (voice.buf[f] = fetch('voice/' + f + '.mp3').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (d) { return new Promise(function (ok, no) { ac.decodeAudioData(d, ok, no); }); }).catch(function () { delete voice.buf[f]; return null; })); }
  function hush() { voice.left = 0; voice.now = null; if (voice.src) { try { voice.src.stop(); } catch (e) {} voice.src = null; } }
  function speak(text) {
    var L = lineOf(text); hush(); if (!L || TP.skipping) return; voice.left = L[1] + .3; if (!ac || window.TP_NOVOICE) return;
    if (!voice.gain) { voice.gain = ac.createGain(); voice.gain.gain.value = 1; voice.gain.connect(master); }
    var me = voice.now = {}; fetchLine(L[0]).then(function (b) { if (!b || voice.now !== me || voice.left < L[1] * .5) return; var s = voice.src = ac.createBufferSource(); s.buffer = b; s.connect(voice.gain); s.start(); voice.left = L[1] + .3; });
  }
  /* load the rest quietly, a few at a time, once the player has started */
  ui.preload = function () { if (voice.pre || !ac || window.TP_NOVOICE) return; voice.pre = true; var q = Object.keys(window.TP_VOICE || {}).map(function (t) { return TP_VOICE[t][0]; }); function next() { if (q.length) fetchLine(q.shift()).then(next); } next(); next(); };
  ui.tickVoice = function (dt) { if (voice.left > 0) voice.left -= dt; var low = voice.left > 0 && !!voice.src; if (out && low !== voice.low) { voice.low = low; out.gain.setTargetAtTime(low ? .2 : .5, ac.currentTime, .12); } }; /* the camp gets quieter under the voice */
  ui.hush = hush; ui.speak = speak;
  ui.quiet = function () { tapped = false; return { update: function () { if (tapped) hush(); tapped = false; return TP.skipping || voice.left <= 0; } }; };
  ui.tell = function (text) {
    var el = $('tell'), h = null;
    function begin() { el.textContent = text; el.hidden = false; speak(text); h = hold(el, text, lineOf(text)); }
    if (voice.left <= 0 || TP.skipping) begin();
    return { update: function (dt) { if (!h) { if (tapped) { hush(); tapped = false; } if (voice.left > 0 && !TP.skipping) return false; begin(); } var d = h.update(dt); if (d) hush(); return d; } };
  };
  ui.card = function (text, d) { if (TP.skipping) return; var e = $('card'); e.textContent = text; e.hidden = false; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = 'card ' + (d || 1.8) + 's both'; };
  function placeBubble() {
    if (!bub) return; var v = new V3(bub.root.position.x, bub.root.position.y, bub.root.position.z + bub.height + .12).project(TP.camera), e = $('bubble'), w = $('stage').clientWidth, h = $('stage').clientHeight, x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h, bw = e.offsetWidth, bh = e.offsetHeight;
    var bx = TP.clamp(x - bw / 2, 10, w - bw - 10), by = TP.clamp(y - bh - 14, 66, h - bh - 90); e.style.transform = 'translate(' + bx + 'px,' + by + 'px)'; e.style.setProperty('--tail', TP.clamp(x - bx, 22, bw - 22) + 'px');
  }

  /* ---------- rules ---------- */
  /* every number that changes with the difficulty. Easy and Hard list only what differs from Normal */
  var LEVELS = {
    normal: { label: 'Normal', blurb: "Three slots a day. You can't do it all, and you'll have to pick.", slots: 3, slots1: 1, mission: 5, morale: 5, homeWith: 6, homeWithout: 4, file: 3, trustWith: 1, trustWithout: 0, trustBelieved: 3, trustSome: 2, backing: 7, funds: 1, offers: 2, offersKnown: 1, deliver: 2, deliverAir: 1, build: 3, idiqWait: 2, lateNights: 2, pile: 4, driftFrom: 3, comfortLow: 2, comfortHigh: 6, capLow: 1, capHigh: 4, ceiling: 9, early: 2, goodMorale: 7, goodMission: 6 },
    easy: { label: 'Easy', blurb: 'Four slots a day, short waits, forgiving meters. You are a contracting god.', slots: 4, slots1: 2, mission: 6, morale: 6, homeWith: 7, homeWithout: 5, file: 4, trustWith: 2, trustWithout: 1, trustBelieved: 2, trustSome: 1, backing: 6, funds: 0, offers: 1, offersKnown: 1, deliver: 1, deliverAir: 1, build: 2, idiqWait: 1, lateNights: 3, pile: 6, driftFrom: 4, comfortLow: 1, comfortHigh: 4, capLow: 0, capHigh: 3, ceiling: 10, early: 3 },
    hard: { label: 'Hard', blurb: "Long waits, a harsher camp, and a contractor who's slow to trust. Plan from day 1.", morale: 4, homeWith: 5, homeWithout: 3, file: 2, trustBelieved: 4, trustSome: 3, backing: 8, offers: 3, offersKnown: 2, deliver: 3, deliverAir: 2, idiqWait: 3, pile: 3, comfortLow: 3, comfortHigh: 7, capHigh: 5, early: 1, goodMorale: 8 }
  }, R = G.rules = Object.assign({}, LEVELS.normal), level = 'normal';
  function setLevel(n) { level = LEVELS[n] ? n : 'normal'; Object.assign(R, LEVELS.normal, LEVELS[level]); }
  /* the two weeks before: five things, time for three */
  var PRE = [
    { id: 'call', name: "Call the person you're replacing", text: "They've been there six months. Twenty minutes on the phone.", gets: ["The picture: it's a bare base with no network. You ask for a line before you leave.", "Vendor intel: who to trust and who to watch.", "The bunkers: never started, and the threat is real."], scene: 'preCall', skipped: "The network took an extra day, and you arrived without knowing the bunkers had never been started." },
    { id: 'card', name: "Get the purchase card and SF 44s issued", text: "The paperwork takes a week to route.", gets: ["Small purchases work from day 1."], scene: 'preCard', skipped: "No small purchases on days 1 and 2." },
    { id: 'reps', name: "Get reps in", text: "Make a few practice purchases with the card and the SF 44 before it counts.", gets: ["A full first day.", "Quick hands: one small purchase a day costs one less slot, for the whole deployment."], scene: 'preReps', skipped: "Your first day was mostly figuring things out." },
    { id: 'kit', name: "Download the kit", text: "Forms, references and tools, saved to your laptop.", gets: ["Real contracts from the moment you land, with or without a network."], scene: 'preKit', skipped: "No contracts until the network was up." },
    { id: 'home', name: "Affairs at home", text: "Bills, power of attorney, the car, the dog.", gets: ["Nothing. No unlock and no bonus. Home stays quiet."], scene: 'preHome', skipped: "Two problems at home in the middle of the deployment." }
  ];
  function did(p) { return G.s.picks.indexOf(p) >= 0; }
  /* camp upgrades are dealt out at random, a different mix every game: three that last and one good night on day 6, two more and another night on day 10 */
  var LASTING = ['gym', 'coffee', 'sports', 'barber', 'laundry', 'gaming', 'pizza'], NIGHTS = ['movie', 'cookout', 'bazaar'];
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function deal() { var L = shuffle(LASTING), N = shuffle(NIGHTS); return [L.slice(0, 3).concat(N.slice(0, 1)), L.slice(3, 5).concat(N.slice(1, 2))]; }
  function fresh(picks) {
    picks = picks || ['call', 'card', 'reps']; var h = function (p) { return picks.indexOf(p) >= 0; }, f = deal();
    return { level: level, picks: picks, day: 1, slots: h('reps') ? R.slots : R.slots1, used: 0, late: false, lateRow: 0, done: {}, today: {}, calls: 0, bk: 0, ready: 0, paper: 0, quick: false, vehicle: null, carFree: true, trust: h('call') ? R.trustWith : R.trustWithout, cap: 0, comfort: 0, count: {}, idiq: 0, foo: 0, gift: null, deliver: 0, built: 0, noLate: false, bed: 0, flew: 0, waterOpen: false, netUp: 0, fun: f[0], fun10: f[1], hist: {}, last: 0,
      st: { latrine: 0, water: 0, jets: 0, missed: 0, paid: 0, vague: 0, car: 0, truck: 0, solo: 0, orders: 0, calls: 0, foo: 0, up: 0, down: 0, mup: 0, mdown: 0, lost: 0, late: 0, slept: 0 }, m: { mission: R.mission, morale: R.morale, home: h('home') ? R.homeWith : R.homeWithout, file: R.file + (h('kit') ? 1 : 0) } };
  }
  var clampM = function (v) { return TP.clamp(v, 0, 10); }, NOFIN = "Nothing can be purchased until you talk to finance.", NONET = "You need the network to write a contract.";
  function bump(m, n) { return function (s) { s.m[m] = clampM(s.m[m] + n); }; }
  /* from: first day on the board. tags: contract needs the network, card is quicker thanks to your reps, bulky and downtown depend on the vehicle */
  var JOBS = [
    { id: 'bunkers', name: 'Bunkers', title: 'Bunkers', at: [-4.2, 7.2], pin: [-4.2, 10.2, 1.8] },
    { id: 'finance', name: 'Finance', title: 'Talk to finance', at: [4.6, .7], pin: [4.7, 2.2, 2.9], text: "One person and a safe. Nothing gets purchased until the two of you agree how funds and payments will run.", after: "Purchases and contracts are open." },
    { id: 'power', name: 'Power', title: 'Power and fuel', tags: 'spend', at: [8.7, -5.8], pin: [9, -4.4, 1.8], text: "Half the camp is dark and the generators have a day of fuel left.", run: function (s) { bump('mission', 1)(s); s.cap++; }, after: "Mission +1. The lights are on." },
    { id: 'latrines', name: 'Latrines', title: 'Latrines and showers', tags: 'contract', at: [-9.2, -4.6], pin: [-10.6, -6, 1.7], text: "There are four portable latrines for the whole camp. This one takes a contract.", run: function (s) { bump('morale', 1)(s); s.comfort++; }, after: "Morale +1." },
    { id: 'process', name: 'Buying process', title: 'Set up a buying process', at: [-3.3, -5.7], pin: [-3.3, -4.5, 2.9], text: "People stop you in the road and tell you what they want. Make them write it down: what, how many, by when, signed.", run: bump('morale', -1), after: "Morale -1. From now on, requirements arrive defined." },
    { id: 'network', name: 'Network', title: 'Get on the network', at: [-8.2, .1], pin: [-8.7, .9, 2], text: "The comms shop can run you a line if you sit with them for the afternoon. This is how you get to write real contracts.", run: function (s) { bump('file', 1)(s); s.netUp = did('call') ? s.day : s.day + 1; } },
    { id: 'lease', from: 2, name: 'Vehicle', title: 'Lease a vehicle', tags: 'spend', at: [9.5, 6.2], pin: [9.5, 8, 2.9], text: "You've been borrowing rides. Three vehicles are on the lot." },
    { id: 'survey', from: 2, name: 'Downtown', title: 'Vendor survey downtown', tags: 'downtown', at: [0, -7], pin: [0, -7.6, 1.6], text: "The local contractor offers to walk you through the market and introduce you.", run: function (s) { s.trust++; }, after: "You know the vendors now. Offers on the bunkers will come in a day sooner." },
    { id: 'waterrun', from: 2, until: 3, name: 'Water and ice', title: 'Water and ice run', tags: 'card bulky', at: [2.4, 12.4], pin: [4, 13.6, 1.8], text: "The camp is out of bottled water and the dining tent has no ice.", run: bump('morale', 1), after: "Morale +1." },
    { id: 'bpa', from: 2, name: 'Agreements', title: 'Set up BPAs', tags: 'contract', at: [-6.3, -5.8], pin: [-5.9, -4.5, 1.6], text: "Water, ice, fuel, gravel and everyday camp gear are going to run out again next week, and the week after. Set up agreements now and stop starting from zero.", after: "Resupply becomes one call from now on." },
    { id: 'callhome', from: 2, name: 'Call home', title: 'Call home', again: true, max: 3, at: [-1, -5.8], pin: [-1.4, -4.6, 1.5], text: "It's evening there.", run: bump('home', 1), after: "Home +1." },
    { id: 'foo', from: 3, name: 'Ordering officers', title: 'Stand up field ordering officers', at: [9.4, .4], pin: [10.6, 2.6, 2.2], text: "Units keep walking in with fifty-dollar requests. The purchase card program is centralized, so cards for them are not coming. Appoint and train a few of their people as field ordering officers.", run: function (s) { s.foo = s.day + 1; }, after: "You get one extra slot every day, starting tomorrow." },
    { id: 'box', from: 3, until: 5, name: 'Legal', title: 'Take the box to legal', cost: 2, at: [11.8, 24.3], pin: [12.7, 25.6, 3.7], text: "The contractor's gift is still in your desk drawer. The legal office is at the far end of camp, past the armored vehicle lot.", run: function (s) { s.gift = 'returned'; s.done.box = true; }, after: "The box went back, and it's in writing. Two slots you didn't plan to spend." },
    { id: 'idiq', from: 3, name: 'Construction IDIQ', title: 'Award a construction IDIQ', tags: 'contract', cost: 2, at: [-4.6, -5.8], pin: [-4.6, -4.5, 2.7], text: "Housing, the dining facility, the clinic, shade: it's all construction and it's all coming. Compete it once and order against it.", run: function (s) { s.idiq = s.day + R.idiqWait; } },
    { id: 'housing', from: 3, name: 'Housing', title: 'Tents to housing', tags: 'contract build', at: [-7.2, 13], pin: [-8.9, 14.4, 2.6], text: "Four hundred people are sleeping in tents that flood.", run: function (s) { bump('morale', 2)(s); s.comfort += G.idiqLive() ? 2 : 1; }, after: "Morale +2. Nobody sleeps in a puddle tonight." },
    { id: 'files', from: 3, name: 'Files', title: 'Catch up the files', again: true, max: 3, at: [-2.4, -5.9], pin: [-2.4, -4.5, 2], text: "Write down what you did and why, while you still remember.", run: function (s) { bump('file', 3)(s); s.paper = 0; }, after: "File +3. Nobody will notice today." },
    { id: 'shade', from: 4, name: 'Shade', title: 'Shade structures', tags: 'contract build', at: [-.4, 1.6], pin: [0, 2, 3.4], text: "It's a hundred and ten on the walkways by noon and there is no shade anywhere.", run: function (s) { s.comfort += G.idiqLive() ? 2 : 1; }, after: "The walkways have shade. The camp is a little easier to live in." },
    { id: 'dining', from: 4, name: 'Dining facility', title: 'Dining facility upgrade', tags: 'contract build', at: [8.4, 5.4], pin: [8.6, 7.4, 2.8], text: "One serving line, two hot meals, a ninety-minute wait.", run: function (s) { bump('morale', 1)(s); s.comfort += G.idiqLive() ? 2 : 1; }, after: "Morale +1. Dinner is hot and the line moves." },
    { id: 'armor', from: 4, name: 'Armored vehicles', title: 'Armored vehicles', tags: 'contract', at: [5.8, 21.4], pin: [5.8, 23, 2.9], text: "The forward operating bases only get resupplied when a helicopter is free.", run: function (s) { s.cap++; }, after: "Supply runs to the forward operating bases are possible now." },
    { id: 'invoice', from: 4, name: 'Overdue invoice', title: "Pay the local contractor's overdue invoice", at: [1.4, -6.8], pin: [1.7, -7.4, 1.6], text: "The person before you left an invoice unpaid for two months. He hasn't said a word about it.", run: function (s) { s.trust++; }, after: "He'll remember that." },
    { id: 'resupply4', from: 4, until: 4, name: 'Resupply', title: 'Resupply: water, ice and fuel', tags: 'card bulky', at: [1.4, 14.4], pin: [4.6, 14.4, 1.8], text: "Water, ice and fuel are low again.", after: "Stocked up." },
    { id: 'beddown', from: 5, name: 'Flying unit', title: 'Flying unit beddown', tags: 'contract', at: [6, 31], pin: [6, 33.4, 3], text: "They need shelters, power, lodging and vehicles before they can fly. Three slots of work, spread over as many days as you like.", run: function (s) { s.bed++; if (s.bed === 3) { s.flew = s.day; s.cap++; } } },
    { id: 'waterpoint', from: 5, name: 'Water point', title: 'Water point failure', tags: 'contract', at: [10, 18.4], pin: [12.2, 19.6, 3.1], text: "The pump died. The tank is down to a third.", run: function (s) { s.waterOpen = false; }, after: "The water is back on." },
    { id: 'airfield', from: 5, name: 'Airfield', title: 'Airfield repair and sweeping', tags: 'contract', at: [0, 31.2], pin: [0, 33.4, 3], text: "Cargo aircraft keep diverting because of the runway surface.", run: function (s) { s.cap++; }, after: "Cargo aircraft can land here now." },
    { id: 'drone', from: 5, until: 8, name: 'Drone unit', title: 'Drone unit support', tags: 'contract', at: [-9.4, 9.4], pin: [-12.4, 9, 2.4], text: "A small drone team needs a pad, power and a fence.", run: function (s) { s.cap++; }, after: "The drone team is flying." },
    { id: 'resupply6', from: 6, until: 6, name: 'Resupply', title: 'Resupply: water, ice and fuel', tags: 'card bulky', at: [1.4, 14.4], pin: [4.6, 14.4, 1.8], text: "Water, ice and fuel are low again.", after: "Stocked up." },
    { id: 'internet', from: 6, name: 'Internet', title: 'Internet for the camp', tags: 'contract', at: [-9.9, .5], pin: [-8.6, 1.7, 3], text: "People are standing in line for one phone.", run: function (s) { s.comfort++; bump('home', 1)(s); }, after: "Home +1. The camp is easier to live in, and you can see their faces now." },
    { id: 'tea', from: 6, until: 8, name: 'Tea', title: 'Tea with the local contractor', tags: 'downtown', at: [2, -7.4], pin: [2.2, -7.8, 1.6], text: "He invites you to his shop. It will take the afternoon and there is no business to discuss.", run: function (s) { s.trust++; }, after: "You know him a little better now." },
    { id: 'supplyrun', from: 6, many: true, max: 2, needs: 'armor', name: 'Supply run', title: 'Supply run to a forward operating base', at: [1.7, 20.8], pin: [2.4, 22.6, 2.4], text: "The convoy is going out. They have room for what you can get them.", run: bump('mission', 1), after: "Mission +1. They got their supplies by road." },
    { id: 'band', from: 7, until: 7, name: 'Concert', title: 'Band on tour', tags: 'card', at: [3.2, 12.6], pin: [3.2, 16.2, 2.6], text: "A touring band has one free night. They need a stage, lights and power by sundown.", run: bump('morale', 2), after: "Morale +2. Nobody wanted it to end." },
    { id: 'tanker', from: 7, until: 7, name: 'Tanker seat', title: 'A seat on a tanker flight', at: [-3.4, 31.2], pin: [-3.4, 33.4, 3], text: "The flying unit has an empty seat this afternoon. You'd see the whole country from the back window.", run: function (s) { bump('morale', 1)(s); bump('home', 1)(s); }, after: "Morale +1, Home +1. The photo is already on the fridge." },
    { id: 'fuel', from: 7, name: 'Fuel', title: 'Fuel contract', tags: 'contract', at: [11.4, 31.2], pin: [12, 33.4, 3], text: "The jets burn through the fuel on hand in two days.", run: function (s) { if (s.dryJets) { s.dryJets = false; s.cap++; } if (s.flew) s.cap++; } },
    { id: 'clinic', from: 7, name: 'Clinic', title: 'Clinic expansion', tags: 'contract build', at: [9.8, -1.6], pin: [12.2, -.4, 2.8], text: "The clinic is one tent and four cots.", run: function (s) { s.comfort += G.idiqLive() ? 2 : 1; }, after: "People can get looked after properly now." },
    { id: 'resupply8', from: 8, until: 8, name: 'Resupply', title: 'Resupply: water, ice and fuel', tags: 'card bulky', at: [1.4, 14.4], pin: [4.6, 14.4, 1.8], text: "Water, ice and fuel are low again.", after: "Stocked up." },
    { id: 'ucc2', from: 9, name: 'Unpaid vendor', title: 'Pay for the air conditioners', cost: 2, at: [-3.4, -6.4], pin: [-3.3, -4.6, 1.3], text: "The vendor who delivered forty air conditioners is back at your door, and he has brought the paperwork.", after: "Paid and documented. Two slots you didn't plan to spend." },
    { id: 'sign', from: 10, name: 'Camp sign', title: 'A sign for the gate', tags: 'card', at: [.6, -7.2], pin: [.2, -9, 3.4], text: "The gate has a number on it. It could have a name.", run: bump('morale', 1), after: "Morale +1. The gate has a name now." },
    { id: 'resupply10', from: 10, until: 10, name: 'Resupply', title: 'Resupply: water, ice and fuel', tags: 'card bulky', at: [1.4, 14.4], pin: [4.6, 14.4, 1.8], text: "Water, ice and fuel are low again.", after: "Stocked up." },
    { id: 'visitor', from: 11, until: 11, name: 'The visit', title: "Get ready for the commander's visitor", tags: 'card bulky', cost: 2, at: [3.4, 14.2], pin: [3.6, 17, 2.4], text: "A stage, flags along the road, freshly graded parking. It's two slots of work and everyone will see it.", run: function (s) { bump('morale', 2)(s); bump('mission', 1)(s); }, after: "Morale +2, Mission +1. The camp looks the part." },
    { id: 'handover', from: 11, name: 'Handover', title: 'Build the handover folder', at: [-1.9, -5.4], pin: [-5.4, -4.6, 1.2], text: "Your replacement will open this folder first.", run: bump('file', 2), after: "File +2. The folder is ready." },
    { id: 'gym', name: 'Gym', title: 'Gym upgrade', tags: 'card bulky fun', at: [-12.4, 27.4], pin: [-12.4, 28.2, 3], text: "The gym is two benches and a pull-up bar." },
    { id: 'coffee', name: 'Coffee shop', title: 'Coffee shop', tags: 'card fun', at: [-3.4, 1.4], pin: [-3.4, 2.2, 3], text: "Someone built a plywood counter. All it needs is a machine." },
    { id: 'sports', name: 'Volleyball', title: 'Volleyball court', tags: 'card bulky fun', at: [-6.8, 27.1], pin: [-6.85, 29.6, 2.7], text: "There's a flat patch of gravel behind the tents." },
    { id: 'barber', name: 'Barber shop', title: 'Barber shop', tags: 'card fun', at: [10.3, 14.9], pin: [11.6, 16, 3.1], text: "People are cutting each other's hair with clippers and a mirror taped to a pole." },
    { id: 'laundry', name: 'Laundry', title: 'Laundry service', tags: 'card fun', at: [-10.2, 1.7], pin: [-11.6, 1.7, 2.9], text: "Everyone is washing uniforms in buckets." },
    { id: 'gaming', name: 'Game tent', title: 'Game tent', tags: 'card bulky fun', at: [-3, 27], pin: [-3, 28, 3], text: "There's an empty tent and a lot of people with nothing to do after shift." },
    { id: 'pizza', name: 'Pizza oven', title: 'Pizza oven', tags: 'card bulky fun', at: [13.2, 8.9], pin: [13.5, 10, 2.7], text: "The dining facility cook says he could do pizza on Fridays if he had an oven." },
    { id: 'movie', name: 'Movie night', title: 'Movie night', tags: 'card fun', at: [5.6, 15.3], pin: [5.6, 17.5, 2.5], text: "A projector and a sheet would do it." },
    { id: 'cookout', name: 'Cookout', title: 'Cookout', tags: 'card fun', at: [5.5, 14.9], pin: [5.2, 17, 2.2], text: "The customer mentions, twice, that the unit hasn't had a day off." },
    { id: 'bazaar', name: 'Bazaar day', title: 'Bazaar day', tags: 'fun', at: [-6.7, 4.9], pin: [-6.7, 5.5, 3], text: "The local contractor says a dozen shop owners would set up tables inside the gate for a day if you let them." }
  ], BY = {}; JOBS.forEach(function (j) { BY[j.id] = j; });
  LASTING.forEach(function (id) { BY[id].run = function (s) { s.comfort++; bump('morale', 1)(s); }; BY[id].after = "Morale +1, and it stays. People have somewhere to go."; });
  NIGHTS.forEach(function (id) { BY[id].run = function (s) { bump('morale', 2)(s); if (id === 'bazaar') s.trust++; if (id === 'cookout') s.favor = true; }; BY[id].after = "Morale +2. One good night."; });
  function funOpen(s, id) { var e = s.done.bpa ? R.early : 0; return (s.fun.indexOf(id) >= 0 && s.day >= 6 - e) || (s.fun10.indexOf(id) >= 0 && s.day >= 10 - e); }
  function cardOK(s) { return did('card') || s.day >= 3; }
  function writeOK(s) { return did('kit') || (s.done.network && s.day >= s.netUp); }
  function noNet(s) { return s.done.network ? 'Your line to the network goes live tomorrow.' : NONET; }
  function has(j, t) { return (' ' + (j.tags || '') + ' ').indexOf(' ' + t + ' ') >= 0; }
  function left(s) { return s.slots - s.used; }
  G.idiqLive = function () { var s = G.s; return !!s.idiq && s.day >= s.idiq; };
  function price(s, j) { if ((/^resupply/.test(j.id) || j.id === 'waterpoint') && s.done.bpa) return 0; var n = j.id === 'armor' ? (s.done.process ? 1 : 2) : has(j, 'build') ? (G.idiqLive() ? 1 : 2) : j.cost || 1; if (has(j, 'bulky') && s.vehicle === 'car') n++; if (has(j, 'downtown') && s.vehicle === 'truck') n++; if (has(j, 'downtown') && s.vehicle === 'car' && s.carFree) n--; if (has(j, 'card') && !s.quick && did('reps')) n--; return Math.max(0, n); }
  function view(id) {
    var s = G.s, j = BY[id], money = has(j, 'spend') || has(j, 'contract') || has(j, 'card'), v = { id: id, title: j.title, text: j.text, cost: price(s, j), scene: /^resupply/.test(id) ? 'resupply' : id === 'visitor' ? 'stage' : id, act: 'Do it', gone: s.day < (j.from || 1) || s.day > (j.until || 99) || !!s.done[id] || !!(j.needs && !s.done[j.needs]) || (id === 'tanker' && (!s.flew || s.dryJets)) || (id === 'fuel' && !s.bed) || (id === 'ucc2' && s.ucc !== 'leave') || (id === 'box' && s.gift !== 'take') || !!(j.again && s.today[id]) || (s.count[id] || 0) >= (j.max || 99) || (has(j, 'fun') && !funOpen(s, id)), today: !!s.today[id], at: j.at,
      why: money && !s.done.finance ? NOFIN : has(j, 'contract') && !writeOK(s) ? noNet(s) : has(j, 'card') && !cardOK(s) ? 'Your card and SF 44s arrive on day 3.' : has(j, 'spend') && !cardOK(s) && !writeOK(s) ? 'Your card and SF 44s arrive on day 3, and there is no network for a contract.' : has(j, 'downtown') && !s.vehicle ? "You need a vehicle to get downtown." : null };
    if (id === 'box') { v.act = 'Turn it in'; if (s.day === 5) v.text = "The box is still in your drawer. Legal wants gifts reported right away, and it's been two days already."; } if (id === 'beddown') v.text += " Done so far: " + s.bed + " of 3."; if ((/^resupply/.test(id) || id === 'waterpoint') && s.done.bpa) v.text += " It's one call on the agreement."; else if (has(j, 'card') && did('reps') && !s.quick && !v.cost) v.text += " You got your reps in, so this one won't slow you down.";
    if (id === 'idiq' && !v.why) v.text += " It takes two slots now, and it's ready to use " + (R.idiqWait > 1 ? 'in ' + (R.idiqWait === 3 ? 'three' : 'two') + ' days.' : 'tomorrow.'); if (id === 'armor' && !s.done.process) v.text += " Nobody has written down what they need, so this takes two slots. A buying process would make it one."; if (has(j, 'build') && !G.idiqLive()) v.text += s.done.idiq ? " Your IDIQ is ready on day " + s.idiq + ", and then this costs one slot." : " On its own contract, this takes two slots."; if (id === 'network' && did('kit')) v.text = 'You already have what you need offline. This can wait.'; if (id === 'waterrun' && s.day === 3) v.text += " Last day to fix it before morale drops.";
    if (id === 'bunkers') {
      v.cost = 1; v.gone = s.day < 2 && !did('call');
      if (s.bk === 0) { v.text = "Not started. Step one is to define the requirement with the engineers."; v.cost = s.done.process ? 0 : 1; v.scene = 'define'; v.act = 'Define it'; }
      else if (s.bk === 1) { v.text = "Requirement defined. Funds not certified."; v.scene = 'funds'; v.act = 'Get funds certified'; v.at = BY.finance.at; v.why = s.done.finance ? null : "Talk to finance first."; }
      else if (s.bk === 2) { v.text = "Funded. Not solicited."; v.scene = 'solicit'; v.act = 'Solicit'; v.at = [-3.3, -5.7]; if (s.day < s.ready) { v.text = "Funds certify on day " + s.ready + "."; v.why = "Nothing more to do today."; v.idle = true; } else { v.why = writeOK(s) ? null : noNet(s); if (G.idiqLive()) { v.scene = 'order'; v.act = 'Order against the IDIQ'; v.text = "Funded. The IDIQ contractor is already on base, so one order replaces the solicitation, the award and the base access."; } else if (s.done.idiq) v.text += " Your IDIQ is ready on day " + s.idiq + "."; } }
      else if (s.bk === 3) { v.text = "Offers are in. Not awarded."; v.scene = 'award'; v.act = 'Award'; v.at = [-3.3, -5.7]; if (s.day < s.ready) { v.text = "Offers are due on day " + s.ready + "."; v.why = "Nothing more to do today."; v.idle = true; } else v.why = writeOK(s) ? null : noNet(s); }
      else if (s.bk === 4) { v.text = "Awarded. The contractor needs base access."; v.scene = 'access'; v.act = 'Get the contractor on base'; v.at = [1.6, -6.6]; }
      else if (s.bk === 6) { v.text = 'The bunkers are built and accepted.'; v.gone = v.finished = true; }
      else if (s.day >= s.built) { v.text = 'Built. Not inspected.'; v.scene = 'inspect'; v.act = 'Inspect and accept'; v.at = [-1, 6.8]; }
      else { v.text = s.day < s.deliver ? "The contractor is delivering materials. They finish building on day " + s.built + "." : "Under construction until day " + s.built + "."; v.why = "Nothing more to do today."; v.idle = true; }
    }
    if (!v.why && v.cost > left(s)) v.why = "Not enough slots left today."; return v;
  }
  function doJob(id) {
    var s = G.s, v = view(id), j = BY[id]; if (v.why || v.gone) return; closeAll(); var before = Object.assign({}, s.m);
    function finish(extra) {
      s.used += v.cost; s.today[id] = true; (s.hist[s.day] = s.hist[s.day] || []).push(v.title); if ((id === 'armor' && v.cost > 1) || (v.scene === 'define' && v.cost)) s.st.vague++; if (has(j, 'bulky') && s.vehicle === 'car') s.st.car++; if (has(j, 'downtown') && s.vehicle === 'truck') s.st.truck++; if (/^resupply/.test(id)) s.st[s.done.bpa ? 'calls' : 'paid']++; if (has(j, 'build')) s.st[G.idiqLive() ? 'orders' : 'solo']++; s.count[id] = (s.count[id] || 0) + 1; var msg = j.after || '', live = G.idiqLive();
      if (has(j, 'card') && !s.quick && !(/^resupply/.test(id) && s.done.bpa)) s.quick = true; if (has(j, 'downtown') && s.vehicle === 'car') s.carFree = false;
      if (v.scene === 'order') { s.bk = 5; s.onIdiq = true; s.st.orders++; s.deliver = s.day + Math.max(0, (s.done.airfield ? R.deliverAir : R.deliver) - 1); s.built = s.deliver + R.build; msg = "Ordered against the IDIQ. The bunkers will be built on day " + s.built + "."; }
      else if (id === 'bunkers') { s.bk++; if (s.bk === 6) W.refresh(); if (s.bk === 2) s.ready = s.day + R.funds; if (s.bk === 3) s.ready = s.day + (s.done.survey ? R.offersKnown : R.offers); if (s.bk === 5) { s.deliver = s.day + (s.done.airfield ? R.deliverAir : R.deliver); s.built = s.deliver + R.build; } msg = s.bk === 1 ? "Done. One quiet tick on the bunker card." : s.bk === 6 ? "Built and accepted. The bunkers are yours." : s.bk === 2 ? (R.funds ? "Funds certify tomorrow." : "Funds are certified.") : s.bk === 3 ? "Offers are due on day " + s.ready + "." : s.bk === 4 ? "Awarded. Now get the contractor through the gate." : "Materials are on the lot. The bunkers will be built on day " + s.built + "."; }
      else { if (!j.again && !(id === 'beddown' && s.bed < 2) && !(j.many && s.count[id] < j.max)) s.done[id] = true; if (j.run) j.run(s); }
      if (id === 'network') msg = 'File +1. ' + (writeOK(s) ? 'You can write contracts.' : 'The line goes live tomorrow.'); if (id === 'fuel') msg = s.flew ? "The jets can keep flying." : "The fuel is here. Now the jets need the rest of their beddown.";
      if (id === 'beddown') msg = s.bed === 3 ? "The jets are flying." : "Beddown " + s.bed + " of 3.";
      if (id === 'idiq') msg = "Ready on day " + s.idiq + ". After that, construction costs one slot and every order comes with extras."; if (id === 'survey' && s.bk >= 3) msg = "You know the vendors now."; if (live && has(j, 'build')) msg += ' It came with ' + { housing: 'air conditioning in every unit', shade: 'misting fans', dining: 'a dessert bar', clinic: 'a dental chair' }[id] + '.'; if (extra) msg = extra;
      if (has(j, 'spend') || has(j, 'contract') || has(j, 'card')) { s.paper++; if (s.paper >= R.pile) { s.st.lost++; s.paper = 0; s.m.file = clampM(s.m.file - 1); msg += " File -1: the paperwork is piling up."; } }
      if (s.done.visitor && NIGHTS.indexOf(id) >= 0) { W.set(id, false); W.set('stage', true); } note(msg.trim()); settle(v.at); W.setTime([.22, .42, .6, .76, .84][Math.min(4, s.used)]); hud(before); if (!left(s)) setTimeout(function () { if (G.mode === 'roam' && !left(G.s)) openBoard(); }, 1700);
    }
    if (id === 'lease') { scene(S.lot, function () { ask('Pick a vehicle', '', [['car', 'The car', 'Clean, comfortable, easy to park.'], ['van', 'The van', 'It runs. It is the ugliest vehicle on the lot.'], ['truck', 'The truck', 'Top of the line. Brand new.']], function (car) { scene(function () { return S.take(car); }, function () { s.vehicle = car; if (car === 'truck') s.m.morale = clampM(s.m.morale + 1); v.at = [-.3, .8]; finish(car === 'truck' ? "Morale +1. The truck is yours." : "The " + car + " is yours."); }); }); }); return; }
    if (/^(band|movie|cookout)$/.test(id)) ['band', 'movie', 'cookout'].forEach(function (n) { if (n !== id) W.set(n, false); }); if (/^(movie|cookout)$/.test(id) && s.done.visitor) W.set('stage', false);      /* they share the same patch of gravel */
    mark(id === 'bunkers' ? BK[v.scene] : id === 'box' ? 'Took the box to legal' : v.title, id === 'bunkers' ? "The commander's request" : ''); scene(S[v.scene], function () { finish(); });
  }
  /* ---------- notes: say why, if you feel like it ----------
     Every job and every choice puts a small button in the scene that follows (M on a keyboard). It never stops the game unless it's pressed.
     The end of the day has the same button, with a list of everything done that day, for anyone who'd rather explain it later. */
  var BK = { define: 'Defined the bunkers', funds: 'Got the bunkers funded', solicit: 'Solicited the bunkers', order: 'Ordered the bunkers on the IDIQ', award: 'Awarded the bunkers', access: 'Got the bunker crew on base', inspect: 'Accepted the bunkers' };
  /* w is what the player did, c is a stand-in for the ending card when w would give the story away */
  function mark(w, card, d) { var s = G.s, m = { d: d === undefined ? s.day : d, w: w }, a = s.acts || (s.acts = []); if (card) m.c = card; if (!a.some(function (x) { return x.d === m.d && x.w === w; })) a.push(m); G.memo = m; }
  function dayOf(n) { return n.d ? 'Day ' + n.d : 'Before you left'; }
  function dayNotes(d) { return (G.s.notes || []).some(function (n) { return n.d === d; }) ? 'Edit your notes' : 'Add a note'; }
  var SAID = { 'A small box': { take: 'Took the box', back: 'Handed the box back' }, "He's not happy": { take: 'Took the box after all', back: 'Said no again' }, 'Pick a vehicle': { car: 'Picked the car', van: 'Picked the van', truck: 'Picked the truck' }, 'Trouble at home': { deal: 'Dealt with the trouble at home', leave: 'Left the trouble at home' }, 'Trouble at home again': { deal: 'Dealt with home again', leave: 'Left home for later again' }, 'Forty air conditioners': { fix: 'Paid for the air conditioners', leave: 'Left the air conditioners for later' }, 'The freeze': { salt: 'Paid up for the salt', skip: 'Skipped the salt' }, 'A part from downtown': { go: 'Went downtown', wait: 'Took his word and stayed' } }, writing = null;
  function noteFor(m) { return (G.s.notes || (G.s.notes = [])).filter(function (n) { return n.d === m.d && n.w === m.w; })[0]; }
  function fillMemo(m) {
    writing = m; var n = noteFor(m); $('memoh').textContent = dayOf(m) + (m.w ? ': ' + m.w : ''); $('memot').value = n ? n.t : ''; $('about').hidden = !m.all;
    if (m.all) { $('about').textContent = ''; m.all.forEach(function (x) { var b = document.createElement('button'); b.className = 'chip' + (noteFor(x) ? ' has' : ''); b.textContent = x.w || 'The whole day'; b.setAttribute('aria-pressed', x.w === m.w); b.onclick = function () { keepMemo(); fillMemo(Object.assign({ all: m.all }, x)); $('memot').focus(); }; $('about').appendChild(b); }); }
  }
  function openMemo(m) { if (!m || writing) return; G.paused = true; if (ac) ac.suspend(); fillMemo(m); $('memo').hidden = false; $('memot').focus(); }
  function openDay() { var d = G.s.day; openMemo({ d: d, w: '', all: [{ d: d, w: '' }].concat((G.s.acts || []).filter(function (x) { return x.d === d; })) }); }
  function keepMemo() { var m = writing, n = noteFor(m), t = $('memot').value.replace(/\s+/g, ' ').trim().slice(0, 140), N = G.s.notes; if (n && !t) N.splice(N.indexOf(n), 1); else if (n) n.t = t; else if (t) { n = { d: m.d, w: m.w, t: t }; if (m.c) n.c = m.c; N.push(n); N.sort(function (a, b) { return a.d - b.d; }); } return t; }
  function closeMemo(keep) {
    if (!writing) return; var m = writing, t = keep ? keepMemo() : ''; writing = null; G.paused = false; $('memot').blur(); $('memo').hidden = true; if (ac) ac.resume(); tapped = false;
    if (keep && !m.all) $('why').textContent = t ? 'Edit note' : 'Add a note'; $('daynote').textContent = dayNotes(G.s.day);
  }
  /* a question with a few answers, over whatever the camera is looking at */
  function ask(title, html, opts, then) {
    G.mode = 'pick'; document.body.dataset.mode = 'pick'; $('pick').innerHTML = '<h2>' + title + '</h2>' + html + opts.map(function (o) { return opts.length > 1 ? '<button class="opt" data-pick="' + o[0] + '"' + (o[3] ? ' disabled' : '') + '><b>' + o[1] + '</b>' + (o[2] ? '<span>' + o[2] + '</span>' : '') + '</button>' : '<button class="btn" data-pick="' + o[0] + '">' + o[1] + '</button>'; }).join(''); $('pick').hidden = false;
    G.choose = function (x) { G.choose = null; $('pick').hidden = true; G.memo = null; if (SAID[title] && SAID[title][x]) mark(SAID[title][x]); then(x); };
  }
  G.doJob = doJob; G.endDay = endDay; G.start = start; G.finish = finish; G.headHome = headHome; G.resume = resume; G.board = openBoard; G.skipTo = skipTo; 
  function settle(at) { G.near = G.want = null; S.marks(); c.coon.at(at[0], at[1], 0); W.refresh(); G.mode = 'roam'; camSnap(); }
  function scene(fn, then) { G.mode = 'scene'; $('note').hidden = $('card').hidden = true; G.path = null; G.dir = [0, 0]; c.coon.speed = 0; document.body.dataset.mode = 'scene'; hideMarks(); $('why').hidden = !G.memo; $('why').textContent = 'Add a note'; TP.play((function* () { yield* fn(); yield ui.quiet(); })(), function () { hush(); G.memo = null; $('why').hidden = true; $('bubble').hidden = $('tell').hidden = true; bub = null; TP.show('camp'); then(); document.body.dataset.mode = G.mode; }); }
  function note(t) { var e = $('note'); e.textContent = t; e.hidden = false; clearTimeout(note.t); note.t = setTimeout(function () { e.hidden = true; }, 4200); }

  /* ---------- the panels ---------- */
  var METERS = [['mission', 'Mission'], ['morale', 'Morale'], ['home', 'Home'], ['file', 'File']];
  function hud(before) {
    var s = G.s, p = ''; for (var i = 0; i < s.slots; i++) p += '<i class="' + (i >= s.used ? 'on' : '') + (i > 2 ? ' late' : '') + '"></i>'; $('pips').innerHTML = p; $('dayno').textContent = 'Day ' + s.day; $('slots').textContent = left(s) + (left(s) === 1 ? ' slot left' : ' slots left');
    $('meters').innerHTML = METERS.map(function (m) { var d = before ? s.m[m[0]] - before[m[0]] : 0; return '<span class="' + (d > 0 ? 'up' : d < 0 ? 'down' : '') + '">' + m[1] + ' <b>' + s.m[m[0]] + '</b><u><i style="width:' + s.m[m[0]] * 10 + '%"></i></u></span>'; }).join('');
  }
  function costText(n) { return n === 0 ? 'Free' : n + (n === 1 ? ' slot' : ' slots'); }
  function openBoard() {
    var s = G.s; if (G.mode !== 'roam') return; TP.sound('ui'); $('near').hidden = true; G.path = null; c.coon.speed = 0;
    $('list').innerHTML = JOBS.map(function (j) { var v = view(j.id); if (v.gone && !v.today && !v.finished) return ''; if (v.gone) return '<li class="done"><h3>' + v.title + '</h3><em>Done</em></li>';
      return '<li' + (j.id === 'bunkers' ? ' class="big"' : '') + '><h3>' + v.title + '</h3><em>' + (v.idle ? 'Waiting' : costText(v.cost)) + '</em><p>' + v.text + '</p>' + (v.why ? '<p class="why">' + v.why + '</p>' : '<button class="btn" data-go="' + j.id + '">' + v.act + '</button>') + '</li>'; }).join('');
    $('late').hidden = s.late || s.noLate; $('boardmsg').textContent = left(s) ? 'Everything here is somebody\'s top priority. You have ' + left(s) + (left(s) === 1 ? ' slot' : ' slots') + ' left.' : s.noLate ? 'You\'re out of slots, and too tired to work late. Call it a day.' : s.late ? 'You\'re out of slots, and you already worked late. Call it a day.' : 'You\'re out of slots. Work late for one more, or call it a day.'; $('board').hidden = false; $('board').scrollTop = 0;
  }
  function closeAll() { hush(); closeMemo(true); ['board', 'memo', 'share', 'near', 'end', 'title', 'done', 'pick'].forEach(function (i) { $(i).hidden = true; }); }
  function near(id) { if (G.zoomTo) id = null; if (G.near === id) return; G.near = id; var e = $('near'); if (!id) { e.hidden = true; return; } var v = view(id); if (v.gone || v.idle) { e.hidden = true; return; }
    e.innerHTML = '<h3>' + v.title + '</h3><em>' + costText(v.cost) + '</em><p>' + v.text + '</p>' + (v.why ? '<p class="why">' + v.why + '</p>' : '<button class="btn" data-do="' + id + '">' + v.act + '</button>'); e.hidden = false; }
  var WORD = ['', 'Eleven', 'Ten', 'Nine', 'Eight', 'Seven', 'Six', 'Five', 'Four', 'Three', 'Two', 'One'];
  function endDay() {
    closeAll(); var s = G.s; scene(S.night, function () {
      G.mode = 'end'; var L = [], add = function (k, t) { L.push([k, t]); }, d = s.day;
      if (d === 3 && !s.done.waterrun && !s.dry) { s.dry = true; s.m.morale = clampM(s.m.morale - 1); add('neg', "Morale -1: the water and ice never showed up."); hud(); }
      if (/^(4|6|8|10)$/.test(d) && !s.done['resupply' + d]) { s.st.missed++; s.m.morale = clampM(s.m.morale - 1); add('neg', "Morale -1: nobody restocked the water, ice and fuel."); hud(); }
      if (d === 5 && !s.done.waterpoint && !s.waterOpen) { s.waterOpen = true; s.st.water++; s.m.morale = clampM(s.m.morale - 2); s.m.mission = clampM(s.m.mission - 1); add('neg', "Morale -2, Mission -1: the water point is still down. It costs morale every day until it's fixed."); hud(); }
      if (!s.done.power) add('neg', "Half the camp is still dark. If nobody fixes it, the power fails " + (d === 2 ? "tomorrow." : "on day 3.")); else if (s.today.power) add('pos', "The lights are on across the camp.");
      if (!s.done.latrines) add('neg', "Morale drops by 1 every morning until the latrines are serviced."); else if (s.today.latrines) add('pos', "The latrines are in.");
      if (!s.done.finance) add('neg', "You still can't purchase anything. Finance is waiting."); if (!writeOK(s)) add('', s.done.network ? "Your network line goes live in the morning." : "No network yet, so no contracts."); if (d < 3 && !did('card')) add('', d === 2 ? "Your card and SF 44s arrive tomorrow." : "Your card and SF 44s arrive on day 3.");
      if (s.today.process) add('pos', "Requirements arrive defined from now on."); else if (!s.done.process && d < 3) add('', "Someone will stop you in the road again tomorrow.");
      if (d === 2 || s.today.lease) add(s.vehicle ? 'pos' : '', { car: "You have the car. It's easy downtown, but anything bulky takes two trips.", van: "You have the van. People have opinions about it.", truck: "You have the truck. Everyone downtown will know when you're there." }[s.vehicle] || "You're still borrowing rides.");
      if (s.today.survey) add('pos', "The vendors downtown know your face."); if (s.today.bpa) add('pos', "Your suppliers are one call away."); if (d === 2 && !s.done.waterrun) add('neg', "The camp is still out of water. Tomorrow is the last day to fix it before morale drops.");
      if (s.today.foo) add('pos', "Three field ordering officers start tomorrow. That's an extra slot every day."); if (s.today.idiq) add('pos', "Your construction IDIQ is ready on day " + s.idiq + "."); if (s.today.housing) add('pos', "Nine rows of tents are gone. People have doors now."); else if (d >= 3 && !s.done.housing) add('', "People are still sleeping in tents.");
      if (s.today.waterpoint) add('pos', "The water point is running again."); if (d >= 5 && (!s.flew || s.today.beddown)) add(s.today.beddown ? 'pos' : 'neg', s.flew && !s.dryJets ? "The jets are flying." : s.flew ? "The jets are out of fuel." : s.bed ? "The beddown is " + s.bed + " of 3 done. The jets can't fly yet." : "Twelve jets are sitting on bare concrete."); if (s.today.airfield) add('pos', "The runway is swept and patched."); if (s.today.drone) add('pos', "The drone team has its pad.");
      if (s.today.shade) add('pos', "There's shade on the walkways."); if (s.today.dining) add('pos', "The second serving line is open."); if (s.today.armor) add('pos', "Armored vehicles are here. Supply runs " + (d < 6 ? "open from day 6." : "are open.")); if (s.today.band) add('pos', "The band packed up at midnight. People are still humming."); if (s.today.tanker) add('pos', "You saw the whole country from the back window."); if (s.today.fuel) add('pos', "Fuel trucks are on the flight line."); else if (s.flew && !s.done.fuel && d >= 7) add('neg', s.dryJets ? "The jets are parked. There's no fuel contract." : "The jets are burning the last of the fuel on hand."); if (s.today.clinic) add('pos', "The clinic has real beds."); if (s.today.internet) add('pos', "The camp is online, and people are calling home."); if (s.today.tea) add('pos', "You spent the afternoon with the local contractor. No business came up."); if (s.today.supplyrun) add('pos', s.count.supplyrun > 1 ? "The forward operating bases are fully stocked." : "The convoy came back empty. There's room for one more run."); if (s.today['resupply' + d]) add('pos', "Water, ice and fuel are stocked.");
      if (s.today.invoice) add('pos', "The local contractor has been paid."); else if (d >= 4 && !s.done.invoice) add('', "The local contractor is still waiting on an old invoice. He hasn't brought it up.");
      if (d === 8) add(s.salt ? 'pos' : 'neg', s.salt ? "The ice is gone. You still have the receipt." : "Everything is still under ice. Tomorrow nothing moves."); if (s.today.ucc2) add('pos', "The air conditioners are paid for."); else if (d >= 7 && s.ucc === 'leave' && !s.done.ucc2) add('neg', "Forty air conditioners are running and nobody has been paid for them.");
      if (d === 9) add(s.late9 ? 'neg' : 'pos', s.late9 ? "The generator part will arrive on day 11." : S.trusts(s) === 2 ? "The generator is running again." : "The generator part arrives in the morning."); if (s.today.sign) add('pos', "The gate has a name."); if (s.today.visitor) add('pos', "The stage is up and the flags are out."); else if (d === 11) add('', "The visitor will see the camp as it is."); if (s.today.handover) add('pos', "The handover folder is ready."); else if (d === 11 && !s.done.handover) add('', "The handover folder is still in pieces.");
      s.fun.concat(s.fun10).forEach(function (id) { if (s.today[id]) add('pos', { gym: "The gym is full.", coffee: "There's real coffee on camp.", sports: "There's a volleyball game most evenings now.", barber: "The barber has a line.", laundry: "Uniforms come back folded.", gaming: "The game tent is loud.", pizza: "The first pizzas are gone already.", movie: "Movie night went late.", cookout: "The unit finally had an evening off.", bazaar: "The bazaar packed up at sundown." }[id]); });
      if (s.today.files) add('pos', "Your files are caught up."); if (s.today.box) add('pos', "The box went back, and legal has it in writing."); else if (d >= 3 && d <= 5 && s.gift === 'take') add('', "There's a small box in your desk drawer." + (d === 3 ? " The legal office is at the far end of camp." : ""));
      if (s.late && s.lateRow + 1 >= R.lateNights) add('neg', "That's " + (R.lateNights === 3 ? 'three' : 'two') + " late nights in a row. You'll oversleep and lose a slot tomorrow.");
      add(s.bk ? 'pos' : 'neg', s.bk === 0 ? "The bunkers haven't been started. " + WORD[d] + (d === 11 ? " day left." : " days left.") : s.bk === 1 ? "The bunkers are defined. Next step: funds." : s.bk === 2 ? (d < s.ready ? "Funds for the bunkers certify in the morning." : "The bunkers are funded. Next step: solicit.") : s.bk === 3 ? (d < s.ready ? "The bunkers are out for offers, due on day " + s.ready + "." : "Offers for the bunkers are in. Next step: award.") : s.bk === 4 ? "The bunkers are awarded. The contractor is still outside the gate." : s.bk === 6 ? "The bunkers are built and accepted." : d >= s.built ? "The bunkers are built. Nobody has inspected them yet." : "The bunkers will be built on day " + s.built + ".");
      $('endh').textContent = 'End of day ' + d; $('daynote').textContent = dayNotes(d); $('next').textContent = 'Start day ' + (d + 1); $('endlist').innerHTML = L.map(function (l) { return '<li class="' + l[0] + '">' + l[1] + '</li>'; }).join(''); $('endm').innerHTML = $('meters').innerHTML; $('end').hidden = false; $('end').scrollTop = 0;
    });
  }
  function lot() { ['car', 'van', 'truck'].forEach(function (n, i) { if (G.s.vehicle !== n) W.park(n, 6.6 + i * 3, 9.6, 0); }); }
  /* overnight: what the camp does to your numbers while you sleep. Same rules as the prototype */
  function nextDay() { if (G.s) tally('day-' + (G.s.day + 1));
    var s = G.s, before = Object.assign({}, s.m), L = [], d; TP.wake(); closeAll();
    function hit(m, n, why) { if (m === 'mission' && n < 0 && s.favor) { s.favor = false; L.push(['pos', "The customer remembers the cookout and lets one slip go."]); return; } s.m[m] = clampM(s.m[m] + n); L.push([n > 0 ? 'pos' : 'neg', { mission: 'Mission', morale: 'Morale', home: 'Home' }[m] + (n > 0 ? ' +' : ' ') + n + ': ' + why]); }
    if (s.late) s.st.late++; s.lateRow = s.late ? s.lateRow + 1 : 0; s.noLate = false; var slept = s.lateRow >= R.lateNights; if (slept) s.lateRow = 0;
    d = ++s.day; s.slots = R.slots; s.used = 0; s.late = false; s.quick = false; s.today = {}; if (d >= 9) W.set('ice', d === 9 && !s.salt); if (s.done.visitor) W.set('stage', true); track(); if (d === 2) lot(); ['water', 'band'].concat(NIGHTS).forEach(function (n) { W.set(n, false); });
    if (s.foo && d >= s.foo) { s.slots++; s.st.foo++; L.push(['pos', "Your field ordering officers give you one extra slot."]); }
    if (slept) { s.st.slept++; s.slots--; s.noLate = true; L.push(['neg', "You overslept. One slot short today."]); }
    if (d === 3 && !did('card')) L.push(['pos', "Your card and SF 44s arrived."]); if (s.done.network && s.netUp === d && !did('kit')) L.push(['pos', "The network is up. You can write contracts."]);
    if (d < 12) {
    if (s.waterOpen && d >= 6) { s.st.water++; hit('morale', -1, "the camp is still short of water."); }
    if (d >= 7 && !s.flew) { s.st.jets++; hit('mission', -1, "twelve jets are sitting on the ramp."); }
    if (s.flew && !s.done.fuel && !s.dryJets && d > s.flew + 2) { s.dryJets = true; s.cap--; L.push(['neg', "The jets are out of fuel and stop flying."]); }
    if (d === 9 && !s.salt) hit('mission', -1, "the camp is frozen in place.");
    if (!s.done.latrines) { s.st.latrine++; hit('morale', -1, "the latrines still haven't been serviced."); }
    if (d >= R.driftFrom) { if (s.comfort < R.comfortLow) { s.st.down++; hit('morale', -1, "the camp is wearing people down."); } else if (s.comfort >= R.comfortHigh && s.m.morale < R.ceiling) { s.st.up++; hit('morale', 1, "people like it here."); } if (s.cap < R.capLow) { s.st.mdown++; hit('mission', -1, "the camp can't support the mission yet."); } else if (s.cap >= R.capHigh && s.m.mission < R.ceiling) { s.st.mup++; hit('mission', 1, "the camp is pulling its weight."); } }
    }
    if (s.late9 && d === 11) L.push(['', "The generator part finally arrives, with the fee."]);
    if (s.done.bpa && (d === 6 - R.early || d === 10 - R.early)) L.push(['pos', "Your suppliers have new camp gear on offer, " + ['', 'a day', 'two days', 'three days'][R.early] + " before anyone expected it."]); if (s.idiq === d) L.push(['pos', "The construction IDIQ is ready to order against."]);
    var steps = [], up = s.bk === 5 && s.built === d;
    if (up && d === 12) { W.site(0); W.props.mats.visible = W.props.flags.visible = false; W.set('bunkers', true); }
    if (d === 12) { hud(); scene(S.attack, headHome); return; }
    if (d === 3 && !s.done.power) steps.push(function (go) { scene(S.powerfail, function () { s.used++; s.done.power = true; s.powerLost = true; s.cap++; hit('mission', -1, "the power failed. Fixing it cost you a slot."); go(); }); });
    steps.push(function (go) { scene([0, 0, S.morning, S.morning3, S.morning4, S.jets, S.morning6, S.ucc, S.freeze, s.done.drone ? S.intel : S.errand, S.morning10, S.visitor][d], go); });
    if (d === 2 && !did('call')) steps.push(function (go) { scene(S.brief, go); });
    if (up) steps.push(function (go) { scene(S.built, function () { L.push(['pos', 'The bunkers are built. Walk through them and accept the work.']); go(); }); });
    if (d === 3) steps.push(function (go) { scene(S.gift, function () { TP.show('office'); TP.setCam([.55, 3.35, 2.1], [.02, 5.6, 1.15], 30); ask('A small box', '', [['take', 'Take it'], ['back', 'Hand it back']], function (x) { s.gift = x; if (x === 'take') return scene(S.giftTake, go);
      scene(S.giftUpset, function () { TP.show('office'); TP.setCam([.75, 2.9, 2.25], [.1, 5.5, .9], 32); ask("He's not happy", '<p>The box is still on your desk.</p>', [['take', 'Take the box after all'], ['back', "It's still a no"]], function (y) { s.gift = y; s.pushed = true; scene(function () { return y === 'take' ? S.giftTake(true) : S.giftBack(); }, go); }); }); }); }); });
    if (d === 4 && !did('home')) steps.push(function (go) { scene(S.homeRing, function () { TP.show('office'); TP.setCam([.85, 3.35, 1.95], [.08, 5.4, 1.1], 28); ask('Trouble at home', '<p>A bill went to collections and nobody there can sign for you.</p>', [['deal', 'Deal with it', 'Takes one slot today.'], ['leave', 'Leave it', 'Home drops by 2.']], function (x) { scene(x === 'deal' ? S.homeDeal : S.homeLeave, function () { if (x === 'deal') { s.used++; L.push(['', "Sorting out the problem at home took a slot."]); } else hit('home', -2, "you left a problem at home."); go(); }); }); }); });
    if (d === 7) steps.push(function (go) { var backed = s.m.morale >= R.backing, full = left(s) < 1 && !backed; TP.setCam([-2.2, -5.4, 2.4], [.4, -9.6, 1.3], 26); ask('Forty air conditioners', '<p>Nobody in your office ordered them. The vendor wants to be paid.</p>', (full ? [] : [['fix', 'Fix it now', backed ? 'The commander backs you. No slot.' : 'Takes one slot today.']]).concat([['leave', 'Leave it for now', 'He keeps his invoice, and he\'ll be back.']]), function (x) { s.ucc = x; scene(x === 'fix' ? S.uccFix : S.uccLeave, function () { if (x === 'fix') { s.uccSlot = !backed; if (!backed) s.used++; L.push(['pos', "The vendor gets paid and it's over." + (backed ? '' : ' It took a slot.')]); } else L.push(['', "Forty air conditioners are running and nobody has been paid for them."]); go(); }); }); });
    /* the freeze: pay five times the price in cash, or let the camp stand still for a day */
    if (d === 8) steps.push(function (go) {
      var n = s.vehicle === 'car' ? 2 : 1, no = !s.done.finance ? 'You need finance along to pay cash.' : left(s) < n ? 'Not enough slots.' : null; TP.setCam([1.8, -17.5, 2.7], [0, -4, 1.1], 30);
      ask('The freeze', '<p>Twenty-five dollars a bag, cash. Last week it was five.</p>', [['salt', 'Get the salt, cash on an SF&nbsp;44', no || (n > 1 ? 'Takes two slots with the car.' : 'Takes one slot.') + ' Finance comes along with the cash.', !!no], ['skip', "Don't", 'Tomorrow nothing moves.']], function (x) { scene(x === 'salt' ? S.salt : S.noSalt, function () {
        if (x === 'salt') { s.salt = true; s.used += n; if (n > 1) s.st.car++; W.set('ice', false); L.push(['pos', 'The ice is gone. The salt took ' + (n > 1 ? 'two slots.' : 'a slot.')]); }
        else { if (s.bk < 5 && s.ready > 9) s.ready++; if (s.bk === 5 && s.built > 9) { s.built++; if (s.deliver >= 9) s.deliver++; } L.push(['neg', 'The camp is under ice. Tomorrow nothing moves.']); } go(); }); });
    });
    if (d === 8 && !did('home')) steps.push(function (go) { scene(function () { return S.homeRing("Your phone is buzzing again. The car at home won't start and the registration lapsed."); }, function () { TP.show('office'); TP.setCam([.85, 3.35, 1.95], [.08, 5.4, 1.1], 28); ask('Trouble at home again', '<p>Someone needs you on the phone.</p>', [['deal', 'Deal with it', left(s) < 1 ? 'No slots left today.' : 'Takes one slot today.', left(s) < 1], ['leave', 'Leave it', 'Home drops by 2.']], function (x) { scene(x === 'deal' ? S.homeDeal : S.homeLeave, function () { if (x === 'deal') { s.used++; L.push(['', "Sorting out the car at home took a slot."]); } else hit('home', -2, "you left a problem at home."); go(); }); }); }); });
    /* the warning. How it sounds depends on how well you know him */
    if (d === 9 && s.done.drone) steps.push(function (go) { scene(S.errand, go); });
    if (d === 9) steps.push(function (go) {
      var n = S.trusts(s); ask('A part from downtown', '<p>' + ["You barely know him. He is also the one who gets paid if you stay put.", "You've done a little business with him. It went fine.", "He has never steered you wrong."][n] + '</p>', [['go', 'Go get it yourself'], ['wait', 'Take his word']], function (x) {
        if (x === 'go') { scene(S.goDown, function () { finish('killed'); }); return; } if (!n) s.late9 = true; scene(S['wait' + n], function () { L.push(n ? ['pos', n > 1 ? 'He brought the part last night. Nothing is lost.' : 'The part arrives tomorrow. Nothing is lost.'] : ['neg', "The part will arrive on day 11, with a fee you don't love."]); go(); }); });
    });
    (function run() { var f = steps.shift(); if (f) return f(run);
      settle([-2.4, -5.9]); W.setTime([.22, .42][Math.min(1, s.used)]); hud(before); save(); if (L.length < 2) note(L.length ? L[0][1] : d === 2 ? 'Three slots again. Everything you skipped is still waiting.' : 'New work is on the board.');
      else ask('Overnight', '<ul class="lines">' + L.map(function (l) { return '<li class="' + l[0] + '">' + l[1] + '</li>'; }).join('') + '</ul>', [['go', 'Get to work']], function () { G.mode = 'roam'; document.body.dataset.mode = 'roam'; });
    })();
  }
  /* the last day the bunkers could still have been finished in time, worked out as it goes by */
  function soonest(s) { if (s.bk >= 5) return s.built; var d = s.day, live = s.idiq && s.day >= s.idiq, air = s.done.airfield ? R.deliverAir : R.deliver; if (s.bk < 2) d += R.funds; else if (s.bk < 4) d = Math.max(d, s.ready); if (s.bk < 3 && live) return d + Math.max(0, air - 1) + R.build; if (s.bk < 3) d += s.done.survey ? R.offersKnown : R.offers; return d + air + R.build; }
  function track() { var s = G.s; if (!s.last && soonest(s) > 12) s.last = s.day - 1; }

  /* ---------- after the attack: the trip home, then the ending ---------- */
  function headHome() {
    var s = G.s, safe = s.bk >= 5 && s.built <= 12, f = s.m.file, h = s.m.home, n = S.trusts(s), owed = !s.done.invoice, ac = s.ucc === 'leave' && !s.done.ucc2, beats = []; hud();
    beats.push([function () { return S.handoff(f >= 8 ? 2 : f > 4 ? 1 : 0); }, 'Handover', '<p>' + (f >= 8 ? 'Your replacement reads for an hour, asks two questions and starts working.' : f > 4 ? 'Your replacement has a lot of questions. You answer what you can before the flight.' : 'Your replacement opens the folder and it is nearly empty. Your last day goes to writing down what you remember.') + (safe && s.bk < 6 ? ' The bunkers were never signed for. Your replacement signs for them.' : '') + '</p><p><b>File: ' + f + ' of 10</b></p>']);
    beats.push([function () { return S.loose(owed ? 'invoice' : ac ? 'ucc' : ''); }, 'Loose ends', '<p>' + (owed || ac ? (owed ? 'The local contractor is still waiting on that invoice. Now he waits on your replacement. ' : '') + (ac ? 'Forty air conditioners are running and nobody has been paid for them.' : '') : 'Every vendor has been paid.') + '</p>']);
    if (s.gift === 'take') beats.push([S.arrest, 'The terminal', '<p>Two investigators are waiting at the gate. One of them has a folder with your name on it.</p>']);
    else {
      beats.push([S.terminal, 'The terminal', '<p>You hand over your boarding pass. Nobody is waiting for you.</p>']);
      beats.push([function () { return S.arriveHome(h >= 7 ? 2 : h > 3 ? 1 : 0); }, 'Home', '<p>' + (h >= 7 ? "They're at the airport. Everything at home is how you left it." : h > 3 ? "You're home. There's a stack of things that waited for you." : "You're home. It will take a while to fix what came apart.") + '</p>']);
      beats.push([S.reflect, 'The back steps', '<p>' + (safe ? 'You think about the siren, and about everybody walking back out afterward. You did a lot of things over there. That was the one that counted.' : 'You think about the siren. You were busy every single day, and you can name what you were busy with. None of it was that.') + '</p><p>' + ['You think about the local contractor. You never really got to know him.', 'You think about the local contractor. You knew him a little. It was enough.', s.done.tea ? 'You think about the local contractor, and the afternoon you spent drinking tea with nothing to discuss.' : 'You think about the local contractor. When he told you to stay put, you believed him.'][n] + '</p><p>' + (s.done.process ? 'You think about the day you made everyone write things down, and how angry they were, and how much easier it got.' : 'You think about how many times someone told you what they needed in the middle of the road.') + '</p>']);
    }
    (function run() { var b = beats.shift(); if (!b) return finish(s.gift === 'take' ? 'arrested' : !safe ? 'nobunkers' : s.m.morale >= R.goodMorale && s.m.mission >= R.goodMission ? 'good' : 'rough'); scene(b[0], function () { var out = S.stay({ Handover: 'office', 'The terminal': 'gate', Home: 'home', 'The back steps': 'yard' }[b[1]]); ask(b[1], b[2], [['go', 'Continue']], function () { out(); run(); }); }); })();
  }
  var ENDS = {
    killed: ['Killed downtown', function (s) { return 'He told you not to go.' + (S.trusts(s) ? '' : ' You never got to know him well enough to believe him.'); }],
    arrested: ['Arrested', function () { return 'It was a small box. It sat in your desk drawer for nine days.'; }, 'endArrested'],
    nobunkers: ['No bunkers', function () { return 'You made it home. Not everyone did. For twelve days the bunkers were one line on a board.'; }, 'endNobunkers'],
    rough: ['Bunkers, and a rough camp', function () { return 'Nobody was hurt. Nobody will miss the place either.'; }, 'endRough'],
    good: ['Bunkers, and a camp people liked', function () { return 'Nobody was hurt, and people will talk about that camp for years.'; }, 'endGood']
  };
  function finish(kind) { tally('end-' + kind);
    var e = ENDS[kind]; save(null); function out() { if (kind === 'arrested') G.unstay = S.stay('gate'); W.scene.updateMatrixWorld(); G.mode = 'over'; G.ending = kind; $('last').value = ''; $('doneh').textContent = e[0]; $('donep').textContent = e[1](G.s); ui.speak(e[1](G.s)); $('donem').innerHTML = $('meters').innerHTML; $('debrief').innerHTML = debrief(kind); $('done').hidden = false; $('done').scrollTop = 0; }
    if (e[2]) scene(S[e[2]], out); else out();
  }
  /* ---------- the ending card ---------- */
  var shot = null, turn = 0, wait = 0;
  function drawShare() {
    var s = G.s, me = ++turn; TP.endingCard({ ending: G.ending, level: LEVELS[level].label, day: s.day, meters: METERS.map(function (m) { return [m[1], s.m[m[0]]]; }), notes: (s.notes || []).filter(function (n) { return !n.off; }), last: $('last').value.replace(/\s+/g, ' ').trim() }).then(function (c) {
      c.toBlob(function (b) { if (me !== turn || !b) return; $('fits').hidden = !c.more; $('fits').textContent = c.more === 1 ? "One note didn't fit. Untick some to choose which ones show." : c.more + " notes didn't fit. Untick some to choose which ones show."; if (shot) URL.revokeObjectURL(shot.url); shot = { file: new File([b], 'top-priority.jpg', { type: 'image/jpeg' }), url: URL.createObjectURL(b) }; $('cardpic').src = shot.url; $('send').hidden = !(navigator.canShare && navigator.canShare({ files: [shot.file] })); $('send').disabled = $('keep').disabled = false; }, 'image/jpeg', .92);
    });
  }
  function pickNotes() {
    var N = G.s.notes || [], box = $('noteslist'); $('notesrow').hidden = !N.length; $('fits').hidden = true; box.textContent = '';
    N.forEach(function (n) { var l = document.createElement('label'), i = document.createElement('input'), t = document.createElement('span'), b = document.createElement('b'); i.type = 'checkbox'; i.checked = !n.off; i.onchange = function () { n.off = !i.checked; drawShare(); }; b.textContent = dayOf(n) + (n.w ? ': ' + n.w : ''); t.append(b, n.t); l.append(i, t); box.appendChild(l); });
  }
  function openShare() { tally('card'); $('done').hidden = true; $('share').hidden = false; $('share').scrollTop = 0; pickNotes(); $('send').disabled = $('keep').disabled = !shot; drawShare(); }
  function sendCard() { if (shot) navigator.share({ files: [shot.file], text: 'My ending in Top Priority. What would you do? https://kthq.org/top-priority' }).catch(function (e) { if (e.name !== 'AbortError') keepCard(); }); }
  function keepCard() { if (!shot) return; var a = document.createElement('a'); a.href = shot.url; a.download = 'top-priority.jpg'; document.body.appendChild(a); a.click(); a.remove(); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many || one + 's'); }
  function and(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function debrief(kind) {
    var s = G.s, q = s.st, acc = [], paid = [], walked = [], camp, D = s.done, through = s.day, safe = s.bk >= 5 && s.built <= Math.min(12, through), b;
    PRE.forEach(function (p) { if (!did(p.id)) acc.push('Before you left, you skipped "' + p.name + '." ' + p.skipped); });
    if (s.vehicle === 'car') acc.push('You took the car. Bulky purchases took two trips, ' + plural(q.car, 'extra slot') + ' in all.'); if (s.vehicle === 'van') acc.push('You took the van. People had opinions about it. It never let you down.'); if (s.vehicle === 'truck') acc.push('You took the truck. Everyone downtown knew when you were there. It cost you ' + plural(q.truck, 'slot') + '.');
    if (s.salt) acc.push('You paid twenty-five dollars a bag for salt. The camp kept moving.'); if (s.uccSlot) acc.push('You spent a slot cleaning up an order you never placed.'); if (s.gift === 'returned') acc.push('You took the box, then you took it to legal. It cost you two slots.'); if (s.gift === 'back' && s.pushed) paid.push('You said no to the box. Twice.');
    if (!D.bpa && q.paid >= 2) acc.push('You restocked water, ice and fuel ' + q.paid + ' separate times. A BPA on day 2 would have made each one a phone call.'); if (!D.idiq && q.solo) acc.push('You let ' + plural(q.solo, 'construction job') + ', each on its own contract at two slots. An IDIQ on day 3 would have made each one a single slot with extras, and put the bunkers up sooner.');
    if (q.slept) acc.push('You worked late ' + plural(q.late, 'night') + ' and overslept ' + plural(q.slept, 'time') + '.');
    if (D.process) paid.push('Your buying process made people angry. After that, every requirement arrived defined.'); if (D.bpa && q.calls) paid.push('Your BPAs turned ' + plural(q.calls, 'resupply run') + ' into phone calls.'); if (q.orders) paid.push('You placed ' + plural(q.orders, 'construction order') + ' against your IDIQ, and every one came with extras.' + (s.onIdiq ? ' The bunkers skipped the wait for offers.' : '')); if (q.foo) paid.push('Your field ordering officers gave you ' + plural(q.foo, 'extra slot') + '.');
    if (q.up) paid.push('The camp lifted morale on its own ' + plural(q.up, 'morning') + '. People liked living there.'); if (q.mup) paid.push('The camp lifted the mission on its own ' + plural(q.mup, 'morning') + '.'); if (S.trusts(s) === 2) paid.push('The local contractor trusted you, and you knew he meant it when he warned you.');
    if (q.vague) walked.push('Requirements arrived half-defined. It cost you ' + plural(q.vague, 'slot') + '.'); if (s.powerLost) walked.push('The power failed on day 3.'); if (q.latrine) walked.push('The latrines went ' + plural(q.latrine, 'day') + ' without service.'); if (through > 3 && !D.waterrun) walked.push('You never got water and ice to the dining tent.'); if (q.missed) walked.push('You missed ' + plural(q.missed, 'resupply run') + '.'); if (q.water) walked.push('The camp was short of water for ' + plural(q.water, 'day') + '.'); if (q.jets) walked.push('Twelve jets sat on the ramp for ' + plural(q.jets, 'day') + '.'); if (s.dryJets) walked.push('The jets flew for two days and stopped. There was no fuel contract.');
    if (through > 8 && !s.salt) walked.push('The camp was frozen in place for a day.'); if (s.ucc === 'leave' && !D.ucc2) walked.push('A vendor delivered forty air conditioners and was never paid.'); if (!D.invoice && through >= 4) walked.push('The local contractor waited on that invoice the whole time you were there.'); if (s.m.file <= 4 && through >= 12) walked.push('Your replacement started with an empty folder.'); if (q.lost >= 2) walked.push('Paperwork piled up behind you ' + q.lost + ' times.'); if (q.down) walked.push("The camp wore people down on " + plural(q.down, 'morning') + ". There wasn't enough to make it livable."); if (q.mdown) walked.push("The camp couldn't support the mission on " + plural(q.mdown, 'morning') + '.'); if (s.m.home <= 3) walked.push('Nobody was handling things at home, and you rarely called.');
    camp = [['latrines', 'latrines and showers'], ['power', 'lights'], ['housing', 'housing'], ['shade', 'shade'], ['dining', 'a real dining facility'], ['clinic', 'a clinic'], ['internet', 'internet'], ['coffee', 'a coffee shop'], ['gym', 'a gym'], ['sports', 'a volleyball court'], ['gaming', 'a game tent'], ['barber', 'a barber shop'], ['laundry', 'a laundry'], ['pizza', 'a pizza oven'], ['armor', 'armored vehicles'], ['airfield', 'a working runway'], ['drone', 'a drone pad'], ['beddown', 'a flying unit'], ['sign', 'a name on the gate'], ['visitor', 'a stage']].filter(function (x) { return D[x[0]]; }).map(function (x) { return x[1]; }); if (safe) camp.unshift('two bunkers');
    if (safe) b = 'The bunkers were built by day ' + s.built + (s.onIdiq ? ', ordered against your IDIQ.' : '.'); else if (s.last && through >= 12) { var h = (s.hist[s.last] || []).map(function (x) { return x.charAt(0).toLowerCase() + x.slice(1); }); b = 'Day ' + s.last + ' was the last day the bunkers could still have been finished in time. ' + (h.length ? 'That day you chose: ' + and(h) + '.' : 'That day you chose nothing on the board.'); } else b = 'The bunkers were not finished.';
    function part(title, L) { return L.length ? '<h3>' + title + '</h3><ul class="lines">' + L.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : ''; }
    var mine = (s.notes || []).map(function (n) { return '<b>' + dayOf(n) + (n.w ? ': ' + n.w : '') + '</b><br>' + n.t.replace(/&/g, '&amp;').replace(/</g, '&lt;'); });
    return part('The bunkers', [b]) + part('What paid off', paid) + part('What you accepted', acc) + part('What you walked past', walked) + (camp.length ? part('What you left behind', [cap(and(camp)) + '.']) : '') + part('Your side of the story', mine);
  }
  function cap(x) { return x.charAt(0).toUpperCase() + x.slice(1); }

  /* ---------- keep the game between visits: one save, written each morning ---------- */
  var KEY = 'toppriority3d';
  function save(x) { try { if (x === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify({ v: 1, s: G.s, on: Object.keys(W.layers).filter(function (n) { return W.on[n]; }), clip: W.props.clip.visible })); } catch (e) {} }
  function saved() { try { var x = JSON.parse(localStorage.getItem(KEY)); return x && x.v === 1 && x.s && x.s.day < 12 ? x : null; } catch (e) { return null; } }
  function resume() {
    var x = saved(); if (!x) return title(); TP.wake(); ui.preload(); closeAll(); stopCompare(); setLevel(x.s.level); reset(x.s.picks); var s = G.s = x.s; Object.keys(W.layers).forEach(function (n) { W.set(n, x.on.indexOf(n) >= 0); }); W.props.clip.visible = x.clip; W.props.flags.visible = s.bk > 0 && s.bk < 5; if (s.done.network) W.setCable(S.cable); if (s.done.power) TP.sound('hum', true);
    if (s.day >= 2 && !W.on.dining && !W.on.pizza) lot(); if (s.vehicle) W.park(s.vehicle, -4.4, -.5, TP.facing([0, 0], [-1, 0])); settle([-2.4, -5.9]); W.setTime([.22, .42, .6][Math.min(2, s.used)]); hud(); document.body.dataset.mode = 'roam'; note('Day ' + s.day + ', where you left off.');
  }

  /* straight to a later day, with the usual jobs behind you */
  function skipTo(day) {
    TP.wake(); closeAll(); stopCompare(); reset(); var s = G.s, jobs = ['finance', 'network', 'latrines', 'power']; if (day > 2) jobs.push('waterrun'); if (day > 3) jobs.push('bpa', 'foo'); if (day > 4) jobs.push('housing', 'armor', 'resupply4'); if (day > 5) jobs.push('waterpoint', 'beddown', 'beddown', 'beddown', 'shade', 'coffee'); if (day > 6) jobs.push('internet', 'resupply6', 'invoice'); if (day > 7) jobs.push('drone', 'fuel', 'clinic'); if (day > 8) jobs.push('dining', 'resupply8', 'tea'); if (day > 10) jobs.push('sign', 'resupply10'); if (day > 11) jobs.push('visitor', 'files', 'handover');
    jobs.forEach(function (id) { s.done[id] = true; if (BY[id].run) BY[id].run(s); }); s.netUp = 1; s.day = day - 1; s.paper = 2; W.set('power', true); W.set('latrines', true); W.setCable(TP.scenes.cable);
    if (day === 2) s.late = true; else { s.vehicle = 'van'; s.done.lease = true; s.bk = day > 4 ? 5 : day > 3 ? 3 : 2; s.ready = day; if (day > 4) { s.deliver = 5; s.built = 8; W.set('tents', false); W.set('housing', true); W.set('armor', true); } if (day > 5) { s.flew = 5; ['jets', 'aircrew', 'shade', 'coffee'].forEach(function (n) { W.set(n, true); }); s.fun = ['coffee'].concat(s.fun.filter(function (n) { return n !== 'coffee'; })).slice(0, 4); s.fun10 = s.fun10.filter(function (n) { return n !== 'coffee'; }); } if (day > 6) { s.flew = 6; W.set('internet', true); } if (day > 7) { s.ucc = 'fix'; W.set('oldclinic', false); ['drone', 'fuel', 'clinic', 'acunits'].forEach(function (n) { W.set(n, true); }); } if (day > 8) { s.salt = true; s.bk = 6; W.set('bunkers', true); W.set('dining', true); } if (day > 10) W.set('sign', true); if (day > 11) W.set('stage', true); if (day > 3) s.foo = 4; if (day < 9) lot(); W.park('van', -4.4, -.5, TP.facing([0, 0], [-1, 0])); W.props.flags.visible = day < 9; }
    nextDay();
  }
  /* the two weeks before: pick three, watch them happen, fly out */
  function start() {
    tally('start-' + level);
    TP.wake(); ui.preload(); closeAll(); stopCompare(); reset([]); scene(S.kitchen, function () {
      var on = []; G.mode = 'pick'; document.body.dataset.mode = 'pick'; W.set('home', true); W.ridges.visible = false; W.setTime(.34);
      function draw() { var y = $('pick').scrollTop; $('pick').innerHTML = '<h2>Pick three</h2><p>You have two weeks. There are five things to do and time for three.</p>' + PRE.map(function (p) { var x = on.indexOf(p.id) >= 0; return '<button class="opt" data-pre="' + p.id + '" aria-pressed="' + x + '"' + (!x && on.length === 3 ? ' disabled' : '') + '><b>' + p.name + '</b><span>' + p.text + '</span>' + p.gets.map(function (g) { return '<span class="get">' + g + '</span>'; }).join('') + '</button>'; }).join('') + '<button class="btn" id="fly"' + (on.length < 3 ? ' disabled' : '') + '>' + (on.length < 3 ? on.length + ' of 3 picked' : 'Do these three') + '</button>'; $('pick').hidden = false; $('pick').scrollTop = y; }
      G.pre = function (id) { var i = on.indexOf(id); if (i >= 0) on.splice(i, 1); else if (on.length < 3) on.push(id); draw(); }; G.fly = function () { if (on.length < 3) return; G.pre = G.fly = null; $('pick').hidden = true; leave(PRE.filter(function (p) { return on.indexOf(p.id) >= 0; })); }; draw(); $('pick').scrollTop = 0;
    });
  }
  function leave(P) {
    W.set('home', false); W.ridges.visible = true; reset(P.map(function (p) { return p.id; })); var steps = P.map(function (p) { return [p.scene, p.name]; }).concat([['flight']]);
    (function run() { var n = steps.shift(); if (n) { G.memo = null; if (n[1]) mark(n[1], '', 0); return scene(S[n[0]], run); } ask('Wheels up', '<ul class="lines">' + PRE.map(function (p) { return '<li class="' + (did(p.id) ? 'pos' : '') + '">' + (did(p.id) ? '&#10003; ' : '&#9675; ') + p.name + '</li>'; }).join('') + '</ul><p>The two you didn\'t do are still undone.</p>', [['go', 'Land']], land); })();
  }
  function land() {
    S.hideProps(); var then = function () { settle([-.6, 3.6]); W.setTime(.22); hud(); save(); note('Drag to walk. Or open the board and pick a job.'); };
    scene(S.arrive, function () { if (did('call')) scene(function () { return S.brief(true); }, then); else then(); });
  }
  function reset(picks) {
    if (G.unstay) { G.unstay(); G.unstay = null; } G.s = fresh(picks); Object.keys(W.layers).forEach(function (n) { W.set(n, n === 'tents' || n === 'field' || n === 'fieldold' || n === 'wpoint' || n === 'oldclinic'); }); ['car', 'van', 'truck'].forEach(function (n) { W.park(n); }); W.blocks.finance = [2.2, 1.45, 7.2, 2.5]; W.props.finance.visible = true; W.props.clip.visible = W.props.flags.visible = false; W.setCable([]); TP.sound('hum', false); W.forceRows = false; W.ridges.visible = true; S.marks(); W.refresh(); hud(); G.near = null; G.zoomTo = 0; $('over').textContent = 'Map'; c.mae.root.visible = c.khalid.root.visible = false;
  }
  function title() {
    closeAll(); stopCompare(); setLevel(level); reset(); G.mode = 'title'; document.body.dataset.mode = 'title'; W.set('power', true); W.setTime(.83); c.coon.at(-.1, -10.6, .1).feel('pleased'); TP.setCam([1.5, -17.6, 1.35], [-.2, -9.6, 1.95], 30); var x = saved(); $('cont').hidden = !x; if (x) $('cont').textContent = 'Continue day ' + x.s.day; $('play').className = x ? 'btn2' : 'btn'; levels(); $('title').hidden = false;
  }
  /* anonymous play counts: starts, days reached and endings. No names, no answers. */
  function tally(what) { try { window.goatcounter.count({ path: 'top-priority/' + what, title: 'Top Priority: ' + what, event: true }); } catch (e) {} }
  function levels() { document.querySelectorAll('[data-level]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.level === level); }); $('blurb').textContent = LEVELS[level].blurb; }

  /* ---------- award scene, beside the rendered clip ---------- */
  var CMP = G.cmp = { on: false, f: 1, how: 'both', lit: true, look: [0, 0] };
  function stopCompare() { CMP.on = false; TP.cam.nudge = [0, 0]; TP.haze(.004); TP.show('camp'); }
  function setHow(h) { CMP.how = h; document.body.dataset.how = h; size(); }
  function tickCompare(dt) {
    CMP.f += dt * 24; if (CMP.f > 72 + 26) replay(); var f = Math.min(72, CMP.f); TP.office.frame(f); TP.office.camAt(f); TP.cam.nudge = CMP.look;
    var want = CMP.lit ? 1 : 0; if (Math.abs(TP.office.mix - want) > .002) TP.office.light(TP.damp(TP.office.mix, want, 6, dt));
  }

  /* ---------- walking ---------- */
  G.dir = [0, 0]; var cy = 0, cx = 0, zoom = 0; G.zoomTo = 0;
  function camSnap() { cx = c.coon.xy[0]; cy = c.coon.xy[1]; }
  function roamCam(dt) {
    var p = c.coon.xy; cx = TP.damp(cx, p[0], 6, dt); cy = TP.damp(cy, p[1], 6, dt); zoom = TP.damp(zoom, G.zoomTo, 5, dt); var z = TP.smooth(zoom), l = TP.lerp;
    TP.setCam([l(cx, 0, z), l(cy - 7.4, -27, z), l(8.2, 33, z)], [l(cx, 0, z), l(cy + 1.3, 11, z), l(.7, 0, z)], 30);
  }
  /* the gate sign gets out of the way while you walk behind it */
  function clearSign() { if (W.on.sign) W.layers.sign.group.visible = !(G.mode === 'roam' && zoom < .5 && cy - 7.4 < -9 && cy > -9.2); }
  var beat = 0, wander = [[[-10, 12.9], [-1.2, 13.2], [-.6, 24], [-1.2, 13.2]], [[1.4, 13], [1.2, 5.6], [9, 6.2], [1.2, 5.6]]];
  function tickRoam(dt) {
    var a = c.coon, d = G.dir, m = Math.hypot(d[0], d[1]);
    if (m > .1) { G.path = null; G.go = null; G.want = null; var v = 4.2 * Math.min(1, m), nx = a.root.position.x + d[0] / m * v * dt, ny = a.root.position.y + d[1] / m * v * dt; a.yawTo = Math.atan2(d[0], -d[1]); if (!W.free(a.xy[0], a.xy[1])) { a.root.position.x = nx; a.root.position.y = ny; } else { if (W.free(nx, a.xy[1])) a.root.position.x = nx; if (W.free(a.xy[0], ny)) a.root.position.y = ny; } a.speed = v; }
    else if (G.path) { if (G.path.update(dt)) { G.path = null; if (G.go) { var id = G.go; G.go = null; doJob(id); return; } } }
    else a.speed = 0;
    [c.air1, c.air2].forEach(function (o, i) { if (!o.route) { o.leg = ((o.leg || 0) + 1) % 4; o.route = K.walk(o, [wander[i][o.leg]], 1.5); } if (o.route.update(dt)) o.route = null; });
    c.rick.turnTo(c.coon); if (c.coon.xy[1] < 3) c.penny.turnTo(c.coon);
    var best = null, bd = 1.7; JOBS.forEach(function (j) { var q = view(j.id), e = Math.hypot(q.at[0] - a.xy[0], q.at[1] - a.xy[1]); if (!q.gone && !q.idle && (j.id === G.want ? e < 1.7 : e < bd)) { bd = j.id === G.want ? -1 : e; best = j.id; } }); if ($('board').hidden && !G.path) near(best); else if (G.path) near(null);
    roamCam(dt); marks();
  }
  function goTo(p, job) { var pts = W.path(c.coon.xy, p); G.go = job || null; if (!pts.length) { if (job) { G.go = null; doJob(job); } return; } G.path = K.walk(c.coon, pts, 5); }
  var pins = {}; function hideMarks() { $('marks').hidden = true; }
  function marks() {
    var box = $('marks'), w = $('stage').clientWidth, h = $('stage').clientHeight; box.hidden = !$('board').hidden; var put = [];
    /* with a full board, label only the nearest jobs: six in all, three of them out of view. The board lists them all */
    var out = 0, cx_ = c.coon.xy, open_ = JOBS.map(function (j) { var q = view(j.id); if (q.gone || q.idle) return null; var p = new V3(j.pin[0], j.pin[1], j.pin[2]).project(TP.camera); return { j: j, off: p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1, d: j.id === 'bunkers' ? 0 : Math.hypot(j.pin[0] - cx_[0], j.pin[1] - cx_[1]) }; }).filter(Boolean).sort(function (a, b) { return a.d - b.d; });
    var keep = open_.filter(function (o) { return !o.off || ++out <= 3; }).slice(0, G.zoomTo ? 99 : 6).map(function (o) { return o.j; });
    JOBS.forEach(function (j) {
      var e = pins[j.id], v = view(j.id); if (!e) { e = pins[j.id] = document.createElement('button'); e.innerHTML = '<span></span>'; e.dataset.pin = j.id; box.appendChild(e); }
      var name = j.name; if (e.firstChild.textContent !== name) e.firstChild.textContent = name; e.hidden = keep.indexOf(j) < 0; e.className = v.why ? 'shut' : ''; if (e.hidden) return;
      var p = new V3(j.pin[0], j.pin[1], j.pin[2]).project(TP.camera), x = (p.x + 1) / 2 * w, y = (1 - p.y) / 2 * h; if (p.z > 1) { x = w - x; y = h + 50; } var hw = e.offsetWidth / 2 + 8, X = TP.clamp(x, hw, w - hw), Y = TP.clamp(y, 158, h - ($('near').hidden ? 100 : $('near').offsetHeight + 92)); var hh = e.offsetHeight + 5; if (G.zoomTo && put.some(function (q) { return Math.abs(q[0] - X) < q[2] + hw - 8 && Math.abs(q[1] - Y) < hh; })) { e.hidden = true; return; } for (var pass = 0; pass < 9; pass++) put.forEach(function (q) { if (Math.abs(q[0] - X) < q[2] + hw - 12 && Math.abs(q[1] - Y) < hh) Y = Y > h * .55 ? q[1] - hh : q[1] + hh; }); put.push([X, Y, hw]); e.classList.toggle('off', Math.abs(X - x) > 3 || Math.abs(Y - y) > 3); e.style.transform = 'translate(' + X + 'px,' + Y + 'px) translate(-50%,-100%)';
    });
  }

  /* ---------- touch, mouse, keys ---------- */
  var ptr = null, keys = {};
  function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 1; ['mute', 'mute2'].forEach(function (i) { $(i).textContent = m ? 'Sound off' : 'Sound on'; }); try { localStorage.setItem('tp-muted', m ? '1' : ''); } catch (e) {} }
  function bind() {
    try { setMuted(localStorage.getItem('tp-muted') === '1'); } catch (e) { setMuted(false); }
    document.addEventListener('visibilitychange', function () { if (ac) document.hidden || G.paused ? ac.suspend() : ac.resume(); });
    var st = $('stage'), knob = $('stick');
    st.addEventListener('pointerdown', function (e) { TP.wake(); if (e.target.closest('button,.panel,a')) return; ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, look: CMP.look.slice() }; try { st.setPointerCapture(e.pointerId); } catch (x) {} });
    st.addEventListener('pointermove', function (e) { if (!ptr || e.pointerId !== ptr.id) return; var dx = e.clientX - ptr.x, dy = e.clientY - ptr.y, d = Math.hypot(dx, dy); if (d > 10) ptr.moved = true; if (!ptr.moved) return;
      if (G.mode === 'compare') { CMP.look = [TP.clamp(ptr.look[0] - dx * .005, -.42, .42), TP.clamp(ptr.look[1] + dy * .004, -.3, .22)]; return; }
      if (G.mode !== 'roam') return; var k = Math.min(1, d / 46); G.dir = [dx / d * k, -dy / d * k]; var r = st.getBoundingClientRect(); knob.hidden = false; knob.style.left = ptr.x - r.left + 'px'; knob.style.top = ptr.y - r.top + 'px'; knob.firstElementChild.style.transform = 'translate(' + dx / d * k * 34 + 'px,' + dy / d * k * 34 + 'px)'; });
    function up(e) { if (!ptr || e.pointerId !== ptr.id) return; var was = ptr; ptr = null; knob.hidden = true; G.dir = [0, 0]; if (e.type === 'pointercancel') return;
      if (G.mode === 'scene') tapped = true; else if (G.mode === 'roam' && !was.moved && $('board').hidden) { var r = $('c').getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), TP.camera); var o = ray.ray.origin, d = ray.ray.direction; if (d.z < -.02) { var t = -o.z / d.z, x = o.x + d.x * t, y = o.y + d.y * t; if (Math.abs(x) < 15.5 && y > -9 && y < 33) { goTo([x, y]); W.puff(x, y, .5, 5); } } } }
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    document.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; TP.wake(); TP.sound('ui'); var d = b.dataset;
      if (d.pin) G.want = d.pin; if (d.go) { var v = view(d.go); closeAll(); goTo(v.at, d.go); } else if (d.do) doJob(d.do); else if (d.pin) goTo(view(d.pin).at); else if (d.pick) { if (G.choose) G.choose(d.pick); } else if (d.skipto) skipTo(+d.skipto); else if (d.pre) { if (G.pre) G.pre(d.pre); } else if (d.level) { setLevel(d.level); levels(); } else if (d.howSet) setHow(d.howSet);
      else ({ play: start, again: start, cont: resume, fly: function () { if (G.fly) G.fly(); }, boardbtn: function () { $('board').hidden ? openBoard() : closeAll(); }, shut: closeAll, next: nextDay, late: function () { var s = G.s; if (s.noLate) return; s.late = true; s.slots++; hud(); openBoard(); }, finish: endDay, skip: function () { TP.skipScene(); }, home: title, home2: title, home3: title,
        lit: function () { CMP.lit = !CMP.lit; b.textContent = CMP.lit ? 'Turn the lights out' : 'Turn the lights on'; b.setAttribute('aria-pressed', !CMP.lit); }, over: function () { G.zoomTo = G.zoomTo ? 0 : 1; b.textContent = G.zoomTo ? 'Walk' : 'Map'; },
        mute: function () { setMuted(!muted); }, mute2: function () { setMuted(!muted); }, why: function () { openMemo(G.memo); }, daynote: openDay, memosave: function () { closeMemo(true); }, memono: function () { closeMemo(false); }, card2: openShare, send: sendCard, keep: keepCard, unshare: function () { $('share').hidden = true; $('done').hidden = false; } }[b.id] || function () {})();
    });
    var map = { ArrowUp: [0, 1], w: [0, 1], ArrowDown: [0, -1], s: [0, -1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
    function push() { var x = 0, y = 0; for (var k in keys) if (keys[k]) { x += map[k][0]; y += map[k][1]; } var m = Math.hypot(x, y) || 1; G.dir = [x / m, y / m]; }
    $('last').addEventListener('input', function () { clearTimeout(wait); wait = setTimeout(drawShare, 350); });
    addEventListener('keydown', function (e) { if (writing) { if (e.key === 'Enter') { e.preventDefault(); closeMemo(true); } else if (e.key === 'Escape') closeMemo(false); return; } if (e.target.closest('textarea,input')) return; if ((e.key === 'm' || e.key === 'M') && G.memo && G.mode === 'scene') { e.preventDefault(); openMemo(G.memo); return; } var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (map[k] && G.mode === 'roam' && $('board').hidden) { keys[k] = 1; push(); e.preventDefault(); } if (G.mode === 'scene' && k === ' ' && !e.target.closest('button')) { tapped = true; e.preventDefault(); } if (k === 'Escape' && !$('board').hidden) closeAll(); });
    addEventListener('keyup', function (e) { var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (map[k] && keys[k]) { delete keys[k]; push(); } }); addEventListener('blur', function () { keys = {}; G.dir = [0, 0]; });
    addEventListener('resize', size); new ResizeObserver(size).observe($('live'));
  }

  /* ---------- frame ---------- */
  var ratio = Math.min(window.devicePixelRatio || 1, 2), slow = 0, last = 0;
  function size() { var b = $('live'), w = b.clientWidth, h = b.clientHeight; if (!w || !h || !TP.renderer) return; TP.renderer.setPixelRatio(ratio); TP.renderer.setSize(w, h, false); TP.camera.aspect = w / h; }
  var foot = 0;
  TP.step = function (dt) {
    if (G.mode === 'load') return; ui.tickVoice(dt); if (G.mode === 'scene') TP.stepScene(dt); else if (G.mode === 'roam') tickRoam(dt); else if (G.mode === 'compare') tickCompare(dt); else if (G.mode === 'title' && !TP.calm) TP.cam.p[0] = 1.5 + Math.sin(beat * .25) * .7;
    clearSign(); W.fadeSails(G.mode === 'roam' && G.zoomTo === 0 ? c.coon.xy : null, dt); beat += dt; TP.tickActors(dt); W.tickDust(dt); if (c.coon.speed > 0 && TP.view === 'camp' && c.coon.root.visible) { foot += c.coon.speed * dt; if (foot > .8) { foot = 0; TP.sound('step'); W.puff(c.coon.xy[0], c.coon.xy[1], .22, 1); } } TP.applyCam(dt);
  };
  TP.draw = function () {
    var r = TP.renderer; if (CMP.on && CMP.how === 'clip') return;
    if (TP.view === 'office') { r.toneMappingExposure = Math.pow(2, .3); r.render(TP.office.scene, TP.camera); } else { var t = TP.cam.t, p = TP.cam.p, d = Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]); W.aim(d > 20 ? 0 : t[0], d > 20 ? 11 : t[1] + (G.mode === 'roam' ? 1.5 : 0), d > 20 ? 34 : d > 11 ? 20 : 13); W.sky.position.set(p[0], p[1], 0); r.toneMappingExposure = W.exposure; r.render(W.scene, TP.camera); }
    placeBubble();
  };
  function loopFrame(now) {
    requestAnimationFrame(loopFrame); if (window.TP_TEST || document.hidden || G.paused) { last = now; return; } var raw = (now - last) / 1000; last = now; TP.step(Math.min(.05, raw)); TP.draw();
    /* on a slow phone, draw fewer pixels before dropping frames */
    if (raw < .3) { slow = TP.lerp(slow, raw > 1 / 38 ? 1 : 0, .02); if (slow > .75 && ratio > 1) { ratio = Math.max(1, ratio - .35); slow = 0; size(); } }
  }
  (async function () {
    try {
      TP.makeRenderer($('c')); await TP.load(function (k) { $('fill').style.width = k * 100 + '%'; }); W.build(); TP.office.build();
      [['coon', 'raccoon'], ['rick', 'rick'], ['kurt', 'kurt'], ['penny', 'penny'], ['brandi', 'brandi'], ['mae', 'mae'], ['khalid', 'khalid'], ['moe', 'moe'], ['shop1', 'shop1'], ['shop2', 'shop2'], ['shop3', 'shop3'], ['pilot', 'pilot'], ['band1', 'band1'], ['band2', 'band2'], ['band3', 'band3'], ['relief', 'relief'], ['kin1', 'raccoon'], ['kin2', 'raccoon'], ['inv1', 'inv1'], ['inv2', 'inv2'], ['air1', 'air1'], ['air2', 'air2'], ['law', 'shop3'], ['sq', 'squirrel']].forEach(function (p) { c[p[0]] = W.add(new TP.Actor(p[1])); });
      /* the family: the same raccoon in other clothes, one of them small */
      [[c.kin1, .93, '#d98f6a'], [c.kin2, .62, '#e0b75a']].forEach(function (q) { q[0].root.scale.multiplyScalar(q[1]); q[0].height *= q[1]; var m = null; q[0].root.traverse(function (o) { if (!o.isMesh) return; for (var u = o; u; u = u.parent) if (u === q[0].head) return; m = m || Object.assign(o.material.clone(), { color: new THREE.Color(q[2]) }); m.map = null; o.material = m; }); });
      /* legal: a navy jacket and a red tie over the same shirt */
      c.law.body.add(new TP.Parts().box([.2, .42, .74], [-.25, 0, 1.18], '#26385c').box([.2, .42, .74], [.25, 0, 1.18], '#26385c').box([.7, .05, .74], [0, .19, 1.18], '#26385c').box([.09, .03, .46], [0, -.205, 1.24], '#b3322c').box([.12, .04, .08], [0, -.21, 1.49], '#9c2a25').mesh()); c.law.arms.forEach(function (a) { a.add(new TP.Parts().box([.27, .31, .66], [0, 0, -.245], '#26385c').mesh()); });
      bind(); title(); size(); $('load').hidden = true; G.ready = true; requestAnimationFrame(loopFrame);
    } catch (e) { console.error(e); $('loadmsg').textContent = 'This phone or browser couldn\'t start the 3D view. It needs WebGL 2 (iPhone on iOS 16.4 or newer, or a current Chrome).'; }
  })();
})();
