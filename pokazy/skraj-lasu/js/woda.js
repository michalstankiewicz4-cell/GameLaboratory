// Rzeczki, bagna, mostki i brody. Lustro wody to siatka idąca za kamerą; jego wysokość jest w drugiej mapie świata.
import * as THREE from 'three/webgpu';
import { Fn, uniform, float, vec2, vec3, attribute, texture, uv, positionLocal, normalLocal, positionWorld, normalMap, mix, smoothstep, varying, cameraPosition, transformNormalToView, time, reflect } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, worldMap, waterMap, waterKind, noiseAt, noiseLod, canopyAO, mossy } from './shading.js';
import { skyColor } from './sky.js';
import { CROSS, bankAt } from './world.js';
import { rng } from './util.js';

export function makeWater(T, scene) {
  const n = 120, st = 1, g = new THREE.PlaneGeometry(n * st, n * st, n, n).rotateX(-Math.PI / 2), off = uniform(new THREE.Vector2()), reach = uniform(58), m = new THREE.MeshStandardNodeMaterial({ metalness: 0, transparent: true, depthWrite: false });
  m.positionNode = Fn(() => { const q = positionLocal.xz.add(off); normalLocal.assign(vec3(0, 1, 0)); return vec3(q.x, waterMap(q), q.y); })();
  const xz = positionWorld.xz, depth = positionWorld.y.sub(worldMap(xz).r), run = waterKind(xz), t = time, v = cameraPosition.sub(positionWorld).normalize();
  // drobne fale: w rzeczce płyną, na bagnie prawie stoją; deszcz marszczy jedno i drugie
  const w1 = noiseAt(xz.mul(0.55).add(vec2(t.mul(0.045), t.mul(0.031)).mul(run))), w2 = noiseAt(xz.mul(1.6).sub(vec2(t.mul(0.05), t.mul(0.09)).mul(run.mul(0.9).add(0.1)))), rain = noiseAt(xz.mul(5).add(t.mul(1.7))), amp = run.mul(0.20).add(0.025).add(U.rain.mul(0.16));
  const wn = vec3(w1.r.sub(0.5).add(w2.g.sub(0.5)).add(rain.b.sub(0.5).mul(U.rain)).mul(amp), 1, w1.g.sub(0.5).add(w2.r.sub(0.5)).add(rain.r.sub(0.5).mul(U.rain)).mul(amp)).normalize().toVar();
  // rzęsa na bagnie i liście niesione przez nurt
  const weed = smoothstep(0.52, 0.60, noiseAt(xz.mul(0.16)).r.mul(0.6).add(noiseAt(xz.mul(1.9)).b.mul(0.4))).mul(run.oneMinus()), leaf = smoothstep(0.74, 0.76, noiseAt(xz.mul(1.15).add(vec2(t.mul(0.05), t.mul(0.034)))).b).mul(run).mul(0.8);
  m.normalNode = transformNormalToView(mix(wn, vec3(0, 1, 0), weed.mul(0.8)));
  const fres = v.y.clamp().oneMinus().pow(5).mul(0.62).add(0.028), dir = reflect(v.negate(), wn).toVar(), up = vec3(dir.x, dir.y.abs().max(0.02), dir.z).normalize(), gaps = smoothstep(0.42, 0.66, noiseLod(xz.mul(0.09).add(up.xz.mul(0.5))).r.mul(0.6).add(noiseLod(xz.mul(0.31).add(up.xz.mul(1.4))).g.mul(0.4))); // korony zasłaniają większość nieba
  const inside = worldMap(xz).g, sky = skyColor(up).min(vec3(4)).mul(mix(1, gaps.mul(gaps).mul(0.26).add(0.03), inside));
  m.colorNode = mix(mix(mix(vec3(0.030, 0.034, 0.020), vec3(0.055, 0.045, 0.026), run), vec3(0.085, 0.125, 0.028).mul(noiseAt(xz.mul(3)).b.add(0.45)), weed), vec3(0.17, 0.10, 0.04), leaf);
  m.emissiveNode = sky.mul(fres).mul(weed.max(leaf).oneMinus()); m.roughnessNode = mix(float(0.06), 0.85, weed.max(leaf)); m.aoNode = canopyAO(0);
  m.opacityNode = smoothstep(0.0, 0.10, depth).mul(mix(mix(0.80, 0.62, run), 1, weed.max(leaf).max(fres))).mul(smoothstep(reach, reach.sub(8), xz.sub(U.cam.xz).abs().x.max(xz.sub(U.cam.xz).abs().y)));
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh); const near = g; let far = null; // szersza siatka tylko wtedy, gdy patrzy dron

  // --- mostki: dwie belki, deski, słupki i poręcz z żerdzi; brody: płaskie kamienie ---
  const vc = varying(attribute('color', 'vec3')), nz = noiseAt(positionWorld.xz.mul(0.43).add(positionWorld.y.mul(0.37))), wood = new THREE.MeshStandardNodeMaterial({ roughness: 0.9 });
  wood.colorNode = mossy(texture(T.wood.map, uv()).rgb.mul(vc).mul(nz.r.mul(0.8).add(0.6)).mul(U.wet.mul(-0.4).add(1)), 0.12); wood.normalNode = normalMap(texture(T.wood.nor, uv()).mul(vec3(1, 1, 0)).add(vec3(0, 0, 1)).xyz.toVar(), vec2(1.3)); wood.aoNode = canopyAO(0.4);
  const stone = new THREE.MeshStandardNodeMaterial({ roughness: 0.75 }); stone.colorNode = mossy(vc.mul(nz.b.mul(0.8).add(0.55)), 0.05); stone.aoNode = canopyAO(0.1);
  const tint = (q, c) => { const a = new Float32Array(q.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set(c, i); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; }, M4 = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion();
  function build(c) {
    const r = rng(c.seed), P = [], at = (q, x, y, z, rx = 0, ry = 0, rz = 0, col = 0.5) => { q.applyMatrix4(M4.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); P.push(tint(q, [col * 0.9, col * 0.78, col * 0.6])); }, L = c.half * 2, bow = u => 0.10 * (1 - (u / c.half) ** 2);
    if (c.y != null) {
      for (const s of [-0.48, 0.48]) for (let i = 0; i < 4; i++) { const a = -c.half + L * i / 4, b = a + L / 4; at(new THREE.CylinderGeometry(0.075, 0.085, L / 4 + 0.06, 9), (a + b) / 2, (bow(a) + bow(b)) / 2 - 0.13, s, 0, 0, Math.PI / 2 + Math.atan2(bow(b) - bow(a), b - a), 0.55); }
      const n = Math.round(L / 0.17); for (let i = 0; i < n; i++) { if (r() < 0.05) continue; const u = -c.half + (i + 0.5) * L / n, w = r.range(1.28, 1.44); at(new THREE.BoxGeometry(0.145, 0.034, w), u, bow(u) - 0.017 + r.range(-0.004, 0.004), r.range(-0.03, 0.03), r.range(-0.012, 0.012), r.range(-0.03, 0.03), -Math.atan2(0.2 * u, c.half * c.half), r.range(0.42, 0.78)); }
      for (const s of [-0.66, 0.66]) { const miss = r() < 0.3; for (const u of [-c.half + 0.25, 0, c.half - 0.25]) at(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 8), u, bow(u) + 0.2, s, r.range(-0.05, 0.05), 0, r.range(-0.06, 0.06), 0.5); if (!miss) at(new THREE.CylinderGeometry(0.028, 0.036, L * 0.98, 8), 0, 0.93, s, 0, 0, Math.PI / 2 + r.range(-0.02, 0.02), 0.55); else at(new THREE.CylinderGeometry(0.028, 0.034, L * 0.52, 8), -c.half * 0.45, 0.9, s, 0, 0, Math.PI / 2 - 0.05, 0.5); }
    } else for (let i = 0; i < 7; i++) { const u = (i - 3) * 0.62, q = new THREE.IcosahedronGeometry(r.range(0.2, 0.3), 2), p = q.attributes.position; for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) * 0.42); at(q, u, -0.20 + r.range(-0.02, 0.03), Math.sin(i * 2.3) * 0.16, 0, r() * 6, 0, r.range(0.22, 0.34)); }
    const geo = mergeGeometries(P.map(p => p.index ? p.toNonIndexed() : p)); if (c.y == null) geo.computeVertexNormals(); const q = new THREE.Mesh(geo, c.y != null ? wood : stone); q.position.set(c.x, c.y ?? bankAt(c.x, c.z), c.z); q.rotation.y = Math.atan2(-c.uz, c.ux); q.castShadow = q.receiveShadow = true; scene.add(q); return q;
  }
  const made = new Map();
  const follow = cam => {
    off.value.set(Math.round(cam.x), Math.round(cam.z));
    for (const c of CROSS) if (!made.has(c)) made.set(c, build(c)); for (const [c, q] of made) if (!CROSS.includes(c)) { scene.remove(q); q.geometry.dispose(); made.delete(c); }
  };
  follow.wide = on => { if (on && !far) far = new THREE.PlaneGeometry(330, 330, 264, 264).rotateX(-Math.PI / 2); mesh.geometry = on ? far : near; reach.value = on ? 164 : 58; }; return follow;
}
