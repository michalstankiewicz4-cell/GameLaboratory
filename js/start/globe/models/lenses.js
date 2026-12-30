// Planeta — laboratorium filtrów (js/start/globe/models/lenses.js): obiektyw i trzy barwne filtry w oprawkach, które nachodzą na siebie. Wymyślone.
import { THREE, kit } from './parts.js';
import { ground, TOP } from './ground.js';

export async function build({ R }) {
  const G = new THREE.Group(), k = kit(), y = TOP + 0.5, black = '#24262b'; G.add(ground('dark', R));
  // obiektyw na szynie
  k.box(1.3, 0.05, 0.16, '#8b9198', [0.05, TOP + 0.06, 0]).box(1.3, 0.02, 0.24, '#5b6067', [0.05, TOP + 0.025, 0]).cyl(0.05, 0.05, 0.28, '#8b9198', [-0.42, TOP + 0.2, 0]);
  const tube = (r, l, x, c, n = 48) => k.cyl(r, r, l, c, [x, y, 0], [0, 0, Math.PI / 2], n); tube(0.24, 0.16, -0.62, black); tube(0.27, 0.12, -0.49, '#33363c'); tube(0.25, 0.14, -0.37, black); tube(0.29, 0.1, -0.26, '#3b3e45'); tube(0.292, 0.012, -0.32, '#d8a23a');
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; k.box(0.1, 0.012, 0.014, '#17181b', [-0.49, y + Math.cos(a) * 0.272, Math.sin(a) * 0.272], [a, 0, 0]); }
  G.add(k.mesh({ roughness: 0.5, metalness: 0.2 }));
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.42, 40, 20, 0, Math.PI * 2, 0, 0.66), new THREE.MeshPhysicalMaterial({ color: '#4d6fb8', roughness: 0.03, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6 })); glass.rotation.z = -Math.PI / 2; glass.position.set(-0.55, y, 0); G.add(glass);
  const rims = kit(), filters = [['#e2412f', 0.06, 0.12], ['#36b24a', 0.32, 0], ['#2f63e0', 0.58, -0.12]].map(([c, x, z]) => {
    rims.add(new THREE.TorusGeometry(0.27, 0.022, 12, 60), '#d8d9dc', [x, y, z], [0, Math.PI / 2, 0]).cyl(0.014, 0.014, y - 0.27 - TOP - 0.06, '#d8d9dc', [x, (y - 0.27 + TOP + 0.06) / 2, z]).cyl(0.05, 0.05, 0.03, '#5b6067', [x, TOP + 0.09, z]);
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.265, 60), new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: 0.62, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); m.rotation.y = Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 6; G.add(m); return m;
  });
  G.add(rims.mesh({ roughness: 0.3, metalness: 0.5 })); void filters; return { group: G, height: y + 0.3 };
}
