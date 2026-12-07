// StructKit materials (PBR) for offshore and waterside structures. The large surfaces — painted plating, decks, concrete,
// quarry rock, steel piles — come from MatKit (js/render/materials/matkit.js: the materials lab's generator; seamless
// maps, wear, dirt, rust; 2026-11-30, before: one grime texture), the structure gets metre UVs from metricUV
// (js/render/materials/metric-uv.js, StructKit's build). Small parts (lamps, rope, glass, fenders) stay plain colours.
// "leg" paints itself by world height: marine growth in the splash zone and below, the leg colour above — it stays
// right while the legs are jacked up and down. Materials are shared between builds (generating maps takes time).
import * as THREE from '../../../vendor/three/three.module.js';
import { makeMaterial } from '../../render/materials/matkit.js';

const HEX = (c) => '#' + c.toString(16).padStart(6, '0');
// MatKit descriptions of the large surfaces (the materials lab can show and save any of them)
export const STRUCT_MATKIT = {
  hull: (c) => ({ kind: 'paint', color: HEX(c), color2: '#5a5f63', tile: 3, roughness: 0.55, metalness: 0.3, wear: 0.25, dirt: 0.3, rust: 0.2, seed: 11 }),
  deck: () => ({ kind: 'plate', color: '#5f6566', color2: '#3d4246', tile: 2, roughness: 0.85, metalness: 0.2, panels: 2, rivets: 1, wear: 0.25, dirt: 0.35, seed: 12 }),
  white: () => ({ kind: 'paint', color: '#e6e5df', color2: '#b6b3aa', tile: 3, roughness: 0.55, metalness: 0.1, wear: 0.15, dirt: 0.25, rust: 0.1, seed: 13 }),
  yellow: (c) => ({ kind: 'paint', color: HEX(c), color2: '#8a6a1a', tile: 2, roughness: 0.5, metalness: 0.2, wear: 0.2, dirt: 0.25, rust: 0.15, seed: 14 }),
  silo: () => ({ kind: 'paint', color: '#d8d5cc', color2: '#a9a59a', tile: 3, roughness: 0.5, metalness: 0.2, wear: 0.15, dirt: 0.3, rust: 0.1, seed: 15 }),
  concrete: () => ({ kind: 'concrete', color: '#a9a69c', color2: '#7c7a73', tile: 3, roughness: 0.9, metalness: 0, pores: 0.5, wear: 0.1, dirt: 0.35, seed: 16 }),
  armour: () => ({ kind: 'concrete', color: '#b3b0a6', color2: '#85827a', tile: 2, roughness: 0.92, metalness: 0, pores: 0.6, wear: 0.2, dirt: 0.3, seed: 17 }),
  rock: () => ({ kind: 'rock', color: '#77726a', color2: '#45423d', tile: 3, roughness: 0.95, metalness: 0, cracks: 0.35, grains: 0.6, dirt: 0.2, seed: 18 }),
  steelPile: () => ({ kind: 'plate', color: '#4a3c32', color2: '#2c231d', tile: 3, roughness: 0.7, metalness: 0.5, panels: 1, rivets: 0, wear: 0.3, dirt: 0.3, rust: 0.6, seed: 19 }),
  paving: () => ({ kind: 'concrete', color: '#8d8a83', color2: '#66635d', tile: 2, roughness: 0.9, metalness: 0, pores: 0.3, wear: 0.2, dirt: 0.4, seed: 20 }),
  soil: () => ({ kind: 'rock', color: '#7d6548', color2: '#4f3d2b', tile: 4, roughness: 0.97, metalness: 0, cracks: 0.08, grains: 0.85, dirt: 0.5, seed: 22 }),   // ubita ziemia (nasyp)
  leg: (c) => ({ kind: 'paint', color: HEX(c), color2: '#7a5a12', tile: 2, roughness: 0.55, metalness: 0.35, wear: 0.25, dirt: 0.3, rust: 0.25, seed: 21 }),
};
const CACHE = new Map();
// one MatKit material per description (+ extra fields: side; the shader patch is keyed separately)
export function matkit(def, extra = {}, key = '') {
  const k = key + JSON.stringify(def) + JSON.stringify(extra);
  if (!CACHE.has(k)) { const mm = makeMaterial(def, { res: 512 }).material; Object.assign(mm, extra); CACHE.set(k, mm); }
  return CACHE.get(k);
}

export function structMaterials(scheme = {}) {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.3, ...o });
  const K = STRUCT_MATKIT;
  const m = {
    hull: matkit(K.hull(scheme.hull ?? 0x8e9497), { side: THREE.DoubleSide }),          // hull and main deck plating
    deck: matkit(K.deck(), { side: THREE.DoubleSide }),
    white: matkit(K.white()),                                                         // quarters, drill floor house
    yellow: matkit(K.yellow(scheme.yellow ?? 0xe0a51c)),                               // cranes, jack houses, handrails
    red: std(0xb3271e, { roughness: 0.5, metalness: 0.15 }),
    orange: std(0xf06a12, { roughness: 0.45, metalness: 0.05 }),                                 // lifeboats (survival craft)
    heli: std(0x3c5a3e, { roughness: 0.85, metalness: 0.1 }),                                    // helideck surface
    metal: std(0x585e63, { roughness: 0.45, metalness: 0.7 }),
    dark: std(0x1d2124, { roughness: 0.6, metalness: 0.4 }),
    glass: std(0x1f2d36, { roughness: 0.08, metalness: 0.6 }),
    silo: matkit(K.silo()),
    rope: std(0x2c2c2c, { roughness: 0.9, metalness: 0.2 }),
    lampRed: new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 0.4, 0.3) }),
    lampGreen: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 5, 0.8) }),
    lampWhite: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.8, 4.2) }),
  };
  // coastal works: concrete, quarry rock, rubber fenders, quay lamps — all with marine growth below the water
  m.concrete = splashOnce(matkit(K.concrete(), {}, 'splash|'), 'concrete');
  m.armour = splashOnce(matkit(K.armour(), {}, 'splash|'), 'armour');
  m.rock = splashOnce(matkit(K.rock(), {}, 'splash|'), 'rock');
  m.core = splash(std(0x4f4b45, { roughness: 1, metalness: 0 }), 'core');
  m.steelPile = splashOnce(matkit(K.steelPile(), {}, 'splash|'), 'pile');
  m.paving = matkit(K.paving());
  m.rubber = std(0x161616, { roughness: 0.85, metalness: 0 });
  m.kerb = std(0xd9b21c, { roughness: 0.6, metalness: 0.1 });
  m.lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.6, 3.6) });
  // legs: colour by world height — growth below the splash zone, a rust-stained band, then the leg colour
  const leg = matkit(K.leg(scheme.leg ?? 0xd9a21b), {}, 'leg|');
  if (!leg.userData.legPatch) { leg.userData.legPatch = true; leg.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying float vWY;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWY = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = 'varying float vWY;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (vWY < -0.6) diffuseColor.rgb = mix(vec3(0.16, 0.2, 0.12), vec3(0.08, 0.1, 0.08), clamp(-vWY / 30.0, 0.0, 1.0));
      else if (vWY < 2.5) diffuseColor.rgb = mix(vec3(0.22, 0.17, 0.12), diffuseColor.rgb, smoothstep(0.5, 2.5, vWY));`);
  };
  leg.customProgramCacheKey = () => 'structkit-leg'; }
  m.leg = leg;
  return m;
}

// a shared (cached) material gets the splash patch once
const splashOnce = (mat, key) => (mat.userData.splash ? mat : (mat.userData.splash = true, splash(mat, key)));
// Wet, weed-covered and darker below the water line, a dark wet band in the splash zone (world height).
export function splash(mat, key) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying float vWY;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n{ vec4 wq = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nvWY = (modelMatrix * wq).y; }');
    sh.fragmentShader = 'varying float vWY;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (vWY < -0.4) diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.45, 0.55, 0.42), vec3(0.07, 0.09, 0.07), clamp(-vWY / 25.0, 0.0, 0.8));
      else if (vWY < 1.6) diffuseColor.rgb *= mix(0.45, 1.0, smoothstep(-0.4, 1.6, vWY));`);
  };
  mat.customProgramCacheKey = () => 'structkit-splash-' + key;
  return mat;
}
