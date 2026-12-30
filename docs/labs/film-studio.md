# Studio filmowe (`labs/film-studio.html`)

Drugi krok studia filmowego (plan właściciela, 2026-12-14: film „Łowcy burz”). Montaż filmu z ujęć kamery filmowej
(`docs/labs/film-camera.md`) na osi czasu, z przejściami, korekcją barwną, napisami i dźwiękiem; cały film do MP4.
Plan zdjęciowy wybiera się w oknie Akcja (`world.set`): droga albo studio filmowe z prowadzącymi przy stole („Odcinek
w studiu” niżej). Plan drogi (drzewa, Polonez, trąba) wspólny z kamerą: `js/labs/film-camera/set.js` (auto w chwili 0 —
300 m przed środkiem drogi).

## Pliki

| Plik | Co robi |
|---|---|
| `js/render/film/edit.js` | EditKit: projekt jako dane, `normalizeProject` (tylko poprawne pola), `layout` (czas filmu i świata ujęć), `at(p, T)` (co widać w chwili T), `drawTitles`, przykład `SAMPLE` |
| `js/render/film/composite.js` | CompositeKit: korekcja barwna ujęcia, przenikanie dwóch ujęć, czerń; napisy warstwą na gotowy obraz |
| `js/labs/film-studio/engine.js` | silnik filmu (świat, klatka, dźwięk, nagranie) — wspólny z playerem |
| `js/labs/film-studio/tools.js` | samokadrowanie, spojrzenie na trąbę, storyboard, lekarz filmu |
| `js/render/film/script.js` | ScriptKit: scenariusz słowami filmowymi → projekt |
| `js/labs/film-studio/film-studio.js` | laboratorium: odtwarzanie, pętla, `FilmStudioApi`, start |
| w tym samym folderze: `state.js`, `view.js`, `timeline.js`, `project.js`, `controls.js` | wspólny stan `F`; klatka i nakładka; oś czasu; zmiana i wczytanie projektu; suwaki z klatkami kluczowymi |
| `shot-window.js`, `action-window.js`, `cast-window.js`, `film-window.js`, `script-windows.js`, `record.js` | okna: Ujęcie; Akcja i Klucze; Obsada i Dialog; Napisy, Film i Podgląd; Scenariusz, Lekarz, storyboard i Dziennik; nagranie do MP4 |
| `js/labs/film-camera/set.js` | plan „droga” (wspólny z kamerą filmową) |
| `js/labs/film-studio/set-studio.js` | plan „studio”: prowadzący, ekran, cztery kamery — ten sam interfejs co droga |
| `js/labs/film-studio/host-moves.js`, `pigeon-actor.js`, `screen-slides.js` | chodzenie prowadzącego, gołąb, slajdy |
| `js/audio/voice/voice-pack.js`, `assets/voices/` | nagrane głosy odcinków (`docs/tools/voice.md`) |
| `assets/films/` | gotowe odcinki jako MP4, do linkowania i na bloga (skompresowane: H.264, CRF 27); player ich nie używa — liczy film z danych |
| `tools/film/build.mjs` | scenariusz `<nazwa>.script.json` → gotowy film |
| `js/render/film/films/` | gotowe filmy w studiu jako projekty (przykłady `SAMPLES`) |

## Czas filmu i czas akcji

Czas filmu idzie po ujęciach. Każde ujęcie ma czas akcji (świata): domyślnie ciągły — zaczyna się tam, gdzie
skończyło poprzednie (ta sama jazda z innej kamery) — albo ustawiony ręcznie (np. ta sama chwila jeszcze raz).

## Przejścia

- **Cięcie** — następne ujęcie od razu.
- **Przenikanie** (na początku ujęcia) — przez czas przenikania poprzednie ujęcie gra dalej (akcja w nim idzie
  dalej za jego koniec) i miesza się z bieżącym (gładko, smoothstep). Film nie wydłuża się. Przejście dłuższe od ujęcia
  trwa tyle, ile ono.
- **Z czerni** (na początku) i **do czerni** (na końcu) — obraz z czerni albo w czerń; dźwięk w nagraniu cichnie razem
  z obrazem.

## Korekcja barwna

W świetle liniowym, przed tonemappingiem potoku kamery: ekspozycja w działkach (×2^EV), temperatura i odcień bieli
(mnożniki kanałów), nasycenie (wokół jasności Rec. 709), kontrast wokół 18 % szarości w skali logarytmicznej.
Przy przenikaniu każde ujęcie ma swoją korekcję.

## Napisy

Rysowane na płótnie 2D w kadrze filmu i nakładane na gotowy obraz (tonemapping ich nie zmienia), także w nagraniu:
tytuł (środek, duży), napis dialogowy (na dole, z obrysem), podpis miejsca (lewy dolny róg), napisy końcowe (środek,
małe). Wejście i zejście 0,35 s. Nowa linia w tekście — kolejny wiersz.

## Animacja

- **Klatki kluczowe ujęcia** (`shot.anim`, czas od początku ujęcia): ogniskowa, ostrość, przysłona, parametry
  urządzenia, korekcja barwna. W oknie Ujęcie ◇ przy suwaku dodaje klucz w chwili głowicy (◆ — jest, kliknięcie
  usuwa); gdy parametr ma klucze, przesunięcie suwaka zmienia klucz w tej chwili. Podklatki liczą klucze w swojej
  chwili, więc np. ruch kranu z kluczy rozmywa się poprawnie.
- **Krzywe** (AnimKit `js/render/film/anim.js`): łagodnie — każdy klucz to przystanek; płynnie — przez klucze bez
  zatrzymań (Hermite z nachyleniami Catmulla–Roma), wynik w zakresie parametru; liniowo; skokowo. Czas klucza — pełne
  milisekundy. Klucze za końcem skróconego ujęcia zostają (okno Klucze: „poza ujęciem”); zmiana urządzenia zdejmuje tylko
  klucze jego parametrów.
- **Akcja** (okno Akcja, czas świata): trasa auta — prosto drogą w kółko, zawracanie albo własne punkty `world.points`;
  prędkość z kluczy `world.speedKeys` (km/h, ujemna — cofanie) — droga to całka prędkości (Simpson co 1/120 s, skokowa dokładnie),
  na trasie z końcami auto staje na końcu i po zmianie kierunku od razu rusza,
  kierunek ze stycznej trasy, skręt kół z krzywizny (Ackermann w RoadKit), światła stopu przy hamowaniu; siła trąby
  z kluczy `world.tornadoKeys`; miejsce trąby: `world.tornadoX` (od osi drogi, m — ujemne po prawej przy jeździe w +z),
  `world.tornadoZ` (wzdłuż drogi) albo klucze `world.tornadoXKeys`, `tornadoZKeys` (okno Akcja: „Trąba od drogi”,
  „Trąba wzdłuż drogi”) — trąba idzie przez pola, dźwięk wiru za nią.
- **Ścieżka kamery**: urządzenie „Po ścieżce” (`shot.path` — punkty [x, y, z], w świecie albo względem auta), postęp
  bez kluczy od 0 do 1 przez całe ujęcie (PathKit `js/render/film/path.js`).

## Obsada i dialog

- **Ludzie** (`js/labs/film-camera/cast.js`): Człowiek II (LifeKit) — kierowca i pasażer w fotelach
  Poloneza. Kierowca: ręce na kierownicy (IK dwóch kości, chwyt w „za dziesięć druga”), kierownica obraca się z kołami
  (17,7 : 1), ręce trzymają ją do ±70°. Pasażer: ręce na udach. Bark ok. 0,5 m od obręczy — łokcie zgięte.
- **Wsiadanie** (`world.enter` — chwila akcji, 3,2 s): drzwi, tyłem do fotela, schylenie, obrót i nogi do środka,
  drzwi, ręce na kierownicę. Auto powinno wtedy stać.
- **Kwestie** (`lines`, czas akcji — każda kamera filmująca tę chwilę widzi tę samą kwestię): mówione po polsku przez
  SpeechKit (`js/audio/speech/`, laboratorium mowy) głosem aktora (wysokość, krtań z okna Obsada); te same głoski prowadzą
  usta (LipsyncKit poligonu — w silniku skrypt „ruch ust” `js/scripts/lipsync.js`, `mouthAt`). Gotowe próbki trafiają do ścieżki dźwiękowej (SoundtrackKit).
  Nastrój kwestii — wyraz twarzy. Mrugnięcia co 2,5–5,5 s z ziarna. Napis (`sub`) i głos — tam, gdzie kwestia pierwszy raz
  jest w kadrze, i tylko tak długo, jak film pokazuje tę akcję: cięcie do innej chwili urywa je, cięcie, które ciągnie akcję —
  nie; kwestia zaczęta przed ujęciem jest słyszana od środka (`spansOf`). Kogo nie ma w aucie (albo w fotelu), tego nie słychać.
  W nagraniu głos z miejsca głowy mówiącego.
- W ujęciu „Oczy kierowcy” głowa kierowcy jest ukryta.

## Odcinek w studiu

Plan `world.set: "studio"` to studio filmowe z laboratorium wnętrz (`js/models/interiors/film-studio.js`). Budowany jest
tylko plan, którego film używa.

- **Kamery** (`rig`): `wide` — 1, cały stół; `closeA` — 2, prowadzący A; `closeB` — 3, prowadzący B; `rail` — 4, na wózku
  (`params.track` −1…1; klucze to przejazd). Każdą można obrócić (`params.pan`, `params.tilt`) i zmienić jej ogniskową.
  Ostrość „auto” idzie na oczy prowadzącego. Kamery są ustawione pod pełną klatkę (`sensor: "ff"`).
- **Prowadzący** (`world.studio.hostA`, `hostB`; `""` — pusty fotel): postacie z `docs/models/characters.md`, z własnym głosem.
- **Kwestie** (`lines`, `who`: `hostA` | `hostB`): `gesture` — gest postaci na czas kwestii (lista: `docs/models/characters.md`; `present` — przejście
  z rozmowy do pokazu na ekranie); `look` — `camera` (kamera, która
  akurat filmuje; po cięciu głowa odwraca się do następnej), `partner`, `screen` albo `table`. Kto słucha, patrzy na
  mówiącego. Głos jest tak samo głośny z każdej kamery, jak z mikrofonu przy ubraniu.
- **`say`** — zapis do wymowy, gdy różni się od napisu: `"text": "Jestem Claude"`, `"say": "Jestem Klod"`. Działa też na drodze.
- **Nagrany głos** (`world.studio.voice` — nazwa folderu w `assets/voices/`): prawdziwa mowa z syntezatora Piper, z czasem każdej
  głoski, więc usta idą za nią dokładnie. Kwestia bez nagrania mówi głosem liczonym (SpeechKit), a lekarz filmu to zgłasza.
- **Kamera ruchoma** (`rig: "fly"`): miejsce `x`, `y`, `z` z kluczy i cel `aim` (0 prowadzący A, 1 — B, 2 ekran, 3 stół, 4 gołąb,
  5 kartka, 6 cała postać); `pan`, `tilt`, `roll` przesuwają cel w kadrze, `shake` — ujęcie z ręki.
- **Gdzie jest prowadzący** (`places`: `{ at, who, to }`): `chair`, `screen`, `side`, `front`. Między miejscami stojącymi idzie; z fotela
  i na fotel przenosi go cięcie (zmianę dać na początek ujęcia — inaczej lekarz filmu ostrzega). `looks` (`{ at, who, look }`) —
  spojrzenie poza kwestią; do `look` doszły `pigeon` i `sheet`.
- **Gołąb** (`pigeon`: `{ at, do, to, coo }`): `do` — `stand`, `peck`, `walk` (po stole), `fly`, `gone`; `to` — `table`, `tableLeft`, `tableRight`,
  `screen`, `chair`, `head`, `shoulder`, `away`; `coo` — grucha. Model i źródła: `docs/labs/birds/pigeon.md`. Ruch ptaka liczy się raz,
  w stałym kroku, i jest zapamiętany, więc każda chwila filmu daje zawsze ten sam obraz.
- **Kartka z rysunkiem Michała** (`sheet: false` — bez niej) leży na stole; gest `show` bierze ją do ręki. Portret jest wymyślony.
- **Światło i obraz**: mosiądz i ekran odbijają studio (mapa otoczenia liczona raz ze środka studia), reflektory zostawiają smugi
  i świecący kurz (`js/render/effects/light-beam.js`), a zakamarki przyciemnia GTAO liczone w każdej podklatce.
- **Slajdy** (`world.studio.slides`: `{ at, title, text, image }`): obraz na ekranie od swojej chwili akcji do następnego
  slajdu; `image` — plik z `assets/` (jpg, png, webp). Przed pierwszym slajdem — tytuł filmu.

Najprościej pisać odcinek jako scenariusz (okno Scenariusz → „Przykład: studio”, `FilmStudioApi.script(json)`): kwestie
układają się jedna za drugą, a **długość ujęcia wynika z długości mowy**.

```json
{ "title": "Odcinek", "aspect": "16:9", "world": { "set": "studio", "hosts": { "A": "robot-watchmaker", "B": "" } },
  "shots": [
    { "camera": "rail", "track": [-0.6, 0.2], "dur": 4, "in": "fade", "slide": { "title": "Odcinek" } },
    { "camera": "closeA", "lens": [80, 90], "say": [{ "who": "A", "text": "Dzień dobry!", "gesture": "wave" }] },
    { "camera": "wide", "say": [{ "who": "A", "text": "Popatrzmy na ekran.", "look": "screen" }], "out": "fade" } ] }
```

Pola ujęcia: `camera` (1–4 albo nazwa), `say` (kwestie; `pause` — przerwa przed, `at` — chwila od początku ujęcia), `dur`
(bez niego — z mowy; krótsze niż mowa — głos przechodzi przez cięcie), `hold` (chwila po ostatnim słowie, 0,4 s), `lens`
(mm albo para — zoom), `track`, `pan`, `tilt`, `stop`, `slide`, `grade`, `in`, `out`, `title`, `caption`, `credits`.

W scenariuszu także: `camera: 5` (albo `"fly"`) z `pos: [x, y, z]` i `aim` (`"A"`, `"B"`, `"screen"`, `"table"`, `"pigeon"`, `"sheet"`, `"body"`);
każda z liczb może być parą albo listą — wtedy to ruch przez całe ujęcie (`ease`: `smooth`, `flow`, `linear`). `place`, `look`, `pigeon` —
zdarzenia w ujęciu (`at` od jego początku), `lead` — cisza przed pierwszą kwestią, `world.voice` — nagrany głos.

**Kolejność pracy nad odcinkiem:** `js/render/film/films/<nazwa>.script.json` → `node tools/voice/build.mjs <ten plik> <głos>` →
`node tools/film/build.mjs <nazwa>` → wpis w `SAMPLES` (`js/render/film/edit.js`) → lekarz filmu. Przykład: `pigeon.script.json`.

## Narzędzia AI

- **Scenariusz** (okno Scenariusz, `FilmStudioApi.script(json)`, ScriptKit `js/render/film/script.js`): ujęcia słowami
  z planu zamieniane na projekt. Pola ujęcia: `shot` (ECU, CU, MCU, MS, MLS, WS, EWS), `on` (car, driver, passenger,
  tornado), `from` (tripod, dolly, crane, drone, handheld, tracking, hood, pov, path; bez — z planu i tematu), `side`
  (left, right, front, behind), `angle` (eye, low, high, bird), `move` (static, push-in, pull-out, zoom-in, zoom-out,
  orbit), `lens` (mm albo wide, normal, tele; bez — samokadrowanie), `stop`, `focus` („3>12” — przeciąganie), `grade`
  (warm, cold, bleach, night, dramatic albo obiekt), `in` / `out` (cut, dissolve, fade), `dur`, `at` (czas akcji),
  `say` ([{ who, text, mood, at }]), `title`, `caption`, `credits`. Świat: `world` (`weather`, `tornado`, `route`,
  `start`, `speed` — liczba albo pary [czas akcji, km/h], `tornadoAt` — [x, z] albo trójki [czas akcji, x, z],
  `points` — własna trasa [[x, z], …], `enter`, `cast`). Scen kilka: `scenes[].heading` — podpis
  miejsca na pierwszym ujęciu.
- **Samokadrowanie** (`autoframe(k, plan, temat)`): odległość kamery od tematu w połowie ujęcia, plan → wysokość kadru
  w świecie (np. MS kierowcy 0,9 m, MS auta 2,3 m), ogniskowa = wysokość kadru na sensorze × odległość / wysokość kadru.
- **Storyboard** (`storyboard()`): klatka ze środka ujęć (1 podklatka), plan wyliczony z ogniskowej i odległości,
  urządzenie, obiektyw, przejścia, kwestie; arkusz PNG.
- **Lekarz filmu** (`doctor()`): kilka chwil każdego ujęcia — kamera pod ziemią, w aucie (poza maską i oczami
  kierowcy), temat poza kadrem, ostrość ręczna obok tematu (poza głębią ostrości), ujęcia krótsze niż 1 s, przenikanie
  dłuższe niż poprzednie albo to ujęcie, auto przeskakujące na trasie; między ujęciami z cięciem — reguła 30° (skok montażowy)
  i 180° (oś akcji); kwestie poza kadrem, urwane cięciem, zaczęte przed ujęciem albo nieobecnego; wsiadanie w jadące auto; napisy po końcu filmu. W studiu: zbliżenie pustego fotela, kwestia pustego fotela, cięcie na tę samą kamerę z tym samym planem.
- **Dziennik poleceń** (`journal()`): każde wywołanie zmieniające film — polecenie, argumenty, wynik albo błąd
  (sesja karty).

## Format projektu (JSON)

```json
{ "title": "…", "fps": 24, "aspect": "2.39", "sensor": "s35", "angle": 180,
  "world": { "set": "road|studio", "studio": { "hostA": "robot-watchmaker", "hostB": "", "slides": [] },
             "speed": 60, "paint": 0, "lights": true, "tornado": 0.6, "weather": "overcast", "sunEl": 18, "sunAz": 230,
             "route": "road|uturn|custom", "points": [[-1.45, -60], [-1.45, 40]], "start": null,
             "speedKeys": { "ease": "smooth", "keys": [{ "t": 0, "v": 50 }, { "t": 7, "v": 15 }] }, "tornadoKeys": null,
             "actors": { "driver": { "on": true, "height": 1.78, "build": 0.4, "tone": 1, "hairColor": 1, "suit": 0, "seed": 3, "hz": 118, "size": 1 },
                         "passenger": { "on": false } }, "enter": null },
  "shots": [ { "name": "…", "dur": 4, "world": null, "rig": "tracking", "params": { "side": 8.5 },
               "lens": { "focal": 35, "stop": 2.8, "focus": "auto" },
               "grade": { "exposure": 0, "temperature": 0, "tint": 0, "contrast": 1, "saturation": 1 },
               "in": { "type": "cut|dissolve|fade", "dur": 1 }, "out": { "type": "cut|fade", "dur": 1 },
               "path": [[6, 2.5, -14], [9, 4, -4]], "anim": { "lens.focal": { "ease": "smooth", "keys": [{ "t": 0, "v": 28 }, { "t": 9, "v": 55 }] } } } ],
  "titles": [ { "text": "…", "at": 1, "dur": 3, "kind": "title|subtitle|caption|credits" } ],
  "lines": [ { "who": "driver|passenger", "at": 5.2, "text": "No to jedziemy.", "say": "", "mood": "none|smile|surprised|afraid|angry|sad", "sub": true } ],
  "audio": { "voice": 1, "engine": 1, "wind": 1, "tornado": 1 } }
```

`rig` — ujęcie RigKit (`js/render/film/rigs.js`, bez „free”), `params` — jego parametry; brakujące i złe pola dostają
wartości domyślne.

## Dla AI: `FilmStudioApi`

- `project()` — kopia projektu; `load(p)` — wczytanie (po `normalizeProject`);
- `seek(T)` — czas filmu → `{ T, a, b, mix, fade }`; `play(on)`, `pause(on)` (pętla), `frame(add)` — jedna klatka;
- `select(k)`, `layout()` — ujęcia z czasem filmu (`start`, `end`) i świata (`world`);
- `key(k, path, t, v)` — klucz ujęcia k; `worldKey('speed' | 'tornado' | 'tornadoX' | 'tornadoZ', t, v)` — klucz akcji; `ease(k, path, rodzaj)`;
- `set({ samples, res, refine, guides, recW, recRate, recSamples, recAudio })`; `record()`, `stopRecording()`.
- `objects()` — obiekty Three.js strony (scena, plan, zestawy zdjęciowe) do prób z konsoli.

## Film „Łowcy burz”

Przykład `SAMPLES.film` (`SAMPLE_FILM` w `edit.js`, 1:21, 17 ujęć): trzy próby złączone w jedną akcję na własnej
trasie — pola i tytuł, wsiadanie i rozmowa, jazda, trąba idzie przez pola na drogę, zawracanie (zawrotka z próby
„Zawracanie”) i ucieczka, kran z napisami. Lekarz filmu: bez uwag. Nagranie (1280 × 536, H.264 + AAC, 14 MB):
`assets/films/lowcy-burz.mp4` (z poligonu, 2026-12-26; w GameLaboratory 2026-12-19 ten sam film daje te same pozy kamery, auto i trąbę co na poligonie w 9 chwilach
od 0,5 do 79 s — obraz różni się sceną bazową: trawa MatKit, mgła i cienie sceny bazowej).

Wygląd obrazu studia (ekspozycja, kontrast, poświata) jest wspólny z laboratorium wnętrz: `js/render/film/studio-look.js`. Kartka z rysunkiem, rekwizyt
prowadzącego: `js/models/studio/sheet.js`.

## Dalej (plan studia)

Muzyka w ścieżce dźwięku — z MusicKit (`js/audio/musickit/`).
