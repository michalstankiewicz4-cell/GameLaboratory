/* Osocze w skali białek: 1 jednostka = 1 nm. Kształty z prawdziwych struktur (dane/bialka.bin), liczba sztuk z prawdziwych stężeń,
   ruch to same ruchy Browna: przesunięcia i obroty z prawdziwych współczynników dyfuzji, zwolnione 100 milionów razy. */
import { SPIS } from './bialka-dane.js';
export const BOK = 160, WOL = 1e8;                                                           /* bok sześcianu, który się powtarza, i zwolnienie */
/* stężenia: albumina 42 g/l, IgG 11 g/l, fibrynogen 3 g/l; masy w kDa; dyfuzja w µm²/s w wodzie, promień do obrotów w nm */
const RODZ = [['alb', 42, 66.5, 61, 3.5], ['igg', 11, 146, 38, 5.4], ['fib', 3, 340, 23, 14]].map(([n, g, m, D, r]) => ({ n, D, r, ile: Math.round(g / (m * 1e3) * 6.022e23 / 1e24 * BOK ** 3), k: SPIS[n].k }));
export const ILE = RODZ.map((r) => r.ile);
const LEP = .77, TAU = .35;                                                                      /* osocze jest gęstsze od wody; TAU wygładza drgania, daleki ruch zostaje ten sam */
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const obrot = (Q, i, x, y, z) => { const a = Q[i], b = Q[i + 1], c = Q[i + 2], w = Q[i + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); return [x + w * tx + b * tz - c * ty, y + w * ty + c * tx - a * tz, z + w * tz + a * ty - b * tx]; };

export function osocze(poz) {
  let zi = 20261228; const los = () => { zi = (zi + 0x6D2B79F5) | 0; let t = Math.imul(zi ^ (zi >>> 15), 1 | zi); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, ga = () => Math.sqrt(-2 * Math.log(los() + 1e-12)) * Math.cos(6.2831853 * los());
  const N = ILE[0] + ILE[1] + ILE[2], P = new Float32Array(N * 3), Q = new Float32Array(N * 4), V = new Float32Array(N * 3), O = new Float32Array(N * 3), T = new Uint8Array(N); let i = 0; for (let t = 2; t >= 0; t--) for (let k = 0; k < ILE[t]; k++) T[i++] = t;
  const KN = []; for (let a = 0; a < N; a++) KN.push(RODZ[T[a]].k.length); const M = KN.reduce((a, b) => a + b, 0), KW = new Int32Array(M), KI = new Uint8Array(M), KP = new Float32Array(M * 3), KR = new Float32Array(M); { let m = 0; for (let a = 0; a < N; a++) for (let b = 0; b < KN[a]; b++) { KW[m] = a; KI[m] = b; KR[m++] = RODZ[T[a]].k[b][3]; } }
  const zaw = (d) => d - BOK * Math.round(d / BOK), kam = [0, 0, 0];
  for (let a = 0; a < N; a++) { for (let k = 0; k < 3; k++) P[a * 3 + k] = (los() - .5) * BOK; const q = [ga(), ga(), ga(), ga()], l = Math.hypot(...q); for (let k = 0; k < 4; k++) Q[a * 4 + k] = q[k] / l; }
  /* na początek po jednym białku każdego rodzaju stoi przodem do kamery, a w linii wzroku nic ich nie zasłania */
  const BOH = []; { const os = (x, y, z, k) => [x * Math.sin(k / 2), y * Math.sin(k / 2), z * Math.sin(k / 2), Math.cos(k / 2)]; for (const [t, [x, y, z], ro] of poz) { const a = T.indexOf(t), q = qm(os(0, 0, 1, ro), qm(os(1, 0, 0, -.16), os(0, 1, 0, .22))); P.set([x, y, z], a * 3); Q.set(q, a * 4); BOH.push(a); }
    for (let a = 0; a < N; a++) { if (BOH.includes(a)) continue; for (let pr = 0; pr < 40; pr++) { const x = P[a * 3], y = P[a * 3 + 1], z = P[a * 3 + 2]; let zle = Math.hypot(x, y, z) < 17; for (const b of BOH) { const L = b === BOH[2] ? 23 : 0, d = -P[b * 3 + 2], ro = poz[2][2]; for (let s = -1; s <= 1; s += .25) { const bx = P[b * 3] + Math.cos(ro) * L * s, by = P[b * 3 + 1] + Math.sin(ro) * L * s, dz = -z; if (dz < 4 || dz > d + 7) continue; const f = dz / d; if (Math.hypot(x - bx * f, y - by * f) < (T[a] ? 11 : 7.5) + (L ? 1 : 4)) zle = true; } } if (!zle) break; for (let k = 0; k < 3; k++) P[a * 3 + k] = (los() - .5) * BOK; } } }
  const H = 6.4, G = Math.floor(BOK / H), gl = new Int32Array(G * G * G), na = new Int32Array(M), ko = (v) => { let c = Math.floor((v / BOK + .5) * G) % G; return c < 0 ? c + G : c; };
  const PX = new Float32Array(N * 3), PO = new Float32Array(N * 3), PC = new Uint8Array(N);
  function zderz() {
    gl.fill(-1); PX.fill(0); PO.fill(0); PC.fill(0); for (let m = 0; m < M; m++) { const a = KW[m], k = RODZ[T[a]].k[KI[m]], v = obrot(Q, a * 4, k[0], k[1], k[2]); KP[m * 3] = v[0]; KP[m * 3 + 1] = v[1]; KP[m * 3 + 2] = v[2]; const c = ko(P[a * 3] + v[0]) + G * (ko(P[a * 3 + 1] + v[1]) + G * ko(P[a * 3 + 2] + v[2])); na[m] = gl[c]; gl[c] = m; }
    for (let m = 0; m < M; m++) { const a = KW[m], x = P[a * 3] + KP[m * 3], y = P[a * 3 + 1] + KP[m * 3 + 1], z = P[a * 3 + 2] + KP[m * 3 + 2], cx = ko(x), cy = ko(y), cz = ko(z);
      for (let q = 0; q < 27; q++) { const c = (cx + q % 3 - 1 + G) % G + G * ((cy + ((q / 3) | 0) % 3 - 1 + G) % G + G * ((cz + ((q / 9) | 0) - 1 + G) % G)); for (let n = gl[c]; n >= 0; n = na[n]) { const b = KW[n]; if (n <= m || a === b) continue; const dx = zaw(x - P[b * 3] - KP[n * 3]), dy = zaw(y - P[b * 3 + 1] - KP[n * 3 + 1]), dz = zaw(z - P[b * 3 + 2] - KP[n * 3 + 2]), r = KR[m] + KR[n], d2 = dx * dx + dy * dy + dz * dz; if (d2 >= r * r || d2 < 1e-6) continue; const d = Math.sqrt(d2), s = (r - d) / d * .5, fx = dx * s, fy = dy * s, fz = dz * s; pchnij(a, m, fx, fy, fz); pchnij(b, n, -fx, -fy, -fz); } } }
    for (let a = 0; a < N; a++) { if (!PC[a]) continue; const s = .22 / Math.sqrt(PC[a]); for (let k = 0; k < 3; k++) P[a * 3 + k] += PX[a * 3 + k] * s; obroc(a, PO[a * 3] * s, PO[a * 3 + 1] * s, PO[a * 3 + 2] * s); }
  }
  function pchnij(a, m, x, y, z) { const i3 = a * 3, k = m * 3, r = T[a] === 2 ? 130 : T[a] ? 22 : 9; PX[i3] += x; PX[i3 + 1] += y; PX[i3 + 2] += z; PO[i3] += (KP[k + 1] * z - KP[k + 2] * y) / r; PO[i3 + 1] += (KP[k + 2] * x - KP[k] * z) / r; PO[i3 + 2] += (KP[k] * y - KP[k + 1] * x) / r; if (PC[a] < 250) PC[a]++; }
  function obroc(a, x, y, z) { const w = qm([x * .5, y * .5, z * .5, 1], [Q[a * 4], Q[a * 4 + 1], Q[a * 4 + 2], Q[a * 4 + 3]]), l = 1 / Math.hypot(...w); for (let k = 0; k < 4; k++) Q[a * 4 + k] = w[k] * l; }
  const RU = RODZ.map((r) => ({ d: Math.sqrt(2 * r.D * 1e6 / WOL * LEP), o: Math.sqrt(2 * 4.28e-21 / (8 * Math.PI * 1.2e-3 * (r.r * 1e-9) ** 3) / WOL) }));
  function krok(dt) { if (dt <= 0) return; const t = 1 - Math.exp(-dt / TAU), s = Math.sqrt(dt) / TAU; for (let a = 0; a < N; a++) { const r = RU[T[a]], i3 = a * 3; for (let k = 0; k < 3; k++) { V[i3 + k] += -V[i3 + k] * t + r.d * s * ga(); O[i3 + k] += -O[i3 + k] * t + r.o * s * ga(); P[i3 + k] += V[i3 + k] * dt; } obroc(a, O[i3] * dt, O[i3 + 1] * dt, O[i3 + 2] * dt);
      /* przed samą kamerą jest wolne miejsce */ const x = zaw(P[i3] - kam[0]), y = zaw(P[i3 + 1] - kam[1]), z = zaw(P[i3 + 2] - kam[2]), d = Math.hypot(x, y, z), R = T[a] === 2 ? 26 : 15; if (d < R && d > .01) { const w = Math.min((R - d) * .08, .25) / d; P[i3] += x * w; P[i3 + 1] += y * w; P[i3 + 2] += z * w; } }
    zderz(); }
  for (let k = 0; k < 14; k++) { const z = BOH.map((a) => [...P.subarray(a * 3, a * 3 + 3), ...Q.subarray(a * 4, a * 4 + 4)]); zderz(); BOH.forEach((a, j) => { P.set(z[j].slice(0, 3), a * 3); Q.set(z[j].slice(3), a * 4); }); }
  return { N, P, Q, T, kam, krok, zaw, BOH };
}

const TLO = `
float h31(vec3 p){ p=fract(p*vec3(.1031,.11369,.13787)); p+=dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }
float sz(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
/* osocze: złocisty, przejrzysty płyn, jaśniejszy od strony światła */
vec3 tlo(vec3 d){ vec3 q=d*vec3(1.5,4.2,3.)+vec3(uT*.012,0.,uT*.007); float a=sz(q+1.7*vec3(sz(q*.8+4.),sz(q*.8+9.),0.)),b=sz(q*2.3+3.); float l=.5+.5*dot(d,uL); vec3 c=mix(vec3(.105,.040,.006),vec3(.60,.315,.060),smoothstep(.22,1.05,l*.66+a*.42+b*.12)); return c+vec3(1.,.66,.26)*pow(l,7.)*.62; }
`;
const V_B = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec2 aA; layout(location=2) in vec3 aN; layout(location=3) in vec4 i0; layout(location=4) in vec4 i1;
uniform mat4 uVP; uniform float uS; out vec3 vP,vN,vO; out vec2 vA; flat out float vR;
vec3 ob(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
void main(){ vP=i0.xyz+ob(i1,aP*uS); vN=ob(i1,aN); vO=aP*uS; vA=aA; vR=i0.w; gl_Position=uVP*vec4(vP,1.); }`;
const F_B = `#version 300 es
precision highp float; uniform vec3 uL; uniform float uT; uniform vec3 uK1,uK2,uK3; in vec3 vP,vN,vO; in vec2 vA; flat in float vR; out vec4 o;` + TLO + `
void main(){ float d=length(vP); vec3 V=-vP/d,N=normalize(vN); float nv=max(dot(N,V),0.),nl=dot(N,uL),ao=vA.y; vec3 alb=vA.x<.5?mix(uK1,uK2,vA.x*2.):mix(uK2,uK3,vA.x*2.-1.); alb*=.90+.20*vR;
  float w=max((nl+.40)/1.40,0.); vec3 c=alb*(vec3(1.62,1.40,1.08)*w*w*mix(.45,1.,ao)+mix(vec3(.20,.10,.04),vec3(.52,.38,.24),.5+.5*dot(N,uL))*ao*ao*.85);
  c+=alb*vec3(1.,.72,.40)*pow(max(dot(-V,uL)*.5+.5,0.),3.)*pow(1.-nv,1.6)*.75*ao; c+=vec3(1.,.90,.72)*(.16*pow(max(dot(N,normalize(uL+V)),0.),34.)+.30*pow(1.-nv,4.)*(.4+.6*w))*ao;
  float m=1.-exp(-pow(max(d-22.,0.)/50.,1.8)); m=max(m,smoothstep(62.,79.,d)); o=vec4(mix(c,tlo(-V),m),mix(d,400.,smoothstep(76.,79.5,d))); }`;
const F_T = `#version 300 es
precision highp float; in vec2 v; uniform mat3 uK; uniform vec2 uTan; uniform vec3 uL; uniform float uT; out vec4 o;` + TLO + `void main(){ o=vec4(tlo(normalize(uK*vec3((v*2.-1.)*uTan,-1.))),400.); }`;
/* barwy umowne (białka są mniejsze od fali światła, więc koloru nie mają): albumina złota, przeciwciało niebieskie, fibrynogen różowy */
const BAR = [[[.84, .44, .07], [.92, .58, .15], [.95, .71, .32]], [[.06, .26, .52], [.14, .42, .62], [.36, .68, .80]], [[.62, .14, .30], [.80, .28, .36], [.90, .50, .50]]];
const PRO = [[34, 62], [40, 66], [52, 74]];

/* rysowanie; g — narzędzia z obraz.js */
export function rysownik(g, bufor) {
  const { gl, prog, gotowy, uzyj, ust, V_P } = g, PB = prog(V_B, F_B), PT = prog(V_P, F_T); gotowy(PB); gotowy(PT); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, bufor, gl.STATIC_DRAW); const ib = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, bufor, gl.STATIC_DRAW);
  const LI = RODZ.map((r) => SPIS[r.n].l.map((l) => { const vao = gl.createVertexArray(), b = gl.createBuffer(), mx = r.ile + 8; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); [[3, gl.SHORT, 0], [2, gl.UNSIGNED_BYTE, 6], [3, gl.BYTE, 8]].forEach(([n, ty, of], k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, ty, true, 12, l.v + of); }); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, mx * 32, gl.DYNAMIC_DRAW); for (let k = 0; k < 2; k++) { gl.enableVertexAttribArray(3 + k); gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(3 + k, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindVertexArray(null); return { ...l, vao, b, d: new Float32Array(mx * 8), ile: 0 }; }));
  return { licz: () => LI.map((a) => a.map((l) => l.ile)), rysuj(K, S, PUS) {
    const U = { uVP: K.vp, uL: K.sw, uT: K.t, uK: K.k3, uTan: K.tan }, vp = K.vp; uzyj(PT); ust(U); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(PUS); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    for (const a of LI) for (const l of a) l.ile = 0; for (let a = 0; a < S.N; a++) { const x = S.zaw(S.P[a * 3] - S.kam[0]), y = S.zaw(S.P[a * 3 + 1] - S.kam[1]), z = S.zaw(S.P[a * 3 + 2] - S.kam[2]), t = S.T[a], r = t === 2 ? 24 : t ? 8.5 : 5.4, w = vp[3] * x + vp[7] * y + vp[11] * z; if (w < -r || x * x + y * y + z * z > (80 + r) ** 2) continue; if (Math.abs(vp[0] * x + vp[4] * y + vp[8] * z) > w + r * K.sx2 || Math.abs(vp[1] * x + vp[5] * y + vp[9] * z) > w + r * K.sy2) continue;
      const l = LI[t][w < PRO[t][0] * K.bl ? 0 : w < PRO[t][1] * K.bl ? 1 : 2], p = l.ile++ * 8; l.d[p] = x; l.d[p + 1] = y; l.d[p + 2] = z; l.d[p + 3] = (a * .61803) % 1; for (let k = 0; k < 4; k++) l.d[p + 4 + k] = S.Q[a * 4 + k]; }
    uzyj(PB); ust(U); LI.forEach((A, t) => { ust({ uK1: BAR[t][0], uK2: BAR[t][1], uK3: BAR[t][2] }); for (const l of A) if (l.ile) { ust({ uS: l.s }); gl.bindBuffer(gl.ARRAY_BUFFER, l.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, l.d, 0, l.ile * 8); gl.bindVertexArray(l.vao); gl.drawElementsInstanced(gl.TRIANGLES, l.ni, gl.UNSIGNED_SHORT, l.i, l.ile); } }); gl.bindVertexArray(null); } };
}
