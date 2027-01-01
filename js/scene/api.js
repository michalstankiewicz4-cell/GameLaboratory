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
// Części w api/: codes.js — lista poleceń i kody błędów, args.js — sprawdzanie argumentów, patch.js — zmiana obiektu,
// commands.js — polecenia, journal.js — dziennik i odtwarzanie.
import { clone } from './scene-data.js';
import { sceneHash } from './save.js';
import { apiArgs } from './api/args.js';
import { apiPatch } from './api/patch.js';
import { apiCommands } from './api/commands.js';
import { apiJournal } from './api/journal.js';
import { CODES, COMMANDS, LIVE } from './api/codes.js';
export { CODES } from './api/codes.js';
const MUTATING = new Set(['add', 'set', 'move', 'remove', 'env', 'new', 'load', 'rule', 'saveSettings']);

export function createSceneApi({ store, prefabs, behaviorsFor = () => [], lights = [], assets = { kinds: [], list: () => [] }, hooks = {} }) {
  // stan wspólny z częściami (api/)
  const st = { dry: undefined, loaded: undefined, replaying: undefined };
  st.dry = null;   // próba na sucho: { env } — środowisko sceny na początku próby
  let whole = false;   // trwa paczka atomowa: modele budują się raz, po niej (cofnięta nie zostawia budowy)
  st.loaded = [];   // sceny po wczytaniu (polecenie load) z obecnego wywołania — do dziennika
  const build = (fn) => (st.dry || whole || !hooks.build ? fn() : hooks.build(fn));   // na sucho nic się nie buduje
  const fail = (error, code = 'invalid', field) => { const e = new Error(error); e.code = code; if (field != null) e.field = String(field); throw e; };
  const { vec3, num, target, behavior, prefabOf, readable } = apiArgs({ prefabs, fail, store, behaviorsFor });
  const { patch, slotsFor } = apiPatch({ store, prefabs, assets, hooks, fail, vec3, num, target, behavior });
  const { run1, summary } = apiCommands({ store, hooks, vec3, target, prefabs, behaviorsFor, lights, assets, st, build, fail, prefabOf, readable, num, patch, slotsFor });

  function exec(c) {
    try {
      if (!c || typeof c !== 'object' || Array.isArray(c)) fail('a command is an object: {"cmd": "…"}', 'bad-command', 'cmd');
      const f = typeof c.cmd === 'string' && Object.hasOwn(run1, c.cmd) ? run1[c.cmd] : null; if (!f) fail(`unknown command "${c.cmd}" (see {"cmd":"help"})`, 'unknown-command', 'cmd');
      if (MUTATING.has(c.cmd) && hooks.playing && hooks.playing()) fail('the scene is playing: {"cmd":"stop"} first', 'scene-playing');
      if (st.dry && LIVE.has(c.cmd)) fail(`"${c.cmd}" changes the game or the view — not in a dry run`, 'not-in-dry-run', 'cmd');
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
        const before = clone(store.scene); st.dry = { env: JSON.stringify(before.env) };
        try {
          const results = seq(list, atomic), ok = results.every((r) => r.ok);
          // atomowa paczka z błędem nie zmieniłaby niczego: zmiany i lekarz — względem sceny sprzed próby, rolledBack
          const rolled = atomic && !ok, after = rolled ? before : clone(store.scene), envSame = JSON.stringify(after.env) === st.dry.env;
          let check;
          if (hooks.check && !rolled) {
            if (!envSame) check = { skipped: 'the environment changes — run check after applying' };
            else { try { check = hooks.check({}); } catch (e) { check = { error: e.message }; } }
          }
          return { ok, dry: true, results, changes: changes(before, after), ...(rolled ? { rolledBack: true } : {}), ...(check ? { check } : {}) };
        } finally { st.dry = null; }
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
    if (st.replaying) return dispatch(input);
    const before = sceneHash(store.scene), entry = { n: ++J.seq, at: new Date().toISOString(), before };
    if (before !== J.last || J.entries.length % CHECKPOINT === CHECKPOINT - 1) entry.sync = clone(store.scene);   // zmiana poza API albo punkt kontrolny
    st.loaded = [];
    const result = dispatch(input);
    entry.input = recorded(input, result); entry.result = brief(result); entry.after = J.last = sceneHash(store.scene);
    if (liveIn(input)) entry.live = true;
    J.entries.push(entry); trim();
    return result;
  }
  const { CHECKPOINT, J, liveIn, recorded, brief, trim, journalCmd, replayCmd } = apiJournal({ store, st, num, hooks, build, fail, dispatch });
  const journal = (opts = {}) => run({ cmd: 'journal', ...opts });
  const replay = (data, opts = {}) => run({ cmd: 'replay', data, ...opts });
  return { run, journal, replay, commands: COMMANDS, codes: CODES };
}
