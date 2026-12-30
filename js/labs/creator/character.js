// Edytor stworów: postacie prowadzących (js/models/characters/) — oglądanie w całości i po kawałku, rozkładanie na części,
// gesty, siadanie na fotelu studia i mowa (SpeechKit; światło w głowie i ruchy idą za planem wypowiedzi).
// createCharacterStage({ scene, onChange }) → { ids, id, kit, set(id | ''), do({ gesture, sit, explode, part }), say(text), hush(),
//   tick(t), state } — zły argument: błąd z opisem.
import { CHARACTERS, GESTURES, character } from '../../models/characters/index.js';
import { studioChair } from '../../models/studio/furniture.js';
import { speak } from '../../audio/speech/speechkit.js';
import { mixer } from '../../audio/mixer.js';

export { CHARACTERS, GESTURES };
export function createCharacterStage({ scene, onChange = () => {} }) {
  let id = '', kit = null, chair = null, src = null, plan = null, now = () => -1, t0 = 0, T = 0;   // t0 — chwila wybrania gestu
  const state = { gesture: 'rest', sit: false, explode: 0, part: '' };
  const hush = () => { if (src) { try { src.stop(); } catch { /* już skończył */ } src.disconnect(); src = null; } plan = null; };
  const place = () => { if (!kit) return; kit.explode(state.explode); kit.show(state.part || null); chair.group.visible = state.sit && !state.part && state.explode === 0; };
  return {
    ids: CHARACTERS.map((c) => c.id), state, hush,
    get id() { return id; }, get kit() { return kit; }, get speaking() { return !!plan; },
    set(v = '') {
      if (v !== '' && (typeof v !== 'string' || !character(v))) throw new Error(`creatorLab.character: no character "${String(v)}" (there are: ${CHARACTERS.map((c) => c.id).join(', ')}, or '' — the creature editor)`);
      if (v === id) return;
      const next = v ? character(v).build() : null; if (v && !chair) { chair = studioChair({ color: 'teal' }); scene.add(chair.group); }   // najpierw nowa postać: gdy się nie zbuduje, zostaje poprzednia
      hush(); if (kit) { scene.remove(kit.group); kit.dispose(); } kit = next; id = v; state.part = ''; if (kit) { scene.add(kit.group); place(); }
      if (chair && !id) chair.group.visible = false; onChange();
    },
    do(o = {}) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error("creatorLab.act: an object, e.g. { gesture: 'think', sit: true, explode: 0.5, part: 'eye' }");
      const ok = { gesture: (v) => typeof v === 'string' && Object.hasOwn(GESTURES, v), sit: (v) => typeof v === 'boolean', explode: (v) => typeof v === 'number' && v >= 0 && v <= 1, part: (v) => v === '' || (!!kit && kit.parts.some((p) => p.id === v)) };
      for (const [k, v] of Object.entries(o)) if (!Object.hasOwn(ok, k) || !ok[k](v)) throw new Error(`creatorLab.act: ${k} = ${String(v)} (gesture: ${Object.keys(GESTURES).join(' | ')}; sit: true / false; explode: 0…1; part: a part's id or '')`);
      if (o.gesture !== undefined) t0 = T;
      Object.assign(state, o); place(); onChange();
    },
    say(text) {
      if (typeof text !== 'string') throw new Error('creatorLab.say: a text (Polish)');
      if (!kit || !text.trim()) return 0; hush();
      const R = speak(text.trim().slice(0, 400), character(id).voice), mx = mixer(); mx.unlock();
      const ctx = mx.ctx, b = ctx.createBuffer(1, R.samples.length, R.sr); b.copyToChannel(R.samples, 0);
      const s = src = ctx.createBufferSource(); s.buffer = b; s.connect(mx.bus('voice')); const t0 = ctx.currentTime + 0.05; s.start(t0); s.onended = () => { if (src === s) hush(); };
      plan = R.plan; now = () => ctx.currentTime - t0; return R.dur;
    },
    tick(t) { T = t; if (kit) kit.animate(t, { gesture: state.gesture, since: state.gesture === 'present' ? (t - t0) % 5 : t - t0, sit: state.sit ? 1 : 0, plan, at: plan ? now() : undefined }); },
  };
}
