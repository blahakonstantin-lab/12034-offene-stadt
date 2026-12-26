// Nine more helicopters, from the small one with a glass ball to the flying crane, and the heliport: round leaves on the water in front of the beach.
'use strict';
// rk: main rotor, tr: small rotor at the tail with its axis, tone: pitch of the blades' beat, blue: blue lights and siren, salon: seat of a passenger, tank: carries water, beam: search light
const heliOf = (key, name, kind, o) => ({ neu: true, pk: 'heli', raw: true, heli: true, hover: key, mesh: key, name, kind, vr: 0, gear: false, tone: 1, ...o });
Object.assign(PLANES, {
  kolibri: heliOf('kolibri', 'Kolibri', 'Kleiner Hubschrauber', { top: 42, len: 7.4, r: 1.2, span: 5, door: 1.1, doorY: .4, base: 1.4, cam: 12, cull: 6.5, lod: [24, 95], loa: 8, rk: 'rot2', tr: ['tr2', 0, .79], tone: 1.25 }),
  elster: heliOf('elster', 'Elster', 'Lufttaxi', { top: 55, len: 6.6, r: 1.6, span: 4.6, door: 1.1, doorY: .2, base: 1.5, cam: 13, cull: 6, lod: [26, 100], loa: 9.1, rk: 'er3', still: true, tone: 2.1 }),
  samariter: heliOf('samariter', 'Samariter', 'Rettungshubschrauber', { top: 71, len: 10.5, r: 1.5, span: 5.5, door: 1.3, doorY: .6, base: 1.7, cam: 16, cull: 8, lod: [32, 120], loa: 13, rk: 'rot4', blue: 2 }),
  falke: heliOf('falke', 'Falke', 'Polizeihubschrauber', { top: 76, len: 9.8, r: 1.4, span: 5.5, door: 1.2, doorY: .4, base: 1.6, cam: 15.5, cull: 8, lod: [32, 120], loa: 12.9, rk: 'rot4', tr: ['tr2', 0, .95], blue: 1, beam: true }),
  monarch: heliOf('monarch', 'Monarch', 'Luxushubschrauber', { top: 82, len: 11, r: 1.5, span: 5.5, door: 1.3, doorY: .8, base: 1.7, cam: 16.5, cull: 8.5, lod: [32, 125], loa: 13.1, rk: 'rot4', tr: ['tr2', 0, .95], tone: .95, salon: [.40, -1.30, 1.92] }),
  saebel: heliOf('saebel', 'Säbel', 'Schneller Hubschrauber', { top: 136, len: 10.4, r: 1.4, span: 5, door: 1.2, doorY: 1.0, base: 1.9, cam: 16, cull: 8, lod: [32, 125], loa: 10.6, rk: 'rots', tr: ['pp6', 1, 1.05], tone: 1.15 }),
  palazzo: heliOf('palazzo', 'Palazzo', 'Großer Luxushubschrauber', { top: 85, len: 15.6, r: 2.0, span: 8, door: 1.8, doorY: 1.9, base: 2.4, cam: 25, cull: 13, lod: [48, 180], loa: 20.8, rk: 'rot5', tr: ['tr4', 0, 1.55], tone: .74, salon: [.42, -1.55, 2.12] }),
  titan: heliOf('titan', 'Titan', 'Transporthubschrauber', { top: 84, len: 16, r: 2.1, span: 7.5, door: 1.9, doorY: 4.4, base: 2.8, cam: 30, cull: 16, lod: [55, 200], loa: 26, rk: 'rot3', tone: .62 }),
  kranich: heliOf('kranich', 'Kranich', 'Löschhubschrauber', { top: 60, len: 17, r: 2.2, span: 8.8, door: 1.7, doorY: 4.5, base: 2.8, cam: 32, cull: 16, lod: [55, 200], loa: 24, rk: 'rot6', tr: ['tr4', 0, 1.7], tone: .68, tank: true, stunt: true })
});
const HO = { back: 12, e: 2.1, low: 1.1, max: 1700, spool: 1.8, nose: .17, bank: .017, up: 9, down: 7.5, yaw: 1.15, R: 2.8 };
Object.assign(HOVER, {
  kolibri: { ...HO, acc: 7.6, drag: .18, yaw: 1.5, up: 7, e: 2.8, R: 2.2, max: 1300, spool: 1.4, nose: .19 }, elster: { ...HO, acc: 9.4, drag: .17, yaw: 1.45, up: 8, e: 3.2, R: 2.6, max: 1400, spool: .9, nose: .13 },
  samariter: { ...HO, acc: 9.6, drag: .135 }, falke: { ...HO, acc: 11.2, drag: .147, yaw: 1.4, e: 2.6, up: 10 }, monarch: { ...HO, acc: 11, drag: .134, up: 10, nose: .14 }, saebel: { ...HO, acc: 20, drag: .147, yaw: 1.35, up: 14, e: 2.6, max: 3000, nose: .13, bank: .014 },
  palazzo: { ...HO, acc: 8.6, drag: .101, yaw: .85, e: 1.5, R: 4, nose: .12, spool: 2.6, low: 1.5 }, titan: { ...HO, acc: 7.6, drag: .090, yaw: .75, e: 1.3, R: 5, nose: .11, spool: 3, low: 1.6 }, kranich: { ...HO, acc: 6.2, drag: .103, yaw: .8, e: 1.35, R: 5, nose: .12, spool: 3, low: 1.6 }
});
for (const [m, price, type] of [['kolibri', 8000, 'Kleiner Hubschrauber mit Glaskugel'], ['elster', 28000, 'Lufttaxi mit acht leisen Rotoren'], ['falke', 48000, 'Polizeihubschrauber mit Blaulicht und Suchlicht'], ['samariter', 60000, 'Rettungshubschrauber mit Blaulicht'], ['monarch', 120000, 'Luxushubschrauber mit Ledersalon'], ['saebel', 180000, 'Der schnellste: 490 km/h'], ['titan', 220000, 'Transporthubschrauber mit zwei Rotoren'], ['kranich', 260000, 'Löschhubschrauber mit 9000 Litern Wasser'], ['palazzo', 480000, 'Fliegendes Wohnzimmer, 21 Meter lang']]) SHOP.push({ m, k: 'l', air: m, price, type });
{ const L = SHOP.filter(q => q.k === 'l' && q.price).sort((a, b) => a.price - b.price), R0 = SHOP.filter(q => !(q.k === 'l' && q.price)); SHOP.length = 0; const at = R0.findIndex(q => q.k === 'l'); SHOP.push(...(at < 0 ? [...R0, ...L] : [...R0.slice(0, at), ...L, ...R0.slice(at)])); }
const planeReady = s => !s.neu || !!s.lt || (s.pk ? Heli : Luft).state === 2;

const Heli = { state: 0, H: null, free: null, men: [], seg: [] };
// what stands on the leaves: aircraft, heading, distance and height of the view in the shop
const HELIP = { kolibri: [2.7, 13, 1.5], elster: [3.5, 13.5, 1.5], samariter: [2.75, 16, 1.7], falke: [3.6, 15, 1.6], monarch: [2.8, 16, 1.7], saebel: [3.45, 15.5, 1.8], palazzo: [2.75, 24, 2.5], titan: [3.5, 30, 3.0], kranich: [2.7, 30, 3.0] };
function leafAt(x, y) { // 2 on a leaf, 1 on the bridge
  const H = Heli.H; if (!H || x < 440 || x > 672 || y > -459.4 || y < -674) return 0; for (const l of H.leaf) if (Math.hypot(x - l.x, y - l.y) < l.r - .05) return 2; for (const s of Heli.seg) { const rx = x - s[0], ry = y - s[1], t = clamp((rx * s[2] + ry * s[3]) / s[4], 0, 1), dx = rx - s[2] * t, dy = ry - s[3] * t; if (dx * dx + dy * dy < s[5]) return 1; } return 0;
}
const nearLeaf = (x, y) => Math.abs(x - 556) < 150 && y < -455 && y > -700;
async function heliLoad() {
  if (Heli.state || Luft.state !== 2 || Boote.state !== 2) return; Heli.state = 1;
  try {
    const [h, b] = await loadPack('a/heli.json'); await rest(30); if (R.lost) return; buildMeshes(h, b); const I = h.info, H = Heli.H = I.hport; for (const k in PLANES) if (PLANES[k].pk === 'heli') Object.assign(PLANES[k], { eye: I[k].eye, rot: I[k].rot, tail: I[k].tail, RR: I[PLANES[k].rk].R });
    const S1 = H.stem; for (let i = 0; i + 2 < S1.length; i += 2) { const a = S1[i], c = S1[i + 2], d = [c[0] - a[0], c[1] - a[1]]; Heli.seg.push([a[0], a[1], d[0], d[1], d[0] * d[0] + d[1] * d[1], 2.24 * 2.24]); } for (const l of H.leaf) { const a = S1[l.k], d = [l.x - a[0], l.y - a[1]]; Heli.seg.push([a[0], a[1], d[0], d[1], d[0] * d[0] + d[1] * d[1], 1.6 * 1.6]); }
    const add = (m, x, y, hd, lod, rad, o) => Port.list.push({ m, x, y, z: 0, h: hd || 0, lod, rad, c: WHITE, w: 0, s: 1, hgt: 4, ...o }); for (const m of ['hport', 'hleaf']) add(m, H.o[0], H.o[1], 0, [360, 900], 128, { hgt: 8, c: PAINT[5] });
    // boats keep away from columns and leaves
    for (const l of H.leaf) for (const [u, v] of [[.93, .38], [.38, .93], [.72, .72]]) Sea.walls.push([l.x - l.r * u, l.y - l.r * v, l.x + l.r * u, l.y + l.r * v]); for (const s of Heli.seg.slice(0, -H.leaf.length)) if (s[1] < -500) { const w = 2.3; Sea.walls.push([Math.min(s[0], s[0] + s[2]) - w, Math.min(s[1], s[1] + s[3]) - w, Math.max(s[0], s[0] + s[2]) + w, Math.max(s[1], s[1] + s[3]) + w]); }
    // the glass room: panes all round, one of them is the door; bar, stools, sofas
    const [rx, ry, aw] = H.room; for (let k = 1; k < 24; k++) for (const o of [-.33, 0, .33]) { const a = aw + (k + o) * Math.PI / 12; addCirc(rx + Math.cos(a) * 5.2, ry + Math.sin(a) * 5.2, .16); } addCirc(rx, ry, 1.75); for (let i = 0; i < 8; i++) { const a = aw + Math.PI / 8 + i * Math.PI / 4; addCirc(rx + Math.cos(a) * 2.35, ry + Math.sin(a) * 2.35, .16); } for (let i = -1; i < 2; i++) { const a = aw + Math.PI + i * .85, q = [-Math.sin(a), Math.cos(a)]; for (const o of [-.6, 0, .6]) addCirc(rx + Math.cos(a) * 4.2 + q[0] * o, ry + Math.sin(a) * 4.2 + q[1] * o, .36); }
    for (const l of H.leaf) { const q = HELIP[l.m]; if (!q) continue; const s = PLANES[l.m], c = { plane: s, name: s.name, sale: true, x: l.x, y: l.y, z: .014, h: q[0], col: airCol(l.m), fly: 0, v: 0, thr: 0, spin: 0, state: 0, pa: .35 + l.x % 1.3 }, f = fwdOf(q[0]); c.x -= f[0] * (s.len > 14 ? -1 : -1.2); c.y -= f[1] * (s.len > 14 ? -1 : -1.2); c.rot = carRot(c.h, 0, 0); LUFTP.push({ m: l.m, x: c.x, y: c.y, h: q[0], d: q[1], mid: q[2], car: c, heli: true }); Luft.sale.push(c); for (let o = -s.len * .44; o <= s.len * .34; o += Math.max(.9, s.r * 1.1)) addCirc(c.x + f[0] * o, c.y + f[1] * o, s.r * .66); const a = l.a + Math.PI - .30, sx = l.x + Math.cos(a) * (l.r - .9), sy = l.y + Math.sin(a) * (l.r - .9); add('stele', sx, sy, l.a - Math.PI / 2, null, 1, { hgt: 2, far: 160 }); addCirc(sx, sy, .2); }
    { const l = H.leaf.find(q => q.m === 'rund'), q = HELIP.kolibri, s = PLANES.kolibri, c = { plane: s, name: s.name, spot: { x: l.x, y: l.y, h: q[0] }, x: l.x, y: l.y, z: 0, h: q[0], col: 9, fly: 0, v: 0, thr: 0, spin: 0, state: 0, pa: .6, free: true }; c.rot = carRot(c.h, 0, 0); Heli.free = c; const i = Planes.findIndex(p => p.own || p.ai || p.net); Planes.splice(i < 0 ? Planes.length : i, 0, c); }
    for (let i = 14; i < S1.length - 3; i += 13) { const a = S1[i], n = S1[i + 1], d = Math.hypot(n[0] - a[0], n[1] - a[1]), sd = i % 2 ? 1 : -1, x = a[0] - (n[1] - a[1]) / d * 1.98 * sd, y = a[1] + (n[0] - a[0]) / d * 1.98 * sd; if (H.leaf.some(l => Math.hypot(S1[l.k][0] - x, S1[l.k][1] - y) < 3.4)) continue; Sea.list.push({ m: 'jlamp', x, y, z: 0, h: 0, lod: null, rad: 1, hgt: 3, c: WHITE }); Heli.men.lamp = (Heli.men.lamp || []).concat([[x, y]]); }
    // crew, guests and two at the bar: place, heading, kind, looks
    const at = (m, a, r) => { const l = H.leaf.find(q => q.m === m); return [l.x + Math.cos(l.a + Math.PI + a) * r, l.y + Math.sin(l.a + Math.PI + a) * r]; }; Heli.men.push([...at('monarch', .62, 7.4), 2.6, 0, .21], [...at('palazzo', .5, 10.6), 3.0, 1, .64], [...at('palazzo', .43, 10.2), -1.9, 0, .33], [...at('falke', .7, 7.2), 1.0, 0, .47], [...at('samariter', .66, 7.2), -.4, 1, .82], [...at('titan', .52, 11.4), .3, 0, .09], [rx + Math.cos(aw + 2.2) * 3.2, ry + Math.sin(aw + 2.2) * 3.2, aw + 2.2 + Math.PI / 2, 1, .55], [rx + Math.cos(aw - 1.9) * 3.2, ry + Math.sin(aw - 1.9) * 3.2, aw - 1.9 + Math.PI / 2, 2, .71]);
    Grounds.unshift((x, y) => leafAt(x, y) ? .014 : undefined); Lands.push((x, y) => leafAt(x, y) > 0); Areas.unshift({ x0: 440, x1: 672, y0: -674, y1: -461, name: 'Heliport' }); Port.list.sort((a, c) => a.m < c.m ? -1 : 1); Heli.state = 2; if (Show.on) Show.set(Show.i); R.shKey = ''; R.cubeInit = false; if (Hub.on && Hub.tab === 'map') bigDraw();
  } catch (e) { console.warn('heli', e); Heli.state = 3; }
}
Acts.unshift(() => { // the machines on the leaves
  if (Heli.state !== 2 || S.mode !== 'walk' || R.space || S.deck || S.z > 3 || !nearLeaf(S.x, S.y)) return null; let b = null, bd = 4.2; for (const p of LUFTP) if (p.heli) { const s = PLANES[p.m], f = fwdOf(p.h), rx = S.x - p.x, ry = S.y - p.y, a = clamp(rx * f[0] + ry * f[1], -s.len * .5, s.len * .4), d = Math.hypot(rx - f[0] * a, ry - f[1] * a) - s.r; if (d < bd) { bd = d; b = p; } } if (!b) return null; const s = PLANES[b.m], i = airShop(b.m), mine = owns(SHOP[i]);
  return { icon: 'heli', t: mine ? 'Losfliegen' : 'Ansehen', n: s.kind + ' ' + s.name, f: () => { sndUi(); if (mine) driveOwn(b.m, airCol(b.m)); else { Show.at = null; Show.i = i; hubOpen('cars'); } } };
});

// ---------------------------------------------------------------- picture: rotors, their veil when they turn fast
const RA = [[0, 1, 0, -1, 0, 0, 0, 0, 1], [1, 0, 0, 0, 1, 0, 0, 0, 1]]; // turns the veil's axis (y) to x, or leaves it
function heliRotors(c, m, z, d, shadow) {
  const s = c.plane, o = [c.x, c.y, z], fast = c.spin > 20 && !shadow, a0 = c.pa || 0; if (s.still && d > 260) return;
  s.rot.forEach((p, i) => { const P = at3(m, p, o), a = (a0 * (s.still ? 2.2 : 1) + i * .77) * (i & 1 ? -1 : 1), u = Math.cos(a), v = Math.sin(a), Q = mul3(m, [u, -v, 0, v, u, 0, 0, 0, 1]); if (fast) { put(RP, Q, P[0], P[1], P[2], s.RR / 5.02, WHITE, 0); queue('rdisc', RP, 0, 1, KPORT); if (s.still || d > 90) return; put(RP, Q, P[0], P[1], P[2], 1, WHITE, 0); queue('hub' + s.rk.slice(3), RP, 0, 1, KPORT); } else { put(RP, Q, P[0], P[1], P[2], 1, WHITE, 0); queue(s.rk, RP, 0, 1, KPORT); } });
  if (!s.tr || d > 200) return; const [k, ax, r] = s.tr, a = a0 * 3.1; for (const p of s.tail) { const P = at3(m, p, o); if (fast && r < 1.2) { const u = Math.cos(a), v = Math.sin(a); put(RP, mul3(mul3(m, RA[ax]), [u, 0, v, 0, 1, 0, -v, 0, u]), P[0], P[1], P[2], r, WHITE, 0); queue('pdisc', RP, 0, 1, KPORT); } else { const u = Math.cos(a), v = Math.sin(a); put(RP, mul3(m, ax ? [u, 0, v, 0, 1, 0, -v, 0, u] : rotX3(a)), P[0], P[1], P[2], 1, WHITE, 0); queue(k, RP, 0, 1, KPORT); } }
}
function heliMen(cam) { // people of the heliport, and the pilot when the player sits in the saloon
  if (Heli.state === 2 && Math.hypot(cam[0] - 556, cam[1] + 590) < 220) for (const q of Heli.men) if (Math.hypot(q[0] - cam[0], q[1] - cam[1]) < 110) Men.drivers.push({ x: q[0], y: q[1], z: .014, rot: carRot(q[2], 0, 0), h: q[2], kind: q[3], seed: q[4], hs: 1, clip: 1, ph: (R.time * .15 + q[4]) % 1 });
}
function heliGlow(cam, add) {
  if (Heli.state !== 2) return; if (R.preset === 2 && nearLeaf(cam[0], cam[1]) && Heli.men.lamp) for (const q of Heli.men.lamp) { add(q[0], q[1], 2.84, .7, [.075, .052, .028]); add(q[0], q[1], 2.84, 2.2, [.012, .008, .004]); }
  const L = Net.fly.concat(S.car && S.car.plane ? [S.car] : []); for (const c of L) { const s = c.plane; if (!s || !s.heli || !c.rot || Math.hypot(c.x - cam[0], c.y - cam[1]) > 900) continue; const o = [c.x, c.y, (c.z || 0) + c.fly]; if (s.beam && R.preset === 2 && (c.rpm > .5 || c.net)) { const f = norm3([-Math.sin(c.h), Math.cos(c.h), -.62]), b = at3(c.rot, [.44, 2.1, .40], o); for (let i = 0; i < 12; i++) { const t = .6 + i * i * .34; add(b[0] + f[0] * t, b[1] + f[1] * t, b[2] + f[2] * t, .22 + t * .11, [1, .95, .85].map(v => v * .10 / (1 + i * .55))); } }
    if (c.siren && s.blue) { const on = R.time * 2.7 % 1 < .5, b = at3(c.rot, [on ? .3 : -.3, 1.6, .7], o); add(b[0], b[1], b[2], 1.5, [.03, .10, .9].map(v => v * [.55, .30, .16][R.preset] * (R.time * 8.1 % 1 < .6 ? 1 : .1))); } }
}

// ---------------------------------------------------------------- the crane's water: fill it low over the sea, drop it on a burning car
function waterDrop(c) { if (!c.air) { toast('Erst abheben'); return; } if (c.drop > 0) return; if ((c.tank === undefined ? 1 : c.tank) < .12) { toast('Der Tank ist leer. Schweb tief über dem Meer, dann füllt er sich.', 4); sndBuzz(); return; } c.drop = 2.6 * (c.tank === undefined ? 1 : c.tank); sndHit(500, .8, .5); hud(); }
function fireOut(w) { w.wet = true; w.dmg.hp = .14; w.dmg.smoke = 0; S.credits += 500; Save.set('credits', S.credits); hud(); sndGood(); bigMsg('Feuer gelöscht', '500 Münzen', 3); }
function tankStep(c, dt) {
  if (c.tank === undefined) c.tank = 1; const F = flyFloor(c), h = c.fly - F.z;
  if (c.drop > 0) { c.drop -= dt; c.tank = Math.max(0, c.tank - dt / 2.6); const f = fwdOf(c.h), v = [f[0] * c.v, f[1] * c.v, (c.vz || 0) - 3]; if (R.prog.puff) for (let i = 0; i < (R.q.small ? 2 : 5); i++) { const p = at3(c.rot, [(Math.random() - .5) * 1.6, (Math.random() - .5) * 2.8, .7], [c.x, c.y, c.fly]); puff(p, [v[0] * .92 + (Math.random() - .5) * 2.4, v[1] * .92 + (Math.random() - .5) * 2.4, v[2] - Math.random() * 3], .5, 2.6, 2.4, .5, [1.35, 1.46, 1.52]); const q = Sp.puffs[Sp.puffs.length - 1]; if (q) { q.g = 9.8; q.z0 = F.z; } }
    const t = Math.sqrt(Math.max(0, h) / 4.9), X = c.x + v[0] * .8 * t, Y = c.y + v[1] * .8 * t; for (const w of Wreck.cars) if (w.dmg && w.dmg.hp <= .10 && !w.wet && Math.hypot(w.x - X, w.y - Y) < 13) fireOut(w); if (c.drop <= 0) hud(); }
  else if (F.k === 1 && h < 7 && Math.abs(c.v) < 9 && c.tank < 1) { if (!c.fill) { c.fill = true; toast('Der Tank füllt sich', 3); } c.tank = Math.min(1, c.tank + dt / 5); if (R.prog.puff && Math.random() < dt * 20) puff([c.x + (Math.random() - .5) * 2, c.y + (Math.random() - .5) * 2, SEA + .1], [0, 0, 2.4], .2, .8, .6, .4, [1.45, 1.5, 1.52]); if (c.tank >= 1) { toast('Der Tank ist voll', 3); sndGood(); c.fill = false; } } else c.fill = false;
}

// ---------------------------------------------------------------- the saloon: the player sits down in the back and the captain flies a round over city and sea
const ROUND = [[0, -520], [-300, -430], [-420, -120], [-330, 260], [0, 380], [330, 300], [420, 0], [330, -330], [560, -600], [235, -704], [-60, -760], [-360, -640]];
function salon(c, on) { c.tour = on ? { i: ROUND.reduce((b, p, i) => Math.hypot(p[0] - c.x, p[1] - c.y) < Math.hypot(ROUND[b][0] - c.x, ROUND[b][1] - c.y) ? i : b, 0) } : null; S.cam = 0; S.lookY = S.lookP = 0; S.cy = undefined; sndStep(); R.cubeInit = false; hud(); toast(on ? 'Der Pilot fliegt eine Runde. Schau dich um und genieß die Aussicht.' : 'Du steuerst wieder selbst', on ? 4.5 : 2.5); }
Acts.unshift(() => { const c = S.car; if (S.mode !== 'fly' || !c || c.taxi || !c.plane || !c.plane.salon || !c.air && !c.tour) return null; return c.tour ? { icon: 'plane', t: 'Ans Steuer', n: c.name, f: () => salon(c, false), high: true } : { icon: 'seat', t: 'In den Salon', n: 'Der Pilot übernimmt', f: () => salon(c, true), high: true }; });
function tourHelm(c) { // steering of the captain: throttle, turn, climb
  const q = c.tour, p = ROUND[q.i % ROUND.length], d = Math.hypot(p[0] - c.x, p[1] - c.y); if (d < 70) q.i++; const e = angDiff(Math.atan2(-(p[0] - c.x), p[1] - c.y), c.h), g = flyFloor(c).z, f = fwdOf(c.h), a = floorAt(c.x + f[0] * 70, c.y + f[1] * 70, 9e3).z, want = Math.max(150, g + 60, a + 45); return [c.v < 34 * clamp(1.2 - Math.abs(e), .35, 1) ? .8 : 0, clamp(e * 1.6, -1, 1), clamp((want - c.fly) * .12, -1, 1)];
}
