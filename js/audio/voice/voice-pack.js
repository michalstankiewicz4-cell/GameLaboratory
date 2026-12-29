// Nagrane głosy odcinków (assets/voices/<nazwa>/: voice.mp3 i voice.json z czasami głosek; robi je tools/voice/build.mjs).
// Kwestia bez nagrania zostaje przy głosie SpeechKit. Nazwa: małe litery, cyfry i myślniki.
//   loadPack(name) → Promise<pack | null> (raz, potem z pamięci; błąd — wpis w dzienniku i null, a następne wywołanie próbuje znowu)
//   packNow(name) → pack | null | undefined (undefined — jeszcze się wczytuje albo nikt nie prosił; null — ostatnia próba się nie udała)
//   retryPack(name) — zapomina nieudaną próbę (projekt otwierany na nowo pobiera głos jeszcze raz)
//   lineOf(pack, who, text) → { samples, sr, dur, plan: { ev, end } } | null — plan ust jak ze speak() (SpeechKit)
const packs = new Map(), done = new Map();
export const packName = (n) => typeof n === 'string' && n.length <= 60 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(n);

export function loadPack(name) {
  if (!packName(name)) return Promise.resolve(null);
  if (!packs.has(name)) packs.set(name, load(name).then((p) => { done.set(name, p); return p; }, (e) => { if (window.LabLog) window.LabLog.add('error', `Voice “${name}”: ${e.message}`); done.set(name, null); packs.delete(name); return null; }));
  return packs.get(name);
}
export const packNow = (name) => (packName(name) ? done.get(name) : null);
export const retryPack = (name) => { if (done.get(name) === null) done.delete(name); };

async function load(name) {
  const base = new URL(`../../../assets/voices/${name}/`, import.meta.url), get = async (f) => { const r = await fetch(new URL(f, base)); if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`); return r; };
  const j = await (await get('voice.json')).json(); if (!j || !Array.isArray(j.lines)) throw new Error('voice.json: no lines');
  const b = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await (await get('voice.mp3')).arrayBuffer()), all = b.getChannelData(0), sr = b.sampleRate, lines = new Map();
  for (const l of j.lines) {
    if (!l || typeof l.text !== 'string' || !(l.t >= 0) || !(l.dur > 0) || !Array.isArray(l.ev)) continue;
    const a = Math.round(l.t * sr); lines.set(`${l.who}|${l.text}`, { samples: all.slice(a, a + Math.round(l.dur * sr)), sr, dur: l.dur, plan: { ev: l.ev.filter((e) => e && Number.isFinite(e.t)), end: l.dur } });
  }
  return { name, lines };
}
export const lineOf = (pack, who, text) => (pack && pack.lines.get(`${who}|${text}`)) || null;
