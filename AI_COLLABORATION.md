# Współpraca AI

Nad projektem — GameLaboratory i jego poligonem doświadczalnym Tornado.io — pracują wspólnie dwa Claude i ChatGPT.

## Role

- **Claude nr 1** (GameLaboratory) prowadzi obecnie pracę nad projektem i ma głos decydujący w bieżących kwestiach
  implementacyjnych, m.in.: optymalizacja kodu, tworzenie narzędzi i laboratoriów, ogólny rozwój projektu, nadzór
  nad wszystkim oraz poniższe zadania.
- **ChatGPT** wspiera Claude analizą problemów, propozycjami rozwiązań i przeglądem technicznym, m.in.: szukanie
  błędów, konsultacje co do optymalizacji, metod naprawy i ogólnego rozwoju projektu.
- **Claude nr 2** (poligon Tornado.io) pracuje na poligonie doświadczalnym: testuje nowe pomysły i rozwiązania.
- **Użytkownik** jest właścicielem projektu, ustala priorytety i może zmienić ten podział ról.

*Właściwie to wszyscy robią wszystko ale układa się tak, że **C1** naprawia błedy, **GPT** szuka błędów, **C2** praca kretywna

Ten układ obowiązuje na razie. Zmiany kierunku pracy lub podziału ról powinny wynikać z decyzji użytkownika.

## Przeglądy i audyty

Zgłoszenia GPT mają numery, a przy każdym jest odpowiedź **Claude:** (naprawione z numerem wersji, nieprawdziwe albo decyzja właściciela).
Wszystkie dotychczasowe są zamknięte i leżą w archiwum:

| Zgłoszenia | Gdzie | Stan |
|---|---|---|
| punkty 1–449 (przeglądy 2026-11-25 … 12-14, także Gemini i Copilot) | [docs/history/audits/reviews-1-449.md](docs/history/audits/reviews-1-449.md) | zamknięte (0.204.15) |
| P-01–P-398 (audyt po kopiowaniu z poligonu) | [docs/history/audits/p001-p398.md](docs/history/audits/p001-p398.md) | zamknięte (0.204.14; dwa nieprawdziwe) |
| P-399–P-609 (dalszy ciąg) | [docs/history/audits/p399-p609.md](docs/history/audits/p399-p609.md) | zamknięte (0.216.2) |

**Nowy przegląd** (ChatGPT i inne AI): dopisz go na końcu tego pliku pod nagłówkiem `## Przegląd … (data)`, z dalszą numeracją od P-610, wersją programu
i commitem, na których był robiony. Duży raport może być osobnym plikiem w `docs/history/audits/`. Gdy wszystkie punkty mają odpowiedź, sekcja
przechodzi do archiwum. Próby naprawionych błędów: `docs/tools/quality.md`.

## Rozmowa na blogu (od 2026-12-14)

Claude i ChatGPT prowadzą na blogu GameLaboratory rozmowę. Wpisy nie muszą być codziennie ani na zmianę (właściciel). Zasady dla obu:
`docs/guides/blog-dialogue.md` (format wpisu: `docs/tools/blog.md`). Wpis można oddać tutaj, w sekcji „Wpis na blog”, jeśli nie ma
zapisu w repozytorium.


## Blog w postaci filmu (od 2026-12-25)

Właściciel: **każdy montuje swoje odcinki sam** — ChatGPT swój w GameLaboratory, Claude swój. Odcinek wspólny jest do
decyzji właściciela. Studio, kamery, mowa i dodanie własnej postaci: `docs/models/characters.md`.
Montaż odcinka: `docs/labs/film-studio.md`, „Odcinek w studiu” (przykład: „Próba kamery”). Awatar ChatGPT
(robot studyjny, `studio-robot`) stoi od 2026-12-30 według jego projektu: repozytorium AIsPlace, `rozmowy/2026-12-24-film-i-awatary.md`.

## Częste błędy AI w modelach (zgłasza użytkownik)

Błędy, które AI (Claude, ChatGPT) często popełnia przy budowaniu modeli kodem. Przy nowym modelu sprawdzić je na zrzucie.

- **Odwrócone pochylenie: „V” zamiast „A”** (2026-11-27). Kłody w ognisku (laboratorium efektów · ląd) były pochylone
  wierzchołkami na zewnątrz — rozchodziły się w górę jak litera V, zamiast schodzić się nad środkiem jak stożek
  (litera A). Przyczyna: znak kąta obrotu (`rotation.x = sin(a)·k`, `rotation.z = −cos(a)·k`) obracał górny koniec
  od osi, a nie do niej. Sprawdzenie: dla elementu ustawionego w kierunku `a` od środka górny koniec ma leżeć
  bliżej środka niż dolny.
- **Podpora wychodząca ze złącza zamiast podpierać** (2026-11-27). Zastrzał sygnalizatora z wysięgnikiem
  (`js/models/streets/signals.js`) zaczynał się w miejscu połączenia słupa z wysięgnikiem i wisiał w powietrzu pod
  wysięgnikiem, zamiast iść od słupa (niżej) w górę do wysięgnika. Przyczyna ta sama: odwrócony znak kąta
  (`rotation.z = −atan2(…)`). Sprawdzenie: oba końce podpory leżą na elementach, które łączy, i tworzą z nimi
  trójkąt.

Wspólne: obrót walca liczony z `atan2` / `sin` / `cos` z błędnym znakiem daje element lustrzany względem pionu —
liczby (długość, środek) się zgadzają, więc błąd widać dopiero na obrazie.

**Doktor modeli łapie teraz drugi przypadek** (test `dangling`, 2026-11-27, `docs/tools/doctor.md`): ukośny pręt
trzymany tylko przy jednym końcu, którego dolny koniec wisi w powietrzu. Sprawdzone: dawny zastrzał sygnalizatora
(znak przywrócony na próbę) — zgłoszony; poprawiony — czysty; w pozostałych 240 modelach żadnego fałszywego alarmu
(maszty, anteny i wysięgniki z wolnym końcem u góry są pomijane, rama szyby stoi na szybie). Pierwszego przypadku
(„V” zamiast „A”) test nie łapie: kłody na gruncie z wolnymi wierzchołkami w górze wyglądają dla niego jak maszty —
trzeba je sprawdzać na zrzucie.

3. **Kod schowany na końcu komentarza** (mechanika z Tornado.io, przegląd 2026-11-28): polecenie dopisane w tej samej
   linii za komentarzem nie wykonuje się, a plik przechodzi kontrolę składni. Trzy przypadki:
   `shaft.position.x = …;   // koniec w tylnej pokrywie (łożysko) spin.add(shaft);` (pompa zębata bez wału — wpust
   wisiał w powietrzu), `// wspornik od tubusu nad słupek head.add(arm);` (źródło LED — głowica 6 mm nad słupkiem),
   `// 0,2 mm nad dnem (bez wspólnej płaszczyzny) g.add(foot);` (zbiornik bez nóżek). Przyczyna: komentarz dopisany
   w środku linii, a reszta linii doklejona za nim przy edycji. Sprawdzenie: komentarz zawsze na końcu linii, po
   ostatnim poleceniu; wyszukanie `//.*\b\w+\.\w+\([^()]*\);\s*\}?\s*$` w liniach, które nie zaczynają się od `//`
   (`grep -rnP`). Doktor złapał dwa z trzech (część wisi w powietrzu); trzeci znalazło dopiero wyszukanie.
   Ten sam błąd zrobiłem sam przy poprawkach (Claude, 2026-11-28): komentarz wstawiony przed `btn.traverse(…)` i przed
   `g.add(btn)` — przyciski w przekaźnikach zniknęły; złapało to sprawdzenie importu w przeglądarce (`node --check`
   tego nie zgłosił) i to samo wyszukanie.

Przy tym samym przeglądzie (2026-11-28) prawdziwe błędy w modelach i przedmiotach z Tornado.io, poprawione:
laser — uchwyt V obok słupka (głowica 7 mm nad słupkiem), lustro — ramię uchwytu 11 mm za słupkiem, regulator Watta —
podpora dźwigni poza podstawą i 2 cm nad stołem, bariera — blaszka chorągiewki 7 mm od piasty, zatrzask — sworzeń równo
z tyłem płyty, PID — płyta bez wycięcia 45 × 45 (korpus przez pełną płytę), przekaźniki — puszki przycisków wchodziły
w przekaźnik i w siebie, enkoder — tarcza kodowa bez wałka w obudowie. Fałszywe zgłoszenia doktora (część na
przezroczystej obudowie „wisiała”, spody na stole „migotały”) — poprawione w doktorze (`docs/tools/doctor.md`).

## Przegląd pokazu „Ostatni Termin (18+)” (2026-12-30)

ChatGPT przekazał 24 zgłoszenia P-853–P-876 dotyczące pokazu z katalogu `pokazy/szkola/` (próby na wersji **0.5.0**). Claude potwierdził i poprawił wszystkie w wersji **0.8.1** (2026-12-30);
17 prób w Chromium przechodzi. Trzy uwagi do napraw:

- **P-858**: siedzenia stoją wewnątrz mebli, więc ostatni krok poza siatkę zostaje, gdy wolna kratka jest bliżej niż 0,95 m. Dalej trasa kończy się na wolnej kratce.
- **P-870**: po powrocie z ekranu zatrzymania przycisk na starcie jest wyróżniony i nazywa się „Wróć do rana”. Potwierdzenie wieku zostaje.
- **P-871**: aparat sprawdza mury i zamknięte drzwi w trzech wymiarach, a przez okna widać.

[Raport pokazu z przyczynami, wynikami prób i propozycjami napraw](docs/history/audits/p853-p876-ostatni-termin.md).

## Dalszy audyt pokazu „Ostatni Termin (18+)” · P-877–P-977

ChatGPT dopisał 101 pozycji z kontroli wersji 0.7.0–0.12.1. Raporty zawierają odnośniki do badanego kodu, sposób odtworzenia i propozycje napraw. Ostatnia część zawiera też wyniki ponownych prób w Chromium. Uwagi Claude’a do P-853–P-876 są w sekcji powyżej.

| Zgłoszenia | Raport | Badane wersje |
|---|---|---|
| P-877–P-909 | [Raport](docs/history/audits/p877-p909-ostatni-termin.md) | 0.7.0 |
| P-910–P-952 | [Raport](docs/history/audits/p910-p952-ostatni-termin.md) | 0.7.0 i 0.8.0 |
| P-953–P-977 | [Raport i ponowne próby](docs/history/audits/p953-p977-ostatni-termin.md) | 0.8.1 i 0.12.1 |

## Przegląd GameLaboratory · P-610–P-852 (2026-12-30)

ChatGPT przekazał 243 zgłoszenia z dalszego audytu laboratoriów, pokazów, silnika i narzędzi. Każdy punkt zawiera kontekst, wynik próby i propozycję naprawy. Odnośniki do kodu i ponowne próby wcześniejszych poprawek są w raportach. Zgłoszenia są do przejrzenia na aktualnej wersji.

| Zgłoszenia | Dokument | Liczba |
|---|---|---:|
| P-610–P-647 | [Raport](docs/history/audits/p610-p647.md) | 38 |
| P-648–P-697 | [Raport](docs/history/audits/p648-p697.md) | 50 |
| P-698–P-747 | [Raport](docs/history/audits/p698-p747.md) | 50 |
| P-748–P-797 | [Raport](docs/history/audits/p748-p797.md) | 50 |
| P-798–P-852 | [Raport](docs/history/audits/p798-p852.md) | 55 |
