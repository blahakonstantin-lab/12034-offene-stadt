// Life on the water: a jetty with two motorboats to drive, jet skis, yachts, sailing boats, buoys, wake and spray.
'use strict';
const SEA = -2.70, PIER = { x: 86, y0: -495.6, y1: -555.6, z: -1.38 }, KSEA = { kind: 0, alpha: .5 };
const Sea = { ws: 1, walls: [[PIER.x - 1.75, PIER.y1, PIER.x + 1.75, -495], Object.assign([-1152, -1484, 1152, -875], { soft: true }), [-432.4, -574.4, -261.6, -495]], low: [[-7.6, -880, 7.6, -462], [227.4, -602, 242.6, -462]], state: 0, list: [], boats: [], drift: [], trail: [], wt: 0, u: new Float32Array(48), n: 0 };
// what every hull has when nothing else is said. off/r/bow: circles for contacts, half: length for getting in, cap: length as an obstacle, w: half beam, stern/jet/side/sp: where wake and spray start,
// sw: how much the swell moves it, slow: how lazily it answers, camz/camt: height of the outside view and of the point it looks at, ws: width of the wake
const HULL0 = { acc: 6.4, drag: .0054, turn: .86, spin: .10, bank: .021, most: .34, r: 1.15, bow: .85, stern: 3.9, jet: 4.7, side: 1.5, hop: 1, hf: 1, trim: 1, lift: 1, cam: 11, camz: 3.7, camt: 1.3, w: 1.15, vmax: 34, rev: 5, back: 4.5, coast: .20, slow: 1, sw: 1, sp: [-.6, 1.6], pf: 1, ws: 1, snd: .85, wheel: 'mbw', helm: [-.45, .36, .885], tilt: -.42, rad: 5, hgt: 3, show: 9.4, sz: 1.0, loa: 8 };
const HULLS = {
  mb: { ...HULL0, name: 'Marlin 26', what: 'Motorboot', top: 30.5, eye: [-.45, -.52, 1.46], off: [-3.1, 0, 2.7], half: [-3.6, 2.6], len: 3.6 },
  ski: { ...HULL0, name: 'Welle 300', what: 'Jetski', top: 33, eye: [0, -.58, 1.60], acc: 10.5, drag: .0082, turn: 1.55, bank: .050, most: .62, off: [-1.0, 0, 1.05], r: .60, bow: .48, half: [-1.3, 1.3], stern: 1.7, jet: 2.0, side: .72, hop: 1.35, cam: 6.6, camz: 2.9, len: 1.6, w: .56, show: 5, sz: .7, loa: 3.3, rad: 2.5 }
}, hullKey = c => c.hull || c.sea || (c.ski ? 'ski' : 'mb'), hullOf = c => HULLS[hullKey(c)];
const onPier = (x, y) => Math.abs(x - PIER.x) < 1.42 && y < -496 && y > PIER.y1 + .3;

async function seaLoad() {
  if (Sea.state) return; Sea.state = 1;
  try {
    const [h, b] = await loadPack('a/sea.json'); await rest(30); if (R.lost) return; buildMeshes(h, b); if (!R.prog.puff) { const p = program('puff', VS_PUFF, FS_PUFF); await readyLater(p); R.prog.puff = p; }
    const add = (m, x, y, z, h, lod, rad, hgt, o) => Sea.list.push({ m, x, y, z, h, lod, rad, hgt, c: WHITE, ...o });
    for (let k = 0; k < 10; k++) add(k < 7 ? 'steg' : 'stego', PIER.x, PIER.y0 - 3 - k * 6, PIER.z, k % 2 ? Math.PI : 0, 60, 4, 1);
    Sea.lamps = [[1.3, -513], [-1.3, -531], [1.3, -555], [-1.3, -555]].map(q => [PIER.x + q[0], q[1]]); for (const q of Sea.lamps) add('jlamp', q[0], q[1], PIER.z, 0, null, 1, 3); for (let x = -420; x <= 420; x += 84) if (Math.abs(x) > 20 && !(x > -440 && x < -240)) add('buoy', x, -598 - (x % 5) * 2, SEA, 0, null, 1, 2.2, { bob: x });
    add('yacht', -150, -700, SEA, 1.1, 170, 15, 10, { bob: 3, slow: true, solid: 11, w: 7 }); add('yacht', 405, -622, SEA, -.5, 170, 15, 10, { bob: 9, slow: true, solid: 11, w: 7 }); add('mb', 396, -606, SEA, -.42, 26, 5, 2, { bob: 5, c: PAINT[14], solid: 3 });
    for (const [cx, cy, r, s, a] of [[-270, -800, 62, .034, 0], [-110, -792, 52, -.034, 2], [846, -706, 88, .030, 4], [-556, -648, 58, -.036, 1]]) { const q = { m: 'sail', lod: 110, rad: 9, hgt: 15, c: WHITE, bob: a * 7, cx, cy, r, s, a, x: cx, y: cy, z: SEA, h: 0, solid: 5 }; Sea.drift.push(q); Sea.list.push(q); }
    for (const [x, y, col] of [[PIER.x + 3.25, -546.5, 12], [PIER.x - 3.25, -545, 13]]) { const c = { boat: true, glide: true, name: HULLS.mb.name, x, y, z: SEA, h: Math.PI, home: [x, y, Math.PI], col, fly: 0, v: 0, vl: 0, yr: 0, steer: 0, pitch: 0, roll: 0, run: 0, state: 0, spin: 0 }; c.rot = carRot(c.h, 0, 0); Sea.boats.push(c); }
    Grounds.push((x, y) => onPier(x, y) ? PIER.z : undefined); Lands.push(onPier); Areas.push({ x0: PIER.x - 6, x1: PIER.x + 6, y0: PIER.y1 - 4, y1: -497, name: 'Bootssteg' }); Sea.state = 2; peopleInit(S.x, S.y, R.q.men); R.shKey = ''; if (Hub.on && Hub.tab === 'map') bigDraw();
  } catch (e) { console.warn('sea', e); Sea.state = 3; }
}

// ---------------------------------------------------------------- getting in and out
const boatD = c => { const f = fwdOf(c.h), rx = S.x - c.x, ry = S.y - c.y, b = hullOf(c).half, a = clamp(rx * f[0] + ry * f[1], b[0], b[1]); return Math.hypot(rx - f[0] * a, ry - f[1] * a); };
Acts.unshift(() => {
  if (Sea.state !== 2 || S.mode !== 'walk' || R.space) return null; let b = null, bd = 4.4; for (const c of Sea.boats) { const d = boatD(c) - hullOf(c).w + 1.15 + (c.ski ? .8 : 0); if (d < bd && Math.abs(c.v) < 1 && !c.cruise) { bd = d; b = c; } } return !b ? null : b.hull ? yachtAct(b) : { icon: b.ski ? 'ski' : 'boat', t: b.ski ? 'Aufsteigen' : 'Einsteigen', n: hullOf(b).what, f: () => boatIn(b) };
});
function boatIn(c) { fade(() => boatSit(c)); }
function boatSit(c) { S.car = c; S.mode = 'drive'; S.cam = 0; S.lookY = S.lookP = 0; S.x = c.x; S.y = c.y; S.cy = c.h; c.run = 0; sndDoor(); hud(); R.cubeInit = false; Job.route = null; const k = 'hint2.boat'; if (!Save.get(k, 0)) { Save.set(k, 1); toast(TOUCH ? 'Gas geben und mit den Pfeilen lenken' : 'W Gas, S rückwärts, A und D lenken', 5); } const H = hullOf(c); if (H.tip && !Save.get('hint3.' + H.key, 0)) { Save.set('hint3.' + H.key, 1); setTimeout(() => { if (S.car === c) toast(H.tip, 6); }, 900); } }
// from the garage straight onto the water
function seaGo(k, col, then) {
  if (Sea.state !== 2 || k === 'ski' && !Sea.ski || !Sea.boats.some(q => hullKey(q) === k)) { brauch(bootTeil(k)); toast('Die Boote werden noch geladen, einen Moment'); return; } const c0 = S.car; if (R.space || S.mode === 'space') spaceLeave(); else if (c0 && (Math.abs(c0.v) > 6 || aloft(c0))) { hubClose(); toast(aloft(c0) ? 'Erst landen' : 'Erst anhalten'); return; } hubClose();
  fade(() => { const o = S.car, L = Sea.boats.filter(q => hullKey(q) === k && !q.npc); if (o && !o.boat) { o.v = o.vl = 0; o.mine = false; o.left = true; o.state = 0; if (o.glide || o.plane) parkFlyer(o); settle(o); } S.car = null; S.mode = 'walk'; const c = L.find(q => q !== o) || L[0]; boatRest(c); c.col = col; goTo(c.x, c.y, c.h); boatSit(c); toast(k === 'ski' ? 'Gib Gas und halt dich fest' : k === 'segel' ? 'Segel gesetzt. Mit Wind von hinten bist du am schnellsten.' : 'Leinen los'); if (then) then(c); }, 300);
}
// the nearest place on the jetty, the beach or the airport island where one can step off
function boatShore(c) {
  const B = hullOf(c), F = fwdOf(c.h), L = B.half, n = Math.max(1, Math.ceil((L[1] - L[0]) / 7)); let b = null, bd = 15; for (let r = .35; r < bd; r += .5) for (let i = 0; i <= n; i++) for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, o = lerp(L[0], L[1], i / n), x = c.x + F[0] * o + Math.cos(a) * (B.w + r), y = c.y + F[1] * o + Math.sin(a) * (B.w + r); if (r < bd && (shoreAt(x, y) || B.amphi && isLand(x, y) && y > -505 && !collide({ x, y }, .3, .4))) { b = [x, y]; bd = r; } } return b;
}
const shoreAt = (x, y) => (onPier(x, y) || Math.abs(x) < 505 && y > -523.5 && y < -505 || Lands.some(f => f(x, y))) && groundZ(x, y) > SEA - .25 && groundZ(x, y) < 1 && !collide({ x, y }, .3, .4);
function boatOut() {
  const c = S.car; if (Math.abs(c.v) > 3) { toast('Erst anhalten, dann aussteigen'); return; } const p = boatShore(c); if (!p && DECKS[c.hull]) { fade(() => deckOn(c, true)); return; } if (!p) { toast('Zum Aussteigen fahr an den Steg, an den Strand oder an eine Insel', 4.5); return; }
  fade(() => { c.v = c.vl = c.yr = 0; S.car = null; S.mode = 'walk'; S.x = p[0]; S.y = p[1]; S.z = groundZ(p[0], p[1]); S.vx = S.vy = S.vz = 0; S.yaw = Math.atan2(-(p[0] - c.x), p[1] - c.y); S.pitch = 0; sndDoor(); hud(); R.cubeInit = false; Job.route = null; });
}
function boatRest(c) { Object.assign(c, { x: c.home[0], y: c.home[1], h: c.home[2], v: 0, vl: 0, yr: 0, steer: 0, cruise: null, sail: false }); c.rot = carRot(c.h, 0, 0); }

// ---------------------------------------------------------------- movement
// height of the sea at a point: the same five waves as in the shader (S_WAVE)
const WV = [[.21, .13, 1.25, .055], [-.10, .31, .92, .045], [.047, .086, .78, .085], [.43, -.30, 1.95, .026], [-.52, .61, 2.45, .016]], waveA = (x, y) => { const d = shoreD(x, y); return (.55 + 1.05 * sstep(30, 190, d) + .5 * sstep(400, 1500, d)) * (FX.waveK || .55); };
// rough distance to the next shore in metres (from the depth of the water), the same rule as in the shader
function shoreD(x, y) { if (Math.abs(x) < 560 && y < 0 && y > -1700) return -520.4 - y; if (Insel.on && x > -5122 && x < 3070 && y > -2050 && y < 6142) return (clamp((SEA + 4 - terH(x, y)) / 16, 0, 1) - .25) * 240 + Math.max(0, Math.hypot((x + 1024) / 4300, (y - 2500) / 3600) - 1) * 4000; return isleD(x, y); }
function swell(x, y) { const t = (R.time || 0) % 7200; let h = 0; for (const q of WV) h += q[3] * Math.sin(t * q[2] + x * q[0] + y * q[1]); return h * waveA(x, y); }
// how the water below a hull tips it: [bow up, right side down], long hulls lie calmer
function tip(c, B) { const f = fwdOf(c.h), L = Math.min(B.len, 26) * .62, w = Math.max(B.w, .7) * .9, h = (a, b) => swell(c.x + f[0] * a + f[1] * b, c.y + f[1] * a - f[0] * b); return [Math.atan2(h(L, 0) - h(-L, 0), 2 * L), -Math.atan2(h(0, w) - h(0, -w), 2 * w)]; }
function rectPush(p, r, q) { const nx = clamp(p.x, q[0], q[2]), ny = clamp(p.y, q[1], q[3]), dx = p.x - nx, dy = p.y - ny, d = Math.hypot(dx, dy); if (d > r) return null; if (d > 1e-4) return [dx / d, dy / d, r - d]; const a = [p.x - q[0], q[2] - p.x, p.y - q[1], q[3] - p.y], k = a.indexOf(Math.min(...a)); return [[-1, 0], [1, 0], [0, -1], [0, 1]][k].concat(a[k] + r); }
function boatHit(c) { // jetty, shore, island, bridge posts and other boats
  let im = 0; const f = fwdOf(c.h), v = [f[0] * c.v - Math.cos(c.h) * c.vl, f[1] * c.v - Math.sin(c.h) * c.vl], B = hullOf(c), R4 = B.tall ? Sea.walls.concat(Sea.low) : Sea.walls, last = B.off[B.off.length - 1];
  for (const o of B.off) {
    const p = { x: c.x + f[0] * o, y: c.y + f[1] * o }, r = o === last ? B.bow : B.r, push = (nx, ny, d) => { c.x += nx * d; c.y += ny * d; p.x += nx * d; p.y += ny * d; const q = v[0] * nx + v[1] * ny; if (q < 0) { im = Math.max(im, -q); const s = Math.max(0, 1 + q / (Math.hypot(v[0], v[1]) + .5) * .9); c.v *= s; c.vl *= .4; v[0] -= q * nx * 1.2; v[1] -= q * ny * 1.2; c.h += clamp((nx * -f[1] + ny * f[0]) * -.02 * Math.sign(o || 1), -.02, .02); } };
    if (farOut(p.x, p.y)) { coastPush(p, r, push); continue; } if (p.y > -524.6 - r && Math.abs(p.x) < 620 && p.y < 0) push(0, -1, p.y + 524.6 + r); else if (Insel.on && inBox(p.x, p.y)) shorePush(p, r, push); for (const q of R4) { const h = rectPush(p, r, q); if (h) push(...h); }
    { const dx = p.x - SITE.x, dy = p.y - SITE.y, d = Math.hypot(dx, dy), m = SITE.r + 8.6 + r; if (d < m) push(dx / (d || 1), dy / (d || 1), m - d); if (Math.abs(dx) < 9) for (let k = 2; k < 4; k++) { const ey = p.y + 459.9 + k * 35, e = Math.hypot(dx, ey); if (e < r + 1.7) push(dx / (e || 1), ey / (e || 1), r + 1.7 - e); } }
    if (Math.abs(p.x) < 9) for (let k = 1; k < 12; k++) { const dy = p.y + 459.9 + k * 35, d = Math.hypot(p.x, dy); if (d < r + 1.7) push(p.x / (d || 1), dy / (d || 1), r + 1.7 - d); }
    for (const q of Sea.list) if (q.solid && Math.abs(q.x - p.x) < 26 && Math.abs(q.y - p.y) < 26) { const g = fwdOf(q.h), a = clamp((p.x - q.x) * g[0] + (p.y - q.y) * g[1], -q.solid, q.solid * .8), dx = p.x - q.x - g[0] * a, dy = p.y - q.y - g[1] * a, d = Math.hypot(dx, dy), n = r + (q.wide || (q.solid > 9 ? 2.7 : 1.3)); if (d < n) push(dx / (d || 1), dy / (d || 1), n - d); }
    for (const q of Sea.boats.concat(Net.boats)) if (q !== c) { const b = hullOf(q), g = fwdOf(q.h), u = b.cap || [b.half[0] + .3, b.half[1] + .2], a = clamp((p.x - q.x) * g[0] + (p.y - q.y) * g[1], u[0], u[1]), dx = p.x - q.x - g[0] * a, dy = p.y - q.y - g[1] * a, d = Math.hypot(dx, dy), w = r + b.w; if (d < w) push(dx / (d || 1), dy / (d || 1), w - d); }
  }
  return im;
}
function stepBoat(dt) {
  const c = S.car, B = hullOf(c), k = In.keys, e = q => 1 - Math.exp(-dt * q), gas = clamp(In.gas + (k.KeyW || k.ArrowUp ? 1 : 0), 0, 1), brk = clamp(In.brake + (k.KeyS || k.ArrowDown ? 1 : 0), 0, 1), st = clamp(In.steer + In.arrow + (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0), -1, 1), s = Math.abs(c.v);
  const Q = B.slow, wind = c.hull === 'segel' ? sailStep(c, dt) : 1; c.thr = lerp(c.thr || 0, gas - brk * (c.v > 1 ? 1 : .55), e(3 * Q)); c.v += (c.thr * (c.thr > 0 ? B.turbo ? jetPush(s) : B.acc * wind : B.turbo ? c.v > 1 ? 24 + s * .4 : 6 : B.rev) - c.v * s * B.drag - c.v * (gas ? .045 : B.coast)) * dt; c.v = clamp(c.v, -B.back, B.vmax); if (!gas && !brk && s < .08) c.v = 0;
  c.steer = lerp(c.steer, st, e(4.5)); c.yr = lerp(c.yr, c.steer * Math.pow(steerK(), .45) * (B.spin * Math.abs(c.thr) + B.turn * s / (s + 7)) * (B.turbo ? Math.min(1, 78 / (s + 1)) : 1) * (c.v < -.2 ? -1 : 1), e(2.3 * Q)); c.h += c.yr * dt; c.vl = lerp(c.vl, -c.yr * c.v * .52, e(1.9)); const f = fwdOf(c.h); if (!B.turbo) { c.x += (f[0] * c.v - Math.cos(c.h) * c.vl) * dt; c.y += (f[1] * c.v - Math.sin(c.h) * c.vl) * dt; }
  const calm = B.turbo ? jetCalm(s) : 1, im = B.turbo ? jetWay(c, B, dt) : B.amphi ? hoverHit(c) : boatHit(c); if (im > 1.2 && S.time > (S.hitT || 0)) { sndCrash(im * .8); S.shake = Math.min(.45, im * .04); S.hitT = S.time + .4; jobBump(im); } weltWrap(c);
  // the hull climbs onto its own wave, then planes and hops over the swell
  c.run += c.v * dt; const a = (.012 + Math.min(s, 30) * .0034) * B.hop * calm, w = c.run * .185 * B.hf, hop = a * Math.sin(w) + a * .5 * Math.sin(w * 1.71 + 1.3), slope = a * .185 * Math.cos(w) + a * .158 * Math.cos(w * 1.71 + 1.3), beat = Math.sin(w) < 0; if (beat !== c.beat) { c.beat = beat; if (beat && s > 17 && B.hop > .4 && calm > .5) { S.shake = Math.max(S.shake || 0, .035 + s * .0012); sndHit(260, .10, .05 + s * .002); seaSpray(c, f, 3, 1.1); } }
  const trim = (.085 * sstep(3, 9, s) * (1 - .62 * sstep(12, 24, s)) + .02 * c.thr) * B.trim; const tp = tip(c, B); c.pitch = lerp(c.pitch, (c.v > 0 ? trim : 0) + slope * 2.6 + tp[0] * 1.15 * Math.min(1, B.sw * 1.5) * calm, e(5 * Q)); c.roll = lerp(c.roll, -clamp(c.yr * c.v * B.bank, -B.most, B.most) + (c.heel || 0) + tp[1] * .9 * Math.min(1, B.sw * 1.5) * calm, e(3.4 * Q)); c.z = SEA + swell(c.x, c.y, S.time) * B.sw * calm + (B.turbo ? .34 * (1 - calm) : 0) + .13 * sstep(7, 20, s) * B.lift + hop; c.rot = carRot(c.h, c.pitch, c.roll); if (B.foil) { const u = c.lift = lerp(c.lift || 0, sstep(8, 15, s), e(1.5)); c.z = lerp(c.z, SEA + B.foil + swell(c.x, c.y, S.time) * .15, u); c.rot = carRot(c.h, c.pitch * (1 - u * .85), c.roll); } if (B.amphi) hoverRide(c, dt);
  S.thr = Math.abs(c.thr); S.brk = brk; S.x = c.x; S.y = c.y; S.z = c.z; Stats.odo += s * dt; look(dt, s > 2); if (s > 5 && !c.land && Math.random() < dt * Math.min(60, (s - 3) * 2.2)) seaSpray(c, f, 1, 1);
  if (B.turbo) { c.boost = Math.max(0, c.thr) * (.35 + .65 * sstep(0, 160, s)); tempoStep(c, c.z); jetWake(c, f, s); if (s > 60) S.shake = Math.max(S.shake || 0, .012 + Math.min(.05, s * .00006)); } else if (c.boost) c.boost = 0;
}
function seaSpray(c, f, n, k) { // white water thrown up at the bow and behind the engines
  const r = [Math.cos(c.h), Math.sin(c.h)], s = Math.abs(c.v); const W3 = [1.45, 1.5, 1.52], B = hullOf(c), side = S.cam ? B.side * .7 : B.side; for (let i = 0; i < n; i++) for (const q of [-1, 1]) { const o = lerp(B.sp[0], B.sp[1], Math.random()), v = Math.min(s, 36) * .13 * k; puff([c.x + f[0] * o + r[0] * q * side, c.y + f[1] * o + r[1] * q * side, SEA + .1], [f[0] * s * .35 + r[0] * q * (1.5 + v), f[1] * s * .35 + r[1] * q * (1.5 + v), .9 + v * .55 + Math.random() * .8], .08 * B.pf, (.34 + .22 * k) * B.pf, .62, .34, W3); const p = Sp.puffs[Sp.puffs.length - 1]; if (p) { p.g = 6; p.z0 = SEA; p.drag = 1.2; } }
  if (Math.random() < .8) { puff([c.x - f[0] * B.jet + (Math.random() - .5), c.y - f[1] * B.jet + (Math.random() - .5), SEA + .05], [f[0] * s * .30, f[1] * s * .30, 1.0 + Math.min(s, 36) * .045], .12 * B.pf, .62 * B.pf, .6, .36, W3); const p = Sp.puffs[Sp.puffs.length - 1]; if (p) { p.g = 5; p.z0 = SEA; } }
}
function seaStep(dt) {
  if (Sea.state !== 2) return; for (const q of Sea.drift) { q.a += q.s * dt; q.x = q.cx + Math.cos(q.a) * q.r; q.y = q.cy + Math.sin(q.a) * q.r; q.h = q.a + (q.s > 0 ? 0 : Math.PI); }
  booteStep(dt); flottStep(dt); skiRide(dt); for (const c of Sea.boats) if (c !== S.car && !c.npc && c.x < 9e4) { const q = hullOf(c).sw, e = 1 - Math.exp(-dt * 2 * hullOf(c).slow); if (c.cruise) cruiseStep(c, dt); else { c.v *= Math.exp(-dt); const f = fwdOf(c.h); c.x += f[0] * c.v * dt; c.y += f[1] * c.v * dt; } if (hullOf(c).amphi && Boote.state === 2 && groundZ(c.x, c.y) > SEA) { const f = fwdOf(c.h), w = hullOf(c).base, l = w ? 2 : 3, a = hoverZ(c.x + f[0] * l, c.y + f[1] * l, w), b = hoverZ(c.x - f[0] * l, c.y - f[1] * l, w); c.z = Math.max((a + b) / 2, hoverZ(c.x, c.y, w)) - (w ? 0 : .02); c.pitch = clamp(Math.atan2(a - b, l * 2), -.4, .4); c.roll = 0; c.rot = carRot(c.h, c.pitch, 0); continue; } c.z = SEA + swell(c.x, c.y, S.time) * q; { const near = Math.abs(c.x - S.x) < 260 && Math.abs(c.y - S.y) < 260, tp = near ? tip(c, hullOf(c)) : [0, 0], g = Math.min(1, q * 1.5); c.pitch = lerp(c.pitch, tp[0] * g, e); c.roll = lerp(c.roll, tp[1] * g, e); } c.rot = carRot(c.h, c.pitch, c.roll); } deckPin(); flyPin();
  // the trail behind the boat: every point remembers when it was made and how hard the engines pushed
  const c = S.car && S.car.boat ? S.car : S.deck && S.deck.c.cruise ? S.deck.c : null, T = Sea.trail; if (c) { const w = hullOf(c).ws; if (w !== Sea.ws) { Sea.ws = w; T.length = 0; } } const W = Math.sqrt(Sea.ws);
  if (c && (Sea.wt -= dt) <= 0) { Sea.wt = .36 * W; const f = fwdOf(c.h), st = hullOf(c).stern; T.unshift([c.x - f[0] * st, c.y - f[1] * st, S.time, c.land ? 0 : clamp(Math.abs(c.v) / 11, 0, 1)]); } while (T.length > 11 || T.length && S.time - T[T.length - 1][2] > 5 * W) T.pop();
  let n = 0; const U = Sea.u; if (T.length > 1) { if (c) { const f = fwdOf(c.h), st = hullOf(c).stern; U.set([c.x - f[0] * st, c.y - f[1] * st, 0, clamp(Math.abs(c.v) / 11, 0, 1)], 0); n = 1; } for (const q of T) { U.set([q[0], q[1], (S.time - q[2]) / W, q[3]], n * 4); n++; } } Sea.n = n;
}

// ---------------------------------------------------------------- picture
function seaQueue(P, cam, shadow, cube) {
  if (Sea.state !== 2 || cam[1] > 700 && cam[2] < 60 && !Insel.on) return; const far = shadow ? 130 : cube ? 220 : 2600, k = R.q.far * (shadow && R.q.small ? .3 : 1), bob = (q, w) => { const t = S.time * (q.slow ? .6 : 1) + q.bob; return carRot(q.h, .02 * w * Math.sin(t * 1.1), .035 * w * Math.sin(t * .83 + 1) + (q.r ? .10 : 0)); };
  for (const q of Sea.list) { const d = Math.max(0, Math.hypot(q.x - cam[0], q.y - cam[1]) - q.rad); if (d > (q.far && !shadow && !cube ? q.far : q.rad < 3 ? Math.min(far, 420) : far) || !boxIn(P, q.x, q.y, q.z + q.hgt / 2, q.rad, q.rad, q.hgt / 2 + 2)) continue; const m = q.bob === undefined ? q.rot || (q.rot = carRot(q.h, 0, 0)) : bob(q, q.slow ? .3 : 1), z = q.bob === undefined ? q.z : q.z + swell(q.x, q.y, S.time) * (q.slow ? .5 : 1); put(TP, m, q.x, q.y, z, 1, q.c, q.w || 0); queue(q.m + (Array.isArray(q.lod) ? (cube || d > q.lod[1] * k ? 2 : d > q.lod[0] * k ? 1 : 0) : q.lod ? (cube || d > q.lod * k ? 1 : 0) : ''), TP, 0, 1, KSEA); }
  for (const c of Net.boats.length ? Sea.boats.concat(Net.boats) : Sea.boats) {
    const H = hullOf(c), d = Math.max(0, Math.hypot(c.x - cam[0], c.y - cam[1]) - (H.rad > 6 ? H.rad : 0)); if (d > Math.min(far, H.rad > 6 ? 2600 : 900) || cube && c === S.car && !R.mirroring || !boxIn(P, c.x, c.y, c.z + H.hgt / 2 - .5, H.rad, H.rad, H.hgt / 2 + 1)) continue;
    if (c.ski) { if (Sea.ski) queueSki(c, cube || d > 60 * k ? 2 : d > 20 * k ? 1 : 0, c === S.car && !S.cam && !shadow); continue; } queueHull(c, d, k, cube);
  }
  flottQueue(P, cam, shadow, cube);
}
function queueHull(c, d, k, cube) { // hull, steering wheel, sails
  const H = hullOf(c), K = H.key && hullReady(H) ? H.key : 'mb', m = c.rot, big = H.rad > 6 ? H.rad > 20 ? H.rad > 100 ? 2.4 : 1.5 : 1 : .5; put(TP, m, c.x, c.y, c.z, 1, PAINT[c.col % PAINT.length], K === 'mb' ? 0 : c.siren ? 15 : 7); queue(K + (cube || d > 140 * big * k ? 2 : d > 48 * big * k ? 1 : 0), TP, 0, 1, KSEA); if (H.sail && K !== 'mb' && (c.sail || c === S.car || c.net || c.sea)) queueSails(c); if (!cube && K !== 'mb' && (H.screw || H.spray || H.oar)) flottParts(c, H, d); if (d > 40 || cube || K !== 'mb' && !H.wheel) return;
  const a = -(c.steer || 0) * 2.3, ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(H.tilt), st = Math.sin(H.tilt), o = at3(m, H.helm, [c.x, c.y, c.z]); put(TP, mul3(m, [ca, 0, sa, st * sa, ct, -st * ca, -ct * sa, st, ct * ca]), o[0], o[1], o[2], 1, WHITE, 0); queue(K === 'mb' ? 'mbw' : H.wheel, TP, 0, 1, KSEA);
}
function seaGlows(cam, add) { if (Sea.state !== 2) return; booteGlows(cam, add); if (R.preset !== 2) return; for (const q of Sea.lamps) { const d = Math.hypot(q[0] - cam[0], q[1] - cam[1]); if (d < 320) { add(q[0], q[1], PIER.z + 2.84, .7, [.075, .052, .028]); if (d < 90) add(q[0], q[1], PIER.z + .04, 2.6, [.020, .014, .008], true); } } for (const q of Sea.list) if (q.m === 'buoy' && Math.sin(S.time * 2 + q.x) > .6) add(q.x, q.y, SEA + 2, .9, [.25, .02, .01]); }
function seaBlobs(cam, add) { if (Sea.state !== 2) return; for (const c of Sea.boats) { const b = hullOf(c); if (Math.hypot(c.x - cam[0], c.y - cam[1]) < 60 + b.len) add(c.x, c.y, SEA + .015, c.h, b.w, b.len, .7, c.ski ? .4 : .9 * Math.min(4, b.w)); } }
function boatCam(dt) {
  const c = S.car, m = c.rot, land = R.w / R.h > 1.05, sh = S.shake * Math.sin(S.time * 61), wide = Math.min(.18, Math.abs(c.v) * .0036) + (hullOf(c).turbo ? .30 * sstep(60, 700, Math.abs(c.v)) : 0), look3 = l => norm3([0, 1, 2].map(i => m[i * 3] * l[0] + m[i * 3 + 1] * l[1] + m[i * 3 + 2] * l[2])), cy = Math.cos(S.lookY), sy = Math.sin(S.lookY), lp = S.lookP - (land ? .10 : .07);
  if (!S.cam) { const e = hullOf(c).eye, f = look3([-sy * Math.cos(lp), cy * Math.cos(lp), Math.sin(lp)]), z = [m[2] * .45, m[5] * .45, .55 + m[8] * .45]; return { p: [0, 1, 2].map(i => [c.x, c.y, c.z][i] + m[i * 3] * e[0] + m[i * 3 + 1] * e[1] + m[i * 3 + 2] * (e[2] + sh * .03)), f, ...axisOf(f, z), fovy: (land ? .98 : 1.30) + wide }; }
  S.cy = S.cy === undefined ? c.h : S.cy + angDiff(c.h, S.cy) * (1 - Math.exp(-dt * 2.2)); const a = S.cy + S.lookY, B = hullOf(c), d = B.cam * (land ? 1 : 1.23), p = [c.x + Math.sin(a) * d, c.y - Math.cos(a) * d, SEA + B.camz + sh * .1], g = norm3([c.x - p[0], c.y - p[1], SEA + B.camt - p[2] + S.lookP * B.cam * .82]); return { p, f: g, ...axisOf(g, [0, 0, 1]), fovy: (land ? .92 : 1.22) + wide };
}

// ---------------------------------------------------------------- jet skis
async function skiLoad() {
  if (Sea.ski || Sea.state !== 2) return; try {
    const [h, b] = await loadPack('a/ski.json'); await rest(20); if (R.lost) return; buildMeshes(h, b); Sea.B = h.info.ski; const add = (x, y, hd, col, o) => { const c = { boat: true, glide: true, ski: true, name: HULLS.ski.name, x, y, z: SEA, h: hd, home: [x, y, hd], col, fly: 0, v: 0, vl: 0, yr: 0, steer: 0, pitch: 0, roll: 0, run: 0, state: 0, spin: 0, id: 700 + Sea.boats.length, ...o }; c.rot = carRot(hd, 0, 0); Sea.boats.push(c); };
    add(62, -526.5, Math.PI + .1, 14); add(65.2, -526.6, Math.PI - .12, 13); add(PIER.x + 2.7, -530, Math.PI, 9); add(PIER.x - 2.7, -528.5, Math.PI, 5);
    for (const [cx, cy, a, w, col] of [[-40, -585, 0, .20, 12], [430, -556, 2.2, -.17, 4]]) add(cx, cy, 0, col, { npc: true, cx, cy, a, w }); Sea.ski = true;
  } catch (e) { console.warn('ski', e); }
}
function queueSki(c, lod, own) {
  const B = Sea.B, m = c.rot, t = TP, o = [c.x, c.y, c.z], col = PAINT[c.col % PAINT.length], Rs = mul3(m, rotAx(B.u, (c.steer || 0) * .42)), H = at3(m, B.H, o); put(t, m, o[0], o[1], o[2], 1, col, 0); queue('skb' + lod, t, 0, 1, KSEA); put(t, Rs, H[0], H[1], H[2], 1, col, 0); queue('sks' + Math.min(1, lod), t, 0, 1, KSEA); if (own) queue('skh', t, 0, 1, KSEA);
}
// two riders who draw their figures of eight off the beach
function skiRide(dt) { for (const c of Sea.boats) { if (!c.npc) continue; c.a += c.w * dt; const x = c.cx + Math.sin(c.a) * 52, y = c.cy + Math.sin(c.a * 2) * 17, vx = Math.cos(c.a) * 52 * c.w, vy = Math.cos(c.a * 2) * 34 * c.w, v = Math.hypot(vx, vy), h = Math.atan2(-vx, vy), dh = angDiff(h, c.h) / Math.max(dt, .001); c.x = x; c.y = y; c.h = h; c.v = v; c.steer = lerp(c.steer, clamp(dh * .9, -1, 1), .1); c.roll = lerp(c.roll, -clamp(dh * v * .07, -.55, .55), .08); c.pitch = .07 + .05 * Math.sin(S.time * 5 + c.cx); c.z = SEA + swell(x, y, S.time) + .10 + .05 * Math.sin(S.time * 5 + c.cx + 1); c.rot = carRot(h, c.pitch, c.roll); if (Math.random() < dt * 9 && Math.hypot(x - S.x, y - S.y) < 90) seaSpray(c, fwdOf(h), 1, .8); } }
// people on the water: on every jet ski that moves by itself, and the player as seen from outside
function seaRiders(cam) { if (Sea.state !== 2) return; for (const c of Sea.boats.concat(Net.boats)) { const own = c === S.car; if (!own && !c.npc && !c.net || Math.hypot(c.x - cam[0], c.y - cam[1]) > 130) continue; const k = own ? Math.min(1, Net.me ? Net.me.k : 0) : c.id & 1, skin = own ? netMySkin() : c.net ? netSkin(c.net) : c.id * .377 % 1; if (c.ski) { if (Moto.ride) Men.drivers.push({ x: c.x, y: c.y, z: c.z, rot: c.rot, h: c.h, kind: k, seed: skin, hs: 1, clip: rideClip(k, 'ski'), ph: 0, ghost: own && !S.cam }); } else { const H = hullOf(c), e = H.eye, q = Men.sit[k], p = at3(c.rot, H.stand ? [e[0], e[1], e[2] - 1.68] : [e[0], e[1] - q[1], e[2] - q[2]], [c.x, c.y, c.z]); if (H.lie) { const a = Math.cos(H.lie), b = Math.sin(H.lie), L = mul3(c.rot, [1, 0, 0, 0, a, -b, 0, b, a]), w = at3(c.rot, [e[0], e[1] - .04, e[2] - .10], [c.x, c.y, c.z]), p2 = at3(L, [0, -q[1], -q[2]], w); if (!own || S.cam) Men.drivers.push({ x: p2[0], y: p2[1], z: p2[2], rot: L, h: c.h, kind: k, seed: own || c.net ? skin : .37, hs: 1, clip: 3, ph: 0 }); continue; } Men.drivers.push({ x: p[0], y: p[1], z: p[2], rot: c.rot, h: c.h, kind: k, seed: own || c.net ? skin : .37, hs: 1, clip: H.stand ? 1 : 3, ph: H.stand ? S.time * .16 % 1 : 0, ghost: own && !S.cam }); } } booteRiders(cam); }
