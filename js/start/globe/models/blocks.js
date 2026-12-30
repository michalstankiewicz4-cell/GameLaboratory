// Planeta — laboratorium bloków (js/start/globe/models/blocks.js): kula z bloków z wygryzioną dziurą, w której widać warstwy i jądro. Wymyślona, na wzór BlockKit.
import { THREE, rnd } from './parts.js';
import { ground, TOP } from './ground.js';

const N = 9, S = 0.068, BITE = [5.2, 6.4, 6.6], HOLE = 6.6;   // promień kuli w blokach, bok bloku, środek i promień ugryzienia
export async function build({ R }) {
  const G = new THREE.Group(), B = new THREE.Group(), y = TOP + N * S + 0.1, solid = (x, h, z) => Math.hypot(x, h, z) < N - 0.3 && Math.hypot(x - BITE[0], h - BITE[1], z - BITE[2]) > HOLE, list = [], glow = []; G.add(ground('night', R));
  for (let x = -N; x <= N; x++) for (let h = -N; h <= N; h++) for (let z = -N; z <= N; z++) {
    if (!solid(x, h, z)) continue; if (solid(x + 1, h, z) && solid(x - 1, h, z) && solid(x, h + 1, z) && solid(x, h - 1, z) && solid(x, h, z + 1) && solid(x, h, z - 1)) continue;
    const d = Math.hypot(x, h, z), i = x * 361 + h * 19 + z, n = rnd(i, 1), lake = Math.hypot(x + 4, h - 6.5, z - 5) < 3.4;
    if (d < 3.6) glow.push([x, h, z, n]); else list.push([x, h, z, d > N - 1.4 ? (lake ? '#2f8fe0' : n > 0.8 ? '#8fb85a' : n > 0.5 ? '#6f9a45' : '#5f8a3c') : d > N - 3.2 ? (n > 0.6 ? '#9a6b42' : '#84572f') : n > 0.9 ? '#e0b04a' : n > 0.82 ? '#7fd0e8' : n > 0.5 ? '#7d8087' : '#686b72']);
  }
  const box = new THREE.BoxGeometry(S * 0.97, S * 0.97, S * 0.97), M = new THREE.Matrix4(), c = new THREE.Color(), rock = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: 0.8 }), list.length), core = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial(), Math.max(1, glow.length));
  list.forEach(([x, h, z, t], i) => { rock.setMatrixAt(i, M.makeTranslation(x * S, h * S, z * S)); rock.setColorAt(i, c.set(t).multiplyScalar(0.88 + 0.24 * rnd(i, 3))); }); glow.forEach(([x, h, z], i) => core.setMatrixAt(i, M.makeTranslation(x * S, h * S, z * S)));
  rock.castShadow = rock.receiveShadow = true; rock.frustumCulled = core.frustumCulled = false; B.add(rock, core); B.position.y = y; B.rotation.y = -0.25; G.add(B);
  // wygryzione bloki krążą obok
  const F = 16, bits = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: 0.8 }), F), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), K = new THREE.Vector3(); bits.castShadow = true; bits.frustumCulled = false; for (let i = 0; i < F; i++) bits.setColorAt(i, c.set(['#6f9a45', '#9a6b42', '#7d8087', '#e0b04a'][i % 4])); G.add(bits); let t = 1;
  const step = (dt) => { t += dt; glow.forEach((g, i) => core.setColorAt(i, c.set('#ff5a1a').lerp(new THREE.Color('#ffd45a'), 0.5 + 0.5 * Math.sin(t * 1.6 + g[3] * 9)))); if (core.instanceColor) core.instanceColor.needsUpdate = true; for (let i = 0; i < F; i++) { const a = i / F * 6.283 + t * 0.12, r = 0.74 + 0.1 * rnd(i, 5); P.set(Math.cos(a) * r, y + 0.14 * Math.sin(i * 2.3 + t * 0.5), Math.sin(a) * r); bits.setMatrixAt(i, M.compose(P, Q.setFromEuler(E.set(t * 0.6 + i, t * 0.4 + i * 2, 0)), K.setScalar(0.5 + 0.35 * rnd(i, 6)))); } bits.instanceMatrix.needsUpdate = true; };
  step(0); return { group: G, height: y + N * S, step };
}
