// Kuźnia — młot, kleszcze i ręce

import * as THREE from '../../../vendor/three/three.module.js';
import { makeHammer, makeTongs } from '../../models/workshop/forge-tools.js';
import { makeArm, POSES, lerpPose } from '../../models/human/fps-hands.js';
import { disposeObject } from '../../render/dispose.js';

export function forgeTools({ shop, S, scene, MATS, mat, EYE, FACE_Y, BL, strike }) {
function buildHammer() { if (shop.hammer) { scene.remove(shop.hammer.group); disposeObject(shop.hammer.group, { materials: false }); } shop.hammer = makeHammer(MATS, { kind: S.hammer }); scene.add(shop.hammer.group); shop.hammer.group.matrixAutoUpdate = false; }
const tongs = makeTongs(MATS); scene.add(tongs.group); tongs.group.matrixAutoUpdate = false;
const skin = new THREE.MeshPhysicalMaterial({ color: 0xc58c63, roughness: 0.5, sheen: 0.5, sheenColor: 0xff9e80, sheenRoughness: 0.55, clearcoat: 0.05 });
const nail = new THREE.MeshPhysicalMaterial({ color: 0xe6b9a8, roughness: 0.3, clearcoat: 0.6 });
const sleeve = mat('canvas', { color: '#4a3b2c', color2: '#2e241a' }); for (const t of ['map', 'normalMap', 'roughnessMap']) if (sleeve[t]) { sleeve[t].wrapS = sleeve[t].wrapT = THREE.RepeatWrapping; sleeve[t].repeat.set(4, 5); }
const arms = [makeArm({ side: 1, skin, nail, sleeve }), makeArm({ side: -1, skin, nail, sleeve })];
for (const a of arms) scene.add(a.group);
const GRIP = lerpPose(POSES.relaxed, POSES.fist, 0.82);
const palmC = new THREE.Vector3(0, 0.05, 0.0185);
// dłoń na trzonku: kciuk w stronę głowy (X), palce owinięte w dół (Y), wnętrze dłoni do trzonka (Z); lewa — z odbiciem
function handOn(at, dir, side) {
  const X = dir.clone().normalize(), up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3().crossVectors(X, up).normalize();
  if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
  const Z = right.clone().multiplyScalar(side > 0 ? -1 : 1), Y = new THREE.Vector3().crossVectors(Z, X).multiplyScalar(side > 0 ? 1 : -1);
  const R = new THREE.Matrix4().makeBasis(side > 0 ? X : X, Y, Z);
  return R.setPosition(at.clone().sub(palmC.clone().applyMatrix4(R)).addScaledVector(Z, -0.02));
}
const bodyM = () => new THREE.Matrix4().makeTranslation(EYE.x, EYE.y, EYE.z).multiply(new THREE.Matrix4().makeRotationY(shop.cam.yaw));
const bodyPt = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(bodyM());
const SHOULDER = (s) => bodyPt(s * 0.2, -0.29, 0.08), POLE = (s) => new THREE.Vector3(s * 0.75, -1, 0.35).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), shop.cam.yaw);

function placeTools(dt) {
  const M = BL.M;
  // koniec kęsa w kleszczach: środek przekroju i = 0 (koniec −x układu kęsa)
  const n0 = shop.billet.id(0, (shop.billet.NY / 2) | 0, (shop.billet.NZ / 2) | 0), tip = new THREE.Vector3(shop.billet.P[n0 * 3] - 0.012, shop.billet.P[n0 * 3 + 1], shop.billet.P[n0 * 3 + 2]).applyMatrix4(M);
  const zAxis = new THREE.Vector3().setFromMatrixColumn(M, 2).normalize();
  // kleszcze: od szczęk w stronę lewej dłoni (lewa przed kowalem, nisko)
  const handL = bodyPt(-0.22, -0.62, -0.32);
  const dirT = handL.clone().sub(tip).normalize();
  const Zt = dirT, Yt = zAxis.clone().addScaledVector(Zt, -zAxis.dot(Zt)).normalize(), Xt = new THREE.Vector3().crossVectors(Yt, Zt);
  tongs.group.matrix.makeBasis(Xt, Yt, Zt).setPosition(tip); tongs.group.matrixWorldNeedsUpdate = true;
  tongs.open((shop.billet._H || 0.02) / 2);
  const gripL = tip.clone().addScaledVector(dirT, 0.4);
  // młot
  const H = shop.hammer.handle;
  let target = shop.aim.hit ? shop.aim.p.clone() : new THREE.Vector3(0.0, FACE_Y + 0.03, -0.05);
  if (BL.station !== 'anvil') target = bodyPt(0.25, -0.75, -0.25);
  let lift = BL.station === 'anvil' ? shop.hammerUp : 0.02;
  if (shop.swing) { shop.swing.t += dt; const s2 = shop.swing.t / shop.swing.dur; lift = shop.swing.from * (1 - s2 * s2); if (s2 >= 1) { lift = 0; strike(); shop.swing = null; } }
  // trzonek: głowa nad celem (uniesiona o „lift”), trzonek od głowy do dłoni — w stronę kowala, w prawo i w dół
  const fwd = new THREE.Vector3(-Math.sin(shop.cam.yaw), 0, -Math.cos(shop.cam.yaw)), right = new THREE.Vector3(Math.cos(shop.cam.yaw), 0, -Math.sin(shop.cam.yaw)), UP = new THREE.Vector3(0, 1, 0);
  // przy uderzeniu trzonek prawie poziomo (dłoń z prawej, bliżej kowala); zamach — obrót głowy wokół nadgarstka o kąt
  // θ = lift/H (łuk), nadgarstek przy tym trochę się unosi
  const dH = fwd.clone().multiplyScalar(0.85).addScaledVector(right, -0.4).normalize();
  const h0 = target.clone().addScaledVector(UP, 0.056 * Math.cbrt(shop.hammer.mass)), th = Math.min(1.5, lift / H);
  const wrist = h0.clone().addScaledVector(dH, -H).addScaledVector(UP, 0.02 + lift * 0.35);
  const d = dH.clone().multiplyScalar(Math.cos(th)).addScaledVector(UP, Math.sin(th));
  const Zh = d, Yh = UP.clone().multiplyScalar(Math.cos(th)).addScaledVector(dH, -Math.sin(th)), Xh = new THREE.Vector3().crossVectors(Yh, Zh);
  shop.hammer.group.matrix.makeBasis(Xh, Yh, Zh).setPosition(wrist); shop.hammer.group.matrixWorldNeedsUpdate = true;
  const atBench = BL.station === 'bench' && BL.fade >= 1;
  tongs.group.visible = !atBench;
  const restL = bodyPt(-0.2, -0.68, -0.3);
  const Mr = handOn(wrist.clone().addScaledVector(d, 0.07), d, 1), Ml = atBench ? handOn(restL, fwd.clone().addScaledVector(right, 0.3), -1) : handOn(gripL, dirT.clone().negate(), -1);
  arms[0].hand.pose(GRIP); arms[1].hand.pose(GRIP);
  arms[0].update(SHOULDER(1), Mr, POLE(1)); arms[1].update(SHOULDER(-1), Ml, POLE(-1));
}

  return { buildHammer, placeTools, tongs, arms };
}
