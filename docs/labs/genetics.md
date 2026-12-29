# Laboratorium genetyczne (`labs/genetics.html`)

Wszystkie rośliny laboratorium biologicznego mają tu jedno wspólne DNA (właściciel, 2026-12-16). Przykład: dąb
z kwiatami dzikiej róży i liśćmi brzozy, ale **nic spoza repertuaru**. Każdy kształt, każda barwa i każda liczba
pochodzą od któregoś gatunku z `species.js`. Nie ma wartości pośrednich ani własnych, więc nie ma np. niebieskich
łodyg.

Strona: ta sama co laboratorium biologiczne (`js/labs/biology/biology.js`, tryb `<body data-mode="genetics">`), z oknem
Geny zamiast wyboru gatunku. Wygląd okna: `ui/pages/genetics.css`. DNA: `js/models/plants/growkit/dna.js`. Zapis
ustawień: `gameLab.genetics.v1`. Kategoria Świat, obok laboratorium biologicznego.

**W GameLaboratory** (kopia z poligonu Tornado.io, laboratorium 0.1.0 → u nas 0.2.0; właściciel, 2026-12-19: laboratorium
wzrostu i przycinania, laboratorium genetyki i scena edytora Genetyka — [`docs/scene/genetics.md`](../scene/genetics.md)):
dopasowanie jak w laboratorium biologicznym (wspólna scena bazowa, PL / EN — geny mają `nameEn`, `whatEn`, gatunki
`nameEn`), do tego **🧬 Mutacja** (`mutateDNA` — jak w scenie) w oknie Geny.

## DNA

Dziewięć genów. Każdy gen to allel jednego gatunku („dawca”) albo „brak”:

| Gen | Co niesie | Allele (drzewo, krzew) | Allele (roślina zielna) |
|---|---|---|---|
| Pokrój i wzrost | model wzrostu i wszystkie jego liczby, krzywa wysokości, kalendarz roślin zielnych | wszystkie 10 gatunków | wszystkie |
| Pędy od nasady | `basal` (lagerstremia; róża z basitonią i odnawianiem pędów) | brak, lagerstremia, róża | brak |
| Pędy zwisające | `weep` (wierzba — zwisające; róża — łukowate) | brak, wierzba, róża | brak |
| Ulistnienie | naprzeciwległe pary (`opposite`, lagerstremia) | brak (skrętoległe), lagerstremia | brak |
| Liść | kształt, proporcje, wielkość, barwy przez rok | wszystkie | wszystkie |
| Kora i łodyga | kora starych pni i młodych pędów, barwa tegorocznego pędu, barwa suchej łodygi | wszystkie | wszystkie |
| Kwiat i owoc | wiecha lagerstremii, kotki brzozy i wierzby, kwiaty z części (róża, słonecznik, tulipan, oset, kłosy) | brak + 9 | brak, róża, słonecznik, tulipan, oset, pszenica, życica |
| Kolce | `look.prickles` róży | brak, róża | brak, róża |
| Pory roku | fenologia drzewa (pąki, jesień, opadanie) | 5 drzew i krzewów | brak (kalendarz z pokroju) |

Pokrój decyduje, które allele wolno wybrać (`allowed`):
- **Roślina zielna:** rośnie innym modelem (`herb.js`, kalendarz sezonu). Dlatego nie ma pędów od nasady drzewa,
  zwisających gałęzi, naprzeciwległych pędów ani pór roku drzewa.
- **Wiecha lagerstremii:** kończy pęd drzewa i zmienia jego wzrost (sympodialny), więc rośnie tylko na drzewach
  i krzewach. Tak samo kotki.
- **Zmiana pokroju:** niepasujące geny dostają „brak” albo allel pokroju (`fixDNA`).

Zapis literami w kolejności genów: D dąb, L lagerstremia, B brzoza, W wierzba, R róża, S słonecznik, P pszenica,
T tulipan, O oset, G życica, „-” brak. Przykłady:
- dąb z liśćmi brzozy i kwiatami róży: `D---BDR-D`;
- DNA dębu: `D---DD--D`;
- DNA dzikiej róży: `RRR-RRRRR`.

## Jak geny składają roślinę (`fromDNA`)

- Gatunek pokroju bez swoich dodatków (pędy od nasady, zwisanie, ulistnienie, kwiat, kotki, wygląd). Dodatki
  dochodzą z genów, więc tej samej rośliny nie trzeba liczyć innym modelem.
- **Wygląd:** pola liścia (`leafShape`, `leafAspect`, `alphaTest`, `leafBend`, barwy) od dawcy liścia, pola kory
  (`bark`, `rough`, `oldR`, `shoot`, `youngTint`, `dryTint`) od dawcy kory. Dąb nie ma pól wyglądu, więc jego allel
  daje wygląd domyślny, czyli dębowy.
- **Wielkość liścia na drzewie:** `leaf` dawcy. Gdy dawcą jest roślina zielna: najdłuższy liść jej łodygi × 0,8
  i proporcje liścia. Roślina zielna ma długości liści z własnego pokroju.
- **Kwiat z części** (typ z `HERB_FLOWER` w `mesh.js`):
  - na drzewie i krzewie przez `bloom`. Kwiat róży z jej `bloom`, kwiat rośliny zielnej z jej terminów w roku
    (ułamek roku), na co trzecim krótkim pędzie, pojedynczo [P];
  - na roślinie zielnej terminy kwitnienia z kalendarza pokroju, a typ, wielkość i barwy od dawcy.
- **Bez przycinania** (`noPrune`): reguły cięcia z badań są dla czystych gatunków (dąb, lagerstremia, brzoza, wierzba), nie dla mieszanek.
- Gatunek z DNA jest zwykłym obiektem gatunku (`id: 'gmo'`). Liczy go ten sam wątek (`grow-worker.js` dostaje `dna`
  i składa gatunek sam), a gatunki naturalne liczą się jak przedtem.

## Laboratorium

- Okno **Geny**:
  - nić DNA (barwne litery dawców) i nazwa rośliny;
  - lista genów z dawcami dozwolonymi przy pokroju;
  - zapis literami (można wkleić);
  - **🎲 Losuj geny**: najpierw pokrój, potem pozostałe geny z alleli pasujących do niego;
  - **🧬 Mutacja**: jeden losowy gen dostaje inny allel pasujący do pokroju;
  - **Wczytaj DNA gatunku**: DNA dowolnego gatunku naturalnego, od którego można zacząć mieszać (lista pokazuje gatunek,
    gdy bieżące DNA nim jest).
- Zmiana genu wyhodowuje roślinę od nowa. Parametry okna Drzewo wracają do wartości pokroju, bo to on niesie geny
  wzrostu.
- Reszta jak w laboratorium biologicznym: wiek, pory roku, ujęcia, wykres. Na wykresie przerywana linia to krzywa
  wysokości gatunku pokroju. Okno Przycinanie jest nieczynne.
- Dla AI: `BiologyApi.dna(d | 'D---BDR-D')` (zły zapis — błąd z opisem), `random()`, `mutate()`, `genes()`; `grow()` bez
  `species` (gatunek daje DNA). Działają też `at`, `season('spring' | …)`, `view('whole' | …)`, `state()` (z `dna`),
  `stats`, `frame`.

Doktor: `plants/gmo-…`, 4 rośliny z DNA (`node tools/doctor.mjs plants/gmo`) — bez błędów; ostrzeżenie `uvstretch` i uwaga `uvsmear` kory jak u innych roślin GrowKit.

## Dalej (propozycje z poligonu)

- Krzyżowanie — w scenie Genetyka (dwie rośliny w scenie); w laboratorium jest jedna roślina.
- Galeria zapisanych DNA.
- Więcej genów, np. osobno barwy liścia jesienią i osobno wielkość liścia (dziś razem z kształtem w genie liścia).
