// Diving: the rocket car goes below the surface, from the air or straight off the beach, and comes up again. What stops a car or a diver down there.
'use strict';
const wasserAt = (x, y) => { const f = wasserZ(x, y); return f === undefined ? undefined : f + swell(x, y) * (f === SEA ? 1 : .3); }; // height of the surface with its waves
const tiefeAt = (x, y) => { const w = wasserZ(x, y); return w === undefined ? 0 : w - tiefZ(x, y); }; // depth of the calm water
const strandAn = (x, y) => isLand(x, y) || Math.abs(x) < 508 && y < -459 && y > -541; // where a car can roll on
const unten = () => S.mode === 'dive' ? S.z < Tief.z0 - .1 : !!(S.car && S.car.taucht && S.mode === 'fly');
function tauchBar(c) { // can it go down here? says so if not
  if (Tief.state !== 2) { Guard.quiet(brauch('tief')); return false; } if (tiefeAt(c.x, c.y) > 2.2) return true; if (S.time > (c.flachT || 0)) { c.flachT = S.time + 7; toast('Hier ist das Wasser zu flach zum Tauchen', 3); } return false;
}
function platsch(x, y, z, k) { // white water where something breaks through the surface
  if (R.prog.puff) { const n = R.q.small ? 14 : 26; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .3, s = (2.2 + Math.random() * 3.4) * k; puff([x + Math.cos(a) * 1.1 * k, y + Math.sin(a) * 1.1 * k, z + .1], [Math.cos(a) * s, Math.sin(a) * s, 2.4 + Math.random() * 4.2 * k], .3 * Math.min(1, k + .2), 1.5 * k, .85 + Math.random() * .4, .6, [1.45, 1.5, 1.52]); const q = Sp.puffs[Sp.puffs.length - 1]; if (q) { q.g = 9; q.z0 = z - .4; q.drag = .3; } } }
  if (RF.state === 2) for (let i = 0; i < 60 * k; i++) { const a = Math.random() * 6.283, d = Math.random() * 1.3 * k; blase(x + Math.cos(a) * d, y + Math.sin(a) * d, z - .2 - Math.random() * 1.6 * k, .015 + Math.random() * Math.random() * .09, Math.cos(a) * 1.5, Math.sin(a) * 1.5, -2 - Math.random() * 3); } sndHit(900, .7, .55 * Math.min(1, k)); sndHit(240, .5, .5 * Math.min(1, k));
}
function tauchAn(c, sanft) {
  c.taucht = true; c.land = c.out = false; c.lift = c.rauf = c.sink = c.runter = c.hoch = 0; c.vz = sanft ? 0 : Math.min(c.vz, -2.2 - Math.min(5, Math.abs(c.v) * .1)); c.vl = 0; Tief.z0 = wasserZ(c.x, c.y) > 5 ? LAKE : SEA; platsch(c.x, c.y, wasserAt(c.x, c.y) || Tief.z0, sanft ? .8 : 1.2); S.shake = Math.max(S.shake || 0, sanft ? .05 : .16); S.cy = undefined; Job.route = null; hud(); if (!Save.get('hint2.tauch', 0)) { Save.set('hint2.tauch', 1); toast(TOUCH ? 'Du tauchst. Mit den Pfeilen rechts hoch und runter, „Rakete“ für vollen Schub, und unten kannst du aussteigen.' : 'Du tauchst. Leertaste steigt, C sinkt, Umschalt zündet die Rakete. Mit F steigst du unten aus.', 6.5); }
}
function tauchAus(c, land) { // back to the air, or onto the beach
  c.taucht = false; c.halt = c.hoch = 0; S.cy = undefined; if (land) { c.fly = groundZ(c.x, c.y); touchDown(c); return; } platsch(c.x, c.y, wasserAt(c.x, c.y) || Tief.z0, 1.1); c.lift = c.vz > 1 ? 1.1 : .5; S.shake = Math.max(S.shake || 0, .10); hud();
}
function watet(c) { // drives off the beach into the water: true once it dives
  const d = tiefeAt(c.x, c.y); if (d <= 0) return false; if (Tief.state !== 2) { Guard.quiet(brauch('tief')); return false; } if (c.skim || S.fading || d < .82 || R.space || c.z > wasserZ(c.x, c.y) - .3) return false;
  const v = c.v, z = c.z, p = c.pitch, s = S.cy; takeOff(true); if (S.mode !== 'fly') return false; Object.assign(c, { v, fly: z, vz: 0, pitch: p || 0 }); tauchAn(c, true); S.cy = s; return true;
}
const nassAn = (p, x, y) => { if (!p || p !== S.car || Tief.state !== 2 || !jetCar(p) || p.skim) return false; const d = tiefeAt(x, y); return d > 0 && d < 1.3; }; // the rocket car may leave the land where the water begins
// ways of moving below the water: thick, slow, no weight; the rocket drives a tube of bubbles ahead of itself
function stepTauch(dt) {
  const c = S.car, k = In.keys, e = q => 1 - Math.exp(-dt * q), hp = c.dmg ? .5 + .5 * c.dmg.hp : 1, gas = clamp(In.gas + (k.KeyW || k.ArrowUp ? 1 : 0), 0, 1), brk = clamp(In.brake + (k.KeyS || k.ArrowDown ? 1 : 0), 0, 1), st = clamp(In.steer + In.arrow + (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0), -1, 1), hand = clamp(In.up + (k.Space ? 1 : 0) - (k.KeyC ? 1 : 0), -1, 1), boost = burn(c, dt), s = Math.abs(c.v); if (hand < 0) c.hoch = 0; const up = c.hoch ? 1 : hand;
  c.v += (gas * 9.5 * hp + boost * 34 * hp - brk * (c.v > .5 ? 16 : 5 * clamp(1 + c.v / 6, 0, 1)) - Math.sign(c.v) * (s * .16 + s * s * lerp(.0155, .00135, clamp(boost * 1.2, 0, 1)))) * dt; if (!gas && !brk && s < .2 && boost < .05) c.v = 0; c.yr = lerp(c.yr, st * Math.sqrt(steerK()) * 1.15 / (1 + s * .012), e(2.6)); c.vl = lerp(c.vl || 0, -c.yr * c.v * .22, e(2)); c.steer = lerp(c.steer || 0, st * .3, e(5));
  let im = 0; for (let i = 0, n = Math.max(1, Math.min(24, Math.ceil(s * dt / 1.1))), d = dt / n; i < n; i++) { c.h += c.yr * d; const f = fwdOf(c.h); c.x += (f[0] * c.v - Math.cos(c.h) * c.vl) * d; c.y += (f[1] * c.v - Math.sin(c.h) * c.vl) * d; im = Math.max(im, tauchStoss(c, 1.15, c.fly + .65)); }
  const f = fwdOf(c.h), w0 = wasserZ(c.x, c.y), F0 = w0 === undefined ? Tief.z0 : w0, F = F0 + (w0 === undefined ? 0 : wasserAt(c.x, c.y) - w0), L = 1.7 + s * .30, B = (x, y) => { const q = wasserZ(x, y); return q === undefined ? Math.max(tiefZ(x, y), groundZ(x, y)) : bodenZ(x, y); }, r0 = B(c.x, c.y), r2 = B(c.x + f[0] * 2.1, c.y + f[1] * 2.1), r3 = B(c.x - f[0] * 1.9, c.y - f[1] * 1.9), tief = F0 - Math.max(r0, (r2 + r3) / 2), T = (k, z) => Math.max(z, felsTop(c.x + f[0] * k, c.y + f[1] * k)), b1 = Math.max(T(L, B(c.x + f[0] * L, c.y + f[1] * L)), T(L * .5, -1e9)), b2 = T(2.1, r2), b3 = T(-1.9, r3), b = Math.max(T(0, r0), (b2 + b3) / 2);
  c.halt = up ? Math.min(3, (c.halt || 0) + dt) : 0; let vt = up * (3.4 + Math.min(s, 70) * .34) * (1 + c.halt * .35); const need = (b1 + .55 - c.fly) / (L / Math.max(s, 2)); if ((s > 1 || gas + boost > .2) && need > vt && tief > 1.6) vt = Math.min(need, 5 + s * .9); const top = F - 1.95; if (up <= 0 && c.fly > top) vt = Math.min(vt, (top - c.fly) * 2.2); c.vz = lerp(c.vz, vt, e(3)); c.fly += c.vz * dt; const bod = b + .06, grund = b + .16;
  if (c.fly < bod) { const hart = -c.vz; c.fly = lerp(c.fly, bod, e(16)); if (c.fly < b - .3) c.fly = b - .3; if (c.vz < 0) c.vz = 0; if (hart > 3.5) { sndHit(260, .3, .4); S.shake = Math.max(S.shake || 0, .10); } if (s > 2 && R.prog.puff && Math.random() < dt * 14) puff([c.x - f[0] * 1.6, c.y - f[1] * 1.6, b + .2], [Math.random() - .5, Math.random() - .5, .5], .4, 2.4, 2.4, .20, [.62, .56, .42]); }
  if (im > 1.5 && S.time > (S.hitT || 0)) { sndCrash(im * .7); S.shake = Math.min(.4, im * .03); S.hitT = S.time + .4; }
  Tief.z0 = F0 > 5 ? LAKE : SEA; if (Math.abs(c.x) > 23000 || Math.abs(c.y) > 11500) weltWrap(c); tempoStep(c, c.fly);
  const nah = c.fly - grund < .6; c.fold = clamp((c.fold || 0) + dt * (nah && tief < 3.2 ? -1.8 : 1.6), 0, 1); c.pitch = lerp(c.pitch, nah ? Math.atan2(b2 - b3, 4) : clamp(Math.atan2(c.vz, Math.max(s, 5)), -.7, .7), e(3)); c.roll = lerp(c.roll, nah ? 0 : -clamp(c.yr * c.v * .02, -.5, .5) - st * .08, e(3)); c.dz = nah ? 0 : Math.sin(S.time * 1.1) * .05; c.rot = carRot(c.h, c.pitch, c.roll); c.spin -= c.v * (nah ? 1 / .34 : .05) * dt; c.state = 2 | (brk > .05 ? 1 : 0); c.ax = lerp(c.ax || 0, (gas - brk) * 5 + boost * 9, e(4)); c.ay = 0;
  if (Tief.blasen) Tief.blasen(c, boost, gas, dt); S.thr = Math.max(gas, boost, Math.abs(up) * .5, .15); S.brk = brk; S.x = c.x; S.y = c.y; S.z = c.fly; Stats.odo += s * dt; look(dt, s > 2); tiereLauf(dt);
  if (tief < .55 || w0 === undefined) { if (strandAn(c.x, c.y)) tauchAus(c, true); else if (tief < .12) { c.fly = Math.max(c.fly, b + .3); c.vz = 1.5; tauchAus(c); } } else if (c.fly > F + .05 && tief > 1.2 && (up > 0 || c.vz > 5)) tauchAus(c);
}
// rocks and the big round corals near a place: radius and height of the dome for size 1
const FR = []; FR[TI.fels1] = [1.05, .87]; FR[TI.fels2] = [.92, 1.24]; FR[TI.fels3] = [1.40, .60]; FR[TI.hirn] = [.58, .49]; FR[TI.fass] = [.64, 1.32];
function felsNah(x, y, klein, f) { const cx = Math.floor(x / RZ), cy = Math.floor(y / RZ); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = RF.cells.get((cx + i) + ',' + (cy + j)); if (!q) continue; const D = q.D; for (let o = 0; o < D.length; o += 14) { const F = FR[D[o + 12]], s = D[o + 3]; if (!F || s < klein) continue; const m = F[0] * s + 1.2; if (Math.abs(D[o] - x) > m || Math.abs(D[o + 1] - y) > m) continue; f(D[o], D[o + 1], D[o + 2], s, F); } } }
function felsTop(x, y) { let z = -1e9; if (RF.state === 2) felsNah(x, y, 1.15, (X, Y, Z, s, F) => { const A = F[0] * s, d = ((x - X) ** 2 + (y - Y) ** 2) / (A * A); if (d < 1) z = Math.max(z, Z + F[1] * s * Math.sqrt(1 - d)); }); return z; }
// posts and the large things on the bed push back; r: size of who comes, z: height of its middle. Returns how hard
const TN3 = [0, 0, 0];
function tauchStoss(c, r, z) {
  let im = 0; const weg = (nx, ny, d, k) => { c.x += nx * d; c.y += ny * d; if (c.v) { const f = fwdOf(c.h), v = (f[0] * nx + f[1] * ny) * c.v; if (v < 0) { im = Math.max(im, k ? -v * .3 : -v); c.v *= k || .45; } } };
  for (const q of Tief.posts) { const dx = c.x - q.x, dy = c.y - q.y, n = r + q.r; if (dx > n || dx < -n || dy > n || dy < -n || z > q.z1 + .5 || z < q.z0 - 1) continue; const d = Math.hypot(dx, dy); if (d < n && d > 1e-3) weg(dx / d, dy / d, n - d); }
  if (RF.state === 2) felsNah(c.x, c.y, r > .8 ? 1.15 : .55, (X, Y, Z, s, F) => { // rocks and the big round corals: domes, one slides over them
    const A = F[0] * s + r * .8, H = F[1] * s + r * .8, dx = c.x - X, dy = c.y - Y, dz = Math.max(0, z - Z), e = Math.sqrt((dx * dx + dy * dy) / (A * A) + dz * dz / (H * H)); if (e >= 1 || e < .02) return; const g = 1 / e - 1, h = Math.hypot(dx, dy);
    if (c.fly !== undefined) { c.fly += dz * g * .7; if (dz > .1 && c.vz < 0) c.vz = 0; if (h > .1) weg(dx / h, dy / h, h * g * .7, .8); } else { c.x += dx * g; c.y += dy * g; c.z += dz * g; }
  });
  if (RF.felder.length) { const d = feldD(c.x, c.y, z, TN3); if (d < r) { const h = Math.hypot(TN3[0], TN3[1]); if (c.fly !== undefined && TN3[2] > .5) { c.fly += (r - d) * TN3[2]; if (c.vz < 0) c.vz = 0; } if (h > .15) weg(TN3[0] / h, TN3[1] / h, (r - d) * Math.min(1, h * 1.4)); } } return im;
}
// outside view: stays on the same side of the surface as the car, and above the bed
const TCAM = [0, 0, 0];
function tauchCam(dt, land) {
  const c = S.car; S.cy = S.cy === undefined ? c.h : S.cy + angDiff(c.h, S.cy) * (1 - Math.exp(-dt * 2.6)); const a = S.cy + S.lookY, d = (land ? 7.6 : 9.4) + (c.boost || 0) * 1.6, w = wasserZ(c.x, c.y) === undefined ? Tief.z0 : wasserZ(c.x, c.y), flach = w - bodenZ(c.x, c.y) < 2.7 || c.fly > w - 1.7, p = [c.x + Math.sin(a) * d, c.y - Math.cos(a) * d, c.fly + 2.1 - (c.pitch || 0) * 5 - S.lookP * 5], g = tiefZ(p[0], p[1]);
  p[2] = Math.max(p[2], g + .7); p[2] = flach ? Math.max(p[2], w + 1.5) : Math.min(p[2], w - .75); if (RF.felder.length) { const q = feldD(p[0], p[1], p[2], TN3); if (q < .8) for (let i = 0; i < 3; i++) p[i] += TN3[i] * (.8 - q); } { const K = { x: p[0], y: p[1], z: p[2] }; tauchStoss(K, .55, K.z); const e = 1 - Math.exp(-dt * 9), n = [K.x - p[0], K.y - p[1], K.z - p[2]]; for (let i = 0; i < 3; i++) { TCAM[i] = lerp(TCAM[i], n[i], e); p[i] += TCAM[i]; } } const sh = S.shake * Math.sin(S.time * 61) * .05, f = norm3([c.x - p[0], c.y - p[1], c.fly + 1.0 - p[2] + sh]); return { p, f, ...axisOf(f, [0, 0, 1]), fovy: (land ? .95 : 1.28) + (c.boost || 0) * .14 };
}
// getting out below the surface
function tauchRaus(c) {
  if (S.fading) return; if (Math.abs(c.v) > 3) { toast('Erst anhalten, dann aussteigen'); return; } fadeOn(() => { const s = c.h, x = c.x - Math.cos(s) * 2.1, y = c.y - Math.sin(s) * 2.1; c.v = c.vl = c.vz = c.yr = c.boost = 0; c.hoch = 0; c.mine = false; c.left = true; c.state = 2; Dive.kof = true; if (!Dive.gear) { Dive.gear = true; Save.set('taucher', true); setTimeout(() => toast('Im Kofferraum lag eine Tauchausrüstung: Maske, Flossen und Luftflasche. Sie gehört jetzt dir.', 5.5), 900); } tauchRein(x, y, Math.min(c.fly + 1.5, Tief.z0 - .4), { yaw: c.h + .9, c }); sndDoor(); }, 320);
}
function tauchZu(c) { fadeOn(() => { S.car = c; S.mode = 'fly'; S.cam = 0; S.lookY = S.lookP = 0; S.x = c.x; S.y = c.y; S.z = c.fly; S.cy = undefined; c.left = false; c.mine = true; c.taucht = true; c.hover = true; Dive.c = null; sndDoor(); hud(); R.cubeInit = false; }, 320); }
const tauchHier = c => c.fly < 60 + Math.max(0, wasserZ(c.x, c.y) || 0) && !c.land && !c.rauf && Floor.k === 1 && Tief.state === 2 && tiefeAt(c.x, c.y) > 2.2; // over water that is deep enough
Acts.unshift(() => {
  const c = S.car; if (S.mode !== 'fly' || !c || !c.hover || R.space || !jetCar(c)) return null; const t = Schatz.nah(c.x, c.y, c.fly, 7); if (t && c.taucht) return { icon: 'coin', t: 'Truhe öffnen', n: 'Schatz ' + (Schatz.have.length + 1) + ' von ' + Schatz.L.length, f: () => Schatz.auf(t) };
  if (c.taucht) return c.hoch ? { icon: 'x', t: 'Abbrechen', n: 'Hier unten bleiben', f: () => { c.hoch = 0; } } : { icon: 'up', t: 'Auftauchen', n: Math.max(0, Math.round(Tief.z0 - c.fly)) + ' m bis nach oben', f: () => { c.hoch = 1; } };
  if (c.runter) return { icon: 'x', t: 'Abbrechen', n: 'Oben bleiben', f: () => { c.runter = 0; } };
  return tauchHier(c) ? { icon: 'down', t: 'Tauchen', n: 'Hier ' + Math.round(tiefeAt(c.x, c.y)) + ' m tief', f: () => { c.runter = 1; } } : null;
});
// a journey straight to a place below the surface; the rocket car comes along, everything else waits ashore
function tauchReise(o) {
  ltEnde(); if (R.space || S.mode === 'space' || S.mode === 'float') spaceLeave(); const c = S.car, z = o.tief[0]; if (S.mode === 'dive') { S.mode = 'walk'; diveWeg(); }
  if (c && jetCar(c) && (S.mode === 'drive' || S.mode === 'fly')) { settle(c); S.mode = 'drive'; Object.assign(c, { x: o.x, y: o.y, h: o.yaw, z: 0, v: 0, vl: 0, taucht: false }); c.rot = carRot(c.h, 0, 0); takeOff(true); Object.assign(c, { fly: z, lift: 0, vz: 0, v: 5 }); S.x = o.x; S.y = o.y; S.z = z; tauchAn(c, true); }
  else { if (c) { if (c.model && !c.rover && !c.glide && !c.plane && !c.boat) { settle(c); c.v = c.vl = c.yr = 0; c.mine = false; c.left = true; c.state = 0; } else putAway(c); } S.car = null; S.deck = null; S.mode = 'walk'; if (!Dive.gear) { Dive.gear = true; Save.set('taucher', true); } goTo(o.x, o.y, o.yaw); tauchRein(o.x, o.y, z, { yaw: o.yaw, pitch: o.tief[1], c: null }); }
  hud(); jobText(); bigMsg(o.name, o.note, 3.2);
}
// marks on the big map: a tap brings the player straight down there
let TIEFO = null; const tiefOrte = () => TIEFO || (TIEFO = [{ id: 'riff', name: 'Korallenriff', note: 'Direkt vor dem Bootssteg', x: 83, y: -573, yaw: Math.PI - .15, tief: [-3.8, -.12] }, ...ORTE.filter(o => o.tief), { id: 'schlote', name: 'Heiße Quellen', note: 'Schwarze Raucher in 55 Metern Tiefe', x: -246, y: -2736, yaw: 2.61, tief: [-48, -.10] }]);
const tiefPlan = () => [...(Basis.state === 2 ? [{ x: TBASIS.x, y: TBASIS.y, icon: 'maske', name: 'Tauchbasis', note: Dive.gear ? '' : 'Ausrüstung gratis', col: PLAN.way }] : []), ...tiefOrte().map(o => ({ x: o.x, y: o.y, icon: 'maske', name: o.name, note: o.note, col: PLAN.tief, tief: o }))];
function tiefHin(o) { hubClose(); if (RF.state !== 2) { toast('Das Meer wird noch geladen, einen Moment', 3); brauch('tief').then(() => { if (RF.state === 2 && !S.fading && !Hub.on) tiefHin(o); }); return; } sndWarp(); fade(() => tauchReise(o), 420); }
// names of what lies below
function tiefName(x, y) { if (Tief.z0 > 5) return 'Im See'; const n = (a, b, r) => Math.hypot(x - a, y - b) < r; return n(92, -624, 78) ? 'Korallenriff' : n(WRACK.x, WRACK.y, 60) ? 'Wrack der Aurora' : n(TEMPEL.x, TEMPEL.y, 75) ? 'Versunkener Tempel' : n(SCHLOTE.x, SCHLOTE.y, 60) ? 'Heiße Quellen' : (h => h > 60 ? 'Tiefsee' : h > 6 && h < 27 && vnoise(x * .0075 + 55, y * .0075 + 3) > .66 ? 'Tangwald' : h > 25 ? 'Offenes Meer' : 'Unter Wasser')(Tief.z0 - tiefZ(x, y)); }
