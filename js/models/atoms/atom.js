// AtomKit — model atomu (do oglądania i do gier): jądro z protonów i neutronów ułożonych ciasno w kulę (promień jądra
// rośnie jak A^⅓, jak w prawdziwych jądrach) i elektrony na powłokach K, L, M… według konfiguracji pierwiastka (model
// Bohra — uproszczenie: prawdziwe elektrony to chmury prawdopodobieństwa, styl 'cloud' pokazuje je jako mgiełkę punktów).
// Skala umowna: jądro w rzeczywistości jest ok. 100 000 razy mniejsze od atomu — tu jest powiększone, żeby było widać.
//   buildAtom({ Z, A, style = 'bohr' | 'cloud', scale = 1, seed = 1 }) → { group, update(t, dt), dispose(), info }
//   A domyślnie — najtrwalszy izotop (liczba masowa z masy atomowej); Z = 1…118
import * as THREE from '../../../vendor/three/three.module.js';
import { element } from './elements.js';
import { mulberry32nz as rng } from '../../core/rng.js';

let MATS = null;
function materials() {
  if (MATS) return MATS;
  MATS = {
    proton: new THREE.MeshPhysicalMaterial({ color: 0xd9483b, roughness: 0.35, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    neutron: new THREE.MeshPhysicalMaterial({ color: 0x9aa6b2, roughness: 0.35, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    electron: new THREE.MeshStandardMaterial({ color: 0x0a1a22, emissive: 0x7fdcff, emissiveIntensity: 3, roughness: 0.3 }),
    shell: new THREE.MeshBasicMaterial({ color: 0x5fc8ff, transparent: true, opacity: 0.22, depthWrite: false }),
    cloud: new THREE.PointsMaterial({ color: 0x6fd0ff, size: 0.025, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }),
  };
  MATS.proton.name = 'proton'; MATS.neutron.name = 'neutron'; MATS.electron.name = 'electron'; MATS.shell.name = 'electron shell'; MATS.cloud.name = 'electron cloud';
  return MATS;
}
// punkty w kuli o objętości ~n (ciasne upakowanie: warstwy po spirali Fibonacciego), losowo przydzielone p / n
function packBall(n, r, R) {
  const pts = [];
  if (n === 1) return [new THREE.Vector3()];
  const shells = Math.max(1, Math.ceil(Math.cbrt(n) / 1.1));
  let left = n;
  for (let s = shells; s >= 1 && left > 0; s--) {
    const rad = (s - 0.5) / shells * (R - r) + (s === 1 && shells > 1 ? 0 : 0), area = 4 * Math.PI * rad * rad, cap = s === 1 ? left : Math.min(left, Math.max(1, Math.round(area / (Math.PI * r * r) * 0.9)));
    for (let i = 0; i < cap; i++) { const y = 1 - (i + 0.5) / cap * 2, rr = Math.sqrt(1 - y * y), a = i * 2.39996323 + s; pts.push(new THREE.Vector3(Math.cos(a) * rr * rad, y * rad, Math.sin(a) * rr * rad)); }
    left -= cap;
  }
  return pts;
}
const SHELL_NAMES = 'KLMNOPQ';
export function buildAtom({ Z = 2, A = null, style = 'bohr', scale = 1, seed = 1 } = {}) {
  const e = element(Z); if (!e) throw new Error('buildAtom: Z must be 1…118');
  // liczba masowa: Z…350 (najcięższe nuklidy NUBASE mają ok. 300; kulki jądra rosną z A) — inaczej masa pierwiastka
  A = Number.isInteger(A) && A >= Z && A <= 350 ? A : Math.max(Z, Math.round(e.mass));
  const M = materials(), group = new THREE.Group(), R = rng(seed * 31 + Z);
  group.name = `${e.name} atom (${A}${e.symbol})`;
  // jądro: kulki o promieniu r, kula o promieniu R ~ r·A^⅓
  const r = 0.05 * scale, Rn = r * 1.25 * Math.cbrt(A), pts = packBall(A, r, Rn + r);
  const isP = pts.map(() => false); let k = 0; const order = pts.map((_, i) => i).sort(() => R() - 0.5); for (const i of order) { if (k >= Z) break; isP[i] = true; k++; }
  const sph = new THREE.SphereGeometry(r, 20, 14);
  const pm = new THREE.InstancedMesh(sph, M.proton, Z), nm = new THREE.InstancedMesh(sph, M.neutron, Math.max(1, A - Z));
  let ip = 0, iN = 0; const m4 = new THREE.Matrix4();
  pts.forEach((p, i) => { m4.makeTranslation(p.x, p.y, p.z); if (isP[i]) pm.setMatrixAt(ip++, m4); else nm.setMatrixAt(iN++, m4); });
  nm.count = A - Z; pm.castShadow = nm.castShadow = true;
  const nucleus = new THREE.Group(); nucleus.name = 'nucleus'; nucleus.add(pm, nm); group.add(nucleus);
  // powłoki elektronowe (Bohr): promienie rosną z numerem powłoki, każda z losowym nachyleniem
  const shells = e.shells, electrons = [], R0 = Rn + 0.35 * scale, dR = 0.32 * scale;
  const eg = new THREE.SphereGeometry(0.03 * scale, 12, 8), total = shells.reduce((a, b) => a + b, 0);
  const em = new THREE.InstancedMesh(eg, M.electron, Math.max(1, total)); group.add(em);
  const rings = new THREE.Group(); group.add(rings);
  shells.forEach((n, s) => {
    const rad = R0 + s * dR, q = new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - 0.5) * 1.6, R() * Math.PI, (R() - 0.5) * 1.6));
    if (style === 'bohr') { const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.004 * scale, 6, 96), M.shell); ring.quaternion.copy(q); rings.add(ring); }
    for (let i = 0; i < n; i++) electrons.push({ rad, q, a0: i / n * Math.PI * 2, w: 1.6 / Math.sqrt(s + 1) });
  });
  if (!total) em.count = 0;
  let cloud = null;
  if (style === 'cloud') {   // chmura: punkty z rozkładem gęstości ~ r² e^(−2r/a) na każdą powłokę
    const P = [];
    shells.forEach((n, s) => { const a = (R0 + s * dR) / 2; for (let i = 0; i < n * 260; i++) { let rr; do { rr = -a * Math.log(R() * R() * R() + 1e-9) / 1.5; } while (rr > a * 6); const u = R() * 2 - 1, f = R() * Math.PI * 2, sq = Math.sqrt(1 - u * u); P.push(Math.cos(f) * sq * rr, u * rr, Math.sin(f) * sq * rr); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); cloud = new THREE.Points(g, M.cloud); group.add(cloud);
    em.visible = false;
  }
  const v = new THREE.Vector3();
  function update(t) {
    electrons.forEach((el, i) => { const a = el.a0 + t * el.w; v.set(Math.cos(a) * el.rad, 0, Math.sin(a) * el.rad).applyQuaternion(el.q); m4.makeTranslation(v.x, v.y, v.z); em.setMatrixAt(i, m4); });
    em.instanceMatrix.needsUpdate = true;
    nucleus.rotation.y = t * 0.15; if (cloud) cloud.rotation.y = t * 0.05;
  }
  update(0);
  return {
    group, update,
    info: { Z, A, N: A - Z, symbol: e.symbol, name: e.name, namePl: e.namePl, shells: shells.map((n, i) => `${SHELL_NAMES[i]}${n}`).join(' '), radius: R0 + (shells.length - 1) * dR },
    dispose() { sph.dispose(); eg.dispose(); rings.children.forEach((x) => x.geometry.dispose()); if (cloud) cloud.geometry.dispose(); pm.dispose(); nm.dispose(); em.dispose(); },
  };
}
