// Materiały obiektu w scenie (pole „materials” obiektu, js/scene/scene-data.js): { gniazdo: wybór } podmienia materiał
// gniazda modelu — np. kadłub platformy na zardzewiałą stal. Gniazda: materiały MatKit, które kit zwraca w `materials`
// (pierwsza rodzina — budowle, js/models/structures/materials.js; kolejne rodziny przechodzą na MatKit stopniowo).
// Wybór: 'preset:<id>' — gotowy materiał MatKit (js/render/materials/matkit.js, PRESETS) albo nazwa zasobu „material”
// z laboratorium materiałów (js/scene/assets.js). Po podmianie UV w metrach liczą się od nowa (kafelek nowego
// materiału, js/render/materials/metric-uv.js). Nakładki shadera modelu (porost pod wodą, barwa nóg od wysokości)
// przechodzą na nowy materiał. Materiały wspólne dla wszystkich obiektów (generowanie map trwa).
import { PRESETS, makeMaterial } from '../render/materials/matkit.js';
import { metricUV } from '../render/materials/metric-uv.js';
import { getAsset, listAssets } from './assets.js';

const isMatKit = (m) => !!(m && m.isMaterial && m.userData && m.userData.matDef);

// gniazda modelu, które można podmienić (kit.materials: { gniazdo: materiał }); z root — tylko te, których model używa
// (wołać przed podmianą)
export function materialSlots(kit, root = null) {
  const m = kit && kit.materials;
  if (!m || typeof m !== 'object') return [];
  let used = null;
  if (root) { used = new Set(); root.traverse((o) => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((x) => used.add(x)); }); }
  return Object.keys(m).filter((k) => isMatKit(m[k]) && (!used || used.has(m[k])));
}

// lista wyborów: gotowe materiały MatKit i zasoby z laboratorium materiałów
export function materialChoices() {
  return [
    ...Object.keys(PRESETS).map((id) => ({ value: 'preset:' + id, label: PRESETS[id].label })),
    ...listAssets('material').map((name) => ({ value: name, label: name, asset: true })),
  ];
}

// opis MatKit wyboru albo null (nieznany preset, brak zasobu)
export function materialDef(choice) {
  if (typeof choice !== 'string' || !choice) return null;
  if (choice.startsWith('preset:')) return PRESETS[choice.slice(7)] || null;
  return getAsset('material', choice) || null;
}

const BASE = new Map(), PATCHED = new Map();
function baseMaterial(def) {
  const k = JSON.stringify(def);
  if (!BASE.has(k)) BASE.set(k, makeMaterial(def, { res: 512 }).material);
  return BASE.get(k);
}
// materiał dla gniazda: nowy opis + to, co gniazdo miało poza wyglądem (strona, nakładka shadera)
function slotMaterial(def, old) {
  const base = baseMaterial(def), key = old.customProgramCacheKey ? old.customProgramCacheKey() : '';
  const hasPatch = Object.prototype.hasOwnProperty.call(old, 'onBeforeCompile');
  if (!hasPatch && old.side === base.side) return base;
  const k = JSON.stringify(def) + '|' + old.side + '|' + (hasPatch ? key : '');
  if (!PATCHED.has(k)) {
    const m = base.clone(); m.side = old.side;   // clone: te same tekstury
    if (hasPatch) { m.onBeforeCompile = old.onBeforeCompile; m.customProgramCacheKey = old.customProgramCacheKey; }
    PATCHED.set(k, m);
  }
  return PATCHED.get(k);
}

// podmienia materiały gniazd w zbudowanym modelu (root — korzeń modelu, kit — to, co zwrócił kit); zwraca liczbę zmian
export function applyMaterials(root, kit, choices) {
  if (!choices || !kit || !kit.materials) return 0;
  const swap = new Map();
  for (const slot of materialSlots(kit)) {
    const def = materialDef(choices[slot]); if (!def) continue;
    const old = kit.materials[slot]; swap.set(old, slotMaterial(def, old));
  }
  if (!swap.size) return 0;
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (Array.isArray(o.material)) o.material = o.material.map((m) => swap.get(m) || m);
    else if (swap.has(o.material)) o.material = swap.get(o.material);
  });
  metricUV(root);
  return swap.size;
}

// klucz wyglądu (świat przebudowuje model, gdy się zmieni — także po zapisie zasobu w laboratorium materiałów)
export function materialsKey(choices) {
  if (!choices) return '';
  return Object.keys(choices).sort().map((s) => s + '=' + choices[s] + (choices[s].startsWith('preset:') ? '' : ':' + JSON.stringify(materialDef(choices[s])))).join(',');
}
