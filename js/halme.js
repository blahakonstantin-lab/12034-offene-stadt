// Grass, wheat, lavender near the camera: thousands of small tufts that the graphics chip sets up by itself. A map of 128 x 128 m around the camera says where, how high and what.
'use strict';
const Halme = { M: new Uint8Array(128 * 128 * 4), t: null, cx: 1e9, cy: 1e9, v: [], ok: false, n: 0 };
// rings per level: distance of the tufts, tufts per side of a block, blocks per side, blades, parts of a blade, half width, fades in from-to, fades out from-to
const HALM = { low: [[.52, 10, 6, 5, 2, .017, 0, 0, 9.5, 15]], mid: [[.38, 12, 8, 6, 3, .0105, 0, 0, 11.5, 17.5], [1.05, 12, 8, 6, 2, .030, 9, 15, 32, 47]], high: [[.33, 12, 10, 6, 3, .0092, 0, 0, 13, 19], [.92, 12, 10, 6, 2, .026, 10.5, 17, 38, 54]] };
const VS_HALM = `layout(location=0) in vec3 aB;uniform highp usampler2D uLH;uniform sampler2D uGM,uLF;uniform mat4 uVP;uniform vec4 uGB,uGC,uGD,uGP,uMisc;uniform vec3 uCam;out vec3 vP,vN,vC;out float vT;
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
float h0(ivec2 i){return float(texelFetch(uLH,clamp(i,ivec2(0),ivec2(2047)),0).r)*.05-60.;}
float hgt(vec2 p){vec2 q=(p+vec2(5120.,2048.))*.25,i=floor(q),f=q-i;ivec2 k=ivec2(i);return mix(mix(h0(k),h0(k+ivec2(1,0)),f.x),mix(h0(k+ivec2(0,1)),h0(k+ivec2(1,1)),f.x),f.y);}
void main(){float id=float(gl_InstanceID),m=uGB.w,st=uGB.z;vec2 ij=uGB.xy+vec2(mod(id,m),floor(id/m)),hq=mod(ij,977.);float a1=h12(hq),a2=h12(hq+31.7),a3=h12(hq+71.3),a4=h12(hq+113.9);vec2 w=(ij+vec2(a1,a2))*st;
  vec4 M=texelFetch(uGM,ivec2(mod(floor(w),128.)),0);float kind=floor(M.b*255.+.5),d=distance(w,uCam.xy),f=smoothstep(uGC.w,uGC.z,d)*(uGC.y>0.?smoothstep(uGC.x,uGC.y,d):1.);
  gl_Position=vec4(0.,0.,2.,1.);vP=vec3(0);vN=vec3(0,0,1);vC=vec3(0);vT=0.;if(f<.02||a3>M.r)return;
  if(kind>.5&&kind<4.5){float rw=kind<1.5?.26:kind<2.5?.74:kind<3.5?.32:1.45;vec2 e=vec2(.91309,.40776);float a=dot(w,e);w+=e*((floor(a/rw)+.5)*rw+(a4-.5)*rw*.22-a);} // sown in rows
  float k=aB.z,b1=h12(hq+k*7.13+3.),b2=h12(hq+k*3.71+57.),an=a1*6.2832+k*2.39996,t=aB.y;vec2 dir=vec2(cos(an),sin(an));vec2 p0=w+dir*sqrt(b1)*st*.46*(kind>3.5&&kind<4.5?.42/st:1.);
  float H,lean=.30+.55*b2,wd=uGD.x;vec4 A=textureLod(uLF,(w+vec2(5122.,2050.))/8192.,0.);vec3 G=A.rgb*A.rgb,c0=G*1.12,c1=G*mix(vec3(1.42,1.42,1.02),vec3(2.0,1.62,.92),a4*a4);
  if(kind<.5)H=mix(.13,.46,M.g)*(.55+.85*b2);else if(kind<1.5){H=.78*(.82+.3*b2);lean=.10+.16*b2;c0=vec3(.19,.145,.05);c1=vec3(.52,.37,.125)*(.8+.4*b1);wd*=1.+1.5*smoothstep(.55,.80,t);}
  else if(kind<2.5){H=1.05*(.8+.4*b2);lean=.35+.4*b1;c0=vec3(.040,.080,.014);c1=vec3(.085,.150,.030);wd*=2.1;}else if(kind<3.5){H=.82*(.8+.35*b2);lean=.15+.2*b1;c0=vec3(.050,.095,.018);c1=mix(vec3(.10,.17,.03),vec3(.78,.60,.02),smoothstep(.58,.70,t));wd*=1.+2.2*smoothstep(.60,.80,t);}
  else if(kind<4.5){H=.52*(.8+.4*b2);lean=.35+.45*b1;c0=vec3(.075,.105,.055);c1=mix(vec3(.11,.15,.08),vec3(.30,.15,.50),smoothstep(.40,.62,t));wd*=1.+1.6*smoothstep(.45,.70,t);}else if(kind<5.5){H=.13*(.7+.6*b2);lean=.1;c0=vec3(.20,.15,.07);c1=vec3(.40,.31,.15);}else{H=.52*(.6+.7*b2);c0=vec3(.10,.095,.035);c1=vec3(.27,.245,.105);}
  H*=f;float z=hgt(p0),gu=vn(p0*.085-uMisc.x*vec2(.62,.40)),sw=(.04+.16*gu)*sin(uMisc.x*(1.7+1.3*b1)+dot(p0,vec2(.8,.6)))+.30*gu*gu;vec2 wi=vec2(.84,.54);
  vec3 p=vec3(p0+dir*lean*H*t*t+wi*sw*H*t*t,z+H*t*(1.-.24*lean*t)-.02);vec2 vr=normalize(vec2(-(uCam.y-p.y),uCam.x-p.x)),sd=normalize(mix(vec2(-dir.y,dir.x),vr*sign(dot(vr,vec2(-dir.y,dir.x))+1e-4),.62));p.xy+=sd*aB.x*wd*(1.-.80*t*t);
  vec2 q=p.xy-uGP.xy;float l=length(q),pu=smoothstep(uGP.z,uGP.z*.45,l)*step(abs(z-uGP.w),1.6);p.xy+=q/max(l,.05)*pu*t*H*.9;p.z-=pu*t*H*.78; // whoever stands or drives here presses it down
  vP=p;vT=t;vC=mix(c0,c1,smoothstep(0.,1.,t))*(.80+.40*b2);vN=normalize(vec3(dir*.55*(.4+t)+sd*aB.x*.55,1.));gl_Position=uVP*vec4(p,1.);}`;
const FS_HALM = S_COMMON + S_LAND + `in vec3 vP,vN,vC;in float vT;layout(location=0) out vec4 oC;
void main(){vec3 V=uCam-vP;float dist=length(V);V/=dist;vec2 w=vP.xy;vec4 L=texture(uLN,luv(w));vec3 N=normalize(vN);vec2 su=normalize(uSun.xy+1e-5)*clamp(5.5*length(uSun.xy)/max(uSun.z,.12),0.,17.);float cv=1.-.90*smoothstep(.16,.52,texture(uLS,luv(w+su)).g),vis=uMisc.w>=0.?lvis(L.b,0.)*sunVis(vP,vec3(0,0,1),cv):0.;
  float ao=mix(.40,1.05,smoothstep(0.,.75,vT));vec3 E=shE(normalize(N+vec3(0,0,.8)))*L.a*ao+uSunE*vis/PI*(.55*max(dot(N,uSun),0.)+.50*max(uSun.z,.12))*ao+headE(vP,N);vec3 c=vC*E;c+=vC*vec3(1.20,1.12,.55)*uSunE*vis*ao*vT*.42*pow(sat(dot(-V,uSun)*.5+.5),5.)/PI;oC=vec4(fog(c,vP),1.);}`;
async function halmLoad() {
  if (Halme.ok || !Insel.on || !HALM[R.q.id]) return; const gl = G.gl, p = program('halm', VS_HALM, FS_HALM, R.defs || fxDefs()); await readyLater(p); if (R.lost) return; R.prog.halm = p;
  const t = Halme.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 128, 128); texParams(gl.TEXTURE_2D, gl.NEAREST, gl.NEAREST, gl.REPEAT);
  for (const r of HALM[R.q.id]) { const L = []; for (let k = 0; k < r[3]; k++) for (let s = 0; s < r[4]; s++) { const T = q => r[4] === 3 ? [0, .42, .76, 1][q] : [0, .55, 1][q], a = T(s), b = T(s + 1); L.push(-1, a, k, 1, a, k, 1, b, k); if (s < r[4] - 1) L.push(-1, a, k, 1, b, k, -1, b, k); else { L[L.length - 3] = 0; } } const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(L), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); Halme.v.push([v, L.length / 3]); } Halme.ok = true;
}
// what stands on a square metre: density, height, kind (0 grass, 1 wheat, 2 maize, 3 rape, 4 lavender, 5 stubble, 6 dry)
function halmAt(x, y, M, o) {
  M[o] = M[o + 1] = M[o + 2] = 0; if (!cityOut(x, y) || !inBox(x, y)) return; const z = terH(x, y); if (z < .8 || z > 585) return; const rd = roadAt(x, y, 3.6), near = rd ? Math.abs(rd.d) - rd.hw : 9; if (near < 1.3) return; const s = Math.hypot(terH(x + 2, y) - terH(x - 2, y), terH(x, y + 2) - terH(x, y - 2)) / 4; if (s > .95) return; const sw = seeZ(x, y); if (sw !== undefined && z < sw + .04) return;
  if (bauAt(x, y, .25) || ltAuf(x, y, .5)) return; const wiese = goldWiese(x, y); if (wiese && goldHart(x, y, .15)) return;
  const wood = densAt(x, y, 0), rock = densAt(x, y, 1), n1 = nv2(x * .045 + 11, y * .045), n2 = nv2(x * .19, y * .19 + 23), F = z < 125 && s < .17 ? feldAt(x, y) : null; let d, h, k = 0;
  if (F && F.e > 1.4) { const q = F.kind; k = q < .24 ? 1 : q < .42 ? 2 : q < .56 ? 0 : q < .68 ? 3 : q < .78 ? 4 : q < .90 ? 0 : 5; if (q >= .42 && q < .56) return; d = k === 4 ? 1 : k ? .97 : .85; h = k ? 1 : .35 + .2 * n2; }
  else { d = (1 - sstep(.20, .50, wood) * .93) * (1 - sstep(.12, .55, rock)) * (.52 + .62 * n2); h = (.16 + .84 * sstep(.25, .78, n1)) * (.45 + .55 * sstep(1.2, 3.4, near)) * (1 - .62 * sstep(230, 520, z)); d *= (1 - sstep(430, 585, z)) * sstep(1.3, 1.9, near); if (z < 3.2) { d *= sstep(.8, 3, z) * .8; if (z < 2.1) k = 6; } if (wiese) { h = .12 + .10 * n2; d = .9; } }
  M[o] = clamp(d, 0, 1) * 255; M[o + 1] = clamp(h, 0, 1) * 255; M[o + 2] = k;
}
function halmUpd(cam) {
  const H = Halme, x = Math.floor(cam[0]), y = Math.floor(cam[1]), dx = Math.abs(x - H.cx), dy = Math.abs(y - H.cy); if (dx < 5 && dy < 5) return; const all = dx >= 128 || dy >= 128, M = H.M;
  for (let j = y - 64; j < y + 64; j++) { const row = !all && j >= H.cy - 64 && j < H.cy + 64; for (let i = x - 64; i < x + 64; i++) { if (row && i >= H.cx - 64 && i < H.cx + 64) { i = H.cx + 63; continue; } halmAt(i + .5, j + .5, M, ((j & 127) * 128 + (i & 127)) * 4); } }
  H.cx = x; H.cy = y; const gl = G.gl; gl.bindTexture(gl.TEXTURE_2D, H.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, 128, gl.RGBA, gl.UNSIGNED_BYTE, M);
}
function halmDraw(vp, cam, P) {
  const L = HALM[R.q.id]; Halme.n = 0; if (!Halme.ok || !L || !Insel.on || R.space || !FX.on.pflanzen || cityDist(cam[0], cam[1]) < -56) return; const g0 = shadeZ(cam[0], cam[1]), up = cam[2] - g0; if (up > 30 || up < -8) return; const c = S.car, v = c ? Math.abs(c.v || 0) : 0; if (v > 75) return;
  halmUpd(cam); const gl = G.gl, p = R.prog.halm; commonU(p, vp, cam); landU(p); bindTex(p, 'uGM', gl.TEXTURE_2D, Halme.t); gl.uniform4f(p.u.uGP, c ? c.x : S.x, c ? c.y : S.y, c ? c.boat || c.plane && c.fly > g0 + 2 || c.hover ? .01 : 2.3 : S.cam ? .7 : .55, c ? (c.z || 0) + (c.fly || 0) : S.z); gl.disable(gl.CULL_FACE);
  L.forEach((r, q) => { if (FX.tier < 1 && (q || TOUCH)) return; const [st, m, b, , , wd, i0, i1, o0, o1] = r, bs = st * m, bx = Math.floor(cam[0] / bs + .5) - b / 2, by = Math.floor(cam[1] / bs + .5) - b / 2; gl.bindVertexArray(Halme.v[q][0]); gl.uniform4f(p.u.uGC, i0, i1, o0, o1); gl.uniform4f(p.u.uGD, wd * lerp(.8, 1.2, FX.k.pflanzen === undefined ? .5 : FX.k.pflanzen), 0, 0, 0);
    for (let j = 0; j < b; j++) for (let i = 0; i < b; i++) { const x = (bx + i + .5) * bs, y = (by + j + .5) * bs, d = Math.hypot(Math.max(0, Math.abs(x - cam[0]) - bs / 2), Math.max(0, Math.abs(y - cam[1]) - bs / 2)); if (d > o1 || i1 && Math.hypot(Math.abs(x - cam[0]) + bs / 2, Math.abs(y - cam[1]) + bs / 2) < i0) continue; const z = terH(x, y), dz = Math.abs(terH(x + bs / 2, y) - z) + Math.abs(terH(x, y + bs / 2) - z); if (z < .3 || !boxIn(P, x, y, z + .4, bs / 2 + .6, bs / 2 + .6, 1 + dz)) continue; gl.uniform4f(p.u.uGB, (bx + i) * m, (by + j) * m, st, m); gl.drawArraysInstanced(gl.TRIANGLES, 0, Halme.v[q][1], m * m); Halme.n++; R.stats.draws++; R.stats.tris += Halme.v[q][1] / 3 * m * m; } });
  gl.bindVertexArray(null); gl.enable(gl.CULL_FACE);
}
