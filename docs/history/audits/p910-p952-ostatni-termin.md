# Audyt pokazu „Ostatni Termin (18+)” · P-910–P-952

Pokaz w katalogu `pokazy/szkola/`, badane wersje **0.7.0 i 0.8.0**. Próby zajęć, wyposażenia, zapisu, fizyki i modułu przesłuchań. Linki przy zgłoszeniach wskazują badane commity.

## Stan napraw

Zgłoszenia sprawdza i naprawia Claude. Wynik jest pod nagłówkiem zgłoszenia: ✅ prawdziwe i naprawione, ❌ nieprawdziwe (z powodem), ⏸ do decyzji właściciela.

- 2026-12-31 (0.12.2): 43 zgłoszeń, prawdziwych 39 (w tym naprawione wcześniej: 2, w grze niewystępujące, tylko zabezpieczone: 2), nieprawdziwych 4. Do decyzji: 0. Poprawki sprawdzono próbami w Chromium na uruchomionej grze; P-936 i P-940 sprawdzono tylko w kodzie.

### P-910 · Pokaz „Ostatni Termin (18+)” · Przerwana lista obecności może ukarać gracza już po ewakuacji

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): każdy krok sprawdza, czy ta lista nadal trwa.

- **Kod**  [zajecia.js:21–24](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/zajecia.js#L21-L24) i [uczelnia.js:69–74](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/uczelnia.js#L69-L74)
- **Przyczyna i skutek**  Po wezwaniu gracza licznik zachowuje lokalną kopię listy. Późniejsze callbacki patrzą tylko na odpowiedź i nie sprawdzają, czy lekcja oraz lista są jeszcze aktywne.
- **Potwierdzenie**  Po uruchomieniu licznika wyczyszczono listę i ustawiono zajęcia w stan oczekiwania. Stary callback wpisał nieobecność i odjął 6 punktów.
- **Propozycja**  Przed każdą odłożoną zmianą sprawdzać tożsamość listy i stan lekcji, a przy ewakuacji anulować jej odliczanie.

### P-911 · Pokaz „Ostatni Termin (18+)” · Wygasające pytanie może skasować nowsze pytanie prowadzącego

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): pytanie czyści tylko samo siebie.

- **Kod**  [zajecia.js:28–33](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/zajecia.js#L28-L33)
- **Przyczyna i skutek**  Timeout starego pytania bezwarunkowo zeruje wspólny wskaźnik `G.pyt`. Nowsza kwestia zainstalowana w tym czasie znika.
- **Potwierdzenie**  Ustawiono nowe pytanie przed wykonaniem odłożonego callbacku starego. Po callbacku wskaźnik był pusty.
- **Propozycja**  Czyścić wskaźnik wyłącznie wtedy, gdy nadal wskazuje obiekt pytania, który wygasa.

### P-912 · Pokaz „Ostatni Termin (18+)” · Zgłoszenie się z ławki otwiera okno odpowiedzi po wyjściu z sali

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): w chwili wywołania gracz musi nadal siedzieć na tych zajęciach, a pytanie być aktualne.

- **Kod**  [zajecia.js:28–35](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/zajecia.js#L28-L35)
- **Przyczyna i skutek**  Odpowiedź jest uruchamiana po zwłoce. W chwili wykonania `wywolaj()` sprawdza samo istnienie pytania, bez ponownej weryfikacji obecności gracza.
- **Potwierdzenie**  Po zgłoszeniu przez `reka()` gracz wstał i zmienił salę. Opóźniony callback nadal otworzył pytanie.
- **Propozycja**  Zapamiętać pytanie i lekcję przy zgłoszeniu. Przy wykonaniu potwierdzić obecność gracza w tej samej sali i ważność pytania.

### P-913 · Pokaz „Ostatni Termin (18+)” · Postęp jedzenia przechodzi na inny przedmiot w ręce

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): zmiana rzeczy w ręce kończy jedzenie.

- **Kod**  [zajecia.js:37–43](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/zajecia.js#L37-L43)
- **Przyczyna i skutek**  Licznik `jeT` należy do akcji gracza, a krok rozpoznaje jedzenie po bieżącej zawartości ręki. Podmiana przedmiotu w trakcie zachowuje zebrany czas.
- **Potwierdzenie**  Akcja z 4,9 s jedzenia jabłka przejęła butelkę. Po upływie 1,2 s wyczerpała ją, choć sam czas picia to 6 s.
- **Propozycja**  Powiązać akcję z konkretnym przedmiotem. Zmiana ręki powinna zakończyć akcję albo zacząć jej licznik na nowo.

### P-914 · Pokaz „Ostatni Termin (18+)” · Trzy okrążenia WF można zaliczyć bez poruszenia postaci

> ❌ **Nieprawdziwe** (sprawdzone 2026-12-31): kolejne punkty obu tras są od siebie dalej niż dwa promienie zaliczania (próba P-914), więc bez biegu nie da się nic naliczyć. Zgłoszenie samo podaje, że trasy w grze są większe.

- **Kod**  [zajecia.js:50–52](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/zajecia.js#L50-L52)
- **Przyczyna i skutek**  Kolejny punkt trasy jest zaliczany w każdej klatce, gdy znajduje się w promieniu 3,2 m. Szerokie nakładanie się tych promieni lub zbyt mały układ kontrolny pozwala naliczać kolejne punkty bez opuszczenia poprzedniego.
- **Potwierdzenie**  W próbie logiki z czterema bliskimi punktami pozostawiono postać w [0,0]. Po 12 krokach naliczono trzy okrążenia. Aktualne standardowe trasy są większe.
- **Propozycja**  Zaliczać przekroczenie kolejnego odcinka po wyjściu z poprzedniej strefy, albo wymagać minimalnej przebytej drogi.

### P-915 · Pokaz „Ostatni Termin (18+)” · Ćwiczenia WF można naliczać poza salą po przerwaniu udziału w zajęciach

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): ćwiczenie liczy się tylko na trwających zajęciach i w swojej części.

- **Kod**  [zajecia.js:16–17](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/zajecia.js#L16-L17) i [zajecia.js:40–52](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/zajecia.js#L40-L52)
- **Przyczyna i skutek**  Krok przestaje aktualizować WF po opuszczeniu zajęć, ale `cwicz()` sprawdza tylko zachowany stan ćwiczenia.
- **Potwierdzenie**  Po zmianie pokoju na niepowiązany `cwicz()` nadal zwiększyło licznik pajacyków.
- **Propozycja**  Sprawdzać aktywne zajęcia w `cwicz()` i czyścić wspólny stan WF przy opuszczeniu ich obszaru.

### P-916 · Pokaz „Ostatni Termin (18+)” · Wykładowca może wystawić rachunek, choć świadek nie rozpoznał gracza

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): kto nie poznał sprawcy, nie wystawia rachunku: idzie na miejsce i pyta, a prowadzący każe się przyznać.

- **Kod**  [kary.js:20–25](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/kary.js#L20-L25) i [kary.js:55–57](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/kary.js#L55-L57)
- **Przyczyna i skutek**  Gałąź pracownika nalicza karę, zanim funkcja uwzględni wynik rozpoznania świadka. Ograniczenie działa w ścieżce studenta.
- **Potwierdzenie**  Podano zdarzenie wandalizmu z `zna: false`. Pracownik w tej samej sali wpisał 90 zł długu.
- **Propozycja**  Rozdzielić zauważenie szkody od rozpoznania sprawcy, a brak identyfikacji kierować do sprawdzania świadków.

### P-917 · Pokaz „Ostatni Termin (18+)” · Opcja zapłaty może sprowadzić stan konta poniżej zera

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): gotówka sprawdza się w chwili kliknięcia, także przy zwolnieniu i u dziekana.

- **Kod**  [kary.js:58–64](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/kary.js#L58-L64)
- **Przyczyna i skutek**  Możliwość zapłaty jest wyliczana przy otwieraniu dialogu. Kliknięcie odejmuje pełną kwotę bez sprawdzenia aktualnej gotówki.
- **Potwierdzenie**  Rachunek na 70 zł otwarto przy stanie 100 zł. Po zmianie stanu na 40 zł starszy przycisk zapłaty przeprowadził saldo do −30 zł.
- **Propozycja**  Sprawdzać dostępność środków przed obciążeniem, także dla kliknięcia opcji istniejącego dialogu.

### P-918 · Pokaz „Ostatni Termin (18+)” · Wąż przegrywa po wejściu na pole ogona, które właśnie się zwalnia

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): pole ogona jest wolne, chyba że wąż właśnie rośnie.

- **Kod**  [telefon.js:23–24](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/telefon.js#L23-L24)
- **Przyczyna i skutek**  Test kolizji uwzględnia wszystkie segmenty, zanim zostanie zdjęty ogon. W ruchu bez jedzenia ostatni segment powinien zwolnić swoją komórkę.
- **Potwierdzenie**  Po zjedzeniu pierwszego punktu wykonano skręty w górę, w lewo i w dół. Ostatni ruch na zwalniane pole uruchomił przegraną.
- **Propozycja**  Przy zwykłym ruchu sprawdzać kolizję bez ostatniego segmentu. Przy jedzeniu nadal uwzględniać cały ogon.

### P-919 · Pokaz „Ostatni Termin (18+)” · Nowy temat może przez chwilę pokazać wersy z poprzedniej lekcji

> ❌ **Nieprawdziwe** (sprawdzone 2026-12-31): zeszyt jest schowany, dopóki gracz nie pisze, a przy wyjęciu wersy łamią się od nowa przed pierwszym rysowaniem, więc starych nie widać. Dla porządku czyszczą się razem z tematem.

- **Kod**  [zeszyt.js:9](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/zeszyt.js#L9) i [zeszyt.js:14–22](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/zeszyt.js#L14-L22)
- **Przyczyna i skutek**  Zmiana numeru lekcji czyści źródłowe zdania, lecz nie czyści obliczonych wersów i stanu animacji. Gdy gracz nie pisze w chwili zmiany, nowy tytuł przez pewien czas współdzieli poprzedni układ.
- **Potwierdzenie**  Po zmianie lekcji bez aktywnego pisania `tek` było puste, tytuł był już nowy, a `wier` nadal zawierało jeden poprzedni wpis.
- **Propozycja**  Razem z tematem zerować wszystkie pochodne dane lub wykonać ponowne łamanie tekstu przed kolejnym rysowaniem.

### P-920 · Pokaz „Ostatni Termin (18+)” · Pojedyncze długie zdanie może przekroczyć pojemność dwóch stron zeszytu

> ✅ **Prawdziwe w kodzie, w grze nie występuje; zabezpieczone** (0.12.2, 2026-12-31): najdłuższe zdanie wykładów ma 139 znaków. Jedno zdanie jest teraz ograniczone do dwóch stron.

- **Kod**  [zeszyt.js:9](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/zeszyt.js#L9) i [zeszyt.js:13–17](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/zeszyt.js#L13-L17)
- **Przyczyna i skutek**  Algorytm zwija najstarsze pełne zdania tylko wtedy, gdy zostało więcej niż jedno. Jedno bardzo długie zdanie nie podlega limitowi, a indeks wersów zaczyna nadpisywać wiersze prawej strony.
- **Potwierdzenie**  Długie zdanie dało 100 wersów mimo limitu 14 wersów na stronę.
- **Propozycja**  Ograniczyć zakres rysowania także dla jednego zdania lub przenosić je fragmentami na następną parę stron.

### P-921 · Pokaz „Ostatni Termin (18+)” · Osuszenie pozostawia widoczną wodę do następnego kroku

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): osuszenie od razu czyści obraz i chowa lustro wody.

- **Kod**  [woda.js:55–63](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/woda.js#L55-L63)
- **Przyczyna i skutek**  Osuszanie zeruje tablicę wysokości, lecz nie synchronizuje tekstury ani widoczności poziomu.
- **Potwierdzenie**  Po osuszeniu tablica była pusta, a próbka tekstury wciąż zawierała poprzednią wysokość i siatka pozostawała widoczna.
- **Propozycja**  Podczas osuszania wyzerować też dane tekstury, zlecić ich aktualizację i odświeżyć widoczność od razu.

### P-922 · Pokaz „Ostatni Termin (18+)” · Woda na zewnętrznej krawędzi siatki pozostaje w stanie symulacji

> ✅ **Prawdziwe częściowo, naprawione** (0.12.2, 2026-12-31): z trzech stron siatkę otacza zawsze zablokowany margines, ale na parterze przy głównym wejściu woda naprawdę zbierała się w ostatnim rzędzie. Teraz na brzegu znika.

- **Kod**  [woda.js:58–63](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/woda.js#L58-L63)
- **Przyczyna i skutek**  Pętla aktualizuje tylko komórki wewnętrzne, więc pomija też wykrywanie aktywności płynu na krawędzi.
- **Potwierdzenie**  W próbie jednostkowej próbka 2 cm w narożnej komórce pozostała po kroku, choć poziom został uznany za suchy. Próba dotyczy siatki solvera.
- **Propozycja**  Ustalić warunek brzegowy. Odrzucać zapis do nieaktywnego marginesu lub obsługiwać go podczas przepływu i wyznaczania aktywności.

### P-923 · Pokaz „Ostatni Termin (18+)” · Przepływ z jednej komórki może zwiększyć objętość wody

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): odpływ jest skalowany do tego, co w kratce jest, więc objętość nie rośnie.

- **Kod**  [woda.js:58–63](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/woda.js#L58-L63)
- **Przyczyna i skutek**  Każdy z czterech odpływów liczony jest niezależnie. Łączna propozycja może przekroczyć dostępną głębokość, a obcięcie ujemnej wartości u źródła nie cofa tego, co trafiło do sąsiadów.
- **Potwierdzenie**  Na testowej, celowo wyostrzonej nierówności dna początkowa suma głębokości 0,004 wzrosła po kroku do ok. 0,0173, bez dopływu.
- **Propozycja**  Przeskalować sumę odpływów do dostępnej głębokości i odejmować dokładnie sumę przekazaną sąsiadom.

### P-924 · Pokaz „Ostatni Termin (18+)” · Nieprzytomna lub martwa postać może nadal wołać o pomoc spod drzwi

> ✅ **Prawdziwe częściowo, naprawione** (0.12.2, 2026-12-31): śmierć i utrata przytomności już wcześniej kasowały cel. Wołać mógł jeszcze ktoś, kto właśnie upadł; teraz też przestaje.

- **Kod**  [zamki.js:25–32](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/zamki.js#L25-L32)
- **Przyczyna i skutek**  Wołanie opiera się na zachowanym celu postaci. Pętla nie sprawdza aktualnego stanu postaci przed emisją zdarzenia.
- **Potwierdzenie**  W próbie postać oznaczona jako martwa, z pozostałym celem wołania, wyemitowała jedno zdarzenie wołania.
- **Propozycja**  Przy utracie sprawności wycofać role związane z drzwiami i filtrować wołających również w samym kroku modułu.

### P-925 · Pokaz „Ostatni Termin (18+)” · Oczekujący za zamkniętymi drzwiami nie przejmują wołania

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): gdy woła mniej niż dwoje, zaczyna ktoś z czekających.

- **Kod**  [zamki.js:15–32](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/zamki.js#L15-L32)
- **Przyczyna i skutek**  Limit aktywnych wołających rozdziela role przy uwięzieniu. Dopóki pasywni zachowują cel oczekiwania, kolejny krok nie awansuje ich po zniknięciu aktywnych.
- **Potwierdzenie**  W próbie po usunięciu aktywnych wołających jedyna pozostała postać nadal tylko czekała po wywołaniu kroku.
- **Propozycja**  Przy aktualizacji grupy obsadzić wolne miejsca wołających dostępnymi postaciami spod tych samych drzwi.

### P-926 · Pokaz „Ostatni Termin (18+)” · Escape w pełnym menu kurtki wybiera czynność zamiast zamknięcia

> ✅ **Prawdziwe, naprawione wcześniej** (0.10.0): „Zostaw” jest zawsze ostatnie. W 0.12.2 doszły strony („Więcej…”), bo dłuższa lista gubiła czynności.

- **Kod**  [uczelnia.js:53–60](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/uczelnia.js#L53-L60) · [okna.js:40–41](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/okna.js#L40-L41)
- **Przyczyna i skutek**  Menu obcina listę do dziewięciu pozycji po dopisaniu „Zostaw”. Dialog mapuje Escape na ostatnią zachowaną pozycję.
- **Potwierdzenie**  Przy pięciu narzędziach i czterech fiolkach ostatnim przyciskiem było podrzucenie fiolki. Wywołanie tego przycisku zmieniło kieszeń kurtki.
- **Propozycja**  Zachować stałą pozycję wyjścia albo przypisać Escape bezpośrednio do zamknięcia. Nadmiar opcji udostępnić na kolejnej stronie.

### P-927 · Pokaz „Ostatni Termin (18+)” · Właściciel kurtki może obwinić kogoś na podstawie cudzego zdarzenia

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): winę daje tylko wspomnienie o tej kurtce i z tego dnia.

- **Kod**  [szatnia.js:19–25](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/szatnia.js#L19-L25)
- **Przyczyna i skutek**  Zapasowe źródło winy przeszukuje pamięć według rodzaju akcji i identyfikatora sprawcy. Nie wiąże wpisu z daną kurtką, poszkodowanym ani dniem.
- **Potwierdzenie**  W próbie właściciel pozbawiony pieniędzy odebrał 35 punktów relacji postaci wskazanej wyłącznie w zapisie kradzieży od kogoś innego.
- **Propozycja**  Zapisywać identyfikator kurtki i sprawy przy zdarzeniu. Przy odbiorze uwzględniać pasujące wpisy i nadal pokazywać neutralną reakcję, jeśli brak dowodu.

### P-928 · Pokaz „Ostatni Termin (18+)” · Ponowne przypisanie wieszaków pozostawia powielone kurtki

> ✅ **Prawdziwe w kodzie, w grze nie występuje; zabezpieczone** (0.12.2, 2026-12-31): numerki przydzielają się raz, przy starcie. Drugie wywołanie teraz buduje listę od nowa.

- **Kod**  [szatnia.js:7–14](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/szatnia.js#L7-L14)
- **Przyczyna i skutek**  Inicjalizacja dopisuje rekordy do wspólnej listy. Wyszukiwanie po właścicielu widzi nowe rekordy, a pętle poranne i sprawdzanie dowodów przechodzą także po starych.
- **Potwierdzenie**  Dwukrotne przypisanie tej samej kurtki zwiększyło listę do dwóch rekordów dla tej samej osoby i zostawiło mapę wskazującą drugi.
- **Propozycja**  Na wejściu odbudować mapę i tablicę w miejscu albo powiązać inicjalizację z instancją sceny.

### P-929 · Pokaz „Ostatni Termin (18+)” · Pchnięcie w przeciwną stronę nadal zwiększa wcześniejszy moment obrotowy

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): liczy się tylko część siły w kierunku upadku, a pchanie z drugiej strony hamuje. Mebel, który wrócił na nogi, można pchnąć inaczej.

- **Kod**  [cialo.js:42–51](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/cialo.js#L42-L51)
- **Przyczyna i skutek**  Kierunek i krawędź podstawy obiekt wybiera przy założeniu rekordu ruchu. Następne pchnięcia zapisują dodatnią siłę bez rzutu na zapamiętany kierunek.
- **Potwierdzenie**  Dwa pchnięcia po 100 N w przeciwnych kierunkach pozostawiły kierunek pierwszego pchnięcia i dodatnią siłę 100 N.
- **Propozycja**  Rzutować kolejną siłę na normalną wybranej krawędzi. Gdy mebel wróci na podstawę, pozwolić wybrać nowy kierunek.

### P-930 · Pokaz „Ostatni Termin (18+)” · Obracający się mebel zatrzymuje się na usuniętej przeszkodzie

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): przeszkoda liczy się od nowa w każdym kroku.

- **Kod**  [cialo.js:46–54](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/cialo.js#L46-L54)
- **Przyczyna i skutek**  Kąt kontaktu jest buforowany. Krok używa go również wtedy, gdy podpierający mebel został już usunięty i odrzuca pchnięcie.
- **Potwierdzenie**  W próbie po usunięciu celu kontaktu ruch nadal zakończył się pod kątem ok. 30°, wyliczonym dla starej przeszkody.
- **Propozycja**  Unieważniać bufor, kiedy obiekt kontaktu zmieni położenie, stan lub kolizję, i wyznaczać następną przeszkodę od aktualnego kąta.

### P-931 · Pokaz „Ostatni Termin (18+)” · Próba znalezienia pomocy może przerwać krok symulacji

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): osoba w trakcie upadku nie jest brana pod uwagę, a brak celu nie daje błędu.

- **Kod**  [zamki.js:23–31](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/zamki.js#L23-L31) · [priorytety.js:14–16](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/priorytety.js#L14-L16) · [ludnosc.js:19](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/ludnosc.js#L19)
- **Przyczyna i skutek**  Jeśli reguła priorytetu odrzuci kandydaturę, wyjątek dla portiera odczytuje b.cel.k. Wstępny filtr nie odrzuca postaci w ragdollu bez celu.
- **Potwierdzenie**  Kandydat w ragdollu z cel ustawionym na null przeszedł wstępne warunki i spowodował TypeError w rzeczywistej regule wyboru.
- **Propozycja**  Sprawdzać zdolność do pomocy przed wyjątkami, a stan alarmu czytać przez opcjonalny dostęp do celu.

### P-932 · Pokaz „Ostatni Termin (18+)” · Reset żyrandola zachowuje trafienia z niedokończonego upadku

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): zawieszenie żyrandola czyści listę trafionych.

- **Kod**  [cialo.js:59–64](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/cialo.js#L59-L64) · [gra.js:136](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/gra.js#L136)
- **Przyczyna i skutek**  Zbiór już trafionych postaci zeruje się dopiero po dotarciu żyrandola do podłogi. Przywrócenie zawieszenia między dniami go nie czyści.
- **Potwierdzenie**  W próbie po przerwanym upadku, zresetowaniu i kolejnym opuszczeniu ta sama postać została pominięta mimo spełnienia warunków przestrzennych.
- **Propozycja**  Resetować rejestr trafień podczas zawieszania i inicjalizować go osobno dla każdego nowego upadku.

### P-933 · Pokaz „Ostatni Termin (18+)” · Zapis pomija obrót mebla przed zakończeniem przewracania

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): przed zapisem chwiejące się meble dokańczają ruch: padają albo wracają na nogi.

- **Kod**  [cialo.js:43–57](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/cialo.js#L43-L57) · [szkody.js:16–23](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/szkody.js#L16-L23)
- **Przyczyna i skutek**  Ruch przewracania zapisuje obrót do macierzy renderowania, lecz zapis sprawdza przesunięcie środka, stan zakończonego przewrócenia i zmianę HP.
- **Potwierdzenie**  W próbie zmiana orientacji bez przesunięcia podstawy i zmiany HP pozostawiła pustą listę mebli w zapisie.
- **Propozycja**  Ustalić, czy zapis ma zachować stan ruchu, czy jedynie stabilną pozę. Zapisać go jawnie albo kończyć symulację tak samo dla checkpointu i ciągłej gry.

### P-934 · Pokaz „Ostatni Termin (18+)” · Przeniesiony mebel może wrócić bez bryły kolizyjnej

> ❌ **Nieprawdziwe** (sprawdzone 2026-12-31): krzesła, kosze i inne rzeczy, które da się podnieść, nie mają bryły także przed ruszeniem, więc zapis niczego nie gubi. Próba pokazała za to inny błąd: podniesienie albo rozbicie komputera lub lampki zabierało bryłę biurka pod spodem. Naprawione w 0.12.2.

- **Kod**  [szkody.js:34–39](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/szkody.js#L34-L39) · [rece.js:29](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/rece.js#L29)
- **Przyczyna i skutek**  Przy przywracaniu położenia mebla innego niż przewrócony loader usuwa początkową bryłę i odtwarza widok oraz box. Nie rejestruje bryły w nowym miejscu.
- **Potwierdzenie**  W próbie wczytanie przeniesionego krzesła ustawiło jego pozycję 2 na osi X, ale zostawiło listę brył pustą i odpięło wskaźnik bryły krzesła.
- **Propozycja**  Używać wspólnej reguły rejestracji przy zatrzymaniu przeniesionego mebla i po odczycie, z zachowaniem rodzaju bryły i oznaczeniem starego oraz nowego piętra do przeliczenia.

### P-935 · Pokaz „Ostatni Termin (18+)” · Wczytanie checkpointu gubi plus liczący się do oceny

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): plus jest w zapisie.

- **Kod**  [stan.js:4–11](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/stan.js#L4-L11) · [zajecia.js:33](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/zajecia.js#L33) · [uczelnia.js:77](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/uczelnia.js#L77)
- **Przyczyna i skutek**  Dwa poprawne zgłoszenia dają ocenę na podstawie licznika plusów. Zmiana dnia zachowuje licznik w pamięci, ale lista pól zapisu go pomija.
- **Potwierdzenie**  Po wpisaniu jednego plusa, zapisie, ustawieniu stanu świeżej sesji i przywróceniu zapisu licznik pozostał na 0.
- **Propozycja**  Zapisywać pozostały plus w checkpointach, z domyślną wartością 0 dla starszych zapisów. Jeśli reguła ma działać dziennie, zerować licznik również podczas nieprzerwanej gry.

### P-936 · Pokaz „Ostatni Termin (18+)” · Wskazanie z wcześniejszej sprawy może zostać użyte jako dowód w nowej

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): wskazanie pamięta zdarzenie, którego dotyczy.

- **Kod**  [kary.js:45–49](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/kary.js#L45-L49)
- **Przyczyna i skutek**  Pole wydal wskazuje osobę globalnie dla świadka. Licznik sprawy sprawdza, czy świadek ma dowolne wspomnienie z bieżącym identyfikatorem, nawet jeśli dotyczy ono tylko hałasu lub innego sprawcy.
- **Potwierdzenie**  Po starym wskazaniu gracza i samym wspomnieniu hałasu z innej sprawy odpowiedź zaprzeczająca w nowej sprawie weszła w gałąź podwyższonej kary, przy losowaniu, przy którym bez świadka zostałaby przyjęta.
- **Propozycja**  Wiązać wskazanie z identyfikatorem zdarzenia i typem dowodu. Do nacisku w rozmowie liczyć tylko zeznania o tej sprawie.

### P-937 · Pokaz „Ostatni Termin (18+)” · Wadliwa lista wiedzy NPC pozwala wybrać Kontynuuj, po czym przerywa start

> ✅ **Prawdziwe, naprawione wcześniej** (0.8.1): ta sama przyczyna co P-854.

- **Kod**  [stan.js:8–11](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/stan.js#L8-L11) · [gra.js:137](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/gra.js#L137) · [gra.js:213](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/gra.js#L213)
- **Przyczyna i skutek**  Walidator dopuszcza zapis bez kontroli opcjonalnych list wiedzy NPC. Odczyt używa na nich pętli for-of już po zastosowaniu części checkpointu.
- **Potwierdzenie**  Zapis z prawidłowym dniem i polem swiat.znane równym 2 przeszedł saved(), a przy odczycie rzucił TypeError. Próba dotyczy uszkodzonego zapisu.
- **Propozycja**  Znormalizować cały checkpoint przed modyfikacją świata. Opcjonalne listy zastępować pustą tablicą albo pokazywać jasny komunikat o niespójnym zapisie.

### P-938 · Pokaz „Ostatni Termin (18+)” · Wadliwy checkpoint może odtworzyć nieskończony dług

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): dług, pieniądze, kamyki, śrut, plusy i fiolki muszą być skończonymi liczbami w swoim zakresie.

- **Kod**  [gra.js:137](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/gra.js#L137) · [stan.js:10–11](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/stan.js#L10-L11)
- **Przyczyna i skutek**  Odczyt przepuszcza wartość długu przez Number i Math.max. Dodatnia nieskończoność mieści się w tym warunku, a kwoty dostępne w zwykłej grze jej nie pokrywają.
- **Potwierdzenie**  W próbie odczyt rekordu z tekstową kwotą Infinity dał G.dlug.zl równy Infinity.
- **Propozycja**  Po konwersji wymagać skończonej, nieujemnej liczby w obsługiwanym zakresie i przyjąć wartość domyślną przy nieprawidłowym polu.

### P-939 · Pokaz „Ostatni Termin (18+)” · Rzucany przedmiot odbija się od otworu w ścianie ustawionej w osi Z

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): otwór sprawdza się w ścianach obu kierunków.

- **Kod**  [rece.js:39–42](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/rece.js#L39-L42)
- **Przyczyna i skutek**  Sprawdzenie przejścia przez otwór uruchamia się wyłącznie dla bryły płytkiej w osi Z. Dłuższy w tej osi odcinek ściany, cienki w osi X, omija test otworu.
- **Potwierdzenie**  Piłka w kontrolowanej próbie odbiła się od bryły cienkiej w osi X, a funkcja oceniająca otwór w jej miejscu nie została wywołana.
- **Propozycja**  Rozpoznawać oś ściany z danych bryły i sprawdzać otwór niezależnie od orientacji.

### P-940 · Pokaz „Ostatni Termin (18+)” · Rzucony przedmiot może odbić się od dawnej pozycji trzymanego mebla

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): trzymany mebel nie odbija rzuconych rzeczy.

- **Kod**  [rece.js:28–29](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/rece.js#L28-L29) · [rece.js:37–39](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/af7979fb2060dc76daab0f5afacb487ed0600c9f/pokazy/szkola/src/rece.js#L37-L39)
- **Przyczyna i skutek**  Przy podnoszeniu mebel traci bryłę z listy solids, lecz pozostaje na liście ITEMS. Odrębna pętla lotu pomija dead i fly, ale nadal liczy stary box obiektu held.
- **Potwierdzenie**  W próbie tor piłki został odwrócony w miejscu, w którym pozostał box trzymanego krzesła. Lista brył była pusta.
- **Propozycja**  Pomijać trzymane meble również na ścieżce kolizji z ITEMS. Jeśli mają fizycznie blokować przedmioty w ręce, podawać aktualny box z aktualnej pozycji.

### P-941 · Pokaz „Ostatni Termin (18+)” · Starsze spotkanie może przesłonić niemal jednoczesną obserwację gracza w innym miejscu

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): liczy się wpis tuż sprzed pytanej chwili, a bez niego najbliższy w czasie.

- **Kod**  [przesluchanie.js:15–19](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/przesluchanie.js#L15-L19)
- **Przyczyna i skutek**  Pamięć preferuje dowolną obserwację z pytanego pokoju w oknie 420 sekund, zanim porówna odległość czasową wpisów.
- **Potwierdzenie**  Dla zdarzenia w chwili 1000 świadek potwierdził obecność w badanym pokoju z chwili 650, choć widział gracza gdzie indziej w chwili 999.
- **Propozycja**  Ocenić najpierw bliskość czasową obserwacji. Rozróżniać sprzeczne wpisy i brak wystarczających danych.

### P-942 · Pokaz „Ostatni Termin (18+)” · Ostatnia pozycja NPC obowiązuje bez końca i może stać się zeznaniem

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): wyjście z budynku zamyka ostatni wpis.

- **Kod**  [przesluchanie.js:11–21](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/przesluchanie.js#L11-L21)
- **Przyczyna i skutek**  Odczyt historii bierze ostatni wpis sprzed wskazanego czasu. Rejestrator pomija nieobecnych, więc odejście nie zamyka takiego wpisu.
- **Potwierdzenie**  Próbki z chwili 10 wystarczyły, żeby pamięć uznała dwie osoby za obecne razem w chwili 1000 bez kolejnych obserwacji.
- **Propozycja**  Zapisywać opuszczenie sceny, rozróżniać pozycję od obserwacji i stosować ważność czasową tam, gdzie brakuje końca przedziału.

### P-943 · Pokaz „Ostatni Termin (18+)” · Brak gotowego przesłuchującego wstrzymuje sprawę także po końcu dnia

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): gdy prowadzący wypada na dłużej, przejmuje drugi policjant. Bez obu albo po 17:21 sprawa kończy się tym, co zebrano.

- **Kod**  [przesluchanie.js:92–103](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/przesluchanie.js#L92-L103)
- **Przyczyna i skutek**  Wyjście przy !gotowy poprzedza kontrolę godziny i pustej kolejki. Przy niedostępnym prowadzącym nie uruchamia się żadna ścieżka kończąca sprawę.
- **Potwierdzenie**  W próbie z martwym prowadzącym, bez drugiego gotowego prowadzącego i z czasem 19:00 krok pozostawił status pyta mimo pustej kolejki.
- **Propozycja**  Sprawdzać zakończenie lub przerwanie sprawy niezależnie od gotowości prowadzącego. Rozważyć zastępstwo, gdy drugi policjant jest dostępny.

### P-944 · Pokaz „Ostatni Termin (18+)” · Werdykt może zapaść z aktywną kolejką, chociaż protokół ogłasza przesłuchanie wszystkich

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): protokół podaje „Koniec czasu” i nazwiska nieprzesłuchanych.

- **Kod**  [przesluchanie.js:101–103](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/przesluchanie.js#L101-L103)
- **Przyczyna i skutek**  Limit 17.35 godziny, czyli 17:21, używa tej samej gałęzi co pusta kolejka. Oczekujący nie są oznaczani jako pominięci.
- **Potwierdzenie**  O 17:22 gotowy prowadzący przeszedł do werdyktu, gdy kolejka nadal zawierała gotowego świadka. Wpis brzmiał „Wszyscy przesłuchani”.
- **Propozycja**  Ustalić osobny powód zakończenia po limicie, zapisać status oczekujących i dostosować komunikat. Jeśli mogą dokończyć, zamknąć nowe wezwania i obsłużyć istniejące.

### P-945 · Pokaz „Ostatni Termin (18+)” · Świadek usunięty z kolejki po przekroczeniu czasu zachowuje cel oczekiwania

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): wykreślona osoba wraca do planu dnia.

- **Kod**  [przesluchanie.js:39–42](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/przesluchanie.js#L39-L42) · [przesluchanie.js:98–110](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/przesluchanie.js#L98-L110)
- **Przyczyna i skutek**  Po limicie ruchu krok usuwa wezwanie i zwalnia miejsce, lecz postać zachowuje cel zeznaje z krokiem o efektywnie nieograniczonym czasie.
- **Potwierdzenie**  W próbie kolejka opustoszała, miejsce stało się wolne, a postać nadal miała cel zeznaje.
- **Propozycja**  Przy wycofaniu wezwania odwołać odpowiadający mu cel i trasę, tak aby postać mogła wrócić do planu dnia.

### P-946 · Pokaz „Ostatni Termin (18+)” · Zeznanie z innego zdarzenia może wejść do akt bieżącej sprawy

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): najpierw liczy się to, co dotyczy sprawy: ofiara, miejsce i czas, coś wsypanego przy otruciu, broń. Reszta zostaje w protokole, ale nikogo nie obciąża.

- **Kod**  [sledztwo.js:97–101](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/sledztwo.js#L97-L101) · [przesluchanie.js:60–63](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/przesluchanie.js#L60-L63) · [przesluchanie.js:78–86](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/przesluchanie.js#L78-L86)
- **Przyczyna i skutek**  Wybór zeznania bierze najwyżej punktowane wspomnienie z szerokiego okna czasowego. Nie wiąże go z badaną ofiarą, miejscem ani powiązanym zdarzeniem. Następnie wskazanie liczy się w bieżącym werdykcie.
- **Potwierdzenie**  Próba z hałasem z miejsca sprawy i wcześniejszą kradzieżą innej osobie w korytarzu zwróciła nazwisko z tej kradzieży.
- **Propozycja**  Łączyć zeznania z konkretną sprawą. Traktować niepowiązane wspomnienia jako tło i nie zwiększać nimi obciążenia.

### P-947 · Pokaz „Ostatni Termin (18+)” · Protokół na żywo pomija dowody uwzględniane w werdykcie

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): protokół liczy obciążenie tą samą funkcją co werdykt i podpisuje je „w tej chwili”.

- **Kod**  [przesluchanie.js:25–28](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/przesluchanie.js#L25-L28) · [sledztwo.js:102–111](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/sledztwo.js#L102-L111)
- **Przyczyna i skutek**  Podgląd wywołuje obciaz bez funkcji dopisującej odciski, rysopisy, ślady w szatni i informacje o unikaniu przesłuchania. Werdykt przekazuje tę funkcję.
- **Potwierdzenie**  W próbie sprawa z samymi odciskami nie miała podsumowania obciążenia w protokole, podczas gdy odczyt z regułą werdyktu wskazał podejrzanego.
- **Propozycja**  Udostępnić podglądowi tę samą funkcję liczącą, z datą lub oznaczeniem, że stan może jeszcze się zmienić.

### P-948 · Pokaz „Ostatni Termin (18+)” · Czasowo nieobecny świadek wypada z kolejki przed powrotem do budynku

> ❌ **Nieprawdziwe** (sprawdzone 2026-12-31): nikt w grze nie wychodzi na chwilę. „Nieobecny” znaczy, że osoba wyszła do domu, nie żyje, jest zatrzymana albo jeszcze nie przyszła, a takiej się nie wzywa.

- **Kod**  [przesluchanie.js:97–103](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/przesluchanie.js#L97-L103)
- **Przyczyna i skutek**  Krok usuwa oczekującego bezpowrotnie, kiedy oznaczenie away jest ustawione. Przerwa tymczasowa może zostawić pustą kolejkę i od razu zakończyć przesłuchania.
- **Potwierdzenie**  W próbie jedyny oczekujący stał się nieobecny na jeden krok. Wezwanie zniknęło i sprawa weszła do werdyktu, zanim postać miała szansę wrócić.
- **Propozycja**  Rozróżniać śmierć, trwałe opuszczenie budynku i czasowe wyjście. W trzecim przypadku wstrzymać wezwanie do powrotu lub jawnego upływu limitu.

### P-949 · Pokaz „Ostatni Termin (18+)” · Przerwane okno przesłuchania może zablokować kolejkę

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): gdy okno zniknie przed końcem, policjant pyta od nowa albo woła następnych.

- **Kod**  [przesluchanie.js:103–107](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/przesluchanie.js#L103-L107) · [gra.js:130–137](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/gra.js#L130-L137)
- **Przyczyna i skutek**  Po otwarciu okna stan rozm oznacza aktywną rozmowę. Od tej chwili krok pomija limit czasu nawet wtedy, gdy okno zniknie przed ostatnią odpowiedzią.
- **Potwierdzenie**  W kontrolowanej próbie symulującej przerwane okno przesłuchanie gracza nadal blokowało kolejkę po 300 sekundach i po przekroczeniu końcowej godziny.
- **Propozycja**  Powiązać bieżące wezwanie z konkretnym oknem dialogu. Zamknięcie lub zastąpienie okna powinno anulować, wznawiać albo kończyć przesłuchanie według reguły gry.

### P-950 · Pokaz „Ostatni Termin (18+)” · Wskazanie niedostępnego świadka alibi zostaje bez wyniku

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): alibi dostaje wynik „nie ma jak zapytać” i wpis w protokole. Nie szkodzi to graczowi ani mu nie pomaga.

- **Kod**  [przesluchanie.js:32–38](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/przesluchanie.js#L32-L38) · [przesluchanie.js:65–72](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/przesluchanie.js#L65-L72)
- **Przyczyna i skutek**  Weryfikacja alibi zapisuje identyfikator osoby i ignoruje odrzucenie wezwania. Pole odpowiedzi uzupełnia się wyłącznie w jej scenariuszu przesłuchania.
- **Potwierdzenie**  W próbie alibi gracza wskazało postać, która zdążyła opuścić budynek. Rekord alibi powstał, wezwania nie było, a odpowiedź pozostała pusta.
- **Propozycja**  Po odrzuconym wezwaniu zaznaczyć, że świadka nie można przesłuchać, lub umożliwić wybór zastępczy.

### P-951 · Pokaz „Ostatni Termin (18+)” · Niedoręczone wezwanie gracza może przetrzymać całą kolejkę do końca dnia

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): po 10 minutach niedoręczone wezwanie wygasa bez kary. Oprócz tego osoba za graczem w kolejce też ma swój limit czekania.

- **Kod**  [przesluchanie.js:98–105](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/przesluchanie.js#L98-L105)
- **Przyczyna i skutek**  Licznik prób gracza rośnie dopiero wtedy, kiedy policjant podejdzie, albo gdy gracz otrzyma kolej i nie wejdzie. Limit oczekiwania 90 sekund dotyczy tylko NPC.
- **Potwierdzenie**  Przy braku dojścia policjanta do gracza zegar wezwania urósł do 1000 sekund, licznik prób pozostał na 0, a sprawa wciąż czekała.
- **Propozycja**  Uruchamiać ograniczenie czasu od wezwania, z osobnym wynikiem dla niedoręczenia i świadomego niestawienia się.

### P-952 · Pokaz „Ostatni Termin (18+)” · Sprawa ogłoszona jako otwarta jest zamykana po odjeździe

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): taka sprawa jest zawieszona, a nie zamknięta. Policja sama nie wraca, ale u portiera nadal można wskazać sprawcę z tropów.

- **Kod**  [sledztwo.js:105–113](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/2efa3ead5345ddb26249db0f614cb46216491648/pokazy/szkola/src/sledztwo.js#L105-L113)
- **Przyczyna i skutek**  Po werdykcie bez dowodów kod informuje, że sprawa pozostaje otwarta. Zakończenie odjazdu ustawia jej zam na true także w tej gałęzi, wykluczając ją z dalszej obsługi.
- **Potwierdzenie**  W próbie werdykt bez wskazania oraz odjazd oznaczyły jedyną sprawę jako zamkniętą bez ponownego wezwania.
- **Propozycja**  Rozróżnić wynik rozwiązany i zawieszony z braku dowodów. Otwierać zawieszoną sprawę dopiero po dopisaniu nowego dowodu lub przy jawnym żądaniu.

**Zakres i weryfikacja pakietu P-910–P-952**

- P-910–P-940 opisują 31 przypadków odtworzonych na wersji 0.7.0. P-941–P-952 opisują 12 przypadków z modułu przesłuchań i jego integracji w wersji 0.8.0. Ustalenia potwierdzono w izolowanych próbach JavaScript w Node.js na funkcjach ze wskazanych commitów. Wybrane próby fizyki używały lokalnej biblioteki Three.js r186. Pełnego przejścia pokazu w przeglądarce ani obrazu z rzeczywistej wersji renderera nie weryfikowano.
- Porównanie [0.7.0](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/af7979fb2060dc76daab0f5afacb487ed0600c9f) z [0.8.0](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/2efa3ead5345ddb26249db0f614cb46216491648) wykazało zmianę 16 plików. W głównym pliku gry nadal występuje ten sam odczyt uszkodzonego checkpointu i kwoty długu. Fragmenty menu kurtki oraz reset dzienny w module uczelni także nie zmieniły się.
