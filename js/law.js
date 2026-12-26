// Patrol cars that give chase: up to three stars, pursuit through the streets, shaking them off, being stopped. Nobody shoots and nobody gets hurt.
'use strict';
const Law = { stars: 0, cops: [], calm: 0, held: 0, wait: 0, ram: 0, sees: false };
const FINE = [0, 100, 250, 500], CHASE = [0, 25, 30, 35]; // coins, m/s

function lawShow() { const n = Law.stars; show('law', n > 0); document.body.classList.toggle('wanted', n > 0); [...$('law').children].forEach((e, i) => e.classList.toggle('on', i < n)); }
function lawStar(n, why) { // called when a patrol car has a reason
  if (!Fleet.ok || R.space || S.mode !== 'drive' && S.mode !== 'walk' || S.time < (Law.off || 0)) return; const was = Law.stars; Law.stars = clamp(Math.max(was, n), 0, 3); Law.calm = 0; Law.held = 0; if (Law.stars === was) return;
  lawShow(); sndBuzz(); Law.wait = Math.min(Law.wait, .4); bigMsg(why, Law.stars > 1 ? 'Die Fahndung wird größer' : 'Häng den Streifenwagen ab', 2.6);
}
function lawHit(o, q) { // only counts when the player drove into it, not the other way round
  if (o.model !== 'pol' || q < 2 || S.time < Law.ram || !S.car) return; const w = velOf(S.car), dx = o.x - S.car.x, dy = o.y - S.car.y; if ((w[0] * dx + w[1] * dy) / (Math.hypot(dx, dy) || 1) < 2) return; Law.ram = S.time + 5; lawStar(Law.stars + 1, 'Streifenwagen gerammt'); }
function lawSeen(c) { // a car taken from its driver
  if (c.model === 'pol') { lawStar(2, 'Streifenwagen genommen'); return; } if (Cars.list.some(o => o.npc && o.model === 'pol' && Math.hypot(o.x - c.x, o.y - c.y) < 60)) lawStar(1, 'Die Polizei hat es gesehen');
}
function lawEnd() { for (const c of Law.cops) copFree(c); Law.cops.length = 0; Law.stars = 0; Law.calm = Law.held = 0; Law.wait = 0; lawShow(); }
function copFree(c) { c.chase = false; c.siren = false; c.path = null; if (c !== S.car && Cars.list.includes(c)) { c.npc = true; if (!trafficSpawn(c, S.x, S.y, false)) Cars.list.splice(Cars.list.indexOf(c), 1); } }

// clear view along a line: samples against the walls
function clearLine(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 5); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, c = W.cg.get(Math.floor(x / 20) + ',' + Math.floor(y / 20)); if (c) for (const r of c.r) if (x > r[0] && x < r[2] && y > r[1] && y < r[3] && r[4] > 1.8) return false; } return true;
}
// the way along the streets as points in the right-hand lane
function lanePath(x0, y0, x1, y1) {
  const N = routeTo(x0, y0, x1, clamp(y1, YR[0], YR[8])), P = [], cls = (a, b) => Math.abs(a[0] - b[0]) < 1 ? XT[XR.indexOf(a[0])] : YT[YR.indexOf(a[1])], off = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = laneOff(cls(a, b), 0) + (cls(a, b) === 0 ? 1.4 : .3); return [(b[1] - a[1]) / l * k, -(b[0] - a[0]) / l * k]; };
  while (N.length > 1 && (x0 - N[0][0]) * (N[1][0] - N[0][0]) + (y0 - N[0][1]) * (N[1][1] - N[0][1]) > 0) { const n = N.shift(); P.last = n; }
  if (P.last) N.unshift(P.last); const n = N.length; for (let i = 0; i < n; i++) { const a = i ? off(N[i - 1], N[i]) : null, b = i < n - 1 ? off(N[i], N[i + 1]) : null, s = a && b ? (Math.abs(a[0] * b[1] - a[1] * b[0]) > .1 ? [a[0] + b[0], a[1] + b[1]] : a) : a || b || [0, 0]; P.push([N[i][0] + s[0], N[i][1] + s[1]]); }
  if (P.last && P.length > 1) P.shift(); if (y1 < -462) { if (Math.hypot(x1 - SITE.x, y1 - SITE.y) < 130 || Math.abs(x1 - SITE.x) < 8) P.push([SITE.x - 3, -430], [SITE.x - 3, -470], [SITE.x - 3, -606]); else if (onMar(x1, y1)) P.push([MAR.rx - 3, -430], [MAR.rx - 3, -512]); else P.push([-3.4, -430], [-3.4, -470], [-3.4, -885]); } P.push([x1, y1]); return P;
}
function copNew() { // turns a car of the traffic that nobody is looking at into a patrol car, or calls one that is already on the road
  const f = S.view ? S.view.f : fwdOf(S.yaw), far = c => Math.hypot(c.x - S.x, c.y - S.y), hid = c => (c.x - S.x) * f[0] + (c.y - S.y) * f[1] < 0 || far(c) > 120 || !clearLine(S.x, S.y, c.x, c.y);
  let L = Cars.list.filter(c => c.npc && c.piece && !c.chase && c.model === 'pol' && far(c) < 170); if (!L.length) L = Cars.list.filter(c => c.npc && c.piece && !c.taxi && c.model !== 'bus' && c.model !== 'box' && far(c) > 55 && far(c) < 190 && hid(c)); if (!L.length) return;
  const c = L.sort((a, b) => far(a) - far(b))[0]; Object.assign(c, { model: 'pol', col: 1, chase: true, siren: true, piece: null, loose: 0, path: null, stuck: 0, rev: 0, see: 0, sees: false }); c.phys = false; physInit(c); Law.cops.push(c);
}

function copStep(c, dt) {
  const own = S.car, pv = own ? velOf(own) : [S.vx || 0, S.vy || 0], ps = Math.hypot(pv[0], pv[1]), dx = S.x - c.x, dy = S.y - c.y, d = Math.hypot(dx, dy), sp = Math.abs(c.v), f = fwdOf(c.h); let ax, ay, vt = CHASE[Law.stars] || 20;
  if ((c.see -= dt) <= 0) { c.see = .25; c.sees = d < 110 && clearLine(c.x, c.y, S.x, S.y); }
  if (c.sees && d < 60) { const l = clamp(d / 34, 0, .8); ax = S.x + pv[0] * l; ay = S.y + pv[1] * l; c.path = null; vt = d < 17 ? clamp(ps + (d - 8.4) * 1.3, 0, vt) : Math.min(vt + 3, ps + d * .55); }
  else {
    if (!c.path || c.pt < S.time) { c.path = lanePath(c.x, c.y, S.x, S.y); c.from = [c.x, c.y]; c.pt = S.time + 2.2; }
    const P = c.path; while (P.length > 1 && (Math.hypot(P[0][0] - c.x, P[0][1] - c.y) < 5 + sp * .30 || (c.x - P[0][0]) * (P[0][0] - c.from[0]) + (c.y - P[0][1]) * (P[0][1] - c.from[1]) > 0)) c.from = P.shift();
    const a = c.from, b = P[0], sx = b[0] - a[0], sy = b[1] - a[1], l = Math.hypot(sx, sy) || 1, t = clamp(((c.x - a[0]) * sx + (c.y - a[1]) * sy) / l + 7 + sp * .55, 0, l); ax = a[0] + sx * t / l; ay = a[1] + sy * t / l;
    if (P.length > 1) { const nx = P[1][0] - b[0], ny = P[1][1] - b[1], nl = Math.hypot(nx, ny) || 1, turn = Math.abs(sx * ny - sy * nx) / (l * nl), db = Math.hypot(b[0] - c.x, b[1] - c.y); if (turn > .3) vt = Math.min(vt, Math.sqrt(72 + 2 * 6.5 * Math.max(0, db - 6))); }
  }
  const e = angDiff(Math.atan2(-(ax - c.x), ay - c.y), c.h), inp = { throttle: 0, brake: 0, steer: clamp(e * 2.3 - c.yr * .22, -1, 1), hand: false, boost: 0 }; if (Math.abs(e) > .5) vt = Math.min(vt, 9); if (Math.abs(e) > 1.5) vt = Math.min(vt, 6);
  for (const o of nearCars(c.x, c.y, 20)) { if (o === c || o.chase) continue; const rx = o.x - c.x, ry = o.y - c.y, al = rx * f[0] + ry * f[1], lt = rx * f[1] - ry * f[0]; if (al > 1 && al < 7 + sp * .7 && Math.abs(lt) < 2.3) { inp.steer = clamp(inp.steer + (lt >= 0 ? 1 : -1) * .55 * (1 - al / (9 + sp * .7)), -1, 1); vt = Math.min(vt, Math.max(7, Math.abs(o.v || 0) + 5)); } }
  if (c.rev > 0) { c.rev -= dt; inp.brake = 1; inp.steer *= -1; } else { if (c.v < vt - .4) inp.throttle = clamp((vt - c.v) * .5, 0, 1); else if (c.v > vt + 1.2) inp.brake = clamp((c.v - vt) / 5, 0, 1); if (vt > 2 && sp < .9) c.stuck += dt; else c.stuck = Math.max(0, c.stuck - dt * 2); if (c.stuck > 1.3) { c.stuck = 0; c.rev = 1.2; c.path = null; c.jam = (c.jam || 0) + 1; } }
  dmgDrive(c, inp); const n = Math.max(1, Math.ceil(dt / .012)); for (let i = 0; i < n; i++) carStep(c, inp, dt / n); carWalls(c); if (own && !own.glide && !own.plane && !own.rover) { const q = carCar(c, own); if (q > 1.5 && S.time > (S.hitT || 0)) { sndCrash(q); S.shake = Math.min(.4, q * .03); S.hitT = S.time + .4; jobBump(q); } own.loose = 0; }
  for (const o of nearCars(c.x, c.y, 10)) if (o !== c) { const q = carCar(c, o); if (q && o.parked && !LooseL.includes(o)) LooseL.push(o); if (o.chase) o.loose = 0; } c.loose = 0; carGround(c, dt); peopleClear(c); confine(c, c.x, c.y, -522); c.state = (inp.brake > .05 && c.v > .3 ? 1 : 0) | (R.preset === 2 ? 2 : 0);
  return d;
}
function lawStep(dt) {
  if (!Law.stars) { if (Law.cops.length) lawEnd(); return; } if (R.space || S.mode === 'space' || S.mode === 'title') { lawEnd(); return; }
  Law.wait -= dt; if (Law.cops.length < Law.stars && Law.wait <= 0) { Law.wait = 4; copNew(); }
  let near = 1e9, sees = false; for (let i = Law.cops.length - 1; i >= 0; i--) { const c = Law.cops[i]; if (c === S.car || !Cars.list.includes(c)) { Law.cops.splice(i, 1); continue; } const d = copStep(c, dt); if (c.dmg && c.dmg.hp < .12) { Law.cops.splice(i, 1); Object.assign(c, { chase: false, siren: false, path: null, piece: null, npc: true, left: true, wreck: true, v: 0 }); Law.wait = 7; if (d < 90) toast('Streifenwagen außer Gefecht'); continue; } if (d > 230 || c.jam > 2) { c.jam = 0; Law.cops.splice(i, 1); copFree(c); continue; } near = Math.min(near, d); if (c.sees && d < 85) sees = true; }
  Law.sees = sees; const air = S.mode === 'fly' && S.car && S.car.fly > 12 || upHigh() || unten(); if (!sees || air) { Law.calm += dt * (air ? 2 : 1); if (Law.calm > 11) { Law.calm = 5; Law.stars--; lawShow(); if (!Law.stars) { lawEnd(); S.credits += 50; Save.set('credits', S.credits); hud(); sndGood(); bigMsg('Abgehängt', '50 Münzen für die gute Flucht', 3); return; } } } else Law.calm = Math.max(0, Law.calm - dt * 4);
  $('law').classList.toggle('calm', Law.calm > 1.5);
  const v = S.car ? Math.abs(S.car.v) : Math.hypot(S.vx || 0, S.vy || 0); if (near < (S.car ? 9.5 : 8.4) && v < 1.8 && !air) { Law.held += dt; if (Law.held > 2.4) lawCaught(); } else Law.held = Math.max(0, Law.held - dt * 2);
}
function lawCaught() {
  if (S.fading) return; const f = Math.min(S.credits, FINE[Law.stars]), c = S.car, took = c && c.model === 'pol' && !c.own; Law.off = S.time + 6; Law.stars = 0; Law.held = 0;
  fade(() => { S.credits -= f; Save.set('credits', S.credits); lawEnd(); coupWeg(); if (took) { S.car = null; Cars.list.splice(Cars.list.indexOf(c), 1); S.mode = 'walk'; } if (S.mode === 'walk') { const q = standNear(S.x, S.y); goTo(q.x, q.y, S.yaw); } hud(); bigMsg('Erwischt', f ? 'Bußgeld ' + kronen(f) + ' Münzen' : 'Diesmal bleibt es bei einer Verwarnung', 3.6); sndCrash(1); }, 420);
}
