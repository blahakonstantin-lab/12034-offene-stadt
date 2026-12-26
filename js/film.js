// A calm, flowing picture: edges settle over several frames (temporal smoothing), fast things blur like in a film, wet roads mirror the city.
'use strict';
const Film = { ready: false, jx: 0, jy: 0, n: 0, alt: null, hist: null, hi: 0, blur: null, nass: null, dt: .0167 };
FXL.unshift(['Bewegung', [
  ['ruhig', 'Ruhiges Bild', 'Temporal anti-aliasing', 'Kanten, Blätter und Schatten flimmern nicht mehr', 0],
  ['zug', 'Bewegungsunschärfe', 'Motion blur', 'Bei Tempo zieht die Stadt weich vorbei wie im Film', 0, 0, true]]]);
FXL.find(g => g[0] === 'Wasser')[1].push(['strasse', 'Spiegelnde Straßen', 'Screen space reflections', 'Auf nassen Straßen spiegeln sich Häuser, Neon und Autos', 1]);
FX.list = FXL.flatMap(g => g[1]);

// ---------------------------------------------------------------- programs
// where a point of this picture was in the picture before. The own car and the cabin around the player move along with him
const S_VORHER = `uniform sampler2D uD;uniform vec4 uDr;uniform vec3 uF,uR,uU,uPf,uPr,uPu,uPo,uCo,uCq,uAx,uAy,uAz,uBx,uBy,uBz,uBm,uBh;uniform float uWa;
float roh(vec2 q){return (textureLod(uD,q,0.).r-uDr.x)*uDr.y;}
float tiefe(float d){return 1./(uDr.z-min(d,1.)*uDr.w);}
bool eigen(vec3 P){if(uWa<.5)return false;vec3 l=P-uCo;l=vec3(dot(l,uAx),dot(l,uAy),dot(l,uAz))-uBm;return all(lessThan(abs(l),uBh));}
vec2 bild(vec3 v){float z=dot(v,uPf);return z<.02?vec2(-9.):vec2(dot(v,uPr),dot(v,uPu))/z*.5+.5;}
vec3 strahl(vec2 q){return uF+uR*(q.x*2.-1.)+uU*(q.y*2.-1.);}
// place in the picture before; third number: 0 world, 1 own car, 2 cabin
vec3 vorher(vec2 q,float d){vec3 r=strahl(q);if(d<0.){vec3 l=vec3(dot(r,uAx),dot(r,uAy),dot(r,uAz));return vec3(bild(uBx*l.x+uBy*l.y+uBz*l.z),2.);}
  vec3 P=r*tiefe(d);if(eigen(P)){vec3 l=P-uCo;l=vec3(dot(l,uAx),dot(l,uAy),dot(l,uAz));return vec3(bild(uCq+uBx*l.x+uBy*l.y+uBz*l.z),1.);}return vec3(bild(P+uPo),0.);}
`;
const FS_RUHIG = `in vec2 vQ;uniform sampler2D uT,uH,uE;uniform vec4 uJ;out vec4 o; // uJ: shift of this picture in points, history is good, least share of the new picture
` + S_VORHER + `
float ex;vec3 eng(vec3 c){if(any(isnan(c))||any(isinf(c)))return vec3(0);c=max(c,vec3(0))*ex;return c/(1.+max(c.r,max(c.g,c.b)));}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
vec3 cy(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
void main(){ex=texture(uE,vec2(.5)).r;ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(uT,0)-1;vec2 sz=vec2(m+1),px=1./sz;
  vec3 a=vec3(0),b=vec3(0),s=vec3(0);float w=0.,dn=9.;vec2 at=vQ;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 q=clamp(p+ivec2(x,y),ivec2(0),m);vec3 c=yc(eng(texelFetch(uT,q,0).rgb));a+=c;b+=c*c;vec2 e=vec2(x,y)-uJ.xy;float k=exp(-dot(e,e)*3.1);s+=c*k;w+=k;float d=texelFetch(uD,q,0).r;if(d<dn){dn=d;at=(vec2(q)+.5)*px;}}
  s/=w;a/=9.;vec3 sg=sqrt(max(b/9.-a*a,vec3(0)));vec3 v=vorher(at,(dn-uDr.x)*uDr.y);vec2 h=vQ+v.xy-at;float mv=length((h-vQ)*sz);
  if(uJ.z<.5||h.x<0.||h.y<0.||h.x>1.||h.y>1.){vec3 c=cy(s);c=max(c,vec3(0));o=vec4(c/(1.-min(max(c.r,max(c.g,c.b)),.995))/ex,1.);return;}
  // the old picture, read with a sharp filter so that it does not melt away
  vec2 g=h*sz-.5,f=fract(g),i=floor(g)+.5;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),wm=w1+w2,t0=(i-1.)*px,tm=(i+w2/wm)*px,t3=(i+2.)*px;
  float k0=wm.x*w0.y,k1=w0.x*wm.y,k2=wm.x*wm.y,k3=w3.x*wm.y,k4=wm.x*w3.y;
  vec3 H=(eng(textureLod(uH,vec2(tm.x,t0.y),0.).rgb)*k0+eng(textureLod(uH,vec2(t0.x,tm.y),0.).rgb)*k1+eng(textureLod(uH,tm,0.).rgb)*k2+eng(textureLod(uH,vec2(t3.x,tm.y),0.).rgb)*k3+eng(textureLod(uH,vec2(tm.x,t3.y),0.).rgb)*k4)/(k0+k1+k2+k3+k4);
  // what does not fit to the surroundings any more is pulled back to them: no ghosts behind moving things
  H=yc(max(H,vec3(0)));sg=sg*mix(1.35,1.,clamp(mv*.25,0.,1.))+.0015;vec3 e=(H-a)/sg;float u=max(abs(e.x),max(abs(e.y),abs(e.z)));if(u>1.)H=a+(H-a)/u;
  float al=clamp(uJ.w+.10*clamp(u-1.,0.,1.)+.05*clamp(mv*.08,0.,1.),0.,1.);vec3 c=max(cy(mix(H,s,al)),vec3(0));o=vec4(c/(1.-min(max(c.r,max(c.g,c.b)),.995))/ex,1.);}`;
const FS_ZUG = `in vec2 vQ;uniform sampler2D uT;uniform vec4 uK;out vec4 o; // uK: share of the way, longest way, frame
` + S_VORHER + `
void main(){vec3 c=textureLod(uT,vQ,0.).rgb;o=vec4(c,1.);float d=roh(vQ);if(d<0.)return;vec2 sz=vec2(textureSize(uT,0));vec3 v=vorher(vQ,d);if(v.x<-8.)return;vec2 g=(vQ-v.xy)*uK.x;float l=length(g*vec2(sz.x/sz.y,1.));if(l*sz.y<1.)return;g*=min(1.,uK.y/l);
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uK.z*5.588,vec2(.06711056,.00583715))))-.5,w=1.;float z=tiefe(d);
  for(int i=0;i<TAPS;i++){vec2 q=vQ+g*((float(i)+.5+j)/float(TAPS)-.5);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;float e=roh(q);if(e<0.)continue;float y=tiefe(e);bool n=eigen(strahl(q)*y);if(n!=(v.z>.5))continue;vec3 s=textureLod(uT,q,0.).rgb;if(any(isnan(s))||any(isinf(s)))continue;c+=s;w+=1.;}
  o=vec4(c/w,1.);}`;
// the ground writes into the fourth channel how much it mirrors; a ray looks through the finished picture for what stands there
const FS_NASS = `in vec2 vQ;uniform sampler2D uT,uE;uniform vec4 uK,uZ;out vec4 o; // uK: strength, frame, night, height of the eye; uZ: one over reach of the picture
` + S_VORHER + `
float h1(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 ort(vec3 P){float z=dot(P,uF);return vec3(vec2(dot(P,uR)*uZ.x,dot(P,uU)*uZ.y)/z*.5+.5,z);}
void main(){o=vec4(0);float d=roh(vQ);if(d<0.||d>=.99999)return;float m=1.-textureLod(uT,vQ,0.).a;if(m<.03||m>.99)return;float z=tiefe(d);if(z>95.)return;vec3 r=strahl(vQ),P=r*z;if(abs(P.z+uK.w)>1.1)return;
  float n=h1(gl_FragCoord.xy+uK.y*5.588),n2=h1(gl_FragCoord.yx*1.7+uK.y*3.3+9.);vec3 V=normalize(r),R=normalize(vec3(V.xy+(n2-.5)*.018*vec2(-V.y,V.x),-V.z*(1.+(n-.5)*.22)));
  float t=.12+z*.012,dt=.16+z*.010,alt=0.;bool hit=false;vec3 q=vec3(0);
  for(int i=0;i<STEPS;i++){float a=t+dt*n;q=ort(P+R*a);if(q.z<.1||q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;float e=roh(q.xy);if(e>=0.&&e<.99999){float s=q.z-tiefe(e);if(s>.02+q.z*.0012&&s<.35+dt*2.2){float lo=alt,hi=a;for(int k=0;k<5;k++){float c=(lo+hi)*.5;vec3 y=ort(P+R*c);if(y.z-tiefe(max(roh(y.xy),0.))>.02)hi=c;else lo=c;}q=ort(P+R*hi);hit=true;t=hi;break;}}alt=a;t+=dt;dt*=GROW;}
  if(!hit)return;vec3 c=textureLod(uT,q.xy,0.).rgb;if(any(isnan(c))||any(isinf(c)))return;vec2 b=smoothstep(vec2(0.),vec2(.10,.12),q.xy)*smoothstep(vec2(0.),vec2(.10,.06),1.-q.xy);float k=b.x*b.y*smoothstep(95.,60.,z)*smoothstep(110.,60.,t)*uK.x*m;float g=1.4/texture(uE,vec2(.5)).r;c/=1.+max(c.r,max(c.g,c.b))/(g*2.);o=vec4(c*k,k);}`;
const FS_NASSMIX = `in vec2 vQ;uniform sampler2D uS;out vec4 o;
` + S_VORHER + `
void main(){float d=roh(vQ);if(d<0.||d>=.99999)discard;float z=tiefe(d);vec2 sz=vec2(textureSize(uS,0)),u=vQ*sz-.5;ivec2 i=ivec2(floor(u)),m=ivec2(sz)-1;vec2 f=fract(u);vec4 s=vec4(0);float w=0.;
  for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){ivec2 q=clamp(i+ivec2(x,y),ivec2(0),m);vec2 e=vec2(x,y)-f;float zi=tiefe(max(roh((vec2(q)+.5)/sz),0.)),g=exp(-dot(e,e)*.34)/(1.+abs(zi-z)*30./(z+.4));s+=texelFetch(uS,q,0)*g;w+=g;}
  o=s/w;}`;

async function filmLoad() { // one after the other, phones have little room in the compiler
  if (Film.ready || !(R.q.fx > 0 || R.q.dep)) return; const D = ['DEPTH 0.'], S0 = R.q.small, P = {};
  for (const [k, f, d] of [['ruhig', FS_RUHIG, D], ['zug', FS_ZUG, D.concat('TAPS ' + (S0 ? 6 : 10))]].concat(R.q.fx > 0 ? [['nass', FS_NASS, D.concat(S0 ? ['STEPS 16', 'GROW 1.28'] : ['STEPS 30', 'GROW 1.14'])], ['nassmix', FS_NASSMIX, D]] : [])) { P[k] = program(k, VS_FULL, f, d); await readyLater(P[k]); if (R.lost) return; }
  Object.assign(R.prog, P); Film.ready = true;
}
const filmKill = t => { if (t) { G.gl.deleteTexture(t.t); G.gl.deleteFramebuffer(t.f); } };
function filmSize() { if (Film.hist) Film.hist.forEach(filmKill); filmKill(Film.blur); filmKill(Film.nass); Film.hist = Film.blur = Film.nass = Film.alt = null; }
const filmZiel = (w, h) => target(w, h, G.gl.RGBA16F, G.gl.RGBA, G.gl.HALF_FLOAT);

// ---------------------------------------------------------------- one frame
const HALT = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const ruhigAn = () => Film.ready && FX.on.ruhig && !!R.depT && !R.space;
// every picture looks past the corners of its points by a little bit, sixteen pictures together see everything in between
function filmStart() { Film.on = ruhigAn(); if (!Film.on) { R.jit = null; Film.jx = Film.jy = 0; return; } const i = R.frame % 16 + 1; Film.jx = HALT(i, 2) - .5; Film.jy = HALT(i, 3) - .5; R.jit = [2 * Film.jx / R.w, 2 * Film.jy / R.h]; }
const TEILBAR = [1, 0, 0, 0, 1, 0, 0, 0, 1];
function filmNow(v, cock, near, far) { // camera and own car of this picture, to be compared with the next one
  const c = S.car && !Show.on ? S.car : null, m = c && c.rot || TEILBAR, ty = Math.tan(v.fovy / 2), tx = ty * R.w / R.h, i = c && c.model ? W.carInfo[c.model] : null, H = c && c.boat && typeof hullOf === 'function' ? hullOf(c) : null; let box = null;
  if (c && S.cam && c.rot) { if (i) box = [[0, (i.hl + i.back) / 2, .95], [i.hw + .35, (i.hl - i.back) / 2 + .4, 1.35]]; else if (H && H.half) box = [[0, (H.half[0] + H.half[1]) / 2, H.hgt * .4], [H.w + .5, (H.half[1] - H.half[0]) / 2 + .6, H.hgt * .6 + .4]]; else if (c.plane) box = [[0, 0, 1.6], [c.plane.len * .7, c.plane.len * .7, 3.6]]; else box = [[0, 0, 1.2], [4.5, 4.5, 3]]; }
  return { p: v.p.slice(), f: v.f, r: v.r.map(q => q * tx), u: v.u.map(q => q * ty), pr: v.r.map(q => q / tx), pu: v.u.map(q => q / ty), ix: 1 / (tx * tx), iy: 1 / (ty * ty), c, o: c ? [c.x, c.y, (c.z || 0) + (c.fly || 0) + (c.dz || 0)] : v.p.slice(), m, box, cock, near, far, cam: S.cam, mode: S.mode, fovy: v.fovy, pre: R.preset, tief: Tief.on, frame: R.frame };
}
function filmU(p, N, A) {
  const gl = G.gl, u = p.u, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], col = (m, i) => [m[i], m[i + 3], m[i + 6]], set = (k, a) => { if (u[k]) gl.uniform3f(u[k], a[0], a[1], a[2]); }; gl.useProgram(p.p); bindTex(p, 'uD', gl.TEXTURE_2D, R.depT);
  const dr = N.cock ? [.02, 1 / .98] : [0, 1]; if (u.uDr) gl.uniform4f(u.uDr, dr[0], dr[1], 1 / N.near, 1 / N.near - 1 / N.far);
  set('uF', N.f); set('uR', N.r); set('uU', N.u); set('uPf', A.f); set('uPr', A.pr); set('uPu', A.pu); set('uPo', sub(N.p, A.p)); set('uCo', sub(N.o, N.p)); set('uCq', sub(A.o, A.p));
  set('uAx', col(N.m, 0)); set('uAy', col(N.m, 1)); set('uAz', col(N.m, 2)); set('uBx', col(A.m, 0)); set('uBy', col(A.m, 1)); set('uBz', col(A.m, 2)); if (N.box) { set('uBm', N.box[0]); set('uBh', N.box[1]); } if (u.uWa) gl.uniform1f(u.uWa, N.box && A.c === N.c ? 1 : 0);
}
function filmTo(t) { const gl = G.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, t.w, t.h); }
// reflections on wet ground: before the light in the air is laid over the picture
function nassPass(v, cock) {
  if (!Film.ready || !R.prog.nass || !R.depT || !FX.on.strasse || FX.tier < 1 || R.space || !(R.wet > 0) || v.p[2] > 60 || cityOut(v.p[0], v.p[1])) return; const gl = G.gl, N = filmNow(v, cock, R.nearZ, R.farZ), T = Film.nass = Film.nass || filmZiel(Math.max(8, R.w >> 1), Math.max(8, R.h >> 1)); gl.bindVertexArray(R.fvao); gl.disable(gl.BLEND);
  let p = R.prog.nass; filmU(p, N, N); filmTo(T); bindTex(p, 'uT', gl.TEXTURE_2D, R.hdr.t); bindTex(p, 'uE', gl.TEXTURE_2D, R.ex[R.exi].t); gl.uniform4f(p.u.uK, .95, Film.on ? R.frame % 16 : 0, 0, v.p[2]); gl.uniform4f(p.u.uZ, N.ix, N.iy, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  p = R.prog.nassmix; filmU(p, N, N); gl.bindFramebuffer(gl.FRAMEBUFFER, R.hdrC); gl.viewport(0, 0, R.w, R.h); bindTex(p, 'uS', gl.TEXTURE_2D, T.t); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
}
// returns the picture that goes on to glow and colours
function filmPass(v, cock, dt, near, far) {
  R.jit = null; if (!Film.ready || !R.depT || R.space || !v) { Film.alt = null; return R.hdr; } const gl = G.gl, N = filmNow(v, cock, near, far), A = Film.alt; let pic = R.hdr; Film.alt = N; gl.bindVertexArray(R.fvao); gl.disable(gl.BLEND);
  const weg = A ? Math.hypot(N.p[0] - A.p[0], N.p[1] - A.p[1], N.p[2] - A.p[2]) : 0, zu = S.car ? Math.abs(S.car.v || 0) * .12 + 8 : 8, gut = !!A && A.frame === N.frame - 1 && A.mode === N.mode && A.cam === N.cam && A.c === N.c && A.cock === N.cock && A.pre === N.pre && A.tief === N.tief && weg < zu && dot3(A.f, N.f) > .5 && Math.abs(A.fovy - N.fovy) < .12;
  if (Film.on) {
    if (!Film.hist) { Film.hist = [filmZiel(R.w, R.h), filmZiel(R.w, R.h)]; Film.leer = true; } const p = R.prog.ruhig, a = Film.hist[Film.hi], b = Film.hist[1 - Film.hi]; filmU(p, N, gut ? A : N); filmTo(b); bindTex(p, 'uT', gl.TEXTURE_2D, R.hdr.t); bindTex(p, 'uH', gl.TEXTURE_2D, a.t); bindTex(p, 'uE', gl.TEXTURE_2D, R.ex[R.exi].t);
    const ok = gut && !Film.leer; Film.n = ok ? Film.n + 1 : 0; gl.uniform4f(p.u.uJ, Film.jx, Film.jy, ok ? 1 : 0, Math.max(Show.on ? .16 : .075, 1 / (Film.n + 1))); gl.drawArrays(gl.TRIANGLES, 0, 3); Film.hi = 1 - Film.hi; Film.leer = false; pic = b;
  }
  if (FX.on.zug && FX.tier > 0 && gut && !Show.on && !Foto.on && !Tief.on) { // the shutter is open for half the time of a film frame, on foot less
    const p = R.prog.zug, k = FX.amt('zug', .2, 1.0) * (S.car ? 1 : .55) * clamp(.0167 / Math.max(dt, .004), .3, 1.6); if (!Film.on) Film.blur = Film.blur || filmZiel(R.w, R.h); filmU(p, N, A); if (Film.on) { gl.bindFramebuffer(gl.FRAMEBUFFER, R.hdrC); gl.viewport(0, 0, R.w, R.h); } else filmTo(Film.blur);
    bindTex(p, 'uT', gl.TEXTURE_2D, pic.t); gl.uniform4f(p.u.uK, k, .055, Film.on ? R.frame % 16 : 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); pic = Film.on ? R.hdr : Film.blur; Film.zieht = true;
  } else Film.zieht = false;
  return pic;
}
