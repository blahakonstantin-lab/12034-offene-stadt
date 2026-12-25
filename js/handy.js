// Phones and tablets: an even pace that does not heat the device, the sharpness it managed last time, vibration, the whole screen, a display that stays on.
'use strict';
const Takt = { p: 16, alt: 0, k: 1, L: [], lock: null, t0: 1e12 };
Opt.takt = Save.get('takt', 60); Opt.vib = Save.get('vib', true); Opt.voll = Save.get('voll', /Android/.test(navigator.userAgent));

// displays with 120 pictures per second: every second one is enough. The saving mode draws thirty
function taktSkip(now) {
  const d = now - Takt.alt; Takt.alt = now; if (!TOUCH) { Takt.k = 1; return false; } if (d > 3 && d < 60) Takt.p = Math.min(d, Takt.p * 1.004); if (S.paused && !Show.on) taktBasis(d);
  const spar = Opt.takt === 30, n = spar ? Math.max(1, Math.round(33.3 / Takt.p)) : Math.max(1, Math.floor(17.2 / Takt.p)); if (spar) Takt.k = 2; else if (Takt.k === 2 && !Takt.slow) Takt.k = 1; return n > 1 && now - last < (n - .5) * Takt.p;
}
// while nothing is drawn one can see how many pictures the device allows at all: in its own saving mode an iPhone gives only thirty. That is not a reason to make them blurry
function taktBasis(d) { if (!(d > 3 && d < 90)) return; const L = Takt.L; L.push(d); if (L.length < 24) return; const m = L.slice().sort((a, b) => a - b)[12]; L.length = 0; Takt.slow = m > 28 && m < 40; Takt.k = Takt.slow ? 2 : 1; }
function taktProbe() { if (!TOUCH) return; let a = 0, n = 0; const f = t => { if (a) taktBasis(t - a); a = t; if (++n < 60 && S.mode === 'title' && Boot.state === 'idle') requestAnimationFrame(f); }; requestAnimationFrame(f); }

// what the device managed last time: the next start begins there instead of stuttering down to it again
function feinLaden() { const g = Save.get('fein', null); if (!g || g.l !== Boot.level || g.q !== Opt.quality) return; R.q.scale = clamp(g.s * 1.06, .5, R.q.scale); if (Date.now() - g.t > 4e8) return; if (g.m === 0) R.q.msaa = 0; if (g.p === 0) R.q.pom = 0; }
function feinMerken() { if (performance.now() - Takt.t0 > 15000) Save.set('fein', { l: Boot.level, q: Opt.quality, s: +R.q.scale.toFixed(3), m: R.q.msaa ? 1 : 0, p: R.q.pom ? 1 : 0, t: Date.now() }); }
// smoothing by several samples per point costs phones a lot of memory traffic; the cheap way looks at the finished picture instead
let msaaJob = false;
async function msaaAus() { if (msaaJob || !R.ms) return; msaaJob = true; try { const p = program('aa', VS_FULL, FS_AA, ['DEPTH 0.']); await readyLater(p); if (R.lost) return; R.prog.aa = p; R.q.msaa = 0; const w = R.w, h = R.h; R.w = 0; resize(w, h); feinMerken(); } catch (e) { Guard.hit(e, 'Glättung'); } msaaJob = false; }

const buzz = p => { if (TOUCH && Opt.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* fine without */ } };

// the whole screen, where the browser allows it (Android, iPad); an installed game has it anyway
const Voll = {
  can: () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled) && !window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches,
  is: () => !!(document.fullscreenElement || document.webkitFullscreenElement),
  async set(on) { try { const e = document.documentElement; if (on && !this.is()) { await (e.requestFullscreen ? e.requestFullscreen({ navigationUI: 'hide' }) : e.webkitRequestFullscreen()); if (Opt.quer && screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } else if (!on && this.is()) await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen()); } catch (e) { /* the browser decides */ } setTimeout(layout, 300); }
};
async function wach() { if (!TOUCH || document.hidden || !navigator.wakeLock || Takt.lock) return; try { Takt.lock = await navigator.wakeLock.request('screen'); Takt.lock.addEventListener('release', () => { Takt.lock = null; }); } catch (e) { Takt.lock = null; } }
function handyStart() { Takt.t0 = performance.now(); if (TOUCH && Opt.voll && Voll.can()) Voll.set(true); wach(); } // called by the tap on "Spielen"
function bindHandy() {
  const seg = (id, v, f) => choice(id, v, f); seg('takt', Opt.takt, v => { Opt.takt = +v; Save.set('takt', Opt.takt); }); seg('vib', Opt.vib, v => { Opt.vib = v === 'true'; Save.set('vib', Opt.vib); buzz(40); }); seg('voll', Opt.voll, v => { Opt.voll = v === 'true'; Save.set('voll', Opt.voll); Voll.set(Opt.voll); });
  show('vibO', !!navigator.vibrate); show('vollO', Voll.can()); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('visibilitychange', () => { if (!document.hidden && S.mode !== 'title') wach(); }); document.addEventListener('fullscreenchange', () => setTimeout(layout, 120)); taktProbe();
}
