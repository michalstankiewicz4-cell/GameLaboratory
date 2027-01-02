// Światło w skórze: pod powierzchnią rozchodzi się najdalej czerwień, potem zieleń, najmniej błękit, więc granica światła
// i cienia na skórze jest miękka i cieplejsza. Przybliżenie „wrap”: każda barwa światła sięga poza linię cienia o swoją
// szerokość. Dokłada się do światła bezpośredniego każdej lampy i niesie jej cień (jak js/render/translucency.js).
//   skinLight(material, { width: [r, g, b], amount }) — width: sięganie poza linię cienia (0…1), amount: siła (0…1)
// Działa z MeshStandardMaterial i MeshPhysicalMaterial, na WebGL i WebGPU; własny onBeforeCompile materiału zostaje (wołany przed
// tym, więc można go łączyć z translucent()).
import * as THREE from '../../../vendor/three/three.module.js';

const ANCHOR = 'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );';
const WRAP = (L, N, color, diffuse, out) => `{
	float skinNL = dot( ${N}, ${L} );
	vec3 skinW = max( ( skinNL + uSkinWidth ) / ( 1.0 + uSkinWidth ), 0.0 ) - max( skinNL, 0.0 );
	${out} += ${color} * ${diffuse} * max( skinW, 0.0 ) * RECIPROCAL_PI;
}`;
const GPU = `void gameLabDirectSkin( const in vec3 lightDir, const in vec3 lightColor, const in vec3 N, const in vec3 V, const in vec3 diffuse, inout vec3 directDiffuse ) ${WRAP('lightDir', 'N', 'lightColor', 'diffuse', 'directDiffuse')}
`;
const INCLUDE = '#include <lights_physical_pars_fragment>';

export function skinLight(m, { width = [0.34, 0.14, 0.08], amount = 1 } = {}) {
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey, uSkinWidth = { value: new THREE.Vector3(...width).multiplyScalar(amount) };
  m.userData.skinWidth = uSkinWidth;
  m.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    sh.uniforms.uSkinWidth = uSkinWidth;
    let f = sh.fragmentShader;
    const own = ANCHOR + WRAP('directLight.direction', 'geometryNormal', 'directLight.color', 'material.diffuseContribution', 'reflectedLight.directDiffuse');
    // translucent() mógł już rozwinąć ten fragment
    if (f.includes(ANCHOR)) f = f.replace('#ifdef GPU_RENDERER\n', '#ifdef GPU_RENDERER\n' + GPU).replaceAll(ANCHOR, own);
    else f = f.replace(INCLUDE, `#ifdef GPU_RENDERER\n${GPU}#else\n${THREE.ShaderChunk.lights_physical_pars_fragment.replace(ANCHOR, own)}\n#endif\n`);
    sh.fragmentShader = 'uniform vec3 uSkinWidth;\n' + f;
  };
  m.customProgramCacheKey = function () { return (prevKey ? prevKey.call(this) : '') + '|skinLight'; };
  m.needsUpdate = true;
  return m;
}
