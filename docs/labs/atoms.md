# Laboratorium atomowe (`labs/atoms.html`)

Prawdziwa tablica Mendelejewa, model atomu, nuklidy NUBASE2020 i akcelerator cząstek: ostrzeliwanie tarczy i nowe
jądra. Kategoria Materiały i grafika. Scena: własny renderer przez `js/labs/shared/lab-stage.js` (powierzchnia `none`,
niebo kosmosu, własne światło i posadzka w trybie Akcelerator). Ustawienia: `gameLab.atoms.v1` (wczytywane ostrożnie —
`js/labs/shared/saved.js`). Strona po angielsku z `data-pl`.

## Pliki

| Co | Gdzie |
|---|---|
| Strona, styl | `labs/atoms.html`, `ui/pages/atoms.css` |
| Skrypt (okna, kamera, API) | `js/labs/atoms/atoms.js` |
| Pierwiastki (AtomKit, dane) | `js/models/atoms/elements.js` (+ `elements-data.js`, wygenerowane: `tools/atoms/build-elements.mjs`) |
| Model atomu | `js/models/atoms/atom.js` — [../models/atoms.md](../models/atoms.md) |
| Nuklidy i reakcje | `js/behaviors/nuclear/` — [../behaviors/nuclear.md](../behaviors/nuclear.md); dane `data/nuclides/nubase2020.json` (`tools/atoms/build-nuclides.mjs`, licencja w głównym `LICENSE`) |
| Rysowanie tablicy i mapy nuklidów (płótno 2D, też na ekranach CRT) | `js/render/atoms/table.js` |
| Akcelerator (AccelKit) | `js/models/accelerator/` — [../models/accelerator.md](../models/accelerator.md) |

## Okna

- **Opis**.
- **Tablica Mendelejewa** — 118 pierwiastków w barwach kategorii (litowce, berylowce, metale przejściowe, metale bloku p,
  półmetale, niemetale, fluorowce, helowce, lantanowce, aktynowce, nieznane), legenda; kliknięcie — wybór pierwiastka.
- **Pierwiastek** — karta: masa atomowa, kategoria, grupa · okres · blok, konfiguracja elektronowa, powłoki, stan
  w 20 °C, gęstość, topnienie i wrzenie, elektroujemność (dla Z > 103 — właściwości przewidywane); izotopy żyjące
  co najmniej 1 µs (trwałe pogrubione, w podpowiedzi czas połowicznego rozpadu, rozpowszechnienie, rok odkrycia);
  kliknięcie izotopu — ten izotop w modelu i jako tarcza.
- **Akcelerator** — tarcza (pierwiastek i izotop trwały albo żyjący co najmniej minutę), wiązka (protony, neutrony,
  elektrony, jony — pierwiastek i izotop), energia (0,1 MeV – 5 GeV, skala logarytmiczna; dla jonów także na nukleon),
  prąd (10⁹ – 10¹⁴ cząstek/s; 1 pμA = 6,24·10¹²), czas (1 s – rok). **Strzał**: energia w środku masy, bariera
  Coulomba, Q fuzji, jądro złożone i jego wzbudzenie, przekrój czynny, udział jądra złożonego (quasi-rozszczepienie),
  liczba reakcji i rozszczepień; tabela produktów: droga (np. `2nα`, `fission`), oczekiwana liczba jąder (λ), liczba
  wylosowana (Poisson), czas połowicznego rozpadu; kliknięcie produktu — jego łańcuch rozpadów. **Jedno zderzenie**:
  jedno losowe zdarzenie krok po kroku (jądro złożone → cząstki → produkt).
- **Nuklidy** — mapa N × Z (3300 nuklidów) w barwach najczęstszego rozpadu (trwałe, β⁻, β⁺/wychwyt, α,
  rozszczepienie, p, n); wybrany nuklid i produkty ostatniego strzału zaznaczone; kliknięcie — wybór i łańcuch rozpadów
  (najczęstsza gałąź).
- **Kamera** (z przodu, z boku, z góry, dopasuj), **Wydajność** (protony, neutrony, elektrony, powłoki / długość linii).

Pasek: widok **Atom** (wybrany izotop; powłoki Bohra albo chmura) albo **Akcelerator** (cała linia wiązki albo jedna
część AccelKit).

## Dla AI — `AtomsApi`

```js
AtomsApi.element('Fe')                       // dane pierwiastka (albo Z)
AtomsApi.nuclide(92, 238)                    // dane NUBASE: dm (MeV), half (s; Infinity — trwały), decay, abundance, year
AtomsApi.bombard({ target: [98, 249], beam: [20, 48], energy: 250, current: 6.24e12, time: 86400 })
AtomsApi.chain(118, 294)                     // łańcuch rozpadów
AtomsApi.select(2, 4); AtomsApi.view('accel', 'quadrupole'); AtomsApi.get(); AtomsApi.set({ energy: 600 })
AtomsApi.particles                            // pociski lekkie: masa, ładunek, nazwa
```
Złe argumenty: wynik `{ ok: false, error }` (bombard) albo `{ ok: false, bad }` (set) — stan bez zmian.
