# Renderowanie — jakość, cienie, opcje grafiki, wydajność

Jak silnik rysuje: Three.js r188, potok kamery `js/render/sea/look.js` ([look.md](../labs/look.md)), zasady w `CLAUDE.md`, „Grafika”. Kity z gry
Space (ShipKit, BodyKit) rysują się w tym samym potoku; ich API: [vehicles-space.md](../labs/vehicles-space.md), [bodies.md](../labs/bodies.md).
Jak rysowała je sama gra: [`../history/space-rendering.md`](../history/space-rendering.md).

## Aktualizacja Three.js (r186 → r188, 2027-01-01)

Silnik (`vendor/three/`) i pokazy (`pokazy/lib/three-0.188/`, także „Skraj lasu” na WebGPU) mają r188; „Kraina wulkanu” miała je już wcześniej.

- **Odbicia**: od r188 powierzchnie odbijają też światło nieba i rozproszone (`HemisphereLight`, `AmbientLight`). Gdy jest mapa otoczenia, to drugie
  odbicie tego samego światła i ciemne rzeczy oraz szkło bledną. Dlatego scena bazowa, terrarium, zwierzęta, kuźnia i minerały wołają
  `envOnlyReflections()` (`js/render/env-reflections.js`): odbija się tylko mapa otoczenia. Bez mapy otoczenia metal odbija niebo.
- **Mapy otoczenia** (PMREM) to teraz tekstury sześcienne. Własny shader nie może czytać `scene.environment` jako obrazka 2D.
- **Łatki fragmentów Three.js** (`ShaderChunk`): cienie `js/render/shadows.js`, przeświecanie `js/render/translucency.js`, miasto
  `js/models/city/facade-material.js`, ciecz `js/render/chem/vessel-liquid.js`, relief skóry `js/render/skin/skinkit/maps.js`, dąb i gołąb
  `js/labs/shared/nature-core.js`. `String.replace` bez trafienia nic nie zgłasza: po aktualizacji sprawdza to próba R-05 (`tools/quality/tests/review-2027-01.mjs`).
- **Dodatek do światła każdej lampy**: `perLight(material, { name, pars, body, uniforms })` z `js/render/per-light.js` — jeden tekst na WebGL i WebGPU, niesie cień lampy
  i łączy się z innymi łatkami (światło w skórze, połysk włosów).
- **Łatka na łatce**: gdy ktoś rozwinął `#include <…>`, następny już go nie znajdzie. W SkinKit służy do tego `afterChunk` (znacznik po fragmencie).
- `PCFSoftShadowMap` nie istnieje (zwykły `PCFShadowMap` jest miękki), a grubość warstwy iryzacji to `iridescenceThicknessMinimum` i `…Maximum`.
- Skok z r180 (pokazy): mapa cienia to teraz tekstura głębi, czytana przez `sampler2DShadow` z `shadow.map.depthTexture` (dawniej liczba upakowana w barwie
  `shadow.map.texture`), `vColor` ma zawsze cztery składowe, a barwy materiału to `diffuseContribution` i `specularColorBlended`.
- „Ostatni termin” (`pokazy/szkola/`) jest na r188 od wersji 0.16.0 (nowy potok światła, opis w jego `docs/kod.md`).
- **WebGPU („Skraj lasu”)**: przebieg cieni liczy `colorNode` tylko dla materiału z przezroczystością, więc `discard()` w `colorNode` nie wycina już dziur
  w cieniu (pod drzewami znikły plamy słońca). Wycięcia liści, sierści i trawy są w `maskNode`. Światło półkuli bez odbić: `SkyLightNode` w `js/sky.js`
  tego pokazu (`HemisphereLight.registerNode`). WebGPU da się sprawdzić bez karty graficznej: Chromium z `--use-webgpu-adapter=swiftshader`.
- **Losowość w shaderze** — tylko z `js/core/hash.js` (`HASH_GLSL`: `hash12`, `hash13`, `hash22`), nigdy `fract(sin(…))`:
  na każdej karcie wychodziłby inny wzór. Opis i uwaga o argumentach na górze pliku.
- **Silnik na WebGPU**: próba na laboratorium minerałów, spis shaderów i wnioski — [`../tools/webgpu.md`](../tools/webgpu.md).
- Przejrzany cały [przewodnik migracji](https://github.com/mrdoob/three.js/wiki/Migration-Guide) od r180 do r188. Nie używamy niczego z usuniętych dodatków
  (`SSRPass`, `SSAOPass`, `TAARenderPass`, `Water2`, `LightProbe`…). Bez mapy otoczenia woda i metal są trochę jaśniejsze (np. Transformator, ok. 3%).
  Zaciemnienie z map AO jest słabsze na jasnych materiałach; tego nie wyrównujemy.
- **Otwarty błąd r188** ([#36144](https://github.com/mrdoob/three.js/pull/36144)): w TSL zapis `tablica.element( o ).assign( … )` trafia zawsze w element 0, gdy
  `o` to zmienna ustawiana osobno przez `o.assign( … )`. Sprawdzone próbą: zmienna z wartością od razu (`wyrażenie.toVar()`), jak w falach „Krainy wulkanu”
  (`src/fale.js`), i wbudowany `instanceIndex` liczą dobrze. W nowych obliczeniach WebGPU nie pisać indeksu przez `assign`, dopóki błąd jest otwarty.
- Sprawdzenie: zrzut każdej strony przed i po, z zatrzymanym zegarem i stałym losem, przy gęstości pikseli 1 i 2.

## Niebo kosmosu (BodyKit)

Grupa SKY w `js/models/bodies/bodykit.js` (rodzaj `sky`; ustawia je laboratorium ciał niebieskich, w scenie `env.sky`):

- **Tło jest wypieczone:** Droga Mleczna i mgławice to ciężki shader, więc liczą się raz do mapy sześciennej (`CubeCamera`, 1024² na ścianę przy
  szczegółach 1), a kula nieba tylko ją czyta. Nowe wypiekanie dopiero po zmianie ustawień.
- **Gwiazdy i pulsary to punkty** (jedno `THREE.Points`, do 14 000): barwa z temperatury, część mruga, pulsary mają własny okres i wiązki.
  Położenia z ziarna, więc niebo jest zawsze takie samo.
- **Nieskończenie daleko:** grupa nieba idzie za kamerą (`opts.center`), rysuje się pierwsza i bez zapisu głębi; mgła jej nie dotyczy.

## Poziom jakości silnika (0.81.0)

Jedno miejsce, z którego czytają modele, materiały, efekty, woda i scena — `js/render/quality.js` (`QUALITY`,
`setQuality(gfx)`, `onQuality(fn)`). Ustawia go gra z ustawień gracza (`js/core/settings.js`, `settings.gfx`) przez
`applyGraphics` (`js/render/game-graphics.js`); bez ustawień — pełna jakość (laboratoria, edytor poza grą).

| Pole | Co zmienia | Gdzie |
|---|---|---|
| `lodBias` (`gfx.lod`, 0,5…2) | odległość przełączania modelu na wersję daleką: próg = max(`lodMin` prefabrykatu — domyślnie 40 m, przedmioty złomowiska 14 m — 6 × wielkość modelu) × `lodBias`, z zapasem ±10 % (bez migotania) | świat edytora (`js/engine/world.js`, `updateLod`); prefabrykat z `lod: true` buduje wersję daleką przez `build({ detail: 0.5 })` — kity z `detail` (mniej odcinków) albo LOD 1 (JunkKit), budowana przy pierwszej potrzebie, z własnym `tick`; model, którego części rusza zachowanie, zostaje bliski (zachowanie z `lodFree` — przedmiot, bryła — pozwala na daleki), chyba że prefabrykat ma `far` — kopię daleką z modelu, która co klatkę powtarza ustawienie jego części (pojazdy RoadKit, `js/models/shared/transform.js`) |
| `texture` (`gfx.texture`) | `low`: mapy MatKit generowane w połowie rozdzielczości (od następnego wczytania), filtrowanie anizotropowe 1 zamiast do 8 (od razu, wszystkie tekstury sceny) | `js/render/materials/matkit.js` (`textureRes`, `anisotropy`), tekstury JunkKit, `refresh()` |
| `fx` (`gfx.fx`, 0,25…1) | liczby cząstek efektów: pola `n`, `tailPerFrame`, `streaks`, `count`, `particles`, `perFrame` (odłamki, iskry, ogon kuli plazmy, holowanie…), ogień i dym pieca | `js/render/effects/effects.js` (przy budowie kitu — edytor buduje efekty od nowa po zmianie), `js/models/junkyard/fire.js` |
| `water` (`gfx.water`) | siatka morza 192 × 160 albo 96 × 80, drobne zmarszczki × 1 / × 0,5 | `js/scene/stage.js` (`setWaterDetail`) |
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

`js/render/shadows.js` — wspólne dla sceny bazowej (`js/scene/stage.js`: edytor, gra, laboratoria na scenie
bazowej) i laboratorium roślin.

- **Kaskady**: słońce to `SunLight` z Three.js (`vendor/three/addons/lights/`) — dwie mapy cienia dopasowane do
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
Rozmiar lampy podaje model: `light.userData.lampSize`. Mapę zwalnia `dropShadowMap(light)`.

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
