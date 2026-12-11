#!/usr/bin/env node
// Sterty śmieci gotowej sceny „Złomowisko” (editor/js/scenes/junkyard.js) — układ z gry Złomowisko (repo Trash,
// js/world/stacks.js): po 20 sztuk każdego rodzaju w uporządkowanych stosach wokół platformy i stos mieszany (po 20
// z każdego rodzaju w losowej kolejności, zrzucane po jednym z 5,5 m). Jak w grze, stosy układa fizyka przed startem —
// tu raz, przy tworzeniu sceny: świat przedmiotów silnika (js/behaviors/land/items.js) z gruntem i zderzaczami
// platformy, ogrodzenia i punktu skupu (jak zachowanie „bryła” w scenie), zrzut stosu mieszanego (6 kroków gry po 1/60 s
// na przedmiot), potem 3 s i dalej, aż się uspokoją (do 20 s). Wynik: editor/js/scenes/junkyard-piles.js — [rodzaj, x, y, z, rx, ry, rz] (spód modelu
// i obrót YXZ w stopniach, jak obiekt sceny). Uruchomienie: node tools/junkyard-piles.mjs (deterministyczne).
import * as THREE from '../vendor/three/three.module.js';
import { writeFileSync } from 'node:fs';
import { createItems } from '../js/behaviors/land/items.js';
import { addModelStatics } from '../js/behaviors/land/machines/statics.js';
import { MODELS } from '../js/models/junkyard/registry.js';
import { halfExtents, shapeOf, propsOf } from '../js/models/junkyard/properties.js';
import { PLACES, STACK_SPOTS, STACK_KINDS } from '../editor/js/scenes/junkyard-layout.js';

const mods = Object.fromEntries(await Promise.all(MODELS.map(async (m) => [m.id, await m.load()])));
const W = createItems({ ground: { height: () => 0 } });
// otoczenie jako bryły nieruchome — model postawiony jak w scenie (spód w punkcie obiektu)
for (const [id, at] of [['platform', PLACES.platform], ['fence', PLACES.fence], ['buyback', PLACES.buyback]]) {
  const g = mods[id].build(0), root = new THREE.Group(); root.add(g);
  g.updateMatrixWorld(true); g.position.y -= new THREE.Box3().setFromObject(g).min.y;
  root.position.set(...at.pos); root.rotation.set(0, (at.rotY || 0) * Math.PI / 180, 0, 'YXZ');
  root.updateMatrixWorld(true);   // macierz świata rodzica przed zderzaczami (g.updateMatrixWorld nie liczy rodzica)
  addModelStatics(W, mods[id].colliders(), g);
}
// generator jak w grze (Park–Miller, ziarno 12345): ten sam układ stosów
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const qFlat = () => new THREE.Quaternion();
const qRand = (r) => new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6.28, r() * 6.28, r() * 6.28));
function layout(kind, r) {
  const out = [];
  const grid = (nx, nz, ny, dx, dz, dy, y0, q = qFlat, jit = 0.02) => {
    for (let y = 0; y < ny; y++) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (out.length < 20)
      out.push([(i - (nx - 1) / 2) * dx + (r() - 0.5) * jit, y0 + y * dy, (j - (nz - 1) / 2) * dz + (r() - 0.5) * jit, q()]);
  };
  switch (kind) {
    case 'tire-car': grid(2, 2, 5, 0.7, 0.7, 0.215, 0.11); break;
    case 'tire-bike': grid(2, 1, 10, 0.75, 0.75, 0.04, 0.02); break;
    case 'tire-tractor': grid(2, 2, 5, 1.85, 1.85, 0.48, 0.24); break;
    case 'can': case 'can-crushed': for (let k = 0; k < 20; k++) out.push([(r() - 0.5) * 0.5, 0.06 + k * 0.05, (r() - 0.5) * 0.5, qRand(r)]); break;
    case 'pot': grid(3, 3, 3, 0.36, 0.36, 0.16, 0.08); break;
    case 'newspapers': grid(2, 2, 5, 0.45, 0.33, 0.228, 0.115, qFlat, 0.03); break;
    case 'box': grid(2, 2, 5, 0.42, 0.32, 0.305, 0.155, qFlat, 0.02); break;
    case 'barrel': grid(4, 5, 1, 0.62, 0.62, 0.9, 0.45); break;
  }
  return out;
}
const spawn = (kind, pos, q) => {
  const info = mods[kind].info, half = halfExtents(info);
  return W.add({ mesh: new THREE.Object3D(), mass: info.mass, half, shape: shapeOf(info), kind, name: kind, at: pos, q, rubber: !!propsOf(kind).rubber, anchor: [0, -1, 0], meshScale: 1 });
};
const r = rng(12345);
for (const kind of STACK_KINDS) {
  const [cx, cz] = STACK_SPOTS[kind];
  for (const [x, y, z, q] of layout(kind, r)) { r(); spawn(kind, [cx + x, y, cz + z], q); }   // r(): wariant modelu w grze (tu jeden wariant)
}
const list = [];
for (const kind of STACK_KINDS) for (let i = 0; i < 20; i++) list.push(kind);
for (let i = list.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [list[i], list[j]] = [list[j], list[i]]; }
const [mx, mz] = STACK_SPOTS.mixed;
const drops = list.map((kind) => { const a = r() * 6.283, d = Math.sqrt(r()) * 2.4; r(); return { kind, pos: [mx + Math.cos(a) * d, 5.5, mz + Math.sin(a) * d], q: qRand(r) }; });
const t0 = Date.now();
for (const d of drops) { spawn(d.kind, d.pos, d.q); W.step(6 / 60); }
// jak w grze 3 s, potem dalej, aż wszystko się uspokoi (najwyżej 20 s): scena zaczyna się od stert w spoczynku
for (let k = 0; k < 120 && (k < 18 || W.list.some((it) => it.v.length() > 0.02)); k++) W.step(1 / 6);
// spód modelu (jak obiekt sceny: punkt zaczepienia [0, −1, 0]) i obrót YXZ w stopniach
const D = 180 / Math.PI, e = new THREE.Euler();
const rows = W.list.map((it) => {
  const q = new THREE.Quaternion(it.q.x, it.q.y, it.q.z, it.q.w), p = new THREE.Vector3(it.p.x, it.p.y, it.p.z).add(new THREE.Vector3(0, -it.half[1], 0).applyQuaternion(q));
  e.setFromQuaternion(q, 'YXZ');
  return [it.kind, ...[p.x, p.y, p.z].map((v) => +v.toFixed(3)), ...[e.x, e.y, e.z].map((v) => +(v * D).toFixed(1))];
});
const moving = W.list.filter((it) => it.v.length() > 0.05).length, below = rows.filter((x) => x[2] < -0.05).length;
const src = `// Plik generowany przez tools/junkyard-piles.mjs — nie edytować ręcznie. Sterty śmieci sceny „Złomowisko”
// ułożone fizyką silnika (${W.list.length} przedmiotów): [rodzaj, x, y, z, rx, ry, rz] — spód modelu [m], obrót YXZ [°].
export const PILES = [
${rows.map((x) => '  ' + JSON.stringify(x)).join(',\n')},
];
`;
writeFileSync(new URL('../editor/js/scenes/junkyard-piles.js', import.meta.url), src);
console.log(`${W.list.length} items, ${((Date.now() - t0) / 1000).toFixed(1)} s, still moving: ${moving}, below ground: ${below}`);
