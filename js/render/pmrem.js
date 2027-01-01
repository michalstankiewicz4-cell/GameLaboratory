// Mapa otoczenia (odbicia i światło z otoczenia) ze sceny — pmremFor(renderer) → generator właściwy dla renderera:
// WebGLRenderer bierze PMREMGenerator z three.module.js, WebGPU swój własny (js/render/gpu/renderer.js go podaje).
import * as THREE from '../../vendor/three/three.module.js';
export const pmremFor = (renderer) => new (renderer.PMREMGenerator || THREE.PMREMGenerator)(renderer);
