// Scena jako dane: zwykły obiekt JSON, z którego silnik buduje świat. Z tych samych danych korzystają zapis,
// edytor sceny i (później) API dla AI. Bez Three.js: tylko format i operacje na nim.
//
// {
//   format: 'gamelab-scene', version: 1, name, uid? (stały identyfikator sceny nadany przy „Nowa scena” — klucz zapisów
//   gry obok nazwy, js/scene/save.js; brak — klucz z samej nazwy),
//   env: { surface: 'sea' | 'land' | 'space' | 'underground', light: 'afternoon' | 'noon' | 'dusk' | 'overcast' | nazwa zasobu „weather”, look: '' | nazwa profilu,
//          land: '' | nazwa zasobu „ląd” (teren z laboratorium lądu; '' — płaski grunt),
//          vegetation: '' | nazwa zasobu „vegetation” (roślinność z laboratorium roślin na terenie lądu; '' — bez roślin),
//          rocks: '' | nazwa zasobu „rocks” (skały z laboratorium skał na terenie lądu; '' — bez skał),
//          sea: '' | nazwa zasobu „morze” (js/scene/assets.js; '' — morze domyślne),
//          sky: '' | 'day' | 'preset:<id>' | nazwa zasobu „niebo” (każda powierzchnia; '' — domyślne: morze i ląd —
//          dzienne, kosmos — Deep field; js/scene/space.js),
//          music, musicAction: '' | 'mood:<id>' | 'song:<id>' | nazwa zasobu „music” (muzyka w ▶ Graj i muzyka akcji po
//          głośnych zdarzeniach; js/scene/music.js),
//          ui: '' | nazwa zasobu „ui” (UI gry z laboratorium UI gry — nakładka w ▶ Graj; '' — bez UI),
//          cave: '' | 'none' | nazwa zasobu „cave” (podziemie: jaskinia z laboratorium jaskiń jako teren planszy; '' — domyślna;
//          'none' — bez jaskini: wnętrze, pomieszczenia stoją w scenie, np. pokój z kafelkami),
//          caveGlow: true | false (podziemie: słaba poświata, żeby było widać jaskinię; false — prawdziwa ciemność:
//          światło dają tylko lawa i to, co przyniesie gracz),
//          camera: 'perspective' | 'iso' | 'top' (kamera w grze: perspektywa, izometria — rzut ortograficzny pod 35,26°,
//          z góry — rzut pionowy; js/engine/play.js), cameraChoice: true | false (gracz może zmienić kamerę w Opcjach) },
//   objects: [{ id, name, prefab, pos: [x, y, z], rot: [x, y, z] (stopnie), scale, behavior?, orbit? { around, period }, asset?, materials?, shot?, sound?, soundRange?, dna? }],
//   rules?: { vars, hud, end, list } — reguły gry (js/scene/rules.js, docs/scene/rules.md); brak — scena bez reguł
//   save?: { slots, auto, every, keys } — zapis gry w tej scenie (js/scene/save.js, docs/scene/save.md); brak — domyślne
// }
// prefab: id z js/scene/prefabs.js; behavior: id z js/scene/behaviors.js, '' = bez zachowania, brak pola = domyślne
// dla prefabrykatu; asset: nazwa zasobu rodzaju prefabrykatu (prefab.assetKind, np. bryła z bloków z laboratorium
// bloków; brak — model domyślny prefabrykatu); materials: { gniazdo: wybór } — podmiana materiału gniazda modelu
// ('preset:<id>' — gotowy materiał MatKit albo nazwa zasobu „material” z laboratorium materiałów; js/scene/materials.js); shot: efekt strzału statku (prefab.shoots) — rodzaj efektu albo nazwa
// zasobu „effect” z laboratorium efektów (brak — strzał); sound: dźwięk przy obiekcie w grze (js/scene/sounds.js) — gotowy
// dźwięk lub tło miejsca SfxKit albo nazwa zasobu „sound” / „ambience” z laboratorium efektów dźwiękowych; soundRange:
// zasięg dźwięku [m] — odległość pełnej głośności (brak — domyślny rodzaju dźwięku); dna: geny rośliny z DNA (prefabrykat
// z polem dna, np. plants/dna — zapis literami z js/models/plants/growkit/dna.js, 'D---BDR-D'; js/scene/genetics.js); look: wygląd kamery — zasób „look” z laboratorium filtrów (js/scene/assets.js), '' = zwykły obraz.

import { normalizeRules } from './rules.js';
import { normalizeSaveSettings } from './save.js';
export const FORMAT = 'gamelab-scene', VERSION = 1;

export function emptyScene(name = 'New scene') {
  return { format: FORMAT, version: VERSION, name, env: { surface: 'sea', light: 'afternoon', look: '', sea: '', sky: '', land: '', vegetation: '', rocks: '', ui: '', cave: '', caveGlow: true, music: '', musicAction: '', camera: 'perspective', cameraChoice: false }, objects: [] };
}

let seq = 0;
// identyfikator sceny (pole uid): 8 znaków [a-z0-9] — dwie różne sceny o tej samej nazwie mają osobne zapisy gry
export const newSceneUid = () => (Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 6)).padEnd(8, '0');
export const newId = () => 'o' + Date.now().toString(36) + (seq++).toString(36);

export function makeObject(prefab, name, pos = [0, 0, 0]) {
  return { id: newId(), name: name || prefab, prefab, pos: pos.slice(), rot: [0, 0, 0], scale: 1 };
}

// sprawdza i uzupełnia dane z pliku lub z pamięci przeglądarki; zwraca poprawną scenę albo rzuca błąd
export const SURFACES = ['sea', 'land', 'space', 'underground'];
export const CAMERAS = ['perspective', 'iso', 'top'];   // kamera sceny w grze (env.camera)
export function normalize(d) {
  if (!d || typeof d !== 'object' || d.format !== FORMAT) throw new Error('Not a GameLaboratory scene (format: ' + FORMAT + ').');
  if (typeof d.version === 'number' && d.version > VERSION) throw new Error(`The scene is from a newer version of GameLaboratory (scene format ${d.version}, this one reads up to ${VERSION}).`);
  // wersja: całkowita 1…VERSION; jej brak — dawny zapis (jak 1); inny typ albo „future” — błąd zamiast cichej zgody
  if (d.version != null && !(Number.isInteger(d.version) && d.version >= 1)) throw new Error(`The scene has an invalid format version (${JSON.stringify(d.version)}; a whole number from 1 to ${VERSION}).`);
  const s = emptyScene(String(d.name || 'Scene'));
  if (typeof d.uid === 'string' && /^[a-z0-9]{1,16}$/.test(d.uid)) s.uid = d.uid;
  // środowisko: tylko znane pola, każde swojego typu (tekst albo prawda / fałsz); powierzchnia — jedna ze znanych
  const env = d.env && typeof d.env === 'object' ? d.env : {};
  for (const [k, def] of Object.entries(s.env)) {
    const v = env[k]; if (v == null) continue;
    if (typeof def === 'boolean') { if (typeof v === 'boolean') s.env[k] = v; else throw new Error(`env.${k} must be true or false (got ${JSON.stringify(v)}).`); }
    else if (typeof v === 'string') s.env[k] = v.slice(0, 80);
  }
  if (!SURFACES.includes(s.env.surface)) throw new Error(`Unknown surface "${s.env.surface}" (${SURFACES.join(' | ')}).`);
  if (!CAMERAS.includes(s.env.camera)) throw new Error(`Unknown camera "${s.env.camera}" (${CAMERAS.join(' | ')}).`);
  const ids = new Set();   // powtórzone id: następne obiekty dostają nowe (świat i zapis gry rozróżniają obiekty po id)
  // brak jednej współrzędnej (puste miejsce w tablicy, null z JSON) to zero — tak samo przed zapisem i po nim
  const num3 = (a, def) => { const v = Array.isArray(a) && a.length === 3 ? Array.from(a, (x) => (x == null ? 0 : +x)) : []; return v.length === 3 && v.every(Number.isFinite) ? v : def.slice(); };
  s.objects = (Array.isArray(d.objects) ? d.objects : []).filter((o) => o && typeof o.prefab === 'string').map((o) => ({
    id: (() => { const was = String(o.id || ''); let id = was || newId(); while (ids.has(id)) id = newId(); ids.add(id);
      // odwołania (orbita, reguły) do powtórzonego id wskazują dalej pierwszy obiekt — ostrzeżenie zamiast cichej zmiany
      if (was && id !== was) console.warn(`Scene: the id "${was}" is used twice — "${o.name || o.prefab}" got "${id}"; references to "${was}" mean the first object`);
      return id; })(), name: String(o.name || o.prefab), prefab: o.prefab,
    pos: num3(o.pos, [0, 0, 0]), rot: num3(o.rot, [0, 0, 0]), scale: Number.isFinite(+o.scale) && +o.scale > 0 ? +o.scale : 1,
    ...(typeof o.behavior === 'string' ? { behavior: o.behavior } : {}),
    ...(typeof o.asset === 'string' && o.asset ? { asset: o.asset.slice(0, 40) } : {}),
    ...(materialsOf(o.materials) ? { materials: materialsOf(o.materials) } : {}),
    ...(typeof o.shot === 'string' && o.shot ? { shot: o.shot.slice(0, 40) } : {}),
    ...(typeof o.sound === 'string' && o.sound ? { sound: o.sound.slice(0, 40) } : {}),
    ...(+o.soundRange > 0 ? { soundRange: Math.min(2000, +o.soundRange) } : {}),
    ...(typeof o.dna === 'string' && /^[A-Za-z-]{1,24}$/.test(o.dna) ? { dna: o.dna.toUpperCase() } : {}),   // poprawność genów sprawdza model (zły zapis — roślina domyślna)
    ...(o.orbit && typeof o.orbit === 'object' ? { orbit: { ...(typeof o.orbit.around === 'string' ? { around: o.orbit.around } : {}), ...(+o.orbit.period > 0 && Number.isFinite(+o.orbit.period) ? { period: +o.orbit.period } : {}) } } : {}),
  }));
  const rules = normalizeRules(d.rules); if (rules) s.rules = rules;
  const save = normalizeSaveSettings(d.save); if (save) s.save = save;
  return s;
}

// podmiana modelu obiektu: pola, które nowy prefabrykat (def z rejestru) nie obsługuje → { patch (do store.update), dropped
// (nazwy pól) }. Położenie, nazwa, skala i dźwięk są wspólne; gniazda materiałów należą do modelu, więc wracają do jego własnych
export function misfits(o, def, behaviorsFor) {
  const patch = {}, dropped = [], fit = behaviorsFor(def.id);
  const drop = (k, v) => { patch[k] = v; dropped.push(k); };
  if (o.behavior && !fit.includes(o.behavior)) drop('behavior', undefined);
  if (o.orbit && !fit.includes('orbit')) drop('orbit', undefined);
  if (o.asset && !def.assetKind) drop('asset', '');
  if (o.materials) drop('materials', undefined);
  if (o.shot && !def.shoots) drop('shot', '');
  if (o.dna && !def.dna) drop('dna', '');
  return { patch, dropped };
}

// materiały obiektu: { gniazdo: wybór } — tylko teksty, najwyżej MATERIAL_MAX.slots gniazd; pusty — brak pola. Te same
// granice sprawdza API przy zmianie (js/scene/api.js)
export const MATERIAL_MAX = { slots: 24, slot: 24, name: 48 };
export function materialsOf(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
  const out = {};
  Object.keys(m).slice(0, MATERIAL_MAX.slots).forEach((k) => { if (typeof m[k] === 'string' && m[k]) out[String(k).slice(0, MATERIAL_MAX.slot)] = m[k].slice(0, MATERIAL_MAX.name); });
  return Object.keys(out).length ? out : null;
}

export const clone = (s) => JSON.parse(JSON.stringify(s));
