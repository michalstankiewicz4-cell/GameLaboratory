// Kuźnia — kęs w pracowni: nowy kęs, stanowiska i otoczenie cieplne

import * as THREE from '../../../vendor/three/three.module.js';
import { fullComp } from '../../behaviors/land/forge/steel.js';
import { createBillet } from '../../behaviors/land/forge/billet.js';
import { createBilletMesh } from '../../render/forge/billet-mesh.js';

export function forgeBilletPlace({
  shop, S, LUX, scene, BL, clamp, FACE_Y, HORN, AZ, hornX, hornSurf, forge, oil, water, bench, ease, STATIONS, YAW, FG,
}) {
function newBillet() {
  const steels = [{ name: S.nameA, comp: fullComp(S.compA) }, { name: S.nameB, comp: fullComp(S.compB) }];
  const stack = [];
  const n = S.single ? 1 : S.layers;
  if (S.single) stack.push({ s: 0, t: S.tA * 4 / 1000 });
  else for (let q = 0; q < n; q++) stack.push({ s: q % 2, t: (q % 2 ? S.tB : S.tA) / 1000 });
  if (shop.view) { scene.remove(shop.view.mesh); shop.view.dispose(); }
  shop.billet = createBillet({ steels, stack, L: S.length / 1000, W: S.width / 1000 });
  shop.view = createBilletMesh(shop.billet, { glowK: LUX });
  scene.add(shop.view.mesh); shop.view.mesh.matrixAutoUpdate = false;
  shop.lastBlow = null; shop.cutMsg = ''; shop.inspection = null; BL.rot = 0; BL.slide = 0.03; BL.place = 'face'; BL.depth = 0.12; BL.dip = 0; BL.station = 'anvil'; BL.fade = 1; shop.SIM.t = 0;
  shop.ui.billet(); shop.ui.steel();
}

// położenie kęsa w świecie na stanowisku: oś kęsa (x układu kęsa), kierunek grubości i miejsce
const _m = new THREE.Matrix4(), _v = new THREE.Vector3();
function poseOf(st) {
  const P = shop.billet.P, N = shop.billet.N, M = new THREE.Matrix4(), rx = new THREE.Matrix4().makeRotationX(BL.rot * Math.PI / 2);
  // podstawa: x kęsa → oś, z kęsa → góra
  let X, Z;
  const onHorn = st === 'anvil' && BL.place === 'horn';
  if (onHorn) { X = new THREE.Vector3(0, 0, -1); Z = new THREE.Vector3(0, 1, 0); }   // w poprzek rogu, kleszcze przy kowalu
  else if (st === 'anvil') { X = new THREE.Vector3(1, 0, 0); Z = new THREE.Vector3(0, 1, 0); }
  else if (st === 'forge') { X = new THREE.Vector3(-1, 0, 0); Z = new THREE.Vector3(0, 1, 0); }
  else if (st === 'quench') { X = new THREE.Vector3(0, -1, 0); Z = new THREE.Vector3(1, 0, 0); }
  else { X = new THREE.Vector3(-1, 0, 0); Z = new THREE.Vector3(0, 1, 0); }
  const Y = new THREE.Vector3().crossVectors(Z, X);
  M.makeBasis(X, Y, Z).multiply(st === 'anvil' ? rx : new THREE.Matrix4());
  // obrys kęsa w tym ustawieniu (bez przesunięcia)
  let mn = new THREE.Vector3(Infinity, Infinity, Infinity), mx = new THREE.Vector3(-Infinity, -Infinity, -Infinity), xmin = Infinity, xmax = -Infinity;
  for (let n = 0; n < N; n += 3) { _v.set(P[n * 3], P[n * 3 + 1], P[n * 3 + 2]).applyMatrix4(M); mn.min(_v); mx.max(_v); xmin = Math.min(xmin, P[n * 3]); xmax = Math.max(xmax, P[n * 3]); }
  const c = mn.clone().add(mx).multiplyScalar(0.5), L = xmax - xmin;
  let at;
  if (onHorn) {
    // przekrój x = BL.hx nad osią rogu; kęs opiera się o róg (najwyższy punkt styku z powierzchnią stożka)
    BL.hx = clamp(BL.hx, xmin + 0.004, xmax - 0.004);
    const Tz = AZ + BL.hx, Tx = hornX() - c.x; let Ty = -Infinity;
    for (let n = 0; n < N; n++) { _v.set(P[n * 3], P[n * 3 + 1], P[n * 3 + 2]).applyMatrix4(M); const sf = hornSurf(_v.x + Tx, _v.z + Tz - AZ); if (sf > -Infinity) Ty = Math.max(Ty, sf - _v.y); }
    if (!(Ty > -Infinity)) Ty = HORN.top(hornX()) - mn.y;
    at = new THREE.Vector3(Tx, Ty + 0.0002, Tz);
  } else if (st === 'anvil') at = new THREE.Vector3(BL.slide - c.x, FACE_Y + 0.0002 - mn.y, -0.05 - c.z);
  else if (st === 'forge') { const mouthX = forge.group.position.x + forge.chamber.len / 2; at = new THREE.Vector3(mouthX - BL.depth + L / 2 - c.x, forge.y - c.y, forge.group.position.z - c.z); }
  else if (st === 'quench') { const tank = S.medium === 'oil' ? oil : water, top = tank.group.position.y + tank.level; at = new THREE.Vector3(tank.group.position.x - c.x, top + 0.06 - BL.dip - mn.y, tank.group.position.z - c.z); }
  else at = new THREE.Vector3(0.02 - c.x, bench.top + 0.0002 - mn.y, 0.86 - c.z);
  return M.premultiply(new THREE.Matrix4().makeTranslation(at.x, at.y, at.z));
}
const _p = [new THREE.Vector3(), new THREE.Vector3()], _q = [new THREE.Quaternion(), new THREE.Quaternion()], _s = new THREE.Vector3();
function blendM(A, B, s) { A.decompose(_p[0], _q[0], _s); B.decompose(_p[1], _q[1], _s); return new THREE.Matrix4().compose(_p[0].lerp(_p[1], s), _q[0].slerp(_q[1], s), new THREE.Vector3(1, 1, 1)); }
function placeBillet(dt) {
  const target = poseOf(BL.station);
  if (BL.fade < 1) { BL.fade = Math.min(1, BL.fade + dt / 0.7); BL.M.copy(blendM(BL.from, target, ease(BL.fade))); }
  else BL.M.copy(target);
  shop.view.mesh.matrix.copy(BL.M); shop.view.mesh.matrixWorldNeedsUpdate = true;
}
function goStation(st, turn = 0) {
  if (st === BL.station || !STATIONS.includes(st)) return;
  BL.from = BL.M.clone(); BL.fade = 0; BL.station = st; shop.hammerUp = 0.12;
  // obrót zawsze o ćwierć w stronę klawisza (A — w lewo, D — w prawo), bez zawracania przez pełny obrót
  if (turn) shop.cam.yawTo += turn * Math.PI / 2;
  else { let d = YAW[st] - shop.cam.yawTo; d = Math.atan2(Math.sin(d), Math.cos(d)); shop.cam.yawTo += d; }
  shop.ui.billet();
}
const turnStation = (dir) => { const i = STATIONS.indexOf(BL.station), n = STATIONS.length; goStation(STATIONS[(i - dir + n) % n], dir); };

/* ---------------- otoczenie kolumn kęsa (ciepło) ---------------- */
// piec: gaz i ściany w temperaturze pieca (h = 30 W/(m²K), szacunek dla płomienia w piecu gazowym); powietrze:
// konwekcja swobodna h = 10 W/(m²K); kowadło: styk spodu ze stalą (h = 500 W/(m²K) — szacunek dla styku pod ciężarem
// kęsa); zbiornik: Grossmann H = h/2k (k ≈ 25 W/(mK)): olej H ≈ 0,3 in⁻¹ → 590 W/(m²K), woda H ≈ 1 in⁻¹ → 1970 W/(m²K).
const AIR = { Tg: 20, h: 10, Trad: 20 };
const QUENCH = { oil: { T: 50, h: 590 }, water: { T: 20, h: 1970 } };
const OVEN = { on: false };
function envFn() {
  const M = BL.M, st = BL.fade < 1 ? 'move' : BL.station;
  const inv = new THREE.Matrix4().copy(forge.group.matrixWorld).invert(), tank = S.medium === 'oil' ? oil : water, top = tank.group.position.y + tank.level;
  const v = new THREE.Vector3();
  return (c, geo) => {
    if (OVEN.on) return { Tg: S.ovenT, h: 15, Trad: S.ovenT };
    if (st === 'move' || st === 'bench') return AIR;
    v.set(geo.cx[c], geo.cy[c], geo.cz[c]).applyMatrix4(M);
    if (st === 'forge') { const q = v.clone().applyMatrix4(inv), r = Math.hypot(q.x, q.y - forge.y); if (r < forge.chamber.r && Math.abs(q.z) < forge.chamber.len / 2) return { Tg: FG.T, h: 30, Trad: FG.T }; return AIR; }
    if (st === 'quench') { if (v.y < top) return { Tg: QUENCH[S.medium].T, h: QUENCH[S.medium].h, Trad: QUENCH[S.medium].T }; return AIR; }
    if (st === 'anvil' && BL.place === 'horn') return AIR;   // styk z rogiem to linia — pominięty
    if (st === 'anvil') { const zb = geo.zb[c]; const lift = v.y - FACE_Y - (geo.cz[c] - zb); const on = BL.rot === 0 && lift < 0.0015 && Math.abs(v.x) < 0.15; return on ? { Tg: 20, h: 10, Trad: 20, contact: 500, Tc: 20 } : AIR; }
    return AIR;
  };
}

  return { _v, envFn, turnStation, newBillet, AIR, OVEN, placeBillet, goStation };
}
