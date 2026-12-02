#!/usr/bin/env node
// Kontrola jakości GameLaboratory — jedno narzędzie w JavaScript na powtarzające się rodziny błędów (przegląd GPT
// z 2026-12-02 i jego analiza, AI_COLLABORATION.md). Dwie części:
//   statyczna — składnia każdego pliku JS (moduł ES naprawdę jako moduł, tools/quality/syntax-worker.mjs), reguły
//     z próbkami (tools/quality/static.mjs: gest bez anulowania, klawisze bez utraty fokusu, wynik saveAsset(),
//     style= w stronach, log.js pierwszy) i zakres katalogu;
//   w przeglądarce — każda strona z katalogu × czysta pamięć / zepsute wartości / uszkodzony JSON
//     (tools/quality/browser.mjs; Playwright).
// Wynik: tools/out/quality/report.json i report.md, podsumowanie na ekranie. Kod wyjścia: 0 — sprawdzony cały zakres,
// bez błędów; 1 — błędy; 2 — kontrola niepełna (reguła nie przeszła własnych próbek, brak Playwright, żadnych stron,
// strona się nie otworzyła albo nie skończyła ładowania). Zielony wynik nigdy nie znaczy „nic nie sprawdzono”.
//   node tools/quality.mjs [--static] [--browser] [--pages=wzorzec,…] [--modes=clean,values,json] [--jobs=4]
//                          [--settle=2500] [--timeout=60000] [--shard=1/4] [--out=tools/out/quality]
//   --shard=i/n — tylko co n-ta strona katalogu, od i-tej (CI dzieli przeglądarkę na n równoległych zadań);
//   --timeout — limit ładowania strony [ms] (wolniejsza maszyna, np. GitHub Actions — dłuższy)
// Wyjątki ze znanym powodem: tools/quality/allow.json. Opis: docs/tools/quality.md.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { RULES, runRules, selfTest, jsFiles, htmlPages, isModule, catalogFindings } from './quality/static.mjs';
import { runBrowser, pagesFromCatalog } from './quality/browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const flag = (k) => process.argv.includes(`--${k}`);
const onlyStatic = flag('static'), onlyBrowser = flag('browser');
const doStatic = !onlyBrowser || onlyStatic, doBrowser = !onlyStatic || onlyBrowser;
const OUT = join(ROOT, arg('out', 'tools/out/quality'));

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
const self = [...selfTest(), ...(doStatic ? syntaxSelfTest() : [])];
for (const f of self) incomplete.push({ rule: 'quality/self-test', msg: f });

const CAT = catalog();
if (doStatic) {
  const js = jsFiles(ROOT), html = htmlPages(ROOT);
  const st = [...syntax(js), ...runRules(ROOT, [...js, ...html]), ...catalogFindings(ROOT, CAT)];
  findings.push(...st);
  report.static = { files: js.length + html.length, js: js.length, html: html.length, rules: ['js/syntax', ...RULES.map((r) => r.id), 'catalog/coverage'], findings: st.length };
  say(`static: ${js.length} JS files, ${html.length} pages, ${report.static.rules.length} rules — ${st.length} finding(s)`);
}
if (doBrowser) {
  const want = arg('pages', '').split(',').filter(Boolean);
  const shard = /^(\d+)\/(\d+)$/.exec(arg('shard', '1/1')) || [0, 1, 1], si = +shard[1] - 1, sn = Math.max(1, +shard[2]);
  const pages = pagesFromCatalog(CAT).filter((p) => !want.length || want.some((w) => p.url.includes(w))).filter((_, i) => i % sn === si);
  if (!pages.length) incomplete.push({ rule: 'browser/no-pages', msg: `no pages to open${want.length ? ` for --pages=${want.join(',')}` : ''}` });
  else {
    const modes = arg('modes', 'clean,values,json').split(',');
    say(`browser: ${pages.length} pages × ${modes.length} modes (${modes.join(', ')})`);
    if (sn > 1) say(`shard ${si + 1}/${sn}`);
    const b = await runBrowser({ root: ROOT, pages, modes, jobs: +arg('jobs', 4), settle: +arg('settle', 2500), timeout: +arg('timeout', 60000), log: say });
    if (b.error) incomplete.push({ rule: 'browser/unavailable', msg: b.error });
    for (const f of b.findings) (f.level === 'incomplete' ? incomplete : findings).push(f);
    report.browser = { pages: pages.length, modes, runs: b.runs, skipped: b.skipped, slow: b.slow || [] };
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
writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 1));
const where = (f) => f.page ? `${f.page} [${f.mode}]` : `${f.file}${f.line ? ':' + f.line : ''}`;
const md = [`# Quality check — ${report.started}`, '',
  `Result: **${['PASS', 'FAIL', 'INCOMPLETE'][code]}** (exit ${code}) · ${report.seconds} s`, '',
  report.static ? `Static: ${report.static.js} JS files, ${report.static.html} pages, rules: ${report.static.rules.join(', ')}` : 'Static: not run',
  report.browser ? `Browser: ${report.browser.runs.length} runs (${report.browser.pages} pages × ${report.browser.modes.join(', ')}); skipped: ${report.browser.skipped.map((s) => `${s.page} — ${s.why}`).join('; ') || 'none'}; longer load limit: ${report.browser.slow.map((s) => `${s.page} ${s.ms / 1000} s — ${s.why}`).join('; ') || 'none'}` : 'Browser: not run', '',
  ...[['Incomplete', incomplete], ['Errors', errors], ['Warnings', warnings], ['Allowed (known, with a reason)', allowed]].flatMap(([h, l]) => (l.length ? [`## ${h} (${l.length})`, '', ...l.map((f) => `- \`${f.rule}\` ${where(f)} — ${f.msg}${f.why ? ` (*${f.why}*)` : ''}`), ''] : []))];
writeFileSync(join(OUT, 'report.md'), md.join('\n'));

for (const f of [...incomplete, ...errors]) say(`${f.level === 'error' ? 'ERROR' : 'INCOMPLETE'} ${f.rule} ${where(f)} — ${f.msg}`);
say(`${['PASS', 'FAIL', 'INCOMPLETE'][code]} — ${errors.length} error(s), ${warnings.length} warning(s), ${incomplete.length} incomplete, ${allowed.length} allowed · report: ${OUT.slice(ROOT.length + 1)}/report.md`);
process.exit(code);
