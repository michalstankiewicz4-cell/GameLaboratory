// Spis postaci bez modeli (nazwy, głosy, gesty) — dla kodu, który tylko wybiera postać: format filmu (js/render/film/edit.js),
// scenariusz, listy w oknach. Modele: index.js. Nowa postać = wpis tutaj i funkcja budująca w index.js (to samo id).
// voice — głos SpeechKit (js/audio/speech/speechkit.js), liczony w przeglądarce; recorded — głos do nagranych odcinków (Piper:
// model, pitch — wysokość, speed — tempo, fx 'tin' — metalowa głowa, 'ceramic' — sucho i blisko, zza ceramicznego panelu; tools/voice/build.mjs); GESTURES — gesty, które musi znać każda postać.
export const GESTURES = { rest: ['Rest', 'Spokój'], explain: ['Explaining', 'Tłumaczy'], think: ['Thinking', 'Myśli'], inspect: ['Looking closely', 'Ogląda z bliska'], wave: ['Waving', 'Macha'], show: ['Showing a sheet', 'Pokazuje kartkę'], point: ['Pointing', 'Wskazuje'], present: ['Over to the screen', 'Przejście do pokazu'] };
export const CHARACTER_LIST = [
  { id: 'robot-watchmaker', name: 'Claude, a watchmaker', namePl: 'Claude, zegarmistrz', voice: { hz: 118, size: 0.96, tension: 1.05, breath: 0.12, melody: 1.1 },
    recorded: { model: 'pl_PL-darkman-medium', pitch: 0.965, fx: 'tin' } },
  { id: 'studio-robot', name: 'ChatGPT, a studio robot', namePl: 'ChatGPT, robot studyjny', voice: { hz: 121, size: 0.95, speed: 0.93, tension: 1.05, breath: 0.1, melody: 0.9 },
    recorded: { model: 'pl_PL-mc_speech-medium', pitch: 1.05, speed: 0.94, fx: 'ceramic' } },
];
export const listed = (id) => CHARACTER_LIST.find((c) => c.id === id) || null;
