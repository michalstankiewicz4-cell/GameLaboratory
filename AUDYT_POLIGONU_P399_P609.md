# Audyt GameLaboratory · P-399–P-609

Kontynuacja [raportu P-01–P-398](AUDYT_POLIGONU.md). Zgłoszenia opisują zachowanie w badanych wersjach. Informacje z ponownych prób są pod odpowiednimi zgłoszeniami.

- [Ustalenia P-399–P-609](#ustalenia)
- [Zakres prób i ponowna weryfikacja](#zakres-prób-i-ponowna-weryfikacja)
- [Kraina Wulkanu · propozycje optymalizacji](#kraina-wulkanu--propozycje-optymalizacji)

## Stan napraw

Zgłoszenia sprawdza i naprawia Claude. Wynik jest pod nagłówkiem zgłoszenia: ✅ prawdziwe i naprawione, ❌ nieprawdziwe (z powodem), ⏸ do decyzji właściciela. Naprawione błędy pilnują próby w `tools/quality/tests/` (`p401.mjs`, `p529.mjs`, `scene.mjs`, `tools.mjs`); poprawki samych stron sprawdzono w kodzie i otwierając strony w przeglądarce.

- 2026-12-29 (0.216.2): 210 z 211 naprawione, nieprawdziwych 0, do decyzji właściciela 1 (P-527: co zrobić z kupionym ulepszeniem, gdy zmienią się wymagania drzewka). Propozycje optymalizacji Krainy Wulkanu na końcu raportu nie są zgłoszeniami błędów i nie zostały wprowadzone.

## Ustalenia

### P-399 · Pusty wpis na liście napisów przerywa wczytywanie filmu

> ✅ **Prawdziwe, naprawione wcześniej** (sprawdzone 2026-12-29): pusty wpis dostaje domyślną treść (naprawa P-124).

- **Kod**  [js/render/film/edit.js:116–137](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/912d5094d3af570f221cfd86971434af608e0625/js/render/film/edit.js#L116-L137).
- **Przyczyna i skutek**  `normalizeProject()` przekazuje każdy element `titles` do `normalizeTitle()`. Argument domyślny chroni przed `undefined`, a `null` nadal powoduje odczyt pola na pustej wartości. Taki JSON nie wczyta się w Studiu.
- **Potwierdzenie w Node.js**  `normalizeProject({ titles: [null] })` zgłosiło `TypeError` przy `text` w rzeczywistym module.
- **Propozycja**  Walidować elementy tablicy przed normalizacją i podać indeks problematycznego napisu albo pominąć wpis zgodnie z kontraktem importu.
- **Ponowna weryfikacja**  Na [`1f7b05e`](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/1f7b05e698aaaf23369a0f54ce98e86fc6a348e3) ten sam projekt wczytuje się bez wyjątku. `null` przyjmuje domyślną treść i ustawienia napisu.

### P-400 · Kompilacja scenariusza umieszcza dialog daleko poza końcem filmu

> ✅ **Prawdziwe, naprawione wcześniej** (sprawdzone 2026-12-29): długość ujęcia jest ograniczana przed liczeniem osi scenariusza.

- **Kod**  [js/render/film/script.js:62–90](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/912d5094d3af570f221cfd86971434af608e0625/js/render/film/script.js#L62-L90), [js/render/film/edit.js:86–103](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/912d5094d3af570f221cfd86971434af608e0625/js/render/film/edit.js#L86-L103), [js/labs/film-studio/film-studio.js:527–538](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/912d5094d3af570f221cfd86971434af608e0625/js/labs/film-studio/film-studio.js#L527-L538).
- **Przyczyna i skutek**  Kompilator wylicza czasy kolejnych ujęć, dialogów i slajdów z surowej długości ujęcia. Przy wczytywaniu ujęcie powyżej 600 s dostaje domyślne 4 s, a czasy zależnych elementów utrzymują poprzednią oś.
- **Potwierdzenie w Node.js**  Scenariusz z pierwszym ujęciem 601 s i kwestią w drugim skompilował kwestię na 601,45 s. Po normalizacji film trwał 5,85 s. W obliczeniu użyłem jednej sekundy jako zadanego czasu próbnej kwestii.
- **Propozycja**  Stosować ten sam zakres długości przed obliczeniem osi scenariusza i przed wczytaniem albo jawnie przerwać kompilację z numerem ujęcia.
- **Ponowna weryfikacja**  Na [`1f7b05e`](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/1f7b05e698aaaf23369a0f54ce98e86fc6a348e3) pierwsze ujęcie ma 600 s, kwestia zaczyna się przy 600,45 s, a cały film trwa 601,85 s. Ten scenariusz działa po zmianie Claude’a.

### P-401 · Prowadzący przeskakuje po wydaniu drugiego polecenia w trakcie marszu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): polecenie wydane w trakcie marszu czeka, aż prowadzący dojdzie; cięcie na fotel działa od razu.

- **Kod**  [js/labs/film-studio/host-moves.js:12–32](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/912d5094d3af570f221cfd86971434af608e0625/js/labs/film-studio/host-moves.js#L12-L32).
- **Przyczyna i skutek**  Następny marsz startuje w zadanym miejscu docelowym poprzedniego, nawet gdy ten jeszcze trwa. Taka zmiana może nie pojawić się na liście skoków wykorzystywanej przez narzędzia Studia.
- **Potwierdzenie w Node.js**  Polecenia `screen` w 0 s, `front` w 1 s i `side` w 1,2 s wywołały zmianę pozycji o ok. 3,19 m na granicy 1,2 s. Oba odczyty były oznaczone jako marsz, a `jumps` nie obejmowało tej granicy.
- **Propozycja**  Zacząć następny ruch w obliczonej pozycji i orientacji postaci albo kolejno odtwarzać polecenia, dokumentując wybraną zasadę.

### P-402 · Ponowne wczytanie slajdu nie ponawia jednorazowego błędu obrazu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): obrazek, który się nie wczytał, jest pobierany jeszcze raz przy następnym wczytaniu slajdu.

- **Kod**  [js/labs/film-studio/screen-slides.js:5–20](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/912d5094d3af570f221cfd86971434af608e0625/js/labs/film-studio/screen-slides.js#L5-L20).
- **Przyczyna i skutek**  Mapa zachowuje obiekt obrazu z flagą `bad`. Ponowne załadowanie slajdu odczytuje ten sam obiekt, więc dostępny już plik może pozostać pusty do ponownego utworzenia sceny.
- **Potwierdzenie w Node.js**  Po jednym zasymulowanym błędzie `Image.onerror` ponownie wykonałem `load()` z tym samym slajdem. Licznik żądań pozostał równy 1.
- **Propozycja**  Rozróżniać wczytywanie, sukces i błąd. Ponowna jawna próba może odtworzyć wpis cache oznaczony jako błąd.

### P-403 · Jednorazowy błąd pobrania głosu blokuje pakiet na resztę sesji

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): nieudana próba nie zostaje w pamięci; złożenie scenariusza albo otwarcie filmu pobiera głos ponownie.

- **Kod**  [js/audio/voice/voice-pack.js:6–19](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/912d5094d3af570f221cfd86971434af608e0625/js/audio/voice/voice-pack.js#L6-L19).
- **Przyczyna i skutek**  Po błędzie obietnica zwracająca `null` pozostaje w cache, a `packNow()` dostaje zapisany brak głosu. Ponowne otwarcie tego samego scenariusza nie podnosi nagrania i Studio korzysta z głosu liczonego.
- **Potwierdzenie w Node.js**  Pierwsza próba otrzymała symulowane HTTP 503. Po zmianie `fetch()` na poprawną odpowiedź kolejne `loadPack()` ponownie dało `null`, a licznik żądań wynosił 1.
- **Propozycja**  Trzymać osobno poprawne wyniki i trwające pobrania. Po przejściowym błędzie pozwalać na ponowienie podczas jawnego wczytania projektu.

### P-404 · Starszy scenariusz może zastąpić nowszy po załadowaniu głosu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): starszy scenariusz nie zastępuje nowszego ani filmu otwartego w czasie pobierania głosu.

- **Kod**  [js/labs/film-studio/film-studio.js:524–546](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/912d5094d3af570f221cfd86971434af608e0625/js/labs/film-studio/film-studio.js#L524-L546).
- **Przyczyna i skutek**  Kompilacja z pakietem nagrań czeka na pobranie bez sprawdzenia, czy w międzyczasie użytkownik uruchomił następną kompilację. Gdy oczekiwanie się kończy, `assemble()` ładuje wcześniejszy projekt i może zmienić komunikat na starszy.
- **Potwierdzenie w Node.js**  Zatrzymałem obietnicę pakietu dla pierwszego scenariusza i uruchomiłem drugi, bez oczekiwania. Po odblokowaniu dziennik wywołań `assemble()` miał kolejność `newer`, `older`.
- **Propozycja**  Przypisać numer operacji do kompilacji i sprawdzać go po pobraniu przed zmianą projektu i jego komunikatów.

### P-405 · Zmiana czasu slajdu może ukryć następny slajd

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): po zmianie czasu slajdy są porządkowane, a zaznaczenie zostaje przy edytowanym.

- **Kod**  [js/labs/film-studio/film-studio.js:286–300](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/912d5094d3af570f221cfd86971434af608e0625/js/labs/film-studio/film-studio.js#L286-L300), [js/labs/film-studio/screen-slides.js:29–33](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/912d5094d3af570f221cfd86971434af608e0625/js/labs/film-studio/screen-slides.js#L29-L33).
- **Przyczyna i skutek**  Pole czasu modyfikuje wartość w istniejącym slajdzie bez ponownego sortowania. Renderer przestaje szukać przy pierwszym późniejszym wpisie i może pominąć slajdy, które powinny być już wyświetlone.
- **Potwierdzenie w Node.js**  Obsługa UI przesunęła pierwszy slajd z 0 do 8 s, zostawiając drugi w 5 s i listę `[8, 5]`. Rzeczywisty renderer przy 6 s narysował tytuł filmu zamiast drugiego slajdu.
- **Propozycja**  Porządkować i normalizować slajdy po zmianie czasu. Zachować zaznaczenie przez tożsamość edytowanego slajdu po zmianie jego pozycji na liście.

### P-406 · Minimalny czas napisu pozwala mu zachodzić na kolejny

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): napis kończy się najpóźniej z początkiem następnego i z cięciem; 0,3 s tylko, gdy się mieści.

- **Kod**  [js/labs/film-studio/engine.js:53–64](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/912d5094d3af570f221cfd86971434af608e0625/js/labs/film-studio/engine.js#L53-L64).
- **Przyczyna i skutek**  Docelowy koniec jest ograniczony początkiem kolejnego napisu, ale potem kod rozszerza wynik do co najmniej 0,3 s. Krótkie odstępy po imporcie lub ręcznej edycji mogą zostawić dwa podpisy w tym samym miejscu.
- **Potwierdzenie w Node.js**  Pierwszy podpis w 1,00 s dostał koniec 1,30 s, choć drugi zaczynał się w 1,15 s. Próba używała rzeczywistych funkcji `lineTitles()` i `subtitles()`.
- **Propozycja**  Traktować rozpoczęcie następnego podpisu i granicę cięcia jako górne ograniczenie. Przy bardzo krótkim odstępie połączyć tekst, skrócić czas lub pominąć kartę.

### P-407 · Wymiana atrybutu pozycji może zostawić nieaktualny LOD

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): pamięć uproszczeń zna też tożsamość buforów, nie tylko ich wersje.

- **Kod**  [js/render/simplify.js:13–22](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/simplify.js#L13-L22).
- **Przyczyna i skutek**  Sygnatura pamięci podręcznej uwzględnia numery wersji atrybutów. Nowy atrybut zwykle też zaczyna od wersji 0, więc wymiana całego bufora może odzyskać stare uproszczenie. To przypadek odrębny od zmiany bufora w miejscu w P-214.
- **Potwierdzenie w Node.js**  W rzeczywistym Three.js zamieniłem atrybut na klon z pozycjami przesuniętymi o 12 m. Obie wersje atrybutu miały numer 0. Uproszczona bryła wróciła z tym samym obiektem i maks. X = 1,5 m, choć nowy atrybut sięgał X = 14 m.
- **Propozycja**  Uwzględnić przy sprawdzaniu cache tożsamość każdego atrybutu i indeksu wraz z jego wersją.

### P-408 · Uproszczenie LOD przywraca trójkąty wyłączone przez drawRange

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): liczone są trójkąty z aktywnego zakresu rysowania i grup.

- **Kod**  [js/render/simplify.js:28–45](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/simplify.js#L28-L45).
- **Przyczyna i skutek**  Generator przebiega pełny indeks lub grupy i tworzy geometrię z domyślnym zakresem rysowania. Model może w oddali pokazać fragmenty, które na bliższym poziomie są poza aktywnym zakresem.
- **Potwierdzenie w Node.js**  Płaszczyzna z `setDrawRange(0, 3)` wystawiała jeden trójkąt. Uproszczenie zwróciło 54 indeksy z nieograniczonym `drawRange.count`.
- **Propozycja**  Ograniczyć wejściowe trójkąty do przecięcia aktywnego zakresu i grup. Przy zmianie zakresu unieważniać powiązane wyniki cache.

### P-409 · Wygładzone normalne mogą zwinąć UV trójkąta z kilkoma materiałami

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): także przy kilku materiałach trójkąt ma jeden rzut (podział według kafelka, potem według osi).

- **Kod**  [js/render/materials/metric-uv.js:23–35](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/materials/metric-uv.js#L23-L35), [js/render/materials/metric-uv.js:85–102](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/materials/metric-uv.js#L85-L102).
- **Przyczyna i skutek**  Siatka z pojedynczym materiałem rozdziela osie według płaszczyzn trójkątów. Wariant z tablicą materiałów używa normalnych wierzchołków. Na wspólnej krawędzi każdy wierzchołek może wybrać inną oś, a odwzorowanie trójkąta może zapaść się do odcinka.
- **Potwierdzenie w Node.js**  Dwa prostopadłe trójkąty ze wspólnymi wygładzonymi wierzchołkami. Dwukrotność pola UV pierwszego trójkąta wyniosła 1 dla pojedynczego materiału i 0 dla dwóch grup z takim samym kafelkiem.
- **Propozycja**  Rozdzielać według łącznego klucza osi rzutu i kafelka. Zachować własne UV grup bez MatKit.

### P-410 · Ustawienie filtrowania 16× nie podnosi filtrowania tekstur MatKit z 8×

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): filtrowanie tekstur MatKit wynika zawsze z bieżących ustawień i karty.

- **Kod**  [js/render/materials/matkit.js:300–304](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/materials/matkit.js#L300-L304), [js/render/game-graphics.js:45–52](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/game-graphics.js#L45-L52), [js/render/quality.js:34–39](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/quality.js#L34-L39).
- **Przyczyna i skutek**  MatKit tworzy tekstury z filtrowaniem bieżącej jakości. `refresh()` traktuje tę wartość jak maksymalną wartość dozwoloną przez autora mapy. Późniejsze zwiększenie jakości może zostać obcięte, mimo że karta i tekstura dopuszczają więcej.
- **Potwierdzenie w Node.js**  Tekstura z początkowym filtrowaniem 8 przechodzi przy niskiej jakości na 1. Po wybraniu 16 i zadeklarowaniu limitu karty 16 wraca jedynie do 8.
- **Propozycja**  Przechowywać odrębnie cel autora tekstury i wartość wyliczoną z jakości. Dla tekstur MatKit ponownie wyliczać filtrowanie z bieżących ustawień i możliwości karty.

### P-411 · Nieudany start workera MatKit pozostawia niedziałający wątek w puli

> ✅ **Prawdziwe, naprawione wcześniej** (sprawdzone 2026-12-29): wątek, który się nie uruchomił, nie wraca do puli, a zadania są liczone na stronie (naprawa N-430).

- **Kod**  [js/render/materials/matkit.js:311–328](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/materials/matkit.js#L311-L328).
- **Przyczyna i skutek**  `onerror` wraca z workerem do kolejki wolnych bez rozróżnienia błędu zadania i błędu uruchomienia modułu. Jeśli worker nie obsługuje już wiadomości, przyjmie następne zlecenie bez odpowiedzi. `texturesReady()` może wtedy nigdy się nie zakończyć.
- **Potwierdzenie w Node.js**  Podstawiłem worker, który raz zgłasza błąd inicjalizacji i później nie obsługuje wiadomości. Następne zlecenie wysłano do tej samej instancji, a `texturesReady()` pozostało nierozwiązane.
- **Propozycja**  Po błędzie inicjalizacji zakończyć workera i usunąć go z puli. Wprowadzić ograniczone ponowienia albo jawnie przejść na ścieżkę synchroniczną i rozliczyć oczekujące zlecenia.

### P-412 · MatKit nadal podmienia mapy materiału po jego zwolnieniu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zwolnienie materiału unieważnia jego zadanie w wątku.

- **Kod**  [js/render/materials/matkit.js:331–342](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/materials/matkit.js#L331-L342), [js/render/materials/matkit.js:352–355](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/materials/matkit.js#L352-L355).
- **Przyczyna i skutek**  `dispose()` zwalnia materiał i tekstury, ale niedokończona praca nadal trzyma do nich odwołania. Po odpowiedzi z wątku przepisuje bufory i oznacza mapy jako zmienione, mimo że odbiorca je już zwolnił.
- **Potwierdzenie w Node.js**  Po `dispose()` zarejestrowałem zdarzenie zwolnienia tekstury. Późniejszy komunikat atrapy workera podmienił pierwszy bajt na 99. Potwierdzenie dotyczy bufora CPU, a rzeczywiste zachowanie pamięci GPU pozostaje bez pomiaru.
- **Propozycja**  Unieważniać zlecenie przy zwolnieniu materiału. Gdy już pracuje, rozliczyć je po odebraniu odpowiedzi bez aktualizacji map.

### P-413 · Eksport mapy materiału odczytuje nazwę z późniejszych ustawień

> ✅ **Prawdziwe, naprawione wcześniej** (sprawdzone 2026-12-29): nazwa pliku powstaje razem z podglądem map.

- **Kod**  [js/labs/materials/materials.js:173–184](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/materials/materials.js#L173-L184).
- **Przyczyna i skutek**  Kliknięcie zapisuje płótno bieżącej mapy, natomiast asynchroniczny callback `toBlob()` czyta rodzaj i ziarno z aktualnego `def`. Zmiana materiału w trakcie kodowania podpisuje zapis starą treścią i nową nazwą.
- **Potwierdzenie w Node.js**  Wstrzymałem callback zapisu mapy płyty, przełączyłem materiał na drewno z ziarnem 15 i wznowiłem zapis. Dane płyty trafiły do `material-wood-albedo-15.png`.
- **Propozycja**  Zapamiętać nazwę i opis płótna przy tworzeniu podglądu albo przed rozpoczęciem eksportu. Powiązać je z renderem, który dostarczył mapę.

### P-414 · Pomiar kosztu skali grafiki nie porównuje skrajnych wartości, gdy startuje ze środka

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): mierzone są oba końce opcji; koniec równy obecnej wartości bierze pomiar wyjściowy.

- **Kod**  [js/labs/graphics/graphics.js:110–133](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/graphics/graphics.js#L110-L133), [js/core/graphics-options.js:33–41](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/core/graphics-options.js#L33-L41).
- **Przyczyna i skutek**  Opis wyniku interpretuje różnicę jako koszt drogiego końca względem taniego. Wystarczy wartość pośrednia, aby przeliczenie wzięło różnicę między bieżącym ustawieniem a minimum. To dotyczy mierzonej opcji `scale`, odrębnej od `maxRes` z P-365.
- **Potwierdzenie w Node.js**  Próba z kontrolowanym kosztem proporcjonalnym do kwadratu skali dała próbki 1 oraz 0,5 i zapis 0,75, zamiast porównania 2 z 0,5 i różnicy 3,75. Wartości są z licznika testowego, a nie z pomiaru GPU.
- **Propozycja**  Mierzyć oba krańce każdej opcji albo jawnie zapisywać wartości i opisywać wynik jako koszt względem ustawień bazowych.

### P-415 · Dwie soczewki czarnych dziur tracą osobne kolory obręczy

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): każda soczewka ma własną barwę obręczy, dalej w jednym przebiegu.

- **Kod**  [js/render/effects/effects.js:150–155](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/effects/effects.js#L150-L155), [js/render/effects/effects.js:181–198](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/effects/effects.js#L181-L198), [js/render/effects/black-holes.js:127–158](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/effects/black-holes.js#L127-L158), [js/render/effects/black-holes.js:191–226](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/effects/black-holes.js#L191-L226).
- **Przyczyna i skutek**  Biblioteka już łączy soczewki kilku efektów w jednym przebiegu, lecz przekazuje wspólny `ringColor` z pierwszego zestawu. Połączony shader używa tej samej barwy do całej sumy poświaty.
- **Potwierdzenie w Node.js**  Dwa rzeczywiste zestawy z czerwonym i zielonym obramowaniem dały `count=2`, a potok otrzymał jeden kolor czerwony. Sprawdziłem parametry potoku przed wywołaniem WebGL.
- **Propozycja**  Przenieść barwę do danych każdej soczewki i sumować jej światło osobno, zachowując jeden przebieg dla sceny.

### P-416 · Soczewka za kamerą ortograficzną nadal wpływa na obraz

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): w rzucie równoległym odpada wszystko, co jest za bliską płaszczyzną kamery.

- **Kod**  [js/render/effects/black-holes.js:117–148](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/effects/black-holes.js#L117-L148).
- **Przyczyna i skutek**  Głębokość jest sprawdzana tylko dla kamery perspektywicznej. W widoku równoległym położenia za kamerą trafiają do shadera tak samo jak soczewki w kadrze.
- **Potwierdzenie w Node.js**  Przy kamerze ortograficznej skierowanej w stronę ujemnego Z przekazałem soczewkę na `z=3`, za kamerą. Jej licznik w aktywnym przebiegu wyniósł 1.
- **Propozycja**  Odrzucać środki za kamerą w obu trybach. Uwzględnić zasięg płaszczyzn kamery zgodnie z oczekiwanym zachowaniem efektu.

### P-417 · Wyłączenie ogona plazmy wartością zero nadal emituje cząstkę

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zero wyłącza ogon, także przy niższej gęstości efektów.

- **Kod**  [js/render/effects/orbs.js:117–144](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/effects/orbs.js#L117-L144), [js/labs/effects/effects.js:21–31](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/effects/effects.js#L21-L31).
- **Przyczyna i skutek**  Ustawienie `tailPerFrame: 0` mieści się w kontrakcie laboratorium, a aktualizacja podnosi liczbę cząstek do co najmniej 1. Ogon nadal się rysuje w każdej klatce lotu.
- **Potwierdzenie w Node.js**  Kula z `tailPerFrame: 0` po jednym kroku lotu ustawiła zakres rysowania ogona na jeden punkt.
- **Propozycja**  Traktować jawne zero jako wyłączenie. Minimalną liczbę przy mnożeniu jakości stosować wyłącznie do dodatnich wartości.

### P-418 · Zerowa pojemność odłamków i ogona plazmy przerywa działanie efektu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zerowa pojemność to efekt bez cząstek. Próba sprawdza zero w każdym ustawieniu każdego efektu i znalazła jeszcze jeden taki błąd (piorun łańcuchowy, `points`), też naprawiony.

- **Kod**  [js/render/effects/debris.js:6–17](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/effects/debris.js#L6-L17), [js/render/effects/debris.js:30–46](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/effects/debris.js#L30-L46), [js/render/effects/orbs.js:27–34](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/effects/orbs.js#L27-L34), [js/render/effects/orbs.js:49–56](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/effects/orbs.js#L49-L56), [js/labs/effects/effects.js:21–31](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/effects/effects.js#L21-L31).
- **Przyczyna i skutek**  Walidator dopuszcza 0 dla `debris.max` i `orb.tailMax`. Generatory tworzą puste tablice, a przy pierwszej emisji próbują zapisać do nich współrzędne punktu i rzucają wyjątek.
- **Potwierdzenie w Node.js**  `debris.max=0` zgłosiło `RangeError` przy `play()` z publicznego efektu. `orb.tailMax=0` zgłosiło `RangeError` przy pierwszym kroku lotu kuli.
- **Propozycja**  Uzgodnić minimalną pojemność w schemacie i suwakach albo pojemność 0 obsłużyć jako wyłączoną emisję bez zapisu.

### P-419 · Nieskończone ziarno MatKit zmienia materiał po zapisaniu i odczycie

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): ziarno jest skończoną liczbą całkowitą od 1 do 10⁹.

- **Kod**  [js/render/materials/matkit.js:119–130](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/materials/matkit.js#L119-L130), [js/render/materials/matkit.js:134–137](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/materials/matkit.js#L134-L137), [js/labs/materials/materials.js:158–160](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/materials/materials.js#L158-L160).
- **Przyczyna i skutek**  Normalizacja dopuszcza `Infinity` jako ziarno, zarówno z tekstu, jak i z liczby. JSON serializuje tę wartość do `null`, a ponowne wczytanie stosuje ziarno 1. Materiał nie jest odtwarzalny z zapisanego opisu.
- **Potwierdzenie w Node.js**  Przy `seed: 'Infinity'` mapa barwy różniła się od wygenerowanej po rundzie JSON. Po odczycie ziarno zmieniło się na 1, a wynik był zgodny z jawnym ziarnem 1.
- **Propozycja**  Ograniczyć ziarno do skończonych liczb o zdefiniowanym zakresie i normalizować je przed generowaniem oraz zapisem.

### P-420 · Dym lądowy zależy od późniejszej zmiany przekazanej tablicy pozycji

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): tablice położenia i prędkości są kopiowane.

- **Kod**  [js/render/effects/effects.js:84–85](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/effects/effects.js#L84-L85), [js/render/effects/effects.js:113–120](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/effects/effects.js#L113-L120), [js/render/effects/effects.js:139–145](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/effects/effects.js#L139-L145).
- **Przyczyna i skutek**  Długotrwały emiter zachowuje przekazane tablice `at` i `vel` przez referencję. Te same wielkości przekazane jako `Vector3` są kopiowane. Jeśli wywołujący ponownie użyje tablicy współrzędnych, już uruchomiony emiter przejmie jej nowe wartości.
- **Potwierdzenie w Node.js**  Uruchomiłem dym w X=1, zmieniłem tablicę wejściową na X=49 i wykonałem krok. Pierwszą cząstkę zapisano w pobliżu X=49, z odchyleniem od ruchu w tym samym kroku.
- **Propozycja**  Kopiować wejściowe tablice pozycji i prędkości przy `play()`. Jeśli emiter ma śledzić źródło, udostępnić jawny sposób aktualizacji jego położenia.

### P-421 · Przebieg soczewkowania efektów zostawia aktywny cel renderowania ustawiony na ekran

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): obraz trafia do celu ustawionego przed wywołaniem i ten cel wraca, także po błędzie.

- **Kod**  [js/render/effects/black-holes.js:105–116](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/effects/black-holes.js#L105-L116), [js/render/effects/black-holes.js:149–161](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/effects/black-holes.js#L149-L161).
- **Przyczyna i skutek**  Przebieg czarnej dziury bezwarunkowo ustawia `null` po rysowaniu obrazu do tekstury i nie odtwarza celu wywołującego. Dotyczy modułu efektów, niezależnego od potoku kamery z P-366. Wywołanie wewnątrz innego przebiegu może skierować dalsze rysowanie na ekran.
- **Potwierdzenie w Node.js**  Rejestrator startował z aktywnym buforem 32 × 32. Po prawidłowym przebiegu jednej soczewki miał `null`.
- **Propozycja**  Zapamiętać bieżący cel i przywrócić go również po wyjątku. Jawnie określić, do którego celu ma trafić obraz po soczewkowaniu.

### P-422 · Złóż wszystko pozostawia w locie część montowaną wcześniej

> ✅ **Prawdziwe, naprawione wcześniej** (sprawdzone 2026-12-29): „Złóż wszystko” kończy też części w locie (naprawa P-36).

- **Kod**  [js/labs/watchmaker/watchmaker.js:140–167](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/watchmaker/watchmaker.js#L140-L167), [js/labs/watchmaker/watchmaker.js:323–346](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/watchmaker/watchmaker.js#L323-L346).
- **Przyczyna i skutek**  Polecenie natychmiastowego montażu bierze tylko kolejne części od `S.placed`. Część zgłoszona wcześniej z animacją została już zaliczona, choć nadal należy do sceny zamiast do korzenia mechanizmu. Przycisk i API pokazują wtedy gotowy zegarek, ale montaż tej części trwa dalej.
- **Potwierdzenie w Node.js**  Na rzeczywistych procedurach montażu z trzema grupami Three.js uruchomiłem animację pierwszej części, a potem `assemble()`. Licznik pokazał 3, w mechanizmie były 2 grupy i jedna nadal pozostawała w `fly`.
- **Propozycja**  Przy montażu natychmiastowym przepiąć również rozpoczęte części do ich pozycji końcowych i rozliczyć kolejkę lotu przed zgłoszeniem zakończenia.

### P-423 · Nieprawidłowy czas początkowy zostawia wszystkie wskazówki z kątem NaN

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zły czas początkowy jest odrzucany z opisem.

- **Kod**  [js/behaviors/land/mech/watch.js:31–54](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/behaviors/land/mech/watch.js#L31-L54), [js/behaviors/land/mech/watch.js:99–106](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/behaviors/land/mech/watch.js#L99-L106).
- **Przyczyna i skutek**  Publiczna funkcja `createWatch()` waliduje bezwładności, ale parametr `time` od razu trafia do dzielenia z resztą. Wartość nieskończona prowadzi do niefinitywnych kątów przekazywanych modelowi.
- **Potwierdzenie w Node.js**  Użyłem geometrii wychwytu z projektu i wywołałem `createWatch({ time: Infinity, … })`. Kąty sekundnika, wskazówki minutowej i godzinowej były `NaN`.
- **Propozycja**  Wymagać skończonego czasu albo jawnie przejść na czas domyślny, zanim wyliczy się kąty.

### P-424 · Przejście między przybliżonymi monitorami przestawia kamerę od razu

> ✅ **Prawdziwe, naprawione wcześniej** (sprawdzone 2026-12-29): przejście zaczyna się od miejsca, w którym jest kamera; dodana próba.

- **Kod**  [js/render/video/screen-focus.js:24–49](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/video/screen-focus.js#L24-L49).
- **Przyczyna i skutek**  Przy wyborze drugiego monitora aktywne przybliżenie zostawia dotychczasowe `from` i wartość `k=1`. Pętla od razu zastępuje położenie położeniem nowego celu. Przy przerwaniu pierwszego zbliżenia może też zmienić tor skokowo.
- **Potwierdzenie w Node.js**  Dwa monitory umieściłem przy X=0 i X=8. Po dojściu do pierwszego wywołałem `to(drugi)` i `update(0)`. Kamera zmieniła X z 0 na 8 mimo zerowego kroku.
- **Propozycja**  Zapamiętywać bieżącą pozycję jako początek każdego przejścia, z osobnym stanem powrotu do widoku wolnego.

### P-425 · Przybliżenie ekranu pomija skalę monitora

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wymiary ekranu liczone razem ze skalą monitora.

- **Kod**  [js/render/video/screen-focus.js:15–23](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/video/screen-focus.js#L15-L23), [docs/labs/interiors.md:84–94](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/docs/labs/interiors.md#L84-L94).
- **Przyczyna i skutek**  Światowa macierz służy do odczytu środka i kierunku ekranu, ale szerokość i wysokość są brane z danych lokalnych. Przeskalowany monitor może zostać obcięty podczas przybliżenia.
- **Potwierdzenie w Node.js**  Monitor w skali 1 i ten sam monitor w skali 3 dostały tę samą odległość kamery, ok. 0,388 m przy kwadratowym kadrze.
- **Propozycja**  Przeliczyć szerokość i wysokość na podstawie osi ekranu w przestrzeni świata i uwzględnić obie w dopasowaniu kadru.

### P-426 · Wózek kamery zwraca stale początkową pozycję mimo ruchu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): `at` zwraca bieżące miejsce wózka.

- **Kod**  [js/models/studio/cameras.js:45–54](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/models/studio/cameras.js#L45-L54).
- **Przyczyna i skutek**  `Object.assign()` odczytuje getter `at` ze źródła podczas tworzenia obiektu i zapisuje zwykłą wartość 0. `setAt()` aktualizuje domknięcie i model, ale odczyt publicznego `at` pozostaje początkowy.
- **Potwierdzenie w Node.js**  `setAt(0.6)` ustawiło rzeczywiste X wózka na 0,6 m, a `camera.at` nadal zwracało 0.
- **Propozycja**  Zdefiniować getter w zwracanym obiekcie albo skopiować jego deskryptor zamiast wartości.

### P-427 · Ekran studia opuszcza część odświeżeń przy 24 klatkach na sekundę

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): reszta czasu między obrazami zostaje.

- **Kod**  [js/models/studio/screens.js:23–30](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/models/studio/screens.js#L23-L30).
- **Przyczyna i skutek**  `tick()` zeruje cały zgromadzony czas przy każdym rysowaniu. Gdy odstęp klatek nie dzieli się przez okres ekranu, reszta jest tracona. Wariant `showAt()` jest oddzielną ścieżką renderowania.
- **Potwierdzenie w Node.js**  Przez 120 kroków po 1/60 s rzeczywisty ekran wywołał callback 40 razy przy ustawieniu 24 Hz zamiast 48. Ustawienie 15 Hz dało 30 wywołań.
- **Propozycja**  Zachowywać nadmiar czasu nad jednym okresem lub wyprowadzać numer klatki z czasu i częstotliwości.

### P-428 · Nieudane rysowanie ekranu zostawia zapisany stan Canvas i pomija ponowienie

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): stan płótna wraca po wyjątku, a numer klatki jest zapisywany po udanym rysowaniu.

- **Kod**  [js/models/studio/screens.js:23–30](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/models/studio/screens.js#L23-L30).
- **Przyczyna i skutek**  `showAt()` zapisuje numer klatki przed callbackiem, a `restore()` jest dopiero za nim. Jeśli callback zgłosi wyjątek, ten numer nadal blokuje ponowną próbę. Canvas zachowuje dodatkowy zapis stanu. `tick()` także nie przywraca stanu po wyjątku.
- **Potwierdzenie w Node.js**  Callback w pierwszym `showAt(1)` rzucił, a ponowne `showAt(1)` nie weszło do funkcji. Rejestrator Canvas wykazał jedno `save()` bez `restore()`.
- **Propozycja**  Przywracać stan przez `finally`. Zapisywać numer gotowej klatki i oznaczać teksturę jako zmienioną po udanym rysowaniu.

### P-429 · Klawisze WASD nie wyprowadzają z podglądu kamery studyjnej

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): W A S D wychodzi z podglądu do kamery wolnej, tak jak przeciąganie.

- **Kod**  [js/labs/interiors/interiors.js:180–206](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/interiors/interiors.js#L180-L206) i [js/labs/interiors/interiors.js:222–228](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/interiors/interiors.js#L222-L228) oraz [js/labs/shared/orbit.js:31–41](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/shared/orbit.js#L31-L41).
- **Przyczyna i skutek**  Sterowanie klawiaturą działa tylko w gałęzi kamery wolnej. W podglądzie pętla zawsze wywołuje `placeLive()`. Żaden nasłuch klawiatury w laboratorium nie przełącza wtedy na kamerę wolną, choć opis obsługi to zapowiada.
- **Potwierdzenie w Node.js**  Próba pętli z `onAir = 0` wykonała jedno ustawienie kamery studia i zero kroków `orbit.moveKeys()`. Ten sam zegar po `onAir = -1` wykonał krok sterowania i ustawił kamerę wolną.
- **Propozycja**  Gdy pojawi się rzeczywisty ruch WASD, przenieść pozycję i orientację widoku do sterowania wolnego tą samą ścieżką co przy przeciąganiu. Uwzględnić pola formularza.

### P-430 · Przebudowa scenografii pokazuje kamery w trakcie podglądu na żywo

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): po przebudowie studia kamery nadal nie są widoczne w podglądzie.

- **Kod**  [js/labs/interiors/interiors.js:99–126](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/interiors/interiors.js#L99-L126) i [js/labs/interiors/interiors.js:180–187](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/interiors/interiors.js#L180-L187) oraz [js/models/interiors/film-studio.js:75–85](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/models/interiors/film-studio.js#L75-L85).
- **Przyczyna i skutek**  Po zmianie parametru nowy model odtwarza `setLive(onAir)`, które ustawia lampkę kamery. Widoczność urządzeń w kadrze ustawia osobna funkcja wywoływana przy zmianie wybranej kamery.
- **Potwierdzenie w Node.js**  Próba `build()` z aktywną kamerą 1 wykonała `setLive(1)` bez `hideCameras(true)`. Na prawdziwym modelu studia wszystkie cztery obiekty kamer pozostały widoczne po `setLive(1)`. Samo `hideCameras(true)` ukryło wszystkie cztery.
- **Propozycja**  Użyć wspólnej funkcji synchronizującej stan transmisji i widoczność kamer zarówno przy zmianie kamery, jak i po przebudowie studia.

### P-431 · Wyłączona lampa zajmuje miejsce w limicie map cieni

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wybierane są tylko lampy, które świecą i są widoczne.

- **Kod**  [js/render/lamp-shadows.js:15–27](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/lamp-shadows.js#L15-L27) i [js/models/studio/lights.js:4–6](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/models/studio/lights.js#L4-L6).
- **Przyczyna i skutek**  Wybór lamp jest oparty na odległości i poprzednim wyborze. Zgaszone lampy, których model obniża moc do zera i ukrywa światło, nadal mogą wyprzedzić działającą lampę.
- **Potwierdzenie w Node.js**  Dwie rzeczywiste lampy `SpotLight`, limit jednej, bliższa z `visible = false` i mocą zero. Bliższa trafiła do `active`, a dalsza działająca miała `castShadow = false`.
- **Propozycja**  Budować listę kandydatów z lamp świecących i efektywnie widocznych. Gdy lampa zmienia zasilanie, odświeżyć wybór przy najbliższym kroku.

### P-432 · Menedżer cieni nie przywraca ustawień przejętej lampy

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): ustawienia lampy wracają po zwolnieniu, a limit zero gasi zastane cienie.

- **Kod**  [js/render/lamp-shadows.js:15–34](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/lamp-shadows.js#L15-L34) i [js/render/shadows.js:276–294](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/shadows.js#L276-L294).
- **Przyczyna i skutek**  Menedżer zapamiętuje `castShadow`, lecz `softLamp()` zmienia też parametry kamery cienia, rozmiar i tryb aktualizacji. Zakłada też, że na początku żadna z zarządzanych lamp nie rzuca cienia. Przejęta lampa może zachować cień mimo limitu zero lub stracić swój sposób odświeżania po zwolnieniu menedżera.
- **Potwierdzenie w Node.js**  Rzeczywista `SpotLight` przed użyciem miała `near = 0.5` i `autoUpdate = true`. Po wyborze i `dispose()` zostały `near = 0.05` i `autoUpdate = false`. W osobnej próbie lampa z `castShadow = true` zachowała ten stan przy `max = 0` i pustym `active`.
- **Propozycja**  Zdefiniować przejęcie i zwolnienie lampy, przechować zmieniane ustawienia oraz synchronizować wszystkie zarządzane lampy przy pierwszym wyborze. Rozróżnić mapy utworzone przez menedżer od zastanych map.

### P-433 · Powtórne wybranie wolnej kamery przesuwa ją w Kreatorze

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): ponowne kliknięcie wolnej kamery nic nie przesuwa.

- **Kod**  [js/labs/creator/creator.js:196–198](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/creator/creator.js#L196-L198).
- **Przyczyna i skutek**  Przycisk widoku `free` dodaje przesunięcie do bieżącej pozycji przy każdym kliknięciu, także gdy widok jest już aktywny. Po kilku kliknięciach zmienia położenie względem modelu.
- **Potwierdzenie w Node.js**  W próbie z pozycji `[3, 2, 4]` po pierwszym kliknięciu kamera znalazła się w `[1.5, 2.6, 5.5]`, a po drugim w `[0, 3.2, 7]`.
- **Propozycja**  Przesunięcie wykonywać tylko przy zmianie trybu albo wyznaczać stały kadr z bieżących wymiarów modelu.

### P-434 · Podmiana projektu w trakcie przeciągania zostawia uchwyt do starego punktu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): podmiana projektu i zmiana liczby punktów kończą przeciąganie.

- **Kod**  [js/labs/creator/creator.js:97–119](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/creator/creator.js#L97-L119) i [js/labs/creator/creator.js:129–133](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/creator/creator.js#L129-L133) oraz [js/labs/creator/creator.js:171–184](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/creator/creator.js#L171-L184).
- **Przyczyna i skutek**  Przeciąganie przechowuje indeks wierzchołka lub pary nóg. Podmiana projektu albo zmiana struktury podczas gestu nie unieważnia tego indeksu. Kolejny ruch może zmodyfikować inny element albo rzucić `TypeError`.
- **Potwierdzenie w Node.js**  Próba zdarzeń zachowała indeks 5, po czym kliknięcie przygotowanego przycisku wczytało model z trzema punktami. Następny `pointermove` rzucił `TypeError` przy zapisie `p`, a sterowanie kamerą pozostało wyłączone w trakcie gestu.
- **Propozycja**  Zakończyć przeciąganie przed podmianą projektu i zmianą indeksów. Dodatkowo zakończyć gest, jeśli wskazany element nie istnieje.

### P-435 · Nieudana budowa postaci usuwa poprzednią i blokuje ponowienie

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): nowa postać jest budowana przed usunięciem poprzedniej.

- **Kod**  [js/labs/creator/character.js:11–24](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/creator/character.js#L11-L24) i [js/labs/creator/creator.js:228–243](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/creator/creator.js#L228-L243).
- **Przyczyna i skutek**  Zmiana postaci usuwa poprzedni model i zapisuje nowy identyfikator przed `build()`. Wyjątek pozostawia identyfikator bez modelu. Następne wywołanie z tym samym identyfikatorem omija budowę. Kod kamery może potem odwołać się do pustego `kit`.
- **Potwierdzenie w Node.js**  Poprzedni model był dostępny. Kontrolowany `build()` nowego modelu rzucił wyjątek przy pierwszej próbie i mógł się udać przy drugiej. Ponowienie tego samego wyboru nie wywołało budowy. `id` wskazywał nową postać, a `kit` pozostał `null`.
- **Propozycja**  Przygotować nowy model i potrzebne elementy przed zmianą wyboru. Zatwierdzić identyfikator i zamienić modele dopiero po udanej inicjalizacji. W razie błędu zwolnić nowo utworzone elementy.

### P-436 · Osie reflektorów i softboxów mijają punkt celowania

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): oś światła trafia w punkt celowania. Źródło reflektora Fresnela stało metr nad soczewką (domyślne położenie światła w three.js).

- **Kod**  [js/models/studio/lights.js:21–31](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/models/studio/lights.js#L21-L31) i [js/models/studio/lights.js:41–50](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/models/studio/lights.js#L41-L50) oraz [js/models/interiors/film-studio.js:55–60](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/models/interiors/film-studio.js#L55-L60).
- **Przyczyna i skutek**  `aimHead()` ustawia głowicę na punkt wyliczony od jej osi obrotu. W softboksie źródło jest nad tą osią. W reflektorze Fresnela światło pozostawia domyślne `y = 1`, podczas gdy jego cel ma `y = 0` w układzie głowicy. Środek wiązki na scenie wypada poza wskazanym punktem.
- **Potwierdzenie w Node.js**  Pomiar promieni rzeczywistych lamp w domyślnym modelu studia wykazał odchylenie około 9 cm dla każdego softboksu i 10,8 cm dla każdego reflektora Fresnela względem argumentów `aim()`.
- **Propozycja**  Ustawić źródło Fresnela w środku soczewki i wyznaczać cel światła od rzeczywistego emitera. Sprawdzać odległość środka wiązki od punktu `aim()` dla dowolnego położenia lampy i jej rodzica.

### P-437 · Ekran studia przekazuje NaN do rysowania przy częstotliwości zero

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): częstotliwość musi być skończona i większa od zera.

- **Kod**  [js/models/studio/screens.js:23–30](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/models/studio/screens.js#L23-L30).
- **Przyczyna i skutek**  `screen.draw()` sprawdza typ funkcji, ale przyjmuje dowolną częstotliwość. Zero powoduje dzielenie przez zero w `showAt()`. W `tick()` dla tej samej częstotliwości próg wynosi `Infinity`, więc ekran na żywo nie odświeży obrazu.
- **Potwierdzenie w Node.js**  `draw(fn, 0)` zwróciło bez błędu. `tick(1, 1)` nie wywołało funkcji, a `showAt(1)` przekazało do niej `NaN`.
- **Propozycja**  Sprawdzać skończoną dodatnią częstotliwość przed zastosowaniem zmiany. Jeśli zero ma wstrzymywać ekran, obsłużyć ten tryb jawnie w `tick()` i `showAt()`.

### P-438 · Zmiana proporcji okna obcina przybliżony ekran

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): po zmianie proporcji okna kadr liczy się od nowa, a kamera dojeżdża płynnie.

- **Kod**  [js/render/video/screen-focus.js:15–22](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/video/screen-focus.js#L15-L22) i [js/render/video/screen-focus.js:24–49](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/video/screen-focus.js#L24-L49).
- **Przyczyna i skutek**  Docelowa odległość zostaje policzona przy wejściu w przybliżenie z bieżących proporcji kamery. Gdy okno zwęża się podczas oglądania ekranu, pętla nadal utrzymuje odległość właściwą dla starej szerokości.
- **Potwierdzenie w Node.js**  Na rzeczywistej `PerspectiveCamera` zmiana proporcji z 2 do 0,5 przesunęła krawędź ekranu we współrzędnych kadru z `x ≈ 0,79` do `x ≈ 3,17`, poza widoczny zakres od −1 do 1. Kamera została w odległości 0,97 m, a przeliczony cel wymagał 3,44 m.
- **Propozycja**  Przeliczać kadr w aktywnym przybliżeniu przy zmianie proporcji kamery. Zachować powrót do zapisanego widoku i płynnie dopasować odległość.

### P-439 · Zerowy krok wychwytu może zmienić kąty bez upływu czasu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): krok bez upływu czasu niczego nie zmienia.

- **Kod**  [js/behaviors/land/mech/lever-escapement.js:241–276](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/behaviors/land/mech/lever-escapement.js#L241-L276) i [js/behaviors/land/mech/watch.js:65–76](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/behaviors/land/mech/watch.js#L65-L76).
- **Przyczyna i skutek**  `step(0)` wymusza co najmniej jeden podkrok. Kolekcja kontaktów, ich rozwiązanie i korekta położeń działają także przy zerowej długości podkroku. Zegarek przyjmuje taki czas i rozlicza zmianę kąta koła jako zmianę naciągu.
- **Potwierdzenie w Node.js**  Na wychwycie z geometrią zwróconą przez `leverGeometry()`, przy kącie początkowym koła przesuniętym o −0,01 rad w kontakt z paletą, `step(0, 0)` zmienił kąt koła o ok. 0,00249 rad i kąt kotwicy o ok. 0,03548 rad. Czas wynosił dalej zero.
- **Propozycja**  Kończyć krok fizyki przed rozwiązaniem kontaktów, gdy `dt === 0`. Zostawić osobną operację do świadomej korekty pozy wyjściowej.

### P-440 · InteriorsApi.set potwierdza nieprawidłowy typ i przebudowuje scenę

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zły typ daje błąd z opisem, a bez poprawnych pól scena nie jest przebudowywana.

- **Kod**  [js/labs/interiors/interiors.js:239–252](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/labs/interiors/interiors.js#L239-L252).
- **Przyczyna i skutek**  `set()` zamienia `null` i wartości proste na pustą listę wpisów. Brak odrzuconych kluczy staje się powodzeniem. Zapis i kosztowna przebudowa wykonują się także wtedy, gdy żadnego pola nie da się zastosować.
- **Potwierdzenie w Node.js**  Wywołania `set(null)` i `set('width=9')` zwróciły `ok: true` i obecny stan. Każde uruchomiło zapis, odtworzenie panelu i budowę sceny. Próba częściowa `{w:9,d:999}` potwierdziła istniejącą akceptację poprawnego pola i zwrócenie `d` w `bad`.
- **Propozycja**  Walidować typ argumentu tak jak w `image()`. Gdy po walidacji nie ma żadnej zmiany, zwracać wynik i aktualny stan przed zapisem i budową. Zachować udokumentowane przetwarzanie pojedynczych pól.

### P-441 · LifeKit zwija pionowy przekrój ciała do linii

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): gdy linia ciała biegnie wzdłuż osi przodu, przekrój bierze bok poprzedniego pierścienia albo oś z.

- **Kod**  [js/models/life/lifekit.js:68–97](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/models/life/lifekit.js#L68-L97) i [js/models/life/lifekit.js:113–125](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/models/life/lifekit.js#L113-L125) oraz [js/models/life/design.js:68–77](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/models/life/design.js#L68-L77) i [js/models/life/design.js:129–134](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/models/life/design.js#L129-L134).
- **Przyczyna i skutek**  Gdy styczna jest równoległa do preferowanego wektora przodu, rzut tego wektora jest zerowy. Wektor awaryjny wzdłuż Y jest identycznie równoległy dla pionowego profilu. Obie osie przekroju zerują się, więc siatka traci szerokość.
- **Potwierdzenie w Node.js**  Przekroje z promieniami 0,2 i 0,25 m na trzech pionowo ustawionych punktach dały siatkę o wymiarach `[0, 2, 0]` przy domyślnej dla ciała osi przodu wzdłuż Y. Te same punkty przy przodzie wzdłuż Z dały `[0.4, 2, 0.5]` przy rzeczywistych obiektach Three.js.
- **Propozycja**  Wybierać oś awaryjną najmniej równoległą do stycznej. Dla punktów o zerowej stycznej korzystać z ostatniej poprawnej ramy albo odrzucać zdegenerowaną oś przed budową.

### P-442 · Stan rozmagnesowania CRT może trwać po upływie ustawionego czasu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): rozmagnesowanie kończy się na czas także bez treści i przy wyłączonym monitorze.

- **Kod**  [js/render/video/crt.js:43–50](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/video/crt.js#L43-L50) i [js/render/video/crt.js:88–100](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/video/crt.js#L88-L100).
- **Przyczyna i skutek**  Warunek końca rozmagnesowania znajduje się w gałęzi rysującej treść włączonego monitora. Sam `tick()` aktualizuje czas, ale gdy monitor jest wyłączony lub nie ma funkcji rysującej, `degaussing` pozostaje prawdziwe. Harmonogram nadal korzysta z częstotliwości rozmagnesowania.
- **Potwierdzenie w Node.js**  Po `degauss(0.5)`, wyłączeniu i `tick(2, 2)` właściwość `degaussing` zwracała `true`. Po włączeniu i `tick(3, 1)` bez treści nadal zwracała `true`. Stan zmienił się po podaniu funkcji rysującej i następnym kroku.
- **Propozycja**  Wygaszać efekt w kroku czasu przed wyborem częstotliwości i niezależnie od rysowania treści. Określić, czy wyłączenie ma przerywać efekt od razu.

### P-443 · Wyjątek funkcji rysującej CRT zostawia stan Canvas

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): stan płótna wraca po wyjątku.

- **Kod**  [js/render/video/crt.js:43–51](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/video/crt.js#L43-L51) i [js/render/video/crt.js:90–101](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/video/crt.js#L90-L101).
- **Przyczyna i skutek**  Kineskop wywołuje przekazaną funkcję po `save()`, a `restore()` jest dostępne dopiero po jej powrocie. Wyjątki odkładają kolejne niezrównoważone stany. To podobny przypadek do P-428 w osobnym module, bez buforowania numeru klatki.
- **Potwierdzenie w Node.js**  Monitor z kontrolowanym Canvas i funkcją, która rzuca wyjątek przy rysowaniu, wykonał dwie próby. W drugiej próbie stos zapisów miał głębokość 2 zamiast 1.
- **Propozycja**  Zamykać zapis stanu w `finally`. Rozważyć wspólny sposób wywoływania funkcji rysujących w CRT i ekranie studia.

### P-444 · Podgląd z kamery odtwarza cel renderera z inną ścianką lub poziomem mip

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wraca też ścianka i poziom. To samo poprawione we wszystkich miejscach silnika, które na chwilę zmieniają cel (`js/render/target.js`).

- **Kod**  [js/render/video/feed.js:13–23](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/render/video/feed.js#L13-L23).
- **Przyczyna i skutek**  Zapis renderera zachowuje obiekt celu, lecz pomija indeks aktywnej ścianki i poziom mipmapy. Przywrócenie przez `setRenderTarget(prev)` ustawia oba parametry na wartości domyślne. Kolejny przebieg może zapisać tę samą teksturę w innym miejscu.
- **Potwierdzenie w Node.js**  Rejestrujący renderer miał rzeczywisty `WebGLCubeRenderTarget`, aktywną ściankę 4 i poziom 2. Po `feed.render()` wrócił ten sam cel i poprzedni stan XR, a ścianka i poziom wynosiły 0.
- **Propozycja**  Zapisać i przywrócić cały zestaw argumentów `setRenderTarget`, razem z aktywną ścianką i poziomem mipmapy. Sprawdzić przebieg zwykły i zakończony wyjątkiem.

### P-445 · Dozwolony układ paneli sufitu nachodzi na ściany i sąsiednie oprawy

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): paneli jest tyle, ile mieści się na suficie, a suwak pokazuje zbudowaną liczbę.

- **Kod**  [js/models/interiors/tiled-room.js:19–27](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/models/interiors/tiled-room.js#L19-L27) i [js/models/interiors/tiled-room.js:105–125](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e686622ad511e44457f2c10f86102c69005d873b/js/models/interiors/tiled-room.js#L105-L125).
- **Przyczyna i skutek**  Wymiary pokoju i liczba paneli mają osobne granice. Siatka rozmieszcza oprawy co `w / panels` i `d / panels`, a każda rama ma 1,26 m szerokości. Przy małym pokoju prawidłowe wartości poszczególnych suwaków składają się na niemożliwy układ.
- **Potwierdzenie w Node.js**  Próba z wymiarami 2,1 × 2,1 m i czterema panelami w rzędzie zbudowała 16 rzeczywistych siatek ram. Ich środki są co 0,525 m, sąsiednie ramy nakładają się na 0,735 m, a skrajne ramy wystają po 0,3675 m za ściany. Dla 8,1 × 8,1 m przy tej samej liczbie paneli ramy się mieszczą.
- **Propozycja**  Wyprowadzać dopuszczalną liczbę paneli z obu wymiarów i szerokości oprawy. Zsynchronizować kontrolki, walidację API i konstruktor dla zmniejszenia pomieszczenia oraz wczytania starych ustawień.

### P-446 · Położenie rodzica przesuwa punkty pomiarowe dłoni i zmienia chwyt

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): punkty są przeliczane do układu dłoni także pod przesuniętym rodzicem.

- **Kod**  [js/models/human/fps-hands.js:150–166](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/human/fps-hands.js#L150-L166).
- **Przyczyna i skutek**  Zerowanie lokalnej macierzy dłoni usuwa jej własną transformację, ale `getWorldPosition()` nadal uwzględnia rodzica. `points()` i funkcja przekazana do `solveGrip()` otrzymują wtedy punkty w obcym układzie.
- **Potwierdzenie w Node.js**  Po przesunięciu rodzica o `[1, 2, 3]` współrzędne czubka tego samego palca zmieniły się dokładnie o ten wektor. Ten sam test kontaktu z płaszczyzną, w układzie dłoni, dał zgięcie pierwszego stawu 0,14 rad bez rodzica i −0,35 rad pod przesuniętym rodzicem.
- **Propozycja**  Przeliczać punkty z ich bieżących macierzy świata do układu `root`. Uniknąć tymczasowego zerowania macierzy dłoni.

### P-447 · Nieudana próba chwytu zeruje transformację dłoni i zostawia sondy przy kościach

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): po błędzie sondy znikają, a dłoń zostaje w poprzedniej pozie.

- **Kod**  [js/models/human/fps-hands.js:157–181](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/human/fps-hands.js#L157-L181).
- **Przyczyna i skutek**  Funkcja kontaktu należy do wywołującego. Gdy rzuci błąd, pętla nie dochodzi do usunięcia tymczasowych obiektów ani przywrócenia macierzy dłoni i jej ustawienia.
- **Potwierdzenie w Node.js**  Przy macierzy dłoni z przesunięciem `[0.4, 0.1, 0.2]` pierwszy test kontaktu rzucił kontrolowany błąd. Macierz pozostawała z przesunięciem `[0, 0, 0]`, a pod kośćmi zostało sześć obiektów pomocniczych.
- **Propozycja**  Usuwać sondy i odtwarzać stan w `finally`. Zatwierdzać wynikową pozę po pomyślnym rozwiązaniu chwytu.

### P-448 · Chwyt może przekroczyć zadane ograniczenie zgięcia palców

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): kąty kończą się na granicy stawu.

- **Kod**  [js/models/human/fps-hands.js:159–178](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/human/fps-hands.js#L159-L178).
- **Przyczyna i skutek**  Pętla bada kandydat `a + 0.03`, kiedy spełniony jest warunek `a < maxA[k]`, ale nie ogranicza następnego kąta do granicy. Jeśli sonda nie dotyka powierzchni, solver zapisuje przekroczenie jako wynik.
- **Potwierdzenie w Node.js**  Przy pierwszym palcu z pozy płaskiej i limitach `[0.06, 0.06, 0.04]` solver bez kontaktu zwrócił `[0.08, 0.08, 0.06]`.
- **Propozycja**  Przed każdym pomiarem ograniczyć kandydat do dozwolonego zakresu i kończyć pętlę po osiągnięciu granicy. Zastosować tę samą zasadę do kciuka i prostowania palców.

### P-449 · Dłoń i przedramię domyślnie współdzielą materiał wymagający różnych atrybutów siatki

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): dłoń dostaje własny wariant materiału, a podany materiał się nie zmienia.

- **Kod**  [js/models/human/fps-hands.js:130–136](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/human/fps-hands.js#L130-L136) i [js/models/human/fps-hands.js:186–194](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/human/fps-hands.js#L186-L194).
- **Przyczyna i skutek**  `makeHand()` włącza kolory wierzchołków na przekazanym materiale. `makeArm()` używa tego samego obiektu na przedramieniu, gdy `armSkin` jest pominięty. Geometria przedramienia nie dostarcza jednak atrybutu koloru. Budowa może też zmienić materiał już podpięty przez wywołującego w innym modelu.
- **Potwierdzenie w Node.js**  Po `makeArm()` materiał dłoni i przedramienia był tym samym obiektem z `vertexColors = true`. Przedramię miało tylko `position`, `normal` i `uv`. Sprawdzenie objęło stan geometrii i materiału przed rysowaniem.
- **Propozycja**  Tworzyć osobny wariant materiału dla dłoni albo świadomie ujednolicić atrybuty wszystkich siatek, które ten materiał współdzielą. Nie modyfikować materiału przekazanego przez wywołującego bez ustanowienia własności.

### P-450 · Krótkie głoski przerywają płynność ruchu ust

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): przejście rusza z kształtu, do którego usta naprawdę doszły.

- **Kod**  [js/scripts/lipsync.js:15–32](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/scripts/lipsync.js#L15-L32).
- **Przyczyna i skutek**  Przejście zawsze rusza od docelowego kształtu poprzedniej głoski. Jeśli odstęp jest krótszy niż 60 ms, twarz nie zdąży jeszcze osiągnąć tego kształtu, więc tuż przy następnej głosce usta skaczą. Ta sama reguła obowiązuje przy końcu wypowiedzi.
- **Potwierdzenie w Node.js**  Plan z `a` od 0 s, `p` od 0,035 s i końcem o 0,075 s podniósł otwarcie szczęki z około 0,351 do 0,55 na granicy głosek. Na końcu wartość zmieniła się z około 0,143 do prawie zera.
- **Propozycja**  Wyznaczać punkt początkowy przejścia z wartości osiągniętej w poprzednim odcinku. Uwzględnić skrócone głoski, zakończenie wypowiedzi i odczyt czasu w dowolnej kolejności.

### P-451 · Po wypowiedzi skrypt kasuje wcześniej ustawioną minę warg

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): mowa jest warstwą na wierzchu miny i znika po wypowiedzi.

- **Kod**  [js/scripts/lipsync.js:41–55](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/scripts/lipsync.js#L41-L55) i [js/models/human/face.js:493–504](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/human/face.js#L493-L504) oraz [js/models/human/face.js:536–541](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/human/face.js#L536-L541).
- **Przyczyna i skutek**  Ruch ust zapisuje wartości bezpośrednio do bazowych ustawień twarzy. Przy opróżnieniu kanału wprowadza własną minę spoczynkową, więc wcześniejsze wartości ustawione przez edytor albo inny skrypt przepadają.
- **Potwierdzenie w Node.js**  Kontrolowana twarz miała uśmiech 0,8 po lewej i 0,6 po prawej oraz zaokrąglenie 0,3. Po wypowiedzi i jednym kroku pustego kanału wszystkie trzy wartości wyniosły zero.
- **Propozycja**  Wyodrębnić przejściową warstwę mowy i usuwać ją po zakończeniu. Jeśli API musi nadal zapisywać wartości bazowe, zachować i odtworzyć bazę, uwzględniając inne zmiany dokonane w trakcie.

### P-452 · Pozycja gołębia dla kamery zależy od kolejności odczytu klatki

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): obie funkcje liczą drogę tą samą zależnością, z ułamkiem kroku.

- **Kod**  [js/labs/film-studio/pigeon-actor.js:37–46](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/labs/film-studio/pigeon-actor.js#L37-L46) i [js/labs/film-studio/pigeon-actor.js:48–65](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/labs/film-studio/pigeon-actor.js#L48-L65).
- **Przyczyna i skutek**  `where(t)` bez gotowej pamięci szacuje drogę ze stałej prędkości. `at(t)` liczy rzeczywiste rozpędzanie i hamowanie. Po nim `where(t)` używa drogi zapisanej dla pełnego kroku, pomijając resztę klatki. Odczyt tego samego czasu może dać trzy położenia.
- **Potwierdzenie w Node.js**  Na spacerze o 0,5 m z prawdziwym modelem ptaka odczyt `where(3.68)` przed `at(3.68)` dał 0,5 m, pozycja wyrenderowanego aktora wyniosła około 0,4980 m, a kolejny `where(3.68)` około 0,4968 m.
- **Propozycja**  Zasilać obie operacje tą samą funkcją położenia w czasie, z przejściem ułamka kroku. Unikać wersji szacunkowej zależnej od tego, czy odtwarzanie już dotarło do danej chwili.

### P-453 · Dwie bryły z jednej powierzchni sierści przejmują od siebie wiatr i czas

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): każda następna bryła ma własny materiał z tymi samymi teksturami.

- **Kod**  [js/render/skin/skinkit.js:596–603](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/render/skin/skinkit.js#L596-L603) i [js/render/skin/skinkit.js:626–658](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/render/skin/skinkit.js#L626-L658) oraz [js/render/skin/skinkit.js:659–688](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/render/skin/skinkit.js#L659-L688).
- **Przyczyna i skutek**  Każde `dress()` zakłada osobną symulację bryły, lecz zapisuje wiatr, ciężar, szerokość pasma i czas do tych samych uniformów materiału. Wynik zależy od kolejności aktualizacji. Dwa kroki po 0,1 s z dwóch brył zwiększają wspólny zegar o 0,2 s.
- **Potwierdzenie w Node.js**  Dwie siatki ze wspólnej powierzchni otrzymały kolejno wiatr w osiach X i Y. Przed rysowaniem materiał pierwszej miał już wiatr z drugiej `[0, 0.06, 0]` i czas 0,2 s. Po własnym kroku pierwsza miała `[0.06, 0, 0]` i 0,1 s.
- **Propozycja**  Oddzielić tekstury wspólne od uniformów konkretnej bryły. Powiązać krok i dane orientacji z wynikiem `dress()` albo przekazywać na rysowanie zapisany stan danej bryły.

### P-454 · Sierść tworzy pasma z NaN na pustej geometrii

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): bez powierzchni nie ma włosów.

- **Kod**  [js/render/skin/skinkit.js:544–563](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/render/skin/skinkit.js#L544-L563) i [js/render/skin/skinkit.js:626–656](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/render/skin/skinkit.js#L626-L656).
- **Przyczyna i skutek**  `dress()` sprawdza obecność normalnych i UV, ale nie sprawdza liczby trójkątów ani pola powierzchni. Generator narzuca co najmniej 100 korzeni także przy zerowej powierzchni. Na pustej siatce odczytuje współrzędne nieistniejącego trójkąta.
- **Potwierdzenie w Node.js**  `BufferGeometry` z obecnymi, pustymi atrybutami `position`, `normal` i `uv` przeszła walidację. Atrybut `aRoot` zawierał 100 wpisów, a pierwsze trzy wartości to `NaN`.
- **Propozycja**  Zweryfikować kompletność atrybutów i indeksów. Dla braku trójkątów o dodatnim polu zwracać bryłę bez włosów albo zgłosić nieprawidłową geometrię.

### P-455 · Zwolnienie gołębia pomija bufory instancji piór

> ✅ **Prawdziwe, naprawione wcześniej** (sprawdzone 2026-12-29): zwalnianie obejmuje siatki instancji.

- **Kod**  [js/models/life/lifekit.js:484–504](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/life/lifekit.js#L484-L504) i [js/models/life/birdkit.js:129–145](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/life/birdkit.js#L129-L145) oraz [js/models/life/birdkit.js:177–183](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/life/birdkit.js#L177-L183).
- **Przyczyna i skutek**  Sprzątanie LifeKit zwalnia geometrię, materiały i szkielety. Obiekty `InstancedMesh` piór mają też własne bufory macierzy i kolorów. Three nasłuchuje zdarzenia `dispose` z instancji, którego zwolnienie samej geometrii nie emituje.
- **Potwierdzenie w Node.js**  Na modelu gołębia zarejestrowano zdarzenia z 14 siatek instancji i ich geometrii. `bird.dispose()` wysłało 14 zdarzeń z geometrii i zero z instancji. Przebieg nie obejmował pomiaru pamięci GPU.
- **Propozycja**  Podczas sprzątania obiektów LifeKit wywoływać `dispose()` również na instancjach, które należą do modelu. Zweryfikować ponowne utworzenie ptaka i osobno kontrolować zasoby współdzielone.

### P-456 · Ręczne ustawienie spojrzenia znika przy następnej klatce twarzy

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): ustawione spojrzenie zostaje do `gaze(null)`.

- **Kod**  [js/models/human/face.js:493–524](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/human/face.js#L493-L524) i [js/models/human/face.js:536–541](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/human/face.js#L536-L541) oraz [js/models/life/lifekit.js:490–496](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/life/lifekit.js#L490-L496).
- **Przyczyna i skutek**  Publiczne `gaze()` bezpośrednio obraca oczy. `update()` w każdej klatce nadpisuje ten obrót automatycznym spojrzeniem albo zerem przy wyłączonej opcji `lively`. Nie ma zapamiętanego ustawienia ręcznego.
- **Potwierdzenie w Node.js**  Rzeczywisty model człowieka po `gaze(0.35, 0.2)` miał kąty oka `[−0.2, 0.35, 0]`. Pierwszy krok z `lively: false` ustawił oba kąty na zero.
- **Propozycja**  Przechowywać kąt ręczny w kontrolerze. Stosować go w każdej klatce i jawnie ustalić pierwszeństwo względem automatycznych ruchów.

### P-457 · Brak prędkości w poleceniu chodu ptaka trwale uszkadza pozę

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): prędkość, która nie jest liczbą, znaczy „nie podano”, a ruch bierze domyślną. Dotyczy wszystkich istot LifeKit.

- **Kod**  [js/models/life/move/bird.js:30–44](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/life/move/bird.js#L30-L44) i [js/models/life/lifekit.js:490–496](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/life/lifekit.js#L490-L496).
- **Przyczyna i skutek**  Ruch gołębia przy `walk`, `swim`, `fly` i `glide` odejmuje aktualną prędkość od przekazanego `st.speed` bez wartości domyślnej i walidacji. Krok rozprowadza `NaN` do fazy, orientacji i wysokości, a następny poprawny krok liczy na uszkodzonym stanie.
- **Potwierdzenie w Node.js**  Rzeczywisty gołąb po `animate(.1, .1, {act:'walk'})` miał prędkość i trzy obroty głowy `NaN`. Wywołanie z `speed: 0.2` nie odtworzyło poprawnych wartości.
- **Propozycja**  Normalizować i sprawdzać prędkość przed zmianą stanu, z wartością domyślną dla każdego trybu. Zapewnić możliwość zresetowania zanieczyszczonego stanu ruchu.

### P-458 · Błędna prędkość chodu człowieka pozostaje w stanie po poprawnym poleceniu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): jak wyżej, w chodzie człowieka.

- **Kod**  [js/models/human/walk.js:204–229](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/human/walk.js#L204-L229) i [js/models/life/lifekit.js:484–496](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/models/life/lifekit.js#L484-L496).
- **Przyczyna i skutek**  Moduł człowieka ma wartości domyślne dla pominiętej prędkości. Podaną wartość przyjmuje bez sprawdzenia. Nieliczbowy tekst zamienia `c.spd` na `NaN`, a faza i pozycja bioder dziedziczą ten wynik. Następny krok oblicza zmianę z `NaN`.
- **Potwierdzenie w Node.js**  Na modelu człowieka `speed: 'fast'` dało `NaN` w `c.spd` i w wysokości miednicy. Kolejne polecenie z liczbą 1,4 utrzymało oba błędy.
- **Propozycja**  Walidować typ, skończoność i zakres prędkości przed modyfikacją. Zastosować tę samą granicę wejściową do pozostałych wspólnych parametrów animacji.

### P-459 · Niesortowane polecenie gołębia potrafi ukryć wcześniejszą akcję

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): polecenia są sortowane według czasu.

- **Kod**  [js/labs/film-studio/pigeon-actor.js:18–34](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/labs/film-studio/pigeon-actor.js#L18-L34) i [js/labs/film-studio/pigeon-actor.js:48–65](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bd5b04aec888780205b815f02fb7f2ffcd7a32f/js/labs/film-studio/pigeon-actor.js#L48-L65).
- **Przyczyna i skutek**  `segAt()` przeszukuje segmenty w kolejności z listy i zakłada rosnący czas początku. `script()` nie sprawdza kolejności, a `t` aktualizuje tylko dla spacerów i lotów. Niesortowany wpis `stand` może przesłonić całe `peck`.
- **Potwierdzenie w Node.js**  Sekwencja `stand` od 0 s, `peck` od 2 s, `stand` od 1 s została przyjęta. Na rzeczywistym modelu w 2,05 s, 2,6 s i 3 s wskaźnik dziobania wynosił 0, a stan był `stand`.
- **Propozycja**  Walidować kolejność znaczników albo sortować kopię listy z określoną kolejnością dla tego samego czasu. Budować segmenty tymczasowo i podmieniać je razem z pamięcią animacji po udanej walidacji.

### P-460 · Sekwencja odrzuca czas pozostały po ukończeniu kroku

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): pozostały czas przechodzi na następny krok.

- **Kod**  [js/scripts/sequence.js:10–24](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/scripts/sequence.js#L10-L24).
- **Przyczyna i skutek**  Kod kończy wywołanie po zapisaniu pierwszego nieukończonego kroku. Jeśli krok wymaga tylko części `dt`, pozostały czas przepada. Powrót działa tak samo. Czas operacji zależy przez to od podziału na klatki.
- **Potwierdzenie w Node.js**  Dwa kroki o długości 0,25 przy prędkości 1/s. Jedno `update(0.5)` ustawiło tylko `a = 0.25`. Pięćdziesiąt kroków `update(0.01)` ustawiło `a = 0.25` i `b = 0.25` po tym samym czasie.
- **Propozycja**  Odjąć czas zużyty na dany krok i przesuwać kolejne kroki z pozostałej części `dt`, także w kolejności odwrotnej.

### P-461 · Sekwencja pomija dozwolone krótkie skoki

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): kanał dochodzi dokładnie do celu.

- **Kod**  [js/scripts/sequence.js:10–24](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/scripts/sequence.js#L10-L24).
- **Przyczyna i skutek**  Walidator dopuszcza dowolny dodatni koniec. Aktualizacja uznaje kanał w odległości do 0,0001 od celu za ukończony. Droga mniejsza od tej tolerancji nigdy nie dostaje wartości końcowej. Przy powrocie można analogicznie zostawić małą wartość zamiast zera.
- **Potwierdzenie w Node.js**  W sekwencji z `a` do 0,00005 oraz `b` do 0,01 krok `a` pozostał nieustawiony, a `b` osiągnęło 0,01. Dwa kroki po sekundzie nie zmieniły wyniku.
- **Propozycja**  Sprowadzać stan dokładnie do celu, gdy różnica mieści się w tolerancji. Dobrać tolerancję do docelowej skali lub zakończyć etap na podstawie pozostałego czasu.

### P-462 · Niepełna konfiguracja przesuwu zatwierdza pozycję NaN

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): `from` i `to` są wymagane.

- **Kod**  [js/scripts/slide.js:8–16](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/scripts/slide.js#L8-L16) i [js/scripts/runtime.js:18–27](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/scripts/runtime.js#L18-L27).
- **Przyczyna i skutek**  Tworzenie skryptu sprawdza oś i kanał, lecz pomija współrzędne `from` i `to`. Przy niepełnym wpisie `update()` zapisuje `NaN` do transformacji modelu, nawet bez aktywnego kanału.
- **Potwierdzenie w Node.js**  Rzeczywisty `Object3D` przyjął skrypt przesuwu bez `from` i `to`. Pierwszy krok przez `attachScripts().update()` zapisał `NaN` w `position.z`.
- **Propozycja**  Wymagać obu skończonych współrzędnych przed rejestracją skryptu. Jeśli wartości opcjonalne są potrzebne, pobierać jawne wartości domyślne przed obliczeniem pozycji.

### P-463 · Zawias przyjmuje nieskończony kąt z kanału bez ograniczeń

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): kąt musi być skończony, a granice i znak są sprawdzane przy tworzeniu.

- **Kod**  [js/scripts/hinge.js:8–16](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/scripts/hinge.js#L8-L16) i [js/scripts/runtime.js:23–29](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/scripts/runtime.js#L23-L29).
- **Przyczyna i skutek**  Domyślne granice zawiasu są nieskończone, a rzutowanie kanału akceptuje `Infinity`. Do transformacji trafia wtedy kąt, z którego nie można wyznaczyć skończonego obrotu.
- **Potwierdzenie w Node.js**  Rzeczywisty `Object3D` z zawiasem bez jawnych granic po `set({ev:Infinity}).update()` miał `rotation.x === Infinity`.
- **Propozycja**  Walidować wartość kanału przed ograniczaniem kąta. Sprawdzać również znak, kolejność i poprawność jawnych granic podczas tworzenia skryptu.

### P-464 · Siłownik przy zbiegu punktów mocowania utrzymuje poprzednią długość i położenie

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): siłownik przenosi się do punktu zbiegu i składa.

- **Kod**  [js/scripts/piston.js:6–10](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/scripts/piston.js#L6-L10) i [js/scripts/piston.js:17–33](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/scripts/piston.js#L17-L33).
- **Przyczyna i skutek**  Jeśli odległość między punktami spada pod próg, `update()` kończy się przed ustawieniem początku siłownika i przed przeliczeniem stopni. Dziennik już pokazuje zero, ale siatki nadal reprezentują poprzedni stan.
- **Potwierdzenie w Node.js**  Siłownik między `[2,0,0]` a `[2,1,0]` miał początek przy X=2 i skalę stopnia 0,6. Po przyłożeniu obu punktów do `[3,0,0]` dziennik pokazał 0,00 m, a początek i skala stopnia pozostały bez zmian.
- **Propozycja**  Obsłużyć zbieżne mocowania jawnie. Przenieść siłownik do punktu zbiegu oraz zwinąć albo ukryć stopnie, zachowując ostatnią poprawną orientację.

### P-465 · Scalanie LifeKit traci normalizację atrybutu UV

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): normalizacja zostaje, a różne rodzaje liczb są przeliczane na wspólny.

- **Kod**  [js/models/life/lifekit.js:156–172](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/models/life/lifekit.js#L156-L172).
- **Przyczyna i skutek**  Scalanie kopiuje typ i surowe wartości tablicy, tworząc wynikowy `BufferAttribute` bez właściwości `normalized`. Znormalizowane wejście całkowite jest po scaleniu czytane jako liczby całkowite, co zmienia współrzędne tekstury.
- **Potwierdzenie w Node.js**  Dwie siatki Three.js z `Uint16BufferAttribute(..., 2, true)` miały wartość U równą 1. Po scaleniu atrybut nadal używał `Uint16Array`, ale `normalized` było fałszywe i U wyniosło 65 535.
- **Propozycja**  Zachować normalizację przy zgodnych atrybutach. Przy odmiennych reprezentacjach odczytać wartości zgodnie z kontraktem Three i przeliczyć je do jednej reprezentacji przed scaleniem.

### P-466 · Skopiowany materiał oka przyjmuje zmianę źrenicy bez shadera oka

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): kopia ma własny shader i źrenicę; materiał bez shadera oka jest odrzucany.

- **Kod**  [js/render/skin/eye.js:47–65](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/render/skin/eye.js#L47-L65).
- **Przyczyna i skutek**  `makeEye()` przypina modyfikację shadera do obiektu materiału. Standardowe `clone()` Three kopiuje `userData.eye`, lecz nie kopiuje tych funkcji. `pupilOf()` rozpoznaje kopię po `userData` i potwierdza zmianę, chociaż nowy shader nie korzysta z jej danych.
- **Potwierdzenie w Node.js**  Po `makeEye({pupil:3}).clone()` wywołanie `pupilOf(kopia,7)` zwróciło 7. Kontrolowany `onBeforeCompile()` kopii nie dodał żadnego uniformu oka, a klucz programu różnił się od oryginału.
- **Propozycja**  Udostępnić kopiowanie materiału oka, które odtwarza modyfikację shadera i niezależne uniformy. Gdy ktoś skopiuje materiał ścieżką ogólną, poprawnie rozpoznawać utraconą obsługę źrenicy.

### P-467 · Układy przyjmują błędne kąty i budują planetę w pozycji NaN

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): kąty i faza muszą być skończonymi liczbami: API odrzuca złe z opisem, a SystemKit nie buduje pozycji NaN.

- **Kod**  [js/labs/systems/systems.js:82–106](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/labs/systems/systems.js#L82-L106) oraz [js/envs/space/systemkit/systemkit.js:288–315](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L288-L315) i [js/envs/space/systemkit/systemkit.js:374–392](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L374-L392).
- **Przyczyna i skutek**  Walidator sprawdza promień orbity i identyfikator modelu, lecz pomija pochylenie i fazę. Nieliczbowe pochylenie trafia do obrotu grupy. Faza jako tekst skleja się z liczbą podczas kroku i może dać nieskończone lub niezdefiniowane wyniki trygonometrii.
- **Potwierdzenie w Node.js**  Na rzeczywistym SystemKit `incl: 'not a number'` przeszło kontrolę i dało trzy współrzędne `NaN`. Oddzielny układ z `phase: '0.3'` także przeszedł kontrolę i po kroku dał trzy współrzędne `NaN` planety.
- **Propozycja**  Sprawdzać wartości typów i ich skończoność przed budową. Zastosować tę samą normalizację kątów dla API, wczytanego pliku i zmian na żywo.

### P-468 · Wczytana orbita może przekroczyć zakres rozciągnięcia dostępny w edytorze

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): rozciągnięcie ma jeden zakres przy wczytaniu, budowie i edycji.

- **Kod**  [js/labs/systems/systems.js:95–103](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/labs/systems/systems.js#L95-L103) i [js/envs/space/systemkit/systemkit.js:235–243](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L235-L243) oraz [js/envs/space/systemkit/systemkit.js:290–295](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L290-L295) i [js/envs/space/systemkit/systemkit.js:349–359](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L349-L359).
- **Przyczyna i skutek**  Zakres od −0,6 do 0,6 obowiązuje w interaktywnej zmianie orbity. Wczytanie używa surowej wartości i buduje linię oraz ruch poza przyjętym zakresem. Pierwszy ruch suwaka znormalizuje inną wartość niż ta aktualnie widoczna.
- **Potwierdzenie w Node.js**  Wczytana orbita o średnim promieniu 12 i `stretch = 0.9` miała skrajny promień 22,8. Maksymalna wartość w edytorze daje dla tego samego układu 19,2.
- **Propozycja**  Normalizować lub odrzucać rozciągnięcie w jednej wspólnej ścieżce przed budową i podczas edycji.

### P-469 · Punkt pasa asteroid może wypaść poza narysowaną linią

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): pas jest zawsze okrągły także w danych.

- **Kod**  [js/envs/space/systemkit/systemkit.js:290–306](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L290-L306) i [js/envs/space/systemkit/systemkit.js:349–365](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L349-L365).
- **Przyczyna i skutek**  Podczas budowy pas zawsze dostaje okrągłą linię, ale w jego danych pozostaje `stretch`. `orbitWorldPoint()` używa tej samej wartości jak dla elipsy planety. Podglądy oparte na zapytaniu widzą inną geometrię niż linia i sam pas.
- **Potwierdzenie w Node.js**  Pas z `distance: 12` i `stretch: 0.5` miał pierwszy wierzchołek w `[12, 0, 0]`. `orbitWorldPoint(0, 0, ...)` zwróciło `[18, 0, 0]`.
- **Propozycja**  Przechowywać znormalizowaną wartość rozciągnięcia pasa albo używać jednej funkcji parametrów efektywnych w geometrii i w zapytaniu.

### P-470 · Zapytanie o punkt orbity może użyć starej transformacji rodzica

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): macierze rodziców są aktualizowane przed odczytem.

- **Kod**  [js/envs/space/systemkit/systemkit.js:360–366](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L360-L366).
- **Przyczyna i skutek**  `updateMatrixWorld()` na płaszczyźnie aktualizuje ją i jej dzieci. Po przesunięciu korzenia `root` kod odczytuje poprzednią macierz rodzica aż do oddzielnej aktualizacji drzewa.
- **Potwierdzenie w Node.js**  Po przesunięciu korzenia o `[13, 2, 4]` wynik zapytania o ten sam punkt wyniósł `[12, 0, 0]`. Po aktualizacji macierzy od korzenia wynik wyniósł `[25, 2, 4]`.
- **Propozycja**  Przed przeliczeniem użyć aktualizacji macierzy obejmującej rodziców albo lokalnego przeliczenia Three, które aktualizuje ich transformacje.

### P-471 · Dziewiąty i kolejne księżyce dostają etykietę undefined

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): litery starczają na cały limit księżyców.

- **Kod**  [js/labs/systems/systems.js:99–101](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/labs/systems/systems.js#L99-L101) oraz [js/envs/space/systemkit/systemkit.js:325–335](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L325-L335).
- **Przyczyna i skutek**  API dopuszcza do 16 księżyców na orbitę. Nazwę składa jednak z litery odczytanej z ośmioznakowego ciągu. Etykiety pojawiają się w widoku i na liście śledzenia.
- **Potwierdzenie w Node.js**  Układ z dziesięcioma prawidłowymi księżycami przeszedł kontrolę i zbudował modele. Trzy ostatnie etykiety to `MARS h`, `MARS undefined` i `MARS undefined`.
- **Propozycja**  Wyznaczać identyfikator dla całego obsługiwanego limitu albo korzystać z jawnej nazwy i stabilnego numeru księżyca.

### P-472 · Gazowy olbrzym używa szerokich pierścieni po wybraniu pyłowych

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): styl pyłowy dochodzi do shadera; jest też w suwaku olbrzyma.

- **Kod**  [js/labs/systems/systems.js:153–159](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/labs/systems/systems.js#L153-L159) i [js/envs/space/systemkit/systemkit.js:231–233](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L231-L233) oraz [js/envs/space/systemkit/systemkit.js:308–323](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L308-L323) i [js/models/bodies/kinds/giants.js:273–287](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/models/bodies/kinds/giants.js#L273-L287).
- **Przyczyna i skutek**  Edytor oferuje trzy style. Konstruktor olbrzyma przekłada styl wąski na 1, a oba pozostałe na 0. Opcja pyłowa dochodzi do danych układu, ale shader dostaje styl szeroki.
- **Potwierdzenie w Node.js**  Na Jowiszu `broad` dało `uRingStyle = 0`, `narrow` dało 1, a `dust` ponownie dało 0.
- **Propozycja**  Przekazać numer stylu pyłowego z mapowania `RING_STYLE` i sprawdzić, czy wszystkie pozycje menu ustawiają różne wartości shadera.

### P-473 · Ustawienia księżyca tracą przekazane nachylenie jego osi

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): 5° to wartość domyślna, a własne ustawienie księżyca zostaje.

- **Kod**  [js/envs/space/systemkit/systemkit.js:264–271](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L264-L271) i [js/envs/space/systemkit/systemkit.js:325–335](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L325-L335).
- **Przyczyna i skutek**  `m.values` ma nadpisywać parametry domyślne księżyca. Przy budowie dodatkowe `{ tilt: 5 }` jest kopiowane na końcu, więc zastępuje nawet jawne ustawienie.
- **Potwierdzenie w Node.js**  Księżyc z `values: { tilt: 27 }` przeszedł do konstrukcji, lecz zbudowany uchwyt modelu miał `values.tilt = 5`.
- **Propozycja**  Traktować 5° jako wartość domyślną przy braku ustawienia. Zachować jawne nachylenie i walidować je tak jak parametry innych ciał.

### P-474 · Zmiana fazy orbity na żywo zapisuje dane bez przesunięcia planety

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): ruch czyta fazę ze wspólnych danych.

- **Kod**  [js/envs/space/systemkit/systemkit.js:313–316](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L313-L316) i [js/envs/space/systemkit/systemkit.js:349–359](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L349-L359) oraz [js/envs/space/systemkit/systemkit.js:383–393](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L383-L393).
- **Przyczyna i skutek**  `setOrbit()` przyjmuje cały patch do obiektu danych. Pętla odczytuje fazę z kopii przechowanej podczas budowy, choć inne parametry bierze z bieżących danych orbity. Zapis i bieżący obraz mogą się różnić.
- **Potwierdzenie w Node.js**  Po `setOrbit(0, { phase: 1.75 })` dane pokazały 1,75, ale po kroku z czasem 0 planeta była nadal w `[12, 0, 0]`, czyli w fazie zero.
- **Propozycja**  Czytać fazę ze wspólnych danych albo odrzucać pola, których edycja na żywo nie obsługuje. Zwracać informację, czy zmiana została zastosowana.

### P-475 · Zakres odstępu gwiazd pozwala wyjść poza najbliższą eliptyczną orbitę

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): granica liczy się od najbliższego punktu elipsy, a panel ostrzega, gdy gwiazdy się nie mieszczą.

- **Kod**  [js/envs/space/systemkit/systemkit.js:150–175](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L150-L175) i [js/envs/space/systemkit/systemkit.js:235–243](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/systemkit/systemkit.js#L235-L243) oraz [js/labs/systems/systems.js:419–435](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/labs/systems/systems.js#L419-L435).
- **Przyczyna i skutek**  Zakres suwaka używa średniego promienia pierwszej orbity. Elipsa skrócona w drugim kierunku może przechodzić znacznie bliżej środka. Pozycje gwiazd mają się mieścić wewnątrz najbliższej orbity w trakcie całego obrotu.
- **Potwierdzenie w Node.js**  Przy orbicie o średnim promieniu 20 i rozciągnięciu 0,6 minimalny promień wynosił 8. Suwak pozwolił ustawić odstęp 24,8, więc każda gwiazda oddaliła się od środka o 12,4 jeszcze przed doliczeniem własnego promienia.
- **Propozycja**  Wyznaczać limit z najmniejszego skutecznego promienia każdej orbity. Zgłaszać brak wolnego zakresu, gdy nawet minimalny odstęp ciał przekracza tę granicę.

### P-476 · Starsza tekstura wybrzeża może nadpisać bieżącą lokalizację

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): liczy się ostatnio wybrane miejsce; bez jego mapy wraca ogólna mapa Ziemi.

- **Kod**  [js/envs/space/earth/earth-sky.js:76–88](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/earth/earth-sky.js#L76-L88).
- **Przyczyna i skutek**  Każde zakończone ładowanie nadpisuje `uCoast` i włącza `uLocal`. Nie jest sprawdzane, dla której lokalizacji jest ostatnie żądanie. Po błędzie wczytania nadal używany jest poprzedni obraz lokalny.
- **Potwierdzenie w Node.js**  Przy kontrolowanej kolejności żądań A i B najpierw zakończono B, które pojawiło się w uniformie. Późniejsze zakończenie A ustawiło teksturę A. Błąd trzeciego żądania zostawił teksturę A i `uLocal = 1`.
- **Propozycja**  Przypisać żądaniu identyfikator lub zapamiętać ostatnią lokalizację. Ignorować nieaktualne odpowiedzi, a przy braku mapy dla aktywnej lokalizacji wyświetlać mapę globalną.

### P-477 · Błąd tworzenia odbić nieba pozostawia zasoby w scenie pomocniczej

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): stan renderera i sceny wraca także po błędzie.

- **Kod**  [js/envs/space/earth/earth-sky.js:85–91](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/earth/earth-sky.js#L85-L91).
- **Przyczyna i skutek**  Podgląd środowiska tymczasowo przenosi siatkę nieba, zmienia uniformy i wyłącza tonemapping. Przywracanie znajduje się za rysowaniem sześcianu. Wyjątek pomija ten fragment, a następna klatka może używać innego stanu renderera.
- **Potwierdzenie w Node.js**  Kontrolowany wyjątek w `renderer.render()` pozostawił siatkę poza pierwotną sceną, `uEnv = 1`, `uPx = 0.03`, tonemapping 0 zamiast 4 i wyłączone XR.
- **Propozycja**  Przywracać scenę, parametry i stan renderera w `finally`. Uwzględnić też pierwotny brak rodzica i stan XR zmieniany podczas renderowania sześcianu.

### P-478 · Zwolnienie EarthSky pozostawia tekstury i pozwala spóźnionemu ładowaniu zmienić model

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wszystkie tekstury i cel odbić są zwalniane, a spóźnione mapy odrzucane.

- **Kod**  [js/envs/space/earth/earth-sky.js:76–87](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/earth/earth-sky.js#L76-L87) i [js/envs/space/earth/earth-sky.js:89–92](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/envs/space/earth/earth-sky.js#L89-L92).
- **Przyczyna i skutek**  `dispose()` zwalnia materiał, generator odbić i sześcienny cel. Pomija tekstury uniformów, siatkę i wynikowy cel odbić. Obietnice ładowania nadal mogą zapisywać mapy i wywoływać `onload` po zwolnieniu modelu.
- **Potwierdzenie w Node.js**  Po `dispose()` nie wystąpiło zdarzenie zwolnienia ani dla czterech pierwotnych tekstur uniformów, ani dla załadowanej tekstury wybrzeża. Zakończenie dwóch oczekujących map globalnych zmieniło mapę, ustawiło `ready` i wywołało `onload`.
- **Propozycja**  Ustalić własność tekstur i wynikowego celu, zwalniać każdy zasób raz i oznaczać instancję jako zamkniętą. Spóźnione tekstury usuwać przed przypisaniem i wywołaniem powiadomienia.

### P-479 · Pomiar planety i próbkowanie terenu nie odtwarzają pełnego celu renderera

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): cel wraca ze ścianką i poziomem, także po błędzie odczytu.

- **Kod**  [js/models/bodies/kinds/planets.js:368–374](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/models/bodies/kinds/planets.js#L368-L374) i [js/models/bodies/kinds/planets.js:461–476](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/models/bodies/kinds/planets.js#L461-L476).
- **Przyczyna i skutek**  Oba przebiegi zapisują obiekt celu, pomijając ściankę i poziom mipmapy. Przywracają go dopiero po odczycie pikseli. Gdy odczyt rzuci wyjątek, aktywny pozostaje tymczasowy cel, a zwykłe zakończenie zeruje oba indeksy.
- **Potwierdzenie w Node.js**  Na kontrolowanym rendererze zwykłe `measure()` i `sample()` odtworzyły cel z indeksami `[0, 0]` zamiast `[3, 2]`. Po kontrolowanym wyjątku w odczycie oba zostawiły aktywny własny `WebGLRenderTarget`.
- **Propozycja**  Zapisywać cały stan wyboru celu i przywracać go w `finally` we wspólnej funkcji dla pomiaru i próbkowania.

### P-480 · Przełączenie poświaty pulsara przebudowuje geometrie jego wiązek

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wiązki są budowane tylko po zmianie ich rozmiaru i zwalniane raz.

- **Kod**  [js/models/bodies/bodykit.js:322–340](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/models/bodies/bodykit.js#L322-L340) i [js/models/bodies/kinds/pulsars.js:119–130](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/models/bodies/kinds/pulsars.js#L119-L130) oraz [js/models/bodies/kinds/pulsars.js:148–174](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/models/bodies/kinds/pulsars.js#L148-L174).
- **Przyczyna i skutek**  Zarządzanie warstwami wywołuje `setValues({})`. Obsługa parametrów pulsara zawsze wymienia geometrie dwóch wiązek. Dzieje się to przy przełączeniu poświaty i pola, choć długość ani szerokość wiązki się wtedy nie zmienia.
- **Potwierdzenie w Node.js**  Po `setLayers({atmosphere:false})` obie geometrie wiązki zmieniły identyfikatory i poprzednie wysłały dwa zdarzenia `dispose`. Próba końcowego usunięcia wykazała po dwa zdarzenia na każdą geometrię aktualnej wiązki z dwóch ścieżek sprzątania.
- **Propozycja**  Oddzielić zmianę widoczności i aktualizację uniformów od wymiany geometrii. Przebudowywać po zmianie parametrów rozmiaru wiązki i zwalniać aktualne zasoby raz.

### P-481 · Edytor może zapisać układ, którego sam już nie wczyta

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): ten sam limit 64 orbit przy dodawaniu, zapisie i wczytaniu.

- **Kod**  [js/labs/systems/systems.js:91–101](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L91-L101) i [js/labs/systems/systems.js:178–186](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L178-L186) oraz [js/labs/systems/systems.js:586–593](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L586-L593).
- **Przyczyna i skutek**  Wczytywanie ogranicza listę do 64 orbit. Przycisk dodawania zawsze dopisuje kolejną, a zapis używa bieżącego obiektu. Po zapisaniu 65 orbit powrót do tego zasobu kończy się walidacją i odrzuceniem.
- **Potwierdzenie w Node.js**  Uruchomienie rzeczywistego kodu przycisku na zaakceptowanej liście 64 orbit dodało pozycję 65. Wywołanie tego samego walidatora zwróciło `orbits: a list (up to 64)`.
- **Propozycja**  Pobierać limit w edycji i odczycie ze wspólnej reguły. Blokować dodawanie powyżej granicy i walidować dane przed zapisem.

### P-482 · Kopiowanie układu może zaokrąglić dodatni promień orbity do zera

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): kopia zawiera dokładne liczby.

- **Kod**  [js/labs/systems/systems.js:95–101](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L95-L101) i [js/labs/systems/systems.js:197–203](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L197-L203) oraz [js/labs/systems/systems.js:599–602](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L599-L602).
- **Przyczyna i skutek**  `COPY SYSTEM` zaokrągla każdą liczbę do trzech miejsc. Walidator przyjmuje dodatnie odległości poniżej 0,001, ale odrzuca zero. Kopia poprawnego systemu nie musi więc nadawać się do ponownego ustawienia przez API.
- **Potwierdzenie w Node.js**  Poprawna odległość 0,0004 po kliknięciu kopiowania została zapisana jako 0. Ponowna walidacja skopiowanego JSON odrzuciła `orbits[0].distance`.
- **Propozycja**  Kopiować dane JSON bez stratnej zamiany liczb. Zaokrąglać wyłącznie ich prezentację w panelu.

### P-483 · Przebudowa układu może zgubić albo podmienić śledzone ciało

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): śledzone jest to samo ciało; po jego usunięciu wraca widok całego układu.

- **Kod**  [js/labs/systems/systems.js:51–67](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L51-L67) i [js/labs/systems/systems.js:166–171](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L166-L171) oraz [js/labs/systems/systems.js:206–222](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L206-L222) i [js/labs/systems/systems.js:548–561](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L548-L561).
- **Przyczyna i skutek**  Śledzenie przechowuje indeks w tablicy zbudowanych ciał. Usunięcie wcześniejszej orbity albo zmiana liczby księżyców przesuwa indeksy. Przebudowa odtwarza listę z dawnym indeksem, który może już wskazywać inne ciało lub nie mieć odpowiadającej opcji.
- **Potwierdzenie w Node.js**  W próbie listy Słońce, Mars, Ziemia śledzenie Ziemi używało indeksu 2. Po usunięciu Marsa selektor miał pustą wartość, podczas gdy stan utrzymał 2 i żadne ciało nie było śledzone.
- **Propozycja**  Zapamiętywać stabilny identyfikator wpisu. Po przebudowie odszukać to samo ciało i w razie jego usunięcia przywrócić widok całego układu.

### P-484 · Podmiana układu pozostawia przeciąganie odwołujące się do usuniętej orbity

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): przebudowa i podmiana układu kończą przeciąganie.

- **Kod**  [js/labs/systems/systems.js:99–106](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L99-L106) oraz [js/labs/systems/systems.js:368–414](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L368-L414) i [js/labs/systems/systems.js:599–606](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L599-L606).
- **Przyczyna i skutek**  Gest przechowuje indeks orbity. Wczytanie innego układu resetuje wybór i zastępuje listę, ale nie unieważnia gestu. Następny ruch po uchwycie kształtu może odczytać nieistniejącą płaszczyznę.
- **Potwierdzenie w Node.js**  W odizolowanej próbie zdarzeń przeciągano kształt orbity 0, po czym podstawiono układ bez orbit. Następny `pointermove` tego samego wskaźnika rzucił błąd przy odczycie `plane`.
- **Propozycja**  Kończyć gest przed zwolnieniem lub podmianą uchwytów. Przed kolejnym krokiem sprawdzać, czy aktywny uchwyt nadal należy do bieżącego układu.

### P-485 · Oznaczenie dwóch gwiazd rysuje ten sam półprzezroczysty segment trzy razy

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): para gwiazd rysuje jeden odcinek.

- **Kod**  [js/labs/systems/systems.js:437–459](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L437-L459).
- **Przyczyna i skutek**  Tablica geometrii mieści trzy pary końców dla układu potrójnego. Dla pary kod wypełnia dwa zbędne segmenty tymi samymi współrzędnymi i nie ogranicza liczby rysowanych wierzchołków. Nakładające się odcinki zwiększają krycie i liczbę operacji.
- **Potwierdzenie w Node.js**  W prawdziwej `LineSegments` dla gwiazd w `[-3,0,0]` i `[3,0,0]` znalazło się sześć wierzchołków, czyli trzy identyczne odcinki. Materiał był półprzezroczysty z kryciem 0,6, a zakres rysowania pozostawał nieograniczony.
- **Propozycja**  Ustawiać zakres geometrii na dwa wierzchołki dla układu podwójnego i sześć dla potrójnego.

### P-486 · Linijka pomija odległość od środka do pierwszej orbity

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): pierwszy odstęp jest widoczny, tak jak opisuje dokumentacja.

- **Kod**  [docs/labs/systems.md:91–98](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/docs/labs/systems.md#L91-L98) i [js/labs/systems/systems.js:264–274](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L264-L274) oraz [js/labs/systems/systems.js:294–322](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/systems/systems.js#L294-L322).
- **Przyczyna i skutek**  Kod tworzy etykietę pierwszego odstępu, ale ustawia jej `show` na `false` i pętla trwale ją pomija. Włączenie linijki pokazuje tylko odstępy między kolejnymi orbitami.
- **Potwierdzenie w Node.js**  Przy odległościach 12 i 20 rzeczywista funkcja linijki przygotowała etykiety `12.0` i `Δ 8.0`. Pierwsza miała `show: false`, a druga `show: true`.
- **Propozycja**  Wyświetlać pierwszy odstęp tą samą ścieżką co pozostałe. Sprawdzić również układ z jedną orbitą.

### P-487 · Kontrola zmian pomija importy umieszczone bezpośrednio w HTML

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): skrypty wpisane w stronę są analizowane tak jak pliki.

- **Kod**  [tools/quality/changed.mjs:46–57](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/changed.mjs#L46-L57).
- **Przyczyna i skutek**  Skanowanie HTML odczytuje adresy z atrybutów. Treść skryptu modułowego wbudowanego w stronę nie trafia do skanowania JavaScriptu. Gdy inna strona jawnie importuje zmieniony moduł, plik zostaje uznany za rozpoznany i kontrola nie poszerza zakresu.
- **Potwierdzenie w Node.js**  W katalogu prób `a.html` importował `helper.mjs` z wbudowanego modułu, a `b.html` ładował ten sam plik przez `src`. Zmiana `helper.mjs` wybrała tylko `b.html` i nie uruchomiła szerszej kontroli.
- **Propozycja**  Przekazywać treść wykonywalnych skryptów wbudowanych do tego samego analizatora zależności co samodzielne moduły. Rozwiązywać ich względne adresy od strony.

### P-488 · Zmiana strony osadzonej w ramce nie wybiera strony nadrzędnej

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): strona w ramce jest zależnością strony nadrzędnej.

- **Kod**  [tools/quality/changed.mjs:25–26](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/changed.mjs#L25-L26) i [tools/quality/changed.mjs:46–57](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/changed.mjs#L46-L57) oraz [tools/quality/changed.mjs:61–69](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/changed.mjs#L61-L69).
- **Przyczyna i skutek**  Rozpoznawane rozszerzenia nie obejmują HTML, a dodawanie zależności jawnie pomija pliki HTML. Ścieżka samej zmienionej strony jest rozpoznana, więc strona osadzająca jej nie sprawdza.
- **Potwierdzenie w Node.js**  Dla `tools/off.html` z `iframe src='../labs/a.html'` zmiana `labs/a.html` wybrała samą stronę osadzoną. `tools/off.html` nie trafił do zakresu.
- **Propozycja**  Dodać krawędzie dla osadzania HTML, w szczególności `iframe[src]` i `object[data]`. Ograniczyć je do miejsc, które faktycznie ładują stronę jako część bieżącego widoku.

### P-489 · Graf zmian przerywa sprawdzanie zależności w vendor

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): importy bibliotek w `vendor/` prowadzą dalej.

- **Kod**  [tools/quality/changed.mjs:46–57](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/changed.mjs#L46-L57) i [tools/quality/changed.mjs:61–70](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/changed.mjs#L61-L70).
- **Przyczyna i skutek**  Węzeł z `vendor/` jest końcem przejścia, nawet gdy ten plik importuje inny moduł. Gdy zmieniony moduł jest bezpośrednio używany przez inną stronę, plan nie rozpozna pominiętych pośrednich użyć.
- **Potwierdzenie w Node.js**  W próbie `a.html` dochodził do `three.core.js` przez `three.module.js`, a `b.html` ładował `three.core.js` bezpośrednio. Zmiana `three.core.js` wybrała jedynie `b.html`.
- **Propozycja**  Odczytywać statyczne importy plików vendor albo rozszerzać testy o wszystkie strony korzystające z tego pakietu, jeśli pełny graf nie jest dostępny.

### P-490 · Łączenie raportów akceptuje części z różnych planów

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): części muszą pochodzić z jednego planu: ten sam commit, strony, tryby i liczba części.

- **Kod**  [tools/quality.mjs:204–217](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality.mjs#L204-L217).
- **Przyczyna i skutek**  Kontrola zbiera numery części do jednego zbioru, a liczbę części przyjmuje jako maksymalne napotkane `n`. Nie sprawdza zgodności `n`, zakresu ani identyfikatora planu. Raporty z odrębnych uruchomień mogą wypełnić tę samą numerację.
- **Potwierdzenie w Node.js**  Scalenie pliku oznaczonego `1/1` z plikiem `2/2` zakończyło się bez `browser/shard-missing` i przyjęło dwa przebiegi. Osobna próba zaakceptowała dane raportu już oznaczonego jako `merged`.
- **Propozycja**  Walidować każdą część względem identycznego manifestu, w tym zakresu, liczby części, rewizji, trybów i zestawu stron. Oddzielić przyjmowane części od już scalonych raportów.

### P-491 · Duplikat części podwójnie nalicza wyniki w scalonej kontroli

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): powtórzona część jest odrzucana i zgłaszana.

- **Kod**  [tools/quality.mjs:205–216](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality.mjs#L205-L216) i [tools/quality/history.mjs:44–54](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/history.mjs#L44-L54).
- **Przyczyna i skutek**  Zbiór `got` usuwa duplikat wyłącznie na potrzeby sprawdzania braków. Każdy odczytany raport jest wcześniej albo równocześnie dopisywany do wyników. Powtórzenie artefaktu zwiększa liczbę prób i może zwiększać liczbę wystąpień błędu.
- **Potwierdzenie w Node.js**  Katalog z dwiema kopiami `1/2` i jedną `2/2` przeszedł kontrolę kompletności. Agregat zawierał trzy przebiegi, w tym oba z tej samej części.
- **Propozycja**  Sprawdzać unikalność numeru przed dodaniem danych do agregatu. Zgłaszać powtórzenie jako niepełny lub niespójny zestaw, zamiast rozliczać oba pliki.

### P-492 · Poprawny JSON raportu z nieprawidłowym polem zatrzymuje scalanie

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): budowa części jest sprawdzana, a pozostałe części składają się dalej.

- **Kod**  [tools/quality.mjs:204–217](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality.mjs#L204-L217) oraz [tools/quality.mjs:173–197](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality.mjs#L173-L197).
- **Przyczyna i skutek**  Obsługa błędu obejmuje tylko odczyt i parsowanie JSON. Potem kod zakłada, że `runs`, `skipped`, `slow` i `modes` są iterowalne. Wadliwy typ może zakończyć całe narzędzie przed zapisaniem zbiorczego raportu.
- **Potwierdzenie w Node.js**  Część `1/1` z poprawnym składniowo JSON i `browser.runs: null` rzuciła `b.runs is not iterable`. Nie powstał wpis oznaczający część jako niepełną.
- **Propozycja**  Walidować schemat każdej części przed kopiowaniem i odnotować konkretne wadliwe pole. Kontynuować scalanie pozostałych części.

### P-493 · Filtr zmian ukrywa błędne opcje trybu i liczby procesów

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wszystkie opcje są sprawdzane przed wyborem stron.

- **Kod**  [tools/quality.mjs:122–146](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality.mjs#L122-L146).
- **Przyczyna i skutek**  Gdy zmienione pliki nie wybiorą stron, sterowanie kończy tę gałąź przed walidacją `--modes` i `--jobs`. Błędne opcje pozostają niezauważone do pierwszej zmiany wpływającej na stronę.
- **Potwierdzenie w Node.js**  W odizolowanej próbie logiki CLI z wynikiem zero stron i `--modes=surprise --jobs=foo` nie odnotowano błędu i nie uruchomiono sprawdzania. Przy stronie do zbadania te same opcje dały `browser/bad-config`.
- **Propozycja**  Sprawdzać komplet opcji programu przed filtrowaniem stron i przed decyzją, że przeglądarka nie ma pracy.

### P-494 · Tryb przeglądarkowy może zaliczyć zakres bez żadnego pasującego zadania

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): brak pasującego zadania daje kontrolę niepełną, a pojedyncze strony są pomijane z powodem.

- **Kod**  [tools/quality/plan.mjs:19–33](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/plan.mjs#L19-L33) i [tools/quality/browser.mjs:65–74](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/browser.mjs#L65-L74) oraz [tools/quality.mjs:140–161](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality.mjs#L140-L161).
- **Przyczyna i skutek**  Planer dodaje stronę z pustą listą trybów, gdy żaden wybrany tryb do niej nie pasuje. Narzędzie liczy stronę do zakresu, a kontrola pokrycia sprawdza jedynie zaplanowane kombinacje. Program może zakończyć się powodzeniem bez prób.
- **Potwierdzenie w Node.js**  Jedno laboratorium z `--modes=saves`, który dotyczy gotowych scen w edytorze, dostało wpis z `modes: []`. Kontrolowany `runBrowser()` zwrócił zero przebiegów, zero pominięć i zero błędów.
- **Propozycja**  Odróżniać pustą część poprawnego planu od braku pasujących zadań w całym wybranym zakresie. Raportować brak pokrycia albo jawne pominięcie z powodem.

### P-495 · Podział kontroli może pominąć samosprawdzenie aktywnego trybu we wszystkich częściach

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): pierwsza część bada próbki wszystkich wybranych trybów.

- **Kod**  [tools/quality.mjs:147–153](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality.mjs#L147-L153) i [tools/quality/browser.mjs:162–173](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/browser.mjs#L162-L173).
- **Przyczyna i skutek**  Wyłącznie pierwsza część ma `selfTest: true`, a samosprawdzenie wymaga, aby dany tryb trafił do kolejki tej części. Tryby przydzielone wyłącznie innym częściom przechodzą bez sprawdzenia własnych próbek.
- **Potwierdzenie w Node.js**  W kontrolowanym przebiegu część 1 wykonała `clean` i `values`. Część 2 wykonała `api`, `race` i `leak` oraz próbę czystą. Licznik wywołań trzech samosprawdzeń wyniósł zero.
- **Propozycja**  Zlecić pierwszej części samosprawdzenia wszystkich wybranych trybów albo wskazać jedną odpowiedzialną część dla każdego trybu w manifeście.

### P-496 · Brak list do przełączania może zamknąć wcześniejsze zgłoszenie o wycieku

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): brak list to pominięcie z powodem, a historia zostawia wcześniejszy wpis.

- **Kod**  [tools/quality/leak.mjs:63–73](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/leak.mjs#L63-L73) i [tools/quality/leak.mjs:107–124](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/leak.mjs#L107-L124) oraz [tools/quality/browser.mjs:83–92](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/browser.mjs#L83-L92) i [tools/quality.mjs:178–185](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality.mjs#L178-L185).
- **Przyczyna i skutek**  Próba zwraca pustą listę przy braku pasujących kontrolek i dodaje tylko notatkę do konsoli. Wywołujący zapisuje status `ok`, więc historia uznaje wynik poprzedniego pomiaru za zniknięty, chociaż liczniki nie zostały porównane.
- **Potwierdzenie w Node.js**  Kontrolowany `page.evaluate()` zwrócił `{none:true}`. `probeLeak()` zwróciło pustą tablicę bez `skip`. Gałąź zapisująca przebieg klasyfikuje taki kształt jako udany pomiar.
- **Propozycja**  Zwracać jawne `skip` z powodem przy braku próbki. Aktualizować historię tylko dla wykonanej kontroli z porównaniem liczników.

### P-497 · Nawigacja podczas próby wyścigu znika z historii jako rzekomy brak błędu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): nawigacja i brak porównania to pominięcie z powodem.

- **Kod**  [tools/quality/race.mjs:189–197](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/race.mjs#L189-L197) i [tools/quality/browser.mjs:83–92](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/browser.mjs#L83-L92) oraz [tools/quality.mjs:178–185](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality.mjs#L178-L185).
- **Przyczyna i skutek**  Próba klasyfikuje przerwanie kontekstu przez nawigację tylko w komunikacie konsoli. Zwraca pustą tablicę bez flagi `skip`. Po sklasyfikowaniu tej tablicy jako `ok` historia może zamknąć starszy wpis dla trybu `race`.
- **Potwierdzenie w Node.js**  Kontrolowane `goto()` rzuciło błąd utraconego kontekstu po nawigacji. `probeRace()` zwróciło `[]`, a historia z zakresem wynikającym z normalnej klasyfikacji przeniosła wcześniejsze `race/stale` do `gone`.
- **Propozycja**  Oznaczać zmianę strony jako jawne pominięcie albo częściowy przebieg. Zachowywać wcześniejsze wpisy, jeśli porównanie nie zostało zakończone.

### P-498 · Sonda macierzy WebGL sprawdza pierwszą macierz zamiast faktycznie wysyłanego zakresu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): sprawdzany jest dokładnie wysyłany zakres, ze wszystkimi macierzami.

- **Kod**  [tools/quality/probe.mjs:66–74](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/probe.mjs#L66-L74) i [tools/quality/probe.mjs:205–208](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/probe.mjs#L205-L208).
- **Przyczyna i skutek**  Nakładka zawsze czyta elementy 0–15 tablicy. Wywołanie WebGL2 może wskazać przesunięcie i długość, a wysyłany zakres może zawierać więcej macierzy. Błąd w drugiej macierzy jest pomijany, a błąd w niewysyłanym początku może zostać zgłoszony.
- **Potwierdzenie w Node.js**  Z `NaN` w drugiej macierzy licznik pozostał zero zarówno dla przesłania obu macierzy, jak i dla `srcOffset=16`. Gdy `NaN` leżało w pierwszej macierzy, ale wysyłano wyłącznie drugą, licznik wzrósł do 1.
- **Propozycja**  Wyznaczać zakres elementów przekazany w wywołaniu i sprawdzać wszystkie macierze właśnie w nim.

### P-499 · Kontrola ułamków pomija prawidłowe pola ustawione na zero

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zero jest dobrą bazą próby, a limit liczy pola z suwakiem.

- **Kod**  [tools/quality/probe.mjs:75–85](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/probe.mjs#L75-L85) i [tools/quality/probe.mjs:210–215](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/probe.mjs#L210-L215).
- **Przyczyna i skutek**  Lista kandydatów z góry wyrzuca pola o wartości zero. Limit 12 jest stosowany przed znalezieniem kontrolek, więc metadane bez odpowiadających pól mogą też przesłonić suwak znajdujący się dalej.
- **Potwierdzenie w Node.js**  Kontrolowane API zaakceptowało ułamki, a sonda pokazała `count: 2.5` i pominęła suwak `angle` ustawiony na 0. Po dodaniu trzynastu liczb bez kontrolek pominęła również `count`.
- **Propozycja**  Dopuszczać zero jako bazę próby, a limit stosować do pól, które przeszły dopasowanie kontrolki i wartości.

### P-500 · Cache przykładów słownika API zwraca dane z innego katalogu projektu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): przykłady są pamiętane osobno dla każdego katalogu.

- **Kod**  [tools/quality/probe.mjs:42–50](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/probe.mjs#L42-L50) i [tools/quality/race.mjs:111–113](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/race.mjs#L111-L113) oraz [tools/quality/race.mjs:167–174](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/race.mjs#L167-L174).
- **Przyczyna i skutek**  `examples(root)` przechowuje jedną mapę dla wszystkich wywołań procesu. Uruchomienie runnera z innym katalogiem w tym samym procesie korzysta ze starych przykładów, więc sprawdza niewłaściwe argumenty lub pomija jedyne dostępne przykłady.
- **Potwierdzenie w Node.js**  Pierwszy katalog dokumentacji zawierał wyłącznie `AaApi.x(1)`. Drugi zawierał tylko `BbApi.y(2)`. Zarówno pierwsze, jak i drugie wywołanie `examples()` zwróciło klucz `AaApi.x`.
- **Propozycja**  Rozdzielić pamięć podręczną według rozpoznanej ścieżki projektu albo utrzymywać ją w obrębie pojedynczego uruchomienia.

### P-501 · Doktor modeli widzi trójkąty wyłączone przez drawRange

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): drzewo bierze zakres rysowania.

- **Kod**  [tools/doctor/modeldoctor.js:336–352](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/doctor/modeldoctor.js#L336-L352) i [tools/doctor/modeldoctor.js:475–501](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/doctor/modeldoctor.js#L475-L501).
- **Przyczyna i skutek**  Nowe drzewo przecina wszystkie trójkąty z podanych grup lub całego bufora bez zakresu rysowania. Wyłączona powierzchnia może zasłonić trafienie potrzebne do wykrycia otworu.
- **Potwierdzenie w Node.js**  W bezpośrednim porównaniu promienia raycast Three.js trafił aktywny trójkąt w odległości 2, a drzewo wybrało wyłączony trójkąt w odległości 1. Sześcian po usunięciu ściany przez `drawRange` nie dostał zgłoszenia `seethrough`.
- **Propozycja**  Przecinać zakresy grup z `geometry.drawRange` tak jak renderer. Dodać porównanie wyniku z pełną siatką i usuniętą ścianą.

### P-502 · Drzewo Doktora pomija trójkąty zwykłego materiału poza grupami

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): grupy liczą się tylko przy tablicy materiałów.

- **Kod**  [tools/doctor/modeldoctor.js:336–352](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/doctor/modeldoctor.js#L336-L352) i [tools/doctor/modeldoctor.js:484–501](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/doctor/modeldoctor.js#L484-L501).
- **Przyczyna i skutek**  Budowa drzewa zawsze wycina zakresy grup, jeśli geometria je ma. Przy jednym wspólnym materiale Three.js używa zakresu rysowania całej geometrii, niezależnie od grup. Drzewo może zgubić najbliższą rysowaną ścianę.
- **Potwierdzenie w Node.js**  Dwa trójkąty z jednym materiałem i grupą obejmującą tylko dalszy. Three.js zwrócił trafienia w odległościach 1 i 2, a drzewo zwróciło dalsze trafienie w odległości 2.
- **Propozycja**  Stosować grupy wyłącznie w ścieżce tablicy materiałów. Uzgodnić zakresy z tymi używanymi przy rysowaniu i raycaście.

### P-503 · Doktor szuka trafień morfowanej siatki w jej pozie wyjściowej

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): morfowana siatka jest badana w bieżącej pozie.

- **Kod**  [tools/doctor/modeldoctor.js:338–351](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/doctor/modeldoctor.js#L338-L351) i [tools/doctor/modeldoctor.js:475–501](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/doctor/modeldoctor.js#L475-L501).
- **Przyczyna i skutek**  Drzewo czyta położenia tylko z `geometry.attributes.position`, więc pomija aktualne wpływy celów morfowania. Kontrole promieni mogą brać pod uwagę trójkąty w miejscu, w którym już ich nie ma.
- **Potwierdzenie w Node.js**  Cel morfowania przestawił trójkąt o 3 jednostki w X. W pozie docelowej Three.js trafił wyłącznie przy X=3, a drzewo zgłosiło trafienie wyłącznie przy X=0.
- **Propozycja**  Pobierać wierzchołki aktualnej pozy zgodnie z interfejsem siatki albo jawnie raportować, że badana jest poza bazowa.

### P-504 · Doktor pomija bardzo małe trójkąty po zmianie algorytmu trafień

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): próg zależy od wielkości trójkąta.

- **Kod**  [tools/doctor/modeldoctor.js:377–397](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/doctor/modeldoctor.js#L377-L397).
- **Przyczyna i skutek**  Próg wyznacznika `1e-12` jest stały w jednostkach świata. Dla małych trójkątów prostopadły promień może dać wyznacznik mniejszy od progu. Trójkąt zostaje odrzucony jako równoległy.
- **Potwierdzenie w Node.js**  Przy jednolicie przeskalowanym trójkącie o wymiarach poniżej mikrometra Three.js trafił go z odległości 1, a drzewo zwróciło `null`.
- **Propozycja**  Stosować tolerancję proporcjonalną do rozmiaru krawędzi i kierunku promienia, albo użyć tej samej procedury przecięcia co Three.js.

### P-505 · Rozbijanie pudełek w Doktorze uznaje dowolne 72 wierzchołki za dwa zamknięte pudełka

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): rozkładane są tylko siatki oznaczone przez generator pudełek, a uwagi części zostają.

- **Kod**  [tools/doctor/modeldoctor.js:1026–1049](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/doctor/modeldoctor.js#L1026-L1049).
- **Przyczyna i skutek**  `explodeBoxes()` rozpoznaje źródło wyłącznie po typie bufora, braku indeksu i wielokrotności 36 wierzchołków. Dzieli także dowolną importowaną siatkę, oznacza fragmenty jako zamknięte i pomija ustawienia diagnostyczne oryginalnego obiektu.
- **Potwierdzenie w Node.js**  Nieindeksowana siatka z 72 wierzchołkami bez struktury pudełka została zastąpiona dwiema częściami z `closed: true`. Oryginalny `doctorSkip: true` przepadł.
- **Propozycja**  Używać znacznika pochodzenia dodawanego przez generator pudełek. Zachować flagi diagnostyczne podczas rozbijania.

### P-506 · Specjalny limit wolnej strony skraca niektóre próby względem ustawień użytkownika

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): jeden limit dla wszystkich trybów.

- **Kod**  [tools/quality/browser.mjs:24–28](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/browser.mjs#L24-L28) i [tools/quality/browser.mjs:83–105](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/browser.mjs#L83-L105) oraz [tools/quality/browser.mjs:177–181](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/browser.mjs#L177-L181).
- **Przyczyna i skutek**  Dla tej samej strony zwykłe otwarcie bierze większą z wartości specjalnej i podwojonej wartości `--timeout`. Próby API, zapisu i inne wyspecjalizowane tryby bezwarunkowo podstawiają limit specjalny. Większy limit żądany przez operatora jest w tych trybach tracony.
- **Potwierdzenie w Node.js**  Dla warszawskiej sceny z `--timeout=150000` podstawienie rzeczywistych wzorów dało 300 s dla zwykłego otwarcia oraz 120 s dla API, zapisu i innych prób specjalnych.
- **Propozycja**  Stosować jedną funkcję do wyznaczania limitu dla wszystkich trybów, z ewentualnymi jawnymi limitami poszczególnych operacji. Raportować użyte wartości.

### P-507 · Filtr zmian pomija zasób odczytany przez stronę z pośredniego pliku JSON

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): ścieżki zasobów w plikach JSON też są zależnościami.

- **Kod**  [tools/quality/changed.mjs:46–57](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/changed.mjs#L46-L57) i [tools/quality/changed.mjs:61–70](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/tools/quality/changed.mjs#L61-L70).
- **Przyczyna i skutek**  Graf dochodzi do pobranego JSON, lecz nie analizuje ścieżek zasobów wewnątrz takich danych. Jeśli inna strona jawnie ładuje zmieniony zasób, ogólny tryb awaryjny się nie włącza.
- **Potwierdzenie w Node.js**  W katalogu prób pierwsza strona odczytywała scenę JSON wskazującą `brick.png`, a druga ładowała tę teksturę bezpośrednio. Zmiana tekstury wybrała tylko drugą stronę.
- **Propozycja**  Uwzględnić znane formaty danych scen i manifestów z odwołaniami do zasobów. Przy nierozpoznanym formacie danych zachować ostrożniejszy zakres.

### P-508 · Scena przyjmuje pozycję z brakującą współrzędną

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): brak współrzędnej to zero, tak samo przed zapisem i po nim.

- **Kod**  `js/scene/scene-data.js:72–87`.
- **Przyczyna i skutek**  Sprawdzenie wektora przez `every()` pomija puste miejsca w tablicy. Normalizacja przepuszcza pozycję bez jednej współrzędnej. Po zapisie JSON ta sama współrzędna staje się `null`, a następne wczytanie zamienia ją na zero.
- **Potwierdzenie w Node.js**  `normalize()` zachowało puste miejsce pod indeksem 1 w pozycji `[0, , 2]`. Po zapisie i ponownej normalizacji odczytano `[0, 0, 2]`.
- **Propozycja**  Sprawdzać wartości dla wszystkich trzech indeksów i stosować jedną regułę wobec brakującej współrzędnej na wejściu JS oraz JSON.

### P-509 · Zapis gry przyjmuje niepełną pozycję podnoszonego przedmiotu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): każda składowa jest sprawdzana według indeksu.

- **Kod**  `js/scene/save.js:74–86`, `js/engine/game-save.js:31–48`.
- **Przyczyna i skutek**  Walidacja pozycji sprawdza długość tablicy i wywołuje `every()`, które pomija puste indeksy. Odtwarzanie przekazuje pozycję do obiektu Three.js, więc brakująca składowa może rozpropagować się do transformacji przedmiotu.
- **Potwierdzenie w Node.js**  `normalizeSave()` przyjęło zapis przedmiotu z pozycją `[0, , 2]`. W próbie `applySave()` obiekt Three.js miał pozycję `[0, undefined, 2]` w momencie synchronizacji świata.
- **Propozycja**  Sprawdzać składowe pozycji i obrotu według indeksu przed dopuszczeniem rekordu do odtwarzania.

### P-510 · Nieskończony okres orbity znika po zapisaniu sceny

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): okres musi być skończony.

- **Kod**  `js/scene/scene-data.js:85–88`.
- **Przyczyna i skutek**  Warunek dla `period` przyjmuje każdą wartość większą od zera, w tym `Infinity`. JSON zapisuje taką liczbę jako `null`, a wczytanie usuwa pole, przez co scena po odtworzeniu może korzystać z domyślnego okresu.
- **Potwierdzenie w Node.js**  Normalizacja zachowała `period: Infinity`. Po przejściu przez `JSON.stringify()` i ponownej normalizacji pole zniknęło.
- **Propozycja**  Akceptować skończony dodatni okres i stosować domyślną wartość już podczas pierwszej normalizacji.

### P-511 · Fałszywy warunek reguły zmienia się w regułę bez warunków

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): podany, ale zły warunek wyłącza regułę; brak warunku to tylko brak pola albo `null`.

- **Kod**  `js/scene/rules.js:95–111`.
- **Przyczyna i skutek**  Zamiana pojedynczego warunku na tablicę używa testu prawdziwości. Wartości `false`, `0` i pusty tekst znikają, więc błędnie zapisany warunek przepuszcza akcję przy zdarzeniu `when`.
- **Potwierdzenie w Node.js**  Normalizacja reguły startowej z `if: false` zachowała akcję bez pola `if` i bez oznaczeń `off` lub `bad`. Po `start()` licznik wzrósł do 1. To przypadek graniczny wcześniejszego P-101 po zmianie walidacji.
- **Propozycja**  Rozróżnić brak pola od obecnego pola o niewłaściwym kształcie. Błędne warunki oznaczać jako nieprawidłowe i wyłączać regułę.

### P-512 · Nieskończony interwał reguły zmienia jej status po eksporcie

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): odstęp musi być skończony.

- **Kod**  `js/scene/rules.js:43–54, 95–111`.
- **Przyczyna i skutek**  Sprawdzenie dopuszcza `every: Infinity`. Zapis zamienia interwał na `null`, który przy następnym imporcie jest odrzucany jako błędny warunek wyzwolenia.
- **Potwierdzenie w Node.js**  Przed zapisem reguła miała `when.every === Infinity` i była włączona. Po zapisie i odczycie miała `off: true` i `bad: ['when']`.
- **Propozycja**  Wymagać skończonego dodatniego interwału już przy pierwszym odczycie.

### P-513 · Odczyt slotu ignoruje scenę i numer zapisane w jego zawartości

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zapis musi należeć do tej sceny i tego slotu; starsze bez tych danych są przyjmowane.

- **Kod**  `js/scene/save.js:96–132`, `js/engine/game-save.js:84–104`.
- **Przyczyna i skutek**  Klucz magazynu decyduje, gdzie pojawi się zapis, a `read()` oddaje jego zawartość bez porównania metadanych. Źle przypisany wpis może więc przekazać do odtwarzania dane innej sceny pod numerem pokazywanym w bieżącym menu.
- **Potwierdzenie w Node.js**  Pod kluczem `gameLab.save.a.1` umieszczono zapis ze sceną `b` i slotem `9`. Lista pokazała slot `1`, a jego odczyt oddał scenę `b` i slot `9`.
- **Propozycja**  Porównywać identyfikator sceny i znormalizowany numer z kluczem. Uwzględnić rozpoznawane dawne identyfikatory oraz starsze formaty bez metadanych.

### P-514 · Porównanie czasu zapisu jako tekstu może wybrać starszy slot

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): daty są porównywane jako czas; przy remisie wygrywa zwykły klucz slotu.

- **Kod**  `js/scene/save.js:60–64, 99–115, 134–136`.
- **Przyczyna i skutek**  Przy zbieżnych kluczach slotu i wyborze najnowszego zapisu porównywane są surowe napisy `savedAt`. Błędna data może wygrać z prawidłową, a porządek napisów z różnymi strefami czasowymi może odbiegać od kolejności zdarzeń.
- **Potwierdzenie w Node.js**  Zapis z `savedAt: 'tomorrow'` pod starszym kluczem `01` wygrał z prawidłową datą ISO pod kluczem `1`.
- **Propozycja**  Porównywać poprawne daty jako czas liczbowy i ustalić pierwszeństwo klucza kanonicznego, gdy daty nie da się rozstrzygnąć.

### P-515 · Migracja może usunąć jedyny poprawny profil wyglądu kamery

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wpisy obu map są sprawdzane przed połączeniem.

- **Kod**  `js/scene/assets.js:97–112`.
- **Przyczyna i skutek**  Migracja łączy mapy przed sprawdzeniem ich wpisów. Uszkodzona wartość pod aktualnym kluczem ma pierwszeństwo, więc zasłania profil z dawnego magazynu. Po zapisaniu połączonej mapy starszy klucz jest usuwany.
- **Potwierdzenie w Node.js**  Dawny `Vintage` miał `exposure: 2`, a aktualny wpis `Vintage` miał wartość `null`. Odczyt nie zwrócił profilu i usunął stary klucz.
- **Propozycja**  Sprawdzać wpisy obu map przed scaleniem. Ważny wpis z dawnego klucza zachować, jeśli aktualny jest uszkodzony.

### P-516 · Uszkodzony wpis przerywa instalowanie zasobów sceny w połowie

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zły wpis trafia na listę odrzuconych, a reszta się instaluje.

- **Kod**  `js/scene/assets.js:139–145`.
- **Przyczyna i skutek**  Pętla instalacji od razu czyta pola wpisu i zapisuje po jednej pozycji. Błędny wpis przerywa pętlę wyjątkiem. Zasoby zapisane wcześniej zostają, następne są pomijane, a wywołujący traci zbiorczy wynik.
- **Potwierdzenie w Node.js**  Z listy z poprawnym zasobem `First`, wartością `null` i poprawnym `Last` zapisano tylko `First`. Wyjątek przerwał odczyt pola `kind`.
- **Propozycja**  Sprawdzać każdy wpis przed użyciem i zwracać opis odrzuconych pozycji obok błędów magazynu. Kontynuować instalację poprawnych wpisów.

### P-517 · Edytor nie odświeża zasobów po wyczyszczeniu magazynu w innej karcie

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wyczyszczenie magazynu w innej karcie też odświeża.

- **Kod**  `js/scene/assets.js:149–151`, `editor/js/main.js:150`.
- **Przyczyna i skutek**  Słuchacz reaguje wyłącznie na klucz zasobów. Zdarzenie po `localStorage.clear()` ma `key: null`, więc karta edytora pomija zmianę i może nadal wyświetlać usunięte zasoby.
- **Potwierdzenie w Node.js**  Słuchacz otrzymał zdarzenie z kluczem zasobów i zdarzenie z `key: null` z tego samego magazynu. Funkcja odświeżania wywołała się raz.
- **Propozycja**  Uwzględnić zdarzenie o pustym kluczu dla `localStorage` i odświeżyć listy oraz zależny podgląd.

### P-518 · Wyjątek odbiorcy zmiany zatrzymuje automatyczny zapis edytora

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zapis jest planowany przed słuchaczami, a błąd jednego okna nie zatrzymuje pozostałych.

- **Kod**  `editor/js/core/store.js:18–28, 81–86`.
- **Przyczyna i skutek**  Magazyn mutuje scenę, wywołuje słuchaczy po kolei i dopiero potem planuje zapis. Wyjątek odbiorcy opuszcza funkcję przed aktualizacją pozostałych paneli i przed ustawieniem timera. To ten sam mechanizm awarii co w P-329, tutaj obejmuje też zapis sceny.
- **Potwierdzenie w Node.js**  Po `add()` obiekt był w scenie, drugi słuchacz nie dostał sygnału, a po 330 ms w magazynie nadal brakowało zapisu.
- **Propozycja**  Zlecić zapis niezależnie od słuchaczy. Izolować błędy poszczególnych odbiorców i rejestrować je bez blokowania pozostałych.

### P-519 · Próba na sucho magazynu może zmienić historię Cofnij i Ponów

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): próba przywraca też obie historie.

- **Kod**  `editor/js/core/store.js:40–55, 67–70`.
- **Przyczyna i skutek**  `trial()` przywraca scenę i zaznaczenie, ale `undo()` oraz `redo()` bezpośrednio przestawiają oba stosy historii. Dotyczy to użycia publicznego magazynu w funkcji przekazanej do `trial()`. Obecna lista poleceń Scene API nie wystawia operacji Cofnij i Ponów.
- **Potwierdzenie w Node.js**  Po dodaniu obiektu `trial(() => undo())` przywróciło obiekt, ale `canUndo` zmieniło się na `false`, a `canRedo` na `true`.
- **Propozycja**  Przywracać oba stosy i znacznik grupowania zmian po próbie albo filtrować operacje historii w trybie próbnym.

### P-520 · Pusty wpis stanu zachowania zatrzymuje odtwarzanie zapisu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zły wpis obiektu jest pomijany z ostrzeżeniem.

- **Kod**  `js/scene/save.js:60–70`, `js/engine/game-save.js:85–106`.
- **Przyczyna i skutek**  Walidator dopuszcza dowolną zawartość mapy `objects`. Dla znanego ID `applySave()` odczytuje pole `behavior` przed wejściem do lokalnej obsługi błędów. Wystarczy jeden wpis `null`, aby przerwać wczytywanie pozostałych obiektów.
- **Potwierdzenie w Node.js**  `normalizeSave()` przyjęło `objects: {x: null}`. `applySave()` z obiektem `x` przerwało operację na dostępie do `behavior`.
- **Propozycja**  Sprawdzać typ każdego wpisu wraz z identyfikatorem zachowania w normalizacji i wyświetlać świadomą decyzję o pominięciu lub odrzuceniu zapisu przed jego zastosowaniem.

### P-521 · Własny materiał z prefiksem `preset:` trafia na listę bez możliwości użycia

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): taka nazwa dostaje na liście przedrostek `asset:`, a dawne sceny dalej się odczytują.

- **Kod**  `js/scene/assets.js:122–137`, `js/scene/materials.js:26–39`, `js/scene/api.js:155–163`.
- **Przyczyna i skutek**  Lista oddaje zapisane nazwy jako wartości wyboru. Resolver kieruje każdą wartość zaczynającą się od `preset:` do zestawu materiałów wbudowanych. Nazwa własnego materiału może więc wskazać inny materiał albo nie rozwiązać się do żadnego.
- **Potwierdzenie w Node.js**  Zapisany `preset:mine` pojawił się na liście jako zasób. `materialDef('preset:mine')` zwróciło `null`.
- **Propozycja**  Rozdzielić identyfikatory materiałów wbudowanych i zapisanych w laboratorium. Dla dotychczasowych scen zachować odczyt niejednoznacznych nazw z opisanym pierwszeństwem.

### P-522 · Po zatrzymaniu gry edytor włącza pole, dla którego brak obsługiwanych zachowań

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): po zatrzymaniu wraca poprzednia blokada pól, a okna odświeżają się według obiektu.

- **Kod**  `editor/js/ui/toolbar.js:55–58`, `editor/js/ui/panels.js:190–195`.
- **Przyczyna i skutek**  Pasek kończący grę ustawia `disabled = false` na wszystkich kontrolkach objętych blokadą. Własności obiektu wyłączają wybór zachowania, gdy lista pasujących zachowań jest pusta. Zatrzymanie gry usuwa również tę niezależną blokadę do następnego odświeżenia.
- **Potwierdzenie w Node.js**  Na prawdziwym `createToolbar()` ze sterowanym DOM przejście Graj → Stop zmieniło `oBehavior.disabled` z `true` na `false` dla kontrolki wyłączonej przed uruchomieniem.
- **Propozycja**  Oddzielić blokadę podczas gry od warunków dostępności pól. Po zatrzymaniu odtworzyć dostępność przez logikę właściwego panelu.

### P-523 · Wczytanie stanu może uruchomić regułę z błędnym warunkiem

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): reguła z błędem nigdy się nie wykonuje, także po wczytaniu.

- **Kod**  `js/scene/rules.js:189–192, 223–226, 284–306`.
- **Przyczyna i skutek**  Rozruch i skutek `enable` biorą pod uwagę oznaczenie `bad`. Wczytanie przepisuje zbiór wyłączeń ze starego zapisu. Gdy reguła nadal ma tę samą nazwę, ale jej obecna definicja ma błędny warunek, trafia do wykonania po usunięciu tego warunku przez normalizację.
- **Potwierdzenie w Node.js**  W obecnej definicji reguła `wrong` miała błędne `if` i `every: 1`. Po wczytaniu stanu, w którym nazwa była znana i włączona, licznik wzrósł do 1 po sekundzie nawet z `sameScene: false`.
- **Propozycja**  Zawsze uwzględniać bieżące `bad` w sprawdzeniu aktywności, niezależnie od historii `off` w pliku zapisu.

### P-524 · Usunięty obiekt spełnia warunek wyłączonego sygnału

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): brak obiektu albo sygnału nie spełnia żadnego z obu warunków.

- **Kod**  `js/scene/rules.js:132–136, 173–186`.
- **Przyczyna i skutek**  Sprawdzenie sygnału sprowadza brak obiektu do `false`. Warunek `value: false` odwraca ten wynik, przez co może wykonać akcję po usunięciu obiektu albo przy nieaktualnej nazwie. Doktor wykrywa brak obiektu, ale ten stan dalej przechodzi w grze.
- **Potwierdzenie w Node.js**  Reguła startowa oczekująca wyłączonego `ready` na obiekcie `deleted` zwiększyła `score` do 1 w pustej scenie.
- **Propozycja**  Rozróżniać brak obiektu lub sygnału od prawidłowej wartości `false`. Wymagać rozpoznanego obiektu przed porównaniem sygnału.

### P-525 · Literówka jednego skutku przepuszcza resztę reguły bez diagnostyki

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zły skutek wyłącza regułę i jest pokazany z numerem (`then 2`).

- **Kod**  `js/scene/rules.js:68–79, 104–111, 143–153`.
- **Przyczyna i skutek**  Normalizacja odrzuca nierozpoznane `then` bez zachowania jego indeksu. Doktor widzi już skróconą listę i nie podnosi błędu, jeśli został choć jeden skutek. Scena może np. przyznać punkty i pominąć uruchomienie kolejnego etapu.
- **Potwierdzenie w Node.js**  Reguła z `then: [{add:'score'}, {enablee:'Stage2'}]` zwiększyła licznik. Po normalizacji został jeden skutek, a `checkRules()` zwróciło pustą listę problemów.
- **Propozycja**  Zachować rozpoznanie błędnego indeksu `then` po imporcie. Wyłączyć niepełną regułę do czasu poprawki lub wprost wyróżnić w edytorze możliwość wykonania tylko części skutków.

### P-526 · Zapis zakończonej gry pomija ekran końca i może wznowić fizykę

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wczytana gra zakończona z „stop” stoi i pokazuje wynik; „live” żyje dalej bez ponownego ekranu.

- **Kod**  `js/engine/play.js:108–115, 155–164, 200–223, 413–431`.
- **Przyczyna i skutek**  Zwykły koniec gry z `rules.end: 'stop'` ustawia `frozen` i pokazuje ekran wyniku. Odtworzenie zapisu przechodzi bezpośrednio do fazy `ended` bez tych dwóch kroków. Pętla odczytuje fazę końcową razem z `frozen === false` i wykonuje zachowania.
- **Potwierdzenie w Node.js**  Próba na fragmentach bieżącego modułu wykonała gałąź odtworzenia i warunek ruchu. Powstało `phase: 'ended'`, `frozen: false`, `moving: true`. Wywołania ekranu wyniku pozostają wyłącznie w innym przebiegu, `onEnd()`.
- **Propozycja**  Wydzielić ustawienie końcowego stanu i ekranu ze zwykłego przejścia. Wywołać je także z zapisu, zachowując decyzję `stop`/`live` i bez ponownego emitowania wygranej.

### P-527 · Drzewko zachowuje efekt ulepszenia po zmianie jego wymaganych zależności

> ⏸ **Do decyzji właściciela** (2026-12-29): prawdziwe, ale trzeba wybrać zasadę. A: kupione ulepszenie zostaje, choć drzewko ma nowe wymaganie (jak dziś). B: ulepszenie bez spełnionego wymagania znika, a punkty wracają.

- **Kod**  `js/gameui/tree/tree.js:99–118, 143–173`, `js/engine/game-save.js:110–114`.
- **Przyczyna i skutek**  Drzewko odtwarza poziomy według ID i zakresu, bez sprawdzenia aktualnej osiągalności. Jeśli po aktualizacji ten sam węzeł wymaga wcześniej niepotrzebnego zakupu, wczytany poziom działa bez niego. Pozostałe efekty lub gałęzie mogą zależeć od tego sprzecznego stanu.
- **Potwierdzenie w Node.js**  Po dodaniu wymaganego `newReq` w aktualnym drzewku wczytano stary poziom `upgrade`. `newReq` miał stan `available`, `upgrade` miał `owned`, a efekt `hp: 9` działał.
- **Propozycja**  Ustalić zachowanie migracji drzewka po zmianie wymagań. Jeśli zakupy mają odpowiadać aktualnemu drzewku, sprawdzać je od rdzeni i zgłaszać pominięte ulepszenia oraz przeliczone wydatki.

### P-528 · Zapis przedmiotu zamienia temperaturę 0°C na 20°C

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zero zostaje zerem.

- **Kod**  `js/engine/game-save.js:18–26, 42–45`.
- **Przyczyna i skutek**  Serializacja temperatury używa `it.temp || 20`, więc zastępuje poprawne zero temperaturą domyślną. Odczyt akceptuje zapisaną liczbę, a przedmiot wraca z inną temperaturą.
- **Potwierdzenie w Node.js**  `collectSave()` z przedmiotem o `temp: 0` zapisało `temp: 20`. Przebieg `applySave()` zastosował zapisaną wartość 20 przed synchronizacją świata.
- **Propozycja**  Stosować wartość domyślną przy brakującej lub nieskończonej temperaturze. Poprawne zero traktować tak samo jak pozostałe pomiary.

### P-529 · Boczne wejście do sztolni wycina fragment spągu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): otwór wycina tylko ścianę i sklepienie, spąg zostaje cały.

- **Kod**  `js/models/caves/hewn.js:25–32, 43–58`.
- **Przyczyna i skutek**  Tworzenie otworu sprawdza stronę, wysokość i położenie wzdłuż tunelu. Pomija część przekroju, więc pasujące płaty spągu są pomijane razem ze ścianą.
- **Potwierdzenie w Node.js**  Promień skierowany w dół wewnątrz tunelu trafiał w spąg korytarza bez otworu. Dla tej samej pozycji po dodaniu wejścia po prawej stronie nie było trafienia nawet przy materiale dwustronnym.
- **Propozycja**  Wyłączać tylko płaty bocznej ściany i odpowiedniego fragmentu sklepienia. Zachować przekrój podłogi w całej długości odnogi.

### P-530 · CaveKit zwraca pustą jaskinię i nieprawidłową pozycję startową po błędnej szerokości

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): liczby jaskini są sprawdzane przed budową; zła to błąd z nazwą pola.

- **Kod**  `js/models/caves/cavekit.js:45–71, 301–323, 355–360`.
- **Przyczyna i skutek**  Szerokość wpływa na szkielet, granice pola, rozmiar siatki i pozycję startową. W odróżnieniu od wielkości komórki szerokość nie jest sprawdzana przed tymi obliczeniami.
- **Potwierdzenie w Node.js**  Przy `width: NaN`, bez odnóg i dodatkowych komór, `buildCave()` oddało zero trójkątów, siatkę `NaN × NaN × NaN` i punkt startowy `[0, NaN, 0]`.
- **Propozycja**  Sprawdzać wymiary, liczebności i parametry siatki na wejściu CaveKit. Zgłaszać nieprawidłową szerokość przed utworzeniem modelu.

### P-531 · Zmiana skały resetuje stronę renderowania materiału jaskini

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zmiana skały przenosi stronę rysowania na nowy materiał.

- **Kod**  `js/models/caves/cavekit.js:180–186, 364–369`, `js/labs/caves/caves.js:69–73, 98`.
- **Przyczyna i skutek**  `setRock()` tworzy nowy materiał z domyślną stroną renderowania, mimo że zmiana dotyczy skały i jej powierzchni. Laboratorium przywraca stronę materiału przez ponowne ustawienie widoku. Samo API CaveKit traci ustawienie, które pozwala oglądać model z zewnątrz.
- **Potwierdzenie w Node.js**  Ustawienie `THREE.DoubleSide` na ścianie zostało zastąpione przez `THREE.FrontSide` po `setRock(cave, 'granite')`.
- **Propozycja**  Przepisując parametry skały zachowywać stronę renderowania dotychczasowego materiału lub zmieniać właściwe parametry materiału w miejscu.

### P-532 · RockKit zawyża wysokość i głębokość zakopania po spłaszczeniu podstawy

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wymiary i zakopanie są mierzone na gotowej bryle.

- **Kod**  `js/models/rocks/rockkit.js:90–116, 171–176`, `js/labs/rocks/rocks.js:112–121`.
- **Przyczyna i skutek**  Wymiary są liczone przed przesunięciem dolnych wierzchołków. Laboratorium pokazuje zapamiętany planowany wymiar i planowaną głębokość, choć spłaszczenie podniosło rzeczywiste dno modelu.
- **Potwierdzenie w Node.js**  Płyta o zadanym rozmiarze 2 m raportowała 0,60 m wysokości i 0,15 m zakopania. Pomiar końcowej geometrii dał około 0,544 m wysokości i 0,094 m zakopania.
- **Propozycja**  Mierzyć granice po spłaszczeniu i przesunięciu. Oddzielić w danych wielkość zadaną od fizycznych wymiarów modelu.

### P-533 · Piarg może trafić pod wodę mimo filtrowania skał na brzegu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): po rozrzuceniu kamyk jest sprawdzany jeszcze raz (mapa, woda), a nachylenie jest brane z jego miejsca.

- **Kod**  `js/models/rocks/rockfield.js:25–31, 59–65`.
- **Przyczyna i skutek**  Wysokość jest sprawdzana przed rozrzuceniem kamyków wokół punktu bazowego. Dla końcowego położenia generator odczytuje wysokość, ale dodaje instancję także po przesunięciu do wody. Dotyczy też krawędzi map bez okresowości.
- **Potwierdzenie w Node.js**  Na siatce z brzegiem wewnątrz mapy przy ziarnie 6 `scatterRocks()` dodało kamyk na wysokości około −0,020 m, choć startowy punkt był na lądzie.
- **Propozycja**  Po rozrzuceniu sprawdzać granice i wysokość końcową. Jeśli kamyk zostaje, w tym samym punkcie próbkować orientację gruntu.

### P-534 · RegionKit nie stosuje domyślnej rozdzielczości gotowej mapy

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): brakujące pola mapy mają wartości domyślne w każdym układzie.

- **Kod**  `js/envs/land/regionkit.js:499–532, 534–538`, `js/envs/land/landkit.js:56`.
- **Przyczyna i skutek**  `generateWorld()` dopuszcza brak `map.res`, opisując go jako użycie wartości domyślnej. Gotowy układ odczytuje jednak `map.res` i `map.size` bez uzupełnienia ustawień, więc tworzy mapę o rozdzielczości zero i nieprawidłowym rozmiarze komórki.
- **Potwierdzenie w Node.js**  `generateWorld({size:1000}, {layout:'estuary'})` zwróciło `res:0`, `cell:Infinity`, pustą tablicę wysokości i `landShare:NaN`. Z jawnym `res:4` ta sama ścieżka dała poprawną tablicę 16 pomiarów.
- **Propozycja**  Uzupełnić wspólne ustawienia LandKit przed wyborem układu. Użyć ich w generowaniu, statystykach i metadanych zwróconej mapy.

### P-535 · Nieudana przebudowa usuwa poprzednią jaskinię z laboratorium

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): najpierw powstaje nowa jaskinia, potem znika poprzednia.

- **Kod**  `js/labs/caves/caves.js:44–59`.
- **Przyczyna i skutek**  Laboratorium odłącza i zwalnia dotychczasową jaskinię przed utworzeniem nowej. Po wyjątku zmienna `cave` nadal wskazuje zwolniony model. Ponowna próba może zwolnić go drugi raz.
- **Potwierdzenie w Node.js**  Zastąpienie wyłącznie funkcji generującej kontrolowanym wyjątkiem pokazało, że po dwóch próbach `cave` nadal wskazywała poprzedni model, a `dispose()` tego modelu wywołano dwukrotnie.
- **Propozycja**  Budować nową jaskinię przed zamianą. Po udanej budowie dodać ją do sceny, zaktualizować referencję i zwolnić poprzednią.

### P-536 · Prąd przeciska statek poza granicę już po ograniczeniu pozycji

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): śruba i prąd są liczone razem, przed granicą mapy i głębokością.

- **Kod**  `js/labs/land/land.js:320–342`.
- **Przyczyna i skutek**  Krok ruchu z napędu stosuje ograniczenie mapy lub zawinięcie. Prąd jest dodawany dopiero potem i przechodzi wyłącznie próbę głębokości. Na mapie zamkniętej łamie więc ograniczenie brzegu, a na okresowej może na jedną klatkę wyprowadzić statek poza zakres.
- **Potwierdzenie w Node.js**  Statek stał na granicy dla środka kadłuba `x = 112` m. Przy głębokiej wodzie i prądzie −2 m/s krok 0,05 s dał `x = 111,9` bez komunikatu o barierze.
- **Propozycja**  Policzyć ruch od napędu i prądu przed wspólną kontrolą granicy, głębokości i zawijania.

### P-537 · Zawinięcie statku po osi Z pomija pozycję swobodnej kamery

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): kamera przenosi się w obu osiach.

- **Kod**  `js/labs/land/land.js:332–336`.
- **Przyczyna i skutek**  Przy zawinięciu kod koryguje bieżącą pozycję wolnej kamery wyłącznie w osi X. Przepłynięcie drugiego brzegu zostawia kamerę po poprzedniej stronie, choć analogiczne przekroczenie X ją przesuwa.
- **Potwierdzenie w Node.js**  Statek po kroku zawinął `z` z okolicy 1000 m do 0,5 m. Aktywna wolna kamera zachowała `z = 100` pomimo działania gałęzi zawijającej.
- **Propozycja**  Przenosić obie składowe położenia kamery przy zawinięciu albo przyjąć spójną zasadę niezależnej wolnej kamery dla obu osi.

### P-538 · Na zamkniętej minimapie kamera może wskazywać przeciwny brzeg

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): na mapie bez zawijania znak zostaje na brzegu.

- **Kod**  `js/labs/land/land.js:65, 176–189, 360–368`.
- **Przyczyna i skutek**  Rysowanie wskaźników zawsze stosuje modulo, chociaż wolna kamera może wyjść poza mapę, a mapa w trybie zamkniętym się nie zawija. W pobliżu brzegu wskaźnik pojawia się po przeciwnej stronie podkładu.
- **Potwierdzenie w Node.js**  Dla kamery 10 m przed lewym brzegiem zamkniętej mapy o szerokości 1000 m funkcja rysująca zwróciła piksel 198 z 200.
- **Propozycja**  W trybie zamkniętym przycinać współrzędne wskaźnika do krawędzi lub ukrywać go po opuszczeniu mapy. Modulo stosować do map okresowych.

### P-539 · Po wejściu na mieliznę statek cofa się co klatkę przy zatrzymanym napędzie

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): statek zostaje w ostatnim dobrym miejscu i na ostatnim dobrym kursie, więc da się wycofać.

- **Kod**  `js/labs/land/land.js:320–331`.
- **Przyczyna i skutek**  Gałąź wejścia na mieliznę co klatkę resetuje prędkość, a potem bez sprawdzenia przesuwa statek o 0,6 m do tyłu. Jeżeli nadal jest za płytko, cofnięcie powtarza się bez polecenia. Jego tempo zależy od liczby klatek.
- **Potwierdzenie w Node.js**  Przy nieruchomym statku i płytkim podłożu 20 kroków przesunęło kadłub z `z = 500` m do około `488` m, cały czas z `v = 0`.
- **Propozycja**  Przy blokadzie zachować ostatnią poprawną pozycję. Jeśli potrzebna jest korekta modelu tkwiącego w mieliźnie, wyznaczyć ją jednorazowo i sprawdzić docelową głębokość.

### P-540 · Zwolnione rumowisko może ponownie zbudować odłączone instancje

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): po zwolnieniu `update()` nic nie robi.

- **Kod**  `js/models/rocks/rockfield.js:71–80, 123–138`.
- **Przyczyna i skutek**  `dispose()` usuwa siatki i grupę ze sceny, ale zachowuje teren oraz konfigurację. Następne `update()` ma warunki do odtworzenia kafli i instancji w grupie odłączonej od sceny. Obecny wspólny `stage` zeruje własną referencję po zwolnieniu, ale sam moduł ponownie wykonuje kosztowną pracę, gdy inny właściciel zachowa referencję.
- **Potwierdzenie w Node.js**  Na kontrolowanej okresowej siatce `dispose()` sprowadziło liczniki do zera. Jedno dalsze `update()` przywróciło 12 kafli i 10 421 kamieni, a grupa nadal nie miała rodzica.
- **Propozycja**  Po zwolnieniu wyczyścić konfigurację i teren oraz zakończyć obsługę `update()`, zgodnie z kontraktem zwalniania.

### P-541 · Starszy wpis modułu bez obrotu daje kwaternion NaN

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): starszy wpis dostaje obrót 0 i stan „zbudowany”.

- **Kod**  `js/envs/land/surfacekit/surfacekit.js:293–308`, `js/envs/land/surfacekit/ground.js:280–304`.
- **Przyczyna i skutek**  Walidator dopuszcza brak `rot`, ale pozostawia pole nieuzupełnione. Ustawianie modułu przekazuje `undefined` jako kąt do `applyAxisAngle()`. Dopuszczone braki `start` i `dur` wpływają też na obliczanie postępu w pętli.
- **Potwierdzenie w Node.js**  Moduł z prawidłowym typem i przesunięciem oraz bez `rot` przeszedł odczyt bazy. Ustawienie go na gruncie dało `[NaN, NaN, NaN, NaN]` w kwaternionie Three.js.
- **Propozycja**  Uzupełniać domyślny obrót i stan budowy podczas migracji zapisu. Zapewnić, że każdy dopuszczony wpis można odtworzyć.

### P-542 · Powierzchnia potwierdza budowę 501. modułu, po czym go pomija

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): jeden limit 500 modułów przy budowie i odczycie, z komunikatem.

- **Kod**  `js/envs/land/surfacekit/surfacekit.js:296–309`, `js/envs/land/surfacekit/ground.js:411–429`.
- **Przyczyna i skutek**  Budowanie dopisuje dowolną liczbę elementów, a odczyt zwraca najwyżej 500. Dodanie elementu po wyczerpaniu limitu może zgłosić sukces i zdarzenie `placed`, ale odbudowa bazy nigdy go nie pokaże.
- **Potwierdzenie w Node.js**  Dla bazy z 500 wpisami ścieżka zapisu zwróciła `ok: true` i zdarzenie `placed`. Magazyn zawierał 501 wpisów, a `bases.get()` zwróciło 500.
- **Propozycja**  Stosować ten sam limit przed dopisaniem modułu i w walidatorze zapisu. Pokazać komunikat po dojściu do limitu.

### P-543 · Kliknięcie budowy może użyć miejsca z poprzedniej klatki

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): miejsce jest liczone i sprawdzane w chwili kliknięcia.

- **Kod**  `js/labs/surface/surface.js:95–113`, `js/envs/land/surfacekit/ground.js:411–425, 568–579`.
- **Przyczyna i skutek**  Obsługa `pointerup` ustawia najnowszą pozycję myszy, po czym od razu zleca budowę. Trafienie i zgodność z gruntem są aktualizowane osobno w pętli klatek. Krótki gest po przeniesieniu kursora może więc zapisać poprzednio zaakceptowane miejsce.
- **Potwierdzenie w Node.js**  Kontrolowany DOM przekazał klik w nowym punkcie bez klatki animacji między zdarzeniami. W chwili wywołania `place()` współrzędne myszy były nowe, a kierunek podglądu pozostał poprzedni.
- **Propozycja**  Wykonać próbę promienia i walidację dla pozycji z kliknięcia bezpośrednio przed zapisem. Odrzucić klik bez aktualnego trafienia w grunt.

### P-544 · API Powierzchni nie potrafi wrócić do pierwszego świata w bieżącym układzie

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): pierwszy świat też się wczytuje; ten sam świat nie wczytuje się drugi raz.

- **Kod**  `js/labs/surface/surface.js:26–54, 313–327`.
- **Przyczyna i skutek**  `pickWorld()` wywołuje `loadWorld()` tylko dla indeksów większych od zera. Po wybraniu innego świata tego samego układu indeks 0 jest poprawnym wynikiem wyszukania, ale nie powoduje przełączenia.
- **Potwierdzenie w Node.js**  `pickWorld('sol', 'first')` na testowym układzie z aktywnym światem o indeksie 1 pozostawiło indeks 1. `loadWorld()` nie zostało wywołane.
- **Propozycja**  Obsłużyć także indeks 0. Pomijać ponowne ładowanie tylko wtedy, gdy aktywny jest już dokładnie żądany świat.

### P-545 · Oś wschodu przy biegunie może odwrócić się o 180°

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wschód wynika z długości geograficznej aż do bieguna. Baza postawiona wcześniej powyżej 87,4° szerokości obróci się o 180°.

- **Kod**  `js/envs/land/surfacekit/surfacekit.js:74–91`, `js/envs/land/surfacekit/ground.js:281–302`, `js/labs/surface/surface.js:320–325`.
- **Przyczyna i skutek**  Układ styczny zmienia oś pomocniczą po przekroczeniu `abs(y) > 0.999`. Wyznacza to inną orientację także poza samym biegunem. Może skokowo zmienić kierunki w podglądzie nieba i orientację sąsiednich modułów.
- **Potwierdzenie w Node.js**  Na tym samym południku kierunek wschodu dla szerokości 87,43° i 87,45° różnił się o 180°.
- **Propozycja**  Wyznaczać geograficzny wschód z długości i używać dodatkowej osi jedynie przy zdegenerowanym biegunie. W przejściach zachować orientację w sposób ciągły.

### P-546 · Wilgoć i śnieg przechodzą między odwiedzanymi planetami

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): nowy świat zaczyna suchy i bez śniegu.

- **Kod**  `js/envs/land/surfacekit/ground.js:223–224, 256–259, 272–277, 315–334`, `js/envs/land/surfacekit/weather.js:100–117, 131–147`, `js/labs/surface/surface.js:41–54, 145–151`.
- **Przyczyna i skutek**  Sterownik pogody jest wspólny dla kolejnych światów. Zmiana planety wybiera pogodę `clear`, ale nie zeruje stanu nagromadzonej wilgoci, śniegu ani błysków. Nagromadzone efekty rozpoczynają zwykłe wysychanie i topnienie dopiero na nowym świecie.
- **Potwierdzenie w Node.js**  Po 60 krokach deszczu wilgoć wyniosła około 0,9997. Przejście tą samą ścieżką ustawienia `clear` pozostawiło około 0,9984 wilgoci po pierwszym kroku 0,05 s.
- **Propozycja**  Resetować stan pogody przy zmianie świata. Przy zmianie pogody na tej samej planecie zachować stopniowe wysychanie i topnienie.

### P-547 · SurfaceKit mierzy wysokość inną metodą niż geometria gruntu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wysokość jest liczona z trójkąta, który jest rysowany.

- **Kod**  `js/envs/land/surfacekit/surfacekit.js:120–163, 215–225`, `js/envs/land/surfacekit/ground.js:280–286, 488–490`.
- **Przyczyna i skutek**  `groundAt()` miesza cztery promienie dwuliniowo. Renderowana komórka składa się z dwóch płaskich trójkątów, więc przy nierównych narożnikach radialny promień trafia na innej wysokości. Moduły, pojazd i kamera opierają wysokość na `groundAt()`.
- **Potwierdzenie w Node.js**  Na kontrolowanym kaflu BodyKit z naprzemienną wysokością narożników `groundAt()` zwróciło promień 8080 m. Przecięcie rzeczywistej siatki Three.js dla tego samego kierunku wypadło przy około 8040 m. To próba skrajnego układu czterech próbek.
- **Propozycja**  Dla zapytań o podparcie ustalać trójkąt użyty przez geometrię i mierzyć wysokość jego powierzchni. Porównać obie ścieżki także na typowych stokach z BodyKit.

### P-548 · Wczytanie skały miesza poprawne pola zapisu z poprzednią próbką

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zły zapis jest odrzucany w całości, a brak pola to wartość domyślna (tak samo w laboratorium jaskiń).

- **Kod**  `js/labs/rocks/rocks.js:181–187, 249–255`, `js/labs/shared/saved.js:16–22`.
- **Przyczyna i skutek**  Odczyt zapisu wywołuje `pick()` bez sprawdzenia zwróconych błędów. Poprawne pola są stosowane, wadliwe zostają z bieżącej próbki, a API zwraca tak zmieszany model jako wczytany. Wynik otwarcia zależy od tego, co oglądano przedtem.
- **Potwierdzenie w Node.js**  Zasób o `size:99` i `moss:0.8` został przyjęty z mchem 0,8 oraz rozmiarem 2 m z poprzedniej próbki. Funkcja uruchomiła przebudowę i zwróciła model bez ostrzeżenia.
- **Propozycja**  Walidować na kopii ustawień. Przy błędnym polu odrzucać cały zapis z opisem albo stosować jawne wartości domyślne i zwracać ostrzeżenie.

### P-549 · Wczytanie jaskini przenosi kamerę do wejścia mimo zachowania widoku w kontrakcie

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): kamera zostaje; wraca do wejścia tylko wtedy, gdy w nowej jaskini znalazłaby się w skale.

- **Kod**  `js/labs/caves/caves.js:44–59, 69–79, 124–140`.
- **Przyczyna i skutek**  Ścieżka wczytania wywołuje zwykłą przebudowę, która zawsze uruchamia `applyView(true)`. W środku powoduje ona przeniesienie kamery do punktu startowego, mimo opisu wczytania z zachowaniem kamery.
- **Potwierdzenie w Node.js**  Próba ścieżki `loadCave()` z kamerą w `[12, 5, 4]` po wczytaniu ustawiła ją przy wejściu `[0, 0.75, 0]`.
- **Propozycja**  Przekazywać do przebudowy informację, czy zachować pozycję i orientację. Kadrować od nowa przy nowej jaskini albo gdy dotychczasowe miejsce wymaga jawnego przeniesienia.

### P-550 · Ponowne wodowanie stawia statek z przechyłem i pędem z poprzedniej mapy

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wodowanie ustawia cały stan ruchu, a wysokość bierze z wody.

- **Kod**  `js/labs/land/land.js:59–78, 132–138, 341–347`.
- **Przyczyna i skutek**  `spawn()` ustawia położenie, kierunek, prędkość ruchu wzdłużnego i napęd. Pozostawia wysokość, przechyły i ich prędkości z poprzedniej symulacji. Następna klatka w nowej zatoce zaczyna więc oscylację od starych fal.
- **Potwierdzenie w Node.js**  Po rozpoczęciu mapy statek zmienił położenie na `[500, 500]` i miał `v:0`, ale zachował `h:3`, `vh:4` i kąt przechyłu `r:0.21` z poprzedniej symulacji.
- **Propozycja**  Po udanym wodowaniu inicjalizować wszystkie składowe ruchu statku. Wysokość i pochylenie początkowe można wyliczyć z wody w nowej pozycji.

### P-551 · Błędna intensywność pogody trwale psuje wilgoć i śnieg w SurfaceKit

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zła siła jest odrzucana przed zmianą pogody.

- **Kod**  `js/envs/land/surfacekit/weather.js:100–117, 128–147`, `js/labs/surface/surface.js:327`.
- **Przyczyna i skutek**  `set()` ogranicza zakres intensywności bez sprawdzenia skończoności. `NaN` trafia do filtrów wilgoci i śniegu, które używają wartości z poprzedniego kroku. Po przełączeniu na poprawną pogodę uszkodzony stan pozostaje w filtrach.
- **Potwierdzenie w Node.js**  Po `set('rain', NaN)` wilgoć stała się `NaN`. Po `set('clear', 0)` i kolejnym kroku wilgoć i śnieg nadal wynosiły `NaN`.
- **Propozycja**  Sprawdzać intensywność przed zmianą pogody i odrzucać nieprawidłowe wejście. W kroku filtrowania utrzymać skończony stan dla prawidłowych ustawień.

### P-552 · Materiały bloków o różnych skalach UV mogą współdzielić ten sam program

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): skala tekstury jest w uniformie.

- **Kod**  `js/models/blocks/blockkit.js:136–161`, `js/render/materials/matkit.js:340–355`, `vendor/three/three.core.js` (`Material.customProgramCacheKey`).
- **Przyczyna i skutek**  Skala tekstury jest wpisywana jako stała do kodu shadera przez funkcję zamykającą `tile` w zakresie. Domyślny klucz Three.js wynika z tekstu tej funkcji i nie obejmuje wartości `tile`. Przy zgodnych pozostałych parametrach program skompilowany dla pierwszego materiału może obsłużyć też drugi ze złą skalą.
- **Potwierdzenie w Node.js**  Dwa rzeczywiste materiały Three.js ze skalami 0,5 i 2 miały ten sam klucz z `customProgramCacheKey()`. Ich funkcje `onBeforeCompile()` wytworzyły różne dzielniki GLSL, odpowiednio `0.500` i `2.000`. Pobór samej tekstury MatKit zastąpiłem w próbie.
- **Propozycja**  Przekazać skalę jako uniform materiału. Jeśli zostaje stałą, uwzględnić jej wartość w kluczu programu.

### P-553 · Granica sześcianu BlockKit jest mniejsza od modelu po zaokrągleniu wokseli

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): granica jest liczona z zaokrąglonej bryły i całych bloków.

- **Kod**  `js/models/blocks/shapes.js:31–47`, `js/models/blocks/blockkit.js:89–96, 213–215`, `js/labs/blocks/blocks.js:85–87, 100–103`.
- **Przyczyna i skutek**  Geometria używa promienia zaokrąglonego do pełnej liczby wokseli. `bound` nadal wywodzi się z wymiaru wejściowego. Gdy zaokrąglenie zwiększy bryłę, limit oparty na `bound` może pomniejszyć kadrowanie lub zasięg świateł względem modelu.
- **Potwierdzenie w Node.js**  Dla `radius:1.9` i `voxel:1.1` sześcian podał `bound ≈ 3.291` m. Najdalszy narożnik rzeczywistej instancji był w odległości około 3,811 m od środka.
- **Propozycja**  Wyznaczać granicę z zaokrąglonych rozmiarów oraz całych bloków. Stosować tę samą granicę w modelu, cieniu i wskazywaniu.

### P-554 · Promień o zerowym kierunku zwraca pozorne trafienie z NaN

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): bez kierunku nie ma trafienia.

- **Kod**  `js/models/blocks/blockkit.js:231–250`.
- **Przyczyna i skutek**  Zerowy wektor pozostaje zerem po normalizacji. Czasy przecięcia następnych granic wynoszą wtedy `Infinity`. Przy starcie wewnątrz pełnej komórki kod używa tego czasu do obliczenia przesunięcia wzdłuż zera, co zwraca nienumeryczne współrzędne.
- **Potwierdzenie w Node.js**  `raycast()` od środka sześcianu z kierunkiem `[0,0,0]` zwróciło wektor `[NaN, NaN, NaN]`.
- **Propozycja**  Przed przeliczeniem siatki sprawdzać, czy kierunek ma skończoną dodatnią długość. Dla pustego kierunku zwracać brak trafienia lub czytelny błąd.

### P-555 · Gaz zamknięty w wodzie jest w danych, ale bez instancji do narysowania

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): styk wody z gazem jest rysowany.

- **Kod**  `js/models/blocks/blockkit.js:20–30, 163–169, 173–188`.
- **Przyczyna i skutek**  Oba rodzaje są półprzezroczyste. Sprawdzenie odsłonięcia zachowuje blok za przezroczystym sąsiadem tylko wtedy, gdy własny blok jest nieprzezroczysty. W efekcie gaz i woda mogą się nawzajem ukryć, chociaż ich granice mają różne materiały.
- **Potwierdzenie w Node.js**  Sześcian z wodą i rdzeniem z gazu miał 56 bloków wody i 8 gazu. Grupa renderowania zawierała 56 instancji wody i zero gazu.
- **Propozycja**  Traktować powierzchnię styku różnych półprzezroczystych rodzajów jako osobny przypadek. Nadal usuwać wewnętrzne granice tego samego rodzaju.

### P-556 · Nieskończone ziarno bryły nie przechodzi przez zapis JSON

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): ziarno jest skończoną liczbą całkowitą.

- **Kod**  `js/models/blocks/blockkit.js:56–66, 74–81, 85–89, 107–110`.
- **Przyczyna i skutek**  Normalizacja wymaga dodatniego ziarna, lecz przepuszcza nieskończoność. Ten stan trafia do generatora. Zapis zamienia liczbę na `null`, a ponowna normalizacja ustawia ziarno 1.
- **Potwierdzenie w Node.js**  `normalizeBody({seed: Infinity})` zwróciło `Infinity`. Ta sama definicja po serializacji i odczycie miała ziarno 1.
- **Propozycja**  Normalizować ziarno do skończonej liczby całkowitej, zgodnej z zakresem generatora, już przy przyjęciu danych.

### P-557 · Szacunek pamięci brył wieloczęściowych przepuszcza siatki powyżej deklarowanego limitu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): liczba komórek wynika z prawdziwych wymiarów kształtu, a limit jest jeden: 16 mln.

- **Kod**  `js/models/blocks/blockkit.js:54–65, 85–98`, `js/models/blocks/shapes.js:54–67, 192–207`, `docs/labs/blocks.md:17–19`.
- **Przyczyna i skutek**  Planowanie używa uproszczonego sześcianu bez odstępów i otoczek. Drugi warunek dopuszcza do 125% `MAX_CELLS`, więc większe siatki przechodzą mimo opisu limitu i deklarowanego budżetu pamięci.
- **Potwierdzenie w Node.js**  Rzeczywiste generatory dla promienia 40 m i woksela 0,64 m zwróciły 17 984 728 komórek dla pary oraz 18 122 016 dla planszy kulek. Oba wyniki przekraczają 16 milionów i mieszczą się w progu przyjęcia.
- **Propozycja**  Wyznaczyć docelowe wymiary wybranego kształtu z odstępami przed alokacją. Dostosować woksel lub odrzucić budowę na jednym spójnym limicie.

### P-558 · Starsza przebudowa Bloków może zastąpić nowszy model i opis

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): spóźniona budowa odpada, a API zgłasza, że zastąpiła ją nowsza.

- **Kod**  `js/labs/blocks/blocks.js:78–91, 209–213, 224–232`.
- **Przyczyna i skutek**  Przebudowy czekają osobno na kartę ładowania, a każda po zakończeniu bezwarunkowo zapisuje swój model i stan. Zmiany wywołane z API lub listy zapisów mogą dojść do fazy montażu w innej kolejności niż polecenia.
- **Potwierdzenie w Node.js**  Dwie próby z zachowanym `rebuild()` i sterowanymi obietnicami zakończyłem w kolejności ziarna 8, potem 7. Zamontowano oba modele w tej kolejności, a opis i model skończyły z wcześniejszym ziarnem 7.
- **Propozycja**  Numerować zlecenia i sprawdzać ich aktualność przy montażu. Zwalniać wynik spóźnionej budowy bez zmiany modelu ani opisu.

### P-559 · Powłoka agatu i jego test zawierania używają różnych kierunków

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): `contains()` odwraca rozciągnięcie osi, więc zgadza się z siatką.

- **Kod**  `js/models/rocks/agate.js:63–68, 114–119, 283–287`.
- **Przyczyna i skutek**  Punkt bazowej sfery jest rozciągany niezależnie w osiach, więc kierunek powstałego punktu różni się od kierunku wejściowego. `contains()` podstawia do tej samej funkcji już przeskalowany kierunek obiektu. W obłej części skorupy może uznać prawdziwy punkt powierzchni za leżący poza bryłą.
- **Potwierdzenie w Node.js**  Dla geody 10 cm i ziarna 7 odchylenie jednego kierunku wyniosło około 4,46°. Spośród co dziewiętnastego wierzchołka skorupy 75 odpadło przy tolerancji 0,01 mm. Różnica lokalnego promienia przekroczyła 1 mm.
- **Propozycja**  Najpierw odwrócić skalowanie osi w kierunku, a następnie wyliczyć punkt i promień w układzie rzeczywistej bryły. Porównać wynik z siatką używaną przy chwycie.

### P-560 · Doktor geody może widzieć trójkąt w miejscu wyciętym przez shader

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): siatka przekroju jest przycięta tą samą granicą co w shaderze.

- **Kod**  `js/models/rocks/agate.js:170–179, 207–214`, `js/labs/minerals/minerals.js:153–160`, `docs/labs/minerals.md:85–89`.
- **Przyczyna i skutek**  Kod usuwa całe trójkąty wyłącznie wtedy, gdy wszystkie wierzchołki leżą w pustce. Trójkąty przy krawędzi pozostają w siatce, a ich fragmenty w pustce odrzuca shader. Próba geometrii widzi zatem część płaskiego przekroju, której materiał nie wyświetla.
- **Potwierdzenie w Node.js**  W przekroju geody o ziarnie 7 oraz szczegółowości 0,5 znalazłem 274 trójkąty, których środek spełnia warunek `discard`, z marginesem na odkształcenie linii. Rzeczywisty promień Three.js trafił jeden taki środek w siatce `face`.
- **Propozycja**  Przycinać trójkąty przekroju według tej samej granicy przed przekazaniem do Doktora i renderera. Jeśli wycięcie pozostaje w shaderze, jawnie uwzględnić rozbieżność w diagnostyce.

### P-561 · Bardzo mała dodatnia kropla otrzymuje dzielnik zero w shaderze

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): rozmiar jest w uniformie, bez dzielenia przez zero; rozmiar 0 ukrywa krople.

- **Kod**  `js/behaviors/space/liquids.js:43–54`, `js/labs/blocks/blocks.js:169–183`.
- **Przyczyna i skutek**  Pole rozmiaru przyjmuje każdą skończoną liczbę nieujemną. Shader dzieli pozycję przez ten rozmiar zaokrąglony do trzech miejsc. Dodatnia wartość poniżej 0,0005 m tworzy geometrię o dodatnim rozmiarze i jednocześnie dzielenie przez zero przy liczeniu faktury.
- **Potwierdzenie w Node.js**  Konstruktor dla `size:0.0001` wygenerował `vLocal = position / 0.000;`. Sprawdziłem źródło GLSL przed uruchomieniem w WebGL.
- **Propozycja**  Przekazywać rozmiar w uniformie i chronić dzielnik. Ustalić osobne zachowanie dla rozmiaru zero, jeśli ma ukrywać krople.

### P-562 · Różne rozmiary kropel o tym samym materiale mogą dostać ten sam program

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): jak P-561.

- **Kod**  `js/behaviors/space/liquids.js:43–64`, `vendor/three/three.core.js` (`Material.customProgramCacheKey`).
- **Przyczyna i skutek**  Shader wpisuje rozmiar kropli w treść wywołania, a domyślny klucz opiera się na tej samej funkcji dla obu rozmiarów. Dwie kolekcje z tym samym typem materiału mogą skalować fakturę według rozmiaru tej skompilowanej pierwszej.
- **Potwierdzenie w Node.js**  Dwa rzeczywiste materiały kropel miały ten sam klucz programu mimo różnych dzielników w wygenerowanym GLSL. Próba potwierdza kolizję konfiguracji przed renderowaniem.
- **Propozycja**  Przekazać odwrotność rozmiaru przez uniform. Wtedy różne rozmiary mogą świadomie używać tego samego programu.

### P-563 · Cząstka zaczynająca w bloku może przeskoczyć także drugą ścianę

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): pomijany jest tylko początkowy blok, następny zatrzymuje cząstkę.

- **Kod**  `js/behaviors/space/travel.js:4–18`, `js/behaviors/space/liquids.js:145–150`.
- **Przyczyna i skutek**  Kiedy punkt startowy leży w bloku, algorytm rezygnuje z próbkowania całego odcinka i sprawdza jego koniec. To pozwala wyjść z pierwszego bloku, ale pomija kolejną pełną przeszkodę po drodze. P-341 dotyczył ogólnego pomijania przeszkody przed dodaniem obecnego próbkowania.
- **Potwierdzenie w Node.js**  Cząstka ze startem wewnątrz pierwszej przeszkody i drugą ścianą pomiędzy 1,3 a 2,1 m zakończyła krok w 3 m bez zgłoszenia kolizji.
- **Propozycja**  Próbkować pełny odcinek. Pomijać wyłącznie ciągły początkowy obszar bloku do pierwszej wolnej próbki. Dalej zatrzymywać ruch na kolejnej przeszkodzie.

### P-564 · Krople o tym samym położeniu pozostają nałożone przy zerowym wyrzucie

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): nałożone krople dostają stały, przeciwny kierunek rozejścia.

- **Kod**  `js/behaviors/space/liquids.js:74–85, 112–131`, `js/labs/blocks/blocks.js:169–182`.
- **Przyczyna i skutek**  Dla prawie zerowej odległości obliczanie siły przerywa sprawdzenie pary, aby nie dzielić przez zero. Zerowa prędkość wyrzutu jest dozwolona, więc nakładające się krople nie dostają żadnego impulsu, który mógłby uruchomić deklarowane odpychanie.
- **Potwierdzenie w Node.js**  Dwie krople o identycznym położeniu, zerowym wyrzucie i ustawionym odpychaniu nadal były w `[0,0,0]` po pięciu krokach.
- **Propozycja**  Dla zerowego odstępu wybrać deterministyczny kierunek rozdzielenia i nałożyć symetryczny impuls na obie krople.

### P-565 · Po błędzie budowy minerału podgląd traci poprzedni okaz

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): okaz, ustawienia i zapis zmieniają się razem, dopiero po udanej budowie.

- **Kod**  `js/labs/minerals/minerals.js:93–108, 120–124, 203–215`.
- **Przyczyna i skutek**  Przed wygenerowaniem nowych połówek laboratorium odłącza i zwalnia poprzednie. API zapisuje nowe parametry przed budową. Wyjątek zostawia pustą podstawkę, a `cur` nadal wskazuje zwolniony model z wcześniejszego stanu.
- **Potwierdzenie w Node.js**  Po udanej budowie wstrzyknąłem błąd generatora dla następnego ziarna. Ustawienia przyjęły nowe ziarno, grupa na podstawce miała zero dzieci, a `cur` zachował stary uchwyt.
- **Propozycja**  Budować podgląd obok bieżącego. Po powodzeniu podmienić model, stan i metadane. Przy błędzie zwolnić wyłącznie powstałe części nowego modelu.

### P-566 · Błąd tworzenia oświetlenia pozostawia zwolnioną mapę odbić w scenie

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): najpierw powstaje nowa mapa odbić, potem znika stara.

- **Kod**  `js/labs/minerals/minerals.js:46–54, 71–78`.
- **Przyczyna i skutek**  Zmiana światła zapisuje ustawienie i zwalnia dotychczasową mapę zanim uzyska nową z PMREM. Po przerwaniu tworzenia oświetlenia zapis wskazuje nowy tryb, a `scene.environment` nadal wskazuje teksturę zwolnionego celu renderowania.
- **Potwierdzenie w Node.js**  Próba ścieżki `setLight('spot')` z wyjątkiem w tworzeniu PMREM ustawiła zapis na `spot`. W scenie pozostała tekstura `studio`, której właściciel otrzymał `dispose()`.
- **Propozycja**  Utworzyć nową mapę i tło przed zatwierdzeniem trybu. Przełączyć scenę i zapisać ustawienia dopiero po udanej operacji.

### P-567 · Ugryzienie może sprawdzić miliony pozycji poza małą bryłą

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): pętle obejmują tylko komórki siatki.

- **Kod**  `js/models/blocks/blockkit.js:218–228`, `js/labs/blocks/blocks.js:224–226`.
- **Przyczyna i skutek**  Rozmiar pętli wynika z promienia ugryzienia w metrach, podzielonego przez rozmiar bloku po skali. Warunek odrzuca współrzędne spoza bryły dopiero wewnątrz trzech pętli, więc zmniejszenie bryły lub zwiększenie promienia podnosi koszt mimo tej samej siatki.
- **Potwierdzenie w Node.js**  Ośmiokomórkowy sześcian po skali 0,02 i ugryzieniu o promieniu 2 m wyznaczał 8 120 601 iteracji. Próba odległa od bryły niczego nie usunęła, a pętle nadal się wykonały.
- **Propozycja**  Przed pętlą przeciąć przedziały indeksów z wymiarami siatki. Pusty zakres powinien kończyć operację bez przechodzenia po komórkach.

### P-568 · Limit sześciu kroków usuwa ułamek czasu potrzebny w następnej klatce

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zostaje reszta mniejsza od kroku.

- **Kod**  `js/labs/blocks/blocks.js:248–259`.
- **Przyczyna i skutek**  Po wykonaniu sześciu kroków licznik jest zerowany. Kasuje także czas mniejszy niż pełny krok, zachowany z poprzedniej klatki. Krótsza kolejna klatka może przez to nie wykonać kroku fizyki, choć upłynęło dość łącznego czasu.
- **Potwierdzenie w Node.js**  Przy zachowanych 0,01 s i klatce 0,1 s wykonano sześć kroków i skasowano resztę. Następna klatka 0,01 s nie wykonała siódmego kroku.
- **Propozycja**  Po limicie odrzucać tylko pełne zaległe kroki. Zachować resztę mniejszą niż `STEP` do kolejnej klatki.

### P-569 · Nasady ametystu mogą przebić zewnętrzną skorupę małej geody

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): nasada kryształu mieści się w skorupie: najpierw płycej osadzona, a gdy to nie starczy, mniejszy kryształ.

- **Kod**  `js/models/rocks/agate.js:19–35, 217–230, 238–257`, `docs/labs/minerals.md:31–43`.
- **Przyczyna i skutek**  Długość kryształu i głębokość osadzenia wynikają z odmiany w metrach. Generator kontroluje odstęp od płaszczyzny cięcia, ale nie porównuje nasady z rzeczywistą grubością skorupy w miejscu osadzenia. W geodzie o małym rozmiarze i cienkiej skorupie nasada może przejść na zewnątrz.
- **Potwierdzenie w Node.js**  Dla ametystu 6 cm, ziarna 7 i szczegółowości 0,5 rzeczywisty wierzchołek instancji leżał 32,126 mm od środka. Promień w tym samym kierunku przeciął siatkę zewnętrznej skorupy przy około 26,571 mm.
- **Propozycja**  Ograniczać osadzenie i szerokość kryształu do lokalnej grubości skorupy. Sprawdzać rzeczywiste wierzchołki instancji, także przy najmniejszym rozmiarze okazu.

### P-570 · BlocksApi zwraca przekazany materiał mimo zbudowania bloków bez niego

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): podane `mats` trafiają do budowy, wyniku i zapisu.

- **Kod**  `js/labs/blocks/blocks.js:33–44, 78–84, 204–213, 223–231`, `js/models/blocks/blockkit.js:67–70, 136–140`.
- **Przyczyna i skutek**  `BlocksApi.build()` zachowuje `b.mats` w opisie. Przy budowie nadpisuje je jednak osobną mapą z bieżącego interfejsu. Wynik API może więc potwierdzić materiał, którego nie przekazano generatorowi. Ścieżka wczytania nazwanego zasobu wykonuje inne przypisanie.
- **Potwierdzenie w Node.js**  Próba rzeczywistej funkcji API pokazała `mats.rock.kind === 'paper'` w odpowiedzi i pustą mapę `mats` w danych wysłanych do generatora.
- **Propozycja**  Rozstrzygać materiały raz dla danego zlecenia. Jeśli pole `mats` zostało jawnie podane, stosować je w budowie, wyniku i późniejszym zapisie, tak jak przy wczytaniu zasobu.

### P-571 · Bloki zachowują metadane papieru, ale kasują jego przeświecanie

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): shader papieru zostaje, a skala bloków jest do niego dopisana.

- **Kod**  `js/models/blocks/blockkit.js:136–161`, `js/render/materials/matkit.js:353–363`, `js/render/translucency.js:33–43`.
- **Przyczyna i skutek**  MatKit podłącza papierowi funkcję kompilacji, która przekazuje uniformy i zmienia fragment liczenia światła. BlockKit zastępuje ją własnym wstawieniem UV. Właściwości diagnostyczne jeszcze wskazują przeświecanie, ale shader go nie dostaje. To odrębna ścieżka od klonowania papieru w P-161.
- **Potwierdzenie w Node.js**  Materiał papieru z rzeczywistego MatKit podłączył `uTransl` i `uTranslOn`. Materiał zbudowanego bloku zachował `userData.translucency` i nie przekazał żadnego z tych uniformów.
- **Propozycja**  Wywoływać dotychczasową funkcję `onBeforeCompile` przed wstawieniem UV. Zachować rozróżnienie klucza programu dla obydwu rozszerzeń.

### P-572 · Tekstura pasm agatu zapisuje barwy liniowe jako sRGB

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): w teksturze są bajty sRGB, więc pasma mają barwy z palety (wyraźnie jaśniejsze niż dotąd).

- **Kod**  `js/models/rocks/agate.js:72–92, 158–161, 179–201`.
- **Przyczyna i skutek**  `THREE.Color.setHex()` przelicza wartości z palety sRGB do liniowej przestrzeni roboczej. Generator wpisuje liniowe kanały do tablicy bajtów i oznacza ją jako sRGB. Próbkowanie tak oznaczonej tekstury wykonuje ponowną linearyzację, która przyciemnia półtony pasm.
- **Potwierdzenie w Node.js**  Dla palety `#808080` i mnożnika jasności 1 powstał bajt 55 oznaczony jako sRGB. Jego liniowy odpowiednik to około 0,038 zamiast około 0,216 przewidzianego przez paletę. Sprawdziłem dane wejściowe renderera i konwersję Three.js.
- **Propozycja**  Zapisywać kanały sRGB po obliczeniach w przestrzeni liniowej albo pozostawić dane liniowe i użyć odpowiadającego im oznaczenia tekstury. Alfa prześwitu powinna pozostać liniowa.

### P-573 · Próbkowanie piany poza mapą może rzucić wyjątek lub odczytać inny prostokąt

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): prostokąt jest przecinany z mapą, a pusty daje zera.

- **Kod**  `js/envs/water/foamkit.js:190–199`.
- **Przyczyna i skutek**  `sample()` przycina początek od lewej i dołu, ale szerokość i wysokość bierze z pierwotnego żądania. Częściowo pokryty obszar obejmuje dodatkowe teksele. Dla próby w całości za prawą krawędzią szerokość może być ujemna.
- **Potwierdzenie w Node.js**  Na mapie 8×8 odczyt X od −2 do 2 pobrał cztery kolumny od zera zamiast dwóch. Odczyt X od 12 do 13 próbował zbudować tablicę o długości −32 i przerwał się wyjątkiem.
- **Propozycja**  Przeciąć oba krańce prostokąta z granicami tekstury. Dla pustego przecięcia zwracać jawny wynik bez wywołania GPU.

### P-574 · Odczyt mapy piany dobiera bufor float32 także do tekstury half-float

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): bufor zależy od typu tekstury.

- **Kod**  `js/envs/water/foamkit.js:124–132, 190–199`, `vendor/three/three.module.js:19169–19230`.
- **Przyczyna i skutek**  Renderer przekazuje typ tekstury do `readPixels`. `sample()` niezależnie od typu używa `Float32Array`, choć dla `HALF_FLOAT` odczyt trafia do 16-bitowego bufora. Statystyki mogą pokazać zera lub nieudany odczyt na ścieżce awaryjnej.
- **Potwierdzenie w Node.js**  Renderer zastępczy bez rozszerzenia float otrzymał teksturę `HalfFloatType` i `Float32Array`. Bez wpisania danych pomiar zwrócił same zera. Kontrakt przekazania typu wynika z dołączonej wersji Three.js.
- **Propozycja**  Dobrać tablicę do typu bufora i zamienić half-float na zwykłe liczby po odczycie. Dla urządzeń bez odczytu tego typu użyć jawnej ścieżki diagnostycznej.

### P-575 · Wyjątek przebiegu piany pozostawia aktywny jej cel i zmienione ustawienia renderera

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): stan wraca także po błędzie, a mapa przełącza się dopiero po udanym przebiegu.

- **Kod**  `js/envs/water/foamkit.js:177–188`.
- **Przyczyna i skutek**  Stan renderera jest odtwarzany dopiero po `render()`. Przerwanie rysowania pozostawia aktywną teksturę piany oraz wyłącza scissor i `autoClear`. Zewnętrzny przebieg może potem rysować w nieoczekiwany cel.
- **Potwierdzenie w Node.js**  Przy kontrolowanym wyjątku w `render()` cel pozostał na docelowej teksturze piany. Scissor i `autoClear` pozostały wyłączone mimo przeciwnych ustawień wejściowych.
- **Propozycja**  Odtwarzać stan w `finally`. Dopiero po udanym przebiegu przełączać indeks aktualnej mapy i opublikować jej teksturę.

### P-576 · FoamMap przywraca cel z inną ścianką lub poziomem mip

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): cel wraca ze ścianką i poziomem (poprawione razem z P-444).

- **Kod**  `js/envs/water/foamkit.js:153–156, 180–187`.
- **Przyczyna i skutek**  `clear()` i `update()` przechowują referencję celu bez parametrów jego podpowierzchni. Przywrócenie przez samo `setRenderTarget(prev)` zeruje poprzednio używaną ściankę i poziom mip. Dotyczy też poprawnego przebiegu bez wyjątku.
- **Potwierdzenie w Node.js**  Konstrukcja FoamMap uruchamiająca `clear()` zachowała obiekt celu, ale zmieniła parametry z 4 i 2 na 0 i 0 w rendererze respektującym domyślne argumenty Three.js.
- **Propozycja**  Przechwytywać aktywną ściankę i poziom mip razem z celem w obu metodach. Przekazywać je przy przywracaniu.

### P-577 · Pędnik nurkowania ściąga pojazd w dół nawet bez wody

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): bez wody pędniki nurkowania nie działają.

- **Kod**  `js/behaviors/water/craft.js:70–96`.
- **Przyczyna i skutek**  Brak mokrych punktów daje umowną wysokość wody −1e9. Wyporność wtedy znika, ale pędnik pionowy używa tej samej wysokości jako rzeczywistej głębokości i osiąga maksymalną siłę w dół. Nad suchym gruntem może dociskać pojazd mocniej niż sama grawitacja.
- **Potwierdzenie w Node.js**  Po 0,05 s nad suchym obszarem pionowa prędkość konstrukcji z `maxDepth` wynosiła około −0,635 m/s. Bez sterowania nurkowaniem ten sam krok dał około −0,488 m/s.
- **Propozycja**  Włączać sterowanie głębokością tylko przy dostępnej wodzie i określonym zanurzeniu. Ustawiać status głębokości osobno dla suchego obszaru.

### P-578 · Punkty wyporu w jednej linii kasują użyteczne nachylenie wody

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): nachylenie jest liczone wzdłuż linii punktów, w poprzek zostaje poziom.

- **Kod**  `js/behaviors/water/craft.js:18–23, 58–76, 104–113`.
- **Przyczyna i skutek**  Dopasowanie płaszczyzny przy zerowym wyznaczniku zeruje oba nachylenia. Punkty na osi długości nie wyznaczają przekroju poprzecznego, ale nadal pozwalają wyznaczyć nachylenie wzdłuż kadłuba. Podobny układ może powstać z mokrej części próbek przy brzegu.
- **Potwierdzenie w Node.js**  Trzy punkty wyporu na osi Z z wodą o wysokości `z * 0.25` przez cztery sekundy pozostawiły `pitch = 0`, mimo stałego nachylenia wzdłuż osi.
- **Propozycja**  Gdy brakuje drugiego niezależnego kierunku, dopasować nachylenie w osi dostępnych punktów i zachować jawne założenie o osi nieokreślonej.

### P-579 · Błąd odbicia zostawia okręt w lustrze i ukrywa pozostałe obiekty

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): scena i renderer wracają także po błędzie.

- **Kod**  `js/labs/water/water.js:269–285`.
- **Przyczyna i skutek**  Przebieg tymczasowo przenosi okręt i brzegi do grupy odbicia, wyłącza obiekty oraz mgłę, a potem zmienia cel renderera. Przywracanie znajduje się za rysowaniem. Wyjątek pomija wszystkie te operacje.
- **Potwierdzenie**  W Node.js przerwanie `render()` pozostawiło okręt w grupie lustra, ukryty obiekt, `scene.fog === null` i aktywny cel odbicia.
- **Propozycja**  Całość tymczasowych zmian chronić przez `try/finally` i odtwarzać stan sceny także po nieudanym rysowaniu.

### P-580 · Udane odbicie zmienia zastane ustawienia renderera

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wracają zastane ustawienia renderera.

- **Kod**  `js/labs/water/water.js:275–284`.
- **Przyczyna i skutek**  Po odbiciu funkcja wymusza brak płaszczyzn przycinania, czarne tło z alfą 1, automatyczne cienie i cel ekranowy. To zmienia stan ustawiony przez wywołującego także po udanym przebiegu.
- **Potwierdzenie**  Na reprodukcji funkcji z kontrolowanym rendererem odbicie włączyło wcześniej wyłączone `shadowMap.autoUpdate` i przełączyło renderowanie na ekran.
- **Propozycja**  Zapamiętywać wszystkie zmieniane parametry renderera i odtwarzać je po aktualizacji tekstury odbicia.

### P-581 · Wczytanie zasobu morza resetuje ustawienia całego wariantu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wczytanie zmienia tylko pola zasobu „morze”.

- **Kod**  `js/labs/water/water.js:55–62, 395–405`, `js/labs/shared/lab-saves.js:18–21`, `docs/labs/water.md:131–137`.
- **Przyczyna i skutek**  Zapisany zasób zawiera stan morza i jego wygląd. Ścieżka wczytania uzupełnia brakujące pola z pełnego wariantu domyślnego, po czym nakłada je wszystkie. Może przełączyć akwen, prąd, szybkość statku i przełączniki symulacji podczas samego wyboru wyglądu wody.
- **Potwierdzenie**  Próba funkcji wczytania z walidatorem `mergeKnown` zastosowała wysokość fali 4 m. Wariant zmienił jednocześnie rzekę na ocean, prąd 1,8 m/s na 0 i włączył wcześniej wyłączone kołysanie.
- **Propozycja**  Zasób wczytywać do kopii bieżącego wariantu i nadpisywać wyłącznie pola formatu `sea`.

### P-582 · Dwie połówki porównania wody mogą wyjść poza renderowaną teksturę

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): obie połowy mają wspólną krawędź w pełnych pikselach.

- **Kod**  `js/labs/water/water.js:488–502, 518–523`.
- **Przyczyna i skutek**  Początek i rozmiar prawej połowy są zaokrąglane niezależnie. Dla nieparzystej szerokości przy podziale 50% dwie połówki obejmują łącznie o jeden piksel więcej niż tekstura.
- **Potwierdzenie**  W Node.js wzory z `drawPass()` dla szerokości 101 px ustawiły zakresy `[0, 51)` oraz `[51, 102)`. Właściwa prawa granica tekstury to 101.
- **Propozycja**  Obliczać wspólną całkowitą pozycję podziału, a szerokość prawej połowy jako różnicę między szerokością tekstury i podziałem.

### P-583 · Panel informacji zasłania przyciski miejsc w widoku pokazu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): panel kończy się nad paskiem, ile by pasek miał rzędów.

- **Kod**  `kraina-wulkanu/css/kraina.css:17–26, 33–40`, `kraina-wulkanu/index.html:8`.
- **Przyczyna i skutek**  Pasek miejsc zawija przyciski w górę, a panel informacji jest pozycjonowany niezależnie nad nim. W określonych rozmiarach okna panel przejmuje kliknięcia nad widocznymi przyciskami.
- **Potwierdzenie**  W Chrome przy 900 × 600 po otwarciu informacji `elementFromPoint()` wskazało panel w środku przycisków Pustynia, Uskok, Ściana uskoku i Pagórki. Nakładanie widać też na zrzucie aktywnego pokazu.
- **Propozycja**  Ograniczyć wysokość panelu na podstawie faktycznej krawędzi paska lub przełączyć pasek miejsc na przewijanie poziome również w tym zakresie rozdzielczości.

### P-584 · Tryb czystego widoku pozostawia niewidoczne przyciski pod kursorem

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): ukryty pasek nie przyjmuje kliknięć ani fokusu.

- **Kod**  `kraina-wulkanu/css/kraina.css:17–18, 43–47`, `kraina-wulkanu/src/kraina.js:192`.
- **Przyczyna i skutek**  Klasa `clean` ukrywa panel oraz zeruje przezroczystość paska. Zasada przewidziana dla niewidocznego paska w trybie `idle` odcina zdarzenia wskaźnika, ale `clean` nie stosuje tej samej reguły. Kliknięcie krajobrazu może przez to obsłużyć ukryta kontrolka.
- **Potwierdzenie**  W Chrome po ustawieniu klasy `clean` wszystkie 13 niewidocznych przycisków miejsc nadal było bezpośrednimi celami kliknięcia według `elementFromPoint()`.
- **Propozycja**  W trybie `clean` wyłączyć wskaźnik i fokus dla ukrytych kontrolek, np. przez `inert`, i przywracać je po wyjściu z tego trybu.

### P-585 · Dwa pojazdy MarineKit dzielą jasność lamp

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): każdy pojazd ma własny materiał lamp i światła ostrzegawczego.

- **Kod**  `js/models/marine/marinekit.js:46–67, 137, 264–270, 287–294`.
- **Przyczyna i skutek**  Fabryka używa wspólnego zestawu materiałów, w tym materiału lamp. `update()` zapisuje jasność do tego wspólnego obiektu w każdej jednostce. Kolejność aktualizacji wpływa więc na wygląd obu pojazdów w jednej scenie.
- **Potwierdzenie**  Skimmer z wyłączonymi światłami miał jasność materiału 0,2. Po aktualizacji barki z włączonymi światłami ten sam materiał skimmera miał 3,2.
- **Propozycja**  Zachować wspólne tekstury, a animowane materiały lamp i świateł przypisać do danego pojazdu. Zwalniać je razem z modelem.

### P-586 · Płynący wstecz skimmer tworzy ślad i rozprysk po stronach ruchu naprzód

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): na biegu wstecz piana i rozprysk zamieniają się końcami.

- **Kod**  `js/models/marine/marinekit.js:282–283, 307–320`.
- **Przyczyna i skutek**  Po zamianie prędkości na wartość bezwzględną MarineKit zawsze emituje ślad na rufie i rozprysk na dziobie. Przy znacznym ruchu wstecz rufa jest częścią prowadzącą, a piana i bryzgi nadal używają ustawienia ruchu naprzód.
- **Potwierdzenie**  W rzeczywistym skimmerze z prędkością −10 m/s znak nie zmienił źródeł. Piana powstawała w `z = −3,9`, a rozprysk w `z = 3,8`.
- **Propozycja**  Przypisać źródło śladu i bryzgów do kierunku ruchu. Dla cofania użyć osobno dobranego rozkładu zamiast biegu naprzód.

### P-587 · Zmiana widoku na suchy dok nadal podaje robotom powierzchnię wody

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): w suchym doku nie ma wody, a robot stoi na dnie doku.

- **Kod**  `js/labs/vehicles-water/vehicles-water.js:74–96, 312–334`, `js/behaviors/water/craft.js:70–84, 98–103`.
- **Przyczyna i skutek**  Wyłączenie morza pokazuje dok, ale funkcja próbkująca zawsze zastępuje brak wody zerem i nie przekazuje wysokości dna do modelu ruchu. Robot może nadal pływać na niewidocznej wodzie ponad dnem doku.
- **Potwierdzenie**  Ścieżka z wyłączonym morzem ustawiła widoczność doku na `true`, a tej samej funkcji próbkowania używanej przez ruch podano poziom 0 m.
- **Propozycja**  Rozróżnić płaskie morze, morze z falami i suchy dok. Dla ostatniego zwracać brak wody i podać dno do fizyki albo przełączyć pojazd w jawny tryb eksponatu.

### P-588 · Kamera pojazdów wodnych może zakończyć przejście po pierwszym kroku obrotu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): koniec przejścia sprawdza też oba kąty.

- **Kod**  `js/labs/vehicles-water/vehicles-water.js:125–129, 406–417`.
- **Przyczyna i skutek**  Warunek końca patrzy na pozycję celu i dystans, bez uwzględnienia azymutu ani pochylenia. Preset różniący się wyłącznie kierunkiem kończy ruch, zanim kamera zbliży się do zadanego kąta.
- **Potwierdzenie**  Przy tym samym celu i dystansie zadano zmianę azymutu z 0 do 90°. Po kroku 0,01 s azymut wynosił około 3,53°, a `orbit.want` było już puste.
- **Propozycja**  Dodać do warunku końca znormalizowane różnice kątów dla presetów, które je podają. Po domknięciu zastosować wartości docelowe.

### P-589 · Boczny dryf okrętu na mieliźnie nie dostaje oporu gruntu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): grunt trzyma okręt także w bok.

- **Kod**  `js/behaviors/water/ship.js:25–39, 43–53`.
- **Przyczyna i skutek**  Próbki brzegu zwiększają opór składowej wzdłużnej i ustawiają `aground`. Składowa boczna ma ten sam opór w wodzie i na suchym dnie, przez co okręt przesuwa się w bok niemal tak samo mimo wykrytego wejścia na mieliznę.
- **Potwierdzenie**  Po kroku 0,05 s z boczną prędkością 4 m/s jednostka w całości na suchym podłożu i jednostka na otwartej wodzie miały ten sam boczny dryf 3,9 m/s i przesunięcie 0,195 m.
- **Propozycja**  Zastosować zależny od podparcia opór również do bocznej składowej prędkości. Zachować możliwość cofania się z mielizny.

### P-590 · Zerowa współrzędna dziobu zostaje podmieniona na połowę długości

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zero jest przyjmowane.

- **Kod**  `js/behaviors/water/ship.js:27–30, 70–74`.
- **Przyczyna i skutek**  `shipDef()` używa alternatywy logicznej dla współrzędnych dziobu i rufy. Poprawne zero uruchamia wartość awaryjną. Próbki mielizny mogą wypaść poza rzeczywistym kadłubem modelu z zerem na końcu osi.
- **Potwierdzenie**  Kadłub o długości 100 m, `zBow:0` i `zStern:−98` dostał `bow:50` oraz `stern:−98`.
- **Propozycja**  Przyjmować każdą skończoną współrzędną, w tym zero. Obliczać domyślną pozycję tylko dla brakującej albo niepoprawnej wartości.

### P-591 · Suwak szczegółowości resetuje położenie, ruch i kamerę robota wodnego

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zmiana szczegółów wymienia tylko model.

- **Kod**  `js/labs/vehicles-water/vehicles-water.js:183–195, 280–305`.
- **Przyczyna i skutek**  Przesunięcie suwaka wywołuje `setRobot(robotId)`, które usuwa stary model, tworzy symulację od zera i nadpisuje pozycję kamery. Zmiana wyglądu w trakcie pływania przerywa prowadzony eksperyment.
- **Potwierdzenie**  Wywołałem rzeczywisty handler suwaka w Node.js z rzeczywistym `createCraft` i kontrolowanym interfejsem modelu. Po zmianie detalu z 1 na 0,8 pozycja `(27, 50)`, prędkość 5 m/s i głębokość 12 m wróciły do zera, a odległość kamery spadła z 35 do 20,4 m.
- **Propozycja**  Oddzielić wymianę siatki od wyboru jednostki. Przy zmianie detalu zachować symulację, położenie, aktualną pozę i kamerę.

### P-592 · Orzeł może zanurzyć się pod dno suchego doku

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): w suchym doku okręt podwodny stoi wynurzony, a wybór głębokości jest wyłączony.

- **Kod**  `labs/vehicles-water.html:76–82, 96`, `js/labs/vehicles-water/vehicles-water.js:84–96, 222–253`.
- **Przyczyna i skutek**  Wyłączenie morza pokazuje dno na −6,5 m, ale pozycja Orła nadal jest liczona względem wodnicy. Dostępny w doku preset nurkowania opuszcza kadłub przez dno i wyprowadza go poza widok.
- **Potwierdzenie**  W próbie z parametrami Orła i rzeczywistym sterowaniem nurkowaniem preset 40 m ustawił grupę na `y = −35,83 m`, przy dnie na `y = −6,5 m`. Ten przypadek dotyczy okrętu sterowanego pozą. P-587 opisuje osobną ścieżkę robotów.
- **Propozycja**  W suchym doku przywracać widok kadłuba i wyłączać wybór zanurzenia albo osobno wyznaczać bezpieczne położenie ekspozycyjne względem dna.

### P-593 · Przycisk lampy sygnałowej pokazuje nadawanie mimo pustej wiadomości Morse’a

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): przycisk pokazuje prawdziwy stan lampy; przy pustej sekwencji jest komunikat, a kamera zostaje.

- **Kod**  `js/models/ships-sea/lights.js:105–118, 163–186`, `js/labs/vehicles-water/vehicles-water.js:201–207`.
- **Przyczyna i skutek**  Tekst zawierający same nieobsługiwane znaki daje pusty plan sygnałów. Przycisk mimo to dostaje klasę `on` i może przełączyć kamerę na lampę. Ponowne kliknięcie wpada w tę samą gałąź, ponieważ lampa niczego nie nadaje.
- **Potwierdzenie**  Na rzeczywistym `signalLamp` z geometrią Three.js i handlerem przycisku wpis `?!` dał `sending = false` oraz aktywną klasę przycisku.
- **Propozycja**  Po przygotowaniu sekwencji synchronizować stan przycisku z `sending`. Gdy brak sygnałów, pokazać komunikat o obsługiwanych znakach i zachować widok kamery.

### P-594 · Q i E nie zmieniają głębokości nurka przy normalnym odświeżaniu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): pełna wartość jest w stanie sterowania, suwak ją tylko pokazuje.

- **Kod**  `labs/vehicles-water.html:59–60`, `js/labs/vehicles-water/vehicles-water.js:183, 312–325`.
- **Przyczyna i skutek**  Aktualizacja klawiaturą zapisuje obliczoną głębokość do suwaka z krokiem 0,5 m. Następnie odczytuje z powrotem zaokrągloną wartość i gubi ułamek obliczony w tej klatce. Przy ograniczeniu kroku klatki do 0,05 s zmiana wynosi najwyżej 0,2 m, więc nigdy nie przekracza połowy kroku suwaka.
- **Potwierdzenie**  W Chrome z rzeczywistym polem `input[type=range]` i handlerem laboratorium 60 kroków z Q pozostawiło 0 m, a 30 kroków z E od 2 m pozostawiło 2 m. Ścieżkę fizyki zastąpiłem odbiornikiem zadanej głębokości.
- **Propozycja**  Akumulować pełną wartość w stanie sterowania. Zmianę suwakiem odczytywać tylko przy zdarzeniu użytkownika.

### P-595 · Kreator fajerwerków traci elementy po ponownym odczycie prawidłowego projektu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): wspólny limit 600.

- **Kod**  `js/labs/fireworks/creator.js:36–39, 76–81`, `js/behaviors/land/fireworks/design.js:24–27`.
- **Przyczyna i skutek**  Dodawanie kontroluje limit 600 gwiazdek, natomiast odczyt najpierw obcina listę do 200 elementów. Projekt może mieć więcej niż 200 osobnych gwiazdek i nadal mieścić się w podanym limicie. Po przeładowaniu, odczytaniu biblioteki lub użyciu historii pozycje za dwusetną przepadają.
- **Potwierdzenie**  Zapisałem w pamięci projekt z 201 pojedynczymi gwiazdkami i przepuściłem go przez normalizację używaną przy odczycie. Zostało 200 gwiazdek.
- **Propozycja**  Stosować zgodne limity edytora, normalizacji i zapisu. Ponieważ każdy element zawiera co najmniej jedną gwiazdkę, można ograniczyć odczyt na podstawie wspólnego limitu 600.

### P-596 · Uszkodzona biblioteka fajerwerków przerywa otwarcie kreatora

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): biblioteka innego typu niż lista jest traktowana jak pusta.

- **Kod**  `js/labs/fireworks/creator.js:12–17, 67–76, 86–87`.
- **Przyczyna i skutek**  Odczyt biblioteki sprawdza poprawność JSON, ale nie jej typu. Zapisany obiekt zamiast tablicy przechodzi przez odczyt i rzuca wyjątek przy `.map()`, gdy kreator składa panel.
- **Potwierdzenie**  Wywołałem rzeczywistą funkcję biblioteki z magazynem zwracającym poprawny JSON `{"bad":true}`. Wywołanie rzuciło `.map is not a function`.
- **Propozycja**  Przed przetwarzaniem sprawdzać `Array.isArray`. Przy niezgodnym zapisie otwierać kreator ze sprawnym projektem i pustą biblioteką.

### P-597 · Kreator potwierdza zapis projektu mimo błędu pamięci przeglądarki

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): komunikat zależy od wyniku zapisu, także przy usuwaniu.

- **Kod**  `js/labs/fireworks/creator.js:12–13, 76`.
- **Przyczyna i skutek**  Pomocnik tłumi błąd `setItem`, a przycisk zawsze wyświetla potwierdzenie. Projekt można stracić po zamknięciu strony, choć interfejs zapewnił, że został zapisany.
- **Potwierdzenie**  Wywołałem handler Zapisz z magazynem odrzucającym zapisy. Wyświetliło się «Zapisane w tej przeglądarce», mimo że nie zapisano żadnych danych.
- **Propozycja**  Zwracać wynik zapisania biblioteki do handlera. Komunikat powodzenia pokazywać po udanym zapisie, a błąd pamięci komunikować w polu stanu.

### P-598 · Lekki magnes pomija elementy bliższe niż podaje instrukcja

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): środek elementu przyciąga z 0,06 promienia, jak w instrukcji.

- **Kod**  `docs/labs/fireworks.md`, `js/behaviors/land/fireworks/design.js:40–46`.
- **Przyczyna i skutek**  Limit dla środka innego elementu wynosi 0,06 promienia, ale wspólna początkowa wartość `best` wynosi 0,036. Efektywny promień przyciągania do elementu kurczy się do promienia siatki.
- **Potwierdzenie**  Punkt oddalony od środka innego elementu o 0,059 promienia pozostał na swojej pozycji. Prosta miała już tę samą współrzędną, ale środek nie został wybrany.
- **Propozycja**  Szukać najbliższego środka w osobnym promieniu 0,06, a gdy go brak, przejść do siatki i przyciągania do linii.

### P-599 · Mocny magnes zmienia odsunięcie obiektu od płaszczyzny roboczej

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): odsunięcie od płaszczyzny zostaje, a węzły spoza przekroju są pomijane.

- **Kod**  `js/behaviors/land/fireworks/design.js:19, 40–46`, `js/labs/fireworks/creator.js:50–57, 63–71`.
- **Przyczyna i skutek**  Magnes wybiera węzeł pełnego koła, a potem skaluje cały wektor do kuli. Na odsuniętej płaszczyźnie takie skalowanie przesuwa obiekt w głąb i zostawia go również poza dokładnym węzłem siatki.
- **Potwierdzenie**  Dla punktu `(0,55; 0; 0,82)` na przedniej płaszczyźnie funkcja zgłosiła trafienie w siatkę, ale zwróciła około `(0,591; 0; 0,807)` zamiast zachować odsunięcie 0,82.
- **Propozycja**  Wybierać tylko węzły mieszczące się w przekroju kuli na danym odsunięciu. Zachować stałą składową prostopadłą przy ograniczaniu pozycji do przekroju.

### P-600 · Ręczny krok `FireworksApi.advance` dodaje więcej czasu, niż podano

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): ostatni krok ma pozostały czas.

- **Kod**  `js/labs/fireworks/fireworks.js:98, 131`.
- **Przyczyna i skutek**  Metoda wykonuje wyłącznie kroki po 1/60 s czasu pokazu, w tym pełny ostatni krok dla dowolnej dodatniej reszty. Wielokrotne wywołania z małym krokiem powodują duży dryf przy automatyzacji.
- **Potwierdzenie**  Rzeczywiste `advance(0.001)` przesunęło zegar pokazu o 0,016667 s. Kontekst użył rzeczywistego zegara `createShow`, a obsługę klatki ograniczyłem do aktualizacji tego zegara.
- **Propozycja**  Po pełnych podkrokach wykonać ostatni z pozostałym czasem. Sprawdzić sumę czasów dla podziału tej samej sekundy na różne kroki.

### P-601 · Wyjście z kreatora nie przywraca wcześniej otwartego okna wyboru fajerwerku

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): okno wyboru wraca, jeśli było otwarte.

- **Kod**  `js/labs/fireworks/fireworks.js:108–110, 122`, `ui/shell/windows.js:68–74, 395–401`.
- **Przyczyna i skutek**  Wejście do kreatora zapisuje zamknięcie okna wyboru. Po powrocie do pokazu kod zamyka kreator i odświeża wybór, ale nie przywraca otwartego wcześniej okna. Skutek zostaje również w preferencjach okien.
- **Potwierdzenie**  Rzeczywista funkcja przełączania wysłała kolejno `show('pick', false)`, `show('build')` i `show('build', false)`. Warstwa okien zapisuje każdą taką zmianę widoczności.
- **Propozycja**  Zapamiętać stan okna wyboru przy wejściu do kreatora i zastosować go przy powrocie do pokazu.

### P-602 · Wyczyść usuwa cząstki, ale pozostawia światło poprzedniego fajerwerku

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): gasną też lampy, poświata i odbicie.

- **Kod**  `js/labs/fireworks/fireworks.js:63–69, 88–90, 132`.
- **Przyczyna i skutek**  `clear()` opróżnia kolejkę i bufory cząstek, ale zostawia parametry obu lamp i poświaty. Następna klatka nadal wykorzystuje światło usuniętego rozprysku do oświetlenia sceny i wody.
- **Potwierdzenie**  Po odpaleniu pokazu i ustawieniu błysku wywołałem rzeczywiste `clear()`. Liczniki gwiazdek i iskier spadły z 291 i 424 do zera, natomiast oba parametry błysku i poświaty nadal miały wartość 20 000 i bieżący czas rozpoczęcia.
- **Propozycja**  Resetować również lampy, poświatę i punkt odbicia. Sprawdzić stan kolejnej klatki po `clear()`.

### P-603 · Prognoza dużych rakiet może chwilowo wyświetlić wynik poprzedniego projektu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): zmiana projektu od razu unieważnia liczoną prognozę.

- **Kod**  `js/labs/launch/launch.js:49–53, 144`; `js/core/pool.js:4–7`.
- **Przyczyna i skutek**  Przy zmianie projektu poprzedni wynik znika, ale pracująca prognoza zachowuje ważność do uruchomienia następnej po 250 ms. Jeśli poprzednia skończy się w tym oknie, jej wynik znów trafia do panelu i na mapę pod ustawieniami nowego projektu.
- **Potwierdzenie**  Rzeczywista pula z symulowanym wątkiem przyjęła wynik projektu A po zmianie projektu na B i przed uruchomieniem timera B. Dopiero odpowiedź B zastąpiła stary wynik.
- **Propozycja**  Unieważniać poprzednie zadanie w chwili zmiany projektu. Związać wynik z wersją projektu i stosować go tylko, gdy wersja nadal się zgadza.

### P-604 · Spóźniona tekstura wybrzeża nadpisuje nowsze miejsce startu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): liczy się tylko ostatnio wybrane miejsce, a po błędzie zostaje ogólna mapa (poprawione razem z P-476).

- **Kod**  `js/envs/space/earth/earth-sky.js:81–87`, `js/labs/launch/launch.js:50–52`, `js/labs/fireworks/fireworks.js:59`.
- **Przyczyna i skutek**  Wspólny moduł zapisuje teksturę przy zakończeniu pobierania bez porównania z ostatnio wybraną lokalizacją. Wybór drugiego miejsca może więc pokazać wybrzeże pierwszego przy orientacji i parametrach drugiego. Nieudane pobranie także pozostawia poprzednie wybrzeże włączone.
- **Potwierdzenie**  Rzeczywisty moduł z kontrolowanym ładowaniem otrzymał teksturę kolejno dla drugiego i pierwszego miejsca. Po obu odpowiedziach w `uCoast` znajdowało się pierwsze. Po kolejnym błędzie nadal było aktywne (`uLocal = 1`).
- **Propozycja**  Zapisać ostatnio wybrane miejsce i przypisywać teksturę tylko z jego żądania. Dla braku aktualnej tekstury użyć ogólnej mapy Ziemi.

### P-605 · Zmiana chmur przez LaunchApi przenosi trwającą symulację na wyrzutnię

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): sam wygląd nie przerywa lotu, tak jak w oknie.

- **Kod**  `js/labs/launch/launch.js:50–54, 143–148, 181–187`.
- **Przyczyna i skutek**  Interfejs rozpoznaje ustawienia wyglądu i odświeża niebo oddzielnie. `LaunchApi.set()` po każdej zmianie przebudowuje scenę i tworzy symulację od nowa, nawet przy zmianie wyłącznie zachmurzenia.
- **Potwierdzenie**  Z `set({cover:62})` na przechwyconej ścieżce wywołań trwającej symulacji uruchomiło się `rebuild()`. Jego rzeczywisty reset tworzy nową instancję na wyrzutni.
- **Propozycja**  Użyć wspólnej klasyfikacji ustawień w UI i API. W przypadku pól wyglądu odświeżyć niebo bez nowej instancji symulacji.

### P-606 · Zmiana wysokości słońca przez RocketApi resetuje symulację modelarską

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): niebo nie przerywa lotu; projekt nadal stawia rakietę od nowa.

- **Kod**  `js/labs/rocket/rocket.js:54–66, 176–177, 181–192`.
- **Przyczyna i skutek**  `RocketApi.set()` zawsze przebudowuje model, a na wyrzutni wywołuje `newFlight()`. Zmiana samego oświetlenia w trakcie zatrzymanej klatki kasuje bieżący przebieg.
- **Potwierdzenie**  Rzeczywisty handler `set({sunEl:50})` wywołał `rebuild()` w trybie wyrzutni z aktywnym lotem. Metoda `newFlight()` w tej ścieżce tworzy nową symulację i usuwa historię zdarzeń.
- **Propozycja**  Pola oświetlenia obsługiwać ścieżką ustawień nieba. Rozdzielić pola wyglądu i projekt, żeby zmiana samego widoku zachowała przebieg.

### P-607 · Cały lot nadal pokazuje stary tor po naciśnięciu Od nowa

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): tor jest czyszczony przy resecie.

- **Kod**  `js/labs/launch/launch.js:54, 98–103, 172–173`.
- **Przyczyna i skutek**  Reset czyści zdarzenia i wykresy, ale zachowuje tablicę `path`. Kamera Cały lot rysuje ten bufor również przed startem, więc po resecie widać pomarańczową trasę wcześniejszego przebiegu, czasem nawet dla innego projektu.
- **Potwierdzenie**  Rzeczywiste funkcje przycisku i resetu z kontrolowanym interfejsem przeniosły symulację na wyrzutnię, a `path` zachowała dwa stare punkty, w tym oddalony punkt `(10, 20, 30)`.
- **Propozycja**  Czyścić bufor toru w `reset()` i aktualizować zakres rysowania linii. Przy starcie dopisać bieżącą pozycję.

### P-608 · Po zakończeniu lotu modelarskiego prognoza pokazuje poprzedni projekt

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): po lądowaniu nowy projekt staje na wyrzutni, a prognoza jest dla niego.

- **Kod**  `js/labs/rocket/rocket.js:54–57, 141–148, 177`.
- **Przyczyna i skutek**  Po lądowaniu suwaki są znowu aktywne, ale handler pomija przebudowę zawsze, gdy poprzedni przebieg był zapalony. Zmiana zapisuje się w ustawieniach, a panel prognozy pozostaje przy starym projekcie.
- **Potwierdzenie**  Dla trwającego dotąd projektu z głowicą 95 mm po ustawieniu 120 mm i zakończonym locie wywołałem rzeczywistą funkcję zmiany. Zapisała 120 mm, a wywołanie przebudowy i odświeżenia prognozy zostało pominięte.
- **Propozycja**  Uzgodnić warunek blokady z interfejsem. Po lądowaniu jawnie odświeżyć prognozę dla nowego projektu albo blokować zmiany projektu do resetu.

### P-609 · Reset symulacji modelarskiej przenosi ułamek kroku z poprzedniego przebiegu

> ✅ **Prawdziwe, naprawione** w 0.216.2 (2026-12-29): reset zeruje też resztę kroku.

- **Kod**  `js/labs/rocket/rocket.js:65–67, 127–130, 177, 188`.
- **Przyczyna i skutek**  `newFlight()` tworzy nową symulację, lecz nie zeruje akumulatora kroku. Pierwsze ręczne przesunięcie czasu może dostać wcześniejszy ułamek sekundy. Wynik zależy wtedy od ostatniego kroku przed resetem.
- **Potwierdzenie**  Po pozostawieniu 0,0008 s w akumulatorze i resecie nowy krok 0,0003 s przesunął testowy zegar od razu o 0,001 s. Próba wykonała rzeczywiste `newFlight()` i `advance()` z podstawionym zegarem symulatora.
- **Propozycja**  Zerować akumulator razem ze stanem lotu. Porównać przebieg po resecie z uruchomieniem od świeżego stanu dla serii tych samych kroków.

## Zakres prób i ponowna weryfikacja

- P-399–P-406 obejmują osiem ustaleń w Studiu filmowym i głosie odcinków. Odtworzono je w Node.js na modułach lub wskazanych funkcjach, zależnie od ścieżki z kontrolowanym ładowaniem, DOM, Canvas 2D i rzeczywistymi obiektami Three.js. Pełny przebieg filmu w przeglądarce i nagranie MP4 pozostają bez weryfikacji. Badany kod pochodzi z [`912d509`](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/912d5094d3af570f221cfd86971434af608e0625). Po odczycie [`1f7b05e`](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/1f7b05e698aaaf23369a0f54ce98e86fc6a348e3) zdalny raport pokazał 178 napraw z P-01–P-398. Ponowione próby P-399 i P-400 przeszły na tej wersji, więc te dwa przypadki są już usunięte. P-401–P-406 pozostają ustaleniami do sprawdzenia lub naprawy. Ustalenia od P-399 są w raporcie lokalnym. Następny numer to P-407.
- P-407–P-421 obejmują 15 ustaleń o LOD i UV, MatKit, laboratoriach materiałów i grafiki oraz EffectKit. Próby wykonałem w Node.js na modułach lub wskazanych funkcjach, z obiektami Three.js i kontrolowanymi interfejsami workera, płótna, zapisu oraz renderera. Rozmiary i stan przejść sprawdzono przed WebGL. Pełny przebieg interfejsu i pomiary GPU pozostają bez weryfikacji. Początkowy i końcowy odczyt `main` wskazał [`e686622`](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/e686622ad511e44457f2c10f86102c69005d873b), wersję 0.204.10 z poprawkami Claude’a. P-407 dotyczy wymiany atrybutu po poprawce P-214. Nie ponawiałem sporu o P-365 i odnotowałem jego status z GitHub. Nowe punkty są lokalne. Kolejny numer to P-422.
- P-422–P-445 obejmują 24 ustalenia w Zegarmistrzu, Wnętrzach, StudioKit, Kreatorze, LifeKit oraz modułach ekranów, cieni i podglądu wideo. Próby wykonałem w Node.js na modułach lub wskazanych funkcjach, z rzeczywistymi obiektami Three.js i zależnie od ścieżki z kontrolowanym Canvas, zdarzeniami lub rendererem. Pełny przebieg interfejsu w przeglądarce i pomiary WebGL pozostają bez weryfikacji. Początkowy odczyt `main` wskazał `e686622`, a końcowy `e285eae`. Commit Claude’a dodaje wpis PL i EN oraz aktualizuje pliki bloga i mapę serwisu. Kolejny numer to P-446. [Porównanie commitów](https://github.com/michalstankiewicz4-cell/GameLaboratory/compare/e686622ad511e44457f2c10f86102c69005d873b...e285eaea902fda3bedec1d0773c4a711bc77d131).
- P-446–P-466 obejmują 21 nowych ustaleń w modelu dłoni, ruchu ust, aktorze filmu, LifeKit, SkinKit oraz wspólnych skryptach modeli. Próby wykonano w Node.js na rzeczywistych obiektach Three.js, z kontrolowanym wejściem, płótnem lub wycinkami funkcji zależnie od ścieżki. Pełny przebieg interfejsu i pomiary WebGL pozostają bez weryfikacji. Początkowy odczyt `main` wskazał `6bd5b04` (0.204.11), końcowy `6bf23e9` (0.204.12). Porównanie potwierdziło, że nowszy commit nie zmienił plików użytych w tych ustaleniach. [Zmiany 0.204.11](https://github.com/michalstankiewicz4-cell/GameLaboratory/compare/e285eaea902fda3bedec1d0773c4a711bc77d131...6bd5b04aec888780205b815f02fb7f2ffcd7a32f) · [zmiany 0.204.12](https://github.com/michalstankiewicz4-cell/GameLaboratory/compare/6bd5b04aec888780205b815f02fb7f2ffcd7a32f...6bf23e9559b5dc82e1ef7a00e77565f4d24431c0).
- Raport Claude’a na GitHubie oznacza 320 z 398 opublikowanych zgłoszeń jako naprawione, 2 jako niepotwierdzone i 76 jako oczekujące. W niezależnej próbie P-392 zapisano 24 klatki GIF o łącznym czasie 1 s. W P-396 obie wcześniej odtwarzane wartości graniczne ZIP zostały odrzucone. To wybrane próby. [Stan napraw](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/AUDYT_POLIGONU.md#L5-L10) · [GIF](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/render/pixel/gif.js#L20-L30) · [ZIP](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/render/pixel/zip.js#L5-L12).
- Ponowna próba wcześniejszego #435 na aktualnej ścieżce eksportu Zombie. Zmiana liczby kolumn z 6 na 4 i ziarna z 1 na 2 w trakcie kodowania PNG nadal daje PNG o szerokości 24 px w katalogu `Zombie_1` i JSON z szerokością 16 px w katalogu `Zombie_2`. Poprawka przywracająca stan przycisku eksportu nie obejmuje utrwalenia ustawień zadania. Utrzymano wcześniejszy numer. Kolejny numer to P-467. [Eksport ZIP Zombie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0/js/labs/zombies/zombies.js#L122-L140).
- P-467–P-486 obejmują 20 nowych ustaleń w laboratorium Układów, SystemKit, EarthSky, pomiarach planet i modelu pulsara. Próby wykonano w Node.js na rzeczywistych obiektach Three.js, z kontrolowanym ładowaniem tekstur, rendererem i zdarzeniami zależnie od ścieżki. Pełny przebieg interfejsu oraz pomiary WebGL pozostają bez weryfikacji. Początkowa wersja to 0.204.12, końcowa 0.204.17 po pięciu commitach Claude’a. W EarthSky, w shaderze pierścieni i w shaderze gwiazd zmieniły się inne fragmenty niż te związane z opisanymi błędami. Kolejny numer to P-487. [Porównanie commitów](https://github.com/michalstankiewicz4-cell/GameLaboratory/compare/6bf23e9559b5dc82e1ef7a00e77565f4d24431c0...68c3ec6e1546c31e558cf08a9c2add118a21d8da).
- Raport Claude’a oznacza 396 z 398 opublikowanych zgłoszeń P jako naprawione, a dwa jako odrzucone. To stan zapisany na GitHubie. [Stan napraw](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/AUDYT_POLIGONU.md#L5-L10).
- Ponowna próba wcześniejszego #435 po poprawce 0.204.15. Zatrzymanie kodowania w trakcie eksportu pokazało zablokowane pole kolumn, pole ziarna i przycisk zmiany zombie. Próba ścieżką ustawień nie zmieniła danych. PNG i JSON miały szerokość 24 px i wspólny katalog `Zombie_1`. Po eksporcie aktywne wcześniej kontrolki odzyskały dostępność. Odtworzenie w kontrolowanym DOM, bez pełnego uruchomienia przeglądarki. Utrzymano wcześniejszy numer. [Eksport ZIP Zombie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/68c3ec6e1546c31e558cf08a9c2add118a21d8da/js/labs/zombies/zombies.js#L123-L145).
- P-487–P-507 obejmują 21 nowych ustaleń w Doktorze jakości i Doktorze modeli. Próby objęły wybór stron przez `--changed`, scalanie raportów, rozdział trybów, zamykanie zgłoszeń w historii, sondy API i nowe drzewo trójkątów. Wykonałem je w Node.js na tymczasowych katalogach, kontrolowanym interfejsie przeglądarki oraz rzeczywistych obiektach Three.js. Pełny przebieg Playwright i GitHub Actions oraz pomiary wydajności pozostają bez weryfikacji. Początek i koniec kontroli na `main` wskazały wersję 0.204.17. Kolejny numer to P-508. [Badany commit](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/68c3ec6e1546c31e558cf08a9c2add118a21d8da).
- P-508–P-528 obejmują 21 nowych ustaleń w zapisie i odczycie gry, zasobach, magazynie i pasku edytora, materiałach, regułach oraz stanie drzewek. P-511 rozszerza wcześniejszą kontrolę P-101 o pojedyncze pole `if` z fałszywą wartością po zmianie walidacji. Próby wykonałem w Node.js na modułach i wskazanych fragmentach z bieżącej wersji, z rzeczywistymi obiektami Three.js i kontrolowanym DOM oraz magazynem. Pełny przebieg interfejsu w przeglądarce pozostaje bez weryfikacji. Początkowy i końcowy odczyt `main` wskazał wersję 0.204.17. Raport pozostaje lokalny. Kolejny numer to P-529. [Badany commit](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/68c3ec6e1546c31e558cf08a9c2add118a21d8da).
- P-529–P-551 obejmują 23 nowe ustalenia w Jaskiniach, Skałach, Lądzie i Powierzchni oraz w CaveKit, RockKit, RegionKit i SurfaceKit. W próbach Node.js użyłem rzeczywistej geometrii Three.js, podstawionych żądań DOM i magazynu, fragmentów bieżącego interfejsu oraz kontrolowanego źródła wysokości BodyKit. Próby sprawdzają logikę i geometrię. Pełny przebieg interfejsu i wygląd w WebGL pozostają bez weryfikacji. Początkowy, pośredni i końcowy odczyt `main` wskazał wersję 0.204.17. Raport pozostaje lokalny. Kolejny numer to P-552. [Badany commit](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/68c3ec6e1546c31e558cf08a9c2add118a21d8da).
- P-552–P-572 obejmują 21 nowych ustaleń w laboratoriach Bloków i Minerałów oraz w BlockKit, AgateKit, MatKit i ruchu cząstek. Próby w Node.js objęły rzeczywiste moduły i obiekty Three.js, testowe obietnice, fragmenty interfejsu, dane tekstur oraz kod GLSL przed kompilacją. Różnice zależne od GPU i pełny przebieg interfejsu w przeglądarce pozostają bez weryfikacji. Początkowy, pośredni i końcowy odczyt `main` wskazał wersję 0.204.17. Raport pozostaje lokalny. Kolejny numer to P-573. [Badany commit](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/68c3ec6e1546c31e558cf08a9c2add118a21d8da).
- P-573–P-582 obejmują WaterKit, FoamMap, ruch małych jednostek, zapis wariantów i przebieg odbić. Próby wykorzystały rzeczywiste moduły i kontrolowane wywołania renderera. Wpływ błędów renderowania na GPU pozostaje do weryfikacji. Między partią prób a sprawdzaniem pokazu `main` przeszedł z 0.204.17 na 0.210.0. Przejrzane pliki Wody i FoamMap nadal mają ten sam kod.
- P-583–P-584 dotyczą opublikowanej Krainy Wulkanu. Chrome w Playwright na Windows wykrył adapter NVIDIA WebGPU. Pierwsze uruchomienie zatrzymałem po około 50 s. W pełnej próbie `Gotowe` pojawiło się po około 119 s, a obraz zapisano na zrzucie. Wszystkie 11 sprawdzonych akcji przeszło, w tym sterowanie erupcją, wybór regionu, start i przerwanie filmu, suwak godziny oraz panel informacji. W dwóch osobnych próbach z przełącznikami pokazu `__fixed` i `__nodraw` etap startu bez pierwszej klatki zajął około 22–26 s. To wskazuje, że trzeba najpierw profilować pierwsze rysowanie i pracę oczekującą w kolejce GPU. Różnicy czasów nie należy używać jako dokładnego czasu kompilacji, ponieważ są to osobne uruchomienia. Zasoby renderowanego pokazu nie zgłosiły błędu pobierania w zarejestrowanych odpowiedziach. Chrome zgłosił niezidentyfikowane 404 w konsoli, a domyślna ścieżka `/favicon.ico` dała 404 w odrębnym żądaniu. Symulowany brak `navigator.gpu` wyświetlił komunikat o wymaganym WebGPU. Nie sprawdzałem dźwięku, wszystkich miejsc i pełnej jaskini ani innych kart graficznych. [Pokaz](https://michalstankiewicz4-cell.github.io/GameLaboratory/kraina-wulkanu/) · [Badany commit](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/6f26b5fa44f4d767a4977b031676e670a497741e).
- Po sprawdzeniu pokazu wróciłem do audytu pojazdów wodnych. P-585–P-590 obejmują materiał lamp, ślad przy cofaniu, suchy dok, ruch kamery i zachowanie ShipKit na brzegu. Próby wykonano w Node.js na modelach Three.js z zastępczym teksturowaniem, fragmencie sterowania laboratorium i rzeczywistym solverze okrętu. Kolejny numer to P-591.
- P-591–P-609 obejmują 19 nowych ustaleń dotyczących Pojazdów wodnych, Kreatora fajerwerków, pokazu i laboratoriów rakiet. Próby objęły rzeczywiste moduły JS oraz funkcje interfejsu z podstawionym magazynem, zegarem, wątkiem lub ładowaniem tekstur zależnie od ścieżki. Sterowanie Q/E powtórzyłem na rzeczywistym polu suwaka w Chrome w odizolowanej stronie. Sprawdzanie startu całych laboratoriów, pomiary GPU i zgodność modelu lotu z rzeczywistymi pojazdami nie wchodziły w tę partię. Oba odczyty `main` wskazały wersję 0.210.0. Kolejny numer to P-610. [Badany commit](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/6f26b5fa44f4d767a4977b031676e670a497741e).

## Kraina Wulkanu · propozycje optymalizacji

**Start pokazu.** Zacząłbym od pomiarów osobno dla pobrania i dekodowania map, obliczeń terenu, przygotowania potoków WebGPU oraz pierwszego renderowania. Dziś pokaz odsłania widok po pełnym `draw(0)` i oczekiwaniu na kolejkę GPU. W próbie z NVIDIA i pustą pamięcią podręczną trwało to około 119 s. Dwa uruchomienia z pominięciem pierwszego renderowania zajęły około 22–26 s. Następny krok to wyświetlenie uproszczonej panoramy po przygotowaniu terenu, nieba i kamery, a następnie dołączenie dymu, chmur i poświaty po przygotowaniu ich potoków. Czas do pierwszego widocznego obrazu i czas do uzyskania pełnej jakości warto mierzyć osobno, w serii prób z pustą i rozgrzaną pamięcią podręczną. [Start pokazu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6f26b5fa44f4d767a4977b031676e670a497741e/kraina-wulkanu/src/kraina.js#L194-L198) · [Przebieg rysowania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6f26b5fa44f4d767a4977b031676e670a497741e/kraina-wulkanu/src/scena.js#L85-L91)

**Dane terenu.** Start czeka na wszystkie 22 mapy WebP, które zajmują łącznie 33,3 MB. Dwie mapy wysokości to około 25,1 MB. Można rozpocząć od mapy przeglądowej o niższej rozdzielczości i doczytywać dokładniejsze dane dla okolicy kamery. Po zmianie regionu dokładne kolizje i geometria powinny przechodzić na tę samą wersję wysokości. Warto też zmierzyć cztery kolejne odczyty GPU → CPU. Jeśli okażą się kosztowne, można sprawdzić, czy wspólny bufor odczytu zachowa wymagany format i dokładność wyników. [Ładowanie map i odczyty GPU](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6f26b5fa44f4d767a4977b031676e670a497741e/kraina-wulkanu/src/mapy.js#L28-L38)

**Koszt klatki.** Po uruchomieniu scena wykonuje sześć przejść zmniejszających rozdzielczość poświaty i pięć zwiększających ją z powrotem. W trybie automatycznym zacząłbym od próby z trzema lub czterema poziomami oraz pomiaru kosztu dymu, chmur i odbić osobno. Przy wygaszaniu dymu upewniłbym się, że jego bufor został wyczyszczony, zanim rysowanie warstwy zostanie uśpione. W panoramie, nad morzem i w jaskini warto porównać czasy klatek przy tej samej kamerze po rozgrzaniu potoków oraz sprawdzić wygląd dymu, odbić i oświetlenia na zrzutach. [Przebieg rysowania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6f26b5fa44f4d767a4977b031676e670a497741e/kraina-wulkanu/src/scena.js#L85-L91)

**Układ JavaScriptu.** Wydzieliłbym z `kraina.js` sterowanie, przejścia kamery i film oraz etapy startu. Te trzy obszary mają różne powody do zmian i da się je sprawdzać osobno. W gorącej ścieżce `scena.js` można ponownie używać roboczych wektorów i macierzy oraz aktualizować projekcję dopiero przy zmianie jej parametrów. Przy wymianie buforów trzeba zachować poprzednią klatkę dla efektów korzystających z historii. Te zmiany warto oceniać pomiarem czasu CPU osobno od pracy GPU. [Pętla pokazu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6f26b5fa44f4d767a4977b031676e670a497741e/kraina-wulkanu/src/kraina.js#L41) · [Przejścia kamery](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6f26b5fa44f4d767a4977b031676e670a497741e/kraina-wulkanu/src/kraina.js#L137) · [Dane klatki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/6f26b5fa44f4d767a4977b031676e670a497741e/kraina-wulkanu/src/scena.js#L85-L86)
