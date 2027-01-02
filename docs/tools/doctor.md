# Doktor modeli (`tools/doctor.html`, `tools/doctor/`)

Jeden doktor dla wszystkich modeli laboratorium: kosmos (Space), morze (Battle), ląd i tabor (TrainKit), rośliny (PlantKit), skały (RockKit).
Szuka powtarzających się błędów modeli budowanych kodem. Scalony z dwóch wersji: doktora ze Space i jego rozszerzonej
wersji z Battle (historia obu — w git). Logika to wersja z Battle — ma wszystkie testy wersji ze Space i więcej.

## Zasady

- **Modeli nie naprawiamy ręcznie.** Naprawa odbywa się przez ulepszanie doktora.
- **Doktor jest uniwersalny** — nigdy dostosowany do jednego modelu. Testy wymagające wiedzy o modelu
  (linia ognia działa, linia wody, burta, budżet gry) włączają się tylko wtedy, gdy źródło modelu poda
  dla nich dane (`opts`), i działają dla każdego modelu, który je poda.
- Jeśli naprawa przez doktora nie jest możliwa, zostaje po stronie gry.

## Pliki

| Plik | Co to jest |
|---|---|
| `tools/doctor/modeldoctor.js` | logika: `examine(root, opts) → { findings, stats }`, `explodeBoxes(root)`, `CHECKS`, `SEVERITY`, `ABOUT`; kolejność kontroli (`STEPS`) |
| `tools/doctor/checks/` | kontrole, plik na rodzinę: `surface.js` (odwrócone, dziury), `zfight.js`, `support.js` (wiszące), `ship.js`, `assembly.js` (przenikanie, bryły), `waste.js` (ukryte, drobiny, igły), `texture.js`; lista `list.js`, wspólne `parts.js`. Nowa kontrola = funkcja tam, wpis w `STEPS` i w `list.js` |
| `tools/doctor/page.js` | strona: lista modeli, filtr testów, opcje, wyniki, podświetlanie części |
| `tools/doctor/sources/space.js` | modele Space: ShipKit, BaseKit, VehicleKit, MarineKit |
| `tools/doctor/sources/sea.js` | modele Battle: statki laboratorium (1:1), modele klas gry, poziomy szczegółów transformera |
| `tools/doctor/sources/train.js` | tabor: lokomotywa i wagony z TrainKit |
| `tools/doctor/sources/road.js` | pojazdy drogowe z RoadKit (FSO Polonez, M1A2 Abrams, Solaris Urbino 18) |
| `tools/doctor/sources/tram.js` | tramwaje z TramKit (PESA Swing 120Na) |
| `tools/doctor/sources/air.js` | statki powietrzne z AirKit (`js/models/air/`), budowane bez scalania, każda część z nazwą |
| `tools/doctor/sources/weapons.js` | broń ręczna z WeaponKit (`js/models/weapons/`), budowana bez scalania, każda część z nazwą |
| `tools/doctor/sources/junkyard.js` | złomowisko JunkKit (`js/models/junkyard/`): przedmioty, maszyny, otoczenie i przeładowarka, LOD 0, ustawienia z `info.doctor` modelu; zderzacze maszyn i otoczenia do testu `pierce` |
| `tools/doctor/sources/city.js` | budynki miasta z CityKit (wszystkie rodzaje i budynki Warszawy z mapy, wersja bliska; jedna płaszczyzna do 1 cm) |
| `tools/doctor/sources/plants.js` | rośliny z PlantKit: każdy gatunek (ziarno 1) jako kora i liście |
| `tools/doctor/sources/rocks.js` | skały z RockKit: każdy rodzaj w każdym kształcie (ziarno 1) jako jedna siatka; przecięty agat AgateKit (`rocks/agate-…`, laboratorium minerałów): każda odmiana, dwa kamienie, szczegóły 1 i 0,6; planeEps 0,2 mm |
| `tools/doctor/sources/streets.js` | ulice StreetKit: przekroje, skrzyżowania, sygnalizatory, latarnie, znaki, słupki, barierki, ekrany, pikietaż, parkingi, wiadukty, tunele, rampa, kładki, przejście podziemne |
| `tools/doctor/sources/mech.js` | przedmioty laboratorium mechaniki (MechKit, ControlKit, ClockKit, FluidKit, OptiKit i reszta `js/models/mech/`): ustawienia domyślne i warianty skrajne (`MECH_VARIANTS`); planeEps 0,2 mm |
| `tools/doctor/sources/chem.js` | laboratorium chemiczne (ChemKit `js/models/chem/`): każde naczynie z `GLASS` z zamknięciem jak na półce, palnik, statyw i uchwyty, przyrządy, łuczywko, stół; planeEps 0,2 mm |
| `tools/doctor/sources/building-materials.js` | laboratorium materiałów budowlanych (BuildKit `js/models/building/`): cegły każdego rodzaju w każdym formacie, deski, posadzki; planeEps 0,2 mm |
| `tools/doctor/sources/houses.js` | budynki z części HouseKit (każda część osobną siatką, jak przed zniszczeniem; `ground: 0`) |
| `tools/doctor/sources/watch.js` | zegarek WatchKit (`js/models/watch/`, laboratorium zegarmistrza): każda część mechanizmu ETA/Unitas 6497-1 osobno, mechanizm bez koperty, stanowisko zegarmistrza; oś mechanizmu — pion |
| `tools/doctor/sources/animals.js` | zwierzęta LifeKit z laboratoriów ptaków, gryzoni, gadów i żab oraz zwierzęta z DNA (GeneKit), w kilku pozach |
| `tools/doctor/sources/humans.js` | Człowiek III (`js/models/human/real.js`): stoi, ręce w bok, wersja daleka — poza zamrożona w zwykłe siatki, bez pasm włosów |
| `tools/doctor/sources/characters.js` | postacie prowadzących (`js/models/characters/`): stoi, siedzi, rozłożona na części |
| `tools/doctor/sources/interiors.js`, `studio.js` | wnętrza (badane od środka) i modele studia filmowego StudioKit |
| `tools/doctor/sources/rockets.js` | rakieta modelarska w całości i po rozpadzie, człony dużych rakiet, fajerwerki |
| `tools/doctor/sources/engine.js`, `forge.js`, `terrarium.js` | silnik spalinowy, kuźnia (narzędzia i kęs po obróbce), terrarium |
| `tools/doctor/sources/tabletop.js` | losowość (kostka, wykałaczki), karty, pionki gry strategicznej |
| `tools/doctor/sources/workshop.js` | scena cięcia kamienia: piła, imadło, dłoń z widoku pierwszej osoby |
| `tools/doctor/sources/test-bench.js` | stanowisko testowe: model z jednym błędem na każdy test (i przypadkami, których test nie może zgłosić); `test/ground` — grunt w `zfight`; `test/glass` — szkło bez zapisu głębi w `zfight` i `hidden` |
| `tools/doctor/sources/common.js` | wspólne: koszt rysowania (trójkąty, wywołania, materiały) |
| `tools/doctor.mjs` | doktor bez okna (Playwright): porównuje z `tools/doctor.golden.json` |

**`pierce`** działa, gdy źródło poda zderzacze modelu: `opts.colliders` — prostopadłościany `{ at, half, rot?, name? }`
w układzie modelu (złomowisko: `colliders()` maszyn i otoczenia, `colliderBoxes` z `js/behaviors/land/machines/statics.js`).
Płyta (najmniejszy półwymiar poniżej 1/5 następnego) jest przebita, gdy inny zderzacz wystaje z obu jej stron w obrębie
jej powierzchni, wyraźnie (więcej niż 4 × grubości i 1 % modelu), a linia przecięcia biegnie przez powierzchnię płyty —
przecięcie przy krawędzi (zewnętrzna ćwierć: zachodzące na siebie blachy w rogu leja, ściana stojąca na podłodze) nie
jest błędem. Wyjątki: `opts.pierceOk(a, b)`. Strona rysuje oba zderzacze krawędziami.

Nowe źródło modeli: plik w `sources/`, który eksportuje listę `{ id, label, sub, family, water?, build() }`;
`build()` zwraca `{ root, measured, opts, gameBudget? }`. Model, którego dane są w plikach, ma jeszcze `load()` (Promise) — strona czeka na nie przed budową. Model budowany **bez scalania**, żeby każdy wynik
wskazywał jedną część.

## Testy

| Test | Waga | Co znajduje |
|---|---|---|
| `nan` | błąd | pozycje, które nie są liczbami |
| `inverted` | błąd | zamknięta bryła zbudowana na lewą stronę |
| `facing` | błąd | otwarta powierzchnia ze ścianami do środka (z zewnątrz prześwituje) |
| `seethrough` | błąd | dziura: patrząc z zewnątrz (we wnętrzu — od środka) widać tył jednostronnej ściany |
| `arc` | ostrzeżenie | linia ognia działa trafia we własny model w zakresie obrotu (`opts.mounts`) |
| `zfight` | ostrzeżenie | ściany dwóch części w jednej płaszczyźnie — migoczą; tylko tam, gdzie widać (nie wewnątrz trzeciej zamkniętej bryły) i nie wtedy, gdy żadna z dwóch nie zapisuje głębi |
| `floating` | ostrzeżenie | część niczego nie dotyka |
| `dangling` | ostrzeżenie | ukośny pręt (zastrzał, podpora; walec co najmniej 8× dłuższy niż gruby, 10°–80° od pionu) trzymany tylko przy jednym końcu, a dolny koniec wisi w powietrzu — np. zastrzał wychodzący ze złącza słupa i wysięgnika zamiast podpierać wysięgnik od słupa; szczegóły niżej |
| `waterline` | ostrzeżenie | część nad kadłubem sięga pod linię wody (`opts.waterline`) |
| `poke` | ostrzeżenie | element wystaje przez burtę (`opts.hullSide`) |
| `budget` | ostrzeżenie | model przekracza budżet gry (`opts.budget`) |
| `pierce` | ostrzeżenie | zderzacz przechodzi na wylot przez cienki zderzacz — np. zsyp przez ściankę kosza: to, co się zsuwa, staje na ściance (`opts.colliders`) |
| `clash` | ostrzeżenie | w złożeniu (`opts.components` — osobne modele sceny) część jednego modelu wchodzi w zamkniętą bryłę innego głębiej niż `opts.clashDepth` (domyślnie 0,3 mm) — np. łeb śruby w podporze, część przez obudowę; szczegóły niżej |
| `body` | błąd | z części nie da się zrobić bryły do fizyki: ponad 64 narożniki albo zerowa objętość (`opts.bodies` — narożniki brył, które gra robi z części; doktor buduje je naprawdę, `js/behaviors/land/convex.js`). W grze wyszłoby to dopiero, gdy część odpadnie. Działa dla budynków z części (HouseKit); budynki Warszawy, z tysiącami części, sprawdza próba P-65b (`docs/tools/quality.md`) |
| `uvstretch` | ostrzeżenie | tekstura na części zbiega się albo rozciąga (biegun, ściśnięty środek, zagłębienie, wybrzuszenie); tylko w porównaniu z resztą części; szczegóły niżej |
| `hidden` | info | część w całości wewnątrz innej (nieprzezroczystej — przez przezroczystą ją widać) |
| `speck` | info | część za mała, by ją zobaczyć |
| `sliver` | info | trójkąty-igły, które źle się cieniują |
| `uvsmear` | info | tekstura całej części równo rozciągnięta w jedną stronę ×4 i więcej (UV 0…1 na długiej ścianie, cienkim walcu, torusie — nie w metrach) |

`uvstretch` (właściciel, 2026-12-14 — tekstura zbiegała się przy tworzeniu kamieni): dla każdego trójkąta odwzorowanie
powierzchni (w metrach, w płaszczyźnie trójkąta) na teksturę (UV) i jego dwie wartości osobliwe σ1 ≥ σ2. Gęstość
tekstury √(σ1σ2) porównana z medianą jej **wyspy UV** (ważoną polem; wyspa — trójkąty połączone wspólnymi krawędziami
(oba końce w tym samym miejscu i z tym samym UV), czyli jedna ciągła powierzchnia z teksturą: kula, toczona bryła, siatka biegunowa;
ściana prostopadłościanu albo denko walca to osobne wyspy, mapowane osobno — wyspy poniżej 8 trójkątów są pomijane): ponad ×3 gęściej — tekstura **ściśnięta** (zbiega się:
biegun kuli, środek siatki biegunowej, zagłębienie), ponad ×3 rzadziej — **rozciągnięta** (wybrzuszenie, UV zerowe na
kawałku), rozmazanie σ1/σ2 ponad 4 razy większe niż mediana wyspy — **rozmazana** w jedną stronę tutaj. Zgłoszenie,
gdy złe trójkąty zajmują co najmniej 0,5 % powierzchni części (i są co najmniej trzy); opis podaje udział każdego
rodzaju, najgorszy współczynnik i miejsce najgorszego trójkąta. Rozmazanie równe na całej części (mediana σ1/σ2 ponad
4 — UV 0…1 na długiej ścianie albo cienkim walcu) to osobny wynik `uvsmear` (info): skala w jednej osi, nie miejscowy
błąd. Tylko części z teksturą czytaną przez UV (pierwszy `…Map` materiału, kanał `texture.channel`) i nie mniejsze niż
1 % modelu; UV bez pola (tekstura trójpłaszczyznowa, atrybut-zaślepka) — pominięte. Test tylko wykrywa — naprawa po przeglądzie
wyników (UV w metrach, tekstura z trzech stron w shaderze albo poprawka generatora rodziny). Zamierzone (np. atlas
napisów) — `userData.doctorOk = 'uvstretch'`. Na stanowisku testowym: krążek z UV z kąta i promienia (znaleziony)
i krążek z UV rzutowanym z góry (bez uwag); pasek 2 m × 10 cm z UV 0…1 (`uvsmear`).

Części bez nazwy opisuje rodzaj bryły, wymiary i kolor (np. `box 0.45×0.07×0.65 #ffffff`), bez numeru — kopie jednej
części mają jedną nazwę, więc ich wyniki łączą się w jeden „×n” (dotyczy też lustrzanych kopii w `facing` i `seethrough`).

Opcje źródła (`opts` z `build()`), oprócz opisanych przy testach:
- `ground` — wysokość gruntu, na którym model stoi (ulice, wyposażenie, budynki): nikt nie ogląda go spod ziemi —
  `seethrough` pomija punkty widzenia pod gruntem i promienie, które najpierw trafiają w grunt, a `facing` liczy grunt
  jako trafienie promienia w dół;
- `planeEps` — odległość, która dla `zfight` jest „tą samą płaszczyzną” (domyślnie 0,06 % modelu; drobne przedmioty
  w milimetrach potrzebują mniej).

Części powielane (`InstancedMesh` — słupki, pręty, stopnie) same nie są badane, ale w `floating` łączą to, czego
dotykają (wcześniej rury barierek „wisiały w powietrzu”, bo słupki były dla testu niewidoczne).

`userData.doctorSkip = true` na siatce: doktor jej nie bada i nie bierze jej kopii (InstancedMesh) jako łączników
w `floating` — dla siatek, których kształt powstaje w shaderze (np. włosy: jedna wstęga, nasady w atrybutach, macierze
kopii jednakowe). `floating` łączy części w zbiory pętlą ze skracaniem ścieżki (bez rekurencji: tysiące kopii o tym
samym pudełku przepełniały stos). Obie zmiany z Tornado.io (laboratorium skał i minerałów).

`dangling` — punkty wzdłuż osi pręta (21): punkt jest trzymany, gdy powierzchnia innej części (także przezroczystej —
rama stoi na szybie) albo grunt (`ground`) jest bliżej niż promień pręta plus tolerancja, albo punkt leży wewnątrz innej
zamkniętej bryły. Zgłaszany jest pręt trzymany jednym ciągłym odcinkiem od jednego końca, krótszym niż połowa pręta,
i nigdzie poza nim — i tylko wtedy, gdy wolny koniec jest niżej niż trzymany (wisi). Wolny koniec u góry to maszt,
wysięgnik żurawia albo antena — zamierzone. Pręt skrzyżowany po drodze z inną częścią (kłody oparte o siebie) ma drugi
punkt podparcia. Nie łapie odwróconego pochylenia „V” zamiast „A” (kłody ogniska stojące na gruncie z wolnymi
wierzchołkami w górze wyglądają dla testu jak maszty) — opis błędu: `AI_COLLABORATION.md`, „Częste błędy AI w modelach”.

`clash` (z Tornado.io, 2026-11-28) — złożenie, nie pojedynczy model: działa, gdy źródło albo strona poda osobne modele
(`opts.components`; część należy do najbliższego przodka z listy). Wierzchołek części jednego modelu leży w zamkniętej
bryle innego modelu i zostaje w niej po przesunięciu o `clashDepth` w ±x, ±y, ±z — styk powierzchni i pasowanie (wał
w otworze) nie są kolizją. Wynik podaje głębokość (≥ …) i miejsce. Pasowanie zamierzone: `userData.doctorOk = 'clash'`
na części (trzpień śruby w otworze gwintowanym); para modeli zamierzona — `opts.clashOk(a, b)`. Pasowanie tylko z
wybranymi modelami (z Tornado.io, 2026-12-18): `userData.clashWith = ['.j', 'crank']` na części albo przodku — część może
wchodzić tylko w modele, których nazwa kończy się jednym z podanych (sworzeń w tulejkach swojego stawu, czop korby
w korbowodach); kolizja z każdym innym jest zgłaszana (`doctorOk = 'clash'` zwalnia część całkiem i chowa też prawdziwe
przecięcia). Strona z całą sceną:
`node tools/doctor.mjs --scene <strona>` — strona wystawia `window.LabScene = { prepare?() (async), root(),
components() → [Object3D], clashOk?(a, b) }` (laboratorium mechaniki: wszystkie modele maszyny, śruby, krzyżaki,
regulator i urządzenia instalacji). Przy okazji w MechKit: faza wyciągnięć do środka (`bevelOffset = −bevelSize` —
obrys i otwory nominalne), faza ograniczona do 0,3 średniego odcinka obrysu (drobne zęby).

`floating` — części łączą się, gdy ich prostopadłościany (powiększone o tolerancję) się stykają. Przezroczyste bryły
(2026-11-28) też trzymają — pokrywa na obudowie w przekroju, styk pod przezroczystą pokrywą — ale tylko zamknięte bryły,
które są rzeczami: nie pręty (wiązka, struga: środkowy wymiar poniżej 1/8 najdłuższego), nie poświaty (mieszanie
addytywne), nie słabe objętości (krycie poniżej 0,2). Same nie są zgłaszane. Stanowisko testowe: gałka na szklanej
skrzynce — nie zgłoszona; lampa na wiązce światła — zgłoszona. Główna bryła, do której się mierzy (największa grupa), nie
może być grupą zgłoszoną jako osobna (`doctorOk = 'floating'` na wszystkich jej częściach — drugie urządzenie stojące
obok, np. puszka z przyciskiem przy przekaźniku): wtedy główną jest największa z pozostałych (`test/ground`: kula
oznaczona jako osobna, klocek wiszący nad blokiem — zgłoszony).

`zfight` przy `opts.ground` (2026-11-28) pomija ściany leżące na gruncie spodem do niego (spód stojącej rzeczy) — nigdy
ich nie widać. Stanowisko testowe `test/ground`: dwa klocki ze stropami w jednej płaszczyźnie — zgłoszone; dwa klocki
różnej wysokości, których spody leżą na gruncie — nie zgłoszone (bez gruntu byłyby).

Szkło (2026-11-30, v1.14.0): części rysowane bez zapisu głębi (`depthWrite: false` na wszystkich materiałach — szkło
w dwóch warstwach, tylnej i przedniej, z tej samej geometrii) nie walczą ze sobą o głębię: o tym, co jest na wierzchu,
decyduje kolejność rysowania, więc `zfight` pomija parę, w której żadna nie zapisuje głębi (para szkła z częścią
nieprzezroczystą dalej jest zgłaszana — tam migotanie jest możliwe). `hidden` nie liczy części wewnątrz przezroczystej
bryły (przezroczysta i bez zapisu głębi, krycie poniżej 0,95 albo `transmission`) — widać ją przez nią (skala w szkle
termometru). Stanowisko testowe `test/glass`: dwie szyby w jednej płaszczyźnie — nie zgłoszone, szyba na ścianie
nieprzezroczystego klocka — zgłoszona; pudełko w szklanej skrzynce — nie zgłoszone, w nieprzezroczystej — zgłoszone.

Wyjątki dla zamierzonych przypadków: `userData.doctorOk = 'floating'` (albo tablica testów) na części lub jej przodku.

Badane są widoczne siatki (bez instancjonowanych i szkieletowych) z materiałami, które coś rysują i nie są
przezroczyste (krycie ≥ 0,95, bez mieszania addytywnego). Siatka z kilkoma materiałami jest badana tylko wtedy, gdy
wszystkie są takie: jeśli choć jedna grupa jest przezroczysta, cała siatka wypada ze wszystkich testów — także jej
nieprzezroczyste trójkąty (`isSolid`). Przegląd 2026-11-26: żaden model z listy doktora nie ma takiej siatki.

## Użycie

- Strona: `tools/doctor.html` bada jeden model naraz — ten, z którym się otwiera (`?model=sea/lab/blyskawica`, bez tego pierwszy z listy), a każdy następny, gdy się go wybierze; „Examine all” (albo `?all=1`) bada całą listę. `window.doctorReport` — wyniki jako dane.
- Bez okna: `node tools/doctor.mjs` (porównanie z wzorcem), `--update` (nowy wzorzec), `--shots` (zrzuty).
  Jedna rodzina: `node tools/doctor.mjs rocks/` (modele, których id zaczyna się od podanego; porównanie z ich częścią
  wzorca, `--update` przepisuje tylko ją; strona: `tools/doctor.html?only=rocks/`). Filtr bez żadnego modelu — błąd.
- Strona ładuje kity Space przez `js/core/three-global.js` — w grafice Battle, jak laboratoria (od 0.12.0;
  wcześniej w trybie legacy r128). Na wyniki doktora nie ma to wpływu.

## Zmiany

- **2027-01-02 (v1.26.0)** — Człowiek III (`human/real…`, 3 modele) i modele z danymi w plikach (`load()`). Doktor znalazł w nim prawdziwy błąd: 493 ścianki ramion
  i dłoni były w siatce głowy, bo ich UV leżą w tym samym prostokącie, a tekstura była tam ucięta (`uvstretch`). Poprawiony podział w danych, teraz czysto.
- **2026-12-24 (v1.21.0)** — przegląd wszystkich modeli (właściciel: „sprawdzić doktorem wszystko i czy błędy są prawdziwe”).
  Zgłoszenia `zfight` i `seethrough` porównane z obrazem: kolor każdego trójkąta przy minimalnie zmienionej głębi (czy
  piksele zmieniają trójkąt) i tył ścian na czerwono z 48 kierunków. Skutki, wszystkie ogólne:
  - zamknięta bryła rozpoznawana z siatki (każda krawędź tyle samo razy w obie strony), nie tylko z typu geometrii —
    `inverted` widzi też toczone i sklejone części, a `facing` nie myli się na cienkich ściankach,
  - `zfight` zgłasza tylko ściany, które da się zobaczyć: z miejsca styku musi wyjść wolny promień (15 % wielkości modelu,
    we wnętrzu 0,5 m),
  - wnętrza (`opts.interior`): dziur szuka się z punktów w środku; punkt za ścianą jest pomijany; `facing` nie działa,
  - części na warstwie, której kamera nie rysuje (bryły zderzeń), i siatki druciane nie są badane,
  - `floating` przy `opts.ground`: rzecz stojąca sama na gruncie nie wisi,
  - rośliny PlantKit i maszyny złomowiska stoją na gruncie; nowe źródła: wnętrza i studio filmowe.
- **2026-12-14 (v1.16.0)** — testy `uvstretch` (tekstura ściśnięta, rozciągnięta albo rozmazana na części powierzchni)
  i `uvsmear` (cała część rozciągnięta w jedną stronę).
- **2026-12-14 (v1.15.0)** — przecięty agat (`rocks/agate-…`, 18 modeli, czysto), `userData.doctorSkip`, `find` bez
  rekurencji w `floating` (z Tornado.io).
- **2026-11-30 (v1.14.0)** — `zfight` pomija pary części bez zapisu głębi, `hidden` — przezroczyste bryły (szkło; stanowisko
  `test/glass`). Po przeglądzie ChemKit: fałszywe były wszystkie zgłoszenia nakładania szkła (13 naczyń, termometr, kranik)
  i schowania w szkle; prawdziwe — odwrócone ścianki szkła, łapy statywu, kranik, szpatułka, rura palnika, łuczywko
  (poprawione w modelach, także w Tornado.io). W pozostałych modelach bez zmian (pełny przebieg doktora).
- **2026-11-30 (v1.13.0)** — modele laboratorium chemicznego (`chem.js`) i materiałów budowlanych (`building-materials.js`).
- **2026-11-27 (v1.9.0)** — przedmioty laboratorium mechaniki (`tools/doctor/sources/mech.js`, `mech/…`, 64 modele:
  ustawienia domyślne i warianty skrajne, planeEps 0,2 mm, stojące na blacie z gruntem pod spodem). Ostrzeżenia
  `zfight`: hamulec tarczowy i falownik 7,5 kW (w `TODO.md`).
- **2026-11-26 (v1.8.0)** — ulice z laboratorium ulic (`tools/doctor/sources/streets.js`, `streets/…`, 53 modele).
- **2026-11-26 (v1.7.0)** — budynki HouseKit (`tools/doctor/sources/houses.js`, `houses/…`, każda część osobną siatką).
- **2026-11-26 (v1.6.0)** — z Tornado.io (doktor był tam kopią i dostał ogólne ulepszenia): `opts.ground` (grunt pod
  modelem w `seethrough` i `facing`), części powielane łączą w `floating`, `facing` zaczyna promienie najwyżej 1 cm od
  ściany (było 0,2 % modelu — na 40-metrowej ulicy 8 cm, więcej niż krawężnik); filtr rodziny
  `node tools/doctor.mjs rocks/` (`?only=`).
- **2026-11-26 (v1.5.1)** — `seethrough` przelicza normalną ściany macierzą normalną (odwrotną transponowaną),
  a nie samą macierzą świata: przy nierównej skali osi macierz przechyla normalną z jej ściany, więc ściana widziana
  z przodu mogła wyjść jako widziana od tyłu (fałszywa dziura). Stanowisko testowe ma zamkniętą bryłę rozciągniętą
  wzdłuż jednej osi (`stretched octahedron`, oktaedr × 3 wzdłuż x) — bez błędu; przed poprawką wychodziła na niej
  dziura (69 z 286 widoków). Jedyna zmiana w modelach: kadłub swarmera (skala 0,62 × 1 × 1) nie ma już dziury —
  to był fałszywy alarm (226 z 9 960 widoków pod ostrym kątem); reszta bez zmian.
  Zgłoszone w przeglądzie ChatGPT (przeglądy GPT, punkty 1–449).
- **2026-10-31 (v1.0.1)** — części lustrzane (ujemna skala, np. drugie koło zestawu kołowego): three.js rysuje je
  z odwróconą kolejnością wierzchołków, więc doktor czyta teraz ich trójkąty tak samo (`triVerts`: zamiana dwóch
  wierzchołków, gdy wyznacznik macierzy świata < 0). Dotyczy testów opartych na kierunku ściany (`zfight`,
  `facing`). Wcześniej tarcza koła po lustrzanej stronie wyglądała na zwróconą w tę samą stronę co spód znacznika
  na niej, więc wychodziło migotanie, którego na ekranie nie ma (wagony: 1 → 0). `seethrough` bez zmian —
  promień three.js przelicza normalną przez lustro sam.
- **2026-10-31** — `zfight` liczy tylko widoczne nakładanie: środek wspólnej części dwóch ścian (przycięcie
  trójkątów w 2D) nie może leżeć wewnątrz trzeciej zamkniętej bryły. Wcześniej końce szprych kół krzyżujące się
  w piaście dawały dziesiątki ostrzeżeń (łaziki, amfibia), choć leżą 7–9 mm w środku piasty. Nazwy części bez
  nazwy bez numeru porządkowego (grupowanie kopii). Modele morskie i stanowisko testowe — wyniki bez zmian.
  Przykład: hauler 87 → 3 ostrzeżenia (zostały: zlicowane ściany skrzyni, skrzynia na podłodze, koła tandemu
  nachodzące na siebie).
- Igły (`sliver`) na fazach zaokrąglonych prostopadłościanów (tabor) — zostają: każde ogólne kryterium, które je
  pomija, pomija też igły ze stanowiska testowego.
