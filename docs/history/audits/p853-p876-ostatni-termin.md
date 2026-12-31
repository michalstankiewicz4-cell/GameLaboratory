# Audyt pokazu „Ostatni Termin (18+)” · P-853–P-876

Pokaz w katalogu `pokazy/szkola/`, wersja gry **0.5.0**. [Kod źródłowy badanego pokazu](https://github.com/michalstankiewicz4-cell/GameLaboratory/tree/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola), [strona pokazu](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/szkola/).

## Stan napraw

Zgłoszenia sprawdza i naprawia Claude. Wynik jest pod nagłówkiem zgłoszenia: ✅ prawdziwe i naprawione, ❌ nieprawdziwe (z powodem), ⏸ do decyzji właściciela.

- 2026-12-30 (0.8.1): 24 z 24 naprawione. Odpowiedzi pod zgłoszeniami dopisane 2026-12-31.

### P-853 · Pokaz „Ostatni Termin (18+)” · Początek dnia nie zgłasza utraty zapisu po wyczerpaniu miejsca

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): zapis zwraca, co się udało, a przy braku miejsca gracz dostaje komunikat.

- **Kod**  [stan.js:6–10](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/stan.js#L6-L10) i [gra.js:133–134](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L133-L134)
- **Przyczyna i skutek**  Zapis kolejno pomija gruz i pozostałe zniszczenia. Wyniku ostatniej próby nikt nie sprawdza, więc gracz nie wie, że przeglądarka mogła zachować wyłącznie poprzedni dzień.
- **Potwierdzenie**  Symulacja trzech odrzuconych zapisów zakończyła się bez błędu i bez statusu. Ostatni zapis nie doszedł do skutku.
- **Propozycja**  Zwracać informację, czy zapis został wykonany i które dane pominięto. Wyświetlić ostateczny brak zapisu przy przejściu dnia.

### P-854 · Pokaz „Ostatni Termin (18+)” · Uszkodzona lista znanych osób przerywa kontynuację gry

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): obie listy są przy wczytaniu zamieniane na tablice, więc zły zapis nie przerywa startu.

- **Kod**  [stan.js:10–11](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/stan.js#L10-L11) i [gra.js:135](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L135) i [gra.js:165](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L165)
- **Przyczyna i skutek**  Ekran startowy uznaje plik za dostępny bez sprawdzania list `znane` i `jawne`. Wczytanie próbuje iterować po każdej niepustej wartości.
- **Potwierdzenie**  Rekord z obiektem w polu `swiat.znane` przeszedł `saved()`, a `wczytaj()` zakończyło się błędem o braku możliwości iteracji.
- **Propozycja**  Normalizować oba pola do tablic identyfikatorów przed zmianą stanu gry.

### P-855 · Pokaz „Ostatni Termin (18+)” · Odcisk budynku pozwala przenieść szkodę na inny mebel

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): odcisk planu liczy się z pełnych nazw mebli, a nie z ich długości.

- **Kod**  [szkody.js:10–15](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/szkody.js#L10-L15) i [szkody.js:27–34](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/szkody.js#L27-L34)
- **Przyczyna i skutek**  Odcisk zapisuje położenie i długość identyfikatora rodzaju mebla. Podmiana przedmiotu w tym samym miejscu na inny o nazwie tej samej długości pozostawia zgodność zapisu.
- **Potwierdzenie**  Zastąpiono testowy mebel `szafa` typem `stole` o innej nazwie i tej samej długości, bez zmiany współrzędnych. Identyczny odcisk pozwolił przypisać rozbicie nowemu typowi.
- **Propozycja**  Włączać w odcisk pełny typ oraz stabilny identyfikator części planu. Albo wiązać zapis szkody z konkretnym meblem.

### P-856 · Pokaz „Ostatni Termin (18+)” · Aparat może zaliczyć osobę uciętą przez bliską płaszczyznę kamery

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): aparat odrzuca też osoby przed bliską płaszczyzną kamery.

- **Kod**  [aparat.js:19–24](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/aparat.js#L19-L24)
- **Przyczyna i skutek**  Kod odrzuca znormalizowane z większe od 1, ale pomija dolną granicę −1. Postać poza zakresem rysowania może dostać podpis, jeżeli jej punkt trafia w prostokąt kadru.
- **Potwierdzenie**  W próbie z PerspectiveCamera i bliską płaszczyzną 0,4 m do listy dostała się osoba 0,05 m przed kamerą. To próba funkcji kadru, której kamera miała parametry diagnostyczne.
- **Propozycja**  Sprawdzać pełny zakres głębokości projekcji oraz widoczność punktu przed kamerą.

### P-857 · Pokaz „Ostatni Termin (18+)” · Zlecone zdjęcie powstaje po schowaniu aparatu

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): schowanie aparatu kasuje zlecone zdjęcie.

- **Kod**  [aparat.js:14–25](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/aparat.js#L14-L25)
- **Przyczyna i skutek**  Żądanie następnego zdjęcia zapisuje się we fladze, której schowanie aparatu nie kasuje. Najbliższa narysowana klatka może pochodzić ze zwykłego widoku.
- **Potwierdzenie**  Po `pstryk()` i `wylacz()` bez renderowania pomiędzy nimi `poKlatce()` nadal zapisało zdjęcie i zdarzenie fotografowania.
- **Propozycja**  Kasować oczekujące zdjęcie przy schowaniu aparatu i ponownie sprawdzać jego aktywność przed odczytem płótna.

### P-858 · Pokaz „Ostatni Termin (18+)” · Trasa sprowadza postać do wnętrza przeszkody po znalezieniu wolnego celu

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): trasa kończy się na wolnej kratce; ostatni krok do siedzenia w meblu zostaje, gdy wolne miejsce jest bliżej niż 0,95 m.

- **Kod**  [plan.js:104–108](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/plan.js#L104-L108) i [plan.js:125–137](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/plan.js#L125-L137) i [ludnosc.js:46–56](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/ludnosc.js#L46-L56)
- **Przyczyna i skutek**  Nawigacja zamienia niedostępny cel na najbliższą wolną komórkę, ale dopisuje pierwotny cel jako ostatni punkt drogi. Postać próbuje przejść końcowy odcinek w stronę przeszkody.
- **Potwierdzenie**  Cel [5,20] znajdował się w przeszkodzie. A* zakończyło się przy [5,125; 18,875], po czym wynik dodał zablokowany punkt [5,20].
- **Propozycja**  Jeśli cel został przesunięty, zakończyć trasę w wybranej wolnej komórce i zwrócić rzeczywiste miejsce dotarcia.

### P-859 · Pokaz „Ostatni Termin (18+)” · Test wolnego miejsca przepuszcza punkty poza planszą

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): punkt poza planszą nie jest wolnym miejscem.

- **Kod**  [plan.js:94–96](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/plan.js#L94-L96) i [plan.js:135–137](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/plan.js#L135-L137)
- **Przyczyna i skutek**  Indeksy są przeliczane bez sprawdzenia osobnych granic X i Z. Brak komórki daje `undefined`, które przechodzi test różności z 1. Na skraju płaski indeks może też wskazać inny wiersz.
- **Potwierdzenie**  `isFree(0, 10000, 10000)` zwróciło `true`, mimo że punkt leży daleko za obszarem siatki.
- **Propozycja**  Sprawdzać obie granice przed odczytem i stosować tę samą decyzję w pozostałych zapytaniach siatki.

### P-860 · Pokaz „Ostatni Termin (18+)” · Powtórne wczytanie szkody drugi raz osłabia tę samą cegłę

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): wytrzymałość cegły ustawia się wprost z zapisu, więc drugie wczytanie niczego nie dodaje.

- **Kod**  [szkody.js:22–23](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/szkody.js#L22-L23) i [szkody.js:38–41](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/szkody.js#L38-L41) i [zniszczenia.js:87](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/zniszczenia.js#L87)
- **Przyczyna i skutek**  Stan zachowuje ubytek HP od pełnej cegły. Odczyt odejmuje go od bieżącego HP, również gdy wczytuje się ten sam rekord ponownie.
- **Potwierdzenie**  Pełna cegła miała 4 HP. Dwukrotne odtworzenie rekordu z ubytkiem 1 pozostawiło 2 HP.
- **Propozycja**  Odtwarzać wartość z pełnej wytrzymałości części lub nakładać stan wyłącznie na świeży i zweryfikowany budynek.

### P-861 · Pokaz „Ostatni Termin (18+)” · Bezpośredni zapis szkód przyjmuje współrzędne mebla z lukami

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): tablice z lukami są odrzucane.

- **Kod**  [szkody.js:25–27](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/szkody.js#L25-L27) i [szkody.js:34–39](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/szkody.js#L34-L39)
- **Przyczyna i skutek**  Sprawdzenie `every` nie odwiedza brakujących pozycji tablicy JavaScript. Odtworzenie macierzy używa ich jak kompletnych liczb. Przypadek dotyczy przekazania obiektu do API, ponieważ JSON zapisuje luki inaczej.
- **Potwierdzenie**  Do `wczytaj()` podano tablicę położenia i obrotu z jednym rzeczywistym elementem. Macierz mebla zawierała NaN.
- **Propozycja**  Walidować wszystkie indeksy tablicy przed zapisaniem macierzy lub pozycji.

### P-862 · Pokaz „Ostatni Termin (18+)” · Wycieranie przy bocznej granicy siatki usuwa wodę z przeciwnego brzegu

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): mop nie wychodzi poza boczną granicę siatki.

- **Kod**  [woda.js:28–33](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/woda.js#L28-L33)
- **Przyczyna i skutek**  Wycieranie i zwilżanie sprawdzają zakres dopiero po spłaszczeniu indeksu. Ujemna kolumna może wskazać koniec poprzedniego wiersza.
- **Potwierdzenie**  W kontrolowanej siatce ustawiono wodę wyłącznie przy prawej krawędzi. Wycieranie lewej krawędzi odjęło część wody z prawej.
- **Propozycja**  Sprawdzać kolumnę i wiersz oddzielnie, tak jak robi to odczyt `at()`.

### P-863 · Pokaz „Ostatni Termin (18+)” · Lokalizator kałuży nie widzi małej kałuży między próbkami

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): szukanie kałuży sprawdza każdą kratkę.

- **Kod**  [woda.js:30–34](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/woda.js#L30-L34)
- **Przyczyna i skutek**  Wyszukiwanie najgłębszego miejsca sprawdza co piątą komórkę płaskiej tablicy. Woda może przekraczać próg zgłoszenia i nadal nie znaleźć się w żadnej z próbek.
- **Potwierdzenie**  W aktywnej warstwie ustawiono wysokość 2 cm w komórce o indeksie 6. `where()` zwróciło `null`.
- **Propozycja**  Śledzić zmienione komórki lub ich kafle i szukać maksimum w tym zbiorze.

### P-864 · Pokaz „Ostatni Termin (18+)” · Końcowe odliczanie ewakuacji nie zaczyna się od nowa po przerwaniu warunków zbiórki

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): przerwane odliczanie zbiórki zaczyna się od nowa.

- **Kod**  [alarm.js:8–10](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/alarm.js#L8-L10)
- **Przyczyna i skutek**  Gdy znów pojawi się przeszkoda do odwołania alarmu, funkcja wychodzi bez wyczyszczenia czasu rozpoczęcia końcowego odliczania. Czas niespełnienia warunków nadal zalicza się do odliczania.
- **Potwierdzenie**  Ustawiono początek odliczania, przerwano je na 5 sekund i przywrócono warunki na 7 sekund. Alarm został odwołany po 7 sekundach od powrotu warunków, choć końcowy odcinek ma trwać 12 sekund.
- **Propozycja**  Zerować czas końcowego odliczania przy przerwaniu warunków albo prowadzić osobny licznik nieprzerwanego oczekiwania.

### P-865 · Pokaz „Ostatni Termin (18+)” · Ręczne przewinięcie uznaje limit obliczeń za dotarcie do wskazanej godziny

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): przewijanie liczy limit kroków z odległości do celu i zwraca, czy dotarło.

- **Kod**  [gra.js:138–142](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L138-L142) i [gra.js:182–185](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L182-L185)
- **Przyczyna i skutek**  Osiągnięcie limitu 14 tys. kroków i dotarcie do zadanej godziny mają ten sam wynik. Publiczne `skok()` nie przekazuje informacji o zatrzymaniu przed celem.
- **Potwierdzenie**  Próba funkcji przewijania od 08:00 do 17:00 zwróciła zakończenie około 10:20, mimo że symulowany zegar prawidłowo zwiększał się w każdym kroku.
- **Propozycja**  Rozdzielić wyniki dotarcia, przerwania i limitu. Dla długiego przewinięcia zachować postęp między porcjami lub jawnie zgłosić godzinę zatrzymania.

### P-866 · Pokaz „Ostatni Termin (18+)” · Menu pauzy zatrzymuje zegar, lecz pozostała fizyka nadal wykonuje kroki

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): pauza zatrzymuje też wodę, drzwi, odłamki i lecące rzeczy.

- **Kod**  [gra.js:182–189](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L182-L189) i [gra.js:191–193](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L191-L193) i [telefon.js:12–14](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/telefon.js#L12-L14)
- **Przyczyna i skutek**  Menu zeruje czas symulacji zajęć i postaci, ale część gałęzi wciąż otrzymuje zwykły czas klatki. Woda, drzwi i przedmioty mogą zmieniać stan przy otwartym menu.
- **Potwierdzenie**  W klatce 0,04 s z otwartym menu zegar gry otrzymał 0, lecz moduł wody i moduł przedmiotów otrzymały 0,04 s.
- **Propozycja**  Przekazywać wszystkim podsystemom rozgrywki ten sam czas pauzy. Czas rzeczywisty zostawić interfejsowi i renderowaniu.

### P-867 · Pokaz „Ostatni Termin (18+)” · Zamknięte pytanie nadal kończy się odpowiedzią po upływie czasu

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): zamknięcie okna kasuje pytanie razem z zegarem.

- **Kod**  [telefon.js:11–12](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/telefon.js#L11-L12) i [telefon.js:25–26](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/telefon.js#L25-L26) i [okna.js:35–38](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/okna.js#L35-L38)
- **Przyczyna i skutek**  Licznik pytania jest zatrzymywany przez otwarcie kolejnego okna z modułu telefonu, ale nie przez ogólne zamknięcie okna, np. przy zmianie dnia. Callback nadal jest wywołany.
- **Potwierdzenie**  Zamknięto pytanie przed odpowiedzią. Po czterech wywołaniach licznika i opóźnionym callbacku odnotowano ujemny wynik starego pytania.
- **Propozycja**  Wiązać liczniki i opóźnione rozliczenia z konkretnym oknem. Anulować je przy zamknięciu lub jawnie rozliczać wyłącznie określone sposoby opuszczenia pytania.

### P-868 · Pokaz „Ostatni Termin (18+)” · Losowanie postaci rzuca wyjątek przy pustej liście osób z konfliktem

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): bez konfliktów złoczyńca losuje się spośród wszystkich dopuszczonych osób.

- **Kod**  [ludnosc.js:29–30](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/ludnosc.js#L29-L30) i [rdzen.js:7](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/rdzen.js#L7)
- **Przyczyna i skutek**  Konstrukcja `filter(...) || K` traktuje pustą tablicę jako prawdziwą. Losowanie nie przechodzi na listę pozostałych kandydatów i odczytuje identyfikator z `undefined`.
- **Potwierdzenie**  Dwie żywe osoby o właściwej roli i bez relacji poniżej progu doprowadziły do wyjątku w `losuj()`.
- **Propozycja**  Użyć filtrowanej listy tylko przy dodatniej długości. Przewidzieć też przypadek wczytania świata bez dostępnych kandydatów lub celów.

### P-869 · Pokaz „Ostatni Termin (18+)” · Przejście na nowy dzień zachowuje prędkość i stan upadku gracza

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): nowy dzień zeruje prędkość i stan upadku.

- **Kod**  [gra.js:132–135](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L132-L135) i [gra.js:145–150](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L145-L150)
- **Przyczyna i skutek**  Zmiana dnia przestawia gracza przed budynek, ale nie zeruje składowych prędkości i flagi lotu. Następna klatka może użyć wektora ruchu lub upadku sprzed przeniesienia.
- **Potwierdzenie**  Po funkcji dnia pozycja pionowa została wyzerowana. Prędkość pozioma 4, pionowa −2 i flaga `air` pozostały z poprzedniego dnia.
- **Propozycja**  Resetować prędkość, upadek i wygaszane efekty ruchu w tym samym miejscu co pozycję.

### P-870 · Pokaz „Ostatni Termin (18+)” · Przycisk powrotu do poranka kończy się na ekranie startowym

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): po powrocie przycisk na ekranie startowym jest wyróżniony i nazywa się „Wróć do rana”; potwierdzenie wieku zostaje.

- **Kod**  [gra.js:130](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L130) i [gra.js:136](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L136) i [gra.js:162–165](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L162-L165) i [gra.js:209–212](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L209-L212)
- **Przyczyna i skutek**  Przycisk zapisuje flagę `wroc` i przeładowuje stronę. Kod rozruchu pokazuje przycisk kontynuacji, lecz nigdzie nie odczytuje tej flagi.
- **Potwierdzenie**  Sprawdzono wszystkie wystąpienia flagi w punkcie wejścia. Próba funkcji potwierdziła zapis flagi i przeładowanie. Przywracanie pozostaje osobną czynnością na ekranie 18+.
- **Propozycja**  Pokazać po przeładowaniu, że można wznowić zapis od poranka, albo usunąć zbędny zapis flagi i doprecyzować etykietę. Zachować jawne potwierdzenie wymogu wieku.

### P-871 · Pokaz „Ostatni Termin (18+)” · Aparat z zewnątrz nie sprawdza przesłonięcia osoby przez budynek

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): aparat sprawdza mury i zamknięte drzwi w trzech wymiarach, a przez okna widać.

- **Kod**  [aparat.js:19–24](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/aparat.js#L19-L24) i [ludnosc.js:62–64](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/ludnosc.js#L62-L64)
- **Przyczyna i skutek**  Sprawdzenie przejrzystości pomija wszystkie przeszkody, kiedy gracz stoi w pomieszczeniu oznaczonym jako zewnętrzne. Do podpisu zdjęcia może trafić osoba za pełną ścianą.
- **Potwierdzenie**  Przy kamerze na zewnątrz osoba w prostokącie kadru została dopisana bez wywołania funkcji widoczności. Podstawiona funkcja zwracała przesłonięcie.
- **Propozycja**  Stosować test przesłonięcia niezależnie od położenia gracza, z uwzględnieniem okien i różnicy wysokości.

### P-872 · Pokaz „Ostatni Termin (18+)” · Ponowne użycie miejsca w puli gruzu przenosi stan trzymania na nowy kawałek

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): pula gruzu nie zabiera kawałka, który ktoś trzyma.

- **Kod**  [zniszczenia.js:19–20](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/zniszczenia.js#L19-L20) i [zniszczenia.js:84](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/zniszczenia.js#L84) i [zniszczenia.js:91–93](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/zniszczenia.js#L91-L93)
- **Przyczyna i skutek**  Pula cyklicznie nadpisuje obiekt pozostający w ręce. Nie zeruje właściwości `held` ani `hit`, więc nowy kawałek korzysta z poprzednich flag, a gracz dalej wskazuje ten sam obiekt.
- **Potwierdzenie**  W wypełnionej puli o jednym miejscu kolejny kawałek dostał tożsamość trzymanego kawałka oraz jego `held: true` i `hit: 1`.
- **Propozycja**  Nie odzyskiwać miejsca trzymanego kawałka. Przy recyklingu tworzyć kompletny stan na nowo lub sprawdzać generację uchwytu.

### P-873 · Pokaz „Ostatni Termin (18+)” · Wyłamanie zamkniętych drzwi zostawia je w pamięci nawigacji

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): wyłamane drzwi od razu znikają z mapy przejść.

- **Kod**  [zniszczenia.js:54–55](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/zniszczenia.js#L54-L55) i [plan.js:94–103](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/plan.js#L94-L103) i [plan.js:135–137](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/plan.js#L135-L137)
- **Przyczyna i skutek**  Usunięcie fizycznej blokady nie oznacza siatki piętra do odbudowy. NPC może nadal omijać dawne drzwi do czasu zmiany innego elementu planu.
- **Potwierdzenie**  Komórka zamkniętych drzwi nadal była niedostępna po `bezDrzwi()`. Dopiero ustawienie `dirty[0]` zmieniło wynik na wolny.
- **Propozycja**  Unieważniać siatkę piętra zaraz po usunięciu blokady drzwi.

### P-874 · Pokaz „Ostatni Termin (18+)” · Szatnia uznaje kurtkę na innym piętrze za wiszącą na swoim miejscu

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): kurtka liczy się jako wisząca tylko na swoim piętrze.

- **Kod**  [szatnia.js:12–16](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/szatnia.js#L12-L16) i [uczelnia.js:51–52](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/uczelnia.js#L51-L52)
- **Przyczyna i skutek**  Test wieszaka porównuje tylko położenie X i Z. Pomija wysokość i kondygnację, od których zależy położenie przedmiotu w świecie.
- **Potwierdzenie**  Kurtka 4,2 m wyżej od wieszaka i o tym samym X/Z spełniła `wisi()`.
- **Propozycja**  Uwzględniać kondygnację i wysokość lub zapisywać powiązanie ze stanem konkretnego wieszaka.

### P-875 · Pokaz „Ostatni Termin (18+)” · Szkoda trzymanego mebla pomijana przez zapis poranka

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): trzymany mebel jest odkładany przed zapisem razem ze swoim uszkodzeniem.

- **Kod**  [gra.js:132–135](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L132-L135) i [szkody.js:16–23](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/szkody.js#L16-L23) i [stan.js:6–8](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/stan.js#L6-L8)
- **Przyczyna i skutek**  Kod dnia zwalnia wyjątkowo kurtkę, ale inny nieusunięty mebel może pozostać w ręce. Zapis szkód wyklucza trzymane obiekty, a zapis gracza nie przechowuje zawartości ręki.
- **Potwierdzenie**  Mebel obniżono z 3 HP do 1 i ustawiono jako trzymany. Zapis szkód nie zawierał jego rekordu.
- **Propozycja**  Przed zapisem odłożyć przedmioty z zachowaniem stanu albo dopisać referencję ręki i dane trzymanych mebli do kontraktu zapisu.

### P-876 · Pokaz „Ostatni Termin (18+)” · Wznowienie tej samej doby daje inne zdrowie niż przejście do niej bez przeładowania

> ✅ **Prawdziwe, naprawione** (0.8.1, 2026-12-30): zdrowie poranka zapisuje się i wraca bez dodatkowego leczenia.

- **Kod**  [stan.js:3–8](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/stan.js#L3-L8) i [gra.js:132–135](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L132-L135) i [gra.js:165](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/0b14c118212fab91251d8a35abf147bc1e878f6b/pokazy/szkola/src/gra.js#L165)
- **Przyczyna i skutek**  Przejście dnia leczy do 50 punktów i zachowuje wynik w pamięci gry. Zapis poranka nie zawiera HP. Po przeładowaniu używany jest domyślny stan 100 HP.
- **Potwierdzenie**  Start wtorku po przejściu od 20 HP dał 70 HP. Odtworzenie tego zapisu w świeżym stanie zakończyło się 100 HP.
- **Propozycja**  Zapisywać stan zdrowia poranka i podczas wczytania nie leczyć go ponownie. Dla wcześniejszych zapisów zachować wartość domyślną.

## Zakres sprawdzenia pokazu

P-853–P-876 obejmują 24 odtworzone usterki wersji **0.5.0** (`pokazy/szkola/`). Punkt wyjścia to GameLaboratory 0.230.0. Między poprzednią partią audytu a tym punktem pojawiło się 18 commitów. Dwa porównania w trakcie pracy i porównanie końcowe pokazały ten sam stan `main`. [Badany commit](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/0b14c118212fab91251d8a35abf147bc1e878f6b).

Próby uruchomiono w Node.js na funkcjach pokazu. W wybranych próbach wykorzystano obiekty Three.js r186 do sprawdzenia macierzy i projekcji. W samym pokazie import wskazuje Three.js r180. Płótno, zegary, pamięć przeglądarki i okna zastąpiono obiektami testowymi tam, gdzie potrzebowały tego przypadki. Sprawdzono także generowanie planu wszystkich pięciu dni. Pełne uruchomienie strony w przeglądarce i renderowanie WebGL pozostają poza tym zakresem.

Przy publikacji `main` zawierał wersję pokazu 0.6.0 z aktualizacją głosów. Porównanie zmian nie wykazało zmian w sprawdzanych fragmentach obsługi zapisu, ruchu i pauzy. Próby wykonano na wersji 0.5.0. [Porównanie wersji przed publikacją](https://github.com/michalstankiewicz4-cell/GameLaboratory/compare/0b14c118212fab91251d8a35abf147bc1e878f6b...ab577ed745f0da66fe80a2cba4027ea2d66ce214).

Kolejny numer to **P-877**.
