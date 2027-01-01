// PlantKit: procedural plants at real scale (metres, y up, the base at the origin) — trees, palms and shrubs grown from
// a seed by species rules (trunk, branch whorls or limbs, twigs), dressed with bark and foliage drawn on canvases (no
// image files), and moved by the wind in the vertex shader (the trunk bends with height, leaves flutter).
//  SPECIES                      what each plant is (botanical name, heights, biomes) — sources in docs/labs/plants.md
//  growPlant(id, { seed, size }) → { bark, leaf: BufferGeometry, height, radius, crown } (merged, one per material)
//  plantMaterials(id, wind)     bark and foliage materials (+ shadow-casting depth materials) sharing the wind uniforms
//  windUniforms()               uWind (strength 0..1.5), uWindDir (xz), uTime, uSeason (0 summer … 1 autumn)
// Every vertex carries aWind = (sway in metres per unit wind, flutter 0..1, phase); the same attribute drives the
// impostors' baking (none) and the shadow pass (same sway), so shadows move with the trees.
import * as THREE from '../../../vendor/three/three.module.js';
import { lcg as rng } from '../../core/rng.js';
import { plantBark } from '../../render/materials/bark.js';
import { translucent } from '../../render/translucency.js';
import { cnv, tex } from './plantkit/canvas.js';
import { SPECIES } from './plantkit/species.js';
import { GROW } from './plantkit/growers.js';
import { leafTexture } from './plantkit/leaves.js';
export { SPECIES, SPECIES_IDS } from './plantkit/species.js';
export { leafTexture } from './plantkit/leaves.js';

export { rng };

// Bark: tileable 256 × 512, u around the stem, v up it.
const _barkTex = {};
// kora gatunku: z MatKit (js/render/materials/bark.js — cechy BARK_DRAW, ten sam wynik co dotąd)
export function barkTexture(kind) {
  kind = kind || 'juniper';   // plants without woody stems (ferns, dwarf shrubs, grass): their few stems take juniper bark
  if (_barkTex[kind]) return _barkTex[kind];
  const b = plantBark(kind), [c, g] = cnv(b.W, b.H);
  g.putImageData(new ImageData(b.rgba, b.W, b.H), 0, 0);
  return (_barkTex[kind] = tex(c, true));
}
// wysokość kory gatunku (szarość) — mapa nierówności materiału; kora bez wysokości — jej barwa jak dotąd
const _barkBump = {};
export function barkBump(kind) {
  kind = kind || 'juniper';
  if (_barkBump[kind]) return _barkBump[kind];
  const b = plantBark(kind); if (!b.height) return barkTexture(kind);
  let lo = Infinity, hi = -Infinity; for (const v of b.height) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const [c, g] = cnv(b.W, b.H), d = g.createImageData(b.W, b.H), k = 255 / Math.max(1e-6, hi - lo);
  for (let i = 0; i < b.height.length; i++) { const v = (b.height[i] - lo) * k; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; }
  g.putImageData(d, 0, 0);
  const t = tex(c, true); t.colorSpace = THREE.NoColorSpace;   // wysokość, nie barwa
  return (_barkBump[kind] = t);
}

// One plant: { bark, leaf: BufferGeometry, height, radius, crown } — size 0.4..1.2 scales a mature height within the species' range
export function growPlant(id, { seed = 1, size = 1, detail = 1 } = {}) {
  const S = SPECIES[id], r = rng(seed * 7919 + id.length * 104729), H = (S.height[0] + (S.height[1] - S.height[0]) * r()) * size;
  const t0 = performance.now(), g = GROW[id](r, H, detail);
  return { bark: g.bark.count ? g.bark.build() : null, leaf: g.leaf.build(), height: g.H, radius: g.R, crown: g.crown, ms: performance.now() - t0 };
}

/* ---------------- materials and wind ---------------- */
export function windUniforms() {
  return { uWind: { value: 0.5 }, uWindDir: { value: new THREE.Vector2(0.8, 0.6) }, uTime: { value: 0 }, uSeason: { value: 0 } };
}
// wind after the instance transform (world space), so instanced trees all bend downwind; gusts travel across the land
const WIND_VERT = /* glsl */`
  vec4 mvPosition = vec4(transformed, 1.0);
  float wsc = 1.0; vec3 ipos = vec3(0.0);
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition; wsc = length(instanceMatrix[0].xyz); ipos = instanceMatrix[3].xyz;
#endif
  {
    vec2 wp = (modelMatrix * vec4(ipos, 1.0)).xz;
    float gust = 0.6 + 0.4 * sin(dot(wp, uWindDir) * 0.035 - uTime * 1.3) * sin(dot(wp, vec2(-uWindDir.y, uWindDir.x)) * 0.02 + uTime * 0.4);
    float sway = aWind.x * wsc * uWind * (gust + 0.25 * sin(uTime * 1.7 + aWind.z * 6.28 + wp.x * 0.1));
    mvPosition.xz += uWindDir * sway;
    mvPosition.y -= 0.15 * sway * sway / max(1.0, aWind.x * 20.0);
    float fl = aWind.y * uWind * 0.06 * wsc;                                  // leaves flutter
    mvPosition.xyz += vec3(sin(uTime * 7.0 + aWind.z * 40.0), sin(uTime * 9.0 + aWind.z * 23.0) * 0.6, cos(uTime * 8.0 + aWind.z * 31.0)) * fl;
  }
  mvPosition = modelViewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;
`;
function addWind(m, wu, leafy, extraFrag = '') {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, wu);
    sh.vertexShader = 'attribute vec3 aWind;\nuniform float uWind, uTime, uSeason; uniform vec2 uWindDir;\nvarying float vPhase;\n' + sh.vertexShader
      .replace('#include <project_vertex>', WIND_VERT + 'vPhase = aWind.z;');
    if (leafy) sh.fragmentShader = 'uniform float uSeason;\nvarying float vPhase;\n' + sh.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);   // foliage: shade by the crown\'s outward normal on both faces')
      .replace('#include <alphatest_fragment>', '  { vec2 tsz = vMapUv * 512.0; float lod = 0.5 * log2(max(dot(dFdx(tsz), dFdx(tsz)), dot(dFdy(tsz), dFdy(tsz)))); diffuseColor.a *= 1.0 + max(0.0, lod) * 0.28; }   // mipmaps thin the cut-out: keep its coverage\n#include <alphatest_fragment>')
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + extraFrag);
  };
  m.customProgramCacheKey = () => 'plant-' + (leafy ? 'leaf' : 'bark') + extraFrag;   // the whole text: birch and bilberry have autumn colours of the same length
}
// autumn: deciduous foliage turns yellow (birch) or russet (oak), each leaf cluster at its own pace
const autumn = (r, g, b) => `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${r}, ${g}, ${b}) * (0.7 + 0.5 * dot(diffuseColor.rgb, vec3(1.0))), smoothstep(vPhase * 0.6, vPhase * 0.6 + 0.4, uSeason));`;
const AUTUMN = {
  hazel: autumn(0.8, 0.66, 0.2), hawthorn: autumn(0.62, 0.3, 0.12), blackthorn: autumn(0.7, 0.55, 0.18),
  blueberry: autumn(0.72, 0.16, 0.12), fern: autumn(0.6, 0.34, 0.14),
  larch: autumn(0.86, 0.62, 0.16), dwarfbirch: autumn(0.8, 0.24, 0.1), baobab: autumn(0.72, 0.6, 0.22), reed: autumn(0.74, 0.6, 0.36),
  birch: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85, 0.66, 0.16) * (0.7 + 0.5 * dot(diffuseColor.rgb, vec3(1.0))), smoothstep(vPhase * 0.6, vPhase * 0.6 + 0.4, uSeason));',
  oak: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.36, 0.14) * (0.7 + 0.5 * dot(diffuseColor.rgb, vec3(1.0))), smoothstep(vPhase * 0.6, vPhase * 0.6 + 0.4, uSeason));',
};
export function plantMaterials(id, wu) {
  const S = SPECIES[id], bt = barkTexture(S.bark), lt = leafTexture(S.leaf);
  const bark = new THREE.MeshStandardMaterial({ map: bt, bumpMap: barkBump(S.bark), bumpScale: 2.0, roughness: 0.92, metalness: 0 });
  const leaf = new THREE.MeshStandardMaterial({ map: lt, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1, metalness: 0, envMapIntensity: 0.7 });
  addWind(bark, wu, false); addWind(leaf, wu, true, S.deciduous ? AUTUMN[id] : '');
  translucent(leaf, { amount: 0.5, tint: [1.1, 1.25, 0.55] });   // liść pod słońce: żółtozielony (js/render/translucency.js)
  const depth = (map, alphaTest) => { const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest }); addWind(dm, wu, false); return dm; };
  return { bark, leaf, barkDepth: depth(null, 0), leafDepth: depth(lt, 0.42) };
}
