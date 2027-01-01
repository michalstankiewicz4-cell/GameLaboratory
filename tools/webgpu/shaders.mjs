#!/usr/bin/env node
// Spis własnych shaderów GLSL silnika — co jeszcze trzeba przepisać na TSL przy przejściu na WebGPU (docs/tools/webgpu.md).
//   node tools/webgpu/shaders.mjs [--write] [--files]
//   --write — wpisuje tabelę do docs/tools/webgpu.md (między znacznikami), --files — wypisuje pliki z cechami
// Liczy pliki js/ i tools/ (bez vendor i pokazów), które łatają materiał (onBeforeCompile), mają własny ShaderMaterial albo
// trzymają kod GLSL. Plik przepisany (wygląd w TSL obok modelu, *-gpu.js) zostaje na liście, dopóki stary shader istnieje.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'), files = [];
const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) { if (n !== 'out') walk(p); } else if (n.endsWith('.js')) files.push(p); } };
for (const d of ['js', 'tools']) walk(join(root, d));
const FAMILIES = [
  ['potok kamery i cienie', /^js\/render\/(sea|film|screen-ao|shadows|space-fx|vision|fireworks\/post|nature\/sun-shafts|pixel)/],
  ['niebo, woda, ląd (scena bazowa)', /^js\/(envs\/(sky|water|land)|scene\/stage)/],
  ['materiały modeli', /^js\/models\/(?!bodies|human\/zombie)/],
  ['materiały i zjawiska (`js/render`, `js/scene`)', /^js\/(render\/(?!effects|launch)|scene)/],
  ['kosmos', /^js\/(models\/bodies|envs\/space|render\/launch)/],
  ['efekty', /^js\/render\/effects/],
  ['ciecze, gazy, odłamki', /^js\/behaviors/],
  ['postacie z SDF', /^js\/models\/human\/zombie/],
  ['strony: laboratoria, start, narzędzia', /^(js\/(labs|start|core)|tools)/],
];
const TRAITS = { sin: /fract\(\s*sin\(/, punkty: /gl_PointSize/, chunk: /ShaderChunk/, odczyt: /readRenderTargetPixels/, szablon: /stencilWrite|stencilFunc/ };
const rows = [];
for (const p of files) {
  const f = relative(root, p).replaceAll('\\', '/'), s = readFileSync(p, 'utf8'); if (f.startsWith('tools/quality/') || f === 'js/render/env-reflections.js' || /three\.tsl\.js/.test(s)) continue;
  const patch = /onBeforeCompile\s*=|onBeforeCompile\(/.test(s), own = /new\s+(THREE\.)?(Raw)?ShaderMaterial/.test(s), glsl = /gl_FragColor|gl_Position|#include\s*<|\/\*\s*glsl\s*\*\/|gl_FragCoord|texture2D\(/.test(s);
  if (!patch && !own && !glsl) continue;
  const lines = (s.match(/`[^`]*(?:void main|gl_|vec[234]\s|#include|uniform )[^`]*`/g) || []).reduce((a, x) => a + x.split('\n').length, 0);
  rows.push({ f, patch, own, lines, family: (FAMILIES.find(([, r]) => r.test(f)) || ['inne'])[0], traits: Object.keys(TRAITS).filter((k) => TRAITS[k].test(s)) });
}
const sum = (a, k) => a.reduce((n, r) => n + (k === 'lines' ? r.lines : r[k] ? 1 : 0), 0), names = [...FAMILIES.map(([n]) => n), 'inne'].filter((n) => rows.some((r) => r.family === n));
const line = (n, a) => `| ${n} | ${a.length} | ${sum(a, 'patch')} | ${sum(a, 'own')} | ${sum(a, 'lines')} |`;
const table = ['| Rodzina | Pliki | Łatki materiałów | Własne materiały | Linie GLSL |', '|---|---|---|---|---|', ...names.map((n) => line(n, rows.filter((r) => r.family === n))), line('**razem**', rows)].join('\n');
const traits = `Cechy, które trzeba zmienić, a nie tylko przepisać: losowość z \`sin()\` — ${rows.filter((r) => r.traits.includes('sin')).length} plików, rozmiar punktów (\`gl_PointSize\`) — ${rows.filter((r) => r.traits.includes('punkty')).length}, zmiana fragmentów Three.js (\`ShaderChunk\`) — ${rows.filter((r) => r.traits.includes('chunk')).length}, odczyt pikseli — ${rows.filter((r) => r.traits.includes('odczyt')).length}, bufor szablonu — ${rows.filter((r) => r.traits.includes('szablon')).length}.`;
console.log(table + '\n\n' + traits);
if (process.argv.includes('--files')) for (const n of names) { console.log(`\n${n}`); for (const r of rows.filter((x) => x.family === n)) console.log(`  ${r.f} — ${[r.patch && 'łatka', r.own && 'materiał', `${r.lines} linii`, ...r.traits].filter(Boolean).join(', ')}`); }
if (process.argv.includes('--write')) {
  const doc = join(root, 'docs/tools/webgpu.md'), s = readFileSync(doc, 'utf8'), a = '<!-- spis -->', b = '<!-- /spis -->', i = s.indexOf(a), j = s.indexOf(b); if (i < 0 || j < i) throw new Error(`docs/tools/webgpu.md: no ${a} … ${b}`);
  writeFileSync(doc, s.slice(0, i + a.length) + `\n${table}\n\n${traits}\n` + s.slice(j)); console.log('\n→ docs/tools/webgpu.md');
}
