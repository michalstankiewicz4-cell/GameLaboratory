// Renderer strony: WebGL (domyślnie) albo WebGPU — adres z ?renderer=webgpu (&backend=webgl2 — ten sam nowy kod na WebGL2,
// czyli to, co zobaczy przeglądarka bez WebGPU). Modele, materiały i shadery są te same (js/render/gpu/, docs/tools/webgpu.md).
//   BACKEND — 'webgl' | 'webgpu' · createRenderer(opcje jak WebGLRenderer) → gotowy renderer · rendererName(r) · finish(r) — czeka, aż karta skończy
// WebGPU uruchamia się asynchronicznie, więc główny renderer powstaje z góry, przy wczytaniu modułu (top-level await), na
// płótnie <canvas id="view"> (albo "viewCanvas") strony albo na własnym; createRenderer oddaje go pierwszemu, kto o takie płótno poprosi.
// Dalsze renderery strony (podglądy, pixel art) zostają na WebGL.
import * as THREE from '../../vendor/three/three.module.js';

const Q = typeof location === 'undefined' ? null : new URLSearchParams(location.search);
export const BACKEND = Q && Q.get('renderer') === 'webgpu' ? 'webgpu' : 'webgl';
let ready = null, canvas = null;
if (BACKEND === 'webgpu') {
  const { createGpuRenderer } = await import('./gpu/renderer.js'); canvas = document.querySelector('canvas#view, canvas#viewCanvas');
  ready = await createGpuRenderer({ webgl2: Q.get('backend') === 'webgl2', canvas });
}
export function createRenderer(opts = {}) {
  if (!ready || (opts.canvas && opts.canvas !== canvas)) return new THREE.WebGLRenderer(opts);
  const r = ready.renderer; r.gameLab = { name: ready.name, finish: ready.finish }; ready = null; return r;
}
export const rendererName = (r) => (r.gameLab ? r.gameLab.name : 'WebGL');
const px = new Uint8Array(4);
export const finish = async (r) => { if (r.gameLab) return r.gameLab.finish(); const gl = r.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
