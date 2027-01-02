// Dym i para wulkanu (właściciel, 2027-01-02): smuga gazu z krateru niesiona wiatrem i para tam, gdzie lawa wpada do morza. Kłęby jako
// billboardy; gdzie są i jak urosły, mówi wzór na smugę w wietrze (Briggs): wznoszą się tym wyżej, im więcej ciepła i słabszy wiatr,
// a grubieją proporcjonalnie do wzniesienia. Liczby i założenia: docs/labs/land.md, „Volcano”.
// createPlume(scene, { uniforms — słońce, niebo i mgła sceny }) →
//   { set([{ at: [x, y, z], r — promień u wylotu [m], heat [MW], ash 0…1, glow 0…1 — żar pod spodem, life [s], puffs }]), update(t, camera, wiatr [x, z] m/s), count, dispose() }
// plumeAt({ heat, r }, wiatr m/s, t) → { x, y, r } — środek smugi t sekund po wylocie (dla testów i gier)
import * as THREE from '../../../../vendor/three/three.module.js';

const B = 0.6, STABLE = 1.2e-4;   // rozszerzanie się smugi (promień = 0,6 · wzniesienie); równowaga atmosfery [1/s²] (założenie: lekko stała)
const buoyancy = (MW) => 9 * MW;   // m⁴/s³ na MW: g·Q / (π·ρ·c·T)
const LEAST = 1.5;                 // m/s — przy słabszym wietrze liczymy z takim: i tak coś ją niesie (założenie)
export function plumeAt({ heat = 300, r = 20 }, wind = 6, t = 60) {
  const u = Math.max(LEAST, wind), F = buoyancy(heat), m = (r / B) ** 3, rise = Math.cbrt(m + 3 * F * t * t / (2 * B * B * u)) - r / B, top = 2.6 * Math.cbrt(F / (u * STABLE));
  const y = top > 0 ? rise / (1 + (rise / top) ** 4) ** 0.25 : 0; return { x: u * t, y, r: r + B * y + 0.06 * u * t };   // 0,06 — rozmycie przez zwykłą turbulencję (założenie)
}

const VERT = /* glsl */`
uniform float uPT; uniform vec2 uPWind;
attribute vec4 aPuff; attribute vec4 aFrom; attribute vec4 aHow;   // faza, życie [s], dwie liczby losowe; wylot i jego promień; ciepło [m⁴/s³], popiół, żar, -
varying vec2 vUvP; varying vec4 vP; varying vec3 vPw; varying vec3 vPc; varying float vAsh;
void main() {
  float t = fract(uPT / aPuff.y + aPuff.x) * aPuff.y, k = t / aPuff.y, u = max(${LEAST.toFixed(1)}, length(uPWind)); vec2 d = length(uPWind) > 0.01 ? uPWind / length(uPWind) : vec2(1.0, 0.0);
  float r0 = aFrom.w / ${B.toFixed(1)}, rise = pow(r0 * r0 * r0 + 1.5 * aHow.x * t * t / (${(B * B).toFixed(2)} * u), 1.0 / 3.0) - r0, top = 2.6 * pow(aHow.x / (u * ${STABLE}), 1.0 / 3.0), y = rise / pow(1.0 + pow(rise / max(top, 1.0), 4.0), 0.25);
  float r = aFrom.w + ${B.toFixed(1)} * y + 0.06 * u * t;
  vec2 o = vec2(aPuff.z, aPuff.w) * 2.0 - 1.0; vec3 c = aFrom.xyz + vec3(d.x * u * t, y, d.y * u * t) + (vec3(-d.y, 0.0, d.x) * o.x + vec3(0.0, 1.0, 0.0) * o.y) * r * 0.55;
  float size = r * (0.75 + 0.5 * aPuff.z); vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float a = aPuff.w * 6.283 + k * (aPuff.z - 0.5) * 2.5; vec2 q = vec2(position.x * cos(a) - position.y * sin(a), position.x * sin(a) + position.y * cos(a)) * 2.0;
  vPw = c + (R * position.x + U * position.y) * 2.0 * size; vPc = R * q.x + U * q.y; vUvP = position.xy * 2.0; vP = vec4(k, aPuff.z, y / max(aFrom.w, 1.0), aHow.z); vAsh = aHow.y;
  // grunt zasłania: kłąb cały rysowany w głębokości swojego środka
  gl_Position = projectionMatrix * viewMatrix * vec4(c + (R * q.x + U * q.y) * size, 1.0);
}`;
const FRAG = /* glsl */`
uniform vec3 uSun, uSunCol, uFogCol, uSkyZen, uSkyHor; uniform float uFogDen, uFogFar; uniform sampler2D tFoam; uniform float uPT;
varying vec2 vUvP; varying vec4 vP; varying vec3 vPw; varying vec3 vPc; varying float vAsh;
void main() {
  vec2 p = vUvP; float d = length(p); if (d > 1.0) discard;
  float n = texture2D(tFoam, p * 0.21 + vP.y * 7.0 + uPT * 0.004).r * 0.6 + texture2D(tFoam, p * 0.53 + vP.y * 3.0 - uPT * 0.007).r * 0.4;
  float body = 1.0 - smoothstep(0.25, 1.0, d + (n - 0.5) * 0.9); if (body < 0.01) discard;
  // gęstość spada, gdy smuga się rozszerza; para powoli znika
  float dens = (0.55 + 0.35 * vAsh) / (1.0 + 0.10 * vP.z) * smoothstep(0.0, 0.05, vP.x) * (1.0 - smoothstep(0.55, 1.0, vP.x)), a = body * dens;
  // światło: kłąb jak kula z nierówną powierzchnią, słońce prześwieca przez brzegi
  vec3 N = normalize(vPc + normalize(cameraPosition - vPw) * sqrt(max(0.0, 1.0 - d * d)) + (n - 0.5) * 0.8), L = normalize(uSun), V = normalize(vPw - cameraPosition);
  float sun = max(0.0, dot(N, L)) * 0.7 + 0.3, thru = pow(max(0.0, dot(V, L)), 6.0) * (1.0 - body) * 1.5, up = 0.5 + 0.5 * N.y, sunUp = smoothstep(-0.05, 0.1, L.y);
  vec3 alb = mix(vec3(0.9, 0.9, 0.91), vec3(0.2, 0.18, 0.165), vAsh);
  vec3 col = alb * (uSunCol * (sun + thru) * 0.62 * sunUp + mix(uSkyHor * 0.45, uSkyZen * 0.35 + uSkyHor * 0.45, up) * 0.9);
  col += vec3(1.0, 0.22, 0.03) * vP.w * exp(-vP.z * 0.9) * (1.0 - 0.5 * up) * 0.16;   // żar krateru od spodu
  float dist = length(vPw - cameraPosition), fog = uFogDen > 0.0 ? 1.0 - exp(-pow(dist * uFogDen, 2.0)) : smoothstep(uFogFar * 0.25, uFogFar, dist);
  gl_FragColor = vec4(mix(col, uFogCol, fog), a);
}`;

export function createPlume(scene, { uniforms }) {
  const U = { ...uniforms, uPT: { value: 0 }, uPWind: { value: new THREE.Vector2(5, 0) } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false });
  let mesh = null, src = [], list = [], sortT = 0, key = '';
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  function build() {
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null; } list = [];
    src.forEach((s, j) => { for (let i = 0; i < s.puffs; i++) list.push({ s, p: [(i + 0.5 * rnd(i, j)) / s.puffs, s.life, rnd(i, j + 1), rnd(i, j + 2)], d: 0 }); });
    if (!list.length) return; const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = list.length;
    for (const k of ['aPuff', 'aFrom', 'aHow']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
    mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.castShadow = mesh.receiveShadow = false; mesh.name = 'volcano plume'; scene.add(mesh); sortT = 0;
  }
  return {
    get count() { return list.length; },
    set(a) { const k = JSON.stringify(a.map((s) => [s.at.map((v) => Math.round(v)), s.r, s.heat, s.ash, s.glow, s.life, s.puffs])); if (k === key) return; key = k; src = a.map((s) => ({ ash: 0, glow: 0, life: 240, puffs: 300, ...s })); build(); },
    update(t, camera, wind) {
      U.uPT.value = t; const w = Math.hypot(wind[0], wind[1]); U.uPWind.value.set(wind[0], wind[1]); if (!mesh || (sortT -= 1) > 0) return; sortT = 12;
      // od najdalszych: kłęby są przezroczyste
      const ux = w > 0.01 ? wind[0] / w : 1, uz = w > 0.01 ? wind[1] / w : 0, c = camera.position;
      for (const o of list) { const e = plumeAt(o.s, w, (t / o.p[1] + o.p[0]) % 1 * o.p[1]); o.d = (o.s.at[0] + ux * e.x - c.x) ** 2 + (o.s.at[1] + e.y - c.y) ** 2 + (o.s.at[2] + uz * e.x - c.z) ** 2; }
      list.sort((a, b) => b.d - a.d); const A = mesh.geometry.attributes;
      list.forEach((o, i) => { A.aPuff.array.set(o.p, i * 4); A.aFrom.array.set([...o.s.at, o.s.r], i * 4); A.aHow.array.set([buoyancy(o.s.heat), o.s.ash, o.s.glow, 0], i * 4); }); for (const k of ['aPuff', 'aFrom', 'aHow']) A[k].needsUpdate = true;
    },
    set visible(v) { if (mesh) mesh.visible = !!v; },
    dispose() { if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null; } mat.dispose(); src = []; list = []; },
  };
}
