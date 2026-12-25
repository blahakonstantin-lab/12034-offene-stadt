// More boats of all kinds, first of all the flat catamaran that does 3000 km/h.
'use strict';
// turbo: jets instead of engines, pushes harder the faster it gets; lie: the pilot lies in it; pk: comes with the pack boote3.json
Object.assign(HULLS, {
  flunder: { ...HULL0, neu: true, pk: 3, key: 'flunder', name: 'Flunder', what: 'Speedboot', turbo: true, lie: .98, top: 833, vmax: 846, eye: [0, -.38, .70], acc: 60, drag: .000072, turn: 1.3, spin: .55, bank: .0035, most: .20, coast: .10, back: 6, off: [-1.2, 0, 1.3], r: 1.0, bow: .85, half: [-1.9, 1.9], stern: 2.0, jet: 2.3, side: 1.1, sp: [-1.6, .4], hop: .55, trim: .4, cam: 7.6, camz: 2.25, camt: .55, w: 1.28, len: 2.1, ws: .9, snd: 0, wheel: null, rad: 3, hgt: 1.4, show: 6.3, sz: .35, loa: 4.1 }
});
const Flott = { state: 0, steg: null }, hullReady = H => !H.key || (H.pk ? Flott : H.neu ? Boote : Yacht).state === 2;
HK.push('flunder');
{ const L = [['flunder', 250000, 'Flacher Katamaran, 3000 km/h schnell']].map(([m, price, type]) => ({ m, k: 'b', sea: m, price, type })); for (const q of L) { const i = SHOP.findIndex(o => o.k === 'b' && o.price > q.price); SHOP.splice(i < 0 ? SHOP.findIndex(o => o.k !== 'b' && SHOP.indexOf(o) > SHOP.findIndex(z => z.k === 'b')) : i, 0, q); } }
// a jetty at the far end of the heliport, where the open sea begins
STEGE.push([663.4, -637, -Math.PI / 2, 2, 0]);
const LIEGT2 = [['flunder', 671, -640.2, -Math.PI / 2 - .34, 9]]; // boat, place, heading, colour
async function flottLoad() {
  if (Flott.state || Boote.state !== 2) return; Flott.state = 1;
  try {
    const [h, b] = await loadPack('a/boote3.json'); await rest(30); if (R.lost) return; buildMeshes(h, b); for (const k in HULLS) if (HULLS[k].pk === 3 && h.info[k]) Object.assign(HULLS[k], h.info[k]);
    for (const [k, x, y, hd, col] of LIEGT2) { const H = HULLS[k], c = { boat: true, glide: true, hull: k, name: H.name, x, y, z: SEA, h: hd, home: [x, y, hd], col: Own.col[k] === undefined ? col : Own.col[k], fly: 0, v: 0, vl: 0, yr: 0, steer: 0, pitch: 0, roll: 0, run: 0, state: 0, spin: 0, id: 790 + Sea.boats.length, free: H.free }; c.rot = carRot(hd, 0, 0); Sea.boats.push(c); }
    Flott.state = 2; if (Show.on) Show.set(Show.i); R.shKey = ''; if (Hub.on && Hub.tab === 'map') bigDraw();
  } catch (e) { console.warn('flott', e); Flott.state = 3; }
}
// ---------------------------------------------------------------- very fast on the water: what stepBoat asks for a hull with jets
const jetPush = s => 18 + Math.min(72, s * .5), jetCalm = s => 1 - sstep(45, 165, s);
function jetWay(c, B, dt) { // the way of one picture in short steps, so that nothing is jumped over
  const f = fwdOf(c.h), s = Math.abs(c.v), n = Math.max(1, Math.ceil(s * dt / (farOut(c.x, c.y) ? 9 : 1.1))), d = dt / n; let im = 0; for (let i = 0; i < n && im < 12; i++) { c.x += (f[0] * c.v - Math.cos(c.h) * c.vl) * d; c.y += (f[1] * c.v - Math.sin(c.h) * c.vl) * d; im = Math.max(im, boatHit(c)); }
  if (im > 40 && S.time > (c.bang || 0)) { c.bang = S.time + 1.5; c.v = Math.min(c.v, 6); c.vl = 0; S.shake = .6; sndCrash(34); if (R.prog.puff) for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283, q = 3 + Math.random() * 12; puff([c.x, c.y, SEA + .3], [Math.cos(a) * q, Math.sin(a) * q, 4 + Math.random() * 14], .5, 2.6, 1.4, .6, [1.45, 1.5, 1.52]); const p = Sp.puffs[Sp.puffs.length - 1]; if (p) { p.g = 9; p.z0 = SEA; } } toast('Voll dagegen! Die ' + c.name + ' hält das aus.', 3); }
  if ((c.warn = (c.warn || 0) - dt) < 0 && s > 90 && farOut(c.x, c.y)) { c.warn = .35; if ([.8, 1.5, 2.3].some(t => isleD(c.x + f[0] * s * t, c.y + f[1] * s * t) > 0)) { c.warn = 1.4; toast('Land voraus, lenk zur Seite', 1.3); sndBuzz(); } } return im;
}
function jetWake(c, f, s) { // a tail of water as high as a house
  if (!R.prog.puff || s < 14) return; const r = [f[1], -f[0]], k = Math.min(1, s / 220), n = R.q.small ? 1 : 2; for (let i = 0; i < n; i++) for (const q of [-1, 1]) { const o = 2 + Math.random() * Math.min(30, s * .03); puff([c.x - f[0] * o + r[0] * q * 1.05, c.y - f[1] * o + r[1] * q * 1.05, SEA + .1], [f[0] * s * .82 + r[0] * q * (2 + 9 * k * Math.random()), f[1] * s * .82 + r[1] * q * (2 + 9 * k * Math.random()), 3 + 13 * k * Math.random()], .35, 1.2 + 2.6 * k, .9, .5, [1.45, 1.5, 1.52]); const p = Sp.puffs[Sp.puffs.length - 1]; if (p) { p.g = 9; p.z0 = SEA; p.drag = .5; } }
}
function flottGlow(cam, add) { // fire behind the jets
  if (Flott.state !== 2) return; const L = S.car && S.car.hull && HULLS[S.car.hull].turbo ? [S.car] : []; for (const c of Net.boats) if (c.hull && HULLS[c.hull].turbo && c.v > 15) L.push(c); for (const c of L) { const b = c === S.car ? Math.max(0, c.thr || 0) : Math.min(1, c.v / 200), H = hullOf(c); if (b < .06 || !H.jets || Math.hypot(c.x - cam[0], c.y - cam[1]) > 900) continue; const k = [5, 7, .5][R.preset] * b, fl = .85 + .15 * Math.sin(S.time * 93), len = 1.2 + 2.6 * b * sstep(0, 160, Math.abs(c.v)); for (const j of H.jets) for (let q = 0; q < 10; q++) { const t = q / 9, p = at3(c.rot, [j[0], j[1] - t * len * fl, j[2] + .02 * Math.sin(S.time * 70 + q)], [c.x, c.y, c.z]), h = Math.exp(-t * 3); add(p[0], p[1], p[2], .30 + t * .55, [k * (.25 + .6 * h), k * (.16 + .6 * h * h), k * (.10 + .85 * h * h)]); } }
}
