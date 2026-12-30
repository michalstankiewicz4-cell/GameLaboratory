// Studio filmowe do rozmów przy stole: scenografia z listew i filcu z ekranem pośrodku i neonem nad nim, stół z dwoma
// fotelami, kratownica rur pod sufitem, światło trzypunktowe na obu prowadzących (dwa softboxy z przodu, dwa reflektory
// Fresnela od tyłu) i cztery kamery jak w telewizji: 1 — cały stół, 2 i 3 — zbliżenia, 4 — na wózku. Wszystkie kamery
// stoją po jednej stronie osi rozmowy (widzów), więc prowadzący A zawsze patrzy w prawo kadru, a B w lewo.
// hostA, hostB — id postaci z js/models/characters/ (index.js) w lewym i prawym fotelu, '' — pusty.
// buildFilmStudio({ w, d, h, screen, hostA, hostB }) → { group, table, chairs: [A, B], screen, cameras, marks, info, setLive(i), live,
//   hideCameras(i | null), tick(t, dt), dispose() }
//   cameras: [{ id, name, namePl, kit, lens, focal [mm], stop, target: Vector3, visible }] — obiektyw: lens.matrixWorld;
//   hosts: { A, B } — postacie w fotelach (kit albo null); hostDo(k, { gesture, look, plan, at }) — co robi (animate postaci);
//   marks: { A, B } — { seat: [x, z], yaw, eyes: Vector3 } — gdzie siedzi postać i skąd patrzy (wysokość oczu z postaci: `info.eyes.sit`)
// Metry, y w górę, widownia po stronie +z; ściany mają jedną stronę (do środka).
import * as THREE from '../../../vendor/three/three.module.js';
import { metricUV } from '../../render/materials/metric-uv.js';
import { materials, mesh, rbox, rod, dispose } from '../studio/common.js';
import { CHARACTERS, character } from '../characters/index.js';
import { talkTable, studioChair, wallScreen, softbox, fresnel, neon as neonSign, studioCamera, dollyCamera } from '../studio/index.js';

export const info = { name: 'Film studio', namePl: 'Studio filmowe', version: '1.0.0' };
export const DEFAULTS = { w: 8, d: 8, h: 3.6, screen: 2, hostA: 'robot-watchmaker', hostB: '' };
export const HOSTS = ['', ...CHARACTERS.map((c) => c.id)];   // kto może usiąść ('' — nikt)
export const PARAMS = [   // [klucz, nazwa, po polsku, min, max, krok]
  ['w', 'Width', 'Szerokość', 7, 12, 0.5], ['d', 'Depth', 'Głębokość', 7.5, 12, 0.5], ['h', 'Height', 'Wysokość', 3.4, 5, 0.1], ['screen', 'Screen width', 'Szerokość ekranu', 1.4, 2.6, 0.1],
];
const EYES = 1.2, SEAT_X = 0.82, SEAT_Z = -0.62;

export function buildFilmStudio(o = {}) {
  const P = { ...DEFAULTS }; for (const [k, , , lo, hi] of PARAMS) if (Number.isFinite(o[k])) P[k] = Math.max(lo, Math.min(hi, o[k]));
  for (const k of ['hostA', 'hostB']) if (HOSTS.includes(o[k])) P[k] = o[k];
  const M = materials(), g = new THREE.Group(); g.name = 'film studio'; const W = P.w / 2, zb = -2.6, zf = zb + P.d, H = P.h, ticks = [];
  const plane = (w, h, m, x, y, z, rx, ry, name) => { const q = mesh(new THREE.PlaneGeometry(w, h), m, x, y, z, false); q.rotation.set(rx, ry, 0); q.name = name; g.add(q); return q; };
  plane(P.w, P.d, M.floor, 0, 0, (zb + zf) / 2, -Math.PI / 2, 0, 'floor'); plane(P.w, P.d, M.wall, 0, H, (zb + zf) / 2, Math.PI / 2, 0, 'ceiling');
  plane(P.w, H, M.wall, 0, H / 2, zb, 0, 0, 'wall back'); plane(P.w, H, M.wall, 0, H / 2, zf, 0, Math.PI, 'wall front'); plane(P.d, H, M.wall, -W, H / 2, (zb + zf) / 2, 0, Math.PI / 2, 'wall left'); plane(P.d, H, M.wall, W, H / 2, (zb + zf) / 2, 0, -Math.PI / 2, 'wall right');

  /* ---------- scenografia: filc za ekranem, listwy po bokach ---------- */
  const setW = Math.min(P.w - 0.6, 6.6), setH = 2.75, sw = P.screen + 0.5;
  const felt = mesh(rbox(sw, setH, 0.05, 0.006), M.felt, 0, setH / 2, zb + 0.026); felt.name = 'felt panel'; g.add(felt);
  const side = (setW - sw) / 2, n = Math.floor(side / 0.06), sg = rbox(0.036, setH, 0.04, 0.004, 2), slats = new THREE.InstancedMesh(sg, M.slat, n * 2), m4 = new THREE.Matrix4(); sg.userData.grain = 'y'; slats.name = 'slats'; slats.castShadow = slats.receiveShadow = true;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) slats.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), m4.makeTranslation(s * (sw / 2 + 0.03 + i * 0.06), setH / 2, zb + 0.0465)); g.add(slats);
  for (const s of [-1, 1]) { const b = mesh(rbox(n * 0.06, setH - 0.02, 0.025, 0.003, 1), M.black, s * (sw / 2 + n * 0.03), setH / 2, zb + 0.0135); b.name = 'slat backing'; g.add(b); }

  const screen = wallScreen({ w: P.screen }), sy = 1.62; screen.group.position.set(0, sy, zb + 0.052 + 0.0765); g.add(screen.group); ticks.push((t, dt) => screen.tick(t, dt));
  const sign = neonSign({ text: 'GAMELAB', height: 0.17, plate: false }); sign.group.position.set(0, sy + screen.size[1] / 2 + 0.13, zb + 0.053); g.add(sign.group);

  /* ---------- stół i fotele ---------- */
  const table = talkTable(); g.add(table.group);
  const chairs = [-1, 1].map((s) => { const c = studioChair({ color: s < 0 ? 'rust' : 'teal' }); c.group.position.set(s * SEAT_X, 0, SEAT_Z); c.group.rotation.y = s * 0.2; c.turn(-s * 0.62);   // siedzisko o −s·0,42 rad; podstawa tak, by stopy trafiały między jej ramiona
    g.add(c.group); return c; });
  const marks = Object.fromEntries([['A', -1], ['B', 1]].map(([k, s]) => [k, { seat: [s * SEAT_X, SEAT_Z], yaw: -s * 0.42, eyes: new THREE.Vector3(s * SEAT_X * 0.97, EYES, SEAT_Z + 0.1) }]));   // oczy — wysokość z danych postaci

  // prowadzący siedzi na środku siedziska, obrócony jak fotel; światło w głowie nie rzuca cienia
  const hosts = { A: null, B: null }, doing = { A: {}, B: {} };
  for (const k of ['A', 'B']) { const c = character(P['host' + k]); if (!c) continue; const h = c.build(), a = marks[k].yaw; if (h.info.eyes) marks[k].eyes.y = h.info.eyes.sit; h.group.position.set(marks[k].seat[0], 0, marks[k].seat[1]); g.add(h.group); hosts[k] = h; h.animate(0, { sit: 1, yaw: a, seed: k === 'A' ? 1 : 2 }); }
  ticks.push((t) => { for (const k of ['A', 'B']) if (hosts[k]) hosts[k].animate(t, { ...doing[k], sit: 1, yaw: marks[k].yaw, seed: k === 'A' ? 1 : 2 }); });

  /* ---------- kratownica i światła ---------- */
  const yg = H - 0.35, rail = [zb + 1.05, 2.2], pipe = (a, b) => { const r = rod(a, b, 0.024, M.black, 20); r.name = 'pipe'; g.add(r); };
  for (const z of rail) { pipe([-W + 0.02, yg, z], [W - 0.02, yg, z]); for (const x of [-W * 0.55, W * 0.55]) { pipe([x, yg, z], [x, H, z]); } }
  const back = [-1, 1].map((s) => { const f = fresnel({}); f.group.position.set(s * 2.3, yg, rail[0]); f.aim(-s * SEAT_X * -0.6, 1.15, SEAT_Z); g.add(f.group); return f; });
  // każdy softbox świeci na prowadzącego po przeciwnej stronie stołu (twarz zwróconą do środka), z przodu i z góry
  const boxes = [-1, 1].map((s) => { const b = softbox({ power: s < 0 ? 30 : 24 }); b.group.position.set(s * 2.35, 0, 2.05); b.aim(s * 0.25, 1.05, SEAT_Z + 0.1); g.add(b.group); return b; });
  // odbicie od podłogi i ścian (bez śledzenia światła): słabe światło ogólne tylko w studiu
  const amb = new THREE.HemisphereLight(0xcfd8e6, 0x4a4038, 0.8); amb.name = 'bounce'; g.add(amb);

  /* ---------- kamery ---------- */
  const T = (x, y, z) => new THREE.Vector3(x, y, z), eA = marks.A.eyes, eB = marks.B.eyes;
  const defs = [
    ['wide', 'Camera 1: the whole table', 'Kamera 1: cały stół', studioCamera({ h: 1.42 }), [0, zf - 1.15], 30, 4, T(0, 1.22, -0.9)],
    ['closeA', 'Camera 2: host A', 'Kamera 2: prowadzący A', studioCamera({ h: 1.2 }), [1.42, 2.35], 70, 2.8, T(eA.x + 0.06, eA.y - 0.06, eA.z)],
    ['closeB', 'Camera 3: host B', 'Kamera 3: prowadzący B', studioCamera({ h: 1.2 }), [-1.42, 2.35], 70, 2.8, T(eB.x - 0.06, eB.y - 0.06, eB.z)],
    ['dolly', 'Camera 4: on the dolly', 'Kamera 4: na wózku', dollyCamera({ length: 3.2, h: 1.1 }), [0, 3.35], 40, 2.8, T(0, 1.25, -0.9)],
  ];
  const cameras = defs.map(([id, name, namePl, kit, [x, z], focal, stop, target]) => { kit.group.position.set(x, 0, z); g.add(kit.group); return { id, name, namePl, kit, lens: kit.lens, focal, stop, target, get visible() { return kit.group.visible; }, set visible(v) { kit.group.visible = !!v; } }; });
  metricUV(g); g.updateMatrixWorld(true); for (const c of cameras) c.kit.aim(c.target.x, c.target.y, c.target.z);

  let live = -1;
  const api = {
    group: g, table, chairs, hosts, screen, sign, cameras, marks, lights: { back, boxes, amb }, params: P, info: { ...info, size: [P.w, H, P.d] },
    get live() { return live; },
    hostDo(k, o) { if (k !== 'A' && k !== 'B') throw new Error(`film studio: host "${String(k)}" (A or B)`); doing[k] = o && typeof o === 'object' ? o : {}; },
    // „na antenie”: czerwona lampka tylko na tej kamerze (−1 — na żadnej)
    setLive(i) { live = Number.isInteger(i) && i >= 0 && i < cameras.length ? i : -1; cameras.forEach((c, k) => c.kit.setLive(k === live)); },
    // obraz z kamery i bez pozostałych w kadrze: kamery chowają się na czas rysowania (null — widać wszystkie)
    hideCameras(on) { for (const c of cameras) c.visible = !on; },
    // przejazd wózka: miejsce na torze −1…1; kamera cały czas celuje w swój punkt
    dolly(u) { const c = cameras[3]; c.kit.setAt(c.kit.range * Math.max(-1, Math.min(1, Number.isFinite(u) ? u : 0))); g.updateMatrixWorld(true); c.kit.aim(...g.localToWorld(c.target.clone()).toArray()); },
    tick(t, dt) { for (const f of ticks) f(t, dt); },
    dispose() { for (const h of Object.values(hosts)) if (h) { g.remove(h.group); h.dispose(); } dispose(g); },
  };
  g.userData.interior = true;
  return api;
}
