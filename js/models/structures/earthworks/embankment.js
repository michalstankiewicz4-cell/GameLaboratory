// Nasyp ziemny z rampą i skarpą do wysypu (earthworks): plac na górze, rampa dla pojazdów i stroma skarpa, z której
// wywrotki zsypują ładunek. Ziemia ubita (MatKit), boki nasypu w nachyleniu 1 : 1,5, krawędź skarpy zaokrąglona.
// Układ (metry): krawędź skarpy na z = 0 (skarpa w stronę −z), plac z ∈ [0, plateau], rampa dalej do ziemi w stronę +z,
// oś nasypu x = 0, y = 0 — grunt wokół.
// build({ height, plateau, ramp, width, slope }) → { group, parts, info, materials, ground: { heightAt(x, z) → wysokość
//   gruntu nasypu albo null poza nim, bounds }, dump: { edge: [x, z] (środek krawędzi), out: [dx, dz] (w stronę skarpy),
//   foot: [x, z] (podnóże rampy), height } } — ground: scena składa grunt z terenu i takich modeli (js/engine/play.js),
//   więc koła, przedmioty i chodzenie czują nasyp; dump: punkt dla kierowcy wywrotki (zachowanie „wysypisko”).
import * as THREE from '../../../../vendor/three/three.module.js';
import { STRUCT_MATKIT, matkit } from '../materials.js';

export const info = {
  id: 'embankment',
  name: 'Earth embankment with a ramp and a tipping bank',
  year: 'typical construction',
  type: 'Earthworks: compacted fill, vehicle ramp, tipping face',
  builder: 'Parametric: a working platform on fill with a ramp for trucks and a steep face for tipping',
  note: 'A typical tipping platform at a landfill or a fill site, not a particular one: trucks climb the ramp, back up to the edge and tip over the face. The face is steeper than the angle of repose of loose waste, so what falls slides and rolls down.',
  specs: [
    ['Height', '3 m (default)'], ['Platform', '18 m long × 12 m wide'], ['Ramp', '24 m, up to ≈ 10.6°'],
    ['Tipping face', '≈ 54° (1.4 : 1), rounded edge 0.6 m'], ['Side slopes', '1 : 1.5 (≈ 34°)'],
  ],
  sources: [['Wikipedia: Landfill (tipping face, working platform)', 'https://en.wikipedia.org/wiki/Landfill']],
};
export const PARAMS = [
  { key: 'height', label: 'Height', min: 1.5, max: 6, step: 0.5, def: 3, fmt: (v) => v.toFixed(1) + ' m' },
  { key: 'plateau', label: 'Platform length', min: 12, max: 40, step: 1, def: 18, fmt: (v) => v + ' m' },
  { key: 'width', label: 'Platform width', min: 8, max: 30, step: 1, def: 12, fmt: (v) => v + ' m' },
];

const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export function build({ height = 3, plateau = 18, ramp = 24, width = 12, slope = 1.4, detail = 1 } = {}) {
  const H = height, P = plateau, R = ramp, W2 = width / 2, ROUND = 0.6, SIDE = 1.5;
  const fall = (t) => (t <= 0 ? 0 : t < ROUND ? slope * t * t / (2 * ROUND) : slope * (ROUND / 2 + t - ROUND));   // skarpa: spadek t m za krawędzią
  // profil wzdłuż osi i boki 1 : 1,5
  const along = (z) => (z < 0 ? Math.max(0, H - fall(-z)) : z <= P ? H : z < P + R ? H * (1 - sm((z - P) / R)) : 0);
  const heightAt = (x, z) => {
    if (z < -(H / slope + 2) || z > P + R + 0.5) return null;
    const h = Math.min(along(z), Math.max(0, (W2 + SIDE * H - Math.abs(x)) / SIDE));
    return h > 0 ? h : null;
  };
  const x1 = W2 + SIDE * H + 0.5, z0 = -(H / slope + 1.5), z1 = P + R + 0.5;
  // siatka: krok 0,25 m przy krawędzi i na rampie (detail 1), rzadsza z daleka; trójkąty tylko tam, gdzie jest nasyp
  const step = detail >= 1 ? 0.25 : 0.6, nx = Math.ceil((2 * x1) / step), nz = Math.ceil((z1 - z0) / step);
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3), hs = new Float32Array((nx + 1) * (nz + 1)), idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = -x1 + (2 * x1) * i / nx, z = z0 + (z1 - z0) * j / nz, h = heightAt(x, z), k = j * (nx + 1) + i;
    hs[k] = h == null ? -0.05 : h; pos.set([x, hs[k], z], k * 3);   // poza nasypem tuż pod gruntem — brzeg nie migocze
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    if (Math.max(hs[a], hs[b], hs[c], hs[d]) <= 0.001) continue;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const uv = new Float32Array((nx + 1) * (nz + 1) * 2); for (let k = 0; k < uv.length / 2; k++) { uv[k * 2] = pos[k * 3] / 4; uv[k * 2 + 1] = pos[k * 3 + 2] / 4; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const soil = matkit(STRUCT_MATKIT.soil());
  const root = new THREE.Group(); root.name = 'embankment';
  const mesh = new THREE.Mesh(g, soil); mesh.name = 'fill'; mesh.receiveShadow = true; mesh.castShadow = true; mesh.userData.part = true; root.add(mesh);
  return {
    group: root, parts: { fill: mesh }, info, materials: { soil },
    ground: { heightAt, bounds: { x0: -x1, x1, z0, z1 } },
    dump: { edge: [0, 0], out: [0, -1], foot: [0, P + R], height: H, plateau: P, ramp: R, width },
  };
}
