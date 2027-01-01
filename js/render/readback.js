// Liczby z karty od razu (readRenderTargetPixels): WebGPU oddaje piksele dopiero po chwili, więc małe shadery, których wynik
// potrzebny jest natychmiast (pokrycie planety wodą, wysokości gruntu planety), liczy wtedy osobny, ukryty renderer WebGL.
//   readbackRenderer(renderer) → ten sam renderer na WebGL, ukryty na WebGPU (jeden na stronę, powstaje przy pierwszym użyciu)
import * as THREE from '../../vendor/three/three.module.js';
let hidden = null;
export function readbackRenderer(renderer) {
  if (!renderer.isWebGPURenderer) return renderer;
  if (!hidden) { hidden = new THREE.WebGLRenderer({ antialias: false }); hidden.setSize(2, 2); } return hidden;
}
