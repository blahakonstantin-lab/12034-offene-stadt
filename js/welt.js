// The round world: a country with coasts on all sides, islands, sea around it. Whoever goes on and on comes back from the other side.
'use strict';
const WELT = { w: 48000, h: 24000, rund: 0, isles: [[-9500, -7500, 1000], [7800, -9200, 1400], [15500, -15000, 800], [-16500, -15500, 1600], [2500, -18500, 1100]] };
// the same curves as in the shader (S_FAR): southern coast, northern coast, ends in the east and west
const coastS = x => { const k = sstep(1300, 3200, Math.abs(x)); return -519.9 + k * (620 * Math.sin(x * .00041 + 1.1) + 380 * Math.sin(x * .00097 + 2.3) + 120 * Math.sin(x * .0031 + .7) - 160); }, coastN = x => 15000 + 900 * Math.sin(x * .00037 + .4) + 420 * Math.sin(x * .0011 + 2) + 130 * Math.sin(x * .0034), coastE = y => 17000 + 1100 * Math.sin(y * .00043 + .6) + 400 * Math.sin(y * .0012 + 1.9);
const isleR = (q, a) => q[2] * (1 + .16 * Math.sin(a * 3 + q[0]) + .09 * Math.sin(a * 5 + q[1]));
function isleD(x, y) { let d = Math.min(y - coastS(x), coastN(x) - y, coastE(y) - Math.abs(x)); for (const q of WELT.isles) { const u = x - q[0], v = y - q[1]; if (Math.abs(u) < 2400 && Math.abs(v) < 2400) d = Math.max(d, isleR(q, Math.atan2(v, u)) - Math.hypot(u, v)); } return d; } // above zero on land
const farOut = (x, y) => x > 1400 || x < -1400 || y > 1600 || y < -3600;
function weltWrap(c) {
  if (!isFinite(c.x + c.y)) { c.x = 0; c.y = -700; } const a = Math.floor((c.x + WELT.h) / WELT.w), b = Math.floor((c.y + WELT.h) / WELT.w); if (!a && !b) return; const dx = a * WELT.w, dy = b * WELT.w; c.x -= dx; c.y -= dy; if (Math.abs(dx) + Math.abs(dy) < 1e6) for (const p of Sp.puffs) { p.x -= dx; p.y -= dy; } Sea.trail.length = 0; R.shKey = ''; Job.route = null;
  if (c === S.car || c === S) { WELT.rund += Math.min(1e6, Math.abs(a) + Math.abs(b)); if (S.time > (WELT.t || 0)) { WELT.t = S.time + 9; toast(WELT.rund < 2 ? 'Einmal um die ganze Welt! Von der anderen Seite geht es zurück zur Stadt.' : kronen(WELT.rund) + ' Runden um die Welt', 4); } }
}
const ISLEN = ['Palmeninsel', 'Schildkröteninsel', 'Feuerinsel', 'Nebelinsel', 'Muschelinsel'];
function weltName(x, y) { for (let i = 0; i < 5; i++) if (Math.hypot(x - WELT.isles[i][0], y - WELT.isles[i][1]) < WELT.isles[i][2] * 1.35) return ISLEN[i]; const d = isleD(x, y); return d > 900 ? 'Hinterland' : d > -500 ? 'Küste' : 'Offenes Meer'; }
// the whole country on the plan
let landP = null; function weltPlan(x, C) {
  if (!landP) { landP = new Path2D(); const P = []; for (let q = -18500; q <= 18500; q += 200) if (Math.abs(q) < coastE(coastS(q))) P.push([q, coastS(q)]); for (let q = P[P.length - 1][1]; q < 15600; q += 250) if (q < coastN(coastE(q))) P.push([coastE(q), q]); for (let q = 18500; q >= -18500; q -= 200) if (Math.abs(q) < coastE(coastN(q))) P.push([q, coastN(q)]); for (let q = P[P.length - 1][1]; q > -2600; q -= 250) if (q > coastS(-coastE(q))) P.push([-coastE(q), q]); P.forEach((p, i) => i ? landP.lineTo(p[0], p[1]) : landP.moveTo(p[0], p[1])); landP.closePath(); for (const q of WELT.isles) for (let i = 0; i <= 72; i++) { const a = i / 72 * 6.2832, r = isleR(q, a), X = q[0] + Math.cos(a) * r, Y = q[1] + Math.sin(a) * r; i ? landP.lineTo(X, Y) : landP.moveTo(X, Y); } }
  x.fillStyle = C.far; x.fill(landP); x.strokeStyle = C.sand; x.lineWidth = 60; x.save(); x.stroke(landP); x.restore();
}
// boats keep off the far coasts
function coastPush(p, r, push) { if (Math.abs(p.x) < 1300 && p.y < 3000) return false; const d = isleD(p.x, p.y); if (d < -r) return true; const e = 6, gx = isleD(p.x + e, p.y) - isleD(p.x - e, p.y), gy = isleD(p.x, p.y + e) - isleD(p.x, p.y - e), l = Math.hypot(gx, gy) || 1; push(-gx / l, -gy / l, Math.min(40, d + r)); return true; }

// ---------------------------------------------------------------- very fast: bang, white ring, glowing air, numbers
const TEMPO = [[343, 'Überschall! Hast du den Knall gehört?'], [1389, '5000 km/h'], [11180, 'Fluchtgeschwindigkeit! So schnell verlassen Raketen die Erde'], [1e6, '3,6 Millionen km/h'], [29979245.8, 'Zehn Prozent der Lichtgeschwindigkeit'], [299792458, 'Lichtgeschwindigkeit! Schneller war noch niemand']];
function tempoText(v) { const k = v * 3.6; return k < 1e6 ? kronen(k) : v < 29979245.8 ? (k / 1e6).toLocaleString('de-AT', { maximumFractionDigits: k < 1e7 ? 2 : 1 }) + ' Mio.' : (v / 299792458).toLocaleString('de-AT', { maximumFractionDigits: 2 }); }
const tempoUnit = v => v < 29979245.8 ? 'km/h' : 'mal so schnell wie Licht';
function tempoStep(c, z) { // every threshold counts once per run
  const v = Math.abs(c.v), n = TEMPO.findIndex(q => v < q[0]), l = n < 0 ? TEMPO.length : n; if (c.tl === undefined || l < c.tl) { if (c.tl === undefined || v < 250) c.tl = l; return; } if (l > c.tl) { c.tl = l; toast(TEMPO[l - 1][1], 3); if (l === 1) { sndBang(15); S.shake = .35; } else sndBoost(); const f = fwdOf(c.h), r = [f[1], -f[0]]; if (R.prog.puff && l < 4) for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, p = [Math.cos(a) * r[0], Math.cos(a) * r[1], Math.sin(a)]; puff([c.x + p[0] * 1.5 + f[0] * v * .02, c.y + p[1] * 1.5 + f[1] * v * .02, z + .8 + p[2] * 1.5], [p[0] * 16 + f[0] * v * .97, p[1] * 16 + f[1] * v * .97, p[2] * 16], .5, 2.6, .55, .5, [1.4, 1.42, 1.45]); } }
}
// the air in front of the nose begins to glow
function tempoGlow(add) { const c = S.car; if (!c || !S.cam || Math.abs(c.v) < (c.boat ? 430 : 900)) return; const v = Math.abs(c.v), k = (c.boat ? .35 * sstep(430, 850, v) : sstep(900, 4200, v)) * [7, 10, .8][R.preset], f = fwdOf(c.h), z = (c.z || 0) + (c.fly || 0) + .7, fl = .85 + .15 * Math.sin(S.time * 90); for (let i = 0; i < 9; i++) { const t = i / 8, w = 1 - t; add(c.x + f[0] * (3.4 - t * 7), c.y + f[1] * (3.4 - t * 7), z, (1.1 + t * 1.5) * fl, [k * (.30 + .7 * w * w), k * (.11 + .45 * w * w * w), k * (.05 + .35 * w * w * w)]); } }
// the rocket car is so fast that it skims over the water; too slow, and it takes off by itself
function skimStep(c) {
  const wet = farOut(c.x, c.y) ? isleD(c.x, c.y) <= 0 : c.y < -523 && !Lands.some(f => f(c.x, c.y)); if (!wet) { c.skim = c.v > 55 && c.y < -380 || farOut(c.x, c.y); if (farOut(c.x, c.y) && S.mode === 'drive') { const v1 = c.v; c.z = 2; takeOff(); c.v = v1; c.vz = 20; c.lift = 2.5; } return; } c.skim = true; const v = Math.abs(c.v), f = fwdOf(c.h), r = [f[1], -f[0]];
  if (R.prog.puff) for (let i = 0; i < 2; i++) for (const q of [-1, 1]) puff([c.x + r[0] * q * .9 - f[0] * (1 + i), c.y + r[1] * q * .9 - f[1] * (1 + i), SEA + .1], [r[0] * q * (5 + Math.min(v, 300) * .05) + f[0] * v * .8, r[1] * q * (5 + Math.min(v, 300) * .05) + f[1] * v * .8, 2.5 + Math.min(v, 300) * .02], .3, 1.9, .7, .5, [1.45, 1.5, 1.52]);
  const s = Math.min(v * .5, 900) + 40, land = farOut(c.x, c.y) && (isleD(c.x + f[0] * s, c.y + f[1] * s) > -30 || isleD(c.x, c.y) > -60); if (land && !S.fading) { const v1 = c.v; c.z = SEA + 2; takeOff(); c.v = v1; c.vz = 24; c.lift = 2.5; toast('Land voraus, es hebt ab', 3); return; }
  if (v < 45 && !S.fading) { c.z = SEA + .5; takeOff(); toast('Zu langsam fürs Wasser, jetzt fliegt es', 3); }
}
Grounds.unshift((x, y) => S.car && S.car.skim && y < -523 && !Lands.some(f => f(x, y)) ? SEA + .06 : undefined);
