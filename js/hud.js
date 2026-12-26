// Everything shown while playing: messages, task card, radar, pin in the picture, speed, the action button.
'use strict';
let toastT = 0, bigL = 0, uiT = 0, radT = 0;
const Seen = {}; // what is already on the screen, so that the page is only touched when something changes
function text(id, t) { if (Seen[id] !== t) { Seen[id] = t; $(id).textContent = t; } }
function icon(id, n) { if (Seen[id] !== n) { Seen[id] = n; $(id).setAttribute('href', '#i-' + n); } }
function show(id, on) { const e = $(id); if (e.hidden === !!on) e.hidden = !on; }
function vari(id, v) { if (Seen[id + '%'] !== v) { Seen[id + '%'] = v; $(id).style.setProperty('--v', v + '%'); } }

function toast(t, sec) { if (bigL > 0 && Stage.h < 470) bigL = .01; text('toast', t); $('toast').classList.toggle('low', bigL > .1); show('toast', true); toastT = sec || 3.6; }
// less urgent words wait until the current ones are gone
const Later = [];
function toastLater(t, sec) { if (toastT > 0 || bigL > 0) { if (Later.length < 3) Later.push([t, sec]); } else toast(t, sec); }
// large words in the middle for the moments that count
function bigMsg(t, s, sec) { text('bigT', t); text('bigS', s || ''); const e = $('big'); show('toast', false); toastT = 0; e.hidden = true; void e.offsetWidth; e.hidden = false; bigL = sec || 3; }
function fade(f, ms) { if (S.fading) return; S.fading = true; $('fade').classList.add('on'); setTimeout(() => { try { f(); } catch (e) { Guard.hit(e, 'Wechsel'); } setTimeout(() => { $('fade').classList.remove('on'); S.fading = false; }, 90); }, ms || 190); }
function fadeOn(f, ms) { const c = S.car, m = S.mode; fade(() => { if (S.car === c && S.mode === m) f(); }, ms); } // drops the change when something else has happened meanwhile

// what the action button (or the key E) does right now; other files add their own
const Acts = [];
const upHigh = () => S.mode === 'walk' && !!S.roof && S.z > groundZ(S.x, S.y) + 3; // on a roof or in the air: what stands in the street is out of reach
function action() { const up = upHigh(); for (const a of Acts) { const r = a(); if (r && (!up || r.high)) return r; } return null; }
function use() { if (S.fading) return; const a = action(); if (a) a.f(); }
Acts.push(() => {
  if (S.mode !== 'walk' || FL.drin || S.deck && S.deck.d === DECKS.steg) return null; const c = nearestCar(); if (!c) return null; if (mietBar(c)) return mietAct(c);
  return { icon: c.plane ? 'plane' : c.ufo ? 'ufo' : c.glide ? 'wing' : isBike(c) ? 'moto' : 'car', t: c.plane || c.glide ? 'Abheben' : isBike(c) ? c.down ? 'Aufheben und losfahren' : 'Aufsteigen' : 'Einsteigen', n: c.plane ? c.name : c.ufo ? 'UFO' : c.glide ? 'Gleiter' : SPEC[c.model].name, f: () => enter(c), high: !!c.plane };
});

// the keys that work right now, for players with a keyboard (T hides the list)
const KEYS = {
  walk: ['W A S D|gehen', '← →|umdrehen', 'Umschalt|laufen', 'Leertaste|springen', 'E|einsteigen', 'M|Karte', 'P|Hub'], ride: ['Maus|umsehen', 'F|aussteigen', 'M|Karte', 'P|Hub'], float: ['W A S D|schweben', '← →|umdrehen', 'Leertaste|nach oben', 'C|nach unten', 'E|benutzen', 'P|Hub'],
  drive: ['W|Gas', 'S|Bremse', 'A D|lenken', 'Leertaste|Handbremse', 'V|Kamera', 'H|Hupe', 'R|Radio', 'F|aussteigen'], jet: ['W|Gas', 'Umschalt|Rakete', 'G|abheben', 'S|Bremse', 'A D|lenken', 'Leertaste|Handbremse', 'V|Kamera', 'F|aussteigen'], bike: ['W|Gas', 'S|Bremse', 'A D|in die Kurve', 'V|Kamera', 'H|Hupe', 'F|absteigen'], bikew: ['W|Gas', 'S|Bremse', 'A D|in die Kurve', 'Leertaste|Wheelie', 'V|Kamera', 'H|Hupe', 'F|absteigen'], bikejet: ['W|Gas', 'Umschalt|Rakete', 'G|abheben', 'Leertaste|Wheelie', 'S|Bremse', 'A D|in die Kurve', 'V|Kamera', 'F|absteigen'], boat: ['W|Gas', 'S|rückwärts', 'A D|lenken', 'V|Kamera', 'H|Horn', 'F|aussteigen'], deck: ['W A S D|gehen', '← →|umdrehen', 'Umschalt|laufen', 'Leertaste|springen', 'E|benutzen', 'M|Karte', 'P|Hub'], rover: ['W|Gas', 'S|Bremse', 'A D|lenken', 'V|Kamera', 'F|aussteigen'],
  hover: ['W|vorwärts', 'S|Bremse', 'A D|Kurven', 'Leertaste|steigen', 'C|sinken', 'G|landen', 'V|Kamera', 'F|aussteigen'], hoverjet: ['W|vorwärts', 'Umschalt|Rakete', 'S|Bremse', 'A D|Kurven', 'Leertaste|steigen', 'C|sinken', 'G|landen', 'E|ins Weltall', 'V|Kamera', 'F|landen und aussteigen'], glide: ['W|vorwärts', 'S|rückwärts', 'A D|drehen', 'Leertaste|steigen', 'C|sinken', 'V|Kamera', 'F|aussteigen'], plane: ['W|mehr Schub', 'S|bremsen', 'A D|Kurven', 'Leertaste|steigen', 'C|sinken', 'V|Kamera', 'E|Autopilot', 'F|aussteigen'],
  ...(L => ({ heli: L, heliB: [...L.slice(0, 5), 'H|Blaulicht', ...L.slice(5)], heliW: [...L.slice(0, 5), 'G|Wasser abwerfen', ...L.slice(5)], heliS: [...L.slice(0, 5), 'E|in den Salon', ...L.slice(5)] }))(['W|vorwärts', 'S|bremsen', 'A D|Kurven', 'Leertaste|steigen', 'C|sinken', 'V|Kamera', 'F|aussteigen']),
  packjet: ['W|vorwärts', 'Umschalt|Turbo', 'S|bremsen', 'A D|drehen', 'Leertaste|steigen', 'C|sinken', 'V|Kamera', 'F|aussteigen'],
  gast: ['Maus|umsehen', 'V|von außen', 'B|vorspulen', 'M|Karte', 'P|Hub'], sitz: ['Maus|umsehen', 'E|benutzen', 'V|von außen', 'B|vorspulen', 'M|Karte', 'P|Hub'], kabine: ['W A S D|gehen', '← →|umdrehen', 'E|benutzen', 'V|von außen', 'B|vorspulen', 'M|Karte', 'P|Hub'],
  fall: ['W A S D|steuern', 'Leertaste|Fallschirm öffnen', 'Maus|umsehen'], chute: ['W|schneller', 'S|bremsen', 'A D|Kurven', 'Maus|umsehen'],
  stunt: ['W|mehr Schub', 'S|bremsen', 'A D|Kurven', 'Leertaste|steigen', 'C|sinken', 'G|Kunststück', 'V|Kamera', 'E|Autopilot', 'F|aussteigen'],
  ufo: ['W|vorwärts', 'S|rückwärts', 'A D|drehen', 'Leertaste|steigen', 'C|sinken', 'E|ins Weltall', 'V|Kamera', 'F|aussteigen'], pad: ['E|Countdown', '← → |umsehen'], space: ['W|Schub', 'Umschalt|voller Schub', 'S|Bremse', 'A D|drehen', 'Leertaste|Nase hoch', 'C|Nase runter', 'V|Kamera', 'E|hinfliegen, andocken', 'F|aussteigen']
};
function keysShow() {
  const c = S.car, jet = !!(c && c.model && SPEC[c.model] && SPEC[c.model].boost), k = S.mode === 'drive' ? c.boat ? 'boat' : c.rover ? 'rover' : isBike(c) ? jet ? 'bikejet' : SPEC[c.model].wheelie ? 'bikew' : 'bike' : jet ? 'jet' : 'drive' : S.mode === 'fly' ? c.hover ? jet ? 'hoverjet' : 'hover' : c.plane ? c.taxi ? 'gast' : c.plane.hover ? HOVER[c.plane.hover].turbo ? 'packjet' : c.plane.heli ? c.plane.tank ? 'heliW' : c.plane.blue ? 'heliB' : c.plane.salon ? 'heliS' : 'heli' : 'glide' : c.plane.stunt ? 'stunt' : 'plane' : c.ufo ? 'ufo' : 'glide' : S.mode === 'space' ? Sp.stage === 'orbit' ? 'space' : Sp.stage === 'pad' ? 'pad' : '' : FL.drin ? FL.platz ? 'sitz' : 'kabine' : S.deck ? 'deck' : S.mode === 'walk' && S.fall ? 'fall' : S.mode === 'walk' && S.chute ? 'chute' : S.mode, kk = k + (Net.on ? '+' : '') + (Miete.c ? 'm' : ''), K0 = !TOUCH && Opt.keys && KEYS[k], L0 = K0 && (Miete.c ? K0.concat('B|Miete') : K0), L = L0 && (Net.on ? L0.concat('1 – 8|zurufen') : L0); show('keys', !!L); if (!L || Seen.keys === kk) return; Seen.keys = kk;
  $('keys').innerHTML = L.map(q => { const [a, b] = q.split('|'); return '<span>' + b + a.trim().split(' ').map(t => '<kbd>' + t + '</kbd>').join('') + '</span>'; }).join('');
}
function hud() { // after every change of state
  keysShow();
  const b = document.body, c = S.car; b.dataset.mode = S.mode; b.classList.toggle('kab', FL.drin); b.classList.toggle('gast', !!LT.c); b.classList.toggle('sitzt', !!FL.platz || FL.aussen); b.classList.toggle('boat', !!(c && c.boat)); b.classList.toggle('horned', !!(c && (c.boat && (H => H.horn || H.blue || H.guns || H.tune)(hullOf(c)) || c.plane && c.plane.blue))); icon('hornI', c && c.boat && hullOf(c).guns ? 'bolt' : c && c.boat && hullOf(c).spray ? 'drop' : c && c.boat && hullOf(c).tune ? 'note' : 'horn'); if (c && c.plane && c.plane.stunt) $('trick').lastElementChild.textContent = c.plane.tank ? 'Wasser' : 'Trick'; { const q = c && c.model && c.dmg && c.dmg.hp < .985 ? c.dmg.hp : -1; show('hp', q >= 0); if (q >= 0) { text('hpN', Math.ceil(q * 100) + ' %'); vari('hpB', Math.round(q * 100)); $('hp').dataset.s = q < .25 ? '2' : q < .55 ? '1' : '0'; } } b.classList.toggle('canfly', S.mode === 'drive' && canFly(c)); { const w = isBike(c) && !!SPEC[c.model].wheelie; b.classList.toggle('wheel', w); icon('hbrI', w ? 'wheelie' : 'park'); $('hbr').setAttribute('aria-label', w ? 'Wheelie' : 'Handbremse'); } b.classList.toggle('stunt', S.mode === 'fly' && !!c.plane && !!c.plane.stunt); b.classList.toggle('cockpit', !!c && !S.cam && !isBike(c)); b.classList.toggle('rocket', !!(c && c.model && SPEC[c.model] && SPEC[c.model].boost) || !!(c && c.plane && c.plane.hover && HOVER[c.plane.hover].turbo) || S.mode === 'space' && Sp.stage === 'orbit'); S.credits = Math.min(MAXC, S.credits); text('cr', muenzen(S.credits)); text('cr2', muenzen(S.credits)); text('stickL', S.mode === 'walk' ? 'Gehen' : S.mode === 'float' ? 'Schweben' : 'Lenken');
}
function jobText() {
  if (Coup.s && !R.space && !Race.goal) { coupText(); return; }
  const g = goal(), K = KINDS[Job.kind]; show('task', !!g); if (!g) return; if (Race.goal) { text('taskT', 'Rennen'); text('taskA', 'Ziel: ' + g.name); icon('taskI', 'flag'); icon('pinI', 'flag'); show('taskC', false); return; } text('taskT', Job.phase === 1 ? (Job.own && Job.n > 1 ? Job.n + ' Pakete' : K.name) + ' abholen' : Job.phase === 2 ? (Job.own && Job.n > 1 ? 'Paket ' + (Job.k + 1) + ' von ' + Job.n : K.name) + ' abliefern' : 'Dein Ziel'); text('taskA', g.name ? g.name + (g.street && g.street !== g.name ? ', ' + g.street : '') : 'Punkt auf der Karte'); icon('taskI', Job.phase ? K.icon : 'flag'); icon('pinI', Job.phase === 1 ? K.icon : 'flag'); show('taskC', Job.phase === 2 && !!Job.limit);
}
const dist = g => { const d = Math.hypot(g.x - S.x, g.y - S.y); return d > 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d / 5) * 5 + ' m'; };

function pinTo(g) { // the goal pinned to the picture; at the rim when it is out of sight
  const m = $('pin'); if (!g || !S.view || g.space) { if (!g || !g.space) show('pin', false); return; }
  const v = S.view, d = [g.x - v.p[0], g.y - v.p[1], (g.z || 0) + 2.6 - v.p[2]], z = dot3(d, v.f), ty = Math.tan(v.fovy / 2), tx = ty * R.w / R.h, w = Stage.w, h = Stage.h; pinAt(m, dot3(d, v.r) / (Math.max(.1, Math.abs(z)) * tx), dot3(d, v.u) / (Math.max(.1, Math.abs(z)) * ty), z < 0, w, h);
}
function pinAt(m, x, y, behind, w, h) {
  const mx = 1 - (x >= 0 && !$('keys').hidden ? 380 : 96) / w, up = Stage.h > Stage.w, off = behind || Math.abs(x) > mx || Math.abs(y) > (up ? .6 : .8); if (off) { if (behind) { x = x >= 0 ? 1.2 : -1.2; y = -.1; } x = clamp(x, -mx, mx); y = clamp(y, up ? -.2 : x < -.6 ? .24 : -.02, up ? .42 : x < -.6 ? .34 : x > .6 ? .30 : .45); if (x > .6 && !up && TOUCH && h < 560 && S.mode === 'fly' && S.car && S.car.plane && S.car.plane.stunt) y = .36; }
  m.style.transform = 'translate(' + ((x * .5 + .5) * w).toFixed(1) + 'px,' + ((.5 - y * .5) * h).toFixed(1) + 'px)'; show('pin', true); m.classList.toggle('off', off);
}

function ui(dt) {
  if (S.mode === 'title') return; if (toastT > 0) { if ((toastT -= dt) <= 0) show('toast', false); } else if (Later.length && bigL <= 0) toast(...Later.shift()); if (bigL > 0 && (bigL -= dt) <= 0) show('big', false);
  if (S.mode === 'space' || S.mode === 'float') { sndUfo(); spaceUi(dt); return; } const c = S.car, aim = goal(), g = aim || (S.mode === 'fly' && c && c.plane && c.air && !c.plane.hover ? RUNPIN : null), far = false; if (!Job.phase) icon('pinI', g === RUNPIN ? 'plane' : 'flag'); if (R.space) show('pin', false); else { pinTo(g); if ((radT -= dt) <= 0) { radT = TOUCH ? .05 : .033; drawRadar(); } } wheelUi(); uiT -= dt; if (uiT > 0) return; uiT = .1;
  if (g && !far) text('pinD', dist(g)); if (Job.phase === 2) { text('taskC', clockText(Job.t)); $('taskC').classList.toggle('low', Job.t < 20); }
  if (!far) { const st = S.mode === 'walk' && (S.fall || S.chute) ? kronen(Math.max(0, Math.round(S.z))) + ' m hoch' : areaAt(S.x, S.y); if (st !== S.street) { S.street = st; text('plate', st); } }
  if (c && !far) { const v = Math.abs(c.v), top = c.model && SPEC[c.model].vmax ? SPEC[c.model].vmax : c.hover ? 38 + SPEC[c.model].top * .58 : c.boat ? hullOf(c).top : c.plane ? c.plane.top : c.ufo ? 222 : c.glide ? 56 : c.rover ? 17 : SPEC[c.model].top; text('kmh', tempoText(v)); text('alt', !c.boat && (c.glide || c.plane || c.hover) ? tempoUnit(v) + ', ' + kronen(Math.round(c.fly)) + ' m hoch' : tempoUnit(v)); vari('gaugeP', Math.min(100, Math.round(v / top * 100))); if (c.fuel !== undefined) { vari('boost', Math.round(c.fuel * 100)); $('boost').classList.toggle('dry', c.fuel < .06); } }
  coupUi(); flugUi(); const a = action(); show('ask', !!a); if (a) { text('askT', a.t); text('askN', a.n || ''); icon('askI', a.icon); }
  if (far) return; const loud = R.space ? null : c && c.siren ? c : Cars.list.filter(q => q.siren).reduce((b, q) => { q.sd = Math.hypot(q.x - S.x, q.y - S.y); return q.sd < 95 && (!b || q.sd < b.sd) ? q : b; }, null), wail = !loud ? 0 : loud === c ? 1 : (1 - loud.sd / 95) ** 2 * .45, mv = q => !R.space && Math.abs(q.v || 0) > 2 ? Math.hypot(q.x - S.x, q.y - S.y) : 99, f = Math.min(99, ...(c ? nearCars(S.x, S.y, 22) : Cars.list).map(mv));
  const sh = c || S.deck && S.deck.c.cruise && S.deck.c; sndUfo(); radioTick(); sndFrame({ car: sh, v: sh ? clamp(sh.v, -260, 260) : 0, throttle: S.thr, slip: c && c.slip || 0, near: f < 22 ? .22 * (1 - f / 22) : 0, height: c && c.fly || (S.fall || S.chute ? S.z : 0), fly: c && !c.boat && (c.glide || c.plane || c.hover), air: S.mode === 'walk' && (S.fall ? Math.abs(S.vz) * 1.25 : S.chute ? 12 : 0), plane: c && (c.plane || (c.hull && HULLS[c.hull].screw ? HULLS.hover.fan : null)), burn: c && c.burn, rpm: c && c.rpm, boost: Math.max(c && c.boost || 0, Site.noise), quiet: !!R.space || FL.drin, siren: wail, two: !!loud && loud.model !== 'pol' && !(loud.plane && loud.plane.blue === 1), sea: (S.y > -524 ? clamp(1 - (S.y + 524) / 100, 0, 1) : S.y > -875 ? .55 : 0) * (c && !c.boat ? .35 : 1) * clamp(1 - (c ? c.fly || 0 : Math.max(0, S.z)) / 120, 0, 1) });
}
// names of streets and places
const Areas = []; // {x0, y0, x1, y1, name} from the parts of the map outside the city
function areaAt(x, y) { if (R.space) return Ufo.hall === 'ufo' ? 'UFO-Station' : Ufo.hall === 'ring' ? 'Ringstation' : R.space === 'moon' ? 'Mond' : 'Weltall'; if (farOut(x, y)) return weltName(x, y); if (Insel.on && goldWiese(x, y)) return 'Flughafen Goldfelden'; if (Insel.on && cityOut(x, y) && (y > -540 || Math.abs(x) > 1300)) return ortName(x, y); for (const a of Areas) if (x > a.x0 && x < a.x1 && y > a.y0 && y < a.y1) return a.name; return y < -527 ? 'Meer' : streetAt(x, y); }
