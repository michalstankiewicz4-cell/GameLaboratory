// Glob — planeta (js/start/globe/planet.js): gładka, niebieska kula, na niej modele miejsc i delikatne linie w grupach. Kula i powietrze to
// ten sam shader co Ziemia przy dużych rakietach (js/envs/space/earth/earth-sky.js, plain). Modele są tylko ozdobą strony startowej:
// budują je pliki z ./models/, a laboratoria, prefabrykaty i doktor modeli ich nie znają.
//   createPlanet(renderer, scene, camera, places, { changed }) → { sky, U, move(V, near, H) — układ, szczegółowość i światło po ruchu kamery, step(dt) → czy coś
//     się rusza, load(środek widoku), hit(x, y, W, H) → miejsce pod wskaźnikiem albo null, onModel(p) — funkcja po wczytaniu modelu, loaded() }
// Model ma podstawę o promieniu 1 (skala: p.size km), góra to +y. Wczytuje się po cztery naraz, najpierw te, na które patrzy kamera;
// modele z drugiej strony czekają, aż planeta się obróci.
import * as THREE from '../../../vendor/three/three.module.js';
import { createEarthSky } from '../../envs/space/earth/earth-sky.js';
import { RE, D2R, site, vec, dot } from '../../envs/space/earth/site.js';

const SEA = '#0a4f86', LINE = 0xbfe0ff, LANES = 4, SEEN = -0.15;   // SEEN — cosinus kąta od środka widoku: tyle za horyzont sięga wczytywanie
const FPS = 30, BARE = 2.2e5, FINE = 70;   // FPS — ruchome modele; BARE — przerwa linii przy miejscu bez modelu (m); FINE — od tylu pikseli promienia model jest dokładny

export function createPlanet(renderer, scene, camera, places, { changed }) {
  const sky = createEarthSky(renderer, '', { plain: SEA }), U = sky.U; scene.add(sky.mesh);
  const sun = new THREE.DirectionalLight(0xffffff, 9), fill = new THREE.HemisphereLight(0xa9c4ee, 0x2f5f8c, 1.5);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); scene.add(sun, sun.target, fill);

  // grupa w układzie kuli; niewidoczna kula zasłania modele z drugiej strony, druga łapie ich cienie
  const globe = new THREE.Group(), ball = new THREE.SphereGeometry(RE, 192, 128);
  const solid = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ colorWrite: false })), shade = new THREE.Mesh(ball, new THREE.ShadowMaterial({ opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  solid.renderOrder = -900; shade.receiveShadow = true; shade.scale.setScalar(1.0002); globe.add(solid, shade); globe.matrixAutoUpdate = false; scene.add(globe);

  // linie między miejscami jednej grupy, po kole wielkim
  {
    const pos = [], N = 40, edge = (p) => (p.model ? p.radius : BARE) * 1.06 / RE, groups = new Map();
    for (const p of places) if (p.group) groups.set(p.group, [...(groups.get(p.group) || []), p]);
    for (const list of groups.values()) {
      list.sort((a, b) => a.order - b.order);
      for (let i = 1; i < list.length; i++) {
        const a = list[i - 1], b = list[i], A = Math.acos(Math.min(1, dot(a.v, b.v))), at = (t) => { const x = Math.sin((1 - t) * A) / Math.sin(A), y = Math.sin(t * A) / Math.sin(A); return a.v.map((q, k) => (q * x + b.v[k] * y) * RE * 1.003); }, t0 = edge(a) / A, t1 = 1 - edge(b) / A;
        for (let k = 0; k < N && t1 > t0; k++) pos.push(...at(t0 + (t1 - t0) * k / N), ...at(t0 + (t1 - t0) * (k + 1) / N));
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    globe.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: LINE, transparent: true, opacity: 0.38, depthWrite: false })));
  }

  /* ---------------- modele ---------------- */
  const waiting = places.filter((p) => p.model), moving = [], ask = [];
  let running = 0, focus = [1, 0, 0];
  function stand(p, m) {
    const n = new THREE.Vector3(...p.v), east = new THREE.Vector3(-p.v[1], p.v[0], 0).normalize(), g = m.group;
    g.scale.setScalar(p.radius); g.position.copy(n).multiplyScalar(RE); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, n, new THREE.Vector3().crossVectors(east, n)));
    p.shown = g; p.high = m.height * p.radius; p.detail = []; g.traverse((o) => { if (o.userData.detail) p.detail.push(o); }); globe.add(g); if (m.step) moving.push({ p, step: m.step });
  }
  async function lane() {
    running++;
    for (;;) {
      waiting.sort((a, b) => dot(a.v, focus) - dot(b.v, focus)); const p = waiting.at(-1);
      if (!p || dot(p.v, focus) < SEEN) break;
      waiting.pop();
      try { stand(p, await (await import(`./models/${p.model}.js`)).build({ ...p.o, R: RE / p.radius })); for (const f of ask) f(p); changed(); }
      catch (e) { console.error(`${p.file}, model ${p.model}: ${e.message}`); }
    }
    running--;
  }
  function load(center) { focus = center; while (running < LANES && waiting.some((p) => dot(p.v, focus) >= SEEN)) lane(); }

  /* ---------------- ruch kamery: układ kuli, horyzont, światło ---------------- */
  const dir = new THREE.Vector3(), local = (v) => { const E = U.uE.value.elements; return [E[0] * v[0] + E[1] * v[1] + E[2] * v[2], E[3] * v[0] + E[4] * v[1] + E[5] * v[2], E[6] * v[0] + E[7] * v[1] + E[8] * v[2]]; };
  const facing = (p) => { const l = local(p.v), e = camera.position; return (e.x - l[0] * RE) * l[0] + (e.y - l[1] * RE + RE) * l[1] + (e.z - l[2] * RE) * l[2] > 0; };
  // modele za horyzontem nie rysują się (wysokie wystają zza niego trochę dłużej), a małe na ekranie mają mniej trójkątów
  function horizon(H) {
    const zoom = H / 2 / Math.tan(camera.fov * D2R / 2), { x, z } = camera.position, y = camera.position.y + RE, D = Math.hypot(x, y, z), h = Math.acos(Math.min(1, RE / D));
    for (const p of places) if (p.shown) { const l = local(p.v), c = (l[0] * x + l[1] * y + l[2] * z) / D; p.shown.visible = Math.acos(Math.max(-1, Math.min(1, c))) < h + Math.acos(RE / (RE + p.high)) + 1.1 * p.radius / RE; const near = p.radius / Math.hypot(x - l[0] * RE, y - l[1] * RE, z - l[2] * RE) * zoom > FINE ? 'near' : 'far'; for (const o of p.detail) o.geometry = o.userData.detail[near]; }
  }
  // Słońce świeci na tę stronę, na którą patrzysz; przy modelu przesuwa się na bok, żeby go nie oświetlać od tyłu
  function light(V, near) {
    const k = Math.max(0, Math.min(1, 1.5707 - V.pitch)), up = 0.87 - 0.12 * k, az = V.yaw + 2.6 - 1.45 * k * k * (3 - 2 * k);
    dir.set(Math.sin(az) * Math.cos(up), Math.sin(up), Math.cos(az) * Math.cos(up)); U.uSun.value.copy(dir);
    const I = sky.sunAt(0.02, Math.sin(up)), m = Math.max(...I, 1e-6), w = near ? near.radius * 2.4 : RE * 1.12, y = near ? 0 : -RE, c = sun.shadow.camera;
    fill.intensity = 1.5 + 1.1 * k; sun.color.setRGB(I[0] / m, I[1] / m, I[2] / m); sun.intensity = m * 0.95;
    sun.target.position.set(0, y, 0); sun.position.copy(dir).multiplyScalar(RE * 3); sun.position.y += y;
    if (c.right !== w) { c.left = c.bottom = -w; c.right = c.top = w; c.near = RE; c.far = RE * 5; c.updateProjectionMatrix(); sun.shadow.normalBias = w * 0.002; sun.shadow.bias = -0.0002; }
  }
  function move(V, near, H) {
    const F = site(V.lat, V.lon), a = F.ecef([1, 0, 0]), b = F.ecef([0, 1, 0]), c = F.ecef([0, 0, 1]);
    globe.matrix.set(...a, 0, ...b, -RE, ...c, 0, 0, 0, 0, 1); globe.matrixWorldNeedsUpdate = true;
    horizon(H); light(V, near); load(vec(V.lat, V.lon));
  }

  let idle = 0;
  return {
    sky, U, move, load, facing, loaded: () => places.filter((p) => p.shown).length, onModel: (f) => { ask.push(f); },
    step(dt, now = false) {
      idle += dt; if (!now && idle < 1 / FPS) return false; const d = Math.min(idle, 0.1); idle = 0; let any = false;
      for (const m of moving) if (now || facing(m.p)) { m.step(d); any = true; }
      return any;
    },
    hit(x, y, W, H) {
      let best = null, m = 1; const v = new THREE.Vector3(), t = Math.tan(camera.fov * D2R / 2);
      for (const p of places) {
        if (!p.shown || !facing(p)) continue;
        v.setFromMatrixPosition(p.shown.matrixWorld); const d = v.distanceTo(camera.position); v.project(camera);
        const r = p.radius / d / t * H / 2, q = Math.hypot((v.x * 0.5 + 0.5) * W - x, (0.5 - v.y * 0.5) * H - r * 0.25 - y) / r; if (q < m) { m = q; best = p; }
      }
      return best;
    },
  };
}
