// Start: picks a quality that suits the device, loads step by step and remembers where a start got stuck.
'use strict';
// small = the texture set for phones (about a quarter of the memory); far, nah = how far things are drawn and how near they get their finest form; px = points that are really drawn along the longer side at scale 1, maxPx = points of the picture they are stretched to
const LEVELS = [
  { id: 'mini', fx: 0, dep: true, fxl: 0, small: true, msaa: 0, shadow: 1024, cube: 64, cab: 512, pom: 0, hq: false, far: .60, nah: .42, tex: 256, stex: 256, px: 960, maxPx: 1280, scale: .80, maxScale: 1, cars: 26, men: 34 },
  { id: 'low', fx: 1, fxl: 1, small: true, msaa: 0, shadow: 1024, cube: 128, cab: 512, pom: 1, hq: false, far: .80, nah: .62, tex: 256, stex: 384, px: 1280, maxPx: 1600, scale: .80, maxScale: 1, cars: 38, men: 50 },
  { id: 'mid', fx: 2, fxl: 2, small: false, msaa: 4, shadow: 1536, cube: 256, cab: 1024, pom: 2, hq: false, far: 1, nah: 1, tex: 512, stex: 512, px: 1560, maxPx: 1560, scale: .75, maxScale: 1, cars: 46, men: 60 },
  { id: 'high', fx: 2, fxl: 3, small: false, msaa: 4, shadow: 2048, cube: 256, cab: 1024, pom: 2, hq: true, far: 1.15, nah: 1.15, tex: 512, stex: 512, px: 1920, maxPx: 1920, scale: .85, maxScale: 1, cars: 46, men: 78 }
];
const SIZE = [5.2e6, 5.2e6, 8.0e6, 8.0e6]; // bytes to load per level, for the progress display

const Boot = {
  level: 1, stage: '', state: 'idle', want: false, note: '',
  mark(s) { this.stage = s; Save.set('boot', { l: this.level, s, t: Date.now() }); protoSave(true); },
  // a start that never got through, or a page the system closed while playing: go down one level from there
  pick() {
    let l = { mini: 0, low: 1, mid: 2, high: 3 }[Opt.quality], cap = Save.get('cap', 3); const mem = navigator.deviceMemory || 0, b = Save.get('boot', null), v = Save.get('live', null);
    if (l === undefined) l = TOUCH ? (mem && mem <= 3 || !Save.get('fest', 0) ? 0 : 1) : mem && mem <= 4 ? 2 : 3; // a phone begins with the saving picture and gets the better one once it has played four minutes in a row
    const stuck = b && b.s !== 'ok' && b.s !== 'left';
    // a page that vanished without a goodbye was either closed by the player or ended by the system: only believe the second when it keeps happening
    const gone = v && Date.now() - v.t < 432e5, n = gone ? Save.get('kills', 0) + 1 : 0, killed = gone && n >= (v.s < 90 ? 2 : 4); Save.set('kills', killed ? 0 : n); if (gone) Save.set('live', null);
    if (stuck || killed) { cap = Math.max(0, Math.min(l, (stuck ? b : v).l) - 1); Save.set('cap', cap); Save.set('live', null); this.note = 'Beim letzten Mal ' + (stuck ? 'ist der Start hängen geblieben' : 'wurde das Spiel vom Gerät beendet') + '. Es läuft jetzt mit sparsamer Grafik.'; }
    Stadt.offen = inselDarf(); this.level = Math.min(l, cap); Object.assign(R.q, LEVELS[this.level]); if (!TOUCH && this.level === 3) R.q.cube = 512; feinLaden(); FX.init();
  },
  start() {
    this.pick(); if (!protoZeigen() && this.note) { text('note', this.note); show('note', true); }
    if (!TOUCH) this.load(); // on a phone nothing heavy happens before the first tap
  },
  play() { sndInit(); handyStart(); this.want = true; if (this.state === 'ready') begin(); else { $('go').classList.add('busy'); this.show(); if (this.state === 'idle') this.load(); } },
  show() { if (this.state === 'ready' || !this.want) return; const p = Math.min(.97, Load.got / SIZE[this.level]); $('bar').style.transform = 'scaleX(' + p.toFixed(3) + ')'; text('goT', this.stage + ', ' + Math.round(p * 100) + ' %'); },
  async load() {
    this.state = 'loading'; Load.onprogress = () => this.show();
    try {
      this.mark('Grafik'); if (!glInit($('c'))) return this.fail('Dieses Gerät bietet der App keine 3D-Grafik (WebGL 2) an. In einem aktuellen Browser läuft das Spiel.'); if (!G.half) return this.fail('Die Grafik dieses Geräts kann die Lichtberechnung nicht darstellen. In einem aktuellen Browser läuft das Spiel.');
      G.gl.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost(); }); await rest(30); await initPrograms();
      await loadScene(async s => { this.mark(s); this.show(); if (G.gl.isContextLost()) throw new Error('Grafik angehalten'); await rest(16); });
      const pre = +Opt.preset || 0; this.mark('Himmel'); this.show(); await usePreset(pre); R.wet = Opt.wet ? .9 : pre === 2 ? .55 : 0; await rest();
      this.mark('Verkehr'); standIns(); cockInit(); R.time = 10; Traffic.n = R.q.cars; trafficInit(-190, -100); airInit(); await rest(); peopleInit(-190, -100, R.q.men); loadStats(); hud();
      this.mark('Erstes Bild'); resize(96, 48); for (let i = 0; i < 8; i++) { drawFrame(.016); G.gl.flush(); await rest(20); } fit(); drawFrame(.016); await rest(20); if (G.gl.isContextLost()) return; if (CALM) S.time = 4;
      this.state = 'ready'; this.mark('ok'); last = performance.now(); requestAnimationFrame(frame); $('go').classList.remove('busy'); text('goT', 'Spielen'); document.body.classList.add('ready'); if (this.want) begin();
    } catch (e) { console.warn(e); if (!R.lost) this.fail('Der Start ist bei „' + this.stage + '“ stehen geblieben: ' + e.message); }
  },
  // the graphics chip gave up (usually too little memory): restart by itself one level lower
  lost() {
    if (R.lost) return; Proto.g = 1; protoSave(true); R.lost = true; const cap = Math.max(0, this.level - 1), again = Save.get('again', 0); Save.set('cap', cap); Save.set('live', null); Save.set('boot', { l: this.level, s: 'left', t: Date.now() });
    if (this.level > 0 && again < 3) { Save.set('again', again + 1); this.fail('Die Grafik wurde vom Gerät angehalten. Das Spiel startet gleich sparsamer neu.'); setTimeout(() => this.reload(), 1600); } else this.fail('Das Gerät hat zu wenig freien Speicher für die Stadt. Schließe andere Apps und versuche es noch einmal.');
  },
  reload() { Save.set('live', null); location.reload(); },
  lean() { Save.set('cap', 0); Save.set('quality', 'auto'); Save.set('fein', null); this.reload(); },
  fail(t) { this.state = 'failed'; Save.set('boot', { l: this.level, s: 'left', t: Date.now() }); $('err').hidden = false; $('errT').textContent = t; $('errD').textContent = [LEVELS[this.level].id, this.stage, G.name || 'kein WebGL 2', Math.round(Load.got / 1e6) + ' MB', innerWidth + '×' + innerHeight + '@' + (devicePixelRatio || 1), Guard.last].filter(Boolean).join(', '); },
  // called now and then while playing, so that the next start knows if the page was killed
  alive(now) { protoSave(); if (now - (this.at || 0) < 4000) return; this.at = now; if (TOUCH && S.time > 240 && !this.gut) { this.gut = true; const f = Save.get('fest', 0); if (f < 2 && (f < 1 || this.level > 0)) { Save.set('fest', f + 1); if (f && !Stadt.offen && Opt.insel === 'auto') toastLater('Dein Handy schafft das gut. Beim nächsten Start ist die große Insel dabei.', 7); } } Save.set('live', { l: this.level, t: Date.now(), s: Math.round(S.time) }); if (S.time > 60 && Save.get('again', 0)) Save.set('again', 0); },
  away() { Save.set('live', null); if (this.state === 'loading') Save.set('boot', { l: this.level, s: 'left', t: Date.now() }); }
};
addEventListener('pagehide', () => Boot.away()); document.addEventListener('visibilitychange', () => { if (document.hidden) Boot.away(); });
addEventListener('error', e => { if (Boot.state === 'loading' && !R.lost) Boot.fail('Der Start ist bei „' + Boot.stage + '“ stehen geblieben: ' + e.message); });

const hot = window.claude && window.claude.hot; // keeps the place when a new version arrives
if (hot && hot.snapshot) hot.snapshot(() => ({ play: S.mode !== 'title', x: S.x, y: S.y, yaw: S.car ? S.car.h : S.yaw }));
if (hot && hot.ready) hot.ready(d => { S.hot = d; });
// everything that is not needed at the start, one piece after the other; small devices get a breath in between to tidy up their memory
const later = () => teileStart(); // in teile.js
function begin() {
  if (S.mode !== 'title') return; sndVol(Opt.vol); fade(() => {
    S.mode = 'walk'; if (S.hot && S.hot.play && isFinite(S.hot.x) && isLand(S.hot.x, S.hot.y)) { S.x = S.hot.x; S.y = S.hot.y; S.yaw = S.hot.yaw || 0; } else if (Stage.h > Stage.w) S.yaw = -.93; S.time = Math.max(S.time, 1); document.body.classList.add('play'); if (Save.get('knows', 0)) document.body.classList.add('knows');
    trafficInit(S.x, S.y); peopleInit(S.x, S.y, R.q.men); R.cubeInit = false; R.expoInit = false; R.shKey = ''; hud(); newJob(); setTimeout(later, TOUCH ? 4000 : 1500); if (Net.want) { const w = Net.want; Net.want = ''; setTimeout(() => { hubOpen('net'); netGo('join', w).then(() => { if (Net.on) setTimeout(() => { if (Hub.on && Hub.tab === 'net') hubClose(); }, 900); }); }, 700); } if (S.gift) setTimeout(() => { if (S.mode !== 'title' && !Hub.on) toastLater('2 000 Münzen zum Start geschenkt. Schau in die Garage.', 6); }, 11000); toast(TOUCH ? 'Links gehen, rechts umsehen' : 'W A S D gehen, Pfeiltasten oder Maus umsehen, E einsteigen', 5);
  });
}
document.body.classList.toggle('touch', TOUCH); bindInput(); bindHub(); bindSettings(); bindHandy(); layout(); addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 250)); Boot.start();
