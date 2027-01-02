// Nowe światło: odbite od ścian (promienie przez woksele budynku i sondy w pokojach), miękkie cienie wszystkich lamp, zaokrąglone krawędzie
// i zużyte powierzchnie. uOpt.x = 0 (słabsza karta) wraca do prostego światła pokoju ze swiatlo.js.
import { THREE } from './rdzen.js';
import { ROOMS, NL, H } from './plan.js';

/* ---------- siatka wokseli budynku ---------- */
export const WN = { bok: .125, od: [-.5, -.25, -.5], ile: [392, 105, 140] }, ZW = { bok: .375, od: [-36, -.375, -13.5], ile: [262, 44, 158] }; // wnętrze i cały dziedziniec
/* ---------- sondy: siatka w każdym pokoju ---------- */
export const SW = 64, sondy = []; export let sondN = 0;
export const siatki = ROOMS.map((r) => { if (r.out || r.roof || r.x1 <= 0) return null; const w = r.x1 - r.x0 - .5, d = r.z1 - r.z0 - .5, nx = Math.max(2, Math.round(w / 1.5) + 1), nz = Math.max(2, Math.round(d / 1.5) + 1), ny = 3, s = sondN; sondN += nx * ny * nz; const q = { s, nx, ny, nz, x0: r.x0 + .25, z0: r.z0 + .25, dx: w / (nx - 1), dz: d / (nz - 1), y0: r.y + .35, dy: (r.h - .7) / 2 }; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) sondy.push([q.x0 + i * q.dx, q.y0 + j * q.dy, q.z0 + k * q.dz]); return q; });
export const SH_H = Math.ceil(sondN / SW);

/* ---------- wspólne wejścia ---------- */
const Z4 = () => new THREE.Vector4();
export const U2 = { uOpt: { value: new THREE.Vector4(1, 1, 1, 1) }, uGI: { value: null }, uGG: { value: null }, uGIr: { value: Z4() }, uSo: { value: null }, uLS: { value: null }, uLM: { value: Array.from({ length: 16 }, () => new THREE.Matrix4()) }, uKT: { value: new THREE.Vector2(0, 1) }, uMip: { value: 0 } };
export const TANH = Math.tan(1.32);

/** funkcje wspólne dla materiałów i przebiegów światła; wymaga rd, roomOf, skyAt ze swiatlo.js */
export const GLSL_N = /* glsl */`
uniform vec4 uOpt; uniform highp sampler2D uSo,uLS; uniform mat4 uLM[16];
float igN(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float lin(float z){ return .25*12./(12.-11.75*z); }
/* sonda wybrana losowo wokół punktu (wygładza ją czas): trzy współczynniki harmonik na barwę */
bool sonda(vec3 p,int r,vec3 u,out mat3x4 C){ vec4 a=rd(r,7); if(a.x<1.) return false; vec4 b=rd(r,8),c=rd(r,9); vec3 q=clamp(vec3((p.x-b.x)/b.z,(p.y-c.x)/c.y,(p.z-b.y)/b.w),vec3(0.),vec3(a.x-1.,a.z-1.,a.y-1.)); for(int k=0;k<3;k++){ vec3 h=fract(u+float(k)*vec3(.618,.755,.57)); vec3 i=min(floor(q+h),vec3(a.x-1.,a.z-1.,a.y-1.)); int n=int(a.w+i.x+a.x*(i.y+a.z*i.z)+.5); ivec2 t=ivec2((n%${SW})*3,n/${SW}); vec4 w=texelFetch(uSo,t,0); if(w.x<0.) continue; C=mat3x4(w,texelFetch(uSo,t+ivec2(1,0),0),texelFetch(uSo,t+ivec2(2,0),0)); return true; } return false; }
vec3 shE(mat3x4 C,vec3 n){ vec4 k=vec4(.886227,1.023327*n.yzx); return max(vec3(dot(C[0],k),dot(C[1],k),dot(C[2],k)),0.); }
/* cień lampy z atlasu, jedna próbka */
float lampS1(int k,vec3 p,vec2 o){ vec4 c=uLM[k]*vec4(p,1.); if(c.w<.3) return 1.; vec2 q=c.xy/c.w+o; if(q.x<.004||q.x>.996||q.y<.004||q.y>.996) return 1.; return step(c.w*.985-.02,lin(textureLod(uLS,(q+vec2(float(k%4),float(k/4)))*.25,0.).r)); }
/* cień lampy jako kuli o promieniu 16 cm: im dalej od przeszkody, tym szerszy półcień */
float lampSh(int k,vec3 p,vec3 n,float j){ vec4 c=uLM[k]*vec4(p+n*.03,1.); if(c.w<.3) return 1.; vec2 q=c.xy/c.w; if(q.x<.004||q.x>.996||q.y<.004||q.y>.996) return 1.; vec2 t=vec2(float(k%4),float(k/4)); float zr=c.w*.988-.02, a=j*6.2832, sb=0., nb=0., R=.16*(1./(zr*.45)-1./zr)*${(.5 / TANH).toFixed(5)}; for(int i=0;i<4;i++){ float g=a+float(i)*2.39996; vec2 o=q+vec2(cos(g),sin(g))*sqrt((float(i)+j)/4.)*R; float z=lin(textureLod(uLS,(clamp(o,.003,.997)+t)*.25,0.).r); if(z<zr){ sb+=z; nb+=1.; } } if(nb<.5) return 1.; float zb=sb/nb; R=max(.16*(1./zb-1./zr)*${(.5 / TANH).toFixed(5)},.0011); float s=0.; for(int i=0;i<4;i++){ float g=a+2.+float(i)*2.39996; vec2 o=q+vec2(cos(g),sin(g))*sqrt((float(i)+j)/4.)*R; s+=step(zr,lin(textureLod(uLS,(clamp(o,.003,.997)+t)*.25,0.).r)); } return s*.25; }
/* numer cienia dla lampy o podanym miejscu w siatce pokoju; -1, gdy go nie ma */
int lampNr(int r,vec2 id){ int i=int(id.x)+8, k=int(id.y)+1; if(i<0||i>19||k<0||k>2) return -1; return int(rd(r,16+k*20+i).x+.5)-1; }
/* pomieszczenie → siatka lamp; taka sama jak w modelu budynku */
void siatkaLamp(vec4 b,float kor,out vec2 g,out vec2 c0,out vec2 lim){ g=kor>.5?vec2(4.,99.):vec2(3.,2.6); c0=kor>.5?vec2(b.x+2.,8.25):.5*vec2(b.x+b.y,b.z+b.w); lim=.5*vec2(b.y-b.x,b.w-b.z)-.45; }
const vec3 LAMPA=vec3(1.,.80,.56);
`;

/** tylko w materiałach */
export const GLSL_M = /* glsl */`
uniform sampler2D uGI; uniform highp sampler2D uGG; uniform vec4 uGIr; uniform float uMip; in vec4 vKr;
float gBrud=0.,gPrz=0.;
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n31(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
/* światło odbite z poprzedniej klatki, przeniesione na ten punkt; w = czy jest */
vec4 giAt(vec3 p,vec3 n){ vec4 c=uPV*vec4(p,1.); if(c.w<.05||uGIr.z<.5) return vec4(0.); vec2 u=c.xy/c.w*.5+.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return vec4(0.); vec2 s=u*uGIr.xy-.5, f=fract(s); ivec2 b=ivec2(floor(s)), m=ivec2(uGIr.xy)-1; vec3 E=vec3(0.); float W=0.; for(int k=0;k<4;k++){ ivec2 o=ivec2(k&1,k>>1), t=clamp(b+o,ivec2(0),m); vec4 g=texelFetch(uGG,t,0); float w=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y)+.02; w*=exp(-abs(g.w-c.w)/(c.w*.02+.01))*pow(max(dot(g.xyz,n),0.),3.); vec4 x=texelFetch(uGI,t,0); w*=step(.5,x.a); E+=x.rgb*w; W+=w; } return W>.02?vec4(E/W,1.):vec4(0.); }
/* sondy gładko, bez losowania: dla miejsc, które dopiero weszły w kadr */
vec3 sondyE(vec3 p,int r,vec3 n,vec3 zap){ vec4 a=rd(r,7),b=rd(r,8),c=rd(r,9); vec3 m=vec3(a.x-1.,a.z-1.,a.y-1.),q=clamp(vec3((p.x-b.x)/b.z,(p.y-c.x)/c.y,(p.z-b.y)/b.w),vec3(0.),m),i=min(floor(q),max(m-1.,0.)),f=q-i; vec3 E=vec3(0.); float W=0.; for(int k=0;k<8;k++){ vec3 o=vec3(float(k&1),float((k>>1)&1),float(k>>2)),j=min(i+o,m); vec3 w3=mix(1.-f,f,o); float w=w3.x*w3.y*w3.z+.0001; int nn=int(a.w+j.x+a.x*(j.y+a.z*j.z)+.5); ivec2 t=ivec2((nn%${SW})*3,nn/${SW}); vec4 x=texelFetch(uSo,t,0); if(x.x<0.) continue; E+=shE(mat3x4(x,texelFetch(uSo,t+ivec2(1,0),0),texelFetch(uSo,t+ivec2(2,0),0)),n)*w; W+=w; } return W>.001?E/W:zap; }
/* zużycie: plamy, ciemniejsze kąty i przetarcia; gBrud i gPrz zmieniają potem szorstkość */
vec3 zuzycie(vec3 c,vec3 p,vec3 n){ int r=roomOf(p+n*.2); if(r==0){ float a=n31(p*.35)*.55+n31(p*1.7+9.)*.3+n31(p*6.)*.15; c*=1.+(a-.5)*(n.y>.7?.42:.26); if(n.y<.5) c*=1.-.22*exp(-max(p.y,0.)*1.6)*(.5+a); return c; } float a=n31(p*.9)*.6+n31(p*2.7+7.)*.4, b2=n31(p*11.+3.), d=n31(p*43.); vec4 b=rd(r,0),h=rd(r,1); float sc=min(min(p.x-b.x,b.y-p.x),min(p.z-b.z,b.w-p.z))-.1, y=p.y-h.x; c*=1.+(a-.5)*.20+(b2-.5)*.05+(d-.5)*.03;
 if(n.y>.8&&y<.05){ float k=exp(-max(sc,0.)*7.)*(.35+.75*a); c*=1.-.38*k*(.7+.6*b2); gBrud=k; float tor=rd(r,6).w>.5?smoothstep(1.25,.3,abs(p.z-8.25)):smoothstep(.5,1.6,sc)*.7; gPrz=tor*(.35+.9*smoothstep(.35,.7,a)); }
 else if(abs(n.y)<.3){ float k=exp(-y*3.2)*(.25+.9*smoothstep(.3,.75,n31(vec3(p.x*2.,p.y*6.,p.z*2.))))+exp(-max(h.y-p.y,0.)*3.)*.10; c*=1.-.24*k; gBrud=k*.6; float ot=smoothstep(.74,.80,n31(vec3(p.x*9.,p.y*60.,p.z*9.)))*smoothstep(1.1,.6,y)*smoothstep(.02,.2,y); c*=1.-.10*ot; }
 return c; }
/* krawędź pudełka: 3,5 mm zaokrąglenia, z daleka co najmniej ułamek piksela, żeby łapała światło jak prawdziwa */
vec3 krawedz(vec3 N,out float k){ k=0.; if(vKr.z<=0.||uOpt.w<.5) return N; vec2 e=vKr.xy,S=vKr.zw,dx=dFdx(e),dy=dFdy(e); vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition); float D=dx.x*dy.y-dx.y*dy.x; if(abs(D)<1e-12) return N; vec3 T=normalize((px*dy.y-py*dx.y)/D),B=normalize((py*dx.x-px*dy.x)/D); float fw=max(length(dx),length(dy)); vec2 R=min(vec2(max(.0035,min(fw*.9,.010))),S*.3), lo=e,hi=S-e; vec2 a=max(1.-lo/R,0.),z=max(1.-hi/R,0.); a*=a; z*=z; vec2 s=z-a; k=max(max(a.x,a.y),max(z.x,z.y))*clamp(.006/max(fw,.0015),.25,1.); return normalize(N+(T*s.x+B*s.y)*.9*clamp(.008/max(fw,.001),.35,1.)); }
/* lampy pokoju: światło i połysk, cienie jak od świecących kul */
void lampyN(vec3 p,vec3 n,vec3 ng,vec3 v,float rough,int r,vec4 b,vec4 h,float kor,inout vec3 E,out vec3 P){ P=vec3(0.); vec2 g,c0,lim; siatkaLamp(b,kor,g,c0,lim); vec2 q=(p.xz-c0)/g,f=floor(q); float y=h.y-.9, r2=max(rough*rough,.006); r2*=r2; vec3 C=LAMPA*h.z*6.2; int nz=kor>.5?1:2; float j=igN(gl_FragCoord.xy+uRes.z*5.588);
 for(int i=-1;i<=2;i++) for(int k=0;k<nz;k++){ vec2 id=f+vec2(float(i),float(k)); if(kor>.5) id.y=0.; vec2 o=id*g; if(kor<.5&&(abs(o.x)>=lim.x-.02||abs(o.y)>2.84)) continue; vec3 L=vec3(c0.x+o.x,y,c0.y+o.y); if(L.x<b.x||L.x>b.y||odcinek(r,L.x)<.5) continue; vec3 w=L-p; float d2=dot(w,w),d=sqrt(d2); w/=d; float nl=dot(n,w); if(nl<=0.||dot(ng,w)<=-.02) continue; float vis=1.; int nr=uOpt.y>.5?lampNr(r,id):-1; if(nr>=0) vis=d>5.5?lampS1(nr,p+ng*.03,vec2(0.)):lampSh(nr,p,ng,fract(j+float(i)*.37+float(k)*.61)); vec3 K=C/(d2+.05)*vis; E+=K*nl; vec3 R=reflect(-v,n), lc=w*d, cr=dot(lc,R)*R-lc; vec3 l2=normalize(lc+cr*clamp(.16/max(length(cr),1e-3),0.,1.)); vec3 H=normalize(l2+v); float nh=max(dot(n,H),0.),kk=nh*nh*(r2-1.)+1., aa=rough*rough, nrm=aa/min(1.,aa+.16/(2.*d)); nrm*=nrm; float D=r2/(3.14159*kk*kk)*nrm, nv=max(dot(n,v),.05), vh=.25/mix(nl*nv+.02,1.,aa*.5+.25); P+=K*nl*min(D,400.)*vh*.9; } }
/* na dworze: niebo zasłonięte przez budynek i drzewa, światło odbite od ziemi i murów */
void dwor(vec3 p,vec3 n,vec3 ng,vec3 v,float rough,out vec3 E,out vec3 S){ vec3 rf=reflect(-v,n), H=mix(uGnd*1.3+uSunC*uSunD.y*.055,uSky*3.,n.y*.5+.5); vec4 G=giAt(p,ng); E=G.w>.5?G.rgb:H*.8; if(G.w>.5) E*=clamp(1.+(n.y-ng.y)*.35,.6,1.4); float z=clamp(dot(E,vec3(.33))/max(dot(H,vec3(.33)),.01),.1,1.); S=mix(skyAt(rf),mix(uGnd,uSky,smoothstep(-.4,.5,rf.y)),smoothstep(.1,.7,rough))*mix(1.,z,.85); if(uSSR>.5&&rough<.45){ vec4 w=ssr(p+n*.01,rf,rough); S=mix(S,w.rgb,w.a*smoothstep(.45,.3,rough)); } }
/* całe światło pośrednie w nowym wariancie */
void nowe(vec3 p,vec3 n,vec3 ng,vec3 v,float rough,int r,out vec3 E,out vec3 S,out vec3 P){ vec4 b=rd(r,0),h=rd(r,1),a=rd(r,6); P=vec3(0.); vec3 rf=reflect(-v,n); float j=igN(gl_FragCoord.xy+uRes.z*3.17); mat3x4 C; vec3 rnd=vec3(j,fract(j*7.13+.31),fract(j*13.7+.77)); bool ok=sonda(p+ng*.15,r,rnd,C); vec4 G=giAt(p,ng); vec3 e1=ok?shE(C,ng):a.rgb; if(G.w>.5) E=G.rgb; else E=sondyE(p+ng*.15,r,ng,a.rgb); if(ok) E*=clamp(dot(shE(C,n),vec3(.33))/max(dot(e1,vec3(.33)),.002),.6,1.6);
 float zasl=clamp(dot(E,vec3(.33))/max(dot(e1,vec3(.33)),.003),.12,1.); vec3 srod=ok?shE(C,rf)*.3183:a.rgb*.3183; S=srod*mix(1.,zasl,.8);
 for(int k=0;k<2;k++){ vec4 t=rd(r,2+k*2),s=rd(r,3+k*2); if(s.z<=0.) continue; float den=t.x<.5?rf.z:rf.x,num=t.w-(t.x<.5?p.z:p.x),q=num/den; if(q>0.){ vec3 h3=p+rf*q; float u=t.x<.5?h3.x:h3.z,e=.03+rough*rough*q*1.1; float m=smoothstep(-e,e,u-t.y)*smoothstep(-e,e,t.z-u)*smoothstep(-e,e,h3.y-s.x)*smoothstep(-e,e,s.y-h3.y); S=mix(S,uSky*mix(1.25,.6,smoothstep(0.,1.4,q*.05)),m*s.z*(1.-.45*rough)); } }
 if(uSSR>.5&&rough<.55){ vec4 w=ssr(p+n*.01,rf,rough); S=mix(S,w.rgb,w.a*smoothstep(.55,.36,rough)); } if(h.z>0.) lampyN(p,n,ng,v,rough,r,b,h,a.w,E,P); }
`;
