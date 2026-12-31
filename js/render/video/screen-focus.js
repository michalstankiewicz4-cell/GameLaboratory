// Przybliżenie ekranu: kamera staje na wprost ekranu monitora (CRT albo LCD z VideoKit), tak żeby obraz wypełnił widok
// z małym marginesem — kliknięcie w ekran w laboratorium i w grze. Płynne przejście: lerp położenia i kierunku.
//   monitorOf(obiekt) → grupa monitora (userData.kind === 'crt' lub userData.screen) albo null — od trafionej siatki w górę
//   screenPose(monitor, camera, margin = 1.12) → { position, target, normal } (świat)
//   createFocus(camera) → { to(monitor), back(), active, update(dt) → true, gdy kamera należy do przybliżenia }
//     to() zapamiętuje, skąd kamera przyszła; back() wraca tam płynnie; update woła pętla przed renderem
//     Na czas przybliżenia bliska płaszczyzna kamery schodzi przed ekran (ekran bywa bliżej niż near kamery gracza —
//     wtedy obcięty, widać tylko wnętrze obudowy); po powrocie wraca poprzednia.
import * as THREE from '../../../vendor/three/three.module.js';

export function monitorOf(o) {
  for (let x = o; x; x = x.parent) if (x.userData && (x.userData.kind === 'crt' || x.userData.screen)) return x;
  return null;
}
export function screenPose(monitor, camera, margin = 1.12) {
  const u = monitor.userData, scr = u.screen;
  scr.updateWorldMatrix(true, false);
  const target = new THREE.Vector3().setFromMatrixPosition(scr.matrixWorld);
  const normal = new THREE.Vector3(0, 0, 1).transformDirection(scr.matrixWorld).normalize();
  const e = scr.matrixWorld.elements, H = (u.H || 0.3) * margin * Math.hypot(e[4], e[5], e[6]), W = (u.W || 0.4) * margin * Math.hypot(e[0], e[1], e[2]), fov = camera.fov * Math.PI / 180;
  const dist = Math.max(H / 2 / Math.tan(fov / 2), W / 2 / (Math.tan(fov / 2) * camera.aspect));
  return { target, normal, position: target.clone().addScaledVector(normal, dist) };
}
export function createFocus(camera) {
  let home = null, from = null, goal = null, turned = false,   // home — widok sprzed przybliżenia; from → goal — bieżące przejście
    k = 0, dir = 0, near0 = null, aspect = 0, fov = 0;
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), fwd = new THREE.Vector3();
  const pose = () => { camera.getWorldDirection(fwd); const p = camera.getWorldPosition(new THREE.Vector3()); return { position: p, target: p.clone().add(fwd) }; };   // wszystko w świecie; kamera może stać w grupie
  const here = () => ({ position: pos.clone(), target: look.clone() });   // miejsce w trakcie przejścia
  const nearer = (p) => {
    if (near0 === null) near0 = camera.near;
    const want = Math.max(0.005, Math.min(near0, p.position.distanceTo(p.target) * 0.25));
    if (camera.near !== want) { camera.near = want; camera.updateProjectionMatrix(); }
  };
  const st = {
    get active() { return !!goal; },
    monitor: null,
    to(monitor) {
      const p = screenPose(monitor, camera);
      if (!goal) { home = from = pose(); pos.copy(from.position); look.copy(from.target); k = 0; }
      else if (st.monitor !== monitor || turned) { from = here(); k = 0; }   // z monitora na monitor: przejście od miejsca, w którym jest kamera
      goal = p; st.monitor = monitor; dir = 1; turned = false; aspect = camera.aspect; fov = camera.fov;
      nearer(p);
    },
    back() {
      if (!goal || dir < 0) return;
      if (from !== home) { goal = here(); from = home; k = 1; turned = true; }   // powrót zawsze do widoku sprzed przybliżenia
      dir = -1;
    },
    // → true: kamerę ustawia przybliżenie (pętla nie rusza jej sama)
    update(dt) {
      if (!goal) return false;
      // zmiana proporcji okna albo kąta widzenia w trakcie oglądania: nowy kadr tego samego ekranu, kamera dojeżdża do niego płynnie
      if (dir > 0 && (camera.aspect !== aspect || camera.fov !== fov)) { from = here(); k = 0; goal = screenPose(st.monitor, camera); aspect = camera.aspect; fov = camera.fov; nearer(goal); }
      k = Math.min(1, Math.max(0, k + dir * dt / 0.6));
      const e = k * k * (3 - 2 * k);
      pos.lerpVectors(from.position, goal.position, e); look.lerpVectors(from.target, goal.target, e);
      camera.position.copy(pos); if (camera.parent) { camera.parent.updateWorldMatrix(true, false); camera.parent.worldToLocal(camera.position); } camera.lookAt(look);
      if (dir < 0 && k === 0) {
        goal = null; st.monitor = null; turned = false;
        if (near0 !== null) { camera.near = near0; camera.updateProjectionMatrix(); near0 = null; }
        return true;
      }
      return true;
    },
  };
  return st;
}
