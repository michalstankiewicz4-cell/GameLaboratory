// Rdzeń strony dębu: wspólny rdzeń (js/labs/shared/nature-core.js) z ustawieniami tej strony.
import * as THREE from '../../../vendor/three/three.module.js';
import { createNatureCore } from '../shared/nature-core.js';
import { height } from './terrain.js';

export const { SKY, SUNVIS, U, WORLD, aimShadow, bakeClouds, bakeEnv, camera, canvas, depthMat, fsMat, fsPass, patch, renderer, scene, shadowOnly, sun, sunNear } = createNatureCore({
  fov: 40, fog: ['.0015', '1.45'], near: { half: 13, depth: 160, bias: -0.0006, normalBias: 0.03 },
  uniforms: {
    uLf: { value: new THREE.Vector4() }, uGs: { value: new THREE.Vector4() }, uTr: { value: new THREE.Vector4(1, 1, .1, 0) }, uAge: { value: 0 }, uGN: { value: new THREE.Vector2() },
  },
  glsl: 'uniform float uAge; uniform vec4 uLf,uGs,uTr;',
  height, map: () => [1, .5, 1],   // łagodna łąka z drzewem na środku, dalej wzgórza (3 jednostki = 1 metr)
});
export { height };
export { C, NOISE, R, SUN, V3, box, clamp, cyl, instGeo, lerp, merge, mergeGeometries, outward, paint, seed, sst, surf } from '../shared/nature-core.js';
