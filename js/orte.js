// Hub-Center: the places to jump to, the shop with its coins, and missions the player puts together.
'use strict';
// port, sea, markt: that part of the map has to be loaded first; space: a scene above the clouds
const ORTE = [
  { id: 'prom', name: 'Seepromenade', note: 'Palmen, Cafés, Autos und Motorräder', x: 73.8, y: -428.4, yaw: -1.08 },
  { id: 'laden', name: 'Offene Häuser', note: 'Hotel, Club, Spielhalle, Café: geh hinein', x: 152.4, y: -416.4, yaw: .12, haus: true },
  { id: 'strand', name: 'Strand', note: 'Sand, Meer und Jetskis', x: 46, y: -486, yaw: -2.2 },
  { id: 'steg', name: 'Bootsverleih', note: 'Boote und Jetskis mieten am Bootssteg', x: 86, y: -508, yaw: 3.14, sea: true },
  { id: 'tauch', name: 'Tauchbasis', note: 'Ausrüstung gratis, das Riff liegt vor der Tür', x: 81.5, y: -499.5, yaw: 2.36, tauch: true },
  { id: 'wrack', name: 'Wrack der Aurora', note: 'Tauchgang zum gesunkenen Dampfer', x: -618, y: -799, yaw: .656, meer: true, tief: [-9.2, -.04] },
  { id: 'tempel', name: 'Versunkener Tempel', note: 'Säulen und Schätze in 35 Metern Tiefe', x: 247, y: -1712, yaw: 3.06, meer: true, tief: [-31, -.05] },
  { id: 'auto', name: 'Autohaus', note: 'Autos ansehen, Probe fahren und kaufen', x: -352, y: -487, yaw: -1.57, markt: true },
  { id: 'yacht', name: 'Yachthafen', note: 'Yachten kaufen, Leuchtturm besteigen', x: -365, y: -567, yaw: 3.0, markt: true },
  { id: 'fisch', name: 'Fischmarkt', note: 'Der alte Platz am Meer', x: 58, y: -340, yaw: 2.6 },
  { id: 'ring', name: 'Ringplatz', note: 'Stadtmitte mit dem Ringturm', x: 34, y: 34, yaw: -.5 },
  { id: 'kanal', name: 'Kanalpark', note: 'Bäume und Wasser, der Gleiter wartet', x: -222, y: -84, yaw: .4 },
  { id: 'nadel', name: 'Himmelsnadel', note: 'Der höchste Turm, 810 Meter', x: -262, y: 18, yaw: .8 },
  { id: 'kupfer', name: 'Kupferturm', note: 'Hochhäuser im Osten', x: 372, y: -300, yaw: -.8 },
  { id: 'nord', name: 'Nordring', note: 'Ruhige Straßen, weite Sicht', x: -30, y: 432, yaw: 2.9 },
  { id: 'aussicht', name: 'Küstenstraße', note: 'Aussicht über Klippen und Meer', x: -1454.2, y: 24.1, yaw: 2.03, insel: true },
  { id: 'schnecke', name: 'Sternwarte', note: 'Oben auf dem Schneckenberg, 350 Meter', x: -1153.7, y: 1406.3, yaw: 2.12, insel: true },
  { id: 'see', name: 'Pinzdorf am See', note: 'Dorf mit Kirche, Gasthof und Steg', x: -1975, y: 1989, yaw: 2.75, insel: true },
  { id: 'gold', name: 'Goldfelden', note: 'Dorf zwischen Weizen, Raps und Lavendel', x: 1366, y: 1577, yaw: 2.0, insel: true },
  { id: 'gfeld', name: 'Flughafen Goldfelden', note: 'Flüge zurück in die Stadt', x: 1160, y: 1064, yaw: 1.45, insel: true, gold: true },
  { id: 'nordd', name: 'Nordhafen', note: 'Fischerdorf an der Nordküste', x: -1408, y: 5203, yaw: .6, insel: true },
  { id: 'ostd', name: 'Ostbucht', note: 'Häuser am Strand, Boote am Steg', x: 914, y: 4214, yaw: -.4, insel: true },
  { id: 'westd', name: 'Westbucht', note: 'Kleines Dorf an der Westküste', x: -3958, y: 1503, yaw: .5, insel: true },
  { id: 'pass', name: 'Passhütte', note: 'Berghütte auf 512 Metern', x: -2467.9, y: 3434.9, yaw: -3.05, insel: true },
  { id: 'falke', name: 'Burg Falkenstein', note: 'Durchs Tor und auf den Turm', x: -2840, y: 532, yaw: -2.8, insel: true },
  { id: 'felder', name: 'Goldfelder', note: 'Bauernhof mitten in den Feldern', x: 1277.2, y: 544.1, yaw: -2.06, insel: true },
  { id: 'kap', name: 'Leuchtturmkap', note: 'Auf den Leuchtturm über den Klippen', x: -1637.1, y: -764.1, yaw: 1.88, insel: true },
  { id: 'hafen', name: 'Flughafen', note: 'Ticket kaufen und mitfliegen, oder selbst fliegen', x: -7, y: -952, yaw: 3.14, port: true, flug: true },
  { id: 'halle', name: 'Flugzeughalle', note: 'Hubschrauber und Flugzeuge kaufen', x: 590, y: -950, yaw: Math.PI, luft: true },
  { id: 'heli', name: 'Heliport', note: 'Zehn Hubschrauber auf dem Wasser', x: 480, y: -471, yaw: Math.PI, heli: true },
  { id: 'pirat', name: 'Piratensteg', note: 'Piratenschiff entern, Hausboot besuchen', x: 350, y: -512, yaw: 3.05, flott: true },
  { id: 'kreuz', name: 'Kreuzfahrtkai', note: 'An Bord der riesigen Stella Maris', x: 612, y: -885.5, yaw: -.62, boote: true },
  { id: 'rampe', name: 'Raketenplatz', note: 'Rakete starten oder selbst mitfliegen', x: 252, y: -664, yaw: 2.86, site: true },
  { id: 'station', name: 'Raumstation', note: 'Schwerelos über der Erde', space: 'station', port: true },
  { id: 'ufo', name: 'UFO-Station', note: 'Hangar voller UFOs zum Mitnehmen', space: 'ufo', port: true },
  { id: 'rad', name: 'Ringstation', note: 'Gärten in einem Rad im All', space: 'ring', port: true },
  { id: 'mond', name: 'Mond', note: 'Hüpfen und Mondauto fahren', space: 'moon', port: true }
];
const ortReady = o => !(o.port && Port.state !== 2) && !(o.site && Site.state !== 2) && !(o.sea && Sea.state !== 2) && !(o.markt && Markt.state !== 2) && !(o.luft && Luft.state !== 2) && !(o.boote && Boote.state !== 2) && !(o.heli && Heli.state !== 2) && !(o.flott && Flott.state !== 2) && !(o.haus && Haus.state !== 2) && !(o.insel && !Insel.on) && !(o.gold && GF.state !== 2) && !(o.flug && FH.state !== 2) && !(o.tauch && Basis.state !== 2) && !(o.meer && RF.state !== 2);
function ortHere() { if (S.mode === 'float') return 'station'; if (Ufo.hall) return Ufo.hall === 'ufo' ? 'ufo' : 'rad'; if (R.space === 'moon') return 'mond'; if (R.space || S.mode === 'space') return ''; let b = '', bd = 130; for (const o of ORTE) if (!o.space) { const d = Math.hypot(o.x - S.x, o.y - S.y); if (d < bd) { bd = d; b = o.id; } } return b; }
function orteShow() {
  const h = ortHere(); text('orteN', Tor.via ? 'Wohin führt das Tor? Tippe auf einen Ort und du kommst dort heraus.' : 'Tippe auf einen Ort und du bist sofort dort. Dein Auto kommt mit.');
  $('orte').innerHTML = ORTE.map((o, i) => '<button class="ort' + (o.id === h ? ' here' : '') + '" data-ort="' + i + '"><img src="a/o/' + o.id + '.webp" alt="" loading="lazy" decoding="async"><span><b>' + o.name + '</b><i>' + (o.id === h ? 'Hier bist du gerade' : o.insel && !Stadt.offen ? 'Auf der großen Insel, noch aus' : o.note) + '</i></span></button>').join('');
}

// ---------------------------------------------------------------- the jump
// a vehicle that stays behind goes back to where it belongs
function putAway(c) {
  if (!c) return; c.v = c.vl = c.yr = 0; c.mine = false; c.left = true; c.state = 0; if (c.boat) { boatRest(c); return; } if (c.plane && c.own) { forget(c); return; } if (c.plane) { if (c.spot) { Object.assign(c, { x: c.spot.x, y: c.spot.y, h: c.spot.h, gate: true, auto: 0, air: false, thr: 0 }); } parkFlyer(c); return; }
  if (c.glide) { if (c.spot) Object.assign(c, { x: c.spot.x, y: c.spot.y, h: c.spot.h }); parkFlyer(c); return; } settle(c);
}
Gliders.forEach(g => { g.spot = g.spot || { x: g.x, y: g.y, h: g.h }; });
function travel(o) {
  if (S.fading || S.mode === 'title') return; if (Race.on && !Race.mine) { hubClose(); toast('Im Rennen wird gefahren, nicht gereist', 3.5); return; } if (Law.stars) { hubClose(); toast('Erst die Polizei abhängen, dann bringt dich das Hub-Center weiter', 4.5); return; }
  if (o.insel && !Stadt.offen) { text('orteN', 'Die große Insel ist auf diesem Gerät noch aus. In den Einstellungen kannst du sie unter „Große Insel“ einschalten.'); sndBuzz(); return; }
  if (!ortReady(o)) { text('orteN', o.name + ' wird geladen, einen Moment noch …'); if (travel.o === o) return; travel.o = o; ortHolt(o).then(() => { const w = travel.o === o; travel.o = null; if (w && Hub.on && ortReady(o)) travel(o); else if (w && Hub.on) text('orteN', o.name + ' lässt sich gerade nicht laden.'); }); return; }
  if (Coup.s === 7) { hubClose(); toast('Mit der Beute reist du nicht einfach so weiter. Fahr zum Versteck!', 4.5); return; } if (Coup.s > 1) coupAus('Du hast den Coup abgebrochen');
  const out = torExit(o); hubClose(); sndWarp(); if (o.space) { spaceTrip(o.space); return; }
  if (o.tief) { fade(() => tauchReise(o), 420); return; }
  fade(() => {
    ltEnde(); if (R.space || S.mode === 'space' || S.mode === 'float') spaceLeave(); const c = S.car, own = c && (c.glide && c.own && !c.boat || c.plane && c.own && c.plane.hover), take = own || c && c.model && !c.rover && !c.glide && !c.plane && !c.boat && S.mode !== 'fall'; if (c && !take) { putAway(c); S.car = null; } if (!take) { S.car = null; S.mode = 'walk'; }
    if (take && !own) { settle(c); c.v = c.vl = c.yr = 0; const i = W.carInfo[c.model], p = (o.insel ? landSpot : roadSpot)(o.x, o.y, (i.hl - i.back) / 2, i.hw); Object.assign(c, { x: p.x, y: p.y, h: p.h, z: groundZ(p.x, p.y), sa: 0, steer: 0 }); c.rot = carRot(c.h, 0, 0); S.mode = 'drive'; goTo(p.x, p.y, p.h); S.lookY = S.lookP = 0; S.cy = undefined; }
    else { const e = own ? null : out, q = e || standNear(o.x, o.y); goTo(q.x, q.y, e ? e.yaw : o.yaw); if (own) { Object.assign(c, { x: q.x, y: q.y, h: o.yaw, v: 0, vz: 0, fly: groundZ(q.x, q.y) + (c.plane ? 0 : .37) }); S.mode = 'fly'; if (c.plane) boardHover(c); } }
    hud(); jobText(); bigMsg(o.name, o.note, 3.2);
  }, 420);
}
const sndWarp = () => { sndPing(330, 0, .10); sndPing(495, .09, .10); sndPing(740, .18, .12); sndPing(1110, .29, .09); };

// ---------------------------------------------------------------- shop: coins with a code or for money
const PACKS = [{ n: 2000, eur: '1,99 €', h: [3] }, { n: 10000, eur: '4,99 €', h: [4, 7] }, { n: 50000, eur: '14,99 €', h: [6, 10, 5] }, { n: 200000, eur: '39,99 €', h: [7, 12, 10, 5] }], GIFT = 20000;
function coinPile(H) { // drawn stacks of coins
  const n = H.length, w = 34, x0 = 80 - (n - 1) * w * .5; let s = ''; H.forEach((h, i) => { const x = x0 + i * w, y = 92 - (i % 2) * 7; s += '<ellipse cx="' + x + '" cy="' + (y + 5) + '" rx="20" ry="7" fill="#0c0518" opacity=".4"/>'; for (let k = 0; k < h; k++) { const q = y - k * 6; s += '<path d="M' + (x - 18) + ' ' + (q - 5) + 'v5a18 6.4 0 0 0 36 0v-5z" fill="#c9742b"/><path d="M' + (x - 18) + ' ' + (q - 5) + 'v2.2a18 6.4 0 0 0 36 0v-2.2z" fill="#f0a63e"/><ellipse cx="' + x + '" cy="' + (q - 5) + '" rx="18" ry="6.4" fill="#ffd27a"/>'; } const t = y - (h - 1) * 6 - 5; s += '<ellipse cx="' + x + '" cy="' + t + '" rx="12.4" ry="4.1" fill="none" stroke="#e59a3a" stroke-width="1.7"/>'; }); return '<svg viewBox="0 0 160 104" class="pile" aria-hidden="true">' + s + '</svg>';
}
function shopShow() {
  text('codeR', '');
  text('shopC', S.credits < 1e9 ? kronen(S.credits) : muenzen(S.credits)); $('shopTop').classList.toggle('long', S.credits >= 1e6 && S.credits < 1e9); if ($('packs').firstChild) return; $('packs').innerHTML = PACKS.map((p, i) => '<button data-pack="' + i + '">' + coinPile(p.h) + '<b>' + kronen(p.n) + '</b><span>Münzen</span><em>' + p.eur + '</em></button>').join('');
}
function shopBuy(i) { const p = PACKS[i], n = $('shopN'); n.classList.remove('hot'); void n.offsetWidth; n.classList.add('hot'); n.textContent = kronen(p.n) + ' Münzen sollen ' + p.eur + ' kosten. Bezahlen ist aber noch nicht eingerichtet: Es wurde nichts abgebucht und du hast nichts bekommen.'; sndBuzz(); }
let coinRun = 0;
function coinsAdd(n) { // the number runs up
  const a = S.credits, b = Math.min(MAXC, a + n), t0 = performance.now(); S.credits = b; Save.set('credits', b); sndGood(); cancelAnimationFrame(coinRun); const step = t => { const k = clamp((t - t0) / 1100, 0, 1), v = lerp(a, b, 1 - Math.pow(1 - k, 3)); text('shopC', v < 1e9 ? kronen(v) : muenzen(v)); text('cr', muenzen(v)); text('cr2', muenzen(v)); $('shopTop').classList.toggle('long', v >= 1e6 && v < 1e9); if (k < 1) coinRun = requestAnimationFrame(step); else { hud(); railFit(); } }; coinRun = requestAnimationFrame(step);
}

// ---------------------------------------------------------------- a mission of one's own
const ZIELE = { all: 'Überall', meer: 'Am Meer', mitte: 'Stadtmitte', nord: 'Norden', west: 'Westen', ost: 'Osten', hafen: 'Flughafen' };
const inZiel = { all: () => true, meer: p => p.y < -230, mitte: p => Math.abs(p.x) < 250 && Math.abs(p.y - 10) < 215, nord: p => p.y > 215, west: p => p.x < -235, ost: p => p.x > 235, hafen: () => false };
const HAFEN = [[-250, -932, 'Tower'], [-70, -933, 'Ankunft'], [66, -933, 'Abflug'], [118, -899, 'Parkplatz'], [372, -932, 'Hangar eins'], [426, -932, 'Hangar zwei'], [640, -932, 'Palmenallee'], [900, -932, 'UFO-Landeplatz']].map(q => ({ x: q[0], y: q[1], name: q[2], street: 'Flughafen' }));
const FERN = [[110, 340], [320, 700], [640, 1500]], ZEIT = [1.7, 1, .68, 0], ZEITP = [.8, 1, 1.5, .6];
const Plan = Object.assign({ kind: 'paket', where: 'all', far: 1, n: 3, time: 1, law: 0 }, Save.get('plan', {}));
let planJob = null;
function planMake() {
  const K = KINDS[Plan.kind], air = Plan.kind === 'luft', all = air ? PADS.map(p => ({ ...p, street: 'Landeplatz' })) : Job.list || (Job.list = addresses()), near = (L, x, y, lo, hi, not) => { const M = L.filter(p => p !== not && Math.hypot(p.x - x, p.y - y) > lo && Math.hypot(p.x - x, p.y - y) < hi); if (M.length) return M[Math.floor(Math.random() * M.length)]; return L.filter(p => p !== not).sort((p, q) => Math.abs(Math.hypot(p.x - x, p.y - y) - (lo + hi) / 2) - Math.abs(Math.hypot(q.x - x, q.y - y) - (lo + hi) / 2))[0]; };
  let L = Plan.where === 'hafen' ? air ? all.filter(p => p.name === 'Flughafen' || p.name === 'Raketenplatz') : HAFEN : all.filter(inZiel[Plan.where]); if (L.length < 2) L = L.concat(all.filter(p => !L.includes(p)).slice(0, air ? 9 : 3)); const a = near(all, S.x, S.y, air ? 0 : 20, air ? 500 : 190), [lo, hi] = Plan.where === 'all' ? FERN[Plan.far] : [40, 900], stops = []; let p = a;
  for (let i = 0; i < Plan.n; i++) { const b = near(L, p.x, p.y, lo, hi, p) || L[0], d = air ? Math.hypot(p.x - b.x, p.y - b.y) : Math.abs(p.x - b.x) + Math.abs(p.y - b.y); stops.push({ ...b, d, limit: Plan.time === 3 ? 0 : Math.max(20, Math.round((air ? d / 13 + 45 : d / 8.5 + 28) * K.time * ZEIT[Plan.time] / 5) * 5), pay: Math.round(Math.max(60, d) / 10 * K.pay * ZEITP[Plan.time] * (1 + .35 * Plan.law) * (1 + .05 * (Plan.n - 1))) * 5 }); p = b; }
  return { own: true, kind: Plan.kind, a, stops, n: Plan.n, law: Plan.law, d: stops.reduce((s, q) => s + q.d, 0), pay: stops.reduce((s, q) => s + q.pay, 0) };
}
function planShow(same) {
  if (!same || !planJob) planJob = planMake(); const o = planJob, km = o.d > 950 ? (o.d / 1000).toFixed(1).replace('.', ',') + ' Kilometer' : Math.round(o.d / 10) * 10 + ' Meter', t = o.stops.reduce((s, q) => s + q.limit, 0); show('planFar', Plan.where === 'all');
  text('planP', kronen(o.pay)); text('planA', 'Abholen bei ' + o.a.name + ', dann ' + (o.n > 1 ? o.n + ' Stationen' : 'zu ' + o.stops[0].name) + '. Zusammen ' + km + (t ? ' in ' + clockText(t) + ' Minuten.' : ' ohne Zeitlimit.') + (Plan.law ? ' Die Polizei ist hinter dir her.' : '')); text('planNV', String(Plan.n)); $('planN').style.setProperty('--v', (Plan.n - 1) / 7 * 100 + '%');
}
function planSet(k, v) { Plan[k] = v; Save.set('plan', Plan); planShow(); }
function planStart() {
  if (S.mode === 'dive') { text('planA', 'Hier unten gibt es keine Pakete. Tauch erst auf.'); sndBuzz(); return; } if (R.space || S.mode === 'space' || S.mode === 'float') { text('planA', 'Hier oben gibt es keine Pakete. Reise zuerst zurück in die Stadt.'); sndBuzz(); return; } if (Plan.where === 'hafen' && Port.state !== 2) { text('planA', 'Der Flughafen wird noch geladen. Versuch es in ein paar Sekunden noch einmal.'); sndBuzz(); return; }
  const o = planJob || planMake(), q = o.stops[0]; planJob = null; takeJob({ kind: o.kind, a: o.a, b: q, limit: q.limit, pay: q.pay, d: o.d }); Object.assign(Job, { own: true, stops: o.stops, k: 0, n: o.n, law: o.law, sum: 0, first: true }); jobText(); hubClose(); sndInfo(); bigMsg('Mission gestartet', o.n > 1 ? o.n + ' Pakete, ' + kronen(o.pay) + ' Münzen' : kronen(o.pay) + ' Münzen', 3);
}
function bindOrte() {
  $('orte').addEventListener('click', e => { const b = e.target.closest('[data-ort]'); if (b) travel(ORTE[+b.dataset.ort]); }); $('packs').addEventListener('click', e => { const b = e.target.closest('[data-pack]'); if (b) shopBuy(+b.dataset.pack); });
  const tap = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); f(e); }); tap('shopCode', () => { sndUi(); codeShow(true, 'shop'); }); tap('planGo', planStart); tap('coupGo', () => Coup.s ? (coupAus('Du hast den Coup abgebrochen'), coupKarte()) : coupStart()); tap('purse2', () => { sndUi(); hubTab('shop'); });
  $('planW').innerHTML = Object.entries(ZIELE).map(q => '<button data-v="' + q[0] + '">' + q[1] + '</button>').join(''); choice('planK', Plan.kind, v => planSet('kind', v)); choice('planW', Plan.where, v => planSet('where', v)); choice('planF', Plan.far, v => planSet('far', +v)); choice('planT', Plan.time, v => planSet('time', +v)); choice('planL', Plan.law, v => planSet('law', +v)); const r = $('planN'); r.value = Plan.n; r.addEventListener('input', () => planSet('n', +r.value)); r.addEventListener('change', sndUi);
}
