// Szyna zdarzeń silnika (Events na schemacie silnika, docs/guides/engine-architecture.md): moduły nie wołają się
// nawzajem — jeden wysyła zdarzenie, inne go słuchają (np. „akcja statku” → model strzela, dziennik zapisuje, później
// dźwięk, interfejs, sieć). Bez Three.js i bez DOM.
//
// createEvents({ log }) → { on(name, fn) → off, once(name, fn) → off, emit(name, data), history(n), clear() }
//   name — nazwa zdarzenia ('action', …) albo '*' (każde zdarzenie: fn(data, name))
//   log(name, data) — nieobowiązkowe: każde zdarzenie także do dziennika (edytor: LabLog)
//   history(n) — ostatnie n zdarzeń { name, data, t } (do API i testów): kopie danych z chwili zdarzenia
//   wyjątek słuchacza: zapis w konsoli, reszta słuchaczy dostaje zdarzenie
// niezależna kopia danych zdarzenia (dane to zwykłe wartości; czego skopiować się nie da — kopia płytka)
const copy = (d) => { try { return structuredClone(d); } catch { return d && typeof d === 'object' ? { ...d } : d; } };
export function createEvents({ log } = {}) {
  const subs = new Map(), past = [];
  const list = (name) => { if (!subs.has(name)) subs.set(name, new Set()); return subs.get(name); };
  const bus = {
    on(name, fn) { list(name).add(fn); return () => { const s = subs.get(name); if (s) { s.delete(fn); if (!s.size) subs.delete(name); } }; },
    once(name, fn) { const off = bus.on(name, (d, n) => { off(); fn(d, n); }); return off; },
    emit(name, data = {}) {
      past.push({ name, data: copy(data), t: Date.now() }); if (past.length > 200) past.shift();
      if (log) { try { log(name, data); } catch (e) { console.error(`event "${name}": the log failed`, e); } }   // dziennik jest dodatkiem: zdarzenie idzie dalej
      // błąd jednego słuchacza nie zatrzymuje pozostałych ani klatki, która wysłała zdarzenie (trafia do konsoli)
      for (const fn of new Set([...(subs.get(name) || []), ...(subs.get('*') || [])])) {   // każdy słuchacz raz, też przy zdarzeniu o nazwie '*'
        try { fn(data, name); } catch (e) { console.error(`event "${name}": a listener failed`, e); }
      }
    },
    history: (n = 20) => past.slice(Math.max(0, past.length - (Number.isFinite(+n) ? Math.max(0, Math.floor(+n)) : 20))).map((e) => ({ ...e, data: copy(e.data) })),
    // wszystkie subskrypcje zdjęte (koniec gry: zdarzenie wysłane później nie trafia do zwolnionego świata)
    clear() { subs.clear(); },
  };
  return bus;
}
