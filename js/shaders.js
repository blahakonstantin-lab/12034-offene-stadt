// GLSL sources. Units: metres, z up, linear radiance (pre-exposed by the exposure pass).
'use strict';
const S_COMMON = `
uniform mat4 uVP;
uniform vec3 uCam, uSun, uSunE, uFogA, uFogS, uStreet;
uniform vec3 uSH[9];
uniform vec4 uFogP;    // density, 1/height, night 0..1, wetness 0..1
uniform vec4 uRoom;    // shop, lit, unlit radiance, probability of a lit window
uniform vec4 uMisc;    // time, metres per pixel at 1 m, headlight strength, shadow on
uniform vec3 uHLp, uHLd;
uniform float uPanoMax, uGndMax, uFacMax, uBias;
uniform sampler2D uPano, uGnd, uLN;uniform float uLand; // uLN: slope of the island, shadow line of its mountains, open sky; uLand: island is there
uniform samplerCube uEnv;
uniform sampler2DShadow uShT;
uniform mat4 uShM;uniform float uJf; // number of the picture while js/film.js settles the grain
#ifdef FX
uniform vec4 uFx,uFy; // edge light, skin, fine structure, cloud shadows; soft shadows, caustics, waves, mirror
#ifdef FXH
#define PLN 8
uniform sampler2D uShZ;
#else
#define PLN 4
#endif
uniform int uPn;uniform vec4 uPL[PLN];uniform vec3 uPC[PLN]; // lamps, neon, fire near the camera: place and reach, light
#endif
const float PI = 3.14159265;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
vec3 unoct(vec2 e){vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}
vec3 shE(vec3 n){return max(vec3(0),uSH[0]*.282095+uSH[1]*.488603*n.y+uSH[2]*.488603*n.z+uSH[3]*.488603*n.x+uSH[4]*1.092548*n.x*n.y+uSH[5]*1.092548*n.y*n.z+uSH[6]*.315392*(3.*n.z*n.z-1.)+uSH[7]*1.092548*n.x*n.z+uSH[8]*.546274*(n.x*n.x-n.y*n.y));}
vec3 pano(vec3 d,float lod){float el=asin(clamp(d.z,-1.,1.))*57.29578;float v=pow(clamp((el+3.)/93.,0.,1.),.625);vec3 c=textureLod(uPano,vec2(atan(d.y,d.x)*.15915494,1.-v),lod).rgb;return c*c*uPanoMax;}
vec3 skyHi(vec3 d){float th=exp(-max(uCam.z-1800.,0.)/7000.);vec3 a=vec3(0),b=a;for(int i=0;i<4;i++){vec2 h=i==0?vec2(1,0):i==1?vec2(0,1):i==2?vec2(-1,0):vec2(0,-1);a+=pano(vec3(h*.975,.22),5.)*.25;b+=pano(vec3(h*.45,.893),5.)*.25;}vec3 c=mix(a,b,smoothstep(0.,.6,max(d.z,0.)));float g=max(dot(d,uSun),0.);c+=uSunE*(.010*pow(g,6.)+.02*pow(g,40.));return mix(lum(c)*vec3(.34,.62,1.45)*(.05+.95*th),c,th*th);} // clear sky above the weather
vec4 gndLM(vec2 p){if(uLand>.5&&(abs(p.x)>556.||p.y>516.)&&p.y>-1900.){vec4 l=textureLod(uLN,(p+vec2(5122.,2050.))/8192.,0.);return vec4(shE(vec3(0,0,1))*.92*l.a,smoothstep(1.4,-1.4,(l.b-.5)*63.75-.8));}vec4 c=texture(uGnd,(p+600.)/1200.);return vec4(c.rgb*c.rgb*uGndMax,c.a);}
vec3 fogCol(vec3 d){float l=length(d.xy)+1e-4;float s=dot(d.xy,uSun.xy)/(l*(length(uSun.xy)+1e-4));return mix(uFogA,uFogS,pow(s*.5+.5,3.));}
// below the water (second number below zero): red is lost first, and the water itself shines back, bright above and dark below
vec3 wasserL(vec3 d){return mix(uFogA,uFogS,smoothstep(-.85,.95,d.z));}
vec3 fog(vec3 c,vec3 P){c=max(c,vec3(0));vec3 v=P-uCam;float t=length(v);vec3 d=v/t;if(uFogP.y<0.){vec3 T=exp(-t*uFogP.x*vec3(2.7,1.08,.90));return c*T+wasserL(d)*(1.-T);}float k=uFogP.y,dz=d.z*t*k;float f=abs(dz)>1e-3?(1.-exp(-dz))/dz:1.;float tau=uFogP.x*t*exp(-uCam.z*k)*f+t*1.6e-5;vec3 T=exp(-tau*vec3(.92,1.,1.12));return c*T+fogCol(d)*(1.-T);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
#ifdef FX
// shadows of single clouds that drift over the land
float cloudS(vec2 p){float t=uMisc.x;return 1.-uFx.w*smoothstep(.50,.70,vn(p*.0050+t*vec2(.0075,.004))*.64+vn(p*.0163-t*vec2(.004,.009))*.36);}
// light that waves throw onto the ground below them and onto hulls and walls beside them
float caus(vec2 p,float t){vec2 q=p+.42*vec2(vn(p*1.25+t*.42),vn(p*1.25-t*.37+7.));float a=1.-abs(vn(q*1.05+t*.21)*2.-1.),b=1.-abs(vn(q*1.83-t*.26+9.)*2.-1.);a*=a;b*=b;return a*a*a*.95+b*b*b*.55;}
#endif
#ifdef FXH
// penumbra: looks for what is in the way first, then the edge gets softer the further away that is
vec2 vog(int i,float n,float a){float r=sqrt((float(i)+.5)/n),t=float(i)*2.39996+a;return vec2(cos(t),sin(t))*r;}
float softS(vec3 q,vec3 N,float n,float a){vec3 rx=vec3(uShM[0][0],uShM[1][0],uShM[2][0]),ry=vec3(uShM[0][1],uShM[1][1],uShM[2][1]),rz=vec3(uShM[0][2],uShM[1][2],uShM[2][2]);float E=1./length(rx);
  vec2 g=-vec2(dot(N,rx),dot(N,ry))*E*E*dot(rz,uSun)/max(dot(N,uSun),.10);float rb=10./n,s=0.,c=0.;for(int i=0;i<8;i++){vec2 o=vog(i,8.,a)*rb;float z=textureLod(uShZ,q.xy+o,0.).r;if(z<q.z+dot(g,o)-.00016){s+=z;c+=1.;}}
  if(c<.5){float v=0.;for(int i=0;i<4;i++){vec2 o=vog(i,4.,a)*1.5/n;v+=texture(uShT,vec3(q.xy+o,q.z+dot(g,o)));}return v*.25;}float w=clamp((q.z-s/c)*1210.*.022,.04,.80)/(2.*E);w=max(w,1.35/n);float v=0.;for(int i=0;i<16;i++){vec2 o=vog(i,16.,a)*w;v+=texture(uShT,vec3(q.xy+o,q.z+dot(g,o)-w*.0006));}return v/16.;}
#endif
float sunVis(vec3 P,vec3 N,float baked){
  if(uMisc.w<.5)return baked;
#ifdef FX
  if(uFx.w>0.)baked*=cloudS(P.xy);
#endif
  float n=float(textureSize(uShT,0).x),tx=124./n,nl=clamp(dot(N,uSun),0.,1.);vec4 s=uShM*vec4(P+N*tx*(.55+1.5*(1.-nl)),1.);float e=max(abs(s.x),abs(s.y));float f=smoothstep(.80,.98,e);if(f>=1.)return baked;
  vec3 q=s.xyz*.5+.5;q.z-=tx*.00055+uBias;float a=ign(gl_FragCoord.xy+uJf)*6.2832;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a))*(1.5/n);
  float v=0.;
#ifdef FXH
  if(uFy.x>.5)v=softS(q,N,n,a);else
#endif
  {
#ifdef HQ
  v+=texture(uShT,vec3(q.xy+R*vec2(.0,.35),q.z));v+=texture(uShT,vec3(q.xy+R*vec2(-.75,.2),q.z));v+=texture(uShT,vec3(q.xy+R*vec2(.6,.62),q.z));v+=texture(uShT,vec3(q.xy+R*vec2(.55,-.55),q.z));v+=texture(uShT,vec3(q.xy+R*vec2(-.4,-.8),q.z));v+=texture(uShT,vec3(q.xy+R*vec2(-.35,.95),q.z));v/=6.;
#else
  v+=texture(uShT,vec3(q.xy+R*vec2(.6,.25),q.z));v+=texture(uShT,vec3(q.xy+R*vec2(-.6,-.25),q.z));v+=texture(uShT,vec3(q.xy+R*vec2(-.25,.7),q.z));v+=texture(uShT,vec3(q.xy+R*vec2(.25,-.7),q.z));v*=.25;
#endif
  }
#ifdef FX
  if(uFx.w>0.)v*=cloudS(P.xy);
#endif
  return mix(v,baked,f);}
float ggx(float nh,float a){float d=nh*nh*(a*a-1.)+1.;return a*a/(PI*d*d);}
vec3 sunSpec(vec3 N,vec3 V,float rough,vec3 F0){vec3 H=normalize(V+uSun);float nl=max(dot(N,uSun),0.),nv=max(dot(N,V),.04),a=max(rough*rough,.0016),k=a*.5;float D=ggx(max(dot(N,H),0.),a);float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);vec3 F=F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.);return F*min(D*G,60.)*nl;}
// surroundings seen in a reflection: close to the player the live cube map, further away sky panorama over a street wall
vec3 envR(vec3 R,vec3 P,float dist,float rough){
  float w=1.-smoothstep(45.,85.,dist);vec3 near=vec3(0),far=vec3(0);
  if(w>0.)near=textureLod(uEnv,R,rough*6.).rgb;
  if(w<1.){float l=length(R.xy)+1e-3,tn=R.z/l,H=clamp((20.-P.z)/26.,-.05,.95);float n=vn(vec2(atan(R.y,R.x)*9.,7.));H*=.7+.6*n;float k=smoothstep(-.05-.3*rough,.05+.3*rough,tn-H);vec3 st=uStreet*(.55+.8*n)*mix(.6,1.,sat(tn/H));far=mix(st,pano(normalize(vec3(R.xy,max(R.z,.01))),1.+rough*6.),k);}
  return mix(far,near,w);}
uniform vec4 uHall;uniform vec2 uHallP; // light of a big room: middle, half size; height, strength
vec3 hallE(vec3 P,vec3 N){vec2 d=uHall.zw-abs(P.xy-uHall.xy);return vec3(1.,.95,.87)*uHallP.y*smoothstep(-.3,1.6,min(d.x,d.y))*step(P.z,uHallP.x)*(.66+.34*N.z);}
vec3 headE(vec3 P,vec3 N){vec3 H=uHallP.y>0.?hallE(P,N):vec3(0);
#ifdef FX
  for(int i=0;i<PLN;i++){if(i>=uPn)break;vec3 l=uPL[i].xyz-P;float d=dot(l,l),r=uPL[i].w;if(d<r*r){float k=1.-d/(r*r);H+=uPC[i]*k*k*(max(dot(N,l)/sqrt(d+1e-4),0.)*.86+.14)/(1.+d);}}
#endif
  if(uMisc.z<=0.)return H;vec3 v=uHLp-P;float r=length(v);v/=r;float c=dot(-v,uHLd);if(c<.80||r>75.)return H;vec2 sd=normalize(uHLd.xy+1e-4);float lat=dot(-v.xy,vec2(sd.y,-sd.x));float two=exp(-sq((lat-.10)/.16))+exp(-sq((lat+.10)/.16));float up=smoothstep(.10,-.02,-v.z-uHLd.z);return H+vec3(1.,.95,.86)*uMisc.z*two*up*smoothstep(.80,.97,c)*max(dot(N,v),0.)/(3.+r*r*.45);}
`;

// ================================================================== buildings
// the two bytes of a normal travel as the fourth number of the place: phones read vertices in steps of four bytes
const S_NB = `vec2 nb(float w){float s=floor(w*32767.+.5),h=floor(s/256.),l=s-h*256.;return max(vec2(l>127.?l-256.:l,h)/127.,-1.);}
`;
const VS_WORLD = S_NB + `
layout(location=0) in vec4 aPn;layout(location=2) in vec2 aUV;layout(location=3) in vec2 aL;layout(location=4) in vec4 aT;layout(location=5) in vec2 aY;
uniform vec3 uOrg;uniform vec2 uScl;uniform mat4 uVP;
out vec3 vP;out vec2 vUV,vLM;flat out vec3 vN,vT;flat out vec4 vY;
void main(){vec3 aP=aPn.xyz;vec2 aN=nb(aPn.w);vP=uOrg+aP*vec3(uScl.xx,uScl.y);vUV=aUV/256.;vLM=aL;vec3 v=vec3(aN,1.-abs(aN.x)-abs(aN.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);vN=normalize(v);vT=aT.rgb*(255./128.);vY=vec4(aY,floor(aT.a*255.+.5),0.);gl_Position=uVP*vec4(vP,1.);}`;

const FS_WORLD = S_COMMON + `
in vec3 vP;in vec2 vUV,vLM;flat in vec3 vN,vT;flat in vec4 vY;
uniform sampler2DArray uFA,uFB,uSA,uSB;uniform sampler2D uFac,uRooms;
layout(location=0) out vec4 oC;
const vec2 MS[8]=vec2[8](vec2(3.2,3.4),vec2(3.2,3.4),vec2(3.2,3.4),vec2(3.2,3.4),vec2(3.6,3.4),vec2(3.,3.7),vec2(3.,3.7),vec2(3.8,4.));
vec3 roomTex(vec2 u,float idx,float lod){u=clamp(u,.006,.994);float c=mod(idx,4.),r=floor(idx/4.);vec3 t=textureLod(uRooms,(vec2(c,r)+vec2(u.x,1.-u.y))*.25,lod).rgb;t=pow(t,vec3(2.2));t/=1.-.45*t;return mix(vec3(lum(t)),t,.72);}
void main(){
  vec3 V=uCam-vP;float dist=length(V);V/=dist;vec3 N=vN;
  vec3 T=abs(N.z)>.95?vec3(1,0,0):normalize(cross(vec3(0,0,1),N)),B=cross(N,T);
  int lay=int(vY.x+.5);int bits=int(vY.z+.5);bool far=(bits&64)!=0;
  vec3 lmE;float bv;if(far){lmE=shE(N)*.85;bv=smoothstep(0.,.1,dot(N,uSun));if(uFogP.z>.5)lmE+=vec3(.010,.0065,.0035);}else{vec4 l=texture(uFac,vLM);lmE=l.rgb*l.rgb*uFacMax;bv=l.a;}
  vec3 col;vec3 vt=vT;if(far)vt*=(.80+.36*vn(vec2(vUV.y*.31+vY.y,vUV.x*.05)))*mix(.72,1.06,smoothstep(0.,46.,vP.z));
  if(lay<32){
    int st=lay/4,ty=lay-st*4;vec2 size=vec2(MS[st].x,ty<2?4.4:MS[st].y);
    vec2 uv=vec2(vUV.x,vUV.y),dx=dFdx(uv),dy=dFdy(uv);vec3 Vt=vec3(dot(V,T),dot(V,B),max(dot(V,N),.03));float L=float(lay);
#define TX(s,q) textureGrad(s,vec3(q.x,-q.y,L),vec2(dx.x,-dx.y),vec2(dy.x,-dy.y))
    float depth=0.;
#ifdef POM
    float pf=1.-smoothstep(24.,42.,dist);
    if(pf>0.){vec2 k=-Vt.xy/Vt.z/size;k*=min(1.,3./max(length(Vt.xy)/Vt.z,1e-3));const float Z0=-.19,Z1=.44;
#ifdef POMS
    const int NS=12;
#else
    const int NS=8;
#endif
    float dz=(Z1-Z0)/float(NS),z=Z0,d=0.;for(int i=0;i<NS;i++){d=TX(uFB,(uv+k*z*pf)).a*.76-.32;if(z>=d)break;z+=dz;}float lo=z-dz,hi=z;for(int i=0;i<4;i++){float m=(lo+hi)*.5;if(m>=TX(uFB,(uv+k*m*pf)).a*.76-.32)hi=m;else lo=m;}depth=clamp(hi,Z0,Z1)*pf;uv+=k*depth;}
#endif
    vec4 A=TX(uFA,uv),M=TX(uFB,uv);vec3 alb=A.rgb*A.rgb;if(st==2||st==3)vt=mix(vt,vec3(1.08,1.07,1.04),smoothstep(.58,.70,lum(alb)));alb*=vt;float gl=1.-smoothstep(.07,.21,A.a);float rough=clamp((A.a-.25)/.75,.05,1.);vec2 nt=M.xy*2.-1.;float fade=1.-smoothstep(60.,160.,dist);nt*=fade;vec3 Nm=normalize(T*nt.x+B*nt.y+N*sqrt(max(.05,1.-dot(nt,nt))));float ao=mix(.86,M.z,fade);
    float vis=dot(N,uSun)>0.&&uMisc.w>=0.?sunVis(vP+N*.02,N,bv):0.;
#ifdef POMS
    if(vis>0.&&dist<34.){vec3 Lt=vec3(dot(uSun,T),dot(uSun,B),max(dot(uSun,N),.05));vec2 k=Lt.xy/Lt.z/size;k*=min(1.,4./max(length(Lt.xy)/Lt.z,1e-3));float z=depth-.02,oc=0.;float st2=(depth+.21)/6.;for(int i=0;i<6;i++){z-=st2;vec2 q=uv+k*(depth-z);float d=TX(uFB,q).a*.76-.32;oc=max(oc,sat((z-d)*22.));}vis*=1.-oc*(1.-smoothstep(24.,34.,dist));}
#endif
    vec3 Es=uSunE*(max(dot(Nm,uSun),0.)*vis)+headE(vP,Nm)*PI;
    vec3 E=lmE*(ao*(1.+.45*nt.y))+Es/PI;
    col=alb*E+sunSpec(Nm,V,max(rough,.25),vec3(.04))*uSunE*vis*(1.-gl);
    if(gl>.01){
      vec2 cell=floor(uv),f=uv-cell;float sd=vY.y;vec2 id=cell+vec2(sd*7.13,sd*3.7+float(lay));float h1=h12(id),h2=h12(id+17.3),h3=h12(id+41.7);float fw=max(length(dx),length(dy));bool shop=(bits&16)!=0;int rm=bits&15;
      float ambL=max(lum(lmE),.0005);float lit=step(h1,uRoom.w);float sm=smoothstep(.25,.8,fw);lit=mix(lit,uRoom.w,sm);float lev=shop?uRoom.x:mix(uRoom.z,uRoom.y*(.5+h2),lit);vec3 inn;
      if(dist<150.&&fw<.6){vec3 d=vec3(-Vt.xy,Vt.z);d.xy=-Vt.xy;float wd=shop||st>=4?2.:1.,gx=mod(cell.x,wd);vec3 bx=vec3(size.x*wd,size.y,shop?5.5:4.4);vec3 o=vec3((gx+f.x)*size.x,f.y*size.y,0.);vec3 q=(mix(vec3(0),bx,step(vec3(0),d))-o)/(d+vec3(1e-5));float t=min(q.x,min(q.y,q.z));vec3 h=o+d*t;float hx=h.x/size.x;if(wd>1.5&&q.x>t+1e-4)hx=fract(hx);else hx=hx/wd;float Y=h.z/bx.z*4.4,s=2.4/(2.4+Y);vec2 u=.5+(vec2(hx,h.y/size.y)-.5)*s;if(h2>.5)u.x=1.-u.x;float idx=rm>0?float(rm):(st>=4?(h3<.7?4.+floor(h3*2.85):floor(h3*3.)):(h3<.25?0.:h3<.45?1.:h3<.62?2.:h3<.80?3.:7.));float lod=log2(max(1.,142.*dist*uMisc.y));inn=roomTex(u,idx,lod)*mix(vec3(1),vec3(1.,.84,.62),uFogP.z);
        if(!shop&&ty>=1&&rm==0){float cv=0.;if(h3<.34){float o2=.10+.30*h2;cv=step(.5-o2*.9,abs(f.x-.5))*.92;}else if(h3<.56){cv=step(1.-.75*h2,f.y);}vec3 fab=mix(vec3(.62,.58,.52),vec3(.34,.33,.32),step(.7,h1))*(h3<.34?.8+.2*sin(f.x*size.x*52.):.88+.12*sin(f.y*size.y*70.));vec3 fc=fab*(lmE*.55+Es/PI*.5)+fab*vec3(1.,.8,.55)*lev*.55;inn=mix(inn*lev,fc,cv);}else inn*=lev;}
      else inn=vec3(.55,.46,.35)*lev*(.5+.8*h3);
      inn+=vec3(.020,.026,.030)*(lmE+Es*.05);
      vec2 pw=h22(floor(uv*vec2(2.,1.))+sd)-.5;vec3 Ng=normalize(N+T*pw.x*.016+B*pw.y*.012);vec3 R=reflect(-V,Ng);float nv=max(dot(Ng,V),0.);float F0=st>=4&&ty>=2?.14:.055;float F=F0+(1.-F0)*pow(1.-nv,5.);vec3 rf=envR(R,vP,dist,.02);if(far)rf*=.8;
      vec3 g=inn*(1.-F)*(st>=4?vec3(.70,.78,.80):vec3(.9))+rf*F*(st>=5?vec3(.86,.96,1.):vec3(1.))+sunSpec(Ng,V,.075,vec3(F0))*uSunE*vis;
      col=mix(col,g,gl);}
  }else if(lay==60){float n=uFogP.z;col=vT*vT*(n>.5?.55:.10)+vec3(.35)*lmE*(1.-n);
  }else{
    float L=float(lay-32);vec3 q=vec3(vUV.x,-vUV.y,L);vec4 A=texture(uSA,q),M=texture(uSB,q);vec3 alb=A.rgb*A.rgb*vT;vec2 nt=(M.xy*2.-1.)*(1.-smoothstep(50.,140.,dist));vec3 Nm=normalize(T*nt.x+B*nt.y+N);float mac=vn(vP.xy*.35+vP.z*.21)*.5+vn(vP.xz*1.3+vP.y)*.5;alb*=.82+.36*mac;float vis=dot(N,uSun)>0.?sunVis(vP+N*.02,N,bv):0.;
    vec3 E=lmE*M.z+uSunE*(max(dot(Nm,uSun),0.)*vis)/PI+headE(vP,Nm);col=alb*E;float ro=A.a;if(ro<.6){vec3 R=reflect(-V,Nm);float F=.04+.5*pow(1.-max(dot(Nm,V),0.),5.);col+=envR(R,vP,dist,ro)*F*(1.-ro);}col+=sunSpec(Nm,V,max(ro,.28),vec3(.04))*uSunE*vis;
  }
  oC=vec4(fog(col,vP),1.);
}`;

const S_FAR = `
vec3 panoS(vec3 d,float lod){float el=asin(clamp(d.z,-1.,1.))*57.29578;float v=pow(clamp((el+3.)/93.,0.,1.),.625);float a=mod(atan(d.y,d.x)*57.29578+18.,360.);a=a<223.?342.-a*.614:a-18.;vec3 c=textureLod(uPano,vec2(a/360.,1.-v),lod).rgb;return c*c*uPanoMax;}
// the wide land around the city and the open sea as seen from the air (t = distance, px = metres per pixel there)
const vec3 ISL[5]=vec3[5](vec3(-9500.,-7500.,1000.),vec3(7800.,-9200.,1400.),vec3(15500.,-15000.,800.),vec3(-16500.,-15500.,1600.),vec3(2500.,-18500.,1100.));
// above zero on land; the same curves are in welt.js, so that boats run aground where the picture shows a coast
float isle(vec2 g){float d=-1e4;for(int i=0;i<5;i++){vec2 u=g-ISL[i].xy;if(abs(u.x)<2400.&&abs(u.y)<2400.){float a=atan(u.y,u.x);d=max(d,ISL[i].z*(1.+.16*sin(a*3.+ISL[i].x)+.09*sin(a*5.+ISL[i].y))-length(u));}}return d;}
// woods and clearings of the small islands
vec3 farWood(vec2 g,float px){float f=1.-smoothstep(1.,7.,px);vec3 w=mix(vec3(.030,.055,.016),vec3(.090,.120,.034),vn(g*.019)*.5+vn(g*.10)*.5);w*=.66+.62*mix(.5,vn(g*.46)*.6+vn(g*1.3)*.4,f);return mix(w,vec3(.17,.16,.07),smoothstep(.60,.80,vn(g*.0085+7.)));}
vec3 farSea(vec3 V,vec2 g,float t,vec3 ill){vec2 q=g*.012+uMisc.x*.02;vec3 N=normalize(vec3((vn(q)-.5)*.10+(vn(g*.0017)-.5)*.05,(vn(q+17.)-.5)*.10,1.));float nv=max(dot(N,V),.02);float F=.02+.98*pow(1.-nv,5.);vec3 R=reflect(-V,N);R.z=abs(R.z)+.02;return pano(normalize(R),2.)*F+vec3(.007,.046,.058)*ill*(1.-F)+sunSpec(N,V,.30,vec3(.02))*uSunE;}
vec3 farGround(vec3 d,out float t){t=(uCam.z+2.)/max(-d.z,1e-4);vec2 g=uCam.xy+d.xy*t;vec3 up=shE(vec3(0,0,1)),ill=up+uSunE*max(uSun.z,0.)/PI;float px=t*uMisc.y/max(-d.z,.02);float is=isle(g);float land=smoothstep(-6.-px,6.+px,is);vec3 c=land>0.?farWood(g,px)*(ill+(uFogP.z>.5?vec3(.010,.0065,.0032)*3.:vec3(0))):vec3(0);if(land<1.){vec3 s=farSea(-d,g,min(t,3e4),ill);float sd=-is;s=mix(s,vec3(.06,.24,.21)*ill,exp(-max(sd,0.)/60.)*.6);c=mix(s,c,land);c=mix(c,vec3(.55,.45,.33)*ill,smoothstep(38.+px,30.,abs(is-4.)));}return c;}

`;
// ================================================================== streets, pavements, water
const VS_GROUND = `
layout(location=0) in vec3 aP;layout(location=1) in vec2 aA;layout(location=2) in vec4 aNt;layout(location=4) in vec2 aH;layout(location=5) in vec4 aF;
uniform mat4 uVP;out vec3 vP;out vec2 vA;flat out vec3 vN;flat out vec4 vK;flat out vec2 vH;
void main(){vP=aP;vA=aA;vec4 b4=floor(aNt*255.+.5);vec2 aN=max((b4.xy-step(127.5,b4.xy)*256.)/127.,-1.),aT=b4.zw;vec3 v=vec3(aN,1.-abs(aN.x)-abs(aN.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);vN=normalize(v);vK=vec4(aT,aF.xy);vH=aH*.01;gl_Position=uVP*vec4(vP,1.);}`;

// the waves: five travelling sines, higher out at sea; sea.js has the same formula so that boats ride on them
const S_WAVE = `
uniform sampler2D uLD; // how deep the water is around the island (and in the lake)
float shore(vec2 w){if(abs(w.x)<560.&&w.y<0.&&w.y>-1700.)return -520.4-w.y;vec2 u=(w+vec2(5122.,2050.))/8192.;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)return (textureLod(uLD,u,0.).r-.25)*240.+max(0.,length((w-vec2(-1024.,2500.))/vec2(4300.,3600.))-1.)*4000.;return isleS(w);}
const vec4 WV[5]=vec4[5](vec4(.21,.13,1.25,.055),vec4(-.10,.31,.92,.045),vec4(.047,.086,.78,.085),vec4(.43,-.30,1.95,.026),vec4(-.52,.61,2.45,.016));
float waveA(vec2 w){float d=shore(w);return .55+1.05*smoothstep(30.,190.,d)+.5*smoothstep(400.,1500.,d);}
float waveH(vec2 w,float t,out vec2 g){float h=0.;g=vec2(0.);for(int i=0;i<5;i++){float p=t*WV[i].z+dot(w,WV[i].xy);h+=WV[i].w*sin(p);g+=WV[i].xy*WV[i].w*cos(p);}return h;}
`;
const S_VN = `float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
`;
// a net around the camera, fine near by and coarse far out, that really goes up and down
const S_ISLE1 = `float isleS(vec2 w){return 1500.;}
`; // the far islands have calm shores
const VS_WAVE = S_VN + S_ISLE1 + S_WAVE + `
layout(location=0) in vec2 aG;uniform mat4 uVP;uniform vec4 uWc;uniform vec4 uMisc;out vec3 vP;out vec2 vA;flat out vec3 vN;flat out vec4 vK;flat out vec2 vH;
void main(){vec2 g=sign(aG)*(abs(aG)*.10+pow(abs(aG),vec2(2.7))*.90)*uWc.z;vec2 w=uWc.xy+g,q;float e=1.-smoothstep(.70,.98,max(abs(aG.x),abs(aG.y))),t=uMisc.x,h=waveH(w,t,q)*waveA(w)*e;
  float d=shore(w);if(d>-8.&&d<60.){float wv=6.*vn(vec2(w.x*.021,t*.03))+2.*vn(vec2(w.x*.11,3.));float ph=fract((d+wv+t*1.55)/17.);h+=smoothstep(.45,.90,ph)*smoothstep(1.,.93,ph)*.34*smoothstep(52.,20.,d)*smoothstep(-2.,7.,d)*e;}
  vP=vec3(w,uWc.w+h);vA=vec2(h,e);vN=vec3(0.,0.,1.);vK=vec4(4.,0.,0.,0.);vH=vec2(0.,1.);gl_Position=uVP*vec4(vP,1.);}`;

const FS_GROUND = S_COMMON + S_FAR + `float isleS(vec2 w){return -isle(w);}
` + S_WAVE + `
in vec3 vP;in vec2 vA;flat in vec3 vN;flat in vec4 vK;flat in vec2 vH;
uniform sampler2DArray uSA,uSB;uniform vec4 uWk[12];uniform int uWn;uniform float uWs;
#ifdef FX
uniform vec4 uWc; // net of waves: middle, reach, level
#endif
#ifdef FXH
uniform sampler2D uMir;uniform vec4 uMi,uMr; // mirror picture: one over size, bend, strength; axes of the camera
#endif
layout(location=0) out vec4 oC;
float ln(float x,float w){float a=fwidth(x)+1e-5;return smoothstep(w+a,w-a*.2,abs(x))*min(1.,w*2./max(a,1e-4)+.15);}
float bx(vec2 p,vec2 h){vec2 a=fwidth(p)+1e-4;vec2 d=smoothstep(h+a*.5,h-a*.5,abs(p));return d.x*d.y;}
void surf(vec2 uv,float L,out vec3 alb,out vec2 nt,out float ao,out float ro){vec4 A=texture(uSA,vec3(uv.x,-uv.y,L)),M=texture(uSB,vec3(uv.x,-uv.y,L));alb=A.rgb*A.rgb;nt=M.xy*2.-1.;ao=M.z;ro=A.a;}
void main(){
  vec3 V=uCam-vP;float dist=length(V);V/=dist;vec3 N=vN;int ty=int(vK.x+.5);float lay=vK.y;
  vec4 lm=abs(vP.x)<540.&&vP.y<505.&&vP.y>-590.?gndLM(vP.xy):vec4(shE(vec3(0,0,1))*.92,1.);
  vec3 alb=vec3(.1);vec2 nt=vec2(0);float ao=1.,ro=.9;vec2 w=vP.xy;float night=uFogP.z,wet=uFogP.w;vec3 em=vec3(0);
  float big=vn(w*.09)*.6+vn(w*.41+7.)*.4,sw=0.;
  if(ty==4){ // water
    float t=uMisc.x;float s=vH.y>0.?1.:.45;float fd=1./(1.+dist*.012);vec2 g=vec2(0),gw=vec2(0);bool sea=vH.y>0.;
#ifdef FX
#ifndef WAVE
    if(sea&&uFy.z>.5&&max(abs(w.x-uWc.x),abs(w.y-uWc.y))<uWc.z*.985)discard;
#endif
#ifdef WAVE
    if(abs(w.x)<560.&&w.y>-700.?w.y>-471.9||w.y>-505.&&vP.z>-1.6:shore(w)<-46.)discard;waveH(w,t,gw);gw*=waveA(w)*vA.y;
#endif
#endif
    vec2 q=w*.35;float a=1.;
    for(int i=0;i<4;i++){float ph=t*(.55+.35*float(i));vec2 o=vec2(ph*.6,ph*.35)*(i%2==0?1.:-1.);float e=.06;float n0=vn(q+o),nx=vn(q+o+vec2(e,0)),ny=vn(q+o+vec2(0,e));g+=vec2(nx-n0,ny-n0)/e*a*.22;q=mat2(.8,.6,-.6,.8)*q*2.13;a*=.62;}
    g*=s*mix(.25,1.,fd)*(vH.y>1.5?.45:1.);vec3 Nw=normalize(vec3(-g*.42-gw*1.5,1.));float nv=max(dot(Nw,V),.02);float F=.02+.98*pow(1.-nv,5.);vec3 R=reflect(-V,Nw);R.z=abs(R.z);vec3 rf=vH.y>0.?pano(normalize(vec3(R.xy,max(R.z,.015))),1.5):envR(R,vP,dist*.6,.05);
#ifdef FXH
    if(uFy.w>0.){vec2 q2=gl_FragCoord.xy*uMi.xy+vec2(dot(Nw.xy,uMr.xy),dot(Nw.xy,uMr.zw)*1.6)*uMi.z/(1.+dist*.018);vec4 mr=texture(uMir,clamp(q2,vec2(.003),vec2(.997)))*uMi.w*uFy.w;rf=rf*(1.-mr.a)+mr.rgb;}
#endif
    float edg=1.,vis=uMisc.w>=0.?sunVis(vP,vec3(0,0,1),lm.a):0.;
    vec3 bc=vec3(.011,.028,.025);float fo=0.;if(vH.y>0.){float d=shore(w);float sh=exp(-max(d,0.)/34.),mid=exp(-max(d,0.)/220.);bc=mix(mix(vec3(.007,.046,.058),vec3(.013,.115,.122),mid),vec3(.066,.265,.228),sh);if(dist<700.&&d<70.){float wv=6.*vn(vec2(w.x*.021,t*.03))+2.*vn(vec2(w.x*.11,3.));float ph=fract((d+wv+t*1.55)/17.);float cr=smoothstep(.80,.97,ph)*smoothstep(1.,.985,ph)+.55*smoothstep(.35,.95,ph)*step(ph,.97)*.35;float tx=vn(w*1.9+vec2(0.,t*.7))*.6+vn(w*5.3)*.4;fo=cr*smoothstep(48.,16.,d)*smoothstep(.30,.62,tx+.25*cr);fo=max(fo,smoothstep(3.2,.4,d+1.2*sin(t*.55+6.*vn(vec2(w.x*.03,1.))))*smoothstep(.28,.6,tx)*.8);fo*=.30+.70*smoothstep(.34,.62,vn(w*8.3+vec2(0.,t*.4))*.55+vn(w*19.)*.45);}}
    #ifdef WAVE
    {float cw=smoothstep(.115,.20,vA.x/max(waveA(w),.3))*smoothstep(80.,260.,shore(w));if(cw>0.){float tx=vn(w*.9+vec2(t*.3,0.))*.5+vn(w*3.1)*.5;fo=max(fo,cw*smoothstep(.56,.80,tx)*.55);}} // white caps
#endif
    if(uWn>1&&vH.y>0.&&dist<330.){float wk=0.;for(int i=0;i<11;i++){if(i>=uWn-1)break;vec4 A=uWk[i],B=uWk[i+1];vec2 ab=B.xy-A.xy,ap=w-A.xy;float k=clamp(dot(ap,ab)/max(dot(ab,ab),1e-3),0.,1.),ag=mix(A.z,B.z,k),st=mix(A.w,B.w,k),dd=length(ap-ab*k)/uWs,wd=.75+ag*.62;float fm=smoothstep(wd,wd*.30,dd)*exp(-ag*.50)*1.15,ar=smoothstep(.95,.05,abs(dd-1.2-ag*1.75))*exp(-ag*.62)*.75;wk=max(wk,max(fm,ar)*st);}
      if(wk>.01){float tx=vn(w*2.1+vec2(0.,t*.3))*.36+vn(w*6.7-vec2(t*.5,0.))*.34+vn(w*17.+t*.4)*.30;fo=max(fo,wk*smoothstep(.52-.48*wk,.96-.36*wk,tx+.10));}}
    vec3 ill=lm.rgb+uSunE*max(uSun.z,0.)*vis/PI;vec3 body=bc*ill;
#ifdef FX
    if(sea&&uFy.y>0.){float d=shore(w);if(d>-12.&&d<80.&&dist<420.){float zb=(vH.y>1.5?34.:-2.70)-max(d,0.)*.060-min(d,0.)*.068,h=max(vP.z-zb,0.),vz=max(V.z,.22);vec2 pb=w+Nw.xy*min(h,1.6)*.8-V.xy/vz*min(h,2.4)*.34;float n1=vn(pb*1.3),n2=vn(vec2(pb.x*.8+pb.y*.3,pb.y*4.2));vec3 bed=vec3(.60,.49,.355)*(.36+.14*n1+.12*n2);float cs=caus(pb*.62,t)*exp(-h*.30);bed*=ill*(1.+cs*2.5*uFy.y*(.35+.65*vis));float path=h*(1.+.85/vz);body=mix(body,bed*exp(-path*vec3(.52,.13,.12)),exp(-path*.30));edg=smoothstep(.0,.16,h);fo=max(fo,(1.-smoothstep(.02,.13+.09*vn(w*1.7+t*.3),h))*smoothstep(.30,.62,vn(w*5.1+vec2(t*.3,0.))*.6+vn(w*13.)*.4)*.8);}
      body+=uSunE*vec3(.010,.085,.066)*vis*uFy.y*smoothstep(.02,.34,gw.y*uSun.y+gw.x*uSun.x+.10*length(gw))*pow(sat(dot(-V.xy,normalize(uSun.xy+1e-4))*.5+.5),3.)*.35;} // light shining through the crests
#endif
    F*=edg;vec3 c=rf*F+body*(1.-F)+sunSpec(Nw,V,.11+.1*(1.-fd),vec3(.02))*uSunE*vis*edg;c=mix(c,vec3(.80,.84,.84)*ill,sat(fo));oC=vec4(fog(c,vP),1.);return;}
  vec3 T=vec3(1,0,0),B=vec3(0,1,0);
  if(ty==1||ty==2){
    float a=vA.x,b=vA.y,hw=vH.x,len=vH.y;int cls=ty==1?int(vK.z+.5):-1;bool cob=lay>1.5;
    if(cob){surf(w/2.,2.,alb,nt,ao,ro);alb*=.75+.5*big;nt*=.8;}
    else{vec3 a2;vec2 n2;float o2,r2;surf(w/2.7,0.,alb,nt,ao,ro);surf(mat2(.79,.61,-.61,.79)*w/3.9+.37,0.,a2,n2,o2,r2);float m=smoothstep(.40,.60,vn(w*.23+3.));alb=mix(alb,a2,m);nt=mix(nt,n2,m);ro=mix(ro,r2,m);alb=max(alb,vec3(.040,.039,.037));alb*=.80+.42*big;}
    if(ty==1){float e=len-b;float mrk=0.;vec3 mc=vec3(.62,.61,.58);float wear=.45+.55*smoothstep(.25,.62,vn(w*5.1)*.6+vn(w*1.1)*.4);
      float lw=cls==0?3.4:3.5,l0=cls==0?1.8:0.;float d1=1e3;for(int i=0;i<(cls==0?2:1);i++){float c=l0+lw*(float(i)+.5);d1=min(d1,abs(abs(abs(a)-c)-.78));}
      if(!cob){alb*=1.-.16*exp(-d1*d1*9.);float oil=cls==0?min(abs(abs(a)-3.5),abs(abs(a)-6.9)):abs(abs(a)-1.75);alb*=1.-.12*exp(-oil*oil*12.)*vn(w*2.3);}
      if(cls==0){mrk=max(mrk,ln(abs(a)-5.2,.06)*step(mod(b,10.),4.));mrk=max(mrk,ln(abs(a)-2.08,.06)*step(8.,min(b,e)));mrk=max(mrk,ln(abs(a)-8.45,.06));}
      else if(cls==1){mrk=max(mrk,ln(a,.06)*step(mod(b+1.5,6.),3.)*step(5.,min(b,e)));mrk=max(mrk,ln(abs(a)-3.62,.05)*step(6.,min(b,e))*step(mod(b,1.4),.9));mrk=max(mrk,bx(vec2(abs(a)-4.7,mod(b-7.9,6.3)-3.15),vec2(1.05,.05))*step(7.,min(b,e)));}
      float z=min(b,e);float sm=cob?.75:1.;mrk=max(mrk,sm*bx(vec2(mod(a+50.,1.)-.5,z-2.4),vec2(.25,1.5))*step(abs(a),hw-.3));
      float right=e<b?a:-a;if(cls<2&&right>l0+.1&&right<(cls==0?8.55:3.6))mrk=max(mrk,bx(vec2(0.,z-4.75),vec2(1.,.16)));
      if(!cob){vec2 pc=vec2(floor((a+hw)/3.4),floor(b/7.3)),pf=vec2((a+hw)-pc.x*3.4-1.7,b-pc.y*7.3-3.65);float ph=h12(pc+floor(w/200.)*7.+len);if(ph>.84&&z>6.){vec2 hs=vec2(.5+1.*h12(pc+3.),.7+2.4*h12(pc+9.));float p=bx(pf,hs);alb=mix(alb,alb*.62+.004,p*.85);float ed=bx(pf,hs+.025)-bx(pf,hs-.025);alb*=1.-.55*sat(ed);mrk*=1.-p*.9;}
        float mz=mod(b+len*3.,27.)-13.5;vec2 mp=vec2(a-(cls==0?-3.6:1.6),mz);float mr=length(mp);if(mr<.36){float r=smoothstep(.36,.35,mr);float pat=step(.5,fract(mp.x*13.))*step(.5,fract(mp.y*13.));alb=mix(alb,vec3(.055,.052,.05)*(.7+.5*pat),r);nt*=.2;ro=mix(ro,.42,r);alb*=1.-.7*smoothstep(.02,.0,abs(mr-.33));mrk*=1.-r;}}
      float gz=mod(b+9.,24.)-12.;vec2 gp=vec2(abs(a)-(hw-.28),gz);if(cls!=0||a>0.||true){float g=bx(gp,vec2(.17,.26));if(g>.01){float bar=step(.45,fract(gp.y*15.));alb=mix(alb,mix(vec3(.004),vec3(.07),bar),g);ro=mix(ro,.5,g);}}
      float edge=sat(1.-(hw-abs(a))/.9);alb*=1.-.38*edge*edge*(.6+.6*vn(w*3.));
      if(!cob&&hw-abs(a)<.26&&hw-abs(a)>.0){float j=step(.985,fract(b));alb=mix(alb,vec3(.17,.165,.155)*(1.-.5*j),.55);mrk=0.;}
      alb=mix(alb,mc,mrk*wear*(cob?.55:.9));nt*=1.-.5*mrk;ro=mix(ro,.62,mrk*.6);
    }else{float r=length(vA);alb*=.90+.12*vn(w*.7);vec2 mp=vA-vec2(1.3,-1.7);float mr=length(mp);float m=smoothstep(.36,.35,mr)*(cob?0.:1.);alb=mix(alb,vec3(.05)*(.8+.4*step(.5,fract(mp.x*13.))),m);}
  }else if(ty==3){vec2 q=vec2(vA.x,vA.y);surf(vec2(q.x,q.y+.1)/1.6,4.,alb,nt,ao,ro);alb=vec3(lum(alb))*vec3(.98,.96,.93)*1.02;float j=smoothstep(.008,.0,abs(fract(q.x)-.5)-.492);alb*=1.-.6*j*step(dist,40.);alb*=.7+.5*vn(w*2.3);nt*=.25;ao=1.;if(N.z<.5)alb*=.8;}
  else if(ty==5){alb=vec3(.10,.12,.05);nt=vec2(0);}
  else if(ty==7){float nr=1.-smoothstep(10.,60.,dist);float a0=vn(w*5.),a1=vn(w*17.),r0=vn(vec2(w.x*.7+w.y*.25,w.y*3.1));alb=vec3(.60,.49,.355)*(.80+.26*big+.10*a1);float e=.03;vec2 g=vec2(vn((w+vec2(e,0.))*5.)-a0,vn((w+vec2(0.,e))*5.)-a0)/e*.045+vec2(vn(vec2((w.x+e)*.7+w.y*.25,w.y*3.1))-r0,vn(vec2(w.x*.7+(w.y+e)*.25,(w.y+e)*3.1))-r0)/e*.040;nt=-g*nr;ro=.96;ao=.90+.10*a0;
    float n2=1.-smoothstep(4.,17.,dist);if(n2>0.){alb*=1.+n2*((vn(w*57.)-.5)*.20+(vn(w*139.+9.)-.5)*.34);
      for(int i=0;i<2;i++){vec2 s0=w/.74+float(i)*vec2(.43,.57),ce=floor(s0),fr=(fract(s0)-.5)*.74;float hh=h12(ce+float(i)*17.);if(hh<.42||vP.z<-2.2)continue;float an=hh*41.;fr+=(vec2(h12(ce+3.3),h12(ce+8.1))-.5)*.26;vec2 q=mat2(cos(an),sin(an),-sin(an),cos(an))*fr;q.x*=1.+.7*smoothstep(.02,-.10,q.y);float s=length(q/vec2(.066,.150))+.35*(vn(w*23.)-.5);float pit=smoothstep(1.30,.35,s),rim=pit*(1.-pit)*4.,lip=smoothstep(1.9,1.35,s)*smoothstep(1.0,1.35,s);nt+=(-rim*.30+lip*.12)*n2*fr/(length(fr)+1e-3);ao*=1.-.42*pit*n2;alb*=1.-.10*pit*n2;}}
    float t=uMisc.x,lv=-2.70+.13+.17*sin(t*.55+6.*vn(vec2(w.x*.03,1.)))+.05*vn(w*.6);float wz=smoothstep(-2.02,-2.38,vP.z+.10*vn(w*.35));alb*=mix(1.,.46,wz);ro=mix(ro,.34,wz);nt*=1.-.8*wz;sw=wz*.55;float fm=smoothstep(0.,.03,lv-vP.z);if(fm>0.){float tx=vn(w*2.3+vec2(0.,t*.4))*.6+vn(w*6.1)*.4;alb=mix(alb,vec3(.055,.10,.09),fm*.5);ro=mix(ro,.06,fm);nt*=1.-fm;sw=mix(sw,1.,fm);alb=mix(alb,vec3(.78,.80,.80),smoothstep(.11,.0,abs(lv-vP.z-.03))*smoothstep(.34,.6,tx)*fm);
#ifdef FX
      if(uFy.y>0.)alb*=1.+uFy.y*1.7*caus(w*.62,t)*smoothstep(.02,.22,lv-vP.z);
#endif
    }}
  else{float tl=vH.x;if(lay>9.5&&lay<10.5&&false)tl=2.;surf(vA/max(tl,.1),lay,alb,nt,ao,ro);
    if(lay<1.5){alb*=.66+.46*big;float sp=vn(w*9.);alb*=1.-.22*smoothstep(.72,.85,sp);}
    else if(lay<3.5&&lay>2.5){float p=vn(w*.13+5.)*.6+vn(w*.6)*.4;alb*=mix(vec3(.72,.78,.65),vec3(1.22,1.10,.92),p);vec3 a3;vec2 n3;float o3,r3;surf(w*mat2(.6,.8,-.8,.6)/2.3,3.,a3,n3,o3,r3);alb=mix(alb,a3*mix(vec3(.8),vec3(1.15),p),.5);alb=mix(vec3(lum(alb)),alb,.84)*vec3(1.05,.95,1.0);nt*=.7;}
    else alb*=(lay<4.5&&lay>3.5?.72:.80)*(.80+.42*big);
    if(ty==6){float e=max(abs(vA.x),abs(vA.y));float r=length(vA);vec2 g=vec2(atan(vA.y,vA.x)*14./6.2832*2.,r*13.);float bar=max(step(.42,fract(g.y)),step(.86,fract(g.x)));bool grate=r>.20&&e<.72;if(grate){alb=mix(alb*.25,vec3(.055,.05,.045),bar);ro=.55;}if(e>=.72)alb=vec3(.16,.155,.15);}
  }
  if(abs(N.z)<.5){T=normalize(cross(vec3(0,0,1),N));B=vec3(0,0,1);}
  float nf=1.-smoothstep(14.,55.,dist);nt*=nf;ao=mix(.92,ao,nf);
  float pud=0.,wt=0.;if(wet>0.&&N.z>.5&&ty!=5&&ty!=7){float lo=ty==1?smoothstep(vH.x-2.2,vH.x-.2,abs(vA.x))*.16:0.;pud=smoothstep(.60,.70,vn(w*.33+11.)*.62+vn(w*1.27)*.30+lo+.10*wet)*wet;if(lay>2.5&&lay<3.5)pud=0.;wt=wet;alb*=mix(1.,.62,wt)*mix(1.,.8,pud);nt*=1.-pud*.96;nt*=1.-.45*wt;ro=mix(mix(ro,.36,wt*.85),.035,pud);}if(sw>0.)wt=max(wt,sw);float gw=lay>2.5&&lay<3.5?.10:1.;
  vec3 Nm=normalize(T*nt.x+B*nt.y+N);
  float vis=uMisc.w>=0.&&dot(N,uSun)>0.?sunVis(vP,N,N.z>.5?lm.a:lm.a):0.;
  vec3 Es=uSunE*max(dot(Nm,uSun),0.)*vis;vec3 E=lm.rgb*(ao*(N.z>.5?1.:.75))+Es/PI+headE(vP,Nm);if(night>.5)E+=vec3(.0050,.0062,.0085)*ao*(lay>2.5&&lay<3.5?1.5:.5); // a little light of the evening sky, even under trees
  vec3 c=alb*E+sunSpec(Nm,V,max(ro,.05),vec3(.04))*uSunE*vis*(.35+.65*wt);float spg=0.; // how much it mirrors, for js/film.js
  float nv=max(dot(Nm,V),0.);float F=.04+.96*pow(1.-nv,5.)*(wt>0.?1.:(1.-ro)*.8);if(wt>0.||dist<60.){vec3 R=reflect(-V,normalize(mix(Nm,N,pud*.9)));R.z=abs(R.z);vec3 rf=envR(R,vP,dist*.8,wt>0.?mix(.42,.03,pud):ro);float mir=sat(F*(wt>0.?mix(.55,1.,pud)*gw:.35));c=mix(c,rf,mir);if(wt>0.&&sw<=0.)spg=mir*.96;}
  oC=vec4(fog(c+em,vP),1.-spg);
}`;

// ================================================================== props, trees, vehicles
// damaged cars: up to twelve dents. uDa centre and radius, uDb push and mark (below zero: broken window)
const S_DENT = `
#ifdef DENT
uniform int uDn;uniform vec4 uDa[12],uDb[12];
vec3 dentP(vec3 q,out float W){vec3 s=vec3(0.);W=0.;for(int i=0;i<12;i++){if(i>=uDn)break;vec3 d=(q-uDa[i].xyz)/uDa[i].w;float k=1.-dot(d,d);if(k<=0.||uDb[i].w<0.)continue;k*=k;float L=length(uDb[i].xyz);vec3 c=sin(q.yzx*vec3(21.,27.,33.)+q.zxy*vec3(13.,19.,16.)+float(i)*2.1);s+=uDb[i].xyz*k*(.85+.30*c.x)+c*L*k*.13;W=max(W,k*min(1.,L*5.+uDb[i].w));}float l=length(s);if(l>.55)s*=.55/l;return s;}
#endif
`;
const VS_PROP = S_DENT + S_NB + `
layout(location=0) in vec4 aPn;layout(location=2) in vec4 aMu;
layout(location=4) in vec4 iA;layout(location=5) in vec4 iB;layout(location=6) in vec4 iC;layout(location=7) in vec4 iD;
uniform mat4 uVP;uniform float uS;uniform vec4 uMat[108];uniform vec2 uMat2[108];uniform vec4 uMisc;uniform int uKind;
out vec3 vP,vN,vL;out vec2 vUV;out float vAO;flat out vec4 vC;flat out vec4 vK;
vec3 un(vec2 e){vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}
void main(){vec3 aP=aPn.xyz;vec2 aN=nb(aPn.w),aM=floor(aMu.xy*255.+.5),aUV=aMu.zw;vec4 p=vec4(aP*uS,1.);vL=p.xyz;int m=int(aM.y+.5);
#ifdef DENT
  {float W;p.xyz+=dentP(vL,W);}
#endif
  if(m==71){float t=uMisc.x,h=aP.z;p.xy+=vec2(sin(t*1.9+iA.w*1.3+iB.w*.7),cos(t*1.5+iB.w*1.1))*h*h*.030;}
  if(m>108&&m<114){float t=uMisc.x,h=p.z;float a=sin(t*1.6+iA.w*.8+iB.w*.5)+.5*sin(t*3.7+iB.w*2.1+aP.x*5.);p.xy+=vec2(a,.6*a+.4*cos(t*2.3+iA.w))*h*h*.045/(1.+h*.6);}
  if(m==41){float t=uMisc.x;vec3 o=vec3(iA.w,iB.w,iC.w);float a=sin(t*1.7+o.x*.7+aP.x*9.)+.5*sin(t*4.1+aP.y*14.+o.y);p.xy+=a*.016*(p.z*.12+.4);}
  vP=vec3(dot(iA,p),dot(iB,p),dot(iC,p));vec3 n=un(aN);vN=vec3(dot(iA.xyz,n),dot(iB.xyz,n),dot(iC.xyz,n));vUV=aUV;vAO=aM.x/255.;vec4 M=uMat[min(m,107)];vec2 M2=uMat2[min(m,107)];vec3 c=M.rgb;if(M2.y<0.){c=iD.rgb;M2.y=0.;}if(m>107){c=m==111?vec3(.070,.128,.028):m==112?vec3(.40,.32,.15):m==113?vec3(.72,.42,.03):iD.rgb;M=vec4(c,m==108?.35:.8);M2=vec2(0.);}
  vC=vec4(c,M.a);vK=vec4(float(m),M2,iD.w);gl_Position=uVP*vec4(vP,1.);}`;

const S_SIGNAL = `
// traffic light phases: 0 red 1 amber 2 green for road axis ax (0 = north-south); cycle 40 s
int phase(float id,float t){float ax=id>=128.?1.:0.;float j=id-ax*128.;float jx=mod(j,9.),jy=floor(j/9.);float c=mod(t+jx*7.+jy*11.+ax*20.,40.);return c<15.?2:(c<17.5?1:0);}`;

const FS_PROP = S_COMMON + S_SIGNAL + S_DENT + `
in vec3 vP,vN;in vec2 vUV;in float vAO;flat in vec4 vC;flat in vec4 vK;
uniform sampler2D uLA,uLB,uSign;uniform int uKind;uniform vec4 uSignR,uRf;uniform float uAlpha,uIn,uOpen;in vec3 vL;
layout(location=0) out vec4 oC;
#ifdef ROOM
// rooms of houses: light is baked into the corners (sky, lamps A, lamps B), patterns are drawn here, moving spots for the club
uniform vec3 uRmD,uRmA,uRmB;uniform float uRmS,uDim;uniform int uSpN;uniform vec4 uSpP[6],uSpD[6];uniform vec3 uSpC[6];uniform float uBeat;
uniform vec4 uBall;
uniform vec4 uKab; // aircraft cabin: direction of the sun in its own space, w 1: the sun only comes through the windows
float kabVis(vec3 l){float s=uKab.x>0.?1.:-1.,t=(s*1.87-l.x)/(abs(uKab.x)<.001?.001*s:uKab.x);vec3 h=l+uKab.xyz*t;float i=clamp(floor((11.9-h.y)/.53+.5),0.,39.),j=39.-i,w=.004+.011*t;vec2 q=abs(vec2(h.y-11.9+i*.53,h.z-3.91))-vec2(.025,.115);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.112;if(s>0.&&abs(mod(j,5.)-3.)<.5)d=max(d,h.z-4.145+.10*(1.+mod(j,3.)));return smoothstep(w,-w,d)*step(0.,t);}
float jnt(float f,float w){return smoothstep(w,0.,min(f,1.-f));}
vec3 hue(float h){return clamp(abs(fract(h+vec3(0.,.6667,.3333))*6.-3.)-1.,0.,1.);}
vec3 spotE(vec3 P,vec3 N){vec3 s=vec3(0);for(int i=0;i<6;i++){if(i>=uSpN)break;vec3 l=uSpP[i].xyz-P;float d2=dot(l,l);l/=sqrt(d2);float c=dot(-l,uSpD[i].xyz);s+=uSpC[i]*smoothstep(uSpD[i].w,mix(uSpD[i].w,1.,.55),c)*max(dot(N,l),0.)/(1.+d2*.06);}
  if(uBall.w>0.){vec3 d=P-uBall.xyz;float r=length(d);d/=r;float b=acos(clamp(d.z,-1.,1.))*5.093;vec2 g=vec2(atan(d.y,d.x)*5.093+uBeat*.35,b),f=fract(g)-.5;float h=h12(vec2(mod(floor(g.x),32.),floor(g.y)*7.));s+=(hue(h*7.)*.45+.55)*step(.5,h)*smoothstep(.20,.12,max(abs(f.x)*sin(b/5.093),abs(f.y)))*uBall.w*max(dot(N,-d),0.)/(1.+r*r*.10);} // dots of the mirror ball
  return s;}
#endif
#ifdef CABIN
// inside a car: sun through the windows from an own small shadow map, daylight by baked window visibility, reflections only where a ray finds a window
uniform mat4 uCabM;uniform sampler2DShadow uShC;uniform vec3 uCX,uCY,uCZ,uCO,uHide,uRoof,uThr,uAmbC;uniform float uDec;
float cabVis(vec3 P,vec3 N){vec4 s=uCabM*vec4(P+N*.0030,1.);vec3 q=s.xyz*.5+.5;float a=ign(gl_FragCoord.xy+uJf)*6.2832;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a))*(1.6/float(textureSize(uShC,0).x));return .25*(texture(uShC,vec3(q.xy+R*vec2(.6,.25),q.z))+texture(uShC,vec3(q.xy+R*vec2(-.6,-.25),q.z))+texture(uShC,vec3(q.xy+R*vec2(-.25,.7),q.z))+texture(uShC,vec3(q.xy+R*vec2(.25,-.7),q.z)));}
float winO(vec3 l,vec3 d,float s){float w=0.;const vec3 n=vec3(0.,.416,.909);float q=dot(n,d);
  if(q>.01){vec3 h=l+d*((.309-dot(n,l))/q);float hw=mix(.735,.580,clamp((h.z+.19)/.36,0.,1.));w=smoothstep(s,-s,abs(h.x)-hw)*smoothstep(-s,s,h.z+.185)*smoothstep(s,-s,h.z-.165);}
  if(abs(d.x)>.01){float t=(sign(d.x)*.73-l.x)/d.x;vec3 h=l+d*t;float k=smoothstep(-s,s,h.z+.18)*smoothstep(s,-s,h.z-.15)*smoothstep(s,-s,h.y-(.69-(h.z+.18)*1.75))*smoothstep(-s,s,h.y+1.1);k*=1.-smoothstep(.07+s,.05-s,abs(h.y+.35));w=max(w,k*step(0.,t));}
  if(d.y<-.01){vec3 h=l+d*((-1.5-l.y)/d.y);w=max(w,smoothstep(s,-s,abs(h.x)-.58)*smoothstep(-s,s,h.z+.14)*smoothstep(s,-s,h.z-.14));}return w;}
void bump(inout vec3 N,float h){vec3 a=dFdx(vP),b=dFdy(vP);float x=dFdx(h),y=dFdy(h);vec3 p=cross(b,N),q=cross(N,a);float d=dot(a,p);N=normalize(abs(d)*N-sign(d)*(x*p+y*q));}
#endif
void main(){
  vec3 V=uCam-vP;float dist=length(V);V/=dist;vec3 N=normalize(vN);int m=int(vK.x+.5);vec3 alb=vC.rgb;float ro=vC.a,me=vK.y,ems=vK.z,ao=vAO,al=1.,tr=0.;float st=vK.w;vec3 em=vec3(0);float night=uFogP.z;
  if(uOpen>0.&&(vL.z>1.06&&vL.y<.24||vL.z>.925&&vL.y<-.34
#ifdef GLASS
  ||vL.y<.82&&abs(vL.x)>.70
#endif
  ))discard; // roof down
#ifdef DENT
#ifdef GLASS
  float crk=0.;{vec3 nl=normalize(cross(dFdx(vL),dFdy(vL))),T=normalize(cross(nl,vec3(.13,.21,1.))),B=cross(nl,T);float px=dist*uMisc.y;
    for(int i=0;i<12;i++){if(i>=uDn)break;vec3 d=vL-uDa[i].xyz;float R0=uDa[i].w*1.2,r=length(d),L=length(uDb[i].xyz);if(r>R0||uDb[i].w>=0.&&(uDb[i].w>.1||L>.004&&L<.13))continue;float r2=length(vec2(dot(d,T),dot(d,B)))+1e-4,an=atan(dot(d,B),dot(d,T))/6.2832,sd=float(i)*3.7+uDa[i].x*9.;
      if(uDb[i].w<0.){if(r+vn(vec2(an*19.,sd))*.16<R0*.86)discard;crk=max(crk,smoothstep(.035,.0,r+vn(vec2(an*19.,sd))*.16-R0*.86)*.8);continue;}
      float t=an*11.+vn(vec2(r2*8.,sd))*1.3,e=min(fract(t),1.-fract(t))*6.2832*r2/11.,w=.0007+px*.12;float l=smoothstep(w+px,w,e);
      float q=r2*(1.+.35*(vn(vec2(floor(t)*1.7,sd))-.5))/.085,e2=min(fract(q),1.-fract(q))*.085;l=max(l,smoothstep(w+px,w,e2)*step(.55,h12(vec2(floor(q)+sd,floor(t))))*step(r2,R0*.62));
      l=max(l,smoothstep(.055,.015,r2+vn(vL.xz*60.)*.03));crk=max(crk,l*smoothstep(0.,.35,1.-r2/R0));}}
#endif
  float scr=0.,dW=0.;
#endif
  float leaf=0.;
  if(m==41||uKind==3){vec2 q=uKind==3?vUV:vec2(vUV.x*.5,vUV.y);vec3 p1=dFdx(vP),p2=dFdy(vP);vec2 u1=dFdx(q),u2=dFdy(q),tz=vec2(textureSize(uLA,0));vec4 A=texture(uLA,q),M=texture(uLB,q);al=A.a;
    float lod=.5*log2(max(max(dot(u1*tz,u1*tz),dot(u2*tz,u2*tz)),1.));
#ifndef GLASS
    float cx=uKind==3?.25:q.y<.5?(q.x<.25?.16:.34):(q.x<.25?.0:.10);al*=1.+min(.30*lod,cx);float w=fwidth(al);al=clamp((al-.45)/max(w,.05)+.5,0.,1.);if(al<.02)discard;
#endif
    alb=A.rgb*A.rgb;if(uKind==3){vec3 n=M.xyz*2.-1.;vec3 f=normalize(vec3(V.xy,0.)),r=vec3(-f.y,f.x,0.);N=normalize(r*n.x+vec3(0,0,1)*n.y+f*n.z);ao=1.;tr=.8;ro=.7;leaf=.6;}
    else{float de=u1.x*u2.y-u2.x*u1.y,sg=de<0.?-1.:1.;vec3 T=normalize(p1*u2.y-p2*u1.y)*sg,B=normalize(p2*u1.x-p1*u2.x)*sg;vec2 ln=(M.xy*2.-1.);vec3 C=cross(T,B);C*=dot(C,V)<0.?-1.:1.;N=normalize(N*.80+(T*ln.x-B*ln.y)*.95+C*.18);ao*=.30+.70*M.z;tr=1.;ro=.46;leaf=1.;}
    alb*=mix(vec3(.84,.92,.82),vec3(1.14,1.06,1.),h12(floor(vP.xy*.2)));me=0.;ems=0.;}
  else if(m==40){vec2 q=normalize(vN.xy+1e-4);float nr=1.-smoothstep(18.,40.,dist),z=vP.z;vec2 k=q*5.5+vec2(z*.62,-z*.45)+floor(vP.xy*.25);float g=1.-abs(vn(k)*2.-1.),g2=1.-abs(vn(k*2.3+vec2(z*2.1,7.))*2.-1.);float h=1.-smoothstep(.62,1.,g)*.75-smoothstep(.70,1.,g2)*.38;h=mix(.72,h,nr);alb*=(.34+.68*h)*(.82+.36*vn(vec2(q.x*9.+z*7.,q.y*9.-z*5.)));alb=mix(alb,vec3(.075,.085,.045),.35*smoothstep(.45,.8,vn(vP.xy*1.7+z*.8)));
    vec3 sx=dFdx(vP),sy=dFdy(vP);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(sy,N),r2=cross(N,sx);float d0=dot(sx,r1);N=normalize(abs(d0)*N-sign(d0)*(hx*r1+hy*r2)*.022*nr);ao*=.55+.45*h;ro=.95;}
  else if(m==54){vec4 r=uSignR;float i=floor(mod(st+.5,64.)),u=vUV.x;if(uKind==7){u*=3.;i+=floor(u);u=fract(u);}vec2 q=vec2((r.x+(mod(i,r.w)+clamp(u,.01,.99))*r.z),r.y+((uKind==1||uKind==7)?clamp(vUV.y,.01,.99)*r.z*1.75:(floor(i/r.w)+clamp(vUV.y,.01,.99))*r.z));vec4 A=textureLod(uSign,q,clamp(log2(dist*uMisc.y*420.),0.,5.));alb=pow(A.rgb,vec3(2.2));ro=.4;em=alb*night*(uKind==1||uKind==7?.05:.035);}
  else if(m==69){float s=step(.5,fract(vUV.x*(uKind==5?4.:6.)));alb=mix(alb,vec3(.72,.70,.64),s*.85);tr=.35;ro=.9;}
  else if(m==44){em=vec3(1.,.80,.54)*(night>.5?.9:.0);alb=vec3(.7);}
  else if(m>=45&&m<=47){int p=phase(st,uMisc.x);bool on=(m==45&&p==0)||(m==46&&p==1)||(m==47&&p==2);vec3 c=m==45?vec3(1.,.05,.02):m==46?vec3(1.,.42,.02):vec3(.04,.9,.42);alb=c*.06;if(on)em=c*(night>.5?.22:1.7);}
  else if(m==60||m==61){int p=phase(st,uMisc.x);bool go=p==0&&phase(st>=128.?st-128.:st+128.,uMisc.x)==2;bool on=(m==60&&!go)||(m==61&&go);vec3 c=m==60?vec3(1.,.05,.02):vec3(.04,.9,.42);alb=c*.05;if(on)em=c*(night>.5?.18:1.3);}
  else if(m==12){int b=int(st+.5);bool br=(b&1)!=0;em=vec3(1.,.03,.02)*(br?(night>.5?.42:2.4):(night>.5?.08:.12));}
  else if(m==11){int b=int(st+.5);bool on=(b&4)!=0;if(on)em=vec3(1.,.32,.02)*step(.5,fract(uMisc.x*1.5))*(night>.5?.4:5.);}
  else if(m==24||m==13){int b=int(st+.5);if((b&2)!=0)em=vec3(1.,.95,.88)*(night>.5?1.6:3.)*(m==24?1.:.35);}
  else if(m==26)em=vec3(1.,.5,.05)*(night>.5?.12:1.2)*step(.5,fract(vP.z*14.));
  else if(m==27)em=vec3(1.,.75,.25)*(night>.5?.2:.4);
  else if(m==66){vec2 q=vL.xy+vL.z*vec2(.3,.7);float ld=smoothstep(.55,.57,vn(q*7.+3.)*.7+vn(q*23.)*.3),px=dist*uMisc.y;vec2 g=abs(fract(q*11.)-.5);float l=smoothstep(.485-px*6.,.497,max(g.x,g.y))*.35+smoothstep(.03+px*9.,.0,abs(fract(length(q-vec2(.2,.4))*6.)-.5))*.25;em=(mix(vec3(.05,.26,.42),vec3(.42,.46,.22),ld)+vec3(.35,.75,.85)*l)*(night>.5?.16:.85);alb=vec3(.02);}
  else if(m==67)em=vec3(.35,.75,1.)*(night>.5?.8:6.);
  else if(m==104)em=vec3(.07,1.,.60)*(night>.5?.62:4.2);
  else if(m==107)em=vec3(1.,.10,.46)*(night>.5?.62:4.2);
  else if(m==106){float rr=abs(N.y)>.75&&abs(vL.x)+abs(vL.z)>60.?length(vL.xz):length(vL.xy);bool wh=rr==length(vL.xz)&&abs(N.y)>.75;vec2 c=wh?vec2(atan(vL.z,vL.x)*30.,(rr-85.)/3.7):vec2(atan(vL.y,vL.x)*floor(rr/5.+.5)*2.,vL.z/3.2);vec2 i=floor(c),f=abs(fract(c)-.5);float hh=h12(i*1.7+3.),w=dist*uMisc.y*.35;float in_=smoothstep(.40+w,.34-w,f.x)*smoothstep(.36+w,.28-w,f.y);vec3 lc=hh>.80?vec3(.42,.78,1.):hh>.70?vec3(1.,.30,.62):vec3(1.,.74,.42);em=lc*in_*step(.24,hh)*(.45+.9*fract(hh*7.3))*(night>.5?.5:3.0);alb=mix(vec3(.10,.10,.115),vec3(.02),in_);ro=.3;}
  else if(m==70){alb=vec3(.03);if(st>6.5&&st<7.5&&night>.5){float u=abs(N.x)>.6?vL.y:vL.x,h=h12(vec2(floor(u/3.1),floor(vL.z/2.7)*3.+1.));em=vec3(1.,.56,.24)*step(.30,h)*(.055+.10*h)*(.55+.60*vn(vec2(u*1.7,vL.z*2.3)))*smoothstep(.0,.12,abs(fract(u/3.1)-.5)*-1.+.5);}}
  else if(m==90){vec2 g=abs(fract(vec2(vL.x*1.7,vL.y*.86))-.5);float w=fwidth(vL.x*1.7)+.004,l=max(smoothstep(.47-w,.49,g.x),smoothstep(.485-w,.495,g.y));alb=mix(vec3(.010,.016,.060),vec3(.36,.36,.34),l*.7);}
  else if(m==91){float k=smoothstep(.93,.98,fract(uMisc.x*.75+st*.37));em=vec3(1.,.06,.03)*k*(night>.5?3.:14.);alb=vec3(.3,.02,.01);}
  else if(m==92){float h=abs(N.x)>.7?vL.y:vL.x;vec2 g=abs(fract(vec2(h/2.4,vL.z/3.))-.5);float w=dist*uMisc.y,l=max(smoothstep(.482-w*.4,.490,g.x),smoothstep(.480-w*.3,.488,g.y));float f=vn(vec2(floor(h/2.4),floor(vL.z/3.))*3.1);vec2 i=reflect(-V,N).xz;float dp=.5+.5*sin(h*.8+V.x*4.)*cos(vL.z*1.7+V.z*3.);em=mix(vec3(1.,.80,.56)*(night>.5?.050+.05*f:.10)*(.5+.6*dp),vec3(0),l);alb=mix(vec3(.02,.028,.03),vec3(.62),l);ro=mix(.04,.4,l);}
  else if(m==95){em=vec3(1.,.97,.90)*2.6;}
#ifndef CABIN
  else if(m==98||m==99){int b=int(st+.5);float f=fract(uMisc.x*1.35+(m==99?.5:0.));if((b&8)!=0)em=(m==98?vec3(1.,.02,.01):vec3(.04,.14,1.))*step(f,.5)*step(.5,fract(f*6.))*(night>.5?1.3:14.);}
  else if(m==100)em=vec3(1.,.30,.035)*(night>.5?.42:3.2);
  else if(m==101){int b=int(st+.5);em=vec3(1.,.30,.05)*((b&8)!=0?(night>.5?2.6:22.):(night>.5?.006:.05));}
#endif
  else if(m==93){em=vec3(1.,.42,.12)*st*(night>.5?1.2:9.);}
  else if(m==38){vec2 g=abs(fract(vL.xy*3.2)-.5);alb*=.8+.4*h12(floor(vL.xy*3.2));alb*=1.-.4*smoothstep(.46,.49,max(g.x,g.y))*step(dist,30.);}
  else if(m==72){alb=vec3(.03);em=vec3(1.,.82,.58)*(night>.5?.050:.16);}
  else if(m==58){vec2 g=vec2(vn(vP.xy*5.+uMisc.x*1.3),vn(vP.yx*5.-uMisc.x*1.1))-.5;N=normalize(N+vec3(g*.22,0.));ro=.06;
#ifdef FX
    vec2 pf=vL.xy+g*.18;vec2 tl=abs(fract(pf*3.2)-.5);float ln=smoothstep(.455,.49,max(tl.x,tl.y))*(1.-smoothstep(12.,40.,dist));alb=mix(vec3(.045,.30,.33),vec3(.16,.44,.45),ln);alb*=1.+uFy.y*1.9*caus(pf*.95,uMisc.x);
#else
    alb=vec3(.02,.05,.055);
#endif
  }
  else if(m==48||m==63){float g=vn(vec2(vP.x+vP.y,vP.z)*vec2(9.,60.));alb*=.75+.5*g;}
  else if(m==202){float p=fract(st*17.3),x=abs(vUV.x),z=vUV.y;if(x<1.){float w=fract(st*41.7);vec3 sh=w<.4?vec3(.62,.61,.58):w<.6?vec3(.30,.38,.48):w<.8?vec3(.03):vec3(.35,.12,.09);
    if(p<.20){float e=.030+.085*smoothstep(1.02,1.42,z);float k=smoothstep(e+.004,e,x);alb=mix(alb,sh,k);alb*=1.-.55*smoothstep(.007,.0,abs(x-e-.003));}
    else if(p<.36){alb=mix(alb,sh,step(.55,fract(z*8.5))*.85);}
    else if(p<.70){alb*=1.-.5*smoothstep(.0035,.0015,x);alb*=1.-.6*smoothstep(.009,.006,length(vec2(x,mod(z,.105)-.05)));}}
    if(p>.70&&p<.90){float ux=vUV.x>5.?vUV.x-7.:vUV.x;float f=vn(vec2(ux*14.+st*90.,z*14.)),g=vn(vec2(ux*31.,z*31.+st*50.));alb=mix(alb,vec3(.62,.60,.55),smoothstep(.58,.64,f));alb=mix(alb,vec3(.60,.30,.04),smoothstep(.74,.79,f));alb=mix(alb,vec3(.05,.20,.08),smoothstep(.70,.75,g)*step(f,.58));}
    alb*=.93+.12*vn(vP.xy*170.+vP.z*230.);
    float xr=abs(vUV.x>5.?vUV.x-10.:vUV.x),sl=fract(st*11.9),cu=sl<.28?.207:sl<.84?.305:9.;if(xr>cu&&z>.98){alb=mix(alb*.4,mix(vec3(.56,.34,.24),vec3(.13,.068,.045),pow(fract(st*7.13),2.)),smoothstep(cu,cu+.007,xr));ro=.58;}}
  else if(m==203){float z=vUV.y,sh=fract(st*19.7),cu=sh<.34?.57:sh<.52?.76:0.;alb*=.93+.12*vn(vP.xy*170.+vP.z*230.);if(z<cu){alb=mix(alb*.4,mix(vec3(.56,.34,.24),vec3(.13,.068,.045),pow(fract(st*7.13),2.)),smoothstep(cu,cu-.008,z));ro=.58;}}
  else if(m==109||m==111||m==112){tr=.95;ro=.62;ao=.30+.70*vAO;alb*=.55+.60*vAO;alb*=.86+.28*h12(floor(vP.xy*1.3));}
  else if(m==110||m==113){tr=.75;ro=.7;alb*=.80+.25*vAO;}
  else if(m==108){em=vC.rgb*(night>.5?1.15:3.6);alb=vC.rgb*.25;}
  else if(m==71){tr=.9;ro=.85;alb=mix(vec3(.050,.076,.022),vec3(.132,.172,.056),vAO)*(.80+.45*vC.r);alb=mix(alb,vec3(.20,.17,.07)*vAO,vC.g*.6);ao=.62+.38*vAO;N=normalize(vec3(N.xy*.35,1.));}
  if(!gl_FrontFacing&&m!=41&&m!=71&&uKind!=3&&(m<109||m>113))N=-N;
#ifdef ROOM
  if(m>=120){float px=dist*uMisc.y;vec2 q=abs(N.z)>.6?vL.xy:vec2(abs(N.x)>.6?vL.y:vL.x,vL.z);float lit=night>.5?.30:1.;
    if(m<=121){vec2 b=vec2(q.x/.13,q.y/1.3);float r=floor(b.x);b.y+=h12(vec2(r,3.))*5.;float h=h12(vec2(r,floor(b.y)));float g=vn(vec2(q.x*70.,q.y*2.5+h*40.))*.6+vn(vec2(q.x*190.,q.y*9.+h*30.))*.4;float j=max(jnt(fract(b.x),.03+px*4.),jnt(fract(b.y),.004+px*.5)*.8)*smoothstep(.03,.006,px);alb=(m==120?vec3(.37,.21,.105):vec3(.10,.056,.032))*(.66+.50*h)*(.74+.52*g);alb*=1.-.6*j;ro=(m==120?.32:.24)+.14*g;}
    else if(m==122){vec2 t=q/.6,c=floor(t),f=fract(t);float k=mod(c.x+c.y,2.),v=1.-abs(vn(q*2.3+vn(q*5.)*1.7+c*9.)*2.-1.);alb=k>.5?vec3(.62,.60,.56)*(1.-.28*pow(v,6.)):vec3(.020,.021,.024)+.25*pow(v,14.);float j=max(jnt(f.x,.006+px*.8),jnt(f.y,.006+px*.8));alb=mix(alb,vec3(.18),j*.7);ro=.12+.2*j;}
    else if(m==123){float a=vn(q*38.),b=vn(q*61.+9.),c=vn(q*23.+5.);alb=vec3(.56,.54,.50);alb=mix(alb,vec3(.24,.13,.10),smoothstep(.70,.74+px*6.,a));alb=mix(alb,vec3(.11,.18,.17),smoothstep(.72,.76+px*6.,b));alb=mix(alb,vec3(.74,.70,.60),smoothstep(.72,.76+px*6.,c));vec2 f=fract(q/1.2);alb*=1.-.5*max(jnt(f.x,.003+px*.5),jnt(f.y,.003+px*.5));ro=.20;}
    else if(m==124){vec2 t=vec2(q.x/.15,q.y/.075);t.x+=.5*mod(floor(t.y),2.);vec2 f=fract(t);float j=max(jnt(f.x,.02+px*3.),jnt(f.y,.04+px*6.))*smoothstep(.05,.015,px);alb=mix(vec3(.74,.75,.72)*(.92+.12*h12(floor(t))),vec3(.30),j);ro=mix(.12,.8,j);}
    else if(m==125){vec2 t=vec2(q.x/.225,q.y/.078);t.x+=.5*mod(floor(t.y),2.);vec2 f=fract(t);float j=max(jnt(f.x,.03+px*2.),jnt(f.y,.09+px*5.))*smoothstep(.07,.02,px);alb=mix(vec3(.36,.125,.075)*(.6+.7*h12(floor(t)))*(.8+.4*vn(q*60.)),vec3(.42,.39,.34),j*.85);ro=.88;}
    else if(m==126){vec2 c=q/vec2(.50,.70);c.x+=.5*mod(floor(c.y),2.);vec2 t=fract(c)-.5;float r=length(t*vec2(1.1,1.)),a=atan(t.x,t.y),w=.010+px*1.5;float k=max(smoothstep(w+.006,.006,abs(r-.27-.07*sin(a*6.))),smoothstep(w+.005,.005,abs(r-.12+.04*cos(a*4.))));alb=mix(vC.rgb*(.92+.10*vn(q*40.)),vec3(.55,.40,.18),k*.62*smoothstep(.03,.008,px));ro=mix(.85,.35,k);}
    else if(m==127){float w=.036,u=q.x/w,i=floor(u),f=fract(u),s=floor(q.y/.34),h=h12(vec2(i,s*7.+3.)),y=fract(q.y/.34)*.34,H=.20+.09*h12(vec2(i*1.7,s+5.));vec3 c=h<.18?vec3(.30,.045,.035):h<.34?vec3(.035,.10,.17):h<.48?vec3(.05,.14,.08):h<.62?vec3(.34,.24,.10):h<.74?vec3(.42,.39,.33):h<.86?vec3(.06,.055,.06):vec3(.20,.09,.05);float e=smoothstep(.0,.18,min(f,1.-f));alb=c*(.35+.65*e);alb=mix(alb,vec3(.50,.40,.20),step(.55,h12(vec2(i,s+9.)))*smoothstep(.006,.004,abs(y-.70*H))*.8);alb=mix(alb,vec3(.55),step(.7,h12(vec2(i+4.,s)))*smoothstep(.022,.020,abs(y-.38*H))*step(.2,f)*step(f,.8)*.8);float up=smoothstep(H-.004,H+.004,y);alb=mix(alb,vec3(.012,.009,.007),up);alb=mix(alb,vec3(.13,.09,.06),smoothstep(.01,.05,px)*.8);ro=.6;}
    else if(m==128){float s=floor(q.y/.38),y=fract(q.y/.38)*.38,w=.10+.09*h12(vec2(s,floor(q.x/1.2)*3.1)),u=q.x/w,i=floor(u),f=fract(u);float g=floor(i/3.),h=h12(vec2(g,s*5.+1.)),h2=h12(vec2(g+31.,s*3.)),H=.20+.13*h2;vec3 c=h<.20?vec3(.62,.60,.55):h<.36?vec3(.42,.035,.03):h<.50?vec3(.035,.075,.22):h<.62?vec3(.60,.40,.06):h<.74?vec3(.30,.19,.10):h<.86?vec3(.06,.20,.07):vec3(.45,.20,.05),c2=h<.20?(h2>.5?vec3(.42,.04,.03):vec3(.05,.15,.32)):h2>.45?vec3(.66,.64,.58):vec3(.05,.045,.05);alb=mix(c,c2,smoothstep(.055,.052,abs(y-H*.52)));alb=mix(alb,h>.5?vec3(.72,.10,.05):vec3(.78,.62,.10),smoothstep(.034,.031,length(vec2((f-.5)*w,y-H*.55))));alb*=.35+.65*smoothstep(.0,.07,min(f,1.-f));float up=smoothstep(H-.003,H+.003,y);alb=mix(alb,vec3(.03),up);alb=mix(alb,vec3(.20,.17,.14),smoothstep(.012,.06,px)*.85);ro=mix(.35,.9,up);}
    else if(m==129){float s=floor(q.y/.40),y=fract(q.y/.40)*.40,u=q.x/.088,i=floor(u),f=(fract(u)-.5)*.088,h=h12(vec2(i,s*3.+2.)),B=.17+.05*h12(vec2(i,s)),hw=y<B?.034:y<B+.05?mix(.034,.011,(y-B)/.05):y<B+.13?.011:0.;float in_=smoothstep(.0025+px,.0,abs(f)-hw);vec3 c=h<.3?vec3(.02,.12,.04):h<.55?vec3(.26,.10,.015):h<.7?vec3(.30,.02,.02):h<.85?vec3(.45,.48,.46):vec3(.02,.05,.14);float hl=smoothstep(.006,.0,abs(f+hw*.55));float lk=h12(vec2(i+9.,s));vec3 lb=lk<.62?vec3(.62,.58,.48):lk<.76?vec3(.30,.03,.03):lk<.88?vec3(.05,.08,.18):vec3(.45,.32,.10);c=mix(c,lb,step(abs(y-B*.55),.045)*step(abs(f),.030));alb=mix(vec3(.02,.015,.012),c,in_);em=c*in_*(.30+1.2*hl)*lit*.55;ro=mix(.8,.1,in_);}
    else if(m==130||m==131){alb=(m==130?vec3(.72,.70,.66):vC.rgb)*(.96+.05*vn(q*7.)+.03*vn(q*90.));ro=.92;}
    else if(m==132){vec2 f=fract(q/.6);float j=max(jnt(f.x,.014+px),jnt(f.y,.014+px));alb=mix(vec3(.70,.69,.67)*(1.-.35*step(.80,vn(q*70.))*smoothstep(.01,.003,px)),vec3(.52),j);ro=.95;}
    else if(m==133){vec2 t=q/.8,f=fract(t)-.5;float d=abs(f.x)+abs(f.y),w=.02+px;float k=max(smoothstep(w,.0,abs(d-.36)-.02),smoothstep(w,.0,d-.13));alb=mix(vC.rgb,vC.rgb*2.4+vec3(.05,.035,.01),k*.8)*(.72+.5*vn(q*190.)*smoothstep(.01,.002,px)+.25*smoothstep(.002,.01,px));ro=1.;}
    else if(m==134){vec2 t=q/.75,c=floor(t),f=fract(t);float b=floor(uBeat),h=h12(c+b*7.3),k=smoothstep(.0,.35,1.-fract(uBeat)),pt=step(.5,fract((c.x+c.y+b)*.25))*.5+h*.5;vec3 co=hue(h12(vec2(b*.37+floor(h*3.),1.7))*.6+.55);float j=max(jnt(f.x,.03+px),jnt(f.y,.03+px)),g=1.-.55*smoothstep(.0,.7,length(f-.5));em=co*(.12+1.1*pt*pt*(.35+.65*k))*g*(1.-j)*(night>.5?.55:2.6);alb=vec3(.02);ro=.10;}
    else if(m==135){vec2 c=floor(q/vec2(1.05,2.)),s=q/.0125,p=floor(s);float h=h12(c+vec2(floor(vP.x*.95),3.)),T=uMisc.x,rw=floor(p.y/7.),cl=floor((p.x+floor(sin(T*.8+h*9.)*6.))/9.),x=abs(mod(p.x+floor(sin(T*.8+h*9.)*6.),9.)-4.),y=mod(p.y,7.),t=floor(T*2.);float on=step(.5,h12(vec2(x+h*40.,y+rw*7.+mod(t,2.)*3.)))*step(y,5.)*step(x,3.5)*step(.25,h12(vec2(cl,rw+floor(T*.15))));vec3 co=hue(h+rw*.13);float st=step(.985,h12(p+floor(T*3.)));vec2 f=fract(s);em=(co*on+vec3(.7)*st+vec3(.015,.02,.05)+hue(h+.5)*.05)*mix(1.,step(.12,f.y),smoothstep(.006,.002,px))*(night>.5?.35:1.9);alb=vec3(.01);ro=.08;}
    else if(m==136){float f=fract(q.x/.09);float k=smoothstep(.0,.10+px*8.,f)*smoothstep(.70,.60-px*8.,f),h=h12(vec2(floor(q.x/.09),2.));k=mix(k,.62,smoothstep(.012,.04,px));float g=vn(vec2(q.x*80.+h*30.,q.y*3.));alb=mix(vec3(.010,.008,.006),vec3(.33,.19,.095)*(.7+.4*h)*(.75+.5*g),k);ro=.45;}
    else if(m==137){float a=vn(q*.9),b=vn(q*4.3),c=vn(q*23.);alb=vec3(.31,.305,.295)*(.80+.26*a+.10*b+.06*c);vec2 f=fract(q/2.4);alb*=1.-.45*max(jnt(f.x,.0022+px*.4),jnt(f.y,.0022+px*.4));ro=.26+.16*b;}
    else if(m==138){vec2 c=floor(q/vec2(2.4,4.)),p=fract(q/vec2(2.4,4.))*vec2(2.4,4.)-vec2(1.2,1.75);float h=h12(c+vec2(floor(vP.y*.4),7.)),a=h12(c+4.),k=floor(h*5.);vec3 c1=hue(a)*.5+.12,c2=hue(a+.38)*.42+.05,c3=vec3(.72,.66,.52);
      if(k<1.){float s=smoothstep(.28,.27,length(p-vec2(.12,.22)));alb=mix(mix(c3,c1,smoothstep(-.7,.7,p.y)),vec3(.85,.30,.10),s);float w=p.y+.18+.07*sin(p.x*5.)+.04*sin(p.x*11.+1.);alb=mix(alb,c2,smoothstep(.01,-.01,w));alb=mix(alb,c2*.35,smoothstep(.01,-.01,w+.26+.05*sin(p.x*7.+2.)));}
      else if(k<2.){vec2 g=floor((p+3.)/vec2(.38,.30));float r=h12(g+a*9.);alb=r<.26?c3:r<.46?c1:r<.62?vec3(.50,.16,.09):r<.80?vec3(.03,.16,.17):vec3(.58,.36,.12);vec2 f=fract((p+3.)/vec2(.38,.30));alb=mix(c3*1.05,alb,step(.04,min(f.x,f.y)));}
      else if(k<3.){alb=c3;for(int i=0;i<7;i++){float t=float(i);vec2 o=vec2(h12(vec2(t,a*5.)),h12(vec2(t+9.,a*3.)))*vec2(1.3,1.)-vec2(.65,.5);float r=.10+.22*h12(vec2(t+3.,a));alb=mix(alb,(hue(a+t*.17)*.5+.06),smoothstep(.006,.0,length(p-o)-r)*.85);}}
      else if(k<4.){float w=vn(p*2.2+vn(p*3.+a*9.)*2.2);alb=mix(c2,c1,smoothstep(.25,.75,w));alb=mix(alb,c3,smoothstep(.04,.0,abs(fract(w*6.)-.5)-.10)*.7);}
      else{float r=length(p),t=atan(p.x,p.y);alb=mix(vec3(.05,.05,.07),c1,smoothstep(.0,.03,sin(r*22.+t*3.+a*6.)*.5));alb=mix(alb,c3,smoothstep(.09,.085,r));}alb*=.9+.15*vn(p*90.);ro=.7;}
    else if(m==139){em=vec3(1.,.80,.56)*(night>.5?.95:2.4)*uDim;alb=vec3(.6);}
    else if(m==140){em=vec3(1.,.13,.45)*(night>.5?.75:2.2);alb=vec3(.3,.05,.12);}
    else if(m==141){em=vec3(.10,.72,1.)*(night>.5?.75:2.2);alb=vec3(.05,.2,.3);}
    else if(m==142){em=vec3(1.,.96,.88)*(night>.5?.95:2.6)*uDim;alb=vec3(.7);}
    else if(m==143){em=vec3(1.,.55,.10)*(night>.5?.80:2.2);alb=vec3(.3,.15,.05);}
    else if(m==144){em=vec3(.30,1.,.45)*(night>.5?.70:2.1);alb=vec3(.05,.3,.1);}
    else if(m==145){em=vec3(.62,.25,1.)*(night>.5?.80:2.6);alb=vec3(.12,.05,.3);}
    else if(m==146){alb=vC.rgb;ro=.35;}
    else if(m==148){vec2 t=q/vec2(1.2,.6);t.x+=.5*mod(floor(t.y),2.);vec2 c=floor(t),f=fract(t);float h=h12(c),a=vn(q*2.1+h*9.),b=vn(q*9.+vn(q*3.)*3.),s=vn(q*70.);alb=vec3(.57,.55,.52)*(.88+.12*h)*(.88+.18*a)*(.95+.08*b)*(.97+.05*s);float j=max(jnt(f.x,.0018+px*.8),jnt(f.y,.0036+px*1.4));alb*=1.-.45*j;ro=.13+.08*a;}
    else if(m==147){vec2 t=q/vec2(.44,.25),c=floor(t),f=fract(t);float h=h12(c),w=px*1.2,e=min(min(f.x,1.-f.x)*.44,min(f.y,1.-f.y)*.25),j=smoothstep(.007+w,.003,e),b=smoothstep(.022+w,.016,e)*(1.-j);vec2 k=(f-.5)*vec2(.44,.25);float br=vn(vec2(q.x*3.+h*9.,q.y*160.))*smoothstep(.02,.004,px);alb=vec3(.50,.51,.52)*(.80+.22*h)*(.90+.16*br);alb=mix(alb,alb*1.5,b*.6);alb=mix(alb,vec3(.03),j);float s=smoothstep(.0205+w,.0195,length(k-vec2(.13,0.)));alb=mix(alb,vec3(.72,.50,.16),s);alb=mix(alb,vec3(.02),smoothstep(.003+w,.001,abs(k.x-.13))*smoothstep(.013,.011,abs(k.y)));float pl=smoothstep(.052+w,.050,abs(k.x+.10))*smoothstep(.022+w,.020,abs(k.y-.04));alb=mix(alb,vec3(.66,.63,.55),pl);me=.88*(1.-pl)*(1.-j);ro=mix(.34+.10*br,.8,max(pl,j));}
  }
#endif
#ifdef FX
  float smu=0.;
#if defined(FXH) && !defined(GLASS) && !defined(CABIN)
  if(uFx.z>0.&&dist<24.&&uKind!=3&&m!=41&&m!=40&&m!=71&&(m<108||m>113)){float k=uFx.z*(1.-smoothstep(8.,24.,dist)),h=0.;vec3 q=vL;bool cloth=m==202||m==203||m==55||m==69||m==34||m==89;
    if(cloth){vec2 u=m>=200?vUV*vec2(1.,1.):vec2(q.x+q.y,q.z+q.y*.3);float f=vn(u*vec2(13.,5.)+3.)*.6+vn(u*vec2(31.,11.)+7.)*.4;h=f*.0060;float px=dist*uMisc.y;h+=(sin(u.x*1500.)*sin(u.y*1500.))*.00010*smoothstep(.0016,.0004,px);alb*=1.+k*(.22*(f-.5));}
    else if(m==97||m==74||m==75){float g=vn(q.xy*150.+q.z*130.)*.6+vn(q.yz*310.+q.x*170.)*.4,w=vn(q.xy*5.+q.z*7.);h=g*.00030+w*.0014;alb*=1.+k*.12*(w-.5);ro=clamp(ro+k*.14*(g-.5),.05,1.);}
    else if(m==48||m==63||m==57||m==56){float g=vn(vec2((q.x+q.y)*4.,q.z*70.)+vn(q.xy*3.)*3.)*.6+vn(vec2((q.x+q.y)*11.,q.z*210.))*.4;h=g*.0011;alb*=1.+k*.40*(g-.5);ro=clamp(ro*(1.+k*.5*(g-.5)),.05,1.);}
    else if(m==29||m==49||m==68){float g=vn(q.xy*21.+q.z*17.)*.55+vn(q.yz*47.+q.x*39.)*.30+vn(q.xz*103.+q.y*71.)*.15;h=g*.0042;alb*=1.+k*.50*(g-.5);ro=clamp(ro+k*.25*(g-.5),.05,1.);}
    else if(m==0||m==1||m==33||m==35||m==65||m==102||m==103||m==105||m==20||m==50){float s=vn(q.xy*3.1+q.z*2.3)*.6+vn(q.yz*7.3+q.x*5.)*.4,p=vn(q.xy*260.+q.z*210.);h=p*.000022;smu=k*smoothstep(.46,.78,s)*.22;alb*=1.+k*.10*(s-.5);ro=clamp(ro+k*.20*(s-.45),.03,1.);}
    else if(m==8||m==16||m==36||m==43||m==95||m==96||m==37||m==64||m==42){float g=vn(vec2((q.x+q.y)*5.,q.z*330.));float s=vn(q.xy*4.+q.z*3.);h=g*.00006;ro=clamp(ro*(1.+k*.7*(g-.5))+k*.16*(s-.45),.03,1.);}
    else if(m<30||m>=200){float g=vn(q.xy*190.+q.z*150.);h=g*.00016;ro=clamp(ro+k*.18*(vn(q.xy*6.+q.z*5.)-.5),.03,1.);}
    if(h!=0.){vec3 a=dFdx(vP),b=dFdy(vP);float x=dFdx(h),y=dFdy(h);vec3 r1=cross(b,N),r2=cross(N,a);float d=dot(a,r1);N=normalize(abs(d)*N-sign(d)*(x*r1+y*r2)*k);}}
#endif
#endif
#if defined(DENT) && !defined(GLASS)
  {float W;dentP(vL,W);dW=W;if(W>.004){vec3 g=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(g,V)<0.)g=-g;N=normalize(mix(N,g,sat(W*2.4)*.90)+(vec3(vn(vL.yz*14.),vn(vL.zx*14.+5.),vn(vL.xy*14.+9.))-.5)*W*.85);
    float a=vn(vL.yz*7.+vL.x*5.),b=vn(vL.xy*24.+vL.z*17.),s=vn(vec2(vL.z*85.+vL.x*20.,vL.y*3.5));
    if(m==0||m==1||m==33||m==35||m==65||m==102||m==105){float e=W*.92+(b-.5)*.46+(s-.5)*.62,bare=smoothstep(.80,.96,e);scr=smoothstep(.60,.72,e);alb=mix(alb*(1.-.45*W*a),vec3(.165,.165,.160),scr);alb=mix(alb,vec3(.36,.36,.37),bare);me=mix(me,.55,bare);ro=mix(mix(ro+.25*W,.70,scr),.50,bare);}
    else if(m==11||m==12||m==13||m==24||m==98||m==99||m==100||m==101){if(W>.20){em=vec3(0.);alb=vec3(.025)+.20*step(.66,b);ro=.30;}}
    else alb*=1.-.45*W*a;
    ao*=1.-.30*W*(1.-a);}}
#endif
  vec4 lm=abs(vP.x)<560.&&abs(vP.y)<560.?gndLM(vP.xy):vec4(shE(vec3(0,0,1)),1.);vec3 up=shE(vec3(0,0,1))+1e-5;vec3 occ=clamp(lm.rgb/up,vec3(0),vec3(3.));float hi=smoothstep(8.,26.,vP.z);occ=mix(occ,vec3(1),hi);vec3 side=lm.rgb*.42;
#ifdef CABIN
  {vec3 re=vP-uCO,l=vec3(dot(re,uCX),dot(re,uCY),dot(re,uCZ)),g=vL*1000.;float px=dist*uMisc.y*1000.,f1=smoothstep(1.5,.45,px),f2=smoothstep(5.,1.5,px);bool outs=abs(l.x)>.80,coat=m==78||m==86;
    vec2 q=vec2(dot(g,vec3(1.,.31,.57)),dot(g,vec3(-.27,1.,.63)));float al1=l.x+l.y,ac=l.z;
    if(m==74||m==75||m==85){if(m==74)alb=uHide;float a=vn(q*.40),b=vn(q*.95+7.),c=vn(q*.030)*.6+vn(q*.085+3.)*.4;float h=(max(a,b)*.7+a*b*.5);bump(N,(h*.16*f1+c*.55)*.001);alb*=mix(1.,.72+.42*h,f1)*(.90+.18*c);ro=m==74?.52:.55;if(m==85){vec2 u=fract(q*vec2(.42)+vec2(0.,.5*floor(mod(q.x*.42,2.))))-.5;alb*=1.-.75*smoothstep(.27,.20,length(u))*smoothstep(1.1,.5,px);}}
    else if(m==73||m==84||m==87){float a=vn(q*.85),b=vn(q*1.9+3.);bump(N,(a+b*.6)*.07*f1*.001);alb*=.86+.28*mix(.5,a,f1);ro=m==73?.66:.8;}
    else if(m==76){if(uDec<.5||uDec>2.5){float wv=vn(vec2(al1*2.6+1.,ac*17.));float r=vn(vec2(al1*3.4,ac*95.+wv*7.)),p=vn(vec2(al1*42.,ac*1300.+wv*70.));vec3 A=uDec<.5?vec3(.050,.026,.014):vec3(.30,.215,.135),C=uDec<.5?vec3(.150,.082,.043):vec3(.47,.365,.245);alb=mix(A,C,r)*mix(1.,.66+.62*p,f2);bump(N,p*.05*f1*.001);ro=.46;}
      else if(uDec<1.5){float p=vn(vec2(al1*9.,ac*2300.));alb=vec3(.60,.60,.61)*mix(1.,.80+.36*p,f2);me=1.;ro=.32;}
      else{vec2 u=vec2(al1,ac)*1000./2.1;vec2 i=floor(u),k=fract(u)-.5;float o=step(mod(i.x+i.y,4.),1.5);float sh=mix(1.-k.y*k.y*3.,1.-k.x*k.x*3.,o);alb=vec3(.022,.023,.026)*mix(1.,mix(.45,1.7,o)*sh,smoothstep(2.4,1.0,px));ro=.30;coat=true;}}
    else if(m==79){alb=uRoof*(.90+.20*mix(.5,vn(q*1.1),f1));ro=.95;}
    else if(m==80){alb*=.6+.8*vn(q*.5);ro=.98;}
    else if(m==81){alb=uThr;ro=.75;}
    else if(m==82){em=uAmbC*(night>.5?.034:.10)*mix(1.,.35,night);alb=vec3(.1);}
    else if(m==88){em=vec3(.85,.90,.92)*(night>.5?.020:.0);alb=vec3(.55);ro=.6;}
    if(m==83){alb=vec3(.86,.88,.90);}if(m==77)ro=mix(.30,.62,smoothstep(.5,2.2,px));bool grain=m>=73&&m<=76||m==84||m==85||m==87;
    float ws=uMisc.w>=0.&&uSunE.x>0.?sunVis(vP+uSun*2.6,uSun,lm.a):0.;float nl=max(dot(N,uSun),0.);vec3 Es=nl>0.&&ws>0.?uSunE*ws*(outs?1.:cabVis(vP,normalize(vN))):vec3(0);
    vec3 sk=(shE(N)*.5+shE(normalize(vec3(N.xy,abs(N.z)+.25)))*.5)*occ,bo=up*occ*.050+uSunE*ws*.0042;vec3 am=outs?sk:sk*(uOpen>0.?.35+.65*ao:ao*1.15)+bo*(.35+.65*ao);
    float gs=night*exp(-16.*max(0.,abs(l.z+.268)-.004))*smoothstep(.95,.62,abs(l.x))*.0016;am+=uAmbC*gs;am+=night*vec3(.55,.62,.70)*.00115*smoothstep(.42,.05,length(l-vec3(-.20,.70,-.20)));
    vec3 c=alb*(1.-me)*(am+Es*nl/PI);vec3 F0=mix(vec3(.04),alb,me);float nv=max(dot(N,V),.02);vec3 F=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);vec3 R=reflect(-V,grain?normalize(vN):N),Rl=vec3(dot(R,uCX),dot(R,uCY),dot(R,uCZ));vec3 inn=bo*1.1*(.4+uHide*2.);
    float re2=grain?min(ro+.12,.9):ro,w=outs||uOpen>0.&&R.z>.05?1.:winO(l,Rl,.010+re2*.32);if(ro<.9)c+=mix(inn,envR(R,vP,0.,re2),w)*F*(me>.5?1.:.40+.60*ao);c+=sunSpec(N,V,max(ro,.11),F0)*Es;
    if(coat){vec3 Ng=normalize(vN);float Fc=.04+.96*pow(1.-max(dot(Ng,V),0.),5.);vec3 R2=reflect(-V,Ng);float w0=outs?1.:winO(l,vec3(dot(R2,uCX),dot(R2,uCY),dot(R2,uCZ)),.008);c=c*(1.-Fc)+mix(inn,envR(R2,vP,0.,.0),w0)*Fc+sunSpec(Ng,V,.07,vec3(.04))*Es;}
    oC=vec4(c+em,1.);return;}
#endif
  vec3 amb=(shE(N)*occ*.82+side*(1.-.5*N.z)*.6)*ao;if(uIn>0.)amb*=uIn;if(m>=200&&ems>0.)amb+=vec3(1.,.87,.72)*ems*.004*(.72+.28*N.z)*ao; // somebody in a lit room at night
  float bv=mix(lm.a,1.,smoothstep(6.,24.,vP.z));float ndl=dot(N,uSun);
#ifdef ROOM
  amb=uRmD*vAO*vAO+uRmA*vUV.x*vUV.x+uRmB*vUV.y*vUV.y;ao=sat(.35+vAO*2.+vUV.x);bv=0.;occ=vec3(.10);
#endif
#ifdef ROOM
  float vis=uKab.w>.5?(ndl>0.?kabVis(vL)*smoothstep(.03,.17,vAO):0.):uMisc.w>=0.&&(ndl>0.||tr>0.)?sunVis(vP,ndl>0.?N:-N,bv):0.;
#else
  float vis=uMisc.w>=0.&&(ndl>0.||tr>0.)?sunVis(vP,ndl>0.?N:-N,bv):0.;
#endif
  if(uRf.w>0.){vec3 r=uRf.xyz;float w=0.;if(r.y>.03){vec3 h=vL+r*((1.18-vL.y)/r.y);w=step(-.13,h.z)*step(h.z,.44)*step(-.62,h.x)*step(h.x,1.32);}if(abs(r.x)>.03){float X=r.x<0.?-.68:1.38;vec3 h=vL+r*((X-vL.x)/r.x);w=max(w,step(-.13,h.z)*step(h.z,.44)*step(-.22,h.y)*step(h.y,1.1));}vis*=w;}
  vec3 Es=uSunE*vis;float wr=leaf>0.?max(ndl,0.)*.92+.05:tr>0.?sat(ndl*.65+.35):max(ndl,0.);vec3 dif=alb*(1.-me);if(night>.5)amb+=vec3(.0044,.0056,.0080)*ao*(.6+.4*N.z);
#ifdef ROOM
  vec3 c=dif*(amb+Es*wr/PI+spotE(vP,N));
#else
  vec3 c=dif*(amb+Es*wr/PI+headE(vP,N));
#endif

  if(leaf>0.){float vs=max(dot(-V,uSun),0.);float back=max(-ndl,0.)*.62+.10+vs*vs*vs*.42;vec3 tc=mix(vec3(1.25,1.42,.42),vec3(1.05,.95,.95),step(alb.g,alb.r));c+=dif*tc*Es*(back*tr*(.35+.65*ao))/PI;c+=shE(reflect(-V,N))*occ*(.030+.16*pow(1.-max(dot(N,V),0.),4.))*ao*leaf;}
  else if(tr>0.){float back=pow(max(dot(-V,uSun),0.),6.)*.55+max(-ndl,0.)*.55;c+=dif*vec3(1.35,1.5,.45)*Es*back*tr/PI*(m==69?.7:1.)*ao;}
  vec3 F0=mix(vec3(.04),alb,me);float nv=max(dot(N,V),.02);bool coat=m==0||m==1||m==33||m==102||m==103||m==105||m==65||m==35||m==92||m==20||m==19||m==14||m==70||m==72;
#if defined(DENT) && !defined(GLASS)
  if(scr>.5)coat=false;
#endif
#ifdef FX
  if(m==204&&uFx.y>0.&&uMisc.w>.5){float vs=sunVis(vP+uSun*.34,uSun,bv);float w=smoothstep(-.46,.34,ndl)-max(ndl,0.)*.80,th=pow(sat(dot(-V,normalize(uSun+N*.35))),3.);c+=alb*vec3(1.,.40,.24)*uSunE/PI*vs*(max(w,0.)*.26+th*.42*ao)*uFx.y;} // skin: light runs a little way below the surface
  if(uFx.x>0.&&uKind!=3&&m!=71&&m!=108){float rm=pow(1.-nv,3.4)*sat(ao*1.5-.15),bs=pow(sat(dot(-V,uSun)*.5+.5),4.);vec3 bl=shE(normalize(vec3(-V.xy,.35)))*occ;c+=(alb*.6+.04)*(bl*.62+uSunE*bv*bs*.16)*rm*uFx.x*(1.-.6*me);} // the sky behind lights up the outline
  if(uFy.y>0.&&uMisc.w>.5&&vP.z<1.4&&vP.y<-498.&&N.z<.45){vec3 lr=vec3(uSun.xy,-uSun.z*.8);float rl=max(dot(N,normalize(lr)),0.)+.25*max(-N.z,0.);if(rl>0.&&dist<90.){vec3 nc=abs(vN);float cs=caus((nc.z>max(nc.x,nc.y)?vP.xy:vec2(nc.x>nc.y?vP.y:vP.x,vP.z*1.6))*.75,uMisc.x)*smoothstep(.45,.92,ao);c+=(alb*.8+.02)*uSunE*rl*cs*.16*uFy.y*smoothstep(1.4,-2.2,vP.z)*(1.-smoothstep(50.,90.,dist));}} // light thrown up by the waves
#endif
  vec3 R=reflect(-V,N);vec3 F=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);
  if((ro<.72||me>.3)&&tr<.5){float so=sat(ao*1.4);vec3 rf=envR(R,vP,dist,ro);
#ifdef ROOM
  rf*=uRmS;
#endif
  if(R.z<0.){vec3 g=vec3(.10)*(lm.rgb+Es*uSun.z/PI*lm.a);rf=mix(rf,g,dist>45.?sat(-R.z*4.):0.);}if(uIn>0.)rf=uIn>.99?min(rf,vec3(1.6)):rf*uIn;if(m>=200){rf=mix(rf,vec3(lum(rf)),.4)*(m==204?.55:.38);}c+=rf*F*so*(me>.3?1.:smoothstep(.72,.60,ro));}
  c+=sunSpec(N,V,max(ro,.12),F0)*Es*step(0.,ndl)*(leaf>0.?.55*ao:tr>.5?.35:1.);
  if(coat){float Fc=.04+.96*pow(1.-nv,5.);
#ifdef DENT
  vec3 rf=envR(R,vP,dist,.45*sat(dW*1.5));
#else
#ifdef FX
  vec3 rf=envR(R,vP,dist,smu);
#else
  vec3 rf=envR(R,vP,dist,.0);
#endif
#endif
#ifdef ROOM
  rf*=uRmS;
#endif
  if(R.z<0.&&dist>45.)rf=vec3(.10)*(lm.rgb+Es*uSun.z/PI*lm.a);c=c*(1.-Fc)+rf*Fc*sat(ao*1.6)+sunSpec(N,V,.09,vec3(.04))*Es*step(0.,ndl);}
#ifdef GLASS
  if(vAO<.02){bool rt=vAO>.006;vec2 q=rt?vL.xy:vL.xz;float r=length(q)/(rt?5.:1.),b=.5+.5*cos(atan(q.y,q.x)*(rt?4.:3.)),a=(rt?.045+.30*pow(b,40.):.10+.13*pow(b,6.))*clamp(.6/max(r,.15),.65,1.7)*(1.-smoothstep(.955,1.,r));if(!rt)a+=.10*smoothstep(.90,.93,r)*(1.-smoothstep(.96,1.,r));c=vec3(.035)*(amb+Es*.25)*a;oC=vec4(mix(fog(c,vP),c,step(dist,20.)),sat(a));return;}
  {float Fg=.06+.94*pow(1.-nv,5.);vec3 rf=envR(R,vP,dist,uAlpha<.2?.30:.0);float a=uAlpha;if(a<.2){Fg*=.32;}if(m==53)a=.16;c=vec3(.012,.016,.016)*(amb+Es*.1)*a+rf*Fg+sunSpec(N,V,.06,vec3(.06))*Es;al=sat(a+Fg*(1.-a));
#ifdef DENT
  crk=sat(crk);c=mix(c,vec3(.50,.54,.54)*(amb+Es*.18),crk*.62);al=max(al,crk*.62);
#endif
  oC=vec4(mix(fog(c,vP),c,step(dist,20.)),al);return;}
#endif
  oC=vec4(fog(c+em,vP),al);
}`;

// ================================================================== walking people (skinned from a bone texture)
const VS_MAN = S_NB + `
layout(location=0) in vec4 aPn;layout(location=2) in vec4 aQ;layout(location=3) in vec4 aR;layout(location=8) in vec4 aS;
layout(location=4) in vec4 iA;layout(location=5) in vec4 iB;layout(location=6) in vec4 iC;layout(location=7) in vec4 iD;
uniform mat4 uVP;uniform float uS;uniform vec4 uMisc;uniform sampler2D uBones;uniform vec2 uBS;
out vec3 vP,vN,vL;out vec2 vUV;out float vAO;flat out vec4 vC;flat out vec4 vK;
vec3 un(vec2 e){vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}
mat4x3 bone(float b,float f){int y=int(f);int x=int(b+.5)*3;vec4 a=texelFetch(uBones,ivec2(x,y),0),c=texelFetch(uBones,ivec2(x+1,y),0),d=texelFetch(uBones,ivec2(x+2,y),0);return transpose(mat3x4(a,c,d));}
void main(){vec3 aP=aPn.xyz;vec2 aN=nb(aPn.w),aM=floor(aQ.xy*255.+.5);vec4 aB=floor(vec4(aQ.zw,aR.xy)*255.+.5),aW=vec4(aR.zw,aS.xy);
  // iD: frame (with fraction), clothes seed, clip, height scale
  float n=uBS.y,f0=floor(iD.x),fr=iD.x-f0;float row0=iD.z*n+mod(f0,n),row1=iD.z*n+mod(f0+1.,n);
  mat4x3 M=mat4x3(0.);for(int i=0;i<3;i++){if(aW[i]<=0.)continue;M+=(bone(aB[i],row0)*(1.-fr)+bone(aB[i],row1)*fr)*aW[i];}
  int m=int(aM.y+.5);vec3 q0=aP*uS;bool lady=iD.z>9.5;float se=iD.y;bool nass=se>=256.;if(nass)se-=256.;bool suit=se>=128.;if(suit)se-=128.;bool cut=se>=64.;if(cut)se-=64.;float pc=floor(se*.25),s=se-pc*4.;if(m==3&&!lady&&!suit&&!nass){float sh=fract(s*19.7),cu=sh<.34?.57:sh<.52?.76:0.;if(q0.z<cu){float k=mix(mix(.50,.80,smoothstep(.12,.30,q0.z)),1.,smoothstep(cu-.045,cu,q0.z));vec2 ax=vec2(sign(q0.x)*(.200-.092*q0.z),.028);q0.xy=ax+(q0.xy-ax)*k;}} // shorts: bare legs are slimmer than trousers
  if(cut&&q0.z<.80){q0=vec3(0.,0.,.92);M=bone(0.,row0);} // somebody in a car: his legs would stick out below a flying one
  float li=floor(iD.w*.1);vL=aP;vec3 p=M*vec4(q0,1.),nn=mat3(M)*un(aN);p*=iD.w-li*10.; // li: light of the lamps in a room, packed in with the height
  vP=vec3(dot(iA,vec4(p,1.)),dot(iB,vec4(p,1.)),dot(iC,vec4(p,1.)));vN=vec3(dot(iA.xyz,nn),dot(iB.xyz,nn),dot(iC.xyz,nn));{vec3 q=aP*uS;vUV=vec2(q.x+(q.y<0.?10.:0.),q.z);}vAO=aM.x/255.;
  float r1=fract(s*7.13),r2=fract(s*13.7),r3=fract(s*23.1),r4=fract(s*5.3),r5=fract(s*31.7);vec3 c=vec3(.5);float ro=.85;
  vec3 skin=mix(vec3(.56,.34,.24),vec3(.13,.068,.045),r1*r1);
  if(m==0)c=skin,ro=.58;
  else if(m==1)c=r2<.45?vec3(.012,.009,.007):r2<.7?vec3(.075,.04,.02):r2<.85?vec3(.28,.17,.07):vec3(.32,.31,.30),ro=.60;
  else if(m==2){c=r3<.22?vec3(.58,.57,.54):r3<.29?vec3(.02,.022,.028):r3<.41?vec3(.55,.13,.21):r3<.53?vec3(.04,.34,.34):r3<.62?vec3(.58,.38,.07):r3<.72?vec3(.52,.17,.05):r3<.82?vec3(.16,.34,.52):r3<.91?vec3(.42,.05,.05):vec3(.28,.18,.42);if(pc>0.){const vec3 PC[8]=vec3[8](vec3(.60,.165,.046),vec3(.025,.40,.37),vec3(.60,.39,.117),vec3(.226,.155,.60),vec3(.60,.044,.16),vec3(.123,.43,.095),vec3(.061,.238,.60),vec3(.58,.56,.60));c=PC[int(min(pc,8.))-1];}} // online every player wears his own colour
  else if(m==3){c=r4<.32?vec3(.035,.060,.13):r4<.52?vec3(.36,.29,.20):r4<.72?vec3(.50,.49,.46):r4<.86?vec3(.02,.02,.024):vec3(.10,.19,.26);}
  else if(m==4)c=r5<.4?vec3(.5):r5<.75?vec3(.015):vec3(.14,.07,.035),ro=.6;
  else if(m==5)c=vec3(.75,.72,.70),ro=.2;
  else if(m==7)c=skin*vec3(1.12,.62,.60),ro=.5;
  else c=vec3(.01);
  if(suit)c=m==2?mix(c,vec3(.60),.25):vec3(.58,.58,.60),ro=.8; // space suit
  bool neo=nass&&m!=1&&m!=5&&!((m==0||m==7)&&q0.z>1.47);if(neo){float ax=abs(q0.x);c=m==2&&ax>.075&&ax<.150&&q0.z>.98&&q0.z<1.42||m==3&&ax>.17&&q0.z>.30&&q0.z<.75?c*.75:vec3(.017,.019,.024);if(m==3&&ax>.17&&q0.z>.30&&q0.z<.75)c=vec3(.03,.24,.26);ro=.45;} // wetsuit
  vC=vec4(c,ro);vK=vec4(suit||neo?200.:m==2?202.:m==3&&!lady?203.:m==0||m==7?204.:200.,0.,li,s);gl_Position=uVP*vec4(vP,1.);}`;

// ================================================================== shadow map
const VS_SH_WORLD = `layout(location=0) in vec3 aP;uniform vec3 uOrg;uniform vec2 uScl;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(uOrg+aP*vec3(uScl.xx,uScl.y),1.);}`;
const FS_SH = `void main(){}`;
const VS_SH_PROP = `
layout(location=0) in vec3 aP;layout(location=2) in vec4 aMu;layout(location=4) in vec4 iA;layout(location=5) in vec4 iB;layout(location=6) in vec4 iC;
uniform mat4 uVP;uniform float uS;out vec2 vUV;flat out float vM;
void main(){vec4 p=vec4(aP*uS,1.);vUV=vec2(aMu.z*.5,aMu.w);vM=floor(aMu.y*255.+.5);gl_Position=uVP*vec4(dot(iA,p),dot(iB,p),dot(iC,p),1.);}`;
const FS_SH_PROP = `in vec2 vUV;flat in float vM;uniform sampler2D uLA;void main(){if(vM>40.5&&vM<41.5&&texture(uLA,vUV,-1.5).a<.36)discard;}`;

// ================================================================== sky
const VS_FULL = `out vec2 vQ;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vQ=p;gl_Position=vec4(p*2.-1.,DEPTH,1.);}`;
const FS_SKY = S_COMMON + S_FAR + `
in vec2 vQ;uniform vec3 uR,uU,uF;layout(location=0) out vec4 oC;
void main(){vec2 q=vQ*2.-1.;vec3 d=normalize(uF+uR*q.x+uU*q.y);float hi=smoothstep(50.,330.,uCam.z)+smoothstep(650.,1000.,length(uCam.xy));hi=min(hi,1.);vec3 o=vec3(uCam.xy,uCam.z-34.)/2300.;o*=1.-hi;float b=dot(o,d),c=dot(o,o)-1.;vec3 e=normalize(o+d*(-b+sqrt(max(0.,b*b-c))));vec3 L=pano(e,3.*smoothstep(.70,.96,e.z));float nt=max(smoothstep(1100.,2600.,uCam.z),smoothstep(8200.,12500.,length(uCam.xy-vec2(-800.,1500.))));if(nt>0.&&e.z<.62)L=mix(L,panoS(e,0.),nt*smoothstep(.62,.45,e.z));
  float thin=exp(-max(uCam.z-1800.,0.)/7000.);L*=mix(vec3(.10,.16,.34)*thin,vec3(1),thin);L=mix(L,skyHi(d),smoothstep(1700.,3600.,uCam.z));
  float s=dot(d,uSun);if(uSunE.x>0.&&uSun.z>0.){float r=acos(clamp(s,-1.,1.));L+=uSunE*smoothstep(.0105,.0075,r)*22.+uSunE*.035*exp(-r*22.)+uSunE*.008*exp(-r*5.);}
  float sf=max(uFogP.z>.5?1.:0.,(1.-thin)*1.5);if(sf>0.&&d.z>.05){vec2 g=e.xy/(e.z+.35)*190.;vec2 i=floor(g),f=fract(g)-.5;vec2 r=h22(i);float st=step(.93,r.x)*smoothstep(.16,.0,length(f-(r-.5)*.6));L+=vec3(.9,.95,1.)*st*.05*r.y*smoothstep(.05,.45,d.z)*(.7+.3*sin(uMisc.x*3.+r.x*90.))*sf*(uFogP.z>.5?1.:9.);}
  if(d.z<.0){L=mix(L,fogCol(d),smoothstep(0.,-.03,d.z)*(1.-hi));if(hi>0.){float t;vec3 g=farGround(d,t);g=fog(g,uCam+d*min(t,4e4));L=mix(L,g,hi*smoothstep(0.,-.0022,d.z));}}oC=vec4(L,1.);}`;

// ================================================================== post processing
const FS_DOWN = `in vec2 vQ;uniform sampler2D uT;uniform vec4 uA;out vec4 o;
vec3 s(vec2 d){vec3 c=texture(uT,vQ+d*uA.xy).rgb;return any(isnan(c))||any(isinf(c))?vec3(0):c;}
void main(){vec3 a=s(vec2(-1,-1)),b=s(vec2(1,-1)),c=s(vec2(-1,1)),d=s(vec2(1,1)),e=s(vec2(0));vec3 r;
  if(uA.z>0.){float m=uA.w;a=min(a,vec3(m));b=min(b,vec3(m));c=min(c,vec3(m));d=min(d,vec3(m));e=min(e,vec3(m));vec4 w=1./(1.+vec4(max(a.r,max(a.g,a.b)),max(b.r,max(b.g,b.b)),max(c.r,max(c.g,c.b)),max(d.r,max(d.g,d.b)))*uA.z);r=(a*w.x+b*w.y+c*w.z+d*w.w)/dot(w,vec4(1));}
  else r=e*.25+(a+b+c+d)*.1875;o=vec4(max(r,vec3(0)),1.);}`;
const FS_UP = `in vec2 vQ;uniform sampler2D uT;uniform vec4 uA;out vec4 o;void main(){vec3 c=vec3(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture(uT,vQ+vec2(x,y)*uA.xy).rgb*(x==0?2.:1.)*(y==0?2.:1.)/16.;o=vec4(c*uA.z,1.);}`;
const FS_EXPO = `in vec2 vQ;uniform sampler2D uT,uP;uniform vec4 uA;out vec4 o;void main(){float s=0.,w=0.;for(int y=0;y<5;y++)for(int x=0;x<7;x++){vec2 q=(vec2(x,y)+.5)/vec2(7,5);float k=y<3?1.3:.6;vec3 c=texture(uT,q).rgb;s+=log(max(dot(c,vec3(.2126,.7152,.0722)),1e-5))*k;w+=k;}float L=exp(s/w);float t=clamp(uA.x*pow(uA.y/L,.74),uA.x*.27,uA.x*uA.w);float p=texture(uP,vec2(.5)).r;if(!(p>0.)||uA.z>=1.)p=t;if(!(t>0.))t=uA.x;o=vec4(mix(p,t,uA.z),L,0.,1.);}`;
// the last step also knows whether the sun is really in the picture (nine looks at the depth around it)
const VS_FINAL = `out vec2 vQ;flat out float vS;uniform sampler2D uD;uniform vec4 uSu;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vQ=p;vS=0.;if(uSu.z>0.){for(int i=0;i<9;i++){vec2 q=uSu.xy+vec2(float(i%3)-1.,float(i/3)-1.)*vec2(.006,.010);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)vS+=step(.99995,textureLod(uD,q,0.).r)/9.;}vS*=uSu.z;}gl_Position=vec4(p*2.-1.,DEPTH,1.);}`;
const FS_FINAL = `in vec2 vQ;flat in float vS;uniform sampler2D uT,uB,uE;uniform vec4 uA,uG,uSu,uL0,uL1,uL2;uniform vec3 uWB,uSp;out vec4 o;
// uL0 shadow tint + strength, uL1 light tint + strength, uL2 saturation, contrast, faded blacks, colour fringes
vec3 agx(vec3 v){v=mat3(.842479062,.0423282422,.0423756549,.0784335999,.878468636,.0784336,.0792237451,.0791661274,.879142973)*v;v=clamp(log2(max(v,vec3(1e-10))),-12.47393,4.026069);v=(v+12.47393)/16.5;vec3 a=v*v,b=a*a;return 15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232;}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 tap(vec2 q){vec3 c=texture(uT,q).rgb;return any(isnan(c))||any(isinf(c))?texture(uB,q).rgb:c;}
// sharper than plain stretching: twelve points around the place are weighted along the direction of the edge that runs there (after the idea of AMD's FSR)
vec3 kom(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
float hell(vec3 t){return sqrt(dot(t,vec3(.30,.59,.11)));}
void kante(inout vec2 d,inout float n,float w,float o,float l,float m,float r,float u){float x=r-l,y=u-o,a=max(abs(r-m),abs(m-l)),b=max(abs(u-m),abs(m-o));a=clamp(abs(x)/max(a,1e-4),0.,1.);b=clamp(abs(y)/max(b,1e-4),0.,1.);d+=vec2(x,y)*w;n+=(a*a+b*b)*w;}
void punkt(inout vec3 S,inout float W,vec2 v,vec2 d,vec2 k,float lob,float cl,vec3 c){vec2 r=vec2(v.x*d.x+v.y*d.y,v.y*d.x-v.x*d.y)*k;float q=min(dot(r,r),cl),a=.4*q-1.,b=lob*q-1.;a*=a;b*=b;a=1.5625*a-.5625;float w=a*b;S+=c*w;W+=w;}
vec3 scharf(vec2 at,vec2 px,float ex){vec2 pp=at/px-.5,fl=floor(pp),f=pp-fl,q=(fl+.5)*px;
#define PT(x,y) kom(tap(q+vec2(x,y)*px)*ex)
  vec3 B=PT(0,-1),C=PT(1,-1),E=PT(-1,0),F=PT(0,0),G=PT(1,0),H=PT(2,0),I=PT(-1,1),J=PT(0,1),K=PT(1,1),L=PT(2,1),N=PT(0,2),O=PT(1,2);float b=hell(B),c=hell(C),e=hell(E),m=hell(F),g=hell(G),h2=hell(H),i=hell(I),j=hell(J),k=hell(K),l=hell(L),n=hell(N),o2=hell(O);
  vec2 d=vec2(0);float s=0.;kante(d,s,(1.-f.x)*(1.-f.y),b,e,m,g,j);kante(d,s,f.x*(1.-f.y),c,m,g,h2,k);kante(d,s,(1.-f.x)*f.y,m,i,j,k,n);kante(d,s,f.x*f.y,g,j,k,l,o2);
  float r=dot(d,d);bool z=r<3e-5;d=z?vec2(1,0):d*inversesqrt(r);s*=.5;s*=s;float st=1./max(abs(d.x),abs(d.y));vec2 kk=vec2(1.+(st-1.)*s,1.-.5*s);float lob=.5-.29*s,cl=1./lob;vec3 S=vec3(0);float W=0.;
  punkt(S,W,vec2(0,-1)-f,d,kk,lob,cl,B);punkt(S,W,vec2(1,-1)-f,d,kk,lob,cl,C);punkt(S,W,vec2(-1,0)-f,d,kk,lob,cl,E);punkt(S,W,-f,d,kk,lob,cl,F);punkt(S,W,vec2(1,0)-f,d,kk,lob,cl,G);punkt(S,W,vec2(2,0)-f,d,kk,lob,cl,H);
  punkt(S,W,vec2(-1,1)-f,d,kk,lob,cl,I);punkt(S,W,vec2(0,1)-f,d,kk,lob,cl,J);punkt(S,W,vec2(1,1)-f,d,kk,lob,cl,K);punkt(S,W,vec2(2,1)-f,d,kk,lob,cl,L);punkt(S,W,vec2(0,2)-f,d,kk,lob,cl,N);punkt(S,W,vec2(1,2)-f,d,kk,lob,cl,O);
  vec3 mn=min(min(F,G),min(J,K)),mx=max(max(F,G),max(J,K)),t=S/W;t+=(t-(B+C+E+H+I+L+N+O)*.125)*uA.w;t=clamp(t,mn,mx);return t/(1.-min(max(t.r,max(t.g,t.b)),.9995))/ex;}
void main(){vec2 px=1./vec2(textureSize(uT,0));vec3 c=tap(vQ);float ex=texture(uE,vec2(.5)).r;
  c=scharf(vQ,px,ex);
  if(uSp.z>.002){vec2 d=uSp.xy-vQ;d*=uSp.z*smoothstep(.13,.62,length(d*vec2(1.,.8)));float j=h(gl_FragCoord.xy+fract(uA.z)*17.);for(int i=1;i<7;i++)c+=tap(vQ+d*(float(i)-j)*.17);c/=7.;}
  if(uL2.w>0.){vec2 d=(vQ-.5);d*=dot(d,d)*uL2.w;c.r=tap(vQ+d).r;c.b=tap(vQ-d).b;}
  vec3 b=texture(uB,vQ).rgb;c=mix(c,b,uA.x);
  if(vS>.001){vec2 as=vec2(uSu.w,1.),dl=(vQ-uSu.xy)*as,ce=(.5-uSu.xy);float rr=length(dl);vec3 fl=vec3(1.,.72,.42)*(.030/(1.+rr*rr*420.)+.012*exp(-abs(dl.y)*70.)*exp(-abs(dl.x)*3.2));for(int i=0;i<5;i++){float k=.35+float(i)*.42,sz=.020+.022*float((i*3)%5);float r2=length((vQ-(uSu.xy+ce*k*1.35))*as)/sz;vec3 tc=i%3==0?vec3(.35,.9,.7):i%3==1?vec3(.9,.45,.8):vec3(1.,.7,.3);fl+=tc*(smoothstep(1.,.86,r2)*.0022+smoothstep(.16,.0,abs(r2-.95))*.0016);}c+=fl*vS;}c*=ex*uWB;vec2 q=(vQ-.5)*vec2(1.,.85);c*=1.-uA.y*smoothstep(.18,.85,dot(q,q)*2.6);
  vec3 v=agx(c);v=pow(max(v,vec3(0)),vec3(uG.x));float l=dot(v,vec3(.2126,.7152,.0722));v=l+(v-l)*uG.y;v=mat3(1.196879,-.0528968517,-.0529716355,-.0980208811,1.15190312,-.0980434501,-.099029744,-.0989611768,1.15107367)*v;v=clamp(v,0.,1.);v=mix(v,v*v*(3.-2.*v),uG.z);
  {float y=dot(v,vec3(.2126,.7152,.0722));v=mix(vec3(y),v,uL2.x);v=mix(v,v*uL0.rgb*2.,uL0.a*(1.-smoothstep(0.,.62,y)));v=mix(v,1.-(1.-v)*(1.-(uL1.rgb-.5)*.6),uL1.a*smoothstep(.30,1.,y));v=clamp((v-.5)*uL2.y+.5,0.,1.);v=v*(1.-uL2.z)+uL2.z*vec3(1.,.96,1.04);}
  v+=(h(gl_FragCoord.xy+fract(uA.z)*61.)-.5)*.012;v=mix(v,vec3(0),uG.w);o=vec4(v,1.);}`;
// smoothing for devices that do without several samples per point: looks for edges in the finished picture
const FS_AA = `in vec2 vQ;uniform sampler2D uT,uB,uE;out vec4 o;
vec3 tap(vec2 q){vec3 c=texture(uT,q).rgb;return any(isnan(c))||any(isinf(c))?texture(uB,q).rgb:c;}
void main(){vec2 px=1./vec2(textureSize(uT,0));float ex=texture(uE,vec2(.5)).r;vec3 c=tap(vQ);
#define LH(v) dot(sqrt(min((v)*ex,vec3(4))),vec3(.299,.587,.114))
#define LU(x,y) LH(tap(vQ+vec2(x,y)*px))
  float m=LH(c),n=LU(0,-1),s=LU(0,1),e=LU(1,0),w=LU(-1,0),mn=min(m,min(min(n,s),min(e,w))),mx=max(m,max(max(n,s),max(e,w))),rg=mx-mn;if(rg<max(.03,mx*.10)){o=vec4(c,1.);return;}
  float nw=LU(-1,-1),ne=LU(1,-1),sw=LU(-1,1),se=LU(1,1);bool hz=abs(nw+sw-2.*w)+abs(n+s-2.*m)*2.+abs(ne+se-2.*e)>=abs(nw+ne-2.*n)+abs(e+w-2.*m)*2.+abs(sw+se-2.*s);
  float l1=hz?n:w,l2=hz?s:e,g1=abs(l1-m),g2=abs(l2-m),gs=.25*max(g1,g2),st=hz?px.y:px.x,la;if(g1>=g2){st=-st;la=.5*(l1+m);}else la=.5*(l2+m);
  vec2 q=vQ+(hz?vec2(0,st*.5):vec2(st*.5,0)),f=hz?vec2(px.x,0):vec2(0,px.y),a=q-f,b=q+f;float A=LH(tap(a))-la,B=LH(tap(b))-la;bool ra=abs(A)>=gs,rb=abs(B)>=gs;
  for(int i=0;i<7&&!(ra&&rb);i++){float k=i<1?1.5:i<4?2.:i<6?4.:8.;if(!ra){a-=f*k;A=LH(tap(a))-la;ra=abs(A)>=gs;}if(!rb){b+=f*k;B=LH(tap(b))-la;rb=abs(B)>=gs;}}
  float da=hz?vQ.x-a.x:vQ.y-a.y,db=hz?b.x-vQ.x:b.y-vQ.y,po=.5-min(da,db)/(da+db);if(((da<db?A:B)<0.)==(m<la))po=0.;
  float su=clamp(abs((2.*(n+s+e+w)+nw+ne+sw+se)/12.-m)/rg,0.,1.);su=(3.-2.*su)*su*su;po=max(po,su*su*.6);o=vec4(tap(vQ+(hz?vec2(0,st*po):vec2(st*po,0))),1.);}`;
// texture packing: three rgb images -> two rgba layers
const FS_PACK = `in vec2 vQ;uniform sampler2D uT,uB,uE;uniform vec4 uA;layout(location=0) out vec4 a;layout(location=1) out vec4 b;void main(){vec2 q=uA.xy+vQ*uA.zw;vec3 x=texture(uT,q).rgb,y=texture(uB,q).rgb,z=texture(uE,q).rgb;a=vec4(x,z.r);b=vec4(y,z.g);}`;
const FS_PACK1 = `in vec2 vQ;uniform sampler2D uT,uB;uniform vec4 uA;out vec4 a;void main(){vec3 x=texture(uT,vQ).rgb;float v=texture(uB,uA.xy+vQ*uA.zw).r;a=vec4(x,v);}`;
// additive glows (lamps, headlights in the distance, light pools)
const VS_GLOW = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;uniform mat4 uVP;uniform vec3 uR,uU;uniform float uAsp;out vec2 vQ;out vec3 vC;flat out float vF;
void main(){vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;vQ=q;vC=aC.rgb;vF=aC.a;vec3 p=aP.xyz;if(aC.a>.5&&aC.a<1.5){p+=vec3(q*aP.w,0.);}else p+=(uR*q.x+uU*q.y)*aP.w;gl_Position=uVP*vec4(p,1.);}`;
const FS_GLOW = `in vec2 vQ;in vec3 vC;flat in float vF;out vec4 o;void main(){float r=length(vQ);float a=vF>1.5?exp(-r*r*2.6):vF>.5?exp(-r*r*3.2)*smoothstep(1.,.7,r):exp(-r*r*70.)*1.1+exp(-r*r*13.)*.20+exp(-r*r*3.6)*.030;o=vec4(vC*a*smoothstep(1.,.6,r),1.);}`;

// soft contact shadows under cars and people (multiplied onto the ground)
const VS_BLOB = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;uniform mat4 uVP;out vec2 vL;flat out vec4 vS;
void main(){vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;vec2 l=q*(aC.xy+.6);vL=l;vS=aC;float n=floor(aC.z),dz=0.;if(n>0.){vS.z=fract(aC.z);dz=((floor(n/256.)-128.)*l.y+(mod(n,256.)-128.)*l.x)*.01;} // slope along and across, packed into the whole part
float c=cos(aP.w),s=sin(aP.w);gl_Position=uVP*vec4(aP.x+c*l.x-s*l.y,aP.y+s*l.x+c*l.y,aP.z+dz,1.);}`;
const FS_BLOB = `in vec2 vL;flat in vec4 vS;out vec4 o;void main(){vec2 q=abs(vL)-(vS.xy-vS.w);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-vS.w;float a=vS.z*smoothstep(.58,-.42,d);o=vec4(vec3(1.-a),1.);}`;

// ================================================================== airport island and causeway (markings follow from the position)
const VS_ISLE = `layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;uniform mat4 uVP;uniform vec3 uCam;out vec3 vP,vN;flat out float vT;void main(){vP=aP;vN=aN.xyz;vT=aN.w;gl_Position=uVP*vec4(aN.w>5.5?mix(aP,uCam,.0028):aP,1.);}`; // the airfield on the island lies on coarse land: it is drawn a touch nearer
const FS_ISLE = S_COMMON + `
in vec3 vP,vN;flat in float vT;uniform sampler2DArray uSA,uSB;uniform sampler2D uDec;uniform float uCut;layout(location=0) out vec4 oC;
void surf(vec2 uv,float L,out vec3 alb,out vec2 nt,out float ao,out float ro){vec4 A=texture(uSA,vec3(uv.x,-uv.y,L)),M=texture(uSB,vec3(uv.x,-uv.y,L));alb=A.rgb*A.rgb;nt=M.xy*2.-1.;ao=M.z;ro=A.a;}
float bx(vec2 p,vec2 h){vec2 a=fwidth(p)+1e-4;vec2 d=smoothstep(h+a*.5,h-a*.5,abs(p));vec2 m=min(vec2(1),h*2./max(a,1e-4)+.1);return d.x*d.y*m.x*m.y;}
float rect(vec2 p,vec2 c,vec2 h){return bx(p-c,h);}
void main(){vec3 V=uCam-vP;float dist=length(V);V/=dist;vec3 N=normalize(vN);vec2 w=vP.xy;vec3 alb;vec2 nt=vec2(0);float ao=1.,ro=.92,wet=uFogP.w;int ty=int(vT+.5);if(uCut>.5&&ty==0&&abs(w.x-590.)<42.9&&abs(w.y+986.)<19.9)discard;float big=vn(w*.05)*.6+vn(w*.31+7.)*.4,mrk=0.,yel=0.,soft=0.;
  if(ty==1){vec2 q=w*.8+vP.z;float a=vn(q*1.3),b=vn(q*.7+9.);alb=vec3(.26,.25,.235)*(.45+.7*a)*(.6+.6*b);alb=mix(alb,vec3(.05,.06,.045),smoothstep(-1.9,-2.7,vP.z));vec2 g=vec2(vn((q+vec2(.08,0.))*1.3)-a,vn((q+vec2(0.,.08))*1.3)-a)/.08;N=normalize(N+vec3(-g*.9,0.));}
  else if(ty==5){float u=abs(N.x)>.5?w.y:w.x,z=vP.z;vec2 j=vec2(3.-abs(fract(u/6.)-.5)*6.,.6-abs(fract(z/1.2+.5)-.5)*1.2);float a=vn(vec2(u*.7,z*1.6)),b=vn(vec2(u*2.9,z*.6+5.));alb=vec3(.37,.355,.33)*(.62+.42*a+.18*b);alb*=1.-.42*max(smoothstep(.05,.015,j.x),smoothstep(.04,.012,j.y));alb*=1.-.35*smoothstep(.55,.85,vn(vec2(u*1.3,z*.18+3.)));alb=mix(alb,vec3(.035,.050,.036),smoothstep(-1.45,-2.35,z+.35*a));alb*=mix(1.,1.25,smoothstep(-.32,-.28,z));}
  else{
    float rw=max(rect(w,vec2(0.,-1330.),vec2(1095.,31.)),0.),tx=rect(w,vec2(0.,-1225.),vec2(1052.,12.));for(int i=-2;i<3;i++)tx=max(tx,rect(w,vec2(float(i)*520.,-1277.),vec2(12.,56.)));tx=max(tx,rect(w,vec2(-150.,-1195.),vec2(12.,30.)));tx=max(tx,rect(w,vec2(260.,-1195.),vec2(12.,30.)));tx=max(tx,rect(w,vec2(0.,-1195.),vec2(12.,30.)));
    float ap=rect(w,vec2(70.,-1092.),vec2(420.,86.)),road=0.,walk=rect(w,vec2(0.,-948.),vec2(150.,16.));road=max(rect(w,vec2(0.,-903.),vec2(6.,24.)),rect(w,vec2(300.,-925.),vec2(640.,6.)));road=max(road,rect(w,vec2(930.,-968.),vec2(6.,48.)));if(ty==0){road=max(road,rect(w,vec2(590.,-949.),vec2(6.,18.)));ap=max(ap,max(rect(w,vec2(590.,-1062.5),vec2(62.,58.5)),rect(w,vec2(509.,-1092.),vec2(20.,12.))));}float lot=rect(w,vec2(118.,-899.),vec2(92.,17.));road=max(road,lot);vec2 pc=ty==3?vec2(235.,-728.):vec2(930.,-1060.);float pad=smoothstep(52.5,51.5,length(w-pc)+(ty==3?12.:0.));ap=max(ap,pad);float dk=ty==2?1.:0.,sand=0.;if(ty==2){road=1.;rw=tx=ap=walk=pad=lot=0.;}
    if(ty==4){rw=tx=pad=dk=0.;lot=rect(w,vec2(-399.,-484.),vec2(31.,16.));road=max(max(rect(w,vec2(-360.,-492.),vec2(6.,34.)),rect(w,vec2(-347.,-512.),vec2(80.,6.))),lot);ap=smoothstep(1.62,1.58,min(min(w.x+432.,-262.-w.x),w.y+574.));float lawn=max(max(rect(w,vec2(-399.,-464.3),vec2(31.,2.7)),rect(w,vec2(-309.,-464.3),vec2(41.,2.7))),max(rect(w,vec2(-400.,-527.),vec2(30.,1.7)),rect(w,vec2(-306.,-527.),vec2(38.,1.7))));walk=(1.-lawn)*(1.-road)*(1.-ap);}
    if(ty==3){vec2 q=w-vec2(235.,-704.);float r=length(q);rw=tx=walk=0.;lot=rect(q,vec2(-28.,62.),vec2(20.,14.));road=max(max(rect(q,vec2(0.,56.),vec2(6.,49.)),smoothstep(4.5,4.3,abs(r-88.))),lot);ap=max(pad,max(max(rect(q,vec2(-38.,-6.),vec2(16.,18.)),rect(q,vec2(42.,50.),vec2(21.,19.))),max(rect(q,vec2(20.,8.),vec2(24.,14.)),rect(q,vec2(-46.,36.),vec2(14.,13.)))));sand=smoothstep(92.6,97.,r+vn(w*.4)*3.);}
    if(ty==6){pad=dk=road=lot=0.;rw=rect(w,vec2(960.,1090.),vec2(26.,613.));tx=(1.-rw)*step(w.x,1030.);ap=step(1030.,w.x)*step(w.x,1112.);walk=step(1112.,w.x);}
    vec3 g,g2;vec2 n1,n2;float a1,a2,r1,r2;surf(w/1.6,3.,g,n1,a1,r1);surf(w*mat2(.6,.8,-.8,.6)/2.3,3.,g2,n2,a2,r2);alb=mix(g,g2,.5)*mix(vec3(.72,.78,.65),vec3(1.22,1.10,.92),big)*.92;nt=n1*.7;ao=a1;if(sand>0.)alb=mix(alb,vec3(.62,.49,.33)*(.82+.3*vn(w*2.3)),sand);
    float hard=max(max(rw,tx),max(ap,road));if(hard>0.){vec3 s1;vec2 m1;float o1,q1;surf(w/2.7,0.,s1,m1,o1,q1);s1=max(s1,vec3(.045,.044,.042))*(.80+.42*big);
      if(rw>.01){s1*=.80;float ry=ty==6?960.-w.x:w.y+1330.,rx=ty==6?w.y-1090.:w.x,ax=abs(rx)+(ty==6?485.:0.);float gr=smoothstep(.35,.5,abs(fract(rx*2.6)-.5))*(1.-smoothstep(10.,40.,dist));s1*=1.-.15*gr;float rub=exp(-pow(abs(ry)/7.5,2.))*smoothstep(200.,560.,ax)*smoothstep(1000.,860.,ax)*smoothstep(.25,.75,vn(vec2(rx*.012,ry*1.7)));s1*=1.-.62*rub;
        mrk=max(mrk,bx(vec2(0.,abs(ry)-21.6),vec2(1.,.45))*step(ax,1062.));mrk=max(mrk,bx(vec2(mod(rx+25.,50.)-25.,ry),vec2(15.,.45))*step(ax,930.));float k=abs(ry)-2.9;mrk=max(mrk,bx(vec2(ax-1040.,mod(k,3.)-1.5),vec2(15.,.85))*step(0.,k)*step(k,18.));mrk=max(mrk,bx(vec2(ax-690.,abs(ry)-10.),vec2(24.,4.)));for(int i=0;i<3;i++){float f=float(i);mrk=max(mrk,bx(vec2(ax-(890.-f*85.),abs(ry)-10.),vec2(11.,2.6-.7*f)));}mrk=max(mrk,bx(vec2(ax-1061.,ry),vec2(.9,21.8)));
        if(ax>955.&&ax<1005.&&abs(ry)<14.){float sd=sign(rx);vec2 u=vec2(-ry*-sd/26.+.5,(ax-957.)/44.);vec2 q=vec2((sd<0.?0.:.5)+clamp(u.x,0.,1.)*.5,(ty==6?.5:0.)+.5*clamp(u.y,0.,1.));mrk=max(mrk,texture(uDec,vec2(q.x,q.y)).r);}mrk*=(.55+.45*smoothstep(.2,.6,vn(w*3.1)))*(1.-.55*rub);}
      if(ap>.01){vec2 j=abs(fract(w/6.)-.5);float jt=smoothstep(.012+fwidth(w.x)/6.,.004,min(.5-j.x,.5-j.y));vec3 cc=vec3(.29,.285,.27)*(.80+.30*big)*(.92+.16*h12(floor(w/6.)));cc*=1.-.35*smoothstep(.55,.85,vn(w*.21+4.))*vn(w*1.7);cc*=1.-.42*jt;s1=mix(s1,cc,ap);if(ty==6){yel=max(rect(w,vec2(1071.,1090.),vec2(.16,90.)),max(rect(w,vec2(1071.,1070.6),vec2(3.,.2)),rect(w,vec2(1030.,1000.),vec2(41.,.16))+rect(w,vec2(1030.,1180.),vec2(41.,.16))));}else if(pad<.5){for(int i=0;i<4;i++){float x=i==1?-5.25:i==2?40.25:-48.5+44.*float(i);yel=max(yel,rect(w,vec2(x,-1075.),vec2(.16,42.)));}yel=max(yel,rect(w,vec2(70.,-1122.),vec2(400.,.16)));mrk=max(mrk,rect(w,vec2(70.,-1041.+0.),vec2(400.,.10))*.0);}else{float r=length(w-pc);yel=max(yel,smoothstep(.25,.12,abs(r-(ty==3?31.:46.))));if(ty==3){vec2 q=w-pc;float a=atan(q.y,q.x)*22.;yel=max(yel,smoothstep(.75,.68,abs(r-38.2))*smoothstep(.45,.55,abs(fract(a+r*.35)-.5)*2.));mrk=max(mrk,smoothstep(.16,.08,abs(r-24.)));mrk=max(mrk,bx(vec2(q.x*sign(1.),mod(q.y,4.)-2.),vec2(.12,1.2))*step(11.,abs(q.y))*step(r,30.));}s1=mix(s1,vec3(.05),smoothstep(26.,8.,r)*.75);}}
      if(ty==6)yel=max(yel,step(980.,w.x)*step(w.x,1031.)*max(rect(w,vec2(1007.,1000.),vec2(26.,.17)),rect(w,vec2(1007.,1180.),vec2(26.,.17))));if(tx>.01&&rw<.5){float c=abs(w.y+1225.)*step(ap,.5);yel=max(yel,rect(w,vec2(0.,-1225.),vec2(1040.,.17)));for(int i=-2;i<3;i++)yel=max(yel,rect(w,vec2(float(i)*520.,-1268.),vec2(.17,43.)));yel=max(yel,rect(w,vec2(-150.,-1190.),vec2(.17,35.)));yel=max(yel,rect(w,vec2(260.,-1190.),vec2(.17,35.)));yel=max(yel,rect(w,vec2(0.,-1190.),vec2(.17,35.)));for(int i=-2;i<3;i++)yel=max(yel,rect(w,vec2(float(i)*520.,-1291.),vec2(11.5,.6))*step(.4,fract(w.x*.5)));}
      if(road>.01){vec2 q3=w-vec2(235.,-704.);vec2 l=ty==2?vec2(w.x>120.?w.x-235.:w.x<-120.?w.x+360.:w.x,w.y):ty==4?(abs(w.x+360.)<6.6&&w.y>-506.?vec2(w.x+360.,w.y):vec2(w.y+512.,w.x)):ty==3?(abs(q3.x)<7.&&q3.y>0.?vec2(q3.x,q3.y):vec2(length(q3)-88.,atan(q3.y,q3.x)*88.)):abs(w.y+925.)<7.?vec2(w.y+925.,w.x):w.x>400.&&w.x<700.?vec2(w.x-590.,w.y):w.x>700.?vec2(w.x-930.,w.y):vec2(w.x,w.y);if(lot<.5){float ed=abs(l.x);mrk=max(mrk,bx(vec2(l.x,mod(l.y,9.)-4.5),vec2(.07,1.5)));mrk=max(mrk,bx(vec2(ed-5.45,0.),vec2(.07,1.)));if(ty==2){alb=vec3(.33,.325,.31)*(.85+.25*big);s1=mix(s1,alb,smoothstep(5.85,5.95,ed));}}else{vec2 u=ty==4?vec2(mod(w.x+428.5,3.1)-1.55,abs(w.y+484.)-10.6):ty==3?vec2(mod(w.x-2.,5.)-2.5,abs(w.y+642.)-8.6):vec2(mod(w.x-26.,3.0)-1.5,abs(w.y+899.)-11.);if(ty==3)u.x=(abs(u.x)-1.)*1.;mrk=max(mrk,bx(vec2(abs(u.x)-1.5,u.y),vec2(.06,2.6)));}}
      alb=mix(alb,s1,hard);nt=mix(nt,m1*.8,hard);ro=mix(ro,q1,hard);ao=mix(ao,1.,hard);}
    if(walk>.01){vec3 s2;vec2 m2;float o2,q2;surf(w/3.2,4.,s2,m2,o2,q2);alb=mix(alb,s2*.85*(.8+.42*big),walk);nt=mix(nt,m2,walk);ro=mix(ro,q2,walk);}
    soft=1.-sat(hard+walk);alb*=mix(vec3(1),mix(vec3(.88,.92,.88),vec3(1.05,1.03,1.),smoothstep(.42,.58,abs(fract((w.x+w.y*.3)/26.)-.5)*2.))*mix(vec3(1),vec3(1.34,1.10,.80),.6*smoothstep(.48,.80,vn(w*.017+3.))),soft);
    alb=mix(alb,vec3(.66,.65,.62),sat(mrk)*.92);alb=mix(alb,vec3(.62,.42,.03),sat(yel)*.9);}
  float nf=1.-smoothstep(14.,60.,dist);nt*=nf;ao=mix(.92,ao,nf);float pud=0.;if(wet>0.&&N.z>.8){pud=smoothstep(.60,.72,vn(w*.33+11.)*.62+vn(w*1.27)*.34+.10*wet)*wet*(1.-soft);alb*=mix(1.,.62,wet)*mix(1.,.8,pud);nt*=1.-pud*.96;ro=mix(mix(ro,.36,wet*.85),.035,pud);}
  vec3 Nm=normalize(vec3(nt,0.)+N);float vis=uMisc.w>=0.&&dot(N,uSun)>0.?sunVis(vP,N,1.):0.;vec3 up=shE(vec3(0,0,1)),E=up*ao+uSunE*max(dot(Nm,uSun),0.)*vis/PI+headE(vP,Nm);if(uFogP.z>.5&&ty!=1&&ty!=5)E+=vec3(.017,.013,.009)*(.4+.6*vn(w*.013));vec3 c=alb*E+sunSpec(Nm,V,max(ro,.07),vec3(.04))*uSunE*vis*(.35+.65*wet);
  if(dist<90.||wet>0.){float F=.04+.96*pow(1.-max(dot(Nm,V),0.),5.)*(wet>0.?1.:(1.-ro)*.8);vec3 R=reflect(-V,Nm);R.z=abs(R.z);c=mix(c,envR(R,vP,dist*.8,wet>0.?mix(.42,.03,pud):ro),sat(F*(wet>0.?mix(.55,1.,pud)*(1.-.9*soft):.35)));}
  oC=vec4(fog(c,vP),1.);}`;

// cloud deck: seen from above, from below while climbing, and the white moment inside
const FS_CLOUD = S_COMMON + `
in vec2 vQ;uniform vec3 uR,uU,uF;uniform vec4 uCl;layout(location=0) out vec4 oC;
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(.8,.6,-.6,.8)*p*2.07+3.1;a*=.5;}return s;}
void main(){vec2 q=vQ*2.-1.;vec3 d=normalize(uF+uR*q.x+uU*q.y);float H=uCl.x,up=uCam.z<H?1.:0.,dz=H-uCam.z;float inn=exp(-dz*dz/(uCl.y*uCl.y));vec3 sky=shE(vec3(0,0,1)),lit=sky*.95+mix(uSunE,vec3(lum(uSunE)),.42)*max(uSun.z,.20)*.36;vec4 o=vec4(0);gl_FragDepth=.99999;
  float t=dz/d.z;if(t>0.&&abs(d.z)>1e-4){vec2 p=uCam.xy+d.xy*t;float far=smoothstep(9000.,42000.,t);vec2 u=p*.00095+uMisc.x*.0011;float cov=(vn(p*.00019+5.)-.42)*.34;float den=fb(u)+cov;vec2 sd=normalize(uSun.xy+1e-4)*.12;float d2=fb(u+sd)+cov;den=mix(den,.56,far*.8);float a=smoothstep(.41,.53,den),th=smoothstep(.45,.78,den);float sh=clamp(.45+(den-d2)*3.4+th*.25,0.,1.);sh=mix(sh,.62,far);vec3 sc=mix(uSunE,vec3(lum(uSunE)),.42);vec3 hi=sky*.95+sc*max(uSun.z,.20)*.40,lo=sky*.80+sc*.030;vec3 c=mix(lo,hi,sh);if(up>.5)c=mix(c,lo*.85,th*.7);vec3 P=vec3(p,H);float k=exp(-t*mix(1.3e-5,3.2e-5,up));c=mix(mix(fogCol(d),skyHi(d),smoothstep(1700.,3600.,uCam.z)),c,k);a*=up>.5?uCl.z*exp(-t*1.1e-4):1.;if(up<.5)a=max(a,smoothstep(30000.,110000.,t));o=vec4(c*a,a);vec4 cp=uVP*vec4(P,1.);if(cp.w>0.)gl_FragDepth=min(cp.z/cp.w*.5+.5,.99999);}
  if(inn>.003){float n=.75+.25*fb(d.xy*3.+uMisc.x*.4);float a=clamp(inn*1.25*n,0.,.985);vec3 c=lit*(.85+.2*n);o=vec4(c*a+o.rgb*(1.-a),a+o.a*(1.-a));if(a>.10){vec4 cp=uVP*vec4(uCam+d*25.,1.);gl_FragDepth=min(gl_FragDepth,cp.z/cp.w*.5+.5);}}
  oC=o;}`;

// ================================================================== space: earth, moon, sun, stars
const S_SPACE = `
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb3(vec3 p,int n){float s=0.,a=.5;for(int i=0;i<n;i++){s+=a*n3(p);p=mat3(.0,.8,.6,-.8,.36,-.48,-.6,-.48,.64)*p*2.03+1.7;a*=.5;}return s;}
uniform vec4 uEa,uMo;uniform vec3 uEx,uEy,uEz; // earth: height above ground in earth radii, turn, glow, view kind; axes: z points away from the centre of the earth; moon: direction, angular radius
vec3 stars(vec3 d){vec3 L=vec3(0);for(int k=0;k<2;k++){float s=k==0?95.:210.;vec3 a=abs(d);vec3 q=a.x>a.y&&a.x>a.z?vec3(d.yz/d.x,sign(d.x)):a.y>a.z?vec3(d.xz/d.y,2.*sign(d.y)):vec3(d.xy/d.z,3.*sign(d.z));vec2 g=q.xy*s,i=floor(g),f=fract(g)-.5;vec2 r=h22(i+q.z*37.+float(k)*91.);float b=pow(r.x,k==0?140.:80.);vec2 o=(h22(i+q.z*11.+7.)-.5)*.7;float w=length(f-o)/(uMisc.y*s*.95+.012);L+=mix(vec3(1.,.82,.62),vec3(.72,.84,1.),r.y)*b*exp(-w*w)*(k==0?3.4:1.1);}
  float m=dot(d,normalize(vec3(.35,.62,.70)));float band=exp(-m*m*26.);float n=fb3(d*5.+3.,4),du=smoothstep(.42,.68,fb3(d*8.+9.,4));L+=band*(.020+.055*n*n)*(1.-.75*du)*vec3(.95,.90,1.05);return L;}
vec3 earthCol(vec3 n,vec3 V,out float cl){float c=cos(uEa.y),s=sin(uEa.y);vec3 q=vec3(dot(n,vec3(0.1104,-0.9939,0.0000)),dot(n,vec3(0.9016,0.1002,0.4208)),dot(n,vec3(-0.4182,-0.0465,0.9072)));q=vec3(c*q.x-s*q.z,q.y,s*q.x+c*q.z);
#ifdef HQ
  const int A=7,C=7;
#else
  const int A=5,C=5;
#endif
  float ct=fb3(q*1.9+vec3(2.2,.4,5.1),A);ct+=.040+.014*(n3(q*58.)-.5)+.008*(n3(q*150.)-.5);float land=smoothstep(.505,.517,ct);float lat=abs(q.y);float fine=1.-smoothstep(.10,.34,uEa.x);if(fine>0.)ct+=fine*(.007*(n3(q*390.)-.5)+.004*(n3(q*1050.)-.5));float hum=fb3(q*3.1+9.,4)+fine*(.07*(n3(q*420.)-.5)+.06*(n3(q*1100.)-.5))+.10*(n3(q*160.)-.5);vec3 gr=mix(vec3(.034,.070,.022),vec3(.30,.205,.11),smoothstep(.46,.66,hum+.22*(1.-smoothstep(.12,.42,abs(lat-.38)))));gr=mix(gr,vec3(.18,.15,.12),smoothstep(.60,.70,ct));gr=mix(gr,vec3(.75,.78,.82),smoothstep(.80,.90,lat+.10*hum));vec3 sea=mix(vec3(.010,.050,.085),vec3(.004,.016,.045),smoothstep(.50,.40,ct));vec3 alb=mix(sea,gr,land);
  vec3 w=q*2.6+vec3(0.,0.,uMisc.x*.0012);w+=.55*vec3(n3(w*1.4),n3(w*1.4+7.),n3(w*1.4+13.));cl=smoothstep(.49,.72,fb3(w,C)+.05*sin(q.y*9.)+.030*(n3(w*120.)-.5)+.012*(n3(w*300.)-.5));float nl=dot(n,uSun);float day=smoothstep(-.07,.16,nl);vec3 su=uSunE/PI*mix(vec3(1.25,.62,.34),vec3(1),smoothstep(.02,.34,nl));
  vec3 L=alb*su*max(nl,0.)*(1.-.55*cl);vec3 H=normalize(uSun+V);L+=(1.-land)*(1.-cl)*uSunE*.055*pow(max(dot(n,H),0.),90.)*day;L=mix(L,vec3(.86,.87,.90)*su*(.06+max(nl,0.)),cl*.94);
  float ni=1.-smoothstep(-.10,.05,nl);if(ni>0.){float ci=smoothstep(.60,.80,n3(q*34.))*smoothstep(.45,.75,n3(q*140.))+.35*smoothstep(.72,.9,n3(q*70.));L+=vec3(1.,.66,.30)*ci*land*ni*(1.-cl*.8)*.55;}
  return L;}
vec3 spaceSky(vec3 d,bool full){vec3 L=vec3(0);float h=uEa.x;vec3 e=vec3(dot(d,uEx),dot(d,uEy),dot(d,uEz));vec3 su=vec3(dot(uSun,uEx),dot(uSun,uEy),dot(uSun,uEz));bool hit=false;float b=e.z*(1.+h),cc=h*(2.+h),disc=b*b-cc;float atm=0.;
  if(h<50.&&b<0.&&disc>0.){hit=true;float t=-b-sqrt(disc);vec3 n=vec3(0.,0.,1.+h)+e*t;vec3 nw=uEx*n.x+uEy*n.y+uEz*n.z;float cl;vec3 g=earthCol(nw,-d,cl);float mu=max(dot(nw,-d),0.);float nl=dot(nw,uSun);float dy=smoothstep(-.14,.22,nl);float k=1.-exp(-.10/max(mu,.055));vec3 sc=mix(vec3(1.1,.42,.16),vec3(.20,.44,1.),smoothstep(-.09,.09,nl));L=g*exp(-vec3(.10,.22,.48)*.30/max(mu,.10))+sc*k*dy*uSunE*.082;}
  else{if(full)L=stars(d)*(1.-min(1.,uEa.z*1.3));float sr=acos(clamp(dot(d,uSun),-1.,1.));L+=uSunE*(smoothstep(.0085,.0070,sr)*60.+.10*exp(-sr*60.)+.012*exp(-sr*9.));
    float mr=acos(clamp(dot(d,uMo.xyz),-1.,1.));if(mr<uMo.w){vec3 u=normalize(cross(vec3(0.,.1,1.),uMo.xyz)),v=cross(uMo.xyz,u);vec2 p=vec2(dot(d,u),dot(d,v))/sin(uMo.w);float z=sqrt(max(0.,1.-dot(p,p)));vec3 n=normalize(u*p.x+v*p.y-uMo.xyz*z);vec3 q=vec3(p,z);float f=fb3(q*2.2+4.,5),g=fb3(q*9.+2.,4);float cr=0.;for(int i=0;i<3;i++){vec3 c=q*(3.+float(i)*4.7);vec3 ic=floor(c);float rr=h13(ic+float(i)*17.);float r=length(fract(c)-.5);cr+=(smoothstep(.36*rr,.30*rr,r)*-.5+smoothstep(.07,.0,abs(r-.36*rr))*.8)*step(.45,rr)/(1.+float(i));}vec3 a=mix(vec3(.115,.112,.108),vec3(.30,.295,.285),smoothstep(.40,.62,f))*(.75+.6*g)*(1.+.35*cr);L=a*uSunE/PI*max(dot(n,uSun)+.08*cr,0.)+a*.004;}
    if(h<50.&&b<0.){float m=length(cross(vec3(0.,0.,1.+h),e))-1.;float t=-b;vec3 n=normalize(vec3(0.,0.,1.+h)+e*t);float nl=dot(n,su);float dy=smoothstep(-.20,.12,nl);vec3 sc=mix(vec3(1.,.36,.12),vec3(.22,.50,1.),smoothstep(-.12,.06,nl+m*6.));float a=exp(-max(m,0.)/.0068);L=L*(1.-a*.8)+sc*a*dy*uSunE*.115+vec3(.10,.35,.18)*exp(-abs(m-.016)/.0022)*.012*(1.-dy);}}
  return L;}
`;
const FS_ORBIT = S_COMMON + S_SPACE + `
in vec2 vQ;uniform vec3 uR,uU,uF;layout(location=0) out vec4 oC;
void main(){vec2 q=vQ*2.-1.;vec3 d=normalize(uF+uR*q.x+uU*q.y);vec3 L=spaceSky(d,true);if(uEa.z>0.){float s=dot(d,normalize(uF));float n=fb3(vec3(d.xy*7.,uMisc.x*5.),4);L+=vec3(1.,.34,.10)*uEa.z*(.35+1.3*n)*smoothstep(.98,.55,s)*1.7+vec3(1.,.55,.30)*uEa.z*.25*n;}oC=vec4(L,1.);}`;
// surface of the moon: grey dust with craters, tracks fade with distance
const VS_MOON = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;uniform mat4 uVP;out vec3 vP,vN;void main(){vP=aP;vN=aN;gl_Position=uVP*vec4(aP,1.);}`;
const FS_MOON = S_COMMON + S_SPACE + `
in vec3 vP,vN;uniform vec4 uTr[48];uniform float uTn;layout(location=0) out vec4 oC;
void main(){vec3 V=uCam-vP;float dist=length(V);V/=dist;vec3 N=normalize(vN);vec2 w=vP.xy;float nr=1.-smoothstep(18.,90.,dist),n2=1.-smoothstep(3.,16.,dist);float a=vn(w*.9),b=vn(w*3.7),c=vn(w*17.);vec2 g=vec2(0.);float e=.05;g+=vec2(vn((w+vec2(e,0.))*3.7)-b,vn((w+vec2(0.,e))*3.7)-b)/e*.055*nr;g+=vec2(vn((w+vec2(.012,0.))*17.)-c,vn((w+vec2(0.,.012))*17.)-c)/.012*.010*n2;
  for(int k=0;k<2;k++){float s=k==0?.55:2.1;vec2 q=w*s,i=floor(q),f=fract(q);vec2 r=h22(i+float(k)*19.);vec2 o=.3+.4*r,p=f-o;float R=.05+.20*r.x*r.y,l=length(p);if(r.x>.35&&l<R*1.6){float t=l/R;float sl=mix(t*1.25,-(1.6-t)*1.25,smoothstep(.80,1.14,t));g+=p/max(l,1e-3)*sl*.55*(k==0?nr:n2+.2*nr);}}
  float al=1.;for(int i=0;i<48;i++){if(float(i)>=uTn)break;vec2 p=w-uTr[i].xy;if(dot(p,p)>.2)continue;vec2 f=uTr[i].zw;vec2 l=vec2(dot(p,vec2(f.y,-f.x)),dot(p,f));float s=length(l/vec2(.062,.155));float in_=smoothstep(1.08,.90,s);al*=1.-.42*in_*(.65+.35*step(.45,fract(l.y*28.)));g+=l.x*0.*f;}
  N=normalize(N-vec3(g,0.));vec3 alb=vec3(.118,.114,.109)*(.80+.30*a+.16*b)*(1.+.10*c*n2)*al;float vis=uMisc.w>=0.?sunVis(vP,normalize(vN),1.):1.;float nl=max(dot(N,uSun),0.),nv=max(dot(N,V),.03);float op=max(dot(V,uSun),0.);float br=nl/(nl+nv)*1.55;vec3 L=alb*(uSunE/PI*vis*br*step(1e-4,nl)*(1.+.9*pow(op,14.))+shE(N))+headE(vP,N)*alb;float k=smoothstep(660.,950.,length(w-vec2(6000.)));L=mix(L,vec3(.118,.114,.109)*uSunE/PI*max(uSun.z,0.)*1.1,k*.75);oC=vec4(L,1.);}`;
// smoke and steam: soft lit puffs, sorted by the caller
const VS_PUFF = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;uniform mat4 uVP;uniform vec3 uR,uU;out vec2 vQ;out vec4 vC;out vec3 vW;void main(){vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;vQ=q;vC=aC;vec3 p=aP.xyz+(uR*q.x+uU*q.y)*aP.w;vW=p;gl_Position=uVP*vec4(p,1.);}`;
const FS_PUFF = S_COMMON + `
in vec2 vQ;in vec4 vC;in vec3 vW;uniform vec3 uR,uU;layout(location=0) out vec4 oC;void main(){float r=length(vQ);float n=vn(vQ*2.3+vW.xy*.05+vC.w*9.)*.6+vn(vQ*5.1+vW.yz*.09)*.4;float a=clamp(vC.w,0.,1.)*(1.-smoothstep(.35,1.,r+(n-.5)*.75))*(1.-smoothstep(.70,1.,r));if(a<.004)discard;vec3 N=normalize(uR*vQ.x+uU*vQ.y+cross(uR,uU)*sqrt(max(.05,1.-r*r)));vec3 E=shE(N)*1.05+mix(uSunE,vec3(lum(uSunE)),.55)*(.30+.70*max(dot(N,uSun),0.))*.27;vec3 c=vC.rgb*E;oC=vec4(fog(c,vW)*a,a);}`;
