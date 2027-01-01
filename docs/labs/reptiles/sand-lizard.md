# Jaszczurka zwinka

Laboratorium `labs/reptiles.html` — dorosły samiec jaszczurki zwinki (*Lacerta agilis*) w szacie godowej. Właściciel, 2026-12-22: „a potem jakiś
nowy gatunek jaszczurki x2 i żaba x2”.

Dane gatunku: `js/models/life/creatures/sand-lizard.js`; zwierzę składa HerpKit (`js/models/life/herpkit.js`), ruch
`js/models/life/move/herp.js` (`pose.mode: "sprawl"`), strona `js/labs/shared/animal-lab.js`. Czynności: stoi, biegnie
(0,2–6 km/h). API: `ReptilesApi`.

## Liczby ze źródeł

| Co | Źródło | W modelu |
|---|---|---|
| Tułów z głową 60–80 mm (do 9 cm) | [1], [2] | ok. 73 mm |
| Długość całkowita ok. 18 cm, samce do 19,3; ogon ok. 1,5 × tułów | [1], [2] | 183 mm, ogon 110 mm (z odrośniętych i całych: 1,5) |
| Masa: średnio 8,95 g przy 65 mm | [2] | ok. 12 g przy 73 mm (8,95 × (73/65,2)³ = 12,5 g) |
| 34–42 łuski grzbietowe w poprzek | [1], [3] | 52 w pełnym obwodzie, z brzusznymi |
| Samce wiosną mają jaskrawozielone boki; ciemne plamy z białym środkiem w 1–2 rzędach; jasna, często przerywana linia grzbietu | [1]–[3] | tak samo |

## Chód

Kłus: przednia i przeciwna tylna noga razem, nogi wystają w bok, a tułów wygina się falą stojącą z węzłami przy obręczach barkowej
i miednicznej [4]. Pomiarów zwinki w źródłach nie było, więc liczby pochodzą od pokrewnych jaszczurek: *Sceloporus clarkii* — częstość
kroku 3,4 → 5,8 Hz przy kroku 80 → 143 mm [4]; lacertidy w biegu — ok. 11–12 Hz, krok 122–141 mm, stopa na ziemi 27–33% cyklu [5].
Między tymi punktami częstość rośnie liniowo. Droga stopy po ziemi ograniczona do zasięgu nogi (34 mm), dlatego przy najszybszym biegu
podparcie spada do ok. 23%.

## Oddech

Cykl: wydech, zaraz po nim wdech, potem przerwa z pełnymi płucami [6]. Boki rozchylają się na całej długości żeber, bo u jaszczurek pracują
wszystkie, także wolne [7]. O ile się rozchylą, wynika z rachunku: jeden oddech ma 0,908 ml na 100 g masy [8], a tę objętość dzielimy przez
objętość klatki modelu (`breath.amp` w `herpkit.js`: 2,3% szerokości). W spoczynku 30 oddechów na minutę, jak u
jaszczurki zielonej [9]. W biegu oddech zanika, bo objętość wdechów maleje powyżej prędkości chodu [10].

## Założenia (bez źródła)

Długości kości nóg i palców, przekroje tułowia, wielkość wygięcia (0,36 rad), opóźnienie fali ogona, odcienie barw. Oddech: podział cyklu na wydech
(25%), wdech (35%) i przerwę oraz liniowe zanikanie z prędkością.

## Źródła

1. Rada Europy, rm.coe.int — opis gatunku; Wildpro — *Lacerta agilis*
2. EAZA — wytyczne hodowli; pomiary populacji (65,22 mm / 8,95 g)
3. Wildpro — ułuszczenie i ubarwienie
4. Reilly, Delancey 1997 — chód *Sceloporus clarkii*
5. PMC6856151 — bieg jaszczurek z rodziny Lacertidae
6. Carrier 1989, *J. Exp. Biol.* 143:435 — wentylacja legwana zielonego; Cragg 1978 — trójfazowy oddech *Lacerta*
7. Cieri i in. 2018, *J. Exp. Biol.* 221:jeb189449 — ruch żeber warana stepowego
8. Stadler i in. 2016 (PMC5117194) — objętość oddechu scynka, zgodna z pomiarem gekona (Milsom 1984)
9. Milsom, Vitalis 1984, *J. Exp. Biol.* 113:187 — zestawienie z *Lacerta viridis*
10. Ventilation and gas exchange in lizards during treadmill exercise — legwany i warany na bieżni
