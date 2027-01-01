// API sceny — dziennik poleceń i odtwarzanie od punktu kontrolnego

import { normalize, clone } from '../scene-data.js';
import { sceneHash } from '../save.js';
import { LIVE } from './codes.js';

export function apiJournal({ store, st, num, hooks, build, fail, dispatch }) {
  // ---------------- dziennik ----------------
  const CHECKPOINT = 100, MAX = 600;
  const J = { start: clone(store.scene), entries: [], seq: 0, last: sceneHash(store.scene) };
  st.replaying = false;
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
      if (c.cmd === 'load' && st.loaded.length) c.scene = st.loaded.shift();   // ids nadane przy wczytaniu — scena z tej chwili, przed dalszymi poleceniami paczki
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
      st.replaying = true;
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
      } finally { st.replaying = false; }
      out.after = sceneHash(store.scene);
      return out;
    };
    let r;
    if (c.dry === true) { if (!store.trial) fail('a dry run is not available here', 'not-available', 'dry'); r = store.trial(() => { st.dry = { env: JSON.stringify(store.scene.env) }; try { return go(); } finally { st.dry = null; } }); }
    else r = hooks.group ? hooks.group(go) : go();
    if (c.dry !== true) {   // odtworzenie zmieniło scenę: wpis z jej stanem (dziennik zostaje odtwarzalny bez danych odtworzenia)
      const scene = clone(store.scene);
      J.entries.push({ n: ++J.seq, at: new Date().toISOString(), before: J.last, input: { cmd: 'replay', steps: r.steps, from: fromStart ? 'start' : 'current' }, result: { ok: !r.divergence }, opaque: true, sync: scene, after: J.last = sceneHash(scene) });
      trim();
    }
    return { ok: !r.divergence, cmd: 'replay', dry: c.dry === true, ...r };
  }

  return { CHECKPOINT, J, liveIn, recorded, brief, trim, journalCmd, replayCmd };
}
