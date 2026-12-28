# Laboratorium gadów (`labs/reptiles.html`)

Jaszczurka zwinka, padalec i kameleon lamparci: łuski, kłus na nogach w bok, pełzanie i skóra, która zmienia barwę.

Właściciel, 2026-12-28: zwierzęta z poligonu w czterech grupach — ptaki, gryzonie, gady i żaby. Na poligonie (Tornado.io) każdy
gatunek miał własną stronę; tu wybiera się go pierwszym przełącznikiem na pasku. Przełączenie nie wczytuje strony od nowa, a każdy
gatunek pamięta swoje ustawienia. Światło, kamera, szkielet i tempo są wspólne dla laboratorium.

| Gatunek | Czynności | Opis, liczby i źródła |
|---|---|---|
| Zwinka | stoi, biegnie | [reptiles/sand-lizard.md](reptiles/sand-lizard.md) |
| Padalec | leży, pełznie | [reptiles/slow-worm.md](reptiles/slow-worm.md) |
| Kameleon | siedzi, idzie po gałęzi; skóra dochodzi do barwy otoczenia | [reptiles/chameleon.md](reptiles/chameleon.md) |

## Obsługa

- **Gatunek** i **czynności** na pasku, obok suwak prędkości (ruchu).
- **Normalna / Izo** — kamera, która idzie i skręca ze zwierzęciem, albo rzut izometryczny pod stałym kątem. Przeciąganie obraca,
  kółko przybliża. **Szkielet** — kości animacji i stawy.
- Okno „Gad”: u kameleona otoczenie i tempo zmiany barwy, tempo oglądania (1×, ¼×, ⅒×, 1/25× — zwalnia całą scenę, liczby zostają prawdziwe), numer osobnika, światło.

## Kod

`js/labs/reptiles/reptiles.js` składa stronę z opisów gatunków (`js/labs/reptiles/<gatunek>.js`), a stronę prowadzi wspólny
`js/labs/shared/animal-lab.js`. Dane gatunku są w `js/models/life/creatures/`, zestawy i ruch opisuje
[`../models/life.md`](../models/life.md). Laboratorium ma własną scenę, jak minerały, a nie wspólną scenę bazową. Gałąź, liście i oczy
kameleona są w `js/labs/reptiles/surroundings.js`; przy zmianie gatunku znikają i zwalniają pamięć karty.

Zapis: `gameLab.reptiles.v1` (strona) i `gameLab.reptiles.<gatunek>.v1`.

Dla AI: `ReptilesApi` — `species(id?)`, `acts()`, `act(id, prędkość?)`, `set({ seed, light, … })`, `state()`, `cam`, `bones`, `tempo`, `view`,
`advance(sekundy, najwyżej 60)`, `pause`, `frame`, `object`. Zły argument kończy się błędem z opisem i niczego nie zmienia.
