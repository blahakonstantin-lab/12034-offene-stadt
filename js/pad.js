// Rocket site: an island in front of the beach with a road, assembly hall, control centre, countdown board and launches to ride or to watch.
'use strict';
const Site = { state: 0, on: '', t: 0, v: 0, n: 0, noise: 0, list: [] };
const onCause = (x, y) => Math.abs(x - SITE.x) < 7.4 && y <= -427.6 && y > SITE.y0 - 1, onSite = (x, y) => Math.hypot(x - SITE.x, y - SITE.y) < SITE.r - .5;
const causeZ = y => { if (y > -459.9) return .17 * clamp((-427.6 - y) / 2.2, 0, 1); const u = clamp((-459.9 - y) / 140, 0, 1), s = Math.sin(Math.PI * u) ** 2; return .17 * (1 - u) + 3.0 * s * s; };
// place on the island in metres from its middle, east and north
const at0 = (x, y) => [SITE.x + x, SITE.y + y];
const DESK = { x: 0, y: 0, h: 0 }, LEIT = { x: 42, y: 50, a: -.512 }, HALL = { x: -60, y: 0 }, BOARD = { x: 29, y: 3, a: 2.90 };
{ const c = Math.cos(LEIT.a), s = Math.sin(LEIT.a), q = [0, -9.4]; DESK.x = SITE.x + LEIT.x + c * q[0] - s * q[1]; DESK.y = SITE.y + LEIT.y + s * q[0] + c * q[1]; DESK.h = LEIT.a + Math.PI; }
const onTerrace = (x, y) => { const c = Math.cos(LEIT.a), s = Math.sin(LEIT.a), a = x - SITE.x - LEIT.x, b = y - SITE.y - LEIT.y, u = c * a + s * b, v = c * b - s * a; return Math.abs(u) < 15 && v > -12 && v < 2.6; };
function siteHard(x, y) { const a = x - SITE.x, b = y - SITE.y, r = Math.hypot(a, b); return Math.hypot(a, b + 24) < 40 || Math.abs(a) < 6 && b > 8 || Math.abs(r - 88) < 4.4 || Math.abs(a + 38) < 16 && Math.abs(b + 6) < 18 || Math.abs(a + 28) < 20 && Math.abs(b - 62) < 14 || Math.abs(a - 42) < 21 && Math.abs(b - 50) < 19 || Math.abs(a - 20) < 24 && Math.abs(b - 8) < 14 || Math.abs(a + 46) < 14 && Math.abs(b - 36) < 13; }

async function padLoad() {
  if (Site.state || Port.state !== 2) return; Site.state = 1;
  try {
    const [h, b] = await loadPack('a/pad.json'); await rest(30); if (R.lost) return; buildMeshes(h, b, k => k === 'tafel' ? 'padtafel' : k); siteLayout(); Site.state = 2; R.shKey = ''; R.cubeInit = false; if (Hub.on && Hub.tab === 'map') bigDraw();
  } catch (e) { console.warn('pad', e); Site.state = 3; }
}
function siteLayout() {
  const add = (m, x, y, h, lod, rad, o) => { const [X, Y] = at0(x, y); Port.list.push({ m, x: X, y: Y, z: 0, h: h || 0, lod, rad, c: LIVERY[2], w: 0, s: 1, hgt: 12, ...o }); }, wall = (x0, y0, x1, y1, z) => { const a = at0(x0, y0), b = at0(x1, y1); addRect([a[0], a[1], b[0], b[1], z]); }, post = (x, y, r) => { const a = at0(x, y); addCirc(a[0], a[1], r); };
  add('mhall', HALL.x, HALL.y, Math.PI / 2, [330], 40, { hgt: 80 }); add('rocket', HALL.x - 3, HALL.y, 0, [90], 6, { hgt: 60, c: LIVERY[1] }); add('ramp', 0, -24, 0, [150, 700], 40, { hgt: 92 }); add('leit', LEIT.x, LEIT.y, LEIT.a, [170], 26, { hgt: 24 }); Port.list.push({ m: 'pult', x: DESK.x, y: DESK.y, z: .16, h: DESK.h, lod: null, rad: 1, c: WHITE, w: 0, s: 1, hgt: 1.5, far: 160 });
  add('gate', 0, 93, 0, [120], 12, { hgt: 12 }); add('padtafel', BOARD.x, BOARD.y, BOARD.a, null, 7, { hgt: 10, far: 1500 }); add('tanks', 62, -24, Math.PI / 2, [120], 12, { hgt: 7 }); add('wturm', 58, -52, 0, [170], 7, { hgt: 42 }); add('crawl', -46, 36, .02, [120], 16, { hgt: 9 }); for (const [x, y, h] of [[-13, 14, 2.4], [40, -52, -2.6], [-40, -54, 2.2], [68, 8, -1.9], [-14, 84, .4]]) add('mast', x, y, h, null, 3, { hgt: 18 });
  for (let k = 0; k < 4; k++) { const y = -459.9 - 17.5 - k * 35; Port.list.push({ m: 'span', x: SITE.x, y, z: causeZ(y), p: Math.atan2(causeZ(y + 17.5) - causeZ(y - 17.5), 35), h: 0, lod: [120], rad: 20, c: WHITE, w: 0, s: 1, hgt: 3 }); if (k) Port.list.push({ m: 'pier', x: SITE.x, y: y + 17.5, z: causeZ(y + 17.5), h: 0, lod: null, rad: 9, c: WHITE, w: 0, s: 1, hgt: 8 }); }
  Port.list.sort((a, b) => a.m < b.m ? -1 : 1);
  // palms on both sides of the road and along the shore
  const palm = (x, y, s) => { const [X, Y] = at0(x, y); Port.palms.push([X, Y, X * 1.7, s]); addCirc(X, Y, .3); }; for (let y = 14; y < 88; y += 9.2) for (const s of [-1, 1]) if (!(s < 0 && y > 46 && y < 78) && !(s > 0 && y < 18)) palm(s * 9.4, y, 1 + (y % 5) * .05); for (let k = 0; k < 40; k++) { const a = k / 40 * 6.2832, x = Math.cos(a) * 96.6, y = Math.sin(a) * 96.6; if (y > 88) continue; palm(x + (k % 3) - 1, y + (k % 2), .85 + (k % 5) * .09); }
  // walls: hall with its open gate, offices, control centre, tower, tanks, transporter, rails of the road
  wall(-82, -22.3, -40.7, -20.8, 64); wall(-82, 20.8, -40.7, 22.3, 64); wall(-79.4, -22, -77.8, 22, 64); wall(-42.2, -22, -40.7, -9.6, 64); wall(-42.2, 9.6, -40.7, 22, 64); post(HALL.x - 3, HALL.y, 2.4); wall(-76, -31.4, -46, -22, 9); wall(-6.4, -30.4, 6.4, -17.6, 40); wall(7.6, -28.3, 16.4, -19.7, 74); for (const s of [-1, 1]) wall(s * 4.6 - .7, -45.6, s * 4.6 + .7, -30, 1.8); for (const a of [2.25, 4.35, .16]) post(Math.cos(a) * 34, -24 + Math.sin(a) * 34, 1);
  wall(54, -33, 70, -15, 6); post(58, -52, 2.7); wall(-58.3, 25.6, -33.7, 46.4, 5.4); for (const s of [-1, 1]) { wall(s * 9.2 - 1.5, 91.8, s * 9.2 + 1.5, 94.2, 9); addRect([SITE.x + s * 7.2 - .3, SITE.y0 - .5, SITE.x + s * 7.2 + .3, -462, 8]); }
  { const c = Math.cos(LEIT.a), s = Math.sin(LEIT.a), loc = (x, y) => [LEIT.x + c * x - s * y, LEIT.y + s * x + c * y]; for (let x = -16; x <= 16; x += 2) for (let y = 2.8 - x * x * -.017; y <= 11; y += 2) { const q = loc(x, y); post(q[0], q[1], 1.3); } for (let x = -15; x <= 15; x += 1) { if (Math.abs(x) < 3) continue; const q = loc(x, -12); post(q[0], q[1], .5); } for (let y = -12; y <= 1; y += 1) for (const e of [-15, 15]) { const q = loc(e, y); post(q[0], q[1], .5); } addCirc(DESK.x, DESK.y, .62); const g = Math.cos(BOARD.a), k = Math.sin(BOARD.a); for (const e of [-4.6, 4.6]) post(BOARD.x + g * e, BOARD.y + k * e, .8); }
  PADS.push({ x: SITE.x - 14, y: SITE.y + 32, name: 'Raketenplatz' });
  const mix = ['suv', 'hat', 'pick', 'sed', 'gt'], L = []; for (let i = 0; i < 7; i++) { if (i === 3) continue; const [x, y] = at0(-44 + i * 5, i % 2 ? 71 : 55), c = { model: mix[i % 5], x, y, z: 0, h: i % 2 ? 0 : Math.PI, col: (i * 5 + 2) % 12, fix: true, state: 0, spin: 0, id: 540 + i }; c.rot = carRot(c.h, 0, 0); L.push(c); } Cars.list.push(...L);
}

// ---------------------------------------------------------------- the big red button: a launch without crew, seen from the ground; the booster comes back
const siteBusy = () => Site.on !== '';
function siteLaunch(other) {
  if (siteBusy() || !Sp.orb || !Sp.orb.pad || Sp.stage) return; if (Math.hypot(S.x - RAMP.x, S.y - RAMP.y) < 46) { toast('Geh erst vom Startplatz weg'); return; } Guard.quiet(spaceLoad()); Object.assign(Site, { on: 'count', t: 10.99, n: 11, v: 0, tz: 0 }); Sp.burn = 0; Sp.sep = false; Sp.rz = 1.55; sndHit(400, .12, .5); sndPing(880, 0, .16); if (!other) netEvent(5); if (!other || Math.hypot(S.x - RAMP.x, S.y - RAMP.y) < 420) toast('Countdown läuft. Schau zur Rakete!', 3);
}
function siteStop() { Site.on = ''; Site.noise = 0; Sp.burn = 0; if (!R.space && S.mode !== 'space') rocketInit(); }
function siteStep(dt) {
  if (Site.state !== 2) return; const o = Site, c = Sp.orb, r = Math.random; if (!o.on) return; if (R.space || S.mode === 'space') { o.on = ''; o.noise = 0; return; } o.t += o.on === 'count' ? -dt : dt; const d = Math.hypot(S.x - RAMP.x, S.y - RAMP.y), few = R.q.small;
  if (o.on === 'count') {
    const n = Math.ceil(o.t - .99); if (n !== o.n) { o.n = n; if (n <= 10 && n > 0) { sndPing(n > 3 ? 620 : 820, 0, d < 260 ? .14 : .05); } } if (d < 40) { siteStop(); bigMsg('Countdown gestoppt', 'Auf dem Startplatz darf niemand stehen', 3.6); sndBuzz(); return; }
    if (o.t < 2.6) { Sp.burn = Math.min(1, Sp.burn + dt * .55); siteSmoke(dt, few, Sp.burn, 0); } if (o.t <= .99) { o.on = 'up'; o.t = 0; o.v = 0; o.tz = 0; sndHit(120, 3.2, clamp(1.3 - d / 500, .15, 1)); if (d < 420) bigMsg('Start', '', 1.6); }
  } else if (o.on === 'up') {
    o.v += (3.4 + o.t * 1.5) * dt; Sp.rz += o.v * dt; Sp.burn = 1; c.fly = Sp.rz + 50.2 + ZU; c.vz = o.v; siteSmoke(dt, few, 1, Sp.rz); if (Sp.rz > 2600) { o.on = 'gone'; o.t = 0; Sp.sep = true; Sp.bz = 2600; o.v = 60; c.hide = true; if (d < 700) toastLater('Der Raumgleiter ist im All. Gleich landet die Rakete wieder hier.', 5); }
  } else if (o.on === 'gone') { Sp.burn = Math.max(0, Sp.burn - dt * 2); o.v -= 26 * dt; Sp.bz += o.v * dt; if (Sp.bz < 2300 && o.v < 0) { o.on = 'back'; o.t = 0; } }
  else if (o.on === 'back') { // falls, brakes with fire and settles on the table
    const h = Sp.bz - 1.55, want = -Math.min(190, Math.sqrt(2 * 15.5 * Math.max(0, h - 1)) + 1.0), a = o.v > want ? -14 : 60; o.v = o.v > want ? Math.max(want, o.v + a * dt) : Math.min(want, o.v + a * dt); Sp.bz = Math.max(1.55, Sp.bz + o.v * dt); const near = h < 1400 ? 1 : 0; Sp.burn = lerp(Sp.burn, near, 1 - Math.exp(-dt * 3)); if (h < 90) siteSmoke(dt, few, .55, 0); if (h < .05) { o.on = 'land'; o.t = 0; sndHit(180, 1.2, .5); if (d < 500) { bigMsg('Gelandet', 'Die Rakete ist wieder da', 3.4); sndGood(); } }
  } else if (o.on === 'land') { Sp.burn = Math.max(0, Sp.burn - dt * .8); if (o.t > 9) { siteStop(); if (d < 500) toastLater('Ein neuer Raumgleiter sitzt auf der Rakete. Sie ist startklar.', 4); return; } }
  const z = Sp.sep ? Sp.bz : Sp.rz, q = Math.hypot(d, z); o.noise = Sp.burn * clamp(1.25 - q / 1500, 0, 1); if (o.noise > .2) S.shake = Math.max(S.shake || 0, .16 * o.noise * clamp(1.4 - q / 420, 0, 1));
}
function siteSmoke(dt, few, k, z) { // steam that rolls away over the ground, smoke behind the climbing rocket
  const r = Math.random; if (!R.prog.puff) return; if (z < 380 && r() < dt * (few ? 26 : 46)) { const south = r() < .55, w = south ? -1.57 + (r() - .5) * .9 : r() * 6.283, s = (south ? 26 : 13) + r() * 26; puff([RAMP.x + Math.cos(w) * 7, RAMP.y + Math.sin(w) * 9, 2 + r() * 3], [Math.cos(w) * s, Math.sin(w) * s, 1.5 + r() * 4], 4, 22 + r() * 14, 7 + r() * 5, .85 * k * clamp(1.3 - z / 330, 0, 1)); }
  if (z > 26 && z - (Site.tz || 0) > 15 + z * .035) { Site.tz = z; puff([RAMP.x + r() * 3, RAMP.y + r() * 3, z - 12], [r() * 4 - 2, r() * 4 - 2, -7], 4 + z * .002, 16 + z * .006, 11, .74); }
}
const NIGHT = [[-13, 14, 17.8], [40, -52, 17.8], [-40, -54, 17.8], [68, 8, 17.8], [-14, 84, 17.8], [-9.2, 93, 8.2], [9.2, 93, 8.2], [11.9, -24, 75], [42, 47, 9.6], [30, 50, 6.4], [54, 44, 6.4], [-42, 0, 56]];
function siteGlow(add) {
  if (Site.state === 2 && R.preset === 2 && !R.space) for (const q of NIGHT) add(SITE.x + q[0], SITE.y + q[1], q[2], q[2] > 50 ? 5 : q[2] > 15 ? 3.4 : 2.2, q[2] > 70 ? [.30, .05, .03] : [.20, .17, .13]);
  if (!Site.on || Sp.burn < .02) return; const b = Sp.burn, k = [6, 8, .8][R.preset] * b, z0 = Sp.sep ? Sp.bz : Sp.rz, fl = .9 + .1 * Math.sin(S.time * 71), back = Site.on === 'back' || Site.on === 'land', L = back ? 17 : 30, w = back ? 2.6 : 4.2; for (let i = 0; i < 22; i++) { const t = i / 21, h = Math.exp(-t * 2.6); add(RAMP.x + Math.sin(S.time * 63 + i) * .3 * t, RAMP.y, Math.max(.4, z0 - t * L * fl), w * (.7 + t * 1.5), [k * (.25 + .75 * h), k * (.10 + .62 * h * h), k * (.02 + .5 * h * h * h)]); } if (z0 < 260) add(RAMP.x, RAMP.y, .3, 78 * (1 - z0 / 400), [k * .10, k * .05, k * .016], true); if (z0 < 60) add(RAMP.x, RAMP.y - 16, 1.2, 26, [k * .30, k * .13, k * .03]);
}
Acts.push(() => {
  if (S.mode !== 'walk' || R.space || Site.state !== 2 || Math.hypot(S.x - DESK.x, S.y - DESK.y) > 3) return null; if (Site.on === 'count') return { icon: 'x', t: 'Abbrechen', n: 'Countdown stoppen', f: () => { siteStop(); sndBuzz(); toast('Countdown abgebrochen'); } }; return Site.on ? null : { icon: 'rocket', t: 'Rakete starten', n: 'Roter Knopf', f: siteLaunch };
});

// ---------------------------------------------------------------- figures on the countdown board
const SEG7 = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', B: 'cdefg', E: 'adefg', R: 'eg', I: 'mn', T: 'defg', S: 'afgcd', A: 'abcefg', L: 'def', N: 'ceg', D: 'bcdeg', U: 'bcdef' }, SEGP = { a: [0, 1.46, 0], g: [0, 0, 0], d: [0, -1.46, 0], b: [.73, .73, 1], c: [.73, -.73, 1], f: [-.73, .73, 1], e: [-.73, -.73, 1], m: [0, .73, 1], n: [0, -.73, 1] };
function siteQueue(P, cam, shadow, cube) {
  if (Site.state !== 2 || shadow || cube) return; const [bx, by] = at0(BOARD.x, BOARD.y), d = Math.hypot(bx - cam[0], by - cam[1]); if (d > 1100 || !boxIn(P, bx, by, 6, 7, 7, 4)) return;
  const o = Site.on, sp = S.mode === 'space' && !R.space, n = o === 'count' ? Site.n : sp && Sp.stage === 'count' ? Math.ceil(Sp.t) : 0, z = Sp.sep ? Sp.bz : Sp.rz, t = n > 0 ? String(n).padStart(2, '0') : o === 'up' || o === 'back' || sp && Sp.stage === 'lift' ? String(Math.min(9999, Math.round(z / 5) * 5)) : o === 'land' ? 'LAND' : o === 'gone' ? 'ALL' : 'BEREIT', s = t.length > 4 ? .78 : 1, w = 2.25 * s, h = BOARD.a, back = (cam[0] - bx) * Math.sin(h) - (cam[1] - by) * Math.cos(h) < 0, H = back ? h + Math.PI : h, ch = Math.cos(H), sh = Math.sin(H), A = [ch, -sh, 0, sh, ch, 0, 0, 0, 1], B = [0, -sh, ch, 0, ch, sh, -1, 0, 0];
  [...t].forEach((q, i) => { for (const e of SEG7[q] || '') { const p = SEGP[e], x = (i - (t.length - 1) / 2) * w + p[0] * s, y = -.36; put(TP, p[2] ? B : A, bx + ch * x - sh * y, by + sh * x + ch * y, 5.75 + p[1] * s, s, WHITE, 0); queue('seg', TP, 0, 1, KPORT); } });
}
// on the city plan
function siteOnPlan(x, C, s) {
  x.fillStyle = C.sand; x.beginPath(); x.arc(SITE.x, SITE.y, SITE.r + 4, 0, 7); x.fill(); x.fillStyle = C.park; x.beginPath(); x.arc(SITE.x, SITE.y, SITE.r - 8, 0, 7); x.fill(); x.fillStyle = C.house; x.beginPath(); x.arc(RAMP.x, RAMP.y, 40, 0, 7); x.fill(); x.fillStyle = C.tower; x.fillRect(SITE.x - 79, SITE.y - 22, 38, 44); x.beginPath(); x.arc(RAMP.x, RAMP.y, 7, 0, 7); x.fill(); x.strokeStyle = C.lane; x.lineWidth = Math.max(12, 3 / s); x.beginPath(); x.moveTo(SITE.x, -424); x.lineTo(SITE.x, SITE.y + 10); x.stroke(); x.lineWidth = Math.max(8, 2 / s); x.beginPath(); x.arc(SITE.x, SITE.y, 88, 0, 7); x.stroke();
}
