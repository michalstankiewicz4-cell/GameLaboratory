// Model doctor — zegarek WatchKit (js/models/watch/, laboratorium zegarmistrza): każda część mechanizmu ETA/Unitas
// 6497-1 osobno (w położeniu złożonym, w układzie mechanizmu), cały mechanizm bez koperty, koperta z koronką
// i stanowisko zegarmistrza (stół, mata, podstawka). Wymiary w metrach — części od ułamka milimetra.
import * as THREE from '../../../vendor/three/three.module.js';
import { countDraw } from './common.js';
import { buildMovement } from '../../../js/models/watch/parts.js';
import { watchBench } from '../../../js/models/watch/bench.js';

let MV = null;
const movement = () => (MV = MV || buildMovement());
// kopia części (siatki dzielą geometrię i materiały z mechanizmem) w układzie mechanizmu
// (oś z mechanizmu — pion, jak na stole: doktor patrzy w górę wzdłuż y)
function partRoot(ids, name) {
  const root = new THREE.Group(); root.name = name; const mv = movement(); root.rotation.x = -Math.PI / 2;
  for (const id of ids) { const o = mv.byId[id].obj.clone(true); o.position.copy(mv.byId[id].home.position); o.quaternion.copy(mv.byId[id].home.quaternion); root.add(o); }
  return root;
}
const IDS = () => movement().parts.map((p) => p.id);
export const models = [
  ...['mainplate', 'settingLever', 'windingPinion', 'slidingPinion', 'stem', 'yoke', 'yokeSpring', 'settingWheel', 'interSetting', 'minuteWheel', 'jumper', 'escape', 'third', 'fourth', 'centre', 'trainBridge', 'barrel', 'barrelBridge', 'crownWheel', 'clickSpring', 'click', 'ratchet', 'cannon', 'fork', 'palletBridge', 'balance', 'balanceCock', 'hourWheel', 'dial', 'hourHand', 'minuteHand', 'secondHand', 'case', 'crownKnob'].map((id) => ({
    id: `watch/${id}`, label: `6497 — ${id}`, sub: 'watchmaker · WatchKit', family: 'watch',
    build: () => { const root = partRoot([id], id); return { root, measured: countDraw(root), opts: {} }; },
  })),
  { id: 'watch/movement', label: 'ETA/Unitas 6497-1 — movement (no case)', sub: 'watchmaker · WatchKit', family: 'watch',
    build: () => { const root = partRoot(IDS().filter((id) => id !== 'case' && id !== 'crownKnob'), 'movement'); return { root, measured: countDraw(root), opts: {} }; } },
  { id: 'watch/bench', label: 'Watchmaker bench', sub: 'watchmaker · WatchKit', family: 'watch',
    build: () => { const root = watchBench({ room: false }).group; return { root, measured: countDraw(root), opts: { ground: 0 } }; } },
];
