# AccelKit — akcelerator cząstek (`js/models/accelerator/`)

Model linii wiązki z prawdziwych części: rury próżniowe ze stali nierdzewnej z kołnierzami CF (ConFlat: nóż
uszczelniający, wymiary wg normy CF40 / CF63 / CF100 / CF160) i pierścieniami śrub złączy (łby sześciokątne
z podkładkami, nakrętki z wystającym gwintem, miedziana uszczelka), mieszki, magnesy, urządzenia, podpory. Oś wiązki x
na wysokości `h` nad posadzką; metry. Materiały MatKit (UV w metrach), gniazda: `stainless`, `yokeQ`, `yokeD`, `copper`,
`stand`. Oglądany w laboratorium atomowym (widok Akcelerator: cała linia albo jedna część); w scenie — prefabrykat
`mech/accelerator-line` i część wnętrza `interiors/accelerator-lab`.

| Plik | Co |
|---|---|
| `geo.js` | tokarka wzdłuż osi wiązki, sklejanie wielu kopii w jedną siatkę (śruby kołnierza — jedna siatka), cewki (pierścień wokół zaokrąglonego prostokąta), rury po ścieżce |
| `materials.js` | stal szczotkowana i piaskowana, śruby, jarzma (czerwone kwadrupole, niebieskie dipole, zielone korektory), miedź cewek i wnęk, aluminium, ceramika, szkło okien, kable i węże, farba ostrzegawcza; `led(barwa)` |
| `parts.js` | `CF` (rozmiary), `pipe`, `bellows`, `boltRing` (złącze), `port` (króciec z zaślepką), `stand` (płyta z kotwami, słup z żebrami, głowica z regulacją i obejmą) |
| `magnets.js` | `quadrupole` (ośmiokątne jarzmo, cztery bieguny hiperboliczne, cewki wychodzące poza jarzmo, szyny prądowe, przyłącza wody, śruby ściągające), `dipole` (typ H, cewki siodłowe, uszy do podnoszenia), `steerer` |
| `equipment.js` | `rfCavity` (zbiornik DTL: miedziany walec, płyty czołowe na wieńcu śrub, falowód w.cz., strojniki, pompa), `ionSource` (szafa platformy WN, kolumna izolatorów z pierścieniami ekranującymi, butla), `gateValve`, `ionPump`, `turboPump`, `gauge`, `targetChamber` (króćce, okna, koło tarcz, silnik krokowy; błysk przy strzale — punkt tarczy, poświata, iskry, świecące okna, światło: `userData.flash(siła, czas)`, `beam(on)`, `updateFx(dt)`), `detector` (HPGe z dewarem), `faradayCup` |
| `beamline.js` | `buildBeamline({ line, h, dn })` — linia z listy elementów (`DEFAULT_LINE`: ok. 15 m od źródła do pochłaniacza), złącza ze śrubami, podpory co 1,6 m, cokoły magnesów, pompy i próżniomierze na długich rurach; → `{ group, length, items, target, update(t, dt), flash(siła, czas), beam(on) }` |
| `index.js` | `PARTS` (części do oglądania), `buildPart(id)`, `buildAccelerator(opts)`, `disposeModel(root)` (geometrie wspólne — kołnierze, śruby — zostają) |

Wiązka i reakcje to zachowanie: [`../behaviors/nuclear.md`](../behaviors/nuclear.md).
