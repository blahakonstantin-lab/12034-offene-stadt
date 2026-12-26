// The parts of the world that arrive after the start. A computer fetches all of them, one after the other. A phone only takes what is near or asked for, so that its memory lasts.
// And a small log on the device that says how the last visit ended.
'use strict';
const nahAn = (x, y, r) => Math.hypot(S.x - x, S.y - y) < r + Math.max(0, S.z - 8) * 1.6, daF = n => typeof window[n] === 'function' ? window[n]() : 0;
// name: [loader, what has to be there before, when a phone needs it (1: always)]
// The city has five gates to the big island. A phone opens them only when it has shown twice that it plays for four minutes without trouble, or when the player asks for it; until then it gets the closed city.
const Stadt = { offen: true }, inselDarf = () => !TOUCH || Opt.insel === 'an' || Opt.insel === 'auto' && Save.get('fest', 0) > 1;
const torNah = () => Math.max(Math.abs(S.x) - 508, S.y - 490), inselNah = () => Stadt.offen && (S.z > 45 || S.car && (S.car.fly || 0) > 45 || torNah() > -190 || Hub.on && Hub.tab === 'map' && S.time > 30);
const TEILE = {
  land: [() => daF('landLoad'), [], () => inselNah()], wald: [() => daF('waldLoad'), ['land'], () => Insel.on], halm: [() => daF('halmLoad'), ['land'], () => Insel.on], bau: [() => daF('bauLoad'), ['land'], () => Insel.on],
  fx: [() => fxLoad(), [], 1], fleet: [() => fleetLoad(), [], 1], miete: [() => mieteLoad(), ['fleet'], 1], sea: [() => seaLoad(), [], () => S.y < -250 || S.z > 45], natur: [() => naturLoad(), [], 1], foto: [() => fotoLoad(), [], () => Foto.on || Hub.on && S.time > 60], bits: [() => bitsLoad(), [], () => !!(S.car && S.car.model)], moto: [() => motoLoad(), [], () => S.time > 40],
  fleet2: [() => fleet2Load(), ['fleet'], () => S.time > 240 && Boot.level > 0], ski: [() => skiLoad(), ['sea'], () => S.y < -360], port: [() => portLoad(), [], () => S.y < -345 || S.z > 60], flug: [() => flugLoad(), ['port'], () => nahAn(0, -985, 150)], kabine: [() => kabineLoad(), ['port'], () => !!FL.ticket && !!S.deck], gold: [() => goldLoad(), ['land', 'port'], () => Insel.on && (goldNah(S.x, S.y, 900) || !!FL.k && FL.k.z.nach === 'gold')], markt: [() => marktLoad(), ['port'], () => nahAn(-340, -540, 330)], yacht: [() => yachtLoad(), ['sea', 'markt'], () => nahAn(-365, -600, 260)],
  boote: [() => booteLoad(), ['yacht', 'ski'], () => nahAn(612, -885, 360) || nahAn(86, -560, 130)], luft: [() => luftLoad(), ['port', 'markt'], () => nahAn(590, -990, 330) || S.roof], heli: [() => heliLoad(), ['luft', 'boote'], () => nahAn(556, -560, 230)], taxi: [() => ltLoad(), ['port'], () => !!ltNah(46)], flott: [() => flottLoad(), ['boote'], () => nahAn(350, -560, 190)],
  haus: [() => hausLoad(), ['sea'], () => S.y < -325 && S.y > -455 && S.x > -150 && S.x < 320 && S.z < 40], pad: [() => padLoad(), ['port'], () => nahAn(235, -704, 330)], tor: [() => torLoad(), ['pad'], () => Tor.list.some(q => nahAn(q.x, q.y, 70))], ufo: [() => ufoLoad(), [], () => !!R.space || nahAn(930, -1060, 330)]
};
const Teil = { p: {}, q: Promise.resolve(), now: '', done: [] };
function brauch(k) { // fetches a part and everything it stands on; always one at a time
  const t = TEILE[k]; if (!t) return Promise.resolve(); if (Teil.p[k]) return Teil.p[k];
  return Teil.p[k] = (async () => { for (const d of t[1]) await brauch(d); const run = Teil.q.then(async () => { if (R.lost) return; Teil.now = k; protoSave(true); try { await t[0](); } catch (e) { Guard.hit(e, 'Nachladen'); } Teil.now = ''; Teil.done.push(k); protoSave(true); await rest(TOUCH ? 420 : 60); }); Teil.q = run; await run; })();
}
function teileStart() { (async () => { for (const k in TEILE) if (!TOUCH || TEILE[k][2] === 1) await brauch(k); })(); if (TOUCH) setInterval(teileSchau, 1300); }
function teileSchau() {
  if (S.mode === 'title' || Teil.now || document.hidden || Boot.state !== 'ready') return; const eilig = FL.leer || S.car && Math.abs(S.car.v || 0) > 42 || S.mode === 'walk' && S.roof && S.air; // rushing past: only what can be seen from far away, the rest when the player slows down
  for (const k in TEILE) { const c = TEILE[k][2]; if (!Teil.p[k] && typeof c === 'function' && (!eilig || k === 'sea' || k === 'port' || k === 'land' || k === 'wald') && c()) { brauch(k); return; } }
  if (Stadt.offen && !Insel.on && torNah() > -30 && S.time - (Teil.sag || -99) > 25) { Teil.sag = S.time; toast('Die Insel wird geladen, einen Moment noch', 4); }
  if (Net.on) for (const p of Net.P.values()) if (p.pl === 0 && p.m) { if (p.m === 1) { const m = NCAR[p.k0]; if (m && !W.carInfo[m]) { brauch(SPEC[m] && SPEC[m].bike ? 'moto' : 'fleet2'); } } else if (p.m === 2) brauch(bootTeil(p.k0 > 1 ? HK[p.k0] : p.k0 === 1 ? 'ski' : 'mb')); else if (p.m === 5) brauch(flugTeil(NPLANE[p.k0])); else if (p.m === 4) brauch('ufo'); }
}
const bootTeil = k => { const H = HULLS[k]; return !H || k === 'mb' ? 'sea' : k === 'ski' ? 'ski' : H.pk === 3 ? 'flott' : ['blitz', 'segel', 'jacht', 'mega'].includes(k) ? 'yacht' : 'boote'; }, flugTeil = k => !PLANES[k] || ['jet', 'biz', 'kit', 'orb'].includes(k) ? 'port' : PLANES[k].pk === 'heli' ? LTK.some(q => q.m === k) ? 'taxi' : 'heli' : 'luft';
const warenTeil = q => q.ufo ? 'ufo' : q.sea ? bootTeil(q.sea) : q.air ? flugTeil(q.air) : SPEC[q.m] && SPEC[q.m].bike ? 'moto' : 'fleet2'; // part of the shop's goods
const ORTTEIL = { port: 'port', site: 'pad', sea: 'sea', markt: 'markt', luft: 'luft', boote: 'boote', heli: 'heli', flott: 'flott', haus: 'haus', insel: 'land', gold: 'gold', flug: 'flug' };
const ortHolt = o => Promise.all(Object.keys(ORTTEIL).filter(k => o[k]).map(k => brauch(ORTTEIL[k])));

// ---------------------------------------------------------------- how did the last visit end?
const Proto = { alt: Save.get('proto', null), t: 0, g: 0 };
function protoSave(now) { const t = performance.now(); if (!TOUCH || !now && t - Proto.t < 2500 || document.hidden || Boot.state === 'failed') return; Proto.t = t; const c = $('c'); Save.set('proto', { o: 1, d: Date.now(), l: (LEVELS[Boot.level] || {}).id, s: Math.round(t / 1000), p: Boot.state === 'ready' ? Teil.now ? 'holt ' + Teil.now : S.mode : 'Start: ' + Boot.stage, n: Teil.done.length, i: Insel.on ? 1 : 0, f: Math.round(1000 / Math.max(5, typeof ftime === 'number' ? ftime : 16)), w: (R.w || 0) + 'x' + (R.h || 0) + ' ' + (c ? c.width + 'x' + c.height : ''), x: Math.round(S.x || 0), y: Math.round(S.y || 0), g: Proto.g, e: Guard.last ? String(Guard.last).slice(0, 90) : '' }); }
function protoEnde() { const p = Save.get('proto', null); if (p && p.o) { p.o = 0; Save.set('proto', p); } }
if (TOUCH && Proto.alt && Proto.alt.o && Proto.alt.i && Date.now() - Proto.alt.d < 1728e5 && Proto.alt.s < 1500) { Proto.aus = true; Opt.insel = 'aus'; Save.set('insel', 'aus'); } // it ended badly with the island: back to the city alone
function protoText(p) { const u = navigator.userAgent, i = u.match(/(iPhone|iPad)[^)]*OS (\d+_\d+)/), a = u.match(/Android ([\d.]+)[;)] ?([^;)]*)/), g = i ? i[1] + ' ' + i[2].replace('_', '.') : a ? 'Android ' + a[1] + ' ' + a[2] : 'Gerät'; return [g, p.l, p.s + ' s', p.p, p.n + ' Teile' + (p.i ? ' mit Insel' : ''), p.f + ' Bilder', p.w, p.x + '/' + p.y, p.g ? 'Grafik angehalten' : '', p.e].filter(Boolean).join(', '); }
function protoZeigen() { // a visit that ended without a goodbye
  const p = Proto.alt; if (!TOUCH || !p || !p.o || Date.now() - p.d > 1728e5 || p.s > 1500) return false; const n = $('note'), t = p.s < 90 ? p.s + ' Sekunden' : Math.round(p.s / 60) + ' Minuten'; n.innerHTML = ''; const a = document.createElement('span'), b = document.createElement('small'); a.textContent = 'Letztes Mal endete das Spiel nach ' + t + '. ' + (Proto.aus ? 'Die große Insel ist deshalb erst einmal aus, in den Einstellungen kannst du sie wieder einschalten.' : 'Es lädt jetzt weniger auf einmal.') + ' Falls es wieder abstürzt, mach ein Bildschirmfoto von dieser Seite, es zeigt, woran es lag:'; b.textContent = protoText(p); b.style.cssText = 'display:block;margin-top:.45em;font-size:.82em;opacity:.8;line-height:1.35;overflow-wrap:anywhere'; n.append(a, b); show('note', true); return true;
}
addEventListener('pagehide', protoEnde); document.addEventListener('visibilitychange', () => { if (document.hidden) protoEnde(); });
