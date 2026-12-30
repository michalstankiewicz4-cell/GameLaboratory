# Nagrane głosy odcinków

`tools/voice/build.mjs` czyta kwestie scenariusza prawdziwą mową (Piper — ten sam syntezator co w filmie „Miód i Śruby” na poligonie;
właściciel, 2026-12-25: „będziemy korzystać z prawdziwej mowy”) i zapisuje obok czas każdej głoski. To jedyne miejsce w repozytorium
z plikami dźwiękowymi: `assets/voices/<nazwa>/`.

```
npm i --prefix ~/.cache/gamelab-voices --ignore-scripts onnxruntime-node espeak-ng   # raz; do tego ffmpeg
node tools/voice/build.mjs js/render/film/films/pigeon.script.json pigeon
```

- **Wejście**: scenariusz (`shots[].say`) albo projekt filmu (`lines`). Czytane jest `say`, a bez niego `text`; `speed` — tempo kwestii.
- **Wyjście**: `voice.mp3` (wszystkie kwestie po kolei) i `voice.json`: `lines: [{ who, text, t, dur, ev }]` — gdzie kwestia jest
  w nagraniu i zdarzenia ust w tym samym formacie co SpeechKit. Czasy głosek pochodzą z samego modelu głosu, nie z głośności.
  Samogłoski sylab akcentowanych mają `a: 1` (od 0.222.0; w starszych nagraniach akcent poznaje się po długości).
- **Głos postaci**: `recorded` w `js/models/characters/list.js` — `model`, `pitch` (wysokość razem z barwą, 1 — bez zmiany), `speed`
  (tempo), `fx` (`tin` — metalowa głowa: krótkie odbicie i lekkie brzęczenie; `ceramic` — blisko i sucho, zza ceramicznego panelu).
- **Modele**: pobierane raz z wydań sherpa-onnx na GitHubie do `~/.cache/gamelab-voices`; nie trafiają do repozytorium. Licencję CC0
  mają zbiory głosów `darkman`, `gosia` i `mc_speech`. Karty pozostałych polskich głosów (`…_wg_glos`) nie podają licencji — nie używać.
- **Po zmianie tekstu** nagrać od nowa i zbudować film (`node tools/film/build.mjs <nazwa>`): długości ujęć wynikają z mowy.
- Wymowę obcych słów podaje `say`: „Klod”. Przecinek robi krótką pauzę.

W przeglądarce: `js/audio/voice/voice-pack.js` (`loadPack`, `packNow`, `lineOf`).

Te same głosy mówią na żywo w pokazie „Ostatni termin”: `pokazy/szkola/docs/kod.md`, „Głosy” (własne narzędzie i pliki pokazu).
