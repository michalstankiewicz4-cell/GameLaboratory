// Metryki kodu (tools/metrics.mjs) · pomiar folderu: GameLaboratory albo gra zbudowana na silniku (dowolny folder ze
// skryptami JS). Bez zależności — do użycia także z własnych narzędzi gry:
//   import { measure } from '<GameLaboratory>/tools/metrics/measure.mjs';
//   const m = measure('/ścieżka/do/gry', { skip: ['vendor'], since: '6 months ago' });
//
//   measure(root, { skip?, since?, dupLines? }) → {
//     root, files: [{ path, kind: 'js' | 'html' | 'css', lines, code, comment, blank, functions, cc, maxCc, fanOut,
//                     fanIn, churn, dupLines }],
//     functions: [{ path, name, line, end, length, cc, depth, params }],
//     duplicates: [{ lines, places: [{ path, line }] }], churn: { ok, since, commits }, totals }
//   skip — nazwy folderów pominiętych (zawsze: .git, node_modules, vendor, out, __pycache__)
//   since — okres zmian z gita (churn: ile commitów dotknęło pliku); brak gita — churn 0 i uwaga w wyniku
//   dupLines — długość powtórzonego fragmentu w znaczących wierszach (domyślnie 6)
// fanOut — ile plików projektu importuje plik; fanIn — ile plików projektu (moduły i strony HTML przez <script src>)
// używa pliku. Hotspot = churn × suma złożoności funkcji pliku (często zmieniany i złożony — tam najczęściej są błędy).
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname, normalize, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { scanFile } from './scan.mjs';

export const ALWAYS_SKIP = ['.git', 'node_modules', 'vendor', 'out', '__pycache__'];
const posix = (p) => p.split(sep).join('/');

function walk(root, skip, dir = root, out = []) {
  for (const n of readdirSync(dir)) {
    if (skip.has(n)) continue;
    const p = join(dir, n), st = statSync(p);
    if (st.isDirectory()) walk(root, skip, p, out);
    else if (/\.(m?js|html|css)$/.test(n) && st.size < 4e6) out.push(posix(relative(root, p)));
  }
  return out;
}

// zmiany z gita: ile commitów w okresie dotknęło każdego pliku (ścieżki względem root)
function churnOf(root, since) {
  const r = spawnSync('git', ['-C', root, 'log', `--since=${since}`, '--format=%x01', '-z', '--name-only', '--relative', '--no-renames', '--', '.'], { encoding: 'utf8', maxBuffer: 256 << 20 });
  if (r.status !== 0) return { ok: false, why: String(r.stderr || 'git not available').trim().split('\n')[0], map: new Map(), commits: 0 };
  const map = new Map(); let commits = 0;
  // -z: nazwy bez cudzysłowów i kodów (polskie znaki, spacje), każda zakończona bajtem zero; \x01 — początek commita
  for (const block of r.stdout.split('\x01')) {
    const files = block.split('\0').map((x) => x.replace(/^\n+/, '')).filter(Boolean);
    if (!files.length) continue;
    commits++;
    for (const f of new Set(files)) map.set(f, (map.get(f) || 0) + 1);
  }
  return { ok: true, map, commits };
}

// powtórzone fragmenty: okna `W` kolejnych znaczących wierszy (bez wcięć, nie krótsze niż 12 znaków, bez samych klamer
// i importów) z tym samym skrótem w różnych miejscach
function duplicates(texts, W) {
  const seen = new Map();   // skrót → [{ path, line }]
  const sig = new Map();    // path → [{ line, text }]
  for (const [path, src] of texts) {
    const rows = [];
    src.split('\n').forEach((l, i) => {
      const s = l.trim().replace(/\s+/g, ' ');
      if (s.length < 12 || /^(import |export \{|\/\/|\*|\/\*)/.test(s) || /^[\]})([{;,]+$/.test(s)) return;
      rows.push({ line: i + 1, text: s });
    });
    sig.set(path, rows);
    for (let k = 0; k + W <= rows.length; k++) {
      const h = createHash('sha1').update(rows.slice(k, k + W).map((r) => r.text).join('\n')).digest('base64');
      (seen.get(h) || seen.set(h, []).get(h)).push({ path, line: rows[k].line, k });
    }
  }
  const dup = new Map();   // path → Set(wiersze w powtórzeniach)
  const blocks = [];
  for (const places of seen.values()) {
    if (places.length < 2) continue;
    for (const p of places) {
      const rows = sig.get(p.path), s = dup.get(p.path) || dup.set(p.path, new Set()).get(p.path);
      for (let q = p.k; q < p.k + W; q++) s.add(rows[q].line);
    }
    blocks.push(places);
  }
  // przykłady: najczęstsze, bez okien nachodzących na już pokazane
  blocks.sort((a, b) => b.length - a.length);
  const shown = [], near = (p) => shown.some((b) => b.places.some((q) => q.path === p.path && Math.abs(q.line - p.line) < W * 2));
  for (const places of blocks) {
    if (shown.length >= 25) break;
    if (places.some(near)) continue;
    shown.push({ lines: W, places: places.slice(0, 8).map(({ path, line }) => ({ path, line })), count: places.length });
  }
  return { dup, shown };
}

export function measure(root, { skip = [], since = '6 months ago', dupLines = 6 } = {}) {
  if (!existsSync(root) || !statSync(root).isDirectory()) throw new Error(`not a folder: ${root}`);
  const S = new Set([...ALWAYS_SKIP, ...skip]);
  const paths = walk(root, S).sort();
  const texts = new Map(paths.map((p) => [p, readFileSync(join(root, p), 'utf8')]));
  const files = [], functions = [], deps = new Map();   // path → Set(ścieżek, które importuje)
  const resolve = (from, spec) => {
    if (!/^\.{1,2}\//.test(spec) && !spec.startsWith('/')) return null;   // pakiety i adresy — spoza projektu
    const p = posix(normalize(spec.startsWith('/') ? spec.slice(1) : join(dirname(from), spec)));
    return texts.has(p) ? p : null;
  };
  for (const path of paths) {
    const src = texts.get(path), kind = path.endsWith('.html') ? 'html' : path.endsWith('.css') ? 'css' : 'js';
    const f = { path, kind, lines: src.split('\n').length, code: 0, comment: 0, blank: 0, functions: 0, cc: 0, maxCc: 0, fanOut: 0, fanIn: 0, churn: 0, dupLines: 0 };
    if (kind === 'js') {
      let r;
      try { r = scanFile(src); } catch (e) { f.error = e.message; files.push(f); continue; }
      Object.assign(f, { code: r.code, comment: r.comment, blank: r.blank, functions: r.functions.length });
      f.cc = r.functions.reduce((s, x) => s + x.cc, 0) + r.module.cc - 1;
      f.maxCc = r.functions.reduce((m, x) => Math.max(m, x.cc), r.module.cc);
      for (const fn of r.functions) functions.push({ path, ...fn });
      deps.set(path, new Set(r.imports.map((s) => resolve(path, s)).filter(Boolean)));
    } else {
      f.blank = src.split('\n').filter((x) => !x.trim()).length; f.code = f.lines - f.blank;
      if (kind === 'html') deps.set(path, new Set([...src.matchAll(/<script\b[^>]*\bsrc=["']([^"'?#]+)/g)].map((m) => resolve(path, m[1].startsWith('.') || m[1].startsWith('/') ? m[1] : './' + m[1])).filter(Boolean)));
    }
    files.push(f);
  }
  const byPath = new Map(files.map((f) => [f.path, f]));
  for (const [path, set] of deps) { byPath.get(path).fanOut = set.size; for (const d of set) byPath.get(d).fanIn++; }
  const ch = churnOf(root, since);
  for (const f of files) f.churn = ch.map.get(f.path) || 0;
  const { dup, shown } = duplicates([...texts].filter(([p]) => p.endsWith('js')), dupLines);
  for (const [p, s] of dup) byPath.get(p).dupLines = s.size;
  const js = files.filter((f) => f.kind === 'js');
  const sum = (l, k) => l.reduce((s, x) => s + (x[k] || 0), 0);
  const totals = {
    files: files.length, js: js.length, html: files.filter((f) => f.kind === 'html').length, css: files.filter((f) => f.kind === 'css').length,
    lines: sum(files, 'lines'), jsCode: sum(js, 'code'), jsComment: sum(js, 'comment'), functions: functions.length,
    ccMedian: median(functions.map((x) => x.cc)), lengthMedian: median(functions.map((x) => x.length)),
    over15: functions.filter((x) => x.cc > 15).length, over50: functions.filter((x) => x.cc > 50).length, long80: functions.filter((x) => x.length > 80).length,
    dupLines: sum(js, 'dupLines'), dupShare: sum(js, 'code') ? sum(js, 'dupLines') / sum(js, 'code') : 0,
    errors: files.filter((f) => f.error).length,
  };
  return { root, files, functions, duplicates: shown, churn: { ok: ch.ok, why: ch.why || null, since, commits: ch.commits }, totals };
}
function median(a) { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; }
