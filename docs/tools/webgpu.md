# Przejście na WebGPU: spis shaderów i próba

Punkt 4 planu „Świat jak w Krainie wulkanu” (`TODO.md`; właściciel, 2027-01-01: spis i próba na jednym laboratorium).
Silnik dalej rysuje przez WebGL — nic z obecnych stron nie zostało przełączone.

## Próba: laboratorium minerałów

- **[`tools/webgpu.html`](../../tools/webgpu.html)** — WebGL i WebGPU obok siebie, wspólna kamera i ustawienia, **Zmierz szybkość**
  (seria klatek bez czekania na ekran, na zmianę, mediana z 5 rund). Dla AI: `GpuCompare.measure()`.
- **`labs/minerals.html?renderer=webgpu`** — całe laboratorium na WebGPU; bez tego dopisku działa jak dotąd. Skrypt jest ten sam,
  zmienia się tylko `js/labs/minerals/webgl.js` albo `webgpu.js` (renderer, potok kamery, mapa otoczenia, wygląd).
- `&backend=webgl2` (na stronie porównania `?backend=webgl2`) — ten sam nowy kod na WebGL2, czyli to, co zobaczy przeglądarka bez WebGPU.

| Plik | Co |
|---|---|
| `js/render/gpu/renderer.js` | renderer WebGPU, światło nieba bez podwójnych odbić |
| `js/render/gpu/look.js` | potok kamery w TSL (część, której używa to laboratorium; reszta zgłasza błąd) |
| `js/models/rocks/agate-gpu.js` | przekrój agatu w TSL; model `agate.js` bez zmian |
| `vendor/three/three.webgpu.js`, `three.nodes.js`, `three.tsl.js` | oficjalna paczka npm r188, suma kontrolna w `SHA256.txt` |

**Obraz** (Chromium z programowym WebGPU, 600 × 680, średnia różnica na piksel w skali 0–255): geoda agatowa 0,7, tygrysie oko 0,6,
średnia jasność ta sama do 0,2. Nowy kod na WebGL2: 0,5. Przed wspólną losowością było 1,4 i 4,6 (inny układ pasm).

**Szybkość**: nie znamy jej jeszcze. Programowy renderer nie mówi nic o prawdziwej karcie (raz szybszy był jeden, raz drugi) —
trzeba zmierzyć na komputerze z kartą graficzną.

## Czego nauczyła próba

1. **Modele zostają.** Nowy renderer używa tego samego `three.core.js`, więc geometria, światła i zwykłe materiały działają
   bez zmian. Wymienia się tylko wygląd: łatki GLSL i własne materiały, w osobnym pliku obok modelu (`…-gpu.js`).
2. **Losowość z `sin()` trzeba było zmienić najpierw** — zrobione w 0.252.1. `fract(sin(x) · 43758,5)` daje na WebGPU inne liczby
   niż na WebGL, bo każde API i każda karta liczy `sin` dużej liczby trochę inaczej. Teraz wszystkie shadery biorą losowość
   z `js/core/hash.js` (`HASH_GLSL`; TSL: `js/render/gpu/hash.js`): liczy na bitach, więc WebGL, WebGPU i JavaScript dają
   dokładnie te same liczby. Argument musi być dokładny: numer kratki albo stała, a kilka liczb podaje się osobno.
   Próby LS-01, LS-02 (ta druga pilnuje, żeby `sin()` nie wrócił).
3. **Punkty mają na WebGPU zawsze 1 piksel.** Iskry, dym i gwiazdy z `gl_PointSize` trzeba zamienić na małe prostokąty (instancje).
4. **Wygładzanie** ma tylko 4 próbki (dziś można wybrać 2, 4 albo 8).
5. **Odczyt pikseli** z karty jest na WebGPU tylko asynchroniczny (piana, grunt planet, Pixel Studio).
6. **Fragmenty `ShaderChunk`** (kaskady cieni, przeświecanie, fasady) nie mają odpowiednika — to węzły do napisania od nowa.
   Najtrudniejsze są cienie (`js/render/shadows.js`), bo działają w każdym materiale sceny.
7. **Waga**: trzy pliki WebGPU to 2,5 MB (0,5 MB po spakowaniu). Dopóki modele importują `three.module.js`, strona WebGPU
   wczytuje też stary renderer (0,13 MB spakowane); potem wystarczy im `three.core.js`.

## Spis własnych shaderów

`node tools/webgpu/shaders.mjs --write` liczy od nowa, `--files` wypisuje pliki z cechami. Wyjątek: pokazy (`pokazy/`,
`kraina-wulkanu/`) są osobnymi projektami i nie wchodzą do spisu.

<!-- spis -->
| Rodzina | Pliki | Łatki materiałów | Własne materiały | Linie GLSL |
|---|---|---|---|---|
| potok kamery i cienie | 12 | 0 | 11 | 597 |
| niebo, woda, ląd (scena bazowa) | 15 | 3 | 11 | 1056 |
| materiały modeli | 36 | 23 | 11 | 1534 |
| materiały i zjawiska (`js/render`, `js/scene`) | 27 | 15 | 8 | 613 |
| kosmos | 10 | 0 | 10 | 1065 |
| efekty | 10 | 0 | 10 | 340 |
| ciecze, gazy, odłamki | 3 | 2 | 1 | 86 |
| postacie z SDF | 3 | 0 | 1 | 551 |
| strony: laboratoria, start, narzędzia | 17 | 4 | 9 | 355 |
| **razem** | 133 | 47 | 72 | 6197 |

Cechy, które trzeba zmienić, a nie tylko przepisać: losowość z `sin()` — 1 plików, rozmiar punktów (`gl_PointSize`) — 16, zmiana fragmentów Three.js (`ShaderChunk`) — 10, odczyt pikseli — 5, bufor szablonu — 1.
<!-- /spis -->

## Proponowana kolejność

1. ~~Losowość bez `sin()`~~ — zrobione (0.252.1), jeszcze na WebGL.
2. Reszta potoku kamery (ponad 50 stron).
3. Scena bazowa: niebo, woda, ląd i cienie (38 laboratoriów, edytor i gra) — największy i najtrudniejszy krok.
4. Materiały modeli, rodzina po rodzinie; potem efekty i cząstki, kosmos, postacie z SDF.
5. Przełączenie domyślnego renderera i usunięcie GLSL — dopiero gdy wszystko jest przeniesione i zmierzone.

Do tego czasu zmiana wyglądu w przeniesionej rodzinie = zmiana w obu wersjach.
