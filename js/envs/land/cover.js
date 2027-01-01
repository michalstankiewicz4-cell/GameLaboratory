// Pokrycie gruntu pogodą: mokra ziemia, kałuże, śnieg i zaspy (właściciel, 2027-01-01). Ile czego jest, mówi stan środowiska
// (js/envs/conditions.js) na siedmiu wysokościach; tu jest tylko wygląd i rozkład w terenie. Jeden GLSL dla obu rendererów.
// Skąd liczby i co jest założeniem: docs/scene/conditions.md, „Obraz”.
//   coverUniforms()             uniformy pokrycia (wyłączone), wspólne dla terenu, trawy i płaskiego gruntu sceny
//   GLSL_COVER                  cvAt(y) — stan na wysokości; cvDrift(q), cvLift(q, y) — zaspy; cvGround — barwa; cvRough; cvNormal
//   coverMaterial(m, uniforms)  płaski albo falisty grunt z MeshStandardMaterial (także z własną łatką): dokłada pokrycie
//   createCover() → { uniforms, set(stan | null, T | null, wiatr [x, z]), lift(T, x, z), drift } — dla sceny bazowej
//   driftMap(T, dx, dz)         rozkład śniegu na terenie: ile razy więcej niż średnio (Float32Array res × res), wiatr w stronę (dx, dz)
// Zaspa to grunt: lift() podnosi go o tyle samo co na obrazie, więc koła i stopy stoją na niej. Średnia warstwa śniegu gruntu nie
// podnosi (trawa w nią zapada) — inaczej wszystko, co stoi w scenie, zapadałoby się razem ze śniegiem.
import * as THREE from '../../../vendor/three/three.module.js';
import { HASH_GLSL, hash12 } from '../../core/hash.js';
import { BANDS, POND } from '../conditions.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// zmienność grubości śniegu na otwartym terenie (odchylenie / średnia; Liston 2004: tundra 0,40, preria 0,50) i jej rozkład log-normalny
export const DRIFT = { cv: 0.45, reach: 300, most: 2.2, rest: 6 };   // reach — jak daleko pod wiatr szuka się osłony [m] (Winstral i in. 2002); most — najwyżej tyle odchyleń; rest — ile stopni osłony waży tyle, co same nierówności (założenie)
const SLOPE = [0.5, 0.72];   // śnieg trzyma się od 60° (nic) do 44° (wszystko) — te same progi, co śnieg malowany w biomach

let blank = null;
const BLANK = () => blank || (blank = Object.assign(new THREE.DataTexture(new Uint8Array([255]), 1, 1, THREE.RedFormat), { needsUpdate: true }));
export const coverUniforms = () => ({ uCvOn: { value: 0 }, uCv: { value: BANDS.map(() => new THREE.Vector4(0, 0, 0, 0.8)) }, tDrift: { value: BLANK() }, uDrift: { value: new THREE.Vector4(0, 1, 1, 0) } });   // uDrift: jest mapa zasp, bok mapy [m], wiatr w stronę (x, z)

const F = (v) => v.toFixed(4), mixes = BANDS.slice(1).map((b, i) => `v = mix(v, uCv[${i + 1}], clamp((y - ${BANDS[i].toFixed(1)}) / ${(b - BANDS[i]).toFixed(1)}, 0.0, 1.0));`).join(' ');
export const GLSL_COVER = /* glsl */`
${HASH_GLSL}
uniform float uCvOn; uniform vec4 uCv[${BANDS.length}];   // wilgotność 0…1, kałuże 0…1, średnia warstwa śniegu [m], jasność śniegu
uniform sampler2D tDrift; uniform vec4 uDrift;
float cvNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y); }
vec4 cvAt(float y) { vec4 v = uCv[0]; ${mixes} return v; }
// ile razy więcej śniegu niż średnio (q — miejsce na mapie terenu)
float cvDrift(vec2 q) { return uDrift.x > 0.5 ? textureLod(tDrift, q / uDrift.y, 0.0).r : 1.0; }
// drobne zaspy i muldy, wyciągnięte z wiatrem (ok. 20 × 8 m) — mniejsze niż oczko siatki terenu, więc tylko w warstwie i w cieniowaniu
float cvDunes(vec2 q) { return cvNoise(vec2(dot(q, uDrift.zw) * 0.05, dot(q, vec2(-uDrift.w, uDrift.z)) * 0.125) + 2.3); }
float cvLift(vec2 q, float y) { return uCvOn > 0.5 && uDrift.x > 0.5 ? cvAt(y).z * max(0.0, cvDrift(q) - 1.0) : 0.0; }
// barwa gruntu pod pogodą; zwraca: pokrycie śniegiem, kałuża, błyszcząca wilgoć, warstwa śniegu w tym miejscu [m]
//   q — miejsce [m], y — wysokość, up — ile normalna gruntu patrzy w górę, fd — odległość od kamery, stony 0…1 — kamienistość
vec4 cvGround(inout vec3 c, vec2 q, float y, float up, float fd, float stony) {
  vec4 s = cvAt(y), r = vec4(0.0);
  // mokra powierzchnia odbija mniej: część światła wraca od spodu cienkiej warstwy wody (Ångström; Lekner i Dorf 1988), dla każdej barwy osobno
  vec3 a = clamp(c, 0.0, 0.95);
  c = mix(c, 0.4933 * a / (1.0 - 0.4719 * a), s.x); r.z = smoothstep(0.75, 1.0, s.x);
  // kałuże: w zagłębieniach prawie płaskiego gruntu (pełne do 2,5° nachylenia, powyżej 6° żadnych), tym szersze, im więcej stoi wody
  float lie = smoothstep(0.9945, 0.9990, up) * (1.0 - smoothstep(150.0, 500.0, fd));
  if (s.y > 0.0 && lie > 0.0) {
    float m = cvNoise(q * 0.24) * 0.6 + cvNoise(q * 0.77 + 3.7) * 0.3 + cvNoise(q * 2.2 + 7.1) * 0.1;
    float d = mix(0.13, 0.345, s.y) - m;                                   // jak głęboko pod wodą
    r.y = smoothstep(0.0, 0.02, d) * lie;
    c = mix(c, c * mix(vec3(0.85, 0.8, 0.72), vec3(0.34, 0.3, 0.24), smoothstep(0.0, 0.16, d)), r.y);
  }
  // śnieg: najpierw w zagłębieniach, źdźbła i kamienie wystają, póki warstwa ich nie przykryje
  r.w = s.z * cvDrift(q) * (0.6 + 0.8 * cvDunes(q));
  if (r.w > 0.0) {
    float n = mix(0.5, cvNoise(q * 2.1 + 1.9) * 0.6 + cvNoise(q * 6.3) * 0.4, 1.0 - smoothstep(40.0, 250.0, fd));
    r.x = smoothstep(0.0, 0.02, r.w - n * (0.045 + 0.2 * stony * n));
    c = mix(c, s.w * vec3(0.985, 1.0, 1.02), r.x);
  }
  return r;
}
float cvRough(float rough, vec4 s) { rough = mix(rough, min(rough, 0.45), s.z); rough = mix(rough, 0.05, s.y); return mix(rough, 0.8, s.x); }
// normalna (świat): n — z drobną rzeźbą, base — bez niej; śnieg wygładza grunt i sam faluje, kałuża leży poziomo
vec3 cvNormal(vec3 n, vec3 base, vec2 q, float fd, vec4 s) {
  if (s.x > 0.0) {
    float k = 1.0 - smoothstep(30.0, 160.0, fd); vec3 w = base;
    if (k > 0.0) {
      #define CV_WAVES(p) (cvNoise((p) * vec2(0.55, 0.9)) * 0.10 + cvNoise((p) * vec2(2.3, 3.4) + 5.1) * 0.022)
      float h0 = CV_WAVES(q); w = normalize(base + vec3(h0 - CV_WAVES(q + vec2(0.12, 0.0)), 0.0, h0 - CV_WAVES(q + vec2(0.0, 0.12))) / 0.12 * k * smoothstep(0.0, 0.2, s.w));
    }
    float far = 1.0 - smoothstep(200.0, 900.0, fd);
    if (far > 0.0) { float d0 = cvDunes(q); w = normalize(w + vec3(d0 - cvDunes(q + vec2(0.8, 0.0)), 0.0, d0 - cvDunes(q + vec2(0.0, 0.8))) / 0.8 * s.w * far); }
    n = normalize(mix(n, w, s.x * smoothstep(0.0, 0.15, s.w)));
  }
  return normalize(mix(n, vec3(0.0, 1.0, 0.0), s.y));
}
`;

export function coverMaterial(m, uniforms) {
  const own = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) {
    own.call(this, sh, r); Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCvP; varying vec3 vCvN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvCvP = (modelMatrix * vec4(transformed, 1.0)).xyz; vCvN = mat3(modelMatrix) * objectNormal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vCvP; varying vec3 vCvN;\n${GLSL_COVER}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec4 cvS = vec4(0.0); float cvFd = length(cameraPosition - vCvP);
      if (uCvOn > 0.5) cvS = cvGround(diffuseColor.rgb, vCvP.xz, vCvP.y, normalize(vCvN).y, cvFd, 0.0);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (uCvOn > 0.5) roughnessFactor = cvRough(roughnessFactor, cvS);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (uCvOn > 0.5) normal = normalize((viewMatrix * vec4(cvNormal(normalize((vec4(normal, 0.0) * viewMatrix).xyz), normalize(vCvN), vCvP.xz, cvFd, cvS), 0.0)).xyz);`);
  };
  m.customProgramCacheKey = function () { return key.call(this) + '|cover'; };
  return m;
}

/* ---------------- zaspy ---------------- */
// Osłona od wiatru (Winstral i in. 2002): największy kąt w górę na grunt pod wiatr. Gdzie jest dodatni, śnieg się odkłada, na
// wystawionych grzbietach zostaje go mniej. Do tego zwykłe nierówności pola, wyciągnięte z wiatrem. Całość sprowadzona do rozkładu
// log-normalnego o średniej 1 i zmienności DRIFT.cv, a na stromych ścianach śniegu nie ma.
export function driftMap(T, dx = 1, dz = 0) {
  const N = T.res, M = N * N, cell = T.cell, h = T.h, wrap = T.wrap, l = Math.hypot(dx, dz) || 1, ux = -dx / l, uz = -dz / l;   // (ux, uz) — pod wiatr
  const id = (i, j) => (wrap ? ((j % N + N) % N) * N + (i % N + N) % N : clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1));
  const at = (a, x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; return (a[id(i, j)] * (1 - u) + a[id(i + 1, j)] * u) * (1 - v) + (a[id(i, j + 1)] * (1 - u) + a[id(i + 1, j + 1)] * u) * v; };
  const H = Float32Array.from(h, (v) => Math.max(0, v)), steps = []; for (let d = 1; d * cell <= Math.max(DRIFT.reach, 2 * cell); d = Math.ceil(d * 1.6)) steps.push(d);
  // nierówności: szum na siatce co 3 komórki (mapa zawijana — siatka domknięta), uśredniony wzdłuż wiatru
  const G = Math.max(2, Math.round(N / 3)), noise = Float32Array.from({ length: M }, (_, k) => {
    const x = (k % N) * G / N, y = Math.floor(k / N) * G / N, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, r) => hash12(p % G, r % G);
    return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b;
  });
  const raw = new Float32Array(M), hold = new Float32Array(M); let n = 0, sum = 0, sq = 0;
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    let t = -Infinity; for (const d of steps) t = Math.max(t, (at(H, i + ux * d, j + uz * d) - H[k]) / (d * cell));
    let e = 0; for (let d = -3; d <= 3; d++) e += at(noise, i + ux * d, j + uz * d);
    raw[k] = Math.atan(t) * 180 / Math.PI / DRIFT.rest + (e / 7 - 0.5) / 0.15;
    const sx = (H[id(i + 1, j)] - H[id(i - 1, j)]) / (2 * cell), sz = (H[id(i, j + 1)] - H[id(i, j - 1)]) / (2 * cell); hold[k] = smooth(SLOPE[0], SLOPE[1], 1 / Math.sqrt(1 + sx * sx + sz * sz));
    if (h[k] > 0) { n++; sum += raw[k]; sq += raw[k] * raw[k]; }
  }
  const mean = n ? sum / n : 0, sd = n ? Math.sqrt(Math.max(1e-9, sq / n - mean * mean)) : 1, s2 = Math.log(1 + DRIFT.cv ** 2), s = Math.sqrt(s2), out = new Float32Array(M);
  for (let k = 0; k < M; k++) out[k] = h[k] > 0 ? Math.exp(s * clamp((raw[k] - mean) / sd, -DRIFT.most, DRIFT.most) - s2 / 2) * hold[k] : 1;
  return out;
}

export function createCover() {
  const uniforms = coverUniforms(); let K = null, map = null, tex = null, from = null;
  const drop = () => { if (tex) tex.dispose(); tex = map = from = null; uniforms.tDrift.value = BLANK(); uniforms.uDrift.value.x = 0; };
  return {
    uniforms, get drift() { return map; },
    // co klatkę: liczby ze stanu; mapa zasp powstaje przy pierwszym śniegu na danym lądzie i zostaje (zaspy usypał wiatr z tamtej chwili)
    set(cond, T, wind) {
      K = cond; uniforms.uCvOn.value = K ? 1 : 0; if (from && (from !== T || !K)) drop(); if (!K) return;
      if (wind && !map) { const l = Math.hypot(wind[0], wind[1]) || 1; uniforms.uDrift.value.z = wind[0] / l; uniforms.uDrift.value.w = wind[1] / l; }
      let snow = 0; K.bands.forEach((b, i) => { uniforms.uCv.value[i].set(b.wet, b.pool / POND, b.snow / 100, b.albedo); snow = Math.max(snow, b.snow); });
      if (!T || map || snow < 0.5) return;
      map = driftMap(T, wind ? wind[0] : 1, wind ? wind[1] : 0); from = T;
      const N = T.res; tex = new THREE.DataTexture(Uint16Array.from(map, (v) => THREE.DataUtils.toHalfFloat(v)), N, N, THREE.RedFormat, THREE.HalfFloatType);
      tex.wrapS = tex.wrapT = T.wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
      uniforms.tDrift.value = tex; uniforms.uDrift.value.x = 1; uniforms.uDrift.value.y = T.size;
    },
    // o ile zaspa podnosi grunt w miejscu mapy [m] — to samo liczy cvLift w shaderze
    lift(T, x, z, y) {
      if (!K || !map || from !== T) return 0; const snow = K.at(y).snow / 100; if (snow <= 0) return 0;
      const N = T.res, fx = x / T.cell - 0.5, fz = z / T.cell - 0.5, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, c = (a) => (T.wrap ? (a % N + N) % N : clamp(a, 0, N - 1)), q = (a, b) => map[c(b) * N + c(a)];
      return snow * Math.max(0, (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v - 1);
    },
    dispose: drop,
  };
}
