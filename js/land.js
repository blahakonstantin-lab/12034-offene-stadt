// The island around the city: heights, roads, what is where. Everything is made from one height map (4 m), two pictures and a list of roads.
'use strict';
const LX0 = -5120, LY0 = -2048, LN = 2048, LS = 8192, LAKE = 34, CITYR = [-509.6, -533.8, 509.6, 489.6]; // the city itself keeps its own ground
const Insel = { state: 0, on: false, H: null, D: null, roads: [], river: null, patch: new Float32Array(4 * 700), np: 0, base: 0, vis: -1, dens: null };
const inBox = (x, y) => x > LX0 + 8 && x < LX0 + LS - 12 && y > LY0 + 8 && y < LY0 + LS - 12;
const cityDist = (x, y) => Math.max(Math.abs(x) - 508, y - 490, -534 - y); // metres to the edge of the city, below zero inside
const cityOut = (x, y) => x < CITYR[0] || x > CITYR[2] || y > CITYR[3] || y < CITYR[1];
// height of the land in metres; below the sea level it is the sea bed
function terH(x, y) {
  const H = Insel.H; if (!H) return -40; let u = (x - LX0) * .25, v = (y - LY0) * .25; u = u < 0 ? 0 : u > LN - 1.01 ? LN - 1.01 : u; v = v < 0 ? 0 : v > LN - 1.01 ? LN - 1.01 : v; const i = Math.floor(u), j = Math.floor(v), o = j * LN + i; u -= i; v -= j;
  return ((H[o] * (1 - u) + H[o + 1] * u) * (1 - v) + (H[o + LN] * (1 - u) + H[o + LN + 1] * u) * v) * .05 - 60;
}
const terN = (x, y, e = 2) => { const a = (terH(x + e, y) - terH(x - e, y)) / (2 * e), b = (terH(x, y + e) - terH(x, y - e)) / (2 * e), l = 1 / Math.hypot(a, b, 1); return [-a * l, -b * l, l]; };
// lake and river: height of the water at a point, or undefined
function seeZ(x, y) {
  if (!Insel.on) return undefined; if (x > -2860 && x < -1312 && y > 1050 && y < 2598) return Insel.lakeCells && Insel.lakeCells.has(Math.floor((y - 1050) / 43) * 99 + Math.floor((x + 2860) / 43)) && terH(x, y) < LAKE ? LAKE : undefined;
  const r = Insel.river; if (!r) return undefined; if (!r.g) { r.g = new Map(); r.p.forEach((q, i) => { if (!i) return; const a = r.p[i - 1]; for (let u = Math.floor((Math.min(a[0], q[0]) - 16) / 32); u <= Math.floor((Math.max(a[0], q[0]) + 16) / 32); u++) for (let v = Math.floor((Math.min(a[1], q[1]) - 16) / 32); v <= Math.floor((Math.max(a[1], q[1]) + 16) / 32); v++) { const k = u * 4096 + v; if (!r.g.has(k)) r.g.set(k, []); r.g.get(k).push(i); } }); }
  const l = r.g.get(Math.floor(x / 32) * 4096 + Math.floor(y / 32)); if (!l) return undefined; let b = 1e9, z; for (const i of l) { const p = r.p[i - 1], q = r.p[i], dx = q[0] - p[0], dy = q[1] - p[1], t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy), 0, 1), d = Math.hypot(x - p[0] - dx * t, y - p[1] - dy * t); if (d < lerp(r.w0, r.w1, i / r.p.length) * .5 + 1.4 && d < b) { b = d; z = lerp(p[2], q[2], t); } } return z !== undefined && terH(x, y) < z ? z : undefined;
}
// fields: the same formula as in build/karte.cpp; undefined outside of them. kind says what grows there, e how far it is to the edge
const h12_ = (x, y) => { let a = x * .1031, b = y * .1031; a -= Math.floor(a); b -= Math.floor(b); let c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; const q = (a + b) * c; return q - Math.floor(q); }, vg_ = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h12_(i, j), h12_(i + 1, j), u), lerp(h12_(i, j + 1), h12_(i + 1, j + 1), u), v); };
const FELD = { id: 0, kind: 0, e: 0, u: 0, v: 0 };
function feldAt(x, y) {
  const F = Insel.fm; if (!F) return null; const a0 = (x - LX0) / 8 | 0, b0 = (y - LY0) / 8 | 0; if (a0 < 0 || b0 < 0 || a0 > 1023 || b0 > 1023 || !(F[b0 * 128 + (a0 >> 3)] >> (a0 & 7) & 1)) return null;
  const wx = x + 90 * (vg_(x * .0021, y * .0021) - .5), wy = y + 90 * (vg_(x * .0021 + 7, y * .0021 + 3) - .5), a = (wx * .913089 + wy * .407760) / 58, i = Math.floor(a), b = (-wx * .407760 + wy * .913089) / 176 + .37 * i, j = Math.floor(b); FELD.id = h12_(i, j); FELD.kind = h12_(i + 31, j + 17); FELD.u = (a - i) * 58; FELD.v = (b - j) * 176; FELD.e = Math.min(FELD.u, 58 - FELD.u, FELD.v, 176 - FELD.v); return FELD;
}
const colAt = (x, y, k) => { const C = Insel.col, o = ((clamp(y - LY0, 0, LS - 1) / 16 | 0) * 512 + (clamp(x - LX0, 0, LS - 1) / 16 | 0)) * 3, q = (k || 1) / 65025; return [C[o] * C[o] * q, C[o + 1] * C[o + 1] * q, C[o + 2] * C[o + 2] * q]; }; // colour of the ground
const isDry = (x, y) => { if (!Insel.on || !inBox(x, y) || !cityOut(x, y)) return false; if (roadAt(x, y, 0)) return true; const z = terH(x, y); if (z < SEA - .75) return false; const w = seeZ(x, y); return w === undefined || z > w - .75; }; // where one can stand
function landNear(x, y) { // nearest dry and rather flat spot, for people who fell into the water
  for (let r = 3; r < 700; r += r < 60 ? 3 : 12) for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283 + r, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (isDry(X, Y) && terH(X, Y) > (seeZ(X, Y) || SEA) + .25 && terN(X, Y)[2] > .80) { const p = { x: X, y: Y }; if (!collide(p, .5, landZ(X, Y) + .5)) return p; } } return null;
}

// ---------------------------------------------------------------- roads: lines with a height, a tilt and a width; a grid finds the nearest piece at once
const RG = { n: 512, head: null, next: null, seg: null, k: 0, P: null };
const roadHit = { z: 0, d: 0, hw: 0, r: null, i: 0, tx: 0, ty: 0, br: 0, t: 0 };
function roadAt(x, y, more) { // nearest road that has its surface (plus more metres) here
  if (!RG.head) return null; const a = Math.floor((x - LX0) / 16), b = Math.floor((y - LY0) / 16); if (a < 0 || b < 0 || a >= RG.n || b >= RG.n) return null; let best = 1e9, o = null; const P = RG.P;
  for (let e = RG.head[b * RG.n + a]; e >= 0; e = RG.next[e]) {
    const s = RG.seg[e], q = s * 8, x0 = P[q], y0 = P[q + 1], dx = P[q + 8] - x0, dy = P[q + 9] - y0, l2 = dx * dx + dy * dy; let t = ((x - x0) * dx + (y - y0) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - x0 - dx * t, ey = y - y0 - dy * t, l = Math.sqrt(l2), d = (ey * dx - ex * dy) / l, ab = Math.hypot(ex, ey), hw = P[q + 4] + (P[q + 12] - P[q + 4]) * t; if (ab > hw + more || ab - hw > best) continue; if (ab > Math.abs(d) + .4) continue; best = ab - hw; o = roadHit; o.z = P[q + 2] + (P[q + 10] - P[q + 2]) * t; o.d = d; o.hw = hw; o.i = s; o.t = t; o.tx = dx / l; o.ty = dy / l; o.b = P[q + 3] + (P[q + 11] - P[q + 3]) * t; o.br = P[q + 5]; o.r = Insel.roads[P[q + 6]];
  } return o;
}
const roadTop = o => { const a = Math.abs(o.d), e = Math.min(a, o.hw + 1) * Math.sign(o.d); return o.z - o.b * e - .07 * Math.max(0, a - o.hw); };
function landZ(x, y) { const o = roadAt(x, y, 1.9), g = terH(x, y); if (!o) return g; const z = roadTop(o), a = Math.abs(o.d) - o.hw; return o.br ? z : a < 1 ? z : lerp(z, g, sstep(1, 1.9, a)); }

function roadsBuild(J) {
  const all = []; Insel.roads = [];
  for (const r of J.netz) {
    const n = r.c, X = new Float64Array(n), Y = new Float64Array(n), Z = new Float64Array(n); [X, Y, Z].forEach((A, k) => { let d = 0, v = 0; for (let i = 0; i < n; i++) { d += r.d[k * n + i]; v += d; A[i] = v / 100; } });
    const p = []; for (let i = 0; i < n; i++) p.push([X[i], Y[i], Z[i], r.b[i] / 1000, r.w / 2, r.br[i]]);
    if (r.river) { Insel.river = { p, w0: r.w1, w1: r.w }; continue; }
    // finer in bends
    const q = [p[0]]; for (let i = 0; i < n - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n - 1, i + 2)], w = Math.abs(angDiff(Math.atan2(c[1] - b[1], c[0] - b[0]), Math.atan2(b[1] - a[1], b[0] - a[0] || 1e-9))) + Math.abs(angDiff(Math.atan2(d[1] - c[1], d[0] - c[0]), Math.atan2(c[1] - b[1], c[0] - b[0]))), m = i && i < n - 2 ? w > .30 ? 4 : w > .10 ? 2 : 1 : 1; for (let k = 1; k <= m; k++) { if (k === m) { q.push(c); break; } const t = k / m, t2 = t * t, t3 = t2 * t; q.push([0, 1, 2, 3, 4].map(e => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t2 + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t3)).concat(b[5] && c[5] ? 1 : 0)); } }
    Insel.roads.push({ n: r.n, hw: r.w / 2, p: q, id: Insel.roads.length });
  }
  // ends that lie on another road stop at its edge and open like a mouth
  for (const r of Insel.roads) for (const end of [0, 1]) {
    const e = end ? r.p[r.p.length - 1] : r.p[0]; let m = null; for (const o of Insel.roads) if (o !== r) for (let i = 0; i + 1 < o.p.length; i++) { const a = o.p[i], b = o.p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((e[0] - a[0]) * dx + (e[1] - a[1]) * dy) / (dx * dx + dy * dy), 0, 1), d = Math.hypot(a[0] + dx * t - e[0], a[1] + dy * t - e[1]); if (d < 9 && (!m || d < m.d)) m = { d, o, i }; } if (!m || m.o.id > r.id && m.d > 4) continue;
    const near = (x, y) => { let b = 1e9, z = 0; for (let i = Math.max(0, m.i - 24); i < Math.min(m.o.p.length - 1, m.i + 24); i++) { const a = m.o.p[i], c = m.o.p[i + 1], dx = c[0] - a[0], dy = c[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1), d = Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y); if (d < b) { b = d; const s = ((y - a[1]) * dx - (x - a[0]) * dy) / Math.hypot(dx, dy); z = lerp(a[2], c[2], t) - lerp(a[3], c[3], t) * clamp(s, -m.o.hw - 1, m.o.hw + 1); } } return [b, z]; };
    const P = end ? r.p.slice().reverse() : r.p; let k = 0; while (k < P.length - 4 && near(P[k + 1][0], P[k + 1][1])[0] < m.o.hw - .3) k++; // cut exactly at the edge line
    { let a = P[k], b = P[k + 1], lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const t = (lo + hi) / 2; if (near(lerp(a[0], b[0], t), lerp(a[1], b[1], t))[0] < m.o.hw - .3) lo = t; else hi = t; } P.splice(0, k + 1, a.map((v, i) => i === 5 ? 0 : lerp(v, b[i], hi))); }
    let s = 0; const z0 = near(P[0][0], P[0][1])[1] + .012, dz = z0 - P[0][2]; const Q = []; for (let i = 0; i < P.length; i++) { if (i) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); const c = P[i].slice(), k2 = Math.exp(-s / 3.4); c[2] += dz * Math.max(0, 1 - s / 26); c[3] *= sstep(4, 26, s); c[4] += 6.5 * k2 * (s < 24 ? 1 : 0); Q.push(c); if (s < 14 && i + 1 < P.length) { const n = 4, d = P[i + 1]; for (let j = 1; j < n; j++) { const t = j / n, l = Math.hypot(d[0] - P[i][0], d[1] - P[i][1]), q = P[i].map((v, e) => lerp(v, d[e], t)), s2 = s + l * t; q[5] = 0; q[2] += dz * Math.max(0, 1 - s2 / 26); q[3] *= sstep(4, 26, s2); q[4] += 6.5 * Math.exp(-s2 / 3.4); Q.push(q); } } }
    r.p = end ? Q.reverse() : Q; r['mouth' + end] = true; (m.o.side = m.o.side || []).push([P[0][0], P[0][1]]);
  }
  // one long list for the search
  let N = 0; for (const r of Insel.roads) N += r.p.length; const P = RG.P = new Float64Array(N * 8); RG.head = new Int32Array(RG.n * RG.n).fill(-1); const nx = [], sg = []; let o = 0;
  for (const r of Insel.roads) { r.o = o; let s = 0; r.p.forEach((q, i) => { if (i) s += Math.hypot(q[0] - r.p[i - 1][0], q[1] - r.p[i - 1][1]); P.set([q[0], q[1], q[2], q[3], q[4], q[5], r.id, s], o++ * 8); }); r.len = s;
    for (let i = r.o; i < o - 1; i++) { const R1 = 14, a = i * 8, x0 = Math.min(P[a], P[a + 8]) - R1, x1 = Math.max(P[a], P[a + 8]) + R1, y0 = Math.min(P[a + 1], P[a + 9]) - R1, y1 = Math.max(P[a + 1], P[a + 9]) + R1; for (let b = Math.max(0, Math.floor((y0 - LY0) / 16)); b <= Math.min(RG.n - 1, Math.floor((y1 - LY0) / 16)); b++) for (let c = Math.max(0, Math.floor((x0 - LX0) / 16)); c <= Math.min(RG.n - 1, Math.floor((x1 - LX0) / 16)); c++) { const k = b * RG.n + c; nx.push(RG.head[k]); sg.push(i); RG.head[k] = nx.length - 1; } } }
  RG.next = Int32Array.from(nx); RG.seg = Int32Array.from(sg);
}

// ---------------------------------------------------------------- loading
async function landLoad() {
  if (Insel.state) return; Insel.state = 1;
  try {
    const [J, b] = await loadPack('a/land.json'), U = new Uint8Array(b), n = LN, H = new Uint16Array(n * n), hi = n * n, air = breath(14);
    for (let y = 0; y < n; y++) { let left = 0, diag = 0; for (let x = 0; x < n; x++) { const o = y * n + x, z = U[o] | U[o + hi] << 8, up = y ? H[o - n] : 0; left = (z >> 1 ^ -(z & 1)) + (y ? x ? left + up - diag : up : left); H[o] = left; diag = up; } if ((y & 63) === 63) await air(); }
    Insel.H = H; Insel.platz = J.platz || []; if (J.feld) { const t = atob(J.feld), F = Insel.fm = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) F[i] = t.charCodeAt(i); } roadsBuild(J); bauGrund(J.bau); Insel.dorf = J.dorf || null; await rest(); if (R.lost) return;
    const small = R.q.small, base = small ? 'a/s/' : 'a/', gl = G.gl; let im = await loadImage(base + 'landf.webp'); Insel.tF = tex2D(im, { mip: true, aniso: 4 }); { const c = document.createElement('canvas'), k = 512; c.width = c.height = k; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, k, k); const d = x.getImageData(0, 0, k, k).data, C1 = Insel.col = new Uint8Array(k * k * 3); for (let i = 0; i < k * k; i++) { C1[i * 3] = d[i * 4]; C1[i * 3 + 1] = d[i * 4 + 1]; C1[i * 3 + 2] = d[i * 4 + 2]; } } freeImage(im); await rest();
    im = await loadImage(base + 'lands.webp'); Insel.tS = tex2D(im, { mip: true }); { const c = document.createElement('canvas'), k = 512; c.width = c.height = k; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, k, k); const d = x.getImageData(0, 0, k, k).data, W1 = Insel.dens = new Uint8Array(k * k * 2); for (let i = 0; i < k * k; i++) { W1[i * 2] = d[i * 4 + 1]; W1[i * 2 + 1] = d[i * 4]; } }  freeImage(im); await rest();
    { const p = []; for (const q of ['ta', 'tb', 'tc']) p.push(await loadImage(base + q + '.webp')); [Insel.tA, Insel.tB] = packArray(p, 5, 3, small ? 256 : 512); p.forEach(freeImage); await rest(); if (R.lost) return; }
    // heights on the graphics chip
    const t = Insel.tH = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R16UI, n, n); texParams(gl.TEXTURE_2D, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE); for (let y = 0; y < n; y += 256) { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, n, 256, gl.RED_INTEGER, gl.UNSIGNED_SHORT, H, y * n); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); await rest(); if (R.lost) return; } // pictures are drawn in between: bind it again every time
    // lowest and highest point of every square of 64 m, then of 128 m and so on
    { let k = 128, M = new Float32Array(k * k * 2); for (let y = 0; y < k; y++) { for (let x = 0; x < k; x++) { let a = 65535, c = 0; for (let j = y * 16; j <= Math.min(n - 1, y * 16 + 16); j++) for (let i = x * 16, e = Math.min(n - 1, i + 16); i <= e; i++) { const v = H[j * n + i]; if (v < a) a = v; if (v > c) c = v; } M[(y * k + x) * 2] = a * .05 - 60; M[(y * k + x) * 2 + 1] = c * .05 - 60; } if ((y & 15) === 15) await air(); } Insel.M = [M]; while (k > 1) { const p = M, h = k; k >>= 1; M = new Float32Array(k * k * 2); for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) { let a = 1e9, c = -1e9; for (let q = 0; q < 4; q++) { const o = ((y * 2 + (q >> 1)) * h + x * 2 + (q & 1)) * 2; a = Math.min(a, p[o]); c = Math.max(c, p[o + 1]); } M[(y * k + x) * 2] = a; M[(y * k + x) * 2 + 1] = c; } Insel.M.push(M); } }
    { const k = 1024, d = new Uint8Array(k * k); for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) { const o = y * 2 * n + x * 2, z = (H[o] + H[o + 1] + H[o + n] + H[o + n + 1]) * .0125 - 60, X = LX0 + x * 8, Y = LY0 + y * 8, l = X > -2840 && X < -1370 && Y > 1070 && Y < 2070 ? LAKE : SEA; d[y * k + x] = clamp((l + 4 - z) / 16, 0, 1) * 255; } const q = Insel.tD = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, q); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, k, k, 0, gl.RED, gl.UNSIGNED_BYTE, d); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); texParams(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); }
    await landLight(); if (R.lost) return; await landGL(); if (R.lost) return; await landMap(); Insel.on = true; Insel.state = 2; R.shKey = ''; R.cubeInit = false; if (Hub.on && Hub.tab === 'map') bigDraw();
  } catch (e) { console.warn('Insel', e); Insel.state = 3; }
}
// normal of the ground, how far the shadow of the mountains reaches up here, how much sky one sees
async function landLight() {
  const gl = G.gl, H = Insel.H, n = LN, k = R.q.small ? 1024 : 2048, f = n / k, s = R.sun || [0, 0, 1], out = new Uint8Array(k * k * 4), air = breath(14), h = new Float32Array(k * k); for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) h[y * k + x] = (f === 1 ? H[y * n + x] : (H[y * f * n + x * f] + H[y * f * n + x * f + 1] + H[(y * f + 1) * n + x * f] + H[(y * f + 1) * n + x * f + 1]) / 4) * .05 - 60; await air();
  const dx = LS / k, day = s[2] > .02 && R.li.sunE[0] > 0;
  // wide surroundings, coarse is enough
  const m = 512, fm = k / m, c = new Float32Array(m * m); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { let a = 0; for (let j = 0; j < fm; j++) for (let i = 0; i < fm; i++) a += h[(y * fm + j) * k + x * fm + i]; c[y * m + x] = Math.max(SEA, a / (fm * fm)); }
  const box = (a, r) => { const t = new Float32Array(m * m); for (let y = 0; y < m; y++) { let q = 0; for (let x = -r; x <= r; x++) q += a[y * m + clamp(x, 0, m - 1)]; for (let x = 0; x < m; x++) { t[y * m + x] = q / (2 * r + 1); q += a[y * m + Math.min(m - 1, x + r + 1)] - a[y * m + Math.max(0, x - r)]; } } const o = new Float32Array(m * m); for (let x = 0; x < m; x++) { let q = 0; for (let y = -r; y <= r; y++) q += t[clamp(y, 0, m - 1) * m + x]; for (let y = 0; y < m; y++) { o[y * m + x] = q / (2 * r + 1); q += t[Math.min(m - 1, y + r + 1) * m + x] - t[Math.max(0, y - r) * m + x]; } } return o; }; const b1 = box(c, 2), b2 = box(c, 9); await air();
  // shadow line: swept from the sun outwards, row by row
  const T = new Float32Array(k * k).fill(-1e3); if (day) { const ay = Math.abs(s[1]) >= Math.abs(s[0]), u = ay ? s[0] / Math.abs(s[1]) : s[1] / Math.abs(s[0]), up = (ay ? s[1] : s[0]) > 0, dr = Math.hypot(1, u) * dx * s[2] / Math.hypot(s[0], s[1]); for (let r = 1; r < k; r++) { const y = up ? k - 1 - r : r, y1 = up ? y + 1 : y - 1; for (let x = 0; x < k; x++) { const q = clamp(x + u, 0, k - 1.01), i = Math.floor(q), w = q - i, o = ay ? y1 * k + i : i * k + y1, e = o + (ay ? 1 : k), a = Math.max(h[o], T[o]), b = Math.max(h[e], T[e]); T[ay ? y * k + x : x * k + y] = a * (1 - w) + b * w - dr; } if ((r & 63) === 0) await air(); } }
  for (let y = 0; y < k; y++) { const ya = Math.max(0, y - 1), yb = Math.min(k - 1, y + 1); for (let x = 0; x < k; x++) { const xa = Math.max(0, x - 1), xb = Math.min(k - 1, x + 1), o = y * k + x, gx = (h[y * k + xb] - h[y * k + xa]) / ((xb - xa) * dx), gy = (h[yb * k + x] - h[ya * k + x]) / ((yb - ya) * dx), l = 1 / Math.sqrt(1 + gx * gx + gy * gy), q = o * 4, e = (y / fm | 0) * m + (x / fm | 0); out[q] = 127.5 - gx * l * 127.5 + .5; out[q + 1] = 127.5 - gy * l * 127.5 + .5; out[q + 2] = clamp(127.5 + (T[o] - h[o]) * 4, 0, 255); const a = clamp(1 - Math.max(0, b1[e] - h[o] - 1) * .013 - Math.max(0, b2[e] - h[o]) * .0032 - (1 - l) * .30, .30, 1); out[q + 3] = a * 255; } if ((y & 63) === 63) await air(); }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, k, k, 0, gl.RGBA, gl.UNSIGNED_BYTE, out); gl.generateMipmap(gl.TEXTURE_2D); texParams(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE, R.q.hq ? 4 : 0); if (Insel.tN) gl.deleteTexture(Insel.tN); Insel.tN = t; Insel.vis = R.preset;
}
Lands.push(isDry);
// the sun's shadow window follows the ground
const shadeZ = (x, y) => Insel.on && cityOut(x, y) ? Math.max(SEA, terH(x, y)) : 0;

// ---------------------------------------------------------------- the island on the plan: relief in the colours of the plan, roads as lines
async function landMap() { // relief picture for the plan, a few rows at a time
  const k = R.q.small ? 768 : 1024, c = document.createElement('canvas'); c.width = c.height = k; const g = c.getContext('2d'), I = g.createImageData(k, k), d = I.data, f = LS / k, air = breath(9), a = [0, 0, 0], mx = (r, h, b, t) => { a[0] += (r - a[0]) * t; a[1] += (h - a[1]) * t; a[2] += (b - a[2]) * t; };
  for (let y = 0; y < k; y++) { for (let q = 0; q < k; q++) { const X = LX0 + (q + .5) * f, Y = LY0 + LS - (y + .5) * f, z = terH(X, Y), o = (y * k + q) * 4; if (z < SEA) { const t = clamp((SEA - z) / 9, 0, 1); d[o] = lerp(58, 29, t); d[o + 1] = lerp(160, 111, t); d[o + 2] = lerp(172, 140, t); d[o + 3] = 255; continue; } const w = ((((Y - LY0) / LS * 512) | 0) * 512 + ((X - LX0) / LS * 512 | 0)) * 2, n = terN(X, Y, 6), sh = clamp(.62 + (-n[0] * .62 + n[1] * .55 + (n[2] - .8) * .5) * .95, .30, 1.35); a[0] = 70; a[1] = 122; a[2] = 96; mx(40, 88, 76, Insel.dens[w] / 255); mx(140, 124, 166, Insel.dens[w + 1] / 255); mx(240, 236, 250, sstep(600, 740, z)); mx(222, 188, 146, sstep(1.2, -.5, z)); if (X > -2840 && X < -1370 && Y > 1070 && Y < 2070 && z < LAKE && !(X > -1480 && Y > 1815)) mx(38, 128, 156, 1); d[o] = a[0] * sh; d[o + 1] = a[1] * sh; d[o + 2] = a[2] * sh; d[o + 3] = 255; } if ((y & 7) === 7) await air(); }
  g.putImageData(I, 0, 0); Insel.lines = Insel.roads.map(r => { const p = new Path2D(); r.p.forEach((q, i) => { if (i && i < r.p.length - 1 && i % 3) return; i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]); }); return p; }); Insel.map = c;
}
function landPlanDraw(x, C) {
  if (!Insel.on || !Insel.map) return;
  x.save(); x.imageSmoothingEnabled = true; const T = x.getTransform ? x.getTransform() : null, M = Insel.map, k = M.width, f = LS / k; let a = 0, b = 0, c = k, d = k; // only the part that can be seen: Safari sometimes leaves out a picture that is stretched very far
  if (T && T.inverse) { const I = T.inverse(), P = [[0, 0], [x.canvas.width, 0], [0, x.canvas.height], [x.canvas.width, x.canvas.height]].map(q => [I.a * q[0] + I.c * q[1] + I.e, I.b * q[0] + I.d * q[1] + I.f]), X = P.map(q => (q[0] - LX0) / f), Y = P.map(q => (LY0 + LS - q[1]) / f); a = clamp(Math.floor(Math.min(...X)) - 2, 0, k); c = clamp(Math.ceil(Math.max(...X)) + 2, 0, k); b = clamp(Math.floor(Math.min(...Y)) - 2, 0, k); d = clamp(Math.ceil(Math.max(...Y)) + 2, 0, k); }
  if (c > a && d > b) { x.translate(LX0, LY0 + LS); x.scale(1, -1); x.drawImage(M, a, b, c - a, d - b, a * f, b * f, (c - a) * f, (d - b) * f); } x.restore(); const s = x.getTransform ? Math.hypot(x.getTransform().a, x.getTransform().b) : 1; x.lineJoin = x.lineCap = 'round'; 
  if (Insel.river) { x.strokeStyle = C.water; x.lineWidth = Math.max(16, 2 / s); x.beginPath(); Insel.river.p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke(); } Insel.lines.forEach((p, i) => { const r = Insel.roads[i]; x.strokeStyle = r.hw > 4.2 ? C.street : C.lane; x.lineWidth = Math.max(r.hw * 2, (r.hw > 4.2 ? 2.6 : 2) / s); x.stroke(p); }); bauPlan(x, s);
}

// ---------------------------------------------------------------- trunks, guard rails, bridge walls
function railGrid() { const M = Insel.rg = new Map(); for (const r of Insel.rails) { const k = Math.floor((r[0] + r[2]) / 32) + ',' + Math.floor((r[1] + r[3]) / 32); if (!M.has(k)) M.set(k, []); M.get(k).push(r); } }
function landHit(p, rad, z) {
  let hit = null; const push = (nx, ny, d, post) => { p.x += nx * d; p.y += ny * d; hit = [nx, ny]; Hit.post = post; };
  bauHit(p, rad, z, push); treesNear(p.x, p.y, rad + .6, (F, o, c) => { const U = c.U || (c.U = new Uint8Array(c.F.buffer, c.F.byteOffset)), r = STAMM[U[o * 4 + 16]] * F[o + 3]; if (!r || z > F[o + 2] + 9 * F[o + 3] || z < F[o + 2] - 3) return; const dx = p.x - F[o], dy = p.y - F[o + 1], d = Math.hypot(dx, dy), m = rad + r; if (d < m && d > 1e-5) push(dx / d, dy / d, m - d, 1); });
  if (!Insel.rg && Insel.rails) railGrid(); if (Insel.rg) { const a = Math.floor(p.x / 16), b = Math.floor(p.y / 16); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const r of Insel.rg.get(i + ',' + j) || []) { if (z > r[4] + .74 || z < r[4] - 2.5) continue; const dx = r[2] - r[0], dy = r[3] - r[1], t = clamp(((p.x - r[0]) * dx + (p.y - r[1]) * dy) / (dx * dx + dy * dy + 1e-6), 0, 1), ex = p.x - r[0] - dx * t, ey = p.y - r[1] - dy * t, d = Math.hypot(ex, ey), m = rad + .06; if (d < m && d > 1e-5) push(ex / d, ey / d, m - d, 0); } }
  if (inBox(p.x, p.y)) { const e = Math.max(1.2, rad), a = (terH(p.x + e, p.y) - terH(p.x - e, p.y)) / (2 * e), b = (terH(p.x, p.y + e) - terH(p.x, p.y - e)) / (2 * e), g = Math.hypot(a, b), max = rad < .6 ? 1.30 : 1.05; if (g > max && z < terH(p.x, p.y) + 2.2 && !roadAt(p.x, p.y, 1.5)) push(-a / g, -b / g, Math.min(.5, (g - max) * .5 + .02), 0); } // too steep: rock face
  const o = roadAt(p.x, p.y, 1.2); if (o && o.br && z < o.z + 1.1 && z > o.z - 2) { const e = Math.abs(o.d) + rad - o.hw; if (e > 0) { const s = Math.sign(o.d); push(o.ty * s, -o.tx * s, e, 0); } } return hit;
}
