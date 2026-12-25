// Kartka z rysunkiem (rekwizyt prowadzącego): papier A5 lekko wygięty, rysunek na płótnie. Początek układu — środek dolnej
// krawędzi, rysunek ku +z, góra kartki ku +y. DRAWINGS — rysunki po nazwie: { label, draw(ctx, w, h) }.
import * as THREE from '../../../vendor/three/three.module.js';
import { mulberry32 } from '../../core/rng.js';

const INK = '#26313f', RED = '#b4482c';
// kreska prowadzona ręką: łamana przez punkty, lekko falująca, dwa razy (jak poprawiany szkic)
function pen(c, seed) {
  const rnd = mulberry32(seed), j = (k) => (rnd() - 0.5) * k;
  const path = (pts, k = 3, closed = false) => { for (let n = 0; n < 2; n++) { c.beginPath(); const q = pts.map(([x, y]) => [x + j(k), y + j(k)]); if (closed) q.push(q[0]); c.moveTo(...q[0]); for (let i = 1; i < q.length - 1; i++) c.quadraticCurveTo(...q[i], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); c.lineTo(...q[q.length - 1]); c.stroke(); } };
  const oval = (x, y, rx, ry, a0 = 0, a1 = Math.PI * 2, k = 3, n = 26) => path(Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; }), k);
  return { path, oval, j };
}
// Michał, właściciel: portret w stylu rysunku technicznego zegarmistrza — wygląd wymyślony (żadnego zdjęcia nie było)
function michal(c, w, h) {
  const P = pen(c, 11), X = w / 2; c.strokeStyle = INK; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 8;
  P.oval(X, 385, 150, 188, 0.12, Math.PI - 0.12); P.path([[X - 149, 405], [X - 153, 300], [X - 140, 245]]); P.path([[X + 149, 405], [X + 153, 300], [X + 140, 245]]);   // twarz
  P.oval(X - 163, 375, 20, 38, 1.4, 5.1); P.oval(X + 163, 375, 20, 38, -1.9, 1.8);   // uszy
  for (let i = 0; i < 15; i++) { const a = -Math.PI + 0.25 + i * 0.19, r = 150; P.path([[X + r * Math.cos(a), 300 + 105 * Math.sin(a)], [X + (r + 6) * Math.cos(a) + 12, 262 + 118 * Math.sin(a)], [X + (r - 8) * Math.cos(a) + 34, 232 + 112 * Math.sin(a)]], 6); }   // włosy
  for (const s of [-1, 1]) { P.oval(X + s * 62, 360, 25, 17); c.fillStyle = INK; c.beginPath(); c.arc(X + s * 62 + 3, 361, 9, 0, 7); c.fill(); P.path([[X + s * 98, 318], [X + s * 62, 302], [X + s * 28, 314]], 4); }
  P.path([[X - 4, 372], [X - 20, 432], [X + 12, 438]]); P.path([[X - 74, 478], [X - 40, 512], [X, 522], [X + 42, 511], [X + 76, 476]]); P.path([[X - 60, 488], [X, 496], [X + 62, 486]]);   // nos i szeroki uśmiech
  P.path([[X - 58, 560], [X - 62, 625], [X - 130, 660], [X - 235, 705], [X - 262, 800]]); P.path([[X + 58, 560], [X + 62, 625], [X + 130, 660], [X + 235, 705], [X + 262, 800]]);   // szyja i bluza
  P.path([[X - 66, 622], [X, 690], [X + 66, 622]]); P.path([[X - 30, 668], [X - 36, 760]]); P.path([[X + 30, 668], [X + 34, 752]]);
  // wymiary jak na rysunku części
  c.strokeStyle = RED; c.fillStyle = RED; c.lineWidth = 4; const line = (...q) => { c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.stroke(); }, tip = (x, y, a) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x - 18 * Math.cos(a - 0.3), y - 18 * Math.sin(a - 0.3)); c.lineTo(x - 18 * Math.cos(a + 0.3), y - 18 * Math.sin(a + 0.3)); c.fill(); };
  line(X - 78, 484, X - 78, 555); line(X + 80, 484, X + 80, 555); line(X - 78, 545, X + 80, 545); tip(X - 78, 545, Math.PI); tip(X + 80, 545, 0);
  c.font = '500 27px "Space Grotesk", sans-serif'; c.textAlign = 'center'; c.fillText('uśmiech: 100 %', X + 210, 554);
  line(X + 40, 180, X + 205, 120); tip(X + 40, 180, 2.8); c.fillText('tu mieszkają', X + 225, 86); c.fillText('pomysły', X + 225, 116);
  // tabliczka
  c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(34, 34, w - 68, h - 68); c.strokeRect(34, h - 134, w - 68, 100); line(w * 0.6, h - 134, w * 0.6, h - 34); c.fillStyle = INK; c.textAlign = 'left'; c.font = '700 54px "Space Grotesk", sans-serif'; c.fillText('Michał', 60, h - 66); c.font = '500 25px "Space Grotesk", sans-serif'; c.fillText('skala 1 : 2', w * 0.6 + 20, h - 92); c.fillText('rys. Claude', w * 0.6 + 20, h - 54);
}
export const DRAWINGS = { michal: { label: 'Michał', draw: michal } };

export function sheet({ drawing = 'michal', w = 0.148, h = 0.21 } = {}) {
  const D = DRAWINGS[Object.hasOwn(DRAWINGS, drawing) ? drawing : 'michal'], g = new THREE.Group(); g.name = 'sheet of paper';
  const cv = document.createElement('canvas'); cv.width = 740; cv.height = 1050; const c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  function draw() { c.fillStyle = '#f3ecdc'; c.fillRect(0, 0, 740, 1050); const r = mulberry32(5); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(120,95,60,${r() * 0.05})`; c.fillRect(r() * 740, r() * 1050, 1 + r() * 5, 1); } c.save(); D.draw(c, 740, 1050); c.restore(); tex.needsUpdate = true; }
  // cienka zamknięta bryła (papier 0,3 mm) wygięta w łuk: przód z rysunkiem, reszta — sam papier
  const geo = new THREE.BoxGeometry(w, h, 0.0003, 12, 8, 1).translate(0, h / 2, 0), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.009 * (p.getX(i) / (w / 2)) ** 2 - 0.0045); geo.computeVertexNormals();
  const front = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), plain = new THREE.MeshStandardMaterial({ color: 0xefe6d3, roughness: 0.92 }), paper = new THREE.Mesh(geo, [plain, plain, plain, plain, front, plain]); front.name = 'drawing'; plain.name = 'paper'; paper.name = 'paper'; paper.castShadow = paper.receiveShadow = true; g.add(paper);
  draw(); return { group: g, redraw: draw, size: [w, h], dispose() { geo.dispose(); tex.dispose(); front.dispose(); plain.dispose(); } };
}
