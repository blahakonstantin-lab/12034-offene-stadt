// The marina quarter west of the canal: a quay with road and parking, the car showroom with its turntables, boats at the piers.
'use strict';
const MAR = { x0: -432, x1: -262, y0: -459.9, y1: -574, rx: -360 }, HAUS = { x: -314, y: -487 }, Markt = { state: 0, sale: [], tags: [], t: 0, lamps: [], posts: [] };
const marTop = y => .13 * clamp((y + 470) / 10.1, 0, 1), marZ = y => y > -452 ? .17 * clamp((-427.6 - y) / 2.2, 0, 1) : lerp(.17, .13, clamp((-452 - y) / 8, 0, 1));
const onMar = (x, y) => x > MAR.x0 && x < MAR.x1 && y <= MAR.y0 && y > MAR.y1, onEntry = (x, y) => Math.abs(x - MAR.rx) < 7 && y <= -427.6 && y > -461, inHaus = (x, y) => Math.abs(x - HAUS.x) < 26 && Math.abs(y - HAUS.y) < 11.5;
// the harbour: a mole with the lighthouse in the west, three floating piers with gangways down from the quay
const MOLE = { x0: -432, x1: -422, y1: -708, lx: -427, ly: -698 }, PIERS = [{ x: -392, n: 8 }, { x: -338, n: 6 }, { x: -288, n: 4 }], PZ = -1.95, KLUB = { x: -360, y: -552 };
const onMole = (x, y) => x > MOLE.x0 && x < MOLE.x1 && y <= MAR.y1 && y > MOLE.y1, pierAt = (x, y) => y <= MAR.y1 && y > -666 && PIERS.find(p => Math.abs(x - p.x) < (y > -584 ? .82 : 1.42) && y > -584 - p.n * 10 + .3), pierZ = y => y > -584 ? lerp(0, PZ, (MAR.y1 - y) / 10) : PZ;
const marGap = p => Math.abs(p.x - MAR.rx) < 9.4 && p.y < -421.5 && p.y > -470 || p.x > MAR.x0 - 3 && p.x < MAR.x1 + 3 && p.y < -458.5 || Math.hypot(p.x + 58, p.y + 493) < 11.5 || Math.hypot(p.x - 118, p.y + 505) < 8.5; // palms, loungers and huts that would stand in the way
const marHard = (x, y) => Math.abs(x + 360) < 6 && y > -526 || Math.abs(y + 512) < 6 && Math.abs(x + 347) < 80 || Math.abs(x + 399) < 31 && Math.abs(y + 484) < 16;
IsleParts.push(quad => {
  const Y = [-459.9, -463, -466.5, -470, -500, -537, -574], { x0, x1, rx } = MAR; for (let k = 0; k < Y.length - 1; k++) { const b = Y[k], a = Y[k + 1], za = marTop(a), zb = marTop(b); for (let i = 0; i < 4; i++) { const u = lerp(x0, x1, i / 4), v = lerp(x0, x1, (i + 1) / 4); quad([[u, a, za], [v, a, za], [v, b, zb], [u, b, zb]], [0, 0, 1], 4); } quad([[x0, b, -4], [x0, a, -4], [x0, a, za], [x0, b, zb]], [-1, 0, 0], 5); quad([[x1, a, -4], [x1, b, -4], [x1, b, zb], [x1, a, za]], [1, 0, 0], 5); }
  const y = MAR.y1; for (let i = 0; i < 4; i++) { const u = lerp(x0, x1, i / 4), v = lerp(x0, x1, (i + 1) / 4); quad([[u, y, -4], [v, y, -4], [v, y, 0], [u, y, 0]], [0, -1, 0], 5); }
  { const { x0, x1, y1 } = MOLE, y0 = MAR.y1, n = 4; for (let i = 0; i < n; i++) { const a = lerp(y0, y1, (i + 1) / n), b = lerp(y0, y1, i / n); quad([[x0, a, 0], [x1, a, 0], [x1, b, 0], [x0, b, 0]], [0, 0, 1], 4); quad([[x0, b, -4], [x0, a, -4], [x0, a, 0], [x0, b, 0]], [-1, 0, 0], 5); quad([[x1, a, -4], [x1, b, -4], [x1, b, 0], [x1, a, 0]], [1, 0, 0], 5); } quad([[x0, y1, -4], [x1, y1, -4], [x1, y1, 0], [x0, y1, 0]], [0, -1, 0], 5); }
  const R = [-427.4, -429.8, -437, -445, -452, -456, -460.2]; for (let k = 0; k < R.length - 1; k++) { const b = R[k], a = R[k + 1], za = marZ(a) + .03, zb = marZ(b) + .03; quad([[rx - 7, a, za], [rx + 7, a, za], [rx + 7, b, zb], [rx - 7, b, zb]], [0, 0, 1], 2); }
});
// turntables inside, places for the big ones outside: x, y, heading, inside
const PLATZ = [[-15, 5.6], [-4, 5.6], [7, 5.6], [-15, -5.6], [-4, -5.6], [7, -5.6]].map(q => ({ x: HAUS.x + q[0], y: HAUS.y + q[1], h: 0, in: true })).concat([[-421, -491.5], [-408, -491.5], [-395, -491.5], [-382, -491.5]].map(q => ({ x: q[0], y: q[1], h: -.42, in: false })));
const REIHE = [['hyp', 'sport', 'targa', 'gt'], ['for', 'bug', 'cab'], ['mus', 'cla', 'min'], ['off', 'suv', 'suv2', 'pick'], ['min', 'hat', 'sed', 'wag'], ['targa', 'hyp', 'mus'], ['mon'], ['trk', 'box'], ['feu', 'bus'], ['lim', 'amb', 'van']];

async function marktLoad() {
  if (Markt.state || Port.state !== 2) return; Markt.state = 1;
  try { const [h, b] = await loadPack('a/markt.json'); await rest(30); if (R.lost) return; buildMeshes(h, b); marktLayout(); Markt.state = 2; R.shKey = ''; R.cubeInit = false; if (Hub.on && Hub.tab === 'map') bigDraw(); } catch (e) { console.warn('markt', e); Markt.state = 3; }
}
function marktLayout() {
  const add = (m, x, y, h, lod, rad, o) => Port.list.push({ m, x, y, z: 0, h: h || 0, lod, rad, c: WHITE, w: 0, s: 1, hgt: 4, ...o }), wall = (x0, y0, x1, y1, z) => addRect([HAUS.x + x0, HAUS.y + y0, HAUS.x + x1, HAUS.y + y1, z]), post = (x, y, r) => addCirc(HAUS.x + x, HAUS.y + y, r);
  add('haus', HAUS.x, HAUS.y, 0, [230], 33, { hgt: 11 });
  // glass walls with their open doors, back wall, bar, desk, sofas, columns
  const B = 52 / 12; wall(-26.1, 11.4, -26 + 4 * B, 11.6, 6.6); wall(-26 + 5 * B, 11.4, 26, 11.6, 6.6); wall(-26.1, -11.6, -26 + 7 * B, -11.4, 6.6); wall(-26 + 9 * B, -11.6, 26, -11.4, 6.6); wall(-26.1, -11.5, -25.9, -2.4, 6.6); wall(-26.1, 2.4, -25.9, 11.5, 6.6); wall(18.3, -11.5, 26.1, 11.5, 6.6); wall(-27.6, 2.4, -26, 2.8, 3.6); wall(-27.6, -2.8, -26, -2.4, 3.6); wall(15.9, 2.5, 17, 7.9, 1.2); for (let k = -3; k <= 3; k++) post(17.6 - 2.75 * Math.cos(k * .36), -5.2 + 2.75 * Math.sin(k * .36), .42); for (const s of [-1, 1]) { wall(-24.3, s > 0 ? 8.9 : -10.1, -20.9, s > 0 ? 10.1 : -8.9, 1); wall(-23.4, s > 0 ? 7.4 : -8.3, -21.8, s > 0 ? 8.3 : -7.4, .5); for (const x of [-19.5, -6.5, 6.5]) post(x, s * 10.2, .18); }
  PLATZ.forEach((p, i) => { if (p.in) add('dreh', p.x, p.y, 0, null, 4, { hgt: 1, far: 320 }); const s = p.in ? Math.sign(p.y - HAUS.y) : 1, x = p.in ? p.x - 2.9 : p.x + 4.4, y = p.in ? p.y - s * 3.3 : p.y + 5.6, h = p.in ? (s > 0 ? -.5 : Math.PI + .5) : 2.7; add('stele', x, y, h, null, 1, { hgt: 2, far: 160 }); addCirc(x, y, .2); saleSet(p, i, REIHE[i][Math.floor(Math.random() * REIHE[i].length)]); });
  // greenery, lamps, benches
  const palm = (x, y, s) => { Port.palms.push([x, y, x * 1.7, s]); addCirc(x, y, .3); }; for (let x = -426; x <= -374; x += 13) palm(x, -464.3, 1 + (x & 3) * .05); for (let x = -343; x <= -268; x += 12.5) palm(x, -464.3, 1.05 + (x & 3) * .04); for (const x of [-424, -404, -384, -336, -316, -296, -276]) palm(x, -527, 1 + (x & 3) * .05);
  const lamp = (x, y) => { add('lantern', x, y, 0, [24], 1, { far: 260 }); addCirc(x, y, .16); Markt.lamps.push([x, y]); }; for (const x of [-394, -372, -348, -326, -306, -286]) lamp(x, -531); for (const y of [-476, -496]) lamp(-351.5, y); for (const x of [-420, -396]) lamp(x, -466.6); for (const x of [-414, -326, -306, -286]) add('bench', x, -529.6, 0, [18], 1.2, { hgt: 1, far: 110 });
  // visitors' cars
  const mix = ['min', 'sed', 'suv2', 'hat', 'off', 'wag']; for (let i = 0; i < 9; i++) { if (i === 3 || i === 6) continue; const c = { model: mix[i % 6], x: -425.4 + i * 6.2, y: -473.6, z: 0, h: i % 2 ? 0 : Math.PI, col: tone(mix[i % 6], i * .37 % 1), fix: true, state: 0, spin: 0, id: 560 + i }; c.rot = carRot(c.h, 0, 0); Cars.list.push(c); }
  harbour(add); Port.list.sort((a, b) => a.m < b.m ? -1 : 1); PADS.push({ x: -410, y: -548, name: 'Yachthafen' });
}

function harbour(add) {
  add('klub', KLUB.x, KLUB.y, 0, [130], 14, { hgt: 16, w: 7 }); addRect([KLUB.x - 12.2, KLUB.y - 5.4, KLUB.x + 12.2, KLUB.y + 5.4, 7]);
  add('lturm', MOLE.lx, MOLE.ly, 0, [170], 5, { hgt: 32 }); addCirc(MOLE.lx, MOLE.ly, 3.4);
  for (const p of PIERS) { add('gang', p.x, -579, 0, null, 6, { hgt: 1, far: 420 }); for (let k = 0; k < p.n; k++) { add('pont', p.x, -589 - k * 10, k % 2 ? Math.PI : 0, [42], 6, { z: PZ, hgt: 2, far: 900 }); Markt.posts.push([p.x + (k % 2 ? -1.3 : 1.3), -589 - k * 10 + (k % 2 ? -4.3 : 4.3)]); } for (const s of [-1.08, 1.08]) { add('poll', p.x + s, -573.2, 0, null, 1, { hgt: 1, far: 150 }); addCirc(p.x + s, -573.2, .27); } }
  for (let x = -426; x <= -268; x += 13.2) if (!PIERS.some(p => Math.abs(p.x - x) < 3.4)) { add('poll', x, -573.2, 0, null, 1, { hgt: 1, far: 150 }); addCirc(x, -573.2, .27); }
  const lamp = (x, y) => { add('lantern', x, y, 0, [24], 1, { far: 260 }); addCirc(x, y, .16); Markt.lamps.push([x, y]); }; for (const x of [-407, -376, -352, -324, -304, -274]) lamp(x, -570.8); for (const y of [-592, -616, -640, -664, -688]) { lamp(-430.7, y); add('bench', -430.9, y - 12, -Math.PI / 2, [18], 1.2, { hgt: 1, far: 110 }); } for (const x of [-398, -330, -298]) add('bench', x, -566, Math.PI, [18], 1.2, { hgt: 1, far: 110 });
  Grounds.push((x, y) => onMole(x, y) ? 0 : pierAt(x, y) ? pierZ(y) : undefined); Lands.push((x, y) => onMole(x, y) || !!pierAt(x, y)); Areas.unshift({ x0: MOLE.x0 - 2, x1: MOLE.x1, y0: MOLE.y1 - 2, y1: -640, name: 'Leuchtturm' }, { x0: MOLE.x0 - 2, x1: MAR.x1, y0: MOLE.y1, y1: MAR.y1, name: 'Yachthafen' });
}

// ---------------------------------------------------------------- cars for sale
const saleCol = m => ({ lim: 1, off: 6, hyp: 13, min: 7, mon: 4, for: 5, bug: 14, feu: 5, amb: 0, trk: 5, sport: 5, gt: 4, targa: 14, mus: 9, cla: 13, cab: 12, pick: 4, suv: 3, bus: 5 })[m] || 0;
function saleSet(p, i, m) { // puts another model on the platform
  if (p.car) { const k = Cars.list.indexOf(p.car); if (k >= 0) Cars.list.splice(k, 1); } const c = p.car = { model: m, x: p.x, y: p.y, z: p.in ? .165 : 0, h: p.in ? i * 1.05 : p.h, col: Own.col[m] === undefined ? saleCol(m) : Own.col[m], fix: true, sale: true, slot: i, state: 0, spin: 0, steer: p.in ? .3 : 0, id: 580 + i }; c.rot = carRot(c.h, 0, 0); Cars.list.push(c); return c;
}
function marktStep(dt) { // the turntables run while somebody is near
  if (Markt.state !== 2 || Math.hypot(S.x - HAUS.x, S.y - HAUS.y) > 260) return; for (const p of PLATZ) if (p.in && p.car) { p.car.h += dt * .22; p.car.rot = carRot(p.car.h, 0, 0); }
}
const saleNear = () => { let b = null, bd = 3.1; for (const p of PLATZ) { const c = p.car; if (!c || !W.carInfo[c.model]) continue; const i = W.carInfo[c.model], f = fwdOf(c.h), rx = S.x - c.x, ry = S.y - c.y, a = clamp(rx * f[0] + ry * f[1], i.back, i.hl), d = Math.hypot(rx - f[0] * a, ry - f[1] * a) - i.hw; if (d < bd) { bd = d; b = p; } } return b; };
Acts.unshift(() => {
  if (Markt.state !== 2 || S.mode !== 'walk' || R.space || Math.abs(S.y + 490) > 60 || S.x > -250) return null; const p = saleNear(); if (!p) return null; const q = SHOP.find(o => o.m === p.car.model); return { icon: 'car', t: 'Ansehen', n: SPEC[p.car.model].name, f: () => { sndUi(); Show.at = p; Show.i = SHOP.indexOf(q); hubOpen('cars'); } };
});
function marktHall() { // the light under the roof
  const A = S.view && luftHall(Show.on ? [Show.spot.x, Show.spot.y] : S.view.p); if (A) { R.hall = A.h; R.hallP = A.p; return; }
  const L = [.11, .24, .27][R.preset]; R.hall = Markt.state === 2 ? [HAUS.x - 3.8, HAUS.y, 22.4, 11.6] : [0, 0, 0, 0]; R.hallP = [6.7, Markt.state === 2 ? L : 0];
}
function marktGlow(cam, add) {
  if (Markt.state !== 2 || R.preset !== 2) return; beam(cam, add); if (Math.hypot(cam[0] + 345, cam[1] + 560) > 420) return; for (const [x, y] of Markt.posts) if (Math.hypot(x - cam[0], y - cam[1]) < 160) { add(x, y, PZ + .99, .42, [.10, .075, .042]); add(x, y, PZ + .03, 1.9, [.020, .014, .008], true); } for (const [x, y] of Markt.lamps) add(x, y, 3.45, .7, [.055, .038, .020]); for (let x = -28; x <= 28; x += 8) for (const s of [-1, 1]) add(HAUS.x + x, HAUS.y + s * 13.2, 6.4, .5, [.10, .08, .05]);
}
const beamA = () => S.time * .62;
function beam(cam, add) { // two rays that sweep over the water
  const z = 27.6, x = MOLE.lx, y = MOLE.ly, d = Math.hypot(x - cam[0], y - cam[1]); if (d > 3200) return; const a = beamA(), to = Math.atan2(cam[1] - y, cam[0] - x); for (const q of [0, Math.PI]) { const c = Math.cos(a + q), s = Math.sin(a + q), hit = Math.max(0, Math.cos(to - a - q)) ** 90; if (hit > .01) add(x + c * 1.6, y + s * 1.6, z, 3.5 + d * .012 + hit * 7, [.9 * hit, .78 * hit, .55 * hit]); if (d < 900) for (let k = 0; k < 16; k++) { const r = 5 + k * 5.2, f = Math.exp(-k * .17) * .022; add(x + c * r, y + s * r, z - r * .012, 1.5 + k * .42, [f, f * .92, f * .74]); } } add(x, y, z, 2.2, [.5, .42, .28]);
}
// on the city plan
function marktOnPlan(x, C, s) {
  x.fillStyle = C.sand; x.fillRect(MAR.x0, MAR.y1, MAR.x1 - MAR.x0, MAR.y0 - MAR.y1); x.fillRect(MOLE.x0, MOLE.y1, MOLE.x1 - MOLE.x0, MAR.y1 - MOLE.y1); x.fillStyle = '#fff'; for (const p of PIERS) x.fillRect(p.x - Math.max(1.6, .8 / s), MAR.y1 - 10 - p.n * 10, Math.max(3.2, 1.6 / s), p.n * 10 + 10); x.fillStyle = C.tower; x.beginPath(); x.arc(MOLE.lx, MOLE.ly, 4.5, 0, 7); x.fill(); x.fillStyle = C.house; x.fillRect(KLUB.x - 12, KLUB.y - 5, 24, 10); x.fillStyle = C.house; x.fillRect(HAUS.x - 30, HAUS.y - 15.5, 60, 31); x.strokeStyle = C.lane; x.lineWidth = Math.max(12, 3 / s); x.beginPath(); x.moveTo(MAR.rx, -424); x.lineTo(MAR.rx, -518); x.moveTo(-427, -512); x.lineTo(-267, -512); x.stroke();
}
