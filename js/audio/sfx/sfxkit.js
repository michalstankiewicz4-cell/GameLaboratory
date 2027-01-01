// SfxKit — efekty dźwiękowe i otoczenie, bez plików (laboratorium efektów: labs/sound-effects.html). Grają przez
// mikser silnika (js/audio/mixer.js): efekty na szynie sfx, dźwięki ciągłe i tła miejsc na szynie ambience, w miejscu
// (dźwięk przestrzenny) albo wprost.
// Źródła: strzał, plusk, trafienie, wybuch, dzwonek, naprawa, klik — z gry Battle (js/core/sound.js, szum filtrowany
// i tony); stuki metalu, drewna, zderzaka, łańcucha i pisk koła na szynie — z aTrain (js/app.js, składowe
// nieharmoniczne + szum, siła uderzenia zmienia barwę); grzmot — z RainKit (js/envs/sky/rainkit.js). Reszta nowa.
//
// SOUNDS: id → { label, labelPl, cat, loop, params: { nazwa: [etykieta, min, max, krok, domyślnie] }, … }
//   jednorazowe (loop: false) — play(); ciągłe (loop: true) — start() → { set(params), stop() }
// Dźwięk jako dane (zasób „sound”): { sound: id, params, gain }; tło miejsca (zasób „ambience”): { layers: [{ sound,
//   params, level, every: [od, do] s — dla jednorazowych (np. ptaki), spread — rozrzut miejsc 0…1 }] }
// Mechanizmy (drzwi, właz, hydraulika) — dźwięki modeli (zdarzenia onSound, js/models/shared/sound-events.js).
// play(opis, { at, ref, bus, gain, when }) · start(opis, { at, ref, bus, gain }) → { set(params, poziom), move(at), volume(v), stop() }
// · ambience(opis | id) → { set(warstwa, poziom), stop() }
// AMBIENCES — gotowe tła: las, park w mieście, brzeg morza, burza, noc, ognisko.
import { mixer } from '../mixer.js';
import { SOUNDS, normalizeSound } from './sfxkit/sounds.js';
import { LOOP } from './sfxkit/loops.js';
import { ONE } from './sfxkit/one-shots.js';
import { gainN } from './sfxkit/synth.js';
export { CATS, REF, SOUNDS, SOUND_IDS, defaults, normalizeSound, refOf } from './sfxkit/sounds.js';

/** Dźwięk ciągły zbudowany w podanym kontekście (np. OfflineAudioContext — ścieżka dźwiękowa filmu liczona offline,
 *  js/render/film/sound.js): → { set(params), tick(t), nodes }; wyjście do węzła out. Bez miksera i bez zegara. */
export function loopInto(ctx, out, d0) {
  const d = normalizeSound(typeof d0 === 'string' ? { sound: d0 } : d0);
  if (!SOUNDS[d.sound] || !SOUNDS[d.sound].loop) throw new Error(`SfxKit.loopInto: „${d.sound}” nie jest dźwiękiem ciągłym`);
  const inner = LOOP[d.sound](ctx, out, d.params); inner.set(d.params);
  return { set(params = {}) { d.params = normalizeSound({ sound: d.sound, params: { ...d.params, ...params } }).params; inner.set(d.params); }, tick: (t) => inner.tick(t), nodes: inner.nodes };
}

/** Dźwięk jednorazowy do podanego kontekstu i wyjścia w chwili t (ścieżka filmu liczona offline) → długość (s). */
export function oneInto(ctx, out, t, d0) {
  const d = normalizeSound(typeof d0 === 'string' ? { sound: d0 } : d0); if (!ONE[d.sound]) throw new Error(`SfxKit.oneInto: „${d.sound}” nie jest dźwiękiem jednorazowym`);
  return ONE[d.sound](ctx, out, t, d.params);
}

/* ---------------- odtwarzanie ---------------- */
// wyjście: szyna miksera, w miejscu (at: [x, y, z]; ref — odległość pełnej głośności, m) albo wprost; gain — głośność
// tego dźwięku; g.pan — źródło w przestrzeni (do przesuwania), gdy jest
function outFor(at, bus, gain, ref) {
  const mx = mixer(), ctx = mx.ctx, g = gainN(ctx, gain);
  if (at) { g.pan = mx.at(at, bus, ref ? { ref } : undefined); g.connect(g.pan); } else g.connect(mx.bus(bus));
  return g;
}
/** Dźwięk jednorazowy: opis { sound, params, gain } albo id. → { end } (czas końca w sekundach kontekstu). */
export function play(d0, { at = null, bus = 'sfx', gain = 1, when = 0, ref = 0 } = {}) {
  const d = normalizeSound(typeof d0 === 'string' ? { sound: d0 } : d0), def = SOUNDS[d.sound], mx = mixer(), ctx = mx.ctx;
  mx.unlock();
  when = Number.isFinite(when) && when > 0 ? when : 0;
  if (def.loop) { const h = start(d, { at, ref, bus: bus === 'sfx' ? 'ambience' : bus, gain, when }); setTimeout(() => h.stop(), (when + 4) * 1000); return { end: ctx.currentTime + when + 4, handle: h }; }
  const out = outFor(at, bus, d.gain * gain, ref), t = ctx.currentTime + 0.02 + when, len = ONE[d.sound](ctx, out, t, d.params);
  setTimeout(() => { try { out.disconnect(); if (out.pan) out.pan.disconnect(); } catch { /* już */ } }, (len + when + 1) * 1000);
  return { end: t + len };
}
const live = new Set();
let ticker = 0;
function ensureTicker() {
  if (ticker) return;
  ticker = setInterval(() => { const ctx = mixer().ctx, t = ctx.currentTime; for (const h of live) h.tick(t); if (!live.size) { clearInterval(ticker); ticker = 0; } }, 100);
}
/** Dźwięk ciągły (albo tło jednorazowych co jakiś czas): → { set(params), move(at), stop(fade), playing }. */
// odstęp tła [od, do] s: skończone, 0,2–600 s, do ≥ od (zły — domyślny [3, 9]); uchwyt zawsze gra dalej
const everyOf = (e) => (Array.isArray(e) && e.length === 2 && e.every((v) => Number.isFinite(v) && v >= 0.2 && v <= 600) && e[1] >= e[0] ? e : null);
export function start(d0, { at = null, bus = 'ambience', gain = 1, every = null, spread = 0, ref = 0, when = 0 } = {}) {
  every = everyOf(every); spread = Number.isFinite(spread) ? Math.max(0, Math.min(1, spread)) : 0;
  const d = normalizeSound(typeof d0 === 'string' ? { sound: d0 } : d0), def = SOUNDS[d.sound], mx = mixer(), ctx = mx.ctx;
  mx.unlock();
  const out = outFor(at, bus, 0, ref), level = () => d.gain * gain, from = ctx.currentTime + (Number.isFinite(when) && when > 0 ? when : 0), now = () => Math.max(from, ctx.currentTime);   // from — cisza do tej chwili (when)
  out.gain.setTargetAtTime(level(), from, 0.3);
  let inner = null, next = 0;
  if (def.loop) inner = LOOP[d.sound](ctx, out, d.params);
  if (inner) inner.set(d.params);
  const h = {
    playing: true,
    tick(t) {
      if (inner) inner.tick(t);
      else if (t >= next) {   // jednorazowy co [od, do] s (ptaki w tle), w losowym miejscu w stereo (spread)
        const [a, b] = every || [3, 9], o2 = ctx.createStereoPanner(); o2.pan.value = (Math.random() * 2 - 1) * spread; o2.connect(out);
        const len = ONE[d.sound](ctx, o2, t + 0.05, d.params); next = t + len + a + Math.random() * (b - a);
        setTimeout(() => { try { o2.disconnect(); } catch { /* już */ } }, (len + 1) * 1000);
      }
    },
    set(params = {}, g = null) { d.params = normalizeSound({ sound: d.sound, params: { ...d.params, ...(params && typeof params === 'object' ? params : {}) } }).params; if (Number.isFinite(g) && g >= 0 && g <= 4) gain = g; if (inner) inner.set(d.params); out.gain.setTargetAtTime(level(), now(), 0.2); },
    move(p) { if (out.pan) mx.move(out.pan, p); },   // źródło w przestrzeni (at): nowe położenie
    volume(v) { d.gain = Math.max(0, Math.min(2, +v || 0)); out.gain.setTargetAtTime(level(), now(), 0.2); },
    stop(fade = 0.6) {
      if (!h.playing) return; h.playing = false; live.delete(h);
      const t = ctx.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, fade / 3);
      setTimeout(() => { if (inner) for (const n of inner.nodes) { try { n.stop(); } catch { /* już */ } } try { out.disconnect(); if (out.pan) out.pan.disconnect(); } catch { /* już */ } }, fade * 1000 + 200);
    },
  };
  if (!inner) next = from + Math.random() * ((every || [3, 9])[0]);
  live.add(h); ensureTicker();
  return h;
}

/* ---------------- tła miejsc ---------------- */
const L = (sound, params, level, every, spread) => ({ sound, params, level, ...(every ? { every } : {}), ...(spread != null ? { spread } : {}) });
export const AMBIENCES = {
  forest: { label: 'Forest by day', labelPl: 'Las za dnia', layers: [L('wind', { strength: 0.25, gusts: 0.5 }, 0.7), L('bird', { species: 2, pitch: 1 }, 0.8, [3, 9], 0.8), L('bird', { species: 1, pitch: 1 }, 0.6, [6, 15], 0.8), L('stream', { flow: 0.3 }, 0)] },
  park: { label: 'City park', labelPl: 'Park w mieście', layers: [L('city', { traffic: 0.4 }, 0.6), L('bird', { species: 0, pitch: 1 }, 0.7, [2, 6], 0.9), L('bird', { species: 4, pitch: 1 }, 0.5, [10, 25], 0.7), L('wind', { strength: 0.15, gusts: 0.3 }, 0.5)] },
  seaside: { label: 'Seaside', labelPl: 'Brzeg morza', layers: [L('sea', { strength: 0.6, period: 8 }, 1), L('wind', { strength: 0.45, gusts: 0.6 }, 0.6), L('bird', { species: 3, pitch: 1 }, 0.7, [4, 12], 0.9)] },
  storm: { label: 'Storm', labelPl: 'Burza', layers: [L('rain', { intensity: 0.9 }, 1), L('wind', { strength: 0.8, gusts: 0.9 }, 0.8), L('thunder', { distance: 0.4 }, 0.9, [8, 20], 0.6)] },
  night: { label: 'Summer night', labelPl: 'Letnia noc', layers: [L('crickets', { density: 0.6 }, 0.8), L('wind', { strength: 0.12, gusts: 0.3 }, 0.5), L('bird', { species: 5, pitch: 1 }, 0.6, [10, 25], 0.7)] },
  campfire: { label: 'Campfire', labelPl: 'Ognisko', layers: [L('fire', { size: 0.4 }, 1), L('crickets', { density: 0.4 }, 0.4), L('wind', { strength: 0.15, gusts: 0.4 }, 0.4)] },
};
export function normalizeAmbience(a = {}) {
  if (!a || typeof a !== 'object') a = {};
  const layers = (Array.isArray(a.layers) ? a.layers : []).filter((l) => l && typeof l === 'object' && typeof l.sound === 'string' && Object.hasOwn(SOUNDS, l.sound)).slice(0, 12).map((l) => {   // warstwa null / nie obiekt — odpada
    const s = normalizeSound({ sound: l.sound, params: l.params });
    const fin = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && Number.isFinite(+v) ? +v : d);   // NaN, tekst → wartość domyślna
    const out = { sound: s.sound, params: s.params, level: Math.max(0, Math.min(1.5, fin(l.level ?? 1, 1))) };
    if (!SOUNDS[l.sound].loop) { const e = Array.isArray(l.every) ? l.every : [4, 12]; out.every = [Math.min(600, Math.max(0.5, fin(e[0], 4) || 4)), Math.min(600, Math.max(1, fin(e[1], 12) || 12))].sort((a, b) => a - b);   // od–do rosnąco: inaczej start() wziąłby domyślny odstęp
      out.spread = Math.max(0, Math.min(1, fin(l.spread ?? 0.7, 0.7))); }
    return out;
  });
  return { layers };
}
/** Tło miejsca: warstwy grają razem na szynie otoczenia. → { layers: [uchwyt], set(i, poziom), move(at), stop() } */
export function ambience(a0, { at = null, ref = 0 } = {}) {
  const a = normalizeAmbience(typeof a0 === 'string' ? (Object.hasOwn(AMBIENCES, a0) ? AMBIENCES[a0] : null) : a0);
  const hs = a.layers.map((l) => start({ sound: l.sound, params: l.params }, { at, ref, bus: 'ambience', gain: l.level, every: l.every, spread: l.spread }));
  return { def: a, layers: hs, 
    // poziom warstwy i (0…1.5, jak w opisie tła); zły numer albo poziom — błąd, nic się nie zmienia
    set(i, level) {
      if (!hs[i]) throw new Error(`ambience.set: a layer number from 0 to ${hs.length - 1}`);
      if (!(typeof level === 'number' && Number.isFinite(level) && level >= 0 && level <= 1.5)) throw new Error('ambience.set: level — a number from 0 to 1.5');
      hs[i].set({}, level); a.layers[i].level = level;
    }, move(p) { hs.forEach((h) => h.move(p)); }, stop(fade = 1.2) { hs.forEach((h) => h.stop(fade)); } };
}
export const stopAll = (fade = 0.5) => { for (const h of [...live]) h.stop(fade); };
