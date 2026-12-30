// Planeta — laboratorium sztuki (js/start/globe/models/easel.js): sztaluga z krajobrazem malowanym grubymi pociągnięciami, paleta i lupa. Obraz wymyślony, liczony tutaj.
import { THREE, kit, rnd } from './parts.js';
import { ground, TOP } from './ground.js';

function picture() {
  const W = 512, H = 400, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H; x.fillStyle = '#7fa9c4'; x.fillRect(0, 0, W, H); const hill = (u, q) => H * (0.5 + 0.14 * q + 0.07 * Math.sin(u * 5 + q * 4) + 0.03 * Math.sin(u * 13 + q));
  const tone = (u, v, i) => { const px = u * W, y = v * H, s = Math.hypot(u - 0.7, (v - 0.24) * 0.8); if (y > hill(u, 1.9)) return ['#c9912e', '#e0b44a', '#a8702a', '#d8a53c'][i % 4]; if (y > hill(u, 0.9)) return ['#4d7a3a', '#6b9a45', '#3c6440', '#86ad52'][i % 4]; if (y > hill(u, 0)) return ['#5b6f9a', '#6d86ad', '#4b5c86', '#8297b8'][i % 4]; if (s < 0.075) return ['#fff0b0', '#ffe07a'][i % 2]; if (s < 0.17) return ['#f7c579', '#f2a968', '#f6d79a'][i % 3]; return ['#6fa3c6', '#94bcd4', '#b8d2dc', '#e9c9a0'][(i + Math.floor(px / 90)) % 4]; };
  for (let i = 0; i < 5200; i++) { const u = rnd(i, 1), v = rnd(i, 2), l = 9 + 15 * rnd(i, 3), a = v > 0.55 ? 0.15 * Math.sin(u * 9) + (v > 0.8 ? 1.2 : 0) : Math.atan2(v - 0.24, u - 0.7) + 1.57; x.strokeStyle = tone(u, v, Math.floor(rnd(i, 4) * 12)); x.lineWidth = 3 + 5 * rnd(i, 5); x.lineCap = 'round'; x.globalAlpha = 0.85; x.beginPath(); x.moveTo(u * W - Math.cos(a) * l, v * H - Math.sin(a) * l); x.lineTo(u * W + Math.cos(a) * l, v * H + Math.sin(a) * l); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export async function build({ R }) {
  const G = new THREE.Group(), k = kit(), y = TOP, wood = '#a9764a', E = new THREE.Group(), map = picture(); G.add(ground('wood', R));
  for (const s of [-1, 1]) k.box(0.045, 1.42, 0.035, wood, [s * 0.24, y + 0.69, 0.03], [-0.16, 0, s * 0.1]); k.box(0.045, 1.2, 0.035, wood, [0, y + 0.57, -0.3], [0.3, 0, 0]).box(0.86, 0.04, 0.09, wood, [0, y + 0.44, 0.12], [-0.16, 0, 0]).box(0.4, 0.035, 0.03, wood, [0, y + 1.12, -0.02], [-0.16, 0, 0]);
  const C = kit(); C.box(0.92, 0.72, 0.035, '#efe6d2', [0, 0, 0]); E.add(C.mesh()); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: 0.6 })); m.position.z = 0.0185; m.receiveShadow = true; E.add(m); E.position.set(0, y + 0.82, 0.09); E.rotation.x = -0.16; G.add(E);
  // paleta z farbami i lupa
  k.add(new THREE.CylinderGeometry(0.2, 0.2, 0.014, 40), '#c08a55', [0.5, y + 0.03, 0.5], [0.05, 0, 0], [1.25, 1, 0.85]); ['#c9362c', '#f2c12e', '#2f63c9', '#f4efe2', '#3c8a45', '#6b3a22'].forEach((c, i) => k.ball(0.034, c, [0.5 + Math.cos(i * 0.95 + 0.4) * 0.16, y + 0.045, 0.5 + Math.sin(i * 0.95 + 0.4) * 0.1], [1, 0.45, 1], 12)); k.cyl(0.008, 0.008, 0.42, '#b5522f', [0.5, y + 0.06, 0.5], [0, 0.5, Math.PI / 2 - 0.06], 8).cone(0.012, 0.05, '#2f63c9', [0.305, y + 0.05, 0.61], [0, 0.5, Math.PI / 2], 8);
  k.add(new THREE.TorusGeometry(0.12, 0.016, 10, 40), '#c99f4e', [-0.5, y + 0.05, 0.48], [Math.PI / 2, 0, 0]).cyl(0.017, 0.022, 0.24, '#3a2a20', [-0.32, y + 0.05, 0.6], [0, -0.58, Math.PI / 2], 14); const lens = new THREE.Mesh(new THREE.SphereGeometry(0.115, 30, 12).scale(1, 0.14, 1), new THREE.MeshPhysicalMaterial({ color: '#dff1f6', transparent: true, opacity: 0.4, roughness: 0.02, clearcoat: 1 })); lens.position.set(-0.5, y + 0.05, 0.48); G.add(lens);
  G.add(k.mesh({ roughness: 0.75 })); return { group: G, height: y + 1.4 };
}
