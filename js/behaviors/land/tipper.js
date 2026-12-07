// Zachowanie „wywrotka” (środowisko: ląd) — dla śmieciarki z zabudową wywrotną (RoadKit, js/models/road/trucks/garbage.js):
// jazda, zawieszenie na nierównym gruncie (skarpa, rampa), hydraulika wywrotu i klapy, zawartość skrzyni jako bryły świata
// przedmiotów (land/items.js), która przy podniesionej skrzyni i otwartej klapie zsuwa się i wysypuje.
//   - jazda: land/drive.js (bryła w płaszczyźnie gruntu: napęd z mocy, przyczepność, opory, składowa ciężaru na
//     pochyłości, opony) — masa pojazdu rośnie z ładunkiem w skrzyni;
//   - zawieszenie: nadwozie jako bryła (wysokość, pochylenie, przechył) na 6 sprężynach resorów z tłumieniem — każde koło
//     na swojej wysokości gruntu, więc na rampie i skarpie podwozie kładzie się wzdłuż zbocza z siły sprężyn, nie z
//     przyklejenia; ciężar w środku masy (podwozie, skrzynia, klapa — środek przesuwa się z wywrotem), przenoszenie
//     nacisku na pochyłości i przy przyspieszeniach (siła bezwładności na wysokości środka masy), odbój przy dużym
//     ugięciu; koło bez nacisku odrywa się od gruntu; podłużnice opierają się o grunt (krawędź skarpy);
//   - wywrót: teleskopowy siłownik 5-stopniowy między ramą a czołem skrzyni — długość z wydatku pompy (wysuw do 0,33 m/s,
//     opuszczanie 0,45 m/s), kąt z geometrii (zawias na końcu ramy); siła potrzebna = moment ciężaru skrzyni, klapy
//     i zawartości (impulsy kontaktów przedmiotów ze skrzynią) wokół zawiasu ÷ ramię siłownika; ciśnienie = siła ÷
//     pole wysuwanego stopnia; ponad 200 bar zawór przelewowy — skrzynia stoi (przeładowanie);
//   - klapa: dwa siłowniki, otwieranie do 82° (0,3 rad/s);
//   - płyta wypychająca: tarcza na siłowniku poziomym przesuwa się od ściany czołowej do tyłu (0,15 m/s, powrót 0,25 m/s)
//     i dopycha to, co nie zsunęło się samo (zaklinowane, na płaskiej podłodze); siła nacisku płyty z impulsów
//     kontaktów z przedmiotami, ponad 250 kN zawór przelewowy — płyta stoi;
//   - skrzynia i klapa to bryły ruchome świata przedmiotów (podłoga, burty, dach, ściana czołowa, klapa) z prędkością —
//     przedmioty leżą na podłodze, zsuwają się po niej, gdy kąt przekroczy kąt tarcia, wypadają, gdy klapa otwarta;
//     podwozie, kabina i koła też są bryłami; impulsy, które bryły dały przedmiotom, wracają do pojazdu (jazda,
//     zawieszenie) — ciężar ładunku dociska resory, zsypujący się ładunek odciąża tył.
//
// createTipper(kit, { x, z, yaw, ground, scene, items }) → t
//   kit — zbudowany model (RoadKit buildVehicle('garbage')): group, sprung, box (skrzynia), gate, wheels, pose, lights, layout
//   ground: { height(x, z), water?(x, z) } — grunt (bez: płasko); items — wspólny świat przedmiotów (bez: własny)
//   t.step(dt, c)  c: { throttle −1…1, steer −1…1 (dodatni w lewo), brake 0…1, tip −1…1 (wywrót: + podnoś), gate −1…1 (+ otwieraj),
//      eject −1…1 (płyta: + do tyłu) }
//   t.sync() — model (i przedmioty, gdy świat własny); t.toBody(v) — punkt skrzyni → świat; t.inBody(it) — przedmiot w skrzyni
//   t.drive, t.susp { y, th, ph, F: [6 × N] }, t.tip, t.gate (rad), t.eject (0…1), t.payload [kg],
//   t.plate { force [N], stall }, t.ram { L, force [N], pressure [bar], stall }
//   t.axleLoads → [3 × N], t.save(), t.load(d), t.dispose()
import * as THREE from '../../../vendor/three/three.module.js';
import { createDrive, driveDef } from './drive.js';
import { createItems, obbFrom, newObb } from './items.js';
import { plain, put } from '../../scene/save.js';
import { G } from '../../core/units.js';   // stałe fizyczne silnika: js/core/units.js
import { PHYSICS } from '../../scripts/registry.js';   // wpisy fizyki w panelu Skrypty

export const ENVIRONMENTS = ['land'];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const P_MAX = 200e5, RAM_UP = 0.33, RAM_DOWN = 0.45, GATE_RATE = 0.3, EJ_OUT = 0.15, EJ_BACK = 0.25, EJ_FMAX = 250e3;
const S0 = 0.09, TRAVEL = 0.12, DROOP = 0.14;   // ugięcie statyczne resorów, skok do odboju, wypad koła

export function tipperDriveDef(info) {
  // wsteczny: przełożenie jak pierwszy bieg (ciężarówka cofa pod górę z ładunkiem), prędkość ogranicza regulator
  return driveDef(info, { wheelbase: info.wheelbase + info.wheelbase2 / 2, gauge: info.trackF, mu: 0.8, v0: 1.5, reverse: 0.8 });
}

export function createTipper(kit, { x = 0, z = 0, yaw = 0, ground = null, scene = null, items: shared = null } = {}) {
  const W = shared || createItems({ ground }), own = !shared;
  const info = kit.def, LY = kit.layout, model = kit.group, box = kit.box, gateG = kit.gate;
  const drive = createDrive(tipperDriveDef(info), { x, z, yaw });
  const D = drive.def, M0 = LY.mass.chassis + LY.mass.body + LY.mass.gate, Iz0 = D.Iz / D.mass;
  const gh = (px, pz) => (ground && ground.height ? ground.height(px, pz) : 0);
  // ---------- geometria: środki mas, punkty w układach części ----------
  const PIV = new THREE.Vector3(...LY.pivot), GH = new THREE.Vector3(...LY.gate.hinge), RB = new THREE.Vector3(...LY.ram.base), RT = new THREE.Vector3(...LY.ram.top);
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), mx = new THREE.Matrix4();
  // punkt skrzyni przy wywrocie → układ podwozia; punkt klapy → układ skrzyni
  const bodyToChassis = (p, tip, out) => out.copy(p).applyMatrix4(mx.makeRotationX(-tip)).add(PIV);
  const gateToBody = (p, gate, out) => out.copy(p).applyMatrix4(mx.makeRotationX(gate)).add(GH);
  // środek masy pustego pojazdu w układzie podwozia (pamiętany dla ostatnich kątów — liczony raz na zmianę wywrotu i klapy)
  const CGC = new THREE.Vector3(...LY.cg.chassis), CGB = new THREE.Vector3(...LY.cg.body), CGG = new THREE.Vector3(...LY.cg.gate);
  const cgOut = new THREE.Vector3(), cgT1 = new THREE.Vector3(), cgT2 = new THREE.Vector3(); let cgKey = NaN, cgKey2 = NaN;
  function staticCg(tip, gate) {
    if (tip === cgKey && gate === cgKey2) return cgOut;
    cgKey = tip; cgKey2 = gate;
    cgOut.copy(CGC).multiplyScalar(LY.mass.chassis);
    cgOut.addScaledVector(bodyToChassis(CGB, tip, cgT1), LY.mass.body);
    cgOut.addScaledVector(bodyToChassis(gateToBody(CGG, gate, cgT2), tip, cgT1), LY.mass.gate);
    return cgOut.multiplyScalar(1 / M0);
  }
  // sprężyny: nacisk statyczny pustego pojazdu (środek masy) → sztywność, żeby każde koło uginało się o S0
  const cg0 = staticCg(0, 0).clone();
  const Wf = M0 * G * (cg0.z - LY.axles[1] / 2 - LY.axles[2] / 2) / (LY.axles[0] - (LY.axles[1] + LY.axles[2]) / 2);
  const Kf = Wf / 2 / S0, Kr = (M0 * G - Wf) / 4 / S0;
  const WH = LY.wheels.map(([wx, wz, ax]) => ({ x: wx, z: wz, ax, K: ax ? Kr : Kf, C: ax ? 17000 : 21000, g: 0, g0: null }));
  const susp = { y: gh(x, z), vy: 0, th: 0, vth: 0, ph: 0, vph: 0, F: WH.map(() => 0), u0: 0, aLong: 0, aLat: 0 };
  const hyd = { tip: 0, gate: 0, eject: 0, L: 0, force: 0, pressure: 0, stall: false, plateF: 0, plateStall: false };
  const EJ = LY.ejector, EJL = EJ.front - EJ.back;
  let payload = 0, wheelSpin = 0, bodyJ = 0;   // bodyJ — moment impulsów zawartości wokół zawiasu (do siły siłownika)

  const ramLength = (tip) => bodyToChassis(RT, tip, v1).distanceTo(RB);
  const RAM_MIN = ramLength(0), RAM_MAX = ramLength(LY.tipMax);
  hyd.L = RAM_MIN;
  // pole wysuwanego stopnia (najpierw największy ruchomy): średnice jak w modelu (0,2 m, każdy następny o 13 % mniejszy)
  const stageArea = (L) => { const n = LY.ram.stages, k = clamp(Math.floor((L - RAM_MIN) / Math.max(1e-6, RAM_MAX - RAM_MIN) * (n - 1)), 0, n - 2) + 1, r = 0.1 * (1 - k * 0.13); return Math.PI * r * r; };

  // ---------- położenie modelu ----------
  const qYaw = new THREE.Quaternion(), qTilt = new THREE.Quaternion(), eTilt = new THREE.Euler(), Y = new THREE.Vector3(0, 1, 0);
  const pose0 = [model, ...kit.wheels.map((w) => w.group), ...kit.wheels.map((w) => w.spin)].map((o) => ({ o, p: o.position.clone(), q: o.quaternion.clone() }));
  const sprung0 = { p: kit.sprung.position.clone(), q: kit.sprung.quaternion.clone() };
  kit.sprung.position.set(0, 0, 0); kit.sprung.quaternion.identity();   // zawieszenie liczy zachowanie, nie model
  const CHAIN = [kit.sprung, box, gateG, kit.ejector];   // od rodzica do dzieci
  function poseModel() {
    const s = drive.state;
    model.position.set(s.x, susp.y, s.z);
    qYaw.setFromAxisAngle(Y, s.yaw); qTilt.setFromEuler(eTilt.set(-susp.th, 0, susp.ph));
    model.quaternion.copy(qYaw).multiply(qTilt);
    kit.pose({ tip: hyd.tip, gate: hyd.gate, eject: hyd.eject });
    // macierze tylko łańcucha części, z których liczą się zderzacze (całą resztę modelu liczy rysowanie raz na klatkę)
    model.updateWorldMatrix(true, false);
    for (const o of CHAIN) o.updateWorldMatrix(false, false);
  }
  // punkt podwozia (x w lewo, z do przodu) → świat w płaszczyźnie gruntu
  const world2 = (lx, lz) => { const s = drive.state, c = Math.cos(s.yaw), sn = Math.sin(s.yaw); return [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c]; };
  const local2 = (p) => { const s = drive.state, dx = p.x - s.x, dz = p.z - s.z, c = Math.cos(s.yaw), sn = Math.sin(s.yaw); return [dx * c - dz * sn, dx * sn + dz * c]; };
  const heightAt = (lx, lz) => susp.y + lz * Math.sin(susp.th) + lx * Math.sin(susp.ph);   // wysokość punktu podwozia nad poziomem 0 (y = 0 układu)

  // ---------- hydraulika ----------
  const hT1 = new THREE.Vector3(), hT2 = new THREE.Vector3(), hT3 = new THREE.Vector3();
  function stepHydraulics(h, c) {
    const want = clamp(c.tip || 0, -1, 1);
    // moment wokół zawiasu (dodatni podnosi przód): ciężar skrzyni i klapy w układzie podwozia + zawartość (impulsy)
    const cosT = Math.cos(susp.th);
    const bc = bodyToChassis(v1.set(...LY.cg.body), hyd.tip, v1), gc = bodyToChassis(gateToBody(v2.set(...LY.cg.gate), hyd.gate, v2), hyd.tip, v2);
    // ramię ciężaru: odległość wzdłuż podwozia od zawiasu (podwozie pochylone o th — ciężar ma składową wzdłuż)
    const arm = (p) => (p.z - PIV.z) * cosT - (p.y - PIV.y) * Math.sin(susp.th);
    const tauLoad = (LY.mass.body * arm(bc) + LY.mass.gate * arm(gc)) * G + Math.max(0, bodyJ);
    // ramię siłownika: składowa prostopadła kierunku siłownika względem zawiasu (płaszczyzna y–z)
    const top = bodyToChassis(RT, hyd.tip, hT1), dir = hT2.copy(top).sub(RB).normalize(), r = hT3.copy(top).sub(PIV);
    const lever = Math.abs(r.z * dir.y - r.y * dir.z);
    hyd.force = Math.max(0, tauLoad) / Math.max(0.05, lever);
    hyd.pressure = hyd.force / stageArea(hyd.L) / 1e5;
    hyd.stall = want > 0 && hyd.pressure * 1e5 > P_MAX;
    let dL = 0;
    if (want > 0 && !hyd.stall) dL = want * RAM_UP * h; else if (want < 0) dL = want * RAM_DOWN * h;
    if (dL) {
      hyd.L = clamp(hyd.L + dL, RAM_MIN, RAM_MAX);
      // kąt z długości: Newton na L(tip) = L
      let t = hyd.tip;
      for (let i = 0; i < 4; i++) { const f = ramLength(t) - hyd.L, d = (ramLength(t + 1e-4) - ramLength(t - 1e-4)) / 2e-4; t = clamp(t - f / Math.max(1e-4, d), 0, LY.tipMax); }
      hyd.tip = t;
    }
    hyd.gate = clamp(hyd.gate + clamp(c.gate || 0, -1, 1) * GATE_RATE * h, 0, LY.gateMax);
    // płyta: wysuw z wydatku, chyba że nacisk na ładunek przekracza siłę siłownika (zawór przelewowy)
    const e = clamp(c.eject || 0, -1, 1);
    hyd.plateStall = e > 0 && hyd.plateF > EJ_FMAX;
    if (e > 0 && !hyd.plateStall) hyd.eject = Math.min(1, hyd.eject + e * EJ_OUT / EJL * h);
    else if (e < 0) hyd.eject = Math.max(0, hyd.eject + e * EJ_BACK / EJL * h);
  }

  // ---------- zawieszenie ----------
  const STOPS = [[0.5, 3.5], [-0.5, 3.5], [0.5, -5.2], [-0.5, -5.2], [1.1, 0.4], [-1.1, 0.4]];   // podłużnice i osłony: punkty oparcia o grunt (0,45 m nad gruntem)
  function stepSuspension(h) {
    const s = drive.state, M = M0 + payload;
    const a = (s.u - susp.u0) / h; susp.u0 = s.u;
    susp.aLong += (a - susp.aLong) * (1 - Math.exp(-h / 0.05)); susp.aLat = s.u * s.r;
    const cg = staticCg(hyd.tip, hyd.gate);
    // ciężar pustego pojazdu w środku masy (ładunek dociska przez impulsy kontaktów — recoil)
    let Fy = -M0 * G, Mth = -M0 * G * cg.z * Math.cos(susp.th), Mph = -M0 * G * cg.x * Math.cos(susp.ph);
    // przenoszenie nacisku: składowa ciężaru wzdłuż i w poprzek pochylonego podwozia na wysokości środka masy, bezwładność
    Mth += M * (G * Math.sin(susp.th) + susp.aLong) * cg.y;
    Mph += M * (G * Math.sin(susp.ph) + susp.aLat) * cg.y;
    WH.forEach((w, i) => {
      const [gx, gz] = world2(w.x, w.z), g = gh(gx, gz);
      const dg = w.g0 == null ? 0 : (g - w.g0) / h; w.g0 = g; w.g = g;
      const hb = heightAt(w.x, w.z), dh = susp.vy + w.z * Math.cos(susp.th) * susp.vth + w.x * Math.cos(susp.ph) * susp.vph;
      const comp = S0 + g - hb, dcomp = dg - dh;
      let F = 0;
      if (comp > 0) { F = w.K * comp + w.C * dcomp; if (comp > S0 + TRAVEL) F += 10 * w.K * (comp - S0 - TRAVEL); }   // odbój
      F = Math.max(0, F); susp.F[i] = F;
      Fy += F; Mth += w.z * F; Mph += w.x * F;
    });
    for (const [it] of carried) { const [lx, lz] = local2(it.p), f = -it.mass * G; Fy += f; Mth += lz * f; Mph += lx * f; }   // ładunek niesiony: ciężar wprost na resory
    for (const [lx, lz] of STOPS) {   // podwozie na krawędzi: twardy kontakt z gruntem (tylko w dół)
      const [gx, gz] = world2(lx, lz), g = gh(gx, gz), pen = g - (heightAt(lx, lz) + 0.45);
      if (pen > 0) { const dv = susp.vy + lz * susp.vth + lx * susp.vph, F = Math.max(0, 4e6 * pen - 2e5 * dv); Fy += F; Mth += lz * F; Mph += lx * F; }
    }
    const Ith = M * (info.length * info.length) / 14, Iph = M * (info.width * info.width + 2.4 * 2.4) / 12;
    susp.vy += (Fy / M) * h; susp.vth += (Mth / Ith) * h; susp.vph += (Mph / Iph) * h;
    susp.y += susp.vy * h; susp.th += susp.vth * h; susp.ph += susp.vph * h;
  }

  // ---------- bryły pojazdu w świecie przedmiotów ----------
  const BW = LY.body.halfWidth, BH = LY.body.height, BL = LY.body.length, T = LY.body.wall, th = 0.08;
  const fl = 0.07 + T;   // wierzch podłogi
  const BOXES = [
    // skrzynia (układ skrzyni: zawias w początku, z do przodu): podłoga, burty, dach, ściana czołowa
    { o: () => box.matrixWorld, c: [0, fl - th, BL / 2], h: [BW, th, BL / 2], body: true },
    { o: () => box.matrixWorld, c: [BW - T + th, BH / 2, BL / 2], h: [th, BH / 2, BL / 2], body: true },
    { o: () => box.matrixWorld, c: [-(BW - T + th), BH / 2, BL / 2], h: [th, BH / 2, BL / 2], body: true },
    { o: () => box.matrixWorld, c: [0, BH - T + th, BL / 2], h: [BW, th, BL / 2], body: true },
    { o: () => box.matrixWorld, c: [0, BH / 2, BL - T + th], h: [BW, BH / 2, th], body: true },
    // klapa (układ klapy: zawias u góry tyłu skrzyni) według zarysu: górna część i zasobnik
    { o: () => gateG.matrixWorld, c: [0, -0.74, -0.62], h: [BW + 0.02, 0.71, 0.62], body: true },
    { o: () => gateG.matrixWorld, c: [0, -1.9, -0.76], h: [BW + 0.02, 0.46, 0.76], body: true },
    // płyta wypychająca (układ płyty: tarcza w z = 0, żebra za nią)
    { o: () => kit.ejector.matrixWorld, c: [0, (fl + BH - T) / 2, 0.05], h: [BW - T - 0.03, (BH - T - fl) / 2 - 0.02, 0.1], body: true, plate: true },
    // podwozie: kabina, dwie podłużnice (do zawiasu), zbiornik i skrzynka akumulatorów, belka tylna, koła
    { o: () => model.matrixWorld, c: [0, 2.0, 2.8], h: [1.28, 1.1, 1.04] },
    { o: () => model.matrixWorld, c: [0.43, 0.93, -0.6], h: [0.04, 0.15, 4.15] },
    { o: () => model.matrixWorld, c: [-0.43, 0.93, -0.6], h: [0.04, 0.15, 4.15] },
    { o: () => model.matrixWorld, c: [0.86, 0.72, 1.05], h: [0.3, 0.3, 0.8] },
    { o: () => model.matrixWorld, c: [-0.86, 0.66, 1.0], h: [0.28, 0.24, 0.95] },
    { o: () => model.matrixWorld, c: [0, 0.55, -5.1], h: [1.18, 0.07, 0.06] },
    ...kit.wheels.map((w) => ({ o: () => model.matrixWorld, c: [w.x, LY.wheelRadius, w.z], h: [w.steer ? 0.2 : 0.32, LY.wheelRadius * 0.92, LY.wheelRadius * 0.92], wheel: w })),
  ].map((b) => ({ ...b, box: newObb() }));
  const prevC = new THREE.Vector3();
  function updateBoxes(h) {
    for (const b of BOXES) {
      const c = b.wheel ? [b.c[0], b.wheel.group.position.y, b.c[2]] : b.c;
      prevC.copy(b.box.c); obbFrom(b.o(), c, b.h, null, b.box);
      if (b.seen) b.box.v.copy(b.box.c).sub(prevC).divideScalar(h); else { b.box.v.set(0, 0, 0); b.seen = true; }
      if (b.box.v.lengthSq() < 1e-4) b.box.v.set(0, 0, 0);   // drgania resorów na postoju (< 1 cm/s) nie budzą ładunku
    }
  }
  const unKin = W.addKinematic(BOXES.map((b) => b.box));

  // odrzut: impulsy brył pojazdu (z poprzedniego kroku) wracają do jazdy i zawieszenia; impulsy skrzyni i klapy dają
  // też moment wokół zawiasu (obciążenie siłownika)
  const cgW = new THREE.Vector3(), rT = new THREE.Vector3(), tauT = new THREE.Vector3(), pivW = new THREE.Vector3(), axW = new THREE.Vector3();
  function recoil(h) {
    const s = drive.state, M = M0 + payload, cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
    const cg = staticCg(hyd.tip, hyd.gate); cgW.copy(cg).applyMatrix4(model.matrixWorld);
    pivW.copy(PIV).applyMatrix4(model.matrixWorld); axW.set(1, 0, 0).transformDirection(model.matrixWorld);
    let tauBody = 0, plateJ = 0;
    for (const b of BOXES) {
      const J = b.box.J; if (J.lengthSq() < 1e-12) continue;
      tauT.copy(b.box.T).add(rT.copy(b.box.c).sub(cgW).cross(J));
      s.u += (J.x * sy + J.z * cy) / M; s.v += (J.x * cy - J.z * sy) / M; s.r += tauT.y / (Iz0 * M);
      const [lx, lz] = local2(b.box.c);
      const Ith = M * (info.length * info.length) / 14, Iph = M * (info.width * info.width + 2.4 * 2.4) / 12;
      susp.vy += J.y / M; susp.vth += (lz * J.y) / Ith; susp.vph += (lx * J.y) / Iph;
      if (b.body) {   // moment odrzutu (J — impuls na bryłę pojazdu) względem osi zawiasu: dodatni — przód skrzyni w dół (obciąża siłownik)
        const tq = rT.copy(b.box.c).sub(pivW).cross(J).add(b.box.T).dot(axW);
        tauBody += tq;
        if (b.plate) plateJ += J.dot(rT.set(0, 0, 1).transformDirection(box.matrixWorld));   // odrzut płyty do przodu (+z skrzyni) = nacisk na ładunek
      }
    }
    // obciążenie siłownika od zawartości (moment średni z ostatnich kroków — impuls / krok)
    bodyJ += (tauBody / h - bodyJ) * (1 - Math.exp(-h / 0.1));
    hyd.plateF += (Math.max(0, plateJ) / h - hyd.plateF) * (1 - Math.exp(-h / 0.1));
  }

  // ładunek: przedmioty, których środek jest we wnętrzu skrzyni (masa do jazdy i bezwładności)
  const inv = new THREE.Matrix4(), lp = new THREE.Vector3();
  function inBody(it) {
    lp.copy(it.p).applyMatrix4(inv);
    return Math.abs(lp.x) < BW - T + 0.02 && lp.y > fl - 0.05 && lp.y < BH - T + 0.02 && lp.z > -0.05 && lp.z < BL - T + 0.02;
  }
  function weigh() {
    inv.copy(box.matrixWorld).invert();
    payload = 0; for (const it of W.list) if (!it.removed && inBody(it)) payload += it.mass;
    D.mass = M0 + payload; D.Iz = Iz0 * D.mass;
  }

  // krok 1/240 s (w rytmie świata przedmiotów)
  let ctl = {}, nWeigh = 0;
  poseModel(); susp.y = WH.reduce((m, w) => { const [gx, gz] = world2(w.x, w.z); return m + gh(gx, gz); }, 0) / WH.length;
  // ładunek niesiony: w zamkniętej skrzyni (klapa zamknięta, skrzynia na ramie, płyta przy czole), gdy przyspieszenia
  // jazdy są za małe, żeby przesunąć go po podłodze (poniżej ok. połowy μ·g), przedmioty jadą ze skrzynią jak jedno
  // ciało (it.held — jak w chwytaku; ciężar idzie wprost na resory, masa — do jazdy); otwarcie klapy, ruch płyty albo
  // wywrotu, mocniejsze hamowanie i zakręt — puszczone z prędkością skrzyni i dalej liczone jako bryły
  const carried = new Map(), cq = new THREE.Quaternion(), cqi = new THREE.Quaternion(), cp = new THREE.Vector3();
  const closedBody = () => hyd.tip < 1e-3 && hyd.gate < 1e-3 && hyd.eject < 1e-3;
  const calm = () => Math.abs(susp.aLong) < 2.5 && Math.abs(susp.aLat) < 2.5;
  function carry() {
    inv.copy(box.matrixWorld).invert(); cqi.setFromRotationMatrix(box.matrixWorld).invert();
    for (const it of W.list) {
      if (it.held || it.removed || carried.has(it) || !inBody(it)) continue;
      if (!it.sleep2 && it.v.lengthSq() > 0.25) continue;   // w ruchu (np. jeszcze się układa) — poczeka
      it.held = true; carried.set(it, { p: it.p.clone().applyMatrix4(inv), q: cqi.clone().multiply(it.q) });
    }
  }
  function release() { for (const [it] of carried) { it.held = false; it.sleep2 = false; it.sleep = 0; it.w.set(0, 0, 0); W.wake(it); } carried.clear(); }
  function carryStep(h) {
    if (!carried.size) return;
    cq.setFromRotationMatrix(box.matrixWorld);
    for (const [it, L] of carried) { if (it.removed) { carried.delete(it); continue; } cp.copy(L.p).applyMatrix4(box.matrixWorld); it.v.copy(cp).sub(it.p).divideScalar(h); it.p.copy(cp); it.q.copy(cq).multiply(L.q); it.w.set(0, 0, 0); }
  }
  // spoczynek: bez gazu i ruchu siłowników, prędkości (jazda, resory) znikome, żadnych uderzeń przez 0,5 s — pojazd śpi
  // (nic się nie liczy, bryły stoją); budzi go sterowanie albo impuls od przedmiotu
  let rest = 0;
  const quiet = (c) => !c.throttle && !c.tip && !c.gate && !c.eject && !c.steer && Math.abs(drive.state.u) < 1e-3 && Math.abs(drive.state.v) < 1e-3 &&
    Math.abs(drive.state.r) < 1e-4 && Math.abs(susp.vy) < 2e-3 && Math.abs(susp.vth) < 2e-3 && Math.abs(susp.vph) < 2e-3;
  // uderzenie: impuls na bryłę zmienił się o ponad 1 N·s od poprzedniego kroku (leżący ładunek daje stały impuls — ciężar)
  function bumped() {
    let hit = false;
    for (const b of BOXES) { const J = b.box.J; if (!b.J0) b.J0 = new THREE.Vector3(); if (J.distanceToSquared(b.J0) > 1) hit = true; b.J0.copy(J); }
    return hit;
  }
  function substep(h) {
    const c = ctl;
    if (quiet(c) && !bumped()) { if ((rest += h) > 0.5) { for (const b of BOXES) b.box.v.set(0, 0, 0); return; } } else rest = 0;
    recoil(h);
    // bez gazu na postoju kierowca trzyma hamulec (postojowy) — przy wywrocie pojazd nie toczy się od ruchów ładunku
    const park = !c.throttle && Math.abs(drive.state.u) < 0.5 ? 1 : 0;
    drive.step(h, { throttle: c.throttle || 0, steer: c.steer || 0, brake: Math.max(c.brake || 0, park) }, ground);
    stepHydraulics(h, c);
    stepSuspension(h);
    poseModel();
    if (++nWeigh >= 12) { nWeigh = 0; weigh(); if (closedBody() && calm()) carry(); }
    if (carried.size && !(closedBody() && calm() && !(c.tip > 0 || c.gate > 0 || c.eject > 0))) release();
    carryStep(h);
    wheelSpin += (drive.state.u * h) / LY.wheelRadius;
    wheelPose();
    updateBoxes(h);
  }
  // koła: każde na swoim gruncie w granicach skoku, toczenie z drogi, skręt przednich (Ackermann)
  function wheelPose() {
    const s = drive.state, wb = D.wheelbase;
    for (const w of kit.wheels) {
      const q = w._wh, lift = q ? q.g - heightAt(w.x, w.z) : 0;
      w.group.position.y = LY.wheelRadius + clamp(lift, -DROOP, TRAVEL);
      w.spin.rotation.x = wheelSpin;
      if (w.steer) {
        const ang = s.steer, R = Math.abs(ang) > 1e-3 ? wb / Math.tan(Math.abs(ang)) : 1e9, inner = Math.sign(ang) * Math.sign(w.x) > 0;
        w.group.rotation.y = Math.sign(ang) * Math.atan(wb / Math.max(0.1, R + (inner ? -1 : 1) * LY.trackF / 2));
      }
    }
  }
  for (const w of kit.wheels) w._wh = WH.find((q) => Math.abs(q.z - w.z) < 0.01 && Math.sign(q.x) === Math.sign(w.x));   // punkt zawieszenia koła
  const unHook = W.hook(substep);

  // skrypty modelu: koła z resorami i sekwencję „Wywrót” zastępuje fizyka; w panelu Skrypty dopisane trzy wpisy fizyki
  kit.scripts.enable('chassis', false); kit.scripts.enable('work', false);
  const deg = (r) => (r * 57.2958).toFixed(1) + '°';
  kit.scripts.physics.add({ ...PHYSICS.tipper, targets: ['nadwozie', 'skrzynia', 'klapa', 'płyta wypychająca'], info: () => [
    ['Body tipped', 'Wywrót', deg(hyd.tip)], ['Tailgate', 'Klapa', deg(hyd.gate)], ['Ejector plate', 'Płyta', Math.round(hyd.eject * 100) + ' %'],
    ['Tipping ram', 'Siłownik wywrotu', `${(hyd.force / 1000).toFixed(0)} kN · ${hyd.pressure.toFixed(0)} bar${hyd.stall ? ' · relief' : ''}`],
    ['Plate push', 'Nacisk płyty', (hyd.plateF / 1000).toFixed(1) + ' kN'], ['Pitch / roll', 'Pochylenie / przechył', `${deg(susp.th)} / ${deg(susp.ph)}`],
    ['Axle loads', 'Naciski osi', [0, 1, 2].map((a) => (WH.reduce((m, w, i) => m + (w.ax === a ? susp.F[i] : 0), 0) / 1000).toFixed(0)).join(' · ') + ' kN']] });
  kit.scripts.physics.add({ ...PHYSICS.drive, targets: ['koło'], info: () => [
    ['Speed', 'Prędkość', (drive.state.u * 3.6).toFixed(1) + ' km/h'], ['Steer', 'Skręt', deg(drive.state.steer)], ['Mass', 'Masa', (D.mass / 1000).toFixed(2) + ' t']] });
  kit.scripts.physics.add({ ...PHYSICS.items, targets: ['skrzynia'], info: () => [
    ['Load in the body', 'Ładunek w skrzyni', Math.round(payload) + ' kg'], ['Carried with the body', 'Jedzie ze skrzynią', String(carried.size)], ['Bodies in the world', 'Bryły w świecie', String(W.list.length)]] });
  const t = {
    drive, susp, items: W, hyd,
    get tip() { return hyd.tip; }, get gate() { return hyd.gate; }, get eject() { return hyd.eject; }, get payload() { return payload; },
    get plate() { return { force: hyd.plateF, stall: hyd.plateStall }; },
    get carried() { return carried.size; },
    get ram() { return { L: hyd.L, min: RAM_MIN, max: RAM_MAX, force: hyd.force, pressure: hyd.pressure, stall: hyd.stall }; },
    get axleLoads() { return [0, 1, 2].map((a) => WH.reduce((sum, w, i) => sum + (w.ax === a ? susp.F[i] : 0), 0)); },
    get slope() { return susp.th; },
    toBody(v, out = new THREE.Vector3()) { return out.copy(v).applyMatrix4(box.matrixWorld); },
    inBody(it) { inv.copy(box.matrixWorld).invert(); return inBody(it); },
    weigh,
    step(dt, c = {}) { ctl = c; if (own) W.step(dt); },
    save() { return { drive: plain(drive.state), susp: plain(susp), hyd: plain(hyd), wheelSpin }; },
    load(d) { put(drive.state, d.drive); put(susp, d.susp); put(hyd, d.hyd); wheelSpin = +d.wheelSpin || 0; for (const w of WH) w.g0 = null; poseModel(); wheelPose(); updateBoxes(1 / 240); },
    sync() {
      poseModel(); wheelPose();
      // skrypty modelu (siłowniki, lampy, koguty) z kanałów fizyki
      const busy = hyd.tip > 0.001 || hyd.gate > 0.001 || hyd.eject > 0.001;
      kit.scripts.set({ speed: drive.state.u, brake: (ctl.brake || 0) > 0 || (ctl.throttle || 0) * drive.state.u < -0.3 ? 1 : 0, lights: ctl.lights ? 1 : 0, busy });
      kit.scripts.update(ctl.dt || 1 / 60);
      if (own) W.sync();
    },
    dispose() {
      release(); unHook(); unKin();
      kit.pose({ tip: 0, gate: 0, eject: 0 });
      kit.scripts.enable('chassis', true); kit.scripts.enable('work', true);
      for (const id of ['tipper', 'drive', 'items']) kit.scripts.physics.remove(id);
      kit.sprung.position.copy(sprung0.p); kit.sprung.quaternion.copy(sprung0.q);
      for (const s0 of pose0) { s0.o.position.copy(s0.p); s0.o.quaternion.copy(s0.q); }
    },
  };
  void scene;
  return t;
}
