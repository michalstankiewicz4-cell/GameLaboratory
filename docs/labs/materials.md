# Laboratorium materiałów (`labs/materials.html`)

Jedna biblioteka materiałów dla wszystkich laboratoriów i gier. Kit: **MatKit** (`js/render/materials/matkit.js`);
strona: `js/labs/materials/materials.js`, arkusz `ui/pages/materials.css`. Podgląd na bryłach (kula, sześcian, płyta,
walec, węzeł, wszystkie naraz) w scenie bazowej (niebo, grunt, słońce z cieniem, odbicia z nieba), ze słońcem do
przesuwania (okno Światło) — nierówności widać w świetle bocznym.

## Materiał to opis

```json
{ "kind": "plate", "color": "#6d6a66", "color2": "#3a2f28", "tile": 2, "seed": 1,
  "roughness": 0.6, "metalness": 0.7, "bump": 1, "wear": 0.4, "dirt": 0.4, "rust": 0.7, "panels": 3, "rivets": 1 }
```

- `kind` — rodzaj powierzchni: `metal` (gładki albo szczotkowany: `brushed`), `plate` (blacha: `panels`, `rivets`),
  `paint` (malowany metal: odpryski do metalu), `wood` (`planks`, `grain`), `rock` (`cracks`, `grains`), `concrete`
  (`pores`), `brick` (`bricks`), `paper` (`fibres`), `fabric` (`threads`), `plaster` (`trowel`), `tiles` (glazura: `tiles` — kafli w kafelku, `grout` — szerokość fugi, `wave` — falistość
  powierzchni kafli; kafle równo ułożone, zaokrąglone brzegi, gotowy „Ceramic tiles (white, glazed)”), `ice` (`cracks`),
  `grass` (trawa: `blades` — źdźbła, trzy warstwy cienkich kresek, plamy suchej trawy w barwie `color2`; gotowy „Grass” —
  grunt sceny bazowej, który dokłada zmienność w położeniu świata), `bark` (kora drzew: `style` — warstwa kory
  z `js/render/materials/bark.js`, tej samej, z której biorą korę GrowKit — `oak.old`, `oak.young`, `crape.*`, `birch.*`
  z grubą korą u nasady `birch.rough` — i PlantKit — `plant.<gatunek>`; gotowe „Bark (oak, old)”, „Bark (birch)”,
  „Bark (crape myrtle, peeling)”; właściciel, 2026-12-21: kora jako powierzchnia, jak metal). Barwy kory są w jej stylu —
  `color` i `color2` jej nie zmieniają (w oknie schowane).
- `color`, `color2` — barwa główna i druga (fugi, słoje, zaprawa, metal pod farbą…); `tile` — ile metrów ma jeden
  kafelek (powtórzenia na modelu); `roughness`, `metalness`, `bump` (siła nierówności).
- **Starzenie:** `wear` — rysy, a na farbie odpryski do gołego metalu; `dirt` — brud w zagłębieniach i plamami;
  `rust` — plamy rdzy i zacieki w dół (szorstka, nie metaliczna).
- **Lakier:** `coat` (0–1) — gładka bezbarwna warstwa na wierzchu, `coatRough` — jej szorstkość; błyszczy równo nad słojami i matową
  farbą. Gotowe „Lacquered wood (mahogany)”, „Lacquered paint (car body)”.
- **Miód** (`honey`: `clear` — przejrzystość, `thick` — grubość warstwy w metrach, `bubbles`): światło przechodzi (współczynnik
  załamania 1,49), a barwa pogłębia się z grubością. Lakier i miód to `MeshPhysicalMaterial`; miód rysuje scenę dodatkowo raz na klatkę.
- `seed` — ziarno: ten sam opis i ziarno dają ten sam materiał.

Gotowe (`PRESETS`): blacha, stal szczotkowana, zardzewiała stal, malowany kadłub, aluminium, miedź, złoto, deski,
pokład okrętu (tek), granit, piaskowiec, wapień, bazalt (1.1.0 — dla laboratorium skał), beton, cegła, papier, płótno, tynk, lód. Zapisane pod nazwą — zasób
**material** (`js/scene/assets.js`).

## Mapy

Generator (`generate(opis, res)`) liczy na kafelku zawiniętym (szum, komórki spękań i wzory łączą się na brzegach):
barwę, wysokość, szorstkość, metaliczność i zacienienie zagłębień (AO, z wysokości). `makeMaterial(opis, { res })` →
`MeshStandardMaterial` z mapą barwy (sRGB), mapą normalnych (z wysokości, siła `bump`) i jedną teksturą AO /
szorstkość / metaliczność (kanały R, G, B — jak czyta je Three.js); `material.userData.tile` — metry na kafelek.
Kierunek nierówności: wiersz tekstury to `v` (rośnie w górę), więc zielony kanał normalnej to spadek wysokości w stronę większego `v`; na obrazku PNG
pierwszy wiersz jest u góry, więc tam jest odwrócony (0.221.1). W rzędzie muru jest zawsze całkowita liczba cegieł (`bricks` / 2, zaokrąglone), a słoje
drewna biegną od końca deski, więc na łączeniu kafelków nic się nie urywa (0.221.2).
`canvases(mapy)` — podglądy map (okno Mapy: klik — PNG, „Tiled 3 × 3” — sprawdzenie, że nie ma szwów).
Czas: kafelek 512 px ok. 0,5 s; 1024 i 2048 px — z kartą ładowania.

## API dla AI

`window.MaterialApi`: `make(opis)` → opis po sprawdzeniu (i podgląd), `def`, `presets`, `kinds` (rodzaje i ich pola),
`maps()` → mapy jako PNG, `save(nazwa)` → zasób `material`. Zakładka **API** w konsoli: opis jako JSON.

## Dalej (plan)

Na MatKit są już m.in. budowle, moduły bazy, bloki, ulice, wnętrza i maszyny. Reszta materiałów powstaje w wielu miejscach: część modeli tworzy własne, okręty `js/render/sea/materials.js` (z Battle: brud, pokład), teren — barwy
skał LandKit, laboratorium sztuki — powierzchnie 2D (płótno, papier, drewno, pergamin, metal). Przenoszenie na MatKit
**stopniowo**, rodzina po rodzinie, z doktorem modeli i porównaniem obrazów (podmiana zmienia wygląd). Potem: tryb 3D laboratorium sztuki (faktura farby jako mapa nierówności),
złocenie ramy (złoto płatkowe na bolusie), wybór poziomu starzenia dla gier (`TODO.md`). Osobna próba materiału z klocków:
[material-stack.md](material-stack.md).

**Zrobione (0.120.0):** pierwsza rodzina — budowle (`js/models/structures/materials.js`): duże powierzchnie (kadłub,
pokład, nadbudówki, dźwigi, silosy, nogi, beton, bloki falochronu, kamień, pale, nawierzchnia) to materiały MatKit
(`STRUCT_MATKIT` — opisy, które laboratorium może pokazać i zapisać), drobne części zostają barwami. Modele z prymitywów
mają UV 0…1 na ścianę, a kafelek MatKit ma `tile` metrów — `metricUV(root)` (`js/render/materials/metric-uv.js`) liczy UV
w metrach rzutem pudełkowym (budowa w `buildStructure`). Doktor modeli i porównanie zrzutów z trzech ujęć każdej
budowli — wygląd jak przedtem. W scenie pole `materials` obiektu podmienia materiał gniazda (`js/scene/materials.js`,
[opis](../scene/README.md)).

**Zrobione (0.135.0):** druga rodzina — moduły bazy BaseKit (`js/models/base/basekit.js`, laboratorium budynków
i powierzchni): blacha `hull` i `dark` z MatKit (`BASE_MATKIT`: blacha z panelami i nitami, 2 m na kafelek) zamiast
tekstury blachy ShipKit rozciągniętej na każdą ścianę; UV w metrach (`metricUV` w `buildModule`). Lądowisko (oznakowanie
na teksturze), ogniwa słoneczne, szkło i światła bez zmian — `metricUV` zostawia UV grup bez MatKit w siatce z kilkoma
materiałami. Żółty pasek z tekstury blachy ShipKit zniknął (złote pierścienie z geometrii zostały). Gniazda dla sceny:
`hull`, `dark` (kopie z płaszczyzną cięcia budowy — podmieniony materiał jej nie ma, w scenie moduł stoi gotowy).
