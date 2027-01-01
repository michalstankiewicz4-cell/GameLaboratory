# Pokazy

Dwadzieścia osobnych scen w przeglądarce, zrobionych przez Claude'a w grudniu 2026 (większość powstała jako artefakty).

**Osobne projekty w osobnym folderze** (właściciel, 2026-12-24), tak jak [`kraina-wulkanu/`](../kraina-wulkanu/README.md): nic tu nie korzysta
z plików GameLaboratory, a GameLaboratory z niczego stąd. Pokazy mają własny wygląd i własne three.js (r188 w `lib/three-0.188/`).
Glob i widok „UI” na stronie startowej tylko do nich prowadzą (wpisy w `js/start/globe/places.js` i `ui/data/catalog.js`, kategoria „Pokazy”), w nowym oknie.

Skopiowane z poligonu (Tornado.io `9857342`) 2026-12-28 („Krew w powiększeniu” osobno, tego samego dnia; dalej rozwijana już tylko tutaj). Różnice wobec kopii: nazwy zapisów w przeglądarce (`gameLab.pokazy.…`), adresy w opisie,
`buduj.mjs` zamiast `buduj.py` i bez skryptów w Pythonie, bo repozytorium jest tylko w JavaScripcie. Skrypty są w historii git: commit `75565ae`.

Wersje (0.221.3): każdy pokaz ma swoją w `ui/data/versions.js` (jak laboratoria: y — nowa funkcja, z — poprawka), a zmiany są w [CHANGELOG.md](CHANGELOG.md).

Czcionki są w repozytorium: `lib/fonts/` (0.221.4), arkusz na rodzinę; licencje w głównym `LICENSE`. Pokazy niczego nie pobierają z internetu.

| Folder | Co to jest | Technika |
|---|---|---|
| [`pszczola/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/pszczola/) | Lot pszczoły: film i własne sterowanie | three.js |
| [`miod-i-sruby/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/miod-i-sruby/) | „Miód i Śruby”: film o dwójce prowadzącej kanał na YT | three.js, dźwięk z pliku |
| [`czlowiek/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/czlowiek/) | Człowiek: szkielet, ruch, tkanina, film i animacje | three.js |
| [`twarz/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/twarz/) | Twarz i mimika | three.js |
| [`pelikan/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/pelikan/) | Pelikan różowy z zachowaniami | three.js |
| [`golab/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/golab/) | Gołąb miejski ze stadkiem | three.js |
| [`dab/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/dab/) | Dąb od żołędzia, z tempem czasu i porami roku | three.js |
| [`mikroskop/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/mikroskop/) | Podział komórek i powstawanie tkanek; po polsku i angielsku | samo WebGL 2 |
| [`krew/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/krew/) | Krew w powiększeniu: krwinki czerwone, białe i trombocyty w rytmie serca, a w skali tysiąc razy mniejszej białka osocza; po polsku i angielsku | samo WebGL 2 |
| [`scp/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/scp/) | SCP w celi: SCP-953, lisica z dziewięcioma ogonami, SCP-999, pomarańczowy śluz, SCP-096 i SCP-131; przełącznik na kolejne; po polsku i angielsku | samo WebGL 2 |
| [`fobie/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/fobie/) | Fobie: potwory z lęków — Dziuplak (trypofobia), Gaśnik (lęk przed ciemnością), Zaokienny (lęk przed ogromem) i Krawcowa (lęk przed manekinami); po polsku i angielsku | samo WebGL 2 |
| [`szkola/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/szkola/) | „Ostatni termin” (18+): gra z widokiem z oczu, czarna komedia — tydzień na uczelni z ukrytym złoczyńcą; 150 osób z planem zajęć, celami, nastrojami, relacjami i pamięcią, wykłady z prawdziwą treścią, WF, alarmy, szatnia z numerkami, pułapki, walka i policja; po polsku i angielsku | three.js |
| [`billboard/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/billboard/) | „Billboard: 365 dni zimy”: gra z widokiem z oczu — zamarznięta autostrada, przeszukiwanie aut i pokój ukryty w billboardzie; śnieg narasta przez 365 dni; po polsku i angielsku | samo WebGL 2 |
| [`ziemia/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/ziemia/) | Ziemia w skali 1:1 | samo WebGL 2 |
| [`skraj-lasu/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/skraj-lasu/) | Spacer z kamerą nasobną: polana z domkiem i straszny las bez końca, zjawy zmieniające się w krzewy, twarze w korze, slajm, doba w 10 minut, pogoda, dźwięk przestrzenny; aparat z licznikiem anomalii, lis i dron | three.js, WebGPU |
| [`pikselowy-spacer/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/pikselowy-spacer/) | Pikselowy bohater na łące: chód, zamach mieczem, kamera za bohaterem, widok postaci głębia / izo, generator arkusza PNG z testem animacji, podpisami i zapisem wybranych klatek | samo WebGL 2 |
| [`swiat-z-funkcji/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/swiat-z-funkcji/) | „Świat z funkcji, kątów i powierzchni”: jaszczurka, drzewo i człowiek z samych wzorów, krok po kroku, z suwakami, przemiana drzewa w jaszczurkę, chód i bieg człowieka; po polsku i angielsku | samo WebGL 2 |
| [`siedem-sposobow/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/siedem-sposobow/) | „Siedem sposobów na kształt”: bryły bez ręcznego modelowania — z sił, z rosnącego brzegu, z reakcji i dyfuzji, z reguł, z hodowli, z rysunku i ze zdjęć; po polsku i angielsku | samo WebGL 2 |
| [`kreska/`](https://michalstankiewicz4-cell.github.io/GameLaboratory/pokazy/kreska/) | „Kreska”: ludzik z jednej linii wyrastającej z podłoża; film w pętli i zabawa z rysowaniem drogi; po polsku i angielsku | Canvas 2D |

## Układ folderu

- `index.html` — strona, `css/styl.css` — wygląd, `src/*.js` — kod w modułach ES (zaczyna plik wskazany na końcu `index.html`).
- `szkola/` to „Ostatni termin”, gra tylko dla dorosłych (właściciel, 2026-12-30: „jak Yandere Simulator, tylko w polskim klimacie”, wszyscy na uczelni są dorośli). Pod tym
  adresem była wcześniej gra „Szkoła: jeden dzień”; jej mechaniki przeszły tutaj, a ona została skasowana (właściciel, 2026-12-30; ostatni commit z nią: `35e05a6`). Zapis gry
  zostaje pod `gameLab.pokazy.studia.`. Kod w `src/`:
  - przewodnik i klawisze: [szkola/README.md](szkola/README.md), zasady i liczby: [szkola/docs/zasady.md](szkola/docs/zasady.md), budowa kodu: [szkola/docs/kod.md](szkola/docs/kod.md);
  - ten sam numer wersji stoi w `szkola/src/wersja.js` i `ui/data/versions.js` (pilnuje test).
- `lib/gra/` — części wspólne gier: `mysz.js` (rozglądanie się bez przeskoków, sposób z „Billboardu”) i `dev.js` z `dev.css` (menu deweloperskie pod Backspace: złoczyńca, dane
  osoby po najechaniu, pola widzenia i obrys miejsc do chodzenia); gra podaje dane, menu niczego w niej nie zmienia.
- `billboard/` to artefakt „Billboard: 365 dni zimy” (wersja 1798599434-e0cf), ułożony jak reszta: style z `index.html` są w `css/styl.css`, kod w `src/`. Zmienione tylko: czcionka
  Overpass z `lib/fonts/` zamiast z sieci, nazwy zapisów (`gameLab.pokazy.billboard.…`) i opis strony. Nie działa wprost z dysku, bo kod to moduły ES. Shadery nieba, światła
  i chmur (`billboard/src/kraina-glsl.js`) pochodzą z wersji WebGL 2 „Krainy wulkanu”. Zapis gry jest w przeglądarce, więc postęp z artefaktu na claude.ai tu nie przechodzi.
- `skraj-lasu/` jest w układzie, w jakim przyszedł: style w `index.html`, kod w `js/`. Od 0.2.0 (właściciel, 2026-12-31) rozwijany tutaj:
  - **Las bez końca.** Mapa świata (`world.js`: wysokość, cień koron, ścieżka, trawa) to okno 360 × 360 m zawijane wokół gracza; `streamMap` liczy ją kafelkami 11,25 m tam, dokąd
    idzie. Drzewa, paprocie, kamienie, kłody i pniaki sadzi `trees.js` w kwadratach 24 m, zawsze tak samo dla tych samych współrzędnych; siatka terenu idzie za kamerą.
    Na wschód od `GATE` (x ≈ −60) zostaje pierwotny las, łąka i domek.
  - **Ścieżki** (`sciezki.js`). Przed graczem rosną odcinki, czasem pętla z dwóch dróg, które się spotykają (ślepych nie ma), a za nim zostaje tylko ślad, którym przyszedł. W śladzie jest jeden objazd, więc powrót jest o ok. 20 m
    dłuższy od drogi w głąb; dawny kawałek zarasta.
  - **Zmiany tylko poza kadrem.** `hidden(x, z)` w `main.js` mówi, czego kamera nie widzi; ścieżki, drzewa i kafelki mapy zmieniają się wyłącznie tam.
  - **Zjawy** (`zjawy.js`). Zawsze jedna czeka za plecami gracza, 15–45 m od niego, i nigdy nie widać jej wprost (właściciel): `cover` pilnuje, żeby pnie zasłaniały 40–80% postaci,
    a `lurk` trzyma głowę (`wyglada`) i dłoń (`chwyt`) za pniem, z której strony by gracz nie patrzył. Postać i krzew to te same pędy w dwóch położeniach (`position` i `posB`).
    Nowa zjawa = wpis w `POSES` i `PLANTS`. Karta przyjmuje najwyżej 8 buforów wierzchołków, dlatego część danych jedzie w czwartych składowych.
  - **Twarze** (`faces.js`): 12 liczb na wyraz (`MINY`), jedna twarz naraz, co 28–60 s, 7,5–16 m od gracza; bliżej niż 5,5 m wsiąka w korę.
  - **Woda** (`world.js`: `river`, `bogAt`, `CROSS`; obraz `woda.js`). Rzeczka płynie wzdłuż poziomicy szumu, bagna leżą w kratce co 95 m, a lustro wody jest w drugiej mapie świata.
    Tam, gdzie ścieżka przecina nurt, stoi mostek albo bród.
  - **Gęstwina** (`zielen.js`). Gdy gracz jest w środku krzewu i liście zasłaniają mu kadr, `change()` w `main.js` zmienia las, ścieżki, pogodę i zjawy. Bez animacji (właściciel, 2027-01-01).
  - **Aparat** (`aparat.js`). Co jest na zdjęciu, wynika ze sceny: rzut na obraz, odległość i pnie po drodze. Nowa anomalia = wpis w `ANOMALIE` i warunek w `inFrame`. Licznik zapisuje
    `gameLab.pokazy.skraj-lasu.anomalie`.
  - **Lis** (`lis.js`, bryła `lis-cialo.js` z `scp/`, rzadsza siatka): zwykły lis z jednym ogonem; chód i galop z odwrotnej kinematyki. Znika, bo płaszczyzna przez oś pnia obcina to, co wybiegłoby z drugiej strony.
  - **Dron** (`dron.js`): DR-01 SCRIBE z laboratorium pojazdów, zbudowany od nowa z tych samych brył. Obraz na tablet to osobna mała klatka co ok. 0,12 s. Leci na 216 m (`TOP`); na czas lotu las sięga 160 m zamiast 126 (`forest.wide`), a dalej brzegi kadru zakrywa mgła.
  - **Doba i pogoda** (`pogoda.js`): 600 s na dobę, tor słońca dla 52° szerokości i połowy sierpnia, księżyc w pełni. Stany w `STATES`, przejścia płynne. Kierunek światła to
    `SUN` zmieniany w miejscu, a każda kaskada cienia dogania go osobno.
  - **Dźwięk** (`audio.js`): każdy odgłos ma miejsce w świecie (HRTF, `spot`). Ptaki milkną wieczorem po kolei, grają świerszcze, a nocą są tylko sowy; czasem trzepot albo
    kroki w liściach, które zamierają, gdy się na nie spojrzy.
- `pikselowy-spacer/` to jeden plik `index.html`, taki sam jak artefakt „Pikselowy spacer” (inna jest tylko nazwa zapisu); działa także otwarty wprost z dysku. Bohater jest
  bryłą SDF liczoną w shaderze i pikselizowaną, więc arkusz PNG powstaje dla dowolnego kierunku. W przeglądarce zapisuje tylko
  nazwę postaci i styl kierunków (`gameLab.pokazy.pikselowy-spacer.podpisy`).
- `swiat-z-funkcji/` to `index.html` z jaszczurką i drzewem (powstał jako artefakt „A World of Functions, Angles and Surfaces”, usunięty 2026-12-28 — to jest jedyna wersja), `czlowiek.html` — zakładka „Człowiek” — i `thumb.jpg`,
  miniatura do linków. Działa także wprost z dysku. Jaszczurkę liczy procesor co klatkę (krzywa kręgosłupa i rurki), drzewo raz po zmianie suwaka;
  łuski, barwy, kora i liście to wzory w shaderach. Reguła barw łusek uproszczona według Manukyan i in., Nature 544 (2017).
  Przemiana (`mor`, `morphRows`): rdzeniem jest kręgosłup jaszczurki z tych samych wzorów, prostowany do pnia; cztery gałęzie z najbliższych kierunków to nogi,
  ich ostatnie gałązki to palce, a kora trzyma współrzędne drzewa, więc rozciąga się razem z kształtem.
  Człowiek (`czlowiek.html`, powstał jako artefakt „Człowiek z wzorów”) to osobna strona z tym samym paskiem zakładek, żeby dwa obrazy WebGL nie liczyły się naraz.
  Kształt to funkcja odległości w shaderze (`shape`), karta próbkuje ją plasterkami, a wątek robi siatkę (`nets`); bez wątku liczy ją sama strona. Skóra: pochłanianie
  melaniny i krwi oraz rozmycie światła w przestrzeni ekranu. Chód: kąty stawów jako szereg Fouriera (wartości orientacyjne, nie z pomiaru jednej osoby), a wysokość ciała
  i przesuw podłogi z najniższego punktu buta.
  W przeglądarce zapisuje tylko wybrany język (`gameLab.pokazy.swiat-z-funkcji.jezyk`), wspólny dla obu stron.
- `siedem-sposobow/` to jeden plik `index.html`, składany z `src/` poleceniem `node pokazy/siedem-sposobow/buduj.mjs` (zmieniać `src/`, nie `index.html`). Działa także wprost
  z dysku. Każdy sposób to osobny plik (klocek), a wspólne są `silnik.js` (obraz, siatki, wątki) i `glowny.js` (panel): `sily.js` — optymalizacja
  topologii SIMP z metodą elementów skończonych; `wzrost.js` — siatka, która dzieli komórki przy brzegu i nie przechodzi przez siebie;
  `turing.js` — reakcja i dyfuzja Graya–Scotta na powierzchni; `uklad.js` — układanie klocków z regułami sąsiedztwa (wave function collapse);
  `hodowla.js` — istoty z 18 genów; `rysunek.js` — wysokość z równania Poissona; `zdjecia.js` — bryła z sylwetek (visual hull).
  Liczby w `sily.js` są umowne (E = 1), więc wynik „ile razy sztywniejszy” porównuje dwa kształty, a nie prawdziwy materiał. Rzeczywiste zdjęcia
  wgrane przez użytkownika zostają w przeglądarce. Język bierze z przeglądarki (polski albo angielski), przełącznik PL / EN jest w rogu obrazu; tłumaczenia
  są w `jezyk.js`, a zapisuje tylko wybrany język (`gameLab.pokazy.siedem-sposobow.jezyk`). Gdy przeglądarka blokuje wątki z pamięci, liczy na stronie, wolniej.
- `kreska/` to jeden plik `index.html`. Działa także wprost z dysku. Podłoże, postać i kwiat to jedno pole odległości (`kaps`, `wielo`), a `linia()` wyciąga z niego
  brzeg i łączy oczka (np. między nogami) w jeden ciąg od lewej do prawej krawędzi ekranu. Pozy to liczby w `POZY`, ruch robią sprężyny; film to generator `film()`,
  więc nową scenę dopisuje się jak scenariusz. Postać jest nasza, pomysł na linię z podłoża znany z „La Linea” Osvalda Cavandolego.
  Przy każdym otwarciu pokazuje okienko o pierwowzorze i prawach autorskich (`INFO`, bez linków — tak chciał właściciel).
  Po zmianie sprawdzić, czy linia w każdej klatce sięga od brzegu do brzegu. Zapisuje tylko język (`gameLab.pokazy.kreska.jezyk`).
  Prawa do „La Linea” ma kto inny.
- `krew/`: przepływ krwi w żyłce o średnicy 40 µm, w prawdziwej skali (1 jednostka = 1 µm, odcinek 240 µm zapętlony). `ruch.js` liczy ruch bez obrazu, w wątku
  `watek.js`: każda krwinka czerwona to 7 kul niesionych przez prąd, z odpychaniem i powrotem do kształtu dysku (wymiary Evansa i Funga: 7,82 µm, 94 µm³);
  profil prędkości, 1500 µm/s w osi. Czerwone odsuwają się od ściany i wypychają trombocyty na brzeg — to wynik zderzeń, a nie ustawienie. `obraz.js` rysuje:
  krwinka to jedna siatka wyginana wielomianem z `ruch.js`, światło gaśnie według gęstości krwi. `app.js` — kamery, podpisy, rytm.
  1000 krwinek czerwonych i 50 trombocytów to prawdziwa proporcja (20 : 1); neutrofil toczy się po ścianie 36 µm/s. Uproszczenia, świadome:
  krwinek białych jest więcej niż średnio we krwi (tam ok. 1 na 700 czerwonych), bo w żyłkach zbierają się przy ścianie; jądra są lekko podbarwione;
  serce bije w zwykłym tempie (70 na minutę), choć ruch komórek jest zwolniony, a w prawdziwej żyłce puls jest już prawie wygładzony; przed kamerą
  krwinki robią wolne miejsce (`kam`), a „Przekrój” chowa te przed płaszczyzną cięcia. Język z przeglądarki (polski albo angielski), przełącznik PL / EN
  na dole; teksty w `jezyk.js`. Zapisuje `gameLab.pokazy.krew.jezyk` i `.jakosc`.
  Widok „Osocze” (`osocze.js`, 1 jednostka = 1 nm, sześcian 160 nm, który się powtarza): kształty białek ze struktur PDB — albumina 2BXG (człowiek),
  przeciwciało IgG4 5DK3 (człowiek; to lek pembrolizumab, budowa jak naszych przeciwciał), fibrynogen 1EI3 (kura; pełnego ludzkiego nie było skąd pobrać).
  Jedna kulka = jeden aminokwas (atom Cα, promień 0,4 nm), siatki w trzech poziomach szczegółów w `dane/bialka.bin`, spis w `bialka-dane.js`. Liczba sztuk
  ze stężeń: 42, 11 i 3 g/l, czyli 1558 albumin, 186 przeciwciał i 22 fibrynogeny. Ruch to ruchy Browna ze współczynników dyfuzji, zwolnione 100 mln razy.
  Uproszczenia: barwy są umowne (białka są mniejsze od fali światła), białka się nie wyginają, z globulin jest tylko IgG, nie widać wody, soli
  ani cząstek tłuszczu, a na początku po jednym białku każdego rodzaju stoi przodem do kamery.
- `dane/` — tekstury, siatki, dźwięk. `narzedzia/` — skrypty, którymi te dane powstały; ścieżki w nich wskazują pliki źródłowe,
  których w repozytorium nie ma, więc to zapis metody, nie gotowe polecenie.
- Bez budowania: strona działa wprost z plików, ale przez serwer (np. `python3 -m http.server` w katalogu repozytorium), nie z dysku.
- Zapis w przeglądarce: tylko `gameLab.pokazy.<nazwa>.jakosc` (wybrana jakość), w „Pikselowym spacerze” `.podpisy`, a w „Świecie z funkcji”, „Siedmiu sposobach”, „Kresce” i „Pod mikroskopem” `.jezyk`, w „Krwi” oba.
- Funkcje `set…` na końcu części plików (np. `setHistOK`): zmienną modułu może zmienić tylko jej plik, a inne robią to przez taką funkcję.
- W filmie „Miód i Śruby” monitor w studiu pokazuje prawdziwy kod filmu — strona pobiera w tym celu własne pliki `src/`.

## Pochodzenie danych

- `czlowiek/`, `twarz/`: siatka bazowa MakeHuman (CC0), osoba wymyślona; ruch w `czlowiek/` z bazy CMU Motion Capture
  (kopia [una-dinosauria/cmu-mocap](https://github.com/una-dinosauria/cmu-mocap)).
- `miod-i-sruby/`: głosy z syntezatora Piper (modele „gosia” i „darkman”, zbiory CC0).
- `szkola/`: te same głosy liczone na bieżąco w przeglądarce (`lib/ort/`, `szkola/dane/glosy/`).
- `ziemia/`: główny [`LICENSE`](../LICENSE), część 4.
- `scp/`: jedna cela (`pokoj.js`) i spis SCP w `app.js` (`SPIS`); nowy SCP to plik z tym samym interfejsem co `lis.js`: `meble`, `napis`, `swiatlo`, `kamera`,
  `krok`, `cien`, `rysuj`, `zachowania`, a do tego teksty w `jezyk.js`, wpis w `LICENSE` i wiersz w `SPIS`. `silnik.js`: jeden panel w suficie liczony dokładnym wzorem,
  cienie o miękkości z wymiarów panelu, zasłanianie w kątach, głębia ostrości. SCP-953: `lis-cialo.js` buduje siatkę z prostych kształtów na kościach (wymiary lisa rudego,
  8 kg), `lis-ruch.js` liczy pozy, chód (nogi z odwrotnej kinematyki) i ogony na sprężynach, `lis.js` rysuje futro z warstw. SCP-999: kule na sprężynach zlane w jeden
  kształt, liczony promieniami w shaderze; światło wchodzi w głąb i gaśnie według grubości. Z opisów na SCP Wiki wzięte są: cela, futon, koce, woda, wątroba, książka
  i wino śliwkowe jako nagrody, wymiary i masa śluzu, słodycze, dwa ramiona do uścisku i trzecie do głaskania. Od nas: wygląd celi i napisy na ścianie, barwa futra
  zwykłego lisa. SCP-096 (`wstydliwy.js`, kości i bryła w `bryla.js`,
  liczone w wątku `watek.js`): z opisu są wzrost, długość ramion, brak barwnika, szczęka, stalowa cela bez kamer, chodzenie wzdłuż ściany i reakcja na widok twarzy; cela ma
  nasze 4 × 3 × 3 m zamiast 5 × 5 × 5 m, a minuty krzyku trwają kilka sekund. Twarz jest „widziana”, gdy głowa jest w kadrze i patrzy w stronę kamery przez 0,45 s. Zamiast
  ataku obraz gaśnie. Pominięte brutalne wątki opisów. SCP-131 (`straczki.js`):
  z opisu są wzrost, barwy, niebieskie oko bez mrugania, koło, brak hamulców, jazda po ścianach i to, że potrzebują tylko czegoś do patrzenia; piłka, karton i telewizor
  z akwarium są od nas. Podłoga i lewa ściana są rozwinięte na jedną płaszczyznę, więc jazda po obu liczy się tak samo. Folder jest na licencji CC BY-SA 3.0. Zapisuje `gameLab.pokazy.scp.jezyk` i `.jakosc`.
- `fobie/`: ten sam silnik obrazu (kopia, z lampą na kablu zamiast panelu), stary pokój w `pokoj.js`, wspólne bryły i kości w `bryla.js`. Potwory są wymyślone przez Claude'a
  i celowo niesymetryczne (właściciel). Dziuplak (`dziuplak.js`): otwory rozrzucone losowo na skórze bez nachodzenia; w każdym shader liczy jamkę, ziarno albo oko; stopy stoją,
  dopóki ciało nie odjedzie za daleko, i wtedy robią krok. Gaśnik (`gasnik.js`): głowa jest nad kloszem, więc widać tylko oczy; sięga do żarówki, gasi ją i zmienia miejsce
  po ciemku. Światło ściemnia się płynnie, bez migania. Zaokienny (`zaokienny.js`) nie ma bryły: pole `okno: true` wycina otwór w ścianie, a noc, dom sąsiada, głowę,
  powieki i oko liczą promienie w shaderze na płaszczyźnie szyby, w prawdziwej skali (gałka oczna ma promień 1,35 m).
  Krawcowa (`krawcowa.js`) to sztywne części na 15 kościach i spis póz `POZY`: następna wchodzi w chwili zamkniętych powiek albo po pół sekundzie poza kadrem. Pole `oczy: true`
  daje kamerę w miejscu widza, `mrug()` zamyka powieki w `silnik.js`, a taśma na szyi to dwa łańcuszki punktów, jedyna rzecz, która się przy niej rusza na oczach. Na wejściu jest ostrzeżenie z wyborem potwora, żeby nikt nie trafił na skupiska otworów przypadkiem; obrazek w katalogu
  też ich nie pokazuje. Bryły liczą się w wątku `watek.js` (kilka sekund). Zapisuje `gameLab.pokazy.fobie.jezyk` i `.jakosc`.
- `krew/dane/bialka.bin`: z Protein Data Bank (CC0): 2BXG, 5DK3, 1EI3.
- Reszta (pszczoła, pelikan, gołąb, dąb, komórki, krew, las, pikselowy bohater, świat z funkcji, siedem sposobów na kształt, Kreska) jest liczona kodem.
