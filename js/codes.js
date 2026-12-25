// Secret codes: the letter pad, what the codes are worth, and the extras some of them bring.
'use strict';
const Code = { v: '', at: 'cars', open: false }, Fun = { hop: 0, law: 0, fire: null };
// Only checksums of the words are kept here. [checksum, 1 = counts once on this device, 0 = always, what it brings: coins or a name]
const CODES = [[295911076, 0, 'raketa'], [2938873154, 0, 1000000], [1492878479, 0, 1e12], [3562816295, 0, 'feuer'], [2811994938, 0, 'hop'], [3323388837, 0, 'tarn'], [3453560670, 1, 25000], [2531269569, 1, 100000], [2129696892, 1, 250000], [1990292469, 1, 500000], [1620686155, 1, 'ufo'], [1391713834, 1, 'alle']];
const codeSum = w => { let h = 2166136261; for (const c of w.toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
const MAXC = 9e15, muenzen = n => { if (n < 1e7) return kronen(n); const [d, w] = n < 1e9 ? [1e6, ' Mio.'] : n < 1e12 ? [1e9, ' Mrd.'] : [1e12, ' Bio.'], q = n / d; return (Math.floor(q * (q < 100 ? 100 : 10)) / (q < 100 ? 100 : 10)).toLocaleString('de-AT') + w; }; // short enough for the corner of the picture

// ---------------------------------------------------------------- the pad: nobody can read along, every letter becomes a dot
function codeShow(on, at) {
  Code.at = at || 'cars'; Code.v = ''; Code.open = false; const net = Code.at === 'net'; $('codeGo').textContent = Code.at === 'shop' ? 'Einlösen' : net ? 'Beitreten' : 'Freischalten'; show('codeE', net); show('code', on); $('code').classList.remove('no'); text('codeN', net ? 'Gib den Code deines Freundes ein.' : 'Gib den Code ein. Man sieht nur Punkte.'); codeText();
}
function codeText() {
  const e = $('codeV'), n = Code.v.length; if (Code.open) e.textContent = Code.v; else { if (e.firstChild && e.firstChild.nodeType === 3) e.textContent = ''; while (e.childElementCount > n) e.lastChild.remove(); while (e.childElementCount < n) e.append(document.createElement('i')); }
  e.setAttribute('aria-label', n === 1 ? 'Ein Zeichen eingegeben' : n + ' Zeichen eingegeben'); $('codeE').textContent = Code.open ? 'Verbergen' : 'Anzeigen'; $('codeGo').disabled = n < (Code.at === 'net' ? 5 : 3);
}
function codeKey(k) { // the keys never light up, or they would give the letters away
  $('code').classList.remove('no'); if (k === 'del') Code.v = Code.v.slice(0, -1); else if (Code.v.length < (Code.at === 'net' ? 5 : 12)) Code.v += k; sndTick(); codeText();
}
function codeNo(t) { text('codeN', t); const e = $('code'); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); Code.v = ''; codeText(); sndBuzz(); }
function codeTry() {
  if (Code.at === 'net') { const v = Code.v; if (v.length !== 5) { text('codeN', 'Der Code hat fünf Buchstaben.'); sndBuzz(); return; } codeShow(false); netGo('join', v); return; }
  const h = codeSum(Code.v), q = CODES.find(c => c[0] === h); if (!q) { codeNo('Dieser Code passt nicht. Versuch es noch einmal.'); return; }
  const used = Save.get('used', []), [, once, w] = q; if (once && used.includes(h)) { codeNo('Diesen Code hast du schon eingelöst. Er gilt nur einmal.'); return; }
  const all = SHOP.filter(o => kindOf3(o) === 'a' && !o.code && o.price), city = !R.space && S.mode !== 'space' && S.mode !== 'float', keep = once ? ' Der Code bleibt gültig.' : '';
  if (w === 'ufo' && Own.has.ufo) { codeNo('Das UFO steht schon in deiner Garage.' + keep); return; } if (w === 'alle' && all.every(o => Own.has[o.m])) { codeNo('Dir gehören schon alle Autos und Motorräder.' + keep); return; } if ((w === 'feuer' || w === 'hop') && !city) { codeNo('Das geht nur in der Stadt.' + keep); return; }
  const shop = Code.at === 'shop'; codeShow(false); if (once) { used.push(h); Save.set('used', used); }
  if (typeof w === 'number' || w === 'raketa' && shop) { const n = w === 'raketa' ? GIFT : w; if (Hub.tab !== 'shop') hubTab('shop'); coinsAdd(n); text('codeR', kronen(n) + ' Münzen gehören dir. ' + (once ? 'Dieser Code galt nur einmal.' : 'Dieser Code gilt immer wieder.')); }
  else if (w === 'raketa') { codeCar('raketa', 'Freigeschaltet. „Rakete“ zündet den Schub, „Fliegen“ hebt ab.'); sndBoost(); }
  else if (w === 'ufo') codeCar('ufo', 'Freigeschaltet. Damit fliegst du über die Stadt und bis ins Weltall.');
  else if (w === 'alle') { for (const o of all) Own.has[o.m] = 1; codeCar('sport', 'Alle Autos und Motorräder gehören jetzt dir.'); }
  else { hubClose(); sndGood(); if (w === 'feuer') { const x = r2(S.x), y = r2(S.y), s = Math.floor(Math.random() * 1e6); fireGo(x, y, S.car ? S.car.h : S.yaw, s); netEvent(12, x, y, r3((S.car ? S.car.h : S.yaw) % 6.2832), s); toast('Schau in den Himmel!', 4); } else if (w === 'hop') { Fun.hop = S.time + 300; toast('Fünf Minuten lang springst du wie auf dem Mond', 5); } else { lawEnd(); Law.off = Fun.law = S.time + 600; toast('Zehn Minuten lang sucht dich die Polizei nicht', 5); } }
}
function codeCar(m, t) { Own.has[m] = 1; Save.set('own', Own.has); Show.i = SHOP.findIndex(q => q.m === m); if (Hub.tab !== 'cars') hubTab('cars'); Show.set(Show.i); Show.a = -.6; sndGood(); text('carK', t); }

// ---------------------------------------------------------------- what runs on afterwards
function funStep(dt) {
  if (Fun.hop && S.time > Fun.hop) { Fun.hop = 0; toastLater('Du springst wieder wie sonst', 3); } if (Fun.law && S.time > Fun.law) { Fun.law = 0; toastLater('Die Polizei kann dich wieder sehen', 4); }
  const F = Fun.fire; if (!F) return; F.t += dt; if (R.space) { Fun.fire = null; return; }
  while (F.n < 44 && F.t > F.at) { // the next rocket goes up, at the end they come thick and fast
    const r = F.r, a = F.h + (r() - .5) * 1.15, d = 125 + r() * 105; F.n++; F.at += F.n > 33 ? .16 + r() * .18 : .45 + r() * .55; F.up.push({ x: F.x - Math.sin(a) * d, y: F.y + Math.cos(a) * d, z: 1, t: 0, T: 1.2 + r() * .45, v: 62 + r() * 26, c: FIRE[Math.floor(r() * FIRE.length)], k: r(), s: r() * 6.28 }); sndPing(700 + r() * 300, 0, .03, 'sine');
  }
  for (const u of F.up) { u.t += dt; u.z += u.v * dt * Math.max(.12, 1 - u.t / u.T * .75); }
  for (let i = F.up.length - 1; i >= 0; i--) { // up there it bursts into a ball or a ring
    const u = F.up[i]; if (u.t < u.T) continue; F.up.splice(i, 1); const ring = u.k > .8, n = ring ? 30 : 46, P = []; for (let k = 0; k < n; k++) { const z = 1 - 2 * (k + .5) / n, w = ring ? 1 : Math.sqrt(1 - z * z), a = ring ? k / n * 6.283 : k * 2.399 + u.s, v = ring ? 50 : 46 + 9 * Math.sin(k * 7.1); P.push(w * Math.cos(a) * v, w * Math.sin(a) * v * (ring ? .5 : 1), ring ? w * Math.sin(a) * v * .8 : z * v); }
    F.b.push({ x: u.x, y: u.y, z: u.z, t: 0, T: 2 + u.k * .8, P, c: u.c, k: u.k }); const d = Math.hypot(u.x - S.x, u.y - S.y); sndBang(clamp(16 - d * .045, 4, 13)); if (u.k > .5) for (let q = 0; q < 5; q++) sndHit(2600 + q * 300, .05, .025);
  }
  for (const b of F.b) b.t += dt; F.b = F.b.filter(b => b.t < b.T); if (F.n >= 44 && !F.up.length && !F.b.length) Fun.fire = null;
}
const FIRE = [[1, .16, .05], [1, .50, .07], [.10, .90, .32], [.12, .34, 1], [1, .08, .42], [.55, .18, 1], [1, .78, .42]];
function fireGo(x, y, h, seed) { Fun.fire = { x, y, h, r: rng(seed), t: 0, at: .5, n: 0, up: [], b: [] }; }
function fireGlow(add, cam) { // every spark is a streak of three lights
  const F = Fun.fire; if (!F) return; const k = [8, 14, .62][R.preset] || 1; for (const u of F.up) for (let q = 0; q < 6; q++) { const f = 1 - q / 6; add(u.x, u.y, u.z - q * 2.1, 1.2 + f * 1.6, [k * .8 * f, k * .5 * f, k * .2 * f]); }
  for (const b of F.b) {
    const far = Math.hypot(b.x - cam[0], b.y - cam[1]), size = 2.2 + far * .013; if (b.t < .15) add(b.x, b.y, b.z, 46 * (1 - b.t * 3), [k * .30 * (b.c[0] + .5), k * .30 * (b.c[1] + .5), k * .30 * (b.c[2] + .5)]);
    for (let g = 0; g < 3; g++) { const t = b.t - g * .07; if (t < .01) continue; const e = (1 - Math.exp(-1.6 * t)) / 1.6, l = Math.max(0, 1 - b.t / b.T), on = k * l * (1.6 - .6 * l) * [1, .5, .22][g], drop = 2.3 * t * t; for (let q = 0; q < b.P.length; q += 3) { const w = on * (b.k > .5 && b.t > .9 ? .25 + .95 * Math.abs(Math.sin(b.t * 29 + q)) : 1), hot = Math.max(0, .5 - b.t) * 1.2; add(b.x + b.P[q] * e, b.y + b.P[q + 1] * e, b.z + b.P[q + 2] * e - drop, size * (.65 + .45 * l) * (1 - g * .18), [(b.c[0] + hot) * w, (b.c[1] + hot) * w, (b.c[2] + hot) * w]); } }
  }
}
