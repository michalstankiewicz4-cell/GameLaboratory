// Tęczowy nalot: interferencja w cienkiej warstwie — barwa zależy od jej grubości (nm) i kąta patrzenia.
export default {
  id: 'iridescence', group: 'reflect', label: 'Rainbow film', note: 'A film thinner than a wave of light: oil, a soap bubble, overheated steel. The colour comes from its thickness.', physical: true,
  fields: { amount: { label: 'Strength', type: 'range', min: 0, max: 1, step: 0.01, def: 1 }, nm: { label: 'Film thickness', type: 'range', min: 100, max: 900, step: 5, def: 380, unit: ' nm' }, ior: { label: 'Refraction', type: 'range', min: 1.1, max: 2.4, step: 0.01, def: 1.4 } },
  apply(m, v) { m.iridescence = Math.max(v.amount, 1e-4); m.iridescenceIOR = v.ior; m.iridescenceThicknessMinimum = m.iridescenceThicknessMaximum = v.nm; },
};
