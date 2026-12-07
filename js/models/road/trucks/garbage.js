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
// tip, gate, eject, speed, steer, lights, brake, busy, work) — model to kształt i części. Dane techniczne — wymiary, układ,
// masy, skrypty, bryły zderzeń (format js/models/shared/colliders.js) i punkty oparcia podwozia o grunt — są w
// ./garbage/data.js: czyta je fizyka (js/behaviors/land/tipper.js), pokazuje Transformator (labs/transform.html).
import * as THREE from '../../../../vendor/three/three.module.js';
import { roundBox, sideExtrude, capFan, truckWheel, teleRam, bodySection, tubeZ } from '../geom.js';
import { roadMaterials, sidewallMap, textMap, decal, grilleMap, stripeMap, ROAD_MATKIT, roadMatkit } from '../materials.js';
import { metricUV } from '../../../render/materials/metric-uv.js';
import { attachScripts } from '../../../scripts/runtime.js';
import { soundChannel, withSound } from '../../shared/sound-events.js';

// dane techniczne (wymiary, układ, masy, skrypty, bryły zderzeń, punkty oparcia): ./garbage/data.js
import { info, LAYOUT, SCRIPTS, COLLIDERS, GROUND_POINTS, WR, AX, HW, PIV, BL, BH, BW, T, GATE, GATE_PROF, RAM_BASE, RAM_TOP, EJL, RAM_CLOSED, FL, TH } from './garbage/data.js';
export { info, LAYOUT, SCRIPTS, COLLIDERS, GROUND_POINTS };

export function build({ paint = info.paints[0][1] } = {}) {
  const M = roadMaterials(paint);
  M.steel.side = THREE.DoubleSide;
  M.sidewall = new THREE.MeshStandardMaterial({ map: sidewallMap('315/80 R22.5  156/150L'), roughness: 0.85 });
  // duże powierzchnie z MatKit (opisy ROAD_MATKIT, materials.js; UV w metrach — metricUV na końcu), małe części — zwykłe
  const K = ROAD_MATKIT;
  const bodyPaint = M.body = roadMatkit(K.utilityPaint(paint));
  const cabPaint = M.cab = roadMatkit(K.cabPaint(0xe9e8e3));
  const liner = M.liner = roadMatkit(K.bodyLiner(), { side: THREE.BackSide });
  const linerFront = M.linerFront = roadMatkit(K.bodyLiner(), { side: THREE.FrontSide });   // podłoga i czoło od środka
  const frameM = M.frame = roadMatkit(K.chassis());
  const chromeRod = M.chrome, glass = M.glass;   // szyby przezroczyste — kabina ma wnętrze
  const stripe = new THREE.MeshStandardMaterial({ map: stripeMap(), roughness: 0.4, metalness: 0.1 });
  const beaconM = new THREE.MeshStandardMaterial({ color: 0xffa21a, roughness: 0.2, metalness: 0, transparent: true, opacity: 0.85, emissive: 0xff8a00, emissiveIntensity: 0.1 });
  const mouth = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.9, metalness: 0.2 });
  const group = new THREE.Group(); group.name = info.name;   // nazwa modelu (info.name) — ta sama wszędzie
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
  // skorupa pusta w środku (przez szyby widać wnętrze): ściany przód–dach–tył–podłoga jako płyty 6 cm na zewnątrz zarysu
  // (wierzch tam, gdzie była pełna bryła z fazką), z otworem na szybę przednią; boki — płyty z otworami okien
  const CT = 0.06, SIDE = 0.05, XI = HW - SIDE + 0.01;   // grubość ścian; boku; płyty ścian wchodzą 1 cm w boki (bez ścian w jednej płaszczyźnie)
  const N = cabProf.length, nrm = [], cabOut = [];
  for (let i = 0; i < N; i++) { const [z0, y0] = cabProf[i], [z1, y1] = cabProf[(i + 1) % N], l = Math.hypot(z1 - z0, y1 - y0); nrm.push([(y1 - y0) / l, -(z1 - z0) / l]); }   // zarys przeciwnie do wskazówek: normalna na zewnątrz
  for (let i = 0; i < N; i++) {   // wierzchołek zewnętrzny na dwusiecznej (ściany bez szczelin w narożach)
    const a = nrm[(i + N - 1) % N], b = nrm[i], m = [a[0] + b[0], a[1] + b[1]], ml = Math.hypot(m[0], m[1]), k = CT / Math.max(0.3, (m[0] * b[0] + m[1] * b[1]) / ml);
    cabOut.push([cabProf[i][0] + m[0] / ml * k, cabProf[i][1] + m[1] / ml * k]);
  }
  const lerp2 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const slab = (i, x0, x1, t0 = 0, t1 = 1) => {   // płyta ściany na odcinku i zarysu (od t0 do t1)
    const j = (i + 1) % N, quad = [lerp2(cabProf[i], cabProf[j], t0), lerp2(cabProf[i], cabProf[j], t1), lerp2(cabOut[i], cabOut[j], t1), lerp2(cabOut[i], cabOut[j], t0)];
    return add(cab, sideExtrude(quad, x0, x1, 0), cabPaint, 'cab shell');
  };
  const WS = 1, WX = 1.15, WT0 = 0.03, WT1 = 0.95;   // odcinek szyby przedniej, połowa jej szerokości, zakres na odcinku
  for (let i = 0; i < N; i++) {
    if (i !== WS) { slab(i, -XI, XI); continue; }
    for (const sx of [1, -1]) slab(i, sx > 0 ? WX : -XI, sx > 0 ? XI : -WX);   // słupki A obok szyby
    slab(i, -WX, WX, 0, WT0); slab(i, -WX, WX, WT1, 1);   // pasy pod i nad szybą
  }
  const rect = (z0, z1, y0, y1) => [[z0, y0], [z1, y0], [z1, y1], [z0, y1]];
  const WIN = [{ z: 2.95, y: 2.32, w: 1.0, h: 0.78, name: 'side window' }, { z: 2.08, y: 2.36, w: 0.42, h: 0.7, name: 'rear side window' }];
  for (const sx of [1, -1]) add(cab, sideExtrude(cabOut, sx > 0 ? HW - SIDE : -HW, sx > 0 ? HW : -HW + SIDE, 0.015, WIN.map((w) => rect(w.z - w.w / 2, w.z + w.w / 2, w.y - w.h / 2, w.y + w.h / 2))), cabPaint, 'cab side');
  // szyba przednia, okna boczne i drzwi (lewa: kierowca, prawa: pasażer), szyby wąskie za drzwiami
  const ws = add(cab, new THREE.PlaneGeometry(2 * WX + 0.04, 0.95), glass, 'windscreen', { shadow: false }); ws.position.set(0, 2.3, ZC0 + 0.025); ws.rotation.x = -0.088;   // w otworze ściany przedniej
  box(cab, 2.42, 0.06, 0.05, M.black, 'windscreen seal', 0, 1.8, ZC0 + 0.065, 0.01);
  for (const sx of [1, -1]) {
    for (const w of WIN) { const g = add(cab, new THREE.PlaneGeometry(w.w, w.h), glass, w.name, { shadow: false }); g.rotation.y = sx * Math.PI / 2; g.position.set(sx * (HW - 0.02), w.y, w.z); }   // szyba w otworze boku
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
  // ---------- wnętrze kabiny (widać przez szyby): podłoga, tunel silnika, deska z zegarami, kierownica, fotele, ściana tylna ----------
  const FLY = YC0 + 0.01, DX = info.seat.x;   // wierzch wykładziny; kierowca po lewej (+X)
  box(cab, 2 * (HW - SIDE) - 0.04, 0.02, ZC0 - ZC1 - 0.45, M.rubber, 'cab floor mat', 0, FLY, (ZC0 + ZC1 + 0.25) / 2, 0.005);
  box(cab, 1.05, 0.42, 1.25, M.trim, 'engine tunnel', 0, FLY + 0.21, ZC0 - 0.85, 0.12);   // silnik pod kabiną (też przykrywa ramę)
  box(cab, 2 * (HW - SIDE) - 0.06, 0.34, 0.5, M.dash, 'dashboard', 0, 1.56, ZC0 - 0.34, 0.06);
  box(cab, 0.62, 0.16, 0.22, M.dash, 'instrument hood', DX, 1.78, ZC0 - 0.5, 0.04);
  const dials = add(cab, new THREE.PlaneGeometry(0.56, 0.13), M.dials, 'instruments', { shadow: false }); dials.position.set(DX, 1.76, ZC0 - 0.625); dials.rotation.y = Math.PI;   // 1,5 cm przed osłoną (bez migania)
  const swg = new THREE.Group(); swg.name = 'steering wheel'; swg.position.set(DX, 1.66, ZC0 - 0.78); swg.rotation.x = -1.05; cab.add(swg);   // kierownica ciężarówki — prawie płasko
  add(swg, new THREE.TorusGeometry(0.24, 0.022, 10, 36), M.black, 'steering wheel rim');
  for (let k = 0; k < 3; k++) { const sp = add(swg, new THREE.BoxGeometry(0.03, 0.22, 0.02), M.black, 'steering wheel spoke'); sp.rotation.z = k * Math.PI * 2 / 3; sp.position.set(Math.sin(k * Math.PI * 2 / 3) * -0.11, Math.cos(k * Math.PI * 2 / 3) * 0.11, 0); }
  add(swg, new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), M.black, 'steering wheel hub').rotation.x = Math.PI / 2;
  const col = cyl(cab, 0.03, 0.035, 0.5, M.dash, 'steering column', 12); col.position.set(DX, 1.5, ZC0 - 0.62); col.rotation.x = -0.52;
  const seat = (x, w, name) => {   // fotel: siedzisko, oparcie z zagłówkiem, podstawa
    const g = new THREE.Group(); g.name = name; g.position.set(x, FLY, 2.38); cab.add(g);
    box(g, w * 0.7, 0.32, 0.4, M.black, 'seat base', 0, 0.16, 0.02, 0.03);
    box(g, w, 0.13, 0.52, M.seat, 'cushion', 0, 0.38, 0.04, 0.05);
    const back = box(g, w, 0.68, 0.13, M.seat, 'backrest', 0, 0.78, -0.24, 0.06); back.rotation.x = -0.18;
    const hr = box(g, w * 0.55, 0.2, 0.1, M.seat, 'headrest', 0, 1.22, -0.33, 0.04); hr.rotation.x = -0.18;
    return g;
  };
  seat(DX, 0.52, 'driver seat'); seat(-DX, 0.5, 'passenger seat');
  box(cab, 0.42, 0.11, 0.42, M.seat, 'middle seat', 0, FLY + 0.47, 2.33, 0.04);   // na tunelu
  box(cab, 2 * (HW - SIDE) - 0.04, YR - YC0 - 0.5, 0.025, M.trim, 'rear wall trim', 0, (YR + YC0) / 2 + 0.05, ZC1 + 0.03, 0.01);
  box(cab, 2 * (HW - SIDE) - 0.04, 0.02, ZC0 - ZC1 - 0.55, M.headliner, 'headliner', 0, YR - 0.04, (ZC0 + ZC1) / 2 - 0.1, 0.01);
  for (const sx of [1, -1]) box(cab, 0.03, 0.62, 0.95, M.trim, 'door card', sx * (HW - SIDE - 0.02), 1.42, 2.95, 0.01);

  // tablica rejestracyjna, pas odblaskowy
  const plate = add(cab, new THREE.PlaneGeometry(0.52, 0.12), decal(new THREE.MeshStandardMaterial({ map: textMap(['WX 26 MPO'], { w: 512, h: 120, bg: '#f2f2ee', fg: '#111', font: 'bold 80px sans-serif' }), roughness: 0.4 })), 'number plate'); plate.position.set(0, 0.57, 3.775);

  // ---------- skrzynia (obrót wokół zawiasu PIV) ----------
  const body = new THREE.Group(); body.name = 'skrzynia'; body.userData.part = true; body.position.set(...PIV); sprung.add(body);
  // przekrój: prostokąt z zaokrągleniem u góry, lekko wypukłe boki; pierścień punktów (x, y) w układzie skrzyni
  const SECTION = { halfWidth: BW, floor: 0.07, top: BH, radius: 0.32, bulge: 0.03 };
  const ring = (inset) => bodySection(SECTION, inset);   // wspólny przekrój skrzyni RoadKit (geom.js)
  const tube = (pts, z0, z1, mat, name) => add(body, tubeZ(pts, z0, z1), mat, name);
  const outer = ring(0), inner = ring(T);
  tube(outer, 0, BL, bodyPaint, 'body shell');
  tube(inner, 0.02, BL - T, liner, 'body lining');
  // ściana czołowa (zewnątrz i wewnątrz) i obramowanie tyłu (pierścień między poszyciem a wyłożeniem)
  add(body, capFan(outer.map(([x, y]) => new THREE.Vector3(x, y, BL)), new THREE.Vector3(0, 0, 1)), bodyPaint, 'front wall');
  const fi = add(body, capFan(inner.map(([x, y]) => new THREE.Vector3(x, y, BL - T)), new THREE.Vector3(0, 0, -1)), linerFront, 'front wall lining');
  const rim = new THREE.Shape(outer.map(([x, y]) => new THREE.Vector2(x, y))); rim.holes.push(new THREE.Path(inner.slice().reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  const rimG = new THREE.ShapeGeometry(rim); rimG.rotateY(Math.PI); add(body, rimG, M.satin, 'rear frame');
  // podłoga z blachy trudnościeralnej, żebra boczne, listwa dolna, pas ostrzegawczy na tyle, pręty górne
  box(body, 2 * (BW - T) - 0.02, 0.03, BL - T - 0.04, linerFront, 'floor plate', 0, 0.07 + T + 0.03, (BL - T) / 2, 0.005);
  for (const sx of [1, -1]) {
    for (let z = 0.45; z < BL - 0.2; z += 0.92) box(body, 0.05, BH - 0.5, 0.09, bodyPaint, 'body rib', sx * (BW + 0.035), 0.07 + (BH - 0.45) / 2, z, 0.015);
    box(body, 0.07, 0.14, BL, frameM, 'body sill', sx * (BW - 0.01), 0.07, BL / 2, 0.015);
    box(body, 0.06, 0.06, BL - 0.3, bodyPaint, 'top rail', sx * (BW - 0.2), BH + 0.01, BL / 2, 0.02);
    const st = add(body, new THREE.PlaneGeometry(BL - 0.6, 0.12), decal(stripe), 'warning stripe', { shadow: false }); st.rotation.y = sx * Math.PI / 2; st.position.set(sx * (BW + 0.062), 0.42, BL / 2);
  }
  // pomost zawiasu i ucho siłownika na czole
  // wspornik zawiasu odsunięty: bok nie w płaszczyźnie podłużnicy (tekstura MatKit migałaby)
  for (const sx of [1, -1]) { const h = cyl(body, 0.08, 0.08, 0.16, M.steel, 'body hinge', 16); h.rotation.z = Math.PI / 2; h.position.set(sx * 0.45, 0, 0); box(sprung, 0.12, 0.2, 0.25, frameM, 'hinge bracket', sx * 0.46, PIV[1] - 0.1, PIV[2], 0.01); }
  box(body, 0.5, 0.5, 0.24, frameM, 'ram bracket', 0, RAM_TOP[1], BL + 0.12, 0.03);
  box(body, 0.4, 0.06, 0.6, frameM, 'body rest pad', 0, 0.07 - 0.03, BL - 0.4, 0.01);
  // płyta wypychająca: tarcza w kształcie wnętrza (mniejsza o luz), żebra z tyłu, ślizgi na podłodze, siłownik od czoła
  const ej = new THREE.Group(); ej.name = 'płyta wypychająca'; ej.userData.part = true; body.add(ej);
  const ejRing = ring(T + 0.03), ejShape = new THREE.Shape(ejRing.map(([x, y]) => new THREE.Vector2(x, y)));
  const ejG = new THREE.ExtrudeGeometry(ejShape, { depth: 0.08, bevelEnabled: false }); ejG.translate(0, 0, -0.04);
  add(ej, ejG, M.ejector = roadMatkit(K.steelPlate()), 'ejector plate');
  for (const x of [-0.7, 0, 0.7]) box(ej, 0.1, BH - 0.45, 0.1, frameM, 'ejector rib', x, 0.27 + (BH - 0.45) / 2, 0.08, 0.01);
  box(ej, 2 * (BW - T) - 0.1, 0.1, 0.09, frameM, 'ejector cross rib', 0, 1.1, 0.08, 0.01);   // cieńsze niż żebra — ściany nie w jednej płaszczyźnie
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
  const strut = (parent, stages, r, name) => { const g = teleRam({ stages, r, barrel: frameM, rod: chromeRod, eye: M.steel, name }); parent.add(g); return g; };   // geom.js
  strut(sprung, 5, 0.1, 'tipping ram');
  strut(body, 4, 0.075, 'ejector ram');
  strut(body, 2, 0.055, 'tailgate ram L'); strut(body, 2, 0.055, 'tailgate ram R');

  // ---------- koła ----------
  const wheels = [];
  const mkWheel = (x, z, dual, steer) => {
    const g = new THREE.Group(); g.name = 'koło'; g.userData.part = true; g.userData.steer = steer; g.position.set(x, WR, z); group.add(g);
    const spin = truckWheel(M, { R: WR, W: dual ? 0.315 : 0.385, rim: 0.29, side: Math.sign(x), dual, twin: 0.16,   // geom.js
      hub: { r0: 0.14, r1: 0.16, len: 0.12, x: dual ? 0.33 : 0.2 }, nut: { r: 0.015, len: 0.045, x: dual ? 0.36 : 0.23 } });
    g.add(spin);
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
  const snd = soundChannel(info.sounds);   // dźwięk hydrauliki — skrypt „dźwięk ruchu” (work-sound w SCRIPTS)
  const S = attachScripts(group, SCRIPTS, { materials: M, wheels, sound: snd });
  // zwykła lista laboratorium: kanały z jazdy i przycisku „Wywrót” (sekwencja: klapa → skrzynia → płyta)
  function update(t, dt, opts = {}) {
    dt = Math.min(dt || 0, 0.05);
    const c = S.set({ speed: opts.speed || 0, steer: opts.steer || 0, contact: opts.contact, lights: opts.lights ? 1 : 0, brake: opts.brake ? 1 : 0, work: opts.work ? 1 : 0 }).channels;
    c.busy = !!(c.work || c.tip > 1e-3 || c.gate > 1e-3 || c.eject > 1e-3);
    S.update(dt);
  }
  S.set({ tip: 0, gate: 0, eject: 0 }); update(0, 0.016, {});
  metricUV(group);   // UV w metrach dla materiałów MatKit (kafelek = tile m)
  group.traverse((o) => { if (o.isMesh && o.geometry && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); });
  return withSound({
    def: info, group, body: sprung, sprung, box: body, gate, wheels, ejector: ej, parts: { body: sprung, box: body, gate, ejector: ej, wheels: wheels.map((w) => w.group) },
    materials: M, update, layout: LAYOUT, scripts: S, colliders: COLLIDERS, groundPoints: GROUND_POINTS,
    // zgodność: ustaw kąty i przesuw części (tylko przeguby — bez siłowników i świateł)
    pose(v) { S.set(v); S.update(0, { joints: true }); },
    // przestrzeń ładunkowa (wnętrze skrzyni w układzie grupy, skrzynia na ramie) — lekarz sceny nie zgłasza ładunku jako zderzenia
    cargo: [{ at: [0, PIV[1] + (0.13 + BH - T) / 2, PIV[2] + (BL - T) / 2], half: [BW - T, (BH - T - 0.13) / 2, (BL - T) / 2] }],
    get tip() { return S.channels.tip || 0; }, get gateAngle() { return S.channels.gate || 0; }, get eject() { return S.channels.eject || 0; },
    // nowy kolor zabudowy: materiał MatKit z tym kolorem (mapy z barwą) na siatkach starego
    setPaint(c) { const nm = roadMatkit(K.utilityPaint(c)), was = M.body; group.traverse((o) => { if (o.material === was) o.material = nm; }); M.body = nm; },
    dispose() { group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); },
  }, snd);
}
