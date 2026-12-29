// Prześwitywanie: światło zza powierzchni ją rozjaśnia — liść, papier, wosk (js/render/translucency.js).
import { translucent } from '../../../translucency.js';
const rgb = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export default {
  id: 'through', group: 'light', label: 'Glow from behind', note: 'Light behind the surface makes it glow: a leaf, paper, wax. Turn the sun behind the shape.',
  fields: { amount: { label: 'Strength', type: 'range', min: 0, max: 2, step: 0.05, def: 0.8 }, tint: { label: 'Colour', type: 'color', def: '#ff9a5c' } },
  build(m, v) { translucent(m, { amount: v.amount, tint: rgb(v.tint) }); },
  apply(m, v) { if (m.userData.translucency) m.userData.translucency.value.fromArray(rgb(v.tint)).multiplyScalar(v.amount); },
};
