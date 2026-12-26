// Frame rendering: shadow map, live cube map, main HDR pass, bloom, exposure, final grade.
'use strict';
const R = {
  q: { scale: 1, msaa: 4, shadow: 2048, cube: 128, pom: true, far: 1, hq: true, tex: 512 },
  prog: {}, fogDensity: 1, preset: 0, wet: 0, stats: { draws: 0, tris: 0 }, w: 0, h: 0, frame: 0
};
const PRESET = [
  { ex: .74, ref: .30, lim: 6.6, fog: [1.5e-4, 1 / 260], bloom: .055, grade: [1.06, 1.26, .14], wb: [1.10, 1.0, .86], room: [.20, .07, .016, .14], hl: 0 },
  { ex: .50, ref: .45, lim: 6.0, fog: [8e-5, 1 / 300], bloom: .045, grade: [1.05, 1.24, .14], wb: [1.05, 1.0, .91], room: [.24, .08, .02, .10], hl: 0 },
  { ex: 10., ref: .020, lim: 1.7, fog: [2.2e-4, 1 / 240], bloom: .11, grade: [1.08, 1.12, .12], wb: [.96, 1.0, 1.05], room: [.062, .046, .0010, .42], hl: 1 }
];

async function initPrograms() {
  const hq = R.defs = fxDefs(), p = R.prog = {}; let k = 0; const breathe = async () => { if (!TOUCH) { if (++k % 3 === 0) await rest(); return; } const a = Object.values(p).filter(q => !q.u); if (a.length > 1) await readyLater(a[0]); }; // phones: never more than two in the compiler, each one takes a lot of memory
  p.world = program('world', VS_WORLD, FS_WORLD, hq.concat(R.q.pom ? ['POM'] : [], R.q.pom > 1 ? ['POMS'] : [])); await breathe();
  p.worldLo = program('worldLo', VS_WORLD, FS_WORLD, []); await breathe();
  p.ground = program('ground', VS_GROUND, FS_GROUND, hq); await breathe();
  p.prop = program('prop', VS_PROP, FS_PROP, hq); await breathe();
  p.glass = program('glass', VS_PROP, FS_PROP, hq.concat('GLASS')); await breathe();
  p.cabin = program('cabin', VS_PROP, FS_PROP, hq.concat('CABIN')); await breathe();
  p.man = program('man', VS_MAN, FS_PROP, hq); await breathe();
  p.sign = program('sign', `layout(location=0) in vec3 aP;layout(location=1) in vec2 aU;layout(location=2) in vec3 aN;uniform mat4 uVP;out vec3 vP,vN;out vec2 vU;void main(){vP=aP;vU=aU;vN=aN;gl_Position=uVP*vec4(aP,1.);}`,
    S_COMMON + `in vec3 vP,vN;in vec2 vU;uniform sampler2D uSign;layout(location=0) out vec4 oC;void main(){vec4 t=texture(uSign,vU);vec3 a=pow(t.rgb,vec3(2.2));vec4 lm=gndLM(vP.xy+vN.xy*1.2);vec3 V=normalize(uCam-vP);float v=dot(vN,uSun)>0.?sunVis(vP,vN,lm.a*.6):0.;float l=smoothstep(.10,.5,lum(a));vec3 c=a*(lm.rgb*.85+uSunE*max(dot(vN,uSun),0.)*v/PI);c+=a*l*uFogP.z*.16;c+=envR(reflect(-V,vN),vP,length(uCam-vP),.35)*.04;oC=vec4(fog(c,vP),1.);}`, hq); await breathe();
  p.screen = program('screen', `layout(location=0) in vec3 aP;layout(location=1) in vec2 aU;uniform mat4 uVP;uniform vec3 uA,uB,uC,uO;out vec2 vU;void main(){vU=aU;gl_Position=uVP*vec4(uO+vec3(dot(uA,aP),dot(uB,aP),dot(uC,aP)),1.);}`, `in vec2 vU;uniform sampler2D uT;uniform float uL;out vec4 o;void main(){vec3 c=texture(uT,vU).rgb;o=vec4(pow(c,vec3(2.2))*uL,1.);}`); await breathe();
  p.shWorld = program('shWorld', VS_SH_WORLD, FS_SH); await breathe();
  p.shProp = program('shProp', VS_SH_PROP, FS_SH_PROP); await breathe();
  p.shMan = program('shMan', VS_MAN, FS_SH); await breathe();
  p.sky = program('sky', VS_FULL, FS_SKY, ['DEPTH .99999']); await breathe();
  p.down = program('down', VS_FULL, FS_DOWN, ['DEPTH 0.']); await breathe();
  p.up = program('up', VS_FULL, FS_UP, ['DEPTH 0.']); await breathe();
  p.expo = program('expo', VS_FULL, FS_EXPO, ['DEPTH 0.']); await breathe();
  p.final = program('final', VS_FINAL, FS_FINAL, ['DEPTH 0.']); if (!R.q.msaa) p.aa = program('aa', VS_FULL, FS_AA, ['DEPTH 0.']); await breathe();
  p.pack = program('pack', VS_FULL, FS_PACK, ['DEPTH 0.']); await breathe();
  p.pack1 = program('pack1', VS_FULL, FS_PACK1, ['DEPTH 0.']); await breathe();
  p.glow = program('glow', VS_GLOW, FS_GLOW); await breathe();
  p.blob = program('blob', VS_BLOB, FS_BLOB); await breathe();
}

async function readyPrograms(only) {
  const gl = G.gl; for (const k in R.prog) if (!R.prog[k].u && (!only || only.includes(k))) await readyLater(R.prog[k]); if (only) return;
  const a = new Float32Array(108 * 4), b = new Float32Array(108 * 2);
  for (const k in MATS) { const m = MATS[k]; a.set(m.slice(0, 4), k * 4); b[k * 2] = m[4]; b[k * 2 + 1] = m[5] || 0; }
  for (const k of ['prop', 'glass', 'cabin']) { gl.useProgram(R.prog[k].p); gl.uniform4fv(R.prog[k].u.uMat, a); gl.uniform2fv(R.prog[k].u.uMat2, b); }
}

// ---------------------------------------------------------------- textures
function packArray(imgs, n, cols, size) {
  // copies tiles of three atlas images into two RGBA texture arrays
  const gl = G.gl, rowsN = Math.ceil(n / cols), t = imgs.map(i => tex2D(i)), mk = () => {
    const a = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, a);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(size)) + 1, gl.RGBA8, size, size, n);
    texParams(gl.TEXTURE_2D_ARRAY, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT, gl.REPEAT, R.q.hq ? 6 : 2); return a;
  }, A = mk(), B = mk(), f = gl.createFramebuffer(), P = R.prog.pack;
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.useProgram(P.p); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.viewport(0, 0, size, size);
  bindTex(P, 'uT', gl.TEXTURE_2D, t[0]); bindTex(P, 'uB', gl.TEXTURE_2D, t[1]); bindTex(P, 'uE', gl.TEXTURE_2D, t[2]);
  for (let i = 0; i < n; i++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, A, 0, i); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, B, 0, i);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.uniform4f(P.u.uA, (i % cols) / cols, Math.floor(i / cols) / rowsN, 1 / cols, 1 / rowsN);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
  gl.deleteFramebuffer(f); t.forEach(x => gl.deleteTexture(x));
  for (const a of [A, B]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, a); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
  return [A, B];
}

function packAlpha(rgb, vis, rect, w, h, mip) {
  // rgb image + grey region of a second image -> one RGBA texture
  const gl = G.gl, a = tex2D(rgb), b = vis ? tex2D(vis) : null, o = target(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE), P = R.prog.pack1;
  gl.useProgram(P.p); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.viewport(0, 0, w, h); bindTex(P, 'uT', gl.TEXTURE_2D, a); bindTex(P, 'uB', gl.TEXTURE_2D, b || R.black); gl.uniform4fv(P.u.uA, rect); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.deleteFramebuffer(o.f); gl.deleteTexture(a); if (b) gl.deleteTexture(b);
  gl.bindTexture(gl.TEXTURE_2D, o.t); if (mip) gl.generateMipmap(gl.TEXTURE_2D); texParams(gl.TEXTURE_2D, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); return o.t;
}

function panoTexture(n, s) {
  const gl = G.gl, t = gl.createTexture(), big = G.maxTex >= 8192 && !R.q.small, W2 = big ? 8192 : 4096, H = W2 / 8;
  gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, Math.log2(W2) + 1, gl.RGBA8, W2, H);
  const f = gl.createFramebuffer(), P = R.prog.up, a = [tex2D(n), tex2D(s)];
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.useProgram(P.p); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.uniform4f(P.u.uA, 0, 0, 1, 0);
  a.forEach((x, i) => { gl.viewport(i * W2 / 2, 0, W2 / 2, H); bindTex(P, 'uT', gl.TEXTURE_2D, x); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteTexture(x); });
  gl.deleteFramebuffer(f); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D);
  texParams(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT, gl.CLAMP_TO_EDGE); return t;
}

// lighting of one time of day (downloaded when first needed)
const Light = {};
async function loadLight(i) {
  if (Light[i]) return Light[i]; const small = R.q.small, im = n => loadImage((small ? 'a/s/' : 'a/') + n + i + (n === 'p' ? '' : '') + '.webp'), big = small ? 1024 : 2048, ah = R.atlas[1], L = {};
  let v = i < 2 ? await im('v') : null, m = await im('g'); L.gnd = packAlpha(m, v, small ? [0, 0, .5, 1] : [0, 0, 2 / 3, 1], big, big, true); freeImage(m); await rest();
  m = await loadImage('a/f' + i + '.webp'); L.fac = packAlpha(m, v, small ? [.5, 0, .5, ah / 1024] : [2 / 3, 0, 1 / 3, ah / 2048], 1024, ah); freeImage(m); freeImage(v); await rest();
  const base = small ? 'a/s/p' : 'a/p', n = await loadImage(base + i + 'n.webp'), s = await loadImage(base + i + 's.webp'); L.pano = panoTexture(n, s); freeImage(n); freeImage(s); await rest(); return Light[i] = L;
}
async function usePreset(i) {
  const L = await loadLight(i); if (R.space) return; // meanwhile gone into space: coming home switches the light
  if (R.q.small && R.L && R.L !== L) { const o = R.preset, gl = G.gl; for (const k of ['gnd', 'fac', 'pano']) gl.deleteTexture(R.L[k]); delete Light[o]; } R.preset = i; R.L = L; R.li = R.light[i]; R.sk = R.sky[i]; R.sun = R.li.sun; R.shKey = ''; R.cubeInit = false; R.expoInit = false;
  const hz = R.sk.hz, s = Math.atan2(R.sun[1], R.sun[0]) / (2 * Math.PI) * 16, pick = a => hz[((Math.floor(a) % 16) + 16) % 16];
  R.fogS = pick(s); R.fogA = pick(s + 8);
  const k = R.li.sky, e = R.li.sunE, up = Math.max(0, R.sun[2]);
  R.street = [0, 1, 2].map(a => .30 * (k[a] * .6 + e[a] * up / Math.PI * .22) + (i === 2 ? [.006, .0042, .0026][a] : 0));
}

// ---------------------------------------------------------------- frame targets
function resize(w, h) {
  const gl = G.gl; if (R.w === w && R.h === h && R.hdr) return; R.w = w; R.h = h;
  const kill = t => { if (t) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); } };
  kill(R.hdr); (R.chain || []).forEach(kill); kill(R.aa); R.aa = null; filmSize();
  if (R.ms) { gl.deleteRenderbuffer(R.ms.c); gl.deleteRenderbuffer(R.ms.d); gl.deleteFramebuffer(R.ms.f); R.ms = null; }
  if (R.dep) { gl.deleteRenderbuffer(R.dep); R.dep = null; } if (R.depT) { gl.deleteTexture(R.depT); gl.deleteFramebuffer(R.hdrC); R.depT = null; }
  R.hdr = target(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT);
  if (R.q.msaa) {
    const s = Math.min(R.q.msaa, G.maxSamples), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(), f = gl.createFramebuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.RGBA16F, w, h);
    gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) R.ms = { f, c, d }; else R.q.msaa = 0;
  }
  if (R.q.fx > 0 || R.q.dep) { // depth as a picture, for everything that looks at the finished frame
    R.depT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, R.depT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h); texParams(gl.TEXTURE_2D, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, R.hdr.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, R.depT, 0); R.hdrC = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, R.hdrC); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, R.hdr.t, 0);
  } else if (!R.ms) { R.dep = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, R.dep); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, R.hdr.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, R.dep); }
  R.chain = []; let a = w >> 1, b = h >> 1; for (let i = 0; i < 6 && Math.min(a, b) > 3; i++) { R.chain.push(target(a, b, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT)); a >>= 1; b >>= 1; }
  fxSize(w, h); if (!R.ex) { R.ex = [0, 1].map(() => target(1, 1, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.NEAREST)); R.exi = 0; }
}

function initTargets() {
  const gl = G.gl, sh = n => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n); texParams(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return { t, f }; };
  R.shS = sh(R.q.shadow); R.shD = sh(R.q.shadow); R.shC = sh(R.q.cab);
  const n = R.q.cube, cube = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.floor(Math.log2(n)) + 1, gl.RGBA16F, n, n); texParams(gl.TEXTURE_CUBE_MAP, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); return t; };
  R.cube = [cube(), cube()]; R.ci = 0; R.cface = 0; R.cf = gl.createFramebuffer(); const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, n, n); gl.bindFramebuffer(gl.FRAMEBUFFER, R.cf); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
  R.black = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, R.black); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); texParams(gl.TEXTURE_2D, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE);
  R.white = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, R.white); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255])); texParams(gl.TEXTURE_2D, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE);
  R.fvao = gl.createVertexArray(); R.ib = gl.createBuffer(); R.ibN = 0;
  R.gvao = gl.createVertexArray(); gl.bindVertexArray(R.gvao); R.gb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, R.gb); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
}

// ---------------------------------------------------------------- instance queue
const Q = { data: new Float32Array(16 * 26000), n: 0, list: [], layer: 0, map: new Map() };
function clearQ() { Q.map.clear(); Q.list = []; Q.n = 0; Q.layer = 0; }
// remembers n instances starting at a; everything of one mesh ends up in a single draw call
function queue(mesh, src, a, n, o, dmg) { // dmg: a damaged car gets its own draw call
  if (!n) return;
  const k = dmg ? Q.layer + mesh + '#' + dmg.id : Q.layer + mesh; let l = Q.map.get(k);
  if (!l) { l = { mesh, o, layer: Q.layer, n: 0, a: 0, seg: [], own: null, dmg: dmg || null }; Q.map.set(k, l); Q.list.push(l); }
  if (n === 1) { // single instances are copied at once because callers reuse their array
    if (!l.own || l.own.n * 16 >= l.own.d.length) { l.own = { d: new Float32Array(l.own ? 16 * 256 : 16 * 24), n: 0 }; l.seg.push(l.own); }
    const d = l.own.d, w = l.own.n++ * 16, r = a * 16; for (let i = 0; i < 16; i++) d[w + i] = src[r + i];
  } else { l.seg.push({ d: src.subarray(a * 16, (a + n) * 16), n }); l.own = null; }
  l.n += n;
}
function flushQ() {
  const gl = G.gl; let n = 0;
  for (const l of Q.list) { l.a = n; for (const s of l.seg) { if ((n + s.n) * 16 > Q.data.length) break; Q.data.set(s.n * 16 === s.d.length ? s.d : s.d.subarray(0, s.n * 16), n * 16); n += s.n; } l.n = n - l.a; l.seg = null; }
  Q.n = n; gl.bindBuffer(gl.ARRAY_BUFFER, R.ib); gl.bufferData(gl.ARRAY_BUFFER, Q.data.subarray(0, Math.max(16, n * 16)), gl.STREAM_DRAW);
}
const KD = { kind: 0, ds: false };
// collects static props into the queue. pass: {P frustum, cam, max, shadow, cube}
function gatherProps(ps) {
  const c = ps.cam;
  for (const k in PROPS) {
    const pr = PROPS[k], g = W.inst[k], mx = Math.min(pr[1][pr[1].length - 1] * (ps.k || 1), ps.max, k === 'balcg' && R.q.small ? 120 : 1e9);
    if (ps.skip && ps.skip[k]) continue;
    for (const e of g.cells) {
      const hx = (e.x1 - e.x0) / 2 + 4, hy = (e.y1 - e.y0) / 2 + 4, x = (e.x0 + e.x1) / 2, y = (e.y0 + e.y1) / 2, dx = Math.max(0, Math.abs(c[0] - x) - hx + 4), dy = Math.max(0, Math.abs(c[1] - y) - hy + 4), d = Math.hypot(dx, dy);
      if (d > mx || !boxIn(ps.P, x, y, (e.z0 + e.z1) / 2 + 3, hx, hy, (e.z1 - e.z0) / 2 + 6)) continue;
      const near = pr[1][0] * (ps.n || ps.k || 1);
      if (pr[0].length === 1 && Math.hypot(Math.abs(c[0] - x) + hx, Math.abs(c[1] - y) + hy) < mx) { queue(pr[0][0], g.data, e.a, e.n, pr); continue; }
      for (let i = e.a; i < e.a + e.n; i++) { const o = i * 16, q = Math.hypot(g.data[o + 3] - c[0], g.data[o + 7] - c[1]); if (q > mx) continue; Q.sort[pr[0].length > 1 && (q > near || ps.low) ? 1 : 0].push(i); }
      for (let l = 0; l < 2; l++) { const s = Q.sort[l]; if (s.length) { const m = pr[0][Math.min(l, pr[0].length - 1)]; for (const i of s) queue(m, g.data, i, 1, pr); s.length = 0; } }
    }
  }
}
Q.sort = [[], []];
const TREE = [[24, 70, 560], [24, 70, 560], [22, 60, 480], [24, 70, 560], [30, 85, 640], [13, 46, 260]], tmpI = new Float32Array(16);
function gatherTrees(ps) {
  const c = ps.cam;
  for (let t = 0; t < 6; t++) {
    const g = W.inst['tree' + t], T = TREE[t], k = ps.k || 1, mx = Math.min(T[2] * R.q.far, ps.max), sz = W.impSize[t];
    for (const e of g.cells) {
      const hx = (e.x1 - e.x0) / 2 + 5, hy = (e.y1 - e.y0) / 2 + 5, x = (e.x0 + e.x1) / 2, y = (e.y0 + e.y1) / 2, d = Math.hypot(Math.max(0, Math.abs(c[0] - x) - hx + 5), Math.max(0, Math.abs(c[1] - y) - hy + 5));
      if (d > mx * (e.z0 > 40 ? 1.6 : 1) || !boxIn(ps.P, x, y, (e.z0 + e.z1) / 2 + 5, hx, hy, (e.z1 - e.z0) / 2 + 9)) continue;
      for (let i = e.a; i < e.a + e.n; i++) {
        const o = i * 16, X = g.data[o + 3], Y = g.data[o + 7], q = Math.hypot(X - c[0], Y - c[1], (g.data[o + 11] - c[2]) * .7);
        if (!ps.imp && q < T[0] * (ps.n || k) && !ps.low) queue('tree' + t + '0', g.data, i, 1, KD);
        else if (!ps.imp && (q < T[1] * k || ps.shadow)) queue('tree' + t + '1', g.data, i, 1, KD);
        else { const s = g.data[o + 10], a = Math.atan2(c[1] - Y, c[0] - X) + Math.PI / 2, w = sz[0] * s * ((i & 1) ? -1 : 1), cs = Math.cos(a), sn = Math.sin(a); tmpI[0] = cs * w; tmpI[1] = -sn; tmpI[2] = 0; tmpI[3] = X; tmpI[4] = sn * w; tmpI[5] = cs; tmpI[6] = 0; tmpI[7] = Y; tmpI[8] = 0; tmpI[9] = 0; tmpI[10] = sz[1] * s; tmpI[11] = g.data[o + 11]; tmpI[12] = tmpI[13] = tmpI[14] = 1; tmpI[15] = 0; queue('imp' + t, tmpI, 0, 1, KIMP); }
      }
    }
  }
}
const KIMP = { kind: 3 }, KTUFT = { kind: 0 };
// grass blades close to the player
function gatherGrass(ps) {
  const c = ps.cam; if (c[2] > 9) return; const st = .30, rad = R.q.hq ? 12 : 9, x0 = Math.floor((c[0] - rad) / st), x1 = Math.ceil((c[0] + rad) / st), y0 = Math.floor((c[1] - rad) / st), y1 = Math.ceil((c[1] + rad) / st), t = tmpI;
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const h = Math.imul(i * 73856093 ^ j * 19349663, 1274126177) >>> 0, a = (h & 1023) / 1023, b = ((h >> 10) & 1023) / 1023, e = ((h >> 20) & 1023) / 1023, x = (i + a) * st, y = (j + b) * st, d = Math.hypot(x - c[0], y - c[1]); if (d > rad || !isGrass(x, y) || onEntry(x, y) || !boxIn(ps.P, x, y, .2, .2, .2, .15)) continue; const s = (.75 + e * .6) * sstep(rad, rad * .6, d) , r = e * 6.283, cs = Math.cos(r) * s, sn = Math.sin(r) * s; t[0] = cs; t[1] = -sn; t[2] = 0; t[3] = x; t[4] = sn; t[5] = cs; t[6] = 0; t[7] = y; t[8] = 0; t[9] = 0; t[10] = s; t[11] = .14; t[12] = a; t[13] = b > .86 ? 1 : 0; t[14] = 0; t[15] = 0; queue('tuft', t, 0, 1, KTUFT); }
}

function instPtr(a) { const gl = G.gl; gl.bindBuffer(gl.ARRAY_BUFFER, R.ib); for (let i = 0; i < 4; i++) gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 64, a * 64 + i * 16); }
function drawMesh(P, l, part) { // part 0 opaque, 1 glass
  const gl = G.gl, m = W.mesh[l.mesh]; if (!m) return; const n = part ? m.count - m.opaque : m.opaque; if (!n) return;
  gl.bindVertexArray(m.vao); instPtr(l.a); gl.uniform1f(P.u.uS, m.s); gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, m.off + (part ? m.opaque * 2 : 0), l.n); R.stats.draws++; R.stats.tris += n / 3 * l.n;
}

function commonU(P, vp, cam) {
  const gl = G.gl, u = P.u, s = PRESET[R.preset], L = R.li; gl.useProgram(P.p); R.cu = [vp, cam];
  gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uCam, cam); if (u.uSun) gl.uniform3fv(u.uSun, R.sun); if (u.uSunE) gl.uniform3fv(u.uSunE, L.sunE); if (u.uFogA) gl.uniform3fv(u.uFogA, R.fogA); if (u.uFogS) gl.uniform3fv(u.uFogS, R.fogS); if (u.uStreet) gl.uniform3fv(u.uStreet, R.street);
  if (u.uSH) gl.uniform3fv(u.uSH, L.sh); if (u.uFogP) gl.uniform4f(u.uFogP, s.fog[0] * R.fogDensity * (Tun.tele ? .3 : 1), s.fog[1], R.preset === 2 ? 1 : 0, R.wet); if (u.uRoom) gl.uniform4fv(u.uRoom, s.room); if (u.uMisc) gl.uniform4f(u.uMisc, R.time % 7200, R.pix, R.hl || 0, L.sunE[0] > 0 ? 1 : 0);
  if (u.uJf) gl.uniform1f(u.uJf, R.jit ? R.frame % 16 * 5.588 : 0); if (u.uHall) { gl.uniform4fv(u.uHall, R.hall || [0, 0, 0, 0]); gl.uniform2fv(u.uHallP, R.hallP || [0, 0]); }
  if (u.uHLp) { gl.uniform3fv(u.uHLp, R.hlp || [0, 0, -99]); gl.uniform3fv(u.uHLd, R.hld || [0, 1, 0]); } if (u.uPanoMax) gl.uniform1f(u.uPanoMax, R.sk.max); if (u.uGndMax) gl.uniform1f(u.uGndMax, L.gnd); if (u.uBias) gl.uniform1f(u.uBias, .00002); if (u.uFacMax) gl.uniform1f(u.uFacMax, L.fac); if (u.uShM) gl.uniformMatrix4fv(u.uShM, false, R.shM);
  bindTex(P, 'uPano', gl.TEXTURE_2D, R.L.pano); bindTex(P, 'uGnd', gl.TEXTURE_2D, R.L.gnd); bindTex(P, 'uLN', gl.TEXTURE_2D, Insel.tN || R.black); bindTex(P, 'uLD', gl.TEXTURE_2D, Insel.tD || R.white); if (u.uLand) gl.uniform1f(u.uLand, Insel.on && !R.space ? 1 : 0); bindTex(P, 'uEnv', gl.TEXTURE_CUBE_MAP, R.cube[R.ci]); bindTex(P, 'uShT', gl.TEXTURE_2D, R.shD.t);
  bindTex(P, 'uFA', gl.TEXTURE_2D_ARRAY, R.FA); bindTex(P, 'uFB', gl.TEXTURE_2D_ARRAY, R.FB); bindTex(P, 'uSA', gl.TEXTURE_2D_ARRAY, R.SA); bindTex(P, 'uSB', gl.TEXTURE_2D_ARRAY, R.SB); bindTex(P, 'uFac', gl.TEXTURE_2D, R.L.fac); bindTex(P, 'uRooms', gl.TEXTURE_2D, R.rooms); bindTex(P, 'uLA', gl.TEXTURE_2D, R.LA); bindTex(P, 'uLB', gl.TEXTURE_2D, R.LB); bindTex(P, 'uSign', gl.TEXTURE_2D, R.signT);
  if (R.bones) bindTex(P, 'uBones', gl.TEXTURE_2D, R.bones); fxU(P);
}
const SIGNR = { 1: [0, 1322 / 2048, 341.3 / 2048, 6], 7: [0, 1322 / 2048, 341.3 / 2048, 6], 2: [0, 970 / 2048, 170.6 / 2048, 12], 6: [-28 * 128 / 2048, 1920 / 2048, 128 / 2048, 64] };

function drawQueue(P, part, only) {
  const gl = G.gl, D = P === R.prog.prop ? R.prog.dent : P === R.prog.glass ? R.prog.dentG : null; let kind = -1, bad = null;
  const RM = P === R.prog.prop ? R.prog.room : null, BP = P === R.prog.prop ? R.prog.bau : null; let rooms = null, bau = null;
  for (const l of Q.list) { if (only && !only(l)) continue; if (l.o.room && RM && RM.u) { (rooms = rooms || []).push(l); continue; } if (l.o.bau && BP) { (bau = bau || []).push(l); continue; } if (l.dmg && D && D.u) { (bad = bad || []).push(l); continue; } const k = l.o.kind !== undefined ? l.o.kind : (l.o[2] || 0); if (k !== kind) { kind = k; if (P.u.uKind) gl.uniform1i(P.u.uKind, k); if (P.u.uSignR) gl.uniform4fv(P.u.uSignR, SIGNR[k] || SIGNR[1]); } if (P.u.uAlpha) gl.uniform1f(P.u.uAlpha, l.o.alpha || .55); drawMesh(P, l, part); }
  if (bau) { const cu = R.cu; commonU(BP, cu[0], cu[1]); for (const l of bau) drawMesh(BP, l, 0); commonU(P, cu[0], cu[1]); }
  if (rooms) { const cu = R.cu; commonU(RM, cu[0], cu[1]); gl.uniform1f(RM.u.uIn, 0); if (RM.u.uKind) gl.uniform1i(RM.u.uKind, 0); for (const l of rooms) { roomU(RM, l.o.room); drawMesh(RM, l, 0); } commonU(P, cu[0], cu[1]); }
  if (!bad) return; const cu = R.cu; commonU(D, cu[0], cu[1]); gl.uniform1f(D.u.uIn, 0); if (D.u.uOpen) gl.uniform1f(D.u.uOpen, R.uo || 0); if (D.u.uKind) gl.uniform1i(D.u.uKind, 0);
  for (const l of bad) { const d = l.dmg; gl.uniform1i(D.u.uDn, d.n); if (d.n) { gl.uniform4fv(D.u.uDa, d.A); gl.uniform4fv(D.u.uDb, d.B); } if (D.u.uAlpha) gl.uniform1f(D.u.uAlpha, l.o.alpha || .55); drawMesh(D, l, part); } commonU(P, cu[0], cu[1]);
}
async function roomLoad() { // rooms of houses
  const a = program('room', VS_PROP, FS_PROP, ['ROOM'].concat(R.defs || fxDefs())), m = new Float32Array(108 * 4), n = new Float32Array(108 * 2); for (const k in MATS) { const q = MATS[k]; m.set(q.slice(0, 4), k * 4); n[k * 2] = q[4]; n[k * 2 + 1] = q[5] || 0; } await readyLater(a); if (R.lost) return; G.gl.useProgram(a.p); G.gl.uniform4fv(a.u.uMat, m); G.gl.uniform2fv(a.u.uMat2, n); R.prog.room = a;
}
// the two programs for damaged cars arrive after the start, in the background
async function dentLoad() {
  const hq = fxDefs(), a = program('dent', VS_PROP, FS_PROP, ['DENT'].concat(R.defs || hq)), b = program('dentG', VS_PROP, FS_PROP, ['DENT', 'GLASS'].concat(R.defs || hq)); const m = new Float32Array(108 * 4), n = new Float32Array(108 * 2); for (const k in MATS) { const q = MATS[k]; m.set(q.slice(0, 4), k * 4); n[k * 2] = q[4]; n[k * 2 + 1] = q[5] || 0; }
  for (const [k, p] of [['dent', a], ['dentG', b]]) { await readyLater(p); if (R.lost) return; G.gl.useProgram(p.p); G.gl.uniform4fv(p.u.uMat, m); G.gl.uniform2fv(p.u.uMat2, n); R.prog[k] = p; }
}

function drawChunks(P, list) { const gl = G.gl; gl.bindVertexArray(W.vao); for (const c of list) { gl.uniform3f(P.u.uOrg, c.x, c.y, c.z); gl.uniform2f(P.u.uScl, c.s, c.sz); gl.drawElements(gl.TRIANGLES, c.n, gl.UNSIGNED_INT, c.a); R.stats.draws++; R.stats.tris += c.n / 3; } }
function visChunks(P, cam, max) { const r = []; for (const c of W.chunks) { const d = Math.hypot(Math.max(0, Math.abs(cam[0] - c.x) - c.hx), Math.max(0, Math.abs(cam[1] - c.y) - c.hy)); if (d > max || !boxIn(P, c.x, c.y, c.z, c.hx, c.hy, c.sz)) continue; c.d = d; r.push(c); } return r.sort((a, b) => a.d - b.d); }

// ---------------------------------------------------------------- shadows
function shadowPass(cam, fwd, dyn) {
  const gl = G.gl; if (R.li.sunE[0] <= 0) { R.shM = R.shM || new Float32Array(16); return; }
  const l = R.sun, r = norm3(cross3([0, 0, 1], l)), u = cross3(l, r), E = R.q.shE || 62, st = 8, f = norm3([fwd[0], fwd[1], 0]);
  let c = [cam[0] + f[0] * E * .52, cam[1] + f[1] * E * .52, 0]; c[2] = Math.round(shadeZ(c[0], c[1]) / 4) * 4; const a = Math.round(dot3(c, r) / st) * st, b = Math.round(dot3(c, u) / st) * st, d = dot3(c, l), ds = Math.round(d / 40) * 40;
  const o = [0, 1, 2].map(i => r[i] * a + u[i] * b + l[i] * ds), view = M4.view(o, r, u, [-l[0], -l[1], -l[2]]), pr = M4.ortho(E, E, -950, 260), vp = M4.mul(pr, view), key = [a, b, ds, R.preset].join(); R.shM = vp;
  const P = frustum(vp), N = R.q.shadow; gl.viewport(0, 0, N, N); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3);
  if (key !== R.shKey) {
    R.shKey = key; gl.bindFramebuffer(gl.FRAMEBUFFER, R.shS.f); gl.clear(gl.DEPTH_BUFFER_BIT); let p = R.prog.shWorld; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, vp); gl.disable(gl.CULL_FACE); drawChunks(p, visChunks(P, cam, 2500));
    clearQ(); gatherProps({ P, cam: c, max: 150, k: 1, low: true, skip: { sign: 1, bin: 1, planter: 1, dormer: 1, hvac: 1, chimney: 1, blade: 1 } }); gatherTrees({ P, cam: c, max: 190, shadow: true, low: true }); gatherNatur({ P, cam: c, shadow: true }); if (R.parkedShadow) R.parkedShadow(P, c); hausQueue(P, cam, true, false); flushQ(); p = R.prog.shProp; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, vp); bindTex(p, 'uLA', gl.TEXTURE_2D, R.LA); drawQueue(p, 0); waldShade(vp, c);
  }
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.shS.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.shD.f); gl.blitFramebuffer(0, 0, N, N, 0, 0, N, N, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.shD.f); if (dyn) { clearQ(); dyn(P, c, true); flushQ(); const p = R.prog.shProp; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, vp); bindTex(p, 'uLA', gl.TEXTURE_2D, R.LA); drawQueue(p, 0); if (R.drawMen) R.drawMen(R.prog.shMan, vp, P, c, true); }
  gl.disable(gl.POLYGON_OFFSET_FILL);
}

// ---------------------------------------------------------------- live cube map (one face per frame)
const FACES = [[[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[-1, 0, 0], [0, 0, 1], [0, -1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, -1]], [[0, 0, 1], [1, 0, 0], [0, -1, 0]], [[0, 0, -1], [-1, 0, 0], [0, -1, 0]]];
function cubePass(pos, dyn) {
  const gl = G.gl, n = R.q.cube, back = 1 - R.ci, todo = R.cubeInit || R.q.small ? 1 : 12;
  for (let k = 0; k < todo; k++) {
    if (R.cface === 0) R.cpos = pos.slice(); const cp = R.cpos || pos, [f, r, u] = FACES[R.cface], b = 1 - R.ci, vp = M4.mul(M4.persp(Math.PI / 2, 1, .4, 9000), M4.view(cp, r, u, f)), P = frustum(vp);
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.cf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + R.cface, R.cube[b], 0); gl.viewport(0, 0, n, n); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); const sp = R.pix; R.pix = 2 / n; const hl = R.hl; R.hl = 0;
    let p = R.prog.worldLo; commonU(p, vp, cp); drawChunks(p, visChunks(P, cp, 420)); if (Insel.on && (cityOut(cp[0], cp[1]) || cp[2] > 25)) landDraw(vp, cp, P, 1.5); p = R.prog.ground; commonU(p, vp, cp); gl.bindVertexArray(W.gvao); gl.drawElements(gl.TRIANGLES, W.gcount, gl.UNSIGNED_INT, 0); if (Insel.sea && (cp[1] < -400 || cityOut(cp[0], cp[1]))) seaDraw(cp); if (R.prog.isle && cp[1] < -430) portGround(vp, cp, P);
    clearQ(); gatherTrees({ P, cam: cp, max: 170, imp: true }); if (dyn) dyn(P, cp, false, true); flushQ(); p = R.prog.prop; commonU(p, vp, cp); gl.uniform1f(p.u.uIn, 0); gl.disable(gl.CULL_FACE); drawQueue(p, 0); if (cityOut(cp[0], cp[1])) waldDraw(vp, cp, P, 1); skyDraw(vp, cp, f, r, u, 1, 1); R.pix = sp; R.hl = hl;
    R.cface++; if (R.cface === 6) { R.cface = 0; gl.bindTexture(gl.TEXTURE_CUBE_MAP, R.cube[b]); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); R.ci = b; }
  }
  R.cubeInit = true; (void back);
}
function skyDraw(vp, cam, f, r, u, tx, ty) { const gl = G.gl, p = R.prog.sky; commonU(p, vp, cam); gl.uniform3f(p.u.uF, f[0], f[1], f[2]); gl.uniform3f(p.u.uR, r[0] * tx, r[1] * tx, r[2] * tx); gl.uniform3f(p.u.uU, u[0] * ty, u[1] * ty, u[2] * ty); gl.bindVertexArray(R.fvao); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); }

function cloudDraw(vp, cam, f, r, u, tx, ty) { const gl = G.gl, p = R.prog.cloud; commonU(p, vp, cam); gl.uniform3f(p.u.uF, f[0], f[1], f[2]); gl.uniform3f(p.u.uR, r[0] * tx, r[1] * tx, r[2] * tx); gl.uniform3f(p.u.uU, u[0] * ty, u[1] * ty, u[2] * ty); gl.uniform4f(p.u.uCl, 1500, 90, sstep(420, 1150, cam[2]), 0); gl.bindVertexArray(R.fvao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.depthMask(true); }

// ---------------------------------------------------------------- one frame. v = {p, f, r, u, fovy, near}, hooks: dyn, cockpit
function renderFrame(v, hooks, dt) {
  if (R.space && R.prog.orbit) { renderSpace(v, hooks, dt); return; } Tief.on = false; if (tiefUnter(v.p)) { if (!Tief.war) { Tief.war = true; R.cface = 0; } renderTief(v, hooks, dt); return; } if (Tief.war) { Tief.war = false; R.cface = 0; }
  const gl = G.gl, w = R.w, h = R.h, asp = w / h, ty = Math.tan(v.fovy / 2), tx = ty * asp; R.stats.draws = 0; R.stats.tris = 0; R.pix = 2 * ty / h; R.frame++;
  FX.waveOn = false; FX.mirOn = 0; fxLamps(v.p); natGrow(v.p); shadowPass(v.p, v.f, hooks.dyn); if (!R.q.lazy || !R.cubeInit || R.frame % 2) cubePass(hooks.cubePos || v.p, hooks.dyn);
  if (hooks.cockpit) hooks.cockpit(v, asp, 2); mirrorPass(v, hooks, asp); wavePlan(v.p); filmStart();
  const vp = M4.mul(M4.persp(v.fovy, asp, R.nearZ = S.mode === 'dive' ? .13 : .22, R.farZ = 14000 + 2 * Math.max(0, v.p[2] - 900)), M4.view(v.p, v.r, v.u, v.f)), P = frustum(vp); R.vp = vp;
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.ms ? R.ms.f : R.hdr.f); gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
  if (hooks.cockpit) { gl.depthRange(0, .02); hooks.cockpit(v, asp, 0); gl.depthRange(.02, 1); }
  // props and vehicles first (they cover a lot of expensive ground)
  clearQ(); hooks.dyn(P, v.p, false); Q.layer = 1; gatherProps({ P, cam: v.p, max: 1200, k: R.q.far, n: R.q.nah }); gatherNatur({ P, cam: v.p }); if (!R.q.lazy && R.q.pom) gatherGrass({ P, cam: v.p }); Q.layer = 2; gatherTrees({ P, cam: v.p, max: 900, k: R.q.far, n: R.q.nah }); flushQ(); const all = Q.list, layer = n => Q.list = all.filter(l => l.layer === n);
  let p = R.prog.prop; commonU(p, vp, v.p); gl.uniform1f(p.u.uIn, 0); gl.enable(gl.CULL_FACE); layer(0); drawQueue(p, 0); gl.disable(gl.CULL_FACE); layer(1); drawQueue(p, 0); if (R.drawMen) { R.drawMen(R.prog.man, vp, P, v.p, false); }
  p = R.q.pom ? R.prog.world : R.prog.worldLo; commonU(p, vp, v.p); gl.enable(gl.CULL_FACE); drawChunks(p, visChunks(P, v.p, 4000));
  landDraw(vp, v.p, P); halmDraw(vp, v.p, P); p = R.prog.ground; commonU(p, vp, v.p); if (p.u.uWn) { gl.uniform1i(p.u.uWn, Sea.n); gl.uniform1f(p.u.uWs, Sea.ws); if (Sea.n) gl.uniform4fv(p.u.uWk, Sea.u); } gl.bindVertexArray(W.gvao); gl.drawElements(gl.TRIANGLES, W.gcount, gl.UNSIGNED_INT, 0); R.stats.draws++; if (Insel.sea) seaDraw(v.p); if (R.prog.isle) { portGround(vp, v.p, P); goldGround(vp, v.p, P); } waveDraw(vp, v.p);
  if (hooks.blobs) { const b = hooks.blobs(P, v.p); if (b.length) { p = R.prog.blob; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, vp); gl.bindVertexArray(R.gvao); gl.bindBuffer(gl.ARRAY_BUFFER, R.gb); gl.bufferData(gl.ARRAY_BUFFER, b, gl.STREAM_DRAW); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.length / 8); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.CULL_FACE); R.stats.draws++; } }
  p = R.prog.sign; commonU(p, vp, v.p); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4); gl.bindVertexArray(W.svao); gl.drawElements(gl.TRIANGLES, W.scount, gl.UNSIGNED_INT, 0); gl.disable(gl.POLYGON_OFFSET_FILL);
  p = R.prog.prop; commonU(p, vp, v.p); gl.uniform1f(p.u.uIn, 0); gl.disable(gl.CULL_FACE); if (R.ms) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); layer(2); drawQueue(p, 0); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  waldDraw(vp, v.p, P);
  skyDraw(vp, v.p, v.f, v.r, v.u, tx, ty); if (R.prog.cloud && v.p[2] > 420) cloudDraw(vp, v.p, v.f, v.r, v.u, tx, ty);
  // transparent
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); p = R.prog.glass; commonU(p, vp, v.p); gl.uniform1f(p.u.uIn, 0); Q.list = all.filter(l => l.layer < 2); drawQueue(p, 1);
  if (Sp.puffs.length || Flott.state === 2 && flottJets(v.p).length) { puffDraw(vp, v); gl.enable(gl.BLEND); gl.depthMask(false); } staubDraw(vp, v); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  if (hooks.film) { hooks.film(vp, v.p); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
  if (hooks.glows) { const g = hooks.glows(P, v.p); if (g.length) { p = R.prog.glow; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, vp); gl.uniform3fv(p.u.uR, v.r); gl.uniform3fv(p.u.uU, v.u); gl.bindVertexArray(R.gvao); gl.bindBuffer(gl.ARRAY_BUFFER, R.gb); gl.bufferData(gl.ARRAY_BUFFER, g, gl.STREAM_DRAW); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, g.length / 8); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } }
  if (hooks.cockpit) { gl.depthRange(0, .02); hooks.cockpit(v, asp, 1); gl.depthRange(0, 1); }
  frameEnd(dt, v, !!hooks.cockpit);
}
function frameEnd(dt, v, cock, w2) { // resolve, bloom, exposure, grade
  const gl = G.gl, w = R.w, h = R.h; gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.depthRange(0, 1);
  if (R.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.hdr.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | (R.depT && (v || w2) ? gl.DEPTH_BUFFER_BIT : 0), gl.NEAREST); if (R.depT && v && !R.depOk) { R.depOk = 1; if (gl.getError()) { R.q.fx = 0; Film.ready = false; gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); for (const q of FX.list) FX.on[q[0]] = q[0] === 'bloom'; FX.ready = false; } } if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }
  if (v) { nassPass(v, cock); fxPost(v, cock); dofPass(v); } post(dt, v, filmPass(v || w2, cock, dt, v ? R.nearZ : .12, R.farZ));
}

function post(dt, v, pic) {
  const gl = G.gl, s = PRESET[R.preset]; gl.bindVertexArray(R.fvao); let p = R.prog.down; gl.useProgram(p.p); let src = pic;
  R.chain.forEach((c, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.viewport(0, 0, c.w, c.h); bindTex(p, 'uT', gl.TEXTURE_2D, src.t); gl.uniform4f(p.u.uA, 1 / src.w, 1 / src.h, i ? 0 : s.ex, 40 / s.ex); gl.drawArrays(gl.TRIANGLES, 0, 3); src = c; });
  // exposure
  const a = R.ex[R.exi], b = R.ex[1 - R.exi]; p = R.prog.expo; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, 1, 1); bindTex(p, 'uT', gl.TEXTURE_2D, R.chain[Math.min(3, R.chain.length - 1)].t); bindTex(p, 'uP', gl.TEXTURE_2D, a.t); gl.uniform4f(p.u.uA, s.ex * (R.bright || 1) * (Foto.on ? Math.pow(2, Foto.ev) : 1), s.ref * (R.dark || 1) * (Foto.on ? Math.pow(2, Foto.ev) : 1), R.expoInit ? 1 - Math.exp(-dt * 1.6) : 1, s.lim || 4.2); gl.drawArrays(gl.TRIANGLES, 0, 3); R.exi = 1 - R.exi; R.expoInit = true;
  p = R.prog.up; gl.useProgram(p.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = R.chain.length - 1; i > 0; i--) { const c = R.chain[i], d = R.chain[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); bindTex(p, 'uT', gl.TEXTURE_2D, c.t); gl.uniform4f(p.u.uA, 1 / c.w, 1 / c.h, .8, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.BLEND);
  if (!R.ms && !Film.on && R.prog.aa) { R.aa = R.aa || target(R.w, R.h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT); p = R.prog.aa; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, R.aa.f); gl.viewport(0, 0, R.w, R.h); bindTex(p, 'uT', gl.TEXTURE_2D, pic.t); bindTex(p, 'uB', gl.TEXTURE_2D, R.chain[0].t); bindTex(p, 'uE', gl.TEXTURE_2D, R.ex[R.exi].t); gl.drawArrays(gl.TRIANGLES, 0, 3); pic = R.aa; }
  p = R.prog.final; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, gl.canvas.width, gl.canvas.height); bindTex(p, 'uT', gl.TEXTURE_2D, pic.t); bindTex(p, 'uB', gl.TEXTURE_2D, R.chain[0].t); bindTex(p, 'uE', gl.TEXTURE_2D, R.ex[R.exi].t); lookU(p, v); gl.uniform4f(p.u.uA, s.bloom / 3.2 * FX.amt('bloom', .35, 2.3), .22, (R.frame % 61) / 61, Film.on ? .42 : .22); gl.uniform3fv(p.u.uWB, s.wb); if (p.u.uSp) gl.uniform3f(p.u.uSp, .5, .5, .17 * (R.rush || 0) * (Film.zieht ? .35 : 1)); gl.uniform4f(p.u.uG, s.grade[0], s.grade[1], s.grade[2], R.fade || 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// step(name) is called before every part; it lets the page breathe and notes how far the start got
async function loadScene(step) {
  const gl = G.gl, base = R.q.small ? 'a/s/' : 'a/', im = n => loadImage(base + n + '.webp'); let h, b;
  await step('Licht'); R.light = await loadJSON('a/light.json'); R.sky = await loadJSON('a/sky.json');
  await step('Häuser'); [h, b] = await loadPack(Stadt.offen ? 'a/world.json' : 'a/world0.json'); R.atlas = h.atlas; await rest(); buildWorld(h, b); b = null; await rest();
  await step('Autos'); [h, b] = await loadPack('a/cars.json'); W.carInfo = h.cars; W.info = h.info; buildMeshes(h, b); b = null; await rest();
  await step('Straßen'); [h, b] = await loadPack('a/props.json'); W.propInfo = h.info; buildMeshes(h, b); buildImpostors([[9.551, 10.085], [8.142, 8.581], [8.067, 11.779], [7.180, 6.789], [12.900, 14.256], [2.649, 1.794]]); b = null; await rest();
  await step('Menschen'); [h, b] = await loadPack('a/people.json'); buildPeople(h, b); b = null; await rest();
  await step('Oberflächen'); await readyPrograms(['pack', 'pack1', 'up']); initTargets();
  const three = async (a, n, cols, size) => { const p = [await im(a[0]), await im(a[1]), await im(a[2])], r = packArray(p, n, cols, size); p.forEach(freeImage); await rest(); return r; };
  [R.FA, R.FB] = await three(['fa', 'fb', 'fc'], 32, 8, R.q.tex); [R.SA, R.SB] = await three(['sa', 'sb', 'sc'], 12, 4, R.q.stex);
  let p = await im('rooms'); R.rooms = tex2D(p, { mip: true }); freeImage(p); p = await im('lb'); R.LB = tex2D(p, { mip: true }); freeImage(p); await rest();
  p = [await im('la'), await im('lc')]; R.LA = packAlpha(p[0], p[1], [0, 0, 1, 1], R.q.small ? 1024 : 2048, R.q.small ? 512 : 1024, true); p.forEach(freeImage); await rest();
  await step('Schilder'); R.signT = buildSigns(R.q.small ? 1024 : 2048); buildSignMesh(); await rest();
  await step('Grafikprogramme'); await readyPrograms();
}
