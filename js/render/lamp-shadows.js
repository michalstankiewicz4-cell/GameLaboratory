// Cienie lamp we wnętrzach: w modelu bywa kilkanaście lamp, a karta mieści w jednym materiale tylko kilka map cieni
// (16 tekstur na materiał) — cień rzucają te najbliżej kamery. Liczba lamp z cieniem jest stała, więc zmiana lampy nie
// przelicza shaderów; mapa nieruchomego wnętrza liczy się raz, gdy lampa wchodzi do wyboru (albo po refresh()).
// Wielkość świecącej powierzchni podaje model: light.userData.lampSize (promień, m) — z niej wynika miękkość cienia
// (softLamp, js/render/shadows.js).
// createLampShadows(root, { max = 4, map = 512, still = true, renderer }) → { lamps, active, update(camera), refresh(), setMax(n), dispose() }
//   root — grupa z lampami (SpotLight, PointLight; bez tych z userData.noShadow — poświata ekranu, neonu); max — najwięcej lamp z cieniem naraz (0 — bez cieni);
//   renderer — do zwalniania map (bez niego mapy świateł punktowych zostają na karcie); still — nic się nie rusza: mapy tylko na żądanie; update co klatkę (wybór lamp najwyżej co 0,25 s)
import * as THREE from '../../vendor/three/three.module.js';
import { softLamp, dropShadowMap } from './shadows.js';

export const MAX_LAMPS = 4;
const SPARE = 4;
const EVERY = 250, KEEP = 0.8;   // ms; lampa już wybrana liczy się jak o 20 % bliższa (bez przeskakiwania na granicy)

export function createLampShadows(root, { max = MAX_LAMPS, map = 512, still = true, renderer = null } = {}) {
  const lamps = []; root.traverse((o) => { if ((o.isPointLight || o.isSpotLight) && !o.userData.noShadow) lamps.push(o); });
  // cieniami tych lamp rządzi teraz wybór: gaszone na początku, a ustawienia lampy wracają w dispose()
  const was = new Map(lamps.map((l) => { const s = l.shadow; return [l, { cast: l.castShadow, radius: s.radius, bias: s.bias, normalBias: s.normalBias, near: s.camera.near, far: s.camera.far, map: s.mapSize.clone(), auto: s.autoUpdate }]; })), eye = new THREE.Vector3(), p = new THREE.Vector3();
  let n = 0, active = new Set(), last = -Infinity;
  // mapy lamp, które zeszły z wyboru: najwyżej SPARE ostatnich zostaje (powrót do lampy bez liczenia od nowa), starsze są zwalniane
  const idle = [], retire = (keep) => { while (idle.length > keep) dropShadowMap(idle.shift(), renderer); };
  const clampMax = (v) => Math.max(0, Math.min(MAX_LAMPS, lamps.length, Math.round(Number.isFinite(v) ? v : 0)));
  n = clampMax(max); for (const l of lamps) l.castShadow = false;
  const lit = (l) => { if (!(l.intensity > 0)) return false; for (let o = l; o; o = o === root ? null : o.parent) if (!o.visible) return false; return true; };   // zgaszona lampa nie zajmuje miejsca
  function pick(camera) {
    eye.setFromMatrixPosition(camera.matrixWorld);
    const list = lamps.filter(lit).map((l) => ({ l, d: p.setFromMatrixPosition(l.matrixWorld).distanceTo(eye) * (active.has(l) ? KEEP : 1) })).sort((a, b) => a.d - b.d).slice(0, n).map((x) => x.l);
    const next = new Set(list);
    for (const l of active) if (!next.has(l)) { l.castShadow = false; idle.push(l); }
    for (const l of next) { const i = idle.indexOf(l); if (i >= 0) idle.splice(i, 1); }
    for (const l of list) if (!active.has(l)) softLamp(l, { size: l.userData.lampSize ?? 0.05, map, still, renderer });
    active = next; retire(n ? SPARE : 0);
  }
  return {
    lamps, get active() { return [...active]; }, get max() { return n; },
    update(camera) { const now = performance.now(); if (now - last < EVERY) return; last = now; pick(camera); },
    refresh() { for (const l of active) l.shadow.needsUpdate = true; },   // po zmianie wnętrza
    setMax(v) { n = clampMax(v); last = -Infinity; },
    dispose() { for (const [l, w] of was) { const s = l.shadow; dropShadowMap(l, renderer); l.castShadow = w.cast; s.radius = w.radius; s.bias = w.bias; s.normalBias = w.normalBias; s.mapSize.copy(w.map); s.autoUpdate = w.auto; s.needsUpdate = true; s.camera.near = w.near; s.camera.far = w.far; s.camera.updateProjectionMatrix(); } active.clear(); idle.length = 0; },
  };
}
