# Laboratorium żab (`labs/frogs.html`)

Żaba trawna i rzekotka drzewna: siedzą i skaczą, a skok liczy mechanika.

Właściciel, 2026-12-28: zwierzęta z poligonu w czterech grupach — ptaki, gryzonie, gady i żaby. Na poligonie (Tornado.io) każdy
gatunek miał własną stronę; tu wybiera się go pierwszym przełącznikiem na pasku. Przełączenie nie wczytuje strony od nowa, a każdy
gatunek pamięta swoje ustawienia. Światło, kamera, szkielet i tempo są wspólne dla laboratorium.

| Gatunek | Czynności | Opis, liczby i źródła |
|---|---|---|
| Żaba trawna | siedzi, skacze (15–90 cm) | [frogs/common-frog.md](frogs/common-frog.md) |
| Rzekotka | siedzi, skacze (10–75 cm) | [frogs/tree-frog.md](frogs/tree-frog.md) |

## Obsługa

- **Gatunek** i **czynności** na pasku, obok suwak prędkości (długości skoku).
- **Normalna / Izo** — kamera, która idzie i skręca ze zwierzęciem, albo rzut izometryczny pod stałym kątem. Przeciąganie obraca,
  kółko przybliża. **Szkielet** — kości animacji i stawy.
- Okno „Żaba”: tempo oglądania (1×, ¼×, ⅒×, 1/25× — zwalnia całą scenę, liczby zostają prawdziwe), numer osobnika, światło.

## Kod

`js/labs/frogs/frogs.js` składa stronę z opisów gatunków (`js/labs/frogs/<gatunek>.js`), a stronę prowadzi wspólny
`js/labs/shared/animal-lab.js`. Dane gatunku są w `js/models/life/creatures/`, zestawy i ruch opisuje
[`../models/life.md`](../models/life.md). Laboratorium ma własną scenę, jak minerały, a nie wspólną scenę bazową.

Zapis: `gameLab.frogs.v1` (strona) i `gameLab.frogs.<gatunek>.v1`.

Dla AI: `FrogsApi` — `species(id?)`, `acts()`, `act(id, prędkość?)`, `set({ seed, light, … })`, `state()`, `cam`, `bones`, `tempo`, `view`,
`advance(sekundy, najwyżej 60)`, `pause`, `frame`, `object`. Zły argument kończy się błędem z opisem i niczego nie zmienia.
