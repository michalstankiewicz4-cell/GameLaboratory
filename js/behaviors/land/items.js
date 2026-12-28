// Zachowanie „przedmioty na lądzie” (środowisko: ląd) — luźne przedmioty jako bryły sztywne: grawitacja, grunt,
// zderzenia ze sobą, z zderzaczami nieruchomymi (budowle, maszyny) i ruchomymi (pojazd, tłok, tygiel), tarcie i obroty
// od uderzeń (przewracanie się, toczenie po krawędzi). Wspólne dla przeładowarki (land/grapple.js) i maszyn złomowiska
// (land/machines/). W grze Złomowisko liczył to Rapier; tu własny, prosty silnik:
//   - bryła: prostopadłościan albo walec (graniastosłup o 8–16 ścianach bocznych — opona, beczka, puszka, garnek
//     toczą się po obwodzie; pierścień opony jako walec o bezwładności pierścienia), półwymiary przedmiotu (zderzacz
//     gry — Items.halfExtents), masa i tensor bezwładności bryły, położenie, obrót (kwaternion), prędkość i prędkość
//     kątowa;
//   - kontakty: grunt (wierzchołki pod gruntem; na gruncie z ukształtowaniem — wysokość i normalna zbocza pod każdym), bryły wypukłe ze sobą i z prostopadłościanami nieruchomymi i ruchomymi
//     (SAT — oś najmniejszego wnikania spośród normalnych ścian i iloczynów krawędzi, punkty kontaktu: wierzchołki
//     jednej bryły w drugiej, najwyżej 4 na parę — najgłębszy i największa powierzchnia podparcia; każdy punkt ma cechę:
//     który wierzchołek której bryły, więc ten sam styk w kolejnym kroku da się rozpoznać);
//   - rozwiązywanie: impulsy sekwencyjne (8 przejść, start od impulsów tego samego styku z poprzedniego kroku — warm start;
//     impuls startowy najwyżej taki, który sam zmieniłby prędkość styku o 1 m/s: lekka bryła ściśnięta pod ciężką nie
//     wylatuje, gdy reszta łańcucha styków się zmieni) z odbiciem 0,1, tarciem Coulomba (guma μ 0,9, reszta 0,55 — jak
//     w grze) i osobną korektą położenia (split impulse: wypychanie z wnikania prędkością pozorną na jeden krok — 4 przejścia,
//     Baumgarte 0,2, luz 2 mm; nakładanie nie zamienia się w prędkość); krok 1/240 s; bryły w spoczynku zasypiają;
//   - bryła wypukła z narożników (W.addHull — odłamki budynków DestructKit, js/behaviors/land/destruct/world.js; wyrwane
//     drzewa): otoczka, ściany i krawędzie do SAT, tensor bezwładności jednorodnej bryły (js/behaviors/land/convex.js);
//     własne tarcie i odbicie, pole przekroju do wiatru, grupa (dwie bryły tej samej grupy się nie zderzają — gruz
//     DestructKit między sobą, jak dotąd), zgłoszenie uderzenia o grunt (onLand — pękanie spadającej części);
//   - zgniatanie: setScale — półwymiary maleją wzdłuż osi (masa bez zmian, jak w grze; zgnieciony walec — eliptyczny);
//   - odrzut: bryły ruchome zbierają impulsy, które dały przedmiotom (o.J, o.T — moment względem o.c, z poprzedniego
//     kroku) — właściciel (pojazd) oddaje je sobie (land/grapple.js).

// createItems({ ground, wind, step }) → W   step — krok [s], domyślnie 1/240 (świat zniszczeń bez przedmiotów: 1/60)
//   W.add({ mesh, mass, half, shape, name, kind, at, q, rubber, anchor, meshScale, onRemove }) → przedmiot { p, q, v, w, half,
//     mass, mesh, held, heat, temp, … }; anchor — gdzie siatka ma początek (ułamek półwymiarów, np. [0, −1, 0] — spód),
//     meshScale — skala siatki poza zgnieceniem, onRemove(it) — zamiast odpięcia siatki (np. edytor: ukrycie);
//     shape: { type: 'box' } (domyślnie) albo { type: 'cyl', hollow: rWew/rZew } — oś walca to y przedmiotu
//   W.addHull({ pts, mass, p, q, v, w, A, rest, mu, group, solid, tumble, onLand, landSpeed, kind, name, proto, extra }) → bryła wypukła
//     (pts — narożniki względem środka ciężkości [x, y, z, …]; onLand(it, prędkość) — uderzenie o grunt szybsze niż landSpeed,
//     domyślnie 2 m/s, po kroku; tumble — wiatr kręci lekką bryłą jak w DestructKit; proto — prototyp bryły (np. pola
//     wyliczane właściciela), extra — jego pola od początku: wszystkie bryły jednego właściciela mają ten sam kształt
//     obiektu, a silnik JS szybki dostęp do pól; coarseStep — rzadszy krok bryły w grupie, gdy nic spoza grupy jej nie
//     dosięgnie (gruz: 1/60 s)); group — bryły jednej grupy nie zderzają się ze sobą (gruz), chyba że obie są solid
//     (duże odłamki — zawsze krokiem świata) albo grupa ma mniej czynnych brył niż limit W.groupLimit(grupa, n)
//   W.groupLimit(grupa, n) — poniżej n czynnych (nieuśpionych) brył grupa zderza się w całości (powyżej 1,25·n — znów nie)
//   W.remove(it), W.setScale(it, [sx, sy, sz]) (przedmiot z it.deform(s) → true: zgniecenie rysuje deformacja blachy), W.statics(lista OBB) / W.addStatics(lista) → odpięcie,
//   W.kinematic(lista OBB z prędkością v) / W.addKinematic(lista) → odpięcie
//   W.step(dt), W.sync() — siatki z brył; W.list — przedmioty
//   W.hook(f) — f(h) na początku każdego kroku 1/240 s (pojazdy i maszyny liczą się w tym samym rytmie); zwraca odpięcie
//   przedmiot trzymany (it.held = true) porusza ktoś inny (chwytak): ma nieskończoną masę wobec reszty
// OBB: { c: Vector3, ax: [3 × Vector3], e: [3 półwymiary], v?: Vector3 (prędkość — ruchome), skip?: przedmiot,
//   z którym się nie zderza (np. głowica chwytaka z tym, co ściska), J, T — odrzut (ruchome) }
import * as THREE from '../../../vendor/three/three.module.js';

export const ENVIRONMENTS = ['land'];
import { G } from '../../core/units.js';   // stałe fizyczne silnika: js/core/units.js
import { convexFromPoints } from './convex.js';
const STEP = 1 / 240, ITER = 8, PITER = 4, WARM = 1, VCAP = 1, SLOP = 0.002, BETA = 0.2, REST = 0.1;
const WV = [0, 0, 0];   // wiatr w punkcie (bez alokacji)
const V = () => new THREE.Vector3();

export const newObb = () => ({ c: V(), ax: [V(), V(), V()], e: [0, 0, 0], v: V(), J: V(), T: V() });
// OBB z macierzy świata części i opisu w jej układzie (środek, półwymiary, obrót [rx, ry, rz])
export function obbFrom(matrix, center, half, rot, out = newObb()) {
  const m = new THREE.Matrix4();
  if (rot) m.makeRotationFromEuler(new THREE.Euler(...rot)); else m.identity();
  m.setPosition(...center); m.premultiply(matrix);
  out.c.setFromMatrixPosition(m);
  for (let i = 0; i < 3; i++) out.ax[i].setFromMatrixColumn(m, i).normalize();
  // skala części (obiekt sceny w skali s): półwymiary rosną z długością kolumn macierzy
  for (let i = 0; i < 3; i++) out.e[i] = half[i] * tmpS.setFromMatrixColumn(m, i).length();
  return out;
}
const tmpS = new THREE.Vector3();

const axisT = V(), dT = V();
/** Najmniejsze wnikanie B w A (SAT, 15 osi) dla dwóch OBB: głębokość albo null; nOut — normalna od A do B. */
export function sat(A, B, nOut) {
  let best = Infinity;
  dT.copy(B.c).sub(A.c);
  const test = (L) => {
    const len = L.length(); if (len < 1e-6) return true;
    L.multiplyScalar(1 / len);
    let ra = 0, rb = 0;
    for (let i = 0; i < 3; i++) { ra += A.e[i] * Math.abs(A.ax[i].dot(L)); rb += B.e[i] * Math.abs(B.ax[i].dot(L)); }
    const d = dT.dot(L), o = ra + rb - Math.abs(d);
    if (o < 0) return false;
    if (o < best) { best = o; nOut.copy(L).multiplyScalar(d < 0 ? -1 : 1); }
    return true;
  };
  for (let i = 0; i < 3; i++) if (!test(axisT.copy(A.ax[i]))) return null;
  for (let i = 0; i < 3; i++) if (!test(axisT.copy(B.ax[i]))) return null;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (!test(axisT.crossVectors(A.ax[i], B.ax[j]))) return null;
  return best;
}

// Bryła wypukła w świecie: { c, verts: [Vector3], faces: [Vector3] (normalne ścian, po jednej z każdej pary
// równoległych — bryła to przecięcie warstw między skrajnymi rzutami), edges: [Vector3] (kierunki krawędzi), lo, hi
// (rzuty skrajne na faces), r (promień kuli opisanej) }
const newHull = (nv, nf, ne) => ({ c: V(), verts: Array.from({ length: nv }, V), faces: Array.from({ length: nf }, V), edges: Array.from({ length: ne }, V), lo: new Float64Array(nf), hi: new Float64Array(nf), r: 0, n: nv });
function slabs(H) {
  for (let k = 0; k < H.faces.length; k++) {
    let lo = Infinity, hi = -Infinity; const f = H.faces[k];
    for (let i = 0; i < H.n; i++) { const d = H.verts[i].dot(f); if (d < lo) lo = d; if (d > hi) hi = d; }
    H.lo[k] = lo; H.hi[k] = hi;
  }
  return H;
}
/** Prostopadłościan (OBB) jako bryła wypukła. */
function hullOfObb(o, H = newHull(8, 3, 3)) {
  H.c.copy(o.c); let k = 0;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) H.verts[k++].copy(o.c).addScaledVector(o.ax[0], sx * o.e[0]).addScaledVector(o.ax[1], sy * o.e[1]).addScaledVector(o.ax[2], sz * o.e[2]);
  for (let i = 0; i < 3; i++) { H.faces[i].copy(o.ax[i]); H.edges[i].copy(o.ax[i]); }
  H.r = Math.hypot(o.e[0], o.e[1], o.e[2]);
  return slabs(H);
}
const projMax = (H, L) => { let m = -Infinity; for (let i = 0; i < H.n; i++) { const d = H.verts[i].dot(L); if (d > m) m = d; } return m; };
/** Najmniejsze wnikanie dwóch brył wypukłych (SAT): głębokość albo null; nOut — normalna od A do B. */
// sep — pamięć osi rozdzielającej tej pary z poprzedniego kroku (spójność w czasie): rozdziela nadal — koniec od razu
// (wynik ten sam: rozłączność wzdłuż jednej osi wystarcza); po pełnym teście zapisana nowa oś albo wyzerowana przy styku
function separatedAlong(A, B, L) {
  let aMin = Infinity, aMax = -Infinity, bMin = Infinity, bMax = -Infinity;
  for (let i = 0; i < A.n; i++) { const d = A.verts[i].dot(L); if (d < aMin) aMin = d; if (d > aMax) aMax = d; }
  for (let i = 0; i < B.n; i++) { const d = B.verts[i].dot(L); if (d < bMin) bMin = d; if (d > bMax) bMax = d; }
  return aMax < bMin || bMax < aMin;
}
function satHull(A, B, nOut, sep = null) {
  if (sep && sep.lengthSq() > 0.5 && separatedAlong(A, B, sep)) return null;
  let best = Infinity;
  const test = (L) => {
    const len = L.length(); if (len < 1e-6) return true;
    L.multiplyScalar(1 / len);
    let aMin = Infinity, aMax = -Infinity, bMin = Infinity, bMax = -Infinity;   // rzuty skrajne (jedno przejście na bryłę)
    for (let i = 0; i < A.n; i++) { const d = A.verts[i].dot(L); if (d < aMin) aMin = d; if (d > aMax) aMax = d; }
    for (let i = 0; i < B.n; i++) { const d = B.verts[i].dot(L); if (d < bMin) bMin = d; if (d > bMax) bMax = d; }
    const o1 = aMax - bMin, o2 = bMax - aMin;   // B po stronie +L / −L
    if (o1 < 0 || o2 < 0) { if (sep) sep.copy(L); return false; }
    const o = Math.min(o1, o2);
    if (o < best) { best = o; nOut.copy(L).multiplyScalar(o1 <= o2 ? 1 : -1); }
    return true;
  };
  for (const f of A.faces) if (!test(axisT.copy(f))) return null;
  for (const f of B.faces) if (!test(axisT.copy(f))) return null;
  for (const ea of A.edges) for (const eb of B.edges) if (!test(axisT.crossVectors(ea, eb))) return null;
  if (sep) sep.set(0, 0, 0);
  return best;
}
const insideHull = (H, p, tol) => { for (let k = 0; k < H.faces.length; k++) { const d = p.dot(H.faces[k]); if (d < H.lo[k] - tol || d > H.hi[k] + tol) return false; } return true; };

// kształt przedmiotu w jego układzie: wierzchołki, normalne ścian i kierunki krawędzi (z półwymiarów)
function localShape(it) {
  const [hx, hy, hz] = it.half;
  if (it.shape.type !== 'cyl') {
    const verts = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) verts.push(new THREE.Vector3(sx * hx, sy * hy, sz * hz));
    const ax = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
    return { verts, faces: ax, edges: ax.map((a) => a.clone()) };
  }
  const n = it.shape.n, ring = [];
  for (let i = 0; i < n; i++) { const a = (2 * Math.PI * i) / n; ring.push(new THREE.Vector3(hx * Math.cos(a), 0, hz * Math.sin(a))); }
  const verts = []; for (const sy of [-1, 1]) for (const r of ring) verts.push(r.clone().setY(sy * hy));
  const Y = new THREE.Vector3(0, 1, 0), faces = [Y.clone()], edges = [Y.clone()];
  for (let i = 0; i < n / 2; i++) {   // n parzyste: przeciwległe ściany równoległe
    const e = ring[(i + 1) % n].clone().sub(ring[i]).normalize();
    edges.push(e); faces.push(new THREE.Vector3().crossVectors(e, Y).normalize());
  }
  return { verts, faces, edges };
}

export function createItems({ ground = null, wind = null, step = STEP } = {}) {
  if (!(Number.isFinite(step) && step >= 1 / 2000 && step <= 1 / 30)) throw new Error('createItems: step — seconds 1/2000…1/30');
  const gh = (x, z) => (ground && ground.height ? ground.height(x, z) : 0);
  const hasGround = !!(ground && ground.height), gN = new THREE.Vector3(), GE = 0.05;
  // normalna gruntu z różnic wysokości (albo ground.normal(x, z, out), jeśli grunt ją zna)
  const groundNormal = (x, z, out) => {
    if (ground.normal) return ground.normal(x, z, out);
    return out.set(-(gh(x + GE, z) - gh(x - GE, z)) / (2 * GE), 1, -(gh(x, z + GE) - gh(x, z - GE)) / (2 * GE)).normalize();
  };
  const list = [], statics = [], moving = [], hooks = [];
  let acc = 0;
  const contacts = [];
  const obbHulls = new WeakMap();   // bryła wypukła prostopadłościanu nieruchomego / ruchomego (przeliczana raz na krok)
  let stamp = 0;                     // numer kroku: bryła prostopadłościanu liczona raz na krok, nie dla każdego przedmiotu
  const pool = [];                   // kontakty wielokrotnego użytku (bez tworzenia obiektów w każdym kroku)
  const order = [], active = [], activeG = [], activeS = [], pairs = [];   // szukanie par: przedmioty po osi x (sweep and prune); activeG — w grupach, activeS — duże w grupach
  const landed = [];   // uderzenia o grunt w kroku (onLand po kroku)

  function inertia(it) {   // tensor bryły (w jej układzie, przekątny) — odwrotność
    const [hx, hy, hz] = it.half, m = it.mass;
    if (it.shape.type === 'hull') {   // bryła wypukła: pełny tensor z otoczki (zgnieciona — z przeskalowanych narożników)
      const s = it.scale, P = it.pts0, pts = new Float64Array(P.length);
      for (let i = 0; i < P.length; i += 3) { pts[i] = P[i] * s[0]; pts[i + 1] = P[i + 1] * s[1]; pts[i + 2] = P[i + 2] * s[2]; }
      const H = convexFromPoints(pts, m);
      it.invIM = H.invI; it.invI = null; it.half = H.half; it.r = it.r ?? H.r;
      it.shapeL = { verts: H.verts, faces: H.faces, edges: H.edges };
      it.hull = newHull(H.verts.length, H.faces.length, H.edges.length);
      return;
    }
    if (it.shape.type === 'cyl') {
      // walec eliptyczny (zgnieciony) o osi y; pierścień (opona): wnętrze puste od hollow · r
      const k = 1 + (it.shape.hollow || 0) ** 2, h2 = (2 * hy) ** 2;
      it.invI = [1 / (m * (k * hz * hz / 4 + h2 / 12)), 1 / (m * k * (hx * hx + hz * hz) / 4), 1 / (m * (k * hx * hx / 4 + h2 / 12))];
    } else {
      const [a, b, c] = it.half.map((h) => 2 * h);
      it.invI = [12 / (m * (b * b + c * c)), 12 / (m * (a * a + c * c)), 12 / (m * (a * a + b * b))];
    }
    it.shapeL = localShape(it);
    it.hull = newHull(it.shapeL.verts.length, it.shapeL.faces.length, it.shapeL.edges.length);
  }
  // środek i promień bryły w kroku; sama bryła w świecie (wierzchołki, ściany, krawędzie — it.hull) dopiero na żądanie
  // (hullNow): bryła lecąca z dala od wszystkiego jej nie liczy
  function pose(it) {
    const H = it.hull; H.c.copy(it.p);
    H.r = it.shapeL.rad ?? (it.shapeL.rad = it.shapeL.verts.reduce((m, v) => Math.max(m, v.length()), 0));
  }
  function hullNow(it) {
    const H = it.hull; if (H.at === stamp) return H;
    H.at = stamp;
    // śpiący, nieruchomy od ostatniego liczenia: bryła w świecie ta sama
    if (it.sleep2 && it._bp && it._bp.equals(it.p) && it._bq.equals(it.q)) return H;
    const L = it.shapeL;
    for (let i = 0; i < H.n; i++) H.verts[i].copy(L.verts[i]).applyQuaternion(it.q).add(it.p);
    for (let i = 0; i < L.faces.length; i++) H.faces[i].copy(L.faces[i]).applyQuaternion(it.q);
    for (let i = 0; i < L.edges.length; i++) H.edges[i].copy(L.edges[i]).applyQuaternion(it.q);
    slabs(H);
    if (it.sleep2) { (it._bp || (it._bp = V())).copy(it.p); (it._bq || (it._bq = new THREE.Quaternion())).copy(it.q); } else if (it._bp) it._bp.set(NaN, NaN, NaN);
    return H;
  }
  // pełne (dodanie, zgniecenie, W.box): także prostopadłościan opisany przedmiotu (it.box)
  function box(it) {
    const o = it.box; o.c.copy(it.p);
    o.ax[0].set(1, 0, 0).applyQuaternion(it.q); o.ax[1].set(0, 1, 0).applyQuaternion(it.q); o.ax[2].set(0, 0, 1).applyQuaternion(it.q);
    o.e[0] = it.half[0]; o.e[1] = it.half[1]; o.e[2] = it.half[2]; o.v.copy(it.v);
    pose(it); it.hull.at = -1; hullNow(it); return o;
  }
  function hullOf(o) {
    let H = obbHulls.get(o); if (!H) { H = newHull(8, 3, 3); obbHulls.set(o, H); }
    if (H.stamp !== stamp) { hullOfObb(o, H); H.stamp = stamp; }
    return H;
  }
  // odwrotność bezwładności w świecie razy wektor: R · I⁻¹ · Rᵀ · x
  const qi = new THREE.Quaternion(), tmpI = V();
  // bryła wypukła (pełny tensor): R · I⁻¹ · Rᵀ liczone raz na krok (obrót zmienia się dopiero przy ruchu, po impulsach)
  const rotM = new THREE.Matrix4();
  function worldInvI(it) {
    const r = rotM.makeRotationFromQuaternion(it.q).elements, m = it.invIM.elements, W9 = it._iw || (it._iw = new Float64Array(9));
    // A = R · I⁻¹ (kolumnami: elements[col * 4 + row] dla Matrix4, [col * 3 + row] dla Matrix3), potem A · Rᵀ
    const R = (i, j) => r[j * 4 + i], M = (i, j) => m[j * 3 + i];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      let s = 0; for (let k = 0; k < 3; k++) { let a = 0; for (let l = 0; l < 3; l++) a += R(i, l) * M(l, k); s += a * R(j, k); }
      W9[i * 3 + j] = s;
    }
    it._iwAt = stamp;
  }
  function invIw(it, x, out) {
    if (!dyn(it)) return out.set(0, 0, 0);
    if (it.invIM) {
      if (it._iwAt !== stamp) worldInvI(it);
      const M = it._iw, X = x.x, Y = x.y, Z = x.z;
      return out.set(M[0] * X + M[1] * Y + M[2] * Z, M[3] * X + M[4] * Y + M[5] * Z, M[6] * X + M[7] * Y + M[8] * Z);
    }
    qi.copy(it.q).invert(); tmpI.copy(x).applyQuaternion(qi);
    tmpI.x *= it.invI[0]; tmpI.y *= it.invI[1]; tmpI.z *= it.invI[2];
    return out.copy(tmpI).applyQuaternion(it.q);
  }
  const muOf = (it) => (it ? (it.mu ?? (it.rubber ? 0.9 : 0.55)) : 0.55);   // tarcie bryły (grunt i maszyny: 0,55)
  const dyn = (it) => it && !it.held && !it.fixed && !it.sleep2;   // śpiący: nieruchomy w kontakcie (stos stoi)

  // key: z czym styka się bryła b (przedmiot a, prostopadłościan, GROUND), f: cecha punktu (który wierzchołek której bryły) —
  // ten sam styk w kolejnym kroku ma te same key i f (pamięć impulsów między krokami)
  function addContact(a, b, p, n, depth, vA, obb, key, f) {   // a: przedmiot albo null (nieruchome / ruchome obb), b: przedmiot; n od a do b
    const mu = Math.sqrt(muOf(a) * muOf(b));
    let c = pool[contacts.length];
    if (!c) { c = { p: V(), n: V(), vAv: V(), t1: V(), t2: V(), jt: [0, 0], rbv: V(), rav: V(), db: false, da: false, key: null, f: 0 }; pool.push(c); }
    c.a = a; c.b = b; c.p.copy(p); c.n.copy(n); c.depth = depth; c.vA = vA ? c.vAv.copy(vA) : null; c.obb = obb; c.mu = mu;
    c.rest = Math.max(a ? a.rest ?? REST : REST, b.rest ?? REST); c.jn = 0; c.jt[0] = 0; c.jt[1] = 0; c.key = key; c.f = f;
    contacts.push(c);
  }
  // punkty styku jednej pary: kandydaci (wierzchołek z cechą), potem najwyżej 4 — najgłębszy, najdalszy od niego, największy
  // trójkąt, punkt najdalej poza trójkątem (największa powierzchnia podparcia); przy remisie (do 0,5 mm i 2 %) wygrywa punkt
  // wybrany w poprzednim kroku, żeby wybór nie skakał między równymi wierzchołkami (stojący walec: 16 jednakowo głębokich)
  const cand = []; let candN = 0;
  function candAdd(p, d, f) { let k = cand[candN]; if (!k) cand[candN] = k = { p: V(), d: 0, f: 0 }; k.p.copy(p); k.d = d; k.f = f; candN++; }
  function prevOf(b, key) { const m = b._mf; if (!m) return null; const e = m.get(key); return e && e.tick === b._last ? e : null; }
  function recOf(e, f) { if (e) for (let i = 0; i < e.n; i++) if (e.recs[i].f === f) return e.recs[i]; return null; }
  const sel = [0, 0, 0, 0], eA = V(), eB = V(), eC = V();
  function areaN(p, q, r, n) { return eA.subVectors(q, p).cross(eB.subVectors(r, p)).dot(n); }
  function flush(a, b, n, vA, obb, key) {
    let m = 0;
    if (candN <= 4) { for (let i = 0; i < candN; i++) sel[m++] = i; }
    else {
      const e = prevOf(b, key), was = (i) => (recOf(e, cand[i].f) ? 1 : 0);
      let i0 = 0, best = -Infinity;
      for (let i = 0; i < candN; i++) { const s = cand[i].d + was(i) * 5e-4; if (s > best) { best = s; i0 = i; } }
      const p0 = cand[i0].p; let i1 = -1; best = 1e-10;
      for (let i = 0; i < candN; i++) { const s = cand[i].p.distanceToSquared(p0) * (1 + 0.02 * was(i)); if (s > best) { best = s; i1 = i; } }
      sel[m++] = i0;
      if (i1 >= 0) {
        sel[m++] = i1; const p1 = cand[i1].p; let i2 = -1, a2 = 0; best = 1e-10;
        for (let i = 0; i < candN; i++) { const ar = areaN(p0, p1, cand[i].p, n), s = Math.abs(ar) * (1 + 0.02 * was(i)); if (s > best) { best = s; i2 = i; a2 = ar; } }
        if (i2 >= 0) {
          sel[m++] = i2; const p2 = cand[i2].p, sg = a2 > 0 ? 1 : -1; let i3 = -1; best = 1e-10;
          // poza trójkątem: ujemne pole z którąkolwiek krawędzią (trójkąt zorientowany dodatnio)
          for (let i = 0; i < candN; i++) {
            if (i === i0 || i === i1 || i === i2) continue;
            const q = cand[i].p, o = -Math.min(sg * areaN(p0, p1, q, n), sg * areaN(p1, p2, q, n), sg * areaN(p2, p0, q, n)), s = o * (1 + 0.02 * was(i));
            if (s > best) { best = s; i3 = i; }
          }
          if (i3 >= 0) sel[m++] = i3;
        }
      }
    }
    for (let k = 0; k < m; k++) { const q = cand[sel[k]]; addContact(a, b, q.p, n, q.d, vA, obb, key, q.f); }
    candN = 0;
  }
  const nT = V(), nnT = V(), tmpE = V(), GROUND = {};   // GROUND — klucz styków z gruntem
  // HA: bryła A (przedmiotu albo prostopadłościanu), Bit: przedmiot (jego it.hull już policzone)
  function collideHulls(HA, Bit, aIt, vA, obb) {
    const HB = Bit.hull, r = HA.r + HB.r;
    if (HA.c.distanceToSquared(HB.c) > r * r) return;   // szybki test kul
    hullNow(Bit); if (aIt) hullNow(aIt);
    let m = HB.sepMap; if (!m) m = HB.sepMap = new Map(); else if (m.size > 48) m.clear();   // osie rozdzielające par tej bryły
    let sep = m.get(HA); if (!sep) m.set(HA, sep = new THREE.Vector3());
    const d = satHull(HA, HB, nT, sep); if (d === null) return;
    // punkty kontaktu: wierzchołki B w A i wierzchołki A w B (głębokość wzdłuż n)
    // cechy: wierzchołek i bryły B — i, bryły A — 1000 + i, krawędź o krawędź — 2000
    const key = aIt || obb;
    const sA = projMax(HA, nT);
    for (let i = 0; i < HB.n; i++) { const p = HB.verts[i]; if (insideHull(HA, p, 0.004)) candAdd(p, Math.max(0, Math.min(d, sA - p.dot(nT))), i); }
    nnT.copy(nT).negate(); const sB = projMax(HB, nnT);
    for (let i = 0; i < HA.n; i++) { const p = HA.verts[i]; if (insideHull(HB, p, 0.004)) candAdd(p, Math.max(0, Math.min(d, sB - p.dot(nnT))), 1000 + i); }
    if (!candN) candAdd(tmpE.copy(HB.c).addScaledVector(nT, -(sB - nnT.dot(HB.c)) + d / 2), d, 2000);   // krawędź o krawędź
    flush(aIt, Bit, nT, vA, obb, key);
  }
  function collideObb(o, Bit, vA) {
    if (o.skip === Bit) return;
    // daleko: kula przedmiotu i kula opisana na prostopadłościanie (e0 + e1 + e2 ≥ pół przekątnej) rozłączne — bez SAT
    const r = Bit.hull.r + o.e[0] + o.e[1] + o.e[2]; if (Bit.p.distanceToSquared(o.c) > r * r) return;
    collideHulls(hullOf(o), Bit, null, vA, o);
  }

  const up = new THREE.Vector3(0, 1, 0), va = V(), vb = V(), t1 = V(), t2 = V(), tmp = V(), tmp2 = V();
  // kontakt w kroku: ramiona (punkt minus środek bryły) i to, czy bryły są ruchome, liczone raz przed impulsami (w trakcie
  // impulsów się nie zmieniają — położenia ruszają się dopiero po nich)
  function prepare(c) { c.rbv.subVectors(c.p, c.b.p); if (c.a) c.rav.subVectors(c.p, c.a.p); c.db = dyn(c.b); c.da = dyn(c.a); }
  function relVel(c) {
    vb.copy(c.b.v).add(tmp.crossVectors(c.b.w, c.rbv));
    if (c.a) va.copy(c.a.v).add(tmp.crossVectors(c.a.w, c.rav)); else va.copy(c.vA || tmp.set(0, 0, 0));
    return vb.sub(va);
  }
  const Jc = V(), kT = V(), fV = V(), qT = new THREE.Quaternion();
  function applyImpulse(c, J0) {
    const J = Jc.copy(J0);
    if (c.obb && c.obb.J) { c.obb.J.sub(J); c.obb.T.sub(tmp.copy(c.p).sub(c.obb.c).cross(J)); }   // odrzut bryły ruchomej
    if (c.db) { c.b.v.addScaledVector(J, 1 / c.b.mass); c.b.w.add(invIw(c.b, tmp.crossVectors(c.rbv, J), tmp2)); }
    if (c.da) { c.a.v.addScaledVector(J, -1 / c.a.mass); c.a.w.sub(invIw(c.a, tmp.crossVectors(c.rav, J), tmp2)); }
  }
  function kEff(c, d) {   // masa efektywna w kierunku d
    let k = 0;
    if (c.db) k += 1 / c.b.mass + d.dot(tmp.crossVectors(invIw(c.b, tmp2.crossVectors(c.rbv, d), kT), c.rbv));
    if (c.da) k += 1 / c.a.mass + d.dot(tmp.crossVectors(invIw(c.a, tmp2.crossVectors(c.rav, d), kT), c.rav));
    return k;
  }

  // tarcie w płaszczyźnie styku (obie styczne razem): długość impulsu najwyżej μ·jn — tak samo w każdym kierunku
  function friction(c) {
    if (!(c.k1 > 0 && c.k2 > 0) || (c.jn === 0 && c.jt[0] === 0 && c.jt[1] === 0)) return;   // bez nacisku i bez dotychczasowego tarcia: impuls byłby zerem
    const vr = relVel(c), max = c.mu * c.jn, a0 = c.jt[0], b0 = c.jt[1];
    let a = a0 - vr.dot(c.t1) / c.k1, b = b0 - vr.dot(c.t2) / c.k2; const l = Math.hypot(a, b); if (l > max) { a *= max / l; b *= max / l; }
    c.jt[0] = a; c.jt[1] = b;
    applyImpulse(c, fV.copy(c.t1).multiplyScalar(a - a0).addScaledVector(c.t2, b - b0));
  }
  // pary przedmiotów do sprawdzenia: przedziały [x − r, x + r] po osi x (kolejność z poprzedniego kroku, sortowanie
  // przez wstawianie — prawie posortowane), potem w kolejności listy (i < j), jak przy sprawdzaniu każdej pary
  let sweepAx = 'x', groupsN = 0, freeN = 0, solidN = 0, fresh = false, tick = 0, coarseN = 0;
  const act = [], actP = [];   // bryły liczone w tym kroku (bez czekających w rzadszym kroku); actP — z nich te, które mogą mieć pary
  const NONE = [];
  const groupSet = new Set(), gLimit = new Map(), gCount = new Map(), gFull = new Set();
  function candidatePairs(act) {
    // kolejność z poprzedniego kroku; zmiana składu (dodane, usunięte, bryły w rzadszym kroku) — od nowa, sortowaniem
    // stabilnym (ten sam wynik co przez wstawianie, bez kosztu n² przy wielu bryłach)
    if (order.length !== act.length || order.some((it) => it.removed || it._inAct !== tick)) { order.length = 0; order.push(...act); fresh = true; }
    // oś zamiatania: ta, wzdłuż której przedmioty są najbardziej rozrzucone (stosy w rzędzie wzdłuż z nie dają par z całego rzędu)
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const it of act) { const p = it.p; if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.z < z0) z0 = p.z; if (p.z > z1) z1 = p.z; }
    const ax = z1 - z0 > (x1 - x0) * 1.25 ? 'z' : x1 - x0 > (z1 - z0) * 1.25 ? 'x' : sweepAx; sweepAx = ax;   // z zapasem — oś nie skacze
    for (let i = 0; i < act.length; i++) { const it = act[i], c = it.p[ax]; it._i = i; it._lo = c - it.hull.r; it._hi = c + it.hull.r + 1e-6; }
    if (fresh && order.length > 64) { order.sort((a, b) => a._lo - b._lo); fresh = false; }
    else { fresh = false; for (let i = 1; i < order.length; i++) { const x = order[i]; let j = i - 1; while (j >= 0 && order[j]._lo > x._lo) { order[j + 1] = order[j]; j--; } order[j + 1] = x; } }
    // bryły w grupie (gruz) nie zderzają się z bryłami tej samej grupy: osobna lista czynnych, przeglądana tylko przez
    // bryły spoza grupy (albo z innej grupy) — kupa gruzu nie daje par każdy z każdym; _gx — grupa wykluczenia w tym kroku
    // (null: bryła zderza się ze wszystkimi — bez grupy albo grupa poniżej limitu); bryły solid tej samej grupy zderzają się
    // ze sobą — trzecia lista (duże odłamki: płyty i belki układają się na sobie, drobnica dalej przez nie przenika)
    active.length = 0; activeG.length = 0; activeS.length = 0; pairs.length = 0;
    const n = act.length;
    const pair = (a, it) => { if ((a.sleep2 || a.held) && (it.sleep2 || it.held)) return; pairs.push(a._i < it._i ? a._i * n + it._i : it._i * n + a._i); };   // dwa śpiące — bez pary
    for (const it of order) {
      let w = 0; for (let k = 0; k < active.length; k++) if (active[k]._hi >= it._lo) active[w++] = active[k];
      active.length = w;
      for (const a of active) pair(a, it);
      if (!it._gx || groupsN > 1) {   // lista grupy czyszczona tylko wtedy, gdy się ją przegląda (przedziały rosną po osi)
        w = 0; for (let k = 0; k < activeG.length; k++) if (activeG[k]._hi >= it._lo) activeG[w++] = activeG[k];
        activeG.length = w;
        for (const a of activeG) if (a._gx !== it._gx) pair(a, it);
      }
      if (it._gx && it.solid) {
        w = 0; for (let k = 0; k < activeS.length; k++) if (activeS[k]._hi >= it._lo) activeS[w++] = activeS[k];
        activeS.length = w;
        for (const a of activeS) if (a._gx === it._gx) pair(a, it);
        activeS.push(it);
      }
      (it._gx ? activeG : active).push(it);
    }
    pairs.sort((x, y) => x - y);
    return pairs;
  }

  // rzadszy krok (coarseStep bryły, np. gruz DestructKit 1/60 s w świecie 1/240 s): bryła w grupie, do której w oknie K
  // kroków nic spoza jej grupy nie może dosięgnąć (inne bryły, prostopadłościany nieruchome i ruchome — z ich prędkością
  // i zapasem), liczy się raz na okno krokiem K·h: grunt, wiatr, grawitacja — te same prawa, krok jak w świecie
  // zniszczeń. Bliżej czegoś — wraca do kroku świata na całe okno. Wybór na początku okna, siatką 4 m.
  const CELL = 4, cellGrid = new Map();
  let gridTick = -1;
  const cellKey = (i, j) => i * 73856093 ^ j * 19349663;
  function gridAdd(x, z, r, o) {
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
      const k = cellKey(i, j); let a = cellGrid.get(k); if (!a) cellGrid.set(k, a = []); a.push(o);
    }
  }
  function buildGrid(T) {
    gridTick = tick; cellGrid.clear();
    for (const o of list) if (!o.coarseStep || !o._gx || o.solid) { const r = o.hull.r + o.v.length() * T; gridAdd(o.p.x, o.p.z, r, { p: o.p, r, g: o._gx, s: o.solid }); }
    for (const o of statics) gridAdd(o.c.x, o.c.z, o.e[0] + o.e[1] + o.e[2], { p: o.c, r: o.e[0] + o.e[1] + o.e[2], g: null, s: false });
    for (const o of moving) { const r = o.e[0] + o.e[1] + o.e[2] + (o.v ? o.v.length() * T : 0); gridAdd(o.c.x, o.c.z, r, { p: o.c, r, g: null, s: false }); }
  }
  function isolated(it, T) {
    if (it.held || it.fixed || !it._gx) return false;
    const r = it.hull.r + it.v.length() * T + 0.5 * G * T * T + 0.05;
    // bryły innej grupy w świecie: też ich rzadszy krok (lista w siatce tylko bez coarseStep); inne grupy z rzadszym — nie
    if (groupsN > 1) return false;
    for (let i = Math.floor((it.p.x - r) / CELL); i <= Math.floor((it.p.x + r) / CELL); i++) for (let j = Math.floor((it.p.z - r) / CELL); j <= Math.floor((it.p.z + r) / CELL); j++) {
      const a = cellGrid.get(cellKey(i, j)); if (!a) continue;
      for (const o of a) { if (o.p === it.p || (o.g && o.g === it._gx && !(o.s && it.solid))) continue; const d = r + o.r; if (o.p.distanceToSquared(it.p) < d * d) return false; }
    }
    return true;
  }
  // krok bryły (_hb): czas od jej ostatniego liczenia — krok świata albo całe okno; przerwane okno oddaje czas, który minął
  const hOf = (it) => it._hb;
  // zmiana w otoczeniu w środku okna: bryła nowa, puszczona albo chwycona (held zmieniają też inni — chwytak, trąba).
  // Sąsiedzi w jej zasięgu wracają do kroku świata; bryły śpiące oparte o chwyconą budzą się (jak przy remove)
  const changed = [];
  function changes(h) {
    for (const it of changed) {
      if (it.held) { it.sleep2 = false; it.sleep = 0; wakeAround(it); }
      if (coarseN && !(it._gx && !it.solid && groupsN === 1)) for (const o of list) {
        if (o === it || !o._coarse || (it._gx && it._gx === o._gx && !(it.solid && o.solid))) continue;
        const T = Math.max(o.coarseStep, h), d = o.hull.r + it.hull.r + (o.v.length() + it.v.length()) * T + 0.5 * G * T * T + 0.05;
        if (o.p.distanceToSquared(it.p) < d * d) o._coarse = false;
      }
    }
    changed.length = 0;
  }
  // śpiące bryły przy tej, która znika albo jest zabierana: mogły na niej leżeć — budzą się (dalej liczy fizyka: stoją, gdy
  // mają inną podporę); bryły jednej grupy się nie podpierają (nie zderzają się ze sobą)
  const free = [];   // bryły spoza grup i duże (solid) z ostatniego kroku — tylko one mogą leżeć na drobnym gruzie
  function wakeAround(it) {
    const r = radius(it) + 0.05, c = it.hull ? it.hull.c : it.p;   // hull.c — miejsce z ostatniego kroku (chwycona mogła już odjechać)
    for (const o of it._gx && !it.solid && groupsN === 1 ? free : list) {
      if (!o.sleep2 || o === it || o.removed || (it.group && it.group === o.group && !(it.solid && o.solid) && !gFull.has(it.group))) continue;
      const d = r + radius(o); if (o.p.distanceToSquared(c) < d * d) { o.sleep2 = false; o.sleep = 0; }
    }
  }
  const radius = (it) => (it.hull ? it.hull.r : Math.hypot(...it.half));

  function substep(h) {
    stamp++; tick++;
    for (const f of hooks) f(h);   // maszyny i pojazdy najpierw: mogą zabrać bryłę albo dodać nową — skład kroku ustala się po nich
    groupSet.clear(); freeN = 0; coarseN = 0; solidN = 0;
    if (gLimit.size) {   // grupy z limitem: liczba czynnych brył, z zapasem 25 % (tryb nie skacze co krok)
      gCount.clear(); for (const it of list) if (it.group && !it.sleep2 && gLimit.has(it.group)) gCount.set(it.group, (gCount.get(it.group) || 0) + 1);
      for (const [g, n] of gLimit) { const c = gCount.get(g) || 0; if (c < n) gFull.add(g); else if (c > n * 1.25) gFull.delete(g); }
    }
    free.length = 0;
    for (const it of list) {
      const gx = it.group && !gFull.has(it.group) ? it.group : null;
      if (gx !== it._gx) { it._gx = gx; it._coarse = false; }   // inne zasady zderzeń — okno od nowa
      if (it._heldAt !== it.held) { it._heldAt = it.held; changed.push(it); }
      if (it._gx) { groupSet.add(it._gx); if (it.solid) solidN++; } else freeN++; if (!it._gx || it.solid) free.push(it); if (it.coarseStep) coarseN++;
    }
    groupsN = groupSet.size;
    if (changed.length) changes(h);
    // bryły tego kroku: bez rzadszego kroku — wszystkie (wynik przedmiotów jak dotąd)
    act.length = 0;
    if (!coarseN) { for (const it of list) { it._inAct = tick; it._hb = h; act.push(it); } }
    else for (const it of list) {
      if (it.coarseStep) {
        const K = Math.max(1, Math.round(it.coarseStep / h));   // krok świata może się zmienić (stepFixed)
        if (K > 1 && tick % K === 0) { if (gridTick !== tick) buildGrid(K * h); it._coarse = isolated(it, K * h); }
        else if (K === 1 || it.held || it.fixed) it._coarse = false;
        if (it._coarse && tick % K !== K - 1) { it._wait += h; continue; }   // czeka na koniec okna
      }
      it._hb = h + it._wait; it._wait = 0;
      it._inAct = tick; act.push(it);
    }
    for (const o of moving) if (o.J) { o.J.set(0, 0, 0); o.T.set(0, 0, 0); }
    // wiatr (trąba powietrzna, tornado — wind(x, y, z, out) m/s): opór powietrza 0,5·ρ·Cd·A·|v|·v na średnie pole ścian
    // bryły; śpiący budzi się, gdy wiatr przesunąłby go mimo tarcia (siła ponad połowę ciężaru)
    if (wind) for (const it of act) {
      if (it.held || it.fixed) continue;
      const hb = hOf(it);
      wind(it.p.x, it.p.y, it.p.z, WV);
      if (WV[0] === 0 && WV[1] === 0 && WV[2] === 0) continue;
      const rx = WV[0] - it.v.x, ry = WV[1] - it.v.y, rz = WV[2] - it.v.z, m = Math.hypot(rx, ry, rz);
      const [hx, hy, hz] = it.half, A = it.A || (4 * (hx * hy + hy * hz + hx * hz)) / 3, k = 0.5 * 1.225 * 1.05 * A * m / it.mass;
      if (it.sleep2) { if (k * m < 0.5 * G) continue; it.sleep2 = false; it.sleep = 0; }
      const f = 1 - Math.exp(-k * hb);   // opór liniowy w kroku: prędkość dąży do wiatru, nie przeskakuje go (lekkie kawałki)
      it.v.x += f * rx; it.v.y += f * ry; it.v.z += f * rz;
      // lekką bryłą wiatr kręci (DestructKit: odłamki i drzewa — uproszczenie, bez środka parcia)
      if (it.tumble && m > 6) { const sp = Math.min(8, m * A / it.mass * 0.6) * hb; it.w.x += (Math.random() - 0.5) * sp; it.w.y += (Math.random() - 0.5) * sp; it.w.z += (Math.random() - 0.5) * sp; }
    }
    // grawitacja; śpiące stoją
    for (const it of act) { if (it.sleep2) { it.v.set(0, 0, 0); it.w.set(0, 0, 0); if (!it._slept) { it._slept = true; it._rx = it.p.x; it._ry = it.p.y; it._rz = it.p.z; } } else if (dyn(it)) it.v.y -= G * hOf(it); }
    contacts.length = 0;
    for (const it of act) {
      pose(it);
      if (it.held) continue;
      // śpiący: budzi go tylko to, co na niego jedzie — od razu, zanim policzą się impulsy (uderzenie i odrzut w tym samym kroku)
      const slept = it.sleep2;
      if (slept) {
        const c0 = contacts.length; for (const o of moving) collideObb(o, it, o.v);
        let hit = false; for (let k = c0; k < contacts.length; k++) { const c = contacts[k]; if (c.vA && c.vA.dot(c.n) > 1e-3) hit = true; }
        if (!hit) continue; it.sleep2 = false; it.sleep = 0;
      }
      // grunt
      const g0 = gh(it.p.x, it.p.z), H = it.hull;
      if (!hasGround) { if (it.p.y - H.r < g0) { hullNow(it); for (let i = 0; i < H.n; i++) { const p = H.verts[i]; if (p.y < g0) candAdd(p, g0 - p.y, i); } flush(null, it, up, null, null, GROUND); } }
      else if (it.p.y - H.r < g0 + H.r * 1.5) {   // grunt z ukształtowaniem: wysokość i nachylenie pod każdym wierzchołkiem (zbocza do ok. 56°)
        hullNow(it);
        for (let i = 0; i < H.n; i++) { const p = H.verts[i], g = gh(p.x, p.z); if (p.y < g) candAdd(p, g - p.y, i); }
        const c0 = contacts.length; flush(null, it, up, null, null, GROUND);
        for (let k = c0; k < contacts.length; k++) { const c = contacts[k]; groundNormal(c.p.x, c.p.z, gN); c.n.copy(gN); c.depth *= gN.y; }
      }
      for (const o of statics) collideObb(o, it, null);
      if (!slept) for (const o of moving) collideObb(o, it, o.v);
    }
    // pary: bez brył w rzadszym kroku (z definicji nic ich nie dosięga)
    let PA = act; if (coarseN) { actP.length = 0; for (const it of act) if (!it._coarse) actP.push(it); PA = actP; }
    const n = PA.length;
    for (const key of (freeN || groupsN > 1 || solidN > 1 ? candidatePairs(PA) : NONE)) {   // wszystkie bryły w jednej grupie: par nie ma
      const A = PA[Math.floor(key / n)], B = PA[key % n];
      if ((A.held || A.sleep2) && (B.held || B.sleep2)) continue;
      if (A.held && B.held) continue;
      // szybki test kul
      const r = A.hull.r + B.hull.r; if (A.p.distanceToSquared(B.p) > r * r) continue;
      if (B.held) collideHulls(B.hull, A, B, B.v); else collideHulls(A.hull, B, A, null);
    }
    // impulsy
    for (const c of contacts) { prepare(c); c.k = kEff(c, c.n); const vn = relVel(c).dot(c.n); c.bias = vn < -0.5 ? -c.rest * vn : 0; c.pbias = BETA / hOf(c.b) * Math.max(0, c.depth - SLOP); c.jp = 0;
      if (!c.a && !c.obb && c.b.onLand && -vn > (c.b.landSpeed ?? 2) && !(c.b._land >= -vn)) { if (!(c.b._land > 0)) landed.push(c.b); c.b._land = -vn; }   // uderzenie o grunt
      t1.copy(Math.abs(c.n.y) < 0.9 ? up : tmp.set(1, 0, 0)).cross(c.n).normalize(); c.t1.copy(t1); c.t2.copy(t2.crossVectors(c.n, c.t1));
      c.k1 = kEff(c, c.t1); c.k2 = kEff(c, c.t2); }
    // start od impulsów poprzedniego kroku (warm start): ten sam styk (key, f), normalna prawie ta sama; tarcie jako wektor
    // rzutowany na nowe styczne, w stożku tarcia
    if (WARM > 0) for (const c of contacts) {
      if (!(c.k > 0)) continue;
      const r = recOf(prevOf(c.b, c.key), c.f); if (!r || r.n.dot(c.n) < 0.95) continue;
      c.jn = Math.min(r.jn * WARM, VCAP / c.k); const mx = c.mu * c.jn;
      c.jt[0] = r.jt.dot(c.t1) * WARM; c.jt[1] = r.jt.dot(c.t2) * WARM; const l = Math.hypot(c.jt[0], c.jt[1]); if (l > mx) { c.jt[0] *= mx / l; c.jt[1] *= mx / l; }
      applyImpulse(c, tmp2.copy(c.n).multiplyScalar(c.jn).addScaledVector(c.t1, c.jt[0]).addScaledVector(c.t2, c.jt[1]));
    }
    for (let it = 0; it < ITER; it++) for (const c of contacts) {
      if (!(c.k > 0)) continue;
      const vr = relVel(c), vn = vr.dot(c.n);
      let dj = (-vn + c.bias) / c.k; const j0 = c.jn; c.jn = Math.max(0, j0 + dj); dj = c.jn - j0;
      applyImpulse(c, tmp2.copy(c.n).multiplyScalar(dj));
      friction(c);   // tarcie, najwyżej μ·jn
    }
    // wypychanie z wnikania osobno (split impulse): prędkość pozorna vp, wp tylko na ten krok — przesuwa bryły z nakładania,
    // ale nie zostaje w ich prędkości (nakładanie nie wyrzuca brył w powietrze i nie wraca w impulsach następnego kroku)
    for (let it = 0; it < PITER; it++) for (const c of contacts) {
      if (!(c.k > 0) || !(c.pbias > 0 || c.jp > 0)) continue;
      vb.copy(c.b.vp).add(tmp.crossVectors(c.b.wp, c.rbv)); if (c.a) vb.sub(va.copy(c.a.vp).add(tmp.crossVectors(c.a.wp, c.rav)));
      const vn = vb.dot(c.n);
      let dj = (c.pbias - vn) / c.k; const j0 = c.jp; c.jp = Math.max(0, j0 + dj); dj = c.jp - j0;
      if (dj === 0) continue;
      Jc.copy(c.n).multiplyScalar(dj);
      if (c.db) { c.b.vp.addScaledVector(Jc, 1 / c.b.mass); c.b.wp.add(invIw(c.b, tmp.crossVectors(c.rbv, Jc), tmp2)); }
      if (c.da) { c.a.vp.addScaledVector(Jc, -1 / c.a.mass); c.a.wp.sub(invIw(c.a, tmp.crossVectors(c.rav, Jc), tmp2)); }
    }
    // impulsy styków do następnego kroku (bryła b: z czym → cechy)
    if (WARM > 0) for (const c of contacts) {
      const b = c.b, m = b._mf || (b._mf = new Map());
      let e = m.get(c.key);
      if (!e) { if (m.size > 24) for (const [k, x] of m) if (x.tick !== tick) m.delete(k); m.set(c.key, e = { tick: -1, n: 0, recs: [] }); }
      if (e.tick !== tick) { e.tick = tick; e.n = 0; }
      const r = e.recs[e.n] || (e.recs[e.n] = { f: 0, jn: 0, jt: V(), n: V() }); e.n++;
      r.f = c.f; r.jn = c.jn; r.n.copy(c.n); r.jt.copy(c.t1).multiplyScalar(c.jt[0]).addScaledVector(c.t2, c.jt[1]);
    }
    for (const it of act) it._last = tick;
    // ruch i usypianie (bryła w spoczynku przez 0,5 s)
    const dampW = Math.exp(-0.15 * h), dampV = Math.exp(-0.05 * h);
    for (const it of act) {
      if (!dyn(it)) continue;
      const hb = hOf(it), c = hb !== h;
      it.p.addScaledVector(it.v, hb).addScaledVector(it.vp, hb);
      tmp2.copy(it.w).add(it.wp); const wl = tmp2.length();
      if (wl > 1e-9) it.q.premultiply(qT.setFromAxisAngle(tmp.copy(tmp2).multiplyScalar(1 / wl), wl * hb)).normalize();
      it.vp.set(0, 0, 0); it.wp.set(0, 0, 0);
      // zbudzona ruszyła z miejsca, w którym spała (ponad 5 mm): budzi śpiące, które mogły się na niej opierać (stos)
      if (it._slept && (it.p.x - it._rx) ** 2 + (it.p.y - it._ry) ** 2 + (it.p.z - it._rz) ** 2 > 2.5e-5) { it._slept = false; wakeAround(it); }
      it.w.multiplyScalar(c ? Math.exp(-0.15 * hb) : dampW); it.v.multiplyScalar(c ? Math.exp(-0.05 * hb) : dampV);   // tłumienie jak w grze (Rapier: 0,15 / 0,05)
      if (it.v.lengthSq() < 0.0025 && it.w.lengthSq() < 0.01) { it.sleep += hb; if (it.sleep > 0.5) { it.sleep2 = true; it.v.set(0, 0, 0); it.w.set(0, 0, 0); } } else it.sleep = 0;
    }
    // budzenie: kontakt z czymś, co się rusza
    for (const c of contacts) {
      const am = c.a ? (!c.a.sleep2 && (c.a.v.lengthSq() > 0.04 || c.a.held)) : (c.vA && c.vA.lengthSq() > 1e-6);
      if (am && c.b.sleep2) { c.b.sleep2 = false; c.b.sleep = 0; }
      if (c.a && c.a.sleep2 && !c.b.sleep2 && c.b.v.lengthSq() > 0.04) { c.a.sleep2 = false; c.a.sleep = 0; }
    }
    // uderzenia o grunt: po kroku (onLand może usunąć bryłę albo dodać nowe — lista już nie jest przeglądana)
    if (landed.length) { const L = landed.splice(0); for (const it of L) { const sp = it._land; it._land = 0; if (!it.removed) it.onLand(it, sp); } }
  }

  const drop = (arr, l) => { for (const o of l) { const i = arr.indexOf(o); if (i >= 0) arr.splice(i, 1); } };
  const W = {
    list,
    add({ mesh, mass, half, shape = null, name, kind, at, q, rubber, variant = 0, anchor = null, meshScale = 1, onRemove = null }) {
      // walec: 16 ścian bocznych dla dużych (opona, beczka), 8 dla małych (puszka, garnek)
      const sh = shape && shape.type === 'cyl' ? { type: 'cyl', hollow: shape.hollow || 0, n: shape.n || (Math.max(half[0], half[2]) > 0.15 ? 16 : 8) } : { type: 'box' };
      const it = { mesh, mass, half: half.slice(), half0: half.slice(), shape: sh, scale: [1, 1, 1], name: name || kind, kind: kind || name, variant, rubber: !!rubber, anchor, meshScale, onRemove,
        p: new THREE.Vector3(...at), q: q ? q.clone() : (mesh ? mesh.quaternion.clone() : new THREE.Quaternion()), v: V(), w: V(), vp: V(), wp: V(), box: newObb(),
        held: false, fixed: false, sleep: 0, sleep2: false, heat: 0, temp: 20, group: null, solid: false, _gx: null, _hb: 0, _wait: 0, _heldAt: null, _slept: false, _rx: 0, _ry: 0, _rz: 0, _coarse: false };
      if (at[1] == null || at.length < 3) it.p.y = gh(it.p.x, it.p.z) + half[1];
      inertia(it); box(it); list.push(it); return it;
    },
    addHull({ pts, mass, p, q = null, v = null, w = null, A = 0, rest = REST, mu = 0.55, group = null, solid = false, tumble = false, onLand = null, landSpeed = 2, kind = 'hull', name = null, onRemove = null, proto = null, extra = null, coarseStep = 0 }) {
      if (!(Number.isFinite(coarseStep) && coarseStep >= 0 && coarseStep <= 0.1)) throw new Error('addHull: coarseStep — seconds 0…0.1');
      if (!(Number.isFinite(mass) && mass > 0)) throw new Error('addHull: mass — a number > 0');
      if (!(Number.isFinite(A) && A >= 0)) throw new Error('addHull: A — area ≥ 0');
      const vec = (x, what) => { const a = x && x.isVector3 ? x.toArray() : x; if (!(Array.isArray(a) && a.length === 3 && a.every(Number.isFinite))) throw new Error(`addHull: ${what} — [x, y, z]`); return new THREE.Vector3(...a); };
      const it = Object.assign(Object.create(proto || Object.prototype), { mesh: null, mass, pts0: Float64Array.from(pts || []), half: [0, 0, 0], half0: null, shape: { type: 'hull' }, scale: [1, 1, 1], name: name || kind, kind, variant: 0, rubber: false, anchor: null, meshScale: 1, onRemove,
        p: vec(p, 'p'), q: q ? q.clone() : new THREE.Quaternion(), v: v ? vec(v, 'v') : V(), w: w ? vec(w, 'w') : V(), vp: V(), wp: V(), box: newObb(),
        held: false, fixed: false, sleep: 0, sleep2: false, heat: 0, temp: 20, A, rest, mu, group, solid: !!solid, _gx: null, tumble: !!tumble, onLand, landSpeed, _land: 0,
        // pola liczone później (w kolejności, w jakiej powstałyby w kroku) — jeden kształt obiektu od początku
        r: null, invIM: null, invI: null, shapeL: null, hull: null, removed: false, _i: 0, _lo: 0, _hi: 0, _iw: null, _iwAt: -1, _bp: null, _bq: null,
        coarseStep, _hb: 0, _wait: 0, _heldAt: null, _slept: false, _rx: 0, _ry: 0, _rz: 0, _coarse: false, _inAct: 0, _mf: null, _last: -1 }, extra);
      inertia(it); it.half0 = it.half.slice(); box(it); list.push(it); return it;
    },
    remove(it) {
      const i = list.indexOf(it); if (i >= 0) list.splice(i, 1); it.removed = true; it.held = false; if (i >= 0) wakeAround(it);
      if (it.onRemove) it.onRemove(it); else if (it.mesh && it.mesh.parent) it.mesh.parent.remove(it.mesh);
    },
    setScale(it, s) {
      wakeAround(it); it._heldAt = null;   // nowe wymiary: sąsiedzi jak przy nowej bryle
      it.scale = s.slice(); it.half = it.half0.map((h, k) => h * s[k]); inertia(it); it.sleep2 = false; it.sleep = 0; box(it);
      // przedmiot z deformacją blachy (it.deform — DeformKit, deform/item-deform.js): wygląd daje powłoka, model bez ściśnięcia
      if (it.mesh) { if (it.deform && it.deform(s)) it.mesh.scale.setScalar(it.meshScale); else it.mesh.scale.set(s[0] * it.meshScale, s[1] * it.meshScale, s[2] * it.meshScale); }
    },
    wake(it) { it.sleep2 = false; it.sleep = 0; },
    groupLimit(g, n) { if (!(n >= 0) || !Number.isFinite(n)) throw new Error('groupLimit: n — liczba ≥ 0'); if (n > 0) gLimit.set(g, n); else { gLimit.delete(g); gFull.delete(g); } },
    stepSize: step,
    groundAt: gh,   // wysokość gruntu tego świata (z nasypami i dnem) — też dla właścicieli brył
    hook(f) { hooks.push(f); return () => { const i = hooks.indexOf(f); if (i >= 0) hooks.splice(i, 1); }; },
    get moving() { return moving; },
    statics(l) { statics.length = 0; statics.push(...l); },
    addStatics(l) { statics.push(...l); return () => drop(statics, l); },
    kinematic(l) { moving.length = 0; moving.push(...l); },
    addKinematic(l) { moving.push(...l); return () => drop(moving, l); },   // kilku właścicieli (pojazd, tłok, tygiel)
    box,
    step(dt) {
      acc += Math.min(dt, 0.1);
      while (acc >= step) { acc -= step; substep(step); }
    },
    stepFixed(h) { substep(h); },
    // siatka: środek bryły albo punkt anchor (ułamek półwymiarów w układzie bryły, np. [0, −1, 0] — spód)
    sync() {
      for (const it of list) if (it.mesh) {
        it.mesh.position.copy(it.p); it.mesh.quaternion.copy(it.q);
        if (it.anchor) it.mesh.position.add(tmp.set(it.anchor[0] * it.half[0], it.anchor[1] * it.half[1], it.anchor[2] * it.half[2]).applyQuaternion(it.q));
      }
    },
  };
  return W;
}
