// Below the surface: shape of the sea bed, light in the water, the surface seen from below. Loaded when somebody comes near the water with something that can dive.
'use strict';
const Tief = { state: 0, on: false, z0: SEA, tex: null, t: 0, places: [], posts: [], lp: 20000 };
PRESET[4] = { ex: .62, ref: .30, lim: 5.2, fog: [.0205, -1], bloom: .085, grade: [1.04, 1.16, .12], wb: [1.0, 1.0, 1.0], room: [.2, .1, .02, .1], hl: 0 };

// ---------------------------------------------------------------- the bed
const TPROF = [[0, 0], [30, 1.8], [180, 10], [500, 21.5], [1200, 35], [2600, 70], [5000, 116], [9000, 150]]; // depth over the distance to the coast
function tiefP(d) { if (d <= 0) return d * .07; for (let i = 1; i < 8; i++) if (d < TPROF[i][0]) { const a = TPROF[i - 1], b = TPROF[i]; return a[1] + (b[1] - a[1]) * (d - a[0]) / (b[0] - a[0]); } return 150; }
function rectD(x, y, r) { const dx = Math.max(r[0] - x, x - r[2]), dy = Math.max(r[1] - y, y - r[3]); return dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy); }
const TMAP = [-5100, -2036, 3056, 6128], TPORT = [-1150, -1480, 1150, -880], TKAI = [452, -879, 748, -826];
const flanke = d => d < 0 ? .5 : d < 9 ? -d * .4445 : -4 - (d - 9) * .55; // boulders at the edge of an island built by people
function offenZ(x, y) { let d = Insel.on ? 1450 + Math.max(0, rectD(x, y, TMAP)) : rectD(x, y, [-509.6, -520.4, 509.6, 489.6]); if (Math.abs(x) > 5000 || y < -4500) d = Math.min(d, -isleD(x, y)); return SEA - tiefP(d); }
function tiefZ(x, y) {
  if (!cityOut(x, y)) return y < -459.9 ? beachZ(y) : 0; let z;
  if (Insel.on && x > TMAP[0] && x < TMAP[2] && y > TMAP[1] && y < TMAP[3]) { z = terH(x, y); if (x > -2860 && x < -1312 && y > 1050 && y < 2598) return z; const e = Math.min(x - TMAP[0], TMAP[2] - x, y - TMAP[1], TMAP[3] - y); if (e < 300) z = lerp(offenZ(x, y), z, sstep(0, 300, e)); } else z = offenZ(x, y);
  const h = SEA - z; if (h > .4) { // hills, dunes, ridges; the deeper, the larger
    let n = (vnoise(x * .012, y * .012) - .5) * Math.min(6, h * .30) + (vnoise(x * .047 + 7, y * .047) - .5) * Math.min(1.7, h * .11) + (vnoise(x * .0031 + 3, y * .0031) - .5) * Math.min(46, Math.max(0, h - 14) * .8); if (h > 16) { const r = 1 - Math.abs(2 * vnoise(x * .0063 + 11, y * .0063) - 1); n += r * r * r * Math.min(17, (h - 16) * .30); } z = Math.min(z + n, SEA - h * .30);
  }
  if (x > -1260 && x < 1260 && y < -470 && y > -1600) { z = Math.max(z, flanke(rectD(x, y, TPORT)), flanke(Math.hypot(x - SITE.x, y - SITE.y) - SITE.r), flanke(rectD(x, y, [MAR.x0, MAR.y1, MAR.x1, -495]))); const k = rectD(x, y, TKAI); if (k < 14) z = Math.min(z, lerp(-13.5, z, sstep(0, 14, k))); }
  for (const p of Tief.places) { const dx = x - p.x, dy = y - p.y; if (dx > p.r || dx < -p.r || dy > p.r || dy < -p.r) continue; const d = Math.hypot(dx, dy); if (d < p.r) z = p.f(z, d, dx, dy); } return z;
}
// height of the water one can dive into, or undefined
function wasserZ(x, y) { if (Insel.on && x > -2860 && x < -1312 && y > 1050 && y < 2598) return seeZ(x, y) === LAKE ? LAKE : undefined; return tiefZ(x, y) < SEA ? SEA : undefined; }
// what the bed is like: coral reef, sea grass, rock, 0 to 1
const riffK = (x, y) => { const a = (x - 92) / 86, b = (y + 624) / 62, d = Math.hypot(a, b) + (vnoise(x * .03 + 5, y * .03) - .5) * .55; return 1 - sstep(.72, 1.05, d); };
const TA = [0, 0, 0];
function tiefArt(x, y, z) {
  const h = (Insel.on && z > 5 ? LAKE : SEA) - z, see = z > 5; let riff = y > -900 && y < -520 && Math.abs(x) < 260 ? riffK(x, y) : 0; const n = vnoise(x * .0125 + 31, y * .0125 + 9); if (!see && h > 4 && h < 34) riff = Math.max(riff, sstep(.70, .80, n) * sstep(4, 7, h) * sstep(34, 24, h));
  TA[0] = riff; TA[1] = sstep(.50, .64, vnoise(x * .019 + 40, y * .019)) * sstep(1.6, 3.2, h) * sstep(17, 11, h) * (1 - riff); TA[2] = see ? sstep(.45, .7, n) * .5 : sstep(.56, .74, vnoise(x * .0085 + 77, y * .0085)) * sstep(7, 14, h); return TA;
}

// ---------------------------------------------------------------- pictures the shaders look things up in, made on the device
async function tiefBilder() {
  const n = R.q.small ? 256 : 512, N = n * n, air = breath(10), r = rng(1203), mk = p => { const a = new Float32Array(p * p); for (let i = 0; i < a.length; i++) a[i] = r(); return a; };
  const add = (o, p, k) => { const a = mk(p), f = p / n; for (let y = 0; y < n; y++) { const v = y * f, j = Math.floor(v), g0 = v - j, g = g0 * g0 * (3 - 2 * g0), j1 = (j + 1) % p; for (let x = 0; x < n; x++) { const u = x * f, i = Math.floor(u), f0 = u - i, q = f0 * f0 * (3 - 2 * f0), i1 = (i + 1) % p; o[y * n + x] += k * ((a[j * p + i] * (1 - q) + a[j * p + i1] * q) * (1 - g) + (a[j1 * p + i] * (1 - q) + a[j1 * p + i1] * q) * g - .5); } } };
  const sand = new Float32Array(N), wolke = new Float32Array(N); for (const [p, k] of [[8, .5], [16, .34], [32, .24], [64, .18], [128, .14]]) { add(sand, p, k); await air(); } for (const [p, k] of [[4, .9], [8, .5], [16, .28], [32, .16]]) { add(wolke, p, k); await air(); }
  const korn = mk(n);
  // light net: rays fall through a wavy surface and gather on the ground
  const W = [], m = 2, M = n * m, T = 6.28318, net = new Float32Array(N); while (W.length < 40) { const a = Math.round(r() * 24 - 12), b = Math.round(r() * 24 - 12), l = Math.hypot(a, b), p = r() * 6.283, k = .0037 / l; if (l < 3 || l > 12) continue; const q = [0, 1, 2, 3].map(() => new Float32Array(M)); for (let i = 0; i < M; i++) { const u = T * a * i / M + p, v = T * b * i / M; q[0][i] = Math.cos(u); q[1][i] = Math.sin(u); q[2][i] = Math.cos(v) * k; q[3][i] = Math.sin(v) * k; } W.push([a, b, ...q]); }
  for (let y = 0; y < n * m; y++) { const v = y / (n * m); for (let x = 0; x < n * m; x++) { const u = x / (n * m); let gx = 0, gy = 0; for (let k = 0; k < 40; k++) { const w = W[k], c = w[2][x] * w[4][y] - w[3][x] * w[5][y]; gx += w[0] * c; gy += w[1] * c; } const X = (u + gx) * n, Y = (v + gy) * n, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, i0 = (i % n + n) % n, i1 = (i0 + 1) % n, j0 = (j % n + n) % n * n, j1 = (j0 / n + 1) % n * n; net[j0 + i0] += (1 - f) * (1 - g); net[j0 + i1] += f * (1 - g); net[j1 + i0] += (1 - f) * g; net[j1 + i1] += f * g; } if ((y & 7) === 7) await air(); }
  const soft = new Float32Array(N), tmp = new Float32Array(N), q = n >> 5; { for (let y = 0; y < n; y++) { let s = 0; for (let x = -q; x <= q; x++) s += net[y * n + (x + n) % n]; for (let x = 0; x < n; x++) { tmp[y * n + x] = s / (2 * q + 1); s += net[y * n + (x + q + 1) % n] - net[y * n + (x - q + n) % n]; } } for (let x = 0; x < n; x++) { let s = 0; for (let y = -q; y <= q; y++) s += tmp[(y + n) % n * n + x]; for (let y = 0; y < n; y++) { soft[y * n + x] = s / (2 * q + 1); s += tmp[(y + q + 1) % n * n + x] - tmp[(y - q + n) % n * n + x]; } } } await air();
  // cells: distance to the nearest of many points, for coral, rock and rust
  const p = 20, P = new Float32Array(p * p * 2); for (let i = 0; i < P.length; i++) P[i] = r(); const cell = new Float32Array(N); for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) { const u = x / n * p, v = y / n * p, i = Math.floor(u), j = Math.floor(v); let b = 9; for (let e = -1; e <= 1; e++) for (let c = -1; c <= 1; c++) { const o = ((j + e + p) % p * p + (i + c + p) % p) * 2, dx = i + c + P[o] - u, dy = j + e + P[o + 1] - v, d = dx * dx + dy * dy; if (d < b) b = d; } cell[y * n + x] = Math.sqrt(b); } if ((y & 31) === 31) await air(); }
  const A = new Uint8Array(N * 4), B = new Uint8Array(N * 4), c8 = v => v < 0 ? 0 : v > 255 ? 255 : v, k = n / 512; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = y * n + x, xa = y * n + (x + 1) % n, ya = (y + 1) % n * n + x, i = o * 4; A[i] = c8(127.5 + (sand[o] - sand[xa]) * 900 * k); A[i + 1] = c8(127.5 + (sand[o] - sand[ya]) * 900 * k); A[i + 2] = c8(127.5 + sand[o] * 190); A[i + 3] = korn[o] * 255; B[i] = c8(net[o] / (m * m) * 46); B[i + 1] = c8(127.5 + wolke[o] * 150); B[i + 2] = c8(cell[o] * 230); B[i + 3] = c8(soft[o] / (m * m) * 92); }
  const gl = G.gl; Tief.tex = [A, B].map(d => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); texParams(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT, gl.REPEAT, 4); return t; });
}

// ---------------------------------------------------------------- shaders
const S_TIEF = `
uniform sampler2D uT1,uT2; // slope of the sand, height, grain; light net, clouds, cells, soft light net
uniform vec4 uTi; // height of the surface, time, strength of the light net, night
uniform vec3 uKd,uSuT,uSuD,uUp; // loss of light per metre; sun below the surface and its direction; light from above at the surface
float netz(vec2 p){float t=uTi.y;float a=texture(uT2,p+vec2(t*.0105,t*.0070)).r,b=texture(uT2,mat2(.8,.6,-.6,.8)*p*1.17+vec2(-t*.0085,t*.0115)).r;return min(a,b)*7.8+a*b*8.;}
// what arrives at a point below the water: sun with its moving net, light from all sides
vec3 licht(vec3 P,vec3 N,float vis,out vec3 su){float h=max(uTi.x-P.z,0.);vec3 k=exp(-h*uKd);vec2 p=P.xy+uSuD.xy/max(uSuD.z,.2)*h;float c=netz(p*.105);c=mix(1.,c,uTi.z*exp(-h*.048)*min(1.,h*.8)*(.45+1.1*texture(uT2,p*.0117+uTi.y*.002).g)*(1.-.62*smoothstep(8.,42.,length(uCam-P))));su=uSuT*k*c*vis;float up=N.z*.5+.5;return su*max(dot(N,uSuD),0.)/PI+uUp*k*(.16+.84*up*up)/PI;}
`;
const VS_TGRUND = `
layout(location=0) in float aZ;layout(location=1) in vec2 aN;layout(location=2) in vec4 aA;uniform vec4 uGr;uniform mat4 uVP;out vec3 vP,vN;out vec4 vA;
void main(){int n=int(uGr.w),i=gl_VertexID;vP=vec3(uGr.xy+vec2(float(i%n),float(i/n))*uGr.z,aZ);vN=vec3(aN,sqrt(max(.01,1.-dot(aN,aN))));vA=aA;gl_Position=uVP*vec4(vP,1.);}`;
const FS_TGRUND = S_COMMON + S_TIEF + `
in vec3 vP,vN;in vec4 vA;layout(location=0) out vec4 oC;
void main(){vec3 V=uCam-vP;float dist=length(V);V/=dist;vec2 w=vP.xy;vec3 N=normalize(vN);float h=max(uTi.x-vP.z,0.),nr=1.-smoothstep(14.,55.,dist),n2=1.-smoothstep(3.,14.,dist);
  vec4 a=texture(uT1,w*.23),b=texture(uT1,mat2(.6,.8,-.8,.6)*w*.057),c=texture(uT1,w*.91);float cl=texture(uT2,w*.0062).g,cm=texture(uT2,w*.043+.3).g;
  // ripples run across the slope of the waves above, bent and broken by the ground
  float ph=dot(w,vec2(.42,1.))*4.6+(b.z-.5)*9.+(cl-.5)*16.,rp=sin(ph),rk=(1.-smoothstep(16.,30.,h))*smoothstep(.36,.60,cm+.2*(b.z-.5))*smoothstep(.93,.985,N.z);
  vec2 nt=(a.xy-.5)*1.1+(b.xy-.5)*.9+(c.xy-.5)*.7*n2+vec2(.42,1.)*cos(ph)*.30*rk;
  vec3 sand=mix(vec3(.60,.50,.355),vec3(.40,.385,.32),smoothstep(12.,60.,h))*(.74+.36*cm+.20*(a.z-.5))*(1.+.10*rp*rk);sand*=1.+n2*(c.w-.5)*.42;
  float ste=smoothstep(.86,.70,N.z+.16*(b.z-.5)),fe=max(ste,smoothstep(.35,.75,vA.b+.5*(b.z-.5)+.35*(cl-.5)));vec2 wb=w+(b.xy-.5)*3.2+(a.xy-.5)*.7;vec4 ce=texture(uT2,wb*.071),cf=texture(uT2,wb.yx*.19+.5);
  vec3 fels=mix(vec3(.17,.155,.125),vec3(.29,.27,.215),b.z)*(.55+.75*ce.b);fels=mix(fels,vec3(.10,.125,.055),smoothstep(.45,.70,cm+.25*(a.z-.5))*(1.-smoothstep(24.,60.,h))*.8);
  float ri=smoothstep(.25,.70,vA.r+.5*(b.z-.5));vec3 riff=mix(vec3(.30,.235,.17),vec3(.36,.18,.20),smoothstep(.45,.65,cm))*(.62+.55*cf.b*ce.b*1.6)*(.62+.72*a.z);riff=mix(riff,vec3(.20,.22,.09),smoothstep(.52,.72,b.z)*.7);
  float gr=smoothstep(.30,.65,vA.g+.45*(b.z-.5));vec3 wiese=vec3(.085,.115,.040)*(.55+.9*a.z);
  vec3 alb=mix(sand,wiese,gr*.85);alb=mix(alb,riff,ri);alb=mix(alb,fels,fe);nt*=mix(1.,1.7,max(fe,ri));nt+=(cf.xy*0.);vec3 Nm=normalize(N+vec3(nt*nr*.62,0.));
  float ao=mix(1.,.62+.5*ce.b,max(fe,ri)*nr);float vis=sunVis(vP,N,1.);vec3 su;vec3 E=licht(vP,Nm,vis,su)*ao+headE(vP,Nm)/PI*1.4;vec3 L=alb*E;
  oC=vec4(fog(L,vP),1.);}`;
// the surface seen from below, and the open water behind everything. Within a circle straight above one looks out into the sky, further out the surface is a mirror
const FS_TOBER = S_COMMON + S_TIEF + `
in vec2 vQ;uniform vec3 uR,uU,uF;uniform vec4 uBo;layout(location=0) out vec4 oC; // uBo: how the bed below the camera shines, and its height
vec2 welle(vec2 p){float t=uTi.y;vec2 a=texture(uT1,p*.021+vec2(t*.012,t*.006)).xy,b=texture(uT1,mat2(.7,.714,-.714,.7)*p*.055+vec2(-t*.015,t*.011)).xy,c=texture(uT1,p*.17+vec2(t*.03,-t*.024)).xy;return (a-.5)*.75+(b-.5)*.50+(c-.5)*.26;}
void main(){vec2 q=vQ*2.-1.;vec3 d=normalize(uF+uR*q.x+uU*q.y);vec3 W=wasserL(d);gl_FragDepth=.99999;vec3 L=W;float sg=max(dot(d,uSuD),0.);
  if(d.z>.004){float t=(uTi.x-uCam.z)/d.z;vec3 P=uCam+d*t;float nf=1./(1.+t*.022);vec3 N=normalize(vec3(welle(P.xy)*mix(.35,1.,nf),1.));vec3 r=refract(d,-N,1.333);float co=max(dot(d,N),0.),k=1.-1.777*(1.-co*co);vec3 m=reflect(d,-N);
    vec3 Tb=exp(-(uTi.x-uBo.w)/max(-m.z,.05)*uFogP.x*vec3(2.7,1.08,.90)),spi=uBo.rgb*vec3(.44,.60,.66)*Tb+wasserL(m)*1.05*(1.-Tb*.72)+uUp*.012;vec3 L2=spi;if(k>0.){float f0=pow((1.-sqrt(k))/(1.+sqrt(k)),2.),F=mix(1.,.03+.97*pow(1.-sqrt(k),4.5),smoothstep(0.,.05,k));vec3 sk=uTi.w>.5?vec3(.012,.018,.030):pano(normalize(vec3(r.xy,max(r.z,.02))),2.5);float s=max(dot(r,uSun),0.);sk+=uSuT*(pow(s,700.)*26.+pow(s,60.)*1.3+pow(s,8.)*.10);L2=mix(sk*.95,spi,F);}
    vec3 T=exp(-t*uFogP.x*vec3(2.7,1.08,.90));L=L2*T+W*(1.-T);vec4 cp=uVP*vec4(P,1.);if(cp.w>0.)gl_FragDepth=min(cp.z/cp.w*.5+.5,.99999);}
  oC=vec4(L,1.);}`;
// shafts of light: a few looks along the ray at the soft light net above. Laid over what is further away than uSt.x
const VS_TSTRAHL = `uniform float uZ;out vec2 vQ;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vQ=p;gl_Position=vec4(p*2.-1.,uZ,1.);}`;
const FS_TSTRAHL = S_COMMON + S_TIEF + `
in vec2 vQ;uniform vec3 uR,uU,uF;uniform vec4 uSt;layout(location=0) out vec4 oC;
void main(){vec2 q=vQ*2.-1.;vec3 d=normalize(uF+uR*q.x+uU*q.y);float j=.35+.3*ign(gl_FragCoord.xy),s=0.;for(int i=0;i<NS;i++){float t=mix(uSt.x,uSt.y,(float(i)+j)/float(NS));vec3 P=uCam+d*t;float h=uTi.x-P.z;if(h<0.)break;vec2 p=P.xy+uSuD.xy/max(uSuD.z,.2)*h;float a=textureLod(uT2,p*.021+vec2(uTi.y*.0036,uTi.y*.0022),uSt.w).a*2.77,b=textureLod(uT2,p*.0083-vec2(uTi.y*.0014,0.),2.).g;float k=smoothstep(.72,1.85,a)*.60*smoothstep(.20,.86,b);s+=k*exp(-t*uFogP.x*1.1-h*.045)*smoothstep(uSt.x,uSt.x*1.7,t);}
  float g=.50,c=dot(d,uSuD),ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796+.03;oC=vec4(uSuT*exp(-max(uTi.x-uCam.z,0.)*uKd*.35)*vec3(.55,.95,1.)*s*(5./float(NS))*ph*uSt.z,0.);}`;

async function tiefLoad() {
  if (Tief.state) return; Tief.state = 1;
  try {
    await tiefBilder(); if (R.lost) return; const hq = R.defs || fxDefs(), a = program('tgrund', VS_TGRUND, FS_TGRUND, hq); await readyLater(a); const b = program('tober', VS_FULL, FS_TOBER, ['DEPTH .99999']); await readyLater(b); const c = program('tstrahl', VS_TSTRAHL, FS_TSTRAHL, [R.q.small ? 'NS 4' : 'NS 8']); await readyLater(c); if (R.lost) return;
    netzBau(); Object.assign(R.prog, { tgrund: a, tober: b, tstrahl: c }); if (!R.prog.puff) { const p = program('puff', VS_PUFF, FS_PUFF); await readyLater(p); R.prog.puff = p; } Tief.state = 2;
  } catch (e) { console.warn('tief', e); Guard.hit(e, 'Unterwasser'); Tief.state = 3; }
}

// ---------------------------------------------------------------- the net of the bed: it moves with the camera in whole steps, only new rows are worked out
const TN = { n: 0, s: 3.2, ix: null, iy: 0, Z: null, A: null };
function netzBau() {
  const gl = G.gl, n = TN.n = R.q.small ? 81 : 105, ix = new Uint16Array((n - 1) * (n - 1) * 6); TN.s = R.q.small ? 3.8 : 3.4; for (let y = 0, o = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const q = y * n + x; if ((x ^ y) & 1) { ix[o++] = q; ix[o++] = q + 1; ix[o++] = q + n; ix[o++] = q + 1; ix[o++] = q + n + 1; ix[o++] = q + n; } else { ix[o++] = q; ix[o++] = q + 1; ix[o++] = q + n + 1; ix[o++] = q; ix[o++] = q + n + 1; ix[o++] = q + n; } }
  TN.Z = new Float32Array(n * n); TN.Z2 = new Float32Array(n * n); TN.A = new Uint8Array(n * n * 3); TN.A2 = new Uint8Array(n * n * 3); TN.b = new ArrayBuffer(n * n * 12); TN.f = new Float32Array(TN.b); TN.h = new Int16Array(TN.b); TN.u = new Uint8Array(TN.b); TN.v = gl.createVertexArray(); gl.bindVertexArray(TN.v); TN.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, TN.vb); gl.bufferData(gl.ARRAY_BUFFER, TN.b.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 1, gl.FLOAT, false, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.SHORT, true, 12, 4); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 12, 8); const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null); TN.c = ix.length; TN.ix = null;
}
function netzHin(cam) { // brings the net to the camera
  const n = TN.n, s = TN.s, h = (n - 1) / 2, ix = Math.round(cam[0] / s / 4) * 4 - h, iy = Math.round(cam[1] / s / 4) * 4 - h; if (TN.ix === ix && TN.iy === iy && TN.on === Insel.on) return; const dx = TN.ix === null || TN.on !== Insel.on ? n : ix - TN.ix, dy = iy - TN.iy, Z = TN.Z2, A = TN.A2, Z0 = TN.Z, A0 = TN.A;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = y * n + x, a = x + dx, b = y + dy; if (a >= 0 && a < n && b >= 0 && b < n) { const q = b * n + a; Z[o] = Z0[q]; A[o * 3] = A0[q * 3]; A[o * 3 + 1] = A0[q * 3 + 1]; A[o * 3 + 2] = A0[q * 3 + 2]; } else { const X = (ix + x) * s, Y = (iy + y) * s, z = Z[o] = tiefZ(X, Y), k = tiefArt(X, Y, z); A[o * 3] = k[0] * 255; A[o * 3 + 1] = k[1] * 255; A[o * 3 + 2] = k[2] * 255; } }
  TN.Z = Z; TN.Z2 = Z0; TN.A = A; TN.A2 = A0; TN.ix = ix; TN.iy = iy; TN.on = Insel.on;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = y * n + x, xa = Math.max(0, x - 1), xb = Math.min(n - 1, x + 1), ya = Math.max(0, y - 1), yb = Math.min(n - 1, y + 1), gx = (Z[y * n + xb] - Z[y * n + xa]) / ((xb - xa) * s), gy = (Z[yb * n + x] - Z[ya * n + x]) / ((yb - ya) * s), l = 1 / Math.sqrt(1 + gx * gx + gy * gy); TN.f[o * 3] = Z[o]; TN.h[o * 6 + 2] = -gx * l * 32767; TN.h[o * 6 + 3] = -gy * l * 32767; TN.u[o * 12 + 8] = A[o * 3]; TN.u[o * 12 + 9] = A[o * 3 + 1]; TN.u[o * 12 + 10] = A[o * 3 + 2]; TN.u[o * 12 + 11] = 255; }
  const gl = G.gl; gl.bindBuffer(gl.ARRAY_BUFFER, TN.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, TN.b);
}
// height of the drawn bed: the same triangles as in the picture where the net lies, the formula elsewhere
function bodenZ(x, y) {
  if (!TN.v || TN.ix === null) return tiefZ(x, y); const n = TN.n, u = x / TN.s - TN.ix, v = y / TN.s - TN.iy, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1 || TN.on !== Insel.on) return tiefZ(x, y); const Z = TN.Z, o = j * n + i, a = Z[o], b = Z[o + 1], c = Z[o + n], d = Z[o + n + 1], f = u - i, g = v - j; if ((i ^ j) & 1) return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g); return f > g ? a + (b - a) * f + (d - b) * g : a + (d - c) * f + (c - a) * g;
}

// ---------------------------------------------------------------- one picture below the water
const TL = [ // evening, noon, night: colour the water scatters back from above and from below, for full light
  { up: [.030, .115, .130], ab: [.0035, .024, .036], net: 1.0, s: .78 }, { up: [.030, .150, .175], ab: [.0045, .036, .056], net: 1.0, s: .62 }, { up: [.010, .052, .092], ab: [.0014, .010, .024], net: .55, s: .35 }
];
function wasserLicht(z) { // light of the scene for an eye at height z; the values of the city are kept and put back afterwards
  const i = Tief.keep.preset, K = Tief.keep, q = TL[i] || TL[0], h = Math.max(0, Tief.z0 - z), kd = [.115, .036, .029], t = kd.map(k => Math.exp(-h * k)), day = K.li.sunE[0] > 0, su = day ? K.li.sunE : [.30, .42, .62], sd = day && K.sun[2] > .02 ? K.sun : norm3([.35, -.45, .82]), l = Math.sqrt(1 - sd[2] * sd[2]) / 1.333, wz = Math.sqrt(1 - l * l), n = Math.hypot(sd[0], sd[1]) || 1, d = [sd[0] / n * l, sd[1] / n * l, wz], tr = sd[2] / wz * (1 - Math.pow(1 - sd[2], 5) * .9), sun = su.map(v => v * tr);
  const sh = K.li.sh, up = [0, 1, 2].map(k => Math.max(.004, sh[k] * .282 + sh[6 + k] * .4886 + sh[18 + k] * .6308) * Math.PI * .9 + sun[k] * wz * .22), E = [0, 1, 2].map(k => up[k] + sun[k] * wz), m = (E[0] * .2 + E[1] * .5 + E[2] * .3), W = (c, x) => c.map((v, k) => v * (E[k] * .35 + m * .65) * Math.pow(t[k], x) * .42);
  return { sun, d, up, kd, t, oben: W(q.up, .80), unten: W(q.ab, 1.15), net: q.net, s: q.s, night: day ? 0 : 1 };
}
const nase3 = v => ({ f: v.f, r: v.r, u: v.u });
function tiefU(P) { // what the programs of the deep need besides the usual
  const gl = G.gl, u = P.u, L = Tief.li; bindTex(P, 'uT1', gl.TEXTURE_2D, Tief.tex[0]); bindTex(P, 'uT2', gl.TEXTURE_2D, Tief.tex[1]); if (u.uTi) gl.uniform4f(u.uTi, Tief.z0, R.time % 7200, L.net, L.night); if (u.uKd) gl.uniform3fv(u.uKd, L.kd); if (u.uSuT) gl.uniform3fv(u.uSuT, L.sun); if (u.uSuD) gl.uniform3fv(u.uSuD, L.d); if (u.uUp) gl.uniform3fv(u.uUp, L.up);
}
function tiefSchatten(v, wer) { // shadow of the vehicle and of things nearby on the bed
  const gl = G.gl, l = Tief.li.d, r = norm3(cross3([0, 1, 0], l)), u = cross3(l, r), E = 34, st = 4, c = wer || add3(v.p, norm3([v.f[0], v.f[1], 0]), 14), q = a => Math.round(dot3(c, a) / st) * st, o = [0, 1, 2].map(i => r[i] * q(r) + u[i] * q(u) + l[i] * q(l)), vp = M4.mul(M4.ortho(E, E, -90, 90), M4.view(o, r, u, [-l[0], -l[1], -l[2]])), P = frustum(vp), N = R.q.shadow; R.shM = vp;
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.shD.f); gl.viewport(0, 0, N, N); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); gl.disable(gl.CULL_FACE); clearQ(); tiefQueue(P, c, true); flushQ(); const p = R.prog.shProp; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, vp); bindTex(p, 'uLA', gl.TEXTURE_2D, R.LA); drawQueue(p, 0); if (Tief.dinge) Tief.dinge(vp, P, c, true); gl.disable(gl.POLYGON_OFFSET_FILL);
}
function tiefQueue(P, cam, shadow) { // vehicles and everything else made of the usual meshes
  const own = S.car; if (own && own.model && (S.cam || shadow) && S.mode === 'fly') queueCar(own, 0); for (const c of Net.cars) { if (!(c.fly < SEA + 1)) continue; const d = Math.hypot(c.x - cam[0], c.y - cam[1], c.fly - cam[2]); if (d < 170) queueCar(c, d < 14 ? 0 : d < 50 ? 1 : 2); } for (const c of Cars.list) if (c !== own && c.taucht && c.model) { const d = Math.hypot(c.x - cam[0], c.y - cam[1]); if (d < 170) queueCar(c, d < 14 ? 0 : d < 50 ? 1 : 2); }
  if (Tief.queue) Tief.queue(P, cam, shadow);
}
function oberDraw(vp, cam, f, r, u, tx, ty) { const gl = G.gl, p = R.prog.tober; commonU(p, vp, cam); tiefU(p); { const L = Tief.li, z = bodenZ(cam[0], cam[1]), h = Math.max(0, Tief.z0 - z); gl.uniform4f(p.u.uBo, ...[.50, .42, .30].map((a, k) => a * Math.exp(-h * L.kd[k]) * (L.up[k] + L.sun[k] * L.d[2]) / Math.PI), z); } gl.uniform3f(p.u.uF, f[0], f[1], f[2]); gl.uniform3f(p.u.uR, r[0] * tx, r[1] * tx, r[2] * tx); gl.uniform3f(p.u.uU, u[0] * ty, u[1] * ty, u[2] * ty); gl.bindVertexArray(R.fvao); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); } // hides what stands above the surface, but leaves no depth behind, so that the shafts of light reach up to it
function grundDraw(vp, cam) { const gl = G.gl, p = R.prog.tgrund; commonU(p, vp, cam); tiefU(p); gl.uniform4f(p.u.uGr, TN.ix * TN.s, TN.iy * TN.s, TN.s, TN.n); gl.enable(gl.CULL_FACE); gl.bindVertexArray(TN.v); gl.drawElements(gl.TRIANGLES, TN.c, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE); R.stats.draws++; R.stats.tris += TN.c / 3; }
const tiefUnter = p => { if (Tief.state !== 2 || R.space || p[2] > 40) return false; const z = p[2] > 5 ? LAKE : SEA; if (p[2] >= z + .4 || p[2] > 5 && seeZ(p[0], p[1]) !== LAKE) return false; Tief.z0 = z; return p[2] < z + swell(p[0], p[1]) * (z === SEA ? 1 : .3) - .02 && tiefZ(p[0], p[1]) < z - .2; }; // is the eye below the surface?
function renderTief(v, hooks, dt) {
  const gl = G.gl, w = R.w, h = R.h, asp = w / h, ty = Math.tan(v.fovy / 2), tx = ty * asp, K = Tief.keep = { preset: R.preset, li: R.li, sun: R.sun, fogA: R.fogA, fogS: R.fogS, street: R.street, wet: R.wet, L: R.L, hl: R.hl }; Tief.on = true; R.stats.draws = 0; R.stats.tris = 0; R.pix = 2 * ty / h; R.frame++; R.v = v; const L = Tief.li = wasserLicht(v.p[2]), glows = hooks.glows ? tiefGlows(v) : null; netzHin(v.p);
  try {
    R.preset = 4; R.wet = 0; R.sun = L.d; R.li = { ...K.li, sunE: L.sun.map((q, k) => q * L.t[k]), sh: shFlat(L.up.map((q, k) => q * L.t[k] / Math.PI * .95), L.up.map((q, k) => q * L.t[k] / Math.PI * .16)), gnd: 0, fac: 1 }; R.L = { ...K.L, gnd: R.black }; R.fogA = L.unten; R.fogS = L.oben; R.street = L.unten; R.shKey = ''; const me = S.car ? [S.car.x, S.car.y, (S.car.z || 0) + (S.car.fly || 0) + .6] : null;
    { const n = R.q.cube, todo = R.cubeInit || R.q.small ? 1 : 6; for (let k = 0; k < todo; k++) { const [f, r, u] = FACES[R.cface], b = 1 - R.ci, sp = R.pix; R.pix = 2 / n; gl.bindFramebuffer(gl.FRAMEBUFFER, R.cf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + R.cface, R.cube[b], 0); gl.viewport(0, 0, n, n); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); const p = me || v.p, vp = M4.mul(M4.persp(Math.PI / 2, 1, .4, 400), M4.view(p, r, u, f)); grundDraw(vp, p); oberDraw(vp, p, f, r, u, 1, 1); R.pix = sp; R.cface++; if (R.cface === 6) { R.cface = 0; gl.bindTexture(gl.TEXTURE_CUBE_MAP, R.cube[b]); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); R.ci = b; } } R.cubeInit = true; }
    tiefSchatten(v, me); if (hooks.cockpit) hooks.cockpit(v, asp, 2); filmStart(); const vp = M4.mul(M4.persp(v.fovy, asp, .12, R.farZ = 900), M4.view(v.p, v.r, v.u, v.f)), P = frustum(vp); R.vp = vp;
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.ms ? R.ms.f : R.hdr.f); gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); if (hooks.cockpit) { gl.depthRange(0, .02); hooks.cockpit(v, asp, 0); gl.depthRange(.02, 1); }
    clearQ(); tiefQueue(P, v.p, false); flushQ(); const all = Q.list, p = R.prog.prop; commonU(p, vp, v.p); gl.uniform1f(p.u.uIn, 0); gl.disable(gl.CULL_FACE); drawQueue(p, 0); if ((Net.men.length || Men.drivers && Men.drivers.length) && R.drawMen) R.drawMen(R.prog.man, vp, P, v.p, false); if (Tief.dinge) Tief.dinge(vp, P, v.p, false); grundDraw(vp, v.p); oberDraw(vp, v.p, v.f, v.r, v.u, tx, ty);
    gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE); { const s = R.prog.tstrahl; commonU(s, vp, v.p); tiefU(s); gl.uniform3f(s.u.uF, v.f[0], v.f[1], v.f[2]); gl.uniform3f(s.u.uR, v.r[0] * tx, v.r[1] * tx, v.r[2] * tx); gl.uniform3f(s.u.uU, v.u[0] * ty, v.u[1] * ty, v.u[2] * ty); gl.bindVertexArray(R.fvao); const inn = RF.felder.length ? lerp(.16, 1, sstep(1.4, 4.5, feldD(v.p[0], v.p[1], v.p[2]))) : 1, zb = d => (.12 + 900) / (900 - .12) - 2 * .12 * 900 / (900 - .12) / d; for (const [a, b, d, k, l] of [[1.8, 9, 5, .26, 2], [6, 20, 12, .34, 2.6], [14, 38, 25, .34, 3.4], [27, 64, 44, .34, 3.8]]) { gl.uniform1f(s.u.uZ, zb(d)); gl.uniform4f(s.u.uSt, a, b, L.s * k * inn, l - (R.q.small ? 1 : 0)); gl.drawArrays(gl.TRIANGLES, 0, 3); } }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const pg = R.prog.glass; commonU(pg, vp, v.p); gl.uniform1f(pg.u.uIn, 0); Q.list = all; drawQueue(pg, 1); if (Tief.klar) Tief.klar(vp, P, v); if (Sp.puffs.length) { puffDraw(vp, v); gl.enable(gl.BLEND); gl.depthMask(false); }
    if (glows && glows.length) { const q = R.prog.glow; gl.useProgram(q.p); gl.uniformMatrix4fv(q.u.uVP, false, vp); gl.uniform3fv(q.u.uR, v.r); gl.uniform3fv(q.u.uU, v.u); gl.bindVertexArray(R.gvao); gl.bindBuffer(gl.ARRAY_BUFFER, R.gb); gl.bufferData(gl.ARRAY_BUFFER, glows, gl.STREAM_DRAW); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, glows.length / 8); }
    if (hooks.cockpit) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.depthRange(0, .02); hooks.cockpit(v, asp, 1); gl.depthRange(0, 1); } frameEnd(dt, null, !!hooks.cockpit, v);
  } finally { R.jit = null; Object.assign(R, K); }
}
function tiefGlows(v) { let n = 0; const add = (x, y, z, r, c, flat) => { if (n >= 400) return; GL.set([x, y, z, r, c[0], c[1], c[2], flat ? +flat : 0], n * 8); n++; }; const c = S.car; if (c && c.model && S.cam && c.boost > .02) { if (c.model === 'm4') bikeGlow(add, v.p); else flame(c, c.boost * .7, add); } for (const q of Net.cars) if (q.fly < SEA && q.boost > .02 && q.model !== 'm4') flame(q, q.boost * .7, add); if (Tief.glow) Tief.glow(add, v.p); return GL.subarray(0, n * 8); }
