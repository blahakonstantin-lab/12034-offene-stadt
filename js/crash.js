// Real damage: crumpled metal, scratches, broken glass, dead lamps, lost parts, smoke, fire and less power. A repair puts it right.
'use strict';
const Wreck = { id: 0, cars: new Set(), bits: [], sparks: [], ok: false, t: 0, alarm: null };
const dmgOn = () => Opt.dmg !== 'no';
const dmgOf = c => { if (!c.dmg) { c.dmg = { id: ++Wreck.id, hp: 1, n: 0, A: new Float32Array(48), B: new Float32Array(48), L: [], pull: 0, sag: [0, 0], toe: [0, 0, 0, 0], lamp: 0, ck: null, ckL: [], smoke: 0, bag: 0, parts: 0 }; Wreck.cars.add(c); } return c.dmg; };
function dentPack(d) { d.n = Math.min(12, d.L.length); for (let i = 0; i < d.n; i++) { d.A.set(d.L[i].slice(0, 4), i * 4); d.B.set(d.L[i].slice(4, 8), i * 4); } }
// one more dent; a hit on an old one pushes deeper instead
function dentAdd(d, x, y, z, r, px, py, pz, w) {
  const len = Math.hypot(px, py, pz); if (w >= 0 && len > .004) for (const e of d.L) { const l = Math.hypot(e[4], e[5], e[6]); if (e[7] < 0 || l < .004 || Math.hypot(e[0] - x, e[1] - y, e[2] - z) > .5 * Math.min(r, e[3]) || (e[4] * px + e[5] * py + e[6] * pz) / (l * len) < .5) continue; for (let i = 0; i < 3; i++) e[4 + i] += [px, py, pz][i] * .7; const n = Math.hypot(e[4], e[5], e[6]); if (n > .48) for (let i = 4; i < 7; i++) e[i] *= .48 / n; e[3] = Math.min(1.15, Math.max(e[3], r) + .03); e[7] = Math.max(e[7], w); return; }
  if (d.L.length >= 12) { let k = -1, m = 1e9; d.L.forEach((e, i) => { const s = e[7] < 0 ? 9 : Math.hypot(e[4], e[5], e[6]) + e[7] * .02; if (s < m) { m = s; k = i; } }); if (m > len + Math.max(0, w) * .02 && w >= 0) return; d.L.splice(k, 1); } d.L.push([x, y, z, r, px, py, pz, w]);
}
const toCar = (c, x, y) => { const a = Math.cos(c.h), b = Math.sin(c.h); return [x * a + y * b, -x * b + y * a]; }, toMap = (c, x, y) => { const a = Math.cos(c.h), b = Math.sin(c.h); return [x * a - y * b, x * b + y * a]; };

// contact at wx, wy; n points from the obstacle into the car; im: speed of the impact in m/s; kind 0 wall, 1 post, 2 other car
function hurt(c, wx, wy, nx, ny, im, kind) {
  const inf = W.carInfo[c.model]; if (inf && inf.bike) { bikeHit(c, im); return; } if (!dmgOn() || !inf || im < 2.2) return; const d = dmgOf(c), m = Math.sqrt(SPEC[c.model].m / 1.5), k = clamp((im - 1.8) * .021 / m, .012, .46), [lx, ly] = toCar(c, wx - c.x, wy - c.y), [dx, dy] = toCar(c, nx, ny), hw = inf.hw, rn = () => .8 + Math.random() * .4, front = dy < -.72, rear = dy > .72, mine = c === S.car;
  const hp0 = d.hp; d.hp = Math.max(0, d.hp - Math.pow(Math.max(0, im - 2.4) / 31 / (SPEC[c.model].tough || 1), 1.22) / m * (kind === 1 ? 1.12 : 1)); let broke = false, X = lx, Y = ly;
  if (front || rear) {
    Y = front ? inf.hl : inf.back; if (kind === 1) { dentAdd(d, lx, Y, .62, .46 + k * .6, dx * k * .3, dy * k * 1.6, 0, 0); dentAdd(d, lx, Y, .30, .42 + k * .4, dx * k * .3, dy * k * 1.3, 0, 0); }
    else { const side = kind === 2 || Math.abs(dx) > .28 ? Math.sign(Math.abs(dx) > .28 ? -dx : lx || 1) : 0; for (const q of [-.66, 0, .66]) if (!side || q === 0 || Math.sign(q) === side) dentAdd(d, q * hw, Y, .56 + Math.random() * .12, .52 + k * .75, dx * k * .35 + (Math.random() - .5) * k * .25, dy * k * rn(), (Math.random() - .35) * k * .3, 0); }
    if (k > .10) dentAdd(d, (Math.random() - .5) * .5, Y + dy * .72, inf.h * .62, .55 + k * .6, 0, dy * k * .25, k * .42 * rn(), 0); // bonnet or boot lid buckles
    if (front && im > 8) { broke = true; crackFront(c, d, im, clamp(lx / hw, -1, 1)); } if (rear && im > 8.5) { broke = true; dentAdd(d, 0, inf.back + (inf.eye[1] - inf.back) * .42, inf.h * .83, .72, 0, 0, 0, -1); }
  } else {
    X = -Math.sign(dx || 1) * hw; Y = clamp(ly, inf.back + .25, inf.hl - .25); dentAdd(d, X, Y, .62, .46 + k * .8, dx * k * rn(), dy * k * .3, 0, 0); if (kind !== 1 && k > .08) dentAdd(d, X, clamp(Y + (Math.random() < .5 ? -.7 : .7), inf.back + .2, inf.hl - .2), .55, .45 + k * .6, dx * k * .7 * rn(), 0, 0, 0);
    if (im > 6 && Y < inf.eye[1] + 1 && Y > inf.eye[1] - 2) { broke = true; dentAdd(d, X * .84, clamp(Y, inf.eye[1] - 1.1, inf.eye[1] + .45), inf.h * .81, .52, 0, 0, 0, -1); if (X < 0) (d.ckL = d.ckL.filter(e => e[7] >= 0)).push([-.74, -.35, .02, .5, 0, 0, 0, -1]); ckPack(d); }
  }
  // lamps, wheels and the way it pulls
  [[-.74, 1], [.74, 1], [-.74, -1], [.74, -1]].forEach(([a, e], i) => { const q = Math.hypot(a * hw - X, (e > 0 ? inf.hl : inf.back) - Y); if (q < .55 + k * 1.4 && k > .06 && (kind !== 0 && kind !== 2 || true)) { if (!(d.lamp >> i & 1) && im > 4) { d.lamp |= 1 << i; broke = true; } } });
  if (k > .07) { let w = 0, b = 9; inf.ws.forEach((q, i) => { const s = Math.hypot(q[0] - X, q[1] - Y); if (s < b) { b = s; w = i; } }); w = Math.min(w, 3); d.toe[w] = clamp(d.toe[w] + (Math.random() - .5) * k * .9, -.20, .20); d.pull = clamp(d.pull - Math.sign(X || 1) * k * .30 * Math.min(1, Math.abs(X) / hw + .2) * (rear ? .3 : 1), -.17, .17); d.sag[0] = clamp(d.sag[0] + Math.sign(X || 0) * k * .05, -.035, .035); d.sag[1] = clamp(d.sag[1] - (front ? 1 : rear ? -1 : 0) * k * .035, -.024, .024); }
  dentPack(d); R.shKey = c.parked ? '' : R.shKey; const z = (c.z || 0) + (c.fly || 0) + .55; sparks(wx, wy, z, nx, ny, im); if (im > 3.5) debris(c, wx, wy, z, nx, ny, im, broke); if (broke) sndGlass(clamp(im / 14, .3, 1)); if (im > 5) sndBang(im);
  if (mine) { hud(); if (!S.cam && im > 10 && front && !d.bag && S.mode === 'drive') { d.bag = 1; airbag(); } if (d.hp <= 0 && hp0 > 0) { toast(S.mode === 'fly' ? 'Schwer beschädigt. Lande und repariere das Auto.' : 'Totalschaden. Halt an und tippe auf „Reparieren“.', 6); sndBuzz(); } else if (d.hp < .5 && hp0 >= .5) toast('Schwerer Schaden. Der Motor verliert Leistung.'); }
  else if (c.npc) { if (d.hp < .42) { c.piece = null; c.left = true; c.wreck = true; } else c.stun = Math.max(c.stun || 0, 3 + im * .5); } else if (c.parked && im > 3 && !Wreck.alarm) Wreck.alarm = { c, t: 6.5, b: 0 };
}
function crackFront(c, d, im, side) { // cracked windscreen, seen from outside and from the driver's seat
  const inf = W.carInfo[c.model], n = im > 15 ? 2 : 1; for (let k = 0; k < n; k++) { const x = clamp(side * .3 + (Math.random() - .3) * .5, -.45, .5), z = -.06 + Math.random() * .14, y = (.309 - .909 * z) / .416, r = .30 + clamp(im / 40, 0, .5); if (d.ckL.filter(e => e[7] >= 0).length < 3) d.ckL.push([x, y, z, r, 0, 0, 0, 0]); if (d.L.filter(e => e[7] === 0 && !e[4] && !e[5] && !e[6]).length < 2) d.L.push([x + inf.eye[0] - Cock.eye[0], y + inf.eye[1] - Cock.eye[1], z + inf.eye[2] - Cock.eye[2], r * 1.3, 0, 0, 0, 0]); } while (d.L.length > 12) d.L.shift(); ckPack(d);
}
function ckPack(d) { const q = d.ck || (d.ck = { id: 'c' + d.id, n: 0, A: new Float32Array(48), B: new Float32Array(48) }); q.L = d.ckL; dentPack(q); }
// sliding along something: sparks and scratches
function scrape(c, wx, wy, n, v) {
  if (!dmgOn() || !SPEC[c.model]) return; const z = (c.z || 0) + (c.fly || 0) + .3 + Math.random() * .5; if (Math.random() < .5) sparks(wx, wy, z, n[0], n[1], v * .18, velOf(c)); if (SPEC[c.model].bike || S.time < (c.scr || 0)) return; c.scr = S.time + .25; const d = dmgOf(c), [x, y] = toCar(c, wx - c.x, wy - c.y); dentAdd(d, x, y, .55 + Math.random() * .3, .62, 0, 0, 0, .55 + Math.random() * .3); d.L.length > 12 && d.L.shift(); dentPack(d); d.hp = Math.max(Math.min(d.hp, .25), d.hp - .003); if (c === S.car) { sndScrape(clamp(v / 24, .2, 1)); hud(); }
}

// ---------------------------------------------------------------- things that fly off
function sparks(x, y, z, nx, ny, im, v) { const n = Math.min(26, Math.round(im * 1.6)); for (let i = 0; i < n && Wreck.sparks.length < 120; i++) { const s = 2 + Math.random() * im * .55; Wreck.sparks.push({ x, y, z, u: nx * s + (Math.random() - .5) * im * .9 + (v ? v[0] * .5 : 0), v: ny * s + (Math.random() - .5) * im * .9 + (v ? v[1] * .5 : 0), w: 1 + Math.random() * 4.5, t: .25 + Math.random() * .5 }); } }
function debris(c, x, y, z, nx, ny, im, glass) {
  if (!Wreck.ok) return; const col = PAINT[c.col % PAINT.length], v = velOf(c), add = (m, k, o) => { if (Wreck.bits.length > 46) Wreck.bits.shift(); const s = 1 + Math.random() * im * .28; Wreck.bits.push(Object.assign({ m, x: x + (Math.random() - .5) * .8, y: y + (Math.random() - .5) * .8, z: z + (Math.random() - .3) * .4, u: nx * s + v[0] * .45 + (Math.random() - .5) * 4, v: ny * s + v[1] * .45 + (Math.random() - .5) * 4, w: 1.5 + Math.random() * 3.6, h: Math.random() * 6.3, p: Math.random() * 6.3, r: Math.random() * 6.3, a: (Math.random() - .5) * 16, b: (Math.random() - .5) * 14, c: m === 'bitg' ? WHITE : col, s: k, t: 45 }, o)); };
  const n = clamp(Math.round(im * .55), 2, 9); for (let i = 0; i < n; i++) add(Math.random() < .55 ? 'bitp' : 'bitd', .6 + Math.random() * .7); if (glass) for (let i = 0; i < 4; i++) add('bitg', .8 + Math.random() * .5); const d = c.dmg; if (im > 9 && !(d.parts & 1)) { d.parts |= 1; add('bitb', 1, { a: 3, b: 2, h: c.h }); } if (im > 7 && !(d.parts & 2) && Math.random() < .6) { d.parts |= 2; add('bitr', 1); }
}
function crashStep(dt) {
  for (let i = Wreck.sparks.length - 1; i >= 0; i--) { const q = Wreck.sparks[i]; q.t -= dt; if (q.t <= 0) { Wreck.sparks.splice(i, 1); continue; } q.w -= 9.8 * dt; q.x += q.u * dt; q.y += q.v * dt; q.z += q.w * dt; const g = groundZ(q.x, q.y) + .03; if (q.z < g) { q.z = g; q.w *= -.45; q.u *= .7; q.v *= .7; } }
  for (let i = Wreck.bits.length - 1; i >= 0; i--) { const q = Wreck.bits[i]; q.t -= dt; if (q.t <= 0 || Math.hypot(q.x - S.x, q.y - S.y) > 140) { Wreck.bits.splice(i, 1); continue; } if (q.rest) continue; q.w -= 9.8 * dt; q.x += q.u * dt; q.y += q.v * dt; q.z += q.w * dt; q.p += q.a * dt; q.r += q.b * dt; const g = groundZ(q.x, q.y) + .02; if (q.z < g) { q.z = g; if (g < -2.5) { Wreck.bits.splice(i, 1); continue; } if (q.w < -1.2) { q.w *= -.32; q.u *= .55; q.v *= .55; q.a *= .5; q.b *= .5; } else { q.w = 0; const k = Math.exp(-dt * 5); q.u *= k; q.v *= k; const flat = 1 - Math.exp(-dt * 9), P = Math.round(q.p / Math.PI) * Math.PI, Q = Math.round(q.r / Math.PI) * Math.PI; q.a = q.b = 0; q.p = lerp(q.p, P, flat); q.r = lerp(q.r, Q, flat); if (Math.hypot(q.u, q.v) < .05 && Math.abs(q.p - P) < .02) q.rest = true; } } }
  const A = Wreck.alarm; if (A) { A.t -= dt; A.b -= dt; if (A.t <= 0 || !A.c.dmg) { A.c.state = 0; Wreck.alarm = null; } else { A.c.state = 4 | (A.t * 2.4 % 1 < .5 ? 2 : 0); if (A.b <= 0) { A.b = .62; sndBeep(clamp(1.1 - Math.hypot(A.c.x - S.x, A.c.y - S.y) * .03, 0, .7)); } } }
  Wreck.t -= dt; const slow = Wreck.t <= 0; if (slow) Wreck.t = .5;
  for (const c of Wreck.cars) {
    const d = c.dmg; if (!d) { Wreck.cars.delete(c); continue; } const far = Math.hypot(c.x - S.x, c.y - S.y);
    if (slow && far > 170 && c !== S.car && c !== S.mine) { c.dmg = null; c.flat = 0; Wreck.cars.delete(c); if (c.wreck) { c.wreck = c.left = false; if (Cars.list.includes(c)) trafficSpawn(c, S.x, S.y, false) || Cars.list.splice(Cars.list.indexOf(c), 1); } continue; }
    if (far > 110 || !R.prog.puff || R.space) continue; const hp = d.hp; if (hp < .55) { d.smoke += dt * (hp <= 0 ? 11 : hp < .25 ? 8 : 4) * (R.q.small ? .7 : 1); while (d.smoke > 1) { d.smoke--; const inf = W.carInfo[c.model], [ax, ay] = toMap(c, (Math.random() - .5) * .9, inf.hl - .75), v = velOf(c), dark = hp <= 0 ? .10 : hp < .25 ? .22 : .62, own = c === S.car && !S.cam; puff([c.x + ax, c.y + ay, (c.z || 0) + (c.fly || 0) + inf.h * .62], [v[0] * .55 + Math.random() - .5, v[1] * .55 + Math.random() - .5, 1.3 + Math.random() * 1.1], .16, hp <= 0 ? 1.7 : 1.05, hp <= 0 ? 3 : 2, (hp < .25 ? .62 : .34) * (own ? .45 : 1), [dark, dark, dark * 1.02]); } }
  }
}
// sparks and flames
function crashGlows(cam, add) {
  const k = [1.6, 2.2, .35][R.preset]; for (const q of Wreck.sparks) add(q.x, q.y, q.z, .05 + .02 * q.t, [14 * k, 7 * k, 1.8 * k]);
  for (const c of Wreck.cars) { const d = c.dmg; if (!d || d.hp > .10 || Math.hypot(c.x - cam[0], c.y - cam[1]) > 160) continue; const i = W.carInfo[c.model], s = 1 - d.hp * 8, own = c === S.car && !S.cam ? .5 : 1; for (let q = 0; q < 9; q++) { const a = Math.sin(q * 7.3 + S.time * 9) * .34, t = (S.time * (1.3 + q * .11) + q * .37) % 1, [x, y] = toMap(c, a + (q % 3 - 1) * .3, i.hl - .75 + Math.cos(q * 4.1) * .28), h = (c.z || 0) + (c.fly || 0) + i.h * .60 + t * .95; add(c.x + x, c.y + y, h, (.42 - t * .28) * s, [3.4 * k * (1 - t) * own, 1.25 * k * (1 - t) * (1 - t) * own, .22 * k * (1 - t) * own]); } const [x, y] = toMap(c, 0, i.hl - .5); add(c.x + x, c.y + y, (c.z || 0) + (c.fly || 0) + .06, 3 * s, [.10 * k, .04 * k, .01 * k], true); }
}
function bitsQueue(P, cam, shadow) { const t = Cars.tmp; for (const q of Wreck.bits) { const d = Math.hypot(q.x - cam[0], q.y - cam[1]); if (d > (shadow ? 30 : 75)) continue; put(t, carRot(q.h, q.p, q.r), q.x, q.y, q.z, q.s * Math.min(1, q.t), q.c, 0); queue(q.m, t, 0, 1, KWHEEL); } }

// ---------------------------------------------------------------- what it does to driving, and the repair
function dmgDrive(c, inp) { const d = c.dmg; if (!d) return; const hp = d.hp; if (hp <= 0) { inp.throttle = 0; inp.boost = 0; inp.hand = true; if (c.v < 0) inp.brake = 0; } else { inp.throttle *= .40 + .60 * Math.pow(hp, .8); if (hp < .3 && Math.sin(S.time * 5.3) + Math.sin(S.time * 13.1) > 1.05) inp.throttle *= .25; } inp.steer = clamp(inp.steer + d.pull * sstep(3, 15, Math.abs(c.v)), -1, 1); }
const repairCost = c => Math.min(S.credits, Math.round((30 + 270 * (1 - c.dmg.hp)) / 10) * 10);
function mend(c) { if (!c || !c.dmg) return; Wreck.cars.delete(c); c.dmg = null; c.scr = 0; c.flat = 0; }
function repair() { const c = S.car; if (!c || !c.dmg || S.fading) return; const k = repairCost(c); fade(() => { S.credits -= k; Save.set('credits', S.credits); mend(c); c.v = 0; hud(); sndGood(); toast('Repariert. Das Auto ist wieder wie neu.'); }, 450); sndRatchet(); }
Acts.push(() => { const c = S.car; if (S.mode !== 'drive' || !c || !c.dmg || !c.model || Math.abs(c.v) > 1.2 || c.dmg.hp > .93 && c.dmg.n < 3) return null; return { icon: 'wrench', t: 'Reparieren', n: repairCost(c) ? kronen(repairCost(c)) + ' Münzen' : 'gratis', f: repair }; });
function airbag() { const e = $('bag'); e.hidden = false; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); clearTimeout(Wreck.bagT); Wreck.bagT = setTimeout(() => { e.hidden = true; }, 2600); }
async function bitsLoad() { try { const [h, b] = await loadPack('a/bits.json'); await rest(20); if (R.lost) return; buildMeshes(h, b); Wreck.ok = true; await dentLoad(); } catch (e) { console.warn('bits', e); } }
