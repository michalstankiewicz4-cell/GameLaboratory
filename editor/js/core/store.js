// Stan edytora: scena jako dane (js/scene/scene-data.js) i wybrany obiekt. Jedyne źródło prawdy: okna, świat 3D
// i uchwyt tylko czytają stąd i zmieniają przez te funkcje. Każda zmiana woła słuchaczy z rodzajem zmiany:
//   'scene'  — cała scena nowa (nowa, z pliku)     'objects' — dodano / usunięto / zmieniono model
//   'place'  — położenie, obrót, skala, nazwa      'env'     — środowisko      'select' — wybór
//   'rules'  — reguły gry
// Scena zapisuje się sama w tej przeglądarce (gameLab.scene.v1) chwilę po każdej zmianie.
// Cofnij / ponów: przed każdą zmianą danych zapamiętany stan sceny (do 100 kroków, tylko w pamięci karty). Kolejne
// zmiany tego samego pola tego samego obiektu w krótkim czasie (pisanie w polu, ciągnięcie uchwytu) to jeden krok;
// seal() zamyka krok (początek przeciągania uchwytu), group(fn) — kilka zmian jako jeden krok (lista poleceń API).
// trial(fn) — próba na sucho (API: paczka z "dry"): zmiany w fn nikogo nie powiadamiają, nie zapisują się i nie trafiają
// do historii, a po fn scena i wybór wracają do stanu sprzed próby. atomic(fn) — wszystko albo nic: fn() → false
// przywraca scenę, wybór i historię sprzed fn. Słuchacze dostają zmiany dopiero po fn: po udanym — każdy rodzaj raz,
// po cofniętym — tylko 'scene' z przywróconą sceną (stanu pośredniego nie widzą).
import { emptyScene, makeObject, normalize, clone, newId, newSceneUid } from '../../../js/scene/scene-data.js';

const KEY = 'gameLab.scene.v1';

export function createStore(firstScene) {
  let S = null, sel = null, saveT = 0;
  try { S = normalize(JSON.parse(localStorage.getItem(KEY))); } catch { S = null; }
  if (!S) S = firstScene();
  const subs = new Set();
  let muted = 0;   // próba na sucho trwa: bez słuchaczy i zapisu
  let held = null;   // atomic trwa: rodzaje zmian czekające na wynik (Set)
  const emit = (what) => { if (muted) return; if (held) { held.add(what); return; } if (what !== 'select') persist();
    // zapis zaplanowany przed słuchaczami, a błąd jednego okna nie zatrzymuje pozostałych
    subs.forEach((f) => { try { f(what); } catch (e) { if (typeof window !== 'undefined' && window.LabLog) window.LabLog.add('error', `Editor (${what}): ${(e && e.message) || e}`); console.error(e); } });
  };
  const write = () => { clearTimeout(saveT); saveT = 0; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* pełne albo zablokowane */ } };
  const persist = () => { clearTimeout(saveT); saveT = setTimeout(write, 300); };
  if (typeof addEventListener === 'function') addEventListener('pagehide', () => { if (saveT) write(); });   // zmiana tuż przed zamknięciem albo odświeżeniem strony
  const find = (id) => S.objects.find((o) => o.id === id) || null;
  // historia: stany sceny (JSON) przed zmianą
  const past = [], future = [], MAX = 100, MERGE_MS = 800;
  let lastKey = null, lastT = 0, inGroup = 0;
  function record(key) {
    if (inGroup || muted) return;
    const now = performance.now();
    if (key && key === lastKey && now - lastT < MERGE_MS) { lastT = now; return; }
    past.push(JSON.stringify(S)); if (past.length > MAX) past.shift();
    future.length = 0; lastKey = key; lastT = now;
  }
  function travel(from, to) {
    if (!from.length) return false;
    to.push(JSON.stringify(S)); S = JSON.parse(from.pop());
    if (sel && !find(sel)) sel = null;
    lastKey = null; emit('scene'); return true;
  }

  return {
    get scene() { return S; },
    get selected() { return sel ? find(sel) : null; },
    get selectedId() { return sel; },
    find,
    undo: () => travel(past, future),
    redo: () => travel(future, past),
    get canUndo() { return past.length > 0; },
    get canRedo() { return future.length > 0; },
    seal() { lastKey = null; },
    // grupa bez zmiany sceny (same odczyty) nie zostawia kroku Cofnij i nie kasuje Ponów
    group(fn) {
      if (inGroup || muted) return fn();
      const before = JSON.stringify(S), pastWas = past.slice(), futureWas = future.slice();
      record(null); inGroup++;
      try { return fn(); } finally {
        inGroup--; lastKey = null;
        if (JSON.stringify(S) === before) { past.splice(0, past.length, ...pastWas); future.splice(0, future.length, ...futureWas); }
      }
    },
    trial(fn) {
      const snap = JSON.stringify(S), selWas = sel, pastWas = past.slice(), futureWas = future.slice(), keyWas = lastKey, tWas = lastT; muted++;
      try { return fn(); } finally { muted--; S = JSON.parse(snap); sel = selWas; past.splice(0, past.length, ...pastWas); future.splice(0, future.length, ...futureWas); lastKey = keyWas; lastT = tWas; }
    },
    atomic(fn) {
      const snap = JSON.stringify(S), selWas = sel, pastWas = past.slice(), futureWas = future.slice();
      let ok = false; const outer = held; held = new Set();
      try { ok = this.group(fn) !== false; } catch (e) { ok = false; throw e; } finally {
        const kinds = ok ? (held.has('scene') ? ['scene'] : [...held]) : ['scene']; held = outer;
        if (!ok) { S = JSON.parse(snap); sel = selWas; past.length = 0; past.push(...pastWas); future.length = 0; future.push(...futureWas); lastKey = null; }
        kinds.forEach(emit);
      }
      return ok;
    },
    on(f) { subs.add(f); return () => subs.delete(f); },
    // cała scena (nowa albo z pliku): sprawdzona przez normalize
    load(data) { const n = normalize(data); record(null); S = n; sel = null; emit('scene'); },
    reset(name, uid) { record(null); S = { ...emptyScene(name), uid: uid || newSceneUid() }; sel = null; emit('scene'); },   // nowa scena: własne zapisy gry (uid; podany — odtwarzanie dziennika API)
    select(id) { sel = id && find(id) ? id : null; emit('select'); },
    add(prefabId, name, pos, id) { record(null); const o = makeObject(prefabId, name, pos); if (id) o.id = id; S.objects.push(o); sel = o.id; emit('objects'); return o; },   // id — podany (API, odtwarzanie dziennika)
    duplicate(id, name, offset) {
      const o = find(id); if (!o) return null;
      record(null); const c = clone(o); c.id = newId(); c.name = name; c.pos = [o.pos[0] + offset, o.pos[1], o.pos[2] + offset];
      S.objects.push(c); sel = c.id; emit('objects'); return c;
    },
    remove(id) { if (!find(id)) return; record(null); S.objects = S.objects.filter((o) => o.id !== id); if (sel === id) sel = null; emit('objects'); },
    // patch: { name, prefab, pos, rot, scale, behavior, asset, materials, shot, sound, dna }; zmiana modelu, zasobu, materiałów albo DNA to 'objects' (trzeba go
    // zbudować), reszta 'place'; asset '' — bez zasobu (model domyślny prefabrykatu)
    update(id, patch) {
      const o = find(id); if (!o) return;
      record('u:' + id + ':' + Object.keys(patch).sort().join());
      const rebuild = (patch.prefab && patch.prefab !== o.prefab) || (patch.asset !== undefined && (patch.asset || '') !== (o.asset || ''))
        || (patch.materials !== undefined && JSON.stringify(patch.materials || {}) !== JSON.stringify(o.materials || {}))
        || (patch.dna !== undefined && (patch.dna || '') !== (o.dna || ''));
      Object.assign(o, patch); if (!(o.scale > 0)) o.scale = 1;
      if (!o.asset) delete o.asset;
      if (!o.materials || !Object.keys(o.materials).length) delete o.materials;
      if (!o.shot) delete o.shot;
      if (!o.sound) delete o.sound;
      if (!(o.soundRange > 0)) delete o.soundRange;
      if (!o.dna) delete o.dna;
      if (o.behavior === undefined) delete o.behavior;
      if (!o.orbit) delete o.orbit;
      emit(rebuild ? 'objects' : 'place');
    },
    setEnv(patch) { record('env:' + Object.keys(patch).sort().join()); Object.assign(S.env, patch); emit('env'); },
    // reguły gry (js/scene/rules.js; już sprawdzone przez normalizeRules) — null: bez reguł
    setRules(r) { record('rules'); if (r) S.rules = r; else delete S.rules; emit('rules'); },
    // zapis gry w scenie (js/scene/save.js; już sprawdzony przez normalizeSaveSettings) — null: domyślne
    setSave(v) { record('save'); if (v) S.save = v; else delete S.save; emit('rules'); },
  };
}
