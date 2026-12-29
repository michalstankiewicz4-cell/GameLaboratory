// Starzenie: dirt — wypieka się w mapach (MatKit).
export default {
  id: 'dirt', group: 'ageing', label: 'Dirt', note: 'Settles in the low places and in patches.',
  fields: { amount: { label: 'Amount', type: 'range', min: 0, max: 1, step: 0.01, def: 0.5 } },
  bake(d, v) { d.dirt = v.amount; },
};
