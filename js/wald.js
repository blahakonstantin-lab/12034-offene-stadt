// The woods: every tree has its place by arithmetic, near ones are built from twigs, far ones are pictures from the right side and height, very far ones melt into the ground.
'use strict';
const WC = 128, WG = 20, WCAP = WG * WG + 60, WB = 4; // squares of 128 m, 20 x 20 places in each, 4 x 4 drawers to find trees again
const Wald = { state: 0, on: false, cell: new Map(), free: [], size: null, near: [], q: null, vao: null, n: 0 };
const FORST = { // [from, to] where trees become pictures and where the pictures melt away, for the four levels
  mini: { near: 34, lod: 12, wald: [320, 520] }, low: { near: 46, lod: 17, wald: [480, 760] }, mid: { near: 66, lod: 24, wald: [900, 1350] }, high: { near: 82, lod: 30, wald: [1300, 1900] }
};
const S_BAUM = S_LAND + `
vec3 baumL(vec3 alb,vec3 N,float ao,float leaf,vec3 P,vec3 V,vec4 L,float wood,float hf,float vis){float nl=dot(N,uSun);float w=leaf*.35;float d=max((nl+w)/(1.+w),0.);vec3 E=shE(N)*L.a*ao*(1.-.45*wood*(1.-hf))+uSunE*d*vis/PI*mix(.6,1.,ao)+headE(P,N);vec3 c=alb*E;
  float t=pow(sat(dot(-V,uSun)*.5+.5),3.)*leaf;c+=alb*vec3(1.25,1.30,.55)*uSunE*vis*t*(.10+.20*max(-nl,0.))*ao;return c;}
`;
const VS_WALD = `
layout(location=0) in vec2 aQ;layout(location=1) in vec4 aT;layout(location=2) in vec4 aK;uniform mat4 uVP;uniform vec3 uCam;uniform vec4 uWM[8];uniform vec3 uWd;uniform vec4 uLO;uniform sampler2D uLN,uLS;out vec2 vU;out vec3 vP,vR,vO,vF;flat out vec4 vI;flat out vec4 vL;
void main(){vec3 d=aT.xyz-uCam;float dist=length(d),h=length(d.xy)+1e-3;float fade=1.-smoothstep(uLO.x,uLO.y,dist);if(dist<uWd.x||fade<.02){gl_Position=vec4(2.,2.,2.,1.);return;}
  int sp=int(aK.x+.5);vec2 wh=uWM[sp].xy*aT.w*vec2(1.,mix(.35,1.,fade));float el=atan(-d.z-wh.y*.5,h)*57.29578;int e=el<14.?0:el<37.?1:el<63.?2:3;float ea=(e==0?4.:e==1?26.:e==2?50.:78.)*.0174533,hw=wh.x*.5;vec3 f=d/dist;if(e==0&&el<14.)f=normalize(vec3(d.xy/h,-.0699));vec3 r=normalize(vec3(-f.y,f.x,0.))*-1.,u=cross(r,f);
  float az=aK.y*4./256.;int a=int(az)&1;float mir=az>=2.?-1.:1.;float y=mix(-hw*sin(ea),wh.y*cos(ea)+hw*sin(ea),aQ.y);vec3 p=aT.xyz+r*aQ.x*hw+u*y;float t=(hw*cos(ea)+.3)/dist;vP=uCam+(p-uCam)*(1.-min(t,.5));
  vU=vec2((float(e*2+a)+.5+aQ.x*mir*.496)/8.,(float(sp)+.004+aQ.y*.992)/8.);vR=r*mir;vO=u;vF=-f;vec2 lu=(aT.xy+vec2(5122.,2050.))/8192.;vL=textureLod(uLN,lu,0.);vL.r=textureLod(uLS,lu,2.).g;vL.g=aT.z;vI=vec4(aK.z/255.,wh.y,float(sp),dist);gl_Position=uVP*vec4(vP,1.);}`;
const FS_WALD = S_COMMON + S_BAUM + `
in vec2 vU;in vec3 vP,vR,vO,vF;flat in vec4 vI;flat in vec4 vL;uniform sampler2D uWI,uWN;layout(location=0) out vec4 oC;
void main(){vec4 A=texture(uWI,vU);vec2 tz=vec2(textureSize(uWI,0)),dx=dFdx(vU)*tz,dy=dFdy(vU)*tz;float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));float al=A.a*(1.+min(.32*lod,1.1));float w=max(fwidth(al),.08);al=clamp((al-.42)/w+.5,0.,1.);
#ifdef A2C
  if(al<.03)discard;
#else
  if(al<.5)discard;
#endif
  vec3 n=texture(uWN,vU).xyz*2.-1.,N=normalize(vR*n.x+vO*n.y+vF*max(n.z,.05)),V=normalize(uCam-vP);float hf=sat((vP.z-vL.g)/vI.y),tint=vI.x;vec3 alb=A.rgb*A.rgb*(.78+.44*tint)*mix(vec3(1.),vec3(1.14,1.02,.80),sat(tint*2.2-1.1));
  float vis=0.;if(uMisc.w>=0.&&uSunE.x>0.){float z=vP.z-vL.g;vis=smoothstep(3.,-3.,(vL.b-.5)*63.75-z);vec2 su=normalize(uSun.xy+1e-5)*13.;float s=texture(uLS,luv(vP.xy+su)).g;vis*=mix(1.,smoothstep(.15,.85,hf+.10),smoothstep(.2,.6,s)*(1.-.6*uSun.z));
#ifdef FX
    if(uFx.w>0.)vis*=cloudS(vP.xy);
#endif
  }
  vec3 c=baumL(alb,N,1.,.75,vP,V,vL,vL.r,hf,vis);oC=vec4(fog(c,vP),al);}`;
const VS_BAUM = S_NB + `
layout(location=0) in vec4 aPn;layout(location=2) in vec4 aMu;layout(location=4) in vec4 iT;layout(location=5) in vec4 iK;uniform mat4 uVP;uniform float uS;uniform vec4 uMisc;uniform vec2 uWind;
out vec3 vP,vN;out vec2 vU;out float vA,vH;flat out float vT,vC,vG;
vec3 un(vec2 e){vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}
void main(){vec3 aP=aPn.xyz;vec2 aN=nb(aPn.w);vec4 m4=floor(aMu*255.+.5);vec2 aM=m4.xy,aUV=m4.zw;vec3 p=aP*uS*iT.w,n=un(aN);float t=uMisc.x,k=p.z*p.z*.00016*uWind.x;int m=int(aM.y+.5);p.xy+=vec2(sin(t*1.1+iT.x*.11+iT.y*.07),cos(t*.9+iT.y*.13))*k;if(m!=7){float a=sin(t*2.6+iT.x+p.x*1.3+p.z)+.5*sin(t*5.3+p.y*2.1+iT.y);p+=vec3(a,a*.7,-a*.5)*.022*uWind.x*(aUV.y*.0027+.3);}
  vec2 c=iK.xy;vP=iT.xyz+vec3(c.x*p.x-c.y*p.y,c.y*p.x+c.x*p.y,p.z);vN=vec3(c.x*n.x-c.y*n.y,c.y*n.x+c.x*n.y,n.z);vU=(vec2(float(m&3),float(m>>2))+clamp(aUV/255.,.006,.994))*vec2(.25,.5);vA=aM.x/255.;vT=float(m);vC=iK.z;vH=p.z;vG=iT.z;gl_Position=uVP*vec4(vP,1.);}`;
const FS_BAUM = S_COMMON + S_BAUM + `
in vec3 vP,vN;in vec2 vU;in float vA,vH;flat in float vT,vC,vG;uniform sampler2D uWA,uWB;layout(location=0) out vec4 oC;
void main(){vec4 A=texture(uWA,vU);bool bark=vT>6.5;vec2 tz=vec2(textureSize(uWA,0)),dx=dFdx(vU)*tz,dy=dFdy(vU)*tz;float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));float al=bark?1.:A.a*(1.+min(.42*lod,1.6));if(!bark){float w=max(fwidth(al),.08);al=clamp((al-.42)/w+.5,0.,1.);}
#ifdef A2C
  if(al<.03)discard;
#else
  if(al<.5)discard;
#endif
  vec3 V=normalize(uCam-vP),N=normalize(vN),n=texture(uWB,vU).xyz*2.-1.;vec3 p1=dFdx(vP),p2=dFdy(vP);vec2 u1=dFdx(vU),u2=dFdy(vU);vec3 T=normalize(p1*u2.y-p2*u1.y+1e-6),B=normalize(p2*u1.x-p1*u2.x+1e-6);N=normalize(N+(T*n.x+B*n.y)*(bark?.9:.45));if(bark&&dot(N,V)<0.)N=normalize(N+V*(.05-dot(N,V)));
  vec3 alb=A.rgb*A.rgb*(bark?.8+.4*vC:(.78+.44*vC));if(!bark)alb*=mix(vec3(1.),vec3(1.14,1.02,.80),sat(vC*2.2-1.1));vec4 L=texture(uLN,luv(vP.xy));float S=texture(uLS,luv(vP.xy)).g;float tv=smoothstep(2.,-2.,(L.b-.5)*63.75-vH),vis=uMisc.w>=0.&&uSunE.x>0.?tv*sunVis(vP,normalize(vN*.5+uSun*.5),1.):0.;
  float ao=vA*(bark?mix(.55,1.,smoothstep(0.,1.4,vH)):1.);vec3 c=baumL(alb,N,ao,bark?0.:.8,vP,V,L,S,sat(vH/12.),vis);if(!bark)c+=sunSpec(N,V,.55,vec3(.03))*uSunE*vis*.5*ao;oC=vec4(fog(c,vP),al);}`;
const FS_SHB = `in vec2 vU;flat in float vT;uniform sampler2D uWA;void main(){if(vT<6.5&&texture(uWA,vU,-1.).a<.36)discard;}`;

// ---------------------------------------------------------------- what stands where
const wh1 = (i, j, k) => { let h = Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
function densAt(x, y, k) { const n = 512, u = clamp((x - LX0) / 16 - .5, 0, n - 1.01), v = clamp((y - LY0) / 16 - .5, 0, n - 1.01), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = (j * n + i) * 2 + (k || 0), D = Insel.dens; return ((D[o] * (1 - a) + D[o + 2] * a) * (1 - b) + (D[o + n * 2] * (1 - a) + D[o + n * 2 + 2] * a) * b) / 255; }
function waldArt(z, x, y, h, edge) { // kind of tree for a place: stands of one kind, mixed at their borders
  const c = nv2(x * .0045 + 31, y * .0045 + 7), d = nv2(x * .013 + 3, y * .013 - 5) * .35 + c; if (h > .93 || edge && h > .72) return 7;
  if (z < 24) { const s = terH(x + 170, y) < SEA || terH(x - 170, y) < SEA || terH(x, y + 170) < SEA || terH(x, y - 170) < SEA; if (s) return h < .52 ? 4 : h < .70 ? 1 : h < .80 ? 6 : 7; }
  if (z > 290) return h < .80 ? 0 : 1; const up = sstep(60, 250, z) * .55 + (d - .62) * .9; return h < up ? (h * 7.3 % 1 < .8 ? 0 : 1) : h < up + (1 - up) * .60 ? 2 : h < up + (1 - up) * .86 ? 3 : 1;
}
function waldCell(ci, cj) {
  const F = new Float32Array(WCAP * 5), B = new Uint8Array(F.buffer), at = new Uint16Array(WB * WB + 1), st = WC / WG, x0 = LX0 + ci * WC, y0 = LY0 + cj * WC, m = WG / WB; let n = 0;
  const put = (x, y, z, s, k, h) => { if (n >= WCAP) return; F[n * 5] = x; F[n * 5 + 1] = y; F[n * 5 + 2] = z; F[n * 5 + 3] = s; B[n * 20 + 16] = k; B[n * 20 + 17] = h * 255; B[n * 20 + 18] = (h * 37.7 % 1) * 255; n++; };
  for (let bj = 0; bj < WB; bj++) for (let bi = 0; bi < WB; bi++) {
    at[bj * WB + bi] = n; for (let j = bj * m; j < bj * m + m; j++) for (let i = bi * m; i < bi * m + m; i++) {
      const gi = ci * WG + i, gj = cj * WG + j, x = x0 + (i + .12 + .76 * wh1(gi, gj, 1)) * st, y = y0 + (j + .12 + .76 * wh1(gi, gj, 2)) * st, d = densAt(x, y); if (d < .12) continue; const h = wh1(gi, gj, 3); if (h > sstep(.10, .62, d)) continue; if (!cityOut(x, y) || roadAt(x, y, 4.2) || bauAt(x, y, 3.4) || ltAuf(x, y, 5)) continue; const z = terH(x, y); if (z < SEA + 1.2 || z < LAKE + .8 && z > 20 && x > -2840 && x < -1370 && y > 1070 && y < 2070) continue; const g = wh1(gi, gj, 4), k = waldArt(z, x, y, g, d < .42), big = wh1(gi, gj, 5), al = 1 - .45 * sstep(360, 480, z); put(x, y, z - .15, (k === 7 ? .7 + .8 * big : .66 + .52 * big) * (k === 7 ? 1 : al), k, wh1(gi, gj, 6));
    }
    if (Insel.solo) for (const q of Insel.solo) if (q[0] >= x0 + bi * 32 && q[0] < x0 + bi * 32 + 32 && q[1] >= y0 + bj * 32 && q[1] < y0 + bj * 32 + 32) put(q[0], q[1], terH(q[0], q[1]) - .1, q[3], q[2], wh1(Math.round(q[0]), Math.round(q[1]), 6));
  } at[WB * WB] = n; return { F: F.slice(0, n * 5), n, at, x0, y0, z0: 0, z1: 0 };
}
// drawer of the trees around a point, for bumping into them
function treesNear(x, y, r, f) { if (!Wald.on) return; const s = WC / WB, i0 = Math.floor((x - r - LX0) / s), i1 = Math.floor((x + r - LX0) / s), j0 = Math.floor((y - r - LY0) / s), j1 = Math.floor((y + r - LY0) / s); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const ci = Math.floor(i / WB), cj = Math.floor(j / WB); if (ci < 0 || cj < 0 || ci >= LS / WC || cj >= LS / WC) continue; const c = cellGet(ci, cj), b = (j - cj * WB) * WB + i - ci * WB; for (let k = c.at[b]; k < c.at[b + 1]; k++) f(c.F, k * 5, c); } }
const STAMM = [.30, .27, .34, .17, .33, .22, .17, 0]; // thickness of the trunks
function cellGet(ci, cj) { const key = cj * 64 + ci; let c = Wald.cell.get(key); if (!c) { c = waldCell(ci, cj); c.key = key; let a = 1e9, b = -1e9; for (let k = 0; k < c.n; k++) { a = Math.min(a, c.F[k * 5 + 2]); b = Math.max(b, c.F[k * 5 + 2]); } c.z0 = a; c.z1 = b; c.slot = -1; Wald.cell.set(key, c); } c.used = R.frame; return c; }

async function waldLoad() {
  if (Wald.state || !Insel.on) return; Wald.state = 1;
  try {
    const [J, b] = await loadPack('a/wald.json'), gl = G.gl, base = R.q.small ? 'a/s/' : 'a/'; if (R.lost) return; Wald.size = J.size; Wald.mesh = {}; const [vbo, ibo] = splitPack(b, Object.values(J.mesh), 12); Wald.ib = gl.createBuffer(); for (const k in J.mesh) { const m = J.mesh[k], v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); for (const [i, t, o] of [[0, gl.SHORT, 0], [2, gl.UNSIGNED_BYTE, 8]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, t, true, 12, m.v + o); } for (let i = 4; i < 6; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bindVertexArray(null); Wald.mesh[k] = { v, i: m.i, c: m.c, s: m.s }; }
    for (const [k, f, an] of [['tA', 'wa', 4], ['tB', 'wb', 0], ['tI', 'wi', 0], ['tN', 'wn', 0]]) { const im = await loadImage(base + f + '.webp'); Wald[k] = tex2D(im, { mip: true, aniso: an }); freeImage(im); await rest(); if (R.lost) return; }
    const d = (R.defs || fxDefs()).concat(R.q.msaa ? ['A2C'] : []), p = [program('wald', VS_WALD, FS_WALD, d), program('baum', VS_BAUM, FS_BAUM, d), program('shBaum', VS_BAUM, FS_SHB)]; for (const q of p) { await readyLater(q); if (R.lost) return; }
    const F = Wald.F = FORST[R.q.id] || FORST.mid; R.q.wald = F.wald; const slots = Wald.slots = Math.ceil(3.3 * Math.pow((F.wald[1] + 100) / WC, 2)) + 24; Wald.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, Wald.vb); gl.bufferData(gl.ARRAY_BUFFER, slots * WCAP * 20, gl.DYNAMIC_DRAW); for (let i = slots - 1; i >= 0; i--) Wald.free.push(i);
    Wald.vao = gl.createVertexArray(); gl.bindVertexArray(Wald.vao); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); for (let i = 1; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
    R.prog.wald = p[0]; R.prog.baum = p[1]; R.prog.shBaum = p[2]; Wald.on = true; Wald.state = 2; R.shKey = ''; R.cubeInit = false;
  } catch (e) { console.warn('Wald', e); Wald.state = 3; }
}
// squares around the camera get their trees, a few per picture
function waldFill(cam) {
  const far = R.q.wald[1] + 60, ci = (cam[0] - LX0) / WC, cj = (cam[1] - LY0) / WC, r = Math.ceil(far / WC), L = Wald.list = []; let made = 0, gl = G.gl; const jump = Wald.at && Math.hypot(cam[0] - Wald.at[0], cam[1] - Wald.at[1]) > 260; Wald.at = [cam[0], cam[1]]; if (jump) Wald.rush = 24; const lim = !Wald.warm ? 1e9 : Wald.rush > 0 ? (Wald.rush--, 60) : 5, sure = jump ? 700 : 160; // after a jump the forest near by stands at once, the rest within a moment
  for (let j = Math.max(0, Math.floor(cj) - r); j <= Math.min(63, Math.floor(cj) + r); j++) for (let i = Math.max(0, Math.floor(ci) - r); i <= Math.min(63, Math.floor(ci) + r); i++) {
    const dx = Math.max(0, Math.abs(cam[0] - LX0 - (i + .5) * WC) - WC / 2), dy = Math.max(0, Math.abs(cam[1] - LY0 - (j + .5) * WC) - WC / 2), d = Math.hypot(dx, dy); if (d > far) continue; const key = j * 64 + i; let c = Wald.cell.get(key); if (!c || c.n && c.slot < 0) { if (made >= lim && d > sure) { continue; } made++; c = cellGet(i, j); if (c.n) { if (!Wald.free.length) waldDrop(cam); if (Wald.free.length) { c.slot = Wald.free.pop(); gl.bindBuffer(gl.ARRAY_BUFFER, Wald.vb); gl.bufferSubData(gl.ARRAY_BUFFER, c.slot * WCAP * 20, c.F); } } } c.used = R.frame; if (c.n) { c.d = d; L.push(c); }
  } Wald.warm = true; if (Wald.cell.size > Wald.slots * 1.6) waldDrop(cam);
}
function waldDrop(cam) { const a = [...Wald.cell.values()].filter(c => c.used < R.frame).sort((p, q) => Math.hypot(q.x0 - cam[0], q.y0 - cam[1]) - Math.hypot(p.x0 - cam[0], p.y0 - cam[1])).slice(0, 40); for (const c of a) { if (c.slot >= 0) Wald.free.push(c.slot); Wald.cell.delete(c.key); } }
function waldU(p) { const gl = G.gl, u = p.u, w = R.q.wald; bindTex(p, 'uLN', gl.TEXTURE_2D, Insel.tN); bindTex(p, 'uLS', gl.TEXTURE_2D, Insel.tS); bindTex(p, 'uLF', gl.TEXTURE_2D, Insel.tF); bindTex(p, 'uWA', gl.TEXTURE_2D, Wald.tA); bindTex(p, 'uWB', gl.TEXTURE_2D, Wald.tB); bindTex(p, 'uWI', gl.TEXTURE_2D, Wald.tI); bindTex(p, 'uWN', gl.TEXTURE_2D, Wald.tN); if (u.uLO) gl.uniform4f(u.uLO, w[0], w[1], 9, 1); if (u.uWind) gl.uniform2f(u.uWind, 1, 0); }
// near trees, sorted by kind and detail: [x y z size, cos sin tint -]
function waldNear(cam, P, rad, lod, all) { const B = {}; let n = 0; treesNear(cam[0], cam[1], rad, (F, o, c) => { const d = Math.hypot(F[o] - cam[0], F[o + 1] - cam[1], all ? 0 : F[o + 2] - cam[2]); if (d >= rad) return; const U = c.U || (c.U = new Uint8Array(c.F.buffer, c.F.byteOffset)), k = U[o * 4 + 16], H = Wald.size[k], s = F[o + 3]; if (P && !boxIn(P, F[o], F[o + 1], F[o + 2] + H[1] * s / 2, H[0] * s * .55, H[0] * s * .55, H[1] * s * .55)) return; const m = 'w' + k + (d < lod ? 0 : 1), a = U[o * 4 + 17] * .02464; (B[m] = B[m] || []).push(F[o], F[o + 1], F[o + 2], s, Math.cos(a), Math.sin(a), U[o * 4 + 18] / 255, 0); n++; }); Wald.n = n; return B; }
function waldMeshes(p, B) { const gl = G.gl; for (const k in B) { const m = Wald.mesh[k], a = B[k]; gl.bindVertexArray(m.v); gl.bindBuffer(gl.ARRAY_BUFFER, Wald.ib); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STREAM_DRAW); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 32, 16); gl.uniform1f(p.u.uS, m.s); gl.drawElementsInstanced(gl.TRIANGLES, m.c, gl.UNSIGNED_SHORT, m.i, a.length / 8); R.stats.draws++; R.stats.tris += m.c / 3 * a.length / 8; } }
function waldDraw(vp, cam, P, mode) { // mode 1: only pictures (mirror, cube)
  if (!Wald.on || R.space || !inBox(cam[0], cam[1]) && Math.hypot(cam[0] + 1024, cam[1] - 2000) > 7500) return; const gl = G.gl, F = Wald.F; if (!mode) waldFill(cam); if (!Wald.list) return; const nr = mode ? 6 : F.near * (R.q.lazy ? .7 : 1); gl.disable(gl.CULL_FACE); if (R.ms) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  if (!mode) { const B = waldNear(cam, P, nr, F.lod); if (Wald.n) { const p = R.prog.baum; commonU(p, vp, cam); waldU(p); waldMeshes(p, B); } }
  const p = R.prog.wald; commonU(p, vp, cam); waldU(p); gl.uniform3f(p.u.uWd, nr, 0, 0); if (p.u.uWM) gl.uniform4fv(p.u.uWM, Wald.size.flatMap(q => [q[0], q[1], 0, 0])); gl.bindVertexArray(Wald.vao); gl.bindBuffer(gl.ARRAY_BUFFER, Wald.vb); const lim = mode ? 500 : 1e9;
  for (const c of Wald.list) { if (c.slot < 0 || c.d > lim || !boxIn(P, c.x0 + WC / 2, c.y0 + WC / 2, (c.z0 + c.z1) / 2 + 10, WC / 2 + 8, WC / 2 + 8, (c.z1 - c.z0) / 2 + 18)) continue; const o = c.slot * WCAP * 20; gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, o); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, false, 20, o + 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, c.n); R.stats.draws++; R.stats.tris += 2 * c.n; }
  gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.CULL_FACE);
}
function waldShade(vp, c) { if (!Wald.on || !cityOut(c[0], c[1]) && Math.hypot(Math.max(0, Math.abs(c[0]) - 400), Math.max(0, c[1] - 380)) < 20 && Math.abs(c[0]) < 400 && c[1] < 380) return; const gl = G.gl, p = R.prog.shBaum, B = waldNear(c, null, 118, 0, true); if (!Wald.n) return; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, vp); if (p.u.uMisc) gl.uniform4f(p.u.uMisc, 0, 0, 0, 0); if (p.u.uWind) gl.uniform2f(p.u.uWind, 0, 0); bindTex(p, 'uWA', gl.TEXTURE_2D, Wald.tA); gl.disable(gl.CULL_FACE); waldMeshes(p, B); }
