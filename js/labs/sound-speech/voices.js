// Laboratorium mowy, tryb „Głosy postaci” (labs/sound-speech.html?mode=voices): VoiceKit (js/audio/voice/voicekit.js) przez mikser silnika (szyna mowy,
// js/audio/mixer.js). Okna: Tekst (tekst i gotowe kwestie), Głos (rodzaj: mowa przeglądarki, głos syntetyczny, szept;
// język, głos, tempo, wysokość; wysokość głosu, krtań, tempo, intonacja, oddech; zapis — zasób „voice”), Efekty głosu
// (radio, robot, echo, odległość; nagranie), Mikser, JSON. Obraz dźwięku w środku. Dla AI: VoiceApi.
import { mixer } from '../../audio/mixer.js';
import { say, silence, voices, normalizeVoice, VOICE_PRESETS } from '../../audio/voice/voicekit.js';
import { soundView } from '../shared/sound-view.js';
import { listAssets, getAsset, saveAsset, removeAsset, onAssetsChange } from '../../scene/assets.js';
import { mouth } from './mouth.js';
import { createRecorder } from '../shared/recorder.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'gameLab.speech.v1';
let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { saved = null; }
const L = { src: 'preset:villager', voice: null, text: 'Hello, traveller. The bridge is closed today. Will you take the long way round?', ...(saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) };
if (typeof L.text !== 'string') L.text = '';
// źródło głosu z zapisu: nic, gotowy głos albo istniejący zapisany — inaczej własny (pusty wybór)
if (typeof L.src !== 'string' || !(L.src === '' || (L.src.startsWith('preset:') && Object.hasOwn(VOICE_PRESETS, L.src.slice(7))) || (L.src.startsWith('asset:') && getAsset('voice', L.src.slice(6))))) L.src = '';
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(L)); } catch { /* prywatny tryb */ } };
const status = (s) => { $('status').textContent = s || ''; };
let voice = normalizeVoice(L.voice || VOICE_PRESETS.villager), current = null;

soundView($('view'), { hint: 'SAY SOMETHING|a voice made live, here, from code' });

const LINES = ['Hello, traveller. The bridge is closed today.', 'Procedure ready. Orbit stable.', 'Dzień dobry! Gdzie jest dworzec?', 'Watch out! They are coming!', 'Are you sure about that?', 'Signal lost. Repeat, signal lost.'];
const LANGS = [['pl-PL', 'Polski'], ['en-GB', 'English (UK)'], ['en-US', 'English (US)'], ['de-DE', 'Deutsch'], ['fr-FR', 'Français'], ['es-ES', 'Español'], ['it-IT', 'Italiano'], ['uk-UA', 'Українська'], ['ja-JP', '日本語']];
LANGS.forEach(([v, n]) => $('lang').append(new Option(n, v)));
$('lines').replaceChildren(...LINES.map((t) => { const b = el('button', { type: 'button', textContent: t.length > 26 ? t.slice(0, 24) + '…' : t, title: t }); b.onclick = () => { $('text').value = t; L.text = t; save(); speakNow(); }; return b; }));

function fillPresets() {
  const s = $('preset'); s.replaceChildren();
  const g1 = el('optgroup', { label: 'Ready' }); Object.entries(VOICE_PRESETS).forEach(([id, p]) => g1.append(new Option(p.label, 'preset:' + id))); s.append(g1);
  const names = listAssets('voice'); if (names.length) { const g2 = el('optgroup', { label: 'Saved' }); names.forEach((n) => g2.append(new Option(n, 'asset:' + n))); s.append(g2); }
  s.value = L.src; if (s.value !== L.src) s.value = '';
}
function fillVoices() {
  const vs = voices(voice.lang), s = $('voiceSel');
  s.replaceChildren(new Option(vs.length ? '(the first for this language)' : '(no voice for this language — the system default)', ''), ...vs.map((v) => new Option(`${v.name}${v.localService ? '' : ' (online)'}`, v.name)));
  s.value = voice.voice; if (s.value !== voice.voice) s.value = '';
}
if (typeof speechSynthesis !== 'undefined') speechSynthesis.addEventListener('voiceschanged', fillVoices);
const NUM = [['rate', 2], ['pitch', 2], ['hz', 0, ' Hz'], ['size', 2], ['speed', 2], ['melody', 2], ['breath', 2]];
const FX = [['fxRadio', 'radio'], ['fxRobot', 'robot'], ['fxEcho', 'echo'], ['fxFar', 'far']];
function show() {
  $('mode').value = voice.mode; $('lang').value = voice.lang;
  $('speechBox').hidden = voice.mode !== 'speech'; $('formantBox').hidden = voice.mode === 'speech';
  for (const id of ['hz', 'size', 'melody', 'breath']) $(id).closest('.row').hidden = voice.mode === 'whisper';
  for (const [k, d, u] of NUM) { $(k).value = voice[k]; $(k + 'V').textContent = (+voice[k]).toFixed(d) + (u || ''); }
  for (const [id, k] of FX) { $(id).value = voice.fx[k]; $(id + 'V').textContent = Math.round(voice.fx[k] * 100) + ' %'; $(id).disabled = voice.mode === 'speech'; }
  $('rec').disabled = recorder.active || voice.mode === 'speech';
  $('name').value = L.src.startsWith('asset:') ? L.src.slice(6) : '';
  $('jsonText').value = JSON.stringify(voice, null, 1);
  fillVoices();
}
const changed = () => { voice = normalizeVoice(voice); L.voice = voice; save(); $('jsonText').value = JSON.stringify(voice, null, 1); };
for (const [k, d, u] of NUM) $(k).oninput = () => { voice[k] = +$(k).value; $(k + 'V').textContent = (+$(k).value).toFixed(d) + (u || ''); changed(); };
for (const [id, k] of FX) $(id).oninput = () => { voice.fx[k] = +$(id).value; $(id + 'V').textContent = Math.round(voice.fx[k] * 100) + ' %'; changed(); };
$('mode').onchange = () => { voice.mode = $('mode').value; changed(); show(); };
$('lang').onchange = () => { voice.lang = $('lang').value; voice.voice = ''; changed(); fillVoices(); };
$('voiceSel').onchange = () => { voice.voice = $('voiceSel').value; changed(); };
$('preset').onchange = () => {
  const v = $('preset').value; L.src = v;
  voice = normalizeVoice(v.startsWith('asset:') ? getAsset('voice', v.slice(6)) || {} : VOICE_PRESETS[v.slice(7)]); L.voice = voice; save(); show();
};
$('text').value = L.text; $('text').oninput = () => { L.text = $('text').value; save(); };

/* ---------------- mówienie ---------------- */
function speakNow() {
  const mx = mixer(); mx.unlock();
  if (current) current.stop();
  current = null;
  const text = $('text').value.trim(); if (!text) { status('Write something to say.'); return null; }
  current = say(mx.ctx, mx.bus('voice'), text, voice, { mix: mx });
  // usta (okno Usta): plan głosu syntetycznego; szept i mowa przeglądarki nie mają planu — usta stoją
  const c = current; mouth.speak(c.plan, () => mx.ctx.currentTime - c.start);
  if (voice.mode === 'speech' && !c.utterance) { current = null; status('This browser has no speech of its own: pick another kind of voice.'); return null; }
  status(voice.mode === 'speech' ? 'speaking (browser speech)' : `speaking · ${(current.end - mx.ctx.currentTime).toFixed(1)} s`);
  return current;
}
$('say').onclick = speakNow;
$('hush').onclick = () => { silence(); if (current) current.stop(); current = null; mouth.speak(null); status('quiet'); };
addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); speakNow(); } });

// nagranie następnej kwestii (głos syntetyczny i szept: wyjście miksera)
const recorder = createRecorder({ onState(state, info) {
  if (state !== 'rec') clearTimeout(recStop);
  $('recState').textContent = state === 'rec' ? 'Recording…' : state === 'saved' ? 'Saved: ' + info : 'Not recorded: ' + info;
  $('rec').disabled = state === 'rec' || voice.mode === 'speech';
} });
let recStop = 0;
$('rec').onclick = () => {
  if (recorder.active) return;
  if (voice.mode === 'speech') { $('recState').textContent = 'The browser speaks past the mixer: this voice cannot be recorded here.'; return; }
  if (!$('text').value.trim()) { status('Write something to say.'); return; }
  const mx = mixer(); mx.unlock();
  if (!recorder.start(mx.stream, { name: `voice-${voice.mode}-${Date.now()}` })) return;
  const c = speakNow(); recStop = setTimeout(() => recorder.stop(), c && c.end ? (c.end - mx.ctx.currentTime + 1.2) * 1000 : 3000);
};

/* ---------------- zapis i opis ---------------- */
$('save').onclick = () => { const n = $('name').value.trim(); if (!n) { status('Give the voice a name first.'); return; } if (!saveAsset('voice', n, { ...voice, label: n })) { status('Not saved: the browser did not let me save (storage full or blocked).'); return; } L.src = 'asset:' + n; save(); fillPresets(); status(`Saved: ${n} (asset "voice").`); };
$('del').onclick = () => { if (!L.src.startsWith('asset:')) { status('A ready voice cannot be deleted.'); return; } if (!removeAsset('voice', L.src.slice(6))) { status('Not deleted: the browser did not let me save (storage full or blocked).'); return; } L.src = 'preset:villager'; save(); fillPresets(); $('preset').onchange(); };
onAssetsChange(fillPresets);
$('jsonApply').onclick = () => { try { voice = normalizeVoice(JSON.parse($('jsonText').value)); L.voice = voice; L.src = ''; save(); show(); fillPresets(); $('jsonMsg').textContent = 'Applied.'; } catch (e) { $('jsonMsg').textContent = 'Not applied: ' + e.message; } };
$('jsonCopy').onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify(voice, null, 1)); $('jsonMsg').textContent = 'Copied.'; } catch { $('jsonMsg').textContent = 'Copy it from the box.'; } };

/* ---------------- dla AI ---------------- */
// VoiceApi: say(tekst, głos?) — powiedz (głos: opis VoiceKit albo bieżący) → { seconds } albo { browser: true } (mówi
// przeglądarka) albo { browser: false } (przeglądarka nie ma mowy — nic nie słychać); voice — bieżący opis; presets; voices(język)
// — głosy przeglądarki; save(nazwa) — zasób „voice”
window.VoiceApi = {
  say: (text, v) => { if ((typeof text !== 'string' || !text.trim()) && !(typeof text === 'number' && Number.isFinite(text))) throw new Error('say: a text'); if (v != null && (typeof v !== 'object' || Array.isArray(v))) throw new Error('say: voice — an object'); if (v) { voice = normalizeVoice(v); show(); } $('text').value = String(text); const c = speakNow(); if (!c) return { browser: false }; return c.end ? { seconds: +(c.end - mixer().ctx.currentTime).toFixed(2) } : { browser: true }; },
  get voice() { return { ...voice, fx: { ...voice.fx } }; },
  presets: Object.fromEntries(Object.entries(VOICE_PRESETS).map(([k, p]) => [k, p.label])),
  voices: (lang) => voices(lang).map((v) => ({ name: v.name, lang: v.lang })),
  save: (n) => { if (typeof n !== 'string' || !n.trim()) throw new Error('save: a voice name — a text'); n = n.trim(); const ok = saveAsset('voice', n, { ...voice, label: n }); fillPresets(); return ok; },
};
function apiTab() {
  if (!window.LabConsole) return;
  const box = el('div', { className: 'sndApi' }), ta = el('textarea', { className: 'mono', rows: 3, spellcheck: false });
  ta.value = JSON.stringify({ text: 'Halt! Who goes there?', voice: { mode: 'formant', hz: 95, size: 1.3, fx: { radio: 0.8 } } });
  const out = el('p', { className: 'note', textContent: '{ text, voice } as JSON.' }), go = el('button', { type: 'button', textContent: 'Say (VoiceApi.say)' });
  go.onclick = () => { try { const j = JSON.parse(ta.value); out.textContent = JSON.stringify(window.VoiceApi.say(j.text, j.voice)); } catch (e) { out.textContent = 'Error: ' + e.message; } };
  box.append(ta, go, out); window.LabConsole.addTab({ id: 'voiceapi', title: 'API', titlePl: 'API', el: box });
}
if (window.LabConsole) apiTab(); else addEventListener('load', apiTab);

fillPresets(); show();
window.__speech = { get voice() { return voice; }, mixer: mixer() };
