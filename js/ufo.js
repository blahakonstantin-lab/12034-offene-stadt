// Saucers and two more stations in orbit: the saucer people's station with its hangar, the wheel with lounges and gardens, saucers to meet and to fly, in space and over the city.
'use strict';
const Ufo = { state: 0, list: [], hall: '', ang: 0, pads: [], left: null, visit: 0, met: false, talk: 0, hum: null };
// c: middle, r: size for approach and contacts, port: where the ship ends, f: its direction there, out: a point in front of the door
const ST = {
  iss: { name: 'Raumstation', c: [O[0], O[1], 0], r: 46, port: [O[0], O[1] + 22.9, -1.95], f: [0, -1, 0], out: [O[0], O[1] + 110, 0] },
  ring: { name: 'Ringstation', c: [O[0] + 1000, O[1] - 900, -120], r: 100, port: [O[0] + 1000, O[1] - 900 + 47.4, -121.95], f: [0, -1, 0], out: [O[0] + 1000, O[1] - 900 + 190, -120] },
  ufo: { name: 'UFO-Station', c: [O[0] - 900, O[1] - 1300, 250], r: 160, port: [O[0] - 900, O[1] - 1300 - 150, 253], f: [0, 1, 0], out: [O[0] - 900, O[1] - 1300 - 420, 262] }
};
const HGR = { x: ST.ufo.c[0], y: ST.ufo.c[1] - 126, z: ST.ufo.c[2] - 3.4 }, WHEEL = { x: ST.ring.c[0], y: ST.ring.c[1] - 17, z: ST.ring.c[2] - 90, R: 90, A: Math.PI / 6 }; // floors of the two halls
const HPADS = [[-19, 12, 7], [19, 12, 14], [-20, -13, 2], [20, -13, 13]], HALIEN = [[1.4, 7.4, 0], [9, -3, 1], [2.4, -24, 2]]; // places in the hangar, the hall looks towards the earth, so x and y are turned round
const hallAt = (x, y) => [HGR.x - x, HGR.y - y];
const TALK = [['Willkommen, Mensch!', 'Nimm dir ein UFO. Wir haben genug davon.'], ['Blip blop.', 'Das heißt: Mit dem UFO kommst du bis in deine Stadt.'], ['Schönes Raumschiff hast du da.', 'Unseres ist runder.']];
function newUfo(col) { return { ufo: true, glide: true, name: 'UFO', x: 0, y: 0, z: 0, h: 0, col, fly: 0, v: 0, vl: 0, vz: 0, yr: 0, pitch: 0, roll: 0, dz: 0, state: 2, spin: 0, rot: [1, 0, 0, 0, 1, 0, 0, 0, 1] }; }
Gliders.push(Object.assign(newUfo(7), { x: DISC.x, y: DISC.y, z: 0, h: .4, fly: .22, far: true, rot: null, spot: { x: DISC.x, y: DISC.y, h: .4 } }));

async function ufoLoad() {
  if (Ufo.state) return Ufo.state === 2; Ufo.state = 1;
  try { const [h, b] = await loadPack('a/ufo.json'); await rest(30); if (R.lost) return false; buildMeshes(h, b); Ufo.pads = HPADS.map((p, i) => Object.assign(newUfo(p[2]), { slot: i })); for (const u of Ufo.pads) padUfo(u); Ufo.list = Array.from({ length: 9 }, (_, i) => ({ i, col: [2, 13, 7, 14, 15, 12, 0, 9, 2][i], p: [ST.ufo.c[0] + Math.cos(i * .7) * 330, ST.ufo.c[1] + Math.sin(i * .7) * 330, ST.ufo.c[2] + 40 - i * 9], v: [0, 0, 0], t: [0, 0, 0], T: 0, mode: 'orbit', spin: i, up: [0, 0, 1] })); Ufo.state = 2; return true; } catch (e) { console.warn('ufo', e); Ufo.state = 0; return false; }
}
function padUfo(u) { const q = HPADS[u.slot], [x, y] = hallAt(q[0], q[1]); Object.assign(u, { x, y, z: 0, fly: HGR.z, h: q[0] > 0 ? -2 : 2, away: false, v: 0, boost: 0 }); u.rot = carRot(u.h, 0, 0); }

// ---------------------------------------------------------------- finding the way: autopilot, docking, leaving
const nose = c => [c.rot[1], c.rot[4], c.rot[7]], len3 = v => Math.hypot(v[0], v[1], v[2]), sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
function spaceAct() { // what the button does while flying in orbit
  const c = S.car, p = [c.x, c.y, c.fly], f = nose(c); for (const k in ST) { if (k !== 'iss' && Ufo.state !== 2) continue; const s = ST[k]; if (len3(sub3(p, s.c)) < s.r + 130) return { icon: 'dock', t: 'Andocken', n: s.name, f: () => flyTo(k) }; }
  if (dot3(f, MOONDIR) > .975) return { icon: 'moon', t: 'Zum Mond', n: 'Kurs setzen', f: toMoon }; let b = null, bd = .965; for (const k in ST) { if (k !== 'iss' && Ufo.state !== 2) continue; const d = dot3(norm3(sub3(ST[k].c, p)), f); if (d > bd) { bd = d; b = k; } } if (b) return { icon: b === 'ufo' ? 'ufo' : 'dock', t: 'Hinfliegen', n: ST[b].name, f: () => flyTo(b) };
  return { icon: 'earth', t: 'Zur Erde', n: 'Wiedereintritt', f: reentry };
}
function flyTo(k) { // along a smooth curve to the door, round the station when the door is on its far side
  const c = S.car, s = ST[k], p0 = [c.x, c.y, c.fly], P = [p0], d = sub3(p0, s.c), way = dot3(d, s.f); if (way > -s.r * .6) { const x = d[0] >= 0 ? 1 : -1; P.push([s.c[0] + x * (s.r + 150), s.c[1] - s.f[1] * -40, s.c[2] + s.r * .35 + 20]); P.push([s.c[0] + x * (s.r * .8 + 40), s.c[1] - s.f[1] * (s.r + 190), s.c[2] + 30]); } if (len3(sub3(p0, s.out)) > 60) P.push(s.out); P.push(s.port);
  let L = 0; const D = [0]; for (let i = 1; i < P.length; i++) { L += len3(sub3(P[i], P[i - 1])); D.push(L); } Sp.path = { k, P, D, L, T: clamp(4.5 + L / 260, 6, 15), f: s.f, f0: nose(c), u0: [c.rot[2], c.rot[5], c.rot[8]] }; Sp.stage = 'auto'; Sp.t = 0; hud(); toast('Der Bordrechner fliegt dich zur ' + s.name, 4); sndInfo();
}
function autoFly(dt) {
  const c = S.car, w = Sp.path, s = clamp(Sp.t / w.T, 0, 1), q = s * s * (3 - 2 * s) * (1 - .18 * s * (1 - s)), at = u => { const g = clamp(u, 0, 1) * w.L, D = w.D, n = D.length - 1; let i = 0; while (i < n - 1 && g > D[i + 1]) i++; const t = clamp((g - D[i]) / Math.max(1e-3, D[i + 1] - D[i]), 0, 1), a = w.P[Math.max(0, i - 1)], b = w.P[i], e = w.P[i + 1], f = w.P[Math.min(n, i + 2)], r = []; for (let j = 0; j < 3; j++) { const m0 = (e[j] - a[j]) * .5, m1 = (f[j] - b[j]) * .5, t2 = t * t, t3 = t2 * t; r.push((2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * e[j] + (t3 - t2) * m1); } return r; }; // the curve bends at the points in between
  const p = at(q), n = at(Math.min(1, q + .012)), dir = sub3(n, p), fw = len3(dir) > .05 ? norm3(dir) : w.f, k = sstep(.80, .97, s), b = Math.min(1, s * 6), f = norm3(mix3(mix3(w.f0, fw, b), w.f, k)), u = norm3(mix3(w.u0, [0, 0, 1], Math.min(1, s * 3))); const v = len3(sub3(p, [c.x, c.y, c.fly])) / Math.max(dt, .001); place(c, p, f, u); c.v = Math.min(v, 900); c.boost = clamp(v / 420, 0, .8) * (1 - k); c.burn = c.boost; c.spin += dt * 2; if (s >= 1) { Sp.stage = 'in'; c.v = 0; c.boost = c.burn = 0; sndHit(260, .6, .7); fadeOn(() => arrive(w.k), 420); }
}
function arrive(k) { Sp.at = k; if (k === 'iss') { stationIn(); return; } hallIn(k); }
function hallIn(k) { // out of the ship, inside a hall with a floor
  const c = S.car; Ufo.hall = Sp.at = k; if (c.slot !== undefined) { padUfo(c); Sp.ship = Ufo.left; } else { Sp.ship = c; Ufo.left = c; } S.car = null; S.mode = 'walk'; S.cam = 0; S.vx = S.vy = S.vz = 0; S.air = false; S.pitch = 0; S.bob = 0; R.cubeInit = R.expoInit = false;
  if (k === 'ufo') { if (Sp.ship) { const [x, y] = hallAt(0, -8); Object.assign(Sp.ship, { x, y, z: 0, fly: HGR.z, h: Math.PI, boost: 0, burn: 0 }); Sp.ship.rot = carRot(Math.PI, 0, 0); } const [x, y] = hallAt(6.5, -1); S.x = x; S.y = y; S.z = HGR.z; S.yaw = Math.PI + .55; } else { Ufo.ang = -.44 * WHEEL.A; S.x = WHEEL.x; S.y = WHEEL.y; S.z = WHEEL.z; S.yaw = -1.571; }
  hud(); bigMsg(ST[k].name, k === 'ufo' ? 'Such dir ein UFO aus und steig ein' : 'Das Rad dreht sich, darum stehst du fest am Boden', 5);
}
function hallOut(c) { // off again: from the hangar towards the earth, from the wheel along its axis
  fadeOn(() => { const s = ST[Sp.at]; Ufo.hall = ''; S.car = c; S.mode = 'space'; Sp.stage = 'orbit'; S.cam = 0; if (c.slot !== undefined) c.away = true; if (Ufo.left === c) Ufo.left = null; const d = s.f.map(v => -v), p = add3(s.port, d, Sp.at === 'ufo' ? 90 : 60); place(c, p, d, [0, 0, 1]); c.vel = d.map(v => v * 24); c.sp = 24; c.v = 24; c.up = true; c.spin = 0; S.lookY = S.lookP = 0; R.cubeInit = R.expoInit = false; hud(); if (c.ufo && !Save.get('hint2.ufo', 0)) { Save.set('hint2.ufo', 1); toast('Das UFO gehört jetzt dir. „Zur Erde“ bringt dich damit über die Stadt.', 7); } }, 380);
}
function takeUfo(u) { Own.has.ufo = 1; Save.set('own', Own.has); sndLift(true); hallOut(u); }
Acts.push(() => {
  if (S.mode !== 'walk' || !Ufo.hall) return null; if (Ufo.hall === 'ring') { const a = Math.abs(((Ufo.ang / WHEEL.A + .5) % 1 + 1) % 1 - .02); return a < .08 || a > .92 ? { icon: 'dock', t: 'Zum Dock', n: 'Zurück ins Schiff', f: () => hallOut(Sp.ship) } : null; }
  let b = null, bd = 7.6; for (const u of Ufo.pads) if (!u.away) { const d = Math.hypot(S.x - u.x, S.y - u.y); if (d < bd) { bd = d; b = u; } } if (b) return { icon: 'ufo', t: 'Einsteigen', n: 'UFO fliegen', f: () => takeUfo(b) }; const s = Sp.ship; if (s && Math.hypot(S.x - s.x, S.y - s.y) < 9) return { icon: s.ufo ? 'ufo' : 'rocket', t: 'Ablegen', n: s.ufo ? 'UFO' : 'Raumgleiter', f: () => hallOut(s) };
  for (const [x, y, i] of HALIEN) { const [X, Y] = hallAt(x, y); if (Math.hypot(S.x - X, S.y - Y) < 2.6) return { icon: 'help', t: 'Ansprechen', n: 'Hangarwache', f: () => { bigMsg(TALK[i][0], TALK[i][1], 4.6); sndAlien(); } }; } return null;
});
const sndAlien = () => { for (let i = 0; i < 7; i++) sndPing(420 + Math.random() * 900, i * .085, .09, i % 2 ? 'triangle' : 'sine'); };

// ---------------------------------------------------------------- walking in the halls
Grounds.push((x, y) => Ufo.hall === 'ufo' ? HGR.z : Ufo.hall === 'ring' ? WHEEL.z : undefined);
Lands.push((x, y) => Ufo.hall === 'ufo' ? Math.hypot(x - HGR.x, y - HGR.y) < 33.4 && HGR.y - y < 29.6 : Ufo.hall === 'ring' ? Math.abs(y - WHEEL.y) < 4.35 && Math.abs(x - WHEEL.x) < 4 : false); Areas.push({ x0: HGR.x - 40, x1: HGR.x + 40, y0: HGR.y - 40, y1: HGR.y + 40, name: 'UFO-Station' }, { x0: WHEEL.x - 60, x1: WHEEL.x + 60, y0: WHEEL.y - 10, y1: WHEEL.y + 10, name: 'Ringstation' });
// furniture of the two kinds of wheel segments: along, across, half sizes
const SEGBOX = [[[-15, 2.6, 1.6, .85], [-5, 2.6, 1.6, .85], [7, 2.6, 1.6, .85], [17, 2.6, 1.6, .85], [0, 3.75, .3, .8], [12, -3.75, .3, .8], [-11, -3.75, .3, .8]], [[-17, 3.3, 3.05, .9], [-17, -3.3, 3.05, .9], [-7.5, 3.3, 3.05, .9], [-7.5, -3.3, 3.05, .9], [3.5, 3.3, 3.05, .9], [3.5, -3.3, 3.05, .9], [13.5, 3.3, 3.05, .9], [13.5, -3.3, 3.05, .9]]];
SEGBOX[0].forEach(b => { if (b[2] > 1) b[1] *= Math.abs(b[0]) % 2 === 1 ? 1 : -1; });
function hallHit(q, r) {
  if (Ufo.hall === 'ufo') { for (const u of Ufo.pads) if (!u.away) for (let k = 0; k < 3; k++) { const a = u.h + k * 2.0944 + 1.571, x = u.x + Math.cos(a) * 2.94, y = u.y + Math.sin(a) * 2.94, d = Math.hypot(q.x - x, q.y - y); if (d < r + .4 && d > .001) { q.x = x + (q.x - x) / d * (r + .4); q.y = y + (q.y - y) / d * (r + .4); } } const s = Sp.ship; if (s && !s.ufo) { const o = Sp.orb; Sp.orb = s; shipHit(q, r); Sp.orb = o; } for (const [x, y] of HALIEN) { const [X, Y] = hallAt(x, y), d = Math.hypot(q.x - X, q.y - Y); if (d < r + .32 && d > .001) { q.x = X + (q.x - X) / d * (r + .32); q.y = Y + (q.y - Y) / d * (r + .32); } } if (HGR.y - q.y > 29.3 && S.time > (Ufo.talk || 0)) { Ufo.talk = S.time + 9; toast('Das Kraftfeld hält die Luft im Hangar. Steig in ein UFO, wenn du hinauswillst.', 4); } return; }
  if (Ufo.hall !== 'ring') return; const w = WHEEL.R * WHEEL.A, s0 = Ufo.ang * WHEEL.R + q.x - WHEEL.x, k = Math.round(s0 / w), s = s0 - k * w, y = q.y - WHEEL.y; for (const b of SEGBOX[(k % 2 + 2) % 2]) { const h = rectPush({ x: s, y }, r, [b[0] - b[2], b[1] - b[3], b[0] + b[2], b[1] + b[3]]); if (h) { q.x += h[0] * h[2]; q.y += h[1] * h[2]; } }
}
function hallStep(dt) { if (Ufo.hall === 'ring') { Ufo.ang += (S.x - WHEEL.x) / WHEEL.R; S.x = WHEEL.x; } }

// ---------------------------------------------------------------- the saucer people in orbit
function ufoStep(dt) {
  if (Ufo.state !== 2 || R.space !== 'orbit') return; const T = S.time, me = S.mode === 'space' && Sp.stage === 'orbit' && S.car ? S.car : null, my = me ? [me.x, me.y, me.fly] : null, C = ST.ufo.c; if (me && T > Ufo.visit && len3(sub3(my, O)) < 4200) { Ufo.visit = T + 34 + Math.random() * 20; const A = Ufo.list.filter(u => u.mode === 'orbit'); for (const u of A.sort(() => Math.random() - .5).slice(0, 1 + (Math.random() < .5 ? 1 : 0))) { u.mode = 'visit'; u.T = T + 15 + Math.random() * 6; u.side = Math.random() < .5 ? -1 : 1; if (len3(sub3(u.p, my)) > 1500) { const f = nose(me); u.p = add3(add3(my, f, 900), [Math.random() * 500 - 250, Math.random() * 300 - 150, 200]); u.v = [0, 0, 0]; } } }
  for (const u of Ufo.list) {
    let t, vm = 95, k = .9; if (u.mode === 'visit' && !me) u.mode = 'orbit'; if (u.mode === 'visit') { const f = nose(me), r = [me.rot[0], me.rot[3], me.rot[6]], up = [me.rot[2], me.rot[5], me.rot[8]], w = Math.sin(T * .7 + u.i) * 9; t = add3(add3(add3(my, f, 62 + u.i * 3), r, u.side * (19 + w)), up, 5 + Math.sin(T * 1.1 + u.i) * 5); vm = 420; k = 1.7; const d = len3(sub3(u.p, my)); if (d < 90 && !Ufo.met) { Ufo.met = true; bigMsg('UFO gesichtet', 'Es fliegt vor dir her', 3.6); sndAlien(); } if (T > u.T || d < 13) { u.mode = 'dash'; u.T = T + 5; const a = Math.random() * 6.283; u.t = add3(my, [Math.cos(a) * 2400, Math.sin(a) * 2400, 900 * (Math.random() - .3)]); if (d < 200) sndLift(true); } }
    else if (u.mode === 'dash') { t = u.t; vm = 900; k = 1.2; if (T > u.T) u.mode = 'orbit'; }
    else { const a = T * (.10 + u.i * .006) * (u.i % 2 ? -1 : 1) + u.i * .7, q = 235 + (u.i % 3) * 65; t = [C[0] + Math.cos(a) * q, C[1] + Math.sin(a) * q, C[2] + 30 + Math.sin(a * 2 + u.i) * 55]; if (len3(sub3(u.p, t)) > 700) vm = 600; }
    const d = sub3(t, u.p), want = d.map(q => q * k), l = len3(want), w = l > vm ? want.map(q => q * vm / l) : want, e = 1 - Math.exp(-dt * 2.4), v0 = u.v; u.v = mix3(u.v, w, e); u.p = add3(u.p, u.v, dt); const acc = sub3(u.v, v0).map(q => q / Math.max(dt, .001)), tilt = add3([0, 0, 1], acc, clamp(.010, 0, .5 / (len3(acc) + 1e-3))); u.up = norm3(mix3(u.up, tilt, 1 - Math.exp(-dt * 4))); u.spin += dt * 2.6; const r = norm3(cross3([0, 1, 0], u.up)), f = cross3(u.up, r); u.rot = [r[0], f[0], u.up[0], r[1], f[1], u.up[1], r[2], f[2], u.up[2]];
  }
}
// walls of the two new stations: flat body of the saucer, wheel and hub of the ring
function stationHit2(q) {
  if (Ufo.state !== 2) return null; { const c = ST.ufo.c, d = sub3(q, c), a = 158, h = Math.hypot(d[0], d[1]), z = d[2] > 0 ? 92 - 72 * clamp((h - 30) / 60, 0, 1) : 62 - 48 * clamp((h - 30) / 70, 0, 1), e = (h / a) ** 2 + (d[2] / z) ** 2; if (e < 1) { const n = norm3([d[0] / (a * a), d[1] / (a * a), d[2] / (z * z)]); return add3(q, n, Math.min(20, (1 - Math.sqrt(e)) * Math.min(a, z) * .6 + .1)); } }
  const c = ST.ring.c, d = sub3(q, c), h = Math.hypot(d[0], d[2]); if (Math.abs(d[1]) < 42 && h < 13) { const n = h > .1 ? [d[0] / h, 0, d[2] / h] : [1, 0, 0]; return add3(q, n, 13 - h); } for (const y of [-17, 17]) { const a = h - 87.5, b = d[1] - y, m = Math.hypot(a, b); if (m < 9.5 && h > 1) { const n = [d[0] / h * a / (m || 1), b / (m || 1), d[2] / h * a / (m || 1)]; return add3(q, n, 9.5 - m); } } return null;
}

// ---------------------------------------------------------------- flying the saucer over the city
function stepUfo(dt) {
  const c = S.car, k = In.keys, e = q => 1 - Math.exp(-dt * q), gas = clamp(In.gas + (k.KeyW || k.ArrowUp ? 1 : 0), 0, 1), brk = clamp(In.brake + (k.KeyS || k.ArrowDown ? 1 : 0), 0, 1), st = clamp(In.steer + In.arrow + (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0), -1, 1), up = clamp(In.up + (k.Space ? 1 : 0) - (k.KeyC || k.ShiftLeft ? 1 : 0), -1, 1), s = Math.abs(c.v);
  c.v += (gas * 52 - brk * (c.v > 1 ? 70 : 14) - c.v * (gas ? .235 : .42)) * dt; if (!gas && !brk && s < .3) c.v = 0; c.v = clamp(c.v, -16, 222); c.yr = lerp(c.yr, st * 1.55 * Math.sqrt(steerK()) / (1 + s * .010), e(4.5)); c.vl = lerp(c.vl, -c.yr * c.v * .20, e(3)); let hit = 0;
  for (let i = 0, n = Math.max(1, Math.ceil(s * dt / 1.6)), d = dt / n; i < n; i++) { c.h += c.yr * d; const f = fwdOf(c.h); c.x += (f[0] * c.v - Math.cos(c.h) * c.vl) * d; c.y += (f[1] * c.v - Math.sin(c.h) * c.vl) * d; const p = { x: c.x, y: c.y }, m = collide(p, 4.5, c.fly + 1.4); if (m) { const q = (f[0] * m[0] + f[1] * m[1]) * c.v; c.x = p.x; c.y = p.y; if (q < 0) { hit = Math.max(hit, -q); c.v *= -q > 4 ? .25 : .8; c.vl *= .3; } } }
  if (hit > 2.5 && S.time > (S.hitT || 0)) { sndCrash(hit * .7); S.shake = Math.min(.4, hit * .02); S.hitT = S.time + .4; jobBump(hit); }
  const F = floorAt(c.x, c.y, c.fly + .6), low = F.k === 1 ? .9 : .02, vt = up * (19 + Math.min(s, 120) * .20); c.vz = lerp(c.vz, up < 0 ? Math.max(vt, -Math.max(0, c.fly - F.z - low) * 2.2 - .5) : vt, e(3)); c.fly += c.vz * dt; if (c.fly < F.z + low) { c.fly = lerp(c.fly, F.z + low, e(14)); if (c.vz < 0) c.vz = 0; } if (c.fly > 1500) { c.fly = 1500; c.vz = Math.min(0, c.vz); }
  const D = Math.hypot(c.x, c.y + 500); if (D > 5200) { c.h += clamp(angDiff(Math.atan2(c.x, -(c.y + 500)), c.h), -.7, .7) * dt * 2; if (S.time > (c.edge || 0)) { c.edge = S.time + 14; toast('Hier endet die Karte. Das UFO dreht um.'); } }
  const h = c.fly - F.z; c.legs = h < 3.5; c.pitch = lerp(c.pitch, -(gas - brk) * .13 - clamp(c.v * .0007, -.1, .16) + clamp(c.vz * .003, -.1, .1), e(2.6)); c.roll = lerp(c.roll, -clamp(c.yr * c.v * .012, -.55, .55) - st * .10, e(3)); if (h < .1) { c.pitch = lerp(c.pitch, 0, e(9)); c.roll = lerp(c.roll, 0, e(9)); } c.dz = Math.sin(S.time * 1.7) * .06 * clamp(h, 0, 1); c.z = 0; c.rot = carRot(c.h, c.pitch, c.roll); c.spin += dt * (2.4 + s * .05); S.thr = Math.max(gas, Math.abs(up) * .6); S.x = c.x; S.y = c.y; S.z = c.fly; look(dt, s > 3);
}
Acts.unshift(() => { const c = S.car; return S.mode === 'fly' && c && c.ufo && c.fly > 100 && !Law.stars ? { icon: 'rocket', t: 'Ins Weltall', n: 'Mit dem UFO nach oben', f: ufoUp } : null; });
async function ufoUp() { toast('Das UFO steigt auf', 6); sndLift(true); try { await spaceLoad(); await ufoLoad(); } catch (e) { Guard.hit(e, 'Weltall'); Sp.ready = null; toast('Das hat nicht geklappt. Versuch es noch einmal.', 4); return; } const c = S.car; if (!c || !c.ufo || S.mode !== 'fly') return; fadeOn(() => { const i = Gliders.indexOf(c); if (i >= 0) Gliders.splice(i, 1); S.mode = 'space'; Sp.stage = 'orbit'; Sp.t = 0; Sp.h = .10; Sp.glow = 0; Sp.moon = .045; spaceOn('orbit'); place(c, [O[0] - 70, O[1] + 760, -60], [-.35, -1, .10], [0, 0, 1]); c.vel = [-14, -40, 4]; c.sp = c.v = 42; c.boost = c.burn = 0; c.up = true; c.legs = false; show('toast', false); hud(); bigMsg('Im Weltall', 'Vor dir kreisen UFOs um ihre Station', 4.5); }, 600); }
function ufoHome(c) { // through the atmosphere, out over the sea in front of the city
  spaceOff(); Sp.stage = ''; if (c.slot !== undefined) { c = Object.assign(newUfo(c.col), { spin: c.spin }); for (const u of Ufo.pads) padUfo(u); } Ufo.left = null; c.own = true; for (let i = Gliders.length - 1; i >= 0; i--) if (Gliders[i].ufo && Gliders[i].own) Gliders.splice(i, 1); if (S.mine) forget(S.mine); S.mine = c; Gliders.push(c); S.car = c; S.mode = 'fly'; Object.assign(c, { x: 120, y: -1750, z: 0, fly: 330, h: .06, v: 120, vl: 0, vz: -6, yr: 0, pitch: 0, roll: 0, boost: 0, burn: 0, legs: false }); c.rot = carRot(c.h, 0, 0); S.x = c.x; S.y = c.y; S.cam = 1; S.cy = undefined; S.lookY = S.lookP = 0; Own.has.ufo = 1; Save.set('own', Own.has); hud(); rocketInit(); jobText(); setTimeout(() => bigMsg('Zurück auf der Erde', 'Mit dem UFO über der Stadt', 4.5), 700);
}

// ---------------------------------------------------------------- pictures
const EYE = [0, -.10, 3.98], UT = new Float32Array(16);
// d: distance; own: seen from the pilot's seat
function queueUfo(c, x, y, z, m, d, own, shadow, legs) {
  if (Ufo.state !== 2) return; const k = R.q.far, l = d < 34 * k ? 0 : d < 130 * k ? 1 : 2, t = UT; put(t, m, x, y, z, 1, PAINT[c.col % PAINT.length], 0); queue('ufo' + l, t, 0, 1, KSP); if (!own) queue('ufod' + (d < 60 * k ? 0 : 1), t, 0, 1, KSP); if (legs && d < 160) queue('ufog', t, 0, 1, KSP); if (shadow) return;
  if (d < 260) { const a = c.spin || 0, ca = Math.cos(a), sa = Math.sin(a); put(t, [m[0] * ca + m[1] * sa, m[1] * ca - m[0] * sa, m[2], m[3] * ca + m[4] * sa, m[4] * ca - m[3] * sa, m[5], m[6] * ca + m[7] * sa, m[7] * ca - m[6] * sa, m[8]], x, y, z, 1, WHITE, 0); queue('ufor', t, 0, 1, KSP); }
  if (own) { put(t, m, x + m[0] * EYE[0] + m[1] * EYE[1] + m[2] * EYE[2], y + m[3] * EYE[0] + m[4] * EYE[1] + m[5] * EYE[2], z + m[6] * EYE[0] + m[7] * EYE[1] + m[8] * EYE[2], 1, WHITE, 0); queue('ufoc', t, 0, 1, KSP); }
}
function ufoCam(dt) { // under the glass dome
  const c = S.car, m = c.rot, land = R.w / R.h > 1.05, z = (c.z || 0) + c.fly + (c.dz || 0), at = l => [0, 1, 2].map(i => m[i * 3] * l[0] + m[i * 3 + 1] * l[1] + m[i * 3 + 2] * l[2]), e = at(EYE), cy = Math.cos(S.lookY), sy = Math.sin(S.lookY), lp = S.lookP - (land ? .11 : .08), f = norm3(at([-sy * Math.cos(lp), cy * Math.cos(lp), Math.sin(lp)])), sh = (S.shake || 0) * Math.sin(S.time * 61) * .03; return { p: [c.x + e[0], c.y + e[1], z + e[2] + sh], f, ...axisOf(f, [m[2], m[5], m[8]]), fovy: (land ? 1.0 : 1.32) + Math.min(.16, Math.abs(c.v) * .0008) };
}
const rotY = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * v[0] + s * v[2], v[1], c * v[2] - s * v[0]]; };
function stationsQueue(P, cam, shadow) { // both stations and the saucers that fly around
  if (Ufo.state !== 2) return; const k = R.q.far, box = (c, r) => boxIn(P, c[0], c[1], c[2], r, r, r); if (Ufo.hall !== 'ufo' && box(ST.ufo.c, 170) && !shadow) { const c = ST.ufo.c, d = len3(sub3(c, cam)); put(TP, [-1, 0, 0, 0, -1, 0, 0, 0, 1], c[0], c[1], c[2], 1, LIVERY[4], 0); queue('mother' + (d < 620 * k ? 0 : d < 1500 * k ? 1 : 2), TP, 0, 1, KSP); }
  if (Ufo.hall !== 'ring' && box(ST.ring.c, 110) && !shadow) { const c = ST.ring.c, d = len3(sub3(c, cam)), a = S.time * .06, ca = Math.cos(a), sa = Math.sin(a); put(TP, [ca, 0, -sa, 0, 1, 0, sa, 0, ca], c[0], c[1], c[2], 1, LIVERY[2], 0); queue('wheel' + (d < 420 * k ? 0 : d < 1200 * k ? 1 : 2), TP, 0, 1, KSP); }
  for (const u of Ufo.list) { const d = len3(sub3(u.p, cam)); if (d > 2600 || shadow && d > 60 || !boxIn(P, u.p[0], u.p[1], u.p[2], 6, 6, 5) || !u.rot) continue; queueUfo(u, u.p[0], u.p[1], u.p[2], u.rot, d, false, shadow, false); }
}
function hallQueue(P, cam) {
  if (Ufo.hall === 'ufo') { put(TP, [-1, 0, 0, 0, -1, 0, 0, 0, 1], HGR.x, HGR.y, HGR.z, 1, WHITE, 0); queue('uhall', TP, 0, 1, KSP); for (const u of Ufo.pads) if (!u.away) { u.spin += .012; queueUfo(u, u.x, u.y, u.fly, u.rot, Math.hypot(u.x - cam[0], u.y - cam[1]), false, false, true); } const s = Sp.ship; if (s) { if (s.ufo) queueUfo(s, s.x, s.y, s.fly, s.rot, 12, false, false, true); else { put(TP, s.rot, s.x, s.y, s.fly, 1, LIVERY[0], 0); queue('orb0', TP, 0, 1, KSP); queue('orbg0', TP, 0, 1, KSP); } }
    for (const [x, y, i] of HALIEN) { const [X, Y] = hallAt(x, y), dx = S.x - X, dy = S.y - Y, near = Math.hypot(dx, dy) < 11, h = near ? Math.atan2(-dx, dy) : i * 2.1 + Math.sin(S.time * .3 + i) * .7, b = near ? Math.abs(Math.sin(S.time * 3.2 + i)) * .07 : 0; put(TP, carRot(h, 0, Math.sin(S.time * 1.7 + i) * .04), X, Y, HGR.z + b, i === 1 ? .92 : 1, [[.13, .40, .05], [.06, .34, .22], [.30, .42, .03]][i], 0); queue('alien' + (Math.hypot(X - cam[0], Y - cam[1]) < 14 ? 0 : 1), TP, 0, 1, KSP); } return; }
  const c = ST.ring.c, base = Math.round(Ufo.ang / WHEEL.A), off = base * WHEEL.A - Ufo.ang; for (let k = -3; k <= 3; k++) { const a = off + k * WHEEL.A, ca = Math.cos(a), sa = Math.sin(a); put(TP, [ca, 0, -sa, 0, 1, 0, sa, 0, ca], c[0] + WHEEL.R * sa, WHEEL.y, c[2] - WHEEL.R * ca, 1, LIVERY[2], 0); queue((((base + k) % 2 + 2) % 2 ? 'segb' : 'sega'), TP, 0, 1, KSP); }
}
const HALLSH = shFlat([.30, .31, .40], [.26, .265, .31]), RINGSH = shFlat([.50, .50, .50], [.40, .39, .37]);
// light: glow below the saucers, engines of the big station
function ufoGlow(cam, add) {
  if (Ufo.state !== 2) return; const one = (x, y, z, m, k, r) => add(x - m[2] * .2, y - m[5] * .2, z + m[8] * 1.2 - .1, r || 3.4, [.10 * k, 1.0 * k, .62 * k]); if (R.space === 'orbit') { if (Ufo.hall === 'ring') return; for (const u of Ufo.list) if (u.rot) { const d = len3(sub3(u.p, cam)); if (d < 2600) one(u.p[0], u.p[1], u.p[2], u.rot, u.mode === 'visit' ? .5 + .4 * Math.sin(S.time * 9) : .32, 3.4 + d * .004); } const c = S.car; if (c && c.ufo && S.cam) one(c.x, c.y, c.fly, c.rot, .4 + c.v * .001); return; }
  if (R.space) return; const n = R.preset === 2 ? .10 : .55; for (const g of Gliders) { if (!g.ufo || !g.rot || g === S.car && !S.cam) continue; const d = Math.hypot(g.x - cam[0], g.y - cam[1]); if (d > 900) continue; const z = g.z + (g.fly || 0) + (g.dz || 0); one(g.x, g.y, z, g.rot, n * (g === S.car ? 1 : .5), 3.2); if (g === S.car && z < 14) { const F = floorAt(g.x, g.y, z); if (z - F.z < 12) add(g.x, g.y, F.z + .06, 5.2, [.03 * n, .30 * n, .19 * n].map(v => v * (1 - (z - F.z) / 12)), true); } }
}
function sndUfo() { // warbling hum of the own saucer
  const x = Snd.ctx, on = !!(S.car && S.car.ufo && (S.mode === 'fly' || S.mode === 'space') && !Hub.on); if (!x) return; if (!Ufo.hum) { if (!on) return; const g = x.createGain(), a = x.createOscillator(), b = x.createOscillator(), l = x.createOscillator(), q = x.createGain(); g.gain.value = 0; a.type = 'sine'; b.type = 'triangle'; l.frequency.value = 6.2; q.gain.value = 14; l.connect(q); q.connect(a.frequency); q.connect(b.frequency); const h = x.createGain(); h.gain.value = .35; a.connect(g); b.connect(h); h.connect(g); g.connect(Snd.out); a.start(); b.start(); l.start(); Ufo.hum = { g, a, b }; }
  const v = on ? Math.abs(S.car.v) : 0, f = 128 + Math.min(210, v * 1.1) + (S.car && S.car.vz || 0) * 3; ramp(Ufo.hum.g.gain, on ? .045 + Math.min(.03, v * .0003) : 0, .15); ramp(Ufo.hum.a.frequency, f, .12); ramp(Ufo.hum.b.frequency, f * 1.502, .12);
}
