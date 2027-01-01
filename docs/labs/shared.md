# Wspólne części laboratoriów (`js/labs/shared/`)

Skrypty, z których korzysta więcej niż jedno laboratorium. Zanim napiszesz coś podobnego, weź stąd. Dokładne wywołania są w nagłówku każdego pliku.
Scena bazowa (niebo, światło, morze, ląd) nie jest tutaj, tylko w silniku: `js/scene/stage.js` ([../scene/README.md](../scene/README.md)).

| Plik | Co daje | Kto używa (np.) |
|---|---|---|
| `lab-stage.js` | scena bazowa z własnym rendererem i potokiem kamery; tryb studia bez nieba (`stage.studio()`) | chemia, materiały budowlane, silnik, rakieta |
| `view.js` | widok w wolnym środku ekranu: `viewSize`, `fitTo` | większość |
| `orbit.js` | kamera orbitalna: obrót, przybliżanie, przesuwanie W A S D | większość |
| `saved.js` | zapisane ustawienia: tylko znane pola i poprawne wartości (`loadState`, `pick`, `rangeChoices`) | mechanika, chemia, wnętrza |
| `lab-saves.js` | zapis morza i lądu czytany przez inne laboratoria | woda, ląd, pojazdy |
| `args.js` | sprawdzanie argumentów okien `…Api`: błąd z opisem przed zmianą stanu | wszystkie z API |
| `png.js` | płótno jako plik PNG, z błędem zamiast wyjątku | materiały, sztuka, Pixel Studio |
| `recorder.js` | nagranie dźwięku laboratorium do pliku | muzyka, mowa |
| `sound-view.js` | spektrogram i fala dźwięku | efekty dźwiękowe, mowa |
| `mixer-window.js` | okno Mikser: głośności szyn i mierniki | grupa dźwięku |
| `measure.js` | pomiar kosztu: jeden naraz, okna zamrożone, sprzątanie zawsze | woda, wygląd, filtry, opcje grafiki |
| `weather-cycle-ui.js` | przełącznik zmiennej pogody w oknie Światło i pogoda | wygląd, miasto, ląd, rośliny |
| `backdrop.js` | tło i mgła w kolorze strony (Dzień / Noc) | moduły bazy, edytor stworów, życie |
| `studio.js` | studio z podłogą w metrach dla stworów LifeKit | życie, człowiek |
| `studio-env.js` | mapa otoczenia z prostokątnych lamp: ładne odbicia metalu i szkła | silnik, losowość, blackjack |
| `animal-lab.js` | cała strona laboratorium zwierząt: gatunek to opis | ptaki, gryzonie, gady, żaby, genetyka zwierząt |
| `bone-view.js` | szkielet zwierzęcia na wierzchu | laboratoria zwierząt |
| `beauty-switches.js` | okno Upiększenia | nasz dąb, nasz gołąb |
| `bark-switch.js` | przełącznik starej i nowej kory (`?bark=new`) | biologia, genetyka, rośliny |
| `steps.js` | długi czas w API dzielony na kroki stałej długości: `substeps` | gołąb miejski, laboratoria z `advance` |
| `nature-core.js` | rdzeń stron z wyglądem z pokazów: renderer, słońce z dwiema kaskadami cieni, mgła i niebo, mapa terenu, łatanie materiałów, geometria pomocnicza (`createNatureCore`) | dąb z symulacji, gołąb miejski |
| `tips.js` | dymki z objaśnieniami (`data-tip`, trudne słowa) | blackjack |

Inne wspólne pomocniki: gesty i utrata fokusu `js/core/gesture.js`, liczby losowe `js/core/rng.js`, szum `js/core/noise.js`, pula wątków `js/core/pool.js`,
cel rysowania na czas przebiegu pośredniego `js/render/target.js`, zwalnianie pamięci karty `js/render/dispose.js`. Dla narzędzi:
`tools/shared/headless.mjs` (serwer plików i Chromium), `tools/shared/html.mjs` (znaczniki strony HTML).
