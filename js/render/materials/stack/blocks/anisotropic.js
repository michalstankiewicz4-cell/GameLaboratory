// Kierunkowy połysk: rysy w jedną stronę rozciągają błysk w poprzek (stal szczotkowana, płyta, włosy).
export default {
  id: 'anisotropic', group: 'reflect', label: 'Directional shine', note: 'Fine scratches in one direction stretch the glint across them, as on brushed steel. Best seen on metal.', physical: true,
  fields: { amount: { label: 'Strength', type: 'range', min: 0, max: 1, step: 0.01, def: 0.8 }, turn: { label: 'Direction', type: 'range', min: 0, max: 180, step: 1, def: 0, unit: '°' } },
  apply(m, v) { m.anisotropy = Math.max(v.amount, 1e-3); m.anisotropyRotation = v.turn * Math.PI / 180; },
};
