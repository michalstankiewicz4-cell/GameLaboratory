// Meszek: jasny brzeg tkaniny — włoski łapią światło pod ostrym kątem (aksamit, filc).
export default {
  id: 'sheen', group: 'reflect', label: 'Fabric fuzz', note: 'Tiny hairs catch the light at the edges: velvet, felt.', physical: true,
  fields: { color: { label: 'Colour', type: 'color', def: '#ffd9c2' }, amount: { label: 'Strength', type: 'range', min: 0, max: 1, step: 0.01, def: 1 }, rough: { label: 'Roughness', type: 'range', min: 0.05, max: 1, step: 0.01, def: 0.4 } },
  apply(m, v) { m.sheen = Math.max(v.amount, 1e-4); m.sheenColor.set(v.color); m.sheenRoughness = v.rough; },
};
