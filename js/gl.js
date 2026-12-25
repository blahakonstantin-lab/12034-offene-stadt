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
    if ([gl.SAMPLER_2D, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_CUBE].includes(f.type)) {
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

// a pack is {"readable": ..., "b64": "binary part"}: the binary part is unpacked slice by slice without big strings
const B64 = (() => { const t = new Uint8Array(256), a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; for (let i = 0; i < 64; i++) t[a.charCodeAt(i)] = i; return t; })();
async function loadPack(url) {
  const b = await fetchBytes(url), key = [34, 98, 54, 52, 34, 58, 34]; let i = -1; // "b64":"
  do { i = b.indexOf(34, i + 1); } while (i >= 0 && !key.every((c, k) => b[i + k] === c)); if (i < 0) throw new Error('Datei beschädigt: ' + url);
  const head = JSON.parse(new TextDecoder().decode(b.subarray(0, i)).trim().replace(/,$/, '') + '}'), s = i + 7; let e = b.indexOf(34, s), pad = 0; while (b[e - 1 - pad] === 61) pad++;
  const n = (e - s) >> 2, out = new Uint8Array(n * 3 - pad), T = B64; let last = performance.now();
  for (let q = 0; q < n; q++) {
    const p = s + q * 4, v = T[b[p]] << 18 | T[b[p + 1]] << 12 | T[b[p + 2]] << 6 | T[b[p + 3]], o = q * 3; out[o] = v >> 16; out[o + 1] = v >> 8 & 255; out[o + 2] = v & 255;
    if ((q & 65535) === 65535 && performance.now() - last > 24) { await rest(); last = performance.now(); }
  }
  return [head, out.buffer];
}

async function loadImage(url) {
  const blob = new Blob([await fetchBytes(url)], { type: 'image/webp' });
  try { return await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) {
    return await new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(blob); i.onload = () => { ok(i); URL.revokeObjectURL(u); }; i.onerror = () => no(new Error('Bild beschädigt: ' + url)); i.src = u; });
  }
}
const freeImage = i => { if (i && i.close) i.close(); };

// vertices and indices of a pack go into two tight buffers (sharing one would double the memory)
function splitPack(buf, meshes, stride) {
  const gl = G.gl, src = new Uint8Array(buf); let nv = 0, ni = 0; for (const m of meshes) { nv += m.n * stride; ni += m.c * 2; }
  const V = new Uint8Array(nv), I = new Uint8Array(ni), vbo = gl.createBuffer(), ibo = gl.createBuffer(); let a = 0, b = 0;
  for (const m of meshes) { const v = m.n * stride, i = m.c * 2; V.set(src.subarray(m.v, m.v + v), a); I.set(src.subarray(m.i, m.i + i), b); m.v = a; m.i = b; a += v; b += i; }
  gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); return [vbo, ibo];
}

// ---------------------------------------------------------------- maths (column major 4x4)
const M4 = {
  persp(fy, asp, n, f) {
    const t = 1 / Math.tan(fy / 2), m = new Float32Array(16);
    m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f);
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
