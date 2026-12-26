// Pedestrians: skinned drawing and behaviour.
'use strict';
const Men = { list: [], seats: [], kinds: ['man', 'woman', 'lady'], buf: null, n: 0, data: new Float32Array(16 * 700), rnd: rng(31) };

function buildPeople(j, buf) {
  const gl = G.gl, [vbo, ibo] = splitPack(buf, Object.values(j.men).flatMap(m => m.lod), 20);
  Men.buf = gl.createBuffer(); Men.mesh = {}; Men.info = j.men;
  for (const k in j.men) Men.mesh[k] = j.men[k].lod.map(m => {
    const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); const at = (i, c, t, n, o) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, t, n, 20, m.v + o); };
    at(0, 4, gl.SHORT, true, 0); at(2, 4, gl.UNSIGNED_BYTE, true, 8); at(3, 4, gl.UNSIGNED_BYTE, true, 12); at(8, 4, gl.UNSIGNED_BYTE, true, 16);
    for (let i = 4; i < 8; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bindVertexArray(null); return { v, i: m.i, c: m.c, s: m.s };
  });
  const b = j.bones, w = b.b * 3, d = new Float32Array(buf, b.o, w * b.rows * 4); Men.bone = d; Men.row = w * 4; Men.sit = Men.kinds.map((k, i) => { const o = (i * 5 + 3) * 32 * w * 4 + 36, e = [0, .085, i ? 1.595 : 1.70]; return [0, 1, 2].map(r => d[o + r * 4] * e[0] + d[o + r * 4 + 1] * e[1] + d[o + r * 4 + 2] * e[2] + d[o + r * 4 + 3]); });
  Moto.ride = j.ride || null; Men.tanz = j.tanz || 0; Men.lehn = j.lehn || 0; Men.schwimm = j.schwimm || 0; Men.gelenk = j.gelenk; R.bones = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, R.bones); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, b.rows, 0, gl.RGBA, gl.FLOAT, d); texParams(gl.TEXTURE_2D, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE);
}

// walking line around a block; q = position along the ring (0..4 sides)
function blockRing(i, j, off) { const a = XR[i] + HW[XT[i]] + off, b = XR[i + 1] - HW[XT[i + 1]] - off, c = YR[j] + HW[YT[j]] + off, d = YR[j + 1] - HW[YT[j + 1]] - off; return [[a, c], [b, c], [b, d], [a, d]]; }
function manSpawn(m, px, py, first) {
  const r = Men.rnd; m.beach = false;
  if (py < -365 && py > -540 && r() < .6) for (let k = 0; k < 24; k++) { // strolling along the boardwalk and at the edge of the water
    const x = px + (r() - .5) * 240, q = r(), y = q < .38 ? -456.2 + (r() - .5) * 2.6 : q < .58 ? -451 + (r() - .5) * 1.4 : -511 + (r() - .5) * 6, d = Math.hypot(x - px, y - py); if (Math.abs(x) > 470 || Math.abs(x) < 9 || d > 135 || d < (first ? 5 : 45) || y < -500 && x > MAR.x0 - 4 && x < MAR.x1 + 4) continue;
    const s = Math.sign(x), lo = s > 0 ? 9 : y < -500 && x > MAR.x1 ? MAR.x1 + 2 : -474, hi = s > 0 ? 474 : y < -500 && x < MAR.x0 ? MAR.x0 - 2 : -9, a = clamp(x - 50 - r() * 60, lo, hi), b = clamp(x + 50 + r() * 60, lo, hi), e = r() < .5 ? 0 : 2, w = y < -500 ? 1.6 : .7; Object.assign(m, { beach: true, x, y, i: 0, j: 0, e, dir: 1, off: 1, ring: [[a, y], [b, y], [b, y - w], [a, y - w]], mode: 'walk', h: 0, dodge: 0, wait: 0, stop: 0, ph: r(), cross: null, zz: undefined }); aim(m); m.h = Math.atan2(-(m.tx - x), m.ty - y); return true;
  }
  for (let k = 0; k < 40; k++) {
    const i = Math.floor(r() * 8), j = Math.floor(r() * 8), e = Math.floor(r() * 4), dir = r() < .5 ? 1 : -1, sw = SWK[[YT[j], XT[i + 1], YT[j + 1], XT[i]][e]], off = clamp(sw * .5 + r() * .7, 1.55, sw - .9), ring = blockRing(i, j, off), a = ring[e], b = ring[(e + 1) % 4], t = r(), x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), d = Math.hypot(x - px, y - py);
    if (d > 135 || d < (first ? 5 : 62)) continue; if (i === 2 && (e === 0 || e === 2) && Math.abs(x + 190) < 1) continue;
    Object.assign(m, { x, y, i, j, e, dir, off, ring, mode: 'walk', h: 0, dodge: 0, wait: 0, stop: 0, ph: r(), cross: null }); aim(m); m.h = Math.atan2(-(m.tx - x), m.ty - y); return true;
  }
  return false;
}
function aim(m) { const k = m.dir > 0 ? (m.e + 1) % 4 : m.e, p = m.ring[k]; m.tx = p[0]; m.ty = p[1]; m.corner = k; }
function peopleInit(px, py, n) {
  const r = Men.rnd; Men.list = [];
  for (let k = 0; k < n; k++) { const m = { kind: k % 5 < 2 ? 0 : k % 5 < 4 ? 1 : 2, seed: r(), hs: .94 + r() * .12, sp: 1.15 + r() * .5 }; if (manSpawn(m, px, py, true)) Men.list.push(m); }
  // guests at the cafe tables
  Men.seats = []; const g = W.inst.cafe.list, q = rng(9);
  for (const c of g) for (const s of [-1, 1]) { if (q() > .42) continue; const a = c.r + Math.PI / 2 * (s - 1) + .35 * s, x = c.x - Math.sin(a) * .60, y = c.y + Math.cos(a) * .60; Men.seats.push({ x, y, z: c.z - .43, h: a + Math.PI, kind: Math.floor(q() * 3), seed: q(), hs: 1, clip: 4, ph: q() }); }
  for (const c of W.inst.lounger.list) { if (q() > (R.q.small ? .30 : .42)) continue; Men.seats.push({ x: c.x - Math.sin(c.r) * .55, y: c.y + Math.cos(c.r) * .55, z: c.z - .58, gz: c.z, h: c.r + (q() - .5) * .3, kind: Math.floor(q() * 3), seed: q(), hs: 1, clip: 4, ph: q() }); }
  if (Sea.state === 2) for (const [x, k] of [[-.42, 1], [.34, 0]]) Men.seats.push({ x: PIER.x + x, y: PIER.y1 + .32, z: PIER.z - .88, gz: PIER.z, h: Math.PI + x * .3, kind: k, seed: q(), hs: 1, clip: 4, ph: q() }); // two friends at the end of the jetty
}
// neighbour block reached over the zebra at a corner: corner index -> two possible crossings [di, dj, new corner]
const CROSS = [[[-1, 0, 1], [0, -1, 3]], [[1, 0, 0], [0, -1, 2]], [[1, 0, 3], [0, 1, 1]], [[-1, 0, 2], [0, 1, 0]]];
function peopleStep(dt, px, py, cars, onFoot) {
  const now = R.time % 7200, r = Men.rnd; for (const m of Men.seats) m.ph = (m.ph + dt * .055) % 1; if (cityDist(px, py) > 170) return; if (S.mode !== 'title' && Men.list.length < R.q.men && (Men.f = (Men.f || 0) - dt) < 0) { Men.f = .15; const m = { kind: Math.floor(r() * 3), seed: r(), hs: .94 + r() * .12, sp: 1.15 + r() * .5 }; if (manSpawn(m, px, py, false)) Men.list.push(m); }
  for (const m of Men.list) {
    const dp = Math.hypot(m.x - px, m.y - py); if (dp > 150) { manSpawn(m, px, py, false); continue; }
    let sp = m.sp, clip = 0;
    if (m.stop > 0) { m.stop -= dt; sp = 0; clip = 1; }
    if (m.mode === 'wait') {
      sp = 0; clip = 1; m.wait += dt; const c = m.cross, ok = c.id < 0 ? !cars.some(q => Math.hypot(q.x - c.mx, q.y - c.my) < 6 + Math.abs(q.v || 0) * 2.6) : phaseOf(c.id, now) === 0 && phaseOf(c.id ^ 128, now) === 2 && !cars.some(q => Math.abs(q.v) > 1 && Math.hypot(q.x - c.mx, q.y - c.my) < 7);
      m.h += angDiff(Math.atan2(-(c.x - m.x), c.y - m.y), m.h) * (1 - Math.exp(-4 * dt)); if (ok && m.wait > .6) { m.mode = 'cross'; m.tx = c.x; m.ty = c.y; } else if (m.wait > 32) { m.mode = 'walk'; m.e = m.dir > 0 ? m.corner : (m.corner + 3) % 4; aim(m); }
    }
    const dx = m.tx - m.x, dy = m.ty - m.y, d = Math.hypot(dx, dy);
    if (m.mode !== 'wait' && sp > 0) {
      if (d < .35) {
        if (m.mode === 'cross') { const c = m.cross; m.i = c.i; m.j = c.j; m.ring = blockRing(m.i, m.j, m.off); m.mode = 'walk'; m.e = m.dir > 0 ? c.k : (c.k + 3) % 4; aim(m); m.x = m.ring[c.k][0]; m.y = m.ring[c.k][1]; }
        else {
          const o = CROSS[m.corner][r() < .5 ? 0 : 1], ni = m.i + o[0], nj = m.j + o[1];
          if (!m.beach && r() < .45 && ni >= 0 && nj >= 0 && ni < 8 && nj < 8) { const q = blockRing(ni, nj, m.off)[o[2]], ax = o[0] !== 0 ? 0 : 128, nx = o[0] < 0 ? m.i : o[0] > 0 ? m.i + 1 : (m.corner === 1 || m.corner === 2 ? m.i + 1 : m.i), ny = o[1] < 0 ? m.j : o[1] > 0 ? m.j + 1 : (m.corner >= 2 ? m.j + 1 : m.j); m.cross = { x: q[0], y: q[1], mx: (q[0] + m.x) / 2, my: (q[1] + m.y) / 2, i: ni, j: nj, k: o[2], id: hasLight(nx, ny) ? ny * 9 + nx + ax : -1 }; m.mode = 'wait'; m.wait = 0; }
          else { m.e = m.dir > 0 ? m.corner : (m.corner + 3) % 4; aim(m); if (r() < (m.beach ? .4 : .12)) m.stop = 3 + r() * 6; }
        }
      } else {
        let hx = dx / d, hy = dy / d; if (m.mode === 'cross') sp *= 1.12;
        // step aside for the player and for cars that come too close
        let ox = 0, oy = 0; const away = (x, y, rad, k) => { const ex = m.x - x, ey = m.y - y, q = Math.hypot(ex, ey); if (q < rad && q > .01) { const s = (rad - q) / rad * k; ox += ex / q * s; oy += ey / q * s; } };
        if (onFoot) away(px, py, 1.5, 1.6); if (dp < 70) for (const c of cars) { const v = Math.abs(c.v || 0); if (v > 1.5 && Math.abs(c.x - m.x) < 16 && Math.abs(c.y - m.y) < 16) { const f = fwdOf(c.h), rx = m.x - c.x, ry = m.y - c.y, al = rx * f[0] + ry * f[1], lt = rx * f[1] - ry * f[0]; if (al > -1 && al < v * 1.1 + 4 && Math.abs(lt) < 2.1) { const s = lt >= 0 ? 1 : -1; ox += f[1] * s * 4.2; oy -= f[0] * s * 4.2; m.panic = .7; } } }
        m.panic = Math.max(0, (m.panic || 0) - dt); if (m.panic > 0) { sp = 4.4; clip = 2; }
        const vx = hx * sp + ox, vy = hy * sp + oy, v = Math.hypot(vx, vy) || 1, vm = Math.min(v, m.panic > 0 ? 5 : sp * 1.3); m.x += vx / v * vm * dt; m.y += vy / v * vm * dt; m.h += angDiff(Math.atan2(-vx, vy), m.h) * (1 - Math.exp(-7 * dt)); sp = vm;
      }
    }
    m.clip = clip; const inf = Men.info[Men.kinds[m.kind]]; m.ph = (m.ph + (clip === 1 ? dt * .16 : clip === 2 ? sp / inf.run * dt : sp / (inf.walk * m.hs) * dt)) % 1; m.z = groundZ(m.x, m.y); m.zz = lerp(m.zz === undefined ? m.z : m.zz, m.z, 1 - Math.exp(-14 * dt));
  }
}
// nobody gets hurt: anyone touched by a car is moved out of its way
function peopleClear(c) { if (Math.abs(c.v || 0) < .5) return; const f = fwdOf(c.h), i = W.carInfo[c.model]; for (const m of Men.list) { const rx = m.x - c.x, ry = m.y - c.y, al = rx * f[0] + ry * f[1], lt = rx * f[1] - ry * f[0]; if (al < i.hl + .5 && al > i.back - .3 && Math.abs(lt) < i.hw + .45) { const s = (lt >= 0 ? 1 : -1) * (i.hw + .5) - lt; m.x += f[1] * s; m.y -= f[0] * s; m.panic = .8; } } }

let LI = 10; // light of the lamps on people in rooms, at night
R.drawMen = (P, vp, fr, cam, shadow, nur) => { // nur: only these, on board of an aircraft
  if (!Men.mesh) return; const gl = G.gl, bins = {}, max = shadow ? 60 : 130, add = (m, driver) => { if (m.ghost && !shadow) return; const d = Math.hypot(m.x - cam[0], m.y - cam[1]); if (d > max || Show.on && !m.show && Math.hypot(m.x - Show.spot.x, m.y - Show.spot.y) < 14 || !boxIn(fr, m.x, m.y, 1 + (m.zz !== undefined ? m.zz : m.z || 0), 1, 1, 1.4)) return; const l = shadow ? (d < 25 ? 1 : 2) : d < (m.sitzt ? 2.4 : 9) * R.q.far ? 0 : d < (m.sitzt ? 9 : 32) * R.q.far ? 1 : 2, k = m.kind * 3 + l; (bins[k] = bins[k] || []).push(m); };
  if (nur) nur.forEach(m => add(m)); else { Men.list.forEach(m => add(m)); Men.seats.forEach(m => add(m)); if (Men.drivers) Men.drivers.forEach(m => add(m)); Net.men.forEach(m => add(m)); } let n = 0; const D = Men.data, runs = [];
  for (const k in bins) { const a = n; for (const m of bins[k]) { if (n >= 700) break; rows(D, n * 16, m.x, m.y, m.zz !== undefined ? m.zz : m.z, m.h, 1, [(m.ph || 0) * 32, m.seed, (m.clip || 0) + m.kind * 5], m.hs + (m.li && R.preset === 2 ? m.li * 10 : 0)); if (m.rot) for (let q = 0; q < 9; q++) D[n * 16 + Math.floor(q / 3) * 4 + q % 3] = m.rot[q]; n++; } runs.push([+k, a, n - a]); }
  if (!n) return; if (shadow) { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, vp); bindTex(P, 'uBones', gl.TEXTURE_2D, R.bones); } else { commonU(P, vp, cam); if (P.u.uIn) gl.uniform1f(P.u.uIn, nur ? FL.hell : 0); if (nur && P.u.uMisc) gl.uniform4f(P.u.uMisc, R.time % 7200, R.pix, 0, -1); if (P.u.uKind) gl.uniform1i(P.u.uKind, 0); } gl.uniform2f(P.u.uBS, 48, 32); gl.disable(gl.CULL_FACE);
  gl.bindBuffer(gl.ARRAY_BUFFER, Men.buf); gl.bufferData(gl.ARRAY_BUFFER, D.subarray(0, n * 16), gl.STREAM_DRAW);
  for (const [k, a, c] of runs) { const m = Men.mesh[Men.kinds[Math.floor(k / 3)]][k % 3]; gl.bindVertexArray(m.v); gl.bindBuffer(gl.ARRAY_BUFFER, Men.buf); for (let i = 0; i < 4; i++) gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 64, a * 64 + i * 16); gl.uniform1f(P.u.uS, m.s); gl.drawElementsInstanced(gl.TRIANGLES, m.c, gl.UNSIGNED_SHORT, m.i, c); R.stats.draws++; R.stats.tris += m.c / 3 * c; }
};
