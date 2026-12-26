// Airfield of Goldfelden on the big island: runway 18/36, apron, timber pavilion with the ticket counter, tower, hangar. The flight from the city lands here.
'use strict';
const GF = { state: 0, vao: null, n: 0, da: false }, GZ = 10, GPAV = { x: 1143, y: 1075 }, GTREP = { x: GSTAND.x + 2.02, y: GSTAND.y - 13.1 };
const GFLAECH = [[936, 480, 984, 1700], [984, 988, 1030, 1012], [984, 1168, 1030, 1192], [1030, 970, 1112, 1210], [1112, 1030, 1180, 1120]]; // runway, two links, apron, forecourt
const aufGold = (x, y) => Insel.on && x > 936 && x < 1180 && y > 480 && y < 1700 && GFLAECH.some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]), goldBahn = (x, y) => Math.abs(x - 960) < 24 && y > 480 && y < 1700;
const goldHart = (x, y, m = 0) => x > 930 && x < 1190 && y > 470 && y < 1710 && GFLAECH.some(r => x > r[0] - m && x < r[2] + m && y > r[1] - m && y < r[3] + m) || Math.abs(x - 1158) < 21.6 + m && Math.abs(y - 1200) < 24.6 + m || Math.hypot(x - 1136, y - 1131) < 2.4 + m, goldWiese = (x, y) => x > 904 && x < 1196 && y > 436 && y < 1746; // paved, or lawn of the field
const goldNah = (x, y, r) => Insel.on && Math.hypot(Math.max(0, Math.abs(x - 1060) - 130), Math.max(0, Math.abs(y - 1090) - 620)) < r;
GF.list = [{ m: 'gpav', x: GPAV.x, y: GPAV.y, h: 0, lod: [48, 170], rad: 19, hgt: 8 }, { m: 'gtower', x: 1136, y: 1131, h: 0, lod: [40, 150], rad: 5, hgt: 16 }, { m: 'gsack', x: 1007, y: 1090, h: .7, lod: [60], rad: 3, hgt: 7 }, { m: 'hangar', x: 1158, y: 1200, h: -Math.PI / 2, lod: [170], rad: 34, hgt: 16 }, { m: 'cart', x: 1046, y: 1024, h: .5, lod: [60], rad: 9, hgt: 3 }];
for (let y = 480; y <= 1700; y += 61) for (const s of [-1, 1]) GF.list.push({ m: 'rwl', x: 960 + s * 25.2, y, h: 0, rad: .4, hgt: 1, far: 420, licht: true });
async function goldLoad() {
  if (GF.state) return; GF.state = 1;
  try {
    const [h, b] = await loadPack('a/gold.json'); await rest(30); if (R.lost) return; buildMeshes(h, b); const f = [], ix = []; GFLAECH.forEach((r, i) => { for (const [x, y] of [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]) f.push(x, y, GZ, 0, 0, 1, 6); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const gl = G.gl, v = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(f), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); gl.bindVertexArray(null); GF.vao = v; GF.n = ix.length;
    Grounds.unshift((x, y) => aufGold(x, y) ? GZ : undefined); const T = GZ + 14, R4 = (x0, y0, x1, y1, z) => addRect([x0, y0, x1, y1, GZ + (z || 14)]), p = GPAV;
    for (const y of [-13.2, -4.6, 4.6, 13.2]) addCirc(p.x, p.y + y, .32); R4(p.x + .70, p.y - 4.5, p.x + 1.10, p.y + 4.5, 3.2); R4(p.x - 2.2, p.y - 2.45, p.x - 1.28, p.y + 2.45, 1.4); for (const [x, y] of [[-4.6, 8.9], [-4.6, -8.9], [3.9, 8.9], [3.9, -8.9]]) R4(p.x + x - .28, p.y + y - 1.3, p.x + x + .28, p.y + y + 1.3, .9); for (const [x, y] of [[-6, 14.6], [-6, -14.6], [6, 14.6], [6, -14.6], [-6, 5.1], [-6, -5.1]]) R4(p.x + x - .4, p.y + y - 1.07, p.x + x + .4, p.y + y + 1.07, 1.2); R4(p.x + 4, p.y - 6.3, p.x + 5.1, p.y - 3.5, 1.5);
    R4(1134, 1129, 1138, 1133, 12); R4(1178.4, 1176, 1179.6, 1224, 14); R4(1137, 1175.4, 1179, 1176.6, 9); R4(1137, 1223.4, 1179, 1224.6, 9); addCirc(1007, 1090, .4); GF.tr = [GTREP.x, GTREP.y - .8, GTREP.x + 5.1, GTREP.y + .8, -99]; addRect(GF.tr); GF.state = 2; R.shKey = ''; tafelLoad(); if (Hub.on && Hub.tab === 'map') bigDraw();
  } catch (e) { console.warn('goldfeld', e); GF.state = 3; }
}
function goldGround(vp, cam, P) { // paved areas, drawn with the ground of the airport
  if (GF.state !== 2 || !Insel.on || R.space || !goldNah(cam[0], cam[1], 5200 * Math.max(.6, R.q.far)) || !boxIn(P, 1058, 1090, GZ, 124, 612, 2)) return; const gl = G.gl, p = R.prog.isle; if (!p) return; commonU(p, vp, cam); bindTex(p, 'uDec', gl.TEXTURE_2D, Port.dec); gl.enable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); gl.bindVertexArray(GF.vao); gl.drawElements(gl.TRIANGLES, GF.n, gl.UNSIGNED_SHORT, 0); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindVertexArray(null); R.stats.draws++;
}
function goldQueue(P, cam, shadow, cube) {
  if (GF.state !== 2 || !Insel.on || R.space || !goldNah(cam[0], cam[1], 2600)) return; const far = shadow ? 130 : cube ? 160 : 2600 * Math.min(1, R.q.far * 1.1), k = R.q.far * (shadow && R.q.small ? .3 : 1);
  for (const q of GF.list) { const d = Math.max(0, Math.hypot(q.x - cam[0], q.y - cam[1]) - q.rad); if (d > Math.min(far, q.far || 1e9) || q.licht && (shadow || cube) || !boxIn(P, q.x, q.y, GZ + q.hgt / 2, q.rad, q.rad, q.hgt / 2 + 1)) continue; let l = 0; if (q.lod) while (l < q.lod.length && d > q.lod[l] * k) l++; put(TP, q.rot || (q.rot = carRot(q.h, 0, 0)), q.x, q.y, GZ, 1, PAINT[8], 0); queue(q.m + (q.lod ? cube || shadow && R.q.small ? q.lod.length : l : ''), TP, 0, 1, KPORT); }
  if (goldTreppe()) { const d = Math.hypot(GTREP.x - cam[0], GTREP.y - cam[1]); if (d < 500) { put(TP, carRot(0, 0, 0), GTREP.x, GTREP.y, GZ, 1, LIVERY[1], 0); queue('gtreppe' + (cube ? 2 : d < 25 * k ? 0 : d < 90 * k ? 1 : 2), TP, 0, 1, KPORT); } }
}
const goldJet = () => { const c = Planes.find(p => p.spot && p.spot.x === -5.25 && p.plane === PLANES.jet); return c && Math.hypot(c.x - GSTAND.x, c.y - GSTAND.y) < 2 && c !== S.car && c.v === 0 ? c : null; };
const goldTreppe = () => { const k = FL.k; return !!goldJet() && (!k || FL.c !== goldJet() || k.ph === 'board' || k.ph === 'an'); }; // the stairs stand there when the doors are open
function goldGlow(cam, add) { if (GF.state !== 2 || !Insel.on || R.preset !== 2 || !goldNah(cam[0], cam[1], 2400)) return; for (const q of GF.list) if (q.licht) { const d = Math.hypot(q.x - cam[0], q.y - cam[1]); if (d < 2400) add(q.x, q.y, GZ + .5, 1.3 + d * .006, [.16, .14, .10]); } }
const GMEN = [[-1.05, -1.0, .01, Math.PI / 2, 1, .57, 1], [-1.0, 1.1, .01, Math.PI / 2, 2, .33, 1], [-4.6, 8.6, -.44, Math.PI / 2, 0, .72, 4], [3.9, -8.4, -.44, -Math.PI / 2, 2, .18, 4], [3.9, -9.4, -.44, -Math.PI / 2, 0, .91, 4], [2.6, 3.2, .01, -1.2, 1, .08, 1]];
function goldMen(cam) {
  if (GF.state !== 2 || !Insel.on || R.space || !goldNah(cam[0], cam[1], 60)) return; const t = R.time, add = (x, y, z, h, kind, seed, clip, li) => { if (Math.hypot(x - cam[0], y - cam[1]) < 80) Men.drivers.push({ x, y, z: GZ + z, rot: carRot(h, 0, 0), h, kind, seed, hs: 1, li, clip: clip === 4 ? lehnClip(kind) : clip, ph: (t * (clip === 1 ? .15 : .07) + seed) % 1 }); };
  for (const m of GMEN) add(GPAV.x + m[0], GPAV.y + m[1], m[2], m[3], m[4], m[5], m[6], LI); if (goldTreppe()) add(GTREP.x + 6.4, GTREP.y + 1.5, .01, -2.3, 0, .44, 1);
}
function goldStep() {
  if (!Insel.on) return; if (Port.state !== 2) return; if (!GF.da) { GF.da = true; const L = [[1124, 1190], [1124, 1210]]; Planes.filter(p => p.gold).forEach((c, i) => { if (c !== S.car && c.x > 9e4) { Object.assign(c, { x: L[i][0], y: L[i][1], z: GZ, h: Math.PI / 2, rot: null }); c.spot = { x: c.x, y: c.y, h: c.h, z: GZ }; } }); }
  const c = Planes.find(p => p.spot && p.spot.x === -5.25 && p.plane === PLANES.jet); if (GF.tr) GF.tr[4] = goldTreppe() ? GZ + 3 : -99; if (!c || FL.k || c === S.car || c.v || c.air) return; const hier = Math.hypot(c.x - GSTAND.x, c.y - GSTAND.y) < 2, dort = Math.hypot(c.x - c.spot.x, c.y - c.spot.y) < 2; // one jet has two homes: it waits where the player is
  if (dort && Math.hypot(S.x - GSTAND.x, S.y - GSTAND.y) < 1000) { Object.assign(c, { x: GSTAND.x, y: GSTAND.y, h: GSTAND.h, z: GZ, fly: 0, gate: false, rot: null }); R.shKey = ''; } else if (hier && Math.hypot(S.x, S.y + 985) < 1000) { Object.assign(c, { ...c.spot, z: 0, fly: 0, gate: true, rot: null }); R.shKey = ''; }
}
Acts.unshift(() => {
  if (GF.state !== 2 || !Insel.on || S.mode !== 'walk' || R.space || S.deck || !goldNah(S.x, S.y, 20)) return null; const T = FL.ticket, z = T && flugNach(T.z), mein = z && z.von === 'gold' ? z : null, x = S.x - GPAV.x, y = S.y - GPAV.y;
  if (x > -4.2 && x < -2 && Math.abs(y) < 2.9) return { icon: 'plane', t: mein ? 'Deine Bordkarte' : 'Flugticket kaufen', n: mein ? z.nr + ', ' + z.name : 'Zurück in die Stadt', f: () => tickOpen('gold') };
  if (goldTreppe() && Math.hypot(S.x - GTREP.x - 5.9, S.y - GTREP.y) < 1.9) return mein ? { icon: 'plane', t: 'An Bord gehen', n: z.nr + ', Platz ' + T.s, f: () => flugRein(z, false) } : { icon: 'lock', t: 'Flug nach 12034', n: 'Nur mit Ticket', f: () => { sndBuzz(); toast('Tickets gibt es am Schalter im Holzpavillon', 4); } };
  return null;
});
function goldOnPlan(x, C, s) { if (!Insel.on) return; x.fillStyle = C.house; for (const r of GFLAECH.slice(1)) x.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); x.fillStyle = C.rail; x.fillRect(936, 480, 48, 1220); x.fillStyle = '#fff'; for (let y = 540; y < 1660; y += 100) x.fillRect(958, y, 4, 50); x.fillStyle = C.tower; x.fillRect(1136, 1058, 14, 34); x.fillRect(1137, 1176, 42, 48); }
