// StudioKit — wspólne dla modeli studia filmowego: materiały i pomocniki siatek. Metry, y w górę, przód modelu ku +z.
import * as THREE from '../../../vendor/three/three.module.js';
import { PRESETS, makeMaterial } from '../../render/materials/matkit.js';

export const DAY = 0xfff1e2, WARM = 0xffd2a0;   // panele 5000 K i reflektory 3200 K (po balansie bieli kamery)
let MATS = null;
export function materials() {
  if (MATS) return MATS;
  const mk = (d, name, res = 512) => { const { label, ...def } = d, m = makeMaterial(def, { res }).material; m.name = name; return m; };
  const st = (o, name) => { const m = new THREE.MeshStandardMaterial(o); m.name = name; return m; };
  MATS = {
    walnut: mk({ ...PRESETS.lacquered, color: '#7d5231', color2: '#432716', planks: 1, seams: 0, tile: 1.2, grain: 0.6, coat: 0.7, coatRough: 0.16, roughness: 0.5 }, 'lacquered walnut'),
    slat: mk({ ...PRESETS.planks, color: '#8a5f3b', color2: '#4d2f1b', planks: 1, seams: 0, tile: 1.2, grain: 0.6, wear: 0, dirt: 0, roughness: 0.6 }, 'walnut slats'),
    felt: mk({ ...PRESETS.canvas, color: '#23333c', color2: '#141f26', tile: 0.4, threads: 64, dirt: 0 }, 'acoustic felt'),
    fabricA: mk({ ...PRESETS.canvas, color: '#b5562f', color2: '#7d3a1f', tile: 0.18, threads: 48, dirt: 0 }, 'upholstery (rust)'),
    fabricB: mk({ ...PRESETS.canvas, color: '#2f6f73', color2: '#1c484b', tile: 0.18, threads: 48, dirt: 0 }, 'upholstery (teal)'),
    floor: mk({ ...PRESETS.concrete, color: '#4a4d50', color2: '#383b3e', tile: 3, roughness: 0.38, pores: 0.1, dirt: 0.08, wear: 0 }, 'studio floor'),
    wall: mk({ ...PRESETS.plaster, color: '#3a4046', color2: '#2b3035', tile: 2.5, trowel: 0.15, dirt: 0.05, wear: 0 }, 'studio wall'),
    black: st({ color: 0x17181a, roughness: 0.55, metalness: 0.2 }, 'black (satin)'),
    cloth: st({ color: 0x0e0f10, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }, 'black cloth'),
    rubber: st({ color: 0x1b1b1c, roughness: 0.85, metalness: 0 }, 'rubber'),
    grey: st({ color: 0x5c6167, roughness: 0.45, metalness: 0.4 }, 'body (grey)'),
    alu: st({ color: 0xb9bec3, roughness: 0.32, metalness: 0.95 }, 'aluminium'),
    chrome: st({ color: 0xdfe3e6, roughness: 0.12, metalness: 1 }, 'chrome'),
    steel: st({ color: 0x8b9196, roughness: 0.38, metalness: 0.9 }, 'steel'),
    lens: new THREE.MeshPhysicalMaterial({ color: 0x0a0818, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.6, iridescenceIOR: 1.8 }),
  };
  MATS.lens.name = 'lens glass';
  return MATS;
}
export const mesh = (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
// pudło z zaokrąglonymi krawędziami i narożnikami (promień r, s odcinków na ćwierć łuku); ściany płaskie, bryła zamknięta
export function rbox(w, h, d, r = 0.01, s = 3) {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4); const n = 2 * s + 1, g = new THREE.BoxGeometry(2, 2, 2, n, n, n), P = g.attributes.position, N = g.attributes.normal, half = [w / 2 - r, h / 2 - r, d / 2 - r], v = new THREE.Vector3();
  // współrzędna siatki −1…1 → [strona narożnika, kierunek od środka łuku 0…1]
  const split = (c) => { const i = Math.round((c + 1) / 2 * n); return i <= s ? [-1, -(1 - i / s)] : [1, (i - s - 1) / s]; };
  for (let i = 0; i < P.count; i++) {
    const q = [split(P.getX(i)), split(P.getY(i)), split(P.getZ(i))]; v.set(Math.tan(q[0][1] * Math.PI / 4), Math.tan(q[1][1] * Math.PI / 4), Math.tan(q[2][1] * Math.PI / 4)).normalize();
    N.setXYZ(i, v.x, v.y, v.z); P.setXYZ(i, q[0][0] * half[0] + v.x * r, q[1][0] * half[1] + v.y * r, q[2][0] * half[2] + v.z * r);
  }
  g.clearGroups(); g.computeBoundingSphere(); return g;
}
const UP = new THREE.Vector3(0, 1, 0);
// pręt okrągły między dwoma punktami
export function rod(a, b, r, m, seg = 16, r2 = r) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const o = mesh(new THREE.CylinderGeometry(r2, r, L, seg), m); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); return o;
}
// świecący materiał: kolor × jasność; on(k) — ułamek jasności
export function glow(color, k) { const m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: k, roughness: 0.6 }); m.userData.full = k; return m; }
export const dispose = (root) => root.traverse((o) => { if (o.isMesh && !o.userData.shared) o.geometry.dispose(); if (o.userData.own) [].concat(o.material).forEach((m) => { for (const k of ['map', 'emissiveMap']) if (m[k]) m[k].dispose(); m.dispose(); }); });
