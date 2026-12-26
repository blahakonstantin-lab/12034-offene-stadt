// The airport from inside: hall, gates and glass ramps. The hall stands turned by half a circle: x to the right as one comes in from the road, y into the house.
'use strict';
const FH = { state: 0, y: -964, z: .15, tor: [0, 0, 0, 0], gate: [0, 0], auf: [false, false], klappe: 0, hier: false, geh: null }, FTOR = [-35, -7, 7, 35], FGX = [-22.75, 22.75]; // doors to the road, gates (A1 stands at world x = +22.75)
const fhX = x => -x, fhY = y => FH.y - y, FROT = carRot(Math.PI, 0, 0), inHalle = (x, y, m = 0) => Math.abs(x) < 56.2 + m && y < FH.y + m && y > FH.y - 42 - m;
const FHALLE = { k: 'halle', c: [.055, .045, .070], a: [.20, .105], b: [.05, .030], ca: [1, .86, .68], cb: [.55, .80, 1] }, FSTEG = { k: 'steg', c: [.045, .050, .065], a: [.16, .085], ca: [1, .95, .86], cb: [1, 1, 1] }, KHALLE = { kind: 0, room: FHALLE, alpha: .11 }, KSTEG = { kind: 0, room: FSTEG, alpha: .11 }, KFTOR = { kind: 0, alpha: .12 };
// ---------------------------------------------------------------- the glass ramp: straight, a bend, straight; places in its own space (x like the hall, y away from the gate)
const SGA = 15.5, SGR = 6, SGT = .925, SGB = SGA + SGR * SGT, SGE = 36.95, stegH = s => .02 + 2.45 * clamp((s - 1) / 34, 0, 1);
function stegWeg(s) { if (s < SGA) return [0, s, 0]; const t = Math.min(SGT, (s - SGA) / SGR), x = -SGR + SGR * Math.cos(t), y = SGA + SGR * Math.sin(t), r = Math.max(0, s - SGB); return [x - r * Math.sin(t), y + r * Math.cos(t), t]; }
function stegOrt(x, y) { // [way along the middle line, distance from it]
  if (y < SGA) return [y, x]; const dx = x + SGR, dy = y - SGA, a = Math.atan2(dy, dx); if (a < SGT) return [SGA + SGR * a, Math.hypot(dx, dy) - SGR]; const ox = x + SGR - SGR * Math.cos(SGT), oy = y - SGA - SGR * Math.sin(SGT), c = Math.cos(SGT), s = Math.sin(SGT); return [SGB - ox * s + oy * c, ox * c + oy * s];
}
DECKS.steg = { tower: true, eigen: true, near: 1, start: [0, .8, .02, 0], f: [(x, y) => { if (y < -.6 || y > 33) return undefined; const [s, d] = stegOrt(x, y); return Math.abs(d) < 1.02 && s > -.6 && s < SGE + .25 ? stegH(s) : undefined; }], s: [], b: [] };
const STEGC = FGX.map((gx, i) => ({ x: fhX(gx), y: fhY(42), z: FH.z, h: Math.PI, v: 0, hull: 'steg', name: 'Gate A' + (i + 1), rot: FROT, gate: i }));

async function flugLoad() { // after the airport itself
  if (FH.state || Port.state !== 2) return; FH.state = 1;
  try {
    const [h, b] = await loadPack('a/flug.json'); await rest(30); if (R.lost) return; if (!R.prog.room) await roomLoad(); if (R.lost) return; buildMeshes(h, b, k => k.replace(/^steg/, 'bruecke')); await rest(30); Object.assign(FHALLE, h.info.halle, { x: 0 }); Object.assign(FSTEG, h.info.steg, { x: 0 });
    const wall = r => { r.innen = true; addRect(r); return r; }, box = r => wall([-r[2], fhY(r[3]), -r[0], fhY(r[1]), FH.z + r[4]]); if (Port.term) Port.term[5] = 9; // the roof stays, below it people can walk
    addRect([-92.6, -1006.6, -56.4, -963.4, 17]); addRect([56.4, -1006.6, 92.6, -963.4, 17]); for (const r of FHALLE.box) box(r); for (const c of FHALLE.cir) addCirc(-c[0], fhY(c[1]), c[2]);
    FH.gw = FGX.map(x => box([x - 1.13, 41.86, x + 1.13, 42.14, 3])); FH.kw = [-5.6, 5.6].map(x => box([x - .72, 15.75, x + .72, 16.05, 1.6])); FH.aw = box([-2, 18.4, 2, 18.8, 3]); FH.lw = box([40.08, 25.1, 40.32, 26.9, 3]); // gates, barriers, way out, door of the lounge: open and shut by the game
    for (const c of STEGC) for (const [s, u] of [[12.8, 1], [12.8, -1], [20.4, 1], [20.4, -1], [28, 1], [28, -1], [33.4, 1.1], [33.4, -1.1]]) { const [x, y, a] = stegWeg(s), p = [x + u * Math.cos(a), y + u * Math.sin(a)]; addCirc(c.x - p[0], c.y - p[1], .25); }
    for (const c of STEGC) for (let s = 2.3; s < 14.5; s += 1.05) { const [x, y] = stegWeg(s); addCirc(c.x - x, c.y - y, 1.3); } // nobody gets below the low end
    Grounds.unshift((x, y) => inHalle(x, y) ? FH.z + .02 : undefined); Areas.unshift({ x0: -56, x1: 56, y0: fhY(42), y1: FH.y, name: 'Abflughalle' }, { x0: -56, x1: 56, y0: fhY(42), y1: fhY(18.6), name: 'Gates A1 und A2' }); FH.state = 2; tafelLoad(); R.shKey = ''; R.cubeInit = false; if (Hub.on && Hub.tab === 'map') bigDraw();
  } catch (e) { console.warn('flug', e); FH.state = 3; }
}

// ---------------------------------------------------------------- picture
const fhNah = cam => FH.state === 2 && !R.space && Math.hypot(cam[0], cam[1] + 985) - 104 < 230 * R.q.far;
function fhQueue(P, cam, shadow, cube) {
  if (!fhNah(cam)) return; const k = R.q.nah || 1, lx = -cam[0], ly = FH.y - cam[1], drin = inHalle(cam[0], cam[1]) && cam[2] < 12;
  for (let i = 0; i < 4; i++) { const x0 = -56 + 28 * i, d = Math.hypot(Math.max(0, x0 - lx, lx - x0 - 28), Math.max(0, -ly, ly - 42), Math.max(0, cam[2] - 8)); if (!boxIn(P, -(x0 + 14), FH.y - 21, 8, 14.2, 22.5, 9)) continue; const l = shadow ? (R.q.small || d > 40 ? 2 : 1) : cube ? (drin ? 1 : 2) : d < 7 ? 0 : d < 55 * k ? 1 : 2; put(TP, FROT, 0, FH.y, FH.z, 1, FHALLE.c, 0); queue('halle' + 'abcd'[i] + l, TP, 0, 1, KHALLE); }
  for (const c of STEGC) { const d = Math.max(0, Math.hypot(c.x + 7 - cam[0], c.y - 15 - cam[1]) - 18); if (d > 300 || !boxIn(P, c.x + 7, c.y - 15, 2.6, 9.5, 17, 3.2)) continue; put(TP, FROT, c.x, c.y, c.z, 1, FSTEG.c, 0); queue('bruecke' + (shadow ? 1 : cube ? 2 : d < 6 ? 0 : d < 70 * k ? 1 : 2), TP, 0, 1, KSTEG); }
  if (cube) return; const leaf = (m, x, y, w) => { put(TP, w, -x, fhY(y), FH.z, 1, WHITE, 0); queue(m, TP, 0, 1, KFTOR); };
  FTOR.forEach((x, i) => { for (const s of [-1, 1]) leaf('ftuer', x + s * (.95 + 1.84 * FH.tor[i]), .10, FROT); }); FGX.forEach((x, i) => { for (const s of [-1, 1]) leaf('fgate', x + s * (.565 + 1.06 * FH.gate[i]), 42.02, FROT); });
  if (Math.hypot(lx, ly - 16) < 60) for (const x of [-5.6, 5.6]) for (const s of [-1, 1]) { const a = (s < 0 ? 0 : Math.PI) + s * FH.klappe * 1.45; leaf('fklappe', x + s * .70, 15.9, carRot(Math.PI + a, 0, 0)); }
  if (Math.hypot(lx - 40, ly - 26) < 60) for (const s of [-1, 1]) leaf('fgate', 40.2, 26 + s * (.46 + .86 * (FH.lounge || 0)), carRot(-Math.PI / 2, 0, 0));
}
// ---------------------------------------------------------------- people: staff, those who wait, and some who pull their suitcase through the hall
const FWEG = [[[-7, -1], [-7, 5], [-12, 8], [-20, 10.6], [-21, 11.6]], [[7, -1], [7, 5], [2, 7.2], [-1.2, 9.6]], [[35, -1], [35, 6], [44, 10], [49.8, 8]], [[-35, -1], [-35, 6], [-46, 9], [-51.4, 8]], [[0, 23], [0, 27], [-14, 29], [-19, 38], [-22.75, 39.6]], [[2.5, 23.4], [12, 25], [19, 29], [27, 38.4]], [[-30, 25.4], [-38, 29], [-47, 30], [-52.6, 27]]];
function fhMen(cam) {
  if (FH.state !== 2 || R.space || !Men.info || Math.abs(cam[0]) > 120 || Math.abs(cam[1] + 985) > 90 || cam[2] > 40) return; const t = R.time, far = R.q.small ? 42 : 95, add = m => { m.li = LI; Men.drivers.push(m); };
  for (const m of FHALLE.men) { const x = -m[0], y = fhY(m[1]); if (Math.hypot(x - cam[0], y - cam[1]) > far) continue; const h = m[3] + Math.PI; add({ x, y, z: FH.z + m[2], rot: carRot(h, 0, 0), h, kind: m[4], seed: m[5], hs: 1, clip: m[6] === 4 && m[2] < -.42 ? lehnClip(m[4]) : m[6], ph: (t * (m[6] === 1 ? .15 : .12) + m[5]) % 1 }); }
  if (!FH.geh) { const r = rng(77); FH.geh = FWEG.flatMap((p, i) => { let l = 0; const L = [0]; for (let k = 1; k < p.length; k++) L.push(l += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])); return [0, 1].map(j => ({ p, L, l, v: 1.05 + r() * .4, f: r() * 90, kind: Math.floor(r() * 3), seed: r(), hs: .94 + r() * .1, rast: 6 + r() * 14 })); }); }
  for (const m of FH.geh) { const T = 2 * (m.l / m.v + m.rast), u = (t + m.f) % T, half = T / 2, back = u > half, w = Math.min(m.l, (back ? u - half : u) * m.v), s = back ? m.l - w : w; let k = 1; while (k < m.L.length - 1 && s > m.L[k]) k++; const a = m.p[k - 1], b = m.p[k], q = (s - m.L[k - 1]) / (m.L[k] - m.L[k - 1]), lx = lerp(a[0], b[0], q), ly = lerp(a[1], b[1], q), x = -lx, y = fhY(ly); if (Math.hypot(x - cam[0], y - cam[1]) > far) continue; const steht = w >= m.l, d = back ? -1 : 1, h = Math.atan2(-(a[0] - b[0]) * d, (a[1] - b[1]) * d) + (steht && back ? Math.PI : 0), inf = Men.info[Men.kinds[m.kind]], hh = steht ? Math.atan2(-(a[0] - b[0]), a[1] - b[1]) * 1 + (back ? Math.PI : 0) : h; add({ x, y, z: FH.z + .02, zz: FH.z + .02, h: hh, rot: carRot(hh, 0, 0), kind: m.kind, seed: m.seed, hs: m.hs, clip: steht ? 1 : 0, ph: steht ? (t * .15 + m.seed) % 1 : w / (inf.walk * m.hs) % 1 }); }
}
// ---------------------------------------------------------------- doors, barriers, gates
const fhT = () => { const T = FL.ticket, z = T && flugNach(T.z); return z && z.von === 'stadt' ? { ...T, z } : null; }; // the ticket, if it starts here
function flugStep(dt) {
  if (FH.state !== 2) return; const D = S.deck, steg = D && D.d === DECKS.steg ? D : null, L = [S].concat(Net.men || []).filter(o => o !== S || S.mode === 'walk' && !D), near = Math.abs(S.y + 985) < 60 && Math.abs(S.x) < 90, lx = -S.x, ly = FH.y - S.y; FH.hier = near && S.mode === 'walk' && !D && inHalle(S.x, S.y); FHALLE.hier = FH.hier; FSTEG.hier = !!steg; if (FH.war !== FH.hier) { FH.war = FH.hier; R.expoFast = 1; if (FH.hier && !Save.get('hint3.halle', 0)) { Save.set('hint3.halle', 1); toast('Tickets gibt es am Schalter in der Mitte und an den Automaten', 5); } } if (!near) return;
  FTOR.forEach((x, i) => { const on = L.some(o => Math.abs(o.x + x) < 2.6 && Math.abs(o.y - FH.y) < 3.6), o = FH.tor[i]; FH.tor[i] = clamp(o + (on ? dt * 1.7 : -dt * 1.1), 0, 1); if (on && !o) sndSlide(); });
  const T = fhT(), auf = (r, on, top) => { r[4] = on ? -9 : top; }, durch = FH.durch > S.time; FH.klappe = clamp(FH.klappe + (durch ? dt * 2.6 : -dt * 1.8), 0, 1); for (const r of FH.kw) auf(r, durch, 1.6);
  if (ly > 18.9 && ly < 22.4 && Math.abs(lx) < 2.2) FH.raus = true; else if (ly < 17.9 || ly > 22.8 || Math.abs(lx) > 2.8) FH.raus = false; auf(FH.aw, FH.raus, 3);
  const lo = FH.hier && Math.hypot(lx - 40.2, ly - 26) < 2.7 && (lx > 40.4 || !!T && T.kl > 0); FH.lounge = clamp((FH.lounge || 0) + (lo ? dt * 1.9 : -dt * 1.3), 0, 1); auf(FH.lw, FH.lounge > .45, 3);
  FGX.forEach((x, i) => { const on = steg ? steg.c.gate === i && steg.y < 5.5 : FH.hier && !!T && T.z.g === i && Math.hypot(lx - x, ly - 42) < 3.4, o = FH.gate[i]; FH.gate[i] = clamp(o + (on ? dt * 1.9 : -dt * 1.3), 0, 1); if (on && !o) sndSlide(); auf(FH.gw[i], FH.gate[i] > .45, 3); if (!S.deck && S.mode === 'walk' && ly > 42.05 && ly < 43.4 && Math.abs(lx - x) < 1.1 && FH.gate[i] > .3) stegAn(i, .5, false, lx - x, ly - 42); });
  if (steg && steg.y < -.42) { S.deck = null; S.z = groundZ(S.x, S.y); S.air = false; R.cubeInit = false; hud(); }
}
function stegAn(i, s, heim, x0, y0) { // onto the ramp: from the gate, or from the aircraft and looking at the hall
  const c = STEGC[i], [x, y, t] = stegWeg(s), z = stegH(s), X = x0 === undefined ? x : x0, Y = y0 === undefined ? y : y0; S.mode = 'walk'; S.deck = { c, d: DECKS.steg, x: X, y: Y, z, g: z, h: c.h }; if (heim) Object.assign(S, { yaw: c.h + t + Math.PI, pitch: 0, vx: 0, vy: 0 }); S.vz = 0; S.air = false; deckPin(); R.cubeInit = false; hud();
}
function fhAct() {
  if (FH.state !== 2 || S.mode !== 'walk' || R.space) return null; const D = S.deck, T = fhT(); if (D) { if (D.d !== DECKS.steg || stegOrt(D.x, D.y)[0] < 32.6 || !T || T.z.g !== D.c.gate) return null; return { icon: 'plane', t: 'An Bord gehen', n: T.z.nr + ', Platz ' + T.s, f: () => flugRein(T.z, false) }; }
  if (!FH.hier) return null; const x = -S.x, y = FH.y - S.y, ax = Math.abs(x), at = (a, b, r) => Math.hypot(x - a, y - b) < r;
  if (ax < 5.4 && y > 7.2 && y < 10.4 || Math.abs(ax - 14) < 1.6 && y > 4.8 && y < 7.2 || Math.abs(ax - 26) < 7.8 && y > 10.8 && y < 13.1) return { icon: 'plane', t: T ? 'Deine Bordkarte' : 'Flugticket kaufen', n: T ? T.z.nr + ', ' + T.z.name : 'Economy, Business oder First', f: () => tickOpen('stadt') };
  if (Math.abs(ax - 5.6) < 1.6 && y > 13.4 && y < 16.1 && !(FH.durch > S.time)) return { icon: 'key', t: 'Bordkarte scannen', n: T ? 'Weiter zu Gate A' + (T.z.g + 1) : 'Du brauchst erst ein Ticket', f: () => { if (!T) { sndBuzz(); toast('Hier geht es nur mit Bordkarte weiter. Tickets gibt es am Schalter.', 4); return; } FH.durch = S.time + 7; sndPing(1180, 0, .12); sndPing(1570, .10, .10); toast('Guten Flug! Gate A' + (T.z.g + 1) + ' ist hinten ' + (T.z.g ? 'rechts' : 'links') + '.', 4); } };
  if (x > 48.8 && x < 51.4 && y > 2.6 && y < 12.4) return { icon: 'cup', t: 'Kaffee trinken', n: '6 Münzen, macht flinke Beine', f: () => { if (kaufe(6)) flink(120, 'Köstlich! Zwei Minuten lang läufst du schneller.'); } };
  if (x < -50 && y > 5 && y < 11) return { icon: 'key', t: 'Mietwagen', n: '20 Münzen pro 10 Sekunden', f: () => { const q = MIETORTE.find(o => o.name === 'Flughafen'); sndUi(); toast('Dein Mietwagen wartet auf dem Parkplatz vor der Halle, am orangen Schild', 4.5); if (q) fadeOn(() => goTo(q.s[0], q.s[1] - .6, 0)); } };
  if (at(-44, 36.4, 2.2)) return { icon: 'bag', t: 'Nackenkissen kaufen', n: '15 Münzen', f: () => { if (Save.get('kissen', 0)) toast('Du hast schon eins. Es ist sehr bequem.', 3); else if (kaufe(15)) { Save.set('kissen', 1); sndGood(); toast('Weich wie eine Wolke. Damit schläft es sich gut im Flugzeug.', 4); } } };
  if (x > 51.2 && x < 53.7 && y > 25.8 && y < 34) return { icon: 'glass', t: 'Getränk nehmen', n: 'In der Lounge gratis', f: () => flink(90, 'Holunder mit Minze, eiskalt. Du fühlst dich leicht und schnell.') };
  if (at(39.2, 26, 1.9) && !(T && T.kl)) return { icon: 'lock', t: 'Lounge', n: 'Mit Business oder First', f: () => { sndBuzz(); toast('Die Lounge ist für Gäste mit Business- oder First-Ticket', 4); } };
  for (let i = 0; i < 2; i++) if (Math.abs(x - FGX[i]) < 1.8 && y > 39.2 && !(T && T.z.g === i)) return { icon: 'lock', t: 'Gate A' + (i + 1), n: T ? 'Dein Flug geht von Gate A' + (T.z.g + 1) : 'Nur mit Ticket', f: () => { sndBuzz(); toast(T ? 'Du bist am falschen Gate. Dein Flug geht von Gate A' + (T.z.g + 1) + '.' : 'Ein Ticket bekommst du am Schalter in der Halle', 4); } };
  return null;
}
Acts.unshift(fhAct);
