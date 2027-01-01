// API sceny — zmiana obiektu (polecenie set) i gniazda materiałów

import { MATERIAL_MAX } from '../scene-data.js';
import { parseCode, dnaCode, GENES, CODE } from '../../models/plants/growkit/dna.js';

export function apiPatch({ store, prefabs, assets, hooks, fail, vec3, num, target, behavior }) {
  // pola obiektu z polecenia (tylko podane); obj — obiekt zmieniany (dla prefabrykatu i zachowania)
  function patch(c, prefabId) {
    const p = {};
    if (c.newName != null) p.name = String(c.newName).slice(0, 60);
    if (c.pos != null) p.pos = vec3(c.pos, 'pos');
    if (c.rot != null) p.rot = vec3(c.rot, 'rot');
    if (c.scale != null) { p.scale = num(c.scale, 'scale'); if (!(p.scale > 0)) fail('scale must be > 0', 'out-of-range', 'scale'); }
    const b = behavior(prefabId, c.behavior); if (b !== undefined) p.behavior = b;
    if (c.asset != null) {   // zasób modelu (rodzaj z prefabrykatu, np. bryła z bloków): nazwa albo "" — model domyślny
      const pf = prefabs.find((q) => q.id === prefabId), kind = pf && pf.assetKind, n = String(c.asset);
      if (!kind) { if (n !== '') fail(`${prefabId} takes no asset`, 'not-fitting', 'asset'); }
      else { const all = assets.list(kind); if (n !== '' && !all.includes(n)) fail(`no ${kind} asset "${n}" (saved: ${all.join(', ') || 'none yet — save one in ' + (pf.lab || 'its lab')}; "" — the default model)`, 'unknown-choice', 'asset'); }
      p.asset = n;
    }
    if (c.materials != null) {   // materiały gniazd modelu: { gniazdo: 'preset:<id>' albo zasób „material”; "" — materiał modelu }
      const m = c.materials, ok = hooks.materialChoices ? hooks.materialChoices() : null;
      if (!m || typeof m !== 'object' || Array.isArray(m)) fail('materials: { slot: material } — e.g. { "hull": "preset:rusty" }', 'bad-type', 'materials');
      p.materials = {};
      for (const k of Object.keys(m)) {
        if (k.length > MATERIAL_MAX.slot) fail(`materials: the slot name "${k}" is longer than ${MATERIAL_MAX.slot} characters`, 'out-of-range', `materials.${k}`);
        const n = String(m[k] ?? '').slice(0, 48);
        if (n !== '' && ok && !ok.includes(n)) fail(`materials.${k}: no material "${n}" (ready: ${ok.filter((v) => v.startsWith('preset:')).join(', ')}; saved: ${ok.filter((v) => !v.startsWith('preset:')).join(', ') || 'none yet — save one in the materials lab'}; "" — the model's own)`, 'unknown-choice', `materials.${k}`);
        p.materials[k] = n;
      }
    }
    if (c.shot != null) {   // efekt strzału statku (prefab.shoots): rodzaj efektu albo zapisany efekt; "" — strzał
      const pf = prefabs.find((q) => q.id === prefabId), n = String(c.shot), kinds = hooks.effectKinds || [], saved = assets.list('effect');
      if (!(pf && pf.shoots)) { if (n !== '') fail(`${prefabId} does not shoot`, 'not-fitting', 'shot'); }
      else if (n !== '' && !kinds.includes(n) && !saved.includes(n)) fail(`shot: one of ${kinds.join(', ')}${saved.length ? ' or a saved effect: ' + saved.join(', ') : ''}; "" — the shot`, 'unknown-choice', 'shot');
      p.shot = n;
    }
    if (c.sound != null) {   // dźwięk przy obiekcie w grze (js/scene/sounds.js): gotowy dźwięk lub tło, zapisany dźwięk lub tło; "" — bez
      const n = String(c.sound).slice(0, 40), all = hooks.soundNames ? hooks.soundNames() : [];
      if (n !== '' && hooks.soundNames && !all.includes(n)) fail(`sound: one of ${all.join(', ')}; "" — none`, 'unknown-choice', 'sound');
      p.sound = n;
    }
    if (c.soundRange != null) {   // zasięg dźwięku [m] — odległość pełnej głośności; 0 — domyślny rodzaju
      p.soundRange = num(c.soundRange, 'soundRange'); if (p.soundRange < 0 || p.soundRange > 2000) fail('soundRange: 0…2000 m (0 — the default of the sound)', 'out-of-range', 'soundRange');
    }
    if (c.dna != null) {   // geny rośliny z DNA (prefabrykat z polem dna, np. plants/dna): zapis literami; "" — roślina domyślna
      const pf = prefabs.find((q) => q.id === prefabId), n = String(c.dna).trim().toUpperCase();
      if (!(pf && pf.dna)) { if (n !== '') fail(`${prefabId} has no DNA (plants/dna has)`, 'not-fitting', 'dna'); }
      else if (n !== '' && !parseCode(n)) fail(`dna: ${GENES.length} letters in gene order (${GENES.map((g) => g.key).join(', ')}): species letters ${Object.entries(CODE).map(([k, l]) => l + ' ' + k).join(', ')} or "-" (none), genes that fit the form — e.g. "D---BDR-D"; "" — the default plant`, 'invalid', 'dna');
      p.dna = n === '' ? '' : dnaCode(parseCode(n));
    }
    if (c.orbit != null) {   // zachowanie „orbita”: { around: id albo nazwa obiektu ("" — sam wybiera), period: s }
      const o = c.orbit, x = {};
      if (o.around != null) x.around = o.around === '' ? '' : target(typeof o.around === 'string' && !store.scene.objects.some((q) => q.id === o.around) ? { name: o.around } : { id: o.around }).id;
      if (o.period != null) { x.period = num(o.period, 'orbit.period'); if (!(x.period > 0)) fail('orbit.period must be > 0 (seconds)', 'out-of-range', 'orbit.period'); }
      p.orbit = x;
    }
    return p;
  }
  // gniazda po zmianie: puste zdjęte; więcej, niż zachowa plik sceny (MATERIAL_MAX), to błąd od razu
  const slotsFor = (was, add) => {
    const m = { ...was, ...add }; Object.keys(m).forEach((k) => { if (!m[k]) delete m[k]; });
    const over = Object.keys(m).slice(MATERIAL_MAX.slots);
    if (over.length) fail(`materials: at most ${MATERIAL_MAX.slots} slots of an object can be swapped (over: ${over.join(', ')})`, 'out-of-range', 'materials.' + over[0]);
    return m;
  };

  return { patch, slotsFor };
}
