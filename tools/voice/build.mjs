// Głosy do odcinków w studiu filmowym: kwestie scenariusza czyta Piper (ten sam syntezator, co w filmie „Miód i Śruby”),
// a obok nagrania powstają czasy głosek — z nich liczą się usta. Opis: docs/tools/voice.md.
//   npm i --prefix ~/.cache/gamelab-voices --ignore-scripts onnxruntime-node espeak-ng      (raz; do tego ffmpeg)
//   node tools/voice/build.mjs odcinek.json nazwa   → assets/voices/nazwa/voice.mp3 i voice.json
// odcinek.json — scenariusz (shots[].say) albo projekt filmu (lines). Głos postaci: js/models/characters/list.js, pole `recorded`.
// Model głosu pobiera się raz do ~/.cache/gamelab-voices (wydania sherpa-onnx na GitHubie) i nie trafia do repozytorium.
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CHARACTER_LIST } from '../../js/models/characters/list.js';

const CACHE = join(homedir(), '.cache', 'gamelab-voices'), SR = 44100, TAU = Math.PI * 2;
const stop = (m) => { console.error(m); process.exit(1); };
const run = (cmd, args, input) => { const r = spawnSync(cmd, args, { input, maxBuffer: 1 << 28 }); if (r.error || r.status) stop(`${cmd}: ${r.error ? r.error.message : r.stderr}`); return r.stdout; };
async function tool(name) {
  try { const m = await import(pathToFileURL(createRequire(join(CACHE, 'x.js')).resolve(name))); return m.default || m; }
  catch (e) { return stop(`Brak pakietu ${name} (${e.code || e.message}). Zainstaluj: npm i --prefix ~/.cache/gamelab-voices --ignore-scripts onnxruntime-node espeak-ng`); }
}

/* ---------------- model głosu ---------------- */
// plik modelu z dopisanym drugim wyjściem: długości głosek (węzeł /Ceil). ONNX to protobuf, a dwa sklejone komunikaty tego samego
// rodzaju czytają się jak jeden — wystarczy więc dopisać na końcu ModelProto { graph { output { name } } }.
const DUR = '/Ceil_output_0';
function modelFile(name) {
  if (!/^pl_PL-[a-z_]+-medium$/.test(name)) stop(`nieznany głos: ${name}`);
  const f = join(CACHE, `${name}.timed.onnx`), j = join(CACHE, `${name}.onnx.json`); if (existsSync(f) && existsSync(j)) return [f, j];
  mkdirSync(CACHE, { recursive: true }); const url = `https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-${name}.tar.bz2`, tar = join(CACHE, `${name}.tar.bz2`), dir = join(CACHE, `vits-piper-${name}`);
  console.log('pobieram głos', name); run('curl', ['-fsSL', '-o', tar, url]); run('tar', ['xjf', tar, '-C', CACHE]); rmSync(tar);
  for (const n of readdirSync(dir)) if (n === `${name}.onnx.json`) renameSync(join(dir, n), j); else if (n === 'MODEL_CARD') renameSync(join(dir, n), join(CACHE, `${name}.card.txt`));
  const src = join(dir, `${name}.onnx`), field = (n, b) => Buffer.concat([Buffer.from([(n << 3) | 2, b.length]), b]);
  appendFileSync(src, field(7, field(12, Buffer.concat([field(1, Buffer.from(DUR)), field(2, field(1, Buffer.from([8, 1])))])))); renameSync(src, f); rmSync(dir, { recursive: true }); return [f, j];
}
const PUNCT = /([.,:;!?…]+)/;
async function openVoice(name, ort, ESpeak) {
  const [f, j] = modelFile(name), C = JSON.parse(readFileSync(j, 'utf8')), S = await ort.InferenceSession.create(f, { logSeverityLevel: 3 }), sr = C.audio.sample_rate, ids = C.phoneme_id_map;
  async function phonemes(text) { const e = await ESpeak({ arguments: ['--phonout', 'out', '-q', '-b', '1', '--ipa', '-v', C.espeak.voice, text] }); return e.FS.readFile('out', { encoding: 'utf8' }).replace(/\([a-z-]+\)/g, '').replace(/\s+/g, ' ').trim(); }
  // tekst → zdania (każde osobno w modelu), w nich człony ze znakami przestankowymi
  return { sr, async say(text, lengthScale) {
    const sentences = text.split(/(?<=[.!?…])\s+/).filter((s) => s.trim()), out = [], al = [];
    for (const s of sentences) {
      let ph = ''; for (const part of s.split(PUNCT)) { if (PUNCT.test(part)) ph += part.replace(/…/g, '.').slice(0, 1); else if (part.trim()) ph += (ph ? ' ' : '') + await phonemes(part.trim()); }
      const list = ['^', ...[...ph.normalize('NFD')].filter((c) => ids[c]), '$'], id = [], owner = []; list.forEach((c, i) => { for (const n of [...ids[c], ...(c === '$' ? [] : ids._)]) { id.push(n); owner.push(i); } });
      const r = await S.run({ input: new ort.Tensor('int64', BigInt64Array.from(id, BigInt), [1, id.length]), input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(id.length)]), [1]), scales: new ort.Tensor('float32', Float32Array.from([0.7, lengthScale, 0.8]), [3]) });
      const x = r.output.data, d = Array.from(r[DUR].data, Number), all = d.reduce((a, b) => a + b, 0), hop = x.length / all, sum = list.map(() => 0); d.forEach((v, i) => { sum[owner[i]] += v * hop; }); out.push(x); list.forEach((c, i) => al.push([c, sum[i] / sr]));
    }
    const n = out.reduce((a, x) => a + x.length, 0), y = new Float64Array(n); let p = 0; for (const x of out) { y.set(x, p); p += x.length; } return { x: y, al };
  } };
}

/* ---------------- głoski → zdarzenia ust jak w SpeechKit (js/audio/speech/speechkit.js, lipPlan) ---------------- */
const VOWEL = { a: 'a', ɛ: 'e', e: 'e', i: 'i', ɔ: 'o', o: 'o', u: 'u', ɨ: 'y' }, FRIC = { f: 'f', v: 'f', s: 's', z: 's', ʃ: 'ś', ʒ: 'ś', ʂ: 'ś', ʐ: 'ś', ɕ: 'ś', ʑ: 'ś', x: 'h', h: 'h' };
function events(al) {
  const ev = []; let t = 0, hit = false;
  for (const [c, d] of al) {
    if ('ˈˌːʲ̯'.includes(c)) { if (c === 'ˈ') hit = true; t += d; continue; }
    const last = ev[ev.length - 1];
    if (c === '̃') { if (last && last.k === 'v') { last.v = { o: 'ą', e: 'ę' }[last.v] || last.v; last.len += d; } }
    else if (Object.hasOwn(VOWEL, c)) { ev.push({ k: 'v', t, len: d, v: VOWEL[c], ...(hit ? { a: 1 } : {}) }); hit = false; }   // a — sylaba akcentowana
    else if (Object.hasOwn(FRIC, c)) ev.push({ k: 'fric', t, c: FRIC[c] });
    else if ('pb'.includes(c)) ev.push({ k: 'plos', t, c: 'p' });
    else if ('tdkɡgcɟ'.includes(c)) ev.push({ k: 'plos', t, c: 't' });
    else if (c === 'm' || c === 'w') ev.push({ k: 'nas', t, c });
    else if (/\p{L}/u.test(c)) ev.push({ k: 'nas', t, c: 'n' });
    else if (c !== ' ' || d > 0.12) ev.push({ k: 'gap', t, len: d });
    t += d;
  }
  return { ev, end: t };
}

/* ---------------- obróbka dźwięku ---------------- */
// filtr drugiego rzędu Butterwortha (górno- albo dolnoprzepustowy)
function pass(x, f, high) {
  const k = Math.tan(Math.PI * f / SR), q = Math.SQRT2, n = 1 / (1 + q * k + k * k), b0 = high ? n : k * k * n, b1 = (high ? -2 : 2) * b0, a1 = 2 * (k * k - 1) * n, a2 = (1 - q * k + k * k) * n, y = new Float64Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y;
}
// zmiana liczby próbek: sinc z oknem Hanna, 32 próbki z każdej strony
function resample(x, n) {
  const y = new Float64Array(n), r = x.length / n, c = Math.min(1, 1 / r), W = 32;
  for (let i = 0; i < n; i++) { const p = i * r, a = Math.ceil(p - W), b = Math.floor(p + W); let s = 0; for (let j = Math.max(0, a); j <= Math.min(x.length - 1, b); j++) { const d = p - j, z = Math.PI * d * c; s += x[j] * (Math.abs(z) < 1e-9 ? 1 : Math.sin(z) / z) * (0.5 + 0.5 * Math.cos(Math.PI * d / W)); } y[i] = s * c; }
  return y;
}
function treat(x0, fx) {
  let x = pass(x0, 85, true), e = 0, m = 0; for (const v of x) if (Math.abs(v) > 0.02) { e += v * v; m++; } const g = 0.13 / Math.sqrt(e / Math.max(1, m)); x = x.map((v) => v * g);
  // ceramiczny panel: blisko i sucho — bez pogłosu, wysokie tony lekko stłumione, krótkie odbicie od płytki tuż przed głośnikiem
  if (fx === 'ceramic') { const D = Math.round(0.0011 * SR), y = pass(x, 6500, false), b = pass(pass(x, 700, true), 1700, false); return y.map((v, i) => Math.tanh((v + 0.22 * b[i] + (i >= D ? 0.16 * y[i - D] : 0)) * 1.05) * 0.86); }
  if (fx !== 'tin') return x.map((v) => Math.tanh(v * 1.1) * 0.9);
  // metalowa głowa: krótkie odbicie w kuli i lekkie brzęczenie, jak u Trybika z „Miodu i Śrub”
  const D = Math.round(0.0075 * SR), y = x.map((v, i) => 0.8 * v + (i >= D ? 0.3 * x[i - D] : 0) + 0.2 * v * Math.sin(TAU * 62 * i / SR)), b = pass(pass(y, 900, true), 3200, false); return y.map((v, i) => Math.tanh((v + 0.35 * b[i]) * 1.25) * 0.72);
}

/* ---------------- kwestie ---------------- */
function linesOf(doc) {
  const W = doc.world || {}, H = W.hosts || {}, S = W.studio || {}, host = { A: H.A || S.hostA || 'robot-watchmaker', B: H.B || S.hostB || '' };
  const say = [...(doc.shots || []).flatMap((s) => (s && Array.isArray(s.say) ? s.say : [])), ...(doc.lines || [])];
  return say.filter((l) => l && l.text).map((l) => [host[l.who === 'B' || l.who === 'hostB' ? 'B' : 'A'], l.say || l.text, Number(l.speed) > 0 ? Number(l.speed) : 1]);
}
async function main() {
  const [, , file, name] = process.argv; if (!file || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name || '')) stop('node tools/voice/build.mjs <odcinek.json> <nazwa>   (opis: docs/tools/voice.md)');
  const ort = await tool('onnxruntime-node'), ESpeak = await tool('espeak-ng'), voices = new Map(), seen = new Set(), out = [], gap = new Float64Array(Math.round(0.25 * SR)), track = [gap]; let pos = gap.length; const r3 = (v) => Math.round(v * 1000) / 1000;
  for (const [who, text, speed] of linesOf(JSON.parse(readFileSync(file, 'utf8')))) {
    if (seen.has(who + '|' + text)) continue; seen.add(who + '|' + text); const c = CHARACTER_LIST.find((x) => x.id === who), R = c && c.recorded; if (!R) { console.log(`bez nagrania: ${who || 'pusty fotel'} nie ma pola recorded`); continue; }
    if (!voices.has(R.model)) voices.set(R.model, await openVoice(R.model, ort, ESpeak)); const V = voices.get(R.model), k = R.pitch || 1;   // k — zmiana wysokości razem z barwą: niżej — większa głowa
    const s = await V.say(text, k / (speed * (R.speed || 1))), { ev, end: E0 } = events(s.al), y = resample(s.x, Math.round(s.x.length * SR / V.sr / k)), f = y.length / SR / E0;
    let a = -1, b = 0, sum = 0; for (let i = 0; i < y.length; i++) { sum += Math.abs(y[i]) - (i >= 400 ? Math.abs(y[i - 400]) : 0); if (sum / 400 > 0.012) { if (a < 0) a = i - 200; b = i - 200; } } if (a < 0) stop(`cisza zamiast mowy: ${text}`);
    a = Math.max(0, a - 1500); b = Math.min(y.length, b + 1800); const x = treat(y.slice(a, b), R.fx).map((v, i, q) => v * Math.min(1, i / 200, (q.length - 1 - i) / 200)), dur = x.length / SR;
    const E = ev.map((e) => ({ ...e, t: e.t * f - a / SR, ...(e.len ? { len: e.len * f } : {}) })).filter((e) => e.t < dur && e.t + (e.len || 0.05) > 0).map((e) => ({ ...e, t: r3(Math.max(0, e.t)), ...(e.len ? { len: r3(e.len) } : {}) }));
    out.push({ who, text, t: r3(pos / SR), dur: r3(dur), ev: E }); track.push(x, gap); pos += x.length + gap.length; console.log(`${dur.toFixed(2).padStart(5)} s  ${text}`);
  }
  if (!out.length) stop('brak kwestii do nagrania');
  const dir = fileURLToPath(new URL(`../../assets/voices/${name}/`, import.meta.url)), pcm = new Float32Array(pos); let p = 0; for (const x of track) { pcm.set(x, p); p += x.length; } mkdirSync(dir, { recursive: true });
  run('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', join(dir, 'voice.mp3')], Buffer.from(pcm.buffer));
  writeFileSync(join(dir, 'voice.json'), `{"file": "voice.mp3", "source": "Piper: ${[...voices.keys()].join(', ')}", "length": ${r3(pos / SR)}, "lines": [\n${out.map((l) => JSON.stringify(l)).join(',\n')}\n] }\n`); console.log(`assets/voices/${name}: ${out.length} kwestii, ${(pos / SR).toFixed(1)} s`);
}
await main();
