/* Obraz: samo WebGL 2, ten sam silnik co w pokazie „SCP”. Jednostka = 1 metr, y w górę, środek podłogi pokoju w (0, 0, 0).
   Światło daje jedna lampa z kloszem na kablu (może się kołysać i gasnąć); nad kloszem jest ciemno. */
export const POK = [2, 3, 1.5];                                                              /* pół szerokości, wysokość, pół głębokości celi: 4 × 3 × 3 m */
export const WSP = `#version 300 es
precision highp float; precision highp sampler2D; precision highp sampler3D;
uniform mat4 uVP; uniform vec3 uC; uniform float uT; uniform vec3 uLk,uLa,uKc; uniform sampler2D uSh;
uniform vec3 uLP; const vec2 LH=vec2(.085,.085); const float TN=1.25; const vec3 POK=vec3(2.,3.,1.5);
float h31(vec3 p){ p=fract(p*vec3(.1031,.11369,.13787)); p+=dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }
float sz(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return sz(p)*.5+sz(p*2.03+7.)*.27+sz(p*4.1+3.)*.15+sz(p*8.2+11.)*.08; }
`;
export const SWV = `
float lin(vec2 u){ float d=textureLod(uSh,u*.5+.5,0.).r; return .75/(3.-d*2.75); }                       /* głębia od panelu w metrach (0,25–3 m) */
/* wektor oświetlenia od prostokątnego panelu (wzór Lamberta dla wielokąta): dot(wektor, normalna) = ile światła pada */
vec3 panel(vec3 P){ vec3 a=normalize(uLP+vec3(-LH.x,0,-LH.y)-P),b=normalize(uLP+vec3(LH.x,0,-LH.y)-P),c=normalize(uLP+vec3(LH.x,0,LH.y)-P),d=normalize(uLP+vec3(-LH.x,0,LH.y)-P); vec3 s=vec3(0);
  s+=normalize(cross(a,b))*acos(clamp(dot(a,b),-1.,1.)); s+=normalize(cross(b,c))*acos(clamp(dot(b,c),-1.,1.)); s+=normalize(cross(c,d))*acos(clamp(dot(c,d),-1.,1.)); s+=normalize(cross(d,a))*acos(clamp(dot(d,a),-1.,1.)); vec3 q=uLP-P; float k=length(q.xz)/max(q.y,.001); return s/-6.28319*step(P.y,uLP.y)*(1.-smoothstep(.90,1.22,k)); }
/* światło odbite od ścian i podłogi, słabsze w kątach */
vec3 odbite(vec3 P,vec3 N){ vec3 d=vec3(2.-abs(P.x),min(P.y,3.-P.y),1.5-abs(P.z)); d=max(d,0.); vec3 n=1.-abs(N); float k=(1.-.42*exp(-d.x/.20)*n.x)*(1.-.50*exp(-d.y/.17)*n.y)*(1.-.42*exp(-d.z/.20)*n.z); float g=N.y*.5+.5; vec3 c=mix(vec3(1.,.84,.64)*(1.2-.30*P.y),vec3(.50,.48,.46),g); return uLa*c*k; }
/* co widać w odbiciu: uproszczona cela z panelem */
vec3 odbicie(vec3 P,vec3 R,float ch){ vec3 t=(vec3(sign(R.x)*2.,R.y>0.?3.:0.,sign(R.z)*1.5)-P)/(R+vec3(equal(R,vec3(0)))*1e-5); float m=min(t.x,min(t.y,t.z)); vec3 q=P+R*m; vec3 c;
  if(m==t.y){ if(R.y>0.){ vec2 e=abs(P.xz+R.xz*(uLP.y-P.y)/max(R.y,.001)-uLP.xz)-LH; float k=step(P.y,uLP.y)*(1.-smoothstep(-ch*.10,.012+ch*.45,max(e.x,e.y))); c=mix(uLa*.55,uLk,k*(1.-smoothstep(.10,.38,ch))); } else c=uLa*.30+uLk*.00020*exp(-dot(q.xz,q.xz)*.35); } else c=(uLa*.42+uLk*.00010*(1.-smoothstep(1.2,2.,q.y)))*(.55+.45*smoothstep(0.,1.4,q.y))*(1.-.35*smoothstep(2.2,3.,q.y)); return c; }
float cienW(vec3 P){ float zr=uLP.y-P.y; if(zr<.3) return 1.; vec2 u=(P.xz-uLP.xz)/(zr*TN); if(max(abs(u.x),abs(u.y))>.98) return 1.; vec2 w=LH/TN*(1./max(zr-.16,.3)-1./zr)+.0025; float s=0.; for(int i=0;i<12;i++){ float k=sqrt((float(i)+.5)/12.),t=float(i)*2.39996; float d=zr-.022-lin(u+vec2(cos(t),sin(t))*k*w); s+=1.-smoothstep(0.,.02,d); } return s/12.; }
float ggx(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(3.14159*d*d); }
/* połysk od panelu */
float blysk(vec3 P,vec3 N,vec3 V,float r){ vec3 R=reflect(-V,N); float a=max(r*r,.0015); vec3 q=uLP-P; float t=R.y>.001?q.y/R.y:50.; vec2 h=clamp((R*t-q).xz,-LH,LH); vec3 L=q+vec3(h.x,0,h.y); float d2=dot(L,L); L/=sqrt(d2); float nl=dot(N,L); if(nl<=0.) return 0.; float o=LH.x*LH.y*4.*max(L.y,0.)/d2; vec3 H=normalize(L+V); return min(ggx(max(dot(N,H),0.),a)*o*.25/(max(nl,.05)*mix(max(dot(N,V),.05),1.,.5))*nl,1.); }
vec3 material(vec3 P,vec3 N,vec3 V,vec3 alb,float r,float met,float c,float ao){ vec3 F=panel(P); float nv=max(dot(N,V),0.); vec3 f0=mix(vec3(.04),alb,met),fr=f0+(max(vec3(1.-r),f0)-f0)*pow(1.-nv,5.); vec3 d=alb*(1.-met)*(uLk*max(dot(F,N),0.)*mix(uKc,vec3(1),c)+odbite(P,N)*ao); return d+fr*(uLk*blysk(P,N,V,max(r,.08))*c+odbicie(P,reflect(-V,N),r)*ao*(1.-r*.55)); }
`;
/* to samo z dokładnym cieniem, tylko do pikseli */
export const SWI = SWV + `
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
/* cień: promienie z punktu do różnych miejsc panelu; im dalej od przedmiotu, tym miększy */
float cien(vec3 P,vec3 N,float b){ P+=N*b; float zr=uLP.y-P.y; if(zr<.3) return 1.; vec2 u=(P.xz-uLP.xz)/(zr*TN); if(max(abs(u.x),abs(u.y))>.99) return 1.; float f=ign(gl_FragCoord.xy)*6.2832,n=0.,s=0.; vec2 w=LH/TN*(1./max(zr-1.2,.5)-1./zr);
  for(int i=0;i<10;i++){ float k=sqrt((float(i)+.5)/10.),t=f+float(i)*2.39996,z=lin(u+vec2(cos(t),sin(t))*k*w*1.1); if(z<zr-.006){ s+=z; n+=1.; } } if(n<.5) return 1.; float zb=s/n; w=max(LH/TN*(1./zb-1./zr),vec2(.0012)); s=0.;
  for(int i=0;i<20;i++){ float k=sqrt((float(i)+.5)/20.),t=f+1.3+float(i)*2.39996; s+=step(zr-.006,lin(u+vec2(cos(t),sin(t))*k*w*1.15)); } return s/20.; }
`;
/* wyjście: barwa z pokryciem krawędzi i osobno odległość od kamery */
export const WYJ = `layout(location=0) out vec4 o; layout(location=1) out vec4 oD;
`;
export const V_P = `#version 300 es
out vec2 v; void main(){ v=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(v*2.-1.,0.,1.); }`;
/* wierzchołek w mapie cieni: patrzymy z panelu prosto w dół */
export const CIEN = `vec4 wCien(vec3 P){ float z=uLP.y-P.y; return vec4((P.x-uLP.x)/TN,(P.z-uLP.z)/TN,((3.25)*z-1.5)/2.75,z); }`;
const F_AO = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D uD; uniform vec2 uPx,uTan; uniform float uSk; out vec4 o;
vec3 po(vec2 u){ return vec3((u*2.-1.)*uTan,-1.)*textureLod(uD,u,0.).r; }
void main(){ vec3 p=po(v); float z=-p.z; if(z>30.){ o=vec4(1); return; } vec3 a=po(v+vec2(uPx.x,0))-p,b=p-po(v-vec2(uPx.x,0)),c=po(v+vec2(0,uPx.y))-p,d=p-po(v-vec2(0,uPx.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d)); float s=0.,f=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283; float r=clamp(uSk/z,3.,110.);
  for(int i=0;i<16;i++){ float k=(float(i)+.5)/16.,t=f+float(i)*2.39996; vec3 q=po(v+vec2(cos(t),sin(t))*k*r*uPx)-p; float l=length(q); s+=max(dot(q,n)/(l+.004)-.10,0.)*(1.-smoothstep(.10,.32,l)); } o=vec4(clamp(1.-s/16.*1.7,0.,1.)); }`;
/* zasłanianie nałożone na obraz raz, a odległość w kanale alfa: rozmycie czyta potem jedną próbkę zamiast sześciu */
const F_ZL = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D uA,uO,uD; uniform vec2 uPx; out vec4 o;
void main(){ vec2 q=uPx*2.; float a=(textureLod(uO,v+q*vec2(-.75,-.25),0.).r+textureLod(uO,v+q*vec2(.25,-.75),0.).r+textureLod(uO,v+q*vec2(.75,.25),0.).r+textureLod(uO,v+q*vec2(-.25,.75),0.).r)*.25; o=vec4(textureLod(uA,v,0.).rgb*mix(vec3(.10,.09,.09),vec3(1),a),textureLod(uD,v,0.).r); }`;
const F_GL = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D uA; uniform vec2 uPx; uniform float uOs,uAp,uMx; out vec4 o;
float co(float d){ return min(abs(1./uOs-1./d)*uAp,uMx); }
vec4 cz(vec2 u){ return textureLod(uA,u,0.); }
void main(){ vec4 c=cz(v); float r0=co(c.a); vec3 s=c.rgb; float w=1.; float f=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283; float rm=0.; for(int i=0;i<8;i++){ float t=float(i)*.785; rm=max(rm,co(cz(v+vec2(cos(t),sin(t))*uPx*uMx*.6).a)); } rm=max(rm*.98,r0);
  int nn=rm>7.?40:rm>3.?24:14; if(rm>.7) for(int i=0;i<nn;i++){ float k=sqrt((float(i)+.5)/float(nn)),t=f+float(i)*2.39996; float r=k*rm; vec4 q=cz(v+vec2(cos(t),sin(t))*r*uPx); float cq=co(q.a); if(q.a>c.a) cq=min(cq,r0*1.6+.3); float g=smoothstep(r-1.2,r+.4,cq); s+=q.rgb*g; w+=g; } o=vec4(s/w,1.); }`;
const F_JA = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D uA; uniform vec2 uPx; uniform float uPr; out vec4 o; void main(){ vec3 s=vec3(0); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec3 c=min(textureLod(uA,v+vec2(x,y)*uPx,0.).rgb,vec3(6.)); if(uPr>0.) c*=smoothstep(uPr,uPr*2.2,max(c.r,max(c.g,c.b))); s+=c*(x==0?2.:1.)*(y==0?2.:1.); } o=vec4(s/16.,1.); }`;
const F_KO = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D uA,uJ; uniform float uT,uBl,uMg; out vec4 o;
void main(){ vec3 c=textureLod(uA,v,0.).rgb+textureLod(uJ,v,0.).rgb*.13; vec2 q=v*2.-1.; c*=1.-.30*dot(q,q)*.6; c*=uBl; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); float l=dot(c,vec3(.3,.59,.11)); c=mix(c,c*vec3(.95,1.,1.04),(1.-l)*.5); /* powieki widza */ if(uMg>0.){ float l2=mix(1.75,-.25,uMg)-.35*q.x*q.x*(1.-uMg); c*=1.-smoothstep(l2-.22,l2+.06,abs(q.y)); } c+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5453)-.5)/120.; o=vec4(c,1.); }`;

export function silnik(plotno) {
  const gl = plotno.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('webgl2'); gl.getExtension('OES_texture_float_linear');
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const prog = (a, b) => { const p = gl.createProgram(), va = sh(gl.VERTEX_SHADER, a), fb = sh(gl.FRAGMENT_SHADER, b); gl.attachShader(p, va); gl.attachShader(p, fb); gl.linkProgram(p); return { p, va, fb, u: null }; };
  const gotowy = (q) => { if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error((gl.getShaderInfoLog(q.va) || '') + (gl.getShaderInfoLog(q.fb) || '') + gl.getProgramInfoLog(q.p)); q.u = {}; const n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(q.p, i); q.u[a.name.replace('[0]', '')] = [gl.getUniformLocation(q.p, a.name), a.type]; } };
  let P = null; const uzyj = (q) => { if (!q.u) gotowy(q); P = q; P.j = 0; gl.useProgram(q.p); };
  const ust = (o) => { for (const k in o) { const u = P.u[k]; if (!u) continue; const v = o[k]; switch (u[1]) { case gl.FLOAT: gl.uniform1f(u[0], v); break; case gl.FLOAT_VEC2: gl.uniform2fv(u[0], v); break; case gl.FLOAT_VEC3: gl.uniform3fv(u[0], v); break; case gl.FLOAT_VEC4: gl.uniform4fv(u[0], v); break; case gl.FLOAT_MAT3: gl.uniformMatrix3fv(u[0], false, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u[0], false, v); break; default: { const j = u[2] ??= P.j++; gl.activeTexture(gl.TEXTURE0 + j); gl.bindTexture(v.t3 ? gl.TEXTURE_3D : gl.TEXTURE_2D, v.tex); gl.uniform1i(u[0], j); } } } };
  const buf = (d, t = gl.ARRAY_BUFFER, h = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, h); return b; };
  /* siatka: v — liczby, uklad — ile liczb ma każdy atrybut, I — trójkąty */
  const siatka = (v, uklad, I) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(v instanceof Float32Array ? v : new Float32Array(v)); const s = uklad.reduce((a, b) => a + b, 0) * 4; let o = 0; uklad.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, s, o); o += n * 4; }); buf(new Uint32Array(I), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return { vao, n: I.length }; };
  const tex = (w, h, f, fo, ty, d, { lin = true, rep = false, mip = false } = {}) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); if (d instanceof HTMLCanvasElement) gl.texImage2D(gl.TEXTURE_2D, 0, f, fo, ty, d); else gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, fo, ty, d); if (mip) gl.generateMipmap(gl.TEXTURE_2D); const m = lin ? gl.LINEAR : gl.NEAREST, r = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : m], [gl.TEXTURE_MAG_FILTER, m], [gl.TEXTURE_WRAP_S, r], [gl.TEXTURE_WRAP_T, r]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return { tex: t, w, h }; };
  const cel = (w, h, f = gl.RGBA16F, fo = gl.RGBA, ty = gl.HALF_FLOAT) => { const t = tex(w, h, f, fo, ty, null), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0); return { ...t, fb }; };
  const PR = { ao: prog(V_P, F_AO), zl: prog(V_P, F_ZL), gl: prog(V_P, F_GL), ja: prog(V_P, F_JA), ko: prog(V_P, F_KO) }, PUS = gl.createVertexArray(), MS = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  const SR = 2048, SH = tex(SR, SR, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null, { lin: false }); SH.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, SH.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, SH.tex, 0); gl.drawBuffers([gl.NONE]);
  let W = 0, H = 0, C = {};
  function rozmiar(w, h) {
    if (w === W && h === H) return; W = w; H = h; for (const k in C) { const c = C[k]; if (c.tex) gl.deleteTexture(c.tex); if (c.rb) c.rb.forEach((r) => gl.deleteRenderbuffer(r)); gl.deleteFramebuffer(c.fb); } plotno.width = w; plotno.height = h;
    const fb = gl.createFramebuffer(), a = gl.createRenderbuffer(), d = gl.createRenderbuffer(), g = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindRenderbuffer(gl.RENDERBUFFER, g); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MS, gl.R16F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.RENDERBUFFER, g); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.bindRenderbuffer(gl.RENDERBUFFER, a); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MS, gl.RGBA16F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, a); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MS, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    const h8 = [Math.ceil(w / 8), Math.ceil(h / 8)]; C = { ms: { fb, rb: [a, d, g], w, h }, sc: cel(w, h), gd: cel(w, h, gl.R16F, gl.RED), ao: cel(Math.ceil(w / 2), Math.ceil(h / 2), gl.R8, gl.RED, gl.UNSIGNED_BYTE), os: cel(w, h), zl: cel(w, h), j1: cel(Math.ceil(w / 4), Math.ceil(h / 4)), j2: cel(...h8), j3: cel(...h8) };
  }
  const pelny = (c) => { gl.bindFramebuffer(gl.FRAMEBUFFER, c ? c.fb : null); gl.viewport(0, 0, c ? c.w : W, c ? c.h : H); gl.bindVertexArray(PUS); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const kopia = () => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, C.ms.fb); [C.sc, C.gd].forEach((c, i) => { gl.readBuffer(gl.COLOR_ATTACHMENT0 + i); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, c.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); }); };
  return { gl, prog, uzyj, ust, buf, siatka, tex, rozmiar, SH, get C() { return C; },
    cienie(f) { gl.bindFramebuffer(gl.FRAMEBUFFER, SH.fb); gl.viewport(0, 0, SR, SR); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); f(); },
    scena(f) { gl.bindFramebuffer(gl.FRAMEBUFFER, C.ms.fb); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.clearBufferfv(gl.COLOR, 0, [.004, .005, .006, 1]); gl.clearBufferfv(gl.COLOR, 1, [60, 0, 0, 1]); f(); },
    /* kopia obrazu dla przezroczystych brył, potem rysowanie dalej */
    tlo() { kopia(); gl.bindFramebuffer(gl.FRAMEBUFFER, C.ms.fb); gl.viewport(0, 0, W, H); return C; },
    koniec(K) { kopia(); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); const px = [1 / W, 1 / H];
      uzyj(PR.ao); ust({ uD: C.gd, uPx: px, uTan: K.tan, uSk: H / 2 / K.tan[1] * .20 }); pelny(C.ao); uzyj(PR.zl); ust({ uA: C.sc, uD: C.gd, uO: C.ao, uPx: px }); pelny(C.zl); uzyj(PR.gl); ust({ uA: C.zl, uPx: px, uOs: K.ostro, uAp: K.ap * H, uMx: H * .030 }); pelny(C.os);
      uzyj(PR.ja); ust({ uA: C.os, uPx: [2 / W, 2 / H], uPr: 1.5 }); pelny(C.j1); ust({ uA: C.j1, uPx: [4 / W, 4 / H], uPr: 0 }); pelny(C.j2); ust({ uA: C.j2, uPx: [14 / W, 14 / H], uPr: 0 }); pelny(C.j3); ust({ uA: C.j3, uPx: [20 / W, 20 / H], uPr: 0 }); pelny(C.j2); uzyj(PR.ko); ust({ uA: C.os, uJ: C.j2, uT: K.uT % 7, uBl: K.jas, uMg: K.mg || 0 }); pelny(null); } };
}
