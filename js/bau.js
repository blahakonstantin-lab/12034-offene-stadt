// Everything people have built on the island: villages, farms, inn, church, castle, lighthouse, mountain hut, signs, poles. Shapes come from build/bau.py, places from build/dorf.py.
'use strict';
const VS_BAU = S_NB + `
layout(location=0) in vec4 aPn;layout(location=2) in vec4 aMu;layout(location=4) in vec4 iA;layout(location=5) in vec4 iB;layout(location=6) in vec4 iC;layout(location=7) in vec4 iD;
uniform mat4 uVP;uniform float uS;uniform vec4 uMisc;out vec3 vP,vN,vL,vO;out vec2 vUV;out float vAO;flat out vec4 vT;flat out float vM;
void main(){vec3 l=aPn.xyz*uS;vec2 e=nb(aPn.w);vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);n=normalize(n);vM=floor(aMu.y*255.+.5);vL=l;vO=n;vAO=aMu.x;vUV=aMu.zw;vT=iD;
  if(vM>28.5&&vM<29.5){float t=uMisc.x;l.z+=.035*sin(t*1.7+l.x*2.3+iA.w)*sin(t*1.1+l.y*1.9);}
  if(vM>44.5&&vM<46.5){float k=smoothstep(.70,1.25,l.y),t=uMisc.x;l.z+=k*.055*sin(t*.9+iA.w*3.)*step(.05,l.z);l.x+=k*.07*sin(t*.53+iB.w*5.);}
  vec4 p=vec4(l,1.);vP=vec3(dot(iA,p),dot(iB,p),dot(iC,p));vN=vec3(dot(iA.xyz,n),dot(iB.xyz,n),dot(iC.xyz,n));gl_Position=uVP*vec4(vP,1.);}`;
const FS_BAU = S_COMMON + `
in vec3 vP,vN,vL,vO;in vec2 vUV;in float vAO;flat in vec4 vT;flat in float vM;layout(location=0) out vec4 oC;
float jt(float f,float w){return smoothstep(w,0.,min(f,1.-f));}
// stones of all sizes with joints: distance to the nearest joint, number of the stone
float stein(vec2 p,out float id){vec2 i=floor(p),f=fract(p),c=i;float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+h22(i+g)*.76+.12-f;float d=dot(r,r);if(d<a){b=a;a=d;c=i+g;}else if(d<b)b=d;}id=h12(c+3.7);return sqrt(b)-sqrt(a);}
void main(){
  vec3 V=uCam-vP;float dist=length(V);V/=dist;vec3 N=normalize(vN),O=normalize(vO);if(!gl_FrontFacing){N=-N;O=-O;}int m=int(vM+.5);float sd=vT.w,px=dist*uMisc.y,night=uFogP.z,ao=vAO,ro=.9,me=0.,tr=0.,h=0.,bk=1.;vec3 alb=vec3(.5),em=vec3(0);
  vec2 t2=normalize(vec2(-O.y,O.x)+vec2(1e-5,0.));vec2 q=abs(O.z)>.72&&m!=7&&m!=8?vL.xy:vec2(dot(vL.xy,t2),vL.z);
  float rr=m==12?0.:vUV.x*16.;if(rr>.05){rr=max(.5,floor(rr*2.+.5)*.5);q=vec2(atan(O.y,O.x)*rr,vL.z);}
  float nah=1.-smoothstep(.010,.034,px);
  if(m==1){float a=vn(q*.55+sd*7.),b=vn(q*3.1+9.),c=vn(q*13.);alb=vT.rgb*(.88+.13*a+.07*b+.04*c*nah);alb*=1.-.13*smoothstep(.40,.95,vn(vec2(q.x*2.1+sd*3.,q.y*.17)))*smoothstep(.2,2.,vL.z);float d=smoothstep(1.5,.0,vL.z+.7*a-.2);alb=mix(alb,alb*vec3(.60,.58,.50),d*.55);h=(c*.0016+vn(q*41.)*.0009)*nah;ro=.93;}
  else if(m==3){alb=vec3(.70,.69,.65)*(.92+.10*vn(q*2.7+sd));ro=.7;}
  else if(m==4){float id,e=stein(q*vec2(2.5,3.7)+sd,id),k=smoothstep(.02,.16,e);float a=vn(q*17.+id*30.);vec3 s=mix(vec3(.20,.185,.165),vec3(.42,.385,.33),id);s=mix(s,vec3(.36,.29,.20),step(.80,fract(id*7.3))*.7);s*=.80+.34*a;vec3 f=vec3(.40,.37,.32)*(.8+.3*vn(q*9.));float w=1.-smoothstep(.02,.09,px);alb=mix(vec3(.315,.29,.25)*(.85+.3*vn(q*1.9)),mix(f,s,k),w);alb=mix(alb,vec3(.085,.105,.045),smoothstep(.62,.86,vn(q*1.3+7.)+.25*smoothstep(1.2,-.6,vL.z))*.55);h=(k*.016+a*.004)*w;ro=.94;ao*=mix(1.,.62+.38*k,w);}
  else if(m==5||m==6){float H=.46,r=floor(q.y/H),w=.60+.38*h12(vec2(r,3.)),u=q.x/w+h12(vec2(r,9.))*7.,c=floor(u);vec2 f=vec2(fract(u)*w,fract(q.y/H)*H);float e=min(min(f.x,w-f.x),min(f.y,H-f.y)),id=h12(vec2(c,r)+.5),k=smoothstep(.004,.034+px,e),a=vn(q*9.+id*20.)*.6+vn(q*27.)*.4;float y=1.-smoothstep(.02,.10,px);vec3 s=mix(vec3(.30,.275,.235),vec3(.46,.42,.355),id)*(.78+.36*a);alb=mix(vec3(.36,.335,.285)*(.84+.3*vn(q*.8+2.)),mix(vec3(.20,.185,.155),s,k),y);alb*=1.-.28*smoothstep(.45,.9,vn(vec2(q.x*1.3,q.y*.12)+5.));alb=mix(alb,vec3(.09,.11,.05),smoothstep(.60,.85,vn(q*.9+3.)+.3*smoothstep(3.,-1.,vL.z))*.6);h=(k*.012+a*.007)*y;ro=.93;}
  else if(m==7||m==8){vec3 t1=vec3(t2,0.),up=cross(O,t1);if(up.z<0.)up=-up;q=vec2(rr>.05?q.x:dot(vL,t1),vL.z/max(up.z,.2));float k=1.-smoothstep(.018,.075,px);
    if(m==7){float u=q.x/.235,v=q.y/.34,c=floor(u),r=floor(v),fu=fract(u)-.5,fv=fract(v),id=h12(vec2(c,r)+.3),s=fract(sd*3.71);vec3 b=s<.52?vec3(.40,.135,.062):s<.80?vec3(.29,.105,.058):vec3(.115,.112,.118);alb=b*mix(1.,.66+.66*id,k)*(.80+.36*vn(q*.55+sd));alb=mix(alb,b*vec3(1.35,1.5,1.6),step(.90,id)*.35*k);alb=mix(alb,vec3(.24,.235,.17),smoothstep(.60,.86,vn(q*1.1+sd*5.))*.42);alb=mix(alb,vec3(.075,.095,.035),smoothstep(.70,.92,vn(q*.8+11.))*.5);h=(.017*cos(fu*6.2832)+.026*(1.-fv))*k;ao*=1.-k*.50*smoothstep(.80,1.,fv)-k*.34*smoothstep(.30,.5,abs(fu));ro=s<.80?.82:.62;}
    else{float r=floor(q.y/.20),fv=fract(q.y/.20),w=.13,u=q.x/w+h12(vec2(r,5.))*9.,c=floor(u),fu=fract(u),id=h12(vec2(c,r)+.7);float g=vn(vec2(q.x*70.,q.y*4.+id*9.));alb=mix(vec3(.185,.150,.118),vec3(.30,.285,.265),smoothstep(.25,.85,vn(q*.6+sd)*.7+id*.3))*mix(1.,.72+.50*id+.12*g,k);alb=mix(alb,vec3(.085,.105,.05),smoothstep(.66,.9,vn(q*.9+4.))*.5);h=(.020*(1.-fv)+.010*id)*k;ao*=1.-k*.55*smoothstep(.86,1.,fv)-k*.4*jt(fu,.07);ro=.9;}}
  else if(m==9||m==38||m==39){float w=m==9?.165:.21,u=(m!=38?q.x:q.y)/w,c=floor(u),f=fract(u),id=h12(vec2(c,2.+floor(sd*9.)));vec2 g=m!=38?q:q.yx;float a=vn(vec2(g.x*46.+id*50.,g.y*1.5+id*9.))*.62+vn(vec2(g.x*120.,g.y*4.))*.38,k=1.-smoothstep(.012,.05,px),j=m==39||m==38&&abs(O.z)<.5?0.:jt(f,.035+px*2.)*k;vec3 b=m==9?mix(vec3(.150,.082,.044),vec3(.225,.180,.140),smoothstep(.15,.9,vn(vec2(q.x*.4+sd*3.,q.y*.5))*.75+id*.3)):m==38?vec3(.33,.185,.085):sd<.35?vec3(.150,.066,.030):sd<.55?vec3(.030,.085,.050):sd<.75?vec3(.035,.075,.125):vec3(.115,.020,.014);alb=b*(.72+.36*id)*(.70+.55*mix(.55,a,k));alb*=1.-.72*j;h=(a*.0022-j*.008)*(1.-smoothstep(.002,.009,px));ro=m==39?.55:.80;}
  else if(m==10){float v=q.y/.215,r=floor(v),f=fract(v),id=h12(vec2(r,4.)),a=vn(vec2(q.x*1.7+id*30.,q.y*48.))*.6+vn(vec2(q.x*5.,q.y*120.))*.4,k=1.-smoothstep(.012,.05,px);alb=mix(vec3(.200,.098,.042),vec3(.130,.072,.040),vn(vec2(q.x*.35+sd*5.,q.y*.4)))*(.80+.30*id)*(.68+.60*mix(.55,a,k));float c=1.-pow(abs(f*2.-1.),4.);alb*=.42+.58*c;h=(sqrt(max(0.,1.-pow(abs(f*2.-1.),2.6)))*.045+a*.003)*(1.-smoothstep(.02,.09,px));ao*=.55+.45*c;ro=.82;}
  else if(m==11){float a=vn(vec2(vL.x*9.+vL.z*3.,vL.y*9.+vL.z*31.))*.6+vn(vL.xz*37.+vL.y*21.)*.4;alb=vec3(.105,.058,.032)*(.66+.62*a);h=a*.0026*nah;ro=.8;}
  else if(m==12){float r=fract(vAO*61.7+sd*7.3);ao=1.;vec2 u=vUV;float cu=smoothstep(.36,.30,abs(u.x-.5)*-1.+.5+.05*sin(u.y*9.+r*20.));float fold=.80+.20*sin(u.x*95.);bool vor=r>.30;vec3 R=reflect(-V,N);float d1=max(dot(N,V),.05);vec2 w=u-.5+vec2(dot(-V.xy,t2),-V.z)*.30/d1;float room=.30+.45*vn(vec2(w.x*3.+r*50.,w.y*2.5))+.25*step(.3,w.y);alb=vec3(.035,.030,.026)*room*2.;if(vor)alb=mix(alb,vec3(.42,.40,.36)*fold,cu*.85);if(night>.5&&r>.42){em=mix(vec3(1.,.62,.28),vec3(1.,.80,.55),fract(r*9.))*(.10+.13*room)*(vor?1.-.35*cu*fold:1.);}if(vAO>.998){vec2 g=(vUV-.5)*vec2(3.3,2.6)+vec2(dot(-V.xy,t2),-V.z)*.8/d1;float fl=floor(g.y*2.4+5.),fy=fract(g.y*2.4+5.),hh=h12(vec2(floor(g.x*6.5),fl));vec3 k=hh<.3?vec3(.42,.05,.04):hh<.5?vec3(.05,.18,.40):hh<.7?vec3(.52,.38,.05):hh<.85?vec3(.07,.30,.11):vec3(.46);k*=fy<.42+.42*fract(hh*7.)?1.:.10;alb=mix(k,vec3(.42),step(.88,fy))*.5;alb*=1.-.5*smoothstep(1.1,1.7,abs(g.y));em=alb*(night>.5?1.1:.22)+vec3(.012);}ro=.05;me=0.;bk=2.;}
  else if(m==13){float s=fract(sd*5.13);vec3 b=vT.x>.60&&vT.z>.56?vec3(.045,.135,.265):s<.38?vec3(.045,.125,.070):s<.62?vec3(.150,.030,.018):s<.82?vec3(.070,.110,.135):vec3(.180,.095,.045);float f=fract(vL.z/.062),k=1.-smoothstep(.006,.022,px);alb=b*(.86+.2*vn(q*5.+sd))*mix(1.,.55+.60*f,k);h=f*.008*k;ro=.62;}
  else if(m==14){alb=vec3(.028)*(.8+.4*vn(q*9.));ro=.55;me=.2;}
  else if(m==15){alb=vec3(.36,.37,.37)*(.75+.35*vn(vL.xz*5.+vL.y*3.));ro=.42;me=.8;}
  else if(m==16){float a=vn(vec2(q.x*3.,q.y*.5))*.6+vn(q*7.)*.4;alb=mix(vec3(.11,.27,.215),vec3(.22,.43,.35),a);float r=jt(fract(q.x/.62),.05);h=r*.012*nah;alb*=1.-.25*r;ro=.72;me=.1;}
  else if(m==17){alb=vec3(.80,.52,.16);ro=.30;me=.9;}
  else if(m==18){float id,e=stein(q*7.2+3.,id),k=smoothstep(.03,.22,e),w=1.-smoothstep(.010,.040,px);alb=mix(vec3(.25,.235,.21)*(.9+.2*vn(q*1.1)),mix(vec3(.10,.095,.085),mix(vec3(.20,.19,.18),vec3(.37,.35,.315),id)*(.82+.3*vn(q*31.)),k),w);alb*=.82+.30*vn(q*.5+4.);h=k*.010*w;ro=.80;ao*=mix(1.,.6+.4*k,w);}
  else if(m==19){float a=vn(q*23.),b=vn(q*61.)*nah;alb=vec3(.36,.335,.29)*(.62+.38*a+.35*b)*(.85+.25*vn(q*.6));h=(a*.006+b*.004)*nah;ro=.96;}
  else if(m==20){float a=vn(q*1.4+sd),b=vn(q*19.);alb=vec3(.37,.355,.33)*(.78+.26*a+.10*b);h=b*.0010*nah;ro=.88;}
  else if(m==21||m==22){vec3 p=vL*15.;float a=vn(p.xy+p.z*.71),b=vn(p.yz*1.3+p.x*.53+5.),c=vn(vL.xy*41.+vL.z*37.);if(m==21){float s=h12(vec2(floor(vL.x*2.1+sd*9.),3.));alb=(s<.50?vec3(.60,.022,.026):s<.78?vec3(.62,.085,.21):vec3(.62,.56,.53))*(.55+.55*c+.20*a);}else{alb=mix(vec3(.028,.070,.016),vec3(.085,.165,.038),a)*(.62+.65*c);h=(a+b*.7+c*.4)*.018*nah;ao*=.50+.50*max(a,b);}tr=.4;ro=.85;}
  else if(m==23){float a=vn(vec2(q.x*7.+q.y*3.,q.y*46.-q.x*21.)),b=vn(q*vec2(63.,19.)+9.);alb=mix(vec3(.36,.26,.10),vec3(.58,.45,.20),a*.6+b*.4)*(.85+.25*vn(q*2.));h=(a+b)*.007*nah;ro=.95;}
  else if(m==24){float f=sin(q.y*62.8),k=1.-smoothstep(.012,.04,px);alb=vec3(.50,.51,.51)*(.80+.25*vn(q*vec2(2.,.4)))*(1.-.16*k*f);h=f*.008*k;ro=.40;me=.75;alb=mix(alb,vec3(.30,.13,.06),smoothstep(.70,.95,vn(vec2(q.x*2.,q.y*.5)+3.))*.4);}
  else if(m==25){float a=vn(vL.xy*1.7+vL.z*1.3)*.5+vn(vL.yz*4.1+vL.x*2.7)*.3+vn(vL.xz*11.+vL.y*7.)*.2;alb=mix(vec3(.16,.145,.125),vec3(.40,.365,.315),a);alb=mix(alb,vec3(.09,.115,.045),smoothstep(.45,.85,O.z*.6+vn(vL.xy*2.3)*.6)*.65);h=a*.10*(1.-smoothstep(.02,.12,px))+vn(vL.xy*27.+vL.z*19.)*.006*nah;ro=.95;}
  else if(m==26){float a=vn(q*.8),b=vn(q*7.);alb=mod(floor(vL.z/5.2),2.)>.5?vec3(.52,.045,.035):vec3(.72,.71,.68);alb*=.84+.14*a+.06*b;alb*=1.-.22*smoothstep(.45,.95,vn(vec2(q.x*1.9,q.y*.13)));h=b*.0014*nah;ro=.62;}
  else if(m==27){alb=vec3(.70,.62,.48);em=vec3(1.,.70,.36)*(night>.5?1.5:0.);ro=.3;}
  else if(m==28){alb=vec3(.8);em=vec3(1.,.95,.82)*(night>.5?6.:1.2);ro=.3;}
  else if(m==29){float s=fract(sd*7.7),g=atan(vL.y-floor(vL.y),vL.x-floor(vL.x));vec3 c=s<.34?vec3(.60,.055,.045):s<.67?vec3(.055,.20,.33):vec3(.62,.36,.05);alb=mix(c,vec3(.68,.66,.60),step(.5,fract((vL.x+vL.y*.62)*1.35)))*(.88+.14*vn(q*21.));tr=.8;ro=.9;}
  else if(m==30){float t=uMisc.x;vec2 g=vec2(vn(vP.xy*5.+t*1.3),vn(vP.yx*5.-t*1.1))-.5;N=normalize(N+vec3(g*.30,0.));alb=vec3(.02,.06,.06);ro=.05;bk=2.;}
  else if(m==31){alb=vec3(.72,.72,.70);ro=.45;}
  else if(m==32){alb=vec3(.020);ro=.72;}
  else if(m==33){alb=vec3(.72,.46,.03);ro=.45;}
  else if(m==34){alb=vec3(.025,.105,.34);ro=.45;}
  else if(m==35){alb=vT.rgb;ro=.28;bk=2.;}
  else if(m==36){alb=vec3(.018);ro=.85;}
  else if(m==37){vec2 g=fract(vL.xz*9.);em=vec3(.35,.80,1.)*(.35+.65*step(.4,vn(vL.xz*7.+floor(uMisc.x*.7))))*(night>.5?.35:1.2)*step(.12,min(g.x,g.y));alb=vec3(.02);ro=.15;}
  else if(m==40){alb=vec3(.012,.010,.009);ao=1.;ro=1.;}
  else if(m==42){alb=vec3(.46,.045,.032)*(.85+.2*vn(q*4.));ro=.55;}
  else if(m==43){float a=vn(vL.xy*2.1),b=vn(vL.xy*23.);alb=mix(vec3(.055,.090,.022),vec3(.11,.145,.040),a)*(.7+.6*b);ro=.95;}
  else if(m==45){vec3 p=vL*vec3(1.,1.,1.1)+sd*37.;float a=vn(p.xy*2.1+p.z*1.7),b=vn(p.yz*2.6+p.x*1.3),c=vn(vL.yz*vec2(38.,90.)+vL.x*60.);float w=smoothstep(.50,.56,a*.55+b*.45);vec3 br=sd<.72?vec3(.215,.085,.035):vec3(.030,.024,.022);alb=vT.r<.70?vec3(.23,.115,.050)*(.8+.4*a):mix(br,vT.rgb*.80,w);if(vL.y>1.05&&vT.r>.70)alb=mix(alb,vT.rgb*.82,.75);alb*=.80+.30*c*nah+.10*a;alb=mix(alb,vec3(.16,.12,.075),smoothstep(.45,.05,vL.z)*.5);h=c*.0014*nah;ro=.82;tr=.12;}
  else if(m==46){alb=mix(vec3(.10,.075,.055),vec3(.34,.27,.20),vn(vL.xz*9.+vL.y*7.));ro=.6;}
  else if(m==44){float a=vn(q*31.),b=vn(q*1.7),c=vn(q*7.);alb=vec3(.058,.058,.060)*(.72+.34*a*nah+.22*b+.16*c);alb*=1.-.35*smoothstep(.66,.80,vn(q*.42+3.));h=a*.0024*nah;ro=.86;}
  if(h!=0.){vec3 a=dFdx(vP),b=dFdy(vP);float x=dFdx(h),y=dFdy(h);vec3 r=cross(b,N),s=cross(N,a);float d=dot(a,r);vec3 n=normalize(abs(d)*N-sign(d)*(x*r+y*s));N=normalize(mix(N,n,.85));}
  vec4 lm=gndLM(vP.xy);vec3 up=shE(vec3(0,0,1))+1e-5,occ=clamp(lm.rgb/up,vec3(0),vec3(2.));vec3 bnc=up*vec3(.115,.105,.060)+uSunE*max(uSun.z,0.)*vec3(.030,.032,.014)*lm.a;vec3 amb=(shE(N)*occ*.86+bnc*(.75-.45*N.z))*ao;if(night>.5)amb+=vec3(.0040,.0052,.0078)*ao;
  float nl=dot(N,uSun),vis=uMisc.w>=0.&&(nl>0.||tr>0.)?sunVis(vP,nl>0.?normalize(vN)*(gl_FrontFacing?1.:-1.):-N,lm.a):0.;vec3 Es=uSunE*vis;vec3 c=alb*(1.-me)*(amb+Es*max(nl,0.)/PI+headE(vP,N));if(tr>0.)c+=alb*vec3(1.15,1.1,.7)*Es*max(-nl,0.)*tr*.5/PI;
  vec3 F0=mix(vec3(.04),alb,me);float nv=max(dot(N,V),.02);vec3 R=reflect(-V,N);
  if(ro<.6||me>.3){vec3 F=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);vec3 rf;float dn=smoothstep(.04,-.10,R.z);if(m==12||bk>1.5){vec3 s=pano(normalize(vec3(R.xy,max(R.z,.02))),ro*6.);vec3 g=vec3(.075,.095,.040)*(lm.rgb+uSunE*max(uSun.z,0.)*lm.a/PI);rf=mix(s,g,dn);if(m==12){F=vec3(.05+.95*pow(1.-nv,5.))*1.15;float wv=vn(vP.xz*1.3+vP.y)*.10;rf*=.92+wv;}}else rf=mix(envR(R,vP,dist,ro),vec3(.08)*lm.rgb,dn*.7);c+=rf*F*sat(ao*1.3);}
  c+=sunSpec(N,V,max(ro,.10),F0)*Es*step(0.,nl)*(ro>.7?.6:1.);
  oC=vec4(fog(c+em,vP),1.);}`;

// ---------------------------------------------------------------- ground plans: known as soon as the land is there, before any model
const BG = { c: null, leer: [] }, bgKey = (x, y) => Math.floor((x - LX0) / 16) * 1024 + Math.floor((y - LY0) / 16);
function bauGrund(J) { // eight whole numbers each: x, y (dm), half sizes (5 cm), turn, from, to (dm), kind 0 wall, 1 floor, 2 paved
  const M = BG.c = new Map(), c = J && J.c || J || []; for (let i = 0; i + 7 < c.length; i += 8) {
    const k = c[i + 7], e = { x: c[i] / 10, y: c[i + 1] / 10, a: c[i + 2] / 20, b: c[i + 3] < 0 ? -1 : c[i + 3] / 20, c: Math.cos(c[i + 4] / 1000), s: Math.sin(c[i + 4] / 1000), z0: k === 1 ? c[i + 5] / 100 : c[i + 5] / 10, z1: c[i + 6] / 10, k }, r = (e.b < 0 ? e.a : Math.hypot(e.a, e.b)) + 4;
    for (let x = Math.floor((e.x - r - LX0) / 16); x <= Math.floor((e.x + r - LX0) / 16); x++) for (let y = Math.floor((e.y - r - LY0) / 16); y <= Math.floor((e.y + r - LY0) / 16); y++) { const q = x * 1024 + y; let L = M.get(q); if (!L) M.set(q, L = []); L.push(e); }
  }
}
const bauIn = (e, x, y, m) => { const dx = x - e.x, dy = y - e.y; if (e.b < 0) return dx * dx + dy * dy < (e.a + m) * (e.a + m); return Math.abs(dx * e.c + dy * e.s) < e.a + m && Math.abs(dy * e.c - dx * e.s) < e.b + m; };
function bauAt(x, y, m) { if (!BG.c) return false; const L = BG.c.get(bgKey(x, y)); if (L) for (const e of L) if (bauIn(e, x, y, m)) return true; return false; } // is something built here (m: distance, up to 4 m)
function bauFloor(x, y) { if (!BG.c || !cityOut(x, y)) return undefined; const L = BG.c.get(bgKey(x, y)); if (!L) return undefined; let f; for (const e of L) { if (e.k === 1 && bauIn(e, x, y, 0)) return e.z0; if (e.k === 2 && f === undefined && bauIn(e, x, y, 0) && !roadAt(x, y, 0)) f = landZ(x, y) + .05; } return f; }
function bauHit(p, rad, z, push) { // walls
  if (!BG.c || Bau.state !== 2) return; const L = BG.c.get(bgKey(p.x, p.y)); if (!L) return;
  for (const e of L) {
    if (e.k || z > e.z1 || z < e.z0) continue; const dx = p.x - e.x, dy = p.y - e.y;
    if (e.b < 0) { const d = Math.hypot(dx, dy), m = rad + e.a; if (d < m && d > 1e-5) push(dx / d, dy / d, m - d, e.a < .4 ? 1 : 0); continue; }
    const u = dx * e.c + dy * e.s, v = dy * e.c - dx * e.s; if (Math.abs(u) >= e.a + rad || Math.abs(v) >= e.b + rad) continue; let nu, nv, d; const du = u - clamp(u, -e.a, e.a), dv = v - clamp(v, -e.b, e.b), q = Math.hypot(du, dv);
    if (q > 1e-5) { if (q >= rad) continue; nu = du / q; nv = dv / q; d = rad - q; } else { const a = e.a - Math.abs(u), b = e.b - Math.abs(v); if (a < b) { nu = Math.sign(u) || 1; nv = 0; d = a + rad; } else { nu = 0; nv = Math.sign(v) || 1; d = b + rad; } }
    push(nu * e.c - nv * e.s, nu * e.s + nv * e.c, d, 0);
  }
}
Grounds.unshift(bauFloor); Lands.push((x, y) => { const f = bauFloor(x, y); return f !== undefined; });

// ---------------------------------------------------------------- loading; places in squares of 64 m
const Bau = { state: 0, g: new Map(), all: [], tun: [], dreh: [], hell: null, kuppel: 0 }, KBAU = { kind: 0, bau: 1 }, BC = 64, bauKey = (x, y) => Math.floor((x - LX0) / BC) * 512 + Math.floor((y - LY0) / BC);
const BAUF = { gasthof: [60, 260, 3000], kirche: [95, 420, 5200], hausa: 0, hausb: 0, hausc: 0, hof: 0, fischa: 0, fischb: 0, scheune: [45, 190, 3000], silo: [38, 150, 2200], stadl: [32, 130, 1500], brunnen: [32, 130, 800], heu: [26, 100, 750], marterl: [30, 110, 420] }, BHAUS = [40, 165, 2800], BTUN = 'burg turm warte huette gasthof kirche brunnen tank aussicht seehaus marterl steg'.split(' ');
function bauAdd(o) { // {m, x, y, z, h, s, c: colour, w: seed, f: [end of the finest form, of the middle one, sight], p: tilt}
  const I = Bau.info[o.m]; if (!I) return null; Object.assign(o, { s: o.s || 1, c: o.c || WHITE, w: o.w === undefined ? .5 : o.w, R: carRot(o.h || 0, o.p || 0, 0), f: o.f || BAUF[o.m] || BHAUS, r: o.r || Math.max(Math.hypot(I.lo[0], I.lo[1]), Math.hypot(I.hi[0], I.hi[1]), Math.hypot(I.lo[0], I.hi[1]), Math.hypot(I.hi[0], I.lo[1])), t: Math.max(2, I.hi[2]) });
  if (I.lamp.length) o.L = I.lamp.map(q => at3(o.R, q, [o.x, o.y, o.z])); if (o.m === 'fluegel' || o.m === 'kuppel' || o.m === 'kahn') o.an = o.m; if (o.m === 'kuppel') o.t = 6; if (o.m === 'fluegel') { o.r = 43; o.tief = 43; o.t = 43; } if (BTUN.includes(o.m)) Bau.tun.push(o);
  Bau.all.push(o); const k = bauKey(o.x, o.y); if (!Bau.g.has(k)) Bau.g.set(k, []); Bau.g.get(k).push(o); return o;
}
async function bauLoad() {
  if (Bau.state || !Insel.on) return; Bau.state = 1;
  try {
    const [J, b] = await loadPack('a/bau.json'); if (R.lost) return; buildMeshes(J, b); Bau.info = J.info; await rest(); const p = program('bau', VS_BAU, FS_BAU, R.defs || fxDefs()); await readyLater(p); if (R.lost) return; R.prog.bau = p;
    for (const q of J.orte) bauAdd({ m: q[0], x: q[1], y: q[2], z: q[3], h: q[4], c: q[5], w: q[6], f: q[7], p: q[8] }); Bau.state = 2; R.shKey = ''; R.cubeInit = false;
  } catch (e) { console.warn('Bauten', e); Bau.state = 3; }
}
const BM3 = new Array(9);
function bauDreh(o) { // things that move by themselves
  const t = S.time; if (o.an === 'fluegel') { const a = t * .92 + o.w * 9, c = Math.cos(a), s = Math.sin(a), m = o.R; for (let i = 0; i < 9; i += 3) { BM3[i] = m[i] * c - m[i + 2] * s; BM3[i + 1] = m[i + 1]; BM3[i + 2] = m[i] * s + m[i + 2] * c; } return BM3; }
  if (o.an === 'kuppel') return carRot(o.h + .8 + Bau.kuppel, 0, 0); return carRot(o.h + .05 * Math.sin(t * .31 + o.w * 9), .025 * Math.sin(t * .9 + o.w * 7), .045 * Math.sin(t * 1.15 + o.w * 20));
}
function bauQueue(P, cam, shadow, cube) {
  if (Bau.state !== 2 || R.space || Math.hypot(cam[0] + 1024, cam[1] - 2000) > 9000) return; const far = shadow ? 170 : cube ? 260 : 9000, nk = R.q.nah || 1, fk = R.q.far || 1, hi = R.q.small ? .7 : 1;
  const go = o => {
    const f = o.f, r = o.r, dx = o.x - cam[0], dy = o.y - cam[1], d = Math.max(0, Math.hypot(dx, dy, (o.z - cam[2]) * .6) - r); if (d > Math.min(far, f[2] * fk)) return; const lo = o.tief || 1; if (!boxIn(P, o.x, o.y, o.z + (o.t - lo) / 2, r, r, (o.t + lo) / 2)) return;
    const l = cube ? d < 60 ? 1 : 2 : d < f[0] * nk * hi ? 0 : d < f[1] * nk * hi ? 1 : 2; put(TP, o.an ? bauDreh(o) : o.R, o.x, o.y, o.z + (o.an === 'kahn' ? .05 * Math.sin(S.time * 1.3 + o.w * 13) : 0), o.s, o.c, o.w); queue('b_' + o.m + l, TP, 0, 1, KBAU);
  };
  if (far > 900) { for (const o of Bau.all) go(o); return; } const n = Math.ceil(far / BC) + 1, i0 = Math.floor((cam[0] - LX0) / BC), j0 = Math.floor((cam[1] - LY0) / BC); for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) { const L = Bau.g.get(i * 512 + j); if (L) for (const o of L) go(o); }
}
function bauNah(x, y, r, fn) { const n = Math.ceil(r / BC), i0 = Math.floor((x - LX0) / BC), j0 = Math.floor((y - LY0) / BC); for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) { const L = Bau.g.get(i * 512 + j); if (L) for (const o of L) fn(o); } }
// ---------------------------------------------------------------- light at night: wall lamps, the lighthouse, red lamps on the wind turbines
function bauGlow(cam, add) {
  if (Bau.state !== 2 || R.space || !Insel.on || R.preset !== 2) return;
  bauNah(cam[0], cam[1], 230, o => { if (o.L) for (const q of o.L) { const d = Math.hypot(q[0] - cam[0], q[1] - cam[1], q[2] - cam[2]); if (d > 260) continue; add(q[0], q[1], q[2], .55 + d * .004, [.085, .056, .026]); if (d < 120) add(q[0], q[1], o.z + .07, 2.6, [.024, .016, .008], true); } });
  for (const o of Bau.all) if (o.m === 'windrad') { const d = Math.hypot(o.x - cam[0], o.y - cam[1]); if (d < 6000 && Math.sin(S.time * 2.6 + o.w) > .2) add(o.x, o.y, o.z + 84.6, .8 + d * .004, [.5, .02, .01]); } else if (o.m === 'turm') strahl(o.x, o.y, o.z + 24.95, S.time * .55, cam, add);
}
function strahl(x, y, z, a, cam, add) { // two rays that sweep over land and sea
  const d = Math.hypot(x - cam[0], y - cam[1]); if (d > 5200) return; const to = Math.atan2(cam[1] - y, cam[0] - x);
  for (const q of [0, Math.PI]) { const c = Math.cos(a + q), s = Math.sin(a + q), hit = Math.max(0, Math.cos(to - a - q)) ** 90; if (hit > .01) add(x + c * 1.6, y + s * 1.6, z, 3.5 + d * .012 + hit * 7, [.9 * hit, .78 * hit, .55 * hit]); if (d < 1200) for (let k = 0; k < 18; k++) { const r = 5 + k * 5.6, f = Math.exp(-k * .16) * .022; add(x + c * r, y + s * r, z - r * .012, 1.5 + k * .44, [f, f * .92, f * .74]); } } add(x, y, z, 2.2, [.5, .42, .28]);
}
function bauLampen(cam) { if (Bau.state !== 2 || R.preset !== 2 || !Insel.on) return; bauNah(cam[0], cam[1], 60, o => { if (o.L) for (const q of o.L) if (Math.hypot(q[0] - cam[0], q[1] - cam[1], q[2] - cam[2]) < 55) fxLamp(q[0], q[1], q[2], 11, [1, .66, .34], .38); }); }

// ---------------------------------------------------------------- what one can do there: climb towers, look through telescopes, eat, ring the bells
DECKS.kap = { tower: true, near: 1, start: [0, -2.7, 22.6, Math.PI], f: [(x, y) => { const r = Math.hypot(x, y); return r > 1.98 && r < 3.10 ? 22.6 : undefined; }], s: [], b: [] };
DECKS.berg = { tower: true, near: 1, start: [0, -3.2, 27, Math.PI], f: [(x, y) => Math.hypot(x, y) < 4.12 && Math.hypot(x - 2.6, y - 2.6) > .3 ? 27 : undefined], s: [], b: [] };
DECKS.stern = { tower: true, near: 1, start: [0, -8.6, 3.88, Math.PI], f: [(x, y) => Math.abs(x) < 3.3 && y > -11.3 && y < -5.4 ? 3.88 : undefined], s: [], b: [] };
const KEEP = [-10.5, 8.5], KTOR = [-Math.sin(.35) * -5.6 - 10.5, -Math.cos(.35) * 5.6 + 8.5]; // keep of the castle and its door
const bauLoc = (o, x, y) => { const c = Math.cos(o.h), s = Math.sin(o.h), dx = x - o.x, dy = y - o.y; return [dx * c + dy * s, dy * c - dx * s]; }, bauAus = (o, x, y) => { const c = Math.cos(o.h), s = Math.sin(o.h); return [o.x + x * c - y * s, o.y + x * s + y * c]; };
function bauTurm(o, hull, name, lx, ly, door, first) { // up the stairs
  const p = bauAus(o, lx, ly); fadeOn(() => { deckOn({ x: p[0], y: p[1], z: o.z, h: o.h, v: 0, rot: carRot(o.h, 0, 0), hull, name, tuer: bauAus(o, door[0], door[1]) }); if (!Save.get('bau.' + hull, 0)) { Save.set('bau.' + hull, 1); toast(first, 6); } }, 700);
}
function glocke(f, t, vol) { if (!Snd.ctx) return; const c = Snd.ctx, n = c.currentTime + t; [[.5, .7, 5], [1, 1, 4], [1.19, .6, 2.8], [1.5, .35, 2], [2, .5, 1.6], [2.74, .28, 1], [3.76, .16, .6]].forEach(q => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * q[0]; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(vol * q[1], n + .006); g.gain.exponentialRampToValueAtTime(.0003, n + q[2]); o.connect(g); g.connect(Snd.out); o.start(n); o.stop(n + q[2] + .1); }); }
function laeuten(o) { if (S.time < (Bau.glocke || 0)) return; Bau.glocke = S.time + 13; for (let i = 0; i < 9; i++) glocke(262, i * 1.36, .085); for (let i = 0; i < 8; i++) glocke(330, .55 + i * 1.52, .055); toast('Die Glocken läuten über das ganze Tal', 4); void o; }
function fernrohr(yaw, pitch, frei) { Tun.tele = true; Tun.frei = frei; S.yaw = yaw; S.pitch = pitch; S.vx = S.vy = 0; hud(); sndUi(); }
function wunsch() { if (!kaufe(1)) return; sndPing(1760, 0, .08); sndHit(900, .25, .12); const r = Math.random(); setTimeout(() => { if (r < .06) { S.credits = Math.min(MAXC, S.credits + 1000); Save.set('credits', S.credits); sndGood(); hud(); toast('Ein Glückstag: Im Brunnen liegen 1.000 Münzen für dich!', 5); } else if (r < .3) { S.credits = Math.min(MAXC, S.credits + 20); Save.set('credits', S.credits); sndGood(); hud(); toast('Platsch! 20 Münzen springen zurück.', 4); } else toast(['Platsch! Jetzt darfst du dir etwas wünschen.', 'Die Münze sinkt auf den Grund. Wünsch dir was!', 'Man sagt, wer hier wirft, kommt wieder.'][Math.floor(r * 30) % 3], 4); }, 500); }
function gipfelbuch(o) { const L = Save.get('gipfel', []), k = Math.round(o.x) + '/' + Math.round(o.y); if (L.includes(k)) { toast('Du stehst schon im Gipfelbuch. ' + L.length + ' von 4 Gipfeln', 4); return; } L.push(k); Save.set('gipfel', L); const m = L.length === 4 ? 20000 : 2000; S.credits = Math.min(MAXC, S.credits + m); Save.set('credits', S.credits); sndGood(); hud(); bigMsg(L.length === 4 ? 'Alle vier Gipfel!' : 'Gipfel ' + L.length + ' von 4', kronen(m) + ' Münzen fürs Gipfelbuch'); }
Acts.unshift(() => {
  if (R.space || Bau.state !== 2 || S.fading) return null;
  if (Tun.tele && Tun.frei) return { icon: 'x', t: 'Fernrohr loslassen', n: 'Zieh, um dich umzusehen', f: () => { Tun.tele = Tun.frei = false; hud(); } };
  const D = S.deck; if (D) { if (D.d !== DECKS.kap && D.d !== DECKS.berg && D.d !== DECKS.stern || S.mode !== 'walk') return null; const t = D.c.tuer; if (D.d === DECKS.stern) { if (Tun.tele) return { icon: 'x', t: 'Fernrohr loslassen', n: 'Zieh, um dich umzusehen', f: () => { Tun.tele = false; hud(); } }; if (D.y > -10.1) return { icon: 'star', t: 'Durchs große Fernrohr schauen', n: 'Himmel, Berge und die Stadt', f: () => { Bau.dreh = 7; fernrohr(Math.atan2(S.x - 60, -60 - S.y), .02, false); } }; } return { icon: 'exit', t: 'Hinuntersteigen', n: D.c.name, f: () => fadeOn(() => { S.deck = null; goTo(t[0], t[1], D.c.h + Math.PI); }) }; }
  if (S.mode === 'drive' && S.car && S.car.model && Math.abs(S.car.v) < 1.2) { for (const o of Bau.tun) if (o.m === 'tank') { const q = bauLoc(o, S.car.x, S.car.y); if (Math.abs(q[0]) < 8.5 && Math.abs(q[1]) < 6.5) return { icon: 'wrench', t: 'Laden und waschen', n: '9 Münzen, macht auch Beulen weg', f: () => { if (S.car && kaufe(9)) fade(() => { if (S.car) { mend(S.car); S.car.v = 0; } hud(); sndGood(); toast('Voll geladen und blitzblank', 3); }, 500); } }; } return null; }
  if (S.mode !== 'walk' || S.air) return null;
  for (const o of Bau.tun) {
    if (Math.abs(o.x - S.x) > 45 || Math.abs(o.y - S.y) > 45) continue; const [x, y] = bauLoc(o, S.x, S.y), at = (a, b, r) => Math.hypot(x - a, y - b) < r;
    if (o.m === 'turm' && at(0, -5.4, 1.9)) return { icon: 'boat', t: 'Hinaufsteigen', n: 'Leuchtturm, 31 Meter hoch', f: () => bauTurm(o, 'kap', 'Leuchtturm', 0, 0, [0, -6], 'Der Ausblick vom Leuchtturm: Klippen, Meer und die ganze Insel.') };
    if (o.m === 'burg' && at(KTOR[0], KTOR[1], 2)) return { icon: 'star', t: 'Auf den Turm steigen', n: 'Bergfried der Burg Falkenstein', f: () => bauTurm(o, 'berg', 'Burg Falkenstein', KEEP[0], KEEP[1], [KTOR[0] + .4, KTOR[1] - .9], 'Oben auf dem Bergfried: Von hier siehst du bis zur Stadt.') };
    if (o.m === 'warte') { if (at(0, -12.8, 1.9)) return { icon: 'star', t: 'Sternwarte betreten', n: 'Zum großen Fernrohr auf der Terrasse', f: () => bauTurm(o, 'stern', 'Sternwarte', 0, 0, [0, -13.2], 'Die Terrasse der Sternwarte. Durchs große Fernrohr siehst du bis in die Stadt.') }; }
    if (o.m === 'aussicht' && at(0, -4.4, 1.3)) return { icon: 'star', t: 'Durchs Fernrohr schauen', n: 'Über Küste und Meer', f: () => fernrohr(o.h + Math.PI, -.03, true) };
    if (o.m === 'huette' && at(0, -5.7, 2)) return { icon: 'cup', t: 'Kaiserschmarrn essen', n: '9 Münzen', f: () => { if (kaufe(9)) flink(180, 'Mit Zwetschkenröster! Drei Minuten lang läufst du schneller.'); } };
    if (o.m === 'gasthof' && at(0, -6, 2)) return { icon: 'cup', t: 'Im Gasthof einkehren', n: 'Knödel und Apfelsaft, 8 Münzen', f: () => { if (kaufe(8)) flink(150, 'Das hat gutgetan! Eine Weile läufst du schneller.'); } };
    if (o.m === 'tank' && Math.abs(x) < 2.2 && y > 6.4 && y < 8.6) return { icon: 'cup', t: 'Eis kaufen', n: '5 Münzen', f: () => { if (kaufe(5)) flink(90, 'Ein Eis am Stiel! Kurz läufst du schneller.'); } };
    if (o.m === 'kirche' && at(0, -11.4, 2)) return S.time < (Bau.glocke || 0) ? null : { icon: 'star', t: 'Glocken läuten', n: 'Kirche', f: () => laeuten(o) };
    if (o.m === 'brunnen' && at(0, 0, 3.4)) return { icon: 'star', t: 'Münze hineinwerfen', n: 'Und etwas wünschen', f: wunsch };
  }
  for (const o of Bau.kreuz || (Bau.kreuz = Bau.all.filter(q => q.m === 'kreuz'))) if (Math.hypot(o.x - S.x, o.y - S.y) < 4 && Math.abs(S.z - o.z) < 5) return { icon: 'star', t: 'Ins Gipfelbuch schreiben', n: Math.round(o.z) + ' Meter hoch', f: () => gipfelbuch(o) };
  return null;
});
const Dorf = { t: 0, hier: '', bim: 3, muh: 14 };
function kuhLaut(dt) { // cow bells, now and then a moo
  if (!Snd.ctx || (Dorf.bim -= dt) > 0) return; Dorf.bim = .5 + Math.random() * 1.8; if (S.car && Math.abs(S.car.v || 0) > 16 || (S.z || 0) > 800) return; const L = []; bauNah(S.x, S.y, 60, o => { if (o.m[0] === 'k' && o.m[1] === 'u' && o.m[2] === 'h') { const d = Math.hypot(o.x - S.x, o.y - S.y, o.z - S.z); if (d < 58) L.push([d, o]); } }); if (!L.length) return;
  const [d, o] = L[Math.floor(Math.random() * L.length)], v = .05 / (1 + d / 7), c = Snd.ctx, n = c.currentTime; for (let k = 0; k < (o.w < .5 ? 1 : 2); k++) [[1, 1, .5], [2.32, .5, .28], [3.9, .22, .14]].forEach(q => { const w = c.createOscillator(), g = c.createGain(), t = n + k * .19; w.type = 'triangle'; w.frequency.value = (520 + o.w * 360) * q[0]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * q[1], t + .004); g.gain.exponentialRampToValueAtTime(.0002, t + q[2]); w.connect(g); g.connect(Snd.out); w.start(t); w.stop(t + q[2] + .05); });
  if ((Dorf.muh -= 1) < 0) { Dorf.muh = 16 + Math.random() * 22; const w = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), l = 1.1 + Math.random() * .6; w.type = 'sawtooth'; w.frequency.setValueAtTime(118, n); w.frequency.linearRampToValueAtTime(158, n + l * .35); w.frequency.linearRampToValueAtTime(104, n + l); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(260, n); f.frequency.linearRampToValueAtTime(720, n + l * .4); f.frequency.linearRampToValueAtTime(300, n + l); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v * 1.7, n + .16); g.gain.setValueAtTime(v * 1.7, n + l * .7); g.gain.linearRampToValueAtTime(0, n + l); w.connect(f); f.connect(g); g.connect(Snd.out); w.start(n); w.stop(n + l + .05); }
}
function bauStep(dt) {
  if (Bau.state === 2 && !S.paused && !R.space) kuhLaut(dt);
  if (Bau.dreh > 0) { Bau.dreh -= dt; Bau.kuppel += dt * .24 * Math.min(1, Bau.dreh); } if (!Insel.on || !Insel.dorf || S.paused || (Dorf.t += dt) < .5) return; Dorf.t = 0; if (S.mode === 'title' || R.space) return;
  if (!Bau.boote && Bau.state === 2 && Boote.state === 2 && Flott.state === 2) bauBoote(); const D = Insel.dorf.dorf; let h = ''; for (const k in D) if (Math.hypot(D[k][1] - S.x, D[k][2] - S.y) < D[k][3] * .85 && Math.max(S.z || 0, S.car && S.car.fly || 0) < 140) h = k; if (h === Dorf.hier) return; Dorf.hier = h; if (!h || S.fading) return;
  const L = Save.get('doerfer', []); if (L.includes(h)) return; L.push(h); Save.set('doerfer', L); const n = Object.keys(D).length, m = L.length === n ? 5000 : 500; S.credits = Math.min(MAXC, S.credits + m); Save.set('credits', S.credits); sndGood(); bigMsg(D[h][0], L.length === n ? 'Alle ' + n + ' Dörfer besucht: ' + kronen(m) + ' Münzen' : 'Zum ersten Mal hier: ' + kronen(m) + ' Münzen, Dorf ' + L.length + ' von ' + n); hud();
}
// boats at the jetties of the fishing villages, free to take; they come last in the list, so that the numbers of all others stay the same for everybody online
function bauBoote() {
  Bau.boote = true; const K = [['kutter', 4.9, 7], ['rib', 3.9, 9], ['holz', 4.0, 13], ['tret', 3.7, 5], ['kat', 5.4, 4], ['tret', 3.7, 12]]; let i = 0;
  for (const o of Bau.all) if (o.m === 'steg' && o.z < 5 && K[i]) { const [k, sd, col] = K[i++], H = HULLS[k]; if (!H) continue; let p = null; for (let a = 11; a < 19; a += 1.5) { p = bauAus(o, -sd, -a); const f = fwdOf(o.h); if ([-3, 0, 4].every(e => terH(p[0] + f[0] * e, p[1] + f[1] * e) < SEA - (k === 'kutter' ? .7 : .4))) break; } const h = o.h + Math.PI, c = { boat: true, glide: true, hull: k, name: H.name, x: p[0], y: p[1], z: SEA, h, home: [p[0], p[1], h], col, fly: 0, v: 0, vl: 0, yr: 0, steer: 0, pitch: 0, roll: 0, run: 0, state: 0, spin: 0, id: 880 + i, free: true, dorf: true }; c.rot = carRot(h, 0, 0); Sea.boats.push(c); }
}
const dorfName = (x, y) => { const D = Insel.dorf && Insel.dorf.dorf; if (D) for (const k in D) if (Math.hypot(D[k][1] - x, D[k][2] - y) < D[k][3] * .92) return D[k][0]; return ''; };
// houses on the plan
function bauPlan(x, s) {
  if (!BG.c || s < .16) return; if (!Bau.weg) { Bau.weg = new Path2D(); const seen = new Set(); for (const L of BG.c.values()) for (const e of L) { if (seen.has(e) || e.k || e.a < 1.4) continue; seen.add(e); if (e.b < 0) { Bau.weg.moveTo(e.x + e.a, e.y); Bau.weg.arc(e.x, e.y, e.a, 0, 6.29); continue; } if (e.b < .4) continue; const p = (a, b) => [e.x + a * e.c - b * e.s, e.y + a * e.s + b * e.c]; Bau.weg.moveTo(...p(-e.a, -e.b)); Bau.weg.lineTo(...p(e.a, -e.b)); Bau.weg.lineTo(...p(e.a, e.b)); Bau.weg.lineTo(...p(-e.a, e.b)); Bau.weg.closePath(); } }
  x.fillStyle = '#c8603c'; x.fill(Bau.weg); if (s > .5) { x.strokeStyle = 'rgba(90,30,16,.55)'; x.lineWidth = .6; x.stroke(Bau.weg); }
}

// ---------------------------------------------------------------- people of the villages: some walk along the lane, some stand on the square, some sit in front of their houses
const SITZ = { hausa: [[1.55, -4.55, 3.14], [2.25, -4.55, 3.14]], hausb: [[2.7, -5.95, 3.14]], hof: [[2.3, -5.9, 3.14], [-2.8, -5.9, 3.14]], kirche: [[-3.75, -6.55, 3.14], [3.4, -6.55, 3.14], [4.1, -6.55, 3.14]], seehaus: [[2.5, -4.55, 3.14], [3.2, -4.55, 3.14]], gasthof: [-5.4, -2.9, 2.9, 5.4].flatMap(x => [[x - .4, -8.26, 0], [x + .35, -6.94, 3.14], [x + .4, -8.26, 0]]), huette: [-6.6, -3.2, 3.2, 6.6].flatMap(x => [-11.6, -8.4].flatMap(y => [[x - .66, y + .3, -1.57], [x + .66, y - .25, 1.57], [x - .66, y - .4, -1.57]])) };
const Leute = { L: null, sitz: null, n: 0 };
function leuteInit() {
  const r = rng(41), kind = () => Math.floor(r() * 3), L = Leute.L = [], D = Insel.dorf.dorf, k0 = R.q.small ? .5 : 1; Leute.sitz = new Map();
  for (const k in D) {
    const [, x, y, rad] = D[k], V = { x, y, r: rad, geh: [], steh: [] }; L.push(V);
    for (const q of Insel.roads) { if (!['Ufer', 'Hafen', 'Strand', 'Bucht', 'Linden', 'Acker'].includes(q.n)) continue; const m = q.p[q.p.length >> 1]; if (Math.hypot(m[0] - x, m[1] - y) > rad * 1.3) continue; const n = Math.round(clamp(q.len / 62, 3, 9) * k0); for (let i = 0; i < n; i++) { const a = 14 + r() * (q.len - 130), b = Math.min(q.len - 14, a + 60 + r() * 150); V.geh.push({ q, a, b, d: (r() < .5 ? 1 : -1) * (q.hw + .75 + r() * .5), v: .95 + r() * .5, f: r() * 400, kind: kind(), seed: r(), hs: .94 + r() * .1 }); } }
    for (const o of Bau.all) if (o.m === 'brunnen' && Math.hypot(o.x - x, o.y - y) < rad) for (let i = 0; i < Math.round(5 * k0); i++) { const a = r() * 6.28, d = 2.9 + r() * 2.4, w = r() < .5; V.steh.push({ x: o.x + Math.cos(a) * d, y: o.y + Math.sin(a) * d, z: o.z + .04, h: Math.atan2(Math.cos(a), -Math.sin(a)) + (r() - .5) * .9, kind: kind(), seed: r(), f: r() }); if (w) { const e = V.steh[V.steh.length - 1], h = e.h + .9; V.steh.push({ x: e.x - Math.sin(h) * .85, y: e.y + Math.cos(h) * .85, z: e.z, h: h + Math.PI + .2, kind: kind(), seed: r(), f: r() }); } }
  }
  for (const o of Bau.all) { const Z = SITZ[o.m]; if (!Z) continue; const p = o.m === 'huette' || o.m === 'gasthof' ? .55 : .30, A = []; for (const q of Z) if (r() < p * (R.q.small ? .7 : 1)) A.push([q[0], q[1], q[2], kind(), r()]); if (A.length) Leute.sitz.set(o, A); }
}
const LQ = {};
function wegPunkt(q, s, d, o) { const P = RG.P, S0 = k => P[(q.o + k) * 8 + 7]; let lo = 0, hi = q.p.length - 2; while (lo < hi) { const m = lo + hi + 1 >> 1; if (S0(m) <= s) lo = m; else hi = m - 1; } const i = (q.o + lo) * 8, l = Math.max(.01, P[i + 15] - P[i + 7]), t = clamp((s - P[i + 7]) / l, 0, 1), dx = P[i + 8] - P[i], dy = P[i + 9] - P[i + 1], n = Math.hypot(dx, dy) || 1; o.x = P[i] + dx * t - dy / n * d; o.y = P[i + 1] + dy * t + dx / n * d; o.h = Math.atan2(-dx, dy); return o; }
function bauMen(cam) {
  if (Bau.state !== 2 || !Insel.on || !Insel.dorf || R.space || !Men.info || cam[2] > 900) return; if (!Leute.L) leuteInit(); const t = R.time, c = S.car && !(S.car.fly > 3) && Math.abs(S.car.v || 0) > 2 ? S.car : null, add = m => { Men.drivers.push(m); };
  for (const V of Leute.L) {
    if (Math.hypot(V.x - cam[0], V.y - cam[1]) > V.r + 130) continue;
    for (const m of V.geh) {
      const L = m.b - m.a, w = m.v * t + m.f, u = w % (2 * L), s = u < L ? m.a + u : m.b - (u - L); wegPunkt(m.q, s, m.d, LQ); let x = LQ.x, y = LQ.y, h = LQ.h + (u < L ? 0 : Math.PI); if (Math.abs(x - cam[0]) > 120 || Math.abs(y - cam[1]) > 120) continue;
      const near = c ? Math.hypot(c.x - x, c.y - y) : 99, e = m.e = lerp(m.e || 0, near < 11 ? 1.3 : 0, .08); if (e > .01) { const k = Math.sign(m.d) * e; x += -Math.cos(LQ.h) * k; y += -Math.sin(LQ.h) * k; } const inf = Men.info[Men.kinds[m.kind]], z = landZ(x, y); add({ x, y, z, zz: z, h, rot: null, kind: m.kind, seed: m.seed, hs: m.hs, clip: 0, ph: w / (inf.walk * m.hs) % 1 });
    }
    for (const m of V.steh) if (Math.abs(m.x - cam[0]) < 110 && Math.abs(m.y - cam[1]) < 110) add({ x: m.x, y: m.y, z: m.z, h: m.h + .12 * Math.sin(t * .3 + m.f * 9), rot: null, kind: m.kind, seed: m.seed, hs: 1, clip: 1, ph: (t * .15 + m.f) % 1 });
  }
  bauNah(cam[0], cam[1], 75, o => { const A = Leute.sitz.get(o); if (!A || Math.hypot(o.x - cam[0], o.y - cam[1]) > 80) return; for (const q of A) { const p = at3(o.R, [q[0], q[1], .05], [o.x, o.y, o.z]); add({ x: p[0], y: p[1], z: p[2], h: o.h + q[2], rot: carRot(o.h + q[2], 0, 0), kind: q[3], seed: q[4], hs: 1, clip: 4, ph: (t * .12 + q[4]) % 1 }); } });
}
