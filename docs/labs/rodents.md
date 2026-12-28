# Laboratorium gryzoni (`labs/rodents.html`)

Chomik syryjski i wiewiórka pospolita: sierść w warstwach, umaszczenia, sen, węszenie, chód, kłus i skoki.

Właściciel, 2026-12-28: zwierzęta z poligonu w czterech grupach — ptaki, gryzonie, gady i żaby. Na poligonie (Tornado.io) każdy
gatunek miał własną stronę; tu wybiera się go pierwszym przełącznikiem na pasku. Przełączenie nie wczytuje strony od nowa, a każdy
gatunek pamięta swoje ustawienia. Światło, kamera, szkielet i tempo są wspólne dla laboratorium.

| Gatunek | Czynności | Opis, liczby i źródła |
|---|---|---|
| Chomik | śpi, stoi, węszy, idzie, biegnie | [rodents/hamster.md](rodents/hamster.md) |
| Wiewiórka | siedzi, stoi, węszy, skacze | [rodents/squirrel.md](rodents/squirrel.md) |

## Obsługa

- **Gatunek** i **czynności** na pasku, obok suwak prędkości (biegu).
- **Normalna / Izo** — kamera, która idzie i skręca ze zwierzęciem, albo rzut izometryczny pod stałym kątem. Przeciąganie obraca,
  kółko przybliża. **Szkielet** — kości animacji i stawy.
- Okno „Gryzoń”: umaszczenie, u chomika także długość włosa i liczba warstw sierści, tempo oglądania (1×, ¼×, ⅒×, 1/25× — zwalnia całą scenę, liczby zostają prawdziwe), numer osobnika, światło.

## Kod

`js/labs/rodents/rodents.js` składa stronę z opisów gatunków (`js/labs/rodents/<gatunek>.js`), a stronę prowadzi wspólny
`js/labs/shared/animal-lab.js`. Dane gatunku są w `js/models/life/creatures/`, zestawy i ruch opisuje
[`../models/life.md`](../models/life.md). Laboratorium ma własną scenę, jak minerały, a nie wspólną scenę bazową. Chomik idzie teraz
swobodnie po łuku jak inne zwierzęta (na poligonie krążył wokół środka sceny; promień 45 cm został).

Zapis: `gameLab.rodents.v1` (strona) i `gameLab.rodents.<gatunek>.v1`.

Dla AI: `RodentsApi` — `species(id?)`, `acts()`, `act(id, prędkość?)`, `set({ seed, light, … })`, `state()`, `cam`, `bones`, `tempo`, `view`,
`advance(sekundy, najwyżej 60)`, `pause`, `frame`, `object`. Zły argument kończy się błędem z opisem i niczego nie zmienia.
