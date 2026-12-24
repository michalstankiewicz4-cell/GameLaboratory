// Wnętrza przemysłowe pod ziemią (laboratorium akceleratora): wspólne materiały i pomocniki — ściana z otworami (drzwi,
// przepusty), oświetlenie świetlówkowe (oprawa z rastrem i świecącym kloszem + światło punktowe), meble laboratorium
// (biurko konsoli, szafa 19″ z przyrządami, krzesło, szafka), korytko kablowe z kablami i rury na wspornikach.
// Metry, y w górę; UV w metrach (metricUV po zbudowaniu).
import * as THREE from '../../../vendor/three/three.module.js';
import { PRESETS, makeMaterial } from '../../render/materials/matkit.js';

export const COOL = new THREE.Color(0.86, 0.93, 1.0);   // świetlówka ok. 5000 K
export const LAMP_CD = 7;   // światłość lampy (silnik: moce świateł w skali sceny bazowej)
let MATS = null;
export function materials() {
  if (MATS) return MATS;
  const mk = (def, name, slot) => { const m = makeMaterial(def, { res: 512 }).material; m.name = name; if (slot) m.userData.slot = slot; return m; };
  const st = (o, name) => { const m = new THREE.MeshStandardMaterial(o); m.name = name; return m; };
  const strip = ({ label, ...d }) => d;
  MATS = {
    concrete: mk({ ...strip(PRESETS.concrete), color: '#a8a59c', color2: '#7d7a72', tile: 3, pores: 0.6, dirt: 0.35, wear: 0.15 }, 'concrete', 'concrete'),
    wallPaint: mk({ ...strip(PRESETS.plaster), color: '#d8d6cc', color2: '#b5b2a6', tile: 2.5, trowel: 0.25, dirt: 0.18 }, 'wall paint (light)', 'walls'),
    wallLow: mk({ ...strip(PRESETS.plaster), color: '#6f8a7c', color2: '#4d6357', tile: 2.5, trowel: 0.15, dirt: 0.2 }, 'wall paint (green dado)', 'dado'),
    floor: mk({ ...strip(PRESETS.concrete), color: '#7d8284', color2: '#5d6163', tile: 2, roughness: 0.45, pores: 0.25, dirt: 0.25, wear: 0.25 }, 'epoxy floor', 'floor'),
    ceiling: mk({ ...strip(PRESETS.concrete), color: '#bdbab2', color2: '#94918a', tile: 3, pores: 0.4, dirt: 0.2 }, 'ceiling concrete', 'ceiling'),
    steel: mk({ ...strip(PRESETS.hull), color: '#9aa0a4', color2: '#6b7074', tile: 1.5, roughness: 0.45, metalness: 0.6, wear: 0.1, dirt: 0.15, rust: 0.02 }, 'galvanised steel'),
    yellow: mk({ ...strip(PRESETS.hull), color: '#e2b419', color2: '#9c7b0e', tile: 1, roughness: 0.55, metalness: 0.1, wear: 0.3, dirt: 0.25, rust: 0 }, 'safety yellow'),
    laminate: st({ color: 0xcfc6b0, roughness: 0.4, metalness: 0 }, 'desk laminate'),
    deskFrame: st({ color: 0x4a5056, roughness: 0.45, metalness: 0.5 }, 'desk frame'),
    rack: st({ color: 0x24262a, roughness: 0.5, metalness: 0.4 }, 'rack (black)'),
    panel: st({ color: 0xb7b9b4, roughness: 0.45, metalness: 0.5 }, 'instrument panel'),
    panelDark: st({ color: 0x3a3e44, roughness: 0.5, metalness: 0.4 }, 'instrument panel (dark)'),
    knob: st({ color: 0x151515, roughness: 0.4, metalness: 0.2 }, 'knob'),
    fabric: makeMaterial({ ...strip(PRESETS.canvas), color: '#3c4a63', color2: '#26324a', tile: 0.3 }, { res: 256 }).material,
    paper: st({ color: 0xf1ede2, roughness: 0.9, metalness: 0 }, 'paper'),
    cable: st({ color: 0x1d1f21, roughness: 0.65, metalness: 0 }, 'cable'),
    cableGrey: st({ color: 0x7c8084, roughness: 0.6, metalness: 0 }, 'cable (grey)'),
    cableOrange: st({ color: 0xc9611d, roughness: 0.55, metalness: 0 }, 'cable (orange)'),
    cableGreen: st({ color: 0x3f7a3a, roughness: 0.55, metalness: 0 }, 'cable (green)'),
    pipeBlue: st({ color: 0x2f5c9a, roughness: 0.4, metalness: 0.3 }, 'pipe (blue — cooling supply)'),
    pipeRed: st({ color: 0xa3302a, roughness: 0.4, metalness: 0.3 }, 'pipe (red — cooling return)'),
    pipeYellow: st({ color: 0xd6a51b, roughness: 0.45, metalness: 0.3 }, 'pipe (yellow — gas)'),
    pipeGrey: st({ color: 0x8d9296, roughness: 0.4, metalness: 0.5 }, 'pipe (compressed air)'),
    copperTube: st({ color: 0xb8683a, roughness: 0.3, metalness: 1 }, 'copper tube'),
    diffuser: st({ color: 0xffffff, emissive: COOL.clone(), emissiveIntensity: 5, roughness: 0.9, metalness: 0 }, 'lamp diffuser'),
    sign: st({ color: 0xf2d21c, roughness: 0.5, metalness: 0 }, 'sign'),
    door: mk({ ...strip(PRESETS.hull), color: '#6c7a6f', color2: '#4a554c', tile: 1.5, roughness: 0.45, metalness: 0.4, wear: 0.2, dirt: 0.2, rust: 0.03 }, 'steel door (painted)'),
  };
  MATS.fabric.name = 'chair fabric';
  return MATS;
}
const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
export { mesh };

// ściana: prostokąt w × h w płaszczyźnie (oś u — szerokość, v = y), z otworami [[u0, v0, u1, v1], …]; patrzy w +normal
export function wall(w, h, holes = [], mat) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w, h); s.lineTo(0, h); s.lineTo(0, 0);
  for (const [u0, v0, u1, v1] of holes) { const p = new THREE.Path(); p.moveTo(u0, v0); p.lineTo(u0, v1); p.lineTo(u1, v1); p.lineTo(u1, v0); p.lineTo(u0, v0); s.holes.push(p); }
  return mesh(new THREE.ShapeGeometry(s), mat, false);
}
// ościeże otworu w ścianie o grubości t (cztery pasy wokół otworu), opcjonalnie rama z kątownika
export function reveal(u0, v0, u1, v1, t, mat) {
  const g = new THREE.Group(), w = u1 - u0, h = v1 - v0;
  const add = (geo, x, y, z) => { const m = mesh(geo, mat); m.position.set(x, y, z - 0.001); g.add(m); };   // 1 mm za licem ściany, żeby krawędź nie migotała
  add(new THREE.BoxGeometry(w, 0.001, t), u0 + w / 2, v1, -t / 2);
  if (v0 > 0.001) add(new THREE.BoxGeometry(w, 0.001, t), u0 + w / 2, v0, -t / 2);
  add(new THREE.BoxGeometry(0.001, h, t), u0, v0 + h / 2, -t / 2);
  add(new THREE.BoxGeometry(0.001, h, t), u1, v0 + h / 2, -t / 2);
  return g;
}
// (lampy: userData.lampSize — promień świecącej powierzchni w metrach, miękkość cienia: js/render/lamp-shadows.js)
// oprawa świetlówkowa 2 × 1,2 m na suficie: obudowa, raster, klosz świecący, światło punktowe pod nią
export function fluorescent({ len = 1.25, light = true, intensity = LAMP_CD } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = 'fluorescent lamp';
  const body = mesh(new THREE.BoxGeometry(len, 0.07, 0.24), M.steel); body.position.y = -0.035; g.add(body);
  const dif = mesh(new THREE.BoxGeometry(len - 0.04, 0.01, 0.2), M.diffuser, false); dif.position.y = -0.072; g.add(dif);
  for (let i = 1; i < 8; i++) { const b = mesh(new THREE.BoxGeometry(0.004, 0.018, 0.206), M.steel, false); b.position.set(-len / 2 + 0.02 + i * (len - 0.04) / 8, -0.08, 0); g.add(b); }
  if (light) { const L = new THREE.PointLight(COOL, intensity, 0, 2); L.position.y = -0.2; L.name = 'lamp'; L.userData.lampSize = 0.25; g.add(L); }
  return g;
}
// lampa ścienna w koszu (tunel): oprawa hermetyczna z osłoną z prętów
export function bulkhead({ light = true, intensity = LAMP_CD * 0.7 } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = 'bulkhead lamp';
  const base = mesh(new THREE.BoxGeometry(0.34, 0.12, 0.08), M.steel); g.add(base);
  const glass = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 16).rotateZ(Math.PI / 2), M.diffuser, false); glass.position.z = 0.06; g.add(glass);
  for (let i = 0; i < 5; i++) { const r = mesh(new THREE.TorusGeometry(0.055, 0.004, 4, 16).rotateY(Math.PI / 2), M.steel, false); r.position.set(-0.12 + i * 0.06, 0, 0.06); g.add(r); }
  if (light) { const L = new THREE.PointLight(COOL, intensity, 0, 2); L.position.z = 0.25; L.name = 'lamp'; L.userData.lampSize = 0.09; g.add(L); }
  return g;
}
// korytko kablowe (siatkowe, ocynkowane) wzdłuż x od 0 do len, szerokość w, z wiązką kabli; na wspornikach do ściany (−z)
export function cableTray({ len = 4, w = 0.3, cables = 9, seed = 1, bracketEvery = 1.2, wallGap = 0.06 } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = 'cable tray';
  const tray = new THREE.Group(); tray.position.z = wallGap + w / 2; g.add(tray);
  const side = (z) => { const m = mesh(new THREE.BoxGeometry(len, 0.06, 0.004), M.steel); m.position.set(len / 2, 0.03, z); tray.add(m); };
  side(-w / 2); side(w / 2);
  const bottom = mesh(new THREE.BoxGeometry(len, 0.004, w), M.steel); bottom.position.set(len / 2, 0.002, 0); tray.add(bottom);
  const rungs = []; for (let x = 0.05; x < len; x += 0.1) rungs.push(x);
  const rg = new THREE.BoxGeometry(0.006, 0.006, w), rm = new THREE.InstancedMesh(rg, M.steel, rungs.length);
  rungs.forEach((x, i) => rm.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0.005, 0))); rm.castShadow = true; tray.add(rm);
  // kable: rurki wzdłuż korytka z lekkim falowaniem, różne grubości i kolory
  const cols = [M.cable, M.cable, M.cableGrey, M.cableOrange, M.cable, M.cableGreen, M.cableGrey];
  let s = seed * 9301 + 49297; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < cables; i++) {
    const r = 0.007 + rnd() * 0.012, z0 = -w / 2 + 0.02 + rnd() * (w - 0.04), y0 = 0.004 + r + rnd() * 0.025;
    const pts = []; for (let x = 0; x <= len + 0.001; x += Math.max(0.5, len / 8)) pts.push(new THREE.Vector3(x, y0 + Math.sin(x * 1.3 + i) * 0.006, z0 + Math.sin(x * 0.7 + i * 2) * 0.02));
    const c = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.ceil(len * 4), r, 8), cols[i % cols.length]); tray.add(c);
  }
  // wsporniki: ceownik od ściany pod korytkiem
  for (let x = 0.3; x < len; x += bracketEvery) { const b = mesh(new THREE.BoxGeometry(0.04, 0.03, w + wallGap + 0.03), M.steel); b.position.set(x, -0.015, (w + wallGap) / 2); g.add(b); }
  return g;
}
// rury na wspornikach wzdłuż x (0…len), odsunięte od ściany (−z): [{ r, mat, y, z }]; uchwyty co bracketEvery
export function pipeRun({ len = 4, pipes, bracketEvery = 1.5, flangesEvery = 3 } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = 'pipe run';
  const list = pipes || [{ r: 0.04, mat: M.pipeBlue, y: 0.3, z: 0.12 }, { r: 0.04, mat: M.pipeRed, y: 0.3, z: 0.24 }, { r: 0.016, mat: M.pipeGrey, y: 0.12, z: 0.1 }, { r: 0.008, mat: M.copperTube, y: 0.05, z: 0.08 }, { r: 0.008, mat: M.copperTube, y: 0.05, z: 0.105 }, { r: 0.012, mat: M.pipeYellow, y: 0.16, z: 0.2 }];
  for (const p of list) {
    const t = mesh(new THREE.CylinderGeometry(p.r, p.r, len, 16).rotateZ(Math.PI / 2), p.mat); t.position.set(len / 2, p.y, p.z); g.add(t);
    if (p.r >= 0.03) for (let x = flangesEvery; x < len - 0.2; x += flangesEvery) {   // kołnierze ze śrubami na grubych rurach
      const f = mesh(new THREE.CylinderGeometry(p.r * 1.46, p.r * 1.46, 0.03, 24).rotateZ(Math.PI / 2), p.mat); f.position.set(x, p.y, p.z); g.add(f);
      const bolts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.007, 0.007, 0.055, 6).rotateZ(Math.PI / 2), M.steel, 8);
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; bolts.setMatrixAt(k, new THREE.Matrix4().makeTranslation(x, p.y + Math.cos(a) * p.r * 1.23, p.z + Math.sin(a) * p.r * 1.23)); }
      bolts.castShadow = true; g.add(bolts);
    }
  }
  const ymin = Math.min(...list.map((p) => p.y - p.r)), ymax = Math.max(...list.map((p) => p.y + p.r)), zmax = Math.max(...list.map((p) => p.z + p.r));
  for (let x = 0.4; x < len; x += bracketEvery) {
    const strut = mesh(new THREE.BoxGeometry(0.04, ymax - ymin + 0.08, 0.04), M.steel); strut.position.set(x, (ymin + ymax) / 2, 0.02); g.add(strut);
    for (const yy of [...new Set(list.map((p) => p.y))]) { const arm = mesh(new THREE.BoxGeometry(0.036, 0.02, zmax + 0.02), M.steel); arm.position.set(x, yy - 0.05, zmax / 2); g.add(arm); }
    for (const p of list) { const ct = p.r < 0.01 ? 0.002 : 0.004, cl = mesh(new THREE.TorusGeometry(p.r + ct, ct, 6, 16).rotateY(Math.PI / 2), M.steel, false); cl.position.set(x, p.y, p.z); g.add(cl); }
  }
  return g;
}

/* ---------------- meble ---------------- */
export function desk({ w = 1.6, d = 0.8, h = 0.74 } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = 'desk';
  const top = mesh(new THREE.BoxGeometry(w, 0.03, d), M.laminate); top.position.y = h - 0.015; g.add(top);
  const edge = mesh(new THREE.BoxGeometry(w + 0.004, 0.032, 0.004), M.deskFrame); edge.position.set(0, h - 0.015, d / 2); g.add(edge);
  for (const sx of [-1, 1]) {
    const leg = mesh(new THREE.BoxGeometry(0.05, h - 0.03, d - 0.1), M.deskFrame); leg.position.set(sx * (w / 2 - 0.05), (h - 0.03) / 2, 0); g.add(leg);
  }
  const modesty = mesh(new THREE.BoxGeometry(w - 0.14, 0.3, 0.015), M.deskFrame); modesty.position.set(0, h - 0.2, -d / 2 + 0.05); g.add(modesty);
  const drawers = mesh(new THREE.BoxGeometry(0.42, 0.55, d - 0.12), M.deskFrame); drawers.position.set(w / 2 - 0.3, h - 0.03 - 0.275, 0); g.add(drawers);
  for (let i = 0; i < 3; i++) { const hd = mesh(new THREE.BoxGeometry(0.12, 0.012, 0.015), M.steel); hd.position.set(w / 2 - 0.3, h - 0.12 - i * 0.18, d / 2 - 0.05); g.add(hd); }
  return g;
}
export function keyboard() {
  const M = materials(), g = new THREE.Group(); g.name = 'keyboard';
  const b = mesh(new THREE.BoxGeometry(0.46, 0.03, 0.17), new THREE.MeshStandardMaterial({ color: 0xcfc4ab, roughness: 0.6 })); b.position.y = 0.015; b.rotation.x = 0.06; g.add(b);
  const keys = new THREE.InstancedMesh(new THREE.BoxGeometry(0.016, 0.01, 0.016), new THREE.MeshStandardMaterial({ color: 0xe2dac6, roughness: 0.55 }), 5 * 21);
  let k = 0; for (let r = 0; r < 5; r++) for (let c = 0; c < 21; c++) keys.setMatrixAt(k++, new THREE.Matrix4().makeTranslation(-0.2 + c * 0.0195, 0.033 + r * 0.0012, -0.05 + r * 0.02));
  g.add(keys);
  return g;
}
export function chair() {
  const M = materials(), g = new THREE.Group(); g.name = 'office chair';
  const seat = mesh(new THREE.BoxGeometry(0.46, 0.08, 0.44), M.fabric); seat.position.y = 0.48; g.add(seat);
  const back = mesh(new THREE.BoxGeometry(0.44, 0.5, 0.06), M.fabric); back.position.set(0, 0.8, -0.23); back.rotation.x = -0.1; g.add(back);
  const post = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 12), M.deskFrame); post.position.y = 0.26; g.add(post);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2, arm = mesh(new THREE.BoxGeometry(0.3, 0.03, 0.04), M.deskFrame); arm.position.set(Math.cos(a) * 0.15, 0.07, Math.sin(a) * 0.15); arm.rotation.y = -a; g.add(arm);
    const wh = mesh(new THREE.SphereGeometry(0.03, 10, 8), M.knob); wh.position.set(Math.cos(a) * 0.29, 0.03, Math.sin(a) * 0.29); g.add(wh);
  }
  return g;
}
// szafa 19″ (42U) z przyrządami: zasilacze z pokrętłami i miernikami, kasety NIM, oscyloskop, diody
export function rack({ seed = 1, leds = [] } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = '19″ instrument rack';
  const W = 0.6, D = 0.8, H = 2.0;
  const shell = [[W, 0.04, D, 0, H - 0.02, 0], [W, 0.08, D, 0, 0.04, 0], [0.02, H, D, -W / 2 + 0.01, H / 2, 0], [0.02, H, D, W / 2 - 0.01, H / 2, 0], [W, H, 0.02, 0, H / 2, -D / 2 + 0.01]];
  for (const [w, h, d, x, y, z] of shell) { const m = mesh(new THREE.BoxGeometry(w, h, d), M.rack); m.position.set(x, y, z); g.add(m); }
  let s = seed * 7919 + 17; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  let y = 0.12; const U = 0.0445;
  while (y < H - 0.15) {
    const u = [2, 3, 4, 6][Math.floor(rnd() * 4)], hh = u * U - 0.002; if (y + hh > H - 0.08) break;
    const dark = rnd() < 0.5, p = mesh(new THREE.BoxGeometry(W - 0.05, hh, 0.006), dark ? M.panelDark : M.panel); p.position.set(0, y + hh / 2, D / 2 - 0.03); g.add(p);
    const body = mesh(new THREE.BoxGeometry(W - 0.07, hh - 0.004, D * 0.7), M.rack, false); body.position.set(0, y + hh / 2, D / 2 - 0.03 - D * 0.35); g.add(body);
    const nk = Math.floor(rnd() * 6) + 1;
    for (let i = 0; i < nk; i++) { const k = mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.018, 16).rotateX(Math.PI / 2), M.knob); k.position.set(-W / 2 + 0.08 + i * 0.07, y + hh * 0.4, D / 2 - 0.02); g.add(k); }
    for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 4), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: [0x33ff55, 0xff3322, 0xffaa22, 0x33ff55][Math.floor(rnd() * 4)], emissiveIntensity: 2 })); l.position.set(W / 2 - 0.06 - i * 0.025, y + hh * 0.75, D / 2 - 0.025); g.add(l); leds.push(l); }
    if (u >= 4 && rnd() < 0.5) { const disp = mesh(new THREE.PlaneGeometry(0.14, hh * 0.55), new THREE.MeshStandardMaterial({ color: 0x050805, emissive: 0x2a8a3a, emissiveIntensity: 0.6, roughness: 0.2 }), false); disp.position.set(0.05, y + hh / 2, D / 2 - 0.026); g.add(disp); }
    y += hh + 0.004;
  }
  g.userData.leds = leds;
  return g;
}
export function cabinet({ w = 0.9, h = 1.9, d = 0.45 } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = 'steel cabinet';
  const b = mesh(new THREE.BoxGeometry(w, h, d), M.door); b.position.y = h / 2; g.add(b);
  const seam = mesh(new THREE.BoxGeometry(0.004, h - 0.06, 0.004), M.deskFrame, false); seam.position.set(0, h / 2, d / 2 + 0.001); g.add(seam);
  for (const sx of [-1, 1]) { const hd = mesh(new THREE.BoxGeometry(0.015, 0.14, 0.02), M.steel); hd.position.set(sx * 0.04, h * 0.52, d / 2 + 0.01); g.add(hd); }
  return g;
}
// znak ostrzegawczy promieniowania: żółty trójkąt z czarnym obrzeżem i koniczynką
export function radiationSign(size = 0.3) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#111'; x.beginPath(); x.moveTo(128, 8); x.lineTo(250, 236); x.lineTo(6, 236); x.closePath(); x.fill();
  x.fillStyle = '#f2cf1c'; x.beginPath(); x.moveTo(128, 30); x.lineTo(230, 224); x.lineTo(26, 224); x.closePath(); x.fill();
  x.fillStyle = '#111'; const cx = 128, cy = 160;
  x.beginPath(); x.arc(cx, cy, 11, 0, Math.PI * 2); x.fill();
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 3; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, 52, a - Math.PI / 6, a + Math.PI / 6); x.closePath(); x.fill(); }
  x.fillStyle = '#f2cf1c'; x.beginPath(); x.arc(cx, cy, 18, 0, Math.PI * 2); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(cx, cy, 11, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.5, roughness: 0.5 }), false);
}
