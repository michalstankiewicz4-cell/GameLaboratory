// Wiki GameLaboratory — budowa danych i miniatur (opis: docs/tools/wiki.md).
//   node tools/wiki/build.mjs              — wpisy z silnika (tools/wiki/collect.js) + teksty (tools/wiki/articles.js)
//                                            → wiki/data/wiki.js; miniatury, których jeszcze nie ma → assets/wiki/
//   --shots=none | missing (domyślnie) | all — które miniatury robić; --only=models,labs — tylko te kategorie;
//   --ids=model/sea/orzel,… — tylko te wpisy (miniatury od nowa)
// Własny serwer plików (katalog repozytorium) i Chromium z Playwright (SwiftShader — wolno, ale bez karty graficznej).
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { fileFor } from '../shared/headless.mjs';
import { CATS, FILTERS, PRESET_TEXT, KITS, TECH } from './articles.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.split('=')[1] : d; };
const SHOTS = arg('shots', 'missing'), ONLY = (arg('only', '') || '').split(',').filter(Boolean), IDS = (arg('ids', '') || '').split(',').filter(Boolean);
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const thumbFile = (id) => `assets/wiki/${slug(id)}.webp`;

// serwer plików
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.bin': 'application/octet-stream' };
const server = http.createServer((req, res) => {
  const f = fileFor(ROOT, req.url);   // zły zapis „%” — 400, poza repozytorium — 404 (tools/shared/headless.mjs)
  if (f === null) { res.writeHead(400); res.end(); return; }
  if (!f || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const BASE = `http://127.0.0.1:${server.address().port}/`;

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 700, height: 460 } }); page.setDefaultTimeout(240000);
page.on('pageerror', (e) => console.log('  page error:', e.message.slice(0, 200)));
await page.goto(BASE + 'tools/wiki/collect.html');
await page.waitForFunction(() => window.__wikiReady);
const { entries } = await page.evaluate(() => window.__wikiCollect());

/* ---------------- teksty ręczne ---------------- */
const byId = new Map(entries.map((e) => [e.id, e]));
for (const e of entries) {
  if (e.cat === 'filters') {
    const k = e.id.replace('filter/', '').replace('preset-', '');
    if (e.group === 'presets' && PRESET_TEXT[k]) [e.text, e.textPl] = PRESET_TEXT[k];
    if (e.group === 'filters' && FILTERS[k]) [e.name, e.namePl, e.text, e.textPl] = FILTERS[k];
  }
}
for (const [k, [text, textPl, labs = [], techs = []]] of Object.entries(KITS)) {
  const id = 'kit/' + slug(k); let e = byId.get(id);
  if (!e) { e = { id, cat: 'kits', group: 'kits', name: k, namePl: k, lab: labs[0] || '', labs: [], links: [], shot: labs[0] ? { kind: 'ref', id: 'lab/' + slug(labs[0]) } : null }; entries.push(e); byId.set(id, e); }
  e.text = text; e.textPl = textPl;
  e.labs = [...new Set([...(e.labs || []), ...labs])];
  e.links = [...new Set([...(e.links || []), ...labs.map((f) => 'lab/' + slug(f)), ...techs.map((t) => 'tech/' + t)])];
  if (!e.lab && e.labs.length) e.lab = e.labs[0];
}
for (const e of entries) if (e.cat === 'kits' && !e.text) { e.text = `A kit of GameLaboratory, used by ${e.labs.length} lab(s).`; e.textPl = `Kit GameLaboratory, używany przez laboratoria: ${e.labs.length}.`; }
for (const t of TECH) { const e = { id: 'tech/' + t.id, cat: 'tech', group: 'tech', name: t.name, namePl: t.namePl, text: t.text, textPl: t.textPl, lab: t.lab, links: t.links, shot: t.thumb ? { kind: 'ref', id: t.thumb } : null }; entries.push(e); byId.set(e.id, e); }
// kit laboratorium → link z laboratorium do kitu
for (const e of entries) if (e.cat === 'labs' && e.kit) e.links = [...(e.links || []), ...(String(e.kit).match(/\b[A-Z][A-Za-z]*Kit\b/g) || []).map((k) => 'kit/' + slug(k))];

/* ---------------- powiązania: tylko istniejące, wstecz (co tu linkuje), laboratorium ---------------- */
const labIdOf = (file) => { if (!file) return null; const f = file.split('?')[0]; for (const p of ['lab/', 'tool/']) if (byId.has(p + slug(f))) return p + slug(f); return null; };
const missing = new Set();
for (const e of entries) {
  e.links = [...new Set((e.links || []).filter((l) => (l.startsWith('cat/') || byId.has(l) ? true : (missing.add(l), false))))].filter((l) => l !== e.id);
  const li = labIdOf(e.lab); if (li && li !== e.id) e.labId = li;
}
const back = new Map();
for (const e of entries) for (const l of [...e.links, ...(e.labId ? [e.labId] : [])]) { if (!back.has(l)) back.set(l, new Set()); back.get(l).add(e.id); }
for (const e of entries) e.back = [...(back.get(e.id) || [])].filter((x) => !(e.links || []).includes(x));
if (missing.size) console.log('links to nothing (dropped):', [...missing].join(', '));

/* ---------------- miniatury ---------------- */
const want = (e) => e.shot && (!ONLY.length || ONLY.includes(e.cat)) && (!IDS.length || IDS.includes(e.id));
const need = (e) => want(e) && e.shot.kind !== 'ref' && (IDS.length || SHOTS === 'all' || (SHOTS === 'missing' && !existsSync(join(ROOT, thumbFile(e.id)))));
const save = (id, dataUrl) => { writeFileSync(join(ROOT, thumbFile(id)), Buffer.from(dataUrl.split(',')[1], 'base64')); };
// obraz (PNG ze zrzutu albo plik) → WebP 320 × 200 przez canvas strony zbierania
const toThumb = (b64, type = 'image/png') => page.evaluate(async ([b, t]) => {
  const img = new Image(); img.src = `data:${t};base64,${b}`; await img.decode();
  const c = document.createElement('canvas'); c.width = 320; c.height = 200; const g = c.getContext('2d');
  const s = Math.max(320 / img.width, 200 / img.height), w = img.width * s, h = img.height * s; g.drawImage(img, (320 - w) / 2, (200 - h) / 2, w, h);
  return c.toDataURL('image/webp', 0.82);
}, [b64, type]);
if (SHOTS !== 'none') {
  const todo = entries.filter(need);
  console.log(`thumbnails to make: ${todo.length}`);
  let n = 0;
  // 1) silnik na scenie bazowej (jedna strona)
  for (const e of todo.filter((x) => !['page', 'image', 'lab'].includes(x.shot.kind))) {
    const t0 = Date.now();
    try { save(e.id, await page.evaluate((s) => window.__wikiThumbs.shot(s), e.shot)); console.log(`  ${++n}/${todo.length} ${e.id} ${Date.now() - t0} ms`); }
    catch (err) { console.log(`  ${++n}/${todo.length} ${e.id} FAILED: ${String(err.message).slice(0, 160)}`); }
  }
  // 2) obrazy scen
  for (const e of todo.filter((x) => x.shot.kind === 'image')) {
    try { const f = join(ROOT, e.shot.src); save(e.id, await toThumb(readFileSync(f).toString('base64'), extname(f) === '.png' ? 'image/png' : 'image/jpeg')); console.log(`  ${++n}/${todo.length} ${e.id}`); }
    catch (err) { console.log(`  ${++n}/${todo.length} ${e.id} FAILED: ${err.message}`); }
  }
  // 3) strony laboratoriów i narzędzi (widok 3D, bez paneli) i ujęcia z API laboratorium (efekty)
  const lp = await browser.newPage({ viewport: { width: 1280, height: 800 } }); lp.setDefaultTimeout(240000);
  const shootPage = async () => {
    const r = await lp.evaluate(() => { const c = document.querySelector('#view canvas, #view, canvas'); if (!c) return null; const b = c.getBoundingClientRect(), x = Math.max(0, b.x), y = Math.max(0, b.y), w = Math.min(innerWidth, b.right) - x, h = Math.min(innerHeight, b.bottom) - y; return w > 200 && h > 150 ? { x, y, width: w, height: h } : null; });   // w oknie (strona przewijana: kawałek widoku)
    return (await lp.screenshot(r ? { clip: r } : {})).toString('base64');
  };
  const open = async (file) => {
    await lp.goto(BASE + file, { waitUntil: 'load' });
    await lp.waitForFunction(() => { const l = document.querySelector('.labLoad'); return !l || getComputedStyle(l).display === 'none' || l.hidden || l.classList.contains('done') || getComputedStyle(l).opacity === '0'; }, null, { timeout: 120000 }).catch(() => {});
    await lp.waitForTimeout(4000);
  };
  for (const e of todo.filter((x) => x.shot.kind === 'page')) {
    try { await open(e.shot.file); save(e.id, await toThumb(await shootPage())); console.log(`  ${++n}/${todo.length} ${e.id}`); }
    catch (err) { console.log(`  ${++n}/${todo.length} ${e.id} FAILED: ${String(err.message).slice(0, 160)}`); }
  }
  let opened = '';
  for (const e of todo.filter((x) => x.shot.kind === 'lab').sort((a, b) => a.shot.file.localeCompare(b.shot.file))) {
    try {
      if (opened !== e.shot.file) { await open(e.shot.file); opened = e.shot.file; }
      await lp.evaluate((js) => (0, eval)(js), e.shot.js); await lp.waitForTimeout(e.shot.wait || 1000);
      save(e.id, await toThumb(await shootPage())); console.log(`  ${++n}/${todo.length} ${e.id}`);
    } catch (err) { console.log(`  ${++n}/${todo.length} ${e.id} FAILED: ${String(err.message).slice(0, 160)}`); }
  }
}
// miniatura: własna, a gdy jej nie ma — wpisu, na który wskazuje (ref)
for (const e of entries) if (existsSync(join(ROOT, thumbFile(e.id)))) e.thumb = thumbFile(e.id);
for (const e of entries) if (!e.thumb && e.shot && e.shot.kind === 'ref') { const r = byId.get(e.shot.id); if (r && r.thumb) e.thumb = r.thumb; }
for (const e of entries) delete e.shot;

/* ---------------- zapis ---------------- */
const order = Object.keys(CATS);
entries.sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat) || String(a.group || '').localeCompare(String(b.group || '')) || a.name.localeCompare(b.name));
const cats = Object.fromEntries(order.map((k) => [k, { name: CATS[k][0], namePl: CATS[k][1], text: CATS[k][2], textPl: CATS[k][3], icon: CATS[k][4], count: entries.filter((e) => e.cat === k).length }]));
const catalog = await page.evaluate(() => window.GameLabCatalog);
const groups = { ...Object.fromEntries(Object.entries((await page.evaluate(() => import('../../js/scene/prefabs.js').then((m) => m.FAMILIES)))).map(([k, v]) => [k, [v.label, v.labelPl]])),
  ...Object.fromEntries(Object.entries(catalog.cats).map(([k, v]) => [k, [v.name, v.namePl]])) };
const data = { built: new Date().toISOString().slice(0, 10), cats, groups, entries };
writeFileSync(join(ROOT, 'wiki/data/wiki.js'), `// Dane wiki GameLaboratory — plik generowany: node tools/wiki/build.mjs (nie edytować ręcznie; teksty: tools/wiki/articles.js)\nwindow.GameLabWiki = ${JSON.stringify(data)};\n`);
console.log(`wiki: ${entries.length} entries, ${entries.filter((e) => e.thumb).length} with thumbnails → wiki/data/wiki.js`);
await browser.close(); server.close();
