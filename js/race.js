// Races between friends: one calls a place, the others join in, everybody starts at the same moment and the first one there wins.
'use strict';
const Race = { id: 0, on: false, call: null, goal: null, to: 0, t0: 0, T: 0, n: 0, lead: null, host: false, who: new Set(), fin: [], mine: false, end: 0 };
const RPLACE = ['strand', 'fisch', 'ring', 'kanal', 'nadel', 'kupfer', 'nord', 'hafen', 'rampe'], RWIN = [500, 300, 200], racePlace = k => ORTE.find(o => o.id === RPLACE[k]), raceTime = ms => Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') + ',' + Math.floor(ms / 100) % 10;
function bindRace() { $('raceTo').append(...RPLACE.map((id, k) => { const b = document.createElement('button'); b.textContent = racePlace(k).name; b.onclick = e => { e.stopPropagation(); sndUi(); raceCall(k); }; return b; })); }
function raceCall(k) {
  const o = racePlace(k); if (!Net.on || !o) return; if (!Net.P.size) { toast('Ein Rennen braucht mindestens einen Freund in der Stadt'); hubClose(); return; } if (R.space || S.mode === 'space') { hubClose(); toast('Rennen gibt es nur in der Stadt'); return; }
  raceOff(); Object.assign(Race, { id: 1 + Math.floor(Math.random() * 1e6), call: null, to: k, host: true, lead: null, who: new Set(['ich']), T: performance.now() + 12000, on: false, goal: null }); netEvent(6, Race.id, k); hubClose(); bigMsg('Rennen', 'Ziel: ' + o.name + '. Wer mitfährt, hat zwölf Sekunden.', 4);
}
function raceOff() { const was = Race.on; Object.assign(Race, { id: 0, on: false, call: null, goal: null, host: false, lead: null, T: 0, t0: 0, mine: false, end: 0, fin: [], who: new Set() }); if (was) { Job.route = null; jobText(); } }
function raceHear(p, e, k) {
  const id = e[2], now = performance.now(); if (typeof id !== 'number') return;
  if (k === 6) { const o = racePlace(e[3]); if (!o || Race.on || Race.host || R.space || S.mode === 'space') return; Race.call = { id, p, to: e[3], T: now + 11500 }; bigMsg('Rennen', p.name + ' ruft zum Rennen, Ziel: ' + o.name, 4); sndPing(520, 0, .1); sndPing(780, .12, .1); sndPing(1040, .24, .1); }
  else if (k === 7) { if (id !== Race.id) return; Race.who.add(p.id); if (Race.host) toastLater(p.name + ' fährt mit', 2.5); }
  else if (k === 8) { if (id !== Race.id || Race.host || Race.lead !== p || Race.on) return; raceCount(); }
  else if (k === 9) { if (id !== Race.id || !Race.on || Race.fin.some(q => q.p === p)) return; const ms = Math.abs(e[3] | 0); Race.fin.push({ p, ms }); toastLater(p.name + ' ist am Ziel, ' + raceTime(ms), 4); if (Race.mine && Race.fin.length >= Race.who.size) raceOff(); }
}
function raceJoin() { const c = Race.call; if (!c) return; Object.assign(Race, { id: c.id, call: null, to: c.to, lead: c.p, host: false, who: new Set(['ich', c.p.id]), T: 0, end: performance.now() + 30000 }); netEvent(7, c.id); sndInfo(); if (c.p.pl === 0 && Math.hypot(c.p.x - S.x, c.p.y - S.y) > 70) netVisit(c.p); else toast('Du fährst mit. Gleich geht es los.', 3); }
function raceCount() { const o = racePlace(Race.to); Object.assign(Race, { on: true, call: null, t0: performance.now() + 3400, n: 4, goal: { x: o.x, y: o.y, name: o.name, street: '' }, fin: [], mine: false, end: performance.now() + 300000 }); Job.route = null; jobText(); }
function raceStep() {
  if (!Net.on) { if (Race.id || Race.call) raceOff(); return; } const now = performance.now(); if (Race.call && (now > Race.call.T || !Net.P.has(Race.call.p.id))) Race.call = null;
  if (Race.host && !Race.on && Race.T && now > Race.T) { Race.T = 0; if (Race.who.size < 2) { raceOff(); toast('Niemand fährt mit. Versuch es später noch einmal.', 4); return; } netEvent(8, Race.id); raceCount(); }
  if (!Race.on) { if (Race.lead && Race.end && now > Race.end) raceOff(); return; } const n = Math.ceil((Race.t0 - now) / 1000); if (n < Race.n && n >= 0) { Race.n = n; if (n > 0 && n < 4) { bigMsg(String(n), '', 1); sndPing(660, 0, .16); } else if (n === 0) { bigMsg('Los!', 'Zum Ziel: ' + Race.goal.name, 2.4); sndPing(990, 0, .22); } }
  if (now > Race.end || R.space) { raceOff(); toast('Das Rennen ist vorbei', 3); return; } if (!Race.mine && now > Race.t0 && Math.hypot(S.x - Race.goal.x, S.y - Race.goal.y) < 24) { const ms = now - Race.t0, k = Race.fin.filter(q => q.ms < ms).length, c = RWIN[k] || 100; Race.mine = true; Race.fin.push({ p: null, ms }); netEvent(9, Race.id, Math.round(ms)); S.credits += c; Save.set('credits', S.credits); sndGood(); hud(); bigMsg(k ? 'Platz ' + (k + 1) : 'Gewonnen!', raceTime(ms) + ', ' + c + ' Münzen', 5); Race.goal = null; Job.route = null; jobText(); if (Race.fin.length >= Race.who.size) raceOff(); }
}
Acts.unshift(() => { const c = Race.call; return c && S.mode !== 'title' && !R.space ? { icon: 'flag', t: 'Mitmachen', n: 'Rennen, Ziel: ' + racePlace(c.to).name, f: raceJoin } : null; });
