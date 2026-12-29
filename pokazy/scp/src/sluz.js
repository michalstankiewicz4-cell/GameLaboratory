/* SCP-999: półprzezroczysta kopuła śluzu (2 m szerokości, 1 m wysokości). Kształt to zlane ze sobą kule na sprężynach, liczony promieniami w shaderze. */
import { WSP, SWI, SWV, CIEN, WYJ, V_P } from './silnik.js';
import { mebleSluz, CUK } from './meble.js';
const NP = 7, NR = 3, NO = 5, NK = NP + NR * NO, NC = 14, BX = 1.42, BZ = .62;
const { sin, cos, PI, hypot, max, min, atan2, exp } = Math, mix = (a, b, k) => a + (b - a) * k, cl = (x, a, b) => min(b, max(a, x)), gl_ = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function ruchSluzu() {
  const K = new Float32Array(NK * 4), E = new Float32Array(6), s = { x: -.30, z: -.05, vx: 0, vz: 0, q: 0, qv: 0 }, P = Array.from({ length: NP }, () => [0, 0, 0, 0]), R = [0, 0, 0], C = Array.from({ length: NC }, (_, i) => ({ z: 0, x: 0, y: 0, k: 0, i, f: i * 1.7, w: 0 }));
  let stan = 'spi', zadany = 'sam', czas = 7, nast = 0, w = 0, cel = [-.30, -.05], wit = 0, start = true, ost = 0; const KOL = ['wita', 'pelza', 'je', 'spi'], TR = [[.35, .10], [-.75, .22], [-.55, -.38], [.20, -.30]];
  const zmien = (n) => { stan = n; czas = { spi: 9, wita: 8, pelza: 11, je: 11 }[n]; wit = 0; if (n === 'je') cel = [.36, .28]; if (n === 'spi' || n === 'wita') cel = [-.22, -.05]; };
  function krok(dt, t, oko, zach) {
    if (dt > 0) {
      if (zach !== zadany) { zadany = zach; if (zach !== 'sam') zmien(zach); else czas = 5; } czas -= dt; wit += dt; if (czas <= 0) zmien(zadany === 'sam' ? KOL[nast++ % 4] : zadany); if (stan === 'pelza' && hypot(cel[0] - s.x, cel[1] - s.z) < .12) cel = TR[w++ % 4];
      const dx = cel[0] - s.x, dz = cel[1] - s.z, d = hypot(dx, dz), puls = .55 + .45 * sin(t * 4.2), v = d > .03 ? min(.34, d * 1.4) * puls : 0; s.vx += (dx / (d || 1) * v - s.vx) * (1 - exp(-dt * 5)); s.vz += (dz / (d || 1) * v - s.vz) * (1 - exp(-dt * 5)); s.x += s.vx * dt; s.z += s.vz * dt;
      const ped = v > .05 ? sin(t * 4.2) * .9 : stan === 'wita' ? sin(t * 5.2) * 1.0 * gl_(0, 1, wit) : 0; s.qv += (-60 * s.q - 5.5 * s.qv + ped) * dt; s.q = cl(s.q + s.qv * dt, -.14, .14);
    }
    const od = sin(t * 1.05) * .016, q = s.q + od, sp = hypot(s.vx, s.vz), kx = sp > .02 ? s.vx / sp : 0, kz = sp > .02 ? s.vz / sp : 0; E.set([s.x, s.z, .80 * (1 - q * .55), .93 * (1 + q), .78 * (1 - q * .55), 0]);
    for (let i = 0; i < NP; i++) { const f = i / NP * 2 * PI + .3 + .12 * sin(t * .23 + i), p = P[i], ku = cos(f) * kx + sin(f) * kz, r = .575 * (1 - q * .7) + .05 * sin(t * .61 + i * 2.4) + ku * (.10 + .10 * sin(t * 4.2 - 1.2)) * min(1, sp * 5), tx = s.x + cos(f) * r, tz = s.z + sin(f) * r * .97; const l = start || dt <= 0 ? (start ? 1 : 0) : 1 - exp(-dt * (5.5 + 2.5 * ku)); p[0] += (tx - p[0]) * l; p[2] += (tz - p[2]) * l; K.set([p[0], .15 + .02 * sin(t * .8 + i), p[2], .355 + .02 * sin(t * .53 + i * 1.9)], i * 4); }
    start = false; const kam = atan2(oko[2] - s.z, oko[0] - s.x), pr = [cos(kam), sin(kam)], bo = [-pr[1], pr[0]];
    const chce = [stan === 'wita' ? gl_(.3, 1.4, wit) * gl_(0, 1.2, czas) : 0, stan === 'wita' ? gl_(.6, 1.8, wit) * gl_(0, 1.2, czas) : 0, stan === 'je' ? gl_(1.8, 3.4, wit) * gl_(4.2, 5.8, 11 - wit + 1.2) : stan === 'wita' ? gl_(2.6, 4, wit) * gl_(0, 1.4, czas) * .85 : 0];
    for (let j = 0; j < NR; j++) { R[j] += (chce[j] - R[j]) * (dt > 0 ? 1 - exp(-dt * 5) : 0); const e = R[j], st = j ? -1 : 1; let a, b, m, gr;
      if (j < 2) { const ma = sin(t * 3.1 + j * 1.3) * .07; a = [s.x + bo[0] * st * .38 + pr[0] * .22, .52, s.z + bo[1] * st * .38 + pr[1] * .22]; m = [s.x + bo[0] * st * .86 + pr[0] * .42, .76, s.z + bo[1] * st * .86 + pr[1] * .42]; b = [s.x + bo[0] * st * (.66 + ma) + pr[0] * .78, 1.04 + .05 * sin(t * 2.7 + j), s.z + bo[1] * st * (.66 + ma) + pr[1] * .78]; gr = .155; }
      else if (stan === 'je') { a = [s.x + .35, .30, s.z + .12]; m = [mix(s.x, BX, .72), .44, mix(s.z, BZ, .72)]; b = [BX, .10 + .03 * sin(t * 5), BZ]; gr = .17; } else { a = [s.x + pr[0] * .3, .62, s.z + pr[1] * .3]; m = [s.x + pr[0] * .8, .92, s.z + pr[1] * .8]; b = [s.x + pr[0] * 1.02 + bo[0] * .06 * sin(t * 2.2), .74 + .08 * sin(t * 3.4), s.z + pr[1] * 1.02 + bo[1] * .06 * sin(t * 2.2)]; gr = .13; }
      for (let i = 0; i < NO; i++) { const u = (i + .4) / (NO - .6) * e, c = (k) => (1 - u) * (1 - u) * a[k] + 2 * u * (1 - u) * m[k] + u * u * b[k]; K.set([c(0), c(1), c(2), mix(.08, gr * (1 - .34 * i / NO + (i === NO - 1 ? .16 : 0)), e)], (NP + j * NO + i) * 4); } }
    /* cukierki: zagarnięte przez ramię płyną do środka i powoli się rozpuszczają */
    if (stan === 'je' && R[2] > .93 && wit > 3.6 && t - ost > .22) { const c = C.find((q) => q.z <= 0); if (c) { ost = t; c.z = 1; c.w = 0; c.k = (c.k + 5 + c.i) % 6; c.x = BX + sin(c.i * 5) * .06; c.y = .09; c.zz = BZ + cos(c.i * 7) * .06; } }
    for (const c of C) if (c.z > 0 && dt > 0) { c.w += dt; c.z = max(0, 1 - max(0, c.w - 6) / 9); const f = c.f + t * .16, u = gl_(0, 4.2, c.w), cx = s.x + cos(f) * (.30 + .25 * sin(c.i * 3.3)) + pr[0] * .32, cz = s.z + sin(f) * (.30 + .2 * sin(c.i * 2.1)) + pr[1] * .32, cy = .28 + .30 * ((c.i * .37) % 1) + .04 * sin(t * .7 + c.i), l = 1 - exp(-dt * mix(.4, 1.5, u)); c.x += (cx - c.x) * l; c.y += (cy + (1 - u) * .05 - c.y) * l; c.zz += (cz - c.zz) * l; }
  }
  return { krok, K, E, C, s, get stan() { return stan; } };
}

const POLE = `uniform vec4 uK[${NK}]; uniform vec4 uE; uniform vec2 uEz;
float smi(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*h*k/6.; }
float pole(vec3 p){ vec3 q=p-vec3(uE.x,.04,uE.y),r=vec3(uE.z,uE.w,uEz.x); float k0=length(q/r),k1=length(q/(r*r)),d=k0*(k0-1.)/max(k1,1e-4); for(int i=0;i<${NP};i++) d=smi(d,length((p-uK[i].xyz)*vec3(1.,1.08,1.))-uK[i].w,.34); for(int i=${NP};i<${NK};i++){ if((i-${NP})%${NO}==0) continue; vec4 a=uK[i-1],b=uK[i]; vec3 g=b.xyz-a.xyz,w=p-a.xyz; float h=clamp(dot(w,g)/max(dot(g,g),1e-5),0.,1.); d=smi(d,length(w-g*h)-mix(a.w,b.w,h),.17); }
  d+=.010*sin(p.x*5.3+uT*.9)*sin(p.y*6.1-uT*.7)*sin(p.z*5.7+uT*.6); vec3 w=abs(p-vec3(0.,1.5,0.))-vec3(1.99,1.5,1.49); return max(d,max(w.x,w.z)); }
`;
const V_S = V_P.replace('gl_Position=', 'gl_Position=');
const F_S = WSP + WYJ + SWI + POLE + `
in vec2 v; uniform mat3 uKm; uniform vec2 uTan; uniform sampler2D uTl,uGl; uniform float uPx;
vec3 nor(vec3 p){ vec2 e=vec2(1.,-1.)*.004; return normalize(e.xyy*pole(p+e.xyy)+e.yyx*pole(p+e.yyx)+e.yxy*pole(p+e.yxy)+e.xxx*pole(p+e.xxx)); }
void main(){ vec3 rd=uKm*vec3((v*2.-1.)*uTan,-1.); float ln=length(rd); rd/=ln; vec3 iv=1./(rd+vec3(equal(rd,vec3(0)))*1e-6),a=(vec3(-1.99,.002,-1.49)-uC)*iv,b=(vec3(1.99,1.55,1.49)-uC)*iv; vec3 m=min(a,b),M=max(a,b); float t=max(max(m.x,max(m.y,m.z)),.03),te=min(M.x,min(M.y,M.z)); if(te<t) discard;
  float zs=textureLod(uGl,v,0.).r,mi=1e3,tm=t,d=1.; te=min(te,zs+.05); int i=0; for(;i<72;i++){ d=pole(uC+rd*t); float g=d/(t*uPx); if(g<mi){ mi=g; tm=t; } if(d<.0012*t) break; t+=d*.92; if(t>te) break; } float po=1.; if(d>=.0012*t){ if(mi>1.) discard; po=1.-mi; t=tm; } if(t>zs) discard;
  vec3 P=uC+rd*t,N=nor(P),V=-rd; vec3 gr=vec3(sz(P*9.+vec3(.3,0,uT*.05))-sz(P*9.-vec3(.3,0,-uT*.05)),sz(P*9.+vec3(0,.3,0))-sz(P*9.-vec3(0,.3,0)),sz(P*9.+vec3(0,0,.3))-sz(P*9.-vec3(0,0,.3))); vec3 N2=normalize(N-gr*.10); vec3 r=refract(rd,N2,1./1.36);
  /* droga w środku */ float L=.02; for(int j=0;j<14;j++){ float q=-pole(P+r*L); if(q<.002) break; L+=max(q*.95,.02); if(L>2.2) break; } 
  vec3 X=P+r*L; vec4 c4=uVP*vec4(X-uC,1.); vec2 u=clamp(c4.xy/c4.w*.5+.5,.002,.998); float z2=textureLod(uGl,u,0.).r; if(z2<t){ u=v; z2=zs; } float za=max(min(z2-t,L),0.); L=min(L,za+.01); vec3 tl=textureLod(uTl,u,0.).rgb;
  const vec3 SI=vec3(.75,3.4,15.),SS=vec3(1.0,.40,.045); vec3 F=panel(P+vec3(0.,.02,0.)); float f=length(F),ts=.0; vec3 sw=vec3(0.),T=vec3(1.); float js=ign(gl_FragCoord.xy); 
  for(int j=0;j<7;j++){ float k=(float(j)+js)/7.; float s=min(L,1.1)*k*k,ds=min(L,1.1)*(2.*k+.14)/7.; vec3 Y=P+r*s; T=exp(-SI*s); float gl=max(-pole(Y),0.); vec3 ld=vec3(LP.x-Y.x,LP.y-Y.y,LP.z-Y.z); ld/=length(ld); float g2=max(-pole(Y+ld*gl*1.2),0.)+gl*1.2; float ba=smoothstep(.76,.84,sz(Y*34.))*exp(-s*9.); vec3 li=uLk*f*exp(-g2*vec3(1.1,3.0,11.))*2.0+uLa*exp(-gl*vec3(1.0,2.8,10.))*1.7; sw+=T*SS*li*ds*(1.+1.8*ba); }
  vec3 c=tl*exp(-SI*L)*.96+sw*vec3(1.02,.66,.45);
  float nv=max(dot(N2,V),0.),fr=.035+.965*pow(1.-nv,5.); vec3 R=reflect(rd,N2); float cc=cien(P,N,.05); cc=mix(1.,cc,0.); c=c*(1.-fr)+fr*odbicie(P,R,.06)*1.25+uLk*(blysk(P,N2,V,.13)*fr*1.0+blysk(P,normalize(N-gr*.25),V,.42)*.020); 
  /* przy samej podłodze ciemniej: styk */ c*=mix(.62,1.,smoothstep(0.,.10,P.y)); vec4 pp=uVP*vec4(P-uC,1.); gl_FragDepth=clamp(pp.z/pp.w*.5+.5,0.,1.); o=vec4(c,po); oD=vec4(t); }`;
const V_SC = WSP + CIEN + `layout(location=0) in vec3 aP; uniform vec4 uK[${NK}]; uniform vec4 uE; uniform vec2 uEz; void main(){ vec3 p=gl_InstanceID<${NK}?uK[gl_InstanceID].xyz+aP*uK[gl_InstanceID].w*1.04:vec3(uE.x,.04,uE.y)+aP*vec3(uE.z,uE.w,uEz.x); p.y=max(p.y,.03); gl_Position=wCien(p); }`;
const F_0 = `#version 300 es
precision highp float; void main(){}`;
const V_CU = WSP + `layout(location=0) in vec3 aP; uniform vec4 uP[${NC}]; uniform vec4 uKo[${NC}]; out vec3 vP,vN,vB; void main(){ vec4 c=uP[gl_InstanceID]; float a=uKo[gl_InstanceID].w,b=a*.7; vec3 q=aP*vec3(1.,.52,1.),n=aP/vec3(1.,.52,1.); mat3 M=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a))*mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b)); vP=c.xyz+M*q*.0135*c.w; vN=M*normalize(n); vB=uKo[gl_InstanceID].rgb; gl_Position=uVP*vec4(vP-uC,1.); }`;
const F_CU = WSP + WYJ + SWI + `in vec3 vP,vN,vB; void main(){ vec3 V=uC-vP; float d=length(V); vec3 N=normalize(vN); o=vec4(material(vP,N,V/d,vB*1.6,.25,0.,1.,1.)+vB*uLa*2.,1.); oD=vec4(d); }`;

export function sluz(S) {
  const { gl, prog, siatka } = S, PS = prog(V_S, F_S), PC = prog(V_SC, F_0), PK = prog(V_CU, F_CU), R = ruchSluzu(), PUS = gl.createVertexArray(), kv = [], ki = []; for (let j = 0; j <= 14; j++) for (let i = 0; i <= 22; i++) { const f = i / 22 * 2 * PI, h = j / 14 * PI; kv.push(sin(h) * cos(f), cos(h), sin(h) * sin(f)); } for (let j = 0; j < 14; j++) for (let i = 0; i < 22; i++) { const a = j * 23 + i, b = a + 23; ki.push(a, a + 1, b, a + 1, b + 1, b); } const MK = siatka(kv, [3], ki), cp = new Float32Array(NC * 4), ck = new Float32Array(NC * 4);
  const tab = (P, k, d) => { const u = P.u[k]; if (u) gl.uniform4fv(u[0], d); }, pol = (P) => { tab(P, 'uK', R.K); S.ust({ uE: [R.E[0], R.E[1], R.E[2], R.E[3]], uEz: [R.E[4], 0] }); };
  return { nr: 999, id: 'sluz', autor: 'ProfSnider', meble: mebleSluz, ruch: R, napis: { nr: 'SCP-999', klasa: 'SAFE', wiersze: ['HOLDING PEN', 'KEEP CLEAN', 'NO CAFFEINE'] }, zachowania: ['spi', 'pelza', 'wita', 'je'], dioda: [.1, 2.0, .35], swiatlo: { pan: [84, 78, 67], odb: [.27, .26, .235], cien: [.34, .085, .010], jas: 1.08 },
    kamera: () => ({ cel: [R.s.x * .55 - .02, .40, R.s.z * .5], dl: 2.62, ty: .22, pi: .19, fov: 49, ap: .010, pion: 1.75 }), ostrosc: (e) => max(.4, hypot(e[0] - R.s.x, e[1] - .5, e[2] - R.s.z) - .8),
    krok(dt, t, K, zach) { R.krok(dt, t, K.uC, zach); R.C.forEach((c, i) => { cp.set([c.x, c.y, c.zz || 0, c.z > 0 ? .45 + .55 * c.z : 0], i * 4); ck.set([...CUK[c.k % 6], c.f + t * .4], i * 4); }); },
    cien() { S.uzyj(PC); pol(PC); gl.bindVertexArray(MK.vao); gl.drawElementsInstanced(gl.TRIANGLES, MK.n, gl.UNSIGNED_INT, 0, NK + 1); },
    rysuj(K) { S.uzyj(PK); S.ust(K); tab(PK, 'uP', cp); tab(PK, 'uKo', ck); gl.bindVertexArray(MK.vao); gl.drawElementsInstanced(gl.TRIANGLES, MK.n, gl.UNSIGNED_INT, 0, NC); const C = S.tlo(); S.uzyj(PS); S.ust({ ...K, uKm: K.k3, uTan: K.tan, uTl: C.sc, uGl: C.gd, uPx: K.px }); pol(PS); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(PUS); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); } };
}
