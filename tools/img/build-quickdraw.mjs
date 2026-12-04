#!/usr/bin/env node
// Laboratorium obrazów · dane z Quick, Draw! (Google, CC BY 4.0) → data/img/.
// Dla każdej kategorii pobiera tylko początek pliku numpy_bitmap (rysunki 28×28, 1 bajt na piksel): nagłówek .npy
// i pierwsze N rysunków, przez zapytanie o fragment pliku (HTTP Range). Rysunki pomniejsza do 16×16 (średnia z obszaru),
// przypisuje do 16 odcieni (0 = tło, 15 = kreska) i zapisuje jako jeden obrazek PNG na kategorię: siatka 50 kolumn,
// rysunek obok rysunku — w nich dokładnie to, z czego uczy się sieć.
// Uruchomienie (z katalogu repo):  node tools/img/build-quickdraw.mjs   (Node 22, bez zależności; dawniej Python)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pngIndexed, resizeBox } from './image-tools.mjs';

const N = 2000, SIZE = 16, LEVELS = 16, COLS = 50;
const URL = (n) => `https://storage.googleapis.com/quickdraw_dataset/full/numpy_bitmap/${encodeURIComponent(n)}.npy`;
const CATS = [['cat', 'kot'], ['house', 'dom'], ['tree', 'drzewo'], ['fish', 'ryba'], ['car', 'samochód'], ['sun', 'słońce'], ['flower', 'kwiat'],
  ['bicycle', 'rower'], ['apple', 'jabłko'], ['star', 'gwiazda'], ['skull', 'czaszka'], ['moon', 'księżyc']];
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'img');
const UA = 'GameLaboratory-img-lab (https://github.com/michalstankiewicz4-cell/GameLaboratory)';

async function fetchRange(url, a, b) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Range: `bytes=${a}-${b}` } });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}
async function firstDrawings(name, n) {
  const url = URL(name), head = await fetchRange(url, 0, 255);   // nagłówek .npy: magia, wersja, długość opisu, opis
  const v1 = head[6] === 1, hlen = v1 ? head.readUInt16LE(8) : head.readUInt32LE(8), off = (v1 ? 10 : 12) + hlen;
  const info = head.subarray(off - hlen, off).toString('latin1');
  if (!info.includes("'descr': '|u1'") || !info.includes('784')) throw new Error('unexpected .npy header: ' + info);
  const raw = await fetchRange(url, off, off + n * 784 - 1), out = [];
  for (let k = 0; k + 784 <= raw.length; k += 784) out.push(raw.subarray(k, k + 784));
  return out;
}
function to16(img28) {
  const a = resizeBox(img28, 28, 28, SIZE, SIZE), out = new Uint8Array(SIZE * SIZE);   // cienkie kreski dają odcienie
  for (let i = 0; i < a.length; i++) out[i] = Math.round(Math.min(1, (a[i] / 255) * 1.6) * (LEVELS - 1));   // pomniejszenie rozjaśnia kreski: wzmocnienie
  return out;
}

mkdirSync(OUT, { recursive: true });
const pal = [];
for (let i = 0; i < LEVELS; i++) { const v = Math.round(242 - (242 - 24) * i / (LEVELS - 1)); pal.push(v, v, v); }   // tło jasne (papier), kreska ciemna
const manifest = { source: 'Quick, Draw! (Google), CC BY 4.0', size: SIZE, levels: LEVELS, cols: COLS, per: N, categories: [] };
for (const [en, pl] of CATS) {
  const tiles = (await firstDrawings(en, N)).map(to16), rows = Math.ceil(tiles.length / COLS), W = COLS * SIZE, H = rows * SIZE, sheet = new Uint8Array(W * H);
  tiles.forEach((t, k) => { const r = Math.floor(k / COLS), c = k % COLS; for (let y = 0; y < SIZE; y++) sheet.set(t.subarray(y * SIZE, (y + 1) * SIZE), (r * SIZE + y) * W + c * SIZE); });
  const fn = en.replace(/ /g, '_') + '.png';
  writeFileSync(join(OUT, fn), pngIndexed(W, H, sheet, pal));
  manifest.categories.push({ file: fn, name: pl, quickdraw: en, count: tiles.length });
  console.log(`${pl.padEnd(10)} ${tiles.length} rysunków → ${fn}`);
}
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
