// Mapa ścieżek poligon → GameLaboratory i lista pomijanych (z tools/poligon/copies.json).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const MANIFEST = fileURLToPath(new URL('./copies.json', import.meta.url));

export function loadManifest() {
  const m = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  for (const k of ['skip', 'prefixes']) if (!Array.isArray(m[k])) throw new Error(`copies.json: ${k} — lista`);
  for (const k of ['files', 'adapted', 'bases']) if (!m[k] || typeof m[k] !== 'object' || Array.isArray(m[k])) throw new Error(`copies.json: ${k} — obiekt`);
  return m;
}

/** Zapis z kluczami baz w stałej kolejności (mniejsze różnice w git). */
export function saveManifest(m) {
  const bases = {};
  for (const k of Object.keys(m.bases).sort()) bases[k] = m.bases[k];
  writeFileSync(MANIFEST, JSON.stringify({ ...m, bases }, null, 2) + '\n');
}

/** Czy plik poligonu pominąć (kod gry, pliki współpracy, własne rejestry poligonu). Wpis z „/” na końcu — cały folder. */
export const skipped = (m, p) => m.skip.some((s) => { const [a, b] = s.split('*'); return b !== undefined ? p.startsWith(a) && p.endsWith(b) : s.endsWith('/') ? p.startsWith(s) : p === s; });   // folder/, plik albo folder/*.py (rozszerzenie w folderze i niżej)

/** Ścieżka w GameLaboratory dla pliku poligonu: { gl, kind } — kind 'file' (kopia) albo 'adapted' (przerobiony,
 *  tylko do porównania). Kolejność: pojedyncze pliki, przerobione, przedrostki (pierwszy, który ma plik w GL),
 *  ta sama ścieżka. exists — czy plik jest w GL (funkcja). */
export function mapPath(m, p, exists) {
  if (Object.hasOwn(m.files, p)) return { gl: m.files[p], kind: 'file' };
  if (Object.hasOwn(m.adapted, p)) return { gl: m.adapted[p], kind: 'adapted' };
  let first = null;
  for (const [a, b] of m.prefixes) {
    if (!p.startsWith(a)) continue;
    const gl = b + p.slice(a.length);
    if (exists(gl)) return { gl, kind: 'file' };
    first ??= gl;
  }
  if (exists(p)) return { gl: p, kind: 'file' };
  return { gl: first ?? p, kind: 'file' };   // nowy plik: tam, gdzie wskazuje pierwszy pasujący przedrostek
}
