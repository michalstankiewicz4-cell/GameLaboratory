# Budowa kodu

Moduły ES bez budowania. three.js r188 jest w `../lib/three-0.188/`, czcionki w `../lib/fonts/`, a wspólne części gier w `../lib/gra/` (`mysz.js`, `dev.js`). Gra nie używa plików
silnika GameLaboratory ani silnik jej plików. Jednostki to metry, x na wschód, z na południe, y w górę.

## Pliki w `src/`

| Plik | Co robi |
|---|---|
| **Podstawa** | |
| `gra.js` | start, gracz, punkty użycia, rozmowy, kolokwium, pytania policji, dni, zapis i pętla `frame` |
| `stan.js` | stan gracza `P` i gry `G`; lista pól zapisu `FLD` |
| `rdzen.js` | język `t([pl, en])`, liczby, losowość z ziarnem, zapis w przeglądarce |
| `wersja.js` | numer wersji i lista zmian |
| **Miejsce** | |
| `plan.js` | pomieszczenia, drzwi, okna, schody i trasy (siatka 25 cm, A*) |
| `budynek.js`, `bryly.js` | mury, meble i otoczenie; zbieranie brył w siatki i zaokrąglone krawędzie |
| `powierzchnie.js`, `tekstury.js` | parkiet, deska, ciemne drewno, drzwi, płytki i tynk liczone na karcie; pozostałe wzory rysowane na płótnie |
| `swiatlo.js` | światło w materiałach: słońce, niebo, okna, lampy; `lit(materiał, …)` dla każdej rzeczy w scenie |
| `woksele.js`, `promienie.js`, `odbite.js` | światło odbite: siatka budynku, promienie i sondy, kod wspólny shaderów |
| `naprawy.js` | co jest zepsute i kto to naprawia; skąd o tym wiadomo |
| `dym.js`, `dywany.js` | dym w strefach i jego przepływ; pola dywanów, ich spalenie i materiał |
| `nasobna.js` | kamera nasobna: ruch ciała, przełączniki i ich zapis |
| `prad.js` | obwody `OB`, rozdzielnie `TABLICE`, kable `KABLE`; `jest(obwód)`, `swieci(pokój)`, `gniazdka(pokój)`; co naprawić: `usterki`. Nowe urządzenie na prąd pyta `gniazdka` albo dostaje swój obwód |
| `cienie.js` | cienie lamp (16 naraz) i słońca |
| `obraz.js` | kolejność rysowania: głębia, światło odbite, scena, TAA, odbicia, smugi, ekspozycja, obraz końcowy |
| `woda.js`, `umywalka.js` | krany, zlewy i woda na podłodze (`kaluze()` — osobne plamy); kształt niecki |
| `basen.js` | niecka i lustro wody, kręgi i pluski (`krag`, `plusk`), natryski |
| `deszcz.js`, `zaloba.js` | deszcz, mokry dziedziniec i ślady butów; znicze i smutek po śmierci |
| `muzyka.js` | zajęcia przy fortepianie |
| `dyzur.js` | znaki „Uwaga, ślisko”, sprzątaczka i dozorca |
| `zniszczenia.js` | szyby, meble, drzwi, mur z półcegieł, ogień, kopanie, cząstki |
| `szkody.js` | zapis zniszczeń i ciche odtworzenie po wczytaniu; tylko różnice od całego budynku |
| **Ludzie** | |
| `styk.js` | ściany, wysokie meble i skrzydła drzwi blisko osoby, klamki drzwi i okien; kości poprawia `dopasuj` w `ludzie.js` |
| `obsada.js` | osoby, relacje na start, plan zajęć `planNa(dzień)` |
| `ludnosc.js` | cele, potrzeby, nastroje, wzrok, pamięć, zdarzenia, lekcje i krok świata `krok` |
| `tempo.js` | własny chód osoby, szybki krok, pary znajomych; krok skaluje `krokChodu` w `ludzie.js` |
| `tablica.js` | prowadzący przy tablicy i między ławkami; czynności w `CZYN` |
| `tlum.js`, `ludzie.js` | mijanie się; wspólna siatka z kośćmi w teksturze, pozy i przedmioty w dłoni |
| `wagi.js` | waga zdarzeń i jej wpływ na relacje i nastrój |
| `priorytety.js` | jedna skala ważności zachowań w siedmiu poziomach: `PRIO`, `prio(k, osoba)`, `waznosc(osoba)`, `przerwie(osoba, k)` |
| `grupy.js` | grupa i stopień osoby, starosta, kto prowadzi grupę i kto ma dyżur |
| `pamiec.js` | własne przeżycia `przezyl(osoba, rodzaj)`, szukanie `wspomnij(osoba, warunek)`, zapis najważniejszych wspomnień |
| `lacznosc.js` | kto do kogo może zadzwonić (`moze`), telefon (`zadzwon`), wiadomości i to, kto je zna (`wiesc`, `zna`, `dowiedz`, `slysza`) |
| `wydzial.js` | zastępstwa, odwołane zajęcia i kartki na drzwiach, zamknięty budynek, rozmowy studentów z dziekanem, minuta ciszy |
| `sluzby.js` | gaszenie przez pracowników, telefon po straż, pomoc nieprzytomnym, rozdzielanie bójek, policjant wobec przemocy |
| `rzeczy.js` | tagi przedmiotów, drobne wspomnienia (`zauwaz`, `doSprawy`, `zdanie`), reakcje na trzymanie i prośba o pokazanie plecaka |
| `przemoc.js` | zajścia (kto kogo bije), decyzja świadka `swiadek`, kadra, telefon na policję i jej interwencja, chwyt od tyłu, ofiara u pielęgniarki |
| `reakcje.js` | śmiech, radość, panika i złość: `reaguj(osoba, rodzaj, { kto })`; animacja w `emocja` (`ludzie.js`) |
| **Uczelnia** | |
| `uczelnia.js` | spina zajęcia, szatnię, dziekana, alarm i światło po stronie gracza |
| `wyklady.js`, `wyklady2.js` | treść wykładów `WYK` i zadania `ZAD` |
| `zajecia.js`, `wf.js`, `zeszyt.js` | lista, pytania i notatki; WF; zeszyt na ławce |
| `silownia.js` | siłownia: mury i sprzęt, ruchome części, ćwiczenia osób i gracza; miejsca dłoni i stóp w `RUCH` (`ludzie.js`) |
| `plywanie.js` | WF na basenie: plan lekcji i ruch osób w wodzie (`a.plynie`) |
| `dyscyplina.js`, `kary.js` | uwagi i dziekan; rachunki, donosy, hałas i wypytywanie |
| `szatnia.js`, `alarm.js`, `zamki.js` | kurtki z numerkami; ewakuacja; zacięte drzwi i wołanie o pomoc |
| `telefon.js`, `aparat.js`, `okna.js` | okna i menu; zdjęcia; napisy, notatnik i rozmowy |
| `smartfon.js` | wygląd telefonu gracza: obudowa, ekran główny, ikony `APKI`, nagłówek aplikacji (`rama`); treść aplikacji w `TRESC` (`telefon.js`) |
| **Zbrodnia i ręce** | |
| `spray.js` | farba w sprayu: odcinki smugi przycięte do trójkątów z `podparcie.js`, warstwy farby na rzeczach stałych i ruchomych, zmywanie (`zmyj`), zapis; kolory w `KOLORY` |
| `podparcie.js` | na czym rzecz może stanąć: trójkąty w zasięgu ręki (`zbierz`), promień wzroku (`promien`), wysokość pod punktem (`pod`); używa go odkładanie w `rece.js` (`zacznij`, `obroc`, `odloz`, `anuluj`) i malowanie w `spray.js`; `zrodlo` mówi, na czym jest trafiony trójkąt |
| `narzedzia.js` | modele rzeczy: `MODELE` (ręka gracza, metry, trzy materiały: matowy, metal, lśniący), `RZECZY` (trzymają je też ludzie), `zapalka`; nowa rzecz = wpis tutaj |
| `sledztwo.js`, `karetka.js`, `straz.js` | reakcje świadków, trucizny, złoczyńca, ślady, przyjazd policji; karetki; straż pożarna |
| `dowody.js` | zdjęcia jako dowód i podłożone ślady |
| `przesluchanie.js` | wezwania, kolejka na korytarzu, pytania, alibi, protokół i wynik |
| `cialo.js`, `bron.js`, `rece.js` | ciało bezwładne i przewracane meble; walka; narzędzia i rzucanie |
| `dzwiek.js` | dźwięki liczone w przeglądarce; `speak` wybiera głos z `glos.js` albo syntezator przeglądarki |
| `glos.js`, `glos-watek.js` | głosy osób: kolejka kwestii, odległość, ruch ust; model głosu w osobnym wątku |
| `wymowa.js` | liczby, daty, skróty i obce nazwiska zamienione na słowa, a słowa na głoski |

`dane/` to siatka i tekstury ludzi oraz głosy (`glosy/`). Siatkę robi `narzedzia/ludzie.mjs` z danych pokazu „Człowiek”, głosy i słownik `narzedzia/glosy.mjs`. `narzedzia/doktor.mjs` szuka błędów w modelach i budynku.

## Światło i obraz

- **Skąd światło.** Lampy i słońce liczy materiał (`swiatlo.js`), a światło odbite promienie: najpierw po głębi ekranu, dalej po siatce budynku (`woksele.js`: 12,5 cm wewnątrz, 37,5 cm na dziedzińcu), a w sali gimnastycznej i szatniach proste światło pokoju.
- **Siatka a zniszczenia.** `Z.on.wolne` i `C.on.wolne` robią w siatce miejsce po dziurze w murze, zniszczonym albo przewróconym meblu. Nowy rodzaj zniszczenia też ma to wołać, a naprawa woła `Z.on.zajete`. Każde zniszczenie potrzebuje też wpisu w `lista()` w `naprawy.js`. Nowych brył siatka nie dostaje (gruz i leżący regał nie zasłaniają światła odbitego, cień rzucają zwykły).
- **Cień słońca.** Mapa obejmuje 52 × 52 m. Środek (`srodek` w `swiatlo.js`) zależy od miejsca gracza: cały budynek, sala gimnastyczna albo okolica gracza na dworze. Wnętrze poza mapą jest bez słońca. Nowa bryła obok budynku potrzebuje wpisu w `srodek` i w smugach (`in_` w `obraz.js`).
- **Cienie lamp.** 16 najbliższych lamp ma cień. Odświeża się jedna na dwie klatki, tylko tam, gdzie ktoś idzie, ruszają się drzwi albo się pali (`ruchLampy` w `gra.js`).
- **Osoby** mają kształt liczony w shaderze. Rysują się poza wstępną głębią, w cieniach swoim `customDepthMaterial`, a przezroczystość .5 mówi TAA, że punkt się rusza. Tak samo trzeba zrobić z każdą nową rzeczą z `vert` albo `vHead`.
- **Nowa rzecz w scenie** po chwili sama trafia do warstw cienia i głębi (`O.warstwy`, `CI.zbierz`, co 40 klatek).
- **Lampy w dzień.** Sale z dużymi oknami mają je zgaszone, chyba że pada, jest przed 8:36 albo po 16:00 (`uczelnia.js`, `zawsze`).
- **Woda w basenie.** Niecka i lustro mają własne materiały (`basen.js`). Wszystko, co zanurzone, dostaje kolor wody w `lit` (`WODA` w `swiatlo.js`), chyba że materiał ma `bezWody`. Materiał pod poziomem podłogi musi mieć `czyste: 1`, bo zużycie liczy się od podłogi.
- **Rzeczy w ruchu.** `znak` mówi TAA, że punkt się rusza: .5 to osoby, .2 to rzeczy w ręku i rzucone. Rzeczy wspólne z ludźmi (`L.prop`) rysuje się po `F.draw`, bo rysowanie ludzi zaczyna ich spis od nowa.
- **Dym na obrazie.** Przebiegi `dym` (pół rozdzielczości, marsz przez warstwy) i `zad` (nałożenie) w `obraz.js` liczą się tylko, gdy `dymi.jest`. Gęstość i dolna granica warstwy są w kolumnie 10 tekstury pokoi (`zadym`).
- **Kamera nasobna.** Pięć przełączników w `kam` (`obraz.js`), domyślnie włączone; gdy system prosi o mniej ruchu, ruch kamery i rozmycie są wyłączone. Ruch liczy `nasobna.js`, resztę końcowe przebiegi w `obraz.js`. Obiektyw wygina obraz, więc punkt z `.project(camera)` trzeba przepuścić przez `obiektyw(v)`, zanim stanie się miejscem na ekranie. Przy celowaniu kołysanie słabnie, a zdjęcia z telefonu robi się bez obiektywu.
- **Jakość.** `jakosc` w `gra.js`: przy długich klatkach jeden promień zamiast dwóch, potem niższa rozdzielczość, potem bez odbić i światła odbitego. Smug nie wyłącza. Wraca w odwrotnej kolejności.

## Głosy

Osoby mówią głosami z vloga: Piper, „gosia” (kobiety), „darkman” i „mc_speech” (mężczyźni, po połowie), każda na swojej wysokości. Mowa powstaje w przeglądarce, więc obejmuje też nazwiska, godziny i imię gracza.

- **Droga kwestii.** `U.say` albo `U.dialog` → `D.speak` → `czytaj` (napis na słowa) → `gloski` (słownik, a dla nieznanych słów reguły pisowni) → wątek z modelem → odtworzenie zdanie po zdaniu.
- **Kolejka.** Najpierw mówi ten, kto zwraca się do gracza, potem wykładowca, potem reszta. Kwestia, która nie zdąży w 6 sekund (do gracza: 12), przepada. Następne zdanie wykładu liczy się z wyprzedzeniem (`S.on.dalej`).
- **Pobieranie.** Po rozpoczęciu gry, tylko po polsku i przy włączonych głosach: dwa pliki po 16,5 MB i biblioteka `../lib/ort/`. Do tego czasu, po angielsku i po błędzie mówi syntezator przeglądarki. Stan: `glos.stan`.
- **Po zmianie budynku albo modelu:** `node pokazy/szkola/narzedzia/doktor.mjs` bada doktorem GameLaboratory meble, rzeczy, pojazdy, każde pomieszczenie i cały budynek z zewnątrz i od środka. Przy uwadze stoi linia kodu, która zrobiła klocek. Jeden fragment: `… doktor.mjs sala/bufet mebel/`. Doktor nie zna gry, więc każdą uwagę trzeba obejrzeć: na przykład koc i prześcieradło na noszach „nachodzą na siebie”, bo nigdy nie widać ich naraz.
- **Po zmianie tekstów:** `node pokazy/szkola/narzedzia/glosy.mjs` odświeża słownik. Bez tego nowe słowa też się czytają, ale z reguł (zgodne ze słownikiem w 87% słów). Obce nazwisko dopisz do `OBCE` w `wymowa.js` tak, jak się je mówi.
- **Tempo i wysokość:** `WOLNO` i `barwa` w `glos.js`.

## Najważniejsze pojęcia

- **Czas.** `S.t` to sekundy gry od północy, a `R.RATE` mówi, ile ich mija w sekundzie symulacji: 1 w grze, 6 przy przewijaniu do dzwonka (`liczDo` w `gra.js`), żeby godzina liczyła się w parę sekund. Krótkie odstępy (kto kiedy znowu upomni, zareaguje, zajrzy) są podane w sekundach dla RATE = 1. `R.setT(s, f)` woła `f` po `s` sekundach symulacji; rano wszystkie takie zegary znikają.
  `S.t` co rano wraca do 8:00, więc każdą zapamiętaną godzinę trzeba zerować w `rano()` albo trzymać razem z dniem.
- **Cel.** `cel(a, rodzaj, [pl, en], kroki, opcje)`. Krok to `{ x, z, y, yaw, pose, prop, dur, seat, v, f }`: osoba idzie do punktu, przyjmuje pozę i zostaje na `dur` sekund gry, a `f` woła się po dojściu.
- **Sterowanie wprost.** `a.ster(a, dt)` zastępuje cel (bójka, ratownicy), `a.held` zatrzymuje osobę na czas rozmowy. Bójka ma też `a.bij`: nowy cel ją kończy, sterowania ratowników nie.
- **Ważność.** `cel()` nie pyta o ważność. Kto chce przerwać czyjeś zajęcie, najpierw pyta `przerwie(a, k)`. Cel może mieć własną ważność w polu `pr` (pilna toaleta). Nowe zachowanie dostaje wpis w `PRIO` na swoim poziomie.
- **Wzrok.** `widzi(a, x, z, podłoga, bez_stożka, wysokość)`. Kierunek głowy (`p.hy`) liczy `glowa` w kroku świata, także dla osób poza kadrem. Niska przeszkoda, która nie jest meblem z `low`, dostaje w `solid` pole `wz`: wysokość, ponad którą widać.
- **Zdarzenie.** `zdarzenie({ typ, co, kto, ofiara, x, y, z, glos, wyglad })` zapisuje się w pamięci tych, którzy je widzą albo słyszą, i woła `S.on.widzial`, `S.on.slyszal` i `S.on.zdarzylo`.
  Świadkowie, policja i plotki korzystają tylko z tej pamięci.
- **Wiedza.** Zdarzenie pamięta tylko ten, kto je widział albo słyszał, a dalej niesie je wiadomość: `n = LA.wiesc(typ, o, tekst)` i `LA.dowiedz(a, n, jak)`. `n.drogi` mówi, kto, kiedy i jak się dowiedział, więc łatwo sprawdzić, czy nic nie rozeszło się samo. Zanim osoba zareaguje na coś, czego nie widzi, zapytaj `LA.zna(a, n)`. Nowy telefon tylko przez `LA.zadzwon` albo `LA.moze`.
- **Zajęta sala.** `zajeta(sala, od, do)` mówi, czy są w niej zajęcia. Cel, który prowadzi do sali, musi to sprawdzić. Okienka z kolejką to `OKNA` w `ludnosc.js`.
- **Plan dnia po zmianach.** `brak(a)` — osoby dziś nie ma, `a.wieO` — odwołane zajęcia, o których wie, `S.zast` — zastępstwa, `S.wolneGr` — grupy z wolnym, `S.zamkniete` — policja bada sprawę.
- **Rodzaj w tekście.** W powodach celu końcówkę wybiera zapis `{męska|żeńska}`, na przykład `{zapomniał|zapomniała}`.
- **Okno rozmowy.** `U.dialog(kto, tekst, odpowiedzi, id, esc)`. Esc wybiera odpowiedź `esc`, domyślnie ostatnią, więc ostatnia powinna znaczyć odejście.
- **Zaciemnienie.** `fade(s, f)` robi `f` w połowie. Nowe zaciemnienie najpierw kończy poprzednie.

## Jak dodać

| Co | Gdzie |
|---|---|
| osobę | wiersz w `S` albo `P` w `obsada.js` |
| przedmiot | `PRZEDM`, `KTO` i lista przedmiotów w `planNa` (`obsada.js`), treść w `WYK` i zadania w `ZAD` |
| pomieszczenie | wiersz w `L` (`plan.js`), drzwi i meble według rodzaju (`budynek.js`) |
| zdarzenie | waga w `WAGI`, nazwa w `CO` (`sledztwo.js`), a jeśli ma kosztować: `TYP` w `kary.js` |
| nowe zachowanie (cel) | liczba w `PRIO` (`priorytety.js`), a przed `cel(…)` sprawdzenie `przerwie(a, k)` |
| uwagę | wpis w `U` w `dyscyplina.js` (punkty i trzy wypowiedzi) |
| punkt użycia | `hot({ x, y, z, r, on, L, E, G, X, hold })` w `gra.js` albo `uczelnia.js` |
| pozę | przypadek w pozach `ludzie.js` |
| dźwięk | przypadek w `play` (`dzwiek.js`) |
| wymowę obcego słowa | wpis w `OBCE` albo `ZWROTY` (`wymowa.js`) |
| nowy rodzaj szkody | zapis w `zapisz()` i odtworzenie w `wczytaj()` w `szkody.js` |
| pole zapisu | wartość początkowa w `G`, nazwa w `FLD` (`stan.js`), sprawdzenie w `wczytaj` (`gra.js`) |

Każdy tekst jest parą `[polski, angielski]`. Końcówki rodzaju biorą się z `P.fem` i `a.fem`. Zmiana gry to nowa wersja w `src/wersja.js` i `ui/data/versions.js`.

Zapis zniszczeń trzyma numery szyb, mebli i ścian oraz odcisk planu. Po zmianie mebli albo murów odcisk jest inny, więc stare zniszczenia się nie wczytają, a budynek będzie cały.

## Testowanie

Z `window.__test = 1` ustawionym przed wczytaniem strony pętla nie rusza sama i nie ma opóźnień okien, a `window.__g` daje dostęp do modułów:

```js
__g.zacznij(null);               // nowa gra
__g.skok(11 * 3600);             // policz świat do 11:00 bez rysowania
__g.O.gfx.off = true;            // klatki bez rysowania (szybkie)
__g.frame(.05, 1);               // jedna klatka: krok i czas
__g.keydown({ code: 'KeyE', key: 'e', target: {}, preventDefault() {} });
```

Po zmianie w ruchu albo celach warto policzyć cały dzień i sprawdzić, czy nikt nie stoi z trasą dłużej niż kilka minut gry, nikt nie trafia do zamkniętych pomieszczeń, a bufet wydaje obiady.
Kontrola strony: `node tools/quality.mjs --changed`.
Rysowanie bez karty graficznej (SwiftShader) potrzebuje ok. 5 GB pamięci i czekania na każdą klatkę (`readPixels`), inaczej karta przeglądarki się zamknie.

## Pamięć przeglądarki

Klucze zaczynają się od `gameLab.pokazy.studia.` (gra miała wcześniej inny adres, a zapisy zostały): `gra`, `ja`, `jezyk`, `obraz`, `dzwiek`, `glosy`, `zdjecia`, `wroc`, `dev`.
