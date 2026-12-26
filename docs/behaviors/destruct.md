# Zniszczenie — DestructKit (`js/behaviors/land/destruct/`)

Zachowanie z Tornado.io (laboratorium zniszczeń, przeniesione 2026-11-26): budynki z części, które pękają tak, jak są
zbudowane. Środowisko: ląd. Oglądane w laboratorium miasta, tryb Destruction ([`../labs/city.md`](../labs/city.md));
budynki z części: HouseKit ([`../models/houses.md`](../models/houses.md)).

## Zasady

- Budynek = części (HouseKit): każda to wielokąt wypukły wyciągnięty na grubość, z materiałem i podporami.
- Materiał (`js/models/houses/materials.js`) wybiera wzór pękania (`patterns.js`): mur — warstwy i cegły, beton — Woronoj, deski — wzdłuż
  słojów, szkło — promieniście, dachówka — rzędy, blacha — arkusze, belka — odcinki. Materiał niesie też gęstość,
  wytrzymałość (`hp` — ile uderzeń w N·s na m² przekroju wytrzyma), próg wiatru (`wind` — szyby pierwsze, ściany
  ostatnie), barwę przełomu (`frac`) i wygląd (MatKit).
- Statyka (`statics.js`): część stoi, dopóki stoi to, na czym się opiera (`need` — ułamek podpór, który musi zostać);
  kawałki pękniętej części trzymają się, dopóki łączą się (wspólną krawędzią) z podporą. Część bez podparcia spada
  w całości i pęka o ziemię. Odłamek pęka ponownie przy uderzeniu o grunt, gdy impuls uderzenia m·v przekroczy jego
  wytrzymałość — tę samą miarę co dla części (hp materiału × √pole × grubość); dzieli się wzorem materiału od
  najniższego narożnika. Małe kawałki są mocniejsze od pędu, który niosą, więc pękanie samo wygasa; tylko do 80 %
  limitu odłamków (reszta na gruz z kolejnych części).
- Odłamki, spadające części, rzucone przedmioty i wyrwane drzewa to bryły wspólnego świata brył lądu
  (`js/behaviors/land/items.js`, bryły wypukłe `W.addHull` — otoczka narożników i tensor bezwładności z
  `js/behaviors/land/convex.js`; od 0.191.0): grawitacja, opór powietrza, wiatr, grunt (każdy narożnik pod gruntem to
  punkt styku), impulsy z tarciem i odbiciem, spoczynek. W scenie z przedmiotami (▶ Graj) świat brył jest jeden:
  odłamki zderzają się z przedmiotami, maszynami i pojazdami, chwytak je łapie. Bryły świata zniszczeń są w grupie
  `debris` — między sobą się nie zderzają (jak przed wspólnym silnikiem). Gruz na gruzie — opcja świata, domyślnie
  wyłączona: `setDebris({ solidSize, solidMass, all })` (albo `opts.debris`) — duże odłamki (promień ≥ `solidSize` m albo
  masa ≥ `solidMass` kg) zderzają się ze sobą, a gdy czynnych jest mniej niż `all`, cały gruz (świat brył: `solid`
  i `W.groupLimit`); koszt w dużych zawaleniach +30–70 % (`TODO.md`). Gruz, do którego
  nic spoza gruzu nie sięga, liczy się krokiem 1/60 s także we wspólnym świecie 1/240 s (`coarseStep`). Za dużo
  odłamków — najmniejsze leżące najdłużej znikają (pył). Drobny gruz tylko do oglądania liczy karta (`chips.js`), poza fizyką.
- Uderzenia, wiatr, zderzenia (`impacts.js`): uderzenie w punkcie (impuls, promień) zabiera wytrzymałość częściom
  w zasięgu; wiatr ponad progiem materiału niszczy części (dachówki, blacha i szyby odlatują w całości); szybka, ciężka
  bryła (rzucony przedmiot, gruz, spadająca część) niszczy część albo się od niej odbija. Liczy się cała droga bryły w klatce
  (od poprzedniego położenia), z najwcześniejszym stykiem — wynik nie zależy od liczby klatek na sekundę. Ściana odpycha tylko
  to, co się do niej zbliża, w stronę, z której przyleciało. Uszkodzona cała część ciemnieje (`colorOf` — też po wczytaniu gry).
- Rysowanie (`batches.js`): jeden BatchedMesh na materiał (bez odrzucania części na CPU — karta rysuje; szkło
  sortowane), zmiany wysyłane na kartę częściowo (`js/render/partial-upload.js`). Budynki ukryte (`hidden`) trafiają na
  kartę dopiero przy pierwszym uszkodzeniu, po kawałku (budżet czasu na klatkę) — do tego czasu gra może pokazywać
  model z laboratorium miasta (`onReveal` mówi, kiedy go schować).
- Pożary (`burn.js`): palą się tylko materiały z polem `burn` (deski, strop, belki, ramy, drzwi, papa), palne przedmioty
  (`ITEM_BURN`: gazety, kartony, opony), drewniane odłamki, drzewa i trawa; niepalne nie przenoszą ognia. Wygląd —
  FireKit. `createBurning({ world, fire, terrain, forest, wind })` potrzebuje siatki terenu i lasu (w Tornado.io — gra);
  przeniesione razem z silnikiem, w laboratorium jeszcze nieużyte.
- Nie poprawiamy wyglądu pojedynczych budynków ręcznie — poprawka idzie do wzoru albo do HouseKit, ogólnie.

## Pliki

| Plik | Co robi |
|---|---|
| `world.js` | `createWorld(scene, opts)` — świat: budynki, odłamki, krok, rysowanie, liczby; składa resztę |
| `statics.js` | pękanie części i statyka (podpory, odpadanie kawałków, spadanie, rozbicie o ziemię) |
| `impacts.js` | uderzenie w punkcie, wiatr, zderzenia brył z częściami |
| `../items.js`, `../convex.js` | bryły: wspólny świat brył lądu (`W.addHull`) i otoczka z narożników (dawne `physics.js` i wątek fizyki `physics-worker.js` usunięte w 0.191.0) |
| `patterns.js` | wzory pękania wg materiału (`fracture`) |
| `js/models/houses/geom2d.js`, `extrude.js` (w modelach) | wielokąty 2D (przycinanie, Woronoj, styk) i wyciąganie części na grubość |
| `js/models/houses/materials.js` (w modelach) | materiały części (`MATS`, `registerMat` — np. budynki z laboratorium miasta): wygląd, gęstość, wytrzymałość, wzór pękania, palność — dane modelu, jak `js/models/junkyard/properties.js` |
| `batches.js`, `chips.js` | rysowanie części i odłamków, drobny gruz |
| `burn.js` | pożary |

## API świata

`createWorld(scene, { ground, wind, maxFragments, chips, items })` (`items` — wspólny świat brył sceny; krok liczy jego
właściciel przed `update`; bez niego świat zniszczeń ma własny, krok 1/60 s, liczony w `update`) → `{ addHouse(house, { x, z, rot, hidden }),
addObject(obj3d, { m, pts, r, A, size, kind, sleep }), hit(punkt, J, { radius }), windDamage(x, z, R, speedAt, dt), tornadoDamage(T, windAt, dt) (trąba: promień 3 rdzeni, budzi gruz), collide(bryła, dt) (dt — długość klatki, dla całej drogi; bez niego samo położenie; szybka bryła spoza świata — przedmiot — uderza w część: niszczy albo się odbija),
update(dt) (szybkie przedmioty wspólnego świata — od 7 m/s — uderzają w części: `collide`), sync(), removeBody(b), stats(), clear(), query(x, z, r), breakPart, drop, reveal, setChar,
onBreak(fn), onFragment(fn), onReveal(fn), bodies, buildings, batches, env, wake, items, maxFragments, time }`.

Bryła — bryła świata brył z polami świata zniszczeń: `{ p, q, v, w, m (= mass), r, A, size, age, state: 'active' |
'sleep' | 'held' | 'static' (= held, sleep2, fixed bryły), kind: 'frag' | 'part' | 'item' | 'tree', mat, shrink }`
(`shrink` — skala wyglądu, np. zjadanie przez trąbę gracza; zgniecenie przez maszynę — `scale` bryły).
`dispose()` — jak `clear()` i drobny gruz zdjęty ze sceny (koniec gry w scenie).

W scenie (edytor, ▶ Graj): zachowanie „Zniszczenie” (`js/scene/destruct.js`, opis w [`../scene/README.md`](../scene/README.md)).
