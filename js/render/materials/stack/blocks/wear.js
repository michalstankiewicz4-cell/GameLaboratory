// Starzenie: wear — wypieka się w mapach (MatKit).
export default {
  id: 'wear', group: 'ageing', label: 'Scratches', note: 'Scratches; on painted metal — chips down to the bare metal.',
  fields: { amount: { label: 'Amount', type: 'range', min: 0, max: 1, step: 0.01, def: 0.4 } },
  bake(d, v) { d.wear = v.amount; },
};
