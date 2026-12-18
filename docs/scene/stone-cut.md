# Cięcie kamienia w scenie (`js/scene/stone-cut.js`)

Scena z widoku pierwszej osoby: człowiek stoi przy stole warsztatowym (trochę z boku linii tarczy — tak się stoi przy
pile) z piłą do kamienia na mokro, włącza ją, przepycha agat przez tarczę, wyłącza piłę i podnosi obie połówki
przekrojem do oczu. Wszystko w prawdziwej skali (metry, kg). Z poligonu Tornado.io (tam osobne laboratorium
`labs/stone-cut.html`). U nas scena edytora (właściciel, 2026-12-18: gracz stoi przy pile, nie chodzi): gotowa scena
**Cięcie kamienia** (`editor/js/scenes/stone-cut.js`, wygląd kamery „Stone-cutting workshop”), prefabrykat
`workshop/stone-cut` (rodzina Warsztat), zachowanie `stoneCut` (pierwsza osoba, kamera w oczach).

## Pliki

- `js/scene/stone-cut.js` — prefabrykat (kąt warsztatu: podłoga, ściany, stół z desek 80 cm, półka, lampa; piła, woda,
  dysze, krople, ręce, kamień, imadło) i zachowanie w ▶ Graj (przebieg, sterowanie samemu, woda, szlam, kamera, dźwięk).
- `js/models/workshop/stone-saw.js` — piła (SawKit): `makeStoneSaw({ mats })`, stałe `SAW`, `worldUV(geo, tile)`.
- `js/models/workshop/saw-vise.js` — imadło: `makeSawVise({ halfW, cy, mats })` → `{ group, setOpen(d), setCrank(a), knobs, crankKnob }`.
- `js/models/human/fps-hands.js` — dłonie i ręce (HandKit): `makeHand`, `makeArm`, `bakeHand`, `POSES`, `lerpPose`.
- `js/models/rocks/agate.js` — kamień (AgateKit), kształt `shape.point(d)` i `shape.contains(p, m)` (chwyt palców).
- `js/render/fluid/liquid.js` (LiquidKit) — woda w wannie i strugi z dysz.
- Dźwięk `stonesaw` w SfxKit (`js/audio/sfx/sfxkit.js`), grany przez dźwięk sceny (`js/scene/sounds.js`: źródło w miejscu
  tarczy — pole `at` pętli, kliknięcia i krople — `at` strzałów).

## Piła

- Wanna 64 × 46 × 13 cm z wodą (8,5 cm), stopki gumowe, dwie prowadnice Ø 20 mm, stół aluminiowy 38 × 34 cm ze
  szczeliną 12 mm na tarczę, mata gumowa, ogranicznik z tyłu.
- Tarcza diamentowa 250 × 1,6 × 25,4 mm z ciągłym wieńcem 8 × 2,2 mm (rzaz 2,2 mm), wystaje 9,5 cm nad stół, dolna
  część w wodzie. Kierunek obrotu jak w piłach stołowych: góra tarczy do operatora, przód w dół.
- Silnik 2900 min⁻¹ (2 bieguny, 50 Hz), rozruch τ = 0,5 s, wybieg τ = 2,5 s. Do ok. 6 obr./s widać tarczę, szybciej —
  obraz uśredniony po kącie (rozmyty dysk), jak w oku.
- Osłona nad tarczą na ramieniu z tyłu, dwie dysze miedziane Ø 6 mm, pompka w wannie i przezroczysty wężyk.
- Włącznik I (zielony) i O (czerwony) na przedniej ściance; skok przycisku 5 mm.

## Imadło

- Dwie szczęki (aluminium, nakładki gumowe) po obu stronach szczeliny, na wysokości środka kamienia. Śruba z gwintem
  lewym i prawym, skok 6 mm: szczęki zbliżają się symetrycznie, kamień zostaje nad szczeliną. Rozwarcie 8 mm, docisk 1,2 mm.
- Śruba, słupki i gałki do pchania z tyłu kamienia, 12,5 cm nad stołem — wyżej niż tarcza i przód osłony.

## Ręce

- Proporcje z LifeKit (człowiek 1,75 m); jedna skóra na kościach (SkinnedMesh), paznokcie sztywno na ostatnich
  paliczkach; lewa dłoń to odbicie prawej. Łokieć z IK dwóch kości.
- Chwyt: dłoń przy skorupie, palce zginają się po kolei w stawach, aż paliczek dotknie kamienia (`shape.contains`
  z promieniem palca). Przy pchaniu — dłonie po bokach, kciuki na wierzchu, opuszki nie bliżej niż 2 cm od płaszczyzny
  cięcia; przy oglądaniu — palce z tyłu na skorupie, kciuk na brzegu przekroju.

## Przebieg (s, tempo ×1, palcami)

| Czas | Co się dzieje |
|---|---|
| 0,8–2,7 | prawa ręka do włącznika, wciśnięcie I — silnik i pompka |
| 1,6–3,9 | obie dłonie chwytają kamień |
| 4,2–14,2 | pchanie stołu przez tarczę (posuw równy, ok. 19 mm/s) |
| 14,4–16,2 | cofnięcie stołu, połówki rozchodzą się o rzaz |
| 16,4–18,3 | prawa ręka do włącznika, O — wybieg tarczy |
| 18,3–19,4 | prawa dłoń wraca na połówkę |
| 19,8–22,8 | obie połówki w górę i przekrojem do oczu, lekkie kołysanie, woda kapie |

Czas jest skrócony: prawdziwe cięcie agatu 10 cm taką tarczą trwa kilka–kilkanaście minut. W imadle przebieg ma
korbkę (zaciśnięcie i poluzowanie) i pchanie za gałki.

## Woda i szlam

- Strugi z dysz trafiają w wieniec, a gdy kamień jest pod dyszą — w kamień. Rozbryzg tam, gdzie wieniec wychodzi
  z kamienia, i film wody zrywany z odsłoniętego wieńca; mgiełka drobnych kropel hamowanych przez powietrze; krople
  spadają do wanny.
- Kamień mokrzeje przy pierwszym styku z tarczą, w dłoniach kapie z niego woda. Rzaz na skorupie — ciemna szczelina
  tam, gdzie tarcza już przeszła.
- Szlam: ilość pyłu rośnie z obciążeniem tarczy; woda w wannie mętnieje (mleczny odcień), mata stołu dostaje plamy
  (płótno, które przesuwa się ze stołem), dłonie — plamy szlamu, mokre błyszczą. Od nowa — wszystko czyste.

## W ▶ Graj

- **Czynności** (klawisze 1–9 albo polecenie `act`): 1 piła wł. / wył., 2 chwyć / puść kamień (w imadle: zaciśnij /
  poluzuj), 3 połówki do oczu / odłóż, 4 przebieg / samemu, 5 palcami / imadło, 6 następna odmiana agatu, 7 następny
  kamień (nr 1–999, `stone`), 8 następna wielkość (6, 7, 8, 9, 10 cm, `size`), 9 od nowa; dziesiąta — tempo (×0,5 / ×1 /
  ×2, `speed`) — bez klawisza (gra łączy klawisze 1–9), tylko poleceniem `act`.
- **Samemu** (czynność 4): W / S (przytrzymać) — pchaj / cofaj stół: 15 mm/s, cofanie 40 mm/s; tylko z trzymanym
  kamieniem. Gdy kamień opiera się o wieniec, a tarcza stoi albo kręci się wolniej niż 15 obr./s — posuw staje; pod
  obciążeniem obroty spadają (słychać to w dźwięku). Spacja — połówki do oczu / odłóż (po przecięciu, przy stojącej
  tarczy, w imadle — po poluzowaniu). Cięcie kończy się, gdy wieniec przestaje przechodzić przez kamień.
- **Kamera:** w oczach operatora; mysz rozgląda się wokół kierunku, w który patrzy przebieg (kliknij widok).
- **Sygnały reguł gry:** `running` (piła się kręci), `cutting` (tarcza tnie kamień), `cut` (kamień przecięty).
- **Linia stanu:** obroty tarczy, posuw, „przecięty”, komunikaty sterowania samemu. **Zapis gry:** trzymanie, sterowanie,
  odmiana, numer i wielkość kamienia, tempo (przebieg zaczyna się od nowa). **Stop:** kamień wraca na stół, ręce chowają się.
- Różnice względem poligonu: wielkość kamienia (co 1 cm) i jego numer wybiera się czynnościami, nie oknem „Kamień
  i tempo” (właściciel, 2026-12-18); nie ma szybszego pchania z Shiftem (właściciel: bez niego); sterowanie z czynności
  zamiast okna. Na starcie i po Stop: agat brazylijski, kamień nr 7, 9 cm.

## Sprawdzenie kopii (2026-12-18)

- Przebieg palcami, ten sam krok 1/30 s, co na poligonie (`StoneCutApi.seek`): obroty 2508 / 2533 min⁻¹ po 3 s,
  położenie stołu 0,098 / 0,097 m po 6 s i 0,041 / 0,041 m po 9 s, cięcie skończone po 12 s, woda w wannie 0,392 / 0,396
  i 0,668 / 0,668 (mętność) — różnice tylko z innej kolejności kroków na początku.
- Imadło: cięcie skończone, tarcza staje; samemu: piła, chwyt, pchanie W do końca cięcia, wyłączenie, połówki.
- Każda wielkość 6–10 cm, palcami i w imadle: cięcie skończone; numer kamienia; zapis i wczytanie, złe pola zapisu
  odrzucone, Stop wraca do kamienia nr 7, 9 cm.
- Scena w edytorze (▶ Graj) i na stronie gry `play.html?scene=stoneCut`: dłonie chwytają kamień, pchają go przez tarczę,
  połówki w dłoniach; bez błędów strony.

## Doktor

`node tools/doctor.mjs workshop/` (piła, imadło rozwarte i zaciśnięte) i `human/fps-hand` (dłoń w ułożeniach `relaxed`,
`point`, `flat`, `fist`, „upieczona” funkcją `bakeHand` — doktor nie bada skóry na kościach) — czysto. Źródła:
`tools/doctor/sources/workshop.js`.
