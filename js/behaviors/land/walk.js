// Chodzenie w pierwszej osobie (środowisko ląd; podziemie ma prawa lądu): gracz idzie tam, gdzie patrzy — W / S naprzód
// i wstecz, A / D w bok, mysz obraca głowę (rozglądanie). Ciało: pionowy walec (promień R, wzrost HEIGHT), oczy na EYE.
// Kontakt z tym, co stoi w scenie, przez promienie: poziome na czterech wysokościach (ściany, meble — ślizg wzdłuż
// powierzchni), pionowy w dół (podłoga, schodek do STEP); bez trafienia — teren sceny. Spadanie z przyspieszeniem
// grawitacji środowiska. Siatki z userData.noCollide (np. woda) i niewidoczne nie zatrzymują.
// Bryły zderzeń: model z userData.colliders (grupa prostych brył na warstwie COLLIDE_LAYER — kamera i cienie ich nie
// rysują) jest sprawdzany tylko nimi, bez wchodzenia w szczegółowe siatki (duże wnętrza: setki tysięcy trójkątów
// sklejonych w kilka siatek przez świat — promień po nich kosztowałby kilka ms).
//   createWalk({ x, y, z, yaw }, { scene, ground(x, z), gravity, ignore }) → { state, step(dt, c), camera(cam, target), hud() }
//   c: { forward −1…1, side −1…1, lookX, lookY [rad] }; ignore — korzeń modelu gracza (promienie go pomijają)
import * as THREE from '../../../vendor/three/three.module.js';
import { COLLIDE_LAYER } from '../../core/layers.js';

export { COLLIDE_LAYER };

export const WALK = { SPEED: 1.4, R: 0.3, HEIGHT: 1.8, EYE: 1.65, STEP: 0.3, ACCEL: 10, PITCH: 1.45 };   // m/s chodu, m, 1/s, rad
const HEIGHTS = [WALK.STEP + 0.05, 1.0, WALK.HEIGHT - 0.1, WALK.HEIGHT - 0.005];   // ostatni — czubek głowy (nisko wiszący strop)

export function createWalk(start, { scene, ground = () => 0, gravity = () => 9.81, ignore = null }) {
  const s = { x: start.x, y: start.y, z: start.z, yaw: start.yaw || 0, pitch: 0, vx: 0, vz: 0, vy: 0, onGround: false, speed: 0 };
  const ray = new THREE.Raycaster(), o = new THREE.Vector3(), dir = new THREE.Vector3(), nrm = new THREE.Vector3(), nm3 = new THREE.Matrix3();
  // normalna trafionej ściany w świecie (macierz normalnych — także przy nierównej skali rodziców)
  const wallNormal = (hit) => { nrm.copy(hit.face.normal).applyNormalMatrix(nm3.getNormalMatrix(hit.object.matrixWorld)); nrm.y = 0; return nrm; };
  // krok w poziomie: teren (funkcja wysokości) też ma limit schodka — wyższy próg zatrzymuje, zostaje ruch wzdłuż niego
  const low = (x, z) => { const g = ground(x, z); return g == null || g - s.y <= WALK.STEP; };
  function go2(mx, mz) {
    if (low(s.x + mx, s.z + mz)) { s.x += mx; s.z += mz; } else if (low(s.x + mx, s.z)) { s.x += mx; s.vz = 0; } else if (low(s.x, s.z + mz)) { s.z += mz; s.vx = 0; } else s.vx = s.vz = 0;
  }
  const skip = (obj) => {
    for (let p = obj; p; p = p.parent) { if (p === ignore || !p.visible || p.userData.noCollide) return true; if (p === scene) break; }
    return false;
  };
  ray.layers.enable(COLLIDE_LAYER);
  // trafienia promienia: drzewo sceny, ale model z bryłami zderzeń — tylko one (bez schodzenia w jego siatki)
  const hits = [];
  function cast(obj) {
    if (!obj.visible || obj === ignore || obj.userData.noCollide) return;
    const col = obj.userData.colliders;
    if (col) { col.updateWorldMatrix(true, true); col.traverse((c) => { if (c.isMesh) c.raycast(ray, hits); }); return; }
    if (obj.isMesh && obj.layers.test(ray.layers)) obj.raycast(ray, hits);
    for (const c of obj.children) cast(c);
  }
  const first = () => { hits.length = 0; cast(scene); hits.sort((a, b) => a.distance - b.distance); for (const h of hits) if (h.object.isMesh && h.face && !skip(h.object)) return h; return null; };
  // ruch poziomy: do ściany na odległość R, reszta ruchu wzdłuż jej powierzchni (do trzech odbić)
  function moveH(mx, mz) {
    for (let it = 0; it < 3; it++) {
      const len = Math.hypot(mx, mz); if (len < 1e-7) return;
      dir.set(mx / len, 0, mz / len); let best = null;
      for (const hh of HEIGHTS) { ray.set(o.set(s.x, s.y + hh, s.z), dir); ray.far = len + WALK.R * 5; const hit = first(); if (hit && (!best || hit.distance < best.distance)) best = hit; }
      if (!best) { go2(mx, mz); return; }
      wallNormal(best);
      if (nrm.lengthSq() < 1e-6) return; nrm.normalize(); if (nrm.dot(dir) > 0) nrm.negate();
      // do ściany zostaje R w poprzek niej (promień idzie ukosem: R / cos kąta)
      const go = Math.max(0, best.distance - WALK.R / Math.max(0.2, -nrm.dot(dir)));
      if (go >= len) { go2(mx, mz); return; }   // ściana dalej niż ten krok
      go2(dir.x * go, dir.z * go);
      const rest = len - go; mx = dir.x * rest; mz = dir.z * rest;
      const dn = mx * nrm.x + mz * nrm.z; mx -= nrm.x * dn; mz -= nrm.z * dn;   // ślizg: bez składowej w ścianę
      const hv = Math.hypot(s.vx, s.vz); if (hv > 0) { const dv = s.vx * nrm.x + s.vz * nrm.z; if (dv < 0) { s.vx -= nrm.x * dv; s.vz -= nrm.z * dv; } }
    }
  }
  // odsunięcie od ścian: promienie w ośmiu kierunkach — gdzie ściana bliżej niż R (w poprzek niej), krok od niej
  const AROUND = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(Math.cos(i * Math.PI / 4), 0, Math.sin(i * Math.PI / 4)));
  function pushOut() {
    for (const a of AROUND) {   // na wysokości bioder (niskie przeszkody zatrzymuje moveH)
      ray.set(o.set(s.x, s.y + 1.0, s.z), a); ray.far = WALK.R * 1.5; const hit = first(); if (!hit) continue;
      wallNormal(hit); if (nrm.lengthSq() < 1e-6) continue;
      nrm.normalize(); if (nrm.dot(a) > 0) nrm.negate();
      const gap = hit.distance * -nrm.dot(a); if (gap < WALK.R) { s.x += nrm.x * (WALK.R - gap); s.z += nrm.z * (WALK.R - gap); }
    }
  }
  // podłoga pod stopami: najwyższa powierzchnia do wysokości schodka nad stopami, inaczej teren
  function floorAt() {
    ray.set(o.set(s.x, s.y + WALK.STEP + 0.01, s.z), dir.set(0, -1, 0)); ray.far = 1e4;
    const hit = first(), g = ground(s.x, s.z);
    return Math.max(hit ? hit.point.y : -Infinity, g == null ? -Infinity : g);
  }
  return {
    state: s,
    step(dt, c) {
      s.yaw -= c.lookX || 0; s.pitch = Math.max(-WALK.PITCH, Math.min(WALK.PITCH, s.pitch - (c.lookY || 0)));
      const f = c.forward || 0, sd = c.side || 0, n = Math.max(1, Math.hypot(f, sd));   // po przekątnej nie szybciej, a lekkie wychylenie — wolniej
      const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw);
      // chcę iść: naprzód (−z przy yaw 0) i w prawo; prędkość dochodzi do zadanej (tarcie stóp o podłoże), w powietrzu nie
      const tx = ((-sy) * f + cy * sd) / n * WALK.SPEED, tz = ((-cy) * f - sy * sd) / n * WALK.SPEED;
      if (s.onGround) { const k = 1 - Math.exp(-WALK.ACCEL * dt); s.vx += (tx - s.vx) * k; s.vz += (tz - s.vz) * k; }
      moveH(s.vx * dt, s.vz * dt); pushOut();
      const fl = floorAt();
      s.vy -= gravity() * dt; s.y += s.vy * dt;
      if (s.y <= fl) { s.y = fl; s.vy = 0; s.onGround = true; } else s.onGround = s.y - fl < 0.02;
      s.speed = Math.hypot(s.vx, s.vz);
    },
    // kamera w oczach: położenie i punkt, na który patrzy (cel orbity kamery — tuż przed oczami)
    camera(cam, target) {
      const cp = Math.cos(s.pitch);
      cam.position.set(s.x, s.y + WALK.EYE, s.z);
      target.set(s.x - Math.sin(s.yaw) * cp * 0.1, s.y + WALK.EYE + Math.sin(s.pitch) * 0.1, s.z - Math.cos(s.yaw) * cp * 0.1);
      cam.lookAt(target);
    },
  };
}
