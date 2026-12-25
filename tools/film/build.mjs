// Odcinek ze scenariusza: node tools/film/build.mjs <nazwa> — js/render/film/films/<nazwa>.script.json → <nazwa>.js (projekt
// EditKit). Długości ujęć bierze z nagranego głosu (assets/voices/<world.voice>/voice.json — najpierw tools/voice/build.mjs),
// a gdy go nie ma — z szacunku. Opis: docs/labs/film-studio.md, „Odcinek w studiu”.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { compileScript } from '../../js/render/film/script.js';
import { normalizeProject } from '../../js/render/film/edit.js';

const name = process.argv[2]; if (!/^[a-z0-9-]+$/.test(name || '')) { console.error('node tools/film/build.mjs <nazwa>'); process.exit(1); }
const dir = new URL('../../js/render/film/films/', import.meta.url), s = JSON.parse(readFileSync(new URL(`${name}.script.json`, dir), 'utf8')), W = s.world || {}, H = W.hosts || {};
const f = W.voice && new URL(`../../assets/voices/${W.voice}/voice.json`, import.meta.url), voice = f && existsSync(f) ? new Map(JSON.parse(readFileSync(f, 'utf8')).lines.map((l) => [`${l.who}|${l.text}`, l.dur])) : new Map();
let missing = 0; const seconds = (l) => { const d = voice.get(`${l.who === 'hostB' ? H.B : H.A ?? 'robot-watchmaker'}|${l.say || l.text}`); if (!d) { missing++; console.warn('bez nagrania:', l.say || l.text); } return d; };
const { project, notes } = compileScript(s, { seconds }), P = normalizeProject(project);
// zapis: tylko to, co różni się od wartości domyślnych
const D = normalizeProject({ world: { set: 'studio' }, shots: P.shots.map((x) => ({ rig: x.rig, dur: x.dur, name: x.name })), lines: P.lines.map((l) => ({ who: l.who, at: l.at, text: l.text })) });
const r = (v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : Array.isArray(v) ? v.map(r) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, r(x)])) : v);
const diff = (a, b, keep = []) => Object.fromEntries(Object.entries(a).filter(([k, v]) => keep.includes(k) || JSON.stringify(v) !== JSON.stringify(b[k])).map(([k, v]) => [k, v && typeof v === 'object' && !Array.isArray(v) && b[k] && typeof b[k] === 'object' ? diff(v, b[k]) : v]));
const js = (v) => (Array.isArray(v) ? `[${v.map(js).join(', ')}]` : v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${/^[A-Za-z_]\w*$/.test(k) ? k : `'${k}'`}: ${js(x)}`).join(', ')} }` : typeof v === 'string' ? `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'` : String(v));
const rows = (l, pad = '    ') => (l.length ? `[\n${l.map((x) => `${pad}${js(r(x))},`).join('\n')}\n${pad.slice(2)}]` : '[]'), U = P.world.studio, id = name.toUpperCase().replace(/-/g, '_');
writeFileSync(new URL(`${name}.js`, dir), `// „${P.title}” — odcinek w studiu filmowym. Plik zrobiony ze scenariusza ${name}.script.json (node tools/film/build.mjs ${name}); zmiany — tam.
export const ${id} = {
  title: ${js(P.title)}, fps: ${P.fps}, aspect: ${js(P.aspect)}, sensor: ${js(P.sensor)}, angle: ${P.angle},
  world: { set: 'studio', studio: { hostA: ${js(U.hostA)}, hostB: ${js(U.hostB)}, voice: ${js(U.voice)}, sheet: ${U.sheet},
    slides: ${rows(U.slides.map((x) => diff(x, { title: '', text: '', image: '' }, ['at'])), '      ')},
    places: ${rows(U.places, '      ')},
    looks: ${rows(U.looks, '      ')},
    pigeon: ${rows(U.pigeon.map((x) => diff(x, { to: '', coo: false }, ['at'])), '      ')} } },
  shots: ${rows(P.shots.map((x, i) => diff(x, D.shots[i], ['name', 'dur', 'rig'])))},
  titles: ${rows(P.titles)},
  lines: ${rows(P.lines.map((x, i) => diff(x, D.lines[i], ['who', 'at', 'text'])))},
  audio: { voice: ${P.audio.voice} },
};
`);
for (const n of notes) console.log(n); let T = 0; for (const x of P.shots) { console.log(`${T.toFixed(1).padStart(5)}  ${x.dur.toFixed(1)} s  ${x.name} (${x.rig})`); T += x.dur; }
if (missing) console.log(`${missing} kwestii bez nagrania — node tools/voice/build.mjs js/render/film/films/${name}.script.json ${W.voice || name}`);
