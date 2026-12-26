// Online: friends in the same city. Everyone tells the others about twelve times a second where he is; they are drawn a moment later, so that the movement stays smooth.
'use strict';
const NV = 1, NHZ = 12, NLAG = 150, NMAX = 14, NWEB = 9; // version of the messages, sendings per second, delay of the picture in ms, players besides oneself, guests in a city on the website
const Net = { on: false, busy: false, link: null, kind: '', code: '', host: false, note: '', bad: false, want: '', P: new Map(), N: 0, ev: [], evN: 0, at: 0, last: '', cars: [], fly: [], boats: [], men: [], ships: [], rovers: [], me: null, redo: 0, was: null, room: null, roomS: 0, beat: 0, gone: new Map() };
const NCOL = ['#ff8f4e', '#3ad6cf', '#ffd27a', '#a58bff', '#ff4d8d', '#7ddc6f', '#5aa9ff', '#f4f0fa'], NCAR = ['sport', 'gt', 'suv', 'sed', 'hat', 'wag', 'suv2', 'van', 'box', 'bus', 'raketa', 'mus', 'pick', 'cla', 'cab', 'targa', 'pol', 'm1', 'm2', 'm3', 'lim', 'off', 'hyp', 'min', 'mon', 'for', 'bug', 'feu', 'amb', 'trk', 'm4'], NPLANE = ['jet', 'biz', 'kit', 'orb', 'heli', 'doppel', 'wasser', 'delta', 'ballon', 'pack', 'kolibri', 'elster', 'samariter', 'falke', 'monarch', 'saebel', 'palazzo', 'titan', 'kranich']; // the order is part of the messages
const NSAY = ['Hallo!', 'Komm zu mir!', 'Fahr mir nach!', 'Wer ist schneller?', 'Super!', 'Haha!', 'Warte kurz', 'Bis bald!'];
const NPRE = ['Neon', 'Turbo', 'Palmen', 'Raketen', 'Sonnen', 'Wolken', 'Funken', 'Wellen', 'Sternen', 'Mango', 'Kokos', 'Blitz'], NPET = ['Fuchs', 'Otter', 'Igel', 'Falke', 'Hai', 'Dachs', 'Luchs', 'Wal', 'Gecko', 'Pinguin', 'Kater', 'Delfin'];
const netAny = L => L[Math.floor(Math.random() * L.length)], netNick = () => netAny(NPRE) + '-' + netAny(NPET), netCode = () => Array.from({ length: 5 }, () => netAny([...'BCDFGHKLMNPRSTVWXZ'])).join('');
// what comes from others is never trusted: names lose invisible and steering characters and are only ever shown as text
const netClean = (t, n) => String(t === undefined || t === null ? '' : t).normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u2028-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff0-\uffff]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const NCOL3 = i => { const h = String(NCOL[i % NCOL.length] || '#38b').replace('#', ''), v = k => { const s = h.length === 3 ? h[k] + h[k] : h.substr(k * 2, 2), x = parseInt(s, 16) / 255; return isFinite(x) ? x * x * .8 + .01 : .2; }; return [v(0), v(1), v(2)]; };
const netSkin = p => p.seed + 4 * (p.col + 1), netMySkin = () => Net.me ? Net.me.s + 4 * (Net.me.c + 1) : .37; // figure and colour of the clothes in one number
const netWhere = () => Ufo.hall === 'ufo' ? 4 : Ufo.hall === 'ring' ? 5 : S.mode === 'float' && !Raus.on ? 3 : R.space === 'moon' ? 2 : R.space === 'orbit' || S.mode === 'space' && R.space ? 1 : 0; // 0 city, 1 orbit, 2 moon, 3 station, 4 saucer hangar, 5 ring

// ---------------------------------------------------------------- the ways to the others: start(h), send(patch), close()
// h: state(id, everything he shares), gone(id), closed(reason)
const netTidy = p => { const o = {}; for (const k of ['i', 's', 'e']) { const v = p[k]; if (v === null || Array.isArray(v) && v.length < 17 && JSON.stringify(v).length < 900) o[k] = v; } if (p.r === null || typeof p.r === 'string' && p.r.length < 65) o.r = p.r; return o; }; // only what belongs there is passed on
const netMerge = (o, p) => { for (const k in p) if (p[k] === null) delete o[k]; else o[k] = p[k]; };
class LinkTabs { // two windows on one computer, for trying things out
  constructor(code) { this.id = 't' + Math.random().toString(36).slice(2); this.name = 'stadt12034-' + code; this.mine = {}; this.all = new Map(); }
  async start(h) {
    this.h = h; const c = this.ch = new BroadcastChannel(this.name); c.onmessage = e => { const m = e.data; if (!m || m.id === this.id) return; if (m.bye) { if (this.all.delete(m.id)) h.gone(m.id); return; } let o = this.all.get(m.id); if (!o) { o = {}; this.all.set(m.id, o); } netMerge(o, m.p || {}); h.state(m.id, o); if (m.new) this.post({ p: this.mine }); }; this.post({ new: true, p: this.mine });
  }
  post(m) { try { this.ch.postMessage({ ...m, id: this.id }); } catch (e) { /* closed */ } }
  send(p) { netMerge(this.mine, p); this.post({ p }); }
  close() { this.post({ bye: true }); try { this.ch.close(); } catch (e) { /* closed */ } }
}
class LinkPeer { // from browser to browser, a public service only helps them to find each other; the one who opened the city passes everything on
  constructor(code, host) { this.code = code; this.host = host; this.mine = {}; this.C = new Map(); this.O = new Map(); }
  cfg() { const q = new URLSearchParams(location.search).get('peer'), c = { debug: 0 }; if (q && /^[a-z0-9.-]+:\d+$/i.test(q)) { const [a, b] = q.split(':'); Object.assign(c, { host: a, port: +b, path: '/', secure: location.protocol === 'https:' }); } return c; } // ?peer=host:port tries things out with a service of one's own
  hid() { return 'stadt12034-' + this.code.toLowerCase(); }
  async start(h) {
    this.h = h; if (typeof Peer === 'undefined') await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/vendor/peerjs.min.js'; s.onload = ok; s.onerror = () => no(new Error('Der Teil für das Online-Spiel konnte nicht geladen werden. Prüfe die Verbindung.')); document.head.append(s); });
    const why = e => ({ 'peer-unavailable': 'Mit diesem Code ist gerade keine Stadt offen.', 'unavailable-id': 'besetzt', 'browser-incompatible': 'Dieser Browser kann sich nicht direkt mit anderen verbinden.', network: 'Keine Verbindung zum Internet.', 'socket-error': 'Keine Verbindung zum Internet.', 'server-error': 'Die Vermittlung antwortet gerade nicht. Versuch es in einer Minute noch einmal.' })[e && e.type] || 'Die Verbindung hat nicht geklappt. Versuch es noch einmal.';
    await new Promise((ok, no) => {
      let end = false; const fin = e => { if (end) return; end = true; clearTimeout(T); e ? no(e) : ok(); }, T = setTimeout(() => fin(new Error('Das dauert zu lange. Versuch es noch einmal.')), 22000), p = this.p = this.host ? new Peer(this.hid(), this.cfg()) : new Peer(this.cfg());
      p.on('error', e => { if (!end) { const x = new Error(why(e)); x.taken = e && e.type === 'unavailable-id'; fin(x); } });
      p.on('open', id => { if (this.id) return; this.id = id; if (this.host) { p.on('connection', c => this.add(c)); fin(); return; } const c = this.up = p.connect(this.hid(), { reliable: false, serialization: 'json' }); c.on('open', () => { this.wire(c, this.hid()); this.put(c, { p: this.mine }); fin(); }); c.on('error', () => fin(new Error('Die Verbindung zu der Stadt hat nicht geklappt.'))); });
    });
  }
  add(c) { c.on('open', () => { if (this.C.size >= NWEB) { this.put(c, { full: true }); setTimeout(() => c.close(), 400); return; } this.C.set(c.peer, c); this.O.set(c.peer, {}); this.put(c, { q: this.id, p: this.mine }); for (const [id, o] of this.O) if (id !== c.peer) this.put(c, { q: id, p: o }); this.wire(c, c.peer); }); }
  wire(c, id) { c.t0 = c.heard = performance.now(); c.k = 0; c.on('data', m => { const t = performance.now(); c.heard = t; if (t - c.t0 > 1000) { c.t0 = t; c.k = 0; } if (++c.k < (this.host ? 60 : 600)) this.data(id, m); }); c.on('close', () => this.lost(id)); c.on('error', () => this.lost(id)); }
  put(c, m) { try { if (c && c.open) c.send(m); } catch (e) { /* on its way out */ } }
  lost(id) { if (this.host) { if (!this.C.delete(id)) return; this.O.delete(id); for (const c of this.C.values()) this.put(c, { x: id }); this.h.gone(id); } else if (!this.shut) { this.shut = true; this.h.closed('Die Stadt wurde geschlossen oder die Verbindung ist weg.'); } }
  data(from, m) {
    if (!m || typeof m !== 'object') return; if (this.host) { const o = this.O.get(from); if (!o || !m.p || typeof m.p !== 'object') return; const p = netTidy(m.p); netMerge(o, p); this.h.state(from, o); for (const [id, c] of this.C) if (id !== from) this.put(c, { q: from, p }); return; }
    if (m.bye) { this.shut = this.full = true; this.h.closed('Die Stadt wurde geschlossen.'); return; } if (m.full) { this.shut = this.full = true; this.h.closed('Diese Stadt ist schon voll.'); return; } if (typeof m.x === 'string') { this.O.delete(m.x); this.h.gone(m.x); return; } if (typeof m.q !== 'string' || m.q === this.id || !m.p || typeof m.p !== 'object') return; let o = this.O.get(m.q); if (!o) { if (this.O.size > NMAX) return; o = {}; this.O.set(m.q, o); } netMerge(o, netTidy(m.p)); this.h.state(m.q, o);
  }
  old(now) { if (this.shut) return; if (this.host) { for (const [id, c] of this.C) if (now - c.heard > 25000) { this.lost(id); try { c.close(); } catch (e) { /* gone */ } } if (this.p && this.p.disconnected && !this.p.destroyed && now > (this.re || 0)) { this.re = now + 6000; try { this.p.reconnect(); } catch (e) { /* later */ } } } else if (this.up && now - this.up.heard > 20000) this.lost(this.hid()); } // silent ones are gone
  send(p) { netMerge(this.mine, p); if (this.host) for (const c of this.C.values()) this.put(c, { q: this.id, p }); else this.put(this.up, { p }); }
  close() { this.shut = true; const p = this.p; this.p = null; if (this.host) for (const c of this.C.values()) this.put(c, { bye: 1 }); setTimeout(() => { try { if (p) p.destroy(); } catch (e) { /* gone */ } }, 250); }
}
class LinkRoom { // on claude.ai: everyone who has the game open there
  constructor(ns) { this.ns = ns; }
  async start(h) {
    const see = p => { if (p.sameTab) this.id = p.peer; else if (p.kind === 'viewer') h.state(p.peer, p.presence || {}); }; let first = true;
    await new Promise((ok, no) => { const T = setTimeout(() => { if (first) no(new Error('Der Online-Raum antwortet nicht. Versuch es noch einmal.')); }, 15000); this.off = this.ns.onPeers(c => { for (const p of c.left) if (!p.sameTab) h.gone(p.peer); for (const p of c.joined) see(p); for (const p of c.updated) see(p); if (first) { first = false; clearTimeout(T); ok(); } }, e => { if (first) { first = false; clearTimeout(T); no(new Error('Hier kannst du gerade nicht online gehen.')); } else if (!this.shut) { this.shut = true; h.closed('Die Verbindung zu den anderen ist weg.'); } }); });
  }
  send(p) { try { const r = this.ns.presence(p); if (r && r.catch) r.catch(e => { if (!this.told) { this.told = true; console.warn('Raum', e && e.code, e && e.message); } }); } catch (e) { /* not connected */ } }
  close() { this.shut = true; this.send({ i: null, s: null, e: null, r: null }); if (this.off) this.off(); }
}

// ---------------------------------------------------------------- going online and leaving
const netWeb = !(window.claude && typeof window.claude.use === 'function'), netTest = new URLSearchParams(location.search).get('net') === 'tabs';
if (!netWeb) { Net.roomS = 1; window.claude.use('room').then(ns => { Net.room = ns; Net.roomS = ns ? 2 : 3; netShow(); }, () => { Net.roomS = 3; netShow(); }); }
function netSave() { Save.set('ich', Net.me); if (Net.on) Net.link.send({ i: netCard() }); }
const netCard = () => [NV, Net.me.n, Net.me.c, Net.me.k, Net.me.s];
async function netGo(how, code, again) { // how: 'open' a city, 'join' one with its code, 'room' on claude.ai
  if (Net.on || Net.busy) return; clearTimeout(Net.redo); Net.busy = true; Net.bad = false; Net.note = how === 'open' ? 'Deine Stadt wird geöffnet …' : 'Verbindung wird aufgebaut …'; netShow(); let L = null;
  const h = { state: (id, o) => { if (Net.link === L || Net.busy) netState(id, o); }, gone: id => netGone(id), closed: why => { if (Net.link !== L) return; const re = Net.on && how === 'join' && !L.full; netStop(why); if (re) netAgain(code, 1); } };
  try {
    for (let k = 0; ; k++) { Net.code = how === 'open' ? netCode() : code || ''; L = netTest ? new LinkTabs(Net.code || 'raum') : how === 'room' ? new LinkRoom(Net.room) : new LinkPeer(Net.code, how === 'open'); Net.link = L; L.send && how !== 'room' && L.send({ i: netCard() }); try { await L.start(h); break; } catch (e) { L.close(); if (e.taken && k < 4) continue; throw e; } }
    Net.kind = how === 'room' ? 'room' : 'web'; Net.host = how === 'open'; Net.on = true; Net.was = null; Net.last = ''; Net.at = 0; Net.ev = []; L.send({ i: netCard(), e: [] }); netTell(performance.now(), true); Net.note = ''; if (again) toastLater('Du bist wieder dabei', 3); else sndGood(); if (netWeb && how !== 'room') history.replaceState(null, '', '#' + Net.code); if (how === 'join' && !again) setTimeout(() => { const p = Net.link === L && ((L.hid && Net.P.get(L.hid())) || [...Net.P.values()][0]); if (!p || p.pl !== 0 || R.space || S.mode === 'space' || S.mode === 'float') return; const d = Math.hypot(p.x - S.x, p.y - S.y); if (d > 60) netVisit(p); else if (d < 2 && S.mode === 'walk') { const q = standNear(p.x + Math.sin(S.yaw) * 2.4, p.y - Math.cos(S.yaw) * 2.4); S.x = q.x; S.y = q.y; S.z = groundZ(q.x, q.y); } }, 1300); // the guest arrives where the friend is
  } catch (e) { Net.link = null; Net.code = ''; Net.bad = true; Net.note = e && e.message ? e.message : 'Das hat nicht geklappt.'; for (const id of [...Net.P.keys()]) netGone(id, true); if (!again) sndBuzz(); }
  Net.busy = false; netShow(); netBadge();
}
function netAgain(code, n) { if (n > 4 || Net.on || Net.busy) return; Net.note = 'Die Verbindung ist weg. Es wird noch einmal versucht …'; Net.bad = true; netShow(); Net.redo = setTimeout(() => netGo('join', code, true).then(() => { if (!Net.on) { if (n < 4) netAgain(code, n + 1); else netShow(); } }), 1500 + 2000 * n); } // a short gap in the connection, or the phone was asleep
function netStop(why) { // back to the own city
  clearTimeout(Net.redo); if (S.ride) rideOff();  const L = Net.link; Net.on = false; Net.link = null; if (L) L.close(); for (const id of [...Net.P.keys()]) netGone(id, true); Net.cars.length = Net.fly.length = Net.boats.length = Net.men.length = Net.ships.length = Net.rovers.length = 0; Net.code = ''; Net.host = false; Net.note = why || ''; Net.bad = !!why; if (why) { toastLater(why, 5); sndBuzz(); } if (netWeb && location.hash) history.replaceState(null, '', location.pathname + location.search); netShow(); netBadge();
}
addEventListener('pagehide', () => { if (Net.on) Net.link.close(); }); addEventListener('pageshow', e => { if (e.persisted && Net.on) netStop(); });

// ---------------------------------------------------------------- what the others get to know
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
function quatOf(m) { // turn as three numbers, the fourth follows from them and is never negative
  const t = m[0] + m[4] + m[8]; let x, y, z, w; if (t > 0) { const s = Math.sqrt(t + 1) * 2; w = s / 4; x = (m[7] - m[5]) / s; y = (m[2] - m[6]) / s; z = (m[3] - m[1]) / s; } else if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; w = (m[7] - m[5]) / s; x = s / 4; y = (m[1] + m[3]) / s; z = (m[2] + m[6]) / s; } else if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; w = (m[2] - m[6]) / s; x = (m[1] + m[3]) / s; y = s / 4; z = (m[5] + m[7]) / s; } else { const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; w = (m[3] - m[1]) / s; x = (m[2] + m[6]) / s; y = (m[5] + m[7]) / s; z = s / 4; }
  return w < 0 ? [-x, -y, -z] : [x, y, z];
}
function matOf(q) { const [x, y, z, w] = q; return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]; }
// place, kind, position, turn, speed, four numbers that depend on the kind, switches
function netMine() {
  const ship = S.deck && S.deck.c.cruise ? S.deck.c : flugMit(), c = S.car || ship, pl = netWhere(); let m = S.mode === 'ride' ? 10 : 0, x = S.x, y = S.y, z = S.z || 0, q = [S.yaw % 6.2832, S.pitch || 0, 0], v = Math.hypot(S.vx || 0, S.vy || 0), a = 0, b = 0, d = 0, e = 0, f = Hub.on || document.hidden ? 64 : 0;
  if (c && (ship || S.mode === 'drive' || S.mode === 'fly' || S.mode === 'space')) {
    v = c.v || 0; q = quatOf(c.rot || carRot(c.h, 0, 0)); x = c.x; y = c.y; z = (c.z || 0) + (c.dz || 0) + (c.fly || 0); b = c.col || 0;
    if (S.mode === 'space') { if (!pl) { m = 9; } else { m = 6; a = c.ufo ? 1 : c.model ? 10 + Math.max(0, NCAR.indexOf(c.model)) : 0; d = c.boost || 0; } } else if (c.rover) { m = 7; d = c.steer || 0; } else if (c.boat) { m = 2; a = Math.max(0, HK.indexOf(hullKey(c))); d = c.steer || 0; f |= (c.siren ? 8 : 0) | (c.spray ? 4 : 0); } else if (c.ufo) { m = 4; f |= c.legs ? 1 : 0; } else if (c.plane) { m = 5; a = Math.max(0, NPLANE.indexOf(NPLANE.find(k => PLANES[k] === c.plane))); d = c.thr || 0; f |= (c.up ? 1 : 0) | (c.own ? 2 : 0) | (c.siren ? 8 : 0); } else if (c.glide) m = 3;
    else { m = 1; a = Math.max(0, NCAR.indexOf(c.model)); d = c.steer || 0; e = c.fold || 0; f |= (c.state & 1) | (c.boost > .05 ? 4 : 0) | (c.siren ? 8 : 0) | (c.chute > .1 ? 16 : 0) | (c.hover ? 32 : 0); }
  } else if (S.mode === 'float') m = 8; else if (S.mode === 'dive') { m = 8; v = S.spd || 0; f |= (Dive.gear ? 1 : 0) | (Dive.zug > .4 ? 2 : 0) | (Dive.unter ? 4 : 0); } else if (m) a = S.seat || 1; else { if (pl === 5) x = Ufo.ang * WHEEL.R; if (S.air) f |= 2; if (S.chute) f |= 4; if (Tun.dance) f |= 8; }
  return [pl, m, r2(x), r2(y), r2(z), r3(q[0]), r3(q[1]), r3(q[2]), r2(v), a, b, r2(d), r2(e), f];
}
function netTell(now, force) { // only when something has changed, and a sign of life every second
  if (!Net.on || !force && now - Net.at < 1000 / NHZ - 4) return; const s = netMine(), k = s.join(); if (!force && k === Net.last && now - Net.at < 1000) return; Net.last = k; Net.at = now; Net.link.send({ s: [Math.round(now), ...s] });
}
function netEvent(...a) { if (!Net.on) return; Net.ev.push([++Net.evN, ...a]); if (Net.ev.length > 8) Net.ev.shift(); Net.link.send({ e: Net.ev.slice() }); }
setInterval(() => { if (Net.on && (document.hidden || performance.now() - Net.at > 900)) netTell(performance.now(), performance.now() - Net.at > 900); netOld(); }, 1000);

// ---------------------------------------------------------------- what comes from the others
function netState(id, o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.i) || o.i[0] !== NV) { if (Net.P.has(id)) netGone(id); return; } let p = Net.P.get(id); const now = performance.now(), i = o.i, name = netClean(i[1], 16) || 'Gast', col = Math.abs(i[2] | 0) % NCOL.length, kind = Math.abs(i[3] | 0) % 3, seed = typeof i[4] === 'number' && i[4] >= 0 && i[4] < 1 ? i[4] : .4;
  if (!p) { if (Net.P.size >= NMAX) return; p = { id, n: ++Net.N, buf: [], seen: now, evN: 0, new: true, pl: -1, m: 0, man: null, body: null }; Net.P.set(id, p); }
  if (p.name !== name || p.col !== col) { const was = p.name; p.name = name; p.col = col; netTag(p); if (was === undefined) { const g = Net.gone.get(name); if (!(g && now - g < 40000)) { toastLater(name + ' ist da', 3.5); sndPing(660, 0, .10); sndPing(880, .1, .10); } netBadge(); } netShow(); } p.kind = kind; p.seed = seed; const on = typeof o.r === 'string' ? o.r : ''; if (p.on !== on) { p.on = on; if (on && Net.link && on === Net.link.id) { toastLater(p.name + ' fährt bei dir mit', 3.5); sndPing(700, 0, .09); sndPing(930, .09, .09); } }
  const s = o.s; if (Array.isArray(s) && s.length === 15 && s.every(v => typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e12)) netSnap(p, s, now);
  if (Array.isArray(o.e)) { let top = p.evN; for (const e of o.e.slice(-8)) { if (!Array.isArray(e) || typeof e[0] !== 'number' || e[0] <= p.evN) continue; top = Math.max(top, e[0]); if (!p.new) try { netHear(p, e); } catch (x) { Guard.hit(x, 'Online'); } } p.evN = top; } if (p.new) { p.new = false; Net.was = null; } // tells the newcomer which boat or plane is taken
}
function netSnap(p, s, now) {
  const [t, pl, m, x, y, z, a, b, c, v, k0, k1, k2, k3, f] = s, B = p.buf, l = B[B.length - 1]; if (pl < 0 || pl > 5 || m < 0 || m > 10 || Math.abs(x) > 30000 || Math.abs(y) > 30000 || Math.abs(z) > 30000) return; if (l && t <= l.t) return; p.seen = now;
  const off = now - t; p.off = p.off === undefined || off < p.off ? off : Math.min(off, p.off + 1.5); // the quickest message tells how far the two clocks are apart
  const q = { t, pl, m, x, y, z, a, b, c, v, k0: k0 | 0, k1: Math.abs(k1 | 0), k2, k3, f: f | 0, u: [0, 0, 0] }; if (l && l.pl === pl && l.m === m && l.k0 === q.k0 && Math.hypot(x - l.x, y - l.y, z - l.z) < 2 + (Math.max(Math.abs(v), Math.abs(l.v)) * 1.6 + 16) * (t - l.t) / 1000) { const g = 1000 / (t - l.t); q.u = [(x - l.x) * g, (y - l.y) * g, (z - l.z) * g]; l.u = B.length > 1 ? l.u.map((w, i) => (w + q.u[i]) / 2) : q.u.slice(); } else B.length = 0; B.push(q); if (B.length > 16) B.shift();
}
function netGone(id, quiet) { const p = Net.P.get(id); if (!p) return; Net.P.delete(id); if (p.tag) p.tag.remove(); Net.gone.set(p.name, performance.now()); if (!quiet) { toastLater(p.name + ' ist weg', 3); netShow(); netBadge(); } if (p.took) for (const [c, q] of p.took) if (c.x > 9e4) { [c.x, c.y, c.h] = q; netRest(c); } if (p.cars) for (const c of p.cars) { const k = Cars.list.indexOf(c); if (k >= 0) Cars.list.splice(k, 1); } }
// boats, gliders and planes that stand around are the same ones for everybody: whoever takes one takes it away from the others too
const netYard = k => [Sea.boats, Gliders, Planes][k] || [], netIdx = c => { if (c && !c.model && !c.own && !c.net && !c.dorf) for (let k = 0; k < 3; k++) { const i = netYard(k).indexOf(c); if (i >= 0 && !(k === 1 && i > 3)) return [k, i]; } return null; }, netRest = c => { if (c.boat) Object.assign(c, { v: 0, vl: 0, yr: 0, steer: 0 }); else parkFlyer(c); };
function netSeat() { const a = Net.was, b = S.car || (S.deck && S.deck.c.cruise ? S.deck.c : flugMit()); if (a === b) return; Net.was = b; const i = netIdx(a), j = netIdx(b); if (i) netEvent(11, ...i, r2(a.x), r2(a.y), r3(a.h % 6.2832)); if (j) netEvent(10, ...j); }
function netOld() { const now = performance.now(); if (Net.on && Net.link.old) Net.link.old(now); for (const [id, p] of Net.P) if (now - p.seen > (Net.kind === 'room' ? 30000 : 15000)) netGone(id); }
function netCarAt(x, y, r) { let b = null, bd = r; for (const l of W.parkCell) for (const c of l) { const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; b = c; } } for (const c of Cars.list) if (c !== S.car && (c.left || c.peer)) { const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; b = c; } } return b; }
function netHear(p, e) {
  const k = e[1], near = p.pl === netWhere() && p.x !== undefined ? Math.hypot(p.x - S.x, p.y - S.y) : 1e9;
  if (k === 1) { const t = NSAY[e[2]]; if (!t) return; p.say = t; p.sayT = performance.now() + 5000; netTag(p); toastLater(p.name + ': ' + t, 3); sndPing(740, 0, .09); sndPing(990, .08, .09); }
  else if (k === 2) { if (near < 120) sndToot(1 - near / 120); }
  else if (k === 3) { if (p.pl > 0 || !isFinite(e[2] + e[3])) return; const c = netCarAt(e[2], e[3], 1.6); if (c) { if (c.peer && c.peer !== p) return; if (c.parked) { const l = W.parkCell[c.cell]; l.splice(l.indexOf(c), 1); R.shKey = ''; } else Cars.list.splice(Cars.list.indexOf(c), 1); if (S.mine === c) S.mine = null; } }
  else if (k === 4) { const m = NCAR[e[2]], x = e[4], y = e[5]; if (!m || !W.carInfo[m] || !isFinite(x + y + e[6]) || Math.abs(x) > 5200 || y < -2100 || y > 6200 || netCarAt(x, y, 1.6)) return; const c = { model: m, col: Math.abs(e[3] | 0) % PAINT.length, x, y, z: groundZ(x, y), h: e[6], left: true, state: 0, steer: 0, spin: 0, id: 1000 + ++Net.N }; c.rot = carRot(c.h, 0, isBike(c) ? -.19 : 0); if (isBike(c)) { c.stand = true; c.steer = .45; } if (e[7]) { c.peer = p; (p.cars = p.cars || []).push(c); if (p.cars.length > 2) { const o = p.cars.shift(), k = Cars.list.indexOf(o); if (k >= 0) Cars.list.splice(k, 1); } } else { const L = Cars.list.filter(q => q.left && !q.own && !q.peer); if (L.length > 5) Cars.list.splice(Cars.list.indexOf(L[0]), 1); } Cars.list.push(c); }
  else if (k === 5) { if (Site.state === 2 && !R.space && S.mode !== 'space' && !siteBusy() && Sp.orb && Sp.orb.pad && Math.hypot(S.x - RAMP.x, S.y - RAMP.y) > 60) siteLaunch(true); }
  else if (k === 10 || k === 11) {
    const c = netYard(e[2])[e[3]]; if (!c || c === S.car || FL.drin && c === FL.c || !netIdx(c) || c.npc || c.ai) return; const T = p.took || (p.took = new Map()); if (k === 10) { if (!T.has(c) && c.x < 9e4) { T.set(c, [c.x, c.y, c.h]); c.x = c.y = 1e5; } return; }
    const x = e[4], y = e[5], h = e[6]; if (!isFinite(x + y + h) || Math.abs(x) > 5200 || y < -2100 || y > 6200) return; T.delete(c); Object.assign(c, { x, y, h }); netRest(c);
  }
  else if (k === 12) { const x = e[2], y = e[3]; if (p.pl === 0 && !R.space && isFinite(x + y + e[4] + e[5]) && Math.hypot(x - S.x, y - S.y) < 900 && !Fun.fire) fireGo(x, y, e[4], Math.abs(e[5] | 0)); }
  else if (k === 13) { if (near < 900) gunHear(p, e[2] | 0, e[3] | 0); }
  else if (k > 5 && k < 10) raceHear(p, e, k);
}
const sndToot = k => { for (const f of [392, 494]) sndPing(f, 0, .10 * k, 'sawtooth'); for (const f of [392, 494]) sndPing(f, .14, .10 * k, 'sawtooth'); };

// ---------------------------------------------------------------- the others in the picture
function netPose(p, now) { // where he was a moment ago; a little further in the same direction when nothing newer has come
  const B = p.buf; if (!B.length) return null; const T = now - p.off - NLAG; let i = B.length - 1; while (i > 0 && B[i].t > T) i--; const a = B[i], b = B[i + 1], o = { ...a }; if (!b || T < a.t) { const e = clamp(T - a.t, 0, 300) / 1000 * Math.min(1, (Math.abs(a.v) + 3) / (Math.hypot(...a.u) || 1)); o.x += a.u[0] * e; o.y += a.u[1] * e; o.z += a.u[2] * e; o.q = netTurn(a); return o; }
  const d = b.t - a.t, u = clamp((T - a.t) / d, 0, 1), g = d / 1000, u2 = u * u, u3 = u2 * u, w = [2 * u3 - 3 * u2 + 1, (u3 - 2 * u2 + u) * g, 3 * u2 - 2 * u3, (u3 - u2) * g], k = ['x', 'y', 'z']; for (let j = 0; j < 3; j++) o[k[j]] = a[k[j]] * w[0] + a.u[j] * w[1] + b[k[j]] * w[2] + b.u[j] * w[3];
  o.v = lerp(a.v, b.v, u); o.k2 = lerp(a.k2, b.k2, u); o.k3 = lerp(a.k3, b.k3, u); if (a.m === 0 || a.m === 8) { o.a = a.a + angDiff(b.a, a.a) * u; o.b = lerp(a.b, b.b, u); return o; } const A = netTurn(a), E = netTurn(b), s = A[0] * E[0] + A[1] * E[1] + A[2] * E[2] + A[3] * E[3] < 0 ? -1 : 1, q = A.map((v, j) => v * (1 - u) + E[j] * s * u), n = Math.hypot(...q) || 1; o.q = q.map(v => v / n); return o;
}
function netTurn(a) { const l = Math.min(1, a.a * a.a + a.b * a.b + a.c * a.c); return [a.a, a.b, a.c, Math.sqrt(1 - l)]; }
function netFrame(dt) { // once per picture: moves everybody and sorts them into the lists that are drawn
  if (!Net.on && !Net.busy) return; const now = performance.now(), here = netWhere(); if (S.ride && S.mode !== 'ride') { S.ride = null; Net.link.send({ r: null }); } netSeat(); netTell(now); Net.cars.length = Net.fly.length = Net.boats.length = Net.men.length = Net.ships.length = Net.rovers.length = 0;
  for (const p of Net.P.values()) {
    const o = netPose(p, now); if (!o) continue; if (p.pl !== o.pl || p.m !== o.m) { p.pl = o.pl; p.m = o.m; p.body = null; p.moved = true; } p.x = o.x; p.y = o.y; p.z = o.z; p.v = o.v; p.f = o.f; p.k0 = o.k0; p.up = 2.1; const m = o.m; p.see = o.pl === here; if (!p.see) continue;
    if (m === 0 || m === 8) netMan(p, o, dt, here); else if (m === 9) p.up = 3; else if (m === 10) p.up = 2.9; else {
      const M = matOf(o.q), h = Math.atan2(-M[1], M[4]); let c = p.body;
      if (m === 1) {
        const k = NCAR[o.k0], inf = k && W.carInfo[k]; if (!inf) continue; if (!c || c.model !== k) c = p.body = { net: p, model: k, id: 2000 + p.n * 2 + (p.kind ? 1 : 0), spin: 0, vl: 0, yr: 0, dz: 0, boost: 0, chute: 0, pp: 0 }; const hov = !!(o.f & 32), e = 1 - Math.exp(-dt * 9);
        Object.assign(c, { col: o.k1 % PAINT.length, x: o.x, y: o.y, h, rot: M, v: o.v, steer: o.k2, fold: o.k3, hover: hov, z: hov ? 0 : o.z, fly: hov ? o.z : 0, pitch: Math.asin(clamp(M[7], -1, 1)), roll: 0, state: o.f & 1 | (R.preset === 2 ? 2 : 0), siren: !!(o.f & 8), boost: lerp(c.boost, o.f & 4 ? 1 : 0, e), chute: lerp(c.chute, o.f & 16 ? 1 : 0, e) }); c.spin -= o.v / (inf.r || .34) * dt; Net.cars.push(c); p.up = inf.bike ? 2.2 : (inf.h || 1.5) + .75;
      } else if (m === 2) { if (!c) c = p.body = { net: p, boat: true, id: 2000 + p.n * 2 + (p.kind ? 1 : 0) }; Object.assign(c, { ski: o.k0 === 1, hull: o.k0 > 1 ? HK[o.k0] : undefined, col: o.k1 % PAINT.length, x: o.x, y: o.y, z: o.z, h, rot: M, v: o.v, steer: o.k2, fly: 0, siren: !!(o.f & 8), spray: !!(o.f & 4) }); Net.boats.push(c); p.up = c.ski ? 2.3 : hullOf(c).eye[2] + 1.5; }
      else if (m === 6) { if (!c) c = p.body = { net: p, spin: 0 }; Object.assign(c, { ufo: o.k0 === 1, model: o.k0 > 9 && W.carInfo[NCAR[o.k0 - 10]] ? NCAR[o.k0 - 10] : undefined, fold: 1, state: 2, steer: 0, dz: 0, col: o.k1, x: o.x, y: o.y, fly: o.z, z: 0, rot: M, h, v: o.v, boost: o.k2, burn: o.k2 }); c.spin += dt * (2.4 + Math.abs(o.v) * .01); Net.ships.push(c); p.up = 5; }
      else if (m === 7) { if (!c) c = p.body = { net: p, spin: 0 }; Object.assign(c, { x: o.x, y: o.y, z: o.z, h, rot: M, steer: o.k2, v: o.v }); c.spin -= o.v / .41 * dt; Net.rovers.push(c); p.up = 2.4; if (Men.sit) { const q = Men.sit[p.kind], w = at3(M, [-.36, -.30 - q[1], 1.70 - q[2]], [o.x, o.y, o.z]); Net.men.push({ net: p, kind: p.kind, seed: netSkin(p) + 128, hs: 1, clip: 3, ph: 0, h, rot: M, x: w[0], y: w[1], z: w[2], zz: w[2] }); } }
      else { if (!c) c = p.body = { net: p, spin: 0, pa: 0 }; Object.assign(c, { glide: m !== 5, ufo: m === 4, plane: m === 5 ? PLANES[NPLANE[o.k0]] || PLANES.kit : null, col: o.k1, x: o.x, y: o.y, z: 0, fly: o.z, h, rot: M, v: o.v, state: 2, legs: m === 4 && !!(o.f & 1), up: m === 5 && !!(o.f & 1), own: m === 5 && !!(o.f & 2), siren: m === 5 && !!(o.f & 8), thr: o.k2, burn: 0, dz: 0 }); if (m === 5) { c.spin = o.k2 > .02 ? 30 : 0; c.pa += dt * (6 + 40 * o.k2); } else c.spin += dt * 3; Net.fly.push(c); p.up = m === 4 ? 5.4 : m === 5 ? c.plane.r * 2 + 2 : 2; }
    }
  }
  for (const p of Net.P.values()) if (p.m === 10 && p.see) { const q = p.on === Net.link.id ? S.car && { x: S.car.x, y: S.car.y, z: (S.car.z || 0) + (S.car.fly || 0), up: 2 } : Net.P.get(p.on); if (q && q.x !== undefined) { p.x = q.x; p.y = q.y; p.z = q.z; p.up = q.up + .55; } } // passengers sit where their driver is
}
function netMan(p, o, dt, here) { // on foot: standing, walking or running, whatever fits the speed
  const m = p.man || (p.man = { ph: Math.random(), hs: 1, net: p }), v = Math.abs(o.v), clip = v < .35 ? 1 : v < 4 ? 0 : 2, inf = Men.info && Men.info[Men.kinds[p.kind]]; if (!inf) return; Object.assign(m, { kind: p.kind, seed: netSkin(p) + (here === 2 ? 128 : 0), clip, x: o.x, y: o.y, z: o.z, zz: o.z, h: o.a, rot: null, taucher: 0 }); m.ph = (m.ph + (clip === 1 ? dt * .16 : clip === 2 ? v / inf.run * dt : v / inf.walk * dt)) % 1;
  if (o.m === 0 && o.f & 8 && Men.tanz && v < .6) Object.assign(m, { clip: tanzClip(p.kind, Math.floor(Haus.beat / 16 + p.n) % 3), ph: (Haus.beat / 4) % 1 }); // dances in the club
  if (o.m === 0 && o.f & 2 && !(o.f & 4) && o.u[2] < -14) { const r = carRot(o.a, -1.25, 0); Object.assign(m, { rot: r, clip: 1, z: o.z + 1, zz: o.z + 1 }); } // falls flat, arms and legs in the wind
  if (o.m === 8 && !p.pl) { const ph = m.ph, u = o.f & 1; Object.assign(m, taucherMann(o.x, o.y, o.z - (o.f & 4 ? 0 : .12), o.a, o.b, p.kind, 0, 0, clamp(v / 1.4, 0, 1))); m.zz = m.z; m.seed = netSkin(p) + (u ? 256 : 0); m.gcol = u ? NCOL3(p.col) : null; m.taucher = u ? 1 : 0; m.zug = u && o.f & 2 ? 1 : 0; m.ph = (ph + dt * (.32 + Math.min(v, 6) * .10)) % 1; p.up = .7; if (u && o.f & 4 && RF.state === 2 && Math.random() < dt * 6 && Math.sin(S.time * 1.5 + p.n) > .2) blase(o.x, o.y, o.z + .05, .008 + Math.random() * .03, 0, 0, .4); }
  else if (o.m === 8) { const r = carRot(o.a, o.b * .7 - .25, 0), q = at3(r, [0, -.1, -1.55], [o.x, o.y, o.z]); Object.assign(m, { x: q[0], y: q[1], z: q[2], zz: q[2], rot: r, clip: 1 }); p.up = .5; }
  else if (here === 5) { let a = (o.x / WHEEL.R - Ufo.ang) % 6.2832; if (a > Math.PI) a -= 6.2832; if (a < -Math.PI) a += 6.2832; if (Math.abs(a) > 1.1) { p.see = false; return; } const c = Math.cos(a), s = Math.sin(a), r = mul3([c, 0, -s, 0, 1, 0, s, 0, c], carRot(o.a, 0, 0)); Object.assign(m, { x: WHEEL.x + WHEEL.R * s, z: WHEEL.z + WHEEL.R * (1 - c), rot: r }); m.zz = m.z; p.x = m.x; p.z = m.z; }
  if (!S.car && Math.hypot(m.x - S.x, m.y - S.y) < .5 && !S.ride) return; Net.men.push(m); // standing in the same spot one would look out of his head
}
function netFlyers(P, cam, shadow, cube) { for (const c of Net.fly) { const d = Math.hypot(c.x - cam[0], c.y - cam[1], c.fly - cam[2]); if (c.plane) { if (Port.state === 2) planeQueue(c, P, cam, shadow, cube, shadow ? 150 : cube ? 260 : 4200); } else if (d > (shadow ? 140 : cube ? 160 : c.ufo ? 2600 : 700) || !boxIn(P, c.x, c.y, c.fly + 2, 6, 6, 4)) continue; else if (c.ufo) queueUfo(c, c.x, c.y, c.fly, c.rot, d, false, shadow, c.legs); else queueFlyer(c, c.fly, PAINT[c.col % PAINT.length], d); } }
function netShips(P, cam, shadow) { for (const c of Net.ships) { const d = Math.hypot(c.x - cam[0], c.y - cam[1], c.fly - cam[2]); if (d > (shadow ? 60 : 4000) || !boxIn(P, c.x, c.y, c.fly, 9, 9, 6)) continue; if (c.ufo) queueUfo(c, c.x, c.y, c.fly, c.rot, d, false, shadow, false); else if (c.model) queueCar(c, d < 40 ? 0 : d < 120 ? 1 : 2); else { put(TP, c.rot, c.x, c.y, c.fly, 1, LIVERY[c.net.col % 6], c.burn || 0); queue('orb' + (d < 40 ? 0 : d < 170 ? 1 : 2), TP, 0, 1, KSP); } } }
function netSuits(cam) { // on the moon everybody wears a helmet; it follows the head bone of this very frame
  if (!Moto.ok || !R.space || Ufo.hall) return; const t = Cars.tmp; for (const m of Net.men) { const d = Math.hypot(m.x - cam[0], m.y - cam[1]); if (d > 120) continue; const o = ((m.clip + m.kind * 5) * 32 + Math.floor(m.ph * 32) % 32) * Men.row + 36, B = Men.bone, H = [0, 1, 2, 4, 5, 6, 8, 9, 10].map(i => B[o + i]), e = m.kind ? [0, .046, 1.609] : [0, .052, 1.715], c = at3(H, e, [B[o + 3], B[o + 7], B[o + 11]]), r = m.rot || carRot(m.h, 0, 0), q = at3(r, c, [m.x, m.y, m.z]); put(t, mul3(r, H), q[0], q[1], q[2], 1.04, [.62, .62, .64], 0); queue('helm' + (d < 9 ? 0 : 1), t, 0, 1, KWHEEL); }
}
function netGlows(cam, add) { for (const c of Net.cars) if (c.boost > .02 && c.model !== 'm4') flame(c, c.boost, add); for (const c of Net.fly.concat(Net.ships)) if (c.ufo && Math.hypot(c.x - cam[0], c.y - cam[1]) < 1200) add(c.x - c.rot[2] * .3, c.y - c.rot[5] * .3, c.fly + c.rot[8] * 1.1, 3.4, R.space || R.preset === 2 ? [.03, .30, .19] : [.05, .5, .31]); }

// ---------------------------------------------------------------- names above their heads, the list, the sign in the corner
function netTag(p) {
  if (!p.tag) { p.tag = document.createElement('div'); p.tag.className = 'tag'; p.tag.hidden = true; p.tag.append(document.createElement('em'), document.createElement('b'), document.createElement('i')); $('tags').append(p.tag); }
  const [say, b] = p.tag.children; b.textContent = p.name || ''; p.tag.style.setProperty('--c', NCOL[p.col || 0]); say.textContent = p.say || ''; say.hidden = !p.say;
}
function netTags() {
  if (!Net.P.size) return; const v = S.view, now = performance.now(), on = Net.on && v && !S.paused && S.mode !== 'title', ty = on ? Math.tan(v.fovy / 2) : 1, tx = ty * R.w / R.h; for (const p of Net.P.values()) {
    if (p.say && now > p.sayT) { p.say = ''; netTag(p); } const e = p.tag; if (!e) continue; let ok = on && p.see && p.x !== undefined; if (ok) { const d = [p.x - v.p[0], p.y - v.p[1], p.z + p.up - v.p[2]], z = dot3(d, v.f), far = Math.hypot(...d); ok = z > .4 && far < (R.space ? 6000 : 2500); if (ok) { const x = dot3(d, v.r) / (z * tx), y = dot3(d, v.u) / (z * ty); ok = Math.abs(x) < 1.05 && Math.abs(y) < 1.1; if (ok) { e.style.transform = 'translate(' + ((x * .5 + .5) * Stage.w).toFixed(1) + 'px,' + ((.5 - y * .5) * Stage.h).toFixed(1) + 'px) scale(' + clamp(1.12 - far / 700, .74, 1).toFixed(2) + ')'; const t = far > 45 ? far > 950 ? (far / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(far / 5) * 5 + ' m' : ''; if (e._t !== t) { e._t = t; e.lastChild.textContent = t; } } } } if (e.hidden === ok) e.hidden = !ok;
  }
}
function netBadge() { const n = Net.P.size + 1; $('hubB').classList.toggle('net', Net.on); $('hubB').dataset.n = Net.on ? String(n) : ''; document.body.classList.toggle('online', Net.on); }
const VEH = p => p.m === 1 ? (SPEC[NCAR[p.k0]] || {}).name || 'Auto' : ['', '', (HULLS[HK[p.k0]] || HULLS.mb).what, 'Gleiter', 'UFO', (PLANES[NPLANE[p.k0]] || {}).name || 'Flugzeug', p.k0 === 1 ? 'UFO' : (SPEC[NCAR[p.k0 - 10]] || { name: 'Raumgleiter' }).name, 'Mondauto', '', 'Rakete', 'fährt mit'][p.m];
function netDoing(p) { if (p.pl < 0) return 'kommt gerade an'; const at = ['', 'im Weltall', 'auf dem Mond', 'in der Raumstation', 'in der UFO-Station', 'in der Ringstation'][p.pl] || areaAt(p.x, p.y), v = VEH(p); return (p.f & 64 ? 'macht Pause' : v ? v : 'zu Fuß') + (at ? ', ' + at : ''); }
function netShow() { // the page in the menu
  if (!$('netPane') || !Net.me) return; const on = Net.on, web = netWeb || netTest; show('netOff', !on); show('netOn', on); show('netWebA', web); show('netRoomA', !web);
  $('netS').textContent = on ? Net.kind === 'room' ? 'Du bist online. Jeder, der das Spiel gerade auf claude.ai offen hat, kann dazukommen.' : Net.host ? 'Deine Stadt ist offen. Schick den Code oder den Link nur an Freunde. Solange du spielst, können sie dazukommen.' : 'Du bist in der Stadt eines Freundes.' : Net.note || (web ? 'Spiel mit Freunden in derselben Stadt. Einer öffnet sie, die anderen kommen mit dem Code dazu.' : Net.roomS === 3 ? 'Hier kannst du gerade nicht online gehen. Auf der Webseite des Spiels geht es mit einem Code.' : 'Spiel mit anderen in derselben Stadt. Dabei sein kann, wer dieses Spiel auf claude.ai öffnen darf.'); $('netS').classList.toggle('hot', Net.bad && !on); show('netChk', Net.bad && !on && !Net.busy && netWeb);
  for (const id of ['netOpen', 'netJoin', 'netRoom']) $(id).disabled = Net.busy || id === 'netRoom' && Net.roomS === 3; if (!on) { if (document.activeElement !== $('netN')) $('netN').value = Net.me.n; [...$('netC').children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === Net.me.c))); [...$('netK').children].forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === Net.me.k))); return; }
  show('netCodeBox', Net.kind === 'web'); $('netCode').textContent = Net.code; netList();
}
function netList() {
  const box = $('netList'), L = [...Net.P.values()].sort((a, b) => a.n - b.n); box.replaceChildren(...[{ me: true }, ...L].map(p => {
    const d = document.createElement('div'), dot = document.createElement('i'), t = document.createElement('span'), b = document.createElement('b'), s = document.createElement('small'); t.className = 'txt'; dot.style.background = NCOL[p.me ? Net.me.c : p.col]; b.textContent = p.me ? Net.me.n + ' (du)' : p.name; s.textContent = p.me ? '' : netDoing(p); t.append(b, s); d.append(dot, t);
    if (!p.me) { const go = document.createElement('button'); go.className = 'alt'; go.textContent = 'Hin'; go.setAttribute('aria-label', 'Zu ' + p.name + ' reisen'); go.onclick = e => { e.stopPropagation(); netVisit(p); }; d.append(go); } return d;
  })); $('netNone').hidden = L.length > 0;
}
function netVisit(p) { // straight to a friend
  if (!Net.P.has(p.id) || p.pl < 0) return; if (p.pl > 0) { travel(ORTE.find(o => o.id === [, 'station', 'mond', 'station', 'ufo', 'rad'][p.pl])); return; } let x = p.x, y = p.y; if (!isLand(x, y)) { if (!Insel.on && cityOut(x, y) && inBox(x, y) && (p.z || 0) > -1.5) { if (Stadt.offen) { travel({ id: '', name: p.name, note: 'Du bist bei deinem Freund', x: x + 2, y: y + 2, yaw: 0, insel: true }); return; } toastLater(p.name + ' ist auf der großen Insel. Die ist auf diesem Gerät noch aus.', 6); } let b = null, bd = 1e9; for (const o of ORTE) if (!o.space && ortReady(o)) { const d = Math.hypot(o.x - x, o.y - y); if (d < bd) { bd = d; b = o; } } if (b) { x = b.x; y = b.y; } } const a = Math.random() * 6.283; travel({ id: '', name: p.name, note: 'Du bist bei deinem Freund', x: x + Math.cos(a) * 3, y: y + Math.sin(a) * 3, yaw: Math.atan2(Math.cos(a), -Math.sin(a)) });
}
function netSay(i) { if (!Net.on || !NSAY[i]) return; if (performance.now() - (Net.saidT || 0) < 1200) return; Net.saidT = performance.now(); netEvent(1, i); toast('Du: ' + NSAY[i], 2.4); sndPing(880, 0, .08); show('sayP', false); }
const netLink = () => location.origin + location.pathname + '#' + Net.code;
async function netInvite() { // the phone's own way to share, otherwise the clipboard
  const t = 'Komm in meine Stadt in 12034! Der Code ist ' + Net.code + '.', url = netLink(), say = s => { const b = $('netInv'); b.textContent = s; setTimeout(() => { b.textContent = 'Einladung schicken'; }, 2600); }; if (TOUCH && navigator.share) { try { await navigator.share({ title: '12034', text: t, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(t + ' ' + url); say('Link kopiert'); } catch (e) { say('Code: ' + Net.code); }
}
function bindNet() {
  const m = Save.get('ich', null); Net.me = m && typeof m.n === 'string' ? { n: netClean(m.n, 16) || netNick(), c: Math.abs(m.c | 0) % NCOL.length, k: Math.abs(m.k | 0) % 3, s: +m.s || .37 } : { n: netNick(), c: Math.floor(Math.random() * NCOL.length), k: Math.floor(Math.random() * 3), s: r3(Math.random() * .99) }; Save.set('ich', Net.me);
  const tap = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); sndUi(); f(e); }); $('netC').append(...NCOL.map((c, i) => { const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', 'Farbe ' + (i + 1)); b.onclick = e => { e.stopPropagation(); sndUi(); Net.me.c = i; netSave(); netShow(); }; return b; })); $('netK').querySelectorAll('button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); sndUi(); Net.me.k = +b.dataset.v; netSave(); netShow(); }));
  const n = $('netN'), set = () => { Net.me.n = netClean(n.value, 16) || netNick(); n.value = Net.me.n; netSave(); }; n.addEventListener('change', set); n.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') n.blur(); }); n.addEventListener('pointerdown', e => e.stopPropagation()); tap('netDice', () => { Net.me.n = netNick(); n.value = Net.me.n; netSave(); });
  tap('netOpen', () => netGo('open')); tap('netJoin', () => codeShow(true, 'net')); tap('netRoom', async () => { if (Net.roomS === 1) { Net.note = 'Verbindung wird aufgebaut …'; netShow(); for (let k = 0; k < 60 && Net.roomS === 1; k++) await new Promise(r => setTimeout(r, 250)); } if (!Net.room) { Net.bad = true; Net.note = 'Der Online-Raum antwortet gerade nicht. Versuch es noch einmal.'; netShow(); return; } netGo('room'); }); tap('netEnd', () => netStop()); tap('netInv', netInvite); tap('sayB', () => { show('sayP', $('sayP').hidden); show('toast', false); });
  for (const id of ['sayP', 'netSays']) { $(id).append(...NSAY.map((t, i) => { const b = document.createElement('button'); b.textContent = t; b.onclick = e => { e.stopPropagation(); netSay(i); if (id === 'netSays') hubClose(); }; return b; })); } $('stage').addEventListener('pointerdown', e => { if (!$('sayP').hidden && !(e.target.closest && e.target.closest('#sayP,#sayB'))) show('sayP', false); }, true); bindRace();
  const h = location.hash.slice(1).toUpperCase(); if (netWeb && /^[A-Z]{5}$/.test(h)) { Net.want = h; text('note', 'Du bist in eine Stadt eingeladen. Drück auf „Spielen“, dann bist du dabei.'); show('note', true); } netShow(); setInterval(() => { if (Net.on && Hub.on && Hub.tab === 'net') netList(); }, 1000);
}
