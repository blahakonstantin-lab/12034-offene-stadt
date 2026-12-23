// Riding along: a friend drives, the player sits next to him and looks around.
'use strict';
const TWO = new Set(['sport', 'raketa', 'targa', 'pick', 'cab', 'box', 'gt', 'hyp', 'mon', 'bug', 'trk']), rideMax = c => !c || c.model === 'for' ? 0 : c.model ? isBike(c) || TWO.has(c.model) ? 1 : 3 : c.boat ? c.ski ? 1 : 3 : c.plane || c.ufo ? 3 : 1; // seats beside the driver
const BACK = [0, -.40, .10]; // how much further back and higher the second one sits on a motorbike
const rideOk = p => !!(p && Net.P.get(p.id) === p && p.see && p.pl === 0 && p.body && p.m > 0 && p.m < 6 && p.body.rot);
function rideSeat(p) { const t = new Set([...Net.P.values()].filter(q => q.m === 10 && q.on === p.id).map(q => q.k0)); for (let i = 1; i <= rideMax(p.body); i++) if (!t.has(i)) return i; return 0; }
function rideIn(p) {
  fadeOn(() => {
    if (!rideOk(p)) return; const s = rideSeat(p); if (!s) return; Object.assign(S, { ride: p, seat: s, mode: 'ride', cam: 1, cy: undefined, lookY: 0, lookP: 0, vx: 0, vy: 0, vz: 0, spd: 0, air: false }); Net.link.send({ r: p.id }); Job.route = null; R.cubeInit = false; sndDoor(); rideStep(0); hud(); toast('Du fährst bei ' + p.name + ' mit', 3);
  });
}
function rideOff(why) { // out onto the street, wherever the friend is right now
  const p = S.ride, c = p && p.body; S.ride = null; if (Net.on) Net.link.send({ r: null }); if (S.mode !== 'ride') return; S.mode = 'walk'; let q = null; const h = c ? c.h : S.yaw, i = c && c.model && W.carInfo[c.model], w = (i ? i.hw : c && c.ufo ? 4.9 : c && c.plane ? c.plane.door : 1.7) + .8;
  for (const s of [1, -1]) { const t = { x: S.x + Math.cos(h) * s * w, y: S.y + Math.sin(h) * s * w }; if (isLand(t.x, t.y) && !collide(t, .34, .5)) { q = t; break; } } if (!q) { q = standNear(S.x, S.y); if (Math.hypot(q.x - S.x, q.y - S.y) < .1 && !isLand(q.x, q.y)) { let b = ORTE[0]; for (const o of ORTE) if (!o.space && ortReady(o) && Math.hypot(o.x - S.x, o.y - S.y) < Math.hypot(b.x - S.x, b.y - S.y)) b = o; q = standNear(b.x, b.y); } }
  goTo(q.x, q.y, h + (S.lookY || 0)); S.lookY = S.lookP = 0; S.cy = undefined; sndDoor(); if (why) toastLater(why, 4);
}
function rideStep(dt) {
  const p = S.ride; if (!rideOk(p)) { rideOff(!p || Net.P.get(p.id) !== p ? 'Dein Fahrer ist weg' : p.pl > 0 ? p.name + ' ist ins Weltall geflogen' : ''); return; }
  const c = p.body; S.x = c.x; S.y = c.y; S.z = (c.z || 0) + (c.fly || 0); S.yaw = c.h; look(dt, Math.abs(c.v) > 2);
}
function rideCam(dt, land) { // from behind, a little above
  const c = S.ride && S.ride.body; if (!c) return axes([S.x, S.y, S.z + 1.7], S.yaw, 0, 0, land ? .98 : 1.28); const i = c.model && W.carInfo[c.model], d = c.plane ? c.plane.cam || c.plane.len * .95 + 4 : c.ufo ? 17 : c.boat ? hullOf(c).cam * .85 : i ? Math.min(13, (i.hl - i.back) * 1.15 + 2.1) + (c.chute || 0) * 6.2 : 9.5, z = S.z + (c.plane ? c.plane.base + 1.2 : c.ufo ? 4.2 : c.boat ? hullOf(c).camt + .4 : 1.35);
  S.cy = S.cy === undefined ? c.h : S.cy + angDiff(c.h, S.cy) * (1 - Math.exp(-dt * 3.4)); const yaw = S.cy + S.lookY, pit = -.17 + S.lookP * .7, f = [-Math.sin(yaw) * Math.cos(pit), Math.cos(yaw) * Math.cos(pit), Math.sin(pit)]; let q = d; for (let s = 1; s <= d; s += .4) { const t = { x: c.x - f[0] * s, y: c.y - f[1] * s }; if (collide(t, .25, z - f[2] * s)) { q = Math.max(1.5, s - .4); break; } }
  return axes([c.x - f[0] * q, c.y - f[1] * q, Math.max(.35, z - f[2] * q + .25)], yaw, pit, 0, (land ? .90 : 1.30) + Math.min(.14, Math.abs(c.v) * .0028) + (c.boost || 0) * .16);
}
// everybody who sits beside a driver: [vehicle, seat, figure, skin]
function rideAll() {
  const L = []; for (const q of Net.P.values()) if (q.m === 10 && q.see) { const c = q.on === Net.link.id ? S.car : Net.P.has(q.on) ? Net.P.get(q.on).body : null; if (c && c.rot) L.push([c, q.k0, q.kind, netSkin(q)]); } if (S.ride && S.ride.body) L.push([S.ride.body, S.seat, Net.me.k, netMySkin()]); return L;
}
function rideFolk(cam) { // called with the drivers: puts the passengers on their seats
  if (!Net.on) return; for (const [c, s, kind, skin] of rideAll()) {
    const i = c.model && W.carInfo[c.model], m = c.rot; if (!i || c === S.car && !S.cam || Math.hypot(c.x - cam[0], c.y - cam[1]) > 90) continue; if (isBike(c)) { const q = riderAt(c); if (q) { const e = at3(m, BACK, [q.x, q.y, q.z]); Men.drivers.push({ ...q, x: e[0], y: e[1], z: e[2], seed: skin, ghost: false }); } continue; }
    const q = Men.sit[kind], a = s === 2 ? seatX(i, true) : -seatX(i, true), b = i.eye[1] - q[1] - (s > 1 ? .86 : 0), z = i.eye[2] - q[2]; Men.drivers.push({ x: c.x + m[0] * a + m[1] * b + m[2] * z, y: c.y + m[3] * a + m[4] * b + m[5] * z, z: (c.z || 0) + (c.fly || 0) + z, h: c.h, rot: m, kind, seed: 64 + skin, hs: 1, clip: 3, ph: 0 });
  }
}
Acts.unshift(() => {
  if (!Net.on || R.space) return null; if (S.mode === 'ride') return S.ride ? { icon: 'exit', t: 'Aussteigen', n: S.ride.name + ' fährt', f: () => fadeOn(() => rideOff()) } : null; if (S.mode !== 'walk') return null;
  let b = null, bd = 1e9; for (const p of Net.P.values()) { if (!rideOk(p) || Math.abs(p.v) > 5) continue; const c = p.body, r = c.plane ? c.plane.r + 5 : c.ufo ? 8.4 : c.boat ? hullOf(c).rad + 1.5 : 4.4, d = Math.hypot(c.x - S.x, c.y - S.y); if (d < r && d < bd && Math.abs((c.z || 0) + (c.fly || 0) - S.z) < 4) { bd = d; b = p; } } return b && rideSeat(b) ? { icon: 'duo', t: 'Mitfahren', n: 'bei ' + b.name, f: () => rideIn(b) } : null;
});
