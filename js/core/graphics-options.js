// Katalog opcji grafiki silnika (właściciel, 2026-12-04: „każda gra spod naszego projektu ma rozwinięte opcje
// optymalizacji, tylko te, które mają sens” — wzór: Space, Swarm Protocol, js/scene/graphics.js). Jedno źródło dla:
// ustawień gracza (js/core/settings.js — wartości domyślne, zakresy, presety), ekranu Opcje → Grafika w UI gry
// (graphicsScreen), polecenia API dla AI ({ "cmd": "graphicsOptions" }), laboratorium grafiki (labs/graphics.html — pomiar
// kosztu) i narzędzia z tabelą (tools/graphics-options.html).
//
// opcja: { id (pole settings.gfx), group, kind: 'toggle' | 'slider' | 'choice', label, labelPl, hint, hintPl,
//   def (wartość domyślna), min/max/step (suwak), options [{ value, label, labelPl }] (wybór),
//   tiers { min, normal, max } (wartości presetów; brak — preset tej opcji nie zmienia),
//   cost: 'none' | 'low' | 'medium' | 'high' (koszt na karcie graficznej przy wyższej wartości),
//   needs: 'space' | 'sea' | 'land' | 'shadows' | 'cameraChoice' (ma sens tylko w takiej scenie; brak — zawsze),
//   auto: false (preset AUTO nie zmienia jej w czasie gry — przebudowuje świat albo przelicza shadery) }
// GRAPHICS_OPTIONS — lista; GRAPHICS_GROUPS — grupy ekranu; OPTION — po id
// GFX_TIERS { min, normal, max } — wartości presetów z katalogu; GFX_RES — rozdzielczość presetów; AUTO_KEEP — opcje,
//   których AUTO nie rusza w czasie gry; GFX_PRESETS — przyciski presetów ekranu (AUTO, MIN, NORMAL, MAX)
// sceneHas({ surface, space, sea, shadows }) → Set — co ma scena; optionsFor(has, list?) → opcje, które mają tam sens
//   (list — wybór gry: ids albo grupy; bez — wszystkie pasujące)
// graphicsScreen(has?, list?) → ekran UI gry (screens.js) z grupami i opcjami; describe() → katalog dla AI (bez funkcji)

export const GRAPHICS_GROUPS = [
  { id: 'preset', label: 'Preset', labelPl: 'Zestaw' },
  { id: 'resolution', label: 'Resolution and frame rate', labelPl: 'Rozdzielczość i klatki' },
  { id: 'shadows', label: 'Shadows and light', labelPl: 'Cienie i światło' },
  { id: 'detail', label: 'Detail and distance', labelPl: 'Szczegóły i zasięg' },
  { id: 'image', label: 'Image', labelPl: 'Obraz' },
  { id: 'view', label: 'View', labelPl: 'Widok' },
];

const lv = (value, label, labelPl) => ({ value, label, labelPl: labelPl || label });

export const GRAPHICS_OPTIONS = [
  // rozdzielczość i klatki
  { id: 'resMode', group: 'resolution', kind: 'choice', label: 'Resolution', labelPl: 'Rozdzielczość', def: 'auto', cost: 'none',
    options: [lv('auto', 'Automatic (follows the frame rate)', 'Automatyczna (za klatkami)'), lv('manual', 'Manual', 'Ręczna')],
    hint: 'Automatic: lower when frames drop, higher (up to the highest below) when there is time to spare.', hintPl: 'Automatyczna: niżej, gdy klatki spadają, wyżej (do granicy niżej), gdy jest zapas.' },
  { id: 'scale', group: 'resolution', kind: 'slider', label: 'Resolution (manual; above 1 — supersampling)', labelPl: 'Rozdzielczość ręczna (powyżej 1 — nadpróbkowanie)', def: 1, min: 0.5, max: 2, step: 0.05, cost: 'high',
    tiers: { min: 0.75, normal: 1, max: 1 }, auto: false },
  { id: 'targetFps', group: 'resolution', kind: 'choice', label: 'Target frame rate (automatic resolution)', labelPl: 'Docelowe klatki (rozdzielczość automatyczna)', def: 60, cost: 'none',
    options: [30, 60, 90, 120, 144].map((v) => lv(v, String(v))) },
  { id: 'maxRes', group: 'resolution', kind: 'slider', label: 'Highest resolution (automatic)', labelPl: 'Najwyższa rozdzielczość (automatyczna)', def: 1.5, min: 0.75, max: 2, step: 0.05, cost: 'high' },
  { id: 'fpsCap', group: 'resolution', kind: 'choice', label: 'Frame limiter (saves battery)', labelPl: 'Limit klatek (oszczędza baterię)', def: 0, cost: 'none',
    options: [lv(0, 'Off', 'Bez limitu'), lv(30, '30'), lv(60, '60'), lv(120, '120')] },
  { id: 'msaa', group: 'resolution', kind: 'choice', label: 'Anti-aliasing (MSAA)', labelPl: 'Wygładzanie krawędzi (MSAA)', def: 4, cost: 'medium',
    options: [lv(0, 'Off', 'Wył.'), lv(2, '2×'), lv(4, '4×'), lv(8, '8×')], tiers: { min: 0, normal: 4, max: 8 } },
  { id: 'sharpen', group: 'resolution', kind: 'slider', label: 'Sharpening', labelPl: 'Wyostrzanie', def: 0, min: 0, max: 1, step: 0.05, cost: 'low',
    tiers: { min: 0.4, normal: 0, max: 0 }, hint: 'Helps a lower resolution look crisper.', hintPl: 'Pomaga, gdy rozdzielczość jest niższa.' },
  // cienie i światło
  { id: 'shadows', group: 'shadows', kind: 'toggle', label: 'Shadows', labelPl: 'Cienie', def: true, cost: 'high', needs: 'shadows',
    tiers: { min: false, normal: true, max: true }, auto: false },
  { id: 'shadowQuality', group: 'shadows', kind: 'choice', label: 'Shadow quality (sharpness and range)', labelPl: 'Jakość cieni (ostrość i zasięg)', def: 'high', cost: 'high', needs: 'shadows',
    options: [lv('low', 'Low', 'Niska'), lv('medium', 'Medium', 'Średnia'), lv('high', 'High', 'Wysoka'), lv('ultra', 'Very high', 'Bardzo wysoka')], tiers: { min: 'low', normal: 'high', max: 'ultra' } },
  { id: 'shadowSoft', group: 'shadows', kind: 'toggle', label: 'Soft shadows (sharp at contact, softer further out)', labelPl: 'Miękkie cienie (ostre przy styku, rozmyte dalej)', def: true, cost: 'medium', needs: 'shadows',
    tiers: { min: false, normal: true, max: true }, auto: false },
  { id: 'contactShadows', group: 'shadows', kind: 'toggle', label: 'Contact shadows (where things touch)', labelPl: 'Cienie kontaktowe (przy styku)', def: true, cost: 'medium', needs: 'shadows',
    tiers: { min: false, normal: true, max: true }, hint: 'Darkens gaps under and next to objects that the shadow map is too coarse for.', hintPl: 'Przyciemnia szczeliny pod przedmiotami i tuż obok nich — tam, gdzie mapa cieni jest za gruba.' },
  { id: 'ambientOcclusion', group: 'shadows', kind: 'toggle', label: 'Dark corners (ambient occlusion)', labelPl: 'Ciemniejsze zakamarki (okluzja otoczenia)', def: false, cost: 'medium',
    hint: 'Corners, gaps and places where things meet get less light from around.', hintPl: 'Kąty, szczeliny i miejsca styku dostają mniej światła z otoczenia.' },
  { id: 'translucency', group: 'shadows', kind: 'toggle', label: 'Light through leaves and paper', labelPl: 'Światło przez liście i papier', def: true, cost: 'low', needs: 'shadows',
    tiers: { min: false, normal: true, max: true } },
  { id: 'smallShadows', group: 'shadows', kind: 'toggle', label: 'Small parts cast shadows', labelPl: 'Drobne części rzucają cień', def: true, cost: 'low', needs: 'shadows',
    tiers: { min: false, normal: true, max: true } },
  { id: 'lights', group: 'shadows', kind: 'toggle', label: 'Dynamic lighting (lamps, fire, lights)', labelPl: 'Światła dynamiczne (lampy, ogień, światła)', def: true, cost: 'medium',
    tiers: { min: false, normal: true, max: true }, auto: false },
  // szczegóły i zasięg
  { id: 'lod', group: 'detail', kind: 'slider', label: 'Model detail distance', labelPl: 'Odległość szczegółów modeli', def: 1, min: 0.5, max: 2, step: 0.1, cost: 'medium',
    tiers: { min: 0.6, normal: 1, max: 1.5 } },
  { id: 'texture', group: 'detail', kind: 'choice', label: 'Textures (from the next load)', labelPl: 'Tekstury (od następnego wczytania)', def: 'high', cost: 'medium',
    options: [lv('low', 'Low', 'Niskie'), lv('high', 'High', 'Wysokie')], tiers: { min: 'low', normal: 'high', max: 'high' }, auto: false },
  { id: 'aniso', group: 'detail', kind: 'choice', label: 'Texture filtering (anisotropic)', labelPl: 'Filtrowanie tekstur (anizotropowe)', def: 8, cost: 'low',
    options: [1, 2, 4, 8, 16].map((v) => lv(v, v + '×')), tiers: { min: 1, normal: 8, max: 16 } },
  { id: 'fx', group: 'detail', kind: 'slider', label: 'Effects density', labelPl: 'Gęstość efektów', def: 1, min: 0.25, max: 1, step: 0.05, cost: 'medium',
    tiers: { min: 0.5, normal: 1, max: 1 }, auto: false },
  { id: 'water', group: 'detail', kind: 'toggle', label: 'Water detail', labelPl: 'Detal wody', def: true, cost: 'medium', needs: 'sea',
    tiers: { min: false, normal: true, max: true }, auto: false },
  { id: 'view', group: 'detail', kind: 'slider', label: 'View distance', labelPl: 'Zasięg widzenia', def: 1, min: 0.5, max: 1, step: 0.05, cost: 'medium',
    tiers: { min: 0.7, normal: 1, max: 1 } },
  // obraz
  { id: 'bloom', group: 'image', kind: 'toggle', label: 'Glow', labelPl: 'Poświata', def: true, cost: 'low', tiers: { min: false, normal: true, max: true } },
  { id: 'bloomStrength', group: 'image', kind: 'slider', label: 'Glow strength', labelPl: 'Siła poświaty', def: 1, min: 0, max: 2, step: 0.05, cost: 'none' },
  { id: 'camFx', group: 'image', kind: 'toggle', label: 'Camera effects (grain, vignette, lens dirt and drops)', labelPl: 'Efekty kamery (ziarno, winieta, brud i krople)', def: true, cost: 'low' },
  { id: 'spaceLens', group: 'image', kind: 'toggle', label: 'Black hole bends the picture', labelPl: 'Czarna dziura zagina obraz', def: true, cost: 'medium', needs: 'space',
    tiers: { min: false, normal: true, max: true } },
  { id: 'spaceFlare', group: 'image', kind: 'toggle', label: 'Sun flare and rays', labelPl: 'Flara i promienie słońca', def: true, cost: 'low', needs: 'space',
    tiers: { min: false, normal: true, max: true } },
  { id: 'bright', group: 'image', kind: 'slider', label: 'Brightness', labelPl: 'Jasność', def: 1, min: 0.6, max: 2, step: 0.05, cost: 'none' },
  { id: 'sat', group: 'image', kind: 'slider', label: 'Saturation', labelPl: 'Nasycenie', def: 1, min: 0, max: 1.6, step: 0.05, cost: 'none' },
  // widok: tylko gdy scena pozwala graczowi zmienić kamerę (env.cameraChoice; js/engine/play.js)
  { id: 'camera', group: 'view', kind: 'choice', label: 'Camera', labelPl: 'Kamera', def: '', cost: 'none', needs: 'cameraChoice',
    options: [lv('', 'As the game sets it', 'Jak w grze'), lv('perspective', 'Perspective', 'Perspektywa'), lv('iso', 'Isometric', 'Izometryczna'), lv('top', 'From above', 'Z góry')] },
  { id: 'showFps', group: 'image', kind: 'toggle', label: 'Show frames per second', labelPl: 'Pokaż klatki na sekundę', def: false, cost: 'none' },
];
export const OPTION = Object.fromEntries(GRAPHICS_OPTIONS.map((o) => [o.id, o]));

const tierOf = (t) => Object.fromEntries(GRAPHICS_OPTIONS.filter((o) => o.tiers).map((o) => [o.id, o.tiers[t]]));
export const GFX_TIERS = { min: tierOf('min'), normal: tierOf('normal'), max: tierOf('max') };
export const GFX_RES = { min: { resMode: 'manual' }, normal: { resMode: 'auto', maxRes: 1 }, max: { resMode: 'auto', maxRes: 2 }, auto: { resMode: 'auto', maxRes: 1.5 } };
export const AUTO_KEEP = GRAPHICS_OPTIONS.filter((o) => o.auto === false).map((o) => o.id);
// pola, które preset ustawia: ręczna zmiana któregoś z nich — preset „własny” (custom)
export const PRESET_KEYS = [...new Set([...Object.keys(GFX_TIERS.normal), 'resMode', 'maxRes'])];
// przyciski presetów (screens.js, type: 'presets'): pole preset na końcu — wcześniejsze pola nie przestawią go na „własny”
export const GFX_PRESETS = {
  auto: { label: 'Auto', labelPl: 'Auto', ...GFX_TIERS.normal, ...GFX_RES.auto, autoTier: 'normal', preset: 'auto' },
  min: { label: 'Minimum', labelPl: 'Minimum', ...GFX_TIERS.min, ...GFX_RES.min, preset: 'min' },
  normal: { label: 'Normal', labelPl: 'Normalny', ...GFX_TIERS.normal, ...GFX_RES.normal, preset: 'normal' },
  max: { label: 'Maximum', labelPl: 'Maksimum', ...GFX_TIERS.max, ...GFX_RES.max, preset: 'max' },
};

// co ma scena: powierzchnia ('sea' | 'land' | 'space' | …), kosmos, woda, cienie (słońce rzuca cień), wybór kamery
export function sceneHas({ surface = 'sea', space = false, sea = surface === 'sea', shadows = true, cameraChoice = false } = {}) {
  const s = new Set([surface]);
  if (cameraChoice) s.add('cameraChoice');   // scena pozwala graczowi zmienić kamerę
  if (space || surface === 'space') s.add('space');
  if (sea) s.add('sea');
  if (shadows) s.add('shadows');
  return s;
}
export function optionsFor(has = null, list = null) {
  const want = Array.isArray(list) && list.length ? new Set(list) : null;
  return GRAPHICS_OPTIONS.filter((o) => (!has || !o.needs || has.has(o.needs)) && (!want || want.has(o.id) || want.has(o.group)));
}

const pl = () => typeof document !== 'undefined' && (document.documentElement.lang || '').startsWith('pl');
function item(o) {
  const L = { label: o.label, labelPl: o.labelPl, bind: 'settings.gfx.' + o.id };
  if (o.kind === 'toggle') return { type: 'toggle', ...L };
  if (o.kind === 'slider') return { type: 'slider', ...L, min: o.min, max: o.max, step: o.step };
  return { type: 'choice', ...L, options: o.options.map((x) => ({ value: x.value, label: x.label, labelPl: x.labelPl })) };
}
// ekran Opcje → Grafika: preset (gdy gra go chce), grupy z nagłówkami, przyciski na końcu
export function graphicsScreen(has = null, list = null) {
  const opts = optionsFor(has, list), items = [];
  if (!list || !list.length || list.includes('preset')) items.push({ type: 'presets', label: 'Preset', labelPl: 'Zestaw', bind: 'settings.gfx' });
  for (const g of GRAPHICS_GROUPS) {
    const og = opts.filter((o) => o.group === g.id); if (!og.length) continue;
    items.push({ type: 'heading', label: g.label, labelPl: g.labelPl }, ...og.map(item));
  }
  items.push({ label: 'Default graphics', labelPl: 'Domyślna grafika', do: 'reset:gfx', sub: true }, { label: 'Back', labelPl: 'Wróć', do: 'back', sub: true });
  return { title: 'Graphics', titlePl: 'Grafika', items };
}
// katalog dla AI (API, przewodnik): bez funkcji, z kosztem i warunkiem
export function describe() {
  return { groups: GRAPHICS_GROUPS.map((g) => g.id), presets: Object.keys(GFX_PRESETS),
    options: GRAPHICS_OPTIONS.map(({ id, group, kind, label, def, min, max, options, cost, needs, tiers, auto }) => ({ id, group, kind, label, def,
      ...(min != null ? { min, max } : {}), ...(options ? { options: options.map((x) => x.value) } : {}), cost, ...(needs ? { needs } : {}), ...(tiers ? { tiers } : {}), ...(auto === false ? { autoKeeps: true } : {}) })) };
}
export const labelOf = (x) => (pl() && x.labelPl) || x.label;
