# Kopiowanie z poligonu (Tornado.io)

Plan dla sesji pracującej w GameLaboratory: co z poligonu (repozytorium `michalstankiewicz4-cell/Tornado.io`) skopiować
do nas, w jakiej kolejności, jak dopasować do budowy silnika i jak sprawdzić, że nic się nie zepsuło. **Kopiujemy**
(właściciel, 2026-12-18): samo kopiowanie nie zmienia poligonu. Skopiowane laboratoria kasuje się tam osobno, na prośbę właściciela.

**2026-12-26 (właściciel):** skopiowane laboratoria — pozycje 2–10, a także mechanika, ulice, materiały budowlane, zniszczenia, deformacja
i minerały — są skasowane z poligonu, razem z częściami, których nic więcej tam nie używa. Zostały wspólne części (np. GrowKit,
DestructKit gry). Ostatni commit poligonu z nimi: `5ed4bbd`. Film „Łowcy burz” jest odtąd tutaj: `assets/films/lowcy-burz.mp4`.
Od tej chwili te laboratoria mają jedną wersję, naszą: poprawki i nowe pomysły robi się tutaj.

Sprawdzone po skasowaniu (0.204.3): z 311 skasowanych plików kod jest u nas taki sam albo nowszy. Brakowało tylko barwy napisów
na ciemnych nakładkach w trzech arkuszach. **Przed następnym kasowaniem** z poligonu: raport narzędzia i dla każdego kasowanego
pliku rodzaj „takie same”, „nowsze u nas” albo „przerobione”; „zmienione na poligonie” i „po obu stronach” najpierw połączyć.
Dawną wersję porównuje się na klonie poligonu cofniętym do starego commita (`git checkout 5ed4bbd`), podanym narzędziu zamiast `../tornado.io`.

Plan przeniesiony z `docs/do-przeniesienia.md` poligonu (2026-12-18), który teraz tylko tu odsyła. Stan plików nie jest
tu wypisany ręcznie, bo szybko się starzeje — daje go narzędzie:

```
node tools/poligon.mjs ../tornado.io
```

Raport: pliki nowe na poligonie, zmienione tylko tam, zmienione po obu stronach (z próbą łączenia trzystronnego),
przerobione u nas. Opis narzędzia, rodzaje plików i zapis pochodzenia kopii (`tools/poligon/copies.json`):
`docs/tools/poligon.md`.

Ostatnie duże kopiowanie: 2026-11-28…12-02 (GameLaboratory 0.119.0–0.143.3, poligon do 0.47, baza `de17473`). Potem
tylko agaty (laboratorium minerałów, 0.173.0, z poligonu `45180e0`).

## Zasady, żeby nic nie zepsuć

- **Wyniki bez zmian.** Laboratoria i sceny, których kopiowanie nie dotyczy, dają te same wyniki co przed nim.
  Kopiowane laboratorium daje te same liczby co na poligonie, sprawdzone na tych samych krokach (jak przy deformacji
  i zniszczeniach).
- **Pliki zmienione po obu stronach się łączy, nie nadpisuje:** `node tools/poligon.mjs ../tornado.io --merge <plik
  poligonu>` (baza z historii obu repozytoriów), konflikty rozwiązać ręcznie, sprawdzić, potem `--mark <plik>`.
  Plik zmieniony tylko na poligonie albo nowy — `--copy <plik>` (zapisuje bazę sam). Kopia pliku zmienionego u nas
  jest odmawiana.
- **Pliki nowsze u nas** (rodzaj „nowsze u nas” w raporcie, np. `matkit.js`, `look.js`, `plantkit.js`, `rockkit.js`):
  zostaje nasza wersja. Kopiowane laboratoria sprawdzić z nowszymi wersjami, bo API mogło się zmienić.
- **Dopasowanie do budowy GameLaboratory**, jak przy poprzednich kopiach:
  - scena: `js/core/stage.js` poligonu → `js/labs/shared/lab-stage.js` (scena bazowa z własnym rendererem);
  - zachowania: `js/behaviors/<x>/` → `js/behaviors/land/<x>/` (mapa ścieżek w `tools/poligon/copies.json` —
    nowa reguła dopisuje się tam);
  - zapis ustawień: klucze `tornado.<lab>.v1` → `gameLab.<lab>.v1`, przez `loadState` z `js/labs/shared/saved.js`;
  - liczby losowe: tylko z `js/core/rng.js`;
  - wpis w `ui/data/catalog.js` (kategoria, frazy z `phraseEn`, klucze ustawień), wersja w `ui/data/versions.js`,
    `node tools/sitemap.mjs`;
  - strony poligonu są po polsku: `<html lang="pl" data-own-pl>`, jak chemia i minerały;
  - okna standardowe (`data-std`): tylko te, które mają sens;
  - modele przez doktora: źródło w `tools/doctor/sources/<rodzina>.js`, wzorzec `node tools/doctor.mjs --update`;
  - API laboratorium (`…Api`): liczby skończone i w zakresie, klucze przez `Object.hasOwn`, zły argument — błąd
    z opisem.
- **Duże pliki dzielić na części** (jak MechKit i StreetKit), np. `chemistry.js` i `film-studio.js`. Wyniki te same.
- **Przed każdym wypchnięciem:** `node tools/quality.mjs --static`, doktor (`node tools/doctor.mjs`), składnia,
  `tools/paths.mjs --strict`.
- **Co jest lepsze na poligonie, może zmienić GameLaboratory** (właściciel, 2026-12-18): jeśli rozwiązanie z poligonu
  jest lepsze (dokładniejsza fizyka, szybsze rysowanie, prostsze API), wolno dopasować GameLaboratory do niego.
  Warunek: dotychczasowe wyniki innych laboratoriów i scen nie gorsze (sprawdzone przed i po) i wpis w `CHANGELOG.md`.
- **Jedna pozycja na raz**, każda z wpisem w `CHANGELOG.md`, wersją i opisem `docs/labs/<lab>.md` (opisy z poligonu
  można wziąć i poprawić ścieżki).

## Decyzje właściciela (2026-12-18)

1. **Strandbeest i Pascaline to sceny edytora**, nie laboratoria, bo składają się z modeli. Modele do
   `js/models/mech/`, bryły sztywne i ich ruch jako zachowanie sceny (`js/scene/behaviors.js`), sceny do
   `editor/js/scenes/scenes.js` i do `scenes` w katalogu (obrazek w `assets/scenes/`), jak „engine” i „workshop”.
2. **Mowa (SpeechKit) to tryb w laboratorium mowy** (`labs/sound-speech.html`), pierwszy. Dotychczasowe głosy zostają
   jako tryb „Głosy postaci” (dalej da się zapisywać zasób „voice”). **Nie usuwać VoiceKit** — używają go okno dialogowe
   UI gry (`js/gameui/sounds.js`), MusicKit (warstwy „voice” i „whispers”) i zasób sceny „voice” (`js/scene/assets.js`).
   VoiceKit to bełkot postaci z formantów, szept i mowa przeglądarki; SpeechKit to prawdziwa polska mowa.
3. **Film to nowe laboratorium: studio filmowe** (kamera filmowa jako jego część; player filmów jako narzędzie).
   Kategoria: nowa „Film” albo istniejąca — do ustalenia przy kopiowaniu. Ustalone (właściciel, 2026-12-19): nowa
   kategoria „Film”, kamera i studio jako dwa laboratoria w grupie Film (przełącznik na pasku), player w Narzędziach.
4. **Cięcie kamienia to nowa scena edytora.** **Geologia to nowa kategoria** (`geology` w `cats` katalogu, barwa
   `--cat-geology` w tokenach) z laboratorium minerałów i laboratorium skał; grupa skały · minerały zostaje, tylko w nowej
   kategorii (zmienia ustalenie z 2026-12-14 „grupa w kategorii Świat” — poprawić wtedy `CLAUDE.md`).
5. **Rośnięcie i przycinanie to nowe laboratorium w kategorii Świat** (biologia). **Zabawa z genetyką to nowa scena
   edytora** (2026-12-19 właściciel: i laboratorium genetyki, jak na poligonie — scena zostaje): rośliny z DNA w scenie (prefabrykat rośliny z polem `dna`, GrowKit jako model, liczenie w wątku).
6. **Ruch ust jako skrypt** (pomysł właściciela): LipsyncKit (`js/render/film/lipsync.js` poligonu, `mouthAt(plan, t)`)
   jako skrypt silnika `js/scripts/lipsync.js` (rodzaj: animacja, wpis w `registry.js` i w bibliotece panelu Skrypty),
   przypinany do każdej postaci w scenie — do twarzy LifeKit (`face.set('jawOpen' | 'mouthPucker' | 'mouthSmile', …)`,
   jak w `js/labs/film-camera/cast.js` poligonu). Kanał skryptu: bieżąca wypowiedź `{ plan, at }`; plan daje ten, kto
   mówi — VoiceKit `planBabble` albo SpeechKit (plan zgodny z LipsyncKit). Funkcja czasu, bez pamięci. Studio filmowe
   może potem używać tego samego skryptu zamiast własnego kodu w `cast.js`. Kopiować razem z pozycjami 1 (VoiceKit)
   i 8 (SpeechKit); opis w `docs/scripts/README.md`.
7. **Okno z ustami w laboratorium mowy** (pomysł właściciela, 2026-12-18): okno albo panel z ustami, które
   odzwierciedlają mowę — w laboratorium mowy (tryb SpeechKit i „Głosy postaci”), napędzane tym samym planem
   wypowiedzi co skrypt ruchu ust (decyzja 6). Przy pozycji 8.

## Kolejność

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

## Czego nie kopiować

Kod gry Tornado.io (`js/game/`, `index.html`), pliki współpracy (`docs/gamelaboratory-fixes.md`,
`AI_COLLABORATION.md`) — lista pomijanych jest w `tools/poligon/copies.json` (`skip`).

## Po każdej pozycji

- Na poligonie wpis w `docs/gamelaboratory-fixes.md`, jeśli w jego kodzie coś poprawiliśmy.
- Tu zaznaczyć pozycję jako zrobioną (data, wersja GameLaboratory) i wypchnąć `tools/poligon/copies.json` z zapisanymi
  bazami (`--copy` i `--mark` robią to same).
