// SoundtrackKit — ścieżka dźwiękowa filmu liczona offline (OfflineAudioContext), szybciej niż w czasie rzeczywistym
// i dokładnie w czasie filmu: dźwięki ciągłe SfxKit (silnik, wiatr…) w miejscach w świecie, słuchacz w kamerze ujęcia.
// Co krok (domyślnie 1/50 s) kontekst staje (suspend), dostaje nowe parametry dźwięków, głośność z odległości
// (to samo prawo co mikser: pełna do ref, dalej ref / (ref + 1,2 · (d − ref))) i stronę w stereo, i liczy dalej.
// renderSoundtrack({ duration, sampleRate, step, listener(t) → { position, quaternion },
//   sources: [{ sound, params(t) → {…}, at(t) → Vector3 | null (null — bez miejsca, np. wiatr wokół), gain, ref }],
//   shots: [{ start, sound: { sound, params }, at(t) → Vector3 | null, ref, gain }] — dźwięki jednorazowe SfxKit w chwili filmu,
//   gain(t) — głośność całości 0…1 (np. wyciszenie razem z obrazem),
//   voices: [{ start (s filmu), speech: { samples, sr } (SpeechKit) albo text, plan, voice, seed (VoiceKit babble),
//   from — s od początku próbek, dur — tyle z nich (bez — do końca): kwestia ucięta montażem,
//   at(t) → Vector3, ref, gain }] — kwestie z miejsca głowy mówiącego }) → AudioBuffer
import * as THREE from '../../../vendor/three/three.module.js';
import { loopInto, oneInto } from '../../audio/sfx/sfxkit.js';
import { babble } from '../../audio/voice/voicekit.js';

const ROLLOFF = 1.2;   // jak js/audio/mixer.js
export const distanceGain = (d, ref) => (d <= ref ? 1 : ref / (ref + ROLLOFF * (d - ref)));

export const SOUND_MAX = 3600;   // najdłuższa ścieżka dźwiękowa (s)
export function checkSoundLength(s) { if (!(s > 0 && s <= SOUND_MAX)) throw new Error(`Film z dźwiękiem może mieć najwyżej ${SOUND_MAX / 60} min (ten ma ${(s / 60).toFixed(1)} min) — skróć go albo wyłącz dźwięk.`); }

export async function renderSoundtrack({ duration, sampleRate = 48000, step = 1 / 50, listener, sources = [], gain = null, voices = [], shots = [] }) {
  checkSoundLength(duration);
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * sampleRate), sampleRate);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
  const master = ctx.createGain(); master.gain.value = 0.8; master.connect(comp); comp.connect(ctx.destination);
  const live = sources.map((s) => {
    const g = ctx.createGain(); g.gain.value = 0; const pan = ctx.createStereoPanner(); g.connect(pan); pan.connect(master);
    const h = loopInto(ctx, g, { sound: s.sound, params: s.params ? s.params(0) : {} });
    return { s, g, pan, h };
  });
  for (const vo of voices) {
    if (!(vo.start >= 0 && vo.start < duration)) continue;
    const g = ctx.createGain(); g.gain.value = 0; const pan = ctx.createStereoPanner(); g.connect(pan); pan.connect(master);
    if (vo.speech) {   // gotowe próbki (SpeechKit)
      const b = ctx.createBuffer(1, vo.speech.samples.length, vo.speech.sr); b.copyToChannel(vo.speech.samples, 0);
      const src = ctx.createBufferSource(); src.buffer = b;
      const from = vo.from || 0, end = vo.start + (vo.dur ?? Infinity), cut = ctx.createGain(), F = 0.01; src.connect(cut); cut.connect(g);   // ucięcie z krótkim przejściem — bez trzasku
      if (from > 0) { cut.gain.setValueAtTime(0, vo.start); cut.gain.linearRampToValueAtTime(1, vo.start + F); }
      if (end < Infinity) { cut.gain.setValueAtTime(1, Math.max(vo.start + F, end - F)); cut.gain.linearRampToValueAtTime(0, Math.max(vo.start + F, end)); src.start(vo.start, from, vo.dur + F); } else src.start(vo.start, from);
    } else {
      let x = vo.seed >>> 0 || 1; const rand = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
      babble(ctx, g, vo.start, vo.text, { ...vo.voice, plan: vo.plan, rand });
    }
    live.push({ s: { at: vo.at, ref: vo.ref || 1.5, gain: vo.gain ?? 2.2 }, g, pan, h: null });
  }
  for (const s of shots) {
    if (!(s.start >= 0 && s.start < duration)) continue;
    const g = ctx.createGain(); g.gain.value = 0; const pan = ctx.createStereoPanner(); g.connect(pan); pan.connect(master); oneInto(ctx, g, s.start, s.sound); live.push({ s: { at: s.at, ref: s.ref || 2, gain: s.gain ?? 1 }, g, pan, h: null });
  }
  const inv = new THREE.Quaternion(), rel = new THREE.Vector3();
  const update = (t) => {
    const L = listener(t); inv.copy(L.quaternion).invert();
    for (const x of live) {
      if (x.h) { if (x.s.params) x.h.set(x.s.params(t)); x.h.tick(t); }
      let gv = x.s.gain ?? 1, p = 0;
      const at = x.s.at ? x.s.at(t) : null;
      if (at) {
        rel.copy(at).sub(L.position); const d = rel.length();
        gv *= distanceGain(d, x.s.ref || 10);
        rel.applyQuaternion(inv); p = d > 0.01 ? Math.max(-0.85, Math.min(0.85, rel.x / d)) : 0;   // w prawo od kamery — prawy kanał
      }
      x.g.gain.setTargetAtTime(gv, t, 0.02); x.pan.pan.setTargetAtTime(p, t, 0.02);
    }
    if (gain) master.gain.setTargetAtTime(0.8 * Math.max(0, gain(t)), t, 0.02);
  };
  update(0);
  const q = 128 / sampleRate;   // kontekst staje tylko na granicy bloku 128 próbek
  const end = ctx.length / sampleRate;
  // błąd w kroku (albo odmowa zatrzymania) kończy całość błędem; kontekst zawsze rusza dalej, więc nic nie czeka bez końca
  let last = 0, broken = null, fail; const failed = new Promise((_, no) => { fail = (e) => { broken = e; no(e); }; }); failed.catch(() => {});
  for (let t = step; t < duration; t += step) {
    const tt = Math.round(t / q) * q;
    if (tt <= last || tt >= end) continue;   // granica bloku zaokrąglona do końca nagrania albo dwa razy ta sama — bez zatrzymania
    last = tt;
    ctx.suspend(tt).then(() => { try { if (!broken) update(tt); } catch (e) { fail(e); } return ctx.resume(); }).catch(fail);
  }
  return Promise.race([ctx.startRendering(), failed]);
}
