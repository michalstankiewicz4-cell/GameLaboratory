# WatchKit — zegarek ETA/Unitas 6497-1 (`js/models/watch/`)

Mechanizm zegarka z ręcznym naciągiem ETA/Unitas 6497-1 (Ø 36,6 mm, 17 kamieni, 18 000 wahnięć na godzinę) i koperta bez
bransolety — dla laboratorium zegarmistrza ([`../labs/watchmaker.md`](../labs/watchmaker.md)). Mechanizm wybrał właściciel
(2026-12-19): dobrze opisany (dokumentacja serwisowa ETA dostępna publicznie, zmierzone koła), duży i prosty.

## Pliki

| Plik | Co to jest |
|---|---|
| `data.js` | dane z dokumentacji: mechanizm, koła (zęby, moduły), przełożenia, sprężyna napędowa, balans, lista części z numerami ETA i kolejnością składania, układ osi na płycie (`layout()`), wysokości części (`Z`) |
| `parts.js` | części: płyta, mostki z filarami i śrubami, kamienie, przekładnia chodu, bęben ze sprężyną, naciąg i nastawianie, wychwyt, balans ze sprężyną włosową, przekładnia wskazań, tarcza, wskazówki, koperta, koronka; `buildMovement()`; masa i bezwładność części z siatek (`massProps`) |
| `bench.js` | stanowisko: stół z orzecha, mata, podstawka pod mechanizm, pokój |
| `js/behaviors/land/mech/lever-escapement.js` | fizyka wychwytu kotwicowego (koło, kotwica, balans) — geometria (`leverGeometry`) wspólna z modelem |
| `js/behaviors/land/mech/watch.js` | fizyka zegarka: sprężyna, przekładnia zredukowana na koło wychwytowe, naciąg koronką, kąty wszystkich kół |

Z ClockKit (`js/models/mech/clock/`): koła i zębniki z zarysem ewolwentowym MechKit (`clockWheel`, `pinion` — z nowymi
parametrami wymiarów piasty, wieńca i fazy dla skali zegarka; domyślne bez zmian), wskazówki (`hand` — wymiary otworu,
tulejki i blachy jako parametry), zwoje sprężyny napędowej (`mainspringCoil`, wydzielone z `mainspringBarrel`),
materiały (mosiądz, stal polerowana i oksydowana, sprężyna, rubin, orzech).

## Źródła

- **ETA SA, Technical communication CT 6497-1** (28.11.2016) — wymiary mechanizmu (Ø 36,60 mm, wysokość 4,50 mm),
  18 000 A/h, 17 kamieni, rezerwa chodu 46 h, kąt podniesienia 44°, lista części z numerami i kolejność składania.
- **watchmaking.io, „#2 Taking Measurements (6498 Calibre Movement)”**, 2022 — zmierzone średnice i liczby zębów kół
  (przekładnia chodu i wskazań jak w 6497-1); moduł = średnica zewnętrzna / (zęby + 2,76).
- **Rudolf Flume, sprężyna ZF-3016** do 6497-1 / 6498-1 — 1,50 × 0,18 × 460 mm, bęben Ø 14,5 mm.
- **ranfft.org, Unitas 6497** — zdrowa amplituda ok. 270–315°.
- **Dobroć balansu ok. 300** — watchesbysjx.com, „Quantifying Performance…” (2020); patent US 11520293 („rzędu 320”).

## Co jest z dokumentacji, a co przyjęte

- **Z dokumentacji:** średnica i wysokość mechanizmu, liczby zębów i moduły kół, przełożenia (koło środkowe 1 obr/h,
  sekundnik 1 obr/min, koło wychwytowe 15 zębów, 10 obr/min), sprężyna napędowa, wymiary wieńca balansu, częstotliwość
  2,5 Hz, kąt podniesienia, kolejność składania i numery części.
- **Liczone:** odległości osi z zazębień (moduł × suma zębów / 2), bezwładność każdej części z jej siatki i gęstości
  materiału (`massProps`), sztywność sprężyny włosowej z częstotliwości i bezwładności balansu, moment sprężyny napędowej
  ze wzoru idealnej spirali (E·b·t³ / 12·L).
- **Przyjęte (w dokumentacji ich nie ma):** kąty ustawienia osi na płycie (sekundnik na godzinie 9, wychwyt i balans
  w stronę godziny 7), wysokości części (koła nachodzące na siebie w rzucie na różnych wysokościach, w granicach 4,5 mm),
  kształty mostków (otoczka osi i filarów — filary w miejscach płyty wolnych od kół), sprawność zazębienia 0,9, zębnik
  naciągu 16 zębów, geometria wychwytu (proporcje wychwytu szwajcarskiego: palety obejmują 2½ podziałki, przyciąganie 12°,
  spadek 1,5°, kołki ograniczające ±5,5°).

## Uproszczenia

- Zęby koła wychwytowego **ostre** (wychwyt angielski — całe podniesienie na paletach), a 6497 ma zęby klubowe.
- **Bez noska i tarczki bezpieczeństwa** (zabezpieczenie przed przerzuceniem kotwicy przy wstrząsie) — fizyka jest
  w płaszczyźnie i bez wstrząsów.
- Koła przekładni chodu nie mają własnej dynamiki: zredukowane na oś koła wychwytowego (bezwładność, moment), ich kąty
  z zazębień. Sprężyna napędowa — idealna spirala (moment proporcjonalny do naciągu).
- Naciąg: koło koronowe i zębnik naciągu — kinematyka; nastawianie wskazówek (koronka wyciągnięta) — tylko części, bez
  działania.
- Sprężyna włosowa: płaska spirala, skręt rozłożony równo wzdłuż długości (nie krzywa sprężysta).

## Fizyka wychwytu

Trzy ciała na stałych osiach w płaszczyźnie: koło wychwytowe, kotwica, balans. Kontakty — wielokąty wypukłe z modelu
(zęby, palety z rubinu, rogi widełek, kołek impulsowy, kołki ograniczające): impulsy sekwencyjne (12 przebiegów na
podkrok 20 µs), tarcie Coulomba 0,15, rzut położeń z głębokości po kroku. Ściana kontaktu: ta, przez którą wierzchołek
wszedł (położenie sprzed kroku) — sama najpłytsza myliła się przy narożniku palety (ząb schodzący z krawędzi palety
trafiał ją czołem i zatrzymywał koło). Spoczynek: koło na palecie, kotwica na kołku, kołek balansu daleko od widełek —
liczy się sam balans.

Wynik (bez strojenia liczb): przy pełnym naciągu amplituda rośnie od zera i po ok. 80 s ustala się na **~300°** (dokumentacja:
270–315°), okres 0,40001 s — chód ok. −3 s/dobę z samego wychwytu. Mniejszy naciąg — mniejsza amplituda; zegarek staje,
gdy kołek nie dosięga już widełek.

## Doktor modeli

`tools/doctor/sources/watch.js`: każda część osobno, cały mechanizm bez koperty, stanowisko (`node tools/doctor.mjs watch`).
Przy tej okazji doktor czyta oś walca z geometrii, gdy geometrię obrócono po zbudowaniu (`cylZ` — walec wzdłuż z):
wcześniej brał oś y z parametrów i zgłaszał pionowe osie jako pochyłe pręty.
