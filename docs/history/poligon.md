# Kopiowanie z poligonu — co i kiedy skopiowano (2026-12-18 … 12-29)

Zapis z planu `docs/guides/poligon.md`, przeniesiony 2026-12-29: wszystkie pozycje są zrobione. Zasady i decyzje właściciela zostały w planie. Ścieżki
poligonu i nasze są z chwili kopiowania.

## Pozycje

Każda pozycja stoi po tym, czego potrzebuje. Pliki i ich stan — z raportu narzędzia.

### 1. Zmiany na poligonie w plikach z GameLaboratory (najpierw — inne pozycje ich potrzebują) — ✅ 2026-12-18, GameLaboratory 0.176.0

Zrobione: trąba, SfxKit, VoiceKit (u nas: dawna kolejność liczb losowych — głosy bez zmian), reguła `clashWith`, AtomKit.
Zmiany poligonu w UI — przy pozycjach, które ich potrzebują.

- `js/envs/sky/tornado.js` — kolor lejka nad lądem w sRGB, dół lejka przy gruncie (`uTop`). `--merge`; zobaczyć trąbę
  nad lądem i wodą w laboratorium wyglądu i w scenie „Tornado nad Warszawą”.
- `js/audio/sfx/sfxkit.js` — dźwięk `stonesaw` i `loopInto(ctx, out, d)` (dźwięk w podanym kontekście, np. do filmu).
  `--copy`; dopisać `stonesaw` do listy laboratorium efektów dźwiękowych, jeśli ją ma.
- `js/audio/voice/voicekit.js` — `planBabble(tekst, o)`: plan wypowiedzi wspólny dla głosu i ust. `--copy`.
  **Sprawdzić**, czy przy tym samym ziarnie głosy brzmią jak przedtem (laboratorium mowy, okno dialogowe UI gry);
  jeśli inaczej — zapytać właściciela.
- `tools/doctor/modeldoctor.js` — reguła `userData.clashWith = ['.j', 'crank']` (część może wchodzić tylko w modele
  o podanych końcówkach nazw). Przenieść **samą regułę** do `clash` w naszym doktorze, nie kopiować pliku; wzorzec bez
  zmian dla obecnych modeli.
- `js/models/atoms/` — nowe `elements-chem.js` (generator `tools/atoms/build-elements-chem.mjs`), `props.js`,
  `fluorescence.js`. Wynik generatora porównać z plikiem z poligonu.
- Poza tym raport pokazuje zmiany poligonu w UI (`ui/style/tokens.css`, `ui/shell/menubar.css`, `ui/data/keys.js`) —
  przejrzeć przy pozycjach, które ich potrzebują (np. kropka kategorii dźwięku).

### 2. Strandbeest (poligon 0.48) — scena edytora (decyzja 1) — ✅ 2026-12-18, GameLaboratory 0.177.0

Zrobione: scena „Strandbeest”, `js/scene/strandbeest.js`, opis `docs/scene/strandbeest.md`. Wiatr — z pogody sceny
(`stage.weatherWind`); suwaki poligonu (wiatr, kierunek, fale piasku) — przez pogodę sceny, obrót obiektu i teren.

- Bryły sztywne z przegubami XPBD `js/behaviors/mech/rigid.js` → `js/behaviors/land/mech/rigid.js` (sama matematyka),
  wiatr `strandbeest.js` obok, model `js/models/mech/linkage/`; strona laboratorium poligonu tylko jako wzór; opis do
  `docs/scene/`.
- Prefabrykat maszyny w scenie, ruch z wiatru i brył jako zachowanie sceny (wiatr z pogody sceny, jeśli się da);
  doktor `tools/doctor/sources/mech.js` (`clashWith` z pozycji 1); ruch tylko z sił i więzów.
- `rigid.js` to trzeci silnik brył obok przedmiotów i odłamków — skopiować osobno, bez łączenia; zapisać przy zadaniu
  „Wspólny silnik brył sztywnych na lądzie” w `TODO.md`, że przeguby są w `rigid.js`.
- Sprawdzenie: to samo przejście maszyny przy tym samym wietrze i ziarnie co na poligonie (`StrandbeestApi`, u nas przez
  API sceny `js/scene/api.js`); doktor czysty.

### 3. Pascaline (poligon 0.49) — scena edytora (decyzja 1) — ✅ 2026-12-18, GameLaboratory 0.178.0

Zrobione: scena „Pascaline”, `js/scene/pascaline.js`, opis `docs/scene/pascaline.md` (rysik myszą, Zero i pasek odejmowania
jako czynności).

- Model `js/models/mech/pascaline/`, maszyna w świecie brył `js/behaviors/mech/pascaline.js` → `land/mech/`.
- Wymaga `rigid.js` (pozycja 2) i `clashWith`. Ręka skryptowa i kręcenie kołami myszą jako zachowanie sceny.
- Sprawdzenie: testy z opisu poligonu (22/22 działań, 25 i 40 losowych dodawań z rzędu), doktor z `--scene`.

### 4. Laboratorium chemiczne: poligon 0.4 → 0.26 (największe) — ✅ 2026-12-18, GameLaboratory 0.179.0 (podział 0.179.1)

- Doszło: pierwiastki Li, Na, K, Ga, Hg; chemia z danych (`substances.js`: ΔfH, ΔfG, S°, Ksp; reakcje jako klasy);
  etanol, warstwy cieczy i zmydlanie; skraplanie; lampa UV; warunki pracowni (temperatura, ciśnienie, zamarzanie,
  termostat); mikroskop z pipetą, pokrój kryształów; elektrochemia, kolumna; meble pracowni; iskry i obraz termiczny;
  wydajność (szkło z półek jako instancje, scalone meble `js/render/merge-static.js`, cienie po zmianie, bąble w shaderze).
- Wymaga AtomKit z pozycji 1. Pliki zmienione u nas i tam (`chem.js`, `chemistry.js`, `rigs.js`, `distill.js`…) —
  `--merge`; reszta `--copy`; przy okazji podzielić `chemistry.js` na części.
- Zapis stanowiska (Sprzęt → Zapis) musi objąć nowe rzeczy (metale, warstwy, termostat); stare zapisy wczytują się bez
  błędu, brakujące pola — wartości domyślne (`loadState`).
- Sprawdzenie: przykładowe doświadczenia z poligonu dają te same liczby (temperatura, pH, masy, bilans masy); pasta do
  zębów dla słonia jak dotąd; doktor chemii czysty; wydajność nie gorsza (`LabPerf`).
- Stan: kopia i łączenie zrobione (laboratorium 0.5.0, zapis przez `cleanBench` z nowymi polami, półki sceny kategoriami);
  `chemistry.js` podzielony na 13 części w `js/labs/chemistry/` (0.5.1, kontekst `C` — `docs/labs/chemistry.md`).
  W `tools/poligon/copies.json` poligonowy `chemistry.js` jest odtąd przerobiony u nas (→ folder): jego dalsze zmiany
  narzędzie pokaże jako „przenieść ręcznie” — do części, w której jest zmieniony kod.

### 5. Tryb gry chemii (poligon 0.65 → 0.75) — ✅ 2026-12-18, GameLaboratory 0.180.0 (grupa Chemia; UI jako widżety UI gry)

Po podziale (pozycja 4): wywołanie `mountPlay({ … })` wraca do `chemistry.js` na końcu, nazwy z części brać z `C`
(np. `get selected() { return C.selected; }`, `pour: C.pour`).

`labs/chem-play.html` z nakładką `js/labs/chemistry/play.js`, `ui/pages/chem-play.css`, opis `docs/labs/chem-play.md`.
Wymaga pozycji 4. Grupa z laboratorium chemicznym (laboratorium · tryb gry)? — decyzja właściciela.

### 6. Laboratorium modeli sprzętu chemicznego (poligon 0.56, mikroskop szkolny 0.73) — ✅ 2026-12-18, GameLaboratory 0.181.0

`labs/chem-models.html`, `js/labs/chem-models/` (katalog `catalog.js` czyta też doktor), importuje `../building/lang.js`
(u nas `js/labs/building-materials/lang.js`). Doktor: katalog do `tools/doctor/sources/chem.js` (82 warianty). Wymaga
pozycji 4.

### 7. Cięcie kamienia (poligon 0.79 → 0.84) — scena edytora (decyzja 4) — ✅ 2026-12-18, GameLaboratory 0.182.0 (operator stoi przy pile; kategoria Geologia)

- Piła `js/models/workshop/stone-saw.js`, imadło `saw-vise.js`, dłonie z widoku pierwszej osoby
  `js/models/human/fps-hands.js`; strona poligonu tylko jako wzór.
- Wymaga SfxKit (`stonesaw`, pozycja 1); używa agatu (już jest), LiquidKit, `look.js` i MatKit (u nas nowsze —
  sprawdzić).
- Scena z graczem w pierwszej osobie (`humans/player`, `walk`), dłonie przy kamerze gracza, piła i imadło jako
  prefabrykaty, cięcie, woda i szlam jako zachowanie sceny, dźwięk przez `js/scene/sounds.js`. Przy okazji nowa
  kategoria Geologia (decyzja 4).
- Sprawdzenie: doktor `workshop/` i `human/`, przebieg cięcia jak na poligonie.
- Zrobione: właściciel wybrał gracza stojącego przy pile (bez `walk`) — prefabrykat `workshop/stone-cut` z dłońmi przy
  kamerze zachowania `stoneCut` (`firstPerson`); opis `docs/scene/stone-cut.md`.

### 8. Laboratorium mowy (SpeechKit, poligon 0.91) — ✅ 2026-12-19, GameLaboratory 0.187.0 (z decyzjami 6 i 7: skrypt ruchu ust, okno Usta)

`js/audio/speech/` → `js/audio/speech/`; strona poligonu `labs/speech.html` staje się **trybem** `labs/sound-speech.html`
(decyzja 2), opis do `docs/labs/sound-speech.md`. Okno z ustami odzwierciedlającymi mowę (decyzja 7) — z tego samego
planu wypowiedzi co skrypt ruchu ust (decyzja 6). Kod własny z opisów fonetyki — nie podmieniać na cudze syntezatory.
Przed studiem filmowym (studio mówi kwestie przez SpeechKit).
Po skopiowaniu — propozycje ulepszeń z `TODO.md` („SpeechKit — co wziąć z historii syntezy mowy…”).

### 9. Kamera filmowa, studio filmowe i player filmów (poligon 0.85 → 0.92) — ✅ 2026-12-19, GameLaboratory 0.188.0 (kategoria i grupa Film: kamera · studio; player w Narzędziach — właściciel, 2026-12-19)

- `js/render/film/` (12 plików), `js/labs/film-camera/` (`set.js`, `cast.js` wspólne), `js/labs/film-studio/`
  (`engine.js` wspólny z playerem), `tools/player.html`; opisy z poligonu.
- Wymaga SfxKit (`loopInto`), VoiceKit (`planBabble`), SpeechKit (pozycja 8) i `vendor/mp4-muxer/` (z licencją).
- Zasada filmu: wszystko w kadrze ustawiane z czasu, bez przyrostów z klatki na klatkę.
- Sprawdzenie: „Łowcy burz (cały film)” daje te same klatki co na poligonie (kilka klatek przy tym samym czasie)
  i zapisuje się do MP4.
- Miejsce: nowe laboratorium „Studio filmowe” (decyzja 3), kamera jako tryb albo okno studia, player w `tools/`.
- Zrobione: kamera `labs/film-camera.html` i studio `labs/film-studio.html` w grupie Film, player `tools/player.html`;
  scena laboratorium ze wspólnej sceny bazowej (`lab-stage.js` dostał `prepare(cam)` i `light`), płaski grunt sceny
  bazowej zamiast `js/world/ground.js`, usta ze skryptu „ruch ust” (`js/scripts/lipsync.js`), zapis `gameLab.filmCamera.…`,
  `gameLab.filmStudio.…`, `gameLab.player.…`, galeria IndexedDB „gamelab-films”; strony z własnym polskim i angielskim
  (`js/labs/film-camera/lang.js` — kity filmu bez zmian). Sprawdzone: ten sam film daje te same pozy kamery, auto i trąbę
  co na poligonie (9 chwil, różnica 0); obraz różni się sceną bazową. Nagranie MP4 (H.264 + Opus) z kamery i ze studia,
  film trafia do galerii playera.

### 10. Biologia (laboratorium, kategoria Świat) i genetyka (scena edytora) — GrowKit, poligon 0.93 → 0.106 — ✅ 2026-12-18, GameLaboratory 0.183.0 (pole obiektu `dna`, zachowanie „Wzrost”); laboratorium genetyczne — 0.185.0 (właściciel, 2026-12-19)

- GrowKit `js/models/plants/growkit/`, strony `labs/biology.html` i `labs/genetics.html` (jedna strona
  `js/labs/biology/biology.js` w dwóch trybach).
- Scena przez `lab-stage.js`; trawa i podłoże z `js/world/ground.js` poligonu → teren sceny bazowej; klucze
  `tornado.biology.v1`, `tornado.genetics.v1` → `gameLab.…`; wątek liczący (`grow-worker.js`) dozwolony.
- Zasady z poligonu: kształt z symulacji, nie poprawiany ręcznie; nowy gatunek nie zmienia wyniku dębu (ziarno 1:
  11,26 m, pierśnica 0,459 m po 40 latach, 142 543 metamery; przykład z ziarnem 7 identyczny); przycinanie tylko dąb
  i lagerstremia; liczby oznaczone [B] (z badań) i [P] (przyjęte).
- Genetyka jako scena (decyzja 5): prefabrykat rośliny z `dna` (np. `D---BDR-D`), model z GrowKit (`fromDNA` →
  `growTree` w wątku → `createTreeView`), wiek i pora roku z czasu sceny; okno Geny jako ustawienia obiektu albo zasób
  z nazwą. Laboratorium biologiczne dostaje tylko tryb gatunków naturalnych.
- Doktor: 50 modeli roślin i 4 rośliny z DNA → `tools/doctor/sources/plants.js`, wszystkie czyste.
- Sprawdzenie: liczby wzrostu jak wyżej, ten sam wygląd w kilku chwilach (`BiologyApi.at`), praca w wątku.
- Nasze laboratorium roślin (PlantKit) to inne modele (rośliny sceny nie rosną) — nie łączyć bez decyzji właściciela.

### 11. Pokazy w nowym oknie (`pokazy/`, `kraina-wulkanu/`) — ✅ 2026-12-28, GameLaboratory 0.205.0 (początek „wielkiej przeprowadzki”)

- Skopiowane całe foldery z poligonu `9857342` (commit samej kopii: `75565ae`), jako osobne projekty: własny wygląd i three.js zostają.
- Kategorie (właściciel, 2026-12-28): to, co otwiera się w nowym oknie — Pokazy i Poligon; to, co ma nasze UI — Poligon.
- Zmienione tylko: nazwy zapisów `tornado.…` → `gameLab.…`, adresy, `buduj.py` → `buduj.mjs`; bez skryptów `*.py` (reguła `repo/js-only`).

### 12. Zwierzęta i ich genetyka — ✅ 2026-12-28, GameLaboratory 0.206.0

- Dziesięć gatunków w czterech laboratoriach (właściciel: „niektóre labo można łączyć, np. rzekotka i żaba”): ptaki, gryzonie, gady, żaby.
  Genetyka zwierząt została osobno. Commit samej kopii: `5bc5778`.
- `animal-lab.js` prowadzi teraz listę gatunków i przełącza je w miejscu; opisy gatunków leżą w folderze laboratorium.
- Modele i ruch bez zmian: siatki i macierze dziesięciu gatunków są takie same jak na poligonie (porównane sumy kontrolne).

### 13. Dęby i gołębie — ✅ 2026-12-28, GameLaboratory 0.209.0

- Dąb z symulacji i gołąb miejski z danych mają własny renderer i scenę; zmienione tylko zapisy, strony i drobiazgi (progi w shaderach, gesty).
- Nasz dąb to nasze laboratorium biologiczne w trybie `data-mode="oak"` (wspólna scena bazowa), a nasz gołąb — wspólna strona zwierząt.
  Siatka drzewa `createTreeView(tree, { fine: true })` połączona z naszą; bez `fine` wynik jest taki jak wcześniej.
- `js/world/meadow.js` i `square.js` → `js/envs/land/scenery/`. Potok kamery dostał przejścia `setMid`; z poligonu zostaje do wzięcia
  bufor szablonu (`setStencil`), potrzebny dopiero silnikowi spalinowemu.

### 14. Rakiety i fajerwerki — ✅ 2026-12-29, GameLaboratory 0.210.0

- Dane projektów (`parts.js`, `vehicles.js`) są u nas w modelach (`js/models/rocket/`, `js/models/launch/`), fizyka je czyta. Rakieta modelarska
  jest zachowaniem lądu (`js/behaviors/land/rocket/`), duże rakiety — kosmosu (`js/behaviors/space/launch/`). Wyniki lotów bez zmian.
- Rakieta modelarska stoi na wspólnej scenie bazowej; duże rakiety i fajerwerki mają własny renderer i niebo z `js/envs/space/earth/`.
- Pula wątków `js/core/pool.js`, studio z lamp `js/labs/shared/studio-env.js` (potrzebne też silnikowi spalinowemu), dźwięki `rocketmotor`,
  `bigrocket` i `firework` w SfxKit. Napis na dużych rakietach: GAMELAB zamiast TORNADO.

### 15. Kuźnia, terrarium, silnik, losowość, blackjack i gra strategiczna — ✅ 2026-12-29, GameLaboratory 0.211.0

- Właściciel: „przenieśmy wszystko” — razem z grą strategiczną, wyjątkiem od zasady, że gier nie przenosimy.
- Silnik, losowość i blackjack stoją na `js/labs/shared/lab-stage.js` w trybie studia (`stage.studio()`: bez nieba, własna mapa otoczenia).
  Kuźnia i terrarium mają własne wnętrze i nasz potok kamery, gra strategiczna — własny renderer.
- Dane silnika (`js/models/engine/data.js`) są w modelach. Potok kamery dostał bufor szablonu (`setStencil`) do przekrojów.
- Przyciski bez klasy w oknach: `ui/pages/window-buttons.css`. Zostały na poligonie skrypty w Pythonie, które robią dane map.
