// Game state, controls, camera, missions and the main loop.
'use strict';
const $ = id => document.getElementById(id);
const STREET_X = ['Westring', 'Lumengasse', 'Kanalkai West', 'Kanalkai Ost', 'Meridianallee', 'Äthergasse', 'Sternwartestraße', 'Färbergasse', 'Ostring'];
const STREET_Y = ['Seepromenade', 'Fischergasse', 'Zenitstraße', 'Glasmachergasse', 'Ringplatzstraße', 'Linsengasse', 'Polarstraße', 'Uhrmachergasse', 'Nordring'];
const S = { mode: 'title', x: 73.8, y: -428.4, z: .15, vz: 0, yaw: -1.08, pitch: .03, car: null, credits: 0, mine: null, cam: 0, lookY: 0, lookP: 0, lookT: 0, bob: 0, time: 0, paused: false, fov: 1, way: null, spd: 0, vx: 0, vy: 0, thr: 0, brk: 0 };
const In = { mx: 0, my: 0, dx: 0, dy: 0, gas: 0, brake: 0, steer: 0, arrow: 0, boost: false, hand: false, jump: false, run: false, up: 0, keys: {} };
const Save = { get(k, d) { try { const v = localStorage.getItem('stadt12034.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('stadt12034.' + k, JSON.stringify(v)); } catch (e) { /* storage may be blocked */ } } };

// ---------------------------------------------------------------- where am I
function streetAt(x, y) {
  let best = 1e9, n = ''; for (let i = 0; i < 9; i++) { const d = Math.abs(x - XR[i]) - HW[XT[i]] - SWK[XT[i]]; if (d < best && d < 3 && y > -432 && y < 472) { best = d; n = STREET_X[i]; } const e = Math.abs(y - YR[i]) - HW[YT[i]] - SWK[YT[i]]; if (e < best && e < 3 && x > -492 && x < 492) { best = e; n = STREET_Y[i]; } }
  if (n) return n; if (x > 0 && x < 120 && y > 10 && y < 120) return 'Ringplatz'; if (y < -460) return 'Strand'; if (x > -250 && x < -130) return 'Kanalpark'; if (y < -425) return 'Seepromenade'; if (x > 0 && x < 120 && y < -310 && y > -420) return 'Fischmarkt'; return '';
}
const onRoad = (x, y) => groundZ(x, y) < .01;

// ---------------------------------------------------------------- vehicles the player can use
function nearestCar() {
  let b = null, bd = 3.4; const gx = Math.floor((S.x + HALF) / CELL), gy = Math.floor((S.y + HALF) / CELL), test = c => { if (!c.model || c.chase) return; const i = W.carInfo[c.model], f = fwdOf(c.h), rx = S.x - c.x, ry = S.y - c.y, al = clamp(rx * f[0] + ry * f[1], i.back, i.hl), d = Math.hypot(rx - f[0] * al, ry - f[1] * al) - i.hw; if (d < bd && Math.abs(c.v || 0) < 1.2) { bd = d; b = c; } };
  for (let y = gy - 1; y <= gy + 1; y++) for (let x = gx - 1; x <= gx + 1; x++) if (x >= 0 && y >= 0 && x < CN && y < CN) W.parkCell[y * CN + x].forEach(test);
  Cars.list.forEach(test); for (const p of Planes) { if (p.ai) continue; const s = p.plane, f = fwdOf(p.h), rx = S.x - p.x, ry = S.y - p.y, al = clamp(rx * f[0] + ry * f[1], -s.len * .5, s.len * .45), d = Math.hypot(rx - f[0] * al, ry - f[1] * al) - s.r; if (d < 3.4 && d < bd + 1) { bd = d; b = p; } }
  for (const g of Gliders) { const d = Math.hypot(S.x - g.x, S.y - g.y); if (d < (g.ufo ? 8.4 : 4.2) && Math.abs(S.z - g.z) < 3 && (!g.ufo || Ufo.state === 2)) { b = g; break; } } return b;
}
const Gliders = [{ x: 78, y: 28, z: .15, h: 0, glide: true, col: 0 }, { x: -224, y: -70, z: .15, h: 0, glide: true, col: 7 }, { x: 250, y: -443, z: .15, h: 1.57, glide: true, col: 9 }, { x: -30, y: 440, z: .15, h: 3.1, glide: true, col: 4 }];

Gliders.forEach(g => { g.fly = .22; });
function enter(c) { fadeOn(() => board(c)); }
const HINT = { bike: ['Mit den Pfeilen legst du dich in die Kurve', 'Links ziehen und du legst dich in die Kurve', 'W Gas, S Bremse, A und D legen dich in die Kurve'], drive: ['Pfeile lenken, rechts Gas und Bremse', 'Links ziehen zum Lenken, rechts Gas und Bremse', 'W Gas, S Bremse, A und D lenken, E aussteigen'], hover: ['Rechts steigen und sinken, Gas geben und losfliegen', 'Rechts steigen und sinken, Gas geben und losfliegen', 'Leertaste steigen, C sinken, W Schub, A und D drehen, E landen'], fly: ['Gas geben, dann mit den Pfeilen rechts steigen und sinken', 'Gas geben, dann mit den Pfeilen rechts steigen und sinken', 'W Schub, Leertaste steigen, C sinken, A und D drehen'], rocket: ['„Rakete“ gibt Schub, „Fliegen“ hebt ab', '„Rakete“ gibt Schub, „Fliegen“ hebt ab', 'Umschalt zündet die Rakete, G hebt ab'] };
function hint(k) { const h = 'hint2.' + k; if (Save.get(h, 0)) return; Save.set(h, 1); toast(HINT[k][TOUCH ? (Opt.arrows ? 0 : 1) : 2], 5); }
function board(c) { // takes the seat; called while the picture is dark
  if (c.plane) boardPlane(c);
  else if (c.glide) { S.mode = 'fly'; Object.assign(c, { fly: c.fly || 0, v: 0, vl: 0, vz: 0, yr: 0, z: 0, pitch: 0, roll: 0, state: 2 }); c.fly = Math.max(c.fly, c.ufo ? groundZ(c.x, c.y) + .02 : .37); if (c.ufo) { c.legs = true; Own.has.ufo = 1; Save.set('own', Own.has); } c.rot = carRot(c.h, 0, 0); }
  else {
    if (c.parked) { const l = W.parkCell[c.cell]; l.splice(l.indexOf(c), 1); c.parked = false; Cars.list.push(c); R.shKey = ''; }
    if (c.npc) { lawSeen(c); const f = fwdOf(c.h), i = W.carInfo[c.model]; Men.list.push({ kind: Math.floor(Math.random() * 3), seed: Math.random(), hs: 1, sp: 1.4, x: c.x - Math.cos(c.h) * -(i.hw + 1.3), y: c.y - Math.sin(c.h) * -(i.hw + 1.3), i: 4, j: 4, e: 0, dir: 1, off: 2, ring: blockRing(4, 4, 2), mode: 'walk', h: c.h, ph: 0, stop: 0, tx: c.x + f[0] * 30, ty: c.y + f[1] * 30, corner: 0 }); }
    c.npc = false; c.piece = null; c.mine = true; c.loose = 0; c.phys = false; physInit(c); if (SPEC[c.model].boost) { c.fuel = 1; c.boost = 0; } S.mode = 'drive'; if (Cars.list.filter(q => q.left && !q.own).length > 5) { const o = Cars.list.find(q => q.left && !q.own && q !== c); if (o) Cars.list.splice(Cars.list.indexOf(o), 1); } c.left = false;
  }
  if (c.model) { c.hover = c.land = false; c.fly = 0; } if (isBike(c)) { Object.assign(c, { down: false, dn: 0, stand: false, lean: 0, pp: 0, dz: 0, steer: 0, sa: 0, v: 0 }); Moto.down.delete(c); c.rot = carRot(c.h, 0, 0); }
  S.car = c; S.x = c.x; S.y = c.y; S.lookY = S.lookP = 0; S.cam = 0; sndDoor(); hud(); R.cubeInit = false; Job.route = null; hint(isBike(c) ? 'bike' : S.mode); if (S.mode === 'drive' && c.model && SPEC[c.model].boost) hint('rocket');
}
function parkFlyer(c) { if (c.boat) { boatRest(c); return; } c.z = groundZ(c.x, c.y); c.fly = c.plane ? 0 : .22; c.v = c.vz = 0; c.state = 0; c.pitch = c.roll = 0; c.rot = null; }
function leave() {
  const c = S.car; if (!c || S.fading) return; if (c.boat) { boatOut(); return; } if (S.mode === 'space' && Sp.stage === 'pad') { fade(() => { S.car = null; S.mode = 'walk'; S.x = RAMP.x + 10; S.y = RAMP.y - 9; S.z = groundZ(S.x, S.y); S.yaw = 1.2; S.pitch = .3; sndDoor(); hud(); R.cubeInit = false; }); return; } if (c.hover) { c.land = c.out = true; c.lift = 0; toast('Das Auto landet, dann steigst du aus.'); return; } if (S.mode === 'space') { toast('Hier draußen ist keine Luft. Erst andocken oder landen.'); return; } if (Math.abs(c.v) > 3 || ((c.glide || c.plane) && c.fly > 1.2)) { toast(c.glide || c.plane ? 'Erst landen, dann aussteigen' : 'Erst anhalten, dann aussteigen'); return; }
  fade(() => {
    const hw = c.plane ? c.plane.door : c.ufo ? 4.9 : c.glide ? 1.7 : c.rover ? 1.1 : W.carInfo[c.model].hw; for (const s of [-1, 1]) { const o = c.plane ? c.plane.doorY : 0, p = { x: c.x + Math.cos(c.h) * s * (hw + .75) - Math.sin(c.h) * o, y: c.y + Math.sin(c.h) * s * (hw + .75) + Math.cos(c.h) * o }, q = { ...p }; const hit = collide(q, .34, .5); if (!hit || s === 1) { S.x = q.x; S.y = q.y; break; } }
    S.yaw = c.h + S.lookY; S.pitch = 0; S.z = groundZ(S.x, S.y); S.vz = 0; S.vx = S.vy = 0; if (c.glide || c.plane) parkFlyer(c); else { c.v = c.vl = c.yr = 0; c.mine = false; c.left = true; c.state = 0; c.steer = 0; c.boost = 0; if (isBike(c)) { c.stand = true; c.lean = c.pp = c.dz = 0; c.steer = .45; c.rot = carRot(c.h, c.gp || 0, -.19); } } S.car = null; S.mode = 'walk'; sndDoor(); hud(); R.cubeInit = false; Job.route = null;
  });
}

// ---------------------------------------------------------------- one simulation step
const eyeH = 1.68;
function stepWalk(dt) {
  S.yaw -= In.dx * .0042; S.pitch = clamp(S.pitch - In.dy * .0036, -1.35, 1.35); const k = In.keys; let mx = In.mx + (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), my = In.my + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; } const mag = Math.min(1, m), run = In.run || k.ShiftLeft || k.ShiftRight || (TOUCH && mag > .93), sp = run ? 6.2 : 2.9;
  const f = fwdOf(S.yaw), r = [Math.cos(S.yaw), Math.sin(S.yaw)], tx = (f[0] * my + r[0] * mx) * sp, ty = (f[1] * my + r[1] * mx) * sp, a = 1 - Math.exp(-dt * (S.air ? 2 : 11)); S.vx = lerp(S.vx || 0, tx, a); S.vy = lerp(S.vy || 0, ty, a); const p = { x: S.x + S.vx * dt, y: S.y + S.vy * dt }; collide(p, .32, S.z + .3);
  for (const c of nearCars(S.x, S.y, 8)) { const i = W.carInfo[c.model], q = fwdOf(c.h), al = clamp((p.x - c.x) * q[0] + (p.y - c.y) * q[1], i.back + .8, i.hl - .8), dx = p.x - c.x - q[0] * al, dy = p.y - c.y - q[1] * al, d = Math.hypot(dx, dy), n = i.hw + .30; if (d < n && d > .001) { p.x += dx / d * (n - d); p.y += dy / d * (n - d); } }
  for (const o of Men.list) { const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy); if (d < .55 && d > .001) { p.x += dx / d * (.55 - d); p.y += dy / d * (.55 - d); } }
  const moon = R.space === 'moon'; if (moon) shipHit(p, .3); else if (Ufo.hall) hallHit(p, .32); confine(p, S.x, S.y, -526); S.x = p.x; S.y = p.y; const g = groundZ(S.x, S.y); if ((In.jump || k.Space) && !S.air) { S.vz = moon ? 3.5 : 4.6; S.air = true; } In.jump = false; if (S.air) { S.vz -= (moon ? 1.62 : 12.5) * dt; S.z += S.vz * dt; if (S.z <= g && S.vz < 0) { S.z = g; S.air = false; sndStep(true); } } else S.z = lerp(S.z, g, 1 - Math.exp(-dt * 14));
  const v = Math.hypot(S.vx, S.vy); if (!S.air && v > .4) { const b = S.bob; S.bob += v * dt * (run ? .92 : 1.28); if (Math.floor(b * 1) !== Math.floor(S.bob * 1)) { sndStep(run); if (moon) { const q = Math.floor(S.bob) % 2 ? .13 : -.13, L = Sp.tracks; L.push([S.x + r[0] * q, S.y + r[1] * q, f[0], f[1]]); if (L.length > 48) L.shift(); } } } S.spd = v;
}
// keeps people and cars on the land: the city with its beach or one of the extra parts
function confine(p, ox, oy, m) { const ok = (x, y) => Math.abs(x) <= 508 && y >= m && y <= 490 || Lands.some(f => f(x, y)); if (ok(p.x, p.y)) return; if (p.v) p.v *= .9; if (ok(p.x, oy)) p.y = oy; else if (ok(ox, p.y)) p.x = ox; else if (ok(ox, oy)) { p.x = ox; p.y = oy; } else { p.x = clamp(p.x, -508, 508); p.y = clamp(p.y, m, 490); } }
function nearCars(x, y, r) { const o = [], gx = Math.floor((x + HALF) / CELL), gy = Math.floor((y + HALF) / CELL); for (let b = gy - 1; b <= gy + 1; b++) for (let a = gx - 1; a <= gx + 1; a++) if (a >= 0 && b >= 0 && a < CN && b < CN) for (const c of W.parkCell[b * CN + a]) if (Math.abs(c.x - x) < r && Math.abs(c.y - y) < r) o.push(c); for (const c of Cars.list) if (c !== S.car && Math.abs(c.x - x) < r && Math.abs(c.y - y) < r) o.push(c); return o; }

const LooseL = [];
// rocket: never runs dry, neither on the road nor in the air
function burn(c, dt) { const k = In.keys, on = !!(In.boost || k.ShiftLeft || k.ShiftRight); if (on && !(c.boost > .05)) sndBoost(); c.boost = lerp(c.boost || 0, on ? 1 : 0, 1 - Math.exp(-dt * (on ? 9 : 5))); c.fuel = 1; c.burns = on; if (on) S.shake = Math.max(S.shake || 0, .10 + .05 * c.boost); return c.boost; }
function stepDrive(dt) {
  const c = S.car, k = In.keys, key = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0), inp = { throttle: clamp(In.gas + (k.KeyW || k.ArrowUp ? 1 : 0), 0, 1), brake: clamp(In.brake + (k.KeyS || k.ArrowDown ? 1 : 0), 0, 1), steer: clamp(In.steer + In.arrow + key, -1, 1), hand: In.hand || !!k.Space, boost: 0 };
  // let go of the arrows and the car lines up with the street again
  if (!inp.steer && c.v > 3 && !inp.hand && (TOUCH ? Opt.arrows : true)) { const ax = Math.round(c.h / (Math.PI / 2)) * Math.PI / 2, e = angDiff(ax, c.h), q = Math.abs(e); if (q < .30 && !In.pad) inp.steer = clamp((e * 2.4 - c.yr * .35) * (TOUCH ? 1 : .5) / Math.sqrt(steerK()), -.5, .5) * sstep(.30, .20, q); }
  if (c.fuel !== undefined) { inp.boost = burn(c, dt); if (c.burns) inp.throttle = 1; } dmgDrive(c, inp);
  S.thr = inp.throttle; S.brk = inp.brake; const n = Math.max(1, Math.ceil(dt / .0085), Math.ceil(Math.abs(c.v) * dt / .9)); let hit = 0, way = 0; for (let i = 0; i < n; i++) { carStep(c, inp, dt / n); way += Math.abs(c.v) * dt / n; if (way > .8 && i < n - 1) { way = 0; hit = Math.max(hit, carWalls(c)); } } // at full thrust nothing is skipped
  hit = Math.max(hit, carWalls(c)); let hc = 0; for (const o of nearCars(c.x, c.y, 13)) { const q = carCar(c, o); hc = Math.max(hc, q); if (q > 2) lawHit(o, q); if (q && o.parked && !LooseL.includes(o)) LooseL.push(o); } const im = Math.max(hit, hc); if (im > 1.2 && S.time > (S.hitT || 0)) { sndCrash(im); S.shake = Math.min(.5, im * .035); S.hitT = S.time + .35; jobBump(im); }
  carGround(c, dt); peopleClear(c); confine(c, S.x, S.y, -522); c.state = (inp.brake > .05 && c.v > .3 ? 1 : 0) | (R.preset === 2 ? 2 : 0) | (inp.hand ? 1 : 0); S.x = c.x; S.y = c.y; S.z = c.z; Stats.odo += Math.abs(c.v) * dt; look(dt, Math.abs(c.v) > 2);
}
function look(dt, centre) { if (In.dx || In.dy) { S.lookY = clamp(S.lookY - In.dx * .0045, -2.7, 2.7); S.lookP = clamp(S.lookP - In.dy * .0036, -.9, .7); S.lookT = S.time + 1.1; } else if (centre && S.time > S.lookT && !In.looking) { const k = Math.exp(-dt * 3.2); S.lookY *= k; S.lookP *= k; } }
function stepFly(dt) {
  const c = S.car, k = In.keys, th = clamp(In.gas - In.brake + In.my + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1), st = clamp(In.steer + In.arrow - In.mx + (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0), -1, 1), up = clamp(In.up + (k.Space ? 1 : 0) - (k.ShiftLeft || k.KeyC ? 1 : 0), -1, 1);
  c.v += (th * 17 - c.v * .30 - Math.sign(c.v) * .2) * dt; if (!th && Math.abs(c.v) < .15) c.v = 0; if (c.v < -9) c.v = -9; c.yr = lerp(c.yr, st * 1.15 * Math.sqrt(steerK()) / (1 + Math.abs(c.v) * .012), 1 - Math.exp(-dt * 4)); c.h += c.yr * dt; c.vz = lerp(c.vz, up * 13, 1 - Math.exp(-dt * 2.6)); const f = fwdOf(c.h); c.vl = lerp(c.vl, -c.yr * c.v * .22, 1 - Math.exp(-dt * 3)); c.x += (f[0] * c.v - Math.cos(c.h) * c.vl) * dt; c.y += (f[1] * c.v - Math.sin(c.h) * c.vl) * dt; const g = groundZ(c.x, c.y); c.fly = clamp(c.fly + c.vz * dt, g + .22, 330); if (c.fly <= g + .23 && c.vz < 0) c.vz = 0;
  const p = { x: c.x, y: c.y }, n = collide(p, 2.1, c.fly); if (n) { const v = [f[0] * c.v, f[1] * c.v], q = v[0] * n[0] + v[1] * n[1]; c.x = p.x; c.y = p.y; if (q < 0) { if (-q > 3 && S.time > (S.hitT || 0)) { sndCrash(-q); S.shake = .3; S.hitT = S.time + .4; } c.v *= .3; } }
  c.x = clamp(c.x, -1300, 1300); c.y = clamp(c.y, -1650, 820); c.z = 0; c.pitch = lerp(c.pitch, -th * .10 + c.vz * .006, 1 - Math.exp(-dt * 2.2)); c.roll = lerp(c.roll, -c.yr * c.v * .012, 1 - Math.exp(-dt * 3)); c.dz = Math.sin(S.time * 1.6) * .03; c.rot = carRot(c.h, c.pitch, c.roll); S.thr = Math.abs(th); S.x = c.x; S.y = c.y; S.z = c.fly; look(dt, Math.abs(c.v) > 3);
}

// ---------------------------------------------------------------- camera
function camera(dt) {
  const asp = R.w / R.h, land = asp > 1.05; let p, yaw, pit, roll = 0, fov; R.rush = 0; S.shake = (S.shake || 0) * Math.exp(-dt * 6); const sh = S.shake * Math.sin(S.time * 61);
  if (Show.on) return Show.view(dt);
  if (S.mode === 'title') { const t = S.time * .035; p = [-190 + Math.sin(t * .8) * 6, -330 + (t * 60) % 560, 26]; yaw = -.10 + Math.sin(t) * .10; pit = -.02; fov = land ? .90 : 1.15; return axes(p, yaw, pit, 0, fov); }
  if (S.mode === 'walk') { p = [S.x, S.y, S.z + eyeH + Math.abs(Math.sin(S.bob * Math.PI)) * .045 * Math.min(1, S.spd / 3)]; return axes(p, S.yaw + Math.sin(S.bob * Math.PI) * .0016, S.pitch, 0, (land ? .98 : 1.28) + (S.spd > 4 ? .03 : 0)); }
  if (S.mode === 'fall') return fallCam(land); if (S.mode === 'float') return axes([S.x, S.y, S.z], S.yaw, S.pitch, 0, land ? 1.02 : 1.3); if (S.mode === 'space' && S.cam === 1) return spaceCam(dt);
  if (S.car.ufo && !S.cam) return ufoCam(dt); if (S.car.boat) return boatCam(dt); if (S.car.rover) { const c = S.car, m = c.rot, e = S.cam ? null : [-.36, -.30, 1.74 + sh * .03], cy = Math.cos(S.lookY), sy = Math.sin(S.lookY), lp = S.lookP - .10, l = [-sy * Math.cos(lp), cy * Math.cos(lp), Math.sin(lp)], f = norm3([0, 1, 2].map(i => m[i * 3] * l[0] + m[i * 3 + 1] * l[1] + m[i * 3 + 2] * l[2])); if (e) return { p: [0, 1, 2].map(i => [c.x, c.y, c.z][i] + m[i * 3] * e[0] + m[i * 3 + 1] * e[1] + m[i * 3 + 2] * e[2]), f, ...axisOf(f, [m[2], m[5], m[8]]), fovy: (land ? .96 : 1.28) }; S.cy = S.cy === undefined ? c.h : S.cy + angDiff(c.h, S.cy) * (1 - Math.exp(-dt * 2.6)); const a = S.cy + S.lookY, p = [c.x + Math.sin(a) * 7.4, c.y - Math.cos(a) * 7.4, 0]; p[2] = Math.max(c.z + 2.9, moonZ(p[0], p[1]) + .8); const g = norm3([c.x - p[0], c.y - p[1], c.z + 1.2 - p[2] + S.lookP * 6]); return { p, f: g, ...axisOf(g, [0, 0, 1]), fovy: land ? .92 : 1.25 }; }
  const c = S.car, m = c.rot, fly = c.glide || c.plane; fov = (land ? .90 : 1.30) + Math.min(.14, Math.abs(c.v) * (c.plane ? .0007 : .0028)) + (c.boost || 0) * .16; if (c.model && SPEC[c.model].vmax) { const q = sstep(48, 214, Math.abs(c.v)); fov += q * .15; R.rush = q * (S.cam ? 1 : .5) * Math.max(0, Math.cos(S.lookY)); } // 800 km/h
  if (S.cam === 1) { // outside view
    S.cy = S.cy === undefined ? c.h : S.cy + angDiff(c.h, S.cy) * (1 - Math.exp(-dt * 3.4)); yaw = S.cy + S.lookY; pit = -.17 + S.lookP * .7; const d = c.plane ? c.plane.len * .95 + 4 : c.ufo ? 17 : fly ? 9.5 : Math.min(13, (W.carInfo[c.model].hl - W.carInfo[c.model].back) * 1.15 + 2.1) + (c.chute || 0) * 6.2, z = (c.z || 0) + (c.fly || 0) + (c.plane ? c.plane.base + 1.2 : c.ufo ? 4.2 : 1.35); const f = [-Math.sin(yaw) * Math.cos(pit), Math.cos(yaw) * Math.cos(pit), Math.sin(pit)]; let q = d; for (let s = 1; s <= d; s += .4) { const t = { x: c.x - f[0] * s, y: c.y - f[1] * s }; if (collide(t, .25, z - f[2] * s)) { q = Math.max(1.5, s - .4); break; } } return axes([c.x - f[0] * q, c.y - f[1] * q, Math.max(.35, z - f[2] * q + .25)], yaw, pit, 0, fov);
  }
  if (isBike(c)) return bikeCam(dt, land, fov); S.cy = c.h; const inf = c.plane || (fly ? W.carInfo.sport : W.carInfo[c.model]), hx = clamp((c.ay || 0) * -.0022, -.04, .04), e = [inf.eye[0] + hx, inf.eye[1] + .02 - clamp((c.ax || 0) * .004, -.04, .04), inf.eye[2] + .012 + sh * .03], z = (c.z || 0) + (c.dz || 0) + (c.fly || 0); p = [c.x + m[0] * e[0] + m[1] * e[1] + m[2] * e[2], c.y + m[3] * e[0] + m[4] * e[1] + m[5] * e[2], z + m[6] * e[0] + m[7] * e[1] + m[8] * e[2]];
  const cy = Math.cos(S.lookY), sy = Math.sin(S.lookY), lp = S.lookP - (c.plane ? .085 : land ? .035 : .03), cp = Math.cos(lp), sp = Math.sin(lp), l = [-sy * cp, cy * cp, sp], f = [0, 1, 2].map(i => m[i * 3] * l[0] + m[i * 3 + 1] * l[1] + m[i * 3 + 2] * l[2]), up = [m[2], m[5], m[8]], r = norm3(cross3(f, up)), u = cross3(r, f); return { p, f: norm3(f), r, u, fovy: fov, inside: true };
}
function axes(p, yaw, pit, roll, fovy) { const f = [-Math.sin(yaw) * Math.cos(pit), Math.cos(yaw) * Math.cos(pit), Math.sin(pit)], r = norm3(cross3(f, [0, 0, 1])), u = cross3(r, f); return { p, f, r, u, fovy }; }

// exhaust of the rocket car: white-hot core, orange tail, both flicker
function flame(c, b, add) {
  const i = W.carInfo[c.model], m = c.rot, k = [5, 7, .5][R.preset] * b, at = (a, q, z) => [c.x + m[0] * a + m[1] * q + m[2] * z, c.y + m[3] * a + m[4] * q + m[5] * z, (c.z || 0) + (c.fly || 0) + m[6] * a + m[7] * q + m[8] * z], fl = .85 + .15 * Math.sin(S.time * 97) + .1 * Math.sin(S.time * 61 + 1);
  for (const a of i.jets || [[-.28, .62], [.28, .62]]) for (let q = 0; q < 12; q++) { const t = q / 11, p = at(a[0] + Math.sin(S.time * 80 + q) * .02 * t, (i.jy || i.back - .02) - t * 3.1 * b * fl, a[1]), h = Math.exp(-t * 3.2); add(p[0], p[1], p[2], (.55 + t * .75) * (.8 + .2 * fl), [k * (.35 + .65 * h), k * (.13 + .67 * h * h), k * (.03 + .8 * h * h * h)]); }
  if (c.fly > 1) return; const g = at(0, i.back - 1.6, 0); add(g[0], g[1], .06, 3.6 * fl, [k * .05, k * .022, k * .006], true);
}

// ---------------------------------------------------------------- lights at night
const GL = new Float32Array(8 * 900);
function glows(P, cam) {
  let n = 0; const add = (x, y, z, r, c, flat) => { if (n >= 890) return; GL.set([x, y, z, r, c[0], c[1], c[2], flat ? 1 : 0], n * 8); n++; };
  rocketGlow(add); siteGlow(add); torGlow(cam, add); ufoGlow(cam, add); if (S.car && S.car.model && S.car.boost > .02 && S.cam) flame(S.car, S.car.boost, add); portGlows(cam, add); seaGlows(cam, add); crashGlows(cam, add); if (R.preset !== 2) return GL.subarray(0, n * 8);
  for (const c of Cars.list) { const d = Math.hypot(c.x - cam[0], c.y - cam[1]); if (d > 260 || c === S.car && !S.cam) continue; if (!(c.state & 2)) continue; const i = W.carInfo[c.model], m = c.rot, at = (a, b, z) => [c.x + m[0] * a + m[1] * b, c.y + m[3] * a + m[4] * b, z + (c.fly || 0)], to = (cam[0] - c.x) * m[1] + (cam[1] - c.y) * m[4]; for (const s of i.bike ? [0] : [-.72, .72]) { const a = s * i.hw; if (c.dmg && c.dmg.lamp >> ((to > 0 ? 0 : 2) + (s > 0 ? 1 : 0)) & 1) continue; if (to > 0) { const q = at(a, i.hl - .05, .66); add(q[0], q[1], q[2], .55 + d * .012, [.42, .40, .36]); } else { const q = at(a, i.back + .05, .82); add(q[0], q[1], q[2], .32 + d * .006, c.state & 1 ? [.40, .02, .01] : [.12, .006, .004]); } } if (c.fly > 1) continue; const q = at(0, i.hl + 4.2, .04); if (d < 130) add(q[0], q[1], .05 + (d > 40 ? .03 : 0), 4.4, [.020, .019, .016], true); }
  for (const k of ['lamp', 'lantern']) for (const e of W.inst[k].cells) { const mx = k === 'lamp' ? 330 : 150; if (Math.hypot(Math.max(0, Math.abs(cam[0] - (e.x0 + e.x1) / 2) - 30), Math.max(0, Math.abs(cam[1] - (e.y0 + e.y1) / 2) - 30)) > mx || !boxIn(P, (e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2, 4, 34, 34, 5)) continue; const D = W.inst[k].data; for (let i = e.a; i < e.a + e.n; i++) { const o = i * 16, l = k === 'lamp'; const x = D[o + 3] + (l ? D[o + 1] * 1.86 : 0), y = D[o + 7] + (l ? D[o + 5] * 1.86 : 0), z = D[o + 11] + (l ? 7.70 : 3.45); add(x, y, z, l ? .9 : .7, l ? [.085, .066, .042] : [.055, .038, .020]); } }
  for (const a of Air) if (Math.hypot(a.x - cam[0], a.y - cam[1]) < 700) { add(a.x, a.y, a.z + .3, 2.2, [.05, .10, .14]); }
  return GL.subarray(0, n * 8);
}

// contact shadows: x y z heading, half width, half length, strength, corner radius
const BL = new Float32Array(8 * 400);
function blobs(P, cam) {
  let n = 0; const add = (x, y, z, h, w, l, k, r) => { if (n < 398) { BL.set([x, y, z, h, w, l, k, r], n * 8); n++; } }, car = c => { const d = Math.hypot(c.x - cam[0], c.y - cam[1]); if (d > 75 || !boxIn(P, c.x, c.y, .3, 4, 4, .6)) return; const i = W.carInfo[c.model], m = (i.hl + i.back) / 2, f = fwdOf(c.h); if (c.hover) { const F = floorAt(c.x, c.y, c.fly), h = c.fly - F.z; if (h < 9) add(c.x + f[0] * m, c.y + f[1] * m, F.z + .022, c.h, i.hw, (i.hl - i.back) / 2, .8 * (1 - h / 9), .5 + h * .12); return; } add(c.x + f[0] * m, c.y + f[1] * m, (c.z || 0) + .022, c.h, i.hw - .04, (i.hl - i.back) / 2 - .06, .80 * sstep(75, 50, d), .5); };
  const gx = Math.floor((cam[0] + HALF) / CELL), gy = Math.floor((cam[1] + HALF) / CELL); if (cam[2] < 60) for (let b = gy - 1; b <= gy + 1; b++) for (let a = gx - 1; a <= gx + 1; a++) if (a >= 0 && b >= 0 && a < CN && b < CN) W.parkCell[b * CN + a].forEach(car);
  Cars.list.forEach(car); if (Show.car && !Show.car.glide && !Show.car.sea) car(Show.car); for (const g of Gliders) { const h = g.fly || 0; if (g.ufo) { const z = (g === S.car ? groundZ(g.x, g.y) : g.z); if (h - (g === S.car ? z : 0) < 9 && Math.hypot(g.x - cam[0], g.y - cam[1]) < 120) add(g.x, g.y, z + .022, g.h, 3.2, 3.2, .62 * clamp(1 - (h - (g === S.car ? z : 0)) / 9, 0, 1), 3.2); continue; } if (h < 6 && Math.hypot(g.x - cam[0], g.y - cam[1]) < 70) add(g.x, g.y, (g === S.car ? groundZ(g.x, g.y) : g.z) + .022, g.h, .95, 2.2, .6 * (1 - h / 6), .5); }
  for (const l of [Men.list, Men.seats]) for (const m of l) if (Math.abs(m.x - cam[0]) < 32 && Math.abs(m.y - cam[1]) < 32) add(m.x, m.y, l === Men.seats ? (m.gz === undefined ? .165 : m.gz + .03) : m.zz + .016, m.h, .20, .20, .5, .2);
  seaBlobs(cam, add); return BL.subarray(0, n * 8);
}

// ---------------------------------------------------------------- main loop
let last = 0, acc = 0, slow = 0, fast = 0, ftime = 16; const Obs = [];
// a seat without a vehicle must never happen; if it does, stand in the street again instead of freezing
function noSeat() { if (S.car || S.mode !== 'drive' && S.mode !== 'fly' && S.mode !== 'space') return; Guard.hit(new Error('Kein Fahrzeug in ' + S.mode), 'Sitz'); const up = !!R.space || S.mode === 'space'; if (up) spaceLeave(); S.mode = 'walk'; if (up || !isFinite(S.x + S.y)) goTo(9.6, 23, 0); else S.z = groundZ(S.x, S.y); hud(); }
function simulate(dt) {
  noSeat();
  S.time += dt; R.time = (R.time || 0) + dt; if (S.mode === 'walk') stepWalk(dt); else if (S.mode === 'drive') S.car.boat ? stepBoat(dt) : S.car.rover ? stepRover(dt) : isBike(S.car) ? stepBike(dt) : stepDrive(dt); else if (S.mode === 'fall') stepFall(dt); else if (S.mode === 'float') stepFloat(dt); else if (S.mode === 'fly') S.car.plane ? stepPlane(dt) : S.car.hover ? stepHover(dt) : S.car.ufo ? stepUfo(dt) : stepFly(dt); else if (S.mode === 'space') stepSpace(dt); In.dx = In.dy = 0;
  if (R.space) { if (S.mode === 'walk') { puffStep(dt); hallStep(dt); } ufoStep(dt); return; } if (Sp.puffs.length && S.mode !== 'space') puffStep(dt);
  if (Port.state === 2 && S.mode !== 'space') airTraffic(dt); siteStep(dt); torStep(); seaStep(dt);
  const v = S.car && !S.car.glide && !S.car.plane ? velOf(S.car) : [S.vx || 0, S.vy || 0]; Obs.length = 0; if (S.mode !== 'title') { if (S.car && !S.car.glide && !S.car.plane) { const f = fwdOf(S.car.h); if (!(S.car.fly > 2.2)) for (const [o, r] of circ(S.car)) Obs.push({ x: S.car.x + f[0] * o, y: S.car.y + f[1] * o, r, vx: v[0], vy: v[1], st: Math.abs(S.car.v) < .5, me: true }); } else if (!S.car && onRoad(S.x, S.y)) Obs.push({ x: S.x, y: S.y, r: .6, vx: v[0], vy: v[1], me: true }); } for (const m of Men.list) if (m.mode === 'cross' || onRoad(m.x, m.y)) Obs.push({ x: m.x, y: m.y, r: .45, vx: 0, vy: 0 }); for (const c of Cars.list) if (c.left) { const f = fwdOf(c.h); for (const [o, r] of circ(c)) Obs.push({ x: c.x + f[0] * o, y: c.y + f[1] * o, r, vx: 0, vy: 0, st: true }); }
  const tx = S.mode === 'title' ? -190 : S.x, ty = S.mode === 'title' ? -100 : S.y; for (const c of Law.cops) { const f = fwdOf(c.h), w = velOf(c); for (const [o, r] of circ(c)) Obs.push({ x: c.x + f[0] * o, y: c.y + f[1] * o, r, vx: w[0], vy: w[1] }); } trafficStep(dt, tx, ty, Obs); lawStep(dt); peopleStep(dt, tx, ty, Cars.list, S.mode === 'walk'); airStep(dt); railStep();
  for (let i = LooseL.length - 1; i >= 0; i--) { const c = LooseL[i]; carLoose(c, dt); R.shKey = ''; if (c.loose <= 0) { LooseL.splice(i, 1); const n = cellOf(c.x, c.y); if (n !== c.cell) { const l = W.parkCell[c.cell]; l.splice(l.indexOf(c), 1); c.cell = n; W.parkCell[n].push(c); } } }
  if (Moto.down.size) bikesDown(dt); if (Wreck.cars.size || Wreck.bits.length || Wreck.sparks.length || Wreck.alarm) crashStep(dt);
  if (S.mode !== 'title' && S.mode !== 'space') jobStep(dt);
}
function drivers(cam) { Men.drivers = []; seaRiders(cam); for (const c of Cars.list) { if (isBike(c)) { if ((c.npc && c.piece || c === S.car) && c.rot && Math.hypot(c.x - cam[0], c.y - cam[1]) < 130) { const q = riderAt(c, c === S.car && !S.cam); if (q) Men.drivers.push(q); } continue; } if (!c.npc && !c.chase) continue; const d = Math.hypot(c.x - cam[0], c.y - cam[1]); if (d > 45) continue; const i = W.carInfo[c.model], m = c.rot, k = c.id % 3, q = Men.sit[k], a = i.seat, b = i.eye[1] - q[1], z = i.eye[2] - q[2]; Men.drivers.push({ x: c.x + m[0] * a + m[1] * b + m[2] * z, y: c.y + m[3] * a + m[4] * b + m[5] * z, z: (c.z || 0) + z, h: c.h, kind: k, seed: (c.id * .377) % 1, hs: 1, clip: 3, ph: 0 }); } }
const hooks = {
  film: (vp, cam) => torFilm(vp, cam),
  dyn(P, cam, shadow, cube) { const own = S.car && !S.car.glide && !S.car.plane && S.cam === 0 && !shadow ? S.car : null; queueCars(P, cam, shadow, cube, own); if (!cube && S.car && S.car.chute > .05) chuteQueue(S.car, Math.hypot(S.car.x - cam[0], S.car.y - cam[1])); if (Show.car && !cube) { const q = Show.car; if (q.sea) seaShow(q); else if (q.ufo) queueUfo(q, q.x, q.y, q.z, q.rot, 5, false, shadow, true); else if (q.glide) queueFlyer(q, q.z + q.fly, PAINT[q.col], 1); else queueCar(q, cube ? 2 : 0); } for (const g of Gliders) { if (g.ufo) { const z = g.z + (g.fly || 0) + (g.dz || 0), d = Math.hypot(g.x - cam[0], g.y - cam[1], z - cam[2]), me = g === S.car && !S.cam && !shadow; if (cube && g === S.car || d > (shadow ? 140 : cube ? 160 : 2600) || !me && !boxIn(P, g.x, g.y, z + 2, 6, 6, 4)) continue; queueUfo(g, g.x, g.y, z, g.rot || (g.rot = carRot(g.h, 0, 0)), me ? 2 : d, me, shadow, g !== S.car || g.legs); continue; } if (g === S.car && S.cam === 0 && !shadow) continue; const z = g.z + (g.fly || 0) + (g.dz || 0), d = Math.hypot(g.x - cam[0], g.y - cam[1]); if (d > 500 || !boxIn(P, g.x, g.y, z, 3, 3, 2)) continue; g.state = g === S.car ? 2 : 0; queueFlyer(g, z, PAINT[g.col], d); } if (!shadow) queueAir(P, cam); queueRail(P, cam); portQueue(P, cam, shadow, cube); seaQueue(P, cam, shadow, cube); if (!cube) { bitsQueue(P, cam, shadow); helmQueue(P, cam, shadow); } },
  cockpit: null, glows, blobs, cubePos: null
};
const Dash = { t: 0 };
function frame(now) {
  requestAnimationFrame(frame); if (!G.gl || R.lost || Boot.state !== 'ready') return; let dt = Math.min(.1, (now - last) / 1000 || .016); const raw = now - last; last = now; if (document.hidden) return; dt = Math.min(dt, .05); let ok = true; const part = (where, f) => { try { f(); } catch (e) { ok = false; Guard.hit(e, where); } };
  if (S.paused) { if (Show.on) part('Bild', () => { R.time += dt; adapt(raw); drawFrame(dt); }); return; }
  part('Ablauf', () => { pollInput(dt); simulate(dt); }); if (!ok && !Guard.run) part('Polizei', lawEnd); part('Bild', () => { adapt(raw); drawFrame(dt); }); part('Anzeige', () => ui(dt)); if (S.mode !== 'title') Boot.alive(now);
  Guard.run = ok ? 0 : Guard.run + 1; if (Guard.run > 150 && !R.lost) Boot.fail('Das Spiel ist hängen geblieben (' + Guard.last + ').');
}
function drawFrame(dt) {
  const v = camera(dt), c = S.car; if (Show.on) { hooks.cockpit = null; hooks.cubePos = [Show.spot.x, Show.spot.y, 1.35]; R.hl = 0; drivers(v.p); renderFrame(v, hooks, dt); return; } hooks.cockpit = v.inside ? (w, a, part) => c.plane ? deckDraw(c, w, a, part) : isBike(c) ? bikeDraw(c, w, a, part) : cockDraw(c, w, a, part, (c.steer || (c.yr || 0) * .3)) : null; hooks.cubePos = c ? [c.x, c.y, (c.z || 0) + (c.fly || 0) + (S.cam ? 1.9 : 1.35)] : null; drivers(v.p);
  if (c && R.preset === 2) { const f = fwdOf(c.h); R.hl = .62 * (c.dmg ? 1 - .5 * ((c.dmg.lamp & 1) + (c.dmg.lamp >> 1 & 1)) : 1); R.hlp = [c.x + f[0] * 1.9, c.y + f[1] * 1.9, (c.z || 0) + (c.fly || 0) + .72]; R.hld = norm3([f[0], f[1], c.glide ? -.35 : c.hover ? -.22 : -.045]); } else R.hl = 0;
  if (v.inside && S.time > Dash.t) { Dash.t = S.time + .1; const g = goal(); if (S.mode === 'space') { const k = R.space ? kronen(Math.round(Sp.h * 6371)) : (c.fly / 1000).toFixed(1).replace('.', ','); deckScreen({ roll: 0, pitch: R.space ? 0 : 1, kmh: c.v * 3.6, alt: k, unit: 'km hoch', vz: R.space ? 0 : c.v, thr: c.boost || 0, name: 'Raumgleiter', goal: '', map: spaceScreen }); renderFrame(v, hooks, dt); S.view = v; return; } if (c.plane) { deckScreen({ roll: c.roll, pitch: c.pitch, kmh: c.v * 3.6, alt: kronen(Math.round(c.fly)), unit: 'm hoch', vz: c.vz || 0, thr: c.thr, name: c.name, goal: g ? dist(g) : '', map: drawMap }); renderFrame(v, hooks, dt); S.view = v; return; } const mt = [19 * 60 + 24, 12 * 60 + 10, 21 * 60 + 6][R.preset] + S.time / 60; cockScreen({ charge: clamp(.78 - Stats.odo % 160000 / 260000, .06, 1), temp: ['21 °C', '24 °C', '17 °C'][R.preset], clock: Math.floor(mt / 60) % 24 + ':' + String(Math.floor(mt % 60)).padStart(2, '0'), kmh: Math.abs(c.v) * 3.6, gear: c.v < -.3 ? 'R' : Math.abs(c.v) < .2 && !S.thr ? 'P' : 'D', power: S.brk ? -S.brk : S.thr || 0, street: c.glide || c.hover ? Math.round(c.fly) + ' m Höhe' : S.street || '', goal: g ? dist(g) : '', map: drawMap }); }
  renderFrame(v, hooks, dt); S.view = v;
}
// keeps the frame rate up by changing the internal resolution
function adapt(ms) {
  if (ms > 1500 || (S.time < 4 && R.frame < 120)) return; ms = Math.min(ms, 140); ftime = lerp(ftime, ms, .06); acc += ms; if (acc < 900) return; acc = 0; const s = R.q.scale;
  if (ftime > 31 && s <= .56 && !R.q.lazy) { Object.assign(R.q, { lazy: true, pom: false, far: Math.min(R.q.far, .72) }); ftime = 20; return; }
  if (ftime > 27 && s > .5) { R.q.maxScale = Math.min(R.q.maxScale, s * .95); R.q.scale = Math.max(.5, s * (ftime > 40 ? .80 : .90)); fit(); ftime = 20; fast = 0; }
  else if (ftime < 17.6 && s < R.q.maxScale - .01) { if (++fast > 4) { fast = 0; R.q.scale = Math.min(R.q.maxScale, s * 1.08); fit(); } } else fast = 0;
}
function fit() { const cv = G.gl.canvas, dpr = Math.min(window.devicePixelRatio || 1, 3), W0 = Math.max(200, Stage.w), H0 = Math.max(200, Stage.h), full = Math.min(dpr, R.q.maxPx / Math.max(W0, H0)); const w = Math.round(W0 * full), h = Math.round(H0 * full); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } resize(Math.max(160, Math.round(w * R.q.scale)) & ~1, Math.max(160, Math.round(h * R.q.scale)) & ~1); }
