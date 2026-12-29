// Szkło: światło przechodzi i załamuje się, a barwa pogłębia się z grubością (prawo Lamberta–Beera).
export default {
  id: 'glass', group: 'light', label: 'Glass (see-through)', note: 'Light passes and bends; the tint deepens with thickness. The scene is drawn once more.', physical: true,
  fields: {
    amount: { label: 'Transparency', type: 'range', min: 0, max: 1, step: 0.01, def: 1 }, ior: { label: 'Refraction', type: 'range', min: 1, max: 2.4, step: 0.01, def: 1.5 },
    thick: { label: 'Thickness', type: 'range', min: 0, max: 2, step: 0.01, def: 0.6, unit: ' m' }, tint: { label: 'Tint', type: 'color', def: '#cfe8dc' }, reach: { label: 'Clear to', type: 'range', min: 0.05, max: 5, step: 0.05, def: 1.5, unit: ' m' },
  },
  apply(m, v) { m.transmission = Math.max(v.amount, 1e-4); m.ior = v.ior; m.thickness = v.thick; m.attenuationColor.set(v.tint); m.attenuationDistance = v.reach; },
};
