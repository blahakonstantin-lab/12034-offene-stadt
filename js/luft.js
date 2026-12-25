// Things that fly and can be bought: helicopter, biplane, seaplane, delta jet, balloon, jet pack. The hall at the airport, tricks, landing on roofs and on the ship.
'use strict';
// neu: comes with the pack luft.json; raw: no flight deck, the machine itself is seen from inside; hover: rises straight up (see HOVER); prop: place of the propeller; cam: distance of the outside view, cull: radius for drawing
Object.assign(PLANES, {
  heli: { neu: true, raw: true, hover: 'heli', mesh: 'heli', name: 'Libelle', kind: 'Hubschrauber', top: 73, vr: 0, len: 9, r: 1.6, span: 5, door: 1.5, doorY: .6, base: 1.6, cam: 15, cull: 7, lod: [34, 130], gear: false, loa: 12.4 },
  doppel: { neu: true, raw: true, mesh: 'doppel', name: 'Rotfuchs', kind: 'Doppeldecker', p: 6.2, top: 68, vr: 17, roll: 1.05, turn: 1.7, len: 6.4, r: 1.1, span: 4.3, door: 1.0, doorY: -.7, base: 1.6, cam: 11.5, cull: 5.5, lod: [26, 100], gear: false, prop: [0, 1.86, 1.30], stunt: true, loa: 6.5 },
  wasser: { neu: true, raw: true, mesh: 'wasser', name: 'Kormoran', kind: 'Wasserflugzeug', p: 5.6, top: 72, vr: 21, roll: .80, turn: 1.4, len: 8.6, r: 1.9, span: 6.5, door: 2.2, doorY: .6, base: 2.6, cam: 14.5, cull: 7.5, lod: [30, 120], gear: false, prop: [0, 3.32, 2.37], float: true, loa: 9 },
  delta: { neu: true, raw: true, mesh: 'delta', name: 'Pfeil', kind: 'Düsenjet', p: 27, top: 430, vr: 60, roll: 1.20, turn: 3.0, len: 14.4, r: 1.5, span: 4.5, door: 1.8, doorY: 3.4, base: 2.0, cam: 19, cull: 9, lod: [44, 180], stunt: true, loa: 14.8 },
  ballon: { neu: true, raw: true, hover: 'ballon', mesh: 'ballon', name: 'Wolke 7', kind: 'Heißluftballon', top: 9, vr: 0, len: 1.6, r: 1.2, span: 1, door: 1.0, doorY: 0, base: 9, cam: 34, cull: 15, tall: 13, lod: [70, 260], gear: false, stand: true, loa: 24 },
  pack: { neu: true, raw: true, hover: 'pack', mesh: 'pack', name: 'Floh', kind: 'Düsenrucksack', top: 34, vr: 0, len: .8, r: .6, span: .5, door: .3, doorY: .4, base: 1.0, cam: 5.2, cull: 2, lod: [16, 1e9], gear: false, stand: true, loa: .8 }
});
// how they answer: push, air drag, backwards, turning, up, down, quickness, distance to walls, height over water, highest point
const HOVER = {
  heli: { acc: 9.6, drag: .13, back: 12, yaw: 1.15, up: 9, down: 7.5, e: 2.1, R: 2.8, low: 1.1, max: 1600, spool: 1.8, nose: .17, bank: .017 },
  ballon: { acc: .95, drag: .10, back: 4, yaw: .42, up: 3.8, down: 2.8, e: .55, R: 1.3, low: .12, max: 1900, spool: .5, nose: .012, bank: .004, tall: 8.2 },
  pack: { acc: 16, drag: .47, back: 12, yaw: 1.75, up: 10, down: 9, e: 3.4, R: .7, low: .5, max: 9000, turbo: 1389, spool: .25, nose: .30, bank: .020 }
};
const Luft = { state: 0, sale: [] }, HALLE = { x: 590, y: -986 }, FLOAT = SEA_ => SEA_ - .36; // how deep the floats lie in the water
// places in front of and inside the hall: aircraft, x, y, heading, seen from: distance, height of the middle, sway of the view
const LUFTP = [['heli', -34, .5, Math.PI, 17, 1.7], ['doppel', -21, -.5, Math.PI, 12, 1.5], ['pack', -8, -3, Math.PI, 5.2, 1.0], ['kit', 6.5, 0, Math.PI, 13, 1.5], ['delta', 20.5, -1, Math.PI, 19, 1.6], ['wasser', 34, 0, Math.PI, 16, 2.2], ['biz', -33, -52, 2.55, 25, 2.0], ['jet', 22, -72, 2.95, 50, 4.2], ['ballon', -66, -20, 2.6, 41, 10.5]].map(q => ({ m: q[0], x: HALLE.x + q[1], y: HALLE.y + q[2], h: q[3], d: q[4], mid: q[5] }));
const onApron = (x, y) => Math.abs(x - HALLE.x) < 62 && y > -1121 && y < -1004 || Math.abs(x - 509) < 20 && Math.abs(y + 1092) < 12 || Math.abs(x - HALLE.x) < 6 && y > -968 && y < -930 || Math.abs(x - HALLE.x) < 43.2 && Math.abs(y - HALLE.y) < 20.2;

async function luftLoad() {
  if (Luft.state || Port.state !== 2 || Markt.state !== 2) return; Luft.state = 1;
  try {
    const [h, b] = await loadPack('a/luft.json'); await rest(30); if (R.lost) return; buildMeshes(h, b); for (const k in PLANES) if (h.info[PLANES[k].mesh]) Object.assign(PLANES[k], { eye: h.info[PLANES[k].mesh].eye, jets: h.info[PLANES[k].mesh].jets, mast: h.info[PLANES[k].mesh].mast, tail: h.info[PLANES[k].mesh].tail });
    const add = (m, x, y, hd, lod, rad, o) => Port.list.push({ m, x, y, z: 0, h: hd || 0, lod, rad, c: WHITE, w: 0, s: 1, hgt: 4, ...o }), X = HALLE.x, Y = HALLE.y; add('fhalle', X, Y, 0, [260], 48, { hgt: 20 }); for (const s of [-1, 1]) { addRect([X + s * 43 - .3, Y - 20, X + s * 43 + .3, Y + 20, 5]); addRect([X + (s < 0 ? -43 : 3.6), Y + 19.8, X + (s < 0 ? -3.6 : 43), Y + 20.2, 14]); }
    for (const x of [-28, 13.5, 27]) addRect([X + x - 2.4, Y + 18.1, X + x + 2.4, Y + 19.1, 1.9]); addRect([X - 16.2, Y + 17.2, X - 5.4, Y + 18.4, 1]); add('dreh', X - 8, Y - 3, 0, null, 4, { hgt: 1, far: 320 });
    for (const p of LUFTP) {
      const s = PLANES[p.m], c = { plane: s, name: s.name, sale: true, x: p.x, y: p.y, z: p.m === 'pack' ? .165 : 0, h: p.h, col: airCol(p.m), fly: 0, v: 0, thr: 0, spin: 0, state: 0, pa: .4 }; c.rot = carRot(c.h, 0, 0); p.car = c; Luft.sale.push(c); const f = fwdOf(p.h); if (p.m === 'ballon') { addCirc(p.x, p.y, 1.25); add('stele', p.x + 3.2, p.y - 3.4, Math.PI, null, 1, { hgt: 2, far: 160 }); continue; }
      for (let o = -s.len * .42; o <= s.len * .40; o += Math.max(.9, s.r * 1.1)) addCirc(p.x + f[0] * o, p.y + f[1] * o, s.r * .72); const g = Math.min(8, s.len * .55 + 1.6), q = [p.x + f[0] * g - 2.6, p.y + f[1] * g]; add('stele', q[0], q[1], .35, null, 1, { hgt: 2, far: 160 }); addCirc(q[0], q[1], .2);
    }
    for (const x of [-52, -30, 30, 52]) add('lantern', X + x, Y + 27, 0, [24], 1, { far: 260 }); for (const x of [-40, -14, 14, 40]) { Port.palms.push([X + x, Y + 30, x * 1.7, 1]); addCirc(X + x, Y + 30, .3); }
    for (const z of KREISE) { add(z.m, z.x, z.y, 0, null, 11, { z: groundZ(z.x, z.y), hgt: 6, far: 1500, c: PAINT[5] }); addCirc(z.x + 10.2, z.y + 3.2, .12); } Port.list.sort((a, b) => a.m < b.m ? -1 : 1); Areas.unshift({ x0: X - 70, x1: X + 62, y0: Y - 112, y1: Y + 36, name: 'Flugzeughalle' }); Luft.state = 2; R.shKey = ''; R.cubeInit = false; if (Hub.on && Hub.tab === 'map') bigDraw();
  } catch (e) { console.warn('luft', e); Luft.state = 3; }
}
const airCol = m => Own.col[m] === undefined ? { heli: 4, doppel: 5, wasser: 14, delta: 3, ballon: 5, pack: 9, kit: 8, biz: 4, jet: 13 }[m] || 0 : Own.col[m], airShop = m => SHOP.findIndex(q => q.m === m);
Acts.unshift(() => {
  if (Luft.state !== 2 || S.mode !== 'walk' || R.space || S.deck || Math.abs(S.x - HALLE.x) > 90 || Math.abs(S.y - HALLE.y + 30) > 95) return null; let b = null, bd = 4.4; for (const p of LUFTP) { const s = PLANES[p.m], f = fwdOf(p.h), rx = S.x - p.x, ry = S.y - p.y, a = clamp(rx * f[0] + ry * f[1], -s.len * .5, s.len * .5), d = Math.hypot(rx - f[0] * a, ry - f[1] * a) - s.r; if (d < bd) { bd = d; b = p; } } if (!b) return null; const s = PLANES[b.m], i = airShop(b.m), mine = owns(SHOP[i]);
  return { icon: 'plane', t: mine ? 'Losfliegen' : 'Ansehen', n: s.kind + ' ' + s.name, f: () => { sndUi(); if (mine) { driveOwn(b.m, airCol(b.m)); } else { Show.at = null; Show.i = i; hubOpen('cars'); } } };
});

// ---------------------------------------------------------------- one's own machine: on the runway, in the harbour, or right here when it can rise straight up
const shipPad = b => b.hull === 'mega' ? [0, 20.4, 6.10, 4.7] : b.hull === 'cruise' ? DECKS.cruise.pad : null, onShip = c => { for (const b of Sea.boats.concat(Net.boats)) { const Q = shipPad(b); if (!Q || !b.rot || Math.hypot(b.x - c.x, b.y - c.y) > Q[1] + 20) continue; const m = b.rot, d = [c.x - b.x, c.y - b.y, c.fly - b.z], l = [0, 1, 2].map(i => m[i] * d[0] + m[i + 3] * d[1] + m[i + 6] * d[2]); if (Math.hypot(l[0], l[1] - Q[1]) < Q[3] && l[2] > Q[2] - .9) { const p = at3(m, [l[0], l[1], Q[2]], [b.x, b.y, b.z]); return { ship: b, z: p[2], l: [l[0], l[1], Q[2]] }; } } return null; };
function flyFloor(c) { const q = c.plane.hover === 'ballon' ? null : onShip(c); if (q) return { z: q.z, k: 3, ship: q.ship, l: q.l }; const F = floorAt(c.x, c.y, c.fly); return { z: F.z, k: F.k }; }
function hoverSpot(s) {
  if (s.stand && s.hover === 'pack') return { x: S.x, y: S.y, h: S.yaw }; if (Math.abs(S.x - HALLE.x) < 75 && S.y < -940 && S.y > -1120) return { x: HALLE.x - 34 + (s.hover === 'ballon' ? -32 : 0), y: HALLE.y - 40, h: Math.PI };
  if (s.hover === 'ballon') { let b = PADS[0]; for (const p of PADS) if (p.name !== 'Raketenplatz' && Math.hypot(p.x - S.x, p.y - S.y) < Math.hypot(b.x - S.x, b.y - S.y)) b = p; return { x: b.x + 3, y: b.y + 3, h: 0 }; }
  let x = S.x, y = S.y; if (y < -470 && !Lands.some(f => f(x, y))) { x = clamp(x, -430, 430); y = -424; } return roadSpot(x, y, 4.6, 3.6);
}
function airGo(k, col, then) {
  const s = PLANES[k]; if (Port.state !== 2 || s.neu && Luft.state !== 2) { toast('Die Flugzeuge werden noch geladen'); return; } const c0 = S.car; if (R.space || S.mode === 'space') { spaceLeave(); S.x = 9.6; S.y = 23; } else if (c0 && (Math.abs(c0.v) > 6 || aloft(c0))) { hubClose(); toast(aloft(c0) ? 'Erst landen' : 'Erst anhalten'); return; } hubClose();
  fade(() => {
    const D = S.deck, ship = D && shipPad(D.c) && s.hover === 'heli' ? D.c : null; if (S.mine && S.mine !== c0) forget(S.mine); if (c0) { S.car = null; S.mode = 'walk'; if (c0.boat) boatRest(c0); else if (c0.plane && !c0.own) putAway(c0); else forget(c0); }
    const c = { plane: s, name: s.name, key: k, own: true, x: 0, y: 0, z: 0, h: 0, col, fly: 0, v: 0, thr: 0, spin: 0, state: 0 }; if (s.hover) { const p = hoverSpot(s); Object.assign(c, { x: p.x, y: p.y, h: p.h, fly: groundZ(p.x, p.y) }); if (ship) { const q = at3(ship.rot, shipPad(ship), [ship.x, ship.y, ship.z]); Object.assign(c, { x: q[0], y: q[1], fly: q[2], h: ship.h }); } } else if (s.float) Object.assign(c, { x: BERTH.wasser[0], y: BERTH.wasser[1], h: Math.PI, fly: FLOAT(SEA) }); else { c.gate = true; c.x = RUN.x; c.y = RUN.y; }
    Planes.push(c); if (!s.hover) goTo(c.x, c.y, c.h); else { S.deck = null; R.shKey = ''; } S.mine = c; board(c); if (then) then(c);
  }, 300);
}
const HINTL = { heli: ['Rechts steigen, dann Gas geben. Landen geht überall, auch auf Dächern.', 'Leertaste steigen, C sinken, W vorwärts. Landen geht überall, auch auf Dächern.'], ballon: ['Mit dem Pfeil nach oben zündest du den Brenner', 'Leertaste zündet den Brenner, C lässt Luft ab, W treibt dich voran'], pack: ['Pfeil nach oben hebt ab, „Rakete“ zündet bis 5000 km/h', 'Leertaste steigen, C sinken, W vorwärts, Umschalt zündet bis 5000 km/h'], float: ['Gib Gas und zieh mit dem Pfeil nach oben. Wassern geht überall auf dem Meer.', 'W Schub, Leertaste abheben. Wassern geht überall auf dem Meer.'], stunt: ['Hoch oben kannst du ein Kunststück fliegen', 'Hoch oben fliegst du mit G ein Kunststück'] };
function airHint(k) { const h = 'hint3.' + k; if (Save.get(h, 0)) return; Save.set(h, 1); toastLater(HINTL[k][TOUCH ? 0 : 1], 5.5); }
function boardHover(c) { // sits down in something that rises straight up
  S.mode = 'fly'; const ship = c.on; Object.assign(c, { z: 0, v: 0, vl: 0, vz: 0, yr: 0, thr: 0, rpm: 0, air: false, pitch: 0, roll: 0, state: 2, on: null, dz: 0, up: false }); const F = flyFloor(c); c.fly = F.z; c.on = F.ship || ship || null; c.ol = F.l; c.oh = c.on ? c.h - c.on.h : 0; c.rot = carRot(c.h, 0, 0); airHint(c.plane.hover);
}
// everything that stands on the ship's pad moves with it
function flyPin() { for (const c of Planes) { const b = c.on; if (!b) continue; if (c === S.car && c.air || !Sea.boats.includes(b) && !Net.boats.includes(b) || b.x > 9e4) { c.on = null; continue; } const p = at3(b.rot, c.ol, [b.x, b.y, b.z]), a = Math.cos(c.oh), s = Math.sin(c.oh); c.x = p[0]; c.y = p[1]; c.z = 0; c.fly = p[2]; c.h = b.h + c.oh; c.rot = mul3(b.rot, [a, -s, 0, s, a, 0, 0, 0, 1]); if (c === S.car) { S.x = c.x; S.y = c.y; S.z = c.fly; } } }
// at high speed the way of one picture is longer than a house: looks along it in short steps
function fastWall(c, f, way, r) { if (c.fly > 860 || farOut(c.x, c.y)) return null; for (let s = way; s > 0; s -= 1) { const p = { x: c.x - f[0] * s, y: c.y - f[1] * s }, n = collide(p, r, c.fly + .6); if (n) { c.x = p.x; c.y = p.y; return n; } } return null; }
function stepHover3(dt) {
  const c = S.car, s = c.plane, H = HOVER[s.hover], k = In.keys, e = q => 1 - Math.exp(-dt * q), pack = s.hover === 'pack'; let th = clamp(In.gas - In.brake + In.my + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1); const st = clamp(In.steer + In.arrow - In.mx + (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0), -1, 1), up = clamp(In.up + (k.Space ? 1 : 0) - (!H.turbo && k.ShiftLeft || k.KeyC ? 1 : 0), -1, 1), tb = H.turbo && c.air && (In.boost || k.ShiftLeft || k.ShiftRight) ? 1 : 0; if (tb && !(c.boost > .05)) sndBoost(); c.boost = lerp(c.boost || 0, tb, e(tb ? 6 : 4)); if (tb) { th = 1; S.shake = Math.max(S.shake || 0, .06); }
  c.rpm = Math.min(1, (c.rpm || 0) + dt / H.spool); const F = flyFloor(c), low = F.k === 1 ? H.low : 0; let h = c.fly - F.z - low;
  if (!c.air) {
    c.v = lerp(c.v, 0, e(7)); c.vl = 0; c.vz = 0; c.yr = lerp(c.yr || 0, 0, e(7)); c.pitch = lerp(c.pitch, 0, e(5)); c.roll = lerp(c.roll, 0, e(5)); if (!c.on) c.fly = F.z + low; if (up > 0 && c.rpm >= 1 || pack && In.jump) { c.air = true; c.on = null; c.vz = pack ? 3 : .8; c.fly += .03; } In.jump = false; th = 0;
  } else {
    const K = Math.sqrt(steerK()), v0 = Math.abs(c.v); if (tb) c.v = Math.min(H.turbo, c.v + (34 + Math.max(0, c.v) * .32) * dt); else { const q = c.v > 60 ? Math.exp(-dt * (th < 0 ? 1.4 : .55)) : 0; if (q) c.v *= q; else c.v += (th * (th > 0 ? H.acc : H.acc * .7) - c.v * H.drag * (th ? 1 : 1.7)) * dt; } if (c.v < -H.back) c.v = -H.back; if (!th && Math.abs(c.v) < .12) c.v = 0; c.yr = lerp(c.yr || 0, st * K * Math.max(H.turbo ? .20 : 0, H.yaw / (1 + v0 * .015)), e(H.e * 1.5)); c.h += c.yr * dt; c.vl = lerp(c.vl || 0, -c.yr * c.v * .22, e(2));
    let vt = (up > 0 ? up * H.up : up * H.down) * (1 + Math.max(0, v0 - 40) * .012); if (s.hover === 'ballon' && !up) vt = -.12; if (vt < 0) vt = Math.max(vt, -Math.max(.5, h * 1.5 + .35)); c.vz = lerp(c.vz, vt, e(H.e)); c.fly += c.vz * dt; const f = fwdOf(c.h), dr = s.hover === 'ballon' ? .9 * sstep(8, 60, h) : 0; c.x += (f[0] * c.v - Math.cos(c.h) * c.vl + WIND[0] * dr) * dt; c.y += (f[1] * c.v - Math.sin(c.h) * c.vl + WIND[1] * dr) * dt;
    const p = { x: c.x, y: c.y }, n = v0 > 70 && fastWall(c, f, v0 * dt, H.R) || collide(p, H.R, c.fly + .6) || H.tall && c.fly > 4 && collide(p, H.tall, c.fly + 8); if (n) { const v = [f[0] * c.v, f[1] * c.v], q = v[0] * n[0] + v[1] * n[1]; c.x = p.x; c.y = p.y; if (q < 0) { if (-q > 3 && S.time > (S.hitT || 0)) { sndCrash(-q * .6); S.shake = Math.min(.4, -q * .03); S.hitT = S.time + .4; } c.v *= .35; c.vl = 0; } }
    const G = flyFloor(c), l2 = G.k === 1 ? H.low : 0; h = c.fly - G.z - l2; if (h <= 0) { c.fly = G.z + l2; if (G.k === 1) { c.vz = Math.max(0, c.vz); } else if (up <= 0 && c.vz <= 0) { const hard = -c.vz; c.air = false; c.on = G.ship || null; c.ol = G.l; c.oh = c.on ? c.h - c.on.h : 0; c.vz = 0; sndHit(hard > 4 ? 500 : 900, .20, .16 + hard * .04); S.shake = Math.min(.15, hard * .02); if (G.k === 2 && !pack) toast('Auf dem Dach gelandet. Du kannst aussteigen.', 3); if (G.k === 3) toast('Auf der ' + G.ship.name + ' gelandet', 3); } else c.vz = Math.max(c.vz, 0); }
    if (c.fly > H.max) { c.fly = H.max; c.vz = Math.min(0, c.vz); if (up > 0 && S.time > (c.top || 0)) { c.top = S.time + 20; toast('Höher geht es damit nicht'); } }
    c.pitch = lerp(c.pitch, -th * H.nose - clamp(c.v * .0012, -.08, .10), e(H.e)); c.roll = lerp(c.roll, -clamp(c.yr * c.v * H.bank, -.6, .6) - st * H.nose * .22, e(H.e * 1.2)); weltWrap(c); if (H.turbo) tempoStep(c, c.fly);
  }
  c.thr = lerp(c.thr || 0, c.air ? clamp(.45 + Math.max(0, up) * .5 + Math.abs(th) * .25, 0, 1) : s.hover === 'heli' ? .25 * c.rpm : 0, e(4)); c.spin = 42 * c.rpm; c.pa = (c.pa || 0) + c.spin * dt; c.burn = s.hover === 'heli' ? 0 : lerp(c.burn || 0, up > 0 ? 1 : pack && c.air ? .45 : 0, e(8)); if (s.hover === 'ballon') { c.sw = (c.sw || 0) + dt; c.pitch += Math.sin(c.sw * .9) * .0004; c.roll += Math.cos(c.sw * .7) * .0005; }
  if (!c.on) c.rot = carRot(c.h, c.pitch, c.roll); c.up = false; S.thr = c.thr; S.brk = 0; S.x = c.x; S.y = c.y; S.z = c.fly; look(dt, Math.abs(c.v) > 3);
  if (s.hover === 'heli' && c.rpm > .8 && h < 7 && R.prog.puff && Math.random() < dt * 22) { const a = Math.random() * 6.283, q = [Math.cos(a), Math.sin(a)], w = F.k === 1, r = 2.5 + Math.random() * 2; puff([c.x + q[0] * r, c.y + q[1] * r, F.z + .1], [q[0] * (4 + Math.random() * 4), q[1] * (4 + Math.random() * 4), .5], .3, w ? 1.3 : 1.9, .9, (w ? .36 : .10) * (1 - h / 7), w ? [1.45, 1.5, 1.52] : [.75, .68, .58]); }
}

// ---------------------------------------------------------------- getting out: on the ground, on a roof, on the ship, from the floats to the shore
function leaveAir() { // true: the usual way out does the rest
  const c = S.car, s = c.plane; if (s.float && !onLandAt(c)) {
    let b = null, bd = 9; for (let r = 1.5; r < bd; r += .5) for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; if (r < bd && shoreAt(x, y)) { b = [x, y]; bd = r; } } if (!b) { toast('Zum Aussteigen fahr an einen Steg, an den Strand oder auf die Landebahn', 4.5); return false; }
    fade(() => { parkFlyer(c); S.car = null; S.mode = 'walk'; Object.assign(S, { x: b[0], y: b[1], z: groundZ(b[0], b[1]), vx: 0, vy: 0, vz: 0, pitch: 0, yaw: Math.atan2(-(b[0] - c.x), b[1] - c.y) }); sndDoor(); hud(); R.cubeInit = false; Job.route = null; }); return false;
  }
  if (!s.hover) return true; const F = flyFloor(c); if (s.hover === 'pack' && F.k !== 1 && F.k !== 3) { fade(() => { S.car = null; S.mode = 'walk'; Object.assign(S, { x: c.x, y: c.y, z: F.z, roof: F.k === 2, yaw: c.h, pitch: 0, vx: 0, vy: 0, vz: 0, air: false }); forget(c); sndHit(1200, .12, .3); hud(); R.cubeInit = false; Job.route = null; }); return false; } if (F.k === 1) { toast('Hier ist nur Wasser. Lande am Strand, auf einem Dach oder auf der Straße.', 4); return false; }
  if (F.k === 3) { const l = F.l; fade(() => { parkFlyer(c); c.on = F.ship; c.ol = l; c.oh = c.h - F.ship.h; const Q = shipPad(F.ship); deckOn(F.ship, true); Object.assign(S.deck, { x: clamp(l[0] + 2.3, -3, 3), y: Q[1] - 3.1, z: Q[2] }); deckPin(); }); return false; }
  if (F.k === 2) { fade(() => { parkFlyer(c); S.car = null; S.mode = 'walk'; const w = s.door + .75, p = [1, -1].map(q => ({ x: c.x + Math.cos(c.h) * q * w, y: c.y + Math.sin(c.h) * q * w })).find(q => floorAt(q.x, q.y, F.z + .2).k === 2) || { x: c.x, y: c.y }; Object.assign(S, { x: p.x, y: p.y, z: F.z, roof: true, yaw: c.h, pitch: 0, vx: 0, vy: 0, vz: 0, air: false }); sndDoor(); hud(); R.cubeInit = false; Job.route = null; if (!Save.get('hint3.roof', 0)) { Save.set('hint3.roof', 1); toast('Spring ruhig hinunter, der Fallschirm geht von selbst auf', 5); } }); return false; }
  return true;
}
const onLandAt = c => c.fly > SEA - .1 && (isLand(c.x, c.y) || Math.abs(c.x) < 508 && c.y > -522 && c.y < 490);
// parked where it is: z stays 0, fly is the height it stands on
function parkHover(c) { const F = flyFloor(c); Object.assign(c, { z: 0, fly: F.z, v: 0, vz: 0, vl: 0, thr: 0, spin: 0, rpm: 0, burn: 0, air: false, state: 0, pitch: 0, roll: 0, on: F.ship || null, ol: F.l, oh: F.ship ? c.h - F.ship.h : 0 }); c.rot = carRot(c.h, 0, 0); }
// jumping out: free fall, then the parachute; the machine flies on alone for a while
const HIGH = 45, KREISE = [{ x: -58, y: -493, m: 'ziel1' }, { x: 509, y: -1040, m: 'ziel0' }];
function skyOut(c) { // true: he is out, or it has been said why not
  if (c.ufo || c.hover || c.plane && c.plane.hover === 'pack') return false; const F = floorAt(c.x, c.y, c.fly); if (c.fly - F.z < HIGH) { toast('Lande, oder steig auf ' + HIGH + ' Meter, dann kannst du abspringen', 3.8); return true; }
  const f = fwdOf(c.h), v = c.v || 0, w = c.plane ? c.plane.door + .9 : 1.6, g = { ...c, own: true, lone: 0, auto: 0, trick: null, on: null, spot: null }; sndDoor(); sndHit(900, .5, .3);
  Object.assign(S, { car: null, mode: 'walk', roof: true, air: true, fall: true, free: false, chute: 0, x: c.x - Math.cos(c.h) * w, y: c.y - Math.sin(c.h) * w, z: c.fly - (c.plane && c.plane.hover === 'ballon' ? .9 : 2.4), yaw: c.h + S.lookY, pitch: -.42, lookY: 0, lookP: 0, spd: 0, vx: f[0] * v * .85, vy: f[1] * v * .85, vz: Math.min(-1, c.vz || 0) }); const own = c.own; if (own) forget(c); else putAway(c);
  if (c.plane) { loneOff(); Luft.lone = g; Planes.push(g); } hud(); R.cubeInit = false; Job.route = null; Stats.jumps = (Stats.jumps || 0) + 1; saveStats(); if (!Save.get('hint3.sky', 0)) { Save.set('hint3.sky', 1); toast(TOUCH ? 'Mit dem Stick steuerst du. Tippe auf Springen, dann öffnet der Fallschirm.' : 'Mit W A S D steuerst du, die Leertaste öffnet den Fallschirm', 5); } if (own && c.plane) toastLater(c.name + ' fliegt allein nach Hause', 3); return true;
}
function loneOff() { const g = Luft.lone; if (!g) return; const i = Planes.indexOf(g); if (i >= 0) Planes.splice(i, 1); Luft.lone = null; }
function luftStep(dt) { // the empty machine: straight on, over the roofs, until it is far away
  const g = Luft.lone; if (!g) return; const s = g.plane, b = s.hover === 'ballon'; if ((g.lone += dt) > 45 || Math.hypot(g.x - S.x, g.y - S.y, g.fly - S.z) > 1800 || R.space) { loneOff(); return; } const f = fwdOf(g.h), a = floorAt(g.x + f[0] * 90, g.y + f[1] * 90, 9e3), up = b ? 1.4 : a.z > g.fly - 14 ? 16 : 3; g.vz = lerp(g.vz || 0, up, 1 - Math.exp(-dt * 1.2)); g.v = lerp(g.v, b ? .5 : Math.max(g.v, s.hover ? 36 : s.vr * 1.7), 1 - Math.exp(-dt * .5)); g.x += (f[0] * g.v + (b ? WIND[0] * .9 : 0)) * dt; g.y += (f[1] * g.v + (b ? WIND[1] * .9 : 0)) * dt; g.fly += g.vz * dt;
  g.thr = b ? 0 : .7; g.burn = b && g.lone % 7 < 1.6 ? 1 : 0; g.spin = s.hover === 'heli' ? 42 : 60; g.pa = (g.pa || 0) + g.spin * dt; g.pitch = lerp(g.pitch || 0, b ? 0 : s.hover ? -.12 : Math.min(.3, g.vz / Math.max(20, g.v)), 1 - Math.exp(-dt * 1.5)); g.roll = lerp(g.roll || 0, 0, 1 - Math.exp(-dt * 1.5)); g.up = true; g.air = true; g.rot = carRot(g.h, g.pitch, g.roll);
}
// free fall: he moves where he leans; under the canopy it glides ahead, left and right turn it, pulling back slows it down
function skyMove(dt, mx, my) { if (S.chute) { S.yaw -= mx * dt * 1.15; const f = fwdOf(S.yaw), v = S.chute * (6.4 + my * 2.8); S.sink = 4.4 + my * 1.1; return [f[0] * v, f[1] * v, 1 - Math.exp(-dt * 1.7)]; } const f = fwdOf(S.yaw), r = [Math.cos(S.yaw), Math.sin(S.yaw)]; return [(f[0] * my + r[0] * mx) * 17, (f[1] * my + r[1] * mx) * 17, 1 - Math.exp(-dt * .5)]; }
Acts.unshift(() => S.fall && S.mode === 'walk' && !S.chute ? { icon: 'chute', t: 'Fallschirm öffnen', n: kronen(Math.max(0, Math.round(S.z - floorAt(S.x, S.y, S.z).z))) + ' m über dem Boden', f: () => { S.pull = true; }, high: true } : null);
function skyDown() { // back on the ground: how far from the middle of a target
  S.fall = false; S.chute = 0; S.pull = false; hud(); if (Luft.state !== 2) return; const z = KREISE.find(q => Math.hypot(q.x - S.x, q.y - S.y) < 9.2); if (!z) return; const d = Math.hypot(z.x - S.x, z.y - S.y), k = d < 1.35 ? 0 : d < 4.6 ? 1 : 2, pay = [800, 400, 150][k]; S.credits += pay; Save.set('credits', S.credits); hud(); sndGood(); bigMsg(['Volltreffer', 'Gut gezielt', 'Im Zielkreis'][k], pay + ' Münzen für die Landung', 3.4);
}
// up on a roof the floor is the roof, one step over the edge and a parachute opens
function roofStep(dt, p) {
  const F = floorAt(p.x, p.y, S.z + .1), g = F.z, kz = F.k; if (!S.air && (S.chute || S.fall)) skyDown(); if (!S.air && g < S.z - 1.1) { S.air = true; S.vz = 0; S.chute = 0; S.fall = false; } const key = !!(In.jump || In.keys.Space); if (!key) S.free = true;
  if (S.air && !S.chute && S.z - g > 6 && (S.fall ? S.z - g < 125 || S.pull || S.free && key : S.vz < -5)) { S.chute = .01; S.fall = false; S.pull = false; S.sink = 4.4; S.shake = .3; sndHit(700, .45, .5); sndHit(240, .5, .35); toast('Fallschirm offen', 2.4); hud(); } if (S.fall) S.vz += S.vz * S.vz * 12.5 / 3000 * dt; if (S.chute) { S.chute = Math.min(1, S.chute + dt * 1.6); S.vz = lerp(S.vz, -(S.sink || 4.4), 1 - Math.exp(-dt * 3 * S.chute)) + 12.5 * dt; }
  if (S.z < g + .4 && kz < 2) { const wet = kz === 1 && S.z < SEA + .6; if (wet || !kz && !onLandAt({ fly: 0, x: S.x, y: S.y })) { S.roof = S.fall = false; S.chute = 0; S.air = false; const q = standNear(clamp(S.x, -480, 480), wet && S.y < -500 ? -498 : clamp(S.y, -498, 470)); toast(wet ? 'Im Wasser gelandet. Du schwimmst an Land.' : 'Weit draußen gelandet. Ein Taxi bringt dich zurück.', 4); fadeOn(() => goTo(q.x, q.y, 0)); } else if (!kz) { S.roof = false; if (S.chute || S.fall) skyDown(); } } return g;
}
const RCHUTE = new Float32Array(16);
function chuteOne(x, y, z, h, k, col, t) { const s = .22 + .78 * k, m = carRot(h, Math.sin(t * 1.7) * .05 + (1 - k) * .5, Math.sin(t * 1.2) * .06); put(RCHUTE, m, x - m[2] * 1.5 * s, y - m[5] * 1.5 * s, z + 1.5 - m[8] * 1.5 * s, s, col, 0); queue('schirm', RCHUTE, 0, 1, KPORT); }
function chuteMan() { if (Luft.state !== 2) return; const t = S.time; if (S.chute && S.mode === 'walk') chuteOne(S.x, S.y, S.z, S.yaw, S.chute, PAINT[5], t); for (const p of Net.P.values()) if (p.see && p.m === 0 && p.f & 4) { p.ch = Math.min(1, (p.ch || 0) + .04); chuteOne(p.x, p.y, p.z, p.man ? p.man.h || 0 : 0, p.ch, PAINT[(p.col * 3 + 5) % PAINT.length], t + p.n); } else p.ch = 0; }

// ---------------------------------------------------------------- floats on the water
function planeFloor(c) { if (c.plane.float && !(isLand(c.x, c.y) || Math.abs(c.x) < 508 && c.y > -522 && c.y < 490 && groundZ(c.x, c.y) > SEA - .2)) return FLOAT(SEA) + swell(c.x, c.y, S.time) * .8; return Math.max(groundZ(c.x, c.y), c.plane.float ? FLOAT(SEA) : -9); }
function floatStep(c, dt, was) { // taxiing: quays, piers and other boats stop it, the beach does not; spray at speed
  const g = planeFloor(c); c.wet = g < SEA + .1 && !(isLand(c.x, c.y) && groundZ(c.x, c.y) > SEA); if (c.wet) { for (const q of Sea.walls) { const h = rectPush(c, 1.9, q); if (h) { c.x += h[0] * h[2]; c.y += h[1] * h[2]; if (c.v > 4) { sndCrash(c.v * .4); S.shake = .15; } c.v *= .6; } } for (const b of Sea.boats) { const B = hullOf(b), f = fwdOf(b.h), u = B.cap || B.half, a = clamp((c.x - b.x) * f[0] + (c.y - b.y) * f[1], u[0], u[1]), dx = c.x - b.x - f[0] * a, dy = c.y - b.y - f[1] * a, d = Math.hypot(dx, dy), n = B.w + 1.9; if (d < n && d > .01) { c.x += dx / d * (n - d); c.y += dy / d * (n - d); c.v *= .7; } } }
  if (c.wet && c.v > 5 && Math.random() < dt * Math.min(60, c.v * 2)) { const f = fwdOf(c.h), r = [Math.cos(c.h), Math.sin(c.h)]; for (const q of [-1, 1]) { puff([c.x + r[0] * q * 1.45 - f[0], c.y + r[1] * q * 1.45 - f[1], SEA + .1], [r[0] * q * 1.6 - f[0] * 1, r[1] * q * 1.6 - f[1], 1.2 + c.v * .05], .1, .5 + c.v * .012, .6, .34, [1.45, 1.5, 1.52]); const p = Sp.puffs[Sp.puffs.length - 1]; if (p) { p.g = 5; p.z0 = SEA; } } }
  if (!was && c.wet && c.v > 1 && isLand(c.x, c.y)) c.v *= Math.exp(-dt * 2);
}

// ---------------------------------------------------------------- tricks: a loop, then a roll, in turns
const canTrick = c => !!(c && c.plane && c.plane.stunt && c.air && !c.auto && !c.trick && c.fly > (c.plane.top > 200 ? 160 : 45) && c.v > c.plane.vr * 1.35);
function trick() { const c = S.car; if (S.mode !== 'fly' || !c || !c.plane || !c.plane.stunt || c.trick || c.auto) return; if (!canTrick(c)) { toast(c.v > c.plane.vr * 1.35 ? 'Flieg erst höher, dann klappt das Kunststück' : 'Dafür brauchst du mehr Tempo', 2.6); return; } c.tn = (c.tn || 0) + 1; c.trick = { loop: c.tn % 2 === 1, a: 0, v: c.v, dir: c.roll < 0 ? 1 : -1 }; bigMsg(c.trick.loop ? 'Looping' : 'Rolle', '', 1.8); sndHit(300, .4, .2); }
function trickStep(c, dt) { // true while it lasts
  const q = c.trick; if (!q) return false; const f = fwdOf(c.h), s = c.plane; q.a += dt * (q.loop ? clamp(52 / c.v, .85, 1.35) : s.top > 200 ? 3.4 : 3.0); const a = Math.min(q.a, 2 * Math.PI);
  if (q.loop) { c.v = Math.max(s.vr * .9, q.v - 9 * (1 - Math.cos(a)) * (s.top > 200 ? 2.2 : 1)); c.pitch = a; c.roll = lerp(c.roll, 0, 1 - Math.exp(-dt * 5)); c.x += f[0] * Math.cos(a) * c.v * dt; c.y += f[1] * Math.cos(a) * c.v * dt; c.vz = Math.sin(a) * c.v; c.fly += c.vz * dt; } else { c.pitch = lerp(c.pitch, .10 * Math.cos(a), 1 - Math.exp(-dt * 4)); c.roll = q.dir * a; c.x += f[0] * c.v * dt; c.y += f[1] * c.v * dt; c.vz = 2 * Math.cos(a); c.fly += c.vz * dt; }
  smokeStep(c, dt); if (q.a >= 2 * Math.PI) { c.trick = null; c.pitch = .04; c.roll = 0; c.vz = 0; c.yr = 0; Stats.loops = (Stats.loops || 0) + 1; saveStats(); } c.pa = (c.pa || 0) + (c.spin = 60) * dt; c.up = true; c.rot = carRot(c.h, c.pitch, c.roll); S.thr = c.thr; S.x = c.x; S.y = c.y; S.z = c.fly; look(dt, true); return true;
}
function smokeStep(c, dt) { if (!R.prog.puff || c.plane.jets) return; c.sm = (c.sm || 0) - dt; if (c.sm > 0) return; c.sm = R.q.small ? .075 : .045; const m = c.rot, p = at3(m, [0, -3.4, 1.2], [c.x, c.y, c.fly]), k = PAINT[c.col % PAINT.length], w = Math.max(...k, .2); puff(p, [0, 0, 0], .6, 3.0, 5.5, .92, k.map(v => .18 + v / w * 1.15)); }

// ---------------------------------------------------------------- picture
const RP = new Float32Array(16);
function rotorQueue(c, m, z, d, shadow) { // main rotor with a trace of each blade when it turns fast, small one in the fin
  const s = c.plane, o = [c.x, c.y, z], H = at3(m, s.mast, o), n = c.spin > 20 && !shadow, veil = n ? 'rdisc' : 'hrot'; { const a = c.pa || 0, u = Math.cos(a), v = Math.sin(a); put(RP, mul3(m, [u, -v, 0, v, u, 0, 0, 0, 1]), H[0], H[1], H[2], 1, WHITE, 0); queue(veil, RP, 0, 1, KPORT); if (n && d < 60) queue('hhub', RP, 0, 1, KPORT); } if (d > 120) return; const T = at3(m, s.tail, o); put(RP, mul3(m, rotX3((c.pa || 0) * 3.1)), T[0], T[1], T[2], 1, WHITE, 0); queue('htail', RP, 0, 1, KPORT);
}
// who sits or stands in there, seen from outside; the visitor with the jet pack in the hall
function flyPilots(cam) {
  const L = Net.fly.filter(c => c.plane && c.plane.raw && c.net).map(c => [c, c.net.kind, netSkin(c.net)]); if (S.car && S.car.plane && S.car.plane.raw && S.cam) L.push([S.car, Net.me ? Net.me.k : 0, netMySkin()]); if (Luft.state === 2) { const p = LUFTP[2].car; L.push([p, 1, .28]); }
  for (const [c, kind, skin] of L) { const s = c.plane, e = s.eye; if (!e || Math.hypot(c.x - cam[0], c.y - cam[1], c.fly - cam[2]) > 130) continue; const o = [c.x, c.y, (c.z || 0) + c.fly], rot = c.rot || carRot(c.h, 0, 0); if (s.stand) { const p = at3(rot, s.hover === 'pack' ? [0, 0, 0] : [e[0], e[1], .16], o); Men.drivers.push({ x: p[0], y: p[1], z: p[2], rot, h: c.h, kind, seed: skin, hs: 1, clip: 1, ph: (R.time * .16 + skin) % 1, show: !!c.sale }); continue; } const q = Men.sit[kind], p = at3(rot, [e[0], e[1] - q[1], e[2] - q[2]], o); Men.drivers.push({ x: p[0], y: p[1], z: p[2], rot, h: c.h, kind, seed: skin, hs: 1, clip: 3, ph: 0 }); }
}
function airGlow(cam, add) { // burners and jets
  const L = Net.fly.concat(S.car && S.car.plane ? [S.car] : []); for (const c of L) { const s = c.plane, b = c === S.car ? s && s.hover ? c.burn || 0 : c.thr || 0 : c.thr || 0; if (!s || !s.jets || b < .05 || Math.hypot(c.x - cam[0], c.y - cam[1]) > 1500) continue; const o = [c.x, c.y, (c.z || 0) + c.fly], m = c.rot, fl = .85 + .15 * Math.sin(S.time * 83), k = [5, 7, .6][R.preset] * b * (s.hover === 'pack' ? .30 : 1), up = s.hover === 'ballon', L2 = up ? 2.6 : s.hover === 'pack' ? 1.5 : 5.5, r0 = up ? .20 : s.hover === 'pack' ? .10 : .34; if (s.jets && !s.hover && b < .6) continue;
    for (const j of s.jets) for (let q = 0; q < 9; q++) { const t = q / 8, d = t * L2 * fl, p = at3(m, up ? [j[0], j[1], j[2] + d] : s.hover === 'pack' ? [j[0], j[1] - d * .12, j[2] - d] : [j[0], j[1] - d, j[2]], o), h = Math.exp(-t * 3); add(p[0], p[1], p[2], r0 * (1.2 + t * 1.6), [k * (.30 + .5 * h), k * (.12 + .5 * h * h), k * (.03 + .55 * h * h * h)]); } if (up && c === S.car && !S.cam) add(o[0] + m[2] * 6, o[1] + m[5] * 6, o[2] + 6, 5, [k * .02, k * .011, k * .004]); }
}
// from the seat: the machine itself is drawn, so no flight deck of the big planes
function rawCam(c, land, fov) {
  const s = c.plane, m = c.rot, e = s.eye, sh = (S.shake || 0) * Math.sin(S.time * 61), cy = Math.cos(S.lookY), sy = Math.sin(S.lookY), lp = S.lookP - (s.hover === 'heli' ? .10 : s.stand ? .02 : .07), l = [-sy * Math.cos(lp), cy * Math.cos(lp), Math.sin(lp)], f = norm3([0, 1, 2].map(i => m[i * 3] * l[0] + m[i * 3 + 1] * l[1] + m[i * 3 + 2] * l[2])), p = at3(m, [e[0], e[1], e[2] + sh * .03 + (s.hover === 'heli' ? .003 * Math.sin(S.time * 34) * (c.rpm || 0) : 0)], [c.x, c.y, (c.z || 0) + c.fly]); S.cy = c.h; return { p, f, ...axisOf(f, s.stand ? [m[2] * .4, m[5] * .4, .6 + m[8] * .4] : [m[2], m[5], m[8]]), fovy: fov + (s.stand ? .06 : 0) };
}
function luftHall(cam) { return Luft.state === 2 && Math.hypot(cam[0] - HALLE.x, cam[1] - HALLE.y) < 400 ? { h: [HALLE.x, HALLE.y, 43, 20.5], p: [16, [.10, .20, .24][R.preset]] } : null; }
