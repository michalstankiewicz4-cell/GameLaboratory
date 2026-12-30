// Światło: słońce z cieniami, niebo, a wewnątrz okna i lampy jako świecące prostokąty liczone wprost w shaderze (bez wypiekania).
import { THREE, PI, TAU, clamp, lerp, ss } from './rdzen.js';
import { ROOMS, WINDOWS, GYM, H } from './plan.js';
const GW = 192, GH = 44, N = ROOMS.length + 1, COLS = 8, grid = new Uint8Array(GW * GH * 3), data = new Float32Array(COLS * N * 4);
for (let l = 0; l < 3; l++) for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = i / 2 - 29.75, z = j / 2 - 2.75; let k = 0; ROOMS.forEach((r, q) => { if (r.out) return; if (r.kind === 'gim' ? x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 : r.lv === l && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) k = q + 1; }); grid[(l * GH + j) * GW + i] = k; }
const gridT = new THREE.DataTexture(grid, GW, GH * 3, THREE.RedIntegerFormat, THREE.UnsignedByteType); gridT.internalFormat = 'R8UI'; gridT.unpackAlignment = 1; gridT.needsUpdate = true;
const roomT = new THREE.DataTexture(data, COLS, N, THREE.RGBAFormat, THREE.FloatType); roomT.needsUpdate = true;
const put = (q, c, v) => data.set(v, ((q + 1) * COLS + c) * 4);
/* okna strefy jako jeden prostokąt na ścianę: wysokość okien, szerokość całej ściany × udział szyb */
ROOMS.forEach((r, q) => { r.q = q; put(q, 0, [r.x0, r.x1, r.z0, r.z1]); put(q, 1, [r.y, r.y + r.h, 0, 0]); const by = {}; for (const w of r.win || []) (by[w.side] ||= []).push(w); r.rects = Object.entries(by).slice(0, 2).map(([s, W]) => { const a0 = Math.min(...W.map((w) => w.a0)), a1 = Math.max(...W.map((w) => w.a1)), b0 = W[0].b0, b1 = W[0].b1, open = W.reduce((k, w) => k + w.a1 - w.a0, 0) / (a1 - a0) * .82 * (W[0].frost ? .7 : 1), pl = { S: r.z1, N: r.z0, E: r.x1, W: r.x0 }[s]; return { s, a0, a1, b0, b1, open, pl, area: (a1 - a0) * (b1 - b0) * open }; });
  if (r.kind === 'hol') r.rects = [{ s: 'S', a0: 27.6, a1: 35.4, b0: .1, b1: 2.7, open: .62, pl: r.z1, area: 12 }]; if (r.id === 'kor0') r.rects.push({ s: 'S', a0: 27.8, a1: 35.2, b0: .1, b1: 2.7, open: .33, pl: 13.4, area: 5 });
  r.rects.forEach((w, k) => { put(q, 2 + k * 2, ['E', 'W'].includes(w.s) ? [1, w.a0, w.a1, w.pl] : [0, w.a0, w.a1, w.pl]); put(q, 3 + k * 2, [r.y + w.b0, r.y + w.b1, w.open, w.s === 'S' || w.s === 'E' ? 1 : -1]); }); });
export const U = { uGrid: { value: gridT }, uRooms: { value: roomT }, uSky: { value: new THREE.Vector3(.6, .75, 1) }, uGnd: { value: new THREE.Vector3(.25, .24, .2) }, uSunC: { value: new THREE.Vector3(3, 2.8, 2.4) }, uSunD: { value: new THREE.Vector3(.3, .5, .8) }, uT: { value: 0 } };
export const sun = new THREE.DirectionalLight('#ffffff', 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 2.2; Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 160 });

const GLSL = /* glsl */`
uniform highp usampler2D uGrid; uniform highp sampler2D uRooms; uniform vec3 uSky,uGnd,uSunC,uSunD; in vec3 vWp;
vec4 rd(int r,int c){ return texelFetch(uRooms,ivec2(c,r),0); }
int roomOf(vec3 p){ if(p.y>10.75||p.y<-.4) return 0; ivec2 q=ivec2(floor((p.xz+vec2(30.,3.))*2.)); if(q.x<0||q.y<0||q.x>=${GW}||q.y>=${GH}) return 0; int l=clamp(int(floor((p.y+.06)/3.6)),0,2); return int(texelFetch(uGrid,ivec2(q.x,q.y+l*${GH}),0).r); }
vec3 edge(vec3 a,vec3 b){ float c=clamp(dot(a,b),-.9999,.9999); return cross(a,b)*(acos(c)/sqrt(1.-c*c)); }
float rectF(vec3 p,vec3 n,vec4 t,vec4 s){ vec3 a,b,c,d; if(t.x<.5){ a=vec3(t.y,s.x,t.w); b=vec3(t.z,s.x,t.w); c=vec3(t.z,s.y,t.w); d=vec3(t.y,s.y,t.w); } else { a=vec3(t.w,s.x,t.y); b=vec3(t.w,s.x,t.z); c=vec3(t.w,s.y,t.z); d=vec3(t.w,s.y,t.y); } a=normalize(a-p); b=normalize(b-p); c=normalize(c-p); d=normalize(d-p); vec3 v=edge(a,b)+edge(b,c)+edge(c,d)+edge(d,a); vec3 m=(a+b+c+d); if(dot(v,m)<0.) v=-v; float f=dot(v,n)/6.2832, k=length(v)/6.2832; return max(f,0.)*.85+max(0.,f*.5+k*.5)*.15; }
vec3 skyAt(vec3 d){ float h=max(d.y,0.); vec3 c=mix(uSky*vec3(1.35,1.18,1.02),uSky*vec3(.55,.75,1.05),pow(h,.45)); if(d.y<0.) c=mix(c,uGnd,smoothstep(0.,-.12,d.y)); float s=max(dot(d,uSunD),0.); return c+uSunC*(pow(s,350.)*2.+pow(s,8.)*.05); }
float cornerAO(vec3 p,vec3 n,vec4 b,vec2 y){ float o=1.; vec3 w=1.-abs(n); 
 o*=1.-.34*w.x*exp(-max(0.,min(p.x-b.x,b.y-p.x)-.1)*3.2); o*=1.-.34*w.z*exp(-max(0.,min(p.z-b.z,b.w-p.z)-.1)*3.2); o*=1.-.36*w.y*exp(-max(0.,p.y-y.x)*3.4); o*=1.-.26*w.y*exp(-max(0.,y.y-p.y)*3.); return o; }
/* światło pośrednie: rozproszone w E, odbite w S */
void ambientAt(vec3 p,vec3 n,vec3 v,float rough,out vec3 E,out vec3 S,out float inside){
 int r=roomOf(p+n*.22); vec3 rf=reflect(-v,n); inside=0.;
 if(r==0){ float up=n.y*.5+.5; E=mix(uGnd*1.3+uSunC*uSunD.y*.055,uSky*3.0,up); vec3 sharp=skyAt(rf),soft=mix(uGnd,uSky,smoothstep(-.4,.5,rf.y)); S=mix(sharp,soft,smoothstep(.1,.7,rough)); return; }
 inside=1.; vec4 b=rd(r,0),h=rd(r,1),a=rd(r,6); float o=cornerAO(p,n,b,h.xy); vec3 lampC=vec3(1.,.95,.86);
 E=a.rgb*o*(.92+.16*n.y); float ty=clamp((p.y-h.x)/(h.y-h.x),0.,1.); E+=lampC*h.z*o*(n.y>0.?mix(.5,1.,n.y):mix(.55,.42,-n.y))*mix(.86,1.1,ty);
 S=a.rgb*.3183*(rf.y<-.2?.55:1.); 
 for(int k=0;k<2;k++){ vec4 t=rd(r,2+k*2),s=rd(r,3+k*2); if(s.z<=0.) continue; E+=uSky*3.1416*rectF(p,n,t,s)*s.z*mix(1.,o,.6);
  float den=t.x<.5?rf.z:rf.x, num=t.w-(t.x<.5?p.z:p.x), q=num/den; if(q>0.){ vec3 h3=p+rf*q; float u=t.x<.5?h3.x:h3.z, e=.03+rough*rough*q*1.1; float m=smoothstep(-e,e,u-t.y)*smoothstep(-e,e,t.z-u)*smoothstep(-e,e,h3.y-s.x)*smoothstep(-e,e,s.y-h3.y); S+=uSky*mix(1.25,.6,smoothstep(0.,1.4,q*.05))*m*s.z*(1.-.35*rough); } }
 if(rf.y>.02&&h.z>0.){ float q=(h.y-p.y)/rf.y; vec3 h3=p+rf*q; if(h3.x>b.x&&h3.x<b.y&&h3.z>b.z&&h3.z<b.w){ vec2 g=vec2(a.w>.5?3.:2.25,a.w>.5?20.:2.1), c=vec2(h3.x-b.x,h3.z-(a.w>.5?8.25-.0:b.z)); if(a.w<.5) c-=.5*vec2(b.y-b.x,b.w-b.z)-floor(.5*vec2(b.y-b.x,b.w-b.z)/g)*g; vec2 l=abs(c-g*floor(c/g+.5)); float e=.02+rough*rough*q*.9; float m=smoothstep(e,-e,l.x-.62)*smoothstep(e,-e,l.y-.11)/(1.+rough*rough*q*3.); S+=lampC*h.z*2.6*m; } }
}`;
/** dołącza nasze światło do materiału standardowego; o: { wall, wood, floor, uv } dopiski w shaderze */
export function lit(m, o = {}) {
  m.envMapIntensity = 0; const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s) => { prev?.call(m, s); Object.assign(s.uniforms, U, o.uniforms); 
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nout vec3 vWp;${o.vHead || ''}`).replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 w4=vec4(transformed,1.);\n#ifdef USE_BATCHING\nw4=batchingMatrix*w4;\n#endif\n#ifdef USE_INSTANCING\nw4=instanceMatrix*w4;\n#endif\nvWp=(modelMatrix*w4).xyz; }`); if (o.vert) s.vertexShader = o.vert(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL}${o.fHead || ''}`).replace('#include <color_fragment>', `#include <color_fragment>\n${o.color || ''}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.rough || ''}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.normal || ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n{ vec3 E,S; float ins; vec3 wn=inverseTransformDirection(normal,viewMatrix), wv=inverseTransformDirection(geometryViewDir,viewMatrix); ambientAt(vWp,wn,wv,material.roughness,E,S,ins); reflectedLight.indirectDiffuse+=E*BRDF_Lambert(material.diffuseColor); float nv=saturate(dot(normal,geometryViewDir)); vec3 F=material.specularColor+(max(vec3(1.-material.roughness),material.specularColor)-material.specularColor)*pow(1.-nv,5.); reflectedLight.indirectSpecular+=S*F*mix(1.,.55,material.roughness); ${o.light || ''} }`); };
  m.customProgramCacheKey = () => (o.key || '') + JSON.stringify(Object.keys(o)) + (m.map ? 1 : 0); return m; }

/* ---------- godzina dnia (6 października, Warszawa, czas letni) ---------- */
export const day = { alt: 0, az: 0, lum: 1 };
export function setTime(sec, focus, clouds = .35) {
  const h = sec / 3600, lat = 52.23 * PI / 180, dec = -5.3 * PI / 180, ha = (h - 12.41) * 15 * PI / 180, sA = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha), alt = Math.asin(sA), az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat)); // az: 0 = południe, + zachód
  const D = U.uSunD.value.set(-Math.sin(az) * Math.cos(alt), Math.sin(alt), Math.cos(az) * Math.cos(alt)); day.alt = alt; day.az = az; const w = ss(-.02, .32, alt), I = 5.4 * ss(-.01, .28, alt) * (1 - clouds * .35), k = ss(-.12, .3, alt);
  sun.color.setRGB(1, lerp(.72, .95, w), lerp(.42, .86, w)); sun.intensity = I; U.uSunC.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(I); U.uSky.value.set(lerp(.62, .60, w), lerp(.62, .70, w), lerp(.72, .85, w)).multiplyScalar(k * (1.05 + clouds * .5)); U.uGnd.value.set(.26, .25, .20).multiplyScalar(k * .9 + I * .05 * Math.max(sA, 0));
  const t = sun.target.position, s = 52 / 2048; t.set(Math.round(focus.x / s / 8) * s * 8, Math.round(focus.y), Math.round(focus.z / s / 8) * s * 8); sun.position.copy(t).addScaledVector(D, 80); sun.target.updateMatrixWorld(); return k; }
/** średnie światło w pomieszczeniach: ile wpada oknami i z lamp, z odbiciami; lamps — czy świecą */
export function rooms(lampsOn) { const S = U.uSky.value; for (const r of ROOMS) { if (r.out) continue; const w = r.x1 - r.x0, d = r.z1 - r.z0, A = 2 * (w * d + w * r.h + d * r.h), flux = r.rects.reduce((k, q) => k + q.area, 0) * 1.7, on = lampsOn(r), alb = .52, g = alb / (1 - alb) / A, L = on ? (r.kind === 'gim' ? 1.5 : r.kind === 'kor' ? 1.0 : 1.35) : 0, lf = L * w * d; let sunIn = 0; for (const q of r.rects) { const n = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] }[q.s], D = U.uSunD.value, c = n[0] * D.x + n[1] * D.z; if (c > 0 && q.pl !== 13.4) sunIn += c * q.area * .8; } const C = U.uSunC.value, e = [S.x, S.y, S.z].map((s, i) => g * (s * flux + lf * [1, .95, .86][i] + sunIn * [C.x, C.y, C.z][i] * [1, .93, .8][i] * .8) + .035);
  r.E = (e[0] + e[1] + e[2]) / 3 + L * .6 + S.y * r.rects.reduce((k, q) => k + q.area, 0) / (w * d) * .8; put(r.q, 6, [...e, r.kind === 'kor' ? 1 : 0]); data[((r.q + 1) * COLS + 1) * 4 + 2] = L; } roomT.needsUpdate = true; }

/* ---------- niebo ---------- */
export const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U, uCl: { value: .35 } }, glslVersion: THREE.GLSL3, vertexShader: 'out vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }',
  fragmentShader: /* glsl */`in vec3 vD; out vec4 o; uniform vec3 uSky,uGnd,uSunC,uSunD; uniform float uT,uCl; float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); } float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*ns(p); p=p*2.03+17.; a*=.5; } return s; }
  void main(){ vec3 d=normalize(vD); float h=max(d.y,0.); vec3 c=mix(uSky*vec3(1.42,1.22,1.04),uSky*vec3(.36,.60,1.02),pow(h,.42)); float s=max(dot(d,uSunD),0.); c+=uSunC*(smoothstep(.99985,.99993,s)*30.+pow(s,900.)*.8+pow(s,40.)*.05+pow(s,6.)*.035);
  if(d.y>.01){ vec2 q=d.xz/(d.y+.12)*1.15+uT*.004; float n=fb(q+fb(q*.7)*.6), m=smoothstep(.62-uCl*.42,.92-uCl*.3,n)*smoothstep(.01,.14,d.y); float l=fb(q+uSunD.xz*.18+3.1); vec3 k=mix(uSky*1.55+uSunC*.20,uSky*.95+uSunC*.04,smoothstep(.35,.75,n*.6+l*.4)); k+=uSunC*pow(s,12.)*.25*(1.-m*.6); c=mix(c,k,m*.92); } if(d.y<0.) c=mix(c,uGnd*1.2,smoothstep(0.,-.1,d.y)); o=vec4(c,1.); }` })); sky.frustumCulled = false; sky.renderOrder = -10;
export { TAU, clamp };
