// Dzianina bawełniana (melanż) z gumą w pasie, lamówkami i podwójnym ściegiem — na bieliznę Człowieka III (js/models/human/real.js).
// Wzór liczony z miejsca na materiale w pozie spoczynkowej, więc nie ślizga się, gdy ciało się rusza.
//   cottonKnit({ unit, dark, light, band }) → MeshPhysicalMaterial; atrybuty bryły: aRest (vec3, x — w bok, y — w tył, z — w górę),
//   aEdge (vec2: odległość od górnego brzegu i od nogawki) — znormalizowane liczby całkowite, unit: metry na jednostkę zapisu
import * as THREE from '../../../vendor/three/three.module.js';
import { HASH_GLSL } from '../../core/hash.js';

const PARS = /* glsl */`
varying vec3 vRest; varying vec2 vEdge; uniform vec3 knitDark, knitLight, knitBand;
${HASH_GLSL}
float knitN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash13(i + vec3(0.0, 1.0, 0.0)), hash13(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(hash13(i + vec3(0.0, 0.0, 1.0)), hash13(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash13(i + vec3(0.0, 1.0, 1.0)), hash13(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }
float knitH = 0.0;
`;
const COLOR = /* glsl */`
{
  vec3 p = vRest; float ax = abs(p.x), fw = fwidth(p.x) + fwidth(p.y) + fwidth(p.z), far = 1.0 / (1.0 + fw * fw * 3.0e6);   // z daleka ścieg i splot znikają, zamiast migotać
  float belt = 1.0 - smoothstep(0.0325, 0.0335, vEdge.x), hem = (1.0 - smoothstep(0.0085, 0.0095, vEdge.y)) * (1.0 - belt), front = 1.0 - smoothstep(-0.05, -0.03, p.y);
  float seamD = abs(ax - 0.014 - (p.z - 0.095) * 0.42), seam = (1.0 - smoothstep(0.0030, 0.0042, seamD)) * front * (1.0 - belt);
  float st = (1.0 - smoothstep(0.0002, 0.0005, abs(seamD - 0.0026))) * step(-0.35, sin(p.z * 2400.0)) * front * (1.0 - belt);
  st = max(st, max(1.0 - smoothstep(0.0002, 0.0005, abs(vEdge.x - 0.0295)), 1.0 - smoothstep(0.0002, 0.0005, abs(vEdge.y - 0.0078))) * step(-0.35, sin((ax + p.y) * 2300.0))) * far;
  float n = mix(0.5, knitN(p * 900.0) * 0.55 + knitN(p * 2300.0) * 0.45, 1.0 / (1.0 + fw * 700.0));
  vec3 c = mix(knitDark, knitLight, smoothstep(0.3, 0.7, n));
  c = mix(c, knitBand, max(belt, hem * 0.55)); diffuseColor.rgb = mix(c, vec3(0.42), st * 0.55);
  knitH = 0.0006 * max(seam, hem) + 0.0006 * belt + 0.0003 * st + 0.00014 * belt * sin(atan(p.x, p.y) * 760.0) * far + 0.00006 * sin((ax + p.y * 0.8) * 5600.0) * sin(p.z * 4200.0) / (1.0 + fw * fw * 2.0e7);
  knitH /= 1.0 + fw * fw * 6.0e5;
}
`;
const NORMAL = /* glsl */`
{
  vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1);
  vec3 g = sign(det) * (dFdx(knitH) * r1 + dFdy(knitH) * r2) / max(abs(det), 1.0e-12);
  normal = normalize(normal + clamp(g, -0.6, 0.6));
}
`;
export function cottonKnit({ unit = 1 / 32767, dark = '#555759', light = '#949597', band = '#26282c' } = {}) {
  const u = { knitDark: { value: new THREE.Color(dark) }, knitLight: { value: new THREE.Color(light) }, knitBand: { value: new THREE.Color(band) }, knitUnit: { value: unit * 32767 } };
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.92, metalness: 0, sheen: 0.3, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.55, 0.56, 0.58), side: THREE.DoubleSide });
  m.name = 'cotton-knit';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRest; attribute vec2 aEdge; varying vec3 vRest; varying vec2 vEdge; uniform float knitUnit;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = aRest * knitUnit; vEdge = aEdge * knitUnit;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <color_fragment>', '#include <color_fragment>\n' + COLOR)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + NORMAL);
  };
  m.customProgramCacheKey = () => 'gameLabCottonKnit';
  return m;
}
