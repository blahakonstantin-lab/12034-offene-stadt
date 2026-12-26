// The air taxi: a landing place in every district, three classes with a helicopter of their own, and a pilot who finds the way between the towers.
'use strict';
const LTK = [
  { id: 'eco', n: 'Economy', m: 'elster', col: 13, p: 1, t: ['Elster mit acht leisen Rotoren', 'Platz neben dem Piloten'] },
  { id: 'biz', n: 'Business', m: 'monarch', col: 1, p: 3, t: ['Monarch mit Ledersitzen', 'Viel Platz für die Beine'] },
  { id: 'first', n: 'First', m: 'palazzo', col: 4, p: 7, t: ['Palazzo mit eigenem Salon', 'Extrarunde um die Türme'], tf: ['Palazzo mit eigenem Salon', 'Extrarunde mit Aussicht'] }
];
// places: middle, side on which the totem stands (angle), picture of the district, when their ground is there. villa: only with the big island
const LTO = [
  { id: 'hafen', name: 'Flughafen', zu: 'zum Flughafen', x: -124, y: -983, a: 1.15, bild: 'hafen', da: () => Port.state === 2 },
  { id: 'ring', name: 'Ringplatz', zu: 'zum Ringplatz', x: 74, y: 43, a: 2.5, bild: 'ring' },
  { id: 'strand', name: 'Strand', zu: 'zum Strand', x: 17, y: -465.5, a: 1.2, bild: 'strand', hoch: true },
  { id: 'fisch', name: 'Fischmarkt', zu: 'zum Fischmarkt', x: 78, y: -352, a: 2.6, bild: 'fisch' },
  { id: 'kanal', name: 'Kanalpark', zu: 'zum Kanalpark', x: -222, y: -188, a: .3, bild: 'kanal' },
  { id: 'nadel', name: 'Himmelsnadel', zu: 'zur Himmelsnadel', x: -272, y: -23, a: 1.0, bild: 'nadel' },
  { id: 'kupfer', name: 'Kupferturm', zu: 'zum Kupferturm', x: 382, y: -340, a: 1.75, bild: 'kupfer' },
  { id: 'nord', name: 'Nordring', zu: 'zum Nordring', x: 30, y: 443, a: 2.7, bild: 'nord' },
  { id: 'lyra', name: 'Turm Lyra', zu: 'zum Turm Lyra', x: 266, y: 335, a: 2.4, bild: 'lyra' },
  { id: 'yacht', name: 'Yachthafen', zu: 'zum Yachthafen', x: -408, y: -549, a: .9, bild: 'yacht', da: () => Markt.state === 2 },
  { id: 'rampe', name: 'Raketenplatz', zu: 'zum Raketenplatz', x: 289, y: -695, a: 2.6, bild: 'rampe', da: () => Site.state === 2, brauch: 'pad' },
  ...[['gfeld', 'Flughafen Goldfelden', 'zum Flughafen Goldfelden', 1158, 1040, 1.98], ['gold', 'Goldfelden', 'nach Goldfelden', 1318, 1585, -.17], ['felder', 'Goldfelder', 'zu den Goldfeldern', 1312, 549, 3.28], ['aussicht', 'Küstenstraße', 'zur Küstenstraße', -1349, 9, 3.0], ['schnecke', 'Sternwarte', 'zur Sternwarte', -1163, 1376, 1.25], ['see', 'Pinzdorf am See', 'nach Pinzdorf', -1890, 1974, 2.97], ['westd', 'Westbucht', 'nach Westbucht', -4018, 1493, .16], ['ostd', 'Ostbucht', 'nach Ostbucht', 924.5, 4227, 2.6], ['nordd', 'Nordhafen', 'nach Nordhafen', -1438, 5198, .16]]
    .map(([id, name, zu, x, y, a]) => ({ id, name, zu, x, y, a, bild: id, insel: true, hoch: true, brauch: id === 'gfeld' ? 'gold' : 'bau', da: () => Insel.on && (id === 'gfeld' ? GF : Bau).state === 2 }))
];
const LTR = 8.4, LT = { state: 0, c: null, von: null, nach: null, kl: 0, ph: '', t: 0, s: 0, v: 0, B: null, H: null, weg: [], park: null, col: [.006, .20, .21] };
const ltOrt = id => LTO.find(o => o.id === id), ltAuf = (x, y, m) => LTO.some(o => (o.x - x) ** 2 + (o.y - y) ** 2 < (LTR + m) ** 2), ltGap = p => ltAuf(p.x, p.y, 3.2), ltNah = r => LTO.find(o => o.ok && Math.hypot(o.x - S.x, o.y - S.y) < r);
PLANES.elster.salon = [.33, .52, 1.62]; // next to the pilot

async function ltLoad() { // the three helicopters; where the whole heliport is loaded they are there already
  if (LT.state) return; LT.state = 1; const M = LTK.map(k => k.m);
  try {
    if (Heli.state !== 2) { const [h, b] = await loadPack('a/taxi.json'); await rest(20); if (R.lost) return; if (Heli.state !== 2) { buildMeshes(h, b); const I = h.info; for (const k of M) Object.assign(PLANES[k], { eye: I[k].eye, rot: I[k].rot, tail: I[k].tail, RR: I[PLANES[k].rk].R }); } }
    for (const k of M) PLANES[k].lt = true; LT.state = 2; tafelProg();
  } catch (e) { console.warn('taxi', e); LT.state = 3; }
}
function ltSchau() { // landing places are set up as soon as the ground below them is there
  if (Miete.state !== 2) return; let n = 0; for (const o of LTO) {
    if (o.ok || o.da && !o.da()) continue; o.z = groundZ(o.x, o.y) + .012; if (o.hoch) for (let k = 0; k < 8; k++) o.z = Math.max(o.z, groundZ(o.x + Math.cos(k * .785) * LTR, o.y + Math.sin(k * .785) * LTR) + .012); o.ok = true; n++;
    const s = [o.x + Math.cos(o.a) * (LTR + 1.5), o.y + Math.sin(o.a) * (LTR + 1.5)], h = Math.atan2(Math.cos(o.a), -Math.sin(o.a)); o.s = s; Miete.teile.push({ m: 'ltpad', x: o.x, y: o.y, z: o.z, lod: [60, 170], rad: LTR, hgt: 1, rot: carRot(h, 0, 0), col: LT.col, weit: 1400 });
    mietTeil('ltsaeule', s[0], s[1], h, [9, 32, 90], 1, 2.7); Miete.teile[Miete.teile.length - 1].col = LT.col; addCirc(s[0], s[1], .46); o.r = [o.x - 1.3, o.y - 2.6, o.x + 1.3, o.y + 2.6, -99, -99]; addRect(o.r);
  }
  if (n) { R.shKey = ''; if (Hub.on && Hub.tab === 'map') bigDraw(); }
}
Grounds.unshift((x, y) => { for (const o of LTO) if (o.ok && Math.abs(x - o.x) < LTR && Math.abs(y - o.y) < LTR && Math.hypot(x - o.x, y - o.y) < LTR - .15) return o.z + .05; return undefined; });

// ---------------------------------------------------------------- the way: a search over a grid that shuns high roofs, pulled tight, with round corners
const LTG = new Map(), ltDach = (x, y) => { // highest thing in a square of twelve metres
  const i = Math.round(x / 12), j = Math.round(y / 12), k = i * 8192 + j; let h = LTG.get(k); if (h !== undefined) return h; const X = i * 12, Y = j * 12, a = Math.floor((X - 6) / 20), b = Math.floor((X + 6) / 20), c = Math.floor((Y - 6) / 20), d = Math.floor((Y + 6) / 20); h = floorAt(X, Y, 9e3).z;
  for (let u = a; u <= b; u++) for (let v = c; v <= d; v++) { const l = W.cg.get(u + ',' + v); if (l) for (const r of l.r) if (!r.innen && r[4] > h && r[4] < 9e3 && r[2] > X - 6 && r[0] < X + 6 && r[3] > Y - 6 && r[1] < Y + 6) h = r[4]; } LTG.set(k, h); return h;
};
const ltRund = (x, y, r) => { let h = ltDach(x, y); for (let k = 0; k < 8; k++) h = Math.max(h, ltDach(x + Math.cos(k * .7854) * r, y + Math.sin(k * .7854) * r)); return h; };
const ltEng = (x, y) => { let h = floorAt(x, y, 9e3).z; for (let k = 0; k < 24; k++) { const a = k * .5236, r = k < 12 ? 5.5 : 11; h = Math.max(h, floorAt(x + Math.cos(a) * r, y + Math.sin(a) * r, 9e3).z); } return h; }; // close to a landing place, where towers stand near
function ltSuche(a, b, frei) { // frei: roofs and hills up to this height are simply flown over
  const weit = Math.hypot(a[0] - b[0], a[1] - b[1]) > 1700, q = weit ? 72 : 24, um = weit ? 46 : 22, id = (i, j) => (i + 200) * 1000 + j + 400, I = Math.round(a[0] / q), J = Math.round(a[1] / q), X = Math.round(b[0] / q), Y = Math.round(b[1] / q), G = new Map([[id(I, J), 0]]), V = new Map(), zu = new Set(), H = [[0, I, J]]; let ok = I === X && J === Y;
  while (H.length && !ok) {
    const [, i, j] = H[0], z = H.pop(); if (H.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= z[0]) break; H[k] = H[c]; k = c; } H[k] = z; } const n = id(i, j); if (zu.has(n)) continue; zu.add(n); if (i === X && j === Y) { ok = true; break; } if (zu.size > 14000) break;
    for (let di = -1; di < 2; di++) for (let dj = -1; dj < 2; dj++) { if (!di && !dj) continue; const x = i + di, y = j + dj, m2 = id(x, y); if (zu.has(m2) || Math.abs(x * q) > 5000 || y * q < -1900 || y * q > 6100) continue; const h = ltRund(x * q, y * q, um), g = G.get(n) + Math.hypot(di, dj) * q * (1 + (h > frei ? 3 + (h - frei) / 25 : h > frei * .57 ? .2 : 0)); if (g < (G.has(m2) ? G.get(m2) : 1e9)) { G.set(m2, g); V.set(m2, [i, j]); let k = H.length; const e = [g + Math.hypot(X - x, Y - y) * q, x, y]; H.push(e); while (k) { const p = (k - 1) >> 1; if (H[p][0] <= e[0]) break; H[k] = H[p]; k = p; } H[k] = e; } }
  }
  if (!ok) return [a, b]; const P = []; let c = [X, Y]; while (c && !(c[0] === I && c[1] === J)) { P.push([c[0] * q, c[1] * q]); c = V.get(id(c[0], c[1])); } P.push(a); P.reverse(); if (P.length > 1) P[P.length - 1] = b; else P.push(b);
  const klar = (p, r) => { const l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1, nx = -(r[1] - p[1]) / l * 24, ny = (r[0] - p[0]) / l * 24, n = Math.ceil(l / 10); for (let k = 0; k <= n; k++) { const x = lerp(p[0], r[0], k / n), y = lerp(p[1], r[1], k / n); if (Math.hypot(x - a[0], y - a[1]) < 34 || Math.hypot(x - b[0], y - b[1]) < 34) continue; if (Math.max(ltDach(x, y), ltDach(x + nx, y + ny), ltDach(x - nx, y - ny)) > frei) return false; } return true; };
  const O = [P[0]]; for (let i = 0; i < P.length - 1;) { let j = P.length - 1; while (j > i + 1 && !klar(P[i], P[j])) j--; O.push(P[j]); i = j; } return O;
}
function ltWeg(A, B, runde) { // the whole flight: line with bends, and the height above every point of it
  LTG.clear(); const a = [A.x, A.y], b = [B.x, B.y], fern = A.insel || B.insel, oben = Math.max(A.z, B.z), frei = Math.max(fern ? 125 : 105, oben + 60), via = []; let P = [a], p = a;
  if (runde && W.megas) { // first class: the long way round the tower or the sight that lies best, or once round the landing place
    const D = (q, k) => Math.hypot(q[0] - k[0], q[1] - k[1]), T = [...W.megas.map(m => [m[0], m[1], m[2], 120]), ...(fern ? LTI.filter(m => ltRund(m[0], m[1], 164) < frei).map(m => [m[0], m[1], 90, 330]) : [])].filter(m => D(m, a) > m[3] && D(m, b) > m[3]).sort((m, n) => D(m, a) + D(m, b) - D(n, a) - D(n, b))[0], um = T && D(T, a) + D(T, b) - D(a, b) < 900;
    if (um) { const a0 = Math.atan2(a[1] - T[1], a[0] - T[0]), d = angDiff(Math.atan2(b[1] - T[1], b[0] - T[0]), a0), l = d > 0 ? d - 6.2832 : d + 6.2832, r = T[2] + 74, n = Math.max(3, Math.round(Math.abs(l) / 1.05)); for (let k = 1; k < n; k++) via.push([T[0] + Math.cos(a0 + l * k / n) * r, T[1] + Math.sin(a0 + l * k / n) * r]); }
    else for (const r of [210, 165, 125]) { const a0 = Math.atan2(a[1] - b[1], a[0] - b[0]) + .5; via.length = 0; for (let k = 0; k < 7; k++) via.push([b[0] + Math.cos(a0 + k * .9) * r, b[1] + Math.sin(a0 + k * .9) * r]); if (via.every(q => ltRund(q[0], q[1], 24) < frei)) break; }
  }
  for (const q of [...via, b]) { P = P.concat(via.length && p !== a && q !== b ? [q] : ltSuche(p, q, frei).slice(1)); p = q; }
  P = P.filter((q, i) => !i || Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) > 8 || q === b); for (let i = 1; i < P.length - 1; i++) { const u = P[i - 1], q = P[i], w = P[i + 1], h1 = Math.atan2(-(q[0] - u[0]), q[1] - u[1]), h2 = Math.atan2(-(w[0] - q[0]), w[1] - q[1]), d = Math.abs(angDiff(h2, h1)), m = Math.min(Math.hypot(q[0] - u[0], q[1] - u[1]), Math.hypot(w[0] - q[0], w[1] - q[1])) * .48; P[i] = [q[0], q[1], d < .02 ? 0 : Math.min(fern ? 160 : 90, m / Math.tan(d / 2))]; }
  const B1 = bahn(P), n = Math.max(2, Math.ceil(B1.L / 5)), N = [], H = []; for (let i = 0; i <= n; i++) { const q = B1.at(i / n * B1.L), nah = Math.min(Math.hypot(q[0] - a[0], q[1] - a[1]), Math.hypot(q[0] - b[0], q[1] - b[1])); N.push(nah < 12 ? -1e3 : (nah < 80 ? ltEng(q[0], q[1]) : ltRund(q[0], q[1], 17)) + (cityOut(q[0], q[1]) && q[1] > -600 ? Math.min(42, 14 + nah * .45) : 17)); } // out on the island there are trees on the ground
  const L = B1.L, hoch = Math.max(runde ? 165 : fern ? 150 : 118, oben + 85); for (let i = 0; i <= n; i++) { const s = i / n * L; H.push(Math.max(N[i], Math.min(A.z + 9 + .36 * s, hoch, B.z + 9 + .36 * (L - s)))); } const ds = L / n; for (let i = 1; i <= n; i++) H[i] = Math.max(H[i], H[i - 1] - .42 * ds); for (let i = n - 1; i >= 0; i--) H[i] = Math.max(H[i], H[i + 1] - .42 * ds);
  let E = H; for (let r = 0; r < 2; r++) E = E.map((_, i) => { let s = 0; for (let k = -5; k < 6; k++) s += E[clamp(i + k, 0, n)]; return Math.max(s / 11, N[i] - 3); }); return { B: B1, H: E, n, P };
}
const ltHoehe = (W1, s) => { const f = clamp(s / W1.B.L, 0, 1) * W1.n, i = Math.min(W1.n - 1, Math.floor(f)); return lerp(W1.H[i], W1.H[i + 1], f - i); };

// ---------------------------------------------------------------- tickets
const ltPreis = (A, B, k) => { const e = 5 * Math.round((20 + Math.hypot(A.x - B.x, A.y - B.y) * .022) / 5); return 5 * Math.round(e * LTK[k].p * .96 / 5); };
const ltZeit = (A, B) => { const d = Math.hypot(A.x - B.x, A.y - B.y), t = d > 1700 ? d / 50 + 34 : d / 36 + 24; return t < 55 ? 'etwa ' + 10 * Math.round(t / 10) + ' Sekunden' : t < 78 ? 'etwa 1 Minute' : t < 106 ? 'etwa 1 ½ Minuten' : 'etwa ' + Math.round(t / 60) + ' Minuten'; };
const ltZiele = von => { const A = ltOrt(von); return !A || !A.ok ? [] : LTO.filter(o => o !== A && (!o.insel || Stadt.offen)).map(o => ({ id: 'lt:' + o.id, taxi: o, fern: o.insel, name: o.name, note: 'Lufttaxi', nr: '', dauer: ltZeit(A, o), bild: o.bild, von: 'lt:' + von, p: [0, 1, 2].map(k => ltPreis(A, o, k)) })); };
function ltGo(von, z, kl) { // paid: into the helicopter as soon as it is loaded
  const A = ltOrt(von), B = z.taxi, K = LTK[kl], gut = () => LT.state === 2 && Port.state === 2 && B.ok; if (S.fading || LT.warte) return false; if (Law.stars) { toast('Erst die Polizei abhängen, dann darfst du fliegen', 4); sndBuzz(); return false; } if (Coup.s > 1) { toast('Mit der Beute fliegt dich hier niemand', 4); sndBuzz(); return false; }
  if (!kaufe(z.p[kl])) return false; extraClose(); const los = () => fadeOn(() => ltEin(A, B, kl), 450);
  if (gut()) { los(); return true; } LT.warte = true; toast('Das Lufttaxi kommt, einen Moment …', 6);
  Promise.all([brauch('taxi'), B.id === 'hafen' ? brauch('port') : B.id === 'yacht' ? brauch('markt') : B.brauch ? brauch(B.brauch) : 0]).then(() => { ltSchau(); LT.warte = false; if (gut() && S.mode === 'walk') los(); else { S.credits = Math.min(MAXC, S.credits + z.p[kl]); Save.set('credits', S.credits); hud(); toast('Das Lufttaxi kann gerade nicht kommen. Du hast deine Münzen zurück.', 5); } }); return true;
}
function ltEin(A, B, kl) { // called while the picture is dark
  ltRaum(); const K = LTK[kl], s = PLANES[K.m], w = ltWeg(A, B, kl === 2), q = w.B.at(0), hB = w.B.at(w.B.L)[2], dh = angDiff(ltKurs(A, q[2], s), q[2]), z = A.z + .05, c = { plane: s, name: s.name, key: K.m, own: true, taxi: true, tour: { i: 0 }, x: A.x, y: A.y, z: 0, h: q[2] + dh, col: K.col, fly: z, v: 0, vl: 0, vz: 0, yr: 0, thr: 0, spin: 0, rpm: .25, state: 2, pitch: 0, roll: 0, air: true };
  c.rot = carRot(c.h, 0, 0); Planes.push(c); Object.assign(LT, { c, von: A, nach: B, kl, ph: 'an', t: 0, s: 0, v: 0, W: w, info: 0, dh, yw: 0, dhB: angDiff(ltKurs(B, hB, s), hB) }); S.deck = null; S.car = c; Object.assign(S, { mode: 'fly', roof: false, fall: false, air: false, chute: 0, x: c.x, y: c.y, z, vx: 0, vy: 0, vz: 0, lookY: kl ? -.42 : -.30, lookP: -.04, cam: 0, cy: undefined }); R.cubeInit = false; R.expoInit = false; R.shKey = ''; Job.route = null; sndDoor(); hud(); toast('Willkommen im Lufttaxi. Es geht ' + B.zu + '.', 4); sndDing();
}
function ltKurs(o, h, s) { // heading on the ground: as it flies, turned until the tail is clear of totem, trees and lamps
  if (!o.dicht) { const L = o.dicht = [[o.a, LTR + 1.5, .7]], add = (x, y, r) => { const d = Math.hypot(x - o.x, y - o.y); if (d < 17.5) L.push([Math.atan2(y - o.y, x - o.x), d, r]); }; for (const k in W.inst) { const r = /^tree/.test(k) ? 4.2 : /^(lamp|lantern|tl|column)$/.test(k) ? .5 : 0; if (r) for (const p of W.inst[k].list || []) add(p.x, p.y, r * (p.s || 1)); } for (const p of Port.palms || []) add(p[0], p[1], 2.6); }
  const l = (s.loa || 10) * .61, frei = t => { let m = 9; for (const [a, d, r] of o.dicht) { const u = Math.cos(a - t) * d; m = Math.min(m, Math.hypot(u > l ? u - l : u < 3 ? 3 - u : 0, Math.sin(a - t) * d) - r); } return m; }; let b = h, bm = -9;
  for (let k = 0; k < 25; k++) { const q = h + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .2618, m = frei(q - Math.PI / 2); if (m > 2.3) return q; if (m > bm) { bm = m; b = q; } } return b;
}
function ltRaum() { for (const q of LT.weg) forget(q.c); LT.weg.length = 0; ltParkWeg(); }

// ---------------------------------------------------------------- the flight
const LTP = { an: 'Einsteigen', hoch: 'Start', reise: 'Im Flug', runter: 'Landung', da: 'Angekommen' };
function ltLauf(dt) {
  const c = LT.c, w = LT.W, e = q => 1 - Math.exp(-dt * q), L = w.B.L, H0 = ltHoehe(w, 0), z0 = c.fly; LT.t += dt; let acc = 0, bend = 0, up = 0; c.rpm = Math.min(1, c.rpm + dt * (LT.ph === 'an' ? .42 : .8));
  if (LT.ph === 'an') { if (LT.t > 2.4 && c.rpm > .97) { LT.ph = 'hoch'; LT.t = 0; } }
  else if (LT.ph === 'hoch') { const d = H0 - c.fly; c.vz = lerp(c.vz, clamp(d * .8, .9, 7.5), e(1.3)); c.fly += c.vz * dt; up = .8; if (d < 5) LT.ph = 'reise'; }
  if (LT.ph === 'reise') {
    let v = Math.min(LT.von.insel || LT.nach.insel ? 62 : 44, Math.sqrt(2 * 1.7 * Math.max(0, L - LT.s)) + .25); for (const g of w.B.G) if (g.k && g.a + g.l > LT.s) v = Math.min(v, Math.sqrt(4.6 / Math.abs(g.k) + 2 * 1.6 * Math.max(0, g.a - LT.s))); const v0 = LT.v; LT.v += clamp(v - LT.v, -2.6 * dt, 2.7 * dt); acc = (LT.v - v0) / Math.max(dt, 1e-3); LT.s = Math.min(L, LT.s + LT.v * dt); const h = ltHoehe(w, LT.s); c.fly = lerp(c.fly, h, e(1.6)) + (ltHoehe(w, LT.s + LT.v * dt) - h); up = clamp((c.fly - z0) / Math.max(dt, 1e-3) / 9, -1, 1); if (L - LT.s < .25) { LT.ph = 'runter'; LT.v = 0; LT.t = 0; c.vz = Math.min(0, (c.fly - z0) / Math.max(dt, 1e-3)); }
  } else if (LT.ph === 'runter') { const zB = LT.nach.z + .05, d = c.fly - zB; c.vz = lerp(c.vz, -clamp(d * .55, .55, 6.5), e(1.6)); c.fly = Math.max(zB, c.fly + c.vz * dt); up = -.5; if (c.fly <= zB + .01) { LT.ph = 'da'; LT.t = 0; c.vz = 0; sndHit(700, .20, .20); S.shake = .05; sndDing(); toast(LT.nach.name + '. Du kannst jetzt aussteigen.', 3.5); } }
  else if (LT.ph === 'da') { c.rpm = Math.max(.35, c.rpm - dt * 1.1); if (LT.t > 1.5 && !S.fading) { fadeOn(ltRaus, 420); LT.t = -99; } }
  const dreh = LT.ph === 'an' || LT.ph === 'da' || LT.ph === 'hoch' && c.fly - LT.von.z < 6 ? 0 : (LT.ph === 'runter' ? LT.dhB : 0) - LT.dh; LT.yw = LT.ph === 'da' ? 0 : lerp(LT.yw, clamp(dreh * 1.1, -.62, .62), e(2.4)); LT.dh += LT.yw * dt;
  const q = w.B.at(LT.s), g = LT.ph === 'reise' ? q[3] : 0; bend = -clamp(g * LT.v * LT.v / 9.81, -.5, .5) * .9; const frei = c.fly - LT.von.z > 1.5 && LT.ph !== 'da' ? 1 : 0;
  c.vz = LT.ph === 'reise' ? (c.fly - z0) / Math.max(dt, 1e-3) : c.vz; c.x = q[0] + frei * Math.sin(S.time * .7) * .12; c.y = q[1] + frei * Math.cos(S.time * .53) * .12; c.h = q[2] + LT.dh; c.v = LT.v; c.pitch = lerp(c.pitch, clamp(-acc * .055 - LT.v * .0016, -.17, .14), e(1.5)) + frei * Math.sin(S.time * .9) * .0004; c.roll = lerp(c.roll, bend + frei * Math.sin(S.time * .61) * .008, e(1.7)); c.rot = carRot(c.h, c.pitch, c.roll); c.thr = lerp(c.thr, .32 + .3 * c.rpm + Math.max(0, up) * .3, e(3)); c.spin = 42 * c.rpm; c.pa = (c.pa || 0) + c.spin * dt; c.state = 2;
  S.x = c.x; S.y = c.y; S.z = c.fly; S.thr = c.thr; S.brk = 0; S.spd = 0; look(dt, false); const F = floorAt(c.x, c.y, c.fly), h = c.fly - F.z; if (c.rpm > .7 && h < 7 && R.prog.puff && Math.random() < dt * 16) { const a = Math.random() * 6.283, d = [Math.cos(a), Math.sin(a)], r = 3 + Math.random() * 3; puff([c.x + d[0] * r, c.y + d[1] * r, F.z + .1], [d[0] * (4 + Math.random() * 4), d[1] * (4 + Math.random() * 4), .5], .3, 1.9, .9, .09 * (1 - h / 7), [.75, .68, .58]); }
  if (LT.ph === 'reise') for (let i = 0; i < 7 + LTI.length; i++) { // what there is to see
    const T = i < 7 ? W.megas && W.megas[i] : LTI[i - 7]; if (!T || LT.info >> i & 1 || Math.hypot(T[0] - c.x, T[1] - c.y) > T[2] + (i < 7 ? 95 : 0) || i > 6 && (Math.hypot(T[0] - LT.von.x, T[1] - LT.von.y) < 330 || Math.hypot(T[0] - LT.nach.x, T[1] - LT.nach.y) < 330)) continue;
    LT.info |= 1 << i; const d = angDiff(Math.atan2(-(T[0] - c.x), T[1] - c.y), c.h); toast((Math.abs(d) < .3 ? 'Vor dir siehst du ' : d > 0 ? 'Links siehst du ' : 'Rechts siehst du ') + (i < 7 ? LTT[i] + ', ' + Math.round(T[3]) + ' Meter hoch.' : T[3] + '.'), 4); break;
  }
}
const LTI = [[-2840, 532, 700, 'die Burg Falkenstein'], [-1163, 1376, 520, 'die Sternwarte auf dem Schneckenberg'], [-1930, 1990, 620, 'Pinzdorf und seinen See'], [1340, 1580, 560, 'das Dorf Goldfelden'], [-2468, 3435, 800, 'die Passhütte auf 512 Metern'], [-1637, -764, 650, 'das Leuchtturmkap'], [1158, 1040, 420, 'den Flughafen Goldfelden']]; // x, y, from how far, name
const LTT = ['den Kupferturm', 'die Westspitze', 'den Turm Vega', 'die Himmelsnadel', 'den Ringturm', 'den Turm Lyra', 'die Nordspitze'];
function ltSteig(B, h) { // beside the pad, close to the totem, but neither below the tail nor in front of the nose
  const f = fwdOf(h); let best = null, bq = -99; for (const d of [.42, -.42, .8, -.8, 1.2, -1.2, 1.6, -1.6, 2.2, -2.2]) {
    const a = B.a + d, r = LTR + 3.4, dx = Math.cos(a) * r, dy = Math.sin(a) * r, lat = Math.abs(dx * f[1] - dy * f[0]), p = standNear(B.x + dx, B.y + dy), q = Math.min(lat, 6.5) - Math.abs(d) * .5 - Math.hypot(p.x - B.x - dx, p.y - B.y - dy) * .8 - Math.abs(groundZ(p.x, p.y) - B.z) * .7; if (q > bq) { bq = q; best = p; }
  } return best;
}
function ltRaus() { // called while the picture is dark
  const c = LT.c, B = LT.nach; if (!c) return; Object.assign(LT, { c: null, ph: '', W: null }); c.tour = null; c.taxi = false; c.lone = 0; LT.weg.push({ c, t: 0, z: c.fly }); const p = ltSteig(B, c.h); S.car = null; S.mode = 'walk'; goTo(p.x, p.y, Math.atan2(-(B.x - p.x), B.y - p.y)); S.lookY = S.lookP = 0; Stats.fluege = (Stats.fluege || 0) + 1; saveStats(); B.war = S.time; hud(); bigMsg(B.name, 'Danke fürs Mitfliegen', 2.8);
}
function ltEnde() { const c = LT.c; if (!c) return; Object.assign(LT, { c: null, ph: '', W: null }); c.own = true; forget(c); if (S.car === c) { S.car = null; S.mode = 'walk'; } hud(); }
function ltVor() { // straight to the landing
  const c = LT.c; if (!c || S.fading || LT.ph === 'da') return; if (LT.ph === 'runter' || LT.ph === 'reise' && LT.W.B.L - LT.s < 60) { sndBuzz(); toast('Gleich sind wir unten', 2); return; }
  fadeOn(() => { if (LT.c !== c) return; const w = LT.W, B = LT.nach; LT.s = w.B.L; LT.v = 0; LT.ph = 'runter'; LT.t = 0; c.rpm = 1; c.fly = Math.min(ltHoehe(w, LT.s), B.z + 26); c.vz = -3; c.pitch = c.roll = 0; R.shKey = ''; R.cubeInit = false; R.expoInit = false; }, 380);
}
function ltStep(dt) { // helicopters that leave without the player, the one that waits, and order when something else has taken him away
  if (LT.c && S.car !== LT.c && !S.fading) ltEnde(); if ((LT.uhr = (LT.uhr || 0) - dt) < 0) { LT.uhr = .7; ltSchau(); ltPark(); }
  for (let i = LT.weg.length - 1; i >= 0; i--) {
    const q = LT.weg[i], c = q.c, e = r => 1 - Math.exp(-dt * r); q.t += dt; c.rpm = Math.min(1, (c.rpm || 0) + dt * .5); if (q.t > 4.2) { c.air = true; c.vz = lerp(c.vz || 0, c.fly > q.z + 150 ? 0 : 7, e(.9)); c.fly += c.vz * dt; if (c.fly > q.z + 55) { c.v = Math.min(42, c.v + 3.4 * dt); c.h += .10 * dt; } const f = fwdOf(c.h), T = ltFrei(c, f); c.vz += T * dt * 6; c.x += f[0] * c.v * dt; c.y += f[1] * c.v * dt; c.pitch = lerp(c.pitch || 0, c.v > 1 && c.v < 41 ? -.13 : -.03, e(1.4)); }
    c.spin = 42 * c.rpm; c.pa = (c.pa || 0) + c.spin * dt; c.thr = .6; c.rot = carRot(c.h, c.pitch || 0, c.roll || 0); if (q.t > 60 || Math.hypot(c.x - S.x, c.y - S.y) > 900 || R.space) { c.own = true; forget(c); LT.weg.splice(i, 1); }
  }
}
const ltFrei = (c, f) => c.v > 3 && floorAt(c.x + f[0] * 90, c.y + f[1] * 90, 9e3).z > c.fly - 12 ? 1 : 0; // a tower ahead: climb

// ---------------------------------------------------------------- one helicopter waits where the player is
function ltParkWeg() { const p = LT.park; if (!p) return; LT.park = null; p.c.own = true; forget(p.c); p.o.r[4] = -99; R.shKey = ''; }
function ltPark() {
  if (LT.state !== 2 || Port.state !== 2 || R.space) return; const p = LT.park; if (p && (Math.hypot(p.o.x - S.x, p.o.y - S.y) > 420 || LT.c)) ltParkWeg(); if (LT.park || LT.c || LT.weg.length || S.fading) return;
  let o = null, b = 300; for (const q of LTO) { const d = Math.hypot(q.x - S.x, q.y - S.y); if (q.ok && d < b) { b = d; o = q; } } if (!o || b < (R.q.small ? 40 : 75) || S.time - (o.war || -99) < 40) return; const s = PLANES.elster, h = o.a - Math.PI / 2 + .5, c = { plane: s, name: s.name, key: 'elster', own: true, lone: 0, x: o.x, y: o.y, z: 0, h, col: 13, fly: o.z + .05, v: 0, thr: 0, spin: 0, rpm: 0, state: 0, pitch: 0, roll: 0, pa: 1.1 }; c.rot = carRot(h, 0, 0); Planes.push(c); LT.park = { c, o }; o.r[4] = o.z + 2.6; R.shKey = '';
}

// ---------------------------------------------------------------- what the player can do, map, people on board
Acts.unshift(() => { if (S.mode !== 'walk' || R.space || S.deck || LT.warte) return null; const o = ltNah(LTR + 3.6); return o && Math.abs(S.z - o.z) < 2.6 ? { icon: 'heli', t: 'Lufttaxi nehmen', n: 'In jeden Stadtteil, ab ' + Math.min(...ltZiele(o.id).map(z => z.p[0])) + ' Münzen', f: () => tickOpen('lt:' + o.id) } : null; });
const ltPlan = () => LTO.filter(o => o.ok).map(o => ({ x: o.x, y: o.y, icon: 'heli', name: 'Lufttaxi ' + o.name, col: PLAN.taxi }));
function ltMen() { // a second passenger in economy
  const c = LT.c; if (!c || LT.kl || !Men.sit) return; const q = Men.sit[1], p = at3(c.rot, [.34, -.55 - q[1], 1.62 - q[2]], [c.x, c.y, c.fly]); Men.drivers.push({ x: p[0], y: p[1], z: p[2], rot: c.rot, h: c.h, kind: 1, seed: .57, hs: 1, clip: 3, ph: 0 });
}
function ltUi() { // the strip at the top is shared with the airliners
  const c = LT.c, w = LT.W; if (!c || !w) return false; show('flug', true); text('flugZ', 'Lufttaxi ' + LT.nach.zu); text('flugP', LTP[LT.ph] + (LT.ph === 'reise' ? ', ' + kronen(Math.round((c.fly - LT.nach.z) / 5) * 5) + ' m, ' + Math.round(c.v * 3.6) + ' km/h' : '')); vari('flugW', (LT.ph === 'da' ? 100 : clamp(LT.s / w.B.L, 0, 1) * 98).toFixed(1)); show('flugV', LT.ph !== 'da' && LT.ph !== 'runter'); return true;
}
