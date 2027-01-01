// Wnętrza: pokój wyłożony kafelkami — zamknięte pomieszczenie bez drzwi: podłoga i ściany z glazury (MatKit „tiles”:
// kafle ułożone równo, z fugą, o lekko falistej, błyszczącej powierzchni), sufit tynkowany z panelami świetlnymi
// (ciepłe światło), płytka woda na całej podłodze, odbijająca pomieszczenie (Reflector, zmarszczki i Fresnel w shaderze).
// Metry, y w górę; y = 0 — podłoga, środek pokoju w punkcie obiektu. Ściany i sufit widać tylko od środka (z zewnątrz
// w edytorze widać wnętrze).
//   buildTiledRoom({ w, d, h, water, panels }) → { group, materials: { tiles, ceiling } (gniazda — js/scene/materials.js),
//     info, tick(t), dispose() }
//   w, d, h — wymiary wnętrza (domyślnie 8,1 × 8,1 × 3 m: całe kafle 15 cm), water — głębokość wody [m] (0 — sucho),
//   panels — paneli w rzędzie (n × n na suficie, równo wzdłuż szerokości i głębokości)
// PARAMS — ustawienia dla laboratorium wnętrz (labs/interiors.html): suwaki [klucz, opis EN, opis PL, min, max, krok]
// Odbicia na glazurze: mapa otoczenia z uproszczonego pokoju (PMREM: ściany i świecące panele) — liczona raz. Model
// nie ma renderera: bierze go przy pierwszym rysowaniu (onBeforeRender podłogi) i liczy mapę w następnym tick.
import * as THREE from '../../../vendor/three/three.module.js';
import { Reflector } from '../../../vendor/three/addons/objects/Reflector.js';
import { PRESETS, makeMaterial } from '../../render/materials/matkit.js';
import { metricUV } from '../../render/materials/metric-uv.js';
import { pmremFor } from '../../render/pmrem.js';

export const info = { id: 'tiled-room', name: 'Tiled room', namePl: 'Pokój z kafelkami' };
// ciepłe światło (ok. 3000 K) i panel: rozpraszacz 1,2 × 1,2 m
const WARM = new THREE.Color(1.0, 0.78, 0.52), PANEL = 1.2;
const LAMP_CD = 9;   // światłość lampy pod panelem (silnik: moce świateł w skali sceny bazowej, jak słońce)

export const DEFAULTS = { w: 8.1, d: 8.1, h: 3.0, water: 0.03, panels: 2 };
export const PARAMS = [
  ['w', 'Width', 'Szerokość', 2.1, 15, 0.15], ['d', 'Depth', 'Głębokość', 2.1, 15, 0.15], ['h', 'Height', 'Wysokość', 2.4, 4.5, 0.15],
  ['water', 'Water depth', 'Głębokość wody', 0, 0.2, 0.005], ['panels', 'Light panels in a row', 'Paneli świetlnych w rzędzie', 1, 4, 1],
];   // wymiary co 15 cm — całe kafle

let MATS = null;   // materiały wspólne dla wszystkich pokoi (generowanie map trwa)
function materials() {
  if (MATS) return MATS;
  const strip = ({ label, ...def }) => def, tiles = strip(PRESETS.tiles), plaster = strip(PRESETS.plaster);   // opis bez nazwy
  MATS = {
    tiles: makeMaterial(tiles, { res: 1024 }).material,
    ceiling: makeMaterial({ ...plaster, color: '#e9e4da', color2: '#cfc8bb', dirt: 0.05, trowel: 0 }).material,
    frame: new THREE.MeshStandardMaterial({ color: 0xe8e6e1, roughness: 0.35, metalness: 0.6 }),
    diffuser: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: WARM.clone(), emissiveIntensity: 6, roughness: 0.9, metalness: 0 }),
  };
  MATS.tiles.userData.slot = 'tiles'; MATS.ceiling.userData.slot = 'ceiling';
  return MATS;
}

// prostokąt w płaszczyźnie: środek c, osie u i v (połowy boków), normalna = u × v; UV w metrach liczy metricUV
function quad(c, u, v) {
  const g = new THREE.BufferGeometry(), p = [], n = new THREE.Vector3().crossVectors(u, v).normalize();
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(c.x + u.x * a + v.x * b, c.y + u.y * a + v.y * b, c.z + u.z * a + v.z * b);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([...n.toArray(), ...n.toArray(), ...n.toArray(), ...n.toArray()], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

// woda: odbicie pomieszczenia zniekształcone zmarszczkami; Fresnel decyduje, ile odbicia, a ile podłogi pod spodem
// (mieszanie: kolor = odbicie · F + podłoga · (1 − F) · przepuszczanie)
const WATER_SHADER = {
  name: 'TiledRoomWater',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 }, uTransmit: { value: 0.9 } },
  vertexShader: /* glsl */`
    uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vWorld;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 color; uniform sampler2D tDiffuse; uniform float uTime, uTransmit; varying vec4 vUv; varying vec3 vWorld;
    #include <logdepthbuf_pars_fragment>
    // nachylenie powierzchni: kilka drobnych fal w różnych kierunkach (długości 4–14 cm), wolnych jak na stojącej wodzie
    vec2 slope(vec2 p) {
      vec2 g = vec2(0.0); float t = uTime;
      vec2 k1 = vec2(44.0, 17.0), k2 = vec2(-23.0, 51.0), k3 = vec2(71.0, -38.0), k4 = vec2(-96.0, -63.0);
      g += k1 * cos(dot(p, k1) + t * 1.3) * 0.00035;
      g += k2 * cos(dot(p, k2) - t * 1.7) * 0.00028;
      g += k3 * cos(dot(p, k3) + t * 2.3) * 0.00016;
      g += k4 * cos(dot(p, k4) - t * 2.9) * 0.0001;
      return g;
    }
    void main() {
      #include <logdepthbuf_fragment>
      vec2 g = slope(vWorld.xz);
      vec3 N = normalize(vec3(-g.x, 1.0, -g.y)), V = normalize(cameraPosition - vWorld);
      float F = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
      vec4 uv = vUv; uv.xy += N.xz * 0.06 * uv.w;
      vec3 refl = texture2DProj(tDiffuse, uv).rgb * color;
      gl_FragColor = vec4(refl * F, (1.0 - F) * uTransmit);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

// uproszczony pokój do mapy otoczenia: oświetlone ściany, ciemniejszy sufit, świecące panele
function proxyScene(W, D, H, spots) {
  const s = new THREE.Scene(), lit = (k) => new THREE.MeshBasicMaterial({ color: WARM.clone().lerp(new THREE.Color(1, 1, 1), 0.55).multiplyScalar(k), side: THREE.BackSide });
  const box = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [lit(0.55), lit(0.55), lit(0.22), lit(0.5), lit(0.55), lit(0.55)]);
  box.position.y = H / 2; s.add(box);
  const glow = new THREE.MeshBasicMaterial({ color: WARM.clone().multiplyScalar(14), side: THREE.DoubleSide }), pg = new THREE.PlaneGeometry(PANEL, PANEL);
  for (const [x, z] of spots) { const m = new THREE.Mesh(pg, glow); m.rotation.x = Math.PI / 2; m.position.set(x, H - 0.02, z); s.add(m); }
  return { scene: s, dispose() { s.traverse((o) => { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach((m) => m.dispose()); }); } };
}

// ile paneli w rzędzie mieści się w pokoju (rama ma 1,26 m)
export const maxPanels = (w, d) => Math.max(1, Math.floor(Math.min(w, d) / (PANEL + 0.06) + 1e-9));
export function buildTiledRoom({ w = DEFAULTS.w, d = DEFAULTS.d, h = DEFAULTS.h, water = DEFAULTS.water, panels: wanted = DEFAULTS.panels } = {}) {
  for (const [k, v] of [['w', w], ['d', d], ['h', h]]) if (!(Number.isFinite(v) && v > 0 && v <= 200)) throw new Error(`tiled room: ${k} — metres, more than 0 and at most 200 (got ${v})`);
  if (!(Number.isFinite(water) && water >= 0) || !(Number.isFinite(wanted) && wanted >= 1)) throw new Error('tiled room: water — 0 m or more, panels — 1 or more');
  const panels = Math.min(Math.round(wanted), maxPanels(w, d));
  // materiały pokoju: kopie wspólnych (te same tekstury) — każdy pokój ma własną mapę odbić (PMREM z jego wnętrza)
  const M0 = materials(), M = { tiles: M0.tiles.clone(), ceiling: M0.ceiling.clone(), frame: M0.frame.clone(), diffuser: M0.diffuser }, group = new THREE.Group(), W = w / 2, D = d / 2, own = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.receiveShadow = true; group.add(m); own.push(geo); return m; };
  // podłoga i ściany (normalne do środka), sufit (w dół); geometria w miejscu — kafle liczą się od rogów pokoju
  const floor = mesh(quad(V(0, 0, 0), V(W, 0, 0), V(0, 0, -D)), M.tiles, 'floor');
  mesh(quad(V(0, h / 2, -D), V(W, 0, 0), V(0, h / 2, 0)), M.tiles, 'wall N');
  mesh(quad(V(0, h / 2, D), V(-W, 0, 0), V(0, h / 2, 0)), M.tiles, 'wall S');
  mesh(quad(V(-W, h / 2, 0), V(0, 0, -D), V(0, h / 2, 0)), M.tiles, 'wall W');
  mesh(quad(V(W, h / 2, 0), V(0, 0, D), V(0, h / 2, 0)), M.tiles, 'wall E');
  mesh(quad(V(0, h, 0), V(W, 0, 0), V(0, 0, D)), M.ceiling, 'ceiling');
  // panele świetlne: rama i rozpraszacz tuż pod sufitem, lampa (światło punktowe) pod każdym
  const spots = [];   // siatka n × n: środki równych pól wzdłuż szerokości i głębokości
  for (let i = 0; i < panels; i++) for (let j = 0; j < panels; j++) spots.push([-W + w / panels * (i + 0.5), -D + d / panels * (j + 0.5)]);
  const frameGeo = new THREE.BoxGeometry(PANEL + 0.06, 0.05, PANEL + 0.06), diffGeo = new THREE.PlaneGeometry(PANEL, PANEL); own.push(frameGeo, diffGeo);
  for (const [x, z] of spots) {
    const f = new THREE.Mesh(frameGeo, M.frame); f.position.set(x, h - 0.025, z); f.name = 'panel frame'; group.add(f);
    const g = new THREE.Mesh(diffGeo, M.diffuser); g.rotation.x = Math.PI / 2; g.position.set(x, h - 0.051, z); g.name = 'panel'; group.add(g);
    const L = new THREE.PointLight(WARM, LAMP_CD, 0, 2); L.position.set(x, h - 0.25, z); L.name = 'lamp'; L.userData.lampSize = PANEL / 2; group.add(L);
  }
  // woda: lustro płaszczyzny (Reflector rysuje pokój z odbitej kamery), nie zatrzymuje gracza (userData.noCollide)
  let mirror = null;
  if (water > 0) {
    mirror = new Reflector(new THREE.PlaneGeometry(w, d), { textureWidth: 1024, textureHeight: 1024, color: 0xffffff, shader: WATER_SHADER, clipBias: 0.002 });
    mirror.rotation.x = -Math.PI / 2; mirror.position.y = water; mirror.name = 'water';
    const mm = mirror.material; mm.transparent = true; mm.depthWrite = false;
    mm.blending = THREE.CustomBlending; mm.blendSrc = THREE.OneFactor; mm.blendDst = THREE.SrcAlphaFactor;
    mirror.userData.noCollide = true; group.add(mirror);
  }
  metricUV(group);   // kafle w metrach (kafelek MatKit), od rogów pokoju
  group.userData.interior = true;
  // mapa otoczenia z uproszczonego pokoju: przy pierwszym rysowaniu (renderer), liczona w następnym tick
  let renderer = null, envRT = null, tried = false;   // tried — jedna próba: po błędzie pokój zostaje bez mapy odbić
  floor.onBeforeRender = (r) => { if (!envRT && !tried) renderer = r; };
  function makeEnv() {
    const proxy = proxyScene(w, d, h, spots), pm = pmremFor(renderer);
    tried = true;
    try { envRT = pm.fromScene(proxy.scene, 0, 0.05, 50, { position: new THREE.Vector3(0, h * 0.45, 0) }); } catch (e) { console.error('tiled room: no reflections', e); return; } finally { pm.dispose(); proxy.dispose(); }
    for (const m of [M.tiles, M.ceiling, M.frame]) { m.envMap = envRT.texture; m.envMapIntensity = 1; m.needsUpdate = true; }
  }
  return {
    group, info: { ...info, size: [w, h, d], water }, panels,
    materials: { tiles: M.tiles, ceiling: M.ceiling },
    tick(t) { if (renderer && !envRT && !tried) makeEnv(); if (mirror) mirror.material.uniforms.uTime.value = t; },
    dispose() {
      own.forEach((g) => g.dispose()); if (mirror) { mirror.geometry.dispose(); mirror.dispose(); }   // Reflector zwalnia cel i materiał, nie swoją geometrię
      if (envRT) envRT.dispose();
      for (const m of [M.tiles, M.ceiling, M.frame]) m.dispose();   // kopie pokoju (tekstury wspólne zostają) mapy
    },
  };
}
