// Car radio: two stations, played live from small patterns. All tunes are made up for this game.
'use strict';
const Radio = { i: Save.get('radio', 0), step: 0, t: 0, bus: null, send: null, on: false, told: -1 };
const FM = [
  { name: 'Palmenwelle', bpm: 98, vol: 1.35, play: palmenwelle },
  { name: 'Strandbar', bpm: 84, vol: 1.45, swing: .14, play: strandbar },
  { name: 'Aus' }
];
const rHz = m => 440 * Math.pow(2, (m - 69) / 12);

function radioBus() { // everything runs through a soft low-pass and an echo
  const c = Snd.ctx, g = c.createGain(), lp = c.createBiquadFilter(), d = c.createDelay(1.5), fb = c.createGain(), dl = c.createBiquadFilter(); g.gain.value = 0; lp.type = dl.type = 'lowpass'; lp.frequency.value = 8200; dl.frequency.value = 2300; d.delayTime.value = .46; fb.gain.value = .30; g.connect(lp); lp.connect(Snd.out); d.connect(dl); dl.connect(fb); fb.connect(d); dl.connect(g); Object.assign(Radio, { bus: g, send: d, lp, ctx: c });
}
// one tone: pitch, start, length, loudness, wave, brightness, {a attack, end brightness, echo, detune, wob vibrato, dec fades like a string}
function rNote(f, t, len, vol, type, cut, o = {}) {
  const c = Snd.ctx, s = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(), a = o.a || .008; s.type = type; s.frequency.value = f; if (o.det) s.detune.value = o.det; l.type = 'lowpass'; l.Q.value = o.q || .6; l.frequency.setValueAtTime(cut, t); if (o.end) l.frequency.exponentialRampToValueAtTime(o.end, t + len * .8);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); if (o.dec) g.gain.exponentialRampToValueAtTime(vol * .012, t + len); else { g.gain.setValueAtTime(vol, t + Math.max(a, len * .62)); g.gain.linearRampToValueAtTime(0, t + len); }
  s.connect(l); l.connect(g); g.connect(Radio.bus); if (o.echo) { const e = c.createGain(); e.gain.value = o.echo; g.connect(e); e.connect(Radio.send); } if (o.wob) { const w = c.createOscillator(), k = c.createGain(); w.frequency.value = 5.3; k.gain.value = o.wob; w.connect(k); k.connect(s.detune); w.start(t); w.stop(t + len); } s.start(t); s.stop(t + len + .03);
}
function rHiss(t, len, vol, from, q) { const c = Snd.ctx, s = c.createBufferSource(), h = c.createBiquadFilter(), g = c.createGain(); s.buffer = Snd.noise; h.type = q ? 'bandpass' : 'highpass'; h.frequency.value = from; if (q) h.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(vol * .01, t + len); s.connect(h); h.connect(g); g.connect(Radio.bus); s.start(t, Math.random() * 2, len + .02); }
function rKick(t, vol, top) { const c = Snd.ctx, s = c.createOscillator(), g = c.createGain(); s.frequency.setValueAtTime(top || 150, t); s.frequency.exponentialRampToValueAtTime(47, t + .10); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(vol * .01, t + .26); s.connect(g); g.connect(Radio.bus); s.start(t); s.stop(t + .28); }

// ---------------------------------------------------------------- station 1: warm synthesizers for the road along the sea
const PW = {
  a: [[33, [57, 60, 64, 67]], [29, [57, 60, 64, 65]], [36, [55, 60, 62, 64]], [31, [55, 59, 62, 67]]], b: [[29, [57, 60, 64, 65]], [31, [55, 59, 62, 67]], [28, [55, 59, 62, 64]], [33, [57, 60, 64, 69]]],
  lead: [[[0, 69, 4], [4, 72, 4], [8, 76, 8]], [[0, 74, 12], [12, 71, 4]], [[0, 79, 8], [8, 76, 4], [12, 74, 4]], [[0, 76, 14]], [[0, 81, 8], [8, 79, 4], [12, 76, 4]], [[0, 74, 8], [8, 79, 8]], [[0, 76, 4], [4, 74, 4], [8, 71, 8]], [[0, 69, 15]]]
};
function palmenwelle(n, t, d) {
  const bar = Math.floor(n / 16) % 24, s = n % 16, two = bar >= 8 && bar < 16, last = bar >= 16, C = (two ? PW.b : PW.a)[bar % 4], [root, ch] = C;
  if (s === 0) for (const m of ch) for (const e of [-7, 7]) rNote(rHz(m), t, d * 16.4, .0150, 'sawtooth', 1100, { a: .30, end: 2100, det: e });
  if (s % 2 === 0) rNote(rHz(root + (s === 6 || s === 14 ? 24 : 12)), t, d * 1.75, s % 8 === 0 ? .078 : .060, 'sawtooth', 1500, { end: 260, q: 2 });
  if (bar >= 2 || last) { if (s === 0 || s === 8 || s === 10 && bar % 2) rKick(t, .30); if (s === 4 || s === 12) { rHiss(t, .21, .24, 1700); rNote(188, t, .10, .07, 'triangle', 900, { dec: 1 }); } if (s % 2 === 0) rHiss(t, .04, s % 4 === 2 ? .100 : .052, 6200); }
  if (bar >= 4) rNote(rHz(ch[[0, 2, 1, 3, 2, 1, 3, 2][s % 8]] + 12), t, d * .9, two ? .016 : .021, 'square', 2900, { end: 1300, echo: .5 });
  if (two || last && bar >= 20) for (const [q, m, l] of PW.lead[bar % 8]) if (q === s) rNote(rHz(m), t, d * l * .96, .034, 'sawtooth', 3200, { a: .03, end: 2000, echo: .45, wob: 8 });
}
// ---------------------------------------------------------------- station 2: an easy evening at the beach bar
const SB = {
  ch: [[38, [53, 57, 60, 64]], [43, [53, 57, 59, 64]], [36, [52, 55, 59, 62]], [33, [55, 59, 60, 64]], [41, [57, 60, 64, 67]], [40, [55, 59, 62, 66 - 2]], [38, [53, 57, 60, 64]], [43, [53, 57, 59, 62]]],
  mel: [[[8, 76, 3], [11, 74, 3], [14, 72, 4]], [[4, 69, 9]], [[0, 71, 3], [3, 74, 6], [10, 79, 5]], [[0, 76, 11]], [[8, 81, 3], [11, 79, 3], [14, 76, 4]], [[4, 74, 9]], [[0, 72, 3], [3, 69, 6], [10, 72, 5]], [[0, 71, 7], [8, 67, 7]]]
};
function strandbar(n, t, d) {
  const bar = Math.floor(n / 16) % 32, s = n % 16, [root, ch] = SB.ch[bar % 8], hit = bar % 2 ? { 0: 5, 6: 3, 10: 5 } : { 0: 6, 7: 2, 10: 6 };
  if (hit[s]) ch.forEach((m, i) => { rNote(rHz(m), t + i * .008, .5 + hit[s] * d * .8, s ? .026 : .034, 'sine', 3000, { dec: 1 }); rNote(rHz(m + 12), t + i * .008, .42, .0150, 'triangle', 4200, { dec: 1 }); if (i > 1) rNote(rHz(m + 24), t + i * .008, .10, .0085, 'sine', 7000, { dec: 1 }); });
  const b = { 0: [0, 5], 7: [7, 2], 10: [12, 3], 14: [SB.ch[(bar + 1) % 8][0] - 1 - root, 1.7] }[s]; if (b) { rNote(rHz(root + b[0]), t, d * b[1], s === 14 ? .06 : .092, 'triangle', 760, { a: .012 }); }
  if (bar >= 2) { if (s === 0 || s === 10) rKick(t, .20, 110); if (s === 4 || s === 12) { rHiss(t, .05, .30, 2300, 1.4); rNote(810, t, .035, .045, 'triangle', 2600, { dec: 1 }); } rHiss(t, s % 4 === 2 ? .055 : .03, s % 4 === 2 ? .105 : s % 2 ? .040 : .066, 5200); }
  if (bar % 16 >= 8 || bar % 16 < 2) for (const [q, m, l] of SB.mel[bar % 8]) if (q === s) { rNote(rHz(m), t, .5 + d * l, .046, 'sine', 5000, { dec: 1, echo: .55, wob: 5 }); rNote(rHz(m + 12), t, .35, .012, 'sine', 6000, { dec: 1 }); }
}

// ---------------------------------------------------------------- playing
function radioTick() { // called ten times a second: writes the notes of the next moments into the sound system
  const c = Snd.ctx; if (!c) return; const room = S.car ? null : hausTune(), st = room ? TUNES[room.q.tune] : FM[Radio.i] || FM[0], on = !!room || !!(S.car && (S.mode === 'drive' || S.car.hover) && !S.car.rover && !R.space && st.play); if (!on && !Radio.on) return; if (Radio.ctx !== c) radioBus(); if (on && Radio.st !== st) { Radio.st = st; Radio.step = 0; Radio.t = 0; }
  if (on !== Radio.on) { Radio.on = on; Radio.t = 0; Radio.bus.gain.cancelScheduledValues(c.currentTime); if (on && !room && Radio.told !== Radio.i) { Radio.told = Radio.i; toastLater('Radio: ' + st.name, 2.2); } } ramp(Radio.bus.gain, on ? room ? st.vol * room.v : st.vol * (S.cam ? .62 : .85) : 0, on ? room ? .25 : .5 : .12); ramp(Radio.lp.frequency, room ? room.cut : 8200, .15); if (!on) return;
  const d = 60 / st.bpm / 4, now = c.currentTime; Radio.send.delayTime.value = d * 3; if (Radio.t < now) Radio.t = now + .06; for (let k = 0; k < 8 && Radio.t < now + .42; k++) { st.play(Radio.step, Radio.t + (st.swing && Radio.step % 2 ? d * st.swing : 0), d); Radio.step++; Radio.t += d; }
}
function radioSay(st) { for (let i = Later.length - 1; i >= 0; i--) if (Later[i][0].startsWith('Radio')) Later.splice(i, 1); toast(st.play ? 'Radio: ' + st.name : 'Radio aus', 2.2); }
function radioNext() { Radio.i = (Radio.i + 1) % FM.length; Save.set('radio', Radio.i); Radio.step = 0; Radio.t = 0; Radio.told = Radio.i; radioShow(); radioSay(FM[Radio.i]); if (Radio.bus) { ramp(Radio.bus.gain, 0, .05); Radio.on = false; } }
function radioShow() { $('radio').classList.toggle('mute', !(FM[Radio.i] || FM[0]).play); }
