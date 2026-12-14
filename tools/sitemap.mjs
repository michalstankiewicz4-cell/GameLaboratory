#!/usr/bin/env node
// sitemap.xml z katalogu (ui/data/catalog.js): strona startowa (po angielsku i po polsku) i każda strona laboratorium
// i narzędzia oraz każdy wpis bloga, poza oznaczonymi noindex we własnym <head>.
//   node tools/sitemap.mjs           # zapisuje sitemap.xml
//   node tools/sitemap.mjs --check   # kod 1, gdy sitemap.xml jest nieaktualny
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://michalstankiewicz4-cell.github.io/GameLaboratory/';

function catalog() {
  const s = readFileSync(join(ROOT, 'ui', 'data', 'catalog.js'), 'utf8');
  return JSON.parse(s.slice(s.indexOf('/*JSON*/') + 8, s.indexOf('/*END*/')));
}
function build() {
  const cat = catalog();
  const alt = [['en', '?lang=en'], ['pl', '?lang=pl'], ['x-default', '']].map(([h, q]) => `    <xhtml:link rel="alternate" hreflang="${h}" href="${SITE + q}"/>`).join('\n');
  const out = ['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    '  <url>', `    <loc>${SITE}</loc>`, alt, '    <changefreq>weekly</changefreq>', '    <priority>1.0</priority>', '  </url>',
    '  <url>', `    <loc>${SITE}?lang=pl</loc>`, alt, '  </url>'];
  for (const c of [...cat.labs, ...cat.tools]) {
    if (c.file.includes('?')) continue;   // ta sama strona z parametrem (np. edytor z oknem lekarza sceny) — nie osobny adres
    const head = readFileSync(join(ROOT, c.file), 'utf8').split('</head>')[0];
    if (head.includes('name="robots" content="noindex')) continue;
    out.push(`  <url><loc>${SITE}${c.file}</loc></url>`);
  }
  // wpisy bloga (blog/<wpis>.html — tools/blog/build.mjs); szkice mają noindex
  const blog = join(ROOT, 'blog');
  if (existsSync(blog)) for (const f of readdirSync(blog).filter((x) => x.endsWith('.html') && x !== 'index.html').sort()) {
    const head = readFileSync(join(blog, f), 'utf8').split('</head>')[0];
    if (!head.includes('name="robots" content="noindex')) out.push(`  <url><loc>${SITE}blog/${f}</loc></url>`);
  }
  out.push('</urlset>');
  return out.join('\n') + '\n';
}

const xml = build(), path = join(ROOT, 'sitemap.xml');
if (process.argv.includes('--check')) {
  const same = existsSync(path) && readFileSync(path, 'utf8') === xml;
  console.log(same ? 'sitemap.xml is up to date' : 'sitemap.xml is out of date: node tools/sitemap.mjs');
  process.exit(same ? 0 : 1);
}
writeFileSync(path, xml);
console.log(`sitemap.xml: ${xml.split('<url>').length - 1} pages`);
