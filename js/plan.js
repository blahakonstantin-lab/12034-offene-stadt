// The city plan: one painter for the round radar, the display in the car and the big board.
'use strict';
const PLAN = { out: '#1d1030', far: '#2a4a48', land: '#33224c', house: '#4b356b', tower: '#c9b6e6', street: '#ffffff', lane: '#a895c6', park: '#2c6a58', sand: '#d9b487', water: '#1d6f8c', rail: '#170d25', way: '#ff4d8d', wing: '#3ad6cf', blue: '#7a4fc0', ink: '#170d25' };

// o: world point x, y in the middle, s pixels per metre, rot turns the plan, area px py w h, ax ay place of the middle inside the area
function planSpace(x, o) { x.translate(o.px + o.w * (o.ax === undefined ? .5 : o.ax), o.py + o.h * (o.ay === undefined ? .5 : o.ay)); if (o.rot) x.rotate(o.rot); x.scale(o.s, -o.s); x.translate(-o.x, -o.y); }
function drawPlan(x, o) {
  const C = PLAN, r = Math.hypot(o.w, o.h) / o.s, X = o.x, Y = o.y; x.save(); x.beginPath(); x.rect(o.px, o.py, o.w, o.h); x.clip(); x.fillStyle = C.out; x.fillRect(o.px, o.py, o.w, o.h); planSpace(x, o);
  x.fillStyle = C.water; x.fillRect(X - r, Y - r, 2 * r, 2 * r); weltPlan(x, C); x.fillStyle = C.sand; x.fillRect(-540, -520, 1080, 64); x.fillStyle = C.land; x.fillRect(-540, -458, 1080, 958);
  x.fillStyle = C.park; x.fillRect(-250, -446, 120, 898); x.fillRect(131, -197, 96, 88); x.fillRect(-465, -448, 435, 14); x.fillRect(30, -448, 435, 14); x.fillStyle = C.water; x.fillRect(-207, -460, 34, 920);
  if (Port.state === 2 && Y - r < -455) { isleOnPlan(x, C, o.s); siteOnPlan(x, C, o.s); marktOnPlan(x, C, o.s); } x.fillStyle = C.house; for (const b of W.rects) if (b[4] > 5 && b[2] - b[0] < 120 && b[0] < X + r && b[2] > X - r && b[1] < Y + r && b[3] > Y - r) x.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
  x.fillStyle = C.tower; for (const m of W.megas) { x.beginPath(); x.arc(m[0], m[1], m[2], 0, 7); x.fill(); }
  for (const main of [false, true]) for (let i = 0; i < 9; i++) { x.strokeStyle = main ? C.street : C.lane; if ((XT[i] === 0) === main) { x.lineWidth = HW[XT[i]] * 2; x.beginPath(); x.moveTo(XR[i], YR[0] - 5); x.lineTo(XR[i], YR[8] + 5); x.stroke(); } if ((YT[i] === 0) === main) { x.lineWidth = HW[YT[i]] * 2; x.beginPath(); x.moveTo(XR[0] - 5, YR[i]); x.lineTo(XR[8] + 5, YR[i]); x.stroke(); } }
  if (Sea.state === 2 && Y - r < -490) { x.fillStyle = '#fff'; x.fillRect(PIER.x - 1.8, PIER.y1, 3.6, 60); if (Boote.state === 2) { x.fillStyle = C.house; x.fillRect(KAI.x0, KAI.y0 - 4, KAI.x1 - KAI.x0, KAI.y1 - KAI.y0 + 4); x.fillStyle = '#fff'; for (const q of Boote.stege) x.fillRect(q[0], q[1], q[2] - q[0], q[3] - q[1]); } }
  x.strokeStyle = C.rail; x.lineWidth = Math.max(3.4, 1.6 / o.s); x.beginPath(); x.moveTo(-166.8, -449); x.lineTo(-166.8, 451); x.stroke();
  const w = routeNow(); if (w && !o.bare) { x.strokeStyle = C.way; x.lineWidth = Math.max(o.line || 5, 3.2 / o.s); x.lineJoin = x.lineCap = 'round'; x.beginPath(); w.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); }
  x.restore();
}
// causeway, airport and rocket ramp
function isleOnPlan(x, C, s) {
  x.fillStyle = C.park; x.beginPath(); x.roundRect ? x.roundRect(-1155, -1485, 2310, 610, 30) : x.rect(-1155, -1485, 2310, 610); x.fill(); x.fillStyle = C.house; x.fillRect(-350, -1178, 840, 172); x.fillRect(-1052, -1237, 2104, 24); for (const q of [-1040, -520, 0, 520, 1040]) x.fillRect(q - 12, -1333, 24, 112); x.beginPath(); x.arc(DISC.x, DISC.y, 52, 0, 7); x.fill(); x.fillStyle = C.rail; x.fillRect(-1095, -1361, 2190, 62); x.fillStyle = '#fff'; for (let q = -1000; q < 1000; q += 100) x.fillRect(q, -1332, 50, 4);
  x.fillStyle = C.house; x.fillRect(HALLE.x - 62, -1121, 124, 117); x.fillRect(489, -1104, 40, 24); x.fillStyle = C.tower; x.fillRect(HALLE.x - 43, HALLE.y - 20, 86, 40);
  x.strokeStyle = C.lane; x.lineWidth = Math.max(12, 3 / s); x.beginPath(); x.moveTo(HALLE.x, -925); x.lineTo(HALLE.x, -966); x.moveTo(0, -425); x.lineTo(0, -925); x.moveTo(-340, -925); x.lineTo(930, -925); x.lineTo(930, -1016); x.stroke(); x.fillStyle = C.tower; x.fillRect(-92, -1006, 184, 42);
}
// world point on the picture
function planPoint(o, wx, wy) { let a = (wx - o.x) * o.s, b = -(wy - o.y) * o.s; if (o.rot) { const c = Math.cos(o.rot), s = Math.sin(o.rot); [a, b] = [a * c - b * s, a * s + b * c]; } return [o.px + o.w * (o.ax === undefined ? .5 : o.ax) + a, o.py + o.h * (o.ay === undefined ? .5 : o.ay) + b]; }
function planArrow(x, px, py, h, k) { x.save(); x.translate(px, py); x.rotate(-h); x.scale(k, k); x.fillStyle = '#fff'; x.strokeStyle = PLAN.ink; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath(); x.moveTo(0, -12); x.lineTo(8.6, 9.4); x.lineTo(0, 5.2); x.lineTo(-8.6, 9.4); x.closePath(); x.stroke(); x.fill(); x.restore(); }
function planDot(x, px, py, r, c) { x.beginPath(); x.arc(px, py, r, 0, 7); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.arc(px, py, r * .7, 0, 7); x.fillStyle = c; x.fill(); }

// plan on the display inside the car, heading up
function drawMap(x, px, py, w, h) {
  const h0 = S.car ? S.car.h : S.yaw, o = { x: S.x, y: S.y, s: S.car && Math.abs(S.car.v) > 14 ? .85 : 1.12, rot: h0, px, py, w, h, ay: .62, line: 6 }; drawPlan(x, o); const g = goal(); if (g) planDot(x, ...planPoint(o, g.x, g.y), 9, PLAN.way); planArrow(x, ...planPoint(o, S.x, S.y), 0, 1.15);
}

// round radar with the points of the compass on its rim
const Radar = { s: 1 };
function drawRadar() {
  const c = $('radar'), x = c.getContext('2d'), n = c.width, m = n / 2, h0 = S.car ? S.car.h : S.yaw, v = S.car ? Math.abs(S.car.v) : 0; Radar.s = lerp(Radar.s, (S.car ? (S.car.glide || S.car.hover ? .72 : v > 16 ? .95 : 1.25) : 1.75) * n / 240, .12);
  x.clearRect(0, 0, n, n); x.save(); x.beginPath(); x.arc(m, m, m - 7, 0, 7); x.clip(); const o = { x: S.x, y: S.y, s: Radar.s, rot: h0, px: 0, py: 0, w: n, h: n, line: 5 }; drawPlan(x, o);
  const lim = m - 22, put = (wx, wy, r, col) => { let [a, b] = planPoint(o, wx, wy); a -= m; b -= m; const d = Math.hypot(a, b); if (d > lim) { if (r < 9) return; a *= lim / d; b *= lim / d; } planDot(x, a + m, b + m, r, col); };
  for (const q of Gliders) if (q !== S.car) put(q.x, q.y, 7, PLAN.wing); for (const q of Sea.boats) if (q !== S.car && (q.free || !q.hull || Own.has[q.hull])) put(q.x, q.y, 7, PLAN.wing); if (S.mine && S.mine !== S.car) put(S.mine.x, S.mine.y, 7, PLAN.blue); for (const c of Law.cops) put(c.x, c.y, 9, Math.floor(S.time * 4) % 2 ? '#ff2d3f' : '#2f6bff'); for (const p of Net.P.values()) if (p.pl === 0 && p.x !== undefined) put(p.x, p.y, 10, NCOL[p.col]); const g = goal(); if (g) put(g.x, g.y, 11, PLAN.way); planArrow(x, m, m, 0, 1.25); x.restore();
  x.lineWidth = 6; x.strokeStyle = 'rgba(23,13,37,.55)'; x.beginPath(); x.arc(m, m, m - 9, 0, 7); x.stroke(); x.lineWidth = 4; x.strokeStyle = '#fff'; x.beginPath(); x.arc(m, m, m - 5, 0, 7); x.stroke();
  const px = m + Math.sin(h0) * (m - 13), py = m - Math.cos(h0) * (m - 13); x.beginPath(); x.arc(px, py, 13, 0, 7); x.fillStyle = PLAN.ink; x.fill(); x.fillStyle = '#fff'; x.font = '800 22px D,"Arial Narrow",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('N', px, py + 1.5);
}

// ---------------------------------------------------------------- the big plan on the board
const Big = { x: 0, y: 0, s: .5, min: .3, pick: null, ptr: new Map(), raf: 0 };
const TOWERS = ['Kupferturm', 'Westspitze', 'Turm Vega', 'Himmelsnadel', 'Ringturm', 'Turm Lyra', 'Nordspitze'];
function bigSpace() { const c = $('mapC'); return { x: Big.x, y: Big.y, s: Big.s * Big.k, px: 0, py: 0, w: c.width, h: c.height }; }
function bigPoints() {
  const L = Gliders.filter(q => q !== S.car && q !== S.mine && (!q.ufo || Port.state === 2)).map(q => ({ x: q.x, y: q.y, icon: q.ufo ? 'ufo' : 'wing', name: q.ufo ? 'UFO' : 'Gleiter', col: PLAN.blue })); L.push({ x: -166.8, y: -390, icon: 'rail', name: 'Magnetbahn Seepromenade', col: PLAN.ink }, { x: -166.8, y: 392, icon: 'rail', name: 'Magnetbahn Nordring', col: PLAN.ink });
  if (Port.state === 2) { L.push({ x: 0, y: -948, icon: 'plane', name: 'Flughafen', col: PLAN.way }, { x: SITE.x + 14, y: SITE.y + 30, icon: 'rocket', name: 'Raketenplatz', col: PLAN.way }); if (Markt.state === 2) L.push({ x: HAUS.x, y: HAUS.y, icon: 'car', name: 'Autohaus', col: PLAN.way }, { x: KLUB.x, y: KLUB.y - 16, icon: 'boat', name: 'Yachthafen', col: PLAN.way }, { x: MOLE.lx, y: MOLE.ly, icon: 'flag', name: 'Leuchtturm', col: PLAN.ink }); if (Boote.state === 2) L.push({ x: KAI.sx + 28.8, y: KAI.y0, icon: 'boat', name: 'Kreuzfahrtkai', col: PLAN.way }); if (Luft.state === 2) L.push({ x: HALLE.x, y: HALLE.y, icon: 'plane', name: 'Flugzeughalle', col: PLAN.way }, ...KREISE.map(q => ({ x: q.x, y: q.y, icon: 'chute', name: 'Zielkreis', col: PLAN.ink }))); for (const p of Planes) if (p !== S.car && p !== S.mine && !p.gate && !p.ai && p.lone === undefined) L.push({ x: p.x, y: p.y, icon: 'plane', name: p.name, col: PLAN.blue }); }
  if (Sea.state === 2) for (const q of Sea.boats) if (q !== S.car && !q.npc && (q.free ? Big.s > .55 : !q.hull || Own.has[q.hull]) && q.x < 9e4) L.push({ x: Math.abs(q.x - PIER.x) < 6 && q.y > PIER.y1 ? PIER.x : q.x, y: q.y, icon: q.ski ? 'ski' : 'boat', name: q.hull && !q.free ? 'Deine ' + hullOf(q).name : hullOf(q).what, col: PLAN.blue });
  if (S.mine && S.mine !== S.car) L.push({ x: S.mine.x, y: S.mine.y, icon: S.mine.plane ? 'plane' : S.mine.ufo ? 'ufo' : S.mine.glide ? 'wing' : isBike(S.mine) ? 'moto' : 'car', name: S.mine.plane ? 'Dein ' + S.mine.plane.kind : S.mine.ufo ? 'Dein UFO' : S.mine.glide ? 'Dein Gleiter' : 'Dein ' + SPEC[S.mine.model].name, col: PLAN.blue }); if (Tor.state === 2) for (const q of Tor.list) L.push({ x: q.x, y: q.y, icon: 'hub', name: 'Hub-Tor', col: PLAN.ink }); for (const p of Net.P.values()) if (p.pl === 0 && p.x !== undefined) L.push({ x: p.x, y: p.y, icon: 'duo', name: p.name, col: PLAN.way }); const g = Job.phase ? goal() : null; if (g) { L.push({ x: g.x, y: g.y, icon: Job.phase === 1 ? KINDS[Job.kind].icon : 'flag', name: g.name, col: PLAN.way, job: true }); } if (S.way) L.push({ x: S.way.x, y: S.way.y, icon: 'flag', name: S.way.name || 'Dein Ziel', col: PLAN.way }); return L;
}
const Glyph = {}; // the pictograms of the page, drawn on the plan
function glyph(x, id, px, py, size, col) { if (!Glyph[id]) { const s = $('i-' + id); Glyph[id] = [...s.children].map(e => e.tagName === 'circle' ? (p => (p.arc(+e.getAttribute('cx'), +e.getAttribute('cy'), +e.getAttribute('r'), 0, 7), p))(new Path2D()) : new Path2D(e.getAttribute('d'))); } x.save(); x.translate(px - size / 2, py - size / 2); x.scale(size / 24, size / 24); x.strokeStyle = col; x.lineWidth = 2.2; x.lineCap = x.lineJoin = 'round'; Glyph[id].forEach(p => x.stroke(p)); x.restore(); }
function bigDraw() {
  cancelAnimationFrame(Big.raf); Big.raf = requestAnimationFrame(() => {
    const c = $('mapC'); if (!c.offsetParent) return; const w = c.clientWidth, h = c.clientHeight, k = Math.min(TOUCH ? 2 : 2, devicePixelRatio || 1); if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
    Big.k = k; const isle = Port.state === 2, bx = isle ? 1180 : 560, b0 = isle ? -1500 : -520; Big.min = Math.min(w, h * 1.4) / (WELT.w * 1.04); Big.s = clamp(Big.s, Big.min, 4); const vx = w / Big.s / 2, vy = h / Big.s / 2, H = WELT.h * 1.05; Big.x = vx > H ? 0 : clamp(Big.x, -H + vx, H - vx); Big.y = vy > H ? 0 : clamp(Big.y, -H + vy, H - vy); (void bx); (void b0);
    const x = c.getContext('2d'), o = bigSpace(); drawPlan(x, o); const f = getComputedStyle(document.documentElement).fontSize.replace('px', '') * k;
    // names of streets lie in the streets, names of places on the plan
    x.textAlign = 'center'; x.textBaseline = 'middle'; const name = (t, wx, wy, rot, band) => { const [a, b] = planPoint(o, wx, wy); if (a < -200 || b < -200 || a > c.width + 200 || b > c.height + 200) return; x.save(); x.translate(a, b); if (rot) x.rotate(-Math.PI / 2); const px = band * o.s, inside = px > f * .78; x.font = '700 ' + (inside ? Math.min(px * .82, f * 1.05) : f * .86) + 'px T,"Arial Narrow",sans-serif'; if (!inside) { x.lineWidth = f * .3; x.lineJoin = 'round'; x.strokeStyle = PLAN.land; x.strokeText(t, 0, 0); } x.fillStyle = inside ? PLAN.ink : '#fff'; x.fillText(t, 0, inside ? px * .04 : 0); x.restore(); };
    const wide = Big.s < .16; if (wide) { x.font = '800 ' + f * 1.2 + 'px D,"Arial Narrow",sans-serif'; const lab = (t, wx, wy) => { const [a, b] = planPoint(o, wx, wy); x.fillStyle = '#fff'; x.fillText(t, a, b); }; lab('Stadt 12034', 0, Math.min(2600, 34 / Big.s)); WELT.isles.forEach((q, i) => lab(ISLEN[i], q[0], q[1])); lab('Offenes Meer', 0, -11500); lab('Hinterland', 0, 9000); planArrow(x, ...planPoint(o, S.x, S.y), S.car ? S.car.h : S.yaw, f / 13); return; }
    const step = Big.s > 1.1 ? 236 : 1e9, main = Big.s < .75; for (let i = 0; i < 9; i++) { const s0 = step > 1e8 ? [[-60, 212][i % 2]] : [-354, -118, 118, 354]; if (!main || XT[i] === 0 || i === 0 || i === 8 || i === 3) s0.forEach(y => name(STREET_X[i], XR[i], y, true, HW[XT[i]] * 2)); const s1 = step > 1e8 ? [[-330, 185][i % 2]] : [-362, -70, 182, 420]; if (!main || YT[i] === 0 || i === 0 || i === 8 || i === 4) s1.forEach(v => name(STREET_Y[i], v, YR[i], false, HW[YT[i]] * 2)); }
    x.font = '800 ' + f * 1.24 + 'px D,"Arial Narrow",sans-serif'; const place = (t, wx, wy, col) => { const [a, b] = planPoint(o, wx, wy); x.fillStyle = col || '#fff'; x.fillText(t, a, b); }; if (Big.s > .62) { place('Ringplatz', 60, 62); place('Fischmarkt', 60, -366); place('Botanischer Garten', 179, -153); W.megas.forEach((m, i) => place(TOWERS[i], m[0], m[1], PLAN.ink)); } place('Strand', -330, -488, PLAN.ink); place('Meer', isle ? 420 : 0, isle ? -700 : -560); if (isle && Big.s > .28) { place('Startbahn', 0, -1398); };
    for (const p of bigPoints()) { const [a, b] = planPoint(o, p.x, p.y), r = f * .82; x.beginPath(); x.arc(a, b, r + f * .13, 0, 7); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = p.col; x.fill(); glyph(x, p.icon, a, b, f * 1.06, '#fff'); }
    if (Big.pick && !Big.pick.poi) { const [a, b] = planPoint(o, Big.pick.x, Big.pick.y); x.strokeStyle = '#fff'; x.lineWidth = f * .34; x.beginPath(); x.arc(a, b, f * .62, 0, 7); x.stroke(); x.strokeStyle = PLAN.way; x.lineWidth = f * .17; x.beginPath(); x.arc(a, b, f * .62, 0, 7); x.stroke(); }
    planArrow(x, ...planPoint(o, S.x, S.y), S.car ? S.car.h : S.yaw, f / 13);
  });
}
function bigShow(x, y, s) { Big.x = x; Big.y = y; if (s) Big.s = s; bigDraw(); }
function bigPick(px, py) { // tap: a sign nearby or the ground
  if (!Big.k) return; const o = bigSpace(), k = Big.k; let b = null, bd = 26 * k; for (const p of bigPoints()) { const [a, c] = planPoint(o, p.x, p.y), d = Math.hypot(a - px * k, c - py * k); if (d < bd) { bd = d; b = p; } } const wx = Big.x + (px * k - o.w / 2) / o.s, wy = Big.y - (py * k - o.h / 2) / o.s; if (!b && !(Math.abs(wx) < 512 && wy > -516 && wy < 490) && !Lands.some(f => f(wx, wy))) return;
  Big.pick = b ? { ...b, poi: true } : { x: wx, y: wy, name: areaAt(wx, wy) || 'Punkt auf der Karte', icon: 'flag' }; spotShow(); bigDraw();
}
function bindBig() {
  const c = $('mapC'), P = Big.ptr, pos = e => { const [a, b] = at(e), q = c.getBoundingClientRect(), s = $('stage').getBoundingClientRect(); return Stage.rot ? [a - (q.top - s.top), b - (s.right - q.right)] : [a - (q.left - s.left), b - (q.top - s.top)]; };
  c.addEventListener('pointerdown', e => { const [x, y] = pos(e); try { c.setPointerCapture(e.pointerId); } catch (z) { /* fine */ } P.set(e.pointerId, { x, y, x0: x, y0: y }); if (P.size > 1) for (const p of P.values()) p.moved = true; });
  c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const [x, y] = pos(e), all = [...P.values()]; if (all.length === 1) { if (Math.hypot(x - p.x0, y - p.y0) > 9) p.moved = true; if (p.moved) { Big.x -= (x - p.x) / Big.s; Big.y += (y - p.y) / Big.s; } p.x = x; p.y = y; } else { const q = all.find(v => v !== p), d0 = Math.hypot(p.x - q.x, p.y - q.y), mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2; p.x = x; p.y = y; const d1 = Math.hypot(x - q.x, y - q.y), nx = (x + q.x) / 2, ny = (y + q.y) / 2; Big.x -= (nx - mx) / Big.s; Big.y += (ny - my) / Big.s; bigZoom(d1 / Math.max(20, d0), nx, ny); } bigDraw(); });
  const up = e => { const p = P.get(e.pointerId); P.delete(e.pointerId); if (p && !p.moved && e.type === 'pointerup') bigPick(p.x, p.y); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = pos(e); bigZoom(Math.exp(-e.deltaY * .0014), x, y); bigDraw(); }, { passive: false });
}
function bigZoom(f, px, py) { const c = $('mapC'), w = c.clientWidth, h = c.clientHeight, s = clamp(Big.s * f, Big.min, 4); if (px === undefined) { px = w / 2; py = h / 2; } const wx = Big.x + (px - w / 2) / Big.s, wy = Big.y - (py - h / 2) / Big.s; Big.s = s; Big.x = wx - (px - w / 2) / s; Big.y = wy + (py - h / 2) / s; }
