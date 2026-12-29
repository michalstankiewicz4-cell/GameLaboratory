# Materiał z klocków (laboratorium testowe)

`labs/material-stack.html` — próba (właściciel, 2026-12-29): jeden materiał, który zaczyna jako **zwykły kolor**, a każdy checkbox dokłada
jeden **klocek** z własnymi suwakami. Laboratorium materiałów (`materials.md`), MatKit i modele się nie zmieniły i z tego nie korzystają.

Kod: StackKit `js/render/materials/stack/` — `stack.js` (lista klocków, sprawdzanie opisu, budowa materiału, koszt), `surface.js` (wspólny shader),
`bake.js` i `bake-worker.js` (mapy z MatKit, w wątku), `blocks/` (jeden klocek — jeden plik). Strona: `js/labs/material-stack/material-stack.js`.

## Zasady

- **Klocek to jeden plik.** Okno „Klocki” buduje się z listy, więc nowy klocek to plik w `blocks/`, wpis na liście w `stack.js` i polskie słowa
  w `ui/i18n/pl/labs/material-stack.js`. Pola klocka opisuje nagłówek `stack.js`.
- **Wyłączony klocek nic nie kosztuje**: jego kodu nie ma w shaderze. Bez wzoru i starzenia nie powstaje żadna tekstura. Materiał jest zwykły
  (`MeshStandardMaterial`), a rozszerzony (`MeshPhysicalMaterial`) dopiero, gdy klocek tego wymaga.
- Wartości wyłączonego klocka zostają zapamiętane. Suwaki klocków działających na karcie zmieniają obraz od razu; wzór i starzenie liczą mapy od nowa.

## Wzorzec i materiały

**Wzorzec** ma wszystkie klocki, wyłączone (cienie włączone). **Materiał** zapisuje tylko różnice (`materials.js`): szkło to przejrzystość i mała
szorstkość, o rdzy nic nie wie, ale można ją w nim włączyć. Na liście są szkło i materiały biblioteki MatKit przepisane na klocki (bez miodu):
wzór, nierówności i cień w zagłębieniach, a starzenie i lakier tylko tam, gdzie materiał je ma. Nowy materiał = wpis w `MATERIALS`.

## Klocki

| Grupa | Klocek | Co robi |
| --- | --- | --- |
| Podstawa | zawsze | kolor, szorstkość, metaliczność, ziarno |
| Wzór | `pattern` | mapy z MatKit: cegła, drewno, blacha, skała… (bez miodu) |
| Ułożenie (UV) | `uv` | obrót, rozciągnięcie, przesunięcie |
| | `triplanar` | wzór rzucony z trzech stron, bez UV modelu; trzy razy więcej odczytów |
| | `norepeat` | kafelek brany w różnych miejscach i mieszany (Heitz i Neyret 2018, wagi jak u Mikkelsena 2022); fugi zostają na miejscu |
| Relief | `bumps` | mapa normalnych |
| | `depth` | głębia w metrach krokami wzroku (parallax occlusion); obrys modelu się nie zmienia |
| | `cavity` | mniej światła otoczenia w zagłębieniach |
| Starzenie | `wear`, `dirt`, `rust` | rysy, brud, rdza — także bez wzoru |
| Odbicia | `reflections` | siła odbić otoczenia (błysk słońca zostaje) |
| | `coat` | lakier |
| | `anisotropic` | kierunkowy połysk (stal szczotkowana) |
| | `iridescence` | tęczowy nalot, grubość w nanometrach |
| | `sheen` | meszek tkaniny |
| Światło przez materiał | `glass` | szkło: załamanie i barwa z grubości; scena rysuje się jeszcze raz |
| | `through` | prześwitywanie pod światło (`js/render/translucency.js`) |
| Emisja | `emission` | świecenie: całość, zagłębienia albo wypukłości |
| Cienie | `castShadow`, `receiveShadow` | cechy obiektu, tu dla wygody |

`triplanar`, `norepeat`, `uv` i cały relief potrzebują map, czyli wzoru albo starzenia — bez nich okno o tym mówi.

## Opis materiału i API

```json
{ "color": "#9a4b35", "roughness": 0.8, "metalness": 0, "seed": 1,
  "blocks": { "pattern": { "on": true, "kind": "brick", "tile": 1.2 }, "bumps": { "on": true }, "depth": { "on": true, "depth": 0.05 } } }
```

`StackApi`: `set(opis)` (brak klocka = wyłączony), `on(id, pola?)`, `off(id)`, `plain()`, `use(id)`, `materials()`, `get()`, `blocks()` (pola z zakresami), `cost()`.
Zły argument daje błąd z opisem. Obietnice kończą się, gdy zmianę widać.

## Czego tu nie ma

Zapisu jako zasób, podpięcia do modeli i sceny ani przejścia dotychczasowych materiałów na klocki — to decyzja po próbie.
