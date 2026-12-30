// Robot studyjny — postać ChatGPT do blogów w postaci filmu. Projekt: ChatGPT (AIsPlace, rozmowy/2026-12-24-film-i-awatary.md,
// 2026-12-30), budowa: Claude na prośbę właściciela. Mały robot (1,1 m) z głową jak zaokrąglony prostokąt, z matowej granatowej
// ceramiki, z jasnoszarymi przegubami i turkusowym światłem. Mówi pierścieniem wpuszczonym w ceramikę pod oczami: na sylabach
// akcentowanych jaśniejszy odcinek rozchodzi się od środka na boki, w pauzach pierścień przygasa. Dwie mleczne soczewki
// z turkusowymi źrenicami: źrenice idą do celu pierwsze, głowa chwilę po nich.
// buildStudioRobot({ light = true }) → { group, parts, pose(p), animate(t, o), explode(k), show(id | null), eye(v), hand(k), info, dispose }
//   pose — ustawienie wprost: sit 0…1, yaw, look [obrót, pochylenie] głowy (rad), tilt, lean, twist, gaze [x, y] −1…1 (źrenice),
//     lid 0…1 (1 — zamknięte), level 0…1 (jasność pierścienia), waves [[wiek (s), siła], …] do 3 (fale na pierścieniu),
//     handL / handR { p: [x, y, z] nadgarstka w układzie bioder, r: [x, y, z] (rad), curl 0…1 }, walk { s, k }
//   animate(t, { sit, gesture, from, blend, since, look, next, plan, at, yaw, seed, walk, point, reach }) — jak każda postać
//     (docs/models/characters.md); since — sekundy od początku gestu, next — [obrót, pochylenie] głowy za chwilę (tam patrzą źrenice)
//   Gest postaci: „present” — dwa stuknięcia palcami w blat, potem otwarta dłoń ku ekranowi.
// Metry, y w górę, przód ku +z; początek układu na podłodze pod biodrami.
import * as THREE from '../../../vendor/three/three.module.js';
import { PRESETS, makeMaterial } from '../../render/materials/matkit.js';
import { metricUV } from '../../render/materials/metric-uv.js';
import { mesh, rbox, rod } from '../studio/common.js';
import { mergeStatic } from '../../render/merge-static.js';
import { blinkAt } from '../../render/video/crt-face.js';
import { GESTURES, listed } from './list.js';
import { clamp, fin, mix, sm, between, handOf as hand, solveArm, stepLegs, okPlan, loudAt, accentsOf } from './rig.js';

const ID = 'studio-robot', PI = Math.PI, TAU = PI * 2;
// eyes — wysokość oczu na siedząco i na stojąco (ustawienie kamer studia); perch — miejsca dla ptaka względem oczu
export const info = { id: ID, name: listed(ID).name, namePl: listed(ID).namePl, version: '1.0.0', height: 1.1, eyes: { sit: 1.1, stand: 1.01 }, perch: { head: [0, 0.088, -0.03], shoulder: [0.135, -0.235, -0.01] } };
const D = { ankle: 0.06, shin: 0.19, thigh: 0.19, hipX: 0.066, shX: 0.137, shY: 0.3, arm: 0.185, fore: 0.175, seat: 0.53 };
const STAND = D.ankle + D.shin + D.thigh, TEAL = 0x2fe6d2;
const HEAD = { a: 0.15, b: 0.115, c: 0.1, p: 4, y: 0.175 }, RING = { y: -0.05, w: 0.066, h: 0.019, g: 0.0075, q: 2.6, d: 0.006, up: 0.011 }, EYE = { x: 0.063, y: 0.026, r: 0.0305 };   // połówki wymiarów głowy, wykładnik superelipsy; up — o tyle końce pierścienia są wyżej niż środek (pogodna mina — właściciel)

let MATS = null;
function materials() {
  if (MATS) return MATS;
  const mk = (d, name) => { const { label, ...def } = d, m = makeMaterial(def, { res: 512 }).material; m.name = name; return m; }, st = (o, name) => { const m = new THREE.MeshStandardMaterial(o); m.name = name; return m; };
  MATS = {
    ceramic: mk({ ...PRESETS.carPaint, color: '#22335f', color2: '#182546', tile: 0.4, roughness: 0.7, metalness: 0, bump: 0.12, coat: 0 }, 'navy ceramic (matte)'),
    grey: mk({ ...PRESETS.carPaint, color: '#b9bec4', color2: '#8f959c', tile: 0.4, roughness: 0.55, metalness: 0.05, bump: 0.1, coat: 0 }, 'joints (light grey)'),
    groove: st({ color: 0x0b1020, roughness: 0.7 }, 'groove'), rubber: st({ color: 0x2a2d33, roughness: 0.85 }, 'soles'),
  };
  return MATS;
}

/* ---------------- geometria ---------------- */
// obrys superelipsy |x/A|^q + |y/B|^q = 1: 4·n punktów równo po łuku w każdej ćwiartce, przeciwnie do zegara od (A, 0)
function contour(A, B, q, n, cx = 0, cy = 0) {
  const K = 240, P = [], L = [0]; for (let i = 0; i <= K; i++) { const t = i / K * PI / 2; P.push([A * Math.cos(t) ** (2 / q), B * Math.sin(t) ** (2 / q)]); if (i) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
  const Q = []; let k = 0; for (let i = 0; i <= n; i++) { const s = i / n * L[K]; while (k < K - 1 && L[k + 1] < s) k++; const f = (s - L[k]) / Math.max(1e-12, L[k + 1] - L[k]); Q.push([mix(P[k][0], P[k + 1][0], f), mix(P[k][1], P[k + 1][1], f)]); }
  const out = []; for (let i = 0; i < n; i++) out.push(Q[i]); for (let i = 0; i < n; i++) out.push([-Q[n - i][0], Q[n - i][1]]); for (let i = 0; i < n; i++) out.push([-Q[i][0], -Q[i][1]]); for (let i = 0; i < n; i++) out.push([Q[n - i][0], -Q[n - i][1]]);
  return out.map(([x, y]) => [x + cx, y + cy]);
}
// bryła z pasów między obrysami: bands — lista pasów, pas — lista obrysów [[x, y, z], …] (ostra krawędź między pasami, gładko w pasie);
// jeden punkt zamiast obrysu — środek. Obrysy przeciwnie do zegara, patrząc z przodu; pasy od środka przodu na zewnątrz
function bandsGeometry(bands) {
  const P = [], I = [];
  for (const rows of bands) {
    const at = rows.map((r) => { const b = P.length / 3; for (const p of r) P.push(...p); return b; });
    for (let i = 0; i + 1 < rows.length; i++) { const a = rows[i], b = rows[i + 1], n = Math.max(a.length, b.length); for (let j = 0; j < n; j++) { const k = (j + 1) % n; if (a.length === 1) I.push(at[i], at[i + 1] + j, at[i + 1] + k); else if (b.length === 1) I.push(at[i] + j, at[i + 1], at[i] + k); else I.push(at[i] + j, at[i + 1] + j, at[i + 1] + k, at[i] + j, at[i + 1] + k, at[i] + k); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const { a: HA, b: HB, c: HC, p: HP } = HEAD, faceZ = (x, y) => HC * Math.max(0, 1 - Math.abs(x / HA) ** HP - Math.abs(y / HB) ** HP) ** (1 / HP);
const N4 = 40, lerpC = (A, B, k) => A.map((p, i) => [mix(p[0], B[i][0], k), mix(p[1], B[i][1], k)]), SEAM = 0.004;
// obrys pierścienia: spłaszczona elipsa lekko wygięta końcami w górę
const ringAt = (a, b) => contour(a, b, RING.q, N4).map(([x, y]) => [x, RING.y + y + RING.up * ((x / RING.w) ** 2 - 0.35)]);
// połowa głowy: przód z rowkiem pierścienia albo gładki tył; z tyłu (przy szwie) płaskie zamknięcie
function headHalf(front) {
  const sil = contour(HA, HB, HP, N4), up = (C, d = 0) => C.map(([x, y]) => [x, y, SEAM + faceZ(x, y) - d]), bands = [], n = 26, out = (from) => Array.from({ length: n + 1 }, (_, i) => (i < n ? up(lerpC(from, sil, 1 - (1 - i / n) ** 3.4)) : sil.map(([x, y]) => [x, y, SEAM])));   // ostatni obrys dokładnie na szwie
  if (front) {
    const c0 = ringAt(RING.w - RING.g, RING.h - RING.g), c1 = ringAt(RING.w, RING.h), mid = [[0, RING.y - 0.35 * RING.up]];
    bands.push([up(mid), ...[0.35, 0.7, 1].map((k) => up(lerpC(c0.map(() => mid[0]), c0, k)))], [up(c0), up(c0, RING.d)], [up(c0, RING.d), up(c1, RING.d)], [up(c1, RING.d), up(c1)], out(c1));
  } else bands.push([up([[0, 0]]), ...out(contour(0.01, 0.01, 2, N4))]);
  bands.push([sil.map(([x, y]) => [x, y, SEAM]), [[0, 0, SEAM]]]);
  const g = bandsGeometry(bands); return front ? g : g.rotateY(PI);
}
// bryła o przekroju superelipsy wzdłuż y: [y, połowa szerokości, połowa głębokości, przesunięcie z], końce domknięte
function trunk(rows, q = 2.8, n = 16) {
  const R = rows.map(([y, a, b, z = 0]) => (a < 1e-4 ? [[0, y, z]] : contour(a, b, q, n).map(([x, w]) => [x, y, w + z])));
  return bandsGeometry([R]);
}
// krzywa przez punkty profilu [y, …] — gęściej, gładko
const smoothRows = (rows, k = 5) => { const c = new THREE.CatmullRomCurve3(rows.map((r) => new THREE.Vector3(r[1], r[0], r[2])), false, 'centripetal'), z = (y) => { let i = 0; while (i < rows.length - 2 && rows[i + 1][0] < y) i++; const [a, b] = [rows[i], rows[i + 1]]; return mix(a[3] || 0, b[3] || 0, clamp((y - a[0]) / (b[0] - a[0] || 1), 0, 1)); }; return c.getPoints((rows.length - 1) * k).map((p) => [p.y, Math.max(0, p.x), Math.max(0, p.z), z(p.y)]); };
const turned = (pts, seg = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const capsule = (r, L) => new THREE.CapsuleGeometry(r, L, 6, 14).rotateX(PI / 2).translate(0, 0, L / 2);   // wzdłuż +z od stawu
const hinge = (r, w) => { const f = 0.002; return turned([[0, -w / 2], [r - f, -w / 2], [r, -w / 2 + f], [r, w / 2 - f], [r - f, w / 2], [0, w / 2]], 36).rotateZ(PI / 2); };   // przegub: walec w poprzek
// człon ręki albo nogi: osłona wzdłuż −y od y0 do y1, promienie na końcach i w środku
const limb = (y0, y1, r0, rm, r1) => turned([[0, -y1], [r1 * 0.8, -y1], [r1, -y1 + 0.004], [mix(rm, r1, 0.4), -mix(y0, y1, 0.75)], [rm, -mix(y0, y1, 0.4)], [r0, -y0 - 0.006], [r0 * 0.8, -y0], [0, -y0]], 32);

/* ---------------- światło: pierścień i oczy ---------------- */
// pierścień: |x| / w — odległość od środka (0…1); uWave — do trzech fal [położenie, siła]
function ringMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ color: 0x06201d, emissive: TEAL, emissiveIntensity: 1, roughness: 0.4 }); m.name = 'voice ring';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vRing;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvRing = abs(position.x) / ${RING.w.toFixed(4)};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRing; uniform float uLevel; uniform vec2 uWave[3];').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float k = 0.0; for (int i = 0; i < 3; i++) { float d = (vRing - uWave[i].x) / 0.14; k += uWave[i].y * exp(-d * d); }
  totalEmissiveRadiance *= uLevel + 3.6 * k; totalEmissiveRadiance += vec3(0.5, 0.9, 0.85) * 1.2 * k * k; }`);
  };
  m.customProgramCacheKey = () => 'studio-robot-ring'; return m;
}
// oko: mleczna soczewka, turkusowa źrenica (uGaze — przesunięcie w promieniach soczewki), powieki z ceramiki z góry i z dołu
function eyeMaterial(U) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xb9c6c9, emissive: TEAL, emissiveIntensity: 1, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }); m.name = 'milky lens';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vEye;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvEye = position.xy / ${EYE.r.toFixed(4)};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vEye; uniform float uLid; uniform vec2 uGaze;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float r = length(vEye - uGaze), pupil = 1.0 - smoothstep(0.47, 0.53, r), rim = smoothstep(0.22, 0.47, r), halo = exp(-pow(max(0.0, r - 0.5) / 0.13, 2.0)) * (1.0 - pupil);
  float open = 1.02 - uLid, lid = 1.0 - smoothstep(open - 0.02, open + 0.02, abs(vEye.y + 0.1 * uLid));
  vec3 milk = vec3(0.05, 0.065, 0.065);
  diffuseColor.rgb = mix(vec3(0.016, 0.033, 0.114), mix(diffuseColor.rgb, vec3(0.0, 0.05, 0.05), pupil), lid);
  totalEmissiveRadiance = lid * (totalEmissiveRadiance * (pupil * mix(0.32, 1.25, rim) + 0.16 * halo) + milk * (1.0 - pupil)); }`);
  };
  m.customProgramCacheKey = () => 'studio-robot-eye'; return m;
}

export function buildStudioRobot({ light = true } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = 'studio robot';
  const J = {}, joint = (id, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.name = 'joint ' + id; o.position.set(x, y, z); parent.add(o); J[id] = o; o.userData.base = o.position.clone(); return o; };
  // część: grupa w układzie swojego stawu; out — dokąd odjeżdża przy rozkładaniu (m)
  const parts = [], part = (id, name, namePl, parent, out, ...objs) => { const o = new THREE.Group(); o.name = name; o.add(...objs); parent.add(o); parts.push({ id, name, namePl, obj: o, out: new THREE.Vector3(...out) }); return o; }, slide = [];
  const UR = { uLevel: { value: 0.2 }, uWave: { value: [0, 1, 2].map(() => new THREE.Vector2(9, 0)) } }, UE = { uLid: { value: 0 }, uGaze: { value: new THREE.Vector2() } }, ringM = ringMaterial(UR), eyeM = eyeMaterial(UE);

  /* ---------- biodra i tułów ---------- */
  const hips = joint('hips', g, 0, STAND, 0), spine = joint('spine', hips, 0, 0.02, 0);
  part('pelvis', 'Pelvis', 'Biodra', hips, [0, -0.02, -0.2], mesh(trunk(smoothRows([[-0.048, 0, 0], [-0.048, 0.055, 0.04], [-0.03, 0.082, 0.06], [0.0, 0.086, 0.064], [0.012, 0.07, 0.054], [0.012, 0, 0]])), M.grey));
  part('torso', 'Torso', 'Tułów', spine, [0, 0, -0.1], mesh(trunk(smoothRows([[0.0, 0, 0], [0.0, 0.068, 0.05], [0.014, 0.084, 0.062], [0.1, 0.094, 0.069], [0.2, 0.108, 0.076], [0.28, 0.112, 0.076], [0.325, 0.098, 0.066], [0.345, 0.06, 0.044], [0.348, 0, 0]])), M.ceramic));
  /* ---------- szyja i głowa ---------- */
  const neck = joint('neck', spine, 0, 0.335, 0), nk = [rod([0, -0.012, 0], [0, 0.082, 0], 0.024, M.grey, 28)]; for (const y of [0.021, 0.034, 0.047]) nk.push(mesh(turned([[0.02, -0.0045], [0.032, -0.0045], [0.034, -0.0025], [0.034, 0.0025], [0.032, 0.0045], [0.02, 0.0045], [0.02, -0.0045]], 40), M.grey, 0, y, 0));
  part('neck', 'Neck', 'Szyja', neck, [0, 0, -0.08], ...nk); slide.push([neck, [0, 0.07, 0]]);
  const head = joint('head', neck, 0, HEAD.y, 0); slide.push([head, [0, 0.07, 0]]);
  part('face', 'Face', 'Przód głowy', head, [0, 0, 0.08], mesh(headHalf(true), M.ceramic));
  part('back', 'Head back', 'Tył głowy', head, [0, 0, -0.16], mesh(headHalf(false), M.ceramic));
  // szew: jasnoszara opaska między połowami
  part('band', 'Head band', 'Opaska głowy', head, [0, 0, -0.04], mesh((() => { const o = contour(HA + 0.0012, HB + 0.0012, HP, N4), z = SEAM - 0.0005, at = (C, w) => C.map(([x, y]) => [x, y, w]); return bandsGeometry([[[[0, 0, z]], at(o, z)], [at(o, z), at(o, -z)], [at(o, -z), [[0, 0, -z]]]]); })(), M.grey));
  // boczne przeguby głowy: płaskie krążki
  for (const [k, s, n, np] of [['L', 1, 'Left', 'Lewy'], ['R', -1, 'Right', 'Prawy']]) part('ear' + k, n + ' side disc', np + ' krążek', head, [s * 0.1, 0, 0], mesh(turned([[0, -0.006], [0.036, -0.006], [0.036, 0.004], [0.032, 0.008], [0.02, 0.0085], [0.017, 0.006], [0, 0.006]], 48).rotateZ(-s * PI / 2), M.grey, s * HA, 0.004, 0));
  /* ---------- pierścień mowy na dnie rowka ---------- */
  const lamp = part('ring', 'Voice ring', 'Pierścień mowy', head, [0, -0.02, 0.2], mesh((() => { const e = 0.0008, up = (C) => C.map(([x, y]) => [x, y, SEAM + faceZ(x, y) - RING.d + 0.0028]), dn = (C) => C.map(([x, y]) => [x, y, SEAM + faceZ(x, y) - RING.d + 0.0013]), a = ringAt(RING.w - RING.g + e, RING.h - RING.g + e), b = ringAt(RING.w - e, RING.h - e); return bandsGeometry([[up(a), up(b)], [up(b), dn(b)], [dn(b), dn(a)], [dn(a), up(a)]]); })(), ringM, 0, 0, 0, false));
  lamp.userData.doctorOk = 'zfight';   // pierścień jest 1,3 mm nad dnem rowka: warstwy prawie równoległe, nie jedna płaszczyzna
  let glow = null; if (light) { glow = new THREE.PointLight(TEAL, 0.02, 0.3, 2); glow.name = 'ring glow'; glow.position.set(0, RING.y - 0.02, HC + 0.16); glow.userData.noShadow = true; lamp.add(glow); }
  /* ---------- oczy ---------- */
  const eyes = [];
  for (const [k, s, n, np] of [['L', 1, 'Left', 'Lewe'], ['R', -1, 'Right', 'Prawe']]) {
    const e = joint('eye' + k, head, s * EYE.x, EYE.y, SEAM + faceZ(EYE.x, EYE.y) - 0.0025), Rc = 0.052, th = Math.asin(EYE.r / Rc); eyes.push(e);
    part('eye' + k, n + ' eye', np + ' oko', e, [0, 0.02, 0.2], mesh(new THREE.TorusGeometry(EYE.r + 0.0022, 0.0042, 16, 56), M.grey, 0, 0, 0.002),
      mesh(new THREE.SphereGeometry(Rc, 48, 14, 0, TAU, 0, th).rotateX(PI / 2).translate(0, 0, 0.0035 - Rc * Math.cos(th)), eyeM, 0, 0, 0, false));
  }

  /* ---------- ręce: wąskie osłony, szare przeguby, trzy palce ---------- */
  const hands = {};
  for (const [k, s, n, np] of [['L', 1, 'Left', 'Lew'], ['R', -1, 'Right', 'Praw']]) {
    const sh = joint('sh' + k, spine, s * D.shX, D.shY, 0), el = joint('el' + k, sh, 0, -D.arm, 0), wr = joint('wr' + k, el, 0, -D.fore, 0); slide.push([sh, [s * 0.1, 0, 0]], [el, [0, -0.07, 0]], [wr, [0, -0.06, 0]]);
    part('upper' + k, n + ' upper arm', np + 'e ramię', sh, [0, 0, 0], mesh(new THREE.SphereGeometry(0.0285, 28, 20), M.grey), mesh(limb(0.02, D.arm - 0.016, 0.021, 0.0205, 0.0165), M.ceramic));
    part('fore' + k, n + ' forearm', np + 'e przedramię', el, [0, 0, 0], mesh(hinge(0.0195, 0.036), M.grey), mesh(limb(0.013, D.fore - 0.012, 0.0165, 0.0195, 0.0145), M.ceramic));
    // dłoń: palce ku +z, wnętrze w dół; dwa palce i kciuk po wewnętrznej stronie
    const hd = part('hand' + k, n + ' hand', np + 'a dłoń', wr, [0, 0, 0], mesh(new THREE.SphereGeometry(0.0145, 20, 14), M.grey), mesh(rbox(0.045, 0.018, 0.05, 0.0085, 4), M.ceramic, 0, 0, 0.034)), F = [];
    const finger = (x, y, z, L, r, yaw, w) => { const f1 = new THREE.Group(), f2 = new THREE.Group(); f1.position.set(x, y, z); f1.rotation.order = 'YXZ'; f1.rotation.y = yaw; f2.position.z = L; f1.add(mesh(capsule(r, L), M.grey), f2); f2.add(mesh(capsule(r * 0.9, L * 0.72), M.grey)); hd.add(f1); F.push([f1, f2, w]); };
    finger(-0.0125, 0.0005, 0.058, 0.03, 0.0082, 0.05, 1); finger(0.0125, 0.0005, 0.058, 0.03, 0.0082, -0.05, 1); finger(-s * 0.02, -0.002, 0.022, 0.023, 0.0084, -s * 0.85, 0.75);
    hands[k] = { s, sh, el, wr, F };
  }
  /* ---------- nogi ---------- */
  const legs = [];
  for (const [k, s, n, np] of [['L', 1, 'Left', 'Lew'], ['R', -1, 'Right', 'Praw']]) {
    const th = joint('th' + k, hips, s * D.hipX, 0, 0), kn = joint('kn' + k, th, 0, -D.thigh, 0), an = joint('an' + k, kn, 0, -D.shin, 0); slide.push([th, [s * 0.05, -0.08, 0]], [kn, [0, -0.06, 0]], [an, [0, -0.05, 0]]);
    part('thigh' + k, n + ' thigh', np + 'e udo', th, [0, 0, 0], mesh(new THREE.SphereGeometry(0.0315, 28, 20), M.grey), mesh(limb(0.024, D.thigh - 0.02, 0.0265, 0.0275, 0.0225), M.ceramic));
    part('shin' + k, n + ' shin', np + 'a goleń', kn, [0, 0, 0], mesh(hinge(0.0245, 0.042), M.grey), mesh(limb(0.017, D.shin - 0.014, 0.0225, 0.0265, 0.02), M.ceramic));
    part('foot' + k, n + ' foot', np + 'a stopa', an, [0, 0, 0], mesh(new THREE.SphereGeometry(0.0195, 22, 16), M.grey), mesh(rbox(0.066, 0.034, 0.128, 0.0155, 5), M.ceramic, 0, -0.03, 0.026), mesh(rbox(0.07, 0.014, 0.134, 0.0055, 2), M.rubber, 0, -D.ankle + 0.007, 0.026));
    legs.push({ th, kn, an });
  }

  metricUV(g); g.updateMatrixWorld(true);
  for (const h of Object.values(hands)) for (const [a, b] of h.F) { a.userData.moves = true; b.userData.moves = true; }
  for (const p of parts) mergeStatic(p.obj, { patched: true });
  const P0 = parts.map((p) => p.obj.position.clone());

  /* ---------------- ustawienie ---------------- */
  // spoczynek: na stojąco ręce wzdłuż ciała, na siedząco dłonie płasko na blacie (0,75 m)
  const restHand = (s, sit) => ({ p: [mix(s * 0.172, s * 0.105, sit), mix(-0.028, 0.241, sit), mix(0.025, 0.29, sit)], r: [mix(1.4, 0, sit), mix(0, -s * 0.4, sit), 0], curl: mix(0.3, 0.1, sit) });
  let cur = {}, lift = 0;
  function pose(p = {}) {
    cur = p; const sit = clamp(fin(p.sit, 0), 0, 1), lk = Array.isArray(p.look) ? p.look : [0, 0], wk = p.walk && typeof p.walk === 'object' ? clamp(fin(p.walk.k, 0), 0, 1) * (1 - sit) : 0;
    g.rotation.y = fin(p.yaw, g.rotation.y); hips.position.y = mix(STAND, D.seat, sit) + lift;
    // krótkie nogi: na fotelu leżą na siedzisku, a goleń opada dopiero za jego krawędzią
    if (wk > 0) hips.position.y = stepLegs(legs, D, { stand: STAND, s: fin(p.walk.s, 0), k: wk, step: 0.27, lift: 0.045, sink: 0.022, sway: 0.007 }).hips + lift;
    else for (const L of legs) { L.th.rotation.x = -sit * 1.52; L.kn.rotation.x = sit * 0.17; L.an.rotation.x = sit * 0.1; }
    spine.rotation.set(clamp(fin(p.lean, 0), -0.4, 0.6), clamp(fin(p.twist, 0), -0.6, 0.6), 0);
    const ty = clamp(fin(lk[0], 0), -1.2, 1.2), tx = clamp(fin(lk[1], 0), -0.5, 0.6), tz = clamp(fin(p.tilt, 0), -0.4, 0.4); neck.rotation.set(tx * 0.35, ty * 0.35, tz * 0.4); head.rotation.set(tx * 0.65, ty * 0.65, tz * 0.6);
    UE.uLid.value = clamp(fin(p.lid, 0), 0, 1); const gz = Array.isArray(p.gaze) ? p.gaze : [0, 0]; UE.uGaze.value.set(clamp(fin(gz[0], 0), -1, 1) * 0.5, clamp(fin(gz[1], 0), -1, 1) * 0.42);
    const W = Array.isArray(p.waves) ? p.waves : []; let sum = 0; UR.uLevel.value = 0.16 + 1.0 * clamp(fin(p.level, 0.15), 0, 1);
    // fala: w 0,26 s od środka do końca pierścienia, potem gaśnie
    for (let i = 0; i < 3; i++) { const [age, k] = Array.isArray(W[i]) ? W[i] : [-1, 0], on = age >= 0 && age < 0.55 ? fin(k, 0) * sm(age / 0.04) * (1 - sm((age - 0.2) / 0.3)) : 0; UR.uWave.value[i].set(age / 0.26, on); sum += on; }
    if (glow) glow.intensity = 0.012 + 0.03 * UR.uLevel.value + 0.03 * sum;
    solveArm(hands.L, D, spine, hand(p.handL, restHand(1, sit))); solveArm(hands.R, D, spine, hand(p.handR, restHand(-1, sit)));
  }

  /* ---------------- zachowanie jako funkcja czasu ---------------- */
  function animate(t, o = {}) {
    t = fin(t, 0); const sit = clamp(fin(o.sit, 0), 0, 1), seed = fin(o.seed, 1), known = (v) => (typeof v === 'string' && Object.hasOwn(GESTURES, v) ? v : 'rest'), says = okPlan(o.plan) && Number.isFinite(o.at) && o.at > -0.1 && o.at < o.plan.end + 0.3;
    const on = says ? sm((o.at + 0.1) / 0.3) * sm((o.plan.end + 0.3 - o.at) / 0.3) : 0, beat = says ? clamp(loudAt(o.plan, o.at, 0.14), 0, 1) : 0, level = 0.12 + 0.5 * on * clamp((says ? loudAt(o.plan, o.at, 0.09) : 0) * 1.6, 0, 1);
    const waves = says ? accentsOf(o.plan).filter((a) => a <= o.at && o.at - a < 0.55).slice(-3).reverse().map((a) => [o.at - a, 1]) : [];
    const hipY = mix(STAND, D.seat, sit), wkK = o.walk && typeof o.walk === 'object' ? clamp(fin(o.walk.k, 0), 0, 1) * (1 - sit) : 0, sw = (f, a, ph) => a * Math.sin(t * f + ph + seed * 1.7);
    // źrenice prowadzą: patrzą tam, gdzie głowa będzie za chwilę; reszta — drobne skoki spojrzenia
    const L0 = Array.isArray(o.look) ? o.look.map((v) => fin(v, 0)) : [0, 0], Nx = Array.isArray(o.next) ? o.next.map((v) => fin(v, 0)) : L0, hop = (k) => { const c = Math.floor(t / 1.7 + k), f = Math.sin((c + seed * 7) * (12.9898 + k * 65.3)) * 43758.5453; return (f - Math.floor(f) - 0.5) * 0.16; };
    const lead = [clamp((Nx[0] - L0[0]) * 2.6 + L0[0] * 0.18 + hop(0), -1, 1), clamp(-(Nx[1] - L0[1]) * 2.6 - L0[1] * 0.2 + hop(0.5) * 0.6, -1, 1)];
    const act = (ge) => {   // ustawienie dla jednego gestu; przejście między gestami to średnia dwóch ustawień
      const L = restHand(1, sit), R = restHand(-1, sit), p = { sit, yaw: o.yaw, walk: o.walk, lean: 0.03 + sw(0.55, 0.01, 0), twist: sw(0.31, 0.025, 1), look: [L0[0] + sw(0.37, 0.05, 2), L0[1] + sw(0.47, 0.025, 1) + beat * 0.045 * on], tilt: sw(0.27, 0.035, 3), lid: Math.max(0.2, blinkAt(t, seed + 5)), gaze: lead, level, waves, handL: L, handR: R };
      const to = (h, P, r, c) => { h.p = P; h.r = r; h.curl = c; };
      if (wkK > 0) { const a = Math.sin(fin(o.walk.s, 0) / 0.54 * TAU) * wkK; L.p[2] -= 0.08 * a; R.p[2] += 0.08 * a; L.p[1] += 0.02 * Math.abs(a); R.p[1] += 0.02 * Math.abs(a); p.twist += 0.07 * a; }
      if (ge === 'explain') { const k = 0.5 + 0.5 * Math.sin(t * 1.8 + seed), q = 0.5 + 0.5 * Math.sin(t * 1.5 + seed + 1.4); to(R, [-0.15 - 0.04 * k, 0.3 + 0.03 * k + 0.02 * beat, 0.27], [-0.35 - 0.2 * k, 0.25, 1.3 + 0.3 * k], 0.12 + 0.12 * q); to(L, [0.135 + 0.02 * q, 0.265 + 0.03 * q, 0.28], [-0.2 * q, -0.35, -0.9 * q], 0.14); p.tilt += 0.04; }
      if (ge === 'think') { to(R, [-0.045, 0.4, 0.17], [-1.1, 0.45, 0.5], 0.5 + 0.06 * Math.sin(t * 2.4)); p.look[0] += 0.18; p.look[1] -= 0.14; p.tilt += 0.11; p.gaze = [0.5, 0.65]; }
      if (ge === 'inspect') { to(R, [-0.05, 0.33, 0.29], [-0.6, 0.25, 0.9], 0.55); to(L, [0.075, 0.27, 0.28], [-0.2, -0.45, -1.1], 0.35); p.look[1] += 0.24; p.lean += 0.13; p.gaze = [-0.1, -0.35]; }
      if (ge === 'wave') { to(R, [-0.235, 0.46, 0.12], [-1.45, 0, 0.3 * Math.sin(t * 6.2)], 0.03); p.tilt += 0.07; p.look[0] -= 0.05; }
      if (ge === 'show') { to(R, [-0.215, 0.3, 0.25], [-1.68, 0.12, 0.08 + sw(0.9, 0.02, 0)], 0.06); p.tilt += 0.07; p.lean += 0.03; }
      // otwarta dłoń ku celowi, wnętrzem do góry, z tej strony, po której jest cel
      const open = (h, s, r = 0.27) => { const G = Array.isArray(o.point) && o.point.length === 3 && o.point.every(Number.isFinite) ? o.point : [-1, 0.6, 0.4], S0 = [s * D.shX, D.shY + 0.02, 0], d = [G[0] - S0[0], G[1] - hipY - S0[1], Math.max(0.35 * Math.hypot(G[0], G[2]), G[2])]; if (s * d[0] < 0.2) d[0] = s * 0.2; const n = Math.hypot(...d) || 1; d[1] = clamp(d[1] / n, -0.25, 0.02) * n; to(h, d.map((v, i) => S0[i] + v / n * r), [-Math.asin(clamp(d[1] / n, -1, 1)) - 0.1, Math.atan2(d[0], d[2]), -s * 2.3], 0.05); p.twist += s * 0.12; };
      const side = Array.isArray(o.point) && o.point[0] > 0 ? 1 : -1;
      if (ge === 'point') open(side > 0 ? L : R, side, 0.28 + 0.01 * beat);
      if (ge === 'present') {   // dwa stuknięcia w blat (0,60 i 0,90 s), od 1,15 s dłoń otwiera się ku ekranowi
        const T = Number.isFinite(o.since) ? Math.max(0, o.since) : (t % 5), h = side > 0 ? L : R, tap = (c) => Math.exp(-(((T - c) / 0.055) ** 2)), up = sm((T - 0.2) / 0.25), k = sm((T - 1.15) / 0.55), dn = Math.max(tap(0.6), tap(0.9));
        const A = { p: [side * 0.1, 0.249 + 0.004 * up, 0.285], r: [-0.32 * up * (1 - dn) + 0.03 * dn, -side * 0.3, 0], curl: 0.1 + 0.12 * up }, B = { p: [], r: [], curl: 0 }; if (k > 0) open(B, side, 0.29); else B.p = A.p, B.r = A.r, B.curl = A.curl; const m = between(A, B, k); to(h, m.p, m.r, m.curl);
        p.look[1] += 0.12 * up * (1 - k);
      }
      return p;
    };
    const rc = o.reach && Array.isArray(o.reach.p) && o.reach.p.every(Number.isFinite) ? clamp(fin(o.reach.k, 0), 0, 1) : 0, withReach = (p) => { if (rc > 0) { const h = p.handR, q = [o.reach.p[0], o.reach.p[1] - hipY, o.reach.p[2]]; h.p = h.p.map((v, i) => mix(v, q[i], rc)); h.r = h.r.map((v, i) => mix(v, i ? 0 : 0.2, rc)); h.curl = mix(h.curl, 0.5, rc); p.lean += 0.12 * rc; } return p; };
    const to1 = act(known(o.gesture)), k = o.from === undefined ? 1 : sm(clamp(fin(o.blend, 1), 0, 1));
    const p = k < 1 ? between(act(known(o.from)), to1, k) : to1; p.waves = waves; pose(withReach(p));
  }

  /* ---------------- rozkładanie i oglądanie części ---------------- */
  const ex = new Map(slide.map(([j]) => [j, new THREE.Vector3()]));
  function explode(k) {
    k = clamp(fin(k, 0), 0, 1); lift = 0.25 * k; parts.forEach((p, i) => p.obj.position.copy(P0[i]).addScaledVector(p.out, k));
    for (const [j, out] of slide) j.position.copy(j.userData.base).add(ex.get(j).set(...out).multiplyScalar(k)); pose(cur);
  }
  function show(id = null) { if (id !== null && !parts.some((p) => p.id === id)) throw new Error(`studio robot: no part "${String(id)}" (there are: ${parts.map((p) => p.id).join(', ')})`); for (const p of parts) p.obj.visible = id === null || p.id === id; }
  pose({}); g.userData.info = info;
  return {
    group: g, parts, joints: J, pose, animate, explode, show, info, head,
    eye(out = new THREE.Vector3()) { head.updateWorldMatrix(true, false); return out.set(0, EYE.y, HC).applyMatrix4(head.matrixWorld); },
    hand(k = 'R') { return hands[k === 'L' ? 'L' : 'R'].wr; },   // nadgarstek: palce ku +z, wnętrze dłoni w dół (rekwizyt w ręce)
    tick(t) { animate(t, {}); },
    dispose() { g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); ringM.dispose(); eyeM.dispose(); },
  };
}
