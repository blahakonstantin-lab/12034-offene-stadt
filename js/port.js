// Airport island with causeway, runway, terminal and aircraft, and the ramp of the rocket. Loaded in the background once the game runs.
'use strict';
const Port = { state: 0, list: [], glow: [] }, IsleParts = []; // functions that add ground of their own to the islands
const SITE = { x: 235, y: -704, r: 104, y0: -599.9 }, RAMP = { x: 235, y: -728 }, DISC = { x: 930, y: -1060 }, RUN = { y: -1330, x: -1005 };
const bridgeZ = y => { const u = clamp((-459.9 - y) / 420.1, 0, 1), s = Math.sin(Math.PI * u); return 5.5 * s * s; };
const onBridge = (x, y) => Math.abs(x) < 7.4 && y <= -459.9 && y > -881, onIsle = (x, y) => Math.abs(x) < 1146 && y <= -880 && y > -1477;
const isRunway = (x, y) => Math.abs(y - RUN.y) < 30 && Math.abs(x) < 1095;
// aircraft: thrust, top speed and take-off speed in m/s, size for walls, place of the door
const PLANES = {
  jet: { mesh: 'jet', name: 'Aurora 320', kind: 'Verkehrsflugzeug', p: 4.4, top: 245, vr: 66, roll: .62, turn: 1.7, len: 37, r: 2.6, span: 17, door: 3.4, doorY: 12, base: 3.4, lod: [70, 260] },
  biz: { mesh: 'biz', name: 'Merlin 5', kind: 'Geschäftsflugzeug', p: 6.8, top: 255, vr: 48, roll: .80, turn: 2.0, len: 17, r: 1.6, span: 8, door: 2.2, doorY: 5, base: 1.8, lod: [40, 170] },
  kit: { mesh: 'kit', name: 'Kolibri', kind: 'Propellerflugzeug', p: 4.6, top: 74, vr: 21, roll: .85, turn: 1.35, len: 9, r: 1.3, span: 5.4, door: 1.7, doorY: .4, base: 1.4, prop: true, lod: [30, 110] },
  orb: { mesh: 'orb', name: 'Raumgleiter', kind: 'Raumgleiter', p: 9, top: 330, vr: 58, roll: .75, turn: 1.8, len: 15, r: 2, span: 5.2, door: 2.6, doorY: 4, base: 2, lod: [40, 170] }
};
const Planes = [];
const LIVERY = [[.62, .035, .10], [.02, .20, .42], [.72, .22, .02], [.01, .30, .26], [.30, .05, .36], [.55, .40, .05]];
function addPlane(k, x, y, h, col, gate) { const c = { plane: PLANES[k], name: PLANES[k].name, spot: { x, y, h }, x, y, z: 0, h, col, fly: 0, v: 0, thr: 0, gate, state: 0, spin: 0 }; Planes.push(c); return c; }

function portLayout() {
  const L = Port.list, add = (m, x, y, h, lod, rad, o) => L.push({ m, x, y, z: 0, h: h || 0, lod, rad, c: WHITE, w: 0, s: 1, hgt: 12, ...o });
  add('term', 0, -985, 0, [230], 104, { hgt: 20, offen: true }); add('ctower', -250, -962, 0, [160], 14, { hgt: 52 }); add('hangar', 372, -985, 0, [170], 34, { hgt: 16 }); add('hangar', 426, -985, 0, [170], 34, { hgt: 16 });
  for (let k = 0; k < 12; k++) { const y = -459.9 - 17.5 - k * 35, z = bridgeZ(y), a = Math.atan2(bridgeZ(y + 17.5) - bridgeZ(y - 17.5), 35); add('span', 0, y, 0, [120], 20, { z, p: a, hgt: 3 }); if (k) { const y2 = y + 17.5; add('pier', 0, y2, 0, null, 9, { z: bridgeZ(y2), hgt: 8 }); } }
  for (const x of [-300, -110, 80, 270, 460]) add('mast', x, -1176, Math.PI, null, 3, { hgt: 18 }); for (const [x, y, h] of [[-20, -1012, 1.5], [72, -1060, .4], [150, -1050, 2.4], [360, -1030, 1.2]]) add('cart', x, y, h, [60], 9, { hgt: 3 });
  for (let x = -1080; x <= 1080; x += 60) for (const s of [-1, 1]) add('rwl', x, RUN.y + s * 26, 0, null, .4, { hgt: 1, far: 330 }); for (let x = -1040; x <= 1040; x += 65) for (const s of [-1, 1]) add('rwl', x, -1225 + s * 13.5, 0, null, .4, { hgt: 1, far: 220 });
  Port.glow = L.filter(q => q.m === 'rwl'); L.sort((a, b) => a.m < b.m ? -1 : 1);
  // palms: along the forecourt, the car park and the road to the ramp
  Port.palms = []; const palm = (x, y, s) => { Port.palms.push([x, y, x * 1.7, s]); addCirc(x, y, .3); }; for (let x = -144; x <= 144; x += 16) if (Math.abs(x) > 5) palm(x, -935.5, 1 + (x & 7) * .035); for (let x = 30; x < 215; x += 14) { palm(x, -881.5, .95); palm(x + 5, -916.6, 1.05); } for (let x = 240; x < 890; x += 27) palm(x, -915, 1 + (x % 5) * .06); for (let x = -320; x < -20; x += 23) palm(x, -905 - (x % 3) * 4, 1.1); for (let k = 0; k < 26; k++) palm(-1100 + k * 84, -888 - (k % 4) * 3, .9 + (k % 5) * .08);
  // walls
  const R4 = (x0, y0, x1, y1, z) => addRect([x0, y0, x1, y1, z]); addRect(Port.term = [-92.6, -1006.6, 92.6, -963.4, 17]); for (const x of [-66, 66]) { for (const k of [0, 1, 2]) addCirc(x, -1011 - k * 8, .6); addCirc(x + 13.6, -1034, 1); } R4(-255, -967, -245, -957, 44); R4(-261, -959, -239, -947, 5.2); for (const x of [372, 426]) { R4(x - 24.5, -1006, x - 23.4, -964, 9); R4(x + 23.4, -1006, x + 24.5, -964, 9); R4(x - 24, -964.6, x + 24, -963.6, 14); }
  R4(6.9, -880, 7.5, -462, 8); R4(-7.5, -880, -6.9, -462, 8);
  // aircraft: three at the gates, two in front of the hangars
  addPlane('jet', -48.5, -1049, 0, 0, true); addPlane('jet', -5.25, -1049, 0, 1, true); addPlane('jet', 40.25, -1049, 0, 2, true); addPlane('biz', 300, -1062, 2.7, 3, true); addPlane('biz', 336, -1062, 2.7, 5, true); addPlane('kit', 372, -1016, Math.PI, 0, true); addPlane('kit', 389, -1024, 2.9, 4, true); addPlane('kit', 426, -986, Math.PI, 5, true); for (const q of [2, 4]) { const c = addPlane('kit', 9.9e5, 0, Math.PI / 2, q, false); c.gold = true; } // two more wait on the airfield of Goldfelden
  // parked cars, waiting to be taken
  const mix = ['sed', 'hat', 'suv2', 'wag', 'gt', 'suv', 'van', 'sport']; for (let i = 0; i < 22; i++) { if (i % 5 === 3) continue; const c = { model: mix[(i * 5) % 8], x: 27.5 + (i % 11) * 15, y: i < 11 ? -888.4 : -909.6, z: 0, h: i % 2 ? 0 : Math.PI, col: (i * 7) % 12, fix: true, state: 0, spin: 0, id: 500 + i }; c.rot = carRot(c.h, 0, 0); Port.cars = Port.cars || []; Port.cars.push(c); }
  Cars.list.push(...Port.cars);
}
function addRect(r) { W.rects.push(r); for (let x = Math.floor(r[0] / 20); x <= Math.floor(r[2] / 20); x++) for (let y = Math.floor(r[1] / 20); y <= Math.floor(r[3] / 20); y++) cgCell(x, y).r.push(r); }
function addCirc(x, y, r) { cgCell(Math.floor(x / 20), Math.floor(y / 20)).c.push([x, y, r]); }
function cgCell(x, y) { const k = x + ',' + y; let c = W.cg.get(k); if (!c) W.cg.set(k, c = { r: [], c: [] }); return c; }

function isleMesh() { // top, edge of boulders, road deck of the causeway
  const f = [], ix = []; let n = 0; const quad = (P, N, t) => { for (const p of P) f.push(...p, ...N, t); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }, X = 1150, Y0 = -1480, Y1 = -880;
  for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) { const a = -X + 230 * i, b = Y0 + 150 * j; quad([[a, b, 0], [a + 230, b, 0], [a + 230, b + 150, 0], [a, b + 150, 0]], [0, 0, 1], 0); }
  const e = 9, z = -4; quad([[-X - e, Y0 - e, z], [X + e, Y0 - e, z], [X, Y0, 0], [-X, Y0, 0]], [0, -.5, .85], 1); quad([[X + e, Y1 + e, z], [-X - e, Y1 + e, z], [-X, Y1, 0], [X, Y1, 0]], [0, .5, .85], 1); quad([[X + e, Y0 - e, z], [X + e, Y1 + e, z], [X, Y1, 0], [X, Y0, 0]], [.5, 0, .85], 1); quad([[-X - e, Y1 + e, z], [-X - e, Y0 - e, z], [-X, Y0, 0], [-X, Y1, 0]], [-.5, 0, .85], 1);
  for (let k = 0; k < 48; k++) { const a = -459.9 - 420.1 * (k + 1) / 48, b = -459.9 - 420.1 * k / 48, za = bridgeZ(a) + .015, zb = bridgeZ(b) + .015, s = (zb - za) / (b - a), l = Math.hypot(1, s); quad([[-7, a, za], [7, a, za], [7, b, zb], [-7, b, zb]], [0, -s / l, 1 / l], 2); }
  { // the rocket site: a round island with its own road from the promenade
    const { x: cx, y: cy, r } = SITE, m = 56, p = (k, q, z) => [cx + Math.cos(k / m * 6.28318) * q, cy + Math.sin(k / m * 6.28318) * q, z]; for (let k = 0; k < m; k++) { const c = Math.cos((k + .5) / m * 6.28318), s = Math.sin((k + .5) / m * 6.28318); quad([[cx, cy, 0], p(k, r * .5, 0), p(k + 1, r * .5, 0), [cx, cy, 0]], [0, 0, 1], 3); quad([p(k, r * .5, 0), p(k, r, 0), p(k + 1, r, 0), p(k + 1, r * .5, 0)], [0, 0, 1], 3); quad([p(k, r, 0), p(k, r + 9, -4), p(k + 1, r + 9, -4), p(k + 1, r, 0)], [c * .5, s * .5, .85], 1); }
    const Y = [-427.4, -429.8, -437, -445, -453, -459.9]; for (let k = 1; k <= 20; k++) Y.push(-459.9 - 7 * k); Y.push(SITE.y0 - 3); for (let k = 0; k < Y.length - 1; k++) { const b = Y[k], a = Y[k + 1], za = causeZ(a) + (a < SITE.y0 - 1 ? .01 : .03), zb = causeZ(b) + .03, s = (zb - za) / (b - a), l = Math.hypot(1, s); quad([[cx - 7, a, za], [cx + 7, a, za], [cx + 7, b, zb], [cx - 7, b, zb]], [0, -s / l, 1 / l], 2); }
  }
  for (const g of IsleParts) g(quad);
  const gl = G.gl, v = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(f), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); gl.bindVertexArray(null); Port.vao = v; Port.n = ix.length;
}
function isleDecal() { // runway numbers
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 128px D, "Arial Narrow", sans-serif'; ['09', '27', '36', '18'].forEach((t, i) => { x.save(); x.translate(64 + 128 * (i % 2), 64 + 128 * (i >> 1)); x.scale(1, 1); x.fillText(t, 0, 6, 122); x.restore(); }); return tex2D(c, { mip: true, aniso: 4 });
}
async function portLoad() {
  if (Port.state) return; Port.state = 1;
  try {
    const [h, b] = await loadPack('a/port.json'); await rest(40); if (R.lost) return; buildMeshes(h, b); for (const k in PLANES) if (h.info[PLANES[k].mesh]) PLANES[k].eye = h.info[PLANES[k].mesh].eye; await rest(40); isleMesh(); Port.dec = isleDecal(); await rest(40);
    const hq = fxDefs(), a = program('isle', VS_ISLE, FS_ISLE, hq); await readyLater(a); await rest(40); const c = program('cloud', VS_FULL, FS_CLOUD, ['DEPTH 0.']); await readyLater(c); if (R.lost) return; R.prog.isle = a; R.prog.cloud = c;
    Grounds.push((x, y) => onCause(x, y) ? causeZ(y) : onSite(x, y) ? (onTerrace(x, y) ? .16 : siteHard(x, y) ? 0 : .03) : undefined); Lands.push((x, y) => onCause(x, y) && Math.abs(x - SITE.x) < 6.9 || onSite(x, y)); Areas.push({ x0: 228, x1: 242, y0: -600, y1: -462, name: 'Raketenbrücke' }, { x0: 125, x1: 345, y0: -815, y1: -600, name: 'Raketenplatz' });
    Grounds.unshift((x, y) => onEntry(x, y) ? marZ(y) : onMar(x, y) ? (marHard(x, y) ? 0 : marTop(y) + .012) : undefined); Lands.push(onMar); Areas.push({ x0: MAR.x0, x1: MAR.x1, y0: MAR.y1, y1: -460, name: 'Yachthafen' });
    Grounds.push((x, y) => onBridge(x, y) ? bridgeZ(y) : onIsle(x, y) ? (Math.abs(x) < 150 && y > -964 && y < -932 ? .15 : portHard(x, y) ? 0 : .03) : undefined); Lands.push((x, y) => onBridge(x, y) || onIsle(x, y));
    Areas.push({ x0: -8, x1: 8, y0: -880, y1: -462, name: 'Meeresbrücke' }, { x0: 780, x1: 1150, y0: -1200, y1: -880, name: 'UFO-Landeplatz' }, { x0: -1150, x1: 1150, y0: -1480, y1: -1200, name: 'Startbahn' }, { x0: -1150, x1: 1150, y0: -1200, y1: -880, name: 'Flughafen' });
    PADS.push({ x: -200, y: -1100, name: 'Flughafen' }); portLayout(); if (R.space || S.mode === 'space') { const s = Sp.stage, o = Sp.orb; rocketInit(); Sp.stage = s; if (o) Sp.orb = o; } else rocketInit(); Port.state = 2; R.shKey = ''; R.cubeInit = false; if (Hub.on && Hub.tab === 'map') bigDraw();
  } catch (e) { console.warn('airport', e); Port.state = 3; }
}
function portHard(x, y) { if (Math.abs(x) < 93 && y < -963 && y > -1007.5) return true; if (isRunway(x, y) || onApron(x, y)) return true; if (Math.abs(y + 1225) < 12 && Math.abs(x) < 1052) return true; if (y > -1333 && y < -1221) for (const q of [-1040, -520, 0, 520, 1040]) if (Math.abs(x - q) < 12) return true; if (Math.abs(x - 70) < 420 && y > -1178 && y < -1006) return true; if (y > -1225 && y < -1165 && (Math.abs(x + 150) < 12 || Math.abs(x) < 12 || Math.abs(x - 260) < 12)) return true; if (Math.abs(x) < 6 && y > -927 || Math.abs(y + 925) < 6 && x > -340 && x < 940) return true; if (Math.abs(x - 930) < 6 && y > -1016 && y < -920) return true; if (Math.abs(x - 118) < 92 && Math.abs(y + 899) < 17) return true; return Math.hypot(x - DISC.x, y - DISC.y) < 52; }

// ---------------------------------------------------------------- drawing
const KPORT = { kind: 0, alpha: .5 }, TP = new Float32Array(16);
function portGround(vp, cam, P) { if (Port.state !== 2 || cam[1] > 900 && cam[2] < 60) return; const gl = G.gl, p = R.prog.isle; commonU(p, vp, cam); if (p.u.uCut) gl.uniform1f(p.u.uCut, Luft.state === 2 ? 1 : 0); bindTex(p, 'uDec', gl.TEXTURE_2D, Port.dec); gl.enable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.bindVertexArray(Port.vao); gl.drawElements(gl.TRIANGLES, Port.n, gl.UNSIGNED_SHORT, 0); gl.disable(gl.POLYGON_OFFSET_FILL); }
function portQueue(P, cam, shadow, cube) {
  if (Port.state !== 2) return; const far = shadow ? 150 : cube ? 260 : 4200, k = R.q.far * (shadow && R.q.small ? .3 : 1); // on phones shadows come from the simpler forms
  for (const q of Port.list) { const d = Math.max(0, Math.hypot(q.x - cam[0], q.y - cam[1]) - q.rad); if (d > Math.min(far, q.far || 4200) || !boxIn(P, q.x, q.y, q.z + q.hgt / 2, q.rad, q.rad, q.hgt / 2 + 2)) continue; put(TP, q.p ? carRot(q.h, q.p, 0) : q.rot || (q.rot = carRot(q.h, 0, 0)), q.x, q.y, q.z, q.s, q.c, q.w); const l = q.lod ? q.offen ? (FH.state === 2 && fhNah(cam) ? 0 : 1) : (cube ? q.lod.length : d > (q.lod[1] || 1e9) * k ? 2 : d > q.lod[0] * k || shadow && R.q.small ? 1 : 0) : ''; queue(q.m + l, TP, 0, 1, KPORT); }
  for (const c of Planes) if (!(c === S.car && S.cam === 0 && !shadow && !c.plane.raw)) planeQueue(c, P, cam, shadow, cube, far); for (const c of Luft.sale) planeQueue(c, P, cam, shadow, cube, far); rocketQueue(P, cam, shadow, cube, far); siteQueue(P, cam, shadow, cube);
  if (shadow || cube) return; const sz = W.impSize[2]; for (const p of Port.palms) { const d = Math.hypot(p[0] - cam[0], p[1] - cam[1]); if (d > 900 * k || !boxIn(P, p[0], p[1], 6, 4, 4, 7)) continue; if (d < 90 * k) { const c = Math.cos(p[2]) * p[3], s = Math.sin(p[2]) * p[3], t = TP; t.fill(0); t[0] = c; t[1] = -s; t[3] = p[0]; t[4] = s; t[5] = c; t[7] = p[1]; t[10] = p[3]; t[12] = t[13] = t[14] = 1; Q.layer = 2; queue(d < 34 ? 'tree20' : 'tree21', t, 0, 1, KD); Q.layer = 0; } else { const a = Math.atan2(cam[1] - p[1], cam[0] - p[0]) + Math.PI / 2, w = sz[0] * p[3], c = Math.cos(a), s = Math.sin(a), t = TP; t[0] = c * w; t[1] = -s; t[2] = 0; t[3] = p[0]; t[4] = s * w; t[5] = c; t[6] = 0; t[7] = p[1]; t[8] = t[9] = 0; t[10] = sz[1] * p[3]; t[11] = 0; t[12] = t[13] = t[14] = 1; t[15] = 0; Q.layer = 2; queue('imp2', t, 0, 1, KIMP); Q.layer = 0; } }
}
function planeQueue(c, P, cam, shadow, cube, far) {
  if (FL.drin && c === FL.c && !shadow && kabInnen(cam) || FL.drin && c.net && Math.hypot(c.x - FL.c.x, c.y - FL.c.y, c.fly - FL.c.fly - FL.c.z) < 32) return; const s = c.plane, z = c.z + c.fly, d = Math.hypot(c.x - cam[0], c.y - cam[1], z + (s.tall || 0) - cam[2]), w = s.cull || s.len * .6; if (!planeReady(s) || cube && c === S.car || d > far || !boxIn(P, c.x, c.y, z + (s.tall || 3), w, w, s.cull ? w : s.len * .4)) return; const m = c.rot || (c.rot = carRot(c.h, 0, 0)), k = R.q.far * (shadow && R.q.small ? .3 : 1), l = cube ? 2 : d < s.lod[0] * k ? 0 : d < s.lod[1] * k ? 1 : 2; put(TP, m, c.x, c.y, z, 1, c.own || c.sale ? PAINT[c.col % PAINT.length] : LIVERY[c.col % 6], s.blue ? (c.siren ? 8 : 0) : c.burn || c.thr * (s.jets ? 1 : .25)); queue(s.mesh + l, TP, 0, 1, KPORT);
  if (s.rotor || s.mast || s.rot) rotorQueue(c, m, z, d, shadow); if (s.gear !== false && c.fly < 90 && d < 700 && !c.up) queue(s.mesh + 'g' + (l ? 1 : 0), TP, 0, 1, KPORT);
  const veil = c.spin > 20 && Luft.state === 2; if (s.prop && d < 400) for (let q = 0; q < (c.spin > 20 && !veil ? 3 : 1); q++) { const a = (c.pa || 0) + q * .5, ca = Math.cos(a), sa = Math.sin(a), r = []; for (let i = 0; i < 3; i++) r.push(m[i * 3] * ca - m[i * 3 + 2] * sa, m[i * 3 + 1], m[i * 3] * sa + m[i * 3 + 2] * ca); const h = s.prop === true ? 3.22 : s.prop[1], v = s.prop === true ? 1.3 : s.prop[2]; put(TP, r, c.x + m[1] * h + m[2] * v, c.y + m[4] * h + m[5] * v, z + m[7] * h + m[8] * v, 1, WHITE, 0); queue(veil ? 'pdisc' : 'propl', TP, 0, 1, KPORT); }
}
function portGlows(cam, add) { if (Port.state !== 2 || R.preset !== 2) return; for (const q of Port.glow) { const d = Math.hypot(q.x - cam[0], q.y - cam[1]); if (d < 2400) add(q.x, q.y, .5, 1.3 + d * .006, q.y > -1260 ? [.02, .06, .22] : [.16, .14, .10]); } }

// ---------------------------------------------------------------- flying an aircraft
function boardPlane(c) {
  if (c.plane.hover) { boardHover(c); return; } if (c.plane.float && !c.gate) { S.mode = 'fly'; Object.assign(c, { auto: 0, z: 0, fly: planeFloor(c), v: 0, vz: 0, thr: 0, pitch: 0, roll: 0, state: 2, air: false, stall: 0, up: false, trick: null }); c.rot = carRot(c.h, 0, 0); airHint('float'); return; } if (c.plane.stunt) airHint('stunt');
  S.mode = 'fly'; if (c.gate) { c.gate = false; c.x = RUN.x; c.y = RUN.y; c.h = -Math.PI / 2; bigMsg('Startfreigabe', 'Gas halten, dann mit dem Pfeil nach oben abheben', 4.5); const b = Planes.find(q => q !== c && isRunway(q.x, q.y) && q.x < -850); if (b) { b.x = -1040; b.y = -1262; } }
  Object.assign(c, { auto: 0, fly: Math.max(0, c.fly) + Math.max(0, c.z || 0), v: 0, vz: 0, thr: 0, pitch: 0, roll: 0, z: 0, state: 2, air: c.fly > .5, stall: 0, up: false }); c.rot = carRot(c.h, 0, 0); if (c.home === undefined) c.home = { x: c.x, y: c.y, h: c.h };
}
function stepPlane(dt) {
  if (S.car.taxi) { ltLauf(dt); return; }
  if (S.car.plane.hover) { stepHover3(dt); return; } if (S.car.trick && trickStep(S.car, dt)) return;
  const c = S.car, s = c.plane, k = In.keys, gas = clamp(In.gas + (k.KeyW || k.ArrowUp ? 1 : 0), 0, 1), brk = clamp(In.brake + (k.KeyS || k.ArrowDown ? 1 : 0), 0, 1), st = clamp(In.steer + In.arrow - In.mx + (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0), -1, 1), up = clamp(In.up + (k.Space ? 1 : 0) - (k.ShiftLeft || k.KeyC ? 1 : 0), -1, 1), g = 9.81;
  if (c.auto) { if (c.auto !== 3 && (Math.abs(st) > .5 || Math.abs(up) > .5)) { c.auto = 0; c.thr = Math.max(c.thr, .45); toast('Du steuerst wieder selbst'); } else { autoStep(c, dt); return; } }
  c.thr = clamp(c.thr + (gas * .55 - brk * .8) * dt, 0, 1); const sp = c.v, q = sp / s.top; let ax = s.p * c.thr * (1.08 - q * q * 1.08) - (.05 + q * q * .9) * s.p * .28 - (c.air ? g * Math.sin(c.pitch) * .55 : 0); if (!c.air) ax -= brk && c.thr < .05 ? 6.5 * brk : .12 + (c.wet ? .10 + c.v * .035 : s.float && c.y > -530 && c.y < -459 ? 4.6 : portHard(c.x, c.y) || !onIsle(c.x, c.y) ? 0 : 1.2); if (c.air && brk && c.thr < .05) ax -= 3.5 * brk; const rev = s.float && !c.air && c.wet && c.thr < .02 && sp < .4; if (rev) ax = brk ? -1.6 : sp < 0 ? 1.2 : ax; c.v = Math.max(rev && (brk || sp < 0) ? -3.2 : 0, sp + ax * dt); if (!c.air && c.thr < .02 && Math.abs(c.v) < .25 && !(rev && brk)) c.v = 0; // on the water it can go backwards slowly
  const flow = sstep(s.vr * .55, s.vr, c.v), e = t => 1 - Math.exp(-dt * t);
  if (!c.air) { // on the wheels
    c.yr = lerp(c.yr || 0, st * .62 * (s.float && c.wet ? Math.max(.62, Math.min(1, Math.abs(c.v) / 5)) : Math.min(1, c.v / 5)) / (1 + Math.abs(c.v) * .035), e(s.float && c.wet ? 2.4 : 5)); c.h += c.yr * dt; c.roll = lerp(c.roll, 0, e(5)); c.pitch = lerp(c.pitch, up > 0 ? .19 * flow : 0, e(1.6)); const gz = s.float ? planeFloor(c) : groundZ(c.x, c.y); c.fly = lerp(c.fly, gz, e(12)); c.vz = 0; if (c.pitch > .07 && c.v > s.vr) { c.air = true; c.vz = 1.5; sndHit(300, .4, .2); }
  } else {
    const slow = c.v < s.vr * .86; c.stall = lerp(c.stall, slow ? 1 : 0, e(slow ? .8 : 3)); if (slow && S.time > (c.warn || 0)) { c.warn = S.time + 5; toast('Zu langsam. Gib Gas.'); sndBuzz(); } const tp = up > 0 ? .34 : up < 0 ? -.27 : .02; c.pitch = lerp(c.pitch, tp * (1 - c.stall) - .30 * c.stall, e(1.15)); c.roll = lerp(c.roll, -st * s.roll, e(st ? 1.5 : 1.9)); const tr = -Math.tan(c.roll) * g / Math.max(c.v, 14) * s.turn; c.yr = lerp(c.yr || 0, tr, e(3)); c.h += c.yr * dt; const gam = c.pitch - .02 - c.stall * .10; c.vz = lerp(c.vz, c.v * Math.sin(gam) - c.stall * 5, e(1.6)); c.fly += c.vz * dt; if (c.fly > 3600) { c.fly = 3600; c.vz = Math.min(0, c.vz); }
  }
  const f = fwdOf(c.h), cg = Math.cos(Math.asin(clamp(c.vz / Math.max(c.v, 1), -.9, .9))); c.x += f[0] * c.v * cg * dt; c.y += f[1] * c.v * cg * dt; planeEdge(c, dt);
  if (c.air) { // walls and touchdown
    const p = { x: c.x, y: c.y }; if (c.fly < 700 && collide(p, s.r + 1.2, c.fly + 1)) { planeCrash(c, 'Das war knapp'); return; } const land = Math.abs(c.x) < 508 && c.y > -459 && c.y < 490 || isLand(c.x, c.y), gz = s.float ? planeFloor(c) : land ? groundZ(c.x, c.y) : -2.4;
    if (land && c.fly < gz - 1.2 && cityOut(c.x, c.y) && Insel.on) { planeCrash(c, 'Der Berg war höher'); return; } if (c.fly <= gz && (c.vz < 0 || land && c.fly < gz - .3)) { const hard = -c.vz > 7 || Math.abs(c.roll) > .5 || c.pitch < -.16; if (!land && !s.float) planeCrash(c, 'Im Meer gelandet'); else if (hard) planeCrash(c, 'Zu hart aufgesetzt'); else { c.fly = gz; c.air = false; c.vz = 0; sndHit(1500, .35, .35); S.shake = .12; if (s.float && gz < SEA + .1) { bigMsg('Gewassert', 'Fahr an einen Steg oder starte wieder durch', 3); sndHit(700, .5, .3); } if (isRunway(c.x, c.y)) { bigMsg('Gelandet', 'Bremse halten bis zum Stillstand', 3); Stats.lands = (Stats.lands || 0) + 1; saveStats(); } } }
  } else if (s.float) { const was = c.wet; floatStep(c, dt, was); if (!c.wet) { const p = { x: c.x, y: c.y }; if (collide(p, s.r, 1)) { c.x = p.x; c.y = p.y; c.v *= .5; } } } else if (c.v > 1) { const p = { x: c.x, y: c.y }; if (collide(p, s.r, 1)) { c.x = p.x; c.y = p.y; if (c.v > 12) { planeCrash(c, 'Angestoßen'); return; } c.v *= .5; } if (!isLand(c.x, c.y) && !(Math.abs(c.x) < 508 && c.y > -459 && c.y < 490)) { planeCrash(c, 'Im Meer gelandet'); return; } }
  c.up = c.fly > 26; c.pa = (c.pa || 0) + (c.spin = lerp(c.spin, c.thr > .02 || c.v > 1 ? 12 + c.thr * 70 : 0, e(2))) * dt; c.rot = carRot(c.h, c.pitch, c.roll); S.thr = c.thr; S.x = c.x; S.y = c.y; S.z = c.fly; look(dt, c.v > 5);
}
// the autopilot: out over the sea, onto the line of the runway, down the glide path and to a stop
const RUNPIN = { x: RUN.x + 60, y: RUN.y, z: 0, name: 'Landebahn' };
function autoStep(c, dt) {
  const s = c.plane, e = t => 1 - Math.exp(-dt * t), td = RUN.x + 200, vap = Math.max(s.vr * 1.2, 26), w = .20, r = vap * 1.25 / w, La = clamp(vap * 34, 1000, 3000), left = td - c.x, off = c.y - RUN.y, f = fwdOf(c.h);
  if (c.auto === 3) { c.thr = 0; c.v = Math.max(0, c.v - (c.v > 30 ? 6.5 : 4) * dt); c.h += clamp(angDiff(-Math.PI / 2 - clamp(off * .02, -.2, .2), c.h), -.3 * dt, .3 * dt); c.pitch = lerp(c.pitch, 0, e(1.2)); c.roll = lerp(c.roll, 0, e(4)); const g = fwdOf(c.h); c.x += g[0] * c.v * dt; c.y += g[1] * c.v * dt; c.fly = groundZ(c.x, c.y); c.vz = 0; if (c.v < .2) { c.v = 0; c.auto = c.side = 0; bigMsg('Gelandet', 'Du kannst aussteigen', 3.4); Stats.lands = (Stats.lands || 0) + 1; saveStats(); } }
  else {
    const side = c.side || (c.side = off > 0 ? 1 : -1), ex = td - La - 1.5 * r, ey = RUN.y + side * 1.6 * r; // the point where the turn towards the runway begins, on the side the plane comes from
    if (c.auto === 1 && (f[0] > .5 && Math.abs(off) < Math.max(80, left * .3) && left > Math.max(700, c.fly * 8, r * 3 + Math.abs(off) * 4) || Math.hypot(c.x - ex, c.y - ey) < r * .8)) c.auto = 2; const two = c.auto === 2, tx = two ? c.x + r * .9 : ex, ty = two ? RUN.y : ey, town = Math.abs(c.x) < 720 && c.y > -560 && c.y < 640, berg = bergVor(c, 1500);
    const alt = two ? Math.min(Math.max(420, c.fly), Math.max(0, left) * .0875) : Math.max(town ? 620 : 0, berg > 0 ? berg + 170 : 0, La * .0875 + 60), want = two ? lerp(vap, Math.min(s.top * .6, vap * 1.7), sstep(900, 3200, left)) : Math.min(s.top * .72, vap * 2), th = Math.atan2(-(tx - c.x), ty - c.y), dh = angDiff(th, c.h), yr = clamp(dh * .9, -w, w); c.v += clamp(want - c.v, -9 * dt, 5 * dt); c.thr = lerp(c.thr, c.v < want ? .7 : .25, e(1)); c.yr = lerp(c.yr || 0, yr, e(2)); c.h += c.yr * dt; c.roll = lerp(c.roll, -clamp(c.yr * c.v / 24, -.6, .6), e(2));
    let vz = clamp((alt - c.fly) * .45 - (two && left > 0 && alt < 419 ? c.v * .0875 : 0), -Math.min(16, c.v * .27), 9); if (two && c.fly < 9) vz = -Math.max(.9, c.fly * .42); c.vz = lerp(c.vz, vz, e(1.5)); c.fly += c.vz * dt; c.pitch = lerp(c.pitch, clamp(Math.atan2(c.vz, Math.max(c.v, 10)) + (two && c.fly < 12 ? .10 : .035), -.3, .3), e(1.6)); c.stall = 0; const g = fwdOf(c.h); c.x += g[0] * c.v * dt; c.y += g[1] * c.v * dt;
    if (two && c.fly <= 0) { c.fly = 0; c.air = false; c.vz = 0; c.auto = 3; sndHit(1500, .35, .35); S.shake = .12; }
  }
  c.up = c.fly > 26 && !(c.auto === 2 && left < 1900); c.pa = (c.pa || 0) + (c.spin = lerp(c.spin, 12 + c.thr * 70, e(2))) * dt; c.rot = carRot(c.h, c.pitch, c.roll); S.thr = c.thr; S.x = c.x; S.y = c.y; S.z = c.fly; look(dt, true);
}
Acts.push(() => {
  const c = S.car; if (S.mode !== 'fly' || !c || !c.plane || c.plane.hover || c.trick) return null; if (c.auto) return c.auto === 3 ? null : { icon: 'plane', t: 'Selbst steuern', n: 'Autopilot landet gerade', f: () => { c.auto = c.side = 0; c.thr = .5; } };
  return c.air ? { icon: 'plane', t: 'Autopilot', n: 'Landen lassen', f: () => { c.auto = 1; c.side = 0; toast('Der Autopilot fliegt dich zur Landebahn', 5); sndInfo(); } } : null;
});
// two airliners on a long loop: approach, a run along the runway, take-off, back over the sea
function airTraffic(dt) {
  const H = 4200, R1 = 900, A = Math.PI * R1, T = 4 * H + 2 * A; if (!Port.air) { Port.air = []; for (let i = 0; i < 2; i++) { const c = { plane: PLANES.jet, name: PLANES.jet.name, ai: true, x: 0, y: 0, z: 0, h: 0, col: 3 + i, fly: 200, v: 80, thr: .5, spin: 0, state: 2, u: i * T / 2 + 1500, clear: 0 }; Port.air.push(c); Planes.push(c); } }
  const p = S.car && S.car.plane ? S.car : S, busy = isRunway(p.x, p.y) && !(S.car && S.car.plane && S.car.air && S.car.fly > 120) || Planes.some(q => !q.ai && !q.gate && isRunway(q.x, q.y) && q.fly < 60);
  for (const c of Port.air) {
    let u = c.u, x, y, h, z = 330, roll = 0, sl = 0, v = 118; c.up = true; if (u < 2 * H) { x = u - H; y = RUN.y; h = -Math.PI / 2; const td = -760, to = 330; if (x < td) { z = Math.min(330, (td - x) * .0875); sl = z < 330 ? -.0875 : 0; v = 80; } else if (x < to) { z = 0; const k = (x - td) / (to - td); v = 80 - 34 * Math.sin(Math.PI * Math.min(1, k * 1.05)) + 6 * k; } else { const d = x - to; z = Math.min(330, d * .10 * sstep(0, 260, d)); sl = z < 330 ? .10 * sstep(0, 200, d) : 0; v = 88 + Math.min(30, d * .02); } c.up = z > 60; }
    else if ((u -= 2 * H) < A) { const a = u / R1; x = H + Math.sin(a) * R1; y = RUN.y - R1 + Math.cos(a) * R1; h = -Math.PI / 2 - a; roll = .36; } else if ((u -= A) < 2 * H) { x = H - u; y = RUN.y - 2 * R1; h = Math.PI / 2; v = 135; } else { u -= 2 * H; const a = u / R1; x = -H - Math.sin(a) * R1; y = RUN.y - R1 - Math.cos(a) * R1; h = Math.PI / 2 - a; roll = .36; }
    c.clear = lerp(c.clear, busy ? 1 : 0, 1 - Math.exp(-dt * .5)); const on = z < 6 && c.clear < .05, e = 1 - Math.exp(-dt * 1.1); c.v = lerp(c.v, v, 1 - Math.exp(-dt * .5)); c.u = (c.u + c.v * dt) % T; const zz = Math.max(z, 95 * c.clear); c.x = x; c.y = y; c.h = h; c.roll = lerp(c.roll || 0, roll, e); c.pitch = lerp(c.pitch || 0, on ? 0 : Math.atan(sl) + .04, e); c.fly = zz; c.rot = carRot(c.h, c.pitch, c.roll); c.thr = sl < 0 || on && x < -200 ? .15 : .7; if (FL.leer) c.x = 9.9e5; // the sky belongs to the flight the player is on
  }
}
function planeEdge(c) { weltWrap(c); }
function planeCrash(c, why) { // back to the runway, nobody is hurt
  if (S.fading) return; sndCrash(9); S.shake = .5; c.v = 0; c.vz = 0; c.air = false; fade(() => { Object.assign(c, { auto: 0, x: RUN.x, y: RUN.y, h: -Math.PI / 2, fly: 0, v: 0, thr: 0, pitch: 0, roll: 0, vz: 0, stall: 0, air: false }); c.rot = carRot(c.h, 0, 0); S.x = c.x; S.y = c.y; R.cubeInit = false; R.expoInit = false; R.shKey = ''; bigMsg(why, 'Nächster Versuch, die Bahn ist frei', 3.4); }, 420);
}

// ---------------------------------------------------------------- flight deck
const Deck = { eye: [0, 0, 0] };
function deckInit() {
  const gl = G.gl, vao = f => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(f), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); gl.bindVertexArray(null); return { v, n: f.length / 5 }; }, q = (x, u0, u1) => { const f = []; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.push(x + a * .285, .788, -.30 + b * .102, u0 + (a + 1) / 2 * (u1 - u0), (1 - b) / 2); return vao(f); }; Deck.l = q(-.02, 0, .5); Deck.r = q(.72, .5, 1);
}
function deckOrg(c) { const m = c.rot, e = c.plane.eye, z = c.z + c.fly; return [c.x + m[0] * e[0] + m[1] * e[1] + m[2] * e[2], c.y + m[3] * e[0] + m[4] * e[1] + m[5] * e[2], z + m[6] * e[0] + m[7] * e[1] + m[8] * e[2]]; }
function deckDraw(c, v, asp, part) {
  if (part) return; if (!Deck.l) deckInit(); const gl = G.gl, m = c.rot, org = deckOrg(c), t = TP, vp = M4.mul(M4.persp(v.fovy, asp, .035, 40), M4.view(v.p, v.r, v.u, v.f)); clearQ(); put(t, m, org[0], org[1], org[2], 1, WHITE, 0); queue('fd_in', t, 0, 1, KIN);
  const a = -(c.roll || 0) * .9, b = (c.pitch || 0) * .35, ca = Math.cos(a), sa = Math.sin(a), w = []; for (let i = 0; i < 3; i++) w.push(m[i * 3] * ca - m[i * 3 + 2] * sa, m[i * 3 + 1], m[i * 3] * sa + m[i * 3 + 2] * ca); for (const x of [-.02, .70]) { const y = .56 - b, z = -.33; put(t, w, org[0] + m[0] * x + m[1] * y + m[2] * z, org[1] + m[3] * x + m[4] * y + m[5] * z, org[2] + m[6] * x + m[7] * y + m[8] * z, 1, WHITE, 0); queue('fd_yoke', t, 0, 1, KIN); } flushQ();
  const p = R.prog.prop, s = R.sun; commonU(p, vp, v.p); gl.uniform1f(p.u.uIn, .42); if (p.u.uRf) gl.uniform4f(p.u.uRf, m[0] * s[0] + m[3] * s[1] + m[6] * s[2], m[1] * s[0] + m[4] * s[1] + m[7] * s[2], m[2] * s[0] + m[5] * s[1] + m[8] * s[2], 1); gl.disable(gl.CULL_FACE); drawQueue(p, 0); if (p.u.uRf) gl.uniform4f(p.u.uRf, 0, 0, 0, 0); gl.uniform1f(p.u.uIn, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const l = R.space ? .5 : [.9, 1.15, .055][R.preset]; cockQuad(Deck.l, vp, m, org, l); cockQuad(Deck.r, vp, m, org, l); gl.disable(gl.BLEND);
}
// attitude, speed, height on the left; map or course on the right
function deckScreen(o) {
  const x = Cock.cx, F = 'T, "Arial Narrow", sans-serif', txt = (s, X, Y, f, c, a) => { x.font = f + ' ' + F; x.fillStyle = c; x.textAlign = a || 'left'; x.fillText(s, X, Y); }; x.fillStyle = '#04060a'; x.fillRect(0, 0, 1536, 256); x.textBaseline = 'alphabetic';
  x.save(); x.beginPath(); x.rect(190, 8, 388, 240); x.clip(); x.translate(384, 128); x.rotate(-o.roll); const py = clamp(o.pitch * 230, -210, 210); x.fillStyle = '#2f6fd0'; x.fillRect(-500, -900 + py, 1000, 900); x.fillStyle = '#7a4a22'; x.fillRect(-500, py, 1000, 900); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(-500, py); x.lineTo(500, py); for (let k = -4; k <= 4; k++) if (k) { const y = py - k * 40, w = k % 2 ? 26 : 52; x.moveTo(-w, y); x.lineTo(w, y); } x.stroke(); x.restore(); x.strokeStyle = '#ffd27a'; x.lineWidth = 7; x.beginPath(); x.moveTo(296, 128); x.lineTo(352, 128); x.lineTo(366, 142); x.moveTo(472, 128); x.lineTo(416, 128); x.lineTo(402, 142); x.stroke();
  txt(String(Math.round(o.kmh)), 168, 146, '800 64px', '#fff', 'right'); txt('km/h', 168, 184, '700 28px', '#9fb0c8', 'right'); txt(o.alt, 600, 146, '800 64px', '#fff'); txt(o.unit, 600, 184, '700 28px', '#9fb0c8'); txt((o.vz >= 0 ? '+' : '') + Math.round(o.vz) + ' m/s', 600, 222, '700 28px', o.vz < -7 ? '#ff6d5a' : '#7fe0b8'); txt('Schub', 168, 222, '700 28px', '#9fb0c8', 'right'); x.fillStyle = '#26303f'; x.fillRect(20, 236, 150, 10); x.fillStyle = '#ff8f4e'; x.fillRect(20, 236, 150 * o.thr, 10);
  x.save(); x.beginPath(); x.rect(776, 8, 752, 240); x.clip(); if (o.map) o.map(x, 776, 8, 752, 240); x.restore(); txt(o.name, 792, 44, '700 30px', '#fff'); if (o.goal) txt(o.goal, 1512, 44, '700 30px', '#ff86b0', 'right'); const gl = G.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, Cock.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, Cock.cv);
}
