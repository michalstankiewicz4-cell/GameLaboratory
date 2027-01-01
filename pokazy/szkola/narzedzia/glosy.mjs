// Głosy postaci: zmniejsza modele Piper (te same, co we vlogu — tools/voice/build.mjs) i robi słownik wymowy słów z gry.
//   npm i --prefix ~/.cache/gamelab-voices --ignore-scripts espeak-ng        (raz)
//   node pokazy/szkola/narzedzia/glosy.mjs            → dane/glosy/slownik.json (po zmianie tekstów w grze)
//   node pokazy/szkola/narzedzia/glosy.mjs glosy      → także dane/glosy/<głos>.bin (tylko przy zmianie głosów)
// Wagi modelu są zapisane jako liczby 8-bitowe ze skalą na kanał: plik ma 16 MB zamiast 63, a gra składa z niego pełny model.
// Wymowę słów podaje eSpeak NG, uruchamiany tylko tutaj; w grze jest sam słownik i reguły pisowni (src/wymowa.js).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire, registerHooks } from 'node:module'; import { pathToFileURL } from 'node:url';
import { czytaj, liczba, porzadkowy, dopelniacz, regula, gloski } from '../src/wymowa.js';
const TU = path.dirname(new URL(import.meta.url).pathname), WY = path.join(TU, '../dane/glosy'), SRC = path.join(TU, '../src'), CACHE = path.join(os.homedir(), '.cache/gamelab-voices'), GLOSY = ['gosia', 'darkman', 'mc_speech']; fs.mkdirSync(WY, { recursive: true });
/* ---------- modele ---------- */
const run = (c, a) => { const r = spawnSync(c, a); if (r.error || r.status) { console.error(c, r.error?.message || String(r.stderr)); process.exit(1); } };
/** wagi float32 w pliku ONNX (protobuf: graph 7 → initializer 5 → dims 1, typ 2, dane 9) */
function wagi(b) { const T = [], rv = (p) => { let v = 0, s = 1, c; do { c = b[p++]; v += (c & 127) * s; s *= 128; } while (c & 128); return [v, p]; }, walk = (a, z, f) => { while (a < z) { let k; [k, a] = rv(a); const n = Math.floor(k / 8), w = k & 7; if (w === 0) { let v; [v, a] = rv(a); f(n, v, 0); } else if (w === 2) { let l; [l, a] = rv(a); f(n, a, l); a += l; } else a += w === 5 ? 4 : 8; } };
  walk(0, b.length, (n, a, l) => { if (n === 7 && l) walk(a, a + l, (n2, a2, l2) => { if (n2 !== 5 || !l2) return; const t = { d: 0, ty: 0, off: 0, len: 0 }; walk(a2, a2 + l2, (n3, a3, l3) => { if (n3 === 1 && !t.d) t.d = l3 ? rv(a3)[0] : a3; if (n3 === 2) t.ty = a3; if (n3 === 9) { t.off = a3; t.len = l3; } }); if (t.ty === 1 && t.len > 2048) T.push(t); }); }); return T; }
function model(g) {
  const n = `pl_PL-${g}-medium`, f = path.join(CACHE, `${n}.onnx`), j = path.join(CACHE, `${n}.onnx.json`);
  if (!fs.existsSync(f)) { fs.mkdirSync(CACHE, { recursive: true }); const t = path.join(CACHE, `${n}.tar.bz2`), d = path.join(CACHE, `vits-piper-${n}`); console.log('pobieram', n); run('curl', ['-fsSL', '-o', t, `https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-${n}.tar.bz2`]); run('tar', ['xjf', t, '-C', CACHE]); fs.renameSync(path.join(d, `${n}.onnx`), f); fs.copyFileSync(path.join(d, `${n}.onnx.json`), j); fs.rmSync(d, { recursive: true }); fs.rmSync(t); }
  const b = fs.readFileSync(f), C = JSON.parse(fs.readFileSync(j, 'utf8')), T = wagi(b).sort((x, y) => x.off - y.off), cz = [], sk = [], q = []; let p = 0;
  for (const t of T) { cz.push(b.subarray(p, t.off)); p = t.off + t.len; const w = new Float32Array(b.buffer.slice(b.byteOffset + t.off, b.byteOffset + p)), m = w.length / t.d, o = new Int8Array(w.length); for (let c = 0; c < t.d; c++) { let M = 0; for (let i = c * m; i < c * m + m; i++) M = Math.max(M, Math.abs(w[i])); const s = M / 127 || 1; sk.push(s); for (let i = c * m; i < c * m + m; i++) o[i] = Math.round(w[i] / s); } q.push(Buffer.from(o.buffer)); }
  cz.push(b.subarray(p)); const reszta = Buffer.concat(cz), h = Buffer.from(JSON.stringify({ v: 1, glos: n, hz: C.audio.sample_rate, dlugosc: b.length, reszta: reszta.length, skale: sk.length, wagi: T.map((t) => [t.off, t.len / 4, t.d]), znaki: C.phoneme_id_map })), g4 = Buffer.alloc(4); g4.writeUInt32LE(h.length);
  const pad = Buffer.alloc((4 - (4 + h.length + reszta.length) % 4) % 4), out = Buffer.concat([g4, h, reszta, pad, Buffer.from(Float32Array.from(sk).buffer), ...q]); fs.writeFileSync(path.join(WY, `${g}.bin`), out); console.log(`${g}.bin`, (out.length / 1e6).toFixed(1), 'MB');
}
if (process.argv.includes('glosy')) for (const g of GLOSY) model(g);
/* ---------- słownik ---------- */
const ES = (await import(pathToFileURL(createRequire(path.join(CACHE, 'x.js')).resolve('espeak-ng')))).default, mowa = async (t) => { const e = await ES({ arguments: ['--phonout', 'out', '-q', '-b', '1', '--ipa', '-v', 'pl', t] }); return e.FS.readFile('out', { encoding: 'utf8' }).replace(/\([a-z-]+\)/g, '').replace(/\s+/g, ' ').trim(); };
const zd = new Set(), sl = new Set();
for (const f of fs.readdirSync(SRC)) { if (['wersja.js', 'tekstury.js', 'bryly.js', 'swiatlo.js', 'obraz.js', 'wymowa.js'].includes(f)) continue; const s = fs.readFileSync(path.join(SRC, f), 'utf8');
  for (const m of s.matchAll(/\[\s*(['"`])((?:\\.|(?!\1)[^\\])*?)\1(?:\.replace\([^)]*\))?\s*,\s*['"`]/g)) if (!/^#|rgba|px /.test(m[2])) for (const z of czytaj(m[2].replace(/\$\{[^}]*\}/g, ' Anna ').replace(/\\n/g, ' ')).split(/(?<=[.!?])\s+|[,:]\s*/)) if (/\p{L}/u.test(z)) zd.add(z.replace(/[.,:!?]+/g, '').trim());
  for (const m of s.matchAll(/(['"`])((?:\\.|(?!\1)[^\\\n])*?)\1/g)) if (/[ąćęłńóśźż]/i.test(m[2]) && m[2].length < 400) for (const w of czytaj(m[2].replace(/\$\{[^}]*\}/g, ' ')).match(/\p{L}+/gu) || []) sl.add(w); }
const TROJ = pathToFileURL(path.join(TU, '../../lib/three-0.188/three.module.min.js')).href; registerHooks({ resolve: (x, c, dalej) => x === 'three' ? { url: TROJ, shortCircuit: true } : dalej(x, c) });
const { OSOBY } = await import('../src/obsada.js'); for (const o of OSOBY) for (const w of czytaj(o.name).split(' ')) sl.add(w);
for (let n = 0; n <= 100; n++) for (const x of [liczba(n), liczba(n, true), dopelniacz(n), ...['y', 'ego', 'ym', 'a', 'ej'].map((k) => porzadkowy(n, k))]) for (const w of x.split(' ')) sl.add(w); for (let n = 100; n <= 2000; n += 100) for (const x of [liczba(n), porzadkowy(n, 'ym'), porzadkowy(n, 'ego')]) for (const w of x.split(' ')) sl.add(w); for (const w of 'przecinek procent złoty złote złotych gram gramy gramów minuta minuty minut tysiące tysięcy miliony milionów przez plus minus równa się'.split(' ')) sl.add(w);
const PAM = path.join(CACHE, 'odczyty.json'), pam = fs.existsSync(PAM) ? JSON.parse(fs.readFileSync(PAM, 'utf8')) : {}, czyt = async (t) => pam[t] ??= await mowa(t); // zapamiętane odczyty: drugi przebieg trwa chwilę
const ile = new Map(), pelne = []; let nr = 0; for (const z of zd) { const W = z.split(/\s+/), g = (await czyt(z)).split(' '); pelne.push([z, g]); if (g.length === W.length) W.forEach((w, i) => { const M = ile.get(w) || ile.set(w, new Map()).get(w); M.set(g[i], (M.get(g[i]) || 0) + 1); }); if (++nr % 400 === 0) console.log(nr, '/', zd.size); }
const S = {}; for (const [w, M] of ile) S[w] = [...M].sort((a, b) => b[1] - a[1])[0][0]; for (const w of sl) if (!S[w] && w) S[w] = (await czyt(w)).replace(/ /g, ''); fs.writeFileSync(PAM, JSON.stringify(pam)); const O = Object.fromEntries(Object.entries(S).filter(([w]) => /^\p{L}+$/u.test(w)).sort(([a], [b]) => a < b ? -1 : 1));
fs.writeFileSync(path.join(WY, 'slownik.json'), '{\n' + Object.entries(O).map(([w, g]) => `${JSON.stringify(w)}:${JSON.stringify(g)}`).join(',\n') + '\n}\n');
let zg = 0; const inne = []; for (const [z, g] of pelne) { const a = gloski(z, O)[0] || '', b = g.join(' '); if (a === b) zg++; else inne.push([z, a, b]); } const goly = (x) => x.replace(/[ˈˌ]/g, ''), W = Object.keys(O), dobre = W.filter((w) => goly(regula(w)) === goly(O[w])).length;
console.log(`słownik: ${W.length} słów; zdania zgodne z pełnym odczytem: ${zg} z ${pelne.length}; same reguły zgadzają się w ${(dobre / W.length * 100).toFixed(1)}% słów`);
if (process.argv.includes('pokaz')) { for (const x of inne.slice(0, 40)) console.log(x.join('\n   ')); for (const w of W.filter((w) => goly(regula(w)) !== goly(O[w])).filter((_, i) => i % 9 === 0).slice(0, 50)) console.log(w, regula(w), O[w]); }
