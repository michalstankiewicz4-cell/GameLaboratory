// Materiały obiektu w scenie (pole „materials” obiektu, js/scene/scene-data.js): { gniazdo: wybór } podmienia materiał
// gniazda modelu — np. kadłub platformy na zardzewiałą stal. Gniazda: materiały MatKit, które kit zwraca w `materials`
// (pierwsza rodzina — budowle, js/models/structures/materials.js; druga — moduły bazy, js/models/base/basekit.js;
// kolejne rodziny przechodzą na MatKit stopniowo).
// Wybór: 'preset:<id>' — gotowy materiał MatKit (js/render/materials/matkit.js, PRESETS) albo nazwa zasobu „material”
// z laboratorium materiałów (js/scene/assets.js). Po podmianie UV w metrach liczą się od nowa (kafelek nowego
// materiału, js/render/materials/metric-uv.js). Podmiana czysta: nakładki shadera modelu (porost pod wodą, barwa nóg od
// wysokości) nie przechodzą na nowy materiał. Materiały wspólne dla wszystkich obiektów (generowanie map trwa).
import { PRESETS, makeMaterial } from '../render/materials/matkit.js';
import { metricUV } from '../render/materials/metric-uv.js';
import { textureRes } from '../render/quality.js';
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

// lista wyborów: gotowe materiały MatKit („preset:<id>”) i zasoby z laboratorium materiałów (nazwa; nazwa, która sama
// zaczyna się od „preset:” albo „asset:”, dostaje przed sobą „asset:”)
export function materialChoices() {
  return [
    ...Object.keys(PRESETS).map((id) => ({ value: 'preset:' + id, label: PRESETS[id].label })),
    ...listAssets('material').map((name) => ({ value: /^(preset|asset):/.test(name) ? 'asset:' + name : name, label: name, asset: true })),
  ];
}

// opis MatKit wyboru albo null (nieznany preset, brak zasobu)
export function materialDef(choice) {
  if (typeof choice !== 'string' || !choice) return null;
  if (choice.startsWith('preset:') && Object.hasOwn(PRESETS, choice.slice(7))) return PRESETS[choice.slice(7)];
  if (choice.startsWith('asset:')) return getAsset('material', choice.slice(6)) || getAsset('material', choice) || null;
  return getAsset('material', choice) || null;
}

// pamięć materiałów: najwyżej CACHE_MAX różnych definicji; najstarsza odpada razem z klonami stron i teksturami
// (gdyby jeszcze była na modelu, renderer przygotuje ją od nowa przy następnym rysowaniu)
const BASE = new Map(), SIDED = new Map(), CACHE_MAX = 32;
function baseMaterial(def) {
  const k = JSON.stringify(def) + '|' + textureRes(512);   // rozdzielczość map z poziomu jakości tekstur (zmiana jakości — nowy materiał)
  if (BASE.has(k)) { const m = BASE.get(k); BASE.delete(k); BASE.set(k, m); return m; }   // ostatnio użyty na koniec kolejki
  BASE.set(k, makeMaterial(def, { res: 512 }).material);
  while (BASE.size > CACHE_MAX) {
    const [old, m] = BASE.entries().next().value; BASE.delete(old);
    for (const [sk, sm] of [...SIDED]) if (sk.startsWith(old + '|')) { sm.dispose(); SIDED.delete(sk); }
    for (const t of Object.values(m)) if (t && t.isTexture) t.dispose();
    m.dispose();
  }
  return BASE.get(k);
}
// materiał dla gniazda: czysta podmiana — sam nowy materiał (bez nakładek shadera modelu, np. porostu pod wodą;
// właściciel, 2026-11-30); z gniazda zostaje tylko strona rysowania (dwustronne płyty kadłuba i pokładu)
function slotMaterial(def, old) {
  const base = baseMaterial(def);
  if (old.side === base.side) return base;
  const k = JSON.stringify(def) + '|' + textureRes(512) + '|' + old.side;
  if (!SIDED.has(k)) { const m = base.clone(); m.side = old.side; m.onBeforeCompile = base.onBeforeCompile; m.customProgramCacheKey = base.customProgramCacheKey; m.userData = { ...base.userData }; SIDED.set(k, m); }   // clone: te same tekstury; funkcji shadera (przeświecanie papieru) i ich danych sam nie kopiuje
  return SIDED.get(k);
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
  return Object.keys(choices).sort().map((s) => s + '=' + choices[s] + (choices[s].startsWith('preset:') && Object.hasOwn(PRESETS, choices[s].slice(7)) ? '' : ':' + JSON.stringify(materialDef(choices[s])))).join(',');
}
