// Odtwarzacz radia: gra stację internetową z listy (STATIONS), plik z dysku albo muzykę z MusicKit — przez mikser
// silnika (szyna muzyki, js/audio/mixer.js). Bez Three.js; model radia (js/models/mech/audio/tube-radio.js) tylko
// mówi, co ustawiono, i pokazuje poziom (magiczne oko).
//   createRadio({ out }) → { tune(src), stop(), setVolume(0…1), level() 0…1, state, title, error, onState, dispose() }
//     src: { kind: 'station', id } | { kind: 'file', file (File albo Blob), name } | { kind: 'music', params, name } | null (cisza)
//     state: 'idle' | 'loading' | 'playing' | 'error'; onState(state, info) — zmiana stanu
// Stacja: najpierw z crossOrigin (dźwięk przez mikser i analizator — magiczne oko); stacja bez zgody CORS gra wprost
// z elementu audio (głośność elementu, oko z przybliżenia). Przeglądarka gra dopiero po geście (klik w gałkę, klawisz).
// Strona, która gra stacje, potrzebuje w CSP media-src z ich hostami (laboratorium mechaniki: labs/mechanics.html).
import { mixer } from './mixer.js';
import { MusicKit } from './musickit/musickit.js';

// stacje (HTTPS, ogólnodostępne strumienie): nazwa, gatunek, adres; host musi być w CSP strony (media-src)
export const STATIONS = [
  { id: 'groovesalad', name: 'SomaFM Groove Salad', genre: 'ambient, downtempo', url: 'https://ice1.somafm.com/groovesalad-128-mp3' },
  { id: 'secretagent', name: 'SomaFM Secret Agent', genre: 'lounge, spy jazz', url: 'https://ice1.somafm.com/secretagent-128-mp3' },
  { id: 'paradise', name: 'Radio Paradise', genre: 'eclectic', url: 'https://stream.radioparadise.com/mp3-128' },
  { id: 'radio357', name: 'Radio 357', genre: 'PL, rock, pop', url: 'https://stream.rcs.revma.com/ye5kghkgcm0uv' },
];
export const STATION_HOSTS = 'https://*.somafm.com https://*.radioparadise.com https://*.rcs.revma.com';

export function createRadio({ out = null } = {}) {
  const mx = mixer();
  let ctx = null, gain = null, an = null, data = null;
  let el = null, srcNode = null, music = null, url = null, direct = false, vol = 0.5, state = 'idle', title = '', error = '', gen = 0;
  const R = { onState: null };
  const emit = (s, info = '') => { state = s; if (s === 'error') error = info; if (R.onState) R.onState(s, info); };
  function graph() {
    if (ctx) return;
    ctx = mx.ctx; gain = ctx.createGain(); gain.gain.value = vol; an = ctx.createAnalyser(); an.fftSize = 512; data = new Uint8Array(an.fftSize);
    gain.connect(an); an.connect(out || mx.bus('music'));
  }
  function stop() {
    gen++;
    if (music) { try { music.stop(); } catch { /* już stoi */ } const m = music; setTimeout(() => { try { m.dispose(); } catch { /* */ } }, 3000); music = null; }
    if (el) { el.pause(); el.removeAttribute('src'); el.load(); el = null; }
    if (srcNode) { try { srcNode.disconnect(); } catch { /* */ } srcNode = null; }
    if (url) { URL.revokeObjectURL(url); url = null; }
    direct = false; title = ''; error = '';
    if (state !== 'idle') emit('idle');
  }
  // element audio: przez mikser (cors — zgoda serwera albo plik lokalny) albo wprost (stacja bez zgody CORS)
  function playElement(href, cors, my) {
    const a = new Audio(); a.preload = 'none'; if (cors) a.crossOrigin = 'anonymous';
    el = a; direct = !cors;
    if (cors) { srcNode = ctx.createMediaElementSource(a); srcNode.connect(gain); } else a.volume = vol;
    a.addEventListener('playing', () => { if (my === gen) emit('playing'); });
    a.addEventListener('waiting', () => { if (my === gen && state !== 'loading') emit('loading'); });
    a.addEventListener('error', () => {
      if (my !== gen) return;
      if (cors && R.retryDirect) { R.retryDirect = false; if (srcNode) { srcNode.disconnect(); srcNode = null; } a.removeAttribute('src'); playElement(href, false, my); return; }
      emit('error', a.error ? `media error ${a.error.code}` : 'cannot play');
    });
    a.src = href;
    a.play().catch((e) => { if (my === gen && e.name !== 'AbortError') emit('error', e.name === 'NotAllowedError' ? 'needs a click first' : e.message); });
  }
  R.tune = function (src) {
    stop();
    if (!src) return;
    graph(); mx.unlock();
    const my = ++gen;
    emit('loading');
    if (src.kind === 'station') {
      const s = STATIONS.find((x) => x.id === src.id); if (!s) { emit('error', `unknown station "${src.id}"`); return; }
      title = s.name; R.retryDirect = true; playElement(s.url, true, my);
    } else if (src.kind === 'file') {
      if (!(src.file instanceof Blob)) { emit('error', 'no file'); return; }
      title = src.name || src.file.name || 'file'; url = URL.createObjectURL(src.file); R.retryDirect = false; playElement(url, true, my);
    } else if (src.kind === 'music') {
      title = src.name || 'MusicKit';
      try { music = MusicKit.create({ params: src.params || {}, ctx, out: gain, mixer: mx }); music.start(); emit('playing'); }
      catch (e) { emit('error', e.message); }
    } else emit('error', `unknown source "${src.kind}"`);
  };
  R.stop = stop;
  R.setVolume = (v) => {
    vol = Math.min(1, Math.max(0, Number.isFinite(v) ? v : vol));
    if (gain) gain.gain.setTargetAtTime(vol, ctx.currentTime, 0.05);
    if (el && direct) el.volume = vol;
  };
  // poziom 0…1: z analizatora (przez mikser) albo przybliżony (stacja grana wprost — bez dostępu do próbek)
  R.level = () => {
    if (state !== 'playing') return 0;
    if (direct) return vol * (0.55 + 0.25 * Math.sin(performance.now() / 180) * Math.sin(performance.now() / 410));
    if (!an) return 0;
    an.getByteTimeDomainData(data); let s = 0; for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; s += v * v; }
    return Math.min(1, Math.sqrt(s / data.length) * 4);
  };
  Object.defineProperties(R, { state: { get: () => state }, title: { get: () => title }, error: { get: () => error }, direct: { get: () => direct } });
  R.dispose = () => { stop(); if (gain) { gain.disconnect(); an.disconnect(); } ctx = null; };
  return R;
}
