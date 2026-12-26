// Touch, mouse, keyboard and gamepad; size and direction of the stage.
'use strict';
let TOUCH = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window && !window.matchMedia('(any-pointer: fine)').matches;
function handsOn(touch) { if (TOUCH === touch) return; TOUCH = touch; document.body.classList.toggle('touch', touch); inputRest(); layout(); hud(); } // a laptop with a touch screen, or a tablet with a keyboard
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const Opt = { quality: Save.get('quality', 'auto'), insel: Save.get('insel', 'auto'), preset: Save.get('preset', 0), wet: Save.get('wet', false), vol: Save.get('vol', 1), look: Save.get('look', 1), quer: Save.get('quer', false), arrows: Save.get('arrows', true), size: Save.get('size', 1), steer: Save.get('steer', 6), fly: Save.get('fly', 'one'), dmg: Save.get('dmg', 'yes'), keys: Save.get('keys', true) };
const Ptr = new Map();
// the stage can be turned by 90 degrees for apps that stay upright when the phone is held sideways
const Stage = { w: 800, h: 400, rot: false };
function layout() {
  const st = $('stage'), W0 = window.innerWidth, H0 = window.innerHeight; Stage.rot = !!Opt.quer && H0 > W0; if (Stage.rot) { st.style.cssText = 'position:fixed;left:50%;top:50%;width:' + H0 + 'px;height:' + W0 + 'px;transform:translate(-50%,-50%) rotate(90deg)'; Stage.w = H0; Stage.h = W0; } else { st.style.cssText = ''; Stage.w = st.clientWidth || W0; Stage.h = st.clientHeight || H0; }
  const w = Stage.w, h = Stage.h, up = h > w, fs = up ? clamp(w / 24.4, 13.5, 20) : clamp(Math.min(h / 24.4, w / 46), 12.5, 19); document.documentElement.style.fontSize = (fs * Opt.size).toFixed(2) + 'px';
  const b = document.body.classList; b.toggle('upright', up); b.toggle('turned', Stage.rot); b.toggle('flat', !up && h <= 430); b.toggle('slim', !up && w < 620); b.toggle('byarrows', !!Opt.arrows); knobHome(); if (R.prog.pack && R.L) fit(); if (Hub.on) railFit(); if (Hub.on && Hub.tab === 'map') bigDraw();
}
function at(e) { const b = $('stage').getBoundingClientRect(); return Stage.rot ? [e.clientY - b.top, b.right - e.clientX] : [e.clientX - b.left, e.clientY - b.top]; }
const rem = () => parseFloat(document.documentElement.style.fontSize) || 16;
function knobHome() { const s = $('stick'); s.style.left = s.style.top = ''; s.className = 'idle'; knob(0, 0); }
function knob(x, y) { const k = 2.3 * rem(); $('knob').style.transform = 'translate(' + (x * k).toFixed(1) + 'px,' + (y * k).toFixed(1) + 'px)'; }
// let go of everything, for example when the hub opens
function inputRest() { In.mx = In.my = In.gas = In.brake = In.steer = In.arrow = In.up = In.dx = In.dy = 0; In.hand = In.boost = In.run = In.looking = false; In.keys = {}; Ptr.clear(); knobHome(); sndHorn(false); document.querySelectorAll('#hud .on').forEach(e => e.classList.remove('on')); }

function grabKeys() { try { window.focus(); const a = document.activeElement; if (a && a !== document.body && a.tagName !== 'INPUT') a.blur(); } catch (e) { /* fine without */ } }
const Mouse = { lock: true, over: false, x: .5, y: .5 }; // lock: false once the browser has refused to hold the mouse
const riding = () => S.mode === 'drive' || S.mode === 'fly' || S.mode === 'space';
function bindInput() {
  const st = $('stage'), quiet = f => { try { f(); } catch (x) { /* fine without */ } }; st.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('pointerdown', e => { grabKeys(); if (e.pointerType === 'touch') handsOn(true); }, true); document.addEventListener('pointerlockerror', () => { Mouse.lock = false; }); document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button') && document.activeElement && document.activeElement !== document.body && document.activeElement.tagName !== 'INPUT') document.activeElement.blur(); });
  st.addEventListener('pointerdown', e => {
    if (S.mode === 'title' || S.paused || Extra.on || e.target.closest('button,#radar,#arrows,#hub,#err')) return; e.preventDefault(); quiet(() => st.setPointerCapture(e.pointerId)); const [x, y] = at(e);
    if (e.pointerType === 'mouse') { if (!document.pointerLockElement && st.requestPointerLock) { const r = st.requestPointerLock(); if (r && r.catch) r.catch(() => { Mouse.lock = false; }); } Ptr.set(e.pointerId, { t: 'look', x, y }); In.looking = true; return; }
    const left = S.mode !== 'ride' && !FL.platz && !FL.aussen && !LT.c && x < Stage.w * .46 && y > Stage.h * .30 && !(Opt.arrows && riding()); Ptr.set(e.pointerId, { t: left ? 'stick' : 'look', x, y, x0: x, y0: y }); if (left) { const s = $('stick'), H = $('hud'); s.style.left = x - H.offsetLeft + 'px'; s.style.top = y - H.offsetTop + 'px'; s.className = ''; knob(0, 0); if (!Save.get('knows', 0)) { Save.set('knows', 1); } document.body.classList.add('knows'); } else In.looking = true;
  });
  st.addEventListener('pointermove', e => {
    if (document.pointerLockElement === st && e.pointerType === 'mouse') { In.dx += e.movementX * .62 * Opt.look; In.dy += e.movementY * .62 * Opt.look; return; }
    if (e.pointerType === 'mouse') { const [x, y] = at(e); Mouse.x = x / Stage.w; Mouse.y = y / Stage.h; Mouse.over = true; if (!Mouse.lock && !Ptr.size && !S.paused && S.mode !== 'title' && !e.target.closest('button')) { In.dx += clamp(e.movementX, -60, 60) * .62 * Opt.look; In.dy += clamp(e.movementY, -60, 60) * .62 * Opt.look; return; } }
    const p = Ptr.get(e.pointerId); if (!p) return; const [x, y] = at(e), k = 3.6 * rem();
    if (p.t === 'look') { const q = Opt.look * (TOUCH ? 1.15 : 1); In.dx += (x - p.x) * q; In.dy += (y - p.y) * q; p.x = x; p.y = y; return; }
    if (riding()) { const dx = clamp((x - p.x0) / (k * 1.25), -1, 1); In.steer = -Math.sign(dx) * Math.pow(Math.abs(dx), 1.35); knob(dx, 0); return; }
    let dx = (x - p.x0) / k, dy = (y - p.y0) / k; const m = Math.hypot(dx, dy); if (m > 1) { if (m > 1.5) { p.x0 += dx / m * (m - 1.5) * k; p.y0 += dy / m * (m - 1.5) * k; } dx /= m; dy /= m; } In.mx = Math.abs(dx) < .08 ? 0 : dx; In.my = Math.abs(dy) < .08 ? 0 : -dy; knob(dx, dy); $('stick').classList.toggle('run', m > .93);
  });
  st.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') Mouse.over = false; });
  const end = e => { const p = Ptr.get(e.pointerId); if (!p) return; Ptr.delete(e.pointerId); if (p.t === 'stick') { In.mx = In.my = In.steer = 0; knobHome(); } In.looking = [...Ptr.values()].some(q => q.t === 'look'); }; st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
  // the two steering arrows: hold or tap, a thumb may also slide from one to the other
  const A = $('arrows'), hand = new Map(), arrows = () => { const v = [...hand.values()], l = v.includes(1), r = v.includes(-1); In.arrow = (l ? 1 : 0) - (r ? 1 : 0); $('aL').classList.toggle('on', l); $('aR').classList.toggle('on', r); }, side = e => { const [x] = at(e); return x < $('hud').offsetLeft + A.offsetLeft + A.offsetWidth / 2 ? 1 : -1; };
  A.addEventListener('pointerdown', e => { if (S.paused) return; e.preventDefault(); e.stopPropagation(); quiet(() => A.setPointerCapture(e.pointerId)); hand.set(e.pointerId, side(e)); arrows(); }); A.addEventListener('pointermove', e => { if (hand.has(e.pointerId)) { hand.set(e.pointerId, side(e)); arrows(); } }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) A.addEventListener(t, e => { if (hand.delete(e.pointerId)) arrows(); });
  const hold = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', e => { if (S.paused) return; e.preventDefault(); e.stopPropagation(); quiet(() => b.setPointerCapture(e.pointerId)); b.classList.add('on'); on(e); }); const up = () => { if (!b.classList.contains('on')) return; b.classList.remove('on'); off(); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, up); };
  hold('gas', () => In.gas = 1, () => In.gas = 0); hold('brk', () => In.brake = 1, () => In.brake = 0); hold('hbr', () => In.hand = true, () => In.hand = false); hold('horn', honk, () => sndHorn(false)); hold('up', () => In.up = 1, () => { if (In.up > 0) In.up = 0; }); hold('down', () => In.up = -1, () => { if (In.up < 0) In.up = 0; }); hold('boost', () => In.boost = true, () => In.boost = false);
  $('jump').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); In.jump = true; });
  const tap = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); f(e); }); tap('ask', use); tap('out', leave); tap('cam', camSwap); tap('radio', radioNext); tap('lift', () => takeOff()); tap('trick', trick); radioShow(); tap('go', () => Boot.play()); tap('retry', () => Boot.reload()); tap('lean', () => Boot.lean()); tap('turn', () => { Opt.quer = !Opt.quer; Save.set('quer', Opt.quer); quer(Opt.quer); layout(); });
  addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
    const k = e.code; if (Extra.on) { if (extraKey(k, e, true)) e.preventDefault(); return; } if (TOUCH && !e.repeat && /^(Key[WASD]|Arrow|Space|Shift)/.test(k) && S.mode !== 'title') handsOn(false); if (!$('code').hidden) { if (/^[a-zäöü0-9]$/i.test(e.key)) codeKey(e.key.toUpperCase()); else if (k === 'Backspace') codeKey('del'); else if (k === 'Enter') codeTry(); else if (k === 'Escape') codeShow(false); else return; e.preventDefault(); return; }
    if (S.mode === 'title') { if (k === 'Enter' && !e.repeat && e.target.tagName !== 'BUTTON') Boot.play(); return; } if (/^(Arrow|Space|Tab)/.test(k) && !Hub.on) e.preventDefault(); if (e.repeat) return;
    if (Foto.on) { if (k === 'Escape' || k === 'KeyK' || k === 'KeyP') !$('fotoP').hidden ? show('fotoP', false) : fotoClose(); else if (k === 'Enter' && e.target.tagName !== 'BUTTON') fotoShot(); else In.keys[k] = true; return; } if (k === 'KeyK' && !Hub.on) { fotoOpen(); return; }
    if (k === 'KeyM') Hub.on ? hubClose() : hubOpen('map'); else if (k === 'KeyP' || k === 'Escape') Hub.on ? hubClose() : hubOpen(); if (Hub.on) { if (Hub.tab === 'cars' && /^Arrow(Left|Right)$/.test(k)) Show.set(Show.i + (k === 'ArrowLeft' ? -1 : 1)); return; }
    In.keys[k] = true; if (k === 'KeyF' && (S.car || S.ride)) leave(); else if (k === 'KeyE' || k === 'KeyF' || k === 'Enter') { if (action()) use(); else if (S.car) leave(); } if (k === 'KeyV' || k === 'KeyC' && S.mode === 'drive') camSwap(); if (k === 'KeyH') honk(); if (k === 'KeyB' && !e.repeat) { if (FL.drin || LT.c) flugVor(); else if (Miete.c) mietFenster(); } if (k === 'KeyR' && S.mode === 'drive') radioNext(); if (k === 'KeyT') { Opt.keys = !Opt.keys; Save.set('keys', Opt.keys); keySet(Opt.keys); hud(); } if (Net.on && /^Digit[1-8]$/.test(k)) netSay(+k[5] - 1); if (k === 'KeyG') S.car && S.car.hover ? hoverG() : S.mode === 'fly' && S.car && S.car.plane ? trick() : takeOff();
  });
  addEventListener('keyup', e => { extraKey(e.code, e, false); In.keys[e.code] = false; if (e.code === 'KeyH') sndHorn(false); }); addEventListener('blur', () => { In.keys = {}; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.mode !== 'title' && !Hub.on && !Foto.on) { S.fading = false; hubOpen(); } if (Snd.ctx) Guard.quiet(document.hidden ? Snd.ctx.suspend() : Snd.ctx.resume()); });
}
// the horn; in patrol car, ambulance and fire engine the same button switches lights and siren
function honk() { const c = S.car; if (c && c.boat && flottHorn(c)) return; netEvent(2); if (c && (c.model && blue(c.model) || c.plane && c.plane.blue)) { c.siren = !c.siren; toast(c.siren ? 'Blaulicht und Sirene an' : 'Blaulicht und Sirene aus', 2); return; } sndHorn(true, c && (c.model ? SPEC[c.model].horn : c.boat && hullOf(c).horn)); }
function camSwap() { if (FL.drin) { flugAussen(); return; } if (!S.car) return; S.cam = 1 - S.cam; S.cy = undefined; R.cubeInit = false; hud(); }
function pollInput(dt) { // turning with the arrow keys and at the rim of the picture; game pad if one is connected
  const key = In.keys, q = 620 * (dt || .016) * Opt.look; if (S.mode === 'walk' || S.mode === 'float' || S.mode === 'dive' || S.mode === 'space' && Sp.stage !== 'orbit') { In.dx += ((key.ArrowRight ? 1 : 0) - (key.ArrowLeft ? 1 : 0)) * q; if (!Mouse.lock && Mouse.over && !TOUCH && !Ptr.size) { const e = Mouse.x < .07 ? -1 + Mouse.x / .07 : Mouse.x > .93 ? 1 - (1 - Mouse.x) / .07 : 0; In.dx += e * q * 1.1; } }
  const g = navigator.getGamepads ? [...navigator.getGamepads()].find(p => p && p.connected) : null; if (!g) return; const dz = v => Math.abs(v) < .14 ? 0 : v, a = g.axes, b = g.buttons, on = i => !!(b[i] && b[i].pressed); In.pad = true; In.dx += dz(a[2] || 0) * 13; In.dy += dz(a[3] || 0) * 9;
  if (S.mode === 'walk' || S.mode === 'dive') { In.mx = dz(a[0]); In.my = -dz(a[1]); In.run = on(10); if (S.mode === 'dive') { In.up = (on(0) ? 1 : 0) - (on(1) ? 1 : 0); In.boost = on(5); } else In.jump = In.jump || on(0); } else { In.steer = -dz(a[0]); In.gas = b[7] ? b[7].value : 0; In.brake = b[6] ? b[6].value : 0; In.hand = on(0) && S.mode === 'drive'; In.boost = on(5); if (S.mode === 'fly' || S.mode === 'space') In.up = (on(0) ? 1 : 0) - (on(1) ? 1 : 0); }
  const e = on(3), m = on(9); if (e && !In.padE) { if (action()) use(); else if (S.car) leave(); } if (m && !In.padM) hubOpen(); In.padE = e; In.padM = m;
}

// ---------------------------------------------------------------- settings
let quer = () => {}, keySet = () => {};
async function lightTo(i, first) { if (R.space) return; if (!first) { $('fade').classList.add('on'); await new Promise(r => setTimeout(r, 200)); } try { await usePreset(i); if (!R.space) R.wet = Opt.wet ? .9 : i === 2 ? .55 : 0; } catch (e) { Guard.hit(e, 'Licht'); toast('Das Licht konnte nicht geladen werden. Prüfe die Verbindung.', 5); } if (!first) setTimeout(() => $('fade').classList.remove('on'), 120); }
function bindSettings() {
  const both = (a, b, v, f) => { const s = [choice(a, v, x => { s[1](x); f(x); }), choice(b, v, x => { s[0](x); f(x); })]; };
  both('tod', 'tod2', Opt.preset, v => { Opt.preset = +v; Save.set('preset', +v); if (Boot.state === 'ready') lightTo(+v); });
  choice('wet', Opt.wet, v => { Opt.wet = v === 'true'; Save.set('wet', Opt.wet); R.wet = Opt.wet ? .9 : R.preset === 2 ? .55 : 0; R.cubeInit = false; });
  { const r = $('steer'), n = () => { text('steerV', String(Opt.steer)); r.style.setProperty('--v', (Opt.steer - 1) / 9 * 100 + '%'); }; r.value = Opt.steer; n(); r.addEventListener('input', () => { Opt.steer = +r.value; Save.set('steer', Opt.steer); n(); }); r.addEventListener('change', sndUi); } choice('fly', Opt.fly, v => { Opt.fly = v; Save.set('fly', v); }); choice('hurt', Opt.dmg, v => { Opt.dmg = v; Save.set('dmg', v); if (v === 'no') { for (const c of [...Wreck.cars]) mend(c); hud(); } });
  keySet = choice('keyO', Opt.keys, v => { Opt.keys = v === 'true'; Save.set('keys', Opt.keys); hud(); }); choice('ctl', Opt.arrows, v => { Opt.arrows = v === 'true'; Save.set('arrows', Opt.arrows); layout(); }); choice('look', Opt.look, v => { Opt.look = +v; Save.set('look', +v); }); choice('snd', Opt.vol, v => { Opt.vol = +v; Save.set('vol', +v); }); choice('size', Opt.size, v => { Opt.size = +v; Save.set('size', +v); layout(); });
  quer = choice('quer', Opt.quer, v => { Opt.quer = v === 'true'; Save.set('quer', Opt.quer); layout(); }); const q0 = Opt.quality, neu = () => { S.dirty = Opt.quality !== q0 || inselDarf() !== Stadt.offen; show('qualN', S.dirty); }; choice('qual', Opt.quality, v => { Opt.quality = v; Save.set('quality', v); neu(); }); choice('insO', Opt.insel, v => { Opt.insel = v; Save.set('insel', v); neu(); });
}
