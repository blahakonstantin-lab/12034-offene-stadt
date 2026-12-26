// Houses one can walk into: rooms behind the shop fronts of the promenade. The light in them is computed beforehand and lies in the corners of the meshes (sky, lamps A, lamps B).
'use strict';
const Haus = { state: 0, cut: [], here: null, near: null, beat: 0, fast: 0 }, HY = -409.8, HZ = .15; // line of the fronts, height of the pavement
// x middle of the front, w its width, d depth, c colour of walls and carpets, a b how bright the two groups of lamps make the floor by day and by night, name
const RAUM = {
  pizza: { icon: 'pizza', x: -50.84, w: 13.42, d: 12.4, name: 'Pizzeria Vulcano', c: [.40, .19, .085], cb: [1, .42, .12], tune: 'cafe', loud: .38 },
  mode: { icon: 'shirt', x: -37.595, w: 13.07, d: 12.4, name: 'Modehaus Lindqvist', c: [.55, .36, .32], a: [.19, .085], ca: [1, .84, .66], tune: 'welle', loud: .32 },
  buch: { icon: 'book', x: -24.73, w: 12.66, d: 12.4, name: 'Buchhandlung Äther', c: [.045, .095, .070], ca: [1, .74, .46], cb: [1, .55, .2] },
  hotel: { icon: 'bed', x: 138.62, w: 13.44, d: 15.4, name: 'Hotel Astoria Nova', c: [.026, .115, .115], cb: [1, .58, .18], tune: 'cafe', loud: .30 },
  club: { icon: 'note', x: 152.115, w: 13.55, d: 12.4, name: 'Club Nebel', c: [.020, .016, .040], a: [.030, .010], b: [.16, .040], tune: 'club', loud: 1 },
  spiel: { icon: 'game', x: 166.415, w: 15.05, d: 12, name: 'Spielhalle', c: [.045, .030, .130], a: [.060, .022], b: [.10, .038], cb: [.80, .45, 1], tune: 'spiel', loud: .5 },
  galerie: { icon: 'frame', x: 180.35, w: 12.82, d: 12.4, name: 'Galerie Neun', c: [.70, .70, .68], a: [.30, .13], ca: [1, .92, .82], cb: [.5, .7, 1] },
  cafe: { icon: 'cup', x: 191.605, w: 9.69, d: 11.9, name: 'Café Orbita', c: [.10, .17, .15], cb: [1, .55, .3], tune: 'cafe', loud: .42 },
  bank: { icon: 'bank', x: 255.74, w: 14.28, d: 17.3, wx: 3.2, name: 'Ringbank', c: [.030, .110, .080], a: [.17, .075], b: [.05, .040], ca: [1, .86, .66], cb: [1, .70, .34], tune: 'cafe', loud: .26 },
  markt: { icon: 'bag', x: 213.77, w: 15.26, d: 15.6, name: 'Frischemarkt', c: [.25, .50, .20], a: [.24, .11], ca: [1, .95, .86], cb: [.35, .85, 1], tune: 'welle', loud: .26 }
};
for (const k in RAUM) Object.assign(RAUM[k], { k, x0: RAUM[k].x - RAUM[k].w / 2, x1: RAUM[k].x + RAUM[k].w / 2, y1: HY + RAUM[k].d, open: 0 });
const HL = Object.values(RAUM), hausAt = (x, y, m = 0) => y < HY + .1 - m || y > HY + 19 + m ? null : HL.find(h => x > h.x0 - m - (h.wx && y > HY + 8.5 ? h.wx : 0) && x < h.x1 + m && y < h.y1 + m) || null;

// called while the city is being built: which corners of the old fronts have to move; carried out when the rooms are there
function hausPlan(j, buf) {
  const dv = new DataView(buf), top = HZ + 3.60; Haus.cut = []; for (const c of j.chunks) {
    if (Math.abs(c[3] - HY) > c[5] + 1) continue; const s = 1 / 32767; for (let q = c[0]; q < c[0] + c[1]; q += 4) {
      const o = q * 24; { let n = 0, hi = -1e9, lo = 1e9; for (let i = 0; i < 4; i++) { const p = o + i * 24, x = c[2] + dv.getInt16(p, true) * s * c[5], y = c[3] + dv.getInt16(p + 2, true) * s * c[5], z = c[4] + dv.getInt16(p + 4, true) * s * c[6]; hi = Math.max(hi, z); lo = Math.min(lo, z); if (Math.abs(x - 138.62) < 4.2 && y > -409.96 && y < -409.35) n++; } if (n === 4 && lo > 17.8 && hi > 19.4) { const d = new Uint8Array(buf.slice(o, o + 96)); for (let i = 1; i < 4; i++) d.set(d.subarray(0, 6), i * 24); Haus.cut.push([o, d]); continue; } } // the stepped gable of the hotel would hide the sea from the terrace
      let ok = true, z0 = 1e9, z1 = -1e9, x = 0; const Z = [], X = []; for (let i = 0; i < 4 && ok; i++) { const p = o + i * 24, y = c[3] + dv.getInt16(p + 2, true) * s * c[5]; if (Math.abs(y - HY) > .06) { ok = false; break; } X[i] = c[2] + dv.getInt16(p, true) * s * c[5]; Z[i] = c[4] + dv.getInt16(p + 4, true) * s * c[6]; x += X[i] / 4; z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]); }
      if (!ok || z0 > top - .1 || z1 > 5 || !HL.some(h => x > h.x0 && x < h.x1)) continue; const d = new Uint8Array(buf.slice(o, o + 96)), n = new DataView(d.buffer);
      if (z1 <= top + .02) for (let i = 1; i < 4; i++) d.set(d.subarray(0, 6), i * 24); else for (let i = 0; i < 4; i++) { if (Z[i] > top) continue; let h = -1; for (let k = 0; k < 4; k++) if (Z[k] > top && Math.abs(X[k] - X[i]) < .02) h = k; if (h < 0) continue; const t = (top - Z[i]) / (Z[h] - Z[i]); n.setInt16(i * 24 + 4, Math.round((top - c[4]) / c[6] / s), true); for (const f of [8, 10, 12, 14]) n.setUint16(i * 24 + f, Math.round(lerp(dv.getUint16(o + i * 24 + f, true), dv.getUint16(o + h * 24 + f, true), t)), true); }
      Haus.cut.push([o, d]);
    }
  }
}
const hausGap = p => p.z > 17.9 && p.z < 26 && Math.abs(p.x - 136.92) < 8.6 && Math.abs(p.y + 401.38) < 8.6 || p.z > 3 && p.z < 4.6 && Math.abs(p.y - HY + .1) < .25 && HL.some(q => p.x > q.x0 - .1 && p.x < q.x1 + .1); // awnings and hanging signs of the old shops
async function hausLoad() {
  if (Haus.state || Sea.state !== 2) return; Haus.state = 1;
  try {
    const [h, b] = await loadPack('a/haus.json'); await rest(30); if (R.lost) return; await roomLoad(); if (R.lost) return; buildMeshes(h, b, k => k.replace(/^cafe/, 'rcafe')); const gl = G.gl; gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, W.vbo); for (const [o, d] of Haus.cut) gl.bufferSubData(gl.ARRAY_BUFFER, o, d); Haus.cut = [];
    for (const k in RAUM) Object.assign(RAUM[k], h.info[k]); if (h.info.dach) Haus.lamp = h.info.dach.lamp; W.signs = W.signs.filter(s => !(Math.abs(s[1] - HY) < 1 && s[2] < 5 && HL.some(q => s[0] > q.x0 && s[0] < q.x1))); buildSignMesh();
    const wall = r => { r.innen = true; addRect(r); };
    for (const r of W.rects.slice()) for (const q of HL) if (Math.abs(r[1] - HY) < .3 && r[3] > HY + 5 && r[0] < q.x1 - .5 && r[2] > q.x0 + .5) { r[5] = 3.6; q.top = r[4]; q.rect = r.slice(0, 5); if (q.x0 - r[0] > .2) wall([r[0], r[1], q.x0, q.wx ? HY + 8.5 : r[3], 3.6]); if (r[2] - q.x1 > .2) wall([q.x1, r[1], r[2], r[3], 3.6]); if (r[3] - q.y1 > .04) wall([q.x0, q.y1, q.x1, r[3], 3.6]); } // the houses stand on their upper floors now
    for (const q of HL) { for (const r of q.box) wall([q.x + r[0], HY + r[1], q.x + r[2], HY + r[3], HZ + r[4]]); for (const r of q.cir) addCirc(q.x + r[0], HY + r[1], r[2]); Areas.unshift({ x0: q.x0, x1: q.x1, y0: HY, y1: q.y1, name: q.name }); if (q.wx) Areas.unshift({ x0: q.x0 - q.wx, x1: q.x0 + .1, y0: HY + 8.5, y1: q.y1, name: q.name }); }
    Grounds.unshift((x, y) => y > HY && y < HY + 19 && hausAt(x, y) ? HZ + .02 : undefined); bankInit(); Haus.state = 2; R.shKey = ''; R.cubeInit = false; for (const k in Light) Light[k].haus = false;
  } catch (e) { console.warn('haus', e); Haus.state = 3; }
}
// people and things standing in a room take their light from the ground map: write the brightness of the room into it
function hausLight() {
  const L = R.L; if (!L || L.haus || Haus.state !== 2) return; L.haus = true; const gl = G.gl, S0 = R.q.small ? 1024 : 2048, k = S0 / 1200, n2 = R.preset === 2 ? 1 : 0; gl.bindTexture(gl.TEXTURE_2D, L.gnd);
  for (const q of HL) { const x0 = Math.ceil((q.x0 - (q.wx || 0) + .6 + 600) * k), x1 = Math.floor((q.x1 - .6 + 600) * k), y0 = Math.ceil((HY + .9 + 600) * k), y1 = Math.floor((q.y1 - .3 + 600) * k), n = (x1 - x0) * (y1 - y0); if (n <= 0) continue; const [ca, cb] = lampC(q), A = (q.a || LAMP)[n2] * 1.7 * (q.k === 'bank' ? Coup.dim : 1), B = q.b ? q.b[n2] * .8 : 0, s = shN([0, -.6, .8]), e = [0, 1, 2].map(i => Math.round(255 * Math.sqrt(clamp((ca[i] * A + cb[i] * B + s[i] * .10) / R.li.gnd, 0, 1)))), d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) d.set([...e, 255], i * 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x1 - x0, y1 - y0, gl.RGBA, gl.UNSIGNED_BYTE, d); } gl.generateMipmap(gl.TEXTURE_2D);
}
// ---------------------------------------------------------------- drawing
const shN = n => [0, 1, 2].map(i => { const h = R.li.sh, v = k => h[k * 3 + i]; return Math.max(0, v(0) * .282095 + v(1) * .488603 * n[1] + v(2) * .488603 * n[2] + v(3) * .488603 * n[0] + v(4) * 1.092548 * n[0] * n[1] + v(5) * 1.092548 * n[1] * n[2] + v(6) * .315392 * (3 * n[2] * n[2] - 1) + v(7) * 1.092548 * n[0] * n[2] + v(8) * .546274 * (n[0] * n[0] - n[1] * n[1])); });
const LAMP = [.13, .062], lampC = q => [q.ca || [1, .78, .52], q.k === 'bank' && Coup.laut ? [1.3 * (.35 + .65 * Math.max(0, Math.sin(S.time * 7))), .05, .03] : q === RAUM.club ? [[1, .22, .75], [.25, .55, 1], [.75, .30, 1], [1, .40, .22]][Math.floor(Haus.beat / 8) % 4] : q.cb || [1, .3, .6]];
function roomU(P, q) { // light of one room
  const gl = G.gl, u = P.u, n = R.preset === 2 ? 1 : 0, s = shN([0, -.6, .8]), sun = R.li.sunE, b = Math.max(0, R.sun[2]) * .11, ls = q.ls || [1, 1, 1], mf = q.mf || ls, A = q.a || LAMP, fa = A[n] / Math.max(1e-5, mf[1]), club = q === RAUM.club, dim = q.dim === undefined ? 1 : q.dim, a = fa * ls[1] * dim, g = (q.b ? q.b[n] / Math.max(1e-5, mf[2]) : fa) * ls[2] * (q.dimB === undefined ? 1 : q.dimB) * (club ? .55 + .75 * Math.exp(-(Haus.beat % 1) * 3.2) : 1), [ca, cb] = lampC(q);
  gl.uniform3f(u.uRmD, (s[0] * .82 + sun[0] * b) * ls[0], (s[1] * .82 + sun[1] * b) * ls[0], (s[2] * .82 + sun[2] * b) * ls[0]); gl.uniform3f(u.uRmA, ca[0] * a, ca[1] * a, ca[2] * a); gl.uniform3f(u.uRmB, cb[0] * g, cb[1] * g, cb[2] * g); gl.uniform1f(u.uRmS, Haus.here === q || q.hier ? 1 : .22); gl.uniform1f(u.uBeat, Haus.beat); if (u.uDim) gl.uniform1f(u.uDim, dim); if (u.uKab) gl.uniform4f(u.uKab, ...(q.sonne || [0, 0, 0, 0]));
  if (q.k === 'bank' && Coup.s > 1) { const L = coupLicht(); gl.uniform1i(u.uSpN, L.n); if (L.n) { gl.uniform4fv(u.uSpP, L.P); gl.uniform4fv(u.uSpD, L.D); gl.uniform3fv(u.uSpC, L.C); } gl.uniform4f(u.uBall, 0, 0, 0, 0); } else if (club && q.spots) { const L = beams(); gl.uniform1i(u.uSpN, 6); gl.uniform4fv(u.uSpP, L.P); gl.uniform4fv(u.uSpD, L.D); gl.uniform3fv(u.uSpC, L.C); gl.uniform4f(u.uBall, q.x + q.ball[0], HY + q.ball[1], HZ + q.ball[2], [1.6, 2, .30][R.preset]); } else { gl.uniform1i(u.uSpN, 0); gl.uniform4f(u.uBall, 0, 0, 0, 0); }
}
const hueC = h => [0, 1, 2].map(i => clamp(Math.abs(((h + [0, 2 / 3, 1 / 3][i]) % 1) * 6 - 3) - 1, 0, 1)), Beam = { P: new Float32Array(24), D: new Float32Array(24), C: new Float32Array(18), t: -1 };
function beams() { // six moving heads above the dance floor: they turn with the music and change colour every eight beats
  if (Beam.t === R.time) return Beam; Beam.t = R.time; const q = RAUM.club, b = Haus.beat, k = [5, 6, .85][R.preset], part = Math.floor(b / 16) % 3; for (let i = 0; i < 6; i++) {
    const s = q.spots[i], p = [q.x + s[0], HY + s[1], HZ + s[2]], ph = b * .3927 + i * 1.0472, r = 1.2 + 1.5 * (.5 + .5 * Math.sin(b * .19 + i * .8)), t = part === 1 ? [q.x + q.floor[0] + Math.sin(b * .7854 + (i % 3)) * 2.6, HY + q.floor[1] + (i < 3 ? 1.4 : -1.4)] : part === 2 ? [q.x + s[0] * .8 + Math.sin(ph) * 1.2, HY + q.floor[1] + (i < 3 ? 2.8 : -2.8) * Math.cos(b * .3927)] : [q.x + q.floor[0] + Math.cos(ph) * r, HY + q.floor[1] + Math.sin(ph) * r], d = norm3([t[0] - p[0], t[1] - p[1], HZ - p[2]]), c = hueC((Math.floor(b / 8) * .37 + (i % 2) * .5 + (i % 3) * .08) % 1), on = part === 1 ? .35 + .9 * ((Math.floor(b * 2) + i) % 3 === 0) : 1;
    Beam.P.set([...p, 0], i * 4); Beam.D.set([...d, .945], i * 4); Beam.C.set(c.map(v => (v * .92 + .08) * k * on), i * 3); }
  return Beam;
}
function hausGlow(cam, add) { // the beams themselves, visible in the haze
  coupGlow(cam, add);
  if (Haus.state === 2 && !R.space && R.preset === 2 && Haus.lamp && Math.hypot(cam[0] - DACH.x, cam[1] - DACH.y) < 420) { const near = Math.hypot(cam[0] - DACH.x, cam[1] - DACH.y, cam[2] - DACH.z - 2) < 60; for (const p of Haus.lamp) add(DACH.x + p[0], DACH.y + p[1], DACH.z + p[2] - .07, near ? .34 : .7, [.10, .066, .030]); }
  const q = RAUM.club; if (Haus.state !== 2 || R.space || !q.spots || !hausInView(cam) || Math.hypot(cam[0] - q.x, cam[1] - HY - 6) > 32) return; const L = beams(), k = [.045, .045, .075][R.preset]; for (let i = 0; i < 6; i++) { const len = L.P[i * 4 + 2] / Math.max(.3, -L.D[i * 4 + 2]); for (let j = 0; j < 36; j++) { const t = .08 + j / 35 * (len - .1), f = k * .10 * (1 - .55 * t / len) / (.5 + t * .35); add(L.P[i * 4] + L.D[i * 4] * t, L.P[i * 4 + 1] + L.D[i * 4 + 1] * t, L.P[i * 4 + 2] + L.D[i * 4 + 2] * t, .09 + t * .17, [0, 1, 2].map(c => L.C[i * 3 + c] * f), 2); } }
}
const KROOM = {}; for (const k in RAUM) KROOM[k] = { kind: 0, room: RAUM[k] }; const KDOOR = { kind: 0, alpha: .13 }, I9 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const GOLD = [1, .62, .16]; function dachQueue(P, cam, shadow, cube) { const d = Math.hypot(cam[0] - DACH.x, cam[1] - DACH.y, cam[2] - DACH.z); if (d > (shadow ? 90 : cube ? 260 : 2600) || !boxIn(P, DACH.x, DACH.y, DACH.z + 2.2, 8.6, 8.6, 2.6)) return; put(TP, I9, DACH.x, DACH.y, DACH.z, 1, GOLD, 1); queue('dach' + (cube || d > 170 ? 2 : shadow || d > 46 ? 1 : 0), TP, 0, 1, KD); }
function hausQueue(P, cam, shadow, cube) {
  if (Haus.state === 2 && !R.space) { dachQueue(P, cam, shadow, cube); if (!cube) coupDinge(shadow); }
  if (Haus.state !== 2 || R.space || !hausInView(cam)) return; for (const q of HL) {
    const dx = Math.max(0, Math.abs(cam[0] - q.x) - q.w / 2), dy = cam[1] > HY ? 0 : HY - cam[1], d = Math.hypot(dx, dy, Math.max(0, cam[2] - 3)); if (d > (shadow ? 60 : 900) || !boxIn(P, q.x - (q.wx || 0) / 2, HY + q.d / 2, 2, (q.w + (q.wx || 0)) / 2 + .3, q.d / 2 + .5, 2.4)) continue; const here = Haus.here === q; if (Haus.here && !here && !cube && !shadow && cam[1] > HY + .3 && dx > 3) continue;
    put(TP, I9, q.x, HY, HZ, 1, q.c, .55 + .08 * Math.sin(R.time * 9) + .05 * Math.sin(R.time * 23)); queue((q.k === 'cafe' ? 'rcafe' : q.k) + (cube ? here ? 1 : 2 : shadow ? 1 : here || d < 7 ? 0 : d < 60 ? 1 : 2), TP, 0, 1, KROOM[q.k]); if (q.k === 'bank' && !shadow && (!cube || here)) bankQueue(P, cam, shadow, cube, d); if (d < 70 && q.door && !cube) for (const s of [-1, 1]) { put(TP, I9, q.x + q.door[0] + s * (q.door[1] / 4 + q.open * (q.door[1] / 2 - .06)), HY + .12, HZ, 1, WHITE, 0); TP[0] = s; TP[5] = s; queue('htuer0', TP, 0, 1, KDOOR); }
  }
}
const hausInView = c => c[1] < HY + .5 || !!Haus.here;
function hausMen(cam) { if (Haus.state !== 2 || R.space || !hausInView(cam)) return; for (const q of HL) { if (!q.men || q.k === 'bank' && Coup.s || Math.hypot(Math.max(0, Math.abs(cam[0] - q.x) - q.w / 2), Math.max(0, HY - cam[1]), cam[2] - 2) > 34) continue; for (const m of q.men) { const x = q.x + m[0], y = HY + m[1]; Men.drivers.push({ x, y, z: HZ + m[2], rot: carRot(m[3], 0, 0), h: m[3], kind: m[4], seed: m[5], hs: 1, li: q.k === 'club' ? 3 : LI, clip: m[6] > 4 ? Men.tanz + m[4] * 4 + m[6] - 5 - m[4] * 5 : m[6], ph: m[6] > 5 ? (Haus.beat / 4 + Math.floor(m[5] * 4) / 4) % 1 : (R.time * (m[6] === 1 ? .15 : m[6] === 4 ? .12 : .30) + m[5]) % 1 }); } } }
function hausStep(dt) {
  if (Haus.state !== 2) return; hausLight(); coupStep(dt); { const T = TUNES.club, c = Snd.ctx, d = 60 / T.bpm / 4, live = c && Radio.st === T && Radio.on && c.state === 'running'; Haus.beat = Math.max(0, live ? (Radio.step - (Radio.t - c.currentTime) / d) / 4 : Haus.beat + dt * T.bpm / 60) || 0; } const w = !R.space && S.mode === 'walk' && !S.deck && S.z < 3 ? hausAt(S.x, S.y) : null; if (w !== Haus.here) { Haus.here = w; R.expoFast = 1; }
  if (!R.space && S.mode === 'walk' && S.roof && !S.air && !S.deck) { const x = S.x - DACH.x, y = S.y - DACH.y; if (Math.abs(x) < 8 && Math.abs(y) < 8 && S.z > 17.5 && S.z < 20) { S.roof = S.fall = false; S.chute = 0; S.deck = { c: DACH, d: DECKS.dach, x, y, z: S.z - DACH.z, h: 0 }; hud(); } } // landed on the terrace
  if (R.space || Math.abs(S.y - HY) > 60) return; for (const q of HL) { if (!q.door) continue; const x = q.x + q.door[0], on = !q.zu && [S].concat(Net.men || []).some(o => (o !== S || S.mode === 'walk') && Math.abs(o.x - x) < 2.1 && Math.abs(o.y - HY) < 2.9), o = q.open; q.open = clamp(q.open + (on ? dt * 1.9 : -dt * 1.3), 0, 1); if (on && !o && q.open) sndDoor && sndSlide(); }
}
function sndSlide() { if (!Snd.ctx) return; const c = Snd.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = Snd.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1500, t + .45); f.Q.value = 1.5; g.gain.setValueAtTime(.0005, t); g.gain.linearRampToValueAtTime(.055, t + .1); g.gain.linearRampToValueAtTime(.0005, t + .55); s.connect(f); f.connect(g); g.connect(Snd.out); s.start(t, Math.random(), .6); }
// ---------------------------------------------------------------- music in the rooms, played by the radio
const TUNES = {
  club: { name: 'club', bpm: 124, vol: 1.5, play(n, t, d) {
    const bar = Math.floor(n / 16) % 32, s = n % 16, root = [33, 33, 29, 31][Math.floor(bar / 2) % 4], ch = [[57, 60, 64, 67], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 66]][Math.floor(bar / 2) % 4], calm = bar >= 28;
    if (!calm && s % 4 === 0) rKick(t, .62, 170); if (s % 4 === 2) rHiss(t, .06, calm ? .06 : .14, 7000); if (bar >= 4 && (s === 4 || s === 12)) { rHiss(t, .13, .26, 1500, .8); rHiss(t + .012, .10, .18, 1900, .8); } if (bar >= 8 && s % 2 === 1) rHiss(t, .025, .045, 9000);
    if (s % 4 !== 0) rNote(rHz(root + (s % 8 === 7 ? 12 : s === 14 ? 7 : 0)), t, d * .9, .16, 'sawtooth', 900, { end: 200, q: 5 }); if (bar >= 8 && [0, 3, 6, 10, 13].includes(s)) for (const m of ch) rNote(rHz(m), t, .16, .026, 'sawtooth', 2600, { end: 500, dec: 1, echo: .55 });
    if (bar >= 16) rNote(rHz(ch[(n * 3) % 4] + 12 + (n % 7 === 0 ? 12 : 0)), t, d * .8, .020, 'square', 3400, { end: 900, echo: .5 }); if (calm && s === 0) for (const m of ch) rNote(rHz(m + 12), t, d * 16, .022, 'sawtooth', 500 + (bar - 28) * 700, { a: .1, end: 900 + (bar - 28) * 900 });
  } },
  spiel: { name: 'spiel', bpm: 138, vol: .9, play(n, t, d) {
    const bar = Math.floor(n / 16) % 16, s = n % 16, root = [48, 45, 41, 43, 48, 52, 41, 43][bar % 8], M = [[0, 4, 7, 12, 7, 4, 7, 12], [0, 3, 7, 12, 15, 12, 7, 3], [0, 4, 7, 11, 12, 11, 7, 4], [0, 4, 7, 10, 12, 10, 7, 4]][bar % 4], L = [[72, 0, 76, 0, 79, 79, 0, 76], [81, 0, 79, 0, 76, 0, 72, 0], [77, 0, 81, 84, 0, 81, 77, 0], [79, 0, 83, 0, 86, 83, 79, 74]][bar % 4];
    if (s % 2 === 0) rNote(rHz(root + M[s / 2] + 12), t, d * .9, .030, 'square', 5200); if (s % 4 === 0) rNote(rHz(root - 12), t, d * 2.6, .085, 'triangle', 1400); if (bar >= 4 && s % 2 === 0 && L[s / 2]) rNote(rHz(L[s / 2]), t, d * 1.7, .034, 'square', 6000, { wob: 14, echo: .3 }); if (s % 8 === 4) rHiss(t, .07, .12, 3200); else if (s % 4 === 0) rHiss(t, .03, .06, 1000, 1);
  } },
  cafe: { name: 'cafe', bpm: 84, vol: 1.45, swing: .14, play: (...a) => strandbar(...a) }, welle: { name: 'welle', bpm: 98, vol: 1.35, play: (...a) => palmenwelle(...a) }
};
function hausTune() { // which room is heard, how loud, how muffled by the wall
  if (Haus.state !== 2 || R.space || S.mode !== 'walk' || S.roof || Extra.on === 'klavier' || S.z > 40) return null; if (Coup.s > 2 && (Coup.s === 7 || Haus.here === BANK)) return { q: { k: 'coup', tune: 'coup' }, v: Coup.s === 7 ? .55 : .42, cut: Extra.on ? 900 : 9000 }; let b = null; for (const q of HL) { if (!q.tune) continue; const h = Haus.here === q, d = h ? 0 : Haus.here ? 99 : Math.hypot(Math.max(0, Math.abs(S.x - q.x) - q.w / 2), S.y - HY); if (d > 26) continue; const v = q.loud * (h ? 1 : (q.open * .35 + .22) * (1 - d / 26) ** 2); if (!b || v > b.v) b = { q, v, cut: h ? 9000 : 260 + q.open * 1500 }; } return b;
}
