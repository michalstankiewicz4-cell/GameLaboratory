# Laboratorium chemiczne — tryb gry

`labs/chem-play.html` — to samo laboratorium co `labs/chemistry.html` (ta sama chemia, modele, pokazy), ale bez
bocznych okien: sama scena z nakładką widżetów UI gry. Zwykłe laboratorium zostaje bez zmian. Z Tornado.io (poligon,
tryb gry 0.10.3; u nas 0.11.0), kategoria **Materiały i grafika**, grupa **chemia** (laboratorium · tryb gry · modele —
przełącznik na pasku narzędzi obu stron, barwa `--chem`).

## Sterowanie

- **Lewy przycisk — kliknięcie**: zaznacza dowolny obiekt (naczynie na stole, butelkę na półce, palnik, statyw,
  mieszadło, statyw na probówki, dygestorium). Właściwości pokazuje karta w prawym górnym rogu (zwijana).
- **Lewy przycisk — przytrzymanie albo przeciągnięcie**: przenosi obiekt. Na stole widać ducha — tam obiekt stanie:
  - zielony — można postawić (podpis celu: stół, trójnóg, mieszadło, statyw na probówki, łapa statywu, naczynie pod lejkiem);
  - czerwony — nie zmieści się (podpis: dlaczego);
  - niebieski — nad innym naczyniem: po puszczeniu okienko z ilością i przelanie.
- **Butelka z półki albo szafy** przeciągnięta nad naczynie — dolewa odczynnik (okienko z ilością: szybkie przyciski,
  pole liczby, kółko myszy). Słoik z metalem — przełożenie kawałka.
- **Pierścień czynności** wokół zaznaczonego naczynia: palnik, mieszanie bagietką, szkiełko zegarkowe, korek,
  termometr, wylanie do zlewu, odłożenie do szafki (rozdzielacz — wstrząśnięcie). Przy palniku: zapal / zgaś.
- **Prawy przycisk — kliknięcie**: menu (na naczyniu — wlej do innego naczynia, na pustym miejscu — sprzęt,
  odczynniki, pierwiastki, pokazy, palnik). **Prawy albo lewy przycisk na pustej pracowni — przeciąganie**: obrót
  kamery; kółko — przybliżenie.
- **Pasek ikon** u dołu: szuflady Sprzęt (nowe szkło — stawia się kliknięciem na stole), Odczynniki (do zaznaczonego
  naczynia), Pierwiastki, Tablica, Elektrochemia, Pokazy, Czas i widok; szybkie przyciski palnika i dygestorium.
- **Czas i widok**: upływ czasu, temperatura i ciśnienie pracowni, lampa UV (365 / 254 nm — latarka świeci w stronę
  kursora), termowizja, kamery, „Wyczyść stół” i „Wyczyść wszystko”.
- **Karta naczynia**: te same panele co w zwykłym laboratorium, w tym „Pipeta → mikroskop” (kropla z powierzchni,
  ze środka albo z dna). Karta palnika — z termostatem.
- **Mikroskop** na lewym końcu stołu: kliknięcie mikroskopu, szkiełka albo pipety otwiera okno okularu (obiektywy,
  ostrość, oświetlenie, olejek immersyjny, kropla z pipety, szkiełko nakrywkowe, stolik; przeciąganie obrazu przesuwa
  stolik).
- **WSAD** — przesuwa kamerę (podpowiedź na pasku narzędzi).
- **Esc** — przerywa przenoszenie, zamyka okienko, menu albo szufladę.

## Budowa

- Strona: `labs/chem-play.html` (`body.chemPlay viewFits` — scena jako karta między paskami, jak inne laboratoria),
  wygląd `ui/pages/chem-play.css` (tylko zegar i legenda termowizji). Nakładka `#playUi` to nakładka UI gry (`.gui`,
  `.viewLayer` — ta sama ramka co widok); `#playParts` — panele laboratorium (Naczynie, palnik, statyw, mieszadło,
  dygestorium; zawartość szuflad, w tym Zapis stanowiska pod nazwą), które nakładka przenosi do karty i szuflad.
- **Widżety UI gry** (`js/gameui/widgets.js`, arkusz `js/gameui/css/widgets.css` — opis w `docs/labs/gameui.md`):
  karta właściwości, pierścień czynności, podpis przy kursorze, okienko ilości, menu kontekstowe, pasek ikon
  z szufladami, dymek komunikatów. Skórka w barwach laboratoriów (`LAB_SKIN` w `play.js`: tokeny skórki to zmienne
  `ui/style/tokens.css`, więc motyw Dzień / Noc idzie za stroną). Te same widżety mogą służyć innej grze.
- `js/labs/chemistry/chemistry.js` rozpoznaje tryb (`PLAY`), wyłącza swoje przeciąganie po scenie (`input.js`),
  zapisuje stan pod `gameLab.chemistry.play.v1` i ładuje `js/labs/chemistry/play.js` z kontekstem laboratorium `C`
  (`context.js` — nazwy części: scena, naczynia, reguły stawiania, czynności).
- `play.js`: wybór obiektu, co pokazać w karcie, duch (kopie widocznych siatek), reguły stawiania jak w zwykłym
  przeciąganiu, przelewanie, czynności pierścienia i menu, treść szuflad — chemia; wygląd i zachowanie widżetów — UI gry.
- Wspólne z laboratorium klasycznym (ten sam `chemistry.js`): lampa UV i fluorescencja, warunki pracowni, zamarzanie,
  termostat, gradient temperatury, mikroskop (`scope.js`, okno w `ui/pages/chem-scope.css`), ekran ładowania,
  optymalizacje rysowania — opis w `docs/labs/chemistry.md`.
