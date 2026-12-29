// API sceny (dla AI i dla ludzi): polecenia JSON na scenie jako danych. Silnik, bez Three.js — działa na tym samym
// stanie co edytor (store: jedyne źródło prawdy), więc wszystko, co zrobi polecenie, widać od razu w oknach i w 3D.
//
// Polecenie: { "cmd": "…", …argumenty } albo lista poleceń (wykonane po kolei, wynik — lista wyników, jeden krok cofania).
// Wynik: { ok: true, … } albo { ok: false, code, field?, error } — code to stały kod błędu (CODES niżej; AI poprawia
// polecenie po kodzie, nie po treści), field — pole polecenia, którego dotyczy błąd. Pełna lista: { "cmd": "help" }.
// Paczka: { "commands": [ … ], "dry": true | false, "atomic": true | false } → { ok, results, … }
//   dry — próba na sucho: polecenia działają na kopii sceny (store.trial), scena, widok i historia zostają bez zmian;
//         wynik mówi, co by się zmieniło (changes: added, removed, changed, env, rules, save) i co zgłosiłby lekarz
//         sceny (check). Polecenia gry i widoku (play, stop, act, camera, effect, sound, music, ui, save, restore) — błąd
//         „not-in-dry-run”.
//   atomic — wszystko albo nic (store.atomic): pierwszy błąd zatrzymuje paczkę, scena wraca do stanu sprzed niej
//         (bez kroku w historii), reszta poleceń — { ok: false, code: "skipped" }; rolledBack: true. Tylko polecenia sceny:
//         polecenie gry albo widoku w paczce — „not-atomic” (tego cofnąć się nie da).
//   Pojedyncze polecenie z "dry": true — jak paczka z jednym poleceniem.
// Obiekt wskazuje się przez "id" albo "name" (nazwa bez rozróżniania wielkości liter, musi być jednoznaczna).
//
// Dziennik poleceń (powtarzalność pracy AI): każde wywołanie run() — polecenie, lista albo paczka — trafia do dziennika
// z wynikiem (ok, kody błędów), czasem i skrótem sceny przed i po (sceneHash). Zapisane polecenie jest odtwarzalne:
// "add" dostaje id, które nadał, "new" — uid, "load" — scenę po sprawdzeniu. Zmiana sceny poza API (edytor, plik) —
// następny wpis niesie stan sceny („sync”); co 100 wpisów punkt kontrolny ze stanem sceny; najwyżej 600 wpisów
// (najstarsze odpadają do punktu kontrolnego, który staje się początkiem).
//   { "cmd": "journal" } → { start, entries, count } ("last": n — tylko ostatnie; "clear": true — od nowa, od obecnej sceny)
//   { "cmd": "replay", "data": dziennik | [wpisy] | [polecenia], "dry": true?, "from": "start" | "current" }
//     → odtworzenie po kolei (od sceny początkowej dziennika, gdy jest, albo od obecnej) i porównanie każdego kroku
//     z zapisem: wynik ok / kody i skrót sceny po; pierwsza rozbieżność w „divergence”. "dry" — na kopii sceny (scena
//     i historia bez zmian; porównanie wariantów), bez "dry" — jeden krok cofania. Polecenia gry i widoku (play, stop,
//     act, camera, effect, sound, music, ui, save, restore) nie są wykonywane przy odtwarzaniu (stan gry to nie dane sceny).
//
// createSceneApi({ store, prefabs, behaviorsFor, lights, hooks }):
//   store        — stan sceny (editor/js/core/store.js: scene, add, update, remove, select, setEnv, load, reset)
//   prefabs      — [{ id, label, family, surface }] (z js/scene/prefabs.js, bez budowania)
//   behaviorsFor — (prefabId) → [id zachowań] (js/scene/behaviors.js)
//   lights       — dozwolone oświetlenia (['afternoon', …])
//   assets       — zasoby z nazwą: { kinds: ['sea', …], list(kind) → nazwy, skyPresets — id gotowych teł kosmosu }
//                  (js/scene/assets.js, js/scene/space.js)
//   hooks        — { build(fn) — zmiana, po której trzeba zbudować modele; group(fn) — lista poleceń jako jeden krok
//                  historii (cofnij / ponów); play(), stop(), playing(); check(opts) — lekarz sceny, js/scene/doctor.js;
//                  groundAt(x, z) → wysokość gruntu (m; na morzu linia wody 0; null — tu nie ma gruntu: kosmos, jaskinia);
//                  camera({ pos, target, fov }) → { pos, target, fov } — kamera widoku; materialSlots(obiekt) → gniazda (null — model jeszcze niezbudowany)
//                  materiałów zbudowanego modelu, materialChoices() → wybory materiałów (js/scene/materials.js);
//                  signalsOf(obiekt) → nazwy sygnałów jego zachowania, signalStates(obiekt) → { sygnał: tak / nie } w grze,
//                  rulesState() → stan gry z reguł w grze (js/scene/rules.js);
//                  save(slot, napis, dane?), restore(slot | zapis), saves() — zapis gry w grze (js/scene/save.js) }
//                  (nieobowiązkowe)
//   store.trial(fn), store.atomic(fn) — próba na sucho i „wszystko albo nic” (editor/js/core/store.js); bez nich paczka
//                  z dry / atomic kończy się błędem „not-available”
import { normalize, clone, misfits, MATERIAL_MAX } from './scene-data.js';
import { parseCode, dnaCode, GENES, CODE } from '../models/plants/growkit/dna.js';   // pole dna roślin z DNA (genetyka)
import { describe as graphicsCatalog, sceneHas, optionsFor } from '../core/graphics-options.js';   // opcje grafiki gry
import { normalizeRules, renameRule, MAX_RULES, TRIGGERS, CONDITIONS, EFFECTS, PLAY_CMDS } from './rules.js';
import { normalizeSaveSettings, saveSettingsOf, AUTO_KINDS, sceneHash } from './save.js';

const COMMANDS = {
  help: { args: '', does: 'this list' },
  describe: { args: '', does: 'the whole scene as data (format gamelab-scene) and a short summary' },
  prefabs: { args: '[family]', does: 'the models that can be added: id, name, family, where it stands, behaviours, and the kind of asset it takes (asset)' },
  add: { args: 'prefab, [name], [pos [x,y,z] m], [ground] (true — stands on the terrain: y is the ground height under pos, pos y is then the height above it; on the sea — the waterline), [rot [pitch,heading,roll] °], [scale], [behavior], [asset], [shot], [sound], [dna], [id] (its own id: letters, digits, _ -; must be free)', does: 'adds a model; returns its id (asset — a named asset of the kind the model takes, e.g. a block body from the blocks lab)' },
  set: { args: 'id | name, then any of: newName (with id also name), prefab, pos, rot, scale, behavior, orbit { around: id | name ("" — the nearest heavier body), period: s } (the orbit behaviour), asset (a named asset of the kind the model takes; "" — the default model), materials ({ slot: material } — swap a material of the model: a ready MatKit material "preset:rusty", "preset:concrete"… or a material asset from the materials lab; "" — the model’s own; the slots: "materials" command), shot (a ship that shoots: the look of its shots — an effect id or a saved effect from the effects lab; "" — the shot), sound (a sound at the object during play: a ready sound — fire, engine, bird…, a ready place ambience — forest, park, seaside, storm, night, campfire, or a sound / ambience asset from the sound effects lab; "" — none), soundRange (m: full volume up to it, then it fades — about 8.5× further it is at 10%; 0 — the default of the sound), dna (a plant from DNA — plants/dna: the genes as letters, e.g. "D---BDR-D"; "" — the default plant)', does: 'changes an object' },
  materials: { args: 'id | name', does: 'the material slots of the object (swap with set materials), what each has now, and the materials to choose from' },
  move: { args: 'id | name, by [dx,dy,dz] m', does: 'moves an object by an offset' },
  remove: { args: 'id | name', does: 'removes an object' },
  env: { args: 'camera ("perspective" | "iso" — orthographic at 35.26° | "top" — straight down; the camera in play), cameraChoice (true — the player may switch it in Options → Graphics), any of: music, musicAction ("mood:<id>", "song:<id>" or a music asset from the music lab; the action music plays after explosions and shots, 20 s; "" — none), vegetation (on a land terrain: a vegetation asset from the plants lab — forests, copses and grass by biome; "" — none), rocks (on a land terrain: a rocks asset from the rocks lab — boulders and scree by biome and slope; "" — none), surface (sea | land | space | underground — inside a cave), cave (underground: a cave asset name from the cave lab, "" — the default cave, "none" — no cave: an interior, rooms stand in the scene), caveGlow (underground: true — a faint glow to see the cave, false — true darkness), light (a ready light or a weather asset name), look, ui (a game UI asset name, "" — none), land (a land asset name, "" — the plain ground), sea (a sea asset name, "" — the default sea), sky (any surface: "" — the default for the surface, "day" — the day sky, "preset:<id>" — a ready space sky, or a sky asset name)', does: 'changes the environment' },
  assets: { args: '[kind]', does: 'named assets saved in the labs, by kind (sea — the water lab, sky — the celestial bodies lab, look — the filters lab, weather — the look lab, land — the land lab, vegetation — the plants lab, rock and rocks — the rocks lab, system — the systems lab, ui and uiskin — the game UI lab, material — the materials lab, blocks — the blocks lab) and the ready skies' },
  select: { args: 'id | name, or nothing', does: 'selects an object in the editor (nothing: the environment)' },
  camera: { args: 'any of: pos [x,y,z] m, target [x,y,z] m | object id | name (where it looks), fov (°, 10…120); nothing — only read', does: 'sets the view camera (in the editor and in play until the player moves it); returns pos, target, fov as they are — the editor keeps the camera at or above the height of its target, so a camera below its target is raised' },
  new: { args: '[name], [uid] (the scene\'s save key; a new one by default)', does: 'an empty scene' },
  load: { args: 'scene (format gamelab-scene)', does: 'replaces the whole scene' },
  act: { args: 'id | name, action (from "actions"), [on] (a toggle: true / false; without — switches)', does: 'during play: the object does an action (a spaceship: fire, scan, print, offline, destroy) — an "action" event' },
  actions: { args: 'id | name', does: 'during play: the object\'s actions' },
  events: { args: '[n]', does: 'the last n events (default 20)' },
  ui: { args: 'during play, one of: say { who, text, choices, voice (a ready voice — narrator, robot, villager, child, giant, radio, android, ghost — or a voice asset from the speech lab; without it — the voice the game UI gives the character in voices, else no voice) }, log (text) [kind], banner (text) [sub], show (screen), hide, open (window), close (window)', does: 'the game UI of the scene (env.ui): a line of dialogue (returns at once; the choice comes as a "ui" event), an event log entry, a banner, a menu screen, a window' },
  effect: { args: 'effect (shot | orb | debris | bolt | zap | bubble | hole | laser | piercer | storm | tow | cutter | field | warp | marker | portal | scan | smoke | sparks | explosion | scorch | ember, or an effect asset name from the effects lab), then: from, to (shot, orb, bubble, laser, piercer, storm, tow, cutter; warp: from, dir) | at, [dir] (debris, hole, field, marker, portal, scan, smoke, sparks, scorch, ember; explosion: at, radius) | path [p, p, …] (bolt, zap) — each point [x,y,z] m or an object id | name', does: 'shows an effect — an "effect" event (anything listening gets it)' },
  sound: { args: 'sound (a ready sound — explosion, gunshot, thunder, splash, impact, hit, bird, ui… — or a sound asset from the sound effects lab), at [x,y,z] m | object id | name', does: 'plays a sound once at a place (a continuous sound: 4 s); behaviours, shots and effects sound by themselves during play' },
  music: { args: 'during play: play (a music name like env.music; "" — silence) | action (true — the action music now)', does: 'changes the music while playing' },
  graphicsOptions: { args: '', does: 'the engine\'s graphics options for the game\'s Options screen (js/core/graphics-options.js): each with its range, presets, GPU cost and when it makes sense (needs: space | sea | shadows); "forScene" — the ids that fit this scene. A game UI uses them with screens.graphics: "standard" (all that fit) or { "standard": true, "options": [ids or groups] }' },
  check: { args: '[budget { tris, draws }]', does: 'the scene doctor: problems in the scene (wrong environment, under the ground or in the air, overlapping, missing assets, unfitting behaviours, cost over the budget), each with a proposed fix (commands) — nothing is changed' },
  rules: { args: 'nothing — read; set { vars, hud, end, list } — replace all the game rules (null — none); or any of: vars, hud, end ("stop" — the game stands under the end screen, "live" — the scene goes on)', does: 'the game rules of the scene (docs/scene/rules.md): when (start | time s | every s | action + object | choice | effect | near + to + dist | far + from + dist | signal + object | var + op + value) → if [conditions: var, near, far, signal, time] → then [win, lose, add + value, set + value, enable, disable, wait s, cmd (ui, effect, sound, music, act, camera), next (a ready scene id) + keep [numbers carried over], save (an autosave — a checkpoint with a label)]; vars — the game\'s numbers (time is always there), hud — which numbers the player sees' },
  rule: { args: 'add { name, when, if, then, once, off } | remove "name" | set "name" + any of when, if, then, once, off', does: 'one game rule' },
  signals: { args: 'id | name', does: 'the signals the object\'s behaviour reports for the rules (during play: on / off now)' },
  vars: { args: '', does: 'during play: the game\'s numbers from the rules, whether the game has ended, the rules that are off and those already run' },
  saveSettings: { args: 'nothing — read; any of: slots (0…9 — the player\'s save slots), auto (["pause", "rule", "every"] — when the game saves itself: on pause, on a rule\'s save effect, every n s), every (s, ≥ 30), keys (true — F5 quick save, F9 quick load); set: null — the defaults', does: 'how the game saves in this scene (docs/scene/save.md)' },
  save: { args: 'during play: [slot] ("1"…"9", "quick", "auto"; default "quick"), [label], [data] (true — also return the save itself, format gamelab-save)', does: 'saves the game state: objects and their behaviours, the junkyard items, the destruction, the rules, the game UI trees' },
  restore: { args: 'during play: slot | data (a save, format gamelab-save)', does: 'loads a saved game state (a save from another version of the scene loads what matches, with warnings)' },
  saves: { args: '', does: 'the saves of this scene in this browser: slot, label, date, game time' },
  play: { args: '', does: 'runs the behaviours (like ▶ Play)' },
  stop: { args: '', does: 'back to editing' },
  journal: { args: 'last?, clear? (a single command, not in a list)', does: 'the log of API calls: each call with its result codes and the scene hash before and after — replayable' },
  replay: { args: 'data (a journal, entries or commands), dry?, from? ("start" | "current")', does: 'runs a journal again step by step and compares each result and scene hash; the first difference is "divergence"' },
};
const MUTATING = new Set(['add', 'set', 'move', 'remove', 'env', 'new', 'load', 'rule', 'saveSettings']);
// polecenia, które ruszają grę albo widok — poza próbą na sucho
const LIVE = new Set(['play', 'stop', 'act', 'camera', 'effect', 'sound', 'music', 'ui', 'save', 'restore']);
// stałe kody błędów (pole „code” wyniku)
export const CODES = {
  'bad-command': 'the command is not an object { "cmd": … }', 'unknown-command': 'no such command (see help)',
  'missing': 'a required argument is missing (field)', 'bad-type': 'an argument has the wrong type (field)',
  'out-of-range': 'a number is outside its range (field)', 'unknown-choice': 'a name that is not on the list of choices (field)',
  'unknown-prefab': 'no such prefab (see prefabs)', 'unknown-object': 'no object with that id or name', 'ambiguous-object': 'several objects have that name — use the id',
  'not-fitting': 'the value does not fit this object (behaviour, asset, shot, material slot, dna)', 'no-ground': 'no ground under the point',
  'scene-playing': 'the scene is playing — stop first', 'not-playing': 'during play only — play first', 'not-available': 'not available on this page',
  'action-failed': 'the behaviour refused the action', 'invalid': 'the data is not valid',
  'conflict': 'several alternatives given in one command (one of them only) — field: the second one', 'not-atomic': 'a game or view command in an atomic batch (it cannot be undone)', 'not-in-dry-run': 'changes the game or the view — not in a dry run',
  'skipped': 'not run: an earlier command of an atomic batch failed', 'bad-batch': 'a batch is { "commands": [ … ], "dry", "atomic" }',
  'id-taken': 'an object with that id already exists', 'bad-journal': 'replay data is a journal { start?, entries }, a list of entries or a list of commands',
};

export function createSceneApi({ store, prefabs, behaviorsFor = () => [], lights = [], assets = { kinds: [], list: () => [] }, hooks = {} }) {
  let dry = null;   // próba na sucho: { env } — środowisko sceny na początku próby
  let whole = false;   // trwa paczka atomowa: modele budują się raz, po niej (cofnięta nie zostawia budowy)
  let loaded = [];   // sceny po wczytaniu (polecenie load) z obecnego wywołania — do dziennika
  const build = (fn) => (dry || whole || !hooks.build ? fn() : hooks.build(fn));   // na sucho nic się nie buduje
  const fail = (error, code = 'invalid', field) => { const e = new Error(error); e.code = code; if (field != null) e.field = String(field); throw e; };
  const prefabOf = (id) => prefabs.find((p) => p.id === id) || fail(`unknown prefab "${id}" (see {"cmd":"prefabs"})`, 'unknown-prefab', 'prefab');
  // liczby tylko jako liczby JSON (bez zamiany null, "", true, "12" na liczbę — zły typ to błąd, nie inna zmiana sceny)
  const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
  const vec3 = (v, what) => (Array.isArray(v) && v.length === 3 && Array.from(v).every(isNum) ? v.slice() : fail(`${what} must be [x, y, z] numbers`, 'bad-type', what));
  // reguły podane w poleceniu: nieczytelne „when”, „if” albo „then” to błąd polecenia, a nie po cichu wyłączona reguła
  // (reguła już wcześniej tak oznaczona i wyłączona przechodzi — można poprawić inną)
  const readable = (list, given) => {
    const src = (Array.isArray(given) ? given : []).filter((r) => r && typeof r === 'object');
    list.forEach((r, k) => { if (r.bad && !(src[k] && src[k].off && src[k].bad)) fail(`rule "${r.name}": ${r.bad.join(', ')} — not a known trigger, condition or effect, or a wrong value (when: ${TRIGGERS.join(', ')}; if: ${CONDITIONS.join(', ')}; then: ${EFFECTS.join(', ')})`, 'invalid', r.bad[0].split(' ')[0]); });
  };
  const num = (v, what) => (isNum(v) ? v : fail(`${what} must be a number`, 'bad-type', what));
  function target(c) {
    const S = store.scene;
    if (c.id != null) return S.objects.find((o) => o.id === String(c.id)) || fail(`no object with id "${c.id}"`, 'unknown-object', 'id');
    if (c.name != null) {
      const n = String(c.name).toLowerCase(), all = S.objects.filter((o) => o.name.toLowerCase() === n);
      if (all.length > 1) fail(`${all.length} objects are named "${c.name}": use the id`, 'ambiguous-object', 'name');
      return all[0] || fail(`no object named "${c.name}"`, 'unknown-object', 'name');
    }
    return fail('give the object: "id" or "name"', 'missing', 'id');
  }
  function behavior(prefabId, b) {
    if (b == null) return undefined;
    const fit = behaviorsFor(prefabId);
    if (b !== '' && !fit.includes(b)) fail(`behaviour "${b}" does not fit ${prefabId} (fits: ${fit.join(', ') || 'none'}; "" — none)`, 'not-fitting', 'behavior');
    return String(b);
  }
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
  // punkt: [x, y, z] m albo obiekt (id albo nazwa) — jego położenie teraz (w grze: tam, gdzie go niesie zachowanie)
  const place = (p, f) => (Array.isArray(p) ? vec3(p, f) : (() => { const o = target(store.scene.objects.some((q) => q.id === p) ? { id: p } : { name: p }); return hooks.objectPos ? hooks.objectPos(o) : o.pos; })());
  const summary = (o) => clone({ id: o.id, name: o.name, prefab: o.prefab, pos: o.pos, rot: o.rot, scale: o.scale, ...(o.behavior != null ? { behavior: o.behavior } : {}), ...(o.orbit ? { orbit: o.orbit } : {}), ...(o.asset ? { asset: o.asset } : {}), ...(o.materials ? { materials: o.materials } : {}), ...(o.shot ? { shot: o.shot } : {}), ...(o.sound ? { sound: o.sound } : {}), ...(o.soundRange ? { soundRange: o.soundRange } : {}), ...(o.dna ? { dna: o.dna } : {}) });

  const run1 = {
    help: () => ({ commands: COMMANDS, codes: CODES, notes: 'Units: metres, degrees. Y is up; heading 0 looks along +Z. An object is named by "id" or "name". A list of commands runs in order (one undo step). A batch { "commands": [ … ], "dry": true } tries the commands on a copy of the scene and tells what would change; "atomic": true — all or nothing (the first error undoes the batch). A failed command returns { ok: false, code, field, error } — code is one of codes.' }),
    graphicsOptions: () => {
      const S = store.scene, has = sceneHas({ surface: S.env.surface, space: S.env.surface === 'space', sea: S.env.surface === 'sea' || S.env.surface === 'land', shadows: S.env.surface !== 'underground', cameraChoice: S.env.cameraChoice === true });
      return { ...graphicsCatalog(), forScene: optionsFor(has).map((o) => o.id) };
    },
    describe: () => {
      const S = store.scene;
      return { scene: clone(S), summary: `${S.name}: ${S.env.surface}, ${S.env.light}${S.env.look ? ', look ' + S.env.look : ''}; ${S.objects.length} object(s)${hooks.playing && hooks.playing() ? '; playing' : ''}` };
    },
    prefabs: (c) => ({ prefabs: prefabs.filter((p) => !c.family || p.family === c.family).map((p) => ({ id: p.id, name: p.label, family: p.family, stands: p.surface, behaviors: behaviorsFor(p.id), ...(p.assetKind ? { asset: p.assetKind } : {}), ...(p.shoots ? { shoots: true } : {}), ...(p.dna ? { dna: true } : {}) })) }),
    add: (c) => {
      const p = prefabOf(c.prefab), x = patch({ ...c, newName: null }, p.id);
      let pos = x.pos || [0, p.surface === 'air' ? 30 : 0, 0];   // statek kosmiczny: na wysokości 0, jak inne
      if (c.ground) {   // na gruncie: punkt zaczepienia modelu na wysokości gruntu pod nim (jak poprawka lekarza sceny); y z pos — nad gruntem
        if (dry && JSON.stringify(store.scene.env) !== dry.env) fail('ground: the environment changed earlier in this dry run — the ground cannot be measured before it is applied', 'not-in-dry-run', 'ground');
        const g = hooks.groundAt ? hooks.groundAt(pos[0], pos[2]) : null;
        if (g == null) fail(`ground: the scene has no ground here (surface ${store.scene.env.surface}); give pos with y`, 'no-ground', 'ground');
        pos = [pos[0], +(g + (x.pos ? pos[1] : p.surface === 'air' ? 30 : 0)).toFixed(3), pos[2]];
      }
      let id = null;   // id podane (odtwarzanie dziennika, stałe id dla AI): litery, cyfry, _ i -, wolne
      if (c.id != null) {
        id = String(c.id); if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) fail('id: 1–40 letters, digits, _ or -', 'bad-type', 'id');
        if (store.scene.objects.some((q) => q.id === id)) fail(`an object with id "${id}" already exists`, 'id-taken', 'id');
      }
      if (x.materials) x.materials = slotsFor({}, { prefab: p.id, asset: x.asset }, x.materials);
      let o; build(() => { o = store.add(p.id, c.name != null ? String(c.name).slice(0, 60) : p.label, pos, id); delete x.pos; if (Object.keys(x).length) store.update(o.id, x); });
      return { id: o.id, object: summary(o), ...(x.materials ? { unchecked: ['materials'] } : {}) };   // gniazda zna dopiero zbudowany model — potem mówi o nich „check”
    },
    set: (c) => {
      const o = target(c), pf = c.prefab != null ? prefabOf(c.prefab).id : o.prefab;
      const x = patch({ ...c, newName: c.newName ?? (c.id != null ? c.name : undefined) }, pf);   // z id: "name" to nowa nazwa
      if (pf !== o.prefab) x.prefab = pf;
      if (x.orbit) x.orbit = { ...(o.orbit || {}), ...x.orbit };
      // gniazda materiałów zna dopiero zbudowany model — przy zmianie prefabrykatu nie ma ich jeszcze (stare by skłamały)
      if (x.materials && x.prefab) fail('materials: change the prefab first, then set materials in the next command (slots come from the built model)', 'conflict', 'materials');
      let unchecked = false;
      if (x.materials) {   // gniazda tego modelu (zbudowanego; null — jeszcze niezbudowany); pozostałe gniazda zostają. "" zdejmuje też wpis bez gniazda
        const slots = hooks.materialSlots ? hooks.materialSlots(o) : null, bad = slots && Object.keys(x.materials).filter((k) => !slots.includes(k) && !(x.materials[k] === '' && o.materials && o.materials[k]));
        if (bad && bad.length) fail(`materials: ${o.name} has no slot ${bad.join(', ')} (slots: ${slots.join(', ') || 'none — its model has no MatKit materials yet'})`, 'not-fitting', 'materials');
        unchecked = !slots; x.materials = slotsFor(o.materials || {}, x.materials);
      }
      if (!Object.keys(x).length) fail('nothing to change', 'missing');
      // inny model: pola, których nie obsługuje, wracają do domyślnych (podane w poleceniu już sprawdził patch)
      const off = x.prefab ? misfits(o, prefabOf(pf), behaviorsFor) : null, dropped = off ? off.dropped.filter((k) => !(k in x)) : [];
      build(() => store.update(o.id, { ...(off ? off.patch : {}), ...x }));
      return { object: summary(o), ...(dropped.length ? { dropped } : {}), ...(unchecked ? { unchecked: ['materials'] } : {}) };
    },
    materials: (c) => {
      const o = target(c), ok = hooks.materialChoices ? hooks.materialChoices() : [];
      return { object: o.id, slots: (hooks.materialSlots && hooks.materialSlots(o)) || [], now: { ...o.materials }, ready: ok.filter((v) => v.startsWith('preset:')), saved: ok.filter((v) => !v.startsWith('preset:')) };
    },
    move: (c) => { const o = target(c), d = vec3(c.by, 'by'); store.update(o.id, { pos: o.pos.map((v, i) => +(v + d[i]).toFixed(3)) }); return { object: summary(o) }; },
    remove: (c) => { const o = target(c); store.remove(o.id); return { removed: o.id }; },
    env: (c) => {
      const e = {};
      if (c.surface != null) e.surface = ['sea', 'land', 'space', 'underground'].includes(c.surface) ? c.surface : fail('surface: sea | land | space | underground', 'unknown-choice', 'surface');
      if (c.camera != null) e.camera = ['perspective', 'iso', 'top'].includes(c.camera) ? c.camera : fail('camera: perspective | iso | top', 'unknown-choice', 'camera');   // kamera w grze
      if (c.cameraChoice != null) e.cameraChoice = typeof c.cameraChoice === 'boolean' ? c.cameraChoice : fail('cameraChoice: true | false', 'bad-type', 'cameraChoice');   // gracz może ją zmienić
      if (c.caveGlow != null) e.caveGlow = typeof c.caveGlow === 'boolean' ? c.caveGlow : fail('caveGlow: true | false', 'bad-type', 'caveGlow');   // podziemie: poświata (false — ciemność)
      if (c.cave != null) { const n = String(c.cave), all = assets.list('cave'); e.cave = n === '' || n === 'none' || all.includes(n) ? n : fail(`no cave "${n}" (caves: ${all.join(', ') || 'none yet — save one in the cave lab'}; "" — the default cave, "none" — no cave)`, 'unknown-choice', 'cave'); }
      if (c.light != null) { const n = String(c.light), wx = assets.list('weather'); e.light = lights.includes(n) || wx.includes(n) ? n : fail(`light: ${lights.join(' | ')}${wx.length ? ' or a saved weather: ' + wx.join(', ') : ''}`, 'unknown-choice', 'light'); }
      if (c.look != null) { const n = String(c.look), all = assets.list('look'); e.look = n === '' || all.includes(n) ? n : fail(`no camera look "${n}" (looks: ${all.join(', ') || 'none yet — save one in the filters lab'})`, 'unknown-choice', 'look'); }
      if (c.sea != null) { const n = String(c.sea), all = assets.list('sea'); e.sea = n === '' || all.includes(n) ? n : fail(`no sea asset "${n}" (seas: ${all.join(', ') || 'none yet — save one in the water lab'})`, 'unknown-choice', 'sea'); }
      if (c.land != null) { const n = String(c.land), all = assets.list('land'); e.land = n === '' || all.includes(n) ? n : fail(`no land "${n}" (lands: ${all.join(', ') || 'none yet — save one in the land lab'}; "" — the plain ground)`, 'unknown-choice', 'land'); }
      if (c.vegetation != null) { const n = String(c.vegetation), all = assets.list('vegetation'); e.vegetation = n === '' || all.includes(n) ? n : fail(`no vegetation "${n}" (saved: ${all.join(', ') || 'none yet — save one in the plants lab, Landscape'}; "" — none)`, 'unknown-choice', 'vegetation'); }
      if (c.rocks != null) { const n = String(c.rocks), all = assets.list('rocks'); e.rocks = n === '' || all.includes(n) ? n : fail(`no rocks "${n}" (saved: ${all.join(', ') || 'none yet — save one in the rocks lab, Field'}; "" — none)`, 'unknown-choice', 'rocks'); }
      if (c.ui != null) { const n = String(c.ui), all = assets.list('ui'); e.ui = n === '' || all.includes(n) ? n : fail(`no game UI "${n}" (UIs: ${all.join(', ') || 'none yet — save one in the game UI lab'}; "" — none)`, 'unknown-choice', 'ui'); }
      if (c.sky != null) {
        const n = String(c.sky), all = assets.list('sky'), ready = (assets.skyPresets || []).map((id) => 'preset:' + id);
        e.sky = n === '' || n === 'day' || all.includes(n) || ready.includes(n) || (n.startsWith('preset:') && !ready.length) ? n
          : fail(`no sky "${n}" ("day", ready: ${ready.join(', ') || 'preset:deep, preset:quiet, preset:crimson, preset:emerald, preset:core, preset:black'}; saved: ${all.join(', ') || 'none yet — save one in the celestial bodies lab'})`, 'unknown-choice', 'sky');
      }
      for (const f of ['music', 'musicAction']) if (c[f] != null) {   // muzyka (js/scene/music.js): nastrój, piosenka albo zasób „music”
        const n = String(c[f]), all = hooks.musicNames ? hooks.musicNames() : null;
        e[f] = n === '' || !all || all.includes(n) ? n : fail(`${f}: one of ${all.join(', ')}; "" — none`, 'unknown-choice', f);
      }
      if (!Object.keys(e).length) fail('nothing to change (surface, light, look, land, sea, sky, ui, music, musicAction)', 'missing');
      store.setEnv(e); return { env: clone(store.scene.env) };
    },
    assets: (c) => {
      const kinds = c.kind ? [c.kind] : assets.kinds;
      kinds.forEach((k) => { if (!assets.kinds.includes(k)) fail(`unknown asset kind "${k}" (kinds: ${assets.kinds.join(', ')})`, 'unknown-choice', 'kind'); });
      return { assets: Object.fromEntries(kinds.map((k) => [k, assets.list(k)])), readySkies: (assets.skyPresets || []).map((id) => 'preset:' + id) };
    },
    select: (c) => { const o = c.id == null && c.name == null ? null : target(c); store.select(o ? o.id : null); return { selected: o ? o.id : null }; },
    camera: (c) => {
      if (!hooks.camera) fail('the camera is not available here', 'not-available');
      const want = {};
      if (c.pos != null) want.pos = vec3(c.pos, 'pos');
      if (c.target != null) want.target = place(c.target, 'target');
      if (c.fov != null) { want.fov = num(c.fov, 'fov'); if (!(want.fov >= 10 && want.fov <= 120)) fail('fov: 10…120 (degrees)', 'out-of-range', 'fov'); }
      return { camera: hooks.camera(want) };
    },
    new: (c) => {
      if (c.uid != null && !/^[a-z0-9]{1,16}$/.test(String(c.uid))) fail('uid: 1–16 letters a-z and digits', 'bad-type', 'uid');
      store.reset(String(c.name || 'New scene'), c.uid != null ? String(c.uid) : undefined); return { scene: store.scene.name, uid: store.scene.uid };
    },
    load: (c) => { const s = normalize(c.scene); build(() => store.load(s)); loaded.push(clone(store.scene)); return { objects: s.objects.length }; },
    play: () => { if (!hooks.play) fail('play is not available here', 'not-available'); hooks.play(); return { playing: !!(hooks.playing && hooks.playing()) }; },
    stop: () => { if (hooks.stop) hooks.stop(); return { playing: false }; },
    act: (c) => {
      if (!hooks.act || !(hooks.playing && hooks.playing())) fail('not playing: {"cmd":"play"} first', 'not-playing');
      const o = target(c); if (c.action == null) fail('action: one of {"cmd":"actions"}', 'missing', 'action');
      const r = hooks.act(o, String(c.action), c.on); if (!r.ok) fail(r.error, 'action-failed', 'action'); return { object: o.id, ...r };
    },
    actions: (c) => {
      if (!hooks.actionsOf || !(hooks.playing && hooks.playing())) fail('not playing: {"cmd":"play"} first', 'not-playing');
      const o = target(c); return { object: o.id, actions: hooks.actionsOf(o) };
    },
    ui: (c) => {
      const u = hooks.gameUI && hooks.gameUI(); if (!u) fail('no game UI: set env.ui (a UI saved in the game UI lab) and {"cmd":"play"}', 'not-available', 'env.ui');
      const acts = ['say', 'log', 'banner', 'show', 'hide', 'open', 'close'].filter((k) => c[k] != null && c[k] !== false);
      if (acts.length > 1) fail(`one action per command (given: ${acts.join(', ')}) — use a list of commands`, 'conflict', acts[1]);
      if (c.say) { u.say(c.say); return { said: true }; }
      if (c.log != null) { u.log(String(c.log), c.kind); return { logged: true }; }
      if (c.banner != null) { u.banner(String(c.banner), c.sub || ''); return { banner: true }; }
      if (c.show != null) { if (!u.show(String(c.show))) fail(`no screen "${c.show}" (screens: ${Object.keys(u.def.screens).join(', ')})`, 'unknown-choice', 'show'); return { screen: c.show }; }
      if (c.hide) { u.hide(); return { screen: null }; }
      if (c.open != null) { if (!u.open(String(c.open))) fail(`no window "${c.open}"`, 'unknown-choice', 'open'); return { window: c.open }; }
      if (c.close != null) { const wins = (u.def.windows || []).map((w) => w.id); if (!wins.includes(String(c.close))) fail(`no window "${c.close}" (windows: ${wins.join(', ') || 'none'})`, 'unknown-choice', 'close'); u.close(String(c.close)); return { closed: c.close }; }
      return fail('one of: say, log, banner, show, hide, open, close', 'missing');
    },
    effect: (c) => {
      if (!hooks.effect) fail('effects are not available here', 'not-available');
      const n = String(c.effect || ''), kinds = hooks.effectKinds || [], saved = assets.list('effect');
      const e = saved.includes(n) ? { asset: n } : kinds.includes(n) ? { kind: n } : fail(`effect: one of ${kinds.join(', ')}${saved.length ? ' or a saved effect: ' + saved.join(', ') : ''}`, 'unknown-choice', 'effect');
      // punkt: [x, y, z] m albo obiekt (id albo nazwa) — jego położenie teraz (w grze: tam, gdzie go niesie zachowanie)
      const pt = place;
      // pola wymagane przez rodzaj (FX_KINDS.needs, bez „?”) — brak to błąd, nie efekt w początku układu
      const needs = String((hooks.effectNeeds && hooks.effectNeeds(n)) || '').split(',').map((s) => s.trim()).filter((s) => s && !s.endsWith('?'));
      for (const f of needs) if (c[f] == null) fail(`effect ${n} needs: ${needs.join(', ')} (missing ${f})`, 'missing', f);
      for (const f of ['from', 'to', 'at', 'dir']) if (c[f] != null) e[f] = f === 'dir' ? vec3(c[f], f) : pt(c[f], f);
      for (const f of ['radius', 'n', 'size', 'frames']) if (c[f] != null) e[f] = num(c[f], f);   // wybuch, iskry, znak, czas
      if (c.path != null) { if (!Array.isArray(c.path) || c.path.length < 2) fail('path: at least two points', 'bad-type', 'path'); e.path = c.path.map((p, i) => pt(p, 'path[' + i + ']')); }
      hooks.effect(e); return { effect: n, ...e };
    },
    sound: (c) => {
      if (!hooks.sound) fail('sound is not available here', 'not-available');
      if (c.at == null) fail('at: [x, y, z] m or an object id | name', 'missing', 'at');
      const n = String(c.sound || ''), at = place(c.at, 'at');
      try { hooks.sound(n, at); } catch (e) { fail(`${e.message} (ready: ${(hooks.soundNames ? hooks.soundNames() : []).join(', ')})`, 'unknown-choice', 'sound'); }
      return { sound: n, at };
    },
    music: (c) => {
      if (!hooks.music || !(hooks.playing && hooks.playing())) fail('during play only: {"cmd":"play"} first', 'not-playing');
      if (c.action) { if (hooks.music.action() === false) fail('the scene has no action music: set env.musicAction', 'not-available', 'action'); return { music: 'action' }; }
      if (c.play == null) fail('play (a music name, "" — silence) or action: true', 'missing', 'play');
      try { hooks.music.play(String(c.play)); } catch (e) { fail(`${e.message} (${(hooks.musicNames ? hooks.musicNames() : []).join(', ')})`, 'unknown-choice', 'play'); }
      return { music: String(c.play) };
    },
    check: (c) => {
      if (!hooks.check) fail('the scene doctor is not available here', 'not-available');
      const b = c.budget;
      if (b != null) {   // budżet: { tris, draws } — liczby ≥ 0; inne pola i typy to błąd (zły próg ukryłby przekroczenie)
        if (typeof b !== 'object' || Array.isArray(b)) fail('budget: { tris, draws } numbers', 'bad-type', 'budget');
        for (const k of Object.keys(b)) {
          if (k !== 'tris' && k !== 'draws') fail(`budget: only tris and draws (not "${k}")`, 'bad-type', 'budget.' + k);
          if (!(num(b[k], 'budget.' + k) >= 0)) fail(`budget.${k} must be ≥ 0`, 'out-of-range', 'budget.' + k);
        }
      }
      return hooks.check({ budget: b });
    },
    // reguły gry (js/scene/rules.js): odczyt, całość, części; jedna reguła; sygnały obiektu; stan gry w grze
    rules: (c) => {
      const keys = ['set', 'vars', 'hud', 'end', 'list'].filter((k) => c[k] !== undefined);
      if (!keys.length) return { rules: clone(store.scene.rules || null), kinds: { when: TRIGGERS, if: CONDITIONS, then: EFFECTS, cmd: PLAY_CMDS } };
      if (hooks.playing && hooks.playing()) fail('the scene is playing: {"cmd":"stop"} first', 'scene-playing');
      const cur = store.scene.rules || { vars: {}, hud: [], end: 'stop', list: [] };
      if (c.set != null && (typeof c.set !== 'object' || Array.isArray(c.set))) fail('set: { vars, hud, end, list } or null — no rules', 'bad-type', 'set');
      const next = c.set !== undefined ? c.set : { ...cur, ...Object.fromEntries(keys.map((k) => [k, c[k]])) };
      const r = next == null ? null : normalizeRules(next);
      if (next != null && c.set !== undefined && !r && (next.list || []).length) fail('no valid rule in set.list (see {"cmd":"help"} — rules)', 'invalid', 'set');
      if (r && (c.set !== undefined || c.list !== undefined)) readable(r.list, next.list);
      store.setRules(r); return { rules: clone(r) };
    },
    rule: (c) => {
      const cur = store.scene.rules || { vars: {}, hud: [], end: 'stop', list: [] }, list = clone(cur.list);
      const byName = (n) => { const i = list.findIndex((r) => r.name.toLowerCase() === String(n).toLowerCase()); if (i < 0) fail(`no rule "${n}" (rules: ${list.map((r) => r.name).join(', ') || 'none'})`, 'unknown-choice', 'name'); return i; };
      const ops = ['add', 'remove', 'set'].filter((k) => c[k] != null);
      if (ops.length > 1) fail(`one of: add, remove, set (given: ${ops.join(', ')}) — use a list of commands`, 'conflict', ops[1]);
      if (c.add) {
        if (typeof c.add !== 'object' || Array.isArray(c.add) || !c.add.then) fail('add: { name, when, then: [ … ] }', 'missing', 'add');
        if (list.length >= MAX_RULES) fail(`the scene has ${MAX_RULES} rules — no room for another`, 'out-of-range', 'add');
        list.push(clone(c.add));
      }
      else if (c.remove != null) list.splice(byName(c.remove), 1);
      else if (c.set != null) { const i = byName(c.set); const patch = {}; for (const k of ['when', 'if', 'then', 'once', 'off']) if (c[k] !== undefined) patch[k] = c[k]; const was = (list[i].bad || []).filter((x) => patch[x.split(' ')[0]] === undefined); list[i] = { ...list[i], ...patch, bad: was }; if (!was.length) delete list[i].bad; }
      else fail('one of: add, remove, set', 'missing');
      if (c.set != null && c.newName !== undefined) renameRule(list, list[byName(c.set)], c.newName);   // odwołania (enable, disable) idą za nazwą
      const r = normalizeRules({ ...cur, list }); if (r && c.remove == null) readable(r.list, list);
      store.setRules(r);
      return { rules: r ? r.list.map((x) => x.name) : [], ...(c.add && r ? { rule: clone(r.list[r.list.length - 1]) } : {}) };
    },
    signals: (c) => {
      const o = target(c), names = hooks.signalsOf ? hooks.signalsOf(o) : null;
      if (names == null) fail(`${o.name} has no behaviour (no signals)`, 'not-fitting');
      const now = hooks.playing && hooks.playing() && hooks.signalStates ? hooks.signalStates(o) : null;
      return { object: o.id, signals: names, ...(now ? { now } : {}) };
    },
    vars: () => {
      if (!(hooks.playing && hooks.playing())) fail('not playing: {"cmd":"play"} first', 'not-playing');
      const s = hooks.rulesState ? hooks.rulesState() : null; if (!s) fail('the scene has no game rules ({"cmd":"rules"})', 'not-available');
      return s;
    },
    events: (c) => ({ events: hooks.events ? hooks.events(c.n > 0 ? Math.min(200, +c.n) : 20) : [] }),
    // zapis gry (js/scene/save.js): ustawienia sceny; zapis, wczytanie i lista slotów w grze
    saveSettings: (c) => {
      const keys = ['slots', 'auto', 'every', 'keys'].filter((k) => c[k] !== undefined);
      if (c.set === null) { store.setSave(null); return { save: saveSettingsOf(store.scene), defaults: true }; }
      if (!keys.length) return { save: clone(saveSettingsOf(store.scene)), auto: AUTO_KINDS };
      const v = normalizeSaveSettings({ ...saveSettingsOf(store.scene), ...Object.fromEntries(keys.map((k) => [k, c[k]])) });
      store.setSave(v); return { save: clone(v) };
    },
    save: (c) => {
      if (!hooks.save || !(hooks.playing && hooks.playing())) fail('during play only: {"cmd":"play"} first', 'not-playing');
      return hooks.save(c.slot != null ? String(c.slot) : 'quick', c.label != null ? String(c.label) : '', !!c.data);
    },
    restore: (c) => {
      if (!hooks.restore || !(hooks.playing && hooks.playing())) fail('during play only: {"cmd":"play"} first', 'not-playing');
      if (c.slot == null && !c.data) fail('slot or data (a save)', 'missing', 'slot');
      return hooks.restore(c.data || String(c.slot));
    },
    saves: () => { if (!hooks.saves) fail('saves are not available here', 'not-available'); return { saves: hooks.saves() }; },
  };

  function exec(c) {
    try {
      if (!c || typeof c !== 'object' || Array.isArray(c)) fail('a command is an object: {"cmd": "…"}', 'bad-command', 'cmd');
      const f = typeof c.cmd === 'string' && Object.hasOwn(run1, c.cmd) ? run1[c.cmd] : null; if (!f) fail(`unknown command "${c.cmd}" (see {"cmd":"help"})`, 'unknown-command', 'cmd');
      if (MUTATING.has(c.cmd) && hooks.playing && hooks.playing()) fail('the scene is playing: {"cmd":"stop"} first', 'scene-playing');
      if (dry && LIVE.has(c.cmd)) fail(`"${c.cmd}" changes the game or the view — not in a dry run`, 'not-in-dry-run', 'cmd');
      return { ok: true, cmd: c.cmd, ...f(c) };
    } catch (e) { return { ok: false, cmd: c && c.cmd, code: e.code || 'invalid', ...(e.field != null ? { field: e.field } : {}), error: e.message }; }
  }
  // różnica dwóch stanów sceny (próba na sucho): co doszło, co zniknęło, co się zmieniło
  function changes(a, b) {
    const was = new Map(a.objects.map((o) => [o.id, o])), now = new Map(b.objects.map((o) => [o.id, o]));
    const changed = [];
    for (const [id, o] of now) {
      const p = was.get(id); if (!p) continue;
      const fields = [...new Set([...Object.keys(p), ...Object.keys(o)])].filter((k) => JSON.stringify(p[k]) !== JSON.stringify(o[k]));
      if (fields.length) changed.push({ id, name: o.name, fields, ...Object.fromEntries(fields.map((k) => [k, { from: p[k], to: o[k] }])) });
    }
    const env = Object.fromEntries([...new Set([...Object.keys(a.env), ...Object.keys(b.env)])].filter((k) => JSON.stringify(a.env[k]) !== JSON.stringify(b.env[k])).map((k) => [k, { from: a.env[k], to: b.env[k] }]));
    return {
      added: b.objects.filter((o) => !was.has(o.id)).map(summary), removed: a.objects.filter((o) => !now.has(o.id)).map((o) => ({ id: o.id, name: o.name })),
      changed, env, rules: JSON.stringify(a.rules) !== JSON.stringify(b.rules), save: JSON.stringify(a.save) !== JSON.stringify(b.save),
      ...(a.name !== b.name ? { name: { from: a.name, to: b.name } } : {}),
    };
  }
  // paczka: po kolei; atomic — stop na pierwszym błędzie (reszta „skipped”)
  function seq(list, atomic) {
    const out = [];
    for (const c of list) {
      if (atomic && out.some((r) => !r.ok)) { out.push({ ok: false, cmd: c && c.cmd, code: 'skipped', error: 'not run: an earlier command failed' }); continue; }
      out.push(exec(c));
    }
    return out;
  }
  function batch(list, { dry: isDry = false, atomic = false } = {}) {
    if (!Array.isArray(list)) return { ok: false, code: 'bad-batch', field: 'commands', error: 'commands: a list of commands' };
    if (isDry) {
      if (!store.trial) return { ok: false, code: 'not-available', field: 'dry', error: 'a dry run is not available here' };
      return store.trial(() => {
        const before = clone(store.scene); dry = { env: JSON.stringify(before.env) };
        try {
          const results = seq(list, atomic), ok = results.every((r) => r.ok);
          // atomowa paczka z błędem nie zmieniłaby niczego: zmiany i lekarz — względem sceny sprzed próby, rolledBack
          const rolled = atomic && !ok, after = rolled ? before : clone(store.scene), envSame = JSON.stringify(after.env) === dry.env;
          let check;
          if (hooks.check && !rolled) {
            if (!envSame) check = { skipped: 'the environment changes — run check after applying' };
            else { try { check = hooks.check({}); } catch (e) { check = { error: e.message }; } }
          }
          return { ok, dry: true, results, changes: changes(before, after), ...(rolled ? { rolledBack: true } : {}), ...(check ? { check } : {}) };
        } finally { dry = null; }
      });
    }
    if (atomic) {
      if (!store.atomic) return { ok: false, code: 'not-available', field: 'atomic', error: 'an atomic batch is not available here' };
      // „wszystko albo nic” cofa tylko dane sceny: polecenia gry i widoku (dźwięk, efekt, kamera, gra) cofnąć się nie dają
      const live = list.map((c) => c && c.cmd).filter((n) => LIVE.has(n));
      if (live.length) return { ok: false, code: 'not-atomic', field: 'commands', error: `an atomic batch takes scene changes only — not ${[...new Set(live)].join(', ')} (they cannot be undone; send them separately)` };
      let results = [];
      let kept = false; const go = () => { whole = true; try { kept = store.atomic(() => { results = seq(list, true); return results.every((r) => r.ok); }); } finally { whole = false; } };
      if (hooks.build) hooks.build(go); else go();
      return { ok: kept, results, ...(kept ? {} : { rolledBack: true }) };
    }
    const results = hooks.group ? hooks.group(() => seq(list, false)) : seq(list, false);
    return { ok: results.every((r) => r.ok), results };
  }
  // run(polecenie | lista | paczka | tekst JSON) → wynik | lista wyników | wynik paczki
  function dispatch(input) {
    if (Array.isArray(input)) return hooks.group ? hooks.group(() => input.map(exec)) : input.map(exec);
    if (input && typeof input === 'object' && input.cmd == null && 'commands' in input) return batch(input.commands, { dry: input.dry === true, atomic: input.atomic === true });
    if (input && typeof input === 'object' && input.dry === true) { const { dry: _d, ...c } = input; return batch([c], { dry: true }); }
    return exec(input);
  }
  function run(input) {
    if (typeof input === 'string') { try { input = JSON.parse(input); } catch (e) { return { ok: false, code: 'bad-command', error: 'not JSON: ' + e.message }; } }
    if (input && typeof input === 'object' && !Array.isArray(input) && (input.cmd === 'journal' || input.cmd === 'replay')) {
      try { return input.cmd === 'journal' ? { ok: true, cmd: 'journal', ...journalCmd(input) } : replayCmd(input); }
      catch (e) { return { ok: false, cmd: input.cmd, code: e.code || 'invalid', ...(e.field != null ? { field: e.field } : {}), error: e.message }; }
    }
    if (replaying) return dispatch(input);
    const before = sceneHash(store.scene), entry = { n: ++J.seq, at: new Date().toISOString(), before };
    if (before !== J.last || J.entries.length % CHECKPOINT === CHECKPOINT - 1) entry.sync = clone(store.scene);   // zmiana poza API albo punkt kontrolny
    loaded = [];
    const result = dispatch(input);
    entry.input = recorded(input, result); entry.result = brief(result); entry.after = J.last = sceneHash(store.scene);
    if (liveIn(input)) entry.live = true;
    J.entries.push(entry); trim();
    return result;
  }

  // ---------------- dziennik ----------------
  const CHECKPOINT = 100, MAX = 600;
  const J = { start: clone(store.scene), entries: [], seq: 0, last: sceneHash(store.scene) };
  let replaying = false;
  const cmdsOf = (input) => (Array.isArray(input) ? input : input && typeof input === 'object' && input.cmd == null && Array.isArray(input.commands) ? input.commands : [input]);
  const liveIn = (input) => cmdsOf(input).some((c) => c && LIVE.has(c.cmd));
  // polecenie do zapisu: kopia z tym, co nadał silnik (id dodanego obiektu, uid nowej sceny, scena po wczytaniu)
  function recorded(input, result) {
    let copy; try { copy = JSON.parse(JSON.stringify(input ?? null)); } catch { return { cmd: '(not JSON)' }; }
    const list = cmdsOf(copy), res = Array.isArray(result) ? result : result && Array.isArray(result.results) ? result.results : [result];
    const isDry = copy && typeof copy === 'object' && !Array.isArray(copy) && copy.dry === true;
    if (!isDry) list.forEach((c, i) => {
      const r = res[i]; if (!c || !r || !r.ok) return;
      if (c.cmd === 'add' && r.id && c.id == null) c.id = r.id;
      if (c.cmd === 'new' && r.uid && c.uid == null) c.uid = r.uid;
      if (c.cmd === 'load' && loaded.length) c.scene = loaded.shift();   // ids nadane przy wczytaniu — scena z tej chwili, przed dalszymi poleceniami paczki
    });
    return copy;
  }
  // wynik w skrócie: ok i błędy (kod, pole, tekst) — bez danych, które polecenie zwróciło
  function brief(r) {
    const one = (x, i) => (x && x.ok === false ? { i, cmd: x.cmd, code: x.code, ...(x.field != null ? { field: x.field } : {}), error: String(x.error || '').slice(0, 200) } : null);
    const list = Array.isArray(r) ? r : r && Array.isArray(r.results) ? r.results : [r];
    const failed = list.map(one).filter(Boolean);
    return { ok: Array.isArray(r) ? r.every((x) => x && x.ok) : !!(r && r.ok), ...(failed.length ? { failed } : {}) };
  }
  // za długi: początek przesuwa się do pierwszego punktu kontrolnego, od którego zostaje najwyżej MAX wpisów
  function trim() {
    if (J.entries.length <= MAX) return;
    const k = J.entries.findIndex((e, i) => i >= J.entries.length - MAX && e.sync);
    const cut = k > 0 ? k : J.entries.length - MAX;
    const first = J.entries[cut];
    J.start = first.sync ? first.sync : null; J.entries = J.entries.slice(cut); J.truncated = true;
  }
  function journalCmd(c) {
    if (c.clear === true) { J.start = clone(store.scene); J.entries = []; J.last = sceneHash(store.scene); delete J.truncated; return { cleared: true }; }
    const last = c.last != null ? Math.max(0, Math.floor(num(c.last, 'last'))) : null;
    const entries = last != null ? J.entries.slice(Math.max(0, J.entries.length - last)) : J.entries;   // last: 0 — zero wpisów (slice(-0) dałby wszystkie)
    return { format: 'gamelab-journal', version: 1, start: last != null ? null : J.start, entries: clone(entries), count: J.entries.length, ...(J.truncated ? { truncated: true } : {}) };
  }
  // odtworzenie: wpisy po kolei; porównanie wyniku (ok, kody) i skrótu sceny po każdym kroku z zapisem
  function replayCmd(c) {
    if (c.dry !== true && hooks.playing && hooks.playing()) fail('the scene is playing: {"cmd":"stop"} first', 'scene-playing');   // odtworzenie wczytuje sceny — jak load
    const d = c.data;
    const entries = Array.isArray(d) ? d : d && typeof d === 'object' && Array.isArray(d.entries) ? d.entries : fail('data: a journal { start?, entries }, a list of entries or a list of commands', 'bad-journal', 'data');
    const steps = entries.map((e) => (e && typeof e === 'object' && 'input' in e ? e : { input: e }));
    const fromStart = c.from !== 'current' && d && !Array.isArray(d) && d.start;
    const go = () => {
      const out = { steps: steps.length, ran: 0, skipped: 0, matched: 0, divergence: null };
      replaying = true;
      try {
        if (fromStart) build(() => store.load(normalize(d.start)));
        steps.forEach((e, i) => {
          if (e.opaque) { if (e.sync) build(() => store.load(normalize(e.sync))); out.skipped++; out.matched++; return; }   // odtworzenie w dzienniku: jego wynik (stan sceny po)
          if (e.sync) build(() => store.load(normalize(e.sync)));   // stan sceny przed wpisem: zmiana poza API albo punkt kontrolny
          if (e.live && cmdsOf(e.input).every((x) => x && LIVE.has(x.cmd))) { out.skipped++; return; }
          // paczka atomowa z poleceniem gry lub widoku, cofnięta w zapisie: scena się nie zmieniła — bez odfiltrowania
          // tego polecenia (to ono mogło ją cofnąć), reszta wykonałaby się mimo zapisanego „skipped”
          if (e.live && e.input && e.input.cmd == null && e.input.atomic === true && e.result && e.result.ok === false) { out.skipped++; return; }
          const list = cmdsOf(e.input).filter((x) => !(x && LIVE.has(x.cmd)));
          const input = Array.isArray(e.input) ? list : e.input && e.input.cmd == null && Array.isArray(e.input.commands) ? { ...e.input, commands: list } : e.input;
          const got = { ...brief(dispatch(input)), after: sceneHash(store.scene) };
          out.ran++;
          const want = e.result ? { ok: e.result.ok, codes: (e.result.failed || []).map((f) => f.code).join(',') } : null;
          const same = (!want || (want.ok === got.ok && want.codes === (got.failed || []).map((f) => f.code).join(','))) && (!e.after || e.after === got.after);
          if (same) out.matched++;
          else if (!out.divergence) out.divergence = { step: i, n: e.n, cmd: cmdsOf(e.input).map((x) => x && x.cmd).join(','), expected: { ...(e.result || {}), after: e.after }, got };
        });
      } finally { replaying = false; }
      out.after = sceneHash(store.scene);
      return out;
    };
    let r;
    if (c.dry === true) { if (!store.trial) fail('a dry run is not available here', 'not-available', 'dry'); r = store.trial(() => { dry = { env: JSON.stringify(store.scene.env) }; try { return go(); } finally { dry = null; } }); }
    else r = hooks.group ? hooks.group(go) : go();
    if (c.dry !== true) {   // odtworzenie zmieniło scenę: wpis z jej stanem (dziennik zostaje odtwarzalny bez danych odtworzenia)
      const scene = clone(store.scene);
      J.entries.push({ n: ++J.seq, at: new Date().toISOString(), before: J.last, input: { cmd: 'replay', steps: r.steps, from: fromStart ? 'start' : 'current' }, result: { ok: !r.divergence }, opaque: true, sync: scene, after: J.last = sceneHash(scene) });
      trim();
    }
    return { ok: !r.divergence, cmd: 'replay', dry: c.dry === true, ...r };
  }
  const journal = (opts = {}) => run({ cmd: 'journal', ...opts });
  const replay = (data, opts = {}) => run({ cmd: 'replay', data, ...opts });
  return { run, journal, replay, commands: COMMANDS, codes: CODES };
}
