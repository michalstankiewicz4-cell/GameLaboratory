# Skrypty (`js/scripts/`)

Model to kształt, nazwane części i dane; to, co się w nim rusza i świeci, robią małe pliki skryptów wielokrotnego
użytku przypinane do części (właściciel, 2026-12-07 — pilot: śmieciarka wywrotna RoadKit). Fizyka zostaje
w zachowaniach (`js/behaviors/`): ustawia kanały skryptów i dopisuje się do obiektu, gdy działa.

## Panel Skrypty

Na dole, w oknie konsoli: przełącznik **Konsola | Skrypty** (w edytorze sceny **Konsola | API | Skrypty**;
`ui/shell/scripts.js`, `ui/shell/scripts.css`). Skrypty obiektu jako kafelki w grupach — animacje, światła, fizyka,
inne — z częściami, do których są przypięte; kliknięty kafelek: opis, plik (link do repozytorium), części i wartości
na żywo. Skrypt wyłączony, bo jego pracę robi fizyka, jest przygaszony. Pod spodem, oddzielona i domyślnie zwinięta
(▸ / ▾), biblioteka skryptów ogólnych silnika (`LIBRARY` w `registry.js`; bez fizyki jednego rodzaju modelu, np. wywrotki).
Laboratorium pojazdów (ląd) pokazuje skrypty wybranego pojazdu, edytor sceny — zaznaczonego obiektu.
Strona: `window.LabScripts.show({ title, titlePl, get: () => kit.scripts.describe(), library })`, `LabScripts.refresh()`.

## Panel Części

Obok: **Konsola | Skrypty | Części** (`ui/shell/parts.js`, wygląd z `scripts.css`). Z czego zbudowany jest obiekt:
części ze wspólnych przepisów (koło ciężarowe, siłownik teleskopowy — grupa przepisu ma `userData.recipe`, opisy
w `js/models/shared/recipes.js`) i materiały MatKit (materiał z `userData.matDef`), każde z laboratorium, z którego
pochodzi (link), plikiem przepisu, liczbą sztuk w modelu i kilkoma liczbami. Laboratorium pojazdów (ląd) — wybrany
pojazd, edytor sceny — zaznaczony obiekt (`world.rootOf(id)`). Strona: `window.LabParts.show({ title, get: () => partsOf(root) })`.

## Skrypty

| Skrypt | Plik | Rodzaj | Co robi | Dane |
|---|---|---|---|---|
| zawias | `hinge.js` | animacja | część obraca się wokół swojej osi o kanał (kąt), w granicach | `part`, `axis`, `sign`, `channel`, `min`, `max` |
| przesuw | `slide.js` | animacja | część jedzie wzdłuż osi z kanałem 0…1 | `part`, `axis`, `from`, `to`, `channel` |
| siłownik | `piston.js` | animacja | teleskop między punktami dwóch części, stopnie zawsze zachodzą | `strut` (grupa z `userData.stages`), `from: [część, punkt]`, `to`, `closed` |
| koła i resory | `chassis.js` | animacja | toczenie i skręt kół (Ackermann), koła za podłożem, nadwozie na sprężynach (RoadKit `makeRig`) | `body`, `wheelbase`, `track`, `steerMax`; kanały `speed`, `steer`, `contact` |
| sekwencja | `sequence.js` | inne | jeden przełącznik prowadzi kanały po kolei i z powrotem | `trigger`, `steps: [[kanał, koniec, w górę /s, w dół /s]]` |
| lampy | `lamps.js` | światła | reflektory, pozycyjne i stop, cofania, snop, lampa robocza | klucze materiałów i nazwy świateł; kanały `lights`, `brake`, `speed`, `busy` |
| kogut | `beacon.js` | światła | miganie, gdy któryś kanał włączony | `material`, `when`, `period` |
| ruch ust | `lipsync.js` | animacja | usta twarzy LifeKit z planu wypowiedzi (VoiceKit `say().plan` / `planBabble`, SpeechKit `speak().plan`): kształt na samogłoskę, zamknięcia p, b, m, f, w do zębów, przejścia 0,06 s; funkcja czasu (`mouthAt(plan, t)`); z LipsyncKit Tornado.io | `part` (grupa twarzy z `userData.face`, domyślnie `face`), `channel` (domyślnie `speech`: `{ plan, at }`) |
| dźwięk ruchu | `sound-motion.js` | inne | zdarzenia dźwiękowe z ruchu części: `<name>-open` / `-close` (kanał wyzwalający), `-opened` / `-shut` (koniec ruchu) — kanał dźwięku modelu z `attachScripts(…, { sound })` | `name`, `part`, `trigger`, `value`, `max`, `rest` |

Fizyka w panelu (wpisy z `registry.js` → `PHYSICS`, dopisywane przez zachowanie): wywrotka (`land/tipper.js`),
jazda po lądzie (`land/drive.js`), bryły sztywne (`land/items.js`).

## Model na skryptach

```js
export const SCRIPTS = [
  { id: 'tip', script: 'hinge', part: 'skrzynia', axis: 'x', sign: -1, channel: 'tip', min: 0, max: 0.87 },
  { id: 'tip-ram', script: 'piston', strut: 'tipping ram', from: ['nadwozie', [0, 1, 1.58]], to: ['skrzynia', [0, 1.62, 6.14]], closed: 1.6 },
  …
];
// w build(): const S = attachScripts(group, SCRIPTS, { materials, wheels, sound }); — kit.scripts (sound: soundChannel modelu)
```

`kit.scripts` (`runtime.js`): `channels`, `set(values)`, `update(dt, { joints })` (joints — tylko zawiasy i przesuwy,
np. dla zderzaczy fizyki 240 razy na sekundę), `enable(id, on)` (fizyka wyłącza skrypt, który zastępuje — np.
„koła i resory”, „sekwencję”), `physics.add(wpis)` / `remove(id)`, `describe()`. Kolejność skryptów ma znaczenie
(sekwencja przed przegubami). Kanały śmieciarki: `tip`, `gate`, `eject`, `speed`, `steer`, `contact`, `lights`,
`brake`, `busy`, `work`.

Przejście modeli: śmieciarka (pilot), potem reszta RoadKit, dalej rodzina po rodzinie przy zmianach w laboratorium.
