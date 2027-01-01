// Przedmioty na lądzie — bryły wypukłe: prostopadłościany, otoczki i szukanie osi rozdzielającej (SAT)

import * as THREE from '../../../../vendor/three/three.module.js';

const STEP = 1 / 240, ITER = 8, PITER = 4, WARM = 1, VCAP = 1, SLOP = 0.002, BETA = 0.2, REST = 0.1;
const V = () => new THREE.Vector3();

const axisT = V(), dT = V();
const projMax = (H, L) => { let m = -Infinity; for (let i = 0; i < H.n; i++) { const d = H.verts[i].dot(L); if (d > m) m = d; } return m; };
/** Najmniejsze wnikanie dwóch brył wypukłych (SAT): głębokość albo null; nOut — normalna od A do B. */
// sep — pamięć osi rozdzielającej tej pary z poprzedniego kroku (spójność w czasie): rozdziela nadal — koniec od razu
// (wynik ten sam: rozłączność wzdłuż jednej osi wystarcza); po pełnym teście zapisana nowa oś albo wyzerowana przy styku
function separatedAlong(A, B, L) {
  let aMin = Infinity, aMax = -Infinity, bMin = Infinity, bMax = -Infinity;
  for (let i = 0; i < A.n; i++) { const d = A.verts[i].dot(L); if (d < aMin) aMin = d; if (d > aMax) aMax = d; }
  for (let i = 0; i < B.n; i++) { const d = B.verts[i].dot(L); if (d < bMin) bMin = d; if (d > bMax) bMax = d; }
  return aMax < bMin || bMax < aMin;
}
function satHull(A, B, nOut, sep = null) {
  if (sep && sep.lengthSq() > 0.5 && separatedAlong(A, B, sep)) return null;
  let best = Infinity;
  const test = (L) => {
    const len = L.length(); if (len < 1e-6) return true;
    L.multiplyScalar(1 / len);
    let aMin = Infinity, aMax = -Infinity, bMin = Infinity, bMax = -Infinity;   // rzuty skrajne (jedno przejście na bryłę)
    for (let i = 0; i < A.n; i++) { const d = A.verts[i].dot(L); if (d < aMin) aMin = d; if (d > aMax) aMax = d; }
    for (let i = 0; i < B.n; i++) { const d = B.verts[i].dot(L); if (d < bMin) bMin = d; if (d > bMax) bMax = d; }
    const o1 = aMax - bMin, o2 = bMax - aMin;   // B po stronie +L / −L
    if (o1 < 0 || o2 < 0) { if (sep) sep.copy(L); return false; }
    const o = Math.min(o1, o2);
    if (o < best) { best = o; nOut.copy(L).multiplyScalar(o1 <= o2 ? 1 : -1); }
    return true;
  };
  for (const f of A.faces) if (!test(axisT.copy(f))) return null;
  for (const f of B.faces) if (!test(axisT.copy(f))) return null;
  for (const ea of A.edges) for (const eb of B.edges) if (!test(axisT.crossVectors(ea, eb))) return null;
  if (sep) sep.set(0, 0, 0);
  return best;
}
const insideHull = (H, p, tol) => { for (let k = 0; k < H.faces.length; k++) { const d = p.dot(H.faces[k]); if (d < H.lo[k] - tol || d > H.hi[k] + tol) return false; } return true; };

export { BETA, ITER, PITER, REST, SLOP, STEP, V, VCAP, WARM, axisT, dT, insideHull, projMax, satHull };
