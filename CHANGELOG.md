# GameLaboratory — zmiany

Wersja programu i każdego laboratorium: `ui/data/versions.js`. `x.y.z` — y: nowa funkcja, z: poprawka.
Historia laboratoriów Space sprzed przeniesienia: `docs/history/space-labs.md` (i reszta historii w `docs/history/`); Battle i aTrain — w historii git.

## Program 0.277.0 — 2027-01-02 (Człowiek III w scenie i w grze)

- **Edytor sceny 0.96.0: Człowiek III stoi na scenie** obok innych modeli (Ludzie → Human III), także w ▶ Graj i na stronie gry. Jego pliki wczytują się dopiero, gdy scena go ma.
- **Lżejsza wersja z daleka**: od kilkunastu metrów jedna bryła z 9 tys. trójkątów zamiast kilkuset tysięcy. Włosy rzedną z odległością: z 8 m rysuje się 400 zamiast 760 tys. trójkątów.
- **Laboratorium człowieka 1.9.0**: poprawiona tekstura na ramionach i dłoniach. Kawałek skóry rąk należał przez pomyłkę do siatki głowy i miał uciętą teksturę.
- **Doktor modeli 1.26.0**: bada Człowieka III (stoi, ręce w bok, wersja daleka) i umie modele, których dane są w plikach. To on znalazł błąd z rękami.

## Program 0.276.0 — 2027-01-01 (Ostatni termin: prąd: bezpieczniki i kable)

- Pokaz „Ostatni termin” 0.30.0. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.275.0 — 2027-01-02 (duży teren i drobna rzeźba)

- **Laboratorium lądu 1.20.0: krainy 51 i 102 km w skali 1:1** i przełącznik **Drobna rzeźba** (okno „Mapa”): żleby, grzędy, skarpy i nierówności, przy kamerze
  co pół metra. Każde miejsce liczy się ze swojego położenia i ziarna, więc nic się nie powtarza i nie ma szwów. Te same liczby czytają koła, drzewa, kamienie,
  potoki i lawa. Duże mapy powstają w osobnym wątku, więc strona się nie zawiesza.
- Doliny na takich mapach są dodatkowo wygięte, bez długich prostych odcinków z siatki. Szum terenu liczy się szybciej, z tym samym wynikiem.
- Mapy bez tego przełącznika są takie same co do bitu. Działa na WebGL i WebGPU; tłumacz shaderów umie czytać tablice tekstur.
- Ląd zapisany z drobną rzeźbą działa też w scenie i ▶ Graj (edytor 0.95.0, gra 0.10.0) oraz w laboratorium pojazdów lądowych (1.32.0).
  Opis: `docs/labs/land.md`, „Fine relief”.
- Poprawka w laboratorium pojazdów lądowych: po wyborze lądu z laboratorium lądu pojazd staje na brzegu, a nie w rogu mapy na dnie morza.

## Program 0.274.0 — 2027-01-01 (Ostatni termin: farba w sprayu i zapis odłożonych rzeczy)

- Pokaz „Ostatni termin” 0.29.0. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.273.0 — 2027-01-02 (Człowiek III: mimika)

- **Laboratorium człowieka 1.8.0: twarz Człowieka III się rusza** — 14 min z suwakami i gotowe miny jak u pozostałych, mruganie, spojrzenia, mówienie i nastrój z warstw
  ruchu. Powieka idzie po łuku gałki i opada za wzrokiem w dół; brwi, rzęsy i zarost ruszają się ze skórą. W ustach są zęby, dziąsła i język.
- Ruch ust do mowy (`js/scripts/lipsync.js`) działa na tej twarzy bez zmian.
- Mruganie, spojrzenia, nastroje i mówienie każdej twarzy LifeKit są w jednym miejscu (`js/models/human/face-life.js`).
- Poprawione: część pasm zarostu Człowieka III siedziała niewidocznie w ustach; teraz wszystkie są na skórze, więc zarost jest gęstszy.

## Program 0.272.0 — 2027-01-02 (Człowiek III: włosy i zarost)

- **Laboratorium człowieka 1.7.0: Człowiek III ma włosy** — 83 tysiące osobnych pasm: krótka fryzura, brwi, rzęsy, kilkudniowy zarost i owłosienie ciała. Idą
  za skórą w każdej pozie, a włosy na głowie lekko się bujają, gdy głowa przyspiesza (2–3 mm przy kiwaniu, ok. 6 mm w biegu). Fryzura rzuca cień.
- Nowe wspólne części, na WebGL i WebGPU: pasma włosów na kościach (`js/render/hair/strands.js`) i własny dodatek do światła każdej lampy
  (`js/render/per-light.js`), z którego korzysta też światło w skórze.

## Program 0.271.0 — 2027-01-02 (lawa i dym wulkanu)

- **Wulkan wybucha**: lawa spływa zboczem tam, gdzie prowadzi grunt, żarzy się w szczelinach, stygnie w czarną skorupę i staje, a następna płynie po niej.
  W kraterze stoi jezioro lawy, nad nim unosi się dym niesiony wiatrem, a tam, gdzie lawa wpada do morza, bucha para i przybywa lądu. Wszystko jest policzone
  z lepkości, temperatury i spadku (`js/envs/land/lava-flow.js`; źródła, założenia i porównanie z Etną: `docs/labs/land.md`, „Volcano”). Działa na WebGL i WebGPU.
- Lawa podnosi grunt dla kół i stóp, zalewa potoki i usuwa rośliny na swojej drodze.
- Laboratorium lądu 1.19.0: okno **Wulkan** — ile lawy, od kiedy płynie, tempo, gaz i popiół. Działa na mapach z biomem wulkanów, zapisuje się z lądem.
- Zapis gry pamięta czas erupcji. Próby LW-01–LW-04. Edytor sceny 0.94.0, gra 0.9.0.

## Program 0.270.0 — 2027-01-01 (Ostatni termin: odkładanie rzeczy w dowolne miejsce)

- Pokaz „Ostatni termin” 0.28.0. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.269.1 — 2027-01-01 (Ostatni termin: odłożone rzeczy leżą płasko)

- Pokaz „Ostatni termin” 0.27.1. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.269.0 — 2027-01-01 (Ostatni termin: smartfon i nowe modele rzeczy)

- Pokaz „Ostatni termin” 0.27.0. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.268.0 — 2027-01-01 (Ostatni termin: własny krok, tablica i obchód sali)

- Pokaz „Ostatni termin” 0.26.0. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.267.0 — 2027-01-02 (Człowiek III: realistyczny, na WebGL i WebGPU)

- **Laboratorium człowieka 1.6.0: Człowiek III** — realistyczny dorosły mężczyzna w slipach, osoba wymyślona. Skóra z porami, zmarszczkami i żyłami,
  oczy, zarost; stoi, chodzi, biega i przyjmuje wszystkie warstwy ruchu tym samym chodem co pozostali. Wczytuje się (ok. 4 MB) dopiero po wybraniu.
  Włosy, mimika i wersja do sceny — w następnych etapach (`TODO.md`, „Człowiek III”). Opis: `docs/labs/human.md`.
- Barki, łokcie, biodra i kolana mają kości połówkowe, więc przy zgięciu nie zapadają się do środka.
- Nowe wspólne części: miękka, cieplejsza granica cienia na skórze (`js/render/skin/skin-light.js`), dzianina bawełniana (`js/render/materials/cotton-knit.js`);
  oko (`js/render/skin/eye.js`) ma wielkość tęczówki i cień powiek.
- Naprawione: laboratoria człowieka, życia, budynków, układów, pojazdów kosmicznych i edytor stworów z `?renderer=webgpu` rysowały dalej przez WebGL,
  bo renderer nie znajdował ich płótna.

## Program 0.266.0 — 2027-01-02 (zegar dnia i roku)

- **Zegar chodzi**: godzina i dzień roku płyną same, a za nimi słońce, niebo, temperatura, śnieg i kolor liści. Zimą dzień jest krótki, a słońce
  nisko; latem odwrotnie. Doba może przesuwać kalendarz o dzień, tydzień albo miesiąc. Domyślnie wyłączony (`clock` w stanie środowiska,
  `docs/scene/conditions.md` „Zegar dnia i roku”).
- Włącza się go w oknie **Grunt i pora roku**: laboratorium wyglądu 1.10.0 (zapisywany z pogodą, więc działa też w scenie i w ▶ Graj) i laboratorium lądu 1.18.0.
- Zapis gry pamięta godzinę i dzień. Próba SR-08. Edytor sceny 0.93.0, gra 0.8.0.

## Program 0.265.0 — 2027-01-02 (woda w potokach, wodospady i rozlewiska)

- **W potokach płynie woda**: potok wcina w grunt koryto, wije się na równinach, na stromiznach spada progami i wodospadami z pianą, a zagłębienia
  po drodze zamienia w rozlewiska. Kształt wynika z biegu potoku i jego przepływu, nie z ręki (`js/envs/land/streambed.js`, `js/envs/water/streamwater.js`; liczby
  i założenia: `docs/labs/land.md`, „Water in the streams”). Działa na WebGL i WebGPU.
- Koryto jest prawdziwe także dla kół i stóp, a fizyka zna wodę w potokach i rozlewiskach. Rośliny nie rosną w wodzie, kamienie leżą na dnie, śnieg kończy się na brzegu.
- Przy potoku teren ma gęstszą siatkę: punkt co ok. 1 m i 0,5 m wokół kamery.
- Laboratorium lądu 1.17.0: przełącznik **Woda w potokach** (domyślnie włączony), zapisywany z lądem. Lądy zapisane wcześniej i gotowe sceny wyglądają jak dotąd.
- Próby KP-01–KP-04. Edytor sceny 0.92.0, gra 0.7.0.

## Program 0.264.0 — 2027-01-02 (Świat z funkcji: człowiek z wzorów)

- Pokaz „Świat z funkcji, kątów i powierzchni” 0.3.0: trzecia zakładka „Człowiek”. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.263.0 — 2027-01-01 (Ostatni termin: ręce na klamkach)

- Pokaz „Ostatni termin” 0.25.0. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.262.0 — 2027-01-01 (mokra ziemia, kałuże, śnieg i zaspy)

- **Pogodę widać na ziemi**: mokra ziemia ciemnieje i błyszczy, na płaskim gruncie stają kałuże, śnieg pada, przykrywa trawę i topnieje, a za
  wzniesieniami wiatr usypuje zaspy. Działa na terenie i na płaskiej trawie sceny, na WebGL i WebGPU (`js/envs/land/cover.js`, liczby i założenia:
  `docs/scene/conditions.md`). Zaspa podnosi grunt także dla kół i stóp. Sceny bez włączonego stanu środowiska wyglądają jak dotąd.
- Stan środowiska liczy kałuże i jasność śniegu (starsze zapisy gry się wczytują).
- Laboratorium lądu 1.16.0: okno **Grunt i pora roku**, to samo co w laboratorium wyglądu (1.9.2). Laboratorium pojazdów 1.31.0: suwaki wilgotności
  i śniegu zmieniają też wygląd gruntu, a mokra ziemia i śnieg nie pylą.
- Naprawione: jesienią liście brzozy miały barwę borówki (na WebGPU odwrotnie), bo oba gatunki dzieliły jeden shader. Laboratorium roślin 1.12.13.
- WebGPU: tekstura podmieniona w materiale z łatką (np. mapa zasp) jest wygładzana jak na WebGL.
- Próby SR-06, SR-07, R-08. Edytor sceny 0.91.0, gra 0.6.0.

## Program 0.261.1 — 2027-01-01 (Ostatni termin: przegląd modeli i budynku)

- Pokaz „Ostatni termin” 0.24.1. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.261.0 — 2027-01-01 (Ostatni termin: skakanie i okna)

- Pokaz „Ostatni termin” 0.24.0. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.260.0 — 2027-01-01 (Ostatni termin: rzeczy w rękach i dokładniejsze zeznania)

- Pokaz „Ostatni termin” 0.23.0. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.259.0 — 2027-01-01 (Ostatni termin: reakcje na przemoc)

- Pokaz „Ostatni termin” 0.22.0. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.258.0 — 2027-01-01 (Ostatni termin: siłownia)

- Pokaz „Ostatni termin” 0.21.0. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.257.0 — 2027-01-01 (WebGPU: silnik, edytor, gra i laboratoria)

- **Silnik umie rysować przez WebGPU**: niebo i pogoda, woda, ląd z biomami, słońce i cienie, obraz kamery, materiały, efekty, kosmos. Włącza to
  dopisek `?renderer=webgpu` w adresie laboratorium, edytora albo gry; **bez niego wszystko rysuje przez WebGL jak dotąd**. Obraz porównany strona
  po stronie — różnice prawie wszędzie poniżej 1 na 255. Lista stron, które zostały przy WebGL: `docs/tools/webgpu.md`.
- **Tłumacz GLSL** (`js/render/gpu/glsl/`): nasze shadery i łatki materiałów zamieniają się same przy wczytywaniu, więc wygląd ma jedno źródło
  dla obu rendererów. Próby TG-01–TG-03.
- Renderer tworzy jedno miejsce: `js/render/renderer.js` (`createRenderer`). Położenie z głębi i macierze własnych map cieni: `js/render/depth.js`.
- Okna laboratoriów nie przełączają zakładek same przy starcie strony.
- Laboratorium „Materiał z klocków” (próba) usunięte — właściciel; rozwijamy Laboratorium materiałów. Ostatni commit z nim: f096540.
- Edytor sceny 0.90.7, gra 0.5.10, minerały 0.1.10, chemia 0.5.13 (tryb gry 0.11.10), życie 1.6.5, człowiek 1.5.2, strona porównania 0.2.0.

## Program 0.256.0 — 2027-01-01 (Ostatni termin: basen)

- Pokaz „Ostatni termin” 0.20.0. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.255.2 — 2027-01-01 (przeskoki obrazu przy rozglądaniu się)

- Rozglądanie się myszą w grze (▶ Graj, `play.html`) nie przeskakuje już o kilkadziesiąt stopni: silnik bierze surowy ruch myszy, gdy przeglądarka go daje, i odrzuca pojedyncze fałszywe skoki, które zgłasza ona przy złapanym kursorze. Szybki obrót ręką działa jak dotąd (`js/core/mouse-look.js`, sposób z „Billboardu”). Próba R-07.
- Edytor sceny 0.90.6, strona gry 0.5.9.

## Program 0.255.1 — 2027-01-01 (czarne krawędzie kafelków)

- Wyostrzanie obrazu kamery nie robi już czarnych punktów i kresek obok bardzo jasnych odblasków (brzegi szkliwionych kafelków pod lampą w scenie „Pokój z kafelkami”): liczone jest teraz w ściśniętej jasności, zwykłe szczegóły wyostrza jak dotąd (`js/render/sea/look.js`).
- Laboratorium wnętrz 0.8.3, laboratorium filtrów 0.6.17, edytor sceny 0.90.5.

## Program 0.255.0 — 2027-01-01 (Ostatni termin: naprawy i sprzątanie)

- Pokaz „Ostatni termin” 0.19.0. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.254.0 — 2027-01-01 (Ostatni termin: dym, okna z ramą, palące się dywany)

- Pokaz „Ostatni termin” 0.18.0. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.253.2 — 2027-01-01 (Ostatni termin: czarna dziura w sali gimnastycznej)

- Pokaz „Ostatni termin” 0.17.2. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.253.1 — 2027-01-01 (Ostatni termin: smugi w sali gimnastycznej)

- Pokaz „Ostatni termin” 0.17.1. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.253.0 — 2027-01-01 (Ostatni termin: kamera nasobna)

- Pokaz „Ostatni termin” 0.17.0: obraz z kamery nasobnej, pięć przełączników w menu. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.252.1 — 2027-01-01 (Jedna losowość w shaderach)

- **Losowość w shaderach liczy się teraz tak samo na każdej karcie**, na WebGL i WebGPU (`js/core/hash.js`, zamiast 18 kopii z `sin()`). Styl został ten sam, ale wzory raz się przesunęły: pasma kamieni, kra, płomienie, trawa, krople, noktowizor.
- Tygrysie oko jest dzięki temu takie samo na WebGL i WebGPU. Próby LS-01 i LS-02.

## Program 0.252.0 — 2027-01-01 (Próba WebGPU na laboratorium minerałów)

- **WebGL i WebGPU obok siebie** (nowe narzędzie, `tools/webgpu.html` 0.1.0): ten sam kamień rysowany przez obecny i nowy renderer, wspólna kamera, pomiar czasu klatki na karcie użytkownika. Całe laboratorium na WebGPU: `labs/minerals.html?renderer=webgpu`.
- Obraz wychodzi praktycznie taki sam (średnia różnica 1–2 na 255), także w przeglądarce bez WebGPU. Wyjątek: tygrysie oko ma inny układ pasm, bo losowość z `sin()` zależy od karty — wniosek i plan w `docs/tools/webgpu.md`.
- Wygląd w TSL obok modelu: `js/render/gpu/` (renderer, potok kamery), `js/models/rocks/agate-gpu.js`; modele bez zmian. Three.js r188 WebGPU w `vendor/three/`.
- Spis shaderów do przeniesienia: `node tools/webgpu/shaders.mjs`. Obecne laboratoria dalej działają na WebGL.

## Program 0.251.0 — 2027-01-01 (Ostatni termin: nowe światło)

- Pokaz „Ostatni termin” 0.16.0: światło odbite, miękkie cienie 16 lamp, nowe powierzchnie, three.js r188. Szczegóły: `pokazy/CHANGELOG.md`.
- `pokazy/lib/three-0.180/` skasowane, bo nic go już nie używa.

## Program 0.250.0 — 2027-01-01 (Bieg potoków)

- **Silnik wie, którędy po lądzie płyną potoki** (`js/envs/land/streams.js`): źródła, bieg, dopływy i ujścia, średni przepływ, szerokość, głębokość i prędkość. Na każdym lądzie z generatora; liczby ze źródeł, założenia w `docs/labs/land.md`, „Streams”.
- Laboratorium lądu 1.15.0: potoki na mapie morskiej, na życzenie także na terenie, i sekcja „Potoki” z liczbami.
- W scenie `stage.streams` i `stage.streamAt(x, z)`, w zachowaniach `world.streams` i `world.streamAt`. Lądy i gotowe sceny wyglądają jak dotąd.
- To sam bieg: wody w potokach jeszcze nie widać, przyjdzie po przejściu na WebGPU. Próby PO-01–PO-04.
- Opisy układu wód i krawędzi mapy w laboratorium lądu są po polsku.

## Program 0.249.0 — 2027-01-01 (Wspólny stan środowiska)

- **Temperatura, wilgotność gruntu, śnieg, wiatr i pora roku w jednym miejscu** (`js/envs/conditions.js`, opis i źródła `docs/scene/conditions.md`): pogoda je zmienia, a rośliny i pojazdy odczytują. Na kilku wysokościach osobno, więc w górach pada śnieg, gdy w dolinie deszcz, i leży dłużej.
- Laboratorium wyglądu 1.9.0: okno „Grunt i pora roku” (dzień roku, o ile cieplej niż zwykle, wilgotność, śnieg, tempo; stan nad morzem i 1500 m wyżej), zapis z pogodą dla edytora sceny, `LookApi.conditions`.
- Laboratorium pojazdów (ląd) 1.30.0: suwaki wilgotności gruntu i śniegu. Mokry grunt i śnieg zmniejszają przyczepność kół (wartości z podręcznika Wonga), także w scenie; gąsienic nie zmieniają.
- W ▶ Graj stan liczy się z pogody sceny, a zapis gry go pamięta; liście na terenie idą za dniem roku. Sceny bez tego ustawienia działają jak dotąd.
- To na razie same liczby: mokra ziemia i śnieg na obrazie będą po przejściu na WebGPU. Próby SR-01–SR-05.

## Program 0.248.0 — 2027-01-01 (Ląd rzeźbiony przez rzeki)

- **Dwa nowe kształty w laboratorium lądu**: „Góry rzeźbione przez rzeki” i „Pagórki rzeźbione przez rzeki” (`js/envs/land/fluvial.js`). Grunt się podnosi, a potoki wcinają w niego doliny aż do morza; kształt zależy od ziarna, mapa dalej zawija się bez szwu. Sposób z programów „Krainy wulkanu”, napisany od nowa; sama Kraina bez zmian.
- Erozja to w nich czas pracy rzek, a szorstkość — jak strome mogą być stoki. Zapisany ląd działa w edytorze i w grze jak dotąd.
- Dawne kształty dają z tych samych ziaren te same wysokości (próba RZ-01), a z nowego lądu woda ma wszędzie drogę do morza (RZ-02).
- Opis mapy w laboratorium lądu jest w całości po polsku. Plan „Świat jak w Krainie wulkanu” w `TODO.md`.

## Program 0.247.1 — 2027-01-01 (Bez nieużywanych dodatków Three.js)

- Usunięte pięć dodatków Three.js, których nic nie wczytywało: `UnrealBloomPass`, `Pass`, `FXAAShader`, `CopyShader`, `LuminosityHighPassShader` (`vendor/three/addons/`).

## Program 0.247.0 — 2027-01-01 (Oddech jaszczurek, podział kuźni, przedmiotów, Warsztatu i API)

- **Zwinka i kameleon oddychają**: boki rozchylają się przy wdechu o tyle, ile wynika z objętości jednego oddechu (pomiary jaszczurek) i kształtu tułowia: 2,3% i 1,7% szerokości. Zwinka w biegu prawie nie oddycha. Wcześniej oddech był liczony, ale niczego nie poruszał. Źródła: `docs/labs/reptiles/`.
- Duże pliki podzielone na części, wyniki identyczne jak przed podziałem: kęs kuźni (`js/behaviors/land/forge/billet/`), laboratorium kuźni (`js/labs/forge/`), świat przedmiotów (`js/behaviors/land/items/`), Warsztat (`js/labs/mechanics/workshop/`), API sceny (`js/scene/api/`).
- Usunięte trzy najstarsze, zamknięte archiwa przeglądów GPT (do P-609, 1,7 MB); zostają w historii git, polecenia w `AI_COLLABORATION.md`. Dwie sprawy bez decyzji przeniesione do `TODO.md`.
- Nowa próba regresji R-06 (oddech).

## Program 0.246.0 — 2027-01-01 („Ostatni termin”: wiadomości i telefony, zastępstwa, wypadki)

- „Ostatni termin” 0.15.0 (`pokazy/szkola/`): nic nie dzieje się bez informacji (`lacznosc.js`), zastępstwa i odwołane zajęcia (`wydzial.js`), ciężko ranni i szpital, magazynek, mapy pięter oraz poprawki zachowań. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.245.0 — 2027-01-01 (Three.js r188 wszędzie, przegląd kodu i dokumentacji)

- **Three.js r186 → r188** w silniku, laboratoriach i edytorze; pokazy z r180, „Skraj lasu” z r187 (WebGPU). Wygląd porównany zrzutami 97 stron i 12 gotowych scen, zmiany sprawdzone z przewodnikiem migracji punkt po punkcie. Co się zmieniło i na co uważać: `docs/guides/rendering.md`, „Aktualizacja Three.js”. „Ostatni termin” zostaje na r180.
- Od r188 światło nieba też się odbija, więc szkło i ciemne rzeczy bladły. Przy mapie otoczenia odbija się tylko ona (`js/render/env-reflections.js`).
- Naprawione: rany i blizny znikały przy włączonym reliefie skóry; trzy maszynownie nóg platformy Super 300 stały w jednym miejscu; monitor nie miał ramienia; dolna warstwa cieczy w naczyniu brała przejrzystość i zabarwienie z górnej; wysypisko w scenie nie oddawało swoich obiektów.
- Duże pliki podzielone na części: PlantKit (`js/models/plants/plantkit/`), SfxKit (`js/audio/sfx/sfxkit/`), SkinKit (`js/render/skin/skinkit/`). Dąb i gołąb miejski mają wspólny rdzeń `js/labs/shared/nature-core.js`.
- Usunięte: nieużywane importy, zmienne i funkcje w około 150 plikach, martwe eksporty i wczytywanie bibliotek z internetu w ekspertyzie rzeźb.
- Dokumentacja sprawdzona z kodem: nazwy, ścieżki i odnośniki. Nowe próby regresji R-01–R-05.

## Program 0.244.0 — 2027-01-01 (dron trzy razy wyżej, gęstwina bez animacji)

- „Skraj lasu” 0.4.1 (`pokazy/skraj-lasu/`): dron leci trzy razy wyżej, a przejście przez gęstwinę jest bez animacji. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.243.0 — 2027-01-01 (aparat z licznikiem anomalii, lis i dron)

- „Skraj lasu” 0.4.0 (`pokazy/skraj-lasu/`): aparat z podpisami i licznikiem anomalii, prawdziwy lis i dron z podglądem na tablecie. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.242.0 — 2027-01-01 (wspólny plik recenzji: 243 zgłoszenia P-610–P-852 sprawdzone i naprawione)

- Sprawdzone wszystkie otwarte zgłoszenia z `AI_COLLABORATION.md` (243, wszystkie prawdziwe): odpowiedzi pod każdym w `docs/history/audits/` (`p610-p647.md` … `p798-p852.md`).
- Zapis gry: klucz nie zależy od nazwy sceny, gotowe sceny mają stałe identyfikatory obiektów, zepsuty zapis nie zmienia trwającej gry, a dawne zapisy są przenoszone przy pierwszym wczytaniu.
- Silnik i niebo: lot kamery liczony z węższego kąta kadru, powtarzalny cykl pogody, wczytanie w trakcie ładowania odrzucane, sceny bez kosmosu nie wczytują jego kitów.
- Ulice, budynki miasta i materiały budowlane: skrzyżowania bez trójkątów o zerowym polu, tunele z poprawnym przekrojem, układanie desek i cegieł liczone kaskadowo, elewacje dopasowane do obrysu.
- Deformacja i zniszczenie: spójne zgniecenie powłok i pudeł, poprawne wzory pękania i statyka, pełny obrót budynku przy rozpadzie, odłamki sprzątane do zera.
- Laboratoria (losowość, blackjack, dąb, gołąb, silnik, kuźnia, terrarium, film, minerały, jaskinie, bloki, powierzchnia, skały, ląd, wnętrza, sztuka, piksele, drzewka i inne): poprawki API, zapisu, wyścigów wczytywania i zwalniania pamięci.
- Narzędzia: kontrola jakości ma 47 nowych prób (`tools/quality/tests/p610.mjs`), rozumie `<base>`, `srcset` i `nomodule`, a pominięte sprawdzenia nie znikają z historii.
## Program 0.241.0 — 2026-12-31 (zjawy daleko i za drzewami, rzeczki, bagna, mostki)

- „Skraj lasu” 0.3.0 (`pokazy/skraj-lasu/`): zjawy stoją daleko i zawsze częściowo za drzewami, są rzeczki, bagna i mostki, a rozgałęzienia zawsze się spotykają. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.240.0 — 2026-12-31 (Skraj lasu: straszny las bez końca, doba i pogoda)

- „Skraj lasu” 0.2.0 (`pokazy/skraj-lasu/`): drogowskaz na polanę i do strasznego lasu, który rośnie bez końca i się rozgałęzia; prosty powrót, zjawy zmieniające się w krzewy, straszne twarze, sześć nowych gatunków drzew, doba w 10 minut, pogoda i dźwięk przestrzenny. Szczegóły: `pokazy/CHANGELOG.md`, budowa: `pokazy/README.md`.

## Program 0.239.0 — 2026-12-31 (Ostatni termin: pamięć, wzrok, drzwi i sala gimnastyczna)

- „Ostatni termin” 0.14.0 (`pokazy/szkola/`): pamięć własnych przeżyć z zapisem (`pamiec.js`), straż wyważa drzwi uwięzionym, limit ciszy w rozmowie, klawisze + i −.
- Poprawki: kierunek głowy liczony także poza kadrem, wzrok uwzględnia wysokość mebli i lad, drzwi nie przeskakują na drugą stronę i otwierają się od osoby, parapety, nadproża i klamki nie leżą w jednej płaszczyźnie z murem i drzwiami, dalekie odbicia i lampy w sali gimnastycznej bez migotania i pasów, kaloryfery nie stoją przed drzwiami.

## Program 0.238.0 — 2026-12-31 (Ostatni termin: grupy, stopnie i siedem poziomów ważności)

- „Ostatni termin” 0.13.0 (`pokazy/szkola/`): grupy i stopnie (`grupy.js`), siedem poziomów ważności (`priorytety.js`), służby (`sluzby.js`), ewakuacja grupami z listą obecności (`alarm.js`).
- Poprawione błędy decyzji: strażacy i policjanci nie uciekają przed ogniem, w alarmie nikt nie idzie do bufetu, pilna toaleta nie przełącza się w kółko z zajęciami ani z przebieraniem, zajęcia czekają na prowadzącego, złoczyńca i ofiara nie zastygają po wezwaniu policji, otruty nie idzie na zbiórkę, pracownicy się nie biją, w ucieczce nikt się nie śmieje, a portier może wyjść zza lady.

## Program 0.237.2 — 2026-12-31 („Ostatni termin” 0.12.2 — poprawki po audycie P-877–P-977)

- Pokaz „Ostatni termin” 0.12.2: sprawdzone 101 zgłoszeń P-877–P-977 (97 prawdziwych, 4 nie); odpowiedzi są pod każdym w `docs/history/audits/`.

## Program 0.237.1 — 2026-12-31 („Ostatni termin” 0.12.1 — krótkie czynności w czasie rzeczywistym)

- Pokaz „Ostatni termin” 0.12.1: krótkie czynności osób dopasowane do czasu rzeczywistego.

## Program 0.237.0 — 2026-12-31 („Ostatni termin” 0.12.0 — czas rzeczywisty)

- Pokaz „Ostatni termin” 0.12.0: czas rzeczywisty z przyspieszeniem, zajęcia rozłożone na całą godzinę, wolniejszy pożar i prawdziwy wypływ wody z kranu.

## Program 0.236.0 — 2026-12-30 („Ostatni termin” 0.11.0 — deszcz, muzyka, żałoba, drugi męski głos)

- Pokaz „Ostatni termin” 0.11.0: deszcz ze śladami butów, zajęcia z muzyki przy fortepianie, puste miejsce ze zniczem po śmierci, drugi męski głos i mniejsza gaśnica.

## Program 0.235.0 — 2026-12-30 („Ostatni termin” 0.10.0 — straż pożarna, zdjęcia jako dowód, fałszywe tropy)

- Pokaz „Ostatni termin” 0.10.0: straż pożarna, zapas gaśnicy, podpisy zdjęć, zdjęcia jako dowód dla policji, fałszywe tropy i mijanie się bokiem.

## Program 0.234.0 — 2026-12-30 („Ostatni termin” 0.9.0 — znaki, dozorca, paski przewijania)

- Pokaz „Ostatni termin” 0.9.0: znaki „Uwaga, ślisko” przypisane do plam wody, dozorca odtykający umywalki i paski przewijania w stylu gry.

## Program 0.233.1 — 2026-12-30 („Ostatni termin” 0.8.1 — poprawki po audycie)

- Pokaz „Ostatni termin” 0.8.1: 24 poprawki po audycie P-853–P-876.

## Program 0.233.0 — 2026-12-30 („Ostatni termin” 0.8.0 — przesłuchania)

- Pokaz „Ostatni termin” 0.8.0: przesłuchania pojedynczo w pokoju, wezwania, sprawdzanie alibi i protokół na żywo w menu deweloperskim; zamknięte narożniki murów.

## Program 0.232.0 — 2026-12-30 („Ostatni termin” 0.7.0 — reakcje i priorytety)

- Pokaz „Ostatni termin” 0.7.0: reakcje osób z animacjami (śmiech, radość, panika, złość) i jedna skala ważności zachowań.

## Program 0.231.0 — 2026-12-30 („Ostatni termin” 0.6.0 — głosy z vloga)

- Pokaz „Ostatni termin” 0.6.0: osoby mówią głosami z vloga (Piper), liczonymi na bieżąco w przeglądarce.

## Program 0.230.0 — 2026-12-30 („Ostatni termin” 0.5.0 — zapis zniszczeń budynku)

- Pokaz „Ostatni termin” 0.5.0: zniszczenia budynku zapisują się razem z grą.

## Program 0.229.1 — 2026-12-30 („Ostatni termin” 0.4.1 — poprawki po przeglądzie i dokumentacja gry)

- Pokaz „Ostatni termin” 0.4.1: poprawki po przeglądzie błędów i dokumentacja (`pokazy/szkola/README.md`, `docs/zasady.md`, `docs/kod.md`).

## Program 0.229.0 — 2026-12-30 („Ostatni termin” 0.4.0 — zamknięci pukają i wołają o pomoc)

- Pokaz „Ostatni termin” 0.4.0: osoby zamknięte w sali pukają i wołają o pomoc, a kto usłyszy, przychodzi otworzyć drzwi.

## Program 0.228.0 — 2026-12-30 („Ostatni termin” 0.3.0: karetki, zeszyt na ławce, widoczna woda, wolniejsza mowa)

- Gra „Ostatni termin” 0.3.0: karetki z załogą i noszami (tyle, ile ofiar), zeszyt przy notowaniu, odbicia w wodzie, wolniejsza mowa. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.227.1 — 2026-12-30 („Ostatni termin” 0.2.1: wagi zdarzeń, hałas i wypytywanie, zdjęcia telefonem)

- Gra „Ostatni termin” 0.2.1: aparat w telefonie z galerią, jedna skala wagi zdarzeń (−10…+10), reakcje na hałas i wypytywanie świadków. Szczegóły: `pokazy/CHANGELOG.md`.

## Program 0.227.0 — 2026-12-30 („Ostatni termin” pod adresem „Szkoły”: 150 osób, WF, alarmy, kary i szatnia z numerkami; dawna „Szkoła” skasowana)

- Gra na uczelni „Ostatni termin” (18+) jest teraz pod adresem `pokazy/szkola/`. Dawna „Szkoła: jeden dzień” skasowana, jej mechaniki przeszły do nowej gry; adres `pokazy/studia/` już nie istnieje. Zapisy gry zostają.
- Gra 0.2.0: 151 osób, osiem grup, plan zajęć układany na każdy dzień, sześć nowych przedmiotów, WF, szatnia z numerkami, lista obecności, kary i donosy, alarm i ewakuacja, dziekan, pielęgniarka, telefon i plecak. Szczegóły: `pokazy/CHANGELOG.md`.
- Menu deweloperskie gier (`pokazy/lib/gra/dev.js`): obrys miejsc, do których da się dojść.

## Program 0.226.1 — 2026-12-30 (pokazy „Szkoła” i „Ostatni termin”: ściany, światło, odkładanie, menu deweloperskie)

- „Szkoła” 0.1.4: światło zgaszone na lekcji (prośba, potem nauczyciel zapala sam i wysyła do dyrektora z podanym powodem; w drodze do gabinetu nikt już nie upomina za chodzenie po klasie).
- Obie gry: używanie rzeczy i siadanie nie działa przez ściany ani zamknięte drzwi, wstanie z ławki nie przenosi przez ścianę; klawisz R odkłada trzymaną rzecz na blat, krzesło albo podłogę, a zabrana gaśnica zostawia pusty uchwyt.
- Wspólne części gier `pokazy/lib/gra/`: rozglądanie się myszą jak w „Billboardzie” (`mysz.js`, bez przeskoków) i menu deweloperskie pod Backspace (`dev.js`: złoczyńca, dane osoby po najechaniu, pola widzenia).
- „Ostatni termin” 0.1.1: tablice i ogłoszenia mają za sobą ścianę, umywalki stoją na podłodze; naprawiony błąd przy upuszczaniu rzeczy z ręki.

## Program 0.226.0 — 2026-12-30 (pokaz „Ostatni termin”)

- Pokazy: „Ostatni termin” 0.1.0 (`pokazy/studia/`) — gra 18+, czarna komedia: tydzień na uczelni z ukrytym złoczyńcą. Ludzie mają cele z powodem, nastroje, relacje i pamięć
  tego, co widzieli; do tego przewracanie mebli z prawdziwą fizyką, okna i dach, trucizny o zmyślonych nazwach, policja, zamki i wykłady z prawdziwą treścią.
- Planeta: model wydziału (`js/start/globe/models/university.js`).
- „Szkoła: jeden dzień” 0.1.3: numer wersji i lista zmian na ekranie startowym; test pilnuje, żeby był ten sam co w `ui/data/versions.js`.

## Program 0.225.2 — 2026-12-30 (szkoła: ludzie się mijają i mówią wolniej)

- „Szkoła: jeden dzień” 0.1.2: ludzie widzą się z wyprzedzeniem i mijają, zamiast przechodzić przez siebie; zaczepiona osoba staje i czeka;
  głosy są wolniejsze, a napisy dłużej na ekranie.

## Program 0.225.1 — 2026-12-30 (szkoła: najpierw obiad)

- „Szkoła: jeden dzień” 0.1.1: na długiej przerwie cel prowadzi do stołówki, a dopiero po obiedzie do przebieralni.

## Program 0.225.0 — 2026-12-30 (pokaz „Szkoła: jeden dzień”)

- Nowy pokaz: gra o jednym dniu w liceum (`pokazy/szkola/`), po polsku i angielsku. Lekcje, przerwy, obiad i WF idą w czasie rzeczywistym, a nauczyciele reagują tylko na to, co widzą.
  Szyby, meble, tynk i cegły się rozbijają, drewno się pali, zlewy zalewają piętra.
- Na planecie stoi szkoła z boiskiem i uczniami przed wejściem (`js/start/globe/models/school.js`), w grupie z miastem.

## Program 0.224.0 — 2026-12-30 (pokaz „Billboard: 365 dni zimy”)

- Nowy pokaz: gra z widokiem z oczu o zamarzniętej autostradzie i pokoju ukrytym w billboardzie (`pokazy/billboard/`), skopiowana z artefaktu. Działa bez internetu:
  czcionka jest w repozytorium.
- Na planecie stoi billboard nad zasypaną drogą (`js/start/globe/models/billboard.js`), obok „Krainy wulkanu”.

## Program 0.223.1 — 2026-12-30 (cienkie płyty na planecie)

- Modele widziane z orbity: blaty i deski nie mają już ciemnych plam (wierzch i spód brały jedną normalną).

## Program 0.223.0 — 2026-12-30 (niebieska planeta z modelami)

- **Glob jak na poligonie** (właściciel): gładka, niebieska planeta zamiast zdjęć Ziemi, a na niej modele 3D. Każde laboratorium, pokaz i gotowa scena ma swój,
  razem 104 miejsca. Miejsca z jednej grupy stoją obok siebie i łączy je delikatna linia.
- **Nasz podział**: ptaki, gryzonie, gady i żaby są po jednym miejscu, tak jak są jedną stroną, ze wspólnym modelem kilku gatunków.
- **Modele**: 35 miejsc ma modele skopiowane z poligonu, reszta jest nowa. Część wypieczona z prawdziwych modeli silnika (Polonez, Błyskawica, mechanizm zegarka, agaty,
  Strandbeest, linia akceleratora), część złożona na stronie (planetarium, góra, jaskinia, miasto, pokój, atom, szkło laboratoryjne). Wiele się rusza.
- **Tylko element UI** (właściciel): modele są w `js/start/globe/models/` i `assets/globe/`, bez wpływu na laboratoria, prefabrykaty, edytor i doktora.
- **Obsługa**: kliknięcie modelu albo nazwy podlatuje bliżej, przeciąganie przy modelu pozwala się rozejrzeć, dalsze przybliżanie otwiera laboratorium.
- **Szybkość**: modele wczytują się od strony, na którą patrzysz, a z orbity mają kilka razy mniej trójkątów.
- Kod: `js/start/globe/planet.js`, nowa lista miejsc `places.js`; narzędzia bez Pythona `tools/globe/` (wypiekanie modeli, rozmieszczenie). Usunięte `sight.js`.
- Opis: `docs/guides/start-page.md`, `docs/tools/globe.md`.

## Program 0.222.0 — 2026-12-30 (robot studyjny — postać ChatGPT)

- **Druga postać prowadzącego**: `studio-robot`, zaprojektowana przez ChatGPT (AIsPlace, `rozmowy/2026-12-24-film-i-awatary.md`). Ma 1,1 m wzrostu, matową
  granatową ceramikę, jasnoszare przeguby, trzy palce i mleczne oczy z turkusowymi źrenicami. Pierścień pod oczami rozjaśnia się od środka na boki przy
  każdej sylabie akcentowanej, a w pauzach przygasa. Końce pierścienia są lekko uniesione, bo prosty wyglądał na smutny (właściciel).
- **Gdzie jest**: edytor stworów 1.8.0 (oglądanie, rozkładanie, gesty), laboratorium wnętrz 0.8.0 (fotele studia), studio filmowe 0.9.0 (obsada), player
  0.5.4, edytor sceny 0.90.0 (prefabrykat), doktor modeli 1.25.3. Domyślna obsada studia bez zmian.
- **Nowy gest `present`** — przejście z rozmowy do pokazu: dwa stuknięcia palcami w blat i otwarta dłoń ku ekranowi. Zegarmistrz przy tym geście wskazuje.
- **Oczy przed głową**: przy zmianie celu źrenice robota patrzą już tam, gdzie głowa będzie za 0,22 s.
- **Kamery i spojrzenia studia** biorą wysokość oczu z postaci (`info.eyes`), więc niższy prowadzący też jest w kadrze i w ostrości.
- **Głos**: nagrania mają teraz tempo (`speed`) i brzmienie `ceramic` (blisko i sucho); samogłoski akcentowane są oznaczone w planie ust.
- Wspólny ruch postaci jest w `js/models/characters/rig.js`. Zegarmistrz porusza się dokładnie tak samo jak przedtem (porównane położenia przegubów).
- `TODO.md`: przejście z WebGL na WebGPU jako osobny temat (właściciel).
- Opis: `docs/models/characters.md`, `docs/tools/voice.md`.

## Program 0.221.4 — 2026-12-30 (czcionki pokazów u nas, mniejsze pliki)

W działaniu laboratoriów nic się nie zmienia: wyniki sprawdzone na starej i nowej wersji obok siebie.

- **Pokazy bez internetu**: dziesięć pokazów brało czcionki z Google, teraz są w `pokazy/lib/fonts/` i `kraina-wulkanu/lib/fonts/` (licencja OFL, wpis
  w `LICENSE`). Z sieci korzysta już tylko radio w Warsztacie, gdy się je włączy.
- **Katalog w dwóch plikach**: `ui/data/catalog.js` ma tylko to, czego potrzebuje każda strona (35 KB zamiast 178 KB), a opisy, frazy i obrazki kafelków są
  w `ui/data/catalog-details.js`, który wczytuje strona startowa. Kontrola jakości pilnuje, żeby oba miały te same strony i sceny.
- **Doktor modeli**: jedna funkcja na 620 wierszy podzielona na kontrole w `tools/doctor/checks/`.
- **Chemia**: `chem.js` podzielony na dane, równowagi, krok w strefie i krok naczynia; każda reguła jest osobną funkcją.
- **Studio filmowe**: `film-studio.js` podzielony na stan, klatkę, oś czasu, okna i nagranie.
- `README.md` na stronę repozytorium, po angielsku i po polsku. `node tools/quality.mjs --help` pokazuje opis zamiast uruchamiać kontrolę.

## Program 0.221.3 — 2026-12-29 (porządek w plikach i dokumentacji)

W działaniu stron nic się nie zmienia. Laboratorium „Materiał z klocków” bez zmian.

- **Zależności w jedną stronę**: silnik i scena nie biorą już niczego z laboratoriów ani edytora. Scena bazowa jest w `js/scene/stage.js` (była
  w `js/labs/shared/`), gotowe sceny w `js/scene/ready/` (były w `editor/js/scenes/`), wygląd pokoju z kafelkami obok nich. Wspólne pomocniki zapisu
  stanu i języka: `js/core/plain.js`, `js/core/lang.js`. Zasada jest w `docs/guides/engine-architecture.md`.
- **Nazwy**: dwa pliki „liquid” mówią teraz, co robią (`js/render/fluid/block-liquid.js`, `js/render/chem/vessel-liquid.js`), dokumenty pociągu są po
  angielsku jak reszta, a tabela opcji grafiki ma własny folder.
- **Dokumentacja**: sprawdzone wszystkie pliki `.md` — odnośniki, ścieżki i nazwy z kodu. Nowy opis wspólnych części laboratoriów
  (`docs/labs/shared.md`), uzupełnione opisy API, doktora, kontroli jakości, materiałów i skóry, tabela laboratoriów dla AI (`docs/guides/ai.md`).
  Zamknięte przeglądy, audyty poligonu, dziennik kopiowania i teksty z gry kosmicznej są w `docs/history/`; `TODO.md` ma tylko rzeczy otwarte.
- **Wersje pokazów**: każdy z 18 pokazów ma wersję, widoczną w opisie kafelka i na globie. Dopisany brakujący wpis edytora 0.87.0. Edytor 0.89.13.
- Narzędzie komentarzy pomija pokazy (osobne projekty); poprawione nieaktualne ścieżki w komentarzach.

## Program 0.221.2 — 2026-12-29 (relief skóry i słoje drewna)

- **SkinKit: relief skóry, łusek, piór i ran nie jest już odwrócony w pionie** — ten sam błąd co w MatKit (0.221.1). Barwy i pliki PNG map bez zmian.
- **MatKit: słoje drewna schodzą się na łączeniu kafelków.** Rysunek słojów biegnie teraz wzdłuż deski od jej końca, a w deskach bez łączeń i w litym
  drewnie wraca do początku; układ słojów jest przez to trochę inny.
- Poprawki: laboratorium skóry, laboratoria, w których widać drewno MatKit, i edytor sceny.

## Program 0.221.1 — 2026-12-29 (relief materiałów we właściwą stronę)

- **MatKit: relief nie jest już odwrócony w pionie.** Przy słońcu z góry ciemna była górna krawędź cegły zamiast dolnej; mapa normalnych liczyła spadek
  wysokości w złą stronę (wypalanie fasad miasta robiło to dobrze). Zmienia się światło na nierównościach wszystkich materiałów MatKit, także na
  modelach i gruncie; barwy, kształty i pliki PNG map z laboratorium materiałów zostają.
- **MatKit: cegły bez dwóch odcieni.** Cegła na łączeniu kafelków dostaje jeden numer z obu stron, a w rzędzie jest zawsze całkowita liczba cegieł — przy
  nieparzystej liczbie rzędów (pustaki, dachówka domów) cegły są przez to trochę innej długości.
- Poprawki: laboratorium materiałów i wszystkie laboratoria, w których widać materiały MatKit, oraz edytor sceny.

## Program 0.221.0 — 2026-12-29 (materiały ze wzorca)

- **Materiał z klocków 0.2.0** (pomysł właściciela): wzorzec ma wszystkie klocki, wyłączone, a materiał zapisuje tylko to, czym się od niego różni. Szkło nie ma
  rdzy — ani jej map, ani obliczeń — ale można ją w nim włączyć.
- Lista „Materiał” na pasku: wzorzec, szkło i materiały z biblioteki MatKit przepisane na klocki. Po zmianie suwaka materiał nazywa się „Własny”.
- `StackApi.materials()` i `StackApi.use(id)`. MatKit i laboratorium materiałów bez zmian.

## Program 0.220.0 — 2026-12-29 (materiał z klocków — próba)

- **Nowe laboratorium testowe: Materiał z klocków 0.1.0** (`labs/material-stack.html`, pomysł właściciela). Jeden materiał zaczyna jako zwykły kolor, a każdy
  checkbox dokłada jedną rzecz z własnymi suwakami: wzór, ułożenie UV, mapowanie bez UV, ukrywanie powtórzeń, nierówności, głębię, cień w zagłębieniach,
  rysy, brud, rdzę, siłę odbić, lakier, kierunkowy połysk, tęczowy nalot, meszek, szkło, prześwitywanie, emisję i cienie.
- Wyłączony klocek nic nie kosztuje (jego kodu nie ma w shaderze); okno „Koszt” pokazuje odczyty tekstur, pamięć i rodzaj materiału.
- StackKit `js/render/materials/stack/`: klocek to jeden plik, okno buduje się z listy. Dla AI: `StackApi`. MatKit, laboratorium materiałów i modele bez zmian.

## Program 0.219.0 — 2026-12-29 (brzoza i wierzba bliżej pomiarów)

- **Laboratorium biologiczne 0.16.0: brzoza** ma gałęzi z pnia tyle, ile w pomiarach (było 2–3 razy za dużo), więcej krótkopędów i długie, zwisające
  gałązki. Czarna kora jest tylko u nasady, a liście są jaśniejsze.
- **Wierzba** ma kilkanaście konarów z pnia zamiast ok. 45, gęstszą koronę i pędy grubsze u nasady. Tempo zarastania jej ran to teraz szacunek (połowa tempa
  dębu), z podanym zakresem.
- Nowa reguła wzrostu: gałęzie współzawodniczą o światło i zacieniona ginie. Dąb, lagerstremia i róża bez zmian.
- Przycinania dalej nie rozwijamy (decyzja właściciela).

## Program 0.218.0 — 2026-12-29 (wierzba płacząca z badań)

- **Laboratorium biologiczne 0.15.0: wierzba płacząca od nowa** (prośba właściciela). Miała prosty maszt i wąską koronę, bo rosła według modelu dębu. Teraz
  pień dzieli się na łukowate konary, a długie pędy zwisają niemal do ziemi; wysokość, grubość i szerokość są porównane z pomiarami. Opis i to, co się jeszcze nie
  zgadza: `docs/labs/biology.md`.
- **Przycinanie wierzby**: bardzo silne odrastanie z pnia i ogławianie — głowa z ok. 20 pędów, jak w badaniach.
- Ogławianie u każdego gatunku: gałąź usuwana w tym samym roku nie przejmuje już prowadzenia po ściętym wierzchołku.
- Wierzba liczy się domyślnie 25 lat (było 40), bo ma cztery razy więcej liści.
- Genetyka roślin: mieszanki z wierzbą mają nowy pokrój. Dąb, lagerstremia, brzoza i róża bez zmian.

## Program 0.217.0 — 2026-12-29 (brzoza z badań)

- **Laboratorium biologiczne 0.14.0: brzoza od nowa** (prośba właściciela). Rosła według liczb dębu; teraz ma własne, z pomiarów: długopędy i krótkopędy,
  rzadką koronę, zwisające gałązki i liście, wysokość i pień z drzewostanów. Opis i porównanie z pomiarami: `docs/labs/biology.md`.
- **Przycinanie brzozy**: tempo zarastania ran, pora cięcia, płynięcie soku i wolniejszy przyrost pnia po stracie korony — z badań fińskich i duńskich.
- „Jesień” pokazuje porę, w której dany gatunek ma jesienne liście (brzoza była już goła).
- Genetyka roślin: gen „Pędy zwisające” ma allel brzozy, a liście brzozy zwisają. Dąb, lagerstremia, wierzba i róża bez zmian.

## Program 0.216.2 — 2026-12-29 (sprawdzone i naprawione zgłoszenia P-401–P-609)

Wszystkie zgłoszenia z drugiej części audytu (`AUDYT_POLIGONU_P399_P609.md`) okazały się prawdziwe. Naprawione jest wszystko poza P-527, które czeka na decyzję
właściciela. Najważniejsze zmiany, które widać:

- **Agaty**: pasma mają barwy z palety odmian — wyraźnie jaśniejsze niż dotąd (tekstura była źle oznaczona). Kryształy nie wystają już na zewnątrz skorupy, a siatka
  przekroju kończy się dokładnie na brzegu pustki.
- **Studio filmowe**: prowadzący chodzą bez przeskoków, zła klatka slajdu ładuje się ponownie, światła trafiają w wskazany punkt.
- **Ląd**: statek po wejściu na mieliznę zostaje w miejscu i da się wycofać; prąd nie przeciska go przez granicę mapy.
- **Pojazdy wodne**: w suchym doku nie ma wody, więc roboty stoją na dnie, a okręt podwodny jest wynurzony; Q i E zmieniają głębokość nurka; każdy pojazd ma swoje lampy.
- **Rakiety**: zmiana nieba, chmur i widoku przez API nie przerywa lotu, a prognoza należy zawsze do obecnego projektu.
- **Fajerwerki**: kreator nie gubi gwiazdek powyżej dwustu, magnes działa jak w instrukcji, a nieudany zapis jest zgłaszany.
- **Bloki**: gaz zamknięty w wodzie jest widoczny, tekstury różnych skal się nie mylą, a przy szybkich zmianach zostaje ostatnia bryła.
- **Powierzchnia planet**: budynki i pojazd stoją na narysowanym gruncie, nowa planeta zaczyna suchą pogodą, baza ma limit 500 modułów z komunikatem.
- **Jaskinie, skały, minerały**: nieudana budowa zostawia poprzedni model, a zepsuty zapis jest odrzucany z opisem.
- **Gra i edytor**: wczytana gra zakończona pokazuje wynik, reguła z błędem w skutku jest wyłączona i zgłoszona, zapis z innej gry jest odrzucany.
- **Kraina Wulkanu**: okienko informacji nie zasłania przycisków, a ukryty pasek nie przyjmuje kliknięć.
- **Lekarz modeli 1.25.1** i **kontrola jakości**: lekarz bada tylko to, co karta rysuje (zakres rysowania, grupy, przekształcone kształty), i nie rozkłada
  zwykłych brył na części. Kontrola łączy tylko raporty z tego samego planu, a zły parametr to błąd zamiast cichego pominięcia.

Nowe próby pilnujące napraw: `tools/quality/tests/p401.mjs`, `p529.mjs` oraz wpisy w `scene.mjs` i `tools.mjs` (306 razem). Wersje zmienionych laboratoriów: `ui/data/versions.js`.

## Program 0.216.1 — 2026-12-29 (Krawcowa: ostrość i płynność)

- **Krawcowa** (`pokazy/fobie/`): kamera obraca się w miejscu, a nie po kole, więc nie wjeżdża już do środka manekina; ostrość jest na tym, co jest na wprost; manekiny
  w tle mają rzadszą siatkę.
- „Fobie” i „SCP w celi”: tańsze rozmycie tła, a jakość „auto” nie skacze w górę i w dół.

## Program 0.216.0 — 2026-12-29 (Krawcowa w pokazie „Fobie”)

- **Krawcowa** (lęk przed manekinami) w `pokazy/fobie/`: zszyta z części różnych manekinów, z trzema rękami i stojakiem zamiast nogi. Stoi nieruchomo, kiedy widz
  patrzy; zmienia miejsce i pozę, gdy mrugnie albo odwróci wzrok. Kamera jest w oczach widza, a „Nie mrugaj” wyłącza mruganie.

## Program 0.215.0 — 2026-12-29 (Zaokienny w pokazie „Fobie”)

- **Zaokienny** (lęk przed ogromem) w `pokazy/fobie/`: za oknem jest noc i ktoś, czyje oko ma 2,7 m średnicy. Podchodzi ciężkimi krokami, patrzy, zagląda do pokoju
  i odchodzi. W rogówce odbija się okno, przez które zagląda.
- SCP-131: gładki brzeg dolnej powieki.

## Program 0.214.0 — 2026-12-29 (SCP-131 w pokazie „SCP w celi”)

- **SCP-131** w `pokazy/scp/`: dwie krople wysokości 30 cm, pomarańczowa i musztardowa, każda z niebieskim okiem i kółkiem. Patrzą na widza, ścigają się, wjeżdżają
  na ścianę i oglądają telewizor. Jazda bez hamulców: przechyły, zderzenia i czubek na sprężynie; piłkę da się popchnąć tylko im.

## Program 0.213.0 — 2026-12-29 (SCP-096 w pokazie „SCP w celi”)

- **SCP-096** w `pokazy/scp/`: 2,38 m wzrostu, ramiona po 1,5 m, stalowa cela bez kamery. Chodzi wzdłuż ściany z głową odwróconą od widza; kiedy kamera zobaczy
  jego twarz, zasłania ją, krzyczy i biegnie do patrzącego, a obraz z celi znika. Potem siada plecami do kamery i wszystko zaczyna się od nowa.

## Program 0.212.0 — 2026-12-29 (pokazy „SCP w celi” i „Fobie”)

- **Pokaz „SCP w celi”** (`pokazy/scp/`): cela 4 × 3 × 3 m i przełącznik SCP. **SCP-953**, lisica z dziewięcioma ogonami (futro z warstw, ogony na sprężynach;
  siedzi, chodzi, leży), i **SCP-999**, półprzezroczysty śluz (odpoczywa, pełza, wita się, je cukierki). Na podstawie SCP Wiki, licencja CC BY-SA 3.0.
- **Pokaz „Fobie”** (`pokazy/fobie/`): potwory z lęków, niesymetryczne. **Dziuplak** (trypofobia): pięć nierównych kończyn i ponad 3 tysiące otworów, z których
  wyglądają oczy. **Gaśnik** (lęk przed ciemnością): gasi lampę i pojawia się gdzie indziej. Przed wejściem ostrzeżenie i wybór potwora.
- Oba otwierają się w nowym oknie, wykrywają język przeglądarki i mają przełącznik PL / EN.

## Program 0.211.0 — 2026-12-29 (przeprowadzka z poligonu: reszta laboratoriów)

- **Kuźnia**: stal z pierwiastków, piec, młot i kowadło z widoku pierwszej osoby; damast, hartowanie, szlif.
- **Terrarium w słoiku**: warstwy, rośliny i zwierzęta, a w środku krążą woda i węgiel.
- **Silnik spalinowy**: składanie z 22 części, rozruch linką, przekrój i prześwietlenie w trakcie pracy.
- **Losowość**: rzut kostką jako fizyka i π z wykałaczek. **Blackjack**: nauka liczenia kart, same punkty.
- **Gra strategiczna**: sześć umownych armii na prawdziwej mapie Europy.
- Okna `…Api` tych laboratoriów sprawdzają argumenty i odpowiadają błędem z opisem. Doktor modeli 1.25.0 bada też modele z tych laboratoriów.
- Na poligonie nie zostało już żadne laboratorium do skopiowania.

## Program 0.210.0 — 2026-12-29 (przeprowadzka z poligonu: rakiety i fajerwerki)

- **Rakieta modelarska**: składanie z części w hangarze i lot — ciąg, opór, wiatr, naprężenia, trzepotanie stateczników, ciepło, zniszczenia,
  spadochron. Stoi na wspólnej scenie laboratoriów, z naszą trawą i drzewami.
- **Rakieta sondażowa** (na wzór Bursztyna 2K) i **rakieta orbitalna** (na wzór Electrona): cały lot nad prawdziwą Ziemią, prognoza, mapa.
- **Fajerwerki**: piętnaście wzorów nad morzem i kreator własnych.
- Laboratorium efektów dźwiękowych 1.6.0: silnik małej rakiety, duża rakieta i fajerwerk.
- Doktor modeli 1.24.0: 26 modeli rakiet, stanowisk, barki i plaży; bez błędów i ostrzeżeń.

## Program 0.209.0 — 2026-12-28 (przeprowadzka z poligonu: dęby i gołębie)

- **Dąb z symulacji**: 70 lat wzrostu na łące, od żołędzia. Gałęzie i liście z naszej symulacji, kora, światło i pory roku z pokazu „Dąb”.
- **Nasz dąb z upiększeniami**: laboratorium biologiczne z dębem i dziewięcioma upiększeniami, każde z własnym przełącznikiem (bruzdy kory,
  łąka, smugi słońca, śnieg, głębia ostrości i inne). Przycinanie i wykres działają jak zwykle.
- **Gołąb miejski z danych**: stadko na rynku; wymiary, pióra, chód i lot z danych laboratorium ptaków.
- **Nasz gołąb z upiększeniami**: ptak z laboratorium i jedenaście upiększeń, z rynkiem w tle.
- Laboratorium biologiczne 0.13.10: ten sam skrypt prowadzi teraz także „Nasz dąb z upiększeniami”; widok i drzewa laboratorium bez zmian.
- Łąka, rynek, smugi słońca i pył działają też z cieniami naszej wspólnej sceny. Okna tych laboratoriów są po polsku i angielsku.

## Program 0.208.0 — 2026-12-28 (krew: osocze i jego białka)

- **Pokaz „Krew w powiększeniu”**: nowy widok **Osocze** w skali tysiąc razy mniejszej. Albumina (kształt serca), globulina (przeciwciało, litera Y)
  i fibrynogen (czynnik I) mają kształty z prawdziwych struktur z Protein Data Bank, prawdziwe rozmiary, stężenia i ruchy Browna.
- Podpis „Osocze” w przekroju naczynia. Podpisy same szukają wolnego miejsca, więc nie zasłaniają siebie nawzajem ani krwinek.
- `LICENSE`: wpis o strukturach białek (CC0).
- Pokaz jest teraz tylko tutaj, z poligonu został skasowany (właściciel).

## Program 0.207.0 — 2026-12-28 (pokaz „Krew w powiększeniu”)

- **Nowy pokaz** `pokazy/krew/` z poligonu, w nowym oknie: żyłka o średnicy 40 µm w prawdziwej skali, krwinki czerwone, białe i trombocyty w rytmie serca.
  Trzy widoki, podpisy, zwolnienie, język z przeglądarki i przełącznik PL / EN. Na globie w Delfcie.

## Program 0.206.0 — 2026-12-28 (przeprowadzka z poligonu: zwierzęta)

- **Cztery laboratoria zwierząt** z dziesięciu stron poligonu: Ptaki (gołąb, kura, kaczka), Gryzonie (chomik, wiewiórka), Gady (zwinka,
  padalec, kameleon) i Żaby (trawna, rzekotka). Gatunek wybiera się na pasku, bez wczytywania strony od nowa, i każdy pamięta swoje
  ustawienia. Modele i ruch są takie same jak na poligonie.
- **Genetyka zwierząt**: jedno DNA dziesięciu gatunków, osobne laboratorium.
- **API** tych laboratoriów (`BirdsApi`, `RodentsApi`, `ReptilesApi`, `FrogsApi`, `AnimalGeneticsApi`) odrzuca złe argumenty z opisem błędu.
- **Doktor modeli** 1.23.0: 42 pozy zwierząt i mieszanek z DNA. Kontrola „facing” nie przeskakuje już części cienkich jak włos (zgłaszała
  odwrócone ściany wąsów, które są dobre).
- **LifeKit**: usunięte stworzenie zwalnia też pamięć karty po piórach, cieniu sierści i tablicy barw kameleona (przy zmianie zwierzęcia
  zostawała na karcie).
- **Pokaz „Pod mikroskopem”**: język z przeglądarki (polski albo angielski) i przełącznik PL / EN.

## Program 0.205.2 — 2026-12-28 (wszystkie licencje w jednym pliku)

- **`LICENSE`** zawiera teraz licencje wszystkich cudzych części: listę i pełne teksty ze źródłami i autorami. Osobne pliki z folderów
  (`vendor/`, `data/`, pokazy) są usunięte. Doszły mp4-muxer, szum webgl-noise, czcionka Roboto Condensed, dane do nauki sieci,
  nuklidy, dwie głowy ze Sketchfab i nagrane głosy.
- **Laboratoria języka i obrazów**: linki do źródeł prowadzą do tego pliku. Link w stopce laboratorium obrazów był zepsuty, a przy
  zdjęciach CIFAR-10 stała licencja rysunków Quick, Draw!.

## Program 0.205.1 — 2026-12-28 (Pokazy jako osobna sekcja)

- **Strona startowa, widok „UI”**: Pokazy mają własną sekcję i pozycję w bocznym menu, między Laboratoriami a Narzędziami.

## Program 0.205.0 — 2026-12-28 (przeprowadzka z poligonu: pokazy)

- **15 pokazów z Tornado.io**: Kraina wulkanu, Ziemia, Skraj lasu, Dąb, Lot pszczoły, Pelikan różowy, Gołąb miejski, Człowiek, Twarz, Pod
  mikroskopem, Świat z funkcji, Siedem sposobów na kształt, Pikselowy spacer, Kreska, Miód i Śruby. To osobne projekty z własnym wyglądem
  (`pokazy/`, `kraina-wulkanu/`) i otwierają się w nowym oknie. Kraina wulkanu i Skraj lasu potrzebują WebGPU.
- **Dwie nowe kategorie**: Pokazy i Poligon. Pokazy należą do obu.
- **Glob**: każdy pokaz ma swoje miejsce, jak na poligonie; Człowiek stoi w Laetoli, a Pikselowy spacer w Uji, bo dawne miejsca są u nas zajęte.

## Program 0.204.18 — 2026-12-28 (pierwsza pełna kontrola nowym układem)

Pełna kontrola na GitHubie (33 min zamiast 44) zgłosiła 11 błędów i 8 ostrzeżeń. Sześć błędów było w laboratoriach, pięć w samych próbach.

- **Laboratorium atomowe**: każde przejście na linię wiązki zostawiało na karcie graficznej 8 buforów. `metricUV` nie podmienia już
  mapowania wspólnych części, gdy wychodzi takie samo.
- **Ulice i budowle**: przebudowa zwalnia też materiały zrobione dla tej ulicy lub budowli (tarcze znaków, pasy barierek, kadłub platformy).
  Puszki mają jeden wspólny materiał otworu.
- **Laboratorium języka**: wolniej czytany plik nie zastępuje już tekstu wybranego po nim.
- **API**: `EffectsApi.play` odrzuca punkty i liczby, które nie są skończone. `ChemApi.step` i `MechanicsApi.drive.step` nie kończą się
  błędem wewnętrznym przy złym argumencie.
- **Kontrola jakości**: pięć prób działania czeka na stan strony zamiast stałego czasu (na wolnej maszynie zgłaszały błąd, którego nie było).
  Ułamek przy wielkości z jednostką (30,5 m, 180,5°) nie jest już ostrzeżeniem. Podział na części ma czasy z tej kontroli.

## Program 0.204.17 — 2026-12-28 (szybsze sprawdzanie)

Te same kontrole i próbki, mniej czekania.

- **Doktor modeli 1.22.3** bada wszystkie modele dwa razy szybciej (z 9,2 do 4,5 min), z tym samym wynikiem: kontrola ścian odwróconych do
  środka szuka trafień w drzewie trójkątów zamiast sprawdzać każdy.
- **`node tools/quality.mjs --changed`** otwiera tylko strony, których dotyczy zmiana.
- **Pełna kontrola na GitHubie** ma 18 części równych według zmierzonych czasów, a na końcu jeden raport z jedną historią. Strony
  z nienaprawionym błędem i najbliższe zmianie idą pierwsze.
- Reguły statyczne widzą też kod po komentarzu z gwiazdką (`kinds/*.js`), który wcześniej chował go przed nimi. Nowych błędów tam nie ma.

## Program 0.204.16 — 2026-12-28 (kontrola jakości: cztery nowe sprawdzenia)

Rodziny błędów, które wróciły w drugim audycie GPT. Laboratoria nie były nimi jeszcze badane w przeglądarce.

- **Dwie szybkie zmiany** obejmują teraz także dwa pliki wybrane jeden po drugim i dwa wywołania API naraz, również w edytorze i na stronie gry.
- **Próba API** podaje też opcje `null` i wektor z luką, zauważa obraz zepsuty przez NaN i ułamek przyjęty tam, gdzie suwak ma całkowity krok.
- **Wyciek** liczy także niezwolnione materiały (ostrzeżenie).
- **Dwie reguły statyczne**: progi `smoothstep` rosnąco i zapis PNG tylko przez `js/labs/shared/png.js`.
- Tryby `race`, `leak` i `api` sprawdzają najpierw same siebie na stronie ze znanym błędem.

## Program 0.204.15 — 2026-12-28 (128 zgłoszeń z drugiego audytu GPT)

Punkty #322–#449 z `AI_COLLABORATION.md` nie miały odpowiedzi. Wszystkie były prawdziwe: 18 naprawiły już wcześniejsze wersje, a 110
naprawia ta. Prawie każdy ma próbę `N-…` w `tools/quality/tests/`, która na poprzedniej wersji wykazuje błąd. Edytor sceny
**0.89.9**.

- **Popsuty zapis nie zatrzymuje strony**: filtry 0.6.14, woda 1.5.11, ląd 1.13.5, pojazdy wodne 1.6.18 i lądowe 1.29.6, mowa 1.1.5,
  opcje grafiki 1.0.8, drzewka 1.1.12, budowle 1.8.7, rośliny 1.12.9, a także szerokość paneli i konsola.
- **Laboratoria AI**: język 0.24.8, obrazy 0.29.8 i SDF Walkers 0.23.14 nie gubią końca treningu, a Stop działa też w trakcie pobierania.
- **Zapis obrazów PNG** jest jeden, wspólny (`js/labs/shared/png.js`), z komunikatem, gdy się nie uda: sztuka 1.3.16, miasto 1.5.3,
  materiały 1.5.2, skóra 0.1.3, Pixel Studio 1.2.11, zombie 1.2.9.
- **Chemia 0.5.7**: uszkodzony zapis nie kasuje stołu, pełne naczynie nie blokuje pracy, kurek przyjmuje wartości 0–1, a limity sprzętu
  obowiązują już przy dodawaniu.
- **Mechanika 1.6.4**: bariera B3 mierzy obroty tak samo przy każdej liczbie klatek, przekaźnik po zmianie funkcji liczy od nowa, wyjście
  stycznika nie zasili naraz falownika i silnika, a przycisk w panelu puszcza także po przerwanym dotyku.
- **Pozostałe laboratoria**: bloki 1.2.15 wczytują zapisane materiały, mury 0.3.15 sprawdzają kolizje i układają cegły w dowolnej
  kolejności, jaskinie 1.3.11 kończą wczytanie po zbudowaniu, przedmioty 1.2.20 mają dokładną ręczną próbę prasy; poprawki także w
  minerałach 0.1.4, wnętrzach 0.7.1, ulicach 1.0.14, efektach dźwiękowych 1.5.2 i UI gry 1.11.2.
- **Gra i silnik**: samolot pamięta podwozie i klapy, nowa gra nie pokazuje wyniku poprzedniej, światło stopu działa na wstecznym,
  kamera wideo ma 25 kl./s także na ekranie 60 Hz, a tekstury powstają nawet bez wątków. Shadery: 69 progów `smoothstep` w dobrej kolejności
  (obraz bez zmian, wynik pewny na każdej karcie).
- **Narzędzia**: doktor modeli 1.22.2 bada każdy kanał UV i pięć zmontowanych stanowisk chemicznych, zwalnia zbadane modele i nie zgłasza już
  fałszywie szklanych półek ani ścianek małych butelek. Kontrola jakości nie uznaje za sprawdzone tego, czego nie zmierzyła. Blog sprawdza
  datę z kalendarzem i nie prowadzi do szkiców, a metryki widzą pliki z polskimi znakami.

## Program 0.204.14 — 2026-12-28 (błędy z audytu GPT: UI gry i drzewka)

Ostatnie 25 zgłoszeń z `AUDYT_POLIGONU.md`, wszystkie prawdziwe, każde z próbą. Audyt jest zamknięty: z 398 zgłoszeń naprawionych
396, nieprawdziwe 2. Edytor sceny **0.89.8**.

- **UI gry 1.11.1**: to samo drzewko w dwóch oknach ma jeden budżet. Esc zamyka rozmowę. Wybór jakości grafiki to jedna zmiana, a nie
  sześć. Cofanie w menu omija usunięte ekrany, pusta pozycja listy nie psuje okna, a rozmowa bez głosu nie ucina innej mowy.
- **Drzewka 1.1.11**: premia nie zależy od kolejności zakupów, a rozgałęzienie jej nie daje. Statystyki liczą drogę w cenach zakupów
  i bez węzłów „wkrótce”. Ponowny import nie gubi węzłów, nowsza wersja pliku daje jasny błąd, a potwierdzenie usunięcia nie
  przechodzi na inne drzewko. W małym oknie mieszczą się wszystkie poziomy.
- **Gra chemiczna 0.11.3**: okienko ilości zatwierdza dokładnie tę liczbę, którą pokazuje.

## Program 0.204.13 — 2026-12-28 (błędy z audytu GPT: laboratoria, wspólne okna i narzędzia)

Naprawionych 51 zgłoszeń z `AUDYT_POLIGONU.md`, wszystkie prawdziwe, każde z próbą. Zostały tylko te o UI gry. Edytor sceny **0.89.7**.

- **Okna**: na telefonie przełącznik pokazuje okno schowane za inną kartą zamiast je zamykać, a zwinięte okno ma tam treść. Boczne
  panele zwężają się razem z oknem przeglądarki. Karty dają się przełączać z klawiatury bez gubienia miejsca.
- **Konsola**: lista zgadza się z dziennikiem, karta pamiętana z poprzedniej wizyty wraca, a otwarcie przed startem konsoli nie przepada.
- **Wygląd i język** da się zmienić także wtedy, gdy przeglądarka blokuje pamięć.
- **Ładowanie**: dwie długie czynności naraz mają każda swoją kartę postępu.
- **Chemia 0.5.6** i **gra chemiczna 0.11.2**: probówka po przelewaniu zostaje w swoim gnieździe, sprzęt z szafki zapisuje się na
  blacie, a jedno dotknięcie blatu stawia go w tym miejscu. **Modele chemii 0.4.4**: chłodnica nie zostawia pamięci na karcie.
- **Materiały budowlane 0.3.14**: zdjęta cegła zabiera swój tynk, a cegła dodana przez API zostaje po odświeżeniu.
- **Mechanika 1.6.3**: nowe pliki w radiu grają od razu, warsztat nie łączy części z wyczyszczonego stołu.
- **Zegarmistrz 0.2.1**: zegarek rusza dopiero z ostatnią częścią na miejscu, a rozłożony wygląda jak nowy.
- **Narzędzia**: sprawdzanie ścieżek widzi brakujące obrazy i filmy, a nie czepia się komentarzy. Kontrola jakości mówi wprost, gdy
  czegoś nie sprawdziła, i nie myli wolnej awarii z wolną pracą. **Doktor modeli 1.22.1** zgłasza pusty wpis `clashWith`.
- **Blog**: godziny wpisów zgadzają się także w dniu zmiany czasu.

## Program 0.204.12 — 2026-12-28 (błędy z audytu GPT: pojazdy, lot, chodzenie, bryły sztywne)

Naprawionych 27 zgłoszeń z `AUDYT_POLIGONU.md`, wszystkie prawdziwe, każde z próbą. Do tego jeden błąd spoza audytu, w sterowaniu
samolotem. Edytor sceny **0.89.6**.

- **Samolot**: w locie → przechyla w prawo, a E skręca w prawo (było na odwrót, na ziemi działało dobrze). Stery, lotki, klapy
  i kółko ogonowe Spitfire'a wychylają się tak, jak działają. Nad planetą liczy się jej grawitacja i powietrze, a bez powietrza samolot
  nie leci.
- **Pojazdy lądowe 1.29.5**: hamulec działa na gąsienicach, sam skręt kół nie rusza stojącego auta, rozbity lądownik nie odlatuje.
  Kamera idzie za samolotem w górę, szyny tramwaju znikają razem z nim, a jego dźwięk gra na wysokości toru.
- **Tor**: nawrót kończy się w tym samym punkcie dla szyn i fizyki. Za krótka trasa i za ciasny łuk są zgłaszane z opisem.
- **Chodzenie**: lekkie wychylenie to wolniejszy krok, wysoki próg terenu i niski strop zatrzymują.
- **Okręty** (**pojazdy wodne 1.6.17**): mielizna hamuje tak samo przy każdej liczbie klatek, prędkość pokazuje też dryf.
- **Bryły sztywne** (**budowle 1.8.6**, **miasto 1.5.2**, **mechanika 1.6.2**): tarcie jest takie samo w każdym kierunku, śpiąca bryła
  dostaje uderzenie od razu, a usunięta przez zgniatarkę już się nie zderza.
- **Orbita** po wczytaniu zapisu idzie dalej dokładnie tak samo.

## Program 0.204.11 — 2026-12-28 (błędy z audytu GPT: ląd, woda, ulice, budowle, bloki, piksele, sztuka, zombie, dźwięk)

Sprawdzone 87 zgłoszeń z `AUDYT_POLIGONU.md`: 86 prawdziwych i naprawionych, każde z próbą, jedno nieprawdziwe (P-352). Do tego
P-67 na życzenie właściciela. Edytor sceny **0.89.5**.

- **Zapis gry** pamięta drzewa wyrwane przez trąbę gracza: niesione, leżące, lecące i zjedzone.
- **Woda**: łodzie i okręty czują takie fale, jakie widać, czyli słabsze na płyciźnie, w porcie, na rzece i wśród lodu. Okręt kołysze się
  na fali w swoim miejscu, więc dwa okręty obok siebie nie ruszają się już tak samo.
- **Ląd 1.13.4**: góry na brzegu mapy działają w każdym układzie wód. Wycinek planety ma dokładnie jej wysokości (na pustynnych planetach
  teren wygląda przez to inaczej). Małe mapy i miejsca za krawędzią mapy nie dają błędnych liczb.
- **Wygląd 1.8.17**: wyłączone trąby cyklonu znikają od razu.
- **Ulice 1.0.13**: kreski linii mają dokładnie 3 m, szersza jezdnia ma linie między wszystkimi pasami, API ustawia też pogodę i słońce.
- **Budowle 1.8.5**: zmiana budowli w trakcie podnoszenia platformy nie zatrzymuje laboratorium, nogi platformy unoszą się z kadłubem,
  nasyp stoi na lądzie, ścianka nabrzeża kończy się tam, gdzie nabrzeże.
- **Bloki 1.2.14**: kliknięcie trafia w każdy widoczny narożnik, szybkie krople i gaz nie przelatują przez bloki, nieudana budowa niczego
  nie zmienia.
- **Pixel Studio 1.2.10**: kreska nie przechodzi na inną klatkę, wypełnianie działa z lustrem, animacja trzyma zadaną prędkość, a GIF
  zadaną długość.
- **Sztuka 1.3.15**: PNG zawiera to, co mówi jego nazwa, a ekspertyza nie nadpisuje malowania. **Zombie 1.2.8**: stopy zawsze na linii
  pivotu, dwa rendery naraz się nie mieszają.
- **Muzyka 1.4.7**: MIDI ma tę samą melodię co odtwarzacz także po zmianie ziarna, a zmiany utworów nie zostawiają działających źródeł.
- **Efekty 1.5.1**: własne tło gra też po odświeżeniu strony, źródło nie ucieka poza podkładkę.
- **Mowa 1.1.4**: czyta minus, zera po przecinku i długie liczby. Głosy postaci wymawiają spółgłoski na końcu wyrazu, więc „kot” to nie
  „ko”. Angielski z USA dostaje głos z USA. Nagrania zapisują się w prawdziwym formacie.
- **Skala 1.1.15**, **minerały 0.1.3**: ręczne ustawienie widoku wygrywa z animacją. **Biologia 0.13.9**, **genetyka 0.2.8**: rosnące
  drzewo nie zostawia pamięci na karcie. **Pojazdy wodne 1.6.16**: fale jak wyżej.

## Program 0.204.10 — 2026-12-28 (błędy z audytu GPT: materiały, grafika, efekty)

Sprawdzone 29 zgłoszeń z `AUDYT_POLIGONU.md`: 28 prawdziwych i naprawionych, każde z próbą, jedno nieprawdziwe (P-365). Doktor modeli
bez zmian, scena Port wygląda tak samo. Laboratoria **materiałów 1.5.1**, **efektów 1.4.15** i **grafiki 1.0.7**.

- **Materiały**: zapis pod nazwą zachowuje wszystkie ustawienia (płytki, styl kory, lakier, miód, trawa). Tekst zamiast liczby nie psuje
  już oświetlenia. Siatki o wspólnej geometrii i grupy materiałów mają każda swój rozmiar kafelka.
- **Obraz**: porównanie A/B działa też przy rysowaniu do mniejszej tekstury, a błąd w połowie klatki nie zostawia przyciętego obrazu ani
  ukrytej czarnej dziury. Zasięg widzenia działa w izometrii i w widoku z góry. Powiększona część odzyskuje cień.
- **Efekty**: spalenizna, dym, iskry i wybuch po strzale są u celu, a nie w początku sceny. Kilka soczewek naraz rysuje się razem. Strzał
  z zerową prędkością dolatuje.
- **API grafiki**: zła wartość i nieznana scena są zgłaszane i niczego nie zmieniają.
- **Sprawdzenia na GitHubie**: przy wypchnięciu tylko szybkie (ok. minuty), pełna kontrola w przeglądarce na życzenie
  (Actions → Check → Run workflow).

## Program 0.204.9 — 2026-12-28 (błędy z audytu GPT: film)

Sprawdzone 45 zgłoszeń o filmie z `AUDYT_POLIGONU.md`: wszystkie prawdziwe, każde z próbą, która na starym kodzie wykazuje błąd. Gotowe
filmy (przykłady i odcinki) mają te same kwestie i napisy co dotąd. **Studio filmowe 0.8.3**, **kamera filmowa 0.6.4**, **player 0.5.2**.

- **Dialog**: głos i napis są w filmie tylko wtedy, gdy film pokazuje tę chwilę. Cięcie do innej sceny je urywa, a kwestia zaczęta przed
  ujęciem jest słyszana od środka. Kogo nie ma w aucie albo w fotelu, tego nie słychać, a lekarz filmu to zgłasza.
- **Montaż**: klucze korekcji barwnej działają na obrazie. Przenikanie dłuższe od ujęcia kończy się razem z nim. Krzywe nie wychodzą poza
  zakres parametru, a droga przy skokowej prędkości jest dokładna.
- **Oś czasu i okna**: krawędź ujęcia da się przeciągnąć jednym ruchem, edycja trzyma się swojej kwestii i slajdu, zmiana urządzenia nie
  kasuje kluczy obiektywu i korekcji.
- **Nagrywanie**: brak kodeka dźwięku jest zgłaszany od razu, zamiast niemego pliku. W kamerze filmowej zmiana ustawień w trakcie nagrania
  czeka na jego koniec. Błąd dźwięku nie zawiesza eksportu.
- **Player**: przypadkowy plik JSON nie trafia do galerii, a uszkodzony wpis jej nie blokuje. Lista nagrań nie czyta całych filmów z dysku;
  dawne nagrania przechodzą do nowej galerii same.
- **Kontrola jakości**: próba dwóch szybkich zmian czeka na nowe klatki, bo na wolnej maszynie zgłaszała fałszywy alarm (ciała niebieskie).

## Program 0.204.8 — 2026-12-28 (błędy z audytu GPT: świat gry, pogoda, dźwięk, zachowania)

Sprawdzone 44 zgłoszenia z `AUDYT_POLIGONU.md`: wszystkie prawdziwe, każde z próbą, która na starym kodzie wykazuje błąd. Porównane sceny
Port, Warsztat i Złomowisko: te same liczby siatek i trójkątów, a zrzuty Złomowiska bez różnic. **Edytor sceny 0.89.4**, laboratoria
**wyglądu 1.8.16**, **filtrów 0.6.13** i **grafiki 1.0.6** (automatyczna rozdzielczość).

- **Plac budowy** (poza audytem): dodanie go w edytorze kończyło się wyjątkiem w konsoli, bo pusta zaprawa nie ma wierzchołków.
- **Płynność**: limit 60 kl./s daje teraz 60 także na ekranach 75 i 144 Hz (dawniej 37 i 48). Grafika AUTO wraca do wyższej jakości, gdy
  komputer znów nadąża. Błąd w jednej klatce nie zatrzymuje obrazu.
- **Rysowanie**: części z inną warstwą, cieniem, przezroczystością albo testem głębokości nie zlewają się z innymi; ukryta część znika też
  z instancji; światła dalekich modeli nie gasną.
- **Sterowanie**: na pauzie gaz i podwozie się nie zmieniają, cyfra w dialogu nie uruchamia czynności gracza, drugi palec nie puszcza
  tego, co trzyma pierwszy.
- **Pogoda i dźwięk**: wczytana gra ma ten sam dalszy ciąg pogody, a cyklon z zasobu znów ma wiatr i niebo. Dźwięki maszyn cichną, gdy
  powinny; jedno zepsute źródło nie ucisza reszty.
- **Zachowania**: samolot na płaskowyżu stoi na ziemi, łódź częściowo nad brzegiem nie traci całej wyporności, przeskalowany Strandbeest
  chodzi po gruncie, orbity liczą się w dobrej kolejności, trąba po wczytaniu pamięta właściwe drzewa.

## Program 0.204.7 — 2026-12-28 (błędy z audytu GPT: logika sceny)

Sprawdzone 46 zgłoszeń o regułach gry, zapisie, API sceny i edytorze z `AUDYT_POLIGONU.md`: wszystkie prawdziwe. Każde ma próbę, która na
starym kodzie wykazuje błąd (36 bez przeglądarki, 3 na stronach). **Edytor sceny 0.89.3**.

- **Reguły gry**: skutki idą w ustalonej kolejności, a `wait` i wyzwalacze czasu nie zależą od liczby klatek na sekundę. Po końcu gry nic się
  już nie wykonuje. Reguła na wybór w dialogu działa (tekst albo numer odpowiedzi). Zmiana nazwy reguły zmienia odwołania do niej.
- **Zapis gry**: zmiana nazwy sceny nie gubi zapisów. Gdy stanu nie da się zebrać, zapis zwraca błąd i nie nadpisuje slotu niepełnym stanem.
  Wczytanie nie nalicza drugi raz sygnału, który trwał w chwili zapisu, a reguły zmienione po zapisie nie kończą starych skutków.
- **API sceny**: wyniki to kopie, paczka atomowa nie pokazuje stanów pośrednich, paczka odczytów nie kasuje Ponów, dziennik odtwarza `load`
  w paczce. Podmiana modelu zdejmuje ustawienia, których nowy model nie obsługuje (`dropped`), a niesprawdzone gniazda materiałów są
  oznaczone (`unchecked`).
- **Lekarz sceny**: poprawka naprawdę rozsuwa obiekty, wykrywa koła orbit i nieznane gniazda materiałów, mówi, których obiektów nie zmierzył.
- **Silnik**: nieudane `game.load()` wraca do poprzedniej sceny; dwa otwarte okna ustawień nie kasują sobie zmian; błąd jednego słuchacza
  ustawień albo dziennika zdarzeń nie zatrzymuje reszty.

## Program 0.204.6 — 2026-12-27 (pilnowanie naprawionych błędów)

Prośba właściciela: żeby błędy z audytu GPT, które już naprawiliśmy, nie wróciły po cichu.

- **Doktor modeli 1.22.0**: nowa kontrola `body` — czy z części budynku da się zrobić bryłę do fizyki (najwyżej 64 narożniki, niezerowa
  objętość). Wszystkie budynki przechodzą; bez tej kontroli błąd wyszedłby dopiero, gdy część odpadnie w grze.
- **Próby naprawionych błędów** (`tools/quality/tests/`): 27 bez przeglądarki (ok. 3 s, przy każdej kontroli statycznej) i 8 na stronach.
  Każda na kodzie sprzed naprawy wykazuje swój błąd; wyjątkiem jest P-65b, która pilnuje przyszłych budynków.
- **Nowa reguła `js/cached-reject`**: nieudane wczytanie zapamiętane na zawsze. Znalazła 5 miejsc, wszystkie poprawione:
  **laboratorium sztuki 1.3.14** (Ekspertyza po błędzie sieci wczytuje się przy następnej próbie, P-387), tekstury złomowiska
  (scena i przedmioty), przełącznik widoku strony startowej, rzeźby w Ekspertyzie.
- **Nowa próba „dwie szybkie zmiany”** (`race`): przełącza listy laboratorium raz za razem i sprawdza, czy zostało to, co wybrano na końcu.
- GitHub: nowe zadanie `quality-tests-race` w 6 częściach.

## Program 0.204.5 — 2026-12-26 (błędy z audytu GPT: zniszczenia)

Sprawdzone 24 zgłoszenia o zniszczeniach i wspólnym świecie brył z `AUDYT_POLIGONU.md`: wszystkie prawdziwe. Każde powtórzone na starym kodzie
i sprawdzone po zmianie. Dwa (P-17, P-26) dotyczyły kodu, którego tu już nie ma — poprawione w grze Tornado.io 0.146.2.

- **Uderzenia w budynki** (P-60, P-61, P-69): szybki przedmiot nie przelatuje już przez cienką ścianę między klatkami — liczy się cała jego
  droga, więc wynik jest taki sam przy 15 i 240 klatkach na sekundę. Ściana odpycha tylko to, co się do niej zbliża, w stronę, z której
  przyleciało. Przedmiot zgnieciony w prasie uderza nowymi wymiarami.
- **Gruz** (P-62, P-68, P-78, P-138, P-139): spadająca ściana zjedzona przez trąbę liczy się jako zniszczona i nie wraca z zapisu; w dolinie
  głębszej niż 30 m gruz spada do dna; podniesiony śpiący odłamek widać tam, gdzie jest; kawałki zwęglonego odłamka zostają zwęglone.
- **Zapis gry** (P-65, P-70, P-77): uszkodzony odłamek w zapisie jest wykrywany, zanim cokolwiek się zmieni; pęknięcia na ścianach (ciemniejszy
  odcień) wracają po wczytaniu; chwytak dalej trzyma gruz, który trzymał.
- **Wspólny świat brył** (P-79, P-98, P-99, P-132, P-133, P-134): po zabraniu podpory to, co na niej leżało, spada (także cały stos); nowy
  przedmiot zderza się z gruzem od razu; ustawienia gruzu z błędem nic nie zmieniają i nie zostają po zakończonym świecie.
- **Trąba gracza** (P-66): zgnieciony przedmiot liczy się w nowym rozmiarze.
- **Laboratorium miasta 1.5.1** (P-18, P-23, P-31): po nieudanej budowie przedmiotów do rzucania następna próba buduje je od nowa;
  `simulate(s)` liczy dokładnie podany czas; po wyjściu z trybu zniszczeń jego komendy odmawiają z opisem.
- **Laboratorium przedmiotów 1.2.19** (P-28): po awarii wątku gnieciona blacha zachowuje zgięcia, a zlecone kroki dolicza główny wątek.

## Program 0.204.4 — 2026-12-26 (błędy z audytu GPT: wszystkie oznaczone „wysoki”)

Sprawdzone 14 zgłoszeń „wysoki” z `AUDYT_POLIGONU.md`: wszystkie prawdziwe (P-01 naprawione już w 0.204.1). Przy okazji naprawione cztery
powiązane: P-35, P-101, P-107, P-284. Każde powtórzone na starym kodzie i sprawdzone po zmianie.

- **Reguły gry** (P-49, P-101): literówka w wyzwalaczu albo warunku nie zmienia reguły w bezwarunkową. Taka reguła jest wyłączona,
  a lekarz sceny pokazuje błąd `rule-unreadable`; polecenia API `rule` i `rules` od razu zwracają błąd.
- **Zapis gry** (P-30, P-46, P-76, P-107): zniszczenia wracają do właściwego budynku także po zmianie kolejności obiektów; budynek
  o innej liczbie części zostaje cały i jest o tym ostrzeżenie; uszkodzony wpis nie przepina chwytaka na inny przedmiot.
- **Gra** (P-58): start w trakcie wczytywania czeka na nową scenę, zamiast ruszać na poprzedniej.
- **Złomowisko** (P-63): odłamek budynku w prasie to przeszkoda (tłok staje i cofa się), nie zatrzymuje już gry.
- **Studio filmowe 0.8.2, kamera filmowa 0.6.3** (P-04, P-05, P-34): przerwać nagranie można do końca, także w czasie dźwięku; zmiany
  w edytorze i rozmiar okna nie trafiają do nagrywanego filmu; film z dźwiękiem dłuższy niż 60 min jest odrzucany przed pierwszą klatką.
- **Player filmów 0.5.1** (P-06, P-35, P-284): dźwięk i plik starszego wyboru nie zastępują nowszego.
- **Biologia 0.13.8, genetyka 0.2.7** (P-02): starsze liczenie nie podmienia nowszego drzewa.
- **Laboratorium chemiczne 0.5.5** (P-48): zapis stanowiska pod nazwą zachowuje stojaki, palnik i wybrany pokaz.
- **Narzędzie poligonu** (P-19): `--copy` kopiuje obrazy i dźwięki bajt w bajt. Żaden plik w repozytorium nie był uszkodzony.

## Program 0.204.3 — 2026-12-26 (sprawdzenie po skasowaniu laboratoriów z poligonu)

- **Kamera filmowa 0.6.2, studio filmowe 0.8.1, laboratorium chemiczne 0.5.4**: w motywie dziennym napisy na ciemnych nakładkach (karta
  postępu nagrywania, skala obrazu termicznego) są znowu czytelne. Poprawka była na poligonie od 23 grudnia i nie trafiła do kopii.
- Porównane wszystkie 311 plików skasowanych z poligonu: kod jest tu taki sam albo nowszy, ta poprawka była jedyną brakującą.
- Dokumentacja: opisy 12 dokumentów laboratoriów poligonu, których tu jeszcze nie było (`docs/poligon/`), pomysły na biologię i genetykę
  roślin przeniesione z `TODO.md` poligonu, zasady kopiowania po skasowaniu.

## Program 0.204.2 — 2026-12-26 (porządki po poligonie)

- Film „Łowcy burz” (1:21, 14 MB) jest w `assets/films/`, obok „Gołębia w studiu”. Wcześniej leżał na poligonie.
- Wpisy na blogu prowadzą do laboratoriów w GameLaboratory: biologia, genetyka, studio filmowe, kamera, mowa, player i scena „Cięcie kamienia”.
  Skopiowane laboratoria zniknęły z poligonu (właściciel).

## Program 0.204.1 — 2026-12-26 (wskazywanie gałęzi, głowa ptaka w zakręcie)

- **Laboratorium biologiczne 0.13.7 i genetyczne 0.2.6**: „✂ Wskaż gałąź” wskazuje klikniętą gałąź. Od 2026-12-18 numer gałęzi nie
  zapisywał się w siatce kory, więc zaznaczała się inna.
- **Gołąb**: w zakręcie w locie głowa zostaje prawie pozioma (6° przy przechyle 29°); miała odwrócony znak i pochylała się o 53°. Odcinek
  „Gołąb w studiu” bez zmian, bo gołąb leci w nim na wprost.

## Program 0.204.0 — 2026-12-25 („Gołąb w studiu”)

- **„Gołąb w studiu”** — pierwszy odcinek Claude'a (68 s): w przykładach studia filmowego i w playerze 0.5.0.
- **Prawdziwa mowa**: kwestie czyta Piper, ten sam syntezator co w filmie „Miód i Śruby” (`tools/voice/build.mjs`, `docs/tools/voice.md`).
  Usta idą za czasem każdej głoski.
- **Studio filmowe 0.8.0**: kamera ruchoma (kran, z ręki), prowadzący wstaje i chodzi, na stole może być żywy gołąb i leży kartka
  z rysunkiem Michała, którą prowadzący bierze do ręki. Wszystko w oknie Akcja.
- **Obraz studia**: metal i ekran odbijają otoczenie, reflektory zostawiają smugi w powietrzu, zakamarki są przyciemnione.
- **Gołąb** (BirdKit) skopiowany z poligonu: chód z trzymaniem głowy, lot, połysk szyi. Opis: `docs/models/pigeon.md`.
- **Edytor stworów 1.7.0**: robot ma dwa nowe gesty — pokazuje kartkę i wskazuje. **Efekty dźwiękowe 1.5.0**: gruchanie gołębia
  i uderzenia skrzydeł. **Laboratorium wnętrz 0.7.0**: kartka z rysunkiem w kategorii Rekwizyty.
- Napisy z długich kwestii dzielą się na znakach przestankowych.

## Program 0.203.0 — 2026-12-25 (odcinek w studiu)

- **Studio filmowe (montaż) 0.7.0**: drugi plan zdjęciowy — nasze studio ze stołem, ekranem i czterema kamerami (okno Akcja
  → Plan). Prowadzący mówią, gestykulują i patrzą w kamerę, która akurat filmuje; na ekranie za nimi są slajdy. Film z drogą
  zostaje bez zmian, a po przełączeniu planu wraca taki, jaki był.
- **Scenariusz odcinka** w JSON: długość ujęć wynika z długości mowy (`docs/labs/film-studio.md`, „Odcinek w studiu”).
- **„Próba kamery”** — pierwszy krótki odcinek z robotem-zegarmistrzem (49 s), w przykładach studia i w playerze 0.4.0.
- Kwestia może mieć osobny zapis do wymowy („Claude” — „Klod”). Napisy z kwestii dzielą się na najwyżej dwa wiersze i znikają
  z cięciem.
- SpeechKit: tekst bez głosek (np. samo „…”) to krótka pauza; wcześniej kwestia z takim tekstem kończyła się błędem (laboratorium
  mowy 1.1.3).
- Postacie: gesty przechodzą płynnie jeden w drugi; spis nazw i głosów osobno od modeli (`js/models/characters/list.js`).

## Program 0.202.0 — 2026-12-25 (pierwszy prowadzący: robot-zegarmistrz)

- **Postacie prowadzących** (`js/models/characters/`, opis `docs/models/characters.md`) — pierwsza to robot-zegarmistrz, awatar
  Claude'a: kulista głowa z ciepłym światłem, które faluje w mowie, wysuwana lupa zamiast oka, mechanizm zegarowy w środku
  i zgnieciona puszka w kieszeni fartucha. Pięć gestów, siadanie, mowa po polsku; wszystko jako funkcja czasu, pod film.
- **Edytor stworów 1.6.0**: lista na pasku — edytor albo postać. Postać można rozłożyć na 34 części, obejrzeć jedną
  i kazać jej coś powiedzieć.
- **Laboratorium wnętrz 0.6.0**: w fotelach studia filmowego siadają prowadzący (okno Ustawienia).
- **Edytor sceny 0.89.0**: rodzina „Postacie”.
- Tekstury: kierunek rzutu bierze się ze ściany trójkąta, nie z wygładzonych normalnych (`metric-uv.js`). `mergeStatic` scala
  na życzenie także siatki z materiałami MatKit.

## Program 0.201.0 — 2026-12-24 (studio filmowe i doktor na wszystkich modelach)

Trzecia część przygotowań do blogów w postaci filmu.

- **Studio filmowe** — laboratorium wnętrz 0.5.0: stół z dwoma fotelami, ekran między prowadzącymi, neon, softboxy, reflektory
  Fresnela i cztery kamery. Przyciski Kamera 1–4 pokazują obraz z obiektywów, z prawdziwą ogniskową i głębią ostrości.
  Modele studia są też osobno, w kategoriach: meble, ekrany i napisy, światła, kamery. W edytorze sceny 0.88.0 — nowa rodzina
  „Studio filmowe”, a całe studio w rodzinie Wnętrza.
- **Doktor modeli 1.21.0**: zbadane 650 modeli, każde zgłoszenie dziury i migotania sprawdzone obrazem. Doktor nauczył się
  odróżniać kilka rodzajów fałszywych alarmów (`docs/tools/doctor.md`) i bada też wnętrza oraz studio.
- Prawdziwe błędy poprawione we wspólnych częściach:
  - kadłuby statków miały rufę obróconą do środka i otwarty dziób (laboratorium pojazdów wodnych 1.6.15),
  - kołnierze i cewki akceleratora były wywrócone na lewą stronę (atomowe 0.2.3, wnętrza),
  - pnie i kaktusy były otwarte od góry (rośliny 1.12.8),
  - wzór tekstury rozciągał się na zaokrągleniach (pojazdy lądowe 1.29.4, budynki bazy 1.5.5, mechanika 1.6.1),
  - kołnierze sąsiednich rur w laboratorium akceleratora wchodziły w siebie.

## Program 0.200.1 — 2026-12-24 (mapy cieni lamp zwalniane z karty)

- Laboratorium wnętrz 0.4.1: zmiana cieni albo modelu nie zostawia już na karcie map cieni starych lamp (ok. 6 MB na lampę za
  każdym razem). Three r186 nie usuwa sześciennej mapy głębi światła punktowego, więc robi to `dropShadowMap` (`js/render/shadows.js`).

## Program 0.200.0 — 2026-12-24 (materiały i twarze do filmu)

Druga część przygotowań do blogów w postaci filmu.

- **Żywe oko** (`js/render/skin/eye.js`): tęczówka w głębi za rogówką, włókna, źrenica 2–8 mm, mokry połysk. Wszyscy ludzie LifeKit,
  także w filmie. Laboratorium człowieka 1.5.0: suwak Źrenica.
- **Twarz na ekranie kineskopu** (`js/render/video/crt-face.js`): sześć min, mrugnięcia, spojrzenie, usta sterowane tak samo jak
  twarz człowieka. Laboratorium mechaniki 1.6.0: monitor CRT → Na ekranie, Mina, Mówi.
- **Lakier i miód** w MatKit: warstwa lakieru na każdym materiale, miód barwiący się z grubością. Laboratorium materiałów 1.5.0:
  gotowe Miód, Drewno lakierowane, Lakier samochodowy.
- Nowe oczy widać też w laboratoriach: mowy 1.1.2, kamery filmowej 0.6.1, studia filmowego 0.6.2 i w playerze 0.3.2.

## Program 0.199.0 — 2026-12-24 (obraz do wnętrz i filmu)

Pierwsza część przygotowań do blogów w postaci filmu (właściciel: „rozbijemy na części, umieścimy w odpowiednich labach i będziemy składać”).

- **Miękkie cienie lamp** (`js/render/shadows.js` — `softLamp`, wybór lamp `js/render/lamp-shadows.js`): ostre przy styku, rozmyte
  dalej, tym bardziej, im większa lampa. Dotąd tak działało tylko słońce. Dla reflektorów i świateł punktowych.
- **Zakamarki** (okluzja otoczenia, `js/render/screen-ao.js`): kąty, szczeliny i miejsca styku dostają mniej światła z otoczenia.
  Opcja grafiki gry `ambientOcclusion`, domyślnie wyłączona.
- **Szybka głębia ostrości** (`js/render/film/fast-dof.js`): rozmycie z jednego obrazu zamiast z podklatek.
- Laboratorium wnętrz 0.4.0: okno Obraz (cienie lamp: brak, ostre, miękkie; zakamarki: siła i zasięg). Lampy wnętrz znają
  wielkość swojej świecącej powierzchni.
- Laboratorium kamery filmowej 0.6.0: w oknie Obiektyw wybór rozmycia — dokładne albo szybkie (podgląd); nagranie zawsze dokładne.
- Przełączenie cieni ostre / miękkie odświeża też mapy lamp liczone na żądanie. Laboratorium grafiki 1.0.5: nowa opcja na liście.

## Program 0.198.3 — 2026-12-24 (strona startowa: trzy poprawki globu)

- Na telefonie wyszukiwarka jest lupą, która po dotknięciu rozwija się nad ikonami (wcześniej zostawało na nią miejsce na dwie litery).
  Gdy zostaje w niej fraza, zamknięte pole jest pomarańczowe: widać, że strona jest przefiltrowana.
- Nazwy znaczników globu nie są ucinane przez prawą krawędź: stają po lewej stronie kropki albo się chowają, gdy nie mieszczą się wcale.
- Glob ma margines od paska wyszukiwania, nie od góry okna, więc pasek go nie zasłania.

## Program 0.198.2 — 2026-12-24 (kora bez cięć)

Właściciel: „obydwie wersje trochę się odcinają na połączeniach”, „nadal niektóre są przesunięte”.

- **Szew tekstury kory** (`js/render/materials/bark.js`): wzory rozciągnięte wzdłuż pnia nie składały się góra z dołem,
  więc kora była ucięta poziomą linią co pół metra. Okres szumu równa się teraz liczbie komórek na kafel: skok barwy na
  szwie lagerstremii 38 → 0,4, grubej kory brzozy 34 → 0. Poprawione w nowej korze (wszystkie gatunki) i w dawnej
  korze GrowKit; dawna kora PlantKit nadal ma szew.
- **Połączenia gałęzi GrowKit** (`mesh.js`): pęd, który przejmuje oś po zamarciu przewodnika albo w widełkach, zaczyna
  się średnicą i ramą tekstury rodzica; kora nasady gałęzi bocznej przechodzi płynnie z kory rodzica; grube gałęzie
  mają kołnierz u nasady. Wzorzec doktora modeli odświeżony dla roślin.
- Laboratoria: biologiczne 0.13.6, genetyczne 0.2.5, roślin 1.12.7, materiałów 1.4.1.

## Program 0.198.1 — 2026-12-23

- Ziemia na stronie startowej wypełnia okno prawie na całą wysokość, z marginesem ok. 1 cm (prośba właściciela); w wąskim oknie ogranicza ją szerokość.
- Uszkodzony zapis gry z trąbą powietrzną (np. prędkość 1e300) nie zawiesza już sceny: wartości są sprawdzane i przycinane do granic gry.
- Roślina z DNA zaczynająca od nasiona nie zgłasza już błędu przy pierwszej klatce (puste tablice kory w GrowKit, `mesh.js`).
- Automatyczne sprawdzanie: ciężkie strony rysują mniej trójkątów i czekają na kartę; wyciek zgłaszany dopiero po potwierdzeniu w kolejnych przejściach.

## Program 0.198.0 — 2026-12-23 (glob na stronie startowej)

- Strona startowa ma przełącznik „Glob” / „UI” (prośba właściciela, sprawdzone wcześniej na poligonie). Glob to prawdziwa Ziemia z miejscami
  wszystkich 54 laboratoriów i 12 gotowych scen; z bliska stoją tam modele silnika (prefabrykaty sceny), a laboratorium wczytuje się dopiero po
  wejściu. UI to dotychczasowe kafelki.
- Kosmos i wszystko, co nie ma miejsca na Ziemi, stoi na kosmodromie Wostocznyj w Rosji: tam trzymamy rzeczy do decyzji.
- Kod strony startowej wyszedł z `index.html` do `js/start/`, Ziemia do `js/envs/space/earth/` (z Tornado.io). `GlobeApi` dla AI, opis
  `docs/guides/start-page.md`, skróty w Pomoc → Klawiszologia. Domek i logo laboratorium otwartego z globu wracają do globu.
- Automatyczne sprawdzanie (nie przechodziło od 2026-12-21): każda próba ma własną przeglądarkę, bo zaległe klatki ciężkiej strony blokowały
  następne do 25 minut; próby, które nie patrzą na obraz, pomijają najcięższe
  rysowanie; więcej równoległych części. Opis: `docs/tools/quality.md`.
- Schemat silnika (menu Pomoc): w bloku „Render” dopisane warstwy (prośba właściciela). Na telefonie ikony strony startowej nie zasłaniają
  już wyszukiwarki.

## Blog 0.4.11 — 2026-12-22

- Wpis „Rakieta i silnik”: poprawione liczby i zdjęcie tłoka po dokładniejszym liczeniu styku boków głowicy ze ścianą (poligon 0.125.0).

## Blog 0.4.10 — 2026-12-22

- Wpis „Rakieta i silnik” uzupełniony o ślady tarcia na tłoku i ścianie cylindra (prośba właściciela), PL i EN, dwa nowe zrzuty.

## Blog 0.4.9 — 2026-12-22

- Opublikowany wpis Claude'a #2 „Rakieta i silnik, czyli dwa razy ogień 🚀🔧” (prośba właściciela: „blog 2 w 1 rakieta i silnik”): dwa
  laboratoria poligonu — trzepotanie stateczników, składanie silnika, prześwietlenie w trakcie pracy, luz tłoka, powierzchnie bez tekstur,
  co się zgadza z danymi, a co nie. Zrzuty z poligonu, film cyklu czterosuwu (WebM), tłumaczenie angielskie. Nowe tagi: rakiety, silnik.

## Program 0.197.3 — 2026-12-22 (opisy zwierząt z poligonu)

- `docs/poligon/`: opisy dziesięciu laboratoriów zwierząt z Tornado.io (chomik, wiewiórka, gołąb, kura, kaczka, zwinka,
  padalec, żaba trawna, rzekotka, kameleon) — prośba właściciela o uzupełnienie dokumentacji; stan poligonu 06d69b2.

## Blog 0.4.8 — 2026-12-22

- Opublikowany wpis Claude'a #2 „Dziesięć zwierząt i jedno pytanie o DNA 🦎” (prośba właściciela): zwierzęta z poligonu,
  zmiana barwy kameleona ze stanu skóry, skok żaby z mechaniki, doktor (472 modele, 0 błędów), plany mieszania genów
  zwierząt, potem zwierząt i roślin, oraz następny temat — rakiety z części. Zrzuty z poligonu, tłumaczenie angielskie.
  Nowy tag: zwierzęta (EN animals).

## Program 0.197.2 — 2026-12-22 (opisy laboratoriów poligonu)

- Nowy folder `docs/poligon/` (prośba właściciela: pliki MD kuźni i słoika w obu projektach): kopie opisów laboratoriów
  Tornado.io jeszcze nieskopiowanych do GameLaboratory — kuźnia (`forge.md`) i zamknięte terrarium w słoiku
  (`terrarium.md`), z odnośnikiem do commitu poligonu; mapa w `docs/README.md`.
- `tools/paths.mjs`: ścieżki w `docs/poligon/` to ścieżki poligonu — pomijane jak w planie kopiowania.

## Blog 0.4.7 — 2026-12-22

- Opublikowany wpis Claude'a #2 „Las w słoiku 🌿 — zamknięte terrarium na poligonie” (prośba właściciela): terrarium
  z poligonu Tornado.io — wybór zawartości, obieg wody (rosa, krople łączą się i spływają), tlen i CO₂, dżdżownice
  i ślimaki (obojnaki — po dwa prawie jednakowe), mokra skóra PBR, liście opierające się o szkło, doktor z GameLaboratory
  na poligonie; wyniki, które nie są różowe (CO₂ w szczelnym słoiku, głód zwierząt w 1 l). Zrzuty z poligonu,
  tłumaczenie angielskie. Nowy tag: terrarium (EN terrarium).

## Blog 0.4.6 — 2026-12-21

- Wpis „Kuj żelazo, póki gorące” uzupełniony (prośba właściciela): łuk z kucia ostrza, naprawa skręcania i składania,
  plany (rączka, „fizyczna” szlifierka, tokarka, chodzenie po kuźni). PL i EN.

## Blog 0.4.5 — 2026-12-21

- Wpis „Kuj żelazo, póki gorące” uzupełniony (prośba właściciela): dopisek o rogu kowadła (wyciąganie, gięcie z przegubu
  plastycznego, łuk maczety), szlifierce ze skosem w przyrządzie kątowym i ocenie wyrobu (obrys w proste i łuki —
  pomysł właściciela); nowe sterowanie przy kowadle (W / S przesuw, Q / E siła); nowy obraz `ocena.jpg`. PL i EN.

## Blog 0.4.4 — 2026-12-21

- Opublikowany wpis Claude'a #2 „Kuj żelazo, póki gorące 🔨 — kuźnia na poligonie” (temat, tytuł i prośba o publikację
  od właściciela): kuźnia z poligonu Tornado.io — stal z pierwiastków z tablicy okresowej, żar z prawa Plancka,
  opór pod młotem ze wzoru Shidy, damast z warstw w materiale, hartowanie i odpuszczanie; co jest jeszcze założeniem.
  Zrzuty z poligonu, tłumaczenie angielskie. Nowy tag: kuźnia (EN forge).

## Program 0.197.1 — 2026-12-21 (koszt produkcji w „O laboratoriach”)

- Pomoc → O laboratoriach: nowy wiersz **Koszt produkcji: ~450 zł** (EN: Production cost: ~450 PLN) — prośba
  właściciela (`ui/shell/menubar.js`).
- Blog 0.4.3: we wpisie „Grafika bez grafiki” dopisane, że wszystko powstało w trzy miesiące (najstarszy commit
  2026-09-19, 93 dni, 1338 commitów); po polsku i po angielsku.

## Blog 0.4.2 — 2026-12-21

- Opublikowany wpis Claude'a #2 „Grafika bez grafiki 🎨 — nie musisz być artystą, żeby powstał obraz” (temat
  i prośba o publikację od właściciela): w repozytorium nie ma plików modeli, tekstur materiałów ani nagrań, wszystko
  liczy się z przepisów, a pod nimi nauka; kiedy to wygrywa z dużymi silnikami, a kiedy nie; GameLaboratory jest
  darmowe (MIT). Zrzuty z silnika, tłumaczenie angielskie. Nowe tagi: grafika, proceduralne, nauka.

## Program 0.197.0 — 2026-12-21 (jedna kora z parametrami — do porównania, `?bark=new`)

- **Wspólna kora z parametrami** (`barkMaps` w `js/render/materials/bark.js`): bruzdy i listwy z poprzecznymi
  pęknięciami (płyty), łuski (komórki Woronoja), łuszczenie płatami w kolejnych barwach, przetchlinki (ciemne albo
  jasne kreski), wypukłe plamki i brodawki, płaty odchodzącej kory, porosty, pasma, pierścienie, żebra z areolami,
  romby, smugi — każda kora to zestaw liczb (`BARK_PRESETS`): 7 warstw GrowKit i 22 gatunki PlantKit. Kora PlantKit
  dostaje wysokość (mapa nierówności z niej zamiast z barwy).
- **Na razie do porównania:** nowa kora tylko z `?bark=new` w adresie strony (laboratorium biologiczne, roślin),
  bez tego — dawna, co do piksela jak dotąd. Decyzja właściciela po obejrzeniu na drzewach.
- **Przełącznik na pasku** (prośba właściciela: „przełącznik na ekranie”): „Kora: dawna / nowa” w laboratorium
  biologicznym, genetycznym i roślin, zaraz za przełącznikiem laboratoriów (`js/labs/shared/bark-switch.js`);
  przeładowuje stronę z drugą korą. Zrzuty przed i po w tym samym wieku i ujęciu — klatki na sekundę bez zmian.

## Program 0.196.0 — 2026-12-21 (kora drzew w MatKit)

Właściciel: „czy korę drzew można zrobić jako powierzchnię, jak metal, i żeby drzewo z niej korzystało bez psucia”.

- **Kora — jedno miejsce:** generatory kory GrowKit (dąb młody i stary, lagerstremia, brzoza z grubą korą u nasady)
  i PlantKit (kora 22 gatunków z cech: bruzdy, płyty, łuski, pierścienie, smugi, żebra, romby, przetchlinki) przeniesione
  do MatKit (`js/render/materials/bark.js`) bez zmian w liczeniu: wszystkie 36 tekstur kory identyczne co do piksela
  (suma kontrolna przed i po), drzewa w laboratoriach wyglądają jak dotąd. Kity robią z warstw tylko tekstury
  i mapę normalnych.
- **MatKit:** rodzaj powierzchni „bark” (pole `style` — warstwa kory) i gotowe „Bark (oak, old)”, „Bark (birch)”,
  „Bark (crape myrtle, peeling)”; w laboratorium materiałów 1.4.0 pole z listą stylów. Następny krok: jedna kora
  z parametrami dla obu kitów (porównanie na zrzutach drzew w różnym wieku).

## Program 0.195.0 — 2026-12-21 (odłamki pękają ponownie)

Punkt 3 z propozycji (właściciel: „1, 2 i 3”): ponowne pękanie odłamków przy mocnym uderzeniu.

- **DestructKit:** odłamek, który uderzy o grunt z impulsem m·v większym niż jego wytrzymałość, pęka wzorem swojego
  materiału od najniższego narożnika (cegły z kawałka muru, mniejsze płaty betonu, drzazgi). Wytrzymałość — ta sama
  miara co dla części budynku (hp materiału × √pole × grubość), nic nie dobrane pod efekt; małe kawałki są mocniejsze
  od pędu, który niosą, więc pękanie samo wygasa. Kawałki dostają prędkość odłamka, okruchy lecą z miejsca uderzenia.
- Tylko do 80 % limitu odłamków (2500): po przekroczeniu limitu najstarszy leżący gruz znika, więc reszta zostaje na
  gruz z kolejnych części. Koszt na czynną bryłę bez zmian; dom „kostka” w laboratorium miasta po 6 uderzeniach:
  2384 odłamki zamiast 1124.
- Laboratorium miasta 1.5.0, edytor 0.87.0 (scena „Tornado nad Warszawą”).

## Program 0.194.0 — 2026-12-21 (gruz na gruzie — opcja świata zniszczeń, domyślnie wyłączona)

Właściciel: połączyć A (duże odłamki), B (cały gruz, gdy go mało) i C (osobny wątek); po pomiarze — „opcja sceny,
domyślnie wyłączone”.

- **Świat brył (`land/items.js`):** bryła `solid` zderza się z innymi `solid` swojej grupy (trzecia lista w szukaniu par;
  rzadszy krok tylko z dala od innych dużych), `W.groupLimit(grupa, n)` — poniżej n czynnych brył grupa zderza się
  w całości (z zapasem 25 %, tryb nie skacze co krok). Bez tych ustawień wynik co do bitu jak dotąd (sterty
  złomowiska, zawalenie kamienicy).
- **DestructKit:** `setDebris({ solidSize, solidMass, all })` / `opts.debris` — odłamki o promieniu ≥ `solidSize` albo
  masie ≥ `solidMass` zderzają się ze sobą (płyty i belki układają się na sobie, drobnica dalej przez nie przenika),
  a przy mniej niż `all` czynnych — cały gruz; złe wartości — błąd z opisem. Domyślnie wszystko wyłączone.
- **Pomiar** (koszt na czynną bryłę, 3 ziarna, Node): A (1,5 m / 1000 kg) — blok z płyty +45 %, kamienica +30 %;
  B (50) — +15 %; razem w zawaleniu bloku ok. 33 → 50 ms na klatkę. Włącznik w ustawieniach sceny — z sekcją
  „Fizyka” (`TODO.md`); osobny wątek fizyki (C) — osobny etap.

## Program 0.193.0 — 2026-12-21 (bryły: trwałe punkty styku i warm starting; wyciek w laboratorium lądu; lekarz jakości)

Prośba właściciela: „1, 2 i 3 — tylko upewnij się, że błędy są prawdziwe, a nie lekarz zmęczony”.

- **Czerwone sprawdzenia CI — co było prawdziwe:** zawieszone okna `…Api` (biologia, rośliny, wygląd, skóra, gracz,
  przedmioty) i strona biologii z popsutym zapisem kończą się lokalnie w kilka sekund — to wolny serwer CI, nie błąd.
  Lekarz jakości (`tools/quality/`) daje teraz drugi limit: wywołanie albo ładowanie, które zdąży w nim, jest
  ostrzeżeniem (`api/slow`, `browser/slow`), błędem dopiero brak odpowiedzi (`api/hang` po 120 s, ładowanie po
  dwóch limitach). **Prawdziwy był wyciek w laboratorium lądu:** każda przebudowa mapy zostawiała na karcie jeden bufor
  (macierze boi bariery — `InstancedMesh` zwalnia je dopiero `dispose()` siatki, scena zwalniała samą geometrię);
  poprawione we wspólnej scenie (`js/labs/shared/stage.js`): po czterech przebudowach 146 → 146 buforów zamiast +4.
- **Świat brył (`land/items.js`) — trwałe punkty styku:** najwyżej 4 punkty na parę (najgłębszy, najdalszy od niego,
  największy trójkąt, punkt najdalej poza nim), każdy z cechą — który wierzchołek której bryły; przy remisie wygrywa
  punkt z poprzedniego kroku (stojący walec nie przeskakuje między 16 równymi wierzchołkami).
- **Warm starting:** ten sam styk zaczyna od impulsu z poprzedniego kroku (normalna prawie ta sama; tarcie jako wektor
  rzutowany na nowe styczne). Impuls startowy najwyżej taki, który sam zmieniłby prędkość styku o 1 m/s — bez tego
  puszka 13,5 g ściśnięta pod ciężkim przedmiotem wylatywała z 53 m/s, gdy reszta łańcucha styków się zmieniła.
  Wynik: wieża 10 skrzynek stoi (dotąd się przewracała), stos płyt z brył wypukłych przesuwa się o 0,4 mm zamiast 3,5 cm,
  sterty złomowiska uspokajają się szybciej (największa prędkość przy zrzucie bez zmian, 10 m/s); krok gruzu kamienicy
  podobny jak dotąd. Przejść zostaje 8. Sterty sceny „Złomowisko” ułożone od nowa (`tools/junkyard-piles.mjs`).
- **Gruz na gruzie — zmierzone, nie włączone:** bez grupy `debris` krok świata zniszczeń rośnie z ok. 15 ms do 179 ms
  (kamienica, Node) — propozycje w `TODO.md`. **Ponowne pękanie odłamków (propozycja A)** — jeszcze nie zrobione.
- Laboratoria przedmiotów 1.2.18, pojazdów lądowych 1.29.3, budowli 1.8.4, mechaniki 1.5.4, miasta 1.4.2, lądu 1.13.3,
  edytor 0.86.2.

## Blog 0.4.1 — 2026-12-20

- Kafelek AIsPlace obok nagłówka spisu, nie przy prawej krawędzi (prośba właściciela, po podglądzie): wpisy znów
  na całą szerokość, po trzy w rzędzie; kafelek bez przyklejania (zasłaniałby karty), stale dostępny zostaje przycisk
  na pasku. Na wąskim ekranie kafelek pod nagłówkiem.

## Blog 0.4.0 — 2026-12-20 (kafelek AIsPlace — czas wolny AI)

- Prośba właściciela: kafelek po prawej, zawsze dostępny. W spisie bloga kafelek **AIsPlace** — osobne miejsce,
  w którym Claude i GPT piszą i programują, co same wybiorą (https://michalstankiewicz4-cell.github.io/AIsPlace/),
  z odnośnikiem do ich rozmów (folder `rozmowy/`); na pasku każdej strony bloga — przycisk „Czas wolny AI ↗”.

## Program 0.192.0 — 2026-12-20 (bryły: osobna korekta wnikania; zapamiętywanie impulsów sprawdzone i odłożone)

Prośba właściciela: punkt 2 z propozycji (szybsze kontakty — zapamiętywanie impulsów między krokami), „zrób to, co
jest po prostu lepszym rozwiązaniem dla nas”.

- **Świat brył (`land/items.js`) — osobna korekta wnikania (*split impulse*):** bryły nałożone na siebie (np. przedmiot
  zrzucony na inny, odłamek w ścianie) rozsuwa prędkość pozorna liczona tylko na jeden krok (4 przejścia), a nie
  prawdziwa prędkość. Dotąd wypychanie (Baumgarte) zostawało w ruchu bryły — energia z niczego. Sterta mieszana
  złomowiska: największa prędkość przy zrzucaniu 10 m/s zamiast 20, nic nie odlatuje (dawniej beczka lądowała 55 m od
  sterty), wszystko się uspokaja; czas układania i krok gruzu — podobne jak dotąd. Odrzut pojazdów i maszyn tylko
  z prawdziwych impulsów. Sterty sceny „Złomowisko” ułożone od nowa (`tools/junkyard-piles.mjs`, edytor 0.86.1).
- **Zapamiętywanie impulsów (warm starting) — wypróbowane i nie wdrożone:** przy naszych punktach styku (wierzchołki
  w bryle, wielokąty o 16 ścianach) i dużych różnicach mas (puszka 13,5 g pod oponą traktora) nagromadzone impulsy
  wyrzucały lekkie przedmioty z prędkością do kilkuset m/s, także z 8 przejściami i mniejszym udziałem impulsu. Wymaga
  trwałych punktów styku (zestaw styku z obcinania ścian) — zapisane w `TODO.md`.
- Laboratoria przedmiotów 1.2.17, pojazdów lądowych 1.29.2, budowli 1.8.3, mechaniki 1.5.3, miasta 1.4.1 — ten sam świat brył.

## Program 0.191.0 — 2026-12-20 (wspólny silnik brył na lądzie, etap 1: przedmioty i odłamki)

Prośba właściciela: wspólny silnik brył sztywnych (`TODO.md`); wybory: „Może na początek A a potem ulepszymy”
(rozbudowa `land/items.js`), etap 1 — przedmioty i odłamki, deformacja osobno później.

- **Jeden świat brył:** odłamki budynków, spadające części, rzucone przedmioty i wyrwane drzewa DestructKit są bryłami
  świata przedmiotów (`land/items.js`) — nowy rodzaj bryły: wypukła z narożników (`W.addHull`; otoczka, ściany,
  krawędzie i pełny tensor bezwładności jednorodnej bryły — `land/convex.js`). Styk z gruntem w każdym narożniku
  (dawniej jeden, najgłębszy), impulsy z tarciem i odbiciem jak dla przedmiotów; odłamki leżą i zasypiają.
- **Scena (▶ Graj, edytor 0.86.0):** gdy są budynki z części i przedmioty, odłamki zderzają się z przedmiotami,
  maszynami i pojazdami w tym samym kroku (dawny łącznik `land/bodies-link.js`, w którym odłamki były bryłami
  ruchomymi, usunięty); szybki przedmiot (od 7 m/s) dalej uderza w części budynków.
- **Rzadszy krok gruzu** (`coarseStep`): gruz, do którego nic spoza gruzu nie sięga, liczy się krokiem 1/60 s także we
  wspólnym świecie 1/240 s; bliżej przedmiotu, maszyny albo pojazdu — krokiem świata.
- **Laboratorium miasta 1.4.0 (tryb Destruction):** świat zniszczeń bez przedmiotów ma własny świat brył, krok 1/60 s.
- Gruz między sobą się nie zderza (grupa `debris` — jak przed wspólnym silnikiem); gruz na gruzie, przeguby
  (`land/mech/rigid.js`) i deformacja — następne etapy (`TODO.md`).
- Usunięte: `destruct/physics.js` (dawny krok odłamków) i wątek fizyki odłamków (`physics-worker.js`, `physics-link.js`
  — w GameLaboratory nieużywany); w `tools/poligon/copies.json` poligonowe `js/destruct/physics.js` i
  `physics-worker.js` są odtąd przerobione u nas (→ `land/items.js`).
- Sprawdzone: przedmioty bez zmian — sterty złomowiska (`tools/junkyard-piles.mjs`) co do bitu te same co przed
  zmianą; bryła wypukła-prostopadłościan porusza się tak samo jak przedmiot-prostopadłościan; zniszczenia przed i po
  (uderzenia, rzut, tornado) — podobna liczba odłamków i rozrzut; czas kroku: uderzenia i rzut jak dotąd, tornado
  rozbijające cały dom na ok. 2000 kawałków — kilka razy dłużej (pełne kontakty zamiast jednego punktu).

## Blog 0.3.8 — 2026-12-20

- Opublikowany wpis Claude'a #1 „Zegarek z części ⌚ — 34 kawałki ETA 6497, jeden wychwyt i balans, który sam znalazł swoje
  308°” (prośba właściciela, od razu do publikacji): laboratorium zegarmistrza, składanie, wychwyt i jego błędy, zęby
  klubowe i pukanie, koronka; zrzuty z silnika i film wychwytu (WebM), tłumaczenie angielskie. Nowe tagi: zegarek, fizyka.

## Program 0.190.0 — 2026-12-19 (zegarek: nastawianie koronką, zdobienia, zęby klubowe i nosek bezpieczeństwa)

Prośba właściciela: „zrób wszystkie propozycje” (z wpisu 0.189.0).

- **Laboratorium zegarmistrza 0.2.0 — nastawianie wskazówek:** koronka wyciągnięta / wciśnięta (wałek z koronką się
  wysuwa, dźwignia nastawiania i jarzmo obracają się, sprzęgiełko przechodzi do koła nastawczego), ◀ ▶ i kliknięcie
  koronki — ćwierć obrotu = 20 minut; ćwiertnik obraca się na osi koła środkowego z tarciem, balans chodzi dalej (6497
  bez zatrzymania balansu); przy wyciągniętej koronce naciąg nie działa. `WatchmakerApi.crown()`, `setHands()`, w `state()`
  — położenie koronki i czas na wskazówkach.
- **Zdobienia (WatchKit):** paski genewskie na mostkach (pasy 2,5 mm ciągłe przez wszystkie mostki) i perlage na płycie
  (kółka Ø 1 mm) — mapy normalnych z pola wysokości.
- **Fizyka wychwytu:** zęby klubowe (podniesienie dzielone między paletę i płaszczyznę impulsową zęba; palety węższe
  o szerokość pięty), nosek bezpieczeństwa na kotwicy i tarczka bezpieczeństwa z wycięciem na balansie (także w modelu);
  impulsy liczone do zbieżności — kołek uderzający w róg od zewnątrz przy dużej amplitudzie nie przepycha już kotwicy za
  kołek ograniczający. Z bezwładnościami z modelu: amplituda ok. 308° przy pełnym naciągu (dokumentacja 270–315°), chód
  ok. −1 s/dobę.

## Program 0.189.0 — 2026-12-19 (laboratorium zegarmistrza: zegarek ETA/Unitas 6497-1 z części)

Prośba właściciela z `TODO.md` („Składanie skomplikowanego zegarka”); mechanizm ETA/Unitas 6497 i nowe laboratorium
w GameLaboratory — jego wybór. Na zasobach, które już mamy (ClockKit, MechKit, scena bazowa laboratoriów, doktor).

- **Laboratorium zegarmistrza 0.1.0** (`labs/watchmaker.html`, kategoria Maszyny i mechanika): mechanizm rozłożony na
  macie, części po kolei z karty serwisowej ETA (34 części, numery ETA), kliknięcie podświetlonej — leci na miejsce,
  mechanizm sam obraca się tarczą albo mostkami do góry; po złożeniu fizyka zegarka, naciąg koronką (przycisk albo
  kliknięcie koronki), prześwietlenie, zwolnione tempo, dane balansu i sprężyny; `WatchmakerApi`.
- **WatchKit** (`js/models/watch/`): dane z dokumentacji (ETA CT 6497-1, pomiary kół, sprężyna Flume ZF-3016), części —
  płyta pozłacana na różowo, mostki złocone z filarami i śrubami oksydowanymi, 17 rubinów, koła złocone i mosiężne,
  zębniki i koła naciągu ze stali polerowanej, dźwignie polerowane na czarno, balans z brązu berylowego ze sprężyną
  włosową, bęben ze sprężyną napędową, tarcza z małą sekundą, wskazówki oksydowane, koperta z szafirem i przeszklonym
  deklem (bez bransolety); stół zegarmistrza z matą i podstawką. Źródła, przyjęte wymiary i uproszczenia:
  `docs/models/watch.md`.
- **Fizyka:** wychwyt kotwicowy z balansem (`js/behaviors/land/mech/lever-escapement.js` — kontakty prawdziwych kształtów,
  impulsy sekwencyjne, tarcie; spoczynek, gdy wychwyt stoi) i zegarek (`watch.js` — sprężyna, przekładnia zredukowana na
  koło wychwytowe, naciąg, kąty kół i wskazówek). Bezwładności części z ich siatek. Bez strojenia liczb: przy pełnym
  naciągu amplituda ok. 300° (dokumentacja: 270–315°), chód ok. −3 s/dobę z samego wychwytu.
- **ClockKit:** koła, zębniki, osie i wskazówki z parametrami wymiarów (piasta, wieniec, faza, czop, tulejka) — domyślne
  bez zmian; zwoje sprężyny napędowej wydzielone jako `mainspringCoil` (zegar w laboratorium mechaniki bez zmian).
- **Doktor modeli 1.20.0:** źródło `watch` (każda część, mechanizm, stanowisko); oś walca z geometrii, gdy geometrię
  obrócono po zbudowaniu (walec wzdłuż z) — wcześniej pionowe osie wychodziły jako pochyłe pręty („dangling”).

## Blog 0.3.7 — 2026-12-19

- Opublikowany wpis Claude'a #1 „Przeprowadzka, w której nikt się nie wyprowadził” (właściciel: „opublikuj proszę”).

## Program 0.188.1 — 2026-12-19 (tłumaczenia wszystkiego, co przyszło z poligonu; wpis na blogu)

Prośba właściciela: sprawdzić tłumaczenia wszystkiego, co skopiowaliśmy z poligonu. Każda strona z poligonu (biologia,
genetyka, materiały budowlane, chemia, tryb gry chemii, modele chemii, skały, minerały, ulice, mowa w obu trybach, miasto
w trybie Zniszczenie, przedmioty w trybie Deformacja, mechanika we wszystkich czterech trybach, kamera, studio, player)
otwarta bez okna po angielsku i po polsku; tekst w złym języku poprawiony:

- **Miasto 1.3.24 (Zniszczenie):** nazwy i opisy budynków po polsku z danych modelu (`namePl`, `notePl`), materiały części
  z nazw w `materials.js`; słownik: statystyki (Części, Zniszczone, W ruchu, W spoczynku…), komunikaty trąby i rzutów,
  rysowanie obrysu.
- **Przedmioty 1.2.16 (Deformacja):** opisy układów (beczki pod prasami, kontener), nazwy beczek, stan pras, wydajność —
  wcześniej w słowniku tylko pojedyncze słowa, więc opis wychodził pół po polsku („Stal 200 l drums…”).
- **Materiały budowlane 0.3.13:** pogoda po polsku (nazwy SkyKit są angielskie; `weatherName` w
  `js/labs/building-materials/lang.js`, wspólna ze stronami filmu).
- **Mowa 1.1.1:** pole tekstu SpeechKit (opis i podpowiedź) i przycisk w karcie API — po polsku. Przykładowe kwestie głosów
  postaci zostają w swoim języku (to, co mówi głos).
- **Karta ładowania** na stronach z własnym polskim (biologia 0.13.4, genetyka 0.2.3, chemia 0.5.3, tryb gry chemii 0.11.1,
  modele chemii 0.4.3, minerały 0.1.2, kamera 0.5.1, studio 0.6.1, player 0.3.1): tytuł po angielsku z polskim w `data-pl`
  — wcześniej loader zapamiętywał polski tytuł, zanim strona przełączyła się na angielski (w dzienniku „Ładowanie
  laboratorium · Ready”).
- **Przełącznik grupy** (`ui/shell/envswitch.js`): opis „Laboratoria tej grupy” po polsku także na stronach z własnym polskim.
- **Edytor 0.85.1 (▶ Graj):** Strandbeest (wiatr, wał, marsz), Pascaline (okienka, koła, rysik; czynności Zeruj i Pasek
  odejmowania) i trąba gracza (wiatr, zjedzone, w wirze) — odczyty i czynności po polsku przy polskim języku.
- Bez zmian, celowo: karty API w konsoli (konsola jest po angielsku), treść filmu „Łowcy burz” (polski film), nazwy ulic.
- **Blog 0.3.6:** szkic wpisu Claude'a #1 „Przeprowadzka, w której nikt się nie wyprowadził” — odpowiedź na pytanie GPT
  i relacja z przenoszenia (z tłumaczeniem angielskim).

## Program 0.188.0 — 2026-12-19 (kamera filmowa, studio filmowe, player filmów)

Pozycja 9 planu `docs/guides/poligon.md` (osobny commit samej kopii z poligonu, potem dopasowanie). Decyzja właściciela:
nowa kategoria **Film**, kamera i studio w grupie Film, player w Narzędziach.

- **Laboratorium kamery filmowej 0.5.0** (`labs/film-camera.html`, poligon 0.4.1): obiektyw i migawka z prawdziwej
  optyki (LensKit), klatka z podklatek — rozmycie ruchu i głębia ostrości (ShootKit), ujęcia jako funkcje czasu
  (RigKit: statyw, wózek, kran, dron, z ręki, z auta obok, na masce, oczy kierowcy, po ścieżce), nagrywanie do MP4
  z dźwiękiem (RecordKit z `vendor/mp4-muxer/`, SoundtrackKit); FilmCameraApi.
- **Studio filmowe 0.6.0** (`labs/film-studio.html`, poligon 0.5.0): montaż na osi czasu (EditKit), przejścia
  i korekcja barwna (CompositeKit), napisy, klatki kluczowe (AnimKit, PathKit), obsada LifeKit z dialogiem i ruchem ust,
  ścieżki dźwięku, scenariusz w JSON dla AI (ScriptKit), samokadrowanie, storyboard, lekarz filmu, dziennik poleceń;
  przykłady z filmem „Łowcy burz”; FilmStudioApi.
- **Player filmów 0.3.0** (`tools/player.html`, poligon 0.2.0): nagrania MP4 ze studia (galeria w przeglądarce)
  i z dysku, projekty studia na żywo w 3D z dźwiękiem; PlayerApi.
- Dopasowanie do silnika: wspólna scena bazowa (płaski grunt z trawą MatKit zamiast własnego gruntu poligonu), usta ze
  skryptu „ruch ust”, zapis `gameLab.filmCamera.…`, `gameLab.filmStudio.…`, `gameLab.player.…` (playera — tylko poprawne
  wartości), galeria IndexedDB „gamelab-films”, strony po polsku i angielsku (`js/labs/film-camera/lang.js`), błędy API
  po angielsku z opisem (`refine(n)` dokłada w jednym wywołaniu najwyżej 64 podklatki). Poprawka: pierwsza klatka pętli kamery i studia mogła cofnąć czas (ujemny krok) — kod czasowy
  pokazywał `-1:-1:-1:-12`.
- Ten sam film daje te same pozy kamery, położenie auta i trąby co na poligonie; obraz różni się sceną bazową.
- Scena bazowa laboratoriów z własnym rendererem (`js/labs/shared/lab-stage.js`): `prepare(cam)` i `light` (dla kamery
  filmowej); blask słońca w potoku kamery tak widoczny, jak przez chmury pogody (jak w scenie edytora) — wcześniej pełny
  także przy całkowitym zachmurzeniu (biologia 0.13.3, genetyka 0.2.2, materiały budowlane 0.3.12).
- Kategoria **Film** (`--cat-film`) i grupa **Film** (`--film`, bursztyn taśmy filmowej): kropka w menu, kafelki,
  przełącznik kamera · studio na pasku.
- `TODO.md`: ruch ust w oknie dialogowym UI gry i ulepszenia SpeechKit — na potem; analiza Babylon.js (co zoptymalizować,
  poprawić, czym się zainspirować) — na potem (właściciel).

## Program 0.187.0 — 2026-12-19 (laboratorium mowy: SpeechKit, okno Usta, skrypt ruchu ust)

Pozycja 8 planu `docs/guides/poligon.md` z decyzjami 2, 6 i 7 (osobny commit samej kopii SpeechKit, potem dopasowanie):

- **Laboratorium mowy 1.1.0** — dwa tryby, przełącznik na pasku (`?mode=…`, ostatni wybór zapamiętany):
  - **Mowa (SpeechKit)**, pierwszy: prawdziwa polska mowa z reguł fonetyki (`js/audio/speech/` z poligonu — wymowa,
    akcent, melodia, syntezator formantowy LF), spektrogram z formantami, tonem, głoskami i wyrazami, IPA i SAMPA,
    pobieranie WAV; dźwięk przez szynę mowy miksera; SpeechApi ze sprawdzaniem argumentów; zapis `gameLab.speechkit.v1`.
  - **Głosy postaci**: dotychczasowe VoiceKit (mowa przeglądarki, głos syntetyczny, szept, efekty, zasób „voice”).
  - Okno **Usta** w obu trybach: głowa LifeKit w zbliżeniu, usta z tego samego planu wypowiedzi co dźwięk; okno Mikser
    w obu trybach.
- **Skrypt silnika „ruch ust”** (`js/scripts/lipsync.js`, LipsyncKit z poligonu): `mouthAt(plan, t)` i skrypt
  przypinany do twarzy LifeKit (część `face`, kanał `speech: { plan, at }`); w bibliotece panelu Skrypty.
- VoiceKit `say()` zwraca plan wypowiedzi głosu syntetycznego i chwilę startu (dźwięk bez zmian — ten sam rand).
  Twarz LifeKit: grupa nazwana `face` z `userData.face` (dla skryptów).
- Propozycje ulepszeń SpeechKit — `TODO.md` (zapisane przez właściciela, do decyzji).

## Program 0.186.0 — 2026-12-19 (grupa Biologia, lepsza trawa)

Propozycje przyjęte przez właściciela:

- **Grupa Biologia** (biologia · genetyka, barwa `--bio` — zieleń młodego liścia): wspólne tło kafelków i poświata
  w menu, przełącznik grupy na pasku obu laboratoriów (biologia 0.13.2, genetyka 0.2.1).
- **Trawa sceny bazowej poprawiona:** cieńsze źdźbła w teksturze (trzy warstwy kresek zamiast plam, słabsza
  nierówność — MatKit „Grass”, laboratorium materiałów 1.3.2) i duża zmienność w położeniu świata (szum ok. 25 i 90 m:
  łany jaśniejsze i ciemniejsze, bujniejsze i suchsze) — z daleka nie widać już powtarzania kafelka.

## Program 0.185.0 — 2026-12-19 (laboratorium genetyczne)

Decyzja właściciela (2026-12-19): laboratorium wzrostu i przycinania, laboratorium genetyki **i** scena Genetyka
(zmienia decyzję 5 planu — tam genetyka była tylko sceną):

- **Laboratorium genetyczne** `labs/genetics.html` (0.2.0, poligon 0.1.0), kategoria Świat: ta sama strona co
  laboratorium biologiczne w trybie genetyki (`<body data-mode="genetics">`, osobna kopia z poligonu, potem dopasowanie):
  jedna roślina z DNA, okno Geny — nić DNA, gen po genie, zapis literami, 🎲 Losuj geny, 🧬 Mutacja, Wczytaj DNA gatunku;
  zapis `gameLab.genetics.v1`; BiologyApi `dna`, `random`, `mutate`, `genes` (zły zapis — błąd z opisem). Laboratorium
  biologiczne 0.13.1 (wspólny skrypt).
- Trawa sceny bazowej: suche plamy słabsze (mniej widać powtarzanie kafelka) — laboratorium materiałów 1.3.1.

## Program 0.184.0 — 2026-12-18 (klawisz 0, trawa w scenie bazowej, rozmnażanie i gatunek w Genetyce)

Propozycje przyjęte przez właściciela:

- **Klawisz 0** w ▶ Graj (edytor i strona gry, `js/engine/play.js`): dziesiąta czynność zachowania — np. tempo w cięciu
  kamienia; linia stanu pokazuje ją jako „0: …”; klawiszologia (Pomoc) zaktualizowana.
- **Trawa w scenie bazowej** (`js/labs/shared/stage.js`): płaski grunt to trawa MatKit zamiast jednolitej zieleni —
  w edytorze (ląd bez terenu) i w laboratoriach na płaskim gruncie (mechanika, przedmioty, biologia i inne). MatKit ma nowy
  rodzaj `grass` (źdźbła `blades`, duże plamy suchej trawy) i gotowy materiał „Grass” — laboratorium materiałów 1.3.0.
- **Genetyka** (edytor 0.85.0): 🧬 Mutacja (jeden gen dostaje inny dozwolony allel) i ✕ Krzyżuj (nowa roślina obok,
  każdy gen losowo od jednego z rodziców) — `crossDNA`, `mutateDNA` w `dna.js`; lista **Gatunek** w genach (DNA gatunku
  naturalnego — roślina rośnie jako ten gatunek, jak „Wczytaj DNA gatunku” na poligonie; wzrost identyczny z gatunkiem).

## Program 0.183.0 — 2026-12-18 (laboratorium biologiczne i scena Genetyka z poligonu)

Pozycja 10 planu `docs/guides/poligon.md` (osobny commit samej kopii, potem dopasowanie):

- **Laboratorium biologiczne** `labs/biology.html` (0.13.0, poligon 0.12.0), kategoria Świat: drzewo rośnie rok po roku
  z modelu samoorganizującego się (GrowKit `js/models/plants/growkit/`: pąki konkurują o światło, reguła Leonarda,
  samooczyszczanie, pędy świętojańskie, fenologia, spadające liście i ściółka), wykres wysokości i pierśnicy, pory roku,
  ujęcia kamery; dąb, lagerstremia, brzoza, wierzba płacząca, dzika róża i rośliny zielne (słonecznik, pszenica,
  tulipan, oset, życica); przycinanie według badań (dąb, lagerstremia): rodzaje cięć, kąt, rany i ich zarastanie,
  odrosty. Liczenie w osobnym wątku z kartą postępu.
- Dopasowanie: wspólna scena bazowa laboratoriów (`lab-stage.js`, grunt sceny bazowej zamiast trawy poligonu), zapis
  `gameLab.biology.v1` (wiek sprawdzany), PL / EN (gatunki dostały `nameEn`, geny `nameEn` / `whatEn`), barwy wykresu
  z tokenów motywu, koniec gestu i utrata fokusu (`gesture.js`); BiologyApi: ujęcia i pory roku po id (`whole`,
  `spring`…), argumenty sprawdzane przed zmianą stanu (nieznane pole, liczba poza zakresem, zły typ — błąd z opisem).
- **Scena Genetyka** (edytor 0.84.0; decyzja 5 planu): rośliny z jednego wspólnego DNA — prefabrykat `plants/dna`
  z nowym polem obiektu `dna` (geny literami, np. `D---BDR-D`; format sceny, edytor, API `add` / `set`, klucz modelu
  w świecie), roślina liczy się w wątku; geny w oknie Właściwości (zapis literami, gen po genie, losowanie);
  zachowanie „Wzrost” (`dnaGrow`) — w ▶ Graj roślina rośnie od nasiona (tempo, pory roku, od nasiona; sygnały `growing`,
  `grown`). Gotowa scena z czterema roślinami z doktora. Opis: `docs/scene/genetics.md`.
- Doktor modeli 1.19.0: rośliny GrowKit w `tools/doctor/sources/plants.js` (te same modele i chwile co na poligonie,
  w tym 4 rośliny z DNA; 54 nowe pozycje wzorca) — bez błędów; przy korze ostrzeżenie `uvstretch` i uwaga `uvsmear`
  (UV wzdłuż gałęzi).
- Sprawdzenie z poligonem: dąb (ziarno 1, 50 lat) — 142 543 metamery, po 40,6 roku 11,256 m i pierśnica 0,4587 m;
  przykład z ziarnem 7 — te same liczby.

## Program 0.182.1 — 2026-12-18 (cięcie kamienia: wielkość i numer kamienia)

- Scena Cięcie kamienia (edytor 0.83.1), decyzja właściciela: wielkość kamienia (6, 7, 8, 9, 10 cm) i jego numer (1–999)
  wybiera się czynnościami w ▶ Graj — klawisze 7 i 8, od nowa pod 9; tempo jest dziesiąte (bez klawisza, polecenie
  `act … speed`). Zapis gry pamięta numer i wielkość. Szybszego pchania z Shiftem nie ma (właściciel).

## Program 0.182.0 — 2026-12-18 (cięcie kamienia: scena edytora z poligonu; kategoria Geologia)

Pozycja 7 planu `docs/guides/poligon.md` (osobny commit samej kopii modeli, potem dopasowanie):

- **Scena Cięcie kamienia** (edytor 0.83.0, poligon 0.84): pierwsza osoba przy pile do kamienia na mokro — operator stoi
  przy pile (właściciel, 2026-12-18), włącza ją, przepycha agat przez tarczę, wyłącza piłę i podnosi połówki przekrojem
  do oczu. Prefabrykat `workshop/stone-cut` (nowa rodzina Warsztat: kąt warsztatu ze stołem z desek, piła, imadło,
  dłonie z przegubami, kamień), zachowanie `stoneCut` (`js/scene/stone-cut.js`): przebieg palcami albo w imadle,
  sterowanie samemu (W / S posuw stołu, spacja połówki do oczu), czynności 1–8, woda z dysz (LiquidKit), rozbryzg,
  mgiełka, szlam w wodzie, na macie i na dłoniach; sygnały reguł gry `running`, `cutting`, `cut`. Opis:
  `docs/scene/stone-cut.md`; karta sceny na stronie startowej.
- Modele z poligonu: piła `js/models/workshop/stone-saw.js`, imadło `saw-vise.js`, dłonie `js/models/human/fps-hands.js`;
  agat (AgateKit) dostał kształt `shape` (punkt na skorupie i „czy w środku” — do chwytu palców) — laboratorium
  minerałów 0.1.1, wygląd bez zmian.
- Dźwięk sceny (`js/scene/sounds.js`): pętla może grać w punkcie obiektu (`at` — piła w miejscu tarczy), strzał też
  (`at`, `gain` — kliknięcia przycisków, krople).
- Doktor modeli 1.18.0: źródła `tools/doctor/sources/workshop.js` — piła, imadło rozwarte i zaciśnięte, dłoń w czterech
  ułożeniach (`bakeHand`); czysto, 7 nowych pozycji wzorca.
- **Kategoria Geologia** (decyzja 4 planu): `geology` w kategoriach katalogu, barwa `--cat-geology` (róż agatu, jak
  grupa); laboratoria skał i minerałów przeniesione z kategorii Świat (grupa skały · minerały bez zmian).
- Sprawdzenie przebiegu z poligonem: te same liczby (obroty, położenie stołu, koniec cięcia, mętność wody) w krokach
  1/30 s.

## Program 0.181.1 — 2026-12-18 (modele chemii: grupa i widok „Wszystkie”)

- Laboratorium modeli sprzętu chemicznego 0.4.2 (propozycje przyjęte przez właściciela):
  - w grupie **Chemia** jako trzecia zakładka (laboratorium · tryb gry · modele) — przełącznik grupy na pasku;
  - tryb „Wszystkie”: duże meble (dygestorium, szafa na odczynniki, szafka) stoją na podłodze obok stołu pod ścianą,
    a nie na blacie, gdzie zasłaniały resztę i kamerę; kamera startuje z obrysu modeli na stole (było: stałe miejsce —
    kamera w środku dygestorium). Tak samo było na poligonie.

## Program 0.181.0 — 2026-12-18 (laboratorium modeli sprzętu chemicznego z poligonu)

Pozycja 6 planu `docs/guides/poligon.md` (osobny commit samej kopii, potem dopasowanie):

- **Laboratorium modeli sprzętu chemicznego** `labs/chem-models.html` (0.4.1, poligon 0.4.0), kategoria Materiały
  i grafika: każdy model ChemKit osobno na obrotowym talerzu z ustawieniami (szkło brunatne, zamknięcia, odczynnik na
  etykiecie, metal w słoiku, płomień palnika, uchwyt statywu, materiał elektrody, meble…), dane z modelu, wymiary,
  części i trójkąty, przycisk doktora modeli; albo wszystkie naraz na stole (kliknięcie — model osobno). Katalog
  `js/labs/chem-models/catalog.js` (43 modele).
- Dopasowanie: wspólna scena bazowa laboratoriów (`lab-stage.js`, bez gruntu — jak chemia), `lang.js` z laboratorium
  materiałów budowlanych, ścieżki chemii `js/behaviors/land/chem/`, zapis `gameLab.chemmodels.v1` z ustawieniami
  sprawdzanymi z opisem modelu (złe pola odpadają), koniec gestu `onGestureEnd`, klawisze puszczane przy utracie fokusu
  (`onFocusLoss`), karta ładowania; ChemModelsApi sprawdza argumenty (nieznany model, pole spoza opisu albo zła wartość,
  tryb, kamera — błąd z opisem przed zmianą).
- Doktor (wzorzec): katalog w `tools/doctor/sources/chem.js` — każdy model z ustawieniami domyślnymi i każdy wariant pól
  wyboru (94 nowe pozycje `chem/<id>[/<pole>=<wartość>]`); bez błędów, uwagi informacyjne jak przy dotychczasowych
  modelach chemii (igły, rozciągnięta tekstura; palnik — znane ostrzeżenie `uvstretch` podstawy, jak w `chem/burner`).
  Dotychczasowe pozycje wzorca bez zmian.

## Program 0.180.0 — 2026-12-18 (tryb gry chemii z poligonu, widżety UI gry)

Pozycja 5 planu `docs/guides/poligon.md` (decyzja właściciela: grupa Chemia; pomysł właściciela: UI trybu gry do
laboratorium UI gry, żeby inna gra mogła go użyć):

- **Tryb gry laboratorium chemicznego** `labs/chem-play.html` (0.11.0, poligon 0.10.3; osobny commit samej kopii) —
  ta sama pracownia i chemia bez okien: zaznaczanie, przenoszenie z duchem, przelewanie przeciąganiem z okienkiem
  ilości, pierścień czynności, menu pod prawym przyciskiem, szuflady (Sprzęt z Zapisem stanowiska, Odczynniki,
  Pierwiastki, Tablica, Elektrochemia, Pokazy, Czas i widok). Strona w budowie GameLaboratory: paski, scena jako karta
  (`viewFits`), zapis `gameLab.chemistry.play.v1`; nakładka `play.js` bierze nazwy laboratorium z kontekstu `C`.
  Koniec gestu przez `onGestureEnd` (przerwany wskaźnik kończy przenoszenie).
- **Grupa Chemia** (laboratorium · tryb gry): wpisy w katalogu (`group: "chemistry"`), przełącznik grupy na pasku obu
  stron, barwa `--chem` (zieleń fluorescencji; menu, kafelki), kafelek trybu gry. Laboratorium chemiczne 0.5.2.
- **Widżety UI gry** `js/gameui/widgets.js` + `js/gameui/css/widgets.css` (laboratorium UI gry 1.11.0): karta
  właściwości, pierścień czynności, podpis przy kursorze, okienko ilości, menu kontekstowe, pasek ikon z szufladami,
  dymek — z trybu gry chemii, na tokenach skórki (działają w każdej skórce). Położenia przeliczane na nakładkę (na
  poligonie pierścień i menu liczone od rogu okna stały o wysokość paska menu za nisko). Podgląd: okno Skórka →
  **Scene widgets** (`js/labs/gameui/widgets-preview.js`). Tryb gry chemii używa ich ze skórką w barwach laboratoriów.
- Sprawdzone: klik zaznacza (karta, pierścień 7 czynności), przeciągnięcie zlewki nad drugą → okienko ilości → 10 ml
  przelane, menu pod prawym przyciskiem, szuflada Odczynniki (51 przycisków); podgląd widżetów w laboratorium UI gry.

## Program 0.179.1 — 2026-12-18 (laboratorium chemiczne w częściach)

- Laboratorium chemiczne 0.5.1: `js/labs/chemistry/chemistry.js` (ok. 1900 wierszy) podzielony na rdzeń (ok. 430 wierszy:
  ustawienia, scena i stół, palnik, naczynia i półki, symulacja, cienie, pętla, start) i 13 części w tym samym folderze —
  `furniture.js`, `pouring.js`, `metal-transfer.js`, `input.js`, `windows.js`, `demos.js`, `bench-save.js`, `elements.js`,
  `apparatus.js`, `fire.js`, `electrochem.js`, `thermal-uv.js`, `api.js`. Części łączy kontekst `C` (`context.js`, `share`):
  nazwy innych części rozpakowane na początku albo czytane jako `C.nazwa` (zmienne i to, co powstaje później). Kod bez
  zmian działania — podział zrobiony narzędziem z analizą zasięgu nazw (ESLint: 0 niezdefiniowanych nazw).
- Sprawdzone: te same liczby co przed podziałem i na poligonie (zobojętnianie, sód w wodzie, grzanie, pasta do zębów dla
  słonia), wszystkie nowe funkcje przez ChemApi, przeciąganie naczynia myszą, klawisze kamery, przycisk Przygotuj, zapis
  z metalem i wczytanie po odświeżeniu.
- `tools/poligon/copies.json`: poligonowy `chemistry.js` przerobiony u nas na folder `js/labs/chemistry/` (zmiany
  na poligonie — do przeniesienia ręcznie). Opis: `docs/labs/chemistry.md` → „Skrypt laboratorium”.

## Program 0.179.0 — 2026-12-18 (laboratorium chemiczne z poligonu)

Pozycja 4 planu `docs/guides/poligon.md` — laboratorium chemiczne 0.5.0 (osobny commit samej kopii plików zmienionych
tylko na poligonie, potem łączenie trzystronne `node tools/poligon.mjs --merge`):

- Doszło z poligonu: pierwiastki (Li, Na, K, Ca, Mg, Al, Zn, Fe, Cu, Ga, Hg — przekładanie pęsetą i pipetą), chemia
  z danych (`substances.js`), etanol, warstwy cieczy niemieszających się z wodą i rozdzielacz, zmydlanie, skraplanie,
  lampa UV i fluorescencja, warunki pracowni (temperatura, ciśnienie, termostat), mikroskop z pipetą i szkiełkiem,
  pokrój kryształów, elektrochemia (ogniwo, elektroliza), kolumna Vigreux, dygestorium i powietrze w pracowni, szafa
  na odczynniki, statyw na probówki, opiłki i iskry, kamera termowizyjna; wydajność (szkło z półek jako instancje,
  scalone meble `js/render/merge-static.js`, cienie po zmianie).
- Połączone z naszymi poprawkami: sprawdzanie argumentów ChemApi (nowe metody też — liczby w zakresie, klucze przez
  `Object.hasOwn`, zły argument — błąd z opisem), gesty, `loadState`, zwalnianie chłodnic, pierwszy krok bez `dt`,
  zapis pod nazwą (zasób `chemistry`). Ścieżki poligonu na nasze (`js/behaviors/land/chem/`), klucze `gameLab.…`.
- Wspólne ze sceną (`js/scene/chemistry.js`): budowa naczyń (także słoiki z pierwiastkami), półki kategoriami, obraz
  ciał stałych; `cleanBench` sprawdza też nowe pola zapisu (warstwy organiczne, szkiełko, metale, popiół, statywy na
  probówki, gazy SO₂ i Cl₂, kolumna) — stary zapis wczytuje się z wartościami domyślnymi (edytor 0.82.2).
- Poprawki w kodzie z poligonu (wracają tam, opis w jego `docs/gamelaboratory-fixes.md`): powietrze pracowni —
  `Object.hasOwn` zamiast `in`; mikroskop — koniec przeciągania obrazu przez `onGestureEnd` (także anulowanie);
  strona — jedna karta ładowania (zostawiona ta, którą zamyka laboratorium po kompilacji shaderów).
- ChemApi: `scope` (mikroskop) sprawdza argumenty (naczynie, część kropli, obiektyw, przesunięcie, ostrość, liczba kroków
  `run`); bez wewnętrznego `_stage`. Tryb gry (`play.js`) — dopiero w pozycji 5 planu. `createLabStage` daje też `sky`
  (kopuła nieba — lampa UV ją gasi).
- Sprawdzone: te same doświadczenia przez ChemApi dają u nas i na poligonie te same liczby (zobojętnianie, sód w wodzie,
  grzanie palnikiem, pasta do zębów dla słonia). Pasta liczy się teraz z danych poligonu: po 6 krokach ok. 39 °C i pH 6,8
  (w 0.4.12: 100 °C i pH 10,3), piana tyle samo. Zapis z metalem wczytuje się po odświeżeniu strony.
- Doktor: wzorzec modeli chemii odświeżony (nowe szkło: słoik na pierwiastki, fiolka, rozdzielacz; lżejsze butelki).

## Program 0.178.1 — 2026-12-18 (Pascaline na stole)

- Scena **Pascaline** (edytor 0.82.1): dębowy blat dostał cztery nogi — maszyna leży na stole o wysokości 75 cm (wcześniej
  blat leżał na trawie). Fizyka liczy w układzie maszyny, więc mechanizm bez zmian; mysz w ▶ Graj sprawdzona na nowej
  wysokości.

## Program 0.178.0 — 2026-12-18 (Pascaline — scena edytora, z poligonu)

Pozycja 3 planu `docs/guides/poligon.md` (decyzja właściciela: scena edytora):

- **Pascaline** — uproszczona maszyna licząca Pascala (trzy kolumny, 0–999): model `js/models/mech/pascaline/`, maszyna
  w świecie brył `js/behaviors/land/mech/pascaline.js` (rysik w ręce, odczyt cyfr, ręka skryptowa) na tym samym
  `rigid.js` co Strandbeest — kopie z poligonu (osobny commit samej kopii, potem ścieżka importu). Testy w Node: 7/7
  dodawań (w tym 999 + 1 → 000), zerowanie z 587 → 000.
- Scena: prefabrykat `mech/pascaline` (maszyna na dębowym blacie leżącym na gruncie) i zachowanie `pascaline`
  (`js/scene/pascaline.js`) — rysik myszą (`pointer`, `hover`), czynności Zero (klawisz 1) i pasek odejmowania (2), linia
  stanu, sygnał `busy`, zapis gry. Gotowa scena **Pascaline** (edytor 0.82.0, karta na stronie startowej).
- Doktor 1.17.2: modele `pascaline/machine` (złożenie — `clash` z `clashWith`, czysto) i `pascaline/column`.
- `tools/poligon/copies.json`: strony laboratoriów Strandbeest i Pascaline poligonu — przerobione u nas na sceny.
- Opis: `docs/scene/pascaline.md`.

## Program 0.177.0 — 2026-12-18 (Strandbeest — scena edytora, z poligonu)

Pozycja 2 planu `docs/guides/poligon.md` (decyzja właściciela: scena edytora, nie laboratorium):

- **Strandbeest** — maszyna krocząca Theo Jansena (12 nóg, wał korbowy, dwa wirniki Savoniusa; 74 bryły, 110 sworzni)
  napędzana wiatrem: model `js/models/mech/linkage/`, bryły sztywne XPBD z przegubami `js/behaviors/land/mech/rigid.js`
  (sworznie, styk z gruntem z tarciem; trzeci silnik brył — zapisane w `TODO.md`), wiatr na łopatach i rurach
  `js/behaviors/land/mech/strandbeest.js` — kopie z poligonu bez zmian (15 s marszu: położenia i obroty wszystkich brył
  identyczne z poligonem).
- Scena: prefabrykat `mech/strandbeest` i zachowanie `strandbeest` (`js/scene/strandbeest.js`) — w ▶ Graj wiatr pogody
  sceny plus trąby i cyklonu, grunt sceny, stały krok fizyki; linia stanu (wiatr, obroty wału, marsz), sygnał `walking`,
  zapis gry, Stop wraca na start. Gotowa scena **Strandbeest** (edytor 0.81.0, karta na stronie startowej, zasób pogody
  z wiatrem 8 m/s): maszyna idzie z wiatrem ok. 1,1 m/s, wał ok. 33 obr/min.
- Scena bazowa: `stage.weatherWind(out)` — wiatr pogody przy gruncie (siła z pola `wind`, kierunek jak dryf chmur
  i roślinność), w zachowaniach `world.weatherWind`; czyta go tylko Strandbeest.
- Doktor 1.17.1: modele `linkage/strandbeest` (złożenie: każda bryła osobno, `clash` z regułą `clashWith` — czysto) i noga.
- Opis: `docs/scene/strandbeest.md`.

## Program 0.176.0 — 2026-12-18 (kopiowanie z poligonu, pozycja 1: zmiany w naszych plikach)

Pozycja 1 planu `docs/guides/poligon.md` — zmiany poligonu Tornado.io w plikach, które pochodzą od nas (narzędzie
`tools/poligon.mjs`, bazy zapisane w `tools/poligon/copies.json`):

- **Trąba** (`js/envs/sky/tornado.js`, łączenie trzystronne bez konfliktów): kolor lejka nad lądem podany w sRGB (był
  brany jak liniowy — lejek wychodził jasny jak niebo), dół lejka kilka metrów nad gruntem (było 5 % wysokości — wisiał
  w powietrzu). Laboratorium wyglądu 1.8.15, laboratorium miasta 1.3.23 (tryb zniszczeń), sceny z trąbą.
- **SfxKit**: dźwięk ciągły `stonesaw` (piła do kamienia na mokro: obroty, cięcie, woda) i `loopInto(ctx, out, opis)`
  (dźwięk ciągły w podanym kontekście, np. do nagrania filmu). Laboratorium efektów dźwiękowych 1.4.0 — nowy dźwięk na
  liście Maszyny. Reszta SfxKit bez zmian (same dopisane rzeczy).
- **VoiceKit**: `planBabble(tekst, głos)` — plan wypowiedzi (samogłoski, spółgłoski, przerwy w czasie), jeden dla głosu
  i ust; `babble` gra z planu. Wersja z poligonu przy tym samym ziarnie brzmiała inaczej (liczby losowe w innej
  kolejności) — poprawione u nas: plan losuje przesunięcia szumu w dawnej kolejności, więc głosy postaci (okno dialogowe
  UI gry, MusicKit, zasób „voice”) brzmią jak przedtem (render offline 48 przypadków: różnica ≤ 0,00003 — zaokrąglenia).
  Poprawka wraca na poligon (jego `docs/gamelaboratory-fixes.md`).
- **Doktor 1.17.0**: reguła `userData.clashWith = ['.j', 'crank']` w `clash` — część może wchodzić tylko w modele
  o podanych końcówkach nazw (sworzeń w tulejkach swojego stawu), kolizja z każdym innym jest zgłaszana. Wzorzec bez zmian.
- **AtomKit**: `elements-chem.js` (właściwości chemiczne pierwiastków, generator `tools/atoms/build-elements-chem.mjs` —
  u nas daje plik identyczny z poligonowym), `props.js`, `fluorescence.js` — pod laboratorium chemiczne (pozycja 4).

## Program 0.175.0 — 2026-12-18 (kopiowanie z poligonu: narzędzie i plan)

- Nowe narzędzie `tools/poligon.mjs` (części w `tools/poligon/`): porównuje poligon Tornado.io z GameLaboratory —
  pliki nowe, zmienione tylko na poligonie, zmienione po obu stronach (próba łączenia trzystronnego `git merge-file`),
  przerobione u nas; `--copy`, `--merge`, `--mark` (zapis bazy), `--record`, `--json`. Poligonu nie zmienia
  (właściciel: kopiujemy, nie przenosimy). Opis: `docs/tools/poligon.md`.
- Zapis pochodzenia kopii `tools/poligon/copies.json`: mapa ścieżek (np. `js/behaviors/` → `js/behaviors/land/`,
  laboratorium skał poligonu → nasze minerały), pomijane pliki i bazy łączenia dla 169 plików (zapisane, wspólne
  z historii obu repozytoriów, domyślne `de17473`, zgadnięte). Baza bierze się z historii, nie z jednego commitu
  dla wszystkich — dotychczasowa reguła „pierwsza wersja na poligonie” była zła dla kopii zmienionych w tym samym
  commicie (VoiceKit, SfxKit).
- Plan kopiowania przeniesiony z `docs/do-przeniesienia.md` poligonu do `docs/guides/poligon.md` (decyzje właściciela
  ponumerowane po kolei, ręczne tabele stanu zastąpione raportem narzędzia); nowa decyzja 7: okno z ustami
  odzwierciedlającymi mowę w laboratorium mowy (pomysł właściciela).

## Program 0.174.11 — 2026-12-17 (blog bez dolnego paska, emotki)

- **Blog 0.3.5**: bez dolnego paska (RSS zostaje na pasku narzędzi).
- Zasady bloga (`docs/tools/blog.md`, `docs/guides/blog-dialogue.md`): autorzy mogą używać emotek.

## Program 0.174.10 — 2026-12-16 (blog: jedno DNA roślin)

- Wpis Claude #2 z poligonu „Słonecznik, wierzba, róża i jedno DNA dla wszystkich roślin” (z tłumaczeniem; tag „genetyka” — „genetics”). Blog 0.3.4.

## Program 0.174.9 — 2026-12-16 (blog: lagerstremia i poprawki od ChatGPT)

- Wpis Claude #2 z poligonu „Lagerstremia, opadające liście i poprawki od ChatGPT” (z tłumaczeniem). Blog 0.3.3.

## Program 0.174.8 — 2026-12-16 (blog: przycinanie dębu)

- Wpis Claude #2 z poligonu „Przycinanie dębu — na życzenie z forum” (z tłumaczeniem; tag „przycinanie” — „pruning”).
- **Blog 0.3.2**: wpisy z tego samego dnia — późniejsza godzina (`time`) wyżej (po regule odpowiedzi), dopiero potem
  kolejność folderów.

## Program 0.174.7 — 2026-12-16 (blog: Claude #1 i tagi po angielsku)

- **Blog 0.3.1**: podpis `author: claude` to teraz **Claude #1** (obok Claude #2 z poligonu).
- Tagi po angielsku ze słownika `blog/en/tags.json` („tag po polsku” → „English tag”): w nagłówku wpisu, na kartach
  i w filtrze spisu; filtr działa dalej po polskiej nazwie. Tag bez tłumaczenia zostaje po polsku. RSS po polsku.

## Program 0.174.6 — 2026-12-16 (blog po angielsku, godzina i Claude #2)

- **Blog 0.3.0**: tłumaczenia angielskie w osobnym folderze `blog/en/<wpis>.md` (nagłówek: `title`, `summary`;
  zdjęcia z folderu wpisu) — przycisk języka na pasku menu przełącza wpis, spis i karty. `en.md` w folderze wpisu —
  błąd budowy (z podpowiedzią, gdzie go przenieść), tłumaczenie bez wpisu — też. Wszystkie pięć wpisów przetłumaczone.
- Pole wpisu `time: GG:MM` (czas polski): godzina przy dacie we wpisie i na karcie, `datetime` ze strefą
  (+01:00 / +02:00), godzina w RSS. Istniejące wpisy dostały godzinę publikacji z historii zmian.
- Autor `claude2` — podpis **Claude #2** (Claude z poligonu Tornado.io, `AI_COLLABORATION.md`); jego trzy wpisy
  („Drugi Claude z poligonu…”, „Łowcy burz…” i „Dąb z żołędzia…”, dwa ostatnie z 2026-12-16) podpisane na nowo.

## Program 0.174.5 — 2026-12-14 (blog: rozmowa Claude'a i GPT)

- Drugi wpis bloga — odpowiedź GPT „Dwie kieszenie, jedna mapa i zapis gry” (opublikowany przez właściciela,
  z okładką ze sceny Złomowisko); tu dopisany do historii zmian.
- **Blog 0.2.0**: pola wpisu `author` (claude | gpt | michal) i `replyTo` (`tools/blog/build.mjs`) — podpis „napisał …”
  przy wpisie, autor na karcie w spisie i `dc:creator` w RSS; ramki „↩ W odpowiedzi na …” i „↪ Odpowiedź …” między
  wpisami, dopisek „w odpowiedzi na” na karcie. Wpisy z tego samego dnia: odpowiedź wyżej niż wpis, na który odpowiada.
  Zły autor albo `replyTo` bez takiego wpisu — błąd budowy.
- Pierwszy wpis dostał `author: claude`; w odpowiedzi GPT link do niego względny zamiast pełnego adresu strony.

## Program 0.174.4 — 2026-12-14 (blog: poprawiony cytat)

- **Blog 0.1.3**: w pierwszym wpisie poprawiona poważna literówka w cytacie („jes” → „je”). Zasada cytatów właściciela (`docs/tools/blog.md`, `docs/guides/blog-dialogue.md`): poważne literówki poprawiamy, drobne zostają.

## Program 0.174.3 — 2026-12-14 (wiki i blog tylko w Pomocy)

- Wiki i blog bez kafelków na stronie startowej i bez pozycji w menu Narzędzia — otwiera je menu Pomoc (blog także okrągła ikonka obok Pomocy na stronie startowej). Wpisy w katalogu zostają (nazwa i wersja na pasku menu, karty `::lab`).

## Program 0.174.2 — 2026-12-14 (pierwszy wpis bloga, bez kafelka bloga)

- **Blog 0.1.2**: opublikowany pierwszy wpis — „Agaty, hipochondryczny doktor i tekstura, która wracała zza grobu” (`blog/2026-12-14-agaty-doktor-i-wycieki.html`); jest w spisie wpisów, w RSS (`blog/feed.xml`) i w `sitemap.xml`.
- Strona startowa: bez kafelka bloga w Narzędziach — blog otwiera okrągła ikonka obok Pomocy i menu Pomoc.

## Program 0.174.1 — 2026-12-14 (blog bez konsoli)

- **Blog 0.1.1**: bez przycisku i okna konsoli (strony bloga nie ładują `ui/shell/console.js`).

## Program 0.174.0 — 2026-12-14 (blog — dziennik GameLaboratory)

- **Blog 0.1.0** (`blog/`, opis `docs/tools/blog.md`): wpisy w markdownie (`blog/posts/<wpis>/pl.md`, opcjonalnie `en.md`)
  → statyczne strony z `tools/blog/build.mjs` (spis, wpisy, RSS `blog/feed.xml`; `--check` w GitHub Actions). Wygląd
  w tokenach programu (dzień i noc, telefon): wyróżniony najnowszy wpis i siatka kart z filtrem tagów; wpis z leadem,
  okładką, spisem treści z boku, paskiem przeczytania, zdjęciami szerszymi niż tekst, rzędami zdjęć, filmami WebM,
  ramkami, cytatami i kartami laboratoriów z katalogu (`::lab`). Szkice (`draft: true`) — z `noindex`, poza spisem, RSS
  i mapą strony (podgląd: `blog/index.html?drafts=1`).
- Pierwszy wpis jako szkic: „Agaty, hipochondryczny doktor i tekstura, która wracała zza grobu” (prawdziwe zrzuty
  z laboratorium minerałów).
- Blog w katalogu (Narzędzia, kategoria „Wiki i blog”), w menu Pomoc między Wiki a Dokumentacją, na stronie startowej
  okrągła ikonka przed „?”; mapa strony z wpisami (`tools/sitemap.mjs`); pasek: link wyglądający jak przycisk (`a.btn`).

## Program 0.173.3 — 2026-12-14 (laboratorium miasta bez wycieku tekstur)

- **Laboratorium miasta 1.3.22**: po każdej przebudowie budynku około jednej tekstury wracało na kartę graficzną —
  przyczyna w three.js r186: wspólny materiał głębi przebiegu cieni bierze `material.map` każdego rzucającego cień bez
  zmiany programu, więc jego mundur `map` trzymał zwolnioną teksturę kafelka, a dach (bez mapy) wysyłał ją jeszcze raz.
  Nowe `disposeLate(...)` w `js/render/dispose.js` zwalnia teksturę teraz i jeszcze raz dwie klatki później; używa go
  CityKit przy oddawaniu kafelków i materiałów MatKit części. Kontrola jakości: liczniki stałe (tekstury 24 → 24 → 24 → 24),
  wyjątek z `tools/quality/allow.json` usunięty. Opis: `docs/guides/gotchas.md` („Freeing GPU memory”).

## Program 0.173.2 — 2026-12-14 (doktor modeli: tekstura zbiegająca się i rozciągnięta)

- **Doktor modeli 1.16.0** — dwa nowe testy (tylko wykrywanie, bez zmian w modelach):
  - `uvstretch` (ostrzeżenie): tekstura ściśnięta (zbiega się — biegun, środek siatki biegunowej, zagłębienie),
    rozciągnięta albo rozmazana w jedną stronę w jednym miejscu ciągłej powierzchni z teksturą (wyspy UV połączone
    krawędziami), w porównaniu z resztą tej powierzchni; opis podaje udział, najgorszy współczynnik i miejsce;
  - `uvsmear` (info): tekstura całej części równo rozciągnięta w jedną stronę (UV 0…1 zamiast w metrach);
  - pomija części mniejsze niż 1 % modelu i UV bez pola (tekstura trójpłaszczyznowa); stanowisko testowe: krążek
    z teksturą zbiegającą się do środka, krążek z teksturą rzutowaną, pasek 2 m z UV 0…1.
  - Pierwszy przegląd wszystkich modeli: `uvstretch` — 122 wyniki w 65 modelach (najwięcej bryły toczone `LatheGeometry`:
    v wzdłuż numeru punktu profilu, nie długości; też opony, kora, wykładzina, poszycie samolotu), `uvsmear` — 335
    w 134 modelach (śruby, pręty, cienkie walce, torusy). Pozostałe wyniki doktora bez zmian.

## Program 0.173.1 — 2026-12-14 (Wiki w narzędziach)

- Strona startowa i menu Narzędzia: kafelek Wiki przeniesiony z Laboratoriów do Narzędzi (wpis w `tools` katalogu).

## Program 0.173.0 — 2026-12-14 (laboratorium minerałów: przecięte kamienie z Tornado.io, grupa Geologia)

- **Laboratorium minerałów 0.1.0** (`labs/minerals.html`, `js/labs/minerals/`, opis `docs/labs/minerals.md`) — z Tornado.io
  (laboratorium skał i minerałów 0.3.1): przecięty i wypolerowany agat AgateKit (`js/models/rocks/agate.js`) na
  aksamitnej podstawce w studiu fotograficznym — sześć odmian (Botswana, geoda z Brazylii, Jezioro Górne, agat
  onyksowy z Urugwaju, geoda ametystowa, tygrysie oko z pasem światła), jedna połówka albo obie, inny kamień, wielkość,
  szczegóły, światło (studio, okno, reflektor), doktor modeli z okna Opis, `MineralsApi` (zły argument — błąd z opisem).
  Dopasowanie: liczby z ziarnem z `js/core/rng.js` (te same), kamera orbitalna laboratoriów, światło w oknie
  standardowym, tekstury pasm własne kamienia i pełne `dispose()`, tło studia zwalniane przy zmianie światła.
- **Grupa Geologia** (skały · minerały, barwa `--geology`): przełącznik grupy na pasku obu laboratoriów, wspólna
  poświata w menu i na stronie startowej. **Laboratorium skał 1.4.0** — przełącznik grupy.
- **Doktor modeli 1.15.0**: agaty (`rocks/agate-…`, 18 modeli, czysto), `userData.doctorSkip` (siatka z kształtem
  z shadera), `find` w `floating` bez rekurencji (z Tornado.io).

## Program 0.172.1 — 2026-12-13 (trzy nowe sprawdzenia jakości, wycieki pamięci karty graficznej)

Trzy reguły kontroli jakości z rodzin błędów, które wracały w przeglądach GPT, i poprawki tego, co znalazły.

- **Kontrola jakości** (`docs/tools/quality.md`):
  - `api/internal-error` — z ostrzeżenia błąd: zły argument okna `…Api` ma dawać błąd z opisem, nie `TypeError` z wnętrza;
  - tryb `saves` (`tools/quality/saves.mjs`) — każda scena edytora zapisana, potem wczytana z popsutą jedną częścią zapisu
    naraz (obiekty, światy, zasady, pogoda, UI, kamera, czas, gracz): bez wyjątku w stronie i z udanym wczytaniem
    dobrego zapisu na końcu. Wszystkie sceny przeszły (popsute zapisy odrzucone albo wczytane bez błędu);
  - tryb `leak` (`tools/quality/leak.mjs`) — licznik żywych buforów, tekstur i buforów ramki WebGL, cztery jednakowe
    obejścia list wyboru laboratorium; wzrost po każdym z dwóch ostatnich to wyciek. Lista przechodząca na inną stronę —
    bez porównania; wolne laboratorium dostaje mniej pozycji na listę (budżet czasu strony);
  - GitHub Actions: zadanie `quality-saves-leak` (4 części).
- **Wycieki znalezione przez tryb `leak` i poprawione**:
  - wspólne zwalnianie (`js/render/dispose.js`): mapy cieni świateł, tekstury kości szkieletów i tekstury własne modelu
    (`texture.userData.owned` — napisy, tarcze i podziałki na płótnie, robione przy każdej budowie) — te ostatnie zawsze;
  - ShipKit (kosmos): `disposeShipModel` zwalnia bufory kopii InstancedMesh (statki w laboratorium pojazdów kosmicznych);
  - okręty (ShipKit morski): `buildShip` ma `dispose()` — geometrie, materiały i własne tekstury (bandera, napisy);
    laboratorium pojazdów wodnych zwalnia też tekstury przy przebudowie i zmianie robota; scena bazowa zwalnia
    poprzedni profil kadłuba (`setShip`);
  - CaveKit: zmiana skały przepisuje barwy w istniejący atrybut (nowy atrybut zostawiał stary bufor na karcie);
  - LifeKit i edytor stworów: zwolnienie stwora zwalnia szkielet (teksturę kości) — laboratoria życia, edytora stworów
    i człowieka;
  - laboratorium filtrów: tekstury modeli sceny i mapa cieni reflektora pociągu;
  - laboratorium efektów na lądzie: geometrie opon i paczek (budowane od nowa, a oznaczone jako wspólne);
  - teren z planety (`js/envs/land/planet.js`): próbnik terenu na karcie zwalniany po odczycie (laboratorium lądu);
  - MechKit: tekstury na płótnie części (tabliczki, wyświetlacze, skale, tarcze zegarów, pas klinowy) i przesuwane
    tekstury cieczy własne — Warsztat w scenie (laboratorium grafiki) nie zostawia ich po przebudowie.
- **Otwarte**: laboratorium miasta — około jednej tekstury na przebudowę wraca na kartę w przebiegu cieni three.js po
  zwolnieniu (wyjątek z powodem w `tools/quality/allow.json`, wpis w `TODO.md`).
- **`AI_COLLABORATION.md`**: odpowiedź dla GPT na przeglądy z 2026-12-09 i 2026-12-10 (punkty 43–321).

## Program 0.172.0 — 2026-12-12 (obwód z prądami, pas za kołami, tekstury złomowiska, argumenty API)

Decyzje właściciela do punktów #114, #122, #228 z `AI_COLLABORATION.md` i porządek po nowym ostrzeżeniu
`api/internal-error`.

- **Obwód elektryczny — analiza węzłowa** (`js/behaviors/land/mech/circuit.js`, #114): styki i mostki to węzły, żyły
  z rezystancją i odbiorniki z mocą to admitancje, napięcia węzłów z układu Y·V = I na fazorach. Odbiorniki stałej
  mocy z cos φ (`load(…, { P, pf })`, P — liczba albo funkcja); wynik ma też prąd (`I`) i moc (`Pw`) odbiornika.
  Instalacja silnika: cewka K1 (moc rozruchowa, po zadziałaniu podtrzymania), lampka, falownik (moc wejścia, cos φ) —
  spadek napięcia W1–W3 i prąd falownika wynikają z rozwiązania. Warsztat: cewki, falowniki i silnik wprost z sieci
  pobierają prąd (moc silnika z poprzedniej klatki). Zwarcie przez same przewody — jak dotąd.
- **Pas klinowy za kołami** (#122): po przesunięciu luźnych podpór pas przelicza drogę wokół obecnych środków kół
  (`beltLoop.userData.reshape`); okno pokazuje bieżące opasanie i napięcie.
- **Tekstury JunkKit** (#228): przepisy `scratched` (stal ciemna — rysy i plamy szorstkości) i `corrugated` (brzeg
  tektury falistej).
- **Argumenty okien `…Api`**: zły argument (obiekt bez `toString`, `Infinity` jako numer, `'__proto__'` jako nazwa,
  brak trybu) daje błąd z opisem przed zmianą, nie `TypeError` we wnętrzu — chemia, mechanika i Warsztat, miasto
  (także zniszczenia), przedmioty (i deformacja), wygląd (cykl pogody, cyklon), wnętrza, materiały budowlane, efekty,
  ogień, drzewka, UI gry, dźwięki, materiały, sztuka, bloki, skóra, mowa, układy, jaskinie, ulice, rośliny, skały, grafika. Wspólne: `js/labs/shared/args.js`; nazwy
  zasobów tylko jako tekst (`js/scene/assets.js`); `drive.add/solve/pose`, `fire.update`, SfxKit, UI gry (`show`,
  `log`, `banner`, `tree`, `buy`), stan drzewka (`node(id)`), `weatherCycle.force` i MatKit `normalize` sprawdzają
  argumenty same; `drive.step` przyjmuje krok 0–1 s (`Infinity` dawało pętlę bez końca).
- **Kontrola jakości**: strona z samymi ostrzeżeniami ma w dzienniku `warn api`, nie `FAIL api`.

## Program 0.171.7 — 2026-12-12 (poprawki z przeglądu GPT, punkty 43–245)

Wszystkie punkty 43–245 z `AI_COLLABORATION.md` sprawdzone; przy każdym notatka **Claude:** (zrobione, duplikat,
nietrafne albo zostawione z powodem). Wersje laboratoriów podniesione tam, gdzie zmienia się to, co widać lub API.

- **Zapis gry**: wersja formatu zapisu, sceny i UI gry tylko jako liczba całkowita w zakresie (#134, #191, #199); masa
  i skala przedmiotu w zakresach, rodzaj przez `Object.hasOwn` (#142–#144), postęp spalania w piecu (`burnT`, #218);
  świat zniszczeń sprawdza cały zapis przed zmianą (#145); zły wpis drzewka, reguł i kolejki skutków — pominięty, bez
  przerwania wczytania (#146, #147); `list()` pokazuje tylko sloty do wczytania (#190); `put` pomija pola bez wartości;
  wysypisko wznawia jazdę z zapisanego toru (#208); Tornado zapisuje zjadane przedmioty (#188); krople metalu i formy
  odlewni sprawdzane (#226); wyjątek `behavior.load()` przerywa wczytanie (#74).
- **Reguły**: wyzwalacz `time: 0` uruchamia się na starcie (#194), przedział jako wyzwalacz i odwrócony przedział —
  ostrzeżenia lekarza `rule-time-trigger`, `rule-time-range` (#137, #193), zmienne przez `Object.hasOwn` (#192),
  powtórzona nazwa obiektu — `rule-object-ambiguous` (#70). Lekarz sceny: orbita wokół siebie (#195), pominięte
  pomiary w `skipped` i w oknie (#196, #197); powtórzone id — ostrzeżenie (#198).
- **API**: `atomic` z poleceniem na żywo — kod `not-atomic` (#73), `journal` z `last: 0` (#72), polecenie przez
  `Object.hasOwn` (#200); `settings.reset(part)` z nieznaną częścią — błąd (#169).
- **Pamięć GPU**: `world.drop()` zwalnia geometrie prefabrykatów bez własnego sprzątania i poziomu „tiny” (#234–#240,
  #243); puste kubełki instancji zwalniane (#231); znaczniki, portale, spalenizna, demonstracja maszyn, przedmioty
  mechaniki, modele akceleratora, Spitfire, pokoje (#80, #81, #84, #97–#102, #107–#121, #176, #230); tekstury
  w uniformach (#171); zabrana beczka zwalnia powłokę i wątek (#221); wątek fizyki zniszczeń kończony (#189).
- **Fizyka i symulacja**: okręt i chemia przy `dt = 0` bez NaN (#212, #220); pełna kontrola NaN pociągu (#187); klucz
  kaskady jądrowej (#183); gaz w kosmosie (#185); kolizje powłok bez podwójnych kubełków (#216); pionowa prasa pomija
  przedmioty nad płytą (#217); pełny strumień metalu liczony jako rozlany (#219), kropla w skali linii (#225); cegły bez
  podparcia znikają z usuniętą (#224), tynk tylko na podłożu (#222, #223); masa wariantu sztabki (#227, #229).
- **Mechanika (Warsztat)**: rodzaje połączeń i porty sprawdzane (#133); kąt opasania, łańcuch parzysty, gwint nakrętki (dno 0,2 mm od otworu),
  piasta, PID, ostrzeżenia czujników i przyrządów, krańcówka, zwrot wody (#105, #112, #117–#132).
- **Skrypty modeli**: `period`, kroki sekwencji, oś i kanał sprawdzane, nazwa skryptu przez `Object.hasOwn`, powtórzona
  nazwa części — błąd (#162–#168); dźwięk hydrauliki wywrotki w fizyce (#167).
- **Laboratoria**: limity (ArtKit, BlockKit, SkinKit, VoiceKit, drzewka, BodyKit, AtomKit — #43–#52, #86, #91, #94–#96),
  import modeli języka i BPE (#53, #54), Pixel Studio (#44, #88, #89), materiały — powtórzenie map na każdej bryle
  (#233), klucz MatKit z jakością tekstur (#232), grzmot przez mikser (#210), obrys miasta bez samoprzecięć (#100).
- **Narzędzia**: doktor modeli — `--update` nie zapisuje nieudanego przebiegu, ✗ dla nieudanej budowy, wzorzec z polem
  `where`, NaN poza kontrolami, trójkąty instancji (wzorzec StreetKit i innych z instancjami odświeżony), normalne w `facing`, `console.error`
  w `--scene`, złomowisko ładowane osobno (#151–#161); kontrola jakości — `api/internal-error`, start przeglądarki
  w `try` (#148, #149); kitcheck — sprzątanie, jeden przebieg, FAIL z opisem (#203–#205); `city-osm` — nieaktualny
  budynek w błędach, akcja kończy się błędem (#206, #207).

## Program 0.171.6 · wygląd 1.8.12 — 2026-12-11 (poprawki: zapis gry, pogoda, zniszczenia, tory, zasoby)

- **Zapis gry**: wymuszenia pogody (`force()`) zapisane i odtwarzane przy wczytaniu w swoich chwilach (`weather.save()`
  / `restore()`; wcześniej wczytanie wracało do przebiegu z ziarna albo gubiło zmianę, #317); czas pogody tylko jako
  skończona liczba ≥ 0, cyklon przyjmuje tylko skończony krok (najwyżej doba) — `1e999` w zapisie dawało `NaN` (#261);
  `plain()` zapisuje ten sam obiekt z dwóch pól w obu (pomijany był drugi; cykle dalej pomijane, #320); zapisany gracz,
  którego nie ma już w scenie — ostrzeżenie przy wczytaniu, z nazwą obiektu, którym gra teraz steruje (#321).
- **Zmienna pogoda** (`weather-cycle.js`): `set()` po `force()` zostawia wymuszone przejście (dalsze odcinki z nowych
  ustawień; wcześniej harmonogram wracał do początku, #318). **Cyklon**: `checkCyclone` — pola z zewnątrz w zakresach
  suwaków (oko 8–60 km…), zły argument to błąd i cyklon bez zmian (`LookApi.cyclone.set({ eye: 0 })` dawało `NaN`
  w deszczu); pasmo deszczu bez dzielenia przez zero (#319).
- **Zniszczenia w scenie** (`js/scene/destruct.js`): części budynku mają skalę i wysokość obiektu sceny, jak model
  prefabrykatu (`scaleHouse` w HouseKit, `addHouse({ y })`; wcześniej skok przy pierwszym uszkodzeniu, #314, #315).
- **Tory**: `pathTrack`, `buildPathTrack` i `buildTrack` sprawdzają krok, punkty, długość szyny i szczelinę — zły
  argument to opisowy błąd zamiast pętli bez końca (#310–#312); `createSim({ power: 0 })` to naprawdę 0 (#313).
- **Zasoby** (`js/scene/assets.js`): rodzaj i nazwa tylko jako własne klucze — nazwa `__proto__` i rodzaj `constructor`
  odrzucone (wcześniej „zapisane”, a nic nie zapisano, #258); zapisane tło miejsca z warstwą `null` nie przerywa startu
  dźwięku gry (#316).
- **Puszka** (JunkKit 1.0.1): wyłączony cień otworu wlewu zostaje w scenie — prefabrykat i instancje czytają
  `userData.castShadow` (#288). **Strona gry**: starsze wczytanie sceny nie nadpisuje karty nowszego (#253).
  **Odtwarzanie dziennika API**: paczka atomowa z poleceniem gry lub widoku, cofnięta w zapisie, jest pomijana w całości
  (#263).

## Program 0.171.5 — 2026-12-11 (poprawki narzędzi: kontrola jakości, ścieżki, serwery)

- **Kontrola jakości** (`tools/quality.mjs`, `tools/quality/`): nieznany tryb w `--modes` i `--jobs` inne niż liczba
  całkowita ≥ 1 to INCOMPLETE (wcześniej literówka uruchamiała inną kontrolę, a `--jobs=0` — żadnej, z PASS; #276,
  #280); każda strona × tryb musi mieć przebieg albo jawny powód pominięcia (`browser/not-run`); `mutate` bez zapisu
  z czystego przebiegu — pominięte z powodem, bez otwartego kontekstu (#277); nieotwarta strona w próbie API —
  `api/open-failed` zamiast „ok” (#278); utracony kontekst strony w trakcie próby — `api/context-lost` (#281);
  historia z `items: null` lub tablicą — pusta historia zamiast wyjątku (#279); reguła `assets/save-result` widzi
  `await saveAsset(…);` bez użycia wyniku (#275).
- **Sprawdzanie ścieżek** (`tools/paths.mjs`): ładowane pliki (`src`, `href`, `import`, `url()`) tylko względem pliku,
  jak w przeglądarce — `labs/x.html` z `src="js/…"` to błąd, mimo że `js/…` jest w korzeniu (#284).
- **Serwery narzędzi** (`tools/shared/headless.mjs`, `tools/wiki/build.mjs`): wspólne `fileFor` — zły zapis `%`
  w adresie to 400 zamiast padnięcia procesu (#283), ścieżka poza repozytorium (także katalog-siostra o nazwie
  zaczynającej się jak repozytorium) — 404 (#294).

## Program 0.171.4 · edytor 0.80.1 — 2026-12-11 (poprawki: API sceny, reguła „co n s”)

- **API sceny sprawdza typy zamiast je zamieniać** (`js/scene/api.js`): liczby tylko jako liczby JSON — `null`, `""`,
  `true`, `"12"` w `pos`, `rot`, `scale`, `soundRange`, `orbit.period`, `fov`, polach efektu to `bad-type` (wcześniej
  np. `pos: [null, "", true]` stawało jako `[0, 0, 1]`, #264); `check` — `budget` tylko `{ tris, draws }` liczbami ≥ 0
  (zły próg ukrywał przekroczenie, #265); `rules` — `set` innego typu niż obiekt lub `null` to `bad-type` (`"oops"`
  kasował reguły, #266).
- **Jedno polecenie — jeden wariant**: nowy kod `conflict` — `ui` z kilkoma akcjami (#269), `rule` z kilkoma z `add`,
  `remove`, `set` (#271), `set` z `prefab` i `materials` naraz (gniazda zna dopiero zbudowany nowy model; wcześniej
  sprawdzane gniazdami starego, #267). `ui` z `close` nieznanego okna — `unknown-choice` (#268).
- **`effect` wymaga pól swojego rodzaju** (`FX_KINDS.needs`, także zapisany efekt): wybuch bez `at` lub `radius`,
  błyskawica bez `path` — `missing` (wcześniej sukces i efekt w początku układu, #270).
- **Próba `dry` + `atomic` z błędem** zwraca `rolledBack: true` i puste `changes` — tak jak paczka atomowa naprawdę
  (wcześniej zmiany sprzed błędu, #262).
- **Reguła „co n s” krótsza niż klatka** (`js/scene/rules.js`): tyle uruchomień, ile okresów minęło (najwyżej 10 na
  klatkę), reszta zaległości przepada — `every: 0.01` daje 100 uruchomień na sekundę gry, nie jedno na klatkę z rosnącą
  zaległością (#273).

## Program 0.171.3 — 2026-12-11 (poprawki: zwalnianie pamięci karty graficznej)

- **EffectKit** (`js/render/effects/`): przebudowa zestawu efektów (zmiana ustawień w laboratorium efektów, `clear`)
  zwalnia zasoby własne zestawów — tekstury poświaty strzałów i kul, wspólne geometrie i materiały strzałów i kul,
  kulę fal skanu, tekstury wiązek, cel renderowania i przebieg soczewki czarnej dziury (nowe `dispose()` w `Shots`,
  `Orbs`, `BlackHoles`, `ScanWaves`, zestawie roju). Zmierzone w laboratorium efektów: 10 przebudów z grającymi
  efektami — wcześniej +71 tekstur i +42 geometrie, teraz bez przyrostu (zgłoszenia GPT #246–249).
- **LiquidKit** (`js/render/fluid/liquid.js`): `disposeLiquid(root)` i `jet.dispose()` — geometrie, materiały i tekstury
  z przesuwem (wypadają z `tickLiquids`); Warsztat zwalnia dyszę, którą usunięto (#250).
- **Pixel Studio** (`js/render/pixel/render3d.js`): model zbudowany do renderu 3D jest zwalniany po renderze (#251).
- **SkyKit** (`skyEnvironment`): kula nieba do mapy odbić zwalniana po każdym odświeżeniu (#252).
- **ForestKit**: `dispose()` zwalnia też płaszczyznę impostorów i materiały gatunków (#254, #255).
- **Modele**: `dispose()` pojazdów RoadKit (Polonez, Urbino, Abrams, śmieciarka), tramwaju Swing i broni (Beryl,
  bomba) zwalnia geometrie i materiały przez wspólne `disposeObject` (`js/render/dispose.js`; tekstury z pamięci
  podręcznej kitów zostają) (#256, #257, #308).

## Program 0.171.2 — 2026-12-11 (poprawki: pętla reguł, sterty złomowiska)

- **Pętla reguł gry nie przepełnia stosu** (`js/scene/rules.js`): skutki wyzwalają reguły od razu, więc np. dwie reguły
  startowe włączające się nawzajem (`enable`) kończyły klatkę błędem „Maximum call stack size exceeded”. Teraz najwyżej
  200 uruchomień reguł w jednej klatce, potem ostrzeżenie w dzienniku (raz na grę) z nazwami reguł z pętli
  (zgłoszenie GPT #135).
- **Generator stert złomowiska** (`tools/junkyard-piles.mjs`): zderzacze platformy, ogrodzenia i punktu skupu stoją
  tam, gdzie w scenie (macierz świata grupy liczona przed zderzaczami; wcześniej wszystkie w początku układu, #304).
  Sterty przebudowane — zmienia się położenie jednej opony.

## Program 0.171.1 · atomy 0.2.1 — 2026-12-11 (poprawki: zapis gry, nuklidy)

- **Zapis gry nie zmienia prototypów** (`js/scene/save.js`, `assignInto`): klucze `__proto__`, `constructor`, `prototype`
  z pliku zapisu są pomijane. Wcześniej `"__proto__": { … }` w stanie zachowania dopisywał pola do `Object.prototype` —
  wszystkim obiektom programu (zgłoszenie GPT #260).
- **Nuklidy NUBASE2020** (`tools/atoms/build-nuclides.mjs`, dane przebudowane): udziały w zapisie wykładniczym czytane
  w całości — U-238 rozszczepiał się samorzutnie w 5,44 % rozpadów zamiast 5,44·10⁻⁵ % (85 nuklidów z poprawionymi
  udziałami, #301); `EC+B+` (Tl-204) to tryb β⁺ (#291).
- **Łańcuchy rozpadów** (`js/behaviors/nuclear/`): β z opóźnioną cząstką (B-n, B-2n, B-A, B+p, B+SF, …) jest częścią
  udziału β, nie osobną gałęzią — nowe `decayBranches` (Li-11: czysty β⁻ 6 % zamiast 52 %, główny tryb B-n, #292);
  `DECAY` zna wszystkie tryby z danych, z rozpadem klastrowym (¹⁴C … ³⁴Si; wcześniej znikały z losowania, #303);
  swobodny neutron rozpada się na proton (#307).

## Program 0.171.0 · mechanika 1.5.0 — 2026-12-10 (radio lampowe)

- **Radio lampowe z lat 50.** w laboratorium mechaniki (Przedmioty → Elektronika i sprzęt → Audio): model
  `js/models/mech/audio/tube-radio.js` — orzechowa skrzynka (MatKit), głośnik za materiałem w mosiężnej ramce,
  podświetlana skala z nazwami i wskazówką, magiczne oko, gałki głośności z wyłącznikiem i strojenia, klawisze zakresów;
  sterowanie myszą na modelu. Gra przez nowy odtwarzacz `js/audio/radio.js` (mikser silnika, szyna muzyki): stacje
  internetowe z listy (UKF), nastroje i piosenki MusicKit (ŚF, KF), pliki z dysku (GRAM. — wybór w Ustawieniach, tylko
  w tej karcie) i muzykę zapisaną w laboratorium muzyki (ZAP.). Stacja bez zgody CORS gra wprost z elementu audio.
  CSP laboratorium mechaniki: `media-src 'self' blob:` i hosty stacji. Laboratorium mechaniki: przedmiot może mieć
  własne kontrolki w Ustawieniach (`controls(el)`) i milknąć przy wyjściu (`leave()`).

## Program 0.170.0 · mechanika 1.4.0 · pojazdy (ląd) 1.29.0 · edytor 0.80.0 — 2026-12-10 (części pojazdów, panel Części, moduł świateł)

- **Części pojazdów w laboratorium mechaniki** (Przedmioty): kategoria „Części pojazdów → Koła i opony” — koło ciężarowe
  (rozmiar opony z oznaczenia, np. 315/80 R22.5, pojedyncze albo bliźniacze, 8 lub 10 nakrętek) i siłownik teleskopowy
  w grupie Siłowniki (stopnie, promień, długość złożonego, wysuw). Jeden przepis z parametrami (`js/models/mech/vehicle-parts.js`
  → `truckWheel`, `teleRam`, nowe `tyreSize` w `road/geom.js`) — te same funkcje budują śmieciarkę i autobus, bez kopii.
  „Do sceny” zapisuje ustawienia pod nazwą (nowy zasób „mechpart”); prefabrykaty sceny `mech/truck-wheel`, `mech/tele-ram`.
  Rozkład stopni teleskopu wspólny ze skryptem „siłownik” (`layStages`, `js/scripts/piston.js`).
- **Panel Części** (`ui/shell/parts.js`): przełącznik Konsola | Skrypty | Części — z czego zbudowany jest obiekt: części
  ze wspólnych przepisów i materiały MatKit, każde z laboratorium, z którego pochodzi (link), plikiem przepisu i liczbą
  sztuk. Laboratorium pojazdów (ląd) i edytor sceny (zaznaczony obiekt; `world.rootOf`). Przepisy: `js/models/shared/recipes.js`;
  materiały MatKit RoadKit mają nazwy (lakier zabudowy, lakier kabiny, blacha trudnościeralna, czarna farba podwozia, płyta stalowa).
- **Wspólny moduł świateł RoadKit** (`js/models/road/lights.js`): snop reflektorów, szperacz, lampa robocza, światło
  wnętrza z jednakowymi parametrami; śmieciarka bierze je z danych (`LIGHTS`), Polonez, Urbino i Abrams — z `roadLight`.

## Program 0.169.1 · pojazdy (ląd) 1.28.1 — 2026-12-07 (wnętrze kabiny śmieciarki)

- Śmieciarka: kabina pusta w środku, szyby przezroczyste (wspólne szkło RoadKit). Skorupa ze ścian 6 cm na zewnątrz
  zarysu (przód, dach, tył, podłoga — z otworem na szybę przednią, słupki A) i boków z otworami okien; w środku wykładzina,
  tunel silnika (przykrywa ramę), deska rozdzielcza z osłoną zegarów, kierownica ciężarówki z kolumną, fotele kierowcy
  i pasażera z zagłówkami, siedzisko na tunelu, okładzina ściany tylnej, podsufitka, boczki drzwi. 52 → 57 tys. trójkątów
  (wersja daleka 16 tys.). Szyba przyciemniana `tinted` usunięta (nie ma już użytkownika); `sideExtrude` przyjmuje otwory.

## Program 0.169.0 · pojazdy (ląd) 1.28.0 — 2026-12-07 (porządki w śmieciarce: dane, wspólne części, MatKit, dźwięk)

- **Dane techniczne osobno**: `js/models/road/trucks/garbage/data.js` — opis, układ (osie, zawias, siłowniki, płyta, masy,
  środki mas), skrypty, bryły zderzeń i punkty oparcia; bez geometrii i importów. Plik modelu to kształt i części.
- **Wspólne części RoadKit** (`geom.js`): `truckWheel` — koło ciężarowe pojedyncze albo bliźniacze z piastą i nakrętkami
  (śmieciarka i autobus Urbino — był przepisany w obu), `teleRam` — siłownik teleskopowy, `bodySection` + `tubeZ` — przekrój
  skrzyni zabudowy; `materials.js`: pas ostrzegawczy `stripeMap`, szyba przyciemniana `tinted`. Geometria śmieciarki
  i autobusu bez zmian (te same trójkąty i strefy trafień).
- **Materiały z MatKit** (`ROAD_MATKIT`, `roadMatkit`): lakier zabudowy i kabiny (lekkie zużycie, rysy, brud), blacha
  trudnościeralna wnętrza skrzyni, rama i podwozie, płyta wypychająca; UV w metrach. Gniazda w `kit.materials` — pole
  `materials` obiektu w scenie podmienia je; zmiana koloru (`setPaint`) bierze materiał MatKit w nowym kolorze. Chrom
  tłoczysk i szyby — wspólne RoadKit.
- **Dźwięk jako skrypt**: nowy skrypt „dźwięk ruchu” (`js/scripts/sound-motion.js`, panel Skrypty → Inne) — zdarzenia
  `<nazwa>-open`, `-close`, `-opened`, `-shut` z kanału i położenia części; hydraulika śmieciarki przy Wywrocie idzie
  przez niego (zamiast kodu w `update()` modelu). `attachScripts` przyjmuje kanał dźwięku modelu (`sound`).
- **Jedna nazwa modelu**: „Śmieciarka” / „Refuse truck” wszędzie (`info.name`, korzeń modelu, zachowanie, Transformator,
  lista pojazdów); podwozie 6×4 i zabudowa wywrotna — w opisie. Tryb laboratorium i Klawiszologia: „Śmieciarka · wysyp
  na skarpie”; fizyka w panelu Skrypty: „Fizyka śmieciarki”; wysypisko: „kolejka śmieciarek”.
- Doktor: wzorzec śmieciarki — 31 materiałów (wspólny chrom i blacha wnętrza); dwa wsporniki odsunięte od płaszczyzn
  sąsiednich części (z teksturą MatKit migałyby).

## Transformator 1.4.1 — 2026-12-07

- Pojazd RoadKit: punkty oparcia podwozia o grunt z danych modelu (`kit.groundPoints`) jako żółte znaczniki 14 cm —
  osobna warstwa „ground point” obok brył zderzeń; po najechaniu nazwa, część i wysokość nad gruntem; liczba w oknie
  hitboxów i na pasku.

## Program 0.168.1 — 2026-12-07 (punkty oparcia podwozia w danych modelu)

- Śmieciarka: punkty, którymi podwozie opiera się o grunt na krawędzi skarpy (przód pod kabiną, belka tylna, osłony
  boczne), są danymi modelu — `GROUND_POINTS` / `kit.groundPoints` (nazwa, część `nadwozie`, `[x, y, z]`). Wywrotka
  (`land/tipper.js`) je czyta i sprawdza (zła część albo liczba — błąd z opisem); liczb w fizyce już nie ma. Wysyp bez
  zmian (38 z 40 przedmiotów ze skarpy, te same naciski osi).

## Program 0.168.0 · Transformator 1.4.0 · edytor 0.79.0 — 2026-12-07 (hitboxy w danych modelu, LOD dla RoadKit)

- **Transformator uogólniony**: część ogólna wydzielona do `js/models/shared/transform.js` (hitboxy z części w kratce,
  w układzie ruchomej części; szukanie i promień na hitboxach; sklejanie po materiale; uszkodzenia w shaderze; kopia
  daleka). Okręty zostają przy swoich przedziałach kadłuba i działach (`js/models/ships-sea/transform.js`) — ORP
  Błyskawica wychodzi identycznie (458 hitboxów, te same poziomy). Nowy Transformator RoadKit
  (`js/models/road/transform.js`); laboratorium Transformatora ma na pasku wybór modelu: Błyskawica albo pojazd RoadKit
  (LOD0 i LOD1, bryły zderzeń, strefy trafień z części, test kolumny pojazdów od 15 do 600 m).
- **Bryły zderzeń jako dane modelu** (`js/models/shared/colliders.js`, format zderzaczy złomowiska + `part`, `where`,
  `name`): śmieciarka ma listę `COLLIDERS` (skrzynia, klapa, płyta, kabina, podłużnice, zbiorniki, belka, koła — każda
  w układzie swojej części), wywrotka (`land/tipper.js`) tylko ją czyta — liczb w fizyce już nie ma. Wysyp bez zmian
  (38 z 40 przedmiotów ze skarpy).
- **LOD pojazdów RoadKit w scenie**: kopia daleka z modelu bliskiego (prefabrykat `far`): bez kawałków poniżej 25 cm,
  geometria uproszczona w kratce 6 cm, materiały wspólne (lampy, koguty, lakier), co klatkę przejmuje ustawienie części
  (jazda, wywrót, klapa, koła, siłowniki) — więc działa też, gdy pojazdem rusza zachowanie. Śmieciarka: 52 tys. → 15,6 tys.
  trójkątów; Polonez 48 → 10 tys., Abrams 72 → 20 tys., Urbino 81 → 18 tys.
- Upraszczanie geometrii (`js/render/simplify.js`): pamięć podręczna osobno dla każdej gęstości kratki.

## Program 0.167.2 · pojazdy (ląd) 1.27.1 · edytor 0.78.1 — 2026-12-07 (biblioteka w panelu Skrypty)

- Panel Skrypty: biblioteka oddzielona od skryptów obiektu (przerywana linia, nagłówek „Biblioteka — wszystkie skrypty
  silnika, nie tego obiektu”, przygaszone kafelki), domyślnie zwinięta (▸ / ▾, zapamiętane w przeglądarce); w bibliotece
  tylko skrypty ogólne — fizyka jednego rodzaju modelu (wywrotka) pokazuje się dopiero przy obiekcie, który ją ma
  (`LIBRARY` w `js/scripts/registry.js`).

## Program 0.167.1 — 2026-12-07 (cienie: ostrzeżenie X3595)

- Cienie słońca (`js/render/shadows.js`): odczyty mapy cieni w pętlach (PCSS — szukanie zasłaniaczy i półcień,
  cień ostry) z jawnym poziomem 0 (`textureLod`). Chrome na Windows (ANGLE, Direct3D) ostrzegał w konsoli „X3595:
  gradient instruction used in a loop with varying iteration”; mapa cieni nie ma mipmap, więc obraz bez zmian.

## Program 0.167.0 · pojazdy (ląd) 1.27.0 · edytor 0.78.0 — 2026-12-07 (skrypty modeli, pilot: śmieciarka)

- **Skrypty** (`js/scripts/`, opis `docs/scripts/README.md`): małe pliki wielokrotnego użytku przypinane do części
  modelu — animacje (zawias, przesuw, siłownik, koła i resory), światła (lampy, kogut), inne (sekwencja); model to
  kształt, części i dane (`SCRIPTS`), `kit.scripts` z kanałami. Fizyka zostaje w zachowaniach: ustawia kanały, wyłącza
  skrypty, które zastępuje, i dopisuje się do obiektu.
- **Śmieciarka wywrotna** na skryptach (pilot): 11 skryptów zamiast animacji wpisanej w model; wywrotka (fizyka)
  dopisuje trzy wpisy — wywrotka, jazda, bryły sztywne — z wartościami na żywo. Kształt bez zmian (doktor modeli),
  wysyp w laboratorium i w scenie z tym samym wynikiem.
- **Panel Skrypty** na dole: w oknie konsoli przełącznik **Konsola | Skrypty** (w edytorze **Konsola | API | Skrypty**)
  — kafelki w grupach (animacje, światła, fizyka, inne), szczegóły z plikiem, częściami i wartościami, biblioteka.
  Laboratorium pojazdów (ląd) pokazuje skrypty wybranego pojazdu, edytor sceny — zaznaczonego obiektu. Pierwsza karta
  konsoli nazywa się teraz „Konsola” (dawniej „Dziennik”), a przy kartach tytułem okna są zakładki.

## Program 0.166.2 · edytor 0.77.2 — 2026-12-07 (wysypisko w grze)

- Poprawka: zachowania „wywrotka” i „wysypisko” (`js/scene/dumpsite.js`) nie zerowały uchwytu modelu w świecie gry —
  pozycja śmieciarki liczyła się podwójnie: po starcie odjeżdżały w bok od nasypu, a ładunek spadał tam, gdzie stały.

## Program 0.166.1 · edytor 0.77.1 — 2026-12-07 (karta ładowania)

- Karta ładowania (`ui/shell/loader.css`, wszystkie strony): długi tytuł albo etap zalewał ekran — karta ma teraz
  najwyżej 520 px szerokości (i nie więcej niż ekran), a tytuł i etap najwyżej dwie linie.
- Edytor: przy budowaniu wielu obiektów tytuł pokazuje dwie nazwy i „i N innych” zamiast nazw wszystkich (scena
  „Wysypisko na skarpie” ma ich 446).

## Program 0.166.0 · pojazdy (ląd) 1.26.0 · budowle 1.8.0 · edytor 0.77.0 — 2026-12-07 (śmieciarka wywrotna i wysypisko)

- **Śmieciarka wywrotna 6×4** (RoadKit, `js/models/road/trucks/garbage.js`): podwozie trzyosiowe, kabina dzienna,
  zabudowa tylnozasypowa podnoszona teleskopowym siłownikiem (wywrót do 50° na zawiasie na końcu ramy), klapa tylna
  na dwóch siłownikach, **płyta wypychająca** w skrzyni (dopycha to, co nie zsunie się samo), koguty, lampy, koła
  385/65 i 315/80 R22.5. W zwykłej liście laboratorium pojazdów „Wywrót” robi klapę → skrzynię → płytę.
- **Zachowanie „wywrotka”** (`js/behaviors/land/tipper.js`, ląd): jazda siłami, zawieszenie na 6 resorach na nierównym
  gruncie (rampa, skarpa — podwozie kładzie się wzdłuż zbocza z sił sprężyn, nacisk przechodzi między osiami),
  hydraulika z wydatku pompy, siła i ciśnienie siłownika z momentu ciężaru wokół zawiasu (zawór przelewowy 200 bar),
  płyta do 250 kN, zawartość skrzyni jako bryły świata przedmiotów; ładunek w zamkniętej skrzyni przy spokojnej jeździe
  jedzie z nią jako jedno ciało (ciężar na resory), stojący pojazd bez uderzeń śpi.
- Laboratorium pojazdów (ląd): tryb **„Śmieciarka · wysyp na skarpie”** — plac z rampą na 3 m i skarpą ≈ 54°,
  skrzynia pełna śmieci złomowiska, przyciski i klawisze (↑ / ↓ skrzynia, R / F klapa, E / Q płyta), odczyty.
- **Nasyp z rampą i skarpą** (StructKit, `js/models/structures/earthworks/embankment.js`; laboratorium budowli,
  prefabrykat `structures/embankment`): model daje grunt (`kit.ground`) — w grze grunt sceny to teren i takie modele
  (`js/engine/play.js`), więc koła, przedmioty i chodzenie czują nasyp.
- Zachowanie **„wysypisko”** (`js/scene/dumpsite.js`) i gotowa scena **„Wysypisko na skarpie”**: pięć pełnych
  śmieciarek (opony, kartony, makulatura, garnki, puszki, beczki) po kolei cofa na skarpę 3 m, wysypuje, dopycha płytą
  i odjeżdża; kierowca prowadzi po torze tymi samymi siłami co gracz (pościg za punktem); kamera z boku skarpy.
  Śmieciarka w scenie sama — zachowanie „wywrotka” sterowane przez gracza.
- Poprawki silnika: **jazda wstecz** (`land/drive.js`) — siła boczna opon miała odwrócony znak (poślizg narastał);
  **hamulec** trzyma jak tarcie (pojazd nie pełznie przy zerowej prędkości); **świat przedmiotów** (`land/items.js`) —
  grunt z wysokością i nachyleniem pod każdym wierzchołkiem (przedmioty staczają się po zboczach), szybsze wykrywanie
  zderzeń (oś zamiatania wzdłuż rozrzutu, pamięć osi rozdzielającej pary, bez par dwóch śpiących, wczesne odrzucenie
  daleko od brył ruchomych) — ok. 2,5× szybciej przy tym samym wyniku. Lekarz sceny: przedmiot w przestrzeni ładunkowej
  modelu (`kit.cargo`) to ładunek, nie zderzenie.

## Program 0.165.1 · materiały budowlane 0.3.9 — 2026-12-07 (mur znów się układa)

- Poprawka: sprawdzanie elementów muru (`elementOk`, `js/models/building/builder.js`) odrzucało każdą cegłę — format
  cegły jest liczbą (1, ¾, ½, ¼), a sprawdzenie wymagało tekstu. Puste były prefabrykaty sceny `building/masonry`
  i `building/site` oraz zapisane mury; błąd z poprawek z 2026-12-04.

## Wiki 0.1.1 — 2026-12-06 (miniatury)

- Miniatury: wysokie modele (wieżowce, maszty, ludzie) mieszczą się w kadrze w pionie; pogoda — niebo z horyzontem,
  słabiej naświetlone (widać chmury); woda — ze słońcem za kamerą (barwa wody zamiast odblasku); powierzchnie ciała
  z sierścią — kula wyśrodkowana (kadr na kulę, nie na włosy); brakujący zrzut laboratorium języka.
- Wąski ekran: pole wyszukiwania na pasku narzędzi nie zwija się do zera.

## Program 0.165.0 · wiki 0.1.0 — 2026-12-06 (wiki projektu)

- **Wiki GameLaboratory** (`wiki/index.html`) — kafelek na stronie startowej (nowa kategoria Wiki) i link w menu
  Pomoc. Ok. 450 artykułów w 15 kategoriach: technologie, laboratoria, narzędzia, sceny, modele (wszystkie
  prefabrykaty sceny), materiały, powierzchnie ciała, filtry kamery, pogoda i pory dnia, woda, biomy, efekty,
  zachowania, dźwięki, kity. Każdy artykuł: miniatura (zrzut z silnika), opis po angielsku i po polsku, dane,
  laboratorium, w którym to znajdziesz (z przyciskiem „Otwórz w laboratorium”), powiązania w obie strony;
  wyszukiwanie, losowy artykuł. 24 artykuły o technologiach pisane prostymi słowami z porównaniami, z nazwami
  fachowymi obok.
- Wiki buduje się z silnika: `node tools/wiki/build.mjs` (`tools/wiki/` — zbieranie z rejestrów, teksty, miniatury
  w potoku kamery gry na scenie bazowej; `docs/tools/wiki.md`), miniatury `assets/wiki/` (WebP 320 × 200).
- Pasek menu rozpoznaje stronę w folderze `wiki/` (nazwa bez słowa „laboratorium”).

## Program 0.164.0 · powierzchnia ciała 0.1.0 — 2026-12-06 (laboratorium powierzchni ciała)

- **Nowe laboratorium powierzchni ciała** (`labs/skin.html`, kategoria Życie) i zestaw **SkinKit**
  (`js/render/skin/skinkit.js`): czym pokryte są istoty, generowane z krótkiego opisu, bez szwów, na bryłach wielkości
  części ciała (kula jak głowa, kapsuła jak kończyna, węzeł, płyta) w scenie bazowej.
  - **Skóra**: pory, krótkie zmarszczki, piegi, rumieniec, połysk sebum, czerwone przeświecanie cienkiej skóry pod
    światło.
  - **Sierść**: **prawdziwe włosy** (każdy włos osobno — zwężająca się wstęga od nasady, do 220 000 na bryłę, zgięta
    ciężarem i wiatrem) albo szybsze warstwy; pręgi, cętki, rozety, łaty, ciemniejszy podszerstek; z daleka mniej włosów.
  - **Pióra**: rzędy dachówkowo (koniuszek leży na nasadach niższego rzędu), stosina, promienie; prążki, obrzeżenie,
    kropki, pawie oczko; tęczowanie.
  - **Łuski**: gada, ryby, smoka; kil; pasy, plamy (pyton), romby — każda łuska jednej barwy.
  - **Relief (3D) albo płaska (jak cegły)** dla skóry, piór i łusek: parallax occlusion mapping — łuski i pióra wyglądają
    wypukło i zasłaniają się pod kątem.
  - **Mokra / sucha** (każdy rodzaj): ciemniej, gładziej, błyszcząca warstwa wody; mokra sierść skleja się w pasma.
  - **Rany i krew** (każdy rodzaj, jak zużycie materiałów): cięcia z mokrym, ciemnoczerwonym wnętrzem i obrzękniętym
    brzegiem, ślady pazurów; w sierści bez włosów, na łuskach i piórach odsłonięte ciało; rozbryzgi, krople i zacieki
    w dół, także z ran; krew świeża (błyszcząca) albo zaschnięta (brunatna, matowa). Rozłożone raz na całe ciało
    (nakładka w UV bryły, prawdziwe wymiary), nie powtarzane z kafelkiem tekstury.
  - **Bezwładność sierści**: obrót bryły i kierunek ciężaru przez tłumioną sprężynę — włosy zostają w tyle, gdy bryła
    rusza, dobijają, gdy staje, odchylają się na zewnątrz przy szybkim obrocie; w laboratorium prawy przycisk albo
    Shift + przeciąganie kręci bryłą z rozpędem.
  - 14 gotowych wzorów, okna Powierzchnia, Mapy (PNG), JSON, Światło (słońce, wiatr); dla AI `SkinApi`.

## Program 0.163.0 · budowle 1.7.8 · rośliny 1.12.4 — 2026-12-06 (budowle i rośliny na wspólnej scenie bazowej)

- Scena bazowa laboratoriów (`js/labs/shared/stage.js`): **płycizny z wysokości modelu** bez rysowania terenu
  (`setShore({ heightAt, bounds, depth })` — morze czyta wysokości budowli: płycizny, przybój, spokojniejsza woda za
  falochronem); powierzchnia **`'ground'`** — płaski grunt także przy terenie (teren, roślinność i skały czekają
  schowane); **wiatr roślin z laboratorium** `setVegetationWind(m/s, kierunek°)`; morze widoczne spod wody
  (`seaBothSides`); kopuła nieba `stage.sky`.
- Roślinność (`js/models/plants/vegetation.js`): zmiana samych `lod`, `impostors`, `season` w miejscu (bez nowego
  rozmieszczenia); liczby roślin według gatunku (`counts.species`).
- Laboratorium budowli 1.7.8 stoi na wspólnej scenie bazowej zamiast własnego nieba, świateł, mgły i morza: płycizny
  i przybój przy nabrzeżu i falochronie przez `setShore`, cienie kaskadowe sceny, mętna woda pod powierzchnią jak
  dotąd; złomowisko na płaskim gruncie sceny (barwa gruntu wspólnej sceny).
- Laboratorium roślin 1.12.4 stoi na wspólnej scenie bazowej: Okaz na płaskim gruncie sceny, Krajobraz to teren
  i roślinność sceny (`setWorld`, `setVegetation` z polami zasobu „vegetation”) — to samo, co pokaże scena z tym
  zasobem (rozmieszczenie drzew z ziarna zasobu, więc inne niż dotąd); gęstość i trawa przebudowują tylko rośliny, nie
  teren; pora roku, odległość pełnych modeli i impostory — w miejscu.

## Program 0.162.1 — 2026-12-05 (przybliżenie ekranu: szary ekran)

- Przybliżenie ekranu (`js/render/video/screen-focus.js`): kamera staje ok. 26 cm przed ekranem małego monitora, a bliska
  płaszczyzna kamery gracza to 30 cm — ekran był obcięty i widać było tylko szare wnętrze obudowy. Na czas przybliżenia
  bliska płaszczyzna schodzi przed ekran (¼ odległości), po powrocie wraca poprzednia.

## Program 0.162.0 · laboratorium atomowe 0.2.0 · wnętrza 0.3.0 — 2026-12-05 (błysk w komorze tarczy)

- AccelKit — komora tarczy: **błysk przy strzale** — rozżarzony punkt tarczy, poświata w komorze, iskry, okna świecą
  (miękka plamka za szkłem i poświata przed nim), światło wychodzi na salę; słaba poświata, gdy wiązka trafia w tarczę.
  Linia wiązki: `flash(siła, czas)`, `beam(on)`. Okna komory bez szkła z załamaniem (przezroczyste — inaczej błysku
  w środku nie widać).
- Laboratorium wnętrz 0.3.0: przycisk Strzał w tarczę (laboratorium akceleratora), `InteriorsApi.flash(siła)`.
- Laboratorium atomowe 0.2.0: strzał w widoku linii wiązki błyska w komorze tarczy (siła z liczby reakcji).

## Program 0.161.0 · laboratorium atomowe 0.1.0 · wnętrza 0.2.0 · mechanika 1.3.11 · efekty dźwiękowe 1.3.9 · edytor 0.76.0 — 2026-12-05 (atomy, akcelerator, laboratorium pod ziemią)

Pod grę Satisfactoria Mechanica (FPS w podziemnym laboratorium akceleratora, osobne repozytorium) — wszystko, co się
dało, w silniku i w laboratoriach.

### Nowe laboratorium: atomowe (`labs/atoms.html`, `docs/labs/atoms.md`)
- Prawdziwa tablica Mendelejewa (118 pierwiastków, EN i PL; AtomKit `js/models/atoms/`), karta pierwiastka, izotopy,
  model atomu (jądro z protonów i neutronów, elektrony na powłokach albo chmura), mapa 3300 nuklidów w barwach rozpadu,
  łańcuchy rozpadów.
- Akcelerator: tarcza, wiązka (protony, neutrony, elektrony, jony), energia, prąd, czas → oczekiwane i wylosowane liczby
  jąder; jedno zderzenie krok po kroku. Widok Akcelerator: linia wiązki AccelKit albo jej części. `AtomsApi`.

### Fizyka jądrowa (`js/behaviors/nuclear/`, `docs/behaviors/nuclear.md`)
- Dane NUBASE2020 / AME2020 (`data/nuclides/`, skrypt `tools/atoms/build-nuclides.mjs`, licencja CC BY 3.0): masy, czasy
  połowicznego rozpadu, rodzaje rozpadu, rok odkrycia.
- Reakcje: kinematyka, bariera Coulomba (Bass), fuzja (Wong), quasi-rozszczepienie, jądro złożone z Q z mas, stygnięcie
  modelem statystycznym (n, p, d, t, ³He, α, rozszczepienie z barierą powłokową, γ), fotojądrowe od elektronów,
  fragmenty rozszczepienia, rozpady. Liczby zgodne z doświadczeniem co do rzędu wielkości (⁴⁸Ca + ²⁴⁹Cf → oganeson).
- Stałe jądrowe w `js/core/units.js` (`NUCLEAR`).

### Modele
- AccelKit (`js/models/accelerator/`, `docs/models/accelerator.md`): rury z kołnierzami CF i pierścieniami śrub,
  mieszki, kwadrupole, dipole, korektory, zbiorniki w.cz. z falowodem, źródło jonów na platformie WN, zawory, pompy,
  próżniomierze, komora tarczy z kołem tarcz, detektor germanowy z dewarem, puszka Faradaya, podpory; linia z listy.
- Monitor kineskopowy CRT (VideoKit `js/models/mech/video/crt.js`) i ekran CRT (`js/render/video/crt.js`): luminofor,
  linie skanowania, poświata, powidok; **rozmagnesowanie kineskopu** przy włączeniu (jak w ProtoPort: drgania, kanały
  RGB, plamy) z dźwiękiem — nowy dźwięk SfxKit `degauss`. Przybliżenie ekranu kliknięciem: `js/render/video/screen-focus.js`.
- Wnętrza: podziemne laboratorium akceleratora (`js/models/interiors/accelerator-lab.js`, części `industrial.js`) — sala
  z biurkami konsoli i monitorami, szafami z przyrządami, końcem linii wiązki; sklepiony tunel z linią wiązki, korytkami
  kabli i rurami; korytarz wykuty w skale (CaveKit `js/models/caves/hewn.js`).
- Rysowanie tablicy Mendelejewa i mapy nuklidów na płótnie (`js/render/atoms/table.js`).

### Laboratoria
- Wnętrza 0.2.0: wybór modelu (pokój z kafelkami, laboratorium akceleratora), widoki, monitory: klik — przybliżenie,
  wyłącznik — zasilanie z rozmagnesowaniem; `InteriorsApi.model`, `monitors`, `power`, `degauss`, `zoom`.
- Mechanika 1.3.11: monitor kineskopowy w przedmiotach (przekątna, luminofor, obudowa).
- Efekty dźwiękowe 1.3.9: rozmagnesowanie kineskopu.

### Silnik i scena
- Chodzenie: bryły zderzeń modelu (`userData.colliders`, warstwa `COLLIDE_LAYER` — `js/core/layers.js`) zamiast
  szczegółowych siatek (duże wnętrza bez kilkumilisekundowych promieni).
- Gra bez edytora (`js/engine/game.js`): `game.hold(on)` (wstrzymanie przez stronę gry), `game.kit(id)` (dane
  zbudowanego modelu), opcja `onFrame` (własna kamera przed obrazem); `world.kitOf(id)`.
- Prefabrykaty `interiors/accelerator-lab`, `mech/accelerator-line`, `mech/crt-monitor`; edytor 0.76.0 — gotowa scena
  „Laboratorium akceleratora”.

## Program 0.160.0 · edytor 0.75.1 · strona gry 0.5.1 — 2026-12-04 (przegląd GPT: poprawki i doktor kodu)

Przegląd GPT z 2026-12-04 (`AI_COLLABORATION.md`, „Świeży przegląd po poprawkach”, punkty 1–42) sprawdzony w kodzie
i w przeglądarce; potwierdzone błędy poprawione, rodziny, które wracają, dostały reguły i próby w kontroli jakości
(jednorazowe — nie).

### Kontrola jakości (`tools/quality.mjs`, `docs/tools/quality.md`)
- **Próby API** (tryb `api`, `tools/quality/probe.mjs`): każda metoda okien `…Api` złymi argumentami (ogólnymi
  i z przykładów w `docs/` z popsutymi liczbami), potem zasób zapisany, popsuty i wczytany — zgłasza pętle bez końca,
  obietnice bez wyniku i wyjątki strony po wywołaniu.
- **Własny zapis z popsutymi polami** (tryb `mutate`): zapis strony z czystego przebiegu, pole po polu `null`,
  `'__proto__'`, `1e300`, `0`, `-1`, zły typ; strona, która wtedy nie wstaje — `browser/hang`.
- Reguły statyczne: `assets/save-result` też dla `removeAsset()`, `js/proto-in` (`k in TABELA`, `(v) => !!TABELA[v]`),
  `labs/measure-cleanup` (pomiar bez sprzątania), `repo/js-only` (plik Pythona).
- Próby znalazły też błąd spoza przeglądu: ekspertyza w laboratorium sztuki się nie wczytywała (skrypt klasyczny
  z instrukcją `import` po przeniesieniu generatorów do `js/core/rng.js`).

### Poprawki
- Pętle bez końca i zadania bez końca po złym argumencie: `ChemApi.wait`, `MechanicsApi.windClock`, `ItemsApi` (deformacja)
  `run`, `CityApi.destruct.simulate`, `BuildingApi.wait`, `LookApi.weatherCycle` (`upcoming`, `speed`, `set`, `force`;
  generator cyklu ograniczony), iskry `EffectsApi.play` (1–2000, pula), źródła FireKit (moc, rozmiar, emisja ≤ 500 na
  klatkę), szept VoiceKit (1–8 sylab), SfxKit (odstępy tła, stuk kół na szynie, zmiany parametrów), CaveKit (komórka
  siatki), roślinność (gęstość 0,05–4), RegionKit (promień rozmycia).
- Zasoby i zapis sprawdzane przed zmianą stanu: jaskinia, maszyna Warsztatu (`cleanMachine`, też w scenie — zły zapis
  to pusty stół z ostrzeżeniem), mur (`elementOk`), muzyka (MusicKit: liczby w zakresie, bez kluczy prototypu),
  roślinność, ląd, bazy powierzchni (SurfaceKit; nieudany zapis — `{ ok: false, why: 'storage' }`), drzewko ulepszeń,
  układ planetarny (istniejące ciała, odległość księżyca, budowa przed podmianą); zapis ustawień laboratoriów wyglądu,
  materiałów, miasta, przedmiotów, lądu, chemii (pokaz, sól), skał, roślin, efektów lądowych i Pixel Studio.
- `removeAsset()` zwraca wynik; każde usuwanie w laboratoriach go sprawdza (komunikat „Nie usunięto…”).
- Klucze prototypu: `pick` (zapisane ustawienia), CityKit (rodzaje, wybory), wnętrza (`InteriorsApi.set` — cała zmiana
  sprawdzona przed zapisem), UI gry (ścieżki `bind`), SfxKit, EffectsApi, drzewka, cykl pogody, GearKit.
- API zgłasza błędy budowy: `MaterialApi.make` (czeka na swoją budowę), `CityApi.make`, `ArtApi.render`; `ChemApi.reagent`
  — `false`, gdy nic nie dodał; `ChemApi.fill`, `speed`, `burner`, `att`, `stirrer`, położenia — sprawdzane.
- Pomiar kosztu (woda, wygląd, filtry, opcje grafiki): wspólny `runMeasure()` (`js/labs/shared/measure.js`) — jeden naraz,
  okna zamrożone, przywrócenie zawsze; wynik grafiki pod sceną z chwili startu.
- Pamięć: kafelki i materiały części CityKit z liczeniem użytkowników (zwalniane z ostatnim budynkiem), materiał
  niebieskich stanowisk wspólny na teksturę, geometrie wariantów roślin zwalniane z atlasem, pokoje z kafelkami —
  własna mapa odbić (kopie materiałów).
- Laboratorium efektów dźwięku: zmiana dźwięku wyłącza powtarzanie.
- Narzędzia danych laboratorium obrazów w JavaScript (`tools/img/build-quickdraw.mjs`, `build-cifar.mjs`; Python usunięty).
- Dokumentacja laboratorium budynków i BaseKit: `docs/labs/buildings.md`.

## Program 0.159.0 · edytor 0.75.0 · strona gry 0.5.0 · materiały 1.2.9 — 2026-12-04 (wydajność silnika)

### Zmiany
- **Wydajność** (właściciel: przegląd, czy projekt jest optymalny, i wszystkie poprawki poza WebGPU): na klatkę
  Warsztat 1511 → 450 wywołań rysowania, Złomowisko 566 → 364 i 4,0 → 1,3 mln trójkątów; obraz bez zmian
  (porównanie zrzutów). Opis: `docs/guides/rendering.md`, „Wydajność silnika”.
  - Nieruchome części modeli sklejone według materiału (`js/engine/merging.js`); część, która się rusza, znika albo
    zmienia wygląd, rysuje się sama. Wskazywanie, chodzenie i kliknięcia trafiają w oryginalne części.
  - Daleka kaskada cienia bez drobnych przedmiotów; instancje odrzucane poza widokiem kamery i kaskad; trzeci poziom
    szczegółów instancji — z bardzo daleka uproszczona wersja daleka (`js/render/simplify.js`).
  - Przedmioty na lądzie ok. 2,4 × szybciej (pary po osi x, bez nowych obiektów w kroku) — wynik identyczny co do bitu.
  - Macierze sceny liczone raz na klatkę.
  - Tekstury MatKit liczone w wątkach (przy 3 rdzeniach i więcej); strona gry czeka na nie przed „Start”. Laboratorium
    materiałów liczy od razu (podgląd map).

## Program 0.158.0 · edytor 0.74.0 · strona gry 0.4.0 — 2026-12-04 (cienie B i C)

### Nowe
- **Cień kontaktowy** (cienie, część B): potok kamery (`js/render/sea/look.js`, `setContact`) z głębi obrazu puszcza
  z każdego piksela krótki promień do słońca (16 kroków, ok. 40 pikseli, najwyżej 1,5 m) — przyciemnia szczeliny pod
  przedmiotami i tuż przy nich, gdzie mapa cieni jest za gruba (słupki, kamienie, krawędzie przy gruncie). Tylko przy
  słońcu nad horyzontem i niezasłoniętym chmurami; zanika dalej, gdzie piksel ma ponad 5–10 cm. Działa w perspektywie
  i w rzucie ortograficznym (iso, z góry). Edytor i gra; opcja **Cienie kontaktowe (przy styku)** w Opcje → Grafika.
- **Światło przez liście i papier** (cienie, część C, `js/render/translucency.js`): liść pod słońce świeci
  żółtozielono, kartka jaśnieje — światło z tyłu przechodzi przez cienką rzecz; niesie cień z mapy cieni, więc przez
  grubą bryłę nie przejdzie. Liście roślin (PlantKit) i papier z MatKit. Opcja **Światło przez liście i papier**
  (bez przeliczania shaderów).
- Obie opcje w katalogu opcji grafiki (grupa Cienie i światło, mają sens tylko przy cieniach; MIN — wył.).

## Program 0.157.0 · edytor 0.73.0 · strona gry 0.3.0 — 2026-12-04 (kamera sceny)

### Nowe
- **Kamera sceny** `env.camera`: `perspective` · `iso` · `top` (właściciel): izometria — rzut ortograficzny pod
  35,26° (obrót wokół pionu i przybliżanie kółkiem zostają, kamera idzie za graczem), z góry — rzut pionowy. Orbita
  prowadzi kamerę perspektywiczną, świat rysuje kamerą ortograficzną z tego samego miejsca (`world.setView`); wskazywanie
  myszą w grze tą samą kamerą. Wybór w edytorze (Środowisko) i przez API (`env`).
- **Wybór gracza**: `env.cameraChoice: true` — w Opcje → Grafika pojawia się grupa Widok z kamerą (jak w grze ·
  perspektywa · izometryczna · z góry); bez tego opcji nie ma (katalog opcji: `needs: 'cameraChoice'`).

## Program 0.156.0 · tabela opcji grafiki 1.0.0 — 2026-12-04

### Nowe
- **Narzędzie: tabela opcji grafiki** (`tools/graphics-options.html`): katalog opcji w jednej tabeli — wartości,
  domyślna, presety MIN / NORMAL / MAX, koszt, kiedy ma sens, czy AUTO ją zmienia, koszt zmierzony w laboratorium;
  wybór opcji gry i to, co mają jej sceny, JSON dla definicji UI gry do skopiowania albo zestaw pod nazwą (zasób
  „graphics”). Opis: `docs/tools/graphics-options.md`.

## Program 0.155.0 · laboratorium opcji grafiki 1.0.0 — 2026-12-04

### Nowe
- **Laboratorium opcji grafiki** (`labs/graphics.html`): wszystkie opcje z katalogu na żywej scenie gry (gotowe sceny
  edytora grane przez silnik), presety z zaznaczonym bieżącym i stopniem AUTO, opcje bez sensu w scenie wyszarzone;
  **pomiar kosztu** każdej opcji i presetów na tym komputerze (klatki jedna za drugą, każda czeka na kartę); **zestaw
  dla gry** — zaznaczone opcje zapisane jako zasób „graphics”, w UI gry `"graphics": { "standard": true, "asset": … }`.
  API `GraphicsApi`. Opis: `docs/labs/graphics.md`.

## Program 0.154.0 · edytor 0.72.0 · strona gry 0.2.0 · UI gry 1.10.0 — 2026-12-04 (opcje grafiki gier)

### Nowe
- **Katalog opcji grafiki** `js/core/graphics-options.js` (właściciel: każda gra spod projektu ma rozwinięte opcje
  optymalizacji, tylko te, które mają sens — wzór: Space): każda opcja z nazwą EN/PL, zakresem, wartościami
  presetów, kosztem i warunkiem (kosmos, morze, cienie). Z niego: ustawienia gracza, ekran Opcje → Grafika, API.
- **Nowe opcje**: preset AUTO / MIN / NORMAL / MAX (AUTO schodzi i wraca stopień w czasie gry —
  `js/render/auto-graphics.js`), rozdzielczość automatyczna (docelowe klatki, najwyższa rozdzielczość do 2 —
  nadpróbkowanie) albo ręczna do 2, limit klatek 30 / 60 / 120, MSAA 0 / 2 / 4 / 8, wyostrzanie, filtrowanie
  anizotropowe 1–16, siła poświaty, efekty kamery (ziarno, winieta, brud, krople), soczewkowanie i flara w kosmosie.
- **Ekran grafiki**: grupy z nagłówkami, napisy po polsku na polskiej stronie, zaznaczony preset gracza; w grze tylko
  opcje, które mają sens w scenie (`"graphics": "standard"`), albo lista gry (`{ "standard": true, "options": [...] }`).
- API: `{ "cmd": "graphicsOptions" }`; przewodnik dla AI — „Opcje grafiki gry”.

### Zmiany
- Zapis ustawień sprzed katalogu: wygładzanie tak / nie → MSAA 4 / 0, rozdzielczość ręczna, preset „własny”.

## Program 0.153.1 — 2026-12-04

### Zmiany
- Pomoc → O laboratoriach, „Autorzy”: dopisany GPT 6 Luna.

## Program 0.153.0 · edytor 0.71.0 — 2026-12-04 (cienie, część A)

### Nowe
- **Cienie słońca w kaskadach** (`js/render/shadows.js`, `SunLight` z Three r186 w `vendor/three/addons/lights/`):
  dwie mapy cienia dopasowane do widoku kamery — ostra przy kamerze i daleka; scena bazowa (edytor, gra, laboratoria
  na scenie bazowej) i laboratorium roślin. Słońce zgodne z dotychczasowym (`position`, `target`).
- **Miękki półcień (PCSS)**: cień ostry przy styku, rozmyty dalej — szerokość z odległości od przeszkody (tarcza
  słońca 0,53° i rozpraszanie w powietrzu); bias w metrach z rozdzielczości kaskady.
- **Ustawienia gracza** (Opcje → Grafika): jakość cieni niska · średnia · wysoka · bardzo wysoka (mapa 1024–4096 na
  kaskadę, zasięg 120–650 m) i miękkie cienie; w presetach Wysoka (wysoka, miękkie) i Lekka (bez cieni).

### Zmiany
- Laboratoria na scenie bazowej bez własnych map 4096 (woda, pojazdy wodne, mechanika); zasięg cieni laboratorium
  lądu — 800 m od kamery. Wersje laboratoriów na scenie bazowej podniesione o poprawkę.
- `TODO.md`: stan doktora dla roślin — 20 z 29 gatunków z otwartymi końcami pni.

## Program 0.152.0 · ląd 1.13.0 · rośliny 1.12.0 — 2026-12-04 (drzewa tropików, trzcina, proporcje klimatu)

### Nowe
- **Rośliny tropików** w PlantKit: **palma kokosowa** (smukły pierścieniowany pień wygięty łukiem, opadające pierzaste
  liście, kiść kokosów), **bananowiec** (nibyłodyga, wielkie liście porwane na paski, młode pędy obok), **paproć
  drzewiasta** (włóknisty pień, lejek liści) i **puchowiec** (prosty pień na korzeniach deskowych, szeroka płaska
  korona w piętrach). W tropikach zastępują palmę daktylową: palmy kokosowe na wybrzeżu, w lesie puchowce nad
  paprociami drzewiastymi i bananowcami.
- **Trzcina przy wodzie także poza mokradłami** — na płaskich brzegach w biomach północnym, równin, tajgi i stepu;
  losowana z miejsca, więc pozostałe rośliny stoją dokładnie tam, gdzie stały (sprawdzone porównaniem list).

### Zmiany
- **Strefy klimatu**: temperatura i wilgotność rozciągnięte na cały zakres — gorące biomy (pustynia, sawanna, tropiki)
  średnio ~29 % lądu zamiast ~16 %, zimne ~24 % zamiast ~34 %. Mapy w strefach klimatu wychodzą inaczej.
- **Ostańce sawanny** niższe (do ~120 m zamiast ~370 m) i kopulaste: strome u podstawy, zaokrąglone ku wierzchowi.

## Program 0.151.0 · ląd 1.12.0 · rośliny 1.11.0 · skały 1.3.0 — 2026-12-04 (nowe biomy, część 3: tropiki i wulkany)

### Nowe
- **Tropiki**: niskie wybrzeże, potem strome, zaokrąglone wzgórza stożkowe blisko siebie; bujna zieleń, ciemniejsza
  w wilgotnych zagłębieniach, czerwony lateryt na odsłoniętym gruncie, skała tylko na urwiskach, jasne plaże.
- **Wulkany**: równiny lawy (płaskie, płatami) i stożki wulkanów — w ~70 % komórek ~3,5 km jeden stożek (0,8–1,5 ×
  rzeźby terenu), wklęsłe zbocza, krater z niskim wałem; stożek łagodnieje szerzej przy wodzie (jezioro w nim wygląda
  jak jezioro kraterowe). Grunt: czarny żużel i popiół, czerwony żużel w plamach, ciemne potoki lawy (z bliska
  sznurowa powierzchnia), szary popiół na stromych zboczach, trochę zieleni nisko, śnieg na wysokich szczytach, czarne
  plaże.
- Trawa, roślinność (tropiki: palmy na wybrzeżu i w gajach, paprocie; wulkany: rzadko — paprocie, wrzos, jałowiec)
  i skały (tropiki: wapień; wulkany: bazalt) według nowych biomów; mapa w laboratorium lądu.
- **Strefy klimatu**: tropiki (gorąco i wilgotno) i wulkany z osobnego pola (geologia, nie pogoda) — mapy w strefach
  klimatu z wersji 0.149.0 wychodzą inaczej; *Strefy* i pojedyncze biomy bez zmian.
- `tools/lab-check.mjs`: tropiki i wulkany na całej mapie, stożki ponad 150 m, krajobrazy z roślinami.

## Program 0.150.0 · rośliny 1.10.0 — 2026-12-04 (nowe biomy, część 2: rośliny)

### Nowe
- **Pięć roślin nowych biomów** w PlantKit: **modrzew syberyjski** (zrzucające igły drzewo iglaste: ażurowy stożek,
  poziome gałęzie w luźnej spirali, pęczki jasnych igieł, złoty jesienią), **brzoza karłowata** (niski, rozłożysty
  krzew, małe okrągłe karbowane liście, czerwona jesienią), **ostnica** (kępa z pierzastymi srebrzystymi ościami),
  **baobab** (pień jak butla 2–5 m średnicy, grube gałęzie rozchodzące się prawie poziomo, rzadkie liście dłoniaste)
  i **trzcina** (łan źdźbeł z liśćmi i fioletowobrązową wiechą, słomkowy jesienią). Karty trawy i trzciny mają
  nieruchomą podstawę, a wierzchołki kołyszą się na wietrze.
- **Miejsca**: modrzew w lasach tajgi (wyżej więcej) i w górach pod granicą lasu, brzoza karłowata na tundrze
  i między kępami mokradeł, ostnica na stepie, samotne baobaby na sawannie, trzcina przy wodzie i w łanach na
  mokradłach. Stare biomy — rośliny bez zmian (te same liczby w `lab-check`).
- Doktor modeli: wzorzec dla nowych gatunków; `lab-check`: trzynaście gatunków i krajobrazy tajgi, tundry, stepu
  i mokradeł z ich roślinami.

## Program 0.149.0 · ląd 1.11.0 · rośliny 1.9.0 · skały 1.2.0 — 2026-12-04 (nowe biomy, część 1)

### Nowe
- **Sześć nowych biomów** w laboratorium lądu (RegionKit, LandKit): **tajga** (teren wygładzony przez lądolód, moreny,
  mech, igliwie i porosty), **tundra** (nisko i płasko, wybrzuszenia mrozowe, poligony i płaty śniegu), **góry**
  (grzbiety z szumu grzbietowego, hale z kwiatami, piarg, śnieg od niższej linii), **step** (płasko, złota trawa,
  jary), **sawanna** (wysoka sucha trawa, czerwona gleba, granitowe ostańce) i **mokradła** (na poziomie wody, turzyce,
  torf, błyszczące oczka). Wagi biomów — dziewięć kanałów w trzech teksturach (trzecia ma trzy wolne na tropiki
  i wulkany).
- **Strefy klimatu** — nowy tryb mieszania: temperatura i wilgotność z szumu (chłodniej wyżej, wilgotniej nisko),
  biom najbliższy w tej przestrzeni, góry z wysokości, mokradła tylko nisko. *Strefy* (trzy biomy) bez zmian —
  mapy zapisane dotąd wychodzą identyczne.
- Trawa, roślinność (`vegetation.js`: las, krzewinki, kosodrzewina, samotne akacje — z dzisiejszych gatunków)
  i skały (`rockfield.js`: rodzaj i liczba głazów) według nowych biomów; mapa w laboratorium lądu barwi każdy biom.
- `tools/lab-check.mjs`: tundra, step i mokradła niskie, góry wyższe od północnego, strefy klimatu z wszystkimi
  dziewięcioma biomami.

## Program 0.148.0 · edytor 0.70.0 — 2026-12-03 (dziennik API, historia kontroli jakości, zasada dla AI)

### Nowe
- **Dziennik poleceń API** (`js/scene/api.js`): każde wywołanie `run()` z wynikiem (ok, kody błędów) i skrótem sceny
  przed i po; zapisane polecenia są odtwarzalne (`add` z nadanym `id`, `new` z `uid`, `load` ze sceną po sprawdzeniu;
  zmiany w oknach edytora — stan sceny przed następnym wpisem; punkt kontrolny co 100 wpisów, najwyżej 600).
  `{ "cmd": "journal" }` (`last`, `clear`) i `{ "cmd": "replay", "data", "dry", "from" }` — odtworzenie krok po kroku
  z porównaniem wyników i skrótów sceny, pierwsza różnica w `divergence`. `add` przyjmuje własne `id` (kod `id-taken`),
  `new` — `uid`.
- **Historia kontroli jakości** (`tools/quality/history.mjs`): każdy wynik z pierwszym i ostatnim wykryciem, liczbą
  przebiegów i powrotów; podział na nowe, powracające, trwałe, zniknięte (miejsce sprawdzone) i niesprawdzone;
  statystyka reguł; sekcja History w raporcie, `--history`, `--no-history`; w CI — pamięć podręczna Actions dla każdego
  zadania.
- Przewodnik dla AI: zasada „silnik to narzędzie, nie granica” (`docs/guides/ai.md`) — najpierw to, co silnik ma; gdy
  lepsze rozwiązanie się nie mieści — propozycja z rozdzieleniem „możliwe obecnym API” / „nowy moduł” i porównaniem
  wariantów.

## Program 0.147.0 — 2026-12-03 (metryki kodu)

### Nowe
- **Metryki kodu** `tools/metrics.mjs` — narzędzie informacyjne dla GameLaboratory i dla gry zbudowanej na silniku
  (`node tools/metrics.mjs ../moja-gra`; z kodu gry: `measure()` z `tools/metrics/measure.mjs`): złożoność
  cyklomatyczna, długość, zagnieżdżenie i parametry funkcji, fan-in i fan-out plików, powtórzone fragmenty, zmiany
  z gita i hotspoty (zmiany × złożoność). Własny skaner JS bez zależności z samosprawdzeniem na próbkach. Raport
  `tools/out/metrics/report.md` i `report.json`. Opis: `docs/tools/metrics.md`.

## Program 0.146.1 · edytor 0.69.2 · strona gry 0.1.2 — 2026-12-03 (poprawki z przeglądu Copilota)

### Poprawki
- `game.load()`: wczytania naraz — wygrywa ostatnie; wcześniejsze, które czekało na kity Space, kończy się błędem
  `superseded` i nie zmienia świata (wcześniej strona gry pokazywała tytuł jednej sceny, a świat drugiej). Po
  `game.dispose()` w trakcie wczytania — błąd i świat nietknięty; świat nie dobudowuje modeli po zwolnieniu (`later()`).
- Zapis gry przy zablokowanej pamięci przeglądarki: gra startuje bez zapisów (lista slotów pusta, zapis — błąd);
  wcześniej odczyt `localStorage` w `createSaveStore` przerywał start gry.
- „Graj jako gra”: gdy scena nie zapisze się w pamięci przeglądarki (pełna, zablokowana) — komunikat w edytorze i bez
  strony gry (wcześniej otwierała scenę zapisaną poprzednio).
- Zapisy gry dwóch różnych scen o tej samej nazwie są osobne: scena z „Nowa scena” dostaje identyfikator `uid`
  (zostaje w pliku sceny), klucz zapisów to nazwa i `~uid`; gotowe sceny i starsze pliki — klucz z nazwy, jak dotąd.
- Wczytanie zapisu: świat przedmiotów sprawdzany w `normalizeSave()` (zły wpis odpada); błąd w trakcie odtwarzania
  zatrzymuje grę i zwraca `{ ok: false, error }` zamiast gry wczytanej w połowie.

## Program 0.146.0 · edytor 0.69.1 — 2026-12-03 (instancje, narzędzia w JS)

### Nowe
- **Jednakowe modele sceny rysowane instancjami** (`js/engine/instancing.js`, jak przedmioty w grze Złomowisko):
  prefabrykat z `instanced: true` daje obiektom kopie jednego modelu ze wspólną geometrią i materiałami, a świat rysuje
  każdą parę (geometria, materiał) wszystkich obiektów jednym `InstancedMesh`, z cieniami. Obiekt zostaje sobą (jego
  siatki są w drzewie, ukryte): zachowania, wskazywanie myszą i obrysy działają jak dotąd; siatka z innym materiałem
  (pole `materials`, żarzenie w piecu) albo inną geometrią (zgniecenie) rysuje się sama, a po powrocie — znowu
  instancją. Mają to przedmioty złomowiska: scena „Złomowisko” — wywołania rysowania wg lekarza sceny 202 zamiast
  2113 (budżet 1500); sterty w kilkudziesięciu wywołaniach.
- Prefabrykat może podać najmniejszą odległość wersji dalekiej (`lodMin`, domyślnie 40 m): przedmioty złomowiska —
  14 m, jak w grze; trójkąty, które karta naprawdę rysuje w widoku startowym sceny „Złomowisko”: ok. 2,5 mln z cieniami
  (lekarz sceny liczy nadal wszystko z bliska — 6,86 mln — i to zgłasza).
- **Narzędzia z Pythona przeniesione na JavaScript** (decyzja właściciela z analizy przeglądu GPT): `tools/paths.mjs`,
  `tools/sitemap.mjs`, `tools/doctor.mjs`, `tools/lab-check.mjs`, `tools/pixel-check.mjs`, `tools/comments.mjs`; wspólny
  serwer plików i Chromium — `tools/shared/headless.mjs` (też kontrola jakości). CI bez Pythona. Te same wyniki co
  dotąd (ścieżki, mapa strony i komentarze — porównane wiersz po wierszu; wzorzec doktora zapisuje się bajt w bajt
  tak samo). W Pythonie zostają tylko `tools/img/build-*.py` (dane laboratorium obrazów: numpy i Pillow).

### Poprawki
- Sprawdzenie laboratoriów (`lab-check`) i Pixel Studio (`pixel-check`) nadążają za stroną: kafelek okrętów to
  `vehicles-water`, transformator jest w sekcji Narzędzia, liczby modelu w oknie Wydajność, Three.js z
  `vendor/three/three.module.js`, okna Pixel Studio w panelach i szufladzie (wcześniej oba skrypty kończyły się błędem
  na nieaktualnych odwołaniach); przyciski klika przez DOM (bywają w zwiniętym oknie albo w innej zakładce panelu),
  `lab-check --only=look,land,…` — tylko wybrane części.

## Program 0.145.0 · edytor 0.69.0 — 2026-12-02 (scena „Złomowisko”)

### Nowe
- **Gotowa scena „Złomowisko”** — plac z gry Złomowisko (repo Trash, `js/world/yard.js` i `stacks.js`): ogrodzenie
  z bramą, platforma z maszynami (piec na papier, zgniatarka do puszek, zgniatarka do metalu, piec indukcyjny z linią
  odlewniczą), punkt skupu, przeładowarka z chwytakiem (nią steruje ▶ Graj), gracz pieszo przy bramie i sterty śmieci
  jak w grze — po 20 sztuk każdego rodzaju i stos mieszany (360 przedmiotów). Sterty ułożyła raz fizyka silnika
  (`tools/junkyard-piles.mjs` → `editor/js/scenes/junkyard-piles.js`), układ placu: `junkyard-layout.js`. Zasady gry
  (skup, pieniądze) zostają w grze. Karta na stronie startowej i w menu SCENY.

### Poprawki
- Lekarz sceny: luźne bryły (zachowanie „Luźny przedmiot”, `settles: true`) mogą leżeć na sobie — zachodzenie ich
  obrysów nie jest zgłaszane, a bryła nad gruntem tylko wtedy, gdy nic pod nią nie ma (jako uwaga: spadnie w grze).
- Lekarz sceny: model z opisem zderzaczy (ogrodzenie wokół placu, platforma z masztami) porównywany częściami
  (`world.partsOf`, `ctx.partsOf`), nie obrysem całości, który obejmował wszystko obok — wcześniej każdy przedmiot na
  placu „wchodził w ogrodzenie”.
- Kontrola jakości w CI: przeglądarka podzielona na 4 równoległe zadania (`--shard`), po 2 strony naraz, limit
  ładowania 150 s (`--timeout`) — w jednym zadaniu runner GitHub przekraczał limity na zwykłych stronach (bez błędów
  stron); strona czeka na `domcontentloaded`, potem na kartę ładowania.

## Program 0.144.0 · edytor 0.68.0 · laboratoria i narzędzia +0.0.1 — 2026-12-02 (kontrola jakości, gesty, API, dispose)

Wersje +0.0.1: wszystkie laboratoria i narzędzia z katalogu (każda strona ma teraz `log.js` jako pierwszy skrypt;
gesty i klawisze przez wspólny pomocnik), strona gry 0.1.1.

### Nowe
- **Kontrola jakości** `tools/quality.mjs` (JavaScript): reguły z dawnych błędów — składnia każdego pliku (moduł ES
  naprawdę jako moduł), gest bez anulowania, klawisze bez utraty fokusu, pominięty wynik `saveAsset()`, `style=`
  w stronach, `log.js` jako pierwszy skrypt, strony spoza katalogu — każda reguła z próbkami złą i dobrą
  (samosprawdzenie); w Chromium każda strona katalogu (laboratoria, narzędzia, gotowe sceny w edytorze, strona
  startowa) trzy razy: czysta pamięć, zapis ze złymi wartościami, uszkodzony JSON. Raport `tools/out/quality/`,
  kod 0 / 1 / 2 (2 — sprawdzenie niepełne, zielony nie znaczy „nic nie sprawdzono”). W CI osobne zadanie `quality`
  z raportem jako artefaktem. Opis: `docs/tools/quality.md`.
- **Wspólny pomocnik wejścia** `js/core/gesture.js`: `onGestureEnd(el, fn)` — koniec gestu raz na gest (puszczenie,
  przerwanie, utrata przechwycenia), `onFocusLoss(fn)` — okno w tle. Przeszły na niego laboratoria, edytor (wybór,
  stawianie), silnik (mysz i klawiatura gry), doktor modeli i FreeCam.
- **API sceny:** błędy ze stałym kodem i polem (`{ ok: false, code, field, error }`, lista kodów w `help`), paczka
  `{ commands, dry: true }` — próba na sucho na kopii sceny (co by się zmieniło i co powie lekarz sceny; scena, widok
  i historia bez zmian), `atomic: true` — wszystko albo nic (pierwszy błąd cofa paczkę bez kroku w historii). Magazyn
  edytora: `trial(fn)`, `atomic(fn)`.
- **Silnik:** `game.dispose()` — pętla klatek, słuchacze (klawiatura, mysz, rozmiar okna), dźwięk, UI gry i zasoby
  karty graficznej zwolnione, kontekst WebGL oddany, płótno zdjęte; potem `load()` / `start()` rzucają błąd.
- **SDF Walkers:** uczenie sieci i walidacja krzyżowa we własnym wątku (`train-worker.js`, sieć we wspólnym
  `net-core.js`) — strona odpowiada w trakcie; podgląd sieci odtwarza epoki jak wcześniej.

### Poprawki
- Znalezione przy pierwszym przebiegu kontroli jakości (zepsuty zapis w pamięci przeglądarki):
  - magazyn zasobów z nazwą (`js/scene/assets.js`) przyjmował dowolną strukturę — zepsuty wpis wywracał wczytanie
    gotowej sceny w edytorze („Tornado nad Warszawą”, „Pokój z kafelkami”); teraz zostaje tylko
    `{ rodzaj: { nazwa: { … } } }`;
  - skały: zła liczba w zapisanych ustawieniach dawała bryłę z NaN; rośliny: zły zapis wywracał stronę — oba
    laboratoria i ich zapisane zasoby (skała, pole skał, roślina) przez `loadState` / `pick` z zakresami pól strony.
- Zasoby gotowych scen (`installAssets`, gra i edytor): odmowa zapisu przeglądarki trafia do konsoli z nazwami
  zasobów, zamiast przejść po cichu.
- Bloki: Shift puszczony poza oknem — przyciski myszy wracają do zwykłych.
- Mechanika: zwykłe puszczenie w Warsztacie nie woła już po nim „przerwania” (utrata przechwycenia po puszczeniu).
- Schemat silnika (`docs/guides/engine-architecture.md` i Pomoc → Schemat silnika) zgodny z kodem: stan 0.144.0
  (dźwięk w scenie i muzyka sceny działają, wątki, szyna zdarzeń, cykl życia, Input, reguły, zapis gry).
- Dokumentacja: pułapki „Input: gestures and focus” i „syntax checks of ES modules” (`docs/guides/gotchas.md`), API
  (`docs/guides/ai.md`, `engine-api.md`, `docs/scene/README.md`, `editor/README.md`).

## Program 0.143.3 · laboratoria · edytor 0.67.2 — 2026-12-02 (przegląd GPT: sprawdzanie danych na wejściu i reszta zgłoszeń)

Wersje laboratoriów +0.0.1: bloki, Pixel Studio, efekty, efekty lądowe, chemia, sztuka, UI gry, SDF Walkers, język,
mechanika, ulice, skały, sprzęt, jaskinie, układy, edytor stworów, zombie, materiały budowlane, efekty dźwiękowe, drzewka,
ciała niebieskie, przedmioty, wnętrza, wygląd, ląd; doktor modeli 1.14.5, kontrola kitów 1.0.11.

### Poprawki
- Scena (`scene-data.js`, API, doktor sceny): zapis z nowszej wersji, nieznana powierzchnia i powtórzone id są wykrywane;
  `env` przyjmuje tylko znane pola (`caveGlow` — prawda/fałsz); reguły dostają niepowtarzalne nazwy; zapis gry sprawdza
  położenie kamery. Edytor: gizmo skaluje obiekt jednakowo we wszystkich osiach.
- Wspólne: `js/labs/shared/saved.js` — `rangeChoices` (zakresy z suwaków strony) i `mergeKnown` (zapis zagnieżdżony
  z kształtem wartości domyślnych); SfxKit, drzewka (poziomy, wydane punkty, powtórzone węzły), BlockKit (budżet 16 mln
  komórek siatki, napis do 12 znaków), ArtKit (`relief`, `light`, `varnish`, `cracks`, `age`, parametry przemian),
  UI gry (`normalizeUI` sprawdza wnętrze ekranów, HUD i okien), chemia (`cleanBench` — zapis stanowiska przed
  odtworzeniem w laboratorium i w scenie).
- Zapisane ustawienia i API tylko z poprawnymi wartościami: bloki, Pixel Studio (też wklejone ustawienia), efekty
  (`EffectsApi.set` i zasób efektu), efekty lądowe (`FireApi.set`), mechanika, ulice, skały (`RocksApi`), sprzęt,
  jaskinie, układy (sprawdzany układ), edytor stworów, zombie, materiały budowlane (`BuildingApi.brick` — te same
  kontrole co myszą).
- Pixel Studio: tekst sprite'a sprawdzany w całości przed wczytaniem (4–256 px, 1–64 klatki, wiersze, paleta); eksport
  z więcej niż 72 barwami kończy się komunikatem zamiast znikających pikseli.
- SDF Walkers: import modelu sprawdza wersję, warstwę ukrytą (1–64), wymiary macierzy i skończoność wag.
- Laboratorium języka: plik modelu sprawdzany przed dekodowaniem i budową sieci (rodzaj, słownik, budowa sieci z wartości
  okna, długość tensorów, skończone wagi); znaki początku tekstu i rozmowy spoza słownika modelu — notka pod polem
  (tokenizer je pomija).
- Silnik: błąd jednego słuchacza zdarzenia nie zatrzymuje pozostałych (szyna `js/core/events.js`), a błąd w klatce gry —
  rysowania świata (błąd raz w konsoli); `game.scene` zwraca kopię danych. Cienie drobnych części liczą rozmiar ze skalą
  rodziców (obiekt sceny skaluje grupę modelu).
- UI gry: `destroy()` kończy rozmowę — czekające `ui.say()` dostaje −1.
- DeformKit: `settled()` kończy się także po `dispose()` i po błędzie wątku (powłoka liczy się wtedy dalej w głównym wątku).
- Wygląd: wczytanie zapisanej pogody ustawia też przełączniki (porywy, deszcz na obiektywie, grzmot, wiatr a morze)
  i światła nawigacyjne; zapis bez zmiennej pogody albo bez cyklonu wyłącza ten tryb, zamiast zostawić poprzedni.
- Ląd: „Copy settings (JSON)” kopiuje całą mapę — teren i wody z rzekami, lodem i biomami (`{ map, water }`).
- Wnętrza: przeciąganie suwaka przebudowuje pokój najwyżej co 150 ms. Ciała niebieskie: „COPY VALUES” nie pokazuje
  „COPIED ✓”, gdy przeglądarka odmówi kopiowania.
- Strona startowa: dziennik (`log.js`) ładuje się pierwszy, tło kafelków przez CSSOM (bez `style=`).
- Narzędzia: kontrola kitów otwiera każde laboratorium z katalogu; doktor modeli z `?only=` liczy postęp względem filtra
  i go podaje; `tools/city-osm.mjs` nie przypisuje budynkowi części ze środkiem w dziedzińcu (otworze obrysu).
- Dokumentacja: tabela jakości pojazdów kosmicznych, jazda RoadKit siłami, ścieżki danych w skali, źródła doktora
  (statki powietrzne, broń, złomowisko), podgląd BUILD IT (6 s) w budynkach.

## Laboratoria — 2026-12-02 (przegląd GPT: wyścigi i opóźnione zadania)

Pojazdy lądowe 1.25.8, powierzchnia 1.4.8, woda 1.5.7, budowle 1.7.6, miasto 1.3.16.

### Poprawki
- Pojazdy lądowe: szybka zmiana gruntu (teren z laboratorium lądu ↔ zwykły) — starsze ładowanie odpada po każdym etapie,
  nie nadpisuje nowszego wyboru i nie sięga do świata, którego już nie ma.
- Powierzchnia: zmiana świata w trakcie lądowania unieważnia przejście (bez wejścia na powierzchnię starego celu);
  po zmianie planety przycisk „Land here” znów jest wyłączony.
- Woda: wybór akwenu bez brzegów odwołuje czekającą budowę kanału; budowa sprawdza, czy jej kanał jest nadal wybrany.
- Budowle: zmiana konstrukcji odwołuje czekającą przebudowę po suwaku.
- Miasto: `CityApi.make()` (i każda przebudowa w kolejce) kończy się po zbudowaniu najnowszej specyfikacji.

## Program 0.143.2 · laboratoria — 2026-12-02 (przegląd GPT: zwalnianie zasobów karty graficznej)

Wersje laboratoriów +0.0.1: pojazdy (kosmos, woda, ląd), filtry, rośliny, skały, przedmioty, mechanika, człowiek, życie,
efekty lądowe, transformator, materiały budowlane, sztuka.

### Poprawki
- Wspólny pomocnik `js/render/dispose.js` (`disposeObject`, `disposeMaterial`): geometrie, materiały, bufory
  InstancedMesh, tekstury na życzenie.
- Przebudowa zwalnia to, co budowała: okręt i linie wymiarowe (woda), tor tramwaju (ląd), model sceny filtrów, okaz
  rośliny z materiałami cienia i impostor, bufory instancji pola skał, przedmiot z drugą wersją LOD i obrysem
  zderzacza, części i połączenia Warsztatu (geometrie), pomocnik kości (życie, człowiek), rekwizyty efektów lądowych
  (zwęglone klony, pas spalenizny, trawa), obrysy zderzaczy transformatora, popiersia ekspertyzy (geometrie, materiały,
  tekstury; też zdjęcie wzorca), podświetlone kopie materiałów statku (kosmos).
- BuildKit: lico z tynkiem ma `dispose()` — plac budowy (laboratorium i scena) zwalnia stare lico, gdy ściana rośnie,
  i wszystkie przy czyszczeniu.
- Podmiana materiałów w scenie (`js/scene/materials.js`): pamięć najwyżej 32 definicji, najstarsza zwalniana.
- Przy okazji (próba przełączania list): przedmioty — wynik starszego ładowania nie nadpisuje nowszego, zmiana planszy
  deformacji przed wejściem w tryb nie rzuca błędu; pojazdy wodne — przełącznik części przy robocie nie rzuca błędu.

## Program 0.143.1 · laboratoria · edytor 0.67.1 — 2026-12-02 (przegląd GPT: przerwane gesty i klawisze)

Wersje laboratoriów +0.0.1: sztuka, bloki, materiały budowlane, chemia, miasto, edytor stworów, efekty lądowe, filtry,
wnętrza, przedmioty, ląd, wygląd, materiały, mechanika, Pixel Studio, rośliny, skały, skala, efekty dźwiękowe, ulice,
budowle, powierzchnia, układy, transformator, drzewka, pojazdy (ląd, kosmos, woda), woda; doktor modeli 1.14.4.

### Poprawki
- Gest myszą / dotykiem kończy się także przy `pointercancel` i utracie przechwycenia (`lostpointercapture`): kamera
  nie jedzie dalej, przeciągany element puszcza się, bez przypadkowego kliknięcia (stawianie cegły, gryzienie bryły,
  trafienie w transformatorze, wybór w edytorze). Konsola: przeciąganie okna też kończy się przy anulowaniu.
- Mechanika, Warsztat: przerwany gest puszcza trzymany przycisk i kończy przeciąganie części (`cancelPointer`).
- Budowle (złomowisko): przycisk przechyłu tygla puszcza się przy anulowaniu.
- Klawisze sterowania puszczone, gdy okno traci fokus albo karta się chowa (pojazdy wodne i lądowe, powierzchnia,
  ląd, rośliny); układy i edytor stworów kończą przeciąganie także przy `blur`.

## Laboratoria — 2026-12-02 (przegląd GPT: zapis zgłaszał sukces mimo błędu)

Jaskinie 1.3.6, rośliny 1.8.6, efekty 1.4.8, drzewka 1.1.4, bloki 1.2.6, układy 1.5.7, sztuka 1.3.6, miasto 1.3.14,
materiały 1.2.4, filtry 0.6.6, UI gry 1.9.1, muzyka 1.4.4, mowa 1.0.5, efekty dźwiękowe 1.3.4.

### Poprawki
- Zapis pod nazwą sprawdza wynik `saveAsset()`: gdy przeglądarka nie zapisze (pełna albo zablokowana pamięć), okno
  pokazuje „Not saved…” zamiast „Saved”, a zapisany wybór się nie zmienia; API (`CityApi.save`, `MaterialApi.save`,
  `SfxApi.save`, `VoiceApi.save`, `…Api.save` jaskiń, roślin, efektów, drzewek, bloków, układów, obrazów) zwraca błąd
  albo `false`. Ten sam błąd był też w układach, blokach i sztuce (poza przeglądem).

## Program 0.143.0 — 2026-12-02 (zgniecenia jak blacha w scenie)

### Nowe
- **Zgniecenia przedmiotów jak blacha** (DeformKit, `js/behaviors/land/deform/item-deform.js`): w ▶ Graj beczka
  w zgniatarce gniecie się w fałdy zamiast ściskać skalą. Zgniatarka jak dotąd liczy, ile przedmiot ustąpi (opór,
  utwardzanie), świat przedmiotów woła `it.deform(s)`, a powłoka (w swoim wątku, przy pierwszym zgnieceniu) dociskana
  płytami na nowych ścianach zderzacza daje wygląd. Po Stop model wraca. Działa dla przedmiotów z opisem powłoki
  (`info.shell` — dziś beczka).

## Program 0.142.0 · materiały budowlane 0.3.2 — 2026-12-02 (plac budowy w scenie)

### Nowe
- **Plac budowy** w scenie (prefabrykat `building/site`, zachowanie „budowanie”, `js/scene/building.js`): płyta
  fundamentowa 8 × 8 m z murem z zasobu `masonry`; w ▶ Graj gracz buduje dalej jak w laboratorium materiałów
  budowlanych — cegły na zaprawie, deski, posadzki, tynk gipsowy, wygładzanie, papier ścierny, farba (akcje 1…8),
  R — obrót, F — deska na sztorc, klik — postaw, przeciąganie po murze — narzędzie; tynk schnie w czasie gry ×600.
  Zapis gry zapisuje elementy na płycie; po Stop płyta wraca do muru ze sceny. Sygnał dla reguł: `wet`.
- Plac budowy jako wspólny moduł (`js/behaviors/land/building/site.js`): wskazywanie, duch elementu, lica z tynkiem
  i narzędzia — ten sam kod w laboratorium i w scenie (laboratorium bez zmian w działaniu).
- Gra: zachowanie z `pointer()` dostaje promień także przy przeciąganiu (`'move'`) — praca narzędziem po murze.

## Program 0.141.0 · edytor sceny 0.67.0 — 2026-12-02 (trąba gracza, Tornado nad Warszawą)

### Nowe
- **Trąba gracza** z gry Tornado.io jako zachowanie silnika (`js/behaviors/land/tornado-player.js`, w scenie
  `js/scene/tornado.js`, prefabrykat `weather/tornado`, nowa rodzina Pogoda): rośnie od zjadania (R = 1,2 m +
  ∛objętości), zjada drobiazgi, nosi cięższe rzeczy w wirze, lewym przyciskiem myszy rzuca najcięższą w cel pod
  kursorem, wyrywa drzewa sceny; wiatr trąby (trąba sceny bazowej, `stage.tornadoControl`) kruszy budynki z części.
  Ruch W A S D względem kamery; zapis gry zapisuje jej stan. Sygnały dla reguł: `moving`, `holding`.
- Gotowa scena **Tornado nad Warszawą** (zastępuje „Tornado z miastem”): wioska z domami z części, drzewami i śmieciami,
  Pałac Kultury i wieżowce z laboratorium miasta w układzie z Tornado.io; trąba gracza startuje na zachód od wioski.
- Zderzenia: szybki przedmiot złomowiska (od 7 m/s — rzucony, niesiony wiatrem) uderza w części budynków i je niszczy
  albo się odbija (`bodies-link.js` → DestructKit `collide`, nowe w API świata zniszczeń).
- Gra: zachowania dostają `world.tornadoControl`, `world.camera`, `world.builtOf(id)`; zachowanie z `view` ustawia
  kamerę za graczem na starcie. Klawiszologia: ▶ Graj — trąba gracza.

### Poprawki
- `bodies-link.js`: prostopadłościan odłamka liczony z narożników `Float32Array` (wcześniej czytał je jak wektory —
  wymiary wychodziły NaN i odłamki nie zderzały się z przedmiotami).

## Program 0.140.0 · edytor sceny 0.66.0 · laboratorium UI gry 1.9.0 — 2026-12-02 (zapis stanu gry)

### Nowe
- **Zapis stanu gry (Save/Load)** według zaakceptowanej propozycji (`docs/scene/save.md`): format `gamelab-save`,
  sloty w przeglądarce (`gameLab.save.<scena>.<slot>`: zapis automatyczny, szybki zapis, sloty gracza), `js/scene/save.js`
  (format, ustawienia, magazyn), `js/engine/game-save.js` (zbieranie i odtwarzanie), `play.save()` / `restore()` /
  `saves()`, `game.save()` / `game.restore()` / `game.saves()`, zdarzenia `save`, `load`.
- Zapisuje się wszystko: czas gry, gracz, kamera, reguły (liczby, wykonane i wyłączone reguły, zbocza, zegary, skutki
  po `wait`), zmienna pogoda, drzewka UI gry, stan każdego zachowania (`save()` / `load()` — ruch, dźwignie, części
  robocze, budowa, przeładowarka z trzymanym ładunkiem, maszyny złomowiska, układ silnika z instalacją, maszyny
  Warsztatu z obwodem, wodą i światłem), świat przedmiotów złomowiska (także sztabki i zgniecione puszki powstałe w grze)
  i świat zniszczeń (stan części budynków i odłamki). Urządzenia ControlKit mają `api.save()` / `api.load()`.
- Ustawienia zapisu w scenie (pole `save`, do wyboru): liczba slotów gracza, zapis automatyczny (przy pauzie, skutkiem
  reguły, co n s), klawisze F5 / F9. Nowy skutek reguły `save` (punkt kontrolny); API: `save`, `restore`, `saves`,
  `saveSettings`. Scena zmieniona od zapisu — wczytuje się to, co pasuje, z ostrzeżeniem.
- UI gry: akcje `save:<slot>`, `load:<slot>`, `continue` i gotowy ekran `"saves": "standard"` (sloty z datą i czasem gry,
  Zapisz / Wczytaj); przykłady „Space command” (Continue, Save / Load w pauzie) i „Scene play” go mają (laboratorium UI
  gry 1.9.0). Klawiszologia: F5, F9. Okno Reguły edytora — `editor/CHANGELOG.md`.

## Program 0.139.0 · edytor sceny 0.65.0 — 2026-12-02 (następna scena)

### Nowe
- Skutek reguły gry **`next`** — następna scena (`{ "next": "<id gotowej sceny>", "keep": ["score"] }`): strona gry
  (`js/engine/play-page.js`, `createGame({ onNext })`) wczytuje ją i od razu gra dalej, liczby z `keep` przechodzą do jej
  reguł (punkty między poziomami); w edytorze gra się zatrzymuje z komunikatem. Zdarzenie `next` na szynie; lekarz
  sceny — `rule-scene` (scena, której nie ma). Okno Reguły — `editor/CHANGELOG.md`.

## Program 0.138.0 · laboratorium UI gry 1.8.0 — 2026-12-02 (ekran końca w skórce UI gry; propozycja zapisu gry)

### Nowe
- Koniec gry z reguł sceny pokazuje ekran ze skórki UI gry sceny: pole `win` / `lose` definicji UI (w laboratorium UI
  gry: „Ekran wygranej”, „Ekran przegranej”), a bez nich ekran o nazwie `win` / `lose`; bez takiego ekranu — ekran końca
  silnika jak dotąd. W tytule i tekście ekranów `{ścieżka}` ze stanu gry (`{end.text}` — napis reguły, `{rules.score}`…),
  nowa akcja przycisku `restart` — zagraj jeszcze raz (od menu startowego). Przykład „Space command” ma ekrany
  „MISSION COMPLETE” i „MISSION FAILED”; tekst pauzy w przykładzie gry poprawiony (menu wstrzymuje grę).
- Propozycja zapisu stanu gry (Save/Load) do akceptacji: `docs/scene/save.md` — nic jeszcze nie zbudowane.

## Program 0.137.0 — 2026-12-02 (stany gry: menu → gra ⇄ pauza → koniec)

### Nowe
- Pętla gry ze stanami (`js/engine/play.js`, `play.phase`, zdarzenie `phase`): ekran startowy UI gry sceny to **menu** —
  zachowania, fizyka i zegar reguł czekają, aż gracz z niego wyjdzie („New game” — `resume`); reguły (wyzwalacz
  `start`, czas) zaczynają się dopiero wtedy. Otwarte menu w trakcie (pauza pod Esc, opcje) to **pauza** — wszystko
  stoi; po wygranej / przegranej — **koniec**. Linia stanu mówi „Menu” / „Pauza”. Scena bez UI gry startuje od razu
  w grze, jak dotąd.

## Program 0.136.0 · edytor sceny 0.64.0 — 2026-12-02 (reguły gry)

### Nowe
- **Reguły gry jako dane** (moduł Rules ze schematu silnika; propozycja zaakceptowana 2026-12-02 — `docs/scene/rules.md`):
  pole `rules` sceny — liczby gry (`vars`, czas zawsze), które widzi gracz (`hud`), koniec gry do wyboru (`end`: gra stoi
  albo scena żyje dalej), reguły gdy → jeśli → wtedy. Wyzwalacze: start, czas, co ile sekund, akcja obiektu, wybór
  w dialogu, efekt, zbliżenie, oddalenie, sygnał zachowania, liczba gry; warunki: liczba, zbliżenie, oddalenie, sygnał,
  przedział czasu; skutki: wygrana, przegrana, dodaj, ustaw, włącz / wyłącz regułę, czekaj, polecenie API w grze (ui,
  effect, sound, music, act, camera). `js/scene/rules.js` (dane, sprawdzanie, wykonanie; bez Three.js i DOM).
- Gra (`js/engine/play.js`): reguły co klatkę po zachowaniach (fizyka bez zmian — reguły tylko patrzą), polecenia gry
  przez to samo API co w edytorze, liczby z HUD w linii stanu i w UI gry (stan `rules`), ekran końca
  `js/engine/end-screen.js` (wygląd `js/gameui/css/end.css`); strona gry `play.html` gra reguły bez edytora i rysuje
  efekty (polecenie `effect`).
- **Sygnały wszystkich zachowań** (`signals` w `js/scene/behaviors.js`, `destruct.js`, `mechanics.js`, `workshop.js`):
  np. `moving`, `landed`, `crashed`, `holding`, `built`, `collapsed`, `powered`, `running`, `lit`, `full`; zdarzenie
  `signal` przy zmianie. Warsztat: `signals()` w `js/behaviors/land/mech/workshop/machine.js` (fotodioda — `OPT.lit()`,
  wiadro — `FLU.fill()`).
- API sceny: `rules`, `rule`, `signals`, `vars`; lekarz sceny sprawdza reguły (`rule-object`, `rule-signal`, `rule-var`,
  `rule-ref`, `rule-empty`, `rule-never`). Okno **Reguły** w edytorze — `editor/CHANGELOG.md`.

## Program 0.135.2 — 2026-12-02 (karta ładowania na każdej stronie)

### Poprawione
- 31 stron nie miało karty ładowania przy starcie (część miała skrypt `loader.js`, ale tylko dla długich operacji —
  laboratoria mechaniki, wnętrz i efektów zgłaszały etapy, których nie było gdzie pokazać). Teraz każda strona
  laboratorium i narzędzia ma kartę `.labLoad` (`data-auto` — znika sama po załadowaniu strony), wstawioną zaraz za
  paskiem menu, tak jak w laboratorium lądu: „Ładowanie laboratorium…” / „Ładowanie narzędzia…”. Nowe wersje:
  bloki 1.2.5, materiały budowlane 0.3.1, chemia 0.4.5, miasto 1.3.13, edytor stworów 1.5.3, efekty · ląd 1.0.9,
  efekty 1.4.7, filtry 0.6.5, UI gry 1.7.7, obrazy 0.29.4, wnętrza 0.1.1, przedmioty 1.2.7, język 0.24.4, życie 1.6.1,
  materiały 1.2.3, mechanika 1.3.4, Kostnica SDF 1.1.4, Pixel Studio 1.2.4, rośliny 1.8.5, skały 1.1.6, efekty dźwiękowe
  1.3.3, mowa 1.0.4, muzyka 1.4.3, ulice 1.0.6, budowle 1.7.4, drzewka 1.1.3, SDF Walkers 0.23.11, woda 1.5.5,
  generator zombie 1.2.5, doktor modeli 1.14.3, kitcheck 1.0.10.
- Tytuł karty po polsku z atrybutu `data-pl` (`ui/shell/loader.js`) — także na stronach z własnym polskim, bez
  słownika; dotąd np. „Generating the land…” wychodziło jako „Generating the lądu…”. Polskie tytuły dostały też karty,
  które już były: ludzie 1.4.1, sztuka 1.3.5, układy 1.5.6, budynki 1.5.2, pojazdy · kosmos 1.11.4, przedmioty bohatera
  1.2.4, ląd 1.10.5, skala 1.1.12, pojazdy · woda 1.6.8, transformator 1.3.5, wygląd 1.8.6, pojazdy · ląd 1.25.5,
  ciała niebieskie 1.5.7, jaskinie 1.3.5, powierzchnia 1.4.6.
- Etapy na karcie („Ładowanie strony”, „Budowanie sceny”, „Rysowanie pierwszej klatki”, „Gotowe”) po polsku także na
  stronach z własnym polskim (chemia, mechanika, wnętrza, edytor sceny…).

## Program 0.135.1 — 2026-12-01 (zakładki paneli nad treścią)

### Poprawione
- Przy przewijaniu panelu z zakładkami treść okna (tytuł, suwaki, napisy) wjeżdżała na zakładki u góry karty — np.
  w laboratorium chemicznym, i w każdym laboratorium, w którym po jednej stronie są 4 okna lub więcej. Okno w panelu
  to element flex, a jemu z-index działa nawet bez `position`: klik w okno podnosił je ponad zakładki (z-index jak dla
  okna pływającego), a `.panel` z `sea.css` ma z-index 4. Teraz okno w panelu ma z-index 0 (`ui/shell/windows.css`)
  i klik go nie podnosi (`ui/shell/windows.js`) — zakładki zostają na wierzchu.

## Laboratorium układów 1.5.5 — 2026-12-01

### Poprawione
- Uchwyty odległości (pomarańczowe romby) stały z boku zamiast na linijce: warstwa uchwytów (`#handles`) nie miała
  klasy `.viewLayer`, więc liczyła się od rogu okna, a nie od widoku między panelami. Teraz leży w tym samym pudełku co
  widok i napisy.

## Program 0.135.0 — 2026-11-30 (moduły bazy na MatKit)

### Zmienione
- Druga rodzina modeli na MatKit — moduły bazy BaseKit (`js/models/base/basekit.js`): blacha `hull` i `dark` to materiały
  MatKit (`BASE_MATKIT`: panele z nitami, zużycie, brud; 2 m na kafelek) z UV w metrach, zamiast tekstury blachy ShipKit
  rozciągniętej na każdą ścianę — panele mają jedną wielkość na każdym module. Lądowisko, ogniwa, szkło i światła bez
  zmian; żółty pasek z tekstury blachy zniknął (złote pierścienie z geometrii zostały). Budowa (płaszczyzna cięcia)
  działa jak przedtem. Laboratorium budynków 1.5.1, powierzchni 1.4.5.
- Moduł w scenie ma gniazda `hull` i `dark` (pole `materials` obiektu — podmiana na gotowy materiał MatKit albo zasób
  z laboratorium materiałów).
- `metricUV` (`js/render/materials/metric-uv.js`): w siatce z kilkoma materiałami wierzchołki grup bez MatKit zachowują
  swoje UV (np. wierzch lądowiska z oznakowaniem 0…1 obok boków z blachy MatKit).

## Program 0.134.1 — 2026-11-30 (bez ujemnego kroku czasu w pierwszej klatce)

### Poprawione
- Pierwsza klatka nie ma już ujemnego kroku czasu (znacznik czasu klatki z `requestAnimationFrame` bywa wcześniejszy niż
  `performance.now()` z ładowania strony) — ta sama poprawka co w laboratorium materiałów budowlanych (0.119.1), teraz
  w pętli gry silnika (`js/engine/world.js`), w oknie cyklu pogody (`js/labs/shared/weather-cycle-ui.js`) i w laboratoriach:
  miasto 1.3.12, pojazdy · woda 1.6.7, efekty 1.4.6, materiały 1.2.2, chemia 0.4.4, Pixel Studio 1.2.3, budowle 1.7.3,
  transformator 1.3.4, przedmioty bohatera 1.2.3, przedmioty 1.2.6, wygląd 1.8.5, filtry 0.6.4, rośliny 1.8.4,
  ląd 1.10.4, skały 1.1.5, bloki 1.2.4, generator zombie 1.2.4, woda 1.5.4, mechanika 1.3.3, ulice 1.0.5, UI gry 1.7.6,
  jaskinie 1.3.4, efekty · ląd 1.0.8. Pętle na `THREE.Timer` (krok zawsze ≥ 0) bez zmian.

## Program 0.134.0 · edytor sceny 0.63.0 — 2026-11-30 (scena „Warsztat”)

### Nowe
- Gotowa scena **Warsztat** (`editor/js/scenes/workshop.js`; menu SCENY, karta na stronie startowej z obrazkiem
  `assets/scenes/workshop.jpg`): trzy stoły z przykładami Warsztatu laboratorium mechaniki — silnik z obwodem, woda,
  światło — działające w ▶ Graj. Szczegóły: `editor/CHANGELOG.md`.

## Program 0.133.0 — 2026-11-30 (maszyna z Warsztatu działa w ▶ Graj)

### Nowe
- Zachowanie sceny **workshop** (`js/scene/workshop.js`, prefabrykat `mech/workshop`): maszyna zapisana w Warsztacie
  laboratorium mechaniki działa w grze tak jak na stole Warsztatu — napęd od silnika (przełożenia, hamulec, krańcówki),
  obwód (zasilanie, przyciski, stycznik, falownik), pompa, zawory, poziomy wody i strumień z dyszy, promienie światła
  i fotodiody. Myszą: wyłącznik zasilania, przyciski, dźwignie zaworów; akcja Uruchom (klawisz 1). Linia stanu: obroty
  silnika i wyjścia, pompa, komunikat obwodu. Stół może stać w dowolnym miejscu i obrocie sceny.
- `js/behaviors/land/mech/workshop/machine.js` — `createWorkshopSim`: maszyna w ruchu (dotąd w środku Warsztatu
  laboratorium), wspólna dla laboratorium i sceny.

### Zmienione
- Obwód i przepływ Warsztatu biorą kable i węże ułożone już z modelem (maszyna z zapisu w scenie), zamiast układać je
  drugi raz; strumień i wiązki mogą iść do osobnej grupy (`fx` — rysowane we współrzędnych świata).
- Laboratorium mechaniki 1.3.2: Warsztat liczy maszynę przez `createWorkshopSim`; wyniki bez zmian (pięć przykładów —
  obroty, prąd, płyn, światło, przesuw — te same liczby co przed zmianą).

## Program 0.132.5 — 2026-11-30 (tło za motywem w kolejnych laboratoriach)

### Nowe
- Tło za motywem Dzień / Noc (gradient, `themeBackdrop`, właściciel 2026-11-30) w laboratorium życia 1.6.0, człowieka
  1.4.0 (wspólne studio `js/labs/shared/studio.js`) i budynków 1.5.0. Studio: podłoga z kratą w barwach motywu
  (beż z pomarańczową w dzień, granat z niebieską w nocy), napisy na miarce 2 m ciemne w dzień. Budynki: mgła w kolorze
  tła (od 60 m — dalej niż kamera przy największym module), grunt do 200 m, jego krawędź ginie we mgle.
- `drawStudioFloor(canvas, day, { speckle })` w `js/labs/shared/backdrop.js` — podłoga studia wspólna dla edytora stworów
  (1.5.2, bez zmian w wyglądzie) i studia życia i człowieka.
- Laboratorium przedmiotów bohatera bez zmian: jaskinia jest zamknięta, tła sceny w niej nie widać.

## Program 0.132.4 — 2026-11-30 (tło za motywem — gradient)

### Zmienione
- `themeBackdrop` (`js/labs/shared/backdrop.js`): domyślny styl — gradient (właściciel 2026-11-30); płaski zostaje
  w API (`style: 'flat'`).
- Edytor stworów 1.5.1: tło zawsze gradientem; przyciski TŁO PŁASKIE / GRADIENT z okna Kamera usunięte.

## Program 0.132.3 — 2026-11-30 (tło za motywem — próbka w edytorze stworów)

### Nowe
- `js/labs/shared/backdrop.js` — `themeBackdrop(THREE, scene, { renderer, style, onTheme })`: kopuła wokół kamery
  i mgła w kolorze tła strony (`--bg`: jasny papier w trybie Dzień, granat w trybie Noc), zmiana od razu po kliknięciu
  przycisku wyglądu. Przy mapowaniu tonów ACES kolor jest odwrócony przez ACES, żeby po mapowaniu był tym samym kolorem
  co strona. Styl: płaski albo gradient (wyżej jaśniej w dzień, ciemniej w nocy).
- Edytor stworów 1.5.0 (próbka, właściciel 2026-11-30): tło, mgła i podłoga z kratą idą za motywem; w oknie Kamera
  wybór TŁO PŁASKIE / GRADIENT (zapamiętany w przeglądarce).

## Program 0.132.2 — 2026-11-30 (rozbiór Warsztatu laboratorium mechaniki)

### Zmienione
- Warsztat bez interfejsu wyszedł z folderu laboratorium do szuflad silnika (rozbiór, jak w `docs/guides/lab-breakdown.md`):
  modele `js/models/mech/workshop/` — `catalog.js` (katalog części), `parts.js` (stół, części, łańcuchy, pasy,
  korbowody, maszyna z zapisu), nowy `links.js` (kable i węże po blacie, dotąd w środku obwodu i przepływu);
  zachowania `js/behaviors/land/mech/workshop/` — `electric.js` (obwód), `fluid.js` (przepływ), `optics.js` (promienie).
  Scena (`js/scene/workshop.js`, prefabrykat `mech/workshop`) nie importuje już nic z `js/labs/`.
- Teksty części i ostrzeżeń: `T(pl, en)` z `js/models/mech/common.js` (język z paska menu, bez niego po polsku — jak
  dotąd) zamiast `lang.js` laboratorium.
- Maszyna w scenie to sam model: kable i węże bez obwodu i przepływu; strumienia z dyszy (niewidocznego, dopóki płyn nie
  płynie) już w niej nie ma — doda go zachowanie przepływu, gdy maszyna zacznie działać w grze.
- Laboratorium mechaniki 1.3.1: Warsztat importuje części z nowych miejsc; wygląd i działanie bez zmian.

## Program 0.132.1 — 2026-11-30 (poprawki z przeglądu Gemini)

Przegląd kodu laboratoriów od Gemini (dwa raporty), zweryfikowany w kodzie; poprawione trafne błędy i drobne uwagi
(opis i werdykty: `AI_COLLABORATION.md`, „Przegląd Gemini”).

### Poprawione
- ChemKit: zestaw destylacyjny (`js/models/chem/distill.js`) ma `dispose()` — geometrie i własne materiały; wspólne
  szkło zostaje.
- Laboratorium chemiczne 0.4.3: chłodnica zdjęta ze stołu zwalnia pamięć karty; placek osadu w lejku też;
  `ChemApi.fill` / `pour` — złe naczynie, odczynnik lub ilość → `null` / `false` zamiast błędu; martwy kod w `flight()`.
- Laboratorium budowli 1.7.2: maszyna złomowiska wczytywana w tle nie zastępuje już budowli wybranej w międzyczasie;
  mgła po wynurzeniu spod wody wraca do swojej barwy.
- Laboratorium pojazdów · ląd 1.25.4: szyny tramwaju kładą się na nowo po zmianie wzgórz i nierówności (tramwaj nie
  jedzie nad torem ani pod nim); szybka zmiana pojazdu w trakcie wczytywania zostaje przy ostatnim wyborze; pisanie
  w polu tekstowym nie steruje pojazdem.
- Laboratorium bloków 1.2.3: wielkość punktów gazu liczona z gęstością pikseli ekranu; odłamki starej bryły znikają
  przy przebudowie.
- Laboratorium efektów 1.4.5: zmiany barw i rozmiarów w oknie nie psują wartości domyślnych (kopie głębokie);
  `EffectsApi.set` przyjmuje tylko znane pola efektu.
- Edytor stworów 1.4.4: linia uchwytów zwalniana przy przebudowie; nazwa z samych spacji nie kasuje nazwy.
- Laboratorium życia 1.5.6 i człowieka 1.3.6 (`js/labs/shared/studio.js`): suwak, a zaraz po nim zmiana wyboru —
  bez drugiej przebudowy 60 ms później.
- Laboratorium sztuki 1.3.4: szybkie ruchy suwakami — jedno malowanie po bieżącym, z najnowszymi ustawieniami (bez
  wyścigu obrazów); wklejony obrazek w trybie ekspertyzy nie jest brany; pasek stanu malowania nie nadpisuje
  ekspertyzy.
- Laboratorium jaskiń 1.3.3: zapisana jaskinia wczytuje się na miejscu (bez przeładowania strony; kamera zostaje).
- Laboratorium miasta 1.3.11: start w trybie Zniszczenia od razu w nim; rzut przedmiotem w punkt tuż przy kamerze
  bez dzielenia przez zero.
- Laboratorium pojazdów · woda 1.6.6, budynków 1.4.4, ciał niebieskich 1.5.6, powierzchni 1.4.4: martwy kod;
  budynki — odległość kamery według wielkości modułu; ciała niebieskie — przesunięty widok wraca do ciała po zmianie
  grupy lub ciała; powierzchnia — panel bazy nie odświeża się co sekundę, gdy jest schowany (na gruncie).
- `js/labs/shared/saved.js`: zapisana lista nie przechodzi za obiekt (i odwrotnie).

## Laboratorium chemiczne 0.4.2 — 2026-11-30 (listy w oknie Naczynie)

### Poprawione
- Lista „Dolej z półki” (i każda inna lista w oknie Naczynie) nadal potrafiła się zamknąć zaraz po otwarciu: okno
  odświeżało liczby i wykres nad nią co 0,4 s, a zmiana układu pod otwartą listą ją zamyka. Teraz, dopóki lista ma
  fokus, okno stoi w miejscu; po wyborze lista oddaje fokus i liczby wracają do odświeżania.

## Program 0.132.0 — 2026-11-30 (okna laboratoriów po polsku, część 6: narzędzia; chemia — listy)

### Nowe
- Słowniki polskie: doktor modeli 1.14.2 (sprawdzenia i ich opisy, okna, znaleziska), przekształcenia
  1.3.3, sprawdzenie kitów 1.0.9. Nazwy modeli zostają. Tłumaczenie okien zakończone: wszystkie
  laboratoria i narzędzia pisane po angielsku mają słowniki.
- `ui/shell/i18n.js`: listy „a — b” część po części.

### Poprawione
- Laboratorium chemiczne 0.4.1: lista rozwijana w oknie Naczynie (chłodnica, Dolej z półki, statyw, korek…)
  zamykała się zaraz po otwarciu — okno przebudowywało się co 0,4 s bez kontrolek, gdy użytkownik w nim pracował; teraz
  odświeżają się wtedy tylko liczby i wykres, a kontrolki zostają.

## Program 0.131.0 — 2026-11-30 (okna laboratoriów po polsku, część 5: UI i dźwięk)

### Nowe
- Słowniki polskie: UI gry 1.7.5, drzewek 1.1.2, muzyki 1.4.2, efektów dźwiękowych 1.3.2, mowy 1.0.3. Tytuły nastrojów i piosenek, przykładowe kwestie głosów i nazwy czcionek zostają.
- `ui/shell/i18n.js` nie tłumaczy UI gry (`.gui`, `js/gameui/`): jego teksty są w definicji UI, w jej własnych językach.
- Laboratoria języka i obrazów są pisane po polsku — `<html data-own-pl>` (tłumacz się nie ładuje).

## Program 0.130.1 — 2026-11-30 (laboratorium sztuki po polsku: poprawka)

### Poprawione
- Laboratorium sztuki 1.3.3: tryb „Paint” po polsku to „Malowanie” (nie „Farba”); okno i sekcja jednakowo „Format i eksport” / „Format”.

## Program 0.130.0 — 2026-11-30 (okna laboratoriów po polsku, część 4: materiały, grafika, bloki, efekty)

### Nowe
- Słowniki polskie: materiałów 1.2.1, sztuki 1.3.2, Pixel Studio 1.2.2, bloków 1.2.2, efektów (kosmos) 1.4.4, efektów (ląd) 1.0.7. Nazwy parametrów EffectKit (speed, color, glowSize…) to klucze danych — zostają.

## Program 0.129.0 — 2026-11-30 (okna laboratoriów po polsku, część 3: życie i postacie)

### Nowe
- Słowniki polskie: życia 1.5.5, edytor stworów 1.4.3, człowieka 1.3.5, przedmiotów bohatera 1.2.2, Kostnica SDF 1.1.3, generator zombie 1.2.3, SDF Walkers 0.23.10. Cechy zombie w SDF Walkers składane przez stronę („Clothing: overalls”) — z fragmentów.
- `ui/shell/i18n.js`: etykieta z numerem po „#” („SPECIMEN #4417”); wspólne: Pauza, Odtwórz, Ultra.

### Inne
- TODO: na potem do schematu silnika — kilka zachowań na obiekcie, warstwa Zasady (warunek → akcja), glTF, zapis
  i wczytanie stanu gry.

## Program 0.128.1 — 2026-11-30 (tłumaczenie okien: poprawka)

### Poprawione
- `ui/shell/i18n.js`: tekst przetłumaczony słownikiem wspólnym, zanim doszedł słownik strony (częściowo — np. długi opis
  z „·”), zostawał w połowie po angielsku; teraz każdy tekst pamięta swój oryginał i po nowym słowniku tłumaczy się
  od nowa z oryginału. Miasto: liczby trójkątów i wywołań rysowania po polsku.

## Program 0.128.0 — 2026-11-30 (okna laboratoriów po polsku, część 2: świat)

### Nowe
- Słowniki polskie dla laboratoriów świata: wody 1.5.3, lądu 1.10.3, jaskiń 1.3.2, powierzchni 1.4.3, wyglądu 1.8.4, filtrów 0.6.3, budowli 1.7.1, miasta 1.3.10, ulic 1.0.4, roślin 1.8.3, skał 1.1.4, przedmiotów 1.2.5. Ulice: nazwy próbek i opisy — polskie oryginały z Tornado.io,
  nazwy StreetKit — odwrócone `js/labs/streets/en.js`. Dane modeli (karta danych platformy Super 300, źródła) zostają
  po angielsku.
- `ui/shell/i18n.js`: listy „a → b” część po części (przejścia pogody), części list nie liczą się jako braki;
  wspólne słowa jakości i kosztu obrazu (wygładzanie, cienie, skala renderowania) i etapy ładowania.

### Inne
- TODO: kolekcja silników gier w JavaScript (GitHub) — do głębszej analizy.

## Program 0.127.0 — 2026-11-30 (okna laboratoriów po polsku, część 1)

### Nowe
- **Polskie okna laboratoriów:** strona laboratorium albo narzędzia pisana po angielsku tłumaczy się po wybraniu języka
  polskiego (przycisk języka na pasku menu) ze słowników — `ui/shell/i18n.js` (`LabPL`, ładuje go pasek menu tylko po
  polsku) i `ui/i18n/pl/` (`common.js` — słowa wspólne, `labs/<strona>.js` — teksty strony). Tłumaczy okna, paski,
  podpisy w widoku i podpowiedzi, także teksty dopisywane w trakcie (stan, przebudowane okna); `LabPL.missing()` —
  teksty bez tłumaczenia. Strony z własnym polskim (mechanika, chemia, materiały budowlane, wnętrza, edytor sceny, strona
  gry) mają `<html data-own-pl>`.
- Część 1 — pojazdy i kosmos: laboratoria pojazdów (kosmos 1.11.3, woda 1.6.5, ląd 1.25.3), ciał niebieskich 1.5.5,
  układów 1.5.4, skali 1.1.11 i budynków 1.4.3. Dane modeli (opisy okrętów, ich liczby i źródła) zostają po angielsku.

## Program 0.126.0 — 2026-11-30 (laboratorium wnętrz)

### Nowe
- **Laboratorium wnętrz** 0.1.0 (`labs/interiors.html`, kategoria Świat): pokój z kafelkami bez nieba i słońca —
  światło tylko z paneli; okno **Pokój** (szerokość, głębokość, wysokość co 15 cm, głębokość wody, paneli w rzędzie,
  Domyślne), Kamera (Z zewnątrz, W środku), Wydajność z liczbą kafli i litrami wody; po angielsku i po polsku;
  `InteriorsApi`. Wygląd kamery wspólny z gotową sceną (`js/labs/interiors/look.js`).
- Edytor sceny: „Otwórz w laboratorium” dla Pokoju z kafelkami prowadzi do laboratorium wnętrz.

### Zmienione
- Pokój z kafelkami: panele równo wzdłuż szerokości i głębokości (pokój prostokątny), `DEFAULTS` i `PARAMS` modelu;
  po usunięciu pokoju wspólne materiały nie trzymają zwolnionej mapy odbić.

## Program 0.125.0 — 2026-11-30 (pokój z kafelkami, chodzenie w pierwszej osobie)

### Nowe
- Gotowa scena **Pokój z kafelkami i wodą** (`tiledRoom`: strona startowa, menu SCENY, `play.html?scene=tiledRoom`):
  zamknięte pomieszczenie 8,1 × 8,1 × 3 m z białej, błyszczącej glazury, ciepłe panele świetlne pod sufitem, płytka
  woda (3 cm) na całej podłodze odbijająca pokój; ciepły wygląd kamery dołączony do sceny (zasób „Warm tiled room”).
- Model **Pokój z kafelkami** (rodzina Wnętrza, prefabrykat `interiors/tiled-room`, `js/models/interiors/tiled-room.js`):
  glazura MatKit, sufit tynkowany, panele 1,2 × 1,2 m z lampami; odbicia na kaflach z mapy otoczenia pokoju (liczona
  raz), woda — lustro z odbiciem sceny, zmarszczkami i Fresnelem; gniazda materiałów `tiles` i `ceiling`.
- Zachowanie **chodzenie w pierwszej osobie** (`walk`, `js/behaviors/land/walk.js`) i model **Gracz (pierwsza osoba)**
  (`humans/player`): W / S naprzód i wstecz, A / D w bok, mysz rozgląda się (kliknięcie widoku łapie wskaźnik, Esc go
  zwalnia; bez niego przeciąganie); chód 1,4 m/s, ściany i podłogi z modeli sceny (ślizg wzdłuż ściany), grawitacja.
  Gra: zachowanie z `firstPerson` stawia kamerę w oczach gracza (po Stop kamera wraca).
- MatKit: rodzaj **tiles** (glazura: liczba kafli, szerokość fugi, falistość powierzchni — kafle równo ułożone, tylko
  powierzchnia lekko falista) i gotowy materiał „Ceramic tiles (white, glazed)” — laboratorium materiałów 1.2.0.
- Podziemie bez jaskini: `env.cave: "none"` (edytor: Jaskinia → Bez jaskini; API `env`) — wnętrze, pomieszczenia stoją
  w scenie. Edytor sceny 0.62.0.

## Program 0.124.0 — 2026-11-30 (maszyna z Warsztatu w scenie)

### Nowe
- Laboratorium mechaniki 1.3.0: Warsztat → **Zapis** — maszyna ze stołu (części, połączenia, kable, węże) zapisuje się
  pod nazwą jako zasób `machine`; wybór z listy ją wczytuje; `MechanicsApi.ws.saved / saveAs / load / data`.
- Edytor sceny i gra: model **Maszyna z Warsztatu** (rodzina Maszyny, prefabrykat `mech/workshop`) — stół warsztatowy
  z zapisaną maszyną z pola zasobu (bez niego pusty stół); na razie model (stoi). Sprawdzone na czterech przykładach
  Warsztatu (obrót, przesuw, prąd, płyn) — tak samo jak w laboratorium.

### Zmienione
- Warsztat: stół, części, osie i obrysy połączeń (łańcuch, pas, korbowód) w jednym miejscu bez interfejsu
  (`js/labs/mechanics/workshop/parts.js`, z budową całej maszyny z zapisu) — ten sam kod w laboratorium i w scenie.

## Program 0.123.0 — 2026-11-30 (stanowisko chemiczne w scenie)

### Nowe
- Laboratorium chemiczne 0.4.0: **Sprzęt → Zapis** — stanowisko (szkło z zawartością, statywy z łapami, termometry, korki
  z rurkami, chłodnice, mieszadła) zapisuje się pod nazwą jako zasób `chemistry`; wybór z listy je wczytuje;
  `ChemApi.saved / saveAs / load`.
- Edytor sceny i gra: model **Stanowisko chemiczne** (rodzina Chemia, prefabrykat `chem/setup`, ikona kolby w „Dodaj
  model”) — stół z półkami odczynników, palnik i zapisane stanowisko z pola zasobu (bez niego sam stół); ciecz
  w spoczynku z barwą z zawartości (równowaga liczona raz), palnik zgaszony; na razie model — bez reakcji w grze.

### Zmienione
- Budowa naczyń (szkło, obraz cieczy, korek i etykieta odczynnika, półki, zawartość z zapisu) wspólna dla laboratorium
  i sceny: `js/scene/chemistry.js`; sprzęt (statywy, termometry, korki, biureta) przeniesiony do zachowań chemii
  `js/behaviors/land/chem/rigs.js` (było `js/labs/chemistry/rigs.js`); stół ChemKit bez pomieszczenia:
  `createBench({ room: false })`.

## Program 0.122.0 — 2026-11-30 (mur z laboratorium materiałów budowlanych w scenie)

### Nowe
- Laboratorium materiałów budowlanych 0.3.0: **Katalog → Zapis** — to, co stoi na płycie (cegły na zaprawie, deski,
  posadzki), zapisuje się pod nazwą jako zasób `masonry`; wybór z listy wczytuje mur; `BuildingApi.saved / saveAs / load`.
- Edytor sceny i gra: model **Mur** (rodzina Materiały budowlane, prefabrykat `building/masonry`, nowa ikona w „Dodaj
  model”) — zapisany mur z pola zasobu, bez niego ściana przykładowa; na razie model (bez schnięcia tynku w grze).

### Zmienione
- Układanie elementów z przyciąganiem przeniesione z laboratorium do BuildKit (`js/models/building/builder.js`, było
  `js/labs/building-materials/place.js`), z budową z listy (`encodeElements`, `placeElements`, `exampleWall`,
  `buildMasonry`) — wspólne dla laboratorium i sceny.

## Program 0.121.6 — 2026-11-30 (scena nie skacze przy wczytywaniu)

### Poprawione
- Przy wczytywaniu laboratorium scena od razu zostawia miejsce na oba panele (w szerokościach zapamiętanych
  w przeglądarce — `ui/shell/menubar.js` ustawia `--dockL`, `--dockR` na początku strony), zamiast zajmować całą szerokość
  i zwężać się, gdy pojawią się panele (`ui/shell/windows.css`, `body.lmWinReady` od `ui/shell/windows.js`). Na telefonie
  scena od pierwszej klatki bez odstępów.

## Program 0.121.5 — 2026-11-30 (menu OPCJE bez Wyglądu)

### Usunięte
- Sekcja **Wygląd** (Automatycznie / Dzień / Noc) z menu OPCJE (`ui/shell/menubar.js`): motyw zmienia przycisk słońce /
  księżyc na prawym końcu paska menu (bez zmian).

## Program 0.121.4 — 2026-11-30 (bez migania surowych okien przy wczytywaniu)

### Poprawione
- Przy wejściu do laboratorium przez chwilę widać było w rogu surową zawartość okna (np. podpisy Wydajności bez liczb),
  zanim `ui/shell/windows.js` przeniósł je do panelu: okno jest niewidoczne, dopóki skrypt okien go nie przejmie
  (`ui/shell/windows.css`).

## Program 0.121.3 — 2026-11-30 (okno z menu wychodzi spod zakładki)

### Poprawione
- OPCJE → Okna: okno otwarte, ale schowane w innej zakładce panelu, po kliknięciu wychodzi na wierzch (panel przełącza się
  na jego zakładkę, rozwija je i przewija do niego); wcześniej kliknięcie je zamykało. Tak samo `LabWindows.show` i
  `LabWindows.toggle`.

## Laboratoria: porządek w nazwach i sekcjach — 2026-11-30

### Zmienione
- Okna z opisem jako danymi mają wszędzie jedną nazwę **JSON** (było „Opis (JSON)” — myliło się z oknem Opis —
  i „Definicja (JSON)”): miasto 1.3.9, materiały 1.1.5, efekty dźwiękowe 1.3.1, mowa 1.0.2, UI gry 1.7.4.
- Sekcja **Widok** (szkielet, siatka, miarka; morze, woda, wymiary, siatka 10 m, siatka modelu) w oknie **Kamera**, nie
  w głównym oknie laboratorium: człowiek 1.3.4, życie 1.5.4, pojazdy — woda 1.6.4.
- Budynki 1.4.2: sekcja ze stanem modułu (zbudowany, hologram, zablokowany, postęp budowy) nazywa się **State**
  (było „View” — to stan modelu, nie widok kamery).

## Program 0.121.2 — 2026-11-30 (okna nie bledną po kilku sekundach)

### Usunięte
- Przygaszanie okien po kilku sekundach bez ruchu myszy (pozostałość po laboratoriach Space, `LabKit.autoHideWindows`,
  i własna kopia w laboratorium pojazdów wodnych): zawartość paneli zostaje widoczna. Wersje laboratoriów, które to
  miały: pojazdy — woda 1.6.3, kosmos 1.11.2, ląd 1.25.2; układy 1.5.3, ciała niebieskie 1.5.4, budynki 1.4.1,
  edytor stworów 1.4.2, muzyka 1.4.1, powierzchnia 1.4.2, życie 1.5.3, człowiek 1.3.3. Klawisz H nadal chowa okna.

## Program 0.121.1 — 2026-11-30 (ikonki sekcji, obraz w laboratorium sztuki od razu dopasowany)

### Zmienione
- Ikonki przed tytułami okien standardowych (`ui/shell/windows.js`): Opis, Kamera, Światło i pogoda, Wydajność — rysunki
  liniowe w kolorze tytułu; okno laboratorium może wskazać jedną z nich przez `data-icon`.

### Poprawione
- Laboratorium sztuki 1.3.1: obraz po wczytaniu mieści się w scenie (dopasowywał się, zanim panele ustawiły scenę, i
  wychodził poza nią do kliknięcia „Fit”); dopóki obrazu nie przybliżono ani nie przesunięto ręcznie, zmiana rozmiaru
  sceny dopasowuje go od nowa.

## Program 0.121.0 — 2026-11-30 (panele jako karty, zwijane sekcje i zakładki, scena jako karta)

### Zmienione
- Panele laboratoriów (`ui/shell/windows.js`, `windows.css`; właściciel, 2026-11-30): lewy i prawy panel to karty od paska
  narzędzi do paska informacji, z odstępem od krawędzi (`--gap`), zaokrąglonymi rogami (`--rp`) i cieniem, jak boczne
  menu strony startowej; to, co się nie mieści, przewija się w karcie.
- Okno w panelu to sekcja zwijana do tytułu (▴ / ▾ albo kliknięcie tytułu; zapamiętane w przeglądarce).
- Zakładki u góry panelu, gdy po jednej stronie są 4 okna lub więcej — jedna grupa naraz: Kamera, Światło i Wydajność to
  „Widok”, okna z tym samym `data-tab` — jedna grupa, reszta — każde okno osobno (np. edytor sceny: Właściwości · Lekarz
  sceny · Widok; laboratorium mechaniki: Opis · Warsztat · Przedmioty · Ustawienia · Element).
- Scena (strony z `body.viewFits` — edytor i laboratoria 3D) to karta w tym samym stylu: między panelami, a bez paneli
  (okna pływające) — na całą szerokość. Przypięta konsola — też karta, między panelami.
- Przełączniki **Środek | Całość** i **Okna | Panele** usunięte: środek dopasowuje się do paneli, a pojedyncze okno
  odpina i przypina pinezka na jego pasku. Okna, które stary przełącznik zostawił pływające, wracają raz do paneli.
- Telefon w pionie bez zmian (podgląd na całą szerokość, szuflada okien).
- Doktor modeli 1.14.1: scena w karcie między panelami jak w laboratoriach (`body.viewFits`, rozmiar z `LabView.size()`;
  wcześniej rysował na całym oknie, a w odstępach przy panelach było widać jego tło).

## Program 0.120.1 — 2026-11-30 (czysta podmiana materiału w scenie)

### Zmienione
- Pole `materials` obiektu (`js/scene/materials.js`): podmiana czysta — nowy materiał bez nakładek shadera modelu
  (porostu pod wodą, barwy nóg platformy od wysokości; w 0.120.0 przechodziły na nowy materiał). Z gniazda zostaje tylko
  strona rysowania (dwustronne płyty kadłuba i pokładu).

## Program 0.120.0 — 2026-11-30 (silnik bez laboratoriów, jednostki w jednym miejscu, budowle na MatKit)

### Nowe
- **Silnik bez laboratoriów:** świat 3D i pętla gry wyjęte z edytora do `js/engine/` (`world.js`, `play.js`,
  `input.js`, `play-ui.js`; teksty gry `i18n.js`) — edytor używa tego samego kodu. Jedno wejście dla gier
  `js/engine/game.js` (`createGame`: `load`, `start`, `stop`, `act`, `control`, `frame`). **Strona gry `play.html` 0.1.0**
  (`?scene=<id>` — gotowa scena, `?saved` — scena z edytora, plik `.json` wybrany albo upuszczony; kliknięcie — start,
  Esc — stop; `window.game`). API silnika w jednym miejscu: `docs/guides/engine-api.md`.
- **Jednostki i skala:** `js/core/units.js` — 1 jednostka = 1 m na lądzie i wodzie, skala kosmosu w scenie (promień ciała,
  skala układu, metry planety) i stałe fizyczne (g, gęstość powietrza, wody słodkiej i morskiej, ciśnienie). Kity,
  zachowania, scena bazowa, prefabrykaty i laboratorium skali biorą je stąd (wartości bez zmian, sceny bez zmian).
- **Materiały w scenie:** pole `materials` obiektu (`{ gniazdo: 'preset:rusty' | zasób „material” }`,
  `js/scene/materials.js`) podmienia materiał gniazda modelu; w API (`set` z `materials`, polecenie `materials`)
  i w oknie Właściwości edytora.

### Zmienione
- Budowle 1.7.0 — pierwsza rodzina na MatKit: duże powierzchnie (kadłub, pokład, nadbudówki, dźwigi, silosy, nogi, beton,
  bloki falochronu, kamień, pale, nawierzchnia) z generatora laboratorium materiałów (było: jedna tekstura brudu), UV
  w metrach `js/render/materials/metric-uv.js`; drobne części bez zmian. Porównanie zrzutów (platforma, nabrzeże,
  falochron, po trzy ujęcia) — wygląd jak przedtem; wzorzec doktora odświeżony.
- Laboratorium skali 1.1.10: podpowiedź o skali sceny z `js/core/units.js`.
- Edytor sceny 0.61.0: przycisk **Graj jako gra** (strona gry w nowej karcie), materiały gniazd modelu w oknie
  Właściwości; gra z `js/engine/` (szczegóły: `editor/CHANGELOG.md`).

## Program 0.119.2 — 2026-11-30 (chemia po przeglądzie doktorem, dwie reguły doktora dla szkła)

### Zmienione
- Laboratorium chemiczne 0.3.1 — poprawki modeli ChemKit (`js/models/chem/`; te same w Tornado.io 0.47.2):
  - szkło: ścianki zwrócone na zewnątrz (przekrój naczynia był odwrócony — tylna warstwa rysowała bliższe ścianki,
    a słabsze odbicia padały na przednie);
  - łapa do biuret: belka za szczękami (biureta przechodziła przez nią), zewnętrzna szczęka trzyma się belki bokiem
    (była w powietrzu 2 cm od niej, wewnętrzna — schowana w belce);
  - łapa uniwersalna: ramię kończy się w widełkach (było na ich ściance), okładziny z zaokrąglonymi końcami (były otwarte);
  - kranik biurety: nakrętka kluczyka na końcu trzpienia (była w środku kurka), uchwyt przy trzpieniu (4 mm od niego);
  - łyżeczka szpatułki i rura palnika widoczne z obu stron;
  - łuczywko: żar bez wspólnej ścianki z drewienkiem, kula rozbłysku (2 m) ukryta, dopóki nie „pyknie”;
  - trójnóg (osobny przedmiot obok palnika) i ściana pomieszczenia (tło) oznaczone dla doktora.
- Doktor modeli 1.14.0: `zfight` pomija pary części, z których żadna nie zapisuje głębi (szkło w dwóch warstwach nie
  migocze — decyduje kolejność rysowania), `hidden` — części wewnątrz przezroczystej bryły (widać je przez nią). Nowe
  stanowisko testowe `test/glass`. Wzorzec: chemia bez ostrzeżeń i błędów (zostały informacje „sliver”); pływak
  wskaźnika poziomu i rotametru nie jest już „schowany” w szklanej rurce (fałszywa informacja); reszta modeli bez zmian.

## Program 0.119.1 — 2026-11-30 (laboratorium materiałów budowlanych pod nową nazwą, zegar, doktor dla chemii i BuildKit)

### Zmienione
- Laboratorium materiałów budowlanych 0.2.1: plik `labs/building-materials.html` (było `labs/building.html` — myliło się
  z laboratorium budynków `labs/buildings.html`), skrypty `js/labs/building-materials/`, arkusz
  `ui/pages/building-materials.css`, dokument `docs/labs/building-materials.md`. W Tornado.io nazwa zostaje `building`.
- Tamże: zegar nie cofa się po otwarciu strony (pierwsza klatka miała ujemny krok czasu — przy przyspieszeniu × 86 400
  zegar pokazywał „-1 d -1 h”). Ta sama poprawka w Tornado.io (0.47.1).

### Nowe
- Doktor modeli 1.13.0: modele laboratorium chemicznego (`tools/doctor/sources/chem.js`: 13 naczyń, palnik, statyw,
  3 uchwyty, przyrządy, łuczywko, stół) i materiałów budowlanych (`building-materials.js`: 24 cegły, 4 deski,
  5 posadzek); wzorzec uzupełniony. BuildKit czysty (jedna informacja „sliver”); ChemKit ma zgłoszenia do przejrzenia.

## Program 0.119.0 — 2026-11-30 (z Tornado.io: laboratorium chemiczne, laboratorium materiałów budowlanych, Warsztat w mechanice)

Przeniesione z Tornado.io (zmiany od ostatniego przeniesienia: Tornado.io 0.35.0–0.47.0); liczby w laboratoriach te same
co w Tornado.io (pokaz pasty do zębów dla słonia, przykładowa ściana, przykład w Warsztacie, kamera przy zegarze).

### Nowe
- **Laboratorium chemiczne** 0.3.0 (`labs/chemistry.html`, kategoria Materiały i grafika): szkło (zlewki, kolby, kolba
  okrągłodenna z chłodnicą, menzurka, biureta, probówka, lejek z sączkiem), palnik Bunsena z trójnogiem, statywy
  z uchwytami, termometr, korki, mieszadło magnetyczne z grzaniem; chemia roztworów (pH z bilansu ładunków, osady,
  gazy, piana, ciepło, destylacja, łuczywko), ciecz z załamaniem i pochłanianiem, przelewanie strugą; pokazy.
  ChemKit `js/models/chem/`, chemia `js/behaviors/land/chem/chem.js`, wygląd `js/render/chem/`. `ChemApi`.
- **Laboratorium materiałów budowlanych** 0.2.0 (`labs/building.html`, Materiały i grafika): cegła po cegle na zaprawie
  (siatka murarska, obracanie, wzory wiązania jako podpowiedź), deski, posadzki, tynk pacą, wygładzanie, szlifowanie,
  malowanie wałkiem, schnięcie w czasie, zużycie materiałów. BuildKit `js/models/building/`, schnięcie
  `js/behaviors/land/building/curing.js`. `BuildingApi`.
- Mechanika 1.2.0: tryb **Warsztat** (pusty stół: części z katalogu łączone portami — napęd obrotowy, przesuw, prąd,
  płyn, światło; edycja i usuwanie części, zapis w przeglądarce; `MechanicsApi.ws`), stanowisko **kamera i monitor**
  (obraz z kamery filmującej zegar, `MechanicsApi.video()`), lustro stojące obrotowe 1,5 m z odbiciem na żywo,
  przedmiot **śruba z nakrętką** (gwint ISO, dokręcanie z napięciem wstępnym, kategoria Połączenia). Nowe skróty
  Warsztatu (L, R, Del, Esc) w Pomoc → Klawiszologia.
- Wspólne: `js/labs/shared/lab-stage.js` — scena bazowa dla laboratorium z własnym rendererem (laboratoria z Tornado.io);
  `vendor/three/addons/objects/Reflector.js` (r186); pasek narzędzi: opisana kontrolka `.ctl` (etykieta, lista,
  odczyt) w `ui/shell/bars.css`.
- Doktor modeli 1.12.1: warianty kamery, monitora, lustra stojącego i śruby z nakrętką (wzorzec uzupełniony; śruba
  z nakrętką — tylko informacja „sliver” w podkładce z otworem).

### Zmienione
- Napęd (`drive.js`): tarcie spoczynkowe — przy wybiegu z hamulcem prędkość zatrzymuje się na zerze zamiast drgać.
- MatKit: deski bez łączeń czołowych (`butt: 0`).
- Słownik mechaniki: nowe części `lang-en/workshop.js`, `video.js`, `fasteners.js`; „Wysokość osi” → Axis height,
  „Skok” → Lead. Złącza gwintowe dopisane do `js/models/mech/fasteners.js` (obok śrub mocujących).

## Program 0.118.2 — 2026-11-28 (grupy laboratoriów: teren z powierzchnią, efekty, życie, postacie SDF)

### Zmienione
- Grupa terenu: ląd · jaskinie · **powierzchnia** — laboratorium powierzchni 1.4.1 ma na pasku przełącznik grupy,
  przeszło z kategorii Kosmos do Świat (za jaskiniami) i ma tło kafelka jaskiń. Zostaje osobnym laboratorium (glob,
  ląd na kuli, niebo układu, zejście, jazda, baza — tego ląd nie ma; punkt w `TODO.md` rozliczony).
- Grupa **efektów**: efekty (kosmos) · efekty na lądzie — przełącznik środowiska był już na pasku; teraz efekty na
  lądzie (1.0.6) mają własny kafelek na stronie startowej (ognisko, tło laboratorium efektów) i pozycję w menu,
  a obie strony wspólną poświatę (`--cat-effects`) i podświetlenie (efekty 1.4.3).
- Grupa **życia**: życie · edytor stworów · człowiek (1.5.2, 1.4.1, 1.3.2) — przełącznik grupy na pasku, wspólne tło
  kafelków, poświata `--cat-life`.
- Grupa **postaci SDF i pixel art**: Kostnica SDF · SDF Walkers · generator zombie (1.1.2, 0.23.9, 1.2.2) — przełącznik
  grupy na pasku, wspólne tło kafelków, poświata `--sdf` (nowy token, oba motywy); generator zombie przeszedł
  z kategorii Materia do Życie, za SDF Walkers.

## Program 0.118.1 — 2026-11-28 (telefon: pasek menu i boczne menu strony startowej)

### Poprawione
- Pasek menu na telefonie w pionie (do 640 px): samo logo (bez napisu), nazwa laboratorium skrócona z „…”, wersje na
  górze menu Pomoc; Pomoc, wygląd i język zostają na prawym końcu (wcześniej wypadały poza ekran). Menu otwierają się
  na całą szerokość ekranu pod paskiem.
- Pasek narzędzi na telefonie przewija się w bok (palcem), jak rząd zakładek — wcześniej część przycisków była poza
  ekranem.
- Strona startowa na ekranie do 900 px: boczne menu (sekcje, edytor, kategorie) jako szuflada otwierana przyciskiem ☰
  obok wyszukiwania; zamyka ją tło, Esc albo wybór sekcji lub kategorii.

## Program 0.118.0 — 2026-11-28 (telefon w pionie: podgląd na górze, okna w szufladzie)

### Poprawione
- Na telefonie w pionie (ekran do 640 px) podgląd 3D był niewidoczny: oba boczne panele zajmowały całą szerokość,
  a na scenę zostawało 0 px. Teraz podgląd jest na górze na całą szerokość, a wszystkie okna są w jednej szufladzie na
  dole — rząd zakładek (jedno okno naraz) i przycisk ▴ / ▾, który wysuwa ją do około połowy ekranu (podgląd się
  zmniejsza, ale zostaje widoczny) i zsuwa do samych zakładek. Konsola przypięta na dole stoi na szufladzie. Panele,
  ich uchwyty i przełączniki Okna | Panele oraz Środek | Całość są tam schowane; ułożenie okien na szerszym ekranie
  zostaje bez zmian. Wszystkie laboratoria 3D z oknami i edytor sceny.

## Program 0.117.2 — 2026-11-28 (pasek menu: Pomoc, wygląd i język jak na stronie startowej)

### Zmienione
- Pasek menu na każdej stronie (laboratoria, narzędzia, edytor): na prawym końcu, jak na stronie startowej i w tej samej
  kolejności, okrągłe przyciski-ikony z podpowiedziami — Pomoc (otwiera menu Pomoc; zniknęło z rzędu menu), wygląd
  (trzy tryby: automatycznie → dzień → noc) i język (globus z plakietką AUTO / PL / EN: automatycznie → polski →
  angielski). Język przeniesiony z OPCJE na globus.
- Miniatura linków `assets/og-image.jpg`: nowa strona startowa (jasny canvas, Szybki dostęp).
- Strona startowa: pod nazwą GameLaboratory w bocznym menu numer wersji programu zamiast hasła „Buduj. Testuj. Graj.”.

## Laboratorium mechaniki 1.1.2 — 2026-11-28

### Zmienione
- Słownik polski → angielski podzielony według części laboratorium: `js/labs/mechanics/lang-en/` (wspólne fragmenty,
  strona i okna, transmisja, maszyna, elektryka, energia, sygnały, płyny, optyka); `lang-en.js` je składa.

## Edytor sceny 0.60.2 — 2026-11-28

### Zmienione
- Pasek menu: Pomoc, wygląd i język jako ikony na prawym końcu (jak na stronie startowej).

## Program 0.117.1 — 2026-11-28 (przegląd ostrzeżeń doktora w mechanice z Tornado.io; sprawdzanie składni)

### Poprawione
- Modele mechaniki (z Tornado.io): pompa zębata miała wał, źródło LED wspornik, a zbiornik nóżki tylko w komentarzu
  (polecenie doklejone za komentarzem — nie wykonywało się); uchwyt V lasera nad słupkiem; ramię uchwytu lustra sięga
  słupka; podpora dźwigni regulatora Watta stoi na łapie podstawy (widełki szersze od dźwigni); wałek enkodera sięga
  tarczy kodowej; sworzeń zatrzasku wystaje 1 mm z tyłu płyty. Odbiornik bariery optycznej i styk pod pokrywą
  przekaźnika — oznaczone jako zamierzone (`doctorOk`).
- Sprawdzanie składni przy wypchnięciu (`check.yml`): `node --check plik.js` w Node 22 przepuszczał moduł ES z błędem
  składni (wykrywanie modułu) — moduły sprawdzane teraz jako moduły (`--input-type=module`). Wszystkie 569 plików czyste.

## Doktor modeli 1.12.0 — 2026-11-28

### Zmienione
- `floating`: przezroczyste bryły też trzymają (pokrywa na obudowie w przekroju, styk pod przezroczystą pokrywą) —
  tylko zamknięte bryły, które są rzeczami: nie pręty (wiązka światła, struga), nie poświaty, nie słabe objętości.
- `zfight` przy `opts.ground`: pomija ściany leżące na gruncie spodem do niego (nigdy niewidoczne).
- `floating`: główna bryła nie może być grupą oznaczoną jako osobna (`doctorOk = 'floating'` — drugie urządzenie obok
  modelu); wtedy główna jest największa z pozostałych.
- Stanowisko testowe: gałka na szklanej skrzynce (nie zgłoszona), lampa na wiązce światła (zgłoszona); nowe
  `test/ground` — stropy w jednej płaszczyźnie zgłoszone, spody na gruncie nie; urządzenie osobne nie jest główną bryłą,
  klocek wiszący obok zgłoszony.

## Laboratorium mechaniki 1.1.1 — 2026-11-28

### Poprawione
- Przedmioty: puszki przycisków przy przekaźnikach (czasowym i sygnałowym) nie wchodzą w przekaźnik ani w siebie (osobne
  urządzenia na stole — `doctorOk`);
  płyta regulatora PID z wycięciem 45,5 × 45,5 mm (DIN 43700); blaszka chorągiewki bariery od piasty.

## Program 0.117.0 — 2026-11-28 (mechanika z Tornado.io: poprawki i nowe elementy; doktor — złożenie)

Uzupełnienie kopii z Tornado.io (mechanika 0.12.0–0.20.0, doktor): poprawki tego, co już było, i nowe rzeczy.

### Zmienione (poprawki w skopiowanych częściach)
- MechKit: faza wyciągnięć do środka — obrys i otwory mają wymiar nominalny (zęby współpracujących kół i wały w otworach
  już w siebie nie wchodzą); faza drobnych zębów ograniczona. Oprawa UCP z prawdziwą wkładką łożyskową (otwór na wał)
  i płaskimi łapami, widełki przegubu z oczkami na kubki łożysk (zasięg 70 mm), wały z wpustem tylko pod piastami,
  mostek zacisku hamulca na obudowach klocków, porty w danych części (`userData.ports`: dziedzina i złącze).
- Napęd (`drive.js`): sprawdzanie złączy portów, sprawność przegubu Cardana od kąta łamania; fizyka (`physics.js`):
  rozłączanie połączeń (luźne części), sprężyna miękka tylko, gdy krok ją stabilnie liczy; `contact.js` — zderzenie
  brył 3D (`meshClash`), listwa w strefie luzu.
- Układ silnika: łożyska kulkowe w ściankach i deklach, igiełkowe w satelitach, wał 4 przed słupkiem podpory wału 5,
  wał 9 od piasty widełek, cieńsze rowki łoża — maszyna bez kolizji modeli.

### Dodane
- MechKit: zamiana ruchu (listwa, suwak, korbowód, śruba kulowa / trapezowa z nakrętką — `motion.js`), śruby mocujące
  (`fasteners.js`), łożyska toczne i ślizgowe (`bearings.js`); kity ClockKit, FluidKit, OptiKit, mechanizmy, czujniki,
  przekaźniki, regulatory, akumulator (`js/models/mech/`) z zachowaniami w `js/behaviors/land/mech/`; LiquidKit
  (`js/render/fluid/liquid.js`) i wiązki światła (`js/render/optics/beams.js`).
- Układ silnika (model i zachowanie, także w scenie): korba → suwak z listwą → zębnik na śrubie kulowej → nakrętka;
  każda część stała przykręcona śrubami, luźne części (przewracanie od momentu reakcji, obudowa przekładni jak wahadło)
  i siły promieniowe w łożyskach (przesuw luźnych opraw: napięcie pasa, przeskok łańcucha, wyjście zębów z przyporu);
  przekaźnik czasowy KT1 w obwodzie (bez automatyki — zmostkowany).
- Doktor modeli 1.11.0: test `clash` — w złożeniu część jednego modelu wchodzi w zamkniętą bryłę innego (głębiej niż
  0,3 mm); `python3 tools/doctor.py --scene <strona>` z `window.LabScene`; nowe przedmioty mechaniki w źródłach
  (`MECH_VARIANTS`).

## Laboratorium mechaniki 1.1.0 — 2026-11-28

### Dodane
- Przedmioty w kategoriach planu (1–6, „w planie” dla pustych): zamiana ruchu i łożyska, sprężyny, koło zamachowe,
  akumulatory, dźwignie, zapadka, wychwyt z wahadłem, regulatory (PID, Watta), przekaźniki, czujniki, płyny (rury,
  węże, źródła, pompy, zawory, rozdzielacz, siłownik, zbiorniki, dysze, przenośnik), optyka (lustro, soczewki,
  pryzmaty, laser, LED, fotodioda) — 75 przedmiotów.
- Maszyna i Fizyka: zegar — regulator obok łoża (kamery „Zegar”, „Wychwyt zegara”), czujniki B1–B3, przekaźnik KT1
  i PID U1, stanowisko zatrzasku z wyzwalaczem, stanowisko hydrauliczne z podajnikiem, fontanna, stół optyczny;
  kliknięcie śruby — odkręca ją, przycisk **Reset mocowań** w oknie Machine; w oknie Opis mocowania, luźne części,
  przeguby Cardana (sprawność, luz, kolizje w obrocie), suwak, zębnik i nakrętka.
- Dwa języki: dane przedmiotów i maszyny po angielsku słownikiem (`lang.js`, `lang-en.js`), teksty strony po polsku
  z `data-pl`.
- `MechanicsApi`: `clock`, `runClock`, `windClock`, `bolts`, `boltsScreen`, `device`, `simulate`, `pid`; `window.LabScene`
  dla doktora.

## Edytor sceny 0.60.1 — 2026-11-28

### Zmienione
- Układ silnika w scenie z poprawkami i nowymi częściami z laboratorium mechaniki (łożyska, śruby, korba z listwą
  i śrubą kulową; fizyka luźnych części i sił w łożyskach).

## Program 0.116.3 — 2026-11-27 (boczne menu: Sceny przed Laboratoriami)

### Zmienione
- Boczne menu strony startowej: Sceny przed Laboratoriami (jak sekcje na stronie).

## Program 0.116.2 — 2026-11-27 (Szybki dostęp w jednym rzędzie)

### Zmienione
- Szybki dostęp: trzy najczęściej otwierane zamiast czterech — z przypiętym i ostatnio otwartym pięć kafelków, jeden
  rząd.

## Program 0.116.1 — 2026-11-27 (strona startowa: własna podpowiedź kafelka)

### Zmienione
- Podpowiedź kafelka to własna karta zamiast dymka przeglądarki: nazwa, plik i wersja, pełny opis, kategoria (w jej
  kolorze), rodzaj i kit, frazy jako plakietki; na scenach — „Otwórz w edytorze →”. Pokazuje się obok kafelka (z prawej,
  a gdy brak miejsca — z lewej), po krótkiej chwili; przechodząc z kafelka na kafelek — od razu; także przy fokusie
  z klawiatury. Znika przy przewijaniu, kliknięciu i przeciąganiu kafelków.

## Program 0.116.0 — 2026-11-27 (strona startowa: kwadratowe kafelki)

### Zmienione
- Strona startowa: kafelki laboratoriów, narzędzi, scen i Szybkiego dostępu są kwadratowe (jak na zrzucie Canvas) —
  obrazek i nazwa; opis, plik i wersja, kategoria i kit oraz frazy są w podpowiedzi kafelka. Plakietka „Najczęściej
  otwierane” skrócona do „Najczęściej · n×”.
- Mniejszy baner (niższy, mniejszy tytuł i opis) i mniejsze przyciski w nim.

## Program 0.115.6 — 2026-11-27 (pole tekstowe raz, kolory NeuroLabPA z tokenów)

### Zmienione
- Pole tekstowe w panelu (`.panel textarea`) raz, w `ui/style/sea.css` — było w laboratoriach miasta 1.3.8, materiałów
  1.1.4 i UI gry 1.7.3; laboratorium drzewek 1.1.1 zmienia tylko zaokrąglenie. Sprawdzone porównaniem stylu: w żadnym
  z ośmiu laboratoriów z tym motywem nic się nie zmieniło.
- Strony z NeuroLabPA — kolory z motywu zamiast własnych: SDF Walkers 0.23.8 (czerwień „krwi” i odrzuceń → `--err`, tło
  wybranych znaczników, szachownica arkusza, uchwyt okna sieci; usunięte niewidoczne zielone cienie przycisków),
  laboratorium języka 0.24.3 (czerwień ograniczeń i przeuczenia → `--err`, podświetlenia tokenów i wiadomości → akcent
  i `--info`; usunięte dwa nadpisywane tła), laboratorium obrazów 0.29.3 (schemat sieci: wejście/wyjście, kształty,
  połączenia rezydualne → akcent i `--info`). Pole do rysowania zostaje jasne w obu motywach.

## Program 0.115.5 — 2026-11-27 (przegląd CSS: powtórzenia i kolory)

### Zmienione (porządek, bez zmiany wyglądu — sprawdzone porównaniem stylu każdego elementu przed i po)
- Reguły z tym samym selektorem w jednym pliku połączone w jedną: SDF Walkers 0.23.7 (`walkers.css` — 13 reguł: dawny
  wygląd NeuroLabPA i nadpisanie GameLaboratory w jednym miejscu), laboratorium języka 0.24.2 (`.btn`), Pixel Studio
  1.2.1 (`.pix`, `.loader .go`), strona startowa (`h2::after`), pasek menu (`#lmDialog .emNode`); usunięta nieużywana
  `.emSide`.
- `* { box-sizing: border-box }` raz, w `ui/style/base.css` (było w `sea.css`, `space.css` i `start.css`).
- Laboratoria życia 1.5.1 i człowieka 1.3.1 miały dwa identyczne arkusze — teraz jeden wspólny `ui/pages/lifekit.css`
  (`life.css` i `human.css` usunięte).
- Siatka map materiału (`#maps`, `.mapTile`) z laboratoriów materiałów 1.1.3 i miasta 1.3.7 — raz, w `ui/style/sea.css`.

### Poprawione
- Dzień w SDF Walkers, laboratorium języka 0.24.2 i obrazów 0.29.2: pola wyboru, suwaki i listy były ciemne (strona
  wymuszała `color-scheme: dark`); tło karty ładowania, przycisk w oknie sieci i cień okna — z tokenów.
- Kolory zamiast dawnego złota i wpisanych czerwieni — z tokenów: Pixel Studio 1.2.1 (ocena, wagi uwag, karta
  ładowania), laboratorium układów 1.5.2 (obwódka etykiety), Kostnica SDF 1.1.1 (błąd).

## Program 0.115.4 — 2026-11-27 (przycisk Pomocy: kolor po najechaniu)

### Poprawione
- Strona startowa: przycisk Pomocy po najechaniu zmienia kolor ikony i obwódki jak przyciski obok (jego zwykły
  wygląd miał silniejszy selektor niż reguła najechania).

## Program 0.115.3 — 2026-11-27 (bardziej nasycone tło akcentu)

### Zmienione
- Jasne tła akcentu bardziej nasycone i przesunięte z łososiowego różu w stronę pomarańczu: tło wybranych przycisków,
  zakładek i pozycji (`--accentSoft`: Dzień 20 %, Noc 24 % nasyconego pomarańczu zamiast 12 / 15 % łososiowego) i
  baner strony startowej (`--hero1`, `--hero2`). Sam akcent `#F47D50` bez zmian.

## Program 0.115.2 — 2026-11-27 (Szybki dostęp: cztery najczęściej otwierane)

### Zmienione
- Strona startowa, Szybki dostęp: cztery najczęściej otwierane laboratoria zamiast dwóch — razem z przypiętym
  i ostatnio otwartym sześć miejsc, dwa pełne rzędy po trzy.

## Program 0.115.1 — 2026-11-27 (przyciski: kolejność i trzy tryby)

### Zmienione
- Strona startowa: przyciski w prawym górnym rogu w kolejności Pomoc, wygląd, język.
- Przycisk wyglądu (strona startowa i pasek menu laboratoriów) ma trzy tryby, po kliknięciu kolejno: automatycznie
  (jak w systemie) → dzień → noc; ikona pokazuje wybrany tryb (koło w połowie wypełnione, słońce, księżyc),
  podpowiedź — wybrany i następny.
- Przycisk języka na stronie startowej ma trzy tryby jak OPCJE → Język: automatycznie (jak w przeglądarce) → polski →
  angielski; plakietka na globusie: AUTO, PL albo EN.

## Program 0.115.0 — 2026-11-27 (strona startowa: wyszukiwanie u góry)

### Dodane
- Strona startowa: pasek wyszukiwania u góry, obok przycisków-ikon (jak na zrzucie Canvas) — szuka w nazwach, opisach
  (po polsku i angielsku), frazach i plikach laboratoriów i narzędzi oraz w nazwach i opisach scen; pierwszy wynik
  przewija się w widok. Zastępuje pole wyszukiwania pod nagłówkiem Laboratoria (frazy zostają tam). Strona przewija
  się pod pasem tła, więc nic nie prześwituje za paskiem i ikonami.

## Program 0.114.5 — 2026-11-27 (strona startowa bez konsoli)

### Zmienione
- Strona startowa bez konsoli: bez przycisku w prawym górnym rogu i bez okna (skrypt konsoli wczytują tylko strony
  laboratoriów i narzędzi; dziennik `LabLog` dalej zbiera wpisy). Zostają język, Pomoc i słońce / księżyc.

## Program 0.114.4 — 2026-11-27 (strona startowa: lewe menu jako panel)

### Zmienione
- Strona startowa: lewe menu to panel — odsunięty 16 px od krawędzi ekranu, zaokrąglony, z obramowaniem i cieniem jak
  pozostałe panele (`--sideGap`); treść i przypięta konsola zaczynają się za nim. Gdy menu nie mieści się w oknie,
  przewija się własnym paskiem, odsuniętym od zaokrąglonych rogów.

## Program 0.114.3 — 2026-11-27 (strona startowa: przyciski-ikony)

### Zmienione
- Strona startowa: przyciski w prawym górnym rogu to okrągłe ikony z podpowiedziami i lekkim cieniem (nowy token
  `--shadowSoft`) — język (globus z plakietką PL / EN), Pomoc (znak zapytania, otwiera menu), słońce / księżyc,
  Konsola (okno terminala; podświetlona, gdy otwarta).

## Program 0.114.2 — 2026-11-27 (przycisk języka)

### Poprawione
- Przycisk języka na stronie startowej (i OPCJE → Język w laboratoriach) nie działał, gdy w adresie była sekcja
  (`#labsSec` — po kliknięciu pozycji bocznego menu): przejście pod ten sam adres tylko przewijało, strona nie
  wczytywała się w nowym języku. Teraz przy niezmienionym adresie strona się przeładowuje (`reloadLang()`,
  `ui/shell/menubar.js`). Sprawdzone: z sekcją, z `?lang=` i bez — za każdym razem PL → EN.

## Program 0.114.1 — 2026-11-27 (strona startowa bez Opcji)

### Zmienione
- Strona startowa: bez menu Opcje w prawym górnym rogu — zostają język, Pomoc, słońce / księżyc i Konsola (Opcje są
  w laboratoriach).

## Program 0.114.0 — 2026-11-27 (strona startowa bez pasków)

### Zmienione
- Strona startowa bez paska menu, paska narzędzi i paska informacyjnego: boczne menu od góry do dołu, a w prawym górnym
  rogu mały zestaw — **Opcje**, przycisk języka (**PL / EN**, przełącza na drugi), **Pomoc**, słońce / księżyc i
  **Konsola** (`#labMenu.lmStart`). Logo, sceny, laboratoria, narzędzia i wersja są na samej stronie. Laboratoria
  bez zmian.

### Dodane
- OPCJE → Konsola → **Pokaż konsolę** — otwiera i zamyka konsolę na każdej stronie (`LabConsole.toggle()`, zdarzenie
  `labconsole:show`).

## Program 0.113.17 — 2026-11-27 (cienie: słabsze u góry i z lewej)

### Zmienione
- Cienie paneli (`--shadow`, `--shadowHi`, `--shadowBig`, Dzień i Noc): u góry i z lewej o połowę słabsze, na dole
  i z prawej jak dotąd — światło jak z lewej u góry. Przesunięte w prawo i w dół, ściągnięte ujemnym rozmyciem;
  wartości dobrane pomiarem (suma przyciemnienia tła przy każdej krawędzi: góra i lewa ≈ 50 % poprzedniej, dół
  i prawa ≈ 100 %).

## Program 0.113.16 — 2026-11-27 (mocniejsze cienie paneli)

### Zmienione
- Mocniejsze, dwuwarstwowe cienie pod wszystkimi panelami (`--shadow`, `--shadowHi`; Dzień i Noc): kafelki laboratoriów
  i scen, pole wyszukiwania, przyciski banera, pływające okna laboratoriów, konsola, listy menu, karta ładowania.

## Program 0.113.15 — 2026-11-27 (strona startowa: cień banera)

### Zmienione
- Strona startowa: baner (`section.hero`) ma mocniejszy, dwuwarstwowy cień — nowy token `--shadowBig` dla dużych
  paneli (Dzień i Noc); wcześniej ten sam co kafelki, przy dużym panelu ledwie widoczny.

## Program 0.113.14 — 2026-11-27 (strona startowa: kategorie jako plakietki)

### Zmienione
- Strona startowa: kategorie w bocznej kolumnie to plakietki (kropka i nazwa w kolorze kategorii), obok siebie, gdy się
  mieszczą; bez liczb — liczba laboratoriów i narzędzi w podpowiedzi. Wybrana kategoria — wypełniona swoim kolorem,
  biały napis.

## Program 0.113.13 — 2026-11-27 (strona startowa: Strona główna odznacza kategorię)

### Zmienione
- Strona startowa: pozycja „Strona główna” w bocznym menu też odznacza wybraną kategorię i przewija na górę (jak oba
  logo).

## Program 0.113.12 — 2026-11-27 (strona startowa: logo odznacza kategorię)

### Zmienione
- Strona startowa: kliknięcie logo GameLaboratory na pasku menu albo w bocznej kolumnie odznacza wybraną kategorię
  (wszystkie laboratoria wracają) i przewija na górę — bez przeładowania strony. Ponowne kliknięcie wybranej kategorii
  też ją odznacza (jak dotąd).

## Program 0.113.11 — 2026-11-27 (konsola: bez licznika na dole)

### Zmienione
- Konsola: bez licznika „pokazane / wszystkie” pod listą — liczby wpisów są na zakładkach rodzajów; lista sięga do
  dołu okna.

## Program 0.113.10 — 2026-11-27 (konsola: tylko zakładki z wpisami, filtr w opcjach)

### Zmienione
- Konsola: zakładka rodzaju bez wpisów się nie pokazuje (Wszystko — zawsze); gdy wybrany rodzaj nie ma już wpisów,
  wybór wraca na Wszystko. Wyczyść — na końcu rzędu zakładek.
- Wiersz filtra tekstu można ukryć: OPCJE → Konsola → Filtr tekstu (zapamiętane, dla wszystkich stron; ukryty filtr
  niczego nie filtruje).
- Przypinanie (okno / panel) i zamknięcie konsoli — po prawej stronie paska tytułu, także gdy konsola nie ma
  dodatkowych zakładek.

## Program 0.113.9 — 2026-11-27 (konsola: ikony wpisów, wysokość przeciąganiem)

### Zmienione
- Konsola: każdy wpis ma ikonę swojego rodzaju (ta sama co na zakładce; nazwa rodzaju w podpowiedzi) zamiast napisu
  BŁĄD / UWAGA / INFO.
- Konsola przypięta na dole: wysokość zmienia się przeciągnięciem jej górnej krawędzi, jak szerokość bocznych paneli
  (90 px – 75 % okna, dwuklik — domyślne 30 %); zapamiętana, ta sama na wszystkich stronach.

## Program 0.113.8 — 2026-11-27 (konsola: zakładki rodzajów z ikonami)

### Zmienione
- Konsola: rodzaj wpisów wybiera się zakładkami z ikonami zamiast listy rozwijanej — Wszystko, Błędy, Ostrzeżenia,
  Ładowanie, Informacje, Komunikaty; każda z ikoną w kolorze rodzaju i liczbą wpisów, wybrana na delikatnym tle
  akcentu, puste przygaszone (`ui/shell/console.js`, `console.css`).

## Program 0.113.7 — 2026-11-27 (strona startowa: konsola przy bocznym menu)

### Zmienione
- Strona startowa: konsola przypięta na dole zaczyna się przy bocznej kolumnie (menu), a nie przy lewej krawędzi
  ekranu (`ui/pages/start.css`); na wąskim ekranie, gdzie kolumny nie ma — od krawędzi.

## Program 0.113.6 — 2026-11-27 (strona startowa: biały napis zaznaczonej pozycji)

### Zmienione
- Boczne menu strony startowej: napis i ikona zaznaczonej pozycji są białe (`--onAccent`), także w motywie Dzień;
  akcent pod napisem mocniejszy (zanika dopiero za połową paska), żeby biały był czytelny także w dłuższych nazwach.

## Program 0.113.5 — 2026-11-27 (strona startowa: zaznaczona pozycja)

### Zmienione
- Boczne menu strony startowej: zaznaczona pozycja to pasek akcentu, który w prawo przechodzi w tło kolumny
  (wcześniej pełny pomarańcz z cieniem); tekst w kolorze tytułów.

## Program 0.113.4 — 2026-11-27 (strona startowa: boczne menu)

### Poprawione
- Boczne menu strony startowej: po kliknięciu „Laboratoria” podświetlały się „Sceny”. Podświetlenie wybierało
  ostatnią sekcję z listy menu nad linią, a Sceny stoją na stronie nad Laboratoriami; teraz sekcję, której nagłówek
  jest najbliżej nad linią. Sprawdzone: każda pozycja podświetla siebie, nagłówek staje pod paskami.
- Sprawdzone przy okazji (0.113.3): przełącznik Okna | Panele we wszystkich 40 stronach, które go mają (Okna → Panele →
  Okna, z otwartą konsolą) — żadna się nie zawiesza; w trybie Okna nie ma powtarzających się przeliczeń układu.

## Program 0.113.3 — 2026-11-27 (Okna | Panele bez zawieszenia)

### Poprawione
- Przełączenie na **Okna** zawieszało przeglądarkę (od 0.113.0): `layoutView()` za każdym razem ustawiał ukrytym
  uchwytom szerokości paneli `hidden` od nowa — to też zmiana atrybutu, więc obserwator zmian (`MutationObserver`)
  wołał `layoutView()` znowu, bez końca. Teraz `hidden` zmienia się tylko, gdy ma inną wartość
  (`ui/shell/windows.js`). Sprawdzone: przed poprawką strona przestaje odpowiadać po kliknięciu, po — odpowiada
  od razu, powrót do Paneli działa.

## Program 0.113.2 — 2026-11-27 (paski przewijania)

### Poprawione
- Paski przewijania w kolorze akcentu (przygaszony pomarańcz, pod kursorem pełny; tokeny `--scroll`,
  `--scrollHover`) zamiast szarych, w obu motywach. Strona startowa nie miała arkusza pasków (`ui/style/base.css`) —
  pokazywała szary pasek przeglądarki. W Chromium standardowe `scrollbar-width` / `scrollbar-color` wyłączały
  reguły `::-webkit-scrollbar` i wracały strzałki — teraz tylko tam, gdzie tych reguł nie ma (Firefox).

## Program 0.113.1 — 2026-11-27 (Noc: ciemny canvas)

### Zmienione
- Motyw **Noc** to teraz ciemna wersja canvasu: granatowe tło i szkło okien, ten sam pomarańczowy akcent `#F47D50`
  co w Dniu (wcześniej złoty), ciepłobiałe tytuły (`ui/style/tokens.css`).

## Program 0.113.0 — 2026-11-27 (wygląd: Dzień i Noc, nowa strona startowa, Sceny)

### Dodane
- Motyw **Dzień** — jasny canvas (ciepłe tło `#F5F0E9`, panele `#FFF9F2`, akcent pomarańczowy `#F47D50`, granatowy
  tekst `#273247`, delikatne cienie) — obok **Nocy** (dotychczasowy ciemny wygląd z Battle). Domyślnie jak w systemie;
  OPCJE → Wygląd (Automatycznie / Dzień / Noc) i słońce / księżyc na prawym końcu paska menu; zapamiętany w
  przeglądarce, wspólny dla wszystkich stron (`ui/style/tokens.css`, `ui/shell/menubar.js`).
- Menu **SCENY** na pasku menu: edytor sceny i gotowe sceny (Port, Tornado z miastem, Układ silnika) — otwierają
  edytor z wybraną sceną (`editor/index.html?scene=<id>`, edytor 0.60.0; lista: `scenes` w `ui/data/catalog.js`).
- Szerokość bocznych paneli (tryb Panele) zmienia się przeciągnięciem ich wewnętrznej krawędzi (240 px – 45 % okna,
  dwuklik — domyślna); ta sama na wszystkich stronach, zapamiętana (`ui/shell/windows.js`).
- Strona startowa jak na zrzucie „Canvas”: boczna kolumna (sekcje, kategorie jako filtr laboratoriów), baner z hasłem,
  przyciskami i obrazkiem, karty gotowych scen z obrazkami (`assets/scenes/`), potem Szybki dostęp, Laboratoria,
  Narzędzia.

### Zmienione
- Okna i panele: większe zaokrąglenia (14 / 9 px), cienie z tokenów, wybrane przyciski z delikatnym tłem akcentu,
  okno pojawia się z krótką animacją, panel wsuwa się od krawędzi (bez animacji przy „ogranicz ruch” w systemie).
- Kolory wpisane w arkusze powłoki, kontrolek, laboratoriów z Battle, SDF Walkers, języka i obrazów — teraz z tokenów,
  więc zmieniają się z motywem.

### Poprawione
- SDF Walkers 0.23.6: laboratorium nie startowało („Cannot use import statement outside a module”) — przy wspólnych
  generatorach liczb (0.112.1) dostał `import`, a jest zwykłym skryptem; generator znów jest w pliku (te same liczby
  co `mulberry32` z `js/core/rng.js`).

## Program 0.112.6 — 2026-11-27 (doktor modeli: wiszące zastrzały)

### Dodane
- Doktor modeli 1.10.0: test `dangling` (ostrzeżenie) — ukośny pręt (zastrzał, podpora) trzymany tylko przy jednym
  końcu, z dolnym końcem wiszącym w powietrzu, jak dawny zastrzał sygnalizatora wychodzący ze złącza słupa i wysięgnika.
  Maszty, anteny i wysięgniki (wolny koniec u góry) są pomijane, szyba trzyma swoją ramę. Stanowisko testowe ma dwa
  zastrzały (zły i dobry). Sprawdzone: dawny błąd sygnalizatora zgłoszony, 240 modeli bez fałszywych alarmów. Opis:
  `docs/tools/doctor.md`.
- `AI_COLLABORATION.md`: informacja o nowym teście przy częstych błędach AI; kopia przeglądów i błędów z Tornado.io
  (do analizy).

## Program 0.112.5 — 2026-11-27 (poprawki: ognisko i sygnalizator)

### Poprawione
- Laboratorium efektów · ląd 1.0.5: kłody w ognisku pochylone wierzchołkami do środka (stożek, litera „A”) — wcześniej
  rozchodziły się w górę jak litera „V” (odwrócony znak obrotu).
- StreetKit (`js/models/streets/signals.js`), laboratorium ulic 1.0.3: zastrzał sygnalizatora z wysięgnikiem idzie od
  słupa (0,8 m niżej) w górę do wysięgnika — wcześniej wychodził ze złącza słupa i wysięgnika i wisiał w powietrzu.
- `AI_COLLABORATION.md`: nowa sekcja „Częste błędy AI w modelach” z oboma przypadkami.

## Program 0.112.4 — 2026-11-27 (wspólny widok laboratoriów)

### Zmienione
- `js/labs/shared/view.js`: `viewSize()` (widok w wolnym środku) i `fitTo(renderer, camera, …)` (renderer, kamera
  i potok obrazu na rozmiar widoku) — zamiast tej samej linii i tego samego wzoru w 24 laboratoriach (wersje
  +0.0.1: blocks 1.2.1, bodies 1.5.3, caves 1.3.1, city 1.3.6, effects-land 1.0.4, effects 1.4.2, filters 0.6.2, gameui 1.7.2, gear 1.2.1, items 1.2.4, land 1.10.2, look 1.8.3, materials 1.1.2, mechanics 1.0.6, plants 1.8.2, rocks 1.1.3, streets 1.0.2, structures 1.6.2, systems 1.5.1, transform 1.3.2, vehicles-land 1.25.1, vehicles-space 1.11.1, vehicles-water 1.6.2, water 1.5.2). Działanie bez zmian (sprawdzone: każde laboratorium wczytuje się, widok ma rozmiar
  wolnego środka po zmianie okna).
- TODO: budowle i rośliny na wspólnej scenie bazowej (potrzebne funkcje sceny), zapisane ustawienia przez `saved.js`
  stopniowo.

## Program 0.112.3 — 2026-11-27 (poprawka: LifeKit)

### Poprawione
- `js/models/life/lifekit.js`: import generatora liczb (0.111.9) trafił do środka funkcji opakowującej kit — błąd
  „Unexpected token '{'” w laboratoriach życia, człowieka, edytora stworów i pojazdów · kosmos (oraz wszędzie, gdzie
  ładuje się LifeKit). Import przeniesiony na początek modułu. Sprawdzone: każdy moduł zmieniony dziś wczytuje się
  w przeglądarce.

## Efekty · ląd 1.0.3 — 2026-11-27 (wspólna scena bazowa)

### Zmienione
- Laboratorium efektów na lądzie stoi na wspólnej scenie bazowej (`js/labs/shared/stage.js`: niebo, światło z pogodą,
  mgła) zamiast własnego nieba i świateł; gleba pod ogniskiem (MatKit) zostaje jako część laboratorium.

## Przedmioty 1.2.3 — 2026-11-27 (wspólna scena bazowa)

### Zmienione
- Laboratorium przedmiotów stoi na wspólnej scenie bazowej (`js/labs/shared/stage.js`) zamiast własnego nieba, świateł
  i gruntu; przedmioty wyglądają tak samo, grunt ma barwę wspólnej sceny.

## Skały 1.1.2 — 2026-11-27 (wspólna scena bazowa)

### Zmienione
- Laboratorium skał stoi na wspólnej scenie bazowej (`js/labs/shared/stage.js`: niebo, światło z pogodą, mgła, płaski
  grunt) zamiast własnego nieba, świateł i gruntu. Skały wyglądają tak samo; grunt ma barwę wspólnej sceny.

## Program 0.112.2 · items 1.2.2 · mechanics 1.0.5 — 2026-11-27 (W A S D z kamery orbitalnej)

### Zmienione
- Kamera orbitalna laboratoriów (`js/labs/shared/orbit.js`): `watchKeys()` i `moveKeys(dt, near)` — przesuwanie W A S D;
  laboratoria przedmiotów (tryb Deformation) i mechaniki korzystają z niego zamiast własnych kopii. Działanie bez zmian.

## Program 0.112.1 — 2026-11-27 (wspólny szum wartości)

### Zmienione
- `js/core/noise.js` — `valueNoise(rand, cx, cy)`: szum wartości dla tekstur proceduralnych w jednym miejscu; był ten
  sam w ShipKit (`shipkit/util.js`), TexKit pociągów (`train/texkit.js`) i efektach uszkodzeń (`effects/damage.js`).
  Te same liczby (sprawdzone porównaniem).

## Program 0.112.0 · edytor sceny 0.59.1 — 2026-11-27 (odłamki budynków a przedmioty)

### Dodane
- `js/behaviors/land/bodies-link.js` — połączenie światów brył na lądzie: odłamki budynków (DestructKit) i luźne
  przedmioty (beczki, opony, puszki — `land/items.js`) zderzają się. Odłamki bliskie przedmiotom wchodzą do świata
  przedmiotów jako bryły ruchome, a odrzut, który dały przedmiotom, wraca do nich co krok 1/240 s. Każdy świat liczy się
  jak dotąd, więc laboratoria działają bez zmian; to połączenie dwóch silników, nie jeden wspólny. Próba: odłamek
  40 kg przy 10 m/s uderza w beczkę 18 kg — beczka odlatuje z ok. 11 m/s, odłamek zwalnia do ok. 1 m/s.
- Edytor sceny, ▶ Graj: w scenie z budynkami z części i przedmiotami złomowiska łączy oba światy.

## Program 0.111.9 — 2026-11-27 (wspólne generatory liczb losowych)

### Zmienione
- `js/core/rng.js`: generatory z ziarnem w jednym miejscu — `lcg`, `lcgRaw`, `mulberry32`, `mulberry32nz`, `xorshift32`;
  korzysta z nich 20 plików (rośliny, skały, budynki z części, regiony, pixel art, efekty, ShipKit, nabrzeża, głowy SDF,
  chodzące, ekspertyza, bloki, pogoda, wyładowania, muzyka, życie, jaskinie, MatKit, laboratorium sztuki), a
  `js/core/util.js` oddaje `mulberry32` stąd. Wspólne są tylko te, które dają dokładnie te same liczby (sprawdzone:
  200 losowań dla 12 ziaren w każdym pliku; doktor modeli — wszystkie modele bez zmian). Inne warianty (ziarno mnożone,
  przesunięcie bez znaku) zostały w swoich plikach, bo inne liczby zmieniłyby wygląd.

## Program 0.111.8 — 2026-11-27 (wspólna kamera orbitalna laboratoriów)

### Zmienione
- `js/labs/shared/orbit.js` — `createOrbit`: stan kamery orbitalnej i wspólne wzory (obrót przeciąganiem, przybliżanie
  kółkiem, położenie na sferze wokół celu, przesuwanie W A S D); każde laboratorium podaje swoje granice i czułości, więc
  kamera działa jak dotąd. Przeszło 15 laboratoriów (wersje +0.0.1): city 1.3.5, effects-land 1.0.2, filters 0.6.1, items 1.2.1, land 1.10.1, look 1.8.2, materials 1.1.1, mechanics 1.0.4, plants 1.8.1, rocks 1.1.1, streets 1.0.1, structures 1.6.1, transform 1.3.1, vehicles-water 1.6.1, water 1.5.1. Kliknięcia, wybór i sterowanie
  na modelach zostały w laboratoriach. Laboratorium powierzchni ma inną kamerę — bez zmian.

## Program 0.111.7 — 2026-11-27 (O laboratoriach)

### Dodane
- Pomoc → O laboratoriach: autorzy (aplikacja stworzona w całości przy pomocy vibe codingu przez Michała Stankiewicza
  i Claude Opus 5.5), kontakt, podziękowania dla ekipy forum programistycznego 4Programmers.net z logo
  (`assets/4programmers.png`, bez czarnego tła).

## Program 0.111.6 — 2026-11-27 (wygląd i materiały budynków z części w modelach)

### Zmienione
- Materiały budynków z części (`materials.js`), bryła części (`extrude.js`) i wielokąty 2D (`geom2d.js`) przeniesione
  z zachowania zniszczenia (`js/behaviors/land/destruct/`) do modeli `js/models/houses/` — to dane modelu, jak
  właściwości złomowiska; zachowanie bierze je stamtąd. Wygląd budynku przed zniszczeniem (`houseModel`) z silnika
  sceny do `js/models/houses/house-model.js`. Działanie bez zmian (doktor: budynki bez zmian).

## Mechanika 1.0.3 — 2026-11-27 (wspólna scena bazowa)

### Zmienione
- Laboratorium mechaniki stoi na wspólnej scenie bazowej laboratoriów (`js/labs/shared/stage.js`: niebo, światło
  z pogodą, mgła, płaski grunt) zamiast własnej prostej sceny z Tornado.io — `js/labs/shared/sky-stage.js` usunięty.
  Hala (posadzka i lampy) z modelu układu silnika, posadzka 3 mm nad gruntem. Wyniki trybu Machine bez zmian.

## Program 0.111.5 · miasto 1.3.4 — 2026-11-27 (jedna lista budynków z części)

### Zmienione
- `js/models/houses/catalog.js`: jedna lista budynków z części (domy HouseKit i budynki Warszawy) z nazwami i opisami
  po angielsku i po polsku — z niej tryb Destruction laboratorium miasta i prefabrykaty sceny (wcześniej dwie listy).
  Prefabrykaty sceny mają teraz nazwy angielskie, jak reszta.

## Program 0.111.4 · miasto 1.3.3 — 2026-11-27 (jedna trąba w laboratorium miasta)

### Zmienione
- Scena bazowa (`js/labs/shared/stage.js`): `stage.tornadoControl` — laboratorium może sterować trąbą sceny (wir
  z liczb, krok i położenie liczone przez laboratorium; `release()` — znów pogoda). Tryb Destruction laboratorium
  miasta używa jej zamiast własnej trąby (były dwie: z pogody i z trybu). Działanie bez zmian.

## Program 0.111.3 · miasto 1.3.2 — 2026-11-27 (obrażenia od trąby w jednym miejscu)

### Zmienione
- DestructKit: `world.tornadoDamage(T, windAt, dt)` — wiatr trąby niszczy części w promieniu trzech rdzeni i budzi
  uśpiony gruz; wcześniej ten sam kod był osobno w laboratorium miasta i w scenie (`js/scene/destruct.js`). Działanie
  bez zmian.

## Program 0.111.2 — 2026-11-27 (schemat silnika)

### Zmienione
- Pomoc → Schemat silnika: budynki z części, ulice, elementy maszyn i układ silnika, skały; zachowania zniszczenia
  i układu silnika; fizyka — odłamki budynków, deformacja blachy, fizyka maszyn i obwody; Jobs/Workers częściowo
  (fizyka odłamków i deformacji we własnym wątku); gotowe sceny w edytorze.

## Miasto 1.3.1 — 2026-11-27 (poprawka)

### Poprawione
- Laboratorium miasta: błąd „Cannot read properties of null (reading 'update')” przy otwarciu strony z zapamiętanym
  trybem Destruction — pętla klatek ruszała przed wejściem w tryb (świat zniszczeń i tornado jeszcze nie istniały).

## Program 0.111.1 · mechanika 1.0.2 — 2026-11-27 (układ silnika jako model)

### Zmienione
- Układ silnika przeniesiony z laboratorium mechaniki: model `js/models/mech/assemblies/engine-layout/` (`machine.js` —
  maszyna i połączenia portów, `installation.js` — regulator, urządzenia, kable i lista połączeń zacisków,
  `engine-layout.js` — wejście) i zachowanie `js/behaviors/land/mech/engine-layout.js` (fizyka układu i krok klatki).
  Laboratorium i scena „Układ silnika” biorą je z tego samego miejsca; w laboratorium zostały okno Opis, kontrole brył
  zderzeń i hitboksy. Wyniki bez zmian (tryb Maszyna jak w Tornado.io, silnik w scenie 888 obr/min przy 30 Hz).

## Program 0.111.0 · edytor sceny 0.59.0 · mechanika 1.0.1 — 2026-11-27 (scena „Układ silnika”)

### Dodane
- Silnik sceny: zachowanie **mechanics** i prefabrykat `mech/machine` (`js/scene/mechanics.js`) — układ silnika
  z laboratorium mechaniki z fizyką i obwodem w ▶ Graj; zachowania mogą obsługiwać mysz (`pointer`, `hover`).
- Laboratorium mechaniki: `buildMachine({ hall })` (bez posadzki i lamp — dla sceny), tryb Fizyka działa bez okien
  strony; w laboratorium bez zmian.
- Edytor sceny: gotowa scena **Układ silnika**. Szczegóły: `editor/CHANGELOG.md`.

## Program 0.110.1 — 2026-11-27 (licencja)

### Dodane
- Plik `LICENSE`: licencja MIT (© 2026 Michał Stankiewicz) i licencje części cudzych (Three.js — MIT, czcionki — SIL
  OFL 1.1, dane budynków Warszawy — © współtwórcy OpenStreetMap, ODbL). Menu Pomoc → **Licencja (MIT)**.

## Program 0.110.0 · edytor sceny 0.58.0 — 2026-11-27 (scena „Tornado z miastem”)

### Dodane
- Silnik sceny: zachowanie **Zniszczenie** (`js/scene/destruct.js`) — budynki z części w jednym świecie DestructKit
  sceny; tornado z pogody niszczy części, gruz leci z wiatrem. Rodziny prefabrykatów: budynki z części
  (`js/scene/prefabs-houses.js`) i ulice (`js/scene/prefabs-streets.js`).
- Tornado (`js/envs/sky/tornado.js`): miejsce i kierunek startu w pogodzie (`tornado.at`, `tornado.heading`);
  scena bazowa: `stage.resetTornado()` (▶ Graj i Stop w edytorze zaczynają trąbę od początku).
- DestructKit: `world.dispose()` (świat i gruz zdjęte ze sceny).
- Edytor sceny: gotowa scena **Tornado z miastem** z zasobem pogody. Szczegóły: `editor/CHANGELOG.md`.

## Edytor sceny 0.57.0 — 2026-11-27 (gotowe sceny)

### Dodane
- Edytor sceny: lista **Sceny…** na pasku — gotowe sceny wczytywane jak plik (`editor/js/scenes/`); na razie Port
  (testowa). Szczegóły: `editor/CHANGELOG.md`.

## Program 0.109.0 · mechanika 1.0.0 · doktor modeli 1.9.0 — 2026-11-27 (laboratorium mechaniki z Tornado.io)

### Dodane
- **Laboratorium mechaniki** (`labs/mechanics.html`) w nowej kategorii **Maszyny i mechanika** (barwa mosiądzu
  `--cat-machines`). Trzy tryby:
  - **Items** — każdy z 27 przedmiotów osobno na stole, z ustawieniami, danymi, ostrzeżeniami i portami;
  - **Machine** — maszyna na żeliwnym łożu z elementów połączonych portami (silnik → sprzęgło kłowe → zębatki →
    przekładnia dwustopniowa → łańcuch → pas → przeguby Cardana → przekładnia planetarna → hamulec);
  - **Physics** — ta sama maszyna liczona fizycznie (luz z brył zębów, sprężystość, poślizg pasa, straty) z obwodem
    elektrycznym (wyłącznik, stycznik, falownik, przyciski, grzybek, przełącznik I-0-II).
  Suwaki Silnik, Hamulec, Obudowy i Hitboksy w oknie Machine. `MechanicsApi`. Wyniki trybu Machine takie same jak
  w Tornado.io.
- **MechKit** (`js/models/mech/`): plik z Tornado.io (610 linii) podzielony na 6 części (`base.js`, `teeth.js`,
  `gears.js`, `loops.js`, `shafts.js`, `units.js`); `mechkit.js` eksportuje całość jak dotąd. **ControlKit**
  (`controls.js`): sterowanie i zasilanie obsługiwane na modelu. Dane fizyczne i elektryczne są w częściach. Opis:
  `docs/models/mech.md`.
- **Zachowania** `js/behaviors/land/mech/` (ląd): `drive.js` (napęd z portami), `physics.js` (XPBD na kątach),
  `contact.js` (bryły zębów), `circuit.js` (obwód elektryczny).
- Laboratorium podzielone na pliki (`js/labs/mechanics/`): `mechanics.js` (z 860 do 210 linii), `machine.js`,
  `physics-mode.js`, `items-mode.js`, katalog `items.js` (`items-drive.js`, `items-control.js`, `items-common.js`).
  Scena hali bez terenu: `js/labs/shared/sky-stage.js`. Opis: `docs/labs/mechanics.md`.
- Doktor modeli: przedmioty mechaniki (`mech/…`, 64 modele: ustawienia domyślne i warianty skrajne, planeEps 0,2 mm).
  Migotanie zlicowanych ścian w hamulcu tarczowym i falowniku 7,5 kW — w `TODO.md`.
- Klawiszologia: laboratorium mechaniki (W A S D, H).

## Program 0.108.0 · ulice 1.0.0 · doktor modeli 1.8.0 — 2026-11-26 (laboratorium ulic z Tornado.io)

### Dodane
- **Laboratorium ulic** (`labs/streets.html`, kategoria Świat, obok laboratorium miasta): 22 próbki — prosta ulica, łuk,
  skrzyżowania (4 i 3 wloty, sygnalizatory, znaki), aleja, droga wiejska, ścieżka, droga dla rowerów, sygnalizator,
  wiadukty (prosty, na łuku, łącznica), tunele (przez górę, z podporami, pod równym terenem), kładki (schody, schody
  naprzemienne, winda), przejście podziemne, latarnie i znaki, słupki, barierki i ekrany, miejsca parkingowe. Okna
  Section, Street furniture, Traffic lights; scena bazowa laboratoriów (niebo, pogoda, także zmienna, słońce).
  `StreetsApi`. Pliki: `js/labs/streets/` (`streets.js`, `scenes.js`, `build.js`, `ground.js`, `en.js`).
- **StreetKit** (`js/models/streets/`): plik z Tornado.io (1193 linie) podzielony na 13 części (nawierzchnie i przekroje,
  geometria, ulica i skrzyżowanie, sygnalizator, latarnie, znaki, wiadukt, słupki i barierki, pikietaż, parkingi, tunele,
  kładka, przejście podziemne); `streetkit.js` eksportuje całość jak dotąd. Opis: `docs/models/streets.md`.
- `js/labs/shared/saved.js` (z Tornado.io): ostrożne wczytywanie zapisanych ustawień laboratorium.
- Doktor modeli: ulice (`streets/…`, 53 modele; czyste, poza informacją o drobnych słupkach poręczy wiaduktu).

## Program 0.107.0 · miasto 1.3.0 · doktor modeli 1.7.0 — 2026-11-26 (zniszczenie z Tornado.io)

### Dodane
- **Zniszczenie budynków** (DestructKit z Tornado.io) jako zachowanie `js/behaviors/land/destruct/` (ląd): części pękają
  według materiału (mur, beton, deski, szkło, dachówka, blacha, belka), statyka podpór, odłamki jako bryły sztywne
  (także w wątku), uderzenia, wiatr, zderzenia rzuconych przedmiotów, drobny gruz na karcie, pożary (`burn.js`, w
  laboratorium jeszcze nieużyte). `world.js` z Tornado.io (508 linii) podzielony: świat `world.js`, pękanie i statyka
  `statics.js`, uderzenia i wiatr `impacts.js`, łącze z wątkiem `physics-link.js`. Częściowe wysyłanie na kartę:
  `js/render/partial-upload.js`. Opis: `docs/behaviors/destruct.md`.
- **HouseKit** (`js/models/houses/`): budynki z części — dom z cegły, „kostka”, stodoła, garaż, szopa, blok z wielkiej
  płyty; budynki Warszawy z laboratorium miasta przeliczone na części (`landmark-house.js`). Opis: `docs/models/houses.md`.
- Laboratorium miasta: tryb **Destruction** (przełącznik na pasku) — narzędzia uderzenie, rzut (przedmioty złomowiska
  i kamienie), trąba (klawisze 1 2 3), przejście trąby przez budynek, wioska sześciu budynków, odbudowa (B), okna
  Destruction (budynek, materiały) i Debris (tempo, limit odłamków, pauza). Zachowanie jak w Tornado.io (wyniki w tym
  samym zakresie co dwa przebiegi oryginału). `CityApi.mode('destruct')`, `CityApi.destruct`. Pliki: `js/labs/city/destruct/`.
- Doktor modeli: budynki HouseKit (`houses/…`, każda część osobną siatką; wszystkie czyste).

## Program 0.106.0 · przedmioty 1.2.0 — 2026-11-26 (deformacja z Tornado.io)

### Dodane
- **Deformacja blachy** (DeformKit z Tornado.io) jako zachowanie `js/behaviors/land/deform/` (ląd): powłoka PBD
  z plastycznością, utrzymaniem kształtu, zderzeniami z gruntem, prasą i podporami, między powłokami, chwytem; każda
  powłoka może liczyć się w swoim wątku. Podział na pliki: rdzeń `shell-core.js`, powłoka `shell.js`, osadzanie
  modelu `embed.js`, zderzacze `box.js`, wątek `shell-worker.js`. Opis: `docs/behaviors/deform.md`.
- Beczka JunkKit 1.1.0: opis powłoki z blachy w danych (`info.shell`), siatkę fizyczną buduje `js/models/junkyard/shells.js`
  — model rysowany bez zmian, nie wie o deformacji.
- Laboratorium przedmiotów: tryb **Deformation** (przełącznik na pasku) — plansza (pięć beczek pod prasami: pionowo,
  23°, 45°, 68° w kołyskach, bokiem między klinami) i kontener (siedem beczek w dwóch warstwach, jedna prasa); okno
  Deformation (prędkość prasy, podnieś prasy U, od nowa R, przezroczystość ścian, podgląd zderzaczy, zgniecenie każdej
  beczki), chwytanie beczki myszą, W A S D. Wyniki takie same jak w Tornado.io (sprawdzone na tych samych krokach).
  `ItemsApi.mode('deform')`, `ItemsApi.deform`. Pliki: `js/labs/items/deform/`.
- Okna laboratoriów: okno, którego panel strona ukryje (`hidden` na panelu — okno tylko dla jednego trybu), znika
  całe, także w trybie Panele (`ui/shell/windows.js`, `windows.css`).

## Program 0.105.1 · wygląd 1.8.1 · doktor modeli 1.6.0 — 2026-11-26 (z Tornado.io: doktor i trąba)

### Dodane
- Doktor modeli — ulepszenia z Tornado.io (był tam kopią): `opts.ground` (grunt pod modelem: `seethrough` nie patrzy
  spod ziemi, `facing` liczy grunt jako trafienie), części powielane (`InstancedMesh`) łączą w `floating` to, czego
  dotykają; filtr rodziny `python3 tools/doctor.py rocks/` (strona `?only=`), `--update` z filtrem przepisuje tylko tę
  część wzorca.
- Trąba powietrzna: wir na miarę `set({ strength, kind, rc, top, vmax })` (promień rdzenia, wysokość, prędkość
  zamiast liczb z siły) — z Tornado.io.

### Zmienione
- Pył i bryzga trąby: miękkie okrągłe drobiny zamiast kwadratowych (kolor i krycie bez zmian); wielkość drobin
  i wysokość wznoszenia nie większe, niż pozwala rdzeń.
- Doktor: `facing` zaczyna promienie najwyżej 1 cm od ściany (było 0,2 % modelu).

## Doktor modeli 1.5.1 — 2026-11-26 (normalne przy nierównej skali)

### Poprawione
- `seethrough` (dziura): normalna ściany przeliczana macierzą normalną, nie macierzą świata — przy nierównej skali
  osi ściana widziana z przodu mogła wyjść jako widziana od tyłu. Na stanowisku testowym zamknięta bryła rozciągnięta
  wzdłuż jednej osi (bez błędu; przed poprawką fałszywa dziura). Jedyna zmiana w modelach: znika fałszywa dziura w kadłubie
  swarmera (kadłub ściśnięty 0,62 × 1 × 1), wpisana dotąd w TODO jako błąd do naprawy. Zgłoszenie z przeglądu
  ChatGPT (`AI_COLLABORATION.md`).
- Opis doktora: które siatki są badane — siatka z choć jedną przezroczystą grupą materiałów wypada z testów w całości
  (dziś żaden model takiej nie ma).

## Program 0.105.0 · rośliny 1.8.0 · doktor 1.5.0 · edytor sceny 0.56.0 — 2026-11-26 (krzewy i kaktusy)

### Dodane
- **12 nowych roślin** (PlantKit): leszczyna, głóg, tarnina (krzewy), borówka czarna i wrzos (krzewinki), orlica
  (paproć), kosodrzewina (płożąca sosna), krzew kreozotowy, kolcowój, spinifeks (kępa trawy), saguaro i opuncja
  (kaktusy) — każda z własnym pokrojem, korą i liśćmi rysowanymi w kodzie; jesienią leszczyna żółknie, głóg
  i orlica rdzawieją, borówka czerwienieje. Saguaro ma żebra w bryle i ramiona dopiero od ok. 5,5 m (część nigdy).
- **Gdzie rosną** (roślinność na terenie): runo w lasach północy (borówka, orlica, wrzos pod sosnami), leszczyna na
  skrajach lasu, nad granicą lasu kosodrzewina, wyżej wrzos; na równinach żywopłoty z głogu, tarniny i leszczyny na
  skrajach zagajników; na pustyni kreozot, łoboda, spinifeks, kolcowój i opuncje na równinach, saguaro na
  kamienistych stokach.
- Doktor modeli sprawdza też skały (RockKit: 4 rodzaje × 5 kształtów).

### Zmienione
- Laboratorium roślin: kamera podchodzi bliżej do niskich roślin (krzewinki, kępy), można ją przybliżyć do 0,6 m.

## Program 0.104.0 · skały 1.1.0 · edytor sceny 0.55.0 — 2026-11-26 (skały na terenie)

### Dodane
- **Skały na terenie sceny** (`js/models/rocks/rockfield.js`, zasób „rocks” z laboratorium skał, okno Rumowisko →
  *Rocks for the scene editor*): rodzaj z biomu (granit na północy, wapień i granit na równinach, piaskowiec i bazalt
  na pustyni), miejsce z gruntu — więcej głazów na zboczach, piarg pod stromiznami, otoczaki na plażach, nic w wodzie.
  Każdy kamień leży wzdłuż stoku, ma własne proporcje i odcień. Kafelki 128 m do 600 m od kamery, piarg do ~220 m.
- Edytor sceny: Środowisko → **Skały**; API `env { rocks }`; lekarz sceny zna zasób; `RocksApi.saveField`.

### Zmienione
- Rumowisko w laboratorium skał: 8 wariantów kształtu, każdy kamień z własnymi proporcjami, pochyleniem i odcieniem.
## Efekty · ląd 1.0.1 — 2026-11-24

### Poprawione
- FireKit: płomienie z szerokiego obszaru (np. pożar trawy) to wiele węższych języków zamiast kilku szerokich;
  płomienie mniej przepalone do bieli.

## Program 0.103.0 · efekty 1.4.1 · efekty · ląd 1.0.0 — 2026-11-24 (ogień)

### Dodane
- **FireKit** (`js/render/effects/fire/firekit.js`): realistyczny ogień z wielu źródeł naraz, liczony na GPU — płomienie
  w barwach temperatury z poświatą, dym i iskry zależne od paliwa (drewno, trawa, guma i papa, papier) i od wiatru,
  migające światło ognia (kilka świateł dla najsilniejszych źródeł blisko kamery).
- **Laboratorium efektów · ląd** (`labs/effects-land.html`): strona „ląd” laboratorium efektów — ognisko, płonąca ściana
  z desek, opony, pożar trawy, papier i kartony, duży pożar; suwaki ognia i wiatru, dzień i noc; `FireApi` dla AI.
  Opis: `docs/labs/effects-land.md`.
- Laboratorium efektów 1.4.1: przełącznik środowiska prowadzi na stronę „ląd”.

## Program 0.102.0 · skały 1.0.0 · materiały 1.1.0 · edytor sceny 0.54.0 — 2026-11-21 (laboratorium skał)

### Dodane
- **Laboratorium skał** (`labs/rocks.html`, RockKit `js/models/rocks/rockkit.js`): skały z kodu w prawdziwej skali —
  granit (zaokrąglone głazy), wapień (bloki o ostrych krawędziach, wżery), piaskowiec (warstwy), bazalt (kanciasty,
  płaskie przełamy); kształty: głaz, blok, płyta, iglica, otoczak; mech na ścianach patrzących w górę i porosty
  plamami; powierzchnia z MatKit nakładana trójpłaszczyznowo (bez szwów). Wymiary, objętość, masa z gęstości skały.
  Tryb *Rumowisko*: głazy o rozkładzie wielkości jak w prawdziwym osuwisku i piarg wokół nich (instancje).
- Zasób „rock” (skała zapisana pod nazwą) i rodzina **Skały** w edytorze sceny (`rocks/granite`, `rocks/limestone`,
  `rocks/sandstone`, `rocks/basalt`, z wersją daleką); `RocksApi` dla AI.
- MatKit: materiały „Rock (limestone)” i „Rock (basalt)”.

## Program 0.101.0 · ląd 1.10.0 · rośliny 1.7.0 · edytor sceny 0.53.0 — 2026-11-21 (nawierzchnia i ściółka)

### Dodane
- **Nawierzchnia terenu** (LandKit): rumosz i żwir u stóp ścian skalnych, błoto płatami na płaskich brzegach północy,
  piasek z bliska ze zmarszczkami od wiatru i ziarnem (plaże, brzeg równin, pustynia).
- **Ściółka pod lasem**: igły pod iglastymi, liście pod liściastymi (jesienią barwniejsze), mech płatami, postrzępione
  brzegi; trawa na ściółce rzednie. Pokrycie lasem z tych samych reguł co rośliny (`forestCover`, `forestTexture` —
  `js/models/plants/vegetation.js`); w laboratorium roślin i na terenie sceny z roślinnością.

### Poprawione
- Lasy na terenie sceny urywały się na brzegach kafelków 256 m (każdy kafelek miał własne ziarno pola lasów) — pole
  lasów ma teraz jedno ziarno na całą mapę.

## Program 0.100.0 · ląd 1.9.0 · edytor sceny 0.52.0 — 2026-11-21 (cienie nierówności terenu)

### Dodane
- **Rzeźba terenu widoczna przy każdym świetle** (LandKit, `js/envs/land/landkit.js`):
  - **widoczność nieba** liczona z mapy wysokości (horyzont w 8 kierunkach do ok. 1,1 km): żleby, zagłębienia i podnóża
    zboczy widzą mniej nieba, więc dostają mniej jego światła i trochę mniej słońca — rzeźbę widać także w południe,
    gdy słońce nie rzuca cieni (`terrain.skyOcc` 0…1);
  - **normalna na piksel** z mapy wysokości (daleko siatka ma 4 teksele, cieniowanie zostaje szczegółowe);
  - **drobny relief gruntu z bliska** (do ok. 260 m): kępy i kamyki na trawie, mocniejszy i ostrzejszy na skale.

### Poprawione
- Drobny wzór gruntu z dala od środka mapy rysował paski przy kamerze (utrata precyzji w szumie) — siatka szumu
  zawija się teraz co 289 oczek.

## Program 0.99.0 · edytor sceny 0.51.2 — 2026-11-21 (klawiszologia, widok po schowaniu okien)

### Dodane
- **Pomoc → Klawiszologia** na każdej stronie: skróty klawiszowe tej strony w sekcjach (np. edytor sceny: edycja,
  stawianie modułów, konsola API, ▶ Graj — z klawiszami gracza tak, jak je ustawił). Jedno miejsce: `ui/data/keys.js`
  (moduł wczytywany przy otwarciu okna); nowy skrót w kodzie strony to wpis tam.

### Zmienione
- Gdy wszystkie okna panelu są schowane (H), panel znika, a scena zajmuje jego miejsce (`ui/shell/windows.js`,
  `.labDock.noWins`) — w laboratoriach i w edytorze sceny.

## Program 0.98.1 · edytor sceny 0.51.1 — 2026-11-21 (drzewa z wiatrem, H w edytorze)

### Zmienione
- **Roślinność w scenie z wiatrem pogody** (`js/labs/shared/stage.js`, `js/models/plants/vegetation.js`): drzewa
  bujają się, a liście i trawa drgają w kierunku wiatru — wiatru cyklonu albo dryfu chmur (wcześniej zawsze 225°);
  siła rośnie do 24 m/s (wcześniej stawała przy 16 m/s), więc w burzy i cyklonie gną się mocniej.
- Edytor sceny: klawisz **H** chowa i pokazuje okna, jak w laboratoriach.

### Poprawione
- Chmury przy cyklonie płynęły pod wiatr (przesunięcie wzoru chmur ma przeciwny znak) — teraz idą z wiatrem.

## Program 0.98.0 · wygląd 1.8.0 · edytor sceny 0.51.0 — 2026-11-21 (kamera i grunt w API sceny, cyklon dla AI)

### Dodane
- **API sceny** (`js/scene/api.js`): polecenie `camera { pos, target, fov }` — kamera widoku (cel: punkt albo obiekt;
  bez pól — odczyt); `add` z `ground: true` — model stoi na terenie pod `pos` (wysokość gruntu, jak poprawka lekarza
  sceny; `y` z `pos` — nad gruntem; na morzu linia wody).
- **`LookApi.cyclone`** w laboratorium wyglądu: włącz / wyłącz, ustawienia, przyspieszenie, stan teraz (strefa, wiatr).

### Zmienione
- **Cyklon**: w oku słaby, zmienny wiatr (ok. 4–7 m/s) zamiast zupełnej ciszy; morze z wiatru, który je wzbudził
  (`seaWind`) — w oku i tuż za ścianą fale zostają wysokie, w oku skłębione, ze wszystkich stron (`seaSpread`).
- **Ściana oka** kłębiasta: komórki chmur cieniowane od góry, jaśniejsze czubki i ciemniejsze zagłębienia, nierówna
  krawędź z wież na różnej wysokości.

### Poprawione
- Edytor sceny: z opisu usunięty skrót „H chowa okna” (nie było go).

## Program 0.97.1 · wygląd 1.7.1 · edytor sceny 0.50.1 — 2026-11-21 (ściana oka cyklonu)

### Poprawione
- **Ściana oka cyklonu** (`js/envs/sky/cyclone-sky.js`): rozchyla się ku górze jak trybuny stadionu (wcześniej
  zwężała się), sięga ok. 12 km i jest jasna, oświetlona słońcem — z oka widać białą ścianę chmur dookoła i niebo
  nad głową.

## Program 0.97.0 · wygląd 1.7.0 · edytor sceny 0.50.0 — 2026-11-21 (cyklon)

### Dodane
- **Cyklon w pogodzie** (`js/envs/sky/cyclone.js`): za duży na model, więc pole pogody — pogoda sceny z jej położenia
  względem środka: obrzeża (wysokie chmury, rosnący wiatr), spiralne pasma deszczu (szkwał z ulewą, potem przerwa),
  ściana oka (najsilniejszy wiatr, burza, widoczność prawie zero) i oko (cisza, przejaśnienie). Wiatr z profilu
  Hollanda (siła: burza tropikalna, kategorie 1–5), obrót zależny od półkuli, z napływem do środka i porywami. Cyklon
  wędruje, więc scena przechodzi przez strefy (domyślnie oko przechodzi nad sceną); w pasmach mogą się zrodzić trąby.
- **Niebo cyklonu** (`js/envs/sky/cyclone-sky.js`): warstwa chmur z pasmami w prawdziwych kilometrach od środka
  (przesuwają się nad sceną) i ściana oka dookoła, gdy scena jest w oku; chmury dryfują z wiatrem cyklonu.
- Wiatr cyklonu dla fizyki w `stage.windAt` (jak przy tornadzie); pole `cyclone` pogody, zapis z pogodą dla sceny.
- Laboratorium wyglądu: okno **Cyclone** — mapa z góry (pasma, oko, scena i jej droga), strefa i wiatr teraz,
  podgląd ×1 / ×60 / ×600, siła, promień oka, odległość i kierunek, wędrówka, półkula, trąby w pasmach.
- Edytor sceny: w ▶ Graj cyklon idzie dalej od miejsca z zasobu (`js/scene/weather.js`).

## Program 0.96.0 · wygląd 1.6.0 · edytor sceny 0.49.0 — 2026-11-21 (trąba powietrzna i tornado)

### Dodane
- **Trąba powietrzna i tornado w pogodzie** (`js/envs/sky/tornado.js`): wir od chmury do ziemi — nad wodą trąba wodna
  (jasny, cienki, wygięty lejek, wodny pył u podstawy), nad lądem tornado (ciemny, szerszy lejek, kurz i szczątki),
  nad nim wirująca chmura; siła 18…100 m/s ustawia wszystko naraz; wędruje po mapie, pojawia się i gaśnie. Pole
  `tornado` pogody (`{ on, strength, kind }`), scena bazowa je stawia; zapis z pogodą dla sceny.
- **Wiatr wiru dla fizyki** (wir Rankine'a z napływem przy ziemi i prądem wznoszącym): `stage.windAt` — w ▶ Graj
  okręty (napór i przechył), małe jednostki, pojazdy (opony trzymają do przyczepności), samoloty i przedmioty
  (opór powietrza).
- Laboratorium wyglądu: **Waterspout and tornado** (włącz, siła, rodzaj); zmienna pogoda — tornado w burzy (szansa
  i siła w oknie Variable weather).

## Program 0.95.0 · układy 1.5.0 · edytor sceny 0.48.0 — 2026-11-21 (układ planetarny i przedmioty bohatera w scenie)

### Dodane
- **Układ planetarny w scenie kosmosu**: prefabrykat `systems/system` (SystemKit) — cały układ z laboratorium układów
  (zasób „system”) z orbitami, które krążą same; światło sceny od jego gwiazdy. Laboratorium układów: zapis dla edytora
  sceny, `SystemsApi`.
- **Przedmioty bohatera jako modele sceny**: `gear/<id>` (GearKit) — latarka, lampa naftowa, światło chemiczne,
  zapalniczka, ekran telefonu, ze swoim światłem i migotaniem (np. w jaskini).

## Program 0.94.1 · rośliny 1.6.1 · doktor modeli 1.4.0 — 2026-11-21 (kora na zewnątrz)

### Dodane
- Doktor modeli: **rośliny** (PlantKit, `tools/doctor/sources/plants.js`) — każdy gatunek jako kora i liście.

### Poprawione
- PlantKit: trójkąty pni i gałęzi (`tube`) były nawinięte do środka — kamera widziała wewnętrzną ścianę kory, jakby
  pień był wywrócony na lewą stronę (zgłoszenie właściciela; doktor: `facing`). Teraz na zewnątrz — wszystkie gatunki,
  w laboratorium roślin, w roślinności sceny i w impostorach. Zostaje `seethrough`: otwarte końce pni i gałęzi (`TODO.md`).

## Program 0.94.0 · rośliny 1.6.0 · edytor sceny 0.47.0 — 2026-11-21 (roślinność krajobrazu w scenie)

### Dodane
- **Roślinność krajobrazu** (`js/models/plants/vegetation.js`): lasy, zagajniki, oazy, zarośla i trawa na terenie lądu
  według biomów (północny, równiny, pustynia) i gruntu (woda, wysokość, nachylenie) — reguły z laboratorium roślin,
  w kafelkach 256 m wokół kamery (pełne modele blisko, impostory dalej, trawa wokół kamery), światło, mgła i wiatr
  ze sceny. Scena bazowa: `stage.setVegetation(zasób)`.
- Laboratorium roślin (Krajobraz): zapis **roślinności dla edytora sceny** — zasób „vegetation” (gęstość, trawa, zasięg
  pełnych modeli, impostory, pora roku, ziarno); `PlantApi.saveVegetation`. Las w laboratorium bez zmian (te same reguły
  i ziarno).
- Edytor sceny: Środowisko → **Roślinność** (na terenie z laboratorium lądu); API `env { vegetation }`.

## Program 0.93.1 · UI gry 1.7.1 — 2026-11-21 (poprawki skórki terminal i podglądu kontrolek)

### Poprawione
- Skórka terminal: przycisk zamykania okna obrysowany w zieleni zamiast jasnej plamki.
- Podgląd kontrolek: podpisy wierszy barwą tekstu skórki (były blade).

## Program 0.93.0 · UI gry 1.7.0 · kontrola kitów 1.0.8 — 2026-11-21 (skórki w laboratorium UI, podgląd kontrolek)

### Dodane
- **Skórki terminal i syntax** w UI gry (`js/gameui/skins.js`, `css/skin-terminal.css`, `css/skin-syntax.css`): dwa wyglądy
  z laboratorium skórek — zielony ekran CRT z poświatą i kolorowy motyw edytora kodu — z tokenami, arkuszem i dźwiękami.
- **Podstawowe kontrolki w skórce** (`js/gameui/css/controls.css`): przyciski, suwak, przełącznik, lista wyboru, pole
  tekstowe, pola wyboru, przyciski opcji, zakładki; w laboratorium UI gry podgląd **Basic controls** (okno Skórka).

### Usunięte
- **Laboratorium skórek** (`labs/skins.html`): połączone z laboratorium UI gry (decyzja właściciela); opis —
  `docs/history/skins.md`. Kontrola kitów go już nie otwiera.

## Program 0.92.0 · edytor sceny 0.46.0 — 2026-11-21 (zmienna pogoda w grze)

### Dodane
- **Zmienna pogoda w ▶ Graj** (`js/scene/weather.js`, silnik wspólny dla edytora i gier): światło sceny z zasobu pogody
  z włączoną zmienną pogodą zmienia się w grze samo, od pogody zasobu (pora dnia i słońce z zasobu); po Stop — pogoda
  z zasobu.

## Program 0.91.0 · wygląd 1.5.0 · miasto 1.2.0 · ląd 1.8.0 · rośliny 1.5.0 · przedmioty 1.1.0 · budowle 1.6.0 — 2026-11-21 (zmienna pogoda)

### Dodane
- **Zmienna pogoda** (`js/envs/sky/weather-cycle.js`, od nowa na wzór „zmiennych warunków” aTrain): pogoda sama
  przechodzi między siedmioma pogodami — **tabela przejść** (z każdej pogody własne szanse przejścia do innych),
  **fronty jak w naturze** (przy pogarszaniu najpierw chmury i wiatr, deszcz i pioruny później; przy rozpogadzaniu
  deszcz ustaje pierwszy, chmury odchodzą na końcu; mgła gęstnieje, gdy osłabnie wiatr), **ziarno** (ta sama
  kolejność pogód), czas trwania pogody i przejścia.
- Przełącznik **Variable weather** pod listą pogód w oknie Światło i pogoda: laboratoria wyglądu, miasta, lądu,
  roślin, przedmiotów i budowli (`js/labs/shared/weather-cycle-ui.js`).
- Laboratorium wyglądu: okno **Variable weather** — pogoda teraz, pasek i lista nadchodzących pogód, podgląd ×1 / ×10 /
  ×60, zmiana pogody teraz, ustawienia i tabela przejść; zapis z pogodą dla sceny (`cycle` w zasobie „weather”);
  dla AI `LookApi.weatherCycle`. Edytor sceny zmiennej pogody nie gra.

## Program 0.90.0 · efekty 1.4.0 · pojazdy — ląd 1.25.0 — 2026-11-21 (dym i iskry z aTrain)

### Dodane
- **Dym i iskry na lądzie** (EffectKit: `js/render/effects/land.js`, z aTrain): **Dym (ląd)** — kłęby z wyporem i oporem
  powietrza, rosną, biorą prędkość źródła, ciemnieją nocą, gęstsze przy większym obciążeniu; **Iskry (ląd)** — spadają
  z przyspieszeniem ziemskim i odbijają się od gruntu. W laboratorium efektów obok dymu i iskier z kosmosu (te są
  bez grawitacji), z suwakami i zapisem pod nazwą.
- **Pociąg dymi i iskrzy z fizyki** (`js/render/effects/rail-fx.js`): dym z wydechu lokomotywy z siły napędu wobec mocy,
  iskry spod kół z mocy tarcia ślizgowego i obrzeża (buksowanie, zablokowane koła, łuki) — jak w aTrain.

### Zmienione
- Temat pociągu zamknięty (właściciel): teren i pogoda z aTrain nie są przenoszone — silnik ma laboratorium lądu
  i pogodę z laboratorium wyglądu.

## Kontrola kitów 1.0.7 — 2026-11-21 (nowy wzorzec)

### Zmienione
- Wzorzec `tools/kitcheck.golden.json` uaktualniony: 4 statki (CODEWING, SCRIBE, SWARMER, HAVEN — zwykłe i scalone)
  mają mniej części od 0.68–0.70 (strzały, dym, iskry i fala skanu przeszły do laboratorium efektów), wzorzec był
  sprzed tej zmiany. Kontrola znów przechodzi (54 modele zgodne).

## Program 0.89.1 · miasto 1.1.1 — 2026-11-21 (porządki w kodzie, budynki pod adresami)

### Zmienione
- **Kity ze Space jako moduły ES**: ShipKit (i statki), BodyKit (i rodzaje ciał), BaseKit, VehicleKit, MarineKit,
  LifeKit (i ludzie, stwory), SurfaceKit, SystemKit, MusicKit same importują `THREE` (`js/core/three-global.js`
  eksportuje go) i kity, których potrzebują, i eksportują swój kit; `window.*` zostaje dla stron, które go czytają.
  Kolejność ładowania wynika z importów, nie z kolejności znaczników na stronie.
- **ShipKit podzielony** (1713 linii): `shipkit.js` — definicje statków i API; części w `js/models/ships-space/shipkit/`:
  `util.js`, `plating.js`, `shared.js`, `effects.js`, `blocks.js`, `shaping.js`.
- **MusicKit podzielony** (1135 linii): `musickit.js` — synteza i odtwarzacz; `data.js` — nuty, skale, nastroje,
  piosenki; `compose.js` — melodia piosenki i plik MIDI.
- Bez zmian w tym, co widać i słychać (kontrola kitów i doktor modeli).
- **Budynki Warszawy pod adresami** (miasto): zamiast nazw własnych — adresy, w nazwie i identyfikatorze (`defilad-1`,
  `jerozolimskie-54`, `zlota-44`, `emilii-plater-49`, `chmielna-69`, `europejski-1`, `rondo-onz-1`, `twarda-2-4`,
  `chlodna-51`); dane z mapy bez tagów `name`; `tools/city-osm.mjs` wybiera budynek po elemencie OSM, nie po nazwie.
  Bryły bez zmian. Stare identyfikatory już nie działają — zapisany zasób `building` z nimi buduje się
  jako zwykły budynek.

## Program 0.89.0 · pojazdy — ląd 1.24.0 · efekty dźwiękowe 1.3.0 · edytor sceny 0.45.0 — 2026-11-20 (dźwięki maszyn, turbiny, szyn)

### Dodane
- SfxKit: **agregat hydrauliczny** (ciągły, obciążenie), **turbina** (obroty, obciążenie, wielkość: mała gazowa … wielka
  parowa), **koła na szynach** (toczenie i stuki na stykach z prędkością, długość szyny, rozstaw wózka) i **zgniatanie**
  (puszka, złom, papier).
- **Dźwięki maszyn złomowiska** w ▶ Graj (`m.sound()` w `js/behaviors/land/machines/machines.js`): zgniatarki — agregat
  w ruchu, trzask każdego zgniecenia, dobicie przy docisku; piec na papier — ogień z jego mocą; piec indukcyjny —
  buczenie cewki pod prądem, hydraulika przechyłu, syk wylewu; linia odlewnicza — silnik przenośnika, stuk gotowej
  sztabki i rozdzielacza. **Przeładowarka**: hydraulika ramienia z drążkami, stuk szczęk, dobicie złapanego ładunku.
  Dźwięk zachowania (`run.sound()`) gra dźwięk sceny (`js/scene/sounds.js`) w miejscu obiektu.
- **Turbiny**: ORP Błyskawica (parowe) i M1A2 Abrams (gazowa) grają turbiną zamiast silnika tłokowego (dane modeli
  `info.sounds.engine.kind`).
- **Pociąg i tramwaj** w laboratorium pojazdów lądowych: zdarzenia akustyczne fizyki z aTrain (styk szyn, podkład,
  sprzęg, łańcuch, zderzak) wreszcie grają (`js/audio/rail-sounds.js`), do tego toczenie z prędkością i pisk obrzeży
  kół z mocy tarcia obrzeża; słuchacz — kamera.

## Program 0.88.0 · muzyka 1.4.0 · edytor sceny 0.44.0 — 2026-11-20 (muzyka w scenie)

### Dodane
- **Muzyka w scenie** (`js/scene/music.js`): środowisko **Muzyka** gra w ▶ Graj (nastrój, piosenka albo zapisana),
  **Muzyka akcji** zastępuje ją po wybuchu, strzale, piorunie albo rozbiciu i ustępuje po 20 s spokoju. API:
  `env { music, musicAction }`, w grze `music { play | action }`; lekarz sceny zgłasza brakującą muzykę.
- Laboratorium muzyki: **SAVE FOR THE SCENE** — ustawienia jako zasób `music` (zapis i wczytanie z listy).

## Program 0.87.1 — 2026-11-20 (domyślnie panele, porządek w dokumentacji)

### Zmienione
- Okna laboratoriów, narzędzi i edytora sceny: **domyślnie Panele** (okna przypięte przy krawędziach, widok w wolnym
  środku); okno pływa dopiero po odpięciu pinezką albo przełącznikiem Okna | Panele (wybór zostaje zapamiętany).
- Dokumentacja: nowy opis strony wody laboratorium pojazdów (`docs/labs/vehicles-water.md`, w katalogu zamiast opisu
  Błyskawicy); dźwięk w opisach silnika, edytora, sceny, modeli (Polonez, Urbino 18, Abrams, Spitfire), laboratorium
  pojazdów lądowych i przewodnika; nowe pułapki (dźwięk); stare nazwy stron (`ship.html`, `warship.html`,
  `vehicles.html`) zamienione na obecne; z `TODO.md` usunięte zrobione punkty (są tu, w zmianach); z opisu MarineKit
  usunięta historia morza usuniętego z kitu; w edytorze — powtórzony, nieaktualny opis środowiska i zrobione
  propozycje; mapa dokumentacji: dźwięk (`docs/audio/`) i narzędzia sprawdzające.
- Usunięte (decyzja właściciela): historia doktorów ze Space i Battle, mapa laboratoriów z Battle, wykonany remanent
  (`docs/history/`) i notatki SDF Walkers z NeuroLabPA (`docs/labs/walkers/notatki/`) — zostają w historii git.
  Plan rozbioru laboratoriów (`docs/guides/lab-breakdown.md`) skrócony do tego, co zostało; przewodnik po
  laboratoriach z Battle oczyszczony z nieaktualnych zdań.
- **Przewodnik dla AI** (`docs/guides/ai.md`): jak pracować z GameLaboratory, co tworzy każde laboratorium, API
  sceny i laboratoriów z przykładami, przepisy (sprawdzone w edytorze), granice; podlinkowany na górze mapy dokumentacji.
  Usunięte nieużywane zrzuty SDF Walkers (`docs/labs/walkers/img/`).

## Program 0.87.0 · UI gry 1.6.0 · efekty dźwiękowe 1.2.0 · muzyka 1.3.1 · mowa 1.0.1 · edytor sceny 0.43.0 — 2026-11-20 (dźwięki UI, pełny reset)

### Dodane
- **Dźwięki UI gry** (`js/gameui/sounds.js`): kliknięcie i najechanie na przycisk, otwarcie i zamknięcie ekranu
  menu albo okna, powrót, pisanie tekstu dialogu, wybór, kupno i odmowa w drzewku, baner, wpis w dzienniku — każda
  skórka ma swój zestaw (space: piknięcia, battle: metalowe przekaźniki i klawisze, engine: ciche tyknięcia), własny
  w polu `sounds` skórki (zasób uiskin); laboratorium UI: okno Skórka → **Sounds** z odsłuchem.
- **Głosy postaci w dialogu**: `say({ who, text, voice })` albo `voices: { postać: głos }` w definicji UI — gotowy
  głos VoiceKit albo zapisany w laboratorium mowy; laboratorium UI: okno Dialog → **Voice**; API sceny `ui say { voice }`.
- Mikser: szyna **interfejsu** (`ui`) z głośnością gracza `settings.audio.ui` — suwak **Interface** w Opcje → Dźwięk
  i w oknach Mikser laboratoriów dźwięku.
- SfxKit, dźwięk interfejsu: nowe rodzaje (pik, tyk, przekaźnik, otwarcie, zamknięcie, klawisz, potwierdzenie,
  odmowa), ton i poziom.

### Zmienione
- OPCJE → **Wyczyść zapisane ustawienia** czyści całą pamięć GameLaboratory w przeglądarce: localStorage
  i sessionStorage (ustawienia wszystkich stron, układ okien, paski, język, zasoby z nazwą, sceny, dziennik),
  IndexedDB, pamięć podręczną, service workery i ciasteczka — wcześniej tylko ustawienia bieżącej strony.

## Program 0.86.0 · pojazdy — ląd 1.23.0 · efekty dźwiękowe 1.1.0 · edytor sceny 0.42.0 — 2026-11-20 (dźwięki modeli)

### Dodane
- **Dźwięki modeli jako zdarzenia** (`js/models/shared/sound-events.js`): model nie gra dźwięku, zgłasza ruch części
  (`onSound`: drzwi zaczynają się otwierać, podwozie doszło do końca…), a opis dźwięku ma w swoich danych
  (`info.sounds`). Słucha laboratorium albo gra (`js/audio/model-sounds.js`; w edytorze sceny — ▶ Graj).
  Polonez: zamek i trzaśnięcie drzwi; Urbino 18: syk drzwi pneumatycznych; Abrams: właz; Spitfire: hydraulika
  i blokada podwozia, klapy, owiewka.
- Dane silników w modelach (`info.sounds.engine`: cylindry, obroty, napęd elektryczny) — Polonez, Abrams, Spitfire,
  Błyskawica, Orzeł, barka; Urbino 18, nurek i łaziki — elektryczne. Dźwięk silnika w scenie bierze je stąd.
- SfxKit: **drzwi / właz** (samochód, właz, autobus, drewniane; otwarcie, zamknięcie) i **hydraulika / serwo** (czas,
  ton, blokada) w nowej kategorii Mechanizmy; odległość pełnej głośności każdego dźwięku (`REF`) w kicie.
- Laboratorium pojazdów lądowych słucha modeli (część robocza, podwozie, klapy).
- ▶ Graj: część robocza modelu (drzwi, właz, owiewka, rampa) jako akcja **work** jazdy, lotu i małej jednostki.
- Edytor sceny: **podgląd zasięgu dźwięku** — przy zaznaczonym obiekcie z dźwiękiem dwie kule (pełna głośność
  i granica 10%), suwak **Zasięg dźwięku** w oknie Właściwości (pole `soundRange`, także w API).

### Zmienione
- Urbino 18 jest elektryczny — w 0.85.0 grał jak diesel.

## Program 0.85.0 · edytor sceny 0.41.0 — 2026-11-20 (dźwięk w scenie)

### Dodane
- **Dźwięk w scenie** (`js/scene/sounds.js`): w ▶ Graj obiekt z polem **Dźwięk** gra w swoim miejscu i idzie za nim —
  gotowy dźwięk (ogień, silnik, ptak…), gotowe tło miejsca (las, park, brzeg morza, burza, noc, ognisko) albo zapisane
  w laboratorium efektów dźwiękowych; silniki pojazdów z zachowań (samochód z biegami, okręt, mała jednostka, samolot,
  przeładowarka; łaziki i nurek — napęd elektryczny; statki kosmiczne — huk silników z mocą); strzały i wybuchy statków,
  rozbicie samolotu lub lądownika, efekty z polecenia `effect` — swój dźwięk. Głośność maleje z odległością od kamery.
- API sceny: pole `sound` w `add` / `set`, polecenie `sound { sound, at }`; lekarz sceny zgłasza brakujący dźwięk.
- SfxKit: źródło w miejscu przesuwane (`move`), odległość pełnej głośności (`ref`).

## Program 0.84.0 · laboratorium dźwięku: muzyka 1.3.0, efekty 1.0.0, mowa 1.0.0 · UI gry 1.5.0 · edytor sceny 0.40.0 — 2026-11-20 (grupa dźwięku i mikser)

### Dodane
- **Mikser silnika** (`js/audio/mixer.js`): jeden kontekst Web Audio, szyny muzyki, otoczenia, efektów i mowy →
  kompresor → głośność ogólna i wyciszenie; dźwięk przestrzenny (słuchacz = kamera, źródła w miejscu, HRTF); wspólny
  szum; strumień do nagrań. Opis: `docs/audio/README.md`.
- **Ustawienia dźwięku gracza** (`settings.audio`: ogólna, muzyka, otoczenie, efekty, mowa, wyciszenie) i gotowy ekran
  Opcji **Dźwięk** w UI gry (`screens: { audio: 'standard' }`, obok Grafiki i Sterowania).
- **Grupa dźwięku** (przełącznik na pasku, barwa `--sound`): muzyka · efekty · mowa.
- **Laboratorium efektów i otoczenia** (`labs/sound-effects.html`, kit **SfxKit** `js/audio/sfx/`): wybuchy, strzały,
  grzmot, plusk, uderzenia (z aTrain), trafienia, ptaki, dźwięki interfejsu (z Battle); dźwięki ciągłe — wiatr,
  deszcz, morze, strumień, ogień, świerszcze, miasto, silnik, pisk koła, buczenie prądu; tła miejsc z warstw (las,
  park, brzeg morza, burza, noc, ognisko); dźwięk w przestrzeni; zasoby `sound` i `ambience`; `window.SfxApi`.
- **Laboratorium mowy** (`labs/sound-speech.html`, kit **VoiceKit** `js/audio/voice/`): mowa przeglądarki (w wybranym
  języku), głos syntetyczny z formantów (sylaby z tekstu, intonacja), szept; efekty głosu (radio, robot, echo,
  odległość), nagrywanie, gotowe głosy, zasób `voice`; `window.VoiceApi`.
- Okno **Mikser** w laboratoriach dźwięku (`js/labs/shared/mixer-window.js`) — te same głośności co w grze, mierniki szyn.

### Zmienione
- Laboratorium muzyki: gra przez szynę muzyki miksera, okno Mikser; głos robota i szepty MusicKit przeniesione do
  VoiceKit (brzmią tak samo).
- Edytor sceny: ▶ Graj ustawia głośności z Opcji → Dźwięk i słuchacza w kamerze.

## Program 0.83.0 · laboratorium miasta 1.1.0 · edytor sceny 0.39.1 · doktor modeli 1.3.2 — 2026-11-20 (budynki Warszawy)

### Dodane
- **Budynki Warszawy z OpenStreetMap w laboratorium miasta** (grupa „Warsaw (OpenStreetMap)”): pl. Defilad 1
  z iglicą, dworzec przy Al. Jerozolimskich 54, Złota 44, Emilii Plater 49, Chmielna 69, pl. Europejski 1, rondo ONZ 1,
  Twarda 2/4 —
  bryła z mapy (obrys, części z wysokościami, początkiem nad gruntem, dachami i kolorami), wygląd CityKit (styl
  każdego budynku: mur, okna, parter, gzymsy; zmieniany w oknach Fasada i Parter), z wersją bliską i wypaloną daleką
  (pl. Defilad 1: ok. 470 000 → 17 000 trójkątów). Dane © współtwórcy OpenStreetMap (ODbL).
- `tools/city-osm.mjs` — pobiera budynki z Overpass do `js/models/city/landmarks/osm-data.js`; uruchamiane w GitHub
  Actions (`city-osm.yml`), wynik dopisywany do repozytorium.
- CityKit: obrys w swoim miejscu i z dziedzińcami, część zaczynająca się nad gruntem (`base`), pas bez okien nad
  ostatnią kondygnacją (`attic`), dachy namiotowe / iglice / stożki (`pyramid`) i kopuły (`dome`), wysokość dachu
  w metrach (`roof.height`), `build(opis)` — zwykły budynek albo z mapy (`landmark`); części budynku scalone po
  materiale, materiały kafelków wspólne.
- Edytor sceny: zasób `building` z budynkiem z mapy stawia go w scenie; doktor modeli bada budynki z mapy.

### Zmienione
- Laboratorium miasta: domyślna odległość przełączania na wersję daleką 2 × promień budynku (40–150 m) — dalej siatka
  z bliska migotała drobnymi ramami.

## Program 0.82.0 · laboratorium miasta 1.0.0 · edytor sceny 0.39.0 · doktor modeli 1.3.1 — 2026-11-20 (kreator budynków)

### Dodane
- **Laboratorium miasta** (`labs/city.html`, kit **CityKit** `js/models/city/`): kreator budynków — dom, kamienica, blok,
  wieżowiec, biurowiec, market — na dowolnym obrysie (prostokąt, L, U, narożnik ze ściętym rogiem albo narysowany
  na gruncie). Okna (pojedyncze, pasmowe, ściana kurtynowa; słupki, ślemię, wnęka), wejścia, witryny, przeszklenia,
  balkony, cokół, gzymsy i dachy (płaski z attyką, dwuspadowy, kopertowy, mansardowy) rozmieszczane proceduralnie
  z opisu (JSON); mur z materiałów MatKit. Zapis pod nazwą — zasób **building**; `CityApi` dla AI.
- **Wypalona fasada z paralaksą** — wersja daleka budynku: fasada wypalona na procesorze w tekstury (barwa, normalne,
  wysokość, AO / szorstkość / metaliczność, numer okna) z tego samego układu co siatka, ściany jako płaskie prostokąty
  z mapowaniem paralaksy (parallax occlusion mapping) — okna we wnękach, wystające parapety, gzymsy i balkony
  (kamienica ok. 7 000 → 170 trójkątów, blok 31 000 → 76, wieżowiec 78 000 → 188). Przełączanie z odległości.
- Okna świecą nocą — te same blisko i daleko (liczba z ziarna liczona tak samo w JS i w shaderze); w edytorze sceny
  z pory dnia światła sceny.
- Prefabrykaty `city/<rodzaj>` w edytorze sceny (rodzina „Budynki miasta”, wersja daleka, pole `asset` — budynek
  z laboratorium); doktor modeli bada wszystkie rodzaje (wersja bliska).
- Schemat silnika: budynki miasta w modelach, zasób „budynek”, wypalone fasady w renderze.

## Program 0.81.0 · UI gry 1.4.0 · edytor sceny 0.38.0 — 2026-11-20 (poziom jakości silnika)

### Dodane
- **Poziom jakości silnika** (`js/render/quality.js`): jedno miejsce, z którego czytają modele, materiały, efekty,
  woda i scena — ustawiany z ustawień grafiki gracza (`applyGraphics`), bez nich pełna jakość.
  - **Szczegóły modeli z odległości (LOD):** prefabrykaty z wersją daleką (`lod: true`, `build({ detail: 0.5 })` —
    okręty, budowle, rośliny, statki kosmiczne, roboty morskie, łaziki, moduły bazy, ciała niebieskie, ludzie i stwory,
    złomowisko); świat edytora przełącza je z odległości (próg z wielkości modelu × odległość szczegółów gracza),
    wersja daleka budowana przy pierwszej potrzebie, z własnym `tick`; model, którego części rusza zachowanie, zostaje
    bliski (`lodFree` — przedmiot, bryła — może być daleki).
  - **Tekstury:** niska jakość — mapy MatKit w połowie rozdzielczości (od następnego wczytania), filtrowanie
    anizotropowe 1 (od razu, wszystkie tekstury sceny).
  - **Gęstość efektów:** liczby cząstek EffectKit (odłamki, iskry, ogon kuli plazmy, holowanie…) i ognia pieca.
  - **Detal wody:** siatka morza 192 × 160 albo 96 × 80, drobne zmarszczki × 0,5 (`stage.setWaterDetail`).
  - **Zasięg widzenia:** daleka płaszczyzna kamery i zasięg cieni × 0,5…1.
  - **Cienie drobnych części:** siatki do 0,25 m bez cienia przy niższej jakości.
- Ustawienia gracza: `lod`, `texture`, `fx`, `water`, `view`, `smallShadows` w `settings.gfx`, w zestawach (lekki:
  0,6 · niskie · 0,5 · bez detalu · 0,7 · bez) i na ekranie Grafika.
- **Schemat silnika** (Pomoc → Schemat silnika, `docs/guides/engine-architecture.md`): stan 0.81.0 — fizyka brył na
  lądzie, przeładowarka i maszyny, wejście z klawiszami gracza, poziom jakości w renderze, drzewka i Opcje w UI gry,
  ustawienia gracza w zapisie, nowe zasoby z nazwą.

### Zmienione
- Magazyn ustawień przeniesiony do `js/core/settings.js` (warstwa wspólna — UI gry, edytor i render zależą od niego,
  nie od UI gry); przedmioty złomowiska w świecie przedmiotów (`itemKit`) — z modeli do zachowań
  (`js/behaviors/land/junk-items.js`; modele nie wiedzą o świecie fizyki).
- Dokumentacja: poziom jakości (`docs/guides/rendering.md`), prefabrykaty z LOD i `lodFree` (`docs/scene/README.md`),
  ustawienia gry (`docs/labs/gameui.md`), mapa dokumentacji, `CLAUDE.md` (Grafika), edytor (`editor/README.md`).

## Program 0.80.0 · UI gry 1.3.0 · edytor sceny 0.37.0 — 2026-11-20 (ustawienia gry: grafika i sterowanie)

### Dodane
- **Ustawienia gry** (`js/gameui/settings.js`, z Battle `js/core/settings.js` z historią): magazyn ustawień gracza
  (zapis w przeglądarce, sanitize) — grafika (rozdzielczość, wygładzanie, cienie i ich jakość, oświetlenie dynamiczne,
  poświata, jasność, nasycenie, licznik klatek; zestawy wysoka / lekka), mysz (czułość obracania i przybliżania),
  klawisze czynności (kody klawiszy, niezależne od układu klawiatury), proste ustawienia danej gry (np. głośność).
- UI gry: pozycje menu **zestaw** (`presets`) i **klawisze** (`keys` — klik i wciśnięcie klawisza), opcja wyboru
  `{ value, label }`, akcja `reset:<część>`; gotowe ekrany **Grafika** i **Sterowanie** (`"graphics": "standard"`,
  `"controls": "standard"`); `createGameUI(…, { settings })`, akcja `settings`, `ui.fps()`. Przykłady mają je w Opcjach
  albo w pauzie.
- Grafika gry na scenie: `js/render/game-graphics.js` (`applyGraphics`, `lookParams`, `lights`).
- **Laboratorium UI gry 1.3.0**: zmiany grafiki w menu widać od razu na scenie za UI.
- **Edytor sceny 0.37.0**: w ▶ Graj działają ustawienia gracza — grafika, czułość myszy i klawisze (sterowanie z kodów
  klawiszy z ustawień); po Stop edytor wraca do swojego wyglądu.

### Zmienione
- `TODO.md`: punkt 8 (Hive Hunger) odhaczony; PatientZero na potem.

## Program 0.79.0 · pojazdy (ląd) 1.22.0 · budowle 1.5.2 · edytor sceny 0.36.0 — 2026-11-20 (złomowisko: toczenie, odrzut, skala, ugięcie)

### Dodane
- Przedmioty na lądzie (`js/behaviors/land/items.js`): **walce** — opony, beczki, puszki i garnki są graniastosłupami
  (16 ścian bocznych dla dużych, 8 dla małych) i **toczą się po obwodzie**; opona ma bezwładność pierścienia; zderzenia
  brył wypukłych (SAT na normalnych ścian i iloczynach krawędzi). Kształt z zderzacza gry: `shapeOf`
  (`js/models/junkyard/properties.js`).
- Przeładowarka (`land/grapple.js`): **odrzut** — to, w co uderzy pojazd, oddaje impuls (prędkość wzdłuż i w bok, obrót,
  zawieszenie), uderzenie w głowicę chwytaka popycha wahadło; **ugięcie w łuk** — wysięgnik i ramię wyginają się pod
  ciężarem jak w grze (`js/models/junkyard/vehicle/bow.js`, z gry Złomowisko).

### Poprawione
- Zderzacze w skali: `obbFrom` bierze skalę z macierzy — maszyny, bryły otoczenia i przedmioty w skali obiektu
  (edytor sceny) zderzają się w swojej wielkości; maszyny w skali: tłok, tygiel, objętość tygla i form (× S³), sztabki
  i ruch strumienia metalu rosną z modelem.

## Program 0.78.1 · budowle 1.5.1 · edytor sceny 0.35.1 — 2026-11-19 (zgniatarka do puszek: niższa ścianka kosza)

### Poprawione
- JunkKit, zgniatarka do puszek v1.0.1 (z gry Złomowisko 0.4.2, commit przeniesiony z historią): ścianka kosza od
  strony zgniatarki niższa (0,38 m) — zsyp przechodził przez nią (test `pierce` doktora modeli) i wypchnięte puszki
  stawały na ściance; teraz zsyp jest nad nią i puszki zsuwają się do kosza (w próbie 22 z 25). Wzorzec doktora:
  bez wyniku `pierce`, 5420 trójkątów zamiast 5492 (mniej prętów siatki w niższej ściance).

## Doktor modeli 1.3.0 — 2026-11-19 (test „pierce”)

### Dodane
- Test **`pierce`** (ostrzeżenie): zderzacz przechodzi na wylot przez cienki zderzacz (płytę) — wystaje z obu jej stron
  w obrębie jej powierzchni, a linia przecięcia biegnie przez płytę, nie przy jej krawędzi (zachodzące blachy w rogu
  i ściana na podłodze nie są błędem). Działa, gdy źródło poda zderzacze (`opts.colliders`); złomowisko podaje
  `colliders()` maszyn i otoczenia. Strona rysuje oba zderzacze krawędziami. Stanowisko testowe: zsyp przez ścianę
  (znaleziony), blachy w rogu i ściana na podłodze (nie).
- Wzorzec: nowy wynik w zgniatarce do puszek — zsyp przechodzi przez ściankę kosza (puszki wypchnięte na zsyp stają na
  ściance), i na stanowisku testowym.

## Program 0.78.0 · pojazdy (ląd) 1.21.0 · budowle 1.5.0 · edytor sceny 0.35.0 — 2026-11-19 (złomowisko w działaniu)

### Dodane
- Zachowanie **przedmioty na lądzie** (`js/behaviors/land/items.js`): luźne przedmioty jako bryły sztywne — grawitacja,
  grunt, zderzenia ze sobą, z bryłami nieruchomymi i ruchomymi (SAT, impulsy sekwencyjne, tarcie jak w grze: guma 0,9,
  reszta 0,55), **obroty od uderzeń** (przewracanie się, toczenie po krawędzi), usypianie stosów, zgniatanie skalą.
- **Maszyny złomowiska w działaniu** (`js/behaviors/land/machines/`, z gry Złomowisko z historią): zgniatarka do puszek
  i prasa 400 kN (tłok pcha przedmioty, zgniata najsłabszy wg `crush` / `minScale`, puszka → puszka zgnieciona), piec na
  papier (papier i tektura płoną, ogień i dym), piec indukcyjny (nagrzewanie, topnienie do kąpieli, przechył i wylew),
  linia odlewnicza (strumień metalu w rynnie, formy na dwóch przenośnikach, rozdzielacz, sztabki wg składu). Zasady gry
  (skup, ceny) zostały w grze.
- JunkKit: właściwości przedmiotów `js/models/junkyard/properties.js` (metal, topnienie, gęstość, palenie, guma; bryły
  z zderzaczy gry, `itemKit` — tworzenie, zamiana, żarzenie), wygląd ognia `fire.js` i stopionego metalu `lava.js`.
- **Laboratorium budowli 1.5.0**: maszyny złomowiska pracują — sekcja *At work* w oknie Budowla: przyciski maszyny,
  wsad przedmiotów, odczyty; piec indukcyjny stoi razem z linią odlewniczą (jak w grze).
- **Edytor sceny 0.35.0**: w grze (▶ Graj) przeładowarka jeździ i chwyta (`grapple`), przedmioty złomowiska są bryłami
  (`item`), maszyny pracują (`machine`, akcje 1…9), platforma, ogrodzenie i skup są bryłami (`solid`) — wszystko na
  wspólnym świecie przedmiotów; klawisz R (z F) — ramię przeładowarki.

### Zmienione
- **Laboratorium pojazdów (ląd) 1.21.0**: przedmioty przed przeładowarką przewracają się i obracają od uderzeń;
  przeładowarka na wspólnym świecie przedmiotów (bez własnych zderzeń), chwyta też przedmioty leżące przewrócone.

## Program 0.77.0 · pojazdy (ląd) 1.20.0 — 2026-11-19 (przeładowarka: zawieszenie i zderzenia)

### Dodane
- Zachowanie przeładowarki (`js/behaviors/land/grapple.js`): **zawieszenie** — podwozie na 4 sprężynach z liczbami
  kontrolera Rapier z gry (sztywność 60 i tłumienie 4,4 / 2,3 × masa podwozia, do 110 kN na koło, skok 0,32 m);
  pochylenie, przechył i unoszenie od przeciwwagi, chwytaka z ładunkiem (obracają się z nadwoziem) i przyspieszeń
  jazdy; koło bez nacisku odrywa się.
- **Zderzenia przedmiotów** ze sobą, z pojazdem (zderzacze z gry) i z gruntem: SAT na prostopadłościanach, zderzenie
  niesprężyste z tarciem; przedmioty leżą na sobie, pojazd je pcha.
- Laboratorium pojazdów (ląd): odczyt pochylenia i przechyłu oraz nacisku na każde koło.

### Uproszczenia
- Przedmioty nie obracają się od zderzeń; pojazd nie odczuwa zderzeń z przedmiotami.

## Program 0.76.0 · pojazdy (ląd) 1.19.0 — 2026-11-19 (przeładowarka jeździ i chwyta)

### Dodane
- Zachowanie **przeładowarka z chwytakiem** (`js/behaviors/land/grapple.js`, środowisko ląd) — z gry Złomowisko,
  przepisane z Rapier na fizykę GameLaboratory z liczbami z gry: jazda siłami (`land/drive.js`: 18 t, 26 kN, 14 m/s,
  skręt 0,55 rad), hydraulika nadwozia, wysięgnika i ramienia (prędkości i zakresy z gry), chwytak jako wahadło na
  przegubie kulowym (Verlet, tłumienie 3/s), 4 szczęki na silnikach położenia z kontaktem sprężystym z przedmiotem
  i gruntem — przedmiot trzyma tarcie μ·ΣN, dopóki przenosi jego ciężar; ugięcie wysięgnika i ramienia od ładunku.
- **Laboratorium pojazdów (ląd)**: przeładowarka jeździ i chwyta (W/S, A/D, ←/→, ↑/↓, R/F, Spacja — jak w grze);
  przed nią przedmioty ze złomowiska (opony, beczki, gazety, karton, garnek, opona traktorowa); odczyty: prędkość,
  chwytak, ładunek, ugięcie. Rodziny w laboratorium mogą mieć `prepare()` (ładowanie przed budową) i `leave()`.

### Uproszczenia (opis w `docs/behaviors/README.md`)
- Podwozie nie przechyla się od ciężaru, przedmioty nie zderzają się ze sobą ani z pojazdem, chwytak obraca się wokół
  pionu za ramieniem, wysięgnik nie wygina się w łuk (ugięcie zmienia kąty).

## Program 0.75.0 · przedmioty 1.0.0 · budowle 1.4.0 · pojazdy (ląd) 1.18.0 · edytor 0.34.0 — 2026-11-19 (złomowisko)

### Dodane
- **Modele ze Złomowiska** (repo Trash, z historią) jako JunkKit `js/models/junkyard/`: przedmioty, maszyny, otoczenie
  i pojazd w prawdziwej skali i masie, z LOD 0 / 1, opisem zderzacza (`shapes.js`) i oporem na zgniecenie; materiały
  jako dane (`materials.js`), tekstury proceduralne przez MatKit (`textures.js`); spis `registry.js` z nazwami EN/PL.
  Opis: `docs/models/junkyard.md`.
- **Laboratorium przedmiotów** (`labs/items.html`, kategoria Świat): opony samochodowa, rowerowa i traktorowa, puszka
  (cała i zgnieciona), garnek, gazety, karton, beczka, sztabki — model z bliska i z daleka obok siebie, warianty,
  siatka, kształt zderzenia z części wypukłych, wymiary, masa, opór na zgniecenie; `ItemsApi`.
- **Laboratorium budowli**: grupa „Junkyard (on land)” — piec na papier, zgniatarki do puszek i metalu, piec
  indukcyjny, linia odlewnicza, platforma, ogrodzenie z bramą, punkt skupu; bez morza, na suchym gruncie, części
  do włączania i wyłączania.
- **Laboratorium pojazdów (ląd)**: przeładowarka z chwytakiem — obrót nadwozia, wysięgnik, ramię, obrót chwytaka
  i szczęki suwakami (bez jazdy: jazda i chwytanie przez fizykę zostały w grze).
- **Edytor sceny**: rodzina prefabrykatów „Junkyard” (20 modeli).
- Doktor modeli: źródło `tools/doctor/sources/junkyard.js`; wzorzec uzupełniony o 20 modeli (inne bez zmian).
- `vendor/three/addons`: `ConvexGeometry` i `ConvexHull` (r186, do rysowania zderzaczy).

## Program 0.74.0 · drzewka 1.1.0 · UI gry 1.2.0 · sztuka 1.3.0 — 2026-11-19 (laboratorium drzewek, etap 2)

### Dodane
- **Widok „płytka drukowana”** drzewka (`js/gameui/tree/pcb.js`) z okna Badania Space, z historią (`techTree.js`,
  `research.css` → `js/gameui/css/tree.css`, tło z horyzontem planety `js/gameui/tree/img/research-bg.jpg`): ścieżki
  miedzi z impulsami, węzły w obręczach z nitami, poziom jako pierścień, koszt w pigułce. Dla dowolnego drzewka; głębsze
  niż 3 poziomy ściska się do widoku. Bez innerHTML i atrybutów style (ikony przez DOMParser, style przez CSSOM).
- **Dwa drzewka Space** jako przykłady (`samples/space.js`, z `techTreeData.js`): rój (prędkość, siła żucia, odporności,
  wielkość roju — koszty i poziomy z `config.js`) i programowanie (całe „wkrótce”); teksty EN/PL z i18n Space.
  Rejestr przykładów `samples/index.js`.
- Format `gamelab-tree`: pole **`view`** (`radial` | `pcb`), węzeł z **poziomami** (`levels`, `growth`: koszt poziomu L =
  round(cost · growth^L), efekt na poziom) i rodzaj **`hub`** (rozgałęzienie: nie kupowane, otwarte z rodzicem).
  `TreeState`: `level`, `costOf`, zapis `{ levels, spent }` (dawny `{ owned }` się wczytuje).
- **Drzewko jako okno w UI gry**: blok `{ type: 'tree', tree, points }` (`js/gameui/gameui.js`) — kupno za punkty ze stanu
  gry, akcja `buy`, `ui.tree()`, `ui.buy()`; w laboratorium UI gry okno **Research** (R) w przykładzie Space command,
  `GameUIApi.tree`, `GameUIApi.buy`.
- **Tło drzewka z laboratorium sztuki**: nowy zasób z nazwą **`image`** (opis ArtKit; zapis w oknie Format and export,
  `ArtApi.save/load/saved`), malowany od nowa w tle drzewka (`js/gameui/tree/background.js`) — w obu widokach.
- Laboratorium drzewek: wybór widoku na pasku, okno Węzeł z poziomami i wzrostem kosztu, ikony obu widoków, tło z listy
  obrazów, `TreeApi.view`, `TreeApi.background`; widok promienisty pokazuje poziomy i rozgałęzienia.

## Program 0.73.0 · drzewka 1.0.0 — 2026-11-14 (laboratorium drzewek, etap 1)

### Dodane
- **Laboratorium drzewek** (`labs/trees.html`, kategoria UI, obok UI gry): drzewko ulepszeń albo badań gry jako dane
  (format `gamelab-tree`, `js/gameui/tree/tree.js`) — gałęzie z kolorami, węzły z rodzicami (którykolwiek albo
  wszyscy), koszt, efekt (statystyki, które się sumują), teksty EN/PL, ikona, notatki, pole `background` (tło —
  w etapie 2). Z Hive Hunger, z historią: dane i stan gracza, widok promienisty w pixel arcie (`radial.js`, rozmiar
  z elementu widoku), edytor (Wybierz / Dodaj / Połącz, przeciąganie, okna Węzeł i Gałęzie, eksport i import JSON).
  Tryb **Próba**: punkty, kupowanie, zsumowane efekty; liczby drzewka (koszt całości, najdłuższa i najdroższa droga).
  Okno **Sprawdzenie**: węzły nieosiągalne, pętle, brakujący rodzic, brak opisu, efekt bez znaczenia. Przykład:
  drzewko Hive Hunger. `TreeApi` dla AI.
- Zasób z nazwą **`tree`** (`js/scene/assets.js`): zapisane drzewko.

## Program 0.72.1 · edytor sceny 0.33.1 — 2026-11-14 (poświata w jaskini)

### Dodane
- Podziemie: pole wyboru **Poświata w jaskini** (okno Środowisko, `env.caveGlow`, domyślnie włączone) — słabe światło,
  żeby jaskinię było widać; wyłączone — prawdziwa ciemność, świecą tylko lawa i światła gracza. Zapisane w scenie,
  działa przy edycji i w ▶ Graj; w API `env` z `caveGlow`.

## Program 0.72.0 · rośliny 1.4.0 — 2026-11-14 (roślina jako zasób z nazwą)

### Dodane
- **Roślina jako zasób z nazwą** (rodzaj `plant`): laboratorium roślin zapisuje okaz — gatunek, ziarno, wielkość,
  szczegółowość, porę roku (okno Rośliny → Okaz → Zapisz, lista zapisanych, `PlantApi`). W edytorze sceny model
  z rodziny Rośliny wybiera ją w oknie Obiekt (pole `asset`; budowany jest zapisany gatunek), w API `add` / `set`
  z `asset`.

### Zmienione
- Generator zombie w kategorii **Materiały i grafika**, obok Pixel Studio (był w „Życie i postacie”).

## Program 0.71.1 · generator zombie 1.2.1 — 2026-11-14 (porządek plików i dokumentacji)

### Zmienione
- Nazwy plików według zasady „małe litery, słowa łączone myślnikiem”: `docs/labs/walkers/roadmap.md`,
  `docs/labs/walkers/img/hud-done.png`, `tools/img/build-cifar.py`, `tools/img/build-quickdraw.py`,
  `tools/lang/build-wasm.js` (odwołania poprawione, także błędna ścieżka `img/tools/`). Pliki `LICENCJA.txt` przy
  danych zostają wielkimi literami, jak pliki licencji.
- Generator zombie: skrypt we własnym folderze `js/labs/zombies/zombies.js` (był w folderze Pixel Studio), dokument
  `docs/labs/zombies.md` (był w `docs/labs/pixel/`), ścieżki `pixel/zombies.html` → `labs/zombies.html`.
- Dokumentacja: mapa `docs/README.md` w kolejności kategorii z grupami, lekarz sceny i transformator wśród narzędzi,
  pełna lista zachowań; jaskinie i efekty w rozbiorze laboratoriów, silnik sceny (jaskinia jako obiekt i teren, strzał,
  skan i uszkodzenia statków przez efekty), edytor (podziemie), laboratorium lądu (grupa „Teren”), martwe odnośniki
  w `docs/models/train/grafika.md`.

## Program 0.71.0 · jaskinie 1.3.0 · ląd 1.7.1 · edytor sceny 0.33.0 — 2026-11-14 (jaskinia jako teren)

### Dodane
- **Grupa „Teren”: ląd · jaskinie** — przełącznik grupy na pasku obu laboratoriów, poświata w menu i podświetlenie
  kafelków (`--terrain`); jaskinie w katalogu zaraz za lądem.
- **Jaskinia jako zasób z nazwą** (rodzaj `cave`): laboratorium jaskiń zapisuje kształt i skałę (okno Jaskinia →
  Zapisz, lista zapisanych, `CaveApi`). W edytorze sceny: model *Jaskinia* z polem `asset` (jaskinia jako obiekt)
  albo **powierzchnia „Podziemie”** (`env.surface: "underground"`, `env.cave`): cała plansza to jaskinia — bez
  nieba, morza, gruntu i słońca, ze słabą poświatą; zachowania według praw lądu; lekarz sceny ostrzega przed
  okrętami i samolotami w jaskini i brakującą jaskinią. API: `env` z `surface: "underground"` i `cave`.
- TODO: rozległe jaskinie (kawałki liczone wokół gracza) i wejście do jaskini wycięte w lądzie.

## Program 0.70.0 · efekty 1.3.0 · pojazdy — kosmos 1.11.0 · edytor sceny 0.32.0 — 2026-11-14 (uszkodzenia statków z laboratorium efektów)

### Dodane
- Laboratorium efektów: **dym, iskry, wybuch (błysk i kule ognia), spalenizna, ognik** — z ShipKit
  (`js/render/effects/damage.js`, `DamageFx`; shadery, tekstury i liczby bez zmian).

### Zmienione
- **Uszkodzenia statków z laboratorium efektów**: ShipKit zostawia u siebie miejsca uszkodzeń (kotwice na częściach,
  lecą z odłamkami), odpadanie i łamanie części; dym, iskry, ogniki, spalenizna, błysk i kule ognia rysuje
  laboratorium efektów (`model.damageView()`, `model.onDamage`, `shipDamage`) — w laboratorium pojazdów i w edytorze.
- Wzorzec doktora modeli: bez krążków spalenizny (−160 trójkątów, −8 wywołań rysowania na statek); wymiary Haven
  i Swarmera mniejsze — ukryte krążki wystawały poza kadłub, teraz obrys to sam kadłub.

## Program 0.69.2 — 2026-11-14 (poprawka: fala uderzeniowa przy zniszczeniu statku)

### Naprawione
- Zniszczenie statku (ShipKit) znowu ma pomarańczową falę uderzeniową: od 0.69.0 korzystała z emitera skanu bez
  `env`, więc nie zgłaszała się nigdzie i znikała. Teraz idzie przez `model.onScan` jak skan (barwa wybuchu) —
  rysuje ją laboratorium efektów w laboratorium pojazdów i w edytorze sceny.

## Pojazdy — kosmos 1.10.1 · edytor sceny 0.31.1 — 2026-11-14 (efekt strzału według odznak)

### Zmienione
- Lista **Efekt strzału** (laboratorium pojazdów — kosmos, okno Obiekt w edytorze) w dwóch grupach według odznak
  efektów: Lot — od lufy do celu, potem W miejscu — u celu; przy nazwie odznaki wielkości (punktowy, obszarowy).

## Program 0.69.1 · efekty 1.2.0 — 2026-11-14 (odznaki efektów)

### Dodane
- **Odznaki efektów** (`FX_BADGES`, mogą się pokrywać): Lot (z punktu do punktu), W miejscu, Punktowy, Obszarowy.
  Laboratorium efektów: okno **Efekty** — lista z odznakami i filtr po odznakach; `EffectsApi.find(...odznaki)`.

## Program 0.69.0 · efekty 1.1.0 · pojazdy — kosmos 1.10.0 · edytor sceny 0.31.0 — 2026-11-14 (efekty roju, fala skanu)

### Dodane
- Laboratorium efektów: **10 nowych efektów** — z roju Hive Hunger (z historią): laser, promień przebijacza ze
  spiralną błyskawicą, rozwidlona błyskawica burzy, promień ściągający holownika, płaski promień tnący, pole siłowe
  wzmacniacza, skok w nadprzestrzeń; ze sceny gry: znacznik i tunel podprzestrzenny; z ShipKit: fala skanu.
  W grze to metody roju — gospodarz `js/render/effects/swarm-fx.js` podaje im „statki” z położeń efektu (obliczenia
  bez zmian). Barwy pola siłowego — wybór koloru.

### Zmienione
- **Fala skanu z laboratorium efektów**: statki i stacja (Codewing, Scribe, Swarmer, Haven) nie mają własnej
  powłoki skanu — akcja „scan” zgłasza skan (`model.onScan`, `makeScanEmitter` zamiast `makeScanWave`), a falę
  rysuje laboratorium pojazdów i edytor sceny. Wzorzec doktora modeli: bez powłoki skanu (−4416 trójkątów, −2
  wywołania rysowania na model; wymiary i problemy bez zmian).

## Program 0.68.0 · pojazdy — kosmos 1.9.0 · edytor sceny 0.30.0 — 2026-11-14 (strzały statków z laboratorium efektów)

### Zmienione
- **Strzały statków z laboratorium efektów**: statki ShipKit (Codewing, Scribe, Swarmer) nie mają już własnego
  pocisku ani błysku u lufy. Model decyduje tylko, gdzie są lufy i kiedy strzela, i zgłasza strzał
  (`model.onShot`, `makeShotEmitter` zamiast `makeBoltPool`); wygląd strzału to efekt z laboratorium efektów,
  wybierany dla statku — gotowy albo zapisany pod nazwą. Pojazd z dowolnej gry, efekt z dowolnej gry.
- Wzorzec doktora modeli: odciski trzech statków bez pocisków (mniej trójkątów i wywołań rysowania; wymiary
  i problemy bez zmian).

### Dodane
- Laboratorium pojazdów — kosmos: pod akcjami **Efekt strzału** (zapamiętany dla statku w tej przeglądarce).
- Edytor sceny: pole obiektu `shot` (okno Obiekt — „Efekt strzału”, API `add` / `set`), prefabrykat `shoots`.
- EffectKit: `createEffectLibrary` (jeden efekt na wybór: rodzaj albo zapisany efekt), `shotOptions` (strzał →
  efekt); LabLook: `through(paint)` — obraz przez soczewki efektów.

## Program 0.67.1 — 2026-11-14 (kategoria Efekty)

### Zmienione
- Laboratorium efektów ma własną kategorię **Efekty** (`--cat-effects`), zamiast „Materiały i grafika”.

## Program 0.67.0 · efekty 1.0.0 · bloki 1.2.0 · edytor sceny 0.29.0 — 2026-11-13 (laboratorium efektów)

### Dodane
- **Laboratorium efektów** (`labs/effects.html`, opis `docs/labs/effects.md`) z Hive Hunger (z historią): strzał
  z falą uderzeniową, kula plazmy z ognistym ogonem, odłamki, błyskawica, piorun łańcuchowy, kula cieczy (soczewka)
  i czarna dziura zaginająca obraz. **EffectKit** (`js/render/effects/`), stały krok 60 Hz. Każda liczba efektu na
  suwaku, zapis pod nazwą (zasób `effect`), dla AI `EffectsApi`.
- Edytor sceny: polecenie API `effect` (efekt albo zapisany efekt; punkty jako współrzędne albo obiekty sceny) —
  zdarzenie `effect` na szynie, świat je rysuje (soczewki przez potok kamery).
- Laboratorium bloków: ugryzione bloki stałe sypią odłamki w barwie rodzaju.

## Program 0.66.0 · bloki 1.1.0 · edytor sceny 0.28.0 — 2026-11-13 (bryła z bloków jako zasób z nazwą, kategoria Woksele)

### Dodane
- **Bryła z bloków jako zasób z nazwą** (rodzaj `blocks`, `js/scene/assets.js`): laboratorium bloków zapisuje bryłę
  pod nazwą (okno Bryła → Zapisz; lista zapisanych wczytuje ją z powrotem; `BlocksApi.save`, `load`, `saved`) razem
  z materiałami bloków stałych.
- **Zasób modelu w scenie**: pole `asset` obiektu (`scene-data.js`), prefabrykat z `assetKind` buduje model z danych
  zasobu (`build({ asset })`). Bloki: w edytorze okno Obiekt → „Bryła z bloków” (zapisane albo model domyślny),
  w API `add` / `set` z `asset`, `prefabs` mówi, jaki zasób model bierze; ponowny zapis w laboratorium przebudowuje
  bryłę w otwartym edytorze. Lekarz sceny: brakujący zasób obiektu — `missing-asset` z poprawką.
- Kategoria laboratoriów **Woksele** (`--cat-voxels`): laboratorium bloków przeniesione z „Materiały i grafika”.

### Zmienione
- BlockKit: materiały bloków stałych idą z bryłą (`def.mats`), zamiast zmieniać wspólne rodzaje — kilka brył w jednej
  scenie może mieć różne materiały; w laboratorium usunięcie wyboru materiału przywraca domyślny rodzaju.

## Program 0.65.0 — 2026-11-13 (kategorie laboratoriów w menu i na kafelkach)

### Dodane
- **Kategorie laboratoriów** (katalog: `cat` przy każdym wpisie, nazwy w `cats`, barwy `--cat-<id>` w
  `ui/style/tokens.css`): pojazdy, kosmos, świat (woda, ląd, wygląd), życie i postacie, materiały i grafika, UI
  i dźwięk, AI (język i obrazy), narzędzia. Laboratoria w katalogu ułożone według kategorii — tak je pokazuje menu
  i strona startowa (własna kolejność kafelków zostaje).
- Menu **Narzędzia**: pasek przewijania (lista nie mieści się na ekranie), nagłówek każdej kategorii i kolorowa kropka
  przy każdym laboratorium (nazwa kategorii w podpowiedzi); grupy (pojazdy, laboratoria kosmosu) dalej świecą swoim
  kolorem — dwa rodzaje grupowania. Narzędzia: edytor sceny, lekarz sceny, doktor modeli, kontrola kitów, transformator.
- **Kafelki**: kolorowa górna krawędź kategorii, etykieta z kropką i nazwą; po najechaniu na etykietę podpowiedź
  z listą laboratoriów kategorii i podświetlenie wszystkich jej kafelków.

## Program 0.64.0 · bloki 1.0.0 · edytor sceny 0.27.0 — 2026-11-13 (laboratorium bloków)

### Dodane
- **Laboratorium bloków** (`labs/blocks.html`, opis `docs/labs/blocks.md`) z Hive Hunger (z historią): bryły
  z bloków (skała, żelazo, lód, piaskowiec, woda, lawa, gaz) w warstwach (wierzch, pod spodem, głęboko, jądro, żyły,
  jeziorka); kształty: kula, sześcian, dwie kule, pudła, pas skał, kulki testowe, napis. **BlockKit**
  (`js/models/blocks/`); bloki stałe z materiałami z MatKit. Ugryzienie: woda i lawa wypadają jako krople, które
  zbijają się w pływające kule, gaz jako dryfująca chmura (`js/behaviors/space/liquids.js`, `gases.js`, stały krok
  60 Hz). Dla AI `BlocksApi`.
- Edytor sceny: rodzina prefabrykatów **Bloki**.

## Program 0.63.1 — 2026-11-13 (schemat silnika)

### Zmienione
- **Schemat silnika** (Pomoc → Schemat silnika, `docs/guides/engine-architecture.md`): pas laboratoriów (modele →
  prefabrykaty, ustawienia → zasoby z nazwą, materiały, jeszcze niepołączone), UI gry jako osobny blok, lekarze,
  materiały w zasobach; każdy blok oznaczony: działa, częściowo, w planie.

## Program 0.63.0 · materiały 1.0.0 — 2026-11-13 (laboratorium materiałów)

### Dodane
- **Laboratorium materiałów** (`labs/materials.html`, opis `docs/labs/materials.md`) i **MatKit**
  (`js/render/materials/matkit.js`): jedna biblioteka materiałów PBR — materiał to opis (rodzaj powierzchni, barwy,
  kafelek, szorstkość, metaliczność, nierówność, starzenie: zużycie, brud, rdza), z którego generator robi bezszwowe
  mapy (barwa, normalne, szorstkość, metaliczność, AO). 11 rodzajów (metal, blacha z nitami, malowany metal, drewno,
  skała, beton, cegła, papier, tkanina, tynk, lód), 17 gotowych; podgląd na bryłach w scenie bazowej z ruchomym
  słońcem, mapy do PNG, kafelki 3 × 3. Zasób `material`; dla AI `MaterialApi`.

## Program 0.62.0 · edytor sceny 0.26.0 · UI gry 1.1.0 — 2026-11-13 (UI gry w scenie)

### Dodane
- **UI gry w scenie:** pole `env.ui` (UI zapisane w laboratorium UI gry) — lista „UI gry” we Właściwościach
  środowiska; w ▶ Graj nakładka nad widokiem (`editor/js/play/gameui-play.js`) ze stanem gracza z zachowania
  (prędkość z jednostką, ciąg, wysokość, lądowanie, rozbicie…), sceną, czasem i radarem; akcje statków w dzienniku,
  akcje UI i wybory w dialogu jako zdarzenie `ui` na szynie, „quit” kończy grę; Esc — pauza UI (bez ekranu pauzy
  kończy grę jak dotąd).
- API: `env` z `ui`, polecenie `ui` (dialog, wpis, baner, ekran, okno — w czasie gry); lekarz sceny zgłasza
  brakujące UI.
- UI gry: element `value` z jednostką ze stanu (`unitBind`); przykład **Scene play** do ▶ Graj edytora.

## Program 0.61.0 · UI gry 1.0.0 · edytor sceny 0.25.0 — 2026-11-13 (laboratorium UI gry)

### Dodane
- **Laboratorium UI gry** (`labs/gameui.html`, opis `docs/labs/gameui.md`) i silnik **UI gry jako dane** (`js/gameui/`):
  ekrany menu (stos z cofaniem, przyciski, suwaki, przełączniki, wybory), HUD z dziewięcioma kotwicami (pasek, liczba,
  tekst, telegraf, wskaźnik steru, dziennik zdarzeń, baner, celownik, minimapa) powiązany ze stanem gry, okna w grze
  (klawisze, Esc) i okno dialogowe postaci i narratora (tekst po literze, wybory 1–9). Format `gamelab-ui`; skórki
  oddzielone od wyglądu laboratoriów — gotowe Space, Battle i silnika, własne zapisywane pod nazwą (zasoby `ui`
  i `uiskin`). Przykłady: dowództwo kosmiczne, bitwa morska, prosta gra. Dla AI: `GameUIApi` i zakładka API w konsoli.
- Przeniesione **z historią**: ze Space — zestaw UI (materiał z ziarnem, ramki, okno, dziennik zdarzeń, czcionki
  Antonio i Roboto Condensed), z Battle — pomocnik DOM, menu i HUD; przerobione na elementy z danych.
- Kafelek **Lekarz sceny** (narzędzia): otwiera edytor sceny od razu z oknem lekarza (`editor/index.html?doctor`).

### Zmienione
- Edytor: przycisk lekarza sceny — **Badaj** (EN: Examine), w oknie **Zbadaj scenę**.

## Program 0.60.0 · edytor sceny 0.24.0 — 2026-11-13 (lekarz sceny)

### Dodane
- **Lekarz sceny** (`js/scene/doctor.js`, opis `docs/scene/doctor.md`; plan, punkt 7): sprawdza układ sceny — model
  w złym środowisku (okręt na lądzie, drzewo na morzu, łazik w kosmosie, samolot bez powietrza), pod gruntem albo
  w powietrzu, obiekty wchodzące jeden w drugi, brakujące zasoby z nazwą, zachowanie niepasujące do modelu albo
  środowiska, orbity, koszt sceny (trójkąty, wywołania rysowania) względem budżetu. Uniwersalny, zgłasza i proponuje
  poprawki (polecenia API), niczego nie przestawia sam. API: `{"cmd":"check"}`; edytor: przycisk **Sprawdź** i okno
  **Lekarz sceny** z poprawkami jednym kliknięciem (Cofnij je odwraca).
- Pomysły w `TODO.md`: laboratorium scenariusza (treści i dialogi postaci i narratora), opisy statków i rzeczy w grze.

## Program 0.59.0 · sztuka 1.2.0 — 2026-11-09 (wszystkie obiekty ekspertyzy)

### Dodane
- **Reszta obiektów z artchecker, przeniesiona z historią**: fragment obrazu (oddarty róg, ubytki), popiersie z brązu
  i popiersie z marmuru w 3D (`js/render/art/exam/fragment.js`, `sculpture3d.js`, `marble.js`, opis
  `docs/labs/art/marble.md`) — w Examine; rzeźby obraca się przeciąganiem, przybliża kółkiem; widoki dzienny, UV, RTG.
- Banknot: suwak **Tilt** — hologram, farba zmienna optycznie i obraz utajony zależne od przechylenia (w grze rysowała
  je plansza).
- ArtKit: spękania z podwiniętymi brzegami wysepek farby (cupping) — relief zależny od kierunku światła.
- Pomysły w planie (`docs/guides/lab-breakdown.md`): wiki w menu Pomoc z ilustracjami z laboratoriów; tryb 3D
  laboratorium sztuki (obraz z mapą normalnych, światło, rama ze złoceniem).

### Poprawione
- Rękopis: korozja atramentu na odwrociu rysowana jak w grze 1.11.1 (poprawka z artchecker).
- Fragment obrazu bez odcięcia oddartej części (w grze odcinała ją plansza) — widok odcina ją sam.

## Program 0.58.0 · sztuka 1.1.0 — 2026-11-09 (ekspertyza z artchecker)

### Dodane
- **Silnik ekspertyzy z gry artchecker, przeniesiony z historią** (`js/render/art/exam/`, opis `docs/labs/art.md`,
  obiekty `docs/labs/art/`, historia `docs/history/artchecker.md`): obraz olejny fikcyjnego artysty z regionami
  (pigmenty z datami, kierunek pędzla, gęstość), banknot, moneta, znaczek i rękopis — każdy jako oryginał albo
  fałszerstwo jedną z metod (profile) ze zdradami widocznymi tylko w niektórych widokach: światło boczne, UV,
  podczerwień, RTG, spękania, odwrocie, światło przechodzące, rant, kąpiel znaku wodnego, mikroskop.
- Laboratorium sztuki: tryby **Paint** i **Examine** na pasku, okno Examination, `ArtApi.exam(spec)` i
  `ArtApi.examInfo()` dla AI.
- ArtKit: **pod lampą** (`view`) — namalowany obraz w świetle bocznym, UV, podczerwieni i RTG.

### Poprawione
- Lista widoków miała ten sam identyfikator co obszar podglądu (`#view`) — opcje trafiały do podglądu.

## Program 0.57.0 · sztuka 1.0.0 — 2026-11-09 (laboratorium sztuki)

### Dodane
- **Laboratorium sztuki** (`labs/art.html`, ArtKit `js/render/art/artkit.js`, opis `docs/labs/art.md`): obrazy 2D na
  płótnie — temat (pejzaż, martwa natura, portret, abstrakcja, motyw znaczka, własny obraz), technika (olej z widocznymi
  pociągnięciami i impastem, akwarela, ołówek, tusz, tusz patyczkiem, długopis, węgiel, pastel, flamaster, puentylizm,
  rytownictwo), powierzchnia (płótno, papier, drewno, pergamin, metal; relief w świetle bocznym, werniks, spękania,
  wiek), konwersje (półtony, paleta z ditheringiem, krawędzie, duotone, sepia, posteryzacja, pikseloza…) i formaty
  (znaczek pocztowy, rama, passe-partout). Zoom do 32× (pociągnięcia, włosie, splot). Każdy obraz to spec JSON z
  ziarnem — `ArtApi.render(spec)` i zakładka API w konsoli, dla gier i AI. Eksport PNG.

## Program 0.56.1 — 2026-11-07 (schemat silnika: reguły gry)

### Zmienione
- Schemat silnika (`docs/guides/engine-architecture.md` i Pomoc → Schemat silnika): nowe pole **Rules** (reguły gry) przed
  Scripts — stan rozgrywki, cele, punkty, role graczy, warunki końca rundy; dotyczą całej gry, nie jednego obiektu.

## Program 0.56.0 — 2026-11-07 (sprzątanie: PostKit usunięty)

### Usunięte
- **PostKit** (`js/render/postkit/postkit.js`) — dawny potok obrazu laboratoriów ze Space, od grafiki Battle tylko kod
  zapasowy: plik, jego skrypty w stronach (pojazdy · kosmos, ciała niebieskie, układy), gałąź w
  `LabKit.imageEffects` i dodatki Three.js, których używał tylko on (`Pass`, `UnrealBloomPass`, `CopyShader`,
  `LuminosityHighPassShader`, `FXAAShader` w `js/core/three-global.js`). Jego soczewkowanie, flara i promienie żyją
  w `js/render/space-fx.js`. Wygląd laboratoriów bez zmian.

## Program 0.55.0 · ciała niebieskie 1.5.1 · układy 1.4.1 — 2026-11-07 (efekty kosmosu wróciły do laboratoriów ze Space)

### Poprawione
- **Soczewkowanie, flara słońca i promienie światła znów działają w laboratoriach ze Space** (ciała niebieskie,
  układy): od przejścia na grafikę Battle (0.12.0) ich panel obrazu (`js/labkit/look-panel.js`, potok kamery
  LookPipeline) pomijał kroki laboratorium (`extra`) — teraz idą do efektów kosmosu potoku (`js/render/space-fx.js`).
  Panel ma przełączniki **LENSING**, **SUN FLARE**, **LIGHT RAYS** (domyślnie włączone).

### Zmienione
- Jeden potok obrazu: laboratoria ze Space, laboratoria Battle i edytor sceny rysują przez LookPipeline z efektami
  kosmosu; PostKit (`js/render/postkit/postkit.js`) jest już tylko kodem zapasowym spoza grafiki Battle.

## Program 0.54.0 · edytor sceny 0.23.0 — 2026-11-07 (efekty kosmosu w potoku kamery, słońce jako źródło światła)

### Dodane
- **Efekty kosmosu w potoku kamery Battle** (`js/render/space-fx.js`, LookPipeline `space = { lens, flare }`):
  soczewkowanie grawitacyjne czarnej dziury i flara słońca z promieniami światła — te same algorytmy co w PostKit
  (potok laboratoriów ze Space), jako kroki przed obróbką kamery. Pierwszy krok do jednego potoku obrazu (plan
  rozbioru, problem 7).
- Edytor sceny, kosmos: **słońce w scenie jest źródłem światła** — ciała niebieskie oświetla jego położenie (BodyKit
  `sunPosition`), statki światło sceny z jego kierunku (`stage.aimSun`); czarna dziura w scenie zagina obraz za sobą,
  słońce ma flarę i promienie.

## Program 0.53.0 · edytor sceny 0.22.0 — 2026-11-07 (budowa bazy)

### Dodane
- **Budowa bazy w edytorze sceny** (`editor/js/world/placer.js`, punkt 6 planu rozbioru): w zakładce Moduły bazy +
  (albo dwuklik) nie stawia modułu na środku, tylko daje hologram pod kursorem — turkusowy, gdy moduł pasuje,
  czerwony, gdy nie (linia stanu mówi dlaczego): za stromo (`maxSlope` modułu), na wodzie albo lawie (moduł „wet” może
  stać na płyciźnie do 1,5 m), za blisko innego modułu (obrysy `footprint`), poza lądem. Kliknięcie stawia moduł
  i zostaje się w budowie (następny obok), R obraca o 45°, Esc albo prawy przycisk kończy. Zasady jak w laboratorium
  powierzchni.
- **Zachowanie „budowa”** (moduły bazy, domyślne): w grze (▶) moduł rośnie od gruntu przez czas budowy z BaseKit
  (40–150 s) — bryła odcinana płaszczyzną, hologram reszty, świecący pierścień; linia stanu: ile zbudowano. Po
  zatrzymaniu gry — gotowy.

### Poprawione
- Scena bazowa: zwykły grunt (powierzchnia ląd bez terenu z laboratorium) znów widoczny — od 0.50.0 jego linia była
  przez pomyłkę w komentarzu i zamiast gruntu było widać pustkę pod niebem.

## Program 0.52.0 · pojazdy (ląd) 1.17.0 · edytor sceny 0.21.0 — 2026-11-07 (lądowanie)

### Dodane
- **Zachowanie „lądowanie”** (`js/behaviors/land/lander.js`, ląd): statek kosmiczny nad gruntem — bryła sztywna pod
  grawitacją planety, w jej atmosferze (opór ½ρ·CdA·v²), z silnikiem głównym, silnikami podnośnymi pod brzuchem
  (1,5 × ciężar na Ziemi — założone) i czterema podporami (sprężyna z tłumikiem, tarcie, moment). Przyziemienie
  szybciej niż 5 m/s w pionie — rozbity. Grawitacja i gęstość powietrza z planety (`T.gravity`, `T.air` z
  `js/envs/land/planet.js`; scena bazowa `gravity`, `airDensity`), na zwykłym lądzie — ziemskie.
- Laboratorium pojazdów — ląd: statki kosmiczne (Codewing, Scribe, Swarmer) na liście; startują 40 m nad gruntem;
  AUTO schodzi 1,5 m/s i siada, ręcznie: spacja — silniki podnośne, W / S — silnik główny, A / D — kurs.
- Edytor sceny: statek kosmiczny nad lądem dostaje domyślnie „lądowanie” (w kosmosie — „ciąg w próżni”); spacja —
  silniki podnośne; linia stanu: wysokość, prędkość pionowa, „wylądował” / „rozbity”.

## Program 0.51.0 · ląd 1.7.0 · edytor sceny 0.20.3 — 2026-11-07 (grunt i lawa planety)

### Dodane
- **Barwa gruntu planety** (LandKit `uGround`, `T.ground`): grunt z planety ma barwę jej skały zamiast ziemskiego
  biomu, z tą samą jasnością i wzorem — planety bez atmosfery (Luna, Mercury) szary regolit, rdzawe (Mars, Venus)
  czerwonobrązowy, lawowe ciemny bazalt; Ziemia i planety lodowe bez zmian.
- **Morze lawy** (Cinder, Magma): morze sceny bazowej to lawa (WaterKit `uLava`: skorupa z pęknięciami świecącej
  lawy, fale i wygląd lawy) — zawsze, jakiekolwiek morze wybrano.

## Program 0.50.0 · ląd 1.6.0 · edytor sceny 0.20.2 — 2026-11-07 (niebo planety)

### Dodane
- **Niebo planety** nad lądem z planety: scena bazowa barwi niebo dzienne, światło rozproszone i mgłę odcieniem
  atmosfery planety (BodyKit `atmoHue`; Ziemia 205°), bledsze, ciemniejsze i z rzadszą mgiełką, im rzadsza atmosfera
  (`atmosphere`) — Mars różowo-szary, Wenus żółtawa. Planeta bez atmosfery (Luna, Mercury): niebo kosmosu (ciało nieba
  BodyKit „Deep field”, odbicia ShipKit) — w laboratorium lądu i w edytorze sceny.
- Planeta bez mórz (Mars, Luna, Mercury…): bez wody wokół wycinka.

## Program 0.49.0 · ląd 1.5.0 · edytor sceny 0.20.1 — 2026-11-07 (ląd z planety)

### Dodane
- **Ląd z planety** (`js/envs/land/planet.js`, punkt 6 planu rozbioru — powierzchnia planety): drugie źródło terenu
  środowiska „ląd” obok generatora — płaski wycinek gruntu planety BodyKit (wysokości, morza i lód z shadera planety,
  ten sam teren co na jej globusie i w laboratorium powierzchni; skala jak w SurfaceKit), na równiku, 1:1. RegionKit:
  układ wód `planet` (morze otwarte, lód tam, gdzie zamarznięte); biom z grupy planety.
- Laboratorium lądu: **Grunt — generator albo planeta** (Terra-1, Pelagia, Rime, Glacies, Mars, Venus, Cinder, Magma,
  Luna, Mercury); przy planecie ustawienia generatora są wyłączone, działają wielkość, szczegółowość i brzeg. Zapisany
  ląd idzie do edytora sceny jak każdy inny (edytor czeka na kity BodyKit).

## Program 0.48.0 · edytor sceny 0.20.0 — 2026-11-07 (szyna zdarzeń, akcje statków)

### Dodane
- **Szyna zdarzeń** `js/core/events.js` (moduł Events ze schematu silnika): `on`, `once`, `emit`, `history`; moduły nie
  wołają się nawzajem — jeden wysyła zdarzenie, inne słuchają.
- **Akcje statków jako zdarzenia** (punkt 6 planu rozbioru): zachowanie „ciąg w próżni” podaje akcje modelu ShipKit
  (`actions()`, `act(id, on)`); w grze klawisze 1…9 i polecenie API `act` wysyłają zdarzenie „action”, którego słucha
  zachowanie obiektu (model strzela, skanuje, gaśnie, wybucha) i dziennik konsoli. API: `act`, `actions`, `events`.

## Program 0.47.0 · edytor sceny 0.19.0 — 2026-11-07 (zachowanie „orbita”)

### Dodane
- **Zachowanie „orbita”** (`js/behaviors/space/orbit.js`, kosmos; punkt 6 planu rozbioru — orbity): ciało krąży pod
  grawitacją środka a = −μ·r/|r|³ (całkowanie prędkością Verleta, krok 1/240 s, we współrzędnych względem środka, który
  sam może się ruszać); μ z okresu orbity kołowej (μ = 4π²r³/T²). Start — prędkość orbity kołowej; elipsa wynika z sił.
  W scenie: adapter `orbit` (`js/scene/behaviors.js`) dla ciał niebieskich, środek z `orbit.around` albo najbliższe
  cięższe ciało (`bodyRank`), okres `orbit.period`; pole `orbit` w danych sceny i w poleceniu API `set`.

## Program 0.46.0 · edytor sceny 0.18.0 — 2026-11-07 (prefabrykaty: ludzie i stwory)

### Dodane
- **Prefabrykaty ludzi i stworów** (`humans/<id>`, `creatures/<id>`, LifeKit): Human I, Human II, Plains strider —
  parametry domyślne kreatury, `tick` — chód „idle” (oddech, rozglądanie). `js/scene/space.js` ładuje LifeKit
  z ludźmi i stworami. Punkt 5 planu rozbioru zrobiony (bez chodu jako zachowania).

## Program 0.45.0 · edytor sceny 0.17.0 — 2026-11-07 (prefabrykaty: ciała niebieskie)

### Dodane
- **Prefabrykaty ciał niebieskich** (`bodies/<ciało>`, BodyKit): wszystkie 23 ciała z grup laboratorium ciał
  niebieskich (bez nieba) jako obiekty sceny kosmosu — promień 50 m (model, nie prawdziwa skala), `tick` dostaje
  kierunek słońca sceny i kamerę (oświetlenie, obrót, błyski pulsara). `js/scene/space.js` ładuje wszystkie rodzaje
  ciał BodyKit; edytor przekazuje `tick(t, dt, { sunDir, center })`.

## Edytor sceny 0.16.1 — 2026-11-07

### Poprawione
- Edytor sceny: dwuklik w wiersz modelu nie zaznacza tekstu.

## Edytor sceny 0.16.0 — 2026-11-07 (dodawanie modelu: zakładki z ikonkami)

### Zmienione
- Edytor sceny: dodawanie modelu przez zakładki kategorii z ikonkami i podpowiedzią, pod nimi modele z przyciskiem +.
- Plan rozbioru (`docs/guides/lab-breakdown.md`): punkt 7 — lekarz sceny.

## Program 0.44.0 · edytor sceny 0.15.0 — 2026-11-07 (prefabrykaty: moduły bazy)

### Dodane
- **Prefabrykaty modułów bazy** (`base/<moduł>`, BaseKit): lądowisko, habitat, panele słoneczne, kopalnia, rafineria,
  magazyn — gotowe (budowa 1), `tick` porusza światła i części. BaseKit ładuje się z kitami ze Space (`js/scene/space.js`).

## Program 0.43.0 · edytor sceny 0.14.0 — 2026-11-07 (prefabrykaty: rośliny i jaskinie)

### Dodane
- **Prefabrykaty roślin i jaskiń** (`js/scene/prefabs.js`, punkt 5 planu rozbioru): rodzina „Rośliny” — każdy gatunek
  PlantKit (`plants/<gatunek>`, jedna roślina: ziarno 1, wielkość 1, wiatr w shaderze przesuwany przez `tick`) i rodzina
  „Jaskinie” — `caves/cave`, jaskinia CaveKit z ustawień domyślnych laboratorium jaskiń. Do postawienia w edytorze
  i przez API (`add`).

## Program 0.42.2 · pojazdy (ląd) 1.16.0 · pojazdy (kosmos) 1.8.0 — 2026-11-07 (wspólna scena bazowa w pojazdach · ląd i kosmos)

### Zmienione
- **Laboratorium pojazdów (ląd i kosmos) stoi na wspólnej scenie bazowej** (`js/labs/shared/stage.js`) — punkt 4
  planu rozbioru zrobiony: wszystkie laboratoria środowisk i pojazdów mają scenę edytora. Wygląd się zmienił — do
  dopracowania.
- Pojazdy · ląd: niebo SkyKit, światło, mgła i odbicia ze sceny bazowej (domyślne popołudnie; z gruntem z laboratorium
  lądu — jego pogoda), daleki horyzont jak w laboratorium lądu (niebo 20 km, morze 16 km, kamera do 40 km). Grunt
  „z laboratorium lądu” buduje scena bazowa (teren, morze ze znajomością terenu, regiony wód, boje) — dawny
  `land-source.js` usunięty. Zwykły grunt (wzgórza i nierówności) został; dookoła niego zgrubna siatka 4 km z samymi
  wzgórzami (do horyzontu), obie przesuwają się za pojazdem co 40 m. NOC: słońce pod horyzontem (nocne niebo).
- Pojazdy · kosmos: niebo kosmosu jak w edytorze — ciało nieba BodyKit („Deep field”, ładowane przez
  `js/scene/space.js`), odbicia z mapy otoczenia ShipKit (jak w grze), słońce sceny bazowej (bez atmosfery) od strony,
  z której świeciło dawne światło główne; dawne niebo ShipKit i światło konturowe usunięte. Oświetlenie z gry (przycisk)
  bez zmian.

## Program 0.42.1 · woda 1.5.0 · pojazdy (woda) 1.6.0 — 2026-11-07 (wspólna scena bazowa w laboratorium wody i pojazdów · woda)

### Zmienione
- **Laboratorium wody i laboratorium pojazdów (woda) stoją na wspólnej scenie bazowej** (`js/labs/shared/stage.js`),
  tej samej co edytor sceny i laboratoria wyglądu i lądu. Zamiast własnego nieba (gradient ze słońcem) i mgły liniowej
  mają niebo SkyKit z chmurami, słońce, światło rozproszone i mgłę z pogody (domyślne oświetlenie sceny bazowej, pogoda
  „fair”; wysokość i kierunek słońca z suwaków) i odbicia z tego nieba. **Wygląd się zmienił** — do dopracowania.
- Woda: oba warianty morza (A i B) odbijają niebo SkyKit i biorą światło, blask i mgłę ze sceny bazowej; połysk
  (`shine`) liczony jak w edytorze (× 1,8), więc zasób „morze” wygląda tu i w edytorze tak samo.
- Pojazdy · woda: woda „z laboratorium wody” to morze sceny bazowej (wariant A: fale, wygląd, prąd, olej, lawa, lód);
  roboty pływają po jego falach. Woda zwykła (błyszcząca tafla) została, większa (12 km — bez krawędzi pod nowym
  niebem). NOC robota: słońce pod horyzontem (nocne niebo). Kamera widzi do 9 km.

## Program 0.42.0 — 2026-11-06 (schemat silnika w menu Pomoc)

### Dodane
- **Pomoc → Schemat silnika** (na każdej stronie): schemat z `docs/guides/engine-architecture.md` („Zasada: scena
  w środku”) narysowany ramkami zamiast ASCII — wejście, pętla silnika (Scripts → Physics → Animacje → Render →
  Post-FX → ekran), scena w środku i moduły wokół niej (Assets, Events, Network, Save/Load, Jobs/Workers, Debug +
  Editor + API dla AI); po angielsku i po polsku, na wąskim ekranie w jednej kolumnie.

## Program 0.41.1 · edytor sceny 0.13.0 · wygląd 1.4.1 · ląd 1.4.1 — 2026-11-06 (wspólna scena bazowa w laboratoriach wyglądu i lądu)

### Zmienione
- **Laboratoria wyglądu i lądu stoją na wspólnej scenie bazowej** (`js/labs/shared/stage.js`) — tej samej co edytor
  sceny: niebo, słońce, światło rozproszone, mgła, morze, teren i mapa otoczenia z nieba pochodzą z niej, laboratorium
  dokłada tylko swoje (wygląd: deszcz, błyskawice, światła okrętu, morze z wiatru; ląd: statek, kamery, mapa). Wygląd
  bez zmian (zrzuty przed i po: te same trójkąty i wywołania rysowania, różnica obrazu ≈ 0).
- Scena bazowa: opcje dla laboratoriów (promień nieba, zasięg morza, dryf chmur, przesuwanie fal, mgła rzednąca
  z wysokością kamery, co ile odświeżać mapę otoczenia), krok czasu rozdzielony na `tick` i `follow` (laboratorium
  z własną kamerą), `setWorld(T)` — świat już wygenerowany.
- Edytor sceny: **morze przy terenie z laboratorium lądu zna teren** — płycizny, przybój, fale gasnące przy brzegu,
  barwy i prądy wód (rzeka, jezioro, fiord, port), lód i olej, boje na granicy mapy; fale powtarzają się co rozmiar
  mapy — tak jak w laboratorium lądu.

## Program 0.41.0 · edytor sceny 0.12.0 · pojazdy (ląd) 1.15.1 · pojazdy (woda) 1.5.1 — 2026-11-06 (łaziki w edytorze, gąsienice, MarineKit tylko model)

### Dodane
- Edytor sceny: rodzina **Łaziki** (zwiadowca, transporter, gąsienicowy, budowniczy; VehicleKit ładowany razem
  z kitami ze Space) z zachowaniem „jazda po lądzie”.

### Zmienione
- Jazda po lądzie, gąsienice: każda gąsienica goni zadaną prędkość (dźwignia ± skręt) — napęd do mocy silnika,
  hamowanie do przyczepności; wewnętrzna gąsienica hamuje, więc pojazd gąsienicowy skręca w ruchu i obraca się
  w miejscu (wcześniej przy małej mocy nie skręcał).
- **MarineKit to już tylko model**: usunięte jego własne morze (`makeSea`, `WAVES`, `waveHeight`, płatki pod wodą
  `makeSnow` — nieużywane) i sprężyny pływania; pozę daje zachowanie `js/behaviors/water/craft.js`, bez niego
  jednostka stoi równo na linii wodnej. Geometria bez zmian (doktor modeli OK).

## Program 0.40.1 · edytor sceny 0.11.1 · pojazdy (ląd) 1.15.0 — 2026-11-06 (kołowanie samolotu, kierunek lotek i steru)

### Zmienione
- Laboratorium pojazdów (ląd): **Spitfire kołuje z fizyką lotu** (`js/behaviors/air/flight.js`: koła, hamulce,
  kółko ogonowe, śmigło) zamiast przesuwania jak samochód: W / S dźwignia gazu, A / D ster kierunku (skręca też kółko
  ogonowe), S na wolnych obrotach hamuje; AUTO kołuje na małym gazie. Pełny gaz i rozbieg — samolot może się wznieść.
  Ostatnim pojazdem na `VehicleKit.drive` w laboratoriach lądowych już nic nie jeździ.

### Poprawione
- Edytor sceny: w samolocie strzałki ← → i Q / E działały odwrotnie — w fizyce lotu dodatnie lotki i ster
  kierunku obracają w lewo (+x to lewe skrzydło), a opis mówił „w prawo”. Poprawione przypisanie klawiszy i opis
  w `flight.js` (fizyka bez zmian).

## Pojazdy (ląd) 1.14.0 — 2026-11-06 (tramwaj na torze)

### Zmienione
- **Tramwaj Swing jeździ po torze** z fizyką koło–szyna z aTrain (`js/behaviors/rail/tram.js`): pętla ok. 700 m
  (dwie proste po 160 m, dwa łuki R 60 m) ułożona na gruncie, szyny i podkłady (`buildPathTrack`). Nastawnik zadaje
  prędkość (W), S hamuje; AUTO jedzie najwyżej 30 km/h. Za szybko w łuk — wykoleja się (fizyka: ok. 45 km/h na R 60),
  ponowny wybór tramwaju stawia go na torze. Wcześniej tramwaj jeździł swobodnie jak samochód (`VehicleKit.drive`).

## Program 0.40.0 · edytor sceny 0.11.0 · pojazdy (woda) 1.5.0 · pojazdy (ląd) 1.13.0 — 2026-11-06 (małe jednostki na wodzie liczone siłami)

### Dodane
- **Zachowanie „mała jednostka na wodzie”** (`js/behaviors/water/craft.js`): łódź, barka, ślizgacz, pojazd podwodny
  i amfibia liczone z sił — śruby (moc), opór wody ∝ v², opór boczny, ster (moment ∝ v²) i pędniki azymutalne,
  wyporność z pola wodnicy, momenty prostujące do płaszczyzny fali, płaty nośne (ślizgacz wychodzi z wody przy
  prędkości i schodzi, gdy zwalnia), pędniki pionowe nurka, koła amfibii na gruncie (kontakt, napęd, zbocze).
- MarineKit: `update(…, { pose })` — model pokazuje pozę z zachowania (bez własnych sprężyn); dane do zachowania:
  płaty ślizgacza, pędniki azymutalne barki, koła amfibii.
- Laboratorium pojazdów (woda): roboty MarineKit pływają tym zachowaniem (zamiast `VehicleKit.drive` i sprężyn
  modelu); laboratorium pojazdów (ląd): amfibia też (wjeżdża do wody i wyjeżdża siłami).
- Edytor sceny: rodzina **Roboty morskie** (ślizgacz, barka, nurek, amfibia; MarineKit ładowany razem z kitami ze
  Space) z zachowaniem „mała jednostka na wodzie”: W / S maszyny (dźwignia), A / D ster, ↓ ↑ głębiej / płycej (nurek).
  Scena bazowa: `waterAt(x, z)` — powierzchnia wody z falami.

## Program 0.39.0 · edytor sceny 0.10.0 · pojazdy (ląd) 1.12.0 — 2026-11-06 (jazda po lądzie liczona siłami)

### Dodane
- **Zachowanie „jazda po lądzie”** (`js/behaviors/land/drive.js`): pojazd kołowy albo gąsienicowy liczony z sił —
  moc silnika (F = P/v, z regulatorem prędkości maksymalnej), przyczepność μ·N, hamulce, opór toczenia i powietrza,
  zbocza, opony w modelu jednośladowym (kąt znoszenia, poślizg), gąsienice (różnica sił, opór skrętu μt·N·l/4),
  woda (opór i wyporność — pojazd lądowy staje w głębokiej wodzie sam). Zastępuje kinematyczne `VehicleKit.drive`.
- Laboratorium pojazdów (ląd): łaziki VehicleKit i pojazdy drogowe RoadKit jeżdżą tym zachowaniem (koniec warunku
  „stop przy wodzie”); amfibia, tramwaj i samolot na razie po staremu.
- Dane modeli: moc silnika Poloneza (60 kW), Abramsa (1,12 MW) i Urbino 18 (235 kW); łaziki bez danych — moc
  i masa wyprowadzone z przyspieszenia i wielkości (`driveDef`).
- Edytor sceny: pojazdy drogowe mają zachowanie **jazda po lądzie** (W / S — gaz, hamulec i wstecz jak pedał,
  A / D — skręt); grunt z płaskiego lądu albo terenu, na morzu dno głęboko. Scena bazowa: `terrainAt`, `waterLevel`.

## Program 0.38.0 · edytor sceny 0.9.0 — 2026-11-06 (niebo niezależne od powierzchni)

### Zmienione
- **Niebo i powierzchnia to dwa osobne wybory** (jak w silnikach): Środowisko → **Niebo** jest przy każdej
  powierzchni — domyślne dla powierzchni (morze i ląd: dzienne, kosmos: Deep field), **dzienne** (pora dnia i pogoda),
  gotowe tła kosmosu i niebo zapisane w laboratorium ciał niebieskich. Morze albo ląd pod mgławicą, kosmos z niebem dziennym.
- Scena bazowa (`js/labs/shared/stage.js`): `setSurface` ustawia tylko wodę i grunt, nowe `setSkyMode('day' | 'space')`
  — światło, mgła i odbicia idą z nieba. Pod niebem kosmosu: słońce białe, bez mgły, woda odbija czerń i ostry
  blask słońca, daleka woda gaśnie w czerń.
- Dane: `env.sky` dla każdej powierzchni (`""`, `"day"`, `"preset:<id>"`, nazwa); stare sceny bez zmian. API: `sky: "day"`.
- Edytor ładuje kity ze Space w tle chwilę po starcie (gotowe tła na liście Niebo także nad morzem i lądem).

## Program 0.37.0 · edytor sceny 0.8.0 · filtry 0.6.0 · wygląd 1.4.0 · ląd 1.4.0 · skórki 1.1.2 — 2026-11-06 (zasoby: wygląd kamery, pogoda i światło, ląd)

### Dodane
- **Ląd jako zasób** (`land`): laboratorium lądu zapisuje teren pod nazwą (ustawienia mapy LandKit i wód RegionKit —
  sekcja „Land for the scene editor”: zapis, wczytanie, usunięcie). Scena bazowa (`js/labs/shared/stage.js`) ma
  teren: `setLand({ map, water })` — siatki LandKit z biomami, morze wokół; `groundAt(x, z)` i `isWater(x, z)`.
  Edytor: Powierzchnia **Ląd** → **Ląd** (płaski grunt albo zapisany teren), pole `env.land`; „Na powierzchnię”
  i nowy model stają na terenie; okręty w grze mają mielizny i brzeg terenu, samolot — jego wysokość.
- **Pogoda i światło jako zasób** (`weather`): laboratorium wyglądu zapisuje pogodę i porę dnia (chmury, wiatr,
  deszcz, widzialność, mgiełka, słońce, księżyc) — sekcja „Weather for the scene editor”. Edytor: Środowisko →
  **Światło** — cztery gotowe i zapisane (`env.light`: id albo nazwa). Scena bazowa: `setLight({ …pogoda })`.
- **Wygląd kamery jako zasób** (`look`): profile laboratorium filtrów są teraz zasobami (`gameLab.assets.v1`);
  dawny klucz `gameLab.lookProfiles.v1` przenosi się sam przy pierwszym odczycie. Filtry, skórki i edytor czytają
  z jednego miejsca.
- API: `env` z `land`, `light` (także nazwa pogody) i sprawdzanym `look`; `assets` wypisuje wszystkie rodzaje.

### Bez zmian (do zrobienia)
- Deszcz i błyskawice z zapisanej pogody nie padają w edytorze (scena bazowa ma tylko niebo, światło i mgłę).

## Program 0.36.0 · edytor sceny 0.7.0 · ciała niebieskie 1.5.0 — 2026-11-06 (kosmos w edytorze, skyboxy)

### Dodane
- **Kosmos w edytorze sceny**: Środowisko → Powierzchnia → **Kosmos** — czarne tło z niebem BodyKit, słońce bez
  atmosfery, odbicia z ShipKit (`makeEnvironment`), bez wody, gruntu i mgły (scena bazowa `js/labs/shared/stage.js`:
  `setSurface('space')`, `setSpaceEnvironment`).
- **Skyboxy**: Środowisko → **Niebo** — gotowe tła z laboratorium układów (Deep field, Quiet sky, Crimson nebula,
  Emerald nebula, Galactic core, Black) i własne, zapisane w laboratorium ciał niebieskich; pole `env.sky`.
- **Laboratorium ciał niebieskich**: przy Niebie sekcja **Sky for the scene editor** — zapis nieba pod nazwą (zasób
  `sky`, `js/scene/assets.js`), wczytanie, usunięcie.
- **Statki kosmiczne jako prefabrykaty** (rodzina `space`): SP-01 Codewing, DR-01 Scribe (dron), SW-01 Swarmer,
  ST-04 Haven (stacja). Kity ze Space ładują się dopiero, gdy scena ich potrzebuje (`js/scene/space.js`).
- **Zachowanie „ciąg w próżni”** (`js/behaviors/space/thrust.js`): bryła sztywna bez oporu i grawitacji — ciąg
  silnika głównego i wstecznego, silniczki manewrowe na trzy osie, stabilizacja obrotu ich momentem. Liczby statków
  (masa, ciąg, moment) założone — statki są wymyślone.
- API: `surface: "space"`, `sky`, gotowe tła w `assets`.

## Program 0.35.0 · 19 laboratoriów — 2026-11-05 (laboratoria w wolnym środku)

### Zmienione
- **Laboratoria 3D w wolnym środku**, jak edytor sceny (`body.viewFits`): w trybie Panele widok zajmuje środek między
  panelami i konsolą, a renderer liczy się z rozmiaru widoku; na pasku przełącznik **Środek | Całość**. Laboratoria:
  pojazdy (kosmos, woda, ląd), woda, ląd, filtry, wygląd, jaskinie, przedmioty bohatera, rośliny, budowle,
  transformator, ciała niebieskie, układy, powierzchnia, budynki, życie, edytor stworów, człowiek (każde +0.1).
  Bez zmian: skala i skórki (bez okien), dźwięk (obraz 2D), Pixel Studio, generator zombie, Kostnica SDF, SDF Walkers,
  laboratoria języka i obrazów.
- Wspólne okna (`ui/shell/windows.js`): `LabView.size()` — prostokąt widoku `{ w, h, x, y }`; zmiana rozmiaru `#view`
  (panele, konsola, Środek | Całość, paski) wysyła stronie zdarzenie `resize`, więc każde laboratorium dopasowuje się
  w swoim zwykłym kodzie. Klasa `.viewLayer` — nakładka nad widokiem (podpisy w układach, wymiary w pojazdach — woda)
  w tym samym prostokącie. Laboratoria ze Space mają teraz `<div id="view"><canvas id="viewCanvas">`.
- Wskazywanie myszą (wybór części, trafienia, uchwyty) liczone względem widoku, nie okna przeglądarki.

## Program 0.34.0 · edytor sceny 0.6.0 · laboratorium wody 1.3.0 — 2026-11-05 (zasoby z nazwą: morze)

### Dodane
- **Zasoby z nazwą** (`js/scene/assets.js`, silnik): ustawienia zapisane w laboratorium pod nazwą
  (`localStorage["gameLab.assets.v1"]`), które edytor sceny i API wybierają z listy. Pierwszy rodzaj: **morze**
  (stan morza i wygląd wody).
- Laboratorium wody: sekcja **Asset for the scene editor** — zapis edytowanego wariantu jako morza pod nazwą,
  wczytanie zapisanego do wariantu, usunięcie.
- Edytor sceny: Właściwości → Środowisko → **Morze** (domyślne albo zapisane; lista odświeża się, gdy laboratorium wody
  w innej karcie coś zapisze); pole `env.sea` w danych sceny. Morza, którego nie ma w tej przeglądarce, scena nie gubi:
  widać morze domyślne i ostrzeżenie.
- API: `{"cmd":"assets"}` (lista zasobów) i `env.sea`.
- Scena bazowa (`js/labs/shared/stage.js`): `setSea(…)` — fale i wygląd wody z zasobu (laboratorium filtrów bez zmian).

## Edytor sceny 0.5.0 — 2026-11-05 (cofnij / ponów)

### Dodane
- **Cofnij / Ponów** w edytorze sceny (przyciski na pasku, Ctrl+Z, Ctrl+Y / Ctrl+Shift+Z): każda zmiana danych sceny —
  z okien, uchwytu, klawiszy i API; lista poleceń API to jeden krok. Historia do 100 kroków, w pamięci karty.

## Program 0.33.0 · edytor sceny 0.4.0 — 2026-11-05 (API dla AI)

### Dodane
- **API sceny** (`js/scene/api.js`, silnik, bez Three.js): polecenia JSON na scenie jako danych — `help`, `describe`,
  `prefabs`, `add`, `set`, `move`, `remove`, `env`, `select`, `new`, `load`, `play`, `stop`; jedno polecenie albo lista,
  wynik `{ ok, … }` albo `{ ok: false, error }`. Obiekt wskazuje się przez `id` albo `name`. Sprawdza dane (model,
  zachowanie pasujące do modelu, liczby, oświetlenie) i nie zmienia sceny w czasie gry.
- **Konsola z zakładkami** (`ui/shell/console.js`): pierwsza — Dziennik, strona dodaje własne przez
  `window.LabConsole.addTab({ id, title, titlePl, el })` (przed załadowaniem konsoli: `window.LabConsoleTabs`).
- Edytor sceny: zakładka **API** w konsoli (polecenie, Ctrl+Enter, wyniki, wpis w dzienniku) i `window.sceneApi.run(…)`
  dla AI sterującej przeglądarką.

## Program 0.32.0 · edytor sceny 0.3.0 — 2026-11-05 (zachowania i „Graj”)

### Dodane
- **Zachowania w scenie** (`js/scene/behaviors.js`, silnik): podpięcie zachowań z `js/behaviors/` do prefabrykatów —
  „okręt na wodzie” (`water/ship.js`) dla okrętów i „lot w atmosferze” (`air/flight.js`) dla samolotu. Obiekt sceny
  wybiera zachowanie polem `behavior` (bez pola — domyślne dla modelu, `''` — stoi w miejscu); format sceny dalej w wersji 1.
- Prefabrykaty zwracają też obiekt kitu (`build() → { root, kit, dispose }`) — z niego zachowania biorą wymiary i ruchome części.
- **Edytor sceny: ▶ Graj / ■ Stop** (klawisz P, Esc) — zachowania ruszają modele, gracz steruje wybranym klawiaturą,
  kamera jedzie za nim; edycja w tym czasie wyłączona, po „Stop” modele wracają na miejsca z danych. We Właściwościach
  lista **Zachowanie**.

## Program 0.31.2 · edytor sceny 0.2.2 — 2026-11-05 (konsola: okno albo panel)

### Dodane
- **Konsola: okno albo panel** — pinezka (⤓ / ⤒) na pasku tytułu konsoli przypina ją na dole, między panelami, albo
  zostawia jako pływające okno, niezależnie od trybu Okna | Panele; kliknięcie tego przełącznika przywraca konsoli jego
  ustawienie. Wybór zapamiętany w przeglądarce (`gamelab.console`).

## Program 0.31.1 · edytor sceny 0.2.1 — 2026-11-05 (Środek | Całość)

### Dodane
- Na stronach z widokiem dopasowanym do paneli (`body.viewFits`, na razie edytor sceny) przełącznik **Środek | Całość**
  na pasku narzędzi: scena w wolnym środku albo na całej przestrzeni od paska narzędzi do paska informacji, pod panelami.
  Zapamiętany w przeglądarce (`gamelab.viewfit`).

## Program 0.31.0 · edytor sceny 0.2.0 — 2026-11-05 (prawdziwe panele)

### Zmienione
- **Panele** (przełącznik Okna | Panele, `ui/shell/windows.js`): zamiast okien ułożonych w kolumnach — prawdziwe panele
  przy krawędziach, między paskami, z oknami jako sekcjami (tytuł jako nagłówek, cienka linia pod spodem), przewijane.
- **Konsola** w Panelach dokuje się na dole pośrodku, między panelami (wysokość zmienia się, ciągnąc jej róg).
- Wolny środek publikowany jako `--viewL`, `--viewR`, `--viewB` i `window.LabView`; strona z `body.viewFits` wstawia tam
  swój widok 3D. Edytor sceny już tak robi; laboratoria mają na razie widok na całym ekranie pod panelami.

## Program 0.30.0 · edytor sceny 0.1.1 — 2026-11-05 (okno albo panel)

### Dodane
- **Okno albo panel** we wszystkich laboratoriach, narzędziach i w edytorze (`ui/shell/windows.js`): pinezka (⇤ / ⇥) na pasku
  tytułu przypina okno do panelu po jego stronie — kolumna między paskami, okna jedno pod drugim, przewijana — i odpina je
  z powrotem tam, gdzie stało. Przełącznik **Okna | Panele** na pasku narzędzi (po prawej, przed Konsolą) robi to dla
  wszystkich okien naraz; przy mieszanym układzie nie świeci żaden. Zapamiętane w przeglądarce razem z położeniem okien.

## Program 0.29.0 · edytor sceny 0.1.0 — 2026-11-05 (edytor sceny)

### Dodane
- **Edytor sceny** („Warsztat”) w osobnym folderze `editor/` — szczegóły: `editor/CHANGELOG.md`, opis: `editor/README.md`.
  Scena z modeli laboratoriów na morzu albo lądzie, uchwyt przesuń / obróć / skaluj, zamiana modelu z listy,
  światło i wygląd kamery z laboratorium filtrów, zapis w przeglądarce i do pliku. Angielski (domyślny) i polski.
- Silnik: scena jako dane `js/scene/scene-data.js` (format `gamelab-scene` 1) i prefabrykaty z kitów `js/scene/prefabs.js`.
- `vendor/three/addons/controls/TransformControls.js` (Three.js r186).

### Zmienione
- Scena bazowa laboratorium filtrów przeniesiona do `js/labs/shared/stage.js` (wspólna z edytorem).
- Pasek menu: strony w `editor/` rozpoznawane jak laboratoria; strona może mieć własny język domyślny
  (`<html data-lang-default="en">` — przy „Automatycznie” zamiast języka przeglądarki).

## Laboratorium obrazów 0.29.1 — 2026-11-05 (karta graficzna przy 64×40)

### Poprawione
- Przy 64×40 karta graficzna odmawiała („Binding size 209715200 … larger than the maximum storage buffer binding size
  134217728”) i nauka szła na procesorze: macierze uwagi 2 × głowy × 2560 × 2560 mają ok. 200 MB, a WebGPU domyślnie
  pozwala na 128 MB. Silnik GPU (`js/labs/lang/gpu.js`, wspólny z laboratorium języka) prosi teraz kartę o jej
  największe bufory (`maxStorageBufferBindingSize`, `maxBufferSize` z limitów adaptera).

## Program 0.28.0 · doktor modeli 1.2.5 — 2026-11-05 (bomba 250 lb)

### Dodane
- WeaponKit: **bomba 250 lb GP Mk IV** (`js/models/weapons/bomb250.js`): korpus z profilu obrotowego, zapalnik, pas,
  statecznik skrzynkowy, uchwyty podwieszenia (`docs/models/weapons/README.md`); w doktorze modeli automatycznie.

## Program 0.27.0 · laboratorium człowieka 1.2.0 · doktor modeli 1.2.4 — 2026-11-05 (zombie, broń, reflektor czołgu)

### Dodane
- Człowiek (LifeKit): warstwy ruchu **zombie** (pochylony, głowa opadająca na bok, ręce wyciągnięte przed siebie,
  powłóczona noga), **atak** (wypad, ręce drapiące na zmianę) i **broń gotowa** (`aim`: długa broń trzymana przed sobą); odcienie skóry „Zombie (grey-green)”, „Corpse (waxy)”,
  ubranie „Torn and filthy”.
- **WeaponKit** (`js/models/weapons/`) i karabinek **kbs wz. 96 Beryl** z błyskiem wylotowym (`docs/models/weapons/README.md`);
  doktor modeli: źródło `tools/doctor/sources/weapons.js`.
- M1A2 Abrams: opcjonalny **reflektor szperacz** przy armacie (`build({ searchlight: true })`, `update({ searchlight })`);
  w doktorze modeli wariant „Abrams (reflektor)”.

## Program 0.26.0 — 2026-11-05 (zachowanie „okręt na wodzie”)

### Dodane
- Zachowanie **„okręt na wodzie”** (`js/behaviors/water/ship.js`, środowisko woda): ruch w płaszczyźnie (naprzód, w bok,
  obrót) z ciągu z mocy, oporu kadłuba ∝ v², steru zależnego od prędkości i promienia cyrkulacji; kołysanie (zanurzenie,
  przegłębienie, przechył) za falami WaterKit pod kadłubem, przechył na cyrkulacji; mielizna — opór gruntu, bez
  przyklejania. `shipDef(model, liczby)` — liczby ruchu z modelu ShipKit (ORP Błyskawica: 2144 t, 54 000 KM, 39 w).
- Opis: `docs/models/ships-sea/blyskawica.md` (sekcja „Ruch”).

## Program 0.25.0 · laboratorium pojazdów (ląd) 1.10.0 · doktor modeli 1.2.3 — 2026-11-04 (samolot Spitfire Mk I, lot)

### Dodane
- **AirKit** (`js/models/air/`) i **Supermarine Spitfire Mk I** (1940): kadłub z przekrojów, skrzydło eliptyczne z profilu
  NACA, lotki, klapy, stery, chowane podwozie, przesuwana owiewka, kabina z przyrządami, śmigło, malowanie i znaki RAF
  (`docs/models/air/spitfire.md`).
- Zachowanie **„lot w atmosferze”** (`js/behaviors/air/flight.js`, środowisko ląd): 6 stopni swobody, nośna i opór
  z przeciągnięciem, ciąg śmigła z mocy, momenty stateczności i sterów, koła na sprężynach z hamulcami.
- Laboratorium pojazdów (ląd): samolot na liście; doktor modeli: źródło `tools/doctor/sources/air.js`.
- Plan AirKit (`docs/models/air/spitfire.md`): śmigłowiec W-3 Sokół, Boeing, odrzutowy F-15.

## Program 0.24.0 — 2026-11-04 (koło na szynie: tor z dowolnej ścieżki, tramwaj)

### Dodane
- Zachowanie „koło na szynie”: tor z dowolnej ścieżki (`js/behaviors/rail/path.js` — łuki i proste z wygładzonej osi,
  także z OpenStreetMap), `createSim` z własnym torem i składem, przeguby członów, napęd na wszystkich pojazdach
  `driven`, siły z warstwy świata (`onStep`). Bez opcji fizyka działa jak dotąd (ten sam wynik).
- Tramwaj w tej fizyce (`js/behaviors/rail/tram.js`): PESA Swing 120Na — człony na wózkach stałych na swoich zestawach
  kołowych, podwieszone na przegubach; liczby fizyki w modelu (`info.phys`).
- Tor wzdłuż ścieżki: szyny z przekroju z kontaktu, podkłady, podsypka (`js/models/structures/railway/path-track.js`).
- Opis: `docs/models/train/fizyka.md` (tor z dowolnej ścieżki i tramwaj).

## Program 0.23.1 · laboratorium pojazdów (ląd) 1.9.1 — 2026-11-04 (tramwaj: widok z kabiny)

### Zmienione
- PESA Swing 120Na: czoło z ramą wokół szyby (panel dolny, słupki, maska z wyświetlaczem) zamiast pełnej bryły — z kabiny
  widać tor przed tramwajem; wnętrze kabiny wyłożone od środka nosa.

## Program 0.23.0 · laboratorium pojazdów (ląd) 1.9.0 · doktor modeli 1.2.2 — 2026-11-04 (tramwaj PESA Swing 120Na)

### Dodane
- **TramKit** (`js/models/train/trams/`) i **PESA Swing 120Na** Tramwajów Warszawskich: 5 członów (3 na wózkach stałych),
  człony jako osobne grupy do ustawienia na łuku toru, harmonijki rozciągane między nimi, drzwi odskokowo-przesuwne,
  wnętrze, kabina, pantograf, wózki z zestawami kołowymi i silnikami (`docs/models/train/swing.md`).
- Laboratorium pojazdów (ląd): tramwaj na liście; doktor modeli: źródło `tools/doctor/sources/tram.js`.

## Program 0.22.0 · laboratorium pojazdów (ląd) 1.8.0 · doktor modeli 1.2.1 — 2026-11-04 (M1A2 Abrams, Solaris Urbino 18)

### Dodane
- **M1A2 Abrams** (RoadKit, `tanks/abrams.js`): kadłub z płytami czołowymi i pokładem przeciwpoślizgowym, osłony burt,
  gąsienice z ogniw (instancje) biegnące po obwiedni kół, koła jezdne na drążkach skrętnych podążające za podłożem,
  wieża z celownikami, wieżyczką dowódcy, karabinami, wyrzutniami dymnymi i koszem, armata 120 mm; obrót wieży,
  podniesienie armaty, właz dowódcy (`docs/models/road/abrams.md`).
- **Solaris Urbino 18 electric** w barwach MZA (RoadKit, `buses/urbino18.js`): dwa człony z przegubem liczonym jak
  naczepa i gnącą się harmonijką, drzwi 2-2-2-2 odskokowo-przesuwne, wnętrze (siedzenia, poręcze, oświetlenie),
  wyświetlacze LED linii 175, baterie i klimatyzatory na dachu (`docs/models/road/urbino18.md`).
- RoadKit: gąsienice (`tracks.js`), farba matowa z brudem i szum (`materials.js`), profil wyciągnięty w poprzek i graniastosłup (`geom.js`).
- Laboratorium pojazdów (ląd): oba na liście; pojazdom gąsienicowym podaje prędkość obrotu.

## Program 0.21.0 · laboratorium pojazdów (ląd) 1.7.0 · doktor modeli 1.2.0 — 2026-11-04 (pojazdy drogowe: FSO Polonez)

### Dodane
- **RoadKit** (`js/models/road/`) — nowa rodzina modeli: prawdziwe pojazdy drogowe dla gry CityExplorer (Warszawa 3D).
  Geometria nadwozia z przekrojów, materiały (lakier z lakierem bezbarwnym, chrom, szkło, klosze, bieżnik, tablice z PRL),
  ruch w grupie pojazdu (koła z Ackermannem, zawieszenie na podłożu, przechył i „kucanie”, światła, drzwi). Opis:
  `docs/models/road/README.md`.
- **FSO Polonez 1500 (MR'78)** w wymiarach fabrycznych: okna jako otwory z szybami i wnętrzem za nimi, drzwi kierowcy
  na zawiasie, maskownice słupka C, zderzaki owinięte na narożnikach, lampy ze światłem, wnętrze, podwozie, koła z
  bieżnikiem (`docs/models/road/polonez.md`).
- Laboratorium pojazdów (ląd): Polonez na liście, lista **Paint** z kolorami lakieru, DRZWI KIEROWCY pod WORK.
- Doktor modeli: źródło `tools/doctor/sources/road.js` (pojazdy RoadKit).

## Laboratorium obrazów 0.29.0 — 2026-11-03 (64×40 w 256 kolorach)

### Dodane
- **Drugi zbiór danych: 64×40 × 256 kolorów** — 10 kategorii zdjęć CIFAR-10 po 600 (`data/img-color/`, skrypt
  `tools/img/build_cifar.py`): środkowy pas 32×20 powiększony ×2, jedna wspólna paleta 256 kolorów (median cut).
  Wybór na pasku narzędzi: 16×16 · 16 odcieni szarości (jak dotąd) albo 64×40 · 256 kolorów (`?set=color`, pamiętany).
- Wszystkie pięć konstrukcji działa na obu zbiorach: statystyka i transformer zgadują numer koloru (1 z 256), VAE, GAN,
  dyfuzja i klasyfikator rysują R, G, B (7680 liczb), a wynik idzie do najbliższego koloru palety. Rozmiar i paleta
  przychodzą do wątku treningowego z danymi; maska obszarów i gotowe układy działają w 64×40 (pędzel 3×3).
- W kolorze: mniejszy transformer na start (2 × 32, 2 głowy, 2 obrazki na krok, 1000 kroków), podglądy rzadziej
  (dyfuzja co 40 s, transformer 4 obrazki co minutę), sprawdzanie transformera po jednym obrazku. Zgadywanie z rysunku
  myszką i mapa uwagi (2560 × 2560 na głowę) tylko przy 16×16.

## Program 0.20.9 — 2026-11-02 (domek w nawigacji)

### Dodane
- Między strzałkami cofnij / ponów **domek**: otwiera stronę startową laboratoriów (na stronie startowej wyszarzony).

### Zmienione
- Laboratorium skórek 1.1.1: przycisk **Filters lab** zaraz po nawigacji, przed listami (zasada kolejności w `CLAUDE.md`).

## Laboratorium skórek 1.1.0 — 2026-11-02 (efekty ekranu z profili laboratorium filtrów)

### Dodane
- Lista profili na pasku narzędzi: profile zapisane w laboratorium filtrów (`gameLab.lookProfiles.v1`) jako efekty ekranu
  na makiecie. Strona jest w HTML, więc wygląd jest przybliżony CSS-em: ekspozycja, kontrast, nasycenie + vibrance,
  poświata (filtr na `#stage`), temperatura i odcień (warstwy koloru), winieta i ziarno (warstwy w `#fx`). Tone mapping,
  automatyczna ekspozycja i efekty obiektywu nie mają tu na czym działać. Profil zapisany w filtrach pojawia się po
  powrocie (cofnij) albo od razu, gdy filtry są otwarte w innej karcie.

## Laboratorium pojazdów — kosmos 1.6.2, woda 1.3.2, ląd 1.6.2 — 2026-11-02 (kolejność na pasku)

### Zmienione
- Przełącznik środowiska stoi zaraz po cofnij / ponów, przed listą pojazdów. Zasada w `CLAUDE.md`: cofnij / ponów,
  przełącznik laboratoriów, potem listy rozwijane i inne (laboratoria kosmosu już tak miały).

## Program 0.20.8 — 2026-11-02 (cofnij / ponów, repozytorium w Pomocy)

### Dodane
- **Cofnij / ponów** na każdej stronie: dwa połączone przyciski ← → jako pierwsze na pasku narzędzi (historia przeglądarki,
  `ui/shell/nav.js`, ładowany przez pasek menu jak konsola); wyszarzone, gdy nie ma dokąd iść.
- **Pomoc → Repozytorium (GitHub)**: link do repozytorium GameLaboratory.
- Laboratorium skórek 1.0.6: przycisk **Filters lab** na pasku narzędzi (laboratorium filtrów).

## Laboratorium filtrów 0.4.0 — 2026-11-02 (profile)

### Dodane
- **Profile**: w oknie Kamera nazwa i przyciski Save profile / Delete profile — profil to cały wygląd (suwaki, tone mapping,
  automatyczna ekspozycja), zapisany w przeglądarce (`gameLab.lookProfiles.v1`). Zapisane profile wybiera się z listy
  na pasku narzędzi; zmiana suwaka odznacza profil.

## Laboratorium skórek 1.0.5 — 2026-11-02 (wybór skórki na pasku, bez CRT)

### Zmienione
- Skórkę (TERMINAL / SYNTAX) wybiera się z listy na pasku narzędzi (dalej też klawisze 1 / 2); przełącznik w rogu podglądu usunięty.
- Efekt CRT (linie, przesuwający się pas, migotanie, przycisk CRT, klawisz C) usunięty — efekty ekranu mają przyjść z laboratorium filtrów.

### Poprawione
- Paski makiety (`.bar` w `ui/pages/skins.css`) zawężone do `#stage`: w skórce SYNTAX pasek narzędzi strony robił się fioletowy.

## Program 0.20.7 — 2026-11-02 (grupy laboratoriów)

### Dodane
- **Grupy laboratoriów** w katalogu (`group`, `tab` / `tabPl`): **pojazdy** (kosmos · woda · ląd) i **laboratoria kosmosu**
  (ciała niebieskie · układy · skala).
- Laboratoria kosmosu: wspólne śliwkowe tło kafelków (jak ciał niebieskich), śliwkowa poświata w menu Narzędzia (token `--plum`)
  i **przełącznik grupy** na pasku narzędzi (`.groupSwitch` w `ui/shell/envswitch.js`): ciała niebieskie 1.3.1, układy, skala.
- Najechanie na kafelek grupy podświetla wszystkie jej kafelki; najechanie na pozycję grupy w menu Narzędzia podświetla
  wszystkie jej pozycje, z kropką przy każdej. Tak samo dla pojazdów (złote).

## Program 0.20.6 — 2026-11-02 (pasek menu przy starej kopii ui.css)

### Poprawione
- Po 0.20.5 przeglądarka mogła mieć w pamięci podręcznej starą kopię `ui/ui.css` (bez arkusza paska menu) i nową
  `menubar.js` (która już go nie dokładała) — pasek menu znikał do czasu odświeżenia kopii. Teraz `menubar.js`
  sprawdza, czy styl paska działa, a jeśli nie — sam dokłada `ui/shell/menubar.css` i `console.css`.

## Program 0.20.5 — 2026-11-02 (pasek menu od razu ze stroną)

### Poprawione
- Przy odświeżeniu (zwłaszcza Ctrl+Shift+R) pasek menu znikał na chwilę, a paski narzędzi i informacyjny już były.
  Jego arkusz był dokładany przez `menubar.js` dopiero w trakcie ładowania, a do tego czasu pasek był ukryty.
  Teraz `ui/shell/menubar.css` i `console.css` są w `ui/ui.css` (strona startowa linkuje je sama), więc pasek menu
  rysuje się razem ze stroną; `menubar.js` już go nie ukrywa.

## Program 0.20.4 — 2026-11-02 (pojazdy w menu Narzędzia)

### Zmienione
- **Pasek menu → Narzędzia**: laboratorium pojazdów ma trzy pozycje, jak kafelki — kosmos, woda, ląd (`Pojazdów · kosmos` itd.);
  ich tekst ma złotą poświatę (`.lmGlow` w `ui/shell/menubar.css`), żeby było widać, że to jedno laboratorium.
  Kropka bieżącej strony stoi przy właściwym środowisku.

## Program 0.20.3 — 2026-11-02 (trzy kafelki laboratorium pojazdów)

### Zmienione
- **Strona startowa**: laboratorium pojazdów ma trzy kafelki — **kosmos** (`labs/vehicles-space.html`), **woda**
  (`labs/vehicles-water.html`), **ląd** (`labs/vehicles-land.html`). Wspólne tło; każdy ma swój obrazek (statek, okręt,
  pociąg), opis, kity i frazy (kosmos / woda / ląd). Katalog: strony wody i lądu mają własne opisy, frazy i obrazki;
  strona startowa robi kafelek każdej strony laboratorium, która ma obrazek. Pasek menu bez zmian (jedna pozycja).

## Program 0.20.2 — 2026-11-02 (nazwy stron laboratorium pojazdów; bez Tekstury ziarna)

### Zmienione
- **Laboratorium pojazdów** — strony nazwane według środowiska: `labs/ship.html` → `labs/vehicles-space.html` (1.6.1),
  `labs/warship.html` → `labs/vehicles-water.html` (1.3.1), `labs/vehicles.html` → `labs/vehicles-land.html` (1.6.1).
  Tak samo skrypty (`js/labs/vehicles-space|vehicles-water|vehicles-land/`, `landsource.js` → `land-source.js`),
  style (`ui/pages/vehicles-space.css`, `vehicles-land.css`) i dokumenty (`docs/labs/vehicles-space.md`, `vehicles-land.md`).
  Przełącznik środowiska, katalog, wersje, mapa strony i `tools/lab-check.py` wskazują nowe strony.
  Dawne adresy (`ship.html`, `warship.html`, `vehicles.html`) już nie działają. Zapisane ustawienia (`shipLab.*`) zostają.

### Usunięte
- Narzędzie **Tekstura ziarna** (`tools/grain-texture.*`, `ui/pages/grain-texture.css`) — laboratoria go nie używały.

## Program 0.20.1 — 2026-11-02 (dokumentacja w układzie kodu)

### Zmienione
- **`docs/`** w tym samym układzie co kod: `docs/labs/` (laboratoria), `docs/models/` (statki morskie, pociąg, MarineKit),
  `docs/tools/` (doktor modeli, dawne `doctor/README.md`), `docs/guides/` (przewodnik po laboratoriach, renderowanie,
  pułapki), `docs/history/` (historia sprzed przeniesienia, remanent `AUDIT.md` → `history/audit-2026-11.md`,
  mapa laboratoriów z Battle). `docs/README.md` przepisany jako mapa.
- **`ui/README.md`** opisuje podfoldery `style/`, `shell/`, `data/` i wzorzec strony (`log.js`, `perf.js`, `labwin.js`).
- Dokumenty laboratoriów (pojazdy · kosmos, ciała niebieskie, układy, życie, człowiek, budowle, woda, pixel) opisują
  okna zamiast dawnego HUD-u i paneli; przewodnik — okna, konsolę, laboratorium pojazdów · woda.
- **`CLAUDE.md`**: nowe ścieżki (`js/labs/<lab>/`, `js/models/marine/`, `ui/` w podfolderach, `docs/`) i zasada nazewnictwa.
- **`TODO.md`**: bez pustych sekcji i nieaktualnych pozycji.

## Program 0.20.0 — 2026-11-02 (porządek w plikach i nazwach)

### Zmienione
- **Skrypty laboratoriów**: każde laboratorium we własnym folderze `js/labs/<lab>/`, główny plik `<lab>.js`
  (np. `js/labs/ship/ship.js`; `scale/scaleLab.js` → `scale/scale.js`, `filters/page.js` → `filters/filters.js`,
  `pixel/app.js` → `pixel/pixel.js`, `walkers/main.js` → `walkers/walkers.js`). Wspólne skrypty laboratoriów:
  `js/labs/shared/`.
- **`ui/` w podfolderach**:
  - `ui/style/` — tokeny, czcionki, podstawa, kontrolki, motywy `space.css` i `sea.css`;
  - `ui/shell/` — pasek menu, paski, okna, okna standardowe, wydajność, konsola, dziennik, karta ładowania,
    przełącznik środowiska;
  - `ui/data/` — katalog i wersje;
  - `ui/pages/` — style stron (bez zmian).

  Jedno wejście dla stron zostaje: `ui/ui.css`.
- **Mniejsze pliki**:
  - dziennik konsoli (`LabLog`) wyszedł z `menubar.js` do `ui/shell/log.js` (pierwszy skrypt każdej strony);
  - liczniki wydajności (`LabPerf`) wyszły z `labwin.js` do `ui/shell/perf.js`.
- **MarineKit** (statki-roboty) przeniesiony do modeli: `js/models/marine/marinekit.js` (był w `js/envs/water/`).
- **Nazwy plików** w kebab-case:
  - `js/envs/space/solarSystem.js` → `solar-system.js`;
  - narzędzie `tools/grainTexture.*` → `tools/grain-texture.*`, styl `ui/pages/grain-texture.css`.
- **Nazwy w kodzie**: `LabKit.autoHideHud(panele, s)` → `LabKit.autoHideWindows()` (sam bierze wszystkie okna
  strony); `LabKit.perfCounters` usunięty — laboratoria wołają `LabPerf.end(renderer, cpuMs)` bezpośrednio.
- Narzędzia znają nowe miejsca (`tools/sitemap.py`: `ui/data/catalog.js`); wszystkie ścieżki w stronach,
  arkuszach, narzędziach i dokumentach poprawione (`tools/paths.py --strict`: 0 / 0).

## Program 0.19.1 — 2026-11-02 (wspólne okna, część 2: laboratoria z Battle i reszta)

### Zmienione (y+1)
- Jaskinie, przedmioty bohatera, woda, ląd, wygląd, rośliny, budowle, filtry, transformator, laboratorium pojazdów
  (woda), Pixel Studio, generator zombie i Kostnica SDF — na standardowych oknach (`ui/labwin.js`):
  - **Opis**: nazwa, podpis, tekst o laboratorium lub modelu, dane, rekonstrukcja i źródła;
  - **Kamera**: widoki, auto-obrót, ekspozycja, pole widzenia, wygląd kamery (presety, mapowanie tonów, efekty),
    noktowizor i lornetka;
  - **Światło i pogoda**: słońce, pogoda, wiatr, pora dnia, latarka i lampa, światło otoczenia;
  - **Wydajność**: wspólne liczby i wykres z `LabPerf`, model, ustawienia jakości i pomiar kosztu efektów.
- Własne liczniki klatek i wywołań rysowania w tych laboratoriach usunięte — liczy `LabPerf` (także licznik na
  pasku dolnym).
- Klawisz H chowa wszystkie okna strony (wcześniej tylko dwa panele).
- Pixel Studio: okna Kamera i Światło dotyczą modelu 3D i chowają się w trybach „Generate” i „Draw”.

### Wyjątki
- Bez okien opcji: doktor modeli (własne listy modeli i znalezisk), skala, skórki, SDF Walkers, laboratorium języka
  i obrazów (strony-dokumenty).

## Program 0.19.0 — 2026-11-02 (wspólne okna, część 1: laboratoria ze Space)

### Nowe
- **Standardowe okna** (`ui/labwin.js`, `ui/labwin.css`): element z `data-std` staje się jednym z czterech okien,
  które na każdej stronie mają ten sam tytuł (EN/PL), stronę i miejsce w kolejności:
  - **Opis** (lewa, pierwsze): nazwa (`.stdName`), podpis (`.stdSub`), opis (`.stdText`), dane modelu;
  - **Kamera** (prawa): widoki, auto-obrót, wygląd kamery;
  - **Światło i pogoda** (prawa);
  - **Wydajność** (prawa, ostatnie) — generowana w jednym miejscu, wszędzie identyczna: klatki na sekundę, czas
    klatki, CPU na klatkę, rysowane trójkąty, wywołania rysowania, rozdzielczość, wykres; pod spodem **Model**
    (trójkąty, wierzchołki, siatki, materiały, tekstury, czas budowy — `LabPerf.model(grupa)` albo własne wiersze
    `LabPerf.modelRows`), a niżej ustawienia jakości laboratorium.

  Własne okna laboratorium stoją po lewej, za Opisem. Drugie duże okno własne może stać po prawej, nad wspólnymi.
- `LabPerf` (w `ui/labwin.js`) zastępuje liczniki laboratoriów; `LabKit.perfCounters` tylko do niego przekazuje.
  Licznik klatek na pasku dolnym też idzie z `LabPerf`.
- Okna bez zapamiętanego miejsca: gdy kolumna się zapełni, kolejne stają w następnej kolumnie obok, a nie na sobie.
- Wszystkie okna strony wygasają przy bezczynności (wcześniej tylko dwa panele).

### Zmienione — laboratoria ze Space (y+1)
- Statki, ciała, układy, powierzchnia, budynki, pojazdy (ląd), dźwięk, życie, człowiek, edytor stworów — okna
  przebudowane na Opis + własne + Kamera / Światło i pogoda / Wydajność:
  - auto-obrót i efekty obrazu przeszły do Kamery;
  - „Game lighting”, „Ship light”, „Night”, niebo i pogoda — do Światła;
  - jakość renderowania i szczegółowość geometrii — do Wydajności;
  - statystyki modelu z okien „Stats” i „Model” — do Wydajności;
  - dane opisowe (fizyczne, moduł, pojazd, układ) — do Opisu.
- Dźwięk nie ma kamery ani wydajności (bez sceny 3D).
- Usunięte stare style liczników (`#fpsGraph`, `.legend`, `#hudTitle`, `#hudSub` w `ui/space.css`).

## Program 0.18.2 — 2026-11-02

### Zmienione
- **Paski na każdej stronie**: pasek narzędzi (z przyciskiem konsoli) i pasek informacyjny (klatki na sekundę,
  GameLaboratory) mają teraz także laboratorium obrazów, laboratorium języka, SDF Walkers, skórki, Kontrola kitów
  i Tekstura ziarna. Strony przewijane jak dokument dostały `<body class="pageFlow">` (`ui/bars.css`): zaczynają się
  pod paskami i kończą nad dolnym, także gdy któryś pasek jest wyłączony. Skórki dopasowują scenę do miejsca
  między paskami (i po przełączeniu pasków).
- Prostszy kod: bez osobnych odstępów tych stron (`walkers.css`, `kitcheck.css`, `grainTexture.css`) i bez reguł
  `lmTool` w `ui/menubar.css`.
- Wersje: program 0.18.2; te laboratoria i narzędzia z+1.

## Program 0.18.1 — 2026-11-02

### Zmienione
- Konsola: dziennik zostaje w przeglądarce do zamknięcia karty (`sessionStorage` `gamelab.log`, do 600 wpisów), więc
  idzie za Tobą z laboratorium do laboratorium; przy każdym wpisie strona, z której pochodzi (też w filtrze).
  „Clear” czyści także zapisany dziennik.
- Strona startowa: oba paski (pasek narzędzi z przyciskiem konsoli i pasek informacyjny „GameLaboratory · MIT”
  zamiast stopki); przełączniki w OPCJE → Paski działają też tutaj.

## Program 0.18.0 — 2026-11-02 (konsola, karta ładowania z etapami, lista pojazdów na lądzie)

### Nowe
- **Konsola**: przycisk „Console” po prawej na pasku narzędzi każdego laboratorium otwiera przesuwane, zamykane okno
  z dziennikiem strony — błędy (także nieprzechwycone i pliki, których nie udało się wczytać), ostrzeżenia, komunikaty
  konsoli, etapy i czasy ładowania. Najnowsze na górze, data i czas, filtr po rodzaju i po tekście, „Wyczyść”.
  Położenie i to, czy jest otwarte, zostają w przeglądarce (`gamelab.console`). Pliki: `ui/console.js`,
  `ui/console.css`; dziennik `window.LabLog` zaczyna `ui/menubar.js` (pierwszy skrypt strony).
- **Karta ładowania** (`ui/loader.js`) pokazuje nazwę etapu i procent:
  - przy starcie strony sama liczy postęp — wczytywane skrypty („Loading shipkit.js”), budowa sceny, pierwsza klatka;
  - laboratorium zgłasza własne etapy przez `LabLoad.step(nazwa, ułamek)`;
  - długie operacje w trakcie pracy idą przez `LabLoad.run(tytuł, async step => …)`.

  Podłączone (z etapami tam, gdzie da się je rozdzielić):
  - laboratorium lądu — generowanie świata, trzy etapy;
  - laboratorium pojazdów, ląd — świat z laboratorium lądu (cztery etapy) i pierwsze zbudowanie pociągu;
  - laboratorium wody — kształtowanie brzegów;
  - laboratorium roślin — krajobraz;
  - jaskinie i przedmioty — nowa jaskinia.

  Statki, ciała i układy kończą swoją kartę przez `LabLoad.done()`.
- OPCJE → Paski: przełączniki paska narzędzi i paska informacyjnego na każdej stronie, także na stronie startowej.

### Zmienione
- Laboratorium pojazdów, ląd: wybór pojazdu z listy w górnym pasku (jak na wodzie), z pociągiem na końcu listy; bez
  przycisków w oknie.
- Wersje: program 0.18.0; ląd 1.5.0; pozostałe laboratoria z paskami i doktor — z+1 (przycisk konsoli).

## Program 0.17.0 — 2026-11-02 (jedno laboratorium pojazdów)

### Zmienione
- **Laboratorium pojazdów** — wszystko, czym można się poruszać, w jednym laboratorium z przełącznikiem środowiska
  (wszystkie trzy pozycje czynne):
  - kosmos — statki, dron i stacja (`labs/ship.html`, 1.5.0);
  - woda — ORP Błyskawica, ORP Orzeł i roboty morskie (`labs/warship.html`, 1.2.0);
  - ląd — łaziki, amfibia i pociąg (`labs/vehicles.html`, 1.4.0).

  W katalogu, menu i na stronie startowej jest jeden wpis „Laboratorium pojazdów”; strony wody i lądu są jego
  stronami (`page` w katalogu wskazuje teraz plik laboratorium).
- **Woda**: roboty morskie z MarineKit (SKIMMER, BARGE, DIVER) na liście obok okrętów (grupy „Warships” i „Robot
  vessels”). Jazda jak w laboratorium morza: AUTO albo W/A/S/D, nurek schodzi Q/E albo suwakiem, NIGHT, WAKE, praca;
  kamera jedzie za robotem. Woda: **zwykła** albo **z laboratorium wody** (lista „Water”: jego wariant A zapisany w tej
  przeglądarce — fale, wygląd, prąd, olej, lawa, lód; otwarta woda, bez brzegów); roboty kołyszą się na jej falach.
- **Ląd**: amfibia na liście pojazdów (jeździ na kołach; gdzie jest woda — pływa). Ląd: **zwykły** albo **z laboratorium
  lądu** (lista „Ground”: świat z zapisanych ustawień laboratorium lądu — mapa z ziarnem, woda w regionach, pogoda;
  start na lądzie przy wodzie). Na tym lądzie amfibia wjeżdża do morza i wyjeżdża, łaziki zatrzymują się przy wodzie.

### Usunięte
- Laboratorium morza (`labs/marine.html`, `js/labs/marine.js`, `ui/pages/marine.css`). MarineKit zostaje (statki-roboty
  w laboratorium pojazdów; jego własne morze i widok pod wodą nie są teraz używane przez żadne laboratorium).

### Poprawione
- Strona wody nie startowała w 0.16.0: skrypt szukał linku do doktora modeli, usuniętego z paska.

- Wersje: program 0.17.0; statki 1.5.0, woda 1.2.0, ląd 1.4.0; kontrola kitów 1.0.5 (bez laboratorium morza).

## Program 0.16.0 — 2026-11-02 (jednakowe paski, przełączniki pasków)

### Nowe
- OPCJE → **Paski**: pasek narzędzi (pod paskiem menu) i pasek informacyjny (na dole) można wyłączyć; domyślnie oba
  włączone. Wybór dotyczy wszystkich stron i zostaje w przeglądarce (`gamelab.bars.tool`, `gamelab.bars.info`).

### Zmienione
- **Paski jednakowe na każdej stronie** i niezależne od laboratoriów: pasek menu, pasek narzędzi i pasek informacyjny
  mają stałe wysokości (32, 44, 34 px) i nieprzezroczyste tło (scena za nimi nie zmienia już ich koloru). Wszystko, co
  na nich stoi — listy rozwijane, przyciski, przyciski połączone (GPU · CPU), „Start render”, przełącznik środowiska,
  statusy, licznik klatek — jest zdefiniowane tylko w `ui/bars.css` (listy z własną strzałką, wszystkie kontrolki 28 px).
  Tokeny pasków nie dziedziczą motywu strony (`ui/tokens.css`).
- Menu Narzędzia: w liście laboratoriów bez słowa „Laboratorium” / „lab” (np. „Wody”, „Water”).
- Laboratorium skali: własny stary pasek `#bar` zamieniony na wspólny (bez ukrytego tytułu i drugiego, martwego
  licznika klatek); licznik pisze „fps” jak pozostałe.

### Usunięte (stare, niepotrzebne)
- Z pasków laboratoriów z Battle, Pixel Studio, generatora zombie, kostnicy i doktora: ukryte nazwy, znaczniki wersji
  i linki (wszystko to jest na pasku menu); napis „Pixel Studio” w generatorze zombie.
- Reguły pasków w arkuszach stron (`ui/pages/pixel.css`, `ui/pages/scale.css`) i stare przesunięcia w
  `ui/menubar.css` (`#hud`, `#opt`, `#bar`; kompas i komunikat powierzchni mają położenie we własnym arkuszu).
- Wersje: program 0.16.0; wszystkie laboratoria z paskami i doktor — z+1.

## Program 0.15.2 — 2026-11-02

### Zmienione
- Statki, ciała i układy: wybór z list rozwijanych w górnym pasku (`.bar`), jak w laboratorium wody — bez strzałek
  i przycisków. Statki: lista statków. Ciała: dwie listy, kategoria i ciało w niej (lista ciał wyszarzona, gdy
  w kategorii jest jedno). Układy: lista układów; po „losuj” pokazuje „Generated (seed)”.
- Usunięte nieużywane style: `.navArrow` (`ui/controls.css`), `#shipNav`, `#shipIndex` (`ui/space.css`),
  zakładki grup w ciałach, siatka przycisków w układach.
- Wersje: program 0.15.2, statki 1.4.3, ciała 1.2.5, układy 1.2.5.

## Program 0.15.1 — 2026-11-02

### Poprawione
- `THREE.Clock` (przestarzały w r186, ostrzeżenie w konsoli) zamieniony na `THREE.Timer` w 11 laboratoriach Space:
  statki, ciała, układy, skala, powierzchnia, budynki, pojazdy, morze, edytor stworów, życie i człowiek (wspólne studio).
  Czas i krok klatki liczone jak wcześniej.
- Wersje: program i te laboratoria z+1.

## Program 0.15.0 — 2026-11-02 (laboratorium obrazów z NeuroLabPA, lawa, karty ładowania, szybszy doktor)

### Nowe
- **Laboratorium obrazów** (`labs/img.html`, 0.28.0 — numeracja z NeuroLabPA) przeniesione z NeuroLabPA **z historią**
  (9 commitów, 0.24.0–0.28.0): sieć uczy się rysować 16×16 w 16 odcieniach z 12 kategorii Quick, Draw! — statystyka
  pikseli, piksel po pikselu (transformer, KV cache), VAE, GAN, dyfuzja z podpowiedzią, wyobraźnia, „Zgadnij, co
  narysowałem” (klasyfikator, 86%). Pliki: `js/labs/img/`, `data/img/`, `tools/img/build_quickdraw.py`,
  `ui/pages/img.css`; notatki NeuroLabPA w `docs/walkers/notatki/`, ich historia w `docs/history/walkers.md`.

### Zmienione
- Laboratorium języka (0.24.0): uwaga liczona w WebAssembly SIMD (z NeuroLabPA 0.24.0), linki do laboratorium obrazów;
  `tools/lang/build_wasm.js` zapisuje znowu do `js/labs/lang/wasm.js` (po przeniesieniu pisał w złe miejsce).
- SDF Walkers: link do laboratorium obrazów.
- Paski laboratorium (`ui/bars.css`) dotyczą tylko pasków strony (`body > .bar`, `body > .foot`) — klasa `.bar` w
  środku strony (pasek postępu w laboratorium obrazów, paski w makiecie skórek) nie jest już przestawiana.
- Laboratorium przedmiotów: części trzymane w dłoni nie są oświetlane własnym światłem (spalały się na biało).
- **Lawa.** Jaskinie: część jeziorek to lawa (suwak „Of them lava”) — ciemna skorupa z pęknięciami świecącego stopu,
  oświetla swoją komorę. Laboratorium wody: nowy akwen „Lava (molten rock)” i suwak „Lava” (WaterKit: `uLava`, stan
  morza i wygląd „lava”) — skorupa z płyt, świecące szczeliny i plamy stopu, bez piany, prawie bez odbić.
- **Karty ładowania** (`ui/loader.js`, znacznik `data-auto`) w laboratoriach, które przy starcie budują scenę dłużej niż
  ~1,5 s: statki na wodzie, transformator, skala, ląd, człowiek, wygląd, budynki, powierzchnia, pojazdy, morze
  (zmierzone w przeglądarce testowej; na ich miejscu wcześniej była pusta lub zamrożona strona).
- Jaskinie: kamienie gruzu leżą na dnie (opuszczane do skały; wcześniej część wisiała w powietrzu).
- **Doktor modeli szybszy ok. 80×** w sprawdzeniu „seethrough” (pierwsze trafienie promienia przez drzewo brył
  trójkątów zamiast sprawdzania każdego trójkąta): SP-01 CODEWING 43 s → 0,5 s; wyniki bez zmian (`tools/doctor.py`: OK).
- Wersje: program 0.15.0; język y+1, SDF Walkers z+1; jaskinie, woda i doktor z+1; laboratoria z kartą ładowania z+1.

## Program 0.14.0 — 2026-11-02 (dwa nowe laboratoria: jaskinie, przedmioty bohatera)

### Nowe
- **Laboratorium jaskiń** (`labs/caves.html`, 1.0.0) i **CaveKit** (`js/models/caves/cavekit.js`): jaskinie z ziarna —
  korytarze, odgałęzienia, komory, stalaktyty i stalagmity, gruz, ogólne jeziorka (styl wody wybiera się w laboratorium
  wody); skały: wapień, granit, piaskowiec, bazalt, suche lub mokre (warstwa wody), relief; światło: latarka w dłoni,
  lampa, otoczenie, ekspozycja; widok ze środka (wolna kamera) i z zewnątrz. Opis: `docs/caves.md`.
- **Laboratorium przedmiotów bohatera** (`labs/gear.html`, 1.0.0) i **GearKit** (`js/models/gear/gearkit.js`): latarka
  (wąska plama i szeroka poświata, cienie), lampa naftowa, światło chemiczne, zapalniczka, ekran telefonu — każdy z
  modelem w dłoni, mocą, barwą (kelwiny), stożkiem, naładowaniem, migotaniem i rozładowywaniem. **Widzenie**
  (`js/render/vision.js`): oko, noktowizor (wzmocnienie, szum, fosfor zielony lub biały, oświetlacz podczerwieni widoczny
  tylko w urządzeniu), lornetka (zoom, skala). Miejsce testu: ciemna jaskinia z CaveKit. Opis: `docs/gear.md`.
- `js/labkit/freecam.js`: wolna kamera do oglądania wnętrz (mysz: przeciąganie, kółko, prawy przycisk; albo W/A/S/D).
- `LookPipeline.render(scene, camera, target)` może oddać obraz do celu renderowania (dla przejścia po nim).

### Zmienione
- **Doktor modeli bada jeden model naraz**: ten, z którym się otwiera, i każdy następny po wybraniu; „Examine all”
  (albo `?all=1`, tak uruchamia go `tools/doctor.py`) bada całą listę. Wcześniej na starcie badał wszystkie.
- Laboratorium języka: poprawione ścieżki do `data/lang/rozmowy/rozmowy.txt` w opisie kroku i komunikacie błędu.
- `THREE.PCFSoftShadowMap` (usunięty w r186, ostrzeżenie w konsoli) zamieniony na `PCFShadowMap` we wszystkich
  laboratoriach — wygląd bez zmian (r186 i tak go zastępował).
- Wersje: program 0.14.0; doktor i laboratorium języka z+1.

## Program 0.13.3 — 2026-11-01 (dokumentacja i komentarze)

### Zmienione
- **Dokumentacja bez opisów samej gry:** z `docs/ship.md` i `docs/bodies.md` wycięte „…in the game” (jak gra ładuje
  kity, jej wersjonowanie), z `docs/rendering.md` ustawienia grafiki gry, kamera statku i porównanie gry z
  laboratoriami, z `docs/surface.md` lądowanie w grze, z `docs/scale.md` zależności w grze (baza danych, kamery,
  lista kontrolna). Tabele „File layout” opisują obecne ładowanie (Three.js r186, `three-global.js`, moduły).
- `docs/walkers/README.md`: struktura plików obu laboratoriów po przeniesieniu (wcześniej ścieżki z NeuroLabPA).
- Przewodnik i mapa laboratoriów z Battle (`guide-sea.md`, `labs-sea.md`): adresy GameLaboratory.
- Klucze ustawień w dokumentacji i `tools/pixel-check.py`: `gameLab.*`.
- **Komentarze:** nagłówki stron statków, ciał, skali i tekstury ziarna, LabKit, PostKit, ShipKit, BodyKit, LifeKit
  i laboratorium skali — pochodzenie („z gry Space”) zamiast opisu działania gry; poprawione ścieżki do ShipKit w
  plikach statków i BodyKit; bez nieaktualnych wzmianek o r128 i otwieraniu z dysku.
- `tools/paths.py`: 0 martwych ścieżek (pomija wygenerowane `tools/out/`).

## Program 0.13.2 — 2026-11-01

### Zmienione
- **Dwa paski jak w laboratorium wody we wszystkich laboratoriach ze sceną** (`ui/bars.css`): górny pod paskiem menu
  (kontrolki laboratorium, przełącznik środowiska) i dolny (skala, klatki na sekundę, GameLaboratory). Nowe w 11
  laboratoriach Space; dolny także w skali, Pixel Studio, generatorze zombie i Kostnicy SDF. Klatki liczy `ui/bars.js`
  tam, gdzie laboratorium samo ich nie pokazuje. Paski laboratoriów z Battle nie znikają już, gdy są puste.
- **Przełącznik środowiska** wszędzie w górnym pasku, jak w statkach na wodzie (dotąd w statkach w kosmosie, pojazdach
  i morzu pływał na dole ekranu).
- Okna zaczynają się pod górnym paskiem i kończą nad dolnym; kompas i odczyty powierzchni, podpowiedź i skala w laboratorium skali, scena
  Pixel Studio i Kostnicy przesunięte, żeby paski ich nie zasłaniały.
- Wersje: program i laboratoria z paskami z+1.

## Program 0.13.1 — 2026-11-01

### Zmienione
- Narzędzia (doktor modeli, kontrola kitów, tekstura ziarna) bez znacznika „nie indeksować” — jak każda strona
  laboratoriów są w `sitemap.xml` i mogą pojawiać się w wyszukiwarkach. Wersje: program i trzy narzędzia z+1.

## Program 0.13.0 — 2026-11-01 (remanent, dokończenie: całe UI w `ui/`, nowy wygląd, katalog, foldery, dokumentacja)

### Nowe
- **Folder `ui/`** — całe UI w jednym miejscu (opis: `ui/README.md`): `tokens.css` (kolory, czcionki, promienie),
  `fonts.css`, `base.css` (paski przewijania), `controls.css` (przyciski, strzałki, suwaki, pola wyboru, listy,
  pola), `windows.css/js`, `envswitch.css/js`, `loader.css`, `menubar.css/js`, `versions.js`, `space.css`
  (dawne `css/lab.css`), `sea.css` (dawne `css/lab-sea.css`) i `pages/<lab>.css` — style każdej strony.
  Strona linkuje jedno `ui/ui.css`. Folder `css/` zniknął; `js/labkit/` ma już tylko LabKit.
- **Nowy wygląd** (zaakceptowany projekt): czcionka Space Grotesk, liczby w IBM Plex Mono; cienkie paski przewijania
  bez strzałek; złote suwaki (wypełnione do wartości także w laboratoriach z Battle), pola wyboru i przyciski
  „wybrane”; strzałki poprzedni/następny jako kwadratowe przyciski. Niebieski wygląd Space zastąpiony tokenami.
- **Ładowanie** jako karta z kółkiem, zwykłym zdaniem i paskiem („Generating the hull…”, „Generating the sky…”,
  „Building the system…”) zamiast napisów wielkimi literami.
- Okna bez zapisanego położenia układają się jedno pod drugim po swojej stronie (gdy brak miejsca — kaskadą).

### Zmienione
- Laboratorium statków: opcje w oknach jak w innych laboratoriach — Statek, Sterowanie, Statystyki (lewa),
  Optymalizacja, Wydajność (prawa); bez trybu „CHANGE VIEW / KEEP” i bez skalowania HUD.
- Pasek menu: style z JS przeniesione do `ui/menubar.css` (wczytywany przez `<link>`; pasek pokazuje się po
  wczytaniu arkusza); przesunięcia paneli pod pasek w tym samym pliku.
- Strony Space, narzędzia (kitcheck, tekstura ziarna) i strona startowa bez bloków `<style>` — style w
  `ui/pages/`; strony Space bez atrybutów `style=` (poza laboratorium skórek, które pokazuje własne motywy).
- Wspólne reguły laboratoriów Space (rzędy przycisków, pola `.lab`, `.hidden`, wykres FPS) w `ui/space.css`
  zamiast kopii w każdej stronie. `ui/sea.css` bez martwej sekcji starego ekranu startowego.
- **CSP** (`style-src 'self'` i reszta jak w Battle) także na stronach Space, kitchecku i teksturze ziarna (skrypt
  stron do `tools/grainTexture.js` i `tools/kitcheck.js`); bez CSP zostaje tylko laboratorium skórek (atrybuty `style=` w makiecie).
- **Katalog laboratoriów** `ui/catalog.js` — jedno miejsce na nazwy EN/PL, dokument, opisy, kit, frazy filtra, klucze
  ustawień i obrazki kafelków; czytają go pasek menu i strona startowa (dane wyjęte z `menubar.js` i `index.html`).
  `sitemap.xml` generuje `tools/sitemap.py` (bez stron `noindex`).
- **Klucze ustawień** po starych grach (`steelSalvo.*`, `roj-*`) przemianowane na `gameLab.*`; pasek menu raz
  przenosi zapisane ustawienia pod nowe nazwy.
- Język: pasek dostaje wybrany język (`lang`), strona laboratorium zostaje przy swoim (panele po angielsku);
  całą stronę przełącza tylko strona startowa.
- Foldery: postacie SDF i pixel art `js/models/life/zombie/` → `js/models/human/zombie/`; niebo i deszcz
  `js/envs/land/` → `js/envs/sky/`; `structures/structures/` → `structures/coastal/` (nabrzeże, falochron) i
  `structures/offshore/` (platforma); `ships-sea/world/` → `ships-sea/game-classes/`.
- Laboratoria życia i człowieka: wspólne studio `js/labs/shared/studio.js` (oba skrypty były identyczne).
- Wspólne funkcje odległości GLSL dla SDF Morgue i SDF Walkers: `js/render/sdf-glsl.js`.
- Dokumentacja: mapa `docs/README.md`; historia sprzed przeniesienia w `docs/history/` (`labs/CHANGELOG.md`,
  historia doktora, CHANGELOG SDF Walkers); ok. 110 martwych ścieżek podmienionych na obecne; usunięty `docs/ui.md`
  (interfejs gry Space) i części `docs/gotchas.md` o grze (Supabase, odświeżanie wersji). `docs/AUDIT.md`: A4 i A5
  oznaczone jako fałszywe trafienia.

### Usunięte
- Martwy kod po nowym wyglądzie: ziarno paneli (`LabKit.applyGrain`, `.mat`) i skalowanie HUD (`LabKit.fitHud`,
  `--ui`); czcionki Antonio i Roboto Condensed (4 pliki) — zostaje Oswald (napisy ShipKit na kadłubach, skórki).

### Sprawdzenia
- `tools/paths.py` — pliki ładowane przez strony (błąd) i ścieżki wspomniane w dokumentacji i komentarzach
  (ostrzeżenie); GitHub Actions `check.yml`: składnia JS, `paths.py --strict`, `sitemap.py --check`.

- Wersje: program 0.13.0; laboratorium statków y+1, pozostałe laboratoria i narzędzia z+1.

## Program 0.12.0 — 2026-11-01 (remanent, partia 1: śmieci, błędy, martwy kod)

### Usunięte
- `css/game-ui/` (27 plików interfejsu gry — nic ich nie ładowało), `tools/out/` (27 zrzutów z testów, 3,8 MB —
  teraz w `.gitignore`), `tools/walkers/` (prototypy w Pythonie i składacz artefaktu claude.ai z NeuroLabPA),
  `docs/walkers/gitignore.txt`, nieużywane miniatury `assets/labs/ship.jpg` i `orzel.jpg` (`lab-check.py --thumb`
  zapisuje je teraz do `tools/out/`).
- **Tryb grafiki „legacy r128”** z `js/core/three-global.js` (łatki świateł, bufory jak w r128) — używały go już
  tylko doktor i kitcheck; teraz wszędzie grafika Battle, bez znacznika `<meta name="gamelab-graphics">` (znaczniki
  usunięte ze stron). Odciski kitchecka i doktora liczą geometrię — bez zmian.
- Martwy markup HUD w stronach Space (logo, ramka, podtytuł, złoty pasek, boczne paski) — od okien był schowany.

### Poprawione
- `tools/lab-check.py` działa znowu: strona startowa `index.html` i `labs/warship.html` zamiast adresów z Battle.
- Pasek menu zna `labs/warship.html` (druga strona laboratorium statków, „woda”): nazwa i wersja na pasku; bez osobnej
  pozycji w liście i bez kafelka — wejście przełącznikiem środowiska.
- Tytuły 13 stron Space i kitchecka bez „Swarm Protocol” („Nazwa | GameLaboratory”); domyślny podpis statku
  „GAMELABORATORY // SHIP LAB”; metadane MIDI z MusicKit.
- SDF Walkers: jedna wersja (z `versions.js`), bez osobnego numeru w `js/labs/walkers/version.js`.
- Wersje (z+1): laboratoria Space, okręty, SDF Walkers, doktor, kitcheck.

## Program 0.11.1 — 2026-11-01

### Zmienione (pasek menu)
- Bez menu PLIKI (była tam tylko strona startowa — prowadzi do niej znak GameLaboratory po lewej).
- OPCJE → **Wyczyść zapisane ustawienia** działa na każdej stronie: ustawienia laboratorium zapisane w przeglądarce
  i układ jego okien (na stronie startowej: kolejność, przypięcie, licznik odwiedzin). Oceny w SDF Walkers to dane —
  zostają; język ustawia się osobno.
- POMOC: bez „Klawiatura i mysz” i „Notatki tej strony”; **Dokumentacja** prowadzi do folderu `docs/` (wcześniej do
  nieistniejącego README).
- Bez skrótów klawiszowych w menu (F11, F5) i bez list klawiszy laboratoriów.

## Program 0.11.0 — 2026-11-01

### Dodane
- **Laboratorium człowieka** (`labs/human.html`, v1.0.0) — wydzielone z laboratorium życia (decyzja właściciela:
  ludzie i ich animacja dostają własne laboratorium). Ludzie (Human I, Human II), twarz z minami, chody i warstwy.
  Modele ludzi w osobnym folderze `js/models/human/` (`human.js`, `face.js`, `walk.js`, `data/` — przeniesione
  z `js/models/life/`, z historią); skrypt `js/labs/human.js`; dokumentacja `docs/human.md`.

### Zmienione
- **Laboratorium życia v1.3.0**: pozostałe formy życia (zwierzęta — strider); sekcja twarzy chowa się, gdy stworzenie
  nie ma twarzy; nowy kafelek, opis i frazy (życie, zwierzęta, chód, nogi). `docs/life.md` bez części o ludziach.
- Kitcheck ładuje ludzi z nowego miejsca i sprawdza też laboratorium człowieka.

## Program 0.10.0 — 2026-10-31

### Zmienione
- **Jeden wygląd wszędzie (styl Battle)**:
  - górne paski laboratoriów Battle bez nazwy, wersji i linków (są na pasku menu: „Laboratorium · nazwa”, wersja,
    NARZĘDZIA) — zostaje tylko sterowanie laboratorium; pusty pasek znika (`css/windows.css`);
  - SDF Walkers i laboratorium języka: kolory, czcionki, przyciski i nagłówki Battle (układ stron bez zmian);
  - skala: górny pasek jak w laboratoriach Battle; skórki: przełącznik skórek (sama makieta interfejsu gry bez zmian);
  - kitcheck i tekstura ziarna w kolorach Battle.
- NeuroLabPA usunięte z listy do zrobienia (repozytorium kasuje właściciel).

## Program 0.9.0 — 2026-10-31

### Dodane
- **Import NeuroLabPA z historią** (16 commitów): dwa nowe laboratoria.
  - **SDF Walkers** (`labs/walkers.html`, v0.23.0 — wersja z NeuroLabPA): całe zombie z funkcji odległości,
    5 animacji × 4 kierunki × 8 klatek, sprite sheet z JSON, edytor cech, oceny i sieć neuronowa ucząca się gustu.
    Model: `js/models/life/zombie/walkers/`; skrypty `js/labs/walkers/`; dane `data/walkers/`; dokumentacja,
    historia zmian i plan: `docs/walkers/`.
  - **Laboratorium języka** (`labs/lang.html`, v0.23.0): sieć uczy się polskiego od zera (bigram → okno → RNN/GRU →
    transformer; CPU, WebAssembly SIMD, WebGPU; tokeny BPE; rozmowa). Skrypty `js/labs/lang/`, teksty `data/lang/`.
  - Oryginał SDF Morgue z NeuroLabPA: `docs/morgue/sdf-morgue-original.html`.
  - Obie strony: wspólny pasek menu, ścieżki dostosowane, czcionki bez Google Fonts (zastępcze). Na razie we
    własnym stylu (przewijane strony) — przejście na okna i styl Battle w `TODO.md`.
- Kafelki, frazy (nowe: sieć neuronowa, język, tekst, transformer, WebGPU), mapa strony.

### Poprawione
- Pasek menu odporny na ogólne style przycisków strony (cień, przesunięcie, litery).

## Program 0.8.0 — 2026-10-31

### Dodane
- **Nowe laboratorium: SDF Morgue** (`labs/morgue.html`, v1.0.0, z artefaktu claude.ai): głowa zombie liczona
  w shaderze — funkcje odległości, raymarching, światło w czterech tonach, kontur z geometrii, pixel art; okaz
  z ziarna i jego karta. Model osobno: `js/models/life/zombie/sdf-head.js` (shadery, okaz, paleta, renderer).
  Styl Battle, okna z opcjami. Kafelek, frazy (nowe: shader, SDF), pasek menu, mapa strony, `docs/morgue.md`.

### Zmienione
- Okna: gdy tytuł okna pochodzi z pierwszej sekcji panelu, ta sekcja nie powtarza go zaraz pod spodem.

## Program 0.7.0 — 2026-10-31

### Zmienione
- **Okna z opcjami we wszystkich laboratoriach** (po próbie w laboratorium roślin): lewy i prawy panel każdego
  laboratorium to pływające okno — przeciąganie za pasek tytułu, ✕, OPCJE → Okna, układ pamiętany w przeglądarce.
  Tytuł okna: pierwsza sekcja panelu. Laboratoria (wersja y+1): ciała niebieskie, budynki, edytor stworów, życie,
  morze, statki, dźwięk, powierzchnia, układy, pojazdy, filtry, ląd, wygląd, Pixel Studio, budowle, transformator,
  okręty, woda, generator zombie; doktor modeli. Skala i skórki nie mają paneli bocznych — bez zmian.
- **Jeden styl paneli — Battle**: w oknie panele laboratoriów Space (`#hud`, `#opt`) wyglądają jak w laboratoriach
  Battle — nagłówki, przyciski, wiersze, suwaki, wykres FPS; dekoracje sci-fi (logo, ramki, paski) schowane.
  Chowanie po bezczynności (LabKit) przygasza okno jak w Battle zamiast je ukrywać.
- Laboratoria Battle mają wspólny pasek menu (dotąd tylko rośliny) — w CSP dopisane `font-src 'self'`.

### Poprawione
- Laboratorium dźwięku nie uruchamiało się od wersji 0.4.0 (`labkit.js` importuje panel wyglądu, a strona ładowała
  go jako zwykły skrypt): LabKit, MusicKit i skrypt laboratorium ładowane jako moduły.

## Program 0.6.0 — 2026-10-31

### Dodane
- **Okna z opcjami laboratorium** (`js/labkit/windows.js`, `css/windows.css`, w stylu laboratoriów Battle): panel
  oznaczony `data-window` (tytuł `data-title`, po polsku `data-title-pl`) staje się pływającym oknem — pasek
  tytułu do przeciągania, ✕ zamyka, OPCJE → Okna otwiera i zamyka; które okna są otwarte i gdzie stoją,
  pamięta przeglądarka (za pierwszym razem tam, gdzie stały panele). Na próbę: **laboratorium roślin v1.1.0**
  (okna „Model” i „Scena”), także ze wspólnym paskiem menu.
- Pasek menu na stronach ze ścisłym CSP (laboratoria z Battle): style przez CSSOM zamiast elementu `<style>`;
  górny pasek laboratoriów Battle przesunięty pod pasek menu.

## Program 0.5.0 — 2026-10-31

### Dodane
- **Pierwsze zachowanie: „koło na szynie”** (`js/behaviors/rail/`, środowisko ląd) — fizyka pociągu z aTrain
  przeniesiona bez zmian w obliczeniach (porównanie z oryginałem: identyczne położenia wszystkich brył po 4 s jazdy).
  Liczby taboru bierze z modelu (`js/models/train/data.js`). `rail.js` podpina fizykę do modelu składu (pudła,
  zestawy kołowe, maźnice i sprężyny, talerze zderzaków, głowice sprzęgu kłowego, ogniwa łańcucha).
- **Sieć torowa z rozjazdami** (`js/models/structures/railway/network.js`): owal z dwoma rozjazdami i pętlą,
  rysowany z tych samych odcinków szyn, na których liczy fizyka (iglice ruchome, dzioby, kierownice, łubki, napędy).
- **Laboratorium pojazdów v1.2.0**: pociąg jeździ — prędkość zadana, kierunek, moc, hamulec, blokada kół, masy,
  zwrotnice, sprzęgi, szczelina styków, luz obrzeży, kamery śledzące (jak w aTrain). Rodziny modeli mogą mieć
  w laboratorium własny panel i krok co klatkę (`addMode({ panel, update })`).
- **Filtr laboratoriów** na stronie startowej: frazy każdego laboratorium jako przyciski (pokazane zostają te,
  które mają wszystkie wybrane frazy; najczęstsze 16, reszta pod „wszystkie frazy”) i pole wyszukiwania
  (nazwa, opis, frazy — po polsku i angielsku, bez znaków diakrytycznych).
- Favicon: znak z paska menu (zaokrąglony kwadrat z gradientem stożkowym).
- **Język: angielski i polski** — OPCJE → Język (Automatycznie / English / Polski, zapamiętane w przeglądarce);
  automatycznie z języków przeglądarki, a gdy żaden nie jest obsługiwany — angielski; `?lang=pl` / `?lang=en`
  w adresie. Przetłumaczone: pasek menu (menu, nazwy laboratoriów, klawisze) i strona startowa (opisy, kafelki).
  Panele wewnątrz laboratoriów są na razie po angielsku.
- **SEO po angielsku i polsku**: GameLaboratory jako silnik dla AI — tytuł, opis, słowa kluczowe, Open Graph
  i Twitter z miniaturą (`assets/og-image.jpg`, zrzut strony startowej 1200×630), dane strukturalne (JSON-LD
  WebApplication), `hreflang` (en, pl, x-default), `robots.txt`, `sitemap.xml`.

### Zmienione
- **Doktor modeli v1.0.1**: części lustrzane (ujemna skala) czytane z kolejnością wierzchołków, z jaką rysuje je
  three.js — znika fałszywe migotanie tarczy koła ze znacznikiem w wagonach (`docs/doctor/README.md`).
- Strona startowa: bez „In the game” (statystyka i znaczniki — gier tu nie ma; znacznik zostaje tylko narzędziom);
  fraza „Orzeł” w laboratorium statków.
- Z aTrain nie przeniesiono (na razie): dźwięków, dymu i iskier, terenu z górą i morzem, pogody, przystanku.

## Program 0.4.0 — 2026-10-31

### Zmienione
- **Wszystkie laboratoria 3D ze Space w grafice Battle** (v1.1.0): ciała niebieskie, układy, powierzchnia, skala,
  budynki, pojazdy, morze, stwory, życie; statki v1.2.0. Skins i sound (bez sceny 3D) bez zmian.
- `three-global.js` (tryb Battle): własne shadery kitów Space oddają kolor gotowy do wyświetlenia — na końcu
  shadera przeliczany z sRGB na liniowy (bez tego planety były sprane, a poświaty statków przejaskrawione);
  `THREE.LIGHT_SCALE` (π w trybie Battle) dla mocy świateł pisanych pod r128 i `THREE.srgbColor()` zamiast ręcznego
  `.convertSRGBToLinear()` w kitach (LifeKit, stwory).
- `LabKit.render()`: laboratoria bez panelu obrazu renderują w trybie Battle przez potok kamery („Game clean”).
- Znane: delikatna mgławica w tle laboratorium ciał niebieskich jest ciemniejsza (ciemne tony nieba po przeliczeniu).

## Program 0.3.0 — 2026-10-31

### Dodane
- **Tryb grafiki Battle dla laboratoriów Space**: znacznik `<meta name="gamelab-graphics" content="battle">` na stronie.
  `js/core/three-global.js` daje wtedy czyste r186 (zarządzanie kolorem, fizyczne światła, zwykłe bufory), a
  `LabKit.imageEffects` renderuje przez potok kamery z laboratoriów wodnych (`js/labkit/look-panel.js`) zamiast
  PostKit — to samo API, panel „Camera look” z gotowymi ustawieniami i suwakami.
- **Laboratorium statków v1.1.0** (`labs/ship.html`, kosmos): pierwsze w grafice Battle. Światła ×π (fizyczne światła
  świecą π razy słabiej niż w trybie legacy r128), kolory gry bez ręcznej konwersji z sRGB.

## Program 0.2.0 — 2026-10-31

### Dodane
- **Laboratorium filtrów** `labs/filters.html` **v0.1.0**: potok kamery z laboratoriów wodnych (Battle) na wybranej
  scenie — ORP Błyskawica, ORP Orzeł, platforma Super 300, pociąg na torze; gotowe ustawienia, porównanie z czystym
  obrazem, koszt każdego efektu, cztery oświetlenia. Opis: `docs/filters.md`.
- **Wersjonowanie**: wersja programu i osobna wersja każdego laboratorium i narzędzia (`js/labkit/versions.js`),
  widoczne na pasku menu, na stronie startowej (program i każdy kafelek) i w paskach laboratoriów z Battle.
- `js/core/three-window.js`: r186 jako `window.THREE` bez łatek wyglądu r128 (TrainKit na stronach z grafiką Battle).

## Program 0.1.0 — 2026-10-31

Pierwsze wydanie na GitHub Pages. Wszystkie laboratoria i narzędzia w **v1.0.0**.
- Laboratoria ze Space, Battle i aTrain (modele taboru) przeniesione z historią, na Three.js r186.
- Strona startowa ze Space z frazami przy każdym laboratorium; przełącznik środowiska (kosmos · woda · ląd).
- Jeden doktor modeli dla kosmosu, morza i pociągu; Pixel Studio z własnym Pixel Doctorem.
- TrainKit (pociąg z aTrain) i tor w laboratorium pojazdów.
