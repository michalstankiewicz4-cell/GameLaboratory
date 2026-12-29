// Starzenie: rust — wypieka się w mapach (MatKit).
export default {
  id: 'rust', group: 'ageing', label: 'Rust', note: 'Patches and streaks running down.',
  fields: { amount: { label: 'Amount', type: 'range', min: 0, max: 1, step: 0.01, def: 0.5 } },
  bake(d, v) { d.rust = v.amount; },
};
