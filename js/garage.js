// Garage and shop floor: what there is to buy, the slow turn around it, buying, painting, trying out and selling.
'use strict';
// k: a cars and motorbikes, b boats, l things that fly. sea: hull in HULLS; air: aircraft in PLANES; code, ufo: not for coins
const SHOP = [
  { m: 'hat', price: 0, type: 'Kleinwagen' }, { m: 'm3', price: 300, type: 'Motorroller' }, { m: 'min', price: 350, type: 'Kugelrunder Kleinstwagen' }, { m: 'sed', price: 400, type: 'Limousine' }, { m: 'wag', price: 500, type: 'Kombi' }, { m: 'van', price: 600, type: 'Transporter' }, { m: 'suv2', price: 700, type: 'Stadtgeländewagen' }, { m: 'box', price: 700, type: 'Kastenwagen' }, { m: 'bus', price: 900, type: 'Linienbus' }, { m: 'cla', price: 1000, type: 'Straßenkreuzer von 1966' }, { m: 'bug', price: 1100, type: 'Strandbuggy ohne Dach' }, { m: 'm2', price: 1200, type: 'Cruiser mit Satteltaschen' }, { m: 'pick', price: 1300, type: 'Pick-up mit Surfbrettern' }, { m: 'suv', price: 1400, type: 'Geländewagen' }, { m: 'cab', price: 1500, type: 'Straßenkreuzer, offen' }, { m: 'off', price: 1600, type: 'Kantiger Geländewagen mit Dachträger' }, { m: 'm1', price: 1800, type: 'Supersport-Motorrad' }, { m: 'mus', price: 2000, type: 'Muscle-Car' }, { m: 'gt', price: 2200, type: 'Gran Turismo' }, { m: 'amb', price: 2400, type: 'Mit Blaulicht und Folgetonhorn' }, { m: 'targa', price: 2600, type: 'Offener Sportwagen' }, { m: 'lim', price: 2800, type: 'Stretchlimousine, neun Meter lang' }, { m: 'sport', price: 3000, type: 'Supersportwagen' }, { m: 'pol', price: 3500, type: 'Mit Blaulicht und Sirene' }, { m: 'trk', price: 3800, type: 'Schwere Zugmaschine mit Chrom' }, { m: 'feu', price: 4200, type: 'Feuerwehr mit Blaulicht und Leiter' }, { m: 'mon', price: 5000, type: 'Monstertruck, rollt über geparkte Autos' }, { m: 'hyp', price: 6500, type: 'Hypercar, über 300 km/h' }, { m: 'for', price: 8000, type: 'Rennwagen mit Flügeln und Slicks' }, { m: 'raketa', price: 0, type: 'Raketenauto', code: true },
  { m: 'ski', k: 'b', sea: 'ski', price: 0, type: 'Jetski, liegt am Strand' }, { m: 'boot', k: 'b', sea: 'mb', price: 0, type: 'Motorboot, liegt am Steg' }, { m: 'blitz', k: 'b', sea: 'blitz', price: 5000, type: 'Rennboot mit vier Motoren, 220 km/h' }, { m: 'segel', k: 'b', sea: 'segel', price: 8000, type: 'Segelyacht, fährt mit dem Wind' }, { m: 'jacht', k: 'b', sea: 'jacht', price: 40000, type: 'Yacht mit Oberdeck und Kapitän' }, { m: 'mega', k: 'b', sea: 'mega', price: 400000, type: 'Superyacht mit Pool und Hubschrauberdeck' },
  { m: 'glide', k: 'l', price: 4000, type: 'Fliegt, wohin du willst' }, { m: 'ufo', k: 'l', price: 0, type: 'Fliegende Untertasse, auch fürs Weltall', ufo: true }
];
const KINDS3 = { a: ['Autos', 'Auto'], b: ['Boote', 'Boot'], l: ['Luftfahrt', 'Fluggerät'] }, kindOf3 = q => q.k || 'a';
const Own = { has: {}, col: {} };
const owns = q => q.code || q.ufo ? !!Own.has[q.m] : !q.price || !!Own.has[q.m];
const ownCol = m => Own.col[m] === undefined ? { raketa: 1, ski: 14, boot: 12, m1: 5, m2: 13, m3: 12, glide: 7, ufo: 2, blitz: 5, segel: 4, jacht: 0, mega: 4, hat: 9, sed: 6, pol: 1, wag: 11, van: 0 }[m] || saleCol(m) : Own.col[m];
const PAINTN = ['Perlweiß', 'Schwarz', 'Silber', 'Graphit', 'Tiefblau', 'Rot', 'Dunkelgrün', 'Eisblau', 'Sand', 'Orange', 'Grau', 'Weinrot', 'Flamingo', 'Türkis', 'Gelb', 'Violett'];
// what a car really reaches on a level road: [km/h, seconds from 0 to 100]
const carRun = m => {
  const s = SPEC[m], K = steerK(); if (s.run && s.runK === K) return s.run; s.runK = K; const mu = s.grip * 9.81 * (1 + .4 * (K - 1)); let v = 0, t = 0, h = 0; for (; t < 90; t += .05) { let a = Math.min(s.p, mu * .92) * clamp(1.12 - Math.pow(v / s.top, 2.2), 0, 1) * (v > 14 ? 14 / (14 + (v - 14) * (s.pf || .55)) : 1) - (.12 + v * .012 + v * v * (s.cd || .00075)); if (s.boost) a += rocketPush(v, s); if (a < .02) break; v += a * .05; if (s.vmax && v > s.vmax) { v = s.vmax; break; } if (!h && v > 27.78) h = t; } return s.run = [Math.round((s.vmax || v) * 3.6), h];
};
const zahl1 = v => v.toFixed(1).replace('.', ',');

const Show = {
  on: false, i: 0, a: 2.3, t: 0, car: null, at: null, home: null, spot: { x: 62, y: -453.5, z: .1, h: 2.5 }, sell: 0,
  begin() { if (this.on || !W.carInfo) return; this.on = true; this.a = -2.0; this.home = this.at; Guard.quiet(fleet2Load()); Guard.quiet(motoLoad()); Guard.quiet(yachtLoad()); this.set(this.i); },
  end() { if (!this.on) return; this.on = false; this.car = this.at = this.home = null; S.cy = undefined; this.fresh(); },
  fresh() { R.cubeInit = false; R.expoInit = false; R.shKey = ''; },
  go(d) { const k = kindOf3(SHOP[this.i]); let i = this.i; do i = (i + d + SHOP.length) % SHOP.length; while (kindOf3(SHOP[i]) !== k); this.set(i); },
  kind(k) { if (kindOf3(SHOP[this.i]) === k) return; this.set(SHOP.findIndex(q => kindOf3(q) === k)); },
  place(q) { // where it stands while being looked at
    if (q.sea) { this.at = null; if (!this.spot.sea) this.a = -1.35; return { x: -560, y: -746, z: SEA, h: 2.5, sea: HULLS[q.sea] }; } const k = kindOf3(q); this.at = k === 'a' ? this.home : null; const p = this.at; return p ? { x: p.x, y: p.y, z: p.in ? .165 : 0, h: 2.5, hall: p.in } : { x: 62, y: -453.5, z: groundZ(62, -453.5), h: 2.5 };
  },
  set(i) {
    this.i = (i + SHOP.length) % SHOP.length; const q = SHOP[this.i], ok = owns(q), col = ownCol(q.m), was = this.spot, s = this.spot = this.place(q), sp = q.ufo ? { name: 'UFO' } : q.sea ? HULLS[q.sea] : q.m === 'glide' ? { name: 'Gleiter' } : SPEC[q.m], wait = q.ufo ? Ufo.state !== 2 : q.sea ? Sea.state !== 2 || q.sea === 'ski' && !Sea.ski || !!HULLS[q.sea].key && Yacht.state !== 2 : q.m === 'glide' ? false : !carReady(q.m);
    if (was.x !== s.x || was.y !== s.y) this.fresh(); this.sell = 0; let bars;
    if (q.ufo) { this.car = Object.assign(newUfo(col), { x: s.x, y: s.y, z: s.z, h: s.h }); this.d = 15.5; bars = [['Tempo', 1, 'lichtschnell'], ['Steigen', 1, ''], ['Weltall', 1, 'ja']]; }
    else if (q.sea) { const H = HULLS[q.sea]; this.car = { sea: q.sea, ski: q.sea === 'ski', x: s.x, y: s.y, z: s.z, h: s.h, col, state: 0, steer: .3, fly: 0 }; this.d = H.show; bars = [['Tempo', H.top / 61, Math.round(H.top * 3.6) + ' km/h'], ['Antritt', H.acc / 13, ''], ['Länge', H.loa / 64, zahl1(H.loa) + ' m']]; }
    else if (q.m === 'glide') { this.car = { model: 'sport', glide: true, x: s.x, y: s.y, z: s.z, h: s.h, col, state: 2, steer: 0, fly: .8 }; this.d = 7.4; bars = [['Tempo', .55, '200 km/h'], ['Antritt', .9, ''], ['Höhe', .4, '330 m']]; }
    else { const inf = W.carInfo[q.m], [top, t] = carRun(q.m); if (this.at) this.car = saleSet(this.at, this.at.car ? this.at.car.slot : 0, q.m); else this.car = { model: q.m, x: s.x, y: s.y, z: s.z, h: s.h, steer: .32, fly: 0, state: 0 }; Object.assign(this.car, { col: q.code && !ok ? 1 : col, state: ok ? 2 : 0 }); this.car.rot = carRot(this.car.h, 0, sp.bike ? -.19 : 0); this.d = Math.max(sp.bike ? 3.9 : 6.2, (inf.hl - inf.back) * 1.42 + .4); bars = [['Tempo', top / 330, top + ' km/h'], ['0 auf 100', t ? 1.12 - t / 11 : .08, t ? zahl1(t) + ' s' : 'nie'], ['Griff', (sp.grip - .55) / .9, '']]; }
    if (!this.car.rot) this.car.rot = carRot(s.h, 0, 0);
    const secret = q.code && !ok, fly = q.m === 'glide' || q.ufo; text('carN', secret ? 'Geheim' : sp.name); text('carK', q.ufo && !ok ? 'Hol es dir an der UFO-Station im Weltall' : secret ? 'Dieses Auto gibt es nur mit Code' : q.type + (q.m === 'raketa' ? ', 800 km/h schnell, fährt und fliegt' : '')); $('hub').classList.toggle('locked', !!(q.code || q.ufo) && !ok);
    const br = $('carB'), t2 = $('carT'); br.disabled = !ok && !q.code && !q.ufo && S.credits < q.price; br.textContent = ok ? (fly ? 'Abheben' : q.sea ? 'Ablegen' : 'Losfahren') : q.ufo ? 'Zur UFO-Station' : q.code ? 'Code eingeben' : 'Kaufen für ' + kronen(q.price); show('carM', !ok && !q.code && !q.ufo && S.credits < q.price); text('carM', 'Dir fehlen ' + kronen(Math.max(0, q.price - S.credits)) + ' Münzen'); show('carT', !!q.price && !wait); t2.classList.remove('hot'); { const n = probeLeft(); t2.disabled = !ok && !n; t2.textContent = ok ? 'Verkaufen für ' + kronen(resale(q)) : n ? 'Probefahrt, heute noch ' + n : 'Probefahrt morgen wieder'; }
    if (wait) { br.disabled = true; br.textContent = 'Wird noch geladen'; }
    $('carS').innerHTML = bars.map(b => '<div>' + b[0] + '<i style="--v:' + Math.round(clamp(b[1], .05, 1) * 100) + '%"></i><b>' + b[2] + '</b></div>').join('');
    $('carC').innerHTML = PAINT.map((c, k) => '<button data-c="' + k + '" aria-label="' + PAINTN[k] + '" aria-pressed="' + (k === this.car.col) + '" style="background:rgb(' + c.map(v => Math.round(Math.pow(Math.min(1, v * 1.25), 1 / 2.2) * 255)).join() + ')"></button>').join('');
    const k = kindOf3(q), L = SHOP.filter(o => kindOf3(o) === k); $('carG').innerHTML = Object.keys(KINDS3).map(n => '<button data-k3="' + n + '" aria-pressed="' + (n === k) + '">' + KINDS3[n][0] + '</button>').join(''); const n = L.filter(owns).length; text('carZ', L.indexOf(q) + 1 + ' von ' + L.length + (n ? n === 1 ? ', eins gehört dir' : ', ' + n + ' gehören dir' : ''));
  },
  paint(k) { const q = SHOP[this.i]; Own.col[q.m] = k; Save.set('cols', Own.col); for (const c of Sea.boats) if (c.hull && c.hull === q.sea) c.col = k; this.set(this.i); sndUi(); },
  draw(P, cam, shadow, cube) { const q = this.car; if (q.sale) return; if (q.sea) seaShow(q); else if (q.ufo) queueUfo(q, q.x, q.y, q.z, q.rot, 5, false, shadow, true); else if (q.glide) queueFlyer(q, q.z + q.fly, PAINT[q.col], 1); else queueCar(q, cube ? 2 : 0); },
  view(dt) { // slow turn around it, further away when the picture is upright
    this.a += dt * (CALM ? 0 : .16); if (this.spot.sea) { const s = this.spot, H = s.sea, up = R.h > R.w, d = H.show * (up ? 1.45 : 1), dz = H.show * .13 + .5, a = this.a, p = [s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, SEA + H.sz + dz]; return axes(p, Math.atan2(-(s.x - p[0]), s.y - p[1]), -Math.atan(dz / d) - (up ? .13 : .035), 0, up ? .92 : .74); } const s = this.spot, up = R.h > R.w, d = this.d * (up ? 1.5 : 1), z = this.car.z + (this.car.ufo ? 2.5 : 1.0) + (this.car.fly || 0) * .8, a = this.a, p = [s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, z + (up ? .4 : .22)]; if (s.hall) { p[0] = clamp(p[0], HAUS.x - 25.4, HAUS.x + 17.6); p[1] = clamp(p[1], HAUS.y - 10.9, HAUS.y + 10.9); } const yaw = Math.atan2(-(s.x - p[0]), s.y - p[1]), near = Math.hypot(p[0] - s.x, p[1] - s.y) / d;
    const bk = isBike(this.car); if (bk) p[2] = this.car.z + (up ? 1.30 : .98); return axes(p, yaw, bk ? (up ? -.15 : -.125) : up ? -.17 : -.062, 0, (up ? .92 : .74) * lerp(1.25, 1, clamp(near, 0, 1)));
  }
};
const resale = q => Math.floor(q.price / 2);
function seaShow(q) { const H = HULLS[q.sea]; if (Sea.state !== 2 || q.sea === 'ski' && !Sea.ski || H.key && Yacht.state !== 2) return; q.z = SEA + swell(q.x, q.y, R.time) * H.sw; q.rot = carRot(q.h, swell(q.x, q.y + 4, R.time) * .3 * H.sw, swell(q.x + 3, q.y, R.time * 1.1) * .5 * H.sw); if (q.ski) queueSki(q, 0, false); else queueHull(q, 0, 1, false); }
function buyOrDrive() {
  const q = SHOP[Show.i]; if (!Show.car) return; if (!owns(q)) { if (q.ufo) { travel(ORTE.find(o => o.id === 'ufo')); return; } if (q.code) { codeShow(true); return; } if (S.credits < q.price) return; S.credits -= q.price; Own.has[q.m] = 1; Save.set('credits', S.credits); Save.set('own', Own.has); sndGood(); hud(); Show.set(Show.i); return; }
  driveOwn(q.m, Show.car.col);
}
function trySell() { // not bought yet: a free round; bought: half the price back, asked twice
  const q = SHOP[Show.i], b = $('carT'); if (!Show.car) return; if (!owns(q)) { sndUi(); probe(q, Show.car.col); return; } if (!q.price) return; if (performance.now() - Show.sell > 4000) { Show.sell = performance.now(); b.classList.add('hot'); b.textContent = 'Wirklich verkaufen?'; sndTick(); return; }
  delete Own.has[q.m]; Save.set('own', Own.has); S.credits = Math.min(MAXC, S.credits + resale(q)); Save.set('credits', S.credits); if (S.mine && ownKey(S.mine) === q.m && S.mine !== S.car) forget(S.mine); if (q.sea) for (const c of Sea.boats) if (c.hull === q.sea) { if (S.car === c || S.deck && S.deck.c === c) { S.car = null; S.mode = 'walk'; const p = standNear(c.home[0], c.home[1] + 12); goTo(p.x, p.y, Math.PI); } boatRest(c); } sndGood(); hud(); railFit(); Show.set(Show.i);
}
const ownKey = c => c.key || (c.ufo ? 'ufo' : c.model || (c.glide && !c.boat ? 'glide' : ''));
function bindGarage() {
  Own.has = Save.get('own', {}); Own.col = Save.get('cols', {}); const tap = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); f(e); });
  tap('carP', () => { sndUi(); Show.go(-1); }); tap('carQ', () => { sndUi(); Show.go(1); }); tap('carB', buyOrDrive); tap('carT', trySell); $('carC').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) Show.paint(+b.dataset.c); }); $('carG').addEventListener('click', e => { const b = e.target.closest('[data-k3]'); if (b) { sndUi(); Show.kind(b.dataset.k3); } });
}

// ---------------------------------------------------------------- trying out: ninety seconds, then it goes back
const Probe = { c: null, t: 0, q: null, from: null, sec: 90, day: 3 }; // seconds per round, rounds per day
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }, probeLeft = () => { const p = Save.get('probe', null); return p && p.d === today() ? Math.max(0, Probe.day - (p.n || 0)) : Probe.day; };
function probe(q, col) { if (!probeLeft()) { Show.set(Show.i); return; } const from = { x: S.x, y: S.y, yaw: S.yaw, foot: S.mode === 'walk' && !R.space, i: SHOP.indexOf(q), at: Show.home }; driveOwn(q.m, col, c => { Object.assign(Probe, { c, q, from, t: Probe.sec + .9 }); c.probe = true; Save.set('probe', { d: today(), n: Probe.day - probeLeft() + 1 }); const n = probeLeft(); bigMsg('Probefahrt', '90 Sekunden. ' + (n ? 'Heute hast du danach noch ' + (n === 1 ? 'eine' : n) : 'Das war die letzte für heute'), 3.4); }); }
function probeEnd(why) {
  const p = Probe, c = p.c, f = p.from; if (!c) return; p.c = null; show('probe', false); if (S.fading && why !== 'weg') { p.c = c; return; }
  const back = () => { const me = S.car === c || !!S.deck && S.deck.c === c; if (me) { S.car = null; S.mode = 'walk'; } if (c.boat) boatRest(c); if (c.plane) Planes.includes(c) && !c.spot && Planes.splice(Planes.indexOf(c), 1); forget(c); if (me && f.foot) goTo(f.x, f.y, f.yaw); else if (me) { const q = standNear(S.x, S.y); goTo(q.x, q.y, S.yaw); } hud(); };
  if (why === 'weg') { back(); return; } fade(() => { back(); setTimeout(() => { if (S.mode === 'walk' && !Hub.on && !S.fading) { Show.at = f.at; Show.i = f.i; hubOpen('cars'); } }, 500); }, 420);
}
function probeStep(dt) { const p = Probe, c = p.c; if (!c || S.paused) return; if (S.car !== c && !(S.deck && S.deck.c === c)) { probeEnd(S.fading ? '' : 'weg'); return; } const a = Math.ceil(p.t); p.t -= dt; if (p.t <= 0 && (!aloft(c) || p.t < -45)) { probeEnd(''); return; } const b = Math.ceil(p.t); if (a !== b) { show('probe', true); text('probe', p.t > 0 ? 'Probefahrt ' + clockText(Math.max(0, b)) : 'Probefahrt vorbei, bitte landen'); if (b <= 5 && b > 0) sndTick(); } }

// puts the player into his own car: in a parking space nearby, else on the next free piece of road
function driveOwn(m, col, then) {
  { const q = SHOP.find(o => o.m === m); if (q && q.sea) { seaGo(q.sea, col, then); return; } }
  if (R.space || S.mode === 'space') { spaceLeave(); S.x = 9.6; S.y = 23; } const ufo = m === 'ufo', fly = m === 'glide' || ufo, c0 = S.car; if (c0 && (Math.abs(c0.v) > 6 || aloft(c0))) { hubClose(); toast(aloft(c0) ? 'Erst landen' : 'Erst anhalten'); return; } const at = Show.home; hubClose();
  fade(() => {
    if (S.mine && S.mine !== c0) forget(S.mine); let p = null; const L = ufo ? 4.4 : fly ? 2.4 : (W.carInfo[m].hl - W.carInfo[m].back) / 2, wd = ufo ? 3.2 : fly ? 1.1 : W.carInfo[m].hw; if (c0) { if (!c0.boat) p = { x: c0.x, y: c0.y, h: c0.h }; S.car = null; forget(c0); }
    let sx = S.x, sy = S.y; if (at) { sx = -330; sy = -512; } else if (sy < -470 && !onBridge(sx, sy) && !onCause(sx, sy) && !onSite(sx, sy) && !onMar(sx, sy)) { if (sy > -700) { sx = clamp(sx, -430, 430); sy = -424; } else if (!Lands.some(f => f(sx, sy))) { sx = clamp(sx, -330, 900); sy = -925; } } // from the beach or the sea to the next street
    if (!p && !fly && !at && L < 2.9) { let bd = 70; for (const l of W.parkCell) for (const q of l) { const d = Math.hypot(q.x - sx, q.y - sy); if (d > 3 && d < bd) { bd = d; p = q; } } if (p) { const l = W.parkCell[p.cell]; l.splice(l.indexOf(p), 1); p = { x: p.x, y: p.y, h: p.h }; } }
    if (!p) p = roadSpot(sx, sy, L, wd); const c = ufo ? Object.assign(newUfo(col), { x: p.x, y: p.y, z: 0, h: p.h, fly: groundZ(p.x, p.y), rot: null }) : fly ? { x: p.x, y: p.y, z: groundZ(p.x, p.y), h: p.h, glide: true, col, fly: .5 } : { model: m, x: p.x, y: p.y, z: groundZ(p.x, p.y), h: p.h, col, state: 0, spin: 0, id: 900 }; if (fly) Gliders.push(c); else { physInit(c); Cars.list.push(c); } c.own = true; S.mine = c; R.shKey = ''; Job.route = null; board(c); if (then) then(c);
  }, 300);
}
function forget(c) { const drop = l => { const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); }; if (c.glide && !c.own || c.plane) { parkFlyer(c); return; } drop(Cars.list); drop(Gliders); if (c.cell !== undefined) drop(W.parkCell[c.cell]); if (S.mine === c) S.mine = null; }
function roadSpot(x, y, L, w) { // along the nearest street, in the right-hand lane, clear of everything
  for (let r = 0; r < 120; r += 3) for (let k = 0; k < (r ? 16 : 1); k++) { const a = k / 16 * 6.283, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (!isLand(X, Y) || !onRoad(X, Y) || groundZ(X, Y) < -.35) continue; let h = 0; const ex = Math.min(...XR.map((v, i) => Math.abs(X - v) - HW[XT[i]])), ey = Math.min(...YR.map((v, i) => Math.abs(Y - v) - HW[YT[i]])); if (Lands.some(f => f(X, Y))) h = Math.PI / 2; else if (ey < ex) { const j = YR.reduce((b, v, i) => Math.abs(Y - v) < Math.abs(Y - YR[b]) ? i : b, 0); h = Y < YR[j] ? -Math.PI / 2 : Math.PI / 2; } else { const i = XR.reduce((b, v, q) => Math.abs(X - v) < Math.abs(X - XR[b]) ? q : b, 0); h = X > XR[i] ? 0 : Math.PI; }
    const f = fwdOf(h); let ok = true; for (let o = -L; o <= L + .1 && ok; o += L / 2) { const q = { x: X + f[0] * o, y: Y + f[1] * o }; if (!onRoad(q.x, q.y) || collide(q, w + .2, .5)) ok = false; } if (ok && !nearCars(X, Y, 14).some(c => { const rx = c.x - X, ry = c.y - Y, al = Math.abs(rx * f[0] + ry * f[1]), la = Math.abs(rx * f[1] - ry * f[0]); return al < L + 5.5 && la < 2.5; })) return { x: X, y: Y, h }; }
  return { x, y, h: S.yaw };
}
