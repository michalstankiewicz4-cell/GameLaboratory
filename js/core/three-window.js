// Three.js jako window.THREE — samo Three.js, bez pomocników three-global.js (LIGHT_SCALE, srgbColor). Dla kitów pisanych
// pod globalne THREE (np. TrainKit) na stronach z grafiką z Battle. Importować jako pierwszy moduł strony.
import * as THREE from '../../vendor/three/three.module.js';
if (!window.THREE) window.THREE = THREE;
export default THREE;
