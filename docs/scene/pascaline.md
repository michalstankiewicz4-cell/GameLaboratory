# Pascaline w scenie (`js/scene/pascaline.js`)

Uproszczona maszyna Pascala z trzema kolumnami (0–999): dodawanie, odejmowanie przez dopełnienie do 9, zerowanie. Z poligonu
Tornado.io (tam osobne laboratorium Pascaline, poligon 0.49). U nas scena edytora (właściciel, 2026-12-18: składa się
z modeli): gotowa scena **Pascaline** (`editor/js/scenes/pascaline.js`), prefabrykat `mech/pascaline` (maszyna na dębowym
stole: blat 1,6 × 0,9 m na czterech nogach, 75 cm), zachowanie `pascaline`. Ruch wynika wyłącznie ze styku brył sztywnych — cyfra w okienku to kąt bębna, który
obrócił się, bo coś go popchnęło.

## Pliki

- `js/models/mech/pascaline/pascaline.js` — dane modelu bez Three.js: bryły z kapsułami (odcinek + promień) do styku,
  sworznie, sprężyny skrętne, pary styku; stałe geometrii (`DIM`, `CARRY`, `DETENT`, `STOP_A`).
- `js/models/mech/pascaline/pascaline-mesh.js` — wygląd: skrzynka z orzecha (półprzezroczysta), mosiężna płyta z tarczami
  cyfr, koła szprychowe, bębny z dwoma rzędami cyfr (canvas), okienka, pasek odejmowania, zapadki, dźwignie, rysik.
- `js/behaviors/land/mech/rigid.js` — silnik brył (ten sam co Strandbeest): styk kapsuła–kapsuła z tarciem, sprężyny
  skrętne w sworzniach (`addSpring`), miękki uchwyt punktu (`addTarget` — ręka).
- `js/behaviors/land/mech/pascaline.js` — maszyna w świecie brył: rysik w ręce, odczyt cyfr z kątów, ręka skryptowa.
- `js/scene/pascaline.js` — prefabrykat i zachowanie w ▶ Graj.

## W scenie

- **Dodawanie:** lewy przycisk myszy na kole przy cyfrze z tarczy (rysik wchodzi między szprychy), przeciągnięcie zgodnie
  ze wskazówkami do ogranicznika. Bez przycisku rysik idzie w powietrzu za kursorem. Przecięcie promienia myszy
  z płaszczyzną kół liczone w układzie maszyny (położenie, obrót i skala obiektu).
- **Czynności** (klawisze 1, 2 albo polecenie `act`): **Zero** — ręka skryptowa robi to, co Pascal (każdą kolumnę do 9,
  potem +1 w jednostkach — przeniesienia dają 000); **Subtraction bar** — pasek odejmowania: okienka pokazują 999 − stan.
- **Odejmowanie A − B:** Zero, pasek odejmowania, w każdej kolumnie dopełnienie cyfry A do 9 (okienka pokazują A), potem
  B zwyczajnie — okienka pokazują A − B.
- **Linia stanu:** okienka, stan kół, rysik (nacisk w N albo uniesiony); sygnał reguł gry `busy` (ręka skryptowa pracuje).
- **Krok:** stały 1/60 s (40 podkroków), najwyżej 2 na klatkę. **Zapis gry:** położenie, obrót i prędkości brył, pasek
  (ruch ręki skryptowej w toku nie jest zapisywany). **Stop:** maszyna wraca do 000.
- **Kamera:** maszyna ma 30 cm, a kadrowanie edytora i gry trzyma kamerę co najmniej 4 m od modeli — trzeba przybliżyć
  kółkiem myszy.

## Mechanizm (osie pionowe; widok z góry: x w prawo, przód +z; dodawanie = zgodnie ze wskazówkami)

- **Kolumna** (jedna bryła na osi): koło szprychowe (10 szprych, obręcz, piasta — kapsuły), bęben z cyframi (górny rząd
  n, dolny 9 − n), wieniec 10 kołków, czop przeniesienia. Tarcie łożysk 8·10⁻⁴ N·m·s.
- **Ogranicznik** nad szprychami: rysik wsunięty w szczelinę cyfry n (tarcza: 108° + 36°·n) i prowadzony zgodnie ze
  wskazówkami zatrzymuje się po n działkach (ok. 2° za pozycją cyfry — zapadka dociąga).
- **Zapadka kolumny**: dźwignia ze sprężyną (0,004 N·m/rad), rolka Ø 12 mm dociskana do szczeliny z przodu; μ = 0,02.
- **Przeniesienie** (jednostki → dziesiątki → setki): dźwignia na promieniu wieńca wyższej kolumny; ramię A stoi w drodze
  czopu niższej kolumny — w kroku 9 → 0 czop je kopie; wyższa kolumna rusza ~38° (resztę robi jej zapadka); zapadka
  przeniesienia na sworzniu w ramieniu B przeskakuje kołek od tyłu, w spoczynku działa jak zapadka zwrotna; sprężyna
  dźwigni słaba (0,008 N·m/rad) — przy 999 + 1 rysik pcha do ok. 8 N.
- **Rysik**: pręt bez obrotu w ręce (podatność 10⁻³ m/N); ręka nie wyprzedza rysika o więcej niż 8 mm.
- 12 brył (z ramą), 10 sworzni, 7 sprężyn, 15 par styku, 116 kapsuł.

## Sprawdzenie kopii (2026-12-18)

- Node, ten sam kod co scena: 3 + 7, 99 + 1, 999 + 1 → 000, 456 + 378, 101 + 898, 250 + 750, 909 + 91 — 7/7; zerowanie
  z 587 → 000 (testy poligonu: 22/22 i serie losowych dodawań).
- Scena na stronie gry: przeciągnięcie myszą po kole, pasek odejmowania (006 → 993), Zero z 006 → 000.
- Przeciąganie myszą zależy od płynności: przy co najmniej 20 krokach fizyki na ruch myszy (płynna gra) cyfra 3 daje 3;
  w przeglądarce bez karty graficznej (2–3 klatki na sekundę) rysik przeskakuje i koło idzie o działkę dalej.

## Doktor

`node tools/doctor.mjs pascaline/` — cała maszyna (złożenie: każda bryła i skrzynka osobno — `clash`, sworzeń zapadki
w ramieniu B — `clashWith`) i kolumna jednostek; czysto (informacje `sliver` w płycie z otworami i `uvsmear` na drobnych
częściach).
