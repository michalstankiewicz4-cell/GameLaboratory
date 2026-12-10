// Przepisy części wspólnych: model zbudowany z przepisu dostaje na swojej grupie userData.recipe = id (i ewentualnie
// userData.recipeInfo — kilka liczb do pokazania). Panel Części (ui/shell/parts.js, przełącznik Konsola | Skrypty |
// Części) zbiera je z drzewa modelu razem z materiałami MatKit i mówi, z którego laboratorium pochodzą.
//   RECIPES[id] = { name, namePl, lab (strona laboratorium), labName, labNamePl, file (przepis) }
export const RECIPES = {
  truckWheel: { name: 'Truck wheel', namePl: 'Koło ciężarowe', lab: 'labs/mechanics.html', labName: 'Mechanics lab', labNamePl: 'Laboratorium mechaniki', file: 'js/models/road/geom.js' },
  teleRam: { name: 'Telescopic ram', namePl: 'Siłownik teleskopowy', lab: 'labs/mechanics.html', labName: 'Mechanics lab', labNamePl: 'Laboratorium mechaniki', file: 'js/models/road/geom.js' },
};
// materiały MatKit (materiał z userData.matDef — js/render/materials/matkit.js)
export const MATKIT_SOURCE = { lab: 'labs/materials.html', labName: 'Materials lab', labNamePl: 'Laboratorium materiałów', file: 'js/render/materials/matkit.js' };

// części i materiały modelu: [{ type: 'recipe' | 'material', id, name, namePl, lab, labName, labNamePl, file, count, info }]
// (info: [[en, pl, wartość, wartośćPl?]] — jak wpisy panelu Skrypty)
export function partsOf(root) {
  const rec = new Map(), mats = new Map();
  if (!root || !root.traverse) return [];
  root.traverse((o) => {
    const r = o.userData && o.userData.recipe;
    if (r && Object.hasOwn(RECIPES, r)) { const e = rec.get(r) || { type: 'recipe', id: r, ...RECIPES[r], count: 0, info: o.userData.recipeInfo || [] }; e.count++; rec.set(r, e); }
    if (o.isMesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      const d = m && m.userData && m.userData.matDef; if (!d) continue;
      const k = JSON.stringify(d); const nm = d.label || m.name || d.kind;
      const e = mats.get(k) || { type: 'material', id: k, name: nm, namePl: d.labelPl || m.userData.labelPl || nm, ...MATKIT_SOURCE, count: 0, info: [['Kind', 'Rodzaj', d.kind], ['Colour', 'Barwa', d.color], ['Tile', 'Kafelek', d.tile + ' m'], ['Wear · dirt · rust', 'Zużycie · brud · rdza', [d.wear, d.dirt, d.rust].map((v) => v ?? 0).join(' · ')]] }; e.count++; mats.set(k, e);
    }
  });
  return [...rec.values(), ...mats.values()];
}
