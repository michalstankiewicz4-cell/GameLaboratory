// Spis postaci bez modeli (nazwy, głosy, gesty) — dla kodu, który tylko wybiera postać: format filmu (js/render/film/edit.js),
// scenariusz, listy w oknach. Modele: index.js. Nowa postać = wpis tutaj i funkcja budująca w index.js (to samo id).
// voice — głos SpeechKit (js/audio/speech/speechkit.js); GESTURES — gesty, które musi znać każda postać.
export const GESTURES = { rest: ['Rest', 'Spokój'], explain: ['Explaining', 'Tłumaczy'], think: ['Thinking', 'Myśli'], inspect: ['Looking closely', 'Ogląda z bliska'], wave: ['Waving', 'Macha'] };
export const CHARACTER_LIST = [
  { id: 'robot-watchmaker', name: 'Claude, a watchmaker', namePl: 'Claude, zegarmistrz', voice: { hz: 118, size: 0.96, tension: 1.05, breath: 0.12, melody: 1.1 } },
];
export const listed = (id) => CHARACTER_LIST.find((c) => c.id === id) || null;
