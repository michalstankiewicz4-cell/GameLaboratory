// Na czym coś może stanąć: promień i pion liczone z trójkątów tego, co widać w zasięgu ręki (budynek, meble, sprzęt siłowni, otwarte i zamknięte okna oraz drzwi).
import { THREE } from './rdzen.js';
import { group, ITEMS, WALLS } from './budynek.js';
import { group as silownia } from './silownia.js';
import { levelOf } from './plan.js';
import { floorAt } from './zniszczenia.js';
const R = 2.7, m4 = new THREE.Matrix4(), mi = new THREE.Matrix4(), c = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
let T = new Float32Array(9 * 4096), n = 0; /* z czego są trójkąty: { od, o — siatka, i — numer egzemplarza albo −1, M — macierz z chwili zbierania albo null, gdy stoi na stałe } */ let Z_ = []; export const trojkaty = () => [T, n]; export const zrodla = () => Z_;
const wstaw = (...q) => { if (n + 9 > T.length) { const S = new Float32Array(T.length * 2); S.set(T); T = S; } for (let i = 0; i < 9; i++) T[n + i] = q[i]; n += 9; };
/* liście, zacieki i niewidoczne stropy niczego nie utrzymają; szyba przezroczysta zatrzymuje rękę */
const pomija = (o) => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return !o.geometry?.attributes.position || o.userData.pomin && !o.isInstancedMesh || m.alphaTest > 0 || m.colorWrite === false || m.polygonOffset || m.blending === THREE.AdditiveBlending; };
/** trójkąty jednej siatki w kostce wokół (x, y, z); M — macierz siatki albo null, gdy stoi w układzie świata */
function zSiatki(g, M, x, y, z) {
  const P = g.attributes.position, V = P.array, I = g.index?.array, N = I ? I.length : P.count, x0 = x - R, x1 = x + R, y0 = y - R, y1 = y + R * .5, z0 = z - R, z1 = z + R, s = P.isInterleavedBufferAttribute ? 0 : P.itemSize; if (!s) return;
  for (let i = 0; i < N; i += 3) {
    const i0 = (I ? I[i] : i) * s, i1 = (I ? I[i + 1] : i + 1) * s, i2 = (I ? I[i + 2] : i + 2) * s; let ax = V[i0], bx = V[i1], cx = V[i2], ay, by, cy, az, bz, cz;
    if (M) { a.set(ax, V[i0 + 1], V[i0 + 2]).applyMatrix4(M); b.set(bx, V[i1 + 1], V[i1 + 2]).applyMatrix4(M); d.set(cx, V[i2 + 1], V[i2 + 2]).applyMatrix4(M); ax = a.x; ay = a.y; az = a.z; bx = b.x; by = b.y; bz = b.z; cx = d.x; cy = d.y; cz = d.z; }
    if (ax < x0 && bx < x0 && cx < x0 || ax > x1 && bx > x1 && cx > x1) continue; if (!M) { az = V[i0 + 2]; bz = V[i1 + 2]; cz = V[i2 + 2]; } if (az < z0 && bz < z0 && cz < z0 || az > z1 && bz > z1 && cz > z1) continue; if (!M) { ay = V[i0 + 1]; by = V[i1 + 1]; cy = V[i2 + 1]; } if (ay < y0 && by < y0 && cy < y0 || ay > y1 && by > y1 && cy > y1) continue;
    wstaw(ax, ay, az, bx, by, bz, cx, cy, cz);
  }
}
/** zbiera otoczenie; bez — mebel, który właśnie jest w rękach */
export function zbierz(x, y, z, bez = null) {
  n = 0; Z_ = []; const dodaj = (o, i, M, g) => { const od = n; zSiatki(g, M, x, y, z); if (n > od) Z_.push({ od, o, i, M: M && M.clone() }); }, siatka = (o) => {
    if (!o.isMesh || pomija(o)) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const r = g.boundingSphere.radius; o.updateWorldMatrix(true, false);
    if (!o.isInstancedMesh) { c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); const e = o.matrixWorld.elements; if (Math.hypot(c.x - x, c.y - y, c.z - z) > R * 1.8 + r) return; dodaj(o, -1, e[12] === 0 && e[13] === 0 && e[14] === 0 && e[0] === 1 && e[5] === 1 && e[10] === 1 ? null : o.matrixWorld, g); return; }
    const E = o.instanceMatrix.array, L = g.boundingSphere.center.length() + r; for (let i = 0; i < o.count; i++) { const k = i * 16; if (bez && i === bez.i && bez.parts.includes(o) || !E[k] && !E[k + 1] && !E[k + 2] || Math.hypot(E[k + 12] - x, E[k + 13] - y, E[k + 14] - z) > R * 1.8 + L) continue; o.getMatrixAt(i, mi); dodaj(o, i, m4.multiplyMatrices(o.matrixWorld, mi), g); }
  };
  for (const G of [group, silownia]) G.traverseVisible(siatka); for (const w of WALLS) for (const m of w.mesh || []) siatka(m); return n / 9;
}
/** macierz źródła teraz (drzwi, okno albo mebel mogły się ruszyć) */
export const macierz = (o, i, M = new THREE.Matrix4()) => { if (i < 0) { o.updateWorldMatrix(true, false); return M.copy(o.matrixWorld); } o.getMatrixAt(i, M); return M.premultiply(o.matrixWorld); };
/** czy od zebrania coś w pobliżu się ruszyło */
export const ruszylo = () => Z_.some((q) => { if (!q.M) return false; const a = macierz(q.o, q.i, m4).elements, b = q.M.elements; for (let i = 0; i < 16; i++) if (Math.abs(a[i] - b[i]) > 1e-4) return true; return false; });
export const zrodlo = (k) => { let a = 0, b = Z_.length - 1; while (a < b) { const s = a + b + 1 >> 1; Z_[s].od <= k ? a = s : b = s - 1; } return Z_[a]; };
/** pierwsze trafienie promienia: { t, x, y, z, ny } (ny — jak bardzo powierzchnia jest pozioma) albo null */
export function promien(ox, oy, oz, dx, dy, dz, max) {
  let t = max, k = -1; for (let i = 0; i < n; i += 9) { const ax = T[i], ay = T[i + 1], az = T[i + 2], ux = T[i + 3] - ax, uy = T[i + 4] - ay, uz = T[i + 5] - az, vx = T[i + 6] - ax, vy = T[i + 7] - ay, vz = T[i + 8] - az, px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, D = ux * px + uy * py + uz * pz; if (D > -1e-12 && D < 1e-12) continue; const f = 1 / D, sx = ox - ax, sy = oy - ay, sz = oz - az, u = f * (sx * px + sy * py + sz * pz); if (u < -1e-5 || u > 1.00001) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, w = f * (dx * qx + dy * qy + dz * qz); if (w < -1e-5 || u + w > 1.00001) continue; const r = f * (vx * qx + vy * qy + vz * qz); if (r > .001 && r < t) { t = r; k = i; } }
  if (k < 0) return null; const ux = T[k + 3] - T[k], uy = T[k + 4] - T[k + 1], uz = T[k + 5] - T[k + 2], vx = T[k + 6] - T[k], vy = T[k + 7] - T[k + 1], vz = T[k + 8] - T[k + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return { t, x: ox + dx * t, y: oy + dy * t, z: oz + dz * t, ny: Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1), k, n: [nx, ny, nz].map((e) => e / (Math.hypot(nx, ny, nz) || 1)) };
}
/** wysokość podparcia prosto pod punktem; gdy nic tam nie ma, podłoga albo ziemia */
export const pod = (x, y, z) => { const h = promien(x, y, z, 0, -1, 0, 4); return h ? h.y : floorAt(x, z, y); };
/** mebel, na którym leży punkt: gdy zniknie, rzecz spada */
export const naCzym = (x, y, z) => { const l = levelOf(y + .1); return ITEMS.find((o) => !o.dead && !o.fly && !o.held && o.lv === l && x > o.box[0] - .02 && x < o.box[3] + .02 && z > o.box[2] - .02 && z < o.box[5] + .02 && y > o.box[1] + .01 && y < o.box[4] + .06) || null; };
