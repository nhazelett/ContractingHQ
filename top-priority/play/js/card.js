/* The ending card: one picture with the ending, the numbers and whatever the player wrote down. Drawn here, on their device. Nothing is sent anywhere. */
(function () {
  var W = 1080, H = 1350, PAD = 64, INK = '#f1f4f8', SOFT = '#b9c4d3', SAND = '#e6c887', D = '"Barlow Condensed","Arial Narrow",Arial,sans-serif', B = '"IBM Plex Sans","Segoe UI",Roboto,Arial,sans-serif', art = null;
  /* no ending gives the story away to someone who hasn't played */
  var NAME = { killed: 'Killed downtown', arrested: 'Arrested at the gate', nobunkers: 'Not everyone made it home', rough: 'Everyone made it home', good: "They'll talk about that camp for years" };
  function load() { return art || (art = new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { art = null; ok(null); }; i.src = 'assets/card.jpg'; })); }
  function wrap(x, text, w) { var out = [], line = ''; text.split(/\s+/).forEach(function (t) { while (x.measureText(t).width > w) { var n = t.length; while (n > 1 && x.measureText(t.slice(0, n)).width > w) n--; if (line) { out.push(line); line = ''; } out.push(t.slice(0, n)); t = t.slice(n); } var a = line ? line + ' ' + t : t; if (x.measureText(a).width > w) { out.push(line); line = t; } else line = a; }); if (line) out.push(line); return out; }
  /* the notes as lines of text at one size, to see how much room they take */
  function lay(x, notes, size) {
    var h = 0, L = []; notes.forEach(function (n) { x.font = '600 ' + size + 'px ' + B; var t = wrap(x, '\u201c' + n.text + '\u201d', W - PAD * 2); if (n.head) { L.push({ y: h + size * .8, head: n.head, s: size * .86 }); h += size * 1.12; } t.forEach(function (s) { L.push({ y: h + size, text: s, s: size }); h += size * 1.26; }); h += size * .62; }); return { h: h, L: L };
  }
  function fit(x, text, font, max, w) { var s = max; do { x.font = font.replace('$', s); s -= 2; } while (x.measureText(text).width > w && s > 30); return s + 2; }
  /* d: { ending, level, day, meters: [[name, 0-10]], notes: [{ d, w, t }], last } */
  TP.endingCard = async function (d) {
    var img = await load(); try { await Promise.all([document.fonts.load('700 90px "Barlow Condensed"'), document.fonts.load('600 40px "IBM Plex Sans"')]); } catch (e) {}
    var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H; x.fillStyle = '#10161f'; x.fillRect(0, 0, W, H);
    var notes = d.notes.map(function (n) { return { head: (n.d ? 'Day ' + n.d : 'Before the flight') + (n.c || n.w ? ': ' + (n.c || n.w) : ''), text: n.t }; }); if (d.last) notes.push({ head: notes.length ? 'For the record' : '', text: d.last });
    var FOOT = 122, MID = 330, room = H - FOOT - MID - 330, size = 42, all = notes.length, b = lay(x, notes, size); while (b.h > room && size > 28) b = lay(x, notes, size -= 1); while (b.h > room - (notes.length < all ? 40 : 0) && notes.length > 1) { notes.splice(notes.length - (d.last ? 2 : 1), 1); b = lay(x, notes, size); } /* the last word always stays */
    var more = all - notes.length, nh = (c.more = more, notes.length) ? 64 + b.h + (more ? 40 : 0) : 0, top = H - FOOT - MID - nh;
    if (img) { var k = Math.max(W / img.width, (top + 60) / img.height), iw = img.width * k, ih = img.height * k; x.drawImage(img, (W - iw) / 2, Math.min(0, (top + 60 - ih) * .62), iw, ih); }
    var g = x.createLinearGradient(0, top - 190, 0, top + 60); g.addColorStop(0, '#10161f00'); g.addColorStop(1, '#10161f'); x.fillStyle = g; x.fillRect(0, top - 190, W, 251); x.fillStyle = '#10161f'; x.fillRect(0, top + 60, W, H);
    g = x.createLinearGradient(0, 0, 0, 170); g.addColorStop(0, '#10161fd0'); g.addColorStop(1, '#10161f00'); x.fillStyle = g; x.fillRect(0, 0, W, 170);
    x.fillStyle = INK; x.textBaseline = 'alphabetic'; x.font = '700 76px ' + D; x.fillText('TOP PRIORITY', PAD, 96); x.font = '700 44px ' + D; x.textAlign = 'right'; x.fillStyle = SAND; x.fillText('KTHQ', W - PAD, 92); x.textAlign = 'left';
    var y = top + 66, name = NAME[d.ending]; x.fillStyle = INK; fit(x, name, '700 $px ' + D, 118, W - PAD * 2); x.fillText(name, PAD, y); y += 58; x.font = '600 34px ' + B; x.fillStyle = SOFT; x.fillText(d.level + ' difficulty, ' + (d.day >= 12 ? 'all 12 days' : 'day ' + d.day + ' of 12'), PAD, y); y += 62;
    var cw = (W - PAD * 2 - 60) / 4; d.meters.forEach(function (m, i) { var a = PAD + i * (cw + 20); x.font = '600 30px ' + B; x.fillStyle = SOFT; x.fillText(m[0], a, y); x.textAlign = 'right'; x.font = '700 44px ' + D; x.fillStyle = INK; x.fillText(m[1], a + cw, y + 2); x.textAlign = 'left'; x.fillStyle = '#ffffff2e'; x.fillRect(a, y + 18, cw, 12); x.fillStyle = m[1] <= 3 ? '#ff9a87' : m[1] >= 7 ? '#7fdba6' : INK; x.fillRect(a, y + 18, cw * m[1] / 10, 12); });
    y = top + MID - 66;
    if (notes.length) { x.font = '700 46px ' + D; x.fillStyle = SAND; x.fillText('My side of the story', PAD, y + 26); y += 52; b.L.forEach(function (l) { if (l.head) { x.font = '600 ' + l.s + 'px ' + B; x.fillStyle = SOFT; x.fillText(l.head, PAD, y + l.y); } else { x.font = '600 ' + l.s + 'px ' + B; x.fillStyle = INK; x.fillText(l.text, PAD, y + l.y); } }); if (more) { x.font = '600 30px ' + B; x.fillStyle = SOFT; x.fillText('and ' + more + (more === 1 ? ' more note' : ' more notes'), PAD, y + b.h + 20); } }
    x.fillStyle = '#f2a33a'; x.fillRect(0, H - 104, W, 104); x.fillStyle = '#10161f'; x.font = '700 50px ' + D; x.fillText('What would you do?', PAD, H - 36); x.textAlign = 'right'; x.fillText('kthq.org/top-priority', W - PAD, H - 36); return c;
  };
})();
