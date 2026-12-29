// GrowKit — gatunki do symulacji wzrostu (dane z literatury; źródła w docs/labs/biology.md).
// Jednostki: metry, lata; czas w roku f ∈ [0, 1) — 0 = 1 stycznia (fenologia dla Polski centralnej).
//   metamer      długość jednego członu modelu (m) — skupia 2–3 prawdziwe międzywęźla; liście na nim: leaves,
//                na końcu pędu dodatkowo rosette (u dębu liście stłoczone przy szczycie pędu); pąk z zasobem
//                v ∈ [shortMin, 1) daje krótkopęd — rozetę shortLeaves liści bez wydłużenia
//   apical       kontrola wierzchołkowa λ (Borchert–Honda): [młode, stare] — dąb: silny przewodnik za młodu, potem
//                korona rozłożysta (decurrent); λ > 0,5 — przewodnik wygrywa z bocznymi
//   alpha        ile metamerów na jednostkę zebranego światła (cały zasób drzewa)
//   maxShoot     najwięcej metamerów w jednym pędzie rocznym (wiosna + lato)
//   firstFlush   ile metamerów zawiązanych w pąku (wiosenny przyrost); nadwyżka — pęd świętojański (lato)
//   lammasAge    do jakiego wieku drzewo wypuszcza pędy świętojańskie
//   activeBuds   ile pąków bocznych przy końcu pędu może wyrosnąć (u dębu skupione przy szczycie pędu)
//   angle        kąt odejścia pędu bocznego od osi (stopnie), divergence — kąt między kolejnymi liśćmi (2/5 → 144°)
//   tropism      [optymalny kierunek (do światła), grawitropizm osi głównej, grawitropizm bocznych (ujemny —
//                konary dębu odchylają się na boki)]; shadow.up — o ile „do światła” ciągnie w górę poza gradientem cienia
//   shadow       cień: piramida a · b^−q w dół na q warstw wokseli cell (m), we własnym wokselu a · self;
//                piramida węższa niż 45° (spread — boki korony dostają światło nieba z ukosa); światło pąka
//                Q = 1 / (1 + k · cień nad nim), mniejsze w wokselu, gdzie jest więcej niż room żywych metamerów
//   shed         próg światła na metamer, poniżej którego gałąź obumiera (samooczyszczanie z gałęzi)
//   leonardo     wykładnik reguły Leonarda Δ (d^Δ = Σ d_i^Δ); r0 — promień tegorocznego pędu
//   leaf         [długość, szerokość] liścia (m); phen — fenologia: pąki, wzrost pędu, jesień, opadanie
// Pola tylko niektórych gatunków (domyślnie wyłączone — dąb liczy się jak przedtem):
//   opposite     pąki naprzeciwległe: z węzła rosną dwa pędy boczne (u dębu jeden), kolejne pary skręcone o divergence
//   leafSpread   kąt między liśćmi jednego metameru (domyślnie divergence)
//   flower       kwiatostan szczytowy na tegorocznym pędzie: { minLen (metamery), light (światło pąka szczytowego),
//                panicle [długość, szerokość] (m), color, capsule }; kwiatostan kończy oś — rośnie dalej para pąków
//                pod nim (wzrost sympodialny)
//   basal        odrosty z szyi korzeniowej: { h (m — strefa przy ziemi), p (szansa na metamer w strefie na rok), lean }
//   prune        nadpisane liczby reakcji na cięcie (tabela PR w grow.js); dodatkowo heal, healUntil (rana, cutWound), pipes,
//                bleed [od, do] (sok z rany), maxCut (m) — opis przy brzozie; sproutPath (ile metamerów pod cięciem odrasta) — przy wierzbie
//   weep         pędy zwisające od rzędu order: from (metamery w górę), g, k (siła i długość wygięcia); tylko wierzba: lam, buds,
//                drop (udział zrzucanych gałązek w kolejnych latach), ground (m nad ziemią, gdzie pęd przestaje rosnąć)
//   tall         { h (m), p, path }: im wyżej pąk (path — im dłuższa droga od korzenia), tym krótszy pęd — hydrauliczna granica wzrostu
//   rival        { k, years, free }: współzawodnictwo gałęzi z pnia — ginie ta, która przez years lat ma < k światła najlepszej (free — wiek ochronny, span — tylko sąsiadki na pniu w tylu metrach)
//   taper        udział rurek z liści na każdym metamerze pędu (grubszy u nasady); longMin — najkrótszy długopęd na gałęziach (metamery), słabszy zostaje krótkopędem
//   budLife      ile lat żyje pąk boczny, który nie wyrósł (domyślnie 3)
//   noPrune      bez przycinania w laboratorium (brak reguł cięcia z badań dla gatunku)
//   look         wygląd: kora (bark), liść (leafShape), leafHang (składowa liścia w górę, domyślnie 0,35; ujemna — zwisa), leafRows (siatka liścia), barwy liści { young, lammas, mature, autumn, fallen }
// name, nameEn, latin — nazwa polska, angielska (GameLaboratory: UI po angielsku) i łacińska; nie wpływają na wzrost.
// Znaczniki: [B] — z badań (źródła w docs/labs/biology.md), [P] — przyjęta, do sprawdzenia.
export const OAK = {
  id: 'oak', name: 'Dąb szypułkowy', nameEn: 'Pedunculate oak', latin: 'Quercus robur',
  metamer: 0.1, leaves: 3, rosette: 4, shortMin: 0.3, shortLeaves: 5,   // [P]; liście stłoczone przy szczycie pędu [B]
  apical: [0.56, 0.46], apicalAge: 45,                                   // [P]; przewodnik za młodu, potem korona rozłożysta [B]
  alpha: 3, maxShoot: 9, firstFlush: 5, lammasAge: 30,                   // [P]; pędy świętojańskie młodych dębów [B]
  activeBuds: 4, angle: 56, divergence: 144,                             // [P], [P], filotaksja 2/5 [B]
  tropism: [0.55, 0.4, -0.06], straight: 1.4, wobble: 0.13,              // [P]
  shed: 0.025, shedYears: 2, deadStays: 3,                               // [P]
  shadow: { a: 1, b: 1.6, q: 8, k: 0.4, self: 0.3, cell: 0.25, spread: 0.6, room: 3, up: 0.12 },   // [P]; schemat — Pałubicki i in. 2009 [B]
  leonardo: 2.15, r0: 0.003,                                             // Δ w zakresie 1,8–2,3 [B], 2,15 i r0 [P]
  leaf: [0.105, 0.062],                                                  // [P]
  phen: { burst: 0.33, flush: 0.075, lammas: 0.54, autumn: 0.775, fall: [0.83, 0.93], keepDryAge: 15 },   // miesiące [B], ułamki [P]
  // wysokość drzewostanu (dobre siedlisko): Chapman–Richards dopasowany do 26–28 m w 100–120 lat [B] (współczynniki [P])
  heightRef: (t) => 30 * Math.pow(1 - Math.exp(-0.025 * t), 1.3),
};
// Lagerstremia indyjska (crape myrtle) — krzew albo małe drzewo wielopniowe; źródła w docs/labs/biology.md → „Lagerstremia”
export const CRAPE = {
  id: 'crape', name: 'Lagerstremia indyjska', nameEn: 'Crape myrtle', latin: 'Lagerstroemia indica',
  years: 25,                                                             // domyślnie lat symulacji w laboratorium
  metamer: 0.1, leaves: 4, leafSpread: 90, rosette: 0, shortMin: 0.3, shortLeaves: 4,   // liście naprzeciwległe, dwie pary na metamer [B]; liczby [P]
  opposite: true, divergence: 90,                                        // pary skrzyżowane (naprzeciwległe/podnaprzeciwległe) [B]
  apical: [0.62, 0.52], apicalAge: 12,                                   // [P]; pokrój wazowy, wiele pni [B]
  alpha: 4.7, maxShoot: 20, firstFlush: 20, lammasAge: 0,                // [P] — dobrane do krzywej wysokości z badań (heightRef); kwitnie na tegorocznych pędach [B]
  activeBuds: 2, angle: 40, tropism: [0.5, 0.45, 0.05], straight: 1.3, wobble: 0.12,   // [P]; pokrój wzniesiony, wazowy [B]
  shed: 0.03, shedYears: 2, deadStays: 2,                                // [P]
  shadow: { a: 1, b: 1.6, q: 8, k: 0.4, self: 0.3, cell: 0.25, spread: 0.6, room: 3, up: 0.12 },   // jak dąb [P]
  leonardo: 2.15, r0: 0.0025,                                            // [P]
  leaf: [0.06, 0.03],                                                    // blaszka 2,5–7,5 cm, eliptyczna [B]
  flower: { minLen: 2, light: 0.45, panicle: [0.15, 0.09], color: [0.86, 0.36, 0.62], capsule: [0.5, 0.36, 0.2] },   // wiecha szczytowa 15–20 cm [B]; progi [P]
  basal: { h: 0.35, p: 0.3, lean: 0.35 },                                // odrosty od nasady: kilka na rok (Gilman i in. 2008) [B]; p [P]
  // cięcie (Gilman i in. 2008, Knox i Gilman 2010) [B]: odrosty wzdłuż pni rosną ze średnicą cięcia — cięcie ~6 mm nie daje
  // ich więcej niż brak cięcia, ~27 mm najwięcej; ogłowione rosną najszybciej i w ~2 lata wracają do wysokości —
  // bez osłabienia po dużej dawce, jakie badania pokazują u dębu (doseFall, doseSlow 0)
  // odrosty z pni niezależnie od światła (liczone także w cieniu korony); sproutP 0,3 dobrane tak, by ogłowienie
  // 6-letniej rośliny dało ~40 odrostów w pierwszym roku — rząd wielkości z badań (37–77 na roślinę w latach 1–2) [B]
  prune: { sproutFlat: 1, sproutCut: [0.006, 0.027], doseFall: 0, doseSlow: 0, sproutLight: 0, sproutP: 0.3 },
  phen: { burst: 0.36, flush: 0.12, lammas: 0.54, flowerAt: [0.5, 0.72], autumn: 0.78, fall: [0.82, 0.9], keepDryAge: 0 },   // późno rusza, kwitnie VII–IX, jesienią czerwienieje [B]; ułamki [P]
  look: { bark: 'crape', leafShape: 'crape', young: [0.7, 0.55, 0.3], lammas: [0.7, 0.4, 0.3], mature: [0.13, 0.28, 0.08], autumn: [0.85, 0.35, 0.1], fallen: [0.5, 0.2, 0.08] },   // młode liście czerwonawe, jesień pomarańczowo-czerwona [B]
  // wysokość (krzew/drzewo, pełne słońce): 'Natchez' i 'Carolina Beauty' — 3,5–4,4 m po ~6 latach, 4,7–5,5 m po ~8
  // (Gilman i in. 2008) [B]; krzywa Chapmana–Richardsa przez te punkty, do ~8 m [P]
  heightRef: (t) => 8 * Math.pow(1 - Math.exp(-0.12 * t), 1.2),
};
// Brzoza brodawkowata (silver birch) — drzewo pionierskie, szybko rosnące; źródła w docs/labs/biology.md → „Brzoza”
export const BIRCH = {
  id: 'birch', name: 'Brzoza brodawkowata', nameEn: 'Silver birch', latin: 'Betula pendula', years: 40,
  metamer: 0.1, leaves: 3, rosette: 0, shortMin: 0.05, shortLeaves: 3, longMin: 2,  // pąk boczny daje długopęd albo krótkopęd z 2–3 liśćmi [B]; ok. 10 krótkopędów na długopęd [B: 715 i 70 na drzewo — Lintunen, Kaitaniemi 2010]; progi [P]
  budLife: 15,                                                           // krótkopęd rośnie z tego samego pąka przez lata [B]; 15 lat [P]
  apical: [0.7, 0.5], apicalAge: 32,                                     // jeden prosty przewodnik, z wiekiem korona owalna [B]; λ [P] — dobrane do wysokości (heightRef)
  alpha: 2.5, maxShoot: 9, firstFlush: 3, lammasAge: 40,                 // przewodnik do ~0,8–0,9 m rocznie, gałęzie średnio 0,5 m [B: Lintunen 2013]; długopędy rosną przez lato [B]; α [P]
  activeBuds: 10, angle: 52, divergence: 144,                            // gałęzie na całym pędzie, nie tylko przy szczycie [B: ~5 i więcej na 10 % długości korony]; kąt [P]
  tropism: [0.3, 0.45, -0.02], straight: 1.4, wobble: 0.12,              // gałęzie wznoszące się [B: korona „upward branches”]; siła [P]
  // gałąź z pnia ginie, gdy przez 2 lata ma < 0,3 światła najlepszej sąsiadki (do 1 m wyżej albo niżej): zacienione pojedyncze gałęzie brzozy górskiej obumarły w 90 %,
  // a przy zacienieniu całego drzewa żadna [B: Henriksson 2001]; próg i lata [P] — dobrane do 4–6,5 gałęzi na 10 % korony [B]
  rival: { k: 0.3, years: 2, free: 3, span: 1 },
  weep: { order: 2, g: -1.8, k: 5 },                                     // cienkie gałązki zwisają z łukowatych gałęzi [B: BSBI]; siła i długość łuku [P]
  shed: 0.07, shedYears: 2, deadStays: 2,                                // liście w dole korony potrzebują ~20 % światła, u dębu ~7 % [B: Hagemeier, Leuschner 2019] → próg dębu × 20/7
  // rzadsza korona niż u dębu: LAI ~4 wobec ~5,45, liście nachylone średnio 49° wobec 25° [B: Hagemeier, Leuschner 2019]
  // → a = (4 / 5,45) · (cos 49° / cos 25°) = 0,53 cienia dębu; reszta siatki jak u dębu [P]
  shadow: { a: 0.53, b: 1.6, q: 8, k: 0.4, self: 0.3, cell: 0.25, spread: 0.6, room: 4, up: 0.12 },
  leonardo: 2.15, r0: 0.0021, taper: 0.3,                                       // cienkie gałązki [B]; r0 dobrane do pierśnicy: najlepsze 40 cm w 30–40 lat [B: Belgia, 2021]
  leaf: [0.075, 0.045],                                                  // blaszka 3–7 cm + ogonek 2–3 cm [B]
  phen: { burst: 0.31, flush: 0.06, lammas: 0.5, autumn: 0.74, fall: [0.78, 0.86], keepDryAge: 0 },   // kotki i liście w kwietniu, jesienią żółte [B]; ułamki [P]
  // cięcie (Niemistö i in. 2019; Skovsgaard i in. 2021; Tree Physiology 14, 1994) [B] — docs/labs/biology.md → „Przycinanie brzozy”:
  //   heal       szerokość rany maleje o 0,7 mm na 1 mm przyrostu promienia (20 mm sęk ~70 % po 20 mm, 30 mm — 40–50 %), dąb 2,6
  //   healUntil  cięcie do początku czerwca zarasta od tego samego lata, późniejsze od następnej wiosny (72 % wobec 35–39 %)
  //   pipes      drewno po odciętej gałęzi zostaje w pniu (teoria rurek), pień przyrasta z tego, co zostało w koronie
  //   dose 0, doseSlow — każda strata korony zwalnia pień; 0,3 [P] dobrane do: 1/3 korony −25 %, 2/3 −50 %
  //   dormantP, dormantLife — odrosty z pąków śpiących: udają się z drzew 5-, 10- i 30-letnich, z wiekiem słabiej; szansa [P]
  //   bleed      sok płynie z rany od lutego do rozwinięcia liści; maxCut — zalecana największa rana (m)
  prune: { heal: 0.7, healUntil: 0.42, dose: 0, doseSlow: 0.3, pipes: true, doseFall: 1, dormantP: 0.15, dormantLife: 30, sproutP: 0.005, bleed: [0.09, 0.33], maxCut: 0.02 },
  look: {
    leafHang: -0.95,                                                     // liście zwisają: nachylenie średnio 49° (dąb 25°) [B: Hagemeier, Leuschner 2019]; liczba [P]
    bark: 'birch', rough: [0.13, 0.2], oldR: [0.004, 0.02],              // biała już na gałęziach ~1–4 cm [B]; promienie [P]                                  // biała z czarnymi przetchlinkami, u nasady czarna, spękana [B]; promienie [P]
    leafShape: { shape: 'rhombic', petiole: 0.3, teeth: { n: 14, depth: 0.07, double: true }, veins: 6, seed: 9 },   // trójkątny do rombowego, podwójnie piłkowany, 5–6 par nerwów [B]
    leafAspect: 0.7,                                                     // 3–6 × 2–4 cm (bez ogonka) [B]
    alphaTest: 0.25,                                                     // małe liście nie znikają z daleka (obraz, nie biologia)
    young: [0.5, 0.75, 0.25], lammas: [0.5, 0.72, 0.28], mature: [0.28, 0.48, 0.14], autumn: [0.85, 0.72, 0.12], fallen: [0.55, 0.42, 0.18],   // jasnozielone, jesienią złote [B]
  },
  // kotki: męskie 2–4 na końcu pędu, 3–6 cm przy kwitnieniu, widoczne od lata; żeńskie 1,5–3,5 cm, wzniesione, owocostany
  // zwisające VII–IX [B]; udział pędów z kotkami, pory w roku [P]
  catkin: {
    male: { prob: 0.35, n: 2, len: 0.06, dia: 0.007, form: 0.55, shed: 0.05, color: [0.82, 0.72, 0.25], winter: [0.42, 0.28, 0.2] },
    female: { prob: 0.05, len: 0.025, dia: 0.007, hang: 0.5, end: 0.86, color: [0.45, 0.62, 0.25], ripe: [0.46, 0.34, 0.2] },
  },
  // wysokość górna sadzonych brzóz w Finlandii: 11,3 m w 13–14 lat i 16,4 m sześć lat później [B: Niemistö i in. 2019],
  // do 25–30 m [B]; krzywa Chapmana–Richardsa przez te punkty (współczynniki [P]); α i λ dobrane do niej
  heightRef: (t) => 28 * Math.pow(1 - Math.exp(-0.062 * t), 1.65),
};
// Dzika róża (róża psia) — krzew o łukowatych pędach od nasady; źródła w docs/labs/biology.md → „Dzika róża”
export const ROSE = {
  id: 'rose', name: 'Róża dzika (psia)', nameEn: 'Dog rose', latin: 'Rosa canina', years: 12, noPrune: true,   // bez przycinania: reguł cięcia róży nie badaliśmy
  metamer: 0.1, leaves: 2, rosette: 0, shortMin: 0.3, shortLeaves: 3,   // liście skrętoległe, złożone [B]; liczby [P]
  apical: [0.5, 0.45], apicalAge: 5,                                      // [P]
  alpha: 3.5, maxShoot: 20, firstFlush: 20, lammasAge: 0,                // pędy od nasady długie, łukowate [B]; liczby [P]
  activeBuds: 4, angle: 45, divergence: 144, tropism: [0.5, 0.45, 0.05], straight: 1.4, wobble: 0.12,   // [P]
  weep: { order: 0, g: -2, k: 6, from: 5, upright: true },                // pędy łukowate: najpierw w górę, potem przewisają [B]; długości [P]
  // krzew basitoniczny: przy nasadzie słaba kontrola wierzchołkowa (lam), pędy od nasady najsilniejsze [B: basitonia —
  // Barthélémy i Caraglio 2007]; pęd żyje life lat, potem obumiera i zastępują go nowe od nasady [B: krzew osiąga pełny
  // rozmiar w 5–8 lat, starzejące się pędy ogałacają się]; lam, life, p [P]
  basal: { h: 0.45, p: 0.8, lean: 0.5, lam: 0.3, q: 1, life: 7, lifeVar: 0.4 },
  shed: 0.03, shedYears: 2, deadStays: 1,                                // [P]
  shadow: { a: 1, b: 1.6, q: 8, k: 0.4, self: 0.3, cell: 0.25, spread: 0.6, room: 3, up: 0.12 },   // jak dąb [P]
  leonardo: 2.15, r0: 0.003,                                             // [P]
  leaf: [0.1, 0.075],                                                    // liść z 5–7 listków (listki 1,5–4 cm), ~10 cm [B]
  phen: { burst: 0.28, flush: 0.06, lammas: 0.5, autumn: 0.78, fall: [0.8, 0.88], keepDryAge: 0 },   // [P]
  // kwiaty: pojedyncze, 4–6 cm, 5 płatków, bladoróżowe lub białe, po 1–5, VI–VII; owoce (szupinki) czerwone, jajowate,
  // 1,5–2 cm, dojrzewają jesienią i zostają na krzewie miesiącami [B]; udział pędów, terminy w roku [P]
  bloom: { type: 'rose', prob: 0.45, len: 5, cluster: [1, 5], open: 0.45, close: 0.5, end: 1.2, size: 0.05, jitter: 0.04, color: [0.98, 0.72, 0.8], capsule: [0.85, 0.2, 0.06] },
  look: {
    bark: 'oak', shoot: [0.32, 0.45, 0.18], youngTint: [0.75, 0.95, 0.6],   // pędy zielone do purpurowych, starsze szarobrązowe [B]; barwy [P]
    leafShape: { shape: 'elliptic', pinnate: { pairs: 3, size: 0.3, width: 0.34, angle: 60 }, petiole: 0.14, teeth: { n: 12, depth: 0.05 }, seed: 17 },   // 2–3 pary listków + szczytowy, piłkowane [B]
    prickles: { per: 2.5, len: 0.008, base: 0.008, color: [0.55, 0.28, 0.18] },   // kolce rozproszone, hakowate, spłaszczone, z wydłużoną podstawą [B]; gęstość, wielkość [P]
    leafAspect: 0.75, alphaTest: 0.3,
    young: [0.45, 0.6, 0.3], lammas: [0.45, 0.6, 0.3], mature: [0.24, 0.38, 0.2], autumn: [0.75, 0.55, 0.2], fallen: [0.5, 0.38, 0.2],   // sinozielone [B]; jesień [P]
  },
  // wysokość: zwykle do ~3 m (1–5 m) [B]; krzywa ~2 m w 3 lata, ~3 m po 10 [P]
  heightRef: (t) => 3 * (1 - Math.exp(-0.4 * t)),
};
export const WILLOW = {
  id: 'willow', name: 'Wierzba płacząca (złota)', nameEn: 'Golden weeping willow', latin: 'Salix × sepulcralis ‘Chrysocoma’', years: 25,
  metamer: 0.1, leaves: 5, rosette: 0, shortLeaves: 8,   // [P]
  // Młoda korona owalna, potem coraz bardziej płacząca, okrągła, ok. 12–15 × 12–15 m; pień dzieli się nisko [B] — λ maleje z wiekiem [P]
  apical: [0.58, 0.42], apicalAge: 22,
  alpha: 6.5, maxShoot: 20, firstFlush: 20, lammasAge: 40, shortMin: 0.1,   // pęd roczny do ok. 2 m (młode pędy S. babylonica do 3 m) i wzrost bez przerwy do sierpnia [B]; α [P]
  // konar z pnia ginie, gdy przez 2 lata ma < 1/4 światła najlepszego (współzawodnictwo gałęzi [B: Henriksson 2001, na brzozie]; liczby [P]) —
  // zostaje kilka–kilkanaście konarów
  rival: { k: 0.25, years: 2, free: 4 },
  tall: { h: 11, p: 5, path: true },                                    // pędy tym krótsze, im dłuższa droga wody od korzenia (hydrauliczna granica wzrostu) [B: kierunek]; liczby dobrane do wysokości z pomiarów [P]
  activeBuds: 5, budLife: 12, angle: 60, divergence: 144,                 // liście skrętoległe [B]; liczby [P]
  tropism: [0.4, 0.45, 0.08], straight: 1.8, wobble: 0.12,               // konary wznoszą się łukiem [B]; siła [P]
  // Pędy boczne najpierw wzniesione, potem zwisają pod własnym ciężarem; zwisający rośnie całe lato [B]. Rusza ok. 69 % pąków
  // (40 % od razu, 29 % rok później) [B] — 14 z 20; silnie rośnie tylko koniec (kontrola wierzchołkowa 0,93 [P]), reszta to krótkie pędy z liśćmi. drop: 7 % pędów
  // opada w 1. roku, ponad połowa do 3. roku [B], potem 20 % rocznie [P]; ground — pęd nie rośnie dalej 0,3 m nad ziemią [P]
  weep: { order: 3, from: 1, g: -2.5, k: 8, lam: 0.93, buds: 14, ground: 0.3, drop: [0.07, 0.28, 0.28, 0.2] },
  shed: 0.04, shedYears: 2, deadStays: 2,                                // [P]
  shadow: { a: 0.3, b: 1.6, q: 8, k: 0.37, self: 0.3, cell: 0.25, spread: 0.6, room: 5, up: 0.12 },   // k — współczynnik osłabienia światła w łanie wierzby 0,37 [B]; reszta [P]
  // cięcie: bardzo silne odrastanie z każdej strony pnia — głowa po ogłowieniu na ok. 2 m daje ok. 20 pędów, a odrostów
  // przybywa z grubością cięcia [B]; po 1, 2 i 3 latach średnio 1,1, 3,3 i 4,9 m (S. fragilis) [B]. Liczby reguł [P], sprawdzone na tych danych.
  // heal — szacunek [P]: ran wierzby nikt nie zmierzył; drzewa o podobnym drewnie (rozpierzchłonaczyniowe: tulipanowiec, platan, brzoza) zarastają
  // średnio 0,55 tempa dębu [B: Neely 1988] → 2,6 · 0,55 = 1,4; możliwy zakres 0,7–2,6
  prune: { heal: 1.4, pipes: 'all', dormantP: 1, sproutFlat: 1, sproutP: 0.3, sproutCut: [0.02, 0.1], sproutPath: 20 },
  leonardo: 2.15, r0: 0.001, taper: 1,                                           // cienkie, długie gałązki [B]; liczby [P]
  leaf: [0.12, 0.016],                                                   // wąskolancetowate 8–15 × 1–2 cm, ogonek do 1 cm [B]
  phen: { burst: 0.27, flush: 0.06, lammas: 0.5, autumn: 0.8, fall: [0.83, 0.9], keepDryAge: 0 },   // liście i kotki w kwietniu [B]; jesień, ułamki [P]
  look: {
    leafHang: -1.3,                                                      // liście zwisają razem z pędem [B]; liczba [P]
    bark: 'oak', shoot: [0.66, 0.56, 0.16], youngTint: [1.35, 1.2, 0.55],  // kora szarobrązowa, głęboko spękana; gałązki złotożółte [B]; barwy [P]
    leafShape: { shape: 'lanceolate', petiole: 0.07, teeth: { n: 34, depth: 0.018 }, veins: 9, seed: 13 },   // drobno piłkowane, długo zaostrzone [B]
    leafAspect: 0.16, alphaTest: 0.25, leafRows: 2,                       // wąskich liści jest ~270 tys. — prostsza siatka (obraz, nie biologia)
    young: [0.62, 0.72, 0.28], lammas: [0.55, 0.7, 0.3], mature: [0.36, 0.54, 0.2], autumn: [0.82, 0.75, 0.25], fallen: [0.55, 0.45, 0.2],   // młode żółtozielone, potem błyszczące zielone [B]; jesień [P]
  },
  // kotki z liśćmi w kwietniu, na krótkich ulistnionych pędach, 1,5–3 cm, smukłe; u 'Chrysocoma' obupłciowe [B]; udział [P]
  catkin: { female: { prob: 0.3, len: 0.03, dia: 0.006, hang: 0.4, end: 0.45, color: [0.78, 0.76, 0.3], ripe: [0.6, 0.55, 0.3] } },
  // wysokość: do 15 m (do ~22 m) w 10–20 lat [B]; krzywa ~8 m w 10 lat, ~13 m w 20 [P]
  heightRef: (t) => 15 * Math.pow(1 - Math.exp(-0.1 * t), 1.1),
};
// ---------- rośliny zielne (herb.js): kalendarz rozwoju zamiast konkurencji o światło ----------
// herb: { life, cycle { emerge, senesce, leafOff, dryStem, gone } (ułamki roku), shoots (liczba pędów albo funkcja roku),
//   stem / tiller / rosette / branch (pędy: nodes, phyllo — lata między węzłami, internode i leafLen — profile wzdłuż
//   pędu [m], radius, leavesPerNode, divergence, leafUp) }, flower { type, open, close, end, size, color, capsule }.
// Pola drzewa (apical, alpha, shed, leonardo, angle) są tu tylko dla okna Drzewo — model zielny ich nie używa.
const HERB_UI = { apical: [0.5, 0.5], apicalAge: 1, alpha: 3, shed: 0.03, leonardo: 2.15, angle: 45, r0: 0.002, metamer: 0.05, leaves: 4, rosette: 0, shortLeaves: 0, divergence: 137.5, deadStays: 0 };
const herbPhen = { burst: 0.3, flush: 0.05, lammas: 0.5, autumn: 2, fall: [2, 2], keepDryAge: 0 };   // drzewna fenologia nieużywana
const season = (H, t50, s) => (t) => H / (1 + Math.exp(-((t % 1) - t50) / s));                      // wysokość w sezonie (wykres)
export const SUNFLOWER = {
  ...HERB_UI, id: 'sunflower', name: 'Słonecznik zwyczajny', nameEn: 'Common sunflower', latin: 'Helianthus annuus', years: 1, phen: herbPhen,
  herb: {
    life: 'annual',
    cycle: { emerge: 0.36, senesce: 0.55, leafOff: 0.8, dryStem: 0.66, gone: 0.8 },   // siew pod koniec IV, wschody V; dojrzałość ~120 dni po siewie [B]; ułamki [P]
    shoots: 1,                                                                          // zwykle jedna łodyga z jednym koszyczkiem [B]
    stem: {
      nodes: 26, phyllo: 0.0053, grow: 0.04,                                             // 20–40 liści [B], 26 [P]; liście przez ~50 dni do kwitnienia [P]
      internode: [0.025, 0.05, 0.09, 0.1, 0.085, 0.05], radius: [0.016, 0.013, 0.01, 0.007],   // wysokość ~2 m (1,5–3 m) [B]; profil [P]
      leavesPerNode: (k) => (k < 4 ? 2 : k < 25 ? 1 : 0), divergence: 137.5,                          // dolne liście naprzeciwległe, wyżej skrętoległe [B]
      leafLen: [0.3, 0.44, 0.44, 0.34, 0.2, 0.1], senesceUp: 0.1, straight: 6, up: 1,   // blaszka 10–40 cm, dolne największe [B]; od dołu zasychają [P]
    },
  },
  flower: { type: 'head', open: 0.565, close: 0.6, end: 0.8, size: 0.24, jitter: 0.006, color: [0.98, 0.78, 0.1], capsule: [0.45, 0.33, 0.15] },   // pełnia kwitnienia 70–80 dni po siewie, koszyczek 10–30 cm, kwitnący zwrócony na wschód [B]
  look: { bark: 'herb', leafShape: { shape: 'cordate', petiole: 0.3, teeth: { n: 18, depth: 0.035 }, veins: 5, seed: 21 }, leafAspect: 0.85, leafBend: 0.15,
    young: [0.45, 0.65, 0.25], lammas: [0.45, 0.65, 0.25], mature: [0.2, 0.38, 0.12], autumn: [0.6, 0.55, 0.2], fallen: [0.42, 0.33, 0.18], dryTint: [1.0, 0.85, 0.6] },   // liście sercowate, piłkowane, na długich ogonkach [B]
  heightRef: season(2.2, 0.5, 0.035),
};
export const WHEAT = {
  ...HERB_UI, id: 'wheat', name: 'Pszenica zwyczajna (jara)', nameEn: 'Common wheat (spring)', latin: 'Triticum aestivum', years: 1, phen: herbPhen,
  herb: {
    life: 'annual',
    cycle: { emerge: 0.29, senesce: 0.49, leafOff: 0.62, dryStem: 0.54, gone: 0.6 },    // siew IV, kłoszenie VI, zbiór VIII [P]
    shoots: 3, tillerDelay: 0.03, spread: 12, tillerScale: 0.95, tillerFlDelay: 0.004,  // źdźbła boczne z kątów dolnych liści [B]; główne + 2 [P]
    stem: {
      nodes: 8, phyllo: 0.016, grow: 0.04, radius: 0.0022,                              // 7 liści na źdźble głównym [P]; nowy liść co ~6 dni [P]
      internode: [0.005, 0.005, 0.005, 0.005, 0.05, 0.1, 0.16, 0.33],                   // dolne węzły skupione, w strzelaniu w źdźbło 4–5 międzywęźli, najdłuższe pod kłosem [B]; długości [P]
      leavesPerNode: (k) => (k < 7 ? 1 : 0), divergence: 180, leafLen: [0.12, 0.16, 0.2, 0.22, 0.24, 0.24, 0.2, 0],   // liście dwurzędowo [B]; długości [P]
      senesceUp: 0.04, straight: 10, up: 1.5,
    },
  },
  flower: { type: 'spike', open: 0.45, close: 0.47, end: 0.6, size: 0.09, color: [0.45, 0.62, 0.25], capsule: [0.88, 0.72, 0.36] },   // kłos ~20 kłosków [B], 8–10 cm [P]
  look: { bark: 'herb', leafShape: { shape: 'linear', veins: 0, seed: 31 }, leafAspect: 0.06, leafBend: 0.35, alphaTest: 0.3,
    young: [0.4, 0.62, 0.25], lammas: [0.4, 0.62, 0.25], mature: [0.22, 0.42, 0.16], autumn: [0.6, 0.55, 0.2], fallen: [0.8, 0.68, 0.36], dryTint: [1.25, 1.05, 0.6] },
  heightRef: season(0.85, 0.4, 0.025),
};
export const TULIP = {
  ...HERB_UI, id: 'tulip', name: 'Tulipan ogrodowy', nameEn: 'Garden tulip', latin: 'Tulipa gesneriana', years: 4, phen: herbPhen,
  herb: {
    life: 'perennial',                                                                   // bylina cebulowa: wiosną pęd z cebuli, latem spoczynek [B]
    cycle: { emerge: 0.2, senesce: 0.42, leafOff: 0.48, dryStem: 0.44, gone: 0.5 },     // wschodzi wczesną wiosną, liście zamierają w VI [B]; ułamki [P]
    shoots: 1,
    stem: {
      nodes: 5, phyllo: 0.01, grow: 0.06, radius: [0.004, 0.0032],
      internode: [0.01, 0.015, 0.02, 0.03, 0.32],                                        // wysokość do 0,5 m [B]; głąbik ~0,3 m [P]
      leavesPerNode: (k) => (k < 3 ? 1 : 0), divergence: 160, leafLen: [0.25, 0.19, 0.14, 0, 0],   // 2–6 liści, mniejsze ku górze [B]; 3 [P]
      straight: 12, up: 2, wobble: 0.05,
    },
  },
  flower: { type: 'cup', open: 0.3, close: 0.35, end: 0.48, size: 0.075, color: [0.86, 0.08, 0.08], capsule: [0.45, 0.5, 0.25] },   // jeden kwiat, 6 listków okwiatu 4–8 cm, IV–V [B]
  look: { bark: 'herb', leafShape: { shape: 'lanceolate', veins: 0, seed: 11 }, leafAspect: 0.28, leafBend: 0.25,
    young: [0.35, 0.5, 0.3], lammas: [0.35, 0.5, 0.3], mature: [0.25, 0.4, 0.24], autumn: [0.6, 0.55, 0.2], fallen: [0.72, 0.62, 0.3], dryTint: [1.1, 1.0, 0.6] },   // liście szerokolancetowate, sinozielone [B]
  heightRef: season(0.45, 0.25, 0.02),
};
export const THISTLE = {
  ...HERB_UI, id: 'thistle', name: 'Ostrożeń lancetowaty (oset)', nameEn: 'Spear thistle', latin: 'Cirsium vulgare', years: 2, phen: herbPhen,
  herb: {
    life: 'biennial',                                                                    // 1. rok rozeta, 2. łodyga, kwitnie i obumiera [B]
    rosetteYear: { emerge: 0.3 },
    rosette: { nodes: 14, phyllo: 0.012, grow: 0.04, internode: 0.004, radius: 0.004, leavesPerNode: 1, leafLen: [0.15, 0.3, 0.32, 0.28], divergence: 137.5, leafUp: 0.05, always: true, senesce: 1.5 },   // liście rozety 10–40 cm, zimozielona [B]
    cycle: { emerge: 0.38, senesce: 0.62, leafOff: 0.85, dryStem: 0.72, gone: 0.95 },
    shoots: 1,
    stem: { nodes: 18, phyllo: 0.006, grow: 0.04, internode: [0.03, 0.06, 0.07, 0.07, 0.06, 0.05], radius: [0.008, 0.006, 0.004], leavesPerNode: 1, leafLen: [0.2, 0.15, 0.1, 0.06], divergence: 137.5, straight: 6, up: 1.2 },   // łodyga 1–1,5 m [B]
    branch: { from: 0.55, p: 0.5, nodes: 5, phyllo: 0.004, internode: [0.05, 0.04], radius: 0.003, leavesPerNode: 1, leafLen: [0.06, 0.04], out: 0.9, divergence: 137.5, flScale: 0.85 },   // rozgałęziona w górze [B]
  },
  flower: { type: 'thistle', open: 0.53, close: 0.6, end: 0.75, size: 0.045, jitter: 0.04, color: [0.62, 0.2, 0.55], capsule: [0.6, 0.5, 0.35] },   // koszyczki 2,5–5 cm, fioletowe, VI–IX, puch [B]
  look: { bark: 'herb', leafShape: { shape: 'lanceolate', lobes: { n: 7, depth: 0.55, spines: true }, veins: 7, seed: 41 }, leafAspect: 0.35, leafBend: 0.12,
    young: [0.3, 0.45, 0.22], lammas: [0.3, 0.45, 0.22], mature: [0.2, 0.33, 0.15], autumn: [0.5, 0.45, 0.25], fallen: [0.45, 0.38, 0.22], dryTint: [0.9, 0.75, 0.55] },   // pierzastoklapowane, klapy zakończone kolcem [B]
  heightRef: (t) => (t < 1 ? 0.12 : 0.12 + 1.0 / (1 + Math.exp(-((t - 1) - 0.45) / 0.03))),
};
export const GRASS = {
  ...HERB_UI, id: 'grass', name: 'Życica trwała (trawa)', nameEn: 'Perennial ryegrass', latin: 'Lolium perenne', years: 3, phen: herbPhen,
  herb: {
    life: 'perennial', cycle: { emerge: 0.15, senesce: 0.88, leafOff: 0.999, dryStem: 0.55, gone: 0.999 },   // trawa gazonowa, kępkowa [B]; pora [P]
    shoots: (y) => [8, 20, 35][Math.min(y, 2)], spread: 18, tillerDelay: 0.05, flowerShare: 0.3,          // gęsta kępa pędów [B]; liczby [P]
    stem: { nodes: 5, phyllo: 0.02, grow: 0.04, radius: 0.0012, internode: [0.005, 0.005, 0.08, 0.14, 0.22], leavesPerNode: (k) => (k < 4 ? 1 : 0), leafLen: [0.15, 0.18, 0.14, 0.08, 0], divergence: 180, straight: 8, up: 1.2 },   // źdźbło kwiatowe 30–60 cm [B]
    tiller: { nodes: 3, phyllo: 0.03, grow: 0.04, radius: 0.001, internode: 0.004, leavesPerNode: 1, leafLen: [0.12, 0.16, 0.18], divergence: 180, flower: false },   // pęd płonny, ~3 żywe liście [P]; blaszka 6–20 cm × 2–5 mm [B]
  },
  flower: { type: 'grassSpike', open: 0.42, close: 0.46, end: 0.62, size: 0.14, color: [0.45, 0.58, 0.3], capsule: [0.75, 0.68, 0.42] },   // kłos 8–22 cm, kłoski bokiem do osi, kwitnie V–VII [B]
  look: { bark: 'herb', leafShape: { shape: 'linear', veins: 0, seed: 51 }, leafAspect: 0.025, leafBend: 0.3, alphaTest: 0.3,
    young: [0.3, 0.55, 0.2], lammas: [0.3, 0.55, 0.2], mature: [0.18, 0.4, 0.12], autumn: [0.5, 0.5, 0.25], fallen: [0.6, 0.55, 0.3], dryTint: [1.1, 1.0, 0.65] },   // ciemnozielona, błyszcząca [B]
  heightRef: season(0.45, 0.38, 0.03),
};
export const SPECIES = { oak: OAK, crape: CRAPE, birch: BIRCH, willow: WILLOW, rose: ROSE, sunflower: SUNFLOWER, wheat: WHEAT, tulip: TULIP, thistle: THISTLE, grass: GRASS };
