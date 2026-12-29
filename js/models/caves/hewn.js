// CaveKit — korytarz wykuty w skale (sztolnia): prosty chodnik o przekroju podkowy (pionowe ściosy, sklepienie),
// ślady urabiania (nierówności z szumu w kilku skalach, bruzdy otworów strzałowych co ok. 1 m wzdłuż), płaski spąg
// z drobnymi nierównościami, zamknięte końce (przodki — lita skała). Otwór w boku (wlot innego wyrobiska) — opening.
// Model: nie wie, gdzie stoi ani jak jest oświetlony; UV w metrach (metricUV), skała z MatKit.
//   buildHewn({ length = 12, width = 2.4, height = 2.5, seed = 3, rock = 'granite', opening: { side: 1 | -1, z0, z1, h } })
//   → { group, mesh, info, dispose }  — oś chodnika z, środek w (0, 0, 0), spąg y = 0
import * as THREE from '../../../vendor/three/three.module.js';
import { PRESETS, makeMaterial } from '../../render/materials/matkit.js';
import { mulberry32nz as rng } from '../../core/rng.js';
import { metricUV } from '../../render/materials/metric-uv.js';

export const info = { id: 'hewn', name: 'Rock-cut corridor', namePl: 'Korytarz wykuty w skale' };
const MATS = new Map();
function rockMat(kind) {
  if (!MATS.has(kind)) { const { label, ...d } = PRESETS[kind] || PRESETS.granite; const m = makeMaterial({ ...d, tile: 2.2, bump: 1.6, cracks: 0.12, grains: 0.95, dirt: 0.35 }, { res: 1024 }).material; m.name = 'hewn rock (' + kind + ')'; m.userData.slot = 'rock'; MATS.set(kind, m); }
  return MATS.get(kind);
}
function noise3(seed) {
  const R = rng(seed), P = new Uint8Array(512); for (let i = 0; i < 256; i++) P[i] = i;
  for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; } for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const h = (x, y, z) => P[P[P[x & 255] + (y & 255)] + (z & 255)] / 255, s = (t) => t * t * (3 - 2 * t), L = (a, b, t) => a + (b - a) * t;
  return (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = s(x - X), v = s(y - Y), w = s(z - Z);
    return L(L(L(h(X, Y, Z), h(X + 1, Y, Z), u), L(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v), L(L(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), L(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v), w) * 2 - 1; };
}
// przekrój podkowy: punkty (x, y) od lewego naroża spągu, w górę, sklepieniem, w dół, spągiem z powrotem
function profile(W, H, n) {
  const pts = [], wallH = H - W / 2 * 0.85, nW = Math.round(n * 0.18), nA = Math.round(n * 0.4), nF = n - 2 * nW - nA;
  for (let i = 0; i < nW; i++) pts.push([-W / 2, wallH * i / nW, 'w']);
  for (let i = 0; i < nA; i++) { const a = Math.PI - Math.PI * i / nA; pts.push([Math.cos(a) * W / 2, wallH + Math.sin(a) * (H - wallH), 'a']); }
  for (let i = 0; i < nW; i++) pts.push([W / 2, wallH * (1 - i / nW), 'w']);
  for (let i = 0; i < nF; i++) pts.push([W / 2 - W * i / nF, 0, 'f']);
  return pts;
}

export function buildHewn({ length = 12, width = 2.4, height = 2.5, seed = 3, rock = 'granite', opening = null } = {}) {
  const N = noise3(seed), around = 72, step = 0.12, nz = Math.ceil(length / step), prof = profile(width, height, around);
  const disp = (x, y, z, kind) => {
    if (kind === 'f') return 0.012 * N(x * 3, 7.1, z * 3);   // spąg — prawie płaski
    let d = 0.16 * N(x * 0.6, y * 0.6, z * 0.6) + 0.07 * N(x * 1.7 + 3, y * 1.7, z * 1.7) + 0.025 * N(x * 5, y * 5 + 9, z * 5);
    d += 0.05 * Math.max(0, Math.sin(z * Math.PI * 1.0 + N(y, x, 1) * 2)) ** 6;   // bruzdy po otworach strzałowych (co ok. 1 m)
    return Math.abs(d) * 0.6 + d * 0.4 + 0.06;   // skała odpryskuje na zewnątrz — korytarz trochę szerszy niż przekrój
  };
  const pos = [], idx = [], keep = [];
  for (let k = 0; k <= nz; k++) {
    const z = -length / 2 + length * k / nz;
    for (let i = 0; i < around; i++) {
      const [px, py, kind] = prof[i], nx = kind === 'f' ? 0 : px, ny = kind === 'f' ? -1 : py - (height - width / 2 * 0.85);
      const len = Math.hypot(nx, kind === 'a' ? ny : 0) || 1, ox = kind === 'w' ? Math.sign(px) : kind === 'a' ? nx / len : 0, oy = kind === 'a' ? ny / len : kind === 'f' ? -1 : 0;
      const d = disp(px, py, z, kind);
      pos.push(px + ox * d, Math.max(-0.02, py + oy * d), z);
    }
  }
  const inOpening = (x, y, z) => opening && Math.sign(x) === opening.side && z > opening.z0 && z < opening.z1 && y < opening.h;
  for (let k = 0; k < nz; k++) for (let i = 0; i < around; i++) {
    const a = k * around + i, b = k * around + (i + 1) % around, c = (k + 1) * around + i, d = (k + 1) * around + (i + 1) % around;
    const mx = (pos[a * 3] + pos[d * 3]) / 2, my = (pos[a * 3 + 1] + pos[d * 3 + 1]) / 2, mz = (pos[a * 3 + 2] + pos[d * 3 + 2]) / 2;
    if (prof[i][2] !== 'f' && inOpening(mx, my, mz)) continue;   // otwór tylko w ścianie i sklepieniu: spąg zostaje cały
    idx.push(a, b, c, b, d, c);   // ściany patrzą do środka
  }
  // przodki: lita skała na obu końcach (wachlarz z wypukłością)
  for (const e of [0, nz]) {
    const ci = pos.length / 3, z = -length / 2 + length * e / nz, s = e ? 1 : -1;
    pos.push(0, height * 0.45, z + s * 0.25);
    for (let i = 0; i < around; i++) { const a = e * around + i, b = e * around + (i + 1) % around; if (e) idx.push(ci, a, b); else idx.push(ci, b, a); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  const mesh = new THREE.Mesh(geo, rockMat(rock)); mesh.receiveShadow = true; mesh.castShadow = true; mesh.name = 'rock';
  const group = new THREE.Group(); group.name = info.name; group.add(mesh);
  metricUV(group);
  return { group, mesh, info: { ...info, length, width, height, triangles: idx.length / 3 }, materials: { rock: mesh.material }, dispose: () => geo.dispose() };
}
