// The rocket car can fly (the settings allow it for every car): the wheels fold flat, thrusters carry it, and it lands on any piece of ground.
'use strict';
const steerK = () => .5 + (Opt.steer - 1) * .28; // strength of the steering, 1 to 10 in the settings
const canFly = c => !!(c && c.model && !c.rover && (SPEC[c.model].flug || !SPEC[c.model].bike && (Opt.fly === 'all' || Opt.fly === 'one' && c.model === 'raketa')) && !(c.dmg && c.dmg.hp <= 0));

// what lies below: height and kind (0 ground, 1 water, 2 roof)
const Floor = { z: 0, k: 0 };
function floorAt(x, y, z) {
  let g = groundZ(x, y), k = 0; if (R.space) { Floor.z = g; Floor.k = 0; return Floor; } if (g < -2.58) { g = -2.62; k = 1; } else if (Insel.on && cityOut(x, y)) { const w = seeZ(x, y); if (w !== undefined && w > g) { g = w + .08; k = 1; } } const l = W.cg.get(Math.floor(x / 20) + ',' + Math.floor(y / 20)); if (l) { for (const r of l.r) if (!r.innen && r[4] <= z + .9 && r[4] > g + .6 && x > r[0] - .4 && x < r[2] + .4 && y > r[1] - .4 && y < r[3] + .4) { g = r[4] + .08; k = 2; } }
  Floor.z = g; Floor.k = k; return Floor;
}

const aloft = c => !c || c.boat ? false : c.plane ? !!c.air : c.hover ? c.fly - floorAt(c.x, c.y, c.fly).z > 1.5 || Floor.k > 0 : c.fly > 1.5;
function settle(c) { if (c) c.taucht = false; if (!c || !c.hover) return; c.hover = c.land = c.out = false; c.z = groundZ(c.x, c.y); c.fly = c.fold = c.vz = c.dz = 0; c.pitch = c.roll = 0; c.rot = carRot(c.h, 0, 0); }

function takeOff(nass) { // nass: over or in the water even a broken rocket car still gets up
  const c = S.car, geht = canFly(c) || nass && jetCar(c); if (S.mode === 'drive' && c && c.model && !geht) { toast(c.dmg && c.dmg.hp <= 0 ? 'Das Auto ist zu kaputt zum Fliegen. Halt an und reparier es.' : isBike(c) ? 'Fliegen kann nur die Raketa Zwei. Du findest sie in der Garage.' : 'Fliegen kann nur das Raketenauto. In den Einstellungen kannst du es allen Autos erlauben.', 4.5); return; } if (!geht || S.mode !== 'drive') return; const z = c.z || 0; Object.assign(c, { hover: true, fly: z, z: 0, dz: 0, vz: 0, lift: 1.3, land: false, out: false, fold: c.fold || 0, pp: 0, pv: 0, rr: 0, rv: 0, state: R.preset === 2 ? 2 : 0 }); c.wa = c.ww = 0; c.lean = 0; S.mode = 'fly'; In.up = 0; In.hand = false; sndLift(true); hud(); hint('hover');
}
function touchDown(c) { // wheels are out again, back on the road
  const out = c.out; c.hover = c.land = c.out = false; c.z = c.fly; c.fly = 0; c.vz = 0; c.dz = 0; c.gp = c.gr = 0; c.sa = 0; c.zl = undefined; c.jmp = 0; c.zv = 0; c.rauf = 0; c.v = clamp(c.v, -8, SPEC[c.model].vmax ? 1e15 : 60); if (isBike(c)) c.lean = c.pp = c.wa = c.ww = 0; S.mode = 'drive'; In.up = 0; sndLift(false); S.shake = Math.max(S.shake || 0, .05); hud(); Job.route = null; if (out) leave();
}

function stepHover(dt) {
  if (S.car.taucht) { stepTauch(dt); return; }
  const c = S.car, k = In.keys, e = q => 1 - Math.exp(-dt * q), sp = SPEC[c.model], K = Math.sqrt(steerK()), jet = c.fuel !== undefined, hp = c.dmg ? .45 + .55 * c.dmg.hp : 1;
  const gas = clamp(In.gas + (k.KeyW || k.ArrowUp ? 1 : 0), 0, 1), brk = clamp(In.brake + (k.KeyS || k.ArrowDown ? 1 : 0), 0, 1), st = clamp(In.steer + In.arrow + (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0), -1, 1), hand = clamp(In.up + (k.Space ? 1 : 0) - (k.KeyC || !jet && k.ShiftLeft ? 1 : 0), -1, 1); if (c.rauf && (hand < 0 || brk > .5)) { c.rauf = 0; toast('Du steuerst wieder selbst', 2.5); } if (c.runter && (hand > 0 || c.rauf || !jetCar(c) || wasserZ(c.x, c.y) === undefined)) c.runter = 0; const up = c.rauf ? 1 : c.runter ? -1 : hand; if (up) { c.lift = 0; if (up > 0) c.land = c.out = false; }
  const boost = jet ? burn(c, dt, c.rauf) : 0, s = Math.abs(c.v), top = (38 + sp.top * .58) * hp, a = c.land ? 0 : boost > .2 ? 1 : gas; c.v += (a * (9 + sp.p * .55) * hp * clamp(1.12 - Math.pow(Math.max(0, c.v) / top, 2), 0, 1) + boost * (sp.vmax ? rocketPush(c.v, sp) : 44 * clamp(1.1 - Math.max(0, c.v) / 185, 0, 1)) - brk * (c.v > .6 ? 30 + c.v * (c.v > 200 ? .65 : .12) : 9 * clamp(1 + c.v / 9, 0, 1)) - c.v * (a ? .03 : c.land ? .9 : .20)) * dt; if (!a && !brk && !boost && s < .25) c.v = 0;
  c.yr = lerp(c.yr, st * K * Math.max(.17, 1.30 / (1 + s * .013)), e(4.2)); c.vl = lerp(c.vl, -c.yr * c.v * .17, e(2.8)); c.steer = lerp(c.steer || 0, st * (sp.bike ? .06 : .34), e(6)); let im = 0, F, h = 9;
  // several short steps, so that nothing is skipped at full thrust
  for (let i = 0, n = Math.max(1, c.fly > 860 || farOut(c.x, c.y) ? 1 : Math.min(240, Math.ceil(s * dt / .8))), d = dt / n; i < n; i++) { c.h += c.yr * d; const f = fwdOf(c.h); c.x += (f[0] * c.v - Math.cos(c.h) * c.vl) * d; c.y += (f[1] * c.v - Math.sin(c.h) * c.vl) * d; im = Math.max(im, carWalls(c)); }
  F = floorAt(c.x, c.y, c.fly); h = c.fly - F.z; if (h < 2.2 && F.k !== 2) for (const o of nearCars(c.x, c.y, 13)) { const q = carCar(c, o); if (q && o.parked && !LooseL.includes(o)) LooseL.push(o); im = Math.max(im, q); }
  // over water and roofs the car floats a little above the surface
  if (c.lift > 0) c.lift -= dt; c.halt = up ? Math.min(3.4, (c.halt || 0) + dt) : 0; let vt = up * (7 + Math.min(s, 60) * .17 + clamp(s - 220, 0, 3000) * .06) * (1 + boost * .8) * (jet ? 1 + c.halt * .62 : 1); // held longer, the rocket car rises and sinks faster
  if (jet && up > 0 && boost > .2) vt += clamp(c.fly - 150, 0, 5000) * .2 * boost; if (c.rauf) vt = Math.max(vt, Math.min(3000, 40 + c.fly * .42)); if (c.sink) { if (hand || boost > .2 || c.fly < 660) c.sink = 0; else vt = -Math.min(170, (c.fly - 600) * .5); } if (!up && c.lift > 0) vt = 3.4; if (c.land) vt = -clamp(h * .9, 1.1, 12); const low = F.k ? .55 : 0; if (vt < 0) vt = Math.max(vt, -Math.max(0, h - low) * (h > 6 ? 3 : 1.6) - (F.k ? 0 : .7)); c.vz = bergHilf(c, lerp(c.vz, vt, e(3.2))); c.fly += c.vz * dt; if (up < 0 && F.k === 1 && c.fly < F.z + .9 && jetCar(c)) { if (tauchBar(c)) { tauchAn(c); return; } c.runter = 0; } if (c.fly < F.z + low) { c.fly = lerp(c.fly, F.z + low, e(12)); if (c.vz < 0) c.vz = 0; }
  if (R.space) { if (c.fly > moonZ(c.x, c.y) + 260) { if (!S.fading) moonLeave(); } else confine(c, S.x, S.y, -522); } else if (jet) { if (c.fly > OBEN) allOben(c); else if (c.fly > 1200 && c.vz > 15 && !Sp.ready) Guard.quiet(spaceLoad()); } else if (c.fly > 1200) { c.fly = 1200; c.vz = Math.min(0, c.vz); if (up > 0 && S.time > (c.top || 0)) { c.top = S.time + 20; toast('Höher geht es nur mit dem Raketenauto oder mit der Rakete vor dem Strand.'); } } c.fold = clamp((c.fold || 0) + dt * (h < 2.6 && (c.land || up < 0) && !F.k ? -2.4 : 1.9), 0, 1);
  if (im > 1.2 && S.time > (S.hitT || 0)) { sndCrash(im); S.shake = Math.min(.5, im * .035); S.hitT = S.time + .35; jobBump(im); }
  weltWrap(c); if (jet) tempoStep(c, c.fly);
  c.ax = lerp(c.ax || 0, (a - brk) * 6 + boost * 10, e(4)); c.pitch = lerp(c.pitch, clamp(c.vz / (s + 18) * 1.1, -.42, lerp(.42, 1.32, sstep(70, 420, c.vz))) - c.ax * .010, e(2.8)); c.roll = lerp(c.roll, -clamp(c.yr * c.v * .017, -.7, .7) - st * .10, e(3.4)); c.dz = Math.sin(S.time * 1.9) * .03 * clamp(h, 0, 1); c.rot = carRot(c.h, c.pitch, c.roll); c.spin -= c.v * .05 * dt; c.state = (brk > .05 ? 1 : 0) | (R.preset === 2 ? 2 : 0);
  if (h < 3 && R.prog.puff && Math.random() < dt * 12) { const an = Math.random() * 6.283, q = [Math.cos(an), Math.sin(an)], w = F.k === 1, f = fwdOf(c.h); puff([c.x + q[0] * 1.3, c.y + q[1] * 1.3, F.z + .1], [q[0] * (3 + Math.random() * 3) + f[0] * c.v * .5, q[1] * (3 + Math.random() * 3) + f[1] * c.v * .5, .5], .3, w ? 1.1 : 1.6, .9, (w ? .34 : .11) * (1 - h / 3), w ? [1.45, 1.5, 1.52] : [.75, .68, .58]); }
  S.thr = Math.max(gas, Math.abs(up) * .7, .25); S.brk = brk; S.x = c.x; S.y = c.y; S.z = c.fly; Stats.odo += s * dt; look(dt, s > 3);
  if (!F.k && h < .09 && (up < 0 || c.land) && isLand(c.x, c.y)) touchDown(c); else if (c.land && F.k && h < .9) { c.land = c.out = false; toast(F.k === 1 ? 'Hier ist nur Wasser. Lande am Strand oder auf der Straße.' : 'Auf dem Dach geht es nicht. Such dir eine freie Stelle am Boden.'); }
}
function hoverG() { const c = S.car; if (c.taucht) { c.hoch = c.hoch ? 0 : 1; return; } if (jetCar(c) && tauchHier(c)) { c.runter = c.runter ? 0 : 1; return; } if (c.land) { c.land = c.out = false; c.lift = .5; } else { c.land = true; c.lift = c.rauf = 0; } } // the key G while it flies
Acts.push(() => { const c = S.car; if (S.mode !== 'fly' || !c || !c.hover) return null; return c.land ? { icon: 'wing', t: 'Weiterfliegen', n: '', f: () => { c.land = c.out = false; c.lift = .5; } } : { icon: 'down', t: 'Landen', n: Math.max(0, Math.round(c.fly - Floor.z)) + ' m bis zum Boden', f: () => { c.land = true; c.lift = 0; } }; });
