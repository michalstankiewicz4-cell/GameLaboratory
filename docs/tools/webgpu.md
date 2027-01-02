# Przejście na WebGPU: spis shaderów i próba

Punkt 4 planu „Świat jak w Krainie wulkanu” (`TODO.md`; właściciel, 2027-01-01: spis i próba na jednym laboratorium).
Silnik, edytor i laboratoria umieją rysować przez WebGPU; **domyślnie dalej rysują przez WebGL** — nowy renderer włącza dopisek w adresie.

## Jak włączyć

- **`?renderer=webgpu`** na końcu adresu dowolnego laboratorium, edytora (`editor/index.html`) albo gry (`play.html?scene=…&renderer=webgpu`);
  `&backend=webgl2` — ten sam nowy kod na WebGL2, czyli to, co zobaczy przeglądarka bez WebGPU.
- Płótno strony musi mieć id `view` albo `viewCanvas` — innego `renderer.js` nie znajdzie i strona po cichu zostanie na WebGL (tak było do 2027-01-02
  w sześciu laboratoriach; sprawdzać przez `canvas.getContext('webgpu')`, nie po samym obrazie).
- Renderer tworzy jedno miejsce: `createRenderer(opcje)` z `js/render/renderer.js` zamiast `new THREE.WebGLRenderer(…)` — nowe laboratorium też przez nie.

**Obraz obu rendererów** porównany strona po stronie (zrzuty 900 × 560, średnia różnica na piksel w skali 0–255): prawie wszędzie poniżej 1;
więcej tylko tam, gdzie coś się rusza i zrzuty trafiły w inną chwilę (zwierzęta, planety, kamera w obrocie).

**Jeszcze przez WebGL** (także z dopiskiem): dąb z symulacji i gołąb miejski (`js/labs/shared/nature-core.js` — własne światła i mgła we fragmentach
Three.js), usta w laboratorium mowy, planeta na stronie startowej, postacie z SDF, Pixel Studio, rzeźba i narzędzia.

## Próba: laboratorium minerałów

- **[`tools/webgpu.html`](../../tools/webgpu.html)** — WebGL i WebGPU obok siebie, wspólna kamera i ustawienia, **Zmierz szybkość**
  (seria klatek bez czekania na ekran, na zmianę, mediana z 5 rund). Dla AI: `GpuCompare.measure()`.

**Obraz** (Chromium z programowym WebGPU, 600 × 680, średnia różnica na piksel w skali 0–255): agat 0,5, geoda 0,7, tygrysie oko 0,6.

**Szybkość** na komputerze właściciela (GeForce RTX 3050 Laptop, 909 × 587, geoda, 2027-01-01): WebGL 1,93 ms na klatkę, WebGPU 1,54 ms —
o ok. 20% szybciej.

## Tłumacz: jeden shader na oba renderery

Shaderów nie przepisujemy. `js/render/gpu/glsl/` zamienia nasz GLSL na węzły TSL w chwili, gdy renderer WebGPU buduje obiekt, więc
źródło zostaje jedno i zmiana wyglądu działa od razu na obu.

| Plik | Co |
|---|---|
| `js/render/gpu/renderer.js` | renderer WebGPU: podpięcie tłumacza, światło nieba bez podwójnych odbić, przycięcie płaszczyznami, cienie na żądanie, to, o co nasz kod pyta WebGLRenderer |
| `gpu/sun.js`, `gpu/lamps.js` | słońce z kaskadami i miękkie cienie lamp — te same wzory co w `js/render/shadows.js` |
| `gpu/points.js`, `gpu/viewport.js`, `gpu/attributes.js` | punkty jako prostokąty; okno i przycięcie liczone od dołu jak w WebGL; atrybuty ponad limit 8 buforów po kilka w jednym |
| `js/render/pmrem.js`, `readback.js`, `depth.js` | mapa otoczenia, odczyt pikseli i głębia dla obu rendererów |
| `glsl/preprocess.js` | tekst → słowa; makra, `#if`, `#include` |
| `glsl/parse.js` | słowa → drzewo programu |
| `glsl/build.js` | drzewo → węzły TSL (bez `eval`): typy, pętle, `return` w środku, struktury, parametry `out` |
| `glsl/symbols.js` | uniformy, tekstury, atrybuty, varyings i nazwy wbudowane |
| `glsl/materials.js` | własny `ShaderMaterial` — w całości; materiał Three.js z `onBeforeCompile` — jego shader z naszą łatką do świateł, dalej światła Three.js |

Co musi wiedzieć autor shadera:
- położenie z głębi — przez `DEPTH_NDC(d)` z `js/render/depth.js`, nie `d * 2.0 - 1.0` (WebGPU ma głębię 0…1);
- losowość — tylko z `js/core/hash.js`; `#ifdef GPU_RENDERER` — gałąź tylko dla WebGPU, gdy naprawdę trzeba;
- łatka materiału poprawia powierzchnię (`material.…`) po `<lights_physical_fragment>`, a światło (`reflectedLight.…`) po `<lights_fragment_end>`;
  coś dla każdego światła osobno — funkcja `gameLabDirect…(lightDir, lightColor, N, V, diffuse, inout directDiffuse)` (wzór: `js/render/translucency.js`),
  przyciemnienie słońca — `gameLabSunTint(inout vec3)`;
- własna mapa cieni — macierz przez `uvMatrix(m, kamera)` z `js/render/depth.js`;
- między wierzchołkiem a fragmentem jest miejsce na 16 wektorów; krótkie varyings tłumacz pakuje sam;
- `switch` — każda gałąź kończy się `break` albo `return`; typy jak w GLSL ES 3 (bez mieszania `int` i `float`).

Próby TG-01–TG-03; obraz — strona porównania.

## Na co uważać

1. **Wygładzanie** ma tylko 4 próbki (dziś można wybrać 2, 4 albo 8).
2. **Odczyt pikseli** z karty jest tylko asynchroniczny — dlatego `readback.js` liczy takie obrazki (piana, grunt planet) osobnym, ukrytym rendererem WebGL.
3. **Fragmenty `ShaderChunk`** dotyczące świateł tłumacz pomija — światła liczy Three.js.
4. **Czyszczenie** obejmuje cały cel, nie samo przycięcie (`setScissor`): przy rysowaniu połówkami wyłączyć `autoClear`.
5. **Tekstury 3D** nie mają mniejszych poziomów (Three.js r188 ich nie liczy).
6. **Błąd r188**: rozmiar tekstury trafia do zmiennej w miejscu pierwszego użycia, czasem w gałęzi, która się nie wykona — obejście w `renderer.js`.
7. **Moduły czekają na kartę**: `renderer.js` ma `await` na początku, więc skrypt laboratorium rusza po gotowości strony. Skrypt, który używa czegoś z `window`
   z innego modułu, musi ten moduł zaimportować (tak było w laboratorium życia i człowieka).
8. **Waga**: trzy pliki WebGPU to 2,5 MB (0,5 MB po spakowaniu).

## Spis własnych shaderów

`node tools/webgpu/shaders.mjs --write` liczy od nowa, `--files` wypisuje pliki z cechami. Wyjątek: pokazy (`pokazy/`,
`kraina-wulkanu/`) są osobnymi projektami i nie wchodzą do spisu.

<!-- spis -->
| Rodzina | Pliki | Łatki materiałów | Własne materiały | Linie GLSL |
|---|---|---|---|---|
| potok kamery i cienie | 12 | 0 | 11 | 604 |
| niebo, woda, ląd (scena bazowa) | 15 | 3 | 11 | 1057 |
| materiały modeli | 36 | 23 | 11 | 1534 |
| materiały i zjawiska (`js/render`, `js/scene`) | 28 | 14 | 8 | 595 |
| kosmos | 10 | 0 | 10 | 1065 |
| efekty | 10 | 0 | 10 | 340 |
| ciecze, gazy, odłamki | 3 | 2 | 1 | 86 |
| postacie z SDF | 3 | 0 | 1 | 551 |
| strony: laboratoria, start, narzędzia | 17 | 4 | 9 | 355 |
| **razem** | 134 | 46 | 72 | 6187 |

Cechy, które trzeba zmienić, a nie tylko przepisać: losowość z `sin()` — 1 plików, rozmiar punktów (`gl_PointSize`) — 16, zmiana fragmentów Three.js (`ShaderChunk`) — 10, odczyt pikseli — 5, bufor szablonu — 1.
<!-- /spis -->

## Kolejność (właściciel, 2027-01-01: wszystko na WebGPU)

1. ~~Losowość bez `sin()`~~ — 0.252.1.
2. ~~Potok kamery~~ — 0.257.0: soczewka, krople, autoekspozycja, wyostrzanie, głębia ostrości, zakamarki, cienie kontaktowe, podział A/B.
3. ~~Scena bazowa~~ — 0.257.0: niebo i pogoda, woda, ląd z biomami, słońce i cienie; edytor i gra.
4. ~~Materiały modeli, efekty, cząstki, kosmos~~ — 0.257.0; zostały strony z listy „Jeszcze przez WebGL”.
5. Przełączenie domyślnego renderera — dopiero gdy wszystko jest przeniesione i zmierzone.

Poza przejściem: „Ostatni termin” (`pokazy/szkola/`) i „Kraina wulkanu” — bez zmian (właściciel).
