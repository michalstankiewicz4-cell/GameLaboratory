// Śmieciarka z zabudową wywrotną 6×4 — podwozie trzyosiowe (oś przednia skrętna, tandem napędowy), kabina dzienna nad
// osią, zabudowa tylnozasypowa ze skrzynią podnoszoną teleskopowym siłownikiem przednim (wywrót do tyłu, na zawiasie
// na końcu ramy) i klapą tylną (zasobnik z otworem zasypowym, podnoszona dwoma siłownikami). Bez znaków towarowych.
// Wymiary (1 jednostka = 1 m): długość 9,75, szerokość 2,55, wysokość 3,55 (z kogutami), rozstaw osi 3,9 + 1,35,
// zwis przedni 1,48, tylny 3,05, opony 385/65 R22.5 (przód) i 315/80 R22.5 (tył, bliźniacze), masa własna 16,5 t,
// ładowność ok. 9,5 t (DMC 26 t), silnik 6-cylindrowy ok. 235 kW. Skrzynia ok. 21 m³ (wnętrze 5,75 × 2,3 × 2,1 m),
// wywrót do 50°, płyta wypychająca (przesuw 5,3 m). Notatki: docs/models/road/garbage.md.
// Początek grupy: ziemia w połowie między osią przednią a środkiem tandemu; +Z przód, +X lewa strona (kierowca).
// Części do ruchu: 'skrzynia' (zawias), w niej 'klapa' (zawias) i 'płyta wypychająca' (przesuw — dopycha resztę ładunku);
// ruch, siłowniki, koła z resorami, lampy i koguty robią skrypty (js/scripts/, lista SCRIPTS niżej; kanały kit.scripts:
// tip, gate, eject, speed, steer, lights, brake, busy, work) — model to kształt, części i dane. Bryły zderzeń (lista
// COLLIDERS niżej, format js/models/shared/colliders.js) i punkty oparcia podwozia o grunt (GROUND_POINTS) są danymi modelu: czyta je fizyka (js/behaviors/land/tipper.js),
// pokazuje Transformator (labs/transform.html).
import * as THREE from '../../../../vendor/three/three.module.js';
import { roundBox, sideExtrude, wheel, capFan } from '../geom.js';
import { roadMaterials, sidewallMap, textMap, noiseMap, decal, grilleMap } from '../materials.js';
import { attachScripts } from '../../../scripts/runtime.js';
import { soundChannel, withSound } from '../../shared/sound-events.js';

export const info = {
  id: 'garbage', name: 'Tipping refuse truck 6×4', role: 'Zabudowa tylnozasypowa z wywrotem do tyłu · skrzynia ok. 21 m³ · DMC 26 t',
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
const WR = 0.537, AX = [2.3, -1.6, -2.95], HW = 1.275;
const PIV = [0, 1.15, -4.55];                 // zawias skrzyni (koniec ramy)
const BL = 5.9, BH = 2.3, BW = 1.25;          // skrzynia: długość od zawiasu do przodu, wysokość, połowa szerokości
const T = 0.06;                               // grubość ścian
const GATE = [0, BH, 0];                      // zawias klapy w układzie skrzyni (góra tyłu)
// zarys klapy w jej układzie (z do tyłu ujemne, y w dół ujemne): zasobnik z otworem zasypowym
const GATE_PROF = [[0, 0], [-0.82, -0.06], [-1.26, -0.8], [-1.36, -1.42], [-1.5, -1.56], [-1.52, -2.32], [-0.2, -2.36], [0, -2.3]];
const RAM_BASE = [0, 1.0, 1.58];              // siłownik wywrotu: podstawa na ramie (układ grupy)
const RAM_TOP = [0, 1.62, BL + 0.24];         // i ucho na ścianie czołowej skrzyni (układ skrzyni)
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
const EJL = LAYOUT.ejector.front - LAYOUT.ejector.back;
const RAM_CLOSED = Math.hypot(RAM_TOP[1] + PIV[1] - RAM_BASE[1], RAM_TOP[2] + PIV[2] - RAM_BASE[2]) - 0.08;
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
];

// bryły zderzeń (świat przedmiotów, land/items.js): każda w układzie swojej części — jedzie z nią przy wywrocie i skręcie
const FL = 0.07 + T, TH = 0.08;   // wierzch podłogi skrzyni; grubość bryły ściany (ściana modelu ma 6 cm — bryła grubsza, żeby nic nie przeszło)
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
export const GROUND_POINTS = [
  { name: 'front underside L', part: 'nadwozie', at: [0.5, 0.45, 3.5] },
  { name: 'front underside R', part: 'nadwozie', at: [-0.5, 0.45, 3.5] },
  { name: 'rear underrun bar L', part: 'nadwozie', at: [0.5, 0.45, -5.2] },
  { name: 'rear underrun bar R', part: 'nadwozie', at: [-0.5, 0.45, -5.2] },
  { name: 'side guard L', part: 'nadwozie', at: [1.1, 0.45, 0.4] },
  { name: 'side guard R', part: 'nadwozie', at: [-1.1, 0.45, 0.4] },
];

export function build({ paint = info.paints[0][1] } = {}) {
  const M = roadMaterials(paint);
  M.steel.side = THREE.DoubleSide;
  M.sidewall = new THREE.MeshStandardMaterial({ map: sidewallMap('315/80 R22.5  156/150L'), roughness: 0.85 });
  const bodyPaint = new THREE.MeshPhysicalMaterial({ color: paint, roughness: 0.42, metalness: 0.08, clearcoat: 0.5, clearcoatRoughness: 0.2, bumpMap: noiseMap(17, 512, 30), bumpScale: 0.15 });
  const cabPaint = new THREE.MeshPhysicalMaterial({ color: 0xe9e8e3, roughness: 0.35, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  const liner = new THREE.MeshStandardMaterial({ color: 0x4d4a45, roughness: 0.75, metalness: 0.55, side: THREE.BackSide, bumpMap: noiseMap(23, 512, 50), bumpScale: 0.4 });
  const frameM = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.6, metalness: 0.35 });
  const chromeRod = new THREE.MeshStandardMaterial({ color: 0xd7dade, roughness: 0.15, metalness: 1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0b1116, roughness: 0.04, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2 });
  const stripe = new THREE.MeshStandardMaterial({ map: stripeMap(), roughness: 0.4, metalness: 0.1 });
  const beaconM = new THREE.MeshStandardMaterial({ color: 0xffa21a, roughness: 0.2, metalness: 0, transparent: true, opacity: 0.85, emissive: 0xff8a00, emissiveIntensity: 0.1 });
  const mouth = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.9, metalness: 0.2 });
  const group = new THREE.Group(); group.name = 'Śmieciarka wywrotna';
  const sprung = new THREE.Group(); sprung.name = 'nadwozie'; sprung.userData.part = true; group.add(sprung);
  const add = (parent, geo, mat, name, opts = {}) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = opts.shadow !== false; m.receiveShadow = true; parent.add(m); return m; };
  const box = (parent, w, h, d, mat, name, x, y, z, r = 0.02) => { const m = add(parent, roundBox(w, h, d, r, Math.min(r, 0.01), 2), mat, name); m.position.set(x, y, z); return m; };
  const cyl = (parent, r0, r1, len, mat, name, seg = 16) => add(parent, new THREE.CylinderGeometry(r0, r1, len, seg), mat, name);

  // ---------- rama: dwie podłużnice, poprzeczki, zderzak przedni, belka przeciwwjazdowa, osłony boczne ----------
  for (const sx of [1, -1]) {
    box(sprung, 0.08, 0.3, 8.3, frameM, 'frame rail', sx * 0.43, 0.93, -0.6, 0.01);   // kończy się przy zawiasie skrzyni
    box(sprung, 0.12, 0.12, 6.0, frameM, 'subframe rail', sx * 0.45, 1.12, -1.55, 0.01);
    // osłona boczna między osiami (dwie listwy na wspornikach)
    for (const y of [0.52, 0.78]) box(sprung, 0.03, 0.09, 2.1, M.satin, 'side guard rail', sx * 1.2, y, 0.42, 0.01);
    for (const z of [1.3, -0.45]) box(sprung, 0.7, 0.06, 0.06, frameM, 'side guard bracket', sx * 0.86, 0.66, z, 0.01);
  }
  for (const z of [3.2, 1.9, 0.4, -1.1, -2.3, -3.6, -4.68]) box(sprung, 0.8, 0.22, 0.1, frameM, 'cross member', 0, 0.9, z, 0.01);
  box(sprung, 2.48, 0.38, 0.22, M.black, 'front bumper', 0, 0.55, 3.66, 0.06);
  box(sprung, 2.2, 0.12, 0.1, M.black, 'front underrun bar', 0, 0.36, 3.5, 0.02);
  box(sprung, 2.35, 0.14, 0.12, frameM, 'rear underrun bar', 0, 0.55, -5.1, 0.02);
  // wsporniki belki: od końca podłużnic (z −4,75, y 0,85) skośnie w dół do belki (z −5,1, y 0,55)
  for (const sx of [1, -1]) { const su = box(sprung, 0.1, 0.5, 0.1, frameM, 'underrun bar strut', sx * 0.43, 0.7, -4.925, 0.01); su.rotation.x = Math.atan2(0.35, 0.3); }
  // zbiornik paliwa (lewa strona), zbiorniki powietrza i skrzynka akumulatorów (prawa), tłumik
  const tank = cyl(sprung, 0.3, 0.3, 1.1, M.satin, 'fuel tank', 24); tank.rotation.x = Math.PI / 2; tank.position.set(0.86, 0.72, 0.95);
  for (const z of [0.6, 1.3]) box(sprung, 0.42, 0.04, 0.06, frameM, 'tank strap', 0.86, 1.02, z, 0.01);
  for (const z of [0.3, 1.05]) { const a = cyl(sprung, 0.13, 0.13, 0.62, M.steel, 'air tank', 16); a.rotation.x = Math.PI / 2; a.position.set(-0.78, 0.68, z); box(sprung, 0.22, 0.05, 0.08, frameM, 'tank bracket', -0.57, 0.76, z, 0.01); }
  box(sprung, 0.5, 0.42, 0.72, M.black, 'battery box', -0.86, 0.62, 1.6, 0.03);
  const muff = cyl(sprung, 0.17, 0.17, 0.7, M.steel, 'silencer', 18); muff.rotation.x = Math.PI / 2; muff.position.set(-0.62, 0.6, 2.05);
  // osie: belka przednia, mosty tandemu z obudowami przekładni
  box(sprung, 1.8, 0.14, 0.14, frameM, 'front axle beam', 0, WR, AX[0], 0.02);
  for (const z of [AX[1], AX[2]]) {
    box(sprung, 1.55, 0.2, 0.2, frameM, 'drive axle housing', 0, WR, z, 0.04);
    const diff = add(sprung, new THREE.SphereGeometry(0.26, 18, 12), frameM, 'differential'); diff.position.set(0, WR, z); diff.scale.set(1, 1, 0.8);
    for (const sx of [1, -1]) box(sprung, 0.12, 0.1, 1.25, M.steel, 'leaf spring', sx * 0.5, WR + 0.22, z, 0.02);
  }
  for (const sx of [1, -1]) box(sprung, 0.1, 0.12, 1.4, M.steel, 'front leaf spring', sx * 0.52, WR + 0.24, AX[0], 0.02);
  const prop = cyl(sprung, 0.05, 0.05, 3.2, M.steel, 'propeller shaft', 10); prop.rotation.x = Math.PI / 2; prop.position.set(0, 0.72, 0.1);

  // ---------- kabina dzienna nad osią ----------
  const ZC0 = 3.78, ZC1 = 1.76, YC0 = 0.95, YR = 3.05;
  const cab = new THREE.Group(); cab.name = 'kabina'; sprung.add(cab);
  const cabProf = [[ZC0 - 0.02, YC0], [ZC0, 1.8], [ZC0 - 0.1, 2.82], [ZC0 - 0.3, YR - 0.02], [ZC1 + 0.12, YR], [ZC1, YR - 0.12], [ZC1, YC0 + 0.2], [ZC1 + 0.25, YC0]];
  add(cab, sideExtrude(cabProf, -HW, HW, 0.06), cabPaint, 'cab shell');
  // szyba przednia, okna boczne i drzwi (lewa: kierowca, prawa: pasażer), szyby wąskie za drzwiami
  const ws = add(cab, new THREE.PlaneGeometry(2.3, 0.95), glass, 'windscreen', { shadow: false }); ws.position.set(0, 2.3, ZC0 + 0.025); ws.rotation.x = -0.088;   // fazka kabiny (0,06) wysuwa przód
  box(cab, 2.42, 0.06, 0.05, M.black, 'windscreen seal', 0, 1.8, ZC0 + 0.065, 0.01);
  for (const sx of [1, -1]) {
    const sw = add(cab, new THREE.PlaneGeometry(1.0, 0.78), glass, 'side window', { shadow: false }); sw.rotation.y = sx * Math.PI / 2; sw.position.set(sx * (HW + 0.008), 2.32, 2.95);
    const sw2 = add(cab, new THREE.PlaneGeometry(0.42, 0.7), glass, 'rear side window', { shadow: false }); sw2.rotation.y = sx * Math.PI / 2; sw2.position.set(sx * (HW + 0.008), 2.36, 2.08);
    box(cab, 0.02, 1.95, 0.02, M.black, 'door gap', sx * (HW + 0.004), 1.95, 3.5, 0.004);
    box(cab, 0.02, 1.95, 0.02, M.black, 'door gap', sx * (HW + 0.004), 1.95, 2.35, 0.004);
    box(cab, 0.03, 0.04, 0.22, M.chrome, 'door handle', sx * (HW + 0.01), 1.7, 2.55, 0.01);
    // stopnie wejściowe (dwa) pod drzwiami, poręcz
    for (const [y, dz] of [[0.48, 0], [0.85, 0.02]]) box(sprung, 0.32, 0.04, 0.55, M.satin, 'cab step', sx * (HW - 0.12), y, 3.0 + dz, 0.01);
    const grab = cyl(cab, 0.018, 0.018, 0.9, M.satin, 'grab handle', 8); grab.position.set(sx * (HW + 0.03), 1.75, 3.62);
    // lusterka: główne, szerokokątne i rampowe na wysięgniku
    const arm = new THREE.CatmullRomCurve3([new THREE.Vector3(sx * HW, 2.55, 3.55), new THREE.Vector3(sx * (HW + 0.22), 2.6, 3.5), new THREE.Vector3(sx * (HW + 0.3), 2.5, 3.42)]);
    add(cab, new THREE.TubeGeometry(arm, 12, 0.02, 8, false), M.black, 'mirror arm');
    const mh = box(cab, 0.24, 0.42, 0.09, M.black, 'mirror housing', sx * (HW + 0.32), 2.25, 3.4, 0.03);
    const mg = add(mh, new THREE.PlaneGeometry(0.2, 0.37), M.chrome, 'mirror glass'); mg.position.z = -0.053; mg.rotation.y = Math.PI;
    const mh2 = box(cab, 0.2, 0.2, 0.08, M.black, 'wide-angle mirror', sx * (HW + 0.32), 1.95, 3.4, 0.03); void mh2;
  }
  // przód: atrapa, reflektory, kierunkowskazy, wycieraczki, osłona przeciwsłoneczna, koguty na dachu
  const gr = add(cab, new THREE.PlaneGeometry(1.5, 0.62), decal(new THREE.MeshStandardMaterial({ map: grilleMap(), roughness: 0.55, metalness: 0.3 })), 'grille'); gr.position.set(0, 1.35, ZC0 + 0.065);
  for (const sx of [1, -1]) {
    const hl = box(cab, 0.42, 0.2, 0.05, M.black, 'headlamp cluster', sx * 0.9, 1.0, ZC0 + 0.07, 0.03);
    box(hl, 0.24, 0.13, 0.02, M.headlamp, 'headlamp', -sx * 0.05, 0, 0.025, 0.02);
    box(hl, 0.1, 0.13, 0.02, M.amber, 'front indicator', sx * 0.15, 0, 0.025, 0.015);
    const wp = box(cab, 0.95, 0.02, 0.02, M.black, 'wiper', sx * 0.55, 1.86, ZC0 + 0.075, 0.006); wp.rotation.z = sx * 0.12;
  }
  box(cab, 2.44, 0.1, 0.25, cabPaint, 'sun visor', 0, YR - 0.15, ZC0 - 0.2, 0.03);
  const beacons = [];
  for (const [x, z, parent, y] of [[0.75, 2.2, cab, YR], [-0.75, 2.2, cab, YR]]) {
    const b = cyl(parent, 0.085, 0.09, 0.16, beaconM, 'warning beacon', 18); b.position.set(x, y + 0.18, z); beacons.push(b);   // nad fazką dachu (0,06)
    cyl(parent, 0.1, 0.1, 0.04, M.black, 'beacon base', 18).position.set(x, y + 0.08, z);
  }
  box(cab, 1.2, 0.05, 0.6, M.black, 'roof hatch', 0, YR + 0.075, 2.7, 0.02);
  // tablica rejestracyjna, pas odblaskowy
  const plate = add(cab, new THREE.PlaneGeometry(0.52, 0.12), decal(new THREE.MeshStandardMaterial({ map: textMap(['WX 26 MPO'], { w: 512, h: 120, bg: '#f2f2ee', fg: '#111', font: 'bold 80px sans-serif' }), roughness: 0.4 })), 'number plate'); plate.position.set(0, 0.57, 3.775);

  // ---------- skrzynia (obrót wokół zawiasu PIV) ----------
  const body = new THREE.Group(); body.name = 'skrzynia'; body.userData.part = true; body.position.set(...PIV); sprung.add(body);
  // przekrój: prostokąt z zaokrągleniem u góry, lekko wypukłe boki; pierścień punktów (x, y) w układzie skrzyni
  const ring = (inset) => {
    const pts = [], w = BW - inset, h0 = 0.07 + inset, h1 = BH - inset, r = 0.32 - inset * 0.5;
    const side = (y) => w + 0.03 * Math.sin(Math.PI * (y - h0) / Math.max(0.1, h1 - r - h0));   // wybrzuszenie boku
    pts.push([-w + 0.03, h0], [w - 0.03, h0]);
    for (let k = 0; k <= 6; k++) { const y = h0 + 0.03 + (h1 - r - h0 - 0.03) * k / 6; pts.push([side(y), y]); }
    for (let k = 1; k <= 8; k++) { const a = (k / 8) * Math.PI / 2; pts.push([w - r + r * Math.cos(a), h1 - r + r * Math.sin(a)]); }
    for (let k = 0; k <= 8; k++) { const a = Math.PI / 2 + (k / 8) * Math.PI / 2; pts.push([-w + r + r * Math.cos(a), h1 - r + r * Math.sin(a)]); }
    for (let k = 6; k >= 0; k--) { const y = h0 + 0.03 + (h1 - r - h0 - 0.03) * k / 6; pts.push([-side(y), y]); }
    return pts;
  };
  const tube = (pts, z0, z1, mat, name) => {
    const n = pts.length, pos = [], idx = [], uv = [];
    let per = 0; const acc = [0]; for (let i = 1; i <= n; i++) { const a = pts[i - 1], b = pts[i % n]; per += Math.hypot(b[0] - a[0], b[1] - a[1]); acc.push(per); }
    for (const z of [z0, z1]) for (let i = 0; i <= n; i++) { const p = pts[i % n]; pos.push(p[0], p[1], z); uv.push(acc[i] / 2, z / 2); }
    for (let i = 0; i < n; i++) { const a = i, b = i + 1, c = n + 1 + i + 1, d = n + 1 + i; idx.push(a, c, d, a, b, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return add(body, g, mat, name);
  };
  const outer = ring(0), inner = ring(T);
  tube(outer, 0, BL, bodyPaint, 'body shell');
  tube(inner, 0.02, BL - T, liner, 'body lining');
  // ściana czołowa (zewnątrz i wewnątrz) i obramowanie tyłu (pierścień między poszyciem a wyłożeniem)
  add(body, capFan(outer.map(([x, y]) => new THREE.Vector3(x, y, BL)), new THREE.Vector3(0, 0, 1)), bodyPaint, 'front wall');
  const fi = add(body, capFan(inner.map(([x, y]) => new THREE.Vector3(x, y, BL - T)), new THREE.Vector3(0, 0, -1)), liner.clone(), 'front wall lining'); fi.material.side = THREE.FrontSide;
  const rim = new THREE.Shape(outer.map(([x, y]) => new THREE.Vector2(x, y))); rim.holes.push(new THREE.Path(inner.slice().reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  const rimG = new THREE.ShapeGeometry(rim); rimG.rotateY(Math.PI); add(body, rimG, M.satin, 'rear frame');
  // podłoga z blachy trudnościeralnej, żebra boczne, listwa dolna, pas ostrzegawczy na tyle, pręty górne
  box(body, 2 * (BW - T) - 0.02, 0.03, BL - T - 0.04, liner.clone(), 'floor plate', 0, 0.07 + T + 0.03, (BL - T) / 2, 0.005).material.side = THREE.FrontSide;
  for (const sx of [1, -1]) {
    for (let z = 0.45; z < BL - 0.2; z += 0.92) box(body, 0.05, BH - 0.5, 0.09, bodyPaint, 'body rib', sx * (BW + 0.035), 0.07 + (BH - 0.45) / 2, z, 0.015);
    box(body, 0.07, 0.14, BL, frameM, 'body sill', sx * (BW - 0.01), 0.07, BL / 2, 0.015);
    box(body, 0.06, 0.06, BL - 0.3, bodyPaint, 'top rail', sx * (BW - 0.2), BH + 0.01, BL / 2, 0.02);
    const st = add(body, new THREE.PlaneGeometry(BL - 0.6, 0.12), decal(stripe), 'warning stripe', { shadow: false }); st.rotation.y = sx * Math.PI / 2; st.position.set(sx * (BW + 0.062), 0.42, BL / 2);
  }
  // pomost zawiasu i ucho siłownika na czole
  for (const sx of [1, -1]) { const h = cyl(body, 0.08, 0.08, 0.16, M.steel, 'body hinge', 16); h.rotation.z = Math.PI / 2; h.position.set(sx * 0.45, 0, 0); box(sprung, 0.12, 0.2, 0.25, frameM, 'hinge bracket', sx * 0.45, PIV[1] - 0.1, PIV[2], 0.01); }
  box(body, 0.5, 0.5, 0.24, frameM, 'ram bracket', 0, RAM_TOP[1], BL + 0.12, 0.03);
  box(body, 0.4, 0.06, 0.6, frameM, 'body rest pad', 0, 0.07 - 0.03, BL - 0.4, 0.01);
  // płyta wypychająca: tarcza w kształcie wnętrza (mniejsza o luz), żebra z tyłu, ślizgi na podłodze, siłownik od czoła
  const ej = new THREE.Group(); ej.name = 'płyta wypychająca'; ej.userData.part = true; body.add(ej);
  const ejRing = ring(T + 0.03), ejShape = new THREE.Shape(ejRing.map(([x, y]) => new THREE.Vector2(x, y)));
  const ejG = new THREE.ExtrudeGeometry(ejShape, { depth: 0.08, bevelEnabled: false }); ejG.translate(0, 0, -0.04);
  add(ej, ejG, new THREE.MeshStandardMaterial({ color: 0x8a8d90, roughness: 0.55, metalness: 0.7, bumpMap: noiseMap(29, 256, 40), bumpScale: 0.3 }), 'ejector plate');
  for (const x of [-0.7, 0, 0.7]) box(ej, 0.1, BH - 0.45, 0.1, frameM, 'ejector rib', x, 0.27 + (BH - 0.45) / 2, 0.08, 0.01);
  box(ej, 2 * (BW - T) - 0.1, 0.1, 0.1, frameM, 'ejector cross rib', 0, 1.1, 0.08, 0.01);
  for (const sx of [1, -1]) box(ej, 0.3, 0.06, 0.5, M.steel, 'ejector slide shoe', sx * 0.8, 0.07 + T + 0.068, 0.15, 0.01);

  // ---------- klapa tylna (zasobnik) ----------
  const gate = new THREE.Group(); gate.name = 'klapa'; gate.userData.part = true; gate.position.set(...GATE); body.add(gate);
  add(gate, sideExtrude(GATE_PROF, -HW, HW, 0.04), bodyPaint, 'tailgate shell');
  // otwór zasypowy (ciemne wnętrze zasobnika) z progiem, grzebień wywrotnicy pojemników, koguty, lampy, stopnie
  const mo = add(gate, new THREE.PlaneGeometry(2.1, 0.62), mouth, 'loading mouth', { shadow: false }); mo.position.set(0, -1.86, -1.572); mo.rotation.y = Math.PI;   // przed fazką klapy (0,04)
  box(gate, 2.2, 0.08, 0.14, M.satin, 'loading sill', 0, -2.26, -1.5, 0.02);
  const comb = new THREE.Group(); comb.name = 'bin lifter'; gate.add(comb);
  for (const sx of [1, -1]) { box(comb, 0.8, 0.5, 0.06, frameM, 'lifter comb', sx * 0.48, -2.0, -1.6, 0.01); box(comb, 0.06, 0.6, 0.12, M.steel, 'lifter arm', sx * 0.98, -1.95, -1.58, 0.01); }
  for (const sx of [1, -1]) { const gs = add(gate, new THREE.PlaneGeometry(0.16, 0.72), decal(stripe), 'rear warning stripe', { shadow: false }); gs.position.set(sx * 1.16, -1.9, -1.572); gs.rotation.y = Math.PI; }   // pionowe pasy po bokach otworu zasypowego
  for (const sx of [1, -1]) {
    const b = cyl(gate, 0.07, 0.075, 0.14, beaconM, 'warning beacon', 16); b.position.set(sx * 0.95, 0.04, -0.6); beacons.push(b);
    box(gate, 0.4, 0.06, 0.32, M.satin, 'rear step', sx * 0.8, -2.42, -1.42, 0.01);
    const h = cyl(gate, 0.018, 0.018, 1.1, M.satin, 'crew handle', 8); h.position.set(sx * 1.16, -1.25, -1.36);
    const gh = cyl(gate, 0.08, 0.08, 0.14, M.steel, 'tailgate hinge', 14); gh.rotation.z = Math.PI / 2; gh.position.set(sx * 0.85, 0, 0);
  }
  // lampy tylne na belce pod klapą (zostają z ramą), tablica
  const tails = [];
  for (const sx of [1, -1]) {
    const tl = box(sprung, 0.42, 0.14, 0.06, M.black, 'tail lamp cluster', sx * 0.82, 0.71, -5.12, 0.02);
    tails.push(box(tl, 0.14, 0.1, 0.02, M.tail, 'tail lamp', 0, 0, -0.03, 0.01));
    box(tl, 0.1, 0.1, 0.02, M.amber, 'rear indicator', sx * 0.13, 0, -0.03, 0.01);
    box(tl, 0.1, 0.1, 0.02, M.reverse, 'reversing lamp', -sx * 0.13, 0, -0.03, 0.01);
  }
  const rp = add(sprung, new THREE.PlaneGeometry(0.52, 0.12), new THREE.MeshStandardMaterial({ map: textMap(['WX 26 MPO'], { w: 512, h: 120, bg: '#f2f2ee', fg: '#111', font: 'bold 80px sans-serif' }), roughness: 0.4 }), 'rear number plate'); rp.position.set(0, 0.55, -5.168); rp.rotation.y = Math.PI;

  // ---------- siłowniki: wywrotu (teleskopowy, 5 stopni), klapy (dwa, dwustopniowe), płyty (4 stopnie) ----------
  // grupa siłownika i jej stopnie (od cylindra do tłoczyska); ustawia je skrypt „siłownik” (js/scripts/piston.js)
  const strut = (parent, stages, r0, name) => {
    const g = new THREE.Group(); g.name = name; parent.add(g);
    const parts = []; for (let k = 0; k < stages; k++) { const r = r0 * (1 - k * 0.13), m = cyl(g, r, r, 1, k ? chromeRod : frameM, k ? 'ram stage' : 'ram barrel', 18); parts.push(m); }
    const eye = cyl(g, r0 * 1.1, r0 * 1.1, r0 * 2.6, M.steel, 'ram eye', 12); eye.rotation.z = Math.PI / 2;
    g.userData.stages = parts; return g;
  };
  strut(sprung, 5, 0.1, 'tipping ram');
  strut(body, 4, 0.075, 'ejector ram');
  strut(body, 2, 0.055, 'tailgate ram L'); strut(body, 2, 0.055, 'tailgate ram R');

  // ---------- koła ----------
  const wheels = [];
  const mkWheel = (x, z, dual, steer) => {
    const g = new THREE.Group(); g.name = 'koło'; g.userData.part = true; g.userData.steer = steer; g.position.set(x, WR, z); group.add(g);
    const spin = new THREE.Group(); g.add(spin);
    const offs = dual ? [Math.sign(x) * 0.16, -Math.sign(x) * 0.16] : [0];
    for (const o of offs) { const w = wheel(M, { R: WR, W: dual ? 0.315 : 0.385, rim: 0.29, side: Math.sign(x), hub: 'none' }); w.group.position.x = o; spin.add(w.group); }
    const hub = cyl(spin, 0.14, 0.16, 0.12, M.steel, 'hub', 20); hub.rotation.z = Math.PI / 2; hub.position.x = Math.sign(x) * (dual ? 0.33 : 0.2);
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, n = cyl(spin, 0.015, 0.015, 0.045, M.chrome, 'wheel nut', 6); n.rotation.z = Math.PI / 2; n.position.set(Math.sign(x) * (dual ? 0.36 : 0.23), Math.sin(a) * 0.17, Math.cos(a) * 0.17); }
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const W = { group: g, spin, R: WR, x, z, steer }; wheels.push(W); return W;
  };
  for (const sx of [1, -1]) { mkWheel(sx * info.trackF / 2, AX[0], false, true); mkWheel(sx * info.trackR / 2, AX[1], true, false); mkWheel(sx * info.trackR / 2, AX[2], true, false); }
  // błotniki: przednie nadkola (czarne), tylne płaskie nad tandemem
  for (const sx of [1, -1]) {
    const fa = add(sprung, new THREE.CylinderGeometry(WR + 0.1, WR + 0.1, 0.42, 24, 1, true, -Math.PI / 2 - 0.15, Math.PI + 0.3), M.plastic.clone(), 'front wheel arch'); fa.material.side = THREE.DoubleSide; fa.rotation.z = Math.PI / 2; fa.position.set(sx * (info.trackF / 2), WR, AX[0]);
    box(sprung, 0.62, 0.03, 2.25, M.plastic, 'rear mudguard', sx * (info.trackR / 2), 2 * WR + 0.14, (AX[1] + AX[2]) / 2, 0.01);
    box(sprung, 0.6, 0.35, 0.02, M.rubber, 'mud flap', sx * (info.trackR / 2), WR + 0.25, AX[2] - 0.7, 0.005);
  }

  // ---------- światła ----------
  const spot = new THREE.SpotLight(0xfff1d6, 0, 70, 0.55, 0.5, 1.5); spot.position.set(0, 1.0, 3.85); spot.target.position.set(0, 0, 25); spot.name = 'headlight beam'; sprung.add(spot, spot.target);
  const work = new THREE.PointLight(0xfff4e0, 0, 12, 1.5); work.position.set(0, 2.2, -5.0); work.name = 'work light'; sprung.add(work);

  // ---------- skrypty (js/scripts/): animacje, światła, sekwencja — dane w SCRIPTS niżej ----------
  M.beacon = beaconM;
  const S = attachScripts(group, SCRIPTS, { materials: M, wheels });
  const snd = soundChannel(info.sounds), workSnd = snd.motion('work', body);
  // zwykła lista laboratorium: kanały z jazdy i przycisku „Wywrót” (sekwencja: klapa → skrzynia → płyta)
  function update(t, dt, opts = {}) {
    dt = Math.min(dt || 0, 0.05);
    const c = S.set({ speed: opts.speed || 0, steer: opts.steer || 0, contact: opts.contact, lights: opts.lights ? 1 : 0, brake: opts.brake ? 1 : 0, work: opts.work ? 1 : 0 }).channels;
    c.busy = !!(c.work || c.tip > 1e-3 || c.gate > 1e-3 || c.eject > 1e-3);
    S.update(dt);
    workSnd.step(c.work ? 1 : 0, (c.tip || 0) / LAYOUT.tipMax);
  }
  S.set({ tip: 0, gate: 0, eject: 0 }); update(0, 0.016, {});
  group.traverse((o) => { if (o.isMesh && o.geometry && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); });
  return withSound({
    def: info, group, body: sprung, sprung, box: body, gate, wheels, ejector: ej, parts: { body: sprung, box: body, gate, ejector: ej, wheels: wheels.map((w) => w.group) },
    materials: M, update, layout: LAYOUT, scripts: S, colliders: COLLIDERS, groundPoints: GROUND_POINTS,
    // zgodność: ustaw kąty i przesuw części (tylko przeguby — bez siłowników i świateł)
    pose(v) { S.set(v); S.update(0, { joints: true }); },
    // przestrzeń ładunkowa (wnętrze skrzyni w układzie grupy, skrzynia na ramie) — lekarz sceny nie zgłasza ładunku jako zderzenia
    cargo: [{ at: [0, PIV[1] + (0.13 + BH - T) / 2, PIV[2] + (BL - T) / 2], half: [BW - T, (BH - T - 0.13) / 2, (BL - T) / 2] }],
    get tip() { return S.channels.tip || 0; }, get gateAngle() { return S.channels.gate || 0; }, get eject() { return S.channels.eject || 0; },
    setPaint(c) { bodyPaint.color.set(c); },
    dispose() { group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); },
  }, snd);
}

// pas ostrzegawczy: ukośne pasy czerwone i białe (odblaskowe)
let stripeTex = null;
function stripeMap() {
  if (stripeTex || typeof document === 'undefined') return stripeTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d');
  g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 256, 32); g.fillStyle = '#c8141a';
  for (let x = -32; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 32); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.closePath(); g.fill(); }
  stripeTex = new THREE.CanvasTexture(c); stripeTex.colorSpace = THREE.SRGBColorSpace; stripeTex.wrapS = THREE.RepeatWrapping; stripeTex.repeat.set(8, 1); stripeTex.anisotropy = 8;
  return stripeTex;
}
