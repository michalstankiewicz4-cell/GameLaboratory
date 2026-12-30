// Planeta — „Materiał z klocków” (js/start/globe/models/layers.js): ten sam kafelek rozłożony na warstwy — barwa, wzór, nierówności, połysk, światło. Wymyślony.
import { THREE, kit } from './parts.js';
import { ground, TOP } from './ground.js';

export async function build({ R }) {
  const G = new THREE.Group(), y = TOP, s = 0.86, tile = [], brick = (j, i) => ((j * 7 + i * 3) % 5) / 5; G.add(ground('wood', R)); const plate = (f, o) => { const k = kit(); f(k); const m = k.mesh(o), g = new THREE.Group(); g.add(m); G.add(g); tile.push(g); return m; };
  const bricks = (k, h, tone, gap = 0.018) => { for (let j = 0; j < 5; j++) for (let i = -1; i < 3; i++) { const w = s / 2.5, a = Math.max(-s / 2, -s / 2 + (i + (j % 2) / 2) * w + gap / 2), b = Math.min(s / 2, -s / 2 + (i + 1 + (j % 2) / 2) * w - gap / 2); if (b - a < 0.03) continue; k.box(b - a, h, s / 5 - gap, tone(j, i), [(a + b) / 2, h / 2, -s / 2 + (j + 0.5) * s / 5]); } };
  plate((k) => k.box(s, 0.035, s, '#b5543a', [0, 0.0175, 0]));
  plate((k) => { k.box(s, 0.02, s, '#d9d0c0', [0, 0.01, 0]); bricks(k, 0.024, (j, i) => ['#a8452f', '#b9573c', '#c26a48', '#9c3f2b', '#b04e36'][Math.floor(brick(j, i) * 5)]); });
  plate((k) => { k.box(s, 0.02, s, '#7f7fe0', [0, 0.01, 0]); bricks(k, 0.06, (j, i) => (brick(j, i) > 0.5 ? '#9a8ff0' : '#8a86ea')); });
  plate((k) => k.box(s, 0.02, s, '#dff0ff', [0, 0.01, 0]), { transparent: true, opacity: 0.42, roughness: 0.05 });
  { const g = new THREE.Group(), k = kit(); k.box(s, 0.02, s, '#c9c0b0', [0, 0.01, 0]); bricks(k, 0.07, (j, i) => ['#a8452f', '#b9573c', '#c26a48', '#9c3f2b', '#b04e36'][Math.floor(brick(j, i) * 5)]); g.add(k.mesh({ roughness: 0.45 })); G.add(g); tile.push(g); }
  let t = 1; const step = (dt) => { t += dt; const o = 0.5 + 0.5 * Math.sin(t * 0.7), e = o * o * (3 - 2 * o); tile.forEach((g, i) => { g.position.set(0, y + 0.02 + i * (0.075 + 0.175 * e), 0); g.rotation.y = 0.5 + 0.03 * i * e; }); }; step(0); return { group: G, height: y + 1.1, step };
}
