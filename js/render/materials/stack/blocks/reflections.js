// Siła odbić otoczenia (nieba i okolicy); błysk samego słońca zostaje.
export default {
  id: 'reflections', group: 'reflect', label: 'Reflection strength', note: 'How strongly the sky and the surroundings are mirrored; the glint of the sun stays. Off: as in nature.',
  fields: { amount: { label: 'Strength', type: 'range', min: 0, max: 3, step: 0.05, def: 1.6 } },
  uniforms: () => ({ skRefl: { value: 1 } }),
  glsl: { head: 'uniform float skRefl;', radiance: '  #if defined( RE_IndirectSpecular )\n  radiance *= skRefl;\n  #ifdef USE_CLEARCOAT\n  clearcoatRadiance *= skRefl;\n  #endif\n  #endif' },
  apply(m, v, U) { U.skRefl.value = v.amount; },
};
