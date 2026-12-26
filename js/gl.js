// Small WebGL2 helper layer: programs, textures, asset loading, matrices.
'use strict';
const G = { gl: null, half: true, aniso: null };
// a slip in one frame is noted and skipped, it must never stop the whole game
const Guard = {
  run: 0, n: 0, last: '',
  hit(e, where) { const t = where + ': ' + (e && e.message || e); this.n++; if (t !== this.last) console.warn(t, e && e.stack || ''); this.last = t; },
  quiet(p) { if (p && p.catch) p.catch(() => {}); } // the device may refuse sound for a moment, that is fine
};

function glInit(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.KEEP });
  if (!gl) return null;
  G.gl = gl;
  G.float = !!gl.getExtension('EXT_color_buffer_float');
  G.half = G.float || !!gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  G.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  G.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  G.maxSamples = gl.getParameter(gl.MAX_SAMPLES);
  G.par = gl.getExtension('KHR_parallel_shader_compile');
  // the flat values of a triangle are the same at all three corners here, so any corner may give them. Apple's chips take the first one; without this line every single draw call would first copy and turn its whole index list, which is slow and brings old iPhones down
  const pv = G.pv = gl.getExtension('WEBGL_provoking_vertex'); if (pv) pv.provokingVertexWEBGL(pv.FIRST_VERTEX_CONVENTION_WEBGL);
  const inf = gl.getExtension('WEBGL_debug_renderer_info'); G.name = inf ? String(gl.getParameter(inf.UNMASKED_RENDERER_WEBGL)) : '';
  return gl;
}

function program(name, vs, fs, defs) {
  const gl = G.gl, head = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler2DShadow;precision highp samplerCube;\n' + (defs || []).map(d => '#define ' + d + '\n').join('');
  const make = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, head + src);
    gl.compileShader(s);
    return s;
  };
  const p = gl.createProgram(), a = make(gl.VERTEX_SHADER, vs), b = make(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, a); gl.attachShader(p, b);
  gl.linkProgram(p);
  return { name, p, a, b, u: null, units: {} };
}

// waits for the compiler without blocking the page where the browser can tell
async function readyLater(P) {
  const gl = G.gl; if (G.par) for (let k = 0; k < 1500 && !gl.isContextLost() && !gl.getProgramParameter(P.p, G.par.COMPLETION_STATUS_KHR); k++) await rest(20);
  ready(P); await rest();
}

// finish linking (kept apart so that all programs can compile in parallel)
function ready(P) {
  const gl = G.gl;
  if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) {
    throw new Error('Shader ' + P.name + ': ' + (gl.getShaderInfoLog(P.a) || '') + (gl.getShaderInfoLog(P.b) || '') + (gl.getProgramInfoLog(P.p) || ''));
  }
  P.u = {};
  const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS);
  let unit = 0;
  gl.useProgram(P.p);
  for (let i = 0; i < n; i++) {
    const f = gl.getActiveUniform(P.p, i), key = f.name.replace('[0]', '');
    P.u[key] = gl.getUniformLocation(P.p, f.name);
    if ([gl.SAMPLER_2D, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_CUBE, gl.UNSIGNED_INT_SAMPLER_2D].includes(f.type)) {
      if (key === 'uShZ') { P.units[key] = 15; gl.uniform1i(P.u[key], 15); continue; } // plain depth of the shadow map: always the last place, with a sampler of its own
      P.units[key] = unit;
      gl.uniform1i(P.u[key], unit++);
    }
  }
  return P;
}

function bindTex(P, key, target, tex) {
  const n = P.units[key];
  if (n === undefined) return;
  G.gl.activeTexture(G.gl.TEXTURE0 + n);
  G.gl.bindTexture(target, tex);
}

function texParams(target, min, mag, wrapS, wrapT, aniso) {
  const gl = G.gl;
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, min);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, mag);
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrapS);
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrapT || wrapS);
  if (aniso && G.aniso) gl.texParameterf(target, G.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(aniso, gl.getParameter(G.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
}

function tex2D(src, o = {}) {
  const gl = G.gl, t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
  if (o.mip) gl.generateMipmap(gl.TEXTURE_2D);
  texParams(gl.TEXTURE_2D, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.LINEAR, o.wrap || gl.CLAMP_TO_EDGE, o.wrapT, o.aniso);
  return t;
}

function target(w, h, ifmt, fmt, type, filter) {
  const gl = G.gl, t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, null);
  texParams(gl.TEXTURE_2D, filter || gl.LINEAR, filter || gl.LINEAR, gl.CLAMP_TO_EDGE);
  const f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  return { t, f, w, h };
}

// ---------------------------------------------------------------- loading: one file after the other, in small bites
const Load = { got: 0, onprogress: null };
const rest = (ms = 0) => new Promise(r => setTimeout(r, ms)); // gives the browser a breath between heavy steps

async function fetchOnce(url) {
  const stop = new AbortController(); let timer = setTimeout(() => stop.abort(), 30000);
  try {
    const r = await fetch(url, { signal: stop.signal }); if (!r.ok) throw new Error('Datei fehlt: ' + url + ' (' + r.status + ')');
    if (!r.body || !r.body.getReader) { const b = new Uint8Array(await r.arrayBuffer()); Load.got += b.length; if (Load.onprogress) Load.onprogress(); return b; }
    const rd = r.body.getReader(); let buf = new Uint8Array(1 << 18), n = 0;
    for (;;) {
      const { done, value } = await rd.read(); if (done) break; clearTimeout(timer); timer = setTimeout(() => stop.abort(), 30000);
      if (n + value.length > buf.length) { const b = new Uint8Array(Math.max(buf.length * 2, n + value.length)); b.set(buf.subarray(0, n)); buf = b; }
      buf.set(value, n); n += value.length; Load.got += value.length; if (Load.onprogress) Load.onprogress();
    }
    return buf.subarray(0, n);
  } finally { clearTimeout(timer); }
}
// mobile networks drop out now and then: try again before giving up
async function fetchBytes(url) {
  for (let k = 0; ; k++) { const got = Load.got; try { return await fetchOnce(url); } catch (e) { Load.got = got; if (k === 3) throw new Error('Verbindung abgebrochen bei ' + url + ' (' + e.message + ')'); await rest(700 * (k + 1)); } }
}
async function loadJSON(url) { return JSON.parse(new TextDecoder().decode(await fetchBytes(url))); }

// a pack is {"z": 1, "h": length of the readable part, "n": all bytes, "b64": deflated bytes}. Inside, every column of the vertices is a row of small differences and
// every index is told by its distance to the newest vertex: that way the city takes a tenth of the space. build/zpack.py writes it, restore() gives back the same bytes
const B64 = (() => { const t = new Uint8Array(256), a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; for (let i = 0; i < 64; i++) t[a.charCodeAt(i)] = i; return t; })();
const breath = ms => { let last = performance.now(); return async () => { if (performance.now() - last > ms) { await rest(); last = performance.now(); } }; }; // heavy work in small bites
async function loadPack(url) {
  let b = await fetchBytes(url); const key = [34, 98, 54, 52, 34, 58, 34], air = breath(20); let i = -1; // "b64":"
  do { i = b.indexOf(34, i + 1); } while (i >= 0 && !key.every((c, k) => b[i + k] === c)); if (i < 0) throw new Error('Datei beschädigt: ' + url);
  const top = JSON.parse(new TextDecoder().decode(b.subarray(0, i)).trim().replace(/,$/, '') + '}'), s = i + 7, e = b.indexOf(34, s); let pad = 0; while (b[e - 1 - pad] === 61) pad++;
  const n = (e - s) >> 2, zip = new Uint8Array(n * 3), T = B64;
  for (let q = 0, p = s, o = 0; q < n; q++, p += 4, o += 3) { const v = T[b[p]] << 18 | T[b[p + 1]] << 12 | T[b[p + 2]] << 6 | T[b[p + 3]]; zip[o] = v >> 16; zip[o + 1] = v >> 8 & 255; zip[o + 2] = v & 255; if ((q & 65535) === 65535) await air(); }
  b = null; const raw = await inflate(zip.subarray(0, n * 3 - pad), top.n), head = JSON.parse(new TextDecoder().decode(raw.subarray(0, top.h))), z = head._z; delete head._z; await air(); return [head, await restore(raw, top.h, z)];
}
async function restore(raw, p, z) {
  const out = new ArrayBuffer(z.n + 3 & ~3), U8 = new Uint8Array(out), S16 = new Int16Array(out), S32 = new Int32Array(out), air = breath(20);
  for (const g of z.g) {
    let N = 0; for (const s of g.s) N += s[1];
    if (g.k === 'i') { let a = p; for (const [o, c] of g.s) { let top = 0; for (let k = 0, q = o >> 1; k < c; k++, a++, q++) { const d = raw[a] | raw[a + N] << 8; S16[q] = top - d; if (!d) top++; } await air(); } p += 2 * N; continue; }
    for (const [off, t, lag] of g.c) {
      let a = p; const st = g.st >> (t === 'b' ? 0 : t === 's' ? 1 : 2), back = st * lag;
      for (const [o, c] of g.s) {
        if (t === 'b') for (let k = 0, q = o + off; k < c; k++, a++, q += st) { const v = raw[a]; U8[q] = (v >> 1 ^ -(v & 1)) + (k < lag ? 0 : U8[q - back]); }
        else if (t === 's') for (let k = 0, q = o + off >> 1; k < c; k++, a++, q += st) { const v = raw[a] | raw[a + N] << 8; S16[q] = (v >> 1 ^ -(v & 1)) + (k < lag ? 0 : S16[q - back]); }
        else for (let k = 0, q = o + off >> 2; k < c; k++, a++, q += st) { const v = raw[a] | raw[a + N] << 8 | raw[a + 2 * N] << 16 | raw[a + 3 * N] << 24; S32[q] = (v >>> 1 ^ -(v & 1)) + (k < lag ? 0 : S32[q - back]); }
      }
      p += N * (t === 'b' ? 1 : t === 's' ? 2 : 4); await air();
    }
  }
  for (const [o, c] of z.r) { U8.set(raw.subarray(p, p + c), o); p += c; } return out;
}
// the browser unpacks by itself; older ones (iPhones before iOS 16.4) get the same in plain JavaScript
async function inflate(src, n) {
  if (window.DecompressionStream) try {
    const d = new DecompressionStream('deflate'), w = d.writable.getWriter(), r = d.readable.getReader(), out = new Uint8Array(n); let p = 0; w.write(src).catch(() => {}); w.close().catch(() => {});
    for (;;) { const { done, value } = await r.read(); if (done) break; out.set(value, p); p += value.length; } if (p === n) return out;
  } catch (e) { /* then by hand */ }
  const out = new Uint8Array(n), air = breath(24), LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  let p = 2, buf = 0, nb = 0, o = 0, end = 0, k = 0; const need = c => { while (nb < c) { buf |= src[p++] << nb; nb += 8; } }, bits = c => { if (!c) return 0; need(c); const v = buf & (1 << c) - 1; buf >>>= c; nb -= c; return v; };
  const table = L => { const N = new Uint16Array(17), C = new Uint16Array(17); let m = 1; for (const l of L) if (l) { N[l]++; m = Math.max(m, l); } N[0] = 0; for (let l = 1; l <= m; l++) C[l] = C[l - 1] + N[l - 1] << 1; const t = new Uint16Array(1 << m); L.forEach((l, s) => { if (!l) return; let c = C[l]++, r = 0; for (let i = 0; i < l; i++) { r = r << 1 | c & 1; c >>= 1; } for (; r < 1 << m; r += 1 << l) t[r] = s << 4 | l; }); return [t, m]; };
  const sym = T => { need(T[1]); const v = T[0][buf & (1 << T[1]) - 1]; buf >>>= v & 15; nb -= v & 15; return v >> 4; };
  while (!end) {
    end = bits(1); const type = bits(2); if (type === 0) { buf >>>= nb & 7; nb -= nb & 7; const c = bits(16); bits(16); for (let i = 0; i < c; i++) out[o++] = bits(8); continue; }
    let A, D; if (type === 1) { const L = new Array(288); for (let i = 0; i < 288; i++) L[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8; A = table(L); D = table(new Array(30).fill(5)); }
    else { const a = bits(5) + 257, d = bits(5) + 1, c = bits(4) + 4, H = new Array(19).fill(0); for (let i = 0; i < c; i++) H[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3); const T = table(H), L = []; while (L.length < a + d) { const s = sym(T); if (s < 16) L.push(s); else { const v = s === 16 ? L[L.length - 1] : 0; for (let i = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); i > 0; i--) L.push(v); } } A = table(L.slice(0, a)); D = table(L.slice(a)); }
    for (;;) { const s = sym(A); if (s < 256) out[o++] = s; else if (s === 256) break; else { let l = LB[s - 257] + bits(LE[s - 257]); const q = sym(D), f = o - DB[q] - bits(q < 4 ? 0 : (q >> 1) - 1); if (f < 0 || o + l > n) throw new Error('Datei beschädigt'); for (let g = f; l > 0; l--) out[o++] = out[g++]; } if ((++k & 65535) === 0) await air(); }
  }
  if (o !== n) throw new Error('Datei unvollständig'); return out;
}

async function loadImage(url) {
  const blob = new Blob([await fetchBytes(url)], { type: 'image/webp' });
  try { return await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) {
    return await new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(blob); i.onload = () => { ok(i); URL.revokeObjectURL(u); }; i.onerror = () => no(new Error('Bild beschädigt: ' + url)); i.src = u; });
  }
}
const freeImage = i => { if (i && i.close) i.close(); };

// vertices and indices of a pack go into two tight buffers, straight from the unpacked file
function splitPack(buf, meshes, stride) {
  const gl = G.gl, src = new Uint8Array(buf); let nv = 0, ni = 0, a = 0, b = 0; for (const m of meshes) { nv += m.n * stride; ni += m.c * 2 + 3 & -4; }
  const vbo = gl.createBuffer(), ibo = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, nv, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ni, gl.STATIC_DRAW);
  for (const m of meshes) { const v = m.n * stride, i = m.c * 2; gl.bufferSubData(gl.ARRAY_BUFFER, a, src, m.v, v); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, b, src, m.i, i); m.v = a; m.i = b; a += v; b += i + 3 & -4; } return [vbo, ibo];
}

// ---------------------------------------------------------------- maths (column major 4x4)
const M4 = {
  persp(fy, asp, n, f) {
    const t = 1 / Math.tan(fy / 2), m = new Float32Array(16);
    m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); if (R.jit) { m[8] = -R.jit[0]; m[9] = -R.jit[1]; } // js/film.js shifts every picture by less than a point
    return m;
  },
  ortho(w, h, n, f) {
    const m = new Float32Array(16);
    m[0] = 1 / w; m[5] = 1 / h; m[10] = 2 / (n - f); m[14] = (f + n) / (n - f); m[15] = 1;
    return m;
  },
  // view matrix from position and right / up / forward axes
  view(p, r, u, f) {
    return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot3(r, p), -dot3(u, p), dot3(f, p), 1]);
  },
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
};
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

// deterministic random numbers
function rng(seed) {
  let s = seed | 0 || 1;
  return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// six frustum planes from a view-projection matrix
function frustum(m) {
  const p = [];
  for (let i = 0; i < 3; i++) for (const s of [1, -1]) {
    const q = [m[3] + s * m[i], m[7] + s * m[4 + i], m[11] + s * m[8 + i], m[15] + s * m[12 + i]];
    const l = Math.hypot(q[0], q[1], q[2]);
    p.push(q[0] / l, q[1] / l, q[2] / l, q[3] / l);
  }
  return p;
}
function boxIn(P, x, y, z, hx, hy, hz) {
  for (let i = 0; i < 24; i += 4) if (P[i] * x + P[i + 1] * y + P[i + 2] * z + P[i + 3] + Math.abs(P[i]) * hx + Math.abs(P[i + 1]) * hy + Math.abs(P[i + 2]) * hz < 0) return false;
  return true;
}
