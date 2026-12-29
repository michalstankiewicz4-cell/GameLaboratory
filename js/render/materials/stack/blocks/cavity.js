// Cień w zagłębieniach: do fug i pęknięć dochodzi mniej światła z otoczenia (mapa AO z wysokości).
export default {
  id: 'cavity', group: 'relief', label: 'Shade in the hollows', note: 'Less light from around reaches the joints and cracks.', needs: 'maps',
  fields: { amount: { label: 'Strength', type: 'range', min: 0, max: 2, step: 0.05, def: 1 } },
  uniforms: () => ({ skAo: { value: 1 } }),
  glsl: { head: 'uniform float skAo;', ao: `  float skShade = clamp(1.0 - (1.0 - sk.orm.r) * skAo, 0.0, 1.0); reflectedLight.indirectDiffuse *= skShade;
  #ifdef USE_CLEARCOAT
  clearcoatSpecularIndirect *= skShade;
  #endif
  #ifdef USE_SHEEN
  sheenSpecularIndirect *= skShade;
  #endif
  reflectedLight.indirectSpecular *= computeSpecularOcclusion(saturate(dot(geometryNormal, geometryViewDir)), skShade, material.roughness);` },
  apply(m, v, U) { U.skAo.value = v.amount; },
};
