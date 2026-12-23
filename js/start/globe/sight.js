// Glob — co stoi w miejscu, widziane z bliska (js/start/globe/sight.js): modele silnika ustawione według danych
// z ./places.js. Te same prefabrykaty co w edytorze sceny (js/scene/prefabs.js); wczytują się dopiero przy pierwszym
// podejściu, a model poprzedniego miejsca jest zwalniany. Metry, x — wschód, y — góra, z — południe.
//   buildSight(widok, skąd patrzy kamera — obrót yaw) → Promise<{ group, step(dt, kamera), dispose() }>
import * as THREE from '../../../vendor/three/three.module.js';
import { lcg } from '../../core/rng.js';
import { disposeObject } from '../../render/dispose.js';

const SOIL = {
  grass: ['#5d6b32', '#7d7a44', '#46562a'], sand: ['#b59c6c', '#c9b383', '#9c8458'], stone: ['#8d8a82', '#a5a299', '#716e67'],
  asphalt: ['#5b5c5e', '#6c6d6e', '#4a4b4d'], water: ['#24404a', '#2d4c55', '#1c343d'], snow: ['#e6ebee', '#f4f7f8', '#cfd8de'],
};
const TAU = Math.PI * 2, GLADE = 0.75;   // GLADE — prześwit między drzewami od strony kamery (rad w obie strony)

/** grunt: krążek z plamami i ziarnem, na brzegu przechodzi w ziemię globu */
function ground(soil, R) {
  const N = 1024, c = document.createElement('canvas'), g = c.getContext('2d'), [base, light, dark] = SOIL[soil] || SOIL.grass, rnd = lcg(7);
  c.width = c.height = N; g.fillStyle = base; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 5200; i++) {
    const r = rnd() ** 3 * 60 + 1.2;
    g.globalAlpha = 0.05 + 0.25 * rnd() * (r < 6 ? 1.6 : 0.4); g.fillStyle = rnd() < 0.5 ? light : dark;
    g.beginPath(); g.ellipse(rnd() * N, rnd() * N, r, r * (0.4 + 0.6 * rnd()), rnd() * 3, 0, TAU); g.fill();
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping; map.repeat.set(6, 6); map.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: soil === 'water' ? 0.15 : 0.96, transparent: true, polygonOffset: true, polygonOffsetFactor: 1 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vEdge;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvEdge = length(position.xz) / ${R.toFixed(3)};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vEdge;').replace('#include <opaque_fragment>', 'diffuseColor.a *= 1.0 - smoothstep(0.45, 1.0, vEdge);\n#include <opaque_fragment>');
  };
  const o = new THREE.Mesh(new THREE.CircleGeometry(R, 72).rotateX(-Math.PI / 2), m); o.receiveShadow = true; o.renderOrder = -5; o.name = 'grunt';
  return o;
}

export async function buildSight(s, yaw) {
  const { prefab } = await import('../../scene/prefabs.js');
  const ids = [...new Set([...(s.items || []).map((q) => q[0]), ...(s.scatter || []).flatMap((q) => q[0])])];
  const list = ids.map((id) => { const p = prefab(id); if (!p) throw new Error(`no prefab "${id}" (js/scene/prefabs.js)`); return p; });
  if (list.some((p) => p.needs === 'space')) { const { loadSpace } = await import('../../scene/space.js'); await loadSpace(); }

  const group = new THREE.Group(), built = [], rnd = lcg(11), face = Math.PI / 2 - yaw;
  const build = (id, detail) => { const b = prefab(id).build({ detail }); built.push(b); b.root.updateMatrixWorld(true); return b; };
  group.add(ground(s.soil, Math.max(1.6, s.d * 2.6)));

  for (const [id, x, z, turn = 0, scale = 1, y = 0] of s.items || []) {
    const b = build(id, s.d > 150 ? 0.5 : 1), holder = new THREE.Group();
    const k = typeof scale === 'number' ? scale : scale.fit / Math.max(...new THREE.Box3().setFromObject(b.root).getSize(new THREE.Vector3()).toArray());
    holder.add(b.root); holder.scale.setScalar(k); holder.rotation.y = turn * Math.PI / 180; holder.position.set(x, y, z);
    group.add(holder);
  }
  // rośliny i skały wokół: jeden model na gatunek, reszta to kopie (InstancedMesh)
  for (const [kinds, count, r0, r1] of s.scatter || []) kinds.forEach((id, k) => {
    const n = Math.floor(count / kinds.length) + (k < count % kinds.length ? 1 : 0); if (!n) return;
    const b = build(id, 0.5), at = [];
    for (let i = 0; i < n; i++) {
      let a = rnd() * TAU; const off = Math.atan2(Math.sin(a - face), Math.cos(a - face)), r = Math.sqrt(r0 * r0 + (r1 * r1 - r0 * r0) * rnd()), q = 0.75 + 0.5 * rnd();
      if (id.startsWith('plants/') && Math.abs(off) < GLADE) a = face + Math.PI + off * 2;   // drzewo sprzed kamery idzie na drugą stronę
      at.push(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * TAU), new THREE.Vector3(q, q, q)));
    }
    b.root.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      const m = new THREE.InstancedMesh(o.geometry, o.material, n); m.customDepthMaterial = o.customDepthMaterial;
      at.forEach((t, i) => m.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(t, o.matrixWorld)));
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m);
    });
  });
  group.traverse((o) => { if (o.isMesh && o.name !== 'grunt') { o.castShadow = o.receiveShadow = true; } });
  // lampy modeli są dobrane do nocy i wnętrz: w pełnym słońcu tylko się żarzą, bez własnych cieni
  group.traverse((o) => { if (o.isPointLight || o.isSpotLight) { o.intensity *= 0.08; o.castShadow = false; } });

  let fire = null, time = 0;
  if (s.fire) {
    const { createFire } = await import('../../render/effects/fire/firekit.js');
    fire = createFire(group, {});
    for (const [x, z, w, h] of s.fire) fire.add({ at: [x, 0, z], size: [w, w * 0.6], height: h, power: 1, fuel: 'grass' });
  }
  return {
    group,
    step(dt, camera) {
      time += dt; for (const b of built) if (b.tick) b.tick(time, dt);
      if (fire) fire.update(dt, camera, { wind: [0.8, 0, 0.3], light: 1 });
    },
    dispose() {
      group.removeFromParent();
      if (fire && fire.dispose) fire.dispose();
      for (const b of built) if (b.dispose) b.dispose();
      disposeObject(group, { textures: false });
    },
  };
}
