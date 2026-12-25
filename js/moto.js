// Motorbikes: riding with lean, the view over the handlebars, riders in the traffic, falling off and getting up again.
'use strict';
const Moto = { ok: false, job: null, B: {}, ride: null, down: new Set(), F: null };
Object.assign(SPEC, { m1: { p: 14.5, top: 78, grip: 1.22, m: .30, name: 'Vento 900', bike: 1, hi: 1, wheelie: 1 }, m2: { p: 8.6, top: 50, grip: .96, m: .42, name: 'Palma Cruiser', bike: 1, v8: .8 }, m3: { p: 5.4, top: 27, grip: .96, m: .22, name: 'Lido 125', bike: 1, hi: .55 },
  m4: { p: 18.5, top: 92, grip: 1.34, m: .36, boost: 46, vmax: 222.3, name: 'Raketa Zwei', bike: 1, hi: 1, wheelie: 1, flug: 1, tough: 1.8 } });
Object.assign(TONES, { m1: [5, 5, 1, 9, 14, 0, 4], m2: [13, 13, 1, 11, 4, 8, 5], m3: [12, 12, 13, 7, 14, 0, 9], m4: [1, 9, 5, 14, 15, 7] }); Object.assign(STAND, { m4: 'hat', m1: 'hat', m2: 'hat', m3: 'hat' });
const isBike = c => !!(c && c.model && SPEC[c.model].bike), BIKES = ['m3', 'm2', 'm3', 'm1', 'm2', 'm3', 'm1'];
const mul3 = (A, B) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return r; };
const rotX3 = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, at3 = (m, p, o) => [o[0] + m[0] * p[0] + m[1] * p[1] + m[2] * p[2], o[1] + m[3] * p[0] + m[4] * p[1] + m[5] * p[2], o[2] + m[6] * p[0] + m[7] * p[1] + m[8] * p[2]];
const rotAx = (u, a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 - c, [x, y, z] = u; return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k]; };

function motoLoad() {
  if (Moto.job) return Moto.job; return Moto.job = (async () => {
    try {
      const [h, b] = await loadPack('a/moto.json'); await rest(30); if (R.lost) return; buildMeshes(h, b); Moto.B = h.moto; const E = { m4: [0, -.31, 1.215], m1: [0, -.31, 1.215], m2: [0, -.44, 1.45], m3: [0, -.46, 1.335] }, D = { m4: [1.02, -1.16, 1.16], m1: [1.02, -1.04, 1.13], m2: [1.22, -1.22, 1.30], m3: [.90, -1.06, 1.28] };
      for (const e of ['s0', 's1', 's2', 'h']) W.mesh['m4' + e] = W.mesh['m1' + e]; // the rocket bike shares fork and gloves
      for (const k of ['m1', 'm2', 'm3', 'm4']) { const q = Moto.B[k], [f, r, hh] = D[k]; W.carInfo[k] = { bike: true, hw: .40, hl: f, back: r, h: hh, r: q.F[2], wr: 1, wheel: q.wf, ws: [[-.1, q.F[1], q.F[2]], [.1, q.F[1], q.F[2]], [-.1, q.R[1], q.R[2]], [.1, q.R[1], q.R[2]]], eye: E[k], seat: 0, open: true }; }
      if (Moto.B.m1.scr) { const [, y, z, t, w, v] = Moto.B.m1.scr, f = []; for (const a of [-1, 1]) for (const q of [-1, 1]) f.push(a * w, y + q * v * Math.sin(t) - .004, z + q * v * Math.cos(t), a > 0 ? .455 : .02, (1 - q) / 2); Moto.scr = quadVao(f); }
      Moto.ok = true; const r = Traffic.rnd; for (const c of Cars.list) if (c.npc && c.piece && !c.taxi && c.model !== 'bus' && r() < .16 && Math.hypot(c.x - S.x, c.y - S.y) > 60) { c.model = BIKES[Math.floor(r() * BIKES.length)]; c.col = tone(c.model, r()); c.siren = false; c.rot = carRot(c.h, 0, 0); } parkBikes(); R.shKey = ''; if (Show.on) Show.set(Show.i);
    } catch (e) { console.warn('moto', e); Moto.job = null; }
  })();
}
const quadVao = f => { const gl = G.gl, v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(f), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); gl.bindVertexArray(null); return { v, n: f.length / 5 }; };
// rows of bikes at the kerb where a car was parked, and two next to the place where the game begins
function parkBikes() {
  const r = rng(907), add = (m, x, y, h, col) => { const c = { model: m, x, y, z: groundZ(x, y), h, col, parked: true, cell: cellOf(x, y), stand: true, steer: .45 }; c.rot = carRot(h, 0, -.19); W.parkCell[c.cell].push(c); }; let n = 0;
  for (const l of W.parkCell) { if (n > 46) break; for (let i = l.length - 1; i >= 0; i--) { const c = l[i], f = fwdOf(c.h), big = Math.hypot(c.x - S.x, c.y - S.y); if (SPEC[c.model].bike || c.col === 12 && c.model === 'sport' || big < 14 || r() > .055 || collide({ x: c.x, y: c.y }, .9, .5)) continue; l.splice(i, 1); n++; const k = r(), kind = k < .42 ? 'm3' : k < .78 ? 'm2' : 'm1'; for (const o of [-1.75, -.6, .55, 1.7]) if (r() < .86) { const m = r() < .8 ? kind : BIKES[Math.floor(r() * 7)]; add(m, c.x + f[0] * o, c.y + f[1] * o, c.h + 1.0 + (r() - .5) * .16, tone(m, r())); } break; } }
  const spot = (x, y) => { for (let q = 0; q < 60; q++) { const a = q * 2.4, d = .3 * Math.sqrt(q) * 1.6, p = { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d }; if (!collide({ ...p }, 1.2, .5) && !nearCars(p.x, p.y, 7).some(c => { const i = W.carInfo[c.model], f = fwdOf(c.h), a = (p.x - c.x) * f[0] + (p.y - c.y) * f[1], b = (p.x - c.x) * f[1] - (p.y - c.y) * f[0]; return a > i.back - 1.0 && a < i.hl + 1.0 && Math.abs(b) < i.hw + (i.bike ? .75 : 1.3); })) return p; } return null; };
  for (const [m, x, y, h, col] of [['m2', 82.6, -428.6, -.50, 13], ['m1', 84.7, -428.8, -.50, 5], ['m3', 86.7, -428.9, -.50, 12]]) { const p = spot(x, y); if (p) add(m, p.x, p.y, h, col); }
}

// ---------------------------------------------------------------- drawing
function queueBike(c, lod, fp) {
  const B = Moto.B[c.model]; if (!B) return; const m = c.rot || (c.rot = carRot(c.h, c.pitch || 0, c.roll || 0)), t = Cars.tmp, o = [c.x, c.y, (c.z || 0) + (c.dz || 0) + (c.fly || 0)], col = PAINT[c.col % PAINT.length], st = (c.state || 0), l = Math.min(lod, 2), K = fp ? KIN : KCAR, Rs = mul3(m, rotAx(B.u, c.steer || 0)), H = at3(m, B.H, o), sp = rotX3(c.spin || 0);
  put(t, m, o[0], o[1], o[2], 1, col, st); queue(c.model + 'b' + l, t, 0, 1, K); put(t, Rs, H[0], H[1], H[2], 1, col, st); queue(c.model + 's' + l, t, 0, 1, K); if (fp) { queue(c.model + 'h', t, 0, 1, K); if (B.arm) for (const s of [1, -1]) { const [a, b] = B.arm, p = at3(Rs, [s * a[0] - B.H[0], a[1] - B.H[1], a[2] - B.H[2]], H), q = at3(m, [s * b[0], b[1], b[2]], o), y = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], x = norm3(cross3(y, [m[2], m[5], m[8]])), z = norm3(cross3(x, y)); put(t, [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], p[0], p[1], p[2], 1, col, st); queue(rideKey(c.model) + 'a', t, 0, 1, K); } } // the upper arms follow from the elbows to the shoulders
  if (B.fin) for (const s of [1, -1]) { const a = s * lerp(1.12, .07, sstep(0, 1, c.fold || 0)), ca = Math.cos(a), sa = Math.sin(a), h = at3(m, [s * B.fin[0], B.fin[1], B.fin[2]], o); put(t, mul3(m, [ca, 0, -sa, 0, 1, 0, sa, 0, ca]), h[0], h[1], h[2], 1, col, st); queue((s > 0 ? 'm4r' : 'm4l') + l, t, 0, 1, K); } // wings: up on the road, spread in the air
  const f = at3(Rs, [B.F[0] - B.H[0], B.F[1] - B.H[1], B.F[2] - B.H[2]], H), r = at3(m, B.R, o); put(t, mul3(Rs, sp), f[0], f[1], f[2], 1, WHITE, 0); queue(B.wf + l, t, 0, 1, KWHEEL); put(t, mul3(m, sp), r[0], r[1], r[2], 1, WHITE, 0); queue(B.wr + l, t, 0, 1, KWHEEL);
}
// the person on the bike and the helmet; ghost: only the shadow, because the picture is seen through these eyes
const rideKey = n => n === 'm4' ? 'm1' : n, rideClip = (k, n) => { const L = Object.keys(Moto.ride); return 15 + k * L.length + L.indexOf(rideKey(n)) - k * 5; }; // the riding poses follow behind the five ordinary ones
function riderAt(c, ghost) { if (!Moto.ride) return null; const k = c === S.car ? Math.min(1, Net.me ? Net.me.k : 0) : c.id & 1; return { x: c.x, y: c.y, z: (c.z || 0) + (c.dz || 0) + (c.fly || 0), rot: c.rot, h: c.h, kind: k, seed: c === S.car ? netMySkin() : c.net ? netSkin(c.net) : (c.id * .377) % 1, hs: 1, clip: rideClip(k, c.model), ph: 0, ghost }; }
function queueHelm(c, lod, back) { const q = Moto.ride && Moto.ride[rideKey(c.model)][c === S.car ? Math.min(1, Net.me ? Net.me.k : 0) : c.id & 1]; if (!q) return; const p = at3(c.rot, back ? add3(q.head, BACK) : q.head, [c.x, c.y, (c.z || 0) + (c.dz || 0) + (c.fly || 0)]), t = Cars.tmp; put(t, mul3(c.rot, q.rot), p[0], p[1], p[2], 1, PAINT[back ? 1 : c === S.car ? 0 : [0, 1, 5, 9, 14, 7, 2][c.id % 7]], 0); queue('helm' + (lod > 0 ? 1 : 0), t, 0, 1, KWHEEL); }
function helmQueue(P, cam, shadow) { if (!Moto.ok) return; for (const c of Cars.list.concat(Net.cars)) { if (!isBike(c) || !(c.npc && c.piece) && c !== S.car && !c.net || c === S.car && !S.cam && !shadow) continue; const d = Math.hypot(c.x - cam[0], c.y - cam[1]); if (d < (shadow ? 40 : 120) && c.rot) queueHelm(c, d < 9 ? 0 : 1); } if (Net.on) for (const [c] of rideAll()) if (isBike(c) && !(c === S.car && !S.cam)) { const d = Math.hypot(c.x - cam[0], c.y - cam[1]); if (d < (shadow ? 40 : 120)) queueHelm(c, d < 9 ? 0 : 1, true); } }
// handlebars, tank and gloves as the rider sees them. part 0 opaque, 1 glass
function bikeDraw(c, v, asp, part) {
  if (part === 2) return; const gl = G.gl, vp = M4.mul(M4.persp(Math.min(v.fovy, asp > 1 ? .95 : 1.32), asp, .06, 60), M4.view(v.p, v.r, v.u, v.f)); clearQ(); queueBike(c, 0, true); flushQ();
  if (!part) { const p = R.prog.prop; commonU(p, vp, v.p); gl.uniform1f(p.u.uIn, 0); if (p.u.uOpen) gl.uniform1f(p.u.uOpen, 0); gl.enable(gl.CULL_FACE); drawQueue(p, 0); if (Moto.scr && rideKey(c.model) === 'm1') { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); cockQuad(Moto.scr, vp, c.rot, [c.x, c.y, (c.z || 0) + (c.dz || 0) + (c.fly || 0)], [.80, 1.05, .050][R.preset]); gl.disable(gl.BLEND); } }
  else { const p = R.prog.glass; commonU(p, vp, v.p); gl.uniform1f(p.u.uIn, 0); if (p.u.uOpen) gl.uniform1f(p.u.uOpen, 0); gl.disable(gl.CULL_FACE); drawQueue(p, 1); }
}
function bikeCam(dt, land, fov) {
  const c = S.car, inf = W.carInfo[c.model], e = inf.eye, l = c.hover ? -c.roll : c.lean || 0, wa = c.wa || 0, sh = (S.shake || 0) * Math.sin(S.time * 61), hum = c.model === 'm2' ? Math.sin(S.time * 83) * .0011 * (.4 + S.thr) : 0, m = carRot(c.h, c.pitch * (wa ? .9 : .55), -l * .80), z = (c.z || 0) + (c.dz || 0) + (c.fly || 0), p = at3(m, [e[0], e[1] - clamp((c.ax || 0) * .006, -.05, .07) + wa * .03, e[2] + sh * .03 + hum + Math.abs(l) * .05 + wa * (land ? .34 : .58)], [c.x, c.y, z]); S.cy = c.h;
  const yaw = c.h + S.lookY + l * .16, pit = (land ? -.135 : -.20) + S.lookP + (c.pitch - wa) * .4 + wa * (land ? .06 : -.06), f = [-Math.sin(yaw) * Math.cos(pit), Math.cos(yaw) * Math.cos(pit), Math.sin(pit)], a = -l * .52, r0 = norm3(cross3(f, [0, 0, 1])), u0 = cross3(r0, f), ca = Math.cos(a), sa = Math.sin(a), r = [0, 1, 2].map(i => r0[i] * ca - u0[i] * sa), u = [0, 1, 2].map(i => r0[i] * sa + u0[i] * ca); return { p, f, r, u, fovy: fov, inside: true };
}

// ---------------------------------------------------------------- riding
function bikeGround(c, dt, inf) {
  const f = fwdOf(c.h), a = inf.ws[0][1], b = inf.ws[2][1], zf = groundZ(c.x + f[0] * a, c.y + f[1] * a), zr = groundZ(c.x + f[0] * b, c.y + f[1] * b), k = 1 - Math.exp(-dt * 16); c.z = lerp(c.z || 0, (zf + zr) / 2, k); c.gp = lerp(c.gp || 0, Math.atan2(zf - zr, a - b), k);
  if (c.down) { c.dn = Math.min(1, (c.dn || 0) + dt * 2.3); const q = c.dn * c.dn; c.roll = (c.side || 1) * 1.30 * q; c.dz = .17 * q; c.pitch = c.gp; } else { c.dn = 0; c.pitch = c.gp + (c.pp || 0); c.roll = c.stand ? -.19 : -(c.lean || 0); { const a = c.pp || 0, w = inf.ws[2]; c.dz = Math.abs(a) < .001 ? 0 : a > 0 ? -w[1] * Math.sin(a) + w[2] * (1 - Math.cos(a)) : -Math.sin(a) * .72; } } if (c.fold) c.fold = Math.max(0, c.fold - dt * 2.6); c.rot = carRot(c.h, c.pitch, c.roll); // it turns around the wheel that stays on the ground
}
function stepBike(dt) {
  const c = S.car, k = In.keys, sp = SPEC[c.model], g = 9.81, K = steerK(), kq = Math.sqrt(K), e = q => 1 - Math.exp(-dt * q), L = 1.45, mu = sp.grip * g * (R.wet > .3 ? .78 : 1);
  let gas = clamp(In.gas + (k.KeyW || k.ArrowUp ? 1 : 0), 0, 1); const brk = clamp(In.brake + (k.KeyS || k.ArrowDown ? 1 : 0), 0, 1), knopf = In.hand || !!k.Space, hand = knopf && !sp.wheelie, jet = c.fuel !== undefined, boost = jet ? burn(c, dt) : 0; if (c.burns) gas = 1; else if (knopf && sp.wheelie && !brk) gas = Math.max(gas, .7); let st = clamp(In.steer + In.arrow + (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0), -1, 1); c.stand = false;
  if (!st && c.v > 4 && !hand && !In.pad) { const q = angDiff(Math.round(c.h / (Math.PI / 2)) * Math.PI / 2, c.h), w = Math.abs(q); if (w < .30) st = clamp((q * 2.0 - c.yr * .5) / kq, -.4, .4) * sstep(.30, .20, w); }
  const s = Math.abs(c.v); let ax = 0; if (c.v > -.3 && gas) ax += Math.min(sp.p, mu * .97) * gas * clamp(1.12 - Math.pow(Math.max(0, c.v) / sp.top, 2.2), 0, 1) * (c.v > 16 ? 16 / (16 + (c.v - 16) * .50) : 1); if (gas && c.v <= -.3) ax += 7 * gas; if (boost > .02) ax += rocketPush(c.v, sp) * boost; if (brk) ax -= c.v > .35 ? mu * .94 * brk : 2.2 * brk * clamp(1 + Math.min(0, c.v) / 1.7, 0, 1); if (hand && s > .3) ax -= Math.sign(c.v) * mu * .42; ax -= Math.sign(c.v) * (.10 + s * .010 + (jet ? boost > .2 ? 0 : Math.min(s * s * .00055, s * .34) : s * s * .00062)) * (s > .05 ? 1 : 0); if (jet && brk && s > 60) ax -= brk * s * .45; if (!gas && !brk && s < .7) ax -= c.v * 3; c.v += ax * dt; if (!gas && !brk && Math.abs(c.v) < .05) c.v = 0;
  // lean first, the curve follows from it; at walking pace the front wheel does the work
  const most = Math.atan(mu / g * .96), want = clamp(st * lerp(.30, c.model === 'm3' ? .62 : c.model === 'm2' ? .66 : .86, sstep(2, 13, s)) * Math.pow(K, .45), -most, most), rate = (2.4 + 1.5 * K) / (1 + s * .010); c.lean = (c.lean || 0) + clamp((want - (c.lean || 0)) * 6, -rate, rate) * dt; c.sa = lerp(c.sa || 0, st * .62, e(5 * kq));
  const low = c.v * Math.tan(c.sa) / L, high = g * Math.tan(c.lean) / Math.max(s, 3) * Math.sign(c.v || 1) * (1 + .16 * (K - 1)); c.yr = lerp(low, high, sstep(2.6, 7, s)) * (hand && s > 5 ? 1.35 : 1) * (1 - .5 * Math.min(1, (c.wa || 0) / .7)); c.steer = lerp(c.steer || 0, s < 7 ? c.sa * lerp(1, .25, sstep(2, 7, s)) : clamp(c.yr * L / s - c.lean * .03, -.2, .2), e(9)); if (s < 1) c.lean = lerp(c.lean, .05, e(4));
  c.ax = lerp(c.ax || 0, ax, e(6)); c.ay = c.yr * c.v; c.slip = hand && s > 4 ? .16 : brk > .9 && s > 9 ? .07 : 0; wheelie(c, dt, sp.wheelie && knopf, brk, s); if (S.car !== c) return; const wh = c.wa ? c.wa : c.model === 'm3' || c.model === 'm4' && boost > .1 ? 0 : clamp((ax - (sp.wheelie ? 8.2 : 6.6)) * .075, 0, .36) * sstep(3, 9, s) * (1 - sstep(24, 36, s)); c.pp = lerp(c.pp || 0, wh - brk * sstep(3, 12, s) * .045, c.wa ? 1 : e(wh > (c.pp || 0) ? 2.2 : 5)); // front wheel lifts under full power
  const was = velOf(c); let im = 0; c.vl = 0; for (let i = 0, n = Math.max(1, Math.min(260, Math.ceil(farOut(c.x, c.y) ? 1 : s * dt / .5))), d = dt / n; i < n; i++) { c.h += c.yr * d; const f = fwdOf(c.h); c.x += f[0] * c.v * d; c.y += f[1] * c.v * d; im = Math.max(im, carWalls(c)); if (im) c.vl = 0; } c.spin -= c.v / W.carInfo[c.model].r * dt;
  for (const o of nearCars(c.x, c.y, 13)) { const q = carCar(c, o); if (q > 2 && !o.net) lawHit(o, q); if (q && o.parked && !LooseL.includes(o)) LooseL.push(o); im = Math.max(im, q); }
  if (jet) { skimStep(c); weltWrap(c); tempoStep(c, c.z || 0); if (S.mode !== 'drive') { c.wa = c.ww = c.lean = c.pp = 0; c.dz = 0; return; } }
  bikeGround(c, dt, W.carInfo[c.model]); peopleClear(c); confine(c, S.x, S.y, -522); c.state = (brk > .05 && c.v > .3 ? 1 : 0) | 2; S.thr = gas; S.brk = brk; S.x = c.x; S.y = c.y; S.z = c.z; Stats.odo += s * dt; look(dt, s > 2);
  if (im > 1.2 && S.time > (S.hitT || 0)) { sndCrash(im); S.shake = Math.min(.5, im * .04); S.hitT = S.time + .35; jobBump(im * 1.3); } if (im > (dmgOn() ? 6.5 : 14) * (sp.tough || 1)) bikeFall(c, im, was);
}

// the front wheel comes up while the button is held. Held too long, the bike tips over backwards; let go for a moment and it settles
const Wheel = { t: 0, d: 0, h: 0, best: 0, zu: false };
function wheelie(c, dt, want, brk, s) {
  let a = c.wa || 0, w = c.ww || 0; const T = Wheel, roh = want; if (!a) { if (!want) T.zu = false; if (!want || T.zu || s < 2.2 || c.down) return; w = 1.1; T.t = T.d = T.h = 0; T.best = Save.get('wheelie.' + c.model, 0); sndHit(300, .12, .25); buzz(18); }
  if (s < 1.4 || brk > .1) want = false; T.h = want ? T.h + dt : Math.max(0, T.h - dt * 2.5);
  const ziel = .78 + Math.max(0, T.h - 1.1) * .17; w += (want ? (ziel - a) * 26 - w * 7.5 : -Math.max(2.6, 8.5 * Math.cos(a + .35)) - brk * 14 - w * 1.4) * dt; a += w * dt;
  if (a <= 0) {
    c.wa = c.ww = 0; c.pp = 0; T.zu = roh; if (T.t > .4) { sndHit(480, .10, .4); buzz(26); S.shake = Math.max(S.shake || 0, .08); } if (T.t < 1) return;
    const n = Math.min(400, Math.round(T.d * .4 / 5) * 5), neu = T.d > T.best && T.d > 15, wie = T.t.toFixed(1).replace('.', ',') + ' Sekunden, ' + kronen(T.d) + ' Meter' + (n ? ', ' + n + ' Münzen' : ''); S.credits += n; Save.set('credits', S.credits); if (neu) Save.set('wheelie.' + c.model, Math.round(T.d)); hud(); sndGood();
    if (neu && T.best) bigMsg('Neuer Rekord', 'Wheelie: ' + wie, 3.2); else toast('Wheelie! ' + wie, 3); return;
  }
  c.wa = a; c.ww = w; if (a > .25) { T.t += dt; T.d += s * dt; } if (a > 1.36) { const v = velOf(c); bikeFall(c, 4, v); toast('Zu weit hochgezogen! Lass den Knopf kurz los, bevor es kippt.', 4.5); }
}
function wheelUi() { const c = S.car, on = !!(c && c.wa > .12 && S.mode === 'drive'); show('whl', on); if (!on) return; $('whlI').style.left = (clamp(c.wa / 1.36, 0, 1) * 100).toFixed(1) + '%'; $('whl').classList.toggle('hot', c.wa > 1.08); text('whlT', Wheel.t.toFixed(1).replace('.', ',') + ' s, ' + kronen(Wheel.d) + ' m'); }
// fire from the rocket pods, blue light under the wings and wheels in the air
function bikeGlow(add, cam) {
  for (const c of [S.car, ...Net.cars]) { if (!c || c.model !== 'm4' || !c.rot || !Moto.B.m4 || Math.hypot(c.x - cam[0], c.y - cam[1]) > 160) continue; const m = c.rot, o = [c.x, c.y, (c.z || 0) + (c.dz || 0) + (c.fly || 0)], b = c.boost || 0, k = [5, 7, .9][R.preset], fl = .85 + .15 * Math.sin(S.time * 83), at = (x, y, z, r, C) => { const p = at3(m, [x, y, z], o); add(p[0], p[1], p[2], r, C); };
    const kraft = Math.max(b, c.hover ? .22 : 0); if (kraft > .03) for (const [x, y, z] of Moto.B.m4.jets) for (let i = 0; i < 20; i++) { const t = i / 19, h = Math.exp(-t * 3), L = (.35 + kraft * 2.4) * fl, r = x ? 1 : .62; at(x + Math.sin(S.time * 80 + i) * .02 * t, y - t * L, z, (.17 + t * .34) * r * (.85 + .15 * fl), [k * kraft * (.24 + .9 * h) * (1 - t * .85), k * kraft * (.09 + .72 * h * h) * (1 - t * .85), k * kraft * (.02 + .75 * h * h * h) * (1 - t)]); }
    const f = c.fold || 0; if (f > .05) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) at(s * .46, -.90, .83 - i * .09, .10 + i * .035, [k * .05 * f, k * .22 * f * (1 - i * .15), k * .42 * f * (1 - i * .16)]); for (const y of [.71, -.71]) for (let i = 0; i < 8; i++) { const q = i / 8 * 6.283 + S.time * 6; at(0, y + Math.cos(q) * .27, .31 + Math.sin(q) * .27, .09, [k * .03 * f, k * .16 * f, k * .30 * f]); } } }
}

// ---------------------------------------------------------------- falling off
function bikeFall(c, im, v) {
  const sp = Math.hypot(v[0], v[1]) || 1; Moto.F = { t: 0, x: c.x, y: c.y, z: (c.z || 0) + 1.15, u: v[0] * .42, v: v[1] * .42, w: 2.0 + Math.min(4, im * .13), yaw: c.h + S.lookY, pit: -.1, rol: 0, sp: CALM ? 0 : (Math.random() < .5 ? -1 : 1) * (2.2 + im * .09), land: 0, up: 0 }; c.mine = false; c.left = true; c.state = 0; c.down = true; c.side = Math.random() < .5 ? -1 : 1; c.lean = 0; c.pp = 0; c.wa = c.ww = 0; c.boost = 0; c.v *= .5; Moto.down.add(c);
  S.car = null; S.mode = 'fall'; S.lookY = S.lookP = 0; S.vx = S.vy = 0; S.shake = .3; In.gas = In.brake = 0; sndBang(im); sparks(c.x, c.y, .4, -v[0] / sp, -v[1] / sp, im); hud(); Job.route = null; R.cubeInit = false;
}
function stepFall(dt) {
  const F = Moto.F; if (!F) { S.mode = 'walk'; return; } F.t += dt; const p = { x: F.x + F.u * dt, y: F.y + F.v * dt }, n = collide(p, .35, Math.max(.4, F.z - .2)); if (n) { const q = F.u * n[0] + F.v * n[1]; if (q < 0) { F.u -= 1.2 * q * n[0]; F.v -= 1.2 * q * n[1]; } } confine(p, F.x, F.y, -526); F.x = p.x; F.y = p.y; const g = groundZ(F.x, F.y) + .30;
  if (F.up) { F.up = Math.min(1, F.up + dt / 1.15); const k = F.up * F.up * (3 - 2 * F.up); F.z = lerp(g, g - .30 + eyeH, k); F.rol = F.r0 * (1 - k); F.pit = lerp(F.p0, 0, k); if (F.up >= 1) { S.mode = 'walk'; S.yaw = F.yaw; S.pitch = 0; S.z = groundZ(F.x, F.y); S.vz = 0; S.air = false; Moto.F = null; hud(); toast('Gestürzt. Der Helm hat gehalten, das Motorrad liegt neben dir.'); } }
  else {
    F.w -= 11 * dt; F.z += F.w * dt; F.rol += F.sp * dt * (F.land ? .35 : 1); F.pit += (F.land ? -.2 : -1.0) * dt; if (F.z < g) { F.z = g; if (F.w < -1.5) { sndHit(500, .22, .5); S.shake = Math.min(.4, -F.w * .06); } F.w = F.w < -2 ? -F.w * .28 : 0; F.land = 1; F.sp *= .5; } if (F.land) { const q = Math.hypot(F.u, F.v), k = Math.max(0, 1 - 9 * dt / Math.max(q, .01)); F.u *= k; F.v *= k; if (q > 3 && Math.random() < dt * 8) sndHit(900, .10, .10); } F.pit = clamp(F.pit, -1.1, .9); if (F.t > 1.1 && F.land && Math.hypot(F.u, F.v) < .5 || F.t > 3.5) { F.up = .001; F.r0 = angDiff(F.rol, 0); F.p0 = F.pit; }
  }
  S.x = F.x; S.y = F.y; S.z = F.z - eyeH; In.dx = In.dy = 0;
}
function fallCam(land) { const F = Moto.F, sh = (S.shake || 0) * Math.sin(S.time * 61) * .05, f = [-Math.sin(F.yaw) * Math.cos(F.pit), Math.cos(F.yaw) * Math.cos(F.pit), Math.sin(F.pit)], r0 = norm3(cross3(f, [0, 0, 1])), u0 = cross3(r0, f), c = Math.cos(F.rol), s = Math.sin(F.rol); return { p: [F.x, F.y, F.z + sh], f, r: [0, 1, 2].map(i => r0[i] * c + u0[i] * s), u: [0, 1, 2].map(i => u0[i] * c - r0[i] * s), fovy: land ? .98 : 1.28 }; }
// a bike that was hit falls over; its rider jumps clear
function bikeHit(c, im) {
  if (c === S.car || c.down || im < 2.4) return; c.down = true; c.stand = false; c.dn = 0; c.side = Math.random() < .5 ? -1 : 1; if (c.npc) { const s = c.side * -1.6; Men.list.push({ kind: c.id & 1, seed: (c.id * .377) % 1, hs: 1, sp: 1.4, x: c.x + Math.cos(c.h) * s, y: c.y + Math.sin(c.h) * s, i: 4, j: 4, e: 0, dir: 1, off: 2, ring: blockRing(4, 4, 2), mode: 'walk', h: c.h, ph: 0, stop: 2.5, tx: c.x + 20, ty: c.y + 20, corner: 0 }); c.npc = false; c.piece = null; c.left = true; } if (!c.parked) Moto.down.add(c);
}
function bikesDown(dt) { for (const c of Moto.down) { if (!c.down || !Cars.list.includes(c)) { Moto.down.delete(c); continue; } const v = velOf(c), s = Math.hypot(v[0], v[1]); if (s > .1) { const k = Math.max(0, 1 - 6 * dt / s); setVel(c, v[0] * k, v[1] * k); c.yr = (c.yr || 0) * Math.exp(-2 * dt); c.h += c.yr * dt; const w = velOf(c); c.x += w[0] * dt; c.y += w[1] * dt; carWalls(c); if (s > 4 && Math.random() < dt * 20) sparks(c.x, c.y, c.z + .1, 0, 0, s * .25, v); } else { c.v = c.vl = 0; } bikeGround(c, dt, W.carInfo[c.model]); if (s <= .1 && c.dn >= 1) { Moto.down.delete(c); R.shKey = ''; } } }
