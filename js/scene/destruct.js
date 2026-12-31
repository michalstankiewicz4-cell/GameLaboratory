// Zniszczenie w scenie (zachowanie „destruct”, środowisko ląd): budynki z części (rodzina houses — HouseKit i budynki
// Warszawy z części) w jednym świecie DestructKit na scenę (js/behaviors/land/destruct/world.js). Silnik, wspólny dla
// edytora (▶ Graj) i gier. Trąba powietrzna / tornado z pogody sceny (stage.tornado, stage.windAt) niszczy części
// w promieniu 3 rdzeni, a lekkie odłamki unosi; część bez podparcia spada. Do pierwszego uszkodzenia widać model
// prefabrykatu (houseModel z js/models/houses/house-model.js albo budynek CityKit), potem części świata (onReveal chowa model).
//   createSceneDestruct({ scene, groundAt, windAt, tornado, items }) → { addHouse(house, built, { x, y, z, rot | quat, scale, id }), hud(bld), frame(dt), stop() }
//   destructBehavior                       wpis zachowania dla js/scene/behaviors.js (BEHAVIORS.destruct)
// Opis: docs/scene/README.md („Zniszczenie w scenie”).
import * as THREE from '../../vendor/three/three.module.js';
import { createWorld } from '../behaviors/land/destruct/world.js';
import { scaleHouse } from '../models/houses/housekit.js';

const D2R = Math.PI / 180;
// ile budynku zniszczono, 0…1 (linia stanu i sygnały reguł)
const goneShare = (bld) => (bld.vol0 > 0 ? Math.max(0, Math.min(1, bld.volGone / bld.vol0)) : 0);
// pełny obrót obiektu sceny, w tej samej kolejności osi co model (js/engine/world.js)
const turnOf = (o) => { const r = Array.isArray(o.rot) ? o.rot : [0, 0, 0]; return new THREE.Quaternion().setFromEuler(new THREE.Euler((r[0] || 0) * D2R, (r[1] || 0) * D2R, (r[2] || 0) * D2R, 'YXZ')).toArray(); };

// items — wspólny świat brył sceny (js/behaviors/land/items.js): odłamki są w nim jak przedmioty; krok liczy gra przed frame()
export function createSceneDestruct({ scene, groundAt, windAt, tornado, items = null }) {
  const world = createWorld(scene, { ground: (x, z) => { const h = groundAt(x, z); return h == null ? 0 : h; }, wind: (x, y, z, out) => windAt(x, y, z, out), items });
  const shown = new Map();   // budynek świata → { built: prefabrykat, was: jego widoczność sprzed schowania (null — nie był chowany) }
  world.onReveal((bld) => { const r = shown.get(bld); if (r && r.was === null) { r.was = r.built.root.visible; r.built.root.visible = false; } });
  return {
    world,
    // położenie i skala jak model prefabrykatu w świecie (obj.pos, obj.scale) — części i odłamki tam, gdzie był model
    addHouse(house, built, { x = 0, y = null, z = 0, rot = 0, quat = null, scale = 1, id = null } = {}) { const bld = world.addHouse(scaleHouse(house, scale), { x, y, z, rot, quat, hidden: true, id }); shown.set(bld, { built, was: null }); return bld; },
    // linia stanu: ile części stoi i ile budynku zniszczono
    hud(bld) {
      const intact = bld.parts.filter((p) => p.state === 'intact').length;
      return [['parts', `${intact}/${bld.parts.length}`], ['destroyed', `${Math.round(100 * goneShare(bld))}%`]];
    },
    frame(dt) {
      const T = tornado();
      world.tornadoDamage(T, windAt, dt);   // DestructKit: części w promieniu 3 rdzeni, gruz się budzi
      if (dt > 0) world.update(dt);
    },
    stop() { world.dispose(); for (const r of shown.values()) if (r.was !== null) r.built.root.visible = r.was; shown.clear(); },
  };
}

export const destructBehavior = {
  label: 'Destruction (breaks as it is built)', labelPl: 'Zniszczenie (pęka tak, jak jest zbudowany)', env: 'land', throttle: [0, 0], lodFree: true,
  signals: ['damaged', 'collapsed'],   // reguły gry: pękła pierwsza część; zniszczona co najmniej połowa budynku
  fits: (prefabId) => prefabId.startsWith('houses/'),
  keys: 'the tornado from the scene\'s weather breaks it', keysPl: 'niszczy go tornado z pogody sceny',
  // world.destruct — wspólny świat zniszczeń sceny (createSceneDestruct; tworzy go gra przy pierwszym budynku)
  create(obj, built, world) {
    const k = built.kit || {}, D = world.destruct; if (!k.house || !D) return null;
    const bld = D.addHouse(k.house, built, { x: obj.pos[0], y: obj.pos[1], z: obj.pos[2], quat: turnOf(obj), scale: obj.scale > 0 ? obj.scale : 1, id: obj.id });
    return { state: {}, step() {}, hud: () => ({ speed: 0, unit: '', throttle: 0, machine: D.hud(bld) }), reset() {},
      signals: () => ({ damaged: bld.parts.some((p) => p.state !== 'intact'), collapsed: goneShare(bld) >= 0.5 }) };
  },
};
