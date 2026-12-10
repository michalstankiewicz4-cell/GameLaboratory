// Śmieciarka (Refuse truck; podwozie 6×4, zabudowa wywrotna) — dane techniczne, wspólne dla modelu (../garbage.js — kształt), skryptów (lista SCRIPTS:
// przeguby, siłowniki, sekwencja „Wywrót”) i fizyki (js/behaviors/land/tipper.js — przez kit.layout, kit.colliders,
// kit.groundPoints): wymiary i opis (info), osie, zawiasy, punkty siłowników, płyta, masy i środki mas (LAYOUT), bryły
// zderzeń (COLLIDERS), punkty oparcia podwozia o grunt (GROUND_POINTS) i źródła światła (LIGHTS). Bez geometrii i bez importów — same liczby.
// Układ: ziemia w połowie między osią przednią a środkiem tandemu; +Z przód, +X lewa strona (kierowca); 1 jednostka = 1 m.

export const info = {
  id: 'garbage', name: 'Refuse truck', role: 'Podwozie 6×4 · zabudowa tylnozasypowa z wywrotem do tyłu · skrzynia ok. 21 m³ · DMC 26 t',
  kind: 'tipper',
  length: 9.75, width: 2.55, height: 3.55, wheelbase: 3.9, wheelbase2: 1.35, trackF: 2.05, trackR: 1.83,
  maxSpeed: 85 / 3.6, accel: 0.9, turnRadius: 9.4, cargo: 9500, mass: 16500, power: 235e3,
  work: 'Wywrót',
  paints: [['Komunalna pomarańczowa', 0xe8650f], ['Zielona', 0x2e7a3c], ['Biała', 0xe8e8e4]],
  seat: { x: 0.62, y: 2.05, z: 2.6 },
  // dźwięki (js/models/shared/sound-events.js): diesel 6 cylindrów, drzwi kabiny
  sounds: { engine: { cylinders: 6, idle: 600, redline: 2300 }, 'work-open': { sound: 'hydraulic', params: { time: 1.2, pitch: 0.8, lock: 0.3 } }, 'work-close': { sound: 'hydraulic', params: { time: 1.0, pitch: 0.7, lock: 0.6 } } },
};

// ---------- układ (wspólny z zachowaniem „wywrotka”, js/behaviors/land/tipper.js) ----------
export const WR = 0.537, AX = [2.3, -1.6, -2.95], HW = 1.275;   // promień koła, osie (z), połowa szerokości kabiny
export const PIV = [0, 1.15, -4.55];                 // zawias skrzyni (koniec ramy)
export const BL = 5.9, BH = 2.3, BW = 1.25;          // skrzynia: długość od zawiasu do przodu, wysokość, połowa szerokości
export const T = 0.06;                               // grubość ścian
export const GATE = [0, BH, 0];                      // zawias klapy w układzie skrzyni (góra tyłu)
// zarys klapy w jej układzie (z do tyłu ujemne, y w dół ujemne): zasobnik z otworem zasypowym
export const GATE_PROF = [[0, 0], [-0.82, -0.06], [-1.26, -0.8], [-1.36, -1.42], [-1.5, -1.56], [-1.52, -2.32], [-0.2, -2.36], [0, -2.3]];
export const RAM_BASE = [0, 1.0, 1.58];              // siłownik wywrotu: podstawa na ramie (układ grupy)
export const RAM_TOP = [0, 1.62, BL + 0.24];         // i ucho na ścianie czołowej skrzyni (układ skrzyni)
export const LAYOUT = {
  wheelRadius: WR, axles: AX, trackF: info.trackF, trackR: info.trackR,
  // koła do zawieszenia: [x, z, oś] — tył po jednym punkcie na stronę osi (koła bliźniacze razem)
  wheels: [[info.trackF / 2, AX[0], 0], [-info.trackF / 2, AX[0], 0], [info.trackR / 2, AX[1], 1], [-info.trackR / 2, AX[1], 1], [info.trackR / 2, AX[2], 2], [-info.trackR / 2, AX[2], 2]],
  pivot: PIV, body: { length: BL, height: BH, halfWidth: BW, wall: T }, gate: { hinge: GATE, profile: GATE_PROF },
  ram: { base: RAM_BASE, top: RAM_TOP, stages: 5 },
  // płyta wypychająca (układ skrzyni): z w położeniu spoczynkowym (przy czole) i najdalej z tyłu, grubość
  ejector: { front: BL - T - 0.14, back: 0.45, thick: 0.12 }, tipMax: 50 * Math.PI / 180, gateMax: 82 * Math.PI / 180,
  // masy [kg] i środki mas: podwozie z kabiną (układ grupy), skrzynia (układ skrzyni), klapa (układ klapy)
  mass: { chassis: 9600, body: 5400, gate: 1500 }, cg: { chassis: [0, 0.95, 0.9], body: [0, 1.1, 3.0], gate: [0, -1.25, -0.75] },
};

// skrypty modelu (js/scripts/, panel Skrypty na dole): kolejność ma znaczenie — sekwencja ustawia kanały przed przegubami
export const EJL = LAYOUT.ejector.front - LAYOUT.ejector.back;
export const RAM_CLOSED = Math.hypot(RAM_TOP[1] + PIV[1] - RAM_BASE[1], RAM_TOP[2] + PIV[2] - RAM_BASE[2]) - 0.08;
export const SCRIPTS = [
  // „Wywrót” bez fizyki: klapa, skrzynia, płyta (prędkości jak siłowników), z powrotem odwrotnie
  { id: 'work', script: 'sequence', trigger: 'work', steps: [['gate', LAYOUT.gateMax, 0.35, 0.4], ['tip', LAYOUT.tipMax, 0.07, 0.09], ['eject', 1, 0.15 / EJL, 0.25 / EJL]] },
  { id: 'chassis', script: 'chassis', body: 'nadwozie', wheelbase: AX[0] - (AX[1] + AX[2]) / 2, track: info.trackF, steerMax: 0.6 },
  { id: 'tip', script: 'hinge', part: 'skrzynia', axis: 'x', sign: -1, channel: 'tip', min: 0, max: LAYOUT.tipMax },
  { id: 'gate', script: 'hinge', part: 'klapa', axis: 'x', sign: 1, channel: 'gate', min: 0, max: LAYOUT.gateMax },
  { id: 'eject', script: 'slide', part: 'płyta wypychająca', axis: 'z', from: LAYOUT.ejector.front, to: LAYOUT.ejector.back, channel: 'eject' },
  { id: 'tip-ram', script: 'piston', strut: 'tipping ram', from: ['nadwozie', RAM_BASE], to: ['skrzynia', RAM_TOP], closed: RAM_CLOSED },
  { id: 'gate-ram-l', script: 'piston', strut: 'tailgate ram L', from: ['skrzynia', [BW + 0.09, BH - 0.35, 0.55]], to: ['klapa', [BW + 0.09, -0.85, -0.55]], closed: 0.62 },
  { id: 'gate-ram-r', script: 'piston', strut: 'tailgate ram R', from: ['skrzynia', [-(BW + 0.09), BH - 0.35, 0.55]], to: ['klapa', [-(BW + 0.09), -0.85, -0.55]], closed: 0.62 },
  { id: 'eject-ram', script: 'piston', strut: 'ejector ram', from: ['skrzynia', [0, 1.1, BL - T - 0.02]], to: ['płyta wypychająca', [0, 1.1, 0.14]], closed: 0.75 },
  { id: 'lamps', script: 'lamps', head: 'headlamp', tail: 'tail', reverse: 'reverse', beam: 'headlight beam', work: 'work light' },
  { id: 'beacons', script: 'beacon', material: 'beacon', when: ['busy', 'reversing'] },
  // hydraulika przy „Wywrocie” (dźwięki work-open / work-close w info.sounds): z kanału work i położenia skrzyni
  { id: 'work-sound', script: 'sound-motion', name: 'work', part: 'skrzynia', trigger: 'work', value: 'tip', max: LAYOUT.tipMax },
];

// bryły zderzeń (świat przedmiotów, land/items.js): każda w układzie swojej części — jedzie z nią przy wywrocie i skręcie
export const FL = 0.07 + T, TH = 0.08;   // wierzch podłogi skrzyni; grubość bryły ściany (ściana modelu ma 6 cm — bryła grubsza, żeby nic nie przeszło)
export const COLLIDERS = [
  // skrzynia (układ skrzyni: zawias w początku, z do przodu): podłoga, burty, dach, ściana czołowa
  { name: 'body floor', part: 'skrzynia', kind: 'box', at: [0, FL - TH, BL / 2], half: [BW, TH, BL / 2] },
  { name: 'body side L', part: 'skrzynia', kind: 'box', at: [BW - T + TH, BH / 2, BL / 2], half: [TH, BH / 2, BL / 2] },
  { name: 'body side R', part: 'skrzynia', kind: 'box', at: [-(BW - T + TH), BH / 2, BL / 2], half: [TH, BH / 2, BL / 2] },
  { name: 'body roof', part: 'skrzynia', kind: 'box', at: [0, BH - T + TH, BL / 2], half: [BW, TH, BL / 2] },
  { name: 'body front wall', part: 'skrzynia', kind: 'box', at: [0, BH / 2, BL - T + TH], half: [BW, BH / 2, TH] },
  // klapa (układ klapy: zawias u góry tyłu skrzyni) według zarysu GATE_PROF: górna część i zasobnik
  { name: 'tailgate upper', part: 'klapa', kind: 'box', at: [0, -0.74, -0.62], half: [BW + 0.02, 0.71, 0.62] },
  { name: 'tailgate hopper', part: 'klapa', kind: 'box', at: [0, -1.9, -0.76], half: [BW + 0.02, 0.46, 0.76] },
  // płyta wypychająca (układ płyty: tarcza w z = 0, żebra za nią)
  { name: 'ejector plate', part: 'płyta wypychająca', kind: 'box', at: [0, (FL + BH - T) / 2, 0.05], half: [BW - T - 0.03, (BH - T - FL) / 2 - 0.02, 0.1] },
  // podwozie: kabina, dwie podłużnice (do zawiasu), zbiornik paliwa, skrzynka akumulatorów z butlami, belka przeciwwjazdowa
  { name: 'cab', part: 'nadwozie', kind: 'box', at: [0, 2.0, 2.8], half: [1.28, 1.1, 1.04] },
  { name: 'frame rail L', part: 'nadwozie', kind: 'box', at: [0.43, 0.93, -0.6], half: [0.04, 0.15, 4.15] },
  { name: 'frame rail R', part: 'nadwozie', kind: 'box', at: [-0.43, 0.93, -0.6], half: [0.04, 0.15, 4.15] },
  { name: 'fuel tank', part: 'nadwozie', kind: 'box', at: [0.86, 0.72, 1.05], half: [0.3, 0.3, 0.8] },
  { name: 'battery box', part: 'nadwozie', kind: 'box', at: [-0.86, 0.66, 1.0], half: [0.28, 0.24, 0.95] },
  { name: 'rear underrun bar', part: 'nadwozie', kind: 'box', at: [0, 0.55, -5.1], half: [1.18, 0.07, 0.06] },
  // koła (układ koła: oś w początku; skręca z kołem): przednie pojedyncze, tylne bliźniacze
  { name: 'front wheel', part: 'koło', where: { steer: true }, kind: 'box', at: [0, 0, 0], half: [0.2, WR * 0.92, WR * 0.92] },
  { name: 'rear twin wheel', part: 'koło', where: { steer: false }, kind: 'box', at: [0, 0, 0], half: [0.32, WR * 0.92, WR * 0.92] },
];
// punkty oparcia podwozia o grunt (układ nadwozia: y nad gruntem w spoczynku) — gdy koła zjadą z krawędzi skarpy,
// pojazd opiera się nimi o grunt (twardy kontakt tylko w dół, js/behaviors/land/tipper.js)
// źródła światła (wspólny moduł świateł RoadKit, js/models/road/lights.js): snop reflektorów i lampa robocza nad zasobnikiem
export const LIGHTS = [
  { kind: 'beam', part: 'nadwozie', at: [0, 1.0, 3.85], aim: [0, 0, 25] },
  { kind: 'work', part: 'nadwozie', at: [0, 2.2, -5.0] },
];
export const GROUND_POINTS = [
  { name: 'front underside L', part: 'nadwozie', at: [0.5, 0.45, 3.5] },
  { name: 'front underside R', part: 'nadwozie', at: [-0.5, 0.45, 3.5] },
  { name: 'rear underrun bar L', part: 'nadwozie', at: [0.5, 0.45, -5.2] },
  { name: 'rear underrun bar R', part: 'nadwozie', at: [-0.5, 0.45, -5.2] },
  { name: 'side guard L', part: 'nadwozie', at: [1.1, 0.45, 0.4] },
  { name: 'side guard R', part: 'nadwozie', at: [-1.1, 0.45, 0.4] },
];
