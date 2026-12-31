// Strony, których dotyczy zmiana (tools/quality.mjs, --changed): od strony po plikach, które wczytuje — skrypty, arkusze,
// importy (także import(), wątki i ścieżki w napisach), skrypty wpisane w stronę, strony w ramkach, dane JSON i importy bibliotek
// (vendor/) — do zmienionych plików.
//   changedFiles(root, ref) → pliki: ref '' — zmiany jeszcze niezapisane w gicie, a gdy ich nie ma, ostatni commit;
//     ref (commit, gałąź) — wszystko od niego do teraz, razem z niezapisanym; błąd gita — wyjątek
//   touched(root, pages, files) → { near: Map(adres strony → odległość od zmiany; 0 — sama strona), all: pliki, przez które
//     badane jest wszystko (nie wiadomo, kto ich używa), free: pliki bez wpływu na strony }
// Ścieżka złożona w kodzie (`./kinds/${id}.js`) znaczy każdy pasujący plik. Lepiej zbadać stronę za dużo niż za mało.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { tags } from '../shared/html.mjs';

export function changedFiles(root, ref = '') {
  const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] }).split('\0').filter(Boolean);
  const open = [...git('diff', '--name-only', '--no-renames', '-z', 'HEAD'), ...git('ls-files', '--others', '--exclude-standard', '-z')];
  const past = ref ? git('diff', '--name-only', '--no-renames', '-z', ref, 'HEAD', '--') : open.length ? [] : git('diff', '--name-only', '--no-renames', '-z', 'HEAD~1', 'HEAD', '--');
  return [...new Set([...open, ...past])].sort();
}

// numer wersji i spis stron wczytuje każda strona, a zmieniają się przy każdej poprawce: wersja nie wpływa na nic, spis — na
// stronę startową; słownik laboratorium wczytuje tylko ono
const ONLY = [[/^ui\/data\/versions\.js$/, () => []], [/^ui\/data\/catalog\.js$/, () => ['index.html']], [/^ui\/i18n\/pl\/(labs|tools)\/(.+)\.js$/, (m) => [`${m[1]}/${m[2]}.html`]]];
// bez wpływu na strony: opisy, próby i narzędzia wiersza poleceń, wpisy bloga w markdownie
const FREE = /(^|\/)[^/]+\.md$|^(docs|\.github|\.claude|blog\/(posts|en))\/|^tools\/(quality|blog|metrics|poligon|shared|atoms|film|img|lang|voice|wiki)\/|^pokazy\/[^/]+\/narzedzia\/|^tools\/[^/]+\.(mjs|json)$|^(robots\.txt|sitemap\.xml|LICENSE|\.gitignore|\.nojekyll)$/;
const SKIP = new Set(['.git', 'node_modules', 'out', '__pycache__']);
const EXT = String.raw`\.(?:m?js|css|json|wasm|bin|glb|png|jpe?g|webp|svg|mp3|ogg|wav|mp4|webm|woff2?|txt)`;

export function touched(root, pages, files) {
  const list = [], walk = (d) => { for (const n of readdirSync(join(root, d))) { if (SKIP.has(n)) continue; const p = d ? `${d}/${n}` : n; if (statSync(join(root, p)).isDirectory()) walk(p); else list.push(p); } }; walk('');
  const all = new Set([...list, ...files]), byName = new Map();   // usunięty plik też jest celem: strona, która go wczytuje, jest popsuta
  for (const f of all) { const n = posix.basename(f); (byName.get(n) || byName.set(n, []).get(n)).push(f); }
  const clean = (u) => u.replace(/[?#].*$/, '');
  // cel napisu ze ścieżką: względem pliku, od korzenia, a gdy to tylko koniec ścieżki — każdy plik, który się nim kończy
  const targets = (from, raw) => {
    if (/^(\w+:|\/\/)/.test(raw)) return [];
    if (raw[0] === '/' && !raw.includes('${')) { const f = posix.normalize(clean(raw).slice(1)); return all.has(f) ? [f] : []; }   // od ukośnika — tylko od korzenia
    if (raw.includes('${')) {
      const re = raw.split(/\$\{[^}]*\}/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*'), at = (s) => new RegExp('^' + s + '$'), base = posix.dirname(from);
      const rel = /^\.{1,2}\//.test(raw) ? at(posix.join(base, raw.replace(/\$\{[^}]*\}/g, '\u0001')).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\u0001/g, '[^/]*')) : new RegExp('(^|/)' + re.replace(/^\//, '') + '$');
      return [...all].filter((f) => rel.test(f));
    }
    const u = clean(raw), rel = posix.normalize(posix.join(posix.dirname(from), u)), abs = posix.normalize(u.replace(/^\//, ''));
    if (all.has(rel)) return [rel]; if (all.has(abs)) return [abs];
    if (/^\.{1,2}\//.test(u)) return ['labs', 'tools', 'editor'].map((d) => posix.normalize(posix.join(d, u))).filter((f) => all.has(f));   // skrypt klasyczny: ścieżka liczona od strony
    return (byName.get(posix.basename(u)) || []).filter((f) => f.endsWith('/' + abs));
  };
  const bare = (s) => s.replace(/(^|[^:\\'"`])\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '$1');   // bez komentarzy; co pierwsze: „sources/*.js” w komentarzu nie otwiera bloku
  const uses = new Map(), usesOf = (f) => {
    if (uses.has(f)) return uses.get(f);
    const out = new Set(); uses.set(f, out);
    if (!/\.(m?js|css|html|json)$/.test(f) || !existsSync(join(root, f))) return out;
    const src = readFileSync(join(root, f), 'utf8'), add = (u, page = false) => { for (const t of targets(f, u)) if (t !== f && t.endsWith('.html') === page) out.add(t); };
    // biblioteka: same importy (jej napisy ze ścieżkami to przykłady i nazwy, nie pliki strony)
    if (f.startsWith('vendor/')) { if (/js$/.test(f)) for (const m of src.matchAll(/\b(?:from|import)\s*\(?\s*(['"])([^'"\n]+)\1/g)) add(m[2]); return out; }
    const paths = (code) => { for (const m of code.matchAll(new RegExp(String.raw`(['"\`])((?:(?!\1)[^\\\n])*?${EXT}(?:[?#](?:(?!\1)[^\\\n])*)?)\1`, 'gi'))) add(m[2]); };
    if (f.endsWith('.html')) for (const t of tags(src)) {
      for (const u of String((t.attrs && t.attrs.srcset) || '').split(/,\s+|,(?=[^\s,]+\s)/)) { const p = u.trim().split(/\s+/)[0]; if (p) add(p); }   // warianty obrazu
      for (const k of ['src', 'href', 'poster', 'data']) { const u = t.attrs && t.attrs[k]; if (u && new RegExp(EXT + '([?#]|$)', 'i').test(u)) add(u); }
      const frame = t.name === 'iframe' ? t.attrs.src : t.name === 'object' ? t.attrs.data : ''; if (frame && /\.html([?#]|$)/i.test(frame)) add(frame, true);   // strona osadzona to część tej strony
      if (t.name === 'script' && t.text.trim()) paths(bare(t.text));   // skrypt wpisany w stronę
    }
    if (f.endsWith('.json')) paths(src);   // sceny i spisy: ścieżki zasobów w danych
    if (f.endsWith('.css')) for (const m of src.matchAll(/url\(\s*['"]?([^'")]+)|@import\s+['"]([^'"]+)/g)) add(m[1] || m[2]);
    if (/js$/.test(f)) {
      paths(bare(src));
    }
    return out;
  };
  const near = new Map(), free = [], whole = [], want = new Map();   // want: plik → strony, które bierze tylko on (ONLY)
  const real = files.filter((f) => { const o = ONLY.map(([re, to]) => [re.exec(f), to]).find(([m]) => m); if (o) { for (const p of o[1](o[0])) want.set(p, f); free.push(f); return false; } if (FREE.test(f)) { free.push(f); return false; } return true; });
  const hit = new Set(), goal = new Set(real);
  const fileOf = (url) => { const u = clean(url); return u === '' || u.endsWith('/') ? u + 'index.html' : all.has(u) || !all.has(u + '/index.html') ? u : u + '/index.html'; };   // adres katalogu — jego index.html
  for (const p of pages) {
    const page = fileOf(p.url), dist = new Map([[page, 0]]), queue = [page]; let best = want.has(page) ? 0 : Infinity;
    while (queue.length) { const f = queue.shift(), d = dist.get(f); if (goal.has(f)) { hit.add(f); best = Math.min(best, d); } if (ONLY.some(([re]) => re.test(f))) continue; for (const t of usesOf(f)) if (!dist.has(t)) { dist.set(t, d + 1); queue.push(t); } }
    if (best < Infinity) near.set(p.url, best);
  }
  // plik, do którego nie prowadzi żadna strona z listy: skrypt albo dane używane w sposób, którego tu nie widać — badane wszystko
  for (const f of real) if (!hit.has(f)) { if (/\.html$/.test(f)) free.push(f); else whole.push(f); }
  if (whole.length) for (const p of pages) if (!near.has(p.url)) near.set(p.url, 1e6);
  return { near, all: whole, free };
}
