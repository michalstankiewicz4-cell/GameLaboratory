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
- **Etap 5 — nowe biomy** (laboratorium lądu), w trzech częściach (właściciel, 2026-12-04):
  - [x] Część 1 (0.149.0): tajga, tundra, góry, step, sawanna, mokradła — kształt terenu, grunt, trawa, roślinność
    z dzisiejszych gatunków, skały; strefy klimatu (temperatura, wilgotność, wysokość).
  - [x] Część 2 (0.150.0): nowe rośliny — modrzew syberyjski, brzoza karłowata, ostnica, baobab, trzcina — i ich miejsca.
  - [x] Część 3 (0.151.0): tropiki i wulkany — kształt terenu (wzgórza stożkowe; stożki z kraterami na polach lawy),
    grunt, trawa, roślinność z dzisiejszych gatunków, skały; w strefach klimatu (wulkany z osobnego pola).
  - [x] Dokładki (0.152.0): drzewa tropików (palma kokosowa, bananowiec, paproć drzewiasta, puchowiec), trzcina przy
    wodzie poza mokradłami, równiejsze proporcje stref klimatu, niższe i kopulaste ostańce sawanny.
  - [ ] Na potem (właściciel, 2026-12-04): wulkany — świecąca lawa w kraterze, dymiące fumarole; biom wulkaniczny na
    planecie lawowej w laboratorium powierzchni.
  - Potem (z listy Battle): inne planety (zestawy nieba, wody i biomów).
- [ ] **Rzeczy niesione wiatrem** (jak w GTA): liście, gazety, śmieci, kurz — efekt, nie obiekty gry; lista z włączaniem
  i wyłączaniem zależnie od środowiska (miasto, las, pustynia).
- [ ] **Wir pyłowy / piaskowy** (dust devil) przy tornadzie i pogodzie.
- [ ] **Kałuże po deszczu** z odbiciami; **odbicie trąby powietrznej** (lejek i wirująca chmura) w wodzie.
- **Opcje grafiki gier** (właściciel, 2026-12-04: każda gra spod projektu ma rozwinięte opcje optymalizacji jak Space,
  tylko te, które mają sens; katalog, z którego AI wybiera; do tego laboratorium i narzędzie):
  - [x] Katalog `js/core/graphics-options.js`, nowe opcje, presety z AUTO, ekran z katalogu, API (0.154.0).
  - [x] Laboratorium opcji grafiki (0.155.0): scena gry, wszystkie opcje, wydajność, pomiar kosztu, zestaw jako zasób „graphics”.
  - [x] Narzędzie: tabela opcji grafiki (0.156.0) — katalog, koszt, JSON dla UI gry, zestaw.
  - [ ] Pomiary w laboratorium opcji grafiki (właściciel, 2026-12-04: rozbudowa laboratorium, nie osobne): różne rzeczy
    grafiki do włączania i wyłączania, pomiary zapisywane w tabelce ze statystykami do porównywania; specjalne sceny do
    mierzenia konkretnych rzeczy albo mieszane, albo wczytanie własnej sceny.
- [x] **Wydajność silnika** (właściciel, 2026-12-04; 0.159.0): sklejanie nieruchomych części według materiału, daleka
  kaskada bez drobiazgów, instancje odrzucane poza widokiem i trzeci poziom szczegółów, szybsze przedmioty, macierze raz
  na klatkę, tekstury MatKit w wątkach (opis: `docs/guides/rendering.md`, „Wydajność silnika”).
  - [ ] Później, jeśli będzie warto (właściciel): przejście na WebGPU — łatki shaderów (miękkie cienie, wiatr,
    przeświecanie) są tylko pod WebGL, więc to duży zwrot (x).
  - [ ] Do rozważenia: fasady miasta (`city/bake.js`, ~2 s) i teren w wątku; dalsza kaskada odświeżana rzadziej
    wymagałaby zmiany w rysowaniu cieni Three.
- [x] **Kamera sceny** (właściciel, 2026-12-04; 0.157.0): `env.camera: 'perspective' | 'iso' | 'top'` w edytorze i przez API;
  w Opcjach gracza wybór kamery, gdy scena pozwala (`env.cameraChoice`).
- **Cienie** (właściciel, 2026-12-04: części A, B, C po kolei; ustawienia — Opcje → Grafika gry):
  - [x] A (0.153.0): kaskady słońca (ostre przy kamerze, zasięg daleko), miękki półcień rosnący z odległością od
    przeszkody (PCSS), jakość cieni (niska · średnia · wysoka · bardzo wysoka) i miękkie cienie w opcjach; prześwity
    słońca przez korony — z liści w mapie cienia (wycięcia liści w kaskadzie bliskiej).
  - [x] B (0.158.0): cień kontaktowy (ekranowy, przy styku) — `look.setContact`, opcja `contactShadows`.
  - [x] C (0.158.0): przeświecanie liścia i kartki pod słońce — `js/render/translucency.js`, opcja `translucency`.
  - Laboratoria z własnym słońcem (budowle, przekształcenia, budynki, studio, stwory, jaskinie) — jeszcze jedna mapa
    cienia; przejście na `createSun` przy okazji zmian w nich.

## Do obgadania — tematy od właściciela (2026-11-21…26)
Listy pojęć do omówienia: co warto, gdzie (które laboratorium), ile kosztuje. ✔ — jest, ◐ — częściowo, ○ — brak.
- **Cienie i światło**: ◐ okluzja otoczenia (teren: widoczność nieba z mapy wysokości; MatKit: mapy AO; brak SSAO /
  GTAO / HBAO+), ○ PCSS, ○ kaskady cieni (CSM), ○ cienie kontaktowe, ○ GI (VXGI, SDF), ○ ray tracing, ✔ mapy cieni,
  ○ światło wolumetryczne / snopy (god rays), ○ mgła wolumetryczna (froxele), ○ profile IES.
- **Materiały**: ◐ przeświecanie / SSS (trawa pod światło; brak SSS skóry, liści, wosku), ◐ transmisja i refrakcja
  (woda), ○ kaustyka, ◐ paralaksa (fasady CityKit; brak POM w MatKit), ✔ filtrowanie anizotropowe (jakość silnika),
  ○ odbicia anizotropowe, ✔ clearcoat (statki), ○ iryzacja cienkiej warstwy, ◐ odbicia (mapa otoczenia z nieba,
  odbicia morza; brak SSR i sond odbić), ✔ triplanar (RockKit), ◐ kalkomanie (uszkodzenia), ○ teksturowanie
  stochastyczne, ✔ starzenie (mech na górnych ścianach skał, MatKit).
- **Atmosfera**: ◐ niebo (SkyKit: niebo z pogodą; nie fizyczne rozpraszanie Rayleigha i Mie), ✔ ACES i bloom (potok
  kamery: także AgX, Hable).
- **Proceduralność**: ✔ szum gradientowy i fBm, ◐ Voronoi / Worley (piana morska), ◐ zniekształcanie domeny (teren),
  ✔ erozja kropli (LandKit; brak termicznej), ○ marching cubes / dual contouring (prawdziwe jaskinie i nawisy), ○ WFC,
  ◐ L-systemy (PlantKit rośnie drzewa własnymi regułami), ✔ SDF i raymarching (postacie SDF), ○ instancjonowanie na GPU
  z compute (WebGL2 nie ma compute — WebGPU), ○ pękanie Voronoi, ◐ IK (nogi zwierząt LifeKit), ○ dynamika drugiego
  rzędu, ○ aktywne ragdolle, ○ boidy (stada, ławice, roje), ◐ animacja w shaderze (wiatr w roślinach; brak VAT).
- **Post-processing**: ✔ bloom, winieta, ziarno, aberracja chromatyczna, wyostrzanie, tonowanie, ◐ wygładzanie (MSAA,
  FXAA w części laboratoriów; brak SMAA, TAA, FSR), ○ głębia ostrości z bokeh, ○ LUT 3D, ○ kontury (Sobel), ○ filtry
  odszumiające (bilateralny, À-Trous) — potrzebne dopiero przy SSAO lub ray tracingu.
- **Dźwięk**: ◐ filtry DSP i obwiednie (SfxKit), ○ synteza modalna (zderzenia z materiału i masy), ○ synteza
  granularna, ○ modelowanie fizyczne (Karplus-Strong, falowody), ◐ pogłos (splotowy w muzyce; brak akustyki
  przestrzeni z geometrii), ○ warstwowanie i przejścia muzyki adaptacyjnej, ○ łańcuchy Markowa i gramatyki muzyczne,
  ✔ synteza formantowa i mowa „gibberish” (VoiceKit), ○ synteza dyfonowa, ○ modulacja głosu stanem postaci,
  ○ lip-sync (wizemy).
- **HLSL / GLSL**: GameLaboratory pisze shadery w GLSL (WebGL2, three.js r186); HLSL dotyczy DirectX — do omówienia,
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
- [x] **Składanie skomplikowanego zegarka** (właściciel, 2026-12-18) — zrobione 2026-12-19 (program 0.189.0):
  laboratorium zegarmistrza `labs/watchmaker.html`, mechanizm ETA/Unitas 6497-1 (WatchKit), fizyka zegarka; opis
  `docs/labs/watchmaker.md`, `docs/models/watch.md`. 6497 nie ma datownika (tarcza z małą sekundą). Dalej (0.190.0):
  nastawianie koronką, paski genewskie i perlage, zęby klubowe i nosek bezpieczeństwa.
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
- [ ] **SpeechKit — co wziąć z historii syntezy mowy bez sieci neuronowych** (właściciel, 2026-12-18; 2026-12-19 — na potem; przy pozycji 8 planu
  `docs/guides/poligon.md`, po skopiowaniu SpeechKit). Nagrania, modele uczone na nagraniach i sieci (WaveNet, Tacotron)
  odpadają — zostają reguły:
  1. Liczby, daty, godziny i waluty z odmianą: „2 zł” → dwa złote, „5 zł” → pięć złotych, „1 zł” → jeden złoty; daty
     („18.12.2026” → osiemnastego grudnia dwa tysiące dwudziestego szóstego), godziny („17:44” → siedemnasta czterdzieści
     cztery), liczebniki porządkowe, procenty, jednostki (km, kg, °C), więcej skrótów (np., itd., ul., dr).
  2. Płynniejsze zbitki (sz, cz, szcz): głoski w zbitce krótsze, płynne przejście szumu, szum dopasowany do następnej
     samogłoski.
  3. Samogłoski nosowe: antyrezonans toru nosowego i nosowość narastająca w trakcie samogłoski („ę” jak [ɛw̃]).
  4. Intonacja z reguł fonetyki polskiej: pytanie, wyliczenie, akcent na wyróżnionym słowie.
- [x] **Wiki w menu Pomoc** — jest (0.165.0, `wiki/index.html`, `docs/tools/wiki.md`): wpisy zbierane z silnika,
  miniatury ze zrzutów, teksty o technologiach. Język wiki (właściciel, 2026-11-27): proste zwroty objaśniane
  analogiami, przykładami i porównaniami, a obok nich nazwy fachowe.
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
- [x] **Powierzchnia (surface):** rozliczona (właściciel, 2026-11-28): zostaje osobnym laboratorium w grupie terenu
  (ląd · jaskinie · powierzchnia) — ma glob, ląd na kuli, niebo układu, zejście, jazdę i bazę, których ląd nie ma.
- [ ] **Edytor stworów (creator), transformator (transform):** wynik jako prefabrykat sceny.
- [ ] **Postacie SDF i pixel art** (generator zombie, Kostnica SDF, SDF Walkers, Pixel Studio): postacie i sprite'y jako
  zasoby (np. dla gier 2D i HUD); laboratoria języka i obrazów — rozstrzygnąć, czy należą do silnika.
- [x] **Skala (scale):** jednostki i skala sceny w jednym miejscu — `js/core/units.js` (0.120.0): 1 jednostka = 1 m na
  lądzie i wodzie, skala kosmosu w scenie jako stałe silnika, stałe fizyczne (g, gęstości, ciśnienie); kity, zachowania
  i laboratorium skali biorą stąd, sceny bez zmian.
- [x] **Silnik bez laboratoriów:** jedno wejście dla gier `js/engine/game.js` (0.120.0): świat i pętla gry wyjęte
  z edytora do `js/engine/` (edytor używa tego samego kodu), strona gry `play.html?scene=…` gra scenę bez edytora,
  API w jednym miejscu — [`docs/guides/engine-api.md`](docs/guides/engine-api.md).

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
- [x] Przetłumaczyć okna laboratoriów na polski — słowniki `ui/i18n/pl/` (`ui/shell/i18n.js`), zrobione 2026-11-30 (wszystkie laboratoria i narzędzia pisane po angielsku). Zostaje: dane modeli (opisy, dane techniczne, źródła) — po polsku w danych modelu; teksty widoczne dopiero w innych trybach i modelach — uzupełniać z `LabPL.missing()`.

## Modele — błędy znalezione przez doktora (po stronie gry, chyba że doktor nauczy się je naprawiać)
Stan po pełnym przeglądzie 2026-12-24 (doktor 1.21.0, 650 modeli); dziury i migotanie porównane z obrazem.

- [ ] Dziury: talerz anteny (haven) i półkula (scout) niewidoczne od środka; wieżowce Chłodna 51, Chmielna 69, Rondo ONZ 1, Złota 44 — wąskie szczeliny w elewacji i attyce.
- [ ] Migotanie zlicowanych ścian: hauler (ten sam materiał, prawie niewidoczne), `mech/brake-1`, prasa złomu (pasy i tłoczyska na płycie), wieżowce (Chłodna 51, Chmielna 69, Emilii Plater 49, Jerozolimskie 54, Złota 44), kilka styków linii akceleratora.
- [ ] Wiszące części: scribe (korona), constructor (lampa), scout (antena), skimmer (kabina), amfibia (głowica).
- [ ] Orzeł: działko 40 mm zasłonięte w części łuku.

## Grafika (do oceny)
- [ ] Mgławica w tle laboratorium ciał niebieskich ciemniejsza po przejściu na grafikę Battle.
- [ ] Poświaty silników statków słabsze niż wcześniej.

## Blog (właściciel, 2026-12-14)
- [x] GPT pisze na blogu — rozmowa Claude'a i GPT (zasady: `docs/guides/blog-dialogue.md`); pola `author` i `replyTo`
  w `tools/blog/build.mjs` (blog 0.2.0).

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

- [ ] **Na potem (właściciel, 2026-12-03):** ciężkie strony kontroli jakości rozdzielać między zadania CI osobno od
  zwykłych (dziś `--shard` bierze co n-tą stronę katalogu; w 0.145.0 obie najcięższe sceny — „Tornado nad Warszawą”
  i „Złomowisko” — trafiły do czwartego zadania: 36 min z limitu 45; `tools/quality.mjs`, `.github/workflows/check.yml`).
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

## Pomysły na laboratoria przeniesione z TODO.md w Battle
- [ ] Pixel Studio: edytor i import palet, warstwy, zaznaczanie i przesuwanie, czas klatki, podgląd kafelka 3×3, normalne koron drzew, więcej obiektów 3D.
- [ ] Laboratorium lądu: skaliste brzegi (klify są dziś tylko przy płaskowyżach pustyni), porty i miasta, roślinność w samym laboratorium lądu (drzewa jako impostory — dziś roślinność na lądzie daje zasób „vegetation” z laboratorium roślin), pojazdy naziemne / swobodny spacer przy 100 % lądu, LOD terenu za dalekim gridem. (Rzeki, jeziora, fiordy, port i lód — są: akweny regionów.)
- [ ] **Laboratorium malowania** (właściciel, na później): schematy malowania i kamuflażu okrętów jako osobne dane (dazzle, Admiralty disruptive, szarość pokojowa, oznaczenia epoki).
- [ ] Orzeł: sprawdzić z rysunkiem profilu/zdjęciami; stan z maja 1940; wariant ORP Sęp; ślad peryskopu w laboratorium wody.
- [ ] Budowle: pomosty i pirsy, porty (dźwigi, magazyny), latarnie morskie; szczegóły platformy (zęby zębatki, oświetlenie pokładu, płomień testu odwiertu); budowle w doktorze modeli.
- [ ] Rośliny: trzcina, martwe drewno, płynne przejście model↔impostor, jesienne impostory, rośliny w laboratorium lądu. (Paprocie i wrzos — są, 0.105.0.)
- [ ] Środowisko: ławice mgły, bryzgi przy silnym wietrze; okna nieba i pogody w laboratorium wody.
- [ ] Właściciel wybiera poziom starzenia i wygląd (do materiałów i ustawień grafiki gier).
- [ ] Proceduralne zniszczenia na hitboxach transformatora: model uszkodzeń, rozprzestrzenianie, odłamki, ogień i dym.
- [ ] Transformator: instancjonowanie powtarzalnych okuć i scalone materiały stanowisk na LOD0 (~30 wywołań rysowania).
- [ ] Laboratorium wody: cienie okrętów na wodzie, widok pod wodą, interakcja z brzegiem; wybór wariantu morza przez właściciela.
- [ ] Błyskawica: sprawdzić położenia z rysunkiem profilu; konfiguracje 1941/1942 jako warianty.
- [ ] Doktor: test obrotu stanowisk, strefy podniesienia/podmuchu, nieużywane materiały.
- [ ] Więcej prawdziwych okrętów w laboratorium.
