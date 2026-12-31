// DeformKit — zgniecenia przedmiotu świata przedmiotów (land/items.js) jako blacha (środowisko ląd). Przedmiot zostaje
// bryłą sztywną (zgniatarka zmniejsza jego zderzacz wzdłuż osi tłoka: opór z info.crush, kN — js/behaviors/land/machines/
// crusher.js), a wygląd zamiast ściśnięcia skalą daje powłoka DeformKit: płyty po obu stronach zgniatanej osi stają na
// nowych ścianach zderzacza i dociskają blachę (prostopadłościany `plastic`), blacha składa się w fałdy i tak zostaje.
// Powłoka powstaje przy pierwszym zgnieceniu (wcześniej przedmiot nic nie kosztuje), liczy się w swoim wątku, w układzie
// przedmiotu (bez grawitacji — przedmiot niesie świat przedmiotów). Potrzebny opis powłoki w danych modelu (info.shell —
// beczka: js/models/junkyard/shells.js).
//   createItemDeform({ it, near, info, meshScale }) → { scale(s) → true, step(dt), dispose() }
//     it — przedmiot świata przedmiotów (half0, half, anchor), near — model bliski (prefabrykat: jego pierwsze dziecko to
//     model ze środkiem powłoki), info — dane modelu (shell, mass), meshScale — skala obiektu sceny
//   scale(s): wywołuje świat przedmiotów zamiast skalowania modelu (it.deform) — płyty na nowych ścianach zderzacza
//   dispose(): model bliski wraca do siebie (siatki i ułożenie sprzed osadzenia), powłoka i wątek znikają
import * as THREE from '../../../../vendor/three/three.module.js';
import { createShell, makeBox } from './shell.js';
import { shellGeometry } from '../../../models/junkyard/shells.js';

export const ENVIRONMENTS = ['land'];
const PLATE = 0.5, WIDE = 3;   // płyta: pół grubości 0,5 m, pół szerokości 3 m (w układzie przedmiotu)

export function createItemDeform({ it, near, info, meshScale = 1 }) {
  let shell = null, saved = null, broken = false;
  const plates = [];   // [oś, znak, prostopadłościan]
  const _m = new THREE.Matrix4();
  // ściany zderzacza w układzie modelu (przedmiot.mesh): środek zderzacza nad początkiem modelu o pół wysokości (anchor [0, −1, 0])
  const center = (k) => (it.anchor ? -it.anchor[k] * it.half[k] / meshScale : 0);
  function start() {
    // zapamiętaj model bliski (osadzenie przepisuje siatki do układu powłoki i zeruje ułożenia)
    saved = [];
    near.traverse((o) => { saved.push({ o, auto: o.matrixAutoUpdate, m: o.matrix.clone(), p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), g: o.isMesh ? o.geometry : null, cull: o.frustumCulled }); });
    const parent = near.parent; if (parent) parent.remove(near);   // osadzenie w układzie przedmiotu (nie świata)
    near.updateMatrixWorld(true);
    const model = near.children[0] || near;
    let sim = null, made = null;
    try {
      sim = shellGeometry(info.shell).applyMatrix4(model.matrixWorld);
      made = createShell([sim], { mass: info.mass * meshScale ** 3, gravity: 0, worker: true });
      made.embed(near); shell = made;
    } catch (e) { if (made) made.dispose(); restore(); throw e; } finally { if (sim) sim.dispose(); if (parent) parent.add(near); }
  }
  function scale(s) {
    if (!shell && s.every((v) => v >= 0.999)) return true;   // niezgnieciony (np. wczytanie zapisu): bez powłoki
    // powłoki nie dało się zbudować: przedmiot gniecie się skalą, jak bez deformacji (false)
    if (broken) return false;
    if (!shell) { try { start(); } catch (e) { broken = true; console.error('DeformKit: item deformation is off for this item', e); return false; } }
    plates.length = 0;
    for (let k = 0; k < 3; k++) {
      if (s[k] >= 0.999) continue;
      const h = it.half[k] / meshScale, c = center(k);
      for (const sg of [1, -1]) {
        const half = [WIDE, WIDE, WIDE]; half[k] = PLATE;
        const pos = [0, 0, 0]; pos[k] = c + sg * (h + PLATE);
        const b = makeBox(half, _m.makeTranslation(pos[0], pos[1], pos[2]), 0.6); b.plastic = true;
        plates.push(b);
      }
    }
    shell.wake();
    return true;
  }
  function step(dt) {
    if (!shell || !shell.awake || shell.pending || dt <= 0) return;
    shell.step(Math.min(dt, 1 / 30), { ground: null, boxes: plates });
  }
  function dispose() {
    if (!shell) return;
    shell.dispose(); shell = null; plates.length = 0; restore();
  }
  function restore() {
    for (const r of saved) {
      if (r.g && r.o.geometry !== r.g) { r.o.geometry.dispose(); r.o.geometry = r.g; }
      r.o.matrixAutoUpdate = r.auto; r.o.position.copy(r.p); r.o.quaternion.copy(r.q); r.o.scale.copy(r.s); r.o.matrix.copy(r.m); r.o.frustumCulled = r.cull;
    }
    saved = null; near.updateMatrixWorld(true);
  }
  return { scale, step, dispose, get active() { return !!shell; }, stats: () => (shell ? shell.stats() : null) };
}
