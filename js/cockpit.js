// First person view inside a vehicle: left hand drive cabin, steering wheel, live curved display, head-up display.
'use strict';
const Cock = { eye: [-.36, 0, 0], cv: null, cx: null, tex: null, scr: null, hud: null, n: 0, k: 1 };
const KIN = { kind: 0, alpha: .10 }, TALL = new Set(['van', 'box', 'bus', 'feu', 'amb']); // no bonnet in front of the driver
const CABIN = [ // leather, decor (0 walnut, 1 brushed metal, 2 carbon, 3 ash), headliner, thread, light line
  { hide: [.200, .102, .052], dec: 0, roof: [.36, .345, .32], thr: [.46, .33, .20], amb: [1, .58, .25] },
  { hide: [.030, .030, .032], dec: 1, roof: [.060, .060, .063], thr: [.50, .50, .50], amb: [.45, .72, 1] },
  { hide: [.390, .345, .280], dec: 3, roof: [.44, .425, .395], thr: [.20, .15, .10], amb: [1, .80, .52] },
  { hide: [.135, .017, .013], dec: 2, roof: [.036, .036, .038], thr: [.42, .04, .03], amb: [1, .14, .07] },
  { hide: [.082, .088, .098], dec: 0, roof: [.30, .30, .295], thr: [.50, .47, .42], amb: [1, .66, .34] }
];

function cockInit() {
  const gl = G.gl, k = Cock.k = TOUCH ? .75 : 1, c = document.createElement('canvas'); c.width = 1536 * k; c.height = 256 * k; Cock.cv = c; Cock.cx = c.getContext('2d', { willReadFrequently: true }); Cock.cx.setTransform(k, 0, 0, k, 0, 0); Cock.cx.fillStyle = '#000'; Cock.cx.fillRect(0, 0, 1536, 256); Cock.tex = tex2D(c, { mip: false });
  const vao = f => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(f), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); gl.bindVertexArray(null); return { v, n: f.length / 5 }; };
  // the image follows the bend of the glass (same curve as in the model)
  const f = [], t = 11 * Math.PI / 180, n = 36; for (let i = 0; i <= n; i++) { const s = lerp(-.576, .176, i / n), y = .748 - .42 * Math.max(0, s + .17) ** 2; for (const q of [-1, 1]) f.push(s, y + q * .063 * Math.sin(t) - .0084 * Math.cos(t), -.2030 + q * .063 * Math.cos(t), i / n, (1 - q) / 2); } Cock.scr = vao(f);
  const g = []; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.push(-.36 + a * .062, 1.52, -.088 + b * .0375, (345 + a * 150) / 1536, (128 - b * 90.7) / 256); Cock.hud = vao(g);
}

// place of the cabin in the world
function cabinAt(c) {
  const inf = W.carInfo[c.glide ? 'sport' : c.model], m = c.rot, o = [0, 1, 2].map(i => inf.eye[i] - Cock.eye[i]), z = (c.z || 0) + (c.dz || 0) + (c.fly || 0);
  if (c.cab === undefined) c.cab = c.glide ? c.col % 5 : c.model === 'sport' ? [3, 1, 0][c.col % 3] : TALL.has(c.model) ? 1 : c.model === 'lim' ? 2 : Math.floor(Math.random() * 5);
  return { m, th: CABIN[c.cab], open: inf.open ? 1 : 0, tall: TALL.has(c.model), col: PAINT[c.col % PAINT.length], org: [c.x + m[0] * o[0] + m[1] * o[1] + m[2] * o[2], c.y + m[3] * o[0] + m[4] * o[1] + m[5] * o[2], z + m[6] * o[0] + m[7] * o[1] + m[8] * o[2]] };
}
function cabinQueue(q, steer, st, bare) {
  const t = Cars.tmp, m = q.m, o = q.org; put(t, m, o[0], o[1], o[2], 1, q.col, st); if (!bare) queue('ck_in', t, 0, 1, KIN);
  const s = W.info.steer, a = (steer || 0) * 2.6, ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(s.t), sn = Math.sin(s.t), r = [ca, 0, -sa, sn * sa, ct, sn * ca, ct * sa, -sn, ct * ca], w = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) w.push(m[i * 3] * r[j] + m[i * 3 + 1] * r[3 + j] + m[i * 3 + 2] * r[6 + j]);
  put(t, w, o[0] + m[0] * s.c[0] + m[1] * s.c[1] + m[2] * s.c[2], o[1] + m[3] * s.c[0] + m[4] * s.c[1] + m[5] * s.c[2], o[2] + m[6] * s.c[0] + m[7] * s.c[1] + m[8] * s.c[2], 1, WHITE, 0); queue('ck_wheel', t, 0, 1, KIN);
}

// draws the interior of car c. part 2 sun shadows, 0 opaque, 1 glass
function cockDraw(c, v, asp, part, steer) {
  const gl = G.gl, q = cabinAt(c), m = q.m, org = q.org, t = Cars.tmp;
  if (part === 2) {
    const l = R.sun, r = norm3(cross3([0, 0, 1], l)), u = cross3(l, r), e = [.0, -.05, -.25], w = [0, 1, 2].map(i => org[i] + m[i * 3] * e[0] + m[i * 3 + 1] * e[1] + m[i * 3 + 2] * e[2]); R.cabM = M4.mul(M4.ortho(1.75, 1.75, -4, 4), M4.view(w, r, u, [-l[0], -l[1], -l[2]])); if (R.li.sunE[0] <= 0) return;
    clearQ(); cabinQueue(q, steer, 0, q.open); if (!q.open) { put(t, m, org[0], org[1], org[2], 1, WHITE, 0); queue('ck_mir', t, 0, 1, KIN); } flushQ(); const p = R.prog.shProp; gl.bindFramebuffer(gl.FRAMEBUFFER, R.shC.f); gl.viewport(0, 0, 1024, 1024); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, R.cabM); bindTex(p, 'uLA', gl.TEXTURE_2D, R.LA); drawQueue(p, 0); gl.disable(gl.POLYGON_OFFSET_FILL); return;
  }
  const vp = M4.mul(M4.persp(v.fovy, asp, .035, 40), M4.view(v.p, v.r, v.u, v.f)); clearQ();
  if (!part) {
    cabinQueue(q, steer, c.state || 0); flushQ(); let p = R.prog.cabin; commonU(p, vp, v.p); bindTex(p, 'uShC', gl.TEXTURE_2D, R.shC.t); gl.uniformMatrix4fv(p.u.uCabM, false, R.cabM);
    gl.uniform3f(p.u.uCX, m[0], m[3], m[6]); gl.uniform3f(p.u.uCY, m[1], m[4], m[7]); gl.uniform3f(p.u.uCZ, m[2], m[5], m[8]); gl.uniform3fv(p.u.uCO, org); gl.uniform3fv(p.u.uHide, q.th.hide); gl.uniform3fv(p.u.uRoof, q.th.roof); gl.uniform3fv(p.u.uThr, q.th.thr); gl.uniform3fv(p.u.uAmbC, q.th.amb); gl.uniform1f(p.u.uDec, q.th.dec); if (p.u.uIn) gl.uniform1f(p.u.uIn, 0); gl.uniform1f(p.u.uOpen, q.open);
    gl.enable(gl.CULL_FACE); drawQueue(p, 0);
    clearQ(); put(t, m, org[0], org[1], org[2], 1, q.col, c.state || 0); queue('ck_mir', t, 0, 1, KIN); if (!q.tall) queue('ck_out', t, 0, 1, KIN); flushQ(); p = R.prog.prop; commonU(p, vp, v.p); gl.uniform1f(p.u.uIn, 0); gl.uniform1f(p.u.uOpen, q.open); drawQueue(p, 0); gl.uniform1f(p.u.uOpen, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); cockQuad(Cock.scr, vp, m, org, [.80, 1.05, .050, .62, .40][R.preset]); gl.disable(gl.BLEND);
  } else {
    put(t, m, org[0], org[1], org[2], 1, WHITE, 0); queue('ck_glass', t, 0, 1, KIN, c.dmg && c.dmg.ck && c.dmg.ck.n ? c.dmg.ck : null); flushQ(); const p = R.prog.glass; commonU(p, vp, v.p); gl.uniform1f(p.u.uIn, 0); gl.uniform1f(p.u.uOpen, q.open); gl.disable(gl.CULL_FACE); R.uo = q.open; drawQueue(p, 1); R.uo = 0; gl.uniform1f(p.u.uOpen, 0);
    gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE); cockQuad(Cock.hud, vp, m, org, [1.3, 1.8, .070, 1.1, .7][R.preset]); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST);
  }
}
function cockQuad(q, vp, m, org, l) { const gl = G.gl, p = R.prog.screen; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, vp); gl.uniform3f(p.u.uA, m[0], m[1], m[2]); gl.uniform3f(p.u.uB, m[3], m[4], m[5]); gl.uniform3f(p.u.uC, m[6], m[7], m[8]); gl.uniform3fv(p.u.uO, org); gl.uniform1f(p.u.uL, l); bindTex(p, 'uT', gl.TEXTURE_2D, Cock.tex); gl.disable(gl.CULL_FACE); gl.bindVertexArray(q.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, q.n); gl.bindVertexArray(null); }

// speed, gear, range, route: drawn on a canvas about ten times a second. Left part behind the wheel, right part in the middle of the car
function cockScreen(o) {
  const x = Cock.cx, F = 'T, "Arial Narrow", sans-serif', txt = (s, X, Y, f, c, a) => { x.font = f + ' ' + F; x.fillStyle = c; x.textAlign = a || 'left'; x.fillText(s, X, Y); }; x.fillStyle = '#000'; x.fillRect(0, 0, 1536, 256); x.textBaseline = 'alphabetic';
  txt(String(Math.round(o.kmh)), 345, 172, '800 176px', '#f4f7f6', 'center'); txt('km/h', 345, 214, '500 32px', '#8d9da0', 'center');
  // power to the right, recuperation to the left
  x.lineCap = 'round'; x.lineWidth = 7; const arc = (a, b, c) => { x.strokeStyle = c; x.beginPath(); x.moveTo(345 + a * 250, 34); x.lineTo(345 + b * 250, 34); x.stroke(); }; arc(-.6, 1, '#1d282b'); const w = clamp(o.power, -1, 1); if (Math.abs(w) > .02) arc(0, w < 0 ? w * .6 : w, w < 0 ? '#5fd0a8' : '#ff6a45');
  ['P', 'R', 'N', 'D'].forEach((g, i) => txt(g, 62, 74 + i * 46, '600 40px', g === o.gear ? '#ff6a45' : '#48565a', 'center'));
  x.strokeStyle = '#8d9da0'; x.lineWidth = 3; x.strokeRect(560, 84, 62, 28); x.fillStyle = '#8d9da0'; x.fillRect(625, 92, 5, 12); x.fillStyle = '#5fd0a8'; x.fillRect(565, 89, 52 * o.charge, 18); txt(Math.round(o.charge * 520) + ' km', 560, 156, '600 36px', '#dfe6e4'); txt(o.temp, 560, 206, '500 32px', '#8d9da0');
  if (o.map) { x.save(); x.beginPath(); x.roundRect ? x.roundRect(738, 8, 790, 240, 16) : x.rect(738, 8, 790, 240); x.clip(); o.map(x, 738, 8, 790, 240); x.fillStyle = 'rgba(6,9,12,.82)'; x.fillRect(738, 196, 790, 52); x.restore(); }
  x.font = '500 32px ' + F; x.fillStyle = '#eef3f1'; x.textAlign = 'left'; x.fillText(o.street || '', 760, 233, 470); if (o.goal) txt(o.goal, 1506, 233, '600 34px', '#ff8a6b', 'right'); x.fillStyle = 'rgba(6,9,12,.72)'; x.fillRect(1412, 8, 116, 46); txt(o.clock, 1470, 43, '600 32px', '#eef3f1', 'center');
  const gl = G.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, Cock.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, Cock.cv);
}
