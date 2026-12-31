# Audyt pokazu „Ostatni Termin (18+)” · P-877–P-909

Pokaz w katalogu `pokazy/szkola/`, badane wersje **0.7.0**. Próby modułów pokazu, w tym obsada, głosy, aparat i nawigacja. Linki przy zgłoszeniach wskazują badane commity.

## Stan napraw

Zgłoszenia sprawdza i naprawia Claude. Wynik jest pod nagłówkiem zgłoszenia: ✅ prawdziwe i naprawione, ❌ nieprawdziwe (z powodem), ⏸ do decyzji właściciela.

- 2026-12-31 (0.12.2): 33 zgłoszeń, prawdziwych 33 (w tym naprawione wcześniej: 0, w grze niewystępujące, tylko zabezpieczone: 3), nieprawdziwych 0. Do decyzji: 0. Poprawki sprawdzono próbami w Chromium na uruchomionej grze; P-905 (awarię przydziału) sprawdzono tylko w kodzie.

### P-877 · Pokaz „Ostatni Termin (18+)” · Chwilowa awaria pobierania słownika wyłącza głosy do końca sesji

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): po błędzie pobierania głosy próbują od nowa przy włączeniu głosów, zmianie języka i starcie gry; dwa pobierania naraz się nie zaczną.

- **Kod**  [glos.js:7–11](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L7-L11)
- **Przyczyna i skutek**  Po błędzie stan zmienia się na `blad`, lecz ponowna inicjalizacja jest możliwa tylko ze stanu `brak`. Ponowne włączenie głosów nie przywraca Piper.
- **Potwierdzenie**  Po jednym odrzuconym pobraniu drugi start nie wywołał fetch. Stan nadal był `blad`.
- **Propozycja**  Dopuścić kontrolowane ponowienie po błędzie, z ochroną przed równoległymi inicjalizacjami.

### P-878 · Pokaz „Ostatni Termin (18+)” · Błąd jednego modelu wyłącza również już działający drugi głos

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): każdy głos ma osobny wynik. Gdy brakuje jednego męskiego, mężczyźni mówią drugim, a brakujący można pobrać ponownie.

- **Kod**  [glos.js:9–13](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L9-L13)
- **Przyczyna i skutek**  Komunikat o błędzie konkretnego głosu zamyka workera i czyści cały zbiór gotowych modeli.
- **Potwierdzenie**  Po potwierdzeniu gotowości Gosi zasymulowano błąd Darkmana. Gosia przestała być dostępna, a worker został zakończony.
- **Propozycja**  Śledzić wynik osobno dla każdego modelu i korzystać z już gotowego głosu.

### P-879 · Pokaz „Ostatni Termin (18+)” · Nieudane wysłanie kwestii blokuje całą kolejkę głosów

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): nieudane wysłanie kończy tę kwestię i kolejka idzie dalej.

- **Kod**  [glos.js:13–16](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L13-L16) i [glos.js:20–21](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L20-L21)
- **Przyczyna i skutek**  Pole `zajety` jest ustawiane przed `postMessage`. Synchroniczny wyjątek zostawia moduł w stanie oczekiwania na odpowiedź, która nie nadejdzie.
- **Potwierdzenie**  Wyjątek wysyłania pierwszej kwestii pozostawił zajęte zadanie. Kolejna kwestia nie została wysłana.
- **Propozycja**  Wycofywać zajęcie po wyjątku, zakończyć wadliwy wpis i przejść do następnego lub do głosu systemowego.

### P-880 · Pokaz „Ostatni Termin (18+)” · Brak odpowiedzi workera zatrzymuje również późniejsze kwestie

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): jedno zdanie może powstawać najwyżej 20 s (licząc od pobrania głosów). Potem wątek startuje od nowa, a po trzecim razie głosy się wyłączają i mówi syntezator.

- **Kod**  [glos.js:15–16](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L15-L16) i [glos.js:23–29](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L23-L29)
- **Przyczyna i skutek**  Limit wieku usuwa wpis oczekujący, ale nie zwalnia zadania syntetyzowanego w workerze. Przy braku odpowiedzi `licz()` nie przechodzi dalej.
- **Potwierdzenie**  Usunięto przeterminowaną kwestię po 7 s. Druga kwestia nadal nie została wysłana, a `zajety` wskazywało pierwszą.
- **Propozycja**  Stosować osobny limit dla syntezy i odtwarzać workera lub korzystać z głosu systemowego po jego przekroczeniu.

### P-881 · Pokaz „Ostatni Termin (18+)” · Błąd tworzenia bufora audio nie uruchamia następnego zadania

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): błąd bufora kończy tylko tę kwestię.

- **Kod**  [glos.js:12–16](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L12-L16) i [glos.js:24–26](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L24-L26)
- **Przyczyna i skutek**  Tworzenie i kopiowanie bufora nie są objęte obsługą błędów. Wyjątek pomija wywołanie `licz()` i pozostawia kolejne wpisy bez wysłania.
- **Potwierdzenie**  Przy dwóch wpisach kontrolowany wyjątek w `createBuffer` pozostawił tylko jedno wysłane zadanie także po kroku kolejki.
- **Propozycja**  Walidować parametry bufora, oznaczać nieudany wpis i kontynuować kolejkę z bloku `finally`.

### P-882 · Pokaz „Ostatni Termin (18+)” · Odpowiedź workera z obcym numerem zwalnia aktywne zadanie

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): odpowiedź z innym numerem jest pomijana.

- **Kod**  [glos.js:12–16](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L12-L16)
- **Przyczyna i skutek**  Kod zeruje `zajety` przed porównaniem identyfikatora. Spóźniona lub niepasująca odpowiedź może ponownie wysłać już wykonywaną kwestię.
- **Potwierdzenie**  Po wysłaniu A odebrano odpowiedź nr 999. Worker dostał drugie zlecenie A mimo braku odpowiedzi na pierwsze.
- **Propozycja**  Najpierw odrzucać obce identyfikatory, potem zmieniać stan odpowiadającego im zadania.

### P-883 · Pokaz „Ostatni Termin (18+)” · Ważne kwestie mogą ominąć limit trzech równoczesnych głosów

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): trzy głosy to teraz twardy limit; ważniejszy zabiera miejsce najmniej ważnemu, a równy czeka.

- **Kod**  [glos.js:3–6](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L3-L6) i [glos.js:24–26](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L24-L26)
- **Przyczyna i skutek**  Warunek `m.w === 2` zezwala na wystartowanie kolejnego głośnego wpisu niezależnie od liczby aktywnych źródeł.
- **Potwierdzenie**  Pięć gotowych kwestii od pięciu różnych rozmówców o priorytecie 2 ruszyło w tym samym kroku.
- **Propozycja**  Zapewnić bezwzględny limit wraz z regułą zastępowania najmniej ważnego aktywnego głosu.

### P-884 · Pokaz „Ostatni Termin (18+)” · Koniec ostatniego zdania dwukrotnie uruchamia callback zatrzymania

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): usta zamykają się raz na zdanie.

- **Kod**  [glos.js:20–29](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L20-L29)
- **Przyczyna i skutek**  Gdy ostatni bufor dobiega końca, `krok()` woła `stop`, a `cisza()` robi to ponownie dla tego samego zdania.
- **Potwierdzenie**  Callbacki dla jednej kwestii zapisały sekwencję start, stop, stop.
- **Propozycja**  Ustalić w jednym miejscu, czy zakończenie źródła i animacji ust zostało już obsłużone.

### P-885 · Pokaz „Ostatni Termin (18+)” · Liczby ujemne tracą znak w tekście do wymówienia

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): „-5” i „−5” czyta się „minus pięć”; łącznik między liczbami zostaje przerwą.

- **Kod**  [wymowa.js:12](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/wymowa.js#L12) i [wymowa.js:26–40](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/wymowa.js#L26-L40)
- **Przyczyna i skutek**  Reguły podstawiają słowo tylko za cyfry. Pozostały minus jest usuwany przy czyszczeniu interpunkcji.
- **Potwierdzenie**  `czytaj('-5')` i `czytaj('−5')` zwróciły `pięć`.
- **Propozycja**  Rozpoznawać znak liczby przed normalizacją łączników i znaków działań.

### P-886 · Pokaz „Ostatni Termin (18+)” · Wymowa części dziesiętnej gubi zera albo dodaje nadmiarowe

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): każde zero po przecinku słychać dokładnie raz.

- **Kod**  [wymowa.js:17](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/wymowa.js#L17) i [wymowa.js:30–33](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/wymowa.js#L30-L33)
- **Przyczyna i skutek**  Krótka część dziesiętna jest konwertowana do liczby, a kod dodaje najwyżej jedno zero. Przy dłuższej części ten sam dodatek poprzedza już rozpisane cyfry.
- **Potwierdzenie**  `1,005` zabrzmiałoby z jednym zerem po przecinku, a `0,0005` z czterema zamiast trzech. Sprawdzono tekst wejściowy dla syntezy.
- **Propozycja**  Zapisywać wiodące zera tyle razy, ile występują, lub czytać całą część dziesiętną cyfra po cyfrze.

### P-887 · Pokaz „Ostatni Termin (18+)” · Zapis daty kropkami zostaje odczytany jako liczba dziesiętna

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): 01.02.2026 czyta się jak datę; niemożliwa data dalej jest liczbą.

- **Kod**  [wymowa.js:26–36](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/wymowa.js#L26-L36)
- **Przyczyna i skutek**  Reguła liczb dziesiętnych pasuje do pierwszej części daty. Nie ma wcześniejszej reguły dnia, miesiąca i roku w zapisie kropkowym.
- **Potwierdzenie**  `01.02.2026` zamieniło się na `jeden przecinek zero dwa.dwa tysiące dwadzieścia sześć`.
- **Propozycja**  Rozpoznawać kompletne daty przed zamianą liczb dziesiętnych.

### P-888 · Pokaz „Ostatni Termin (18+)” · Wykładnik zapisany wieloma cyframi jest obcinany do pierwszej

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): czyta się cały wykładnik, także dodatni.

- **Kod**  [wymowa.js:26–29](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/wymowa.js#L26-L29) i [wymowa.js:39–40](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/wymowa.js#L39-L40)
- **Przyczyna i skutek**  Reguła zapisu potęgi konsumuje dokładnie jeden znak indeksu górnego. Końcowe cyfry zostają usunięte przez czyszczenie tekstu.
- **Potwierdzenie**  `10⁻¹²` zostało zamienione na `dziesięć do minus pierwszej`.
- **Propozycja**  Czytać całą sekwencję cyfr indeksu górnego i dopiero potem tworzyć liczebnik.

### P-889 · Pokaz „Ostatni Termin (18+)” · Zastąpienie śmiechu złością pozostawia otwarte usta

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): nowa reakcja zamyka usta po poprzedniej, chyba że osoba akurat mówi.

- **Kod**  [reakcje.js:15–18](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/reakcje.js#L15-L18) i [reakcje.js:32](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/reakcje.js#L32)
- **Przyczyna i skutek**  Wymuszenie nowej reakcji podmienia animację bez sprzątnięcia ust poprzedniej. Złość nie ma flagi odpowiedzialnej za zmianę ust.
- **Potwierdzenie**  Po klatce śmiechu wymuszono złość. Moduł reakcji pozostawił `mouth: 1` także po jej zakończeniu. Inne mechanizmy mogą później skorygować np. pozę postaci poza zajęciami.
- **Propozycja**  Przy podmianie czyścić stan poprzedniej animacji, chyba że jest używany przez aktywną mowę.

### P-890 · Pokaz „Ostatni Termin (18+)” · Wczorajsza reakcja blokuje nowe emocje po przejściu dnia

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): rano czyszczą się reakcja, jej przerwa i pretensje o śmiech.

- **Kod**  [reakcje.js:14–17](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/reakcje.js#L14-L17) i [ludnosc.js:32–36](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/ludnosc.js#L32-L36)
- **Przyczyna i skutek**  Limit kolejnej reakcji jest absolutną godziną w grze, ale reset dnia cofa zegar bez wyczyszczenia `emoT`. Zostaje również obiekt animacji.
- **Potwierdzenie**  Po reakcji wieczorem wykonano poranny reset. Postać zachowała termin > 61 100 s i nie mogła ponownie zareagować o 08:00 nawet po zakończeniu animacji.
- **Propozycja**  W porannym resecie zerować czas i animację reakcji albo przechowywać termin razem z dniem.

### P-891 · Pokaz „Ostatni Termin (18+)” · Zakończenie reakcji po poślizgnięciu usuwa nowszy kierunek patrzenia

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): kasuje się tylko ten cel wzroku, który ustawiła ta reakcja.

- **Kod**  [reakcje.js:28–29](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/reakcje.js#L28-L29) i [ludnosc.js:162](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/ludnosc.js#L162)
- **Przyczyna i skutek**  Odłożony callback zawsze zeruje `p.look`, także gdy nowa czynność już podmieniła punkt spojrzenia.
- **Potwierdzenie**  Wstawiono nowy cel wzroku po reakcji i przed jej zakończeniem. Poprzedni callback usunął nowy cel.
- **Propozycja**  Zapamiętać konkretny cel wzroku i zerować go tylko wtedy, gdy nadal należy do kończącej się reakcji.

### P-892 · Pokaz „Ostatni Termin (18+)” · Zaraźliwy śmiech może uruchomić się po zniknięciu jego źródła

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): w chwili wykonania sprawdza się jeszcze raz, czy źródło jest, śmieje się i je widać.

- **Kod**  [reakcje.js:30–32](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/reakcje.js#L30-L32)
- **Przyczyna i skutek**  Odbiorca jest sprawdzany podczas planowania, ale opóźniona reakcja nie weryfikuje ponownie widoczności ani obecności źródła.
- **Potwierdzenie**  Po zaplanowaniu śmiechu postać źródłowa zniknęła, a callback nadal uruchomił śmiech sąsiada.
- **Propozycja**  W chwili wykonania sprawdzać, czy źródło jest obecne i nadal widoczne w zasięgu zdarzenia.

### P-893 · Pokaz „Ostatni Termin (18+)” · Obojętne zdarzenie wywołuje złość u swojej ofiary

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): zdarzenie o wadze 0 nie wywołuje reakcji u nikogo.

- **Kod**  [reakcje.js:20–26](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/reakcje.js#L20-L26) i [wagi.js:1–5](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/wagi.js#L1-L5)
- **Przyczyna i skutek**  Dla ofiary lokalna gałąź rozróżnia jedynie wagę dodatnią i resztę. Zdarzenie o wadze zero dostaje negatywną reakcję i zmianę nastroju.
- **Potwierdzenie**  Przy wadze 0 i ofierze wskazującej badaną osobę zarejestrowano `zlosc`.
- **Propozycja**  Zignorować zerową wagę albo jawnie ustalić próg reakcji negatywnej także dla ofiary.

### P-894 · Pokaz „Ostatni Termin (18+)” · Nieznane nazwy w tabelach wag i priorytetów mogą oddać funkcję zamiast liczby

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): obie tabele czytają tylko własne klucze.

- **Kod**  [priorytety.js:12–16](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/priorytety.js#L12-L16) i [wagi.js:7–13](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/wagi.js#L7-L13)
- **Przyczyna i skutek**  Odczyt zwykłych obiektów dopuszcza klucze z prototypu. Dziedziczony element omija wartość domyślną i późniejsze obliczenia nie dostają liczby.
- **Potwierdzenie**  `prio('constructor')` oraz `waga({typ:'constructor'})` zwróciły funkcje.
- **Propozycja**  Sprawdzać własne klucze lub użyć tabel bez prototypu.

### P-895 · Pokaz „Ostatni Termin (18+)” · Bezpośrednie nadanie celu pomija wspólną skalę priorytetów

> ✅ **Prawdziwe częściowo, naprawione** (0.12.2, 2026-12-31): `cel()` celowo nadaje zadanie bez pytania (poranek, wezwania, scenariusze), ale sześć miejsc powinno było pytać o ważność i nie pytało: pomoc nieprzytomnemu, oglądanie huku, donos, wypytywanie, rachunek i plan złoczyńcy. Teraz pytają.

- **Kod**  [priorytety.js:1–16](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/priorytety.js#L1-L16) i [ludnosc.js:85–87](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/ludnosc.js#L85-L87)
- **Przyczyna i skutek**  Funkcja tworząca cel od razu zwalnia poprzednią rezerwację i podmienia aktualny wpis. Nie rozróżnia nadania zadania o niższym priorytecie od jawnego wymuszenia.
- **Potwierdzenie**  Bezpośrednie nadanie celu `rozmowa` podmieniło `ucieka`, mimo różnicy 15 wobec 95 na skali.
- **Propozycja**  Rozdzielić próbę przerwania aktualnego celu od jawnej podmiany, której potrzebują reset i niektóre scenariusze.

### P-896 · Pokaz „Ostatni Termin (18+)” · Zerowy krok sterowania tłumem wpisuje NaN do prędkości

> ✅ **Prawdziwe w kodzie, w grze nie występuje; zabezpieczone** (0.12.2, 2026-12-31): gra nie woła kroku o zerowym czasie, a sama funkcja kończy się teraz bez zmian.

- **Kod**  [tlum.js:14–17](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/tlum.js#L14-L17) i [tlum.js:21–27](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/tlum.js#L21-L27)
- **Przyczyna i skutek**  Krok może nie przesunąć postaci, ale zapis prędkości nadal dzieli przez dt. NaN może później trafić do przewidywania ruchu innych postaci.
- **Potwierdzenie**  Dla `dt = 0` pozycja pozostała w miejscu, a `vx` stało się NaN.
- **Propozycja**  Wyjść przed zmianą stanu, jeśli dt jest zerowe, ujemne lub niefinitywne.

### P-897 · Pokaz „Ostatni Termin (18+)” · Długi krok tłumu może ominąć cienką przeszkodę między próbkami

> ✅ **Prawdziwe w kodzie, w grze nie występuje; zabezpieczone** (0.12.2, 2026-12-31): najdłuższy krok w grze to 0,37 m, sprawdzany był też jego środek, a ściany na tej mapie są grubsze niż połowa. Odcinek jest teraz sprawdzany co 10 cm.

- **Kod**  [tlum.js:21–27](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/tlum.js#L21-L27)
- **Przyczyna i skutek**  Sprawdzany jest koniec i środek odcinka. Przeszkoda między tymi próbkami może pozostać niezauważona.
- **Potwierdzenie**  Kontrolowany krok 0,3 s przesunął postać od 0 do 1,5 m przez przeszkodę od 0,85 do 1,02 m. Próba dotyczy funkcji sterowania z dłuższym krokiem niż typowa klatka gry.
- **Propozycja**  Sprawdzać odcinek ciągle lub dzielić go zgodnie z wielkością komórek nawigacji.

### P-898 · Pokaz „Ostatni Termin (18+)” · Automatyczna jakość odzyskuje rozdzielczość bez przywrócenia odbić i promieni

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): odbicia i promienie wracają po rozdzielczości. Przy okazji: na ekranie 60 Hz jakość w ogóle nie wracała, bo próg wymagał ponad 80 klatek na sekundę; teraz wystarcza równe 60 przez kilka sekund. Po trzech nieudanych powrotach jakość zostaje niższa.

- **Kod**  [gra.js:164](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/gra.js#L164) i [gra.js:206](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/gra.js#L206)
- **Przyczyna i skutek**  Wolniejsze klatki mogą wyłączyć SSR i promienie. Gałąź odzyskiwania zwiększa wyłącznie skalę obrazu, więc efekty pozostają wyłączone mimo ustabilizowania wydajności.
- **Potwierdzenie**  Po sekwencji długich i krótkich klatek skala wróciła do 1, a SSR i promienie nadal były wyłączone.
- **Propozycja**  Przy stabilnych krótkich klatkach przywracać efekty stopniowo, respektując ustawienia użytkownika.

### P-899 · Pokaz „Ostatni Termin (18+)” · Wyjątek przewijania zostawia grę w trybie skróconej symulacji

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): znaczniki sprzątają się zawsze, a błąd kończy przewijanie zamiast powtarzać się co klatkę.

- **Kod**  [gra.js:140–143](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/gra.js#L140-L143) i [gra.js:185–189](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/gra.js#L185-L189)
- **Przyczyna i skutek**  Flagi skróconej symulacji są czyszczone dopiero po pętli. Błąd w którymś kroku omija ten fragment, zmieniając zachowanie komunikatów i obsługi zajęć.
- **Potwierdzenie**  Kontrolowany wyjątek w kroku ludności pozostawił `simLeft` i `G.skok` ustawione.
- **Propozycja**  Sprzątać flagi w `finally`, a w obsłudze błędu także zwolnić oczekujące przewijanie i zgłosić godzinę zatrzymania.

### P-900 · Pokaz „Ostatni Termin (18+)” · Galeria pokazuje zdjęcia, których nie udało się zapisać

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): gracz widzi, ile zdjęć się zapisało, a pozostałe mają podpis „Tylko do zamknięcia strony”.

- **Kod**  [aparat.js:11–13](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/aparat.js#L11-L13) i [aparat.js:22–29](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/aparat.js#L22-L29)
- **Przyczyna i skutek**  Po przekroczeniu pojemności zapis zmniejsza pakiet bez aktualizacji listy w pamięci. Komunikat dla gracza nie podaje, ile zdjęć faktycznie zostanie po odświeżeniu.
- **Potwierdzenie**  Przy czterech zdjęciach i limicie na dwa przeglądarka przyjęła tylko dwa. Galeria nadal wskazywała cztery.
- **Propozycja**  Pokazywać wynik zapisu i oznaczać zdjęcia dostępne tylko do końca sesji albo odpowiednio aktualizować listę.

### P-901 · Pokaz „Ostatni Termin (18+)” · Rozmowy z tła blokują gotową do odtworzenia mowę na zajęciach

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): razem z P-883: wykład zabiera miejsce rozmowie w tle.

- **Kod**  [glos.js:15–16](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L15-L16) i [glos.js:22–26](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L22-L26)
- **Przyczyna i skutek**  Priorytety porządkują zadania syntezy, ale odtwarzanie nie odbiera miejsca niższym priorytetom. Trzy głosy w tle mogą zająć całą pulę potrzebną wykładowcy.
- **Potwierdzenie**  Uruchomiono trzy głosy w tle, potem dostarczono gotowy bufor dla wykładowcy. Wszystkie aktywne głosy nadal miały priorytet 0.
- **Propozycja**  Pozwolić priorytetowi zajęć zarezerwować miejsce lub stosować kontrolowane przerwanie najcichszego głosu w tle.

### P-902 · Pokaz „Ostatni Termin (18+)” · Przyspieszenie gry nie anuluje aktywnych kwestii syntezatora systemowego

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): przekroczenie progu tempa ucisza też syntezator przeglądarki.

- **Kod**  [dzwiek.js:26–35](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/dzwiek.js#L26-L35) i [gra.js:163](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/gra.js#L163)
- **Przyczyna i skutek**  Po zmianie tempa zatrzymywana jest kolejka Piper, a zdania rozpoczęte w syntezatorze przeglądarki nadal trwają. Warunek tempa obejmuje tylko wybór nowych wypowiedzi.
- **Potwierdzenie**  Podstawiony syntezator miał aktywną i oczekującą kwestię. Krok przy tempie ×5 nie wywołał `cancel()`.
- **Propozycja**  Zatrzymywać oba źródła mowy po przekroczeniu progu tempa, najlepiej w chwili zmiany ustawienia.

### P-903 · Pokaz „Ostatni Termin (18+)” · Wyjątek ścieżki Piper pomija dostępny głos systemowy

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): głos z vloga i syntezator mają osobną obsługę błędów.

- **Kod**  [dzwiek.js:26–29](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/dzwiek.js#L26-L29) i [glos.js:15–16](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L15-L16)
- **Przyczyna i skutek**  Wybór obu źródeł jest w jednym bloku try. Wyjątek Piper trafia bezpośrednio do końcowego catch, więc następna ścieżka nie ma szansy przejąć wypowiedzi.
- **Potwierdzenie**  Podstawiony Piper zgłosił wyjątek, a odpowiedni głos systemowy nie dostał żadnej kwestii.
- **Propozycja**  Obsłużyć próbę Piper osobno i po jej błędzie przejść do syntezatora systemowego.

### P-904 · Pokaz „Ostatni Termin (18+)” · Karetka z nieaktualną osobą w kolejce może przerwać symulację

> ✅ **Prawdziwe w kodzie, w grze nie występuje; zabezpieczone** (0.12.2, 2026-12-31): nikt nie znika z listy osób w trakcie gry. Karetka po nieznaną osobę teraz po prostu odjeżdża.

- **Kod**  [karetka.js:36–38](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/karetka.js#L36-L38) i [karetka.js:46–59](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/karetka.js#L46-L59)
- **Przyczyna i skutek**  Przy przydzieleniu karetki sprawdza się, czy osoba została zabrana, lecz brak osoby też przechodzi ten warunek. Późniejsze etapy odczytują pola osoby bez sprawdzenia.
- **Potwierdzenie**  Krok stanu badania dla identyfikatora, którego nie ma w obsadzie, rzucił wyjątek przy odczycie `wolno`.
- **Propozycja**  Weryfikować osobę przy pobraniu z kolejki i wygaszać zlecenie, jeżeli osoba przestała istnieć.

### P-905 · Pokaz „Ostatni Termin (18+)” · Przerwany przydział buforów rozdzielczości pozostawia zwolnione cele renderowania

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): najpierw powstaje cały nowy zestaw buforów, potem znika stary. Zwykłą zmianę rozmiaru sprawdzono w Chromium, samą awarię przydziału tylko w kodzie.

- **Kod**  [obraz.js:34–40](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/obraz.js#L34-L40)
- **Przyczyna i skutek**  Nowy rozmiar staje się bieżący przed zwolnieniem i stworzeniem buforów. Wyjątek podczas alokacji sprawia, że ponowna próba dla tego rozmiaru wychodzi przed odbudową.
- **Potwierdzenie**  Po poprawnym starcie wymuszono błąd tworzenia pierwszego większego celu. Ponowienie dla 1200 × 500 zachowało referencje do uprzednio zwolnionych buforów.
- **Propozycja**  Alokować nowe cele do tymczasowego zestawu. Po udanej budowie zatwierdzić rozmiar i zakończyć życie poprzednich buforów.

### P-906 · Pokaz „Ostatni Termin (18+)” · Ponowne użycie tej samej kwestii wycisza kolejnego rozmówcę

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): pomijane jest tylko odświeżenie tego samego okna, na przykład po zmianie języka.

- **Kod**  [okna.js:39–41](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/okna.js#L39-L41)
- **Przyczyna i skutek**  Ochrona przed ponownym odczytem dialogu porównuje referencję tablicy z tekstem bez uwzględnienia rozmówcy i identyfikatora dialogu.
- **Potwierdzenie**  Dwóm rozmówcom kolejno przekazano tę samą tablicę. Tylko pierwsza osoba dostała wywołanie mowy.
- **Propozycja**  Odróżniać ponowne rysowanie tego samego okna od otwarcia nowego okna, np. po identyfikatorze instancji.

### P-907 · Pokaz „Ostatni Termin (18+)” · Nieznana nazwa reakcji może zakończyć się wyjątkiem zamiast odmową

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): nieznana nazwa daje `false`.

- **Kod**  [reakcje.js:7–17](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/reakcje.js#L7-L17)
- **Przyczyna i skutek**  Tablica nazw jest zwykłym obiektem. Dziedziczony element przechodzi sprawdzenie istnienia, choć nie ma tablicy czasu animacji.
- **Potwierdzenie**  `reaguj(a, 'constructor')` zgłosiło wyjątek przy przygotowywaniu czasu reakcji.
- **Propozycja**  Sprawdzać własne nazwy albo użyć rejestru bez prototypu. Wadliwy typ powinien zwrócić `false` bez zmiany stanu.

### P-908 · Pokaz „Ostatni Termin (18+)” · Rozpoczęta synteza poprzedniej zapowiedzi blokuje pilną kwestię bez limitu jej wykonania

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): obejmuje to ten sam limit 20 s co P-880. Rozpoczęta zapowiedź się dokańcza, bo ponowne wczytanie modeli trwałoby dłużej.

- **Kod**  [glos.js:15–19](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L15-L19) i [glos.js:24–29](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L24-L29)
- **Przyczyna i skutek**  Zapowiedź otrzymuje niski priorytet tylko do czasu wysłania. Po wysłaniu nie można jej przerwać, a zastąpienie zapowiedzi usuwa wyłącznie wpis z listy.
- **Potwierdzenie**  Zadanie zapowiedzi można usunąć przez `hush()`, lecz dopóki worker nie odpowie, zajęty uchwyt nadal wskazuje zapowiedź i kwestie gracza nie są wysyłane.
- **Propozycja**  Dla zapowiedzi użyć ograniczonego czasu pracy lub osobnej kolejki z możliwością przerwania i nadrobienia pod presją.

### P-909 · Pokaz „Ostatni Termin (18+)” · Przepełniona kolejka głosów zgłasza sukces mimo odrzucenia kwestii

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): wynik mówi teraz, czy kwestia czeka, przepada czy nie ma głosu. Cisza przy pełnej kolejce jest zamierzona (tłum ma szumieć), ale słowa do gracza już nie przepadają: nowa kwestia zastępuje czekającą.

- **Kod**  [glos.js:19–21](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/glos.js#L19-L21) i [dzwiek.js:26–28](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/dzwiek.js#L26-L28)
- **Przyczyna i skutek**  Mechanizm zwraca `true` także przy odmowie dodania do kolejki. Dla interfejsu dźwięku oznacza to przejęcie wypowiedzi, więc gracz nie dostaje ani głosu z Piper, ani głosu zapasowego.
- **Potwierdzenie**  Trzecie zdanie tej samej osoby zwróciło `true`, mimo że zapisane były wyłącznie pierwsze dwie kwestie.
- **Propozycja**  Ustalić osobny wynik dla zaakceptowanego zdania i decyzji o jego odrzuceniu. Wywołujący może wtedy jawnie wybrać ciszę lub głos zapasowy.

### Zakres prób wersji 0.7.0

P-877–P-909 obejmują 33 ustalenia w głosach i wymowie, reakcjach postaci, priorytetach i ruchu tłumu, obsłudze galerii, karetek i grafiki. W źródle pokazu widnieje wersja 0.7.0. Kontrole `main` w trakcie pracy wskazały ten sam commit. [Badany commit](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/af7979fb2060dc76daab0f5afacb487ed0600c9f).

Próby wykonano w Node.js na funkcjach projektu, z podstawionymi komunikatami workera, węzłami audio, rendererem i pamięcią przeglądarki. Dane Three.js użyte do prób pomocniczych pochodziły z r186. Pełny przebieg interfejsu, słyszalny wynik syntezy Piper i działanie WebGL pozostają poza zakresem.

- **P-854, P-858 i P-860** nadal występują w tych samych próbach. Zapis z nieprawidłową listą osób rzuca błąd podczas wczytania, trasa kończy się w zablokowanym punkcie, a dwa odczyty muru odejmują HP dwa razy. [gra.js:135–137](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/gra.js#L135-L137), [plan.js:126–137](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/plan.js#L126-L137), [szkody.js:34–41](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/szkody.js#L34-L41).

Kolejny numer to **P-910**.
