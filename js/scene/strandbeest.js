// Strandbeest w scenie (prefabrykat mech/strandbeest i zachowanie „strandbeest”, środowisko ląd; z Tornado.io, decyzja
// właściciela 2026-12-18: scena edytora, nie laboratorium): maszyna krocząca Theo Jansena napędzana wiatrem pogody sceny.
// Model: js/models/mech/linkage/ (strandbeest.js — bryły, sworznie, hitboksy; strandbeest-mesh.js — wygląd). Fizyka:
// js/behaviors/land/mech/rigid.js (bryły sztywne XPBD) i strandbeest.js (wiatr na łopatach i rurach) — ruch tylko z sił
// i więzów. W ▶ Graj: wiatr pogody sceny (siła i kierunek, stage.weatherWind) plus wiatr trąby i cyklonu (windAt), grunt
// sceny (teren albo płaski). Maszyna idzie wzdłuż swojej osi +x — obrót obiektu w edytorze ustawia ją względem wiatru.
//   buildStrandbeestPrefab() → { root, kit: { model, meshes }, dispose }       prefabrykat
//   strandbeestBehavior                                                       wpis zachowania (BEHAVIORS.strandbeest)
// Opis: docs/scene/README.md („Strandbeest w scenie”).
import * as THREE from '../../vendor/three/three.module.js';
import { buildStrandbeest, scaleStrandbeest } from '../models/mech/linkage/strandbeest.js';
import { buildStrandbeestMeshes } from '../models/mech/linkage/strandbeest-mesh.js';
import { createStrandbeest } from '../behaviors/land/mech/strandbeest.js';
import { bodyRows } from '../behaviors/land/mech/rigid.js';
import { disposeObject } from '../render/dispose.js';

// język strony (przycisk języka na pasku menu): czytelnik HUD i czynności w ▶ Graj
const tl = (pl, en) => (((typeof window !== 'undefined' && window.LabMenu && window.LabMenu.LANG) || 'en') === 'pl' ? pl : en);

const SCALE = 1.5, H = 1 / 60, MAX_STEPS = 2;   // stały krok fizyki (40 podkroków); gdy liczenie nie nadąża — zwalnia

// prefabrykat: maszyna złożona na płaskim gruncie (bryły w pozycji startowej); podgląd hitboksów nie jest potrzebny w scenie
export function buildStrandbeestPrefab() {
  const model = buildStrandbeest({ scale: SCALE });
  const meshes = buildStrandbeestMeshes(model);
  meshes.root.remove(meshes.hitboxes); disposeObject(meshes.hitboxes);
  const root = new THREE.Group(); root.add(meshes.root);
  return { root, kit: { model, meshes }, dispose: null };   // materiały wspólne (strandbeestMaterials) — zostają
}

// grunt w układzie maszyny: wysokość terenu sceny w punkcie świata (obrót obiektu wokół pionu), normalna z różnic
function localGround(terrainAt, base, cy, sy) {
  const height = (x, z) => { const h = terrainAt(base.x + x * cy + z * sy, base.z - x * sy + z * cy); return (h == null ? 0 : h) - base.y; };
  return {
    height,
    normal(x, z, o) { const e = 0.05, hx = (height(x + e, z) - height(x - e, z)) / (2 * e), hz = (height(x, z + e) - height(x, z - e)) / (2 * e), l = Math.hypot(hx, 1, hz); o[0] = -hx / l; o[1] = 1 / l; o[2] = -hz / l; return o; },
  };
}

export const strandbeestBehavior = {
  label: 'Strandbeest: walking in the wind', labelPl: 'Strandbeest: marsz na wietrze', env: 'land', throttle: [0, 0], lodFree: true,
  signals: ['walking'],   // reguły gry: maszyna idzie (ponad 0,2 m/s, staje poniżej 0,1)
  fits: (prefabId) => prefabId === 'mech/strandbeest',
  keys: 'driven by the wind of the scene weather (Look lab: wind); turn the object to set it against the wind',
  keysPl: 'napędza ją wiatr pogody sceny (laboratorium wyglądu: wiatr); obrót obiektu ustawia ją względem wiatru',
  create(obj, built, world) {
    const k = built.kit || {}; if (!k.model || !k.meshes) return null;
    const root = built.root, groups = k.meshes.groups;
    // skala obiektu: fizyka liczy maszynę s razy większą w metrach świata, a części wyglądu stoją w układzie korzenia
    // (przeskalowanym) — ich położenia dzielone przez s
    const s = root.scale.x > 0 ? root.scale.x : 1;
    const base = root.position.clone(), yaw = root.rotation.y, cy = Math.cos(yaw), sy = Math.sin(yaw);
    const ground = localGround(world.terrainAt || (() => 0), base, cy, sy);
    const start = new Map(Object.entries(groups).map(([key, g]) => [key, { p: g.position.clone(), q: g.quaternion.clone() }]));
    let sim = null, x0 = null, acc = 0, walking = false;
    const ww = [0, 0, 0], wt = [0, 0, 0], wind = [0, 0, 0];
    function build() {
      sim = createStrandbeest({ ground, model: scaleStrandbeest(buildStrandbeest({ scale: SCALE, ground: s === 1 ? ground.height : (x, z) => ground.height(x * s, z * s) / s }), s) });
      x0 = sim.frame.x.slice(); acc = 0;
      sync();
    }
    // bryły → grupy wyglądu; korzeń idzie za ramą (kamera gry idzie za korzeniem), grupy — względem niego
    function sync() {
      const d = [sim.frame.x[0] - x0[0], 0, sim.frame.x[2] - x0[2]];
      root.position.set(base.x + d[0] * cy + d[2] * sy, base.y, base.z - d[0] * sy + d[2] * cy);
      for (const b of sim.world.bodies) { const g = groups[b.part.key]; if (!g) continue; g.position.set((b.x[0] - d[0]) / s, b.x[1] / s, (b.x[2] - d[2]) / s); g.quaternion.set(b.q[0], b.q[1], b.q[2], b.q[3]); }
    }
    // wiatr w punkcie ramy: pogoda + trąba i cyklon (świat) → układ maszyny
    function windLocal() {
      if (world.weatherWind) world.weatherWind(ww); else ww[0] = ww[1] = ww[2] = 0;
      const p = root.position;
      if (world.windAt) world.windAt(p.x, p.y + 1, p.z, wt); else wt[0] = wt[1] = wt[2] = 0;
      const x = ww[0] + wt[0], z = ww[2] + wt[2];
      wind[0] = x * cy - z * sy; wind[1] = ww[1] + wt[1]; wind[2] = x * sy + z * cy;
      return wind;
    }
    build();
    const rpm = () => -sim.state.omega * 60 / (2 * Math.PI);
    return {
      state: {},
      step(dt) {
        acc += Math.min(0.1, dt); let n = 0;
        while (acc >= H && n < MAX_STEPS) { sim.step(H, windLocal()); acc -= H; n++; }
        if (acc > H) acc = H;
        sync();
      },
      hud: () => ({ speed: 0, unit: '', throttle: 0, machine: [[tl('wiatr', 'wind'), `${Math.hypot(wind[0], wind[2]).toFixed(1)} m/s`], [tl('wał', 'shaft'), `${Math.round(rpm())} ${tl('obr/min', 'rpm')}`], [tl('marsz', 'walk'), `${sim.state.speed.toFixed(2)} m/s`]] }),
      signals: () => { const v = Math.abs(sim.frame.v[0]);   // prędkość ramy — także zaraz po wczytaniu, przed pierwszym krokiem
        walking = v > (walking ? 0.1 : 0.2); return { walking }; },
      reset() {
        root.position.copy(base);
        for (const [key, s] of start) { const g = groups[key]; g.position.copy(s.p); g.quaternion.copy(s.q); }
      },
      // zapis gry: położenie, obrót i prędkości wszystkich brył (styki z gruntem liczą się od nowa w każdym podkroku)
      save: () => ({ x0: x0.slice(), b: sim.world.bodies.map((b) => [...b.x, ...b.q, ...b.v, ...b.w].map((v) => +v.toPrecision(9))), walking }),
      load(d) {
        const B = sim.world.bodies;
        const rows = d && bodyRows(d.b, B.length); if (!rows) return;
        rows.forEach((r, i) => { const b = B[i]; for (let j = 0; j < 3; j++) { b.x[j] = b.px[j] = r[j]; b.v[j] = r[7 + j]; b.w[j] = r[10 + j]; } for (let j = 0; j < 4; j++) b.q[j] = b.pq[j] = r[3 + j]; });   // w miejscu: świat brył trzyma te tablice
        if (Array.isArray(d.x0) && d.x0.length === 3 && d.x0.every(Number.isFinite)) x0 = d.x0.slice();
        walking = !!d.walking; acc = 0; sim.state.speed = sim.frame.v[0]; sync();
      },
      // dla AI i testów: obroty wału, prędkość i droga marszu, stopy na gruncie, rozjazd sworzni, wiatr w układzie maszyny
      info: () => ({ rpm: rpm(), speed: sim.state.speed, dist: sim.state.dist, feet: sim.state.feet, gap: sim.state.gap, wind: wind.slice() }),
    };
  },
};
