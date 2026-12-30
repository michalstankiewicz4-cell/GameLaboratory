# Modele planety — `tools/globe/`

Narzędzia strony startowej ([`../guides/start-page.md`](../guides/start-page.md)): robią modele, które stoją na planecie, i układają je. Pierwowzór w Pythonie jest na
poligonie (Tornado.io, `tools/globe/`); tu jest to samo w JavaScripcie, z naszymi przepisami.

| Plik | Co robi |
|---|---|
| `bake.mjs` | wypieka model: przeglądarka bez okna, uproszczenie, barwy, zapis do `assets/globe/<nazwa>.bin` |
| `recipes.js` | **przepisy**: co stoi w miejscu, złożone z prefabrykatów i kitów silnika |
| `bake-start.js`, `bake-page.js` | część w przeglądarce: trójkąty modelu i zdejmowanie barw |
| `mesh.mjs` | siatki bez Three.js: sklejanie, uproszczenie, podział, ostre krawędzie, zapis |
| `layout.mjs` | rozmieszczenie miejsc na kuli |

## Nowy model z silnika

```
npm i --prefix ~/.cache/gamelab-globe meshoptimizer        (raz)
node tools/globe/bake.mjs --list                           przepisy
node tools/globe/bake.mjs polonez [--pictures folder]      wypiekanie, z obrazkiem do oceny
```

Najkrótszy przepis to lista prefabrykatów: `polonez: scene([['road/polonez', 0, 0, 40]], { tri: 14000 })` — nazwa, x, z, obrót, skala, wysokość. Dłuższe składają scenkę kodem.
Ustawienia (liczba trójkątów, promień podstawy, wysokość, ostre krawędzie, liście, rozjaśnienie) opisuje początek `bake.mjs`.

Jak to działa: model stoi w równym, białym świetle, a barwę każdego wierzchołka narzędzie bierze z obrazu tej z 26 stron, z której widać go najlepiej. Dzięki temu
działają też materiały liczone w shaderach. Ściany niewidoczne z zewnątrz odpadają. Zanim trójkąty zostaną podzielone pod wzór barw, siatkę upraszcza meshoptimizer.

Modele pokazów (`pokazy/`), dębów i zwierząt są wypieczone na poligonie i skopiowane, bo jego narzędzie umie zdjąć kształt także z karty graficznej (pokazy mają własne
Three.js albo żadnego). Nowy pokaz bez modelu: model składany w `js/start/globe/models/` albo wypieczony tam.

## Rozmieszczenie

`node tools/globe/layout.mjs [--tries 40] [--write]` — porównuje wiele układów i wybiera najlepszy: w grupie co najmniej ok. 13° od siebie, między grupami ok. 17°, bez
skrzyżowań linii. Kraina wulkanu zostaje na swoim miejscu, a pierwszy widok pokazuje jak najwięcej modeli. `--write` wpisuje liczby do `js/start/globe/places.js`.
