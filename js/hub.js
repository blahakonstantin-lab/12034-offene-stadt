// The hub: map, jobs, garage, settings, help. The game stands still while it is open.
'use strict';
const Hub = { on: false, tab: 'go', offT: -1e9 };
function hubOpen(tab) {
  if (S.mode === 'title' || S.fading) return; extraClose(); if (document.exitPointerLock) document.exitPointerLock(); inputRest(); Hub.on = true; S.paused = true; document.body.classList.add('hubbed'); show('hub', true); hud(); hubTab(tab || Hub.tab); if (Snd.ctx) ramp(Snd.out.gain, 0, .1);
}
function hubClose() {
  Tor.via = null;
  if (!Hub.on) return; if (!$('code').hidden) { codeShow(false); return; } Hub.on = false; fxPart(false); Show.end(); document.body.classList.remove('hubbed'); show('hub', false); S.paused = false; last = performance.now(); if (S.dirty) { S.dirty = false; Boot.reload(); return; } sndVol(Opt.vol); hud(); jobText(); sndUi();
}
function setPart(v) { show('setA', v === 'opts'); show('setB', v === 'guide'); show('setC', v === 'fx'); Hub.part = v; fxPart(v === 'fx' && Hub.on && Hub.tab === 'set'); document.querySelector('[data-pane=set]').scrollTop = 0; document.querySelectorAll('#setS button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v))); }
function railFit() { // the tabs shrink until everything fits beside the coins
  const r = $('rail'), b = $('bar1').classList; r.style.fontSize = ''; b.remove('tight'); if (document.body.classList.contains('upright')) return;
  for (const f of [1.56, 1.46, 1.36, 1.26, 1.18, 1.1, 1.02, .94]) { r.style.fontSize = f + 'rem'; if (f === 1.36) b.add('tight'); if (r.scrollWidth <= r.clientWidth + 1) return; }
}
function hubTab(t) {
  if (t === 'help') { t = 'set'; setPart('guide'); }
  Hub.tab = t; $('hub').dataset.tab = t; fxPart(t === 'set' && Hub.part === 'fx'); railFit(); document.querySelectorAll('#rail button').forEach(b => b.setAttribute('aria-current', String(b.dataset.tab === t))); if (t === 'cars') Show.begin(); else Show.end();
  if (t === 'map') { if (!Big.seen) { Big.seen = true; Big.s = 0; } Big.pick = null; spotShow(); bigShow(S.x, S.y, Math.max(Big.s, .62)); } if (t === 'jobs') { jobsShow(); planShow(Hub.planT > S.time); Hub.planT = S.time + 60; } if (t === 'net') netShow(); if (t === 'go') orteShow(); if (t === 'shop') shopShow();
}

// ---------------------------------------------------------------- map: a tapped place
function spotShow() {
  const p = Big.pick, b = $('spotTaxi'); show('spotGo', !!p && !p.job); show('spotTaxi', !!p); if (!p) { text('spotT', 'Tippe auf die Karte'); text('spotA', 'Setz ein Ziel oder nimm ein Taxi dorthin.'); icon('spotI', 'flag'); return; }
  const d = Math.hypot(p.x - S.x, p.y - S.y) || 0, c = Math.max(10, Math.round(d / 20)); p.cost = S.credits >= c ? c : 0; text('spotT', p.name); text('spotA', (p.note ? p.note + ', ' : '') + dist(p)); icon('spotI', p.icon); if (p.tief) p.cost = 0; b.textContent = p.tief ? 'Hintauchen' : p.cost ? 'Taxi für ' + p.cost : 'Taxi, gratis';
}
// a free place to stand near a point
function standNear(x, y) { for (let r = 0; r < 60; r += 1.5) for (let k = 0; k < (r ? 12 : 1); k++) { const a = k / 12 * 6.283 + r, p = { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r }; if (!isLand(p.x, p.y) || onRoad(p.x, p.y) && p.y > -462 && r < 40) continue; const q = { ...p }; if (!collide(q, .5, floorZ(q.x, q.y) + .5) && !nearCars(p.x, p.y, 6).some(c => Math.hypot(c.x - p.x, c.y - p.y) < 2.6)) return p; } return { x: S.x, y: S.y }; }
const Lands = []; // extra parts of the map: functions (x, y) => true where one can stand
function isLand(x, y) { if (Math.abs(x) < 509.7 && y > -512 && y < 489.7) return !(x > -209 && x < -171 && y > -432); return Lands.some(f => f(x, y)); }
function taxiTo(p) {
  if (Race.on && !Race.mine) { hubClose(); toast('Im Rennen wird selbst gefahren', 3.5); return; }
  if (Law.stars) { hubClose(); toast('Kein Taxi hält, solange dich die Polizei jagt'); return; }
  if (Coup.s === 7) { hubClose(); toast('Kein Taxi nimmt dich mit der Beute mit. Fahr selbst zum Versteck!', 4); return; }
  if (p.tief) { tiefHin(p.tief); return; }
  if (R.space || S.mode === 'space') spaceLeave();
  if (S.car && (Math.abs(S.car.v) > 3 || aloft(S.car))) { hubClose(); toast(aloft(S.car) ? 'Erst landen, dann kommt das Taxi' : 'Erst anhalten, dann kommt das Taxi'); return; } S.credits -= p.cost || 0; Save.set('credits', S.credits); hubClose(); sndDoor();
  fade(() => { if (S.car) { const c = S.car; c.v = c.vl = 0; c.mine = false; c.left = true; c.state = 0; if (c.glide || c.plane) parkFlyer(c); settle(c); S.car = null; S.mode = 'walk'; } const q = standNear(p.x, p.y); goTo(q.x, q.y, Math.atan2(-(p.x - q.x), p.y - q.y)); toast('Angekommen: ' + p.name); }, 500);
}
function goTo(x, y, yaw) { if (S.mode === 'dive') { S.mode = 'walk'; diveWeg(); } S.deck = null; S.roof = S.fall = false; S.chute = 0; S.x = x; S.y = y; S.z = groundZ(x, y); S.vx = S.vy = S.vz = 0; S.air = false; if (isFinite(yaw)) S.yaw = yaw; S.pitch = 0; trafficInit(x, y); peopleInit(x, y, R.q.men); R.cubeInit = false; R.expoInit = false; R.shKey = ''; Job.route = null; hud(); }

// ---------------------------------------------------------------- jobs
const svg = i => '<svg><use href="#i-' + i + '"/></svg>', esc = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
function jobRow(j, b, live) { const K = KINDS[j.kind]; return '<div class="job"><span class="pic">' + svg(K.icon) + '</span><span><b>' + K.name + '</b><span class="way">' + esc(j.a.name) + ' nach ' + esc(j.b.name) + '</span><span class="note">' + (live || K.note) + '</span></span><span class="num"><b>' + kronen(j.pay) + svg('coin') + '</b>' + (j.d > 950 ? (j.d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(j.d / 10) * 10 + ' m') + (j.limit ? ', ' + clockText(j.limit) : '') + '</span>' + b + '</div>'; }
function jobsShow() {
  if (S.time - Hub.offT > 150 || !Job.offers.length) { fillOffers(); Hub.offT = S.time; }
  $('jobNow').innerHTML = Job.phase ? jobRow(Job, '<button class="alt" data-drop>Abbrechen</button>', (Job.own && Job.n > 1 ? 'Paket ' + (Job.k + 1) + ' von ' + Job.n + ', ' : '') + (Job.phase === 1 ? 'abholen in ' + dist(Job.a) : Job.limit ? 'noch ' + clockText(Job.t) : 'ohne Zeitlimit') + (Job.kind === 'glas' ? ', ' + Math.round(Job.cond * 100) + ' Prozent heil' : '')) : '';
  coupKarte(); $('jobList').innerHTML = Job.offers.map((o, i) => jobRow(o, '<button class="main" data-take="' + i + '">Annehmen</button>')).join('');
  $('stats').innerHTML = [[kronen(Stats.done), 'Lieferungen'], [kronen(Stats.earned), 'Münzen verdient'], [(Stats.odo / 1000).toFixed(1).replace('.', ','), 'Kilometer'], [Stats.row + (Stats.row ? ', +' + Math.round(bonus() * 100) + ' %' : ''), 'Serie pünktlich'], [String(Stats.best), 'Beste Serie']].map(q => '<span><b>' + q[0] + '</b>' + q[1] + '</span>').join('');
}

// ---------------------------------------------------------------- settings and buttons
function choice(id, val, cb) { const b = [...$(id).querySelectorAll('button')], set = v => b.forEach(q => q.setAttribute('aria-pressed', String(q.dataset.v === String(v)))); set(val); b.forEach(q => q.addEventListener('click', e => { e.stopPropagation(); set(q.dataset.v); sndUi(); cb(q.dataset.v); })); return set; }
function bindHub() {
  const tap = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); f(e); }); document.querySelectorAll('#rail button').forEach(b => b.addEventListener('click', () => { sndUi(); hubTab(b.dataset.tab); }));
  document.querySelectorAll('#setS button').forEach(b => b.addEventListener('click', () => { sndUi(); setPart(b.dataset.v); })); setPart('opts'); tap('hubB', () => hubOpen()); tap('hubX', hubClose); tap('radar', () => hubOpen('map')); tap('task', () => hubOpen('jobs')); tap('zIn', () => { bigZoom(1.5); bigDraw(); }); tap('zOut', () => { bigZoom(1 / 1.5); bigDraw(); }); tap('zMe', () => bigShow(S.x, S.y, Math.max(Big.s, 1))); bindBig();
  tap('spotGo', () => { const p = Big.pick; if (!p) return; S.way = { x: p.x, y: p.y, name: p.name, street: '' }; Job.route = null; if (Job.phase) { toast('Gemerkt. Das Ziel erscheint nach dem Auftrag.'); } hubClose(); jobText(); }); tap('spotTaxi', () => Big.pick && taxiTo(Big.pick));
  $('jobList').addEventListener('click', e => { const b = e.target.closest('[data-take]'); if (!b) return; takeJob(Job.offers[+b.dataset.take]); Job.offers = []; Job.first = true; hubClose(); sndInfo(); }); $('jobNow').addEventListener('click', e => { if (e.target.closest('[data-drop]')) { dropJob(); sndUi(); jobsShow(); } });
  bindGarage(); $('miete').addEventListener('click', e => { e.stopPropagation(); mietFenster(); }); $('flug').addEventListener('click', e => { e.stopPropagation(); flugVor(); });
  $('codeK').innerHTML = ['1234567890', 'QWERTZUIOP', 'ASDFGHJKL', 'YXCVBNM'].map((r, i) => '<div>' + [...r].map(k => '<button data-k="' + k + '">' + k + '</button>').join('') + (i === 3 ? '<button class="wide" data-k="del" aria-label="Letzten Buchstaben löschen">' + svg('del') + '</button>' : '') + '</div>').join('');
  $('codeK').addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (b) { e.preventDefault(); codeKey(b.dataset.k); } }); $('codeK').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b && !e.detail) codeKey(b.dataset.k); }); tap('codeX', () => codeShow(false)); tap('codeGo', codeTry); tap('codeE', () => { Code.open = !Code.open; codeText(); });
  bindOrte(); bindNet(); bindFx();
}
