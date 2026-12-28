// Git obu repozytoriów (GameLaboratory i poligonu Tornado.io) — tylko odczyt: pliki, ich wersje w historii, treść.
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const MAX = 1 << 30;
export const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: MAX });
export const gitBuf = (repo, args) => execFileSync('git', ['-C', repo, ...args], { maxBuffer: MAX });

/** Skrót commitu HEAD (7 znaków). */
export const head = (repo) => git(repo, ['rev-parse', '--short=7', 'HEAD']).trim();

/** Pliki w HEAD: Map ścieżka → blob (hash treści). */
export function tree(repo) {
  const out = new Map();
  for (const line of git(repo, ['ls-tree', '-r', '--full-tree', 'HEAD']).split('\n')) {
    const m = /^\d+ blob ([0-9a-f]{40})\t(.+)$/.exec(line);
    if (m) out.set(m[2], m[1]);
  }
  return out;
}

/** Historia wszystkich plików jednym wywołaniem: Map ścieżka → [{ c, t, blob }], od najnowszej wersji.
 *  blob null — plik w tym commicie usunięty. */
export function history(repo) {
  const out = new Map();
  let c = null, t = 0;
  const raw = git(repo, ['log', '--raw', '--no-abbrev', '--no-renames', '--format=@%H %ct']);
  for (const line of raw.split('\n')) {
    if (line.startsWith('@')) { const [h, ts] = line.slice(1).split(' '); c = h.slice(0, 7); t = +ts; continue; }
    const m = /^:\d+ \d+ [0-9a-f]{40} ([0-9a-f]{40}) (\w)\t(.+)$/.exec(line);
    if (!m) continue;
    const list = out.get(m[3]) || out.set(m[3], []).get(m[3]);
    list.push({ c, t, blob: m[2] === 'D' ? null : m[1] });
  }
  return out;
}

/** Treść wersji pliku (blob): bajty (kopia — także obrazy i dźwięki) albo tekst (porównania). */
export const catBuf = (repo, blob) => gitBuf(repo, ['cat-file', 'blob', blob]);
export const cat = (repo, blob) => catBuf(repo, blob).toString('utf8');

/** Blob pliku w podanym commicie (null — nie było go tam). */
export function blobAt(repo, commit, path) {
  try { return execFileSync('git', ['-C', repo, 'rev-parse', `${commit}:${path}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; }
}

/** Hash treści pliku z dysku liczony jak git (blob), bez zapisywania do repozytorium; null — brak pliku. Końce wierszy
 *  CRLF (Git na Windows): liczy sam git, z ustawieniami i atrybutami tej ścieżki — tak, jak plik trafiłby do repozytorium. */
export function workBlob(repo, path) {
  const p = join(repo, path);
  let st; try { st = statSync(p); } catch { return null; }
  if (!st.isFile()) return null;
  const buf = readFileSync(p);
  if (buf.includes('\r\n')) return git(repo, ['hash-object', '--', path]).trim();
  return createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
}

/** Tekst pliku z dysku tak, jak widzi go git (CRLF zamienione na LF, gdy git by je zamienił). */
export function workText(repo, path) {
  const buf = readFileSync(join(repo, path)), text = buf.toString('utf8');
  if (!buf.includes('\r\n')) return text;
  const raw = createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
  return raw === workBlob(repo, path) ? text : text.replace(/\r\n/g, '\n');
}
