// Kamera studyjna: korpus z obiektywem zmiennoogniskowym, wizjerem i lampką „na antenie”, na statywie z głowicą olejową
// albo na wózku na szynach. lens — punkt w osi obiektywu, patrzy w −z jak kamera Three: wirtualna kamera bierze jego
// położenie i kierunek, więc obraz jest z tego miejsca, w którym stoi model.
import * as THREE from '../../../vendor/three/three.module.js';
import { materials, mesh, rbox, rod, glow } from './common.js';

function cameraBody() {
  const M = materials(), b = new THREE.Group(); b.name = 'camera';
  b.add(mesh(rbox(0.13, 0.17, 0.3, 0.012, 4), M.black, 0, 0, -0.03)); b.add(mesh(rbox(0.1, 0.13, 0.09, 0.008), M.grey, 0, -0.005, -0.2245));
  b.add(mesh(rbox(0.03, 0.022, 0.2, 0.008), M.black, 0, 0.122, -0.02)); for (const z of [-0.1, 0.06]) b.add(mesh(rbox(0.024, 0.032, 0.022, 0.004), M.black, 0, 0.0995, z));
  // obiektyw: tubus, pierścienie z karbowaniem, osłona przeciwsłoneczna
  const cyl = (r, L, z, m, r2 = r) => { const o = mesh(new THREE.CylinderGeometry(r2, r, L, 48).rotateX(Math.PI / 2), m, 0, 0.005, z); b.add(o); return o; };
  cyl(0.047, 0.03, 0.134, M.steel); cyl(0.05, 0.1, 0.198, M.black); cyl(0.054, 0.028, 0.18, M.rubber); cyl(0.056, 0.032, 0.225, M.rubber); cyl(0.058, 0.03, 0.262, M.black, 0.06);
  const pr = [[0.058, 0], [0.074, 0.075], [0.077, 0.075], [0.061, 0]]; b.add(mesh(new THREE.LatheGeometry([...pr, pr[0]].reverse().map(([a, c]) => new THREE.Vector2(a, c)), 48).rotateX(Math.PI / 2), M.black, 0, 0.005, 0.2765));
  b.add(mesh(new THREE.SphereGeometry(0.09, 40, 12, 0, Math.PI * 2, 0, 0.66).rotateX(Math.PI / 2), M.lens, 0, 0.005, 0.2055, false));
  // wizjer z tyłu, na wysięgniku
  b.add(rod([0.05, 0.08, -0.12], [0.05, 0.16, -0.15], 0.007, M.steel)); const vf = new THREE.Group(); vf.position.set(0.05, 0.215, -0.17); vf.rotation.x = 0.12; b.add(vf);
  vf.add(mesh(rbox(0.19, 0.12, 0.03, 0.006), M.black)); const pm = glow(0x4a5a66, 0.6); const pic = mesh(new THREE.PlaneGeometry(0.165, 0.093).rotateY(Math.PI), pm, 0, 0, -0.0155, false); pic.userData.own = true; vf.add(pic);
  const tm = glow(0xff2a1a, 5); tm.emissiveIntensity = 0.05; tm.name = 'tally'; const tally = mesh(rbox(0.03, 0.014, 0.012, 0.004), tm, 0, 0.145, 0.07, false); tally.userData.own = true; b.add(tally); b.add(mesh(rbox(0.036, 0.006, 0.02, 0.002, 2), M.black, 0, 0.1355, 0.068));
  const lens = new THREE.Object3D(); lens.name = 'lens'; lens.position.set(0, 0.005, 0.36); lens.rotation.y = Math.PI; b.add(lens);
  return { body: b, lens, setLive(on) { tm.emissiveIntensity = on ? 5 : 0.05; } };
}
// głowica z korpusem i drążkiem: pan — obrót w poziomie, tilt — w pionie; oś pochylenia na wysokości h
function rig(g, h) {
  const M = materials(), pan = new THREE.Group(), tilt = new THREE.Group(), C = cameraBody(); pan.name = 'pan'; tilt.name = 'tilt'; pan.position.y = h; g.add(pan); pan.add(tilt);
  pan.add(mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.03, 32), M.black, 0, -0.085, 0)); for (const s of [-1, 1]) pan.add(mesh(rbox(0.018, 0.1, 0.07, 0.006), M.black, s * 0.052, -0.022, 0));
  tilt.add(mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.082, 32).rotateZ(Math.PI / 2), M.grey)); tilt.add(mesh(rbox(0.09, 0.014, 0.2, 0.004), M.black, 0, 0.038, 0));
  C.body.position.y = 0.1305; tilt.add(C.body);
  tilt.add(rod([0.055, 0.03, -0.09], [0.12, -0.16, -0.52], 0.008, M.black), rod([0.108, -0.125, -0.441], [0.12, -0.16, -0.52], 0.014, M.rubber));
  const v = new THREE.Vector3(), api = { group: g, lens: C.lens, setLive: C.setLive, get height() { return h + 0.1355; },
    // celowanie w punkt świata: głowica obraca się, statyw stoi
    aim(x, y, z) { g.updateWorldMatrix(true, false); v.set(x, y, z); g.worldToLocal(v); const dx = v.x - 0, dz = v.z, r = Math.hypot(dx, dz), Y = v.y - h; pan.rotation.y = Math.atan2(dx, dz); const off = 0.1355, L = Math.hypot(r, Y); tilt.rotation.x = -(Math.atan2(Y, r) - Math.asin(Math.min(0.9, off / L))); return api; } };
  return api;
}
// kamera na statywie: h — wysokość osi pochylenia nad podłogą
export function studioCamera({ h = 1.25 } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = 'studio camera (tripod)'; const top = h - 0.14, R = 0.2 + h * 0.3;
  g.add(mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.06, 32), M.black, 0, top - 0.005, 0), mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 24), M.steel, 0, h - 0.114, 0));
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), at = (k, o = 0) => [c * (0.05 + (R - 0.05) * k) - s * o, top - 0.02 + (0.03 - top + 0.02) * k, s * (0.05 + (R - 0.05) * k) + c * o];
    for (const o of [-0.018, 0.018]) g.add(rod(at(0, o), at(0.56, o), 0.01, M.black)); g.add(rod(at(0.46), at(1), 0.0115, M.alu)); g.add(mesh(rbox(0.06, 0.05, 0.05, 0.01), M.black, ...at(0.54)).rotateY(-a + Math.PI / 2)); g.add(mesh(new THREE.SphereGeometry(0.026, 20, 14), M.rubber, c * R, 0.026, s * R));
    g.add(rod([c * 0.015, 0.3, s * 0.015], at((top - 0.02 - 0.3) / (top - 0.05) ), 0.007, M.black)); }
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 24), M.black, 0, 0.3, 0));
  return rig(g, h);
}
// kamera na wózku: tor length wzdłuż x (rozstaw 62 cm), wózek z kolumną; setAt(x) — miejsce na torze
export function dollyCamera({ length = 3, h = 1.2 } = {}) {
  const M = materials(), root = new THREE.Group(); root.name = 'studio camera (dolly)'; const track = new THREE.Group(); track.name = 'track'; root.add(track); const G = 0.31, hl = length / 2;
  for (const s of [-1, 1]) { track.add(rod([-hl, 0.045, s * G], [hl, 0.045, s * G], 0.019, M.alu, 24)); for (const e of [-1, 1]) track.add(mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 24).rotateZ(Math.PI / 2), M.rubber, e * (hl + 0.012), 0.045, s * G)); }
  const n = Math.max(2, Math.round(length / 0.6)); for (let i = 0; i <= n; i++) track.add(mesh(rbox(0.07, 0.028, G * 2 + 0.12, 0.004), M.black, -hl + 0.08 + (length - 0.16) * i / n, 0.014, 0));
  const car = new THREE.Group(); car.name = 'dolly'; root.add(car);
  for (const x of [-0.3, 0.3]) for (const s of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.024, 32).rotateX(Math.PI / 2), M.rubber, x, 0.103, s * G); w.name = 'wheel'; car.add(w); car.add(mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 16).rotateX(Math.PI / 2), M.steel, x, 0.103, s * (G - 0.03))); car.add(mesh(rbox(0.05, 0.075, 0.012, 0.004), M.black, x, 0.125, s * (G - 0.048))); }
  car.add(mesh(rbox(0.82, 0.03, 0.56, 0.008), M.grey, 0, 0.176, 0)); car.add(mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.07, 40), M.black, 0, 0.226, 0)); car.add(rod([0, 0.26, 0], [0, h - 0.115, 0], 0.045, M.steel, 40)); car.add(mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.05, 40), M.black, 0, h - 0.125, 0));
  const api = rig(car, h), wheels = car.children.filter((o) => o.name === 'wheel'); let at = 0;
  Object.defineProperty(api, 'at', { get: () => at, enumerable: true });   // Object.assign skopiowałby wartość, nie getter
  return Object.assign(api, { group: root, car, range: hl - 0.45, setAt(x) { const v = Math.max(-(hl - 0.45), Math.min(hl - 0.45, Number.isFinite(x) ? x : 0)); at = v; car.position.x = v; for (const w of wheels) w.rotation.z = -v / 0.04; } });
}
