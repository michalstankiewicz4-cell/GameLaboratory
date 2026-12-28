#!/usr/bin/env node
// Składa index.html z src/: node pokazy/siedem-sposobow/buduj.mjs (dawniej buduj.py — wynik ten sam co do bajtu).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const at = (f) => fileURLToPath(new URL(f, import.meta.url)), rd = (f) => readFileSync(at('src/' + f), 'utf8');
const mods = ['sily', 'wzrost', 'turing', 'uklad', 'hodowla', 'rysunek', 'zdjecia'].filter((m) => existsSync(at(`src/${m}.js`)));
const js = [rd('jezyk.js'), rd('silnik.js'), 'const METHODS=[];', ...mods.map((m) => rd(m + '.js')), rd('glowny.js')].join('\n');
writeFileSync(at('index.html'), rd('strona.html').replaceAll('/*KOD*/', () => js));
console.log(`index.html: ${js.length} znaków kodu, sposoby: ${mods.join(', ')}`);
