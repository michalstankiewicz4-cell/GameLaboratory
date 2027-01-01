// Kuźnia — celowanie myszką i uderzenie

import * as THREE from '../../../vendor/three/three.module.js';
import { HAMMERS } from '../../models/workshop/forge-tools.js';
import { play as sfxPlay } from '../../audio/sfx/sfxkit.js';
import { T } from '../building-materials/lang.js';

export function forgeStrike({ scene, shop, S, camera, anvil, AZ, BL, clamp, HORN, hornX, spawn, audioOn }) {
/* ---------------- celowanie i uderzenie ---------------- */
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(0, -0.3);
const marker = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8, depthTest: false }));
marker.renderOrder = 10; scene.add(marker);
const peenMarker = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.35, depthTest: false, side: THREE.DoubleSide }));
peenMarker.renderOrder = 10; scene.add(peenMarker);
function updateAim() {
  shop.aim.hit = false; marker.visible = peenMarker.visible = false;
  if (BL.station !== 'anvil' || BL.fade < 1) return;
  ray.setFromCamera(mouse, camera);
  const hits = ray.intersectObject(shop.view.mesh, false);
  // pierwsze trafienie od góry (także pochylona ściana skręconego kęsa) — młot uderza z góry
  const h = hits.find((q) => q.face && new THREE.Vector3().copy(q.face.normal).transformDirection(shop.view.mesh.matrixWorld).y > 0.15);
  if (!h) return;
  shop.aim.hit = true; shop.aim.p.copy(h.point); shop.aim.n.set(0, 1, 0);
  const R = HAMMERS[S.hammer].face / 2;
  // na rogu: nad rogiem (obuch nad osią) — wyciąganie (żółty), obok — gięcie wokół rogu (niebieski)
  shop.aim.bend = BL.place === 'horn' && Math.abs(h.point.z - AZ) >= R;
  const onAnvil = BL.place === 'horn' || (Math.abs(h.point.x - anvil.group.position.x) < 0.15 && Math.abs(h.point.z - anvil.group.position.z) < 0.0475 + 0.01);
  shop.aim.onAnvil = onAnvil;
  const mc = !onAnvil ? 0xe0645a : shop.aim.bend ? 0x8ad4ff : 0xffe08a;
  marker.material.color.set(mc); peenMarker.material.color.set(mc);
  if (S.face === 'flat' || shop.aim.bend) { marker.visible = true; marker.position.copy(h.point).add(new THREE.Vector3(0, 0.0008, 0)); marker.rotation.set(-Math.PI / 2, 0, 0); marker.scale.setScalar(R); }
  else { peenMarker.visible = true; peenMarker.position.copy(h.point).add(new THREE.Vector3(0, 0.0008, 0)); peenMarker.rotation.set(-Math.PI / 2, 0, 0); peenMarker.scale.set(S.face === 'peen' ? 0.006 : 0.05, S.face === 'peen' ? 0.05 : 0.006, 1); }
}
function startSwing() {
  if (shop.swing || BL.station !== 'anvil' || !shop.aim.hit) return;
  if (!shop.aim.onAnvil) { shop.cutMsg = '!' + T('Poza kowadłem — przesuń kęs (W / S).', 'Off the anvil — slide the billet (W / S).'); return; }
  shop.swing = { t: 0, dur: 0.12 + shop.hammerUp * 0.25, from: shop.hammerUp, at: shop.aim.p.clone() };
}
// prędkość obucha z wysokości zamachu: przy pełnym zamachu (0,5 m) — prędkość typowa dla młota (HAMMERS.v, szacunek:
// młotek 1 kg ok. 5 m/s), mniejszy zamach — v ∝ √h
function strike() {
  const K = HAMMERS[S.hammer], v = K.v * Math.sqrt(clamp(shop.swing.from, 0.02, 0.5) / 0.5);
  const inv = new THREE.Matrix4().copy(BL.M).invert(), p = shop.swing.at.clone().applyMatrix4(inv);
  const upL = new THREE.Vector3(0, 1, 0).transformDirection(inv);
  const up = Math.abs(upL.z) > Math.abs(upL.y) ? (upL.z > 0 ? 0 : 2) : (upL.y > 0 ? 1 : 3);
  const Lt = [[0, 1, 0], [0, 0, -1], [0, -1, 0], [0, 0, 1]][up];
  let r;
  if (BL.place === 'horn') {
    const hx = hornX(), cp = new THREE.Vector3(hx, HORN.top(hx), AZ).applyMatrix4(inv), R = HORN.r(hx);
    if (Math.abs(shop.swing.at.z - AZ) < K.face / 2) r = shop.billet.blow({ x: p.x, l: p.x * Lt[0] + p.y * Lt[1] + p.z * Lt[2], up, face: S.face, v, m: K.m, R: K.face / 2, anvilM: anvil.mass, support: { x: cp.x, R } });
    else { const ax = new THREE.Vector3(1, 0, 0).transformDirection(inv); r = shop.billet.bend({ x: p.x, xc: cp.x, p: [p.x, p.y, p.z], cp: [cp.x, cp.y, cp.z], axis: [ax.x, ax.y, ax.z], R, up, v, m: K.m, anvilM: anvil.mass }); }
  } else r = shop.billet.blow({ x: p.x, l: p.x * Lt[0] + p.y * Lt[1] + p.z * Lt[2], up, face: S.face, v, m: K.m, R: K.face / 2, anvilM: anvil.mass });
  shop.lastBlow = { ...r, v };
  if (r.ok) {
    const Tm = r.T;
    if (audioOn()) sfxPlay({ sound: 'impact', params: { material: 0, strength: clamp(0.25 + v / 10, 0.2, 1) * (Tm > 700 ? 0.7 : 1) } }, { at: [shop.swing.at.x, shop.swing.at.y, shop.swing.at.z], ref: 3, gain: 0.9 });
    // zgorzelina odpryskuje spod młota (gorące płatki)
    if (Tm > 600 && r.type !== 'bend') for (let k = 0; k < 18; k++) spawn(shop.swing.at, new THREE.Vector3((Math.random() - 0.5) * 2.4, 0.6 + Math.random() * 1.6, (Math.random() - 0.5) * 2.4), Tm - 80 * Math.random(), 'flake');
    shop.cutMsg = r.warn.includes('cold') ? '!' + T('Za zimno — stal pęka! Wróć do pieca.', 'Too cold — the steel cracks! Back to the forge.') : r.warn.includes('burn') ? '!' + T('Przepalenie — stal się sypie.', 'Burning — the steel crumbles.') : '';
  }
  shop.ui.billet();
}

  return { strike, mouse, startSwing, updateAim, ray };
}
