#!/usr/bin/env node
// Laboratorium obrazów · dane w kolorze 64×40 × 256 kolorów z CIFAR-10 → data/img-color/.
// CIFAR-10 (Krizhevsky 2009): 60 000 zdjęć 32×32 w 10 kategoriach. Każde zdjęcie: środkowy pas 32×20 (wiersze 6–25;
// obrazek ma proporcje 64:40), powiększenie ×2 do 64×40 (dwusześcienne), każdy piksel — najbliższy z 256 kolorów
// wspólnej palety (bez ditheringu). Paleta: median cut z próbki zdjęć wszystkich kategorii (jedna na zbiór, jak tryb
// 256 kolorów w starych kartach graficznych). Zapis: jeden PNG z paletą na kategorię, siatka 25 kolumn.
// Źródło: kopia CIFAR-10 jako JPEG w github.com/YoongiKim/CIFAR-10-images (train/<kategoria>/NNNN.jpg). JPEG dekoduje
// Chromium z Playwright (jak w kontroli jakości), reszta w Node — bez zależności poza Playwright (dawniej Python + pillow).
//   git clone --depth 1 https://github.com/YoongiKim/CIFAR-10-images /tmp/cifar
//   node tools/img/build-cifar.mjs /tmp/cifar
import { mkdirSync, writeFileSync, readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, PLAYWRIGHT_HINT } from '../shared/headless.mjs';
import { pngIndexed, resizeBicubic, medianCut, nearest } from './image-tools.mjs';

const PER = 600, W = 64, H = 40, COLS = 25;
const CATS = [['airplane', 'samolot'], ['automobile', 'samochód'], ['bird', 'ptak'], ['cat', 'kot'], ['deer', 'jeleń'], ['dog', 'pies'], ['frog', 'żaba'],
  ['horse', 'koń'], ['ship', 'statek'], ['truck', 'ciężarówka']];
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'img-color');
const src = process.argv[2] || '/tmp/cifar';

const pw = loadPlaywright(); if (!pw) { console.error(PLAYWRIGHT_HINT); process.exit(2); }
const browser = await pw.chromium.launch(), page = await browser.newPage();
// JPEG → piksele RGB 32×32 (dekoder przeglądarki)
async function decode(buf) {
  const rgba = await page.evaluate(async (b64) => {
    const bmp = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b64)).blob());
    const c = new OffscreenCanvas(bmp.width, bmp.height), x = c.getContext('2d'); x.drawImage(bmp, 0, 0);
    return Array.from(x.getImageData(0, 0, bmp.width, bmp.height).data);
  }, buf.toString('base64'));
  const rgb = new Float32Array(32 * 32 * 3); for (let i = 0; i < 1024; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = rgba[i * 4 + c];
  return rgb;
}
const prep = (rgb) => resizeBicubic(rgb.subarray(6 * 32 * 3, 26 * 32 * 3), 32, 20, W, H);   // 32×20 → 64×40

mkdirSync(OUT, { recursive: true });
const imgs = {};
for (const [en] of CATS) {
  const d = join(src, 'train', en), files = readdirSync(d).filter((f) => f.endsWith('.jpg')).sort().slice(0, PER);
  imgs[en] = []; for (const f of files) imgs[en].push(prep(await decode(readFileSync(join(d, f)))));
  console.log(en, imgs[en].length);
}
await browser.close();
// paleta: median cut z po 200 zdjęć każdej kategorii
const sample = CATS.flatMap(([en]) => imgs[en].slice(0, 200)), all = new Float32Array(sample.length * W * H * 3);
sample.forEach((im, k) => all.set(im, k * W * H * 3));
const pal = medianCut(all, 256);
const cats = [];
for (const [en, pl] of CATS) {
  const rows = Math.ceil(imgs[en].length / COLS), SW = COLS * W, SH = rows * H, sheet = new Float32Array(SW * SH * 3);
  imgs[en].forEach((im, k) => { const r = Math.floor(k / COLS), c = k % COLS; for (let y = 0; y < H; y++) sheet.set(im.subarray(y * W * 3, (y + 1) * W * 3), ((r * H + y) * SW + c * W) * 3); });
  writeFileSync(join(OUT, en + '.png'), pngIndexed(SW, SH, nearest(sheet, pal), pal.flat()));
  cats.push({ file: en + '.png', name: pl, cifar: en, count: imgs[en].length });
}
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify({ source: 'CIFAR-10 (Krizhevsky 2009)', w: W, h: H, colors: 256, cols: COLS, per: PER, palette: pal, categories: cats }));
