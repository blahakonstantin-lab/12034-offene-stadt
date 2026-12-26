// What lives and lies below the surface: corals, plants, rocks, fish and large animals, the wreck, the temple. One program draws all of it, many copies at once.
'use strict';
const RF = { state: 0, m: {}, f: {}, cells: new Map(), bufs: [], pass: 0, gross: [], felder: [], fr: 0, an: [] };
const RZ = 12; // edge of a cell of the bed that is planted at once
const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qAx = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; }, qHead = (h, p, r) => { let q = qAx(0, 0, 1, h); if (p) q = qMul(q, qAx(1, 0, 0, p)); if (r) q = qMul(q, qAx(0, 1, 0, r)); return q; };
const qUp = (n, a) => { const c = 1 + n[2], l = Math.hypot(n[1], n[0], c) || 1; return qMul(c < 1e-3 ? [1, 0, 0, 0] : [-n[1] / l, n[0] / l, 0, c / l], qAx(0, 0, 1, a)); }; // from upright to the direction n, turned by a
const qRot = (q, v) => { const t = [2 * (q[1] * v[2] - q[2] * v[1]), 2 * (q[2] * v[0] - q[0] * v[2]), 2 * (q[0] * v[1] - q[1] * v[0])]; return [v[0] + q[3] * t[0] + q[1] * t[2] - q[2] * t[1], v[1] + q[3] * t[1] + q[2] * t[0] - q[0] * t[2], v[2] + q[3] * t[2] + q[0] * t[1] - q[1] * t[0]]; }, qInv = q => [-q[0], -q[1], -q[2], q[3]];

// ---------------------------------------------------------------- shaders
const VS_TDING = `
layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 iA;layout(location=4) in vec4 iB;layout(location=5) in vec4 iC; // copy: place and size, turn, tint and phase
uniform mat4 uVP;uniform vec4 uTi,uMs,uBe; // uMs: size of the model, kind of movement; uBe: how far, one over the length, waves along the body, where it begins
out vec3 vP,vN,vL,vO;out vec4 vC;flat out vec2 vK;
vec3 dreh(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vec3 p=aP.xyz*uMs.x,n=aN.xyz;float s=aP.w,ph=iC.w;int b=int(uMs.y+.5);if(b==6)p.z*=ph;vL=p*iA.w;vO=n;
  if(b==2){float u=max(0.,uBe.w-p.y*uBe.y),a=uBe.x*(.10+u*u),w=ph+p.y*uBe.z;p.x+=sin(w)*a;n.y-=cos(w)*a*uBe.z*n.x;}
  else if(b==3){float u=max(0.,uBe.w-p.y*uBe.y),a=uBe.x*(.08+u*u),w=ph+p.y*uBe.z;p.z+=sin(w)*a;n.y-=cos(w)*a*uBe.z*n.z;}
  else if(b==4){float a=max(0.,abs(p.x)-uBe.w)*step(uBe.y,p.y),w=ph-a*uBe.z,g=uBe.x*a;p.z+=sin(w)*g*(.35+a);p.y+=cos(w)*g*.10;n.x-=sin(w)*uBe.x*sign(p.x)*n.z*.8;}
  else if(b==5){float q=sin(ph);if(s<-.5){float e=1.-smoothstep(-.1,.5,p.z);p.xy*=1.+q*.16*e;p.z*=1.-q*.07;}else{p.xy+=vec2(sin(ph*.5+s*4.+p.y*3.),cos(ph*.43+s*4.+p.x*3.))*s*.34;p.z*=1.-q*.05;}}
  vec3 w=dreh(iB,p)*iA.w+iA.xyz;vN=dreh(iB,n);
  if(b==1){float t=uTi.y,a=s*s*uBe.x*iA.w;vec2 d=vec2(sin(t*.83+iA.x*.21+ph-s*uBe.z),cos(t*.67+iA.y*.19+ph*1.7-s*uBe.z));d+=.7*vec2(sin(t*.41+iA.x*.05),.6*sin(t*.37+iA.y*.045));w.xy+=d*a;w.z-=dot(d,d)*a*.22;}
  vP=w;vK=vec2(floor(aN.w*127.+.5),s);vC=vec4(aC.rgb*aC.rgb*iC.rgb,aC.a);gl_Position=uVP*vec4(w,1.);}`;
const FS_TDINGS = `in vec3 vL;flat in vec2 vK;uniform sampler2D uT2;void main(){if(vK.x>9.5&&texture(uT2,vL.xz*2.3).b<.28)discard;}`;
const FS_TDING = S_COMMON + S_TIEF + `
in vec3 vP,vN,vL,vO;in vec4 vC;flat in vec2 vK;uniform vec4 uMs;layout(location=0) out vec4 oC;
vec4 tri(sampler2D t,float k){vec3 a=abs(vO),q=vL*k,dx=dFdx(q),dy=dFdy(q);return a.z>=a.x&&a.z>=a.y?textureGrad(t,q.xy,dx.xy,dy.xy):a.x>=a.y?textureGrad(t,q.yz,dx.yz,dy.yz):textureGrad(t,q.xz,dx.xz,dy.xz);}
void main(){vec3 V=uCam-vP;float dist=length(V);V/=dist;vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float k=vK.x,ao=vC.a,h=max(uTi.x-vP.z,0.),nr=1.-smoothstep(8.,34.,dist),gl=0.,al=1.;vec3 alb=vC.rgb,em=vec3(0);
  float tr=0.;
  if(k<.5){vec4 a=tri(uT1,2.1);alb*=.90+.20*a.z;gl=.55;}
  else if(k<1.5||k>4.5&&k<5.5){vec4 a=tri(uT1,.42),b=tri(uT1,1.7),c=tri(uT2,.33);float st=step(3.,k);N=normalize(N+vec3(a.xy-.5+(b.xy-.5)*.7,(a.y-a.x)*.8)*nr*mix(1.6,.9,st));alb*=mix(.42,.72,st)+(mix(.95,.42,st))*a.z+.20*(b.z-.5);alb*=mix(.55+.75*c.b,.86+.25*c.b,st);
    float top=smoothstep(.15,.75,N.z+(c.g-.5)*1.1+(a.z-.5)*.5)*(1.-smoothstep(18.,58.,h));alb=mix(alb,vec3(.085,.100,.040)*(.6+.8*b.z),top*mix(.80,.62,st));float kr=smoothstep(.60,.68,tri(uT2,.13).g+.22*(a.z-.5));alb=mix(alb,vec3(.33,.135,.165)*(.7+.6*b.z),kr*.65*(1.-smoothstep(30.,60.,h)));}
  else if(k<2.5){vec4 c=tri(uT2,2.7),a=tri(uT1,.9);float e=smoothstep(.10,.44,c.b)*(1.-smoothstep(5.,18.,dist)*.7);alb*=(.80+.30*(.5-e))*(.70+.60*a.z);N=normalize(N+vec3(a.xy-.5,a.x-a.y)*.7*nr);tr=.35;alb+=alb*vK.y*.35;}
  else if(k<3.5){alb*=.85+.3*tri(uT1,1.3).z;tr=1.;}
  else if(k<4.5){vec4 a=tri(uT1,.31),b=tri(uT1,1.25),c=tri(uT2,.21),d=tri(uT2,.62);N=normalize(N+vec3(a.xy-.5+(b.xy-.5)*.6,a.x-b.y)*nr*1.1);alb*=.50+.72*a.z+.35*(b.z-.5);alb=mix(alb,vec3(.23,.085,.030)*(.6+.8*b.z),smoothstep(.55,.25,c.b)*.55);
    float top=smoothstep(.30,.85,N.z+(c.g-.5)*1.3);alb=mix(alb,vec3(.105,.105,.050)*(.6+.8*b.z),top*.60);alb=mix(alb,mix(vec3(.30,.12,.15),vec3(.34,.24,.09),d.g),smoothstep(.60,.70,tri(uT2,.17).g+.15*(a.z-.5))*.55);}
  else if(k<6.5){gl=2.4;}
  else if(k<7.5){em=vC.rgb*(.10+.10*h/30.+.9*uTi.w)*uMs.w;tr=.6;}
  else if(k<8.5){float f=1.-abs(dot(N,V));al=.10+.55*f*f+(vK.y>0.?.30:.0);em=vC.rgb*(.05+.55*uTi.w+min(h*.006,.25))*(.4+f);tr=1.;}
  else if(k<9.5){gl=3.;}
  else{float c=tri(uT2,2.3).b;if(c<.28*(1.-smoothstep(5.,14.,dist)))discard;alb*=(.75+.5*c)*mix(1.,.55,smoothstep(5.,14.,dist));tr=.7;}
  float vis=sunVis(vP,N,1.);vec3 su;vec3 E=licht(vP,N,vis,su);float nd=max(dot(N,uSuD),0.);vec3 amb=E-su*nd/PI;float wr=mix(nd,max((dot(N,uSuD)+.45)/1.45,0.),min(tr,1.));vec3 L=alb*(su*wr/PI+amb*ao+headE(vP,N)/PI*1.4);
  if(tr>.5)L+=alb*su*max(-dot(N,uSuD),0.)*.45*tr/PI;
  if(gl>0.){vec3 R=reflect(-V,N);float F=pow(1.-max(dot(N,V),0.),5.),sp=pow(max(dot(N,normalize(V+uSuD)),0.),gl>2.8?220.:46.);if(gl>2.&&gl<2.8){L=vC.rgb*(wasserL(R)*1.7+su*pow(max(dot(R,uSuD),0.),24.)*1.3+E*.45)*ao+vC.rgb*headE(vP,N)*.8;float gz=pow(h12(floor(vL.xy*90.)+floor(uTi.y*3.)),60.);L+=vec3(1.,.8,.4)*gz*lum(E)*14.;}else L+=(wasserL(R)*(.04+.5*F)*gl*.7+su*sp*.30*gl)*ao;}
  L+=em;L=fog(L,vP);oC=vec4(L*al,al);}`;
// bubbles, and the fine dust that floats in every sea
const VS_TBLASE = `layout(location=0) in vec4 iA;uniform mat4 uVP;uniform vec3 uCam,uR,uU;uniform vec4 uTi,uSn;out vec2 vQ;out vec3 vP;out float vA;
void main(){vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;vQ=q;vec3 c=iA.xyz;float r=iA.w;vA=1.;if(uSn.x>.5){float i=float(gl_InstanceID);vec3 h=vec3(i*.7548777,i*.5698403,i*.8191725);vec3 dr=vec3(sin(uTi.y*.11+i)*.3,cos(uTi.y*.09+i*1.3)*.3,-uTi.y*.03+sin(uTi.y*.17+i*.7)*.2);vec3 g=fract(h+(dr-uCam)/uSn.y)-.5;c=uCam+g*uSn.y;float d=length(g)*2.;r=(.0030+.0055*fract(i*.618))*(1.+.8*d);vA=smoothstep(1.,.55,d)*smoothstep(.04,.16,d);if(c.z>uTi.x-.1)vA=0.;}
  vP=c+(uR*q.x+uU*q.y)*r;gl_Position=uVP*vec4(vP,1.);}`;
const FS_TBLASE = S_COMMON + S_TIEF + `in vec2 vQ;in vec3 vP;in float vA;uniform vec4 uSn;uniform vec3 uR,uU;layout(location=0) out vec4 oC;
void main(){float d=dot(vQ,vQ);if(d>1.||vA<.004)discard;vec3 V=normalize(uCam-vP);float h=max(uTi.x-vP.z,0.);vec3 su=uSuT*exp(-h*uKd);if(uSn.x>.5){float a=(1.-d)*vA*uSn.z;vec3 L=(uUp*exp(-h*uKd)*.35+su*.55)*.32+headE(vP,V)*.5;oC=vec4(fog(L,vP)*a,a*.6);return;}
  vec3 F=-V,n=normalize(uR*vQ.x+uU*vQ.y+V*sqrt(1.-d));float rim=smoothstep(.45,1.,d);vec3 R=reflect(F,n),L=wasserL(R)*1.5+su*(pow(max(dot(R,uSuD),0.),60.)*2.5)+headE(vP,n)*.4;L=mix(L,uUp*exp(-h*uKd)*.42*max(R.z,0.)+wasserL(refract(F,n,1.3))*1.1,.5);float a=mix(.16,.85,rim)*vA;oC=vec4(fog(L,vP)*a,a);}`;

// ---------------------------------------------------------------- models. movement: [kind, how far, 1/length, waves, begin]; far: from this distance on the simple version
const DM = {
  anthias: [2, .15, 1, 6, .5], doktor: [2, .10, 1, 5, .5], falter: [2, .08, 1, 4, .5], silber: [2, .10, 1, 7, .5], barra: [2, .09, 1, 6, .5], zacken: [2, .07, 1, 4, .5], clown: [2, .14, 1, 6, .5], papagei: [2, .07, 1, 4, .5],
  hai: [2, .26, .29, 1.7, .42], delfin: [3, .22, .37, 1.6, .45], wal: [3, .62, .068, .32, .45], manta: [4, .30, -9, 1.1, .20], kroete: [4, 1.10, -.25, .8, .27], qualle: [5, 0, 0, 0, 0],
  gras: [1, .42, 0, 1.2, 0], tang: [1, 1.10, 0, 4.5, 0], blatt: [1, .22, 0, 1, 0], anemone: [1, .30, 0, 1.5, 0], faecher: [1, .05, 0, 0, 0], pfahl: [6, 0, 0, 0, 0]
}, DM0 = [0, 0, 0, 0, 0], DMk = k => DM[k] || DM[k.replace(/[1k]$/, '')] || DM0;
async function riffLoad() {
  if (RF.state) return; RF.state = 1;
  try {
    const [h, b] = await loadPack('a/tief.json'); await rest(30); if (R.lost) return; const gl = G.gl, vb = gl.createBuffer(), ib = gl.createBuffer(), Q = h.tding; let ve = 0; for (const k in Q) ve = Math.max(ve, Q[k].v + Q[k].n * 16); let i0 = 1e12, ie = 0; for (const k in Q) { i0 = Math.min(i0, Q[k].i); ie = Math.max(ie, Q[k].i + Q[k].c * 2); }
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(b, 0, ve), gl.STATIC_DRAW); for (let k = 0; k < 4; k++) RF.bufs.push({ b: gl.createBuffer(), n: 0 });
    for (const k in Q) { const q = Q[k], v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.SHORT, true, 16, q.v); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 16, q.v + 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 16, q.v + 12); for (let j = 3; j < 6; j++) { gl.enableVertexAttribArray(j); gl.vertexAttribDivisor(j, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); RF.m[k] = { v, c: q.c, o: q.i - i0, s: q.s, d: DMk(k), pts: q.pts, a: new Float32Array(12 * 32), n: 0 }; }
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(b, i0, ie - i0), gl.STATIC_DRAW); gl.bindVertexArray(null); for (const k in h.feld) { const f = h.feld[k]; RF.f[k] = { ...f, D: new Int8Array(b.slice(f.o, f.o + f.d[0] * f.d[1] * f.d[2])) }; } await rest(30);
    const hq = R.defs || fxDefs(), p = program('tding', VS_TDING, FS_TDING, hq); await readyLater(p); const s = program('tdings', VS_TDING, FS_TDINGS); await readyLater(s); const c = program('tblase', VS_TBLASE, FS_TBLASE); await readyLater(c); if (R.lost) return; RF.bv = gl.createVertexArray(); gl.bindVertexArray(RF.bv); RF.bb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, RF.bb); gl.bufferData(gl.ARRAY_BUFFER, 16 * 400, gl.STREAM_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.vertexAttribDivisor(0, 1); gl.bindVertexArray(null);
    Object.assign(R.prog, { tding: p, tdings: s, tblase: c }); riffPlatz(); Schatz.stellen(); RF.state = 2;
  } catch (e) { console.warn('riff', e); Guard.hit(e, 'Riff'); RF.state = 3; }
}

// one copy more of model k
function ding(k, x, y, z, s, q, r, g, b, ph) { const m = RF.m[k]; if (!m) return; if (m.n * 12 >= m.a.length) { const a = new Float32Array(m.a.length * 2); a.set(m.a); m.a = a; } const a = m.a, o = m.n++ * 12; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = s; a[o + 4] = q[0]; a[o + 5] = q[1]; a[o + 6] = q[2]; a[o + 7] = q[3]; a[o + 8] = r; a[o + 9] = g; a[o + 10] = b; a[o + 11] = ph; }
function dingMalen(p, nur) { // draws everything that was put down since the last call
  const gl = G.gl, u = p.u, B = RF.bufs[RF.pass]; let n = 0; for (const k in RF.m) n += RF.m[k].n; if (!n) return; gl.bindBuffer(gl.ARRAY_BUFFER, B.b); if (n > B.n) B.n = Math.ceil(n * 1.4) + 64; gl.bufferData(gl.ARRAY_BUFFER, B.n * 48, gl.STREAM_DRAW); let o = 0;
  for (const k in RF.m) { const m = RF.m[k]; if (!m.n) continue; gl.bufferSubData(gl.ARRAY_BUFFER, o, m.a.subarray(0, m.n * 12)); gl.bindVertexArray(m.v); for (let j = 0; j < 3; j++) gl.vertexAttribPointer(3 + j, 4, gl.FLOAT, false, 48, o + j * 16); gl.uniform4f(u.uMs, m.s, m.d[0], 0, 1); gl.uniform4f(u.uBe, m.d[1], m.d[2], m.d[3], m.d[4]); gl.drawElementsInstanced(gl.TRIANGLES, m.c, gl.UNSIGNED_SHORT, m.o, m.n); R.stats.draws++; R.stats.tris += m.c / 3 * m.n; o += m.n * 48; m.n = 0; }
  gl.bindVertexArray(null);
}

// ---------------------------------------------------------------- what grows where
const TYP = [ // model, simple version, distance of the change, seen how far, radius
  ['ast1', 'ast1k', 7, 40, .7], ['ast2', 'ast2k', 7, 40, .7], ['tisch', 'tischk', 14, 60, 1], ['hirn', 'hirnk', 14, 46, .6], ['finger', 'fingerk', 8, 40, .6], ['rohr', 'rohrk', 11, 42, .7], ['fass', 'fassk', 22, 60, .9], ['faecher', 'faecher', 0, 44, .9], ['anemone', 'anemonek', 5.5, 30, .4], ['muschel', 'muschelk', 10, 30, .5], ['stern', '', 0, 16, .3], ['igel', '', 0, 16, .35], ['gras', 'gras1', 9, 46, .7], ['tang', 'tang', 0, 80, 5], ['blatt', 'blatt', 0, 30, .6], ['fels1', 'fels1k', 26, 90, 1.2], ['fels2', 'fels2k', 26, 90, 1.3], ['fels3', 'fels3k', 26, 90, 1.5]
], TI = Object.fromEntries(TYP.map((t, i) => [t[0], i]));
const KTON = [[.58, .40, .95], [.98, .70, .26], [1.0, .42, .52], [.42, .86, .50], [.34, .62, 1.0], [.95, .88, .72], [.92, .55, .85], [1.0, .52, .22]];
const bodenT = (x, y) => { const s = TN.s, i = Math.floor(x / s), j = Math.floor(y / s), f = x / s - i, g = y / s - j, a = tiefZ(i * s, j * s), b = tiefZ(i * s + s, j * s), c = tiefZ(i * s, j * s + s), d = tiefZ(i * s + s, j * s + s); if ((i ^ j) & 1) return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g); return f > g ? a + (b - a) * f + (d - b) * g : a + (d - c) * f + (c - a) * g; }; // height of the drawn bed at any place, also outside the net
function zelle(ix, iy) {
  const r = rng(((ix * 73856093) ^ (iy * 19349663)) >>> 0), L = [], an = [], n = R.q.small ? 34 : 58, x0 = ix * RZ, y0 = iy * RZ; let z0 = 1e9, z1 = -1e9; const WH = x0 < -1300 && y0 > 1000 ? LAKE : SEA;
  const put1 = (t, x, y, z, s, q, c, ph) => { const T = TYP[t], e = T[4] * s; L.push(x, y, z, s, q[0], q[1], q[2], q[3], c[0], c[1], c[2], ph, t, e); z0 = Math.min(z0, z - e * .3); z1 = Math.max(z1, z + (t === TI.tang ? 9 * s : e * 1.3)); }, W1 = [1, 1, 1];
  const koralle = (x, y, z, q, s, h) => { // which kind stands here follows slow noise, so that kinds stay together
    const a = vnoise(x * .13 + 17, y * .13), b = vnoise(x * .09 + 60, y * .09 + 4), u = r(), c = KTON[Math.floor((b * 1.6 + r() * .5) * 8) % 8], v = .8 + r() * .35, col = [c[0] * v, c[1] * v, c[2] * v], up = q || qAx(0, 0, 1, r() * 6.283); let t;
    if (u < .07) { t = TI.anemone; s *= 1.15 + r() * .7; if (h < 26) an.push(x, y, z + .28 * s, s); return put1(t, x, y, z, s, up, [1, .8 + r() * .3, .9 + r() * .3], r() * 6); } if (u < .10 && !q) return put1(TI.muschel, x, y, z + .03, s * (.8 + r() * .9), up, W1, 0);
    if (u < .165) return put1(TI.faecher, x, y, z, s * (.55 + r() * .75), up, [[.80, .16, .24], [.48, .20, .62], [.80, .40, .12], [.70, .52, .20]][Math.floor(r() * 4)], r() * 6); if (u < .195 && !q) return put1(TI.fass, x, y, z, s * (.40 + r() * .6), up, [.9 + r() * .3, .8 + r() * .3, .8 + r() * .4], 0); if (u < .28) return put1(TI.rohr, x, y, z, s * (.6 + r() * .7), up, [[1, .85, .25], [.70, .45, 1], [.95, .5, .35], [.4, .75, .85]][Math.floor(b * 9 + r() * .7) % 4], 0);
    if (a < .40) t = r() < .5 ? TI.ast1 : TI.ast2; else if (a < .53) t = TI.finger; else if (a < .66) t = r() < .6 ? TI.tisch : TI.hirn; else t = r() < .45 ? TI.hirn : r() < .5 ? TI.finger : TI.ast1; put1(t, x, y, z - .02, s * (.65 + r() * r() * 1.5), up, col, 0);
  };
  const fels = (x, y, z, s, k, h) => { const t = TI.fels1 + Math.floor(r() * 3), a = r() * 6.283, q = qMul(qAx(0, 0, 1, a), qAx(1, 0, 0, (r() - .5) * .3)), v = .8 + r() * .4; put1(t, x, y, z - .22 * s, s, q, [v, v * .97, v * .93], 0); if (k > .05) { const P = RF.m[TYP[t][0]].pts; if (P) for (const p of P) if (r() < k * .62) { const w = qRot(q, p), nn = qRot(q, [p[3], p[4], p[5]]); koralle(x + w[0] * s, y + w[1] * s, z - .22 * s + w[2] * s, qUp(norm3([nn[0], nn[1], nn[2] + .5]), r() * 6.283), .5 + r() * .5, h); } } };
  const frei = (x, y) => { for (const g of RF.gross) if (g.frei && Math.hypot(x - g.x, y - g.y) < g.frei) return false; for (const q of Schatz.Q) if (!q[4] && Math.abs(x - q[0]) < 1.5 && Math.abs(y - q[1]) < 1.5) return false; return true; };
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * RZ, y = y0 + r() * RZ, u = r(), v = r(); if (wasserZ(x, y) === undefined) continue; const z = bodenT(x, y), h = WH - z; if (h < 1.5 || !frei(x, y)) continue; const k = tiefArt(x, y, z), ri = k[0], gr = k[1], fe = k[2], see = WH === LAKE;
    if (!see && i < 2 && ri > .3) { fels(x, y, z, 1.1 + v * v * 2.6, ri, h); continue; } if (i === 2 && fe > .25) { fels(x, y, z, 1 + v * v * 3.4, see ? 0 : h < 40 ? .55 : .12, h); continue; }
    if (!see && u < ri * .86) { koralle(x, y, z, null, .75 + v * .45, h); continue; } if (u < ri * .93) { fels(x, y, z, .25 + v * .5, 0, h); continue; }
    if (u < gr * .95) { for (let j = 0; j < 2; j++) { const X = x + (r() - .5) * 1.7, Y = y + (r() - .5) * 1.7, c = .75 + r() * .4; put1(TI.gras, X, Y, bodenT(X, Y), 1.05 + r() * .75, qAx(0, 0, 1, r() * 6.283), [c * (see ? .7 : 1), c, c * .8], r() * 6); } continue; }
    if (h > 7 && h < 27 && i % 5 === 0 && vnoise(x * .0075 + 55, y * .0075 + 3) > .66) { if (u < .6) put1(TI.tang, x, y, z, clamp((h - 1.8) / 9.2, .5, 1.75) * (.75 + v * .25), qAx(0, 0, 1, r() * 6.283), [.8 + v * .3, .8 + v * .3, .8], r() * 6); else fels(x, y, z, .5 + v * .7, .1, h); continue; }
    if (u < fe * .20) { fels(x, y, z, .3 + v * 1.1, 0, h); continue; } if (see) { if (u > .93) fels(x, y, z, .2 + v * .4, 0, h); continue; }
    if (u > .985) put1(TI.stern, x, y, z + .01, .6 + v * .7, qAx(0, 0, 1, v * 6), [[1, 1, 1], [.5, .6, 1.4], [1, .5, .7]][Math.floor(v * 3)], 0); else if (u > .968 && h < 40) put1(TI.igel, x, y, z, .7 + v * .5, qAx(0, 0, 1, v * 6), W1, 0); else if (u > .940 && h < 30) put1(TI.blatt, x, y, z, .7 + v * .8, qAx(0, 0, 1, v * 6), [1, .9 + v * .3, .9], v * 6); else if (u > .925) fels(x, y, z, .15 + v * .35, 0, h);
  }
  return { x: x0 + RZ / 2, y: y0 + RZ / 2, z0, z1, D: new Float32Array(L), an: new Float32Array(an), t: 0 };
}
// height of the field of distances a model carries, in its own metres; and how far a point in the world is from everything large
function feld(f, x, y, z) { const h = f.h, u = (x - f.lo[0]) / h, v = (y - f.lo[1]) / h, w = (z - f.lo[2]) / h, a = f.d[0], b = f.d[1], c = f.d[2]; if (u < 0 || v < 0 || w < 0 || u >= a - 1 || v >= b - 1 || w >= c - 1) return 9; const i = Math.floor(u), j = Math.floor(v), k = Math.floor(w), D = f.D, o = (k * b + j) * a + i, X = u - i, Y = v - j, Z = w - k, L = (p, q, t) => p + (q - p) * t; return L(L(L(D[o], D[o + 1], X), L(D[o + a], D[o + a + 1], X), Y), L(L(D[o + a * b], D[o + a * b + 1], X), L(D[o + a * b + a], D[o + a * b + a + 1], X), Y), Z) * f.lim / 127; }
function feldD(x, y, z, out) { // distance; out receives the direction away
  let b = 9; for (const g of RF.felder) { if (Math.abs(x - g.x) > g.r || Math.abs(y - g.y) > g.r || Math.abs(z - g.z) > g.r) continue; const p = qRot(g.qi, [(x - g.x) / g.s, (y - g.y) / g.s, (z - g.z) / g.s]), d = feld(g.f, p[0], p[1], p[2]) * g.s; if (d < b) { b = d; if (out) { const e = .3, n = [feld(g.f, p[0] + e, p[1], p[2]) - feld(g.f, p[0] - e, p[1], p[2]), feld(g.f, p[0], p[1] + e, p[2]) - feld(g.f, p[0], p[1] - e, p[2]), feld(g.f, p[0], p[1], p[2] + e) - feld(g.f, p[0], p[1], p[2] - e)], w = qRot(g.q, n), l = Math.hypot(...w) || 1; out[0] = w[0] / l; out[1] = w[1] / l; out[2] = w[2] / l; } } } return b;
}

// ---------------------------------------------------------------- the great things on the bed
const WRACK = { x: -640, y: -770 }, TEMPEL = { x: 250, y: -1750 }, SCHLOTE = { x: -260, y: -2760 };
Tief.places.push({ x: WRACK.x, y: WRACK.y, r: 52, f: (z, d) => lerp(-17.3, z, sstep(24, 50, d)) }, { x: TEMPEL.x, y: TEMPEL.y, r: 74, f: (z, d) => lerp(-36.2 - .010 * d * d * .3, z, sstep(32, 72, d)) }, { x: 92, y: -624, r: 92, f: (z, d, x, y) => z + riffK(92 + x, y - 624) * (Math.max(0, vnoise(x * .085 + 9, y * .085 + 2) - .42) * 5.2 - .5) });
function gross(k, x, y, z, s, q, o) { const g = { k, x, y, z, s, q, qi: qInv(q), rad: (RF.m[k] ? RF.m[k].s : 5) * s * 1.5, c: [1, 1, 1], lod: 30, ph: 0, ...o }; RF.gross.push(g); if (RF.f[k] && !g.los) { const f = RF.f[k]; RF.felder.push({ f, x, y, z, s, q, qi: g.qi, r: Math.max(...[0, 1, 2].map(i => Math.max(Math.abs(f.lo[i]), Math.abs(f.lo[i] + f.d[i] * f.h)))) * 1.5 * s }); } return g; }
const pfosten = (x, y, z0, z1, r) => Tief.posts.push({ x, y, z0, z1, r });
function riffPlatz() {
  const r = rng(77), bz = (x, y) => bodenT(x, y); let q = qMul(qAx(0, 0, 1, .92), qMul(qAx(0, 1, 0, .20), qAx(1, 0, 0, .03))); const w = gross('wrack', WRACK.x, WRACK.y, -18.0, 1, q, { klein: 'wrackk', lod: 60, frei: 12 });
  const wachs = (g, n, s0) => { const P = RF.m[g.k].pts || []; for (const p of P) { if (r() > n) continue; const w0 = qRot(g.q, p), nn = qRot(g.q, [p[3], p[4], p[5]]), Q = qUp(norm3([nn[0], nn[1], nn[2] + .35]), r() * 6.283), s = s0 * (.5 + r() * .8), t = ['ast1', 'finger', 'rohr', 'faecher', 'anemone', 'hirn', 'ast2', 'rohr'][Math.floor(r() * 8)], c = KTON[Math.floor(r() * 8)]; gross(t, g.x + w0[0] * g.s, g.y + w0[1] * g.s, g.z + w0[2] * g.s, s, Q, { klein: t === 'faecher' ? t : t + 'k', lod: 12, c, los: 1, ph: r() * 6, weit: 45 }); } }; wachs(w, .8, .95);
  // temple: two rows of columns, half of them fallen, the stone face in the middle of the sand
  const T = TEMPEL, z0 = (x, y) => bz(T.x + x, T.y + y), T0 = (k, x, y, z, s, Q, o) => gross(k, T.x + x, T.y + y, z, s, Q, { klein: k + 'k', lod: 26, frei: 1.4 * s, ...o }), W = z0(0, 0);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const x = s * 9.5, y = -18 + i * 6, z = z0(x, y) - .05, k = [0, 0, 1, 0, 2, 0, 1, 1, 0, 0, 0, 2, 0, 1][i * 2 + (s > 0 ? 1 : 0)], n = ['saeule', 'halbe', 'stumpf'][k], h = [6.4, 4.1, 2.5][k]; T0(n, x, y, z, 1.15, qHead(r() * 6.28, (r() - .5) * .07, (r() - .5) * .07)); pfosten(T.x + x, T.y + y, z, z + h * 1.15, .72); if (k) for (let j = 0; j < 2 + k; j++) { const a = r() * 6.283, d = 2.2 + r() * 3.4, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; T0('trommel', X, Y, z0(X, Y) + .35, 1.12, qMul(qAx(0, 0, 1, r() * 6.283), qAx(0, 1, 0, r() * 6)), { klein: 'trommel' }); } }
  for (const [i, s] of [[0, -1], [3, 1], [4, 1]]) { const y = -18 + i * 6 + 3; if (i === 0 || i === 4) T0('gebaelk', s * 9.5, y, z0(s * 9.5, y) + 7.72, 1.30, qAx(0, 0, 1, Math.PI / 2)); } T0('gebaelk', -4.5, 6, z0(-4.5, 6) + .3, 1.25, qHead(.7, .1, .25)); T0('gebaelk', 5.2, -9, z0(5.2, -9) + .2, 1.25, qHead(2.3, -.12, -.3)); T0('gebaelk', 0, -21.5, z0(0, -21.5) + .25, 1.25, qHead(.12, .02, .1));
  T0('kopf', 1.5, 9, W - .7, 1.25, qMul(qAx(0, 0, 1, -.28), qMul(qAx(0, 1, 0, .34), qAx(1, 0, 0, .22))), { lod: 45, frei: 3.5 }); for (let i = 0; i < 26; i++) { const x = (r() - .5) * 34, y = (r() - .5) * 52, s = .5 + r() * .9; if (Math.hypot(x - 1.5, y - 9) < 5) continue; T0('block', x, y, z0(x, y) + .12, s, qHead(r() * 6.28, (r() - .5) * .8, (r() - .5) * .8), { klein: 'block' }); } for (let i = 0; i < 12; i++) { const x = (r() - .5) * 26, y = (r() - .5) * 40; T0('amphore', x, y, z0(x, y) + .16, .7 + r() * .5, qHead(r() * 6.28, 1.35, r() * 6), { klein: 'amphore', weit: 30 }); }
  for (const [x, y, s, a] of [[-6, -14, 1.5, .4], [14, 14, 2.2, 1.2], [-15, 3, 2.6, 2]]) T0('fels' + (1 + Math.floor(r() * 3)), x, y, z0(x, y) - .4, s, qAx(0, 0, 1, a), { lod: 40 });
  // arches of rock one can swim through, the lost anchor, hot springs far out
  for (const [x, y, s, a] of [[18, -684, .92, .5], [205, -1805, 1.25, 2.2], [-420, -700, 1.0, 1.3], [-190, -2700, 1.5, .2]]) { const b0 = gross('bogen', x, y, bz(x, y) + 1.6 * s, s, qAx(0, 0, 1, a), { klein: 'bogenk', lod: 40, frei: 5.5 * s }); if (y > -2000) wachs(b0, .8, 1); }
  gross('anker', 58, -642, bz(58, -642) + .35, 1.1, qMul(qAx(0, 0, 1, .8), qMul(qAx(1, 0, 0, -1.25), qAx(0, 1, 0, .35))), { klein: 'ankerk', lod: 20 }); gross('anker', -600, -742, bz(-600, -742) + .5, 1, qMul(qAx(0, 0, 1, 2.6), qMul(qAx(1, 0, 0, -1.35), qAx(0, 1, 0, -.3))), { klein: 'ankerk', lod: 20 });
  Tief.schlote = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, d = i ? 5 + i * 2.6 : 0, x = SCHLOTE.x + Math.cos(a) * d, y = SCHLOTE.y + Math.sin(a) * d, s = .8 + r() * 1.3, z = bz(x, y); gross('schlot', x, y, z - .1, s, qAx(0, 0, 1, r() * 6.28), { klein: 'schlotk', lod: 26, frei: 1.6 * s }); pfosten(x, y, z, z + 3.6 * s, .8 * s); Tief.schlote.push([x, y, z + 3.9 * s, s]); }
  // posts of jetty and bridges reach down to the ground
  const unten = (x, y, d, z1, c) => { const z = tiefZ(x, y) - .6; RF.gross.push({ k: 'pfahl', x, y, z: z1, s: d, q: [0, 0, 0, 1], rad: z1 - z, c, lod: 99, ph: (z1 - z) / d, los: 1 }); pfosten(x, y, z, z1, d); }; for (let k = 0; k < 11; k++) for (const s of [-1, 1]) unten(PIER.x + s * 1.45, PIER.y0 - k * 6 - (k ? 0 : 1), .15, PIER.z - .1, [.42, .34, .24]);
  for (let k = 2; k < 12; k++) unten(0, -459.9 - k * 35, 1.5, SEA + .4, [1, 1, 1]); for (let k = 2; k < 4; k++) unten(SITE.x, -459.9 - k * 35, 1.5, SEA + .4, [1, 1, 1]);
}

// ---------------------------------------------------------------- one picture
function riffZellen(cam) { // plants new cells near the camera, a few per picture, and forgets those far behind
  const rad = R.q.small ? 40 : 66, n = Math.ceil(rad / RZ), cx = Math.floor(cam[0] / RZ), cy = Math.floor(cam[1] / RZ); RF.fr++; let neu = RF.warm ? R.q.small ? 1 : 2 : 99; const t0 = performance.now();
  for (let k = 0; k <= n; k++) for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== k) continue; const key = (cx + i) + ',' + (cy + j); let c = RF.cells.get(key); if (!c) { if (neu <= 0 || performance.now() - t0 > (RF.warm ? 5 : 160)) continue; neu--; RF.cells.set(key, c = zelle(cx + i, cy + j)); } c.t = RF.fr; }
  RF.warm = true; if (RF.cells.size > 500) for (const [k, c] of RF.cells) if (RF.fr - c.t > 200) RF.cells.delete(k);
}
function riffStellen(P, cam, shadow) {
  const small = R.q.small, rad = shadow ? 26 : small ? 40 : 66, q = small ? .62 : 1, n = Math.ceil(rad / RZ), cx = Math.floor(cam[0] / RZ), cy = Math.floor(cam[1] / RZ), W4 = [0, 0, 0, 1]; if (!shadow) RF.an.length = 0;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    const c = RF.cells.get((cx + i) + ',' + (cy + j)); if (!c || !c.D.length || !boxIn(P, c.x, c.y, (c.z0 + c.z1) / 2, RZ / 2 + 1.5, RZ / 2 + 1.5, (c.z1 - c.z0) / 2 + .5)) continue; const D = c.D;
    for (let o = 0; o < D.length; o += 14) { const t = D[o + 12], T = TYP[t], dx = D[o] - cam[0], dy = D[o + 1] - cam[1], dz = D[o + 2] - cam[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz), s = D[o + 3]; if (d > Math.min(rad, T[3] * q * (.6 + s * .4)) || shadow && (t === 12 || t === 14 || D[o + 13] < .5)) continue; const kk = shadow ? T[1] || T[0] : d > T[2] * q * s && T[1] ? T[1] : T[0], m = RF.m[kk]; if (!m) continue; if (m.n * 12 >= m.a.length) { const a = new Float32Array(m.a.length * 2); a.set(m.a); m.a = a; } const a = m.a, e = m.n++ * 12; for (let k = 0; k < 12; k++) a[e + k] = D[o + k]; }
    if (!shadow) for (let o = 0; o < c.an.length; o += 4) RF.an.push(c.an[o], c.an[o + 1], c.an[o + 2], c.an[o + 3]);
  }
  for (const g of RF.gross) {
    const d = Math.hypot(g.x - cam[0], g.y - cam[1], g.z - cam[2]); if (d - g.rad > (shadow ? 28 : g.weit ? g.weit * q : 150) || !boxIn(P, g.x, g.y, g.z, g.rad, g.rad, g.rad)) continue; ding(g.klein && (d > g.lod * (small ? .6 : 1) || shadow) ? g.klein : g.k, g.x, g.y, g.z, g.s, g.q, g.c[0], g.c[1], g.c[2], g.ph);
  }
}
Tief.dinge = (vp, P, cam, shadow) => {
  if (RF.state !== 2) return; const gl = G.gl; RF.pass = shadow ? 0 : 1; if (shadow && !R.li) return; if (!shadow) riffZellen(cam); riffStellen(P, cam, shadow); tiereStell(P, cam, shadow); schatzStell(P, cam, shadow); const p = shadow ? R.prog.tdings : R.prog.tding; if (shadow) { gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, vp); if (p.u.uTi) gl.uniform4f(p.u.uTi, Tief.z0, R.time % 7200, 0, 0); bindTex(p, 'uT2', gl.TEXTURE_2D, Tief.tex[1]); } else { commonU(p, vp, cam); tiefU(p); }
  gl.disable(gl.CULL_FACE); dingMalen(p);
};
Tief.klar = (vp, P, v) => { // see-through things: jellyfish, bubbles, dust
  if (RF.state !== 2) return; const gl = G.gl; { quallenStell(P, v.p); const p = R.prog.tding; RF.pass = 2; commonU(p, vp, v.p); tiefU(p); gl.disable(gl.CULL_FACE); dingMalen(p); }
  const p = R.prog.tblase; commonU(p, vp, v.p); tiefU(p); gl.uniform3fv(p.u.uR, v.r); gl.uniform3fv(p.u.uU, v.u); gl.bindVertexArray(RF.bv); gl.uniform4f(p.u.uSn, 1, 13, R.preset === 4 ? .75 : .5, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, R.q.small ? 260 : 700); const B = RF.bl; if (B && B.n) { gl.bindBuffer(gl.ARRAY_BUFFER, RF.bb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, B.a.subarray(0, B.n * 4)); gl.uniform4f(p.u.uSn, 0, 0, 1, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, B.n); } gl.bindVertexArray(null);
};
