// Trąba gracza w scenie (prefabrykat weather/tornado i zachowanie „tornado”, środowisko ląd; z gry Tornado.io): gracz
// steruje małą trąbą powietrzną, która rośnie od tego, co zje (js/behaviors/land/tornado-player.js). Trąba to trąba
// sceny bazowej (stage.tornadoControl — wygląd i wiatr), więc jej wiatr dostają światy brył sceny: budynki z części
// (zachowanie „zniszczenie”, js/scene/destruct.js — wiatr kruszy części), przedmioty złomowiska (zachowanie „przedmiot”),
// odłamki; drzewa sceny (rodzina plants) wyrywa i nosi. W ▶ Graj: W A S D — ruch względem kamery, lewy przycisk myszy —
// rzut najcięższą niesioną rzeczą w cel pod kursorem (budynek albo grunt).
//   buildTornadoMarker() → { root, kit }   prefabrykat: znacznik w edytorze (w grze schowany — widać trąbę)
//   tornadoBehavior                       wpis zachowania (BEHAVIORS.tornado)
// Opis: docs/scene/README.md („Trąba gracza”).
import * as THREE from '../../vendor/three/three.module.js';
import { createTornadoPlayer } from '../behaviors/land/tornado-player.js';

// język strony (przycisk języka na pasku menu): czytelnik HUD i czynności w ▶ Graj
const tl = (pl, en) => (((typeof window !== 'undefined' && window.LabMenu && window.LabMenu.LANG) || 'en') === 'pl' ? pl : en);

// znacznik w edytorze: półprzezroczysty lejek 8 m (miejsce startu trąby)
export function buildTornadoMarker() {
  const root = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 1, transparent: true, opacity: 0.55, depthWrite: false });
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 0.35, 8, 24, 1, true), mat); funnel.position.y = 4; root.add(funnel);
  const dust = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.35, 8, 24).rotateX(Math.PI / 2), mat); dust.position.y = 0.35; root.add(dust);
  return { root, kit: { marker: true }, dispose: () => { root.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); mat.dispose(); } };
}

export const tornadoBehavior = {
  label: 'Tornado you steer (grows by eating)', labelPl: 'Trąba gracza (rośnie od zjadania)', env: 'land', throttle: [-1, 1], lever: false, lodFree: true,
  signals: ['moving', 'holding'],   // reguły gry: trąba jedzie; niesie coś w wirze
  view: { dist: 26, height: 12 },   // kamera na starcie gry: za trąbą (play.js)
  fits: (prefabId) => prefabId === 'weather/tornado',
  keys: 'W A S D: move (relative to the camera) · left mouse button: throw the heaviest carried thing at the target',
  keysPl: 'W A S D: ruch (względem kamery) · lewy przycisk myszy: rzut najcięższą niesioną rzeczą w cel',
  create(obj, built, world) {
    if (!world.tornadoControl) return null;
    const SD = world.destruct, D = SD ? SD.world : null, root = built.root;   // świat zniszczeń sceny (js/scene/destruct.js)
    // drzewa sceny: obiekty roślin (wysokość i promień korony z PlantKit × skala)
    const trees = (world.objects || []).filter((o) => o.prefab.startsWith('plants/')).map((o) => {
      const b = world.builtOf && world.builtOf(o.id), k = b && b.kit; if (!b || !k || !(k.height > 0)) return null;
      const s = o.scale || 1;
      return { id: o.id, root: b.root, x: o.pos[0], z: o.pos[2], h: k.height * s, R: (k.radius || k.height * 0.25) * s, alive: true };
    }).filter(Boolean);
    const T = createTornadoPlayer({ control: world.tornadoControl, groundAt: world.groundAt, items: world.items, destruct: D, trees, x: obj.pos[0], z: obj.pos[2] });
    const P = T.P;
    for (const c of root.children) c.visible = false;   // znacznik edytora schowany — widać trąbę
    const fwd = new THREE.Vector3();
    return {
      state: P,
      step(dt, c) {
        // kierunek z klawiszy względem kamery: W — od kamery ku trąbie, D — w prawo
        const cam = world.cameraPos;
        fwd.set(P.x - (cam ? cam.x : P.x), 0, P.z - (cam ? cam.z : P.z + 1)); if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1); fwd.normalize();
        const f = c.throttle || 0, r = c.rudder || 0;
        T.step(dt, [fwd.x * f - fwd.z * r, fwd.z * f + fwd.x * r], world.camera);
        const g = world.groundAt(P.x, P.z);
        root.position.set(P.x, g == null ? 0 : g, P.z);
      },
      // mysz w grze: kliknięcie — rzut w punkt pod kursorem (gdy trąba coś niesie; inaczej kamera obraca się jak zwykle)
      pointer(type, origin, dir) {
        if (type === 'down') { if (!P.held.length) return false; T.throwAt(T.aimAt(origin, dir)); return true; }
        return true;
      },
      hud: () => ({ speed: Math.hypot(P.vx, P.vz) * 3.6, unit: 'km/h', machine: [['R', `${P.R.toFixed(1)} m`], [tl('wiatr', 'wind'), `${Math.round(22 + P.R * 4.5)} m/s`], [tl('zjedzone', 'eaten'), `${P.eaten} (${P.eatenMass < 1000 ? Math.round(P.eatenMass) + ' kg' : (P.eatenMass / 1000).toFixed(1) + ' t'})`], [tl('w wirze', 'carried'), `${P.held.length}/${T.cap}`]] }),
      signals: () => ({ moving: Math.hypot(P.vx, P.vz) > 0.5, holding: P.held.length > 0 }),
      save: (ctx) => T.save(ctx),
      load: (d, ctx) => T.load(d, ctx),
      reset() { T.reset(); for (const c of root.children) c.visible = true; },
    };
  },
};
