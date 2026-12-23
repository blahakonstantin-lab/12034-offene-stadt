// The hub: map, jobs, garage, settings, help. The game stands still while it is open.
'use strict';
const Hub = { on: false, tab: 'go', offT: -1e9 };
function hubOpen(tab) {
  if (S.mode === 'title' || S.fading) return; if (document.exitPointerLock) document.exitPointerLock(); inputRest(); Hub.on = true; S.paused = true; document.body.classList.add('hubbed'); show('hub', true); hud(); hubTab(tab || Hub.tab); if (Snd.ctx) ramp(Snd.out.gain, 0, .1);
}
function hubClose() {
  Tor.via = null;
  if (!Hub.on) return; if (!$('code').hidden) { codeShow(false); return; } Hub.on = false; Show.end(); document.body.classList.remove('hubbed'); show('hub', false); S.paused = false; last = performance.now(); if (S.dirty) { S.dirty = false; Boot.reload(); return; } sndVol(Opt.vol); hud(); jobText(); sndUi();
}
function setPart(v) { show('setA', v !== 'guide'); show('setB', v === 'guide'); document.querySelector('[data-pane=set]').scrollTop = 0; document.querySelectorAll('#setS button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v))); }
function railFit() { // the tabs shrink until everything fits beside the coins
  const r = $('rail'), b = $('bar1').classList; r.style.fontSize = ''; b.remove('tight'); if (document.body.classList.contains('upright')) return;
  for (const f of [1.56, 1.46, 1.36, 1.26, 1.18, 1.1, 1.02, .94]) { r.style.fontSize = f + 'rem'; if (f === 1.36) b.add('tight'); if (r.scrollWidth <= r.clientWidth + 1) return; }
}
function hubTab(t) {
  if (t === 'help') { t = 'set'; setPart('guide'); }
  Hub.tab = t; $('hub').dataset.tab = t; railFit(); document.querySelectorAll('#rail button').forEach(b => b.setAttribute('aria-current', String(b.dataset.tab === t))); if (t === 'cars') Show.begin(); else Show.end();
  if (t === 'map') { if (!Big.seen) { Big.seen = true; Big.s = 0; } Big.pick = null; spotShow(); bigShow(S.x, S.y, Math.max(Big.s, .62)); } if (t === 'jobs') { jobsShow(); planShow(Hub.planT > S.time); Hub.planT = S.time + 60; } if (t === 'net') netShow(); if (t === 'go') orteShow(); if (t === 'shop') shopShow();
}

// ---------------------------------------------------------------- map: a tapped place
function spotShow() {
  const p = Big.pick, b = $('spotTaxi'); show('spotGo', !!p && !p.job); show('spotTaxi', !!p); if (!p) { text('spotT', 'Tippe auf die Karte'); text('spotA', 'Setz ein Ziel oder nimm ein Taxi dorthin.'); icon('spotI', 'flag'); return; }
  const d = Math.hypot(p.x - S.x, p.y - S.y) || 0, c = Math.max(10, Math.round(d / 20)); p.cost = S.credits >= c ? c : 0; text('spotT', p.name); text('spotA', (p.note ? p.note + ', ' : '') + dist(p)); icon('spotI', p.icon); b.textContent = p.cost ? 'Taxi für ' + p.cost : 'Taxi, gratis';
}
// a free place to stand near a point
function standNear(x, y) { for (let r = 0; r < 60; r += 1.5) for (let k = 0; k < (r ? 12 : 1); k++) { const a = k / 12 * 6.283 + r, p = { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r }; if (!isLand(p.x, p.y) || onRoad(p.x, p.y) && p.y > -462 && r < 40) continue; const q = { ...p }; if (!collide(q, .5, .5) && !nearCars(p.x, p.y, 6).some(c => Math.hypot(c.x - p.x, c.y - p.y) < 2.6)) return p; } return { x: S.x, y: S.y }; }
const Lands = []; // extra parts of the map: functions (x, y) => true where one can stand
function isLand(x, y) { if (Math.abs(x) < 506 && y > -512 && y < 486) return !(x > -209 && x < -171 && y > -432); return Lands.some(f => f(x, y)); }
function taxiTo(p) {
  if (Race.on && !Race.mine) { hubClose(); toast('Im Rennen wird selbst gefahren', 3.5); return; }
  if (Law.stars) { hubClose(); toast('Kein Taxi hält, solange dich die Polizei jagt'); return; }
  if (R.space || S.mode === 'space') spaceLeave();
  if (S.car && (Math.abs(S.car.v) > 3 || aloft(S.car))) { hubClose(); toast(aloft(S.car) ? 'Erst landen, dann kommt das Taxi' : 'Erst anhalten, dann kommt das Taxi'); return; } S.credits -= p.cost || 0; Save.set('credits', S.credits); hubClose(); sndDoor();
  fade(() => { if (S.car) { const c = S.car; c.v = c.vl = 0; c.mine = false; c.left = true; c.state = 0; if (c.glide || c.plane) parkFlyer(c); settle(c); S.car = null; S.mode = 'walk'; } const q = standNear(p.x, p.y); goTo(q.x, q.y, Math.atan2(-(p.x - q.x), p.y - q.y)); toast('Angekommen: ' + p.name); }, 500);
}
function goTo(x, y, yaw) { S.x = x; S.y = y; S.z = groundZ(x, y); S.vx = S.vy = S.vz = 0; S.air = false; if (isFinite(yaw)) S.yaw = yaw; S.pitch = 0; trafficInit(x, y); peopleInit(x, y, R.q.men); R.cubeInit = false; R.expoInit = false; R.shKey = ''; Job.route = null; hud(); }

// ---------------------------------------------------------------- jobs
const svg = i => '<svg><use href="#i-' + i + '"/></svg>', esc = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
function jobRow(j, b, live) { const K = KINDS[j.kind]; return '<div class="job"><span class="pic">' + svg(K.icon) + '</span><span><b>' + K.name + '</b><span class="way">' + esc(j.a.name) + ' nach ' + esc(j.b.name) + '</span><span class="note">' + (live || K.note) + '</span></span><span class="num"><b>' + kronen(j.pay) + svg('coin') + '</b>' + (j.d > 950 ? (j.d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(j.d / 10) * 10 + ' m') + (j.limit ? ', ' + clockText(j.limit) : '') + '</span>' + b + '</div>'; }
function jobsShow() {
  if (S.time - Hub.offT > 150 || !Job.offers.length) { fillOffers(); Hub.offT = S.time; }
  $('jobNow').innerHTML = Job.phase ? jobRow(Job, '<button class="alt" data-drop>Abbrechen</button>', (Job.own && Job.n > 1 ? 'Paket ' + (Job.k + 1) + ' von ' + Job.n + ', ' : '') + (Job.phase === 1 ? 'abholen in ' + dist(Job.a) : Job.limit ? 'noch ' + clockText(Job.t) : 'ohne Zeitlimit') + (Job.kind === 'glas' ? ', ' + Math.round(Job.cond * 100) + ' Prozent heil' : '')) : '';
  $('jobList').innerHTML = Job.offers.map((o, i) => jobRow(o, '<button class="main" data-take="' + i + '">Annehmen</button>')).join('');
  $('stats').innerHTML = [[kronen(Stats.done), 'Lieferungen'], [kronen(Stats.earned), 'Münzen verdient'], [(Stats.odo / 1000).toFixed(1).replace('.', ','), 'Kilometer'], [Stats.row + (Stats.row ? ', +' + Math.round(bonus() * 100) + ' %' : ''), 'Serie pünktlich'], [String(Stats.best), 'Beste Serie']].map(q => '<span><b>' + q[0] + '</b>' + q[1] + '</span>').join('');
}

// ---------------------------------------------------------------- garage
const SHOP = [
  { m: 'hat', price: 0, type: 'Kleinwagen' }, { m: 'm3', price: 300, type: 'Motorroller' }, { m: 'sed', price: 400, type: 'Limousine' }, { m: 'wag', price: 500, type: 'Kombi' }, { m: 'ski', sea: 'ski', price: 0, type: 'Jetski, liegt am Strand' }, { m: 'boot', sea: 'mb', price: 0, type: 'Motorboot, liegt am Steg' }, { m: 'suv2', price: 700, type: 'Stadtgeländewagen' }, { m: 'van', price: 600, type: 'Transporter' }, { m: 'box', price: 700, type: 'Kastenwagen' }, { m: 'bus', price: 900, type: 'Linienbus' }, { m: 'cla', price: 1000, type: 'Straßenkreuzer von 1966' }, { m: 'pick', price: 1300, type: 'Pick-up mit Surfbrettern' }, { m: 'cab', price: 1500, type: 'Straßenkreuzer, offen' }, { m: 'm2', price: 1200, type: 'Cruiser mit Satteltaschen' }, { m: 'suv', price: 1400, type: 'Geländewagen' }, { m: 'm1', price: 1800, type: 'Supersport-Motorrad' }, { m: 'mus', price: 2000, type: 'Muscle-Car' }, { m: 'gt', price: 2200, type: 'Gran Turismo' }, { m: 'targa', price: 2600, type: 'Offener Sportwagen' }, { m: 'sport', price: 3000, type: 'Supersportwagen' }, { m: 'pol', price: 3500, type: 'Mit Blaulicht und Sirene' }, { m: 'glide', price: 4000, type: 'Fliegt, wohin du willst' }, { m: 'ufo', price: 0, type: 'Fliegende Untertasse, auch fürs Weltall', ufo: true }, { m: 'raketa', price: 0, type: 'Raketenauto', code: true }
];
const Own = { has: {}, col: {} };
const owns = q => q.code || q.ufo ? !!Own.has[q.m] : !q.price || !!Own.has[q.m];
const Show = {
  on: false, i: 0, a: 2.3, t: 0, car: null, spot: { x: 62, y: -453.5, h: 2.5 },
  begin() { if (this.on || !W.carInfo) return; this.on = true; this.a = -2.0; fleetLoad(); Guard.quiet(motoLoad()); this.set(this.i); R.cubeInit = false; R.expoInit = false; R.shKey = ''; },
  end() { if (!this.on) return; this.on = false; this.car = null; S.cy = undefined; R.cubeInit = false; R.expoInit = false; R.shKey = ''; },
  set(i) {
    this.i = (i + SHOP.length) % SHOP.length; const q = SHOP[this.i], s = this.spot, ok = owns(q), fly = q.m === 'glide' || !!q.ufo, sp = q.ufo ? { top: 82, p: 18, grip: 1.1, name: 'UFO' } : q.sea ? { top: HULLS[q.sea].top, p: HULLS[q.sea].acc, grip: q.sea === 'ski' ? 1.15 : .8, name: HULLS[q.sea].name } : SPEC[q.m] || { top: 56, p: 17, grip: 1.1, name: 'Gleiter' }, col = Own.col[q.m] === undefined ? { sport: 5, gt: 4, raketa: 1, ski: 14, boot: 12, m1: 5, m2: 13, m3: 12, glide: 7, ufo: 2, hat: 9, sed: 6, bus: 5, cla: 13, cab: 12, mus: 9, pick: 4, targa: 14, pol: 1, wag: 11, van: 0, suv: 3 }[q.m] || 0 : Own.col[q.m], wait = q.ufo ? Ufo.state !== 2 : q.sea ? Sea.state !== 2 || q.sea === 'ski' && !Sea.ski : !fly && !!STAND[q.m] && (!Fleet.ok || !Moto.ok && !!sp.bike);
    if (q.ufo) { this.car = Object.assign(newUfo(col), { x: s.x, y: s.y, z: groundZ(s.x, s.y), h: s.h }); } else this.car = q.sea ? { sea: q.sea, x: s.x, y: s.y, z: groundZ(s.x, s.y) + (q.sea === 'ski' ? .19 : .50), h: s.h, col, state: 0, steer: .3, fly: 0 } : { model: fly ? 'sport' : q.m, glide: fly, x: s.x, y: s.y, z: groundZ(s.x, s.y), h: s.h, col: q.code && !ok ? 1 : col, state: ok ? 2 : 0, steer: .32, fly: fly ? .8 : 0 }; this.car.rot = carRot(s.h, 0, sp.bike ? -.19 : 0); this.d = q.ufo ? 15.5 : q.sea ? (q.sea === 'ski' ? 5.0 : 9.4) : fly ? 7.4 : Math.max(sp.bike ? 3.9 : 6.2, (W.carInfo[this.car.model].hl - W.carInfo[this.car.model].back) * 1.42 + .4);
    text('carN', ok || !q.code ? sp.name : 'Geheim'); text('carK', q.ufo && !ok ? 'Hol es dir an der UFO-Station im Weltall' : ok || !q.code ? q.type + (q.m === 'raketa' ? ', 800 km/h schnell, fährt und fliegt' : '') : 'Dieses Auto gibt es nur mit Code'); $('hub').classList.toggle('locked', !!(q.code || q.ufo) && !ok); const br = $('carB'); br.disabled = !ok && !q.code && S.credits < q.price; br.textContent = ok ? (fly ? 'Abheben' : 'Losfahren') : q.ufo ? 'Zur UFO-Station' : q.code ? 'Code eingeben' : S.credits < q.price ? 'Kostet ' + kronen(q.price) + ', dir fehlen ' + kronen(q.price - S.credits) : 'Kaufen für ' + kronen(q.price);
    if (wait) { br.disabled = true; br.textContent = 'Wird noch geladen'; } $('carS').innerHTML = [['Tempo', sp.boost ? 1 : sp.top / 82], ['Antritt', sp.boost ? 1 : sp.p / 18], ['Griff', (sp.grip - .55) / .7]].map(b => '<div>' + b[0] + '<i style="--v:' + Math.round(clamp(b[1], .08, 1) * 100) + '%"></i></div>').join('');
    $('carC').innerHTML = PAINT.map((c, k) => '<button data-c="' + k + '" aria-label="' + PAINTN[k] + '" aria-pressed="' + (k === this.car.col) + '" style="background:rgb(' + c.map(v => Math.round(Math.pow(Math.min(1, v * 1.25), 1 / 2.2) * 255)).join() + ')"></button>').join('');
  },
  paint(k) { const q = SHOP[this.i]; Own.col[q.m] = k; Save.set('cols', Own.col); this.set(this.i); sndUi(); },
  view(dt) { // slow turn around the car, further when the picture is upright
    this.a += dt * (CALM ? 0 : .16); const s = this.spot, up = R.h > R.w, d = this.d * (up ? 1.5 : 1), z = this.car.z + (this.car.ufo ? 2.5 : 1.0) + (this.car.fly || 0) * .8, a = this.a, p = [s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, z + (up ? .4 : .22)], yaw = Math.atan2(-(s.x - p[0]), s.y - p[1]); const bk = isBike(this.car); if (bk) p[2] = this.car.z + (up ? 1.30 : .98); return axes(p, yaw, bk ? (up ? -.15 : -.125) : up ? -.17 : -.062, 0, up ? .92 : .74);
  }
};
const PAINTN = ['Perlweiß', 'Schwarz', 'Silber', 'Graphit', 'Tiefblau', 'Rot', 'Dunkelgrün', 'Eisblau', 'Sand', 'Orange', 'Grau', 'Weinrot', 'Flamingo', 'Türkis', 'Gelb', 'Violett'];
function seaShow(q) { if (Sea.state !== 2 || q.sea === 'ski' && !Sea.ski) return; if (q.sea === 'ski') { queueSki(q, 0, false); return; } put(TP, q.rot, q.x, q.y, q.z, 1, PAINT[q.col], 0); queue('mb0', TP, 0, 1, KSEA); }
function buyOrDrive() {
  const q = SHOP[Show.i]; if (!owns(q)) { if (q.ufo) { travel(ORTE.find(o => o.id === 'ufo')); return; } if (q.code) { codeShow(true); return; } if (S.credits < q.price) return; S.credits -= q.price; Own.has[q.m] = 1; Save.set('credits', S.credits); Save.set('own', Own.has); sndGood(); hud(); Show.set(Show.i); return; }
  driveOwn(q.m, Show.car.col);
}
// puts the player into his own car: in a parking space nearby, else on the next free piece of road
function driveOwn(m, col) {
  { const q = SHOP.find(o => o.m === m); if (q && q.sea) { seaGo(q.sea === 'ski', col); return; } }
  if (R.space || S.mode === 'space') { spaceLeave(); S.x = 9.6; S.y = 23; } const ufo = m === 'ufo', fly = m === 'glide' || ufo, c0 = S.car; if (c0 && (Math.abs(c0.v) > 6 || aloft(c0))) { hubClose(); toast(aloft(c0) ? 'Erst landen' : 'Erst anhalten'); return; } hubClose();
  fade(() => {
    if (S.mine && S.mine !== c0) forget(S.mine); let p = null; const L = ufo ? 4.4 : fly ? 2.4 : (W.carInfo[m].hl - W.carInfo[m].back) / 2, wd = ufo ? 3.2 : fly ? 1.1 : W.carInfo[m].hw; if (c0) { if (!c0.boat) p = { x: c0.x, y: c0.y, h: c0.h }; S.car = null; forget(c0); }
    let sx = S.x, sy = S.y; if (sy < -470 && !onBridge(sx, sy) && !onCause(sx, sy) && !onSite(sx, sy)) { if (sy > -700) { sx = clamp(sx, -430, 430); sy = -424; } else if (!Lands.some(f => f(sx, sy))) { sx = clamp(sx, -330, 900); sy = -925; } } // from the beach or the sea to the next street
    if (!p && !fly && L < 2.9) { let bd = 70; for (const l of W.parkCell) for (const q of l) { const d = Math.hypot(q.x - sx, q.y - sy); if (d > 3 && d < bd) { bd = d; p = q; } } if (p) { const l = W.parkCell[p.cell]; l.splice(l.indexOf(p), 1); p = { x: p.x, y: p.y, h: p.h }; } }
    if (!p) p = roadSpot(sx, sy, L, wd); const c = ufo ? Object.assign(newUfo(col), { x: p.x, y: p.y, z: 0, h: p.h, fly: groundZ(p.x, p.y), rot: null }) : fly ? { x: p.x, y: p.y, z: groundZ(p.x, p.y), h: p.h, glide: true, col, fly: .5 } : { model: m, x: p.x, y: p.y, z: groundZ(p.x, p.y), h: p.h, col, state: 0, spin: 0, id: 900 }; if (fly) Gliders.push(c); else { physInit(c); Cars.list.push(c); } c.own = true; S.mine = c; R.shKey = ''; Job.route = null; board(c);
  }, 300);
}
function forget(c) { const drop = l => { const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); }; if (c.glide && !c.own || c.plane) { parkFlyer(c); return; } drop(Cars.list); drop(Gliders); if (c.cell !== undefined) drop(W.parkCell[c.cell]); if (S.mine === c) S.mine = null; }
function roadSpot(x, y, L, w) { // along the nearest street, in the right-hand lane, clear of everything
  for (let r = 0; r < 120; r += 3) for (let k = 0; k < (r ? 16 : 1); k++) { const a = k / 16 * 6.283, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (!isLand(X, Y) || !onRoad(X, Y) || groundZ(X, Y) < -.35) continue; let h = 0; const ex = Math.min(...XR.map((v, i) => Math.abs(X - v) - HW[XT[i]])), ey = Math.min(...YR.map((v, i) => Math.abs(Y - v) - HW[YT[i]])); if (Lands.some(f => f(X, Y))) h = Math.PI / 2; else if (ey < ex) { const j = YR.reduce((b, v, i) => Math.abs(Y - v) < Math.abs(Y - YR[b]) ? i : b, 0); h = Y < YR[j] ? -Math.PI / 2 : Math.PI / 2; } else { const i = XR.reduce((b, v, q) => Math.abs(X - v) < Math.abs(X - XR[b]) ? q : b, 0); h = X > XR[i] ? 0 : Math.PI; }
    const f = fwdOf(h); let ok = true; for (let o = -L; o <= L + .1 && ok; o += L / 2) { const q = { x: X + f[0] * o, y: Y + f[1] * o }; if (!onRoad(q.x, q.y) || collide(q, w + .2, .5)) ok = false; } if (ok && !nearCars(X, Y, 14).some(c => { const rx = c.x - X, ry = c.y - Y, al = Math.abs(rx * f[0] + ry * f[1]), la = Math.abs(rx * f[1] - ry * f[0]); return al < L + 5.5 && la < 2.5; })) return { x: X, y: Y, h }; }
  return { x, y, h: S.yaw };
}

// ---------------------------------------------------------------- the secret code
const Code = { v: '', at: 'cars' };
function codeShow(on, at) { Code.at = at || 'cars'; $('codeGo').textContent = Code.at === 'shop' ? 'Einlösen' : Code.at === 'net' ? 'Beitreten' : 'Freischalten'; show('code', on); Code.v = ''; $('code').classList.remove('no'); text('codeN', Code.at === 'net' ? 'Gib den Code deines Freundes ein.' : 'Gib den Code ein.'); codeText(); }
function codeText() { text('codeV', !Code.v ? '' : Code.at === 'net' ? Code.v : Code.v[0] + Code.v.slice(1).toLowerCase()); $('codeGo').disabled = Code.v.length < (Code.at === 'net' ? 5 : 3); }
function codeKey(k) { const b = document.querySelector('#codeK [data-k="' + k + '"]'); if (b) { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 110); } $('code').classList.remove('no'); if (k === 'del') Code.v = Code.v.slice(0, -1); else if (Code.v.length < (Code.at === 'net' ? 5 : 12)) Code.v += k; sndTick(); codeText(); }
function codeTry() { // only a checksum of the word is kept here
  if (Code.at === 'net') { const v = Code.v; if (v.length !== 5) { text('codeN', 'Der Code hat fünf Buchstaben.'); sndBuzz(); return; } codeShow(false); netGo('join', v); return; }
  let h = 2166136261; for (const c of Code.v.toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; if (h !== 295911076) { text('codeN', 'Dieser Code passt nicht. Versuch es noch einmal.'); const e = $('code'); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); Code.v = ''; codeText(); sndBuzz(); return; }
  if (Code.at === 'shop') { codeShow(false); coinsAdd(GIFT); $('shopN').classList.remove('hot'); $('shopN').textContent = 'Code eingelöst. ' + kronen(GIFT) + ' Münzen gehören dir.'; return; }
  Own.has.raketa = 1; Save.set('own', Own.has); codeShow(false); Show.i = SHOP.findIndex(q => q.m === 'raketa'); Show.set(Show.i); Show.a = -.6; sndGood(); sndBoost(); text('carK', 'Freigeschaltet. „Rakete“ zündet den Schub, „Fliegen“ hebt ab.');
}

function choice(id, val, cb) { const b = [...$(id).querySelectorAll('button')], set = v => b.forEach(q => q.setAttribute('aria-pressed', String(q.dataset.v === String(v)))); set(val); b.forEach(q => q.addEventListener('click', e => { e.stopPropagation(); set(q.dataset.v); sndUi(); cb(q.dataset.v); })); return set; }
function bindHub() {
  const tap = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); f(e); }); document.querySelectorAll('#rail button').forEach(b => b.addEventListener('click', () => { sndUi(); hubTab(b.dataset.tab); }));
  document.querySelectorAll('#setS button').forEach(b => b.addEventListener('click', () => { sndUi(); setPart(b.dataset.v); })); setPart('opts'); tap('hubB', () => hubOpen()); tap('hubX', hubClose); tap('radar', () => hubOpen('map')); tap('task', () => hubOpen('jobs')); tap('zIn', () => { bigZoom(1.5); bigDraw(); }); tap('zOut', () => { bigZoom(1 / 1.5); bigDraw(); }); tap('zMe', () => bigShow(S.x, S.y, Math.max(Big.s, 1))); bindBig();
  tap('spotGo', () => { const p = Big.pick; if (!p) return; S.way = { x: p.x, y: p.y, name: p.name, street: '' }; Job.route = null; if (Job.phase) { toast('Gemerkt. Das Ziel erscheint nach dem Auftrag.'); } hubClose(); jobText(); }); tap('spotTaxi', () => Big.pick && taxiTo(Big.pick));
  $('jobList').addEventListener('click', e => { const b = e.target.closest('[data-take]'); if (!b) return; takeJob(Job.offers[+b.dataset.take]); Job.offers = []; Job.first = true; hubClose(); sndInfo(); }); $('jobNow').addEventListener('click', e => { if (e.target.closest('[data-drop]')) { dropJob(); sndUi(); jobsShow(); } });
  tap('carP', () => { sndUi(); Show.set(Show.i - 1); }); tap('carQ', () => { sndUi(); Show.set(Show.i + 1); }); tap('carB', buyOrDrive); $('carC').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) Show.paint(+b.dataset.c); });
  $('codeK').innerHTML = ['QWERTZUIOP', 'ASDFGHJKL', 'YXCVBNM'].map((r, i) => '<div>' + [...r].map(k => '<button data-k="' + k + '">' + k + '</button>').join('') + (i === 2 ? '<button class="wide" data-k="del" aria-label="Letzten Buchstaben löschen">' + svg('del') + '</button>' : '') + '</div>').join('');
  $('codeK').addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (b) { e.preventDefault(); codeKey(b.dataset.k); } }); $('codeK').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b && !e.detail) codeKey(b.dataset.k); }); tap('codeX', () => codeShow(false)); tap('codeGo', codeTry);
  Own.has = Save.get('own', {}); Own.col = Save.get('cols', {}); bindOrte(); bindNet();
}
