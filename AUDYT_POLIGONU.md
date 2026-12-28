# Audyt przeniesień z Poligonu Tornado.io do GameLaboratory

Badany commit `0bad67e3affd2630d1ac61b82ec551888ef65b6b` (`main`). Zakres audytu według planu migracji. [Plan Poligonu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/docs/guides/poligon.md).

## Stan napraw

Zgłoszenia sprawdza i naprawia Claude. Wynik jest pod nagłówkiem zgłoszenia: ✅ prawdziwe i naprawione, ❌ nieprawdziwe (z powodem), ⏸ do decyzji właściciela. Naprawione błędy pilnują próby w `tools/quality/tests/` (`docs/tools/quality.md`). Bez znaku: jeszcze
niesprawdzone.

- 2026-12-28: 396 z 398 naprawione, w tym wszystkie 14 oznaczonych „wysoki”, 24 o zniszczeniach, 91 o scenie i grze, 45 o filmie, 28 o materiałach, grafice i efektach oraz 61 o lądzie, wodzie, ulicach, budowlach, blokach, pikselach, sztuce i zombie, 25 o dźwięku, 27 o pojazdach, locie, chodzeniu i bryłach sztywnych, 51 o laboratoriach, wspólnych oknach i narzędziach oraz 25 o UI gry i drzewkach; nieprawdziwych 2 (P-352, P-365); do sprawdzenia 0.

## Punkt wznowienia audytu

- Ustalenia P-01–P-398 są zapisane niżej. Kolejny numer to **P-399**. Starsze zgłoszenia przeniesione z pliku współpracy zachowują swoje numery.
- Przy kontynuacji sprawdzić, czy `main` zmienił się od badanego commita. Każde nowe zgłoszenie powiązać z badaną wersją, ścieżką, skutkiem i sposobem weryfikacji. Zapisywać potwierdzone ustalenia w tym pliku po kilku zgłoszeniach oraz przed każdą przerwą.
- Przegląd przeniesień można pogłębić próbami pełnych ścieżek w przeglądarce. Dalej sprawdzać pozostały kod GameLaboratory zgodnie z dokumentacją. Zakres już wykonanej kontroli znajduje się na końcu raportu.
- Opublikowany zakres obejmuje P-01–P-398.

## Ustalenia

### P-01 · Biologia · Wybór gałęzi zwraca metamer nr 0 **[wysoki]**

> ✅ **Prawdziwe, naprawione** w 0.204.1 (2026-12-26): gałąź pod kliknięciem ma swój numer.

- **Kod**  [`js/models/plants/growkit/mesh.js:594`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/models/plants/growkit/mesh.js#L594), [`js/labs/biology/biology.js:291`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/biology/biology.js#L291).
- **Przyczyna**  przypisanie `VN[v] = i` znalazło się na końcu komentarza. Tablica `Int32Array` zawiera więc zera. Wierzchołki zaślepek kopiują te same zera z kory.
- Skutek: kliknięcie w korę gałęzi może wskazać pierwszy metamer zamiast klikniętej gałęzi, również podczas wyboru miejsca cięcia.
- **Weryfikacja w Chromium**  model z 1010 metamerami i 9712 trójkątami kory zwracał wyłącznie identyfikator `0` dla wszystkich indeksów trójkątów.
- **Propozycja**  przywrócić przypisanie jako osobną instrukcję. Sprawdzić identyfikatory dwóch gałęzi oraz zaślepek na drzewie o znanym ziarnie.

### P-02 · Biologia · Starsze zadanie może nadpisać nowsze drzewo **[wysoki]**

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): zlecenia mają numer, starsze drzewo nie jest pokazywane. Próba w Chromium: przed 171 metamerów starego drzewa, po 184 nowego.

- **Kod**  [`js/labs/biology/biology.js:70`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/biology/biology.js#L70), [`js/labs/biology/biology.js:115`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/biology/biology.js#L115), [`ui/shell/loader.js:65`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/ui/shell/loader.js#L65).
- **Przyczyna**  po odpowiedzi workera jego uchwyt jest czyszczony, a interfejs oddaje sterowanie na czas wyświetlenia komunikatu „Budowa modelu”. W tym oknie synchroniczne `BiologyApi.grow()` zdąży podmienić drzewo, po czym starsze zadanie bez sprawdzenia aktualności podmienia je z powrotem. Dotyczy też powiązanej funkcji `after`.
- **Weryfikacja**  test kolejności na funkcjach ze źródła, ze sterowanym workerem i loaderem, zarejestrował `nowe → stare`.
- **Propozycja**  wspólny numer żądania dla zadania UI i synchronicznych operacji API. Sprawdzać go zaraz przed `applyTree` i `after`. Parametry wzrostu zachować w chwili zgłoszenia, również dla ścieżki awaryjnej workera.

### P-03 · GrowKit · Zwiększenie siatki kory pozostawia stare bufory WebGL **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): przed podmianą powiększonych tablic geometria zwalnia stare bufory karty. Próba: bufory po kolejnych latach wzrostu 6, 6, 6, 6, 6 i zero po usunięciu (było do 30 i 24).

- **Kod**  [`js/models/plants/growkit/mesh.js:616`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/models/plants/growkit/mesh.js#L616), [`js/models/plants/growkit/mesh.js:728`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/models/plants/growkit/mesh.js#L728).
- **Przyczyna**  przy zwiększeniu pojemności tablic podmieniane są atrybuty i indeks tej samej geometrii. Zwalnianie na końcu obejmuje bieżące atrybuty i indeks.
- Weryfikacja w Chromium, licząc `createBuffer` i `deleteBuffer` względem pustej sceny: po kolejnych klatkach żyło 6, 6 i 12 buforów związanych z testem. Po usunięciu i zwolnieniu modelu zostało 6. Liście były wyłączone. Biblioteka Three miała te same identyfikatory plików co badany commit.
- **Propozycja**  przy powiększaniu wymienić geometrię na nową i zwolnić poprzednią z jej dotychczasowymi atrybutami. Sprawdzić bilans po kilku cyklach wzrostu i usunięcia rośliny.

### P-04 · Film · Anulowanie po ostatniej klatce nadal kończy eksport **[wysoki]**

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): przerwanie sprawdzane też przy dźwięku i przed złożeniem pliku, oba enkodery zamykane, przycisk „Przerwij” gaśnie, gdy plik jest gotowy.

- **Kod**  [`js/render/film/record.js:50`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/render/film/record.js#L50), [`js/labs/film-camera/film-camera.js:217`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/film-camera/film-camera.js#L217), [`js/labs/film-studio/film-studio.js:414`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/film-studio/film-studio.js#L414), [`js/labs/film-studio/film-studio.js:450`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/film-studio/film-studio.js#L450).
- **Przyczyna**  sygnał przerwania jest czytany tylko przy wejściu w kolejną iterację obrazu. Przy aktywnym przycisku „Przerwij” końcowe opróżnianie enkodera, przygotowanie i kodowanie dźwięku oraz zapis mogą przebiec do końca.
- **Weryfikacja**  test `recordMovie` ze stubami WebCodecs wywołał przerwanie podczas przygotowania dźwięku i nadal dostał `Blob` typu `video/mp4`. Studio traktuje ten wynik jako sukces, próbuje go zapisać do galerii i uruchamia pobranie.
- **Propozycja**  sprawdzać sygnał po operacjach asynchronicznych i przed finalizacją oraz publikacją wyniku w studiu. Zamykać oba enkodery w `finally`. Po wejściu w fazę zapisu, której UI już nie anuluje, zablokować przycisk.

### P-05 · Studio filmu · Eksport czyta projekt i renderer modyfikowane przez edytor **[wysoki]**

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): nagranie czyta kopię projektu i trzyma rozmiar płótna; wczytanie projektu, storyboard i lekarz czekają na koniec. Próba: przed klatki 1280×536, 480×200 i 330×510, po tylko 1280×536.

- **Kod**  [`js/labs/film-studio/engine.js:77`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/film-studio/engine.js#L77), [`js/labs/film-studio/engine.js:101`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/film-studio/engine.js#L101), [`js/labs/film-studio/engine.js:115`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/film-studio/engine.js#L115), [`js/labs/film-studio/film-studio.js:481`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/film-studio/film-studio.js#L481), [`js/labs/film-studio/film-studio.js:530`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/film-studio/film-studio.js#L530), [`js/labs/film-studio/tools.js:107`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/film-studio/tools.js#L107).
- **Przyczyna**  eksport ustala FPS i liczbę klatek na wejściu, ale każda klatka i dźwięk korzystają z bieżącego projektu. Zmiany osi czasu i `FilmStudioApi.load()` pozostają dostępne. Storyboard korzysta z tego samego renderera i zmienia jego rozmiar, oddając sterowanie w trakcie pracy.
- **Weryfikacja z podstawionym wywołaniem enkodera**  po zmianie projektu między dwiema klatkami ta sama sesja zaczęła rysować projekt B przy FPS projektu A. Kod storyboardu i globalnego nasłuchu rozmiaru również pozwala zmienić wymiary wspólnego płótna. [`js/labs/shared/lab-stage.js:28`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/shared/lab-stage.js#L28).
- **Propozycja**  osobny renderer i migawka projektu albo jedna blokada współdzielonego silnika, respektowana przez UI i API. W teście podczas eksportu spróbować wczytać drugi projekt, uruchomić storyboard i zmienić rozmiar widoku.

### P-06 · Player filmów · Starsza ścieżka audio zastępuje ścieżkę nowego filmu **[wysoki]**

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): wybór filmu ma numer. Próba: przed film B dostawał dźwięk A, po tylko swój.

- **Kod**  [`js/tools/player/player.js:28`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/tools/player/player.js#L28), [`js/tools/player/player.js:36`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/tools/player/player.js#L36), [`js/tools/player/player.js:65`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/tools/player/player.js#L65), [`js/tools/player/player.js:245`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/tools/player/player.js#L245).
- **Przyczyna**  `playProject` zapisuje wynik `soundtrackFor()` i uruchamia odtwarzanie po każdym zakończeniu. W międzyczasie można wybrać inny projekt albo MP4.
- **Weryfikacja**  test na funkcji ze źródła zakończył obliczanie dźwięku projektu B przed A. Po obu zadaniach bieżący obraz wskazywał B, a bufor zawierał dźwięk A.
- **Propozycja**  jedna generacja wyboru źródła dla projektów i MP4. Sprawdzać ją po ładowaniu silnika i dźwięku. Współdzielić obietnicę inicjalizacji silnika, aby równoległe pierwsze wybory nie tworzyły dwóch rendererów.

### P-07 · Strandbeest · Fizyczny grunt i ruch rozmijają się z modelem po zmianie skali **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): fizyka liczy maszynę tyle razy większą, ile wynosi skala obiektu (długości, masy × s³, bezwładności × s⁵), na tym samym gruncie, który widać.

- **Kod**  [`js/engine/world.js:158`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/world.js#L158), [`js/engine/play.js:308`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/play.js#L308), [`js/scene/strandbeest.js:31`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/strandbeest.js#L31), [`js/scene/strandbeest.js:48`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/strandbeest.js#L48), [`js/scene/strandbeest.js:59`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/strandbeest.js#L59).
- **Przyczyna**  silnik ustawia skalę korzenia zgodnie z obiektem sceny, lecz zachowanie przelicza grunt i ruch korzenia z uwzględnieniem wyłącznie położenia i obrotu wokół pionu. Rysowane części dziedziczą skalę korzenia.
- **Weryfikacja**  w izolowanej próbie zachowania na terenie o nachyleniu 0,2 skala 2 dała dla tego samego lokalnego punktu wysokość 0,2 używaną przez symulator i wysokość świata 0,4 pod renderowanym punktem. Przesunięcie korzenia śledzonego przez kamerę również pomija skalę.
- **Propozycja**  przeliczyć współrzędne gruntu, przesunięcia i prędkości między światem i układem modelu, a do modelu fizycznego przekazać spójną skalę. Porównać skalę 1 i 2 na tym samym terenie.

### P-08 · Scena cięcia kamienia · Restart ukrywa krople w stanie symulacji, ale pozostawia je na ekranie **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): jedno czyszczenie puli kropel: stan i obraz razem, przy „Od nowa” i po grze.

- **Kod**  [`js/scene/stone-cut.js:383`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/stone-cut.js#L383), [`js/scene/stone-cut.js:480`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/stone-cut.js#L480), [`js/scene/stone-cut.js:546`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/stone-cut.js#L546), [`js/scene/stone-cut.js:562`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/stone-cut.js#L562).
- **Przyczyna**  „Od nowa”, zmiana trybu i wymiana modelu oznaczają krople jako nieaktywne. Pętla od razu pomija ich wpisy, więc widoczne macierze instancji pozostają do czasu ponownego użycia danej kropli. Czyszczenie macierzy istnieje w `reset()` wywoływanym przy wyjściu z gry.
- **Weryfikacja**  wywołanie `restart(false)` na aktywnej instancji ustawiło jej `life` na −1, po czym pętla nie zaktualizowała macierzy.
- **Propozycja**  jedna operacja resetu puli i macierzy używana przez `restart()` i `reset()`. Po uruchomieniu efektu i restarcie sprawdzić, czy licznik i obraz jednocześnie wskazują zero kropli.

### P-09 · Tryb gry chemii · Stawianie sprzętu wymaga ruchu wskaźnika przed dotknięciem blatu **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): miejsce wyznacza samo dotknięcie i chwila puszczenia, a wskaźnik jest przechwycony.

- **Kod**  [`js/labs/chemistry/play.js:120`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/play.js#L120), [`js/labs/chemistry/play.js:126`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/play.js#L126), [`js/labs/chemistry/play.js:270`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/play.js#L270), [`js/labs/chemistry/play.js:294`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/play.js#L294).
- **Przyczyna**  wybór sprzętu zaczyna przenoszenie z `pl: null`. Ścieżka `pointerdown` w trybie stawiania ustawia tylko flagę, a `pointerup` wykorzystuje zapamiętany wynik z ostatniego `pointermove`. Dotknięcie i puszczenie w jednym miejscu nie wyznaczają położenia, więc zatwierdzenie kończy się bez przestawienia sprzętu. Gdy wartość istnieje, przycisk zatwierdza stary podgląd mimo zmiany punktu w końcowym zdarzeniu.
- **Weryfikacja**  wykonanie rzeczywistych procedur zdarzeń w izolacji zakończyło stawianie z zerem zatwierdzonych pozycji.
- **Propozycja**  podczas zatwierdzenia wyznaczać współrzędne z tego samego zdarzenia i obsłużyć przechwycenie oraz anulowanie wskaźnika. Testować wybór pustej zlewki i jedno dotknięcie blatu bez ruchu.

### P-10 · Laboratorium modeli chemii · Przebudowy chłodnicy pomijają zwalnianie jej materiałów **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): katalog przekazuje `dispose` chłodnicy, a podgląd (także „wszystkie”) go woła. Wspólne szkło zostaje.

- **Kod**  [`js/labs/chem-models/chem-models.js:58`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chem-models/chem-models.js#L58), [`js/labs/chem-models/chem-models.js:126`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chem-models/chem-models.js#L126), [`js/labs/chem-models/catalog.js:118`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chem-models/catalog.js#L118), [`js/models/chem/distill.js:25`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/models/chem/distill.js#L25), [`js/models/chem/distill.js:69`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/models/chem/distill.js#L69).
- **Przyczyna**  konstruktor ma `dispose()` zwalniające własne materiały. Katalog przekazuje podglądowi samą grupę, więc przełączenie modelu lub wariantu odłącza ją i zwalnia tylko geometrię. To ścieżka osobnego podglądu modeli, niezależna od starego #441 w pracowni chemicznej.
- **Weryfikacja**  na zbudowanej chłodnicy procedura podglądu wysłała zero zdarzeń zwolnienia materiałów. Wywołanie metody konstruktora zwolniło trzy własne materiały.
- **Propozycja**  katalog powinien przekazać właściciela zasobów wraz z modelem, także w trybie „wszystkie”. Zachować współdzielone materiały szkła. Po kilku przełączeniach sprawdzić liczbę odwołań do programów renderera i pary utworzenie–zwolnienie.

### P-11 · Głosy postaci · Nagranie głosu systemowego uruchamia się mimo braku tego głosu w pliku **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): przycisk był już wyłączony dla głosu przeglądarki, ale samo nagrywanie tego nie sprawdzało i zawsze zapisywało `.webm`. Teraz odmawia z opisem, a typ pliku pochodzi z rejestratora (`js/labs/shared/recorder.js`).

- **Kod**  [`labs/sound-speech.html:83`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/labs/sound-speech.html#L83), [`labs/sound-speech.html:104`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/labs/sound-speech.html#L104), [`js/labs/sound-speech/voices.js:79`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/sound-speech/voices.js#L79), [`js/audio/voice/voicekit.js:217`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/audio/voice/voicekit.js#L217), [`js/audio/mixer.js:39`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/audio/mixer.js#L39).
- **Przyczyna**  głos systemowy trafia do `speechSynthesis`, a przycisk „Record the next line” zapisuje wyłącznie strumień miksera. Istniejąca informacja pod wyborem głosu opisuje ograniczenie. Sam przycisk pozostaje jednak aktywny, a po trzech sekundach informuje o zapisaniu pliku bez wybranej wypowiedzi.
- **Weryfikacja ze stubem Web Speech i rejestratora**  uruchomiono rejestrację strumienia miksera oraz osobną wypowiedź systemową. Interfejs wyświetlił komunikat „Recording…”.
- **Propozycja**  w tym trybie wyłączyć nagrywanie w UI albo zwrócić czytelny błąd przed uruchomieniem rejestratora. Rzeczywisty typ pliku pobierać z rejestratora, jeśli przeglądarka wybiera format domyślny.

### P-12 · Scena genetyki · Nieudany wzrost pozostawia oczekujących bez zakończenia **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): `onReady` dostaje wynik zawsze: gotowa, tekst błędu albo „removed”.

- **Kod**  [`js/scene/genetics.js:29`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/genetics.js#L29), [`js/scene/genetics.js:43`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/genetics.js#L43), [`js/scene/genetics.js:50`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/genetics.js#L50), [`js/scene/genetics.js:94`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/genetics.js#L94).
- **Przyczyna**  udany wzrost opróżnia kolejkę `onReady`. Po końcowym błędzie workera albo nieudanym liczeniu awaryjnym zapisywany jest tylko tekst błędu. Dotychczasowe i nowe subskrypcje pozostają w kolejce. Usunięcie obiektu podczas liczenia też nie kończy oczekiwania. HUD potrafi odczytać komunikat o błędzie.
- **Weryfikacja ze sterowaną odpowiedzią workera**  stan zawierał błąd, a żaden z dwóch subskrybentów nie został wywołany, również po usunięciu obiektu. W osobnej próbie Chromium zwykła roślina z DNA poprawnie przeszła przez workera do stanu gotowego.
- **Propozycja**  jawny wynik gotowości z obsługą powodzenia, błędu i usunięcia. Przetestować zgłoszenie przed i po błędzie, usunięcie podczas liczenia oraz udany start z workerem.

### P-13 · Doktor modeli · Pusta końcówka w `clashWith` wycisza wszystkie kolizje części **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): pusty wpis niczego nie zwalnia i jest zgłaszany.

- **Kod**  [`tools/doctor/modeldoctor.js:833`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/doctor/modeldoctor.js#L833), [`tools/doctor/modeldoctor.js:844`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/doctor/modeldoctor.js#L844).
- **Przyczyna**  wpis sprawdzany jest tylko pod kątem typu. Każda nazwa pasuje do `endsWith('')`, więc pusty identyfikator staje się zgodą na kolizję ze wszystkimi komponentami.
- **Weryfikacja**  rzeczywisty `examine()` zgłosił jedno przenikanie dwóch brył. Z `clashWith: ['']` zgłosił zero. Z `ignoreAllow: true` zgłosił ponownie jedno.
- **Propozycja**  odrzucać puste wpisy (w tym same odstępy), pokazywać wadliwy wpis w diagnostyce i przetestować jawny wyjątek obok nowej, niepowiązanej kolizji.

### P-14 · AtomKit · Zmiana wyniku `props()` modyfikuje kolejne odczyty **[niski]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): listy i obiekt `redox` są skopiowane i zamrożone.

- **Kod**  [`js/models/atoms/props.js:13`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/models/atoms/props.js#L13), [`js/labs/chemistry/elements.js:53`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/elements.js#L53).
- **Przyczyna**  `Object.freeze` chroni obiekt główny. Tablice `ie`, `ox` i obiekt `redox` pozostają zapisywalne, a pamięć podręczna zwraca tę samą instancję wszystkim odbiorcom w obrębie strony.
- **Weryfikacja**  próbna zmiana w `props('Na').ie` była widoczna przy odczycie `props(11)` w tym samym module. Test przywrócił pierwotną wartość.
- **Propozycja**  kopiować i zamrozić kolekcje przy budowie rekordu, zgodnie ze sposobem ochrony tablicy `shells` w AtomKit. Zachować format odczytów.

### P-15 · Pascaline · Zerowanie i przeciąganie mogą sterować tym samym rysikiem jednocześnie **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): zerowanie i wybieranie cyfry kończą najpierw gest myszy.

- **Kod**  [`js/scene/pascaline.js:89`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/pascaline.js#L89), [`js/scene/pascaline.js:98`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/pascaline.js#L98), [`js/behaviors/land/mech/pascaline.js:68`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/mech/pascaline.js#L68), [`js/engine/play.js:78`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/play.js#L78).
- **Przyczyna**  rozpoczęcie gestu sprawdza zajętość ręki, a akcja zerowania nie sprawdza trwającego gestu. Po zaplanowaniu zerowania obsługa ruchu i puszczenia wskaźnika nadal zapisuje cel tego samego rysika.
- **Weryfikacja**  izolowana próba rzeczywistych procedur zaakceptowała kolejno włożenie rysika, zerowanie, następny ruch i podniesienie rysika, mimo że ręka była już zajęta zerowaniem.
- **Propozycja**  odroczyć zerowanie do końca gestu lub najpierw zakończyć gest i przekazać rysik ręce skryptowej. Ten sam warunek stosować dla przycisków, reguł sceny i wywołań API.

### P-16 · Ulice · Ustawienie pogody lub słońca przez API zostawia stare oświetlenie **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): `StreetsApi.set()` ustawia niebo i słońce, zapisuje i odświeża wszystkie kontrolki; wybrana pogoda wyłącza zmienną.

- `StreetsApi.set()` zapisuje nowe wartości i przebudowuje próbkę ulicy, ale omija `sky()`. Pole pogody oraz wartości suwaków słońca też nie są synchronizowane przez `show()`. Ścieżki UI wywołują `sky()` bezpośrednio. W rezultacie API może zwrócić i zapisać ustawienie, którego scena nadal nie pokazuje.
- Próba procedur ze źródła zapisała `rain` i 2°, ale kontrolowany stan sceny nadal miał `fair` i 32°.
- Zastosować zaakceptowane ustawienia światła i zaktualizować kontrolki w tej samej operacji. Po zmianie pogody wyczyścić stan poprzedniego cyklu, tak jak przy zmianie listy. [`js/labs/streets/streets.js:93`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/streets/streets.js#L93), [`js/labs/streets/streets.js:122`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/streets/streets.js#L122), [`js/labs/streets/streets.js:180`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/streets/streets.js#L180).

### P-17 · DestructKit · Worker gubi część czasu, gdy obliczenia nie nadążają **[średni]**

> ✅ **Prawdziwe, naprawione** w grze Tornado.io 0.146.2 (2026-12-26): reszta czasu czeka na następny krok (zapas do 0,25 s). W GameLaboratory tego wątku już nie ma (usunięty w 0.191.0 razem z osobną fizyką gruzu).

- Pozycje odłamków w workerze są przesuwane najwyżej o 1/15 s na żądanie. Gdy oczekiwanie trwa dłużej, `update()` odmierza pełny czas w `simT`, ale po wysłaniu jednego ograniczonego kroku zeruje cały zgromadzony czas. Zegar efektów i ruch odłamków rozjeżdżają się. Pomiar w trybie workerowym może więc zależeć od obciążenia komputera.
- Próba z pięcioma klatkami oczekiwania na odpowiedź workera dała zegar świata 0,30 s, wysłany krok 0,067 s i zerowy akumulator po wysłaniu.
- Zachować resztę akumulatora albo rozliczać zaplanowane podkroki ze wspólnym zegarem. Jeżeli świat ma świadomie zwalniać, zastosować tę samą zasadę do fizyki i efektów. [`js/behaviors/land/destruct/world.js:196`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/destruct/world.js#L196), [`js/behaviors/land/destruct/physics-link.js:32`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/destruct/physics-link.js#L32).

### P-18 · Miasto · Błąd budowy wyrzucanych przedmiotów zamyka tę funkcję do przeładowania strony **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): odrzucona obietnica nie zostaje w pamięci: niepełny zestaw jest usuwany, a następna próba buduje przedmioty od nowa; stan `missilesState()` odróżnia budowę, gotowość i błąd.

- `loadMissiles()` przechowuje obietnicę ładowania. Jeśli tworzenie modelu lub tekstur zakończy się błędem, odrzucona obietnica pozostaje w cache. Tryb zniszczeń nie obsługuje odrzucenia i odtąd zgłasza, że przedmioty nadal się budują. Przełączenie trybu zachowuje istniejący świat, więc nie próbuje ponownie.
- Test z błędem konstruktora zwrócił tę samą odrzuconą obietnicę przy ponowieniu. Konstruktor został wywołany tylko raz.
- Rozróżnić budowanie, błąd i gotowość. Po błędzie udostępnić ponowienie i posprzątać nieukończoną kolekcję. [`js/labs/city/destruct/missiles.js:30`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/city/destruct/missiles.js#L30), [`js/labs/city/destruct/destruct.js:83`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/city/destruct/destruct.js#L83), [`js/labs/city/destruct/destruct.js:155`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/city/destruct/destruct.js#L155).

### P-19 · Narzędzie Poligonu · Kopiowanie pliku binarnego zmienia bajty **[wysoki]**

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): kopia z surowych bajtów. Próba na `assets/og-image.jpg`: przed 120 810 → 219 976 B, po bez zmian. Pliki w repozytorium nie były uszkodzone.

- `cat()` zawsze dekoduje treść Git jako UTF-8. `--copy` używa tej samej funkcji do wszystkich plików i zapisuje po dekodowaniu tekst. Dowolny obraz lub dźwięk zawierający bajty niedozwolone w UTF-8 może się uszkodzić, mimo komunikatu o poprawnej kopii i zapisania nowej bazy.
- Próba wykonująca rzeczywiste funkcje dekodowania i zapisu na atrapionym odczycie bloba zamieniła bajty `89` i `FF` na `EF BF BD` w pliku docelowym.
- Przy kopiowaniu użyć surowego bufora z Git. Tekst dekodować dopiero przy różnicach tekstowych. Zweryfikować kopię grafiki przez porównanie bajtów. [`tools/poligon/git.js:40`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/poligon/git.js#L40), [`tools/poligon/actions.js:14`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/poligon/actions.js#L14), [`tools/poligon.mjs:43`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/poligon.mjs#L43).

### P-20 · Narzędzie Poligonu · Porównanie CRLF z bazą Git błędnie wykrywa miejscową zmianę **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): plik z CRLF liczy sam Git (`hash-object`), a łączenie dostaje tekst w tej samej postaci.

- Klucz pliku GameLaboratory jest liczony z surowej treści katalogu roboczego. Przy wypisaniu CRLF przez Git na Windows identyczny funkcjonalnie plik różni się od zapisu LF w bazie. Zmiana wyłącznie w Poligonie może wpaść do kategorii „obie strony”, a podgląd porównania może sugerować konflikty.
- Porównanie `workBlob` z identyfikatorem `git hash-object` wykazało różne wyniki dla tekstu CRLF i tej samej treści LF.
- Wyliczać identyfikator treści przez Git z uwzględnieniem atrybutów właściwej ścieżki i użyć tego samego widoku treści dla porównania oraz łączenia. Sprawdzić czysty checkout z normalizacją końca linii i drugi checkout z faktyczną zmianą. [`tools/poligon/git.js:48`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/poligon/git.js#L48), [`tools/poligon/compare.js:36`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/poligon/compare.js#L36).

### P-21 · Minerały · Zakończenie starej przebudowy może przestawić nowszy kadr API **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): kadr ustawia się przy podmianie okazu, i tylko gdy w czasie przebudowy nikt nie ustawił widoku.

- Przycisk zmiany liczby połówek po asynchronicznej kompilacji shaderów zawsze wywołuje `fit()`. W czasie kompilacji można już ustawić nowy okaz z `fit: false` albo użyć `MineralsApi.view()`. Spóźniona kontynuacja przestawia ręcznie ustawioną kamerę.
- Próba z wstrzymaną kompilacją pokazała kolejność `ręczne ustawienie kadru → fit()` z poprzedniego kliknięcia.
- Powiązać zmianę kadru z identyfikatorem rebuild i wersją operacji kamery albo ustawić kadr przy zastosowaniu nowego modelu przed oczekiwaniem na kompilację. [`js/labs/minerals/minerals.js:161`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/minerals/minerals.js#L161), [`js/labs/minerals/minerals.js:193`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/minerals/minerals.js#L193), [`js/labs/minerals/minerals.js:202`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/minerals/minerals.js#L202).

### P-22 · Materiały budowlane · Cegła dodana przez API znika po przeładowaniu strony **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): `brick()` zapisuje stan i odświeża podpowiedź.

- `BuildingApi.brick()` aktualizuje model i licznik, ale nie zapisuje stanu sesji. `place()` i `fillHint()` robią to bezpośrednio. Jeżeli po wywołaniu `brick()` nastąpi przeładowanie przed inną operacją zapisującą, wczyta się starszy mur.
- Test rzeczywistej metody ze stubem budowniczego odnotował jedną dodaną cegłę i zero wywołań zapisu.
- Używać jednej procedury zatwierdzania edycji we wszystkich ścieżkach API, w tym aktualizacji podpowiedzi i zapisu. Sprawdzić dodanie jednej cegły oraz odtworzenie stanu. [`js/labs/building-materials/building-materials.js:261`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/building-materials/building-materials.js#L261), [`js/labs/building-materials/building-materials.js:321`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/building-materials/building-materials.js#L321), [`js/labs/building-materials/building-materials.js:328`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/building-materials/building-materials.js#L328).

### P-23 · Miasto · Krótkie wywołania symulacji przesuwają świat o cały krok **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): ostatni krok ma długość reszty czasu (0,01 s → 0,01 s, wcześniej 0,033 s).

- `CityApi.destruct.simulate(sec)` przy dowolnym dodatnim czasie mniejszym od 1/30 s przesuwa świat o pełne 1/30 s. Przy reszcie po wielu krokach robi to samo. Złożenie dwóch krótkich wywołań daje inny czas niż jedno wywołanie z ich sumą.
- Test `simulate(0.01)` przekazał do symulacji pojedyncze 0,033333 s.
- Przekazać rzeczywistą długość ostatniego kroku lub zachować jego resztę między wywołaniami i zwracać jawnie przetworzony czas. Sprawdzić przypadki 0, 0,01 s i 0,05 s. [`js/labs/city/destruct/destruct.js:126`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/city/destruct/destruct.js#L126), [`js/labs/city/destruct/destruct.js:147`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/city/destruct/destruct.js#L147).

### P-24 · Mechanika · Wymiana plików radia na listę tej samej długości pozostawia poprzedni utwór **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): klucz odtwarzania ma numer listy plików.

- Dla zakresu GRAM identyfikator odtwarzania składa się z pasma, numeru utworu i liczby plików. Wybranie pliku A, a następnie pliku B w tej samej pozycji i przy tej samej długości listy, zostawia identyczny klucz. Funkcja `follow()` kończy się przed przekazaniem nowego źródła odtwarzaczowi.
- Próba dwóch jednoelementowych list A i B odnotowała tylko jedno przekazanie źródła, pliku A.
- Po podmianie biblioteki unieważnić klucz albo użyć generacji listy. Przetestować wymianę jednego pliku na drugi bez przesuwania wskazówki. [`js/labs/mechanics/items/audio.js:31`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/mechanics/items/audio.js#L31), [`js/labs/mechanics/items/audio.js:48`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/mechanics/items/audio.js#L48).

### P-25 · Materiały budowlane · Po usunięciu cegieł istniejące lico nie jest od razu aktualizowane **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): `site.remove()` zdejmuje cegłę razem z jej tynkiem, a lico bez cegieł znika. Używa go też scena.

- Kopiowanie wykończenia podczas odbudowy siatki uwzględnia obecnie maskę podłoża, zgodnie ze starszym #223. Jednak samo usunięcie cegły myszą albo klawiaturą pozostawia lico w `SURF`. `surfaceFor()` liczy maskę dopiero wtedy, gdy jest ponownie wywołana. Przycisk usunięcia cegły nie doprowadza do tego, więc tynk może pozostać bez podłoża i być trafiany przez narzędzie z aktualnego widoku.
- Próba procedury usuwania zdjęła ostatnią cegłę, a w mapie lica nadal została powierzchnia ze starym wykończeniem.
- Powiadomić `site` o zmianie muru. Unieważnić lub przebudować dotknięte lica w tej samej operacji, a lico po ostatniej cegle usunąć. Zachować tynk nad pozostałymi cegłami. [`js/labs/building-materials/building-materials.js:128`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/building-materials/building-materials.js#L128), [`js/labs/building-materials/building-materials.js:142`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/building-materials/building-materials.js#L142), [`js/behaviors/land/building/site.js:45`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/building/site.js#L45), [`js/behaviors/land/building/site.js:69`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/building/site.js#L69).

### P-26 · DestructKit · Zerowa siła wiatru jest zastępowana pełnym wiatrem **[niski]**

> ✅ **Prawdziwe, naprawione** w grze Tornado.io 0.146.2 (2026-12-26): zero wyłącza wiatr. W GameLaboratory `windGain` już nie istnieje (usunięte w 0.191.0).

- `world.env.windGain = 0` jest odczytywane przez `|| 1` we wspólnej fizyce i w wiadomości do workera. Skutkiem jest zwykłe przyspieszenie od wiatru zamiast jego wyłączenia. Wbudowany świat startuje z wartością 1. Problem ujawnia się przy zmianie udostępnionego parametru.
- Próba rzeczywistego `stepBody` dla jednakowych warunków dała tę samą dodatnią prędkość przy `windGain` równym 0 i 1.
- Zachować dopuszczalne zero w obu miejscach i uwzględnić je również przy obliczaniu obrotu. Sprawdzić tę samą bryłę przy wzmocnieniach 0 i 1 w obu ścieżkach. [`js/behaviors/land/destruct/physics.js:28`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/destruct/physics.js#L28), [`js/behaviors/land/destruct/physics-link.js:44`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/destruct/physics-link.js#L44), [`js/behaviors/land/destruct/world.js:327`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/destruct/world.js#L327).

### P-27 · Warsztat mechaniki · Łączenie może użyć części z wyczyszczonego stołu **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): usunięcie części i wyczyszczenie stołu kasują oczekujące łączenie, przeciąganie i trzymany przycisk.

- `startLink()` zachowuje obiekt źródłowy w `linkFrom`. Usunięcie tej części i `clear()` nie kasują odwołania. Następne kliknięcie przekazuje do `link()` nieistniejące już źródło. Funkcja próbuje dopasować części lub utworzyć zapis połączenia, mimo że jednego elementu nie ma na stole.
- Test uruchomił oczekujące łączenie, wyczyścił stół i kliknął nowy element. Wywołanie nadal otrzymało usunięte źródło.
- Czyścić oczekujące połączenie przy usunięciu części oraz przy podmianie zestawu. Przed zatwierdzeniem sprawdzić, czy oba końce należą do obecnego stołu. [`js/labs/mechanics/workshop/workshop.js:77`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/mechanics/workshop/workshop.js#L77), [`js/labs/mechanics/workshop/workshop.js:228`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/mechanics/workshop/workshop.js#L228), [`js/labs/mechanics/workshop/workshop.js:323`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/mechanics/workshop/workshop.js#L323), [`js/labs/mechanics/workshop/workshop.js:357`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/mechanics/workshop/workshop.js#L357).

### P-28 · DeformKit · Zakończenie oczekiwania po awarii oznacza również utracone kroki **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): wątek odsyła z położeniami cały stan powłoki, a po awarii główny wątek dolicza zlecone kroki od ostatniego stanu; `settled()` kończy się po nich albo odrzuca z błędem. Trwałe zgięcia też zostają (wcześniej wracały do kształtu początkowego).

- Błąd workera przełącza symulację na główny wątek, lecz wspólne `stop()` usuwa oczekujące kroki i rozwiązuje wszystkie obietnice `settled()` tak jak przy powodzeniu. `run()` czeka na te obietnice, po czym liczy następne porcje. Może zwrócić stan z mniejszej liczby kroków bez informacji o przerwie w symulacji.
- Test ręcznie wywołał błąd workera po dwóch zleceniach. `settled()` zakończyło się pomyślnie, a z trzech zleconych kroków zastosowany został tylko trzeci, wykonany po awarii.
- Zachować ostatni potwierdzony stan i jawnie rozliczyć kroki, które nie doszły do skutku. Jeżeli nie da się ich wiarygodnie odtworzyć, zwrócić stan nieukończony lub przerwanie. Odróżnić koniec świata od przełączenia sposobu liczenia. [`js/behaviors/land/deform/shell.js:43`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/deform/shell.js#L43), [`js/behaviors/land/deform/shell.js:54`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/deform/shell.js#L54), [`js/behaviors/land/deform/shell.js:80`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/deform/shell.js#L80), [`js/labs/items/deform/deform.js:134`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/items/deform/deform.js#L134).

### P-29 · Chemia · Animacja probówki może pozostawić sprzeczne informacje o zajętości stojaka **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): w ruchu gniazdo zostaje przy probówce. Po odłożeniu gdzie indziej zwalnia się z obu stron, a zwolnić je może tylko jego właściciel.

- Pętla stojaka usuwa wpis `r.tubes`, kiedy probówka ma aktywną animację, lecz zostawia `v.inRack`. Po końcu animacji wpis stojaka nie wraca. Zapis obserwuje stojak jako pusty, a naczynie nadal wskazuje poprzednie gniazdo. Późniejsze przeniesienie starej probówki usuwa wpis tego gniazda nawet wtedy, gdy trafiła do niego już inna probówka.
- W próbie dwóch pustych probówek przeniesienie pierwszej usunęło zapis gniazda zajętego przez drugą, chociaż druga nadal wskazywała to gniazdo.
- Oddzielić chwilowe pominięcie aktualizacji położenia od rzeczywistego odpięcia z obu stron. Przed zwolnieniem gniazda sprawdzać jego właściciela. Użyć w próbie dwóch pustych probówek, przeniesienia i krótkiej animacji. [`js/labs/chemistry/furniture.js:46`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/furniture.js#L46), [`js/labs/chemistry/furniture.js:71`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/furniture.js#L71), [`js/labs/chemistry/play.js:105`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/play.js#L105), [`js/labs/chemistry/bench-save.js:36`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/bench-save.js#L36).

### P-30 · DestructKit · Odczyt zapisu o innej liczbie części może częściowo zmienić scenę i zwrócić sukces **[wysoki]**

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): budynek o innej liczbie części jest pomijany w całości, z ostrzeżeniem.

Powtórne odtworzenie wcześniejszego #400 z pliku współpracy.

- Walidacja sprawdza liczbę budynków, ale nie porównuje liczby rekordów części z rzeczywistymi budynkami. Pętla odtwarzania pomija cały niedopasowany zestaw części. Następna pętla mimo to zmienia stan zniszczenia i odsłania budynek. Można otrzymać sukces, procent zniszczeń ze starego zapisu i niezmienione części nowego modelu.
- Test z dwuczęściowym modelem i jednopozycyjnym zapisem zwrócił `true`, pozostawił część jako `intact`, przypisał objętość zniszczeń 3 i zgłosił odsłonięcie.
- Przed pierwszą zmianą wymagać zgodności liczby części i tożsamości budynku, z zachowaniem ścieżki dla zgodnych starszych zapisów. Zwrócić błąd albo jawne pominięcie przed zmianą zegara i modelu. [`js/behaviors/land/destruct/world.js:282`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/destruct/world.js#L282), [`js/behaviors/land/destruct/world.js:295`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/destruct/world.js#L295), [`js/behaviors/land/destruct/world.js:322`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/destruct/world.js#L322).

### P-31 · Miasto · Powrót z trybu zniszczeń pozostawia aktywne komendy, których świat nie jest wyświetlany **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): komendy wymagają otwartego trybu; po wyjściu odmawiają z opisem.

- `leave()` czyści świat, ale zachowuje instancję. `live()` sprawdza tylko istnienie instancji, więc wywołania `build()`, `sweep()` i `simulate()` po przełączeniu na kreator nadal są przyjmowane. Budowa może umieścić obiekty w tej samej scenie i przestawić kamerę, a krok może znów sterować trąbą wspólną dla widoku.
- W próbie `leave()` wyczyściło świat i wyłączyło tryb. Sprawdzenie `live()` nadal zwróciło ten sam świat.
- Powiązać gotowość API z aktywnym trybem lub odizolować obie sceny i ich sterowanie pogodą. Sprawdzić przejście z trybu zniszczeń do kreatora, a następnie próbę wykonania operacji z zachowanego uchwytu API. [`js/labs/city/destruct/destruct.js:28`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/city/destruct/destruct.js#L28), [`js/labs/city/destruct/destruct.js:139`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/city/destruct/destruct.js#L139), [`js/labs/city/destruct/destruct.js:164`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/city/destruct/destruct.js#L164), [`js/labs/city/city.js:358`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/city/city.js#L358).

### P-32 · Narzędzie Poligonu · Awaria procesu Git nie trafia do obsługi błędów łączenia **[niski]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): awaria Gita to błąd z powodem, a plik zostaje bez zmian.

- `spawnSync` przy braku możliwości uruchomienia Git zwraca błąd i `status: null`. Warunek `status < 0 || status > 127` nie wychwytuje tego stanu. Podgląd wyświetla „konflikty: null”. Przy zapisie polecenie próbuje użyć brakującego stdout i kończy się błędem zapisu. Ma to znaczenie zwłaszcza w razie awarii po odczytaniu historii, w trakcie grupowego łączenia.
- Test z nieistniejącym programem, na rzeczywistej funkcji diagnostyki, zwrócił `text: undefined, conflicts: null`.
- Najpierw obsłużyć `error`, zakończenie sygnałem i `status` bez liczby. Zapisywać plik dopiero po uzyskaniu tekstu. [`tools/poligon/compare.js:24`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/poligon/compare.js#L24), [`tools/poligon/actions.js:26`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/poligon/actions.js#L26), [`tools/poligon/report.js:11`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/poligon/report.js#L11).

### P-33 · Chemia · Zapis w chwili wyjmowania sprzętu z szafki odtwarza go pod blatem **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): wyjmowanie z szafki jest jedną czynnością od początku. Wymuszony zapis bierze miejsce docelowe.

- Dodanie naczynia z szafki ustawia je pod blatem i opóźnia `flight()` o 350 ms. W tym czasie naczynie nie ma jeszcze animacji, więc `busy()` zezwala na zapis. Migawka utrwala położenie pod blatem, choć użytkownik wybrał miejsce na blacie. Po wczytaniu naczynie zachowuje tę pozycję i nie ma już ruchu, który miał je przenieść.
- W próbie po wybraniu wysokości blatu 1 m stan do zapisu zawierał położenie na wysokości 0,22 m bez aktywnej animacji. Po usunięciu naczynia timer nadal przekazał je do procedury ruchu.
- Traktować oczekujący transport jako operację w toku lub zapisywać położenie docelowe. Usuwając stół albo naczynie, anulować opóźniony ruch. [`js/labs/chemistry/windows.js:35`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/windows.js#L35), [`js/labs/chemistry/furniture.js:58`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/furniture.js#L58), [`js/labs/chemistry/pouring.js:29`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/pouring.js#L29), [`js/labs/chemistry/bench-save.js:27`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/bench-save.js#L27), [`js/labs/chemistry/bench-save.js:115`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/bench-save.js#L115).

### P-34 · Film · Długi projekt jest dopuszczony do eksportu, a błąd dźwięku pojawia się po wyrenderowaniu obrazu **[wysoki]**

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): długość sprawdzana przed pierwszą klatką (limit 60 min z dźwiękiem).

- Montaż dopuszcza do 200 ujęć i do 600 s na ujęcie. Przy włączonym dźwięku eksport najpierw renderuje i koduje wszystkie klatki. Dopiero potem `renderSoundtrack()` odrzuca czas ponad godzinę. Przy poprawnie wczytanym długim projekcie użytkownik może stracić czas renderowania i nie dostać pliku.
- Próba z podstawionym wywołaniem enkodera przyjęła zadanie na 100 800 klatek. Walidacja odrzuciła długość dopiero po przejściu do funkcji dźwięku.
- Zweryfikować granice dźwięku i budżet eksportu przed pierwszą klatką. Pokazać wspólny limit na etapie konfiguracji eksportu. Zbierać przebieg kamery i dźwięku tylko wtedy, gdy rzeczywiście będzie użyty. [`js/render/film/edit.js:64`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/render/film/edit.js#L64), [`js/render/film/edit.js:91`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/render/film/edit.js#L91), [`js/labs/film-studio/engine.js:115`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/film-studio/engine.js#L115), [`js/render/film/record.js:50`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/render/film/record.js#L50), [`js/render/film/sound.js:17`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/render/film/sound.js#L17).

### P-35 · Player filmów · Przygotowanie dźwięku dla długiego projektu alokuje tabelę kamer, zanim sprawdzi limit **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): ta sama kontrola przed zebraniem kamery każdej klatki.

- `soundtrackFor()` synchronicznie oblicza pozycję i obrót kamery dla każdej klatki, po czym dopiero wywołuje funkcję ograniczającą dźwięk do 3600 s. Dla projektu mieszczącego się w formacie montażu przygotowanie może długo blokować odtwarzacz, nawet jeśli dźwięk zostanie potem odrzucony. Ścieżka Playera przechwytuje błąd i może odtwarzać obraz bez dźwięku, więc może zastosować taki tryb wcześniej.
- Próba siedmiu dziesięciominutowych ujęć przy 24 kl./s zarejestrowała 100 800 wywołań obliczania kamery przed odrzuceniem dźwięku.
- Sprawdzić ograniczenie przed obliczaniem pozycji. Dla długiej obsługiwanej ścieżki próbkować kamerę w częstotliwości wymaganej przez syntezę, zamiast przechowywać obiekty każdej klatki. [`js/labs/film-studio/engine.js:107`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/film-studio/engine.js#L107), [`js/render/film/sound.js:17`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/render/film/sound.js#L17), [`js/tools/player/player.js:44`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/tools/player/player.js#L44).

### P-36 · Zegarmistrz · Rozłożenie mechanizmu zostawia ustawienia ruchomych części z ostatniego użycia **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): rozłożenie przywraca obroty wewnątrz części, sprężyny i stronę mechanizmu.

- `reset()` porzuca symulację, zeruje liczbę części i położenie wskaźnika wysunięcia koronki. `layOut()` ustawia położenie i obrót grup części. Nie przywraca wewnętrznych obrotów kół, wskazówek, stanu geometrii sprężyny aktualizowanych przez `pose()`. Po rozłożeniu pętla omija `pose()`, więc stan przygotowanych do składania modeli zależy od poprzedniego naciągu i nastawy.
- Izolowana próba na rzeczywistych procedurach rozkładania przeniosła część na matę i wyzerowała postęp. Wewnętrzny obrót koła pozostał na wartości 1,625 rad.
- Przy rozkładaniu przywracać model do pozycji początkowej razem z jego stanem wewnętrznym. Porównać macierz położenia części na macie przy pierwszym otwarciu oraz po złożeniu, nastawie i rozłożeniu. [`js/labs/watchmaker/watchmaker.js:129`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/watchmaker/watchmaker.js#L129), [`js/labs/watchmaker/watchmaker.js:170`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/watchmaker/watchmaker.js#L170), [`js/labs/watchmaker/watchmaker.js:212`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/watchmaker/watchmaker.js#L212), [`js/labs/watchmaker/watchmaker.js:310`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/watchmaker/watchmaker.js#L310).

### P-37 · Zegarmistrz · Symulacja wystartuje, zanim ostatnia część dotrze do mechanizmu **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): fizyka rusza, gdy ostatnia część jest na miejscu. `assemble()` nadal składa od razu.

- `place(true)` zalicza część przed animacją montażu. Po ostatnim kliknięciu tworzy instancję zegarka, a pętla pozwala jej działać, mimo że ostatnia część wciąż jest w tablicy `fly`. API i przyciski od razu przyjmują nakręcanie i nastawianie. Prowadzi to do niespójności między stanem mechanizmu na ekranie a stanem dostępnym dla automatyzacji.
- Test ostatniego kroku montażu wywołał start zegarka, gdy część miała nadal rodzica poza mechanizmem i była wpisana do kolejki lotu.
- Oddzielić przyjęcie polecenia od zakończenia montażu. Uruchomić symulację po zakończeniu ostatniego lotu, a `assemble()` bez animacji zachować jako operację natychmiastową. [`js/labs/watchmaker/watchmaker.js:142`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/watchmaker/watchmaker.js#L142), [`js/labs/watchmaker/watchmaker.js:156`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/watchmaker/watchmaker.js#L156), [`js/labs/watchmaker/watchmaker.js:324`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/watchmaker/watchmaker.js#L324), [`js/labs/watchmaker/watchmaker.js:351`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/watchmaker/watchmaker.js#L351).

### P-38 · Doktor ścieżek · Zwykłe formaty grafik i wideo mogą wypaść z kontroli ładowania **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): sprawdzane są wszystkie formaty i atrybuty źródeł (`src`, `srcset`, `poster`, `href`, `data`).

- Kontrola CSS wybiera z zamkniętej listy rozszerzeń. Nie obejmuje m.in. `webp`, `avif` i `webm`. Kontrola HTML szuka też jedynie `script[src]` i `link[href]`, więc brakujący `img[src]` lub `video[src]` może przejść po uruchomieniu `--strict`. To inny przypadek niż wcześniejszy #388 dotyczący spacji przy znaku równości.
- Uruchomienie rzeczywistego narzędzia `--strict` na stronie z nieistniejącymi obrazem WebP, filmem WebM i tłem AVIF zakończyło się kodem 0 i liczbą 0 przerwanych ładowań.
- Dla obsługiwanych atrybutów odczytywać cały adres i sprawdzać, czy jego lokalny cel istnieje. Dodać standardowe atrybuty źródeł mediów i przykłady z poprawną oraz brakującą grafiką WebP. [`tools/paths.mjs:29`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/paths.mjs#L29), [`tools/paths.mjs:50`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/paths.mjs#L50), [`tools/paths.mjs:74`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/paths.mjs#L74).

### P-39 · Doktor jakości · Raport zapisu zaniża liczbę części, które mogły nie zostać sprawdzone **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): po limicie zgłoszeń przebieg jest niepełny (`save/partial`) i nie zamyka wpisów historii.

- Limit zgłoszeń wewnątrz pętli przerywa tylko sprawdzanie wariantów danego pola. Kolejne pole wciąż wykona pierwszą próbę, po której pozostałe warianty mogą zostać pominięte. Podsumowanie podaje liczbę wszystkich wybranych części, bez informacji, które warianty zostały przerwane. Ten sam przebieg klasyfikuje scenę jako w pełni sprawdzoną na potrzeby historii, więc starszy błąd z pominiętego wariantu może przejść do „znikniętych”.
- Próba z trzema polami i czterema wariantami mogła wykonać 12 sprawdzeń. Wykonała 7, w tym 1 dla ostatniego pola. Wynik nie zawierał znacznika niepełności.
- Rejestrować wykonane pary pole–wariant. Po osiągnięciu limitu zgłoszeń zachować pokrycie prób albo oznaczyć przebieg jako częściowy i nie używać go do zamykania nieobecnych wpisów historii. [`tools/quality/saves.mjs:43`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/quality/saves.mjs#L43), [`tools/quality/saves.mjs:57`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/quality/saves.mjs#L57), [`tools/quality/browser.mjs:75`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/quality/browser.mjs#L75), [`tools/quality.mjs:130`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/quality.mjs#L130).

### P-40 · Doktor jakości · Klasyczny skrypt jest akceptowany, jeśli parsuje się jako moduł **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): sposób ładowania bierze się ze stron. Plik podłączony na dwa sposoby musi przejść oba.

- Typ wykonania jest wyznaczany z treści JavaScript. Dla źródła bez `import` i `export` pracownik najpierw próbuje parsować jako moduł i akceptuje sukces nawet wtedy, gdy plik jest w HTML podłączony przez klasyczne `<script src>`. Na przykład `await` na najwyższym poziomie jest wtedy poprawny dla analizatora, ale przeglądarka nie uruchomi klasycznego skryptu.
- Proces pracownika przyjął plik `await Promise.resolve();`. Ten sam plik przekazany do rzeczywistego parsera klasycznego `vm.Script` zgłosił `SyntaxError`.
- Wyznaczać tryb z faktycznego podłączenia. Plik wykorzystywany jako skrypt i moduł sprawdzić w obu trybach. Dodać próbkę klasycznego skryptu z top-level `await` i tej samej treści podłączonej jako moduł. [`tools/quality.mjs:47`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/quality.mjs#L47), [`tools/quality/syntax-worker.mjs:12`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/quality/syntax-worker.mjs#L12).

### P-41 · Scalanie siatek · Zmiana normalnych bez zmiany położenia nie trafia do scalonego obrazu **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): śledzone są wszystkie atrybuty i indeks geometrii, nie tylko położenia.

- Scalona siatka ma własną kopię normalnych, UV i kolorów. Odświeżanie śledzi tylko wersję atrybutu `position`. Kod, który zmienia istniejący bufor normalnych lub kolorów i oznacza go `needsUpdate`, aktualizuje oryginalną siatkę, ale ona pozostaje ukryta, a widoczny obiekt nadal ma stary bufor. Dotyczy atrybutów geometrii, niezależnie od wcześniejszych #285–#287 dotyczących reprezentacji, transformacji stycznych i morfów.
- Rzeczywisty moduł scalania zachował normalną X = 1 w proxy po zmianie bufora oryginału na wartość około 0,255.
- Śledzić wersje wszystkich kopiowanych buforów oraz indeksu. Przy zmianie czasowo rysować oryginał lub przeliczyć podmieniany atrybut. [`js/engine/merging.js:62`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/merging.js#L62), [`js/engine/merging.js:112`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/merging.js#L112), [`js/engine/merging.js:160`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/merging.js#L160).

### P-42 · Instancjonowanie · Zmiana widoczności pojedynczej siatki jest kasowana w następnej klatce **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): instancje chowają oryginał na osobnej warstwie, więc `visible` należy do modelu.

- Optymalizacja ukrywa oryginały przez `visible = false`. Aktualizacja ustawia `visible` od nowa i dla kopii sprawdza widoczność wyłącznie przodków. Kod zachowania może schować dziecko, ale jego kopia pozostanie w paczce. Kiedy to samo dziecko przejdzie na osobny materiał, optymalizacja z kolei wymusi jego widoczność.
- Rzeczywisty moduł pozostawił jedną kopię po ukryciu dziecka. Po podmianie materiału przywrócił widoczność ręcznie ukrytego oryginału.
- Oddzielić widoczność nadaną przez scenę od ukrycia oryginału na potrzeby renderowania. Dodać próbę jednej części ukrywanej, pokazywanej i zmieniającej materiał przy widocznym rodzicu. [`js/engine/instancing.js:20`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/instancing.js#L20), [`js/engine/instancing.js:50`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/instancing.js#L50), [`js/engine/instancing.js:60`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/instancing.js#L60).

### P-43 · Scalanie siatek · Proxy przenosi obiekty na domyślną warstwę renderowania **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): warstwa jest częścią klucza, sklejona siatka ją dostaje, a zmiana w czasie gry wyjmuje część.

- Kwalifikacja i klucz nie biorą pod uwagę maski warstw. Po połączeniu oryginały trafiają na warstwę 31, a proxy ma domyślną warstwę 0. Siatki przeznaczone dla osobnej kamery mogą pojawić się w kamerze głównej albo zniknąć z kamery, która miała je pokazywać. Nawet dwie siatki z identyczną niestandardową maską doświadczają tej zmiany.
- Dwie siatki na warstwie 4 (maska 16) utworzyły proxy z maską 1, czyli warstwą 0.
- Używać maski warstw jako części klucza i ustawiać ją na proxy. Śledzić zmianę maski w czasie działania albo kwalifikować wyłącznie warstwę domyślną. [`js/engine/merging.js:59`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/merging.js#L59), [`js/engine/merging.js:107`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/merging.js#L107), [`js/engine/merging.js:143`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/merging.js#L143).

### P-44 · Historia Doktora jakości · Dwa miejsca tego samego błędu w pliku zlewają się w jedno **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): historia pamięta liczbę takich samych miejsc i pokazuje jej zmianę (2 → 1).

- Klucz historii pomija numer wiersza i normalizuje liczby w komunikacie. Gdy w jednym pliku są dwa niezależne naruszenia z identycznym komunikatem, drugi wpis tylko zwiększa licznik tej samej pozycji. Naprawa jednego wystąpienia nie pojawia się w „znikniętych”, bo pozostałe wystąpienie utrzymuje wspólny wpis jako obecny. Sama suma znalezisk może się zgadzać, ale historia poszczególnych miejsc jest niepełna.
- Dwa zgłoszenia testowe, z wierszy 2 i 24, utworzyły pierwszy wpis o liczności 2. Po usunięciu jednego drugi nadal był obecny, a historia miała 0 wpisów zamkniętych.
- Nadawać stabilny identyfikator wystąpieniu z kontekstu kodu lub przekazywać go z reguły. Dla identycznych miejsc bez stabilnego rozróżnienia przechowywać przynajmniej liczbę aktywnych wystąpień i pokazywać jej zmianę. [`tools/quality/history.mjs:17`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/quality/history.mjs#L17), [`tools/quality/history.mjs:36`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/quality/history.mjs#L36), [`tools/quality/history.mjs:50`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/quality/history.mjs#L50).

### P-45 · Reguły sceny · Zagnieżdżona reguła zaczyna się po dalszych skutkach reguły, która ją uruchomiła **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): reguła wyzwolona skutkiem innej wykonuje się od razu i cała, dopiero potem idą dalsze skutki pierwszej; jedna kolejka, limit pętli zostaje.

- `drain()` wykonuje efekt, który może ponownie wywołać `fire()`. Wewnętrzny `drain(0)` przechodzi od początku całą kolejkę, również resztę sekwencji uruchamiającej. Przykład: reguła A ustawia `x=1`, następnie `x=2`. Reguła B uruchamiana przez `x==1` zdąży zostać zaliczona jako uruchomiona, zanim jej własne efekty zadziałają. Efekt B odczyta już `x=2`. Limit liczby uruchomień opisany w starszym #135 nie rozwiązuje tej kolejności.
- Rzeczywisty silnik reguł wyzwolił B dla `x==1`, lecz polecenie B odczytało już `x=2`.
- Dodać pojedynczego wykonawcę kolejki i jawnie ustalić kolejność, w jakiej mają działać wyzwalacze warunkowe i pozostałe skutki. Utrwalić ją testem z dwiema zmianami zmiennej. [`js/scene/rules.js:163`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/rules.js#L163), [`js/scene/rules.js:178`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/rules.js#L178), [`js/scene/rules.js:216`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/rules.js#L216).

### P-46 · Zapis gry · Wynik wskutek kolejności rekordów może przypisać chwytakowi inny przedmiot **[wysoki]**

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): zły wpis zostawia puste miejsce, numery się nie przesuwają.

- `itemsSave()` buduje indeksy referencji względem oryginalnej listy. `normalizeSave()` usuwa niepoprawne rekordy fizyki przez `filter()`, które przesuwa pozycje następnych wpisów. Wczytanie buduje mapę indeksów już z przesuniętej listy. Gdy zepsuty wpis występuje przed poprawnym, zapisane odwołanie chwytaka lub innego zachowania może wskazać trzeci przedmiot albo zostać pominięte, mimo że właściwy przedmiot został odtworzony.
- Próba rzeczywistej normalizacji usunęła niepoprawne A z `[A,B,C]`. Odwołanie `1`, które wskazywało B, pozostało bez zmian i wskazało C.
- Zachować oryginalne indeksy przez puste miejsca albo jawne pole. Alternatywnie używać trwałych identyfikatorów w nowej wersji formatu, a dla starszych danych przeliczać indeksy przy normalizacji. [`js/engine/game-save.js:18`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/game-save.js#L18), [`js/engine/game-save.js:31`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/game-save.js#L31), [`js/engine/game-save.js:84`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/game-save.js#L84), [`js/scene/save.js:72`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/save.js#L72).

### P-47 · Reguły sceny · Brak obiektu spełnia warunek „daleko” **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): odległość do obiektu, którego nie ma, jest nieznana: ani „blisko”, ani „daleko”.

- `dist()` zwraca nieskończoność, gdy nie można znaleźć pozycji jednej ze stron. Warunek `far` porównuje tę wartość ze zwykłym skończonym promieniem, więc obiekt usunięty ze sceny albo błędne odwołanie wystarcza do wyzwolenia reguły. Dla `near` ta sama sytuacja daje fałsz. Doktor wykrywa część brakujących odwołań przed startem, ale wykonawca może dostać scenę zmienioną od sprawdzenia.
- Rzeczywisty wykonawca wywołał regułę `far` w scenie testowej bez jakiegokolwiek obiektu.
- Rozróżnić brak pozycji od mierzalnej odległości. W zwykłym `far` wymagać dwóch istniejących pozycji. Jeżeli brak ma być osobnym wyzwalaczem, dopisać go jawnie. [`js/scene/rules.js:146`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/rules.js#L146), [`js/scene/rules.js:154`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/rules.js#L154), [`js/scene/rules.js:223`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/rules.js#L223).

### P-48 · Chemia · Zapis nazwany porzuca stojaki, stan palnika i wybrany pokaz **[wysoki]**

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): zapis nazwany zachowuje `racks`, `burner` i `demo`.

- Migawka zawiera `racks`, `burner` i `demo`. Zwykła sesja zapisuje całą migawkę. Przy zapisie nazwanym rejestr typu `chemistry` zachowuje jedynie `v`, `st`, `th` i `stir`. Wczytanie zasobu nie odbuduje stojaków i powiązań naczyń z gniazdami, przyjmie wyłączony palnik oraz nie przywróci zapisanego wyboru pokazu.
- Próba rzeczywistego `saveAsset()` i `getAsset()` zapisała i zwróciła tylko cztery pola `v`, `st`, `th`, `stir`.
- Zsynchronizować wykaz zachowywanych pól z formatem migawki. Przetestować pełny obieg przez zapis sesji, zapis nazwany i prefabrykat sceny. Próba może używać pustych naczyń. [`js/labs/chemistry/bench-save.js:27`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/bench-save.js#L27), [`js/labs/chemistry/bench-save.js:115`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/bench-save.js#L115), [`js/scene/assets.js:89`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/assets.js#L89), [`js/scene/assets.js:126`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/assets.js#L126).

### P-49 · Reguły sceny · Wadliwy wyzwalacz może zmienić się w regułę wykonywaną przy starcie **[wysoki]**

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): reguła wyłączona i oznaczona `bad`, lekarz: `rule-unreadable`, API zwraca błąd.

- Normalizacja używa `{ start: true }` zarówno przy braku wyzwalacza, jak i dla jawnie podanego, którego nie można odczytać. Literówka w nazwie pola lub niepoprawne `every: 0` może więc zamienić planowane zachowanie okresowe w jednorazowe działanie przy otwarciu sceny. Doktor widzi już znormalizowane `start` i nie ma informacji o pierwotnej pomyłce.
- Rzeczywista normalizacja zamieniła `every: 0` na `start: true`, a wykonawca wykonał skutek przy starcie.
- Rozróżnić brak pola od błędnej wartości. Dla jawnie niepoprawnego wyzwalacza zgłosić błąd lub wyłączyć regułę z opisem. Utrzymać dotychczasowe domyślne zachowanie dla starych reguł bez pola `when`, jeśli należy do formatu. [`js/scene/rules.js:40`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/rules.js#L40), [`js/scene/rules.js:76`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/rules.js#L76), [`js/scene/rules.js:233`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/rules.js#L233).

### P-50 · Plac budowy · Zmiana narzędzia podczas gestu może skierować ruch do nieobsługiwanej szczotki **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): zmiana narzędzia kończy rozpoczęte pociągnięcie.

- Gest tynkowania zapisuje tylko czas ostatniego ruchu. Kolejny ruch odczytuje bieżące narzędzie, także wtedy, gdy aktywowano cegłę lub usuwanie przez akcję sceny. `pointer('move')` przekazuje identyfikator takiego narzędzia do `site.tool()`. Stan gestu nie jest zamykany podczas zmiany narzędzia, a interfejs przestaje odpowiadać temu, co rozpoczęło się przy wciśnięciu.
- W próbie z podstawioną funkcją narzędzia `pointer('down')` przekazał `apply`, a ruch w tym samym geście po zmianie wyboru przekazał `brick`.
- Zapamiętać narzędzie w stanie rozpoczętego gestu albo zakończyć poprzedni gest przy zmianie wyboru. Użyć wspólnej ścieżki czyszczenia dla odrzuconego trafienia i zmiany narzędzia. [`js/scene/building.js:80`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/building.js#L80), [`js/scene/building.js:93`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/building.js#L93), [`js/behaviors/land/building/site.js:91`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/building/site.js#L91).

### P-51 · Pogoda sceny · Przewinięcie ponad dobę desynchronizuje zegar i rzeczywiste parametry cyklu **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): długie przejście pogody idzie w krokach po dobie.

- `createSceneWeather.advance(s)` dodaje całe `s` do czasu używanego w zapisie i do dat wymuszeń, a następnie woła `cycle.step(s)` raz. Cykl ogranicza pojedynczy krok do 86 400 s. Odtworzenie zapisu, w którym od początku lub od poprzedniego wymuszenia minęło więcej niż doba, może podać poprawny licznik i pogodę z wcześniejszej pory. To ścieżka cyklu pogody, odrębna od wcześniej opisanego cyklonu #421.
- Próba z rzeczywistym cyklem i zestawem pogód z projektu dała licznik 172 800 s w obu wariantach. Pojedyncze wywołanie zakończyło się pogodą `rain`, dwa wywołania po 86 400 s pogodą `broken`.
- Dzielić przewijanie na kroki zgodne z limitem cyklu albo udostępnić zmianę absolutnego czasu. Porównać dwie doby w jednym wywołaniu z dwiema operacjami po dobie, z tym samym ziarnem. [`js/scene/weather.js:24`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/weather.js#L24), [`js/scene/weather.js:57`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/weather.js#L57), [`js/envs/sky/weather-cycle.js:116`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/envs/sky/weather-cycle.js#L116).

### P-52 · Reguły sceny · Nazwa innego obiektu może przesłonić dokładny identyfikator **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): najpierw dokładne id na całej liście, dopiero potem nazwa.

- Rozpoznawanie odniesienia używa pojedynczego `find()` z warunkiem „ID albo nazwa”. Gdy wcześniejszy obiekt ma nazwę równą identyfikatorowi późniejszego, dopasowanie kończy się na pierwszym. Ten sam zapis może wyzwolić regułę po przestawieniu kolejności obiektów w scenie, chociaż wskazane ID się nie zmieniło.
- W próbie odbiorca o nazwie `target` uruchomił regułę. Odbiorca o dokładnym ID `target` jej nie uruchomił.
- Najpierw szukać ścisłego ID w całej liście, a nazwę traktować jako drugi sposób wyszukania. Zastosować taką samą kolejność w Doktorze sceny i wykonawcy. [`js/scene/rules.js:97`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/rules.js#L97), [`js/scene/rules.js:146`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/rules.js#L146), [`js/scene/rules.js:238`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/rules.js#L238).

### P-53 · Edytor sceny · Spóźnione ładowanie może przywrócić anulowane ustawianie modułu **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): wybór modułu ma numer: inna scena, inne środowisko, ▶ Graj albo następny wybór unieważnia czekający.

- `actions.place()` zapamiętuje prefabrykat i czeka na `loadSpace()`. Po zakończeniu bezwarunkowo uruchamia hologram. W trakcie oczekiwania użytkownik może przejść do innej sceny lub rozpocząć grę. Nie ma jeszcze aktywnego hologramu, który normalne sprzątanie mogłoby zatrzymać. Gdy import się zakończy, żądanie z poprzedniej sceny zostaje zastosowane do bieżącego edytora.
- Próba procedury edytora rozpoczęła import w scenie A, zmieniła scenę na B, a po rozwiązaniu importu zarejestrowała start hologramu w B.
- Identyfikować wybór przed importem i unieważniać go przy zmianie sceny oraz trybu. Przed startem hologramu sprawdzić, czy żądanie nadal jest aktualne i czy typ środowiska pozwala stawiać moduł. [`editor/js/main.js:62`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/editor/js/main.js#L62), [`editor/js/main.js:124`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/editor/js/main.js#L124), [`editor/js/world/placer.js:95`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/editor/js/world/placer.js#L95).

### P-54 · Zapis gry · Niepoprawny cel kamery może zostać zastąpiony pozycją samej kamery **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): kamera wraca z zapisu tylko wtedy, gdy oba punkty są poprawne i różne.

- Normalizacja akceptuje kamerę wtedy, gdy jest poprawne położenie. Gdy cel jest niepoprawny, wpisuje położenie jako cel, więc `applySave()` ustawia oba punkty jednakowo. Komentarz w normalizatorze określa inne zachowanie dla nieprawidłowej kamery. Zerowy wektor kierunku przechodzi następnie do orbity i może dać nieużyteczne ustawienie po odtworzeniu.
- W próbie rzeczywisty normalizator dostał poprawną pozycję `[1,2,3]` i niepoprawny cel `[0]`. Oba wyjściowe punkty miały współrzędne `[1,2,3]`.
- Zachować domyślną pozycję i cel kamery, gdy brakuje któregokolwiek poprawnego punktu albo odległość między nimi jest zerowa. Weryfikować również przy aktualizacji dynamiki odtwarzania. [`js/scene/save.js:55`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/save.js#L55), [`js/engine/game-save.js:108`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/game-save.js#L108).

### P-55 · Silnik świata · Koszt instancji nie uwzględnia różnych materiałów kopii tego samego prefabrykatu **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): wywołania rysowania liczą się raz na parę geometria i materiał, a części z własnym materiałem osobno.

- Doktor dostaje koszt rysowania wyłącznie od pierwszego obiektu danego prefabrykatu. Faktyczne paczki tworzone są według pary geometria–materiał. Jeśli dwie kopie prefabrykatu używają innych materiałów gniazd albo własne zachowania zmieniły część materiałów, świat może rysować więcej paczek. Statystyka budżetu przyjmuje zero dodatkowych wywołań dla każdej kolejnej kopii.
- Dwie kopie tego samego prefabrykatu z różnymi materiałami utworzyły dwie rzeczywiste paczki, a funkcja kosztu zwróciła łącznie jedno wywołanie.
- Dla kosztu szacowanego liczyć unikatowe pary wśród badanych modeli. Dla kosztu rzeczywistej klatki korzystać z aktywnych paczek oraz siatek rysowanych samodzielnie. [`js/engine/world.js:73`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/world.js#L73), [`js/engine/world.js:385`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/world.js#L385), [`js/engine/instancing.js:18`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/instancing.js#L18), [`js/engine/instancing.js:60`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/instancing.js#L60).

### P-56 · Edytor sceny · Próba na sucho ocenia zmienione obiekty na podstawie ich starych modeli **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): pomiary modelu liczą się tylko wtedy, gdy zbudowano go z tych samych danych; `not-built` wymienia obiekty bez pomiaru.

- `dry` poprawnie nie buduje modeli. Gdy środowisko się nie zmieniło, paczka nadal wywołuje Doktora na tymczasowej scenie. Obrysy i koszty Doktora pochodzą z aktywnego świata: dla nowego obiektu model jeszcze nie istnieje, a dla podmiany zasobu pod tym samym ID i prefabrykatem świat zwraca dotychczasowy obrys i koszt. Wynik może więc pominąć kolizję nowego obiektu albo ocenić poprzedni model pod nową konfiguracją.
- Izolowana próba rzeczywistej funkcji obrysu zwróciła obrys poprzedniego modelu dla tego samego ID i prefabrykatu z nowym zasobem. Dla nowego ID zwróciła brak obrysu.
- Przy próbie raportować, dla których zmienionych obiektów brak aktualnego pomiaru, albo liczyć obrysy i koszty z osobnej sceny pomiarowej. Przed skorzystaniem z pomiaru porównać klucz budowy, który uwzględnia zasób i materiały. [`js/scene/api.js:438`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/api.js#L438), [`editor/js/main.js:95`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/editor/js/main.js#L95), [`js/engine/world.js:165`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/world.js#L165), [`js/engine/world.js:379`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/world.js#L379).

### P-57 · Zapis gry · Zmiana nazwy sceny z własnym UID ukrywa jej dotychczasowe sloty **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): klucz zapisów opiera się na samym `uid`; zapisy pod starym `nazwa~uid` nadal się wczytują.

- Klucz magazynu zawiera i wygładzoną nazwę, i UID. Zmiana nazwy zmienia więc prefiks w `localStorage`, choć UID pozostaje ten sam. Gra szuka zapisów w nowym prefiksie, a stare pozostają pod poprzednim. Wprowadzenie UID rozdziela sceny o identycznych nazwach, ale obecna funkcja nie daje tej samej scenie trwałego klucza po zmianie nazwy.
- Rzeczywisty magazyn w próbie zawierał jeden slot pod kluczem `old~abc123`. Po zmianie nazwy przy tym samym UID lista pod `new~abc123` była pusta.
- Przy obecnym UID oprzeć klucz na UID i odczytać stare warianty prefiksu w próbie migracji. Zachować ścieżkę opartą na nazwie dla scen bez UID. [`js/scene/save.js:38`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/save.js#L38), [`js/scene/save.js:88`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/save.js#L88), [`js/engine/play.js:101`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/play.js#L101).

### P-58 · Silnik gry · Start w trakcie przygotowywania sceny uruchamia poprzedni zestaw zachowań **[wysoki]**

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): `start()` w trakcie wczytywania czeka na nową scenę.

- `game.load()` zatrzymuje grę przed oczekiwaniem na moduły kosmosu. W czasie oczekiwania publiczne `game.start()` nadal uruchamia grę na poprzedniej scenie. Po rozwiązaniu importu `load()` zmienia dane i modele, bez ponownego stopu lub przebudowy zachowań. `createPlay` może nadal trzymać zachowania poprzednich obiektów razem z referencjami do odłączonych modeli.
- Izolowana próba wykonała rzeczywisty kod `load()` ze wstrzymanym importem. Po uruchomieniu gry w międzyczasie podmiana zakończyła się z modelem świata B i zachowaniami A.
- Zablokować lub odroczyć start na czas aktualnego otwarcia. Przed podmianą sceny domknąć wszystkie zachowania uruchomione od początku ładowania. Przetestować opóźniony import, wywołanie `start()` i dokończenie podmiany. [`js/engine/game.js:52`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/game.js#L52), [`js/engine/game.js:73`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/game.js#L73), [`js/engine/play.js:272`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/play.js#L272), [`js/engine/play.js:308`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/play.js#L308).

### P-59 · Reguły sceny · Odłożony checkpoint może po wznowieniu zapisać inną sesję **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): odłożony zapis, wczytanie i przejście do następnej sceny należą do swojej rozgrywki; po zatrzymaniu albo nowym starcie przepadają.

- Zapis reguły jest odłożony do następnego zadania przez `later()`. Ochrona obejmuje usunięcie gry, lecz zwykłe `stop()` i ponowny start nie unieważniają odłożonego wywołania. Jeśli oba nastąpią przed callbackiem, zapis automatyczny może zawierać stan nowej sesji i etykietę z poprzedniej. Ten sam brak ochrony dotyczy opóźnionego przejścia `next` przy podmianie sceny na tym samym obiekcie gry. Wcześniejszy #242 dotyczący samego `dispose()` ma zabezpieczenie.
- Próba procedur `later()` i `onSave()` zachowała callback sesji A, a po zastąpieniu jej sesją B zapisała stan B z etykietą A.
- Do odłożonych działań przypisać generację sesji lub sceny. Unieważniać ją przy zatrzymaniu, rozpoczęciu kolejnej sesji i podmianie świata. Reguła checkpointu może też przechwycić dokładną migawkę w chwili zdarzenia. [`js/engine/play.js:66`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/play.js#L66), [`js/engine/play.js:141`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/play.js#L141), [`js/engine/play.js:348`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/play.js#L348).

## Ponowna kontrola wcześniejszych zgłoszeń chemii

Te wpisy mają już numery w `AI_COLLABORATION.md` i nie wchodzą do numeracji powyżej.

| Wpis | Stan w badanej wersji |
| --- | --- |
| #439 i #440 | Nadal widoczne w kodzie. Import czyści stół przed odtworzeniem i ignoruje jego wynik. Sprawdzenie katalogów w odczycie nadal korzysta z dostępu przez nawiasy zamiast z własnych kluczy. [`js/labs/chemistry/bench-save.js:121`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/bench-save.js#L121), [`js/scene/chemistry.js:78`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/chemistry.js#L78) |
| #441 | Nadal widoczne odłączanie naczyń bez ogólnego zwolnienia zasobów. Istnieje osobne zwalnianie chłodnicy podczas zwykłego usuwania. [`js/labs/chemistry/chemistry.js:200`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/chemistry.js#L200), [`js/labs/chemistry/bench-save.js:63`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/bench-save.js#L63), [`js/labs/chemistry/apparatus.js:55`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/apparatus.js#L55) |
| #442 | Nadal brak wyjścia z fazy przelewania do pełnego zwykłego naczynia, gdy przepływ jest zerowy i nie osiągnięto żądanej ilości. [`js/labs/chemistry/pouring.js:55`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/pouring.js#L55) |
| #443 i #445 | Kurek nadal zapisuje wartość logiczną, a ostatni krok `wait()` ma pełną długość. [`js/labs/chemistry/api.js:53`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/api.js#L53), [`js/labs/chemistry/api.js:75`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/api.js#L75), [`js/scene/chemistry.js:88`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/chemistry.js#L88) |
| #444 i #446 | Wczytanie i wybór pokazu nadal nie czyszczą ukończonych kroków. `ChemApi.clear()` nadal omija warunek `busy()` z przycisku. [`js/labs/chemistry/bench-save.js:59`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/bench-save.js#L59), [`js/labs/chemistry/bench-save.js:73`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/bench-save.js#L73), [`js/labs/chemistry/api.js:77`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/api.js#L77) |
| #447 | API nadal może zapisać wysokość uchwytu przed odrzuceniem obrotu. [`js/labs/chemistry/api.js:67`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/api.js#L67) |
| #448 | Katalog podglądu zawiera chłodnicę. Osobny rejestr Doktora nie zawiera kompletnego stanowiska `chem/setup`, więc kontrola złożenia nadal wymaga oddzielnej próby. [`js/labs/chem-models/catalog.js:118`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chem-models/catalog.js#L118), [`tools/doctor/sources/chem.js:21`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/tools/doctor/sources/chem.js#L21), [`js/scene/prefabs.js:288`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/prefabs.js#L288) |
| #449 | Limity liczby naczyń, statywów i uchwytów nadal są w odczycie, a zapis nazwany przekazuje migawkę bez walidacji tych limitów. [`js/scene/chemistry.js:77`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/chemistry.js#L77), [`js/labs/chemistry/bench-save.js:115`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/chemistry/bench-save.js#L115) |

## Stan wcześniejszych zgłoszeń dotyczących starszych przeniesień

| Wpis w pliku współpracy | Sprawdzenie w badanym commicie |
| --- | --- |
| #189, #215 | `dispose()` kończy worker zniszczeń. `clear()` opróżnia kolejkę odsłaniania. [`js/behaviors/land/destruct/world.js:245`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/destruct/world.js#L245), [`js/behaviors/land/destruct/world.js:261`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/destruct/world.js#L261), [`js/behaviors/land/destruct/physics-link.js:47`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/destruct/physics-link.js#L47) |
| #314, #315 | Scena przekazuje skalę i położenie pionowe budynku do fizyki zniszczeń. [`js/scene/destruct.js:21`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/destruct.js#L21), [`js/scene/destruct.js:42`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/destruct.js#L42) |
| #331 | Powtórnie odtworzone. Przy stanie przed wczytaniem „podwozie schowane, klapy wysunięte” reset sterowania dawał odwrotny stan. Zapis zachowania nadal pomija oba przełączniki. [`js/engine/input.js:28`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/input.js#L28), [`js/engine/play.js:199`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/play.js#L199), [`js/scene/behaviors.js:139`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/scene/behaviors.js#L139) |
| #334 | Powtórnie odtworzone w czytniku strony gry. Plik B, wybrany jako drugi, otworzył się pierwszy, po nim otworzył się starszy A. [`js/engine/play-page.js:47`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/play-page.js#L47), [`js/engine/play-page.js:68`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/engine/play-page.js#L68) |
| #357 | Równoległe żądania Miasta nadal korzystają z globalnego opisu i błędu. [`js/labs/city/city.js:55`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/city/city.js#L55), [`js/labs/city/city.js:349`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/city/city.js#L349) |
| #358, #359 | Przebudowa Ulic nadal zwalnia tylko geometrię. Walidacja liczby pasów nadal przyjmuje ułamek. Odrębny wcześniejszy problem z płytami chodnikowymi w polu jezdni ma już filtr w `CHOICES.road`. [`js/labs/streets/streets.js:28`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/streets/streets.js#L28), [`js/labs/streets/streets.js:65`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/streets/streets.js#L65) |
| #360, #361 | Wejście do Deformacji nadal kontynuuje po `await` bez sprawdzenia aktualności. Ręczne `run()` nadal dzieli krok z pętlą klatek. [`js/labs/items/deform/deform.js:135`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/items/deform/deform.js#L135), [`js/labs/items/deform/deform.js:141`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/labs/items/deform/deform.js#L141) |
| #395 | Feed wideo nadal zeruje akumulator po pokazaniu klatki. Przy 60 Hz deklarowane 25 kl./s wypada w praktyce co trzy klatki, czyli około 20 kl./s. [`js/render/video/feed.js:23`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/render/video/feed.js#L23) |
| #398 | Drobny gruz nadal pozostaje przy zwykłym `clear()`. Końcowe `dispose()` usuwa jego siatkę. [`js/behaviors/land/destruct/world.js:245`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/destruct/world.js#L245), [`js/behaviors/land/destruct/world.js:261`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/behaviors/land/destruct/world.js#L261) |

## Zakres dotychczasowych kontroli

| Pozycja planu migracji | Sprawdzona ścieżka |
| --- | --- |
| 1 · Zmiany wspólne | Trąba: przekazanie wysokości podstawy do lejka i obliczeń wiatru. SfxKit: rejestr piły i wywołanie `loopInto` z dźwięku filmu. VoiceKit, Doktor modeli i AtomKit: P-11, P-13, P-14. [`js/envs/sky/tornado.js:145`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/envs/sky/tornado.js#L145), [`js/audio/sfx/sfxkit.js:436`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/audio/sfx/sfxkit.js#L436), [`js/render/film/sound.js:24`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0bad67e3affd2630d1ac61b82ec551888ef65b6b/js/render/film/sound.js#L24) |
| 2 i 3 · Strandbeest oraz Pascaline | Zachowania scen, umieszczenie przez silnik, symulacja i sterowanie. P-07, P-15. |
| 4–6 · Chemia | Integracja stanowiska i API, ponowna kontrola #439–449, stawianie sprzętu w grze, cykl życia modeli w podglądzie. P-09, P-10. |
| 7 · Cięcie kamienia | Restart stanu i instancji graficznych. P-08. |
| 8 · Mowa | Wybór źródła, przekazanie planu ruchu ust, mikser i nagranie. P-11. |
| 9 · Kamera, studio i player | Eksport MP4, edycja podczas eksportu, wybór projektu i jego audio. P-04–P-06, P-34–P-35. |
| 10 · Biologia i genetyka | Budowa siatki, wybór gałęzi, Worker, cykl życia i obsługa błędu. P-01–P-03, P-12. |
| Starsze przeniesienia · Ulice, Miasto, DestructKit | Ustawienia API, inicjalizacja modeli, wyjście z trybu, dokładność kroku i poprawność odtwarzania. P-16–P-18, P-23, P-26, P-30–P-31. |
| Starsze przeniesienia · Minerały, budownictwo, mechanika i DeformKit | Kolejność budowy i ruchu kamery, zapis muru, trwałość wykończenia, odtwarzanie radia, odwołania warsztatu i kolejka workera. P-21–P-22, P-24–P-25, P-27–P-28. |
| Dalsza kontrola chemii | Przenoszenie pustych probówek i zapis położenia wyposażenia wyjętego z szafki. P-29, P-33. |
| Narzędzie migracji | Kopia binarna, normalizacja końców linii i błąd procesu łączenia. P-19–P-20, P-32. |

- Zakres kontroli automatycznej obejmuje wszystkie 223 obecne ścieżki JavaScript i HTML z listy baz w `tools/poligon/copies.json` oraz pliki powiązane. W kodzie JavaScript sprawdzono składnię i względne importy. Na 16 stronach HTML sprawdzono 233 rozpoznanych lokalnych odwołań i statyczne identyfikatory elementów. Wszystkie cele istnieją, a identyfikatory w obrębie każdej strony są unikalne. Wcześniejsze wpisy chemii mają zachowane numery.
- W pobranych 299 modułach `node --check` nie zgłosił błędów składni. Wszystkie 1215 wykryte statyczne odwołania względne wskazują istniejące pliki w drzewie badanego commita. Kontrola ścieżek nie obejmuje celów wyliczanych dynamicznie.
- GrowKit sprawdzony w Chromium. Pozostałe oznaczone przypadki uruchomiono jako małe próby rzeczywistych funkcji albo konstruktorów. Tam, gdzie inne części systemu były zastępowane na potrzeby reprodukcji, podano to przy ustaleniu. Brak pełnych prób interfejsu wszystkich stron, rzeczywistego kodowania MP4 i prób na fizycznym ekranie dotykowym.
- Audyt zapisano w osobnym pliku lokalnym.

## Audyt aktualizacji 0.191.0

Ustalenia od P-60 dotyczą [commita `42e4dca`](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/42e4dca63de3263f21cc3df0e43133b89c7243cd), który połączył fizykę przedmiotów i gruzu.

### P-60 · Zniszczenia · Ściany używają promienia przedmiotu sprzed zgniecenia **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): promień i masa liczone przy każdym sprawdzeniu.

- **Kod**  [Promień zastępczej bryły w `world.js:229`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L229-L234), [zmiana półwymiarów w `items.js:509`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/items.js#L509-L512), [test i obszar uderzenia w `impacts.js:90`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/impacts.js#L90-L102).
- **Przyczyna i skutek**  Świat zniszczeń raz zapisuje promień obiektu powyżej 7 m/s w `WeakMap`. Prasa może potem zmniejszyć półwymiary tego samego obiektu. Przy kolejnym rzucie kontakt ze ścianą i zasięg uszkodzeń nadal wynikają z dawnych wymiarów.
- **Potwierdzenie w Node.js**  Po pierwszym zarejestrowaniu pocisku o półwymiarach 0,5 m zmniejszenie ich do 0,1 m nadal dawało odbicie przy środku 0,4 m od osi ściany. Świeży pocisk o półwymiarach 0,1 m i tej samej prędkości przeszedł bez zmiany kierunku.
- **Propozycja**  Zachować licznik przerwy między uderzeniami i odświeżać promień z bieżącego kształtu przed każdym testem. Sprawdzić drogę obiektu o tej samej tożsamości przed i po zgnieceniu.

### P-61 · Zniszczenia · Kontakt szybkiej bryły ze ścianą zależy od odstępu między klatkami **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): liczy się odcinek drogi z całej klatki i najwcześniejszy styk; ten sam ubytek wytrzymałości przy 15, 30, 60, 120 i 240 kl./s.

- **Kod**  [Kolejność fizyki i zniszczeń w `play.js:407`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/engine/play.js#L407-L408), [stałe podkroki w `items.js:523`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/items.js#L523-L526), [pętla kontaktów w `world.js:220`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L220-L234), [test punktu końcowego w `impacts.js:90`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/impacts.js#L90-L97).
- **Przyczyna i skutek**  Świat brył liczy podkroki, ale wykrywanie uderzenia w stojącą część budynku odbywa się dopiero po wszystkich podkrokach i sprawdza aktualny środek. Szybki przedmiot może przejść przez cienką ścianę pomiędzy próbkami bez odbicia i bez uszkodzenia. Dotyczy też gruzu. Standalone ma tę samą kolejność wewnątrz `world.update()`.
- **Potwierdzenie w Node.js**  Pocisk lecący z prędkością 36 m/s przez ścianę 0,1 m przy 30 kl./s przeleciał przez nią i pozostawił 1000 HP. Przy 120 kl./s odbił się i ściana zachowała około 969 HP. W obu wariantach podkrok fizyki miał długość 1/240 s.
- **Propozycja**  Wykrywać przecięcie odcinka od poprzedniego położenia do następnego z częścią budynku powiększoną o bryłę pocisku. Użyć najwcześniejszego kontaktu do obliczenia uszkodzeń i odbicia. Porównać wynik przy kilku częstotliwościach klatek.

### P-62 · Zniszczenia · Pochłonięta część budynku wraca po wczytaniu gry **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): część zabrana w całości dostaje stan `gone`, a jej objętość wchodzi do zniszczenia dokładnie raz.

- **Kod**  [Pochłonięcie w `tornado-player.js:67`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/tornado-player.js#L67-L70), [usunięcie fizyki i siatki w `world.js:196`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L196-L203), [utworzenie bryły dla stanu `falling` podczas odczytu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L318-L336).
- **Przyczyna i skutek**  Tornado zjada całą spadającą część. Usunięcie bryły nie zmienia logicznego stanu części z `falling` i nie zalicza jej objętości do zniszczeń. Zapis zachowuje stan `falling`, choć nie ma już ruchomego obiektu. Wczytanie tworzy go od nowa i zostawia przyrost rozmiaru tornada.
- **Potwierdzenie w Node.js**  Po rzeczywistym kroku tornada licznik zjedzonych obiektów wyniósł 1, liczba brył 0, a procent zniszczeń 0. Zapis zawierał `falling` i pustą listę brył. Odczyt zwrócił `true` i ponownie utworzył bryłę.
- **Propozycja**  Oddzielić usunięcie fizycznej bryły od logicznego zakończenia istnienia części. Pochłonięcie, usunięcie przez maszynę i rozbicie powinny aktualizować część oraz objętość zniszczeń dokładnie raz. Sprawdzić zapis przed i po pochłonięciu.

### P-63 · Złomowisko · Odłamek w komorze prasy może zatrzymać pętlę gry **[wysoki]**

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): bryła spoza złomowiska jest przeszkodą: tłok staje i cofa się.

- **Kod**  [Gruz dodawany do wspólnego świata w `world.js:66`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L66-L69), [dobór zawartości komory i parametrów prasowania w `crusher.js`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/machines/crusher.js#L74-L86), [odczyt parametrów bez sprawdzenia rodzaju](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/machines/crusher.js#L123-L138), [mapa modeli przedmiotów w `junk-items.js:16`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/junk-items.js#L16-L22).
- **Przyczyna i skutek**  Prasa pobiera bryły bez względu na ich pochodzenie. Gdy szczelina jest mniejsza niż zawartość wybranej kolumny, szuka parametrów zgniatania także dla `frag` lub `part`. Tych rodzajów nie ma w mapie modeli złomowiska. Odczyt `mods[kind].info` rzuca wyjątek w kroku fizyki.
- **Potwierdzenie w Node.js**  Rzeczywista klasa prasy wywołana podczas podkroku ze spadającą szklaną częścią zwróciła `TypeError: Cannot read properties of undefined (reading 'info')`. Próba kontrolna z puszką w tej samej komorze zgniotła ją bez wyjątku. Minimalny zestaw modeli testowych korzystał z tego samego odczytu co JunkKit.
- **Propozycja**  Obsłużyć nieznany dla złomowiska typ jako przeszkodę o określonej reakcji mechanicznej. Prasa powinna bezpiecznie przerwać docisk albo przekazać naprężenie do DestructKit, zależnie od właściwości materiału. Sprawdzić scenę z gruzem oraz ze zwykłą puszką w tej samej komorze.

### P-64 · Fizyka przedmiotów · Wymieniona puszka jeszcze zderza się w tym samym podkroku **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): maszyny i pojazdy liczą się na początku podkroku, przed ustaleniem listy brył: usunięta nie bierze już udziału w kroku, a nowa liczy się od razu.

- **Kod**  [Lista aktywnych brył powstaje przed wywołaniem maszyn w `items.js:385`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/items.js#L385-L405), [podkrok nadal używa tej listy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/items.js#L419-L445), [wymiana modelu podczas kroku prasy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/machines/crusher.js#L139-L149), [usunięcie starej i dodanie nowej bryły](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/junk-items.js#L37-L43).
- **Przyczyna i skutek**  Maszyna wywoływana przez `W.hook()` może zastąpić całą puszkę modelem zgniecionej. Bieżący podkrok zachowuje usuniętą bryłę na liście kontaktów i pomija nową. Sąsiedni przedmiot może jeszcze dostać impuls od starej geometrii.
- **Potwierdzenie w Node.js**  Callback podkroku usunął kostkę jadącą z prędkością 5 m/s i dodał nową bryłę poza zasięgiem. Sąsiednia kostka mimo to dostała prędkość 3,18 m/s. Nowa bryła zachowała zerową prędkość pionową w tym podkroku.
- **Propozycja**  Uruchamiać funkcje maszyn przed ustaleniem składu aktywnych brył i budową indeksu przestrzennego. Sprawdzić wymianę puszki w chwili kontaktu z sąsiadem oraz zachowanie położenia między kolejnymi podkrokami.

### P-65 · Zapis gry · Poprawny format odłamka może przejść walidację, a potem przerwać odczyt **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): wielokąty sprawdzane warunkami otoczki (do 32 wierzchołków, niezerowe pole) przed pierwszą zmianą świata, także kawałki pękniętych ścian; okruchy cieńsze niż dokładność zapisu nie są zapisywane.

- **Kod**  [Kontrola zapisu i rozpoczęcie odtwarzania w `world.js:303`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L303-L339), [dwie warstwy narożników w `extrude.js:39`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/models/houses/extrude.js#L39-L44), [limit otoczki w `convex.js:13`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/convex.js#L13-L18).
- **Przyczyna i skutek**  Walidator przyjmuje wielokąt odłamka mający do 256 wierzchołków. Ekstruzja tworzy po dwa narożniki na wierzchołek. Nowa otoczka przyjmuje najwyżej 64 punkty. Odczyt zapisu zawierającego większy odłamek może najpierw zmienić wytrzymałość i stan części, a następnie rzucić wyjątek. To konkretny przypadek w warstwie geometrii po zmianie z 0.191.0, uzupełniający #145.
- **Potwierdzenie w Node.js**  Przed odtwarzaniem użyto części z wytrzymałością 6,24 HP. Zapis zawierający poprawne wektory i wielokąt o 33 wierzchołkach spowodował wyjątek `convexFromPoints: at most 64 points`. Wytrzymałość części była już zaktualizowana do 3,12 HP.
- **Propozycja**  Sprawdzać zgodność wielokątów z konstruktorem geometrii przed pierwszą zmianą świata. Dla starszych zapisów zdecydować, czy przyjmować je po bezpiecznej redukcji otoczki, czy odrzucać z czytelnym powodem. Sprawdzić również układy o zerowym polu.

### P-66 · Tornado · Zgnieciony przedmiot nadal liczy się jako duży **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): wymiary przedmiotu odczytywane na bieżąco, także niesionego.

- **Kod**  [Zapamiętywanie wymiarów i objętości w `tornado-player.js:35`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/tornado-player.js#L30-L45), [rozpoznanie i użycie metadanych w kroku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/tornado-player.js#L96-L106), [fizyczne skalowanie w `items.js:509`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/items.js#L509-L512).
- **Przyczyna i skutek**  Pierwsze rozpoznanie bryły odkłada jej rozmiar, promień i objętość w `WeakMap`. Zmiana skali tej samej bryły nie odświeża danych. Mały zgnieciony przedmiot może pozostać za duży do pochłonięcia. Po ewentualnym pochłonięciu przyrost objętości tornada także pochodziłby z dawnych wymiarów. P-60 dotyczy osobnego cache w zniszczeniach.
- **Potwierdzenie w Node.js**  Małe tornado niosło przedmiot o rozmiarze 2 m. Po zmianie rozmiaru do 0,1 m nadal go niosło. Świeża bryła o identycznej masie i rozmiarze 0,1 m trafiała od razu do animacji pochłaniania.
- **Propozycja**  Zachować metadane animacji i odświeżać wielkości zależne od bryły po zmianie fizycznych wymiarów. Sprawdzić ponowny kontakt po zwolnieniu przedmiotu i zmianę progów dla obiektu już trzymanego.

### P-67 · Zapis gry · Wyrwane drzewo ponownie stoi po wczytaniu **[udokumentowane ograniczenie]**

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): na życzenie właściciela: zapis trąby gracza pamięta wyrwane drzewa (niesione, zjadane, leżące i lecące) z położeniem i prędkością, a drzewa zjedzone i zgubione zostają zjedzone.

- **Kod**  [Odłączenie drzewa i utworzenie bryły w `tornado-player.js:73`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/tornado-player.js#L73-L82), [zapis tylko zjedzonych drzew](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/tornado-player.js#L170-L186), [zapis tylko brył części i odłamków w DestructKit](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L292-L299).
- **Przyczyna i skutek**  Wyrwanie usuwa drzewo z listy stojących i tworzy ruchomą bryłę. Gra zapisuje identyfikatory drzew całkowicie pochłoniętych, a DestructKit pomija bryły drzew. Po wczytaniu wyrwane niewchłonięte drzewo wraca na miejsce w scenie i traci prędkość oraz relację z tornadem. Jest to aktualnie opisane ograniczenie zapisu, potwierdzone w działaniu. [Kontrakt zapisu tornada](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/docs/scene/save.md#L65).
- **Potwierdzenie w Node.js**  Przed zapisem drzewo było wyrwane, a jedna bryła krążyła wokół tornada. Po odtworzeniu drzewo miało stan stojący, a wir i świat zniszczeń nie zawierały jego bryły.
- **Propozycja**  Zapisać stan drzewa przy stabilnym identyfikatorze obiektu sceny. Odtworzyć pozycję, orientację i prędkość albo przywrócić uchwyt wiru zgodnie z kontraktem zapisu. Sprawdzić osobno drzewo stojące, spadające, niesione i zjedzone.

### P-68 · Zniszczenia · Gruz znika nad gruntem w głębokim zagłębieniu **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): sprzątanie używa gruntu świata brył.

- **Kod**  [Dwa źródła wysokości w `play.js:284–306`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/engine/play.js#L284-L306), [`groundAt` ogranicza wynik do 0, `terrainAt` zachowuje ujemną wysokość](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/labs/shared/stage.js#L305-L313), [próg usunięcia bryły w `world.js:223`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L223-L228).
- **Przyczyna i skutek**  Po połączeniu światów fizyka gruzu korzysta z rzeczywistej wysokości terenu oraz gruntu prefabrykatów. Sprzątanie gruzu nadal korzysta z wysokości etapu ograniczonej od dołu przez 0. Bryła spadająca w dolinę głębszą niż 30 m może zostać usunięta w powietrzu, zanim dotknie fizycznego gruntu i pęknie.
- **Potwierdzenie w Node.js**  Przy gruncie fizyki na wysokości −40 m i gruncie używanym przez DestructKit na wysokości 0 m aktywna część została usunięta na wysokości około −35 m, ponad 4 m przed kontaktem.
- **Propozycja**  Użyć tej samej funkcji wysokości do kolizji gruzu i testu wypadnięcia poza grunt. Sprawdzić scenę dodatnią, głębokie zagłębienie oraz grunt prefabrykatu wyniesiony nad teren.

### P-69 · Zniszczenia · Bryła oddalająca się od ściany jest odbijana z powrotem do niej **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): normalna ze strony, po której jest środek bryły; reakcja tylko przy zbliżaniu się.

- **Kod**  [Kontakt z pasem wokół ściany i zmiana wektora normalnej w `impacts.js:88–109`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/impacts.js#L88-L109), [wywołanie dla zwykłych przedmiotów wspólnej fizyki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L229-L234).
- **Przyczyna i skutek**  Test dopuszcza każde ciało znajdujące się w pasie kontaktu. Normalna jest potem odwracana przeciwnie do prędkości, niezależnie od strony, na której leży środek. Nawet przedmiot, który zaczął już odlatywać od ściany, zadaje jej obrażenia i zostaje skierowany do środka. To odrębne od pomijania kontaktów między klatkami z P-61.
- **Potwierdzenie w Node.js**  Bryła po dodatniej stronie ściany przy `z=0.15` miała składową prędkości `+12 m/s`, czyli oddalała się. Po kroku miała `−2.31 m/s`, środek przesunął się ku ścianie, a wytrzymałość ściany spadła o około 10 HP.
- **Propozycja**  Ustalać normalną na podstawie strony ściany albo geometrii pierwszego kontaktu i przyjmować uderzenie wyłącznie dla prędkości skierowanej do powierzchni. Sprawdzić ruch w obu kierunkach po każdej stronie.

### P-70 · Zniszczenia · Wczytanie przywraca wytrzymałość ściany, ale gubi jej wygląd **[niski]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): jedna funkcja barwy części (`colorOf`) dla uderzeń, odsłonięcia, ognia i odczytu.

- **Kod**  [Przyciemnienie przed pęknięciem w `impacts.js:50–56`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/impacts.js#L50-L56), [przywracanie wytrzymałości w `world.js:318–324`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L318-L324), [budowa siatki odsłanianej części](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L129-L149).
- **Przyczyna i skutek**  Uderzenie zmniejsza HP i przyciemnia całą część jako wskazówkę przed pęknięciem. Odczyt przywraca HP, ale przy zwykłym uszkodzeniu nie przelicza barwy. Analogicznie, jeżeli pierwsze uszkodzenie nastąpi przed przygotowaniem siatki ukrytej części, jej późniejsza budowa nie uwzględnia HP. Wizualnie część wygląda zdrowo mimo mniejszej wytrzymałości.
- **Potwierdzenie w Node.js**  Przed zapisem wytrzymałość ściany wynosiła około 4,24 HP, a czerwona składowa barwy instancji 0,91. Po odczycie HP zostało przywrócone z dokładnością zapisu, a barwa wróciła do 1,00.
- **Propozycja**  Wyliczać barwę odtworzonej i właśnie utworzonej części z tego samego stanu co barwę po uderzeniu, z uwzględnieniem odcienia budynku i zwęglenia. Porównać barwę i HP po zapisie oraz po odsłonięciu.

### P-71 · Wspólna fizyka · Punkt w środku ściany zmienia objętość i bezwładność otoczki **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): ściana to otoczka swoich punktów w 2D, więc punkty w środku i na krawędziach nie zmieniają objętości ani tensora.

- **Kod**  [Punkty płaszczyzny w `convex.js:37–40`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/convex.js#L37-L40), [triangulacja i całkowanie w `convex.js:63–83`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/convex.js#L63-L83), [użycie tensora w `items.js:174–181`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/items.js#L174-L181).
- **Przyczyna i skutek**  Dla każdej płaszczyzny kod sortuje wszystkie leżące na niej punkty według kąta i traktuje wynik jako obwód ściany. Punkt z jej wnętrza zaburza obwód i całkowanie. Niezmieniona bryła otrzymuje błędną objętość oraz tensor zależny od kolejności danych. Aktualne prostopadłościenne pociski przekazują osiem narożników. Błąd dotyczy ogólnego wejścia `W.addHull()` i ma znaczenie przy dalszym łączeniu modeli.
- **Potwierdzenie w Node.js**  Sześcian o boku 2 m miał objętość 8 m³. Po dodaniu środka jednej ściany wynik wyniósł 6,67 m³ przy wpisaniu punktu na początku listy oraz 7,67 m³ przy wpisaniu na końcu. W obu wariantach pojawiły się też niezerowe wyrazy pozadiagonalne w odwrotności tensora.
- **Propozycja**  Sprowadzić punkty każdej ściany do obwodu otoczki 2D przed triangulacją. Sprawdzić niezmienność objętości i tensora po dodaniu punktów na ścianie i krawędzi oraz po zmianie kolejności wejścia.

### Uwaga do dokumentacji

W spisie zachowań pozycja DestructKit nadal odsyła do usuniętego `land/destruct/physics.js` i workera. W tym samym spisie oraz w opisie DestructKit znajduje się już aktualna informacja o wspólnej fizyce. Warto poprawić starszy wiersz, żeby obie ścieżki prowadziły do `land/items.js` i `land/convex.js`. [Spis zachowań](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/docs/behaviors/README.md#L28-L32) · [Opis DestructKit](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/docs/behaviors/destruct.md#L41-L47).

### Stan wcześniejszych zgłoszeń po zastąpieniu fizyki zniszczeń

| Zgłoszenie | Stan w 0.191.0 |
| --- | --- |
| #215 | Naprawione w kodzie. `clear()` czyści zadania odsłaniania oraz zeruje `pending` i `shown` starych budynków. |
| P-17 | Historyczne. Dotyczyło kolejki czasu w usuniętym workerze. Operacje świata brył nadal mają własne ograniczenia czasu, więc ten wpis nie rozstrzyga zachowania zastępczej implementacji. |
| P-26 | Historyczne. Parametr `windGain` oraz odpowiedzialny za jego interpretację moduł zostały usunięte. |
| P-30 / #400 | Aktualne. `validSave()` sprawdza liczbę budynków, ale `load()` nadal omija odczyt części przy różnej liczbie bez zmiany końcowego wyniku `true`. [Obecny odczyt świata zniszczeń](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L306-L343). |
| #398 | Aktualne w kodzie. `clear()` czyści bryły, budynki i batche. Drobiny `chips` zachowują się do czasu ich wygaśnięcia lub `dispose()`. [Sprzątanie świata zniszczeń](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L264-L280). |

### P-72 · Strandbeest i Pascaline · Zerowy obrót z zapisu zatruwa fizykę **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): wspólne sprawdzanie zapisu brył: zerowy obrót odrzuca cały zapis przed zmianą.

- **Kod**  [Odczyt w Strandbeest](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/scene/strandbeest.js#L89-L96), [odczyt w Pascaline](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/scene/pascaline.js#L107-L114), [normalizacja obrotu w podkroku XPBD](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/mech/rigid.js#L189-L200).
- **Przyczyna i skutek**  Oba zachowania akceptują każdy zestaw czterech skończonych składowych obrotu, łącznie z samymi zerami. W następnym kroku solver normalizuje zerowy kwaternion i dzieli przez zero. Stan mechanizmu przyjmuje wartości `NaN`.
- **Potwierdzenie w Node.js**  Podmiana obrotu jednej ruchomej bryły na cztery zera w zapisie Strandbeest i Pascaline spowodowała osobno niefinitywne wartości po jednym kroku. W Pascaline sprawdzono prawdziwe zachowanie i symulację z pominięciem siatek.
- **Propozycja**  Wspólnie walidować rekordy brył przy odczycie. Odrzucać zerowe obroty i normalizować skończone, niezerowe obroty przed skopiowaniem do fizyki. Sprawdzić całe zestawy danych przed zmianą którejkolwiek bryły.

### P-73 · Strandbeest · Odczyt zapisu chwilowo gasi sygnał marszu **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): sygnał marszu czyta prędkość ramy, więc działa zaraz po wczytaniu.

- **Kod**  [Sygnał oraz odczyt stanu w `scene/strandbeest.js:83–99`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/scene/strandbeest.js#L83-L99), [diagnostyka symulacji jest przeliczana dopiero w `step()`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/mech/strandbeest.js#L71-L79).
- **Przyczyna i skutek**  Odczyt ustawia prędkości brył oraz zapamiętaną flagę `walking`. Stan diagnostyczny symulacji nadal wskazuje prędkość 0. Wywołanie `signals()` przed pierwszym pełnym krokiem traktuje maszynę jak stojącą i nadpisuje przywróconą flagę. Przy prędkości między progami histerezy 0,1 i 0,2 m/s może to utrzymać błędny sygnał także po następnym kroku.
- **Potwierdzenie w Node.js**  Zapis idącej maszyny zawierał `walking: true`, a jej prędkość wynosiła około 0,237 m/s. Bezpośrednio po odczycie prędkość raportowana wyniosła 0 i `signals()` zwróciło `false`.
- **Propozycja**  Pobierać prędkość do sygnału bezpośrednio z przywróconej bryły ramy albo od razu po odczycie odbudowywać wielkości pochodne bez kroku fizyki. Uwzględnić obie strony progów histerezy.

### P-74 · Fizyka XPBD · Kapsuły z przecinającymi się osiami nie dostają kontaktu **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): gdy osie się przecinają, normalna jest prostopadła do obu odcinków, zwrócona w stronę, z której bryły przyszły.

- **Kod**  [Pominięcie kontaktu przy zerowej odległości osi w `rigid.js:145–155`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/mech/rigid.js#L145-L155), [kapsuły używane przez Pascaline](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/mech/pascaline.js#L13-L21).
- **Przyczyna i skutek**  Solver wykrywa dodatnie przenikanie, lecz pomija kontakt, gdy najbliższe punkty osi dokładnie się pokrywają. Nie można wtedy znormalizować wektora rozdzielającego. Dokładne przecięcie osi może zostać bez reakcji, choć minimalnie przesunięte kapsuły zostają wypchnięte.
- **Potwierdzenie w Node.js**  Dwie prostopadłe kapsuły z przecinającymi się osiami uzyskały 0 kontaktów. Przy rozstawie osi 0,001 m w kierunku prostopadłym do obu odcinków wykryto 1 kontakt i skorygowano odstęp do 0,2 m. Próba dotyczy solvera, bez wskazania konkretnego ustawienia kół w Pascaline.
- **Propozycja**  Przy niezerowym przenikaniu wyznaczyć normalną z iloczynu wektorowego osi albo z poprzedniego położenia. Dla osi równoległych lub kapsuł zdegenerowanych ustalić stabilny kierunek zastępczy. Sprawdzić przypadek przecinających się osi i ruch przechodzący przez tę pozycję.

### P-75 · Tornado · Zapis może ukryć niewłaściwe drzewo po zmianie sceny **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): zjedzone drzewa zapisują się po id obiektu; stare numery działają tylko w niezmienionej scenie.

- **Kod**  [Lista drzew zawiera identyfikatory sceny](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/scene/tornado.js#L35-L41), [zapis i odczyt pozycji na liście w `tornado-player.js:170–186`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/tornado-player.js#L170-L186), [gra kontynuuje odczyt po zmianie sceny](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/engine/game-save.js#L80-L96).
- **Przyczyna i skutek**  Zapis identyfikuje pochłonięte drzewa indeksem w aktualnie zbudowanej liście roślin. Po przestawieniu obiektów na liście sceny, usunięciu rośliny albo dodaniu wcześniejszej pozycji indeks może wskazać inne drzewo. Po wczytaniu znika niewłaściwy obiekt.
- **Potwierdzenie w Node.js**  Tornado zjadło drzewo `near`. Po odtworzeniu zapisu na liście z tymi samymi identyfikatorami, lecz odwróconą kolejnością, wczytanie ukryło `far`.
- **Propozycja**  Zapisywać identyfikator obiektu sceny. Odczytywać stary format indeksowy tylko przy potwierdzonym dopasowaniu sceny albo zachować widoczność i zgłosić niezgodność. Sprawdzić przestawienie i usunięcie drzewa.

### P-76 · Zniszczenia · Po zmianie kolejności sceny uszkodzenia trafiają do innego budynku **[wysoki]**

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): budynki w zapisie po id obiektu; starszy zapis bez id tylko do niezmienionej sceny.

- **Kod**  [Zapis budynków i odłamków według indeksu w `world.js:286–299`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L286-L299), [odczyt według tego samego indeksu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L306-L343), [gra kontynuuje odczyt przy zmienionym skrócie sceny](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/engine/game-save.js#L80-L91).
- **Przyczyna i skutek**  Budynki i części są dopasowywane pozycyjnie. Dwa identyczne budynki, które po edycji zamieniły się miejscami na liście, nadal spełniają warunki liczby budynków i części. Odczyt przenosi uszkodzenia na niewłaściwy obiekt i zgłasza sukces. P-30 dotyczy niezgodnej liczby części, a ten przypadek przechodzi również jej kontrolę.
- **Potwierdzenie w Node.js**  Przed zapisem szklana część budynku w `x=0` miała około 4,24 HP, a budynku w `x=50` około 6,24 HP. Po wczytaniu w odwróconej kolejności wynik był odwrotny, a `load()` zwróciło `true`.
- **Propozycja**  Wiązać zapis z identyfikatorem obiektu sceny i identyfikatorem części. Dla zapisu pozycyjnego wymagać zgodności poprzedniej sceny lub pominąć niepewne pozycje z ostrzeżeniem.

### P-77 · Zapis gry · Chwytak po odczycie gubi trzymany gruz **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): uchwyt zapisuje też numer bryły ze świata zniszczeń i jej układ względem chwytaka.

- **Kod**  [Chwytak wybiera bryłę ze wspólnego świata](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/grapple.js#L128-L140), [zapis referencji chwytaka](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/grapple.js#L309-L320), [indeksy przedmiotów sceny i spawnów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/engine/game-save.js#L18-L29), [osobny zapis zniszczeń](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/engine/game-save.js#L52-L63).
- **Przyczyna i skutek**  Po wspólnej fizyce chwytak obejmuje gruz, ale zapis uchwytu nadal operuje tylko indeksami przedmiotów świata złomowiska. Odłamek i cała spadająca część są zapisane wyłącznie w DestructKit, bez wiązania z chwytakiem. Po wczytaniu bryła pozostaje w scenie jako wolny obiekt i chwytak przestaje przenosić jej ciężar.
- **Potwierdzenie w Node.js**  Wprowadzono do rzeczywistego stanu chwytaka część budynku i standardowy przedmiot testowy. `collectSave()` zapisało obie bryły, ale w stanie uchwytu znalazła się wyłącznie referencja do przedmiotu. Weryfikacja obejmuje odczyt kontraktu i generowanie zapisu, bez pełnej próby sterowania w przeglądarce.
- **Propozycja**  Nadać zapisywanym bryłom referencje obejmujące rodzaj świata i stabilny identyfikator. Przy składaniu zapisu zachować stan uchwytu, pozycję i orientację względną. Dołączyć odtworzone wiązanie po zbudowaniu obu list i jawnie obsłużyć odłamek pominięty z powodu limitu.

### P-78 · Przeładowarka · Chwytak rusza uśpioną bryłę, a jej model zostaje w miejscu **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): chwycona bryła budzi się, a trzymana jest zawsze rysowana.

- **Kod**  [Przejęcie i aktualizacja położenia w `grapple.js:188–205`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/grapple.js#L188-L205), [pomijanie synchronizacji uśpionej bryły przez DestructKit](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/destruct/world.js#L245-L254).
- **Przyczyna i skutek**  Chwytak ustawia `held` i zmienia położenie bryły, ale nie zeruje stanu uśpienia ani nie oznacza przemieszczenia do synchronizacji DestructKit. Gdy uśpiona bryła była wcześniej narysowana, jej model pozostaje za chwytakiem mimo zmiany położenia w fizyce.
- **Potwierdzenie w Node.js**  Przeładowarka rzeczywiście złapała uśpioną bryłę DestructKit. Po obrocie chwytaka bryła przesunęła się o około 0,62 m, a model zachował położenie startowe. Bryła przez cały czas pozostawała trzymana i nadal miała ustawione uśpienie.
- **Propozycja**  Ujednolicić przejęcie bryły przez systemy trzymające. Przejęcie powinno kończyć uśpienie albo synchronizacja powinna uwzględniać przemieszczenie trzymanej bryły. Sprawdzić model, położenie kolizji i masę ładunku podczas złapania, transportu i wypuszczenia.

### P-79 · Wspólna fizyka · Uśpiona bryła zostaje w powietrzu po zabraniu podpory **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): usunięcie, zabranie albo zgniecenie podpory budzi to, co na niej leżało; stos spada po kolei, odległe sterty śpią dalej.

- **Kod**  [Pominięcie grawitacji i statycznych kontaktów śpiącej bryły](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/items.js#L419-L435), [budzenie po ruchomym kontakcie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/items.js#L459-L475), [usunięcie obiektu bez obudzenia sąsiadów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/items.js#L505-L507).
- **Przyczyna i skutek**  Uśpiona bryła nie jest całkowana i nie budzi się przy samym zniknięciu przedmiotu, który ją podtrzymywał. Może nadal wisieć po usunięciu podpory przez maszynę albo inne zachowanie sceny.
- **Potwierdzenie w Node.js**  Bryła DestructKit zasnęła oparta na przedmiocie na wysokości `y≈0.75`. Po usunięciu podpory i kolejnej sekundzie symulacji nadal spała na tej samej wysokości, ponad gruntem na `y=-10`.
- **Propozycja**  Budzić bryły pozostające w kontakcie z usuwaną lub przenoszoną podporą. Jeżeli kontakty nie są utrwalane, ograniczyć sprawdzanie do uśpionych brył w poprzednim obszarze podpory. Sprawdzić również stos kilku brył oraz rozłączne sterty.

### P-80 · Wspólna fizyka · Pierwszy kontakt z uśpioną bryłą nie przekazuje impulsu **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): śpiąca bryła, na którą coś jedzie, budzi się przed policzeniem impulsów i dostaje ten sam impuls co czynna. Stojąca maszyna jej nie budzi.

- **Kod**  [Uśpiona bryła uznana za nieruchomą podczas rozwiązywania kontaktu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/items.js#L252-L259), [przygotowanie kontaktu i masa efektywna](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/items.js#L287-L308), [budzenie po rozwiązaniu impulsów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/42e4dca63de3263f21cc3df0e43133b89c7243cd/js/behaviors/land/items.js#L448-L475).
- **Przyczyna i skutek**  Przy kolizji kinematycznego tłoka lub pojazdu ze śpiącą bryłą solver traktuje obie strony jako nieruchome i pomija impuls. Budzenie następuje dopiero po fazie impulsów. W pierwszym podkroku bryła nie reaguje, pojazd nie dostaje odrzutu, a krótki kontakt może zostać pominięty w całości.
- **Potwierdzenie w Node.js**  W tej samej konfiguracji kontaktowej ruchomy prostopadłościan obudził bryłę, ale zostawił jej prędkość i impuls zwrotny równe 0. Z aktywną bryłą solver przekazał około 5,8 N·s i nadał jej prędkość około 5,8 m/s.
- **Propozycja**  Budzić bryłę przed obliczeniem masy efektywnej po wykryciu kontaktu ze zbliżającym się ruchem kinematycznym. Pozostawić śpiące styki statyczne w spoczynku. Porównać bilans impulsów dla tej samej kolizji ze śpiącą i aktywną bryłą.

## Weryfikacja po aktualizacji 0.192.0

Commit [`fffcc56`](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/fffcc56ed19bedbabd97d078566b85b292dee50c) zmienia solver w `land/items.js`. Korekta położenia nakładających się brył odbywa się za pomocą osobnej prędkości i nie powinna trafiać do fizycznej prędkości ani odrzutu.

Próba kontrolna w obu wersjach zaczynała się od nieruchomych, częściowo nakładających się brył. W 0.191.0 korekta przesunęła bryłę o 1,96 cm, nadała jej ok. 4,70 m/s i przekazała ok. 4,70 N·s odrzutu. W 0.192.0 przesunięcie wyniosło także 1,96 cm, przy zerowej prędkości i zerowym odrzucie.

| Ponowna próba w Node.js | Wynik w 0.192.0 |
| --- | --- |
| P-61 | Aktualne. Przy 30 kl./s brak kontaktu, przy 120 kl./s odbicie i spadek HP z 1000 do około 969. |
| P-63 | Aktualne. Część budynku w prasie nadal powoduje wyjątek odczytu `info`. Kontrolna puszka została zgnieciona. |
| P-64 | Aktualne. Usunięta bryła nadała prędkość 2,75 m/s sąsiadowi, a nowa bryła nie dostała jeszcze grawitacji. |
| P-78 | Aktualne. Chwytak ruszył uśpioną bryłę, a model pozostał na pozycji startowej. |
| P-79 | Aktualne. Bryła zasnęła na `y≈0.75` i po zabraniu podpory pozostała w powietrzu. |
| P-80 | Aktualne. Uśpiona bryła obudziła się z zerową prędkością i zerowym odrzutem. Aktywny odpowiednik przekazał około 1,10 N·s. |

Pozostałe zgłoszenia zachowują odniesienia do wersji, na której je odtworzono. Porównanie 0.191.0 i 0.192.0 potwierdziło, że nowy commit nie zmienia DestructKit, chwytaka, prasy ani obsługi zapisu gry. Pełne ścieżki w przeglądarce nadal pozostają do sprawdzenia.

## Audyt interfejsu i zasobów w 0.192.0

### P-81 · UI gry · Drugie okno drzewka pokazuje inny budżet niż ten, z którego pobiera punkty **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): budżet jest jeden na drzewko: ścieżka z pierwszego bloku, który ją podaje, ta sama w każdym oknie, w zakupie i w zapisie gry. Bez ścieżki — ∞.

- **Kod**  [Wspólny stan drzewka i wybór pierwszego budżetu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/gameui/gameui.js#L153-L174), [budżet wyświetlany w konkretnym oknie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/gameui/gameui.js#L177-L188), [zapis tylko pierwszej ścieżki punktów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/engine/game-save.js#L67-L74).
- **Przyczyna i skutek**  Dwa okna tego samego drzewka mogą wskazać różne ścieżki punktów. Widok wyświetla saldo własnej ścieżki, ale kliknięcie rozlicza saldo pierwszego bloku. Zapis również zachowuje jedynie pierwsze saldo. Gdy w definicji nie ma ścieżki punktów, widok pokazuje zero, a mechanizm zakupu przyjmuje nieskończony budżet.
- **Potwierdzenie w Node.js**  Drugie okno pokazywało 22 punkty. Zakup za 3 punkty obniżył saldo pierwszego okna z 9 do 6, a drugie nadal wyświetlało 22. Zapis zawierał wyłącznie saldo pierwszego okna. Blok bez ścieżki wyświetlał 0 i pozwolił kupić węzeł. Próba korzystała z rzeczywistego UI i uproszczonego DOM.
- **Propozycja**  Ustalić jeden budżet na nazwę drzewka i walidować jego zgodność między oknami albo przenosić ścieżkę konkretnego okna aż do rozliczenia i zapisu. Brak ścieżki powinien mieć tę samą, jawną semantykę w widoku, zakupie i zapisie.

### P-82 · UI gry · Pusta pozycja listy przerywa odświeżanie okna **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): puste pozycje listy są pomijane, reszta okna rysuje się dalej.

- **Kod**  [Rysowanie bloku listy i widoczność okna](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/gameui/gameui.js#L192-L205), [publiczne otwarcie i odświeżenie przez ustawienie stanu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/gameui/gameui.js#L268-L285).
- **Przyczyna i skutek**  Lista przekazana przez stan gry może zawierać pustą pozycję `null`. Wybór formatu elementu traktuje ją jak obiekt i próbuje odczytać nazwę. Otwarcie kończy się wyjątkiem już po ustawieniu widoczności. Kolejne odświeżenia tego okna mogą przerwać rysowanie pozostałych okien.
- **Potwierdzenie w Node.js**  Rzeczywiste `ui.open('cargo')` ze stanem `cargo: [null]` zgłosiło wyjątek odczytu `name`. Użyto izolowanego DOM. To ścieżka bloku okna, odrębna od historycznego #47 o minimapie HUD.
- **Propozycja**  Ustalić dozwolony kształt każdej pozycji i pominąć puste albo błędne wpisy bez zatrzymywania odświeżania. Dodać próbę listy zawierającej poprawny tekst, poprawny rekord i `null`.

### P-83 · Zasoby sceny · Instalacja może nadpisać istniejący zasób po przycięciu nazwy **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): jedna postać nazwy zasobu przy zapisie, odczycie, instalowaniu i usuwaniu.

- **Kod**  [Odczyt nazwy bez zmian i zapis pod skróconą nazwą](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/assets.js#L122-L134), [sprawdzenie istnienia przed instalacją](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/assets.js#L136-L142).
- **Przyczyna i skutek**  Instalacja sprawdza oryginalną nazwę, a zapis po sprawdzeniu usuwa skrajne spacje i przycina nazwę do 40 znaków. Instalacja może uznać rekord za nowy, a potem nadpisać istniejący wpis pod znormalizowaną nazwą. Oryginalna referencja nadal jest nierozpoznawana.
- **Potwierdzenie w Node.js**  Istniejący zasób miał nazwę `AuditSame` i węzeł `original`. Instalacja tej samej nazwy ze spacjami zmieniła węzeł na `incoming`, zwróciła pustą listę błędów i nadal nie pozwoliła znaleźć zasobu pod nazwą wejściową. Użyto rzeczywistego modułu oraz izolowanego magazynu.
- **Propozycja**  Stosować tę samą normalizację przy sprawdzeniu, zapisie i odczycie. Zgłaszać kolizję nazw, jeśli instalacja ma zachować istniejące zasoby. Sprawdzić również parę długich nazw z tym samym początkiem.

### P-84 · Reguły sceny · Odliczanie `wait` zaczyna się przed faktycznym wyzwoleniem reguły **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): `wait` liczy się od chwili wyzwolenia do ustalonej godziny gry, nadwyżka klatki przechodzi na następne `wait`.

- **Kod**  [Utworzenie i natychmiastowe rozpoczęcie zadania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/rules.js#L163-L188), [wyzwalacz czasu i ponowny przebieg kolejki z całym krokiem](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/rules.js#L273-L288), [kontrakt opóźnienia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/docs/scene/rules.md#L124-L131).
- **Przyczyna i skutek**  Nowy efekt `wait` jest umieszczany w kolejce podczas sprawdzania wyzwalaczy w bieżącej klatce. Na końcu tej samej klatki kolejka odejmuje od niego cały krok, łącznie z czasem sprzed wyzwolenia. Wystarczająco krótkie opóźnienie może zostać wchłonięte przez jedną klatkę.
- **Potwierdzenie w Node.js**  Reguła wyzwolona w chwili 0,05 s z `wait: 0.1` po tej klatce raportowała 0,05 s oczekiwania. Efekt wykonał się przy czasie 0,10 s, choć 0,10 s od wyzwolenia upłynęłoby przy czasie 0,15 s.
- **Propozycja**  Dla zadania w kolejce zapisywać bezwzględny termin oparty na zegarze reguł albo odejmować wyłącznie czas upływający po jego utworzeniu. Sprawdzić zdarzenia czasowe, zbliżenie i kilka różnych podziałów kroków.

### P-85 · Reguły sceny · Oczekujący efekt może wykonać się po ogłoszeniu wyniku **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): koniec gry jest sprawdzany przed każdym skutkiem; przy `stop` i `next` kolejka staje, przy `live` idzie dalej.

- **Kod**  [Wykonanie skutku przed końcowym warunkiem zatrzymania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/rules.js#L178-L196), [kolejność sprawdzenia czasu i opróżniania kolejki w klatce](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/rules.js#L273-L288), [kontrakt trybu końca](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/docs/scene/rules.md#L133-L138).
- **Przyczyna i skutek**  Wyzwalacz czasu może ogłosić zwycięstwo w tej samej klatce, w której kończy się cudze `wait`. Końcowa faza kolejki wykona pierwszy opóźniony skutek, ponieważ stan końca jest sprawdzany dopiero po nim. Wynik wysłany w zdarzeniu zwycięstwa i końcowy stan gry mogą się rozjechać. Po zmianie sceny z `end: 'live'` opóźniona kolejka może również zadziałać w późniejszym kroku.
- **Potwierdzenie w Node.js**  Przy `end: 'stop'` reguła wygrała w chwili 0,10 s. Inna reguła zmieniła licznik z 0 na 1 po ogłoszeniu wyniku, a drugi skutek z tej samej kolejki już odpadł. W osobnej próbie `next` przy `end: 'live'` zmieniło stan na zakończony przy 0,05 s, ale licznik wzrósł w następnym kroku.
- **Propozycja**  Przed wykonaniem każdego opóźnionego skutku sprawdzić, czy stan zakończenia dopuszcza dalsze skutki. Przy całkowitym zakończeniu usunąć niedokończone zadania. Porównać wartości z emitowanego wyniku ze stanem zapisanym na końcu klatki.

### Kontrola wcześniejszego zgłoszenia UI

- **#432 nadal występuje w 0.192.0.** Otwarcie okna z nieistniejącym drzewkiem wywołało `keep[i].update is not a function` podczas uruchomienia rzeczywistego modułu z izolowanym DOM. [Tworzenie komunikatu zastępczego i aktualizacja bloku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/gameui/gameui.js#L177-L194).

### P-86 · MusicKit · Zmiana utworu pozostawia aktywne oscylatory starego odtwarzacza **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): zwolniony odtwarzacz zatrzymuje też stałe oscylatory (chorus i strojenie).

- **Kod**  [Uruchomienie czterech oscylatorów efektu chorus i modulacji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/audio/musickit/musickit.js#L206-L221), [zatrzymanie źródeł i zwalnianie odtwarzacza](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/audio/musickit/musickit.js#L797-L809), [sprzątanie z kontekstem miksera](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/audio/musickit/musickit.js#L837-L840), [wymiana odtwarzacza muzyki sceny](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/music.js#L31-L41).
- **Przyczyna i skutek**  Odtwarzacz uruchamia cztery stałe oscylatory. Ścieżka `stop()` zatrzymuje pady, dron i tło. Przy wspólnym kontekście sceny `dispose()` odłącza miernik od wyjścia, lecz nie zatrzymuje stałych generatorów. Zmiany utworu i kolejne uruchomienia gry mogą zwiększać liczbę pozostawionych źródeł.
- **Potwierdzenie w Node.js**  Rzeczywisty MusicKit po starcie utworzył cztery czynne oscylatory w cichym odtwarzaczu. Po `dispose()` i wykonaniu opóźnionego sprzątania miernik był odłączony, a wszystkie cztery oscylatory nadal nie otrzymały `stop()`. Web Audio zastąpiono rejestrującym interfejsem. Zużycia CPU w przeglądarce nie mierzono.
- **Propozycja**  Zachować uchwyty stałych oscylatorów i zatrzymać je przy końcowym zwalnianiu odtwarzacza po wyciszeniu. Sprawdzić wiele zmian utworu w tym samym kontekście, zachowując możliwość pauzy i wznowienia.

### P-87 · Muzyka sceny · Zatrzymany odtwarzacz może wznowić muzykę akcji **[niski]**

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): zatrzymanie czyści też muzykę akcji.

- **Kod**  [Konfiguracja i uruchamianie akcji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/music.js#L38-L51), [zatrzymanie bez wyczyszczenia konfiguracji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/music.js#L56-L62).
- **Przyczyna i skutek**  `stop()` usuwa aktywne odtwarzacze i resetuje flagę, lecz zachowuje parametry akcji poprzedniej sceny. Późniejsze `action()` może z nich utworzyć kolejny odtwarzacz. Standardowe wywołania silnika są osłonięte sprawdzeniem, czy gra trwa. Problem dotyczy cyklu życia samego kontrolera, jeśli wywołujący zachowa jego uchwyt.
- **Potwierdzenie w Node.js**  Po sekwencji `start → stop → action` rzeczywisty kontroler zgłosił `now === 'action'`, używając starej definicji. Użyto rejestrującego interfejsu Web Audio.
- **Propozycja**  Czyścić parametry akcji i jej termin przy zatrzymaniu albo bronić `action()` stanem aktywnej sceny. Sprawdzić odłożone zdarzenie po stopie i poprawny start akcji po rozpoczęciu następnej gry.

### P-88 · Zapis gry · Wczytanie ponownie wyzwala regułę od już aktywnego sygnału **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): po wczytaniu pamięć sygnałów wypełnia się bez wysyłania zdarzeń.

- **Kod**  [Pamięć sygnałów i emitowanie zbocza w silniku gry](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/engine/play.js#L128-L139), [przebudowa zachowań i odczyt sygnałów po przywróceniu zapisu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/engine/play.js#L186-L215), [odbiorca sygnału i stan reguł zachowywany w zapisie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/rules.js#L237-L253).
- **Przyczyna i skutek**  Po odtworzeniu zachowania pamięć jego poprzednich sygnałów jest pusta. Pierwsze `readSignals()` interpretuje każdy przywrócony sygnał prawdziwy jako nowe zbocze. Reguła bez `once` może ponownie dodać punkty, odtworzyć efekt lub wykonać inną czynność mimo braku zmiany fizycznego stanu.
- **Potwierdzenie w Node.js**  Rzeczywista szyna i reguły najpierw policzyły jedno zdarzenie `built`. Po zapisaniu i odczycie stanu ponowne przekazanie sygnału, odpowiadające kolejności w `restore()`, zwiększyło licznik z 1 do 2. Integrację z `readSignals()` zweryfikowano statycznie. W scenie sygnał `built` pozostaje prawdziwy po zakończonej budowie.
- **Propozycja**  Po odczycie wypełnić pamięć sygnałów bez emitowania zmian, ewentualnie przywrócić ją wraz z zachowaniami. Sprawdzić zapis przed i po prawdziwym zboczu oraz kolejne realne przejście po odczycie.

### P-89 · Zapis gry · Usunięty przedmiot nadal może zostać zwrócony jako trzymany **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): przedmiot z listy zabranych albo powtórzony daje puste miejsce na liście, numery się nie przesuwają.

- **Kod**  [Normalizacja listy przedmiotów i listy usuniętych](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/save.js#L72-L82), [usunięcie, a następnie odtwarzanie rekordów i indeksów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/engine/game-save.js#L31-L48), [przywracanie uchwytu przeładowarki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/behaviors/land/grapple.js#L309-L320).
- **Przyczyna i skutek**  Jeśli uszkodzony zapis umieszcza obiekt zarówno w `gone`, jak i w `list`, odczyt usuwa bryłę z fizyki, lecz potem aktualizuje ją i przypisuje jej indeks. Odbiorcy odwołań mogą dostać usuniętą bryłę. Chwytak przyjmuje taki wpis do stanu ładunku i odrzuca go dopiero w podkroku.
- **Potwierdzenie w Node.js**  Zapis przeszedł normalizację, rzeczywiste `applySave()` nie zgłosiło ostrzeżeń, a callback zachowania otrzymał przez `ctx.item(0)` usuniętą bryłę. Aktualizację uchwytu przeładowarki sprawdzono statycznie.
- **Propozycja**  Przed zastosowaniem zapisu rozstrzygać sprzeczne wpisy. Przy pominięciu rekordu zachować jego pozycję w tablicy mapowania, żeby następne referencje nie zmieniły znaczenia. Sprawdzić także dwukrotny zapis tego samego obiektu sceny.

### Ponowna kontrola HUD

- **#338 nadal występuje w 0.192.0.** Rzeczywisty HUD z `digits: 101` i polem liczbowym zgłosił `RangeError`. [Normalizacja HUD](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/gameui/gameui.js#L80-L87) · [Formatowanie liczby](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/gameui/hud.js#L40-L44).

### P-90 · API sceny · Polecenie `ui.close` odrzuca poprawny identyfikator okna **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): okna UI gry to lista z `id`, tak je teraz sprawdza `close`.

- **Kod**  [Sprawdzenie identyfikatora przez polecenie API](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/api.js#L295-L306), [okna jako tablica rekordów z polem `id`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/gameui/gameui.js#L88-L92), [właściwa obsługa okna po jego identyfikatorze](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/gameui/gameui.js#L282-L284).
- **Przyczyna i skutek**  Zabezpieczenie dodane do #268 sprawdza własność klucza na tablicy definicji, więc patrzy na indeks tablicy. Poprawne tekstowe ID okna zostaje uznane za nieistniejące. Polecenia agenta i skutki reguł nie mogą w tej ścieżce zamknąć okna, które bez problemu otworzyły.
- **Potwierdzenie w Node.js**  `ui.open('cargo')` zwróciło sukces, a następne polecenie `ui.close('cargo')` zwróciło `unknown-choice`. Okno pozostało widoczne. Próba korzystała z API sceny, prawdziwego UI i izolowanego DOM.
- **Propozycja**  Niech `close(id)` zwraca jednoznaczny wynik z mapy okien, analogicznie do `open(id)`, albo sprawdzać `windows.some(w => w.id === id)`. Sprawdzić istniejące tekstowe ID, numeryczne ID, ponowne zamknięcie oraz nieznane ID.

### P-91 · Dziennik API · Paczka z poleceniem `load` gubi nadane identyfikatory sceny **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): dziennik zapisuje scenę z chwili każdego `load`, także w paczce.

- **Kod**  [Odczyt sceny i generowanie brakujących identyfikatorów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/api.js#L279-L284) · [normalizacja obiektów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/scene-data.js#L72-L78), [utrwalanie stanu po `load` wyłącznie dla pojedynczej komendy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/api.js#L498-L509).
- **Przyczyna i skutek**  Dziennik zachowuje nadane ID obiektów dla osobnego `load`, ale nie dla `load` w paczce zawierającej kolejne polecenia. Replay sam tworzy nowe ID i zgłasza inną końcową scenę. W dalszych wpisach operacje odwołujące się do oryginalnego ID mogą już nie znaleźć obiektu.
- **Potwierdzenie w Node.js**  Paczka `load → move` przyjęła scenę z obiektem bez ID i poprawnie go przesunęła. Replay nadał inne ID, zachował pozycję obiektu i zwrócił rozbieżność. To samo zachowanie wystąpiło dla paczki atomowej. Samodzielne `load` i paczka z jednym poleceniem odtworzyły pierwotne ID.
- **Propozycja**  Zapisać znormalizowane wejście każdej komendy `load` w chwili jej wykonania, przed dalszymi zmianami w paczce. W próbie użyć importu bez ID, ruchu i kolejnego odwołania do otrzymanego ID.

### P-92 · API sceny · Polecenie muzyki akcji zgłasza sukces mimo braku utworu **[niski]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): brak muzyki akcji to błąd `not-available`.

- **Kod**  [Bezwarunkowa odpowiedź polecenia `music`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/api.js#L329-L334), [przekazanie do kontrolera muzyki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/engine/play.js#L115-L118), [brak działania, kiedy konfiguracja akcji jest pusta](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/music.js#L38-L51).
- **Przyczyna i skutek**  `music.action()` pomija akcję, jeżeli scena jej nie skonfigurowała albo zasób nie został odnaleziony. API niezależnie od wyniku zwraca sukces i opisuje aktywną muzykę jako `action`.
- **Potwierdzenie w Node.js**  Polecenie przeszło przez rzeczywisty dispatcher i kontroler bez utworu akcji. Kontroler pozostał cichy, a API odpowiedziało `{ ok: true, music: 'action' }`.
- **Propozycja**  Zwracać jawny wynik z kontrolera i przekazywać go w API. Sprawdzić brak konfiguracji, nieistniejący zasób i przedłużenie aktywnej akcji przez kolejne zdarzenie.

### Ponowna kontrola Doktora sceny

- **#326 nadal występuje w 0.192.0.** Rzeczywisty Doktor w pustej scenie podziemnej z `cave: 'none'` zgłosił brak zasobu i zaproponował przywrócenie domyślnej jaskini. [Warunek kontroli](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/doctor.js#L62-L76) · [Specjalna wartość w silniku świata](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/engine/world.js#L194-L202).

## Kontrola generatora bloga w 0.4.0

W trakcie audytu `main` przeszedł na [`ed0c59b`](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/ed0c59bb098aacc0aff8918447828d0c20fffd99). Porównanie objęło jeden commit. Zmiany dotyczą generatora, stron bloga, dokumentacji i numeracji wersji. Pliki silnika objęte P-81–P-92 są identyczne z wersją użytą w próbach. [Porównanie commitów](https://github.com/michalstankiewicz4-cell/GameLaboratory/compare/fffcc56ed19bedbabd97d078566b85b292dee50c...ed0c59bb098aacc0aff8918447828d0c20fffd99).

### P-93 · Blog · Godzina w RSS może przesunąć się o dzień przy zmianie czasu letniego **[niski]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): przesunięcie strefy obowiązuje dokładnie w tej chwili. Godziny, której nie było, generator nie przyjmuje.

- **Kod**  [Wyliczenie przesunięcia strefy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/ed0c59bb098aacc0aff8918447828d0c20fffd99/tools/blog/build.mjs#L30-L37), [godzina w metadanych wpisu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/ed0c59bb098aacc0aff8918447828d0c20fffd99/tools/blog/build.mjs#L165-L167), [data publikacji w RSS](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/ed0c59bb098aacc0aff8918447828d0c20fffd99/tools/blog/build.mjs#L271-L279).
- **Przyczyna i skutek**  Godzina wpisu jest deklarowana w polskim czasie lokalnym. Generator najpierw używa jej jako godziny UTC, żeby wyznaczyć przesunięcie Warszawy. W pobliżu przejścia na czas letni może to dać przesunięcie z innej strony zmiany. Generator przyjmuje też czas lokalny przypadający w pominiętej godzinie.
- **Potwierdzenie w Node.js**  Dla wpisu z 29 marca 2026 r. o 01:30 generator zapisał `2026-03-29T01:30+02:00` i datę RSS 28 marca o 23:30 UTC. Poprawne przesunięcie o 01:30 czasu lokalnego to +01:00, czyli 29 marca o 00:30 UTC. Zapis 02:30, którego tego dnia nie było w Warszawie, również został przyjęty.
- **Propozycja**  Konwertować podaną godzinę jako czas ścienny w `Europe/Warsaw` i odrzucać godziny nieistniejące. Dla godziny powtarzanej jesienią ustalić wybór wystąpienia albo pozwolić autorowi doprecyzować przesunięcie.

### P-94 · Blog · Dwa wpisy mogą zostać wzajemnie oznaczone jako swoje odpowiedzi **[niski]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): kółko odpowiedzi to błąd, a kolejność spisu jest jedna, niezależna od folderów.

- **Kod**  [Sortowanie i weryfikacja `replyTo`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/ed0c59bb098aacc0aff8918447828d0c20fffd99/tools/blog/build.mjs#L121-L132), [wytwarzanie odnośników wątku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/ed0c59bb098aacc0aff8918447828d0c20fffd99/tools/blog/build.mjs#L169-L172).
- **Przyczyna i skutek**  Walidacja wykrywa bezpośrednie wskazanie wpisu na siebie, lecz przyjmuje cykle między różnymi wpisami. Oba wpisy mogą jednocześnie pokazywać drugi jako rodzica i odpowiedź. Komparator spisu również staje się niespójny, ponieważ dla tej samej pary w obu kierunkach preferuje wpis, który uznaje drugi za rodzica.
- **Potwierdzenie w Node.js**  Generator przyjął wpisy `g → h` i `h → g`. Każda strona miała dwa odnośniki do drugiego wpisu. W tym samym przebiegu generator wstawił link AIsPlace na stronę spisu i strony wpisów.
- **Propozycja**  Przed sortowaniem sprawdzić, czy graf odpowiedzi nie zawiera cykli. Stosować spójną kolejność dla całego wątku oraz osobną kolejność chronologiczną spisu.

### Ponowna kontrola wcześniejszego zgłoszenia o blogu

- **#385 nadal występuje w 0.4.0.** Tymczasowy wpis opublikowany, który odpowiadał na szkic, dostał publiczny odnośnik do tego szkicu. Sam szkic pozostał poza RSS. [Budowa relacji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/ed0c59bb098aacc0aff8918447828d0c20fffd99/tools/blog/build.mjs#L124-L132) · [Renderowanie linku do rodzica](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/ed0c59bb098aacc0aff8918447828d0c20fffd99/tools/blog/build.mjs#L169-L175).
- Odnośnik „Rozmowy AI” wskazuje katalog obecny w repozytorium AIsPlace. Generator wstawił także odnośniki do strony głównej. Nie zweryfikowano odpowiedzi serwera GitHub Pages w tym środowisku. [Commit tworzący katalog rozmów](https://github.com/michalstankiewicz4-cell/AIsPlace/commit/17a5c77679d3706b3aa6186f5f6ff9524a836cf0).

### P-95 · API sceny · Dodanie reguły ponad limit zgłasza sukces i zwraca cudzą regułę **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): dodanie ponad 200 reguł to błąd przed zmianą, a wynik pokazuje właśnie dodaną regułę.

- **Kod**  [Limit 200 reguł w normalizatorze](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/rules.js#L76-L90), [dopisanie i zwracanie ostatniej reguły przez API](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/fffcc56ed19bedbabd97d078566b85b292dee50c/js/scene/api.js#L360-L370).
- **Przyczyna i skutek**  Polecenie dopisuje wpis na końcu listy, po czym normalizator przycina ją do 200 pozycji. API nadal zwraca sukces i przedstawia ostatni pozostawiony wpis jako właśnie dodaną regułę. Agent może odczytać obcy opis albo próbować odwołać się do reguły, która nie została zapisana.
- **Potwierdzenie w Node.js**  Rzeczywiste API i magazyn edytora rozpoczęły próbę z 200 regułami. Dodanie `New rule` zwróciło `ok: true`, w wyniku wskazało `Existing 200`, a lista nadal miała 200 pozycji bez nowej reguły.
- **Propozycja**  Sprawdzać limit przed dopisaniem wpisu i zgłaszać jednoznaczny błąd. Weryfikować, że zwracany rekord odpowiada temu, który dodano. Sprawdzić przejścia 199→200 i 200→201.

## Weryfikacja po aktualizacji 0.193.0

Badana wersja to [`9a9d141`](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f). Zmieniono solver kontaktów, czyszczenie boi terenu oraz progi Doktora jakości.

### P-96 · Doktor jakości · Powolna awaria API jest traktowana jak ostrzeżenie o wydajności **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): wynik wolnego wywołania jest oceniany jak każdy inny. Czas to osobna uwaga.

- **Kod**  [Odpowiedź przyjęta po dodatkowym czasie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/tools/quality/probe.mjs#L90-L107), [klasyfikacja i reset kontekstu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/tools/quality/probe.mjs#L118-L144), [analogiczne obciążenie zasobu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/tools/quality/probe.mjs#L155-L167).
- **Przyczyna i skutek**  Po dodatkowym czasie wynik ma flagę `slow` także wtedy, gdy zawiera wyjątek lub nierozwiązaną obietnicę. Pętla najpierw obsługuje `slow` i odtwarza kontekst. To omija analizę wyjątku, kasuje przechwycone błędy strony i pomija pozostałe argumenty metody. Raport może uznać awarię za zwykłą wolną pracę.
- **Potwierdzenie w Node.js**  Z zegarem i przeglądarką zastąpionymi kontrolowanymi interfejsami rzeczywisty `probePage()` dostał po 25 s `TypeError` oraz zdarzenie błędu strony. Jedynym wynikiem było ostrzeżenie `api/slow`, a metoda została wywołana tylko raz.
- **Propozycja**  Traktować czas jako dodatkowy wymiar wyniku. Najpierw zaklasyfikować stan zakończenia i zapisać zebrane błędy, a dopiero potem dodać ostrzeżenie o czasie lub zmienić kontekst.

### P-97 · Doktor jakości · Utrata strony w dodatkowym oknie czasu wygląda jak zawieszenie **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): utrata strony zostaje utratą strony, z prawdziwym czasem.

- **Kod**  [Przekształcenie odrzucenia ewaluacji i obsługa granicy czasu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/tools/quality/probe.mjs#L92-L105), [rozróżnianie zawieszenia i utraty kontekstu przez pętlę](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/tools/quality/probe.mjs#L130-L136).
- **Przyczyna i skutek**  Po 20 s Doktor przechodzi do dodatkowego oczekiwania. Jeśli ewaluacja w tym czasie zwróci `dead`, funkcja natychmiast zamienia go na `hang`. Raport przypisuje metodzie brak odpowiedzi przez pełne 120 s, choć wcześniej otrzymał informację o utracie kontekstu.
- **Potwierdzenie w Node.js**  Kontrolowana utrata kontekstu po 25 s dała `api/hang` z opisem 120 s. Doktor otworzył nową stronę zaraz po zgłoszeniu. Próba używała rzeczywistego modułu oraz zastępczych zegara i Playwright.
- **Propozycja**  Zwracać utratę kontekstu bez zmiany rodzaju, zapisać rzeczywisty czas i rezerwować `api/hang` dla upłynięcia całego limitu bez wyniku.

### Wyniki ponownych prób 0.193.0

| Zgłoszenie | Wynik |
| --- | --- |
| P-61 | Aktualne. Przy 30 kl./s ściana nie otrzymała uszkodzeń. Przy 120 kl./s nastąpiło odbicie i spadek wytrzymałości z 1000 do około 969. |
| P-63 | Aktualne. Część budynku w prasie nadal powoduje wyjątek odczytu `info`; kontrolna puszka została zgnieciona. |
| P-64 | Aktualne. Usunięta w podkroku bryła przekazała sąsiadowi około 2,75 m/s, a nowo dodana nie dostała jeszcze grawitacji. |
| P-80 | Aktualne. Śpiąca bryła się obudziła bez otrzymania prędkości i bez odrzutu dla tłoka. Aktywny odpowiednik przekazał około 1,10 N·s. |
| #437 | Poprawka widoczna w kodzie. Funkcja `dropBuoys()` zwalnia geometrię, materiał i zasoby instancji przy wymianie oraz czyszczeniu granicy. Ponowny pomiar WebGL pozostał do wykonania. [Zmiana w stage](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/labs/shared/stage.js#L100-L105) · [Ścieżki wymiany i czyszczenia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/labs/shared/stage.js#L217-L241). |

### P-98 · Wspólna fizyka · Nowy przedmiot czeka na kontakt z gruzem do końca okna optymalizacji **[średni]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): nowa bryła przerywa okno sąsiadów; zderzenie w pierwszym podkroku w każdej fazie okna, czas okna rozliczony.

- **Kod**  [Wybór odizolowanych brył na podstawie stanu okna](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/behaviors/land/items.js#L399-L445), [wykluczenie brył w rzadszym kroku z par](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/behaviors/land/items.js#L483-L492), [dodanie przedmiotu bez odświeżenia okna](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/behaviors/land/items.js#L558-L570).
- **Przyczyna i skutek**  Jeżeli w chwili wyznaczania okna obok gruzu nic nie było, jest on wyłączany z kontaktów między bryłami. Pojawienie się przedmiotu w zasięgu kolizji w trakcie tego okna nie unieważnia decyzji. Obie bryły mogą przeniknąć głębiej albo minąć się, zanim solver ponownie dopuści parę.
- **Potwierdzenie w Node.js**  Przedmiot dodany już w obszarze kontaktu przekazywał impuls gruzowi dopiero w czwartym podkroku. Przy kroku 1/240 s w obu grupach ten sam ruch wywołał impuls w pierwszym podkroku. W chwili reakcji środki brył zdążyły zbliżyć się o dodatkowe około 5 cm.
- **Propozycja**  Po dodaniu, teleportacji lub zmianie rozmiaru bryły unieważniać izolację sąsiednich brył. Uwzględnić to przy wyborze aktywnych kontaktów i rozliczaniu czasu. Sprawdzić przedmiot dodany w każdej fazie okna.

### P-99 · Wspólna fizyka · Zmiana ręcznego kroku zachowuje poprzednią częstotliwość aktualizacji gruzu **[niski]**

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): długość okna liczona z bieżącego kroku, a zaległy czas doliczany.

- **Kod**  [Wyliczenie i przechowywanie mnożnika kroku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/behaviors/land/items.js#L428-L445), [publiczne wejścia kroku fizyki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/behaviors/land/items.js#L602-L606).
- **Przyczyna i skutek**  Mnożnik `_K` wynika z długości pierwszego kroku. Po przejściu z `stepFixed(1/240)` na `stepFixed(1/60)` zachowuje wartość 4. Bryła z docelowym krokiem 1/60 s aktualizuje się w odstępach około 1/15 s. Zmienia to odstępy kontroli kontaktu i rozkład ruchu. Ścieżka dotyczy ręcznych wywołań o zmiennej długości.
- **Potwierdzenie w Node.js**  Po zmianie ręcznego kroku bryła z `coarseStep: 1/60` zachowała `_K = 4`, przez trzy kolejne wywołania nie zmieniała prędkości i dopiero w czwartym nadrobiła czas. Bryła kontrolna aktualizowała prędkość w każdym wywołaniu.
- **Propozycja**  Jawnie wymagać jednego stałego kroku dla danego świata albo przeliczyć okno po zmianie `h`, z rozliczeniem czasu pozostającego w starym oknie.

## Dalsze ustalenia w 0.193.0

### P-100 · Ta sama bryła ślizga się krócej po przekątnej niż wzdłuż osi

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): tarcie to jeden impuls w płaszczyźnie styku, długości najwyżej μ·N.

- **Kod**  [Ograniczenie składowych tarcia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/behaviors/land/items.js#L355-L360), [odtworzenie impulsu z pamięci kontaktu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/behaviors/land/items.js#L499-L506).
- **Przyczyna i skutek**  Solver przycina osobno dwie składowe impulsu stycznego do `±μ·jn`. Łączny impuls może osiągnąć `√2·μ·jn`. Na jednorodnym płaskim gruncie hamowanie zależy przez to od kierunku ruchu względem osi kontaktu.
- **Potwierdzenie w Node.js**  Sześcian o masie 1 kg i prędkości 15 m/s po kroku 1/240 s tracił od tarcia około 0,02248 m/s wzdłuż osi X i Z oraz 0,03179 m/s pod kątem 45°. Od pomiaru odjęto tłumienie zastosowane przez silnik. Różnica wyniosła około 41%.
- **Propozycja**  Ograniczać długość pary zakumulowanych impulsów do `μ·jn` i nakładać zmianę obu składowych. Stosować ten sam limit przy odtwarzaniu kontaktu. Porównać hamowanie i spoczynek na płaszczyźnie dla kilku kątów.

### P-101 · Literówka w warunku może uruchomić regułę przy starcie

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): razem z P-49.

- **Kod**  [Rozpoznanie i odfiltrowanie warunków](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/rules.js#L39-L43), [normalizacja `if`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/rules.js#L82-L89), [sprawdzenie reguły przed wykonaniem](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/rules.js#L162-L175).
- **Przyczyna i skutek**  Normalizacja usuwa nierozpoznane warunki z `if`. Jeżeli odpadną wszystkie, reguła działa bezwarunkowo. Usunięty wpis znika również z danych, które sprawdza Doktor sceny. Dotyczy też listy, w której jeden błędny warunek był konieczny obok poprawnych.
- **Potwierdzenie w Node.js**  Przy `keys = 0` warunek `{var: 'keys', op: '>=', value: 1}` blokował przyznanie nagrody. Po zamianie klucza `var` na `vra` ta sama reguła przyznawała nagrodę natychmiast. `checkRules()` w obu przypadkach zwracał pustą listę.
- **Propozycja**  Odrzucać lub wyłączać regułę do czasu poprawienia któregokolwiek nieprawidłowego elementu jawnego `if`. Przypisać diagnostyce nazwę reguły i indeks warunku. Zachować brak `if` jako poprawny zapis reguły bezwarunkowej.

### P-102 · Wybór w oknie dialogowym nie uruchamia reguły `when.choice`

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): zdarzenie wyboru niesie numer i tekst odpowiedzi, reguła przyjmuje jedno i drugie; zamknięcie okna to nie wybór.

- **Kod**  [Przykład w dokumentacji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/docs/scene/rules.md#L80-L85), [argument zdarzenia dialogu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/gameui.js#L233-L236), [przekazanie do szyny](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/engine/play-ui.js#L28-L34), [dopasowanie w regułach](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/rules.js#L238-L241).
- **Przyczyna i skutek**  Dokumentacja pokazuje wybór po tekście, np. `{"choice":"Tak"}`. UI przekazuje indeks liczbowy, a normalizacja reguł traktuje zadeklarowany wybór jak tekst, także gdy podano liczbę. Ścisłe porównanie nie dopasuje ani tekstu odpowiedzi, ani liczbowego indeksu wpisanego w regule.
- **Potwierdzenie w Node.js**  Przekazanie `{choice: 0}`, czyli argumentu pierwszej odpowiedzi z UI, pozostawiło zmienną testową na 0 dla deklaracji `"Tak"` i `0`. Tekstowe zdarzenie `{choice: "Tak"}` uruchomiło regułę kontrolną.
- **Propozycja**  Zachować indeks dla wywołujących `ui.say()` i przenieść tekst wybranej odpowiedzi w osobnym polu zdarzenia. W regułach obsłużyć udokumentowane dopasowanie i wykluczyć zdarzenia zamknięcia dialogu bez wyboru. Przy dodawaniu identyfikatorów wyboru określić zachowanie dla identycznych lub tłumaczonych etykiet.

### P-103 · Doktor uznaje przebieg z błędem startu za podstawę diagnozy zawieszenia

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): zawieszenie jest przypisane zapisowi tylko wtedy, gdy czysty start nie miał błędów.

- **Kod**  [Rejestrowanie błędów strony](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/tools/quality/browser.mjs#L110-L120), [zapis podstawy porównania i klasyfikacja](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/tools/quality/browser.mjs#L128-L141).
- **Przyczyna i skutek**  Jeżeli karta ładowania zniknie, przebieg `clean` zasila `cleanOk` także po wyjątku w kodzie startowym. Późniejsze przekroczenie czasu w `values` może wówczas otrzymać `browser/hang` z wyjaśnieniem, że strona startuje z czystym magazynem. Sam przebieg kontrolny zawiera już błąd, więc Doktor nie ma potwierdzenia prawidłowego startu.
- **Potwierdzenie w Node.js**  Uruchomiłem rzeczywisty `runBrowser()` z kontrolowanym interfejsem Playwright. W pierwszej próbie `clean` zakończył się ze statusem `ok` i jednym `browser/pageerror`. `values` zgłosił `browser/hang`, tak samo jak w próbie z bezbłędnym `clean`. W obu testach `values` dwukrotnie przekroczył limit.
- **Propozycja**  Rozróżnić zniknięcie karty od potwierdzonego bezbłędnego startu. Jeśli próba kontrolna ma błąd startowy, przy kolejnej rejestrować jej własne zdarzenia i timeout bez przypisywania przyczyny zapisanym danym.

### P-104 · Grafika AUTO nie odzyskuje jakości przy limicie klatek

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): przy równych klatkach AUTO próbuje wyższej jakości i wycofuje się, gdy zwalnia; nieudana próba wydłuża czas do następnej.

- **Kod**  [Odrzucanie klatek przez limiter](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/engine/world.js#L313-L322), [czas klatki i progi presetu AUTO](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/render/auto-graphics.js#L18-L34), [progi automatycznej rozdzielczości](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/render/sea/look.js#L233-L241).
- **Przyczyna i skutek**  Adaptacja mierzy odstęp między dopuszczonymi klatkami, w tym czas czekania narzucony przez limiter. Przy celu 60 FPS i limicie 60 FPS odbudowa rozdzielczości wymaga średniego odstępu poniżej około 13,3 ms, a podniesienie presetu poniżej 11,7 ms. Limiter dopuszcza klatki dopiero po około 15,7 ms. Jeżeli obciążenie już spadło, obraz może nadal pozostać na obniżonym poziomie.
- **Potwierdzenie w Node.js**  Rzeczywiste moduły AUTO i `AutoResolution` z symulowanym zegarem po wolnym okresie zeszły do 0,5× i presetu `min`. Przy następnych 90 s szybkich klatek i limicie 60 FPS zostały na 0,5× i `min`. Bez limitu doszły do 1× i `max`. Test odwzorowuje warunek przyjęcia klatki, bez pomiarów sprzętowych.
- **Propozycja**  Rozdzielić budżet pracy renderera od przerwy wymuszonej przez limiter. Przy ograniczonej częstotliwości oprzeć powrót jakości na zmierzonym czasie pracy albo ostrożnie próbować wyższego poziomu, z wycofaniem po pogorszeniu płynności.

### P-105 · Doktor pomija wyjątki z końcowego wczytania prawidłowego zapisu

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): po ostatnim wczytaniu jest ta sama chwila na klatki i odczyt wyjątków.

- **Kod**  [Bufor zdarzeń wyjątku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/tools/quality/saves.mjs#L19-L24), [kontrola po uszkodzonych danych i ostatnie przywrócenie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/tools/quality/saves.mjs#L49-L73).
- **Przyczyna i skutek**  Każde wczytanie zmienionych danych ma okno na wykonanie kilku klatek i odczyt bufora `pageerror`. Końcowa próba z poprawnymi danymi sprawdza tylko wartość zwracaną przez `restore()` i od razu zamyka kontekst. Wyjątek ze zdarzenia strony po odtworzeniu może zostać pominięty, mimo że końcowa próba służy wykryciu popsutego stanu gry.
- **Potwierdzenie w Node.js**  Rzeczywisty `probeSaves()` z kontrolowanym interfejsem Playwright dostał `pageerror` przy ostatnim przywróceniu oraz jednocześnie wynik sukcesu. Narzędzie zamknęło kontekst i zwróciło pustą listę zgłoszeń, identyczną jak dla przebiegu bez wyjątku.
- **Propozycja**  Po ostatnim `restore()` oczekiwać porównywalnego okna stabilizacji albo kilku potwierdzonych klatek. Zarejestrować zebrane wyjątki jako błąd końcowej ścieżki poprawnego zapisu.

### P-106 · Limiter traci część klatek na ekranach z niedopasowanym odświeżaniem

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): limit liczy terminy klatek, więc 60 daje 60 także na ekranie 75 i 144 Hz.

- **Kod**  [Przyjęcie klatki i aktualizacja jej czasu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/engine/world.js#L313-L322), [dostępne wartości limitu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/core/graphics-options.js#L38-L42).
- **Przyczyna i skutek**  Po każdej narysowanej klatce limiter rozpoczyna odmierzanie od rzeczywistej chwili tej klatki. Zaokrąglenie do kolejnego wystąpienia `requestAnimationFrame` kumuluje się w każdej iteracji. Nawet przy dostatecznej wydajności ustawienie 60 może dać około 48 klatek na ekranie 144 Hz i około 37,5 na ekranie 75 Hz. Obniżony rytm wejścia do gry wpływa także na pomiar grafiki AUTO.
- **Potwierdzenie w Node.js**  Przez 10 s symulowanych równych znaczników czasu oryginalny warunek przyjął średnio 48 kl./s dla 144 Hz i limitu 60, 72 kl./s dla 144 Hz i limitu 120 oraz 37,5 kl./s dla 75 Hz i limitu 60. Dla 120 Hz i limitu 60 wynik był równy 60.
- **Propozycja**  Planować kolejne chwile rysowania w oparciu o docelowy interwał i przenosić niedopasowanie na następną klatkę. Przy dłuższych przerwach ograniczyć nadrabianie zaległości. Sprawdzić kombinacje, w których odświeżanie nie jest wielokrotnością limitu.

### P-107 · Uszkodzony wpis zapisu może przepiąć chwytak na inny przedmiot

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): razem z P-46.

- **Kod**  [Filtrowanie listy podczas normalizacji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/save.js#L70-L82), [odtworzenie i rozwiązywanie indeksów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/engine/game-save.js#L31-L48), [zapis i odczyt stanu chwytaka](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/behaviors/land/grapple.js#L309-L320).
- **Przyczyna i skutek**  Zapisane stany chwytaka i innych zachowań odwołują się do indeksów listy przedmiotów. `normalizeSave()` usuwa błędne wpisy przez `filter()` i przesuwa kolejne pozycje, podczas gdy zapisane odwołania zachowują poprzednie indeksy. Może to przypisać chwytakowi inną bryłę bez ostrzeżenia.
- **Potwierdzenie w Node.js**  W prawdziwych `normalizeSave()` i `applySave()` odczyt indeksu 1 wskazywał drugą z trzech brył. Po uszkodzeniu pozycji pierwszej bryły, przy zachowanym indeksie 1, ta sama procedura przekazała zachowaniu trzecią bryłę. Lista ostrzeżeń pozostała pusta.
- **Propozycja**  Zachować pozycje odrzuconych wpisów jako jawne puste miejsca i ostrzegać o nierozwiązanym odwołaniu. Przy kolejnej wersji formatu rozważyć trwałe identyfikatory dla przedmiotów i zgodny odczyt starszych indeksów.

### P-108 · Błąd serializacji zachowania może nadpisać zapis niepełnym stanem

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): błąd zbierania stanu zwraca nieudany zapis z nazwą obiektu, slot zostaje nietknięty.

- **Kod**  [Przechwycenie wyjątku w `collectSave()`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/engine/game-save.js#L52-L65), [nadpisanie slotu i sygnalizacja sukcesu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/engine/play.js#L164-L179).
- **Przyczyna i skutek**  Gdy `run.save()` rzuci wyjątek, zbieranie pomija stan tego zachowania i zapisuje ostrzeżenie w dzienniku. Zapis nadal zwraca sukces i zastępuje zawartość slotu. Gracz może stracić ostatni kompletny zapis, a po odczycie pominięte zachowanie zacznie od stanu początkowego.
- **Potwierdzenie w Node.js**  Przejście przez funkcję zapisu z rzeczywistymi `collectSave()` i `createSaveStore()` zapisało tylko pierwszy z dwóch obiektów po wyjątku drugiego. Wynik publicznej funkcji to `ok: true`, a dziennik zawierał ostrzeżenie i informację o sukcesie. Próba kontrolna zapisała oba stany.
- **Propozycja**  Przenosić błąd serializacji do wyniku operacji przed zapisem do magazynu. Pozostawić dotychczasową zawartość slotu i podać nazwę obiektu. Jeżeli w przyszłości potrzebny będzie świadomy zapis częściowy, nadać mu jawny tryb i wynik.

### P-109 · Numery slotów z zerem z przodu zapisują dane poza ekranem zapisów

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): przy zapisie i wczytaniu przechodzą tylko „1”…„9”, „quick” i „auto”; dawny „01” pokazuje się jako slot 1.

- **Kod**  [Walidacja argumentu i zapis pod podanym kluczem](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/engine/play.js#L164-L175), [lista slotów w UI](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/engine/play.js#L221-L227), [klucz w magazynie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/save.js#L92-L100).
- **Przyczyna i skutek**  Sprawdzenie zakresu porównuje `+slot`, ale do magazynu trafia napis z argumentu. `"01"` przechodzi jako numer 1 i tworzy oddzielny slot. Ekran wyświetla kanoniczne numery `"1"`, `"2"` itd., więc użytkownik nie widzi tak zapisanego stanu pod oczekiwaną pozycją.
- **Potwierdzenie w Node.js**  `save('01')` zwróciło sukces, magazyn wypisał slot `"01"`, a `read('1')` nie odnalazło zapisu.
- **Propozycja**  Używać jednej walidacji numeru przy zapisie i odczycie. Odrzucać niekanoniczne etykiety albo normalizować je przed użyciem klucza. Rozstrzygnąć dostęp do wcześniej zapisanych wariantów, gdy obie postacie już istnieją.

### P-110 · Escape pozostawia otwarty dialog

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): Esc zamyka rozmowę z wynikiem −1. Menu i okna zamyka dopiero następny Esc.

- **Kod**  [Deklarowana obsługa Escape](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/docs/labs/gameui.md#L195-L197), [rozpoznanie klawiszy w aktywnym dialogu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/gameui.js#L242-L256).
- **Przyczyna i skutek**  Przy aktywnym dialogu handler kończy się przed gałęzią Escape. W dialogu z opcjami klawiatura obsługuje cyfry, a w dialogu bez opcji Enter i spację. Escape nie wywołuje procedury zamknięcia ani nie zatrzymuje domyślnej obsługi.
- **Potwierdzenie w Node.js**  Uruchomiłem niezmieniony handler z aktywnym dialogiem. Escape nie uruchomił callbacku i nie został przejęty. W tym samym dialogu klawisz 1 uruchomił callback z indeksem 0.
- **Propozycja**  Obsłużyć Escape wewnątrz gałęzi aktywnego dialogu i zakończyć dialog wynikiem `-1`. Zatrzymać przejście do innych skrótów dla tego samego naciśnięcia.

### P-111 · Cyfra wybiera odpowiedź w dialogu i jednocześnie wykonuje akcję gracza

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): gdy dialog czeka na wybór, cyfry są jego.

- **Kod**  [Skróty akcji gracza](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/engine/play.js#L86-L92), [cyfry w dialogu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/gameui.js#L242-L249), [uruchomienie nakładki po rejestracji skrótów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/engine/play.js#L330-L337).
- **Przyczyna i skutek**  Obydwa moduły słuchają globalnego `keydown`. Handler akcji gracza nie weryfikuje aktywnego dialogu, a `preventDefault()` w żadnym z nich nie zatrzymuje drugiego nasłuchu. Wybór odpowiedzi może więc jednocześnie uruchomić pierwszą akcję aktywnego obiektu, np. jego przełącznik lub mechanizm.
- **Potwierdzenie w Node.js**  Niezmienione ciała obu handlerów uruchomione w kolejności rejestracji dla jednego `keydown` z cyfrą 1 wykonały akcję obiektu i callback odpowiedzi 0. Z samym handlerem dialogu wykonana została tylko odpowiedź.
- **Propozycja**  Wprowadzić jawne przejęcie klawiszy przez aktywny dialog. Handler gry powinien pomijać cyfry, gdy dialog obsługuje wybór. Przy wspólnym dyspozytorze przyznać dialogowi pierwszeństwo i przekazać klawisz do gry dopiero po odrzuceniu go przez UI.

### P-112 · Czas oczekiwania reguły jest skracany o część klatki

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): to samo co P-84: czas skutków nie zależy od podziału na klatki.

- **Kod**  [Natychmiastowe rozpoczęcie skutków](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/rules.js#L162-L175), [odejmowanie kroku od oczekiwania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/rules.js#L177-L188), [kolejność w klatce reguł](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/rules.js#L273-L288).
- **Przyczyna i skutek**  Klatka najpierw aktualizuje czas i uruchamia nową regułę, po czym odejmuje pełne `dt` również od świeżo rozpoczętego `wait`. Przy kolejnych oczekiwaniach dzieje się odwrotność: nadwyżka po przekroczeniu końca poprzedniego `wait` przepada. Czas wykonania zależy od podziału na klatki.
- **Potwierdzenie w Node.js**  Reguła wyzwolona dokładnie w t = 1,00 s wykonała skutek po `wait: 0.1` już o t = 1,05 s. W osobnej próbie dwa kolejne odcinki po 0,04 s uruchomione przy starcie nie zakończyły się nawet o t = 0,09 s przy krokach 0,05, 0,03 i 0,01 s.
- **Propozycja**  Zapisywać bezwzględny termin wznowienia w czasie gry albo odliczać wyłącznie czas upływający od rozpoczęcia danego oczekiwania. Przy kolejnych oczekiwaniach przenosić nadwyżkę i zachować zgodność ze starszymi zapisami.

### P-113 · Oczekująca reguła może wykonać skutek po ogłoszeniu wyniku gry

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): to samo co P-85: po ogłoszeniu wyniku liczby gry się nie zmieniają.

- **Kod**  [Przetwarzanie czekających efektów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/rules.js#L177-L196), [wejściowy warunek zakończenia i końcowy przebieg kolejki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/rules.js#L273-L288), [znaczenie `end: 'stop'`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/docs/scene/rules.md#L135-L138).
- **Przyczyna i skutek**  Warunek końca w `drain()` jest sprawdzany po wykonaniu efektu. Gdy wygrana nastąpi podczas klatki, końcowy `drain(dt)` może jeszcze wykonać po jednym skutku z gotowych kolejek. Zmienia to stan po wysłaniu zdarzenia `win` i przygotowaniu wyniku.
- **Potwierdzenie w Node.js**  Reguła startowa czekała 0,1 s przed zmianą zmiennej z 0 na 1. Niezależna reguła ogłosiła wygraną w t = 0,1 s, a zmienna wzrosła do 1 w tej samej klatce już po ogłoszeniu wyniku, mimo domyślnego `end: 'stop'`.
- **Propozycja**  Sprawdzać zakończenie przed pobraniem i wykonaniem kolejnego efektu. Przy `stop` lub przejściu do następnej sceny zakończyć obsługę oczekujących kolejek. Zachować udokumentowane zachowanie trybu `live`.

### P-114 · Limit zgłoszeń Doktora zapisu nie zatrzymuje prób następnych pól

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): limit kończy obie pętle, a dobry zapis jest sprawdzany zawsze.

- **Kod**  [Pętle po polach i rodzajach próby](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/tools/quality/saves.mjs#L42-L46), [rejestrowanie błędów i warunek limitu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/tools/quality/saves.mjs#L55-L67).
- **Przyczyna i skutek**  Po osiągnięciu sześciu zgłoszeń zwykłe `break` kończy tylko wewnętrzną pętlę po rodzajach próby. Każde następne pole nadal dostaje pierwszą próbę i może dopisać kolejne zgłoszenie. Zwiększa to czas i rozmiar raportu oraz przypadkowo zmienia pokrycie rodzajów po osiągnięciu limitu.
- **Potwierdzenie w Node.js**  Rzeczywisty `probeSaves()` z interfejsem testowym zwrócił 16 zgłoszeń w 16 próbach dla 12 pól, gdy każda próba zgłaszała jeden wyjątek. Prawidłowy zapis kontrolny nadal został wczytany na końcu.
- **Propozycja**  Rozdzielić budżet prób od limitu wpisów. Jeżeli sześć błędów ma kończyć test zmienionych danych, przerwać obie pętle i zachować końcową kontrolę prawidłowego zapisu. Jeżeli celem jest wyłącznie krótszy raport, agregować kolejne przypadki w liczniku.

## Dalsza kontrola wersji 0.193.0 od P-115

### P-115 · Zapis po wymuszeniu pogody nie odtwarza dalszej sekwencji

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): zapis trzyma stan cyklu (kolejka pogód i miejsce w losowaniu), a prognoza liczy się na kopii.

- **Kod**  [Zapis i odtwarzanie wymuszeń](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/weather.js#L49-L62), [generowanie prognozy i wymuszenie przejścia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/envs/sky/weather-cycle.js#L102-L129).
- **Przyczyna i skutek**  Gdy `force(id)` sam losuje długość przejścia, zapis pamięta wylosowaną liczbę, a odczyt przekazuje ją jako parametr i pomija to losowanie. Stan generatora po odczycie jest inny. Dodatkowo odczyt prognozy przygotowuje kolejne odcinki, zużywając losowania. Wymuszenie usuwa tak przygotowane odcinki, a odczyt zapisu nie wie, że użytkownik wcześniej sprawdził prognozę.
- **Potwierdzenie w Node.js**  Przed zapisem dla ziarna 42 po wymuszeniu burzy bez podania czasu kolejne typy to burza, deszcz, zachmurzenie i deszcz. Po wczytaniu to burza, deszcz, przejaśnienia i bezchmurnie. Podanie czasu jawnie odtwarzało sekwencję w próbie bez wcześniejszego podglądu prognozy, lecz po podglądzie prognozy przed wymuszeniem sekwencje znów się różniły.
- **Propozycja**  Zapisywać stan generatorów razem z kolejką pogody albo przechowywać dane wystarczające do wiernego odtworzenia harmonogramu. Prognozę liczyć na kopii stanu generatora i kolejki. Dodać próby zapisu dla wymuszenia z czasem i bez oraz z odczytem prognozy przed wymuszeniem.

### P-116 · Na pauzie nadal można przestawić zapamiętaną dźwignię gazu

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): na pauzie i w menu sterowanie stoi: klawisze puszczone, dźwignia, podwozie i klapy bez zmian.

- **Kod**  [Przyjmowanie klawiszy i integracja dźwigni](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/engine/input.js#L17-L34), [odczyt wejścia przed rozpoznaniem pauzy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/engine/play.js#L395-L411).
- **Przyczyna i skutek**  Klatka odczytuje wejście również wtedy, gdy symulacja stoi. `input.read(dt)` zmienia położenie zapamiętywanej dźwigni, a obsługa klawiszy przełącza także podwozie lub klapy. Po wznowieniu pojazd może dostać nastawę zmienioną jeszcze na pauzie.
- **Potwierdzenie w Node.js**  Faktyczny moduł wejścia wraz z kontrolowaną klatką w stanie pauzy po jednej sekundzie odczytów z przytrzymanym W zmienił dźwignię z 0,20 na 0,70. Zegar gry pozostał na 0. Po puszczeniu W następny odczyt nadal zwracał 0,70.
- **Propozycja**  Przetwarzać sterowanie pojazdem wyłącznie w trybie, w którym pojazd jest sterowalny. Przy wejściu w menu lub pauzę zwalniać trzymane klawisze, zachowując położenie dźwigni. Przełączenia zostawiać wyłączone do wznowienia.

### P-117 · Precyzja liczby poza zakresem zatrzymuje aktualizację HUD

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): `digits` tylko całkowite 0–6, inna wartość — jak brak pola.

- **Kod**  [Normalizacja danych HUD](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/gameui.js#L77-L87), [formatowanie liczb i pętla aktualizacji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/hud.js#L40-L43), [wywołanie aktualizacji wszystkich widżetów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/hud.js#L81-L90).
- **Przyczyna i skutek**  Normalizacja nie sprawdza `digits`, a widżet przekazuje to pole bezpośrednio do `toFixed()`. Wartość spoza zakresu 0–100 wyrzuca `RangeError` przy pierwszej liczbowej wartości i przerywa aktualizowanie dalszych widżetów.
- **Potwierdzenie w Node.js**  Rzeczywisty `createHud()` z izolowanym DOM zaktualizował widżety dla `digits: 2`. Dla `digits: -1` i `101` aktualizacja zgłosiła wyjątek w formatterze pierwszego widżetu.
- **Propozycja**  Normalizować precyzję do niewielkiego zakresu liczb całkowitych uzasadnionego przez UI. Dla błędnego pola użyć domyślnej precyzji i przekazać diagnostykę przy wczytaniu definicji.

### P-118 · Rozgałęzienie daje premię mimo komunikatu, że efekt jest ignorowany

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): premie rozgałęzień nie są liczone, tak jak mówi lekarz.

- **Kod**  [Automatyczne otwieranie rozgałęzień](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/tree/tree.js#L89-L98), [sumowanie efektów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/tree/tree.js#L130-L137), [diagnostyka `hub-cost`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/tree/tree.js#L192-L203).
- **Przyczyna i skutek**  Po otwarciu rodzica silnik dodaje rozgałęzienie do posiadanych węzłów i uwzględnia jego efekt. Doktor drzewek informuje, że koszt i efekt rozgałęzienia nie są używane. Projektant może więc zostawić na rozgałęzieniu pole, które faktycznie zmienia stan rozgrywki.
- **Potwierdzenie w Node.js**  Rozgałęzienie pod rdzeniem z efektem `power: 5` automatycznie dało tę premię. `checkTree()` zgłosił `hub-cost` z komunikatem o nieużywaniu efektu.
- **Propozycja**  Uzgodnić kontrakt rozgałęzień. Jeśli mogą dawać premię, poprawić diagnostykę i dokumentację. Jeśli są wyłącznie połączeniem, pominąć ich efekt przy obliczaniu stanu i sprawdzić istniejące drzewka przed zmianą zachowania.

### P-119 · Automatyczne dodanie rdzenia może stworzyć drugie ID `core`

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): dodany rdzeń dostaje wolne id (`core-2`…), węzeł o id „core” zostaje zwykłym węzłem.

- **Kod**  [Usuwanie duplikatów i późniejsze dodanie rdzenia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/tree/tree.js#L49-L64), [indeksowanie i stan początkowy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/tree/tree.js#L73-L94).
- **Przyczyna i skutek**  Normalizacja sprawdza duplikaty przed dołożeniem domyślnego rdzenia. Jeżeli import zawiera zwykłe ulepszenie o ID `core` i nie ma węzła typu `core`, mechanizm dodaje drugi wpis pod tą samą nazwą. Inicjalizacja przyznaje poziom rdzeniowi, lecz mapa węzłów przypisuje ten poziom zwykłemu ulepszeniu.
- **Potwierdzenie w Node.js**  Po normalizacji dwa węzły miały ID `core`. `TreeState.node('core')` zwrócił ulepszenie, jego płatny efekt obowiązywał od startu, a dziecko było dostępne do kupienia. Doktor zgłosił duplikat dopiero po utworzeniu tej sprzecznej definicji.
- **Propozycja**  Przy dodaniu rdzenia wybierać wolne ID lub odrzucić konflikt z czytelnym błędem przed użyciem definicji. Ustalić, do którego węzła mają odnosić się istniejące połączenia, jeśli migracja zmienia ID.

### P-120 · Statystyki drzewek liczą drogę przez niedostępne ulepszenie

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): droga w statystykach nie idzie przez „wkrótce”.

- **Kod**  [Blokowanie zakupów oznaczonych `soon`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/tree/tree.js#L100-L119), [wyliczanie ścieżek i kosztu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/tree/tree.js#L164-L188), [kontrola nieosiągalnych węzłów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/tree/tree.js#L215-L219).
- **Przyczyna i skutek**  W statystykach `soon` wyklucza węzeł z listy przedmiotów na sprzedaż, ale algorytm kosztu przechodzi przez niego do potomków. Zablokowany potomek może pojawić się w liczbie zakupów i jako najdroższa oraz najdłuższa dostępna droga.
- **Potwierdzenie w Node.js**  Drzewko rdzeń → przyszłe ulepszenie za 10 → ulepszenie za 100 miało jedno ulepszenie na sprzedaż i najdroższą drogę za 110 według `treeStats()`. `TreeState` trzymał potomka w stanie `locked`, a Doktor zgłosił go jako `unreachable`.
- **Propozycja**  Wspólnie obliczać osiągalność dla diagnostyki i statystyk. Jeśli potrzebny jest koszt planowanych gałęzi, wyświetlać go jako osobny wynik z uwzględnieniem niedostępnych węzłów.

### P-121 · Spóźniony wynik malowania tła trafia do zamkniętego drzewka

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): wynik ma numer prośby: spóźniony i ten po zamknięciu widoku przepada.

- **Kod**  [Obietnica malowania i odłączenie obserwatora](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/tree/background.js#L10-L32), [callback przebudowy i zamykanie widoku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/gameui/gameui.js#L180-L190).
- **Przyczyna i skutek**  `dispose()` odpina wyłącznie nasłuch zmian magazynu. Rozpoczęte malowanie dalej spełni obietnicę i wywoła `onChange()`. Dla wariantu płytki callback uruchamia `layout()` na widoku, który został zamknięty. Po ponownym zapisaniu obrazu pod tą samą nazwą stary wynik może też przejść kontrolę aktualności po samej nazwie.
- **Potwierdzenie w Node.js**  Rzeczywisty `backgroundWatcher()` z odroczonym rendererem testowym wywołał callback po `dispose()`. Po dwóch odczytach tej samej nazwy z różnymi zapisanymi obrazami callback otrzymał oba wyniki, w tym stary po żądaniu nowego.
- **Propozycja**  Śledzić numer żądania i stan zamknięcia obserwatora. Ignorować wyniki starszego żądania oraz wszystkie po zamknięciu. Współdzieloną obietnicę obrazu można zachować dla innych widoków.

### P-122 · Instalowanie zasobu może nadpisać wersję użytkownika przez różnicę w nazwie

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): to samo co P-83: zasób użytkownika nie jest nadpisywany.

- **Kod**  [Odczyt po dokładnej nazwie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/assets.js#L122-L124), [normalizacja nazwy przy zapisie i instalowaniu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/assets.js#L126-L142).
- **Przyczyna i skutek**  `installAssets()` sprawdza istnienie zasobu po podanej nazwie. `saveAsset()` przycina białe znaki i ogranicza długość do 40 znaków. Instalacja może więc uznać zasób za brakujący, a następnie nadpisać istniejący wpis pod znormalizowaną nazwą. Dotyczy też dwóch długich nazw o tym samym prefiksie po obcięciu.
- **Potwierdzenie w Node.js**  W izolowanym magazynie zapisałem własny obraz jako `Asset` z ziarnem 14. Instalacja obrazu ` Asset ` z ziarnem 15 zwróciła pustą listę niepowodzeń i zmieniła istniejący `Asset` na ziarno 15.
- **Propozycja**  Obliczać klucz docelowy przed sprawdzaniem istnienia. Używać tej samej normalizacji przy instalacji i zapisie, tak żeby wariant nazwy nie omijał ochrony istniejącego zasobu.

### P-123 · Historia Doktora scala różne błędy HTTP na tej samej stronie

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): nieudane żądania mają w kluczu kod i ścieżkę.

- **Kod**  [Normalizacja komunikatów i klucz zgłoszenia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/tools/quality/history.mjs#L17-L20), [scalanie wyników i ustalenie, co zniknęło](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/tools/quality/history.mjs#L36-L54), [tworzenie komunikatu z kodem i adresem](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/tools/quality/browser.mjs#L110-L115).
- **Przyczyna i skutek**  Historia usuwa wszystkie liczby z komunikatu. Tym samym usuwa rozróżnienie między kodami odpowiedzi i nazwami numerowanych zasobów. Dwie różne awarie stają się jednym wpisem. Jeśli naprawiono jedną, historia może przedstawić obie jako jeden trwający problem.
- **Potwierdzenie w Node.js**  `404 generated/scene1.json` i `500 generated/scene2.json` na tej samej stronie utworzyły jedno nowe zgłoszenie z liczbą wystąpień 2. Kolejny przebieg z samym drugim błędem dał jedno zgłoszenie trwające i zero naprawionych.
- **Propozycja**  Budować klucz z rodzaju zdarzenia, kodu odpowiedzi i ścieżki zasobu. Odcinać wyłącznie zmienną część adresu serwera lub inne jawnie oznaczone dane pomiarowe. Dodać do samosprawdzenia dwa różne zasoby z liczbami w nazwach.

### P-124 · Odtwarzacz zapisuje wadliwy projekt, który później przerywa budowę galerii

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): pusty wpis na liście napisów to napis domyślny; w galerii każdy wpis jest sprawdzany osobno, a uszkodzony ma swoją kartę i da się go usunąć.

- **Kod**  [Normalizacja napisów i projektu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/render/film/edit.js#L86-L106), [odczyt galerii i import projektu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/tools/player/player.js#L188-L208).
- **Przyczyna i skutek**  Import zapisuje poprawny składniowo JSON przed sprawdzeniem struktury projektu. Przykładowo pusty wpis `null` na liście napisów powoduje wyjątek podczas normalizacji. Wywołania odtwarzania i budowy galerii są asynchroniczne i nie są oczekiwane w bloku obsługi błędów importu. Wadliwy wpis pozostaje na liście i może zablokować galerię przy każdym jej odświeżeniu.
- **Potwierdzenie w Node.js**  Przejście przez funkcję importu z rzeczywistym normalizowaniem zapisało projekt z `titles: [null]`. Obie późniejsze ścieżki zwróciły błąd odczytu `text`, a komunikat importu pozostał pusty. Próba kontrolna z pustym wpisem na liście ujęć została znormalizowana.
- **Propozycja**  Sprawdzać projekt przed zapisaniem go do listy, oczekiwać zakończenia asynchronicznych czynności i pokazać błąd importu. W galerii obsługiwać normalizację osobno dla każdego wpisu, żeby wadliwy zapis dało się rozpoznać i usunąć bez blokowania pozostałych.

### P-125 · Wczytanie pogody może przesunąć jej zegar poza czas zapisany w grze

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): wymuszenia późniejsze niż czas zapisu są pomijane.

- **Kod**  [Przewijanie wyłącznie naprzód](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/weather.js#L16-L25), [filtrowanie i odtwarzanie wymuszeń](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/weather.js#L57-L63).
- **Przyczyna i skutek**  Odczyt dopuszcza czas wymuszenia większy od zapisanego `elapsed`. Po odtworzeniu takiego wpisu końcowa korekta jest ujemna, a `advance()` ją pomija. Przyszłe wymuszenie zaczyna działać od razu, a kolejny zapis utrwala przesunięty zegar.
- **Potwierdzenie w Node.js**  Odczyt `elapsed: 3` z wymuszeniem burzy w t = 20 s rozpoczął przejście do burzy. Następny zapis miał już `elapsed: 20`.
- **Propozycja**  Ustalić poprawny czas końcowy przed odtwarzaniem. Odrzucać albo jawnie pomijać wpisy z przyszłości i sprawdzać, czy wynikowy zegar zgadza się z zapisem.

### P-126 · Odrzucone polecenie pogody może włączyć wyłączony cykl

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): odrzucone wymuszenie nie włącza cyklu.

- **Kod**  [Tworzenie cyklu przed wykonaniem polecenia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/scene/weather.js#L49-L55), [sprawdzanie argumentów wymuszenia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/envs/sky/weather-cycle.js#L122-L129).
- **Przyczyna i skutek**  Przy zasobie bez aktywnego cyklu `force()` od razu przypisuje nowy cykl, a dopiero potem sprawdza pogodę i długość przejścia. Po błędzie cykl pozostaje przypisany i zaczyna działać w następnych klatkach.
- **Potwierdzenie w Node.js**  Przy zasobie z cyklem wyłączonym wybór nieistniejącej pogody zgłosił błąd, lecz odczyt `on` zmienił się z `false` na `true`. Bez próby wymuszenia cykl pozostał wyłączony.
- **Propozycja**  Uruchamiać próbę na tymczasowym cyklu i przypisywać go do sceny dopiero po przyjęciu polecenia. Sprawdzić nieznany typ pogody i czas przejścia poza zakresem.

### P-127 · Dwie klatki kluczowe oddalone o 1 ms są różnie traktowane zależnie od czasu

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): czas klucza to pełne milisekundy, a „ta sama chwila” znaczy to samo przy wczytaniu, szukaniu i wstawianiu.

- **Kod**  [Zaokrąglenie i łączenie kluczy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/render/film/anim.js#L9-L16), [wstawianie i wyszukiwanie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/render/film/anim.js#L36-L42).
- **Przyczyna i skutek**  Po zaokrągleniu kluczy do milisekund kod porównuje ułamki binarne z progiem 0,001 s. Matematycznie równe różnice o 1 ms wypadają po różnych stronach progu. Wstawianie stosuje dodatkowo przeciwną stronę nierówności, więc może usunąć klucz, którego wyszukiwanie nie znalazło.
- **Potwierdzenie w Node.js**  Normalizacja `[0, 0.001]` zachowała dwa klucze, a `[1, 1.001]` jeden. Wyszukanie klucza 0 dla czasu 0,001 zwróciło brak, ale wstawienie klucza w 0,001 usunęło klucz 0.
- **Propozycja**  Sprowadzić czasy do całkowitych milisekund i używać tej samej definicji tożsamości klatki podczas normalizacji, wstawiania i wyszukiwania. Jeśli obie chwile mają być odrębne, łączyć tylko identyczne milisekundy.

### P-128 · Całkowanie skoku prędkości dodaje drogę w chwili skoku

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): skokowa prędkość jest całkowana dokładnie, prostokątami między kluczami.

- **Kod**  [Próbkowanie skokowe](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/render/film/anim.js#L18-L26), [całkowanie metodą Simpsona](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/render/film/anim.js#L43-L52), [przeznaczenie całki dla ruchu auta](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/docs/labs/film-studio.md#L51-L55).
- **Przyczyna i skutek**  Całkowanie włącza do poprzedniego przedziału próbkę z prawego końca już po skoku. Przy wartościach skokowych przypisuje część nowej prędkości do odcinka przed skokiem i powoduje niedokładność położenia. Tuż przed węzłem i dokładnie na nim może pojawić się skok wyniku całki.
- **Potwierdzenie w Node.js**  Dla prędkości 0 przed 1 s i 6 jednostek/s od 1 s całka wyniosła 0 tuż przed 1 s oraz około 0,00833 dokładnie w t = 1 s, choć droga przy samym przełączeniu nadal wynosi 0. W t = 1,001 s wynik to około 0,01433 zamiast 0,006.
- **Propozycja**  Dla interpolacji `step` liczyć dokładne prostokąty na przedziałach między kluczami. Zachować ciągłość położenia przy skoku prędkości.

### P-129 · Przenikanie dłuższe od ujęcia urywa się przed osiągnięciem pełnej widoczności

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): przejście trwa najwyżej tyle, ile ujęcie, więc kończy się przed następnym cięciem.

- **Kod**  [Niezależna normalizacja czasu ujęcia i przejścia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/render/film/edit.js#L63-L69), [mieszanie po czasie przejścia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/render/film/edit.js#L235-L250), [opis montażu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/docs/labs/film-studio.md#L26-L31).
- **Przyczyna i skutek**  Długość przenikania może przekraczać długość ujęcia, do którego prowadzi. Oś czasu kończy to ujęcie w trakcie mieszania. Przy następnym cięciu obraz przeskakuje, zanim nowe ujęcie stanie się w pełni widoczne.
- **Potwierdzenie w Node.js**  W przypadku ujęcia długości 0,4 s z przenikaniem 2 s udział tego ujęcia tuż przed jego końcem wyniósł około 0,104. Po rozpoczęciu następnego ujęcia udział obrazu bieżącego skoczył do 1.
- **Propozycja**  Ograniczyć przenikanie do dostępnego czasu ujęcia albo zgłosić konflikt w edytorze i określić sposób podglądu. Ujednolicić zachowanie podglądu i eksportu.

### P-130 · Klucze korekcji barwnej nie trafiają do kompozytora filmu

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): kompozytor dostaje korekcję policzoną z kluczy, dla obu stron przenikania.

- **Kod**  [Próbkowanie animacji ujęcia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/render/film/edit.js#L78-L84), [użycie próbkowanego ujęcia przy renderowaniu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/labs/film-studio/engine.js#L66-L74), [przekazanie korekcji do kompozytora](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/labs/film-studio/engine.js#L77-L91), [udokumentowane klucze korekcji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/docs/labs/film-studio.md#L47-L50).
- **Przyczyna i skutek**  `shootOne()` wylicza ujęcie dla bieżącego czasu, ale `renderAt()` przekazuje kompozytorowi `grade` z bazowego opisu ujęcia. Animowana ekspozycja, temperatura lub nasycenie mogą więc zmieniać się w danych osi czasu bez zmian na gotowym obrazie.
- **Potwierdzenie w Node.js**  Dla animacji ekspozycji od 0 do 2 w czasie 2 s `shotAt()` obliczył 1 w połowie ujęcia. Wywołanie kompozytora z badanej ścieżki otrzymało 0.
- **Propozycja**  Przekazywać korekcję z ujęć zwróconych przez `shootOne()` dla obu wejść przenikania. Sprawdzić korekcję pojedynczego ujęcia oraz dwa różne zestawy kluczy w trakcie przenikania.

### P-131 · Płynna interpolacja może wyjść poza dopuszczalne wartości parametrów animacji

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): wartość z krzywej jest przycinana do zakresu parametru, także przy prędkości i trąbie.

- **Kod**  [Przycięcie wartości kluczy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/render/film/anim.js#L9-L16), [wielomian interpolacji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/render/film/anim.js#L23-L33), [przypisanie próbkowanej wartości do ujęcia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/render/film/edit.js#L78-L84), [użycie parametrów obiektywu po próbkowaniu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f/js/labs/film-studio/engine.js#L66-L73).
- **Przyczyna i skutek**  Normalizacja ogranicza wartości samych kluczy. Płynna krzywa Hermite'a może przekroczyć dopuszczalny zakres między kluczami, a `shotAt()` przypisuje wynik bez kolejnego ograniczenia. Dotyczy również parametrów obiektywu i urządzeń, które faktycznie są używane po próbkowaniu.
- **Potwierdzenie w Node.js**  Cztery poprawne klucze ekspozycji 3, −3, −3 i 3 dały wynik −3,75 w połowie środkowego odcinka. Oddzielny tor o zadeklarowanym zakresie 0–1 zwrócił wartości −0,125 lub 1,125 przy odpowiednio odbitych wartościach kluczy.
- **Propozycja**  Dla ograniczonych parametrów użyć krzywej zachowującej zakres lub ograniczyć wynik w miejscu przypisania. Jeśli dla niektórych ścieżek przeregulowanie jest celowe, dopuścić je jawnie w ich definicji.

## Pierwsze ustalenia w 0.194.0

### P-132 · Odrzucona zmiana ustawień gruzu zostawia część nowych progów

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): wszystkie pola sprawdzane przed zmianą.

- **Kod**  [Walidacja i przypisywanie progów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/1a17225f62a64bbc3e77e24bb110d9bdc5d88db8/js/behaviors/land/destruct/world.js#L64-L78), [klasyfikacja nowych odłamków](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/1a17225f62a64bbc3e77e24bb110d9bdc5d88db8/js/behaviors/land/destruct/world.js#L84-L88).
- **Przyczyna i skutek**  `setDebris()` waliduje i przypisuje pola jedno po drugim. Niepoprawne późniejsze pole przerywa operację dopiero po zmianie wcześniejszego progu. Istniejące odłamki zachowują poprzednią klasyfikację, a nowe odłamki dostają już częściowo zmienioną.
- **Potwierdzenie w Node.js**  `setDebris({solidSize: 0.5, all: -1})` zwróciło błąd. Dwa identyczne odłamki utworzone przed wywołaniem i po nim miały odpowiednio `solid: false` i `solid: true`. Późniejsze `setDebris({all: 0})` utrwaliło przypadkowy próg także dla pierwszego.
- **Propozycja**  Sprawdzić cały proponowany zestaw wartości przed zmianą któregokolwiek pola. Dopiero po sukcesie ustawić limit i przeliczyć klasyfikację istniejących brył.

### P-133 · Ustawienie zderzeń grupy pozostaje po zamknięciu świata zniszczeń

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): `dispose()` zdejmuje limit grupy ze wspólnego świata.

- **Kod**  [Ustawienie limitu we współdzielonym świecie brył](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/1a17225f62a64bbc3e77e24bb110d9bdc5d88db8/js/behaviors/land/destruct/world.js#L61-L78), [zamykanie świata](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/1a17225f62a64bbc3e77e24bb110d9bdc5d88db8/js/behaviors/land/destruct/world.js#L282-L298), [obsługa limitu grupy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/1a17225f62a64bbc3e77e24bb110d9bdc5d88db8/js/behaviors/land/items.js#L440-L450).
- **Przyczyna i skutek**  DestructKit ustawia limit pod stałym kluczem `debris` we wspólnym świecie brył. Zamknięcie usuwa odłamki, ale nie zwalnia konfiguracji grupy. Jeśli kolejny świat zniszczeń użyje tego samego świata brył bez opcji, jego odłamki mogą nadal zderzać się między sobą mimo domyślnego wyłączenia.
- **Potwierdzenie w Node.js**  Utworzyłem świat z limitem `all: 10`, zamknąłem go i utworzyłem nowy z domyślną konfiguracją na tym samym `W`. Dwa zbliżające się odłamki nowego świata odbiły się i odwróciły kierunek. W świeżym `W` bez ustawienia grupy para przeszła przez siebie zgodnie z domyślną polityką.
- **Propozycja**  Powiązać konfigurację grupy z właścicielem i wycofywać ją przy zamknięciu. Jeśli kilku właścicieli może działać równocześnie, dać im odrębne grupy lub uchwyty konfiguracji.

### P-134 · Włączenie zderzeń grupy może pozostawić odłamki poza solverem przez kilka kroków

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): zmiana zasad grupy przerywa okno; odbicie w pierwszym kroku.

- **Kod**  [Zastosowanie polityki grupy i zachowanie decyzji o rzadszym kroku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/1a17225f62a64bbc3e77e24bb110d9bdc5d88db8/js/behaviors/land/items.js#L440-L463), [pomijanie brył w rzadszym kroku w testach zderzeń](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/1a17225f62a64bbc3e77e24bb110d9bdc5d88db8/js/behaviors/land/items.js#L497-L509).
- **Przyczyna i skutek**  Zmiana limitu od razu rozszerza listę dozwolonych par, lecz `_coarse` jest aktualizowane dopiero na granicy dotychczasowego okna. Przez resztę okna bryła może być pomijana przez solver par, mimo że nowa polityka przewiduje jej zderzenie. Problem dotyczy zmiany opcji w trakcie pracy lub zmiany liczby aktywnych odłamków.
- **Potwierdzenie w Node.js**  Dwie zachodzące na siebie bryły przy kroku 1/240 s i `coarseStep: 1/60` dostały nową klasyfikację grupy w kroku 5. W krokach 5–7 solver nie zmienił kierunku ich ruchu. Dopiero w kroku 8 straciły `_coarse` i odbiły się.
- **Propozycja**  Przy zmianie listy par natychmiast unieważniać decyzję o izolacji dla dotkniętych brył i rozliczać czas z przerwanego okna. Sprawdzić zmianę opcji i przekroczenie progu uśpienia w każdej fazie okna.

## Dalsza kontrola wersji 0.194.0 od P-135

### P-135 · Oznakowanie przerywane jest systematycznie krótsze od zadeklarowanego

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): kreska zaczyna się i kończy dokładnie w swoim miejscu trasy (3 m), próbki prowadzą ją tylko po łuku.

- **Kod**  [Próbkowanie osi trasy co około 0,5 m](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/1a17225f62a64bbc3e77e24bb110d9bdc5d88db8/js/models/streets/geom.js#L8-L15), [budowa odcinków linii](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/1a17225f62a64bbc3e77e24bb110d9bdc5d88db8/js/models/streets/geom.js#L55-L62).
- **Przyczyna i skutek**  Kreskę składa się wyłącznie z próbek leżących przed granicą końca. Algorytm nie wstawia wierzchołka na samej granicy. Na prostym odcinku przy próbkach co 0,5 m regularna kreska 3 m ma 2,5 m, a odstęp rośnie o 0,5 m. Przy innej długości trasy zmienia się także błąd położenia kolejnych odcinków.
- **Potwierdzenie w Node.js**  Z geometrii StreetKit dla prostej 24 m odczytałem zakresy kreski w metrach: 0–2,5, 6–8,5, 12–14,5 i 18–20,5.
- **Propozycja**  Wyznaczać współrzędne początku i końca każdego przedziału wzdłuż krzywej, a próbki wewnętrzne stosować wyłącznie do odwzorowania zakrętu.

### P-136 · Jednojezdniowa ulica o czterech pasach rysuje tylko linię środkową

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): jedna jezdnia ma linię na każdej granicy pasów. Styl linii — jak dotąd z przekroju.

- **Kod**  [Przekrój jezdni i warunki dodawania linii](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/1a17225f62a64bbc3e77e24bb110d9bdc5d88db8/js/models/streets/street.js#L7-L24), [opis przekroju trasy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/1a17225f62a64bbc3e77e24bb110d9bdc5d88db8/docs/models/streets.md#L25-L29).
- **Przyczyna i skutek**  Dla jezdni bez pasa dzielącego rysowany jest wyłącznie separator na osi. Pętla dodająca oznakowanie między kolejnymi pasami działa tylko dla jezdni z pasem dzielącym. Zwiększenie liczby pasów bez pasa dzielącego poszerza asfalt, ale nie rozdziela pasów tego samego kierunku.
- **Potwierdzenie w Node.js**  Przekrój miejski z czterema pasami i oznakowaniem został zbudowany przez `buildStreet()`. Środki wszystkich elementów oznakowania przerywanego leżały na osi. Nie powstały linie na granicach pozostałych pasów.
- **Propozycja**  Rysować granice pasów na podstawie ich rzeczywistych odsunięć. Zachować odrębny styl separatora kierunków i separatorów pasów tego samego kierunku, jeśli przewiduje go profil.

### P-137 · Skrzyżowanie z przekrojem bez chodników wywołuje wyjątek

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): przekrój bez poboczy buduje skrzyżowanie; naroże zostaje jezdnią.

- **Kod**  [Rysowanie warstw naroża i odczyt ostatniego pasa](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/1a17225f62a64bbc3e77e24bb110d9bdc5d88db8/js/models/streets/street.js#L85-L108).
- **Przyczyna i skutek**  Po obsłużeniu warstw naroża kod zakłada, że istnieje ostatni element `pr.strips`. Przekrój z pustą listą jest używalny do zbudowania drogi, ale wyjątek w narożu przerywa budowę skrzyżowania.
- **Potwierdzenie w Node.js**  `buildCrossing()` z czterema wlotami i miejskim przekrojem, któremu usunięto pasy pobocza, zwróciło `TypeError` przy odczycie `last.h`.
- **Propozycja**  Obsłużyć przekrój bez poboczy jako wariant skrzyżowania. Jeśli taki przekrój ma być niedozwolony, zgłaszać brak wymaganej warstwy przed budowaniem geometrii.

## Pierwsze ustalenia w 0.195.0

### P-138 · Ponowne pęknięcie zastępuje zwęglenie odłamka stanem ściany

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): kawałki dostają zwęglenie i barwę odłamka, z którego powstały; barwa wraca też po wczytaniu.

- **Kod**  [Inicjalizacja wyglądu nowego odłamka](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/behaviors/land/destruct/world.js#L203-L215), [tworzenie potomnych odłamków po uderzeniu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/behaviors/land/destruct/world.js#L222-L241).
- **Przyczyna i skutek**  Ponowne pęknięcie przekazuje do fabryki odłamków pierwotną część budynku. Fabryka odczytuje zwęglenie i kolor właśnie z niej. Zwęglenie odłamka-rodzica przepada, więc jego nowe powierzchnie mogą nagle jaśnieć lub ciemnieć po uderzeniu.
- **Potwierdzenie w Node.js**  Przy zwęgleniu rodzica 0,87 i pierwotnej części 0,13 wszystkie potomne odłamki pierwszej próby dostały 0,13. Objętość potomków w tej próbie była zgodna z objętością rodzica.
- **Propozycja**  Przekazywać zwęglenie źródłowej bryły do fabryki wraz z macierzą i używać go zarówno w stanie potomka, jak i przy wyliczaniu jego barwy.

### P-139 · Błąd obserwatora odłamków zostawia część budynku w położeniu odłamka

> ✅ **Prawdziwe, naprawione** w 0.204.5 (2026-12-26): układ kawałka przekazywany jako argument, a słuchacze dowiadują się po utworzeniu wszystkich kawałków.

- **Kod**  [Wywołanie obserwatorów przy dodawaniu bryły](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/behaviors/land/destruct/world.js#L210-L215), [tymczasowa zmiana macierzy w ponownym pękaniu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/behaviors/land/destruct/world.js#L233-L241).
- **Przyczyna i skutek**  Ponowne pęknięcie czasowo podmienia macierze oryginalnej części. Wyjątek z publicznego obserwatora `onFragment` przerywa pętlę przed przywróceniem macierzy. Oryginalny odłamek jest już usunięty i mogą zostać tylko niektóre odłamki potomne. Następne operacje na części otrzymują wtedy błędny układ współrzędnych.
- **Potwierdzenie w Node.js**  Obserwator rzucił wyjątek przy pierwszym potomku. Z materiału, który w próbie kontrolnej rozpadał się na 25 fragmentów, powstał tylko jeden. Macierze `M` i `Minv` nie wróciły do wartości sprzed uderzenia.
- **Propozycja**  Przekazać transformację jako parametr bez modyfikowania oryginalnej części. Przygotować i dodać komplet odłamków przed powiadomieniem obserwatorów. Osłonić wyjątki pojedynczych obserwatorów, żeby nie przerywały aktualizacji fizyki.

### P-140 · Skarpy nasypu pod wiaduktem mają widoczną stronę od dołu

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): trójkąty skarp mają lico w górę. Skarpa była widoczna (materiał dwustronny), ale z odwróconą normalną.

- **Kod**  [Indeksy trójkątów i przeliczenie normalnych skarpy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/1a17225f62a64bbc3e77e24bb110d9bdc5d88db8/js/models/streets/viaduct.js#L38-L51).
- **Przyczyna i skutek**  Kolejność indeksów po obu stronach wiaduktu daje skarpie normalną skierowaną w dół. Zwykły jednostronny materiał odrzuca tę powierzchnię przy oglądaniu z góry, więc zamiast nasypu mogą być widoczne prześwity.
- **Potwierdzenie w Node.js**  Dla prostego wiaduktu długości 20 m na wysokości 3 m obie siatki skarp miały składową pionową normalnej około −0,859. Ich dodatnie wysokości sięgały około 1,70 m nad grunt.
- **Propozycja**  Odwrócić kolejność trójkątów obu skarp i sprawdzić znak normalnej przy prostym oraz zakrzywionym przebiegu.

### P-141 · Rozstaw słupków poniżej 100 m może tworzyć powtórzone oznaczenia

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): krok słupków musi być wielokrotnością 100 m, inny jest odrzucany z opisem.

- **Kod**  [Obliczenie położenia i treści słupka](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/1a17225f62a64bbc3e77e24bb110d9bdc5d88db8/js/models/streets/mileposts.js#L20-L38).
- **Przyczyna i skutek**  Położenie słupka uwzględnia pełną odległość, a napis zaokrągla ją niezależnie do hektometra. Ustawienie kroku 50 m tworzy różne stacje z tym samym oznaczeniem. Tuż przed pełnym kilometrem zaokrąglenie części hektometrowej do 10 może też podać kilometraż początku tego samego kilometra.
- **Potwierdzenie w Node.js**  Dla początkowej odległości 12 550 m i kroku 50 m trzy kolejne grupy miały etykiety `12+600`, `12+600` i `12+700`.
- **Propozycja**  Jeśli zestaw obsługuje wyłącznie słupki hektometrowe, walidować krok i wyrównywać stacje do pełnych hektometrów. Jeśli rozstaw ma być dowolny, formatując oznaczenie zachować rzeczywistą odległość.

## Kontrola narzędzi na 0.195.0

### P-142 · Doktor pomija niedopasowaną część filtra stron i zalicza pozostałą część

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): każda fraza `--pages` musi pasować do jakiejś strony.

- **Kod**  [Filtrowanie stron po dowolnej podanej frazie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/tools/quality.mjs#L84-L89), [sprawdzenie pokrycia już przefiltrowanej listy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/tools/quality.mjs#L102-L109).
- **Przyczyna i skutek**  Wykrywana jest wyłącznie całkowicie pusta lista. Jeśli podano dwie frazy i jedna jest błędna, Doktor wykonuje tylko znalezioną część i może zgłosić pełny sukces bez informacji o pominięciu.
- **Potwierdzenie w Node.js**  Oryginalny skrypt CLI uruchomiony na małym katalogu z kontrolowanym interfejsem przeglądarki zwrócił kod 0 dla `--pages=labs/a,typo`. Raport zawierał wyłącznie `labs/a.html` i nie oznaczył kontroli jako niepełnej.
- **Propozycja**  Sprawdzać dopasowanie każdej podanej frazy do katalogu przed rozdzieleniem pracy na części. Wypisać frazy bez dopasowania w raporcie.

### P-143 · Błędne parametry podziału lub limitu czasu nie są odrzucane przez Doktora

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): zły `--shard`, `--timeout` albo `--settle` to sprawdzenie niepełne.

- **Kod**  [Domyślna wartość po błędzie składni podziału](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/tools/quality.mjs#L84-L88), [walidacja konfiguracji i przekazanie czasów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/tools/quality.mjs#L90-L99).
- **Przyczyna i skutek**  Błędny `--shard` jest zamieniany na `1/1`. Z kolei `--timeout` i `--settle` są przekazywane bez sprawdzenia zakresu i skończoności liczby. Można uruchomić inną część lub przekazać silnikowi nieprawidłowy limit mimo deklaracji, że zła konfiguracja oznacza niepełną kontrolę.
- **Potwierdzenie w Node.js**  `--shard=typo` uruchomił cały katalog i zwrócił kod 0. Próba z `--timeout=typo --settle=-1` przekazała interfejsowi testowemu odpowiednio `NaN` i −1 oraz nie zgłosiła błędu konfiguracji. Nie badano reakcji przeglądarki na takie wartości.
- **Propozycja**  Wymagać całkowitego numeru części i jej liczby w relacji `1 ≤ i ≤ n`, dodatniego skończonego timeoutu oraz skończonego nieujemnego czasu stabilizacji. Rozróżnić brak argumentu i podaną nieprawidłową wartość.

### P-144 · Błędny kształt listy wyjątków może usunąć cały wynik kontroli

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): zła lista wyjątków jest zgłoszona, a raport powstaje.

- **Kod**  [Wczytanie listy wyjątków bez sprawdzenia typu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/tools/quality.mjs#L43-L46), [przetwarzanie wyników i zapis raportu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/tools/quality.mjs#L114-L136).
- **Przyczyna i skutek**  Poprawny składniowo JSON z obiektem w miejscu listy przechodzi odczyt. Narzędzie wywołuje `allow.find()` dopiero wtedy, gdy rzeczywiście znajdzie błąd. W takim przebiegu proces przerywa się przed zapisaniem raportu, a przebieg bez błędów może tę złą konfigurację zaliczyć.
- **Potwierdzenie w Node.js**  Ten sam test CLI ze zgłoszeniem strony wygenerował raport dla `allow.json` zawierającego `[]`. Przy `{}` zwrócił `TypeError: allow.find is not a function` i nie zapisał `report.json`. Przebieg bez zgłoszenia i z `{}` zwrócił kod 0.
- **Propozycja**  Walidować listę wyjątków wraz z jej wpisami przy uruchomieniu. Nieprawidłowość zapisać jako niepełną kontrolę i zachować pozostałe ustalenia w raporcie.

### P-145 · Automatyczna poprawka Doktora nie rozdziela bryły całkowicie zawartej w drugiej

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): poprawka przesuwa mniejszy obrys poza cały większy, na najbliższą stronę, na której nie wchodzi w inny obiekt.

- **Kod**  [Wielkość wspólnej części obrysów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/scene/doctor.js#L157-L175), [wyliczenie sugerowanego przesunięcia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/scene/doctor.js#L181-L185).
- **Przyczyna i skutek**  Sugerowane przesunięcie to długość przecięcia plus metr. Jeśli mniejszy obrys mieści się w większym, długość przecięcia mówi jedynie, jak szeroki jest mniejszy obiekt. Poprawka może przesunąć go wewnątrz przeszkody i zgłosić powodzenie polecenia edycji, choć zderzenie pozostało.
- **Potwierdzenie w Node.js**  Dla obrysu szerokiego na 2 m w środku obrysu szerokiego na 20 m pierwsza poprawka zmieniła X z 0 na 3 m. Po zastosowaniu tej pozycji Doktor ponownie zgłosił 100% zachodzenia.
- **Propozycja**  Wyliczać przesunięcie do faktycznego rozdzielenia przedziałów dla obu kierunków każdej dozwolonej osi i wybrać najmniejsze. Sprawdzić również, czy sugerowane miejsce nie pogarsza innych kolizji.

### P-146 · Pusta lista obrysów części usuwa ostrzeżenie o kolizji całego modelu

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): pusta lista części oznacza brak pomiaru części: porównuje się cały obrys.

- **Kod**  [Zastępowanie obrysu listą części](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/scene/doctor.js#L157-L175), [dostarczanie obrysów przez świat](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/engine/world.js#L379-L383).
- **Przyczyna i skutek**  `[]` jest traktowane jako dostarczona lista, choć nie zawiera żadnej części do porównania. Doktor zeruje wynik z obrysu całego obiektu, nie wykonuje żadnego testu części i pomija kolizję. Brak danych jako `null` zachowuje poprawny test obrysu.
- **Potwierdzenie w Node.js**  Dwa testowe obiekty miały 100% wspólnej objętości mniejszego obrysu. Z dostawcą zwracającym `null` Doktor zgłosił `overlap`. Z dostawcą zwracającym `[]` dla jednego modelu nie zgłosił niczego.
- **Propozycja**  Używać wyniku części tylko przy niepustej liście poprawnych obrysów. W pozostałych przypadkach korzystać z obrysu modelu lub odnotować brak pomiaru dla danej pary.

### P-147 · Paczka poleceń odczytu kasuje historię Ponów

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): paczka bez zmiany sceny nie zostawia kroku Cofnij i nie kasuje Ponów.

- **Kod**  [Tworzenie wpisu historii na wejściu do grupy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/editor/js/core/store.js#L26-L54), [grupowanie poleceń API](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/scene/api.js#L457-L472).
- **Przyczyna i skutek**  Wejście do grupy zapisuje migawkę i czyści listę Ponów, zanim wiadomo, czy jakiekolwiek polecenie zmieni scenę. Wystarczy paczka zawierająca odczyt dokumentacji albo listę prefabrykatów. Powstaje też pusty krok Cofnij.
- **Potwierdzenie w Node.js**  Po dodaniu obiektu i cofnięciu operacji `canRedo` było prawdziwe. Paczka z samym `help` zwróciła sukces, po czym `canRedo` stało się fałszywe, a `canUndo` prawdziwe. Ten sam wynik dała atomowa paczka z samym `prefabs`.
- **Propozycja**  Zapisywać grupę w historii dopiero przy rzeczywistej zmianie lub po porównaniu stanu przed i po. Zachować listę Ponów przy grupie bez zmian.

### P-148 · Obserwatorzy dostają niezapisany stan paczki atomowej przed jej wycofaniem

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): słuchacze dostają zmiany dopiero po całej paczce atomowej, a po cofniętej tylko przywróconą scenę; modele budują się raz, na końcu.

- **Kod**  [Powiadomienia i wycofywanie stanu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/editor/js/core/store.js#L21-L24), [transakcja magazynu i dodanie obiektu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/editor/js/core/store.js#L53-L71), [paczka atomowa w API](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/scene/api.js#L457-L464), [reakcja edytora na powiadomienia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/editor/js/main.js#L125-L131).
- **Przyczyna i skutek**  `atomic()` grupuje historię, ale wykonane polecenia nadal powiadamiają obserwatorów przed zatwierdzeniem całej paczki. Po błędzie magazyn cofa dane i powiadamia drugi raz. Edytor lub integracja może więc zbudować model albo wykonać inną pracę dla stanu, który nigdy nie został zatwierdzony.
- **Potwierdzenie w Node.js**  Paczka z dodaniem `tmp` i późniejszym nieznanym poleceniem zwróciła `rolledBack: true`, a scena końcowa była pusta. Zarejestrowany obserwator najpierw otrzymał zdarzenie `objects` i widział `tmp`, a potem zdarzenie `scene` z pustą listą.
- **Propozycja**  Kolejkować powiadomienia magazynu podczas transakcji. Po sukcesie wysłać jedno podsumowanie, a po wycofaniu pominąć zdarzenia przejściowe. Sprawdzić również tworzenie modeli wykonywane przez same polecenia paczki.

### P-149 · Odczyt biomu przy krawędzi mapy ignoruje jej okresowość

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): na mapie powtarzalnej odczyt biomu zawija współrzędne, na ograniczonej przycina.

- **Kod**  [Przycięcie współrzędnych przed zawinięciem](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/envs/land/regionkit.js#L491-L494), [okresowe próbkowanie wysokości](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/envs/land/landkit.js#L171-L187), [zawijanie tekstury biomów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/envs/land/regionkit.js#L475-L485).
- **Przyczyna i skutek**  `biomeAt()` najpierw ogranicza indeks do brzegu mapy, a dopiero później próbuje go zawinąć. Po ograniczeniu reszta z dzielenia już go nie zmienia. Na powtarzalnej mapie JavaScript może odczytać inny biom dla równoważnych punktów, choć teren i tekstury poprawnie zawijają współrzędne.
- **Potwierdzenie w Node.js**  Na mapie szerokiej na 20 m w punktach X = 5 i 25 m funkcja wysokości zwróciła 10 m. Odczyt biomu zwrócił odpowiednio umiarkowany i pustynny. Równoważne punkty X = 15 i −5 m także dały różne biomy.
- **Propozycja**  Wybrać zawijanie albo przycięcie na podstawie `wrap` przed obliczeniem końcowego indeksu. Sprawdzić również ujemne współrzędne i powtórzenie o kilka szerokości mapy.

### P-150 · Mała mapa z bojami granicznymi przerywa budowę instancji

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): mapa za mała na linię boi nie ma ich wcale; zły rozstaw jest odrzucany.

- **Kod**  [Wyznaczenie liczby boi i budowa siatki instancjonowanej](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/envs/land/landkit.js#L597-L615).
- **Przyczyna i skutek**  Stałe odsunięcie 60 m od każdego brzegu jest odejmowane niezależnie od rozmiaru mapy. Poniżej 120 m długość boku staje się ujemna, a konstruktor instancji dostaje ujemną liczbę egzemplarzy. Dotyczy bezpośredniego użycia generatora z małą mapą.
- **Potwierdzenie w Node.js**  Dla rozmiarów 100 m i 119 m rzeczywisty generator zgłosił `RangeError` przy tworzeniu tablicy macierzy. Dla 120 m powstało zero instancji, a dla 200 m cztery.
- **Propozycja**  Przy małej mapie dopasować odsunięcie albo utworzyć pusty wynik bez instancji. Walidować również dodatni skończony rozstaw przed obliczeniem liczby elementów.

### P-151 · Jednokomórkowy teren zwraca wysokość NaN

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): mapa o boku poniżej dwóch próbek jest odrzucana z opisem, a płaska nie dzieli przez zero.

- **Kod**  [Rozmiar danych i normalizacja rozpiętości](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/envs/land/landkit.js#L92-L116), [wyliczenie wysokości i statystyk](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/87186f26bdc9ae86016609fc22c00a79eafcee3b/js/envs/land/landkit.js#L118-L137).
- **Przyczyna i skutek**  Przy jednej próbce minimum i maksimum są identyczne. Normalizacja dzieli zero przez zero. Wynik może potem trafić do próbkowania wysokości, statystyk i tekstur, mimo że generator zwraca obiekt jak dla poprawnego terenu. Dotyczy użycia generatora poza wartościami typowymi dla suwaka laboratorium.
- **Potwierdzenie w Node.js**  `generateTerrain({res: 1, erosion: 0})` zwróciło tablicę wysokości `[NaN]` i udział lądu 0 zamiast czytelnego błędu albo skończonego terenu.
- **Propozycja**  Wymagać minimalnej całkowitej rozdzielczości albo jawnie tworzyć płaską mapę dla jednej próbki. Obsłużyć też przypadek zerowego zakresu wysokości.

## Pierwsze ustalenia w 0.197.1

### P-152 · Zapis materiału gubi wybrany styl kory

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): zasób materiału zapisuje wszystkie pola MatKit, także styl kory (przy okazji lakier: `coat`, `coatRough`).

- **Kod**  [Definicja stylu i domyślnego wyboru](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/matkit.js#L38-L51), [zapis w laboratorium materiałów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/materials/materials.js#L154-L160), [lista pól zasobu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/assets.js#L66-L76), [filtrowanie przy zapisie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/assets.js#L126-L134).
- **Przyczyna i skutek**  MatKit rozpoznaje `style`, lecz wspólny magazyn materiałów pomija to pole. Po odczycie materiał wraca do domyślnego stylu `oak.old`. Problem dotyczy także scen korzystających z zapisanego materiału.
- **Potwierdzenie w Node.js**  `saveAsset()` zwróciło sukces dla kory `birch.rough`. `getAsset()` zachowało rodzaj i ziarno, ale zwróciło obiekt bez stylu. Ponowna normalizacja wybrała `oak.old`.
- **Propozycja**  Dodać styl do zapisywanego formatu materiału. Sprawdzić zapis i odczyt dwóch różnych stylów oraz zachowanie starszego zapisu bez pola.

### P-153 · MatKit może wygenerować inną korę na wątku strony i w workerze

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): wątek dostaje wariant kory w swoim adresie.

- **Kod**  [Wybór generatora według adresu wykonującego kontekstu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/bark.js#L131-L141), [adres workera i treść zlecenia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/matkit.js#L294-L315), [generowanie map w workerze](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/matkit-worker.js#L3-L9).
- **Przyczyna i skutek**  Strona z `?bark=new` wybiera nową korę. Worker jest uruchamiany z adresem pliku bez parametru strony, a wiadomość zawiera wyłącznie opis materiału i rozdzielczość. Podgląd synchroniczny może pokazać inny wygląd niż mapa wyliczana w tle na komputerach używających puli workerów.
- **Potwierdzenie w Node.js**  Uruchomiłem rzeczywiste moduły z kontrolowanym adresem strony i z adresem skryptu workera. Dla tej samej definicji `plant.birch` przy 64 × 64 piksele różniło się 12 162 z 16 384 bajtów RGBA. Próba nie uruchamiała przeglądarkowego wątku ani WebGL.
- **Propozycja**  Wysyłać wariant generatora w zleceniu albo jawnie dodawać go do adresu tworzonego workera. Zestawić mapy ścieżki synchronicznej i asynchronicznej dla obu wariantów.

### P-154 · Kolory wybrane dla kory nie zmieniają jej mapy barwy

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): barwy kory wynikają ze stylu, więc przy tym rodzaju kontrolki barw są schowane, a opis to mówi.

- **Kod**  [Normalizacja kolorów materiału](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/matkit.js#L114-L123), [użycie gotowej palety kory](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/matkit.js#L217-L223), [ustawienia materiałów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/docs/labs/materials.md#L19-L30).
- **Przyczyna i skutek**  Rodzaj `bark` przyjmuje pola `color` i `color2`, ale generator pobiera wszystkie trzy kanały koloru wyłącznie z gotowej mapy stylu. Użytkownik może zmieniać kolory materiału w laboratorium i zapisać ustawienia bez obserwowalnej zmiany mapy barwy.
- **Potwierdzenie w Node.js**  W próbach o rozdzielczości 32 × 32 zamiana pary kolorów białego i czarnego nie zmieniła żadnego bajtu albedo. Zmiana ziarna zmieniała szorstkość, a bazowy rysunek i wysokość pozostawały takie same.
- **Propozycja**  Związać kolory z paletą wybranego stylu albo ukryć te kontrolki dla kory i opisać, które parametry są zależne od stylu.

### P-155 · Zapis płytek gubi liczbę płytek, szerokość fugi i falowanie

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): płytki zachowują liczbę, fugę i falistość; próba pilnuje, żeby nowe pole MatKit trafiło też do zapisu.

- **Kod**  [Pola rodzaju płytek](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/matkit.js#L22-L47), [lista zapisanych pól materiału](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/assets.js#L66-L76), [filtrowanie zasobu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/assets.js#L126-L134).
- **Przyczyna i skutek**  Lista pól magazynu materiałów pomija `tiles`, `grout` i `wave`. Po zapisaniu płytki otrzymują domyślną siatkę, fugę i falowanie. Ta sama przyczyna dotyczy stylu kory opisanego w P-152, ale tutaj tracone są trzy ustawienia innego rodzaju materiału.
- **Potwierdzenie w Node.js**  Przed zapisem parametry wynosiły 9, 0,06 i 0,2. Z rzeczywistym zapisem zasobu i ponowną normalizacją zmieniły się na 4, 0,025 i 0,4.
- **Propozycja**  Uzgodnić schemat zasobu z definicjami pól MatKit. Sprawdzić zachowanie wartości niestandardowych dla każdego rodzaju materiału podczas zapisu i odczytu.

### P-156 · Po odświeżeniu własny materiał wygląda na wybrany preset

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): własny materiał zapisuje się bez nazwy gotowego, także po zmianie pola rodzaju.

- **Kod**  [Początkowy stan laboratorium i filtr zapisu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/materials/materials.js#L17-L26), [lista źródeł i ustawienie jej wartości](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/materials/materials.js#L109-L118), [oznaczenie stanu własnego pustym źródłem](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/materials/materials.js#L144-L155).
- **Przyczyna i skutek**  Edycja własnej definicji oznacza `src` pustym napisem. Walidator przy starcie akceptuje tylko nazwy z prefiksem `preset:` albo `asset:`. Definicja niestandardowa jest przywracana, lecz wybór w UI wraca do stalowego presetu, co sugeruje inny materiał niż ten widoczny.
- **Potwierdzenie w Node.js**  Po odczycie `src: ""` z własną korą rzeczywista logika startu zwróciła `src: "preset:plate"` i `def.kind: "bark"`. Nazwany preset nadal miał zgodne źródło i definicję.
- **Propozycja**  Akceptować pusty napis jako poprawny zapis stanu własnego. Przy starcie zachować sprawdzenie, czy źródło rzeczywiście występuje na liście.

### P-157 · Nienumeryczna siła wypukłości daje czarną mapę normalnych

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): tekst, który nie jest liczbą, daje wartość domyślną.

- **Kod**  [Rzutowanie i ograniczanie parametrów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/matkit.js#L114-L123), [kodowanie wektorów mapy normalnych](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/matkit.js#L271-L279).
- **Przyczyna i skutek**  Zły tekst trafia do rzutowania liczbowego. Ograniczanie zakresu nie zamienia `NaN` na wartość domyślną. Przy `bump` obliczenia normalnych dają wtedy `NaN`, a zapis do tablicy bajtów zamienia kanały na zera. Opis materiału może przejść normalizację bez sygnału błędu i dostać uszkodzone oświetlenie.
- **Potwierdzenie w Node.js**  Materiał z `bump: "typo"` zachował `NaN` w opisie. Mimo skończonych wysokości wszystkie trzy kanały pierwszego piksela normalnych wyniosły 0.
- **Propozycja**  Sprawdzać skończoność po konwersji i używać udokumentowanej wartości domyślnej lub zwracać błąd pola. Sprawdzić `bump` oraz parametry wspólne i zależne od rodzaju.

## Dalsza kontrola wersji 0.197.1 od P-158

### P-158 · Wspólna geometria przyjmuje rozmiar kafelka pierwszej siatki

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): wspólna geometria zostaje wspólna tylko wtedy, gdy siatkom pasują te same UV; inne dostają kopię.

- **Kod**  [Wybór materiału i pomijanie kolejnych użyć geometrii](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/metric-uv.js#L12-L26), [podział UV przez rozmiar kafelka](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/metric-uv.js#L32-L42).
- **Przyczyna i skutek**  `metricUV()` modyfikuje geometrię w miejscu i przelicza ją tylko raz na wywołanie. Gdy dwie siatki dzielą geometrię, ale mają różne rozmiary kafelka lub skale, obie dostają UV pierwszej siatki. Zmiana kolejności dzieci może więc zmienić wygląd obu.
- **Potwierdzenie w Node.js**  Dwie siatki współdzieliły sześcian szeroki na 2 m. Z kafelkami 1 m i 2 m po pierwszym przeliczeniu obie dostały 2 powtórzenia na ścianę. Po odwróceniu kolejności dzieci obie dostały 1 powtórzenie.
- **Propozycja**  Współdzielić przeliczoną geometrię tylko przy zgodnej skali, rozmiarze kafelka i układzie grup. Dla różnych parametrów stosować oddzielne atrybuty UV lub oddzielną geometrię.

### P-159 · Grupy materiałowe jednej siatki używają tego samego rozmiaru kafelka

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): każda grupa materiału ma swój kafelek, a wierzchołek wspólny dla dwóch grup jest rozdzielany.

- **Kod**  [Pobranie pierwszego materiału MatKit](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/metric-uv.js#L17-L25), [obsługa grup i wyliczenie UV](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/metric-uv.js#L26-L42).
- **Przyczyna i skutek**  Algorytm sprawdza, czy dana grupa używa MatKit, ale przez całą siatkę dzieli współrzędne przez rozmiar kafelka pierwszego materiału MatKit. Podmiana materiału w jednym gnieździe może ustawić złą skalę faktury w pozostałych gniazdach.
- **Potwierdzenie w Node.js**  Dwie ściany sześcianu z kafelkami 1 m i 2 m otrzymały po 2 powtórzenia. Dla ściany z kafelkiem 2 m oczekiwane było jedno.
- **Propozycja**  Wyznaczać parametry UV dla grupy materiałowej. Gdy wierzchołek należy do grup wymagających różnych UV, rozdzielić go przed zapisem atrybutów.

### P-160 · Przeliczenie UV materiału MatKit zmienia też siatkę z własnym mapowaniem

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): siatka z własnym mapowaniem zostaje przy oryginalnych UV.

- **Kod**  [Warunek dla materiału i modyfikacja geometrii w miejscu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/metric-uv.js#L16-L31), [podmiana atrybutu UV](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/metric-uv.js#L32-L43).
- **Przyczyna i skutek**  Siatka z własną teksturą jest pomijana przez iterację, ale jeśli jej geometria jest współdzielona z siatką MatKit, późniejsze przeliczenie nadpisuje wspólny atrybut UV. Może to zmienić położenie znaku lub tekstury, której projekt zakłada oryginalne UV.
- **Potwierdzenie w Node.js**  Dwie siatki używały tej samej geometrii, jedna ze zwykłym materiałem, druga z MatKit. Po przeliczeniu zmieniło się 30 wartości tablicy UV czytanej także przez zwykły materiał.
- **Propozycja**  Przed zmianą UV rozpoznać użytkowników współdzielonej geometrii. Użytkowników wymagających oryginalnego mapowania pozostawić przy oryginalnym atrybucie.

### P-161 · Podmiana materiału na papier gubi przeświecanie przy zmianie strony rysowania

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): wariant strony materiału dostaje też funkcje shadera i ich dane.

- **Kod**  [Tworzenie klonu dla innej strony materiału](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/materials.js#L56-L63), [włączenie przeświecania papieru](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/materials/matkit.js#L329-L336), [funkcje kompilacji dodawane przez przeświecanie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/translucency.js#L33-L44).
- **Przyczyna i skutek**  Przy innej stronie rysowania niż w materiale bazowym silnik klonuje papier, aby zachować ustawienie gniazda. Kopia Three.js zachowuje pole w `userData`, ale nie zachowuje podpiętej funkcji kompilowania shadera. Model z dwustronnym gniazdem może więc pokazać papier pozbawiony przeświecania.
- **Potwierdzenie w Node.js**  `applyMaterials()` z `preset:paper` dodało uniform przeświecania w próbie z jednostronnym gniazdem. W próbie z dwustronnym gniazdem pole diagnostyczne nadal istniało, ale funkcja kompilacji nie dodała uniformu ani własnego klucza programu.
- **Propozycja**  Po sklonowaniu odtworzyć efekt wynikający z definicji materiału albo tworzyć wariant strony ze wspólnej fabryki, która instaluje wszystkie potrzebne funkcje shadera.

### P-162 · Powiększona siatka może pozostać bez cienia jako mały detal

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): klasa części liczy się z obecnego rozmiaru w świecie przy każdym odświeżeniu.

- **Kod**  [Zapamiętywanie klasy rozmiaru siatki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/game-graphics.js#L32-L41), [okresowe odświeżanie parametrów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/game-graphics.js#L19-L25).
- **Przyczyna i skutek**  Klasyfikacja małych części jest obliczana raz, z aktualną skalą świata, i zostaje w `userData.gfxCast`. Późniejsze przeskalowanie obiektu lub jego rodzica nie zmienia tej klasy. Przy wyłączonych cieniach detali powiększony obiekt może nadal nie rzucać cienia.
- **Potwierdzenie w Node.js**  Sześcian o boku 0,2 m został wyłączony jako mały detal. Po zwiększeniu skali ×10 i odświeżeniu nadal nie rzucał cienia. Nowo dodany sześcian o tych samych wymiarach po skalowaniu został sklasyfikowany jako duży i rzucał cień.
- **Propozycja**  Przechowywać deklarację modelu o rzucaniu cienia oddzielnie od chwilowej klasy rozmiaru. Przeliczać klasę przy zmianie skali świata lub geometrii.

### P-163 · Kosmiczne efekty otrzymują promień NaN z kamery ortograficznej

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): promień liczy się z macierzy rzutu, dla obu rodzajów kamer.

- **Kod**  [Wyświetlanie widoków z góry i izometrycznego](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/world.js#L350-L365), [rzut kuli i użycie wyniku przez efekty](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/space-fx.js#L61-L69), [wykorzystanie promienia soczewki i flary](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/space-fx.js#L85-L105).
- **Przyczyna i skutek**  Pozycja jest rzutowana przez macierz kamery, ale promień na ekranie jest zawsze liczony z perspektywicznego pola `fov`. Kamera ortograficzna go nie ma. Funkcja zgłasza sukces z promieniem `NaN`. Warunek rysowania soczewki przepuszcza wtedy zwykły obraz, a flara może dostać błędny uniform.
- **Potwierdzenie w Node.js**  Dla tej samej kuli w środku widoku kamera perspektywiczna zwróciła skończony promień 0,10059, a ortograficzna `NaN`. Obydwa wywołania zgłosiły widoczność.
- **Propozycja**  Wyliczać promień rzutem punktu odsuniętego w przestrzeni kamery albo obsłużyć oba typy projekcji osobno. Odrzucać wynik o nieskończonych składowych.

### P-164 · Wyjątek rysowania może trwale ukryć obiekt soczewkujący

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): ukryta soczewka wraca także po błędzie w połowie klatki.

- **Kod**  [Tymczasowe ukrycie soczewki przed rysowaniem sceny](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/sea/look.js#L200-L210), [ponowne pokazywanie w kolejnym przebiegu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/space-fx.js#L84-L98).
- **Przyczyna i skutek**  Obiekt zostaje ukryty, by nie zasłaniać obrazu bazowego. Jeśli renderer rzuci wyjątek przed następnym przebiegiem, widoczność nie jest przywracana. Kolejna klatka rozpoznaje ukryty obiekt jako nieaktywną soczewkę, więc sam potok nie wraca do poprzedniego stanu.
- **Potwierdzenie w Node.js**  `LookPipeline` z rejestrującym interfejsem renderera dostał wyjątek po ukryciu obiektu. Po wyjściu z funkcji `visible` było fałszywe i następny odczyt `lensOn()` również zwrócił fałsz.
- **Propozycja**  Przywracać widoczność i zmienione parametry renderera w `finally`, zachowując stan wejściowy przy nieudanej klatce.

### P-165 · Tor o dodatniej długości może wrócić z pustą listą odcinków

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): za krótka trasa jest odrzucana z opisem.

- **Kod**  [Próbkowanie i odczyt stacji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/rail/path.js#L13-L59).
- **Przyczyna i skutek**  Generator rozkłada krótką trasę na co najmniej dwa odcinki i usuwa odcinki krótsze niż 1 mm. Po usunięciu wszystkich zwraca obiekt mimo braku odcinka potrzebnego do odczytu stacji i wysokości.
- **Potwierdzenie w Node.js**  Trasa `[[0,0],[0.001,0]]` zwróciła `L = 0` i puste `segs`. `station(0)` rzuciło wyjątek przy odczycie `len`. Kontrolny tor długości 2 m zwrócił prawidłowy punkt końcowy.
- **Propozycja**  Gdy próbkowanie nie zostawiło żadnego odcinka, zgłosić opisowy błąd podczas budowania toru.

### P-166 · Zbyt ciasne zakręty mogą wygenerować szynę o ujemnej długości

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): za ciasny łuk jest odrzucany z numerem odcinka i promieniem.

- **Kod**  [Odsunięcie szyn od osi](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/rail/path.js#L60-L73).
- **Przyczyna i skutek**  Gdy promień osi jest mniejszy od odsunięcia szyny, wewnętrzna szyna trafia do fizyki z ujemnym promieniem i ujemną długością. Dotyczy bardzo ciasnego toru, np. po niedokładnym imporcie osi.
- **Potwierdzenie w Node.js**  `pathTrack([[0,0],[1,0],[1,1]], {step: 1, smooth: 0})` zwrócił promień osi około 0,707 m oraz wewnętrzną szynę o promieniu −0,046 m i długości −0,073 m.
- **Propozycja**  Odrzucić zbyt ciasną krzywiznę z numerem odcinka albo jawnie przeprowadzić korektę trasy.

### P-167 · Nawrót toru może kończyć się w dwóch różnych punktach dla grafiki i fizyki

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): łuk biegnie w stronę swojej krzywizny, ten sam dla stacji, szyn i styków.

- **Kod**  [Wyznaczanie łuku i stacji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/rail/path.js#L42-L69), [próbkowanie przez geometrię](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/models/structures/railway/path-track.js#L21-L35).
- **Przyczyna i skutek**  Kod skraca kąt do przedziału od −π do π. Gdy jego znak różni się od znaku krzywizny, stacja odtwarza łuk po przeciwnej stronie, podczas gdy odcinek fizyczny używa skróconego kąta. Geometria szyn korzysta ze stacji.
- **Potwierdzenie w Node.js**  Dla `[[0,0],[20,0],[10,5]]` z krokiem 20 m i bez wygładzania oba promienie szyn są dodatnie. Ostatni łuk ma `sg = 1` i `dth ≈ −2,387`. `station(L)` zwraca około [14,94; 7,47] zamiast [10; 5], czyli ~5,53 m od punktu końcowego.
- **Propozycja**  Używać jednego kierunku i zakresu łuku do obliczania stacji oraz kontaktów. Jeżeli nawroty powyżej π są poza kontraktem, odrzucić taki odcinek.

### P-168 · Hamulec zachowania lądowego jest pomijany na gąsienicach

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): hamulec gąsienic ma pierwszeństwo przed napędem, siła do przyczepności, bez cofania.

- **Kod**  [Kontrakt sterowania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/land/drive.js#L18-L25), [napęd gąsienic](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/land/drive.js#L99-L120), [wejście laboratorium](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/vehicles-land/vehicles-land.js#L288-L299).
- **Przyczyna i skutek**  Publiczna funkcja krokowa dokumentuje pole `brake`. Gałąź pojazdu gąsienicowego wylicza dążenie gąsienic do prędkości z gazu i skrętu, pomijając to pole. Klawiatura obecnego laboratorium przekazuje sam gaz i skręt.
- **Potwierdzenie w Node.js**  Po 2 s rozpędzania pojazd gąsienicowy miał 6,55 m/s. Przez kolejną sekundę przy pełnym gazie rozpędził się do 8,03 m/s zarówno bez hamulca, jak i z `brake: 1`. Kołowy wariant kontrolny zatrzymał się po włączeniu hamulca.
- **Propozycja**  Użyć `brake` w oddzielnym hamowaniu każdej gąsienicy, z priorytetem nad napędem i ograniczeniem odwrócenia ruchu w jednym kroku.

### P-169 · Sam skręt kierownicą przesuwa stojący pojazd kołowy

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): siła przedniej osi wynika z poślizgu styku w poprzek koła, więc stojące skręcone koło jej nie daje.

- **Kod**  [Model osi](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/land/drive.js#L87-L98), [całkowanie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/land/drive.js#L133-L145), [wejście laboratorium](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/vehicles-land/vehicles-land.js#L288-L299).
- **Przyczyna i skutek**  Do kąta znoszenia przedniej osi kod dodaje kąt kół niezależnie od prędkości wzdłużnej. Minimalna wartość używana w mianowniku pozwala wytworzyć siłę boczną także przy zerowej prędkości i zerowym gazie. Sterowanie z laboratorium pozwala podać sam skręt.
- **Potwierdzenie w Node.js**  Na płaskim podłożu po 2 s sterowania `{steer: 1}` model przesunął się o około 0,66 m i obrócił o 32°, a prędkość wzdłużna nadal wynosiła zero. Bez skrętu położenie i kurs pozostały początkowe.
- **Propozycja**  Uzależnić wpływ ustawienia kół na siłę boczną od toczenia. Zachować wpływ bocznego poślizgu przy małej prędkości i osobny obrót gąsienic w miejscu.

### P-170 · Dźwięki tramwaju trafiają pod lub nad pojazd na nierównym terenie

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): odtwarzacz dostaje wysokość toru w świecie.

- **Kod**  [Źródła dźwięku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/audio/rail-sounds.js#L14-L29), [pozycja członów na terenie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/rail/tram.js#L25-L34), [wywołania w laboratorium](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/vehicles-land/vehicles-land.js#L302-L315).
- **Przyczyna i skutek**  Fizyka tramwaju liczy przy płaskim torze. Wizualizacja dodaje wysokość gruntu, a odtwarzacz dźwięku używa nieprzeliczonych współrzędnych zdarzeń i członów. Mikser interpretuje je jako pozycje w świecie.
- **Potwierdzenie w Node.js**  Rejestrujący interfejs SfxKit dostał stuk przy [4, 0, 5] oraz toczenie i pisk przy [4, 0.8, 5]. Funkcja odtwarzacza nie przyjmuje wysokości gruntu. Przy torze na 25 m te same punkty w świecie mają Y równe odpowiednio 25 m i 25,8 m.
- **Propozycja**  Przekazać do odtwarzacza transformację ze współrzędnych fizyki do świata. Użyć jej przy dźwiękach pojedynczych oraz przy starcie i przesuwaniu pętli.

### P-171 · Częściowy start dźwięku szyn zostawia odtwarzacz w stanie, z którego sam nie wraca

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): toczenie i pisk startują osobno, a nieudany start jest powtarzany.

- **Kod**  [Start toczenia i pisku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/audio/rail-sounds.js#L24-L31), [wywołanie przed zaplanowaniem kolejnej klatki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/vehicles-land/vehicles-land.js#L302-L312) i [koniec klatki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/vehicles-land/vehicles-land.js#L378-L382).
- **Przyczyna i skutek**  Próba startu obu źródeł jest warunkowana wyłącznie uchwytem toczenia. Jeśli start drugiego źródła zgłosi wyjątek, pierwszy uchwyt zostaje zapisany. Przy kolejnym wywołaniu nie dochodzi do ponownego startu pisku, a wywołanie metody na brakującym uchwycie zgłasza kolejny wyjątek. W laboratorium nieobsłużony wyjątek w tym miejscu pomija zaplanowanie kolejnej klatki.
- **Potwierdzenie w Node.js**  W próbie z jednorazową awarią interfejsu SfxKit przy starcie pisku kolejny `listen()` rzucił wyjątek przy `squeal.move()`. W dzienniku wywołań brak drugiej próby startu aż do ręcznego `stop()`.
- **Propozycja**  Uruchamiać źródła niezależnie z możliwością ponowienia albo sprzątać już utworzone uchwyty po przerwanym starcie. Izolować błąd dźwięku od pętli animacji.

### P-172 · Rozbity lądownik dalej reaguje na silniki i może odlecieć

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): rozbity lądownik nie ma silników ani silniczków. Ciężar, opór i podpory działają dalej.

- **Kod**  [Oznaczanie rozbicia i krok symulacji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/land/lander.js#L62-L97), [HUD i sterowanie laboratorium](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/vehicles-land/vehicles-land.js#L316-L324), [adapter sceny](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/behaviors.js#L268-L289).
- **Przyczyna i skutek**  Po przekroczeniu progu uderzenia ustawia się `crashed`. Dalsze kroki nadal przykładają ciąg oraz momenty z wejścia. Laboratorium pokazuje komunikat o rozbiciu także wtedy, gdy podnoszący się statek opuszcza grunt.
- **Potwierdzenie w Node.js**  Próba z pionową prędkością początkową −8 m/s oznaczyła rozbicie przy zmierzonym uderzeniu 9,14 m/s. Przez 2 s z włączonym ciągiem lądownik wzbił się ponad 11 m, osiągnął około 38,2 m/s i nadal miał `crashed: true`.
- **Propozycja**  Po rozbiciu wyłączyć sterowanie silnikami i zachować pasywną fizykę opadania lub zatrzymać pojazd, jeżeli taki jest kontrakt. Powiązać też efekty napędu ze stanem silników.

### P-173 · Telemetria samolotu zachowuje przeciągnięcie i niezerowy CL przy zerowej prędkości

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): bez opływu powietrza stan nie zgłasza przeciągnięcia, a CL to 0.

- **Kod**  [Aktualizacja stanu aerodynamicznego](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/air/flight.js#L39-L54), [dane Spitfire’a](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/models/air/spitfire.js#L18-L23).
- **Przyczyna i skutek**  Po spadku prędkości względem powietrza do 0,5 m/s lub mniej zeruje się kąt natarcia, a pola `stall` i `CL` pozostają z ostatniego szybszego kroku. W tym kroku symulacja nie przykłada siły nośnej, więc wartości stanu i użyte obliczenia są niespójne.
- **Potwierdzenie w Node.js**  Z danymi Spitfire’a krok z prędkością około 16,1 m/s dał `stall: true` i `CL ≈ 0,775`. Po wymuszeniu zerowej prędkości względem powietrza krok dał `V = 0` i `alpha = 0`, a oba pola pozostały bez zmian.
- **Propozycja**  Przypisywać zerowe wartości telemetrii aerodynamicznej w każdym kroku poniżej progu, w tym zerowy CL i stan bez przeciągnięcia.

### P-174 · Po przełączeniu z tramwaju na osobny tryb jego szyny zostają w scenie

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): tor tramwaju znika razem z nim także przy zmianie trybu.

- **Kod**  [Zmiana głównego trybu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/vehicles-land/vehicles-land.js#L154-L169), [widoczność toru w zwykłym wczytywaniu pojazdu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/vehicles-land/vehicles-land.js#L175-L190), [wybór trybu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/vehicles-land/vehicles-land.js#L225-L233).
- **Przyczyna i skutek**  Tor jest dodany bezpośrednio do sceny, oddzielnie od grupy tramwaju. Zmiana trybu, np. na lokomotywę z własnym torem, ukrywa grupę pojazdu i teren, pomijając szyny. Zwykła zmiana pojazdu aktualizuje widoczność toru przez inną ścieżkę.
- **Potwierdzenie w Node.js**  Uruchomiłem funkcję zmiany trybu w izolacji ze stanem po wybraniu tramwaju. Nowa grupa stała się widoczna, grupa tramwaju została ukryta, a `tramRails.visible` pozostało prawdziwe.
- **Propozycja**  Powiązać widoczność toru z aktualnie widocznym tramwajem i stosować tę samą regułę przy zmianie pojazdu oraz trybu.

### P-175 · Opcje zamykają otwarte okno schowane za inną kartą na telefonie

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): w szufladzie przełącznik pokazuje zasłonięte okno. Zamyka tylko to, które widać.

- **Kod**  [Stan kart w wąskiej szufladzie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/ui/shell/windows.js#L224-L248), [publiczne przełączenie okna](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/ui/shell/windows.js#L390-L395), [otwieranie okna](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/ui/shell/windows.js#L66-L72).
- **Przyczyna i skutek**  Kontrakt przełącznika przewiduje pokazanie okna, gdy otwarte okno jest zasłonięte przez inną kartę. Wykrywa wyłącznie klasę `tabOff` z panelu szerokiego. Szuflada używa wyboru `drSel`, więc wywołanie `toggle()` dla jej nieaktywnej karty może zamknąć okno i zapisać ten wybór.
- **Potwierdzenie w Node.js**  Publiczny przełącznik uruchomiony z izolowanym DOM oraz dwiema otwartymi kartami A i B zamknął B po wywołaniu `toggle('B')`, gdy wybrana była A.
- **Propozycja**  W wąskim widoku używać bieżącej karty i stanu rozwinięcia szuflady przy rozstrzyganiu, czy wybrać kartę, czy ją zamknąć.

### P-176 · Lądownik zgłasza lądowanie, gdy jego podpory nie przenoszą już obciążenia

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): `onGround` tylko wtedy, gdy któraś podpora naciska na grunt.

- **Kod**  [Zagłębienie, siła i stan podpór](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/land/lander.js#L62-L89), [sygnał `landed` dla reguł sceny](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/behaviors.js#L280-L287).
- **Przyczyna i skutek**  Dodatnie zagłębienie dowolnej podpory ustawia `onGround` także wtedy, gdy podpora szybko oddala się od gruntu i siła kontaktu została obcięta do zera. Adapter ogłasza `landed` przy takim stanie, o ile nie ma rozbicia.
- **Potwierdzenie w Node.js**  Na płaskim gruncie model 4 cm poniżej wysokości pierwszego kontaktu, poruszający się w górę z prędkością 5 m/s, zgłosił `onGround: true`. Jego przyspieszenie pionowe było identyczne z przyspieszeniem kontrolnego modelu całkiem w powietrzu, 4,894 m/s².
- **Propozycja**  Rozróżnić geometryczne zagłębienie, podparcie i stabilne lądowanie. HUD i reguły powinny bazować na stanie podparcia lub lądowania, zgodnie z kontraktem.

### P-177 · Zmiana karty szuflady usuwa przycisk z fokusem klawiatury

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): przyciski kart zostają te same, zmienia się tylko ich stan. Dotyczy też szerokich paneli.

- **Kod**  [Tworzenie kart szuflady i przełączanie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/ui/shell/windows.js#L216-L238), [przebudowa kart szerokich paneli](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/ui/shell/windows.js#L273-L286).
- **Przyczyna i skutek**  Zmiana wyboru przelicza klucz listy i wymienia wszystkie przyciski kart przez `replaceChildren()`. Jeśli użytkownik uaktywnił kartę klawiaturą, dotychczasowy przycisk z fokusem znika. Nowy odpowiednik nie otrzymuje fokusu.
- **Potwierdzenie w Node.js**  Funkcja szuflady z rejestrującym DOM wybrała B, usunęła skupiony przycisk B i pozostawiła listę bez przycisku z fokusem. Szeroki panel stosuje ten sam schemat wymiany.
- **Propozycja**  Aktualizować istniejące przyciski i `aria-selected` przy zmianie wyboru. Przy wymianie listy przywrócić fokus do odpowiednika poprzednio skupionej karty, jeśli nadal jest widoczna.

### P-178 · Kamera pojazdów lądowych nie podąża za samolotem po starcie

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): kamera idzie za samolotem także w górę.

- **Kod**  [Możliwość startu i pozycja samolotu w świecie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/vehicles-land/vehicles-land.js#L325-L336), [dobór wysokości celu kamery](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/vehicles-land/vehicles-land.js#L367-L375).
- **Przyczyna i skutek**  Symulacja wykorzystuje pełną pozycję samolotu, a kamera bierze z niej tylko X i Z. Dla statku kosmicznego osobna gałąź odczytuje Y symulacji. Dla samolotu po starcie cel kamery pozostaje przy gruncie.
- **Potwierdzenie w Node.js**  Kod podążania z rzeczywistymi wektorami Three.js dał cel kamery na wysokości 1,5 m dla samolotu na wysokości 100 m nad płaskim gruntem. Ten sam stan statku kosmicznego dał cel kamery na wysokości 101,5 m.
- **Propozycja**  Śledzić pozycję świata modelu samolotu w trzech osiach, tak jak w trybie statku kosmicznego. Zachować względną pozycję kamery przy przejściu z kołowania do lotu.

## Dalsza kontrola zachowań i środowisk od P-179

### P-179 · Każde niezerowe wychylenie sterowania chodem daje pełną prędkość

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): dzielenie przez długość wychylenia tylko powyżej 1.

- **Kod**  [Wejście i normalizacja ruchu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/land/walk.js#L9-L10), [krok ruchu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/land/walk.js#L73-L84).
- **Przyczyna i skutek**  Zachowanie przyjmuje składowe sterowania w zakresie od −1 do 1. Dzieli obie przez ich długość również wtedy, gdy jest ona mniejsza od jedności. To usuwa informację o sile wejścia i zostawia tylko kierunek. Klawiatura dostarcza pełne wartości, a błąd dotyczy wejścia proporcjonalnego przez API.
- **Potwierdzenie w Node.js**  Po 1 s ruchu bocznego z wartościami 0,1, 0,5 i 1 postać każdorazowo przebyła 1,254 m i osiągnęła około 1,4 m/s.
- **Propozycja**  Dzielić wektor przez długość tylko powyżej jedności. Zachować proporcjonalną prędkość poniżej jedności i ograniczenie ruchu po przekątnej.

### P-180 · Limit schodka nie obowiązuje dla terenu pod graczem

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): limit schodka obowiązuje też teren z funkcji wysokości. Wyższy próg zatrzymuje, zostaje ruch wzdłuż niego.

- **Kod**  [Rozpoznawanie przeszkód i podłogi](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/land/walk.js#L37-L54), [obliczanie wysokości gruntu i kontaktu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/land/walk.js#L65-L84), [dane terenu w adapterze sceny](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/behaviors.js#L149-L164).
- **Przyczyna i skutek**  Promień w dół startuje 0,31 m nad stopami, co ogranicza dostępny schodek z siatki. Funkcja pobiera też wysokość terenu w nowym punkcie i używa jej bez tego ograniczenia. Gdy stromy grunt jest obecny jedynie jako funkcja wysokości, postać może wejść na niego skokowo w jednym kroku.
- **Potwierdzenie w Node.js**  W pustej scenie z wysokością terenu 0 po jednej stronie granicy i 3 m po drugiej postać przeszła przez granicę i znalazła się na wysokości 3 m. Kontrola na płaskim gruncie dała tę samą odległość poziomą.
- **Propozycja**  Sprawdzać dopuszczalny wzrost lub nachylenie funkcji wysokości przed zatwierdzeniem ruchu poziomego. Użyć wspólnego limitu dla gruntu i powierzchni modeli.

### P-181 · Jednostka traci całą wyporność przy próbkach z brzegu i wody

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): brak wody to osobny stan: płaszczyzna z mokrych punktów, wyporność według ich udziału.

- **Kod**  [Znacznik lądu w adapterze](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/behaviors.js#L211-L224), [dopasowanie płaszczyzny i wyporność](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/water/craft.js#L58-L100).
- **Przyczyna i skutek**  Adapter zamienia brak wody na −1e9. Gdy funkcja dostarczy taki znacznik w części punktów kadłuba, dopasowanie traktuje go jak rzeczywistą wysokość wody. Średnia wychodzi setki milionów metrów pod kadłubem, a krzywa zanurzenia ścina całe wsparcie wypornościowe do zera. Wystąpienie zależy od źródła powierzchni podającego brak wody na części próbek.
- **Potwierdzenie w Node.js**  Próba z punktami dziobu nad wodą i rufy bez wody już w pierwszym podkroku dała takie samo przyspieszenie pionowe jak pełny brak wody. Przy wszystkich punktach nad wodą prędkość pionowa pozostała zerowa.
- **Propozycja**  Przenosić brak wody jako odrębny stan. Orientację fali wyznaczać z mokrych punktów, a wyporność agregować według ich udziału w obrysie kadłuba.

### P-182 · Hamowanie okrętu na mieliźnie zależy od częstotliwości aktualizacji

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): opór gruntu nie zależy od długości kroku. Wartość jak dotąd przy 60 krokach na sekundę.

- **Kod**  [Krok i opór na mieliźnie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/water/ship.js#L20-L36), [przekazanie kroku z gry](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/behaviors.js#L94-L106).
- **Przyczyna i skutek**  Dolna część krzywej hamowania odbiera stały ułamek aktualnej prędkości przy każdym wywołaniu. Dlatego w tym samym czasie symulacji na mieliźnie wykonuje się więcej takich potrąceń przy mniejszych krokach.
- **Potwierdzenie w Node.js**  Po 1 s od 10 m/s z trzema sondami na mieliźnie zostało 1,32 m/s przy 60 krokach/s oraz 2,17 m/s przy 30 krokach/s. Na głębokiej wodzie w obu próbach zostało 9,88 m/s.
- **Propozycja**  Wyznaczać opór gruntu w jednostkach siły lub oporu na sekundę. Ograniczyć spadek prędkości w podkroku do zera, żeby sam opór nie odwrócił ruchu.

### P-183 · Okręty stojące daleko od siebie kołyszą się, jakby były w tym samym miejscu

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): okręt bierze fale w swoim miejscu i kursie, z tej samej wody co inne jednostki (`stage.waterAt`).

- **Kod**  [Współrzędne próbek kołysania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/water/ship.js#L51-L63), [pozycja okrętu w scenie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/behaviors.js#L94-L103), [próbki wody świata](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/shared/stage.js#L310-L317).
- **Przyczyna i skutek**  Okręt w scenie dzieli widoczną wodę z innymi modelami. Symulator kołysania próbuje fal na osiach kadłuba w okolicy lokalnego zera, biorąc pod uwagę własne przesunięcie wzdłużne. Pomija położenie X/Z i kurs okrętu.
- **Potwierdzenie w Node.js**  Dwa nieruchome okręty w odległości 15,71 m w kierunku rozchodzenia się kontrolnej fali miały `heave = 0` po 10 s. WaterKit w tych samych współrzędnych zwrócił odpowiednio 0 i 2 m.
- **Propozycja**  Dla okrętu w scenie przeliczyć każdy punkt próbki na współrzędne świata i użyć tego samego źródła wody co pozostałe jednostki. Uwzględnić laboratoryjny widok z falami przesuwanymi względem nieruchomej kamery, jeśli nadal korzysta z osobnego trybu.

### P-184 · Po zapisie i odczycie pierwszy krok orbity korzysta z przyspieszenia sprzed wczytania

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): przyspieszenie jest liczone z bieżącego położenia na początku kroku.

- **Kod**  [Pamięć przyspieszenia w integratorze](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/space/orbit.js#L29-L46), [domyślne odtwarzanie stanu zachowania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/game-save.js#L92-L99), [adapter orbity](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/behaviors.js#L330-L346).
- **Przyczyna i skutek**  Integrator przechowuje przyspieszenie w zmiennej prywatnej. Domyślne wczytywanie odtwarza `state.rel` i `state.vel` na świeżej instancji, ale adapter nie aktualizuje zapamiętanego przyspieszenia. Pierwsze pół kroku może użyć kierunku siły z początkowej orbity.
- **Potwierdzenie w Node.js**  Zapisałem obiekt po ćwierci okresu korzystając z rzeczywistych `collectSave()` i `applySave()`. Przed pierwszym krokiem wektory wczytały się prawidłowo. Po kroku 1/30 s prędkość różniła się o około 0,00295 m/s od równoległego przebiegu bez wczytania.
- **Propozycja**  Przeliczać przyspieszenie po wczytaniu stanu albo na początku publicznego kroku używającego aktualnego położenia. Sprawdzić ciągłość trajektorii i energii przy zapisie w różnych fazach orbity.

### P-185 · Samolot na wyniesionej płycie startuje w scenie z prędkością przelotową

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): start z ziemi rozpoznaje wysokość nad gruntem pod samolotem, nie nad zerem sceny.

- **Kod**  [Wybór trybu startu samolotu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/behaviors.js#L116-L133), [wysokość gruntu przekazywana do zachowania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/play.js#L292-L296), [dane Spitfire’a](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/models/air/spitfire.js#L14-L25).
- **Przyczyna i skutek**  Adapter rozpoznaje start z gruntu przez test absolutnej wysokości `obj.pos[1] < 3`. Jeśli samolot stoi na podniesionym terenie i jego wysokość jest odpowiednio ustawiona, adapter uznaje go za już lecący i wpisuje domyślną prędkość przelotową. Gałąź startu z gruntu umieszcza model na wysokości `rest.y` mierzonej od zera sceny.
- **Potwierdzenie w Node.js**  Kontrolny Spitfire ustawiony na wysokości 1,71 m nad płaskim zerowym gruntem miał zerową prędkość początkową. Przy tej samej wysokości względem płyty wyniesionej o 12 m dostał około 97 m/s. Samolot w gałęzi startu z gruntu pod poziomem płyty rozbił się w pierwszej klatce.
- **Propozycja**  Wyznaczać wysokość względem lokalnego gruntu i ustawienie podwozia przed wyborem trybu startu. Pozycję statku na płycie oprzeć na jej wysokości oraz na `rest.y`.

### P-186 · Aktywny cyklon w grze traci flagę, od której zależy jego wiatr i niebo

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): cyklon z zasobu zachowuje pole `on`.

- **Kod**  [Start cyklonu z zasobu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/weather.js#L26-L45), [domyślne `on: false`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/envs/sky/cyclone.js#L28-L33), [wybór aktywnego pola w scenie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/shared/stage.js#L344-L351), [połączenie pogody z zasobem](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/world.js#L223-L229).
- **Przyczyna i skutek**  Uruchomienie zapisanej pogody wyjmuje pole `on` z danych przekazywanych do symulatora. Symulator przywraca domyślne `false` i wysyła tę wartość wraz z nastawami pogody. Silnik nadpisuje nią pole z zasobu. Moduł sceny uzależnia fizyczny wiatr i dodatkowe chmury cyklonu od właśnie tej flagi.
- **Potwierdzenie w Node.js**  Zasób z `cyclone.on: true` aktywował zegar cyklonu i obliczał wiatr 54 m/s na ścianie oka. Zarówno przy starcie, jak i po 0,55 s wysłany stan miał `cyclone.on: false`. Wyrażenie uruchamiające cyklon w scenie odrzuciło oba przebiegi.
- **Propozycja**  Zachować znacznik aktywności w danych publikowanych przez cyklon uruchomiony z zasobu. Przy zatrzymaniu wyczyścić stan przez istniejący mechanizm `apply(null)`.

### P-187 · Wyłączenie trąb w cyklonie pozostawia aktywną trąbę z poprzedniej klatki

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): wyłączenie trąb albo cyklonu gasi trąbę z pogody; ustawiona ręcznie zostaje.

- **Kod**  [Parametr trąb w oknie cyklonu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/look/cyclone-window.js#L28-L42), [tworzenie i czyszczenie trąby w danych cyklonu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/envs/sky/cyclone.js#L94-L101), [przekazanie do laboratorium wyglądu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/look/look.js#L164-L172).
- **Przyczyna i skutek**  Po przełączeniu `spouts` na fałsz symulator zwraca pusty stan trąby. Odbiornik aktualizuje `S.sky.tornado` tylko wtedy, gdy `spouts` jest prawdziwe. Trąba przypisana przez poprzednie wywołanie pozostaje aktywna.
- **Potwierdzenie w Node.js**  Dla nieruchomego cyklonu z okiem 25 km i odległością 50 km powstała trąba o sile 0,426. Po wyłączeniu trąb cyklon zwrócił `tornado: null`, a funkcja aplikująca w laboratorium pozostawiła wcześniejszy obiekt i siłę.
- **Propozycja**  Przy wyłączeniu opcji usuwać trąbę utworzoną przez cyklon. Pozostawić trąby ustawione niezależnie według jawnej informacji o źródle.

### P-188 · Poza narożnikiem mapy fizyka i shader wyznaczają różną wysokość gruntu

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): fizyka liczy odległość za narożnikiem mapy tak jak shader.

- **Kod**  [Odległość stosowana w JS](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/envs/land/landkit.js#L173-L191), [odległość stosowana przez shader terenu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/envs/land/landkit.js#L237-L253).
- **Przyczyna i skutek**  Poza mapą oba odczyty interpolują wysokość między krańcem mapy i terenem poza nią na odcinku 300 m. Odczyt JS liczy maksimum wyjścia w jednej osi. Shader używa długości wektora od narożnika do próbki. Wzdłuż pojedynczej krawędzi wzory dają tę samą odległość.
- **Potwierdzenie w Node.js**  Dla płaskiej mapy 4 × 4 m z głębokością 100 m próbka [−150, −150] zwróciła −50,17 m przez `sampleHeight()`. Przeliczenie wzoru GLSL w JS dało −70,95 m. Próbka [−150, 2] dała zgodne −50,17 m.
- **Propozycja**  Ustalić jedną metrykę odległości dla CPU i GPU. Objąć próbami punkty poza pojedynczą krawędzią i poza narożnikiem.

### P-189 · Płycizna i osłonięty akwen tłumią widoczne fale, lecz jednostka dostaje pełne fale

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): wysokość wody dla fizyki ma to samo tłumienie co shader: płycizna, osłonięte wody i lód (`calmAt` w RegionKit), także w laboratorium lądu.

- **Kod**  [Wysokość wody z poziomu sceny](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/shared/stage.js#L309-L317), [tłumienie wody w shaderze](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/envs/water/waterkit.js#L323-L338), [amplitudy RegionKit](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/envs/land/regionkit.js#L20-L24), [woda przekazywana do jednostki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/behaviors.js#L211-L228).
- **Przyczyna i skutek**  Geometria wody tłumi amplitudę zależnie od głębokości i typu akwenu. Zapytanie o fizyczną wysokość wody przekazuje nietłumioną falę do obliczeń wyporności. Dotyczy również nieruchomego modelu, niezależnie od przesuniętych współrzędnych kołysania dużych okrętów z P-183.
- **Potwierdzenie w Node.js**  Kontrolna fala o wysokości 2 m dała `waterAt() = 2` nad dnem na −0,5 m. Dla tej samej fazy na płytkiej, osłoniętej wodzie przeliczenie wzoru shadera ze współczynnikiem portu 0,15 dało 0,036 m. Próbę wykonano bez WebGL, z wyłączonymi dodatkowymi składnikami lodu i śladu statku.
- **Propozycja**  Dodać współdzielone próbkowanie powierzchni wody, uwzględniające przynajmniej głębokość i RegionKit przy ruchu oraz wyporności. Uwzględnić tłumienie przy odwracaniu poziomego przesunięcia fali.

### P-190 · Ustawienie bariery górskiej w gotowych układach wody zamienia się w niewidzialną ścianę

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): góry na brzegu mapy buduje jedna funkcja dla każdego układu wód. Wycinek planety zostaje ze ścianą, bo ma własne wysokości.

- **Kod**  [Opis opcji mapy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/docs/labs/land.md#L124-L131), [wybór bariery w laboratorium](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/land/land.js#L238-L248), [normalizacja bariery w RegionKit](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/envs/land/regionkit.js#L499-L523).
- **Przyczyna i skutek**  Ta sama opcja w laboratorium obowiązuje przy różnych układach. Ścieżka układów takich jak estuarium podmienia `mountains` na `wall`. Nie buduje gór na granicy, a teren poza mapą schodzi do domyślnej głębokości wody.
- **Potwierdzenie w Node.js**  Dla `barrier: mountains` i identycznych parametrów moduł zwrócił dla `single` barierę górską, ponad 222 m przy kontrolnej krawędzi i 300 m za mapą. Dla `estuary` zwrócił `wall`, około 7 m przy krawędzi i −50 m za mapą.
- **Propozycja**  Współdzielić budowę górskiej krawędzi między obsługiwanymi układami albo wyraźnie ograniczyć dostępność opcji w interfejsie i API. Uzgodnić odczyt stanu z rzeczywistym typem bariery.

### P-191 · Biom pustynny zmienia wysokości pobrane z oryginalnego modelu planety

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): wycinek planety zachowuje wysokości planety; biom daje mu tylko wygląd gruntu.

- **Kod**  [Kontrakt wycinka gruntu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/docs/labs/land.md#L176-L184), [próbkowanie i wybór biomu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/envs/land/planet.js#L40-L67), [obróbka wysokości przez biom](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/envs/land/regionkit.js#L417-L434), [wywołanie dla wycinka planety](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/envs/land/regionkit.js#L499-L509).
- **Przyczyna i skutek**  Wycinek planety ma odwzorowywać wysokości z tego samego próbnika co glob. RegionKit uruchamia jednak dla planety również kształtowanie wysokości przez biom. Biom pustynny, przypisywany m.in. dla Marsa, przekształca otrzymany profil w płaskowyże i wydmy.
- **Potwierdzenie w Node.js**  Podałem kontrolowane próbki, dla których moduł źródłowy wyznacza 320 m. W ścieżce planety umiarkowanej wynik pozostał 320 m. W ścieżce planety pustynnej wysokość tej samej próbki po obróbce wyniosła około 245,4 m. Próbnik GPU zastąpiły te same dane wejściowe w obu wariantach.
- **Propozycja**  Przygotowywać wagi i materiały biomu dla planet z zachowaniem próbkowanych wysokości. Ewentualne modelowanie dodatkowej rzeźby traktować jako jawny tryb odrębny od wycinka 1:1.

### P-192 · Samolot stosuje ziemską atmosferę i grawitację także nad planetą bez powietrza

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): samolot dostaje grawitację i gęstość powietrza sceny. Bez powietrza nie ma nośności ani ciągu śmigła.

- **Kod**  [Parametry planety](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/shared/stage.js#L301-L308), [środowisko dostarczane do zachowań](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/play.js#L292-L299), [adapter lotu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/behaviors.js#L116-L135), [siły i ciąg śmigła](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/air/flight.js#L34-L69).
- **Przyczyna i skutek**  Gra udostępnia zachowaniom grawitację i gęstość powietrza sceny. Adapter lotu przekazuje do modelu grunt i wiatr, pomijając te dwie wartości. Fizyka zawsze liczy ziemskie ciążenie i profil atmosfery, więc w próżni pozostają zarówno siły aerodynamiczne, jak i ciąg śmigła.
- **Potwierdzenie w Node.js**  Dwa adaptery lotu z danymi Spitfire’a dostały odpowiednio 9,81 m/s² i 1,225 kg/m³ oraz 1,62 m/s² i 0 kg/m³. Po klatce 1/60 s oba zgłosiły 6276 N ciągu, tę samą prędkość wskazywaną 96,44 m/s i identyczną prędkość pionową.
- **Propozycja**  Przekazać środowiskową grawitację i gęstość do fizyki lotu. Utrzymać wartości ziemskie jako domyślne, a przy zerowej gęstości wyłączyć aerodynamikę i ciąg śmigła. Jeśli lot atmosferyczny ma być niedostępny w świecie bez powietrza, odzwierciedlić to także przy wyborze zachowania.

### P-193 · Drugi palec może przesunąć i zakończyć gest przejęty przez pierwszy

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): część trzyma ten palec, który ją złapał; inne jej nie ruszają ani nie puszczają.

- **Kod**  [Przejęcie i przenoszenie gestu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/play.js#L244-L256), [zakończenie i deduplikacja zdarzeń](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/play.js#L267-L268), [identyfikatory w module gestów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/core/gesture.js#L13-L24).
- **Przyczyna i skutek**  Silnik zapamiętuje obsługiwane zachowanie i wysokość Y wskaźnika. Nie wiąże ich z parametrem `pointerId` przechwyconego dotyku. Ruch lub puszczenie innego dotyku na płótnie może zatem sterować elementem albo zwolnić przejęcie i ponownie uruchomić kontroler kamery.
- **Potwierdzenie w Node.js**  Funkcje silnika z rejestrującym interfejsem zdarzeń dostały rozpoczęcie wskaźnika 1, ruch wskaźnika 2 o 35 px oraz puszczenie wskaźnika 2. Zachowanie odebrało ruch o 35 px i zakończenie, a silnik zwolnił gest pierwszego palca.
- **Propozycja**  Zapamiętać identyfikator właściciela gestu i filtrować według niego ruch, dodatkowe naciśnięcia i zakończenie. Zwolnienie kamery powiązać z zakończeniem gestu właściciela.

### P-194 · Orbita o jawnie wskazanym środku może użyć jego pozycji z poprzedniej klatki

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): zachowania orbit liczą się po swoich środkach, także wskazanych ręcznie.

- **Kod**  [Wybór środka i odczyt jego pozycji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/behaviors.js#L315-L341), [sortowanie zachowań według rangi](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/play.js#L307-L316), [krok zachowań w ustalonej kolejności](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/play.js#L395-L409).
- **Przyczyna i skutek**  Jawne `orbit.around` pozwala wskazać ciało o tej samej lub niższej randze. Silnik wyznacza kolejność aktualizacji tylko według rangi prefabrykatów. Gdy orbitujący środek jest po obiekcie zależnym, zależny model składa bieżący ruch względny z pozycją środka sprzed jego kroku.
- **Potwierdzenie w Node.js**  Dwie planety tej samej rangi zachowały kolejność zapisu, w której podrzędna była pierwsza. Po kroku testowym 1 s pozycja podrzędnej różniła się o około 1,05 m od sumy jej aktualnej orbity względnej i aktualnej pozycji środka. Dla pojedynczej klatki gry opóźnienie wynosi jeden jej krok.
- **Propozycja**  Porządkować aktualizacje orbit według jawnych zależności po utworzeniu zachowań. Zależność cykliczną lub niepoprawne wskazanie zgłaszać przed rozpoczęciem symulacji.

### P-195 · Po powrocie do pociągu kamera śledząca przeskakuje z widoku startowego

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): wyjście z pociągu wyłącza śledzenie, więc powrót zaczyna od widoku swobodnego.

- **Kod**  [Ustawianie kamery przy wyborze trybu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/vehicles-land/vehicles-land.js#L154-L169), [wyjście i aktualizacja kamery pociągu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/vehicles-land/train.js#L121-L133).
- **Przyczyna i skutek**  Tryb pociągu zachowuje poprzednie śledzenie po ukryciu. Ponowny wybór z listy ustawia kamerę i cel na widok startowy. Pierwsza klatka interpretuje nowe przesunięcie kamery w osiach starego punktu śledzenia i przenosi cel bez przełączenia kontrolki. Wskutek przeskoku ostatnio oglądany sprzęg lub koło może mieć zupełnie inny kadr.
- **Potwierdzenie w Node.js**  Próba z funkcjami przełączania i aktualizacji wyznaczyła cel [−1, 1.6, −50] przy wyborze pociągu i [11, 2, 34] bezpośrednio w następnym kroku o czasie zero, gdy zachowano tryb śledzenia.
- **Propozycja**  Przy ponownym wejściu odtworzyć pełny stan kamery śledzącej albo przywrócić widok swobodny wraz z przyciskiem i danymi trybu.

### P-196 · Kółko ogonowe Spitfire’a na ekranie skręca przeciwnie do swojej osi toczenia

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): kółko w modelu skręca tak jak w fizyce. Przy okazji wyszło, że w modelu odwrotnie wychylały się też stery i klapy, a lotki szły w tę samą stronę, a w locie lotki i ster kierunku działały na odwrót (→ przechylała w lewo). Poprawione wszystko, próba `lot-ster`.

- **Kod**  [Skręt stosowany do kontaktu podwozia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/air/flight.js#L80-L91), [obrót kółka modelu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/models/air/spitfire.js#L266-L287), [przekazanie wspólnego sterowania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/behaviors.js#L127-L135).
- **Przyczyna i skutek**  Fizyka i aktualizacja modelu dostają tę samą wartość steru. Fizyka obraca wektor toczenia o kąt o przeciwnym znaku niż wizualizacja pivotu. Obie ścieżki stosują obrót wokół tej samej pionowej osi dla samolotu stojącego poziomo.
- **Potwierdzenie w Node.js**  Dla steru +1 krok fizyki z kontaktem kółka stosował kąt −0,5 rad. Funkcja aktualizacji wizualnej po ustaleniu zwróciła dla tego samego polecenia +0,5 rad.
- **Propozycja**  Ustalić jeden znak i konwencję kąta kółka wykorzystywane przez obliczenia tarcia oraz aktualizację modelu.

### P-197 · Okręt dryfujący bokiem pokazuje prędkość zero i nie zgłasza ruchu

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): wskaźnik i sygnał ruchu biorą prędkość po wodzie razem z dryfem.

- **Kod**  [Dryf i aktualizacja pozycji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/water/ship.js#L36-L52), [prędkość w HUD i sygnał `moving`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/behaviors.js#L94-L106).
- **Przyczyna i skutek**  Fizyka aktualizuje obie składowe ruchu statku, w tym dryf boczny od wiatru. Adapter wyznacza zarówno prędkość HUD, jak i warunek zdarzenia ruchu wyłącznie z prędkości wzdłużnej. Dryf bez ruchu dziobem w przód lub w tył jest ignorowany przez reguły.
- **Potwierdzenie w Node.js**  Rzeczywisty adapter okrętu z kontrolowanym wiatrem bocznym przesunął kadłub o 10,92 m w 10 s. Przy dryfie 1,34 m/s miał `vf = 0`, wyświetlał 0 węzłów i zwracał `moving: false`.
- **Propozycja**  Wyznaczać sygnał ruchu z długości prędkości poziomej. Jeśli interfejs ma pokazywać podpisaną prędkość wzdłużną, wyświetlić ten pomiar osobno od prędkości po gruncie.

### P-198 · Nierówna skala hierarchii zmienia reakcję postaci na identyczną ścianę

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): normalna ściany liczona macierzą normalnych.

- **Kod**  [Przeliczanie normalnej przy ruchu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/land/walk.js#L37-L52), [przeliczanie normalnej przy odsuwaniu od ścian](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/land/walk.js#L55-L63).
- **Przyczyna i skutek**  Kierunek normalnej trójkąta jest mnożony przez macierz świata tak, jak zwykły kierunek. Przy obróconym obiekcie pod rodzicem o nierównych skalach osi wynik może nie być prostopadły do powierzchni. Zmieniona normalna wpływa na odległość od ściany oraz na kierunek ślizgu.
- **Potwierdzenie w Node.js**  Dla tych samych trójkątów Three.js w świecie przeprowadziłem chód wzdłuż ściany zapisanej jako obrócona siatka pod skalą (3, 1, 0.5) oraz jako geometria z wbudowaną transformacją. Odległość postaci od płaszczyzny po 2 s wyniosła odpowiednio 0,450 m i 0,303 m.
- **Propozycja**  Przeliczać normalną macierzą normalnych świata w obu ścieżkach kolizji. Porównać przebiegi dla tej samej siatki ze skalą w hierarchii i ze skalą utrwaloną w geometrii.

### P-199 · Postać może przeniknąć głową pod stropem niższym od swojego wzrostu

> ✅ **Prawdziwe, naprawione** w 0.204.12 (2026-12-28): dodany promień na wysokości czubka głowy.

- **Kod**  [Deklarowany walec i poziomy sond](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/land/walk.js#L14-L20), [promienie poziome i korekta na wysokości bioder](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/behaviors/land/walk.js#L37-L62).
- **Przyczyna i skutek**  Walec postaci ma 1,8 m wysokości. Najwyższy promień ruchu biegnie na wysokości 1,7 m. Jeśli dolna krawędź przeszkody wypada między tymi wartościami, promienie ruchu i odsuwania przechodzą pod nią mimo nakładania się na walec postaci.
- **Potwierdzenie w Node.js**  Nad trasą postaci ustawiłem strop, którego spód był na 1,71 m. Po 1 s postać znalazła się pod stropem w tym samym położeniu, co w pustej scenie. Deklarowany walec wchodził 9 cm w geometrię stropu.
- **Propozycja**  Do ruchu użyć pełnego okna wysokości i promienia postaci, np. zamiatania kapsułą. Przy pozostaniu przy sondach dodać sprawdzenie prześwitu głowy i górnych krawędzi przeszkód.

### P-200 · Edycja wyniku podglądu cyklonu zmienia kolejne odczyty jego parametrów

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): odczyty cyklonu zwracają kopie z własnymi wektorami i ustawieniami.

- **Kod**  [Obiekty i wektory w wyniku pogody](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/envs/sky/cyclone.js#L83-L101), [odczyt parametrów i wyniki kroku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/envs/sky/cyclone.js#L110-L118), [publiczny odczyt laboratorium](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/labs/look/look.js#L188-L195).
- **Przyczyna i skutek**  Odczyt kopiuje tylko pola najwyższego poziomu. Wektory i zagnieżdżone ustawienia nadal należą do stanu przechowywanego przez cyklon. Konsument podglądu może więc zmienić wynik kolejnego zapytania bez użycia ustawień cyklonu. Zapisane opcje i odczyty pogody mogą się wtedy wzajemnie wykluczać.
- **Potwierdzenie w Node.js**  Po przypisaniu 7 do `params.windDir[0]` kolejny odczyt zwrócił 7. Po przypisaniu `params.cyclone.moving = true` getter pogody zwrócił `true`, natomiast getter rzeczywistych opcji zwrócił dalej `false`.
- **Propozycja**  Zwracać odłączone kopie zagnieżdżonych wartości albo spójne dane tylko do odczytu. Osobno sprawdzić wynik z gettera i z kroku.

## Dalsza kontrola edytora sceny i silnika od P-201

### P-201 · Odtworzenie dziennika podmienia scenę podczas aktywnej rozgrywki

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): odtworzenie dziennika w czasie gry zwraca `scene-playing` (próba na sucho działa).

- **Kod**  [Blokada edycji w trakcie gry](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/api.js#L404-L411), [osobna obsługa odtwarzania i wczytywanie migawki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/api.js#L476-L485) oraz [przetwarzanie dziennika](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/api.js#L533-L550).
- **Przyczyna i skutek**  Zwykłe `load` sprawdza stan gry przed zmianą danych. `replay` omija tę ścieżkę i bezpośrednio wczytuje scenę początkową lub migawkę dziennika, gdy zachowania nadal wykonują się na dotychczasowym świecie.
- **Potwierdzenie w Node.js**  Z rzeczywistym magazynem edytora i aktywną odpowiedzią `playing()` odtworzenie dziennika z migawką początkową i bez poleceń zwróciło sukces, a nazwa i obiekty sceny zostały podmienione.
- **Propozycja**  Przepuścić wczytywanie migawek przez te same warunki, które obowiązują polecenia modyfikujące scenę. Odrzucać odtworzenie modyfikujące dane, gdy trwa gra, przed pierwszą zmianą.

### P-202 · Zmiana wyniku polecenia może zmienić scenę z pominięciem historii i powiadomień

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): polecenia zwracają kopie obiektów, reguł i ustawień zapisu.

- **Kod**  [Budowanie wyniku API](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/api.js#L185-L187), [polecenie `move`](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/api.js#L233-L237), [mutacje i powiadomienia magazynu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/editor/js/core/store.js#L77-L95).
- **Przyczyna i skutek**  `summary()` zwraca referencje do tablic i obiektów w magazynie. Kod wywołujący, który modyfikuje wartość zwróconą przez `add`, `set` lub `move`, może bezpośrednio zmienić położenie, rotację albo ustawienia obiektu bez aktualizacji jego widoku.
- **Potwierdzenie w Node.js**  Po poprawnym `move` przypisałem 42 do zwróconego `object.pos[0]`. Pozycja w magazynie zmieniła się na 42, a obserwator magazynu nie dostał żadnego powiadomienia o tej zmianie.
- **Propozycja**  Zwracać odłączoną kopię danych przy odczycie wyników poleceń. Zapisać próbę, w której zmiana wyniku nie modyfikuje sceny ani historii.

### P-203 · Dodanie obiektu przyjmuje gniazda materiałów odrzucane dla tego samego modelu przez edycję

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): gniazda nowego obiektu są nieznane do zbudowania modelu: wynik ma `unchecked`, a potem zgłasza je lekarz (`material-slot`) z poprawką.

- **Kod**  [Przyjmowanie mapy materiałów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/api.js#L147-L155), [dodanie obiektu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/api.js#L200-L215), [sprawdzanie gniazd przy edycji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/api.js#L217-L231).
- **Przyczyna i skutek**  `add` sprawdza nazwy materiałów, lecz nie dopasowuje podanych gniazd do rzeczywistych gniazd modelu. Po dodaniu niepasujące wartości są zapisane. Kolejne `set` z tą samą mapą zgłasza, że gniazdo nie istnieje.
- **Potwierdzenie w Node.js**  API przyjęło `typo: preset:paper` w poleceniu dodania. Po dodaniu model zgłaszał tylko gniazdo `shell`. Edycja tego samego gniazda `typo` zwróciła `not-fitting`, a pierwszy wpis pozostał w danych sceny.
- **Propozycja**  Po utworzeniu modelu zweryfikować oczekujące gniazda albo jawnie wymagać osobnego polecenia materiałowego po dodaniu. Uzgodnić zachowanie obu wejść i obsłużyć odroczoną budowę modeli.

### P-204 · Podmiana prefabrykatu zachowuje ustawienia należące do starego modelu

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): podmiana modelu zdejmuje zachowanie, orbitę, zasób, materiały, strzał i DNA, których nowy model nie obsługuje, i mówi o tym (API: `dropped`, panel: linia stanu).

- **Kod**  [Zmiana prefabrykatu w panelu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/editor/js/ui/panels.js#L314-L323), [zmiana przez API](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/api.js#L217-L231), [łączenie danych w magazynie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/editor/js/core/store.js#L77-L94).
- **Przyczyna i skutek**  Podmiana prefabrykatu składa nową nazwę modelu ze starymi polami bez usunięcia ustawień zależnych od typu. Pole zachowania może nadal wskazywać nieobsługiwaną czynność. Zapisany zasób i materiały mogą zostać zignorowane lub mieć inne znaczenie na nowym modelu.
- **Potwierdzenie w Node.js**  Po podmianie modelu z własnym zasobem, zachowaniem i gniazdem `shell` na model bez tych cech rzeczywisty magazyn nadal miał wszystkie trzy wpisy. Polecenie zmiany zwróciło sukces.
- **Propozycja**  Podczas zmiany typu zachować pola wspólne i sprawdzić zgodność pól zależnych od modelu. Resetować niepasujące zachowanie, zasób i materiały z informacją o wyniku w API lub panelu.

### P-205 · Po usunięciu jednej reguły inna zmienia nazwę wskutek ponownej normalizacji

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): dopisek „(2)” mieści się w limicie 60 znaków, ponowna normalizacja nie zmienia nazw.

- **Kod**  [Skracanie i nadawanie unikalnych nazw](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/rules.js#L76-L93), [edycja listy i ponowna normalizacja](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/api.js#L360-L370), [odczyt reguł według nazw z zapisu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/rules.js#L249-L271).
- **Przyczyna i skutek**  Po skróceniu nazwy do 56 znaków normalizator dopisuje numer duplikatu, przez co wynik przekracza limit wejścia. Przy kolejnej edycji ten sam normalizator odcina dopisek i może nadawać identyfikujące nazwy ponownie. Zapis gry i odwołania w innych regułach używają tych nazw.
- **Potwierdzenie w Node.js**  Dwie reguły o 56-znakowym tytule dostały odpowiednio tytuł pierwotny i tytuł z ` (2)`. Po usunięciu pierwszej przez publiczne API pozostała reguła straciła ` (2)`. Przy zamianie kolejności przed normalizacją nazwy dwóch reguł zamieniły się miejscami.
- **Propozycja**  Zarezerwować miejsce na dopisek w limicie wejścia. Zapewnić idempotentną normalizację i sprawdzić, że niezmienione reguły zachowują nazwy podczas edycji pozostałych.

### P-206 · Scena przyjmuje więcej zmian materiałów, niż może zachować po ponownym wczytaniu

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): limity pliku sceny (24 gniazda, 24 znaki nazwy) sprawdza też API, od razu z błędem.

- **Kod**  [Pola materiałów przy edycji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/api.js#L147-L155) i [zapis zmian](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/api.js#L224-L230), [limit importu sceny](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/scene-data.js#L94-L99).
- **Przyczyna i skutek**  API weryfikuje gniazda, ale nie wymusza limitu liczby i długości nazw przy wprowadzaniu zmian. Wczytywanie pozostawia pierwsze 24 pozycje i skraca nazwy do 24 znaków. Gdy prefabrykat lub wyposażenie przekracza limit, poprawnie zaakceptowany stan może zmienić się przy odczycie.
- **Potwierdzenie w Node.js**  W próbie z modelem zgłaszającym 25 gniazd polecenie zmiany zwróciło sukces i magazyn miał 25 przypisań. Po ponownym załadowaniu tej samej sceny pozostały 24 przypisania.
- **Propozycja**  Użyć jednego kontraktu limitów przy edycji i odczycie. Jeżeli limit jest konieczny, zgłaszać go od razu z nazwą gniazda, zamiast usuwać prawidłowo zaakceptowaną pozycję przy odczycie.

### P-207 · Doktor sceny nie wykrywa cyklu złożonego z dwóch wzajemnie zależnych orbit

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): lekarz wykrywa koło orbit i podaje jego drogę.

- **Kod**  [Walidacja środka orbity](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/doctor.js#L142-L149), [odczyt środka w zachowaniu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/scene/behaviors.js#L320-L341).
- **Przyczyna i skutek**  Doktor zgłasza brak środka i odwołanie do samego siebie. Dłuższy cykl przechodzi kontrolę, choć w czasie gry obie orbity wymagają bieżącej pozycji drugiego obiektu. Nie ma kolejności aktualizacji spełniającej taką zależność. Dotyczy diagnozy cyklu, niezależnie od kolejności poprawnych zależności z P-194.
- **Potwierdzenie w Node.js**  Dwie planety z `A.orbit.around = B` i `B.orbit.around = A` przeszły kontrolę modułu `checkScene()` bez zgłoszenia o orbicie.
- **Propozycja**  Sprawdzać cykle w grafie zależności jawnie wskazanych środków i podawać ścieżkę obiektów, która wraca do punktu startu.

### P-208 · Błąd budowy terenu lub jaskini blokuje ponowienie tych samych ustawień

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): klucz lądu i jaskini zapisuje się po udanej budowie, a nowa jaskinia powstaje przed usunięciem poprzedniej (jaskinia: sprawdzona w kodzie, ląd: próbą).

- **Kod**  [Pamiętanie konfiguracji jaskini](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/world.js#L195-L202), [ustawianie terenu po zmianie zasobu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/world.js#L231-L240).
- **Przyczyna i skutek**  Obie ścieżki zapisują klucz konfiguracji przed ukończeniem budowy. Po wyjątku klucz informuje, że świat jest aktualny. Jaskinia dodatkowo usuwa poprzedni model przed przygotowaniem nowego.
- **Potwierdzenie w Node.js**  W próbie z jednorazową awarią `setLand()` ponowne wywołanie dla dokładnie tych ustawień nie wywołało budowy drugi raz. W próbie jaskini pierwsza wersja została zwolniona, budowa drugiej rzuciła wyjątek, a następna synchronizacja nie dodała żadnej jaskini.
- **Propozycja**  Zapisywać klucz dopiero po udanej budowie. Dla jaskini najpierw przygotować następny model, a po sukcesie podmienić i zwolnić poprzedni.

### P-209 · Po błędzie kontroli Doktor nadal pozwala wykonać poprawkę z poprzedniego wyniku

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): nieudane badanie czyści listę i poprawki poprzedniego.

- **Kod**  [Obsługa nieudanej kontroli](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/editor/js/ui/doctor-panel.js#L8-L23), [przyciski wykonujące zachowane polecenie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/editor/js/ui/doctor-panel.js#L24-L41).
- **Przyczyna i skutek**  Nieudana kontrola zmienia wyłącznie tekst podsumowania. Wiersze i przyciski starego wyniku zostają aktywne. Stara poprawka może wtedy działać na zmienionej scenie bez aktualnego potwierdzenia problemu.
- **Potwierdzenie w Node.js**  Po udanej kontroli z jednym przyciskiem poprawki kolejna kontrola zwróciła błąd. W izolowanym DOM nadal był jeden wiersz, a kliknięcie jego przycisku ponownie wywołało polecenie mutujące scenę.
- **Propozycja**  Przy błędzie czyścić listę albo oznaczać ją jako poprzedni wynik i wyłączać przyciski. Weryfikować aktualność poprawki tuż przed wykonaniem.

### P-210 · Błąd opcjonalnego dziennika zatrzymuje dostarczenie zdarzenia do silnika

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): błąd dziennika nie zatrzymuje zdarzenia.

- **Kod**  [Rejestrowanie i rozsyłanie zdarzeń](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/core/events.js#L10-L23), [dziennik dostarczany przez edytor](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/editor/js/main.js#L83-L87).
- **Przyczyna i skutek**  Własny dziennik jest wywoływany przed pętlą dostarczającą zdarzenie, poza ochroną błędów słuchaczy. Jeśli zgłosi wyjątek, zdarzenie pozostaje w historii, choć nie dotarło do reguł ani innych odbiorców.
- **Potwierdzenie w Node.js**  Dziennik kontrolny rzucił jednorazowy wyjątek. Zdarzenie było w `history()`, licznik wywołań aktywnego słuchacza pozostał na 0, a wyjątek wyszedł z `emit()`.
- **Propozycja**  Obsłużyć wyjątek opcjonalnego dziennika oddzielnie i wykonać rozsyłanie. W próbie kontrolnej wymagać dotarcia zdarzenia do wszystkich sprawnych słuchaczy.

### P-211 · Sklejanie zrównuje materiały z innym testem głębokości

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): funkcja testu głębokości i inne pola stanu materiału są w podpisie.

- **Kod**  [Pola podpisu materiału](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/merging.js#L37-L59), [materiał zastępczej siatki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/merging.js#L142-L149).
- **Przyczyna i skutek**  Podpis sklejanego materiału obejmuje włączenie testu głębokości, ale pomija konkretną funkcję testu. Siatki z różnymi sposobami porównywania głębokości trafiają do jednego rysowania i obie przejmują funkcję pierwszej.
- **Potwierdzenie w Node.js**  Dwie siatki Three.js z `LessDepth` i `AlwaysDepth` zostały sklejone w dwie części jednej siatki zastępczej. Jej materiał miał `LessDepth`, więc druga część utraciła `AlwaysDepth`.
- **Propozycja**  Uwzględnić funkcję testu i inne pola mające znaczenie dla zgodności renderowania w podpisie materiału albo odrzucać z łączenia materiały z niestandardowym stanem renderera.

### P-212 · Włączenie przezroczystości materiału może uczynić przezroczystą również drugą sklejoną część

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): przezroczystość jest w podpisie, więc jej włączenie wyjmuje część.

- **Kod**  [Warunek sklejalności](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/merging.js#L28-L35), [podpis i śledzenie zmian](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/merging.js#L40-L59) oraz [krok aktualizacji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/merging.js#L154-L169).
- **Przyczyna i skutek**  Początkowa kontrola odrzuca przezroczyste materiały. Późniejsze porównanie podpisu pomija pole `transparent`. Zmiana tego pola bez zamiany materiału i bez jednoczesnej zmiany pozostałych właściwości pozostawia siatkę w dotychczasowym połączeniu.
- **Potwierdzenie w Node.js**  Dwie siatki ze sklonowanymi materiałami zostały sklejone. Ustawienie wyłącznie `transparent = true` na pierwszym materiale pozostawiło obie części w siatce zastępczej, która stała się przezroczysta. Zmiana dodatkowo śledzonego `opacity` spowodowała oczekiwane rozłączenie.
- **Propozycja**  Przeliczać sklejalność, gdy zmienia się któreś z pól używanych przez jej warunek. Dodać próbę samej zmiany `transparent` bez podmiany materiału.

### P-213 · Instancje gubią warstwę renderowania podaną na modelu

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): instancje grupują się także według warstw i je dostają.

- **Kod**  [Klucz grupy instancji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/instancing.js#L14-L29), [tworzenie i aktualizacja InstancedMesh](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/instancing.js#L39-L74).
- **Przyczyna i skutek**  Grupowanie stosuje tylko parę materiału i geometrii. Zastępcza siatka pozostaje na domyślnej warstwie nawet wtedy, gdy źródła korzystają z odrębnych warstw widoku. Taki zamiennik może pokazać obiekty kamerze niewłaściwej warstwy i ukryć je właściwej.
- **Potwierdzenie w Node.js**  Dwie rzeczywiste siatki Three.js współdzieliły geometrię i materiał, ale miały maski 16 i 32. Aktualizacja utworzyła jeden InstancedMesh z maską 1. Dotyczy instancjonowania, oddzielnego modułu od sklejania z P-43.
- **Propozycja**  Włączać maskę warstw do zgodności grupy oraz przekazywać ją na InstancedMesh. Śledzić późniejsze zmiany maski lub pozostawić nietypowe siatki bez instancjonowania.

### P-214 · Uproszczony LOD zatrzymuje starą geometrię po zmianie wierzchołków w miejscu

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): pamięć uproszczeń jest ważna dla wersji atrybutów.

- **Kod**  [Pamięć uproszczeń](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/simplify.js#L11-L19), [przechowanie wyniku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/render/simplify.js#L34-L44), [wykorzystanie przez świat](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2149997bf7943a8d349a9fa022346a655c1b2bec/js/engine/world.js#L134-L145).
- **Przyczyna i skutek**  Uproszczenie jest zapamiętane według obiektu geometrii i liczby komórek. Późniejsza zmiana atrybutu położenia tego samego obiektu nie unieważnia wpisu. Najdalsza wersja może dostać siatkę z wcześniejszego stanu.
- **Potwierdzenie w Node.js**  Po zwiększeniu szerokości źródła ×3 w miejscu kolejne uproszczenie zwróciło ten sam obiekt o rozpiętości X około 7,31 m. Uproszczenie nowej kopii z aktualnymi wierzchołkami dało około 24,23 m.
- **Propozycja**  Traktować obliczenia jako ważne dla konkretnej wersji geometrii. Aktualizować pamięć po zmianie atrybutów lub ustalić i egzekwować kontrakt niezmiennych szablonów przekazywanych do uproszczenia.

### P-215 · Po odrzuconym ładowaniu silnik nadal wskazuje nową scenę

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): po nieudanym wczytaniu wraca poprzednia scena, w danych i w świecie; gra zostaje zatrzymana.

- **Kod**  [Zatwierdzenie sceny przed budową](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/engine/game.js#L56-L68), [kontrakt wczytywania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/docs/guides/engine-api.md#L19-L28).
- **Przyczyna i skutek**  `load()` zatrzymuje grę, ustawia nową scenę i dopiero potem synchronizuje modele oraz środowisko. Gdy budowa rzuci wyjątek, obietnica jest odrzucona, ale magazyn wskazuje nową scenę, a świat może zawierać tylko część jej modeli.
- **Potwierdzenie w Node.js**  Z oryginalną funkcją `load()` i kontrolowaną awarią budowy nowy plik został odrzucony. `game.scene` wskazało mimo to nową scenę, a wcześniejsza rozgrywka pozostała zatrzymana.
- **Propozycja**  Budować i sprawdzać nowy stan przed ostatecznym przełączeniem. Jeżeli budowa musi używać aktywnego świata, odtworzyć poprzedni stan po błędzie.

### P-216 · Wynik game.load() udostępnia bezpośrednio dane aktywnej sceny

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): `load()` zwraca kopię sceny.

- **Kod**  [Zapis i zwrócenie tej samej sceny](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/engine/game.js#L58-L68), [odłączona kopia w getterze](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/engine/game.js#L83-L89).
- **Przyczyna i skutek**  Getter sceny zwraca kopię, jednak zakończone `load()` zwraca ten sam obiekt, który zapisano w silniku. Zmiana wyniku omija synchronizację danych z modelem. To osobne wejście od poleceń edytora z P-202.
- **Potwierdzenie w Node.js**  Po poprawnym odczycie ustawiłem X obiektu na 42 za pomocą zwróconego wyniku. `game.scene` pokazało 42 mimo braku kolejnego wczytania i synchronizacji.
- **Propozycja**  Zwracać odłączoną kopię albo wyłącznie informacje o przebiegu ładowania. Ustalić jeden kontrakt zwracanych danych dla obu wejść.

### P-217 · Włączenie reguły startowej podczas startu może wykonać ją dwukrotnie

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): reguła startowa włączona w czasie startu przez wcześniejszą nie rusza drugi raz.

- **Kod**  [Natychmiastowy skutek włączenia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/scene/rules.js#L197-L201), [przebieg reguł startowych](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/scene/rules.js#L233-L247).
- **Przyczyna i skutek**  Reguła startowa może włączyć inną, dotychczas wyłączoną regułę startową. Włączenie wykonuje cel od razu. Jeśli cel jest dalej w tej samej liście, pętla startowa dochodzi do już aktywnego celu i wykonuje go drugi raz, gdy nie ma flagi `once`.
- **Potwierdzenie w Node.js**  W scenie z dwiema regułami pierwsza włączyła drugą. Druga miała jedyny skutek dodający jeden do licznika. Po jednym `start()` licznik wyniósł 2.
- **Propozycja**  Rozdzielić kolejkę początkowych wyzwalaczy od skutku włączenia. Zapewnić dokładnie jedno uruchomienie dla tej samej aktywacji na starcie.

### P-218 · Ponowne uruchomienie wykonawcy dodaje drugą kopię słuchaczy reguł

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): ponowny start najpierw odpina poprzednie słuchacze.

- **Kod**  [Subskrypcje i reset stanu w start()](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/scene/rules.js#L231-L247), [odpinanie w stop()](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/scene/rules.js#L290-L296).
- **Przyczyna i skutek**  `start()` resetuje stan reguł bez zdjęcia poprzednich słuchaczy. Jeśli klient użyje publicznego startu ponownie na tej samej instancji, kolejne zdarzenie wywoła zduplikowane skutki.
- **Potwierdzenie w Node.js**  Wykonałem `start()` dwa razy na tej samej instancji, a potem wysłałem jedną odpowiedź dialogu. Reguła bez `once` zwiększyła licznik o 2.
- **Propozycja**  Odłączać dotychczasowych słuchaczy przed ponownym startem albo jawnie wymagać zakończenia aktywnej sesji i zgłaszać błąd przed zapisaniem kolejnych subskrypcji.

### P-219 · Odczyt zapisu uruchamia reguły dodane później jako domyślnie wyłączone

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): zapis pamięta listę znanych reguł, reguła dodana później zostaje taka, jak w scenie.

- **Kod**  [Początkowy stan wyłączenia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/scene/rules.js#L233-L243), [nadpisanie zbioru podczas odczytu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/scene/rules.js#L249-L269).
- **Przyczyna i skutek**  Odtworzenie zastępuje cały zbiór wyłączonych reguł nazwami z zapisu. Brak nowej reguły na starej liście oznacza wtedy aktywność, choć nowa definicja ma `off: true`. W efekcie reguła może zacząć działać podczas wczytanej rozgrywki bez polecenia włączenia.
- **Potwierdzenie w Node.js**  Stary stan bez wpisu o nowej regule został odczytany na scenie z domyślnie wyłączoną regułą `every: 1`. Zbiór wyłączonych był pusty, a po 1 s licznik wzrósł.
- **Propozycja**  Zapisywać, które reguły istniały przy tworzeniu zapisu, i zachowywać ustawienia domyślne dla nowych. Ustalić zachowanie przy odczycie wcześniejszych formatów.

### P-220 · Oczekujące działanie może po wczytaniu wykonać nową wersję reguły

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): w zapisie jest skrót skutków; zmieniona reguła nie kończy starych, wczytanie daje ostrzeżenie.

- **Kod**  [Zapis indeksu oczekującego działania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/scene/rules.js#L249-L254), [odtwarzanie kolejki z bieżącej definicji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/scene/rules.js#L255-L271), [obsługa zmienionej sceny](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/engine/game-save.js#L79-L102).
- **Przyczyna i skutek**  Zapis przechowuje nazwę reguły i pozycję w kolejce skutków. Po edycji reguły o tej samej nazwie odczyt bierze nowe instrukcje z tego samego indeksu, choć kolejkę utworzono dla innej czynności.
- **Potwierdzenie w Node.js**  Zapis utworzyłem, gdy reguła oczekiwała na zwiększenie A. Po zastąpieniu jej skutku zwiększeniem B i odczycie tej kolejki po upływie opóźnienia wzrosło B. A pozostało bez zmian.
- **Propozycja**  Zapisywać tożsamość wersji reguły i odrzucać kolejkę po zmianie jej instrukcji albo przechowywać oczekujące skutki wraz z danymi potrzebnymi do bezpiecznego, zgodnego odtworzenia.

### P-221 · Pętla dźwiękowa nadal gra po usunięciu jej ze stanu zachowania

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): dźwięk, którego klucza nie ma w stanie zachowania, cichnie i wraca razem z kluczem.

- **Kod**  [Aktualizacja pętli zachowania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/scene/sounds.js#L145-L158), [kontrakt źródeł dźwięku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/scene/sounds.js#L13-L22).
- **Przyczyna i skutek**  Aktualizacja ustawia poziom tylko uchwytom wymienionym w bieżącym wyniku. Gdy stan zwraca pustą listę pętli albo `null`, stary uchwyt nadal gra z poprzednią głośnością i pozycją. Dostawcy, którzy stale zwracają każdy klucz i ustawiają poziom 0, omijają ten przypadek.
- **Potwierdzenie w Node.js**  Uchwyt kontrolny dostał tę samą głośność 0,7 w trzech kolejnych odczytach. Pierwszy wynik zawierał pętlę, drugi pustą listę, a trzeci `null`. Wyciszenie nastąpiło przy zatrzymaniu wszystkich dźwięków.
- **Propozycja**  Uzgodnić znaczenie braku klucza. Dla pełnej migawki stanu wygaszać uchwyty bez odpowiednika i pozwolić wznowić je, gdy klucz pojawi się ponownie.

### P-222 · Dane w historii zdarzeń można zmienić po ich dostarczeniu

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): historia zdarzeń trzyma i zwraca kopie.

- **Kod**  [Referencja danych przy zapisie i odczycie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/core/events.js#L13-L26), [udostępnienie historii w edytorze](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/editor/js/main.js#L110-L114).
- **Przyczyna i skutek**  Historia przechowuje obiekt wejściowy, a jej odczyt kopiuje samą tablicę. Późniejsza zmiana treści przez nadawcę albo przez konsumenta historii modyfikuje to, co zostało zarejestrowane. Może to zmienić zapis diagnostyczny po fakcie.
- **Potwierdzenie w Node.js**  Wysłane zdarzenie miało pole X równe 1. Po zmianie przez nadawcę historia pokazała 2. Po zmianie przez wynik `history()` kolejny odczyt pokazał 3, a wartość 3 otrzymał też oryginalny obiekt nadawcy.
- **Propozycja**  Zapisywać niezależną migawkę danych zdarzenia i zwracać kopie lub wartości tylko do odczytu. Zachować udokumentowany kontrakt dla typów danych, które mogą trafiać do historii.

### P-223 · Jedno kliknięcie presetu grafiki uruchamia zapis i odświeżanie dla każdego pola

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): preset ustawia wszystkie pola jedną zmianą (powiadomień 1 zamiast 6).

- **Kod**  [Ustawianie pól presetu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/screens.js#L28-L34) i [obsługa kliknięcia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/screens.js#L57-L65), [przekazanie do magazynu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/gameui.js#L119-L146), [odświeżanie grafiki w grze](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/engine/play.js#L41-L51).
- **Przyczyna i skutek**  Ekran ustawia każde pole osobnym wywołaniem, które natychmiast zapisuje ustawienia i powiadamia obserwatorów. Gra może wielokrotnie przeliczyć grafikę i środowisko podczas obsługi jednego kliknięcia. Obserwatorzy dostają też kombinacje starych i nowych ustawień przed ukończeniem zmiany.
- **Potwierdzenie w Node.js**  Kliknięcie standardowego presetu Maksimum w izolowanym interfejsie uruchomiło 22 powiadomienia rzeczywistego magazynu. Końcowy preset był prawidłowy.
- **Propozycja**  Przekazywać zestaw pól wraz z nazwą presetu w jednej zmianie magazynu. Przeliczać grafikę i odświeżać ekran po zatwierdzeniu całości.

### P-224 · Dwa okna o tym samym ID pozostawiają niezarządzany element interfejsu

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): działa pierwsze okno o danym id, powtórzone odpada z ostrzeżeniem w dzienniku.

- **Kod**  [Normalizacja ID okien](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/gameui.js#L81-L93), [budowa i usuwanie okien](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/gameui.js#L202-L216).
- **Przyczyna i skutek**  Normalizacja pozwala zachować powtórzone ID. Oba elementy trafiają do warstwy okien, a drugie przypisanie w mapie przesłania pierwsze. Przebudowa usuwa tylko element z mapy, pozostawiając wcześniejszy w tej samej warstwie.
- **Potwierdzenie w Node.js**  Dwa okna z ID `same` dały dwa elementy DOM. Po zmianie definicji na pustą listę okien w warstwie został jeden element.
- **Propozycja**  Odrzucać powtórzenia ID z opisem albo stosować jednoznaczne identyfikatory przy normalizacji. Usuwać wszystkie elementy i ich uchwyty przed przebudową warstwy.

### P-225 · Zmiana nazwy reguły przez API pozostawia odwołanie do starej nazwy

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): wspólna `renameRule` dla API i okna Reguły zmienia też odwołania `enable` i `disable`, bez względu na wielkość liter.

- **Kod**  [Zmiana nazwy przez polecenie API](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/scene/api.js#L360-L370), [obsługa zmiany nazwy w edytorze](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/editor/js/ui/rules-panel.js#L119-L124), [wykonanie odwołania w regułach](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/scene/rules.js#L197-L201).
- **Przyczyna i skutek**  Edytor przy zmianie nazwy aktualizuje odwołania w skutkach `enable` i `disable`. Polecenie API zmienia tylko identyfikującą nazwę reguły. Pozostałe reguły mogą przestać włączać albo wyłączać cel.
- **Potwierdzenie w Node.js**  Po zmianie `Target` na `Renamed` polecenie zwróciło sukces, a druga reguła nadal zawierała `enable: Target`. Rzeczywista kontrola reguł zgłosiła brak celu oraz nieosiągalność reguły domyślnie wyłączonej.
- **Propozycja**  Użyć wspólnej operacji zmiany nazwy i aktualizacji odwołań w panelu oraz w API. Sprawdzać zgodność z wyszukiwaniem nazw bez rozróżniania wielkości liter.

### P-226 · Wartość null na liście okna gry przerywa rysowanie całej listy

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): jak P-82; brak nazwy — „—”.

- **Kod**  [Przyjęcie bloków listy w UI](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/gameui.js#L88-L91), [renderowanie wpisów listy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/gameui.js#L192-L205).
- **Przyczyna i skutek**  Renderowanie uznaje każdy element typu object za rekord i odczytuje jego nazwy oraz liczności. W JavaScripcie do tej gałęzi trafia też `null`. Odczyt `x.name` rzuca wyjątek, zatrzymując przerysowanie okna także dla pozostałych pozycji.
- **Potwierdzenie w Node.js**  Funkcja rysująca poprawnie zbudowała listę z jednym przedmiotem. Dane `[null, {name: "Part"}]` zakończyły się wyjątkiem przy odczycie `name`.
- **Propozycja**  Zdefiniować dopuszczalne elementy listy i pominąć puste wpisy albo pokazać dla nich czytelny zamiennik. Zachować renderowanie pozostałych rekordów.

## Dalsza kontrola drzewek, UI i dźwięku od P-227

### P-227 · Wynik premii drzewka zależy od kolejności zakupów

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): liczby mają pierwszeństwo przed „włączone”, bez względu na kolejność; pomieszane rodzaje zgłasza lekarz (`mixed-effect`).

- **Kod**  [dopuszczalne wartości efektu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L52-L59), [zakupy i sumowanie efektów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L122-L136).
- **Przyczyna i skutek**  Ten sam klucz może przyjąć liczbę albo `true`. Kolejna liczba nadpisuje `true`, a kolejne `true` nadpisuje sumę. Identyczny stan poziomów daje różne premie zależnie od kolejności kliknięć.
- **Potwierdzenie w Node.js**  Dwa ulepszenia dodające `{Mixed: true}` i `{Mixed: 5}` dały `5` przy zakupie pierwszego przed drugim oraz `true` przy odwrotnej kolejności.
- **Propozycja**  Ustalić jeden typ dla klucza efektu i zgłaszać konflikt w Doktorze albo określić stałą regułę łączenia typów niezależną od historii zakupów.

### P-228 · Import drzewka usuwa własnego rodzica przed kontrolą Doktora

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): własny rodzic zostaje po imporcie i lekarz go zgłasza (`self-parent`).

- **Kod**  [normalizacja rodziców](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L52-L61), [warunek dostępności](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L98-L106), [diagnostyka własnego rodzica](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L195-L205).
- **Przyczyna i skutek**  Normalizacja odrzuca odwołanie do samego siebie. Doktor traci możliwość wyjaśnienia błędu. Pole `all` może zacząć wymagać tylko pozostałych rodziców i wpuścić gracza do błędnie skonfigurowanej gałęzi.
- **Potwierdzenie w Node.js**  Węzeł `p` z `parents: ["p", "core"]` i `all: true` po normalizacji miał tylko rodzica `core`, stan `available` i zero zgłoszeń Doktora.
- **Propozycja**  Zachować informację o usuniętym odwołaniu i pokazać ją w Doktorze. Odrzucić albo wstrzymać dostępność błędnej definicji, dopóki autor jej nie poprawi.

### P-229 · Synteza formantowa gubi spółgłoski na końcu słowa

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): plan mowy ma spółgłoski z końca wyrazu, w dźwięku i w ruchu ust. Wysokość samogłosek zostaje ta sama.

- **Kod**  [zapis końcowych spółgłosek w sylabach](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/voice/voicekit.js#L101-L116), [tworzenie wspólnego planu mowy i ust](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/voice/voicekit.js#L124-L145).
- **Przyczyna i skutek**  Podział tekstu zachowuje końcowe spółgłoski w `tail`, lecz plan tworzy zdarzenia tylko dla początku sylaby i samogłoski. Wyrazy różniące się końcówką mogą dać identyczny dźwięk formantowy i animację ust.
- **Potwierdzenie w Node.js**  Przy identycznym generatorze losowym `planBabble("kot")` i `planBabble("ko")` zwróciły identyczne plany. Zdarzenia obejmowały `k`, `o` oraz przerwę.
- **Propozycja**  Przetwarzać rozpoznane końcowe spółgłoski po samogłosce i przed przerwą. Sprawdzić tę samą parę wyrazów w planie dźwięku i animacji ust.

### P-230 · Eksport MIDI dopuszcza zerowe tempo

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): eksport MIDI używa tych samych zakresów co odtwarzacz (`sane` w `data.js`).

- **Kod**  [bezpośredni odczyt parametrów eksportu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/musickit/compose.js#L74-L81), [zapis zdarzenia tempa MIDI](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/musickit/compose.js#L155-L167), [walidacja tempa odtwarzacza](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/musickit/musickit.js#L88-L118).
- **Przyczyna i skutek**  Odtwarzacz sprawdza tempo w zakresie 20–300. Eksporter utworu bierze tempo bezpośrednio z parametrów i zapisuje wynik w bajtach. Wartość zero tworzy zdarzenie o zerowym czasie ćwierćnuty.
- **Potwierdzenie w Node.js**  Eksport `firstlight` z tempem równym 0 zapisał zdarzenie `FF 51 03 00 00 00`.
- **Propozycja**  Użyć wspólnej walidacji tempa w odtwarzaczu i eksporterze. W próbie kontrolnej odczytać z pliku MIDI wartość dla poprawnego tempa i odrzucanych ustawień.

### P-231 · Błąd uruchomienia nagrywania zostawia mikser bez szyn

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): mikser udostępnia kontekst dopiero z całym grafem, a po błędzie próbuje od nowa. Bez nagrywania gra zwyczajnie.

- **Kod**  [kolejność tworzenia grafu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/mixer.js#L28-L47), [warunek uruchomienia i dostęp do szyn](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/mixer.js#L49-L66).
- **Przyczyna i skutek**  Mikser zapisuje `ctx` przed utworzeniem szyn i próbuje skonfigurować nagrywanie w tym samym przebiegu. Błąd tworzenia wyjścia dla nagrywania przerywa start. Kolejne wywołania widzą zapisany kontekst i zakładają, że graf już działa.
- **Potwierdzenie w Node.js**  Zastępczy Web Audio zwrócił błąd z `createMediaStreamDestination`. Po błędzie `started` nadal wynosiło `true`, a `bus("sfx")` zwracało `undefined`. Ponowny odczyt nie podjął drugiej próby inicjalizacji.
- **Propozycja**  Udostępniać kontekst po utworzeniu podstawowego grafu. Wyjście nagrywania zainicjalizować niezależnie i udostępnić jego status. Po błędzie samego grafu posprzątać nieukończoną konfigurację.

### P-232 · Głęboki węzeł promienistego drzewka wypada poza małe okno

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): gdy okno jest małe, piksel grafiki maleje, aż każdy poziom się zmieści.

- **Kod**  [dopuszczalna głębokość](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L52-L56), [obliczanie rozmiaru pierścienia i pozycji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/radial.js#L58-L85).
- **Przyczyna i skutek**  Układ najpierw oblicza promień według wolnego miejsca, potem podnosi go do co najmniej 12 pikseli siatki. Głęboki węzeł może wypaść poza płótno mimo prawidłowej definicji.
- **Potwierdzenie w Node.js**  Przy rozmiarze kontenera 320 × 240, głębokości 8 i kącie 0 środek węzła wyszedł na `y = -1`. Przy 800 × 600 ten sam węzeł był na `y = 44` siatki.
- **Propozycja**  Zachować możliwość zmieszczenia grafu z marginesem na kafle albo udostępnić przewijanie i powiększenie, gdy kontener jest za mały. Sprawdzić dostępność kafla także w obszarze kliknięcia.

### P-233 · Kolejność węzłów wpływa na statystyki drzewka z pętlą

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): najdroższa i najdłuższa droga liczone od rdzenia najtańszym dojściem, więc pętla i kolejność nic nie zmieniają.

- **Kod**  [obliczanie kosztu i zapamiętywanie drogi](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L164-L188), [kontrola pętli i osiągalności](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L207-L219).
- **Przyczyna i skutek**  Wynik drogi wyliczonej w trakcie odwiedzania konkretnego przodka trafia do wspólnej pamięci. Przy bocznym połączeniu z rdzeniem taki wynik może nie pasować przy odrębnym obliczeniu. Doktor zgłasza pętlę w obu przypadkach, a gra wciąż pozwala wejść na gałąź od rdzenia.
- **Potwierdzenie w Node.js**  Dla `A` z rodzicami `B` lub `core` oraz `B` z rodzicem `A` kolejność `A, B` wskazała w statystykach koszt 2 i 1 krok. Kolejność `B, A` wskazała koszt 11 i 2 kroki, przy tej samej definicji połączeń.
- **Propozycja**  Ustalić zachowanie statystyk przy pętli. Jeśli liczenie ma działać dla osiągalnych gałęzi, wyznaczać drogi od rdzenia bez zapamiętywania nieosiągalności zależnej od bieżącego stosu wywołań.

### P-234 · Nagranie muzyki dostaje rozszerzenie WebM także w innym formacie

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): typ i rozszerzenie pliku pochodzą z rejestratora.

- **Kod**  [wybór rejestratora i budowa pliku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/labs/sound/sound.js#L105-L119).
- **Przyczyna i skutek**  Jeśli przeglądarka nie obsługuje żądanej kombinacji WebM i Opus, laboratorium pozwala rejestratorowi wybrać domyślny format. Na końcu zawsze etykietuje otrzymane bajty jako `audio/webm` i zapisuje je z rozszerzeniem `.webm`.
- **Potwierdzenie w Node.js**  Podstawiony rejestrator wybrał `audio/mp4`. Ścieżka zapisu nadal wysłała do pobrania plik `.webm` z etykietą `audio/webm`.
- **Propozycja**  Odczytać rzeczywisty typ z rejestratora albo fragmentów nagrania i powiązać go z rozszerzeniem pliku. Przetestować wymuszony format oraz format domyślny.

### P-235 · Nieudana próba startu może zablokować następne nagranie

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): błąd startu jest pokazany i nie blokuje następnego nagrania.

- **Kod**  [stan rejestratora, start i oba przyciski](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/labs/sound/sound.js#L105-L130).
- **Przyczyna i skutek**  `rec` otrzymuje obiekt przed `rec.start()`. Gdy start rzuci wyjątek, uchwyt pozostaje przy nieaktywnym rejestratorze. Kliknięcie Record przechodzi wtedy do `stopRec()`, który pomija nieaktywny rejestrator i nie zwalnia uchwytu. Przycisk nagrania z limitem też nie podejmuje nowej próby.
- **Potwierdzenie w Node.js**  Zastępczy rejestrator rzucił błąd z `start()`. `stopRec()` pozostawił `rec.state === 'inactive'` oraz zajęty uchwyt.
- **Propozycja**  Udostępnić `rec` po udanym starcie albo wyczyścić stan w jednej procedurze sprzątania. Wyświetlić błąd i przywrócić możliwość nagrania po błędzie startu oraz zdarzeniu `error`.

### P-236 · Nagranie 60 s może zatrzymać się już po 59,75 s

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): limit liczony jest w milisekundach, zaokrąglenie tylko w napisie.

- **Kod**  [zegar nagrania i porównanie z limitem](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/labs/sound/sound.js#L119-L130).
- **Przyczyna i skutek**  Ten sam zaokrąglony czas służy do prezentacji oraz do zatrzymania nagrania. Po odczycie 59,75 s etykieta pokazuje 60 s, a warunek limitu już wywołuje `stop()`.
- **Potwierdzenie w Node.js**  Próba z zegarem ustawionym na 59 750 ms dała odczyt `Recording… 60 s / 60` i pobranie nagrania w tym samym kroku.
- **Propozycja**  Porównać surowe milisekundy z limitem. Zaokrąglać czas wyłącznie na potrzeby etykiety.

### P-237 · Krótki wektor zmienia część współrzędnych słuchacza przed błędem

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): położenie słuchacza i źródła zmienia się tylko dla trzech skończonych współrzędnych.

- **Kod**  [pozycja słuchacza i źródła dźwięku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/mixer.js#L79-L98).
- **Przyczyna i skutek**  Sprawdzenie skończoności akceptuje krótsze wektory. Przypisania odbywają się kolejno, więc po zmianie `x` i `y` pole `z` otrzymuje `undefined`. Podobny warunek ma ustawianie pozycji źródła.
- **Potwierdzenie w Node.js**  Po prawidłowej pozycji `[0, 0, 9]`, wejście `[1, 2]` spowodowało błąd przy `z` w kontrolowanym interfejsie Web Audio. Zarejestrowana pozycja w momencie błędu to `[1, 2, 9]`.
- **Propozycja**  Przed zmianą któregokolwiek pola sprawdzić trzy składowe każdego wymaganego wektora. Dodać próby długości 0, 2 i 3 oraz wektora zawierającego nieliczbową wartość.

### P-238 · Pauza zegara audio może wyciszyć kwestię przed jej odtworzeniem

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): efekty mowy odpinają się według zegara dźwięku, więc pauza ich nie ucina.

- **Kod**  [harmonogram wypowiedzi i odłączenie grafu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/voice/voicekit.js#L212-L228).
- **Przyczyna i skutek**  Start i koniec wypowiedzi są wyrażone w czasie AudioContext. Odłączenie efektów używa zegara ściennego. Jeśli AudioContext długo pozostaje zawieszony, zegar ścienny odłącza graf zanim zaplanowana mowa przejdzie przez wyjście.
- **Potwierdzenie w Node.js**  Zegar kontekstu pozostał na 0 s, a wypowiedź miała zacząć się w 0,05 s i skończyć w 1,55 s. Callback po 4050 ms odłączył wejście efektów przy audio nadal na 0 s.
- **Propozycja**  Oprzeć sprzątanie na zakończeniu źródeł i upływie ogona efektu w czasie audio. Zachować osobną ścieżkę natychmiastowego `stop()`.

### P-239 · Cofnięcie do usuniętego ekranu rozjeżdża menu ze stanem

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): historia traci usunięte ekrany, a cofanie je omija; gdy nic nie zostało, menu się zamyka.

- **Kod**  [rysowanie definicji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/screens.js#L103-L113), [historia, cofanie i podmiana definicji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/screens.js#L122-L135).
- **Przyczyna i skutek**  Po zmianie listy ekranów usunięte ID może pozostać w historii. `back()` ustawia je jako aktualne i emituje zdarzenie. Funkcja rysująca nie znajduje definicji i zostawia na ekranie poprzednią zawartość.
- **Potwierdzenie w Node.js**  Otwarcie `a`, potem `b`, podmiana definicji na samo `b` i cofnięcie dały stan `a` oraz zdarzenie `screen, a, back`. DOM nadal pokazywał `b`.
- **Propozycja**  Korygować historię po zmianie definicji. Przy cofnięciu przeskakiwać brakujące pozycje i zamknąć menu, gdy nie ma już poprawnego poprzedniego ekranu.

### P-240 · Preset UI publikuje częściowo zmienioną konfigurację

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): razem z P-223: słuchacze dostają od razu komplet.

- **Kod**  [publikacja pojedynczej zmiany](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/screens.js#L28-L34), [nakładanie pól presetu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/screens.js#L57-L65).
- **Przyczyna i skutek**  Każde pole presetu osobno wywołuje `setState()`. Słuchacze mogą zobaczyć nazwę nowego presetu z wartościami starego lub zastosować część ustawień przed kolejnym powiadomieniem.
- **Potwierdzenie w Node.js**  Preset `high` zawierał `preset`, `scale` i `shadow`. Jedno kliknięcie wysłało trzy powiadomienia. Pierwsze niosło `preset: high`, `scale: 0.5` i `shadow: false`, a dopiero ostatnie komplet nowych wartości.
- **Propozycja**  Przygotować wspólną kopię stanu, zastosować cały preset i opublikować jedno powiadomienie. Próba ma sprawdzić wyłącznie komplet wartości docierający do obserwatora.

### P-241 · Okno ilości może zatwierdzić inną liczbę niż pokazywana

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): zatwierdzana jest liczba z pola: przyciski i „wszystko” dokładne, kółko zaokrąglone i w granicach.

- **Kod**  [zaokrąglenie podglądu i zatwierdzenie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/widgets.js#L75-L90).
- **Przyczyna i skutek**  Przyciski szybkich ilości i kółko zmieniają `amt`, ale zaokrąglają wyłącznie wartość prezentowaną w polu. Zatwierdzenie odczytuje poprzednią, precyzyjniejszą liczbę. Gracz może wykonać operację na większej lub mniejszej ilości niż widzi w potwierdzeniu.
- **Potwierdzenie w Node.js**  Preset `0.149` przy `digits: 1` ustawił w polu `0.1`. Przycisk OK przekazał do `onOk` liczbę `0.149`.
- **Propozycja**  Użyć jednej wartości do prezentacji i zatwierdzenia po zastosowaniu tych samych reguł ograniczenia oraz precyzji. Jeśli potrzebna jest precyzyjniejsza wartość, pokazać ją również w polu.

### P-242 · Po zmianie ziarna MIDI zawiera inną melodię niż odtwarzacz

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): zmiana ziarna albo skali przelicza plan melodii grającego utworu. Próba: te same nuty co przy ziarnie ustawionym od początku.

- **Kod**  [planowanie i użycie melodii odtwarzacza](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/musickit/musickit.js#L525-L555), [zmiana ziarna i eksport](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/musickit/musickit.js#L811-L839), [przeliczenie melodii MIDI](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/musickit/compose.js#L73-L79), [opis melodii i eksportu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/docs/labs/sound.md#L104-L124).
- **Przyczyna i skutek**  `setParams()` po zmianie ziarna zmienia generator, ale zachowuje plan melodii bieżącego utworu. Eksport komponuje nowy plan z aktualnego ziarna. Rozbieżność obejmuje zapisane nuty melodii.
- **Potwierdzenie w Node.js**  W działającym odtwarzaczu `First light` zmiana ziarna z 1 na 802 zachowała poprzedni plan zwrotki. Pierwsza nuta miała stopień 0 w planie odtwarzacza i 2 w planie wyliczonym przez kompozytor MIDI. Plan odczytano przez tymczasową sondę w kopii modułu, a Web Audio zastąpiono kontrolowanym interfejsem.
- **Propozycja**  Przeliczać plan przy zmianie ziarna w jasno określonym miejscu odtwarzania albo eksportować ziarno i plan rzeczywiście używane w bieżącym utworze.

### P-243 · Import bez komunikatu zmienia nieobsługiwaną wersję drzewka na 1

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): inna wersja niż 1 jest odrzucana z opisem.

- **Kod**  [domyślna wersja i kontrola importu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L31-L44), [przyjęcie znormalizowanej definicji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/labs/trees/trees.js#L61-L65), [komunikat importu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/labs/trees/trees.js#L194-L199).
- **Przyczyna i skutek**  Normalizacja sprawdza nazwę formatu i tablicę węzłów, lecz pomija jawne pole wersji. Wynik otrzymuje wersję 1 nawet dla pliku deklarującego wersję 2, co może ukryć potrzebę migracji i utratę nowych pól.
- **Potwierdzenie w Node.js**  Wejście `{format: 'gamelab-tree', version: 2, nodes: []}` zwróciło format z `version: 1` bez błędu. Dotychczasowy import bez pola wersji również zwrócił wersję 1.
- **Propozycja**  Rozróżniać starszy zapis bez wersji od zapisu deklarującego nieobsługiwaną wersję. Odrzucić tę drugą sytuację z komunikatem lub przeprowadzić jawną migrację.

### P-244 · Pusta lista wymaganych rodziców przepuszcza zakup mimo błędu Doktora

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): „wszyscy rodzice” wymaga przynajmniej jednego rodzica.

- **Kod**  [otwieranie gałęzi i warunek rodziców](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L89-L106), [sprawdzenie oraz zakup](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L116-L125), [diagnostyka brakującego rodzica](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L197-L204).
- **Przyczyna i skutek**  Dla `all: true` warunek `every()` zwraca prawdę na pustej liście. Doktor uznaje węzeł za nieprawidłowy i opisuje go jako niemożliwy do kupienia, a mechanizm zakupu widzi go jako dostępny. Taki stan może zostać po usunięciu ostatniego połączenia w laboratorium.
- **Potwierdzenie w Node.js**  Węzeł z `all: true`, bez rodziców i z ceną 3 otrzymał `available`. Zakup się powiódł mimo błędu `no-parent`.
- **Propozycja**  Wymagać co najmniej jednego rodzica przed wywołaniem `every()` dla węzła innego niż rdzeń. Sprawdzić dostępność po usunięciu ostatniego połączenia.

### P-245 · Statystyki drogi liczą cenę inaczej niż zakupy

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): jedna funkcja ceny dla zakupów i statystyk.

- **Kod**  [cena pierwszego i następnych poziomów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L109-L125), [obliczanie kosztu drogi i wszystkich poziomów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L164-L188).
- **Przyczyna i skutek**  Kupowanie zaokrągla cenę poziomu, podobnie jak łączna suma w statystykach. Koszt drogi dodaje surowe `n.cost`. Ułamki są dopuszczone przez normalizację, więc podana cena drogi może różnić się od wydanych punktów albo zmienić wybór najtańszej trasy.
- **Potwierdzenie w Node.js**  Dla pojedynczego ulepszenia o cenie 2,6 `costOf()` i łączna suma wyniosły 3. Statystyki najdłuższej i najdroższej drogi podały 2,6.
- **Propozycja**  Użyć wspólnej funkcji kosztu poziomu w zakupie, obliczaniu ceny drogi oraz obliczaniu łącznego kosztu.

### P-246 · Powtórny import poprawnego drzewka może zgubić ostatni węzeł

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): limit liczy się razem z rdzeniem, a pominięte węzły zgłasza lekarz (`too-many`).

- **Kod**  [limit węzłów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L37-L38), [obcinanie tablicy i wstawienie rdzenia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/gameui/tree/tree.js#L49-L64), [zapis do pliku i ponowny import](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/labs/trees/trees.js#L186-L199).
- **Przyczyna i skutek**  Limit jest nakładany przed dodaniem domyślnego rdzenia, więc pierwszy wynik może mieć 1001 węzłów. Ponowna normalizacja ucina końcową pozycję z tego wyniku. Diagnostyka powtórzonych ID wykorzystuje `dropped`, które nie zawiera węzłów usuniętych przez limit.
- **Potwierdzenie w Node.js**  Z wejściowych 1000 ulepszeń bez jawnego rdzenia pierwszy import utworzył 1001 węzłów. Po skopiowaniu wyniku przez JSON i ponownym imporcie zostało 1000, bez ostatniego `n999`. Doktor zwrócił zero zgłoszeń w obu przebiegach.
- **Propozycja**  Rozstrzygnąć obecność rdzenia przed zastosowaniem limitu. Informować o odrzuconych pozycjach albo przerwać import i podać liczbę węzłów. Sprawdzić, czy eksport i ponowny import zachowują zestaw ID.

### P-247 · Potwierdzenie usunięcia może przejść na węzeł w innym drzewku

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): potwierdzenie pamięta węzeł, nie jego id, i znika przy zmianie drzewka.

- **Kod**  [zmiana bieżącego drzewka](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/labs/trees/trees.js#L61-L65), [gromadzenie potwierdzenia po ID](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/labs/trees/trees.js#L147-L157).
- **Przyczyna i skutek**  Pierwsza próba usunięcia zapamiętuje samo ID przez trzy sekundy. Wczytanie innego drzewa zmienia zaznaczenie, ale nie unieważnia potwierdzenia. Po wybraniu węzła o tym samym ID w nowym drzewku kolejny Delete może od razu go usunąć.
- **Potwierdzenie w Node.js**  Pierwsze wywołanie `deleteNode` uzbroiło usuwanie węzła `P1`. Po podmianie definicji funkcja usunęła `P2` o tym samym ID przy jego pierwszym żądaniu. Próbę przeprowadzono na funkcji laboratorium z kontrolowaną zmianą bieżącej definicji.
- **Propozycja**  Czyścić potwierdzenie przy zmianie drzewa. Powiązać je z konkretną definicją i węzłem, aby późniejsze wywołanie zawsze wymagało właściwego potwierdzenia.

### P-248 · Wolniejszy odczyt starszego pliku może zastąpić nowszy import drzewka

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): liczy się ostatnio wybrany plik.

- **Kod**  [asynchroniczne wczytywanie pliku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/labs/trees/trees.js#L194-L199), [zastępowanie bieżącego drzewa](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/labs/trees/trees.js#L61-L65).
- **Przyczyna i skutek**  Po `await f.text()` każde wywołanie bezwarunkowo podstawia definicję. Gdy odczyt pierwszego pliku dobiegnie końca po odczycie drugiego, wcześniejszy wybór podmienia drzewko oraz komunikat dla użytkownika.
- **Potwierdzenie w Node.js**  W rzeczywistym handlerze zastępcze pliki zakończyły odczyt w odwróconej kolejności. Najpierw załadowano `New choice`, a stan końcowy po zakończeniu starszego odczytu wrócił do `Old choice`.
- **Propozycja**  Zapisywać numer najnowszego żądania i sprawdzać go po asynchronicznym odczycie przed aktualizacją drzewa, komunikatu i pola pliku.

### P-249 · Zmiana poziomu warstwy tła może rozjechać opis z dźwiękiem lub rzucić wyjątek

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): zły numer warstwy albo poziom to błąd z opisem i nic się nie zmienia.

- **Kod**  [warunek zmiany poziomu uchwytu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/sfx/sfxkit.js#L488-L490), [normalizacja i aktualizacja warstwy tła](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/sfx/sfxkit.js#L512-L527).
- **Przyczyna i skutek**  `ambience.set()` sprawdza istnienie uchwytu przed zmianą dźwięku, ale zawsze modyfikuje odpowiadający mu rekord. Nieistniejący indeks daje wyjątek, a odrzucony poziom trafia do opisu mimo zachowania starego wzmocnienia.
- **Potwierdzenie w Node.js**  Tło z jedną warstwą na poziomie 0,5 po `set(2, 0.8)` zgłosiło wyjątek. Po `set(0, -1)` opis zwracał −1, a kontrolowany Web Audio zachował wzmocnienie 0,5.
- **Propozycja**  Sprawdzać indeks i zakres raz, przed zmianą uchwytu oraz opisu. W obu przypadkach zwracać jawny wynik albo stosować tę samą znormalizowaną wartość.

### P-250 · Opóźnienie startu jest ignorowane dla dźwięku ciągłego

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): dźwięk ciągły zaczyna się i kończy z podanym opóźnieniem.

- **Kod**  [rozdzielenie dźwięków jednorazowych i ciągłych](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/sfx/sfxkit.js#L451-L458), [uruchomienie pętli](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/audio/sfx/sfxkit.js#L469-L478).
- **Przyczyna i skutek**  Gałąź `play()` dla ciągłego dźwięku uruchamia pętlę od razu i zwraca koniec za cztery sekundy. Opcja `when` działa jedynie w ścieżce jednorazowej, więc ten sam sposób wywołania zachowuje się różnie po zamianie efektu na ciągły.
- **Potwierdzenie w Node.js**  Dla `wind`, `when: 30` i zegara audio na 1 s start zarejestrowano od razu. Sprzątanie zaplanowano na 4000 ms, a zwrócony `end` wyniósł 5 s.
- **Propozycja**  Uwzględnić opóźnienie w harmonogramie startu i zatrzymania pętli albo jawnie odrzucić niezerowe `when` dla tej ścieżki.

### P-251 · Błąd aktualizacji dźwięku może pozostawić eksport filmu w zawieszeniu

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): błąd kroku albo odmowa zatrzymania kończy ścieżkę dźwiękową błędem, a kontekst zawsze rusza dalej.

- **Kod**  [aktualizacja słuchacza i źródeł](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/render/film/sound.js#L40-L54), [wstrzymanie i wznowienie renderowania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/869290e6129fcd9e18b7a9d41944afa4aa4022e7/js/render/film/sound.js#L55-L65).
- **Przyczyna i skutek**  Eksport zatrzymuje OfflineAudioContext kolejno na zadanych krokach. Błąd w aktualizacji wewnątrz `then()` pomija `resume()`. Obietnica zwracana przez `startRendering()` może wciąż oczekiwać na ukończenie zatrzymanego kontekstu.
- **Potwierdzenie w Node.js**  Kontrolowany kontekst filmowy zatrzymał się na pierwszym kroku 0,0507 s. Callback słuchacza rzucił wyjątek, liczba wznowień wyniosła 0, a główna obietnica pozostała nierozstrzygnięta.
- **Propozycja**  Propagować błąd kroku do obietnicy eksportu i dopilnować zwolnienia albo wznowienia kontekstu. Sprawdzić wyjątek po pierwszym poprawnym kroku oraz odrzucone żądanie `suspend()`.

## Dalsza kontrola efektów, dźwięku sceny i mowy od P-252

### P-252 · Wybór spalenizny jako efektu strzału rysuje ją w początku sceny

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): spalenizna i ognik są u celu, na powierzchni; tak samo dym, iskry i wybuch, które miały ten sam błąd.

- **Kod**  [pozycja i normalna znaku na powierzchni](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/effects/effects.js#L119-L125), [zamiana strzału na dane efektu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/effects/effects.js#L165-L174), [wywołanie efektu strzału](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/engine/world.js#L301-L309).
- **Przyczyna i skutek**  `shotOptions()` przekazuje spaleniznom i ognikom tylko `from` i `to`. Kod obu efektów potrzebuje `at` i `dir`, więc wybiera początek sceny oraz własny kierunek zamiast położenia i orientacji powierzchni trafienia.
- **Potwierdzenie w Node.js**  Rzeczywista biblioteka efektów w Three.js po strzale z `[2, 2, 2]` do `[10, 4, 8]` dodała kotwicę spalenizny w `[0, 0, 0]`.
- **Propozycja**  Przypisać obsługiwanym efektom strzału właściwe pola. Przekazywać cel jako `at`, a dla znaków powierzchniowych używać normalnej trafienia, jeśli jest dostępna.

### P-253 · Biblioteka sceny rysuje soczewki tylko z jednego aktywnego efektu

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): soczewki wszystkich zestawów rysują się w jednym przebiegu.

- **Kod**  [przekazywanie soczewek bieżącego zestawu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/effects/effects.js#L150-L155), [wybór pierwszego zestawu z soczewką](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/effects/effects.js#L181-L198).
- **Przyczyna i skutek**  Efekty różnych rodzajów lub zasobów mogą działać w osobnych zestawach. Renderowanie wykrywa aktywność wszystkich, lecz do rysowania wybiera pierwszy zestaw z soczewką. Soczewki kolejnych zestawów nie otrzymują przebiegu, dopóki wcześniejszy ma aktywną soczewkę.
- **Potwierdzenie w Node.js**  Biblioteka przy jednoczesnej czarnej dziurze i kuli cieczy wysłała do kontrolowanego przebiegu jedną dziurę oraz zero kul. Obie instancje utworzono przez rzeczywisty EffectKit.
- **Propozycja**  Zebrać soczewki ze wszystkich aktywnych zestawów w jednostkach sceny i przekazać je razem do renderera. Przetestować dwie kolejności uruchomienia i dwa zapisane warianty tego samego efektu.

### P-254 · Nazwa gotowego efektu przesłania zapis użytkownika o tej samej nazwie

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): nazwa gotowego efektu jest przy zapisie odrzucana, z wyjaśnieniem.

- **Kod**  [zapis i odczyt dowolnej nazwy w laboratorium](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/effects/effects.js#L155-L172), [rozwiązywanie nazwy w scenie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/effects/effects.js#L181-L194).
- **Przyczyna i skutek**  Laboratorium pozwala zapisać ustawienia pod nazwą istniejącego typu i odczytać je z magazynu. Biblioteka sceny przy tej samej nazwie wybiera typ wbudowany przed odczytaniem magazynu.
- **Potwierdzenie w Node.js**  Zastępczy magazyn miał własny efekt rodzaju `hole`. Dla nazwy `shot` biblioteka zwróciła wbudowane `shot` bez odczytu magazynu. Dla unikalnej nazwy odczytała zasób i zwróciła `hole`.
- **Propozycja**  Rozróżniać jawnie typy wbudowane i zasoby albo blokować kolizję przy zapisie i oznaczać istniejącą nazwę z konfliktem w wyborze sceny.

### P-255 · Jednorazowy dźwięk zachowania stosuje głośność dwukrotnie

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): głośność jednorazowego dźwięku mnoży się raz.

- **Kod**  [przekazywanie gain przy dźwięku zachowania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/scene/sounds.js#L145-L155), [mnożenie głośności opisu i opcji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/audio/sfx/sfxkit.js#L451-L458).
- **Przyczyna i skutek**  Kod przekazuje `gain` jako część opisu i ponownie jako opcję odtwarzania. SfxKit mnoży te dwa pola, więc wartość 0,5 staje się 0,25 jeszcze przed ustawieniami szyny i tłumieniem przestrzennym.
- **Potwierdzenie w Node.js**  Rzeczywisty SfxKit dla jednorazowego dźwięku zachowania z `gain: 0.5` ustawił wzmocnienie wyjściowe 0,25 w kontrolowanym Web Audio.
- **Propozycja**  Podawać głośność z zachowania tylko w jednym miejscu. Pozostawić mnożenie dla rzeczywiście niezależnej głośności opisu i dodatkowej skali wywołania.

### P-256 · Zmiana rodzaju dźwięku pod stałym kluczem pętli zostawia stary generator

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): inny dźwięk pod tym samym kluczem uruchamia nowy generator.

- **Kod**  [wybór i aktualizacja uchwytu po kluczu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/scene/sounds.js#L145-L158), [rodzaj generatora ustalany przy starcie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/audio/sfx/sfxkit.js#L469-L488).
- **Przyczyna i skutek**  Kontroler pętli rozpoznaje uchwyt wyłącznie po `key`. Kolejna klatka może podać inny `sound` pod tym kluczem. Wtedy stary generator otrzyma parametry nowego i zachowa swój wcześniejszy rodzaj.
- **Potwierdzenie w Node.js**  Zachowanie zgłosiło najpierw `wind`, potem `hum` pod kluczem `a`. Kontroler uruchomił tylko `wind`, a jego uchwyt otrzymał `{freq: 60}` z nowego typu.
- **Propozycja**  Przechowywać typ przy uchwycie. Po zmianie zatrzymać poprzedni generator i uruchomić nowy pod tym samym kluczem.

### P-257 · Laboratorium po odświeżeniu pokazuje własne tło, ale odtwarza las

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): start strony, lista i powrót do lasu używają jednej funkcji wyboru tła.

- **Kod**  [odczyt wyboru tła i inicjalizacja](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/sound-effects/sound-effects.js#L15-L20), [ustawienie zapisanego wyboru w selektorze](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/sound-effects/sound-effects.js#L79-L85), [odczyt zasobu dopiero po zmianie selektora](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/sound-effects/sound-effects.js#L103-L108).
- **Przyczyna i skutek**  Zapis trzyma wybór zasobu w postaci `asset:nazwa`. Początkowa definicja szuka tej wartości wyłącznie w gotowych tłach i przechodzi na las. Selektor przywraca nazwę zasobu bez wywołania procedury odczytu.
- **Potwierdzenie w Node.js**  Kod inicjalizacji z `asset:Custom` i dostępnym zasobem zawierającym `rain` pozostawił zapisany wybór `asset:Custom`, ale zbudował warstwy gotowego tła z `wind`.
- **Propozycja**  Użyć wspólnej funkcji rozwiązywania nazwy dla startu strony, zmiany selektora i powrotu do domyślnego tła.

### P-258 · Wyczyść może natychmiast odtworzyć efekt z oczekującej zmiany suwaka

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): Wyczyść wprowadza czekającą zmianę od razu, ale bez pokazu.

- **Kod**  [odłożone przeliczenie i demonstracja](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/effects/effects.js#L119-L120), [obsługa wyczyszczenia i resetu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/effects/effects.js#L147-L151).
- **Przyczyna i skutek**  Zmiana parametru ustawia odliczanie do przebudowy i ponownego odtworzenia. Przycisk czyści aktualne efekty, lecz nie anuluje oczekującego działania. W efekcie wyczyszczony podgląd sam zapełnia się ponownie przy wyłączonym auto.
- **Potwierdzenie w Node.js**  Po zmianie parametru i kliknięciu Clear liczba efektów wynosiła zero. Jedno wykonanie odłożonego callbacku uruchomiło `orb` przy `auto: false`.
- **Propozycja**  Zachować zmianę parametrów, ale wyłączyć odłożony podgląd po Clear. Jeśli potrzebna jest przebudowa, wykonać ją bez uruchamiania demonstracji.

### P-259 · Holowanie zachowuje punkty odłamków po zakończeniu każdego efektu

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): punkty holowania mają stałe miejsca i nie przybywa ich z każdym pokazem.

- **Kod**  [wspólne tablice odłamków](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/effects/swarm-fx.js#L66-L69), [dodawanie punktów holowania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/effects/swarm-fx.js#L83-L89), [wygasanie efektów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/effects/swarm-fx.js#L109-L115), [czyszczenie efektów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/effects/swarm-fx.js#L147-L156).
- **Przyczyna i skutek**  Przy każdym holowaniu do `frag.cells` i `frag.fragOf` dopisywanych jest 120 rekordów. Wygaśnięcie usuwa aktywne holowanie, lecz obie tablice nadal trzymają punkty oraz odwołania do odłamka. Sprzątanie aktywnych efektów tego zestawu również ich nie usuwa.
- **Potwierdzenie w Node.js**  Po każdym z pięciu przebiegów czynnych efektów było zero, a tablice rosły od 120 do 600 wpisów. Po `clear()` obie wciąż miały po 600. W kopii modułu użyto sondy odczytującej rozmiary tablic.
- **Propozycja**  Przypisać punkty do aktywnego odłamka albo zwalniać i ponownie wykorzystywać ich indeksy przy wygaśnięciu. Czyścić obie tablice razem i sprawdzić długi cykl wielokrotnych odtworzeń.

### P-260 · Czarna dziura i kula cieczy mają nieprawidłowy promień w kamerze ortograficznej

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): wysokość kadru liczona także dla rzutu równoległego.

- **Kod**  [rzutowanie i wyliczenie obu promieni](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/effects/black-holes.js#L110-L145), [wybór kamery przekazywanej efektom](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/engine/world.js#L350-L355).
- **Przyczyna i skutek**  Przebieg EffectKit oblicza promienie z kąta `camera.fov`, który występuje w kamerze perspektywicznej. Kamera ortograficzna również trafia do tego przebiegu, lecz wymaga skali wynikającej z macierzy projekcji.
- **Potwierdzenie w Node.js**  Z rzeczywistą kamerą ortograficzną Three.js uniformy promienia obu soczewek otrzymały `NaN`. Po zamianie na kamerę perspektywiczną wyniki były skończone. Jest to osobny przebieg od efektów kosmicznych opisanych w P-163.
- **Propozycja**  Uwzględnić perspektywę i ortografię przy rzutowaniu promienia, w tym powiększenie kamery, i odrzucać promienie niepoprawne przed przekazaniem do shadera.

### P-261 · Zerowa prędkość strzału pozostawia pocisk w scenie ze skalą NaN

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): najmniejsza prędkość większa od zera, więc pocisk dolatuje; tak samo kula plazmy i kula cieczy.

- **Kod**  [zakres dopuszczających zero parametrów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/effects/effects.js#L21-L31), [suwak z dolną granicą zero](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/effects/effects.js#L110-L114), [ruch i skala efektu strzału](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/effects/shots.js#L92-L127).
- **Przyczyna i skutek**  Pole `shot.speed` może mieć zero. Przy celu leżącym dalej pocisk stoi w miejscu, a skala poświaty i smugi używa ilorazu dwóch zer. Kolejne uruchomienia mogą pozostawiać w scenie następne takie efekty.
- **Potwierdzenie w Node.js**  Po 300 krokach efekt strzału z zerową prędkością nadal istniał, a skala modelu fali była `[NaN, NaN, NaN]`. Strzał z domyślną prędkością do tego samego celu został usunięty.
- **Propozycja**  Wymagać dodatniej prędkości albo zdefiniować zachowanie konfiguracji zero. Utrzymać skończoną skalę i limit życia także dla strzału, który nie dotarł do celu.

### P-262 · Przeciągnięcie źródła poza podkładkę ustawia je daleko poza widokiem

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): źródło nie wychodzi poza podkładkę.

- **Kod**  [przeliczanie położenia i przechwytywanie wskaźnika](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/sound-effects/sound-effects.js#L118-L131).
- **Przyczyna i skutek**  Podkładka nadal odbiera ruch wskaźnika po opuszczeniu kontenera podczas przeciągania. Przeliczenie nie ogranicza współrzędnych do jej rozmiaru. Znacznik i późniejsze położenie dla dźwięku wypadają poza zakresem pokazywanym w kontrolce.
- **Potwierdzenie w Node.js**  Dla podkładki 100 × 100 ruch do `(200, −100)` ustawił znacznik na `left: 200%`, `top: −100%` oraz źródło `[90, 0, −90]` przy rozmiarze opisanym liczbą 30.
- **Propozycja**  Ograniczyć współrzędne wskaźnika do granic interakcji. Stosować taki sam zakres do zapisu, położenia znacznika i położenia źródła.

### P-263 · Uszkodzony zapis pozycji zatrzymuje start laboratorium efektów dźwiękowych

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): zapisana pozycja jest sprawdzana, zła wraca do domyślnej.

- **Kod**  [scalanie lokalnego zapisu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/sound-effects/sound-effects.js#L15-L20), [odczyt pozycji przez podkładkę](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/sound-effects/sound-effects.js#L119-L125), [początkowe rysowanie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/sound-effects/sound-effects.js#L165-L168).
- **Przyczyna i skutek**  Zapis lokalny jest scalany bez sprawdzenia formatu `pos`. `showPad()` destrukturyzuje pozycję nawet przy wyłączonej opcji przestrzennej. Zapis z `pos: null` przerywa końcową inicjalizację.
- **Potwierdzenie w Node.js**  Kod startowy z prawidłowym `[6, 0, −8]` wyświetlił podkładkę. Z tym samym stanem i `pos: null` funkcja `showPad()` zgłosiła wyjątek o wartości nieiterowalnej.
- **Propozycja**  Sprawdzać trzy skończone współrzędne w zapisanym stanie i wracać do domyślnej pozycji, gdy wektor jest nieprawidłowy.

### P-264 · Nieudany start jednego źródła zostawia wcześniej uruchomiony dźwięk sceny

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): źródło, które nie ruszyło, trafia do dziennika, reszta gra dalej.

- **Kod**  [kolejność startu źródeł i silników](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/scene/sounds.js#L108-L133), [aktualizacja i sprzątanie uchwytów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/scene/sounds.js#L136-L158), [start dźwięku w grze](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/engine/play.js#L329-L340).
- **Przyczyna i skutek**  Kontroler ustawia stan aktywny i kolejno uruchamia uchwyty. Jeśli któreś źródło rzuci wyjątek, pętla kończy się bez zatrzymania dotychczasowych. Kolejne źródła są pominięte, a gra może mieć częściowo uruchomione audio.
- **Potwierdzenie w Node.js**  W kontrolowanym audio start `wind` się udał, start następnego `rain` zgłosił błąd, a trzecie źródło nie otrzymało wywołania. `playing` pozostało prawdziwe. Dopiero osobne `stop()` wyłączyło `wind`.
- **Propozycja**  Ustalić, czy pojedynczy błąd ma pominąć źródło i pozwolić grze działać dalej. W przypadku przerwania zatrzymać uchwyty utworzone w tym przebiegu i przywrócić spójny stan kontrolera.

### P-265 · Scena traktuje tło bez odtwarzalnych warstw jak działające źródło

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): tło bez dźwięków, które da się zagrać, nie jest źródłem; lekarz sceny podaje nieznane nazwy (`sound-layers`).

- **Kod**  [rozpoznanie tła oraz wyliczenie zasięgu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/scene/sounds.js#L29-L44), [rejestracja uchwytu źródła](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/scene/sounds.js#L120-L125), [odrzucanie nieznanych typów warstw](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/audio/sfx/sfxkit.js#L512-L526).
- **Przyczyna i skutek**  Odczyt sceny sprawdza jedynie, czy warstwy są obiektami. SfxKit później odrzuca wpisy z nieznanymi dźwiękami. W efekcie brak dźwięku można zobaczyć jako przyjęte źródło z zasięgiem i bez informacji o wadliwej nazwie.
- **Potwierdzenie w Node.js**  Zapis z jedną warstwą o nieznanym `sound` uzyskał domyślny zasięg 15 m i trafił do uruchomienia tła. Normalizacja SfxKit dla takiej listy zwróciła pustą listę warstw.
- **Propozycja**  Normalizować warstwy przed rozpoznaniem zasobu w scenie. Zgłaszać brak odtwarzalnych pozycji i umożliwić Doktorowi wskazanie nazw błędnych warstw.

### P-266 · SpeechKit pomija znak minus podczas czytania liczb

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): minus przed liczbą jest czytany; łącznik i zakres (3–5) zostają jak dotąd.

- **Kod**  [zamiana liczby na słowa](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/audio/speech/g2p.js#L28-L37), [wyszukiwanie liczb i tokenów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/audio/speech/g2p.js#L46-L60).
- **Przyczyna i skutek**  Rozpoznawanie zamienia na słowa same cyfry bez poprzedzającego znaku. Sam znak minus odpada przy podziale na tokeny, więc ujemne pomiary są czytane jako dodatnie.
- **Potwierdzenie w Node.js**  `-12` i `12` dały ten sam pojedynczy token `dwanaście` oraz identyczną transkrypcję IPA.
- **Propozycja**  Rozpoznawać znak w kontekście liczby i zachowywać go jako `minus`. Rozróżniać znak liczby, myślnik i zapis zakresu.

### P-267 · Czytanie części dziesiętnej gubi zera i zmienia wartość liczby

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): zera na początku części dziesiętnej są czytane („dwa przecinek zero zero pięć”).

- **Kod**  [odczyt wartości całkowitych](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/audio/speech/g2p.js#L28-L37), [odczyt części dziesiętnej](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/audio/speech/g2p.js#L46-L52).
- **Przyczyna i skutek**  Dla najwyżej trzech cyfr za przecinkiem część ułamkowa jest zamieniana na liczbę całkowitą. Zera na początku tej części znikają, co może dać tę samą wymowę dla różnych wartości.
- **Potwierdzenie w Node.js**  `2,005` i `2,5` dały `dwa przecinek pięć` oraz identyczną transkrypcję. Wejścia różniły się wyłącznie zerami.
- **Propozycja**  Czytać cyfry po przecinku bez końcowej konwersji albo zachowywać wiodące zera i wypowiadać nazwę rzędu. Sprawdzić tę samą wartość z przecinkiem i kropką.

### P-268 · Bardzo długa liczba może zmienić cyfry w trybie czytania po jednej

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): ciąg dłuższy niż 12 cyfr czytany jest z napisu, cyfra po cyfrze.

- **Kod**  [ścieżka czytania cyfr dla liczb od biliona](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/audio/speech/g2p.js#L28-L37), [konwersja tekstu przed odczytem](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/audio/speech/g2p.js#L46-L52).
- **Przyczyna i skutek**  Długa sekwencja cyfr jest najpierw zamieniana na `Number`. Traci precyzję, zanim algorytm ponownie zamieni ją na tekst i zacznie czytać po jednej cyfrze.
- **Potwierdzenie w Node.js**  Dla `12345678901234567` dwie końcowe cyfry przeczytano jako `sześć osiem`. W tekście ostatnią cyfrą było 7.
- **Propozycja**  Przekazywać oryginalny ciąg znaków do trybu czytania cyfr. Używać `Number` do wymowy słownej tylko w bezpiecznym, obsługiwanym zakresie.

### P-269 · Łączenie przyimków może zgubić jedną spółgłoskę z tekstu

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): kilka przyimków z rzędu łączy się w kolejności.

- **Kod**  [łączenie przyimków i składanie wejścia fonetycznego](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/audio/speech/g2p.js#L173-L193).
- **Przyczyna i skutek**  Przy dwóch kolejnych przyimkach `w` i `z` pętla najpierw przypisuje drugi do wyrazu, potem nadpisuje go pierwszym. Pole widoczne w opisie może zawierać oba, ale wejście do transkrypcji zachowuje tylko pierwszy.
- **Potwierdzenie w Node.js**  `w z domu` i `w domu` dały tę samą transkrypcję `ˈvd̪ɔ.mu`. Samo `z domu` zawierało odrębną głoskę na początku.
- **Propozycja**  Zachowywać wszystkie rozpoznane przedrostki w kolejności albo zostawiać je jako osobne tokeny, gdy występują obok siebie.

### P-270 · Zmiana głosu przez SpeechApi rozjeżdża odtwarzanie z wykresem i WAV

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): przeliczenie głosu zatrzymuje starą wypowiedź.

- **Kod**  [przeliczenie wyniku i start konkretnego bufora](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/sound-speech/speechkit.js#L84-L109), [rysowanie, zmiana parametrów i eksport wyniku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/sound-speech/speechkit.js#L218-L246).
- **Przyczyna i skutek**  `SpeechApi.set()` przelicza próbki, wykres i wynik do eksportu. Jeśli trwa wypowiedź, źródło nadal odtwarza poprzedni bufor, a usta zachowują poprzedni plan. Wykres i stan API używają już nowej wypowiedzi.
- **Potwierdzenie w Node.js**  Po zmianie parametru kontrolowany odtwarzacz grał stary bufor z dwiema próbkami i planem `old`. Stan i eksport pobierały nowy wynik z trzema próbkami i planem `new`. Nie wywołano zatrzymania źródła.
- **Propozycja**  Przy przeliczeniu zatrzymać odtwarzanie albo trzymać migawkę aktualnej wypowiedzi osobno od nowego podglądu i WAV. Utrzymać wspólny plan dla źródła, głowy i kursora wykresu.

### P-271 · VoiceApi zgłasza mowę przeglądarki również bez wypowiedzi

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): pusty tekst to błąd, a brak mowy w przeglądarce daje `{ browser: false }` i komunikat.

- **Kod**  [sprawdzenie tekstu i komunikat wypowiedzi](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/sound-speech/voices.js#L65-L73), [wynik wywołania VoiceApi](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/sound-speech/voices.js#L97-L105), [brak syntezy przeglądarkowej](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/audio/voice/voicekit.js#L47-L63).
- **Przyczyna i skutek**  `VoiceApi.say()` zwraca `{ browser: true }` dla każdego wyniku bez czasu końca. Obejmuje to pusty tekst oraz brak systemowej syntezy, kiedy nie powstaje wypowiedź.
- **Potwierdzenie w Node.js**  Pusty tekst i poprawny tekst w środowisku bez `speechSynthesis` zwróciły identyczne `{browser: true}`. W pierwszym przypadku status poprosił o tekst, a w drugim wyświetlił komunikat o mówieniu mimo braku wypowiedzi.
- **Propozycja**  Wymagać niepustego tekstu i zwracać jawny wynik po sprawdzeniu `utterance`. Używać tego samego wyniku do ustawienia statusu w laboratorium.

### P-272 · Kliknięcie nagrywania głosu dwukrotnie uruchamia dwa rejestratory

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): nagrywa najwyżej jeden rejestrator naraz.

- **Kod**  [zastępowanie wypowiedzi](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/sound-speech/voices.js#L65-L76), [niezależny cykl każdego nagrania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/sound-speech/voices.js#L79-L88).
- **Przyczyna i skutek**  Każde kliknięcie tworzy odrębny rejestrator wspólnego wyjścia. Kolejne kliknięcie zmienia wypowiedź, lecz pierwszy rejestrator do końca swojego odliczania nadal zbiera próbki. Jego zakończenie nadpisuje wspólny stan, nawet gdy kolejne nagrywanie trwa.
- **Potwierdzenie w Node.js**  Po dwóch kliknięciach oba kontrolowane rejestratory miały stan `recording`. Po zatrzymaniu pierwszego drugi nadal nagrywał, a wspólna etykieta pokazywała `Saved`.
- **Propozycja**  Przechowywać jeden aktywny rejestrator, blokować ponowny start albo zamknąć poprzednią sesję przed nowym startem. Powiązać zdarzenia i status z ich sesją.

### P-273 · Dwie instancje magazynu ustawień mogą nadpisać zmiany z innego laboratorium

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): zmiana ustawień nakłada się na najnowszy zapisany stan, tylko w zmienionych polach.

- **Kod**  [jednorazowy odczyt i zapis całej migawki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/core/settings.js#L109-L126), [osobna instancja magazynu dla każdego okna miksera](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/shared/mixer-window.js#L7-L20).
- **Przyczyna i skutek**  Każdy magazyn odczytuje dane przy utworzeniu. Późniejsza edycja kopiuje tę migawkę i zapisuje całą konfigurację. Nowsza zmiana innego pola z drugiego okna może tym samym skasować wcześniejszą edycję.
- **Potwierdzenie w Node.js**  Dwie instancje korzystały z jednego magazynu. Pierwsza zapisała `voice: 0.15`, a druga zmieniła tylko `sfx` na 0,25. Końcowy zapis miał `voice: 1` i `sfx: 0.25`.
- **Propozycja**  Zastosować zmianę do najnowszego stanu i zapisywać wyłącznie aktualizowane dane albo ujednolicić synchronizację magazynów. Sprawdzić różne pola zmieniane w dwóch otwartych laboratoriach.

### P-274 · Literówka w opisie dźwięku może zapisać eksplozję zamiast wybranego efektu

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): nieznany dźwięk w opisie jest odrzucany z listą.

- **Kod**  [walidacja wejścia i zapis SfxApi](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/sound-effects/sound-effects.js#L143-L155), [typ zastępczy normalizacji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/audio/sfx/sfxkit.js#L55-L63).
- **Przyczyna i skutek**  API sprawdza poprawność ID podanego jako napis, lecz dowolny obiekt przechodzi ten krok. Nieznane `sound` z opisu zostaje zamienione na domyślną eksplozję i zapisane bez informacji o zmianie.
- **Potwierdzenie w Node.js**  `SfxApi.save('test', 'birdx')` zgłosiło błąd. `SfxApi.save('test', {sound: 'birdx'})` zwróciło sukces, a zapis miał `sound: 'explosion'`.
- **Propozycja**  Sprawdzać ID również wewnątrz jawnego opisu. Zachować zachowanie domyślne tam, gdzie opis nie deklaruje typu i wywołanie wyraźnie go dopuszcza.

### P-275 · VoiceKit może wybrać brytyjski głos mimo ustawienia angielskiego USA

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): głos z tym samym regionem ma pierwszeństwo przed samym językiem.

- **Kod**  [oddzielne opcje en-GB i en-US](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/sound-speech/voices.js#L22-L36), [filtrowanie głosów oraz wybór pierwszego](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/audio/voice/voicekit.js#L41-L56).
- **Przyczyna i skutek**  Lista filtruje tylko dwie pierwsze litery języka. Domyślna synteza wybiera pierwszy głos z listy i przepisuje jego język do wypowiedzi nawet wtedy, gdy później na liście znajduje się wariant dokładnie zgodny z ustawieniem.
- **Potwierdzenie w Node.js**  Przy głosach `en-GB` i `en-US` w tej kolejności `speak()` z `lang: 'en-US'` wybrało `en-GB`. Podanie nazwy amerykańskiego głosu dało `en-US`.
- **Propozycja**  Preferować pełną zgodność języka i regionu, po normalizacji zapisu tagu. Dopiero przy jej braku dobierać głos o tym samym języku.

### P-276 · Zamknięcie dialogu bez głosu może uciąć inną mowę na stronie

> ✅ **Prawdziwe, naprawione** w 0.204.14 (2026-12-28): rozmowa ucisza tylko własną, trwającą wypowiedź.

- **Kod**  [zamykanie dialogu także bez głosu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/gameui/gameui.js#L225-L237), [zatrzymywanie mowy kontrolera](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/gameui/sounds.js#L33-L40), [wspólna kolejka przeglądarki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/audio/voice/voicekit.js#L47-L63).
- **Przyczyna i skutek**  Zamknięcie każdego dialogu wywołuje `stopVoice()`. Funkcja bezwarunkowo czyści globalną kolejkę syntezy także wtedy, gdy kontroler dialogu nie ma wypowiedzi. Może to przerwać głos zgłoszony przez inny moduł tej samej strony.
- **Potwierdzenie w Node.js**  W kontrolowanej kolejce przeglądarki była wypowiedź uruchomiona przez VoiceKit. `stopVoice()` utworzonego osobno kontrolera UI bez własnej mowy wywołało `cancel()` raz i wyczyściło kolejkę.
- **Propozycja**  Zatrzymywać mowę tylko w związku z aktywnym uchwytem kontrolera. Jeśli kilka modułów ma korzystać z głosu przeglądarki, koordynować ich użycie wspólnym mechanizmem odpowiedzialnym za kolejkę.

## Dalsza kontrola filmu i Playera od P-277

### P-277 · Ścieżka kamery z pokrywającymi się punktami przerywa próbkowanie

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): kolejne punkty w tym samym miejscu to jeden punkt (kamera i trasa auta).

- **Kod**  [sprawdzanie i zachowywanie punktów trasy](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/edit.js#L48-L75), [długość łuku oraz przeliczenie położenia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/path.js#L7-L22).
- **Przyczyna i skutek**  Normalizacja sprawdza poprawność poszczególnych punktów i ich liczbę. Dwa identyczne punkty przechodzą dalej. Ścieżka ma długość zero, a wyliczanie parametru w chwili początkowej daje `0 / 0`.
- **Potwierdzenie w Node.js**  Dwa punkty `[2, 3, 4]` zostały w znormalizowanym ujęciu. Rzeczywisty PathKit z Three.js obliczył długość 0, a `at(0)` rzuciło wyjątek.
- **Propozycja**  Usuwać kolejne identyczne punkty i sprawdzać minimalną długość ścieżki. Trasę bez ruchu obsługiwać jako statyczną albo zgłaszać w Doktorze filmu.

### P-278 · RecordKit przekazuje zerowy FPS do kodeka i renderera

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): liczba klatek na sekundę sprawdzana przed kodekami.

- **Kod**  [Kontrola wymiarów i liczby klatek](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/record.js#L34-L41), [obliczanie znaczników czasu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/record.js#L47-L56).
- **Przyczyna i skutek**  Wejście sprawdza wymiary oraz liczbę klatek, ale nie sprawdza FPS. Zależnie od kodeka zły argument zostanie zgłoszony jak brak obsługi formatu albo dojdzie aż do pierwszej klatki z nieskończonym czasem trwania i znacznikiem NaN. Normalizacja projektu filmu chroni standardowe studio i Playera. Problem dotyczy bezpośredniego wejścia RecordKit.
- **Potwierdzenie w Node.js**  Przy FPS 0 kontrolowany kodek przyjął konfigurację, a pierwsza klatka dostała znacznik NaN i czas trwania Infinity. Dla FPS 24 ta sama ścieżka dostarczała znaczniki 0 i 41667 µs.
- **Propozycja**  Sprawdzać skończony dodatni FPS przed badaniem kodeków. Dla niepoprawnego FPS zwracać błąd argumentu i pomijać pierwsze renderowanie.

### P-279 · Całka skokowej prędkości dodaje drogę w chwili ruszenia

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): to samo co P-128, jedna poprawka.

- **Powiązanie**  Ponowna weryfikacja [P-128](#p-128--całkowanie-skoku-prędkości-dodaje-drogę-w-chwili-skoku) na późniejszym commicie. Liczyć jako jeden problem.
- **Kod**  [próbkowanie ścieżki skokowej](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/anim.js#L18-L26), [użycie końcowej wartości w regule Simpsona](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/anim.js#L43-L53).
- **Przyczyna i skutek**  Dla interpolacji `step` wartość zmienia się dokładnie na granicy klucza. Simpson bierze nową wartość na końcu poprzedniego przedziału, więc część przyszłej prędkości trafia do całki przed rozpoczęciem właściwego ruchu.
- **Potwierdzenie w Node.js**  Dla prędkości 0 do 1 s i 60 od tej chwili droga w `0.999999 s` wyniosła 0. W `1 s` wyniosła już `0.083333`, a w `1.5 s` `30.083333`. Ciągła całka powinna dać odpowiednio 0, 0 i 30.
- **Propozycja**  Całkować odcinki `step` analitycznie i dzielić sumę na granicach kluczy. Sprawdzać wartości tuż przed i po granicy oraz w chwili klucza.

### P-280 · Wyjątek podczas renderowania podklatki zostawia zmieniony render target

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): cel rysowania wraca także po błędzie, a niepełna klatka nie zostaje do doszlifowania.

- **Kod**  [ustawienie celu i rysowanie podklatki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/shoot.js#L71-L86), [przywrócenie poprzedniego celu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/shoot.js#L88-L105).
- **Przyczyna i skutek**  ShootKit zapisuje aktualny cel, ale przywraca go dopiero po wszystkich podklatkach. Jeżeli renderer lub callback rzuci wyjątek po zmianie celu, kolejne renderowanie może pisać do bufora podklatki.
- **Potwierdzenie w Node.js**  Zastępczy renderer rzucił wyjątek podczas rysowania pierwszej podklatki. Po wyjściu funkcji jego cel różnił się od tego sprzed wywołania.
- **Propozycja**  Przywracać poprzedni cel w `finally`. Jeżeli błąd przerwie akumulację, oznaczyć również niekompletną klatkę tak, aby dalsze próbki jej przypadkiem nie użyły.

### P-281 · Wyjątek z kodowania wideo pozostawia klatkę bez zamknięcia

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): klatka obrazu zamykana także po błędzie kodowania.

- **Kod**  [tworzenie i zwalnianie klatek wideo](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/record.js#L47-L62).
- **Przyczyna i skutek**  `VideoFrame.close()` jest wywoływane w tej samej gałęzi po `encode()`. Jeśli `encode()` rzuci wyjątek, `finally` zamyka enkoder, ale pomija klatkę, która może nadal trzymać zasoby obrazu.
- **Potwierdzenie w Node.js**  Kontrolowany `encode()` rzucił przy pierwszej klatce. Enkoder otrzymał `close()`, klatka go nie otrzymała.
- **Propozycja**  Zwalniać każdą klatkę w `finally` otaczającym jej przekazanie do enkodera. Zachować osobną ścieżkę zamykania enkodera.

### P-282 · Błąd kodowania dźwięku może zostawić otwarty enkoder i bufory

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): próbki dźwięku zamykane także po błędzie (enkoder był już zamykany od 0.204.4).

- **Kod**  [cykl życia AudioEncoder i AudioData](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/record.js#L64-L81).
- **Przyczyna i skutek**  Kod audio zamyka próbkę zaraz po `encode()`, a enkoder po `flush()`. Obie operacje są poza `finally`. Wyjątek z kodowania pozostawia klatkę i enkoder, a odrzucony `flush()` pozostawia otwarty enkoder.
- **Potwierdzenie w Node.js**  Próba z błędem `AudioEncoder.encode()` zostawiła enkoder w `configured` i niezamknięte `AudioData`. Osobna próba z błędem `flush()` zamknęła próbkę, lecz także zostawiła enkoder w `configured`.
- **Propozycja**  Objąć enkoder i każdą porcję danych niezależnym sprzątaniem przy błędzie i przy udanym zakończeniu.

### P-283 · Eksport z żądanym dźwiękiem może po cichu zwrócić niemy MP4

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): brak kodeka dźwięku zgłaszany przed pierwszą klatką, z radą, żeby wyłączyć dźwięk.

- **Kod**  [wybór kodeka audio](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/record.js#L24-L31), [utworzenie ścieżek pliku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/record.js#L34-L45), [kodowanie i wynik eksportu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/record.js#L64-L83).
- **Przyczyna i skutek**  Gdy żaden kodek audio nie jest dostępny, eksport nie dodaje ścieżki i zwraca sukces. Wynik programowo ma `audio: null`, choć wywołujący poprosił o audio. Pełne kodowanie obrazu może więc zakończyć się plikiem bez oczekiwanego dźwięku.
- **Potwierdzenie w Node.js**  Zastępczy interfejs obsłużył wideo i odrzucił oba kodeki audio. Przy przekazanym obliczaniu dźwięku eksport zwrócił plik z `audio: null`, a funkcja dźwięku nie została wywołana.
- **Propozycja**  Rozstrzygać przed renderowaniem, czy wymagane audio jest obsługiwane. Przekazywać wyraźne ostrzeżenie o eksporcie bez dźwięku albo zgłaszać błąd, gdy ścieżka jest wymagana.

### P-284 · Wolny odczyt starszego JSON-u może zastąpić nowszy film w Playerze

> ✅ **Prawdziwe, naprawione** w 0.204.4 (2026-12-26): razem z P-06; zostaje plik wybrany później.

- **Kod**  [asynchroniczne otwieranie plików i przeciąganie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/tools/player/player.js#L203-L215).
- **Przyczyna i skutek**  Player nie sprawdza aktualności odczytu po `await f.text()`. Nowszy film może zostać otwarty i wyświetlony w trakcie odczytu wcześniejszego pliku, a wcześniejszy projekt zastępuje go zaraz po zakończeniu odczytu.
- **Potwierdzenie w Node.js**  Kontrolowany `old.json` zaczął się czytać jako pierwszy. W międzyczasie Player otworzył `new.mp4`. Po rozwiązaniu starszego odczytu ostatnim poleceniem stało się otwarcie projektu `old`. Dotyczy kolejności wyboru pliku, przed osobnym problemem dźwięku P-06.
- **Propozycja**  Stosować wspólny numer żądania dla otwierania z pliku i galerii. Przed zmianą widoku albo komunikatu sprawdzać, czy żądanie nadal jest aktualne.

### P-285 · Player może zapisać przypadkowy JSON jako prawidłowy projekt filmu

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): plik bez listy ujęć nie jest projektem: komunikat, bez wpisu w galerii. To samo przy wczytywaniu w studiu.

- **Kod**  [dodawanie pliku do galerii](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/tools/player/player.js#L197-L209), [normalizacja przed odtwarzaniem](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/tools/player/player.js#L36-L42), [odtwarzanie domyślnego projektu dla niepoprawnego typu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/edit.js#L89-L96).
- **Przyczyna i skutek**  Po `JSON.parse()` Player zapisuje dowolną wartość do galerii i uruchamia odtwarzanie. Normalizacja zamienia proste wartości na domyślny projekt, więc użytkownik widzi generowany film i wpis w historii, choć wczytany plik projektu nie zawierał.
- **Potwierdzenie w Node.js**  Import JSON-u składającego się z napisu `bare string` dopisał go do listy i przekazał do `playProject`. Normalizator z tej ścieżki zwraca jedno domyślne ujęcie dla wartości innej niż obiekt.
- **Propozycja**  Sprawdzać rzeczywisty typ i minimalną strukturę projektu przed zapisaniem historii i pokazaniem odtwarzacza. Nadal przyjmować starsze projekty spełniające udokumentowany format.

### P-286 · Krótka ścieżka audio może dostać ujemny punkt startowy w Playerze

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): początek dźwięku nigdy nie jest ujemny, a za końcem ścieżki jest cisza.

- **Kod**  [ograniczanie punktu startowego audio](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/tools/player/player.js#L50-L58), [użycie przy starcie i przewijaniu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/tools/player/player.js#L99-L110).
- **Przyczyna i skutek**  Górna granica punktu startowego to `buffer.duration - 0.01`. Dla bufora krótszego niż 10 ms jest ujemna, a wartość trafia bez dodatkowego ograniczenia do `start()`. Dotyczy bezpośrednio krótkiego bufora, podczas gdy zwykły projekt filmu przyjmuje dłuższe ujęcia.
- **Potwierdzenie w Node.js**  Przy buforze o długości 0,006 s i początkowym czasie 0 zastępcze źródło otrzymało offset −0,004 s i zgłosiło wyjątek.
- **Propozycja**  Ograniczyć offset do nieujemnego przedziału bufora. Jeżeli odtwarzanie zaczyna się po jego końcu, pozostawić ciszę i prowadzić czas filmu niezależnie.

### P-287 · Montaż rozcina obraz dialogu, ale zostawia jego pełny dźwięk i napis

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): głos i napis trwają tylko tak długo, jak film pokazuje tę chwilę akcji. Cięcie, które ciągnie akcję, niczego nie ucina.

- **Kod**  [mapowanie początku kwestii i czas napisów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/engine.js#L39-L43), [wydanie pełnego bufora na ścieżkę audio](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-camera/set.js#L137-L149), [czasy filmu i świata ujęć](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/edit.js#L228-L245).
- **Przyczyna i skutek**  Montaż dopasowuje wyłącznie chwilę początku kwestii. Pełny bufor i czas napisu są przenoszone bez sprawdzenia, czy kolejne klatki wciąż pokazują fragment świata, w którym postać mówi. Po cięciu do innej chwili nagranie oraz napis mogą grać nad ujęciem bez mowy.
- **Potwierdzenie w Node.js**  Dwa ujęcia po 2 s pokazywały czas świata 0–2 i 20–22. Kwestia o czasie świata 1 z planem 2 s nadal miała pełny bufor od czasu filmu 1 i podpis przez 2,7 s, także w drugim ujęciu.
- **Propozycja**  Mapować pełny przedział czasu kwestii na widoczne odcinki montażu albo udostępnić jawny tryb pozostawiania dźwięku po cięciu. Stosować wybrane zachowanie wspólnie do dźwięku i napisów.

### P-288 · Kwestia rozpoczęta poza filmem znika mimo widocznej końcówki w ujęciu

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): kwestia zaczęta przed ujęciem jest słyszana od miejsca, w którym ujęcie się zaczyna.

- **Kod**  [odrzucanie kwestii według jej początku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/engine.js#L39-L43), [animacja ust podczas trwającej kwestii](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-camera/set.js#L118-L122), [odrzucenie bufora bez początku w kadrze](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-camera/set.js#L141-L148).
- **Przyczyna i skutek**  Animacja ust sprawdza, czy kwestia wciąż trwa w bieżącym czasie świata. Generowanie audio i napisów sprawdza tylko, czy sam początek znajduje się w jakimkolwiek ujęciu. Kiedy montaż zaczyna się w środku wypowiedzi, usta mogą się poruszać bez związanej z nimi mowy i napisu.
- **Potwierdzenie w Node.js**  Ujęcie obejmowało sekundy świata 20–22, a kwestia od 19 trwała 2 s. Czas 20 miał mapowanie na film. Początek w 19 nie miał mapowania, przez co rzeczywiste funkcje nie zwróciły ani bufora tej kwestii, ani jej napisu.
- **Propozycja**  Wyznaczać przecięcie przedziału kwestii z ujęciem. Dla wejścia w środek podawać odpowiednie przesunięcie bufora i czas napisu.

### P-289 · Błąd otwarcia transakcji galerii zostawia połączenie IndexedDB

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): baza zamyka się także po błędzie otwarcia transakcji.

- **Kod**  [otwieranie połączenia i dopinanie zamknięcia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/library.js#L6-L16).
- **Przyczyna i skutek**  Po otwarciu bazy transakcja oraz żądanie są tworzone przed rejestracją funkcji sprzątających. Jeśli inicjalizacja transakcji rzuci synchronicznie, obietnica się odrzuca, ale świeżo otwarte połączenie nie dostaje `close()`.
- **Potwierdzenie w Node.js**  W kontrolowanym IndexedDB baza została otwarta, a `transaction()` rzuciło wyjątek. `listFilms()` się odrzuciło, lecz rejestr nie odnotował zamknięcia bazy.
- **Propozycja**  Zamykać bazę także po synchronicznym błędzie otwierania transakcji lub tworzenia żądania. Dodać próbę dla błędu przed utworzeniem żądania i dla asynchronicznego przerwania.

### P-290 · Kompilator scenariusza inaczej liczy długość ujęcia niż normalizacja projektu

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): scenariusz i projekt mają te same granice długości ujęcia, a zmieniona długość jest w uwagach.

- **Kod**  [dopuszczalny czas w kompilatorze](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/script.js#L63-L69), [wyliczenie czasów kwestii, napisów i scen](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/script.js#L93-L106), [walidacja długości ujęcia w projekcie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/edit.js#L56-L69).
- **Przyczyna i skutek**  Kompilator akceptuje m.in. ujęcie 0,23 s i od tej wartości wylicza czasy kolejnych elementów. Normalizacja projektu akceptuje co najmniej 0,25 s i zastępuje 0,23 s domyślnymi 4 s. Kwestie i napisy zachowują wcześniej policzone czasy.
- **Potwierdzenie w Node.js**  Pierwsze ujęcie z `dur: 0.23` po normalizacji trwało 4 s. Drugie ujęcie zaczynało się w 4 s, a jego kwestia i tytuł zachowały czasy 0,33 s i 0,73 s.
- **Propozycja**  Stosować te same zasady czasu w kompilatorze i normalizatorze przed liczeniem osi. Wyświetlać informację, gdy czas z wejścia został zmieniony albo odrzucony.

### P-291 · Doktor filmu może uznać płynną jazdę za skok na trasie

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): lekarz sprawdza powrót na początek odcinka jazdy w kółko, a nie odległość między próbkami.

- **Kod**  [rozstaw próbek i sprawdzenie odległości](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/tools.js#L54-L69), [treść ostrzeżenia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/tools.js#L72-L76).
- **Przyczyna i skutek**  Doktor pobiera najwyżej dziewięć próbek niezależnie od długości ujęcia. Za skok uznaje każde przesunięcie powyżej 60 m między próbkami. Przy długim ujęciu i płynnej jeździe odległość naturalnie przekracza ten próg.
- **Potwierdzenie w Node.js**  Rzeczywista procedura Doktora zgłosiła skok dla 30-sekundowego ujęcia z pozycją `z = 44 × t`, czyli stałym ruchem bez nieciągłości. Stan sceny i kamery podstawiono w próbie.
- **Propozycja**  Sprawdzać przekroczenie granicy zapętlonej trasy bezpośrednio albo oceniać zmianę względem czasu i deklarowanej prędkości. Zagęszczać próbki niezależnie od długości ujęcia.

### P-292 · Doktor filmu pomija przenikanie dłuższe od ujęcia, które ma odsłonić

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): lekarz zgłasza też przenikanie dłuższe od ujęcia, które odsłania.

- **Kod**  [warunek ostrzeżenia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/tools.js#L54-L57), [przebieg przenikania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/edit.js#L238-L245).
- **Przyczyna i skutek**  Kontrola porównuje czas przenikania tylko z poprzednim ujęciem. Dłuższy poprzednik pozwala pominąć przypadek, w którym krótkie aktualne ujęcie nie dochodzi do pełnej widoczności. Samo zachowanie montażu opisano wcześniej w P-129.
- **Potwierdzenie w Node.js**  Dla poprzedniego ujęcia 8 s, obecnego 1 s i przenikania 2 s Doktor nie zwrócił ostrzeżenia o przenikaniu. W momencie końca aktualnego ujęcia współczynnik wejścia nie może osiągnąć 1.
- **Propozycja**  Sprawdzać czas przejścia względem długości obu sąsiednich ujęć oraz opisywać, który warunek naruszono.

### P-293 · Błąd rysowania napisów pozostawia renderer z wyłączonym autoClear

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): czyszczenie i cel rysowania wracają także po błędzie warstwy napisów.

- **Kod**  [stan renderera podczas warstwy napisów](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/composite.js#L56-L62).
- **Przyczyna i skutek**  `drawOverlay()` tymczasowo wyłącza automatyczne czyszczenie i ustawia ekran jako cel renderowania. Jeśli wywołanie renderera rzuci błąd, nie wykona się przywrócenie `autoClear`. Wcześniejszy cel renderowania także nie jest zachowany.
- **Potwierdzenie w Node.js**  Zastępczy renderer rzucił błąd przy warstwie napisów. Po wyjściu funkcji `autoClear` nadal było `false`, a wcześniejszy cel został zmieniony na `null`.
- **Propozycja**  Przechować stan czyszczenia i cel renderowania. Przywracać oba w `finally`, zachowując możliwość renderowania napisów na ekran albo do uzgodnionego celu.

### P-294 · Wyłączony aktor może nadal mieć kwestię w ścieżce filmu

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): kto jest wyłączony (albo ma pusty fotel), tego nie słychać i nie ma napisu. Kwestia zostaje w projekcie, a lekarz ją zgłasza.

- **Kod**  [pominięcie modelu wyłączonego aktora](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-camera/cast.js#L40-L50), [synteza listy kwestii bez sprawdzenia obsady](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-camera/set.js#L74-L82), [tworzenie źródła głosu według roli](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-camera/set.js#L141-L148).
- **Przyczyna i skutek**  Wyłączenie aktora usuwa go z obsady wizualnej, ale lista kwestii jest przygotowywana dla wszystkich pozycji projektu. Ścieżka audio nadal umieszcza głos przy siedzeniu tej roli. W projekcie może powstać mowa z pustego miejsca i napis przypisany nieobecnej postaci.
- **Potwierdzenie w Node.js**  Dla projektu z wyłączonym pasażerem i jedną kwestią pasażera w ujęciu kod ścieżki audio zwrócił jedno źródło głosu. Mechanizm budowy obsady pomija model dla `on: false`.
- **Propozycja**  Zdefiniować, czy kwestia wyłączonego aktora ma zostać pominięta, oznaczona przez Doktora albo jawnie włączona jako głos spoza kadru. Stosować tę samą decyzję do audio, napisów i podglądu.

## Dalsza kontrola studia, kamery i ścieżek od P-295

### P-295 · Kliknięcie krótkiego ujęcia z przenikaniem może pokazać inne ujęcie

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): kliknięcie ustawia głowicę zawsze wewnątrz klikniętego ujęcia.

- **Kod**  [zaznaczanie po kliknięciu ścieżki ujęć](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/film-studio.js#L81-L91), [wyszukiwanie ujęcia w czasie filmu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/edit.js#L238-L245).
- **Przyczyna i skutek**  Po kliknięciu oś czasu ustawia zaznaczenie na wybranym ujęciu, a głowicę przesuwa o pełny czas jego przenikania. Jeśli przejście jest dłuższe od ujęcia, głowica wypada już w następnej pozycji montażu.
- **Potwierdzenie w Node.js**  Drugie ujęcie zaczynało się w 4 s, trwało 1 s i miało przenikanie 4 s. Kliknięcie ustawiło `sel: 1` i czas 8,001 s, który EditKit przypisał do trzeciego ujęcia.
- **Propozycja**  Wyznaczać czas kliknięcia wewnątrz zakresu ujęcia, zachowując możliwość podglądu przejścia. Sprawdzić także ujęcie o minimalnej długości.

### P-296 · Pierwszy ruch krawędzi usuwa element przechwytujący wskaźnik

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): w czasie przeciągania klocki tylko zmieniają miejsce i szerokość, oś buduje się od nowa po puszczeniu.

- **Kod**  [tworzenie i podmiana elementów ujęć](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/film-studio.js#L81-L91), [przechwytywanie wskaźnika i aktualizacja czasu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/film-studio.js#L122-L126), [przebudowa osi czasu po zmianie projektu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/film-studio.js#L146-L151).
- **Przyczyna i skutek**  Przy przeciąganiu uchwyt przyjmuje przechwycenie wskaźnika. Pierwsze `pointermove` wywołuje `changedProject(false)`, które i tak buduje od nowa wszystkie ujęcia i handlery. Kolejne zdarzenia mogą stracić aktywny uchwyt, a zakończenie gestu może nie trafić do jego callbacku.
- **Potwierdzenie w Node.js**  Po pierwszym wywołaniu `pointermove` długość zmieniła się z 4 na ok. 5,29 s, a element mający uchwyt zniknął z drzewa kontrolowanego DOM. Przechwytywania na prawdziwym urządzeniu nie sprawdzano.
- **Propozycja**  Przenieść uchwyt przechwytujący na stały element osi albo utrzymać węzeł DOM do końca gestu. Aktualizować szerokość podglądu podczas ruchu, a przebudowę wykonać po zwolnieniu wskaźnika.

### P-297 · Dodanie kolejnej domyślnej kwestii zaznacza wcześniejszy dialog

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): zaznaczona jest dokładnie ta kwestia, którą dodano (i ten slajd).

- **Kod**  [dodawanie i wyszukiwanie nowej kwestii](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/film-studio.js#L318-L325), [edycja zaznaczonej kwestii](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/film-studio.js#L326-L333).
- **Przyczyna i skutek**  Nowa kwestia ma domyślną treść `Nowa kwestia.`. Po sortowaniu kod wybiera pierwszy rekord o tej treści. Jeśli wcześniejszy rekord wciąż ma ten tekst, formularz otwiera go do edycji zamiast nowej pozycji.
- **Potwierdzenie w Node.js**  Do projektu z domyślną kwestią w sekundzie 0 dodano drugą w sekundzie 3. Zaznaczenie wskazało indeks 0.
- **Propozycja**  Zachować uchwyt do nowo utworzonego rekordu przy sortowaniu albo nadać kwestiom trwałe ID. Używać tej tożsamości również dla zaznaczenia na osi i w formularzu.

### P-298 · Zmiana czasu kwestii może przekierować dalszą edycję na inną kwestię

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): zaznaczenie idzie za swoją kwestią, gdy lista porządkuje się po czasie. Slajdy tak samo.

- **Kod**  [normalizacja zmienionego projektu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/film-studio.js#L146-L150), [zaznaczenie i edycja przez indeks](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/film-studio.js#L318-L337), [sortowanie kwestii po czasie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/edit.js#L103-L107).
- **Przyczyna i skutek**  Formularz przechowuje indeks zaznaczonej kwestii. Po zmianie czasu `changedProject(false)` normalizuje i sortuje listę, ale zostawia indeks oraz istniejące kontrolki. Kolejne pola mogą już zapisywać do innego rekordu.
- **Potwierdzenie w Node.js**  Po przesunięciu `Different` z 1 s do 5 s wcześniejszy indeks wskazywał `Nowa kwestia.` z 3 s. Przycisk formularza nadal pokazywał `Different` z 1 s.
- **Propozycja**  Śledzić tożsamość edytowanej kwestii po zmianie kolejności, a następnie odświeżać listę, formularz i zaznaczenie we wspólnym przebiegu.

### P-299 · Niepoprawny zapis dziennika może zablokować inicjalizację studia

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): z zapisu dziennika zostają tylko pełne wpisy.

- **Kod**  [odczyt i początkowe renderowanie dziennika](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/film-studio.js#L498-L513), [późniejszy start API i widoku](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/film-studio.js#L529-L575).
- **Przyczyna i skutek**  Kod sprawdza poprawność tekstu JSON, lecz nie sprawdza wartości po odczycie. `showJournal()` rusza przed rejestracją API i odczytuje pola wpisów. Zapis z niepełnym rekordem lub `null` przerywa inicjalizację.
- **Potwierdzenie w Node.js**  Zastępczy magazyn zwrócił prawidłowy składniowo zapis `[null]`. Pierwszy przebieg `showJournal()` rzucił przy odczycie `ok`.
- **Propozycja**  Po odczycie wymagać tablicy i zachować rekordy o poprawnym schemacie. Brak lub błąd wpisu dziennika nie powinien powstrzymywać otwarcia studia.

### P-300 · Eksport storyboardu może połączyć stare klatki z nazwą i kadrem nowego projektu

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): tytuł i proporcje arkusza są z chwili liczenia klatek.

- **Kod**  [tworzenie listy klatek oraz późniejszy eksport PNG](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/film-studio.js#L480-L493).
- **Przyczyna i skutek**  Okno zamyka listę wygenerowanych klatek w callbacku przycisku eksportu. Nazwę oraz proporcje obrazu pobiera dopiero przy pobieraniu z bieżącego projektu. Zmiana projektu w otwartym studiu może opisać poprzednie klatki nowym tytułem i zmienić ich skalowanie.
- **Potwierdzenie w Node.js**  Kontrolowany storyboard zawierał `A-1` i `A-2`. Przed pobraniem ustawiono `Film B` i proporcje 1:1. Nagłówek i nazwa pobrania wskazywały `Film B`, a arkusz wykorzystał nowe proporcje przy starych klatkach.
- **Propozycja**  Zapamiętywać nazwę oraz proporcje przy generowaniu storyboardu i używać tej samej migawki w oknie i eksporcie. Oznaczyć podgląd jako nieaktualny po zmianie projektu, jeśli ma reprezentować bieżący stan.

### P-301 · Scenariusz ponad limit może zmienić projekt i dopiero potem przerwać import

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): scenariusz ponad 200 ujęć jest odrzucany, zanim cokolwiek zmieni w projekcie.

- **Kod**  [kompilacja listy ujęć bez wspólnego limitu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/script.js#L58-L67), [ograniczenie projektu do 200 ujęć](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/render/film/edit.js#L89-L92), [wczytanie projektu przed samokadrowaniem](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/film-studio.js#L454-L469), [odczyt ujęcia przez samokadrowanie](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/a6409960d28edd4fbec4b085e588cc9c04e82ef5/js/labs/film-studio/tools.js#L26-L29).
- **Przyczyna i skutek**  Kompilator wylicza instrukcje samokadrowania dla każdej pozycji. Studio wczytuje projekt, który po normalizacji ma najwyżej 200 ujęć, i dopiero wtedy próbuje samokadrować według pierwotnej listy. Przekroczony indeks może przerwać operację po zastąpieniu aktywnego projektu.
- **Potwierdzenie w Node.js**  Scenariusz 201 ujęć bez ogniskowej dał załadowany projekt z 200 ujęciami. Kontrolowany callback otrzymał następnie indeks 200, dla którego nie było ujęcia. W rzeczywistej funkcji `autoFrame()` dostęp do `E.L[k]` jest bez sprawdzenia.
- **Propozycja**  Walidować lub obcinać ujęcia razem z instrukcjami przed wczytaniem. Zastosować projekt dopiero po poprawnym przygotowaniu całości albo wyświetlić czytelny błąd limitu przed zmianą stanu.

### P-302 · Nieudane wczytanie miniatury blokuje pobranie całego storyboardu

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): nieczytelna klatka to puste pole, a arkusz i tak się zapisuje.

- **Kod**  [ładowanie miniatur i warunek pobrania PNG](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/undefined/js/labs/film-studio/film-studio.js#L487-L494).
- **Przyczyna i skutek**  Eksport liczy wyłącznie zdarzenia `onload`. Jeśli choć jeden obraz nie zostanie odczytany, licznik nie dochodzi do zera. Brakuje ścieżki błędu i informacji dla użytkownika.
- **Potwierdzenie w Node.js**  Arkusz z dwiema klatkami nie wygenerował pobrania po wczytaniu pierwszego obrazu. Drugi obraz nie miał procedury `onerror`. Po kontrolnym wywołaniu obu `onload` pobranie zadziałało.
- **Propozycja**  Obsłużyć nieudaną miniaturę. Można narysować pusty kafel i skończyć arkusz albo przerwać eksport z numerem wadliwej klatki.

### P-303 · Dziennik może zgłosić błąd po udanej zmianie projektu przez API

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): argument, którego nie da się zapisać w JSON, zostaje w dzienniku opisem, a wynik polecenia się nie zmienia.

- **Kod**  [serializacja argumentów polecenia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/undefined/js/labs/film-studio/film-studio.js#L500-L505), [wywołanie operacji przed zapisaniem dziennika](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/undefined/js/labs/film-studio/film-studio.js#L564-L570).
- **Przyczyna i skutek**  Argumenty są serializowane dopiero po wykonaniu polecenia. Jeśli zawierają cykliczne odwołanie w polu, które polecenie może pominąć, zapis dziennika rzuca wyjątek. Kontroler zgłasza porażkę mimo skutku wcześniejszej operacji.
- **Potwierdzenie w Node.js**  W kontrolowanym API polecenie `load` wykonało zmianę raz i zwróciło sukces. Otaczająca je rzeczywista funkcja dziennika rzuciła `Converting circular structure to JSON` przy serializacji przekazanego obiektu.
- **Propozycja**  Uodpornić dziennik na argumenty nieobsługiwane przez JSON albo walidować je przed wykonaniem. Błąd zapisu dziennika powinien pozwolić zachować prawidłowy wynik już wykonanego polecenia.

### P-304 · Studio potwierdza skopiowanie dziennika mimo odmowy schowka

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): potwierdzenie dopiero po udanym zapisie do schowka, przy odmowie komunikat.

- **Kod**  [komunikat kopiowania dziennika](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/undefined/js/labs/film-studio/film-studio.js#L507-L512).
- **Przyczyna i skutek**  Obsługa Copy wywołuje `writeText()`, pomija jego odrzucenie i od razu pokazuje potwierdzenie. Komunikat pojawia się też przy braku interfejsu schowka.
- **Potwierdzenie w Node.js**  Kontrolowany schowek odrzucił zapis, a Studio pokazało `0 poleceń — skopiowano`.
- **Propozycja**  Pokazywać potwierdzenie dopiero po udanym zapisie. W razie odmowy pozostawić dziennik dostępny do skopiowania i pokazać komunikat o wyniku.

### P-305 · Polecenie doszlifowania kamery może przekroczyć żądaną liczbę podklatek

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): ostatni blok podklatek jest krótszy, więc wychodzi dokładnie tyle, ile zażądano.

- **Kod**  [liczba dodawanych podklatek w przebiegu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/undefined/js/labs/film-camera/film-camera.js#L90-L104), [pętla doszlifowania i obliczanie limitu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/undefined/js/labs/film-camera/film-camera.js#L293-L299).
- **Przyczyna i skutek**  `refine()` kontroluje liczbę podklatek przed rozpoczęciem każdej iteracji. `renderFrame(true)` dodaje cały blok z ustawień, nawet gdy do celu brakuje jednej próbki. Ten sam błąd pozwala przekroczyć limit 64 nowych podklatek w wywołaniu.
- **Potwierdzenie w Node.js**  Przy 20 dotychczasowych podklatkach i bloku po 4 `refine(21)` dodało 4 i zakończyło się na 24.
- **Propozycja**  Przekazywać do renderowania rozmiar ostatniego bloku ograniczony pozostałą liczbą podklatek i sprawdzać granicę zarówno celu, jak i maksymalnej pracy jednego wywołania.

### P-306 · Po zmianie kierunku samochód może stać na końcu trasy z włączonym cofaniem

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): na końcu trasy auto nie zbiera nadmiaru drogi i po zmianie kierunku od razu rusza.

- **Kod**  [całkowanie prędkości i ograniczenie pozycji](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/undefined/js/labs/film-camera/set.js#L94-L106), [pozycja auta, sterowanie i obrót kół](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/undefined/js/labs/film-camera/set.js#L112-L125).
- **Przyczyna i skutek**  Nieograniczona w czasie całka nadal powiększa przebyty dystans po osiągnięciu końca otwartej trasy. Odwrócenie prędkości najpierw musi odjąć nadmiar dystansu. W tym czasie `speedAt()` zgłasza cofanie, lecz współrzędna na trasie wciąż pozostaje przy końcu.
- **Potwierdzenie w Node.js**  Dla trasy o długości 10 m auto osiągnęło koniec po 1 s. Po zmianie z 10 m/s na −5 m/s w sekundzie 2 prędkość wynosiła −5 m/s, ale obliczana pozycja pozostała na 10 m aż do sekundy 4.
- **Propozycja**  Nie gromadzić nadmiaru drogi podczas wypychania poza granicę. Liczyć położenie z ograniczeniem wzdłuż kolejnych odcinków czasu, tak aby zmiana kierunku natychmiast rozpoczęła ruch.

### P-307 · Uszkodzony typ pojedynczego urządzenia blokuje start laboratorium kamery

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): parametry każdego urządzenia sprawdzane osobno.

- **Kod**  [odczyt i uzupełnianie parametrów urządzeń](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-camera/film-camera.js#L30-L43), [sprawdzanie pól najwyższego poziomu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/shared/saved.js#L11-L21).
- **Przyczyna i skutek**  Zewnętrzne pole `rigs` przechodzi walidację, gdy jest obiektem. Wpis pojedynczego urządzenia może nadal mieć typ liczbowy lub tekstowy. Inicjalizacja próbuje dopisać pola do takiej wartości i przerywa start.
- **Potwierdzenie w Node.js**  Z prawidłowym `{rigs: {tracking: {side: 4}}}` inicjalizacja zwróciła `side: 4`. Dla `{rigs: {tracking: 1}}` rzeczywisty kod odczytu rzucił przy dopisaniu `side`.
- **Propozycja**  Sprawdzać typ każdego wpisu osobno. Budować nowy obiekt parametrów z dopuszczonych pól i wartości domyślnych.

### P-308 · Studio może zastosować do symulacji inną prędkość niż zwraca API

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): projekt jest porządkowany przed przekazaniem do świata, więc świat i zapis mają to samo.

- **Kod**  [normalizacja po zmianie projektu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-studio/film-studio.js#L146-L151), [kolejność zapisu klucza i zmiany świata](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-studio/film-studio.js#L547-L550), [dopuszczalny zakres kluczy świata](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/film/edit.js#L98-L103).
- **Przyczyna i skutek**  `worldKey()` przekazuje zmienioną ścieżkę do świata przed normalizacją. Normalizacja potem ogranicza wartości albo usuwa klucze z niedozwolonym czasem i podmienia projekt. Stan zwracany przez API może różnić się od przekazanego do ruchu pojazdu.
- **Potwierdzenie w Node.js**  Dla `worldKey('speed', 1, 300)` funkcja aktualizacji świata otrzymała 300, a zapis po normalizacji wyniósł 160. Klucz w 40 000 s trafił do tej samej aktualizacji, mimo że wynik pominął go całkowicie.
- **Propozycja**  Walidować ścieżkę przed zmianą świata albo najpierw przygotować jeden znormalizowany projekt i z niego aktualizować zarówno zapis, jak i silnik.

### P-309 · Skrócenie ujęcia pozostawia klucze rysowane poza jego zakresem

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): klucze za końcem skróconego ujęcia zostają (wydłużenie je przywraca), są opisane w oknie Klucze i nie leżą na sąsiednim ujęciu.

- **Kod**  [pozycjonowanie kluczy na osi czasu](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-studio/film-studio.js#L94-L99), [edycja długości ujęcia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-studio/film-studio.js#L180-L186), [zachowanie ścieżek podczas normalizacji i próbkowania](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/film/edit.js#L56-L83).
- **Przyczyna i skutek**  Po zmianie długości normalizacja zachowuje wszystkie klucze toru w ogólnym zakresie czasu, również leżące za końcem ujęcia. Ich znaczniki wypadają na sąsiednie ujęcia, chociaż API dodawania kluczy wymaga czasu z zakresu edytowanego ujęcia.
- **Potwierdzenie w Node.js**  Po skróceniu ujęcia z torem o kluczach w 0 i 4 s do 1 s obydwa klucze pozostały. Próbka w 0,999 s wyniosła około 5,75 przy późniejszym kluczu 20, a oś oblicza pozycję drugiego znacznika jako 4 s po początku ujęcia.
- **Propozycja**  Ustalić, czy skrócenie ma zachować ukryte klucze, przyciąć je, czy proporcjonalnie przesunąć. W przypadku zachowania starych kluczy oznaczyć je poza zakresem i nie rysować w sąsiednim ujęciu.

### P-310 · Doktor ścieżek traktuje komentarze i przykładowy tekst jak aktywne ładowania

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): komentarze i zwykłe napisy to nie ładowania.

- **Kod**  [rozpoznawanie ładowań wyrażeniem regularnym](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/tools/paths.mjs#L29-L31), [skanowanie surowej treści plików](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/tools/paths.mjs#L51-L59).
- **Przyczyna i skutek**  Skaner analizuje surowy tekst. Rozpoznaje znaczniki z komentarzy HTML oraz zapisy importu z komentarzy i napisów JavaScript. Tryb `--strict` może z tego powodu przerwać weryfikację poprawnej strony.
- **Potwierdzenie w Node.js**  W katalogu prób kontrola wskazała trzy nieużywane pliki z komentarza HTML, komentarza JS i napisu JavaScript. Sama ich obecność dała błędy ładowania.
- **Propozycja**  Pomijać komentarze i rozpoznawać składnię właściwą dla formatu. Testować prawdziwe ładowanie oraz identyczny zapis w komentarzu lub tekście.

### P-311 · Doktor ścieżek rozwiązuje zasoby HTML z pominięciem elementu base

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): adresy strony liczą się od `<base>`.

- **Kod**  [wybór katalogu rozwiązywania ścieżki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/tools/paths.mjs#L39-L47), [katalog HTML przekazany do kontroli](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/tools/paths.mjs#L51-L59).
- **Przyczyna i skutek**  Kontrola używa katalogu pliku HTML. Gdy dokument wyznacza inny bazowy adres przez `<base href>`, przeglądarka używa go dla ścieżek względnych, a narzędzie nadal sprawdza poprzedni katalog.
- **Potwierdzenie w Node.js**  `labs/view.html` z `<base href="../assets/">` i `src="good.js"` otrzymał błąd mimo obecności `assets/good.js`. Wcześniejszy punkt #284 opisuje inny przypadek dawnych reguł wyboru katalogu.
- **Propozycja**  Rozwiązywać odwołania HTML na podstawie pierwszego obowiązującego `base` i adresu dokumentu. Ścieżki importów modułów nadal liczyć względem pliku modułu.

### P-312 · Doktor może przeoczyć brak pliku o dłuższym rozszerzeniu

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): sprawdzany jest cały adres.

- **Kod**  [dopasowanie prefiksu rozszerzenia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/tools/paths.mjs#L29-L31), [weryfikacja skróconej ścieżki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/tools/paths.mjs#L52-L59).
- **Przyczyna i skutek**  Rozpoznawanie adresu nie wymaga granicy po rozszerzeniu. Skaner może odciąć końcową część nazwy i sprawdzić istnienie innego pliku.
- **Potwierdzenie w Node.js**  Dla `src="assets/only.js.map"` w katalogu istniał wyłącznie `assets/only.js`. Kontrola z `--strict` zgłosiła zero błędów ładowania. Przypadek różni się od P-38, w którym cały adres pliku o nieobsługiwanym formacie wypadał z kontroli.
- **Propozycja**  Odczytać całe pole adresu przed klasyfikacją formatu. Usuwać zapytanie i fragment dopiero po odczytaniu adresu, a istnienie sprawdzać dla pełnej nazwy.

### P-313 · Nowe wykluczenie dokumentacji poligonu wycisza sąsiednie ścieżki

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): wykluczenie obejmuje folder albo plik, nie początek nazwy.

- **Kod**  [wykluczenia według początku ścieżki](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/tools/paths.mjs#L19-L24), [pomijanie dokumentów przed kontrolą](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/tools/paths.mjs#L61-L69).
- **Przyczyna i skutek**  Wyjątek dla katalogu `docs/poligon` jest stosowany przez `startsWith()`. Dlatego pomija również pliki i katalogi o nazwie zaczynającej się od tego prefiksu, niezależnie od tego, czy należą do celowo wyłączonej dokumentacji.
- **Potwierdzenie w Node.js**  Błędny odnośnik z `docs/plain.md` zgłoszono. Identyczny przypadek w `docs/poligonette.md` nie trafił do wyniku, podobnie jak właściwie pomijany `docs/poligon/forge.md`.
- **Propozycja**  Sprawdzać nazwę samego katalogu albo początek zakończony separatorem ścieżki. Wykluczenia pojedynczych plików porównywać z całą ścieżką.

### P-314 · Zmiana urządzenia kamery usuwa animację obiektywu i korekcji barw

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): klucze obiektywu i korekcji zostają. Kamera z własnym obiektywem bierze swój obiektyw, a korekcja zostaje zawsze.

- **Kod**  [obsługa zmiany urządzenia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-studio/film-studio.js#L179-L185), [ścieżki wspólne dla wszystkich urządzeń](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/film/edit.js#L42-L46), [zachowanie ścieżek zgodnych z definicją ujęcia](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/film/edit.js#L73-L83).
- **Przyczyna i skutek**  Obsługa selektora zeruje wszystkie tory animacji, także niezależne od urządzenia. Zmiana prowadzenia kamery może bez komunikatu skasować wykonaną pracę nad ogniskową, ostrością i kolorem.
- **Potwierdzenie w Node.js**  Ujęcie miało klucze `lens.focal`, `params.height` i `grade.exposure`. Zmiana z `tracking` na `tripod` usunęła wszystkie trzy ścieżki.
- **Propozycja**  Zachować ścieżki wspólne dla obu typów. Usuwać tylko parametry właściwe poprzedniemu urządzeniu, których nowe urządzenie nie obsługuje.

### P-315 · Otwarta konsola pokazuje wpis wycofany już z dziennika

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): wpis wycofany z dziennika znika też z listy.

- **Kod**  [ui/shell/log.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/log.js#L31-L40) · [ui/shell/console.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/console.js#L141-L161).
- **Przyczyna i skutek**  Przy dodawaniu wpisu `LabLog` wyrzuca najstarszy rekord po przekroczeniu 600. Konsola przy aktywnym filtrze pomija nowe wpisy z innej kategorii i pozostawia w tabeli rekord wycofany przez dziennik. Licznik kategorii i liczba widocznych wierszy rozchodzą się.
- **Potwierdzenie w Node.js**  Otworzyłem filtr ostrzeżeń przy dwóch ostrzeżeniach. Po dodaniu 599 wpisów `info` rejestr i licznik obejmowały jedno ostrzeżenie, a konsola nadal miała dwa wiersze.
- **Propozycja**  Przekazywać konsoli informację o usuniętym wpisie albo uzgadniać wiersze filtrowanej listy z aktualnym `LabLog.entries` po zmianie bufora.

### P-316 · Wyczyszczenie dziennika przez API może podwoić kolejny wpis

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): wyczyszczenie dziennika odświeża konsolę, a wpis nie pojawia się dwa razy.

- **Kod**  [ui/shell/log.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/log.js#L33-L40) · [ui/shell/console.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/console.js#L71-L78) · [ui/shell/console.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/console.js#L150-L161).
- **Przyczyna i skutek**  Po `LabLog.clear()` konsola nadal trzyma poprzednią kategorię. Kolejny wpis z innej kategorii powoduje przełączenie filtra na `all` i pełną przebudowę z tym wpisem. Subskrypcja po powrocie z przebudowy dokłada go ponownie. Przycisk `Clear` konsoli sam odświeża widok.
- **Potwierdzenie w Node.js**  Przy aktywnym filtrze ostrzeżeń wywołałem `LabLog.clear()` i dodałem jeden komunikat. W rejestrze był jeden rekord, a w konsoli dwa identyczne wiersze.
- **Propozycja**  Powiadamiać subskrybentów także o wyczyszczeniu. Po zmianie kategorii przez `syncKinds()` wykonać tylko pełne odświeżenie.

### P-317 · Ponowna rejestracja zakładki konsoli zostawia duplikat

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): ponowna rejestracja zastępuje kartę. `log` jest zastrzeżone.

- **Kod**  [ui/shell/console.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/console.js#L113-L134).
- **Przyczyna i skutek**  `addTab()` dopisuje przycisk i panel przy każdej rejestracji, a mapa przechowuje tylko ostatni panel dla danego identyfikatora. Stary panel zostaje w DOM i przestaje podlegać przełączaniu widoczności.
- **Potwierdzenie w Node.js**  Dodałem zakładkę `api`, otworzyłem ją i zarejestrowałem ponownie pod tym samym identyfikatorem. Oba przyciski były aktywne i oba panele widoczne.
- **Propozycja**  Sprawdzać unikalność identyfikatorów przed montażem albo zastępować panel, przycisk i callback jako komplet. Zarezerwować `log` dla konsoli.

### P-318 · Zapamiętana zakładka konsoli zależy od kolejności rejestracji

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): karty montują się razem, a zapamiętana wraca także wtedy, gdy strona doda ją później.

- **Kod**  [ui/shell/console.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/console.js#L113-L134) · [ui/shell/console.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/console.js#L183-L198).
- **Przyczyna i skutek**  Każde `addPane()` od razu wykonuje `showTab(st.tab)`. Jeśli zapamiętanej zakładki jeszcze nie zamontowano, zapis zostaje zastąpiony przez `log`, zanim pętla dojdzie do właściwej zakładki.
- **Potwierdzenie w Node.js**  Przy zapisanym `tab: "b"` kolejka `a, b` przywróciła `log`. Kolejka `b, a` przywróciła `b` przy identycznych ustawieniach.
- **Propozycja**  Najpierw zamontować kolejkę, potem jednorazowo przywrócić wybraną zakładkę. Zachować zapamiętany identyfikator dla dodatków rejestrowanych z opóźnieniem.

### P-319 · Otwarcie zakładki przez API odświeża również poprzednią zakładkę

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): karta odświeża się raz.

- **Kod**  [ui/shell/console.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/console.js#L120-L134) · [ui/shell/console.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/console.js#L163-L169).
- **Przyczyna i skutek**  `open(id)` najpierw wywołuje `show(true)`, które uruchamia callback obecnej zakładki, a potem `showTab(id)`, które uruchamia callback docelowy. Powtórne otwarcie tej samej zakładki uruchamia jej odświeżenie dwa razy.
- **Potwierdzenie w Node.js**  Przejście z `a` do `b` zwróciło kolejność callbacków `a, b`. Następne `open("b")` zwróciło `b, b`.
- **Propozycja**  Ustalić zakładkę docelową przed otwarciem i uruchomić jej `onShow` raz.

### P-320 · Własne statystyki modelu odłączają standardowe pola wydajności

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): zwykłe statystyki modelu wracają po własnych.

- **Kod**  [ui/shell/perf.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/perf.js#L19-L31) · [ui/shell/perf.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/perf.js#L65-L82).
- **Przyczyna i skutek**  `modelRows()` podmienia zawartość siatki ze statystykami modelu. Następne `model()` nadal zapisuje wyniki do pierwotnych elementów, które zostały odłączone od panelu.
- **Potwierdzenie w Node.js**  Po `modelRows([["Custom", 8]])` podałem do `model()` siatkę z jednym trójkątem. Panel nadal wyświetlał `Custom 8`, choć obliczenia aktualizowały odłączone węzły.
- **Propozycja**  Przy powrocie do `model()` przywrócić standardową siatkę albo utrzymywać osobne widoki dla obu trybów.

### P-321 · Słownik fragmentów pomija wpisy rozpoczynające się wielką literą

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): fragment pasuje z wielkiej i małej litery.

- **Kod**  [ui/shell/i18n.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/i18n.js#L32-L36) · [ui/shell/i18n.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/i18n.js#L41-L52) · [ui/shell/i18n.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/i18n.js#L105-L109).
- **Przyczyna i skutek**  Obsługa dopasowania przewiduje zmianę wielkości pierwszej litery przez `flip()`, ale wzorzec rejestruje tylko dosłowne klucze. Gdy fragment ma w zdaniu inną pierwszą literę, funkcja zamieniająca nigdy go nie otrzymuje.
- **Potwierdzenie w Node.js**  Po dodaniu `warning → ostrzeżenie` jako fragmentu `warning after launch` zostało częściowo przetłumaczone. `Warning after launch` pozostało bez zmiany.
- **Propozycja**  Zbudować wzorzec z obiema wersjami pierwszej litery i zachować dopasowanie dokładne jako nadrzędne przy kolizji kluczy.

### P-322 · Druga operacja ładowania usuwa postęp nadal trwającej pierwszej

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): każde ładowanie ma swoją kartę i dziennik. Po nowszym wraca karta starszego.

- **Kod**  [ui/shell/loader.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/loader.js#L65-L81).
- **Przyczyna i skutek**  `LabLoad.run()` usuwa bieżącą kartę, a callback starszej operacji wykonuje kroki tylko wtedy, gdy nadal ma aktywną kartę. Po zakończeniu nowszego zadania nie ma karty reprezentującej starsze zadanie. Znikają również jego kolejne kroki z dziennika.
- **Potwierdzenie w Node.js**  Uruchomiłem dwie kontrolowane obietnice i zakończyłem drugą jako pierwszą. Nakładka zaczęła znikać, choć pierwsza obietnica nadal czekała. W dzienniku zabrakło końcowego kroku i czasu pierwszej operacji.
- **Propozycja**  Przypisać raportowanie do konkretnej operacji i przy zakończeniu przywracać kartę kolejnej trwającej operacji. Jeśli zadania mają działać wyłącznie sekwencyjnie, wymusić kolejkę.

### P-323 · Zwinięte okno pulpitu ma pustą zakładkę w mobilnej szufladzie

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): w szufladzie okno zawsze ma treść, a zwinięcie zostaje dla szerokiego ekranu.

- **Kod**  [ui/shell/windows.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/windows.js#L224-L248) · [ui/shell/windows.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/windows.js#L261-L266) · [ui/shell/windows.css](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/windows.css#L30-L34) · [ui/shell/windows.css](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/windows.css#L120-L126).
- **Przyczyna i skutek**  Przejście do wąskiego układu przenosi okno z klasą `folded` i dodaje `docked`. W szufladzie ta kombinacja ukrywa treść, a osobna reguła ukrywa nagłówek z przyciskiem rozwijania. Wybranie zakładki lub wykonanie `LabWindows.show()` zostawia zwinięcie bez zmian.
- **Potwierdzenie w Node.js**  Rozpocząłem od zapisanego `folded: true`, przełączyłem układ na wąski i otworzyłem okno z API. Wybrany panel miał klasy `folded docked drSel`. Reguły CSS nadal ukrywają jego treść i nagłówek.
- **Propozycja**  W szufladzie zawsze pokazywać treść wybranego okna. Zachować zapisane zwinięcie jako preferencję dla szerokiego panelu.

### P-324 · Po zwężeniu okna oba boczne panele mogą zasłonić widok sceny

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): panele zwężają się z oknem do 45 %, a po poszerzeniu wracają do wybranej szerokości.

- **Kod**  [ui/shell/windows.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/windows.js#L168-L177) · [ui/shell/windows.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/windows.js#L292-L311) · [ui/shell/windows.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/windows.js#L367-L375) · [ui/shell/windows.css](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/windows.css#L39-L45).
- **Przyczyna i skutek**  Szerokości paneli są ograniczane do 45% przy odczycie zapisu i podczas przeciągania. Zdarzenie `resize` przelicza marginesy sceny z istniejących szerokości CSS, które pozostają w pikselach. Powyżej progu mobilnego oba panele mogą zajmować więcej niż cała dostępna szerokość.
- **Potwierdzenie w Node.js**  Przy 1200 px wczytałem zapis po 540 px na panel, potem zmniejszyłem szerokość do 800 px i wywołałem `layoutView()`. Zmienne pozostały na 540 px, mimo że pojedynczy limit wynosił już 360 px.
- **Propozycja**  Ograniczać szerokość zależnie od okna, najlepiej w CSS lub przy każdej zmianie rozmiaru. Trzymać preferowaną szerokość oddzielnie od bieżącego ograniczenia.

### P-325 · Wadliwy wpis jednego okna przerywa zapis otwarcia lub zwinięcia

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): popsuty wpis okna jest pomijany przy odczycie.

- **Kod**  [ui/shell/windows.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/windows.js#L38-L44) · [ui/shell/windows.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/windows.js#L66-L72) · [ui/shell/windows.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/windows.js#L125-L143) · [ui/shell/windows.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/windows.js#L150-L166).
- **Przyczyna i skutek**  Kontrola `load()` sprawdza typ głównej mapy. Pojedynczy rekord, np. `info: 4`, przechodzi i jest później używany jako obiekt. `show()` zdąży zmienić widoczność okna, a przy zapisie rzuca wyjątek. Ten sam wzorzec występuje przy zwijaniu i zmianie przypięcia.
- **Potwierdzenie w Node.js**  Wczytałem `{"__v":2,"info":4}` i zamknąłem `info` przez API. Widoczność się zmieniła, zapis pozostał identyczny, a operacja rzuciła `Cannot create property 'open' on number '4'`.
- **Propozycja**  Wczytywać wyłącznie rekordy o poprawnym kształcie i zapewnić wspólny sposób pobierania lub inicjowania rekordu danego okna.

### P-326 · Wybór motywu nie działa przy zablokowanym magazynie

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): wybór motywu działa na stronie także bez zapisu.

- **Kod**  [ui/shell/menubar.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/menubar.js#L59-L75) · [ui/shell/menubar.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/menubar.js#L399-L413).
- **Przyczyna i skutek**  `setTheme()` przechwytuje błąd zapisu, po czym `applyTheme()` odczytuje wybór z tego samego magazynu. Odczyt awaryjny zwraca `auto`, więc wybrany motyw nie obowiązuje nawet na aktualnej stronie.
- **Potwierdzenie w Node.js**  Zablokowałem odczyt i zapis, ustawiłem preferencję systemową na ciemną i wywołałem `setTheme('day')`. Dokument pozostał w `night`, a zdarzenie o zmianie na `day` się nie pojawiło.
- **Propozycja**  Utrzymywać bieżący wybór w pamięci strony i traktować zapis jako próbę zachowania go między wizytami. Uwzględnić też systemowy motyw w trybie `auto`.

### P-327 · Przycisk języka przeładowuje stronę bez zastosowania wybranej opcji

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): język, którego nie da się zapisać, idzie w adresie. Reszta adresu zostaje.

- **Kod**  [ui/shell/menubar.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/menubar.js#L29-L52) · [ui/shell/menubar.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/menubar.js#L418-L427).
- **Przyczyna i skutek**  Jeśli `setItem()` nie działa, jego wyjątek jest ignorowany. `reloadLang()` usuwa parametr `lang` i przeładowuje stronę, więc następny start nie ma źródła, z którego mógłby odczytać wybraną opcję. Może również porzucić jawny język zapisany w otwartym linku.
- **Potwierdzenie w Node.js**  Przy `?lang=pl#part`, zablokowanym magazynie i polskim języku przeglądarki kliknięcie opcji angielskiej nawigowało do `#part`. Kolejny odczyt nadal dał `pl`.
- **Propozycja**  Jeśli zapis jawnego języka się nie uda, przekazać wybraną wartość przez `?lang=...` i zachować pozostałe parametry oraz fragment adresu.

### P-328 · Wywołanie `LabConsole.open()` przed montażem gubi żądanie

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): żądanie otwarcia czeka na zbudowanie konsoli.

- **Kod**  [ui/shell/console.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/console.js#L12-L26) · [ui/shell/console.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/console.js#L183-L198).
- **Przyczyna i skutek**  Konsola przyjmuje rejestrację zakładek przed `DOMContentLoaded`, ale `open()` działa tylko po ustawieniu `openTab`. Scenariusz rejestracji zakładki i natychmiastowego otwarcia zależy od stanu gotowości dokumentu.
- **Potwierdzenie w Node.js**  Przy `readyState = 'loading'` dodałem zakładkę `api`, wywołałem `open('api')` i dostarczyłem `DOMContentLoaded`. Konsola pozostała zamknięta z wybraną zakładką `log`.
- **Propozycja**  Kolejkować żądanie otwarcia do końca montażu i realizować je po zarejestrowaniu zakładek.

### P-329 · Błąd odbiorcy ustawień zatrzymuje dostarczanie już zapisanej zmiany

> ✅ **Prawdziwe, naprawione** w 0.204.7 (2026-12-28): błąd jednego odbiorcy ustawień nie zatrzymuje pozostałych.

- **Kod**  [js/core/settings.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/core/settings.js#L109-L126).
- **Przyczyna i skutek**  Stan jest zapisywany i rozsyłany w tej samej funkcji. Wyjątek jednego subskrybenta przerywa pętlę. Kolejni odbiorcy, np. renderer, mogą zachować starsze wartości, choć `store.data` jest już zmienione, a wywołujący dostał wyjątek.
- **Potwierdzenie w Node.js**  Dodałem dwóch odbiorców i zmieniłem `audio.master`. Pierwszy rzucił, drugi nie dostał wywołania, a stan zawierał nową wartość `0.3`.
- **Propozycja**  Rozsyłać zmianę do wszystkich odbiorców niezależnie od pojedynczego wyjątku. Raportować błąd odbiorcy z zachowaniem informacji, że zapis nastąpił.

### P-330 · Wadliwy rekord wewnątrz historii zatrzymuje Doktora jakości

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): złe wpisy historii są pomijane, z informacją ile.

- **Kod**  [tools/quality/history.mjs](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/tools/quality/history.mjs#L22-L34) · [tools/quality/history.mjs](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/tools/quality/history.mjs#L50-L63).
- **Przyczyna i skutek**  `loadHistory()` sprawdza, czy `items` jest mapą, bez sprawdzania rekordów wewnątrz. Późniejsze iteracje zakładają, że każda jej wartość ma pole `status`. Uszkodzony wpis wystarcza do przerwania kolejnego przebiegu, również przy pustej liście nowych zgłoszeń.
- **Potwierdzenie w Node.js**  Zapisałem historię w obsługiwanym formacie z pojedynczym `items.broken = null`. Moduł ją przyjął, a próba aktualizacji zakończyła się błędem odczytu `status`.
- **Propozycja**  Walidować wersję i każdy rekord `items` oraz `rules` podczas odczytu. Pominąć niepoprawne rekordy z informacją diagnostyczną albo jawnie odrzucić plik przed rozpoczęciem raportowania.

### P-331 · Wadliwe parametry ujęć mogą zatrzymać start albo zepsuć stan kamery

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): zapis i `set({ rigs })` przechodzą przez jedną funkcję, która składa komplet ujęć.

- **Powiązanie**  Błąd przy starcie potwierdza [P-307](#p-307--uszkodzony-typ-pojedynczego-urządzenia-blokuje-start-laboratorium-kamery). Oddzielny przypadek w P-331 dotyczy podmiany mapy przez `FilmCameraApi.set()`.
- **Kod**  [js/labs/film-camera/film-camera.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-camera/film-camera.js#L25-L43) · [js/labs/film-camera/film-camera.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-camera/film-camera.js#L162-L181) · [js/labs/film-camera/film-camera.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-camera/film-camera.js#L279-L287).
- **Przyczyna i skutek**  Odczyt zapisu zatwierdza kształt `rigs` tylko na najwyższym poziomie. Rekord konkretnego ujęcia może być liczbą, do której kod próbuje wpisać wartości domyślne. Ścieżka `FilmCameraApi.set()` także pozwala podmienić całą mapę `rigs` bez uzupełnienia wymaganych rekordów. Próba odświeżenia parametrów może wtedy przerwać wywołanie po zapisaniu błędnej mapy.
- **Potwierdzenie w Node.js**  Wczytałem zapis z `rigs.tracking = 1`, który rzucił błąd podczas wypełniania parametru. Poprawny obiekt zachował zapisany dystans. Osobna próba `set({ rigs: {} })` pozostawiła pustą mapę i zgłosiła wyjątek w odbiorcy parametrów.
- **Propozycja**  Użyć wspólnej funkcji normalizacji zapisu i API, składającej kompletną mapę z wartości domyślnych i zatwierdzonych pól. Alternatywnie wykluczyć `rigs` z `set()` i udostępniać zmianę ujęć wyłącznie przez istniejące `rig()`.

### P-332 · API kamery po zapisaniu ręcznej ostrości zwraca poprzedni dystans

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): ręczna ostrość zwracana od razu z ustawień, przy śledzeniu z ostatniej klatki.

- **Kod**  [js/labs/film-camera/film-camera.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-camera/film-camera.js#L78-L93) · [js/labs/film-camera/film-camera.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-camera/film-camera.js#L279-L303).
- **Przyczyna i skutek**  `set()` od razu zwraca `state()`, a `state()` i `dof()` opierają się na `lastFocus` odświeżanym przez render. Przy wstrzymanej pętli oba odczyty są stare do kolejnego jawnego renderowania.
- **Potwierdzenie w Node.js**  Przy ręcznej ostrości 12 m wywołałem `set({ focus: 40 })`. Ustawienie wynosiło 40 m, a wynik polecenia i `dof().focus` nadal zwracały 12 m.
- **Propozycja**  W trybie ręcznym zwracać bieżącą wartość z ustawień. Dla autofocusa obliczać dystans z bieżącej pozycji lub jawnie opisać pole jako wartość ostatniej klatki.

### P-333 · Zmiana ustawień w trakcie nagrania może trafić do części filmu

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): nagranie czyta kopię ustawień z chwili startu, a zmiany czekają na jego koniec.

- **Kod**  [js/labs/film-camera/film-camera.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-camera/film-camera.js#L90-L104) · [js/labs/film-camera/film-camera.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-camera/film-camera.js#L153-L161) · [js/labs/film-camera/film-camera.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-camera/film-camera.js#L205-L231) · [js/render/film/record.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/film/record.js#L49-L60).
- **Przyczyna i skutek**  Nagrywanie kopiuje wymiary, czas i liczbę klatek, a kolejne wywołania `drawFrame()` nadal odczytują żywy stan obiektywu, ujęcia i jakości podklatek. Kontrolki nagrania blokują jedynie przycisk startu. Po zmianie w trakcie kodowania późniejsze klatki mogą mieć inne parametry, mimo że to samo nagranie nadal trwa.
- **Potwierdzenie w Node.js**  Zatrzymałem próbny enkoder między dwiema klatkami. Zmieniłem ogniskową z 35 na 85 mm i liczbę podklatek z 16 na 1. Pierwsza i druga klatka dostały różne wartości, a nagranie zostało zgłoszone jako zakończone.
- **Propozycja**  Zamrozić dane renderu i dźwięku dla całego eksportu. Jeśli laboratorium ma blokować edycję, zastosować tę ochronę również do publicznych metod API.

### P-334 · Doktor ocenia położenie skryptu dziennika bez sprawdzenia kolejności wykonania

> ✅ **Prawdziwe, naprawione** w 0.204.13 (2026-12-28): dziennik musi być zwykłym, pierwszym skryptem, w dowolnym cudzysłowie.

- **Kod**  [tools/quality/static.mjs](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/tools/quality/static.mjs#L141-L151) · [ui/shell/log.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/log.js#L4-L9) · [ui/shell/log.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/ui/shell/log.js#L42-L53).
- **Przyczyna i skutek**  Reguła `html/log-first` przepuszcza pierwszy znacznik `script`, jeśli pasuje jego `src`. Jeśli dziennik ma `defer`, wcześniejszy w działaniu zwykły skrypt bez `defer` może zdążyć zgłosić błąd. Poprawny synchroniczny zapis `src` z apostrofami jest z kolei odrzucany.
- **Potwierdzenie w Node.js**  Reguła zwróciła zero zgłoszeń dla dziennika z `defer` przed synchronicznym skryptem. Dla synchronicznego dziennika z adresem w apostrofach zwróciła jedno zgłoszenie.
- **Propozycja**  Rozpoznawać atrybuty znacznika niezależnie od sposobu cytowania i sprawdzać, czy dziennik jest synchronicznym skryptem wykonującym się przed pozostałym kodem.

### P-335 · Lista galerii pobiera zawartość wszystkich nagrań razem z opisami

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): opisy i pliki w osobnych magazynach (wersja 2 bazy, dawne nagrania przechodzą same).

- **Kod**  [js/render/film/library.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/film/library.js#L1-L5) · [js/render/film/library.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/film/library.js#L14-L18) · [js/tools/player/player.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/tools/player/player.js#L188-L194) · [js/tools/player/player.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/tools/player/player.js#L244-L247).
- **Przyczyna i skutek**  `listFilms()` wykonuje `getAll()` po pełnych rekordach z plikami wideo. Usuwa `blob` z wyników dopiero w JS. Samo otwarcie lub odświeżenie galerii żąda więc rekordów wszystkich filmów, mimo że odtwarzanie i pobieranie mogą pobrać pojedyncze nagranie osobno.
- **Potwierdzenie w Node.js**  Z rejestrującym interfejsem IndexedDB potwierdziłem, że odczyt listy wywołał jedno pełne `getAll()` i otrzymał pole `blob` dwóch rekordów przed zwróceniem samych opisów. Zużycie pamięci przeglądarki nie było mierzone.
- **Propozycja**  Przenieść opisy do osobnego magazynu i trzymać pliki pod tym samym identyfikatorem. W kolejnej wersji bazy zmigrować dotychczasowe rekordy, a nowe zapisywać razem w jednej transakcji.

### P-336 · Wolna kamera przyjmuje przez API dystans spoza zakresu sterowania

> ✅ **Prawdziwe, naprawione** w 0.204.9 (2026-12-28): te same granice co pod myszą, a wartość spoza zakresu wraca w `rejected`.

- **Kod**  [js/labs/film-camera/film-camera.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-camera/film-camera.js#L60-L67) · [js/labs/film-camera/film-camera.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-camera/film-camera.js#L192-L197) · [js/labs/film-camera/film-camera.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/film-camera/film-camera.js#L282-L291).
- **Przyczyna i skutek**  Sterowanie myszą ogranicza odległość do 2,5–200 m i pochylenie do określonego przedziału. `FilmCameraApi.orbit()` sprawdza jedynie skończoność liczb. Ujemna odległość przenosi kamerę na drugą stronę celu, a dodatkowy obrót po takim poleceniu używa przypadkowo wprowadzonego kąta.
- **Potwierdzenie w Node.js**  `orbit(0, 91, 0)` zwróciło pochylenie 91 radianów i odległość 0. `orbit(1, 0, -12)` zachowało ujemny dystans. Obie wartości trafiły do stanu używanego przy wyznaczaniu pozycji kamery.
- **Propozycja**  Współdzielić ograniczenia pochylenia i dystansu między myszą i API. W dokumentacji `orbit()` wskazać jednostki kąta i sposób zwracania odrzuconych wartości.

### P-337 · Ugryzienie przeskalowanej bryły usuwa bloki poza zadanym promieniem

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): ugryzienie liczy odległość w metrach świata, także w powiększonej bryle.

- **Kod**  [js/models/blocks/blockkit.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/blocks/blockkit.js#L205-L231).
- **Przyczyna i skutek**  `bite()` przelicza środek ugryzienia do współrzędnych lokalnych bryły, ale używa promienia świata w lokalnym porównaniu odległości. Po powiększeniu bryły zakres usunięcia rośnie razem z nią, choć żądany promień w metrach nie zmienił się.
- **Potwierdzenie w Node.js**  Na rzeczywistym modelu Three.js ze skalą 3 wywołanie z promieniem 1,2 m usunęło cztery bloki, w tym trzy o środkach 3 m od punktu ugryzienia.
- **Propozycja**  Porównywać odległości środków bloków w układzie świata. Dla skalowania równomiernego można przeliczyć promień na jednostki lokalne przed wyznaczeniem zakresu siatki.

### P-338 · Promień wskazywania może ominąć przecięty narożnik wokselu

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): promień przechodzi komórka po komórce. Próba: 291 losowych promieni, żaden nie ominął bloku.

- **Kod**  [js/models/blocks/blockkit.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/blocks/blockkit.js#L205-L216) · [js/models/blocks/blockkit.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/blocks/blockkit.js#L232-L237) · [js/labs/blocks/blocks.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/blocks/blocks.js#L88-L95).
- **Przyczyna i skutek**  `raycast()` sprawdza dyskretne punkty w odstępach połowy boku wokselu. Krótszy odcinek przecięcia przy narożniku może mieścić się między próbkami. Kliknięcie może przez to nie trafić w bryłę albo wskazać następny blok.
- **Potwierdzenie w Node.js**  Dla boku 1 m `isSolid()` potwierdziło przecięcie promienia w chwilach 0,33–0,39 m. `raycast()` zwróciło `null`, ponieważ próby w 0 i 0,5 m wypadły poza bryłą.
- **Propozycja**  Przechodzić komórki w kolejności przecięć z płaszczyznami siatki. Zwracać pierwszy zajęty woksel do granicy zasięgu.

### P-339 · Oddziaływanie wody i lawy zależy od kolejności zapisu kropel

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): styk wody z lawą liczy się z parametrów obu cieczy, więc nie zależy od kolejności.

- **Kod**  [js/behaviors/space/liquids.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/behaviors/space/liquids.js#L102-L129) · [js/labs/blocks/blocks.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/blocks/blocks.js#L159-L174).
- **Przyczyna i skutek**  Każda para jest liczona raz. Wzór wybiera zasięg, odległość spoczynkową i siłę odpychania z rodzaju kropli o niższym indeksie. Przy różnych ustawieniach wody i lawy ta sama konfiguracja może otrzymać inną siłę po zamianie kolejności powstania kropel.
- **Potwierdzenie w Node.js**  Przy odległości 0,3 m oraz zasięgach 0,2 m dla wody i 1 m dla lawy zapis od wody dał zerową siłę. Po zamianie kolejności rodzajów wartość siły wyniosła około 0,0016 na kroplę.
- **Propozycja**  Wyznaczać parametry kontaktu symetrycznie z obu materiałów. Sprawdzić tę samą parę w obu kolejnościach.

### P-340 · Chmura gazu rośnie ponad ustawiony rozmiar maksymalny

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): rozmiar początkowy i każdy krok wzrostu są ograniczone do `maxSize`.

- **Kod**  [js/behaviors/space/gases.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/behaviors/space/gases.js#L87-L100) · [js/behaviors/space/gases.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/behaviors/space/gases.js#L140-L155).
- **Przyczyna i skutek**  Warunek wzrostu sprawdza bieżący rozmiar, po czym dodaje cały krok. Gdy do granicy brakuje mniej niż jeden krok, wynik zostaje powyżej granicy. Losowanie rozmiaru początkowego także nie uwzględnia `maxSize`.
- **Potwierdzenie w Node.js**  Dla limitu 1,9 m, z rozmiarem 1,85 m i krokiem wzrostu 0,2 m, po dwóch wywołaniach `step()` cząstka miała 2,05 m.
- **Propozycja**  Ograniczyć do `maxSize` zarówno rozmiar początkowy, jak i każdy dodatni krok wzrostu.

### P-341 · Szybkie cząstki mogą przejść przez pełny woksel

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): odcinek ruchu sprawdzany jest co pół bloku; cząstka zatrzymuje się przed pierwszym blokiem (`js/behaviors/space/travel.js`).

- **Kod**  [js/behaviors/space/liquids.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/behaviors/space/liquids.js#L141-L152) · [js/behaviors/space/gases.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/behaviors/space/gases.js#L156-L166) · [js/labs/blocks/blocks.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/blocks/blocks.js#L159-L174).
- **Przyczyna i skutek**  Ruch cieczy i gazu sprawdza zajętość tylko w punkcie docelowym. Po zwiększeniu prędkości albo przy przyciąganiu cząstka może zacząć i zakończyć krok po przeciwnych stronach przeszkody, bez odbicia.
- **Potwierdzenie w Node.js**  W rzeczywistym module cieczy kropla ruszyła z −0,1 m o 0,5 m przy zajętym odcinku 0–0,2 m. Zakończyła krok przy 0,4 m bez zmiany prędkości.
- **Propozycja**  Sprawdzać zajęte komórki wzdłuż odcinka ruchu albo dzielić krok według rozmiaru wokselu i zatrzymywać się przy pierwszym kontakcie.

### P-342 · Zmiana ustawień kropli pomija zwolnienie bufora instancji

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): zmiana ustawień zwalnia też bufory instancji kropel.

- **Kod**  [js/labs/blocks/blocks.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/blocks/blocks.js#L63-L71) · [js/labs/blocks/blocks.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/blocks/blocks.js#L171-L175) · [js/behaviors/space/liquids.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/behaviors/space/liquids.js#L41-L68).
- **Przyczyna i skutek**  `makeFx()` usuwa siatki kropel i zwalnia ich geometrię oraz materiał, ale nie wywołuje `InstancedMesh.dispose()`. Bufor macierzy należy do siatki, więc zwolnienie geometrii nie wystarcza do jego sprzątnięcia w rendererze.
- **Potwierdzenie w Node.js**  Podpiąłem zdarzenia `dispose` do dwóch rzeczywistych siatek Three.js i ich geometrii. Ścieżka używana przy zmianie ustawień zgłosiła dwa zwolnienia geometrii oraz zero zwolnień instancji. Pamięci GPU nie mierzono.
- **Propozycja**  Po odłączeniu siatki wywołać jej `dispose()` i zachować odrębne zwalnianie geometrii i materiału.

### P-343 · Zmiana konstrukcji podczas podnoszenia zatrzymuje animację laboratorium

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): podnoszenie platformy czeka, gdy pokazana jest inna budowla.

- **Kod**  [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L118-L127) · [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L194-L197) · [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L211-L225) · [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L261-L266) · [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L297-L300).
- **Przyczyna i skutek**  Przy zmianie modelu pozostaje aktywna faza `jack.phase`. Następna klatka wywołuje `stepJack()` na wybranym modelu, nawet gdy ten nie ma wymiarów platformy. Odczyt `st.dim.draught` rzuca przed zaplanowaniem kolejnej klatki.
- **Potwierdzenie w Node.js**  Przekazałem funkcji z kodu aktywną fazę `legs down` i model bez `dim` odpowiadający nabrzeżu. Próba zakończyła się błędem odczytu `draught`.
- **Propozycja**  Kończyć lub zawieszać fazę przy zmianie konstrukcji i wykonywać `stepJack()` tylko dla modelu udostępniającego mechanizm podnoszenia.

### P-344 · Pływająca platforma unosi kadłub bez zamocowanych nóg

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): na fali kadłub i podniesione nogi unoszą się razem.

- **Kod**  [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L148-L154) · [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L263-L269) · [js/models/structures/offshore/super300.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/structures/offshore/super300.js#L184-L205).
- **Przyczyna i skutek**  Model ustawia kadłub i nogi jako osobne grupy. Po zakończeniu opuszczania na wodę funkcja klatki dodaje wysokość fali wyłącznie do kadłuba. Podniesione nogi pozostają na stałej wysokości, więc ich położenie względem kadłuba zmienia się z falą.
- **Potwierdzenie w Node.js**  Zbudowałem Super 300 z zastępczym materiałem i płótnem oznakowania. Przy fali 2 m kadłub przeszedł z −4 na −2,4 m. Wysokość nogi pozostała 1,5 m.
- **Propozycja**  Stosować to samo unoszenie do kadłuba i nóg w konfiguracji holowania, np. przekazując chwilową wysokość do istniejącej funkcji `pose()`.

### P-345 · Zmiana presetu kamery kończy obrót przed osiągnięciem docelowego kąta

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): przejście kamery kończy się dopiero przy zadanych kątach i ustawia je dokładnie.

- **Kod**  [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L241-L245) · [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L270-L275).
- **Przyczyna i skutek**  Przejście interpoluje pozycję celu, odległość, azymut i pochylenie. Warunek zakończenia uwzględnia wyłącznie cel i odległość. Preset różniący się samym kątem zostaje zwolniony po pierwszym kroku.
- **Potwierdzenie w Node.js**  Przy identycznych celu i odległości ustawiłem oczekiwany azymut π i pochylenie 0,6. Po 16 ms były to około 0,195 i 0,037 rad, a `orbit.want` było już `null`.
- **Propozycja**  Uwzględniać różnice kątów w decyzji o zakończeniu i ustawiać końcowe wartości w momencie dojścia do zadanych tolerancji.

### P-346 · Ścianka szczelna nabrzeża wystaje poza zadany koniec

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): ostatni profil ścianki jest ucięty na końcu nabrzeża.

- **Kod**  [js/models/structures/coastal/quay.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/structures/coastal/quay.js#L38-L49) · [js/models/structures/coastal/quay.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/structures/coastal/quay.js#L65-L75) · [js/models/structures/coastal/quay.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/structures/coastal/quay.js#L116-L118).
- **Przyczyna i skutek**  Pętla blachy rozpoczyna kolejny pełny profil nawet przy `z === z1`. Każdy profil sięga do `z + 1,2 m`. Wymiary deklarowane i zaznaczona krawędź nabrzeża zatrzymują się na `z1`.
- **Potwierdzenie w Node.js**  Dla nabrzeża o długości 60 m skrzynka siatki ściany rozciągała się od −30 do 31,2 m. Kotwice deklarują koniec przy 30 m.
- **Propozycja**  Przycinać ostatni profil do `z1` i nie tworzyć kolejnego, jeśli na początku iteracji nie ma już odcinka do pokrycia.

### P-347 · Mapa wysokości falochronu przypisuje wysokość wąskiej ściany całej płycie

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): mapa wysokości ma osobno płytę kesonu i mur przy krawędzi od morza.

- **Kod**  [js/models/structures/coastal/breakwater.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/structures/coastal/breakwater.js#L104-L130) · [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L155-L158).
- **Przyczyna i skutek**  W wariancie kesonowym wyższy mur znajduje się przy krawędzi. `heightAt()` zwraca `wallTop` dla prawie całej szerokości kesonu. Mapa podawana morzu zawyża powierzchnię przy środku modelu.
- **Potwierdzenie w Node.js**  Promień pionowy przez środek siatki przeciął płytę na około 3,4 m. `heightAt(0, 0)` zwróciło 6 m przy tych samych ustawieniach.
- **Propozycja**  Wyznaczać wysokość osobno dla płyty, muru i pozostałych części na podstawie wspólnego przekroju geometrii.

### P-348 · Nieprawidłowy czas lotu może uszkodzić widok laboratorium skali

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): zły czas lotu jest odrzucany przed zmianą widoku, a 0 to skok od razu.

- **Kod**  [js/labs/scale/scale.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/scale/scale.js#L310-L339).
- **Przyczyna i skutek**  `flyTo()` podstawia domyślne 3 s jedynie dla wartości fałszywych. Tekst pozostaje czasem lotu, a ujemna liczba przesuwa postęp wstecz. Kolejne kroki zapisują wartości do kamery, choć polecenie powinno zostać odrzucone przed zmianą widoku.
- **Potwierdzenie w Node.js**  Dla `flyTo('B', 'slow')` jeden krok zapisał `NaN` do środka i skali widoku. Dla czasu −1 postęp po 0,5 s był ujemny.
- **Propozycja**  Wymagać skończonego, dodatniego czasu albo jawnie obsłużyć 0 jako natychmiastowy skok. Przy błędnym argumencie zachować dotychczasowe kadrowanie.

### P-349 · Trwający lot kamery nadpisuje ręczne przesunięcie w laboratorium skali

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): przeciągnięcie, kółko i dopasowanie kadru przerywają lot.

- **Kod**  [js/labs/scale/scale.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/scale/scale.js#L274-L298) · [js/labs/scale/scale.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/scale/scale.js#L313-L338) · [js/labs/scale/scale.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/scale/scale.js#L348-L354).
- **Przyczyna i skutek**  Obsługa gestów modyfikuje widok, lecz nie zatrzymuje `flight`. Najbliższa klatka oblicza położenie i zoom ze stanu zapamiętanego w chwili rozpoczęcia animacji, nadpisując działanie użytkownika.
- **Potwierdzenie w Node.js**  Po uruchomieniu `flyTo()` przeciągnąłem widok. `cy` wzrosło do około 3,90, a następny krok lotu przywrócił 0 mimo aktywnego przeciągania.
- **Propozycja**  Anulować lot przy ręcznym przesunięciu, zmianie zoomu i poleceniach natychmiastowego kadrowania.

### P-350 · Zatrzymany start maszyny może ponownie otworzyć demonstrację złomowiska

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): zatrzymanie demonstracji unieważnia także start, który jeszcze się wczytuje.

- **Kod**  [js/labs/structures/junk-work.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/junk-work.js#L35-L48) · [js/labs/structures/junk-work.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/junk-work.js#L97-L128) · [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L118-L126).
- **Przyczyna i skutek**  `start()` sprawdza numer żądania po załadowaniu zestawu przedmiotów lub drugiej maszyny. `stop()` wywołuje `clear()` bez zmiany numeru. Po przejściu do zwykłej konstrukcji oczekujący start może nadal uznać się za aktualny i utworzyć świat przedmiotów oraz panel demonstracji.
- **Potwierdzenie w Node.js**  Wstrzymałem ładowanie zestawu. Po `stop()` świat i panel zniknęły. Po zakończeniu oczekującego ładowania wróciły świat, jedna maszyna i widoczny panel.
- **Propozycja**  Unieważniać poprzednie żądania w `stop()` przed sprzątaniem. Sprawdzić zatrzymanie zarówno przed otrzymaniem zestawu, jak i w trakcie ładowania drugiej maszyny.

### P-351 · Przebudowa falochronu pomija zwolnienie jego siatek instancji

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): poprzednia budowla zwalnia też bufory instancji (`disposeObject`).

- **Kod**  [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L83-L89) · [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L118-L128) · [js/models/structures/coastal/breakwater.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/structures/coastal/breakwater.js#L84-L98) · [js/models/structures/coastal/breakwater.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/structures/coastal/breakwater.js#L119-L124) · [js/render/dispose.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/dispose.js#L19-L31).
- **Przyczyna i skutek**  Przebudowa usuwa poprzedni model i wywołuje `geometry.dispose()` dla siatek. Instancjonowany pancerz falochronu ma własny bufor macierzy. Sprzątanie samej geometrii nie uruchamia zwolnienia instancji.
- **Potwierdzenie w Node.js**  Model kesonowy w małej próbie zawierał siatkę 506 instancji. Przy procedurze sprzątania z laboratorium odnotowałem jedno zwolnienie jej geometrii i zero zwolnień instancji.
- **Propozycja**  Korzystać ze wspólnego `disposeObject()` przy usuwaniu konstrukcji i zachować materiały współdzielone przez StructKit.

### P-352 · Przebudowa Super 300 nie zwalnia tekstury oznakowania lądowiska

> ❌ **Nieprawdziwe** (sprawdzone 2026-12-28): tekstura lądowiska jest jedna dla całej strony (pamięć podręczna w `parts.js`), więc przebudowa nie tworzy nowej i nie ma czego zwalniać. Sprawdza to próba P-346.

- **Kod**  [js/models/structures/offshore/super300.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/structures/offshore/super300.js#L50-L53) · [js/models/structures/offshore/super300.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/structures/offshore/super300.js#L111-L125) · [js/models/structures/parts.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/structures/parts.js#L133-L146) · [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L118-L128).
- **Przyczyna i skutek**  Każda budowa tworzy nową teksturę lądowiska z canvasu i przypisuje ją do nowego materiału. Przy usunięciu konstrukcji laboratorium zwalnia tylko geometrię. Zasoby unikalne dla modelu nie trafiają do sprzątania.
- **Potwierdzenie w Node.js**  Zarejestrowałem `dispose` tekstury lądowiska z rzeczywistego modelu z zastępczym canvasem. Po wykonaniu sprzątania z laboratorium tekstura nie zgłosiła zwolnienia.
- **Propozycja**  Oznaczyć teksturę jako własność modelu i użyć wspólnego sprzątania z uwzględnieniem materiału tworzonego dla danej instancji.

### P-353 · Nieudana przebudowa Bloków pozostawia opis nowej bryły przy starym modelu

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): opis i materiały bryły zmieniają się dopiero po udanej budowie.

- **Kod**  [js/labs/blocks/blocks.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/blocks/blocks.js#L72-L82) · [js/labs/blocks/blocks.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/blocks/blocks.js#L195-L204) · [js/labs/blocks/blocks.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/blocks/blocks.js#L213-L224).
- **Przyczyna i skutek**  `BlocksApi.build()` podmienia opis i kontrolki przed zakończeniem budowy. Przy błędzie stary model nadal istnieje, a publiczne metody korzystają z dwóch różnych stanów. Zapis nazwany skopiuje opis, którego nie zbudowano.
- **Potwierdzenie w Node.js**  Wymusiłem błąd buildera. `BlocksApi.body` zwróciło nowy opis, a `counts()` nadal zwracało 64 bloki wody ze starej, widocznej bryły.
- **Propozycja**  Budować z lokalnej kopii kandydackich ustawień. Po sukcesie jednocześnie przełączyć model, opis i kontrolki. Przy błędzie zachować poprzednią konfigurację.

### P-354 · Nasyp ziemny w laboratorium struktur jest otwierany w trybie morza

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): budowla, która daje grunt, stoi na lądzie i ma własne kadry.

- **Kod**  [js/models/structures/index.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/structures/index.js#L7-L17) · [js/models/structures/earthworks/embankment.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/structures/earthworks/embankment.js#L1-L8) · [js/models/structures/earthworks/embankment.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/models/structures/earthworks/embankment.js#L58-L65) · [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L79-L82) · [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L118-L128) · [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L155-L158) · [js/labs/structures/structures.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/structures/structures.js#L194-L197).
- **Przyczyna i skutek**  Rejestr dodaje nasyp do listy konstrukcji. Laboratorium wybiera ląd wyłącznie dla modeli z prefiksem `junk:`. Nasyp dostaje więc morze na wysokości podstawy i widoczne dno, mimo że zwraca dane gruntu lądowego.
- **Potwierdzenie w Node.js**  Rzeczywisty builder nasypu zwrócił `ground`, a wykonanie ścieżki zwykłej konstrukcji wybrało `setSurface('sea', 0)` i pozostawiło widoczne dno.
- **Propozycja**  Wybierać ląd lub morze z metadanych konstrukcji. Przypisać nasypowi również kadry i kontrolki właściwe dla modelu ziemnego.

### P-355 · Porównanie obrazu A/B używa rozmiaru ekranu podczas renderowania do mniejszej tekstury

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): podział A/B liczony w pikselach celu.

- **Kod**  [js/render/sea/look.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/sea/look.js#L200-L228).
- **Przyczyna i skutek**  Przebieg z podziałem pobiera rozmiar płótna i ustawia prostokąty obu połówek w jego jednostkach także dla jawnego `target`. Przy mniejszym buforze prawa połowa może w całości wypaść poza jego obszar. W zwykłym renderowaniu na ekran rozmiar płótna jest właściwy.
- **Potwierdzenie w Node.js**  Z rejestrującym interfejsem renderera dla płótna 800 × 600, DPR 2 i celu 400 × 200 oba przebiegi otrzymały viewport 1600 × 1200. Prawy obszar zaczynał się w x = 800, poza celem.
- **Propozycja**  Wyznaczać obszar podziału z aktualnego celu renderowania. Dla tekstur pracować w ich fizycznych pikselach i przywracać stan prostokątów po przebiegu.

### P-356 · Ustawienie zasięgu widzenia nie skraca zasięgu kamery izometrycznej ani widoku z góry

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): zasięg widzenia działa też w izometrii i w widoku z góry.

- **Kod**  [js/render/game-graphics.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/game-graphics.js#L73-L79) · [js/engine/world.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/world.js#L281-L294) · [js/engine/world.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/world.js#L350-L354) · [js/engine/world.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/world.js#L359-L364).
- **Przyczyna i skutek**  Ustawienia zmieniają `far` kamery perspektywicznej. Gra renderuje widoki `iso` i `top` przy użyciu odrębnej kamery, której daleka płaszczyzna zostaje na 6000 m. Ograniczenie może więc wpływać na zasięg perspektywy, ale nie na faktycznie wyświetlany widok ortograficzny.
- **Potwierdzenie w Node.js**  Po zastosowaniu `view: 0.5` rzeczywista kamera perspektywiczna miała `far = 3000`, a kamera utworzona przez `syncView()` nadal miała `far = 6000`.
- **Propozycja**  Przeliczać daleką płaszczyznę także dla kamery ortograficznej względem jej skali bazowej i odświeżać ją przy zmianie opcji.

### P-357 · Sklejanie siatek zrównuje materiały z różnym ustawieniem alphaHash

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): `alphaHash` jest w podpisie materiału.

- **Kod**  [js/engine/merging.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/merging.js#L28-L59) · [js/engine/merging.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/merging.js#L142-L149) · [js/engine/merging.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/merging.js#L178-L188).
- **Przyczyna i skutek**  Podpis porównuje flagi i wartości materiału, ale pomija `alphaHash`. Przy zgodnych pozostałych polach dwie części są rysowane materiałem pierwszej i tracą własny sposób obsługi alfa.
- **Potwierdzenie w Node.js**  Dwie siatki ze standardowymi materiałami różniącymi się tylko `alphaHash` trafiły do jednego proxy. Druga miała `true`, proxy użyło `false` z pierwszej.
- **Propozycja**  Dodać `alphaHash` do podpisu oraz sprawdzenia zmiany właściwości materiału. Dla mniej typowych trybów renderowania można zachować osobne siatki.

### P-358 · Czas ponownego sklejenia obiektu zmienia się wraz z odświeżaniem ekranu

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): czas bezruchu liczy się prawdziwym czasem klatki.

- **Kod**  [js/engine/merging.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/merging.js#L23-L25) · [js/engine/merging.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/merging.js#L154-L176) · [js/engine/world.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/world.js#L314-L321) · [js/engine/world.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/world.js#L344-L349).
- **Przyczyna i skutek**  Sklejanie w każdej narysowanej klatce dodaje do licznika umowne `1/60 s`, choć pętla świata zna rzeczywisty odstęp między klatkami. Oczekiwanie trzysekundowe trwa około sześciu sekund przy 30 FPS i około półtorej sekundy przy 120 FPS.
- **Potwierdzenie w Node.js**  Po przesunięciu części nie wróciła ona do proxy po 100 aktualizacjach. Sklejenie ponowiło się po około 181 aktualizacjach. Przeliczenie tej liczby dla dwóch częstotliwości daje różne czasy.
- **Propozycja**  Przekazywać do `merge.update()` rzeczywisty czas klatki lub porównywać znaczniki czasu, zachowując obecną tolerancję ruchu.

### P-359 · Wyjątek cienia jednej części zostaje na innych instancjach tej samej siatki

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): cień części jest w kluczu instancji i śledzony.

- **Kod**  [js/engine/instancing.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/instancing.js#L18-L28) · [js/engine/instancing.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/instancing.js#L31-L48) · [js/engine/instancing.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/instancing.js#L59-L75).
- **Przyczyna i skutek**  Kubełek grupuje wyłącznie geometrię i materiał. Jego flaga `castShadow` jest ustawiana przy tworzeniu na podstawie pierwszej części. Inna część z tą samą geometrią i materiałem dziedziczy jej zachowanie. Usunięcie pierwszej nie zmienia flagi istniejącego kubełka.
- **Potwierdzenie w Node.js**  Dwa rzeczywiste meshe ze wspólną geometrią i materiałem miały przeciwne ustawienia cienia. Powstał jeden kubełek bez cieni. Po usunięciu części bez cienia ostatnia instancja nadal go nie rzucała.
- **Propozycja**  Włączyć efektywne ustawienia cienia do klucza kubełka i przeliczać członkostwo po ich zmianie.

### P-360 · Wadliwy zapis wyniku pomiaru zatrzymuje renderowanie panelu kosztów grafiki

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): z zapisu pomiarów zostają tylko pełne wpisy.

- **Kod**  [js/labs/graphics/graphics.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/graphics/graphics.js#L26-L35) · [js/labs/graphics/graphics.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/graphics/graphics.js#L140-L149).
- **Przyczyna i skutek**  Odczyt zapisu sprawdza poprawność JSON, ale przyjmuje dowolne pola sceny. Formatowanie `base`, kosztów i daty zakłada prawidłowe typy. Pojedynczy rekord może przerwać odświeżenie kosztów po wczytaniu sceny.
- **Potwierdzenie w Node.js**  Przy zapisie `{base: 'fast', items: {}}` funkcja panelu rzuciła `ms.toFixed is not a function`.
- **Propozycja**  Walidować każdy rekord pomiaru przy odczycie. Pomiary ze złą datą lub niefinitywnymi liczbami pominąć i umożliwić ich ponowne zebranie.

### P-361 · Ponowne zgłoszenie identycznego rozmiaru niepotrzebnie wymienia bufor obrazu

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): ten sam rozmiar i ustawienia zostawiają bufor.

- **Kod**  [js/render/sea/look.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/sea/look.js#L175-L190) · [js/engine/world.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/world.js#L277-L296).
- **Przyczyna i skutek**  `LookPipeline.resize()` zwalnia i tworzy cel także wtedy, gdy szerokość, wysokość, DPR, MSAA i ustawienie głębi pozostają identyczne. Silnik wywołuje `resize()` ze zdarzenia okna i z obserwatora elementu, więc to samo przeliczenie może wymienić bufor bez zmiany jego parametrów.
- **Potwierdzenie w Node.js**  Dwa wywołania dla 800 × 600 przy DPR 2 dały bufor 1600 × 1200. Drugie zgłosiło `dispose` i zwróciło inny obiekt bufora.
- **Propozycja**  Porównywać rzeczywisty rozmiar i ustawienia celu przed realokacją. Nadal odnotowywać logiczny rozmiar widoku potrzebny do kolejnej zmiany skali.

### P-362 · Awaria jednego przebiegu porównania A/B pozostawia włączone przycięcie obrazu

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): przycięcie i widok wracają także po błędzie.

- **Kod**  [js/render/sea/look.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/sea/look.js#L218-L227).
- **Przyczyna i skutek**  `setScissorTest(false)` jest wykonywane dopiero po narysowaniu obu części. Wyjątek jednego przebiegu zostawia przycinanie do jednej połowy. Kolejny przebieg na ekran może zacząć pracę z tym ograniczeniem.
- **Potwierdzenie w Node.js**  Wymusiłem błąd renderera podczas pierwszej połowy porównania. Po wyjściu funkcji test przycięcia pozostał włączony z prostokątem 400 × 600 na płótnie 800 × 600.
- **Propozycja**  Przywracać stan przycięcia i viewport w `finally`, także jeśli zawiedzie pierwszy przebieg.

### P-363 · Uproszczenie modelu usuwa jego cele morfowania

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): geometria z celami morfu nie jest upraszczana.

- **Kod**  [js/render/simplify.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/simplify.js#L13-L24) · [js/render/simplify.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/simplify.js#L30-L44) · [js/engine/world.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/world.js#L134-L145).
- **Przyczyna i skutek**  Generator uproszczenia kopiuje bazowe atrybuty i indeks. Pomija `morphAttributes` oraz tryb morfowania względnego. Po zastosowaniu wyniku deformacja animowana przestaje wpływać na daleką siatkę. To inny etap niż sklejanie siatek z wcześniejszego przeglądu.
- **Potwierdzenie w Node.js**  Rzeczywista siatka Three.js z jednym względnym morfem pozycji została uproszczona z 3456 do 96 indeksów. Wynik nie miał żadnego morfu i dostał domyślne `morphTargetsRelative: false`.
- **Propozycja**  Zachować morfy przy mapowaniu wierzchołków albo pomijać tę optymalizację dla geometrii morfowanych, dopóki uproszczarka nie zachowuje ich kontraktu.

### P-364 · Światła prefabrykatu znikają na trzecim poziomie szczegółowości

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): światła wersji dalekiej mają własną grupę i świecą też na trzecim poziomie szczegółów.

- **Kod**  [js/engine/world.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/world.js#L102-L114) · [js/engine/world.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/world.js#L134-L145).
- **Przyczyna i skutek**  `tinyOf()` usuwa światła z uproszczonej kopii, zakładając, że zostają w zwykłym modelu dalekim. Gdy zaczyna się rysować `tiny`, cały model daleki dostaje `visible = false`. Światła pozostają w tej niewidocznej gałęzi.
- **Potwierdzenie w Node.js**  Dla instancjonowanego modelu ze światłem w wersji `far` krok LOD włączył `tiny` i wyłączył rodzica światła. Sama flaga lampy nadal była `true`, ale światło nie było osiągalne przez zwykły przebieg widocznych obiektów.
- **Propozycja**  Trzymać trwałe źródła światła poza grupami przełączanymi przez LOD lub jawnie przenosić je do odpowiedniego poziomu. Jeśli wyłączanie jest zamierzone, ustalić osobny próg i opisać ten wybór.

### P-365 · Pomiar maksymalnej rozdzielczości zapisuje zerowy koszt bez porównania rozdzielczości

> ❌ **Nieprawdziwe** (sprawdzone 2026-12-28): `maxRes` jest na liście opcji wyłączonych z pomiaru (`MEASURABLE` w `graphics.js`), także w wersji sprzed audytu, więc pomiar go nie liczy.

- **Kod**  [js/labs/graphics/graphics.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/graphics/graphics.js#L101-L111) · [js/labs/graphics/graphics.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/graphics/graphics.js#L114-L131) · [js/render/game-graphics.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/game-graphics.js#L55-L61).
- **Przyczyna i skutek**  `maxRes` jest opcją automatycznego skalowania i trafia do listy pomiarów. Każda próbka wymusza jednak `resMode: 'manual'` i ten sam `scale`, więc zmiana samego `maxRes` nie może zmienić rozmiaru bufora. Wyliczona różnica pokazuje wahania pomiaru, a nie koszt skali.
- **Potwierdzenie w Node.js**  Rejestr dwóch konfiguracji pokazał zmianę `maxRes` z 1,5 na 0,75 przy stałej skali 1,75 i trybie ręcznym. Kontrolowany licznik zwrócił `0 ms`.
- **Propozycja**  Porównać obie wartości jako rzeczywistą skalę renderowania lub wykluczyć `maxRes` z pomiaru pojedynczej klatki i opisać jego wpływ jako ograniczenie regulatora.

### P-366 · Zagnieżdżony przebieg obrazu porzuca poprzednio aktywny cel renderowania

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): poprzedni cel (ze ścianą i poziomem) wraca po każdej klatce.

- **Kod**  [js/render/sea/look.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/sea/look.js#L200-L209) · [js/render/sea/look.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/sea/look.js#L218-L228) · [js/engine/world.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/world.js#L350-L354).
- **Przyczyna i skutek**  `LookPipeline.render()` nadpisuje aktywny cel swoim buforem. Po narysowaniu do jawnego `target` kończy zawsze z aktywnym ekranem. Kolejny krok wywołującego może trafić na ekran zamiast do uprzednio wybranego bufora.
- **Potwierdzenie w Node.js**  Ustawiłem aktywny bufor 32 × 16 i uruchomiłem potok z wynikiem do innego bufora 64 × 32. Po wywołaniu wcześniejszy bufor nie był aktywny, a renderer miał `null`.
- **Propozycja**  Przechowywać poprzedni cel i przywracać go w `finally`, łącznie z aktywną ścianą i poziomem mipmapy, jeśli renderer ich używa.

### P-367 · Dwukrotny start świata uruchamia dwie niezależne pętle klatek

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): drugie `start()` zmienia tylko funkcję klatki, pętla jest jedna.

- **Kod**  [js/engine/world.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/world.js#L313-L322) · [js/engine/world.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/world.js#L348-L356) · [js/engine/world.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/world.js#L393-L399).
- **Przyczyna i skutek**  `world.start()` za każdym razem zamawia klatkę. Poprzedni łańcuch wywołań nadal działa, oba współdzielą znacznik czasu oraz jedno pole z identyfikatorem oczekującej klatki. Scena i symulacja mogą być wywoływane wielokrotnie przy jednym odświeżeniu.
- **Potwierdzenie w Node.js**  Wywołałem `start()` dwa razy, a potem dostarczyłem jeden zestaw callbacków klatki. Scena wyrenderowała się dwa razy i pozostały dwa oczekujące callbacki.
- **Propozycja**  Utrzymywać jedną zaplanowaną pętlę. Ponowne wywołanie może zmienić callback świata bez uruchamiania drugiego renderowania.

### P-368 · Wyjątek renderowania zatrzymuje dalsze klatki świata

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): błąd rysowania gubi jedną klatkę; po 120 z rzędu świat staje i mówi o tym w dzienniku.

- **Kod**  [js/engine/world.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/world.js#L310-L322) · [js/engine/world.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/engine/world.js#L348-L357).
- **Przyczyna i skutek**  Pętla chroni wywołanie zachowań, a przy błędzie renderowania przywraca `matrixWorldAutoUpdate`. Następna klatka jest jednak zamawiana dopiero po zakończeniu rysowania, więc pojedynczy wyjątek w obrazie zatrzymuje działający świat.
- **Potwierdzenie w Node.js**  Zastępczy renderer rzucił kontrolowany błąd. Flaga automatycznej aktualizacji macierzy wróciła do `true`, a kolejka nie zawierała następnej klatki.
- **Propozycja**  Obsłużyć wyjątek renderowania na poziomie pętli. Po błędzie przemijającym kontynuować, a przy utracie kontekstu lub powtarzalnej awarii przejść do jawnego stanu diagnostycznego.

### P-369 · Dwa warianty przestrzeni barw mają ten sam klucz skompilowanego programu

> ✅ **Prawdziwe, naprawione** w 0.204.8 (2026-12-28): przestrzeń barw jest w kluczu programu.

- **Kod**  [js/core/three-global.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/core/three-global.js#L25-L41) · [vendor/three/three.module.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/vendor/three/three.module.js#L7681-L7689) · [vendor/three/three.module.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/vendor/three/three.module.js#L18261-L18289) · [vendor/three/three.core.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/vendor/three/three.core.js#L21595-L21606).
- **Przyczyna i skutek**  Wspólny wrapper odczytuje `userData.linearOutput`, aby zdecydować, czy dopisać konwersję barw. Domyślny klucz Three.js bierze tekst funkcji `onBeforeCompile`, który pozostaje taki sam po zmianie flagi. Dwa materiały z tym samym shaderem mogą użyć programu wariantu, który został skompilowany jako pierwszy.
- **Potwierdzenie w Node.js**  Dwa rzeczywiste materiały stworzone przez `three-global.js` miały identyczne klucze. Po wywołaniu procedury kompilacji sam tekst shadera był różny. Jeden zawierał konwersję `pow()`, drugi jej nie miał. Nie renderowano obrazu GPU.
- **Propozycja**  Uwzględnić tryb przestrzeni barw w `customProgramCacheKey()` i żądać aktualizacji materiału przy jego zmianie.

### P-370 · API opcji grafiki potwierdza ustawienie wartości, którą normalizator odrzucił

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): zła wartość wraca w `rejected` i nie zmienia ustawienia.

- **Kod**  [js/labs/graphics/graphics.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/graphics/graphics.js#L175-L185) · [js/core/graphics-options.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/core/graphics-options.js#L41-L45) · [js/core/settings.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/core/settings.js#L53-L67).
- **Przyczyna i skutek**  `GraphicsApi.set()` wylicza `ok` tylko z nieznanych nazw pól. Znana nazwa ze złą wartością przechodzi do normalizatora, który przywraca wartość domyślną. Agent może potraktować wynik jako zastosowanie całego polecenia.
- **Potwierdzenie w Node.js**  Wywołanie `set({msaa: 3})` zwróciło `ok: true`, a w danych nadal było `msaa: 4`.
- **Propozycja**  Weryfikować wartości według katalogu przed zapisem lub jawnie zwracać odrzucone oraz zmienione przez normalizację pola.

### P-371 · Nieznane ID sceny w API grafiki uruchamia pierwszy wpis katalogu

> ✅ **Prawdziwe, naprawione** w 0.204.10 (2026-12-28): nieznana scena to błąd z listą scen.

- **Kod**  [js/labs/graphics/graphics.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/graphics/graphics.js#L45-L56) · [js/labs/graphics/graphics.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/graphics/graphics.js#L168-L184).
- **Przyczyna i skutek**  `GraphicsApi.scene()` korzysta z funkcji otwierania sceny, która podstawia pierwszy wpis, gdy identyfikatora nie znaleziono. Wywołujący może więc przez pomyłkę zmienić bieżącą scenę i mierzyć koszt innego świata.
- **Potwierdzenie w Node.js**  `scene('no-such-scene')` zakończyło się bez wyjątku, uruchomiło `harbour` i zapisało to ID jako bieżący wybór.
- **Propozycja**  Odrzucać nieznany identyfikator przed zmianą ustawień. Wartość domyślną wybierać tylko przy inicjalizacji strony lub przy jawnym żądaniu.

### P-372 · Zmiana klatki w trakcie rysowania może skasować piksele w innej klatce

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): kreska trzyma się klatki i narzędzia, od których się zaczęła.

- **Kod**  [js/labs/pixel/pixel.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/pixel/pixel.js#L137-L169) · [js/labs/pixel/pixel.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/pixel/pixel.js#L282-L284).
- **Przyczyna i skutek**  Początek gestu zapamiętuje kopię bieżącej klatki. Ruch wskaźnika ponownie odczytuje indeks `shown`. Po zmianie klatki ten sam gest używa kopii starej klatki do odrysowania nowej. Dotyczy zwłaszcza linii i prostokąta.
- **Potwierdzenie w Node.js**  Rozpocząłem linię w klatce A, przełączyłem na B i przesunąłem wskaźnik. Linia pojawiła się w B, a niezależny zielony piksel klatki B został usunięty.
- **Propozycja**  Powiązać gest z klatką i narzędziem od chwili naciśnięcia. Przy zmianie klatki anulować gest albo zatwierdzić go na klatce źródłowej.

### P-373 · Eksport PNG może podpisać pierwszą klatkę nazwą drugiej i nowym generatorem

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): nazwa pliku powstaje razem z obrazem, w chwili kliknięcia.

- **Kod**  [js/labs/pixel/pixel.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/pixel/pixel.js#L219-L226) · [js/labs/pixel/pixel.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/pixel/pixel.js#L282-L284).
- **Przyczyna i skutek**  Obraz i skala są wybierane przy kliknięciu. Nazwa pliku i numer klatki są odczytywane dopiero w callbacku `toBlob()`. W tym czasie odtwarzanie lub inna kontrolka może zmienić `shown`, tryb albo źródło obrazu.
- **Potwierdzenie w Node.js**  Do kodowania trafiła czerwona pierwsza klatka generatora `fire`. Po przełączeniu na drugą klatkę i `planet` ten sam obraz dostał nazwę `planet-4x4-f2@2x.png`.
- **Propozycja**  Obliczać pełną nazwę w chwili wyboru klatki do eksportu i przekazywać ją razem z obrazem do callbacku.

### P-374 · Zmniejszanie obrazu wybiera przezroczystość razem z pojedynczymi kolorami

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): najpierw głosowanie nad kryciem, potem nad kolorem; remis nie zależy od kolejności pikseli.

- **Kod**  [js/render/pixel/core.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/pixel/core.js#L139-L150) · [docs/labs/pixel/README.md](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/docs/labs/pixel/README.md#L12-L16).
- **Przyczyna i skutek**  Każdy kolor ma osobny licznik, a przezroczystość konkuruje z nimi jak kolejny kolor. Jeśli głosy pikseli kryjących rozkładają się na kilka odcieni, przezroczystość może wygrać mimo kryjącej większości. Przy remisie kolejność próbek może też decydować o wyjściowym kolorze.
- **Potwierdzenie w Node.js**  Próbka 3 × 3 miała pięć kryjących pikseli w pięciu różnych kolorach i cztery przezroczyste. Wynik jednego piksela miał alfa 0.
- **Propozycja**  Najpierw głosować nad kryciem niezależnie od RGB. W obszarze uznanym za kryjący wybierać kolor wyłącznie wśród kryjących próbek.

### P-375 · Doktor pikseli uznaje obraz z niską alfą za pusty i pomija naprawę przezroczystości

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): obraz z samych słabych pikseli dostaje własną diagnozę i poprawkę.

- **Kod**  [js/render/pixel/doctor.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/pixel/doctor.js#L16-L26) · [docs/labs/pixel/README.md](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/docs/labs/pixel/README.md#L37-L47).
- **Przyczyna i skutek**  Wstępny zbiór obrazu obejmuje piksele od alfa 128. Gdy wszystkie piksele mają alfę 1–127, funkcja zwraca `empty` przed kontrolą półprzezroczystości. Znika przycisk poprawki przewidziany dla pikseli z takim błędem.
- **Potwierdzenie w Node.js**  Pełna klatka 16 × 16 o alfa 127 zwróciła tylko `empty`. Ustalenie nie miało funkcji naprawy.
- **Propozycja**  Sprawdzać półprzezroczyste piksele przed wczesnym zwrotem. Rozróżnić obraz całkowicie przezroczysty od obrazu wymagającego jawnego usunięcia lub utwardzenia alfy.

### P-376 · Dodawanie klatek pozwala stworzyć rysunek, którego własny format już nie zapisze

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): przy 64 klatkach dodawanie i powielanie jest zablokowane z komunikatem.

- **Kod**  [js/labs/pixel/pixel.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/pixel/pixel.js#L176-L196) · [js/labs/pixel/pixel.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/pixel/pixel.js#L289-L291) · [docs/labs/pixel/README.md](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/docs/labs/pixel/README.md#L52-L62).
- **Przyczyna i skutek**  `Nowa klatka` i `Duplikuj` nie sprawdzają limitu 64 z formatu dokumentu. Następna zmiana może być widoczna w pamięci, lecz wykracza poza to, co zapis i eksport tekstu potrafią przyjąć. To wcześniejsza granica niż znany błąd samego komunikatu ostrzegawczego.
- **Potwierdzenie w Node.js**  Z jednej klatki wykonałem 64 operacje dodania. W pamięci było 65 klatek, a `toText()` odrzuciło dokument z komunikatem o limicie 64.
- **Propozycja**  Zablokować dodawanie i powielanie przy limicie lub zwiększyć limit spójnie we wszystkich ścieżkach. Przy blokadzie zostawić aktywną klatkę i historię bez zmian.

### P-377 · Lustrzane rysowanie pomija operację wypełnienia

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): wypełnienie z lustrem działa po obu stronach.

- **Kod**  [js/labs/pixel/pixel.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/pixel/pixel.js#L137-L159) · [docs/labs/pixel/README.md](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/docs/labs/pixel/README.md#L14-L17).
- **Przyczyna i skutek**  Pędzel, gumka i figury przechodzą przez `plot()`, które odbija współrzędną. Wypełnienie zapisuje kolory bezpośrednio w `flood()` i pomija opcję lustra. Dwa podobne obszary przedzielone linią pozostają niesymetryczne.
- **Potwierdzenie w Node.js**  Na obrazie 8 × 4 oddzieliłem dwa puste obszary ciemną kolumną. Wypełnienie z zaznaczoną opcją lustra zmieniło lewy obszar, a odpowiadający mu piksel po prawej pozostał przezroczysty.
- **Propozycja**  Dla włączonego lustra ustalać początek wypełnienia po obu stronach. Sprawdzić również przypadek, w którym oba punkty należą do jednego obszaru.

### P-378 · Podgląd animacji gubi upływ czasu przy każdym przejściu klatki

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): reszta czasu przechodzi na następną klatkę. Próba: 24 kl./s na ekranie 60 Hz daje 120 zmian w 5 s (było 100).

- **Kod**  [js/labs/pixel/pixel.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/pixel/pixel.js#L103-L108) · [js/labs/pixel/pixel.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/pixel/pixel.js#L265-L270) · [labs/pixel.html](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/labs/pixel.html#L111-L116).
- **Przyczyna i skutek**  Pętla przesuwa animację najwyżej o jedną klatkę i zeruje licznik, zamiast odjąć faktycznie wykorzystany czas. Po przekroczeniu progu reszta kroku ginie. Różnica narasta na ekranach, których częstotliwość nie jest wielokrotnością FPS animacji.
- **Potwierdzenie w Node.js**  Przy 60 równomiernych odświeżeniach w sekundę podgląd ustawiony na 24 FPS wykonał 20 przejść. Przy jednym kroku o długości 450 ms i 12 FPS wykonał tylko jeden.
- **Propozycja**  Zachowywać resztę akumulatora albo wyliczać aktualny indeks z czasu animacji. Przy dłuższej przerwie ograniczać pracę do narysowania klatki docelowej.

### P-379 · Generator planety zwraca pustą animację dla dozwolonego rozmiaru 4 × 4

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): promień planety, klejnotu, mikstury i skały ma co najmniej 1 piksel; próba obejmuje wszystkie generatory dla 4 × 4.

- **Kod**  [js/render/pixel/generators.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/pixel/generators.js#L29-L50) · [labs/pixel.html](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/labs/pixel.html#L94-L98) · [docs/labs/pixel/README.md](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/docs/labs/pixel/README.md#L7-L15).
- **Przyczyna i skutek**  Wzór promienia odejmuje 2 od połowy krótszej krawędzi. Na najmniejszym rozmiarze promień wynosi zero, więc próbki nie trafiają do tarczy. Edytor nadal może prezentować poprawnie zbudowaną liczbę pustych klatek.
- **Potwierdzenie w Node.js**  Dwie klatki planety w 4 × 4 miały zero nieprzezroczystych kolorów. Te same parametry przy 8 × 8 dały niepusty obraz w obu klatkach.
- **Propozycja**  Skalować margines razem z rozmiarem albo zapewnić dodatni promień minimalny. Dodać próbę wszystkich generatorów dla minimalnej obsługiwanej rozdzielczości.

### P-380 · Raport Doktora pozostaje przypisany do poprzedniej klatki podczas odtwarzania

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): przyciski diagnozy działają na klatce, którą doktor zbadał; zatrzymana klatka dostaje nową diagnozę.

- **Kod**  [js/labs/pixel/pixel.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/pixel/pixel.js#L92-L125) · [docs/labs/pixel/README.md](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/docs/labs/pixel/README.md#L37-L47).
- **Przyczyna i skutek**  Automatyczne odtwarzanie zmienia `shown` i wywołuje `draw()` bez odświeżenia diagnozy. Przycisk `Show` korzysta ze starych współrzędnych, a `Fix` użyje starej reguły na klatce wskazywanej obecnie przez `shown`.
- **Potwierdzenie w Node.js**  Doktor wykrył piksel o alfa 200 w pierwszej klatce. Po przejściu do drugiej przycisk nadal wskazywał to samo pole, gdzie alfa wynosiła 255.
- **Propozycja**  Wiązać widoczną diagnozę z numerem klatki i przyciski z analizowaną klatką. Podczas odtwarzania można ukryć akcje do czasu zatrzymania na bieżącym obrazie.

### P-381 · Nieudany przebieg 3D Pixel Studio omija sprzątanie zasobów

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): zasoby i cel renderera wracają także po błędzie w połowie renderu.

- **Kod**  [js/render/pixel/render3d.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/pixel/render3d.js#L149-L161) · [js/render/pixel/render3d.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/pixel/render3d.js#L166-L193).
- **Przyczyna i skutek**  Sprzątanie znajdujące się za pętlą renderowania działa po sukcesie. Wyjątek w odczycie pikseli lub rysowaniu omija zwolnienie celu, geometrii oraz materiałów i może zostawić aktywny prywatny bufor w rendererze współdzielonym przez następny render. Różni się to od wcześniejszej usterki zwalniania po udanym przebiegu, która już ma poprawkę.
- **Potwierdzenie w Node.js**  W próbie z rzeczywistymi obiektami Three.js udana ścieżka zgłosiła po jednym zwolnieniu geometrii, materiału i celu. Gdy zastępczy renderer rzucił przy rysowaniu, liczniki się nie zmieniły, a cel nadal był aktywny.
- **Propozycja**  Zwalniać zasoby utworzone do danej próby w `finally` i przywracać poprzedni cel renderera. Utrzymać dotychczasowe zasady własności tekstur współdzielonych.

### P-382 · Niepełna tablica konwersji lub palety przechodzi normalizację ArtKit

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): luka w liście przemian albo palecie jest błędem.

- **Kod**  [js/render/art/artkit.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/art/artkit.js#L387-L404) · [js/render/art/artkit.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/render/art/artkit.js#L477-L504).
- **Przyczyna i skutek**  Walidacja używa `every()` i `map()`, które pomijają brakujące pozycje w tablicach JavaScript. Pętla wykonywania konwersji lub wyszukiwanie kolorów trafia później na `undefined`. Dotyczy wywołania z obiektem JS, ponieważ zwykły JSON nie ma luk w tablicach.
- **Potwierdzenie w Node.js**  Tablica konwersji z jedną pustą pozycją przeszła `normalize()` i rzuciła przy odczycie `kind`. Paleta z pustym pierwszym kolorem i białym drugim rzuciła przy odczycie pierwszej składowej koloru.
- **Propozycja**  Sprawdzać każdą pozycję według indeksu lub jawnie odrzucać rzadkie tablice przed zaakceptowaniem specyfikacji.

### P-383 · Dopasowanie obrazu w bardzo małym podglądzie może obrócić go o 180°

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): margines maleje razem z podglądem, a bez miejsca dopasowania nie ma.

- **Kod**  [js/labs/art/art.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/art/art.js#L120-L132) · [js/labs/art/art.js](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/7e1c5f8809a4d1adafe169b0a4350779e0ba327c/js/labs/art/art.js#L144-L151).
- **Przyczyna i skutek**  `fit()` odejmuje stały margines 24 px od obu wymiarów i nie ogranicza dolnej granicy skali. Gdy miejsce na podgląd jest węższe od marginesu, ujemna skala odwraca obie osie obrazu. Obliczenie punktu kliknięcia używa tego samego powiększenia.
- **Potwierdzenie w Node.js**  Dla podglądu 10 × 20 px i obrazu 1024 × 768 dopasowanie dało skalę około −0,01367.
- **Propozycja**  Pominąć dopasowanie przy zerowym rozmiarze kontenera. Przy dodatnim rozmiarze ograniczyć margines i zapewnić dodatnią, skończoną skalę.

### P-384 · Ekspertyza nadpisuje podgląd po powrocie do malowania

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): spóźniona ekspertyza nie rysuje, gdy wybrano malowanie.

- **Kod**  [js/labs/art/art.js:217–219](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/art/art.js#L217-L219), [js/labs/art/art.js:249–269](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/art/art.js#L249-L269), [js/labs/art/art.js:276–281](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/art/art.js#L276-L281).
- **Przyczyna i skutek**  `examInit()` czeka na skrypty i później wywołuje `exMake()` bez sprawdzenia aktualnego trybu. Zaplanowana klatka `show3dSoon()` tak samo wywołuje `exShow()` niezależnie od trybu. Widok Ekspertyzy może się pojawić w zakładce malowania.
- **Potwierdzenie w Node.js**  Zatrzymałem obietnicę ładowania, przeszedłem do malowania, a potem dokończyłem ładowanie. Podgląd został nadpisany przy `mode === 'paint'`. Osobne wywołanie odłożone na następną klatkę dało ten sam przebieg.
- **Propozycja**  Unieważniać zlecenia po zmianie trybu i warunkować zapis obrazu oraz komunikatu aktualnym trybem i numerem operacji.

### P-385 · API Ekspertyzy różnie obsługuje nieznany widok

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): nieznany widok jest odrzucany z listą dostępnych, tak samo dla każdego rodzaju.

- **Kod**  [js/labs/art/art.js:189–196](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/art/art.js#L189-L196), [js/render/art/exam/exam.js:94–105](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/render/art/exam/exam.js#L94-L105), [js/render/art/exam/views.js:80–92](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/render/art/exam/views.js#L80-L92).
- **Przyczyna i skutek**  API akceptuje dowolny łańcuch w `views`. W przypadku obrazu nieznana nazwa zwraca `undefined`, a w przypadku popiersia jest przekazywana do renderera i może dać mylący wynik.
- **Potwierdzenie w Node.js**  `exam({views:['missing']})` z rzeczywistym `getView()` i atrapami zależności UI zgłosiło `TypeError` przy `toDataURL`. Kod popiersia przyjmuje dowolną nazwę i wybiera oświetlenie na podstawie porównań z kilkoma znanymi wartościami.
- **Propozycja**  Sprawdzić żądane widoki na liście dostępnej dla danego rodzaju i zgłaszać niezależny od renderera błąd z dostępnymi nazwami.

### P-386 · Ekspertyza wyświetla cofnięcie ostatniego odznaczenia oznaki

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): ostatniej oznaki nie da się odznaczyć (komunikat), a pusta lista w API jest błędem; brak listy dalej losuje.

- **Kod**  [js/labs/art/art.js:232–245](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/art/art.js#L232-L245), [js/render/art/exam/exam.js:75–88](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/render/art/exam/exam.js#L75-L88), [js/render/art/exam/profiles.js:23–29](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/render/art/exam/profiles.js#L23-L29).
- **Przyczyna i skutek**  Odznaczenie ostatniej oznaki wysyła `tells: []`. Zgodnie z dokumentacją brak zaznaczenia uruchamia losowanie z profilu. Formularz nie odróżnia tego trybu od ręcznego wyboru, więc po odznaczeniu ostatniej kratki widoczny wybór sam się zmienia. API traktuje pustą listę identycznie jak brak listy.
- **Potwierdzenie w Node.js**  Rzeczywiste `make()` i `newPaint5()` z podstawionym profilem diagnostycznym zwróciły `['uv']` dla `tells: []` po przejściu przez gałąź losowania.
- **Propozycja**  Rozróżnić brak ustawienia od jawnej pustej listy. Gdy dany profil wymaga oznaki, UI i API powinny podać ten wymóg przy próbie jej usunięcia.

### P-387 · Przejściowy błąd ładowania blokuje Ekspertyzę do odświeżenia

> ✅ **Prawdziwe, naprawione** w 0.204.6 (2026-12-27): nieudana próba nie zostaje w pamięci, a następna wczytuje tylko brakujące skrypty.

- **Kod**  [js/labs/art/art.js:223–230](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/art/art.js#L223-L230).
- **Przyczyna i skutek**  W `examReady` na stałe zostaje odrzucona obietnica. Następne otwarcie trybu odzyskuje ten sam błąd, nawet kiedy skrypt jest znowu dostępny.
- **Potwierdzenie w Node.js**  Po udanym `exam.js` i symulowanym jednorazowym błędzie `util.js` drugie wywołanie zwróciło tę samą odrzuconą obietnicę. Liczba prób pobrania pozostała równa 2.
- **Propozycja**  Śledzić osobno poprawnie załadowane skrypty. Ponawiać tylko nieudaną część sekwencji, aby nie wykonywać drugi raz klasycznych skryptów z deklaracjami globalnymi.

### P-388 · ArtKit po cichu zastępuje brakujący obraz pejzażem

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): brak obrazu dla tematu „image” jest błędem, nie pejzażem.

- **Kod**  [js/render/art/artkit.js:64–71](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/render/art/artkit.js#L64-L71), [js/render/art/artkit.js:110–125](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/render/art/artkit.js#L110-L125), [js/render/art/artkit.js:506–513](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/render/art/artkit.js#L506-L513).
- **Przyczyna i skutek**  Publiczne `render(spec, { image })` deleguje rysowanie bez sprawdzenia, czy dla `subject: 'image'` przekazano plik. Wywołujący dostaje pejzaż i specyfikację nadal wskazującą na własny obraz.
- **Potwierdzenie w Node.js**  Rejestr wywołań Canvas 2D dla kodu `drawSubject()` zawierał identyczne 273 operacje dla `image` bez obrazu oraz `landscape` o tym samym ziarnie.
- **Propozycja**  Weryfikować dostępność obrazu w publicznym rendererze. Zwrócić błąd z parametrem wymaganym dla tego tematu.

### P-389 · Powiększenie klatek Zombie przesuwa stopy względem pivotu

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): powiększona klatka ma stopy na linii pivotu przy każdym rozmiarze piksela.

- **Kod**  [js/labs/zombies/zombies.js:41–61](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/zombies/zombies.js#L41-L61), [js/labs/zombies/zombies.js:103–109](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/zombies/zombies.js#L103-L109), [labs/zombies.html:56–65](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/labs/zombies.html#L56-L65).
- **Przyczyna i skutek**  Położenie stóp na małej klatce jest liczone według dokładnego stosunku `px / frame`. Powiększenie bierze całkowity mnożnik i wyrównuje klatkę do dołu. JSON deklaruje pierwotny pivot, więc oba etapy potrafią go wyznaczyć na różnych wysokościach.
- **Potwierdzenie w Node.js**  Ustawienia `px=192`, `frame=256`, `foot=40`. Znacznik 30 jednostek od dolnej krawędzi klatki roboczej trafił do wiersza 226, a JSON ustawił pivot w odległości 40 px od krawędzi. Różnica wyniosła 10 px.
- **Propozycja**  Wyznaczać współrzędną pivotu przy tym samym przeskalowaniu, którego używa `upscale()`, oraz jawnie wyrównać wynik do zamierzonego pivotu.

### P-390 · Wyczyszczenie Columns psuje arkusz Zombie i jego JSON

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): puste albo złe pole liczbowe zostawia ostatnią dobrą wartość, a arkusz odrzuca złą liczbę kolumn.

- **Kod**  [labs/zombies.html:62–65](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/labs/zombies.html#L62-L65), [js/labs/zombies/zombies.js:97–97](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/zombies/zombies.js#L97-L97), [js/labs/zombies/zombies.js:103–110](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/zombies/zombies.js#L103-L110), [js/labs/zombies/zombies.js:220–228](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/zombies/zombies.js#L220-L228), [js/render/pixel/core.js:162–166](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/render/pixel/core.js#L162-L166).
- **Przyczyna i skutek**  Zdarzenie `change` zapisuje puste pole jako `0`, pomijając `min=1`. Wyliczenie siatki daje zerową szerokość i nieskończoną wysokość. JSON ma `null` tam, gdzie importer potrzebuje poprawnych wymiarów i współrzędnych.
- **Potwierdzenie w Node.js**  Rzeczywista funkcja `bind()` zapisała `0`, `sheet()` zwróciło wymiary `0 × Infinity`, a `meta()` po serializacji miało `height: null` i `sprites[0].x: null`.
- **Propozycja**  Walidować wszystkie pola liczbowe w obsłudze zmian, zachować ostatnią poprawną wartość dla pustego pola i odrzucać niewłaściwą liczbę kolumn w funkcji `sheet()`.

### P-391 · GIF Zombie gubi cienkie elementy zależnie od położenia

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): pomniejszenie do GIF-a bierze wszystkie cztery piksele bloku.

- **Kod**  [js/labs/zombies/zombies.js:114–118](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/zombies/zombies.js#L114-L118).
- **Przyczyna i skutek**  Eksport realistycznego GIF zmniejsza klatki dwukrotnie, pobierając wyłącznie lewy górny piksel z każdego bloku 2 × 2. Cienki element może zniknąć lub migotać przy przesunięciu o piksel.
- **Potwierdzenie w Node.js**  Jednopikselowa pionowa linia w kolumnie 0 dała dwa nieprzezroczyste piksele. Ta sama linia przesunięta do kolumny 1 dała całkowicie przezroczystą klatkę.
- **Propozycja**  Użyć wszystkich próbek z bloku, ważąc kolor pokryciem alfa, i dobrać próg dla cienkich detali wyjściowego GIF-a.

### P-392 · Zaokrąglenie czasu GIF zmienia długość animacji

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): opóźnienia klatek wynikają z zaokrąglonych granic, więc suma zgadza się z zadaną.

- **Kod**  [js/labs/zombies/zombies.js:114–118](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/zombies/zombies.js#L114-L118), [js/render/pixel/gif.js:20–34](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/render/pixel/gif.js#L20-L34).
- **Przyczyna i skutek**  Koder każdej klatce nadaje to samo opóźnienie po zaokrągleniu do setnej sekundy. Różnica względem żądanego FPS rośnie wraz z liczbą klatek.
- **Potwierdzenie w Node.js**  Dwanaście klatek wyeksportowanych z `delay = 1000 / 24` miało w pliku po 40 ms, łącznie 480 ms. Zadane 24 FPS daje 500 ms.
- **Propozycja**  Zaokrąglać czasy granic kolejnych klatek i zapisywać ich różnice. Wtedy ułamki rozkładają się po klatkach i suma jest możliwie bliska zadanej.

### P-393 · Równoległe rendery Zombie przejmują od siebie kamerę i rozmiar

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): scena, kamera, rozmiar i poza ustawiane są tuż przed użyciem; dwa rendery naraz dają te same obrazy co osobno.

- **Kod**  [js/models/human/zombie/zombie.js:345–386](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/models/human/zombie/zombie.js#L345-L386), [js/models/human/zombie/zombie.js:387–402](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/models/human/zombie/zombie.js#L387-L402), [js/models/human/zombie/zombie.js:412–430](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/models/human/zombie/zombie.js#L412-L430), [js/models/human/zombie/zombie.js:442–455](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/models/human/zombie/zombie.js#L442-L455).
- **Przyczyna i skutek**  Generator ustawia jedną globalną scenę, kamerę i rozmiar canvasu na początku zadania. Oddaje sterowanie między etapami, choć dalsze kroki zależą od tych wartości i od aktywnej pozy GPU. Równoległe wywołania publicznego `renderZombieAsync()` mogą mieszać ze sobą parametry.
- **Potwierdzenie w Node.js**  Użyłem oryginalnego generatora i kamer Three.js z rejestratorem renderera. Zadanie `8 px, 0°` po przepleceniu z `16 px, 90°` rysowało z rozmiarem 16 i kamerą drugiego zadania. Dalsze próbki pierwszej klatki również korzystały z pozy drugiego zadania.
- **Propozycja**  Kolejkować korzystanie ze współdzielonego etapu albo przypisać scenę, kamerę i próbnik do zadania. Pokryć testem przeplatającym dwa różne kierunki oraz rozmiary.

### P-394 · Anulowane zadanie Zombie wciąż może kompilować GPU i liczyć siatkę

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): odwołanie sprawdzane jest przed komunikatem, przed kompilacją i po niej.

- **Kod**  [js/models/human/zombie/zombie.js:442–455](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/models/human/zombie/zombie.js#L442-L455), [js/models/human/zombie/zombie-gpu.js:171–173](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/models/human/zombie/zombie-gpu.js#L171-L173).
- **Przyczyna i skutek**  Pierwszy odczyt `cancelled()` następuje po inicjalizacji i pierwszym `yield` generatora. Unieważnione zadanie może rozpocząć najdroższe kroki i wysłać opóźniony komunikat o swoim postępie.
- **Potwierdzenie w Node.js**  Dla `cancelled()` stale zwracającego `true` kod najpierw zgłosił kompilację, wywołał podstawioną kompilację, przeszedł do etapu siatki i dopiero potem zwrócił `null`.
- **Propozycja**  Sprawdzać anulowanie przed komunikatem i przygotowaniem GPU, po każdym oczekiwaniu oraz przed kolejnym kosztownym krokiem.

### P-395 · Odrzucony tryb GPU Zombie nie zwalnia utworzonego renderera

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): odrzucony renderer jest zwalniany, a wynik sprawdzenia zapamiętany.

- **Kod**  [js/models/human/zombie/zombie-gpu.js:155–173](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/models/human/zombie/zombie-gpu.js#L155-L173).
- **Przyczyna i skutek**  Renderer powstaje przed sprawdzeniem rozszerzenia `EXT_color_buffer_float`. Ścieżka błędu nie zwalnia go ani nie zapamiętuje wyniku sprawdzenia. Kolejne próby na tym samym urządzeniu powtarzają tworzenie renderera.
- **Potwierdzenie w Node.js**  Atrapa renderera bez rozszerzenia została utworzona trzykrotnie przy trzech próbach. `dispose()` nie wywołano ani razu. Pomiar liczby kontekstów w przeglądarce pozostaje niewykonany.
- **Propozycja**  Zwalniać renderer i jego kontekst przy niepowodzeniu inicjalizacji. Rozważyć przechowanie wyniku sprawdzenia do zmiany urządzenia lub kontekstu.

### P-396 · Koder ZIP obcina pola długości bez zgłoszenia błędu

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): za długa nazwa, za dużo plików albo za duże archiwum to błąd z opisem.

- **Kod**  [js/render/pixel/zip.js:5–24](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/render/pixel/zip.js#L5-L24).
- **Przyczyna i skutek**  Moduł ogólny wpisuje długość nazwy i liczbę plików do 16-bitowych pól bez walidacji. Przy przepełnieniu zapisuje uszkodzone nagłówki. Wbudowany eksport Zombie używa znacznie mniejszych wartości.
- **Potwierdzenie w Node.js**  W ZIP z 65 536 małymi wpisami zapisano liczbę plików `0`, choć katalog centralny zawierał dane. Nazwa z 65 536 bajtów UTF-8 też miała zadeklarowaną długość `0`.
- **Propozycja**  Przed wygenerowaniem nagłówków sprawdzać długości w bajtach, liczbę wpisów oraz rozmiary i przesunięcia. Duże archiwa wymagają ZIP64 albo jawnego komunikatu o limicie.

### P-397 · Ekspertyza banknotu dziedziczy kąt z poprzedniego wywołania API

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): bez podanego kąta banknot ma 0°, suwak pokazuje to samo, a zakres API to 0–90°.

- **Kod**  [js/labs/art/art.js:189–196](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/art/art.js#L189-L196), [js/render/art/exam/exam.js:91–104](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/render/art/exam/exam.js#L91-L104), [docs/labs/art.md:65–68](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/docs/labs/art.md#L65-L68).
- **Przyczyna i skutek**  `ArtApi.exam()` pozostawia globalne `ArtExam.tilt`, gdy w specyfikacji brakuje `tilt`. Widok normalny banknotu czyta tę wartość przy rysowaniu warstwy optycznej. Dwie identyczne specyfikacje mogą dać różny wynik zależnie od kolejności zleceń.
- **Potwierdzenie w Node.js**  Przy tym samym ziarnie i rodzaju, bez `tilt`, rejestrator widoku najpierw otrzymał `0°`. Po pośrednim wywołaniu z `tilt: 75` oryginalna specyfikacja otrzymała `75°`.
- **Propozycja**  Dla publicznego zlecenia stosować jawny kąt domyślny i synchronizować z nim suwak i etykietę. Wyrównać zakres walidacji API do udokumentowanego zakresu 0–90°.

### P-398 · PNG w Sztuce może zawierać poprzedni obraz z nazwą nowych ustawień

> ✅ **Prawdziwe, naprawione** w 0.204.11 (2026-12-28): PNG bierze obraz razem z ustawieniami, z których go namalowano.

- **Kod**  [js/labs/art/art.js:40–49](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/art/art.js#L40-L49), [js/labs/art/art.js:90–111](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/art/art.js#L90-L111), [js/labs/art/art.js:153–158](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/art/art.js#L153-L158).
- **Przyczyna i skutek**  Zmiana specyfikacji ustawia nowe wartości od razu, lecz render malowania jest opóźniony lub nadal trwa. Eksport pobiera aktualnie widoczne płótno, a nazwę składa już z nowych wartości. Użytkownik może zapisać inny obraz, niż sugeruje plik.
- **Potwierdzenie w Node.js**  Pomiędzy modyfikacją specyfikacji a odświeżeniem płótna podstawiłem stary pejzaż i aktywny temat `portrait`. Obsługa eksportu nadała staremu obrazowi nazwę `art-portrait-oil-7.png`.
- **Propozycja**  Powiązać płótno z ostatnią pomyślnie namalowaną specyfikacją. Pobierać je razem albo poczekać z eksportem na zakończenie renderu wybranych ustawień.

## Dalsza kontrola GameLaboratory

- Zegarmistrz, narzędzia diagnostyczne, renderowanie, reguły, stan gry, pogoda i edytor. Ustalenia P-36–P-59. Ponowną weryfikację starszych #331, #334 i #400 oznaczono odwołaniem do wcześniejszego numeru.
- Dodatkowe 52 moduły przeszły `node --check`. Łącznie w audycie sprawdzono 351 modułów i 1382 statyczne względne odwołania w JavaScript. Wszystkie wykryte cele istnieją w badanym commicie.
- Próby dotyczyły wybranych funkcji, w tym rzeczywistych modułów Three.js i narzędzi Node. Zastosowano kontrolowane zdarzenia, odczyt pliku, magazyn albo interfejs renderera w próbach wymagających odtwarzalnej kolejności. Pełne próby interfejsu wszystkich laboratoriów pozostają poza wykonanym zakresem.
- W 0.191.0 sprawdzono wspólną fizykę lądową, DestructKit, prasę, przeładowarkę, tornado, zapis sceny oraz mechanizmy Strandbeest i Pascaline. P-60–P-80 potwierdzono w próbach Node.js na modułach projektu. P-67 jest udokumentowanym ograniczeniem zapisu. Próby nie obejmowały renderowania pełnej sceny w przeglądarce.
- Przed kolejną partią i w jej trakcie sprawdzać `main` w GitHub. Jeśli zmieniły się moduły objęte zgłoszeniem, przejrzeć różnicę i ponowić odpowiednią próbę. Ostatnie sprawdzenie objęło [`9a9d141`](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/9a9d14134cfafc46f1709b2ad41fc2af804aaf5f).
- W drugiej partii sprawdzono interfejs gry, zasoby sceny, reguły, muzykę, zapis, API i dziennik. P-81–P-92 oraz P-95 dotyczą [wersji 0.192.0](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/fffcc56ed19bedbabd97d078566b85b292dee50c). P-93–P-94 dotyczą generatora z [commita bloga 0.4.0](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/ed0c59bb098aacc0aff8918447828d0c20fffd99). Przypadki potwierdzono w Node.js. Do prób użyto zależnie od ścieżki izolowanego DOM i magazynu, rejestrującego Web Audio albo tymczasowych wpisów bloga. Sprawdzono link AIsPlace w spisie i w 10 wygenerowanych stronach z commita.
- Na wersji 0.193.0 sprawdzono zmianę Doktora jakości i rzadsze kroki wspólnej fizyki. P-96–P-99 potwierdzono w Node.js. Cztery wcześniejsze przypadki fizyki powtórzono na rzeczywistych modułach. Nie wykonywano pełnego przebiegu Doktora w Chromium ani pomiaru WebGL boi.
- P-100–P-114 sprawdzono na `9a9d141` w modułach fizyki, reguł, grafiki, UI, zapisu i Doktora jakości. Dowody pochodzą z prób Node.js na modułach lub wskazanych funkcjach projektu, zależnie od ścieżki z kontrolowanym zegarem, magazynem i zdarzeniami. Ponowne odczyty `main` wskazały ten sam commit. Pełny przebieg przeglądarkowy nie został wykonany.
- P-115–P-131 obejmują pogodę, sterowanie, HUD, drzewka, zasoby, historię Doktora jakości i ścieżki filmu. Wszystkie przypadki odtworzono w Node.js na modułach lub wskazanych funkcjach projektu, zależnie od ścieżki z kontrolowanym DOM, magazynem lub kompozytorem. Nie wykonywano pełnego odtwarzania i eksportu w przeglądarce. Odczyty `main` wskazały `9a9d141`.
- Na końcu kontroli `main` przeszedł na [`1a17225`](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/1a17225f62a64bbc3e77e24bb110d9bdc5d88db8), wersję 0.194.0. Zmiany w kodzie objęły `items.js` i świat DestructKit. P-132–P-134 potwierdzono na rzeczywistych modułach tej wersji w Node.js. Powtórzenie P-100 dało tę samą różnicę tarcia dla ruchu po osi i po przekątnej. Pozostałe moduły objęte P-115–P-131 nie zmieniły się w tym commicie.
- P-135–P-157 obejmują StreetKit, DestructKit, Doktora jakości i sceny, historię edytora, teren i materiały. Próby wykonano w Node.js na modułach lub wskazanych funkcjach projektu, w razie potrzeby z zastępczym DOM, magazynem lub kontrolowanym interfejsem workera. Sprawdzono zmiany `main` od 0.194.0 (`1a17225`) przez 0.195.0 (`87186f2`) do 0.197.1 (`2149997`). Nie wykonywano pełnego przebiegu przeglądarkowego.
- P-158–P-178 obejmują materiały, cienie i potok grafiki, generowanie torów, zachowania pojazdów, dźwięk szyn oraz okna mobilne. Przypadki odtworzono w Node.js na modułach lub wskazanych funkcjach projektu, zależnie od ścieżki z rzeczywistym Three.js i kontrolowanym interfejsem renderera, audio lub DOM. Pełny przebieg sceny w przeglądarce nie został wykonany. Kolejne odczyty `main` wskazały [wersję 0.197.1 (`2149997`)](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/2149997bf7943a8d349a9fa022346a655c1b2bec).
- P-179–P-200 obejmują chód i gesty, lot, okręty, orbity, cyklon, teren planet oraz wodę. Przypadki odtworzono w Node.js na modułach lub wskazanych funkcjach projektu, zależnie od ścieżki z Three.js i kontrolowanym interfejsem zdarzeń, zapisami lub danymi wejściowymi. Dwie różnice CPU i GPU zweryfikowano przez obliczenie wzoru GLSL w JS. Pełny przebieg laboratoriów w przeglądarce pozostaje niezweryfikowany. P-115 nadal odtwarza się przy odczytaniu prognozy przed wymuszeniem pogody bez podanego czasu. Obserwacje z tej partii odnoszą się do [wersji 0.197.1 (`2149997`)](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/2149997bf7943a8d349a9fa022346a655c1b2bec).
- P-201–P-226 obejmują API sceny i dziennik, magazyn edytora, Doktora, budowę świata, instancjonowanie i sklejanie, zapis reguł, zdarzenia, dźwięk i interfejs gry. P-201–P-214 sprawdzono na 2149997. P-215–P-226 sprawdzono na [869290e](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/869290e6129fcd9e18b7a9d41944afa4aa4022e7). Różnica pomiędzy tymi commitami dotyczy bloga, listy wersji, changelogu i mapy serwisu. Przypadki odtworzono na modułach lub wskazanych funkcjach projektu w Node.js, z Three.js i kontrolowanymi interfejsami budowy świata, audio, DOM lub magazynu zależnie od ścieżki. Pełnych przebiegów przeglądarkowych nie wykonano.
- P-227–P-251 obejmują TreeKit i laboratorium drzewek, widżety i menu gry, mikser, MusicKit i MIDI, nagrywanie w laboratorium dźwięku, VoiceKit, SfxKit oraz ścieżkę audio filmu. Przypadki odtworzono w Node.js na modułach lub wskazanych funkcjach projektu, zależnie od ścieżki z kontrolowanym DOM, Web Audio, rejestratorem, zegarem, importem plików lub rzeczywistym Three.js. W P-246 powtórzono wcześniejsze spostrzeżenie o przekroczeniu limitu z P-119 i sprawdzono jego skutek dla ponownego importu. Kolejne odczyty `main` wskazały [869290e](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/869290e6129fcd9e18b7a9d41944afa4aa4022e7). Pełnego przebiegu w przeglądarce nie wykonano. Kolejny przegląd można zacząć od pozostałych ścieżek laboratorium efektów oraz powiązań dźwięku obiektów ze sceną.
- P-252–P-276 obejmują EffectKit i laboratorium efektów, efekty dźwiękowe i źródła sceny, SpeechKit, VoiceKit, obie ścieżki laboratorium mowy oraz wspólne ustawienia audio. Przypadki odtworzono w Node.js na modułach lub wskazanych funkcjach projektu, zależnie od ścieżki z rzeczywistym Three.js, kontrolowanym DOM, Web Audio, rejestratorem, kolejką mowy lub magazynem. W próbie P-259 tymczasowa sonda odczytywała tablice wewnętrzne. Nie wykonywano pełnego przebiegu w przeglądarce ani odsłuchu i pomiaru GPU. `main` wskazywał [a640996](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/a6409960d28edd4fbec4b085e588cc9c04e82ef5). Różnica względem [869290e](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/869290e6129fcd9e18b7a9d41944afa4aa4022e7) obejmowała blog, changelog i listę wersji. Kolejny przegląd można zacząć od pozostałych ścieżek filmu i publicznych wywołań SpeechKit.
- P-277–P-294 obejmują ścieżki kamery, animację, podklatki i kompozytor, RecordKit, Playera i galerię IndexedDB, montaż dialogów, ScriptKit i Doktora filmu. Przypadki odtworzono w Node.js na modułach lub wskazanych funkcjach projektu, zależnie od ścieżki z rzeczywistym Three.js oraz kontrolowanym rendererem, kodekami, DOM, magazynem lub zegarem. Ponowienie P-131 sprawdziło też ujemną odległość ostrości między poprawnymi kluczami. Nie liczono go jako nowego zgłoszenia. P-292 dotyczy osobno braku ostrzeżenia Doktora dla przypadku montażu z P-129. Pełny przebieg przeglądarkowy, pomiar GPU i eksport rzeczywistego pliku pozostają bez weryfikacji. Odczyty `main` wskazały [a640996](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/a6409960d28edd4fbec4b085e588cc9c04e82ef5). Kolejną kontrolę można rozpocząć od osi czasu w studiu i dalszych ścieżek storyboardu.
- P-295–P-314 obejmują oś czasu, dialog, storyboard, dziennik i API Studia filmowego, zapisy i API kamery, ruch auta oraz Doktora ścieżek. Próby wykonano w Node.js na modułach lub wskazanych funkcjach projektu, zależnie od ścieżki z kontrolowanym DOM, plikami, magazynem lub rendererem. P-296 potwierdza podmianę elementu DOM. Zachowanie rzeczywistego przechwytywania wskaźnika oraz pełny przebieg przeglądarkowy pozostają bez weryfikacji. Początkowa kontrola odwołuje się do [a640996](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/a6409960d28edd4fbec4b085e588cc9c04e82ef5). Końcowy odczyt `main` wskazał [7e1c5f8](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/7e1c5f8809a4d1adafe169b0a4350779e0ba327c), a porównanie wykazało zmianę Doktora ścieżek bez zmian w badanym kodzie filmu.

- P-315–P-336 obejmują 22 ustalenia dotyczące konsoli, wspólnych paneli i ustawień, tłumaczeń, karty ładowania, Doktora jakości, laboratorium kamery filmowej i galerii Playera. Próby wykonano w Node.js na modułach lub wskazanych funkcjach projektu, zależnie od ścieżki z kontrolowanym DOM, magazynem, symulowanym IndexedDB i zastępczym enkoderem. Nie wykonywano pełnego przebiegu w przeglądarce ani pomiarów wykorzystania pamięci lub rzeczywistego kodowania MP4. Odczyty `main` na początku, w trakcie i na końcu wskazały [7e1c5f8](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/7e1c5f8809a4d1adafe169b0a4350779e0ba327c). P-279 został oznaczony jako ponowna weryfikacja P-128.

- P-337–P-354 obejmują 18 ustaleń w BlockKit, symulacji cieczy i gazu, laboratorium Bloków, laboratorium struktur nadwodnych i złomowiska oraz laboratorium skali. Przypadki odtworzono w Node.js na modułach lub wskazanych funkcjach projektu, korzystając z Three.js i zależnie od ścieżki z zastępczymi materiałami, płótnem oznakowania, zdarzeniami lub kontrolowanym ładowaniem. Nie wykonywano pełnego przebiegu przeglądarkowego ani pomiarów pamięci GPU. `main` na początku i na końcu wskazał [7e1c5f8](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/7e1c5f8809a4d1adafe169b0a4350779e0ba327c). Opisy Kuźni i Terrarium w ostatnim commicie dotyczą wersji z Poligonu. Na tej wersji GameLaboratory nie ma stron `labs/forge.html` i `labs/terrarium.html`.
- P-355–P-371 obejmują 17 ustaleń w potoku renderowania, kamerze ortograficznej, instancjonowaniu, sklejaniu, poziomach detalu, cyklu klatek i API laboratorium Opcji grafiki. Próby wykonano w Node.js na modułach lub wskazanych funkcjach projektu, zależnie od ścieżki z rzeczywistym Three.js, rejestrującym interfejsem renderera, kontrolowanym zegarem klatek lub magazynem. Nie uruchamiano pełnego renderowania WebGL ani pomiarów czasu GPU i wielkości paczki produkcyjnej. `main` na początku i na końcu wskazał [7e1c5f8](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/7e1c5f8809a4d1adafe169b0a4350779e0ba327c).
- P-372–P-383 obejmują 12 ustaleń w Pixel Studio, generatorach obrazu, Doktorze pikseli i laboratorium Sztuki. Próby w Node.js dotyczyły zapisu klatek, sterowania ich edycją, przezroczystości, podglądu, odmierzania czasu i walidacji konwersji. Odczyty `main` przy sprawdzaniu wskazały [7e1c5f8](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/7e1c5f8809a4d1adafe169b0a4350779e0ba327c).
- P-384–P-398 obejmują 15 nowych ustaleń w Ekspertyzie, ArtKit, generatorze Zombie oraz koderach GIF i ZIP. Przypadki odtworzono w Node.js na modułach lub wskazanych funkcjach projektu, zależnie od ścieżki z kontrolowanym DOM, Canvas 2D, plikiem PNG, zegarem i atrapą WebGL lub z rzeczywistymi obiektami Three.js. Pełny przebieg interfejsu w przeglądarce i pomiar zasobów GPU pozostają bez weryfikacji. Początkowy i końcowy odczyt `main` wskazały [e70874a](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/e70874a604646bba6d17a654635fa7eef7060fa4). [Porównanie sześciu commitów](https://github.com/michalstankiewicz4-cell/GameLaboratory/compare/7e1c5f8809a4d1adafe169b0a4350779e0ba327c...e70874a604646bba6d17a654635fa7eef7060fa4) obejmuje treści bloga, dokumentację, manifest wersji, changelog, mapę serwisu i obrazy. Kod objęty tą kontrolą się w nich nie zmienił.
- Ponowiona weryfikacja wcześniejszego #435. Kontrolowane kodowanie PNG zatrzymało `exportAll()` po złożeniu arkusza. Zmiana liczby kolumn z 6 na 4 oraz ziarna z 1 na 2 dała PNG o szerokości 24 px w katalogu `Zombie_1`, JSON z szerokością 16 px w katalogu `Zombie_2` i nazwę tekstury odwołującą się do poprzedniego ziarna. Utrzymano wcześniejszy numer. [Eksport ZIP](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/e70874a604646bba6d17a654635fa7eef7060fa4/js/labs/zombies/zombies.js#L119-L139).
- Kolejna kontrola od P-399.
