# Audyt pokazu „Ostatni Termin (18+)” · P-953–P-977

Pokaz w katalogu `pokazy/szkola/`, badane wersje **0.8.1 i 0.12.1**. Kontrola regresji i aktualizacji. Wyniki ponownych prób, również w Chromium, znajdują się na końcu. Linki przy zgłoszeniach wskazują badane commity.

- P-953–P-965 · wersja 0.8.1
- P-966–P-977 · wersja 0.12.1

## Stan napraw

Zgłoszenia sprawdza i naprawia Claude. Wynik jest pod nagłówkiem zgłoszenia: ✅ prawdziwe i naprawione, ❌ nieprawdziwe (z powodem), ⏸ do decyzji właściciela.

- 2026-12-31 (0.12.2): 25 zgłoszeń, prawdziwych 25 (w tym naprawione wcześniej: 0, w grze niewystępujące, tylko zabezpieczone: 2), nieprawdziwych 0. Do decyzji: 0. Poprawki sprawdzono próbami w Chromium na uruchomionej grze.

### P-953 · Pokaz „Ostatni Termin (18+)” · Aktualizacja odcisku planu odrzuca zniszczenia zapisane przed wersją 0.8.1

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): gracz dostaje komunikat, że zniszczenia ze starszej wersji się nie wczytały. Przeniesienie ich nie ma sensu, bo budynek zmienił się od tamtej pory (np. fortepian) i numery znaczyłyby inne rzeczy.

- **Kod**  [szkody.js:10–15](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/szkody.js#L10-L15) · [szkody.js:25–34](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/szkody.js#L25-L34) · [gra.js:146](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/gra.js#L146)
- **Przyczyna i skutek**  Algorytm odcisku zmienił się z długości nazw mebli na ich znaki, ale format szkód pozostał v: 1. Przy niezgodności odcisku szkody są odrzucane, a odczyt gry ignoruje zwrócone false.
- **Potwierdzenie**  Ten sam testowy układ przed i po zmianie dał odciski 2220348221 i 4223386741. Aktualny odczyt odrzucił poprzedni zapis tego samego układu.
- **Propozycja**  Wersjonować odcisk planu. Dla znanych dawnych układów umożliwić jednoznaczną migrację, a w pozostałych pokazywać komunikat o pominięciu szkód.

### P-954 · Pokaz „Ostatni Termin (18+)” · Strop nie zasłania osoby przed aparatem

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): strop zasłania, a nad schodami nie.

- **Kod**  [gra.js:40–42](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/gra.js#L40-L42) · [aparat.js:11–21](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/aparat.js#L11-L21)
- **Przyczyna i skutek**  Test widoczności bada ściany pionowe i płaszczyzny drzwi. Nie przecina poziomej płyty między kondygnacjami, więc kadr skierowany w górę lub w dół może dostać nazwisko osoby ukrytej za stropem.
- **Potwierdzenie**  Odcinek przecinający wysokość pełnej płyty przeszedł jako niezasłonięty, gdy nie przecinał ściany ani drzwi. Próba dotyczy funkcji widoczności, bez obrazu WebGL.
- **Propozycja**  Dodać przecięcie z płytą kondygnacji, z uwzględnieniem otworów, schodów i krawędzi budynku.

### P-955 · Pokaz „Ostatni Termin (18+)” · Pożar rozpoczynający się podczas wygaszania ekranu nie blokuje przewijania

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): warunki sprawdzają się drugi raz tuż przed startem przewijania.

- **Kod**  [gra.js:165–166](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/gra.js#L165-L166) · [gra.js:195–198](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/gra.js#L195-L198)
- **Przyczyna i skutek**  Blokady są sprawdzane przed wygaszeniem. Odroczony callback ustawia skDo bez ponownej kontroli, choć świat między tymi zdarzeniami nadal działa.
- **Potwierdzenie**  Po zatwierdzeniu przewijania i pojawieniu się ognia przed wykonaniem callbacku wartość skDo została ustawiona na godzinę celu.
- **Propozycja**  Sprawdzać wspólną funkcję warunków przy żądaniu oraz tuż przed uruchomieniem przewijania. Zwolnić wygaszenie, gdy pojawi się blokada.

### P-956 · Pokaz „Ostatni Termin (18+)” · Ewakuacja podczas przewijania dostaje informację o braku ognia

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): alarm dostaje prawdziwy stan ognia, a pożar i alarm przerywają przewijanie z komunikatem.

- **Kod**  [gra.js:149–153](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/gra.js#L149-L153) · [alarm.js:9–10](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/alarm.js#L9-L10)
- **Przyczyna i skutek**  Przewijanie wywołuje krok alarmu z argumentem false i nie aktualizuje postępu pożaru. Jeśli stan ognia zmieni się po rozpoczęciu przewijania, alarm liczy okres zbiórki jak po ugaszeniu.
- **Potwierdzenie**  W kontrolowanej próbie do modułu alarmu trafiło false pomimo aktywnego ognia w świecie testowym.
- **Propozycja**  Przekazywać rzeczywisty stan ognia i przerywać przewijanie, gdy pojawi się alarm lub aktywny pożar.

### P-957 · Pokaz „Ostatni Termin (18+)” · Krok przewijania zakończony wezwaniem gracza nie wlicza ostatniego kroku do potrzeb

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): potrzeby liczą się z różnicy zegara.

- **Kod**  [gra.js:149–153](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/gra.js#L149-L153)
- **Przyczyna i skutek**  Licznik skN zapisuje indeks pętli po wykonaniu kroku, a przeliczanie potrzeb używa go jako liczby wykonanych kroków.
- **Potwierdzenie**  Wezwanie w pierwszym kroku przesunęło zegar o sekundę symulacji, a do wszystkich czterech potrzeb dopisano 0.
- **Propozycja**  Naliczanie potrzeb oprzeć na rzeczywistej różnicy zegara lub liczbie ukończonych kroków, również po przerwaniu.

### P-958 · Pokaz „Ostatni Termin (18+)” · Zmiana języka może przywrócić okno, które zostało już zastąpione

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): nowe okno kasuje sposób odświeżania poprzedniego.

- **Kod**  [okna.js:35–41](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/okna.js#L35-L41) · [telefon.js:25–26](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/telefon.js#L25-L26)
- **Przyczyna i skutek**  Ogólna funkcja open uruchamia sprzątanie poprzedniego widoku, lecz zachowuje jego funkcję redr. Jeśli nowy widok jej nie nadpisze, zmiana języka renderuje poprzednie okno.
- **Potwierdzenie**  Pytanie zastąpiono innym oknem przez open. Po relang ponownie aktywne było pytanie, które warstwa UI wcześniej odwołała.
- **Propozycja**  Przy zmianie właściciela okna wyczyścić render językowy razem z zegarem i przekazać nowy renderer przy otwieraniu widoku.

### P-959 · Pokaz „Ostatni Termin (18+)” · Rozliczenie wcześniejszej odpowiedzi zamyka nowsze pytanie

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): odpowiedź zamyka tylko swoje pytanie.

- **Kod**  [telefon.js:25–26](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/telefon.js#L25-L26) · [okna.js:35–38](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/okna.js#L35-L38)
- **Przyczyna i skutek**  Po kliknięciu odpowiedzi opóźniona funkcja zamyka każde aktywne okno o identyfikatorze odpowiedz. Sprawdza dzień, ale nie tożsamość wystąpienia pytania.
- **Potwierdzenie**  W próbie udzielono odpowiedzi A i przed upływem 900 ms wyświetlono pytanie B. Callback A zamknął B i anulował jego licznik.
- **Propozycja**  Zamknąć wyłącznie okno należące do rozliczanego pytania, używając jego identyfikatora wystąpienia.

### P-960 · Pokaz „Ostatni Termin (18+)” · Pauza nadal pozwala kontaktowi z NPC przesunąć gracza

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): w pauzie krok ruchu się nie wykonuje.

- **Kod**  [gra.js:158–162](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/gra.js#L158-L162) · [gra.js:198–200](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/gra.js#L198-L200)
- **Przyczyna i skutek**  Ruch dostaje 0 sekund, ale i tak uruchamia pełne rozpychanie brył gracza i NPC. Ta korekta pozycji nie zależy od czasu klatki.
- **Potwierdzenie**  Przy otwartym menu gracz na współrzędnej X = −0,26 przesunął się do −0,02 po jednym ruch(0), w kierunku ściany.
- **Propozycja**  W stanie pauzy ominąć krok ruchu. Alternatywnie oddzielić od niego odczyt danych do UI i skorygować ściany po rozpychaniu postaci.

### P-961 · Pokaz „Ostatni Termin (18+)” · Mop rejestruje zebraną wodę, choć cienka warstwa pozostaje bez zmian

> ✅ **Prawdziwe w kodzie, w grze nie występuje; zabezpieczone** (0.12.2, 2026-12-31): nikt nie używał tego wyniku. Funkcja zwraca teraz ubytek wody w metrach sześciennych.

- **Kod**  [woda.js:31–34](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/woda.js#L31-L34)
- **Przyczyna i skutek**  Wynik wycierania sumuje część oryginalnej wysokości niezależnie od tego, jaką wysokość faktycznie zapisano po operacji.
- **Potwierdzenie**  Po przeciągnięciu mopa po próbce o wysokości 0,0014 m funkcja zwróciła dodatnią ilość, a wysokość próbki była identyczna.
- **Propozycja**  Liczyć rzeczywistą różnicę wysokości z powierzchnią komórki albo jasno zwracać miarę wilgoci zamiast ilości zebranej wody.

### P-962 · Pokaz „Ostatni Termin (18+)” · Ponowne zapalenie mebla przywraca pełny zapas paliwa

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): nadpalony mebel zapala się z tym, co mu zostało.

- **Kod**  [zniszczenia.js:74–78](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/zniszczenia.js#L74-L78) · [szkody.js:19–23](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/szkody.js#L19-L23)
- **Przyczyna i skutek**  Zapalenie ustawia left na początkowe fuel przy każdym wejściu. Odtworzony, częściowo spalony albo wcześniej ugaszony mebel odzyskuje paliwo.
- **Potwierdzenie**  Próba ponownego zapalenia mebla z 5 jednostkami pozostałego paliwa przy 100 początkowych zmieniła left na 100.
- **Propozycja**  Inicjalizować paliwo tylko przy tworzeniu mebla. Przy ponownym zapaleniu używać pozostałego paliwa i osobno przechowywać stan płomienia.

### P-963 · Pokaz „Ostatni Termin (18+)” · Osoba kupująca jedzenie w pełnym bufecie wykonuje ścieżkę picia

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): bez stolika osoba je na stojąco, z tym samym skutkiem co przy stoliku. Działa też to, co ktoś dosypał do zupy; wcześniej na stojąco ginęło.

- **Kod**  [ludnosc.js:158–160](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/ludnosc.js#L158-L160)
- **Przyczyna i skutek**  Przy braku miejsc kod rozpoznaje zamówienie, ale wybiera tę samą gałąź picia na stojąco dla jedzenia i napoju. Zmienia pragnienie i sen, pomijając głód.
- **Potwierdzenie**  Osoba zamówiła jedzenie przy braku stolika. Po końcowym kroku pragnienie spadło do 0, a poziom głodu pozostał równy 0,8.
- **Propozycja**  W wariancie bez stolika wybrać odpowiednią animację i stosować ten sam efekt zamówienia co przy miejscu siedzącym.

### P-964 · Pokaz „Ostatni Termin (18+)” · Kolejka bufetu zachowuje wpis, gdy dojście do miejsca się nie powiedzie

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): nieudane dojście usuwa z kolejki od razu.

- **Kod**  [ludnosc.js:85–88](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/ludnosc.js#L85-L88) · [ludnosc.js:101–104](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/ludnosc.js#L101-L104) · [ludnosc.js:158–160](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/ludnosc.js#L158-L160)
- **Przyczyna i skutek**  NPC trafia do kolejki przed obliczeniem trasy. Gdy wyszukanie drogi zwraca false, start celu czyści jego kroki i cel, lecz pozostawia wpis w kolejce.
- **Potwierdzenie**  Po nieudanej trasie kolejka nadal zawierała jedną osobę, mimo że jej cel został wyzerowany.
- **Propozycja**  Dodawać rezerwację i wpis po udanym uruchomieniu celu albo usuwać oba przy niepowodzeniu drogi.

### P-965 · Pokaz „Ostatni Termin (18+)” · Bufet może wydać zamówienie osobie martwej pozostawionej na początku kolejki

> ✅ **Prawdziwe częściowo, naprawione** (0.12.2, 2026-12-31): umierająca osoba już wcześniej wychodziła z kolejki, ale nieprzytomna w niej zostawała. Teraz kolejka czyści się przed każdym krokiem.

- **Kod**  [ludnosc.js:158–160](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/06688875458c1c865c178b14acd9484413ce51dc/pokazy/szkola/src/ludnosc.js#L158-L160)
- **Przyczyna i skutek**  Przed wydaniem zamówienia krok sprawdza trasę oczekującego i dostępność pracownika. Nie weryfikuje stanu osoby, której ma wydać zamówienie.
- **Potwierdzenie**  Po podstawieniu pozostałego w kolejce wpisu martwej postaci licznik przekroczył próg, a zdarzenie wydania zostało zgłoszone.
- **Propozycja**  Oczyszczać kolejkę z niesprawnych uczestników przed przesuwaniem kolejki i rozliczaniem zamówień.

## Pokaz „Ostatni Termin (18+)” — kontrola wersji 0.12.1

Badana wersja [4fde04f](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/4fde04fc4d9638c51690816e420d56b451c399dc).

### P-966 · Pokaz „Ostatni Termin (18+)” · Zdjęcie może przypisać czyn spoza kadru i z innej sprawy

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): zdjęcie pamięta, komu, gdzie i kiedy ktoś coś zrobił; dowodem jest tylko czyn z tej sprawy. Przyczyną „setek metrów” były czyny z poprzednich dni o późniejszej godzinie; teraz liczy się też dzień.

- **Kod**  [dowody.js:10–18](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/dowody.js#L10-L18)
- **Przyczyna i skutek**  Metadane zdjęcia szukają ostatniego czynu danej osoby wyłącznie po identyfikatorze i dolnym ograniczeniu czasu. Nie porównują pomieszczenia, współrzędnych ani ofiary.
- **Potwierdzenie**  W próbie osoba obecna w kadrze dostała znacznik czynu za zdarzenie dotyczące innej postaci, oddalone o setki metrów.
- **Propozycja**  Zapisywać identyfikator i położenie zdarzenia. Uznawać zdjęcie za dowód czynu dopiero, gdy pasuje do sprawy oraz przedstawia jego miejsce.

### P-967 · Pokaz „Ostatni Termin (18+)” · Zdjęcie sprzed prawie dwóch i pół minuty jest kategorycznym alibi

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): alibi jest pewne tylko wtedy, gdy nie dało się dobiec na miejsce. Inaczej słabnie z czasem i policjant to mówi.

- **Kod**  [dowody.js:14–18](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/dowody.js#L14-L18) · [dowody.js:35–37](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/dowody.js#L35-L37)
- **Przyczyna i skutek**  Poza miejscem sprawy wystarcza odstęp poniżej 150 sekund. Kod nie sprawdza czasu dojścia do miejsca zdarzenia i traktuje każdą taką fotografię jako potwierdzenie.
- **Potwierdzenie**  Zdjęcie osoby w innym pokoju 149 sekund przed zdarzeniem natychmiast dało −0,6 punktu obciążenia.
- **Propozycja**  Osłabiać wartość alibi z odległością czasową. Gdy przejście było możliwe, opisywać zdjęcie jako informację o miejscu w chwili fotografii.

### P-968 · Pokaz „Ostatni Termin (18+)” · Późniejsze zdjęcie obniża wagę wcześniejszego zdjęcia czynu z tej samej sprawy

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): kto jest na zdjęciu samego czynu, temu inne zdjęcie nie pomoże.

- **Kod**  [dowody.js:16–18](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/dowody.js#L16-L18) · [dowody.js:34–38](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/dowody.js#L34-L38)
- **Przyczyna i skutek**  Wagi zdjęcia czynu i alibi sumują się bez pogodzenia sprzeczności, nawet gdy fotografie są z kolejnych chwil i dają się pogodzić zwykłym przejściem między pokojami.
- **Potwierdzenie**  Zdjęcie czynu dodało 1,1, a zdjęcie tej samej osoby z sąsiedniego pokoju dwie sekundy później odjęło 0,6. Sama różnica może zbić wynik poniżej progu 0,95.
- **Propozycja**  Porównywać znaczniki czasu, odległość i wiarygodność. Przy dowodzie samego czynu uznać późniejszą lokalizację za osobne zdarzenie.

### P-969 · Pokaz „Ostatni Termin (18+)” · Puste zdjęcie przyjęte jako wskazówka można wielokrotnie przedkładać

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): puste zdjęcie też trafia do rejestru.

- **Kod**  [dowody.js:14–18](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/dowody.js#L14-L18)
- **Przyczyna i skutek**  Zdjęcie bez widocznych osób dodaje obecność gracza, lecz wraca przed wpisaniem identyfikatora zdjęcia do rejestru. Wykrywanie powtórzeń patrzy wyłącznie na ten rejestr.
- **Potwierdzenie**  Dwa wywołania z tą samą fotografią dały dwa wpisy obecności i zero wpisów rejestru zdjęć. Waga obecności jest deduplikowana później.
- **Propozycja**  Nadać każdej fotografii stabilny identyfikator. Rejestrować również zdjęcia przyjęte wyłącznie jako informację o fotografie.


### P-970 · Pokaz „Ostatni Termin (18+)” · Niesprawny strażak może nadal używać gaśnicy

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): nieprzytomny, leżący albo martwy strażak przestaje gasić.

- **Kod**  [straz.js:39–43](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/straz.js#L39-L43)
- **Przyczyna i skutek**  Krok strażaka wyklucza oddalenie i ręczne sterowanie, lecz pomija stan nieprzytomności, śmierci i ragdolla. Zapamiętane stanowisko pozostaje aktywne.
- **Potwierdzenie**  Po oznaczeniu strażaka jako martwego, z ragdollem oraz zapamiętanym celem, funkcja nadal raz wywołała gaszenie.
- **Propozycja**  Wycofywać stanowisko przy utracie sprawności i używać spójnego warunku aktywności przed ruchem oraz akcją.

### P-971 · Pokaz „Ostatni Termin (18+)” · Wyschnięty znak może pozostawać zajęty przez niepowiązane kałuże

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): gdy nie ma wolnego znaku, sprzątaczka najpierw zbiera suchy.

- **Kod**  [dyzur.js:32–41](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/dyzur.js#L32-L41)
- **Przyczyna i skutek**  Sprzątaczka wykrywa suche znaki, ale odbiera je tylko wtedy, gdy lista kałuż do wyczyszczenia jest pusta. Nowa, odległa plama ma zawsze pierwszeństwo, nawet gdy nie można jej już oznaczyć.
- **Potwierdzenie**  Przy suchym znaku i odległej kałuży krok rozpoczął wycieranie kałuży i pozostawił suchy znak na podłodze, bez rezerwacji odbioru.
- **Propozycja**  Uwzględnić odzyskanie suchego znaku w tej samej kolejce priorytetów, szczególnie gdy wolne znaki się skończyły.

### P-972 · Pokaz „Ostatni Termin (18+)” · Poranny reset umywalki zachowuje stan zgłoszenia i rezerwacji dozorcy

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): rano zerują się wszystkie pola umywalki.

- **Kod**  [woda.js:24–26](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/woda.js#L24-L26) · [dyzur.js:33–42](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/dyzur.js#L33-L42)
- **Przyczyna i skutek**  Reset zlewu zeruje przepływ i korek, ale pomija pola wie, ktos, niesie i nT. Następna zmiana może odziedziczyć informacje z poprzedniego dnia.
- **Potwierdzenie**  Po osuszeniu testowa umywalka nadal miała wie = true i ktos z identyfikatorem wczorajszego dozorcy.
- **Propozycja**  Zerować wszystkie pola związane z naprawą zlewu w jednym miejscu wraz z porannym resetem.

### P-973 · Pokaz „Ostatni Termin (18+)” · Wznowienie ostatniego dnia przywraca świeżą żałobę po wcześniejszych ofiarach

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): dzień, w którym wydział się dowiedział, jest w zapisie, a wczytana wiadomość nie psuje nastroju drugi raz.

- **Kod**  [zaloba.js:9–13](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/zaloba.js#L9-L13) · [zaloba.js:20–30](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/zaloba.js#L20-L30) · [stan.js:6–11](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/stan.js#L6-L11)
- **Przyczyna i skutek**  Data w module żałoby pozostaje w pamięci, a checkpoint nie zapisuje daty ofiar. Świeża sesja rekonstruuje ją jako poprzedni dzień niezależnie od tego, kiedy doszło do zdarzenia.
- **Potwierdzenie**  W próbie ten sam przyjaciel miał po odczycie czwartego dnia obciążenie 0,54, obliczone jak dla świeżej straty. Dla straty od pierwszego dnia wzór daje 0,12.
- **Propozycja**  Zapisywać dzień zdarzenia albo ujawnienia śmierci i używać go we wszystkich ścieżkach wznawiania.

### P-974 · Pokaz „Ostatni Termin (18+)” · Dwukrotne wygaszenie tego samego znicza usuwa inny znicz z listy

> ✅ **Prawdziwe w kodzie, w grze nie występuje; zabezpieczone** (0.12.2, 2026-12-31): każdy znicz gaśnie w grze raz. Drugie wywołanie nic już nie robi.

- **Kod**  [zaloba.js:18–20](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/zaloba.js#L18-L20)
- **Przyczyna i skutek**  Operacja używa wyniku indexOf jako indeksu splice bez sprawdzenia, czy znicz nadal należy do listy. Indeks −1 usuwa ostatni aktywny wpis.
- **Potwierdzenie**  Wywołanie zgas na już nieobecnym wpisie usunęło z listy jedyny inny znicz.
- **Propozycja**  Kończyć operację bez zmian, jeśli wpisu nie ma w rejestrze, i sprawdzać to przed modyfikacją modelu i rezerwacji.


### P-975 · Pokaz „Ostatni Termin (18+)” · Ta sama kałuża jest wykrywana lub pomijana zależnie od położenia wobec kafelków

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): najpierw łączą się kafelki, potem sprawdza się wielkość całej plamy.

- **Kod**  [woda.js:38–41](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/woda.js#L38-L41) · [dyzur.js:37–39](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/dyzur.js#L37-L39)
- **Przyczyna i skutek**  Detektor odrzuca każdy kafelek z mniej niż trzema mokrymi komórkami, zanim połączy sąsiadujące kafelki. Przecinająca granicę plama może zniknąć z listy dla sprzątaczki.
- **Potwierdzenie**  Cztery sąsiadujące komórki po 1 cm wody dały jedną kałużę wewnątrz kafelka i zero kałuż po przesunięciu układu na granicę dwóch kafelków.
- **Propozycja**  Łączyć sąsiadujące komórki lub niepuste kafelki najpierw, a minimalny rozmiar sprawdzać dopiero dla całej plamy.

### P-976 · Pokaz „Ostatni Termin (18+)” · Wykrywanie głębokości obejmuje próbki poza zadanym promieniem

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): liczy się prawdziwa odległość od punktu.

- **Kod**  [woda.js:36–37](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/woda.js#L36-L37) · [dyzur.js:22–25](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/dyzur.js#L22-L25)
- **Przyczyna i skutek**  Promień jest zaokrąglany w górę do liczby komórek, a test koła używa tej zaokrąglonej wartości. Pomija dokładne współrzędne środka i odległość w jednostkach świata.
- **Potwierdzenie**  Dla promienia 0,39 m funkcja zwróciła głębokość 0,01 m z komórki oddalonej o około 0,50 m, mimo braku wody wewnątrz koła.
- **Propozycja**  Używać zaokrąglenia tylko do ograniczenia pętli. Dla każdej badanej komórki liczyć rzeczywistą odległość od punktu.

### P-977 · Pokaz „Ostatni Termin (18+)” · Zdjęcie dodane po zakończeniu kolejki może zmienić werdykt bez wezwania świadków

> ✅ **Prawdziwe, naprawione** (0.12.2, 2026-12-31): zdjęcia przyjmuje się do końca przesłuchań, a potem policjant mówi, że za późno.

- **Kod**  [dowody.js:14–18](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/dowody.js#L14-L18) · [sledztwo.js:108–113](https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/4fde04fc4d9638c51690816e420d56b451c399dc/pokazy/szkola/src/sledztwo.js#L108-L113)
- **Przyczyna i skutek**  Dodanie fotografii zasila wagi niezależnie od fazy sprawy. Poza stanem pyta kod nie kieruje osób ze zdjęcia do kolejki.
- **Potwierdzenie**  W stanie werdykt zdjęcie z jedną osobą podniosło jej wagę o 1,1 i zostało przyjęte jako dowód, chociaż wezwania nie uruchomiono.
- **Propozycja**  Zamknąć przyjmowanie po rozpoczęciu werdyktu lub wrócić do zbierania dowodów, jeśli nowa fotografia dodaje wezwania.


**Ponowna kontrola po aktualizacji do 0.12.1**

- P-953–P-965 powstały na 0.8.1. P-966–P-977 opisują wyniki prób na [0.12.1](https://github.com/michalstankiewicz4-cell/GameLaboratory/commit/4fde04fc4d9638c51690816e420d56b451c399dc). Porównanie wykazało pięć kolejnych commitów i 48 zmienionych ścieżek, w tym 37 modułów JS pokazu.
- Chromium uruchomiło pełną scenę z Three.js r180 i 171 postaciami. Wykonano 25 próbek czasu, po pięć w każdym dniu, oraz próby uruchomienia gry, wczytania, przewijania i aparatu. Nie rozegrano całego tygodnia minuta po minucie. Głosy z lokalnego modelu wyłączono w kopii testowej. Wszystkie 51 modułów JS wymienionych w dokumentacji przeszło kontrolę składni w trybie ES modules. Statyczne importy pomiędzy nimi mają istniejące cele. Testy celowane wykonano dla części ścieżek, w tym wszystkich sześciu nowo dodanych modułów.
- **P-854 i P-937** · wadliwe pola znane i jawne nie przerwały wczytania w Chromium. P-937 opisuje tę samą przyczynę co P-854.
- **P-857 i P-876** · anulowanie zdjęcia pozostawiło pustą galerię, a odczyt zdrowia zwrócił 70 HP, zgodnie z wartością zapisaną po przejściu dnia. Zwykłe usunięcie jedynego zdjęcia utrwaliło pustą listę.
- **P-865** · zwykły skok o 180 sekund dotarł do celu i przywrócił tempo 1. **P-956 i P-957** · ponowione w izolacji. Krok alarmu nadal dostaje false, a pierwsze wezwanie po kroku przewijania pominęło wzrost potrzeb.
- **P-958 i P-959** · potwierdzone w Chromium. Zmiana języka wskrzesiła zastąpione okno A. Odroczony callback odpowiedzi A zamknął aktywne B.
