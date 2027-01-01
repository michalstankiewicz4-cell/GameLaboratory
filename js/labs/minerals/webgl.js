// Laboratorium minerałów na WebGL (strona labs/minerals.html): renderer, potok kamery i mapa otoczenia.
// create() → { renderer, look, pmrem, skin (null — materiały modelu bez zmian), name, finish() — czeka, aż karta skończy rysować }
import * as THREE from '../../../vendor/three/three.module.js';
import { LookPipeline } from '../../render/sea/look.js';
import { envOnlyReflections } from '../../render/env-reflections.js';

export async function create() {
  envOnlyReflections();   // światło nieba odbija się raz — w mapie otoczenia
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }), gl = renderer.getContext(), px = new Uint8Array(4);
  return { renderer, look: new LookPipeline(renderer), pmrem: new THREE.PMREMGenerator(renderer), skin: null, name: 'WebGL', finish: async () => { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } };
}
