# GameLaboratory — do zrobienia

Propozycje czekające na decyzję i rzeczy odłożone. Zrobione przenoś do `CHANGELOG.md`.

## Następne w planie (`docs/guides/lab-breakdown.md`, „Kolejność — następne”)
- [ ] Punkt 9 — materiał z PatientZero (z historią): środowisko „organizm”, laboratorium tkanek, laboratorium patogenów.
  Na koniec (właściciel, 2026-11-21).
- Kreator budynków — etap 2 (CityExplorer: budynki z obrysów OSM z CityKit) odłożony: gry CityExplorer już nie
  rozwijamy (właściciel, 2026-11-21). Etap 1 — laboratorium miasta (0.82.0–0.83.0, adresy 0.89.1).

## Teren i pogoda — dalsze etapy (właściciel, 2026-11-21)
Etapy 1–4 zrobione (0.100.0–0.105.0: cienie nierówności, nawierzchnia i ściółka, laboratorium skał i skały na terenie,
krzewy i kaktusy — 12 roślin w PlantKit). Biomy dziś: północny, równiny, pustynia, tajga, tundra, góry, step, sawanna,
mokradła, strefy (trzy pierwsze) i strefy klimatu (wszystkie).
- **Etap 5 — nowe biomy** (laboratorium lądu): trzy części i dokładki są (0.149.0–0.152.0), zostaje:
  - [ ] Na potem (właściciel, 2026-12-04): wulkany — świecąca lawa w kraterze, dymiące fumarole; biom wulkaniczny na
    planecie lawowej w laboratorium powierzchni.
  - Potem (z listy Battle): inne planety (zestawy nieba, wody i biomów).
- [ ] **Rzeczy niesione wiatrem** (jak w GTA): liście, gazety, śmieci, kurz — efekt, nie obiekty gry; lista z włączaniem
  i wyłączaniem zależnie od środowiska (miasto, las, pustynia).
- [ ] **Wir pyłowy / piaskowy** (dust devil) przy tornadzie i pogodzie.
- [ ] **Kałuże po deszczu** z odbiciami; **odbicie trąby powietrznej** (lejek i wirująca chmura) w wodzie.
- **Opcje grafiki gier** (właściciel, 2026-12-04: każda gra spod projektu ma rozwinięte opcje optymalizacji jak Space,
  tylko te, które mają sens): katalog, laboratorium i tabela są (0.154.0–0.156.0), zostaje:
  - [ ] Pomiary w laboratorium opcji grafiki (właściciel, 2026-12-04: rozbudowa laboratorium, nie osobne): różne rzeczy
    grafiki do włączania i wyłączania, pomiary zapisywane w tabelce ze statystykami do porównywania; specjalne sceny do
    mierzenia konkretnych rzeczy albo mieszane, albo wczytanie własnej sceny.
- **Wydajność silnika** — podstawa zrobiona (`CHANGELOG.md`), zostaje:
  - [ ] Do rozważenia: fasady miasta (`city/bake.js`, ~2 s) i teren w wątku; dalsza kaskada odświeżana rzadziej
    wymagałaby zmiany w rysowaniu cieni Three.
- **Cienie** (właściciel, 2026-12-04): kaskady, miękki półcień, cień kontaktowy i przeświecanie są (0.153.0, 0.158.0), zostaje:
  - Laboratoria z własnym słońcem (budowle, przekształcenia, budynki, studio, stwory, jaskinie) — jeszcze jedna mapa
    cienia; przejście na `createSun` przy okazji zmian w nich.

## Świat jak w „Krainie wulkanu” — kolejność (właściciel, 2027-01-01)
„Kraina wulkanu” zostaje nieruszona (właściciel, 2027-01-01): bierzemy z niej sposoby, nie pliki. Laboratoria zostają osobne, a łączy je silnik.
- [x] **1. Kształt terenu**: ląd rzeźbiony przez rzeki, góry i pagórki (0.248.0; `js/envs/land/fluvial.js`, laboratorium lądu).
- [x] **2. Wspólny stan środowiska** w silniku, same dane: temperatura, wilgotność gruntu, grubość śniegu, wiatr, pora roku (0.249.0;
  `js/envs/conditions.js`, `docs/scene/conditions.md`). Odczytują go na razie rośliny i pojazdy; teren i woda — gdy pokażą śnieg i mokry grunt (punkt 5).
- [x] **3. Bieg potoków**, same dane, na każdym lądzie (0.250.0; `js/envs/land/streams.js`, `docs/labs/land.md` „Streams”).
- [ ] **4. Przejście na WebGPU** (niżej). Zrobione: spis i próba na minerałach (0.252.0), losowość w shaderach bez `sin()` (0.252.1), tłumacz GLSL, obraz kamery, scena bazowa (niebo, woda, ląd, cienie), edytor, gra i prawie wszystkie laboratoria (0.257.0). Zostało: strony z listy „Jeszcze przez WebGL”, pomiar na karcie i decyzja o przełączeniu (`docs/tools/webgpu.md`).
- [x] **5a. Mokra ziemia, kałuże, śnieg i zaspy** (0.262.0; `js/envs/land/cover.js`, `docs/scene/conditions.md` „Obraz”).
- [x] **5b. Woda w potokach, wodospady i rozlewiska** (0.265.0; `js/envs/land/streambed.js`, `js/envs/water/streamwater.js`, `docs/labs/land.md` „Water in the streams”).
- [x] **5c. Zegar dnia i roku** (właściciel, 2027-01-01; 0.266.0; `js/envs/conditions.js` `clock`, `docs/scene/conditions.md` „Zegar”).
- [x] **5d. Lawa i dym wulkanu** (0.271.0; `js/envs/land/lava-flow.js`, `eruption.js`, `js/render/effects/volcano/`, `docs/labs/land.md` „Volcano”).
- [ ] **5. Na WebGPU**: kafle i duży teren; gejzery, lawiny, osuwiska.
  Kafle — propozycja Claude'a do decyzji (2027-01-01): kafel liczony ze swojego miejsca i ziarna (bez powtórzeń), nad nim zgrubna mapa krainy z rzekami;
  obszar jak w Krainie (ok. 50 × 100 km, 1:1), punkt co 0,5–1 m przy graczu, dalej rzadziej.

## Przejście z WebGL na WebGPU (właściciel, 2026-12-30: do zrobienia, termin do ustalenia)
Duży zwrot (x): Three.js ma `WebGPURenderer`, ale nasze shadery są w GLSL i wchodzą w materiały przez `onBeforeCompile`, czego on nie obsługuje.
Kolejność (propozycja Claude'a, nic nie zaczęte):
- [x] **Spis shaderów** (0.252.0; `node tools/webgpu/shaders.mjs`, `docs/tools/webgpu.md`): własny GLSL ma 132 pliki, ok. 6200 linii — które (materiały z łatkami, efekty, niebo, woda, potok kamery) i który da się zapisać w TSL (węzły Three,
  działają na WebGPU i na WebGL2), a który wymaga WGSL. Najpierw decyzja „Wygląd jako osobna część silnika” (niżej), bo wyznacza, gdzie shadery mają leżeć.
- [x] **Próba na jednym laboratorium** (0.252.0: minerały, `tools/webgpu.html`): obraz ten sam; **szybkość do zmierzenia na prawdziwej karcie**. Wzór w repozytorium: „Skraj lasu” i „Kraina
  wulkanu” działają na WebGPU (osobne projekty z własnym Three.js).
- [ ] **Przeglądarki bez WebGPU**: `WebGPURenderer` przechodzi wtedy na WebGL2, więc shadery w TSL działają dalej, a obliczenia na karcie (compute) nie.
- [ ] **Dopiero potem reszta**, rodzina po rodzinie: materiały, światło i cienie, efekty, woda i niebo, potok kamery.
- [ ] **Kontrola jakości**: WebGPU da się sprawdzać bez karty graficznej (Chromium z `--use-webgpu-adapter=swiftshader`, 2027-01-01; `docs/guides/rendering.md`),
  ale wolno — zostaje dołożyć to do `tools/quality.mjs`.
- Zysk: obliczenia na karcie (cząstki, roślinność, ciecze), więcej obiektów bez obciążania procesora.

## Człowiek III (właściciel, 2027-01-02)

Realistyczny człowiek w laboratorium człowieka, `js/models/human/real.js`, opis `docs/labs/human.md`.

- [x] 1. Ciało, skóra, oczy i slipy ze szkieletem; stanie, chód, bieg i warstwy (0.267.0).
- [x] 2. Włosy, brwi, rzęsy, zarost i owłosienie z osobnych pasm, idące za ciałem (0.272.0).
- [x] 3. Mimika, mruganie, wodzenie wzrokiem i mówienie (te same nazwy min co w `face.js`) (0.273.0).
- [ ] 4. Lżejsza wersja do gry, wpis do edytora sceny i doktor modeli (doktor nie bada brył na kościach — najpierw „upieczenie” pozy jak w `tools/doctor/sources/workshop.js`).

## Do obgadania — tematy od właściciela (2026-11-21…26)
Listy pojęć do omówienia: co warto, gdzie (które laboratorium), ile kosztuje. ✔ — jest, ◐ — częściowo, ○ — brak.
- **Cienie i światło**: ✔ mapy cieni, ✔ kaskady cieni (CSM) i miękki półcień (PCSS, `js/render/shadows.js`), ✔ cienie kontaktowe, ✔ okluzja otoczenia
  (na ekranie: `js/render/screen-ao.js`; teren: widoczność nieba; MatKit: mapy AO), ◐ snopy światła (smuga reflektora
  `js/render/effects/light-beam.js`; brak snopów słońca), ○ GI (VXGI, SDF), ○ ray tracing, ○ mgła wolumetryczna (froxele), ○ profile IES.
- **Materiały**: ✔ przeświecanie liści i kartki (`js/render/translucency.js`), ◐ przeświecanie skóry i wosku, ◐ transmisja i refrakcja (woda, szkło),
  ○ kaustyka, ◐ paralaksa (fasady CityKit; w MatKit brak), ✔ filtrowanie anizotropowe, ◐ odbicia anizotropowe i iryzacja (SkinKit, robot; w MatKit
  brak), ✔ clearcoat, ◐ odbicia (mapa otoczenia z nieba, odbicia morza; brak SSR i sond odbić), ✔ triplanar (RockKit), ◐ kalkomanie (uszkodzenia),
  ✔ starzenie. Teksturowanie stochastyczne, paralaksa, anizotropia i iryzacja były w próbie „Materiał z klocków” (usunięta 2027-01-01 przez właściciela; ostatni commit z nią: f096540) — dostosować do nich laboratorium materiałów przy przejściu na WebGPU.
- **Atmosfera**: ◐ niebo (SkyKit: niebo z pogodą; rozpraszanie Rayleigha i Mie tylko w niebie dużych rakiet, `js/envs/space/earth/earth-sky.js`),
  ✔ ACES i bloom (potok kamery: także AgX, Hable).
- **Proceduralność**: ✔ szum gradientowy i fBm, ✔ Woronoj (kra, spękania MatKit, łuski SkinKit, pękanie DestructKit), ◐ zniekształcanie domeny
  (teren), ✔ erozja kropli (LandKit; brak termicznej), ○ marching cubes / dual contouring (prawdziwe jaskinie i nawisy), ○ WFC, ✔ wzrost roślin
  z reguł (PlantKit, GrowKit), ✔ SDF i raymarching (postacie SDF), ○ instancjonowanie na GPU z compute (WebGL2 nie ma compute — WebGPU), ◐ IK (nogi
  zwierząt), ○ dynamika drugiego rzędu, ○ aktywne ragdolle, ◐ stada (gołębie na rynku; brak ławic i rojów), ◐ animacja w shaderze (wiatr
  w roślinach; brak VAT).
- **Post-processing**: ✔ bloom, winieta, ziarno, aberracja chromatyczna, wyostrzanie, tonowanie, ✔ głębia ostrości (szybka w potoku kamery, dokładna
  w filmie), ◐ wygładzanie (MSAA, FXAA w części laboratoriów; brak SMAA, TAA, FSR), ○ LUT 3D, ○ kontury (Sobel).
- **Dźwięk**: ◐ filtry DSP i obwiednie (SfxKit), ○ synteza modalna (zderzenia z materiału i masy), ○ synteza granularna, ◐ modelowanie fizyczne
  (struna Karplus-Strong w MusicKit; brak falowodów), ◐ pogłos (splotowy w muzyce; brak akustyki przestrzeni z geometrii), ○ warstwowanie i przejścia
  muzyki adaptacyjnej, ○ łańcuchy Markowa i gramatyki muzyczne, ✔ synteza formantowa: głosy „gibberish” (VoiceKit) i polska mowa (SpeechKit),
  ✔ ruch ust z mowy (`js/scripts/lipsync.js`), ○ synteza dyfonowa, ○ modulacja głosu stanem postaci.
- **HLSL / GLSL**: GameLaboratory pisze shadery w GLSL (WebGL2); HLSL dotyczy DirectX — do omówienia,
  czy i jak (np. przy WebGPU: WGSL).
- **Wygląd jako osobna część silnika** (właściciel, 2026-12-29: do przemyślenia; propozycja Claude'a, nic nie zaczęte). Dziś na schemacie jest
  jedna ramka „Render”, a shadery są w kilkudziesięciu plikach, część w modelach. Propozycja: podział według tego, za co shader odpowiada —
  powierzchnia (materiały), światło (słońce, lampy, cienie, odbicia), efekty, natura (woda, niebo, mgła) — a model ma tylko kształt i nazwę
  materiału. Wyjątki (planety, czarna dziura) z własnym shaderem. Najpierw sam schemat, kod stopniowo.

  ```
  SCENA ─► WYGLĄD ─────────────────────────────► RENDER ─► WYGLĄD KAMERY ─► ekran
           ├ Powierzchnia: materiały z klocków
           ├ Światło: słońce, lampy, cienie, odbicia
           ├ Efekty: ogień, dym, wybuchy
           └ Natura: woda, niebo, mgła
  ```

  - Do rozstrzygnięcia (wątpliwość właściciela): czy laboratorium jest tylko podglądem tego, jak rzecz wygląda w grze, czy miejscem, z którego
    gra ją bierze.
  - **Materiał z klocków w silniku** (laboratorium testowe 0.2.0, na razie niepołączone): zapis pod nazwą jako zasób, wybór w scenie obok MatKit,
    potem modele rodzina po rodzinie.
  - Przeciw powtarzaniu się kafelka: duże, delikatne plamy na wierzchu, niezależne od kafelka (dodatek do klocka „Ukryj powtórzenia”).
- **Szwy kafelków w MatKit** (znalezione 2026-12-29, czeka na decyzję): stal szczotkowana (najmocniej), aluminium, miedź, tynk i śladowo papier —
  szum nie wraca do początku na brzegu kafelka; drewno naprawione w 0.221.2.

## Pomysły (właściciel, czekają na decyzję)
- [ ] **Trawa 3D na płaskim gruncie** (właściciel, 2026-12-19 — decyzja na potem): z bliska płaski grunt sceny bazowej
  to tekstura MatKit „Grass” ze zmiennością w położeniu świata (0.186.0); prawdziwe źdźbła 3D dałaby roślinność sceny
  (trawa z laboratorium roślin) — koszt wydajności przy każdym płaskim gruncie.
- [ ] **Analiza Babylon.js — co zoptymalizować i poprawić, żeby było profesjonalnie** (właściciel, 2026-12-19 — na potem):
  przejrzeć https://github.com/BabylonJS/Babylon.js (budowa silnika, renderowanie, wydajność, inspektor i narzędzia,
  materiały i potok obrazu, fizyka, ładowanie zasobów, testy, dokumentacja i API) i porównać z GameLaboratory; wynik —
  lista propozycji do decyzji właściciela (co możemy u siebie zoptymalizować, poprawić albo czym się zainspirować),
  bez wprowadzania zmian przed decyzją.
- [ ] **Renderowanie odcinków w GitHub Actions** (właściciel, 2026-12-25 — na potem): zadanie liczy klatki filmu ze studia,
  składa z dźwiękiem, kompresuje i zapisuje sam mały MP4 w `assets/films/` — duży plik nie trafia do historii repo.
  Punkt odniesienia: „Gołąb w studiu” (68 s, 960×540, bez karty graficznej) — około 6–7 s na klatkę na jednym rdzeniu,
  czyli około 3 godzin; klatki nie zależą od siebie, więc film można dzielić między równoległe zadania.
- [ ] **Ruch ust w oknie dialogowym UI gry** (właściciel, 2026-12-19 — na potem): postać w scenie mówi ustami — okno
  dialogowe (`js/gameui/`, głosy VoiceKit) podaje plan wypowiedzi (`say().plan`) skryptowi „ruch ust”
  (`js/scripts/lipsync.js`) przypiętemu do twarzy LifeKit tej postaci.
- [ ] **SpeechKit — co wziąć z historii syntezy mowy bez sieci neuronowych** (właściciel, 2026-12-18; 2026-12-19 — na potem). Nagrania, modele uczone na nagraniach i sieci (WaveNet, Tacotron)
  odpadają — zostają reguły:
  1. Liczby, daty, godziny i waluty z odmianą: „2 zł” → dwa złote, „5 zł” → pięć złotych, „1 zł” → jeden złoty; daty
     („18.12.2026” → osiemnastego grudnia dwa tysiące dwudziestego szóstego), godziny („17:44” → siedemnasta czterdzieści
     cztery), liczebniki porządkowe, procenty, jednostki (km, kg, °C), więcej skrótów (np., itd., ul., dr).
  2. Płynniejsze zbitki (sz, cz, szcz): głoski w zbitce krótsze, płynne przejście szumu, szum dopasowany do następnej
     samogłoski.
  3. Samogłoski nosowe: antyrezonans toru nosowego i nosowość narastająca w trakcie samogłoski („ę” jak [ɛw̃]).
  4. Intonacja z reguł fonetyki polskiej: pytanie, wyliczenie, akcent na wyróżnionym słowie.
- [ ] **Wspólny silnik brył sztywnych na lądzie** (właściciel, 2026-11-27): jeden świat brył zamiast dwóch połączonych,
  z powłokami deformacji jako bryłami miękkimi. Wyniki laboratoriów (przedmioty, maszyny złomowiska, przeładowarka,
  zniszczenie, deformacja) porównane przed i po.
  Etap 1 — przedmioty i odłamki (właściciel, 2026-12-20: na bazie `land/items.js`, „potem ulepszymy”) — zrobiony
  w 0.191.0: odłamki DestructKit to bryły wypukłe `addHull` (otoczka narożników `land/convex.js`, pełny tensor
  bezwładności); dawne `destruct/physics.js`, wątek `physics-worker.js` i łącznik `bodies-link.js` usunięte. Przedmioty
  bez zmian (sterty złomowiska `tools/junkyard-piles.mjs` — wynik identyczny co do bitu). Gruz między sobą się nie
  zderza (grupa `debris`, jak przedtem). Dalej: gruz na gruzie (koszt par — pomiar), przeguby `land/mech/rigid.js`,
  deformacja jako bryły miękkie; wątek fizyki — razem z maszynami, chwytakiem i pojazdem.
  Etap 2 (0.193.0, 2026-12-21): trwałe punkty styku — najwyżej 4 na parę, z cechą (który wierzchołek której bryły; bez
  obcinania ścian — wierzchołki wystarczyły), i warm starting z ograniczeniem impulsu startowego (1 m/s zmiany prędkości
  styku; bez niego puszka 13,5 g ściśnięta pod ciężkim wylatywała z 53 m/s). Wieża 10 skrzynek stoi (wcześniej się
  przewracała), sterty złomowiska uspokajają się szybciej. Przejść zostało 8 (4 też stabilne — do decyzji, gdy liczy się
  czas). Osobna korekta wnikania (split impulse) — jest (0.192.0).
  Gruz na gruzie (0.194.0, 2026-12-21): każdy z każdym — krok 179 ms zamiast 15 ms (kamienica, Node), za drogo.
  Właściciel: połączyć duże odłamki (A), cały gruz przy małej liczbie (B) i osobny wątek (C); A i B są — jako opcja
  świata zniszczeń `setDebris({ solidSize, solidMass, all })` / `opts.debris`, **domyślnie wyłączona** (właściciel:
  „opcja sceny, domyślnie wyłączone”). Pomiar (koszt na czynną bryłę, 3 ziarna): A (≥ 1,5 m albo ≥ 1000 kg) — blok
  z płyty +45 %, kamienica +30 %; B (N = 50) — +15 %; razem blok ok. 33 → 50 ms na klatkę. Do zrobienia: włącznik
  w sekcji „Fizyka” ustawień sceny (razem z resztą tej sekcji); C — osobny wątek fizyki razem z maszynami, chwytakiem
  i pojazdem (osobny etap).
  Ponowne pękanie odłamków przy mocnym uderzeniu (propozycja A) — jest (0.195.0): uderzenie o grunt; uderzenie odłamka
  o odłamek (przy włączonym gruzie na gruzie) — jeszcze nie.
  Sekcja „Fizyka” w ustawieniach sceny (właściciel, 2026-12-20: „zostawmy to na potem”; 2026-12-21: „na potem te
  cztery”): wybór dokładności, zgniatania (wygląd / fizyczna blacha), solvera mechanizmów z przegubami i gruzu na gruzie
  (wyłączony / duże — A / duże i cały przy małej liczbie — A+B; silnik: `setDebris`) — propozycja z rozmowy, do decyzji później.
  Wydajność (2026-12-04, 0.159.0): przedmioty mają już szukanie par po osi x i kontakty bez nowych obiektów (wynik
  identyczny); osobny wątek — razem z maszynami, chwytakiem i pojazdem (liczą się w tym samym kroku), przy tym silniku.
  Trzeci silnik (2026-12-18, z Tornado.io): bryły sztywne XPBD `land/mech/rigid.js` (Strandbeest, później Pascaline) — ma to,
  czego tamte nie mają: sworznie (przeguby), styk kapsuł, sprężyny w sworzniach i uchwyt punktu („ręka”).
- [ ] **Zapisane ustawienia laboratoriów przez `js/labs/shared/saved.js`** (właściciel, 2026-11-27): stopniowo, przy
  okazji zmian w danym laboratorium (stan 2026-12-04: mechanika, ulice, wnętrza, chemia, Pixel Studio, przedmioty
  bohatera, materiały budowlane, rośliny, skały, jaskinie, efekty · ląd; reszta — `loadJSON` / własne sprawdzanie).
- [ ] **Najczęstsze błędy AI** (właściciel, 2026-11-27): dokument w Pomocy (może w wiki) — błędy, które AI (Claude)
  popełnia najczęściej przy modelach i scenach, i które z nich rozwiązuje doktor modeli.
- [ ] **Laboratorium sztuki — tryb 3D**: obraz jako płaszczyzna 3D (mapa normalnych z wysokości farby, mapa szorstkości:
  werniks błyszczy, sucha farba matowa), obracanie obrazu i ruchome światło, nierówny barwnik w pociągnięciu (grubość,
  nasycenie, ziarno pigmentu), rama 3D (profil listwy, UV wzdłuż listwy) ze złoceniem (złoto płatkowe na czerwonym
  bolusie, wytarte krawędzie, patyna w zagłębieniach). Po scaleniu ze sceną — obraz w ramie na ścianę.
- [ ] **Laboratorium lądu — przełącznik „Okrągła”**: generator lądu na kuli (zastąpi drugie źródło lądu — z planety);
  wraca z nim skok (skreślony z punktu 6).
- [ ] **Widok mapy zawiniętej jako torus** (kształt, nie tylko topologia).
- [ ] **Laboratorium scenariusza** (właściciel, 2026-11-13): treści i dialogi podpinane pod postacie i narratora —
  sceny scenariusza, kwestie, wybory, warunki (stan gry, zdarzenia), teksty po angielsku i po polsku; dane jako zasób
  z nazwą, w scenie przypięte do obiektów (postać, narrator), w API dla AI.
- [ ] **Opisy statków i rzeczy w grze** (właściciel, 2026-11-13): opisy modeli i przedmiotów (nazwa, historia, dane)
  pisane przy laboratorium i podpinane pod prefabrykaty — do wiki, podpowiedzi i ekranów gry; może część
  laboratorium scenariusza.
- [ ] **Automatyczna wiki gry** (właściciel, 2026-11-14): wiki tworzona sama z tego, co jest w grze (scena,
  prefabrykaty, zasoby) — wszystkie modele, postacie, rośliny, pojazdy, efekty, drzewka; każda strona: nazwa, opis
  (z „Opisów statków i rzeczy”), miniatura renderowana z modelu, dane (wymiary, prędkość, środowisko, zachowania),
  kategoria, powiązania; łączy się z „Wiki w menu Pomoc” (wiki silnika) i z obrazami z laboratorium sztuki.
- [ ] **System statystyk i stanu gry** (właściciel, 2026-11-14, do przemyślenia): statystyki obiektów (np. HP postaci
  i przeciwników) i matematyka gry (wzory, modyfikatory — np. z drzewek i przedmiotów), połączone z zapisem stanu gry
  (statystyki, położenie obiektów i ich zmiany w czasie). Na schemacie silnika: moduły Rules i Save/Load. Pierwszy krok
  jest (0.136.0): reguły gry w scenie z liczbami gry (`vars`) — `docs/scene/rules.md`; dalej: zestawy reguł z zasobów,
  zmiany obiektów w czasie gry, role graczy. Zapis stanu gry jest (0.140.0): `docs/scene/save.md`.
- [ ] **Laboratorium animacji** (do rozważenia): chód ludzi i stworów jako zachowanie, animacje modeli.
- [ ] **Grawitacja statków w kosmosie** (propozycja do decyzji): statki w scenie przyciągane przez ciała niebieskie,
  jak orbity.

## Biologia i genetyka roślin (z `TODO.md` poligonu, przeniesione 2026-12-26)

Propozycje z rozmów, które właściciel kazał zapisać (2026-12-16). Laboratoria `labs/biology.html` i `labs/genetics.html`.

Nowe rośliny i części:
- **Grzyby** (pomysł właściciela, 2026-12-16). Najpierw research: grzybnia w glebie, owocniki (kapelusz, blaszki albo
  rurki, trzon), pora i warunki owocnikowania (wilgoć, temperatura), mikoryza z drzewami (np. z dębem i brzozą).
  Prawdopodobnie osobny model, jak rośliny zielne.
- Sosna: okółki gałęzi co rok.
- Żołędzie i inne owoce drzew.
- Korzenie.

Środowisko:
- Wiatr: kołysanie gałęzi i drganie liści.
- Las: kilka drzew w jednej siatce cienia (konkurencja o światło).
- Siedlisko: żyzność i woda w glebie.
- Uproszczone drzewa oglądane z daleka, żeby w grze dało się pokazać cały las (pamięć i rysowanie).

Przycinania dalej nie rozwijamy, ani w istniejących gatunkach, ani w nowych (właściciel, 2026-12-29).

Dopasowanie:
- Wierzba: węższa korona po 40 latach.
- Dzika róża: liczby basitonii i odnawiania pędów (`basal.lam`, `q`, `life`) z pomiarów, gdy się znajdą.
- Okno Drzewo dla roślin zielnych: pola modelu drzewa ich nie zmieniają. Wyszarzyć je albo dać własne ustawienia,
  np. liczbę pędów.

Genetyka:
- Krzyżowanie dwóch roślin: każdy gen losowo od jednego z rodziców (jest w scenie Genetyka; w laboratorium jest jedna roślina).
- Mutacja jednego genu (jest w scenie Genetyka).
- Galeria zapisanych DNA.
- Więcej genów: osobno barwy liścia jesienią i osobno wielkość liścia (dziś w genie liścia razem z kształtem).
- Grzyby jako gatunek w DNA, gdy powstaną (nowa litera w `CODE`, allele w `GENES`).

## Pełne połączenie laboratoriów — przekształcenie w silnik (właściciel, 2026-11-13)
Cel: każde laboratorium jest edytorem jednej części silnika, a jego wynik trafia do sceny (i do gier) jako prefabrykat
albo zasób z nazwą — bez osobnych światów w laboratoriach. Spis stanu (0.65.0):

- **Już połączone ze sceną:**
  - przez prefabrykaty (modele) — pojazdy: kosmos, woda, ląd; ciała niebieskie, moduły bazy, budowle, rośliny,
    jaskinie, życie (stwory), ludzie i broń, bryły z bloków (domyślne);
  - przez zasoby modelu (pole `asset` obiektu) — bryła z bloków (0.66.0);
  - przez zasoby z nazwą — morze (woda), ląd (ląd), pogoda i światło (wygląd), wygląd kamery (filtry), niebo kosmosu
    (ciała niebieskie), UI gry (UI gry), materiał (materiały), roślinność (rośliny, 0.94.0); układ planetarny (układy) i przedmioty bohatera jako modele (0.95.0).
  - przez zachowania (2026-12-02): trąba gracza z Tornado.io (0.141.0, `weather/tornado`, scena Tornado nad Warszawą),
    plac budowy z laboratorium materiałów budowlanych (0.142.0, `building/site` — budowanie w ▶ Graj), zgniecenia
    beczek jak blacha z trybu Deformation laboratorium przedmiotów (0.143.0).
- [ ] **Propozycje po 0.141–0.143 (do decyzji właściciela):**
  - szczegółowość obiektu sceny („zawsze wersja daleka”) — wieżowce Warszawy mają razem ok. 5,7 mln trójkątów
    (lekarz sceny: budżet 2 mln), wersja daleka prawie się nie włącza, bo próg rośnie z rozmiarem budynku (od 0.146.0
    prefabrykat może podać `lodMin` — dolny próg; wieżowcom potrzebny górny);
  - plac budowy: wybór cegły, deski, posadzki i koloru farby w grze (dziś domyślne z laboratorium); tynk i farba
    w zapisie gry;
  - zgniecenia: wgniecenia od uderzeń (rzut, upadek), opisy powłoki dla innych przedmiotów z blachy;
  - trąba gracza: kamienie do rzucania (w Tornado.io głazy z RockKit), pożary z `destruct/burn.js` i FireKit.
- [ ] **Materiały → modele i scena:** modele biorą materiały z MatKit (rodzina po rodzinie, doktor modeli, porównanie
  obrazów); w scenie i w API pole materiału obiektu (podmiana np. kadłuba na zardzewiałą stal). *(0.120.0: pierwsza
  rodzina — budowle; pole `materials` obiektu w scenie, w API i w oknie Właściwości edytora — `js/scene/materials.js`;
  kolejne rodziny — niżej, „Materiały”)*
- [ ] **Materiały ↔ sztuka:** powierzchnie 2D laboratorium sztuki z generatora MatKit (ten sam papier, drewno, metal
  w 2D i 3D).
- [ ] **Sztuka → scena:** obraz z laboratorium sztuki jako zasób (zrobione w 0.74.0: zasób `image`) i obiekt sceny (płaszczyzna z fakturą farby, rama 3D
  ze złoceniem — tryb 3D sztuki).
- [ ] **Rozległe jaskinie** (właściciel, 2026-11-14): jaskinia dzielona na kawałki liczone wokół gracza (dziś CaveKit liczy
  całą jaskinię naraz, do ok. 2,4 mln próbek — przy dużej jaskini oczka siatki rosną i ściany tracą szczegóły);
  wejście do jaskini wycięte w terenie lądu — połączenie lądu i podziemia.
- [ ] **Łączenie terenów zamiast osobnego laboratorium** (właściciel, 2026-11-14): połączenia w jednym generatorze
  (morze z ujściem rzeki, rzeka w górach) robi laboratorium lądu; między generatorami — operacje sceny:
  - obiekt **„wejście jaskini”**: postawiony na terenie lądu sam wycina otwór w zboczu i łączy się z jaskinią;
  - **reguły styków w lekarzu sceny** (uniwersalne, zgłasza i proponuje poprawkę): dziura albo szczelina między
    terenami (wejście jaskini nie dochodzi do powierzchni), uskok wysokości na styku, niezgodny poziom wody
    (jezioro w jaskini a morze obok), rzeka kończąca się w niczym, obiekt wiszący nad otworem albo wbity w ścianę
    jaskini, światło przeciekające tam, gdzie go nie powinno być (słońce w jaskini); później — wygląd z kilku ujęć
    (porównanie zrzutów).
- [ ] **Edytor stworów (creator), transformator (transform):** wynik jako prefabrykat sceny.
- [ ] **Postacie SDF i pixel art** (generator zombie, Kostnica SDF, SDF Walkers, Pixel Studio): postacie i sprite'y jako
  zasoby (np. dla gier 2D i HUD); laboratoria języka i obrazów — rozstrzygnąć, czy należą do silnika.

## Materiały (laboratorium materiałów, 0.63.0)
- [ ] Przenieść materiały modeli na MatKit stopniowo, rodzina po rodzinie (doktor modeli, porównanie obrazów):
  ✔ budowle (`js/models/structures/materials.js`, 0.120.0: duże powierzchnie z MatKit, UV w metrach
  `js/render/materials/metric-uv.js`), okręty (`js/render/sea/materials.js`, `js/models/ships-sea/materials.js`),
  pojazdy, statki kosmiczne; potem teren i powierzchnie 2D laboratorium sztuki.
- [ ] Złocenie ramy w 3D i faktura farby jako mapa nierówności — do trybu 3D laboratorium sztuki (w 2D jest: format
  „Gilded frame” ArtKit, relief farby w obrazie).

## Efekty
- [ ] **Dym i kurz w wodzie i na lądzie** (właściciel, 2026-11-13: na później; może być związane z pogodą i wiatrem):
  efekty, które w każdym środowisku zachowują się inaczej (w kosmosie bez grawitacji, na lądzie opadają i unosi je
  wiatr, w wodzie bąble idą w górę).

## Język
- [ ] **Laboratorium tłumaczenia:** tłumaczenie gry (teksty UI, dialogi, opisy) na języki; podstawowe: polski,
  angielski, ukraiński. Dwa rodzaje przekształcenia gry: LTR (od lewej do prawej) i RTL (od prawej do lewej —
  odwrócony układ UI, kierunek tekstu).
- [ ] **Przełącznik kierunku LTR / RTL dla graczy z zagranicy — w grach i laboratoriach** (właściciel, 2026-11-21: na
  końcu, gdy projekt przestanie się mocno zmieniać). Jedna wersja dla obu kierunków, bez osobnej wersji RTL: atrybut
  `dir="rtl"` na stronie (i na nakładce UI gry), przeglądarka odwraca układ, który jest pisany właściwościami logicznymi
  CSS (zasada w `CLAUDE.md`, „Wygląd (UI)”). Do zrobienia wtedy: wybór kierunku w Opcjach laboratoriów i w Opcjach UI gry
  (automatycznie z języka albo ręcznie), przejście starych arkuszy (`left`/`right` → odpowiedniki logiczne), miejsca, gdzie
  kierunek ma znaczenie (paski postępu, strzałki, suwaki, kolejność przycisków), sprawdzenie zrzutów w obu kierunkach.

## Modele — błędy znalezione przez doktora (po stronie gry, chyba że doktor nauczy się je naprawiać)
Stan po pełnym przeglądzie 2026-12-24 (doktor 1.21.0, 650 modeli); dziury i migotanie porównane z obrazem.

- [ ] Dziury: talerz anteny (haven) i półkula (scout) niewidoczne od środka; wieżowce Chłodna 51, Chmielna 69, Rondo ONZ 1, Złota 44 — wąskie szczeliny w elewacji i attyce.
- [ ] Migotanie zlicowanych ścian: hauler (ten sam materiał, prawie niewidoczne), `mech/brake-1`, prasa złomu (pasy i tłoczyska na płycie), wieżowce (Chłodna 51, Chmielna 69, Emilii Plater 49, Jerozolimskie 54, Złota 44), kilka styków linii akceleratora.
- [ ] Wiszące części: scribe (korona), constructor (lampa), scout (antena), skimmer (kabina), amfibia (głowica).
- [ ] Orzeł: działko 40 mm zasłonięte w części łuku.

- [ ] Doktor: „zfight” porównuje płaszczyzny liczone od początku układu, więc dwie prawie równoległe, zakrzywione warstwy oddalone o ponad milimetr mogą
  wyjść jako jedna (pierścień robota studyjnego). Poprawka: sprawdzić odległość warstw w miejscu, gdzie się nakładają; potem przejrzeć wzorzec wszystkich modeli.

## Grafika (do oceny)
- [ ] Mgławica w tle laboratorium ciał niebieskich ciemniejsza po przejściu na grafikę Battle.
- [ ] Poświaty silników statków słabsze niż wcześniej.

## Daltonizm (właściciel, 2026-12-14 — do zrobienia)
Sprawdzenie symulacją (protan, deutan, tritan; oba motywy): zielone „działa” i czerwony błąd oraz legenda wykresu klatek
— rozróżnialne; kolor nigdy nie jest jedyną informacją (obok kropki zawsze nazwa).
- [ ] **Kolory kategorii UI bezpieczne dla daltonistów:** zlewa się pomarańczowa rodzina — Pojazdy (akcent), Materiały
  i grafika, Efekty, Życie (deutan, protan; Pojazdy i Efekty blisko nawet dla zwykłego wzroku); Kosmos i Woksele (deutan);
  poświata grup Pojazdy i Teren. Zmiana 3–4 barw (`ui/style/tokens.css`, `--cat-…`, grupy) na zestaw bezpieczny (np. paleta
  Okabe-Ito) albo kształty lub ikonki przy kropkach.
- [ ] **Tryb dla daltonistów dla całej grafiki (poza UI):** ustawienie gracza (Grafika → Daltonizm: brak / protan / deutan /
  tritan, `js/core/settings.js`) i macierz korekcji kolorów na końcu potoku kamery (`js/render/sea/look.js`) — laboratoria
  i gra; ta sama macierz w efektach obrazu laboratoriów Space (`LabKit.imageEffects`); płótna 2D bez potoku (Pixel Studio,
  Kostnica) — filtr kolorów na canvasie; barwy znaczeń w skórkach UI gry (wróg, sojusznik, ostrzeżenie) do sprawdzenia.
- [ ] **Podgląd symulacji daltonizmu:** obraz tak, jak widzi go osoba z protanopią, deuteranopią albo tritanopią (ta sama
  warstwa w potoku kamery) — do sprawdzania nowych laboratoriów, modeli i UI.

## Edytor sceny i okna
- [ ] Zakładki zamiast okien jedno pod drugim (pomysł właściciela, 2026-11-05) — raczej dla innych rzeczy niż okna paneli bocznych, np. dolny panel z zakładkami: Konsola · (później) konsola API dla AI · oś czasu. Do ustalenia, czego dokładnie dotyczy. Stan (2026-11-27): konsola ma zakładki (Dziennik i własne strony, np. API w edytorze) i rodzaje wpisów jako zakładki z ikonami. Stan (2026-11-30): panele boczne mają zakładki, gdy po jednej stronie są 4 okna lub więcej (`ui/shell/windows.js`).

- [ ] **Na potem (właściciel, 2026-12-03):** warianty przedmiotów w prefabrykatach złomowiska — w grze przedmiot ma kilka
  wariantów wyglądu (`info.variants`, `build(lod, wariant)`), prefabrykat buduje tylko pierwszy (sterty sceny
  „Złomowisko”: `tools/junkyard-piles.mjs` zużywa liczbę losową wariantu, żeby układ był jak w grze).

## Do przeniesienia
- [ ] SDF Walkers, laboratorium języka i obrazów (z NeuroLabPA): przenieść na okna z opcjami (w tym okna standardowe) — dziś to przewijane strony (`pageFlow`) we własnym układzie (kolory już z tokenów — motywy Dzień i Noc).

- [ ] Z liminalspaces (gra FPS, repozytorium `liminalspaces`; właściciel, 2026-11-30: „na inny raz”) — nic jeszcze nie
  przeniesione; do wyboru: chodzik (`liminalspaces/js/story/walker.js`: bieg, skok, schodki, kucanie i czołganie, drabiny, kołysanie
  głowy) obok zachowania `walk`, silnik komórek ze strefami (biura, korytarze hotelowe, parkingi, hale z basenami —
  `liminalspaces/js/story/`, `liminalspaces/js/endless/`) jako generator wnętrz w laboratorium wnętrz, tekstury z jego generatora (`poolTile`,
  `blackTile`…) jako materiały MatKit, światło wypalone w kolorach wierzchołków.

## Do głębszej analizy (właściciel, 2026-11-30)
- [ ] **Na potem — do schematu silnika (właściciel, 2026-11-30, z przeglądu silników JS):**
  1. Kilka zachowań i komponentów na jednym obiekcie zamiast jednego (dziś: jedno pole `behavior`).
  2. ✔ Warstwa „Zasady” w stylu arkuszy zdarzeń GDevelop: warunek → akcja, jako dane sceny — reguły gry (0.136.0,
     `docs/scene/rules.md`).
  3. Import i eksport glTF w warstwie zasobów — wymiana modeli z Blenderem i innymi silnikami (dziś nie ma).
  4. ✔ Zapis i wczytanie stanu gry (save/load) jako osobny klocek — zapis stanu gry (0.140.0, `docs/scene/save.md`).
- [ ] Silniki gier w JavaScript z kolekcji GitHuba (https://github.com/collections/javascript-game-engines): czego się
  nauczyć i co dodać do schematu silnika (mapa silnika w Pomocy). Pierwszy przegląd: GDevelop — zasady jako arkusze
  zdarzeń warunek → akcja w danych (pod pkt „Zasady”, `docs/guides/lab-breakdown.md`); PlayCanvas i Babylon.js — kilka
  komponentów i skryptów na obiekcie, rejestr zasobów, glTF; taro i whs.js — silniki na Three.js (obiekty, komponenty,
  pętla); matter-js i planck.js — fizyka 2D (u nas 3D; do brył sztywnych raczej Rapier, jak w Złomowisku); Phaser,
  PixiJS i reszta — 2D (Pixi: ewentualnie gry 2D i HUD). Propozycje do schematu: kilka zachowań na obiekcie, warstwa
  zasad, import i eksport glTF, zapis i wczytanie stanu gry. Przed użyciem kodu — licencja projektu.
- [ ] **Z OpenGames** (https://github.com/daphne-capital/OpenGames, silnik MIT; zasoby mają osobną licencję — bez
  rozpowszechniania plików jako takich). Właściciel, 2026-12-14 — wszystkie trzy „na potem”:
  1. Paczka sceny do wydania (`tools/pack.mjs`) — eksport potrzebnych plików sceny do folderu albo repozytorium (do
     wyboru też zip, GitHub Pages, itch.io, aplikacja z przeglądarki); punkt wyjścia: `tools/sync-engine.mjs`
     z Satisfactoria Mechanica (kopiowanie po importach).
  2. Podgląd gry tekstem dla AI — stan gry w trakcie ▶ Graj (minimapa ASCII, położenia, ostatnie zdarzenia) obok
     `describe()` w `js/scene/api.js`; właściciel prosi najpierw o wyjaśnienie.
  3. `AGENTS.md` (zasady pracy czytane przez inne modele AI — Codex, Cursor, Gemini, GPT przy przeglądach — obok
     `CLAUDE.md`) i `llms.txt` na stronie (opis silnika dla modeli AI).
- [ ] **Tekstura zbiegająca się i rozciągnięta — naprawa (właściciel, 2026-12-14: najpierw wykrywanie — zrobione,
  doktor 1.16.0, `uvstretch` i `uvsmear`):** do wyboru po przeglądzie wyników — UV przeliczone w złych miejscach (w metrach
  albo rzutem), tekstura z trzech stron w shaderze na złych miejscach, albo poprawka generatora rodziny (np. `LatheGeometry`
  z v wzdłuż długości profilu). Wyniki: `uvstretch` 122 w 65 modelach, `uvsmear` 335 w 134.

## Z remanentu (listopad 2026, do decyzji)
- [ ] D6: wspólne pomocnicze `$()` / `el()` (np. nowy plik w `js/labkit/`).
- [ ] F3: dane głowy człowieka jako plik `.bin` (wczytywany asynchronicznie).
- [ ] Z dawnych przeglądów GPT (VEH-W03): czy preset „głębokość peryskopowa” ma dopasować głębokość do okrętu. Dziś wysokość głowicy peryskopu zależy
  od danych okrętu.
- [ ] Z dawnych przeglądów GPT (ART-04): sprawdzić na żywo kliknięcie mikroskopu w laboratorium sztuki przy przeskalowanym widoku.

## Pomysły na laboratoria przeniesione z TODO.md w Battle
- [ ] Pixel Studio: edytor i import palet, warstwy, zaznaczanie i przesuwanie, czas klatki, podgląd kafelka 3×3, normalne koron drzew, więcej obiektów 3D.
- [ ] Laboratorium lądu: skaliste brzegi (klify są dziś tylko przy płaskowyżach pustyni), porty i miasta, roślinność w samym laboratorium lądu (drzewa jako impostory — dziś roślinność na lądzie daje zasób „vegetation” z laboratorium roślin), pojazdy naziemne / swobodny spacer przy 100 % lądu, LOD terenu za dalekim gridem. (Rzeki, jeziora, fiordy, port i lód — są: akweny regionów.)
- [ ] **Laboratorium malowania** (właściciel, na później): schematy malowania i kamuflażu okrętów jako osobne dane (dazzle, Admiralty disruptive, szarość pokojowa, oznaczenia epoki).
- [ ] Orzeł: sprawdzić z rysunkiem profilu/zdjęciami; stan z maja 1940; wariant ORP Sęp; ślad peryskopu w laboratorium wody.
- [ ] Budowle: pomosty i pirsy, porty (dźwigi, magazyny), latarnie morskie; szczegóły platformy (zęby zębatki, oświetlenie pokładu, płomień testu odwiertu); budowle w doktorze modeli.
- [ ] Rośliny: martwe drewno, płynne przejście model↔impostor, jesienne impostory, rośliny w laboratorium lądu. (Paprocie, wrzos i trzcina — są, 0.105.0 i 0.150.0.)
- [ ] Środowisko: ławice mgły, bryzgi przy silnym wietrze; okna nieba i pogody w laboratorium wody.
- [ ] Właściciel wybiera poziom starzenia i wygląd (do materiałów i ustawień grafiki gier).
- [ ] Proceduralne zniszczenia na hitboxach transformatora: model uszkodzeń, rozprzestrzenianie, odłamki, ogień i dym.
- [ ] Transformator: instancjonowanie powtarzalnych okuć i scalone materiały stanowisk na LOD0 (~30 wywołań rysowania).
- [ ] Laboratorium wody: cienie okrętów na wodzie, widok pod wodą, interakcja z brzegiem; wybór wariantu morza przez właściciela.
- [ ] Błyskawica: sprawdzić położenia z rysunkiem profilu; konfiguracje 1941/1942 jako warianty.
- [ ] Doktor: test obrotu stanowisk, strefy podniesienia/podmuchu, nieużywane materiały.
- [ ] Więcej prawdziwych okrętów w laboratorium.
