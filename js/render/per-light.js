// Własny dodatek do światła każdej lampy w materiale Three.js (MeshStandardMaterial, MeshPhysicalMaterial) — raz napisany, działa
// na WebGL i WebGPU, niesie cień lampy i łączy się z innymi łatkami (js/render/translucency.js, własny onBeforeCompile):
//   perLight(material, { name, pars, body, uniforms })
//     name — litery, jedna nazwa na rodzaj dodatku (też klucz programu); pars — deklaracje (uniformy, varyings, funkcje);
//     body — GLSL, który dodaje do `directDiffuse`; zna: lightDir, lightColor, N, V (układ widoku) i diffuse (barwa powierzchni).
// Używają: światło w skórze (js/render/skin/skin-light.js) i połysk włosów (js/render/hair/strands.js).
import * as THREE from '../../vendor/three/three.module.js';

const ANCHOR = 'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', INCLUDE = '#include <lights_physical_pars_fragment>';

export function perLight(m, { name, pars = '', body, uniforms = {} }) {
  if (!/^[A-Z][A-Za-z]*$/.test(name || '') || !body) throw new Error('perLight: a name (letters, a capital first) and a body');
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey, fn = `gameLabDirect${name}`;
  const own = `${pars}\nvoid ${fn}( const in vec3 lightDir, const in vec3 lightColor, const in vec3 N, const in vec3 V, const in vec3 diffuse, inout vec3 directDiffuse ) {\n${body}\n}\n`;
  const call = `${ANCHOR}\n\t${fn}( directLight.direction, directLight.color, geometryNormal, geometryViewDir, material.diffuseContribution, reflectedLight.directDiffuse );`;
  m.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    Object.assign(sh.uniforms, uniforms);
    let f = sh.fragmentShader;
    // inna łatka mogła już rozwinąć ten fragment; na WebGPU wystarczy sama funkcja — woła ją tłumacz (js/render/gpu/glsl/materials.js)
    if (f.includes(ANCHOR)) f = f.replaceAll(ANCHOR, call).replace('#ifdef GPU_RENDERER\n', `${own}#ifdef GPU_RENDERER\n`);
    else f = f.replace(INCLUDE, `${own}#ifndef GPU_RENDERER\n${THREE.ShaderChunk.lights_physical_pars_fragment.replace(ANCHOR, call)}\n#endif\n`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = function () { return (prevKey ? prevKey.call(this) : '') + '|per' + name; };
  m.needsUpdate = true;
  return m;
}
