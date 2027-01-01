# Kopiowanie z poligonu (Tornado.io)

Jak skopiować coś z poligonu (repozytorium `michalstankiewicz4-cell/Tornado.io`) do nas, dopasować do budowy silnika i sprawdzić, że nic się
nie zepsuło. Samo kopiowanie nie zmienia poligonu; skopiowane laboratoria kasuje się tam osobno, na prośbę właściciela.

**Stan (2026-12-29): wszystko skopiowane.** Ostatnie były laboratoria z 0.206.0–0.211.0 i pokazy (0.205.0); przebieg z datami i wersjami:
[`../history/poligon.md`](../history/poligon.md). Ta strona służy następnym kopiom.

**Kasowanie na poligonie.** 2026-12-26 właściciel kazał skasować laboratoria skopiowane do tego dnia, razem z częściami, których nic więcej tam nie
używa; ostatni commit poligonu z nimi: `5ed4bbd`. Od tej chwili mają jedną wersję, naszą. **Przed następnym kasowaniem:** raport narzędzia i dla
każdego kasowanego pliku rodzaj „takie same”, „nowsze u nas” albo „przerobione”; „zmienione na poligonie” i „po obu stronach” najpierw połączyć.
Dawną wersję porównuje się na klonie poligonu cofniętym do starego commita (`git checkout 5ed4bbd`), podanym narzędziu zamiast `../tornado.io`.

Stan plików daje narzędzie:

```
node tools/poligon.mjs ../tornado.io
```

Raport: pliki nowe na poligonie, zmienione tylko tam, zmienione po obu stronach (z próbą łączenia trzystronnego),
przerobione u nas. Opis narzędzia, rodzaje plików i zapis pochodzenia kopii (`tools/poligon/copies.json`):
`docs/tools/poligon.md`.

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
  - wpis w `ui/data/catalog.js` (kategoria, klucze ustawień) i w `ui/data/catalog-details.js` (opis, frazy z `phraseEn`, obrazek), wersja w `ui/data/versions.js`,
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

- **Pliki podzielone u nas na części** (na poligonie nadal w jednym pliku): PlantKit, SfxKit, SkinKit, a z kuźni i mechaniki — kęs (`land/forge/billet.js` →
  `billet/`), `labs/forge/forge.js` i Warsztat (`labs/mechanics/workshop/`). Zmianę z poligonu w takim pliku przenieść ręcznie do właściwej części.

## Decyzje właściciela (2026-12-18)

1. **Strandbeest i Pascaline to sceny edytora**, nie laboratoria, bo składają się z modeli. Modele do
   `js/models/mech/`, bryły sztywne i ich ruch jako zachowanie sceny (`js/scene/behaviors.js`), sceny do
   `js/scene/ready/scenes.js` i do `scenes` w katalogu (obrazek w `assets/scenes/`), jak „engine” i „workshop”.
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

## Czego nie kopiować

Kod gry Tornado.io (`js/game/`, `index.html`), pliki współpracy (`docs/gamelaboratory-fixes.md`,
`AI_COLLABORATION.md`) — lista pomijanych jest w `tools/poligon/copies.json` (`skip`).

## Po każdej pozycji

- Na poligonie wpis w `docs/gamelaboratory-fixes.md`, jeśli w jego kodzie coś poprawiliśmy.
- Dopisać pozycję w [`../history/poligon.md`](../history/poligon.md) (data, wersja GameLaboratory) i wypchnąć `tools/poligon/copies.json`
  z zapisanymi bazami (`--copy` i `--mark` robią to same).
