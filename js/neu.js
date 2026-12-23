// The second car park: ten more cars, among them open ones with their own cockpit and a monster truck that rolls over parked cars.
'use strict';
const NEU = ['lim', 'off', 'hyp', 'min', 'mon', 'for', 'bug', 'feu', 'amb', 'trk'];
// raw: no cabin around the driver, the car itself is seen; pf, cd: how pull fades with speed, air drag; crush: climbs over parked cars; horn: pitches
Object.assign(SPEC, {
  lim: { p: 8.4, top: 55, grip: .92, m: 3, name: 'Regent 900', horn: [349, 440] }, off: { p: 9.4, top: 50, grip: .98, m: 2.4, name: 'Förster 4x4' }, hyp: { p: 19, top: 104, grip: 1.42, m: 1.3, pf: .30, cd: .0003, name: 'Komet 8' }, min: { p: 6.6, top: 41, grip: .97, m: .75, hi: .8, name: 'Knirps', horn: [622, 740] },
  mon: { p: 10.5, top: 38, grip: .96, m: 6, v8: 1, crush: true, tough: 3, name: 'Brocken', horn: [233, 294] }, for: { p: 23, top: 100, grip: 1.85, m: .8, pf: .28, cd: .00032, raw: true, hi: 1, name: 'Formel 34' }, bug: { p: 10.5, top: 42, grip: .98, m: .75, raw: true, hi: .85, name: 'Düne', horn: [523, 659] },
  feu: { p: 5.6, top: 38, grip: .84, m: 11, name: 'Löschzug 12', horn: [208, 262] }, amb: { p: 8, top: 47, grip: .9, m: 3.1, name: 'Rettungswagen' }, trk: { p: 6, top: 40, grip: .84, m: 10, v8: .9, name: 'Titan', horn: [147, 185, 220] }
});
Object.assign(STAND, { lim: 'sed', off: 'suv2', hyp: 'sport', min: 'hat', mon: 'suv2', for: 'sport', bug: 'hat', feu: 'bus', amb: 'van', trk: 'bus' });
Object.assign(TONES, { lim: [1, 1, 0, 2], off: [6, 8, 3, 4, 0], hyp: [13, 9, 14, 5, 0, 15], min: [7, 5, 14, 12, 13, 0, 9], mon: [4, 5, 15, 9], for: [5, 4, 14, 13], bug: [14, 9, 13, 5, 12], feu: [5], amb: [0], trk: [5, 4, 1, 6, 0, 15] });
MIX.push(MIX[1].concat(['min', 'min', 'min', 'off', 'off', 'off', 'lim', 'amb', 'trk', 'trk', 'hyp', 'feu', 'bug']));
const Fleet2 = { ok: false, job: null };
const blue = m => m === 'pol' || m === 'amb' || m === 'feu', rawCar = c => !!(c && c.model && !c.glide && SPEC[c.model].raw && W.carInfo[c.model].sw); // cars with blue lights
const carReady = m => NEU.includes(m) ? Fleet2.ok : SPEC[m].bike ? Moto.ok : !(m in STAND) || Fleet.ok; // the car itself is here, not its stand-in
function fleet2Load() {
  if (Fleet2.job) return Fleet2.job; return Fleet2.job = (async () => {
    try {
      await fleetLoad(); const [h, b] = await loadPack('a/fleet2.json'); await rest(40); if (R.lost) return; buildMeshes(h, b); Object.assign(W.carInfo, h.cars); for (const k in CIRC) delete CIRC[k]; farLevel(); Fleet2.ok = true; const r = Traffic.rnd, away = (c, d) => Math.hypot(c.x - S.x, c.y - S.y) > d;
      for (const c of Cars.list) if (c.npc && c.piece && !c.taxi && c.model !== 'bus' && !SPEC[c.model].bike && away(c, 60) && r() < .5) { c.model = pickModel(r()); c.col = tone(c.model, r()); c.siren = blue(c.model) && r() < .4; }
      const two = ['min', 'off', 'min', 'bug', 'off', 'hyp', 'min']; for (const l of W.parkCell) for (const c of l) { if (!away(c, 40) || r() > .24 || c.col === 12 && c.model === 'sport') continue; const m = two[Math.floor(r() * two.length)], n = nearCars(c.x, c.y, 9).reduce((a, o) => o === c ? a : Math.min(a, Math.hypot(o.x - c.x, o.y - c.y) - (W.carInfo[o.model].hl - W.carInfo[o.model].back) / 2), 9); if ((W.carInfo[m].hl - W.carInfo[m].back) / 2 + .45 > n) continue; c.model = m; c.col = tone(m, r()); }
      R.shKey = ''; if (Show.on) Show.set(Show.i);
    } catch (e) { console.warn('fleet2', e); Fleet2.job = null; }
  })();
}

// ---------------------------------------------------------------- open cars: the driver sees the real car around him
function wheelQueue(c, m, z, own) { // the steering wheel turns with the front wheels
  const i = W.carInfo[c.model]; if (!i.sw) return; const o = at3(m, i.sw, [c.x, c.y, z]), a = (c.steer || 0) * 2.4, ca = Math.cos(a), sa = Math.sin(a); put(Cars.tmp, mul3(m, [ca, 0, sa, 0, 1, 0, -sa, 0, ca]), o[0], o[1], o[2], 1, WHITE, 0); queue(c.model + 'w', Cars.tmp, 0, 1, own ? KIN : KWHEEL);
}
function rawDraw(c, v, asp, part) {
  if (part === 2) return; const gl = G.gl, vp = M4.mul(M4.persp(v.fovy, asp, .06, 60), M4.view(v.p, v.r, v.u, v.f)); clearQ(); queueCar(c, 0); flushQ();
  if (!part) { const p = R.prog.prop; commonU(p, vp, v.p); gl.uniform1f(p.u.uIn, 0); if (p.u.uOpen) gl.uniform1f(p.u.uOpen, 0); gl.enable(gl.CULL_FACE); drawQueue(p, 0); }
  else { const p = R.prog.glass; commonU(p, vp, v.p); gl.uniform1f(p.u.uIn, 0); if (p.u.uOpen) gl.uniform1f(p.u.uOpen, 0); gl.disable(gl.CULL_FACE); drawQueue(p, 1); }
}

// ---------------------------------------------------------------- the monster truck
const FLATMAX = .56, soft = o => o.model && !o.npc && !o.net && !o.chase && !isBike(o) && !SPEC[o.model].crush && !o.sale && !['bus', 'trk', 'feu'].includes(o.model);
function underWheel(o, x, y, pad) { const i = W.carInfo[o.model], f = fwdOf(o.h), rx = x - o.x, ry = y - o.y, a = rx * f[0] + ry * f[1], b = Math.abs(rx * f[1] - ry * f[0]); return a > i.hl + pad || a < i.back - pad || b > i.hw + pad ? null : [a, b, i]; }
function crushZ(c, x, y) { // height of the car that lies under a wheel
  let z = 0; for (const o of c.under || []) { const q = underWheel(o, x, y, .35); if (!q) continue; const [a, b, i] = q, u = (a - i.back) / (i.hl - i.back), e = Math.min(1, (i.hl + .35 - a) / .9, (a - i.back + .35) / .9, (i.hw + .35 - b) / .5); z = Math.max(z, i.h * (u > .16 && u < .68 ? 1 : .60) * (1 - (o.flat || 0)) * e); } return z;
}
function crushStep(c, L, dt) { // L: soft cars nearby. Wheels press them flat, glass bursts, the alarm goes off
  c.under = L; if (!L.length) return; const i = W.carInfo[c.model], a = Math.cos(c.h), b = Math.sin(c.h);
  for (const o of L) for (const w of i.ws) { const x = c.x + a * w[0] - b * w[1], y = c.y + b * w[0] + a * w[1]; if (!underWheel(o, x, y, .1)) continue; const was = o.flat || 0; if (was < .02) { const [lx, ly] = [x - o.x, y - o.y], n = Math.hypot(lx, ly) || 1; hurt(o, x, y, -lx / n, -ly / n, 9.5, 2); sndCrash(6); sndGlass(.8); c.v *= .86; if (!o.parked) o.loose = 0; } o.flat = Math.min(FLATMAX, was + dt * (.7 + Math.abs(c.v) * .16)); if (o.flat !== was) { R.shKey = ''; S.shake = Math.max(S.shake || 0, .10); if (Math.random() < dt * 9) sndHit(240, .16, .3); } c.v *= Math.exp(-dt * .35); }
}
