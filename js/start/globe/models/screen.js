// Planeta — laboratoria UI gry i opcji grafiki (js/start/globe/models/screen.js): monitor z obrazem gry i pad. Obraz wymyślony, rysowany na płótnie.
//   kind: 'hud' — paski, minimapa, celownik i dialog · 'options' — ta sama scena w pikselach i gładka, obok suwaki
import { THREE, kit } from './parts.js';
import { ground, TOP } from './ground.js';

const W = 640, H = 384;
function view(x, w, h) {   // krajobraz gry
  const g = x.createLinearGradient(0, 0, 0, h * 0.6); g.addColorStop(0, '#2c4f86'); g.addColorStop(1, '#f3b27a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#ffe3a0'; x.beginPath(); x.arc(w * 0.68, h * 0.44, h * 0.08, 0, 7); x.fill();
  [['#5d5f8c', 0.5, 0.12, 4], ['#3c4a6b', 0.6, 0.08, 7], ['#26394a', 0.74, 0.05, 11]].forEach(([c, y, a, f], i) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let u = 0; u <= 1.001; u += 0.01) x.lineTo(u * w, h * (y - a * Math.abs(Math.sin(u * f + i * 2)) - 0.02 * Math.sin(u * 40))); x.lineTo(w, h); x.fill(); });
  x.fillStyle = '#16242e'; for (let i = 0; i < 12; i++) { const u = w * (0.03 + i * 0.085), s = h * (0.13 + 0.06 * Math.sin(i * 5)); x.beginPath(); x.moveTo(u, h * 0.8); x.lineTo(u + s * 0.22, h * 0.8 - s); x.lineTo(u + s * 0.44, h * 0.8); x.fill(); }
}
const box = (x, a, b, w, h, c, r = 8) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
const DRAW = {
  hud(x) {
    view(x, W, H); box(x, 18, 18, 210, 58, 'rgba(12,20,34,.72)'); for (const [y, v, c] of [[30, 0.78, '#e8553f'], [51, 0.55, '#4db6f2']]) { box(x, 62, y, 150, 12, 'rgba(255,255,255,.18)', 6); box(x, 62, y, 150 * v, 12, c, 6); } x.fillStyle = '#f47d50'; x.beginPath(); x.arc(40, 47, 15, 0, 7); x.fill();
    x.fillStyle = 'rgba(12,20,34,.72)'; x.beginPath(); x.arc(W - 72, 74, 54, 0, 7); x.fill(); x.strokeStyle = '#7ee0c0'; x.lineWidth = 3; x.beginPath(); x.arc(W - 72, 74, 52, 0, 7); x.stroke(); x.fillStyle = '#7ee0c0'; for (const [a, b] of [[-20, -8], [14, 20], [24, -22]]) x.fillRect(W - 72 + a, 74 + b, 7, 7); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(W - 72, 64); x.lineTo(W - 65, 82); x.lineTo(W - 79, 82); x.fill();
    x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.beginPath(); x.arc(W / 2, H * 0.46, 18, 0, 7); for (const a of [0, 1, 2, 3]) { x.moveTo(W / 2 + Math.cos(a * 1.571) * 12, H * 0.46 + Math.sin(a * 1.571) * 12); x.lineTo(W / 2 + Math.cos(a * 1.571) * 28, H * 0.46 + Math.sin(a * 1.571) * 28); } x.stroke();
    box(x, 110, H - 98, 420, 78, 'rgba(12,20,34,.82)', 14); box(x, 124, H - 84, 50, 50, '#f2c08a', 10); x.fillStyle = '#5a3a2a'; x.fillRect(124, H - 84, 50, 14); x.fillRect(136, H - 58, 6, 7); x.fillRect(156, H - 58, 6, 7); for (const [y, w] of [[-80, 300], [-60, 330], [-40, 200]]) box(x, 192, H + y, w * 0.93, 9, y === -80 ? '#f47d50' : 'rgba(255,255,255,.75)', 4);
  },
  options(x) {
    view(x, W, H); const s = document.createElement('canvas'); s.width = 40; s.height = 24; s.getContext('2d').drawImage(x.canvas, 0, 0, 40, 24); x.imageSmoothingEnabled = false; x.drawImage(s, 0, 0, 20, 24, 0, 0, W / 2, H); x.fillStyle = '#fff'; x.fillRect(W / 2 - 2, 0, 4, H); x.beginPath(); x.arc(W / 2, H / 2, 17, 0, 7); x.fill(); x.fillStyle = '#273247'; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(W / 2 + d * 11, H / 2); x.lineTo(W / 2 + d * 4, H / 2 - 6); x.lineTo(W / 2 + d * 4, H / 2 + 6); x.fill(); }
    box(x, W - 232, 34, 206, H - 68, 'rgba(255,249,242,.94)', 16); [0.85, 0.4, 0.65, 1, 0.25].forEach((v, i) => { const y = 66 + i * 54; box(x, W - 212, y, 80, 9, '#8b93a5', 4); box(x, W - 212, y + 19, 166, 8, '#e3dbd0', 4); box(x, W - 212, y + 19, 166 * v, 8, '#f47d50', 4); x.fillStyle = '#fff'; x.strokeStyle = '#f47d50'; x.lineWidth = 3; x.beginPath(); x.arc(W - 212 + 166 * v, y + 23, 9, 0, 7); x.fill(); x.stroke(); });
  },
};
export async function build({ R, kind = 'hud' }) {
  const G = new THREE.Group(), k = kit(), y = TOP, c = document.createElement('canvas'), S = new THREE.Group(); c.width = W; c.height = H; DRAW[kind](c.getContext('2d')); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; G.add(ground('wood', R));
  const b = kit(); b.box(1.44, 0.89, 0.06, '#23262e', [0, 0, 0]).box(0.5, 0.4, 0.05, '#31353f', [0, -0.06, -0.05]); S.add(b.mesh({ roughness: 0.5 })); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.37, 0.82), new THREE.MeshBasicMaterial({ map })); m.position.z = 0.0315; S.add(m); S.position.set(0, y + 0.74, -0.12); S.rotation.x = -0.06; G.add(S); k.box(0.12, 0.3, 0.05, '#31353f', [0, y + 0.16, -0.18]).box(0.52, 0.025, 0.3, '#31353f', [0, y + 0.0125, -0.14]);
  // pad
  const P = new THREE.Group(), q = kit(), w = kind === 'hud' ? '#f4f1ea' : '#4a5060'; q.box(0.34, 0.06, 0.17, w, [0, 0.05, 0]); for (const s of [-1, 1]) q.ball(0.1, w, [s * 0.17, 0.045, 0.03], [1, 0.5, 1.1], 18).cyl(0.03, 0.034, 0.035, '#23262e', [s * 0.075, 0.09, 0.05], undefined, 18); q.box(0.07, 0.014, 0.022, '#23262e', [-0.17, 0.1, -0.01]).box(0.022, 0.014, 0.07, '#23262e', [-0.17, 0.1, -0.01]); [['#e8553f', 1, 0], ['#4bab58', -1, 0], ['#3b8fd9', 0, 1], ['#f2b632', 0, -1]].forEach(([t, u, v]) => q.cyl(0.014, 0.014, 0.02, t, [0.17 + u * 0.03, 0.1, -0.01 + v * 0.03], undefined, 14)); P.add(q.mesh({ roughness: 0.45 })); P.position.set(0.1, y, 0.52); P.rotation.y = 0.35; G.add(P);
  G.add(k.mesh()); return { group: G, height: y + 1.2 };
}
