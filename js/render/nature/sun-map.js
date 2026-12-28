// Mapa cieni słońca do odczytu we własnym shaderze (smugi, pył): czy punkt świata jest w słońcu. Działa z kaskadami sceny bazowej
// (js/render/shadows.js — dwie mapy obok siebie w jednej teksturze) i ze zwykłym DirectionalLight, przy cieniu ostrym i miękkim.
//   sunMap(sun) → { uniforms, defines, update(materiały) → bool — jest mapa } ; w shaderze SUN_MAP (wymaga tych uniformów i definicji):
//     vec3 sunUV(vec3 p) — miejsce punktu na mapie (z < 0: poza mapą), float sunLit(vec3 uv, float bias) — 1 w słońcu, 0 w cieniu
// Macierze są tymi samymi obiektami co w świetle, więc shader dostaje je z tej samej klatki co mapę.
import * as THREE from '../../../vendor/three/three.module.js';

export const SUN_UV = /* glsl */`
uniform mat4 uSMat[SUN_N];
vec3 sunUV(vec3 p){ for(int i=0;i<SUN_N;i++){ vec4 s=uSMat[i]*vec4(p,1.); s.xyz/=s.w; float a=float(i)/float(SUN_N),b=float(i+1)/float(SUN_N); if(s.x>=a&&s.x<=b&&s.y>=0.&&s.y<=1.&&s.z<=1.) return s.xyz; } return vec3(0.,0.,-1.); }
`;
export const SUN_LIT = /* glsl */`
#ifdef SUN_CMP
uniform highp sampler2DShadow uSM; float sunLit(vec3 s,float bias){ return s.z<0.?1.:textureLod(uSM,vec3(s.xy,s.z-bias),0.); }
#else
uniform highp sampler2D uSM; float sunLit(vec3 s,float bias){ return s.z<0.?1.:step(s.z-bias,textureLod(uSM,s.xy,0.).r); }
#endif
`;

export function sunMap(sun) {
  const uniforms = { uSM: { value: null }, uSMat: { value: [new THREE.Matrix4()] } }, defines = { SUN_N: 1, SUN_CMP: 1 };
  return {
    uniforms, defines,
    update(materials) {
      const sh = sun.shadow, map = sh.map && sh.map.depthTexture; if (!map) return false;
      const n = sh.isSunLightShadow ? sh.getViewportCount() : 1, cmp = map.compareFunction != null;
      uniforms.uSM.value = map; uniforms.uSMat.value = n > 1 ? Array.from({ length: n }, (_, i) => sh.getMatrix(i)) : [sh.matrix];
      for (const m of materials) if (m.defines.SUN_N !== n || ('SUN_CMP' in m.defines) !== cmp) { m.defines.SUN_N = n; if (cmp) m.defines.SUN_CMP = 1; else delete m.defines.SUN_CMP; m.needsUpdate = true; }
      return true;
    },
  };
}
