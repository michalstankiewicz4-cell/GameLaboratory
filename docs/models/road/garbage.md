# Śmieciarka — Refuse truck (`trucks/garbage.js`)

Nazwa modelu wszędzie: **Śmieciarka** / **Refuse truck** (`info.name`, korzeń modelu, zachowanie, panel Skrypty — „Fizyka
śmieciarki”); podwozie 6×4 i zabudowa wywrotna — w opisie (`info.role`). Tryb laboratorium: „Śmieciarka · wysyp na
skarpie”, scena: „Wysypisko na skarpie”.

Pliki: `trucks/garbage.js` — kształt i części; `trucks/garbage/data.js` — dane techniczne bez geometrii, wspólne dla
modelu, skryptów i fizyki: `info` (wymiary, masy, dźwięki), układ `LAYOUT` (osie, zawias, siłowniki, płyta, masy i środki
mas), `SCRIPTS` (też „dźwięk ruchu” — hydraulika przy Wywrocie), `COLLIDERS`, `GROUND_POINTS`, `LIGHTS` (snop reflektorów
i lampa robocza — wspólny moduł świateł `lights.js`). Wspólne części RoadKit
(`geom.js`): koło ciężarowe `truckWheel`, siłownik `teleRam`, przekrój skrzyni `bodySection` + `tubeZ`; pas ostrzegawczy
`stripeMap` (`materials.js`). Materiały dużych powierzchni z MatKit (`ROAD_MATKIT`: lakier zabudowy i kabiny, blacha
trudnościeralna wnętrza, rama, płyta wypychająca; gniazda w `kit.materials`: `body`, `cab`, `liner`, `linerFront`,
`frame`, `ejector` — pole `materials` obiektu w scenie podmienia je), chrom tłoczysk i szyby — wspólne RoadKit. Kabina ma wnętrze (szyby przezroczyste): skorupa z płyt 6 cm z otworami na szyby,
wykładzina, tunel silnika, deska z zegarami, kierownica, dwa fotele i siedzisko na tunelu, okładzina tyłu, podsufitka.

Typowa śmieciarka tylnozasypowa z wywrotem do tyłu — nie konkretny model fabryczny, bez znaków towarowych.

| | |
|---|---|
| Wymiary | 9,75 × 2,55 × 3,55 m (z kogutami), rozstaw osi 3,9 + 1,35 m, rozstaw kół 2,05 / 1,83 m |
| Masa | własna 16,5 t (podwozie z kabiną 9,6 t, skrzynia 5,4 t, klapa 1,5 t), ładowność 9,5 t, DMC 26 t |
| Napęd | 6×4, diesel ok. 235 kW, do 85 km/h, promień zawracania 9,4 m |
| Opony | 385/65 R22.5 (przód), 315/80 R22.5 bliźniacze (tandem) |
| Skrzynia | wnętrze ok. 5,75 × 2,3 × 2,1 m (≈ 21 m³), zawias na końcu ramy, wywrót do 50° |
| Siłowniki | wywrotu — teleskopowy 5-stopniowy, klapy — dwa dwustopniowe, płyty — teleskopowy poziomy |
| Płyta wypychająca | przesuw ok. 5,3 m od ściany czołowej do tyłu |

Części do ruchu: `skrzynia` (`rotation.x = −wywrót`), w niej `klapa` (`rotation.x = +otwarcie`) i `płyta wypychająca`
(przesuw w z). `pose({ tip, gate, eject })` ustawia je razem z siłownikami. `LAYOUT` (osie, zawias, masy i środki mas,
punkty siłowników) dzieli model z zachowaniem „wywrotka” (`js/behaviors/land/tipper.js`). `cargo` — wnętrze skrzyni
(lekarz sceny nie zgłasza ładunku jako zderzenia).

Bryły zderzeń — `COLLIDERS` (też `kit.colliders`; format: `js/models/shared/colliders.js`): podłoga, burty, dach i czoło
skrzyni, klapa (górna część i zasobnik), płyta wypychająca, kabina, podłużnice, zbiornik paliwa, skrzynka akumulatorów,
belka przeciwwjazdowa, koła (przednie `where: { steer: true }`, bliźniacze tylne) — każda w układzie swojej części, więc
jedzie z nią przy wywrocie i skręcie. Czyta je wywrotka, pokazuje Transformator (`labs/transform.html?model=road/garbage`).
Punkty oparcia podwozia o grunt — `GROUND_POINTS` (też `kit.groundPoints`; `{ name, part: 'nadwozie', at: [x, y, z] }`,
y — wysokość nad gruntem w spoczynku): przód pod kabiną, belka tylna, osłony boczne. Gdy koła zjadą z krawędzi skarpy,
wywrotka opiera na nich podwozie (twardy kontakt tylko w dół).
Wersja daleka w scenie: kopia modelu z Transformatora RoadKit (`js/models/road/transform.js`), 52 → 15,6 tys. trójkątów.
