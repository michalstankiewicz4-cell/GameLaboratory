# Genetyka w scenie (`js/scene/genetics.js`)

Rośliny z laboratorium biologicznego mają jedno wspólne DNA (właściciel, 2026-12-16). Przykład: dąb z kwiatami dzikiej
róży i liśćmi brzozy, ale **nic spoza repertuaru** — każdy kształt, barwa i liczba pochodzą od któregoś gatunku
z `species.js`, bez wartości pośrednich ani własnych (nie ma np. niebieskich łodyg). Z poligonu Tornado.io (tam osobne
laboratorium genetyczne, 0.1.0). U nas scena edytora (właściciel, 2026-12-18, decyzja 5 planu
`docs/guides/poligon.md`): gotowa scena **Genetyka** (`editor/js/scenes/genetics.js`), prefabrykat `plants/dna`
(rodzina Rośliny) z polem obiektu `dna`, zachowanie `dnaGrow` („Wzrost”). Jedną roślinę z DNA bada się też
w laboratorium genetycznym ([`docs/labs/genetics.md`](../labs/genetics.md); właściciel, 2026-12-19: laboratorium i scena),
gatunki naturalne i przycinanie — w laboratorium biologicznym ([`docs/labs/biology.md`](../labs/biology.md)).

## Pliki

- `js/models/plants/growkit/dna.js` — DNA: geny (`GENES`, z nazwami po angielsku `nameEn`, `whatEn`), litery gatunków
  (`CODE`), `allowed`, `fixDNA`, `parseCode`, `dnaCode`, `randomDNA`, `speciesDNA`, `fromDNA` (gatunek `gmo` z nazwą
  polską i angielską).
- `js/scene/genetics.js` — prefabrykat (`buildDnaPlant`) i zachowanie (`dnaGrowBehavior`).
- `editor/js/ui/panels.js` — geny w oknie Właściwości (blok `#oDna`).
- Pole `dna` w formacie sceny (`js/scene/scene-data.js`), w magazynie edytora (zmiana — model buduje się od nowa)
  i w API (`add`, `set`: `dna`; zły zapis — błąd z opisem, `""` — roślina domyślna); świat przekazuje je prefabrykatom
  z `dna: true` i zna je w kluczu modelu (`js/engine/world.js`).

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

Pokrój decyduje, które allele wolno wybrać (`allowed`); zmiana pokroju zamienia niepasujące geny na „brak” albo allel
pokroju (`fixDNA`). Zapis literami w kolejności genów: D dąb, L lagerstremia, B brzoza, W wierzba, R róża,
S słonecznik, P pszenica, T tulipan, O oset, G życica, „-” brak. Przykłady: dąb z liśćmi brzozy i kwiatami róży
`D---BDR-D`; DNA dębu `D---DD--D`; DNA dzikiej róży `RRR-RRRRR`. Jak geny składają roślinę (`fromDNA`) — jak na
poligonie: gatunek pokroju bez swoich dodatków, dodatki i wygląd z genów, bez przycinania (`noPrune`).

## W scenie

- **Prefabrykat `plants/dna`:** pole `dna` (zły albo pusty zapis — `D---BDR-D`). Parametry wzrostu: domyślne pokroju
  (jak „Domyślne” w laboratorium biologicznym), ziarno 1, bez cięć, limit 600 tys. metamerów. Symulacja liczy się
  w osobnym wątku (`grow-worker.js` dostaje `dna` i sam składa gatunek; bez wątków — na stronie); do końca liczenia
  model jest pusty. W edytorze roślina stoi w ostatnim lecie symulacji (rośliny jednoroczne — w lecie swojego roku).
  Drzewo przebudowuje geometrię z wiekiem, więc nie jest sklejane (`userData.noMerge`).
- **Okno Właściwości:** geny (nazwa rośliny, zapis literami — można wkleić, gen po genie z dawcami dozwolonymi przy
  pokroju, 🎲 Losuj geny, 🧬 Mutacja, ✕ Krzyżuj) i lista **Gatunek** — DNA gatunku naturalnego (`speciesDNA`), roślina
  rośnie wtedy dokładnie jak ten gatunek; „geny mieszane”, gdy zestaw nie jest żadnym gatunkiem. Zmiana genu — nowa roślina.
- **Mutacja** (`mutateDNA`, właściciel 2026-12-18 — propozycja z poligonu): jeden losowy gen, który ma inny dozwolony
  allel przy pokroju, dostaje losowo jeden z innych alleli; mutacja pokroju poprawia geny, które już nie pasują (`fixDNA`).
- **Krzyżowanie** (`crossDNA`, jak wyżej): „Krzyżuj z” — inna roślina z DNA w scenie; nowa roślina staje 3 m obok
  (nazwa „A × B”) — każdy gen, także pokrój, losowo od jednego z rodziców; gen, który nie pasuje do wylosowanego
  pokroju, poprawia `fixDNA` (np. pory roku drzewa, gdy drugi rodzic jest rośliną zielną).
- **▶ Graj, zachowanie „Wzrost” (`dnaGrow`):** roślina rośnie od nasiona rok po roku, wiek z czasu sceny (tempo w latach
  na sekundę, domyślnie 1). Czynności (klawisze 1–7 albo `act`): wzrost wł. / wył., tempo (0,25–16 lat/s), wiosna,
  lato, jesień, zima (ten sam rok), od nasiona. Model przebudowuje się najwyżej co 60 ms (jak w laboratorium);
  spadające liście w czasie rzeczywistym. Linia stanu: wiek, miesiąc, wysokość. Sygnały reguł gry: `growing`,
  `grown` (koniec symulacji). Zapis gry: wiek, tempo, wzrost. Stop: roślina wraca do wieku z edytora.
- **Scena Genetyka:** cztery rośliny z doktora — `D---BDR-D` (dąb, liście brzozy, kwiaty róży), `RRR-RRSRR` (róża
  z koszyczkami słonecznika), `S---BDT--` (słonecznik, liście brzozy, kwiat tulipana), `W-W-WWTRW` (wierzba z kwiatami
  tulipana i kolcami); ląd, popołudnie.
- **Wydajność:** dorosłe drzewo to kilka milionów trójkątów (sam dąb 50 lat — ok. 7 mln z cieniami); kilka dorosłych
  drzew w scenie jest ciężkie dla słabszej karty.

## Sprawdzenie kopii (2026-12-18)

- Laboratorium biologiczne: dąb, ziarno 1, 50 lat — 142 543 metamery, po 40,6 roku wysokość 11,256 m i pierśnica
  0,4587 m; przykład z ziarnem 7 (40 lat) — te same liczby co poligon (wysokość, pierśnica, metamery, liście, korona).
- Scena w edytorze: cztery rośliny liczą się w wątkach i stoją; `set` z złym `dna` — błąd z opisem, z małymi literami —
  przyjęte jako zapis wielkimi; ▶ Graj — rośliny rosną od nasion.

## Doktor

`node tools/doctor.mjs plants/` — rośliny GrowKit (`tools/doctor/sources/plants.js`): dąb, lagerstremia, brzoza,
róża, wierzba, rośliny zielne na etapach rozwoju i 4 rośliny z DNA (`plants/gmo-…`), 54 modele. Bez błędów; nasz doktor
zgłasza przy korze ostrzeżenie `uvstretch` i uwagę `uvsmear` (UV kory biegnie wzdłuż gałęzi, nie w metrach) — na
poligonie bez tych reguł.

## Dalej (propozycje z poligonu)

- Galeria zapisanych DNA.
- Więcej genów, np. osobno barwy liścia jesienią i osobno wielkość liścia.
