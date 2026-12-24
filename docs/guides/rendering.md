# Rendering notes: ShipKit and BodyKit models, the sky

From the game Space (its `docs/guides/rendering.md`, split out of
[`architecture.md`](https://github.com/michalstankiewicz4-cell/Space/blob/main/docs/architecture.md)):
how the ShipKit and BodyKit models are lit and drawn, and the sky backdrop. The parts
about the game's own screens (Setup → Graphics, the ship cam, the game against the labs)
stayed in Space. The kits' APIs are in [`ship.md`](../labs/vehicles-space.md) and [`bodies.md`](../labs/bodies.md);
how the labs draw today (Three.js r186, the graphics of the labs from Battle): CLAUDE.md,
"Grafika", and [`look.md`](../labs/look.md).

## Rendering and ShipKit models

- **The game renders like the ship/body labs (v2.8.0)**: sRGB output,
  ACES filmic tone mapping (exposure 1.1) and
  `scene.environment = ShipKit.makeEnvironment(renderer)` — a PMREM of
  the labs' own generated space sky (`ShipKit.makeSpaceSky()`), so metal
  reflects and ShipKit models look as they do in `labs/vehicles-space.html`. Planets and
  the station pick up the reflections too. The skybox and the scene
  lights weren't retuned for it yet (the user's plan: later).
- **Color management (in the game Space: its `scene/colorManagement.js` — not a GameLaboratory file; here
  the labs use `THREE.srgbColor()` from `js/core/three-global.js`, CLAUDE.md, "Grafika")**: with sRGB output a
  material color is linear light, while every game color was picked for
  the old plain output — left alone, everything washed out (the teal
  ships came out nearly white). `manageSceneColors(scene)` runs every
  frame and converts each *new* material's `color`/`emissive`, each
  light's color and the fog color sRGB -> linear once (a WeakSet
  remembers what's done), so later spawns are covered too. It skips
  anything under `userData.shipkit` (ShipKit models and their effects are
  authored for this pipeline, like in the labs). Vertex colors are
  converted where written (particles
  copy already-converted material colors). Every game-made canvas texture
  goes through the game's `core/utils.js#sRGBTexture()` (Space; all are color textures).
  Custom `ShaderMaterial`s write their color untouched and need nothing.
  **A new material color set at runtime** (not at creation) would bypass
  the one-time conversion — convert it yourself.
- **Every body is BodyKit's (v2.11.0)**: the Sun (SOL: granulation,
  sunspots, corona billboard; keeps the game's PointLight for standard
  materials), the meteoroid (FERRUM, a GPU-displaced rock), every comet
  (COMET via `BodyKit.GAME_KINDS`: rock nucleus, coma, ion + dust tails
  pointing away from the Sun by themselves; `look.opts.velocity` bends
  the dust tail, `look.opts.activity = cometActivity(distance)` grows them
  near the Sun) and the black hole (ABYSS: horizon, Doppler-beamed disk,
  photon ring; `materializeBlackHole` adds an invisible 2.5 × radius pick
  sphere, `bh.pickMesh`, used by `scene/picking.js`). `bodyLookRef(slot,
  kind)` picks the lab body. Removed with it: the crack overlay, sun halo
  sprite and 3D rays, crossed-plane comet tail, sprite/ring black hole and
  their canvas textures (`world/textures.js` keeps only
  `makeRockGeometry` for debris and `generateDustTexture`),
  `bodyMeshParts.js` kept only the selection bracket (and was removed in
  v2.15, see "Selection frames" below).
- **Ship glow lights reach the bodies (v2.11.1)**: BodyKit shaders ignore
  THREE lights, so the setting looked like it did nothing (the light also
  sat inside the hull). Now it's behind the engines (`SHIP_LIGHT_*` in
  config.js, intensity × eased engine power), and `world/bodyVisual.js`
  passes the nearest visible ship lights to each body (`opts.lights`,
  max 4, BodyKit's `pointLightAt()`). Toggling it still recompiles the
  game's standard-material shaders once (a light count change). **Since
  v2.17.1 the two parts differ**: the scene PointLight is short and weak
  (`SHIP_LIGHT_INTENSITY` 0.8, `SHIP_LIGHT_RANGE` 2.2 — after the units
  shrank, the old 1.5 / 7 bathed the whole smaller station in teal), the
  body light keeps `SHIP_BODY_LIGHT_INTENSITY` 1.5 / `SHIP_BODY_LIGHT_RANGE`
  7 (scaled by the same eased engine power).

## Sky backdrop (nebulae, stars, pulsars)

- **Since v2.12.0 the sky is BodyKit's** (`js/models/bodies/bodykit.js`, the SKY
  group, kind `"sky"`; in the game Space a skybox module builds and updates it; the
  body lab's SKY tab edits it and the lab shows it behind every body). It
  replaces the old canvas nebula sphere, the `THREE.Points` starfield in
  `scene/setup.js` and the sprite pulsars (`scene/pulsars.js`, deleted).
- **Baked, not drawn live**: black space, a Milky Way band (clumps, dust
  lanes) and the nebulae (regions of domain-warped noise: glowing gas,
  wisps, hot cores, two colors, dark dust dimming only the gas) are a
  heavy full-screen shader, so BodyKit renders it once into a cube map
  (`CubeCamera`, 1024² per face at detail 1) and draws a sphere that just
  samples it (`textureCube` by direction — verified pixel-identical to the
  live shader, no face flips). It re-bakes only after a change (a slider,
  `setOctaves`), ~40–100 ms; the first bake + compile ~1.2 s is lost in
  the start-of-game shader compile (measured: the game's first-frame stall
  is the same ~1.15 s with or without the sky).
- **Stars and pulsars are points** (one `THREE.Points`, 14 000 max stars,
  `stars` picks how many via the draw range): colors from their
  temperature (`blackbody`), mostly faint, 40% crowding toward the Milky
  Way's plane, ~12% twinkling (`twinkle`); the first 6 vertices are
  pulsars (`pulsars` shows 0–6) with a period each, a bright core and
  cross-shaped beams drawn in the point sprite. Positions come from a
  seeded RNG (`seededRandom`), so a sky is the same for everyone.
- **Infinitely far**: `updateSkybox(dt)` (main loop) passes the camera
  position (`opts.center`) — the sky group follows the camera — and the
  renderer (`opts.renderer`, for the bake and the pixel ratio). Radius
  9000, inside the camera's far plane (12000). The display sphere draws
  first (`renderOrder -1000`, no depth write), the points are additive.
  BodyKit shaders don't use fog, so the old `fog:false` trap doesn't
  apply. The reflections (`scene.environment`) still come from ShipKit's
  lab sky (brighter than this black sky, which keeps the metal ships
  readable).


## Poziom jakości silnika (0.81.0)

Jedno miejsce, z którego czytają modele, materiały, efekty, woda i scena — `js/render/quality.js` (`QUALITY`,
`setQuality(gfx)`, `onQuality(fn)`). Ustawia go gra z ustawień gracza (`js/core/settings.js`, `settings.gfx`) przez
`applyGraphics` (`js/render/game-graphics.js`); bez ustawień — pełna jakość (laboratoria, edytor poza grą).

| Pole | Co zmienia | Gdzie |
|---|---|---|
| `lodBias` (`gfx.lod`, 0,5…2) | odległość przełączania modelu na wersję daleką: próg = max(`lodMin` prefabrykatu — domyślnie 40 m, przedmioty złomowiska 14 m — 6 × wielkość modelu) × `lodBias`, z zapasem ±10 % (bez migotania) | świat edytora (`js/engine/world.js`, `updateLod`); prefabrykat z `lod: true` buduje wersję daleką przez `build({ detail: 0.5 })` — kity z `detail` (mniej odcinków) albo LOD 1 (JunkKit), budowana przy pierwszej potrzebie, z własnym `tick`; model, którego części rusza zachowanie, zostaje bliski (zachowanie z `lodFree` — przedmiot, bryła — pozwala na daleki), chyba że prefabrykat ma `far` — kopię daleką z modelu, która co klatkę powtarza ustawienie jego części (pojazdy RoadKit, `js/models/shared/transform.js`) |
| `texture` (`gfx.texture`) | `low`: mapy MatKit generowane w połowie rozdzielczości (od następnego wczytania), filtrowanie anizotropowe 1 zamiast do 8 (od razu, wszystkie tekstury sceny) | `js/render/materials/matkit.js` (`textureRes`, `anisotropy`), tekstury JunkKit, `refresh()` |
| `fx` (`gfx.fx`, 0,25…1) | liczby cząstek efektów: pola `n`, `tailPerFrame`, `streaks`, `count`, `particles`, `perFrame` (odłamki, iskry, ogon kuli plazmy, holowanie…), ogień i dym pieca | `js/render/effects/effects.js` (przy budowie kitu — edytor buduje efekty od nowa po zmianie), `js/models/junkyard/fire.js` |
| `water` (`gfx.water`) | siatka morza 192 × 160 albo 96 × 80, drobne zmarszczki × 1 / × 0,5 | `js/labs/shared/stage.js` (`setWaterDetail`) |
| `view` (`gfx.view`, 0,5…1) | daleka płaszczyzna kamery × `view`, zasięg cieni × `view` | `applyGraphics` (kamera), świat edytora (`fitShadow`) |
| `smallShadows` (`gfx.smallShadows`) | siatki o promieniu kuli opisanej do 0,25 m nie rzucają cienia | `refresh()` |

Budynki miasta (CityKit, 0.82.0) mają wersję daleką innego rodzaju: zamiast mniej odcinków — płaskie ściany
z wypaloną fasadą i mapowaniem paralaksy (parallax occlusion mapping, `js/models/city/facade-material.js`); kafelki
wypalane w rozdzielczości z `textureRes` (jakość tekstur), a okna świecą nocą z `NIGHT` (świat edytora ustawia je
z pory dnia). Opis: [`../models/city.md`](../models/city.md).

Reszta ustawień grafiki (rozdzielczość obrazu, wygładzanie, cienie — niżej, „Cienie słońca”, światła dynamiczne, poświata,
jasność, nasycenie) — renderer i potok kamery (`applyGraphics`, `lookParams`). `refresh(scene, gfx)` poprawia to, co
pojawiło się później (ogień, lampy, wersje dalekie modeli) — ▶ Graj woła je co 0,5 s.

## Opcje grafiki gry (0.154.0)

Katalog `js/core/graphics-options.js` — jedno źródło opcji grafiki gracza: wartości domyślne i zakresy
(`js/core/settings.js` — `sanitize` sprawdza każde pole z katalogu), presety, ekran Opcje → Grafika (`graphicsScreen`),
polecenie API `graphicsOptions` (`describe()`), laboratorium grafiki i narzędzie z tabelą. Opcja: `id` (pole
`settings.gfx`), grupa, rodzaj (przełącznik, suwak, wybór), nazwa EN/PL, zakres, `tiers` (wartości presetów MIN /
NORMAL / MAX), koszt (`none` · `low` · `medium` · `high`), `needs` (`space` · `sea` · `shadows` — kiedy ma sens),
`auto: false` (preset AUTO nie rusza jej w czasie gry: przebudowuje świat albo przelicza shadery).

- **Preset** (`gfx.preset`): AUTO — NORMAL z rozdzielczością automatyczną (do 1,5), w czasie gry schodzi stopień
  niżej, gdy nawet najniższa rozdzielczość nie trzyma klatek przez 6 s, i wraca po 20 s zapasu
  (`js/render/auto-graphics.js`, `gfx.autoTier`); MIN — rozdzielczość ręczna 0,75, bez MSAA, cieni i świateł
  dynamicznych; NORMAL — rozdzielczość automatyczna do 1; MAX — do 2 (nadpróbkowanie), MSAA 8, cienie bardzo wysokie,
  filtrowanie 16. Ręczna zmiana pola presetu — `custom`. Zapis sprzed katalogu (`aa`) — MSAA 4 / 0, rozdzielczość
  ręczna, preset `custom`.
- **Rozdzielczość automatyczna** (`resMode: 'auto'`): skala obrazu za klatkami (`AutoResolution` z potoku kamery),
  0,5…`maxRes`, cel — `targetFps` (albo limit klatek, gdy niższy); czas klatki mierzony zegarem strony.
- **Limit klatek** (`fpsCap` 30 / 60 / 120): pętla świata (`js/engine/world.js`) pomija wywołania za wcześnie.
- **MSAA** (`msaa` 0 / 2 / 4 / 8): próbki celu potoku kamery (`look.setAA(n)`); **wyostrzanie** dodaje się do
  wyostrzania wyglądu sceny; **filtrowanie** (`aniso`) — `QUALITY.aniso`; **siła poświaty** mnoży poświatę wyglądu;
  **efekty kamery** wyłączone — bez ziarna, winiety, aberracji, zniekształcenia, kropel, brudu i odblasku;
  **efekty kosmosu** — soczewkowanie czarnej dziury i flara słońca (`world.js`, `look.space`).

## Cienie słońca (0.153.0)

`js/render/shadows.js` — wspólne dla sceny bazowej (`js/labs/shared/stage.js`: edytor, gra, laboratoria na scenie
bazowej) i laboratorium roślin.

- **Kaskady**: słońce to `SunLight` z Three r186 (`vendor/three/addons/lights/`) — dwie mapy cienia dopasowane do
  widoku kamery: bliska (ostra, kilka cm na teksel przy kamerze) i daleka. `createSun()` daje słońce zgodne
  z `DirectionalLight` w tym, czego używa kod (`position`, `target`, `shadow.mapSize`, `normalBias`): kierunek =
  `position − target.position`; `shadow.camera.far` to **zasięg cieni od kamery** [m] (`left/right/top/bottom` nie
  mają znaczenia). `stage.fitShadow(center, s)` ustawia zasięg na `min(zasięg jakości, max(25, 4 s))` — mały model
  dostaje krótszy zasięg i ostrzejszą bliską kaskadę.
- **Miękki półcień (PCSS)**: szerokość półcienia = odległość przeszkoda → punkt × 0,014 (tarcza słońca 0,53°
  i rozpraszanie w powietrzu): cień ostry przy styku, rozmyty dalej (korona drzewa, chmura liści). Szukanie
  przeszkód — 12 próbek, filtr — 16 (obrócone szumem na piksel), najwyżej 24 teksele. Działa na `BasicShadowMap`
  (próbki głębi z mapy); bez miękkich cieni — `PCFShadowMap` z filtrem stałej szerokości (5 próbek). Funkcja
  `getSunShadow` w `ShaderChunk.shadowmap_pars_fragment` podmieniona raz, przy imporcie modułu (gdy Three zmieni ten
  fragment — ostrzeżenie w konsoli i zwykłe cienie).
- **Bias w metrach**: 2 cm + półtora teksela danej kaskady, liczony w shaderze z macierzy kaskady (uv i głębia na
  metr) — kaskady mają inną skalę głębi niż jedna mapa, więc `shadow.bias` laboratorium nie jest tu używany;
  `normalBias` — metry wzdłuż normalnej, jak dotąd.

| Jakość (`gfx.shadowQuality`) | Mapa na kaskadę | Zasięg |
|---|---|---|
| `low` | 1024 | 120 m |
| `medium` | 2048 | 220 m |
| `high` (domyślna, laboratoria i edytor) | 2048 | 400 m |
| `ultra` | 4096 | 650 m |

`gfx.shadowSoft` — miękki półcień (domyślnie tak). Koszt: dwie kaskady rysują rzucające cień obiekty dwa razy
(w mapie 2 × 1); miękki cień to ~28 odczytów mapy na piksel zamiast 5 — przy słabej karcie wyłączenie miękkich cieni
albo niższa jakość oddaje najwięcej. Laboratoria z własnym słońcem (budowle, przekształcenia, budynki, studio) mają
jeszcze jedną mapę cienia (`DirectionalLight`).

### Cień kontaktowy (0.158.0)

`js/render/sea/look.js` — `look.setContact(k)` (0 — wyłączony; włączenie dokłada do celu sceny teksturę głębi
`FloatType`, rozwiązywaną z MSAA). W shaderze końcowym, przed naświetleniem: punkt widziany w pikselu (z głębi
i `projectionMatrixInverse`), normalna z pochodnych położenia, promień w stronę słońca — 16 kroków z szumem gradientowym
(stałym, nie migocze), długość ok. 40 pikseli (`clamp`: 8 cm – 1,5 m), grubość przeszkody najwyżej 0,6 długości (tło
daleko za nią nie zasłania). Ściany odwrócone od słońca pomijane (już są w swoim cieniu); zanikanie, gdy piksel ma
5–10 cm. Siła przy pełnym słońcu `CONTACT = 0,6` (`js/render/game-graphics.js`), mnożona przez wysokość słońca nad
horyzontem i `look.sunVisible` (chmury). Kierunek słońca z `look.sun(camera, dir)`; macierze z kamery, którą potok
rysuje (perspektywa albo ortograficzna). Ograniczenie: to przyciemnienie gotowego obrazu, nie samego światła słońca —
w miejscu już zacienionym przyciemnia trochę dalej (jak cień otoczenia); bez wygładzania w czasie widać drobny szum.
Włączony w świecie edytora i gry (`js/engine/world.js`), opcja gry `contactShadows`; laboratoria — bez niego.

### Miękkie cienie lamp (0.199.0)

`js/render/shadows.js` — `softLamp(light, { size, map, near, far, still })` włącza cień reflektora albo światła punktowego;
`size` to promień świecącej powierzchni w metrach. Półcień = `size × (z − z_przeszkody) / (z_przeszkody × z)` — jak z tarczy
tej wielkości: ostry przy styku, szerszy dalej i przy większej lampie. 16 próbek szukania przeszkód, 24 próbki filtru,
najwyżej 0,16 rad. Próbka porównywana jest z płaszczyzną ścianki (normalna z pochodnych położenia), więc szeroki filtr nie
zacienia ściany nią samą. Rozmiar idzie do shadera jako ujemny `shadow.radius`; lampy z dodatnim działają jak dotąd.
Przy ostrych cieniach (`gfx.shadowSoft` wyłączone) ta sama lampa daje cień ostry.

Światło punktowe rysuje mapę sześć razy, a materiał mieści 16 tekstur — `js/render/lamp-shadows.js`
(`createLampShadows(root)`) wybiera najwyżej 4 lampy najbliżej kamery i liczy ich mapy tylko raz (nieruchome wnętrze).
Rozmiar lampy podaje model: `light.userData.lampSize`. Mapę zwalniać przez `dropShadowMap(light, renderer)`: samo
`shadow.map.dispose()` zostawia na karcie sześcienną teksturę głębi światła punktowego (Three r186).

Sprawdzenie (stół z przedmiotami, 960 × 600, średnia różnica od wzorca — 96 ostrych cieni z lampy przesuwanej po jej tarczy,
w stopniach 0–255): światło punktowe 0,19 (cień ostry 0,43), reflektor 0,24 (0,46).

### Zakamarki — okluzja otoczenia (0.199.0)

`js/render/screen-ao.js`, `look.setAO(siła, promień w metrach)` — z głębi obrazu, metodą horyzontów (GTAO, Jimenez i in. 2016):
w połowie rozdzielczości, 2 płaszczyzny × 2 strony × 5 kroków, wygładzenie 4 × 4 omijające krawędzie. Próbki zawsze ze środka
piksela głębi — inaczej podłoga oglądana pod kątem ma pasy. Opcja gry `ambientOcclusion` (domyślnie wyłączona; siła `AO = 0,7`,
promień 0,5 m). Ograniczenia: widzi tylko to, co na obrazie; szkło i woda są pomijane; przyciemnia gotowy obraz, więc także
światło lamp.

### Szybka głębia ostrości (0.199.0)

`js/render/film/fast-dof.js`, `look.setDof({ aperture, focus } | null)` — jedno rysowanie sceny i rozmycie z głębi, krążek
rozproszenia z tej samej soczewki cienkiej co w dokładnej kamerze (`shoot.js`). Małe krążki (do 6 pikseli) wprost z pełnego
obrazu, większe z połowy rozdzielczości (48 próbek). Przyciemnienie zakamarków nakładane jest przed rozmyciem, cień kontaktowy
jest wtedy wyłączony. Bez rozmycia ruchu.

Różnica od wzorca (256 podklatek, ta sama miara): otwór 5 cm — 0,49 i 0,53 (8 podklatek: 0,46 w pierwszym ujęciu); otwór
20 cm — 1,27 (8 podklatek: 1,28). Czas klatki tej sceny na karcie programowej (SwiftShader, bez prawdziwej karty): zwykła ok. 320 ms,
z zakamarkami ok. 365 ms, z głębią ok. 495 ms, dokładna z 8 podklatek ok. 2020 ms. Na prawdziwej karcie proporcje mogą być inne —
sprawdzać oknem Wydajność.

### Światło przez liście i papier (0.158.0)

`js/render/translucency.js` — `translucent(material, { amount, tint })` dokłada w `RE_Direct_Physical` światło
z tyłu powierzchni: `kolor × amount × tint × back × (0,6 + 1,4 × patrzenie pod światło) / π`. Światło bezpośrednie
niesie już cień, więc gruba bryła nie świeci od tyłu (jej tylna ściana jest w cieniu przedniej); dlatego tylko przy
mapie cieni i na siatkach z `receiveShadow`. Liście PlantKit (`amount 0,5`, barwa żółtozielona), papier MatKit
(`0,35`). Przełącznik `TRANSLUCENCY.value` (opcja gry `translucency`) — jednolity, bez przeliczania shaderów.

## Wydajność silnika (0.159.0)

Właściciel, 2026-12-04: przegląd „czy projekt jest optymalny” — pomiar gotowych scen (wywołania rysowania, trójkąty,
czas głównego wątku), potem poprawki bez zmiany wyglądu i fizyki.

| Scena (na klatkę) | Przed | Po |
|---|---|---|
| Warsztat — wywołania rysowania | 1511 | 450 |
| Złomowisko — wywołania rysowania | 566 | 364 |
| Złomowisko — trójkąty | 4,0 mln | 1,3 mln |
| Przedmioty: 300 brył, 4 s ruchu (Node) | 7,5 s | 3,2 s |

- **Sklejanie nieruchomych części** (`js/engine/merging.js`): części modelu o tym samym materiale (albo takim samym —
  ten sam podpis zwykłego MeshStandardMaterial: barwy, liczby, tekstury) rysuje jedna siatka w układzie modelu.
  Oryginały zostają w drzewie, na warstwie `LAYER` (31), której nie rysuje kamera ani cień; promień trafia w nie przez
  sklejoną siatkę (`h.object` — oryginalna część), więc wskazywanie, chodzenie i kliknięcia działają jak dotąd. Część
  wypada sama, gdy się rusza względem modelu, znika, zmienia materiał (także barwę), geometrię, wierzchołki albo cień;
  wraca po 3 s bezruchu. Sklejanie od nowa — najwyżej ~150 tys. wierzchołków na klatkę, w międzyczasie części rysują
  się same (obraz bez zmian). Bez sklejania: przezroczyste, wielomateriałowe, instancje, szkielet, morfy, własny
  shader, `renderOrder`, `frustumCulled: false`, częściowy zakres, ponad 20 tys. wierzchołków, `userData.noMerge`.
  `world.merge.enabled = false` — wszystko osobno (pomiary), `world.merge.stats()`.
- **Daleka kaskada bez drobiazgów** (`js/render/shadows.js`): rzucający cień o promieniu poniżej ~2 tekseli dalekiej
  kaskady (0,3–1,5 m, `sun.userData.farMinR`) rysuje się tylko w bliskiej. Odświeżanie dalekiej kaskady rzadziej niż
  co klatkę — nie zrobione: Three czyści całą mapę kaskad naraz, a stara mapa z nowymi macierzami przesuwałaby cienie.
- **Instancje odrzucane poza widokiem** (`js/engine/instancing.js`): obrys wszystkich kopii co klatkę
  (`computeBoundingSphere`), więc kamera i każda kaskada pomijają paczkę, której nie widzą.
- **Trzeci poziom szczegółów instancji** (`js/engine/world.js`, `js/render/simplify.js`): od 3 × progu wersji dalekiej
  — wersja daleka z geometrią uproszczoną przez grupowanie wierzchołków (komórka ~1/16 przekątnej), wspólna dla kopii.
- **Przedmioty na lądzie** (`js/behaviors/land/items.js`): pary tylko z nakładających się przedziałów na osi x (sweep
  and prune) i w tej samej kolejności co wcześniej, prostopadłościany maszyn liczone raz na krok, kontakty i wektory
  pomocnicze wielokrotnego użytku — wynik **identyczny co do bitu** (sprawdzone: te same bryły, 4 s ruchu).
  Osobny wątek — nie: maszyny, chwytak i pojazd liczą się w tym samym kroku 1/240 s co przedmioty (odrzut, ruchome
  prostopadłościany); w wątku dostawałyby położenia sprzed klatki. Do wspólnego silnika brył (`TODO.md`).
- **Macierze sceny raz na klatkę** (`js/engine/world.js`): po `inst.update()` renderer nie przechodzi drzewa drugi raz
  (`scene.matrixWorldAutoUpdate = false` na czas rysowania).
- **Tekstury MatKit w wątkach** (`js/render/materials/matkit-worker.js`): przy 3 rdzeniach i więcej makeMaterial
  oddaje materiał od razu (tekstury jednolite z barwy opisu), mapy liczą wątki (do 4) i podmieniają zawartość tych
  samych tekstur; strona gry czeka na nie przed „Start” (`texturesReady()`, najwyżej 20 s). Przy 1–2 rdzeniach — od
  razu, jak dotąd (wątek tylko odebrałby czas rysowaniu). Teren i fasady miasta liczą się dalej w głównym wątku
  (w zmierzonych scenach: fasady ~2 s w „Tornado nad Warszawą”, teren — mało).

## Efekty kosmosu w potoku kamery (0.54.0)

`js/render/space-fx.js` — soczewkowanie grawitacyjne (czarna dziura: obiekt ukryty, obraz zagięty wokół niej,
obiekt narysowany na wierzchu), flara słońca i promienie światła; algorytmy z PostKit. LookPipeline
(`js/render/sea/look.js`) wykonuje je, gdy ma `space = { lens: { object, position, radius }, flare: { position, radius,
strength, rays } }`, na liniowym obrazie sceny przed obróbką kamery (jasność do progów flary ściśnięta x / (1 + x)).
Edytor sceny ustawia je w kosmosie z ciał „Abyss” i „Sol” w scenie.
