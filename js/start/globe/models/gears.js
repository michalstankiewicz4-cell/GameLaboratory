// Planeta — laboratorium mechaniki (js/start/globe/models/gears.js): przekładnia z trzech kół, zęby z zarysem ewolwentowym laboratorium (MechKit), z korbą.
import { THREE, kit } from './parts.js';
import { ground, TOP } from './ground.js';
import { involuteOutline } from '../../../models/mech/teeth.js';

export async function build({ R }) {
  const G = new THREE.Group(), y = TOP, m = 0.032; G.add(ground('wood', R));
  const wheel = (z, tone, hub, w) => {
    const s = new THREE.Shape(involuteOutline(z, m).pts), r = z * m / 2, k = kit();
    const hole = (x, q, a) => { const p = new THREE.Path(); p.absarc(x, q, a, 0, Math.PI * 2, true); s.holes.push(p); }; hole(0, 0, 0.03); if (z > 14) for (let i = 0; i < 5; i++) hole(Math.cos(i * 1.2566) * r * 0.58, Math.sin(i * 1.2566) * r * 0.58, r * 0.2);
    k.add(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 14 }).translate(0, 0, -w / 2), tone); k.cyl(0.062, 0.062, w + 0.05, hub, [0, 0, 0], [Math.PI / 2, 0, 0], 28); k.box(0.012, 0.02, w + 0.052, '#33363a', [0, 0.034, 0]);
    const g = new THREE.Group(), o = k.mesh({ roughness: 0.38, metalness: 0.55 }); g.add(o); return [g, r];
  };
  const [a, ra] = wheel(24, '#c79a4a', '#8d6a2c', 0.1), [b, rb] = wheel(12, '#9aa3ab', '#6c747b', 0.14), [c, rc] = wheel(17, '#b86a44', '#7c4228', 0.1), Y = y + 0.52;
  a.position.set(-0.3, Y, 0); b.position.set(-0.3 + (ra + rb) * Math.cos(0.35), Y + (ra + rb) * Math.sin(0.35), 0); c.position.set(b.position.x + (rb + rc) * Math.cos(-0.75), b.position.y + (rb + rc) * Math.sin(-0.75), 0); G.add(a, b, c);
  // stojak: płyta z łożyskami, korba na dużym kole
  const k = kit(), iron = '#3d4650'; k.box(1.3, 0.05, 0.42, iron, [0.05, y + 0.025, -0.02]).box(1.24, 0.98, 0.04, '#4d5963', [0.05, y + 0.52, -0.17]);
  for (const g of [a, b, c]) k.cyl(0.028, 0.028, 0.36, '#c9ced2', [g.position.x, g.position.y, -0.02], [Math.PI / 2, 0, 0], 20).cyl(0.075, 0.075, 0.05, iron, [g.position.x, g.position.y, -0.13], [Math.PI / 2, 0, 0], 28);
  for (const [u, v] of [[-0.5, 0.94], [0.6, 0.94], [-0.5, 0.1], [0.6, 0.1]]) k.cyl(0.02, 0.02, 0.014, '#c9ced2', [u, y + v, -0.145], [Math.PI / 2, 0, 0], 6);
  G.add(k.mesh({ roughness: 0.5, metalness: 0.35 }));
  const h = kit(); h.box(0.04, 0.3, 0.022, '#c9ced2', [0, 0.13, 0.15]).cyl(0.026, 0.03, 0.15, '#b03a26', [0, 0.26, 0.235], [Math.PI / 2, 0, 0], 20); a.add(h.mesh({ roughness: 0.4 }));
  const za = 24, zb = 12, zc = 17, half = Math.PI, f1 = 0.35, f2 = -0.75; let t = 0;
  // ustawienie zębów w zazębieniu, potem obrót w przełożeniu
  const step = (dt) => { t += dt * 0.55; a.rotation.z = t; b.rotation.z = -t * za / zb + f1 * (1 + za / zb) + half + Math.PI / zb; const wb = b.rotation.z; c.rotation.z = -(wb - f2) * zb / zc + f2 + half + Math.PI / zc; };
  step(0); return { group: G, height: y + 1.05, step };
}
