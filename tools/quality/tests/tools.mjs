// Próby naprawionych błędów w narzędziach: ścieżki (tools/paths.mjs), kontrola jakości, poligon, blog i doktor modeli.
// Numery — zgłoszenia z AUDYT_POLIGONU.md. Na kodzie sprzed naprawy wykazują błąd (sprawdzone na 0.204.12, commit 6bf23e9).
// Narzędzia, które liczą swój katalog z położenia pliku, działają tu na małej kopii repozytorium w katalogu tymczasowym;
// zamiast Playwright — atrapa.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const caught = (fn) => { try { return { v: fn() }; } catch (e) { return { e }; } };
const put = (dir, files) => { for (const [f, s] of Object.entries(files)) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), s); } };

export default async function tests(env) {
  const { root, imp, THREE } = env;
  const temp = async (fn) => { const d = mkdtempSync(join(tmpdir(), 'gl-proby-')); try { return await fn(d); } finally { rmSync(d, { recursive: true, force: true }); } };
  const copyTools = (d, list) => { for (const f of list) if (existsSync(join(root, f))) { mkdirSync(dirname(join(d, f)), { recursive: true }); cpSync(join(root, f), join(d, f), { recursive: true }); } };
  const node = (args, cwd) => { const r = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', timeout: 60000 }); return { code: r.status, out: r.stdout + r.stderr }; };
  // sprawdzenie ścieżek na małym repozytorium
  const paths = (files) => temp((d) => { copyTools(d, ['tools/paths.mjs', 'tools/shared']); put(d, files); return node(['tools/paths.mjs', '--strict'], d); });
  const loads = (r) => r.out.split('\n').filter((l) => l.startsWith('ERROR')).map((l) => l.replace(/^ERROR\s+/, ''));
  // kontrola jakości na małym repozytorium, z atrapą Playwright, która nie startuje
  const quality = (args, files = {}) => temp((d) => {
    copyTools(d, ['tools/quality', 'tools/quality.mjs', 'tools/shared']); rmSync(join(d, 'tools/quality/tests/run.mjs'), { force: true });
    put(d, { 'ui/data/catalog.js': "window.GameLabCatalog = { labs: [{ file: 'labs/a.html' }], tools: [], scenes: [] };", 'labs/a.html': '<script src="../ui/shell/log.js"></script>', 'ui/shell/log.js': '', 'js/x.js': '', 'editor/js/x.js': '', 'node_modules/playwright/package.json': '{"main":"i.js"}', 'node_modules/playwright/i.js': "exports.chromium = { launch: () => { throw new Error('próba'); } };", ...files });
    const r = node(['tools/quality.mjs', '--no-history', '--out=out', ...args], d), f = join(d, 'out/report.json'); return { ...r, report: existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null };
  });
  // atrapa strony Playwright: evaluate(fn, arg) → answer(arg, strona)
  const fakeBrowser = (answer) => { const opened = { n: 0 }; const page = () => { const on = {}; const P = { on: (k, f) => { on[k] = f; }, emit: (k, x) => on[k] && on[k](x), goto: async () => {}, waitForFunction: async () => {}, waitForTimeout: async () => {}, addInitScript: async () => {}, evaluate: (fn, arg) => answer(arg, P, fn), route: async () => {}, close: async () => {} }; return P; };
    return { opened, newContext: async () => { opened.n++; return { newPage: async () => page(), addInitScript: async () => {}, route: async () => {}, close: async () => {}, on() {} }; } }; };
  // zegar 1000 razy szybszy (limity próby API to minuty)
  const fast = async (fn) => { const st = globalThis.setTimeout, now = Date.now, t0 = now(); globalThis.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / 1000, ...a); Date.now = () => t0 + (now() - t0) * 1000; try { return await fn((ms) => new Promise((ok) => st(ok, ms / 1000))); } finally { globalThis.setTimeout = st; Date.now = now; } };
  const probe = async (answer) => { const { probePage } = await imp('tools/quality/probe.mjs'), calls = []; const F = await fast((wait) => probePage({ browser: fakeBrowser((arg, P, fn) => { if (arg && arg.path) { calls.push(arg.argsSrc); return answer(calls.length, P, wait); } return Promise.resolve(fn.name === 'listMethods' ? ['XApi.go'] : false); }), base: '', url: 'labs/a.html', root, settle: 0 })); return { F, calls, rules: F.map((f) => f.rule) }; };
  const saves = async (n, bad, last = () => '') => { const { probeSaves } = await imp('tools/quality/saves.mjs'); let tried = 0; const F = await probeSaves({ browser: fakeBrowser(async (arg, P) => { if (typeof arg === 'number') return { parts: Array.from({ length: n }, (_, i) => ['worlds', 'w' + i]) }; if (arg && arg.path) { tried++; if (bad) P.emit('pageerror', new Error('bum')); return { ok: true, error: '' }; } return last(P); }), base: '', scene: 's' }); return { F, tried }; };

  return [
    { id: 'P-38', name: 'brak obrazu, filmu i tła w każdym formacie to błąd ładowania (też P-312)', async run(t) {
      const r = await paths({ 'labs/a.html': `<img src="brak.webp" alt=""><video src='brak.webm' poster=jest.png></video><img srcset="jest.png 1x, brak2.png 2x"><script src="only.js.map"></script><link rel="canonical" href="https://x/y.html"><a href="nie-ma.html">x</a>`, 'labs/jest.png': '', 'labs/only.js': '', 'ui/a.css': "a{background:url(brak.avif)} b{background:url('data:image/png;base64,x')} @import 'brak.css';" }), L = loads(r);
      for (const f of ['brak.webp', 'brak.webm', 'brak2.png', 'only.js.map', 'brak.avif', 'brak.css']) t.ok(L.some((l) => l.endsWith(f)), `${f}: ${L.some((l) => l.endsWith(f)) ? 'zgłoszony' : 'przeoczony'}`); t.ok(L.length === 6 && r.code === 1, `zgłoszeń ${L.length}, kod ${r.code}`);
    } },
    { id: 'P-310', name: 'komentarz i zwykły napis to nie ładowanie, prawdziwy import tak', async run(t) {
      let r = await paths({ 'labs/a.html': '<!-- <script src="a.js"></script> -->', 'js/a.js': "// import x from './b.js'\n/* import './c.js' */\nconst s = \"import y from './d.js'\", q = `<script src=\"./e.js\">`; const re = /import '.\\/f.js'/; const n = 4 / 2; export { s, q, re, n };" }); t.ok(!loads(r).length && r.code === 0, `zgłoszeń ${loads(r)}`);
      r = await paths({ 'js/a.js': "const r = 1 / 2; /* x */ import a from './a1.js'; import {\n  b, // komentarz\n} from './a2.js'; export * from './a3.js'; const m = () => import('./a4.js'); import './a5.js'; const t2 = `${await import('./a6.js')}`; import fs from 'node:fs';" }); t.ok(loads(r).length === 6, `importy: ${loads(r).map((l) => l.split(' ').pop())}`);
    } },
    { id: 'P-311', name: 'adresy strony liczą się od <base>', async run(t) {
      let r = await paths({ 'labs/a.html': '<base href="../assets/"><script src="good.js"></script>', 'assets/good.js': '' }); t.ok(!loads(r).length, `z base: ${loads(r)}`); r = await paths({ 'labs/a.html': '<base href="../assets/"><script src="good.js"></script>', 'labs/good.js': '' }); t.ok(loads(r).length === 1, 'plik tylko obok strony: zgłoszony');
    } },
    { id: 'P-313', name: 'wykluczenie docs/poligon nie obejmuje docs/poligonette.md', async run(t) {
      const bad = 'patrz `js/nie-ma.js`', r = await paths({ 'docs/plain.md': bad, 'docs/poligonette.md': bad, 'docs/poligon/forge.md': bad }), L = r.out.split('\n').filter((l) => /^missing docs/.test(l)); t.ok(L.length === 2 && L.some((l) => /poligonette/.test(l)), L.map((l) => l.slice(8, 40)).join('; '));
    } },
    { id: 'P-334', name: 'dziennik strony: pierwszy i od razu, w dowolnym cudzysłowie', async run(t) {
      const { RULES } = await imp('tools/quality/static.mjs'), R = RULES.find((x) => x.id === 'html/log-first'), n = (s) => R.check(s).length, rest = '<script src="a.js"></script>';
      t.ok(n(`<script defer src="ui/shell/log.js"></script>${rest}`) === 1, 'defer'); t.ok(n(`<script type="module" src="ui/shell/log.js"></script>${rest}`) === 1, 'moduł'); t.ok(n(`<script src='../ui/shell/log.js'></script>${rest}`) === 0, 'apostrofy'); t.ok(n(`${rest}<script src="ui/shell/log.js"></script>`) === 1, 'drugi'); t.ok(n(`<script type='application/ld+json'>{}</script><script src=ui/shell/log.js></script>`) === 0, 'dane i brak cudzysłowu');
    } },
    { id: 'P-40', name: 'składnia: skrypt klasyczny z await wypada, moduł przechodzi', async run(t) {
      const page = (a) => `<script src="../ui/shell/log.js"></script><script ${a} src="../js/w.js?v=1"></script>`, go = async (a) => { const r = await quality(['--static'], { 'labs/a.html': page(a), 'js/w.js': 'await Promise.resolve();' }); return r.report ? r.report.errors.filter((e) => e.rule === 'js/syntax').length : -1; };
      const c = await go(''), m = await go('type="module"'); t.ok(c === 1, `klasyczny: błędów składni ${c}`); t.ok(m === 0, `moduł: ${m}`);
    } },
    { id: 'P-142', name: 'kontrola jakości: zła fraza, część i czas to sprawdzenie niepełne (też P-143)', async run(t) {
      for (const [a, re] of [['--pages=labs/a,typo', /typo/], ['--shard=typo', /shard/], ['--shard=3/2', /shard/], ['--timeout=typo', /timeout/], ['--settle=-1', /settle/]]) { const r = await quality(['--browser', '--modes=clean', a]), L = r.report ? r.report.incomplete.filter((x) => x.rule === 'browser/bad-config') : []; t.ok(r.code === 2 && L.some((x) => re.test(x.msg)), `${a}: ${L.map((x) => x.msg)[0] || 'przyjęte'}`); }
      const ok = await quality(['--browser', '--modes=clean', '--pages=labs/a', '--shard=1/1']); t.ok(ok.report && !ok.report.incomplete.some((x) => x.rule === 'browser/bad-config'), 'dobre ustawienia przechodzą');
    } },
    { id: 'P-144', name: 'zła lista wyjątków jest zgłoszona, a raport powstaje', async run(t) {
      for (const [n, s] of [['obiekt', '{}'], ['zły JSON', '[{'], ['wpis bez powodu', '[{"rule":"js/syntax"}]']]) { const r = await quality(['--static'], { 'tools/quality/allow.json': s, 'js/w.js': 'const = 1;' }); t.ok(r.report && r.report.incomplete.some((x) => x.rule === 'quality/bad-config') && r.report.errors.length > 0, `${n}: ${r.report ? 'raport, niepełnych ' + r.report.incomplete.map((x) => x.rule) : 'bez raportu'}`); }
    } },
    { id: 'P-44', name: 'historia: naprawione jedno z dwóch miejsc i różne błędy HTTP są widoczne (też P-123, P-330)', async run(t) {
      const H = await imp('tools/quality/history.mjs'), f = { rule: 'a/b', level: 'error', file: 'x.js', line: 2, msg: 'źle' }, S = { static: true, pages: new Set(['p [clean]']) }, http = (m) => ({ rule: 'browser/http', level: 'error', page: 'p', mode: 'clean', msg: m });
      let r = H.updateHistory(H.loadHistory(null), { findings: [f, { ...f, line: 24 }, http('404 generated/scene1.json'), http('500 generated/scene2.json')], scope: S, at: '1' }); t.ok(r.classes.new.length === 3, `nowych ${r.classes.new.length}`);
      r = H.updateHistory(r.history, { findings: [f, http('500 generated/scene2.json')], scope: S, at: '2' }); const p = r.classes.persisting.find((x) => x.rule === 'a/b'); t.ok(p && p.was === 2 && p.count === 1, `miejsc ${p && p.was} → ${p && p.count}`); t.ok(r.classes.gone.length === 1 && /404/.test(r.classes.gone[0].msg), `zniknęło: ${r.classes.gone.map((x) => x.msg)}`);
      await temp((d) => { const p2 = join(d, 'h.json'), h = JSON.parse(JSON.stringify(r.history)); Object.assign(h.items, { broken: null, b2: 5, b3: { rule: 'x' } }); h.rules.zly = 'x'; writeFileSync(p2, JSON.stringify(h)); const L = H.loadHistory(p2), e = caught(() => H.updateHistory(L, { findings: [], scope: S, at: '3' })).e; t.ok(!e && Object.keys(L.items).length === 3, e ? e.message : `wpisów po odczycie ${Object.keys(L.items).length}`); });
    } },
    { id: 'P-39', name: 'próby zapisów: po limicie zgłoszeń koniec, z jawną niepełnością (też P-114)', async run(t) {
      const { F, tried } = await saves(12, true), E = F.filter((f) => f.level === 'error'); t.ok(E.length === 6 && tried === 6, `zgłoszeń ${E.length}, prób ${tried}`); t.ok(F.some((f) => f.level === 'incomplete' && /of 48/.test(f.msg)), F.filter((f) => f.level === 'incomplete').map((f) => f.msg)[0] || 'bez informacji o pominiętych'); const ok = await saves(3, false); t.ok(!ok.F.length && ok.tried === 12, `bez błędów: prób ${ok.tried}, zgłoszeń ${ok.F.length}`);
    } },
    { id: 'P-105', name: 'próby zapisów: wyjątek po wczytaniu dobrego zapisu jest zgłoszony', async run(t) {
      const { F } = await saves(1, false, (P) => { P.emit('pageerror', new Error('NaN w pętli')); return ''; }); t.ok(F.some((f) => f.rule === 'save/pageerror' && /NaN/.test(f.msg)), F.map((f) => f.msg)[0] || 'nic nie zgłoszono');
    } },
    { id: 'P-96', name: 'próby API: powolna awaria to awaria, utrata strony to nie zawieszenie (też P-97)', async run(t) {
      let r = await probe(async (n, P, wait) => { if (n === 1) { await wait(25000); P.emit('pageerror', new Error('po czasie')); return { threw: 'x is undefined', name: 'TypeError' }; } return { threw: 'zły argument', name: 'Error' }; }); t.ok(['api/internal-error', 'api/pageerror', 'api/slow'].every((x) => r.rules.includes(x)), `reguły: ${r.rules}`); t.ok(r.calls.length > 5, `sprawdzonych argumentów ${r.calls.length}`);
      r = await probe(async (n, P, wait) => { await wait(25000); throw new Error('Target closed'); }); t.ok(r.rules.includes('api/context-lost') && !r.rules.includes('api/hang'), `utrata po 25 s: ${r.rules}`); r = await probe(() => new Promise(() => {})); t.ok(r.rules.includes('api/hang'), `bez odpowiedzi: ${r.rules}`);
    } },
    { id: 'P-103', name: 'zawieszenie przypisane zapisowi tylko po bezbłędnym czystym starcie', async run(t) {
      const { runBrowser } = await imp('tools/quality/browser.mjs'), cwd = process.cwd();
      const go = (dirty) => temp(async (d) => {
        globalThis.__pw = { chromium: { launch: async () => ({ newContext: async () => { let first = true; const on = {}; return { addInitScript: async () => { first = false; }, close: async () => {}, newPage: async () => ({ on: (k, f) => { on[k] = f; }, addInitScript: async () => {}, goto: async () => { if (dirty && first) on.pageerror(new Error('start')); }, waitForFunction: async () => { if (!first) throw new Error('timeout'); }, waitForTimeout: async () => {}, evaluate: async () => ({ 'gameLab.a': '{"a":1}' }) }) }; }, close: async () => {}, process: () => null }) } };
        put(d, { 'node_modules/playwright/package.json': '{"main":"i.js"}', 'node_modules/playwright/i.js': 'module.exports = globalThis.__pw;' }); process.chdir(d); try { return (await runBrowser({ root: d, pages: [{ url: 'labs/a.html', lab: 'a' }], modes: ['clean', 'values'], jobs: 1, settle: 0, timeout: 5 })).findings.map((f) => f.rule); } finally { process.chdir(cwd); }
      });
      const a = await go(true), b = await go(false); t.ok(!a.includes('browser/hang') && a.includes('browser/load-timeout'), `start z błędem: ${a}`); t.ok(b.includes('browser/hang'), `start bez błędu: ${b}`);
    } },
    { id: 'P-20', name: 'poligon: koniec wiersza CRLF to nie zmiana, a prawdziwa zmiana tak', async run(t) {
      const G = await imp('tools/poligon/git.js'); await temp((d) => {
        const git = (...a) => execFileSync('git', ['-C', d, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); git('init', '-q'); git('config', 'core.autocrlf', 'true'); put(d, { 'a.js': 'raz\r\ndwa\r\n', 'b.js': 'raz\n' }); const sha = (s) => createHash('sha1').update(`blob ${Buffer.byteLength(s)}\0${s}`).digest('hex');
        t.ok(G.workBlob(d, 'a.js') === sha('raz\ndwa\n'), `ta sama treść: ${G.workBlob(d, 'a.js').slice(0, 7)} i ${sha('raz\ndwa\n').slice(0, 7)}`); t.ok(G.workBlob(d, 'b.js') === sha('raz\n'), 'plik z LF'); put(d, { 'a.js': 'raz\r\ntrzy\r\n' }); t.ok(G.workBlob(d, 'a.js') !== sha('raz\ndwa\n'), 'zmiana widoczna'); t.ok(G.workText && G.workText(d, 'a.js') === 'raz\ntrzy\n', 'łączenie dostaje tekst z LF');
      });
    } },
    { id: 'P-32', name: 'poligon: git, który się nie uruchomił, to błąd łączenia, nie „konflikty: null”', async run(t) {
      const { mergeResult } = await imp('tools/poligon/compare.js'), r = mergeResult && mergeResult(spawnSync('nie-ma-takiego-programu', [], { encoding: 'utf8' })); t.ok(r && r.conflicts === -1 && r.text === null && /ENOENT/.test(r.why), JSON.stringify(r)); t.ok(mergeResult && mergeResult({ status: 2, stdout: 'x', signal: null }).conflicts === 2 && mergeResult({ status: 255, stdout: '', stderr: 'zły plik', signal: null }).conflicts === -1 && mergeResult({ status: null, stdout: '', signal: 'SIGKILL' }).conflicts === -1, 'dwa konflikty, kod 255, przerwany');
    } },
    { id: 'P-93', name: 'blog: godzina wpisu to czas ścienny w Polsce także przy zmianie czasu', async run(t) {
      const { warsawOffset: W } = await imp('tools/blog/order.mjs'); for (const [d, h, o] of [['2026-03-29', '01:30', '+01:00'], ['2026-03-29', '03:00', '+02:00'], ['2026-10-25', '02:30', '+02:00'], ['2026-10-25', '03:00', '+01:00'], ['2026-07-01', '12:00', '+02:00'], ['2026-12-28', '23:59', '+01:00']]) t.ok(W(d, h) === o, `${d} ${h}: ${W(d, h)}`); t.ok(/no such time/.test((caught(() => W('2026-03-29', '02:30')).e || {}).message), 'godziny, której nie ma, nie przyjmuje');
    } },
    { id: 'P-94', name: 'blog: wpisy nie odpowiadają sobie w kółko, kolejność jest jedna', async run(t) {
      const { orderPosts: O } = await imp('tools/blog/order.mjs'), p = (slug, time, replyTo = null, date = '2026-01-02') => ({ slug, time, replyTo, date }), s = (l) => O(l).map((x) => x.slug).join(''); t.ok(/circle/.test((caught(() => O([p('g', '10:00', 'h'), p('h', '11:00', 'g')])).e || {}).message), 'g ↔ h odrzucone');
      const L = [p('a', '08:00', 'c'), p('b', '10:00'), p('c', '12:00'), p('d', '09:00', 'a'), p('e', '01:00', null, '2026-01-03')], w = s(L); t.ok(w === 'edacb', `kolejność ${w}`); t.ok(s(L.slice().reverse()) === w && s([L[2], L[4], L[0], L[3], L[1]]) === w, 'nie zależy od kolejności folderów');
    } },
    { id: 'P-13', name: 'doktor modeli: pusty wpis clashWith nie wycisza kolizji', async run(t) {
      const { examine } = await imp('tools/doctor/modeldoctor.js'), go = (w) => { const g = new THREE.Group(), C = [0, 0.5].map((x, i) => { const c = new THREE.Group(); c.name = ['wał', 'piasta'][i]; const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1, 4, 4, 4), new THREE.MeshStandardMaterial()); m.name = 'bryła' + i; if (!i && w) m.userData.clashWith = w; m.position.x = x; c.add(m); g.add(c); return c; }); return examine(g, { checks: ['clash'], components: C }).findings.map((f) => f.detail || ''); };
      const enters = (L) => L.filter((d) => /enters/.test(d)).length, n = enters(go(null)); t.ok(n > 0, `bez wyjątku: ${n}`); for (const w of [[''], ['  ']]) t.ok(enters(go(w)) === n && go(w).some((d) => /clashWith/.test(d)), `${JSON.stringify(w)}: kolizji ${enters(go(w))}, zły wpis ${go(w).some((d) => /clashWith/.test(d)) ? 'zgłoszony' : 'przemilczany'}`); t.ok(enters(go(['piasta'])) < n, 'dobry wyjątek działa');
    } },
    { id: 'N-322', name: 'kontrola jakości: sam tryb „mutate” najpierw otwiera stronę czysto i naprawdę psuje jej zapis', async run(t) {
      const fake = `const pg = () => ({ on() {}, goto: async () => {}, waitForFunction: async () => {}, waitForTimeout: async () => {}, addInitScript: async () => {}, route: async () => {}, close: async () => {}, evaluate: async () => ({ 'gameLab.a.v1': '{"x":1}' }) }); const ctx = () => ({ newPage: async () => pg(), addInitScript: async () => {}, route: async () => {}, close: async () => {}, on() {} }); exports.chromium = { launch: async () => ({ newContext: async () => ctx(), close: async () => {}, on() {}, isConnected: () => true, process: () => null }) };`;
      const r = await quality(['--browser', '--modes=mutate', '--settle=0'], { 'node_modules/playwright/i.js': fake }), b = r.report && r.report.browser; t.ok(b && b.runs.some((x) => x.mode === 'clean') && b.runs.some((x) => x.mode === 'mutate'), b ? `przebiegi: ${b.runs.map((x) => x.mode)}; pominięte: ${b.skipped.map((x) => x.why)}` : r.out.slice(-300));
    } },
    { id: 'N-323', name: 'próba API: karta ładowania, która nie znika, to strona nieotwarta, nie „brak metod” (też N-438)', async run(t) {
      const { probePage } = await imp('tools/quality/probe.mjs'), B = fakeBrowser(async (arg, P, fn) => (fn.name === 'listMethods' ? [] : null)), nc = B.newContext; B.newContext = async () => { const c = await nc(), np = c.newPage; c.newPage = async () => Object.assign(await np(), { waitForFunction: async () => { throw new Error('Timeout'); } }); return c; };
      const F = await fast(() => probePage({ browser: B, base: '', url: 'labs/a.html', root, settle: 0 })); t.ok(F.some((f) => f.rule === 'api/open-failed' && f.level === 'incomplete'), `zgłoszenia: ${F.map((f) => f.rule) || 'brak'}`);
      const a = await probe((n) => (n === 1 ? new Promise(() => {}) : Promise.resolve({ ok: true }))); t.ok(a.rules.includes('api/after-history') && !a.rules.includes('api/hang'), `zawiesza się tylko po wcześniejszych: ${a.rules}`); const b = await probe(() => new Promise(() => {})); t.ok(b.rules.includes('api/hang'), `zawiesza się zawsze: ${b.rules}`);
      const back = []; await fast(() => probePage({ browser: fakeBrowser(async (arg, P, fn) => (fn.name === 'listMethods' ? ['A.save', 'A.look'] : fn.name === 'storageNow' ? '{"a":"1"}' : (arg && arg.kept && back.push(arg.kept), arg && arg.path ? { ok: true } : false))), base: '', url: 'labs/a.html', root, settle: 0 })); t.ok(back.length === 2, `pamięć przywracana przed metodą: ${back.length} z 2`);
    } },
    { id: 'Q-race', name: 'dwie szybkie zmiany: edytor i strona gry też są sprawdzane, para argumentów z przykładów w docs', async run(t) {
      const { raceFits: F, callPairs: P } = await imp('tools/quality/race.mjs'); t.ok(F({ url: 'labs/a.html', lab: 'a' }) && F({ url: 'editor/index.html', lab: null }) && F({ url: 'play.html', lab: null }) && !F({ url: 'index.html', lab: null }), 'strony');
      t.ok(JSON.stringify(P(["{ seed: 3 }"])) === '["{ seed: 3 }","{ seed: 4 }"]' && P(["'a'", "'b'", "'c'"]).length === 2 && P(["'nazwa'"]) === null && P(['{ …}']) === null && P(["{ color: '#6d6a66' }"]) === null, 'pary: ' + JSON.stringify(P(['{ seed: 3 }'])));
    } },
    { id: 'Q-static', name: 'reguły progów smoothstep i zapisu PNG: próbki i zakres plików', async run(t) {
      const { RULES } = await imp('tools/quality/static.mjs'); for (const id of ['glsl/smoothstep-order', 'js/png-save']) { const R = RULES.find((x) => x.id === id); t.ok(R && R.samples.bad.every((s) => R.check(s).length) && !R.samples.good.some((s) => R.check(s).length), id); t.ok(R && R.applies('js/a/b.js') && !R.applies('tools/quality/static.mjs') && !R.applies('js/labs/shared/png.js') === (id === 'js/png-save'), id + ': pliki'); }
    } },
    { id: 'N-324', name: 'próba wycieku: lista otwierająca inną stronę to pominięcie z powodem, nie „ok”', async run(t) {
      const { probeLeak } = await imp('tools/quality/leak.mjs'), F = await probeLeak({ browser: fakeBrowser(async () => { throw new Error('Execution context was destroyed, most likely because of a navigation'); }), base: '', url: 'labs/a.html' }); t.ok(typeof F.skip === 'string' && !F.length, `wynik: ${F.skip || 'bez śladu'}`);
    } },
    { id: 'N-328', name: 'doktor: rozciągnięta tekstura w każdym kanale i materiale, szklana półka trzyma, ścianka małej butelki się liczy', async run(t) {
      const { examine } = await imp('tools/doctor/modeldoctor.js'), G = (...m) => { const g = new THREE.Group(); g.add(...m); g.updateMatrixWorld(true); return g; }, tex = (ch) => { const x = new THREE.Texture(); x.channel = ch; return x; }, geo = new THREE.PlaneGeometry(1, 1, 24, 24), uv = geo.attributes.uv, b = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { b[i * 2] = uv.getX(i) ** 5; b[i * 2 + 1] = uv.getY(i); } geo.setAttribute('uv1', new THREE.BufferAttribute(b, 2)); const find = (mat) => examine(G(new THREE.Mesh(geo, mat)), { checks: ['uvstretch'] }).findings.map((f) => f.detail);
      const M = (o) => new THREE.MeshStandardMaterial(o); t.ok(!find(M({ map: tex(0) })).length, 'dobry kanał: czysto'); t.ok(find(M({ map: tex(0), aoMap: tex(1) })).some((d) => /\[uv1\]/.test(d)), 'drugi kanał jednego materiału'); const n = geo.index.count / 2; geo.addGroup(0, n, 0); geo.addGroup(n, n, 1); t.ok(find([M({ map: tex(0) }), M({ map: tex(1) })]).some((d) => /\[uv1\]/.test(d)), 'drugi materiał'); t.ok(!find([M({ map: tex(0) }), M({})]).length, 'materiał bez tekstury się nie liczy');
      const box = (w, h, d, y, m) => { const x = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m || M({})); x.position.y = y; return x; }, glass = M({ transparent: true, opacity: 0.35 }), post = box(0.05, 1, 0.05, 0.5); post.position.x = 1.45; const r = examine(G(post, box(3, 0.008, 0.24, 1.004, glass), box(0.1, 0.1, 0.1, 1.058)), { checks: ['floating'] }).findings; t.ok(!r.length, `przedmiot na szklanej półce: ${r.map((f) => f.detail)[0] || 'stoi'}`);
      const P = [[0.001, 0.002], [0.035, 0.002], [0.035, 0.12], ...Array.from({ length: 9 }, (_, i) => [0.033, 0.12 - 0.0145 * i]), [0.001, 0.004]].map(([x, y]) => new THREE.Vector2(x, y)), jar = new THREE.Mesh(new THREE.LatheGeometry(P, 32), M({})), far = box(0.2, 0.2, 0.2, 0); far.position.set(6, 0, 0); const f2 = examine(G(jar, far), { checks: ['facing'] }).findings; t.ok(!f2.length, `butelka w dużym zestawie: ${f2.map((f) => f.detail)[0] || 'dobrze'}`);
    } },
    { id: 'N-385', name: 'blog: opublikowany wpis nie prowadzi do szkicu, data z kalendarza, jeden spis identyfikatorów (też N-386, N-387)', async run(t) {
      const post = (o) => `---\n${Object.entries({ title: o.slug, summary: 'x', ...o, slug: undefined }).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\ntekst\n`, blog = (posts) => temp((d) => { copyTools(d, ['tools/blog', 'ui/data/catalog.js']); put(d, Object.fromEntries(posts.map((p) => [`blog/posts/${p.slug}/pl.md`, post(p)]))); const r = node(['tools/blog/build.mjs'], d), f = (s) => (existsSync(join(d, `blog/${s}.html`)) ? readFileSync(join(d, `blog/${s}.html`), 'utf8') : ''); return { ...r, pages: Object.fromEntries(posts.map((p) => [p.slug, f(p.slug)])) }; });
      const r = await blog([{ slug: 'a-stary', date: '2026-01-01' }, { slug: 'b-szkic', date: '2026-01-02', draft: 'true' }, { slug: 'c-nowy', date: '2026-01-03', replyTo: 'b-szkic' }]); t.ok(r.code === 0 && r.pages['c-nowy'].includes('a-stary.html') && !r.pages['c-nowy'].includes('b-szkic.html') && !r.pages['a-stary'].includes('b-szkic.html') && r.pages['a-stary'].includes('c-nowy.html'), r.code ? r.out.slice(0, 200) : 'odnośniki do szkicu: ' + ['a-stary', 'c-nowy'].filter((k) => r.pages[k].includes('b-szkic.html')));
      for (const d of ['2026-02-30', '2026-13-01']) { const x = await blog([{ slug: 'a', date: d }]); t.ok(x.code !== 0 && /calendar/.test(x.out), `data ${d}: ${x.code ? 'odrzucona' : 'przyjęta'}`); }
      const { markdown } = await imp('tools/blog/markdown.mjs'), ids = [...markdown('> ## Wynik\n> tekst\n\n## Wynik\n\ntekst').html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); t.ok(ids.length === 2 && new Set(ids).size === 2, `identyfikatory: ${ids}`);
    } },
    { id: 'N-389', name: 'metryki: zmiany plików z polskimi znakami i spacją w nazwie', async run(t) {
      const { measure } = await imp('tools/metrics/measure.mjs'); await temp(async (d) => { const g = (...a) => execFileSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { stdio: 'pipe' }); g('init', '-q'); for (let i = 0; i < 3; i++) { put(d, { 'żółw łąka.js': `export const a = ${i};\n`, 'b.js': 'export const b = 1;\n' }); g('add', '-A'); g('commit', '-q', '-m', 'x' + i); } const r = await measure(d, {}), c = (n) => (r.files.find((f) => f.path === n) || {}).churn; t.ok(c('żółw łąka.js') === 3 && c('b.js') === 1, `zmiany: żółw łąka.js ${c('żółw łąka.js')} z 3, b.js ${c('b.js')} z 1`); });
    } },
    { id: 'N-448', name: 'doktor bada zmontowane stanowiska chemiczne i zwalnia modele przy ponownym badaniu (też N-327)', run(t) {
      const c = readFileSync(join(root, 'tools/doctor/sources/chem.js'), 'utf8'); t.ok(/buildChemSetup\(D\)/.test(c) && ['distill', 'reflux', 'burette', 'filter', 'tube'].every((k) => new RegExp(`^  ${k}: \\[`, 'm').test(c)), 'stanowiska: destylacja, chłodnica zwrotna, biureta, sączenie, rurka'); const G = JSON.parse(readFileSync(join(root, 'tools/doctor.golden.json'), 'utf8')), M = G.models || G; t.ok(Object.keys(M).filter((k) => k.startsWith('chem/setup-')).length === 5, 'wzorzec ma stanowiska');
    } },
  ];
}
