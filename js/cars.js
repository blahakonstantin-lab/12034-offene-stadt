// Vehicles: drawing, driving physics, traffic.
'use strict';
const Cars = { list: [], tmp: new Float32Array(16) };
const KCAR = { kind: 0, alpha: .78 }, KWHEEL = { kind: 0 };

// rotation rows for heading h (forward = +y at h = 0), pitch p, roll q
function carRot(h, p, q) {
  const ch = Math.cos(h), sh = Math.sin(h), cp = Math.cos(p), sp = Math.sin(p), cq = Math.cos(q), sq = Math.sin(q);
  return [ch * cq - sh * sp * sq, -sh * cp, ch * sq + sh * sp * cq, sh * cq + ch * sp * sq, ch * cp, sh * sq - ch * sp * cq, -cp * sq, sp, cp * cq];
}
function put(t, m, x, y, z, s, c, w) {
  t[0] = m[0] * s; t[1] = m[1] * s; t[2] = m[2] * s; t[3] = x; t[4] = m[3] * s; t[5] = m[4] * s; t[6] = m[5] * s; t[7] = y; t[8] = m[6] * s; t[9] = m[7] * s; t[10] = m[8] * s; t[11] = z; t[12] = c[0]; t[13] = c[1]; t[14] = c[2]; t[15] = w;
}
const WHITE = [1, 1, 1];
function queueCar(c, lod, body) {
  const inf = W.carInfo[c.model]; if (inf.bike) { queueBike(c, lod); return; } const m = c.rot || (c.rot = carRot(c.h, c.pitch || 0, c.roll || 0)), t = Cars.tmp, z = (c.z || 0) + (c.dz || 0) + (c.fly || 0), st = (c.state || 0) | (c.siren || c.boost > .05 ? 8 : 0), col = PAINT[c.col % PAINT.length];
  if (body !== false) { const F = 1 - (c.flat || 0); put(t, F < 1 ? [m[0], m[1], m[2] * F, m[3], m[4], m[5] * F, m[6], m[7], m[8] * F] : m, c.x, c.y, z, 1, col, st); queue(c.model + lod, t, 0, 1, KCAR, c.dmg && c.dmg.n && lod < 3 ? c.dmg : null); }
  if (c.taxi) { const e = [0, -.15, inf.h]; put(t, m, c.x + m[0] * e[0] + m[1] * e[1] + m[2] * e[2], c.y + m[3] * e[0] + m[4] * e[1] + m[5] * e[2], z + m[6] * e[0] + m[7] * e[1] + m[8] * e[2], 1, WHITE, 0); queue('taxi', t, 0, 1, KWHEEL); }
  if (lod > 2) return; // far away the wheels are part of the body
  if (inf.sw && lod < 2) wheelQueue(c, m, z);
  if (c.fold > .01) { foldWheels(c, inf, m, z, lod, t); return; }
  const a = c.spin || 0, ca = Math.cos(a), sa = Math.sin(a);
  for (let i = 0; i < inf.ws.length; i++) {
    const w = inf.ws[i], x = c.x + m[0] * w[0] + m[1] * w[1] + m[2] * w[2], y = c.y + m[3] * w[0] + m[4] * w[1] + m[5] * w[2], zz = (c.z || 0) + w[2], s = (i < 2 ? (c.steer || 0) : 0) + (c.dmg ? c.dmg.toe[i] || 0 : 0), left = w[0] < 0;
    const h = c.h + s + (left ? Math.PI : 0), ch = Math.cos(h), sh = Math.sin(h), b = left ? -sa : sa; // wheel spins about its axle (local x)
    const r = [ch, -sh * ca, sh * b, sh, ch * ca, -ch * b, 0, b, ca];
    put(t, r, x, y, zz, inf.wr, WHITE, 0); queue(inf.wheel + lod, t, 0, 1, KWHEEL);
  }
}

// wheels of a car that flies: turned flat under the body, thrusters in the middle
function foldWheels(c, inf, m, z, lod, t) {
  const k = c.fold * c.fold * (3 - 2 * c.fold); for (let i = 0; i < inf.ws.length; i++) {
    const w = inf.ws[i], left = w[0] < 0, s = left ? -1 : 1, a = s * k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), q = c.spin || 0, cq = Math.cos(q), sq = Math.sin(q), y = [ca, 0, sa, 0, 1, 0, -sa, 0, ca], x = left ? [-1, 0, 0, 0, -cq, sq, 0, sq, cq] : [1, 0, 0, 0, cq, -sq, 0, sq, cq], mul = (A, B) => { const r = []; for (let u = 0; u < 3; u++) for (let v = 0; v < 3; v++) r.push(A[u * 3] * B[v] + A[u * 3 + 1] * B[3 + v] + A[u * 3 + 2] * B[6 + v]); return r; };
    const p = [w[0] * (1 + .02 * k), w[1], w[2] - .06 * k], X = c.x + m[0] * p[0] + m[1] * p[1] + m[2] * p[2], Y = c.y + m[3] * p[0] + m[4] * p[1] + m[5] * p[2], Z = z + m[6] * p[0] + m[7] * p[1] + m[8] * p[2]; put(t, mul(m, mul(y, x)), X, Y, Z, inf.wr, WHITE, 0); queue(inf.wheel + lod, t, 0, 1, KWHEEL); if (k > .55) { put(t, m, X - m[2] * .13, Y - m[5] * .13, Z - m[8] * .13, 1, WHITE, 0); queue('thrust', t, 0, 1, KWHEEL); }
  }
}
function carLod(d, k) { return d < 11 * k ? 0 : d < 36 * k ? 1 : d < 74 * k ? 2 : 3; }
function carVisible(P, c, r) { return boxIn(P, c.x, c.y, 1.2 + (c.z || 0) + (c.fly || 0), r, r, 2.2); }

// parked cars and traffic around a point
function queueCars(P, cam, shadow, cube, skip) {
  const max = shadow ? 90 : cube ? 70 : 330 * R.q.far, k = R.q.nah, bmax = 200 * R.q.far, gx = Math.floor((cam[0] + HALF) / CELL), gy = Math.floor((cam[1] + HALF) / CELL), n = Math.ceil(max / CELL);
  if (!shadow) for (let y = Math.max(0, gy - n); y <= Math.min(CN - 1, gy + n); y++) for (let x = Math.max(0, gx - n); x <= Math.min(CN - 1, gx + n); x++) {
    const l = W.parkCell[y * CN + x]; if (!l.length || !boxIn(P, (x + .5) * CELL - HALF, (y + .5) * CELL - HALF, 1.5, CELL / 2 + 3, CELL / 2 + 3, 2.5)) continue;
    for (const c of l) { if (c === skip) continue; const d = Math.hypot(c.x - cam[0], c.y - cam[1]); if (d > max || d > bmax && isBike(c) || !carVisible(P, c, 5.5)) continue; queueCar(c, cube ? (d < 16 && !R.q.small ? 2 : 3) : carLod(d, k)); }
  }
  for (const c of Net.cars.length ? Cars.list.concat(Net.cars) : Cars.list) { if (c === skip && !shadow) continue; const d = Math.hypot(c.x - cam[0], c.y - cam[1]); if (d > max || d > bmax && isBike(c) || !carVisible(P, c, 7)) continue; queueCar(c, cube ? (d < 16 && !R.q.small ? 2 : 3) : shadow ? (d < 16 ? 1 : d < 40 ? 2 : 3) : carLod(d, k)); }
}
R.parkedShadow = (P, c) => { for (const l of W.parkCell) for (const p of l) if (Math.abs(p.x - c[0]) < 130 && Math.abs(p.y - c[1]) < 130 && carVisible(P, p, 5)) { const d = Math.hypot(p.x - c[0], p.y - c[1]); queueCar(p, d < 24 ? 1 : d < 60 ? 2 : 3); } };

// ---------------------------------------------------------------- driving physics
const SPEC = {
  sport: { p: 15.5, top: 71, grip: 1.18, m: 1.4, name: 'Aero GT 7' }, gt: { p: 13, top: 66, grip: 1.12, m: 1.6, name: 'Granturismo V' }, suv: { p: 10, top: 56, grip: 1.0, m: 2.1, name: 'Terra X' },
  sed: { p: 9.5, top: 58, grip: 1.0, m: 1.6, name: 'Linea 5' }, hat: { p: 8, top: 52, grip: 1.0, m: 1.25, name: 'Pico' }, wag: { p: 9, top: 56, grip: .98, m: 1.7, name: 'Linea Kombi' }, suv2: { p: 8.6, top: 52, grip: .96, m: 1.95, name: 'Forma 4' },
  van: { p: 6.6, top: 44, grip: .88, m: 2.4, name: 'Cargo S' }, box: { p: 5.6, top: 38, grip: .82, m: 3.4, name: 'Cargo L' }, bus: { p: 4.6, top: 30, grip: .78, m: 9, name: 'Stadtbus' }, raketa: { p: 17, top: 82, grip: 1.26, m: 1.45, boost: 60, vmax: 222.3, tough: 1.7, name: 'Raketa X' },
  mus: { p: 13.5, top: 66, grip: 1.02, m: 1.75, name: 'Koyote 440', v8: 1 }, pick: { p: 9.5, top: 52, grip: .94, m: 2.6, name: 'Bulle 2500', v8: .8 }, cla: { p: 8.4, top: 50, grip: .90, m: 1.9, name: 'Palmera 66', v8: .7 }, cab: { p: 8.8, top: 52, grip: .92, m: 1.9, name: 'Palmera Cabrio', v8: .7 },
  targa: { p: 15, top: 70, grip: 1.16, m: 1.38, name: 'Costa Spider' }, pol: { p: 13.5, top: 66, grip: 1.1, m: 1.85, name: 'Streifenwagen', v8: .6 }
};
const fwdOf = h => [-Math.sin(h), Math.cos(h)];
const rocketPush = (v, s) => s.boost * 1.15 + Math.max(0, v) * .085; // pushes the harder the faster it gets: there is no limit

const CHUTE = new Float32Array(16);
function chuteQueue(c, d) { // the brake parachute behind the rocket car
  const k = c.chute || 0; if (k < .05 || Site.state !== 2 || !c.rot) return; const t = S.time, m = c.rot, y = W.carInfo[c.model].back + .2, z = .95; put(CHUTE, carRot(c.h + Math.sin(t * 6.1) * .05, (c.pitch || 0) + .02 + Math.sin(t * 8.7) * .03, Math.sin(t * 2.6) * .35), c.x + m[1] * y + m[2] * z, c.y + m[4] * y + m[5] * z, (c.z || 0) + m[7] * y + m[8] * z, .25 + .75 * k, WHITE, 0); queue('chute' + (d > 40 ? 1 : 0), CHUTE, 0, 1, KPORT);
}
function physInit(c) { // give a car dynamic state
  if (c.phys) return c;
  Object.assign(c, { phys: true, v: c.v || 0, vl: 0, yr: 0, sa: 0, spin: c.spin || 0, pv: 0, rv: 0, pitch: c.pitch || 0, roll: c.roll || 0, dz: 0, ax: 0, ay: 0, slip: 0, rot: c.rot || carRot(c.h, c.pitch || 0, c.roll || 0) });
  return c;
}

function carStep(c, inp, dt) {
  const S = SPEC[c.model], inf = W.carInfo[c.model], L = Math.abs(inf.ws[0][1] - inf.ws[2][1]), a = L * .5, b = L * .5, g = 9.81;
  const kk = c.mine ? steerK() : 1, kq = Math.sqrt(kk), sp = Math.abs(c.v), dm0 = Math.min(.80, .60 * Math.pow(kk, .35)) / (1 + Math.pow(sp / (11 * kq), 1.55)) + .012, dm = S.vmax && sp > 60 ? Math.min(dm0, S.grip * g * (1 + .40 * (kk - 1)) * (1 + 2.6 * sp * sp / S.vmax / S.vmax) * L * .85 / (sp * sp), sp > 200 ? .5 * L / sp : 9) : dm0, tgt = inp.steer * dm, rate = (Math.abs(tgt) < Math.abs(c.sa) ? 3.2 : 1.9) * kq * (kk > 1 ? kq : 1) / (1 + sp * .02);
  c.sa += clamp(tgt - c.sa, -rate * dt, rate * dt); c.steer = c.sa;
  const jet = S.vmax ? Math.min(1, sp / S.vmax) : 0, mu = S.grip * g * (R.wet > .3 ? .80 : 1) * (1 + .40 * (kk - 1)) * (1 + 2.6 * jet * jet) * (c.sf === undefined ? 1 : c.sf), th = inp.throttle, br = inp.brake; // the wing presses the rocket car onto the road
  let ax = 0;
  if (c.v > -.3 && th > 0) ax += Math.min(S.p, mu * .92) * th * (c.jmp ? 0 : 1) * clamp(1.12 - Math.pow(Math.max(0, c.v) / S.top, 2.2), 0, 1) * (c.v > 14 ? 14 / (14 + (c.v - 14) * (S.pf || .55)) : 1);
  if (inp.boost > .02) ax += rocketPush(c.v, S) * inp.boost;
  if (br > 0) { if (c.v > .4) ax -= mu * .98 * br; else ax -= Math.min(4.2, S.p * .5) * br * clamp(1 - Math.max(0, -c.v) / 11, 0, 1); }
  if (th > 0 && c.v <= -.3) ax += mu * .9 * th;
  ax -= Math.sign(c.v) * (.12 + sp * .012 + (S.vmax ? inp.boost > .2 ? 0 : Math.min(sp * sp * .00050, sp * .30) : sp * sp * (S.cd || .00075))) * (sp > .05 ? 1 : 0); if (S.vmax && br > 0 && c.v > 40) ax -= br * 46 * jet * jet + br * 6 + br * Math.max(0, sp - 200) * .55; // flaps and parachute
  if (S.vmax) { const on = br > .2 && c.v > 42; if (on && !c.chuted && c.mine) sndHit(260, .32, .55); c.chuted = on; c.chute = lerp(c.chute || 0, on ? 1 : 0, 1 - Math.exp(-dt * (on ? 8 : 5))); }
  if (!th && !br && sp < .6) ax -= c.v * 3; // roll to rest
  if (inp.hand && sp > .3) ax -= Math.sign(c.v) * mu * .42;
  c.v += ax * dt; if (!th && !br && Math.abs(c.v) < .04) c.v = 0;
  // sideways: kinematic when slow, saturating tyres when fast
  const kin = c.v * Math.tan(c.sa) / L, bl = sstep(2.2, 6.5, sp);
  const vv = Math.max(sp, 2.5), af = Math.atan2(c.vl + a * c.yr, vv) - c.sa * Math.sign(c.v || 1), ar = Math.atan2(c.vl - b * c.yr, vv);
  const T = (al, m) => -m * Math.sin(1.35 * Math.atan(9.5 * al)), Ff = T(af, mu) * .5, Fr = T(ar, mu * (inp.hand ? .38 : 1.06)) * .5;
  const rN = c.yr + (a * Ff - b * Fr) / (L * L * .235) * kq * dt - c.yr * .35 * dt, vN = c.vl + (Ff * Math.cos(c.sa) + Fr - c.v * c.yr) * dt;
  c.yr = lerp(kin, rN, bl); c.vl = lerp(c.vl * Math.exp(-12 * dt), vN, bl); if (jet > .27) { c.vl *= Math.exp(-3.2 * jet * dt); c.yr *= Math.exp(-(inp.steer ? 1.2 : 5) * jet * dt); }
  if (bl > .5) c.v += (c.vl * c.yr - Math.abs(Ff * Math.sin(c.sa)) * .6) * dt * bl * .6;
  c.slip = Math.abs(ar) * sstep(4, 9, sp) + (inp.hand && sp > 3 ? .15 : 0);
  c.h += c.yr * dt;
  const f = fwdOf(c.h); // left vector is (-cos h, -sin h); vl is measured to the left
  c.x += (f[0] * c.v - Math.cos(c.h) * c.vl) * dt; c.y += (f[1] * c.v - Math.sin(c.h) * c.vl) * dt;
  c.spin -= c.v / inf.r * dt; c.ax = ax; c.ay = c.yr * c.v;
  // body movement on the springs
  c.pp = c.pp || 0; c.rr = c.rr || 0;
  c.pv += (ax * .12 - c.pp * 60 - c.pv * 9) * dt; c.pp += c.pv * dt; c.rv += (c.ay * .13 - c.rr * 60 - c.rv * 8) * dt; c.rr += c.rv * dt;
}

// height and slope from the four wheels
const radZ = (c, x, y) => { const z = groundZ(x, y); return z > (c.z || 0) - 1.4 || isLand(x, y) ? z : Math.max(z, groundZ(c.x, c.y)); }; // a wheel over the edge of a quay does not pull the car into the depth
function carGround(c, dt) {
  const inf = W.carInfo[c.model]; if (inf.bike) { bikeGround(c, dt, inf); return; } if (outOf(c)) { landGround(c, dt, inf); return; } c.sf = 1; c.jmp = 0; c.zv = 0; const ch = Math.cos(c.h), sh = Math.sin(c.h); let z = [];
  for (let i = 0; i < 4; i++) { const w = inf.ws[i], x = c.x + ch * w[0] - sh * w[1], y = c.y + sh * w[0] + ch * w[1]; z.push(radZ(c, x, y) + (c.under && c.under.length ? crushZ(c, x, y) : 0)); }
  const zz = (z[0] + z[1] + z[2] + z[3]) / 4, L = inf.ws[0][1] - inf.ws[2][1], T = inf.ws[1][0] - inf.ws[0][0], p = Math.atan2((z[0] + z[1] - z[2] - z[3]) / 2, L), r = Math.atan2((z[0] + z[2] - z[1] - z[3]) / 2, T), k = 1 - Math.exp(-dt * 16);
  if (c.fold) c.fold = Math.max(0, c.fold - dt * 2.6); c.z = lerp(c.z || 0, zz, k); c.gp = lerp(c.gp || 0, p, k); c.gr = lerp(c.gr || 0, r, k); c.pitch = c.gp + clamp(c.pp || 0, -.05, .05); c.roll = c.gr + clamp(c.rr || 0, -.06, .06); if (c.dmg) { c.roll += c.dmg.sag[0]; c.pitch += c.dmg.sag[1]; } c.rot = carRot(c.h, c.pitch, c.roll);
}

const circles = c => { const i = W.carInfo[c.model], hl = i.hl, bk = i.back, r = i.hw * .96, n = hl - bk > 7 ? 5 : 3, o = []; for (let k = 0; k < n; k++) o.push([bk + r + (hl - bk - 2 * r) * k / (n - 1), r]); return o; };
const CIRC = {};
function circ(c) { return CIRC[c.model] || (CIRC[c.model] = circles(c)); }
function velOf(c) { const f = fwdOf(c.h), v = c.v || 0, l = c.vl || 0; return [f[0] * v - Math.cos(c.h) * l, f[1] * v - Math.sin(c.h) * l]; }
function setVel(c, vx, vy) { const f = fwdOf(c.h); c.v = vx * f[0] + vy * f[1]; c.vl = -(vx * Math.cos(c.h) + vy * Math.sin(c.h)); }

// car against walls and posts. returns impact speed
function carWalls(c) {
  let hit = 0, B = null; const f = fwdOf(c.h);
  for (const [o, r] of circ(c)) {
    const p = { x: c.x + f[0] * o, y: c.y + f[1] * o }, x = p.x, y = p.y, n = collide(p, r, (c.z || 0) + (c.fly ? c.fly : 0) + .6);
    if (!n) continue; c.x += p.x - x; c.y += p.y - y;
    const v = velOf(c), vn = v[0] * n[0] + v[1] * n[1]; if (vn < 0) { const tx = v[0] - vn * n[0], ty = v[1] - vn * n[1], e = vn < -5 ? .07 : .18; setVel(c, tx * .93 - vn * e * n[0], ty * .93 - vn * e * n[1]); c.yr += clamp((f[0] * n[1] - f[1] * n[0]) * o * vn * -.05, -1.2, 1.2) * -1; if (-vn > hit) { hit = -vn; B = [p.x - n[0] * r, p.y - n[1] * r, n[0], n[1], Hit.post]; } const vt = Math.hypot(tx, ty); if (vt > 5) scrape(c, p.x - n[0] * r, p.y - n[1] * r, n, vt); }
  }
  if (B && hit > 2.2) hurt(c, B[0], B[1], B[2], B[3], hit, B[4]);
  return hit;
}
// two cars
function carCar(a, b) {
  if (Math.abs(a.x - b.x) > 9 || Math.abs(a.y - b.y) > 9) return 0; const fa = fwdOf(a.h), fb = fwdOf(b.h); let hit = 0, B = null;
  for (const [oa, ra] of circ(a)) for (const [ob, rb] of circ(b)) {
    const dx = a.x + fa[0] * oa - b.x - fb[0] * ob, dy = a.y + fa[1] * oa - b.y - fb[1] * ob, d = Math.hypot(dx, dy), m = ra + rb; if (d >= m || d < 1e-4) continue;
    physInit(b); const nx = dx / d, ny = dy / d, ma = SPEC[a.model].m, mb = SPEC[b.model].m, s = ma + mb, pen = m - d; a.x += nx * pen * mb / s; a.y += ny * pen * mb / s; b.x -= nx * pen * ma / s; b.y -= ny * pen * ma / s;
    const va = velOf(a), vb = velOf(b), rv = (va[0] - vb[0]) * nx + (va[1] - vb[1]) * ny; if (rv < 0) { const j = -1.22 * rv / (1 / ma + 1 / mb); setVel(a, va[0] + nx * j / ma, va[1] + ny * j / ma); setVel(b, vb[0] - nx * j / mb, vb[1] - ny * j / mb); b.yr += clamp((fb[0] * -ny - fb[1] * -nx) * ob * j * -.03, -2, 2); if (-rv > hit) { hit = -rv; B = [a.x + fa[0] * oa - nx * ra, a.y + fa[1] * oa - ny * ra, nx, ny, 2 * mb / s, 2 * ma / s]; } b.loose = 2.5; }
  }
  if (B && hit > 2.2) { hurt(a, B[0], B[1], B[2], B[3], hit * Math.min(1.1, B[4]) * .8, 2); hurt(b, B[0], B[1], -B[2], -B[3], hit * Math.min(1.1, B[5]) * .8, 2); }
  return hit;
}
// a car that was pushed slides to rest
function carLoose(c, dt) { const v = velOf(c), s = Math.hypot(v[0], v[1]), k = Math.max(0, 1 - 6.5 * dt / Math.max(s, .01)); setVel(c, v[0] * k, v[1] * k); c.yr *= Math.exp(-3 * dt); c.h += c.yr * dt; const w = velOf(c); c.x += w[0] * dt; c.y += w[1] * dt; carWalls(c); carGround(c, dt); if (s > .15) c.loose = Math.max(c.loose, .4); c.loose -= dt; }

// ---------------------------------------------------------------- road network and traffic
const phaseOf = (id, t) => { const ax = id >= 128 ? 1 : 0, j = id - ax * 128, c = (t + (j % 9) * 7 + Math.floor(j / 9) * 11 + ax * 20) % 40; return c < 15 ? 2 : c < 17.5 ? 1 : 0; };
const hasLight = (i, j) => XT[i] === 0 || (XT[i] === 1 && YT[j] === 1);
const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // N E S W
const laneOff = (cls, l) => cls === 0 ? [3.5, 6.9][l] : cls === 1 ? 1.8 : 1.62;
const nodeOK = (i, j) => i >= 0 && j >= 0 && i < 9 && j < 9;
// straight piece from node (i,j) in direction d on lane l
function straight(i, j, d, l) {
  const [dx, dy] = DIR[d], i2 = i + dx, j2 = j + dy, alongY = dx === 0, cls = alongY ? XT[i] : YT[j], o = laneOff(cls, l), a = (alongY ? HW[YT[j]] : HW[XT[i]]) + RC, b = (alongY ? HW[YT[j2]] : HW[XT[i2]]) + RC, x0 = XR[i] + dx * a + dy * o, y0 = YR[j] + dy * a - dx * o, len = Math.abs(alongY ? YR[j2] - YR[j] : XR[i2] - XR[i]) - a - b;
  return { i, j, d, l, i2, j2, cls, x: x0, y: y0, dx, dy, h: Math.atan2(-dx, dy), len, key: 's' + i + ',' + j + ',' + d + ',' + l, vmax: cls === 0 ? 14.5 : cls === 1 ? 11.5 : 8, light: hasLight(i2, j2) ? j2 * 9 + i2 + (alongY ? 0 : 128) : -1 };
}
// curve through the junction from the end of s to the start of n
function through(s, n) {
  const x0 = s.x + s.dx * s.len, y0 = s.y + s.dy * s.len, x1 = n.x, y1 = n.y, k = Math.hypot(x1 - x0, y1 - y0) * (s.d === n.d ? .33 : .52), pts = []; let L = 0;
  for (let q = 0; q <= 14; q++) { const t = q / 14, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t, X = a * x0 + b * (x0 + s.dx * k) + c * (x1 - n.dx * k) + e * x1, Y = a * y0 + b * (y0 + s.dy * k) + c * (y1 - n.dy * k) + e * y1; if (q) L += Math.hypot(X - pts[q - 1][0], Y - pts[q - 1][1]); pts.push([X, Y, L]); }
  return { pts, len: L, curve: true, i2: s.i2, j2: s.j2, key: 'c' + s.i2 + ',' + s.j2, vmax: s.d === n.d ? Math.min(s.vmax, n.vmax) : ((s.d + 1) % 4 === n.d ? 4.6 : 6.2), light: -1, turn: (n.d - s.d + 4) % 4 };
}
function onPiece(p, s, o) { // position and heading at distance s
  if (!p.curve) { o.x = p.x + p.dx * s; o.y = p.y + p.dy * s; o.h = p.h; return; }
  let q = 1; while (q < p.pts.length - 1 && p.pts[q][2] < s) q++; const a = p.pts[q - 1], b = p.pts[q], t = clamp((s - a[2]) / (b[2] - a[2]), 0, 1); o.x = lerp(a[0], b[0], t); o.y = lerp(a[1], b[1], t);
  const c = p.pts[Math.min(p.pts.length - 1, q + 1)], h0 = Math.atan2(-(b[0] - a[0]), b[1] - a[1]), h1 = q < p.pts.length - 1 ? Math.atan2(-(c[0] - b[0]), c[1] - b[1]) : h0; o.h = h0 + angDiff(h1, h0) * t;
}
function nextStraight(s, rnd) {
  const opt = []; for (const t of [0, 1, 3]) { const d = (s.d + t) % 4, i = s.i2 + DIR[d][0], j = s.j2 + DIR[d][1]; if (!nodeOK(i, j)) continue; const cls = DIR[d][0] === 0 ? XT[s.i2] : YT[s.j2]; if (s.cls === 0 && t === 1 && s.l === 0) continue; if (s.cls === 0 && t === 3 && s.l === 1) continue; opt.push([d, cls, t === 0 ? 3.2 : cls === 2 ? .7 : 1.4]); }
  if (!opt.length) { for (const t of [1, 3]) { const d = (s.d + t) % 4; if (nodeOK(s.i2 + DIR[d][0], s.j2 + DIR[d][1])) opt.push([d, DIR[d][0] === 0 ? XT[s.i2] : YT[s.j2], 1]); } }
  let w = 0; opt.forEach(o => w += o[2]); let r = rnd() * w, c = opt[0]; for (const o of opt) { r -= o[2]; if (r <= 0) { c = o; break; } }
  const t = (c[0] - s.d + 4) % 4; return straight(s.i2, s.j2, c[0], c[1] === 0 ? (t === 1 ? 1 : t === 3 ? 0 : s.cls === 0 ? s.l : (rnd() < .5 ? 0 : 1)) : 0);
}

const Traffic = { n: 46, rnd: rng(77), t: 0 };
function trafficSpawn(c, px, py, first) {
  const r = Traffic.rnd;
  for (let k = 0; k < 40; k++) {
    const i = Math.floor(r() * 9), j = Math.floor(r() * 9), d = Math.floor(r() * 4); if (!nodeOK(i + DIR[d][0], j + DIR[d][1])) continue;
    const cls = DIR[d][0] === 0 ? XT[i] : YT[j]; if (cls === 2 && r() < .55) continue; const p = straight(i, j, d, cls === 0 ? Math.floor(r() * 2) : 0), s = 6 + r() * (p.len - 16), o = {}; onPiece(p, s, o); const q = Math.hypot(o.x - px, o.y - py);
    if (q > 310 || q < (first ? 25 : 150)) continue; if (Cars.list.some(z => z !== c && Math.hypot(z.x - o.x, z.y - o.y) < 14)) continue;
    Object.assign(c, o, { piece: p, s, next: nextStraight(p, r), v: p.vmax * .7, loose: 0, phys: false, z: 0, dz: 0, pitch: 0, roll: 0, wait: 0, gone: false, off: 0, dg: 0 }); c.curve = through(p, c.next); c.rot = carRot(c.h, 0, 0); return true;
  }
  return false;
}
// the second half of the car park arrives once the game runs; until then similar cars stand in
const STAND = { gt: 'sport', suv: 'suv2', box: 'van', bus: 'van', raketa: 'sport', targa: 'sport', mus: 'sed', pick: 'suv2', cla: 'sed', cab: 'sed', pol: 'sed' }, Fleet = { state: 0, ok: false };
const MIX = [['sed', 'sed', 'sed', 'hat', 'hat', 'hat', 'wag', 'wag', 'suv2', 'suv2', 'suv2', 'van', 'suv', 'gt', 'sport', 'box'], ['sed', 'sed', 'hat', 'hat', 'wag', 'suv2', 'suv2', 'van', 'suv', 'gt', 'sport', 'targa', 'mus', 'mus', 'mus', 'pick', 'pick', 'pick', 'cla', 'cla', 'cab', 'cab', 'pol', 'pol', 'box']];
const TONES = { cla: [0, 5, 7, 8, 12, 13, 14], cab: [12, 12, 13, 0, 5, 14, 7], mus: [9, 9, 1, 5, 0, 14, 15, 4], pick: [4, 0, 1, 5, 6, 3, 8, 13], targa: [14, 5, 9, 13, 12, 0], sport: [5, 9, 14, 0, 1, 15, 13], gt: [4, 1, 2, 5, 15, 0], pol: [1], raketa: [1] };
const pickModel = r => { if (Moto.ok && r * 53 % 1 < .15) return BIKES[Math.floor(r * 7)]; const m = MIX[Fleet2.ok ? 2 : Fleet.ok ? 1 : 0]; return m[Math.floor(r * m.length)]; }, tone = (m, r) => { const t = TONES[m]; return t ? t[Math.floor(r * t.length)] : Math.floor(r * 12); };
const farLevel = () => { for (const k in W.carInfo) if (!W.mesh[k + 3]) W.mesh[k + 3] = W.mesh[k + 2]; };
function standIns() { farLevel(); for (const k in STAND) if (!W.carInfo[k]) { W.carInfo[k] = W.carInfo[STAND[k]]; for (const l of [0, 1, 2, 3]) W.mesh[k + l] = W.mesh[STAND[k] + l]; } }
function fleetLoad() {
  if (Fleet.job) return Fleet.job; return Fleet.job = (async () => {
    try {
      const [h, b] = await loadPack('a/fleet.json'); await rest(40); if (R.lost) return; buildMeshes(h, b); Object.assign(W.carInfo, h.cars); farLevel(); Fleet.ok = true; const r = Traffic.rnd, away = (c, d) => Math.hypot(c.x - S.x, c.y - S.y) > d;
      for (const c of Cars.list) if (c.npc && !c.taxi && c.model !== 'bus' && away(c, 60)) { c.model = pickModel(r()); c.col = tone(c.model, r()); c.siren = blue(c.model) && r() < .4; }
      const two = ['mus', 'cla', 'cab', 'targa', 'mus', 'cab', 'pick', 'cla', 'sport', 'gt']; for (const l of W.parkCell) for (const c of l) { if (!away(c, 40) || r() > .55) continue; const m = two[Math.floor(r() * two.length)], n = nearCars(c.x, c.y, 9).reduce((a, o) => o === c ? a : Math.min(a, Math.hypot(o.x - c.x, o.y - c.y) - (W.carInfo[o.model].hl - W.carInfo[o.model].back) / 2), 9); if ((W.carInfo[m].hl - W.carInfo[m].back) / 2 + .45 > n) continue; c.model = m; c.col = tone(m, r()); }
      R.shKey = ''; if (Show.on) Show.set(Show.i);
    } catch (e) { console.warn('fleet', e); Fleet.job = null; }
  })();
}
function trafficInit(px, py) {
  const r = Traffic.rnd;
  Cars.list = Cars.list.filter(c => c.mine || c.fix || c.own);
  for (let k = 0; k < Traffic.n; k++) { const c = newTraffic(k); if (trafficSpawn(c, px, py, true)) Cars.list.push(c); } Umland.cars = []; Umland.fresh = true;
}
function newTraffic(k) { const r = Traffic.rnd, bus = k % 23 === 11, taxi = k % 9 === 4, mo = bus ? 'bus' : taxi ? 'sed' : pickModel(r()); return { model: mo, col: bus ? 5 : taxi ? 8 : tone(mo, r()), siren: blue(mo) && r() < .4, taxi: taxi && !bus, npc: true, spin: 0, state: 0, id: k, agg: .85 + r() * .3 }; }
// whoever comes back from the island or the airport finds the streets filling up again
function trafficFill(dt, px, py) { if ((Traffic.f = (Traffic.f || 0) - dt) > 0) return; Traffic.f = .2; let n = 0; for (const c of Cars.list) if (c.npc && !c.land && !c.mine) n++; if (n >= Traffic.n) return; const c = newTraffic(Traffic.k = ((Traffic.k || 0) + 1) % 230); if (trafficSpawn(c, px, py, false)) Cars.list.push(c); }
// px,py player; obstacles: things on the road the drivers must not hit [{x,y,r,vx,vy}]
function trafficStep(dt, px, py, obs) { const out = cityDist(px, py); umlandStep(dt); if (out > 330) return; if (S.mode !== 'title' && !R.space) trafficFill(dt, px, py);
  Traffic.t += dt; const L = Cars.list, map = new Map(), now = R.time % 7200;
  for (const c of L) if (c.piece && !c.loose) { let a = map.get(c.piece.key); if (!a) map.set(c.piece.key, a = []); a.push(c); }
  for (const a of map.values()) a.sort((p, q) => p.s - q.s);
  for (const c of L) {
    if (c.mine || !c.piece || c.land) continue; const dp = Math.hypot(c.x - px, c.y - py);
    if (dp > 345) { trafficSpawn(c, px, py, false); continue; }
    if (c.stun > 0 && !(c.loose > 0)) { c.stun -= dt; c.v = 0; c.rejoin = 1.2; c.state = 4 | (R.preset === 2 ? 2 : 0); continue; }
    if (c.loose > 0) { carLoose(c, dt); if (c.loose <= 0) { c.rejoin = 1.2; } c.state = 1 | (R.preset === 2 ? 2 : 0) | 4; continue; }
    const p = c.piece, inf = W.carInfo[c.model], front = inf.hl; let vt = p.vmax * c.agg, gap = 1e3, gv = 0; const look = c.v * 2.4 + 12;
    // queue ahead on the same piece and the next ones
    const same = map.get(p.key); if (same) { if (!p.curve) { for (const o of same) if (o !== c && o.s > c.s && o.s - c.s - front + W.carInfo[o.model].back < gap) { gap = o.s - c.s - front + W.carInfo[o.model].back; gv = o.v; } } }
    const nxt = p.curve ? c.next : c.curve, rest = p.len - c.s; if (rest < look && nxt) { const a = map.get(nxt.key); if (a && !nxt.curve) for (const o of a) { const g = rest + o.s - front + W.carInfo[o.model].back; if (g < gap) { gap = g; gv = o.v; } } if (!p.curve && c.next) { const b = map.get(c.next.key); if (b) for (const o of b) { const g = rest + nxt.len + o.s - front + W.carInfo[o.model].back; if (g < gap) { gap = g; gv = o.v; } } } }
    // junction ahead
    if (!p.curve) {
      const stop = rest - 5.4 - front; if (c.curve && c.curve.vmax < vt) vt = Math.min(vt, Math.sqrt(c.curve.vmax * c.curve.vmax + 2 * 2.2 * Math.max(0, rest)));
      if (stop > -1.5 && stop < look + 10) {
        let halt = false; if (p.light >= 0) { const ph = phaseOf(p.light, now); halt = ph === 0 || (ph === 1 && stop > c.v * c.v / 7); }
        else { // give way: only one direction at a time
          const k = p.i2 + ',' + p.j2, n = Traffic.lock || (Traffic.lock = {}), q = n[k]; if (q && q.c !== c && Traffic.t - q.t < 6 && q.c.piece && (q.c.piece.key === 'c' + k || (q.c.piece.i2 === p.i2 && q.c.piece.j2 === p.j2 && !q.c.piece.curve)) && q.d % 2 !== p.d % 2) halt = true; else if (stop < 7) n[k] = { c, t: Traffic.t, d: p.d };
        }
        if (!halt && stop < 9) { const b = c.next && map.get(c.next.key); if (b && b.length && b[0].s + W.carInfo[b[0].model].back < 5.5 && b[0].v < 1.5) halt = true; } // do not block the crossing
        if (halt && stop < gap) { gap = Math.max(.01, stop); gv = 0; }
      }
    }
    // free obstacles in the corridor ahead (player, pedestrians, cars in the junction)
    let bl = null; const f = p.curve ? fwdOf(c.h) : [p.dx, p.dy], chk = (x, y, r, vx, vy, st) => { const rx = x - c.x, ry = y - c.y, al = rx * f[0] + ry * f[1], ls = rx * f[1] - ry * f[0], lt = Math.abs(ls); if (st && !p.curve && al > -front - r && al < 34 && Math.abs(ls - (c.off || 0)) < r + inf.hw + .3) { if (!bl || al > bl.al) bl = { al, ls, r, a0: Math.min(al, bl ? bl.a0 : 99) }; else bl.a0 = Math.min(bl.a0, al); if (c.dg) return; } if (al > 0 && al < look + 4 && lt < r + inf.hw + .25) { const g = al - front - r; if (g < gap) { gap = Math.max(.01, g); gv = Math.max(0, vx * f[0] + vy * f[1]); } } };
    if (dp < 200) for (const o of obs) { const g0 = gap; chk(o.x, o.y, o.r, o.vx, o.vy, o.st); if (o.me && gap < g0 && c.wait > 4.5 && gap < 7 && Traffic.t - (Traffic.honk || -9) > 7) { Traffic.honk = Traffic.t + Traffic.rnd() * 5; sndBeep(clamp(1.3 - Math.hypot(o.x - c.x, o.y - c.y) * .06, .15, 1)); } }
    // drive around a car that stands in the lane as soon as the other side is free
    if (bl && rest > bl.al + 11) {
      const d = bl.r + inf.hw + .42 - (bl.ls - (c.off || 0)), free = d < 4.7 && !L.some(o => { if (o === c || o.mine) return false; const rx = o.x - c.x, ry = o.y - c.y, al = rx * f[0] + ry * f[1], la = rx * f[1] - ry * f[0] - (c.off || 0) + d, same = Math.cos(o.h - c.h) > 0; return Math.abs(la) < inf.hw + W.carInfo[o.model].hw + .25 && (same ? al > -9 - Math.max(0, o.v - c.v) * 3 && al < 10 : al > -5 && al < bl.al + 22 + o.v * 4.5); });
      if (free || c.dg) { c.dg = Math.max(d, c.dg || 0); c.dgS = c.s + bl.al + front + 3.5; } if (c.dg) { vt = Math.min(vt, 5.5); if (c.dg - (c.off || 0) > .45 && bl.a0 < front + bl.r + 1.1) { gap = Math.min(gap, .3); gv = 0; } }
    }
    if (c.dg && (p.curve || c.s > c.dgS)) c.dg = 0;
    if (p.curve || rest < 14) for (const o of L) if (o !== c && Math.abs(o.x - c.x) < 14 && Math.abs(o.y - c.y) < 14 && (o.loose > 0 || (o.piece && o.piece.curve && (o.id < c.id || o.s > c.s)))) chk(o.x, o.y, 1.1, o.v * -Math.sin(o.h), o.v * Math.cos(o.h));
    // intelligent driver model
    const aM = 1.9, bM = 2.8, s0 = 2.1, dv = c.v - gv, ss = s0 + Math.max(0, c.v * 1.25 + c.v * dv / (2 * Math.sqrt(aM * bM))); let acc = aM * (1 - Math.pow(c.v / Math.max(.1, vt), 4) - (gap < 900 ? Math.pow(ss / Math.max(gap, .25), 2) : 0)); acc = clamp(acc, -7.5, aM);
    c.wait = c.v < .3 ? (c.wait || 0) + dt : 0; if (c.wait > 14 && gap > .8 && p.curve) acc = Math.max(acc, .8);
    const pv = c.v; c.v = Math.max(0, c.v + acc * dt); c.s += c.v * dt; c.brk = lerp(c.brk || 0, acc < -.7 || c.v < .2 ? 1 : 0, .2);
    if (c.s >= p.len) { c.s -= p.len; if (p.curve) { c.piece = c.next; c.next = nextStraight(c.piece, Traffic.rnd); c.curve = through(c.piece, c.next); } else c.piece = c.curve; }
    const o = {}; onPiece(c.piece, c.s, o); const of = c.off || 0, rt = (.35 + Math.min(1, c.v / 3) * 1.15) * dt; if (c.dg || of) { c.off = of + clamp((c.dg || 0) - of, -rt, rt); if (Math.abs(c.off) < .004 && !c.dg) c.off = 0; o.x -= Math.cos(o.h) * c.off; o.y -= Math.sin(o.h) * c.off; if (c.v > .4) o.h += clamp((c.off - of) / (dt * Math.max(c.v, 2.5)), -.35, .35) * .9; } if (c.rejoin > 0) { c.rejoin -= dt; const k = 1 - Math.exp(-dt * 3); c.x = lerp(c.x, o.x, k); c.y = lerp(c.y, o.y, k); c.h += angDiff(o.h, c.h) * k; } else { const dh = angDiff(o.h, c.h); c.steer = lerp(c.steer || 0, clamp(dh * 5 / Math.max(.3, c.v * dt * 3 + .3), -.5, .5), .15); c.x = o.x; c.y = o.y; c.h = o.h; }
    c.spin -= c.v / inf.r * dt; c.pitch = lerp(c.pitch || 0, clamp(-(c.v - pv) / dt * .005, -.03, .03), .1); if (inf.bike) { c.lean = lerp(c.lean || 0, clamp(Math.atan(angDiff(c.h, c.h1 === undefined ? c.h : c.h1) / dt * c.v / 9.81), -.6, .6), .12); c.steer *= .6; } c.h1 = c.h; c.rot = carRot(c.h, c.pitch, inf.bike ? -c.lean : 0);
    const near = !c.piece.curve && c.piece.len - c.s < 34, tn = c.curve ? c.curve.turn : 0, turn = c.piece.curve ? c.piece.turn : near ? tn : 0; c.state = (c.brk > .5 ? 1 : 0) | 2 | (turn === 1 || turn === 3 ? 4 : 0);
  }
}

// ---------------------------------------------------------------- air traffic above the roofs
const Air = [];
function airInit() { const r = rng(5); for (let k = 0; k < 34; k++) { const ns = r() < .5, lane = ns ? XR[1 + Math.floor(r() * 7)] : YR[1 + Math.floor(r() * 7)], dir = r() < .5 ? 1 : -1; Air.push({ ns, lane: lane + dir * 7, dir, s: r() * 1500 - 750, z: 48 + Math.floor(r() * 6) * 17 + (dir > 0 ? 6 : 0), v: 26 + r() * 16, c: Math.floor(r() * 12), state: 2 }); } }
function airStep(dt) { for (const a of Air) { a.s += a.v * dt; if (a.s > 780) a.s -= 1560; const w = Math.sin(R.time * .5 + a.lane) * .6; a.x = a.ns ? a.lane + w : a.s * a.dir; a.y = a.ns ? a.s * a.dir + 20 : a.lane + w; a.h = a.ns ? (a.dir > 0 ? 0 : Math.PI) : (a.dir > 0 ? -Math.PI / 2 : Math.PI / 2); } }
const KFLY = { kind: 0, alpha: .78 }, FLAT = [0, 0, 1, 0, 1, 0, -1, 0, 0];
// flying car: the sports car body with its wheels folded flat, thrusters glowing underneath
function queueFlyer(c, z, paint, d) {
  const l = d < 11 ? 0 : d < 60 ? 1 : d < 130 ? 2 : 3, m = c.rot || (c.rot = carRot(c.h, 0, 0)), t = Cars.tmp, inf = W.carInfo.sport; put(t, m, c.x, c.y, z, 1, paint, c.state || 0); queue('sport' + l, t, 0, 1, KFLY); if (d > 130) return;
  for (let i = 0; i < 4; i++) { const w = inf.ws[i], a = [w[0] * 1.02, w[1], w[2] - .10], x = c.x + m[0] * a[0] + m[1] * a[1] + m[2] * a[2], y = c.y + m[3] * a[0] + m[4] * a[1] + m[5] * a[2], zz = z + m[6] * a[0] + m[7] * a[1] + m[8] * a[2], r = []; for (let q = 0; q < 3; q++) for (let k = 0; k < 3; k++) r.push(m[q * 3] * FLAT[k] + m[q * 3 + 1] * FLAT[3 + k] + m[q * 3 + 2] * FLAT[6 + k]); put(t, r, x, y, zz, .92, WHITE, 0); queue('w_cc' + l, t, 0, 1, KWHEEL); put(t, m, x, y, zz - .13, 1, WHITE, 0); queue('thrust', t, 0, 1, KWHEEL); }
}
function queueAir(P, cam) { for (const a of Air) { const d = Math.hypot(a.x - cam[0], a.y - cam[1], a.z - cam[2]); if (d > 900 || !boxIn(P, a.x, a.y, a.z, 3, 3, 2)) continue; a.rot = null; queueFlyer(a, a.z, PAINT[a.c], d); } }

// ---------------------------------------------------------------- maglev: four cars shuttling between two stations
const Rail = { x: -166.8, z: 10.62, a: -408, b: 410, y: 0, v: 0 };
function railStep() { // timetable: 14 s stop, 58 s ride, in both directions
  const T = 144, t = R.time % T, ride = 58, stop = 14, f = u => { u = clamp(u, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); }; const back = t >= T / 2, q = f(((back ? t - T / 2 : t) - stop) / ride), y = back ? lerp(Rail.b, Rail.a, q) : lerp(Rail.a, Rail.b, q); Rail.v = (y - Rail.y) / .016; Rail.y = y;
}
const KTRAM = { kind: 0 };
function queueRail(P, cam) { const t = Cars.tmp; for (let i = 0; i < 4; i++) { const y = Rail.y + (i - 1.5) * 17.35, d = Math.hypot(Rail.x - cam[0], y - cam[1]); if (d > 900 || !boxIn(P, Rail.x, y, Rail.z + 1.6, 2, 9, 2)) continue; put(t, carRot(i === 0 ? Math.PI : 0, 0, 0), Rail.x, y, Rail.z, 1, WHITE, 0); queue((i === 0 || i === 3 ? 'tramh' : 'tram') + (d < 70 ? 0 : 1), t, 0, 1, KTRAM); } }
