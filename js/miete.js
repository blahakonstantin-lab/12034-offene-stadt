// Renting: boats at the hire jetties and a few cars in painted bays. Twenty coins for every ten seconds, taken off while the clock runs.
'use strict';
const MIET = { preis: 20, takt: 10, col: [.80, .20, .015] }, Miete = { state: 0, c: null, t: 0, soll: 0, next: 0, sum: 0, von: null, cars: [], teile: [], leute: [], art: 0 };
// hire cars: name, sign [x, y, heading], flags, bays [model, x, y, heading, colour], somebody who looks after them [x, y, heading, figure, looks]
const MIETORTE = [
  { name: 'Seepromenade', s: [99.9, -427.9, Math.PI / 2], f: [[90.6, -427.7], [109.2, -427.7]], b: [['cab', 93.6, -424.8, -1.5708, 5], ['sport', 99.9, -424.8, -1.5708, 9], ['mus', 106.1, -424.8, -1.5708, 14]], m: [101.4, -428.6, -2.4, 1, .62] },
  { name: 'Fischmarkt', s: [55.8, -317.4, Math.PI / 2], f: [[46.6, -317.3], [65.2, -317.3]], b: [['cla', 49.5, -314.3, -1.5708, 7], ['gt', 55.8, -314.3, -1.5708, 4], ['pick', 62.1, -314.3, -1.5708, 11]], m: [57.3, -318.2, -2.4, 0, .27] },
  { name: 'Ringplatz', s: [36.9, 17.9, Math.PI / 2], f: [[27.6, 17.8], [46.2, 17.8]], b: [['targa', 30.6, 14.7, 1.5708, 5], ['suv', 36.9, 14.7, 1.5708, 0], ['mus', 43.2, 14.7, 1.5708, 1]], m: [38.4, 18.7, .7, 2, .44] },
  { name: 'Himmelsnadel', s: [-257.9, 37.8, 0], f: [[-257.8, 28.4], [-257.8, 47.2]], b: [['cla', -254.8, 31.4, 3.1416, 12], ['sport', -254.8, 37.8, 3.1416, 4], ['cab', -254.8, 44.1, 3.1416, 13]], m: [-258.7, 39.3, 2.2, 1, .15] },
  { name: 'Kupferturm', s: [387.2, -302.6, Math.PI / 2], f: [[378, -302.7], [396.4, -302.7]], b: [['gt', 381, -305.7, 1.5708, 9], ['targa', 387.2, -305.7, 1.5708, 14], ['suv', 393.5, -305.7, 1.5708, 6]], m: [388.7, -301.8, .7, 0, .71] },
  { name: 'Nordring', s: [-39.3, 452.2, Math.PI / 2], f: [[-30.1, 452.3], [-48.5, 452.3]], b: [['pick', -33.1, 455.3, -1.5708, 5], ['cab', -39.3, 455.3, -1.5708, 7], ['gt', -45.6, 455.3, -1.5708, 3]], m: [-40.8, 451.4, 2.4, 2, .89] },
  { name: 'Flughafen', s: [36.5, -884.7, Math.PI / 2], f: [[31.4, -884.6], [41.2, -884.6]], b: [['sed', 33.5, -888.4, 0, 9], ['suv', 36.5, -888.4, 0, 3], ['cab', 39.5, -888.4, 0, 5]], m: [37.9, -885.4, .5, 1, .38], da: () => Port.state === 2 },
  { name: 'Flughafen Goldfelden', s: [1164.0, 1067.6, -Math.PI / 2], f: [[1164.0, 1063.4], [1164.0, 1071.8]], b: [['cab', 1168.6, 1065.6, -Math.PI / 2, 5], ['suv', 1168.6, 1069.8, -Math.PI / 2, 9]], m: [1164.6, 1073.6, 1.2, 1, .49], da: () => Insel.on && GF.state === 2 },
  ...[['Goldfelden', 1344.5, 1565.5, 22, -1.31, 'pick', 'cab', .52], ['Pinzdorf', -1991, 1969, 21, -.36, 'suv', 'cla', .19], ['Nordhafen', -1418.5, 5219, 19, -.45, 'suv', 'gt', .77], ['Ostbucht', 922, 4230, 21, -1.06, 'cab', 'pick', .08], ['Westbucht', -3967, 1517.5, 21, -.27, 'targa', 'suv', .66]].map(([name, x, y, r, a, m1, m2, k], i) => { // on the squares of the villages: two cars side by side, their backs to the rim
    const at = (q, u) => [x + Math.cos(q) * u, y + Math.sin(q) * u], h = q => Math.atan2(Math.cos(q), -Math.sin(q)), d = 3.3 / (r - 4.6), c = a + d / 2, s = at(c, r - .4); return { name, s: [...s, h(c)], f: [at(a - d * .72, r - .8)], b: [[m1, ...at(a, r - 4.6), h(a), 4 + i], [m2, ...at(a + d, r - 4.6), h(a + d), 13 - i]], m: [...at(a + d * 1.78, r - 2.6), h(c) + .4, i % 3, k], da: () => Insel.on && Bau.state === 2 }; })
];
// hire jetties: name, place on the map, sign [x, y, heading], when their ground is there
const MIETSTEGE = [
  { name: 'Bootsverleih am Strand', x: 86, y: -500, s: [83.2, -493.4, 0], haus: true },
  { name: 'Bootsverleih am Raketenplatz', x: 235, y: -812, s: [232.4, -804.6, Math.PI / 2], da: () => Port.state === 2 && Boote.state === 2 },
  { name: 'Bootsverleih am Flughafen', x: 40, y: -872, s: [44.6, -883.2, Math.PI / 2], da: () => Port.state === 2 && Boote.state === 2 },
  { name: 'Bootsverleih am Piratensteg', x: 350, y: -506, s: [352.9, -497.6, 0], da: () => Flott.state === 2 }
];
const mietName = c => c.model ? SPEC[c.model].name : hullOf(c).what + ' ' + hullOf(c).name, mietTempo = c => c.model ? carRun(c.model)[0] : Math.round(hullOf(c).top * 3.6);
const mietBar = c => !!(c && c.miet && Miete.c !== c); // stands or lies there to be hired
async function mieteLoad() { // after the fleet, whose cars stand in the bays
  if (Miete.state) return; Miete.state = 1;
  try {
    const [h, b] = await loadPack('a/miete.json'); await rest(20); if (R.lost) return; buildMeshes(h, b);
    Miete.state = 2; mieteSchau();
  } catch (e) { console.warn('miete', e); Miete.state = 3; }
}
const mietTeil = (m, x, y, hd, lod, rad, hgt, z) => Miete.teile.push({ m, x, y, z: z === undefined ? groundZ(x, y) : z, lod, rad, hgt, rot: carRot(hd, 0, 0) });
function mieteSchau() { // what can be set up by now: some places stand on parts of the world that arrive later
  let n = 0; for (const q of MIETORTE) if (!q.ok && (!q.da || q.da())) { q.ok = true; n++; mietOrt(q); } for (const q of MIETSTEGE) if (!q.ok && (!q.da || q.da())) { q.ok = true; n++; mietSteg(q); }
  if (!Miete.dorf && Insel.on && Bau.state === 2) { Miete.dorf = true; n++; for (const o of Bau.all) if (o.m === 'steg' && o.z < 5) { let p = null; for (let a = 2; a > -9; a -= .5) { p = bauAus(o, 2.5, -a); if (terH(p[0], p[1]) > SEA + .75) break; } const e = bauAus(o, 0, -6), q = { name: 'Bootsverleih ' + (dorfName(o.x, o.y) || 'am Meer'), x: e[0], y: e[1], s: [p[0], p[1], o.h], ok: true }; MIETSTEGE.push(q); mietSteg(q); } }
  if (Markt.state === 2 && !Miete.hafen) { Miete.hafen = true; n++; for (const x of [-366, -313]) { mietTeil('mprivat', x, -572.2, 0, [8, 40], 1.3, 2.3); for (const o of [-1, 1]) addCirc(x + o, -572.2, .16); } }
  if (n) { R.shKey = ''; if (Hub.on && Hub.tab === 'map') bigDraw(); }
}
function mietSteg(q) {
  mietTeil('mboot', q.s[0], q.s[1], q.s[2], [7, 26, 70], 1, 2.4); addCirc(q.s[0], q.s[1], .42); if (!q.haus) return;
  const x = 92.6, y = -489.6, hd = Math.PI * .93, r = carRot(hd, 0, 0), g = groundZ(x, y), at = (a, b) => at3(r, [a, b, 0], [x, y, 0]); mietTeil('mhaus', x, y, hd, [14, 60], 3.4, 3.4, g - .04); for (const o of [-1.2, -.4, .4, 1.2]) addCirc(...at(o, 0).slice(0, 2), 1.28); for (const o of [-1.55, 0, 1.55]) addCirc(...at(o, -.95).slice(0, 2), .62);
  Miete.leute.push([...at(.5, -.45).slice(0, 2), g + .17, hd + Math.PI, 0, .33]); mietTeil('mfahne', 81.4, -492.2, .4, [9, 60], 1.2, 3.8); mietTeil('mfahne', 97.6, -492.6, 2.9, [9, 60], 1.2, 3.8);
}
function mietOrt(q) { // sign, flags, bays and the cars in them
  mietTeil('mschild', q.s[0], q.s[1], q.s[2], [7, 26, 70], 1, 2.4); addCirc(q.s[0], q.s[1], .42); for (const f of q.f) { mietTeil('mfahne', f[0], f[1], q.s[2] + 1.35, [9, 60], 1.2, 3.8); addCirc(f[0], f[1], .2); }
  if (q.m) Miete.leute.push([q.m[0], q.m[1], groundZ(q.m[0], q.m[1]), q.m[2], q.m[3], q.m[4]]);
  for (const [model, x, y, h, col] of q.b) {
    if (Math.abs(x) < HALF && Math.abs(y) < HALF) for (const l of W.parkCell) for (let i = l.length - 1; i >= 0; i--) { const p = l[i]; if (Math.hypot(p.x - x, p.y - y) < 4.4) { l.splice(i, 1); R.shKey = ''; } }
    mietTeil('mbucht', x, y, h, [30], 3.3, .2); const c = { model, x, y, z: groundZ(x, y), h, home: [x, y, h], col, farbe: col, miet: true, fix: true, state: 0, spin: 0, id: 640 + Miete.cars.length }; c.rot = carRot(h, 0, 0); Miete.cars.push(c); Cars.list.push(c);
  }
}

// ---------------------------------------------------------------- the deal
const dauer = s => s < 60 ? s + ' Sekunden' : s % 60 ? clockText(s) + ' Minuten' : s === 60 ? '1 Minute' : s / 60 + ' Minuten'; // a time in words
const mietAct = c => ({ icon: 'key', t: 'Mieten', n: mietName(c) + ', ' + MIET.preis + ' Münzen pro ' + MIET.takt + ' Sekunden', f: () => mietOpen(c) }), mietKann = () => Math.floor(S.credits / MIET.preis) * MIET.takt; // how long the coins last
function mietOpen(c) {
  if (S.fading) return; const k = mietKann(), knapp = s => k < s; const wahl = m => '<button data-min="' + m + '"' + (k < MIET.takt ? ' disabled' : '') + '><b>' + m + ' Minuten</b><span>' + kronen(m * 60 / MIET.takt * MIET.preis) + ' Münzen</span></button>';
  extraOpen('miete', c.model ? 'Auto mieten' : 'Boot mieten', '<div id="mbox"><p class="mn"><b>' + mietName(c) + '</b><span>bis ' + mietTempo(c) + ' km/h</span></p><div id="mwahl">' + wahl(2) + wahl(3) + '</div><p class="mt">Alle ' + MIET.takt + ' Sekunden werden ' + MIET.preis + ' Münzen abgebucht. Gibst du früher zurück, zahlst du nur bis dahin.</p><p class="mk' + (knapp(120) ? ' low' : '') + '">' + (k < MIET.takt ? 'Du hast ' + kronen(S.credits) + ' Münzen, das reicht noch nicht. Mit Lieferungen verdienst du welche.' : knapp(180) ? 'Deine Münzen reichen für ' + dauer(k) + '.' : 'Du hast ' + muenzen(S.credits) + ' Münzen.') + '</p></div>', true);
  if (Extra.on !== 'miete') return; Miete.wahl = c; $('mwahl').addEventListener('click', e => { const b = e.target.closest('[data-min]'); if (b && !b.disabled) mietGo(+b.dataset.min); });
}
function mietGo(m) { const c = Miete.wahl; if (!c || mietKann() < MIET.takt) return; extraClose(); mietStart(c, m * 60); }
function mietZahl() { if (S.credits < MIET.preis) return false; S.credits -= MIET.preis; Miete.sum += MIET.preis; Save.set('credits', S.credits); hud(); sndTick(); const e = $('miete'); if (e) { e.classList.remove('buch'); void e.offsetWidth; e.classList.add('buch'); } return true; }
function mietStart(c, sec) {
  if (Miete.c) mietEnde('neu'); if (Probe.c) probeEnd('weg'); Object.assign(Miete, { c, t: 0, soll: sec, next: MIET.takt, sum: 0, warn: false, drin: false, von: { x: S.x, y: S.y, yaw: S.yaw } }); if (!mietZahl()) { Miete.c = null; return; }
  sndGood(); mieteUi(); if (c.boat) boatIn(c); else enter(c); bigMsg('Gemietet', mietName(c) + ', ' + dauer(sec), 2.6);
}
function mietMehr() { const m = Miete; if (!m.c) return; m.soll += 60; m.warn = false; sndUi(); mieteUi(); toast('Eine Minute länger gemietet', 2.6); }
// back to its place, clean and whole
function mietHeim(c) {
  if (c.boat) { boatRest(c); c.siren = false; return; } settle(c); if (c.dmg) mend(c); Object.assign(c, { x: c.home[0], y: c.home[1], h: c.home[2], z: groundZ(c.home[0], c.home[1]), v: 0, vl: 0, yr: 0, steer: 0, sa: 0, state: 0, boost: 0, mine: false, left: false, own: false, wreck: false, siren: false, flat: 0, gp: 0, gr: 0, dz: 0, col: c.farbe }); c.rot = carRot(c.h, 0, 0); if (!Cars.list.includes(c)) Cars.list.push(c); R.shKey = '';
}
function mietEnde(why) { // zurueck: given back, zeit: the time is up, leer: no coins left, weg: left somewhere, neu: something else was hired, da: got out at the station
  const m = Miete, c = m.c, v = m.von; if (!c) return; const still = why === 'weg' || why === 'neu' || why === 'da'; if (S.fading && !still) return; const me = S.car === c || !!S.deck && S.deck.c === c, text2 = 'Bezahlt: ' + kronen(m.sum) + ' Münzen für ' + dauer(Math.max(1, Math.round(Math.min(m.t, m.soll)))); m.c = null; mieteUi();
  const back = () => {
    const x = c.x, y = c.y, h = c.h, land = !c.boat && !aloft(c) && isLand(x, y) && !(c.fly > 1.5); if (me) { S.car = null; S.deck = null; S.mode = 'walk'; } mietHeim(c);
    if (me) { if (land) { const q = standNear(x + Math.cos(h) * -1.6, y + Math.sin(h) * -1.6); goTo(q.x, q.y, h); } else goTo(v.x, v.y, v.yaw); S.lookY = S.lookP = 0; S.cy = undefined; } Job.route = null; hud();
  };
  if (still) { back(); if (why === 'da') { sndInfo(); toast('Zurückgegeben. ' + text2, 4.5); } else if (why === 'weg') toastLater('Die Miete ist beendet. ' + text2, 4.5); return; }
  fade(() => { back(); bigMsg(why === 'leer' ? 'Münzen aufgebraucht' : why === 'zeit' ? 'Die Mietzeit ist um' : 'Zurückgegeben', text2, 3.6); }, 380); sndInfo();
}
function mieteStep(dt) {
  const m = Miete, c = m.c; if (m.state === 2 && (m.uhr = (m.uhr || 0) - dt) < 0) { m.uhr = 1; mieteSchau(); } if (!c || S.paused) return; const da = S.car === c || !!S.deck && S.deck.c === c; if (!da && !S.fading && (R.space || S.mode === 'space' || Math.hypot(c.x - S.x, c.y - S.y) > 120 || S.car && S.car !== c || !c.boat && !Cars.list.includes(c))) { mietEnde('weg'); return; } if (da) m.drin = true; else if (m.drin && !S.fading) { m.drin = false; if (Math.hypot(c.x - c.home[0], c.y - c.home[1]) < (c.boat ? 24 : 12)) { mietEnde('da'); return; } }
  const a = Math.ceil(m.soll - m.t); m.t += dt; const b = Math.ceil(m.soll - m.t); if (m.t >= m.next && m.next < m.soll) { m.next += MIET.takt; if (!mietZahl()) { m.next = m.t + 1; if (!S.fading) mietEnde('leer'); return; } } if (m.t >= m.soll) { m.next = Math.max(m.next, m.soll); if (!S.fading) mietEnde('zeit'); return; }
  if (a !== b) { mieteUi(); if (b <= 20 && !m.warn) { m.warn = true; toast(TOUCH ? 'Noch 20 Sekunden. Tippe oben auf die Uhr, wenn du verlängern willst.' : 'Noch 20 Sekunden. Mit B kannst du verlängern.', 4.5); sndInfo(); } if (b <= 5 && b > 0) sndTick(); }
}
function mieteUi() { const m = Miete, on = !!m.c; show('miete', on); if (!on) return; const r = Math.max(0, Math.ceil(m.soll - m.t)); text('mieteT', clockText(r)); text('mieteS', kronen(m.sum) + ' Münzen'); $('miete').classList.toggle('low', r <= 20); }
function mietFenster() { // while it runs: longer or give back
  const m = Miete, c = m.c; if (!c || S.fading || Extra.on || Hub.on || S.mode === 'title') return; extraOpen('miete', 'Deine Miete', '<div id="mbox"><p class="mn"><b>' + mietName(c) + '</b><span>noch ' + dauer(Math.max(0, Math.ceil(m.soll - m.t))) + ', bisher ' + kronen(m.sum) + ' Münzen</span></p><div id="mwahl"><button data-was="mehr"><b>Verlängern</b><span>1 Minute, ' + kronen(60 / MIET.takt * MIET.preis) + ' Münzen</span></button><button data-was="ende" class="alt"><b>Zurückgeben</b><span>' + (c.boat ? 'Das Boot kommt an den Steg' : 'Das Auto kommt zurück') + '</span></button></div></div>', true); if (Extra.on !== 'miete') return;
  Miete.wahl = null; $('mwahl').addEventListener('click', e => { const b = e.target.closest('[data-was]'); if (b) mietTu(b.dataset.was); });
}
function mietTu(w) { extraClose(); if (w === 'mehr') mietMehr(); else mietEnde('zurueck'); }
function mietKey(k) { if (Miete.wahl) { if (k === 'Digit2' || k === 'Numpad2' || k === 'Enter') mietGo(2); else if (k === 'Digit3' || k === 'Numpad3') mietGo(3); } else if (k === 'KeyB' || k === 'Enter') mietTu('mehr'); else if (k === 'KeyR' || k === 'KeyZ') mietTu('ende'); }
// a boat in the harbour that belongs to somebody else
const bootWare = c => SHOP.find(q => q.sea === hullKey(c)), bootMein = c => { const q = bootWare(c); return !!q && owns(q); };
function gesperrt(c, q) {
  return { icon: 'lock', t: 'Gesperrt', n: boatName(c) + ', kaufen für ' + kronen(q.price), f: () => { sndUi(); if (!Save.get('hint3.lock', 0)) { Save.set('hint3.lock', 1); toastLater('Boote im Hafen fährst du erst, wenn du sie kaufst. Mieten kannst du am Bootssteg am Strand.', 6); } Show.at = null; Show.i = SHOP.indexOf(q); hubOpen('cars'); } };
}

// ---------------------------------------------------------------- picture, people, map
const KMIET = { kind: 0, alpha: .5 };
function mieteQueue(P, cam, shadow, cube) {
  if (Miete.state !== 2 || R.space || cam[2] > 900) return; const k = R.q.far * (shadow && R.q.small ? .3 : 1), far = (shadow ? 90 : cube ? 120 : 420) * Math.min(1, R.q.far * 1.1);
  for (const q of Miete.teile) { const d = Math.hypot(q.x - cam[0], q.y - cam[1]) - q.rad; if (d > (q.m === 'mbucht' ? Math.min(130, far) : q.weit && !shadow && !cube ? q.weit : far) || shadow && q.m === 'mbucht' || !boxIn(P, q.x, q.y, q.z + q.hgt / 2, q.rad, q.rad, q.hgt / 2 + .3)) continue; let l = 0; while (l < q.lod.length && d > q.lod[l] * k) l++; put(TP, q.rot, q.x, q.y, q.z, 1, q.col || MIET.col, 0); queue(q.m + (cube || shadow && R.q.small ? q.lod.length : l), TP, 0, 1, KMIET); }
}
function mieteMen(cam) { if (Miete.state !== 2 || R.space) return; for (const q of Miete.leute) { if (Math.hypot(q[0] - cam[0], q[1] - cam[1]) > 70) continue; Men.drivers.push({ x: q[0], y: q[1], z: q[2], rot: carRot(q[3], 0, 0), h: q[3], kind: q[4], seed: q[5], hs: 1, clip: 1, ph: (R.time * .16 + q[5]) % 1 }); } }
const mietPlan = () => Miete.state !== 2 ? [] : [...MIETORTE.filter(q => q.ok).map(q => ({ x: q.s[0], y: q.s[1], icon: 'key', name: 'Mietwagen ' + q.name, col: PLAN.miet })), ...MIETSTEGE.filter(q => q.ok).map(q => ({ x: q.x, y: q.y, icon: 'boat', name: q.name, col: PLAN.miet }))];
{ // no boat is a present any more: what used to be free costs a little, the row in the shop goes by price
  const P = { ski: 1000, tret: 200, boot: 1800, moskito: 2400, gondel: 900 }; for (const k in P) { const q = SHOP.find(o => o.k === 'b' && o.m === k); if (q) q.price = P[k]; } const L = SHOP.filter(q => q.k === 'b').sort((a, b) => a.price - b.price), at = SHOP.findIndex(q => q.k === 'b'); L.forEach((q, i) => { SHOP[at + i] = q; });
}
