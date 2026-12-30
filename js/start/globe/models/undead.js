// Planeta — laboratoria zombie (js/start/globe/models/undead.js): postacie z klocków jak ich pixel art. Wymyślone.
//   kind: 'morgue' — stół w kostnicy, a na nim głowa · 'walkers' — trójka w marszu · 'generator' — losowane głowy, ręce i ubrania
import { THREE, kit, rnd } from './parts.js';
import { ground, TOP } from './ground.js';

const SKIN = ['#7fa05a', '#8fae7a', '#6d9078', '#a3a76a'], SHIRT = ['#5b3f6b', '#8a3b34', '#3c5a7a', '#6b5a35'], HAIR = ['#2b2320', '#4a3626', '#59606a', '#6b2f22'];
function head(k, [x, y, z], s, i, turn = 0) {
  const c = Math.cos(turn), q = Math.sin(turn), b = (w, h, d, tone, u, v, t) => k.box(w * s, h * s, d * s, tone, [x + (u * c + t * q) * s, y + v * s, z + (-u * q + t * c) * s], [0, turn, 0]), skin = SKIN[i % 4];
  b(0.5, 0.5, 0.46, skin, 0, 0, 0); b(0.52, 0.12, 0.48, HAIR[i % 4], 0, 0.24, -0.01); b(0.52, 0.26, 0.1, HAIR[i % 4], 0, 0.12, -0.2); for (let n = 0; n < 3; n++) b(0.1, 0.09, 0.05, HAIR[i % 4], -0.18 + n * 0.17, 0.16 - 0.03 * (n % 2), 0.235);
  b(0.13, 0.12, 0.02, '#1d211b', -0.12, 0.03, 0.235); b(0.13, 0.12, 0.02, '#1d211b', 0.13, 0.03, 0.235); b(0.06, 0.06, 0.02, i % 2 ? '#ffd24a' : '#ff6a4a', -0.11, 0.025, 0.246); b(0.05, 0.05, 0.02, i % 2 ? '#ffd24a' : '#ff6a4a', 0.14, 0.035, 0.246); b(0.06, 0.07, 0.03, '#5d7a45', 0.0, -0.07, 0.235);
  b(0.3, 0.1, 0.02, '#3a1d1d', 0, -0.165, 0.235); for (let n = 0; n < 4; n++) b(0.045, 0.045, 0.03, '#efe6c4', -0.105 + n * 0.07, n % 2 ? -0.14 : -0.19, 0.24); b(0.12, 0.1, 0.02, '#a8483c', 0.18, 0.13, 0.228); b(0.05, 0.03, 0.03, '#d8cdb0', 0.19, 0.13, 0.236);
}
function body(k, i) {   // tułów w układzie postaci: stopy na 0, przód +z, wysokość ok. 1
  const skin = SKIN[i % 4], s = SHIRT[i % 4]; k.box(0.26, 0.3, 0.15, s, [0, 0.54, 0]).box(0.1, 0.07, 0.01, skin, [0.05, 0.48, 0.076]).box(0.04, 0.09, 0.01, '#8d2f28', [-0.06, 0.57, 0.077]).box(0.27, 0.06, 0.16, '#3a3f4a', [0, 0.38, 0]); head(k, [0, 0.83, 0.02], 0.58, i);
}
export async function build({ R, kind = 'walkers' }) {
  const G = new THREE.Group(), y = TOP, k = kit(); G.add(ground(kind === 'morgue' ? 'stone' : kind === 'walkers' ? 'dark' : 'litter', R)); let t = 1;
  if (kind === 'morgue') {
    k.box(1.15, 0.06, 0.56, '#c2cace', [0, y + 0.5, 0]).box(1.19, 0.05, 0.03, '#d9dfe2', [0, y + 0.54, 0.29]).box(1.19, 0.05, 0.03, '#d9dfe2', [0, y + 0.54, -0.29]).box(0.03, 0.05, 0.6, '#d9dfe2', [0.585, y + 0.54, 0]).box(0.03, 0.05, 0.6, '#d9dfe2', [-0.585, y + 0.54, 0]).box(0.3, 0.47, 0.3, '#9aa4aa', [0, y + 0.235, 0]).box(0.6, 0.03, 0.42, '#8a9499', [0, y + 0.015, 0]);
    head(k, [-0.16, y + 0.75, 0.02], 0.88, 0, 0.3); k.cyl(0.07, 0.06, 0.05, '#a8483c', [-0.16, y + 0.54, 0.02]).box(0.2, 0.02, 0.14, '#e9e3d2', [0.4, y + 0.54, 0.1], [0, 0.3, 0]); for (let i = 0; i < 3; i++) k.box(0.16, 0.008, 0.014, '#6d767c', [0.38, y + 0.556, 0.06 + i * 0.045], [0, 0.3, 0]);
    k.cyl(0.018, 0.018, 1.1, '#8a9499', [0.52, y + 0.55, -0.42]).box(0.6, 0.025, 0.025, '#8a9499', [0.24, y + 1.1, -0.34], [0, -0.3, 0]).cone(0.17, 0.13, '#3f7f6a', [-0.03, y + 1.06, -0.24], undefined, 28); G.add(k.mesh({ roughness: 0.6 })); const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff2c0' })); l.position.set(-0.03, y + 0.99, -0.24); G.add(l); return { group: G, height: y + 1.15 };
  }
  if (kind === 'walkers') {
    const men = [[-0.42, 0.1, 0], [0.12, 0.34, 1], [0.36, -0.26, 2], [-0.12, -0.4, 3]].map(([x, z, i]) => {
      const g = new THREE.Group(), b = kit(), limbs = []; body(b, i); g.add(b.mesh()); for (const s of [-1, 1]) for (const arm of [true, false]) { const q = kit(), l = new THREE.Group(); if (arm) q.box(0.075, 0.24, 0.08, SHIRT[i], [0, -0.11, 0]).box(0.07, 0.1, 0.075, SKIN[i], [0, -0.27, 0]); else q.box(0.105, 0.3, 0.12, '#3a3f4a', [0, -0.15, 0]).box(0.11, 0.06, 0.17, '#23201d', [0, -0.33, 0.02]); l.add(q.mesh()); l.position.set(s * (arm ? 0.168 : 0.068), arm ? 0.66 : 0.36, 0); g.add(l); limbs.push([l, s, arm]); }
      g.position.set(x, y, z); g.rotation.y = 0.35; g.scale.setScalar(0.92); G.add(g); return [g, limbs, i];
    });
    const step = (dt) => { t += dt; for (const [g, limbs, i] of men) { const w = t * 2.6 + i * 1.7; for (const [l, s, arm] of limbs) l.rotation.x = arm ? -1.25 + 0.15 * Math.sin(w * 0.7 + s) : 0.42 * s * Math.sin(w); g.position.y = y + 0.012 * Math.abs(Math.sin(w)); g.rotation.z = 0.06 * Math.sin(w); } }; step(0); return { group: G, height: y + 1.0, step };
  }
  // generator: trzy walce z głowami, tułowiami i nogami obracają się i zatrzymują na losowym zestawie
  k.box(0.8, 0.1, 0.56, '#4c5470', [0, y + 0.05, 0]).box(0.09, 1.1, 0.5, '#5d6788', [-0.4, y + 0.62, 0]).box(0.09, 1.1, 0.5, '#5d6788', [0.4, y + 0.62, 0]).box(0.9, 0.1, 0.56, '#4c5470', [0, y + 1.2, 0]).cyl(0.022, 0.022, 0.26, '#c9ced2', [0.54, y + 0.74, 0], [0, 0, -0.3]).ball(0.055, '#e2503a', [0.58, y + 0.88, 0]).box(0.09, 0.07, 0.07, '#c9ced2', [0.48, y + 0.61, 0]); for (let i = 0; i < 7; i++) k.ball(0.022, i % 2 ? '#ffd24a' : '#ff8a4a', [-0.36 + i * 0.12, y + 1.2, 0.285], 1, 12); G.add(k.mesh({ roughness: 0.5 }));
  const drums = [0, 1, 2].map((row) => { const g = new THREE.Group(), q = kit(), h = 0.34; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), at = (u, v, w) => [u * c + w * s, v, -u * s + w * c]; q.box(0.38, h - 0.012, 0.012, ['#f4ead2', '#e6dcc4', '#f4ead2', '#e6dcc4'][i], at(0, 0, 0.2), [0, a, 0]); if (row === 0) head(q, at(0, -0.01, 0.13), 0.5, i, a); else if (row === 1) { q.box(0.2, 0.3, 0.12, SHIRT[i], at(0, 0, 0.2), [0, a, 0]).box(0.07, 0.06, 0.01, SKIN[(i + 1) % 4], at(0.03, -0.04, 0.262), [0, a, 0]); for (const e of [-1, 1]) q.box(0.05, 0.22, 0.07, SKIN[(i + 1) % 4], at(e * 0.13, 0.02, 0.22), [0, a, 0]); } else for (const e of [-1, 1]) q.box(0.085, 0.24, 0.1, ['#3a3f4a', '#5a4632', '#2f4a5a', '#4a4a4a'][i], at(e * 0.055, 0.04, 0.2), [0, a, 0]).box(0.09, 0.07, 0.15, '#23201d', at(e * 0.055, -0.115, 0.22), [0, a, 0]); } g.add(q.mesh()); g.position.set(0, y + 0.97 - row * h, 0); G.add(g); return g; });
  const step = (dt) => { t += dt; const n = Math.floor(t / 5), f = t / 5 - n; drums.forEach((d, i) => { const from = Math.floor(rnd(n - 1, i) * 4), to = Math.floor(rnd(n, i) * 4) + 4 * (2 + i), e = Math.min(1, f * (1.9 - i * 0.25)), s = 1 - (1 - e) ** 3; d.rotation.y = -(from + (to - from) * s) * Math.PI / 2; }); }; step(0); return { group: G, height: y + 1.25, step };
}
