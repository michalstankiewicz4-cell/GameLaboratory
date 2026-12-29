/* SCP-953: obraz lisicy. Futro to warstwy (powłoki) nad skórą; włosy wycina z nich trójwymiarowy wzór komórek przyczepiony do skóry. */
import { WSP, SWI, SWV, CIEN, WYJ } from './silnik.js';
import { cialo, UKL, ST, OKO, KOSCI } from './lis-cialo.js';
import { ruch, LO, WE, pkt } from './lis-ruch.js';
import { mebleLis } from './meble.js';
const G0 = ST.glo, NK = KOSCI.length, v3 = (a) => `vec3(${a.map((x) => x.toFixed(5)).join(',')})`;
/* barwy futra w zależności od miejsca na ciele */
const BAR = `
const vec3 GLO=${v3(G0)}, OKC=${v3(OKO.c)}, OKA=${v3(OKO.os)};
vec3 bGlowa(vec3 h,float kl){ float az=abs(h.z); vec3 rud=mix(vec3(.50,.155,.032),vec3(.40,.115,.026),smoothstep(.02,.045,h.y)); vec3 c=rud; float pol=smoothstep(.010,.032,az)*smoothstep(.02,-.018,h.y+.10*(h.x-.03));
  float bi=smoothstep(.000,-.011,h.y+.030*smoothstep(.10,.02,h.x)-.30*max(az-.018,0.)-.006*(kl-.5)); bi=max(bi,smoothstep(-.012,-.019,h.y)); bi=max(bi,pol*.9); c=mix(c,vec3(.74,.70,.63),bi*smoothstep(-.03,.0,h.x+.03*bi));
  float pas=smoothstep(.0065,.002,abs(h.y-(.0045-.16*(h.x-.075))-.001*kl))*smoothstep(.074,.084,h.x)*smoothstep(.125,.112,h.x)*smoothstep(.004,.010,az); c=mix(c,vec3(.050,.032,.024),pas*.75); c=mix(c,vec3(.36,.13,.05),smoothstep(.10,.13,h.x)*smoothstep(-.012,-.004,h.y)*.5);
  float ust=smoothstep(.0022,.0008,abs(h.y+.0190-.06*(h.x-.10)))*smoothstep(.062,.075,h.x); return mix(c,vec3(.035,.022,.020),ust*.85); }
vec3 barwa(vec3 p,float rod,float kl){ if(rod>1.5) return mix(vec3(.66,.60,.52),vec3(.42,.20,.10),kl*.35); if(rod>.5){ vec3 h=p-GLO; return mix(vec3(.36,.11,.03),vec3(.024,.019,.017),smoothstep(.045,.066,h.y+.006*kl)); }
  vec3 h=p-GLO; if(h.x>-.045&&h.y>-.075) { vec3 g=bGlowa(h,kl); float m=smoothstep(-.045,-.010,h.x+.25*(h.y+.02)); if(m>.99) return g; vec3 s=mix(vec3(.45,.135,.030),vec3(.76,.72,.66),smoothstep(-.020,-.045,h.y+.55*h.x*-1.)); return mix(s,g,m); }
  float gr=smoothstep(.33,.42,p.y); vec3 c=mix(vec3(.54,.185,.048),vec3(.37,.098,.022),gr); c=mix(c,vec3(.62,.27,.10),smoothstep(.34,.29,p.y)*.6); float br=smoothstep(.292,.262,p.y+.012*(kl-.5)+.10*abs(p.z))*smoothstep(-.25,-.20,p.x)*mix(1.,smoothstep(.050,.030,abs(p.z)),smoothstep(-.05,-.12,p.x)); br=max(br,smoothstep(.115,.165,p.x+.55*(p.y-.33)*-.35)*smoothstep(.40,.33,p.y-.55*(p.x-.14))*smoothstep(.052,.034,abs(p.z))); c=mix(c,vec3(1.,.96,.89),br);
  if(p.y<.275){ bool przod=p.x>0.; float n=przod?smoothstep(.235,.150,p.y+.02*(kl-.5)):smoothstep(.175,.115,p.y-.25*max(p.x+.19,0.)+.02*(kl-.5)); vec3 r=mix(vec3(.46,.145,.034),vec3(.62,.32,.14),smoothstep(.035,.022,abs(p.z))*.6); float no=przod?smoothstep(.268,.245,p.y):smoothstep(.262,.235,p.y)*smoothstep(.2,.5,1.); c=mix(c,r,no); c=mix(c,vec3(.026,.020,.018),n*(przod?1.:.92)); } return c; }
vec3 bOgon(float u,float kl,float w){ vec3 c=mix(vec3(.47,.150,.034),vec3(.56,.22,.065),w); c=mix(c,vec3(.10,.055,.032),smoothstep(.35,.75,kl)*.45*smoothstep(.08,.3,u)*smoothstep(.86,.6,u)); return mix(c,vec3(.80,.77,.71),smoothstep(.80,.86,u+.05*(kl-.5))); }
`;
/* wspólne światło i wycinanie włosów */
const F_FUT = `
in vec3 vP,vN,vS,vR,vF,vA; in vec4 vI; uniform sampler3D uWl; uniform float uPx;
/* vI: t warstwy, długość włosa, rodzaj, cień */
vec3 swfut(vec3 alb,float t,float kl){ vec3 V=normalize(uC-vP),N=normalize(vN),T=normalize(vS+N*.02); float f=length(vF); vec3 L=vF/max(f,1e-4); float nl=dot(N,L),tl=dot(T,L),tv=dot(T,V),st=sqrt(max(1.-tl*tl,0.)),nv=dot(N,V); float ow=clamp(nl*.64+.36,0.,1.); float ao=mix(.16,1.,pow(clamp(t*.92+.08,0.,1.),.85)); alb*=mix(.70,1.14,t);
  vec3 c=alb*uLk*f*ow*mix(1.,st,.45)*ao*mix(vI.w,1.,.0)*1.12; c+=alb*vA*ao*1.75; float dk=max(dot(L,V)*-1.,0.); 
  float kp=max(st*sqrt(max(1.-tv*tv,0.))-tl*tv,0.); c+=uLk*f*vI.w*ow*ao*(vec3(.055)*pow(kp,60.)*(.4+kl)+(alb*.55+.015)*pow(max(kp-.02,0.),14.)*.35); c+=(uLk*f*vI.w*.50+vA*.55)*alb*pow(1.-max(nv,0.),2.5)*t*(.35+.9*dk); return c; }
float wlosy(vec3 r,float t,float dl,out float kl,out float kep){ vec2 a=texture(uWl,r/.0260).rg,b=texture(uWl,r/.1130+.37).rg; kl=a.g; kep=b.r; float L=(.58+.42*a.g)*(1.-.34*smoothstep(.25,.9,b.r)*smoothstep(.006,.02,dl)); float q=t/L; float px=length(fwidth(r))/.00165,ro=mix(.66,.16,q); float m=smoothstep(ro+.16+px*.12,ro-.16-px*.12,a.r)*step(q,1.); return mix(m,clamp((1.-q)*1.35,0.,1.),smoothstep(.7,2.4,px)); }
`;
const V_C = WSP + SWV + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 aK; layout(location=4) in vec4 aW; layout(location=5) in float aR; uniform vec4 uB[${NK * 3}]; uniform float uWa,uOd; out vec3 vP,vN,vS,vR,vF,vA; out vec4 vI;
void main(){ float t=float(gl_InstanceID)/(uWa-1.); vec4 A=vec4(0),B=vec4(0),C=vec4(0); for(int i=0;i<4;i++){ int k=int(aK[i]+.5)*3; A+=uB[k]*aW[i]; B+=uB[k+1]*aW[i]; C+=uB[k+2]*aW[i]; }
  float od=smoothstep(.10,.0,abs(aP.x-.03))*smoothstep(.40,.30,aP.y)*step(.2,aP.y)*uOd*.004; vec3 q=aP+aN*od,g=vec3(0.,-.18,0.); vec4 p=vec4(q,1.); vec3 P=vec3(dot(A,p),dot(B,p),dot(C,p)); mat3 M=transpose(mat3(A.xyz,B.xyz,C.xyz)); vec3 N=normalize(M*aN),S=M*aC.xyz; float l=aC.w; 
  float le=aR>.5?.55:.92; vec3 kr=S*le+g; vec3 X=P+N*l*t*(1.-.35*le*t)+kr*l*t*t*.85; vS=N*(1.-.7*le*t)+kr*1.7*t+S*.25; vP=X; vN=normalize(N+.25*S*t); vR=aP; vec3 Q=P+N*(l*.75+.006); vF=panel(Q)*1.; float c=cienW(Q); vF*=mix(.0,1.,c); vA=odbite(Q,N)*mix(.55,1.,smoothstep(.0,.16,Q.y)); vI=vec4(t,l,aR,c); gl_Position=uVP*vec4(X-uC,1.); }`;
const F_C = WSP + WYJ + `precision highp int;
` + F_FUT + BAR + `
void main(){ float t=vI.x,kl,kep; vec3 h=vR-GLO; float al=1.; bool prz=vI.z<.5&&h.x>.05&&h.y>-.012; float rim=0.; 
  if(prz){ vec3 q=h-vec3(OKC.xy,OKC.z*sign(h.z)); if(dot(q,q)<.0009){ vec3 a=vec3(OKA.xy,OKA.z*sign(h.z)),u=normalize(vec3(-.52,.62,.50*sign(h.z))); u=normalize(u-a*dot(u,a)); vec3 w=cross(a,u)*sign(h.z)*-1.; vec2 e=vec2(dot(q,u),dot(q,w)); float x=e.x/.0132,g=1.-x*x; float hg=.0062*uOt*g,hd=-.0050*g*(1.+.35*x); float d=max(e.y-hg,hd-e.y)*step(abs(x),1.)+step(1.,abs(x))*.004; if(dot(q,a)>-.004){ if(d<0.&&abs(x)<1.) discard; rim=smoothstep(.0030,.0012,d)*step(abs(x),1.35); if(rim>.4&&t>.001) discard; } } }
  float m=wlosy(vR,t,vI.y,kl,kep); if(gl_InstanceT<.5) m=1.; if(m<.03) discard; vec3 a=barwa(vR,vI.z,kl); a*=.80+.40*kl; a=mix(a,a*vec3(.80,.72,.66),kep*.35); if(gl_InstanceT<.5) a*=vec3(.62,.55,.50);
  if(rim>.0) a=mix(a,vec3(.012,.010,.010),rim); float nos=smoothstep(.1335,.1375,h.x)*step(.5,1.-vI.z); a=mix(a,vec3(.014,.012,.012),nos); vec3 c=swfut(a,max(t,.05),kl); float d=length(uC-vP); o=vec4(c,m); oD=vec4(d); }`.replace(/gl_InstanceT/g, '(vI.x*100.)');
/* ogon: rura na krzywej z węzłów */
const KRZ = `uniform highp sampler2D uOg; vec3 wz(int i,int j){ return texelFetch(uOg,ivec2(clamp(j,0,${WE - 1}),i*2),0).xyz; } vec3 wb(int i,int j){ return texelFetch(uOg,ivec2(clamp(j,0,${WE - 1}),i*2+1),0).xyz; }
void krzywa(int i,float u,out vec3 p,out vec3 t,out vec3 b){ float x=u*${(WE - 1).toFixed(1)}; int j=int(min(floor(x),${(WE - 2).toFixed(1)})); float f=x-float(j); vec3 a=wz(i,j-1),c=wz(i,j),d=wz(i,j+1),e=wz(i,j+2); if(j==0) a=2.*c-d; if(j==${WE - 2}) e=2.*d-c; p=.5*(2.*c+(d-a)*f+(2.*a-5.*c+4.*d-e)*f*f+(3.*c-a-3.*d+e)*f*f*f); t=normalize(.5*((d-a)+2.*(2.*a-5.*c+4.*d-e)*f+3.*(3.*c-a-3.*d+e)*f*f)); b=mix(wb(i,j),wb(i,j+1),f); b=normalize(b-t*dot(b,t)); }
float grub(float u){ return mix(.021,.057,smoothstep(.0,.40,u))*(1.-.16*smoothstep(.62,.88,u))*sqrt(max(1.-pow(max(u-.62,0.)/.38,2.0),0.)); }
`;
const V_O = WSP + SWV + KRZ + `
layout(location=0) in vec2 aU; uniform float uWa; out vec3 vP,vN,vS,vR,vF,vA; out vec4 vI; out vec2 vU;
void main(){ int w=int(uWa+.5),i=gl_InstanceID/w; float t=float(gl_InstanceID-i*w)/(uWa-1.),u=aU.x,a=aU.y*6.2831853; vec3 p,T,b; krzywa(i,u*.93,p,T,b); vec3 n=cross(T,b),N=b*cos(a)+n*sin(a); float R=grub(u),r=R*.36+.0015,l=(R*.64+.004); vec3 X=p+N*(r+l*t*(1.-.18*t))+T*l*t*t*.95+vec3(0.,-.10,0.)*l*t*t; float e=.02,dr=(grub(min(u+e,1.))-grub(max(u-e,0.)))/(2.*e*.42);
  vP=X; vN=normalize(N-T*dr*.8+T*.25*t); vS=N*(1.-.36*t)+T*1.9*t+T*.3; float g=.024; vR=vec3(cos(a)*g,u*.42,sin(a)*g)+float(i)*vec3(.31,.17,.07); vec3 Q=p+N*(R+.006); vF=panel(Q); float c=cienW(Q+vec3(0.,.012,0.)); vF*=c; vA=odbite(Q,N)*mix(.50,1.,smoothstep(.02,.16,Q.y)); vI=vec4(t,l,0.,c); vU=vec2(u,n.y*sin(a)+b.y*cos(a)); gl_Position=uVP*vec4(X-uC,1.); }`;
const F_O = WSP + WYJ + F_FUT + BAR + `in vec2 vU;
void main(){ float t=vI.x,kl,kep; float m=wlosy(vR,t,vI.y,kl,kep); if(t<.001) m=1.; if(m<.03) discard; vec3 a=bOgon(vU.x,kl,smoothstep(.2,-.8,vU.y))*(.80+.40*kl); a=mix(a,a*vec3(.82,.74,.68),kep*.35); if(t<.001) a*=.6; o=vec4(swfut(a,max(t,.05),kl),m); oD=vec4(length(uC-vP)); }`;
/* cienie: ciało i ogony jako pełne bryły o grubości futra */
const V_CC = WSP + CIEN + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 aK; layout(location=4) in vec4 aW; uniform vec4 uB[${NK * 3}];
void main(){ vec4 A=vec4(0),B=vec4(0),C=vec4(0); for(int i=0;i<4;i++){ int k=int(aK[i]+.5)*3; A+=uB[k]*aW[i]; B+=uB[k+1]*aW[i]; C+=uB[k+2]*aW[i]; } vec4 p=vec4(aP+aN*aC.w*.62,1.); gl_Position=wCien(vec3(dot(A,p),dot(B,p),dot(C,p))); }`;
const V_CO = WSP + CIEN + KRZ + `layout(location=0) in vec2 aU; void main(){ float a=aU.y*6.2831853; vec3 p,T,b; krzywa(gl_InstanceID,aU.x*.93,p,T,b); vec3 n=cross(T,b); gl_Position=wCien(p+(b*cos(a)+n*sin(a))*grub(aU.x)*.86); }`;
const F_0 = `#version 300 es
precision highp float; void main(){}`;
/* oko, nos i wąsy: sztywno na głowie */
const V_G = WSP + `layout(location=0) in vec3 aP; uniform vec4 uM[3]; uniform vec3 uS,uR; uniform float uZ; out vec3 vP,vN,vL; void main(){ vL=aP; vec3 q=uS+vec3(aP.xy,aP.z)*uR; vec4 p=vec4(q+GLO,1.); vP=vec3(dot(uM[0],p),dot(uM[1],p),dot(uM[2],p)); vec3 n=normalize(aP/uR); vN=vec3(dot(uM[0].xyz,n),dot(uM[1].xyz,n),dot(uM[2].xyz,n)); gl_Position=uVP*vec4(vP-uC,1.); }`.replace('+GLO', `+${v3(G0)}`);
const F_G = WSP + WYJ + SWI + `
in vec3 vP,vN,vL; uniform vec3 uGa,uUp; uniform float uCo; 
void main(){ vec3 V=uC-vP; float d=length(V); V/=d; vec3 N=normalize(vN),c; float ci=mix(.35,1.,cienW(vP+vec3(0.,.02,0.)));
  if(uCo<.5){ vec3 g=normalize(uGa),l=normalize(vL),u=normalize(uUp-g*dot(uUp,g)),w=cross(g,u); vec2 e=vec2(dot(l,w),dot(l,u)); float r=length(e),f=atan(e.y,e.x); /* tęczówka bursztynowa, źrenica w pionową szparkę */
    float zr=length(vec2(e.x/.17,e.y/.54)); float wl=sz(vec3(cos(f)*9.,sin(f)*9.,r*5.))*.6+sz(vec3(cos(f)*24.,sin(f)*24.,r*7.))*.4; vec3 te=mix(vec3(.95,.46,.055),vec3(.46,.145,.012),smoothstep(.30,.80,r))*(.55+.75*wl); te=mix(te,vec3(1.,.62,.13),smoothstep(.45,.25,r)*.5); te*=mix(1.,.10,smoothstep(.70,.84,r)); vec3 a=mix(te,vec3(.045,.028,.022),smoothstep(.82,.90,r)); a=mix(vec3(.004),a,smoothstep(.88,1.08,zr)); if(dot(l,g)<0.) a=vec3(.05,.03,.025); vec3 F=panel(vP);
    c=a*(uLk*(max(dot(F,N),0.)*.8+length(F)*.35)*ci+odbite(vP,N)*1.25); float nv=max(dot(N,V),0.); c+=(.04+.96*pow(1.-nv,5.))*odbicie(vP,reflect(-V,N),.05)*1.3+uLk*blysk(vP,N,V,.10)*.10*ci; }
  else { vec3 q=vL*vec3(1.,1.,1.); float k=sz(q*16.)*.5+sz(q*30.)*.5; N=normalize(N+.35*(vec3(sz(q*22.),sz(q*22.+5.),sz(q*22.+9.))-.5)); float no=smoothstep(.34,.20,length(vec2((abs(q.z)-.46)*1.0,(q.y+.02)*1.25)))*step(.0,q.x); float br=smoothstep(.09,.03,abs(q.z))*smoothstep(.25,-.2,q.y)*step(0.,q.x); vec3 a=vec3(.020,.017,.017)*(.7+.6*k)*(1.-.92*no)*(1.-.6*br); c=material(vP,N,V,a,mix(.34,.9,no),0.,ci,1.-.8*no); }
  o=vec4(c,1.); oD=vec4(d); }`;
const V_W = WSP + SWV + `layout(location=0) in vec4 aP; layout(location=1) in vec4 aD; uniform vec4 uM[3]; uniform float uPx; out float vA2; out vec3 vK; out float vD;
void main(){ vec4 p=vec4(aP.xyz,1.); vec3 P=vec3(dot(uM[0],p),dot(uM[1],p),dot(uM[2],p)),T=vec3(dot(uM[0].xyz,aD.xyz),dot(uM[1].xyz,aD.xyz),dot(uM[2].xyz,aD.xyz)); vec3 V=uC-P; float d=length(V),w=.00034*(1.-.8*abs(aD.w)),q=uPx*d*.75; vec3 s=normalize(cross(T,V)); P+=s*sign(aP.w)*max(w,q); vA2=min(w/q,1.); vec3 F=panel(P); vK=vec3(.05,.045,.04)*(uLk*length(F)*cienW(P)+odbite(P,vec3(0,1,0)))+uLk*length(F)*.03; vD=d; gl_Position=uVP*vec4(P-uC,1.); }`;
const F_W = WSP + WYJ + `in float vA2,vD; in vec3 vK; void main(){ o=vec4(vK,vA2*.8); oD=vec4(vD); }`;

/* wzór włosów: odległość do najbliższego z losowych punktów i jego liczba; powtarza się co 16 komórek */
function wzor(gl) { const N = 64, K = 16, P = new Float32Array(K * K * K * 4); let z = 5; const l = () => { z = (z * 48271) % 2147483647; return z / 2147483647; }; for (let i = 0; i < P.length; i++) P[i] = l(); const d = new Uint8Array(N * N * N * 2); let o = 0; for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) / 4, y = (j + .5) / 4, q = (k + .5) / 4, a = Math.floor(x), b = Math.floor(y), c = Math.floor(q); let m = 9, r = 0; for (let n = 0; n < 27; n++) { const u = a + n % 3 - 1, v = b + ((n / 3) | 0) % 3 - 1, w = c + ((n / 9) | 0) - 1, h = (((u + K) % K) + K * (((v + K) % K) + K * ((w + K) % K))) * 4, e = (u + P[h] - x) ** 2 + (v + P[h + 1] - y) ** 2 + (w + P[h + 2] - q) ** 2; if (e < m) { m = e; r = P[h + 3]; } } d[o++] = Math.min(255, Math.sqrt(m) * 255); d[o++] = r * 255; }
  const t = { t3: 1, tex: gl.createTexture() }; gl.bindTexture(gl.TEXTURE_3D, t.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RG8, N, N, N, 0, gl.RG, gl.UNSIGNED_BYTE, d); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, a, b); return t; }

export function lis(S) {
  const { gl, prog, siatka } = S, bez = (s) => s, PC = prog(V_C, F_C.replace('uniform float uPx;', 'uniform float uPx,uOt;')), PO = prog(V_O, F_O), PCC = prog(V_CC, F_0), PCO = prog(V_CO, F_0), PG = prog(V_G, F_G), PW = prog(V_W, F_W);
  const c = cialo(), MC = siatka(c.v, UKL, c.I), R = ruch(), WZ = wzor(gl); const og = []; const NU = 30, NA = 16, oi = []; for (let i = 0; i <= NU; i++) for (let j = 0; j <= NA; j++) og.push(i / NU, j / NA); for (let i = 0; i < NU; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; oi.push(a, a + 1, b, a + 1, b + 1, b); } const MO = siatka(og, [2], oi);
  const kv = [], ki = []; for (let j = 0; j <= 20; j++) for (let i = 0; i <= 28; i++) { const f = i / 28 * 6.2831853, h = j / 20 * Math.PI; kv.push(Math.cos(h), Math.sin(h) * Math.cos(f), Math.sin(h) * Math.sin(f)); } for (let j = 0; j < 20; j++) for (let i = 0; i < 28; i++) { const a = j * 29 + i, b = a + 29; ki.push(a, b, a + 1, a + 1, b, b + 1); } const MK = siatka(kv, [3], ki);
  /* wąsy: po 11 z każdej strony pyska i po 2 nad oczami */
  const wv = [], wi = []; let zi = 11; const lo = () => { zi = (zi * 16807) % 2147483647; return zi / 2147483647; }; for (const z of [1, -1]) for (let k = 0; k < 13; k++) { const nad = k > 10, p = nad ? [.074, .026, .017 * z] : [.128 - .0065 * (k % 4) - .002 * lo(), -.006 - .0040 * ((k / 4) | 0), (.0112 + .0014 * (k % 4)) * z], l = nad ? .030 : .045 + .030 * lo(), d = nad ? [.1, .9, .5 * z] : [-.35 - .35 * lo(), .22 - .16 * ((k / 4) | 0) + .12 * lo(), 1 * z], n = Math.hypot(...d), b = wv.length / 8, q = 10; for (let j = 0; j <= q; j++) { const t = j / q, P = [0, 1, 2].map((r) => G0[r] + p[r] + d[r] / n * l * t + (r === 1 ? -.012 * t * t : r === 0 ? -.016 * t * t : 0)), T = [d[0] / n - .3 * t, d[1] / n - .25 * t, d[2] / n]; for (const s of [1, -1]) wv.push(...P, s, ...T, t); if (j < q) { const a = b + j * 2; wi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } } const MW = siatka(wv, [4, 4], wi);
  const TO = S.tex(WE, LO * 2, gl.RGBA32F, gl.RGBA, gl.FLOAT, null, { lin: false }), dO = new Float32Array(WE * LO * 2 * 4), uB = new Float32Array(NK * 12); let cel = [0, .3, 0], cz = 0;
  const rys = (m, n) => { gl.bindVertexArray(m.vao); n ? gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, n) : gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); };
  const uv4 = (nazwa, P, d) => { const u = P.u[nazwa]; if (u) gl.uniform4fv(u[0], d); };
  return { nr: 953, id: 'lis', autor: 'DrClef', meble: mebleLis, ruch: R, napis: { nr: 'SCP-953', klasa: 'KETER', wiersze: ['SITE-17', 'HALLWAY 99', 'TYPE 4 CELL'] }, zachowania: ['siedzi', 'chodzi', 'lezy'], dioda: [2.6, .09, .04],
    swiatlo: { pan: [58, 55, 49], odb: [.165, .17, .168], cien: [0, 0, 0], jas: 1.08 }, kamera: () => ({ cel, dl: 1.75, ty: .20, pi: .13, fov: 38, ap: .010, pion: 1.35 }), ostrosc: (e) => { const g = pkt(R.M[4], [G0[0] + .07, G0[1], 0]); return Math.hypot(e[0] - g[0], e[1] - g[1], e[2] - g[2]); },
    krok(dt, t, K, zach) { cz = t; R.krok(dt, t, K.uC, zach); const w = R.w; cel = [R.s.x * .8 + .02, .215 * w.siedzi + .20 * w.stoi + .10 * w.lezy, R.s.z * .8]; R.M.forEach((m, i) => { for (let r = 0; r < 3; r++) { uB[i * 12 + r * 4] = m[r]; uB[i * 12 + r * 4 + 1] = m[3 + r]; uB[i * 12 + r * 4 + 2] = m[6 + r]; uB[i * 12 + r * 4 + 3] = m[9 + r]; } }); for (let i = 0; i < LO; i++) for (let j = 0; j < WE; j++) for (let c = 0; c < 3; c++) { dO[(i * 2 * WE + j) * 4 + c] = R.OG[(i * WE + j) * 3 + c]; dO[((i * 2 + 1) * WE + j) * 4 + c] = R.OB[(i * WE + j) * 3 + c]; } gl.bindTexture(gl.TEXTURE_2D, TO.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, WE, LO * 2, gl.RGBA, gl.FLOAT, dO); },
    cien() { S.uzyj(PCC); uv4('uB', PCC, uB); rys(MC); S.uzyj(PCO); S.ust({ uOg: TO }); rys(MO, LO); },
    rysuj(K) {
      const od = Math.hypot(K.uC[0] - cel[0], K.uC[1] - cel[1], K.uC[2] - cel[2]), wa = Math.round(Math.max(10, Math.min(30, 34 / (.35 + od * .42)) * K.det)), wo = Math.round(Math.max(12, Math.min(34, 40 / (.35 + od * .42)) * K.det)), g = uB.subarray(48, 60); gl.disable(gl.CULL_FACE); 
      S.uzyj(PG); uv4('uM', PG, g); S.ust(K); const [a, b] = R.s.oczy; for (const z of [1, -1]) { const c0 = [OKO.os[0], OKO.os[1], OKO.os[2] * z], ka = Math.atan2(-c0[2], c0[0]) * .55 + a, kb = .10 + b; S.ust({ uCo: 0, uS: [OKO.c[0], OKO.c[1], OKO.c[2] * z], uR: [OKO.r, OKO.r, OKO.r], uGa: [Math.cos(ka) * Math.cos(kb), Math.sin(kb), -Math.sin(ka) * Math.cos(kb)], uUp: [-.1, 1, -.10 * z] }); rys(MK); } S.ust({ uCo: 1, uS: [.1372, -.0042, 0], uR: [.0076, .0060, .0076] }); rys(MK);
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); S.uzyj(PC); uv4('uB', PC, uB); S.ust({ ...K, uWa: wa, uWl: WZ, uPx: K.px, uOd: Math.sin(cz * 1.55), uOt: R.s.ot }); gl.enable(gl.CULL_FACE); gl.disable(gl.CULL_FACE); rys(MC, wa); S.uzyj(PO); S.ust({ ...K, uWa: wo, uWl: WZ, uPx: K.px, uOg: TO }); rys(MO, LO * wo); S.uzyj(PW); uv4('uM', PW, g); S.ust({ ...K, uPx: K.px }); rys(MW); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    } };
}
