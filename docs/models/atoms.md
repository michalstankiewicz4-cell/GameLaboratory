# AtomKit — pierwiastki i model atomu (`js/models/atoms/`)

- `elements.js` — prawdziwa tablica Mendelejewa: `ELEMENTS[Z − 1]` → `{ Z, symbol, name, namePl, mass, group, period,
  block, cat, predicted, config, phase, density, melt, boil, en, col, row, shells }`; `element(Z)`, `bySymbol('Fe')`,
  `elementName(Z, pl)`, `CATS` (kategorie z nazwą EN/PL i barwą kafelka), `PARTICLES` (proton, neutron, elektron),
  `nuclideLabel(Z, A)` (⁴He, ²³⁸U, n, e⁻). Dane w `elements-data.js` (wygenerowane: `tools/atoms/build-elements.mjs`;
  źródło i licencja w `data/nuclides/LICENCJA.txt`).
- `atom.js` — `buildAtom({ Z, A, style: 'bohr' | 'cloud', scale, seed })` → `{ group, update(t), dispose(), info }`:
  jądro z protonów i neutronów upakowanych w kulę o promieniu ~A^⅓ (instancje), elektrony na powłokach K, L, M…
  według konfiguracji (model Bohra — pierścienie powłok i krążące elektrony; `cloud` — mgiełka punktów o gęstości
  ~r²e^(−2r/a)). Skala umowna: jądro powiększone (w rzeczywistości ok. 100 000 razy mniejsze od atomu).

Rysowanie tablicy i mapy nuklidów na płótnie (laboratorium, ekrany CRT w grach): `js/render/atoms/table.js`
(`drawPeriodicTable`, `drawNuclideChart`, `DECAY_COLORS`, `decayClass`).
