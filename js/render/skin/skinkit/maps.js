// SkinKit: mapy → tekstury i dopiski shadera (relief, mokra powierzchnia)
import * as THREE from '../../../../vendor/three/three.module.js';
import { clamp } from './defs.js';

/* ---------------- mapy → tekstury ---------------- */
// mapa normalnych z wysokości (zawinięta), siła = bump; RGBA (przestrzeń styczna, OpenGL). Wiersz tekstury to v (rośnie w górę
// ciała), więc normalna w y to spadek wysokości w stronę większego v
function normalData(m) {
  const { res, height: H } = m, s = m.def.bump * res / 48, out = new Uint8Array(res * res * 4);
  for (let y = 0, i = 0; y < res; y++) for (let x = 0; x < res; x++, i++) {
    const hl = H[y * res + (x - 1 + res) % res], hr = H[y * res + (x + 1) % res], hd = H[((y - 1 + res) % res) * res + x], hu = H[((y + 1) % res) * res + x];
    const nx = (hl - hr) * s, ny = (hd - hu) * s, l = Math.hypot(nx, ny, 1);
    out[i * 4] = (nx / l * 0.5 + 0.5) * 255; out[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255; out[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; out[i * 4 + 3] = 255;
  }
  return out;
}
// wysokość (R, 0…1 — relief), szorstkość (G) i metaliczność (B) w jednej teksturze — G i B czyta tak Three.js
function rmData(m) {
  const N = m.res * m.res, out = new Uint8Array(N * 4), H = m.height;
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < N; i++) { if (H[i] < lo) lo = H[i]; if (H[i] > hi) hi = H[i]; }
  const k = hi > lo ? 1 / (hi - lo) : 0;
  for (let i = 0; i < N; i++) { out[i * 4] = k ? (H[i] - lo) * k * 255 : 255; out[i * 4 + 1] = clamp(m.rough[i]) * 255; out[i * 4 + 2] = clamp(m.metal[i]) * 255; out[i * 4 + 3] = 255; }
  return out;
}
// głębokość reliefu [m]: od wierzchu do najgłębszego miejsca mapy wysokości — z wielkości elementów, razy „Bumps”
function reliefDepth(d) {
  if (d.kind === 'skin') return (0.00025 + 0.0014 * d.wrinkles) * d.bump;
  if (d.kind === 'feathers') return d.size * 0.07 * d.bump;
  if (d.kind === 'scales') return d.size * (d.scaleType === 'fish' ? 0.06 : d.scaleType === 'dragon' ? 0.12 : 0.1) * (1 + d.keel * 0.5) * d.bump;
  return 0;
}
// parallax occlusion mapping: przed próbkowaniem map promień patrzenia schodzi w mapę wysokości (R tekstury szorstkości)
// krokami, aż trafi pod powierzchnię; mapy (barwa, normalne, szorstkość, metaliczność) czytane w trafionym miejscu.
// uRelief — głębokość w jednostkach UV mapy (metry / wielkość kafelka); ramka styczna z pochodnych (jak getTangentFrame)
const RELIEF_FN = `
uniform float uRelief;
vec2 reliefUv(vec2 uv0) {
  vec3 N = normalize(vNormal), p = -vViewPosition;
  vec3 q0 = dFdx(p), q1 = dFdy(p); vec2 st0 = dFdx(uv0), st1 = dFdy(uv0);
  vec3 q1p = cross(q1, N), q0p = cross(N, q0);
  vec3 T = q1p * st0.x + q0p * st1.x, B = q1p * st0.y + q0p * st1.y;
  float det = max(dot(T, T), dot(B, B)); float sc = det == 0.0 ? 0.0 : inversesqrt(det); T *= sc; B *= sc;
  vec3 V = normalize(vViewPosition);
  vec3 Vt = vec3(dot(V, T), dot(V, B), dot(V, N));
  vec2 dir = -Vt.xy / max(Vt.z, 0.25) * uRelief;
  const int STEPS = 24;
  float layer = 1.0 / float(STEPS), d = 0.0;
  vec2 uv = uv0, prevUv = uv0, gx = dFdx(uv0), gy = dFdy(uv0);
  float hd = 1.0 - textureGrad(roughnessMap, uv, gx, gy).r, prevHd = hd, prevD = 0.0;
  for (int i = 0; i < STEPS; i++) {
    if (d >= hd) break;
    prevUv = uv; prevD = d; prevHd = hd;
    uv += dir * layer; d += layer;
    hd = 1.0 - textureGrad(roughnessMap, uv, gx, gy).r;
  }
  float a = hd - d, b = prevHd - prevD, w = (a - b) != 0.0 ? a / (a - b) : 0.0;
  return mix(uv, prevUv, clamp(w, 0.0, 1.0));
}`;
// Fragmenty map są tu rozwinięte (inne UV), więc „#include <…>” znika; po każdym zostaje znacznik — kolejne poprawki
// shadera (rany) wstawiają się za nim: afterChunk
const mark = (name) => `\n/* gl:${name} */`;
export const afterChunk = (src, name, add) => { const inc = `#include <${name}>`, at = src.includes(inc) ? inc : mark(name); return src.replace(at, () => at + add); };
function addRelief(m, U) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRelief = U;
    const C = THREE.ShaderChunk;
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', RELIEF_FN + '\nvoid main() {')
      .replace('#include <map_fragment>', 'vec2 rUv = reliefUv(vMapUv);\n' + C.map_fragment.replaceAll('vMapUv', 'rUv'))
      .replace('#include <roughnessmap_fragment>', C.roughnessmap_fragment.replaceAll('vRoughnessMapUv', 'rUv') + mark('roughnessmap_fragment'))
      .replace('#include <metalnessmap_fragment>', C.metalnessmap_fragment.replaceAll('vMetalnessMapUv', 'rUv') + mark('metalnessmap_fragment'))
      .replace('#include <normal_fragment_maps>', C.normal_fragment_maps.replaceAll('vNormalMapUv', 'rUv') + mark('normal_fragment_maps'));
  };
  m.customProgramCacheKey = () => 'skinkit-relief';
}
// mokra powierzchnia: ciemniej, gładziej, cienka warstwa wody (lakier), spłaszczone drobne nierówności
function wetten(m, w) {
  if (!(w > 0)) return;
  m.color.multiplyScalar(1 - 0.38 * w); m.roughness *= 1 - 0.7 * w;
  if (m.isMeshPhysicalMaterial) { m.clearcoat = Math.max(m.clearcoat, 0.95 * w); m.clearcoatRoughness = 0.06; }
  if (m.normalScale) m.normalScale.multiplyScalar(1 - 0.35 * w);
}
function dataTex(data, res, srgb, { nearest = false } = {}) {
  const t = new THREE.DataTexture(data, res, res, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true; return t;
}

export { addRelief, dataTex, normalData, reliefDepth, rmData, wetten };
