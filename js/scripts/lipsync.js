// Skrypt „ruch ust” (animacja; z LipsyncKit Tornado.io — js/render/film/lipsync.js, decyzja 6 planu docs/guides/poligon.md):
// usta twarzy LifeKit (js/models/human/face.js) idą za planem wypowiedzi — każda samogłoska ma swój kształt ust
// (otwarcie szczęki, zaokrąglenie warg, rozciągnięcie kącików — jak wizemy), zwarcia p, b i nosówka m zamykają usta,
// f i w przykładają wargę do zębów, przerwy domykają; między kształtami przejście 0,06 s (szczęka ma bezwładność).
// Funkcja czasu, bez pamięci — każda chwila dostaje usta w swojej chwili.
// Plan daje ten, kto mówi: VoiceKit planBabble (głos syntetyczny, js/audio/voice/voicekit.js — say() zwraca plan)
// albo SpeechKit speak().plan (js/audio/speech/speechkit.js) — te same zdarzenia { k: 'v' | 'plos' | 'nas' | 'fric' | 'gap', t, … }.
//   mouthAt(plan, t) → { jawOpen, mouthPucker, mouthSmile } (0…1; t — s od początku wypowiedzi)
//   cfg: { part: 'face' (grupa twarzy z userData.face — LifeKit), channel: 'speech' } — kanał: { plan, at } (bieżąca
//   wypowiedź i chwila w niej) albo nic (usta wracają do spoczynku raz, potem skrypt ich nie rusza)
const VIS = {   // samogłoska → [otwarcie szczęki, zaokrąglenie, rozciągnięcie]
  a: [0.55, 0, 0.05], o: [0.38, 0.5, 0], ó: [0.2, 0.85, 0], u: [0.2, 0.85, 0], e: [0.33, 0, 0.25], i: [0.16, 0, 0.45], y: [0.24, 0, 0.2], ą: [0.36, 0.45, 0], ę: [0.32, 0, 0.2],
};
const REST = [0.02, 0, 0];
const SHAPE = (e) => {
  if (e.k === 'v') return VIS[e.v] || VIS.a;
  if (e.k === 'plos') return 'pb'.includes(e.c) ? [0, 0.1, 0] : [0.12, 0, 0.05];
  if (e.k === 'nas') return e.c === 'm' ? [0, 0.05, 0] : e.c === 'w' ? [0.08, 0.35, 0] : [0.1, 0, 0.05];
  if (e.k === 'fric') return 'fw'.includes(e.c) ? [0.07, 0, 0.1] : 'szcżś'.includes(e.c) ? [0.1, 0.25, 0.1] : [0.12, 0, 0.1];
  return REST;   // przerwa
};
const RAMP = 0.06;
export function mouthAt(plan, t) {
  const ev = plan.ev;
  if (!ev.length || t < -RAMP || t > plan.end + RAMP * 2) return { jawOpen: REST[0], mouthPucker: 0, mouthSmile: 0 };
  // przejście rusza z miejsca, do którego usta doszły (krótka głoska nie zdąży dojść do swojego kształtu); początek
  // liczenia — ostatnia głoska trwająca co najmniej RAMP albo początek wypowiedzi
  let i = -1; for (let k = 0; k < ev.length; k++) { if (ev[k].t <= t) i = k; else break; }
  const after = t > plan.end;
  const go = (from, to, dt) => { const u = Math.min(1, Math.max(0, dt / RAMP)), s = u * u * (3 - 2 * u); return from.map((x, k) => x + (to[k] - x) * s); };
  let j = i; while (j > 0 && ev[j].t - ev[j - 1].t < RAMP) j--;
  let m = j > 0 ? SHAPE(ev[j - 1]) : REST;
  for (; j <= i && j >= 0; j++) m = go(m, SHAPE(ev[j]), (j < i ? ev[j + 1].t : Math.min(t, plan.end)) - ev[j].t);
  if (after) m = go(m, REST, t - plan.end);
  return { jawOpen: m[0], mouthPucker: m[1], mouthSmile: m[2] };
}
const okPlan = (s) => !!s && typeof s === 'object' && s.plan && Array.isArray(s.plan.ev) && Number.isFinite(s.plan.end) && Number.isFinite(s.at);

export const script = {
  id: 'lipsync', kind: 'animation', icon: '👄', file: 'js/scripts/lipsync.js',
  name: 'Lip sync', namePl: 'Ruch ust',
  desc: 'The mouth of a LifeKit face follows a speech plan (VoiceKit or SpeechKit): every vowel has its shape — jaw, rounding, spread; p, b, m close the lips, f, v put the lip to the teeth; 0.06 s transitions. A function of time, no memory.',
  descPl: 'Usta twarzy LifeKit idą za planem wypowiedzi (VoiceKit albo SpeechKit): każda samogłoska ma swój kształt — szczęka, zaokrąglenie, rozciągnięcie; p, b, m zamykają usta, f, w przykładają wargę do zębów; przejścia 0,06 s. Funkcja czasu, bez pamięci.',
  create(ctx, cfg) {
    const name = cfg.part ?? 'face', channel = cfg.channel ?? 'speech';
    if (typeof channel !== 'string' || !channel) throw new Error(`script ${cfg.id || this.id}: channel — the name of a channel`);
    const face = ctx.part(name).userData.face;
    if (!face || typeof face.set !== 'function') throw new Error(`script ${cfg.id || this.id}: part "${name}" is not a LifeKit face (userData.face with set())`);
    let m = { jawOpen: REST[0], mouthPucker: 0, mouthSmile: 0 }, talking = false;
    // usta mowy leżą na wierzchu miny (face.over) i znikają po wypowiedzi; twarz bez warstw — zapis wprost
    const put = () => { const v = { jawOpen: m.jawOpen, mouthPucker: m.mouthPucker, mouthSmileLeft: m.mouthSmile, mouthSmileRight: m.mouthSmile }; if (face.over) { face.over(talking ? v : null); return; } face.set('jawOpen', m.jawOpen); face.set('mouthPucker', m.mouthPucker); face.set('mouthSmileLeft', m.mouthSmile); face.set('mouthSmileRight', m.mouthSmile); };
    return {
      targets: [name],
      update(ch) {
        const s = ch[channel];
        if (okPlan(s)) { m = mouthAt(s.plan, s.at); talking = true; put(); }
        else if (talking) { m = { jawOpen: REST[0], mouthPucker: 0, mouthSmile: 0 }; talking = false; put(); }   // koniec wypowiedzi: wraca mina sprzed niej
      },
      info: () => [['Channel', 'Kanał', channel], ['Speaking', 'Mówi', talking ? 'yes / tak' : 'no / nie'], ['Jaw', 'Szczęka', m.jawOpen.toFixed(2)], ['Rounding', 'Zaokrąglenie', m.mouthPucker.toFixed(2)], ['Spread', 'Rozciągnięcie', m.mouthSmile.toFixed(2)]],
    };
  },
};
