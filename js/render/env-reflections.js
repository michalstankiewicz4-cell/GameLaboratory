// Odbicia tylko z mapy otoczenia. Od Three.js r188 powierzchnie odbijają też światło nieba i rozproszone
// (HemisphereLight, AmbientLight). Tam, gdzie jest mapa otoczenia, to drugie odbicie tego samego światła, bez zasłaniania
// przez ściany: szkło, wnętrza i ciemne powierzchnie bledną. Światło nieba zostaje wtedy tylko w świetle rozproszonym.
//   ENV_ONLY                GLSL wstawiany przed <lights_fragment_maps> — dla jednego materiału (szkło ChemKit)
//   envOnlyReflections()    cała strona: poprawka fragmentu Three.js, przed pierwszym rysowaniem (scena bazowa,
//                           terrarium, zwierzęta, kuźnia, minerały)
import * as THREE from '../../vendor/three/three.module.js';

export const ENV_ONLY = `#if defined( RE_IndirectSpecular ) && defined( USE_ENVMAP )
	radiance = vec3( 0.0 ); clearcoatRadiance = vec3( 0.0 );
#endif
`;
export function envOnlyReflections() {
  const C = THREE.ShaderChunk;
  if (!C.lights_fragment_maps.startsWith(ENV_ONLY)) C.lights_fragment_maps = ENV_ONLY + C.lights_fragment_maps;
}
