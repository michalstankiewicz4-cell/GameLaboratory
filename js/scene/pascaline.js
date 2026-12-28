// Pascaline w scenie (prefabrykat mech/pascaline i zachowanie „pascaline”, środowisko ląd; z Tornado.io, decyzja
// właściciela 2026-12-18: scena edytora, nie laboratorium): uproszczona maszyna Pascala z trzema kolumnami (0–999) na
// dębowym stole (blat 1,6 × 0,9 m na czterech nogach, 75 cm). Model: js/models/mech/pascaline/ (pascaline.js — bryły z kapsułami, sworznie, sprężyny, pary styku;
// pascaline-mesh.js — wygląd). Fizyka: js/behaviors/land/mech/rigid.js (bryły sztywne XPBD: styk kapsuł z tarciem,
// sprężyny w sworzniach, uchwyt punktu) i js/behaviors/land/mech/pascaline.js (rysik w ręce, odczyt cyfr, ręka skryptowa).
// Ruch kół wynika tylko ze styku brył — cyfra w okienku to kąt bębna, który ktoś popchnął.
// W ▶ Graj: lewy przycisk na kole przy cyfrze z tarczy i przeciągnięcie zgodnie ze wskazówkami do ogranicznika — dodaje;
// czynności (klawisze 1, 2): Zeruj (ręka skryptowa robi to, co Pascal) i pasek odejmowania (okienka 999 − stan).
//   buildPascalinePrefab() → { root, kit: { model, meshes }, dispose }       prefabrykat
//   pascalineBehavior                                                       wpis zachowania (BEHAVIORS.pascaline)
// Opis: docs/scene/pascaline.md.
import * as THREE from '../../vendor/three/three.module.js';
import { makeMaterial } from '../render/materials/matkit.js';
import { buildPascaline, DIM } from '../models/mech/pascaline/pascaline.js';
import { buildPascalineMeshes } from '../models/mech/pascaline/pascaline-mesh.js';
import { createPascaline } from '../behaviors/land/mech/pascaline.js';
import { bodyRows } from '../behaviors/land/mech/rigid.js';
import { disposeObject } from '../render/dispose.js';

// język strony (przycisk języka na pasku menu): czytelnik HUD i czynności w ▶ Graj
const tl = (pl, en) => (((typeof window !== 'undefined' && window.LabMenu && window.LabMenu.LANG) || 'en') === 'pl' ? pl : en);

const H = 1 / 60, MAX_STEPS = 2, ALPHA = 0.55;   // stały krok (40 podkroków); skrzynka półprzezroczysta jak na poligonie
// stół: wierzch blatu na wysokości TABLE, dno skrzynki maszyny (6 mm pod zerem modelu) na blacie; fizyka liczy w układzie
// maszyny (meshes.root), więc wysokość stołu nic w ruchu nie zmienia
const TABLE = 0.75, TOP = 0.03, LEG = 0.06, INSET = 0.06, LIFT = 0.006;   // [m]

// stół z dębu pod maszyną (blat jak stół laboratorium poligonu, z nogami) — materiał wspólny dla wszystkich kopii
let deskMat = null;
const deskMaterial = () => deskMat || (deskMat = makeMaterial({ kind: 'wood', color: '#9a7449', color2: '#5e4128', tile: 1.6, roughness: 0.55, metalness: 0, planks: 6, grain: 0.6, wear: 0.08, dirt: 0.06 }, { res: 1024 }).material);

export function buildPascalinePrefab() {
  const model = buildPascaline();
  const meshes = buildPascalineMeshes(model);
  meshes.root.remove(meshes.hitboxes); disposeObject(meshes.hitboxes);   // podgląd kapsuł nie jest potrzebny w scenie
  meshes.setAlpha(ALPHA); meshes.setBar('add'); meshes.tickBar(10);
  const root = new THREE.Group(); root.add(meshes.root); meshes.root.position.y = TABLE + LIFT;
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.6, TOP, 0.9), deskMaterial());
  desk.position.set(0, TABLE - TOP / 2, 0); desk.castShadow = desk.receiveShadow = true; desk.name = 'blat'; root.add(desk);
  const legH = TABLE - TOP, legGeo = new THREE.BoxGeometry(LEG, legH, LEG);   // jedna geometria na cztery nogi
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, deskMaterial());
    leg.position.set(sx * (0.8 - INSET - LEG / 2), legH / 2, sz * (0.45 - INSET - LEG / 2)); leg.castShadow = leg.receiveShadow = true; leg.name = 'noga stołu'; root.add(leg);
  }
  // własne kopie materiałów skrzynki (przezroczystość tej maszyny) — zwalniane z modelem; reszta materiałów wspólna
  const own = new Set(); meshes.box.traverse((o) => { if (o.isMesh && o.material.userData.alpha) own.add(o.material); });
  if (meshes.floor) own.add(meshes.floor.material);
  return { root, kit: { model, meshes }, dispose() { disposeObject(root, { materials: false }); for (const m of own) m.dispose(); } };
}

export const pascalineBehavior = {
  label: 'Pascaline: adding machine', labelPl: 'Pascaline: maszyna licząca', env: 'land', throttle: [0, 0], lodFree: true,
  signals: ['busy'],   // reguły gry: ręka skryptowa pracuje (zerowanie)
  fits: (prefabId) => prefabId === 'mech/pascaline',
  keys: 'left mouse on a wheel at a dial digit, drag clockwise to the stop — adds; 1 — zero, 2 — subtraction bar',
  keysPl: 'lewy przycisk na kole przy cyfrze z tarczy, przeciągnij zgodnie ze wskazówkami do ogranicznika — dodaje; 1 — zeruj, 2 — pasek odejmowania',
  create(obj, built) {
    const k = built.kit || {}; if (!k.model || !k.meshes) return null;
    const root = built.root, meshes = k.meshes, groups = meshes.groups;
    const start = new Map(Object.entries(groups).map(([key, g]) => [key, { p: g.position.clone(), q: g.quaternion.clone() }]));
    let P = null, acc = 0, mode = 'add', writing = false;
    const pairs = [];
    function build() {
      P = createPascaline({ model: buildPascaline() });
      pairs.length = 0; for (const b of P.world.bodies) if (groups[b.name]) pairs.push([b, groups[b.name]]);
      acc = 0; writing = false; sync();
    }
    function sync() { for (const [b, g] of pairs) { g.position.set(b.x[0], b.x[1], b.x[2]); g.quaternion.set(b.q[0], b.q[1], b.q[2], b.q[3]); } }
    // promień myszy (świat) → płaszczyzna kół w układzie maszyny (obrót, położenie i skala obiektu)
    const inv = new THREE.Matrix4(), ray = new THREE.Ray(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -DIM.ys), hit = new THREE.Vector3();
    function onPlane(origin, dir) {
      if (!origin || !dir) return null;
      meshes.root.updateWorldMatrix(true, false); inv.copy(meshes.root.matrixWorld).invert();
      ray.origin.copy(origin).applyMatrix4(inv); ray.direction.copy(dir).transformDirection(inv);
      return ray.intersectPlane(plane, hit) ? hit : null;
    }
    const nearWheel = (p) => !!p && k.model.info.Xc.some((cx) => Math.hypot(p.x - cx, p.z) < 0.040);
    const shown = () => (mode === 'sub' ? 999 - P.value() : P.value());
    const pad = (v) => String(v).padStart(3, '0');
    function setMode(m) { mode = m; meshes.setBar(m); }
    // rysik jest jeden: gest myszy kończy się, zanim weźmie go ręka skryptowa (dalszy ruch i puszczenie już nic nie robią)
    function letGo() { if (!writing) return; const w = P.stylus.want; P.stylus.set(w[0], w[2], false); writing = false; }
    build();
    return {
      state: {},
      step(dt) {
        acc += Math.min(0.1, dt); let n = 0;
        while (acc >= H && n < MAX_STEPS) { P.step(H); acc -= H; n++; }
        if (acc > H) acc = H;
        meshes.tickBar(dt); sync();
      },
      // mysz: rysik między szprychy przy kole i prowadzenie; bez przycisku rysik idzie w powietrzu za kursorem (hover)
      pointer(type, origin, dir) {
        if (type === 'down') { const p = onPlane(origin, dir); if (P.hand.busy || !nearWheel(p)) return false; writing = true; P.stylus.set(p.x, p.z, true); return true; }
        if (!writing) return false;
        if (type === 'move') { const p = onPlane(origin, dir); if (p) P.stylus.set(p.x, p.z, true); }
        else letGo();
        return true;
      },
      hover(origin, dir) { const p = onPlane(origin, dir); if (p && !P.hand.busy && !writing) P.stylus.set(p.x, p.z, false); return nearWheel(p); },
      actions: () => [{ id: 'zero', label: tl('Zeruj', 'Zero'), kind: 'once' }, { id: 'sub', label: tl('Pasek odejmowania', 'Subtraction bar'), kind: 'toggle', on: mode === 'sub' }],
      act(id, on) { if (id === 'zero') { if (!P.hand.busy) { letGo(); P.hand.zero(); } } else if (id === 'sub') setMode((on != null ? !!on : mode !== 'sub') ? 'sub' : 'add'); },
      hud: () => ({ speed: 0, unit: '', throttle: 0, machine: [[tl('okienka', 'windows'), `${pad(shown())}${mode === 'sub' ? tl(' (dopełnienie do 9)', ' (9s)') : ''}`], [tl('koła', 'wheels'), pad(P.value())], [tl('rysik', 'stylus'), P.stylus.down ? `${P.stylus.force.toFixed(1)} N` : tl('w górze', 'up')]] }),
      signals: () => ({ busy: P.hand.busy }),
      reset() {
        P.hand.clear(); writing = false; setMode('add'); meshes.tickBar(10);
        for (const [key, s] of start) { const g = groups[key]; g.position.copy(s.p); g.quaternion.copy(s.q); }
        build();
      },
      // zapis gry: położenie, obrót i prędkości brył i pasek odejmowania (ruch ręki skryptowej w toku nie jest zapisywany)
      save: () => ({ mode, b: P.world.bodies.map((b) => [...b.x, ...b.q, ...b.v, ...b.w].map((v) => +v.toPrecision(9))) }),
      load(d) {
        const B = P.world.bodies;
        const rows = d && bodyRows(d.b, B.length); if (!rows) return;
        P.hand.clear(); writing = false;
        rows.forEach((r, i) => { const b = B[i]; for (let j = 0; j < 3; j++) { b.x[j] = b.px[j] = r[j]; b.v[j] = r[7 + j]; b.w[j] = r[10 + j]; } for (let j = 0; j < 4; j++) b.q[j] = b.pq[j] = r[3 + j]; });
        setMode(d.mode === 'sub' ? 'sub' : 'add'); acc = 0; sync();
      },
      // dla AI i testów: okienka, stan kół, cyfry kolumn, ręka zajęta, rysik
      info: () => ({ shown: shown(), value: P.value(), digits: P.digits(), mode, busy: P.hand.busy, stylusDown: P.stylus.down, force: P.stylus.force }),
      dial(c, n) { if (Number.isInteger(c) && c >= 0 && c < 3 && Number.isInteger(n) && n >= 0 && n <= 9) { letGo(); P.hand.dial(c, n); } },
    };
  },
};
