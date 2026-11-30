// Gracz w pierwszej osobie: znacznik miejsca startu w scenie — sylwetka (walec z półkulami, wzrost 1,8 m, jak ciało
// zachowania „chodzenie”, js/behaviors/land/walk.js) i daszek nad oczami pokazujący, gdzie patrzy (−z). W grze niewidoczny:
// kamera jest w jego oczach. Metry, stopy w zerze.
//   buildPlayer() → { group, info, dispose() }
import * as THREE from '../../../vendor/three/three.module.js';

export const info = { id: 'player', name: 'Player (first person)', namePl: 'Gracz (pierwsza osoba)', height: 1.8, radius: 0.3, eye: 1.65 };

export function buildPlayer() {
  const group = new THREE.Group(), R = 0.25, H = info.height;
  const body = new THREE.MeshStandardMaterial({ color: 0x5f8fbf, roughness: 0.6, metalness: 0.05 });
  const mark = new THREE.MeshStandardMaterial({ color: 0xf47d50, roughness: 0.5, metalness: 0.05 });
  const cap = new THREE.CapsuleGeometry(R, H - 2 * R, 6, 16), visor = new THREE.BoxGeometry(0.22, 0.05, 0.16);
  const b = new THREE.Mesh(cap, body); b.position.y = H / 2; b.castShadow = true; group.add(b);
  const v = new THREE.Mesh(visor, mark); v.position.set(0, info.eye + 0.06, -R + 0.02); v.castShadow = true; group.add(v);
  return { group, info, dispose() { cap.dispose(); visor.dispose(); body.dispose(); mark.dispose(); } };
}
