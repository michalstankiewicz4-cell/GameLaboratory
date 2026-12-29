// Nierówności: mapa normalnych — światło układa się na wzorze, sama powierzchnia zostaje płaska.
export default {
  id: 'bumps', group: 'relief', label: 'Bumps', note: 'The light follows the pattern; the surface itself stays flat.', needs: 'maps',
  fields: { amount: { label: 'Strength', type: 'range', min: 0, max: 3, step: 0.05, def: 1 } },
  uniforms: () => ({ skBump: { value: 1 } }), glsl: { head: 'uniform float skBump;' },
  apply(m, v, U) { U.skBump.value = v.amount; },
};
