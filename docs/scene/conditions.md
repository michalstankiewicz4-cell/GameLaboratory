# Stan środowiska: temperatura, wilgotność, śnieg, wiatr, pora roku

`js/envs/conditions.js` (0.249.0; właściciel, 2027-01-01). Jedno miejsce na liczby, które dotąd każde laboratorium
miało osobno albo wcale. **Pogoda** (niebo SkyKit, zmienna pogoda, cyklon) je zmienia, a **teren, woda, rośliny
i pojazdy** tylko odczytują — laboratoria zostają osobne i nie muszą o sobie wiedzieć. To same dane: bez rysowania.
Mokra ziemia, kałuże, śnieg i zaspy na obrazie są w planie po przejściu na WebGPU (`TODO.md`).

## Gdzie się ustawia

- **Laboratorium wyglądu**, okno **Grunt i pora roku**: włącznik, dzień roku, o ile cieplej niż zwykle, wilgotność
  i śnieg na początku, tempo. Obok stan na teraz: nad morzem i 1500 m wyżej. Zapisuje się z pogodą dla edytora
  (pole `conditions` zasobu „weather”), dla AI `LookApi.conditions`.
- **Laboratorium pojazdów (ląd)**: suwaki wilgotności i śniegu — od razu zmieniają przyczepność kół.
- **Scena**: gdy światło sceny (`env.light`) to pogoda z włączonym `conditions`. W ▶ Graj stan liczy się co klatkę,
  na starcie i po zatrzymaniu wraca do początkowego, a zapis gry go pamięta (`docs/scene/save.md`).
  Sceny bez tego pola działają jak dotąd.

## Kto odczytuje

| Kto | Co |
|---|---|
| roślinność terenu (`stage.setVegetation`) | kolor liści z dnia roku, zamiast `season` zasobu |
| pojazdy kołowe, śmieciarka, przeładowarka (`land/drive.js`) | przyczepność w miejscu: `stage.gripAt(x, z)` (`world.gripAt` w zachowaniach) |
| zachowania, gry | `world.conditions` → `now`, `at(y)`; `null`, gdy scena nie liczy stanu |

`now`: `day`, `season`, `leaf` (0 lato … 1 jesień), `hour`, `temp` °C, `humidity` 0…1, `wet` 0…1, `snow` cm, `wind` m/s,
`rain`, `snowing` (siła opadu 0…1). `at(y)`: `temp`, `wet`, `snow` na wysokości `y` metrów nad poziomem morza.

## Skąd liczby

| Liczba | Wartość | Źródło |
|---|---|---|
| średnia roczna | 8,7 °C | IMGW-PIB, norma 1991–2020 dla Polski |
| wahanie w roku | ±10 °C, najcieplej ok. 19 lipca | dobrane do norm miesięcznych IMGW-PIB: styczeń −1,2, marzec 3,2, czerwiec 16,8 °C; model daje −1,2, 3,3 i 17,0 |
| spadek z wysokością | 6,5 °C na km | atmosfera wzorcowa (ISA) |
| topnienie | 4 mm wody na °C i dobę | 3–5 mm z pomiarów na półkuli północnej (HESS 30, 2613, 2026) |
| gęstość śniegu | świeży 100, osiadły 300 kg/m³, osiadanie 0,01 na godzinę | Verseghy 1991 (model CLASS) |
| wysychanie | wzór Penmana 1948 na parowanie z wiatru i niedosytu pary | bez członu promieniowania (niżej) |
| przyczepność | grunt suchy 0,68, mokry 0,55, ubity śnieg 0,20 | J. Y. Wong, *Theory of Ground Vehicles* |

## Założenia i uproszczenia

Tych liczb nie ma w źródłach wprost — są przyjęte, wszystkie w jednym miejscu (`CLIMATE`, `GRIP`):

- siła opadu: 20 mm/h · `rain`², więc „Deszcz” to 6 mm/h, a „Burza” 16 mm/h;
- dobowe wahanie temperatury ±6,5 °C latem i ±2,5 °C zimą, chmury zmniejszają je do 60 %;
- śnieg poniżej 0 °C, deszcz powyżej 2 °C, między nimi jedno z drugim;
- wilgotność powietrza z chmur, deszczu i mgły;
- wierzchnia warstwa gruntu mieści 15 mm wody, nadmiar odpływa; kałuż i potoków tu nie ma;
- od 3 cm śniegu koło nie sięga gruntu;
- **gąsienice** trzymają jak na suchym — nie mamy dla nich liczb;
- **tempo**: domyślnie minuta gry to 4 godziny, bo zmienna pogoda też ściska dni w minuty. Dzień roku i pora dnia
  w trakcie gry stoją (jak słońce sceny).

Czego nie ma: słońce nie zależy od dnia roku (jak dotąd ustawia się je osobno), zamarznięta ziemia i lód nie zmieniają
przyczepności, od listopada do kwietnia drzewa mają liście jesienne (PlantKit nie ma bezlistnej zimy), a wysychania nie
przyspiesza samo słońce.

Próby: `tools/quality/tests/conditions.mjs`.
