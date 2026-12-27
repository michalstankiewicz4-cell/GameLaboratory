// Model doctor — the test bench: a deliberately broken model with one mistake for every check.
// Proves each check still finds what it should.
import * as THREE from '../../../vendor/three/three.module.js';

export function testBench() {
  const root = new THREE.Group(), M = (c) => new THREE.MeshStandardMaterial({ color: c });
  const grey = M(0x8a949c), red = M(0xb04030), blue = M(0x3060a0);
  const put = (name, geo, mat, x, y, z, parent = root) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.position.set(x, y, z); parent.add(m); return m; };
  const hull = new THREE.Group(); hull.name = 'hull'; hull.userData.part = true; root.add(hull);
  put('hull box', new THREE.BoxGeometry(4, 2, 20), grey, 0, 1, 0, hull);
  const bad = new THREE.BoxGeometry(1, 1, 1); bad.attributes.position.setX(0, NaN);
  bad.boundingBox = new THREE.Box3(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5)); bad.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.87);   // so three.js itself does not complain
  put('nan box', bad, grey, 0, 2.5, 8);
  const inv = new THREE.BoxGeometry(1, 1, 1); inv.scale(-1, 1, 1);
  put('inside-out box', inv, grey, 0, 2.5, 6);
  put('zfight A', new THREE.BoxGeometry(1, 1, 1), red, 0, 2.5, 4); put('zfight B', new THREE.BoxGeometry(0.6, 1, 0.6), blue, 0.6, 2.5, 4);
  const tube = new THREE.CylinderGeometry(0.4, 0.4, 1.2, 16, 1, true);
  const ti = tube.index.array; for (let i = 0; i < ti.length; i += 3) { const k = ti[i]; ti[i] = ti[i + 1]; ti[i + 1] = k; }
  put('inward tube', tube, grey, -1.2, 2.6, 7);
  const cup = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), cp = cup.attributes.position.array.slice(18);   // a box missing its +x side
  const cupG = new THREE.BufferGeometry(); cupG.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cupG.computeVertexNormals();
  put('box with a missing side', cupG, grey, 1.4, 2.5, 7);
  // no mistake: a closed solid stretched along one axis (non-uniform scale) — its tilted faces must not count as seen from behind
  put('stretched octahedron', new THREE.OctahedronGeometry(0.5), grey, 0, 2.5, -3).scale.set(3, 1, 1);
  put('floating box', new THREE.BoxGeometry(1, 1, 1), grey, 0, 7, 2);
  // dangling: two posts with arms; the brace on z = −1 comes out of the post–arm joint (1.5, 3.95) and its lower end hangs
  // in the air (found), the one on
  // z = +1 runs from the post up to the arm (not found)
  for (const [z, ok] of [[-1, false], [1, true]]) {
    put('brace post', new THREE.CylinderGeometry(0.08, 0.08, 2, 12), grey, 1.5, 3, z);
    put('brace arm', new THREE.CylinderGeometry(0.06, 0.06, 2, 12), grey, 0.5, 3.95, z).rotation.z = Math.PI / 2;
    const b = put(ok ? 'good brace' : 'dangling brace', new THREE.CylinderGeometry(0.03, 0.03, Math.hypot(0.9, 0.8), 8), blue, 1.05, 3.55, z);
    b.rotation.z = (ok ? 1 : -1) * Math.atan2(0.9, 0.8);
  }
  put('crate under water', new THREE.BoxGeometry(1, 1, 1), grey, 0, -0.5, 0);
  put('fender through the side', new THREE.BoxGeometry(0.5, 0.5, 0.5), grey, 2.1, 1, -2);
  put('hidden box', new THREE.BoxGeometry(0.5, 0.5, 0.5), red, -1, 1, -4);
  put('speck', new THREE.BoxGeometry(0.02, 0.02, 0.02), grey, -1, 2.01, -6);
  const nv = [], N = 12;
  for (let i = 0; i < N; i++) nv.push(-1.5, 2.01, -7 + i * 0.1, 1.5, 2.01, -7 + i * 0.1 + 0.002, 1.5, 2.015, -7 + i * 0.1);
  const sl = new THREE.BufferGeometry(); sl.setAttribute('position', new THREE.Float32BufferAttribute(nv, 3)); sl.computeVertexNormals();
  put('needles', sl, new THREE.MeshStandardMaterial({ color: 0x808080, side: THREE.DoubleSide }), 0, 0, 0);
  // clash: an assembly of two separate models on the deck — a sphere of model B enters the box of model A (found)
  const clashA = new THREE.Group(), clashB = new THREE.Group(); clashA.name = 'clash model A'; clashB.name = 'clash model B'; root.add(clashA, clashB);
  put('clash box', new THREE.BoxGeometry(0.6, 0.6, 0.6), grey, -1.4, 2.3, 0.5, clashA);
  put('clash ball', new THREE.SphereGeometry(0.3, 16, 12), blue, -1.0, 2.32, 0.5, clashB);
  // see-through holders for "floating": a knob on a closed glass case on the deck (not found); a lamp on a light beam —
  // a see-through rod is not a thing that holds (found)
  const glass = new THREE.MeshStandardMaterial({ color: 0xa0c8e0, transparent: true, opacity: 0.35, depthWrite: false });
  put('glass case', new THREE.BoxGeometry(0.5, 0.5, 0.5), glass, -1.2, 2.25, 2);
  put('knob on the glass', new THREE.SphereGeometry(0.1, 12, 8), red, -1.2, 2.55, 2);
  put('light beam', new THREE.CylinderGeometry(0.01, 0.01, 1.5, 8), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.5, depthWrite: false }), -1.2, 2.75, 3.2);
  put('lamp on the beam', new THREE.BoxGeometry(0.2, 0.2, 0.2), grey, -1.2, 3.6, 3.2);
  // uvstretch: two textured discs on the deck — UVs from angle and radius (u = 8θ / 2π: even at the rim, v = r): the
  // texture converges into the centre (found); UVs projected from above (v = z, u = x): even (not found)
  const tex = new THREE.DataTexture(new Uint8Array([200, 160, 120, 255]), 1, 1); tex.needsUpdate = true;
  const disc = (polar) => {
    const NA = 24, NR = 10, R = 0.4, P = [], U = [], I = [];
    for (let r = 0; r <= NR; r++) for (let a = 0; a <= NA; a++) {
      const t = (a / NA) * Math.PI * 2, rr = (r / NR) * R; P.push(Math.cos(t) * rr, 0, -Math.sin(t) * rr);
      U.push(...(polar ? [8 * a / NA, r / NR] : [0.5 + Math.cos(t) * rr / (2 * R), 0.5 - Math.sin(t) * rr / (2 * R)]));
    }
    for (let r = 0; r < NR; r++) for (let a = 0; a < NA; a++) { const i = r * (NA + 1) + a, j = i + NA + 1; I.push(i, j, i + 1, i + 1, j, j + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    return g;
  };
  put('disc with a polar texture', disc(true), new THREE.MeshStandardMaterial({ map: tex }), -1.4, 2.005, -1.5);
  put('disc with a projected texture', disc(false), new THREE.MeshStandardMaterial({ map: tex }), 1.4, 2.005, -1.5);
  // uvsmear: a long strip with UVs 0…1 (a texture 2 m by 10 cm) — stretched ×20 one way, evenly (found)
  put('strip with a 0…1 texture', new THREE.PlaneGeometry(2, 0.1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex }), 0, 2.005, 9.2);
  const mount = new THREE.Group(); mount.name = 'gun mount'; mount.userData.part = true; mount.position.set(0, 2, -9); root.add(mount);
  put('mount base', new THREE.CylinderGeometry(0.6, 0.6, 0.4, 16), grey, 0, 0.2, 0, mount);
  const gun = new THREE.Group(); gun.position.set(0, 0.6, 0); mount.add(gun);
  put('barrel', new THREE.CylinderGeometry(0.06, 0.06, 2.5, 8).rotateX(Math.PI / 2).translate(0, 0, 1.25), grey, 0, 0, 0, gun);
  put('wall in the line of fire', new THREE.BoxGeometry(1.2, 1.4, 0.2), grey, 0, 2.7, -7.6);
  return {
    root, measured: { triangles: 999999, drawCalls: 999, materials: 4 },
    opts: { components: [clashA, clashB], mounts: [{ name: 'test gun', group: mount, train: mount, guns: [gun], arc: 90 }], waterline: true, below: (n) => n.startsWith('hull'),
      hullSide: (z) => (Math.abs(z) < 10 ? 2 : -1), deck: () => 2, budget: { triangles: 1000, drawCalls: 10, measured: { triangles: 999999, drawCalls: 999 } },
      // bodies for "body": a slab with 33 corners a side — over the limit of 64 (found), with 32 — fits (not found)
      bodies: [33, 32].map((n) => ({ name: `slab with ${n} corners a side`, pts: Array.from({ length: n }, (_, i) => [0.05, -0.05].flatMap((z) => [Math.cos(i / n * 2 * Math.PI), Math.sin(i / n * 2 * Math.PI), z])).flat() })),
      // colliders for "pierce": a sloped chute through the middle of a wall (found), two sheets overlapping at a corner
      // and a wall standing on a floor (not found)
      colliders: [{ at: [0, 1, 0], half: [0.02, 1, 1], name: 'test wall' }, { at: [0, 1.2, 0], half: [1, 0.02, 0.6], rot: [0, 0, -0.5], name: 'test chute' },
        { at: [5, 1, 0], half: [1, 1, 0.02], name: 'test sheet A' }, { at: [5.9, 1, 0.6], half: [0.02, 1, 1], name: 'test sheet B' },
        { at: [10, 0, 0], half: [2, 0.05, 2], name: 'test floor' }, { at: [10, 1.05, 0], half: [0.05, 1, 2], name: 'test wall on the floor' }] },
  };
}

// the ground (opts.ground): two blocks with their tops in one plane (found) and two blocks of different heights whose
// undersides lie on the ground in one plane (never seen — not found); a separate device and a hanging block (floating)
export function testGround() {
  const root = new THREE.Group(), M = (c) => new THREE.MeshStandardMaterial({ color: c });
  const put = (name, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.position.set(x, y, z); root.add(m); return m; };
  put('block A', new THREE.BoxGeometry(1, 0.5, 1), M(0xb04030), 0, 0.25, 0); put('block B', new THREE.BoxGeometry(0.6, 0.5, 0.6), M(0x3060a0), 0.6, 0.25, 0);
  put('block C', new THREE.BoxGeometry(1, 0.4, 1), M(0xb04030), 1.4, 0.2, 0); put('block D', new THREE.BoxGeometry(0.6, 0.7, 0.6), M(0x3060a0), 2.0, 0.35, 0);
  // floating with a separate device beside: the big sphere is declared separate (doctorOk) — it is not the main body
  // the rest is measured against; the block hanging above A is still found
  const dev = put('separate device', new THREE.SphereGeometry(0.5, 32, 24), M(0x808080), -2, 0.5, 0); dev.userData.doctorOk = 'floating';
  put('block hanging in the air', new THREE.BoxGeometry(0.2, 0.2, 0.2), M(0x808080), 0, 1.5, 0);
  root.updateMatrixWorld(true);
  return { root, measured: { triangles: 1500, drawCalls: 6, materials: 6 }, opts: { ground: 0 } };
}

// see-through pieces drawn without writing depth (glass, as ChemKit draws it: transparent, full opacity, depthWrite off):
// two glass panes in one plane do not fight (not found), a glass pane on an opaque block's face does (found); a box
// inside a closed glass box shows through (not found), a box inside an opaque box is hidden (found)
export function testGlass() {
  const root = new THREE.Group(), M = (c) => new THREE.MeshStandardMaterial({ color: c });
  const G = () => new THREE.MeshStandardMaterial({ color: 0x0b0f0e, transparent: true, opacity: 1, depthWrite: false, roughness: 0.05 });
  const put = (name, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.position.set(x, y, z); root.add(m); return m; };
  put('glass block A', new THREE.BoxGeometry(1, 0.5, 1), G(), 0, 0.25, 0); put('glass block B', new THREE.BoxGeometry(0.6, 0.5, 0.6), G(), 0.6, 0.25, 0);
  put('opaque block', new THREE.BoxGeometry(1, 0.5, 1), M(0xb04030), 2, 0.25, 0); put('glass on the block', new THREE.BoxGeometry(0.6, 0.5, 0.6), G(), 2.6, 0.25, 0);
  put('glass case', new THREE.BoxGeometry(0.8, 0.8, 0.8), G(), 0, 0.4, 2); put('box in the glass case', new THREE.BoxGeometry(0.3, 0.3, 0.3), M(0x3060a0), 0, 0.4, 2);
  put('opaque case', new THREE.BoxGeometry(0.8, 0.8, 0.8), M(0x8a949c), 2, 0.4, 2); put('box in the opaque case', new THREE.BoxGeometry(0.3, 0.3, 0.3), M(0x3060a0), 2, 0.4, 2);
  root.updateMatrixWorld(true);
  return { root, measured: { triangles: 96, drawCalls: 8, materials: 8 }, opts: { ground: 0, checks: ['zfight', 'hidden'] } };
}

export const models = [{ id: 'test/bench', label: 'Test bench', sub: 'one mistake per check', family: 'test', kind: 'test', build: testBench },
  { id: 'test/ground', label: 'Test bench: the ground', sub: 'undersides on the ground are not z-fighting', family: 'test', kind: 'test', build: testGround },
  { id: 'test/glass', label: 'Test bench: glass', sub: 'glass drawn without depth: no z-fighting, hides nothing', family: 'test', kind: 'test', build: testGlass }];
