# Zwierzęta — LifeKit i zestawy (`js/models/life/`)

Gatunek to dane, a zwierzę składa zestaw. Nowe zwierzę to nowy plik danych, nie kopia zestawu.

| Plik | Co robi |
|---|---|
| `lifekit.js` | rdzeń: rejestr stworzeń, szkielety, ciała z przekrojów, materiały (kopia z GameLaboratory) |
| `birdkit.js` | ptaki; wymiary w jednostkach gołębia, `u` mówi, ile razy większy |
| `mammalkit.js` | małe ssaki, sierść w warstwach |
| `herpkit.js` | gady i płazy, łuski w shaderze |
| `creatures/<nazwa>.js` | dane gatunku |
| `move/bird.js`, `rodent.js`, `herp.js` | chód, lot, pływanie, skoki, pełzanie |
| `genekit.js`, `genes/`, `move/gene.js`, `move/gene-acts.js` | zwierzę z jednego DNA ([`../labs/animal-genetics.md`](../labs/animal-genetics.md)) |

| Zestaw | Gatunki |
|---|---|
| BirdKit | [gołąb](../labs/birds/pigeon.md), [kura](../labs/birds/hen.md), [kaczka](../labs/birds/mallard.md) |
| MammalKit | [chomik](../labs/rodents/hamster.md), [wiewiórka](../labs/rodents/squirrel.md) |
| HerpKit | [zwinka](../labs/reptiles/sand-lizard.md), [padalec](../labs/reptiles/slow-worm.md), [żaba trawna](../labs/frogs/common-frog.md), [rzekotka](../labs/frogs/tree-frog.md), [kameleon](../labs/reptiles/chameleon.md) |

Wspólna strona laboratorium to `js/labs/shared/animal-lab.js` (chomik ma jeszcze własną), a szkielet rysuje `bone-view.js`.
Barwę kameleona liczy `js/behaviors/land/life/chameleon-skin.js`.

Gołąb gra też w studiu filmowym (`js/labs/film-studio/pigeon-actor.js`).

## Nowe zwierzę

1. Dane w `creatures/<nazwa>.js`, wymiary i masa ze źródeł, tylko dorosły osobnik.
2. Opis gatunku w `js/labs/<laboratorium>/<nazwa>.js` i wpis w `species` tego laboratorium; dokument ze źródłami w `docs/labs/<laboratorium>/<nazwa>.md`.
3. Frazy w `ui/data/catalog-details.js`, wersja laboratorium w `ui/data/versions.js`.
4. Pozy w `tools/doctor/sources/animals.js`: co najmniej spoczynek i ruch, potem `node tools/doctor.mjs animals/ --update`.

Zmiana zestawu nie może zmienić pozostałych gatunków: porównać zrzuty przed i po.
