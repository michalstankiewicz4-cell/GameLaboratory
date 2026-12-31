// Materiały wywodzące się ze wzorca (pomysł właściciela, 2026-12-29). Wzorzec ma wszystkie klocki, wyłączone (cienie
// włączone); materiał zapisuje tylko to, czym się od niego różni. Szkło nie ma więc rdzy — ani jej map, ani jej
// obliczeń — ale można ją w nim włączyć.
//   TEMPLATE         wzorzec: opis z wyłączonymi klockami
//   MATERIALS        { id: { label, …różnice } }: szkło i materiały z biblioteki MatKit (PRESETS), przepisane na klocki
//   material(id)     pełny opis: wzorzec i różnice
//   differences(d)   z pełnego opisu — tylko to, co inne niż we wzorcu
import { PRESETS, KINDS, normalize as matkit } from '../matkit.js';
import { normalize, BLOCKS, fieldsOf } from './stack.js';

export const TEMPLATE = normalize({});

// Materiał MatKit jako klocki: wzór, nierówności, cień w zagłębieniach, a starzenie i lakier tylko, gdy je ma.
function derive(preset) {
  const m = matkit(preset), plain = m.kind === 'metal' && !m.brushed, blocks = {}, d = { label: preset.label, color: m.color, roughness: m.roughness, metalness: m.metalness, blocks };
  if (!plain) blocks.pattern = { on: true, kind: m.kind, color2: m.color2, tile: m.tile, ...Object.fromEntries(KINDS[m.kind].fields.map((f) => [f, m[f]])) };
  for (const k of ['wear', 'dirt', 'rust']) if (m[k] > 0) blocks[k] = { on: true, amount: m[k] };
  if (!plain || m.wear || m.dirt || m.rust) { blocks.bumps = { on: true, amount: m.bump }; blocks.cavity = { on: true }; }
  if (m.coat > 0) blocks.coat = { on: true, amount: m.coat, rough: m.coatRough };
  return d;
}
export const MATERIALS = {
  glass: { label: 'Glass', color: '#ffffff', roughness: 0.02, blocks: { glass: { on: true } } },
  ...Object.fromEntries(Object.entries(PRESETS).filter(([, p]) => p.kind !== 'honey').map(([id, p]) => [id, derive(p)])),   // miód — osobny rodzaj MatKit, klocka nie ma
};
export const material = (id) => { if (id === 'template') return structuredClone(TEMPLATE); if (typeof id !== 'string' || !Object.hasOwn(MATERIALS, id)) throw new Error(`no such material (materials: template, ${Object.keys(MATERIALS).join(', ')})`); return normalize(MATERIALS[id]); };

export function differences(d) {
  const { blocks, ...base } = d, out = {};
  for (const [id, v] of Object.entries(blocks)) {
    if (v.on) { if (!BLOCKS[id].on) out[id] = Object.fromEntries([['on', true], ...Object.keys(fieldsOf(BLOCKS[id], v)).map((k) => [k, v[k]])]); }
    else {   // wyłączony klocek też pamięta swoje suwaki
      const kept = Object.entries(fieldsOf(BLOCKS[id], v)).filter(([k, f]) => v[k] !== f.def).map(([k]) => [k, v[k]]);
      if (BLOCKS[id].on || kept.length) out[id] = { on: false, ...Object.fromEntries(kept) };
    }
  }
  return { ...base, blocks: out };
}
