// WatchKit — stanowisko zegarmistrza: stół z blatem z orzecha na nogach, mata robocza (guma), podstawka pod mechanizm
// (pierścień z aluminium z półką), podłoga i ściana pokoju. Wysokość blatu — jak przy stole zegarmistrzowskim (wyżej
// niż zwykły stół, łokcie na blacie).
//   const b = watchBench()  → { group, top (wysokość maty), holder: { y, rIn, h } }
import * as THREE from '../../../vendor/three/three.module.js';
import { mesh, materials } from '../mech/common.js';
import { MM } from './data.js';

export function watchBench({ W = 1.2, D = 0.7, H = 0.95, room = true } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = 'watchmaker bench';
  const wood = M.walnut.clone(); wood.roughness = 1.6; wood.envMapIntensity = 0.35;   // blat matowy (olejowany), nie lakier
  const box = (w, h, d, mat, x, y, z, name) => { const m = mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.name = name; g.add(m); return m; };
  const top = box(W, 0.035, D, wood, 0, H - 0.0175, 0, 'bench top');
  { const uv = top.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W * 2, uv.getY(i) * D * 2); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.05, H - 0.035, 0.05, wood, sx * (W / 2 - 0.05), (H - 0.035) / 2, sz * (D / 2 - 0.05), 'leg');
  box(W - 0.1, 0.06, 0.03, wood, 0, H - 0.065, -D / 2 + 0.05, 'rail');
  // mata robocza: zielona guma, przyklejona do blatu
  const matM = new THREE.MeshStandardMaterial({ color: 0x2f5a46, roughness: 0.85, metalness: 0 });
  const mat = box(0.6, 0.003, 0.42, matM, 0, H + 0.0015, 0.08, 'work mat');
  const mTop = H + 0.003;
  // podstawka pod mechanizm: pierścień z półką (mechanizm leży na półce, mostki albo tarcza w środku pierścienia)
  const rIn = 18.6 * MM, rOut = 24 * MM, hh = 7 * MM, ledge = 16.8 * MM, ledgeY = 5.5 * MM;
  const prof = [[ledge, 0], [rOut, 0], [rOut, hh], [rIn, hh], [rIn, ledgeY], [ledge, ledgeY], [ledge, 0]].map(([r, y]) => new THREE.Vector2(r, y));
  const al = new THREE.MeshPhysicalMaterial({ color: 0xbfc3c8, metalness: 1, roughness: 0.35 });
  const ring = mesh(new THREE.LatheGeometry(prof, 96), al); ring.position.set(0, mTop, 0.08); ring.name = 'movement holder'; g.add(ring);
  if (room) {
    const floor = mesh(new THREE.PlaneGeometry(8, 6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6f6a63, roughness: 0.9 })); floor.name = 'floor'; floor.userData.doctorOk = 'seethrough'; g.add(floor);
    const wall = mesh(new THREE.PlaneGeometry(8, 3), new THREE.MeshStandardMaterial({ color: 0xe4dfd6, roughness: 0.95 })); wall.position.set(0, 1.5, -D / 2 - 0.3); wall.name = 'wall'; wall.userData.doctorOk = 'seethrough'; g.add(wall);
  }
  void mat;
  return { group: g, top: mTop, holder: { x: 0, z: 0.08, y: mTop + ledgeY, rIn, h: hh } };
}
