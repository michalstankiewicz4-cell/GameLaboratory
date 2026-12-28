// Laboratorium mowy, tryb „Mowa (SpeechKit)” — pierwszy (labs/sound-speech.html; decyzja 2 planu docs/guides/poligon.md):
// tekst → SpeechKit (js/audio/speech/) → dźwięk przez mikser silnika (szyna mowy), spektrogram (FFT w przeglądarce),
// tory formantów z syntezatora, krzywa tonu, głoski i wyrazy na osi czasu, transkrypcja IPA i SAMPA, WAV; usta w oknie
// Usta z planu wypowiedzi (mouth.js). Z Tornado.io (laboratorium mowy, poligon 0.91; strona poligonu labs/speech.html).
// Dla AI: SpeechApi { say, transcribe, set, play, stop, wav, state, frame }.
import { speak, transcribe, wav, SPEECH_DEFAULTS, SPEECH_PRESETS, normalizeSpeechVoice, IPA } from '../../audio/speech/speechkit.js';
import { mixer } from '../../audio/mixer.js';
import { mouth } from './mouth.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => k != null && e.append(k)); return e; };
const tr = (s) => (window.LabPL && window.LabPL.tr ? window.LabPL.tr(s) : s);   // napisy rysowane na płótnie (po polsku przez słownik strony)
const KEY = 'gameLab.speechkit.v1';
const EXAMPLES = [
  'Dzień dobry, jak się masz?',
  'Czy pojedziemy za trąbą powietrzną?',
  'Gdzie jest ta burza? Jedzie prosto na nas!',
  'Łowcy burz jadą polonezem przez pola pod Warszawą.',
  'Gęś, mąka, kąt, dęby, ręka, idę, wziął.',
  'Kwiat przy drodze, chleb i mózg, jak dobrze.',
  'Matematyka i fizyka to nauki ścisłe.',
  'Zrobilibyśmy to w piątek o siedemnastej.',
  'Stół z powyłamywanymi nogami.',
  'Król Karol kupił królowej Karolinie korale koloru koralowego.',
  'Mam 23 lata, a ten wiatr wieje 120 km/h.',
  'Szczebrzeszyn, Pszczyna, chrząszcz, źdźbło.',
];
const ROWS = [
  ['hz', 'Pitch', 60, 400, 1, (x) => `${x} Hz`],
  ['size', 'Tract length', 0.6, 1.3, 0.01, (x) => `${x.toFixed(2)}×`],
  ['speed', 'Pace', 0.5, 2, 0.05, (x) => `${x.toFixed(2)}×`],
  ['melody', 'Melody', 0, 2, 0.05, (x) => `${Math.round(x * 100)} %`],
  ['declination', 'Pitch fall', 0, 0.3, 0.01, (x) => `${Math.round(x * 100)} %`],
  ['tension', 'Voice (Rd)', 0.3, 2.7, 0.05, (x) => `${x.toFixed(2)} ${tr(x < 0.8 ? 'tense' : x > 1.8 ? 'breathy' : 'modal')}`],
  ['breath', 'Breath', 0, 1, 0.05, (x) => `${Math.round(x * 100)} %`],
  ['jitter', 'Pitch jitter', 0, 4, 0.1, (x) => `${x.toFixed(1)} %`],
  ['shimmer', 'Loudness shimmer', 0, 12, 0.5, (x) => `${x.toFixed(1)} %`],
  ['drift', 'Pitch drift', 0, 3, 0.1, (x) => `${x.toFixed(1)}×`],
  ['seed', 'Seed', 0, 999, 1, (x) => `${x}`],
];
const PRESET_EN = { man: 'Man', woman: 'Woman', child: 'Child', old: 'Old man' };

let S = (() => {
  let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { s = {}; }
  return { text: typeof s.text === 'string' && s.text.trim() ? s.text.slice(0, 600) : EXAMPLES[0], voice: normalizeSpeechVoice(s.voice && typeof s.voice === 'object' ? s.voice : {}),
    preset: typeof s.preset === 'string' && (s.preset === '' || Object.hasOwn(SPEECH_PRESETS, s.preset)) ? s.preset : 'man', showF: typeof s.showF === 'boolean' ? s.showF : true };
})();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
let R = null, ms = 0;

/* ---------------- interfejs ---------------- */
$('skText').value = S.text;
EXAMPLES.forEach((e, i) => $('skExamples').append(el('option', { value: i, textContent: e.length > 40 ? e.slice(0, 38) + '…' : e })));
$('skExamples').prepend(el('option', { value: '', textContent: 'Examples…', selected: true }));
$('skExamples').onchange = () => { const i = $('skExamples').value; if (i === '') return; $('skText').value = EXAMPLES[+i]; $('skExamples').value = ''; say(true); };
Object.entries(SPEECH_PRESETS).forEach(([k]) => $('skPreset').append(el('option', { value: k, textContent: PRESET_EN[k] || k })));
$('skPreset').append(el('option', { value: '', textContent: 'Own' }));
$('skPreset').value = S.preset;
$('skPreset').onchange = () => { const p = SPEECH_PRESETS[$('skPreset').value]; S.preset = $('skPreset').value; if (p) { const { name, ...v } = p; S.voice = normalizeSpeechVoice({ ...SPEECH_DEFAULTS, ...v }); fillRows(); } say(true); };
const outs = {};
for (const [k, name, min, max, step, fmt] of ROWS) {
  const inp = el('input', { type: 'range', min, max, step, id: 'v_' + k }), out = el('output');
  inp.setAttribute('aria-label', name);
  inp.oninput = () => { S.voice[k] = +inp.value; out.textContent = fmt(+inp.value); };
  inp.onchange = () => { S.preset = ''; $('skPreset').value = ''; say(true); };
  outs[k] = [inp, out, fmt];
  $('skVoiceRows').append(el('div', { className: 'row' }, el('span', { textContent: name }), inp, out));
}
function fillRows() { for (const k in outs) { const [inp, out, fmt] = outs[k]; inp.value = S.voice[k]; out.textContent = fmt(S.voice[k]); } }
fillRows();
$('skReset').onclick = () => { S.voice = { ...SPEECH_DEFAULTS }; S.preset = 'man'; $('skPreset').value = 'man'; fillRows(); say(true); };
$('skShowF').checked = S.showF;
$('skShowF').onchange = () => { S.showF = $('skShowF').checked; save(); drawStatic(); };
$('skSay').onclick = () => say(true);
$('skStop').onclick = () => stop();
$('skText').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); say(true); } };
$('skWav').onclick = () => {
  if (!R) return;
  const a = el('a', { href: URL.createObjectURL(wav(R.samples, R.sr)), download: 'speech-' + (S.text.replace(/[^\p{L}\p{N} ]/gu, '').trim().split(/\s+/).slice(0, 4).join('-') || 'text') + '.wav' });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};

/* ---------------- mowa ---------------- */
function compute() {
  S.text = $('skText').value.trim().slice(0, 600) || EXAMPLES[0]; save();
  const t = performance.now();
  stop();   // stara wypowiedź nie gra dalej pod nowym wykresem
  R = speak(S.text, S.voice);
  ms = performance.now() - t;
  $('skIpa').textContent = R.ipa;
  $('skSampa').textContent = R.sampa;
  const box = $('skWords'); box.textContent = '';
  for (const P of R.transcription.phrases) for (const W of P.words) {
    box.append(el('b', { textContent: W.orig }), el('span', { textContent: W.ph.map((x, k) => (W.syl[W.stress] === k ? 'ˈ' : '') + (IPA[x.s] || x.s)).join('') + (W.stress < 0 ? ` (${tr('no stress')})` : '') }));
  }
  $('status').textContent = `${R.dur.toFixed(2)} s · ${R.phones.filter((p) => p.s !== '_').length} ${tr('sounds')} · ${tr('computed in')} ${Math.round(ms)} ms`;
  analyse(); drawStatic();
}
let src = null, t0 = 0, raf = 0;
function play() {
  if (!R) return;
  stop();
  const mx = mixer(); mx.unlock();
  const ctx = mx.ctx, b = ctx.createBuffer(1, R.samples.length, R.sr); b.copyToChannel(R.samples, 0);
  src = ctx.createBufferSource(); src.buffer = b; src.connect(mx.bus('voice'));   // szyna mowy miksera (głośność gracza, nagranie)
  t0 = ctx.currentTime + 0.03; src.start(t0);
  const s = src; src.onended = () => { if (src === s) src = null; };
  mouth.speak(R.plan, () => ctx.currentTime - t0);
  const loop = () => { drawHead(); if (src) raf = requestAnimationFrame(loop); else drawHead(-1); };
  raf = requestAnimationFrame(loop);
}
function stop() { if (src) { try { src.stop(); } catch { /* już */ } src = null; } cancelAnimationFrame(raf); mouth.speak(null); drawHead(-1); }
function say(andPlay) { compute(); if (andPlay) play(); }

/* ---------------- spektrogram ---------------- */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const xr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, xi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k + len / 2] = re[i + k] - xr; im[i + k + len / 2] = im[i + k] - xi; re[i + k] += xr; im[i + k] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
const FMAX = 8000;
let specImg = null;
const CMAP = [[0, [7, 8, 11]], [0.35, [29, 47, 90]], [0.6, [138, 59, 110]], [0.8, [224, 160, 64]], [1, [255, 246, 216]]];
const cmap = (u) => { for (let i = 1; i < CMAP.length; i++) if (u <= CMAP[i][0]) { const [a, A] = CMAP[i - 1], [b, B] = CMAP[i], s = (u - a) / (b - a); return A.map((x, k) => x + (B[k] - x) * s); } return CMAP[CMAP.length - 1][1]; };
function analyse() {
  const x = R.samples, sr = R.sr, NF = 512, win = 256;   // okno ~6 ms: szerokopasmowy — widać formanty
  const hop = Math.max(64, Math.ceil(x.length / 3000)), frames = Math.max(1, Math.floor((x.length - win) / hop));
  const bins = Math.floor(FMAX / (sr / NF)), db = new Float32Array(frames * bins);
  const re = new Float64Array(NF), im = new Float64Array(NF);
  let mx = -1e9;
  for (let f = 0; f < frames; f++) {
    re.fill(0); im.fill(0);
    for (let i = 0; i < win; i++) { const k = f * hop + i; re[i] = (x[k] - 0.95 * (x[k - 1] || 0)) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (win - 1))); }
    fft(re, im);
    for (let b = 0; b < bins; b++) { const v = 10 * Math.log10(re[b] * re[b] + im[b] * im[b] + 1e-12); db[f * bins + b] = v; if (v > mx) mx = v; }
  }
  const c = document.createElement('canvas'); c.width = frames; c.height = bins;
  const g = c.getContext('2d'), img = g.createImageData(frames, bins);
  for (let f = 0; f < frames; f++) for (let b = 0; b < bins; b++) {
    const u = Math.min(1, Math.max(0, (db[f * bins + b] - mx + 65) / 65)), col = cmap(u), o = ((bins - 1 - b) * frames + f) * 4;
    img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  specImg = c;
}

/* ---------------- rysunek (ciemne tło jak przyrząd pomiarowy — w obu motywach) ---------------- */
const cv = $('spec'), g = cv.getContext('2d');
const base = document.createElement('canvas'), bg = base.getContext('2d');
let W = 0, H = 0, dpr = 1;
const AREA = () => ({ wave: [0, H * 0.11], spec: [H * 0.11, H * 0.69], f0: [H * 0.7, H * 0.83], ph: [H * 0.84, H * 0.92], words: [H * 0.92, H] });
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1);
  W = Math.max(1, Math.round(cv.clientWidth * dpr)); H = Math.max(1, Math.round(cv.clientHeight * dpr));
  cv.width = base.width = W; cv.height = base.height = H;
  drawStatic();
}
new ResizeObserver(resize).observe(cv);
const PAD = () => 46 * dpr;
function drawStatic() {
  if (!R || !W) return;
  const A = AREA(), L = PAD(), w = W - L - 8 * dpr, X = (t) => L + t / R.dur * w;
  bg.fillStyle = '#07080b'; bg.fillRect(0, 0, W, H);
  bg.font = `${11 * dpr}px "IBM Plex Mono", monospace`; bg.textBaseline = 'middle';
  // przebieg
  { const [y0, y1] = A.wave, mid = (y0 + y1) / 2, h = (y1 - y0) / 2 * 0.9, x = R.samples, n = x.length;
    bg.strokeStyle = 'rgba(224,176,74,0.8)'; bg.beginPath();
    for (let px = 0; px < w; px++) { let lo = 0, hi = 0; const a = Math.floor(px / w * n), b = Math.floor((px + 1) / w * n); for (let i = a; i < b; i++) { if (x[i] < lo) lo = x[i]; if (x[i] > hi) hi = x[i]; } bg.moveTo(L + px + 0.5, mid - hi * h); bg.lineTo(L + px + 0.5, mid - lo * h + 1); }
    bg.stroke(); }
  // spektrogram
  { const [y0, y1] = A.spec; bg.imageSmoothingEnabled = true; bg.drawImage(specImg, L, y0, w, y1 - y0);
    bg.fillStyle = '#7f8a98'; bg.textAlign = 'right';
    for (let k = 1; k < 8; k++) { const y = y1 - k / 8 * (y1 - y0); bg.fillText(`${k}k`, L - 6 * dpr, y); bg.fillRect(L - 4 * dpr, y, 3 * dpr, 1); }
    if (S.showF) {
      const col = ['#ff6b5a', '#ffd166', '#6be0ff'];
      for (let k = 0; k < 3; k++) {
        bg.fillStyle = col[k];
        for (const p of R.tracks) if (p.v && p.F[k] < FMAX) bg.fillRect(X(p.t) - 1 * dpr, y1 - p.F[k] / FMAX * (y1 - y0) - 1 * dpr, 2.2 * dpr, 2.2 * dpr);
      }
    } }
  // ton
  { const [y0, y1] = A.f0, vs = R.tracks.filter((p) => p.v); bg.fillStyle = '#7f8a98'; bg.textAlign = 'right';
    if (vs.length) {
      const lo = Math.min(...vs.map((p) => p.f0)) * 0.85, hi = Math.max(...vs.map((p) => p.f0)) * 1.1, Y = (f) => y1 - (f - lo) / (hi - lo) * (y1 - y0);
      bg.fillText(`${Math.round(hi)} Hz`, L - 6 * dpr, y0 + 6 * dpr); bg.fillText(`${Math.round(lo)}`, L - 6 * dpr, y1 - 6 * dpr);
      bg.fillStyle = '#e0b04a';
      for (const p of vs) bg.fillRect(X(p.t) - dpr, Y(p.f0) - dpr, 2 * dpr, 2 * dpr);
    }
    bg.strokeStyle = 'rgba(255,255,255,0.08)'; bg.strokeRect(L, y0, w, y1 - y0); }
  // głoski
  { const [y0, y1] = A.ph; bg.textAlign = 'center';
    for (const p of R.phones) {
      if (p.s === '_') continue;
      const a = X(p.t0), b = X(p.t1);
      bg.fillStyle = p.stress ? 'rgba(224,176,74,0.28)' : 'rgba(255,255,255,0.05)'; bg.fillRect(a + 0.5, y0, b - a - 1, y1 - y0);
      if (b - a > 7 * dpr) { bg.fillStyle = p.stress ? '#ffd98a' : '#c8d0da'; bg.fillText(IPA[p.s] || p.s, (a + b) / 2, (y0 + y1) / 2); }
    } }
  // wyrazy
  { const [y0, y1] = A.words; bg.textAlign = 'center';
    for (const wd of R.words) {
      const a = X(wd.t0), b = X(wd.t1);
      bg.fillStyle = 'rgba(95,140,200,0.16)'; bg.fillRect(a + 0.5, y0 + 2 * dpr, b - a - 1, y1 - y0 - 4 * dpr);
      bg.fillStyle = '#eef2f6'; bg.save(); bg.beginPath(); bg.rect(a, y0, b - a, y1 - y0); bg.clip(); bg.fillText(wd.text, (a + b) / 2, (y0 + y1) / 2); bg.restore();
    } }
  bg.fillStyle = '#7f8a98'; bg.textAlign = 'left';
  bg.fillText(tr('pitch'), 4 * dpr, (A.f0[0] + A.f0[1]) / 2); bg.fillText(tr('sounds'), 4 * dpr, (A.ph[0] + A.ph[1]) / 2); bg.fillText(tr('words'), 4 * dpr, (A.words[0] + A.words[1]) / 2);
  drawHead(-1);
}
function drawHead(force) {
  g.drawImage(base, 0, 0);
  if (force === -1 || !src || !R) return;
  const t = mixer().ctx.currentTime - t0; if (t < 0 || t > R.dur) return;
  const x = PAD() + t / R.dur * (W - PAD() - 8 * dpr);
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(x, 0, Math.max(1, dpr), H);
}

compute();

// SpeechApi — argumenty sprawdzane przed zmianą stanu; zły argument — błąd z opisem
const fail = (fn, msg) => { throw new Error(`SpeechApi.${fn}: ${msg}`); };
function voiceArg(fn, v) {
  if (v == null) return null;
  if (typeof v !== 'object' || Array.isArray(v)) fail(fn, 'voice — an object { ' + ROWS.map(([k]) => k).join(', ') + ' }');
  for (const k of Object.keys(v)) {
    const row = ROWS.find(([r]) => r === k); if (!row) fail(fn, `unknown voice field "${k}" (${ROWS.map(([r]) => r).join(', ')})`);
    if (typeof v[k] !== 'number' || !Number.isFinite(v[k]) || v[k] < row[2] || v[k] > row[3]) fail(fn, `${k} must be a number ${row[2]}…${row[3]} (got ${JSON.stringify(v[k])})`);
  }
  return v;
}
const textArg = (fn, t) => { if (typeof t !== 'string' || !t.trim()) fail(fn, 'a text (up to 600 characters)'); return t.slice(0, 600); };
window.SpeechApi = {
  say(text, voice) { const t = text == null ? null : textArg('say', text), v = voiceArg('say', voice); if (t != null) $('skText').value = t; if (v) { S.voice = normalizeSpeechVoice({ ...S.voice, ...v }); S.preset = ''; $('skPreset').value = ''; fillRows(); } compute(); play(); return this.state(); },
  transcribe(text) { const r = transcribe(textArg('transcribe', text)); return { ipa: r.ipa, sampa: r.sampa }; },
  set(voice) { const v = voiceArg('set', voice); if (!v) fail('set', 'a voice object'); S.voice = normalizeSpeechVoice({ ...S.voice, ...v }); S.preset = ''; $('skPreset').value = ''; fillRows(); compute(); return { ...S.voice }; },
  play() { play(); return true; }, stop() { stop(); return true; },
  wav() { return R ? wav(R.samples, R.sr) : null; },
  state() { return R ? { text: S.text, dur: R.dur, ms: Math.round(ms), ipa: R.ipa, sampa: R.sampa, phones: R.phones.filter((p) => p.s !== '_').map((p) => [p.s, +p.t0.toFixed(3), +p.t1.toFixed(3)]), voice: { ...S.voice }, mouth: mouth.state() } : null; },
  frame() { return cv.toDataURL('image/png'); },
};
