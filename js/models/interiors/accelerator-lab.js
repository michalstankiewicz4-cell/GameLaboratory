// Wnętrza: podziemne laboratorium akceleratora — trzy połączone wyrobiska:
//  - sala pomiarowa (laboratorium): betonowe ściany malowane (zielona lamperia), posadzka żywiczna, świetlówki; biurka
//    konsoli z monitorami kineskopowymi, szafy 19″ z przyrządami, szafka, krzesła; koniec linii wiązki z komorą tarczy,
//    detektorem i pochłaniaczem; stalowe drzwi do tunelu (otwarte), przepust rury w ścianie, znak promieniowania;
//  - tunel akceleratora (sklepiony, betonowy): linia wiązki na podporach (AccelKit), korytka z kablami nad nią, rury
//    chłodzenia, sprężonego powietrza i gazu po drugiej stronie, oprawy świetlówkowe, żółte linie przejścia;
//  - korytarz wykuty w skale (CaveKit hewn.js), prostopadły do tunelu, krótki w obie strony, ślepe przodki, lampy
//    na przewodzie.
// Układ (metry): tunel x ∈ [0, T] (szer. 3,2 m, oś z = 0), sala x ∈ [T, T + RW], z ∈ [−RD/2, RD/2], korytarz w x < 0
// wzdłuż z. Oś wiązki z = −0,9, y = 1,2. Posadzka y = 0.
//   buildAcceleratorLab({ tunnel = 12, room = [10, 8, 3.6], corridor = 12, phosphor = 'green', seed = 3 }) →
//   { group, spawn: { x, y, z, yaw }, consoles: [{ role, monitor }], beamline, target (świat lokalny), tick(t, dt), dispose(),
//     info, materials }
import * as THREE from '../../../vendor/three/three.module.js';
import { metricUV } from '../../render/materials/metric-uv.js';
import { materials, mesh, wall, reveal, fluorescent, bulkhead, cableTray, pipeRun, desk, keyboard, chair, rack, cabinet, radiationSign, COOL } from './industrial.js';
import { buildHewn } from '../caves/hewn.js';
import { buildBeamline } from '../accelerator/beamline.js';
import { disposeObject } from '../../render/dispose.js';
import { crtMonitor } from '../mech/video/crt.js';
import { crtText } from '../../render/video/crt.js';
import { drawPeriodicTable } from '../../render/atoms/table.js';
import { EN } from '../mech/common.js';
import { COLLIDE_LAYER } from '../../core/layers.js';

const E = (en, pl) => (EN ? en : pl);

export const info = { id: 'accelerator-lab', name: 'Underground accelerator laboratory', namePl: 'Podziemne laboratorium akceleratora' };
export const DEFAULTS = { tunnel: 12, room: [10, 8, 3.6], corridor: 12, phosphor: 'green', seed: 3 };
export const PARAMS = [['tunnel', 'Tunnel length', 'Długość tunelu', 12, 30, 1], ['corridor', 'Rock corridor length', 'Długość korytarza w skale', 6, 24, 1], ['seed', 'Rock seed', 'Ziarno skały', 1, 99, 1]];
const TW = 3.2, TWALL = 2.3, TH = 3.1, BEAM_Z = -0.9, BEAM_H = 1.2;

// przekrój tunelu (z, y) w kolejności: prawa ściana w górę, sklepienie, lewa w dół (bez spągu)
function tunnelProfile(n = 28) {
  const p = [[TW / 2, 0], [TW / 2, TWALL]];
  for (let i = 1; i < n; i++) { const a = Math.PI * i / n; p.push([Math.cos(a) * TW / 2, TWALL + Math.sin(a) * (TH - TWALL)]); }
  p.push([-TW / 2, TWALL], [-TW / 2, 0]);
  return p;
}
function tunnelShell(L, mat) {
  const prof = tunnelProfile(), pos = [], idx = [], n = prof.length, seg = Math.max(2, Math.ceil(L / 1));
  for (let k = 0; k <= seg; k++) for (const [z, y] of prof) pos.push(L * k / seg, y, z);
  for (let k = 0; k < seg; k++) for (let i = 0; i < n - 1; i++) { const a = k * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, b, c, b, d, c); }   // do środka
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  return mesh(g, mat, false);
}
// kształt przekroju tunelu w płaszczyźnie (u = −z albo z, v = y) — ściana czołowa z otworami
function tunnelEndShape(holes, flip = false) {
  const s = new THREE.Shape(), prof = tunnelProfile(), f = flip ? -1 : 1;
  s.moveTo(f * prof[0][0], 0); for (const [z, y] of prof) s.lineTo(f * z, y); s.lineTo(f * prof[0][0], 0);
  for (const [u0, v0, u1, v1] of holes) { const p = new THREE.Path(); p.moveTo(u0, v0); p.lineTo(u0, v1); p.lineTo(u1, v1); p.lineTo(u1, v0); p.lineTo(u0, v0); s.holes.push(p); }
  return new THREE.ShapeGeometry(s, 16);
}
// ściana z lamperią: dolny pas (do split) i górny, z otworami przyciętymi do pasów
function bandedWall(w, h, holes, split, low, up) {
  const g = new THREE.Group();
  const clip = (lo, hi) => holes.filter(([, v0, , v1]) => v1 > lo && v0 < hi).map(([u0, v0, u1, v1]) => [u0, Math.max(v0, lo) - lo, u1, Math.min(v1, hi) - lo]);
  const a = wall(w, split, clip(0, split).map(([u0, v0, u1, v1]) => [u0, Math.max(v0, 0.0005), u1, Math.min(v1, split - 0.0005)]), low);
  const top = clip(split, h).map(([u0, v0, u1, v1]) => [u0, Math.max(v0, 0.0005), u1, Math.min(v1, h - split - 0.0005)]);
  const b = wall(w, h - split, top, up); b.position.y = split;
  g.add(a, b);
  return g;
}

// domyślna treść ekranów (pokaz — gra rysuje własną: monitor.userData.crt.draw): stan wiązki, tablica, dziennik, widmo, stan
export function defaultScreen(role, m) {
  const crt = m.userData.crt; if (!crt) return;
  crt.draw((c, w, h, t) => {
    const ink = crt.ink;
    if (role === 'table') { drawPeriodicTable(c, { x: 10, y: 30, w: w - 20, h: h - 40, style: (Z) => (Z <= 2 ? { fill: ink, ink: '#000' } : { fill: 'rgba(0,0,0,0)', ink: crt.dim, border: crt.dim }) }); crtText(c, [E('ELEMENTS', 'PIERWIASTKI')], { color: ink, px: 18, y: 6 }); return; }
    if (role === 'spectrum') {
      crtText(c, [E('GAMMA SPECTRUM', 'WIDMO GAMMA')], { color: ink, px: 18 });
      c.strokeStyle = ink; c.beginPath();
      for (let x = 0; x < w; x += 2) { const e = x / w, y = h - 20 - 120 * Math.exp(-e * 3) - 140 * Math.exp(-((e - 0.42) ** 2) / 0.0004) - 70 * Math.exp(-((e - 0.7) ** 2) / 0.0003) - 6 * Math.random(); x ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke(); return;
    }
    if (role === 'log') { const lines = []; for (let i = 0; i < 12; i++) { const k = Math.floor(t * 1.5) + i; lines.push(`${String(k % 24).padStart(2, '0')}:${String((k * 7) % 60).padStart(2, '0')} ${['VAC OK 2.1E-7 mbar', 'RF1 LOCKED', 'Q3 2.41 A', 'BEAM ON TARGET', 'FC 1.02 nA', 'DET 34 cps'][k % 6]}`); } crtText(c, lines, { color: ink, px: 17, y: 12 }); return; }
    if (role === 'status') { crtText(c, ['RF1  ' + (Math.sin(t) > -0.9 ? 'ON ' : '...') + '  RF2  ON', 'VAC  2.1E-7', 'TEMP 21.4 C', 'H2O  OK'], { color: ink, px: 24 }); return; }
    crtText(c, [E('ACCELERATOR', 'AKCELERATOR'), '> ' + E('BEAM', 'WIĄZKA') + '  4He', '> E = 60.0 MeV', '> I = 1.0 pμA', Math.floor(t * 2) % 2 ? 'READY_' : 'READY'], { color: ink, px: role === 'main' ? 30 : 24 });
    c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); for (let x = 0; x < w; x += 3) { const y = h * 0.78 + 26 * Math.sin(x * 0.05 + t * 4) * Math.exp(-((x - w / 2) ** 2) / 30000); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  });
}
export function buildAcceleratorLab(opts = {}) {
  const o = { ...DEFAULTS, ...opts }, T = o.tunnel, [RW, RD, RH] = o.room, M = materials(), group = new THREE.Group();
  group.name = info.name;
  const disposers = [], ticks = [], leds = [];

  /* ---------- tunel ---------- */
  const tunnel = new THREE.Group(); tunnel.name = 'accelerator tunnel'; group.add(tunnel);
  tunnel.add(tunnelShell(T, M.concrete));
  const tf = mesh(new THREE.PlaneGeometry(T, TW).rotateX(-Math.PI / 2), M.floor, false); tf.position.set(T / 2, 0, 0); tunnel.add(tf);
  for (const z of [-0.25, 1.45]) { const line = mesh(new THREE.PlaneGeometry(T - 0.2, 0.08).rotateX(-Math.PI / 2), M.yellow, false); line.position.set(T / 2, 0.002, z); tunnel.add(line); }
  // ściana czołowa tunelu od strony sali: drzwi i przepust rury
  const DOOR = [0.35, 1.45], DOOR_H = 2.15, HOLE = [BEAM_Z - 0.17, BEAM_H - 0.17, BEAM_Z + 0.17, BEAM_H + 0.17];
  const endT = mesh(tunnelEndShape([[DOOR[0], 0, DOOR[1], DOOR_H], [HOLE[0], HOLE[1], HOLE[2], HOLE[3]]]), M.concrete, false);
  endT.rotation.y = -Math.PI / 2; endT.position.x = T; tunnel.add(endT);   // u = z, patrzy w −x
  // portal na wlocie (od strony skały): betonowa rama
  const portal = new THREE.Shape(); portal.moveTo(-TW / 2 - 0.35, -0.02); portal.lineTo(TW / 2 + 0.35, -0.02); portal.lineTo(TW / 2 + 0.35, TH + 0.35); portal.lineTo(-TW / 2 - 0.35, TH + 0.35); portal.lineTo(-TW / 2 - 0.35, -0.02);
  { const h = new THREE.Path(), prof = tunnelProfile(); h.moveTo(prof[0][0], 0); for (const [z, y] of prof) h.lineTo(z, y); h.lineTo(prof[0][0], 0); portal.holes.push(h); }
  const pg = new THREE.ExtrudeGeometry(portal, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
  const pm = mesh(pg, M.concrete); pm.rotation.y = -Math.PI / 2; pm.position.x = 0.15; tunnel.add(pm);
  // korytka kablowe nad linią wiązki (ściana −z) i rury po drugiej stronie (ściana +z)
  for (const [y, n, sd] of [[1.95, 10, 1], [2.2, 7, 2]]) { const t = cableTray({ len: T - 0.2, w: 0.3, cables: n, seed: sd }); t.position.set(0.1, y, -TW / 2); tunnel.add(t); }
  const pr = pipeRun({ len: T - 0.2 }); pr.rotation.y = Math.PI; pr.position.set(T - 0.1, 1.55, TW / 2); tunnel.add(pr);
  // kabel wzdłuż ściany +z nisko (zasilanie gniazd) i skrzynki rozdzielcze
  for (const x of [2.5, 7.5]) { const b = mesh(new THREE.BoxGeometry(0.4, 0.5, 0.15), M.steel); b.position.set(x, 1.0, TW / 2 - 0.075); tunnel.add(b); const s = radiationSign(0.22); s.position.set(x + 0.45, 1.6, TW / 2 - 0.004); s.rotation.y = Math.PI; tunnel.add(s); }
  for (let x = 1.5; x < T; x += 3) { const l = fluorescent({ intensity: 5 }); l.position.set(x, TH - 0.04, 0.35); tunnel.add(l); }

  /* ---------- linia wiązki ---------- */
  const beam = buildBeamline({ h: BEAM_H }); beam.group.position.set(1.0, 0, BEAM_Z); group.add(beam.group);
  ticks.push((t, dt) => beam.update(t, dt));

  /* ---------- sala pomiarowa ---------- */
  const room = new THREE.Group(); room.name = 'laboratory room'; room.position.x = T; group.add(room);
  const rf = mesh(new THREE.PlaneGeometry(RW, RD).rotateX(-Math.PI / 2), M.floor, false); rf.position.set(RW / 2, 0, 0); room.add(rf);
  const rc = mesh(new THREE.PlaneGeometry(RW, RD).rotateX(Math.PI / 2), M.ceiling, false); rc.position.set(RW / 2, RH, 0); room.add(rc);
  // ściany patrzą do środka sali; zachodnia (od tunelu): drzwi i przepust; u wzdłuż +z
  // ściana zachodnia: obrót +90° (patrzy w +x), u biegnie od z = RD/2 w stronę −z: u = RD/2 − z
  const U = (z) => RD / 2 - z;
  const holesW = [[U(DOOR[1]), 0, U(DOOR[0]), DOOR_H], [U(HOLE[2]), HOLE[1], U(HOLE[0]), HOLE[3]]];
  const ww = bandedWall(RD, RH, holesW, 1.2, M.wallLow, M.wallPaint); ww.rotation.y = Math.PI / 2; ww.position.set(0, 0, RD / 2); room.add(ww);
  const we = bandedWall(RD, RH, [], 1.2, M.wallLow, M.wallPaint); we.rotation.y = -Math.PI / 2; we.position.set(RW, 0, -RD / 2); room.add(we);
  const wn = bandedWall(RW, RH, [], 1.2, M.wallLow, M.wallPaint); wn.rotation.y = Math.PI; wn.position.set(RW, 0, RD / 2); room.add(wn);
  const ws = bandedWall(RW, RH, [], 1.2, M.wallLow, M.wallPaint); ws.position.set(0, 0, -RD / 2); room.add(ws);
  // ościeża drzwi i przepustu (grubość ściany 0,3 m), ościeżnica, otwarte drzwi stalowe
  for (const [u0, v0, u1, v1] of holesW) { const r = reveal(u0, v0, u1, v1, 0.3, M.concrete); r.rotation.y = Math.PI / 2; r.position.set(0, 0, RD / 2); room.add(r); }
  const frame = new THREE.Group(); frame.position.set(0.005, 0, 0); room.add(frame);
  for (const z of DOOR) { const j = mesh(new THREE.BoxGeometry(0.03, DOOR_H + 0.05, 0.06), M.door); j.position.set(0, DOOR_H / 2, z); frame.add(j); }
  { const j = mesh(new THREE.BoxGeometry(0.03, 0.06, DOOR[1] - DOOR[0] + 0.06), M.door); j.position.set(0, DOOR_H + 0.025, (DOOR[0] + DOOR[1]) / 2); frame.add(j); }
  const leaf = new THREE.Group(); leaf.position.set(0.02, 0, DOOR[1]); leaf.rotation.y = -1.45; room.add(leaf);   // na zawiasach przy z = DOOR[1], otwarta do sali
  { const dw = DOOR[1] - DOOR[0] - 0.02, d = mesh(new THREE.BoxGeometry(0.05, DOOR_H - 0.03, dw), M.door); d.position.set(0.025, (DOOR_H - 0.03) / 2, -dw / 2); leaf.add(d);
    const h = mesh(new THREE.BoxGeometry(0.06, 0.03, 0.14), M.steel); h.position.set(0.06, 1.05, -dw + 0.1); leaf.add(h); const s = radiationSign(0.3); s.position.set(0.052, 1.55, -dw / 2); s.rotation.y = Math.PI / 2; leaf.add(s); }
  // kołnierz przepustu (beton → stal)
  const collar = mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 32).rotateY(Math.PI / 2), M.steel); collar.position.set(0.01, BEAM_H, BEAM_Z); room.add(collar);
  // światła
  for (const x of [RW * 0.28, RW * 0.72]) for (const z of [-RD * 0.22, RD * 0.22]) { const l = fluorescent({ intensity: 6 }); l.position.set(x, RH, z); room.add(l); }
  // biurka konsoli przy ścianie północnej, monitory przodem do sali
  const consoles = [];
  const desks = [[2.3, ['beam', 'main']], [4.1, ['table', 'log']], [5.9, ['spectrum', 'status']]];
  const phos = { beam: o.phosphor, main: o.phosphor, table: 'amber', log: o.phosphor, spectrum: 'white', status: 'amber' };
  for (const [x, roles] of desks) {
    const d = desk(); d.position.set(x, 0, RD / 2 - 0.45); d.rotation.y = Math.PI; room.add(d);
    roles.forEach((role, i) => {
      const m = crtMonitor({ inch: role === 'main' ? 17 : 14, phosphor: phos[role], shell: role === 'spectrum' ? 'grey' : 'beige' });
      m.position.set(x - 0.4 + i * 0.8, 0.74, RD / 2 - 0.4); m.rotation.y = Math.PI + (i ? 0.12 : -0.12); room.add(m);
      defaultScreen(role, m); consoles.push({ role, monitor: m }); disposers.push(() => m.userData.dispose()); ticks.push((t, dt) => m.userData.tick(t, dt));
    });
    const k = keyboard(); k.position.set(x, 0.74, RD / 2 - 0.75); k.rotation.y = Math.PI; room.add(k);
    const c = chair(); c.position.set(x + 0.1, 0, RD / 2 - 1.35); c.rotation.y = Math.PI + 0.2; room.add(c);
    const pap = mesh(new THREE.BoxGeometry(0.21, 0.004, 0.297), M.paper); pap.position.set(x + 0.55, 0.743, RD / 2 - 0.7); pap.rotation.y = 0.3; room.add(pap);
  }
  // szafy z przyrządami przy ścianie wschodniej, szafka w rogu
  for (let i = 0; i < 5; i++) { const r = rack({ seed: i + 2, leds }); r.position.set(RW - 0.45, 0, -1.9 + i * 0.62); r.rotation.y = -Math.PI / 2; room.add(r); }
  const cab = cabinet(); cab.position.set(RW - 0.6, 0, -RD / 2 + 0.3); room.add(cab);
  const sign = radiationSign(0.35); sign.position.set(0.01, 1.8, -1.9); sign.rotation.y = Math.PI / 2; room.add(sign);
  // korytko kablowe pod sufitem sali (od przepustu do szaf)
  const ct = cableTray({ len: RW - 0.6, w: 0.3, cables: 8, seed: 5 }); ct.position.set(0.2, RH - 0.35, -RD / 2); room.add(ct);
  ticks.push((t) => { for (let i = 0; i < leds.length; i += 3) leds[i].material.emissiveIntensity = (Math.sin(t * (1.3 + (i % 7) * 0.4) + i) > 0.2 ? 2 : 0.2); });

  /* ---------- korytarz w skale ---------- */
  const W2 = 2.8, H2 = 3.4;
  const rock = buildHewn({ length: o.corridor, width: W2, height: H2, seed: o.seed, opening: { side: 1, z0: -TW / 2 - 0.25, z1: TW / 2 + 0.25, h: TH + 0.3 } });
  rock.group.position.set(-W2 / 2 + 0.05, 0, 0); group.add(rock.group); disposers.push(rock.dispose);
  // przewód z lampami pod stropem
  for (const z of [-o.corridor * 0.3, o.corridor * 0.3]) { const b = bulkhead({ intensity: 6 }); b.position.set(-W2 / 2 + 0.05 - W2 / 2 + 0.25, 2.3, z); b.rotation.y = Math.PI / 2; group.add(b); }
  const wire = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-W2 + 0.3, 2.45, -o.corridor / 2 + 0.3), new THREE.Vector3(-W2 + 0.32, 2.35, 0), new THREE.Vector3(-W2 + 0.3, 2.45, o.corridor / 2 - 0.3)]), 40, 0.006, 6), M.cable);
  group.add(wire);

  /* ---------- bryły zderzeń (chodzenie: js/behaviors/land/walk.js — zamiast setek tysięcy trójkątów) ---------- */
  const cg = new THREE.Group(); cg.name = 'colliders'; cg.userData.noMerge = true;
  const CM = new THREE.MeshBasicMaterial({ color: 0xff00ff, wireframe: true });
  const B = (x0, x1, y0, y1, z0, z1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), CM); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.layers.set(COLLIDE_LAYER); m.userData.noMerge = true; cg.add(m); };
  const L2 = o.corridor / 2, WX = -W2 + 0.05, TX = T + 0.15;
  B(0, T, -0.3, 0, -TW / 2, TW / 2); B(0, T, 0, TH, TW / 2 - 0.3, TW / 2 + 0.2); B(0, T, 0, TH, -TW / 2 - 0.2, -TW / 2 + 0.02);   // tunel: spąg, rury (+z), ściana (−z)
  B(0.15, T, 0, 2.6, BEAM_Z - 0.62, BEAM_Z + 0.65);   // linia wiązki w tunelu
  B(T - 0.15, TX, 0, RH, -RD / 2, DOOR[0]); B(T - 0.15, TX, 0, RH, DOOR[1], RD / 2); B(T - 0.15, TX, DOOR_H, RH, DOOR[0], DOOR[1]);   // ściana z drzwiami
  B(T, T + RW, -0.3, 0, -RD / 2, RD / 2); B(T + RW, T + RW + 0.2, 0, RH, -RD / 2, RD / 2); B(T, T + RW, 0, RH, RD / 2, RD / 2 + 0.2); B(T, T + RW, 0, RH, -RD / 2 - 0.2, -RD / 2);   // sala
  B(T, beam.group.position.x + beam.length + 0.7, 0, 2.2, BEAM_Z - 0.7, BEAM_Z + 0.7);   // koniec linii wiązki w sali (tarcza, detektor, pochłaniacz)
  for (const [x] of desks) { B(T + x - 0.82, T + x + 0.82, 0, 1.3, RD / 2 - 0.88, RD / 2); B(T + x - 0.2, T + x + 0.45, 0, 1.0, RD / 2 - 1.62, RD / 2 - 1.08); }   // biurka z monitorami, krzesła
  B(T + RW - 0.88, T + RW, 0, 2.0, -2.22, -1.9 + 4 * 0.62 + 0.32); B(T + RW - 1.06, T + RW - 0.14, 0, 1.9, -RD / 2, -RD / 2 + 0.24);   // szafy, szafka
  B(T + 0.02, T + 1.12, 0, DOOR_H, DOOR[1] - 0.16, DOOR[1] + 0.06);   // otwarte drzwi
  B(WX - 0.3, 0.05, -0.3, 0, -L2, L2); B(WX - 0.3, WX + 0.12, 0, H2, -L2, L2);   // korytarz: spąg, ściana zachodnia
  B(-0.1, 0.25, 0, H2, -L2, -TW / 2 - 0.15); B(-0.1, 0.25, 0, H2, TW / 2 + 0.15, L2);   // ściana wschodnia poza wlotem tunelu
  B(WX, 0.05, 0, H2, -L2 - 0.3, -L2 + 0.12); B(WX, 0.05, 0, H2, L2 - 0.12, L2 + 0.3);   // przodki
  group.add(cg); group.userData.colliders = cg;

  metricUV(tunnel); metricUV(room);
  const target = beam.target ? beam.target.clone().add(beam.group.position) : null;
  return {
    group, info: { ...info, tunnel: T, room: [RW, RD, RH], corridor: o.corridor },
    spawn: { x: T + 4.2, y: 0, z: 0.6, yaw: Math.PI * 0.85 },
    consoles, beamline: beam, target,
    materials: { concrete: M.concrete, walls: M.wallPaint, floor: M.floor },
    tick(t, dt) { for (const f of ticks) f(t, dt); },
    // monitory i korytarz — własne sprzątanie; dalej geometrie (bez wspólnych), materiały i tekstury tej budowy (klawisze,
    // lampki, wyświetlacze, znak promieniowania); wspólne z pamięci podręcznej wrócą na kartę przy następnym rysowaniu
    dispose() { for (const d of disposers) d(); const keep = new Set(); group.traverse((x) => { if (x.geometry && x.geometry.userData.shared) keep.add(x.geometry); }); disposeObject(group, { textures: true, keep }); },
  };
}
