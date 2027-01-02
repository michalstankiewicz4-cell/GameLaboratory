// Światło w skórze: pod powierzchnią rozchodzi się najdalej czerwień, potem zieleń, najmniej błękit, więc granica światła
// i cienia na skórze jest miękka i cieplejsza. Przybliżenie „wrap”: każda barwa światła sięga poza linię cienia o swoją
// szerokość. Dokłada się do światła bezpośredniego każdej lampy i niesie jej cień (js/render/per-light.js).
//   skinLight(material, { width: [r, g, b], amount }) — width: sięganie poza linię cienia (0…1), amount: siła (0…1)
import * as THREE from '../../../vendor/three/three.module.js';
import { perLight } from '../per-light.js';

export function skinLight(m, { width = [0.34, 0.14, 0.08], amount = 1 } = {}) {
  const uSkinWidth = { value: new THREE.Vector3(...width).multiplyScalar(amount) };
  m.userData.skinWidth = uSkinWidth;
  return perLight(m, { name: 'Skin', uniforms: { uSkinWidth }, pars: 'uniform vec3 uSkinWidth;', body: `
	float skinNL = dot( N, lightDir );
	vec3 skinW = max( ( skinNL + uSkinWidth ) / ( 1.0 + uSkinWidth ), 0.0 ) - max( skinNL, 0.0 );
	directDiffuse += lightColor * diffuse * max( skinW, 0.0 ) * RECIPROCAL_PI;` });
}
