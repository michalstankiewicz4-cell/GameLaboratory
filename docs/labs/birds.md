# Laboratorium ptaków (`labs/birds.html`)

Gołąb skalny, kura zielononóżka i kaczka krzyżówka: dorosłe osobniki z prawdziwymi wymiarami, masami i ruchem.

Właściciel, 2026-12-28: zwierzęta z poligonu w czterech grupach — ptaki, gryzonie, gady i żaby. Na poligonie (Tornado.io) każdy
gatunek miał własną stronę; tu wybiera się go pierwszym przełącznikiem na pasku. Przełączenie nie wczytuje strony od nowa, a każdy
gatunek pamięta swoje ustawienia. Światło, kamera, szkielet i tempo są wspólne dla laboratorium.

| Gatunek | Czynności | Opis, liczby i źródła |
|---|---|---|
| Gołąb | stoi, dziobie, idzie, leci, szybuje | [birds/pigeon.md](birds/pigeon.md) |
| Kura | stoi, dziobie, idzie | [birds/hen.md](birds/hen.md) |
| Kaczka | stoi, dziobie, idzie, pływa, leci, szybuje | [birds/mallard.md](birds/mallard.md) |

## Obsługa

- **Gatunek** i **czynności** na pasku, obok suwak prędkości (chodu, pływania albo lotu).
- **Normalna / Izo** — kamera, która idzie i skręca ze zwierzęciem, albo rzut izometryczny pod stałym kątem. Przeciąganie obraca,
  kółko przybliża. **Szkielet** — kości animacji i stawy.
- Okno „Ptak”: tempo oglądania (1×, ¼×, ⅒×, 1/25× — zwalnia całą scenę, liczby zostają prawdziwe), numer osobnika, światło.

## Kod

`js/labs/birds/birds.js` składa stronę z opisów gatunków (`js/labs/birds/<gatunek>.js`), a stronę prowadzi wspólny
`js/labs/shared/animal-lab.js`. Dane gatunku są w `js/models/life/creatures/`, zestawy i ruch opisuje
[`../models/life.md`](../models/life.md). Laboratorium ma własną scenę, jak minerały, a nie wspólną scenę bazową.

Zapis: `gameLab.birds.v1` (strona) i `gameLab.birds.<gatunek>.v1`.

Dla AI: `BirdsApi` — `species(id?)`, `acts()`, `act(id, prędkość?)`, `set({ seed, light, … })`, `state()`, `cam`, `bones`, `tempo`, `view`,
`advance(sekundy, najwyżej 60)`, `pause`, `frame`, `object`. Zły argument kończy się błędem z opisem i niczego nie zmienia.
