# Laboratorium budynków — `labs/buildings.html` (BaseKit)

Moduły bazy na planecie, jeden po drugim: zbudowany, jako hologram (podgląd stawiania) i w trakcie budowy. To samo, co
stawia gracz w laboratorium powierzchni (`labs/surface.html`, [surface.md](surface.md)); scena edytora — prefabrykaty
modułów bazy. Nie mylić z laboratorium miasta (`labs/city.html`, budynki CityKit — [city.md](city.md)) ani z budynkami
z części HouseKit (tryb zniszczenia miasta — [../models/houses.md](../models/houses.md)).

## Pliki

| Co | Gdzie |
|---|---|
| Strona | `labs/buildings.html` |
| Skrypt laboratorium (scena, okna) | `js/labs/buildings/buildings.js` |
| Kit modułów (model) | `js/models/base/basekit.js` (moduł ES, też `window.BaseKit`) |
| Bazy na powierzchni (zapis, stawianie, rozbiórka) | `js/envs/land/surfacekit/surfacekit.js` (`bases`), `ground.js` (`G.place`, `G.removeUnderPointer`) |

## BaseKit — kontrakt

Jednostki: metry, początek w środku podstawy modułu, w górę +Y, „przód” +Z. Każdy moduł stoi na swoim obrysie (okrąg
`footprint`). Budowa z generatorów ShipKit (poszycie, ogniwa słoneczne, kratownice); poszycie — materiał MatKit
(`BASE_MATKIT`, UV w metrach `js/render/materials/metric-uv.js`); `materials` modułu to jego gniazda — scena może
podmienić materiał gniazda (`js/scene/materials.js`).

- `MODULES` — `[{ id, name, footprint, height, maxSlope, build (s), cost: [[surowiec, n]], wet }]`:
  lądowisko `pad`, moduł mieszkalny `hab`, panele słoneczne `solar`, kopalnia `drill`, rafineria `refinery`,
  magazyn `depot`. `maxSlope` — największe nachylenie gruntu, `wet` — może stać w płytkiej wodzie.
- `buildModule(id, { detail })` → `{ group, ghost, setProgress(p, worldUp?), setGhostState('ok' | 'bad'), update(t, dt), height, footprint }`
  - `setProgress(0…1)` — budowa: bryła rośnie od gruntu (płaszczyzna przycinania), hologram pokazuje resztę, świecący
    pierścień na froncie pracy; renderer potrzebuje `renderer.localClippingEnabled = true`.
  - `setGhostState` — podgląd stawiania: błękitny (wolno) albo czerwony (nie wolno).
  - `update` — części animowane (światła, wiertło, linie hologramu).
- `disposeModule(module)` — zwalnia geometrię, klonowane materiały, hologram i pierścień.

## Okna laboratorium

- **Moduły** — zakładki modułów; wiersz wybranego: obrys, wysokość, nachylenie, czas budowy, koszt.
- Podgląd: **Zbudowany**, **Hologram ok / zły** i suwak postępu budowy (z animacją), obrót kamery.

## Zapis baz (powierzchnia)

Bazy leżą w `localStorage` (`gameLab.bases`, ta przeglądarka). Odczyt sprawdza zapis (0.160.0): skończone `lat`/`lon`,
lista modułów znanych typów ze skończonymi liczbami — niepoprawne moduły są pomijane, niepoprawna baza to brak bazy
(wejście na powierzchnię się nie przerwie). `G.place()` zwraca `{ ok: false, why: 'storage' }`, gdy przeglądarka nie
zapisała — moduł wtedy nie staje.
