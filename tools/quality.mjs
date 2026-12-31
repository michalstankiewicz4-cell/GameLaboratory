#!/usr/bin/env node
// Kontrola jakości GameLaboratory — jedno narzędzie w JavaScript na powtarzające się rodziny błędów (przegląd GPT
// z 2026-12-02 i jego analiza, docs/history/audits/reviews-1-449.md). Dwie części:
//   statyczna — składnia każdego pliku JS (moduł ES naprawdę jako moduł, tools/quality/syntax-worker.mjs), reguły
//     z próbkami (tools/quality/static.mjs: gest bez anulowania, klawisze bez utraty fokusu, wynik saveAsset(),
//     style= w stronach, log.js pierwszy, nieudane wczytanie zapamiętane na zawsze), zakres katalogu i próby
//     naprawionych błędów bez przeglądarki (tools/quality/tests/run.mjs);
//   w przeglądarce — każda strona z katalogu × czysta pamięć / zepsute wartości / uszkodzony JSON
//     (tools/quality/browser.mjs; Playwright).
// Wynik: tools/out/quality/report.json i report.md, podsumowanie na ekranie. Kod wyjścia: 0 — sprawdzony cały zakres,
// bez błędów; 1 — błędy; 2 — kontrola niepełna (reguła nie przeszła własnych próbek, brak Playwright, żadnych stron,
// strona się nie otworzyła albo nie skończyła ładowania). Zielony wynik nigdy nie znaczy „nic nie sprawdzono”.
//   node tools/quality.mjs --help — ten opis, bez sprawdzania
//   node tools/quality.mjs [--static] [--browser] [--pages=wzorzec,…] [--modes=clean,values,json,mutate,api,saves,leak,tests,race] [--jobs=4]
//                          [--settle=2500] [--timeout=60000] [--shard=1/4] [--out=tools/out/quality]
//                          [--changed[=commit]] [--first=historia] [--merge=folder]
//   --shard=i/n — część i z n: zadania (strona × tryb) rozdzielone po równo według czasów z poprzedniej kontroli
//     (tools/quality/plan.mjs, times.json); samosprawdzenie prób w przeglądarce robi część 1;
//   --changed — tylko strony, których dotyczą zmiany (tools/quality/changed.mjs): niezapisane w gicie albo, gdy ich nie ma,
//     ostatni commit; --changed=<commit> — wszystko od niego;
//   --first=ścieżka — historia, z której bierze kolejność: strony z nienaprawionym błędem idą pierwsze (domyślnie --history);
//   --merge=folder — składa raporty części (report.json w podfolderach) w jeden, z jedną historią; brak części — niepełne
//   --timeout — limit ładowania strony [ms] (wolniejsza maszyna, np. GitHub Actions — dłuższy)
//   --history=ścieżka — plik historii (domyślnie <out>/history.json); --no-history — bez historii
// Historia (tools/quality/history.mjs): każdy błąd z pierwszym i ostatnim wykryciem i liczbą przebiegów; podział na nowe,
// powracające, trwałe, zniknięte (miejsce sprawdzone) i niesprawdzone; statystyka reguł.
// Wyjątki ze znanym powodem: tools/quality/allow.json. Opis: docs/tools/quality.md.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { RULES, runRules, selfTest, jsFiles, htmlPages, isModule, catalogFindings, jsOnlyFindings } from './quality/static.mjs';
import { runBrowser, pagesFromCatalog, fits } from './quality/browser.mjs';
import { changedFiles, touched } from './quality/changed.mjs';
import { plan, inOrder, badPages, loadTimes } from './quality/plan.mjs';
import { loadHistory, updateHistory, historySelfTest } from './quality/history.mjs';
import { baseDir, scripts } from './shared/html.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const flag = (k) => process.argv.includes(`--${k}`);
// pomoc: opis z góry tego pliku, bez żadnego sprawdzania
if (flag('help') || process.argv.includes('-h')) {
  const L = readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1);
  console.log(L.slice(0, L.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(0);
}
const onlyStatic = flag('static'), onlyBrowser = flag('browser');
const doStatic = !onlyBrowser || onlyStatic, doBrowser = !onlyStatic || onlyBrowser;
const MERGE = arg('merge', null), changed = process.argv.find((x) => x === '--changed' || x.startsWith('--changed='));
const OUT = resolve(ROOT, arg('out', 'tools/out/quality'));
const shown = (p) => { const r = relative(ROOT, p); return r.startsWith('..') ? p : r; };   // ścieżka do wypisania: względna, gdy w repozytorium

function catalog() {
  const ctx = { window: {} }; vm.createContext(ctx);
  vm.runInContext(readFileSync(join(ROOT, 'ui/data/catalog.js'), 'utf8'), ctx);
  const f = join(ROOT, 'ui/data/catalog-details.js'); if (existsSync(f)) vm.runInContext(readFileSync(f, 'utf8'), ctx);
  return { catalog: ctx.window.GameLabCatalog, details: ctx.window.GameLabCatalogDetails || null };
}
// lista wyjątków: zły plik albo wpis — sprawdzenie niepełne, reszta wpisów działa (raport powstaje zawsze)
function allowList() {
  const f = join(ROOT, 'tools/quality/allow.json'), bad = (msg) => { incomplete.push({ rule: 'quality/bad-config', msg: `tools/quality/allow.json: ${msg}` }); return []; };
  if (!existsSync(f)) return [];
  let l; try { l = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { return bad(e.message); }
  if (!Array.isArray(l)) return bad('a list of { rule, where?, match?, why }');
  const str = (x) => typeof x === 'string' && x.trim() !== '', opt = (x) => x === undefined || str(x);
  return l.filter((x, i) => (x && str(x.rule) && str(x.why) && opt(x.where) && opt(x.match)) || (bad(`entry ${i} — { rule, where?, match?, why } as texts`), false));
}
// składnia: osobny proces z vm.SourceTextModule (parsowanie bez wykonania)
// jak strona ładuje plik: <script src> — skrypt klasyczny albo moduł (także oba); import / export w pliku — moduł
function loadedAs(pages) {
  const out = new Map();
  for (const p of pages) {
   const text = readFileSync(join(ROOT, p), 'utf8'), base = baseDir(text, join(ROOT, dirname(p)), ROOT);
   if (base) for (const s of scripts(text)) {
    if (!s.src || /^(\w+:|\/\/)/.test(s.src)) continue;
    const u = s.src.replace(/[?#].*$/, ''), f = relative(ROOT, u.startsWith('/') ? join(ROOT, u) : resolve(base, u)); (out.get(f) || out.set(f, new Set()).get(f)).add(s.type === 'module' ? 'module' : 'script');
   }
  }
  return out;
}
function syntax(files, pages) {
  const by = loadedAs(pages), list = files.map((f) => ({ file: join(ROOT, f), as: [...new Set([...(by.get(f) || []), ...(isModule(readFileSync(join(ROOT, f), 'utf8')) ? ['module'] : [])])] }));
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
    for (const n of ['await.js', 'await.mjs', 'await-any.js']) writeFileSync(join(d, n), 'await Promise.resolve();\n');   // na najwyższym poziomie: tylko w module
    const r = spawnSync(process.execPath, ['--experimental-vm-modules', '--no-warnings', join(ROOT, 'tools/quality/syntax-worker.mjs')], { input: JSON.stringify([{ file: join(d, 'bad.js'), as: ['module'] }, { file: join(d, 'good.js'), as: ['module'] }, { file: join(d, 'await.js'), as: ['script'] }, { file: join(d, 'await.mjs'), as: ['module'] }, { file: join(d, 'await-any.js'), as: [] }]) });
    const got = JSON.parse(String(r.stdout || '[]')).map((x) => x.file);
    const fails = [];
    if (!got.includes(join(d, 'bad.js'))) fails.push('js/syntax: missed its bad sample');
    if (got.includes(join(d, 'good.js'))) fails.push('js/syntax: flagged its good sample');
    if (!got.includes(join(d, 'await.js'))) fails.push('js/syntax: passed a top-level await in a classic script');
    if (got.includes(join(d, 'await.mjs')) || got.includes(join(d, 'await-any.js'))) fails.push('js/syntax: flagged a top-level await in a module');
    return fails;
  } finally { rmSync(d, { recursive: true, force: true }); }
}

const t0 = Date.now(), findings = [], incomplete = [], report = { started: new Date().toISOString(), static: null, browser: null };
const say = (s) => process.stdout.write(s + '\n');

// samosprawdzenie: reguła, która nie widzi własnej złej próbki albo zgłasza dobrą, nie może dać zielonego wyniku
const self = [...selfTest(), ...(doStatic ? syntaxSelfTest() : [])], selfHist = historySelfTest();
for (const f of [...self, ...selfHist]) incomplete.push({ rule: 'quality/self-test', msg: f });

let noTests = false;   // próby regresji nie wystartowały: ich dawne wyniki zostają w historii (nie wiadomo, czy naprawione)
const { catalog: CAT, details: DETAILS } = catalog();
if (doStatic) {
  const js = jsFiles(ROOT), html = htmlPages(ROOT);
  const st = [...syntax(js, html), ...runRules(ROOT, [...js, ...html]), ...catalogFindings(ROOT, CAT, DETAILS), ...jsOnlyFindings(ROOT)];
  let tests = { n: 0, findings: [] }; try { tests = regressions(); } catch (e) { noTests = true; incomplete.push({ rule: 'tests/no-run', msg: e.message }); }
  st.push(...tests.findings); findings.push(...st);
  report.static = { files: js.length + html.length, js: js.length, html: html.length, rules: ['js/syntax', ...RULES.map((r) => r.id), 'catalog/coverage', 'tests/regression'], tests: tests.n, findings: st.length };
  say(`static: ${js.length} JS files, ${html.length} pages, ${report.static.rules.length} rules, ${tests.n} regression tests — ${st.length} finding(s)`);
}
if (MERGE != null) merge(resolve(ROOT, MERGE));
else if (doBrowser) {
  const want = arg('pages', '').split(',').filter(Boolean);
  // zła konfiguracja to sprawdzenie niepełne (kod 2), nie PASS z pustą albo inną kontrolą
  const conf = (msg) => incomplete.push({ rule: 'browser/bad-config', msg }), n0 = incomplete.length;
  const shard = /^(\d+)\/(\d+)$/.exec(arg('shard', '1/1')), si = shard ? +shard[1] - 1 : 0, sn = shard ? +shard[2] : 1, settle = Number(arg('settle', '2500') || NaN), limit = Number(arg('timeout', '60000') || NaN);
  if (!shard || si < 0 || sn < 1 || si >= sn) conf(`--shard=i/n with 1 ≤ i ≤ n (got ${arg('shard', '')})`);
  if (!(Number.isFinite(settle) && settle >= 0)) conf(`--settle: milliseconds ≥ 0 (got ${arg('settle', '')})`);
  if (!(Number.isFinite(limit) && limit > 0)) conf(`--timeout: milliseconds > 0 (got ${arg('timeout', '')})`);
  const MODES = ['clean', 'values', 'json', 'mutate', 'api', 'saves', 'leak', 'tests', 'race'];
  const modes = arg('modes', MODES.join(',')).split(',').map((s) => s.trim()), badModes = modes.filter((m) => !MODES.includes(m)), jobs = Number(arg('jobs', 4));
  if (badModes.length) conf(`unknown --modes: ${badModes.map((m) => `"${m}"`).join(', ')} (modes: ${MODES.join(', ')})`);
  if (!Number.isInteger(jobs) || jobs < 1) conf(`--jobs must be a whole number ≥ 1 (got ${arg('jobs', 4)})`);
  const listed = pagesFromCatalog(CAT), lost = want.filter((w) => !listed.some((p) => p.url.includes(w)));
  if (lost.length) conf(`--pages: no page matches ${lost.map((w) => `"${w}"`).join(', ')}`);
  let pages = listed.filter((p) => !want.length || want.some((w) => p.url.includes(w))), near = null;
  if (changed) try {
    const files = changedFiles(ROOT, changed.slice('--changed='.length)), r = touched(ROOT, listed, files); near = r.near; pages = pages.filter((p) => near.has(p.url));
    report.changed = { files, pages: pages.map((p) => p.url), everything: r.all };
    say(`changed: ${files.length} file(s) → ${pages.length} page(s)${r.all.length ? ` — every page, because no page is seen to load ${r.all.slice(0, 3).join(', ')}` : pages.length && pages.length < 12 ? ': ' + pages.map((p) => p.url).join(', ') : ''}`);
  } catch (e) { conf(`--changed: ${String(e.stderr || e.message).trim().split('\n')[0]}`); }
  if (incomplete.length > n0) { /* zła konfiguracja: nic nie uruchomione */ }
  else if (!pages.length && changed) { say('changed: nothing to open in the browser'); report.browser = { pages: 0, modes: [], runs: [], skipped: [], slow: [], shard: `${si + 1}/${sn}` }; }
  else if (!pages.length) incomplete.push({ rule: 'browser/no-pages', msg: `no pages to open${want.length ? ` for --pages=${want.join(',')}` : ''}` });
  else {
    // strony, do których nie pasuje żaden z wybranych trybów: jawne pominięcie, a gdy to wszystkie — kontrola niepełna
    const idle = pages.filter((p) => !modes.some((m) => fits(p, m))).map((p) => ({ page: p.url, why: `none of the chosen modes (${modes.join(', ')}) applies to it` }));
    const planned = pages.filter((p) => !idle.some((x) => x.page === p.url)), key = planKey(planned.map((p) => p.url), modes, sn);
    if (!planned.length && !changed) incomplete.push({ rule: 'browser/no-task', msg: `no page to check: ${idle.length} page(s) chosen, but ${idle[0].why}` });
    else if (!planned.length) { say(`changed: ${idle.length} page(s), but none of the chosen modes applies to them`); report.browser = { pages: 0, modes, runs: [], skipped: idle, slow: [], shard: `${si + 1}/${sn}`, plan: key }; }
    else {
      pages = planned; const part = plan(pages, modes, { shards: sn, times: loadTimes(), fits })[si];
      pages = inOrder(part, { near, bad: badPages(resolve(ROOT, arg('first', arg('history', join(OUT, 'history.json'))))) });
      say(`browser: ${pages.length} pages × ${modes.length} modes (${modes.join(', ')})`);
      if (!pages.length) say('no task for this part: there are fewer tasks than parts');
      if (sn > 1) say(`shard ${si + 1}/${sn} — about ${Math.round(part.seconds / 60)} min on the GitHub runner`);
      const b = await runBrowser({ root: ROOT, pages, modes: modes.includes('mutate') && !modes.includes('clean') ? ['clean', ...modes] : modes, jobs, settle, timeout: limit, selfTest: si === 0 ? modes.filter((m) => planned.some((p) => fits(p, m))) : false, log: say });   // próbki każdego trybu bada część pierwsza, także trybów, które dostały inne części
      if (b.error) incomplete.push({ rule: 'browser/unavailable', msg: b.error });
      for (const f of b.findings) (f.level === 'incomplete' ? incomplete : findings).push(f);
      // pokrycie: każda strona × tryb — przebieg albo jawny powód pominięcia
      if (!b.error) {
        const done = new Set([...b.runs.map((r) => `${r.page}|${r.mode}`), ...b.skipped.map((s) => `${s.page}|${s.mode || '*'}`)]);
        const miss = pages.flatMap((p) => p.modes.filter((m) => fits(p, m) && !done.has(`${p.url}|${m}`) && !done.has(`${p.url}|*`)).map((m) => `${p.url} [${m}]`));
        if (miss.length) incomplete.push({ rule: 'browser/not-run', msg: `${miss.length} page × mode not run and not skipped: ${miss.slice(0, 8).join(', ')}${miss.length > 8 ? '…' : ''}` });
      }
      report.browser = { pages: pages.length, modes, runs: b.runs, skipped: [...b.skipped, ...(si === 0 ? idle : [])], slow: b.slow || [], shard: `${si + 1}/${sn}`, plan: key };
    }
  }
}
// jeden plan: ten sam commit, te same strony, tryby i liczba części (części z innych kontroli nie składają się w całość)
function planKey(urls, modes, n) {
  let rev = process.env.GITHUB_SHA || ''; if (!rev) try { rev = execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { rev = '?'; }
  return createHash('sha1').update(JSON.stringify([rev, urls, modes, n])).digest('hex').slice(0, 12);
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
  const scope = { static: doStatic && !self.length, notRun: noTests ? ['tests/regression'] : [], pages: new Set(((report.browser && report.browser.runs) || []).filter((r) => r.status === 'ok').map((r) => `${r.page} [${r.mode}]`)) };
  const old = loadHistory(HIST); if (old.dropped) say(`history: ${old.dropped} broken record(s) in ${shown(HIST)} skipped`);
  const r = updateHistory(old, { findings: [...errors, ...warnings], scope, at: report.started, code });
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

if (hist) { const c = hist.classes; say(`history: ${c.new.length} new, ${c.returning.length} returning, ${c.persisting.length} persisting${c.persisting.some((x) => x.was !== x.count) ? ` (${c.persisting.filter((x) => x.was !== x.count).map((x) => `${x.rule} ${x.where}: ${x.was} → ${x.count}`).slice(0, 3).join('; ')})` : ''}, ${c.gone.length} gone, ${c.unchecked.length} not checked this time · ${hist.history.runs.length} run(s) in ${shown(HIST)}`); }
for (const f of [...incomplete, ...errors]) say(`${f.level === 'error' ? 'ERROR' : 'INCOMPLETE'} ${f.rule} ${where(f)} — ${f.msg}`);
say(`${['PASS', 'FAIL', 'INCOMPLETE'][code]} — ${errors.length} error(s), ${warnings.length} warning(s), ${incomplete.length} incomplete, ${allowed.length} allowed · report: ${shown(join(OUT, 'report.md'))}`);
process.exit(code);

// raporty części pełnej kontroli w jeden: wyniki, przebiegi i braki razem; brakująca albo popsuta część — sprawdzenie niepełne
// zły wpis na liście (null, bez wymaganych pól) → jego miejsce, np. „browser.runs[2]”; '' — wszystkie dobre
function badEntry(r, b) {
  const at = (name, l, ok) => { const i = (l || []).findIndex((x) => !ok(x)); return i < 0 ? '' : `${name}[${i}]`; };
  const rec = (...need) => (x) => !!x && typeof x === 'object' && need.every((k) => typeof x[k] === 'string');
  return ['errors', 'warnings', 'allowed', 'incomplete'].map((k) => at(k, r[k], rec('rule', 'msg'))).find(Boolean)
    || (b && (at('browser.runs', b.runs, rec('page', 'mode')) || at('browser.skipped', b.skipped, rec('page')) || at('browser.slow', b.slow, rec('page')) || at('browser.modes', b.modes, (x) => typeof x === 'string'))) || '';
}
function merge(dir) {
  const got = new Set(), B = { pages: 0, modes: [], runs: [], skipped: [], slow: [], shard: 'merged' }, urls = new Set(); let of = 0, key = '';
  const lost = (msg) => incomplete.push({ rule: 'browser/shard-missing', msg });
  for (const n of existsSync(dir) ? readdirSync(dir).sort() : []) {
    const f = join(dir, n, 'report.json'); if (!existsSync(f)) continue;
    let r; try { r = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { lost(`${n}: ${e.message}`); continue; }
    // część sprawdzona, zanim cokolwiek z niej wejdzie do wyniku: budowa, numer, ten sam plan, każda część raz
    const b = r && typeof r === 'object' ? r.browser : null, wrong = !r || typeof r !== 'object' ? 'the report' : ['errors', 'warnings', 'allowed', 'incomplete'].find((k) => r[k] != null && !Array.isArray(r[k])) || (b && ['runs', 'skipped', 'slow', 'modes'].map((k) => (Array.isArray(b[k]) ? '' : 'browser.' + k)).find(Boolean)) || badEntry(r, b);
    if (wrong) { lost(`${n}: ${wrong} is not in the form of a report`); continue; }
    if (b && b.shard === 'merged') { lost(`${n}: an already merged report, not a part`); continue; }
    const m = b ? /^(\d+)\/(\d+)$/.exec(b.shard || '') : null; if (b && !(m && +m[1] >= 1 && +m[1] <= +m[2])) { lost(`${n}: shard "${b.shard}" is not i/n`); continue; }
    if (b) {
      if (of && (+m[2] !== of || (b.plan ?? '') !== key)) { lost(`${n}: shard ${b.shard} comes from another check (other pages, modes, commit or number of parts)`); continue; }
      if (got.has(+m[1])) { lost(`${n}: shard ${b.shard} is here twice`); continue; }
      of = +m[2]; key = b.plan ?? ''; got.add(+m[1]);
    }
    for (const k of ['errors', 'warnings', 'allowed']) findings.push(...(r[k] || [])); incomplete.push(...(r.incomplete || []));
    if (!b) continue;
    B.runs.push(...b.runs); B.skipped.push(...b.skipped); for (const x of b.slow) if (!B.slow.some((y) => y.page === x.page)) B.slow.push(x); for (const x of b.modes) if (!B.modes.includes(x)) B.modes.push(x); for (const x of b.runs) urls.add(x.page);
  }
  if (!of) lost(`no shard reports in ${shown(dir)}`); else for (let i = 1; i <= of; i++) if (!got.has(i)) lost(`shard ${i}/${of} left no report — its pages were not checked`);
  B.pages = urls.size; report.browser = B; say(`merged: ${got.size} of ${of} shard(s), ${B.runs.length} runs on ${B.pages} pages`);
}

// historia w raporcie: podział wyników tego przebiegu i statystyka reguł (od początku historii)
function historyMd({ history: h, classes: c }) {
  const line = (x) => `- \`${x.rule}\` ${x.where} — ${String(x.msg).slice(0, 160)} (first ${x.first.slice(0, 10)}, ${x.runs} run(s)${x.was && x.was !== x.count ? `, places ${x.was} → ${x.count}` : x.count > 1 ? `, ${x.count} places` : ''}${x.returns ? `, came back ${x.returns}×` : ''})`;
  const part = (title, l, note) => (l.length ? [`### ${title} (${l.length})`, '', ...(note ? [note, ''] : []), ...l.slice(0, 50).map(line), ...(l.length > 50 ? [`- … ${l.length - 50} more (report.json)`] : []), ''] : []);
  const rules = Object.entries(h.rules).sort((a, b) => b[1].total - a[1].total);
  return ['## History', '', `${h.runs.length} run(s) recorded. New — never seen; returning — seen, gone and back; persisting — also in the previous check; gone — its place was checked this time and it is not there; not checked — its place was not checked this time (absent is not fixed).`, '',
    ...part('New', c.new), ...part('Returning', c.returning), ...part('Persisting', c.persisting), ...part('Gone (checked)', c.gone), ...part('Not checked this time', c.unchecked),
    ...(rules.length ? ['### Rules', '', '| Rule | First | Last | Runs with findings | Findings | Places |', '|---|---|---|---:|---:|---:|',
      ...rules.map(([r, s]) => `| \`${r}\` | ${s.first.slice(0, 10)} | ${(s.last || '').slice(0, 10)} | ${s.runs} | ${s.total} | ${s.places} |`), ''] : [])];
}
