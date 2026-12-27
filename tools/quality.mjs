#!/usr/bin/env node
// Kontrola jakości GameLaboratory — jedno narzędzie w JavaScript na powtarzające się rodziny błędów (przegląd GPT
// z 2026-12-02 i jego analiza, AI_COLLABORATION.md). Dwie części:
//   statyczna — składnia każdego pliku JS (moduł ES naprawdę jako moduł, tools/quality/syntax-worker.mjs), reguły
//     z próbkami (tools/quality/static.mjs: gest bez anulowania, klawisze bez utraty fokusu, wynik saveAsset(),
//     style= w stronach, log.js pierwszy, nieudane wczytanie zapamiętane na zawsze), zakres katalogu i próby
//     naprawionych błędów bez przeglądarki (tools/quality/tests/run.mjs);
//   w przeglądarce — każda strona z katalogu × czysta pamięć / zepsute wartości / uszkodzony JSON
//     (tools/quality/browser.mjs; Playwright).
// Wynik: tools/out/quality/report.json i report.md, podsumowanie na ekranie. Kod wyjścia: 0 — sprawdzony cały zakres,
// bez błędów; 1 — błędy; 2 — kontrola niepełna (reguła nie przeszła własnych próbek, brak Playwright, żadnych stron,
// strona się nie otworzyła albo nie skończyła ładowania). Zielony wynik nigdy nie znaczy „nic nie sprawdzono”.
//   node tools/quality.mjs [--static] [--browser] [--pages=wzorzec,…] [--modes=clean,values,json,mutate,api,saves,leak,tests,race] [--jobs=4]
//                          [--settle=2500] [--timeout=60000] [--shard=1/4] [--out=tools/out/quality]
//   --shard=i/n — tylko co n-ta strona katalogu, od i-tej (CI dzieli przeglądarkę na n równoległych zadań);
//   --timeout — limit ładowania strony [ms] (wolniejsza maszyna, np. GitHub Actions — dłuższy)
//   --history=ścieżka — plik historii (domyślnie <out>/history.json); --no-history — bez historii
// Historia (tools/quality/history.mjs): każdy błąd z pierwszym i ostatnim wykryciem i liczbą przebiegów; podział na nowe,
// powracające, trwałe, zniknięte (miejsce sprawdzone) i niesprawdzone; statystyka reguł.
// Wyjątki ze znanym powodem: tools/quality/allow.json. Opis: docs/tools/quality.md.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { RULES, runRules, selfTest, jsFiles, htmlPages, isModule, catalogFindings, jsOnlyFindings } from './quality/static.mjs';
import { runBrowser, pagesFromCatalog } from './quality/browser.mjs';
import { PAGE_TESTS } from './quality/tests/pages.mjs';
import { loadHistory, updateHistory, historySelfTest } from './quality/history.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const flag = (k) => process.argv.includes(`--${k}`);
const onlyStatic = flag('static'), onlyBrowser = flag('browser');
const doStatic = !onlyBrowser || onlyStatic, doBrowser = !onlyStatic || onlyBrowser;
const OUT = resolve(ROOT, arg('out', 'tools/out/quality'));
const shown = (p) => { const r = relative(ROOT, p); return r.startsWith('..') ? p : r; };   // ścieżka do wypisania: względna, gdy w repozytorium

function catalog() {
  const ctx = { window: {} }; vm.createContext(ctx);
  vm.runInContext(readFileSync(join(ROOT, 'ui/data/catalog.js'), 'utf8'), ctx);
  return ctx.window.GameLabCatalog;
}
function allowList() {
  const f = join(ROOT, 'tools/quality/allow.json');
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : [];
}
// składnia: osobny proces z vm.SourceTextModule (parsowanie bez wykonania)
function syntax(files) {
  const list = files.map((f) => ({ file: join(ROOT, f), module: isModule(readFileSync(join(ROOT, f), 'utf8')) }));
  const r = spawnSync(process.execPath, ['--experimental-vm-modules', '--no-warnings', join(ROOT, 'tools/quality/syntax-worker.mjs')], { input: JSON.stringify(list), maxBuffer: 64 << 20 });
  if (r.status !== 0) throw new Error('syntax worker failed: ' + String(r.stderr).slice(0, 400));
  return JSON.parse(String(r.stdout)).map((x) => ({ rule: 'js/syntax', level: 'error', file: x.file.slice(ROOT.length + 1), line: x.line, msg: x.message }));
}
// próby naprawionych błędów (osobny proces: podstawiają atrapy document i Worker); bez wyniku — sprawdzenie niepełne
function regressions() {
  const r = spawnSync(process.execPath, [join(ROOT, 'tools/quality/tests/run.mjs'), '--json'], { maxBuffer: 64 << 20, timeout: 300000 });
  let list; try { list = JSON.parse(String(r.stdout)); } catch { throw new Error('the regression tests did not finish: ' + (String(r.stderr).trim().split('\n')[0] || r.signal || 'no output').slice(0, 300)); }
  if (!list.length) throw new Error('no regression tests ran');
  return { n: list.length, findings: list.filter((t) => !t.ok).map((t) => ({ rule: 'tests/regression', level: 'error', file: t.file, line: 0, msg: `${t.id} ${t.name}: ${t.lines.filter((l) => !l.good).map((l) => l.info).join('; ')}`.slice(0, 500) })) };
}
// próbki reguły składni: plik z błędem musi wypaść, poprawny moduł — przejść
function syntaxSelfTest() {
  const d = mkdtempSync(join(tmpdir(), 'quality-'));
  try {
    writeFileSync(join(d, 'bad.js'), "import x from './" + "x.js';\nconst a = () => { x(); // comment eats the brace }\n");
    writeFileSync(join(d, 'good.js'), "import x from './" + "x.js';\nexport const a = () => x();\n");
    const r = spawnSync(process.execPath, ['--experimental-vm-modules', '--no-warnings', join(ROOT, 'tools/quality/syntax-worker.mjs')], { input: JSON.stringify([{ file: join(d, 'bad.js'), module: true }, { file: join(d, 'good.js'), module: true }]) });
    const got = JSON.parse(String(r.stdout || '[]')).map((x) => x.file);
    const fails = [];
    if (!got.includes(join(d, 'bad.js'))) fails.push('js/syntax: missed its bad sample');
    if (got.includes(join(d, 'good.js'))) fails.push('js/syntax: flagged its good sample');
    return fails;
  } finally { rmSync(d, { recursive: true, force: true }); }
}

const t0 = Date.now(), findings = [], incomplete = [], report = { started: new Date().toISOString(), static: null, browser: null };
const say = (s) => process.stdout.write(s + '\n');

// samosprawdzenie: reguła, która nie widzi własnej złej próbki albo zgłasza dobrą, nie może dać zielonego wyniku
const self = [...selfTest(), ...(doStatic ? syntaxSelfTest() : [])], selfHist = historySelfTest();
for (const f of [...self, ...selfHist]) incomplete.push({ rule: 'quality/self-test', msg: f });

const CAT = catalog();
if (doStatic) {
  const js = jsFiles(ROOT), html = htmlPages(ROOT);
  const st = [...syntax(js), ...runRules(ROOT, [...js, ...html]), ...catalogFindings(ROOT, CAT), ...jsOnlyFindings(ROOT)];
  let tests = { n: 0, findings: [] }; try { tests = regressions(); } catch (e) { incomplete.push({ rule: 'tests/no-run', msg: e.message }); }
  st.push(...tests.findings); findings.push(...st);
  report.static = { files: js.length + html.length, js: js.length, html: html.length, rules: ['js/syntax', ...RULES.map((r) => r.id), 'catalog/coverage', 'tests/regression'], tests: tests.n, findings: st.length };
  say(`static: ${js.length} JS files, ${html.length} pages, ${report.static.rules.length} rules, ${tests.n} regression tests — ${st.length} finding(s)`);
}
if (doBrowser) {
  const want = arg('pages', '').split(',').filter(Boolean);
  const shard = /^(\d+)\/(\d+)$/.exec(arg('shard', '1/1')) || [0, 1, 1], si = +shard[1] - 1, sn = Math.max(1, +shard[2]);
  const pages = pagesFromCatalog(CAT).filter((p) => !want.length || want.some((w) => p.url.includes(w))).filter((_, i) => i % sn === si);
  if (!pages.length) incomplete.push({ rule: 'browser/no-pages', msg: `no pages to open${want.length ? ` for --pages=${want.join(',')}` : ''}` });
  else {
    const MODES = ['clean', 'values', 'json', 'mutate', 'api', 'saves', 'leak', 'tests', 'race'];
    const modes = arg('modes', MODES.join(',')).split(',').map((s) => s.trim()), badModes = modes.filter((m) => !MODES.includes(m));
    const jobs = Number(arg('jobs', 4));
    // zła konfiguracja to sprawdzenie niepełne (kod 2), nie PASS z pustą albo inną kontrolą
    if (badModes.length) incomplete.push({ rule: 'browser/bad-config', msg: `unknown --modes: ${badModes.map((m) => `"${m}"`).join(', ')} (modes: ${MODES.join(', ')})` });
    else if (!Number.isInteger(jobs) || jobs < 1) incomplete.push({ rule: 'browser/bad-config', msg: `--jobs must be a whole number ≥ 1 (got ${arg('jobs', 4)})` });
    else {
      say(`browser: ${pages.length} pages × ${modes.length} modes (${modes.join(', ')})`);
      if (sn > 1) say(`shard ${si + 1}/${sn}`);
      const b = await runBrowser({ root: ROOT, pages, modes, jobs, settle: +arg('settle', 2500), timeout: +arg('timeout', 60000), log: say });
      if (b.error) incomplete.push({ rule: 'browser/unavailable', msg: b.error });
      for (const f of b.findings) (f.level === 'incomplete' ? incomplete : findings).push(f);
      // pokrycie: każda strona × tryb — przebieg albo jawny powód pominięcia
      if (!b.error) {
        const done = new Set([...b.runs.map((r) => `${r.page}|${r.mode}`), ...b.skipped.map((s) => `${s.page}|${s.mode || '*'}`)]);
        const fits = (p, m) => (m === 'saves' ? p.url.startsWith('editor/index.html?scene=') : m === 'leak' || m === 'race' ? !!p.lab : m === 'tests' ? PAGE_TESTS.some((t) => t.page === p.url) : true);   // tryby tylko dla scen / laboratoriów
        const miss = pages.flatMap((p) => modes.filter((m) => fits(p, m) && !done.has(`${p.url}|${m}`) && !done.has(`${p.url}|*`)).map((m) => `${p.url} [${m}]`));
        if (miss.length) incomplete.push({ rule: 'browser/not-run', msg: `${miss.length} page × mode not run and not skipped: ${miss.slice(0, 8).join(', ')}${miss.length > 8 ? '…' : ''}` });
      }
      report.browser = { pages: pages.length, modes, runs: b.runs, skipped: b.skipped, slow: b.slow || [] };
    }
  }
}

// znane wyjątki: reguła + strona/plik + fragment komunikatu, zawsze z powodem
const allow = allowList(), allowed = [];
const kept = findings.filter((f) => {
  const a = allow.find((x) => x.rule === f.rule && (!x.where || (f.page || f.file || '').includes(x.where)) && (!x.match || f.msg.includes(x.match)));
  if (a) { allowed.push({ ...f, why: a.why }); return false; }
  return true;
});
const errors = kept.filter((f) => f.level === 'error'), warnings = kept.filter((f) => f.level === 'warning');
const code = incomplete.length ? 2 : errors.length ? 1 : 0;
Object.assign(report, { seconds: Math.round((Date.now() - t0) / 1000), exit: code, errors, warnings, incomplete, allowed });

mkdirSync(OUT, { recursive: true });
// historia: co sprawdzono w tym przebiegu (reguły statyczne — całość, gdy przeszły próbki; strony — te, które się otworzyły)
const HIST = flag('no-history') ? null : resolve(ROOT, arg('history', join(OUT, 'history.json')));
let hist = null;
if (HIST && !selfHist.length) {
  const scope = { static: doStatic && !self.length, pages: new Set(((report.browser && report.browser.runs) || []).filter((r) => r.status === 'ok').map((r) => `${r.page} [${r.mode}]`)) };
  const r = updateHistory(loadHistory(HIST), { findings: [...errors, ...warnings], scope, at: report.started, code });
  writeFileSync(HIST, JSON.stringify(r.history, null, 1));
  hist = r;
  report.history = { file: HIST, ...Object.fromEntries(Object.entries(r.classes).map(([k, l]) => [k, l.map((x) => ({ rule: x.rule, where: x.where, msg: x.msg, first: x.first, last: x.last, runs: x.runs }))])), runs: r.history.runs.length };
}
writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 1));
const where = (f) => f.page ? `${f.page} [${f.mode}]` : `${f.file}${f.line ? ':' + f.line : ''}`;
const md = [`# Quality check — ${report.started}`, '',
  `Result: **${['PASS', 'FAIL', 'INCOMPLETE'][code]}** (exit ${code}) · ${report.seconds} s`, '',
  report.static ? `Static: ${report.static.js} JS files, ${report.static.html} pages, rules: ${report.static.rules.join(', ')}` : 'Static: not run',
  report.browser ? `Browser: ${report.browser.runs.length} runs (${report.browser.pages} pages × ${report.browser.modes.join(', ')}); skipped: ${report.browser.skipped.map((s) => `${s.page}${s.mode ? ` [${s.mode}]` : ''} — ${s.why}`).join('; ') || 'none'}; longer load limit: ${report.browser.slow.map((s) => `${s.page} ${s.ms / 1000} s — ${s.why}`).join('; ') || 'none'}` : 'Browser: not run', '',
  ...[['Incomplete', incomplete], ['Errors', errors], ['Warnings', warnings], ['Allowed (known, with a reason)', allowed]].flatMap(([h, l]) => (l.length ? [`## ${h} (${l.length})`, '', ...l.map((f) => `- \`${f.rule}\` ${where(f)} — ${f.msg}${f.why ? ` (*${f.why}*)` : ''}`), ''] : [])),
  ...(hist ? historyMd(hist) : [])];
writeFileSync(join(OUT, 'report.md'), md.join('\n'));

if (hist) { const c = hist.classes; say(`history: ${c.new.length} new, ${c.returning.length} returning, ${c.persisting.length} persisting, ${c.gone.length} gone, ${c.unchecked.length} not checked this time · ${hist.history.runs.length} run(s) in ${shown(HIST)}`); }
for (const f of [...incomplete, ...errors]) say(`${f.level === 'error' ? 'ERROR' : 'INCOMPLETE'} ${f.rule} ${where(f)} — ${f.msg}`);
say(`${['PASS', 'FAIL', 'INCOMPLETE'][code]} — ${errors.length} error(s), ${warnings.length} warning(s), ${incomplete.length} incomplete, ${allowed.length} allowed · report: ${shown(join(OUT, 'report.md'))}`);
process.exit(code);

// historia w raporcie: podział wyników tego przebiegu i statystyka reguł (od początku historii)
function historyMd({ history: h, classes: c }) {
  const line = (x) => `- \`${x.rule}\` ${x.where} — ${String(x.msg).slice(0, 160)} (first ${x.first.slice(0, 10)}, ${x.runs} run(s)${x.returns ? `, came back ${x.returns}×` : ''})`;
  const part = (title, l, note) => (l.length ? [`### ${title} (${l.length})`, '', ...(note ? [note, ''] : []), ...l.slice(0, 50).map(line), ...(l.length > 50 ? [`- … ${l.length - 50} more (report.json)`] : []), ''] : []);
  const rules = Object.entries(h.rules).sort((a, b) => b[1].total - a[1].total);
  return ['## History', '', `${h.runs.length} run(s) recorded. New — never seen; returning — seen, gone and back; persisting — also in the previous check; gone — its place was checked this time and it is not there; not checked — its place was not checked this time (absent is not fixed).`, '',
    ...part('New', c.new), ...part('Returning', c.returning), ...part('Persisting', c.persisting), ...part('Gone (checked)', c.gone), ...part('Not checked this time', c.unchecked),
    ...(rules.length ? ['### Rules', '', '| Rule | First | Last | Runs with findings | Findings | Places |', '|---|---|---|---:|---:|---:|',
      ...rules.map(([r, s]) => `| \`${r}\` | ${s.first.slice(0, 10)} | ${(s.last || '').slice(0, 10)} | ${s.runs} | ${s.total} | ${s.places} |`), ''] : [])];
}
