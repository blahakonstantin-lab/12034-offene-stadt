// Hub gates: an arch in every district. Walk or drive through and the Hub-Center opens, you come out of the gate of the district you choose.
'use strict';
const Tor = { list: [], near: null, side: 0, armed: true, via: null, state: 0 };
[['prom', 67.04, -430.21, -1.571], ['strand', 39.53, -483.32, -1.571], ['fisch', 63.55, -335.74, 1.571], ['ring', 32.19, 27.24, 0], ['kanal', -220.19, -90.76, 0], ['nadel', -259.1, 18.78, 1.571], ['kupfer', 368.77, -301.34, -1.571], ['nord', -36.76, 433.81, -1.571], ['hafen', -26.51, -918.96, 3.142], ['rampe', 252.91, -657.06, 3.142]].forEach(q => Tor.list.push({ id: q[0], x: q[1], y: q[2], h: q[3], f: fwdOf(q[3]) }));
const TW = 1.75, TH = 2.6;
const VS_FILM = `uniform mat4 uVP;uniform vec4 uAt;out vec2 vQ;void main(){vQ=vec2((float(gl_VertexID&1)*2.-1.)*1.77,float(gl_VertexID>>1)*4.37);gl_Position=uVP*vec4(uAt.x+cos(uAt.w)*vQ.x,uAt.y+sin(uAt.w)*vQ.x,uAt.z+vQ.y,1.);}`;
const FS_FILM = `in vec2 vQ;uniform vec4 uT;out vec4 o;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=vQ;float edge=1.76-(p.y>2.6?length(p-vec2(0.,2.6)):abs(p.x));if(edge<0.)discard;
  vec2 c=p-vec2(0.,2.2);c.y*=.80;float d=length(c)+1e-3,t=uT.x,a=atan(c.y,c.x)+2.6/(d+.55)-t*.55;vec2 q=vec2(cos(a),sin(a))*d;
  float n=vn(q*2.1+t*.21)*.55+vn(q*4.7-t*.34)*.30+vn(q*9.5+t*.5)*.15,arm=pow(.5+.5*sin(a*2.+n*5.5),2.2),g=clamp(d*.52+(n-.5)*.5,0.,1.);
  vec3 A=vec3(1.,.80,.46),B=vec3(1.,.36,.05),C=vec3(1.,.055,.24),D=vec3(.27,.035,.62);vec3 k=mix(A,B,smoothstep(0.,.26,g));k=mix(k,C,smoothstep(.22,.55,g));k=mix(k,D,smoothstep(.50,.92,g));
  k*=.30+1.25*arm+.9*exp(-d*3.2);k+=vec3(1.,.9,.8)*pow(vn(q*23.+t*1.3),18.)*3.;k+=vec3(1.,.20,.42)*exp(-edge*7.)*1.5;
  float al=mix(.78,.97,smoothstep(1.2,.2,d))*smoothstep(0.,.05,edge);o=vec4(k*uT.y*al,al);}`;

async function torLoad() { // after the rocket site, whose file holds the arch
  if (Tor.state || Site.state !== 2) return; Tor.state = 1; for (const q of Tor.list) { q.z = groundZ(q.x, q.y); q.far = 900; Port.list.push({ m: 'portal', x: q.x, y: q.y, z: q.z, h: q.h, lod: [42], rad: 3, c: LIVERY[2], w: 0, s: 1, hgt: 6, far: 900 }); for (const s of [-1, 1]) addCirc(q.x + Math.cos(q.h) * s * (TW + .22), q.y + Math.sin(q.h) * s * (TW + .22), .30); }
  Port.list.sort((a, b) => a.m < b.m ? -1 : 1); const p = program('film', VS_FILM, FS_FILM); await readyLater(p); R.prog.film = p; Tor.state = 2; R.shKey = '';
}
function torFilm(vp, cam) { // the swirl in the arch
  const p = R.prog.film; if (Tor.state !== 2 || !p) return; const gl = G.gl; let on = false; for (const q of Tor.list) { const d = Math.hypot(q.x - cam[0], q.y - cam[1], cam[2] - q.z); if (d > 420) continue; if (!on) { on = true; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, vp); gl.uniform4f(p.u.uT, (R.time || 0) % 900, R.preset === 2 ? .27 : 2.1, 0, 0); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(R.fvao); } gl.uniform4f(p.u.uAt, q.x, q.y, q.z, q.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
}
function torGlow(cam, add) { if (Tor.state !== 2) return; const k = R.preset === 2 ? .11 : .34; for (const q of Tor.list) { const d = Math.hypot(q.x - cam[0], q.y - cam[1]); if (d < 260) add(q.x, q.y, q.z + 2.3, 4.6, [1.0 * k, .26 * k, .34 * k]); } }
function torOpen(q) { Tor.via = q; Tor.armed = false; sndWarp(); hubOpen('go'); }
function torStep() {
  if (Tor.state !== 2 || R.space || S.mode !== 'walk' && S.mode !== 'drive') { Tor.near = null; return; } let b = null, bd = 9; for (const q of Tor.list) { const d = Math.hypot(S.x - q.x, S.y - q.y); if (d < bd) { bd = d; b = q; } }
  if (!b) { Tor.near = null; Tor.armed = true; return; } const dx = S.x - b.x, dy = S.y - b.y, u = dx * b.f[0] + dy * b.f[1], w = dx * b.f[1] - dy * b.f[0], s = u > 0 ? 1 : -1; if (Tor.near === b && s !== Tor.side && Math.abs(w) < TW && Tor.armed && !S.fading && !Hub.on && !Law.stars) torOpen(b); Tor.near = b; Tor.side = s; if (bd > 3.4) Tor.armed = true;
}
// where the traveller steps out
function torExit(o) { const q = Tor.state === 2 && Tor.via ? Tor.list.find(t => t.id === o.id) : null; return q ? { x: q.x + q.f[0] * 1.9, y: q.y + q.f[1] * 1.9, yaw: o.yaw } : null; }
Acts.push(() => { const q = Tor.near; return S.mode === 'walk' && !R.space && q && Math.hypot(S.x - q.x, S.y - q.y) < 3.6 ? { icon: 'hub', t: 'Stadtteil wechseln', n: 'Hub-Tor', f: () => torOpen(q) } : null; });
