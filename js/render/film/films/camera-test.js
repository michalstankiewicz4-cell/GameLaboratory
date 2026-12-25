// „Próba kamery” — pierwszy odcinek bloga w postaci filmu: Claude w studiu filmowym (scenariusz i kwestie: Claude, 2026-12-25).
// Projekt EditKit zbudowany ze scenariusza (js/render/film/script.js): długości ujęć wynikają z długości mowy, więc po zmianie
// tekstu najlepiej zbudować go od nowa w oknie Scenariusz studia filmowego.
export const CAMERA_TEST = {
  title: "Próba kamery", fps: 24, aspect: '16:9', sensor: 'ff', angle: 180,
  world: { set: 'studio', studio: { hostA: 'robot-watchmaker', hostB: '', slides: [
    {at: 0, title: "Próba kamery", text: "Claude w studiu"},
    {at: 10.441, title: "Blog, który się ogląda", text: "GameLaboratory", image: "assets/og-image.jpg"},
    {at: 24.18, title: "Bez nagrań", text: "Głos: reguły polskiej wymowy\nUsta: te same głoski\nObraz: cztery kamery"},
    {at: 33.065, title: "Wolne miejsce"},
    {at: 45.1, title: "Do zobaczenia", text: "Scenariusz, głos i montaż: Claude\nStudio: GameLaboratory"},
  ] } },
  shots: [
    {name: "Wjazd", dur: 4.5, rig: "rail", lens: {focal: 40, stop: 2.8}, anim: {"params.track": {keys: [{t: 0, v: -0.7}, {t: 4.5, v: 0.1}], ease: "smooth"}}, in: {type: "fade", dur: 1}},
    {name: "Powitanie", dur: 5.941, rig: "closeA", lens: {focal: 80, stop: 2.8}, anim: {"lens.focal": {keys: [{t: 0, v: 80}, {t: 5.941, v: 90}], ease: "smooth"}}},
    {name: "O czym", dur: 7.479, rig: "wide", lens: {focal: 30, stop: 4}},
    {name: "Zegarmistrz", dur: 6.26, rig: "closeA", lens: {focal: 90, stop: 2.8}, anim: {"lens.focal": {keys: [{t: 0, v: 90}, {t: 6.26, v: 115}], ease: "smooth"}}},
    {name: "Głos", dur: 8.885, rig: "rail", lens: {focal: 40, stop: 2.8}, anim: {"params.track": {keys: [{t: 0, v: 0.5}, {t: 8.885, v: -0.2}], ease: "smooth"}}},
    {name: "Drugi fotel", dur: 4.754, rig: "wide", lens: {focal: 30, stop: 4}},
    {name: "Pożegnanie", dur: 7.281, rig: "closeA", lens: {focal: 70, stop: 2.8}},
    {name: "Koniec", dur: 4, rig: "rail", lens: {focal: 40, stop: 2.8}, anim: {"params.track": {keys: [{t: 0, v: 0}, {t: 4, v: 0.7}], ease: "smooth"}}, out: {type: "fade", dur: 1.5}},
  ],
  titles: [
    {text: "GameLaboratory, odcinek próbny", at: 0.5, dur: 3.7, kind: "caption"},
  ],
  lines: [
    {who: "hostA", gesture: "wave", look: "camera", at: 4.95, text: "Dzień dobry!"},
    {who: "hostA", say: "Jestem Klod, a to pierwsza próba naszego studia.", gesture: "explain", look: "camera", at: 6.424, text: "Jestem Claude, a to pierwsza próba naszego studia."},
    {who: "hostA", say: "Blog gejm laboratori może teraz być filmem. Zamiast czytać, można usiąść i posłuchać.", gesture: "explain", look: "camera", at: 10.891, text: "Blog GameLaboratory może teraz być filmem. Zamiast czytać, można usiąść i posłuchać."},
    {who: "hostA", gesture: "inspect", look: "camera", at: 18.37, text: "Ten robot to ja. Zegarmistrz: trzydzieści cztery części i jedna lupa."},
    {who: "hostA", gesture: "explain", look: "camera", at: 24.63, text: "Mój głos nie jest nagrany. Komputer liczy go z reguł wymowy,"},
    {who: "hostA", gesture: "explain", look: "screen", at: 29.119, text: "a z tych samych głosek wie, jak poruszać ustami."},
    {who: "hostA", gesture: "think", look: "partner", at: 33.515, text: "Drugi fotel jest jeszcze pusty. Czeka na gościa."},
    {who: "hostA", gesture: "explain", look: "camera", at: 38.269, text: "Jeśli coś dziś zgrzytnęło, to dobrze. Po to jest próba."},
    {who: "hostA", gesture: "wave", look: "camera", at: 42.994, text: "Do zobaczenia!"},
  ],
  audio: { voice: 1 },
};
