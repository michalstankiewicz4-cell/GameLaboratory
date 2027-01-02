// Zasoby z nazwą: ustawienia zapisane w laboratorium pod nazwą, które edytor sceny (i API) wybiera z listy.
// Silnik, bez Three.js. Laboratorium jest edytorem jednego rodzaju zasobu; scena trzyma tylko nazwę zasobu.
// Pamięć: ta przeglądarka (localStorage[KEY]); inna karta widzi zmianę od razu (zdarzenie 'storage').
//
// { "sea": { "<nazwa>": { …dane }, … }, … }
// Rodzaje:
//   sea — morze z laboratorium wody: stan morza (Hs, Lp, chop, spread, n, dir) i wygląd wody (deep, scatter, shine,
//         ripples, crest, reflect)
//   sky — niebo kosmosu (skybox) z laboratorium ciał niebieskich: wartości ciała „niebo” BodyKit (mgławice, pas
//         Drogi Mlecznej, pył, gwiazdy, barwy, ziarno); wszystkie liczby z suwaków
//   land — ląd z laboratorium lądu: { map — ustawienia terenu LandKit (ziarno, kształt, ląd, rzeźba, głębia, erozja,
//         rozmiar, rozdzielczość, brzeg mapy), water — wody i biomy RegionKit (układ, akwen, rzeki, lód, biom) }
//   weather — pogoda i światło z laboratorium wyglądu: chmury, wiatr, deszcz, widzialność, mgiełka, pora dnia, słońce
//         (wysokość i kierunek), księżyc
//   look — wygląd kamery z laboratorium filtrów (profil potoku js/render/sea/look.js: ekspozycja, tonowanie, kolor,
//         poświata, winieta, ziarno, obiektyw); dawniej własny klucz gameLab.lookProfiles.v1 — przenoszony tu sam
//         przy pierwszym odczycie
//   ui — UI gry z laboratorium UI: definicja 'gamelab-ui' (ekrany menu, HUD, okna gry; js/gameui/gameui.js)
//   material — materiał z laboratorium materiałów: opis MatKit (rodzaj, barwy, kafelek, szorstkość, metaliczność,
//         nierówność, starzenie; js/render/materials/matkit.js)
//   system — układ planetarny z laboratorium układów (SystemKit): { name, seed, sky, centers, centerGap, orbits } —
//         prefabrykat „Star system” w scenie kosmosu (pole asset)
//   vegetation — roślinność krajobrazu z laboratorium roślin (widok Krajobraz): { density, grass, grassR, lod, impostors,
//         season, seed, radius } — lasy, zagajniki i trawa na terenie lądu sceny według biomów (js/models/plants/vegetation.js)
//   rock — skała z laboratorium skał: { kind, shape, seed, size, detail, moss, lichen } — prefabrykaty Skały (pole asset)
//   rocks — skały na terenie z laboratorium skał (Rumowisko): { density, max, scree, moss, lichen, seed, radius } —
//         głazy i piarg na terenie lądu sceny według biomów i nachylenia (js/models/rocks/rockfield.js)
//   uiskin — skórka UI gry z laboratorium UI: { base: 'space' | 'battle' | 'engine', tokens, sounds } (js/gameui/skins.js)
//   blocks — bryła z bloków z laboratorium bloków: opis BlockKit (kształt, rozmiar, blok, ziarno, napis, warstwy,
//         mats — materiały bloków stałych jako opisy MatKit, matRefs — co było wybrane w laboratorium);
//         w scenie: pole „asset” obiektu z prefabrykatem bloków (js/models/blocks/blockkit.js)
//   mechpart — część pojazdu z laboratorium mechaniki (Przedmioty → Części pojazdów): { part — id z PARTS
//         (js/models/mech/vehicle-parts.js: truckWheel, teleRam), params — jej ustawienia }; w scenie: pole „asset” obiektu
//         mech/truck-wheel albo mech/tele-ram (zasób innej części — domyślne ustawienia)
//   machine — maszyna z Warsztatu laboratorium mechaniki: { parts, links, rpm, brake } — części z katalogu Warsztatu z położeniem
//         i parametrami, połączenia (zęby, łańcuchy, pasy, korby, kable, węże); w scenie: pole „asset” obiektu mech/workshop
//   chemistry — stanowisko z laboratorium chemicznego: { v, st, th, stir } — naczynia z zawartością, statywy, termometry,
//         mieszadła (zapis laboratorium; js/scene/chemistry.js); w scenie: pole „asset” obiektu chem/setup
//   masonry — mur z laboratorium materiałów budowlanych: { els } — lista elementów BuildKit (cegły, deski, posadzki;
//         js/models/building/builder.js); w scenie: pole „asset” obiektu building/masonry
//   cave — jaskinia z laboratorium jaskiń: ustawienia CaveKit (ziarno, długość, odnogi, szerokość, kręcenie, komory,
//         chropowatość, siatka, nacieki, gruz, jeziorka, lawa, skała, wilgoć, rzeźba; js/models/caves/cavekit.js); w scenie
//         jako obiekt (pole „asset” prefabrykatu caves/cave) albo teren planszy (env.cave przy powierzchni „podziemie”)
//   plant — roślina z laboratorium roślin: { species (gatunek PlantKit), seed, size, detail, season (0 lato … 1 jesień) };
//         w scenie pole „asset” obiektu z prefabrykatem roślin (js/models/plants/plantkit.js)
//   effect — efekt z laboratorium efektów: { kind (shot, orb, debris, bolt, zap, bubble, hole), scale (metry na jednostkę
//         efektu), values — liczby efektu EffectKit (js/render/effects/effects.js) }; w scenie: polecenie API „effect”
//   tree — drzewko ulepszeń z laboratorium drzewek: definicja 'gamelab-tree' (gałęzie, węzły, punkty, widok, tło, notatki;
//         js/gameui/tree/tree.js)
//   building — budynek z laboratorium miasta: opis CityKit (rodzaj, ziarno, obrys, front, kondygnacje, mur, przęsła,
//         okna, parter, gzymsy, balkony, dach, świecące okna; js/models/city/types.js); w scenie pole „asset” obiektu
//         z prefabrykatem miasta (js/models/city/citykit.js); landmark — budynek Warszawy z OpenStreetMap (bryła z mapy)
//   sound — dźwięk z laboratorium efektów: { sound (rodzaj SfxKit: wybuch, strzał, ptak, wiatr…), params, gain }
//         (js/audio/sfx/sfxkit.js)
//   ambience — tło miejsca z laboratorium efektów: { layers: [{ sound, params, level, every, spread }] }
//   music — muzyka z laboratorium muzyki: { label, params — ustawienia MusicKit (nastrój albo piosenka: song) }; w scenie
//         env.music (muzyka w ▶ Graj) i env.musicAction (muzyka akcji po wybuchach i strzałach; js/scene/music.js)
//   voice — głos z laboratorium mowy: opis VoiceKit (mode: speech | formant | whisper, lang, voice, rate, pitch, hz,
//         size, speed, melody, breath, fx; js/audio/voice/voicekit.js)
//   graphics — zestaw opcji grafiki z laboratorium grafiki: { options — id opcji (js/core/graphics-options.js), które gra
//         pokazuje graczowi w Opcje → Grafika, costs — zmierzony koszt [ms] }; w UI gry screens.graphics = { standard: true, asset }
//   image — obraz z laboratorium sztuki: opis ArtKit (temat, technika, ziarno…; js/render/art/artkit.js), malowany od nowa
//         tam, gdzie potrzebny (ten sam opis i ziarno — ten sam obraz); temat „image” (wgrany obraz) się nie zapisuje
export const KEY = 'gameLab.assets.v1';

export const ASSET_KINDS = {
  sea: { label: 'Sea', labelPl: 'Morze', lab: 'labs/water.html', keys: ['Hs', 'Lp', 'chop', 'spread', 'n', 'dir', 'deep', 'scatter', 'shine', 'ripples', 'crest', 'reflect'] },
  land: { label: 'Land', labelPl: 'Ląd', lab: 'labs/land.html', keys: ['map', 'water', 'volcano'] },
  weather: { label: 'Weather and light', labelPl: 'Pogoda i światło', lab: 'labs/look.html', keys: ['weather', 'coverage', 'density', 'scale', 'haze', 'wind', 'rain', 'vis', 'lightning', 'time', 'sunEl', 'sunAz', 'moon', 'cycle', 'tornado', 'cyclone', 'conditions'] },
  look: { label: 'Camera look', labelPl: 'Wygląd kamery', lab: 'labs/filters.html', keys: ['exposure', 'autoExposure', 'autoTarget', 'tone', 'contrast', 'saturation', 'vibrance', 'temperature', 'tint', 'bloom', 'vignette', 'grain', 'ca', 'distortion', 'droplets', 'dirt', 'glare', 'sharpen'] },
  sky: { label: 'Space sky', labelPl: 'Niebo kosmosu', lab: 'labs/bodies.html', keys: null },   // null: każda liczba
  ui: { label: 'Game UI', labelPl: 'UI gry', lab: 'labs/gameui.html', keys: ['format', 'version', 'name', 'skin', 'start', 'pause', 'screens', 'hud', 'windows'] },
  material: { label: 'Material', labelPl: 'Materiał', lab: 'labs/materials.html', keys: ['label', 'kind', 'color', 'color2', 'tile', 'seed', 'roughness', 'metalness', 'bump', 'wear', 'dirt', 'rust', 'brushed', 'panels', 'rivets', 'planks', 'grain', 'cracks', 'grains', 'pores', 'bricks', 'fibres', 'threads', 'trowel', 'tiles', 'grout', 'wave', 'blades', 'clear', 'thick', 'bubbles', 'style', 'coat', 'coatRough', 'seams', 'butt'] },   // wszystkie pola MatKit (FIELDS, CHOICE_FIELDS, DEFAULTS) — pilnuje próba P-155
  uiskin: { label: 'Game UI skin', labelPl: 'Skórka UI gry', lab: 'labs/gameui.html', keys: ['base', 'tokens', 'sounds'] },
  plant: { label: 'Plant', labelPl: 'Roślina', lab: 'labs/plants.html', keys: ['species', 'seed', 'size', 'detail', 'season'] },
  rock: { label: 'Rock', labelPl: 'Skała', lab: 'labs/rocks.html', keys: ['kind', 'shape', 'seed', 'size', 'detail', 'moss', 'lichen'] },
  rocks: { label: 'Rocks on the terrain', labelPl: 'Skały na terenie', lab: 'labs/rocks.html', keys: ['density', 'max', 'scree', 'moss', 'lichen', 'seed', 'radius'] },
  system: { label: 'Star system', labelPl: 'Układ planetarny', lab: 'labs/systems.html', keys: ['name', 'seed', 'sky', 'centers', 'centerGap', 'orbits'] },
  vegetation: { label: 'Vegetation', labelPl: 'Roślinność', lab: 'labs/plants.html', keys: ['density', 'grass', 'grassR', 'lod', 'impostors', 'season', 'seed', 'radius'] },
  cave: { label: 'Cave', labelPl: 'Jaskinia', lab: 'labs/caves.html', keys: ['seed', 'length', 'branches', 'width', 'winding', 'chambers', 'rough', 'cell', 'drips', 'rubble', 'lakes', 'lava', 'rock', 'wet', 'relief'] },
  effect: { label: 'Effect', labelPl: 'Efekt', lab: 'labs/effects.html', keys: ['kind', 'scale', 'values'] },
  tree: { label: 'Tech tree', labelPl: 'Drzewko', lab: 'labs/trees.html', keys: ['format', 'version', 'name', 'view', 'background', 'points', 'branches', 'nodes', 'notes'] },
  image: { label: 'Image', labelPl: 'Obraz', lab: 'labs/art.html', keys: ['size', 'aspect', 'seed', 'subject', 'palette', 'technique', 'stroke', 'detail', 'surface', 'relief', 'light', 'varnish', 'cracks', 'age', 'view', 'convert', 'format', 'text'] },
  building: { label: 'Building', labelPl: 'Budynek', lab: 'labs/city.html', keys: ['label', 'type', 'seed', 'footprint', 'front', 'floors', 'floorH', 'groundH', 'wall', 'bay', 'module', 'window', 'ground', 'bands', 'balcony', 'roof', 'lit', 'landmark'] },
  sound: { label: 'Sound effect', labelPl: 'Efekt dźwiękowy', lab: 'labs/sound-effects.html', keys: ['label', 'sound', 'params', 'gain'] },
  ambience: { label: 'Ambience', labelPl: 'Tło dźwiękowe', lab: 'labs/sound-effects.html', keys: ['label', 'layers'] },
  music: { label: 'Music', labelPl: 'Muzyka', lab: 'labs/sound.html', keys: ['label', 'params'] },
  voice: { label: 'Voice', labelPl: 'Głos', lab: 'labs/sound-speech.html', keys: ['label', 'mode', 'lang', 'voice', 'rate', 'pitch', 'hz', 'size', 'speed', 'melody', 'breath', 'fx'] },
  mechpart: { label: 'Vehicle part', labelPl: 'Część pojazdu', lab: 'labs/mechanics.html', keys: ['part', 'params'] },   // część z laboratorium mechaniki (js/models/mech/vehicle-parts.js): { part, params }
  machine: { label: 'Workshop machine', labelPl: 'Maszyna z Warsztatu', lab: 'labs/mechanics.html', keys: ['parts', 'links', 'rpm', 'brake'] },   // zapis Warsztatu (js/models/mech/workshop/parts.js)
  chemistry: { label: 'Chemistry bench', labelPl: 'Stanowisko chemiczne', lab: 'labs/chemistry.html', keys: ['v', 'st', 'th', 'stir', 'racks', 'burner', 'demo'] },   // zapis laboratorium chemicznego (js/scene/chemistry.js)
  masonry: { label: 'Masonry', labelPl: 'Mur', lab: 'labs/building-materials.html', keys: ['els'] },   // lista elementów BuildKit (js/models/building/builder.js)
  graphics: { label: 'Graphics options set', labelPl: 'Zestaw opcji grafiki', lab: 'labs/graphics.html', keys: ['options', 'costs'] },   // które opcje gra pokazuje graczowi (js/core/graphics-options.js)
  blocks: { label: 'Block body', labelPl: 'Bryła z bloków', lab: 'labs/blocks.html', keys: ['shape', 'radius', 'voxel', 'seed', 'text', 'layers', 'mats', 'matRefs'] },
};

// profile wyglądu kamery sprzed zasobów (laboratorium filtrów do 0.4) — przeniesione raz do rodzaju look
const OLD_LOOK_KEY = 'gameLab.lookProfiles.v1';
function readAll() {
  let all; try { all = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; }
  const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x), good = (m) => Object.fromEntries(Object.entries(obj(m) ? m : {}).filter(([, v]) => obj(v)));
  try {
    const old = localStorage.getItem(OLD_LOOK_KEY);
    if (old && obj(all)) { all.look = { ...good(JSON.parse(old)), ...good(all.look) }; localStorage.setItem(KEY, JSON.stringify(all)); localStorage.removeItem(OLD_LOOK_KEY); }
  } catch { /* zostaje stary klucz */ }
  // magazyn zepsuty z zewnątrz (inna wersja, ręczna edycja): tylko { rodzaj: { nazwa: { … } } } — reszta odpada
  if (!obj(all)) return {};
  for (const k of Object.keys(all)) {
    if (!obj(all[k])) { delete all[k]; continue; }
    for (const n of Object.keys(all[k])) if (!obj(all[k][n])) delete all[k][n];
  }
  return all;
}
function writeAll(all) { try { localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch { return false; } }
// rodzaj i nazwa tylko jako własne klucze (Object.hasOwn): „constructor”, „__proto__”… to nie rodzaj ani zasób —
// kind 'constructor' trafiał do Object, a nazwa '__proto__' podmieniała prototyp mapy (zapis „udany”, nic nie zapisane)
// klucz tylko tekst (albo liczba): obiekt jako nazwa wołałby swoje toString — tu po prostu nie ma takiego zasobu
const own = (o, k) => !!o && (typeof k === 'string' || typeof k === 'number') && Object.hasOwn(o, k);
const RESERVED = new Set(['__proto__', 'constructor', 'prototype']);
const kindOf = (kind) => (own(ASSET_KINDS, kind) ? ASSET_KINDS[kind] : (() => { throw new Error(`unknown asset kind "${typeof kind === 'string' ? kind : typeof kind}"`); })());

// nazwa zasobu — jedna postać wszędzie (zapis, odczyt, instalowanie, usuwanie): bez spacji na końcach, najwyżej 40 znaków
const nameOf = (name) => (typeof name === 'string' || typeof name === 'number' ? String(name).trim().slice(0, 40).trim() : '');
// nazwy zasobów danego rodzaju, alfabetycznie
export const listAssets = (kind) => { const all = readAll(); return (own(all, kind) ? Object.keys(all[kind]) : []).sort((a, b) => a.localeCompare(b)); };
// (starszy zapis z nazwą w innej postaci — z zewnątrz — znajdzie się pod swoją dokładną nazwą)
export const getAsset = (kind, name) => { const all = readAll(), m = own(all, kind) ? all[kind] : null, a = own(m, name) ? m[name] : own(m, nameOf(name)) ? m[nameOf(name)] : null; return a ? { ...a } : null; };
// zapis: tylko pola rodzaju (ASSET_KINDS[kind].keys; null — wszystkie liczby); zwraca true, gdy się udało
export function saveAsset(kind, name, data) {
  if (name != null && typeof name !== 'string' && typeof name !== 'number') throw new Error('an asset name is a text');
  if (!data || typeof data !== 'object') throw new Error('asset data: an object');
  const k = kindOf(kind), n = nameOf(name); if (!n) throw new Error('an asset needs a name');
  if (RESERVED.has(n)) throw new Error(`"${n}" cannot be an asset name`);
  const clean = {};
  if (k.keys) k.keys.forEach((f) => { if (data[f] != null) clean[f] = data[f]; });
  else Object.keys(data).forEach((f) => { if (Number.isFinite(data[f])) clean[f] = data[f]; });
  const all = readAll(); (all[kind] = own(all, kind) ? all[kind] : {})[n] = clean; return writeAll(all);
}
// zasoby gotowej sceny (pogoda z tornadem…): wpisane, gdy ich jeszcze nie ma. Przeglądarka może odmówić zapisu (pełna
// albo zablokowana pamięć) — wtedy scena dostaje wartości domyślne; nazwy, których nie zapisano, idą do konsoli i wyniku
export function installAssets(list) {
  const lost = [];
  // zły wpis (nie obiekt, nieznany rodzaj, bez nazwy) nie zatrzymuje pozostałych
  for (const [i, a] of [...(Array.isArray(list) ? list : [])].entries()) {
    try { if (!getAsset(a.kind, a.name) && !saveAsset(a.kind, a.name, a.data)) lost.push(`${a.kind} "${a.name}"`); }
    catch (e) { lost.push(`entry ${i + 1} (${a && typeof a === 'object' ? e.message : 'not an object'})`); }
  }
  if (lost.length) console.warn(`Scene assets not saved (browser storage full or blocked, or a wrong entry) — the scene uses the defaults for: ${lost.join(', ')}`);
  return lost;
}
// true — usunięty (albo go nie było); false — przeglądarka odmówiła zapisu (zasób zostaje, jak w saveAsset)
export function removeAsset(kind, name) { const all = readAll(), m = own(all, kind) ? all[kind] : null, n = own(m, name) ? name : nameOf(name); if (!own(m, n)) return true; delete m[n]; return writeAll(all) !== false; }
// zmiana zasobów w innej karcie (np. zapis w laboratorium wody przy otwartym edytorze)
// → odpięcie (słuchacz „storage” zdjęty; widok, który się zamyka, woła je)
export function onAssetsChange(f) { const h = (e) => { if (e.key === KEY || (e.key === null && (!e.storageArea || e.storageArea === localStorage))) f(); };   // bez klucza: cały magazyn wyczyszczony
  addEventListener('storage', h); return () => removeEventListener('storage', h); }
