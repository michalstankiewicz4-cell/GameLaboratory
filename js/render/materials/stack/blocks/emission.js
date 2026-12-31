// Emisja: powierzchnia świeci sama — cała, w zagłębieniach albo na wypukłościach wzoru. Nie oświetla innych rzeczy.
const W = [['all', 'Everywhere'], ['low', 'In the hollows'], ['high', 'On the raised parts']];
export default {
  id: 'emission', group: 'emission', label: 'Emission', note: 'Glows by itself, also in the dark. Hollows and raised parts need a pattern. It does not light other things.',
  needs: (v) => (v.where === 'low' || v.where === 'high' ? 'maps' : null),   // bez wzoru nie ma zagłębień ani wypukłości
  fields: { color: { label: 'Colour', type: 'color', def: '#ff7a1a' }, amount: { label: 'Strength', type: 'range', min: 0, max: 10, step: 0.1, def: 2 }, where: { label: 'Where', type: 'choice', options: W, def: 'all' }, level: { label: 'Level', type: 'range', min: 0, max: 1, step: 0.01, def: 0.42 } },
  uniforms: () => ({ skGlow: { value: 0.42 } }), variant: (v) => v.where,
  glsl: (v) => (v.where === 'all' ? {} : { head: 'uniform float skGlow;', emissive: `  totalEmissiveRadiance *= ${v.where === 'low' ? '1.0 - ' : ''}smoothstep(skGlow - 0.05, skGlow + 0.05, sk.height);` }),
  apply(m, v, U) { m.emissive.set(v.color); m.emissiveIntensity = v.amount; U.skGlow.value = v.level; },
};
