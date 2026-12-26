// Yachts to buy: racing boat, sailing yacht, yacht and superyacht. Their berths in the marina, sails, walking on deck, a tour with the captain, the lighthouse.
'use strict';
const HK = ['mb', 'ski', 'blitz', 'segel', 'jacht', 'mega', 'rib', 'holz', 'tret', 'kutter', 'kat', 'hover', 'cruise']; // kinds of hull as numbers for the others online, new ones only at the end
Object.assign(HULLS, {
  blitz: { ...HULL0, key: 'blitz', name: 'Blitz 34', what: 'Rennboot', top: 61, vmax: 63, eye: [-.44, -1.16, 1.58], acc: 13, drag: .0027, turn: .92, bank: .017, most: .42, off: [-4.7, -1.6, 1.6, 4.4], r: 1.25, bow: .75, half: [-5.6, 4.6], cap: [-5.4, 4.8], stern: 6.4, jet: 7.2, side: 1.3, sp: [-1, 2.6], hop: 1.15, hf: .62, cam: 15.5, camz: 4.6, camt: 1.4, w: 1.35, len: 6.2, ws: 1.15, pf: 1.1, snd: 1.15, wheel: 'blitzw', helm: [-.44, -.52, 1.02], rad: 7, hgt: 3, show: 13, sz: .8, loa: 12.6 },
  segel: { ...HULL0, key: 'segel', name: 'Seebrise 46', what: 'Segelyacht', top: 10.5, vmax: 13, eye: [0, -5.92, 2.34], acc: 1.35, drag: .0098, turn: .62, bank: .004, most: .05, rev: 1.2, back: 2.5, coast: .10, slow: .55, off: [-5.2, -1.8, 1.8, 5], r: 1.95, bow: 1.0, half: [-6, 5], cap: [-5, 5.6], stern: 7, jet: 7, side: 1.2, sp: [3, 6], hop: .35, hf: .7, trim: .15, lift: .1, sw: .75, cam: 25, camz: 7.5, camt: 5.2, w: 2.0, len: 7, snd: .10, wheel: 'jachtw', helm: [0, -5.42, 1.41], rad: 8, hgt: 20, show: 25, sz: 6, loa: 14, tall: true, sail: true },
  jacht: { ...HULL0, key: 'jacht', name: 'Solana 92', what: 'Yacht', top: 16.5, vmax: 18, eye: [-.42, 1.32, 6.0], acc: 2.4, drag: .0068, turn: .42, bank: .014, most: .09, rev: 2.4, back: 3.5, coast: .12, slow: .5, off: [-11.2, -6, 0, 6, 11], r: 3.15, bow: 1.7, half: [-13, 11], cap: [-11.6, 9.5], stern: 14, jet: 15, side: 2.1, sp: [6, 11], hop: .25, hf: .5, trim: .5, lift: .8, sw: .35, cam: 36, camz: 10.5, camt: 3.4, w: 3.25, len: 14, ws: 2.2, pf: 1.8, snd: .75, horn: [156, 208], wheel: 'jachtw', helm: [0, 2.03, 5.25], rad: 16, hgt: 11, show: 34, sz: 3, loa: 29, tall: true },
  mega: { ...HULL0, key: 'mega', name: 'Aurelia', what: 'Superyacht', top: 13, vmax: 15, eye: [0, 4.42, 10.95], acc: 1.1, drag: .0032, turn: .17, spin: .05, bank: .005, most: .03, rev: 1.3, back: 3, coast: .07, slow: .3, off: [-27, -17, -7, 3, 13, 23, 29], r: 5.5, bow: 2, half: [-32, 28], cap: [-27, 22], stern: 32, jet: 34, side: 3, sp: [14, 27], hop: 0, trim: .06, lift: 0, sw: .12, cam: 74, camz: 20.5, camt: 7, w: 5.6, len: 32, ws: 3.6, pf: 2.6, snd: .55, horn: [98, 131, 165], wheel: 'megaw', helm: [0, 5.43, 10.09], rad: 35, hgt: 21, show: 76, sz: 6, loa: 64, tall: true }
});
const Yacht = { state: 0 }, BERTH = { mega: [-399.8, -624], jacht: [-386.6, -641], segel: [-342.1, -636.1], blitz: [-334.7, -637], wasser: [-291.9, -616] };

async function yachtLoad() {
  if (Yacht.state || Sea.state !== 2 || Markt.state !== 2) return; Yacht.state = 1;
  try {
    const [h, b] = await loadPack('a/yacht.json'); await rest(30); if (R.lost) return; buildMeshes(h, b);
    for (const k of ['blitz', 'segel', 'jacht', 'mega']) { const [x, y] = BERTH[k], c = { boat: true, glide: true, hull: k, name: HULLS[k].name, x, y, z: SEA, h: Math.PI, home: [x, y, Math.PI], col: ownCol(k), fly: 0, v: 0, vl: 0, yr: 0, steer: 0, pitch: 0, roll: 0, run: 0, state: 0, spin: 0, id: 720 + Sea.boats.length }; c.rot = carRot(c.h, 0, 0); Sea.boats.push(c); }
    // neighbours at the piers
    const add = (m, x, y, col, o) => Sea.list.push({ w: 7, m, x, y, z: SEA, h: Math.PI, lod: [48, 150], rad: 8, hgt: 6, c: PAINT[col], bob: x + y, ...o }), sail = { hgt: 19, solid: 6, wide: 2.1 };
    add('yacht', -386.9, -605, 0, { lod: 170, rad: 15, hgt: 10, slow: true, solid: 11 }); add('segel', -342.1, -591.4, 5, sail); add('segel', -342.1, -606.3, 8, sail); add('segel', -342.1, -621.2, 0, { ...sail, h: 0 }); add('blitz', -334.7, -616, 9, { solid: 5 });
    for (const [x, y, h, col] of [[-334.8, -591, Math.PI, 7], [-334.8, -600.5, 0, 14], [-291.1, -589, Math.PI, 5], [-291.1, -598, 0, 13]]) { const c = { boat: true, glide: true, name: HULLS.mb.name, x, y, z: SEA, h, home: [x, y, h], col, fly: 0, v: 0, vl: 0, yr: 0, steer: 0, pitch: 0, roll: 0, run: 0, state: 0, spin: 0, id: 740 + Sea.boats.length }; c.rot = carRot(h, 0, 0); Sea.boats.push(c); }
    add('segel', -283.9, -592.5, 6, sail); Yacht.state = 2; R.shKey = ''; if (Hub.on && Hub.tab === 'map') bigDraw();
  } catch (e) { console.warn('yacht', e); Yacht.state = 3; }
}

// ---------------------------------------------------------------- sails: the wind blows steadily from the open sea in the south-west
const WIND = [.80, .60];
function sailSet(c) { const f = fwdOf(c.h), side = WIND[0] * Math.cos(c.h) + WIND[1] * Math.sin(c.h), run = WIND[0] * f[0] + WIND[1] * f[1]; return [side >= 0 ? 1 : -1, lerp(.15, 1.18, clamp((run + .5) / 1.45, 0, 1)), side, run]; }
function sailStep(c, dt) { const [, , side, run] = sailSet(c); c.sail = true; c.heel = lerp(c.heel || 0, side * .17 * (.35 + .65 * sstep(0, 7, Math.abs(c.v))), 1 - Math.exp(-dt * .9)); return run < -.75 ? .62 : .82 + .30 * sstep(-.75, .1, run) - .10 * sstep(.8, 1, run); }
function queueSails(c) {
  const [s, a] = sailSet(c), t = S.time, dt = clamp(t - (c.bt || 0), 0, .1); c.bt = t; c.bo = c.bo === undefined ? s * a : lerp(c.bo, s * a, 1 - Math.exp(-dt * 1.6)); const m = c.rot, o = at3(m, [0, 1.3, 2.6], [c.x, c.y, c.z]), w = c.bo + .010 * Math.sin(t * 2.1), rz = b => { const u = Math.cos(b), v = Math.sin(b); return mul3(m, [u, -v, 0, v, u, 0, 0, 0, 1]); }, p = c.bo > 0;
  put(TP, rz(w), o[0], o[1], o[2], 1, PAINT[c.col % PAINT.length], 0); queue(p ? 'segelm' : 'segelq', TP, 0, 1, KSEA); put(TP, rz(w * .14), o[0], o[1], o[2], 1, PAINT[c.col % PAINT.length], 0); queue(p ? 'segelg' : 'segelh', TP, 0, 1, KSEA);
}

// ---------------------------------------------------------------- standing beside one of them
const boatShop = k => SHOP.findIndex(q => q.m === k), boatName = c => hullOf(c).what + ' ' + hullOf(c).name;
function yachtAct(c) { // hired, locked or one's own
  const q = bootWare(c); if (Miete.c !== c && !(q && owns(q))) { if (c.miet) return mietAct(c); if (q) return gesperrt(c, q); }
  const D = DECKS[c.hull]; if (D) { const g = at3(c.rot, D.gate, [c.x, c.y, c.z]); if (Math.hypot(S.x - g[0], S.y - g[1]) < D.near) return { icon: 'boat', t: 'An Bord gehen', n: boatName(c), f: () => fadeOn(() => deckOn(c)) }; }
  return { icon: c.ski ? 'ski' : 'boat', t: c.ski ? 'Aufsteigen' : D ? 'Ans Steuer' : 'Einsteigen', n: boatName(c), f: () => boatIn(c) };
}

// ---------------------------------------------------------------- decks to walk on, in the space of the ship: x to the right, y forward, z above the water
const tab = T => v => { let i = 1; while (i < T.length - 1 && v > T[i][0]) i++; const a = T[i - 1], b = T[i]; return lerp(a[1], b[1], clamp((v - a[0]) / (b[0] - a[0]), 0, 1)); };
// inside a rounded outline; m: further out or in, p: how late the front gets narrow
const oval = (x, y, y0, y1, w0, w1, e, m, p) => { const l = (y1 - y0) / 2 + m, s = (y - (y0 + y1) / 2) / l; if (Math.abs(s) >= 1) return false; const w = lerp(w0, w1, p ? Math.pow(Math.max(s, 0), p) : (s + 1) / 2) + m; return Math.pow(Math.abs(x) / w, 2 / e) + Math.pow(Math.abs(s), 2 / e) < 1; };
const box4 = (x, y, r) => x > r[0] && x < r[2] && y > r[1] && y < r[3], ramp4 = (y, y0, y1, a, b) => lerp(a, b, clamp((y - y0) / (y1 - y0), 0, 1));
const MG = tab([[0, 4.95], [.1, 5.3], [.35, 5.6], [.6, 5.5], [.74, 4.75], [.84, 3.45], [.92, 1.95], [.97, .8], [1, .06]]), MZ = tab([[0, 3.05], [.12, 3.05], [.35, 3.3], [.55, 3.85], [.75, 4.95], [1, 6.6]]), JG = tab([[0, 2.95], [.3, 3.3], [.6, 3.2], [.76, 2.45], [.88, 1.35], [.96, .5], [1, .05]]), JZ = tab([[0, 1.95], [.25, 2.1], [.6, 2.75], [1, 3.75]]), SG = tab([[0, 1.75], [.25, 2.05], [.5, 2.08], [.7, 1.72], [.84, 1.1], [.94, .46], [1, .04]]), SZ = tab([[0, 1.12], [.5, 1.14], [.8, 1.34], [1, 1.62]]);
// f: floors (x, y) => height; s: solid parts (x, y) => [from, to]; b: furniture [x0, y0, x1, y1, height of its floor]
const DECKS = {
  mega: {
    f: [(x, y) => box4(x, y, [-4.2, -34, 4.2, -32.1]) ? .80 : undefined, (x, y) => Math.abs(Math.abs(x) - 3.85) < .62 && y > -32.3 && y < -29 ? ramp4(y, -32.15, -29.2, .80, 3.08) : undefined, (x, y) => box4(x, y, [-2.8, -31.75, 2.8, -28.9]) ? 3.08 : undefined, (x, y) => y > -29.05 && y < 28.8 && Math.abs(x) < MG(y / 64 + .5) - .42 ? MZ(y / 64 + .5) + .03 : undefined,
      (x, y) => Math.abs(Math.abs(x) - 4.05) < .42 && y > -25.5 && y < -19.9 ? ramp4(y, -25.4, -20.8, 3.10, 6.36) : undefined, (x, y) => oval(x, y, -21, 11.2, 5.20, 4.15, .24, -.36) ? 6.36 : undefined, (x, y) => Math.abs(x + 3.55) < .42 && y > -20.75 && y < -15.3 ? ramp4(y, -20.65, -16.6, 6.36, 9.26) : undefined, (x, y) => oval(x, y, -16.4, 8.6, 4.55, 3.55, .26, -.36) && y < 7.9 - 1.1 * Math.abs(x / 3.42) ** 5 ? 9.26 : undefined,
      (x, y) => Math.abs(x) < .72 && y > 13.7 && y < 15.75 ? ramp4(y, 13.8, 15.4, 4.86, 6.10) : undefined, (x, y) => Math.hypot(x, y - 20.4) < 4.72 ? 6.10 : undefined, (x, y) => box4(x, y, [-1.88, -24.68, 1.88, -21.52]) ? 3.30 : box4(x, y, [-2.4, -25.2, 2.4, -21]) ? 3.81 : undefined, (x, y) => { const r = Math.hypot(x - 1.2, y + 16.3); return r < .98 ? 6.62 : r < 1.34 ? 7.06 : undefined; }],
    s: [(x, y) => oval(x, y, -17.4, 12.2, 4.70, 3.05, .42, .22, 2.2) ? [3, 6.2] : undefined, (x, y) => oval(x, y, -12.4, 10.4, 4.10, 2.85, .42, .22, 2.2) ? [6.3, 9.1] : undefined, (x, y) => oval(x, y, -6.6, 2.9, 3.0, 2.35, .42, .22, 2.2) ? [9.2, 11.8] : undefined],
    b: [[-2.6, -30.1, 2.6, -27.95, 3.07], [2.95, -25.2, 3.62, -23.2, 3.1], [-3.62, -25.2, -2.95, -23.2, 3.1], [3.0, -20.6, 4.1, -17.8, 3.1], [-4.1, -20.6, -3.0, -17.8, 3.1], [-1.75, -20.5, 1.75, -18.1, 3.1], [-2.4, -13.9, .6, -12.9, 6.36], [3.2, -19.8, 4.2, -17.4, 6.36], [-2.1, -20.45, .5, -18.4, 6.36], [-2, -15.6, 2.8, -13.6, 9.26], [-.7, -9.9, 3.1, -8.2, 9.26], [-3.1, -12, -.9, -9.8, 9.26], [-1.3, 5.45, 1.3, 6.3, 9.26], [-1.1, 4, 1.1, 4.75, 9.26]],
    gate: [-3.6, -33, .8], near: 9, start: [-2.95, -27.2, 3.08, -.12], helm: [0, 5.1, 9.26, 0], tour: true, tip: 'Die Treppen führen bis ganz nach oben. Vorn ist der Landeplatz.',
    crew: [[-1.75, 5.0, 9.26, -.25, 0, .21], [1.1, -7.9, 9.26, Math.PI, 0, .63], [-3.75, -8.5, 6.36, 1.5, 1, .34], [-3.7, -7.7, 6.36, 2.1, 2, .81], [2.75, -20.55, 3.1, 2.4, 1, .55]]
  },
  jacht: {
    f: [(x, y) => box4(x, y, [-2.6, -15.4, 2.6, -13.95]) ? .50 : undefined, (x, y) => Math.abs(Math.abs(x) - 2.32) < .42 && y > -14.5 && y < -12.1 ? ramp4(y, -14.4, -12.3, .5, 2.02) : undefined, (x, y) => box4(x, y, [-1.68, -13.75, 1.68, -12.1]) ? 2.0 : undefined, (x, y) => y > -12.3 && y < 12.4 && Math.abs(x) < JG(y / 28 + .5) - .32 ? JZ(y / 28 + .5) + .03 : undefined,
      (x, y) => Math.abs(x + 2.25) < .36 && y > -10.15 && y < -6.5 ? ramp4(y, -10.1, -6.95, 2.06, 4.42) : undefined, (x, y) => oval(x, y, -11.4, 3.7, 2.95, 2.15, .30, -.32) && !box4(x, y, [-4, -10.2, -1.72, -6.6]) && y < 3.05 - .9 * Math.abs(x / 2.1) ** 5 ? 4.42 : undefined],
    s: [(x, y) => oval(x, y, -7.8, 5.6, 2.45, 1.45, .42, .18, 2.2) ? [2, 4.3] : undefined], b: [[-1.3, -11.45, 1.9, -10.5, 2.05], [-.65, -10.45, 1.25, -9.5, 2.05], [-.95, 2.1, .95, 2.85, 4.42], [-.75, .85, .75, 1.45, 4.42], [1.25, -3.7, 2.25, -.7, 4.42], [-.05, -4.45, 2.25, -3.6, 4.42], [.5, -3.25, 1.4, -1.75, 4.42], [-2.25, -2.75, -1.25, -.45, 4.42], [-1.7, -10.6, 1.7, -8.6, 4.42], [-1.15, 8, 1.15, 10.05, 3.2], [-1.15, 6.7, 1.15, 7.7, 3.05]],
    gate: [2.3, -14.7, .5], near: 7, start: [1.2, -12.7, 2.0, .1], helm: [-1.35, 1.6, 4.42, 0], tour: true, tip: 'Die Treppe links führt aufs Oberdeck', crew: [[1.62, .0, 4.42, .12, 0, .47], [1.95, -6.2, 4.42, -1.4, 2, .72]]
  },
  segel: {
    f: [(x, y) => y > -6.1 && y < -1.45 && Math.abs(x) < SG(y / 14 + .5) - .80 ? .58 : undefined, (x, y) => Math.abs(Math.abs(x) - 1.02) < .24 && y > -4.85 && y < -2.35 ? 1.02 : undefined, (x, y) => { const g = SG(y / 14 + .5); return y > -6.8 && y < 6.2 && Math.abs(x) < g - .2 && (y > -1.35 || y < -6.15 || Math.abs(x) > g - .64) ? SZ(y / 14 + .5) + .04 : undefined; }, (x, y) => oval(x, y, -1.42, 3.1, 1.25, .78, .42, 0, 2.2) ? 1.80 : undefined],
    s: [(x, y) => Math.hypot(x, y - 1.3) < .3 ? [1, 18] : undefined], b: [[-.42, -4.1, .42, -2.8, .58], [-.42, -5.4, .42, -4.6, .58]], gate: [-1.8, -5, 1.1], near: 4.6, start: [-1.7, -4.2, 1.15, -.5], helm: [0, -5.7, .58, 0]
  },
  turm: { tower: true, f: [(x, y) => { const r = Math.hypot(x, y); return r > 1.62 && r < 2.62 ? 25.64 : undefined; }], s: [], b: [], start: [0, -2.1, 25.64, Math.PI] }
};
function deckZ(D, x, y, z, air) { // the highest floor within reach of a step, if there is headroom and nothing in the way
  let b; for (const f of D.f) { const v = f(x, y); if (v === undefined) continue; if (v <= z + .66) { if (b === undefined || v > b) b = v; } else if (v < z + 1.75) return undefined; } if (b === undefined || !air && b < z - 1.1) return undefined;
  for (const f of D.s) { const q = f(x, y); if (q && q[1] > b + .66 && q[0] < b + 1.75) return undefined; } for (const r of D.b) if (Math.abs(r[4] - b) < .3 && box4(x, y, r)) return undefined; return b;
}
function deckOn(c, helm) { // helm: from the wheel, otherwise over the gangway
  const D = DECKS[c.hull || 'turm'], p = helm ? D.helm : D.start; if (S.car) { S.car.v = S.car.vl = S.car.yr = 0; S.car = null; } S.mode = 'walk'; S.deck = { c, d: D, x: p[0], y: p[1], z: p[2], h: c.h }; Object.assign(S, { yaw: c.h + p[3], pitch: 0, vx: 0, vy: 0, vz: 0, air: false, cam: 0 }); deckPin(); sndStep(); hud(); R.cubeInit = false; Job.route = null; if (D.tip && !Save.get('deck.' + c.hull, 0)) { Save.set('deck.' + c.hull, 1); toast(D.tip, 5); }
}
function deckPin() { // keeps the player on the ship when it moves
  const D = S.deck; if (!D) return; if (S.mode !== 'walk' || R.space) { S.deck = null; return; } const c = D.c; if (c.x > 9e4 || c.net && !Net.boats.includes(c)) { S.deck = null; const q = standNear(KLUB.x, -566); goTo(q.x, q.y, Math.PI); return; }
  S.yaw += angDiff(c.h, D.h); D.h = c.h; const p = at3(c.rot, [D.x, D.y, D.z], [c.x, c.y, c.z + (c.plane ? c.fly : 0)]); S.x = p[0]; S.y = p[1]; S.z = p[2];
}
function deckStep(dt, run) {
  const D = S.deck, c = D.c, ch = Math.cos(c.h), sh = Math.sin(c.h), lx = (S.vx * ch + S.vy * sh) * dt, ly = (S.vy * ch - S.vx * sh) * dt, n = Math.max(1, Math.ceil(Math.hypot(lx, ly) / .12)), Z = (x, y) => deckZ(D.d, x, y, D.z, S.air); let g = Z(D.x, D.y);
  if (g === undefined && !S.air) { if (deckZ(D.d, D.x, D.y, D.z, true) !== undefined) { S.air = true; S.vz = 0; } else rescue: for (let r = .1; r < 3; r += .1) for (let k = 0; k < 16; k++) { const x = D.x + Math.cos(k * .3927) * r, y = D.y + Math.sin(k * .3927) * r, v = deckZ(D.d, x, y, D.z + .4, true); if (v !== undefined) { D.x = x; D.y = y; g = v; break rescue; } } } // never stuck between two parts
  for (let i = 0; i < n; i++) { const at = (x, y) => { const v = Z(x, y); if (v === undefined) return false; D.x = x; D.y = y; g = v; return true; }; if (!at(D.x + lx / n, D.y + ly / n) && !at(D.x + lx / n, D.y) && !at(D.x, D.y + ly / n)) { S.vx *= .5; S.vy *= .5; break; } if (!S.air && g > D.z) D.z = lerp(D.z, g, .5); } if (g === undefined) g = D.g === undefined ? D.z : D.g; D.g = g;
  if ((In.jump || In.keys.Space) && !S.air) { S.vz = Fun.hop ? 6 : 4.9; S.air = true; } In.jump = false; if (S.air) { S.vz -= (Fun.hop ? 6 : 12.5) * dt; D.z += S.vz * dt; if (D.z <= g && S.vz < 0) { D.z = g; S.air = false; sndStep(true); } } else D.z = lerp(D.z, g, 1 - Math.exp(-dt * 14));
  const v = Math.hypot(S.vx, S.vy); if (!S.air && v > .4) { const b = S.bob; S.bob += v * dt * (run ? .92 : 1.28); if (Math.floor(b) !== Math.floor(S.bob)) sndStep(run); } S.spd = v; deckPin();
}
function deckShore() { for (let r = .4; r < 5.6; r += .65) for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, x = S.x + Math.cos(a) * r, y = S.y + Math.sin(a) * r; if (shoreAt(x, y)) return [x, y]; } return null; }
function deckOff(p) { const c = S.deck.c; S.deck = null; Object.assign(S, { x: p[0], y: p[1], z: groundZ(p[0], p[1]), vx: 0, vy: 0, vz: 0, air: false, pitch: 0 }); S.yaw = Math.atan2(-(p[0] - c.x), p[1] - c.y); sndStep(); hud(); R.cubeInit = false; }
Acts.unshift(() => {
  const D = S.deck; if (!D) { if (Markt.state !== 2 || S.mode !== 'walk' || R.space || Math.hypot(S.x - MOLE.lx, S.y - MOLE.ly) > 6.2) return null; return { icon: 'boat', t: 'Hinaufsteigen', n: 'Leuchtturm, 26 Meter hoch', f: () => fadeOn(() => deckOn({ x: MOLE.lx, y: MOLE.ly, z: 0, h: 0, v: 0, rot: carRot(0, 0, 0) })) }; }
  if (S.mode !== 'walk') return null; const c = D.c; if (D.d.tower && D.d !== DECKS.turm) return null; if (D.d.tower) return { icon: 'exit', t: 'Hinuntersteigen', n: 'Leuchtturm', f: () => fadeOn(() => { S.deck = null; goTo(MOLE.lx, MOLE.ly + 4.6, 0); }) };
  const fl = Planes.find(p => p.on === c && Math.hypot(p.x - S.x, p.y - S.y) < 4.4); if (fl) return { icon: 'plane', t: 'Abheben', n: fl.name, f: () => enter(fl) }; if (c.net) { const p = deckShore(); return p && (D.z < 1.7 || D.d.exit && D.z < 3.2) ? { icon: 'exit', t: 'Von Bord', n: areaAt(p[0], p[1]), f: () => fadeOn(() => { if (S.deck === D) deckOff(p); }) } : null; }
  const h = D.d.helm, wheel = { icon: 'boat', t: 'Ans Steuer', n: boatName(c), f: () => fadeOn(() => { if (S.deck !== D) return; S.deck = null; c.cruise = null; boatSit(c); }) }; if (Math.hypot(D.x - h[0], D.y - h[1]) < 2 && Math.abs(D.z - h[2]) < .8) return wheel;
  if ((D.d.exit ? D.d.exit.some(q => D.z < 3.2 && Math.hypot(D.x - q[0], D.y - q[1]) < q[2]) : D.z < 1.7) && !c.cruise) { const p = deckShore(); if (p) return { icon: 'exit', t: 'Von Bord', n: areaAt(p[0], p[1]), f: () => fadeOn(() => { if (S.deck === D) deckOff(p); }) }; }
  if (!D.d.tour || Probe.c === c) return wheel; if (c.cruise) return { icon: 'boat', t: 'Anlegen', n: 'Rundfahrt beenden', f: () => fadeOn(() => { boatRest(c); D.h = c.h; toast('Die ' + c.name + ' liegt wieder an ihrem Platz'); }) };
  return { icon: 'boat', t: 'Rundfahrt', n: 'Der Kapitän fährt', f: () => cruiseGo(c) };
});

// ---------------------------------------------------------------- once around the bay with the captain: out to the south, a loop in the west, turning in front of the mole, backwards to the berth
const TOUR = [[0, -706], [-42, -778], [-205, -822], [-425, -838], [-615, -792], [-690, -690], [-605, -600], [-435, -604], [-292, -716], [-160, -768], [-34, -752]];
function cruiseGo(c) {
  const far = Math.hypot(c.x - c.home[0], c.y - c.home[1]) > 30, go = () => { if (far) { boatRest(c); if (S.deck) S.deck.h = c.h; } c.cruise = { k: 0, i: 0, t: 0, v: 0, s: 0, P: [[c.home[0], c.home[1]], ...(DECKS[c.hull].route || TOUR.map(q => [c.home[0] + q[0], q[1]]))] }; sndHorn(true, hullOf(c).horn); setTimeout(() => sndHorn(false), 1500); toast('Leinen los. Schau dich um, der Kapitän fährt eine Runde durch die Bucht.', 5); }; if (far) fadeOn(go); else go();
}
function cruiseStep(c, dt) {
  const q = c.cruise, P = q.P, n = P.length, top = c.hull === 'mega' ? 9 : 11, was = c.h; c.steer = lerp(c.steer, 0, dt);
  if (q.k === 0) { // along the curve
    const at = i => P[clamp(i, 0, n - 1)], a = at(q.i - 1), b = at(q.i), d = at(q.i + 1), e = at(q.i + 2), t = q.t, left = q.i === n - 2 ? Math.hypot(d[0] - c.x, d[1] - c.y) : 99, D = [0, 1].map(j => .5 * (d[j] - a[j] + 2 * t * (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) + 3 * t * t * (3 * b[j] - a[j] - 3 * d[j] + e[j]))), l = Math.hypot(...D) || 1;
    q.v = Math.min(q.v + dt * .55, top, 1 + left * .16); q.t += q.v * dt / l; if (q.t >= 1) { q.t -= 1; if (++q.i >= n - 1) { Object.assign(q, { k: 1, t: 0, x: c.x, y: c.y, h: c.h }); return; } }
    const u = q.t, A = at(q.i - 1), B = at(q.i), C = at(q.i + 1), E = at(q.i + 2); [c.x, c.y] = [0, 1].map(j => .5 * (2 * B[j] + (C[j] - A[j]) * u + (2 * A[j] - 5 * B[j] + 4 * C[j] - E[j]) * u * u + (3 * B[j] - A[j] - 3 * C[j] + E[j]) * u * u * u)); c.h += clamp(angDiff(Math.atan2(-D[0], D[1]), c.h), -.12 * dt, .12 * dt) + angDiff(Math.atan2(-D[0], D[1]), c.h) * (1 - Math.exp(-dt * .5)); c.v = q.v;
  } else if (q.k === 1) { q.t += dt / 18; const u = sstep(0, 1, q.t); c.x = lerp(q.x, c.home[0], u); c.y = lerp(q.y, -746, u); c.h = q.h + angDiff(Math.PI, q.h) * u; c.v = lerp(1, 0, u); if (q.t >= 1) { q.k = 2; q.t = 0; } } else { q.t += dt / 26; const u = sstep(0, 1, q.t); c.x = c.home[0]; c.y = lerp(-746, c.home[1], u); c.h = Math.PI; c.v = 0; if (q.t >= 1) { boatRest(c); sndHorn(true, hullOf(c).horn); setTimeout(() => sndHorn(false), 1200); if (S.deck && S.deck.c === c) toast(DECKS[c.hull].back || 'Willkommen zurück im Yachthafen', 4); } }
  c.roll += (c.h - was) * -.05;
}

// people who belong to the ship
function crewAll(cam) { if (Yacht.state !== 2) return; for (const c of Sea.boats) { const D = c.hull && DECKS[c.hull]; if (!D || !D.crew || Math.hypot(c.x - cam[0], c.y - cam[1]) > 150) continue; for (const q of D.crew) { const p = at3(c.rot, q, [c.x, c.y, c.z]), a = Math.cos(q[3]), b = Math.sin(q[3]); Men.drivers.push({ x: p[0], y: p[1], z: p[2], rot: mul3(c.rot, [a, -b, 0, b, a, 0, 0, 0, 1]), h: c.h + q[3], kind: q[4], seed: q[5], hs: 1, clip: 1, ph: (S.time * .16 + q[5]) % 1 }); } } }
