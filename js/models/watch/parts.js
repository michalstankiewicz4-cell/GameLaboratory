// WatchKit — części mechanizmu ETA/Unitas 6497-1 i koperty: płyta, mostki z filarami i śrubami, kamienie, przekładnia
// chodu (koła i zębniki ClockKit z zarysem ewolwentowym MechKit), bęben ze sprężyną (zwoje ClockKit), naciąg (wałek,
// zębniki, dźwignie, koło koronowe, koło naciągowe, zapadka), wychwyt kotwicowy (koło, kotwica z paletami, balans ze
// sprężyną włosową — obrysy z fizyki: js/behaviors/land/mech/lever-escapement.js), przekładnia wskazań, tarcza ze
// wskazówkami, koperta bez bransolety. Bez DOM poza teksturą tarczy (płótno — tylko w przeglądarce).
// Układ: płaszczyzna płyty xy (koło środkowe w 0, x — w stronę koronki), z od strony tarczy ku mostkom; metry.
//   const mv = buildMovement()   → { root, parts: [{ id, obj, spin, side, home }], byId, rig, G, L }
// obj — część w położeniu złożonym (rodzic: root), spin — grupa obracana przez fizykę (oś części w jej początku).
import * as THREE from '../../../vendor/three/three.module.js';
import { TAU, mesh, circle, slab, cylZ, materials, canvasTex } from '../mech/common.js';
import { involuteOutline } from '../mech/teeth.js';
import { clockWheel, pinion, hand, mainspringCoil } from '../mech/clock/index.js';
import { leverGeometry } from '../../behaviors/land/mech/lever-escapement.js';
import { MM, MOVEMENT, WHEELS, MAINSPRING, BALANCE, PARTS, Z, layout } from './data.js';

/* ---------------- materiały ---------------- */
// metal z połyskiem: kolor, chropowatość, lakier (clearcoat)
const metal = (color, rough, coat = 0) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: rough, clearcoat: coat, clearcoatRoughness: 0.12 });
let WM = null;
export function watchMaterials() {
  if (WM) return WM;
  const M = materials();
  WM = {
    roseGilt: metal(0xdc9b76, 0.3, 0.2),    // płyta: pozłacana na różowo (miedziany odcień)
    gilt: metal(0xe6c178, 0.24, 0.25),      // mostki: pozłacane
    gold: metal(0xf2c862, 0.16, 0.35),      // koła przekładni chodu: złocone
    brass: M.brassP,                        // koła naciągu i wskazań: mosiądz
    steel: M.steelP,                        // zębniki, osie, wałek, koło wychwytowe, kotwica: stal polerowana
    blued: M.blued,                         // śruby, wskazówki, sprężynki: stal oksydowana na niebiesko
    black: metal(0x17191c, 0.07, 0.6),      // dźwignie i zapadka: stal polerowana na czarno
    ruby: M.ruby,                           // kamienie, palety, kołek impulsowy
    glucydur: metal(0xd9b46c, 0.22, 0.2),   // balans: brąz berylowy
    hair: metal(0xc8ccd2, 0.3, 0.1),        // sprężyna włosowa (stop niemagnetyczny)
    spring: M.springBlue,                   // sprężyna napędowa (hartowana, niebieska)
    caseSteel: metal(0xd4d7db, 0.14, 0.4),  // koperta: stal polerowana
    sapphire: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.02, transmission: 1, ior: 1.77, thickness: 0.0012, transparent: true, opacity: 1, depthWrite: false }),
  };
  // zdobienia (tylko w przeglądarce — tekstury z płótna): mostki — paski genewskie, płyta — perlage
  if (typeof document !== 'undefined') {
    WM.gilt.normalMap = cotesDeGeneve(); WM.gilt.normalScale.set(0.8, 0.8);
    WM.roseGilt.normalMap = perlage(); WM.roseGilt.normalScale.set(0.45, 0.45);
  }
  return WM;
}

/* ---------------- zdobienia: mapy normalnych z pola wysokości ---------------- */
// Wysokości pola nie są głębokością rowków (ta ma ułamki mikrometra): wyrażają, jak szlif rozprasza światło — nachylenia
// mikrorys rzędu kilku stopni. Współrzędne tekstury części płaskich (slab) to metry × 25 — jeden kafel tekstury = 40 mm płyty, więc wzór jest ciągły
// na wszystkich mostkach (jak paski prowadzone przez cały mechanizm naraz).
const TILE = 0.04;
function normalTex(N, height) {
  const h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = height(x / N, y / N);
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), img = g.createImageData(N, N), px = TILE / N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const hx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) / (2 * px), hy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) / (2 * px);
    const l = Math.hypot(hx, hy, 1), o = (y * N + x) * 4;
    img.data[o] = (-hx / l * 0.5 + 0.5) * 255; img.data[o + 1] = (hy / l * 0.5 + 0.5) * 255; img.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.userData.owned = true;
  return t;
}
// paski genewskie: pasy 2,5 mm, każdy szlifowany krawędzią obracającej się tarczy — przekrój lekko wypukły i łuki śladu
// tarczy (okręgi o środkach na osi pasa przed nim); wysokości w metrach (mikrometry)
function cotesDeGeneve() {
  const w = 2.5e-3, n = Math.round(TILE / w), R = 1.9e-3, lam = 0.25e-3;
  return normalTex(512, (u, v) => {
    const x = u * TILE, y = v * TILE, k = Math.floor(x / w), xc = (k + 0.5) * w, dx = x - xc;
    const profile = 150e-6 * (1 - (2 * dx / w) ** 2);
    const cy = Math.round(y / (0.9 * w)) * 0.9 * w + R, ring = 2.5e-6 * Math.sin(Math.hypot(dx, y - cy) / lam * Math.PI * 2);
    void n; return profile + ring;
  });
}
// perlage: zachodzące na siebie kółka Ø 1 mm w rzędach (każdy następny przykrywa poprzedni), w kółku spiralny ślad
// szlifu — wysokość od środka (stożek) i drobne pierścienie
function perlage() {
  const d = 1.0e-3, step = 0.7e-3, n = Math.round(TILE / step), lam = 0.12e-3;
  return normalTex(1024, (u, v) => {
    const x = u * TILE, y = v * TILE;
    let best = 0, top = -1;
    for (let j = Math.floor(y / step) - 1; j <= Math.floor(y / step) + 1; j++) for (let i = Math.floor(x / step) - 1; i <= Math.floor(x / step) + 1; i++) {
      const cx = ((i + (j % 2 ? 0.5 : 0)) % n + n) % n * step, cy = ((j % n) + n) % n * step;
      let ddx = x - cx, ddy = y - cy; ddx -= Math.round(ddx / TILE) * TILE; ddy -= Math.round(ddy / TILE) * TILE;
      const r = Math.hypot(ddx, ddy), order = ((j % n) + n) % n * n + ((i % n) + n) % n;
      if (r < d / 2 && order > top) { top = order; best = 30e-6 * (1 - 2 * r / d) + 2e-6 * Math.sin((r + Math.atan2(ddy, ddx) * lam / (Math.PI * 2)) / lam * Math.PI * 2); }
    }
    return best;
  });
}

/* ---------------- pomocnicze ---------------- */
const P2 = (x, y) => new THREE.Vector2(x, y);
// otoczka wypukła punktów (łańcuch monotoniczny), przeciwnie do zegara
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
// obrys z otoczki okręgów [x, y, r] (mostki): punkty okręgów co 10°, otoczka
const circleHull = (cs, n = 36) => hull(cs.flatMap(([x, y, r]) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i * TAU / n), y + r * Math.sin(i * TAU / n)])));
const shapeOf = (pts) => new THREE.Shape(pts.map(([x, y]) => P2(x, y)));
// scalenie geometrii w jedną (bez indeksów): pozycje, normalne, UV — jedna siatka z kilku brył (łeb śruby ze szczeliną)
function merge(geos) {
  const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g)), out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    if (!parts.every((g) => g.attributes[name])) continue;
    const n = parts[0].attributes[name].itemSize, arr = new Float32Array(parts.reduce((a, g) => a + g.attributes[name].count * n, 0));
    let o = 0; for (const g of parts) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, n));
  }
  return out;
}
// pierścień z profilu (r, z) obrotowy wokół osi z — kamienie, rurki, koperta
const lathe = (prof, seg = 32) => new THREE.LatheGeometry(prof.map(([r, z]) => P2(r, z)), seg).rotateX(Math.PI / 2);
// kamień łożyskowy (rubin) z otworem: górna powierzchnia w z, wysokość h, oliwka (wgłębienie na olej) od góry
function jewel(x, y, z, { r = 0.5 * MM, h = 0.22 * MM, hole = 0.09 * MM, down = false } = {}) {
  const s = down ? -1 : 1, prof = [[hole, z - s * h], [r, z - s * h], [r, z - s * 0.03 * MM], [r * 0.82, z], [hole * 1.8, z - s * 0.05 * MM], [hole, z - s * 0.08 * MM], [hole, z - s * h]];
  const m = mesh(lathe(down ? prof.slice().reverse() : prof, 24), watchMaterials().ruby, false); m.position.set(x, y, 0); m.name = 'jewel'; return m;
}
// śruba: trzon i łeb z nacięciem (jedna siatka), łeb na wysokości z (spód łba), oś wzdłuż +z
function screw(x, y, z, { r = 0.8 * MM, h = 0.32 * MM, shank = 1.2 * MM, mat = 'blued' } = {}) {
  const slotW = r * 0.22, half = (sg) => { const s = new THREE.Shape(); s.absarc(0, 0, r, sg > 0 ? -Math.asin(slotW / 2 / r) : Math.PI - Math.asin(slotW / 2 / r), sg > 0 ? Math.PI + Math.asin(slotW / 2 / r) : TAU + Math.asin(slotW / 2 / r), false); return s; };
  // łeb: dolna część pełna, górna — dwie połówki rozdzielone nacięciem (rzut obrysu przesunięty o pół szczeliny)
  const top = [1, -1].map((sg) => { const sh = new THREE.Shape(); const a0 = Math.asin(slotW / 2 / r); if (sg > 0) { sh.moveTo(-Math.cos(a0) * r, slotW / 2); sh.absarc(0, 0, r, Math.PI - a0, a0, true); } else { sh.moveTo(Math.cos(a0) * r, -slotW / 2); sh.absarc(0, 0, r, -a0, -Math.PI + a0, true); } sh.closePath(); return new THREE.ExtrudeGeometry(sh, { depth: h * 0.5, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, z + h * 0.5); });
  const base = new THREE.CylinderGeometry(r, r, h * 0.5, 24).rotateX(Math.PI / 2).translate(0, 0, z + h * 0.25);
  const sh = new THREE.CylinderGeometry(r * 0.45, r * 0.45, shank + h * 0.25, 12).rotateX(Math.PI / 2).translate(0, 0, z - shank / 2 + h * 0.125);   // trzon wchodzi w łeb (bez denka w płaszczyźnie spodu łba)
  void half;
  const m = mesh(merge([base, ...top, sh]), watchMaterials()[mat]); m.position.set(x, y, 0); m.name = 'screw'; return m;
}
// oś z czopami: korpus między czopami (promień r), czopy (cieńsze) do kamieni w płycie i mostku — z0, z1: końce czopów
function staff(z0, z1, r, { piv = 0.25 * MM, rp = 0.08 * MM } = {}) {
  const W = watchMaterials(), g = new THREE.Group(); g.name = 'staff';
  const body = mesh(cylZ(r, z1 - z0 - 2 * piv + 0.02 * MM, 12), W.steel); body.position.z = (z0 + z1) / 2; body.name = 'arbor'; g.add(body);
  for (const zz of [z0 + piv / 2, z1 - piv / 2]) { const c = mesh(cylZ(rp, piv + 0.02 * MM, 8), W.steel); c.position.z = zz; c.name = 'pivot'; g.add(c); }
  return g;
}
const group = (name, ...kids) => { const g = new THREE.Group(); g.name = name; kids.forEach((k) => k && g.add(k)); return g; };

/* ---------------- układ i geometria wychwytu ---------------- */
// rama wychwytu: oś koła wychwytowego E, oś y w stronę balansu (jak w fizyce: E w 0, kotwica A i balans B na osi y)
export function escapementFrame(L = layout()) {
  const dx = L.balance[0] - L.escape[0], dy = L.balance[1] - L.escape[1], EB = Math.hypot(dx, dy), psi = Math.atan2(-dx, dy);
  const G = leverGeometry({ EB });
  const toPlate = ([x, y]) => [L.escape[0] + x * Math.cos(psi) - y * Math.sin(psi), L.escape[1] + x * Math.sin(psi) + y * Math.cos(psi)];
  return { G, psi, EB, toPlate, A: toPlate(G.A), B: toPlate(G.B), E: L.escape };
}

/* ---------------- obrysy kół, które nachodzą na siebie (do mostków i filarów) ---------------- */
// [x, y, r, z0, z1] — przestrzeń, której filary mostków nie mogą przeciąć
function keepOut(L, F) {
  const W = WHEELS, ra = (w) => w.m * (w.z + 2) / 2;
  return [
    [...L.barrel, MAINSPRING.barrelD / 2 + 0.15 * MM, Z.barrel0, Z.barrel1], [...L.centre, ra(W.centre) + 0.15 * MM, Z.plate1, Z.bridge0],
    [...L.third, ra(W.third) + 0.15 * MM, Z.plate1, Z.bridge0], [...L.fourth, ra(W.fourth) + 0.15 * MM, Z.plate1, Z.bridge0],
    [...F.E, F.G.Re + 0.15 * MM, Z.plate1, Z.bridge0], [...F.A, F.G.R + 0.6 * MM, Z.plate1, Z.bridge0], [...F.B, BALANCE.ro + 0.2 * MM, Z.plate1, Z.cock1],
  ];
}
// miejsca na filary mostków (generycznie): punkty płyty z dala od kół i balansu, najbliżej osi danego mostka
function feetFor(core, n, taken, L, F) {
  const ko = keepOut(L, F), Rmax = MOVEMENT.diameter / 2 - 1.1 * MM, cand = [];
  for (let x = -Rmax; x <= Rmax; x += 0.25 * MM) for (let y = -Rmax; y <= Rmax; y += 0.25 * MM) {
    if (Math.hypot(x, y) > Rmax) continue;
    if (ko.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r + 0.75 * MM)) continue;
    if (y > -1.4 * MM && y < 1.4 * MM && x > 12 * MM) continue;   // wałek naciągu
    if (taken.some(([tx, ty]) => Math.hypot(x - tx, y - ty) < 3.2 * MM)) continue;
    const d = Math.min(...core.map(([cx, cy]) => Math.hypot(x - cx, y - cy)));
    cand.push([x, y, d]);
  }
  cand.sort((a, b) => a[2] - b[2]);
  const out = [];
  for (const c of cand) { if (out.length >= n) break; if (out.some(([x, y]) => Math.hypot(c[0] - x, c[1] - y) < 4 * MM)) continue; out.push([c[0], c[1]]); }
  taken.push(...out);
  return out;
}

/* ---------------- części ---------------- */
function mainplate(L, F) {
  const W = watchMaterials(), R = MOVEMENT.diameter / 2, s = new THREE.Shape(); s.absarc(0, 0, R, 0, TAU, false);
  // wycięcie na wałek naciągu (od krawędzi przy godzinie 3)
    const cut = [[...L.centre, 0.62 * MM]];
  for (const [x, y] of [L.third, L.fourth, F.E, F.A, F.B]) cut.push([x, y, 0.52 * MM]);
  for (const [x, y, r] of cut) s.holes.push(circle(r, 24, x, y));
  // wycięcie na wałek: kształt bez prostokąta (prostokąt sięga za obwód) — odjęcie przez obrys z wcięciem
  const o = new THREE.Shape(); const a0 = Math.asin(0.75 * MM / R);
  o.moveTo(R * Math.cos(a0), R * Math.sin(a0)); o.absarc(0, 0, R, a0, TAU - a0, false); o.lineTo(9.0 * MM, -0.75 * MM); o.lineTo(9.0 * MM, 0.75 * MM); o.closePath();
  o.holes = s.holes;
  const g = group('mainplate', mesh(slab(o, Z.plate1 - Z.plate0, Z.plate0, 0.06 * MM, 96), W.roseGilt));
  // kamienie dolne (od strony płyty) — górna powierzchnia równo z płytą od strony mostków
  for (const [x, y] of [L.third, L.fourth, F.E, F.A, F.B]) g.add(jewel(x, y, Z.plate1 + 0.02 * MM));
  // kołki ograniczające kotwicę (stal, wbite w płytę): przekrój z fizyki, od płyty do poziomu kotwicy
  for (const poly of F.G.banking) {
    const c = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length], [0, 0]), r = Math.max(...poly.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1])));
    const [x, y] = F.toPlate(c), pin = mesh(cylZ(r, Z.fork + 0.12 * MM - Z.plate1, 12), W.steel); pin.position.set(x, y, (Z.plate1 + Z.fork + 0.12 * MM) / 2); pin.name = 'banking pin'; g.add(pin);
  }
  return g;
}
// mostek: obrys z okręgów wokół osi i filarów, płyta [Z0, Z1], kamienie w osiach, filary od płyty, śruby na filarach
// through — otwory na osie, które przechodzą przez mostek (wałek bębna pod koło naciągowe)
function bridge(name, mat, pivots, feet, Z0, Z1, { r = 1.5 * MM, footR = 1.1 * MM, jewels = pivots, through = [] } = {}) {
  const W = watchMaterials(), cs = [...pivots.map(([x, y, rr]) => [x, y, rr || r]), ...feet.map(([x, y]) => [x, y, footR])];
  const sh = shapeOf(circleHull(cs));
  for (const [x, y] of jewels) sh.holes.push(circle(0.52 * MM, 20, x, y));
  for (const [x, y, rr] of through) sh.holes.push(circle(rr, 24, x, y));
  for (const [x, y] of feet) sh.holes.push(circle(0.37 * MM, 12, x, y));
  const g = group(name, mesh(slab(sh, Z1 - Z0, Z0, 0.07 * MM, 24), W[mat]));
  for (const [x, y] of jewels) g.add(jewel(x, y, Z1 + 0.02 * MM));
  for (const [x, y] of feet) {
    const p = mesh(cylZ(0.55 * MM, Z0 - Z.plate1, 16), W.steel); p.position.set(x, y, (Z.plate1 + Z0) / 2); p.name = 'pillar'; g.add(p);
    g.add(screw(x, y, Z1, { shank: Z1 - Z0 }));
  }
  return g;
}
// koło przekładni chodu na osi: koło (zęby, moduł, wysokość), zębnik (zęby, moduł koła napędzającego, od–do), oś z czopami
// (axisZ0, axisZ1 — końce czopów w kamieniach; null — koło bez osi, na śrubie). Oś tylko tam, gdzie nie ma koła ani
// zębnika (zębnik jest nacięty na osi — jedna bryła), czopy cieńsze na końcach.
function trainWheel(name, w, zWheel, pin, axisZ0, axisZ1, mat = 'gold') {
  const W = watchMaterials(), spin = group(`${name} (spin)`);
  const t = 0.18 * MM, hubT = 1.6;
  const wh = clockWheel({ z: w.z, m: w.m, t, mat: 'brassP', arms: w.arms ?? 4, bore: 0.18 * MM, hubMin: 0.55 * MM, rimMin: 0.45 * MM, armGap: 0.9 * MM, bevel: 0.015 * MM, hubT });
  wh.traverse((o) => { if (o.isMesh) o.material = W[mat]; }); wh.position.z = zWheel; spin.add(wh);
  const busy = [[zWheel - t * hubT / 2, zWheel + t * hubT / 2]];
  if (pin) { const p = pinion({ z: pin.z, m: pin.m, len: pin.z1 - pin.z0, bevel: 0.01 * MM }); p.position.z = (pin.z0 + pin.z1) / 2; spin.add(p); busy.push([pin.z0, pin.z1]); }
  if (axisZ0 != null && axisZ1 != null) {
    const piv = 0.22 * MM, a0 = axisZ0 + piv, a1 = axisZ1 - piv;
    busy.sort((a, b) => a[0] - b[0]);
    let z = a0;
    for (const [b0, b1] of [...busy, [a1, a1]]) {
      const e = Math.min(b0, a1);
      if (e - z > 0.05 * MM) { const ar = mesh(cylZ(0.17 * MM, e - z + 0.02 * MM, 12), W.steel); ar.position.z = (z + e) / 2; ar.name = 'arbor'; spin.add(ar); }
      z = Math.max(z, b1);
    }
    for (const zz of [axisZ0 + piv / 2, axisZ1 - piv / 2]) {
      if (busy.some(([b0, b1]) => zz + piv / 2 > b0 && zz - piv / 2 < b1)) continue;   // czop w zębniku albo piaście — nie osobno
      const c = mesh(cylZ(0.085 * MM, piv + 0.02 * MM, 8), W.steel); c.position.z = zz; c.name = 'pivot'; spin.add(c);
    }
  }
  return spin;
}

// koło wychwytowe: zęby ostre z fizyki (wierzchołek, czoło, grzbiet), wieniec z oknami, zębnik 7
function escapeWheel(F) {
  const W = watchMaterials(), G = F.G, z = G.z, p = G.p, Rr = Math.min(...G.tooth.map((q) => Math.hypot(q[0], q[1]))), pts = [];
  // ząb 0 z fizyki (wielokąt wypukły, przeciwnie do zegara): dwie stopy — wierzchołki najbliżej osi; obrys zęba idzie od
  // stopy o mniejszym kącie (czoło) po zewnętrznych wierzchołkach (narożnik spoczynkowy, pięta albo wierzchołek ostry) do
  // drugiej stopy (grzbiet) — ten sam obrys dla zęba ostrego i klubowego
  const T = G.tooth, n = T.length, rad = (q) => Math.hypot(q[0], q[1]), ang = (q) => Math.atan2(q[1], q[0]);
  const lowIdx = T.map((q, i) => [rad(q), i]).sort((a, b) => a[0] - b[0]).slice(0, 2).map((x) => x[1]);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), a0 = Math.PI / 2;
  const start = wrap(ang(T[lowIdx[0]]) - a0) < wrap(ang(T[lowIdx[1]]) - a0) ? lowIdx[0] : lowIdx[1], end = lowIdx[0] === start ? lowIdx[1] : lowIdx[0];
  const chain = []; for (let i = start; ; i = (i + 1) % n) { chain.push(T[i]); if (i === end) break; }
  const aFront = wrap(ang(chain[0]) - a0), aBack = wrap(ang(chain[chain.length - 1]) - a0);
  for (let k = 0; k < z; k++) {
    const a = k * p;
    for (const q of chain) { const c = Math.cos(a), s = Math.sin(a); pts.push(P2(q[0] * c - q[1] * s, q[0] * s + q[1] * c)); }
    for (let i = 1; i <= 3; i++) { const aa = a0 + a + aBack + (p + aFront - aBack) * i / 4; pts.push(P2(Rr * Math.cos(aa), Rr * Math.sin(aa))); }
  }
  // obrys przeciwnie do zegara: stopa czoła → wierzchołki zęba → stopa grzbietu → łuk stóp do następnego zęba
  const shape = new THREE.Shape(pts);
  const rim = Rr - 0.32 * MM, hub = 0.55 * MM, arms = 4;
  shape.holes.push(circle(0.17 * MM, 16));
  for (let k = 0; k < arms; k++) {
    const a0 = k * TAU / arms + 0.22, a1 = (k + 1) * TAU / arms - 0.22, ph = new THREE.Path();
    ph.moveTo(rim * Math.cos(a0), rim * Math.sin(a0)); ph.absarc(0, 0, rim, a0, a1, false); ph.lineTo(hub * Math.cos(a1 - 0.5), hub * Math.sin(a1 - 0.5)); ph.absarc(0, 0, hub, a1 - 0.5, a0 + 0.5, true); ph.closePath(); shape.holes.push(ph);
  }
  const t = 0.15 * MM, spin = group('escape wheel (spin)');
  const wm = mesh(slab(shape, t, Z.escape - t / 2, 0.012 * MM, 8), W.steel); wm.name = 'escape wheel'; spin.add(wm);
  const pn = pinion({ z: WHEELS.escape.zp, m: WHEELS.fourth.m, len: Z.escape - t / 2 - (Z.fourth - 0.2 * MM) - 0.02 * MM, bevel: 0.01 * MM }); pn.position.z = (Z.fourth - 0.2 * MM + Z.escape - t / 2 - 0.02 * MM) / 2; spin.add(pn);
  spin.add(staff(Z.plate1 - 0.1 * MM, Z.bridge0 + 0.1 * MM, 0.15 * MM));
  return spin;
}
// kotwica: korpus (stal) od osi do obu palet, ramię z widełkami i rogami, palety z rubinu (obrysy z fizyki), oś
function palletFork(F) {
  const W = watchMaterials(), G = F.G, spin = group('pallet fork (spin)'), t = 0.15 * MM, z0 = Z.fork - t / 2;
  const ext = (poly, zz, h, mat, name) => { const m = mesh(slab(shapeOf(poly), h, zz, 0.01 * MM, 4), mat); m.name = name; return m; };
  // korpus: otoczka piasty i grzbietów palet (część palety po stronie osi kotwicy)
  for (const S of [G.entry, G.exit]) {
    const back = S.poly.slice().sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1])).slice(0, 2);   // dwa wierzchołki bliżej osi
    const mid = S.poly.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]);
    const body = hull([...Array.from({ length: 12 }, (_, i) => [0.5 * MM * Math.cos(i * TAU / 12), 0.5 * MM * Math.sin(i * TAU / 12)]), ...back.map(([x, y]) => [x * 0.98 + mid[0] * 0.02, y * 0.98 + mid[1] * 0.02])]);
    spin.add(ext(body, z0, t, W.steel, 'pallet frame'));
    spin.add(ext(S.poly, Z.stones0, Z.stones1 - Z.stones0, W.ruby, S === G.entry ? 'entry pallet' : 'exit pallet'));
  }
  spin.add(ext(G.arm, z0, t, W.steel, 'lever'));
  for (const pr of G.prongs) spin.add(ext(pr, z0, t, W.steel, 'horn'));
  // nosek bezpieczeństwa: pod rogami, na wysokości tarczki bezpieczeństwa balansu (obrys z fizyki)
  if (G.dart) spin.add(ext(G.dart, Z.safety0, z0 - Z.safety0, W.steel, 'guard pin'));
  spin.add(staff(Z.plate1 - 0.1 * MM, Z.bridge0 + 0.1 * MM, 0.14 * MM));
  return spin;
}
// balans: wieniec, ramiona, oś, tarcza z kołkiem impulsowym (rubin, przekrój z fizyki); sprężyna włosowa osobno (nie obraca
// się jak sztywna bryła — wewnętrzny koniec z balansem, zewnętrzny w zaczepie mostka)
function balanceWheel(F) {
  const W = watchMaterials(), B = BALANCE, spin = group('balance (spin)'), G = F.G;
  const rim = mesh(lathe([[B.ri, Z.balance - B.h / 2], [B.ro, Z.balance - B.h / 2], [B.ro, Z.balance + B.h / 2], [B.ri, Z.balance + B.h / 2], [B.ri, Z.balance - B.h / 2]], 96), W.glucydur); rim.name = 'balance rim'; spin.add(rim);
  for (let k = 0; k < B.arms; k++) {
    const a = k * TAU / B.arms, s = new THREE.Shape(), w = B.armW / 2, r0 = 0.6 * MM, r1 = B.ri + 0.05 * MM;
    s.moveTo(-w, r0); s.lineTo(w, r0); s.lineTo(w, r1); s.lineTo(-w, r1); s.closePath();
    const m = mesh(slab(s, B.armH, Z.balance - B.armH / 2, 0.02 * MM, 4), W.glucydur); m.rotation.z = a; m.name = 'balance arm'; spin.add(m);
  }
  const hubM = mesh(cylZ(0.65 * MM, B.armH * 1.3, 24), W.glucydur); hubM.position.z = Z.balance; spin.add(hubM);
  spin.add(staff(Z.plate1 - 0.1 * MM, Z.cock0 + 0.1 * MM, 0.16 * MM));
  const roller = mesh(cylZ(1.25 * MM, 0.12 * MM, 32), W.steel); roller.position.z = Z.roller; roller.name = 'roller table'; spin.add(roller);
  // tarczka bezpieczeństwa z wycięciem naprzeciw kołka (wachlarze z fizyki — każdy osobną bryłą, razem obrys tarczki)
  if (G.safety) {
    const ring = new THREE.Shape(), rs = G.safetyR, c = -Math.PI / 2, nt = G.notch, rn = G.rn;
    ring.moveTo(rs * Math.cos(c + nt), rs * Math.sin(c + nt)); ring.absarc(0, 0, rs, c + nt, c + TAU - nt, false);
    ring.lineTo(rn * Math.cos(c - nt), rn * Math.sin(c - nt)); ring.absarc(0, 0, rn, c - nt, c + nt, false); ring.closePath();
    ring.holes.push(circle(0.17 * MM, 16));
    const sr = mesh(slab(ring, Z.safety1 - Z.safety0, Z.safety0, 0.01 * MM, 24), W.steel); sr.name = 'safety roller'; spin.add(sr);
  }
  // kołek impulsowy: przekrój z fizyki (G.pin wokół osi balansu), od tarczy w dół do poziomu widełek
  const pz0 = Z.fork - 0.04 * MM, pz1 = Z.roller - 0.06 * MM, pin = mesh(slab(shapeOf(G.pin), pz1 - pz0, pz0, 0.01 * MM, 4), W.ruby); pin.name = 'impulse jewel'; spin.add(pin);
  return spin;
}
// sprężyna włosowa: płaska spirala Archimedesa (ok. 13 zwojów) od tulejki do zaczepu; update(β) — skręt rozłożony wzdłuż
// sprężyny (wewnętrzny koniec obraca się z balansem, zewnętrzny stoi), siatka przeliczana na miejscu
function hairspring(endAngle = 0) {
  const W = watchMaterials(), r0 = 0.62 * MM, r1 = 3.1 * MM, turns = 13, a0 = endAngle - turns * TAU, N = turns * 48, h = 0.08 * MM, w = 0.03 * MM;
  const pos = new Float32Array((N + 1) * 4 * 3), idx = [];
  for (let i = 0; i < N; i++) { const a = i * 4, b = a + 4; for (const [p, q] of [[0, 1], [1, 2], [2, 3], [3, 0]]) idx.push(a + p, b + p, a + q, a + q, b + p, b + q); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const m = mesh(geo, W.hair, false); m.name = 'hairspring'; m.userData.noVolume = true;
  const update = (beta) => {
    for (let i = 0; i <= N; i++) {
      const f = i / N, r = r0 + (r1 - r0) * f, a = a0 + f * turns * TAU + beta * (1 - f), c = Math.cos(a), s = Math.sin(a);
      const o = i * 12;
      const rr = [r - w / 2, r + w / 2, r + w / 2, r - w / 2], zz = [Z.hairspring - h / 2, Z.hairspring - h / 2, Z.hairspring + h / 2, Z.hairspring + h / 2];
      for (let k = 0; k < 4; k++) { pos[o + k * 3] = rr[k] * c; pos[o + k * 3 + 1] = rr[k] * s; pos[o + k * 3 + 2] = zz[k]; }
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
  };
  update(0);
  const collet = mesh(cylZ(r0 - 0.02 * MM, h * 1.6, 16), W.steel); collet.position.z = Z.hairspring;
  return { mesh: m, collet, update, r1, turns };
}
// bęben: korpus z wieńcem 88 zębów, pokrywa, wałek z hakiem, sprężyna napędowa (zwoje ClockKit, setWind)
function barrel() {
  const W = watchMaterials(), w = WHEELS.barrel, r2 = MAINSPRING.barrelD / 2 - 0.25 * MM, r1 = 1.05 * MM, b = MAINSPRING.b;
  const drum = group('barrel drum (spin)');
  const o = involuteOutline(w.z, w.m, { backlash: 0.06 }), sh = new THREE.Shape(o.pts.map((p) => P2(-p.y, p.x))); sh.holes.push(circle(r2 + 0.2 * MM, 96));
  const tz0 = Z.barrel0, tz1 = Z.barrel0 + 0.3 * MM;
  drum.add(mesh(slab(sh, tz1 - tz0, tz0, 0.015 * MM, 6), W.brass));
  const wall = mesh(lathe([[r2, tz0], [r2 + 0.2 * MM, tz0], [r2 + 0.2 * MM, Z.barrel1], [r2, Z.barrel1], [r2, tz0]], 96), W.brass); wall.name = 'barrel wall'; drum.add(wall);
  const bottom = mesh(lathe([[r1 + 0.05 * MM, tz0], [r2, tz0], [r2, tz0 + 0.15 * MM], [r1 + 0.05 * MM, tz0 + 0.15 * MM], [r1 + 0.05 * MM, tz0]], 64), W.brass); bottom.name = 'barrel bottom'; drum.add(bottom);
  const lid = mesh(lathe([[r1 + 0.05 * MM, Z.barrel1 - 0.15 * MM], [r2, Z.barrel1 - 0.15 * MM], [r2, Z.barrel1], [r1 + 0.05 * MM, Z.barrel1], [r1 + 0.05 * MM, Z.barrel1 - 0.15 * MM]], 64), W.brass); lid.name = 'barrel cover'; drum.add(lid);
  const arbor = group('barrel arbor (spin)');
  const ar = mesh(cylZ(r1, Z.barrel1 - tz0 - 0.3 * MM, 24), W.steel); ar.position.z = (tz0 + Z.barrel1) / 2; arbor.add(ar);
  const ax = mesh(cylZ(0.5 * MM, Z.ratchet - Z.plate1, 16), W.steel); ax.position.z = (Z.plate1 + Z.ratchet) / 2; arbor.add(ax);
  const coil = mainspringCoil({ b, h: MAINSPRING.t, L: MAINSPRING.L, r1, r2, mat: W.spring, seg: 24 });
  coil.group.position.z = (tz0 + 0.15 * MM + Z.barrel1 - 0.15 * MM) / 2; coil.group.scale.z = (Z.barrel1 - tz0 - 0.34 * MM) / b;
  coil.group.userData.noVolume = true; drum.add(coil.group);
  return { drum, arbor, coil, lid };
}

// tarcza: posrebrzana, indeksy godzin, minutnik, mała sekunda na godzinie 9 (oś koła sekundowego); widziana od strony z < 0
// (godzina 12 w kierunku −y, godzina 3 w +x — koronka)
function dialTexture(L) {
  const R = MOVEMENT.diameter / 2, N = 2048;
  return canvasTex(N, N, (x) => {
    const s = N / (2 * R), X = (u) => N / 2 + u * s, Y = (v) => N / 2 + v * s;   // płótno: w dół = +y (patrz UV w dial())
    const gr = x.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2); gr.addColorStop(0, '#d9d6ce'); gr.addColorStop(1, '#c4c0b6'); x.fillStyle = gr; x.fillRect(0, 0, N, N);
    x.strokeStyle = '#11151f'; x.fillStyle = '#11151f'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const at = (cx, cy, a, r) => [X(cx + Math.sin(a) * r), Y(cy - Math.cos(a) * r)];   // kąt od godziny 12, zgodnie z zegarem
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, big = i % 5 === 0; x.lineWidth = big ? 14 : 4; const [x0, y0] = at(0, 0, a, R * (big ? 0.79 : 0.86)), [x1, y1] = at(0, 0, a, R * 0.92); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); }
    x.font = `600 ${Math.round(R * 0.14 * s)}px Georgia, serif`;
    ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'].forEach((t, i) => { if (i === 9 || i === 3) return; const [px, py] = at(0, 0, i / 12 * TAU, R * 0.68); x.fillText(t, px, py); });
    const [sx, sy] = L.fourth, sr = 3.9 * MM;
    x.lineWidth = 3; x.beginPath(); x.arc(X(sx), Y(sy), sr * s, 0, TAU); x.stroke();
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, big = i % 15 === 0; x.lineWidth = big ? 5 : 2; const [x0, y0] = at(sx, sy, a, sr * (big ? 0.78 : 0.88)), [x1, y1] = at(sx, sy, a, sr); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); }
    x.font = `500 ${Math.round(R * 0.06 * s)}px Georgia, serif`;
    ['60', '15', '30', '45'].forEach((t, i) => { const [px, py] = at(sx, sy, i / 4 * TAU, sr * 0.6); x.fillText(t, px, py); });
  }).t;
}
function dial(L) {
  const W = watchMaterials(), R = MOVEMENT.diameter / 2 + 0.2 * MM, s = new THREE.Shape(); s.absarc(0, 0, R, 0, TAU, false);
  s.holes.push(circle(0.75 * MM, 20, 0, 0), circle(0.45 * MM, 16, ...L.fourth));
  const geo = slab(s, Z.dial1 - Z.dial0, Z.dial0, 0.04 * MM, 128), pa = geo.attributes.position, uv = geo.attributes.uv;
  const nm = geo.attributes.normal;
  // przód i tył: współrzędne z rzutu na płytę; boki — z dodatkiem wysokości (krawędź tarczy, bez rozciągnięcia do zera)
  for (let i = 0; i < uv.count; i++) { const side = Math.abs(nm.getZ(i)) < 0.5, dz = side ? (pa.getZ(i) - Z.dial0) / R : 0; uv.setXY(i, (pa.getX(i) / R + 1) / 2 + dz * Math.sign(pa.getX(i) || 1), (1 - pa.getY(i) / R) / 2 + dz); }
  const mat = typeof document === 'undefined' ? new THREE.MeshPhysicalMaterial({ color: 0xe8e5de }) : new THREE.MeshPhysicalMaterial({ map: dialTexture(L), roughness: 0.5, metalness: 0, clearcoat: 0.2 });
  W.dial = mat;
  // nóżki tarczy (wchodzą w płytę): dwie, przy godzinie 2 i 8
  const g = group('dial', mesh(geo, mat));
  for (const a of [0.35, Math.PI + 0.7]) { const f = mesh(cylZ(0.25 * MM, Z.plate0 + 0.5 * MM - Z.dial1, 10), W.brass); f.position.set(15.5 * MM * Math.cos(a), 15.5 * MM * Math.sin(a), (Z.dial1 + Z.plate0 + 0.5 * MM) / 2); g.add(f); }
  return g;
}
// wskazówka zegarka: ClockKit hand w skali zegarka, obrócona tak, by przy kącie 0 wskazywała godzinę 12 (−y)
function watchHand(len, w, tail, kind, z) {
  const h = hand(len, w, tail, kind, 0, { hole: 0.25 * MM, boss: 0.5 * MM, bossT: 0.25 * MM, thick: 0.08 * MM, bevel: 0.01 * MM });
  const g = group('hand', h); h.rotation.z = Math.PI; h.position.z = z; return g;
}

// koperta: korpus z uszami (jedna siatka), szkło szafirowe od tarczy, dekiel z przeszkleniem, koronka; bez bransolety
function watchCase() {
  const W = watchMaterials(), ri = MOVEMENT.diameter / 2 + 0.3 * MM, ro = 21.2 * MM, zt = -3.0 * MM, zb = 5.6 * MM;
  const mid = lathe([[ri, zt + 0.6 * MM], [19.4 * MM, zt + 0.6 * MM], [19.4 * MM, zt], [20.6 * MM, zt], [ro, zt + 0.8 * MM], [ro, zb - 0.8 * MM], [20.4 * MM, zb], [ri, zb], [ri, zt + 0.6 * MM]], 128);
  const lugs = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const s = new THREE.Shape(), x0 = sx * 8.6 * MM, x1 = sx * 11.4 * MM;
    s.moveTo(x0, sy * 18.5 * MM); s.lineTo(x1, sy * 18.5 * MM); s.lineTo(x1, sy * 25.5 * MM); s.quadraticCurveTo((x0 + x1) / 2, sy * 26.3 * MM, x0, sy * 25.5 * MM); s.closePath();
    lugs.push(new THREE.ExtrudeGeometry(sx * sy > 0 ? s : new THREE.Shape(s.getPoints(8).reverse()), { depth: 4.2 * MM, bevelEnabled: true, bevelThickness: 0.3 * MM, bevelSize: 0.3 * MM, bevelOffset: -0.3 * MM, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -1.6 * MM));
  }
  const body = mesh(merge([mid, ...lugs]), W.caseSteel); body.name = 'case middle';
  const glass = mesh(lathe([[0, zt - 0.6 * MM], [19.2 * MM, zt - 0.6 * MM], [19.35 * MM, zt + 0.55 * MM], [0, zt + 0.55 * MM]], 96), W.sapphire, false); glass.name = 'crystal'; glass.renderOrder = 2;
  const backRing = mesh(lathe([[16.2 * MM, zb], [20.2 * MM, zb], [20.2 * MM, zb + 1.0 * MM], [16.2 * MM, zb + 1.0 * MM], [16.2 * MM, zb]], 96), W.caseSteel); backRing.name = 'case back';
  const backGlass = mesh(lathe([[0, zb + 0.15 * MM], [16.2 * MM, zb + 0.15 * MM], [16.2 * MM, zb + 0.85 * MM], [0, zb + 0.85 * MM]], 64), W.sapphire, false); backGlass.name = 'display back'; backGlass.renderOrder = 2;
  return group('case', body, glass, backRing, backGlass);
}
// koronka z radełkowaniem i tuleją (na końcu wałka, oś x)
function crownKnob() {
  const W = watchMaterials(), pts = [];
  const prof = [[0, 0], [1.0 * MM, 0], [1.0 * MM, 0.9 * MM], [2.6 * MM, 1.1 * MM], [2.7 * MM, 3.6 * MM], [2.3 * MM, 3.9 * MM], [0, 3.9 * MM]];
  for (const [r, z] of prof) pts.push(P2(r, z));
  const g = new THREE.LatheGeometry(pts, 40).rotateZ(-Math.PI / 2);   // oś wzdłuż +x
  return group('crown', mesh(g, W.caseSteel));
}

/* ---------------- naciąg i nastawianie (strona tarczy) ---------------- */
// dźwignie z płaskiej stali (obrys z punktów w mm), na wysokości z (górna powierzchnia od strony płyty)
function lever(name, ptsMM, z, t, mat = 'black') {
  const m = mesh(slab(shapeOf(ptsMM.map(([x, y]) => [x * MM, y * MM])), t, z - t, 0.02 * MM, 8), watchMaterials()[mat]); m.name = name; return m;
}

/* ---------------- mechanizm ---------------- */
export function buildMovement() {
  const W = watchMaterials(), L = layout(), F = escapementFrame(L), root = group('ETA 6497-1');
  const parts = [], byId = {}, rig = {};
  const add = (id, obj, { spin = null, side = 'top', axis = [0, 0] } = {}) => {
    const def = PARTS.find((p) => p.id === id);
    obj.name = def ? def.en : id; obj.userData.partId = id;
    obj.traverse((o) => { o.userData.partId = id; });
    root.add(obj);
    const p = { id, obj, spin, side, axis, def, home: { position: obj.position.clone(), quaternion: obj.quaternion.clone() } };
    parts.push(p); byId[id] = p; return p;
  };
  const at = (x, y, ...kids) => { const g = group('', ...kids); g.position.set(x, y, 0); return g; };
  const taken = [];

  add('mainplate', mainplate(L, F), { side: 'both' });

  // ---- naciąg i nastawianie (strona tarczy i wycięcie w płycie) ----
  const stemG = group('stem');
  { const st = mesh(cylZ(0.42 * MM, 11.5 * MM, 16).rotateY(Math.PI / 2), W.steel); st.position.set(15.0 * MM, 0, Z.stem); stemG.add(st);
    const sq = mesh(new THREE.BoxGeometry(2.2 * MM, 0.62 * MM, 0.62 * MM), W.steel); sq.position.set(12.3 * MM, 0, Z.stem); stemG.add(sq); }
  // zębnik naciągu i sprzęgiełko — na kwadracie wałka, w wycięciu płyty
  const windP = group('winding pinion'); { const p = pinion({ z: 16, m: 0.12 * MM, len: 1.1 * MM, bevel: 0.01 * MM }); p.rotation.y = Math.PI / 2; p.position.set(15.6 * MM, 0, Z.stem); windP.add(p); }
  const slideP = group('sliding pinion'); { const p = mesh(cylZ(0.62 * MM, 1.6 * MM, 12).rotateY(Math.PI / 2), W.steel); p.position.set(14.0 * MM, 0, Z.stem); slideP.add(p); }
  const kz = Z.keyless, kt = 0.25 * MM;
  add('settingLever', lever('setting lever', [[9.0, -4.6], [13.6, -2.4], [14.2, -1.2], [13.4, -0.9], [12.4, -1.8], [8.6, -3.6]], 0, kt), { side: 'dial' });
  add('windingPinion', windP, { side: 'dial' });
  add('slidingPinion', slideP, { side: 'dial' });
  add('stem', stemG, { side: 'dial' });
  add('yoke', lever('yoke', [[13.9, 1.2], [14.6, 1.0], [12.0, 5.8], [10.4, 7.6], [9.6, 7.1], [11.3, 5.2]], 0, kt), { side: 'dial' });
  add('yokeSpring', lever('yoke spring', [[8.0, 9.6], [12.2, 6.4], [12.6, 6.9], [8.6, 10.3]], 0, 0.15 * MM, 'blued'), { side: 'dial' });
  // koła nastawcze i koło zmianowe (przekładnia wskazań: ćwiertnik 12 → koło zmianowe 36 / 10 → koło godzinowe 40)
  const mw = WHEELS.minute, sw = WHEELS.setting;
  const settingW = trainWheel('setting wheel', { z: sw.z, m: sw.m, arms: 0 }, kz, null, null, null, 'brass');
  add('settingWheel', at(...L.settingWheel, settingW), { side: 'dial', spin: settingW, axis: L.settingWheel });
  const inter = [L.settingWheel[0] + 3.4 * MM, L.settingWheel[1] + 1.6 * MM];
  const interW = trainWheel('intermediate setting wheel', { z: 14, m: sw.m, arms: 0 }, kz, null, null, null, 'brass');
  add('interSetting', at(...inter, interW), { side: 'dial', spin: interW, axis: inter });
  const minuteW = trainWheel('minute wheel', { z: mw.z, m: mw.m, arms: 0 }, Z.minuteWheel, { z: mw.zp, m: mw.mp, z0: Z.hourWheel - 0.12 * MM, z1: Z.minuteWheel - 0.1 * MM }, Z.hourWheel - 0.25 * MM, Z.plate0 - 0.02 * MM, 'brass');
  add('minuteWheel', at(...L.minuteWheel, minuteW), { side: 'dial', spin: minuteW, axis: L.minuteWheel });
  add('jumper', lever('setting lever jumper', [[5.0, -9.4], [9.2, -7.4], [9.0, -6.8], [4.6, -8.8]], 0, 0.15 * MM, 'blued'), { side: 'dial' });
  // śruby dźwigni naciągu (od strony tarczy: łeb pod dźwignią, trzon w górę — w płytę)
  for (const [id, x, y, t] of [['settingLever', 9.6, -4.0, kt], ['yoke', 10.1, 7.2, kt], ['yokeSpring', 8.3, 9.9, 0.15 * MM], ['jumper', 5.0, -9.0, 0.15 * MM]]) {
    const sc = screw(x * MM, y * MM, 0, { r: 0.5 * MM, h: 0.16 * MM, shank: 0.5 * MM }); sc.rotation.x = Math.PI; sc.position.z = -t; byId[id].obj.add(sc);
  }

  // ---- przekładnia chodu ----
  const Wc = WHEELS;
  const escapeSpin = escapeWheel(F);
  const esc = at(...F.E, escapeSpin); esc.rotation.z = F.psi;
  add('escape', esc, { spin: escapeSpin, axis: F.E });
  const thirdS = trainWheel('third wheel', { z: Wc.third.z, m: Wc.third.m }, Z.third, { z: Wc.third.zp, m: Wc.centre.m, z0: Z.centre - 0.2 * MM, z1: Z.third - 0.1 * MM }, Z.plate1, Z.bridge0);
  add('third', at(...L.third, thirdS), { spin: thirdS, axis: L.third });
  const fourthS = trainWheel('second wheel', { z: Wc.fourth.z, m: Wc.fourth.m }, Z.fourth, { z: Wc.fourth.zp, m: Wc.third.m, z0: Z.fourth + 0.1 * MM, z1: Z.third + 0.12 * MM }, Z.second + 0.25 * MM, Z.bridge0);
  add('fourth', at(...L.fourth, fourthS), { spin: fourthS, axis: L.fourth });
  const centreS = trainWheel('centre wheel', { z: Wc.centre.z, m: Wc.centre.m, arms: 5 }, Z.centre, { z: Wc.centre.zp, m: Wc.barrel.m, z0: Z.centre + 0.1 * MM, z1: Z.barrel0 + 0.35 * MM }, Z.hourWheel + 0.1 * MM, Z.bridge0);
  add('centre', at(...L.centre, centreS), { spin: centreS, axis: L.centre });
  const trainFeet = feetFor([L.third, L.fourth, F.E], 2, taken, L, F);
  add('trainBridge', bridge('train wheel bridge', 'gilt', [[...L.third, 1.3 * MM], [...L.fourth, 1.3 * MM], [...F.E, 1.1 * MM]], trainFeet, Z.bridge0, Z.bridge1));
  const B = barrel();
  const barrelG = at(...L.barrel, B.drum, B.arbor);
  add('barrel', barrelG, { spin: B.drum, axis: L.barrel });
  const barrelFeet = feetFor([L.barrel, L.centre], 3, taken, L, F);
  add('barrelBridge', bridge('barrel bridge', 'gilt', [[...L.barrel, MAINSPRING.barrelD / 2 + 0.3 * MM], [...L.centre, 1.3 * MM], [...L.crownWheel, 1.6 * MM]], barrelFeet, Z.bridge0, Z.bridge1, { jewels: [L.centre], through: [[...L.barrel, 0.53 * MM]] }));
  // koło koronowe i koło naciągowe (stal, na mostku bębna), zapadka ze sprężynką
  const crownS = trainWheel('crown wheel', { z: Wc.crown.z, m: Wc.crown.m, arms: 0 }, Z.ratchet + 0.15 * MM, null, null, null, 'steel');
  const crownG = at(...L.crownWheel, crownS); crownG.add(screw(0, 0, Z.ratchet + 0.3 * MM, { r: 0.75 * MM, shank: 0.4 * MM }));
  add('crownWheel', crownG, { spin: crownS, axis: L.crownWheel });
  const clickAng = Math.atan2(L.centre[1] - L.barrel[1], L.centre[0] - L.barrel[0]) + 0.55, rR = Wc.ratchet.m * (Wc.ratchet.z + 2) / 2;
  const cpx = L.barrel[0] + (rR + 0.9 * MM) * Math.cos(clickAng), cpy = L.barrel[1] + (rR + 0.9 * MM) * Math.sin(clickAng);
  const clickG = group('click');
  { const s = new THREE.Shape(); const ux = Math.cos(clickAng + Math.PI / 2), uy = Math.sin(clickAng + Math.PI / 2), nx = -Math.cos(clickAng), ny = -Math.sin(clickAng);
    const p = (a, b) => P2(cpx + ux * a + nx * b, cpy + uy * a + ny * b);
    s.moveTo(p(-0.5 * MM, -0.5 * MM).x, p(-0.5 * MM, -0.5 * MM).y); for (const [a, b] of [[2.6 * MM, 0.6 * MM], [2.9 * MM, 0.95 * MM], [2.4 * MM, 1.0 * MM], [-0.5 * MM, 0.5 * MM]]) { const q = p(a, b); s.lineTo(q.x, q.y); } s.closePath();
    clickG.add(mesh(slab(s, 0.25 * MM, Z.bridge1, 0.02 * MM, 6), W.black)); clickG.add(screw(cpx, cpy, Z.bridge1 + 0.25 * MM, { r: 0.55 * MM, h: 0.2 * MM, shank: 0.4 * MM })); }
  const springG = group('click spring');
  { const s = new THREE.Shape(), r0 = 1.6 * MM, cx = cpx - 2.2 * MM * Math.cos(clickAng), cy = cpy - 2.2 * MM * Math.sin(clickAng);
    s.absarc(cx, cy, r0, 0.2, 2.6, false); s.absarc(cx, cy, r0 - 0.14 * MM, 2.6, 0.2, true); s.closePath();
    springG.add(mesh(slab(s, 0.12 * MM, Z.bridge1, 0.01 * MM, 24), W.blued)); }
  add('clickSpring', springG);
  add('click', clickG);
  const ratchetS = trainWheel('ratchet wheel', { z: Wc.ratchet.z, m: Wc.ratchet.m, arms: 0 }, Z.ratchet + 0.15 * MM, null, null, null, 'steel');
  const ratchetG = at(...L.barrel, ratchetS); ratchetG.add(screw(0, 0, Z.ratchet + 0.3 * MM, { r: 0.95 * MM, shank: 0.4 * MM }));
  add('ratchet', ratchetG, { spin: ratchetS, axis: L.barrel });

  // ---- przekładnia wskazań i wychwyt ----
  const cannonS = group('cannon pinion (spin)');
  { const p = pinion({ z: Wc.cannon.z, m: Wc.cannon.m, len: 0.35 * MM, bevel: 0.01 * MM }); p.position.z = Z.minuteWheel; cannonS.add(p);
    const tube = mesh(lathe([[0.2 * MM, Z.minute - 0.05 * MM], [0.34 * MM, Z.minute - 0.05 * MM], [0.34 * MM, Z.plate0 - 0.05 * MM], [0.2 * MM, Z.plate0 - 0.05 * MM], [0.2 * MM, Z.minute - 0.05 * MM]], 16), W.steel); cannonS.add(tube); }
  add('cannon', at(0, 0, cannonS), { side: 'dial', spin: cannonS, axis: [0, 0] });
  const forkSpin = palletFork(F);
  const forkG = at(...F.A, forkSpin); forkG.rotation.z = F.psi;
  add('fork', forkG, { spin: forkSpin, axis: F.A });
  const palletFeet = feetFor([F.A], 2, taken, L, F);
  add('palletBridge', bridge('pallet bridge', 'gilt', [[...F.A, 0.95 * MM]], palletFeet, Z.bridge0, Z.bridge1));
  // mostek balansu: filar, ramię nad oś balansu; koniec sprężyny włosowej w zaczepie pod ramieniem
  const cockFeet = feetFor([F.B], 1, taken, L, F), armA = Math.atan2(cockFeet[0][1] - F.B[1], cockFeet[0][0] - F.B[0]);
  const balSpin = balanceWheel(F), hs = hairspring(armA - F.psi);
  const balG = at(...F.B, balSpin, hs.mesh); balG.rotation.z = F.psi; balSpin.add(hs.collet);
  add('balance', balG, { spin: balSpin, axis: F.B });
  rig.hairspring = hs;
  // mostek balansu: regulator (wskazówka i skala), zaczep sprężyny włosowej
  const cock = bridge('balance cock', 'gilt', [[...F.B, 1.4 * MM]], cockFeet, Z.cock0, Z.cock1, { footR: 1.4 * MM });
  { const a = Math.atan2(cockFeet[0][1] - F.B[1], cockFeet[0][0] - F.B[0]), s = new THREE.Shape();
    const p = (r, d) => P2(F.B[0] + r * Math.cos(a) + d * Math.cos(a + Math.PI / 2), F.B[1] + r * Math.sin(a) + d * Math.sin(a + Math.PI / 2));
    const pts = [p(-3.0 * MM, -0.2 * MM), p(-3.0 * MM, 0.2 * MM), p(0.9 * MM, 0.35 * MM), p(0.9 * MM, -0.35 * MM)]; s.moveTo(pts[0].x, pts[0].y); pts.slice(1).forEach((q) => s.lineTo(q.x, q.y)); s.closePath();
    const idx = mesh(slab(s, 0.1 * MM, Z.cock1, 0.01 * MM, 4), W.steel); idx.name = 'regulator index'; cock.add(idx);
    const ring = mesh(lathe([[0.62 * MM, Z.cock1], [1.0 * MM, Z.cock1], [1.0 * MM, Z.cock1 + 0.1 * MM], [0.62 * MM, Z.cock1 + 0.1 * MM], [0.62 * MM, Z.cock1]], 24), W.steel); ring.position.set(...F.B, 0); cock.add(ring); }
  // zaczep sprężyny włosowej pod mostkiem balansu (zewnętrzny koniec spirali)
  { const sx = F.B[0] + hs.r1 * Math.cos(armA), sy = F.B[1] + hs.r1 * Math.sin(armA);
    const stud = mesh(cylZ(0.22 * MM, Z.cock0 - Z.hairspring + 0.04 * MM, 10), W.steel); stud.position.set(sx, sy, (Z.hairspring - 0.04 * MM + Z.cock0) / 2); stud.name = 'hairspring stud'; cock.add(stud); }
  add('balanceCock', cock);
  const hourS = group('hour wheel (spin)');
  { const w = clockWheel({ z: Wc.hour.z, m: Wc.hour.m, t: 0.15 * MM, arms: 0, bore: 0.36 * MM, hubMin: 0.5 * MM, rimMin: 0.4 * MM, bevel: 0.012 * MM, hubT: 1 }); w.traverse((o) => { if (o.isMesh) o.material = W.brass; }); w.position.z = Z.hourWheel; hourS.add(w);
    const pipe = mesh(lathe([[0.36 * MM, Z.hour + 0.02 * MM], [0.48 * MM, Z.hour + 0.02 * MM], [0.48 * MM, Z.hourWheel - 0.08 * MM], [0.36 * MM, Z.hourWheel - 0.08 * MM], [0.36 * MM, Z.hour + 0.02 * MM]], 16), W.brass); hourS.add(pipe); }
  add('hourWheel', at(0, 0, hourS), { side: 'dial', spin: hourS, axis: [0, 0] });

  // ---- tarcza i wskazówki ----
  add('dial', dial(L), { side: 'dial' });
  const hh = watchHand(9.0 * MM, 1.0 * MM, 1.6 * MM, 'spade', Z.hour), mh = watchHand(13.6 * MM, 0.75 * MM, 2.2 * MM, 'spade', Z.minute), sh = watchHand(3.6 * MM, 0.32 * MM, 1.0 * MM, 'baton', Z.second);
  add('hourHand', at(0, 0, hh), { side: 'dial', spin: hh, axis: [0, 0] });
  add('minuteHand', at(0, 0, mh), { side: 'dial', spin: mh, axis: [0, 0] });
  add('secondHand', at(...L.fourth, sh), { side: 'dial', spin: sh, axis: L.fourth });

  // ---- koperta ----
  add('case', watchCase(), { side: 'both' });
  const crown = crownKnob(); crown.position.set(21.0 * MM, 0, Z.stem);
  add('crownKnob', at(0, 0, crown), { side: 'both' });

  Object.assign(rig, { barrel: B, escape: escapeSpin, fork: forkSpin, balance: balSpin, F, L });
  // kolejność z karty ETA (PARTS) — części dodane wyżej w innej kolejności układamy wg karty
  parts.sort((a, b) => PARTS.findIndex((p) => p.id === a.id) - PARTS.findIndex((p) => p.id === b.id));
  return { root, parts, byId, rig, G: F.G, L, F };
}

/* ---------------- masa i bezwładność z modelu ---------------- */
// gęstości materiałów (kg/m³) — do momentów bezwładności części z ich siatek
export function densityOf(mat) {
  const W = watchMaterials();
  if (mat === W.ruby) return 4000;
  if (mat === W.gold || mat === W.brass) return 8500;
  if (mat === W.glucydur) return 8300;
  if (mat === W.hair) return 8000;
  return 7850;   // stal
}
// moment bezwładności względem osi z grupy `spin` (i masa): całka po bryłach siatek (czworościany od początku układu,
// twierdzenie o dywergencji — siatki zamknięte); siatki bez objętości (sprężyna włosowa) pomijane
export function massProps(spin) {
  spin.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(spin.matrixWorld).invert(), m4 = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let mass = 0, J = 0;
  spin.traverse((o) => {
    if (!o.isMesh) return;
    for (let q = o; q && q !== spin; q = q.parent) if (q.userData.noVolume) return;
    const g = o.geometry, pa = g.attributes.position, ix = g.index, n = ix ? ix.count : pa.count, rho = densityOf(o.material);
    m4.multiplyMatrices(inv, o.matrixWorld);
    let V = 0, Jm = 0;
    for (let i = 0; i < n; i += 3) {
      const i0 = ix ? ix.getX(i) : i, i1 = ix ? ix.getX(i + 1) : i + 1, i2 = ix ? ix.getX(i + 2) : i + 2;
      a.fromBufferAttribute(pa, i0).applyMatrix4(m4); b.fromBufferAttribute(pa, i1).applyMatrix4(m4); c.fromBufferAttribute(pa, i2).applyMatrix4(m4);
      const v = a.dot(new THREE.Vector3().crossVectors(b, c)) / 6;
      const sx = a.x * a.x + b.x * b.x + c.x * c.x + a.x * b.x + a.x * c.x + b.x * c.x, sy = a.y * a.y + b.y * b.y + c.y * c.y + a.y * b.y + a.y * c.y + b.y * c.y;
      V += v; Jm += v * (sx + sy) / 10;
    }
    mass += Math.abs(V) * rho; J += Math.abs(Jm) * rho;
  });
  return { mass, J };
}
