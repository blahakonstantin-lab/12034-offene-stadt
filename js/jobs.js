// Courier jobs: kinds, offers, the running job, series and pay. Also the figures that are kept between visits.
'use strict';
const KINDS = {
  paket: { name: 'Paket', icon: 'box', time: 1, pay: 1, note: 'Ganz normale Lieferung' },
  eil: { name: 'Eilsendung', icon: 'bolt', time: .72, pay: 1.55, note: 'Wenig Zeit, guter Lohn' },
  glas: { name: 'Zerbrechlich', icon: 'glass', time: 1.3, pay: 1.45, note: 'Jeder Stoß kostet Lohn' },
  luft: { name: 'Luftpost', icon: 'wing', time: 1, pay: 1.9, note: 'Nur mit dem Gleiter' }
};
// places where a glider can stand
const PADS = [{ x: 74, y: 43, name: 'Ringplatz' }, { x: -222, y: -188, name: 'Kanalpark' }, { x: 17, y: -465.5, name: 'Strand' }, { x: 30, y: 443, name: 'Nordring' }, { x: 78, y: -352, name: 'Fischmarkt' }, { x: 382, y: -340, name: 'Kupferturm' }, { x: 266, y: 335, name: 'Turm Lyra' }];
const Job = { phase: 0, kind: 'paket', a: null, b: null, t: 0, limit: 0, pay: 0, cond: 1, wait: 0, free: false, offers: [], route: null, own: false, stops: null, k: 0, n: 1, law: 0, sum: 0 };
const Stats = { done: 0, earned: 0, odo: 0, row: 0, best: 0 };

function addresses() { return W.signs.filter(s => Math.abs(s[0]) < 470 && s[1] > -400 && s[1] < 455).map(s => { const nx = s[4], ny = -s[3]; return { x: s[0] + nx * 1.7, y: s[1] + ny * 1.7, name: SHOPS[s[6]], street: streetAt(s[0] + nx * 3, s[1] + ny * 3) }; }).filter(a => a.street); }
function pickPlace(L, x, y, lo, hi, not) { let b = null; for (let k = 0; k < 300; k++) { const a = L[Math.floor(Math.random() * L.length)], d = Math.hypot(a.x - x, a.y - y); if (a !== not && d > lo && d < hi) return a; if (!b && a !== not) b = a; } return b; }

function makeJob(kind, near) {
  const K = KINDS[kind], air = kind === 'luft', A = air ? PADS.map(p => ({ ...p, street: 'Landeplatz' })) : Job.list || (Job.list = addresses());
  const a = air ? A.slice().sort((p, q) => Math.hypot(p.x - S.x, p.y - S.y) - Math.hypot(q.x - S.x, q.y - S.y))[0] : pickPlace(A, S.x, S.y, near ? 24 : 70, near ? 150 : 280), b = pickPlace(A, a.x, a.y, air ? 200 : 260, air ? 1200 : 640, a);
  const d = air ? Math.hypot(a.x - b.x, a.y - b.y) : Math.abs(a.x - b.x) + Math.abs(a.y - b.y); return { kind, a, b, d, limit: Math.round((air ? d / 13 + 45 : d / 8.5 + 30) * K.time / 5) * 5, pay: Math.round(d / 10 * K.pay) * 5 };
}
function fillOffers() { const order = ['paket', 'eil', 'glas', 'luft']; Job.offers = order.map(k => makeJob(k)); }
function takeJob(o) { Object.assign(Job, { phase: 1, kind: o.kind, a: o.a, b: o.b, limit: o.limit, pay: o.pay, d: o.d, t: 0, cond: 1, wait: 0, free: false, route: null, own: false, stops: null, k: 0, n: 1, law: 0, sum: 0 }); jobText(); }
function newJob() { takeJob(makeJob(Stats.done && Math.random() < .3 ? 'eil' : Stats.done > 1 && Math.random() < .3 ? 'glas' : 'paket', !Job.first)); Job.first = true; }
function dropJob() { Job.phase = 0; Job.wait = 0; Job.free = true; Job.route = null; jobText(); }
const bonus = () => Math.min(.5, Stats.row * .1);

function goal() { return R.space ? null : Race.goal ? Race.goal : Coup.s ? Coup.goal : Job.phase === 1 ? Job.a : Job.phase === 2 ? Job.b : S.way; }
const clockText = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const kronen = n => Math.round(n).toLocaleString('de-AT');

function jobStep(dt) {
  if (Race.on || Coup.s) return;
  if (Job.wait > 0) { Job.wait -= dt; if (Job.wait <= 0) { newJob(); sndInfo(); } }
  const g = goal(); if (!g) return; const d = Math.hypot(S.x - g.x, S.y - g.y), v = S.car ? Math.abs(S.car.v) : 0, air = Job.phase && Job.kind === 'luft';
  if (Job.phase === 2 && Job.limit) { Job.t -= dt; if (Job.t <= 0) { if (Job.own) { bigMsg('Zu spät', Job.sum ? kronen(Job.sum) + ' Münzen hast du schon verdient' : 'Stell dir im Hub eine neue Mission ein', 4); sndBuzz(); } else toast('Zu spät, die Serie ist zu Ende. Gleich kommt der nächste Auftrag.'); Stats.row = 0; Job.phase = 0; Job.wait = Job.own ? 0 : 6; saveStats(); jobText(); return; } }
  const wings = S.car && (S.car.glide || S.car.hover || S.car.plane && S.car.plane.hover), land = wings && S.car.fly < 3, ok = air ? land && d < 14 && v < 3 : S.car ? d < 9 && v < 2.5 && (!wings || land) : d < 3.2 && !upHigh();
  if (!ok) { if (air && d < 9 && !wings && !Job.hint) { Job.hint = true; toast('Luftpost geht nur im Flug: mit Gleiter, Hubschrauber oder Raketenauto.'); } return; }
  if (Job.phase === 1) { Job.phase = 2; Job.t = Job.limit; Job.cond = 1; Job.route = null; sndInfo(); jobText(); toast((Job.kind === 'glas' ? 'Vorsichtig fahren. ' : 'An Bord. ') + (Job.limit ? 'Du hast ' + clockText(Job.limit) + ' Minuten.' : 'Lass dir Zeit.')); if (Job.law) lawStar(Job.law, 'Heiße Ware'); }
  else if (Job.phase === 2) {
    const pay = Math.round(Job.pay * (1 + (Job.own ? 0 : bonus()) + (Job.limit ? .25 * clamp(Job.t / Job.limit, 0, 1) : 0)) * (Job.kind === 'glas' ? .35 + .65 * Job.cond : 1)); S.credits += pay; Stats.done++; Stats.row++; Stats.best = Math.max(Stats.best, Stats.row); Stats.earned += pay; Save.set('credits', S.credits); saveStats(); sndGood();
    Job.sum += pay; if (Job.own && Job.k < Job.n - 1) { const q = Job.stops[++Job.k], rest = Math.max(0, Job.t) * .5; Object.assign(Job, { b: q, limit: q.limit, pay: q.pay, t: q.limit ? q.limit + rest : 0, cond: 1, route: null }); toast(kronen(pay) + ' Münzen verdient. Weiter zu ' + q.name + '.'); jobText(); hud(); return; }
    if (Job.own) { bigMsg('Mission geschafft', kronen(Job.sum) + ' Münzen verdient', 4.5); Object.assign(Job, { phase: 0, wait: 0, own: false, stops: null, free: true }); jobText(); hud(); return; }
    toast(kronen(pay) + ' Münzen verdient' + (Stats.row > 1 ? ', Serie ' + Stats.row : '')); Job.phase = 0; Job.wait = 6; jobText(); hud();
  } else if (S.way) { S.way = null; toast('Ziel erreicht'); jobText(); }
}
// a bump while something fragile is on board
function jobBump(v) { if (Job.phase !== 2 || Job.kind !== 'glas' || v < 1.6) return; Job.cond = Math.max(0, Job.cond - (v - 1.2) * .045); toast('Das hat gescheppert. Noch ' + Math.round(Job.cond * 100) + ' Prozent heil.'); }
function loadStats() { Object.assign(Stats, Save.get('stats', {})); if (!Stats.done) Stats.done = Save.get('done', 0); S.credits = Save.get('credits', 500); if (!Save.get('gift', 0)) { S.gift = true; S.credits += 2000; Save.set('gift', 1); Save.set('credits', S.credits); } }
function saveStats() { Save.set('stats', Stats); }

// shortest way along the street grid
function routeTo(x0, y0, x1, y1) {
  const near = (x, y) => { let b = null, bd = 1e9; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const d = Math.abs(x - XR[i]) + Math.abs(y - YR[j]); if (d < bd) { bd = d; b = [i, j]; } } return b; };
  const a = near(x0, y0), b = near(x1, y1), D = new Map(), pq = [[0, a[0], a[1], null]], prev = new Map(); while (pq.length) { pq.sort((p, q) => p[0] - q[0]); const [d, i, j, p] = pq.shift(), k = i * 9 + j; if (D.has(k)) continue; D.set(k, d); prev.set(k, p); if (i === b[0] && j === b[1]) break; for (const [dx, dy] of DIR) { const u = i + dx, w = j + dy; if (!nodeOK(u, w) || D.has(u * 9 + w)) continue; const cls = dx === 0 ? XT[i] : YT[j]; pq.push([d + (Math.abs(XR[u] - XR[i]) + Math.abs(YR[w] - YR[j])) * [.8, 1, 1.35][cls], u, w, k]); } }
  const r = []; let k = b[0] * 9 + b[1]; while (k !== null && k !== undefined) { r.unshift([XR[Math.floor(k / 9)], YR[k % 9]]); k = prev.get(k); } return r;
}
// the route as a list of points from the player to the goal; in the air it is a straight line
function routeNow() {
  const z = schatzZiel(); if (z) return [[S.x, S.y], [z.x, z.y]]; const g = goal(); if (!g) return null; if (S.car && (S.car.glide || S.car.hover) || Job.phase && Job.kind === 'luft') return [[S.x, S.y], [g.x, g.y]];
  if (!Job.route || Job.rt < S.time || Job.rg !== g) { Job.route = routeTo(S.x, S.y, g.x, g.y); Job.rt = S.time + 1.5; Job.rg = g; }
  const r = Job.route.slice(); if (r.length > 1) { const [a, b] = r; if ((S.x - a[0]) * (b[0] - a[0]) + (S.y - a[1]) * (b[1] - a[1]) > 0) r.shift(); } if (r.length > 1) { const n = r.length, a = r[n - 1], b = r[n - 2]; if ((g.x - a[0]) * (b[0] - a[0]) + (g.y - a[1]) * (b[1] - a[1]) > 0) r.pop(); }
  const isle = p => p.y > -464 ? null : Math.hypot(p.x - SITE.x, p.y - SITE.y) < 120 ? [[SITE.x, -606]] : p.y < -880 ? [[0, -925]] : onMar(p.x, p.y) ? [[MAR.rx, -512]] : null, a = isle(S), b = isle(g); if (a && b && a[0][0] === b[0][0]) return [[S.x, S.y], [g.x, g.y]]; // the islands hang on one road each
  return [[S.x, S.y], ...(a || []), ...r, ...(b || []), [g.x, g.y]];
}
