/* Cela 4 × 3 × 3 m: beton, żywica na podłodze, zamykane drzwi. Każdy SCP dostaje w niej swoje rzeczy (meble) i napis. */
import { WSP, SWI, CIEN, POK, WYJ } from './silnik.js';
/* wierzchołek: miejsce, normalna, uv, barwa, [chropowatość, metal, wzór, dodatek] */
export const UKL = [3, 3, 2, 3, 4];
export function budowa() {
  const v = [], I = []; const w = (p, n, uv, b, m) => { v.push(...p, ...n, ...uv, ...b, ...m); return v.length / 15 - 1; };
  const siec = (nu, nv, f, b, m) => { const s = v.length / 15; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, q = j / nv, e = 1e-3, p = f(u, q), a = f(Math.min(1, u + e), q), a0 = f(Math.max(0, u - e), q), c = f(u, Math.min(1, q + e)), c0 = f(u, Math.max(0, q - e)); const d1 = [0, 1, 2].map((k) => a[k] - a0[k]), d2 = [0, 1, 2].map((k) => c[k] - c0[k]); let n = [d1[1] * d2[2] - d1[2] * d2[1], d1[2] * d2[0] - d1[0] * d2[2], d1[0] * d2[1] - d1[1] * d2[0]]; const l = Math.hypot(...n); n = l > 1e-14 ? n.map((x) => x / l) : (p[3] || [0, 1, 0]); w(p.slice(0, 3), p[4] || n, [u, q], typeof b === 'function' ? b(u, q) : b, m); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = s + j * (nu + 1) + i, c = a + nu + 1; I.push(a, a + 1, c, a + 1, c + 1, c); } };
  return { v, I, siec,
    /* skrzynka z zaokrąglonymi krawędziami */
    pud(c, h, r, b, m) { const K = [0, .34, .7, 1]; for (let o = 0; o < 3; o++) for (const s of [1, -1]) { const x = (o + 1) % 3, y = (o + 2) % 3, os = (H) => [...K.map((k) => [-H + r - r * Math.cos(k * Math.PI / 4) * 0 - r * Math.sin((1 - k) * Math.PI / 4), -Math.sin((1 - k) * Math.PI / 4)]), ...K.slice().reverse().map((k) => [H - r + r * Math.sin((1 - k) * Math.PI / 4), Math.sin((1 - k) * Math.PI / 4)])], A = os(h[x]), B = os(h[y]), st = v.length / 15, na = A.length; for (const [q, nq] of B) for (const [p, np] of A) { const n = [0, 0, 0]; n[x] = np; n[y] = nq; n[o] = s * Math.sqrt(Math.max(.02, 1 - np * np - nq * nq)); const l = Math.hypot(...n), P = [0, 0, 0]; P[x] = p; P[y] = q; P[o] = s * (h[o] - r + r * n[o] / l); w(P.map((g, k) => g + c[k]), n.map((g) => g / l), [p, q], b, m); } for (let j = 0; j < na - 1; j++) for (let i = 0; i < na - 1; i++) { const a = st + j * na + i, d = a + na; if (s > 0) I.push(a, a + 1, d, a + 1, d + 1, d); else I.push(a, d, a + 1, a + 1, d, d + 1); } } },
    /* bryła obrotowa z profilu [promień, wysokość], od dołu na zewnątrz */
    tocz(c, prof, b, m, n = 40, sx = 1, sz = 1) { const N = prof.length - 1; siec(N * 3, n, (u, q) => { const t = u * N, i = Math.min(N - 1, Math.floor(t)), f = t - i, a = prof[Math.max(0, i - 1)], d = prof[i], e = prof[i + 1], g = prof[Math.min(N, i + 2)], cr = (k) => .5 * (2 * d[k] + (e[k] - a[k]) * f + (2 * a[k] - 5 * d[k] + 4 * e[k] - g[k]) * f * f + (3 * d[k] - a[k] - 3 * e[k] + g[k]) * f * f * f), r = Math.max(0, cr(0)), y = cr(1), h = q * Math.PI * 2; return [c[0] + r * Math.cos(h) * sx, c[1] + y, c[2] + r * Math.sin(h) * sz, r < 1e-4 ? [0, i === 0 ? -1 : 1, 0] : null]; }, b, m); },
    rura(a, z, r, b, m, n = 14) { const d = [0, 1, 2].map((k) => z[k] - a[k]), l = Math.hypot(...d), D = d.map((x) => x / l), q = Math.abs(D[1]) > .9 ? [1, 0, 0] : [0, 1, 0], U0 = [D[1] * q[2] - D[2] * q[1], D[2] * q[0] - D[0] * q[2], D[0] * q[1] - D[1] * q[0]], lu = Math.hypot(...U0), U = U0.map((x) => x / lu), V = [D[1] * U[2] - D[2] * U[1], D[2] * U[0] - D[0] * U[2], D[0] * U[1] - D[1] * U[0]]; siec(n, 1, (u, t) => { const h = u * Math.PI * 2; return [0, 1, 2].map((k) => a[k] + d[k] * t + r * (Math.cos(h) * U[k] + Math.sin(h) * V[k])); }, b, m); },
    plat(a, b1, b2, b, m) { siec(1, 1, (u, q) => [0, 1, 2].map((k) => a[k] + b1[k] * u + b2[k] * q), b, m); } };
}
const V_R = WSP + CIEN + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU; layout(location=3) in vec3 aB; layout(location=4) in vec4 aM; uniform float uCi; out vec3 vP,vN,vB; out vec2 vU; flat out vec4 vM;
void main(){ vP=aP; vN=aN; vB=aB; vU=aU; vM=aM; gl_Position=uCi>.5?wCien(aP):uVP*vec4(aP-uC,1.); }`;
/* wzory: 1 ściana, 2 podłoga, 3 sufit, 4 stal, 5 lakier, 6 tkanina, 7 koc, 8 woda, 9 napis, 10 panel, 11 dioda, 12 pasy, 13 gładkie szkło, 14 wątroba, 15 papier */
const F_R = WSP + WYJ + SWI + `
in vec3 vP,vN,vB; in vec2 vU; flat in vec4 vM; uniform sampler2D uTx; uniform vec3 uDi; uniform float uSt;
void main(){ vec3 V=uC-vP; float d=length(V); V/=d; vec3 N=normalize(vN),P=vP,a=vB; if(dot(N,V)<0.) N=-N; vec3 N0=N; float r=vM.x,m=vM.y,ao=1.,b=.004,al=1.; int w=int(vM.z+.5);
  if(w==10){ float x=abs(fract(P.x*8.)-.5); oD=vec4(d); o=vec4(uLk*mix(.72,1.,smoothstep(.02,.07,x)),1.); return; }
  if(w==11){ o=vec4(uDi*(.5+1.2*pow(max(dot(N,V),0.),2.)),1.); oD=vec4(d); return; }
  /* stalowa cela (096): blachy 1 × 1 m, spawy i ślady po przeglądach zamiast betonu */
  if(uSt>.5&&(w==1||w==3||w==2)){ vec2 q=w!=1?P.xz+vec2(2.,1.5):abs(N.x)>.5?vec2(P.z+1.5,P.y):vec2(P.x+2.,P.y); vec2 g=q,f=abs(fract(g+.5)-.5); float sp=min(f.x,f.y),e=fwidth(q.x)+fwidth(q.y),os=f.x<f.y?q.y:q.x; float h=h31(vec3(floor(g),float(w)+N.x)); float n=fbm(P*1.9+h*7.),n2=fbm(P*9.),sz_=mix(sz(vec3(q.x*1.5,q.y*170.,h*9.)),.5,smoothstep(.2,.9,e*85.)); a=vec3(.40,.42,.43)*(.72+.30*h)*(.70+.5*n)*(.92+.14*sz_); float sw=1.-smoothstep(.005,.011+e*.4,sp),lu=sz(P*70.); a=mix(a,vec3(.30,.31,.32)*(.7+.5*lu),sw*.75); float od=(1.-smoothstep(.008,.085,sp))*smoothstep(.35,.7,n2); a=mix(a,vec3(.20,.155,.125),od*.35); m=.80-.35*od; r=.38+.20*n+.10*sz_; float rd=smoothstep(.70,.80,fbm(P*4.+20.)); a=mix(a,vec3(.16,.13,.11),rd*.35); m*=1.-rd*.7; r=mix(r,.85,rd); if(w==2){ float wy=smoothstep(.35,.75,fbm(vec3(P.x*1.2,3.,P.z*5.)))*(1.-smoothstep(.25,.55,abs(P.z+.78))); a=mix(a*.62,a*.95,wy); r=mix(r+.06,.30,wy); } vec3 gr=vec3(sz(P*5.+vec3(.3,0,0))-sz(P*5.-vec3(.3,0,0)),sz(P*5.+vec3(0,.3,0))-sz(P*5.-vec3(0,.3,0)),sz(P*5.+vec3(0,0,.3))-sz(P*5.-vec3(0,0,.3))); gr-=N*dot(gr,N); N=normalize(N-gr*.035); b=.004; a*=mix(.7,1.,smoothstep(0.,.25,w==1?P.y:1.)); w=20; }
  if(w==1||w==3){ vec2 q=abs(N.x)>.5?vec2(P.z+1.5,P.y):w==3?P.xz+vec2(2.,1.5):vec2(P.x+2.,P.y); vec2 s=w==3?vec2(1.):vec2(1.,1.),g=q/s,f=abs(fract(g+.5)-.5)*s; float sp=min(f.x,f.y),e=fwidth(q.x)+fwidth(q.y); vec3 id=vec3(floor(g),abs(N.x)*3.+N.x);
    float n=fbm(P*2.3+id*3.1),n2=fbm(P*11.),n3=sz(P*95.),po=smoothstep(.80,.86,sz(P*85.+id))*smoothstep(.5,.75,sz(P*5.)); a*=(.80+.20*h31(id+.5))*(.74+.42*n)*(.93+.14*n2)*(.96+.08*n3); a*=1.-.45*po;
    float sm=smoothstep(.35,.75,fbm(vec3(q.x*5.,q.y*.55,id.z)))*(1.-smoothstep(0.,2.6,3.-P.y)*.6); a*=1.-.16*sm; a=mix(a*.86,a,smoothstep(0.,.35,P.y+.10*n)); 
    float fu=1.-smoothstep(.004,.004+max(e,.003),sp); a*=1.-.62*fu; ao*=1.-.4*fu; vec2 t=abs(abs(fract(g)-.5)-.28)*s; float ot=length(t); a*=mix(.34,1.,smoothstep(.012,.015+e*.5,ot)); a*=mix(.85,1.,smoothstep(.016,.05,ot));
    vec3 gr=vec3(sz(P*26.+vec3(.2,0,0))-sz(P*26.-vec3(.2,0,0)),sz(P*26.+vec3(0,.2,0))-sz(P*26.-vec3(0,.2,0)),sz(P*26.+vec3(0,0,.2))-sz(P*26.-vec3(0,0,.2))); N=normalize(N-gr*.07+N*dot(gr,N)*.07); r=.78-.15*n; b=.02; }
  if(w==2){ float n=fbm(P*1.7),n2=fbm(P*8.),ry=smoothstep(.70,.86,sz(vec3(P.x*90.+P.z*20.,1.,P.z*3.)))*smoothstep(.45,.75,sz(P*2.3+4.)); a*=(.82+.30*n)*(.92+.16*n2)*(.97+.06*sz(P*160.)); r=mix(.27,.52,smoothstep(.35,.75,fbm(P*3.1+9.)))+.10*ry; a*=1.-.10*ry; vec2 dr=P.xz-vec2(.55,.95); float l=length(dr); if(l<.10){ m=1.; a=vec3(.42); r=.36; float ot=smoothstep(.0045,.007,length((fract(dr*42.)-.5)/42.)*1.); a*=mix(.03,1.,max(ot,step(.075,l))); a*=smoothstep(.0,.004,abs(l-.094))*.8+.2; }
    vec3 gr=vec3(sz(P*7.+vec3(.3,0,0))-sz(P*7.-vec3(.3,0,0)),0.,sz(P*7.+vec3(0,0,.3))-sz(P*7.-vec3(0,0,.3))); N=normalize(N-gr*.012); b=.002; }
  if(w==4){ float s=sz(vec3(P.x*3.,P.y*240.,P.z*3.)); a*=.86+.22*s; r+=.10*(s-.5); }
  if(w==5){ float n=fbm(P*6.); a*=.86+.26*n; float od=smoothstep(.80,.86,sz(P*41.)*.6+sz(P*7.)*.4); a=mix(a,vec3(.11,.085,.07),od*.8); r=mix(r,.8,od); }
  if(w==12){ float q=fract((vU.x+vU.y)*7.); a=mix(vec3(.62,.42,.035),vec3(.020),smoothstep(.48,.52,q)); a*=.75+.35*fbm(P*14.); float od=smoothstep(.66,.74,sz(P*44.)*.55+sz(P*9.)*.45); a=mix(a,vec3(.22),od*.7); }
  if(w==6||w==7){ vec3 q=P*(w==6?420.:300.); float t=mix(sin(q.x)*sin(q.z)*.5+.5,.5,smoothstep(.6,2.,fwidth(q.x)+fwidth(q.z))); a*=.86+.20*t; a*=.88+.24*fbm(P*9.); vec3 gr=vec3(sz(P*34.+vec3(.3,0,0))-sz(P*34.-vec3(.3,0,0)),0.,sz(P*34.+vec3(0,0,.3))-sz(P*34.-vec3(0,0,.3))); N=normalize(N-gr*.22); if(w==7){ vec2 k=abs(fract(P.xz*vec2(5.))-.5); } r=.92; }
  if(w==9){ float t=texture(uTx,vU).r; t*=smoothstep(.20,.42,fbm(P*9.)*.6+sz(P*60.)*.4+.10); if(t<.02) discard; float n=fbm(P*2.3); a=mix(vec3(.30,.31,.30)*(.74+.42*n),vB,1.); al=t; }
  if(w==14){ a*=.7+.6*fbm(P*22.); vec3 gr=vec3(sz(P*50.+vec3(.3,0,0))-sz(P*50.-vec3(.3,0,0)),0.,sz(P*50.+vec3(0,0,.3))-sz(P*50.-vec3(0,0,.3))); N=normalize(N-gr*.25); }
  if(w==15){ a*=.80+.25*sin(P.y*2600.)*.5+.1; }
  b=max(b,.012*(1.-abs(N0.y))); float c=int(vM.z+.5)==3?1.:cien(P,N0,b); if(w==8){ vec3 gr=vec3(sin(P.x*60.+uT*1.3)+sin(P.z*47.-uT),0.,cos(P.z*52.+uT*1.1)); N=normalize(N+gr*.006); }
  vec3 k=material(P,N,V,a,r,m,c,ao);
  if(w==6||w==7) k+=a*pow(1.-max(dot(N,V),0.),3.)*odbite(P,N)*.6;
    o=vec4(k,al); oD=vec4(d); }`;
const F_0 = `#version 300 es
precision highp float; void main(){}`;

const BET = [.36, .365, .35], STAL = [.56, .57, .58], CIEM = [.05, .055, .06];
export function pokoj(S) {
  const { gl, prog, siatka } = S, PG = prog(V_R, F_R), PC = prog(V_R.replace('precision highp sampler3D;', ''), F_0), [X, Y, Z] = POK;
  const sc = budowa(), rz = budowa();                                                          /* ściany osobno: nie rzucają cienia */
  sc.plat([-X, 0, Z + 3], [2 * X, 0, 0], [0, 0, -2 * Z - 3], [.205, .21, .21], [.35, 0, 2, 0]); sc.plat([-X, Y, -Z], [2 * X, 0, 0], [0, 0, 2 * Z], BET, [.8, 0, 3, 0]);
  sc.plat([-X, 0, -Z], [2 * X, 0, 0], [0, Y, 0], BET, [.8, 0, 1, 0]); sc.plat([X, 0, Z], [-2 * X, 0, 0], [0, Y, 0], BET, [.8, 0, 1, 0]); sc.plat([-X, 0, Z], [0, 0, -2 * Z], [0, Y, 0], BET, [.8, 0, 1, 0]); sc.plat([X, 0, -Z], [0, 0, 2 * Z], [0, Y, 0], BET, [.8, 0, 1, 0]);
  sc.pud([0, 2.985, 0], [.70, .022, .25], .008, [.62, .63, .62], [.4, 0, 0, 0]); sc.plat([-.62, 2.9605, -.17], [1.24, 0, 0], [0, 0, .34], [1, 1, 1], [1, 0, 10, 0]);
  /* drzwi w tylnej ścianie */
  const dx = 1.08, lak = [.17, .20, .21]; const tyl = budowa(); tyl.pud([dx, 1.09, -Z + .02], [.60, 1.10, .035], .012, [.23, .24, .24], [.5, 0, 5, 0]); tyl.pud([dx, 1.05, -Z + .055], [.485, 1.02, .022], .010, lak, [.42, 0, 5, 0]);
  for (const y of [.62, 1.50]) tyl.pud([dx, y, -Z + .078], [.40, .33, .008], .007, lak.map((q) => q * 1.12), [.42, 0, 5, 0]);
  tyl.pud([dx, .175, -Z + .082], [.24, .095, .012], .006, [.34, .35, .35], [.35, .8, 4, 0]); tyl.pud([dx, .175, -Z + .100], [.07, .012, .008], .005, STAL, [.25, 1, 4, 0]);
  tyl.pud([dx, 1.62, -Z + .088], [.17, .10, .010], .006, [.30, .31, .31], [.35, .8, 4, 0]); tyl.pud([dx, 1.62, -Z + .097], [.145, .075, .004], .003, [.01, .012, .014], [.08, 0, 13, 0]);
  for (const y of [.45, 1.05, 1.75]) { tyl.rura([dx - .52, y - .07, -Z + .075], [dx - .52, y + .07, -Z + .075], .020, STAL, [.3, 1, 4, 0]); tyl.pud([dx + .46, y, -Z + .082], [.05, .028, .012], .006, STAL, [.3, 1, 4, 0]); }
  tyl.pud([dx, 2.225, -Z + .012], [.60, .035, .012], .004, [1, 1, 1], [.6, 0, 12, 0]);
  tyl.pud([dx - .80, 1.32, -Z + .025], [.065, .10, .025], .010, [.13, .14, .145], [.45, 0, 5, 0]); for (let i = 0; i < 12; i++) tyl.pud([dx - .826 + (i % 3) * .026, 1.345 - Math.floor(i / 3) * .026, -Z + .052], [.009, .009, .004], .003, [.42, .43, .42], [.5, 0, 0, 0]); tyl.pud([dx - .80, 1.392, -Z + .051], [.030, .006, .003], .002, [1, 1, 1], [.5, 0, 11, 0]);
  /* rury z kablami, kratka wentylacji, kamera w rogu */
  tyl.rura([dx - .80, 1.42, -Z + .022], [dx - .80, 2.72, -Z + .022], .011, [.42, .43, .43], [.45, .6, 0, 0]); tyl.rura([-X + .02, 2.72, -Z + .022], [X - .02, 2.72, -Z + .022], .014, [.42, .43, .43], [.45, .6, 0, 0]); for (let x = -1.7; x < 1.9; x += .68) tyl.pud([x, 2.72, -Z + .016], [.012, .026, .016], .004, STAL, [.35, 1, 4, 0]);
  tyl.pud([-1.25, 2.40, -Z + .012], [.27, .15, .012], .006, [.33, .34, .34], [.4, .7, 4, 0]); for (let i = 0; i < 9; i++) tyl.pud([-1.25, 2.29 + i * .0275, -Z + .025], [.235, .0045, .006], .002, [.10, .105, .11], [.45, .6, 4, 0]);
  const kam = budowa(); /* kamera w rogu: 096 jej nie ma, bo nikt nie może na niego patrzeć */
  kam.pud([X - .10, 2.79, -Z + .10], [.022, .05, .022], .006, STAL, [.3, 1, 4, 0]); kam.pud([X - .17, 2.70, -Z + .17], [.055, .035, .055], .012, [.60, .61, .60], [.4, 0, 0, 0]); kam.rura([X - .215, 2.69, -Z + .215], [X - .245, 2.682, -Z + .245], .024, [.02, .02, .022], [.12, 0, 13, 0], 18); kam.pud([X - .19, 2.728, -Z + .228], [.004, .004, .004], .002, [1, 1, 1], [.5, 0, 11, 0]);
  const M = { sc: siatka(sc.v, UKL, sc.I), ty: siatka(tyl.v, UKL, tyl.I), ka: siatka(kam.v, UKL, kam.I) };
  const napis = (o) => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 512); x.fillStyle = '#fff'; x.textAlign = 'left'; const f = '"Arial Narrow","Liberation Sans Narrow",Arial,"Liberation Sans",sans-serif'; x.font = '700 236px ' + f; x.fillText(o.nr, 20, 270, 984); x.fillRect(20, 304, 984, 10); x.font = '700 92px ' + f; x.fillText(o.klasa, 20, 408, 480); x.font = '700 40px ' + f; x.textAlign = 'right'; o.wiersze.forEach((t, i) => x.fillText(t, 1004, 362 + i * 48, 470)); /* przerwy jak w szablonie */ x.fillStyle = '#000'; for (let i = 0; i < 9; i++) x.fillRect(100 + i * 112, 60, 9, 236); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); const t = S.tex(1024, 512, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c, { mip: true }); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); return t; };
  const pt = budowa(); pt.plat([-.80, 1.32, -Z + .0015], [1.0, 0, 0], [0, .50, 0], [.030, .032, .034], [.7, 0, 9, 0]); M.na = siatka(pt.v, UKL, pt.I);
  const rys = (m) => { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); };
  return { meble(f) { const b = budowa(); f(b); return siatka(b.v, UKL, b.I); }, napis,
    cien(K, me) { if (!me.n) return; S.uzyj(PC); S.ust({ uCi: 1 }); rys(me); },
    rysuj(K, me, tx, dioda, stal) { S.uzyj(PG); S.ust({ ...K, uCi: 0, uTx: tx, uDi: dioda, uSt: stal ? 1 : 0 }); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); rys(M.sc); gl.disable(gl.CULL_FACE); if (K.uC[2] > -Z) { rys(M.ty); if (!stal) rys(M.ka); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); rys(M.na); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); } if (me.n) rys(me); } };
}
