// WatchKit — dane mechanizmu ETA/Unitas 6497-1 (ręczny naciąg, 16½''', 17 kamieni, 18 000 A/h) dla modelu, fizyki
// i laboratorium zegarmistrza. Wszystko w metrach i kilogramach (1 jednostka = 1 m), kąty w radianach.
// Źródła (opis: docs/models/watch.md):
//   [ETA]  ETA SA, Technical communication CT 6497-1 (28.11.2016): Ø 36,60 mm, wysokość 4,50 mm, 18 000 A/h,
//          17 kamieni, rezerwa chodu 46 h, kąt podniesienia 44°, lista części z numerami i kolejność składania.
//   [WIO]  watchmaking.io, „#2 Taking Measurements (6498 Calibre Movement)”, 2022 — zmierzone średnice zewnętrzne i liczby
//          zębów kół 6498-1 (przekładnia chodu i wskazań jak w 6497-1; 6497 ma inne trzecie i czwarte koło, ale to samo
//          przełożenie, bo sekundnik też obraca się raz na minutę).
//   [FLU]  Rudolf Flume, sprężyna ZF-3016 do 6497-1 / 6498-1: 1,50 × 0,18 × 460 mm, bęben Ø 14,5 mm.
//   [RAN]  ranfft.org, Unitas 6497: zdrowa amplituda ok. 270–315° przy pełnym naciągu.
//   [Q]    dobroć balansu ok. 300 (watchesbysjx.com, „Quantifying Performance…”, 2020; patent US 11520293: „rzędu 320”).
// Układ osi na płycie nie jest w źródłach — liczony z odległości zazębień (moduł × (zęby koła + zęby zębnika) / 2)
// i z położenia sekundnika (6497: na godzinie 9 od tarczy). Wysokości części — przyjęte, w granicach wysokości 4,5 mm.

export const MM = 1e-3;
const D2R = Math.PI / 180;

// mechanizm: płaszczyzna płyty xy, x — w stronę koronki (godzina 3 od tarczy), y — godzina 12, z — od tarczy ku mostkom
export const MOVEMENT = {
  id: 'eta-6497-1', name: 'ETA/Unitas 6497-1', diameter: 36.6 * MM, height: 4.5 * MM, jewels: 17,
  vph: 18000, hz: 2.5, liftAngle: 44 * D2R, reserveH: 46, amplitudeOk: [270 * D2R, 315 * D2R],
};

// koła: zęby (z), moduł (m) z [WIO] — m = średnica zewnętrzna / (z + 2,76); zębniki: zęby (zp); para zazębia się modułem koła
export const WHEELS = {
  barrel: { z: 88, m: 0.191 * MM, da: 17.3 * MM },
  centre: { z: 80, m: 0.151 * MM, da: 12.48 * MM, zp: 12 },
  third: { z: 60, m: 0.138 * MM, da: 8.63 * MM, zp: 10 },
  fourth: { z: 70, m: 0.116 * MM, da: 8.42 * MM, zp: 8 },
  escape: { z: 15, da: 6.34 * MM, zp: 7, m: 0.116 * MM },
  cannon: { z: 12, m: 0.224 * MM, da: 3.05 * MM },
  minute: { z: 36, m: 0.214 * MM, da: 8.3 * MM, zp: 10, mp: 0.204 * MM },
  hour: { z: 40, m: 0.204 * MM, da: 8.73 * MM },
  ratchet: { z: 56, m: 0.234 * MM, da: 13.76 * MM },
  crown: { z: 35, m: 0.234 * MM, da: 8.86 * MM },
  setting: { z: 16, m: 0.205 * MM, da: 3.85 * MM },
};
// przełożenia przekładni chodu (obroty osi na jeden obrót koła środkowego, wskazówka minutowa — 1 obrót na godzinę)
export const RATIO = {
  barrel: WHEELS.centre.zp / WHEELS.barrel.z,                       // bęben: 12/88 obrotu na godzinę → 46 h ≈ 6,3 obrotu
  third: WHEELS.centre.z / WHEELS.third.zp,                          // 8
  fourth: (WHEELS.centre.z / WHEELS.third.zp) * (WHEELS.third.z / WHEELS.fourth.zp),   // 60 — sekundnik
  escape: (WHEELS.centre.z / WHEELS.third.zp) * (WHEELS.third.z / WHEELS.fourth.zp) * (WHEELS.fourth.z / WHEELS.escape.zp),   // 600
  hour: (WHEELS.cannon.z / WHEELS.minute.z) * (WHEELS.minute.zp / WHEELS.hour.z),   // 1/12
};

// sprężyna napędowa [FLU]: wysokość b, grubość t, długość L; moment idealnej spirali M = E·b·t³/(12·L) · kąt naciągu.
// Pełny naciąg: W0 + Wmax obrotów od stanu luźnego — Wmax: obroty bębna w 46 h chodu z zapasem, W0: obroty na końcu,
// przy których moment jest już za mały, żeby zegarek szedł (przyjęte; gdzie naprawdę stanie — wynik fizyki wychwytu).
export const MAINSPRING = {
  b: 1.5 * MM, t: 0.18 * MM, L: 460 * MM, barrelD: 14.5 * MM, E: 200e9,
  get k() { return this.E * this.b * this.t ** 3 / (12 * this.L); },    // N·m/rad
  W0: 1.5, Wmax: 46 * WHEELS.centre.zp / WHEELS.barrel.z + 0.6,         // obroty bębna
};
// sprawność jednego zazębienia przekładni chodu (przyjęta 0,9: tarcie zębów i czopów; razem 4 zazębienia ≈ 0,66)
export const MESH_EFF = 0.9;

// balans: wieniec z glucyduru [WIO: Ø 14,05 mm], ramiona, sprężyna włosowa; bezwładność liczona z wymiarów modelu,
// sztywność włosa — z częstotliwości 2,5 Hz [ETA]; dobroć Q [Q]
export const BALANCE = {
  ro: 14.05 / 2 * MM, ri: 13.0 / 2 * MM, h: 0.5 * MM, rho: 8300, arms: 3, armW: 0.6 * MM, armH: 0.35 * MM,
  Q: 300,
};
export function balanceInertia(B = BALANCE) {
  const rim = Math.PI * (B.ro ** 2 - B.ri ** 2) * B.h * B.rho, Jr = rim * (B.ro ** 2 + B.ri ** 2) / 2;
  const arm = B.ri * B.armW * B.armH * B.rho, Ja = B.arms * arm * B.ri ** 2 / 3;
  return { mass: rim + B.arms * arm, J: Jr + Ja };
}

// części mechanizmu wg [ETA] (numer pozycji, nazwy) i kolejność składania z karty: mechanizm naciągu i nastawiania,
// mechanizm podstawowy (przekładnia, bęben, naciąg), wychwyt i balans, potem tarcza, wskazówki i koperta
export const PARTS = [
  { id: 'mainplate', pos: '1', en: 'Main plate, jewelled', pl: 'Płyta główna z kamieniami', step: 'keyless' },
  { id: 'settingLever', pos: '2', en: 'Setting lever', pl: 'Dźwignia nastawiania', step: 'keyless' },
  { id: 'windingPinion', pos: '3', en: 'Winding pinion', pl: 'Zębnik naciągu', step: 'keyless' },
  { id: 'slidingPinion', pos: '4', en: 'Sliding pinion', pl: 'Sprzęgiełko', step: 'keyless' },
  { id: 'stem', pos: '5', en: 'Winding stem', pl: 'Wałek naciągu', step: 'keyless' },
  { id: 'yoke', pos: '6', en: 'Yoke', pl: 'Jarzmo', step: 'keyless' },
  { id: 'yokeSpring', pos: '7', en: 'Yoke spring', pl: 'Sprężyna jarzma', step: 'keyless' },
  { id: 'settingWheel', pos: '8', en: 'Setting wheel', pl: 'Koło nastawcze', step: 'keyless' },
  { id: 'interSetting', pos: '9', en: 'Intermediate setting wheel', pl: 'Pośrednie koło nastawcze', step: 'keyless' },
  { id: 'minuteWheel', pos: '10', en: 'Minute wheel', pl: 'Koło zmianowe', step: 'keyless' },
  { id: 'jumper', pos: '11', en: 'Setting lever jumper', pl: 'Zapadka dźwigni nastawiania', step: 'keyless' },
  { id: 'escape', pos: '12', en: 'Escape wheel', pl: 'Koło wychwytowe', step: 'train' },
  { id: 'third', pos: '13', en: 'Third wheel', pl: 'Koło trzecie', step: 'train' },
  { id: 'fourth', pos: '14', en: 'Second wheel', pl: 'Koło sekundowe', step: 'train' },
  { id: 'centre', pos: '15', en: 'Centre wheel', pl: 'Koło środkowe', step: 'train' },
  { id: 'trainBridge', pos: '16', en: 'Train wheel bridge, jewelled', pl: 'Mostek przekładni z kamieniami', step: 'train', screws: 2 },
  { id: 'barrel', pos: '17', en: 'Movement barrel complete', pl: 'Bęben ze sprężyną napędową', step: 'train' },
  { id: 'barrelBridge', pos: '18', en: 'Barrel bridge, jewelled', pl: 'Mostek bębna', step: 'train', screws: 3 },
  { id: 'crownWheel', pos: '20', en: 'Crown wheel', pl: 'Koło koronowe', step: 'train', screws: 1 },
  { id: 'clickSpring', pos: '21', en: 'Click spring', pl: 'Sprężyna zapadki', step: 'train' },
  { id: 'click', pos: '22', en: 'Click', pl: 'Zapadka', step: 'train', screws: 1 },
  { id: 'ratchet', pos: '23', en: 'Ratchet wheel', pl: 'Koło naciągowe', step: 'train', screws: 1 },
  { id: 'cannon', pos: '24', en: 'Driver cannon pinion', pl: 'Ćwiertnik', step: 'escapement' },
  { id: 'fork', pos: '25', en: 'Pallet fork', pl: 'Kotwica', step: 'escapement' },
  { id: 'palletBridge', pos: '26', en: 'Pallet bridge, jewelled', pl: 'Mostek kotwicy', step: 'escapement', screws: 2 },
  { id: 'balance', pos: '27', en: 'Balance with hairspring', pl: 'Balans ze sprężyną włosową', step: 'escapement' },
  { id: 'balanceCock', pos: '28', en: 'Balance bridge with regulator', pl: 'Mostek balansu z regulatorem', step: 'escapement', screws: 1 },
  { id: 'hourWheel', pos: '29', en: 'Hour wheel', pl: 'Koło godzinowe', step: 'dial' },
  { id: 'dial', pos: '—', en: 'Dial', pl: 'Tarcza', step: 'dial' },
  { id: 'hourHand', pos: '—', en: 'Hour hand', pl: 'Wskazówka godzinowa', step: 'dial' },
  { id: 'minuteHand', pos: '—', en: 'Minute hand', pl: 'Wskazówka minutowa', step: 'dial' },
  { id: 'secondHand', pos: '—', en: 'Small seconds hand', pl: 'Wskazówka sekundowa', step: 'dial' },
  { id: 'case', pos: '—', en: 'Case (glass, display back)', pl: 'Koperta (szkło, przeszklony dekiel)', step: 'case' },
  { id: 'crownKnob', pos: '—', en: 'Crown', pl: 'Koronka', step: 'case' },
];
export const STEPS = {
  keyless: { en: 'Winding and setting', pl: 'Naciąg i nastawianie' },
  train: { en: 'Going train and barrel', pl: 'Przekładnia chodu i bęben' },
  escapement: { en: 'Escapement and balance', pl: 'Wychwyt i balans' },
  dial: { en: 'Dial and hands', pl: 'Tarcza i wskazówki' },
  case: { en: 'Case', pl: 'Koperta' },
};

// położenia osi na płycie (m): koło środkowe w (0, 0); bęben, trzecie, sekundowe, wychwytowe, kotwica, balans — z odległości
// zazębień; sekundnik na godzinie 9 (−x); wychwyt i balans w stronę godziny 7 (przyjęte, jak na zdjęciach 6497)
const dist = (m, a, b) => m * (a + b) / 2;
function circleIntersect([x0, y0], r0, [x1, y1], r1, pickLower = true) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy), a = (r0 * r0 - r1 * r1 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r0 * r0 - a * a));
  const mx = x0 + a * dx / d, my = y0 + a * dy / d, p1 = [mx + h * dy / d, my - h * dx / d], p2 = [mx - h * dy / d, my + h * dx / d];
  return (p1[1] < p2[1]) === pickLower ? p1 : p2;
}
export function layout() {
  const W = WHEELS, P = {};
  P.centre = [0, 0];
  const aB = dist(W.barrel.m, W.barrel.z, W.centre.zp), angB = 62 * D2R;
  P.barrel = [aB * Math.cos(angB), aB * Math.sin(angB)];
  const a3 = dist(W.centre.m, W.centre.z, W.third.zp), a4 = dist(W.third.m, W.third.z, W.fourth.zp);
  P.fourth = [-10.9 * MM, 0];                                   // sekundnik na godzinie 9
  P.third = circleIntersect(P.centre, a3, P.fourth, a4, false); // trzecie koło nad linią środek — sekundnik
  const ae = dist(W.fourth.m, W.fourth.z, W.escape.zp), angE = -58 * D2R;
  P.escape = [P.fourth[0] + ae * Math.cos(angE), P.fourth[1] + ae * Math.sin(angE)];
  P.balance = [-3.4 * MM, -10.6 * MM];
  // naciąg: koło koronowe zazębia się z kołem naciągowym (na osi bębna) — w stronę wałka (oś x)
  const aR = dist(W.ratchet.m, W.ratchet.z, W.crown.z), angR = -52 * D2R;
  P.crownWheel = [P.barrel[0] + aR * Math.cos(angR), P.barrel[1] + aR * Math.sin(angR)];
  // wskazania pod tarczą: koło zmianowe przy ćwiertniku (koło godzinowe na osi środka)
  const aM = dist(W.minute.m, W.minute.z, W.cannon.z), angM = -128 * D2R;
  P.minuteWheel = [aM * Math.cos(angM), aM * Math.sin(angM)];
  P.settingWheel = [P.minuteWheel[0] + dist(W.setting.m, W.setting.z, W.minute.z) * Math.cos(-20 * D2R), P.minuteWheel[1] + dist(W.setting.m, W.setting.z, W.minute.z) * Math.sin(-20 * D2R)];
  P.stemY = 0;   // wałek naciągu wzdłuż osi x (godzina 3)
  return P;
}

// wysokości (z od strony tarczy płyty, m) — przyjęte. Koła, które nachodzą na siebie w rzucie na płytę, muszą leżeć na
// różnych wysokościach: koło środkowe pod bębnem, trzecie nad wieńcem bębna, sekundowe niżej (zazębia zębnik wychwytu),
// koło wychwytowe najwyżej z kół przekładni (nachodzi na środkowe, trzecie i sekundowe); kotwica nad kołem wychwytowym
// (palety sięgają w dół do jego zębów), balans nad kotwicą, mostki nad balansem (wieniec balansu wchodzi pod mostek
// przekładni), mostek balansu na wierzchu. Strona tarczy (z < 0): naciąg i nastawianie, przekładnia wskazań, tarcza.
export const Z = {
  plate0: 0, plate1: 1.35 * MM,
  centre: 1.55 * MM, barrel0: 1.85 * MM, barrel1: 3.45 * MM, barrelTeeth: 2.0 * MM, third: 2.45 * MM, fourth: 2.05 * MM,
  escape: 2.85 * MM, fork: 3.12 * MM, safety0: 2.84 * MM, safety1: 2.96 * MM, stones0: 2.7 * MM, stones1: 3.2 * MM, roller: 3.35 * MM, balance: 3.55 * MM,
  hairspring: 3.85 * MM, bridge0: 3.9 * MM, bridge1: 4.6 * MM, cock0: 4.3 * MM, cock1: 5.0 * MM, ratchet: 4.6 * MM,
  keyless: -0.25 * MM, stem: 0.7 * MM, minuteWheel: -0.3 * MM, hourWheel: -0.5 * MM, dial0: -1.0 * MM, dial1: -0.65 * MM,
  hour: -1.15 * MM, minute: -1.35 * MM, second: -1.15 * MM,
};
