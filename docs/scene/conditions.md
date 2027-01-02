# Stan środowiska: temperatura, wilgotność, śnieg, wiatr, pora roku

`js/envs/conditions.js` (0.249.0; właściciel, 2027-01-01). Jedno miejsce na liczby, które dotąd każde laboratorium
miało osobno albo wcale. **Pogoda** (niebo SkyKit, zmienna pogoda, cyklon) je zmienia, a **teren, woda, rośliny
i pojazdy** tylko odczytują — laboratoria zostają osobne i nie muszą o sobie wiedzieć. Stan to same dane; jak go widać na
ziemi, liczy `js/envs/land/cover.js` (niżej, „Obraz”).

## Gdzie się ustawia

- **Laboratorium wyglądu**, okno **Grunt i pora roku**: włącznik, dzień roku, o ile cieplej niż zwykle, wilgotność
  i śnieg na początku, tempo. Obok stan na teraz: nad morzem i 1500 m wyżej. Zapisuje się z pogodą dla edytora
  (pole `conditions` zasobu „weather”), dla AI `LookApi.conditions`.
- **Laboratorium lądu**, to samo okno (`js/labs/shared/conditions-window.js`): tu widać mokrą ziemię, kałuże i śnieg na terenie. Zapisuje się
  z ustawieniami tego laboratorium; na gruncie planet wyłączone, bo liczby są ziemskie.
- **Laboratorium pojazdów (ląd)**: suwaki wilgotności i śniegu — od razu zmieniają przyczepność kół i wygląd gruntu.
- **Scena**: gdy światło sceny (`env.light`) to pogoda z włączonym `conditions`. W ▶ Graj stan liczy się co klatkę,
  na starcie i po zatrzymaniu wraca do początkowego, a zapis gry go pamięta (`docs/scene/save.md`).
  Sceny bez tego pola działają jak dotąd.

## Kto odczytuje

| Kto | Co |
|---|---|
| grunt sceny: teren, płaska trawa (`js/envs/land/cover.js`) | wilgotność, kałuże, śnieg i jego jasność na każdej wysokości |
| trawa terenu | zapada się w śnieg |
| wysokość gruntu (`stage.terrainAt`, `groundAt`) | zaspy podnoszą grunt tak samo jak na obrazie |
| roślinność terenu (`stage.setVegetation`) | kolor liści z dnia roku, zamiast `season` zasobu |
| pojazdy kołowe, śmieciarka, przeładowarka (`land/drive.js`) | przyczepność w miejscu: `stage.gripAt(x, z)` (`world.gripAt` w zachowaniach) |
| zachowania, gry | `world.conditions` → `now`, `at(y)`; `null`, gdy scena nie liczy stanu |

`now`: `day`, `season`, `leaf` (0 lato … 1 jesień), `hour`, `temp` °C, `humidity` 0…1, `wet` 0…1, `snow` cm, `wind` m/s,
`rain`, `snowing` (siła opadu 0…1), `pool` mm — woda w zagłębieniach. `at(y)`: `temp`, `wet`, `pool`, `snow` na wysokości `y` metrów nad poziomem morza.

## Skąd liczby

| Liczba | Wartość | Źródło |
|---|---|---|
| średnia roczna | 8,7 °C | IMGW-PIB, norma 1991–2020 dla Polski |
| wahanie w roku | ±10 °C, najcieplej ok. 19 lipca | dobrane do norm miesięcznych IMGW-PIB: styczeń −1,2, marzec 3,2, czerwiec 16,8 °C; model daje −1,2, 3,3 i 17,0 |
| spadek z wysokością | 6,5 °C na km | atmosfera wzorcowa (ISA) |
| topnienie | 4 mm wody na °C i dobę | 3–5 mm z pomiarów na półkuli północnej (HESS 30, 2613, 2026) |
| gęstość śniegu | świeży 100, osiadły 300 kg/m³, osiadanie 0,01 na godzinę | Verseghy 1991 (model CLASS) |
| wysychanie | wzór Penmana 1948 na parowanie z wiatru i niedosytu pary | bez członu promieniowania (niżej) |
| kałuże | do 5,1 mm wody w zagłębieniach | zatrzymanie w nierównościach łąki, 0,2 cala (ASCE 1992) |
| jasność śniegu | świeży 0,84, przeleżany 0,70, topniejący 0,50 | Verseghy 1991 (model CLASS) |
| ciemnienie mokrej ziemi | 0,493 · a / (1 − 0,472 · a) z jasności a suchej | odbicie od spodu warstwy wody: Ångström; Lekner i Dorf 1988 (bez zmiany współczynnika załamania) |
| zmienność grubości śniegu | odchylenie 0,45 średniej, rozkład log-normalny | Liston 2004: tundra 0,40, preria 0,50 |
| zaspy | osłona: największy kąt w górę pod wiatr, do 300 m | Winstral, Elder i Davis 2002 |
| przyczepność | grunt suchy 0,68, mokry 0,55, ubity śnieg 0,20 | J. Y. Wong, *Theory of Ground Vehicles* |

## Założenia i uproszczenia

Tych liczb nie ma w źródłach wprost — są przyjęte, wszystkie w jednym miejscu (`CLIMATE`, `GRIP`):

- siła opadu: 20 mm/h · `rain`², więc „Deszcz” to 6 mm/h, a „Burza” 16 mm/h;
- dobowe wahanie temperatury ±6,5 °C latem i ±2,5 °C zimą, chmury zmniejszają je do 60 %;
- śnieg poniżej 0 °C, deszcz powyżej 2 °C, między nimi jedno z drugim;
- wilgotność powietrza z chmur, deszczu i mgły;
- wierzchnia warstwa gruntu mieści 15 mm wody, następne 5,1 mm stoi w kałużach, a reszta odpływa (potoków tu nie ma); kałuże schną pierwsze;
- początkowa wilgotność od 90 % znaczy, że kałuże już stoją;
- od 3 cm śniegu koło nie sięga gruntu;
- **gąsienice** trzymają jak na suchym — nie mamy dla nich liczb;
- **tempo**: domyślnie minuta gry to 4 godziny, bo zmienna pogoda też ściska dni w minuty. Dzień roku i pora dnia
  w trakcie gry stoją (jak słońce sceny), chyba że chodzi zegar (niżej).

## Zegar dnia i roku (właściciel, 2027-01-01)

Domyślnie wyłączony: pole `clock: true` stanu środowiska albo **Zegar chodzi** w oknie „Grunt i pora roku”.

- Godzina i dzień roku płyną w tempie stanu (`pace`): przy domyślnych 240 doba trwa 6 minut, a przy „1 minuta = 1 doba” — minutę.
- `leap` — ile dni kalendarza mija na dobę: przy tygodniu rok ma 52 doby, przy miesiącu 12. To skrót, nie fizyka: śnieg i wilgotność liczą się
  z godzin, które naprawdę minęły, więc przy dużym skoku nie nadążają za kalendarzem.
- Słońce liczy się z godziny i dnia roku na szerokości 52° (środek Polski, jak klimat w tabeli; `js/envs/sky/sun.js`): w czerwcu w południe stoi na 61°,
  w grudniu na 15°, a dzień trwa od ok. 7,5 do 16,5 godziny. Za nim idą temperatura, kolor liści, śnieg, okna budynków i niebo.
- Między odświeżeniami światła (co pół sekundy) słońce sunie płynnie (`stage.tick`). Zapis gry pamięta godzinę i dzień.
- Zegar nie zmienia pogody: śnieg spadnie zimą tylko wtedy, gdy jest z czego (deszcz wybrany ręcznie albo zmienna pogoda). Tabela pogody nie zależy od pory roku.
- Księżyc stoi naprzeciw słońca, zawsze w tej samej fazie.

Czego nie ma: bez zegara słońce nie zależy od dnia roku (ustawia się je osobno), zamarznięta ziemia i lód nie zmieniają
przyczepności, od listopada do kwietnia drzewa mają liście jesienne (PlantKit nie ma bezlistnej zimy), a wysychania nie
przyspiesza samo słońce.

## Obraz (`js/envs/land/cover.js`)

Działa tak samo na WebGL i WebGPU, na terenie lądu i na płaskiej trawie sceny; własny grunt strony dostaje to przez
`coverMaterial(materiał, stage.coverUniforms)`. Sceny bez stanu środowiska wyglądają jak dotąd.

- **Mokra ziemia** ciemnieje według wzoru z tabeli, a od ok. 75 % wilgotności zaczyna błyszczeć.
- **Kałuże** stoją w zagłębieniach prawie płaskiego gruntu (do 2,5° nachylenia, powyżej 6° żadnych), przy pełnej wodzie na ok. 15 % powierzchni.
- **Śnieg** najpierw wypełnia zagłębienia, źdźbła i kamienie wystają, póki ich nie przykryje. Na ścianach stromszych niż 44–60° go nie ma.
- **Zaspy**: mapa rozkładu powstaje raz, przy pierwszym śniegu na danym lądzie, z ówczesnego wiatru. Za wzniesieniem od wiatru jest grubiej,
  na grzbietach cieniej. Nadwyżka ponad średnią podnosi grunt — także dla kół i stóp. Mniejsze muldy (ok. 20 × 8 m) są tylko w cieniowaniu,
  bo oczko siatki terenu ma 8–60 m.

Przyjęte (bez źródła): nachylenia i powierzchnia kałuż, szorstkość mokrej ziemi i śniegu, wysokość źdźbeł (do 4,5 cm) i to, ile waży osłona wobec
zwykłych nierówności (`DRIFT.rest`). Czego nie ma: śniegu na drzewach, skałach, dachach i pojazdach, śladów w śniegu, lodu na kałużach. Śnieg
malowany w biomach na szczytach zostaje niezależnie od pogody.

Próby: `tools/quality/tests/conditions.mjs`.
