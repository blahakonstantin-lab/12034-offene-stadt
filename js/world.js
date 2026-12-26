// Loads the city, keeps instance lists and answers collision questions.
'use strict';
const XR = [-480, -360, -250, -130, 0, 120, 235, 360, 480], YR = [-420, -310, -205, -100, 10, 120, 235, 350, 460];
const XT = [1, 2, 1, 1, 0, 2, 1, 2, 1], YT = [1, 2, 1, 2, 1, 2, 1, 2, 1];
const HW = [8.8, 5.9, 5.4], SWK = [6.2, 4.3, 3.1], RC = 4.5;
const PAINT = [[.74, .74, .72], [.010, .010, .011], [.36, .37, .38], [.055, .058, .062], [.012, .028, .10], [.32, .010, .008], [.010, .042, .024], [.13, .24, .31], [.38, .33, .25], [.46, .11, .008], [.17, .175, .18], [.080, .007, .012], [.60, .085, .17], [.02, .33, .31], [.64, .34, .012], [.085, .016, .17]];
const CLOTH = [[.36, .035, .025], [.035, .11, .07], [.025, .05, .13], [.46, .38, .25], [.48, .23, .035], [.09, .09, .09], [.25, .075, .11], [.06, .16, .18]];
const MODELS = ['sed', 'hat', 'wag', 'suv2', 'van', 'sport', 'gt', 'suv', 'box', 'bus'];

const MATS = {
  0: [1, 1, 1, .42, 0, -1], 1: [.03, .03, .032, .34, 0], 2: [.5, .5, .5, .05, 0], 3: [.012, .012, .012, .5, 0], 4: [.022, .022, .023, .62, 0], 5: [.034, .034, .035, .7, 0], 6: [.16, .085, .045, .55, 0], 7: [.016, .016, .017, .9, 0], 8: [.55, .55, .56, .28, 1], 9: [.012, .012, .012, .35, 0],
  10: [.72, .72, .69, .5, 0], 11: [.5, .14, .01, .25, 0], 12: [.30, .008, .006, .2, 0], 13: [.72, .75, .8, .14, .35], 14: [.88, .88, .88, .03, 1], 15: [.40, .02, .015, .35, 0], 16: [.42, .42, .43, .35, 1], 17: [.018, .018, .018, .75, 0], 18: [.016, .016, .016, .88, 0], 19: [.035, .035, .037, .3, .6],
  20: [.62, .62, .64, .22, 1], 21: [.022, .022, .022, .65, 0], 22: [.010, .010, .010, .45, 0], 23: [.002, .002, .002, .9, 0], 24: [.85, .88, .92, .08, .6], 25: [.68, .68, .66, .4, 0], 26: [.01, .01, .01, .2, 0], 27: [.8, .6, .1, .3, 0],
  28: [.17, .26, .07, .42, 0], 29: [.30, .275, .235, .86, 0], 30: [.78, .30, .34, .55, 0], 31: [.10, .50, .50, .5, 0], 32: [.80, .55, .14, .5, 0],
  33: [.75, .75, .74, .34, 0], 34: [.60, .59, .56, .7, 0], 96: [.82, .82, .83, .07, 1], 97: [.46, .37, .25, .5, 0], 98: [.5, .015, .01, .2, 0], 99: [.015, .05, .55, .2, 0], 100: [.5, .16, .02, .3, 0], 101: [.035, .028, .024, .6, 0], 102: [.04, .45, .45, .55, 0], 103: [.70, .63, .48, .32, 0], 104: [.02, .30, .19, .35, 0], 106: [.05, .05, .055, .16, .3], 107: [.35, .02, .12, .35, 0], 105: [.75, .42, .05, .3, 0],
  35: [.80, .80, .79, .22, 0], 36: [.75, .76, .78, .25, 1], 37: [.42, .43, .45, .35, 0], 38: [.034, .034, .036, .75, 0], 39: [.85, .60, .22, .30, 1], 95: [.9, .9, .88, .5, 0], 90: [.012, .02, .07, .16, .2], 91: [.3, .02, .01, .3, 0], 92: [.03, .04, .045, .06, 0], 93: [.02, .02, .02, .6, 0], 94: [.20, .16, .13, .38, 1],
  40: [.118, .098, .076, .92, 0], 41: [.1, .2, .05, .6, 0], 42: [.020, .025, .025, .42, .2], 43: [.5, .5, .5, .32, 1], 44: [.7, .7, .7, .5, 0], 45: [.1, .01, .01, .3, 0], 46: [.1, .05, .01, .3, 0], 47: [.01, .08, .04, .3, 0], 48: [.30, .18, .09, .62, 0], 49: [.42, .41, .38, .85, 0], 50: [.70, .70, .68, .42, 0], 51: [.02, .08, .35, .35, 0], 52: [.5, .02, .02, .35, 0], 53: [.6, .65, .65, .05, 0],
  54: [.5, .5, .5, .4, 0], 55: [1, 1, 1, .85, 0, -1], 56: [.42, .2, .12, .85, 0], 57: [.05, .035, .025, .95, 0], 58: [.02, .05, .055, .06, 0], 59: [.72, .46, .16, .24, 1], 60: [.1, .01, .01, .3, 0], 61: [.01, .08, .04, .3, 0], 62: [.72, .43, .02, .35, 0], 63: [.30, .13, .09, .9, 0], 64: [.30, .32, .33, .45, .3], 65: [1, 1, 1, .25, 0, -1], 66: [.02, .03, .04, .15, 0], 67: [.1, .2, .3, .3, 0], 68: [.52, .48, .41, .86, 0], 69: [1, 1, 1, .9, 0, -1], 70: [.03, .035, .04, .06, 0],
  73: [.026, .026, .028, .66, 0], 74: [.2, .1, .05, .5, 0], 75: [.024, .024, .026, .56, 0], 76: [.098, .026, .010, .15, 0], 77: [.60, .60, .61, .27, 1], 78: [.006, .006, .007, .22, 0], 79: [.34, .33, .31, .95, 0], 80: [.022, .022, .023, .98, 0], 81: [.4, .3, .2, .75, 0], 82: [.1, .1, .1, .5, 0], 83: [.86, .88, .90, .012, 1], 84: [.014, .014, .015, .8, 0], 85: [.024, .024, .026, .5, 0], 86: [.003, .003, .004, .18, 0], 87: [.004, .004, .004, .8, 0], 88: [.55, .55, .55, .6, 0], 89: [.42, .016, .012, .35, 0]
};

// type: [mesh lod list, [max distance per lod], kind, colour source]
const PROPS = {
  lamp: [['lamp0', 'lamp1'], [38, 300]], lantern: [['lantern0', 'lantern1'], [24, 170]], tl: [['tl'], [230], 0, 's'], tlarm: [['tlarm'], [260], 0, 's'], bench: [['bench0', 'bench1'], [18, 90]], bin: [['bin'], [80]], planter: [['planter'], [90]], bed: [['bed'], [150]],
  cafe: [['cafe0', 'cafe1'], [16, 90], 0, 'c'], parasol: [['parasol'], [170], 4, 'c'], busstop: [['busstop'], [190], 1, 'p'], column: [['column'], [170], 7, 'p'], charger: [['charger'], [70]], mail: [['mail'], [90]], bike: [['bike0', 'bike1'], [14, 75], 0, 'c'],
  awning: [['awning'], [180], 5, 'c'], balc: [['balc0', 'balc1'], [26, 190]], balcg: [['balcg'], [260]], dormer: [['dormer0', 'dormer1'], [55, 420]], chimney: [['chimney0', 'chimney1'], [50, 380]], hvac: [['hvac0', 'hvac1'], [40, 420]], fountain: [['fountain'], [260]], ring: [['ring0', 'ring1'], [110, 1200]], boat: [['boat'], [260], 0, 'c'], rail: [['rail0', 'rail1'], [26, 130]], blade: [['blade'], [110], 2, 'p'], sign: [['sign'], [90], 6, 'p'], lounger: [['lounger'], [120], 0, 'c'], hut: [['hut0', 'hut1'], [45, 420]]
};

const W = { mesh: {}, inst: {}, parked: [], ready: false };

function meshVAO(vbo, ibo, m) {
  const gl = G.gl, v = gl.createVertexArray();
  gl.bindVertexArray(v);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.SHORT, true, 12, m.v); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 12, m.v + 8); // four bytes at a time: place and packed normal, then material, shade and picture
  for (let i = 4; i < 8; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bindVertexArray(null);
  return { vao: v, off: m.i, count: m.c, opaque: m.o, s: m.s };
}

function buildMeshes(j, buf, um) { // um: other names for models that would replace one of the same name
  const [vbo, ibo] = splitPack(buf, Object.values(j.mesh), 12);
  for (const k in j.mesh) { if (k.startsWith('tree')) j.mesh[k].o = j.mesh[k].c; W.mesh[um ? um(k) : k] = meshVAO(vbo, ibo, j.mesh[k]); }
}

function buildImpostors(sizes) {
  // two triangles per tree species in the common 12 byte vertex format
  const gl = G.gl, dv = new DataView(new ArrayBuffer(6 * 4 * 12 + 12)), vbo = gl.createBuffer(), ibo = gl.createBuffer();
  for (let t = 0; t < 6; t++) for (let i = 0; i < 4; i++) {
    const o = (t * 4 + i) * 12, x = i === 1 || i === 2 ? 1 : 0, y = i >= 2 ? 1 : 0;
    dv.setInt16(o, x ? 16383 : -16383, true); dv.setInt16(o + 2, 0, true); dv.setInt16(o + 4, y ? 32767 : 0, true);
    dv.setInt8(o + 6, 0); dv.setInt8(o + 7, -127); dv.setUint8(o + 8, 255); dv.setUint8(o + 9, 41);
    dv.setUint8(o + 10, 128 + 32 * (t % 4) + (x ? 31 : 1)); dv.setUint8(o + 11, (t >= 4 ? 128 : 0) + (y ? 1 : 127));
  }
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, dv.buffer, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
  for (let t = 0; t < 6; t++) W.mesh['imp' + t] = meshVAO(vbo, ibo, { v: t * 48, i: 0, c: 6, o: 6, s: 1 });
  W.impSize = sizes;
}

// a tuft of grass: tapered blades in the common vertex format
function buildTuft() {
  const gl = G.gl, r = rng(3), n = 11, dv = new DataView(new ArrayBuffer(n * 5 * 12)), ix = []; let v = 0; const S1 = .30, add = (x, y, z, a) => { const o = v++ * 12; dv.setInt16(o, x / S1 * 32767, true); dv.setInt16(o + 2, y / S1 * 32767, true); dv.setInt16(o + 4, z / S1 * 32767, true); dv.setInt8(o + 6, Math.round(Math.cos(a) * 90)); dv.setInt8(o + 7, Math.round(Math.sin(a) * 30)); dv.setUint8(o + 8, clamp(z / .15, 0, 1) * 255); dv.setUint8(o + 9, 71); };
  for (let k = 0; k < n; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * .19, x = Math.cos(a) * d, y = Math.sin(a) * d, b = r() * 6.283, w = .0045 + r() * .003, h = .07 + r() * .085, l = .02 + r() * .06, cx = Math.cos(b) * w, cy = Math.sin(b) * w, lx = -Math.sin(b) * l, ly = Math.cos(b) * l, q = v; add(x - cx, y - cy, 0, b); add(x + cx, y + cy, 0, b); add(x + cx * .75 + lx * .35, y + cy * .75 + ly * .35, h * .6, b); add(x - cx * .75 + lx * .35, y - cy * .75 + ly * .35, h * .6, b); add(x + lx, y + ly, h, b); ix.push(q, q + 1, q + 2, q, q + 2, q + 3, q + 3, q + 2, q + 4); }
  const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, dv.buffer, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); W.mesh.tuft = meshVAO(vb, ib, { v: 0, i: 0, c: ix.length, o: ix.length, s: S1 });
}
function isGrass(x, y) {
  if (ltAuf(x, y, .1)) return false;
  if (Math.abs(x) < 1.45) return medianAt(y); if (x > -236 && x < -144) { const c = x < -190; if (c ? x > -216.3 : x < -163.7) return false; for (let j = 0; j < 8; j++) if (y > YR[j] + HW[YT[j]] + SWK[YT[j]] + .2 && y < YR[j + 1] - HW[YT[j + 1]] - SWK[YT[j + 1]] - .2) return c ? x > -236.1 : x < -143.9; return false; }
  if (x > 128.7 && x < 224.6 && y > -196.4 && y < -108.7) { const u = Math.abs(x - 176.65), v = Math.abs(y + 152.6); return u > 2.5 && v > 2.5 && Math.hypot(u, v) > 12.3; } if (y < -435.6 && y > -448.6) return (x > -465 && x < -30.3) || (x > 30.3 && x < 465); return false;
}
const CELL = 60, HALF = 660, CN = 22;
const cellOf = (x, y) => clamp(Math.floor((y + HALF) / CELL), 0, CN - 1) * CN + clamp(Math.floor((x + HALF) / CELL), 0, CN - 1);

function rows(out, o, x, y, z, r, s, c, w) {
  const a = Math.cos(r) * s, b = Math.sin(r) * s;
  out[o] = a; out[o + 1] = -b; out[o + 2] = 0; out[o + 3] = x;
  out[o + 4] = b; out[o + 5] = a; out[o + 6] = 0; out[o + 7] = y;
  out[o + 8] = 0; out[o + 9] = 0; out[o + 10] = s; out[o + 11] = z;
  out[o + 12] = c[0]; out[o + 13] = c[1]; out[o + 14] = c[2]; out[o + 15] = w;
}

// sorts the instances of one kind into 60 m cells
function gridInst(list, colour) {
  list.forEach(p => p.cell = cellOf(p.x, p.y));
  list.sort((a, b) => a.cell - b.cell);
  const data = new Float32Array(list.length * 16), cells = [];
  let cur = null;
  list.forEach((p, i) => {
    rows(data, i * 16, p.x, p.y, p.z, p.r, p.s, colour === 'c' ? CLOTH[p.c % 8] : [1, 1, 1], colour === 's' || colour === 'p' ? p.p : 0);
    if (!cur || cur.cell !== p.cell) { cur = { cell: p.cell, a: i, n: 0, x0: 1e9, y0: 1e9, z0: 1e9, x1: -1e9, y1: -1e9, z1: -1e9 }; cells.push(cur); }
    cur.n++;
    cur.x0 = Math.min(cur.x0, p.x); cur.x1 = Math.max(cur.x1, p.x); cur.y0 = Math.min(cur.y0, p.y); cur.y1 = Math.max(cur.y1, p.y); cur.z0 = Math.min(cur.z0, p.z); cur.z1 = Math.max(cur.z1, p.z);
  });
  return { data, cells, list };
}

function buildWorld(j, buf) {
  const gl = G.gl; hausPlan(j, buf);
  // facades
  const n = j.nv, vb = gl.createBuffer(), ib = gl.createBuffer(), idx = new Uint32Array(n / 4 * 6);
  for (let q = 0, o = 0; q < n; q += 4) { idx[o++] = q; idx[o++] = q + 1; idx[o++] = q + 2; idx[o++] = q; idx[o++] = q + 2; idx[o++] = q + 3; }
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buf, 0, n * 24), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  W.vbo = vb; W.vao = gl.createVertexArray(); gl.bindVertexArray(W.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  const at = (i, c, t, nm, o) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, t, nm, 24, o); };
  at(0, 4, gl.SHORT, true, 0); at(2, 2, gl.UNSIGNED_SHORT, false, 8); at(3, 2, gl.UNSIGNED_SHORT, true, 12); at(4, 4, gl.UNSIGNED_BYTE, true, 16); at(5, 2, gl.UNSIGNED_BYTE, false, 20);
  W.chunks = j.chunks.map(c => ({ a: c[0] / 4 * 6 * 4, n: c[1] / 4 * 6, x: c[2], y: c[3], z: c[4], s: c[5], sz: c[6], d: 0 }));
  // tighter boxes for culling
  const i16 = new DataView(buf);
  j.chunks.forEach((c, k) => { let ax = 0, ay = 0; for (let v = c[0]; v < c[0] + c[1]; v += 2) { ax = Math.max(ax, Math.abs(i16.getInt16(v * 24, true))); ay = Math.max(ay, Math.abs(i16.getInt16(v * 24 + 2, true))); } W.chunks[k].hx = ax / 32767 * c[5]; W.chunks[k].hy = ay / 32767 * c[5]; });
  // ground
  const g = j.ground, gb = gl.createBuffer(), gi = gl.createBuffer(), gx = new Uint32Array(g.n / 4 * 6);
  for (let q = 0, o = 0; q < g.n; q += 4) { gx[o++] = q; gx[o++] = q + 1; gx[o++] = q + 2; gx[o++] = q; gx[o++] = q + 2; gx[o++] = q + 3; }
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, gb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buf, g.o, g.n * 32), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, gx, gl.STATIC_DRAW);
  W.gvao = gl.createVertexArray(); gl.bindVertexArray(W.gvao); gl.bindBuffer(gl.ARRAY_BUFFER, gb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gi);
  const ag = (i, c, t, nm, o) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, t, nm, 32, o); };
  ag(0, 3, gl.FLOAT, false, 0); ag(1, 2, gl.FLOAT, false, 12); ag(2, 4, gl.UNSIGNED_BYTE, true, 20); ag(4, 2, gl.UNSIGNED_SHORT, false, 24); ag(5, 4, gl.UNSIGNED_BYTE, false, 28);
  gl.bindVertexArray(null);
  W.gcount = gx.length;
  // instances
  const gap = p => inGate(p.x, p.y, 1.2) || Math.abs(p.x - 235) < 9.4 && p.y < -421.5 && p.y > -521 || marGap(p) || hausGap(p) || ltGap(p), read = k => { const [o, c] = j.props[k] || [0, 0], a = new Int16Array(buf, o, c * 8), r = []; for (let i = 0; i < c; i++) r.push({ x: a[i * 8] / 50, y: a[i * 8 + 1] / 50, z: a[i * 8 + 2] / 40, r: a[i * 8 + 3] / 10000, s: a[i * 8 + 4] / 1000, p: a[i * 8 + 5], c: a[i * 8 + 6] }); return r.filter(p => !gap(p)); };
  for (const k in PROPS) W.inst[k] = gridInst(read(k), PROPS[k][3]);
  const trees = read('tree');
  for (let t = 0; t < 5; t++) W.inst['tree' + t] = gridInst(trees.filter(p => p.p === t), 'x');
  W.inst.tree5 = gridInst(read('shrub'), 'x');
  W.parked = read('car').map(p => ({ x: p.x, y: p.y, z: 0, h: p.r, model: MODELS[p.p], col: p.c, cell: cellOf(p.x, p.y), parked: true }));
  W.parkCell = Array.from({ length: CN * CN }, () => []);
  W.parked.push({ x: 78, y: -424.8, z: 0, h: -1.575, model: 'sport', col: 12, parked: true, cell: Math.floor((HALF - 424.8) / CELL) * CN + Math.floor((78 + HALF) / CELL) }); // the car that waits where the game begins
  W.parked.forEach(p => W.parkCell[p.cell].push(p));
  W.signs = j.signs; buildTuft();
  // collision grid 20 m
  j.colc = j.colc.filter(c => !gap({ x: c[0], y: c[1] })); W.cg = new Map(); W.rects = j.col; W.circ = j.colc;
  const put = (x, y, v) => { const k = x + ',' + y; if (!W.cg.has(k)) W.cg.set(k, { r: [], c: [] }); return W.cg.get(k)[v]; };
  j.col.forEach(r => { for (let x = Math.floor(r[0] / 20); x <= Math.floor(r[2] / 20); x++) for (let y = Math.floor(r[1] / 20); y <= Math.floor(r[3] / 20); y++) put(x, y, 'r').push(r); });
  j.colc.forEach(c => put(Math.floor(c[0] / 20), Math.floor(c[1] / 20), 'c').push(c));
  W.megas = j.mega;
}

// pushes a circle out of walls, trees and posts; returns the hit normal or null
const Hit = { post: 0 }; // 1 when the last thing touched was a post or a tree
function collide(p, rad, z) {
  let hit = null; Hit.post = 0; if (Insel.on && cityOut(p.x, p.y)) hit = landHit(p, rad, z);
  const gx = Math.floor(p.x / 20), gy = Math.floor(p.y / 20);
  for (let i = gx - 1; i <= gx + 1; i++) for (let k = gy - 1; k <= gy + 1; k++) {
    const c = W.cg.get(i + ',' + k);
    if (!c) continue;
    for (const r of c.r) {
      if (z > r[4] || z < r[5] && rad < .6) continue; // r[5]: open below this height for people, not for cars
      const nx = clamp(p.x, r[0], r[2]), ny = clamp(p.y, r[1], r[3]);
      let dx = p.x - nx, dy = p.y - ny, d = Math.hypot(dx, dy);
      if (d >= rad) continue;
      if (d < 1e-5) { // centre inside: leave through the nearest side
        const e = [p.x - r[0], r[2] - p.x, p.y - r[1], r[3] - p.y], m = e.indexOf(Math.min(...e));
        const n = [[-1, 0], [1, 0], [0, -1], [0, 1]][m];
        p.x += n[0] * (e[m] + rad); p.y += n[1] * (e[m] + rad); hit = n; Hit.post = 0;
      } else { dx /= d; dy /= d; p.x += dx * (rad - d); p.y += dy * (rad - d); hit = [dx, dy]; Hit.post = 0; }
    }
    if (z < 3) for (const q of c.c) {
      const dx = p.x - q[0], dy = p.y - q[1], d = Math.hypot(dx, dy), m = rad + q[2];
      if (d < m && d > 1e-5) { p.x += dx / d * (m - d); p.y += dy / d * (m - d); hit = [dx / d, dy / d]; Hit.post = 1; }
    }
  }
  return hit;
}

// kerb height below a point: 0 on the carriageway, 0.15 on pavements, the slope of the beach, then what other parts of the map say
const beachZ = y => .10 - 3.6 * Math.pow(clamp((-459.9 - y) / 74, 0, 1), 1.25);
const inGate = (x, y, m = 0) => Stadt.offen && (Math.abs(x) > 485.9 - m && (Math.abs(y + 420) < 5.8 + m || Math.abs(y - 10) < 5.2 + m) || y > 465.9 - m && Math.abs(x) < 5.8 + m); // the five gates where roads lead out of the city
const Grounds = []; // (x, y) => height or undefined
function groundZ(x, y) {
  if (farOut(x, y)) return isleD(x, y) > 0 ? 0 : S.car && S.car.skim ? SEA + .06 : -3.5;
  for (const f of Grounds) { const z = f(x, y); if (z !== undefined) return z; } if (Insel.on && cityOut(x, y)) return landZ(x, y); if (inGate(x, y)) return 0; if (y < -459.9) return beachZ(y); if (y < -425.9 && Math.abs(x) < 5.9) return 0;
  let road = false;
  for (let i = 0; i < 9 && !road; i++) { const d = Math.abs(x - XR[i]); if (d < HW[XT[i]] && y > YR[0] - 6 && y < YR[8] + 6 && !(XT[i] === 0 && d < 1.8 && medianAt(y))) road = true; }
  for (let i = 0; i < 9 && !road; i++) if (Math.abs(y - YR[i]) < HW[YT[i]] && x > XR[0] - 6 && x < XR[8] + 6) road = true;
  return road ? 0 : .15;
}
function medianAt(y) { for (let j = 0; j < 8; j++) { const a = YR[j] + HW[YT[j]] + RC + 9, b = YR[j + 1] - HW[YT[j + 1]] - RC - 9; if (y > a && y < b) return true; } return false; }

// text and posters drawn once into a texture
const SHOPS = ['Mode Lindqvist', 'Atelier Nordlicht', 'Kontor & Faden', 'Bäckerei Sonnklar', 'Backhaus Ring', 'Brot & Bahn', 'Buchhandlung Äther', 'Antiquariat Lumen', 'Lesesaal 12', 'Café Meridian', 'Kaffeebar Zenit', 'Café Orbita', 'Blumen Ida', 'Gärtnerei Luft', 'Blütenwerk', 'Galerie Halo', 'Kunsthaus Stiege', 'Galerie Neun', 'Hotel Ringblick', 'Pension Kanal', 'Hotel Astoria Nova', 'Orbit Technik', 'Lichtwerk Labor', 'Signal & Söhne'];
function buildSigns(size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); x.scale(size / 2048, size / 2048); x.fillStyle = '#0c0d0e'; x.fillRect(0, 0, 2048, 2048);
  const bg = ['#5b1f1c', '#16302a', '#1b2740', '#5a4326', '#22282b', '#46302a', '#1f3b45', '#3a3f2c'];
  const serif = 'Georgia, "Times New Roman", serif', sans = '"Helvetica Neue", Helvetica, Arial, sans-serif';
  SHOPS.forEach((s, i) => {
    const px = (i % 2) * 1024, py = Math.floor(i / 2) * 80; x.fillStyle = bg[i % 8]; x.fillRect(px, py, 1024, 80);
    x.fillStyle = i % 3 === 1 ? '#f0e8d6' : '#e2c48a'; x.font = (i % 3 === 0 ? '600 56px ' + serif : i % 3 === 1 ? '500 50px ' + sans : 'italic 600 56px ' + serif); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, px + 512, py + 43, 960);
  });
  // hanging signs 170 px, 12 per row
  SHOPS.forEach((s, i) => {
    const px = (i % 12) * 170.6, py = 970 + Math.floor(i / 12) * 170.6; x.fillStyle = bg[(i + 3) % 8]; x.fillRect(px, py, 171, 171); x.strokeStyle = '#e2c48a'; x.lineWidth = 5; x.strokeRect(px + 10, py + 10, 150, 150);
    x.fillStyle = '#f0dfba'; const w = s.split(' '); x.font = '600 30px ' + serif; x.fillText(w[0], px + 85, py + 62, 134); x.font = '600 26px ' + serif; x.fillText(w.slice(1).join(' ') || '12034', px + 85, py + 108, 134);
  });
  // six posters 341 x 597
  const P = [['#0f2747', '#f3b44a', 'RINGFEST', '12034', 'Nacht der Lichter am Kanal'], ['#b9402a', '#fbe7c6', 'Oper im', 'Orbit', 'Spielzeit im Oberen Haus'], ['#e8dfcc', '#1d3a36', 'Luna', 'Marathon', '42 Kilometer, ein Sechstel Gewicht'], ['#173c36', '#e9e2cf', 'Botanik', 'über Wolken', 'Gärten der Türme, täglich offen'], ['#d9a441', '#23180d', 'Nachtzug', 'zum Mars', 'Schlafwagen ab Ringbahnhof'], ['#22252b', '#d7dde4', 'Halo', 'Biennale', 'Kunst auf 860 Metern']];
  P.forEach((p, i) => {
    const px = i * 341.3, py = 1322, w = 341, h = 597; x.save(); x.beginPath(); x.rect(px, py, w, h); x.clip(); x.fillStyle = p[0]; x.fillRect(px, py, w, h); x.fillStyle = p[1]; x.strokeStyle = p[1];
    if (i === 0) for (let k = 0; k < 7; k++) { x.lineWidth = 4; x.beginPath(); x.ellipse(px + w / 2, py + 330, 40 + k * 26, 14 + k * 11, -.35, 0, 7); x.stroke(); }
    if (i === 1) { x.beginPath(); x.arc(px + w / 2, py + 350, 105, Math.PI, 0); x.fill(); for (let k = 0; k < 9; k++) x.fillRect(px + 62 + k * 25, py + 362, 12, 100); }
    if (i === 2) { x.beginPath(); x.arc(px + 215, py + 330, 92, 0, 7); x.fill(); x.fillStyle = p[0]; [[190, 300, 16], [238, 352, 24], [205, 372, 10]].forEach(q => { x.beginPath(); x.arc(px + q[0], py + q[1], q[2], 0, 7); x.fill(); }); }
    if (i === 3) for (let k = 0; k < 9; k++) { x.beginPath(); x.ellipse(px + w / 2 + Math.cos(k * .7) * 56, py + 350 + Math.sin(k * .7) * 56, 52, 20, k * .7, 0, 7); x.globalAlpha = .55; x.fill(); x.globalAlpha = 1; }
    if (i === 4) { x.beginPath(); x.arc(px + 236, py + 288, 60, 0, 7); x.fill(); for (let k = 0; k < 5; k++) x.fillRect(px + 30, py + 380 + k * 18, 280 - k * 40, 7); }
    if (i === 5) for (let k = 0; k < 6; k++) x.fillRect(px + 48 + k * 42, py + 260 + (k % 3) * 34, 24, 200 - (k % 3) * 34);
    x.fillStyle = p[1]; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = '700 62px ' + (i % 2 ? serif : sans); x.fillText(p[2], px + 28, py + 92, 290); x.fillText(p[3], px + 28, py + 156, 290); x.font = '500 22px ' + sans; x.fillText(p[4], px + 28, py + 556, 290); x.restore();
  });
  // round traffic signs 128 px
  [['#1d4fa0', 'P'], ['#c22020', '30'], ['#1d4fa0', '↑'], ['#1d4fa0', '↱']].forEach((s, i) => {
    const px = i * 128, py = 1920; x.fillStyle = s[1] === '30' ? '#f2f2ee' : s[0]; x.fillRect(px, py, 128, 128); if (s[1] === '30') { x.strokeStyle = s[0]; x.lineWidth = 17; x.beginPath(); x.arc(px + 64, py + 64, 54, 0, 7); x.stroke(); x.fillStyle = '#111'; } else x.fillStyle = '#fff';
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + (s[1] === '30' ? 62 : 84) + 'px ' + sans; x.fillText(s[1], px + 64, py + 68);
  });
  return tex2D(c, { mip: true, aniso: 4 });
}

// shop name boards as a small mesh (x y z, u v, normal)
function buildSignMesh() {
  const gl = G.gl, n = W.signs.length, f = new Float32Array(n * 4 * 8), ix = new Uint32Array(n * 6);
  W.signs.forEach((s, i) => {
    const [cx, cy, cz, rx, ry, w, id] = s, nx = ry, ny = -rx, h = Math.min(.42, w * .125), ww = h / .125 * 1.6 > w ? w : w;
    const u0 = (id % 2) * .5, v0 = Math.floor(id / 2) * 80 / 2048, k = Math.min(1, ww / (h * 12.8)), uc = u0 + .25;
    for (let q = 0; q < 4; q++) { const a = q === 1 || q === 2 ? 1 : -1, b = q >= 2 ? 1 : -1, o = (i * 4 + q) * 8; f[o] = cx + rx * a * ww / 2; f[o + 1] = cy + ry * a * ww / 2; f[o + 2] = cz + b * h / 2; f[o + 3] = uc + a * .25 * k; f[o + 4] = v0 + (b > 0 ? 1.5 : 78.5) / 2048; f[o + 5] = nx; f[o + 6] = ny; f[o + 7] = 0; }
    ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  });
  if (W.sbuf) { W.sbuf.forEach(x => gl.deleteBuffer(x)); gl.deleteVertexArray(W.svao); } W.svao = gl.createVertexArray(); gl.bindVertexArray(W.svao);
  const b = gl.createBuffer(), e = gl.createBuffer(); W.sbuf = [b, e]; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 32, 20);
  gl.bindVertexArray(null); W.scount = ix.length;
}
