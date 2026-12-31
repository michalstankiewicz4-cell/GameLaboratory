// Historia kontroli jakości (tools/quality.mjs): każdy błąd i ostrzeżenie dostaje klucz (reguła + miejsce + komunikat
// bez liczb), a plik historii pamięta przy nim pierwsze i ostatnie wykrycie, w ilu przebiegach się pojawił i czy jest
// teraz. Przebieg dzieli wyniki na:
//   nowe — klucza nie było nigdy; powracające — był, zniknął i wrócił; trwałe — był też w poprzednim sprawdzeniu;
//   zniknięte — był, a teraz jego miejsce zostało sprawdzone i go nie ma; niesprawdzone — był, ale tego miejsca tym razem
//   nie sprawdzano (filtr --pages, --static, inny shard, strona się nie otworzyła) — „nieobecny” to nie „naprawiony”.
// Do tego statystyka każdej reguły: pierwsze i ostatnie wykrycie, w ilu przebiegach coś znalazła, ile razy razem, w ilu
// miejscach. Plik: tools/out/quality/history.json (lokalnie; w CI — pamięć podręczna GitHub Actions, osobno dla shardu).
//   loadHistory(path) → historia (pusta, gdy pliku nie ma albo jest uszkodzony; wpisy złego kształtu pominięte — dropped)
//   updateHistory(h, { findings, scope, at, code }) → { history, classes: { new, returning, persisting, gone, unchecked } }
//     findings — błędy i ostrzeżenia przebiegu; scope — { static: bool, pages: Set('strona [tryb]') } — co sprawdzono (notRun — reguły statyczne, które się nie wykonały)
import { readFileSync, existsSync } from 'node:fs';

export const HISTORY_FORMAT = 'gamelab-quality-history';
const RUNS_KEPT = 100;

// miejsce bez numeru wiersza (wiersze się przesuwają), komunikat bez liczb i adresów serwera; nieudane żądania (browser/http)
// zostają z kodem i ścieżką — 404 scene1.json i 500 scene2.json to dwa błędy. Dwa takie same miejsca w jednym pliku mają
// jeden klucz: historia pamięta ich liczbę (count) i pokazuje, gdy się zmieni (was)
export const placeOf = (f) => (f.page ? `${f.page} [${f.mode}]` : f.file || '');
const norm = (msg, exact) => String(msg || '').replace(/https?:\/\/127\.0\.0\.1:\d+\//g, '').replace(...(exact ? [/[?][^\s:]*/g, ''] : [/\d+(\.\d+)?/g, '#'])).replace(/\s+/g, ' ').trim().slice(0, 200);
export const keyOf = (f) => `${f.rule}|${placeOf(f)}|${norm(f.msg, f.rule === 'browser/http')}`;

export function loadHistory(path) {
  const empty = { format: HISTORY_FORMAT, version: 1, runs: [], items: {}, rules: {} };
  if (!path || !existsSync(path)) return empty;
  try {
    const h = JSON.parse(readFileSync(path, 'utf8'));
    const map = (x) => !!x && typeof x === 'object' && !Array.isArray(x);   // null i tablica to nie mapa wpisów
    if (!h || h.format !== HISTORY_FORMAT || !map(h.items) || !Array.isArray(h.runs)) return empty;
    // każdy wpis z polami, na których liczy updateHistory; inne pominięte (ile — dropped, do raportu)
    let dropped = 0; const str = (...a) => a.every((x) => typeof x === 'string');
    const keep = (o, ok) => Object.fromEntries(Object.entries(map(o) ? o : {}).filter(([, x]) => (map(x) && ok(x)) || (dropped++, false)));
    const items = keep(h.items, (x) => str(x.rule, x.where, x.msg, x.first, x.last) && (x.status === 'present' || x.status === 'gone')), rules = keep(h.rules, (x) => str(x.first) && Number.isFinite(x.runs) && Number.isFinite(x.total));
    return { ...empty, runs: h.runs.filter(map), items, rules, ...(dropped ? { dropped } : {}) };
  } catch { return empty; }
}

// czy miejsce wpisu było sprawdzone w tym przebiegu
const checked = (it, scope) => (it.page ? scope.pages.has(it.where) : scope.static && !(scope.notRun || []).includes(it.rule));

export function updateHistory(h, { findings, scope, at = new Date().toISOString(), code = 0 }) {
  delete h.dropped;   // to o odczycie, nie o zapisie
  const classes = { new: [], returning: [], persisting: [], gone: [], unchecked: [] };
  const now = new Map();
  for (const f of findings) { const k = keyOf(f); const x = now.get(k); if (x) x.count++; else now.set(k, { f, count: 1 }); }
  // obecne
  for (const [k, { f, count }] of now) {
    const it = h.items[k];
    const rec = { key: k, rule: f.rule, level: f.level, where: placeOf(f), msg: f.msg, ...(f.page ? { page: true } : {}), ...(f.line ? { line: f.line } : {}) };
    if (!it) { h.items[k] = { ...rec, first: at, last: at, runs: 1, count, status: 'present' }; classes.new.push({ ...h.items[k] }); continue; }
    const back = it.status === 'gone', was = back ? 0 : it.count || count;
    Object.assign(it, rec, { count, last: at, runs: (it.runs || 0) + 1, status: 'present' });
    if (back) { it.returns = (it.returns || 0) + 1; delete it.goneAt; }
    (back ? classes.returning : classes.persisting).push({ ...it, was });
  }
  // nieobecne: zniknęły tylko tam, gdzie sprawdzono
  for (const [k, it] of Object.entries(h.items)) {
    if (now.has(k) || it.status !== 'present') continue;
    if (checked(it, scope)) { it.status = 'gone'; it.goneAt = at; classes.gone.push(it); } else classes.unchecked.push(it);
  }
  // reguły: w ilu przebiegach coś znalazły, ile razem, w ilu miejscach (od początku historii)
  const byRule = new Map();
  for (const { f, count } of now.values()) { const r = byRule.get(f.rule) || { n: 0, places: new Set() }; r.n += count; r.places.add(placeOf(f)); byRule.set(f.rule, r); }
  for (const [rule, r] of byRule) {
    const s = h.rules[rule] || (h.rules[rule] = { first: at, runs: 0, total: 0 });
    s.last = at; s.runs++; s.total += r.n;
  }
  for (const [rule, s] of Object.entries(h.rules)) s.places = new Set(Object.values(h.items).filter((it) => it.rule === rule).map((it) => it.where)).size;
  h.runs.push({ at, code, static: !!scope.static, pages: scope.pages.size, findings: findings.length, new: classes.new.length, returning: classes.returning.length, gone: classes.gone.length });
  if (h.runs.length > RUNS_KEPT) h.runs = h.runs.slice(-RUNS_KEPT);
  return { history: h, classes };
}

// samosprawdzenie na próbce: nowy → trwały → zniknięty (sprawdzony) → powracający; niesprawdzony nie znika
export function historySelfTest() {
  const fails = [], f = { rule: 'x/y', level: 'error', file: 'a.js', line: 3, msg: 'bad 12 things' }, g = { rule: 'x/z', level: 'error', page: 'labs/a.html', mode: 'clean', msg: 'oops' };
  const S = { static: true, pages: new Set() };
  let h = loadHistory(null), r;
  r = updateHistory(h, { findings: [f, g], scope: { static: true, pages: new Set(['labs/a.html [clean]']) }, at: '1' }); h = r.history;
  if (r.classes.new.length !== 2) fails.push('quality/history: first run should give 2 new');
  r = updateHistory(h, { findings: [{ ...f, line: 9, msg: 'bad 13 things' }], scope: S, at: '2' }); h = r.history;
  if (r.classes.persisting.length !== 1 || r.classes.unchecked.length !== 1 || r.classes.gone.length) fails.push('quality/history: moved line / other number should persist; an unchecked page should not be gone');
  r = updateHistory(h, { findings: [], scope: { static: true, pages: new Set(['labs/a.html [clean]']) }, at: '3' }); h = r.history;
  if (r.classes.gone.length !== 2) fails.push('quality/history: checked and absent should be gone');
  r = updateHistory(h, { findings: [f], scope: S, at: '4' }); h = r.history;
  if (r.classes.returning.length !== 1 || h.rules['x/y'].runs !== 3) fails.push('quality/history: a gone finding that comes back is returning; rule runs counted');
  const http = [{ rule: 'browser/http', level: 'error', page: 'labs/a.html', mode: 'clean', msg: '404 generated/scene1.json' }, { rule: 'browser/http', level: 'error', page: 'labs/a.html', mode: 'clean', msg: '500 generated/scene2.json' }], P = { static: true, pages: new Set(['labs/a.html [clean]']) };
  r = updateHistory(loadHistory(null), { findings: [...http, f, { ...f, line: 24 }], scope: P, at: '1' });
  if (r.classes.new.length !== 3) fails.push('quality/history: two failed files are two findings');
  r = updateHistory(r.history, { findings: [http[1], f], scope: P, at: '2' });
  if (r.classes.gone.length !== 1 || !r.classes.persisting.some((x) => x.was === 2 && x.count === 1)) fails.push('quality/history: one of two equal places fixed should show as 2 → 1');
  return fails;
}
