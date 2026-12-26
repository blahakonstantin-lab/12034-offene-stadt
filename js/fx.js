// The graphics workshop: every effect has a name, a switch and a price, and all of them share the depth picture of the frame.
'use strict';
// id, name, english name, what it does, first level that has it by itself (0 mini, 1 low, 2 mid, 3 high), needs the finer programs
const FXL = [
  ['Licht', [
    ['strahl', 'Lichtstrahlen', 'Volumetric light', 'Die Sonne wirft sichtbare Strahlen durch Palmen und Häuser', 1],
    ['nebel', 'Bodennebel', 'Volumetric fog', 'Dünner Nebel zieht über Meer, Kanal und Parks', 1, 0, true],
    ['neon', 'Leuchtendes Licht', 'Emissive lighting', 'Neon, Lampen und Feuer färben alles ringsum', 1],
    ['bloom', 'Leuchten', 'Emissive bloom', 'Helles strahlt über seinen Rand hinaus', 0, 0, true],
    ['rand', 'Randlicht', 'Fresnel rim light', 'Der Himmel zeichnet Menschen und Autos eine helle Kante', 1, 0, true],
    ['haut', 'Licht in der Haut', 'Subsurface scattering', 'Licht dringt in Haut und Blätter ein', 1]]],
  ['Schatten', [
    ['weich', 'Weiche Schatten', 'Soft directional shadows', 'Nah scharf, weiter weg immer weicher', 2, 1],
    ['ecken', 'Schatten in Ecken', 'Ambient occlusion', 'Wo Dinge sich berühren, wird es dunkler', 1, 0, true],
    ['wolken', 'Wolkenschatten', 'Procedural noise', 'Schatten einzelner Wolken wandern über die Stadt', 1]]],
  ['Wasser', [
    ['wellen', 'Echte Wellen', 'Noise displacement', 'Das Meer hebt und senkt sich, Boote schaukeln mit', 1],
    ['spiegel', 'Spiegelung', 'Planar reflection', 'Stadt, Palmen und Boote spiegeln sich im Wasser', 2, 1],
    ['netze', 'Lichtnetze', 'Water caustics', 'Licht tanzt im flachen Wasser, in Pools und an Booten', 1]]],
  ['Material', [
    ['fein', 'Feine Oberflächen', 'Normal mapping, roughness map', 'Stoff, Holz, Stein und Lack bekommen Struktur', 2, 1, true]]]
];
const fxImmer = q => q[0] === 'bloom' || !!R.q.dep && (q[0] === 'ruhig' || q[0] === 'zug'); // effects that the simplest level has as well
const FX = {
  on: {}, k: {}, tier: 2, list: FXL.flatMap(g => g[1]), n: 0, L: new Float32Array(32), C: new Float32Array(24), lamps: [], mirZ: null, look: 'auto',
  init() { // what the player chose, otherwise what the device can take
    const s = Save.get('fx', {}) || {}, l = R.q.fxl === undefined ? 1 : R.q.fxl; for (const q of this.list) { this.on[q[0]] = s[q[0]] === undefined ? l >= q[4] : !!s[q[0]]; if (q[5] && !(R.q.fx > 1)) this.on[q[0]] = false; this.k[q[0]] = clamp(Save.get('fxk.' + q[0], .5), 0, 1); } this.look = Save.get('look2', 'kueste'); if (!(R.q.fx > 0)) for (const q of this.list) if (!fxImmer(q)) this.on[q[0]] = false; this.tier = Save.get('fxt', 2);
  },
  set(id, v) { this.on[id] = v; if (v && this.tier < 2) { this.tier = 2; this.s0 = 0; Save.set('fxt', 2); } const s = Save.get('fx', {}) || {}; s[id] = v; Save.set('fx', s); R.shKey = ''; },
  has(id) { return !!this.on[id]; },
  amt(id, a, b) { return this.on[id] ? lerp(a, b, this.k[id]) : 0; } // a at the left end of the slider, b at the right
};
const fxDefs = () => (R.q.hq ? ['HQ'] : []).concat(R.q.fx > 0 ? ['FX'] : [], R.q.fx > 1 ? ['FXH'] : []);

// ---------------------------------------------------------------- programs of the effects
const FS_FXA = S_COMMON + `
in vec2 vQ;uniform sampler2D uD;uniform vec3 uR,uU,uF;uniform vec4 uDr,uAo,uVo,uSn;layout(location=0) out vec4 oS;layout(location=1) out vec4 oA;
// depth 0..1 -> metres in front of the camera; the cockpit lies in its own thin slice
float lz(vec2 q){float d=(textureLod(uD,q,0.).r-uDr.x)*uDr.y;return d<0.?-1.:1./(uDr.z-d*uDr.w);}
void main(){vec2 q=vQ*2.-1.;ivec2 pc=ivec2(gl_FragCoord.xy)&3;float j=(float((pc.x*5+pc.y*7+pc.x*pc.y*3)&15)+.5)/16.;vec3 ray=uF+uR*q.x+uU*q.y;float z=lz(vQ),zz=z<0.?.6:z;oS=vec4(0.,0.,0.,1.);oA=vec4(1.,zz,0.,1.);
  // corners and gaps: how much of the half ball above the surface is taken
  if(uAo.x>0.&&z>0.&&z<150.){vec2 px=1.6*uAo.zw;vec3 P=ray*z;float z1=lz(vQ+vec2(px.x,0.)),z2=lz(vQ-vec2(px.x,0.)),z3=lz(vQ+vec2(0.,px.y)),z4=lz(vQ-vec2(0.,px.y));vec3 dx=uR*2.*px.x,dy=uU*2.*px.y;
    vec3 a=abs(z1-z)<abs(z2-z)?(ray+dx)*z1-P:P-(ray-dx)*z2,b=abs(z3-z)<abs(z4-z)?(ray+dy)*z3-P:P-(ray-dy)*z4;vec3 N=normalize(cross(a,b));if(dot(N,ray)>0.)N=-N;
    float Rw=uAo.y,lx=length(uR),ly=length(uU);vec2 rr=vec2(Rw/(2.*lx*z),Rw/(2.*ly*z));rr*=min(1.,.13/max(rr.x,rr.y));if(rr.y>uAo.w*1.2){float s=0.;const int NA=9;for(int i=0;i<NA;i++){float f=(float(i)+j)/float(NA),t=float(i)*2.39996+j*6.2832;vec2 o=vec2(cos(t),sin(t))*sqrt(f)*rr,u=vQ+o;float zs=lz(u);if(zs<0.)continue;vec3 v=(uF+uR*(u.x*2.-1.)+uU*(u.y*2.-1.))*zs-P;float d=dot(v,v),k=max(0.,1.-d/(Rw*Rw));s+=max(0.,dot(v,N)/sqrt(d+1e-5)-.10-.0016*z)*k;}
      oA.x=clamp(1.-s/float(NA)*2.9*uAo.x,.0,1.);oA.x=mix(oA.x,1.,smoothstep(70.,150.,z));}}
  // air: sunlight where nothing stands in its way, mist close to the ground, halos of lamps
  if(uVo.x>0.||uVo.y>0.){float l=length(ray),tm=min(zz*l,uVo.z);vec3 d=ray/l;float c=dot(d,uSun),g=.74,ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796+.020;vec3 S=vec3(0);float T=1.,t0=0.;
#ifdef FXH
    const int NV=13;
#else
    const int NV=8;
#endif
    bool sun=uMisc.w>.5&&uVo.x>0.;float hi=smoothstep(90.,30.,uCam.z);vec3 am=fogCol(d);for(int i=0;i<NV;i++){float f=(float(i)+j)/float(NV),t=tm*f*(.35+.65*f),e=float(i+1)/float(NV),t1=tm*e*(.35+.65*e),dt=t1-t0;t0=t1;vec3 P=uCam+d*t;float v=0.;
      if(sun){vec4 s=uShM*vec4(P,1.);float m=max(abs(s.x),abs(s.y));v=1.;if(m<.97)v=mix(texture(uShT,vec3(s.xyz*.5+.5)-vec3(0.,0.,.0004)),1.,smoothstep(.80,.97,m)*.5);S+=T*uSunE*ph*v*dt*uVo.x*exp(-max(P.z,0.)*.012);}
      if(uVo.y>0.){float gz=P.y<-470.?-2.7:P.x>-212.&&P.x<-168.&&P.y<472.?-2.4:.1;float h=max(P.z-gz,0.);float w=uMisc.x;float n=vn(P.xy*.045+vec2(w*.10,w*.06))*.6+vn(P.xy*.13-vec2(w*.07,-w*.05)+h*.4)*.4;float wt=P.y<-500.||P.x>-262.&&P.x<-118.&&P.y<470.?1.:.42;float m=uVo.y*wt*exp(-h*.62)*smoothstep(.34,.72,n)*smoothstep(3.,16.,t);float a=1.-exp(-m*dt);vec3 li=am*.95+uSunE*(ph*1.7)*max(v,sun?0.:0.)*.55;S+=T*li*a;T*=1.-a;}}
#ifdef FX
    for(int i=0;i<PLN;i++){if(i>=uPn)break;vec3 L=uPL[i].xyz-uCam;float b=dot(L,d),h=sqrt(max(dot(L,L)-b*b,.02));float I=(atan((zz*l-b)/h)+atan(b/h))/h;S+=uPC[i]*I*uVo.w*smoothstep(uPL[i].w*2.4,uPL[i].w*.6,length(L));}
#endif
    // long rays: how much open sky lies between this point and the sun on the picture
    if(sun&&uSn.z>0.){vec2 to=(uSn.xy-vQ),st=to/10.;float s=0.;for(int i=0;i<10;i++){vec2 u=vQ+st*(float(i)+j);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)continue;s+=step(.99995,textureLod(uD,u,0.).r)*(1.-float(i)*.055);}s/=7.5;float w=length(to*vec2(length(uR)/length(uU),1.));S+=uSunE*s*uSn.z*uVo.x*exp(-w*2.6)*(1.-exp(-zz*.03));}
    oS=vec4(min(S,vec3(400.)),T);}
}`;
// quiet picture out of the sixteen dither steps, without smearing over edges
const FS_FXB = `in vec2 vQ;uniform sampler2D uS,uA;layout(location=0) out vec4 oS;layout(location=1) out vec4 oA;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(uS,0)-1;vec4 a0=texelFetch(uA,p,0);vec4 s=vec4(0),a=vec4(0);float w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){ivec2 q=clamp(p+ivec2(x,y),ivec2(0),m);vec4 b=texelFetch(uA,q,0);float k=1./(1.+abs(b.y-a0.y)*18./(a0.y+.4))+1e-4;s+=texelFetch(uS,q,0)*k;a+=b*k;w+=k;}oS=s/w;oA=vec4(a.x/w,a0.y,0.,1.);}`;
// lays both over the frame: dst * a + rgb
const FS_FXC = `in vec2 vQ;uniform sampler2D uS,uA,uD;uniform vec4 uDr,uK;out vec4 o;void main(){float d=(texelFetch(uD,ivec2(gl_FragCoord.xy),0).r-uDr.x)*uDr.y,z=d<0.?.6:1./(uDr.z-d*uDr.w);vec2 sz=vec2(textureSize(uA,0)),u=vQ*sz-.5;ivec2 i=ivec2(floor(u)),m=ivec2(sz)-1;vec2 f=fract(u);vec4 s=vec4(0);float a=0.,w=0.;for(int k=0;k<4;k++){ivec2 e=ivec2(k&1,k>>1),q=clamp(i+e,ivec2(0),m);vec4 b=texelFetch(uA,q,0);float g=(e.x==1?f.x:1.-f.x)*(e.y==1?f.y:1.-f.y)+.002;g/=1.+abs(b.y-z)*26./(z+.4);s+=texelFetch(uS,q,0)*g;a+=b.x*g;w+=g;}s/=w;a/=w;o=vec4(s.rgb,s.a*mix(1.,a,uK.x));}`;

async function fxLoad() { // arrive after the start, one after the other
  if (!(R.q.fx > 0) || FX.ready) return; const gl = G.gl, d = R.q.fx > 1 ? ['FX', 'FXH'] : ['FX'];
  const a = program('fxa', VS_FULL, FS_FXA, d.concat('DEPTH 0.')), b = program('fxb', VS_FULL, FS_FXB, ['DEPTH 0.']), c = program('fxc', VS_FULL, FS_FXC, ['DEPTH 0.']); for (const p of [a, b, c]) { await readyLater(p); if (R.lost) return; }
  const w = program('wave', VS_WAVE, FS_GROUND, fxDefs().concat('WAVE')); await readyLater(w); if (R.lost) return; R.prog.fxa = a; R.prog.fxb = b; R.prog.fxc = c;
  const n = R.q.small ? 104 : 176, v = new Float32Array((n + 1) * (n + 1) * 2), ix = new Uint32Array(n * n * 6); for (let y = 0, o = 0; y <= n; y++) for (let x = 0; x <= n; x++) { v[o++] = x / n * 2 - 1; v[o++] = y / n * 2 - 1; } for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = y * (n + 1) + x; ix[o++] = q; ix[o++] = q + 1; ix[o++] = q + n + 2; ix[o++] = q; ix[o++] = q + n + 2; ix[o++] = q + n + 1; }
  FX.net = gl.createVertexArray(); gl.bindVertexArray(FX.net); const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null); FX.netN = ix.length; R.prog.wave = w; FX.ready = true; fxSize(R.w, R.h);
}
// half size pictures for light and corners, mirror picture for the water
function fxSize(w, h) {
  const gl = G.gl, kill = o => { if (o) { o.t.forEach(t => gl.deleteTexture(t)); gl.deleteFramebuffer(o.f); if (o.d) gl.deleteRenderbuffer(o.d); } }; for (const k of ['fa', 'fb', 'mir']) { kill(FX[k]); FX[k] = null; } if (!FX.ready || w < 160) return;
  const two = (a, b) => { const t = [0, 1].map(() => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, a, b); texParams(gl.TEXTURE_2D, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE); return x; }), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0)); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); return { t, f, w: a, h: b }; };
  const a = Math.max(8, w >> 1), b = Math.max(8, h >> 1); FX.fa = two(a, b); FX.fb = two(a, b);
}
function mirSize() { const gl = G.gl, w = Math.max(8, Math.round(R.w * .55)), h = Math.max(8, Math.round(R.h * .55)); if (FX.mir && FX.mir.w === w && FX.mir.h === h) return FX.mir; if (FX.mir) { FX.mir.t.forEach(t => gl.deleteTexture(t)); gl.deleteFramebuffer(FX.mir.f); gl.deleteRenderbuffer(FX.mir.d); } const o = target(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), d = gl.createRenderbuffer(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); return FX.mir = { t: [o.t], f: o.f, d, w, h }; }

// ---------------------------------------------------------------- values for every program
function fxU(P) {
  const u = P.u; if (!u.uFx) return; const gl = G.gl, day = R.li && R.li.sunE[0] > 0; gl.uniform4f(u.uFx, FX.amt('rand', .25, 1.5), FX.has('haut') ? 1 : 0, FX.amt('fein', .3, 1.7), FX.has('wolken') && day && !R.space ? [.34, .62, 0][R.preset] : 0);
  gl.uniform4f(u.uFy, FX.has('weich') && FX.tier > 0 ? 1 : 0, FX.has('netze') && !R.space ? 1 : 0, FX.waveOn ? 1 : 0, FX.mirOn ? 1 : 0); if (u.uShZ) { if (!FX.smp) { FX.smp = gl.createSampler(); gl.samplerParameteri(FX.smp, gl.TEXTURE_COMPARE_MODE, gl.NONE); gl.samplerParameteri(FX.smp, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.samplerParameteri(FX.smp, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.bindSampler(15, FX.smp); } gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, R.shD.t); }
  if (u.uPn) { const n = Math.min(FX.n, R.q.fx > 1 ? 8 : 4); gl.uniform1i(u.uPn, n); if (n) { gl.uniform4fv(u.uPL, FX.L.subarray(0, n * 4)); gl.uniform3fv(u.uPC, FX.C.subarray(0, n * 3)); } }
  if (u.uWc) gl.uniform4f(u.uWc, FX.wx || 0, FX.wy || 0, FX.wr || 1, SEA); if (u.uMi) { const m = FX.mir; bindTex(P, 'uMir', gl.TEXTURE_2D, m && FX.mirOn ? m.t[0] : R.black); gl.uniform4f(u.uMi, 1 / R.w, 1 / R.h, .85, FX.mirOn || 0); gl.uniform4fv(u.uMr, FX.mr || [1, 0, 0, 1]); }
}
// the strongest lights near the camera; everything that shines may offer itself with fxLamp()
function fxLamp(x, y, z, r, c, k) { if (FX.on.neon) FX.lamps.push([x, y, z, r, c[0] * k, c[1] * k, c[2] * k]); }
function fxLamps(cam) {
  const n = R.q.fx > 1 ? 8 : 4, L = FX.lamps; if (FX.on.neon && !R.space) lampsNear(cam); for (const q of L) q.w = (q[4] + q[5] + q[6]) / (1 + Math.max(0, Math.hypot(q[0] - cam[0], q[1] - cam[1], q[2] - cam[2]) - q[3] * .35) ** 2); L.sort((a, b) => b.w - a.w); FX.n = Math.min(n, L.length); const far = L.length > n ? L[n].w : 0;
  for (let i = 0; i < FX.n; i++) { const q = L[i], f = far ? clamp((q.w - far) / (far * .6 + 1e-9), 0, 1) : 1; FX.L.set(q.slice(0, 4), i * 4); FX.C.set([q[4] * f, q[5] * f, q[6] * f], i * 3); } FX.lamps = [];
}

// ---------------------------------------------------------------- the mirror picture: the world seen from below the water
function mirrorPass(v, hooks, asp) {
  FX.mirOn = 0; if (!FX.on.spiegel || !FX.ready || FX.tier < 2 && !Foto.on || R.space || Sea.state === 1) return; const p0 = v.p, canal = Math.abs(p0[0] + 190) < 150 && p0[1] > -440 && p0[1] < 480, near = canal || p0[1] < -395; if (!near || p0[2] < SEA + .25 || p0[2] > 130) return; if (v.f[2] > .55) return;
  const gl = G.gl, M = mirSize(), z0 = SEA, flip = a => [a[0], a[1], -a[2]], p = [p0[0], p0[1], 2 * z0 - p0[2]], f = flip(v.f), r = flip(v.r), u = flip(v.u), view = M4.view(p, r, u, f), pr = M4.persp(v.fovy, asp, .22, 14000);
  // near plane laid onto the water, so that nothing below it gets into the picture
  const d = p[2] - z0 - .015, C = [r[2], u[2], -f[2], d], q = [(Math.sign(C[0]) + pr[8]) / pr[0], (Math.sign(C[1]) + pr[9]) / pr[5], -1, (1 + pr[10]) / pr[14]], k = 2 / (C[0] * q[0] + C[1] * q[1] + C[2] * q[2] + C[3] * q[3]); const P0 = frustum(M4.mul(pr, view)); pr[2] = C[0] * k; pr[6] = C[1] * k; pr[10] = C[2] * k + 1; pr[14] = C[3] * k; const vp = M4.mul(pr, view);
  gl.bindFramebuffer(gl.FRAMEBUFFER, M.f); gl.viewport(0, 0, M.w, M.h); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.frontFace(gl.CW); gl.enable(gl.CULL_FACE); const sp = R.pix, w0 = FX.waveOn; R.pix = 2 * Math.tan(v.fovy / 2) / M.h; FX.waveOn = false; R.mirroring = true;
  let g = R.prog.worldLo; commonU(g, vp, p); drawChunks(g, visChunks(P0, p, canal ? 420 : 1500)); if (!canal && R.prog.isle) portGround(vp, p, P0); if (!canal && p0[1] < -440 && p0[1] > -760) { g = R.prog.ground; commonU(g, vp, p); gl.bindVertexArray(W.gvao); gl.drawElements(gl.TRIANGLES, W.gcount, gl.UNSIGNED_INT, 0); }
  clearQ(); gatherTrees({ P: P0, cam: p, max: canal ? 170 : 420, imp: true }); if (!canal) gatherProps({ P: P0, cam: p, max: 90, low: true, skip: { sign: 1, dormer: 1, chimney: 1, hvac: 1, blade: 1, balc: 1, balcg: 1 } }); hooks.dyn(P0, p, false, true); flushQ(); g = R.prog.prop; commonU(g, vp, p); gl.uniform1f(g.u.uIn, 0); gl.disable(gl.CULL_FACE); drawQueue(g, 0);
  gl.bindTexture(gl.TEXTURE_2D, M.t[0]); gl.generateMipmap(gl.TEXTURE_2D); gl.frontFace(gl.CCW); R.mirroring = false; R.pix = sp; FX.waveOn = w0; FX.mirOn = 1 - sstep(60, 130, p0[2]); FX.mr = [v.r[0], v.r[1], v.f[0], v.f[1]].map((a, i) => a / (Math.hypot(v.f[0], v.f[1]) || 1) * (i > 1 ? 1 : 1)); gl.clearColor(0, 0, 0, 1);
}

// ---------------------------------------------------------------- the moving sea
const nearSea = cam => { if (cam[1] < -330 && Math.abs(cam[0]) < 900 || farOut(cam[0], cam[1])) return true; if (!Insel.on || !cityOut(cam[0], cam[1])) return false; for (let i = 0; i < 8; i++) if (terH(cam[0] + Math.cos(i * .785) * 260, cam[1] + Math.sin(i * .785) * 260) < SEA) return true; return terH(cam[0], cam[1]) < SEA; };
function wavePlan(cam) { FX.waveOn = !!(FX.on.wellen && FX.ready && R.prog.wave && !R.space && cam[2] < 160 && nearSea(cam)); FX.wx = cam[0]; FX.wy = cam[1]; FX.wr = 300 + Math.max(0, cam[2]) * 1.5; FX.waveK = FX.on.wellen ? 1 : .55; }
function waveDraw(vp, cam) { if (!FX.waveOn) return; const gl = G.gl, p = R.prog.wave; commonU(p, vp, cam); if (p.u.uWn) { gl.uniform1i(p.u.uWn, Sea.n); gl.uniform1f(p.u.uWs, Sea.ws); if (Sea.n) gl.uniform4fv(p.u.uWk, Sea.u); } gl.disable(gl.CULL_FACE); gl.bindVertexArray(FX.net); gl.drawElements(gl.TRIANGLES, FX.netN, gl.UNSIGNED_INT, 0); gl.enable(gl.CULL_FACE); R.stats.draws++; R.stats.tris += FX.netN / 3; }

// ---------------------------------------------------------------- light in the air and dark corners, laid over the finished frame
function fxPost(v, cock) {
  if (!FX.ready || !FX.fa || !R.depT || R.space || FX.tier < 1) return; const ao = FX.on.ecken && !R.space, vo = (FX.on.strahl || FX.on.nebel) && !R.space; if (!ao && !vo) return; const gl = G.gl, asp = R.w / R.h, ty = Math.tan(v.fovy / 2), tx = ty * asp, s = PRESET[R.preset]; let p = R.prog.fxa; gl.bindVertexArray(R.fvao);
  commonU(p, R.vp, v.p); const A = FX.fa, B = FX.fb, dr = cock ? [.02, 1 / .98] : [0, 1], n = R.nearZ || .22, fr = R.farZ; gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.viewport(0, 0, A.w, A.h); bindTex(p, 'uD', gl.TEXTURE_2D, R.depT); gl.uniform4f(p.u.uDr, dr[0], dr[1], 1 / n, 1 / n - 1 / fr);
  gl.uniform3f(p.u.uF, v.f[0], v.f[1], v.f[2]); gl.uniform3f(p.u.uR, v.r[0] * tx, v.r[1] * tx, v.r[2] * tx); gl.uniform3f(p.u.uU, v.u[0] * ty, v.u[1] * ty, v.u[2] * ty); gl.uniform4f(p.u.uAo, ao ? FX.amt('ecken', .5, 1.7) : 0, .85, 1 / A.w, 1 / A.h);
  const low = (1 - sstep(140, 420, v.p[2])) * (Tun.tele ? .25 : 1); gl.uniform4f(p.u.uVo, vo ? FX.amt('strahl', 1, 1) * [.00095, .0007, 0][R.preset] * low : 0, vo ? FX.amt('nebel', .003, .045) * [1, .55, 1.1][R.preset] * low : 0, FX.tier > 1 ? 150 : 110, FX.on.strahl ? .012 : 0);
  let sn = [0, 0, 0]; if (R.sun[2] > 0 && R.li.sunE[0] > 0) { const c = dot3(R.sun, v.f); if (c > .12) { sn = [dot3(R.sun, v.r) / c / tx * .5 + .5, dot3(R.sun, v.u) / c / ty * .5 + .5, sstep(.12, .45, c) * 30 * [1, .8, 0][R.preset]]; } } gl.uniform4f(p.u.uSn, sn[0], sn[1], sn[2], 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  p = R.prog.fxb; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); bindTex(p, 'uS', gl.TEXTURE_2D, A.t[0]); bindTex(p, 'uA', gl.TEXTURE_2D, A.t[1]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  p = R.prog.fxc; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, R.hdrC); gl.viewport(0, 0, R.w, R.h); bindTex(p, 'uS', gl.TEXTURE_2D, B.t[0]); bindTex(p, 'uA', gl.TEXTURE_2D, B.t[1]); bindTex(p, 'uD', gl.TEXTURE_2D, R.depT); gl.uniform4f(p.u.uDr, dr[0], dr[1], 1 / n, 1 / n - 1 / fr); gl.uniform4f(p.u.uK, ao ? 1 : 0, 0, 0, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}

// ---------------------------------------------------------------- the look of the whole picture
const LOOKS = {
  kueste: ['Küste', 'Goldenes Licht, rosa und türkise Schatten', [.47, .47, .58, .55], [.98, .70, .46, .34], [1.08, 1.06, .006, 0]],
  film: ['Klar', 'Die Farben, wie sie sind', [.5, .5, .5, 0], [.5, .5, .5, 0], [1, 1, 0, 0]],
  kino: ['Kino', 'Türkise Schatten, warmes Licht', [.36, .52, .58, .75], [.92, .66, .36, .30], [.96, 1.08, 0, .010]],
  neon: ['Neon', 'Violett und Pink, kräftig', [.46, .36, .72, .70], [.95, .46, .72, .34], [1.18, 1.06, .012, .016]],
  sommer: ['Sommerfilm', 'Warm und leicht verblasst', [.56, .50, .44, .50], [.95, .74, .42, .42], [.92, .94, .055, .006]],
  kalt: ['Morgen', 'Kühl und klar', [.40, .50, .62, .55], [.55, .70, .92, .28], [.88, 1.04, .010, 0]],
  sw: ['Schwarzweiß', 'Wie ein alter Film', [.5, .5, .5, 0], [.5, .5, .5, 0], [0, 1.16, .015, 0]]
};
function lookU(p, v) {
  const gl = G.gl, L = LOOKS[FX.look] || LOOKS.film; if (p.u.uL0) { gl.uniform4fv(p.u.uL0, L[2]); gl.uniform4fv(p.u.uL1, L[3]); gl.uniform4fv(p.u.uL2, L[4]); } if (!p.u.uSu) return; let s = [0, 0, 0]; const asp = R.w / R.h;
  if (v && FX.on.strahl && FX.ready && R.depT && !R.space && R.li.sunE[0] > 0 && R.sun[2] > 0) { const ty = Math.tan(v.fovy / 2), c = dot3(R.sun, v.f); if (c > .2) s = [dot3(R.sun, v.r) / c / (ty * asp) * .5 + .5, dot3(R.sun, v.u) / c / ty * .5 + .5, R.li.sunE[0] * [1.4, .5, 0][R.preset]]; } gl.uniform4f(p.u.uSu, s[0], s[1], s[2], asp); bindTex(p, 'uD', gl.TEXTURE_2D, s[2] > 0 ? R.depT : R.black);
}
// lamps of the moment: blue lights, flames, gates
function lampsNear(cam) {
  if (R.preset === 2 && Haus.state === 2 && Math.hypot(cam[0] - DACH.x, cam[1] - DACH.y, cam[2] - DACH.z) < 40) for (const q of [[-5, 4.6, 1.2, 1, .45, .14, .30], [-5, 2.3, 2.2, 1, .66, .34, .20], [1, 3, 2.3, 1, .66, .34, .24], [5, .8, 2.3, 1, .66, .34, .22], [0, 5, 2.9, 1, .66, .30, .22], [-6.8, -1.2, 2.2, 1, .66, .34, .16]]) fxLamp(DACH.x + q[0], DACH.y + q[1], DACH.z + q[2], 9, [q[3], q[4], q[5]], q[6]);
  const near = (x, y, r) => Math.hypot(x - cam[0], y - cam[1]) < r, c = S.car; for (const q of Law.cops) if (near(q.x, q.y, 70)) { const b = Math.floor(S.time * 4) % 2; fxLamp(q.x, q.y, 1.9, 16, b ? [.10, .25, 1] : [1, .06, .04], R.preset === 2 ? 1.4 : 9); }
  bauLampen(cam);
  if (c && c.boost > .05) { const f = fwdOf(c.h); fxLamp(c.x - f[0] * 3.2, c.y - f[1] * 3.2, (c.z || 0) + (c.fly || 0) + .7, 15, [1, .48, .16], c.boost * (R.preset === 2 ? 2.2 : 12)); }
}
