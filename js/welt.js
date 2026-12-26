// The round world: a country with coasts on all sides, islands, sea around it. Whoever goes on and on comes back from the other side.
'use strict';
const WELT = { w: 48000, h: 24000, rund: 0, isles: [[-9500, -7500, 1000], [7800, -9200, 1400], [15500, -15000, 800], [-16500, -15500, 1600], [2500, -18500, 1100]] };
const isleR = (q, a) => q[2] * (1 + .16 * Math.sin(a * 3 + q[0]) + .09 * Math.sin(a * 5 + q[1]));
function isleD(x, y) { let d = -1e4; for (const q of WELT.isles) { const u = x - q[0], v = y - q[1]; if (Math.abs(u) < 2400 && Math.abs(v) < 2400) d = Math.max(d, isleR(q, Math.atan2(v, u)) - Math.hypot(u, v)); } return d; } // small islands far out, above zero on land
const wetAt = (x, y) => farOut(x, y) ? isleD(x, y) <= 0 : (y < -523 || cityOut(x, y)) && !Lands.some(f => f(x, y)); // open water
const farOut = (x, y) => !R.space && (x > 3060 || x < -5110 || y > 6130 || y < -2040 && (Math.abs(x) > 1400 || y < -3600)); // beyond the big island and its water; the stations and the moon stand somewhere else
function weltWrap(c) {
  if (!isFinite(c.x + c.y)) { c.x = 0; c.y = -700; } const a = Math.floor((c.x + WELT.h) / WELT.w), b = Math.floor((c.y + WELT.h) / WELT.w); if (!a && !b) return; const dx = a * WELT.w, dy = b * WELT.w; c.x -= dx; c.y -= dy; if (Math.abs(dx) + Math.abs(dy) < 1e6) for (const p of Sp.puffs) { p.x -= dx; p.y -= dy; } Sea.trail.length = 0; R.shKey = ''; Job.route = null;
  if (c === S.car || c === S) { WELT.rund += Math.min(1e6, Math.abs(a) + Math.abs(b)); if (S.time > (WELT.t || 0)) { WELT.t = S.time + 9; toast(WELT.rund < 2 ? 'Einmal um die ganze Welt! Von der anderen Seite geht es zurück zur Stadt.' : kronen(WELT.rund) + ' Runden um die Welt', 4); } }
}
const ISLEN = ['Palmeninsel', 'Schildkröteninsel', 'Feuerinsel', 'Nebelinsel', 'Muschelinsel'];
function weltName(x, y) { for (let i = 0; i < 5; i++) if (Math.hypot(x - WELT.isles[i][0], y - WELT.isles[i][1]) < WELT.isles[i][2] * 1.35) return ISLEN[i]; return isleD(x, y) > -500 ? 'Küste' : 'Offenes Meer'; }
// boats keep off the far coasts
function coastPush(p, r, push) { const d = isleD(p.x, p.y); if (d < -r) return true; const e = 6, gx = isleD(p.x + e, p.y) - isleD(p.x - e, p.y), gy = isleD(p.x, p.y + e) - isleD(p.x, p.y - e), l = Math.hypot(gx, gy) || 1; push(-gx / l, -gy / l, Math.min(40, d + r)); return true; }

// ---------------------------------------------------------------- very fast: bang, white ring, glowing air, numbers
const TEMPO = [[343, 'Überschall! Hast du den Knall gehört?'], [1389, '5000 km/h'], [11180, 'Fluchtgeschwindigkeit! So schnell verlassen Raketen die Erde'], [1e6, '3,6 Millionen km/h'], [29979245.8, 'Zehn Prozent der Lichtgeschwindigkeit'], [299792458, 'Lichtgeschwindigkeit! Schneller war noch niemand']];
function tempoText(v) { const k = v * 3.6; return k < 1e6 ? kronen(k) : v < 29979245.8 ? (k / 1e6).toLocaleString('de-AT', { maximumFractionDigits: k < 1e7 ? 2 : 1 }) + ' Mio.' : (v / 299792458).toLocaleString('de-AT', { maximumFractionDigits: 2 }); }
const tempoUnit = v => v < 29979245.8 ? 'km/h' : 'mal so schnell wie Licht';
function tempoStep(c, z) { // every threshold counts once per run
  const v = Math.abs(c.v), n = TEMPO.findIndex(q => v < q[0]), l = n < 0 ? TEMPO.length : n; if (c.tl === undefined || l < c.tl) { if (c.tl === undefined || v < 250) c.tl = l; return; } if (l > c.tl) { c.tl = l; toast(TEMPO[l - 1][1], 3); if (l === 1) { sndBang(15); S.shake = .35; } else sndBoost(); const f = fwdOf(c.h), r = [f[1], -f[0]]; if (R.prog.puff && l < 4) for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, p = [Math.cos(a) * r[0], Math.cos(a) * r[1], Math.sin(a)]; puff([c.x + p[0] * 1.5 + f[0] * v * .02, c.y + p[1] * 1.5 + f[1] * v * .02, z + .8 + p[2] * 1.5], [p[0] * 16 + f[0] * v * .97, p[1] * 16 + f[1] * v * .97, p[2] * 16], .5, 2.6, .55, .5, [1.4, 1.42, 1.45]); } }
}
// the air in front of the nose begins to glow
function tempoGlow(add) { const c = S.car, g = c && c.glut > 0 ? c.glut = Math.max(0, c.glut - .004) : 0; if (!c || !S.cam || Math.abs(c.v) < (c.boat ? 430 : 900) && !g) return; const v = Math.abs(c.v), k = Math.max(g * .7, c.boat ? .35 * sstep(430, 850, v) : sstep(900, 4200, v)) * [7, 10, .8][R.preset], f = fwdOf(c.h), z = (c.z || 0) + (c.fly || 0) + .7, fl = .85 + .15 * Math.sin(S.time * 90); for (let i = 0; i < 9; i++) { const t = i / 8, w = 1 - t; add(c.x + f[0] * (3.4 - t * 7), c.y + f[1] * (3.4 - t * 7), z, (1.1 + t * 1.5) * fl, [k * (.30 + .7 * w * w), k * (.11 + .45 * w * w * w), k * (.05 + .35 * w * w * w)]); } }
// the rocket car is so fast that it skims over the water; too slow, and it takes off by itself
function skimStep(c) {
  const w0 = seeZ(c.x, c.y) || SEA;  const wet = wetAt(c.x, c.y); if (!wet) { c.skim = c.v > 55 && (c.y < -380 || cityOut(c.x, c.y)) || farOut(c.x, c.y); if (farOut(c.x, c.y) && S.mode === 'drive') { const v1 = c.v; c.z = 2; takeOff(true); c.v = v1; c.vz = 20; c.lift = 2.5; } return; } if (!c.skim && Math.abs(c.v) < 45 && Tief.state === 2 && !farOut(c.x, c.y)) return; c.skim = true; const v = Math.abs(c.v), f = fwdOf(c.h), r = [f[1], -f[0]];
  if (R.prog.puff) for (let i = 0; i < 2; i++) for (const q of [-1, 1]) puff([c.x + r[0] * q * .9 - f[0] * (1 + i), c.y + r[1] * q * .9 - f[1] * (1 + i), w0 + .1], [r[0] * q * (5 + Math.min(v, 300) * .05) + f[0] * v * .8, r[1] * q * (5 + Math.min(v, 300) * .05) + f[1] * v * .8, 2.5 + Math.min(v, 300) * .02], .3, 1.9, .7, .5, [1.45, 1.5, 1.52]);
  const s = Math.min(v * .5, 900) + 40, land = farOut(c.x, c.y) ? isleD(c.x + f[0] * s, c.y + f[1] * s) > -30 || isleD(c.x, c.y) > -60 : bergVor(c, s) > SEA + 5; if (land && !S.fading) { const v1 = c.v; c.z = w0 + 2; takeOff(true); c.v = v1; c.vz = 24; c.lift = 2.5; toast('Land voraus, es hebt ab', 3); return; }
  if (v < 45 && !S.fading) { c.z = w0 + .5; takeOff(true); toast('Zu langsam fürs Wasser, jetzt fliegt es', 3); }
}
Grounds.unshift((x, y) => S.car && S.car.skim && wetAt(x, y) ? (seeZ(x, y) || SEA) + .06 : undefined);
