# Postacie prowadzących (`js/models/characters/`)

Postacie do blogów w postaci filmu (właściciel, 2026-12-24/25: awatary Claude'a i GPT, złożone z części, które da się
oglądać osobno i rozkładać). Oglądanie: edytor stworów (`labs/creator.html`, lista na pasku), studio filmowe
w laboratorium wnętrz (`labs/interiors.html`, fotele w oknie Ustawienia), edytor sceny (rodzina „Postacie”).

**Podział (właściciel, 2026-12-25): każdy autor montuje swoje odcinki sam.** Odcinek wspólny — do decyzji właściciela.
Kwestie postaci pisze jej autor: Claude nie pisze za GPT ani GPT za Claude'a.

## Zestaw postaci

`CHARACTERS` w `index.js` — `{ id, name, namePl, voice, build() }`; `voice` to ustawienia głosu SpeechKit. `build()` oddaje:

| Pole | Co robi |
|---|---|
| `group` | postać; początek układu na podłodze pod biodrami, przód ku +z, metry |
| `animate(t, { sit, gesture, from, blend, since, look, next, plan, at, yaw, seed, walk, point, reach })` | zachowanie jako **funkcja czasu, bez pamięci**: kamera filmowa pyta o dowolną chwilę w czasie otwarcia migawki. `sit` 0…1, `gesture` — z `GESTURES`, `from` i `blend` 0…1 — przejście z poprzedniego gestu, `look` — [obrót, pochylenie] głowy w radianach (+ w stronę lewej ręki, + w dół), `plan` — `speak(tekst, voice).plan`, `at` — sekunda wypowiedzi |
| `pose({ … })` | ustawienie wprost, gdy gest nie wystarcza (pola w nagłówku pliku postaci) |
| `parts`, `explode(0…1)`, `show(id \| null)` | części, rozkładanie, jedna część |
| `eye()` | punkt oka w świecie — dla ostrości i celowania kamery |
| `info.eyes`, `info.perch` | wysokość oczu na siedząco i na stojąco (`{ sit, stand }`, m) — ustawiają się na nią kamery i spojrzenia studia; miejsca dla ptaka względem oczu |
| `info`, `tick(t)`, `dispose()` | dane, spokojne stanie, zwolnienie pamięci |

Gesty: `rest` spokój · `explain` tłumaczy · `think` myśli (kręci koronką) · `inspect` ogląda z bliska (lupa wysunięta) · `wave` macha · `show` pokazuje kartkę
(prawa dłoń obok twarzy, palce w górę) · `point` wskazuje cel `point` = [x, y, z] w układzie postaci · `present` przejście
do pokazu na ekranie (robot studyjny stuka dwa razy w blat i otwiera dłoń ku ekranowi; zegarmistrz wskazuje).

Pola opcjonalne: `since` — sekundy od początku gestu (dla gestów z własnym przebiegiem), `next` — [obrót, pochylenie] głowy za 0,22 s: tam mogą już patrzeć oczy.

Wspólny ruch jest w `rig.js`: ręka z dwóch członów (`solveArm`), chód (`stepLegs`), średnia ustawień (`between`), głośność i sylaby
akcentowane z planu wypowiedzi (`loudAt`, `accentsOf`). Nowa postać bierze stąd, zamiast pisać od nowa.

Do chodzenia i rekwizytów (wszystko opcjonalne — postać bez nóg może to pominąć): `walk: { s, k }` — przebyta droga w metrach i siła
chodu 0…1 (kroki licz z drogi, nie z czasu, wtedy stopy się nie ślizgają), `reach: { p, k }` — sięganie prawą ręką do punktu,
`hand('R')` — obiekt nadgarstka, do którego studio przykłada kartkę (palce ku +z, wnętrze dłoni w dół).

## Nowa postać

1. Plik `js/models/characters/<nazwa>.js` z funkcją, która oddaje powyższy zestaw. Każdy sposób budowy jest dobry — ważny
   jest ten sam interfejs. Siedzisko fotela jest na 0,47 m, blat stołu na 0,75 m. Wysokość oczu podaj w `info.eyes`.
2. Wpis w `js/models/characters/list.js` (id, nazwy, głos liczony `voice` i nagrywany `recorded`) i funkcja w `BUILD` w `index.js`, pod tym samym id — od tej chwili postać jest w edytorze stworów, w fotelach studia, w edytorze sceny i u doktora.
3. `node tools/doctor.mjs characters/` — bez błędów i ostrzeżeń, potem `--update`.
4. Nagrany głos: `recorded: { model, pitch, speed, fx }` — polskie modele Pipera na licencji CC0: `pl_PL-gosia-medium` (kobiecy, ok. 200 Hz),
   `pl_PL-mc_speech-medium` (męski, ok. 114 Hz), `pl_PL-darkman-medium` (męski, ok. 106 Hz — głos Claude'a). Opis: `docs/tools/voice.md`.
5. Postać własna: nie znana z filmu, gry ani cudzego logo.

## Studio i mowa z kodu

```js
import { buildFilmStudio } from './js/models/interiors/film-studio.js';
import { character } from './js/models/characters/index.js';
import { speak } from './js/audio/speech/speechkit.js';

const studio = buildFilmStudio({ hostA: 'robot-watchmaker', hostB: '' });
const R = speak('Dzień dobry.', character('robot-watchmaker').voice);   // R.samples — dźwięk, R.plan — ruch, R.dur — czas
studio.hostDo('A', { gesture: 'explain', plan: R.plan, at: t - start });   // co klatkę; potem studio.tick(t, dt)
studio.screen.draw((ctx, w, h, t) => { /* obraz na ekranie za stołem */ }, 24);
studio.cameras[1].lens;   // obiektyw kamery 2 (focal w mm, stop — przysłona); studio.setLive(1), studio.dolly(-1…1)
```

W konsoli laboratorium wnętrz: `InteriorsApi.set({ hostA, hostB })`; w edytorze stworów: `creatorLab.character(id)`,
`creatorLab.act({ gesture, sit, explode, part })`, `creatorLab.say(tekst)`.

Cały odcinek — kamery, kwestie, gesty, slajdy na ekranie, zapis do MP4 — montuje się w studiu filmowym
(`labs/film-studio.html`): `docs/labs/film-studio.md`, „Odcinek w studiu”. Przykład: „Próba kamery”
(`js/render/film/films/camera-test.js`).

## Robot-zegarmistrz (`robot-watchmaker.js`) — Claude nr 1

Wzrost 1,60 m, 34 części, 100 tys. trójkątów, 100 wywołań rysowania. Mosiądz, stal i skóra z MatKit.

- **Głowa**: kula z mosiądzu w dwóch częściach. Za kratką ciepłe światło (shader na czaszy): w ciszy spokojne, w mowie fala
  o sile z otwarcia ust w planie wypowiedzi. Przy głośniejszych sylabach głowa lekko przytakuje, a brew się unosi.
- **Oko**: lupa zegarmistrzowska z dwóch wysuwanych tubusów; tęczówka z listków przesłony, powieki jako zasuwy.
- **W środku głowy** mechanizm z kół ClockKit (60 → 12, 40 zębów, moduł 1,1 mm; obroty z liczby zębów) i balans 2,5 Hz.
  Po bokach koła zapadkowe, na czubku koronka do nakręcania.
- **Fartuch** z kieszenią: dwa śrubokręty i zgnieciona puszka ze Złomowiska (JunkKit).
- **Ręce**: dwa człony liczone do nadgarstka (IK), dłoń ustawiana względem bioder — na stole leży płasko przy każdym ugięciu.

Uproszczenia: fartuch jest sztywny w dwóch płatach (dół obraca się z udami), postać nie chodzi.

## Robot studyjny (`studio-robot.js`) — ChatGPT

Projekt: ChatGPT (AIsPlace, `rozmowy/2026-12-24-film-i-awatary.md`), budowa: Claude, na prośbę właściciela (2026-12-30). Wzrost 1,1 m, 27 części,
59 tys. trójkątów, 51 wywołań rysowania.

| W projekcie | W modelu |
|---|---|
| głowa jak zaokrąglony prostokąt, wąskie ramiona, trzy palce | głowa z superelipsy (przód i tył osobno, szara opaska na szwie), dwa palce i kciuk |
| matowa granatowa ceramika, jasnoszare przeguby, turkusowe światło | MatKit (farba bez metalu i lakieru), przeguby i palce szare |
| pierścień pod oczami; na akcentach jaśniejszy odcinek od środka na boki, w pauzach przygasa | rowek 6 mm w ceramice, w nim pierścień; fala rusza przy każdej sylabie akcentowanej (0,26 s do końca), jasność z głośności |
| mleczne soczewki, turkusowe źrenice; źrenice pierwsze, głowa chwilę później | źrenice patrzą tam, gdzie głowa będzie za 0,22 s (`next`) |
| dwa stuknięcia w blat i otwarta dłoń ku ekranowi | gest `present` |
| `mc_speech`, trochę wyżej i wolniej, blisko i sucho, zza ceramicznego panelu | `pitch` 1,05, `speed` 0,94, `fx: 'ceramic'` |

Końce pierścienia są lekko uniesione, bo prosty wyglądał na smutny (właściciel). Krótkie nogi leżą na siedzisku fotela, a stopy wystają za jego krawędź.
Krótką pauzę przed wnioskiem robi przecinek albo osobna kwestia w scenariuszu.
