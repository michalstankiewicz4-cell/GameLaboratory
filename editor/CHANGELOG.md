# Edytor sceny — zmiany

Wersja: `ui/data/versions.js` (`editor/index.html`). `x.y.z` — y: nowa funkcja, z: poprawka. Krótki wpis także w głównym
`CHANGELOG.md`.

## 0.96.0 — 2027-01-02

- Nowy model: **Człowiek III** (Ludzie → Human III, `docs/labs/human.md`), z bliska z włosami i mimiką, z daleka w lżejszej wersji.
- Model może wskazać, co trzeba wczytać przed budową (`needs`, `js/scene/needs.js`); karta ładowania pokazuje to jako osobny etap.

## 0.95.0 — 2027-01-02

- Ląd zapisany w laboratorium lądu z **drobną rzeźbą** (także 51 i 102 km) ma ją w scenie i w ▶ Graj: w obrazie i pod kołami (`docs/labs/land.md`, „Fine relief”).

## 0.94.0 — 2027-01-02

- Ląd zapisany w laboratorium lądu z włączonym **wulkanem** ma w scenie i w ▶ Graj lawę, dym i parę (`docs/labs/land.md`, „Volcano”).

## 0.93.0 — 2027-01-02

- Pogoda z włączonym **zegarem** (laboratorium wyglądu, okno „Grunt i pora roku”) przesuwa w ▶ Graj godzinę i dzień roku: słońce wschodzi i zachodzi, zmieniają się pory roku.

## 0.92.0 — 2027-01-02

- Ląd zapisany w laboratorium lądu z włączoną **wodą w potokach** pokazuje ją w scenie i w ▶ Graj: koryta, wodospady i rozlewiska (`docs/labs/land.md`).

## 0.91.0 — 2027-01-01

- Scena z pogodą, która liczy stan środowiska (laboratorium wyglądu, okno „Grunt i pora roku”), pokazuje mokrą ziemię, kałuże, śnieg i zaspy (`docs/scene/conditions.md`).

## 0.90.7 — 2027-01-01

- Edytor i ▶ Graj mogą rysować przez WebGPU: `editor/index.html?renderer=webgpu`. Bez tego dopisku działają jak dotąd (`docs/tools/webgpu.md`).

## 0.90.6 — 2027-01-01

- Rozglądanie się myszą w grze (▶ Graj, `play.html`) nie przeskakuje już o kilkadziesiąt stopni: silnik bierze surowy ruch myszy, gdy przeglądarka go daje, i odrzuca pojedyncze fałszywe skoki, które zgłasza ona przy złapanym kursorze. Szybki obrót ręką działa jak dotąd.

## 0.90.5 — 2027-01-01

- Wyostrzanie obrazu kamery nie robi już czarnych punktów i kresek obok bardzo jasnych odblasków (brzegi szkliwionych kafelków pod lampą w scenie „Pokój z kafelkami”).

## 0.90.4 — 2027-01-01

- Pogoda sceny z laboratorium wyglądu może liczyć stan środowiska (temperatura, wilgotność, śnieg, pora roku): w ▶ Graj zmienia przyczepność kół, a na terenie kolor liści (`docs/scene/conditions.md`).

## 0.90.3 — 2027-01-01

- API sceny podzielone na części (`js/scene/api/`). Działanie bez zmian.

## 0.90.2 — 2027-01-01

- Three.js r188; bez nieużywanego kodu. Wygląd i działanie bez zmian.

## 0.90.1 — 2027-01-01

### Naprawione
- Kliknięcie na scenie należy do wskaźnika i lewego przycisku, który je zaczął; zapis gry sprawdzany przed podmianą. Szczegóły: główny `CHANGELOG.md`, program 0.242.0.

## 0.90.0 — 2026-12-30

### Dodane
- Prefabrykat „ChatGPT, robot studyjny” (druga postać prowadzącego). Gesty ogląda się w edytorze stworów. Szczegóły: główny
  `CHANGELOG.md`, program 0.222.0.

## 0.89.13 — 2026-12-29

### Zmienione
- Gotowe sceny są w silniku (`js/scene/ready/`), nie w folderze edytora: korzysta z nich też strona gry. W działaniu bez zmian. Szczegóły: główny
  `CHANGELOG.md`, program 0.221.3.

## 0.89.12 — 2026-12-29

### Naprawione
- Słoje drewna schodzą się na łączeniu kafelków. Szczegóły: główny `CHANGELOG.md`, program 0.221.2.

## 0.89.11 — 2026-12-29

### Naprawione
- Relief materiałów (cegła, blacha, drewno, grunt…) jest oświetlony z dobrej strony — był odwrócony w pionie. Szczegóły: główny `CHANGELOG.md`,
  program 0.221.1.

## 0.89.10 — 2026-12-29

### Naprawione
- Zmiana zapisuje się także wtedy, gdy jedno z okien zgłosi błąd, a próba reguł przywraca obie historie (cofnij i ponów).
- Zero stopni zostaje zerem, a pola podczas próby są zablokowane tak jak przed nią.
- Reguła z błędem w skutku jest pokazana z numerem i wyłączona. Szczegóły: główny `CHANGELOG.md`, program 0.216.2.

## 0.89.9 — 2026-12-28

### Naprawione
- Ostatnia zmiana zapisuje się także przy zamykaniu strony, a przy dwóch plikach wczytuje się wybrany później.
- Moduł bazy staje w miejscu kliknięcia i liczy skalę sąsiada, a panel skryptów pokazuje nową nazwę obiektu.
- Lekarz sceny przyjmuje podziemie bez jaskini. Szczegóły: główny `CHANGELOG.md`, program 0.204.15.

## 0.89.8 — 2026-12-28

### Naprawione
- UI gry w ▶ Graj: Esc zamyka rozmowę, drzewko w kilku oknach ma jeden budżet, a zapis gry pamięta go cały. Szczegóły: główny
  `CHANGELOG.md`, program 0.204.14.

## 0.89.7 — 2026-12-28

### Naprawione
- Plac budowy: zdjęta cegła zabiera swój tynk i farbę, tynk nad pozostałymi cegłami zostaje.
- Okna, konsola, motyw i karta ładowania: poprawki wspólne z laboratoriami. Szczegóły: główny `CHANGELOG.md`, program 0.204.13.

## 0.89.6 — 2026-12-28

### Naprawione
- ▶ Graj, samolot: → przechyla w prawo, E skręca w prawo także w locie. Grawitacja i powietrze są z planety sceny.
- Chodzenie: niski strop i wysoki próg terenu zatrzymują, lekkie wychylenie to wolniejszy krok.
- Rozbity statek kosmiczny nie odlatuje, a okręt w dryfie pokazuje prędkość. Szczegóły: główny `CHANGELOG.md`, program 0.204.12.

## 0.89.5 — 2026-12-28

### Naprawione
- ▶ Graj: okręty i łodzie czują fale w swoim miejscu, słabsze na płyciźnie i w osłoniętej wodzie, tak jak je widać.
- Zapis gry pamięta drzewa wyrwane przez trąbę gracza.
- Teren z górami na brzegu działa w każdym układzie wód, a wycinek planety ma jej dokładne wysokości. Szczegóły: główny `CHANGELOG.md`,
  program 0.204.11.

## 0.89.4 — 2026-12-28

### Naprawione
- Dodanie placu budowy nie kończy się już wyjątkiem w konsoli.
- Lekarz sceny zgłasza zapisane tła dźwiękowe z nieznanymi dźwiękami i dobrze liczy koszt modeli rysowanych instancjami.
- ▶ Graj: sterowanie stoi na pauzie, cyfry w dialogu nie ruszają gracza, limit klatek działa na każdym ekranie. Szczegóły: główny
  `CHANGELOG.md`, program 0.204.8.

## 0.89.3 — 2026-12-28

### Naprawione
- Podmiana modelu w panelu zdejmuje zachowanie, zasób, materiały i inne ustawienia, których nowy model nie obsługuje, i mówi o tym w linii stanu.
- Moduł bazy wybrany tuż przed zmianą sceny albo ▶ Graj nie pojawia się już w nowej scenie.
- Lekarz sceny po nieudanym badaniu nie zostawia poprawek z poprzedniego. Okno Reguły zmienia odwołania razem z nazwą reguły.
- Paczka samych odczytów z API nie kasuje Ponów. Szczegóły: główny `CHANGELOG.md`, program 0.204.7.

## 0.89.2 — 2026-12-26

### Naprawione
- Zniszczenia w ▶ Graj: szybkie przedmioty nie przelatują przez ściany, gruz spada na dno głębokich dolin, a rzeczy oparte o zabrany
  przedmiot spadają. Zapis gry pamięta pęknięcia ścian i gruz w chwytaku. Szczegóły: główny `CHANGELOG.md`, program 0.204.5.

## 0.89.1 — 2026-12-26

### Naprawione
- Reguła z nieczytelnym wyzwalaczem albo warunkiem jest wyłączona i oznaczona (`bad`), a lekarz sceny pokazuje błąd. Wcześniej
  działała bezwarunkowo. Szczegóły: główny `CHANGELOG.md`, program 0.204.4.

## 0.89.0 — 2026-12-25

### Dodane
- Rodzina modeli „Postacie”: robot-zegarmistrz. Szczegóły: główny `CHANGELOG.md`, program 0.202.0.

## 0.88.0 — 2026-12-24

### Dodane
- Rodzina modeli „Studio filmowe”: stół, fotele, ekran, neon, softbox, reflektor, kamery; całe studio w rodzinie Wnętrza.
  Szczegóły: główny `CHANGELOG.md`, program 0.201.0.

## 0.87.0 — 2026-12-21

### Zmienione
- ▶ Graj, scena „Tornado nad Warszawą”: odłamki budynków pękają ponownie. Szczegóły: główny `CHANGELOG.md`, program 0.195.0.

## 0.86.1 — 2026-12-20

### Poprawione
- Sterty sceny „Złomowisko” ułożone od nowa w świecie brył z osobną korektą wnikania (nic nie odlatuje przy układaniu).
  Szczegóły: główny `CHANGELOG.md`, program 0.192.0.

## 0.86.0 — 2026-12-20

### Nowe
- ▶ Graj: odłamki budynków z części i przedmioty złomowiska w jednym świecie brył — odłamki zderzają się z przedmiotami,
  maszynami i pojazdami (dawniej łącznik dwóch światów). Szczegóły: główny `CHANGELOG.md`, program 0.191.0.

## 0.85.1 — 2026-12-19

### Poprawione
- ▶ Graj po polsku: odczyty Strandbeesta (wiatr, wał, marsz), Pascaline (okienka, koła, rysik) i trąby gracza (wiatr,
  zjedzone, w wirze); czynności Pascaline — Zeruj, Pasek odejmowania. Szczegóły: główny `CHANGELOG.md`, program 0.188.1.

## 0.85.0 — 2026-12-18

### Nowe
- Geny rośliny z DNA: lista **Gatunek** (DNA gatunku naturalnego — dąb, brzoza, wierzba, róża, słonecznik…; „geny
  mieszane”, gdy zestaw nie jest żadnym gatunkiem), **🧬 Mutacja** i **Krzyżuj z** + **✕ Krzyżuj — nowa roślina**.
- ▶ Graj: klawisz 0 — dziesiąta czynność.
- Grunt sceny na lądzie bez terenu: trawa (MatKit). Szczegóły: główny `CHANGELOG.md`, program 0.184.0.

## 0.84.0 — 2026-12-18

### Nowe
- Gotowa scena **Genetyka** (`genetics`, z laboratorium genetycznego poligonu Tornado.io): cztery rośliny z jednego
  wspólnego DNA (dąb z liśćmi brzozy i kwiatami róży, róża z koszyczkami słonecznika, słonecznik z liśćmi brzozy
  i kwiatem tulipana, wierzba z kwiatami tulipana i kolcami).
- Model **Roślina z DNA** (`plants/dna`) i pole obiektu `dna`: geny w oknie Właściwości — nazwa rośliny, zapis
  literami (można wkleić), gen po genie z dawcami dozwolonymi przy pokroju, 🎲 Losuj geny; zmiana genu wyhodowuje nową
  roślinę (liczy się w wątku). API: `dna` w `add` i `set`.
- Zachowanie **Wzrost** (`dnaGrow`): w ▶ Graj roślina rośnie od nasiona rok po roku — czynności: wzrost, tempo,
  wiosna, lato, jesień, zima, od nasiona. Szczegóły: `docs/scene/genetics.md`, główny `CHANGELOG.md`, program 0.183.0.

## 0.83.1 — 2026-12-18

### Zmiany
- Scena **Cięcie kamienia**: czynności „Kamień nr … (następny)” i „Wielkość … cm (następna)” (klawisze 7 i 8; od nowa — 9,
  tempo — dziesiąte, bez klawisza). Szczegóły: główny `CHANGELOG.md`, program 0.182.1.

## 0.83.0 — 2026-12-18

### Nowe
- Gotowa scena **Cięcie kamienia** (`stoneCut`, z poligonu Tornado.io): kąt warsztatu z piłą do kamienia na mokro,
  widok z oczu operatora, który stoi przy pile. Prefabrykat `workshop/stone-cut` (rodzina Warsztat), zachowanie
  `stoneCut` — przebieg sam albo samemu (W / S, spacja), palcami albo w imadle, czynności 1–8; wygląd kamery
  „Stone-cutting workshop”. Dźwięk piły w miejscu tarczy. Szczegóły: `docs/scene/stone-cut.md`, główny `CHANGELOG.md`,
  program 0.182.0.
- Rodzina modeli **Warsztat** z ikoną (tarcza piły nad stołem) w palecie „Dodaj model”.

## 0.82.2 — 2026-12-18

### Poprawki
- Model **Stanowisko chemiczne** (`chem/setup`): butelki i wkraplacze na półkach kategoriami, jak w laboratorium chemicznym
  0.5.0 (więcej odczynników mieści się na stole); zasób stanowiska obejmuje nowe pola laboratorium. Szczegóły: główny
  `CHANGELOG.md`, program 0.179.0.

## 0.82.1 — 2026-12-18

### Poprawki
- Scena **Pascaline**: blat na czterech nogach — maszyna leży na stole (75 cm). Szczegóły: główny `CHANGELOG.md`, program 0.178.1.

## 0.82.0 — 2026-12-18

### Nowe
- Gotowa scena **Pascaline** (z Tornado.io): maszyna licząca Pascala na blacie — prefabrykat `mech/pascaline`, zachowanie
  `pascaline` (rysik myszą, Zero, pasek odejmowania). Szczegóły: główny `CHANGELOG.md`, program 0.178.0.

## 0.81.0 — 2026-12-18

### Nowe
- Gotowa scena **Strandbeest** (z Tornado.io): maszyna krocząca Jansena napędzana wiatrem pogody — prefabrykat
  `mech/strandbeest`, zachowanie `strandbeest` (bryły sztywne i sworznie). Szczegóły: główny `CHANGELOG.md`, program 0.177.0.

## 0.80.2 — 2026-12-12

### Poprawki
- Lekarz sceny: orbita wokół samego siebie, pominięte pomiary w oknie („w tym, co sprawdzono”), nowe ostrzeżenia
  reguł (`rule-time-range`, `rule-time-trigger`, `rule-object-ambiguous`); postawienie z obrotem — jeden krok cofania;
  okno Reguły nie przebudowuje się przy przesuwaniu; budowa sceny mówi o sukcesie dopiero po jej końcu; API: `atomic`
  z poleceniem na żywo odrzucane (`not-atomic`). Szczegóły: główny `CHANGELOG.md`, program 0.171.7.

## 0.80.1 — 2026-12-11

### Poprawki
- API sceny (konsola API, AI): liczby tylko jako liczby, jedno polecenie — jeden wariant (kod `conflict`), `effect`
  wymaga pól swojego rodzaju (hook `effectNeeds`), próba `dry` + `atomic` z błędem — `rolledBack` (szczegóły:
  główny `CHANGELOG.md`, program 0.171.4).

## 0.79.0 — 2026-12-07

### Nowe
- Pojazdy RoadKit w scenie mają wersję daleką (kopia modelu bez drobiazgów, uproszczona), która powtarza ruch części —
  także w trakcie gry (jazda, wywrót śmieciarki). Scena wysypiska: pięć śmieciarek z daleka to ok. 1/3 trójkątów.

## 0.78.1 — 2026-12-07

### Poprawki
- Panel Skrypty: biblioteka oddzielona, przygaszona i domyślnie zwinięta; bez fizyki konkretnego modelu.

## 0.78.0 — 2026-12-07

### Nowe
- Panel Skrypty na dole (przełącznik Konsola | API | Skrypty): skrypty zaznaczonego obiektu — animacje, światła,
  w grze także fizyka jego zachowania — z plikami, częściami i wartościami na żywo.

## 0.77.2 — 2026-12-07

### Poprawki
- „Wysypisko na skarpie”: śmieciarki po starcie gry nie przeskakują już w bok od nasypu (ładunek nie spada na ziemię).

## 0.77.1 — 2026-12-07

### Poprawki
- Budowanie wielu obiektów: tytuł karty ładowania z dwiema nazwami i „i N innych” zamiast listy wszystkich.

## 0.77.0 — 2026-12-07

### Nowe
- Gotowa scena „Wysypisko na skarpie”: nasyp z rampą i skarpą 3 m, pięć pełnych śmieciarek wywrotnych jadących po
  kolei (zachowanie „wysypisko”), kamera z boku skarpy.
- Prefabrykaty: Śmieciarka wywrotna 6×4 (Pojazdy drogowe, zachowanie „wywrotka”), Nasyp z rampą i skarpą (Budowle).
- Lekarz sceny: ładunek w skrzyni pojazdu nie jest zgłaszany jako zderzenie.

## 0.76.0 — 2026-12-05

### Nowe
- Gotowa scena „Laboratorium akceleratora”: podziemne laboratorium z monitorami kineskopowymi, tunel z linią wiązki,
  rurami i kablami, korytarz wykuty w skale; gracz w pierwszej osobie.
- Prefabrykaty: Laboratorium akceleratora (Wnętrza), Linia wiązki akceleratora i Monitor kineskopowy (Maszyny).

## 0.75.1 — 2026-12-04

### Poprawki
- Maszyna Warsztatu w scenie: uszkodzony zapis daje pusty stół z ostrzeżeniem (zamiast błędu budowy).
- UI gry: ścieżki `bind` bez kluczy prototypu (`__proto__`, `constructor`).

## 0.75.0 — 2026-12-04

### Zmiany
- Szybsze rysowanie sceny: nieruchome części modeli sklejone według materiału (mniej wywołań rysowania), daleka
  kaskada cienia bez drobiazgów, przedmioty z bardzo daleka uproszczone; wygląd i wskazywanie bez zmian.

## 0.74.0 — 2026-12-04

### Nowe
- Cień kontaktowy w widoku sceny i w ▶ Graj (przy styku przedmiotów z gruntem); w grze przełącznik w Opcje → Grafika.
- Liście i papier przepuszczają światło słońca (opcja gry „Światło przez liście i papier”).

## 0.73.0 — 2026-12-04

### Nowe
- Środowisko → **Kamera w grze**: perspektywa, izometryczna (rzut ortograficzny pod 35,26°) albo z góry; „Gracz może
  zmienić kamerę” — wybór w Opcje → Grafika → Widok gry. API: `env` z `camera` i `cameraChoice`.

## 0.72.0 — 2026-12-04

### Nowe
- ▶ Graj: rozwinięte Opcje → Grafika z katalogu opcji silnika — preset AUTO / MIN / NORMAL / MAX (AUTO zmienia stopień
  w czasie gry), rozdzielczość automatyczna z docelowymi klatkami i górną granicą, limit klatek, MSAA 0–8,
  wyostrzanie, filtrowanie, siła poświaty, efekty kamery i kosmosu; tylko opcje, które mają sens w scenie.
- API: `{ "cmd": "graphicsOptions" }` — katalog opcji i te, które pasują do sceny.

## 0.71.0 — 2026-12-04

### Nowe
- Cienie słońca w kaskadach (ostre przy kamerze, zasięg do 650 m) z miękkim półcieniem rosnącym z odległością od
  przeszkody; w ▶ Graj (Opcje → Grafika) jakość cieni w czterech stopniach i przełącznik miękkich cieni
  (`js/render/shadows.js`).

## 0.70.0 — 2026-12-03

### Nowe
- API: dziennik wywołań (`journal`) i odtwarzanie z porównaniem (`replay`, także na sucho); `add` z własnym `id`,
  `new` z `uid`. Zmiany w oknach trafiają do dziennika jako stan sceny przed następnym poleceniem.

## 0.69.2 — 2026-12-03

### Poprawki
- „Graj jako gra” przy nieudanym zapisie sceny w pamięci przeglądarki: komunikat zamiast otwierania poprzedniej sceny.
- „Nowa scena” (i polecenie API `new`) daje scenie identyfikator `uid` — osobne zapisy gry scen o tej samej nazwie.

## 0.69.1 — 2026-12-03

### Poprawki
- Scena „Złomowisko” lżejsza: przedmioty rysowane instancjami (`js/engine/instancing.js`) i z wersją daleką od 14 m —
  wywołania rysowania wg lekarza sceny 202 zamiast 2113.
- `window.__editor.store` (testy).

## 0.69.0 — 2026-12-02

### Nowe
- Gotowa scena „Złomowisko” (z gry Trash): plac z maszynami, punkt skupu, przeładowarka, gracz pieszo i 360 przedmiotów
  w stertach ułożonych fizyką (`editor/js/scenes/junkyard.js`).

### Poprawki
- Lekarz sceny: sterty luźnych przedmiotów i modele z częściami (ogrodzenie, platforma) bez fałszywych zgłoszeń
  „wchodzi w” i „wisi nad gruntem”.

## 0.68.0 — 2026-12-02

### Nowe
- API: błędy ze stałym kodem i polem; paczka `{ "commands": [ … ], "dry": true }` — próba na sucho (scena, widok
  i historia bez zmian; wynik: co by się zmieniło i co powie lekarz sceny); `"atomic": true` — wszystko albo nic.
- Magazyn sceny: `trial(fn)` i `atomic(fn)`.

### Poprawki
- Wybór i stawianie modułu kończą gest także po utracie przechwycenia wskaźnika (wspólny `js/core/gesture.js`).
- Zasoby gotowej sceny, których przeglądarka nie zapisała, są wymienione w konsoli.

## 0.67.2 — 2026-12-02

### Poprawki
- Gizmo skali zmienia skalę obiektu jednakowo we wszystkich osiach (scena ma jedną skalę obiektu).
- Scena z nowszej wersji, z nieznaną powierzchnią albo powtórzonym id jest wykrywana przy wczytaniu (doktor sceny:
  `unknown-surface`, `duplicate-id`); reguły mają niepowtarzalne nazwy.
- ▶ Graj: błąd zachowania, reguły albo UI gry nie zatrzymuje rysowania sceny (błąd raz w konsoli); błąd słuchacza
  zdarzenia nie odcina pozostałych.

## 0.67.1 — 2026-12-02

### Poprawki
- Wybór kliknięciem i stawianie modułu (placer) nie zadziałają po przerwanym geście (`pointercancel`).

## 0.67.0 — 2026-12-02

### Nowe
- Gotowa scena **Tornado nad Warszawą** (lista Sceny…, zastępuje „Tornado z miastem”): gracz jest trąbą (obiekt
  `weather/tornado`, zachowanie `tornado` — rośnie od zjadania, nosi i rzuca, kruszy domy i wieżowce); na liście
  prefabrykatów nowa rodzina **Pogoda** (trąba gracza).

## 0.66.0 — 2026-12-02

### Nowe
- Okno Reguły: sekcja **Zapis gry** — sloty gracza (0–9), zapis automatyczny (przy pauzie, przy zapisie z reguły, co n s)
  i klawisze F5 / F9; skutek reguły **zapis (punkt kontrolny)**. W ▶ Graj zapis i wczytanie działają jak na stronie gry
  (te same sloty sceny); API: `save`, `restore`, `saves`, `saveSettings` (`docs/scene/save.md`).

## 0.65.0 — 2026-12-02

### Nowe
- Okno Reguły: skutek **następna scena** (lista gotowych scen i liczby gry przeniesione dalej, np. `score`). W ▶ Graj
  edytor zatrzymuje grę i mówi, dokąd reguła prowadzi; na stronie gry scena otwiera się i gra trwa.

## 0.64.0 — 2026-12-02

### Nowe
- Okno **Reguły** (przycisk **Reguły** na pasku): reguły gry sceny — liczby gry i które widzi gracz (HUD), koniec gry
  (gra stoi albo scena żyje dalej), lista reguł gdy → jeśli → wtedy z listami do wyboru (obiekty sceny, sygnały ich
  zachowań, liczby, reguły), raz / wyłączona na start, kolejność, gotowe wzory (limit czasu, punkty za akcję, dotrzyj
  do obiektu, pusta reguła), JSON do podglądu i wklejenia. Zmiany przez API (`rules`) — Cofnij działa. Opis:
  `docs/scene/rules.md`.
- ▶ Graj z regułami: liczby z HUD w linii stanu, ekran końca (wygrana / przegrana) z przyciskami „Zagraj jeszcze raz”,
  „Stop” i — gdy scena żyje dalej — „Graj dalej”; w dzienniku konsoli zdarzenia `signal`, `rule`, `var`, `win`, `lose`.

## 0.63.0 — 2026-11-30

### Nowe
- Gotowa scena **Warsztat** (Sceny…, menu SCENY, karta na stronie startowej): trzy stoły z maszynami z Warsztatu
  laboratorium mechaniki — silnik z obwodem, pompa wody z dyszą nad wiadrem, laser i LED z soczewką, lustrem
  i pryzmatem. W ▶ Graj działają jak w Warsztacie: myszą wyłączniki, przyciski i zawory, klawisz 1 „Uruchom”.
  Maszyny przychodzą ze sceną jako zasoby `machine` (zapisane przy wczytaniu, gdy ich nie ma).

## 0.62.0 — 2026-11-30

### Nowe
- Gotowa scena **Pokój z kafelkami i wodą** (Sceny…): pokój z glazury, woda na podłodze, gracz w pierwszej osobie
  (▶ Graj — W A S D, mysz rozgląda się).
- Środowisko, Jaskinia: **Bez jaskini (wnętrze)** — podziemie bez terenu jaskini (`env.cave: "none"`); rodzina modeli
  **Wnętrza** (ikona ściany z kafli) i gracz w rodzinie Ludzie.

## 0.61.0 — 2026-11-30

### Nowe
- Przycisk **Graj jako gra** na pasku: scena zapisana w przeglądarce otwiera się na stronie gry `play.html?saved`
  (silnik bez edytora) w nowej karcie.
- Okno Właściwości: **Materiały modelu (MatKit)** — dla każdego gniazda modelu (np. kadłub, nogi platformy) gotowy
  materiał MatKit, zasób z laboratorium materiałów albo materiał modelu (pole `materials` obiektu; budowle — pierwsza
  rodzina). API: `set` z `materials`, polecenie `materials`.

### Zmienione
- Świat 3D i gra przeniesione do silnika `js/engine/` (było `editor/js/world/world.js`, `editor/js/play/`); teksty linii
  stanu gry w `js/engine/i18n.js`.

## 0.60.4 — 2026-11-28

### Poprawione
- Telefon w pionie: pasek menu mieści się (logo, skrócona nazwa, ikony; wersje w menu Pomoc), pasek narzędzi przewija
  się w bok.

## 0.60.3 — 2026-11-28

### Poprawione
- Telefon w pionie: scena na górze na całą szerokość, okna w szufladzie na dole (zakładki, ▴ / ▾) — wcześniej panele
  zasłaniały scenę w całości.

## 0.60.2 — 2026-11-28

### Zmienione
- Pasek menu: Pomoc, wygląd i język jako okrągłe ikony na prawym końcu, jak na stronie startowej (język przeniesiony
  z OPCJE).

## 0.60.1 — 2026-11-28

### Zmienione
- Układ silnika (`mech/machine`) z poprawkami i nowymi częściami z laboratorium mechaniki: łożyska w ściankach i deklach,
  śruby mocujące, korba → suwak z listwą → zębnik na śrubie kulowej → nakrętka; w ▶ Graj fizyka luźnych części i sił
  w łożyskach (jak w trybie Fizyka laboratorium).

## 0.60.0 — 2026-11-27

### Dodane
- Adres `?scene=<id>` otwiera edytor z gotową sceną (menu SCENY na pasku menu, karty scen na stronie startowej);
  potem znika z adresu.
- Motyw Dzień / Noc (wspólny dla wszystkich stron, OPCJE → Wygląd).

## 0.59.1 — 2026-11-27

### Dodane
- ▶ Graj: odłamki budynków z części i przedmioty złomowiska w jednej scenie zderzają się
  (`js/behaviors/land/bodies-link.js`).

## 0.59.0 — 2026-11-27

### Dodane
- Scena **Układ silnika** (lista Sceny…): maszyna z laboratorium mechaniki z instalacją elektryczną i regulatorem;
  w ▶ Graj fizyka i obwód, obsługa myszą na modelach (wyłączniki, przyciski, przełącznik, pokrętła; kursor nad
  urządzeniem). Rodzina modeli **Maszyny** z ikoną.

### Poprawione
- Po wczytaniu gotowej sceny i otwarciu pliku kadr obejmuje modele po ich zbudowaniu (wcześniej przed budową — z daleka).

## 0.58.0 — 2026-11-27

### Dodane
- Scena **Tornado z miastem** (lista Sceny…): skrzyżowanie i ulice, dziewięć domów z części, burza z tornadem (zasób
  pogody dołączony do sceny). W ▶ Graj tornado idzie z zachodu przez miasto, budynki pękają tak, jak są zbudowane.
- Rodziny modeli **Budynki z części (zniszczenie)** (domy HouseKit, budynki Warszawy z części) z zachowaniem
  **Zniszczenie** i **Ulice** (ulica miejska, aleja, droga wiejska, skrzyżowania) — z ikonami na liście.
- ▶ Graj i Stop zaczynają tornado z pogody sceny od miejsca startu.

## 0.57.0 — 2026-11-27

### Dodane
- **Sceny…** na pasku narzędzi: gotowe sceny (`editor/js/scenes/`), wybór wczytuje scenę jak plik (zastępuje obecną,
  można cofnąć). Pierwsza: **Port (testowa)** — ta sama scena, którą edytor tworzy przy pustej pamięci przeglądarki
  (teraz z `editor/js/scenes/harbour.js`). Kolejne (tornado z miastem, układ silnika) dojdą z ich modelami.

## 0.56.0 — 2026-11-26

### Dodane
- Rośliny: 12 nowych gatunków w rodzinie Rośliny (krzewy, krzewinki, paproć, kosodrzewina, krzewy pustynne, kaktusy)
  i w roślinności na terenie (runo w lasach, żywopłoty, krzewy pustyni, saguaro na stokach).

## 0.55.0 — 2026-11-26

### Dodane
- Środowisko → **Skały**: głazy i piarg z laboratorium skał (zasób „rocks”) na terenie lądu, według biomów
  i nachylenia; `{ "cmd": "env", "rocks": name }`.

## 0.54.0 — 2026-11-21

### Dodane
- Rodzina modeli **Skały** (RockKit, laboratorium skał): granit, wapień, piaskowiec, bazalt; skała zapisana w
  laboratorium skał (zasób „rock”) w polu `asset`.

## 0.53.0 — 2026-11-21

### Zmienione
- Teren: rumosz, błoto na brzegach, piasek z bliska; ściółka pod lasami roślinności sceny (trawa na niej rzednie);
  lasy nie urywają się już na brzegach kafelków.

## 0.52.0 — 2026-11-21

### Zmienione
- Teren lądu: rzeźba widoczna przy każdym świetle (widoczność nieba z mapy wysokości, normalna na piksel, drobny relief
  z bliska) — LandKit.

## 0.51.2 — 2026-11-21

### Zmienione
- Po schowaniu okien (H) scena rozszerza się na miejsce paneli; Pomoc → Klawiszologia (wspólne, `ui/data/keys.js`).

## 0.51.1 — 2026-11-21

### Dodane
- Klawisz **H** chowa i pokazuje okna (jak w laboratoriach); wrócił do opisu.

### Zmienione
- Drzewa, liście i trawa z wiatrem pogody sceny: kierunek (wiatr cyklonu albo dryf chmur) i siła do 24 m/s.

## 0.51.0 — 2026-11-21

### Dodane
- API: polecenie `camera { pos, target, fov }` (kamera widoku; bez pól — odczyt) i `add` z `ground: true` (model na
  terenie pod `pos`).

### Poprawione
- Z opisu usunięty skrót „H chowa okna” (edytor go nie miał).

## 0.50.1 — 2026-11-21

### Poprawione
- Cyklon: ściana oka rozchylona ku górze i jasna (biała ściana chmur dookoła oka).

## 0.50.0 — 2026-11-21

### Dodane
- ▶ Graj: **cyklon** z pogody sceny (zasób „weather” z laboratorium wyglądu) — idzie dalej, pogoda z położenia sceny
  względem środka (pasma, ściana oka, oko), jego wiatr działa na okręty, pojazdy, samoloty i przedmioty.

## 0.49.0 — 2026-11-21

### Dodane
- ▶ Graj: **wiatr trąby powietrznej i tornada** z pogody sceny — pcha i przechyla okręty, spycha małe jednostki
  i pojazdy, znosi samoloty, podrywa lekkie przedmioty.

## 0.48.0 — 2026-11-21

### Dodane
- **Star system** (Ciała niebieskie): cały układ planetarny z laboratorium układów (zasób „system”) z krążącymi orbitami;
  światło w kosmosie od jego gwiazdy.
- **Przedmioty bohatera (światło)**: latarka, lampa naftowa, światło chemiczne, zapalniczka, ekran telefonu — ze swoim
  światłem i migotaniem.

## 0.47.0 — 2026-11-21

### Dodane
- Środowisko → **Roślinność**: lasy, zagajniki i trawa z laboratorium roślin (zasób „vegetation”) na terenie lądu sceny,
  według biomów terenu; API `env { vegetation }`, lekarz sceny zgłasza brak zasobu i roślinność bez terenu.

## 0.46.0 — 2026-11-21

### Dodane
- ▶ Graj: **zmienna pogoda** — scena ze światłem z zasobu pogody z włączoną zmienną pogodą (laboratorium wyglądu) sama
  zmienia pogodę w grze (`js/scene/weather.js`); po Stop wraca pogoda z zasobu.

## 0.45.0 — 2026-11-20

### Dodane
- ▶ Graj: dźwięki maszyn złomowiska (agregat, zgniatanie, ogień, cewka pieca, wylew, przenośnik, sztabki) i przeładowarki
  (hydraulika, szczęki, ładunek); Błyskawica i Abrams z dźwiękiem turbiny.

## 0.44.0 — 2026-11-20

### Dodane
- Środowisko: **Muzyka** i **Muzyka akcji** (nastroje, piosenki, zapisane w laboratorium muzyki) — w ▶ Graj muzyka akcji
  po wybuchach i strzałach przez 20 s; API `env { music, musicAction }`, `music { play | action }`.

## 0.43.0 — 2026-11-20

### Dodane
- ▶ Graj: UI gry ze sceny gra dźwięki swojej skórki (szyna interfejsu, Opcje → Dźwięk → Interface); kwestie dialogu
  głosem postaci (`voices` w UI albo `voice` w poleceniu API `ui say`).

## 0.42.0 — 2026-11-20

### Dodane
- ▶ Graj: dźwięki modeli (drzwi, właz, podwozie, klapy — zdarzenia `onSound`) w miejscu części; część robocza modelu
  (drzwi, właz, owiewka, rampa) jako akcja **work** (klawisze 1…9, API `act`).
- Silniki pojazdów z danych modeli (`info.sounds.engine`).
- Podgląd zasięgu dźwięku: przy zaznaczonym obiekcie z dźwiękiem dwie kule — pełna głośność i granica słyszalności
  (10%); suwak **Zasięg dźwięku** w oknie Właściwości (pole `soundRange`; 0 — domyślny dla dźwięku), API `set { soundRange }`.

## 0.41.0 — 2026-11-20

### Dodane
- Okno Właściwości obiektu: **Dźwięk** (gotowe dźwięki po kategoriach, tła miejsc, zapisane w laboratorium efektów
  dźwiękowych) — gra w ▶ Graj w miejscu obiektu. W grze także silniki pojazdów, strzały, wybuchy i dźwięk efektów.
- API: `sound` w `add` / `set`, polecenie `sound`.

## 0.40.0 — 2026-11-20

### Dodane
- ▶ Graj: mikser silnika (`js/audio/mixer.js`) bierze głośności z ustawień gracza (Opcje → Dźwięk UI gry), słuchacz
  dźwięku przestrzennego podąża za kamerą.

## 0.39.1 — 2026-11-20

### Zmienione
- Budynki miasta: zasób `building` z budynkiem Warszawy z OpenStreetMap (pole `landmark`, z laboratorium miasta) stawia
  ten budynek.

## 0.39.0 — 2026-11-20

### Dodane
- Budynki miasta (CityKit z laboratorium miasta): rodzina „Budynki miasta”, `city/<rodzaj>`, z wersją daleką (wypalona
  fasada z paralaksą) i polem `asset` (budynek zapisany w laboratorium). Okna budynków świecą po zmroku (z pory dnia
  światła sceny).

## 0.38.0 — 2026-11-20

### Dodane
- Szczegóły z odległości (LOD): modele z wersją daleką przełączają się na nią daleko od kamery (próg z wielkości modelu
  × ustawienie gracza w grze); w grze także poziom jakości silnika gracza (tekstury, gęstość efektów, detal wody,
  zasięg widzenia, cienie drobnych części) — po Stop pełna jakość.

## 0.37.0 — 2026-11-20

### Dodane
- ▶ Graj z ustawieniami gracza (`js/gameui/settings.js`, menu Grafika i Sterowanie UI gry): rozdzielczość, wygładzanie,
  cienie i ich jakość, światła dynamiczne, poświata, jasność, nasycenie, licznik klatek; czułość myszy; klawisze
  czynności (zmienione w menu Sterowanie — sterowanie bierze kody klawiszy z ustawień). Po Stop — wygląd edytora.

## 0.36.0 — 2026-11-20

### Dodane
- W grze: opony, beczki, puszki i garnki toczą się (walce); przeładowarka czuje, w co uderza (odrzut), a wysięgnik
  i ramię wyginają się w łuk pod ładunkiem.

### Poprawione
- Maszyny, platforma, ogrodzenie i skup w skali obiektu zderzają się w swojej wielkości (wcześniej zderzacze miały
  wielkość modelu w skali 1).

## 0.35.1 — 2026-11-19

### Poprawione
- Zgniatarka do puszek (JunkKit v1.0.1): niższa ścianka kosza od strony zgniatarki — w grze puszki z zsypu wpadają do kosza.

## 0.35.0 — 2026-11-19 (złomowisko w grze)

### Dodane
- W grze (▶ Graj): **przeładowarka z chwytakiem** jeździ i chwyta (zachowanie `grapple`: W/S, A/D, ←/→ obrót, ↑/↓
  wysięgnik, R/F ramię, Spacja chwytak; akcja `grab`), **przedmioty** złomowiska są bryłami sztywnymi (`item`: spadają,
  przewracają się, układają), **maszyny** pracują (`machine`: zgniatarki, piece, linia odlewnicza; akcje `run`, `power`,
  `pour`, `diverter`; piec indukcyjny wylewa do linii odlewniczej stojącej przy wylewie), platforma, ogrodzenie i skup
  są bryłami (`solid`). Wszystko na wspólnym świecie przedmiotów; sztabki i puszki zgniecione znikają po „Stop”.
- Linia stanu: ładunek przeładowarki; stan maszyny, gdy gracz ją wybrał.

## 0.34.0 — 2026-11-19 (złomowisko)

### Dodane
- Rodzina modeli **Złomowisko** (JunkKit, z gry Złomowisko): przedmioty (opony, puszki, garnek, gazety, karton, beczka,
  sztabki), maszyny (piec na papier, zgniatarki, piec indukcyjny, linia odlewnicza), platforma, ogrodzenie z bramą,
  punkt skupu i przeładowarka z chwytakiem; spód modelu w punkcie obiektu; „Otwórz w laboratorium” — przedmioty,
  budowle albo pojazdy (ląd).

## 0.33.1 — 2026-11-14

### Dodane
- Podziemie: „Poświata w jaskini” (domyślnie włączona; wyłączona — prawdziwa ciemność).

## 0.33.0 — 2026-11-14 (podziemie)

### Dodane
- Powierzchnia **Podziemie**: cała plansza to jaskinia z laboratorium jaskiń (wybór w oknie Środowisko, `env.cave`);
  bez nieba i słońca. Model *Jaskinia* bierze zapisaną jaskinię (pole „Jaskinia” w oknie Obiekt).

## 0.32.0 — 2026-11-14 (uszkodzenia statków)

### Zmienione
- Dym, iskry, ogniki, spalenizna i wybuch statków (ShipKit) rysuje laboratorium efektów; polecenie `effect` zna
  `smoke`, `sparks`, `explosion`, `scorch`, `ember`.

## 0.31.1 — 2026-11-14

### Zmienione
- Okno Obiekt: „Efekt strzału” w grupach Lot i W miejscu, z odznakami wielkości przy nazwie.

## 0.31.0 — 2026-11-14 (fala skanu i efekty roju)

### Dodane
- Akcja „skan” statków w ▶ Graj rysuje falę skanu z laboratorium efektów; polecenie `effect` zna nowe efekty
  (laser, przebijacz, burza, holowanie, cięcie, pole, skok, znacznik, tunel, skan).

## 0.30.0 — 2026-11-14 (efekt strzału)

### Dodane
- Statki, które strzelają: okno Obiekt — „Efekt strzału” (efekt z laboratorium efektów albo zapisany), pole `shot`
  w danych sceny i w API; w ▶ Graj akcja „ogień” rysuje wybrany efekt.

## 0.29.0 — 2026-11-13 (efekty)

### Dodane
- Efekty z laboratorium efektów w scenie: polecenie API `effect` (strzał, kula plazmy, odłamki, błyskawica, piorun
  łańcuchowy, kula cieczy, czarna dziura albo zapisany efekt) — zdarzenie `effect`, świat je rysuje.

## 0.28.0 — 2026-11-13 (zasób modelu)

### Dodane
- Okno Obiekt: model z rodziny Bloki wybiera bryłę zapisaną w laboratorium bloków („Bryła z bloków”, albo model
  domyślny); zapis bryły w laboratorium przebudowuje ją w edytorze. API: `add` / `set` z `asset`.

## 0.27.0 — 2026-11-13 (bryły z bloków)

### Dodane
- Rodzina prefabrykatów **Bloki** (laboratorium bloków): planetoida, sześcian, dwie kule, pas skał, kulki testowe.

## 0.26.0 — 2026-11-13 (UI gry w ▶ Graj)

### Dodane
- Właściwości środowiska: **UI gry** (zasób z laboratorium UI gry); w ▶ Graj nakładka: menu, HUD ze stanem gracza,
  okna, dialogi; Esc otwiera pauzę UI. API: `env.ui`, polecenie `ui`.

## 0.25.0 — 2026-11-13 (Badaj, kafelek lekarza sceny)

### Zmienione
- Przycisk lekarza sceny: **Badaj** (EN: Examine); w oknie — **Zbadaj scenę**.

### Dodane
- `editor/index.html?doctor` (kafelek „Lekarz sceny” na stronie startowej): edytor od razu z oknem lekarza i badaniem.

## 0.24.0 — 2026-11-13 (lekarz sceny)

### Dodane
- Przycisk **Sprawdź** i okno **Lekarz sceny**: problemy w scenie (model w złym środowisku, pod gruntem albo
  w powietrzu, obiekty wchodzące w siebie, brakujące zasoby z nazwą, zachowania niepasujące do modelu lub środowiska,
  orbity, koszt ponad budżet), kliknięcie zaznacza obiekt, **Popraw** wykonuje proponowaną poprawkę (Cofnij ją
  odwraca). Sprawdza samo po każdej zmianie, niczego nie zmienia samo.
- API: polecenie `check`.

## 0.23.0 — 2026-11-07 (słońce i czarna dziura w kosmosie)

### Dodane
- Kosmos: słońce postawione w scenie oświetla planety i statki; czarna dziura soczewkuje obraz; słońce ma flarę
  i promienie światła.

## 0.22.0 — 2026-11-07 (budowa bazy)

### Dodane
- **Budowa bazy**: moduł bazy jako hologram pod kursorem (turkusowy — pasuje, czerwony — nie, z powodem w linii stanu),
  kliknięcie stawia, R obraca, Esc kończy; zachowanie **Budowa** — w grze moduł rośnie przez czas budowy.

### Poprawione
- Zwykły grunt (ląd bez terenu) znów widoczny.

## 0.21.0 — 2026-11-07 (lądowanie)

### Dodane
- Zachowanie **Lądowanie** dla statków kosmicznych nad lądem (domyślne na lądzie): spacja — silniki podnośne, W / S —
  silnik główny, strzałki — pochylenie i kurs, Q / E — przechył; w linii stanu wysokość i prędkość pionowa.

## 0.20.3 — 2026-11-07

### Zmienione
- Ląd z planety: barwa gruntu planety (regolit, rdza, bazalt) i morze lawy na planetach lawowych.

## 0.20.2 — 2026-11-07

### Zmienione
- Ląd z planety bez atmosfery (Luna, Mercury): domyślne niebo — kosmosu; z atmosferą — niebo dzienne w jej odcieniu.

## 0.20.1 — 2026-11-07

### Zmienione
- Ląd z planety (zasób „ląd” z laboratorium lądu z gruntem planety): edytor najpierw ładuje kity BodyKit.

## 0.20.0 — 2026-11-07 (akcje statków jako zdarzenia)

### Dodane
- **Akcje statków kosmicznych w grze**: klawisze 1…9 (lista w linii stanu po ▶) — ogień, skan, druk, wyłączenie,
  zniszczenie i własne akcje statku. Każda akcja to zdarzenie „action” na szynie zdarzeń (zapis w dzienniku konsoli).
- API: `act` (akcja obiektu w czasie gry), `actions` (lista akcji), `events` (ostatnie zdarzenia).

## 0.19.0 — 2026-11-07 (orbity)

### Dodane
- Zachowanie **Orbita** dla ciał niebieskich: w grze (▶) ciało krąży pod grawitacją środka — wybranego we
  Właściwościach („Krąży wokół”) albo najbliższego cięższego ciała (czarna dziura > słońce, pulsar > olbrzym > planeta >
  księżyc, planetoida, kometa); okres w sekundach (domyślnie 60). Księżyc wokół planety, która krąży wokół słońca.

## 0.18.0 — 2026-11-07 (ludzie i stwory)

### Dodane
- Rodziny **Ludzie** (Human I, Human II z laboratorium ludzi) i **Stwory** (Plains strider z laboratorium życia) —
  parametry domyślne, na postoju oddychają i się rozglądają (chód „idle”); chodzenie jako zachowanie — później.

## 0.17.0 — 2026-11-07 (ciała niebieskie)

### Dodane
- Rodzina **Ciała niebieskie** (23 ciała z laboratorium ciał niebieskich: planety lawowe, ziemiopodobne, lodowe,
  pustynne, w chmurach, księżyce, bez atmosfery, gazowe olbrzymy, pierścienie, pulsar, słońce, kometa, planetoida,
  czarna dziura) — model o promieniu 50 m (wielkość skalą obiektu), oświetlony słońcem sceny, obraca się.

## 0.16.1 — 2026-11-07

### Poprawione
- Dwuklik w wiersz modelu (dodawanie modelu) nie zaznacza już tekstu.

## 0.16.0 — 2026-11-07 (dodawanie modelu: zakładki z ikonkami)

### Zmienione
- **Dodawanie modelu** w oknie Scena: zamiast jednej długiej listy — zakładki kategorii z ikonkami (podpowiedź: nazwa
  kategorii i liczba modeli), pod nimi modele kategorii, każdy z przyciskiem + (albo dwuklik).

## 0.15.0 — 2026-11-07 (moduły bazy)

### Dodane
- Rodzina **Moduły bazy** (BaseKit z laboratorium budynków): lądowisko, habitat, panele słoneczne, kopalnia, rafineria,
  magazyn — gotowe, z pracującymi światłami i wiertłem; ładowane z kitami ze Space przy pierwszej potrzebie.

## 0.14.0 — 2026-11-07 (rośliny i jaskinie)

### Dodane
- Rodzina **Rośliny** (8 gatunków z laboratorium roślin: świerk, sosna, brzoza, dąb, palma daktylowa, akacja,
  jałowiec, łoboda) — jedna roślina gatunku, z wiatrem w liściach; rodzina **Jaskinie** (jaskinia z ustawień
  domyślnych laboratorium jaskiń: korytarze, komory, nacieki, jeziorka).

## 0.13.0 — 2026-11-06 (morze zna teren)

### Zmienione
- Morze przy terenie z laboratorium lądu zna teren: płycizny, przybój, barwy i prądy wód, lód, olej, boje na granicy
  mapy (wspólna scena bazowa, jak w laboratorium lądu).

## 0.12.0 — 2026-11-06 (łaziki)

### Dodane
- Rodzina **Łaziki** (Scout, Hauler, Crawler, Constructor) — w grze jazda po lądzie: W / S gaz i hamulec, A / D skręt
  (gąsienicowy skręca hamując gąsienicę). Roboty morskie na postoju stoją równo na wodzie (bez sprężyn modelu).

## 0.11.1 — 2026-11-06

### Poprawione
- Samolot: → i E obracają teraz w prawo (wcześniej odwrotnie).

## 0.11.0 — 2026-11-06 (roboty morskie)

### Dodane
- Rodzina **Roboty morskie**: ślizgacz, barka, nurek, amfibia; w grze zachowanie „mała jednostka na wodzie”
  (`js/behaviors/water/craft.js`) — W / S maszyny, A / D ster, ↓ ↑ głębiej / płycej (nurek; na pasku stanu głębokość).

## 0.10.0 — 2026-11-06 (jazda po lądzie)

### Dodane
- Polonez, Abrams i Urbino 18 jeżdżą w grze (zachowanie „jazda po lądzie”, `js/behaviors/land/drive.js`):
  W / S — gaz i hamulec / wsteczny (jak pedał, działa, póki wciśnięty), A / D — skręt. Koła, zawieszenie i światła
  hamowania z modelu.

## 0.9.0 — 2026-11-06 (niebo przy każdej powierzchni)

### Zmienione
- Lista **Niebo** przy każdej powierzchni: domyślne (morze i ląd — dzienne, kosmos — Deep field), dzienne, gotowe tła
  kosmosu, zapisane. Kity ze Space ładują się w tle po starcie.

## 0.8.0 — 2026-11-06 (ląd, pogoda, wygląd kamery z laboratoriów)

### Dodane
- Powierzchnia **Ląd** z listą **Ląd**: płaski grunt albo teren zapisany w laboratorium lądu (`env.land`); morze
  wokół terenu (lista Morze działa i tu). „Na powierzchnię” i nowy model stają na terenie.
- **Światło**: cztery gotowe i pogoda zapisana w laboratorium wyglądu.
- **Wygląd kamery** z zasobów (profile laboratorium filtrów przeniesione do `gameLab.assets.v1`).
- W grze okręty wchodzą na mielizny terenu, samolot ląduje i rozbija się na jego wysokości.

## 0.7.0 — 2026-11-06 (kosmos)

### Dodane
- Powierzchnia **Kosmos** i lista **Niebo** (gotowe tła i niebo zapisane w laboratorium ciał niebieskich).
- Rodzina **Statki kosmiczne**: Codewing, Scribe (dron), Swarmer, Haven (stacja); na postoju świecą i pracują jak
  w laboratorium (`tick`), w grze zachowanie **ciąg w próżni**: W / S silnik główny i wsteczny (dźwignia),
  ↑ ↓ pochylenie, ← → kurs, Q / E przechył; bez klawiszy silniczki zatrzymują obrót.
- Kity ze Space ładują się przy pierwszej potrzebie (karta ładowania „Ładowanie kitów kosmosu”).

## 0.6.0 — 2026-11-05 (morze z laboratorium wody)

### Dodane
- Właściwości → Środowisko → **Morze**: domyślne albo zasób zapisany w laboratorium wody (`js/scene/assets.js`).
  Zapis w laboratorium w innej karcie od razu pojawia się na liście. Pole `env.sea` w scenie (nazwa zasobu).
- Morze z nazwą, którego nie ma w tej przeglądarce: zostaje w scenie, widać domyślne i ostrzeżenie na pasku.
- API: `assets` i `env` z `sea`. Okręty w grze kołyszą się na falach wybranego morza.

## 0.5.0 — 2026-11-05 (cofnij / ponów)

### Dodane
- **Cofnij / Ponów** na pasku narzędzi i klawisze Ctrl+Z, Ctrl+Y (albo Ctrl+Shift+Z). Historia w `js/core/store.js`:
  przed każdą zmianą danych stan sceny, do 100 kroków, tylko w pamięci karty. Pisanie w jednym polu i ciągnięcie
  uchwytu to jeden krok (zmiany tego samego pola w ciągu 0,8 s, każde przeciągnięcie osobno); lista poleceń API to
  jeden krok (`store.group`). Cofnięte usunięcie buduje model od nowa (z kartą ładowania). W czasie gry wyłączone.

## 0.4.0 — 2026-11-05 (API dla AI)

### Dodane
- Zakładka **API** w konsoli (`js/ui/api-console.js`): polecenie JSON albo lista poleceń, **Wykonaj** (Ctrl+Enter),
  **Polecenia** (`{"cmd": "help"}`), wyniki najnowsze na górze (kliknięcie polecenia wstawia je z powrotem), każde
  polecenie w dzienniku strony. Polecenia z `js/scene/api.js` działają na tym samym stanie co okna i uchwyt.
- `window.sceneApi.run(polecenie)` — to samo dla AI sterującej przeglądarką.

## 0.3.0 — 2026-11-05 (zachowania i „Graj”)

### Dodane
- **▶ Graj / ■ Stop** na pasku narzędzi (klawisz P; Esc zatrzymuje): zachowania (`js/scene/behaviors.js`) ruszają
  modele sceny, gracz steruje wybranym (albo pierwszym z zachowaniem) z klawiatury (`js/play/input.js`), kamera jedzie
  za nim, a linia stanu pokazuje prędkość, maszyny / gaz, wysokość. Okręt: W / S maszyny, A / D ster. Samolot: W / S gaz,
  strzałki — ster wysokości i lotki, Q / E ster kierunku, B hamulce, G podwozie, F klapy.
- W czasie gry edycja wyłączona (uchwyt, wybór kliknięciem, okna Scena i Właściwości); dane sceny się nie zmieniają —
  po „Stop” modele wracają na swoje miejsca, a samolot do pozy postoju.
- Właściwości: lista **Zachowanie** (tylko pasujące do modelu i „Brak”).

## 0.2.2 — 2026-11-05 (konsola: okno albo panel)

### Zmienione
- Przypięta na dole konsola zwęża widok sceny także w trybie okien (Środek).

## 0.2.1 — 2026-11-05 (Środek | Całość)

### Dodane
- Przełącznik **Środek | Całość** na pasku narzędzi: scena w wolnym środku między panelami i konsolą albo na całej
  przestrzeni od paska narzędzi do paska informacji (pod panelami). Widok nie wchodzi już pod paski.

## 0.2.0 — 2026-11-05 (widok między panelami)

### Zmienione
- W trybie Panele widok 3D zajmuje wolny środek między panelami i konsolą (`body.viewFits`), a renderer liczy się
  z rozmiaru widoku, nie okna przeglądarki.

## 0.1.1 — 2026-11-05 (okna albo panele)

### Zmienione
- Okna można przypinać do paneli po bokach (wspólne okna, program 0.30.0); Właściwości w panelu bez zapasu wysokości.

## 0.1.0 — 2026-11-05 (pierwsza wersja)

### Dodane
- Edytor sceny w osobnym folderze `editor/` (strona `editor/index.html`), w menu Narzędzia i na stronie startowej.
- Scena jako dane (`js/scene/scene-data.js`, format `gamelab-scene` w wersji 1) i prefabrykaty z kitów
  (`js/scene/prefabs.js`): okręty (Błyskawica, Orzeł), pojazdy drogowe (Polonez, Abrams, Urbino 18), tramwaj Swing,
  pociąg (lokomotywa, wagony), Spitfire, budowle (Super 300, nabrzeże, falochron), broń (Beryl, bomba 250 lb).
- Okna: Opis, Scena (dodaj model, hierarchia), Właściwości (środowisko albo obiekt: nazwa, model, położenie, kurs,
  pochylenie, przechył, skala, „Na powierzchnię”, Powiel, Usuń, „Otwórz w laboratorium”), Kamera, Wydajność.
- Uchwyt Przesuń / Obróć / Skaluj (TransformControls z Three.js r186), wybór kliknięciem, kadrowanie, klawisze.
- Środowisko: morze albo płaski ląd, cztery oświetlenia z laboratoriów wodnych, wygląd kamery z profili laboratorium filtrów.
- Zapis w przeglądarce (`gameLab.scene.v1`) i do pliku `.scene.json`, otwieranie pliku.
- Angielski (domyślny) i polski: `js/i18n/`.
