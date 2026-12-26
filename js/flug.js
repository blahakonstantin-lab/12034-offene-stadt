// Flying as a passenger: ticket by class, cabin with three classes, and the flight itself from the gate to the other airport.
'use strict';
const KLASSE = [
  { id: 'eco', n: 'Economy', t: ['Fensterplatz', 'Snack und Getränk'], mahl: ['cup', 'Snack nehmen', 'Brezel und Apfelsaft'], satt: 'Brezel und Apfelsaft. Schmeckt überall besser als in der Luft, aber hier hast du die Aussicht.' },
  { id: 'biz', n: 'Business', t: ['Breiter Ledersitz mit viel Platz', 'Eintritt in die Lounge', 'Warmes Essen'], mahl: ['pizza', 'Essen bestellen', 'Warm serviert'], satt: 'Lachs mit Kräuterkartoffeln und ein Glas Traubensaft.' },
  { id: 'first', n: 'First', t: ['Eigene Suite mit Bildschirm', 'Eintritt in die Lounge', 'Menü mit drei Gängen'], mahl: ['glass', 'Menü bestellen', 'Drei Gänge'], satt: 'Erst Suppe, dann Filet, zum Schluss Schokoladentarte. So fliegt man gern.' }
];
// where one can fly to; von, nach: the two airports; g: gate; hoch: height of the journey
const FLUGZIEL = [
  { id: 'gold', name: 'Goldfelden', note: 'Dorf auf der großen Insel', nr: 'LL 204', von: 'stadt', nach: 'gold', insel: true, fern: true, g: 1, p: [90, 240, 600], hoch: 880, vmax: 158, bild: 'gold', dauer: 'etwa 4 Minuten' },
  { id: 'rund', name: 'Rundflug', note: 'Über Stadt, Strand und Meer', nr: 'LL 001', von: 'stadt', nach: 'stadt', g: 0, p: [60, 160, 400], hoch: 640, vmax: 142, bild: 'nadel', dauer: 'etwa 3 Minuten' },
  { id: 'heim', name: '12034', note: 'Flughafen am Meer', nr: 'LL 205', von: 'gold', nach: 'stadt', g: 1, p: [90, 240, 600], hoch: 820, vmax: 158, bild: 'hafen', dauer: 'etwa 4 Minuten' }
];
const FL = { state: 0, aussen: false, blick: null, k: null, c: null, drin: false, platz: null, tief: 0, hell: .42, ticket: Save.get('flug', null), leute: null, leer: false }, flugNach = id => FLUGZIEL.find(z => z.id === id);
if (FL.ticket && !flugNach(FL.ticket.z)) FL.ticket = null;

// ---------------------------------------------------------------- ways: straight lines with round corners; every point knows its place, direction and bend
function bahn(P) {
  const G = []; let L = 0, x = P[0][0], y = P[0][1]; const add = (len, o) => { if (len > .001) { G.push({ a: L, l: len, ...o }); L += len; } };
  for (let i = 1; i < P.length; i++) {
    const p = P[i - 1], a = P[i], b = P[i + 1], h = Math.atan2(-(a[0] - p[0]), a[1] - p[1]), f = fwdOf(h); if (!b || !a[2]) { add(Math.hypot(a[0] - x, a[1] - y), { x, y, h, k: 0 }); x = a[0]; y = a[1]; continue; }
    const h2 = Math.atan2(-(b[0] - a[0]), b[1] - a[1]), d = angDiff(h2, h), t = a[2] * Math.tan(Math.abs(d) / 2), ex = a[0] - f[0] * t, ey = a[1] - f[1] * t, g = fwdOf(h2); add(Math.hypot(ex - x, ey - y), { x, y, h, k: 0 }); add(a[2] * Math.abs(d), { x: ex, y: ey, h, k: Math.sign(d) / a[2] }); x = a[0] + g[0] * t; y = a[1] + g[1] * t;
  }
  return { L, G, at(s) { let q = G[0]; for (const g of G) if (s >= g.a) q = g; const u = s - q.a; if (!q.k) { const f = fwdOf(q.h); return [q.x + f[0] * u, q.y + f[1] * u, q.h, 0]; } const h = q.h + q.k * u, r = 1 / q.k; return [q.x - r * (Math.cos(q.h) - Math.cos(h)), q.y - r * (Math.sin(q.h) - Math.sin(h)), h, q.k]; } };
}
const GSTAND = { x: 1071, y: 1090, h: Math.PI };
// from the stand to the runway, through the air, and from the runway to the stand
function wegePlan(z, c) {
  const L = [], x = c.spot.x, au = z.von === 'stadt', T = z.nach === 'stadt'; let F;
  if (au) { L.push({ n: 'schub', W: bahn([[x + 28, -1095], [x, -1095, 26], [x, -1049]]), rev: true, v: 5.6, e: 0 }, { n: 'rollen', W: bahn([[x + 28, -1095], [0, -1095, 18], [0, -1330, 30], [36, -1330]]), v: 16, e: 7 }); }
  else L.push({ n: 'rollen', W: bahn([[GSTAND.x, GSTAND.y], [GSTAND.x, 1000, 24], [960, 1000, 26], [960, 940]]), v: 13, e: 7 });
  if (z.id === 'gold') F = { W: bahn([[36, -1330], [1900, -1330, 900], [1900, 3400, 1000], [-900, 3400, 1000], [-900, -2300, 900], [960, -2300, 900], [960, 1150]]), aus: 530 };
  else if (z.id === 'heim') F = { W: bahn([[960, 940], [960, -650, 900], [2500, -650, 900], [2500, 2050, 1000], [-3500, 2050, 1000], [-3500, -1330, 900], [-40, -1330]]), aus: 720, vr: 58, a: 4.6 }; // to the south first, in the north there are hills
  else F = { W: bahn([[36, -1330], [1700, -1330, 900], [1700, 1500, 900], [-3300, 1500, 1000], [-3300, -1330, 900], [-40, -1330]]), aus: 720 };
  L.push({ n: 'flug', sT: F.W.L - F.aus, ...F, z0: au ? 0 : 10, z1: T ? 0 : 10 });
  if (T) L.push({ n: 'ein', W: bahn(x > 0 ? [[-40, -1330], [0, -1330, 34], [0, -1120, 18], [x, -1120, 18], [x, -1049]] : [[-40, -1330], [0, -1330, 34], [0, -1165, 60], [x, -1105, 60], [x, -1049]]), v: 15, e: 0 }); else L.push({ n: 'ein', W: bahn([[960, 1150], [960, 1180, 26], [GSTAND.x, 1180, 24], [GSTAND.x, GSTAND.y]]), v: 13, e: 0 });
  return L;
}
const sanft = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); }; // the smaller of the two, without an edge
function flugHoehe(l, k, s) { // height above the sea along the way through the air
  const z0 = l.z0 + (l.z1 - l.z0) * sstep(l.W.L * .3, l.W.L * .7, s), u = k.s0 === undefined ? -1 : s - k.s0, d = l.sT - s, F = 300; if (u <= 0) return l.z0; if (d <= 0) return l.z1;
  return z0 + Math.max(0, sanft(sanft(.165 * (u - 130 * (1 - Math.exp(-u / 130))), k.z.hoch, 160), d < F ? .0875 * d * d / (2 * F) : .0875 * (d - F / 2), 70));
}

// ---------------------------------------------------------------- cabin: a deck of its own, seats, people
const KF = 2.62, KFX = [-Math.PI / 2, 0], DUR = [-1.15, 13.1];
DECKS.kabine = { tower: true, eigen: true, near: 1, start: [-1.15, 13.1, KF, -Math.PI / 2 - .5], f: [(x, y) => { if (y > 13.72 || y < -11.2) return undefined; const w = y > 12.44 ? (x < 0 ? 1.42 : .62) : y > 8.3 ? .40 : .20; return Math.abs(x) < w ? KF : undefined; }], s: [], b: [] };
const FKAB = { k: 'kabine', c: [.030, .044, .092], a: [.150, .070], b: [.085, .060], ca: [1, .91, .78], cb: [.80, .72, 1], hier: true, x: 0, sonne: [0, 0, 0, 1] }, KKAB = { kind: 0, room: FKAB, alpha: .09 };
function sitzOrt(s) { // '21A' -> place in the cabin
  const r = parseInt(s, 10), l = s.slice(-1), left = l < 'D' ? -1 : 1; if (r < 3) return { x: left * 1.22, y: r === 1 ? 10.90 : 8.85, kl: 2 }; if (r < 10) return { x: left * (l === 'A' || l === 'F' ? 1.435 : .715), y: 7.10 - (r - 3) * 1.18, kl: 1 };
  return { x: left * (l === 'A' || l === 'F' ? 1.495 : l === 'B' || l === 'E' ? 1.02 : .545), y: 2.35 - (r - 10) * .80, kl: 0 };
}
const sitzWahl = kl => kl === 2 ? 1 + Math.floor(Math.random() * 2) + 'A' : kl === 1 ? 3 + Math.floor(Math.random() * 4) + 'A' : [19, 21, 23][Math.floor(Math.random() * 3)] + 'A'; // on the left, where the turns open the view, with a window beside it
const lehnClip = k => Men.lehn ? Men.lehn - 4 * k : 4; // sitting back, hands in the lap
function kabLeute(mein) { // who else is on board
  const r = rng(19 + mein.charCodeAt(0) * 7), L = [], voll = R.q.small ? .26 : .58, frei = new Set([mein, parseInt(mein, 10) + 'B', parseInt(mein, 10) + 'C']); const sitz = s => { if (r() > voll || frei.has(s)) return; const q = sitzOrt(s); L.push({ x: q.x, y: q.y + .06, z: KF - .42, kind: Math.floor(r() * 3), seed: r(), hs: .95 + r() * .07, dreh: (r() - .5) * .16 }); };
  for (let i = 1; i < 3; i++) for (const l of 'AF') sitz(i + l); for (let i = 3; i < 7; i++) for (const l of 'ACDF') sitz(i + l); for (let i = 10; i < 25; i++) for (const l of 'ABCDEF') sitz(i + l); return L;
}
async function kabineLoad() {
  if (FL.state) return; FL.state = 1;
  try { const [h, b] = await loadPack('a/kabine.json'); await rest(30); if (R.lost) return; if (!R.prog.room) await roomLoad(); if (R.lost) return; buildMeshes(h, b); Object.assign(FKAB, { ls: h.info.kabine.ls, mf: h.info.kabine.mf }); FL.state = 2; tafelLoad(); } catch (e) { console.warn('kabine', e); FL.state = 3; }
}
function kabTeile(cube) { // the cabin in two pieces, each as fine as the place of the player asks for
  const c = FL.c, m = c.rot, z = c.z + c.fly, s = R.sun, y = S.deck.y; FKAB.sonne = [m[0] * s[0] + m[3] * s[1] + m[6] * s[2], m[1] * s[0] + m[4] * s[1] + m[7] * s[2], m[2] * s[0] + m[5] * s[1] + m[8] * s[2], 1]; put(TP, m, c.x, c.y, z, 1, FKAB.c, 0); queue('kabinea' + (cube ? 2 : y > (R.q.small ? 3.4 : 5) ? 1 : 0), TP, 0, 1, KKAB); queue('kabineb' + (cube ? 2 : y < (R.q.small ? 2.9 : 1) ? 1 : 0), TP, 0, 1, KKAB); if (!cube && FL.k && FL.k.ph !== 'board' && FL.k.ph !== 'an') queue('ktuer', TP, 0, 1, KFTOR);
}
function kabineQueue(P, cam, shadow, cube) { // what belongs to the world outside: the wings
  if (!FL.drin || FL.state !== 2 || shadow || !kabInnen(cam)) return; if (cube) { kabTeile(true); return; } const c = FL.c; put(TP, c.rot, c.x, c.y, c.z + c.fly, 1, LIVERY[c.col % 6], 0); queue('jetw' + (R.q.small ? 1 : 0), TP, 0, 1, KPORT);
}
function kabDraw(v, asp, part) { // drawn like a cockpit, with a depth of its own: nothing is cut off close to the wall
  if (part === 2 || FL.state !== 2 || !FL.drin) return; const gl = G.gl, vp = M4.mul(M4.persp(v.fovy, asp, .05, 60), M4.view(v.p, v.r, v.u, v.f)), p = part ? R.prog.glass : R.prog.prop; clearQ(); kabTeile(false); flushQ(); commonU(p, vp, v.p); gl.uniform1f(p.u.uIn, 0); if (p.u.uOpen) gl.uniform1f(p.u.uOpen, 0);
  if (!part) { gl.enable(gl.CULL_FACE); drawQueue(p, 0); if (R.drawMen && FL.figuren) R.drawMen(R.prog.man, vp, frustum(vp), v.p, false, FL.figuren); } else { gl.disable(gl.CULL_FACE); drawQueue(p, 1); tafelKabine(vp); }
}
const kabInnen = p => { const c = FL.c, m = c.rot, x = p[0] - c.x, y = p[1] - c.y, z = p[2] - c.z - c.fly, a = m[0] * x + m[3] * y + m[6] * z, b = m[1] * x + m[4] * y + m[7] * z, d = m[2] * x + m[5] * y + m[8] * z; return Math.abs(a) < 1.96 && b > -12 && b < 14.4 && d > 2 && d < 5.3; };
function flugAussen() { if (!FL.drin || S.fading) return; FL.aussen = !FL.aussen; if (!FL.aussen && FL.blick) { S.yaw = FL.c.h + FL.blick[0]; S.pitch = FL.blick[1]; } else FL.blick = [S.yaw - FL.c.h, S.pitch]; if (FL.aussen) { S.yaw = FL.c.h + .75; S.pitch = -.12; } R.cubeInit = false; hud(); if (FL.aussen && !Save.get('hint3.aussen', 0)) { Save.set('hint3.aussen', 1); toastLater('So sieht dein Flugzeug von außen aus. Zieh, um dich umzusehen.', 4); } }
function kabCam(land) { // the eyes turn with the aircraft, so that the horizon tilts and not the cabin
  if (FL.aussen) { const c = FL.c, y = S.yaw, q = clamp(S.pitch, -1.1, .5), d = land ? 37 : 80, f = [-Math.sin(y) * Math.cos(q), Math.cos(y) * Math.cos(q), Math.sin(q)], z0 = c.z + c.fly + 3.6, x1 = c.x - f[0] * d, y1 = c.y - f[1] * d, g = Math.max(1, Insel.on && cityOut(x1, y1) ? landZ(x1, y1) + 1.2 : 1), z1 = Math.max(g, z0 - f[2] * d); return axes([x1, y1, z1], y, Math.asin(clamp((z0 - z1) / d, -.95, .95)), 0, land ? .84 : 1.1); }
  const D = S.deck, c = D.c, m = c.rot, q = S.yaw - c.h, cp = Math.cos(S.pitch), tf = v => [0, 1, 2].map(i => m[i * 3] * v[0] + m[i * 3 + 1] * v[1] + m[i * 3 + 2] * v[2]), sh = (S.shake || 0) * Math.sin(S.time * 61), bob = FL.platz ? 0 : Math.abs(Math.sin(S.bob * Math.PI)) * .045 * Math.min(1, S.spd / 3), f = norm3(tf([-Math.sin(q) * cp, Math.cos(q) * cp, Math.sin(S.pitch)])), up = tf([0, 0, 1]), r = norm3(cross3(f, up)), seite = Math.sign(D.x) || 1, lehn = FL.platz ? sstep(.30, 1.15, -q * seite) : 0, e = tf([lerp(D.x, seite * 1.59, lehn), D.y + (FL.platz ? .06 : 0), D.z + lerp(eyeH, 1.19, FL.tief) + bob + sh * .02]);
  return { p: [c.x + e[0], c.y + e[1], c.z + c.fly + e[2]], f, r, u: cross3(r, f), fovy: land ? .98 : 1.28, kab: true };
}
function kabMen() {
  FL.figuren = null; if (!FL.drin || FL.state !== 2 || !Men.info || !FL.leute) return; const F = FL.figuren = [], c = FL.c, k = FL.k, t = R.time, o = [c.x, c.y, c.z + c.fly], D = S.deck, add = (x, y, z, h, q) => { q.li = LI; const p = at3(c.rot, [x, y, z], o), a = carRot(h, 0, 0), m = c.rot, rot = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) rot.push(m[i * 3] * a[j] + m[i * 3 + 1] * a[3 + j] + m[i * 3 + 2] * a[6 + j]); F.push({ x: p[0], y: p[1], z: p[2], zz: p[2], rot, h: c.h + h, ...q }); };
  for (const m of FL.leute) { if (Math.abs(m.y - D.y) > (R.q.small ? 7 : 20)) continue; add(m.x, m.y, m.z, m.dreh, { kind: m.kind, seed: m.seed, hs: m.hs, sitzt: true, clip: lehnClip(m.kind), ph: (t * .07 + m.seed) % 1 }); }
  for (const m of Net.men) if (kabInnen([m.x, m.y, (m.zz !== undefined ? m.zz : m.z) + 1])) F.push(Object.assign(m, { li: LI })); // friends who have come on board as well
  const steht = !k || k.ph === 'board' || k.ph === 'an'; if (steht) add(.34, 13.35, KF, 1.1, { kind: 1, seed: .31, hs: 1, clip: 1, ph: (t * .16) % 1 }); else if (k.an) add(.42, 12.9, KF, -2.2, { kind: 1, seed: .31, hs: 1, clip: 1, ph: (t * .16) % 1 });
}

// ---------------------------------------------------------------- getting in, sitting down, getting out
function kabEin(c, sitz) { // called while the picture is dark
  if (S.car) { S.car.v = S.car.vl = S.car.yr = 0; S.car = null; } S.mode = 'walk'; S.roof = S.fall = false; S.chute = 0; const p = DECKS.kabine.start, z = flugNach(FL.ticket.z); c.rot = c.rot || carRot(c.h, 0, 0); FL.c = c; FL.drin = true; FL.platz = null; FL.tief = 0; S.deck = { c, d: DECKS.kabine, x: p[0], y: p[1], z: p[2], g: p[2], h: c.h }; Object.assign(S, { yaw: c.h + p[3], pitch: 0, vx: 0, vy: 0, vz: 0, air: false, cam: 0 });
  FL.k = { z, kl: FL.ticket.kl, sitz: FL.ticket.s, s: 0, ph: 'board', t: 0, i: -1, s0: undefined, an: true, wege: wegePlan(z, c), sag: 0, info: 0 }; FL.leute = kabLeute(FL.k.sitz); deckPin(); sndDoor(); hud(); R.cubeInit = false; R.expoInit = false; R.shKey = ''; Job.route = null; if (sitz) setzen(true); toast('Willkommen an Bord. Dein Platz ist ' + FL.k.sitz + ', ' + KLASSE[FL.k.kl].n + '.', 5); sndDing();
}
function setzen(still) { const q = sitzOrt(FL.k.sitz), D = S.deck; FL.platz = q; Object.assign(D, { x: q.x, y: q.y, z: KF, g: KF }); FL.tief = 1; S.air = false; S.vz = S.vx = S.vy = 0; { const e = q.y + .06; let w = 0; for (let i = 0; i < 40; i++) { const y = 11.9 - i * .53; if (y > e + .02) w = y - e; } S.yaw = D.c.h - Math.sign(q.x) * clamp(Math.atan2(.29, w), .55, 1.4); } S.pitch = -.08; // eyes on the next window
  deckPin(); R.cubeInit = false; if (!still) sndStep(); hud(); }
function aufstehen() { const q = FL.platz, D = S.deck; FL.platz = null; FL.tief = 0; Object.assign(D, { x: 0, y: q.kl === 2 ? q.y + .72 : q.y + .1, z: KF, g: KF }); S.yaw = D.c.h; S.pitch = 0; deckPin(); sndStep(); hud(); }
function kabRaus() { // called while the picture is dark
  const k = FL.k, c = FL.c, ort = k.ph === 'an' ? k.z.nach : k.z.von, da = k.ph === 'an'; flugEnde(da); S.deck = null;
  if (ort === 'stadt') { const i = c === Planes[2] ? 0 : 1; if (FH.state === 2) stegAn(i, 34.6, true); else goTo(-7, -950, Math.PI); if (da) bigMsg('Willkommen in 12034', 'Durch die Glasbrücke geht es zur Halle', 4); } else { goTo(GTREP.x + 6.4, GTREP.y, -Math.PI / 2); if (da) bigMsg('Willkommen in Goldfelden', 'Mietwagen stehen hinter dem Pavillon, das Dorf liegt im Nordosten', 4); }
  R.expoInit = false; hud();
}
function flugEnde(fertig) { // the aircraft stands at a gate again
  const k = FL.k, c = FL.c; FL.k = null; FL.drin = FL.aussen = false; FL.platz = null; FL.leer = false; FL.tief = 0; if (fertig) { FL.ticket = null; Save.set('flug', null); Stats.fluege = (Stats.fluege || 0) + 1; saveStats(); } if (!c || !k) return;
  const am = fertig ? k.z.nach : k.z.von, q = am === 'gold' ? GSTAND : c.spot; Object.assign(c, { x: q.x, y: q.y, h: q.h, z: am === 'gold' ? 10 : 0, fly: 0, v: 0, vz: 0, pitch: 0, roll: 0, thr: 0, spin: 0, air: false, up: false, gate: true, state: 0, rot: carRot(q.h, 0, 0) }); c.gate = am !== 'gold'; R.shKey = ''; flugUi(); sndKabine(0, 0, 0, 0);
}

// ---------------------------------------------------------------- the flight
const PHASE = { board: 'Einsteigen', zu: 'Türen schließen', schub: 'Zurückschieben', rollen: 'Zur Startbahn', start: 'Start', steig: 'Steigflug', reise: 'Reiseflug', sink: 'Landeanflug', brems: 'Gelandet', ein: 'Zum Gate', an: 'Angekommen' };
function flugLeg(k, i) { k.i = i; k.s = 0; const l = k.wege[i]; k.ph = l.n === 'flug' ? 'start' : l.n; return l; }
function sagen(t, s) { toast(t, s || 5); sndDing(); }
function flugLauf(dt) {
  const k = FL.k, c = FL.c; if (!k) return; if (!S.deck || S.deck.d !== DECKS.kabine) { flugEnde(false); return; } k.t += dt; FL.tief = FL.platz ? 1 : 0; const e = t => 1 - Math.exp(-dt * t), g = 9.81;
  if (k.ph === 'an') return; if (k.ph === 'board') { if (!FL.platz) { k.t = 0; return; } if (k.t > 3.2) { k.ph = 'zu'; k.t = 0; sndDoor(); sagen('Die Türen sind zu. Bitte anschnallen, es geht nach ' + (k.z.id === 'rund' ? 'oben: Rundflug über die Stadt' : k.z.name) + '.', 5); hud(); } return; }
  if (k.ph === 'zu') { if (k.t > 2.6) { FL.leer = true; c.gate = false; flugLeg(k, 0); } return; }
  const l = k.wege[k.i], W = l.W; let schub = .2, z = c.z + c.fly, pit = 0, rol = 0, boden = true;
  if (l.n !== 'flug') { const rest = W.L - k.s; let v = Math.min(l.v, Math.sqrt(l.e * l.e + 2 * 1.15 * Math.max(0, rest) + .02)); for (const q of W.G) if (q.k && q.a + q.l > k.s) v = Math.min(v, Math.sqrt(1.7 / Math.abs(q.k) + 2 * 1.1 * Math.max(0, q.a - k.s))); c.v += clamp(v - c.v, -2.4 * dt, 1.7 * dt); schub = l.rev ? .06 : c.v < v - .3 ? .34 : .16; z = l.n === 'ein' ? k.wege[k.i - 1].z1 : k.z.von === 'gold' ? 10 : 0; k.s += Math.max(.05, c.v) * dt; }
  else {
    const sF = l.sT - 2500, luft = k.s0 !== undefined, unten = k.s >= l.sT; let ziel_; const vap = 71;
    if (!luft) { k.auf = Math.min(1, (k.auf || 0) + dt / 2.4); c.v += (l.a || 3.75) * k.auf * dt; schub = .25 + .75 * k.auf; if (c.v > (l.vr || 66)) { k.s0 = k.s; k.ph = 'steig'; sndHit(300, .4, .2); } }
    else if (!unten) { ziel_ = Math.min(k.z.vmax, Math.sqrt(vap * vap + 2 * 1.25 * Math.max(0, sF - k.s))); c.v += clamp(ziel_ - c.v, -2.4 * dt, 1.9 * dt); boden = false; }
    else { const rest = W.L - k.s, a = (c.v * c.v - 64) / (2 * Math.max(8, rest - 6)); if (!k.unten) { k.unten = true; k.ph = 'brems'; S.shake = .30; sndHit(900, .5, .5); sndHit(1500, .35, .35); } c.v = Math.max(8, c.v - Math.max(0, a) * dt); schub = c.v > 34 ? .8 : .15; k.gg = a; }
    k.s += c.v * dt; z = flugHoehe(l, k, k.s); const zz = flugHoehe(l, k, k.s + 6), nei = luft ? Math.atan2(zz - z, 6) : 0; if (luft && !unten) { const d = l.sT - k.s; pit = nei + (d < 420 ? .075 : k.ph === 'steig' ? .045 : .022); schub = k.ph === 'steig' ? .92 : nei < -.02 ? .24 : .52; if (k.ph === 'steig' && nei < .035 && k.s - k.s0 > 1500) { k.ph = 'reise'; if (k.an) { k.an = false; sagen('Die Anschnallzeichen sind aus. Du kannst aufstehen und dich umsehen.', 5.5); } } if (k.ph !== 'sink' && k.s > sF - 2600) { k.ph = 'sink'; if (!k.an) { k.an = true; sagen('Wir beginnen den Landeanflug. Bitte setz dich und schnall dich an.', 5.5); } } } else if (!luft) pit = .11 * sstep((l.vr || 66) - 6, l.vr || 66, c.v);
    c.up = z - (bodenH(l, k)) > 45 && l.sT - k.s > 1500;
  }
  const q = W.at(l.rev ? W.L - k.s : k.s); if (k.s >= W.L - .02 || l.n !== 'flug' && k.s > W.L - .6 && c.v < .12) { if (k.i + 1 < k.wege.length) { const n = flugLeg(k, k.i + 1), p = n.W.at(n.rev ? n.W.L : 0); q[0] = p[0]; q[1] = p[1]; q[2] = p[2]; if (n.n === 'ein') sagen('Willkommen in ' + (k.z.nach === 'gold' ? 'Goldfelden' : '12034') + '. Bitte bleib sitzen, bis wir stehen.', 5); } else { flugAn(); return; } }
  if (!boden) { const w = q[3] * c.v * c.v / g; rol = -Math.min(.46, Math.abs(Math.atan(w))) * Math.sign(w) + Math.sin(S.time * .83) * .006 + Math.sin(S.time * 1.9 + 1) * .003; pit += Math.sin(S.time * .57) * .002; }
  c.x = q[0]; c.y = q[1]; c.h = q[2]; c.pitch = lerp(c.pitch || 0, pit, e(1.5)); c.roll = lerp(c.roll || 0, rol, e(boden ? 4 : .95)); c.z = 0; c.fly = z; c.rot = carRot(c.h, c.pitch, c.roll); c.thr = lerp(c.thr, schub, e(1.2)); c.air = !boden; if (boden && c.v > 3) S.shake = Math.max(S.shake || 0, Math.min(.16, c.v * .0024)); deckPin(); if (R.frame % 40 === 0) R.shKey = '';
  sndKabine(1, c.thr, c.v, boden ? 1 : 0); flugSehen(k, l);
}
const bodenH = (l, k) => k.s < l.sT * .5 ? l.z0 : l.z1;
function flugAn() { const k = FL.k, c = FL.c; k.ph = 'an'; k.t = 0; k.an = false; const q = k.z.nach === 'gold' ? GSTAND : c.spot; Object.assign(c, { x: q.x, y: q.y, h: q.h, z: k.z.nach === 'gold' ? 10 : 0, fly: 0, v: 0, thr: 0, pitch: 0, roll: 0, up: false, air: false }); c.rot = carRot(c.h, 0, 0); deckPin(); FL.leer = false; R.shKey = ''; sndDoor(); sagen('Wir sind da. Du kannst jetzt aussteigen.', 5); sndKabine(1, 0, 0, 0); hud(); }
// what the captain says on the way: [aircraft goes to, place, how near, text]
const SEHEN = [['gold', 1900, -300, 420, 'Links liegt die Stadt mit der Himmelsnadel.'], ['gold', 1900, 1500, 420, 'Unter uns die Felder von Goldfelden: Weizen, Raps und Lavendel.'], ['gold', -900, 1500, 460, 'Rechts der Schneckenberg mit der Sternwarte, links die ganze Stadt.'], ['heim', 2500, 700, 460, 'Links unten liegt der Flughafen Goldfelden, dahinter die ganze Stadt.'], ['heim', -1300, 2050, 460, 'Unter uns der See von Pinzdorf, rechts die hohen Berge.'], ['heim', -3500, 900, 460, 'Links auf dem Felsen steht Burg Falkenstein.'], ['rund', 1700, 0, 420, 'Links die Skyline. Der höchste Turm ist die Himmelsnadel, 810 Meter.'], ['rund', -300, 1500, 460, 'Wir drehen eine große Runde, links liegt die ganze Stadt.'], ['rund', -3300, 200, 460, 'Gleich geht es über dem Meer zurück zum Flughafen.']];
function flugSehen(k, l) { if (l.n !== 'flug') return; const c = FL.c; SEHEN.forEach((q, i) => { if (q[0] === k.z.id && !(k.info >> i & 1) && Math.hypot(c.x - q[1], c.y - q[2]) < q[3]) { k.info |= 1 << i; sagen(q[4], 6); } }); }
function flugVor() { // on to the next interesting moment
  if (LT.c) { ltVor(); return; } const k = FL.k; if (!k || S.fading || k.ph === 'an' || k.ph === 'board' && !FL.platz) return; const c = FL.c, iF = k.wege.findIndex(q => q.n === 'flug'), l = k.wege[iF];
  if (k.ph === 'brems' || k.ph === 'ein' && k.i > iF) { fadeOn(() => { if (FL.k === k) flugAn(); }); return; } if (k.ph === 'sink' && k.s > l.sT - 2500) { sndBuzz(); toast('Gleich sind wir unten', 2); return; }
  fadeOn(() => { if (FL.k !== k) return; FL.leer = true; c.gate = false; if (k.i < iF) { flugLeg(k, iF); c.v = 7; } else { if (k.s0 === undefined) k.s0 = k.s; k.s = l.sT - 2500; c.v = 74; k.ph = 'sink'; k.an = true; c.roll = 0; c.pitch = 0; k.info = 255; sagen('Wir beginnen den Landeanflug. Bitte setz dich und schnall dich an.', 4.5); } R.shKey = ''; R.cubeInit = false; R.expoInit = false; const q = l.W.at(k.s); c.x = q[0]; c.y = q[1]; c.h = q[2]; c.fly = flugHoehe(l, k, k.s); c.z = 0; c.rot = carRot(c.h, 0, 0); deckPin(); }, 420);
}
Acts.unshift(() => { // on board
  const D = S.deck, k = FL.k; if (!FL.drin || !k || !D || S.mode !== 'walk') return null; const raus = { icon: 'exit', t: 'Aussteigen', n: k.ph === 'an' ? k.z.nach === 'gold' ? 'Goldfelden' : 'Flughafen' : 'Doch nicht fliegen', f: () => fadeOn(kabRaus) };
  if (FL.aussen && k.ph !== 'an') return null; if (FL.platz) { if (k.ph === 'an') return raus; if (k.ph === 'board') return { icon: 'exit', t: 'Aufstehen', n: 'Platz ' + k.sitz, f: aufstehen }; if (k.an || k.ph === 'zu') return null; const q = KLASSE[k.kl]; if (!k.satt) return { icon: q.mahl[0], t: q.mahl[1], n: q.mahl[2], f: () => { k.satt = true; sndPing(660, 0, .08); sndPing(880, .12, .08); toast(q.satt, 5); } }; return { icon: 'exit', t: 'Aufstehen', n: 'Durch die Kabine gehen', f: aufstehen }; }
  if ((k.ph === 'board' || k.ph === 'an') && Math.hypot(D.x - DUR[0], D.y - DUR[1]) < 1.15 && (k.ph === 'an' || k.weg)) return raus; const q = sitzOrt(k.sitz), nah = Math.abs(D.y - (q.kl === 2 ? q.y + .72 : q.y)) < 1.1; if (k.ph === 'board' && Math.hypot(D.x - DUR[0], D.y - DUR[1]) > 2) k.weg = true;
  return { icon: 'seat', t: nah ? 'Hinsetzen' : 'Zu deinem Platz', n: 'Platz ' + k.sitz + ', ' + KLASSE[k.kl].n, f: () => { if (nah) setzen(); else fadeOn(() => { if (FL.k === k) setzen(); }); } };
});

// ---------------------------------------------------------------- the strip with the way on it, sounds
function flugUi() {
  if (ltUi()) return; const k = FL.k, on = !!k && FL.drin; show('flug', on); if (!on) return; const c = FL.c, l = k.wege[Math.max(0, k.i)]; text('flugZ', k.z.nr + ' ' + k.z.name); const oben = l.n === 'flug' && k.s0 !== undefined && !k.unten; text('flugP', PHASE[k.ph] + (oben ? ', ' + kronen(Math.round(c.fly / 10) * 10) + ' m, ' + Math.round(c.v * 3.6) + ' km/h' : ''));
  let a = 0, g = 0; k.wege.forEach((q, i) => { const w = q.n === 'flug' ? q.W.L : q.W.L * 7; g += w; if (i < k.i) a += w; else if (i === k.i) a += w * clamp(k.s / q.W.L, 0, 1); }); if (k.ph === 'an') a = g; vari('flugW', (a / g * 100).toFixed(1)); show('flugV', k.ph !== 'an' && !(k.ph === 'board' && !FL.platz));
}
function sndDing() { sndPing(740, 0, .11); sndPing(587, .34, .11); }
let kabS = null; function sndKabine(an, thr, v, boden) { // hum of the engines through the wall, air along the hull, wheels
  if (!Snd.ctx || !an && !kabS) return; const c = Snd.ctx; if (!kabS) { const N = (f, q) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = Snd.noise; s.loop = true; b.type = 'lowpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(Snd.out); s.start(0, Math.random() * 2); return { s, g: g.gain, f: b.frequency }; }, o = c.createOscillator(), og = c.createGain(); o.type = 'triangle'; o.frequency.value = 120; og.gain.value = 0; o.connect(og); og.connect(Snd.out); o.start(); kabS = { a: N(300, .9), b: N(900, .4), r: N(150, 1.6), o, og: og.gain, op: o.frequency }; }
  ramp(kabS.a.g, an * (.10 + thr * .34), .4); ramp(kabS.a.f, 210 + thr * 330, .5); ramp(kabS.b.g, an * Math.min(.15, v * .0011), .4); ramp(kabS.r.g, an * boden * Math.min(.5, v * .013), .1); ramp(kabS.og, an * (.006 + thr * .018), .4); ramp(kabS.op, 96 + thr * 150, .7); if (!an) { const k = kabS; kabS = null; setTimeout(() => { try { k.a.s.stop(); k.b.s.stop(); k.r.s.stop(); k.o.stop(); } catch (e) {} }, 1600); }
}

// ---------------------------------------------------------------- tickets: where to, which class; then the boarding card
const munz = n => kronen(n) + ' Münzen', gesperrtInsel = z => z.insel && !Stadt.offen;
function tickOpen(von) { // counter of an airport, or the totem of an air taxi (lt:place)
  if (Extra.on || S.fading) return; const T = FL.ticket, lt = von.startsWith('lt:'); if (T && flugNach(T.z).von === von) { tickKarte(); return; } if (T && !lt) { S.credits = Math.min(MAXC, S.credits + (T.p || 0)); Save.set('credits', S.credits); FL.ticket = null; Save.set('flug', null); hud(); } // a ticket from the other airport is paid back
  FL.von = lt ? von.slice(3) : 'hafen'; const L = FL.liste = [...FLUGZIEL.filter(z => z.von === von), ...(von === 'gold' ? [] : ltZiele(FL.von))]; if (!L.length) return; const teil = L.some(q => q.fern && q.taxi); FL.wahl = (L.find(z => !gesperrtInsel(z) && !(teil && z.fern)) || L[0]).id; extraOpen('ticket', lt ? 'Lufttaxi' : 'Flugtickets', '<div id="tick"' + (L.length > 3 ? ' class="viele"' : '') + '><div id="tickZ"></div><div id="tickK"></div></div>', true); if (Extra.on !== 'ticket') return; if (teil) $('exN').innerHTML = '<span id="tickT" class="seg" role="group" aria-label="Wohin"><button data-t="0">Stadt</button><button data-t="1">Große Insel</button></span>';
  const bunt = L.some(q => q.taxi) && L.some(q => !q.taxi); $('tickZ').innerHTML = L.map(q => '<button data-z="' + q.id + '"><img src="a/o/' + q.bild + '.webp" alt=""><span><b>' + q.name + '</b>' + (L.length > 3 ? (bunt ? '<i>' + (q.taxi ? 'Lufttaxi' : 'Flugzeug') + '</i>' : '') + '<i>' + q.dauer.replace('etwa ', '') + '</i>' : '<i>' + q.note + '</i><i>' + q.nr + ', ' + q.dauer + '</i>') + '</span></button>').join('');
  FL.fern = false; if ($('tickT')) $('tickT').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; FL.fern = b.dataset.t === '1'; FL.wahl = L.find(q => !!q.fern === FL.fern && !gesperrtInsel(q)).id; sndUi(); tickMalen(); }); $('tickZ').addEventListener('wheel', e => { const Z = $('tickZ'); if (Z.scrollWidth > Z.clientWidth + 4 && !e.deltaX) { Z.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false }); $('tickZ').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (b) { FL.wahl = b.dataset.z; sndUi(); tickMalen(); } }); $('tickK').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b && !b.disabled) tickKauf(+b.dataset.k); }); tickMalen();
}
const tickWahl = () => (FL.liste || FLUGZIEL).find(q => q.id === FL.wahl);
function tickMalen() {
  const z = tickWahl(), zu = gesperrtInsel(z), T = $('tickT'); if (T) for (const b of T.children) b.setAttribute('aria-pressed', (b.dataset.t === '1') === FL.fern); for (const b of $('tickZ').children) { if (T) b.hidden = !!FL.liste.find(q => q.id === b.dataset.z).fern !== FL.fern; const an = b.dataset.z === FL.wahl; b.setAttribute('aria-pressed', an); if (an) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  $('tickK').innerHTML = (zu ? '<p class="mt">Goldfelden liegt auf der großen Insel, und die ist auf diesem Gerät noch aus. In den Einstellungen kannst du sie unter „Große Insel“ einschalten.</p>' : '') + (z.taxi ? LTK : KLASSE).map((k, i) => '<div class="kl ' + k.id + '"><h3>' + k.n + '</h3><p>' + (z.fern && k.tf || k.t).join('<br>') + '</p><button data-k="' + i + '"' + (zu || S.credits < z.p[i] ? ' disabled' : '') + '><b>' + kronen(z.p[i]) + '</b><span>Münzen</span></button></div>').join('') + '<p class="mk">Du hast ' + muenzen(S.credits) + ' Münzen</p>';
}
function tickKauf(i) { const z = tickWahl(); if (z.taxi) { ltGo(FL.von, z, i); return; } if (!kaufe(z.p[i])) return; FL.ticket = { z: z.id, kl: i, s: sitzWahl(i), p: z.p[i] }; Save.set('flug', FL.ticket); Tafel.k = ''; sndGood(); hud(); extraClose(); tickKarte(); brauch('kabine'); }
function tickKarte() { // the boarding card
  const T = FL.ticket, z = flugNach(T.z), k = KLASSE[T.kl], stadt = z.von === 'stadt', r = rng(T.s.charCodeAt(0) * 31 + T.kl * 7 + 5); let bar = '', x = 0; while (x < 236) { const w = 1 + Math.floor(r() * 4); bar += '<rect x="' + x + '" width="' + w + '" height="40"/>'; x += w + 1 + Math.floor(r() * 4); } const f = (a, b) => '<span><i>' + a + '</i><b>' + b + '</b></span>';
  extraOpen('ticket', 'Deine Bordkarte', '<div id="bord" class="' + k.id + '"><div id="bk"><header><b>Luftlinie 12034</b><em>' + k.n + '</em></header><div class="bz">' + f('Von', stadt ? '12034' : 'Goldfelden') + '<svg><use href="#i-plane"/></svg>' + f('Nach', z.id === 'rund' ? 'Rundflug' : z.name) + '</div><div class="bd">' + f('Flug', z.nr) + f('Gate', stadt ? 'A' + (z.g + 1) : 'Vorfeld') + f('Platz', T.s) + f('Einstieg', 'Jetzt') + '</div><svg class="bc" viewBox="0 0 240 40" preserveAspectRatio="none" aria-hidden="true">' + bar + '</svg></div><div id="bordB"><button data-w="gate" class="los"><b>' + (stadt ? 'Zum Gate gehen' : 'Zum Flugzeug gehen') + '</b><span>' + (stadt ? 'Durch die Kontrolle zu A' + (z.g + 1) : 'Es steht auf dem Vorfeld') + '</span></button><button data-w="los"><b>Direkt einsteigen</b><span>Gleich auf Platz ' + T.s + '</span></button><button data-w="weg" class="alt"><b>Zurückgeben</b><span>' + munz(T.p || 0) + ' zurück</span></button></div></div>', true); if (Extra.on !== 'ticket') return;
  $('bordB').addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (b) tickTu(b.dataset.w); });
}
function tickTu(w) {
  const T = FL.ticket; if (!T) { extraClose(); return; } const z = flugNach(T.z); extraClose(); if (w === 'los') { flugRein(z, true); return; }
  if (w === 'weg') { S.credits = Math.min(MAXC, S.credits + (T.p || 0)); Save.set('credits', S.credits); FL.ticket = null; Save.set('flug', null); Tafel.k = ''; hud(); toast('Ticket zurückgegeben', 2.5); return; }
  toast(z.von === 'stadt' ? 'Scann die Bordkarte an der Sicherheitskontrolle, dann ist Gate A' + (z.g + 1) + ' hinten ' + (z.g ? 'rechts' : 'links') : 'Das Flugzeug steht draußen auf dem Vorfeld, die Treppe ist offen', 5.5);
}
function tickKey(k) { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(k), e = $('tickK'); if (e) { if (k === 'ArrowLeft' || k === 'ArrowRight') { const L = FL.liste.filter(q => !$('tickT') || !!q.fern === FL.fern), n = L.findIndex(q => q.id === FL.wahl); FL.wahl = L[(n + (k === 'ArrowLeft' ? L.length - 1 : 1)) % L.length].id; sndUi(); tickMalen(); return; } const b = e.querySelectorAll('[data-k]')[i]; if (b && !b.disabled) tickKauf(i); return; } if (k === 'Enter') tickTu('gate'); else if (k === 'KeyE') tickTu('los'); }
const flugMit = () => FL.drin && FL.k && FL.k.ph !== 'board' ? FL.c : null; // the aircraft the player is on, as friends online should see it
const flugJet = z => { const q = z.von === 'gold' ? -5.25 : z.g ? -5.25 : 40.25; return Planes.find(p => p.spot && p.spot.x === q && p.plane === PLANES.jet); };
function flugRein(z, sitz) { // into the cabin, as soon as it is loaded
  if (S.fading || FL.warte) return; if (Law.stars) { toast('Erst die Polizei abhängen, dann darfst du fliegen', 4); sndBuzz(); return; } if (Coup.s > 1) { toast('Mit der Beute kommst du nicht durch die Kontrolle', 4); sndBuzz(); return; }
  const teile = ['kabine', ...(z.insel || z.von === 'gold' ? ['land', 'gold'] : []), ...(z.nach === 'stadt' ? ['flug'] : [])], fertig = () => FL.state === 2 && Port.state === 2 && (!teile.includes('gold') || Insel.on && GF.state === 2);
  if (!fertig()) { FL.warte = true; toast('Das Flugzeug wird vorbereitet, einen Moment …', 6); Promise.all(teile.map(brauch)).then(() => { FL.warte = false; if (fertig() && FL.ticket && FL.ticket.z === z.id) flugRein(z, sitz); else if (!fertig()) toast('Das Flugzeug lässt sich gerade nicht laden. Dein Ticket bleibt gültig.', 5); }); return; }
  fadeOn(() => { const c = flugJet(z); if (!c || !FL.ticket) return; const q = z.von === 'gold' ? GSTAND : c.spot; if (Math.hypot(c.x - q.x, c.y - q.y) > 1 || c.fly) putAway(c); Object.assign(c, { x: q.x, y: q.y, h: q.h, z: z.von === 'gold' ? 10 : 0, fly: 0, v: 0, pitch: 0, roll: 0, gate: z.von !== 'gold', rot: carRot(q.h, 0, 0) }); kabEin(c, sitz); }, 500);
}
