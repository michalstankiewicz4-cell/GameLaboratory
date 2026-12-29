// Lakier: gładka bezbarwna warstwa na wierzchu, równa nad nierównościami.
export default {
  id: 'coat', group: 'reflect', label: 'Lacquer', note: 'A smooth clear layer on top, even over a rough pattern.', physical: true,
  fields: { amount: { label: 'Strength', type: 'range', min: 0, max: 1, step: 0.01, def: 1 }, rough: { label: 'Roughness', type: 'range', min: 0, max: 1, step: 0.01, def: 0.05 } },
  apply(m, v) { m.clearcoat = Math.max(v.amount, 1e-4); m.clearcoatRoughness = v.rough; },   // zero wyłączyłoby warstwę w Three.js, czyli zmieniło program
};
