// Model doctor — ludzie z bryłą na kościach: Człowiek III (js/models/human/real.js) zamrożony w pozie jako zwykłe siatki
// (doktor nie bada skóry na kościach), z bliska i w wersji dalekiej. Dane są w plikach, więc model ma load(), na które strona czeka przed
// budową. Pasma włosów i niewidoczne pomoce (cień fryzury, kapsuła wskazywania) to nie bryły modelu — pominięte.
import * as THREE from '../../../vendor/three/three.module.js';
import { countDraw } from './common.js';
import { loadReal } from '../../../js/models/human/real.js';

const SKIP = (m) => m.name.startsWith('hair-') || m.name === 'pick';
function frozen(detail, state) {
  const c = window.LifeKit.build('humanReal', {}, { detail }); c.animate(0.3, 1 / 60, { lively: false, layers: {}, ...state }); c.group.updateMatrixWorld(true);
  const measured = countDraw(c.group), root = new THREE.Group(), list = []; root.name = c.group.name; c.group.traverse((m) => { if (m.isMesh && !SKIP(m)) list.push(m); });
  for (const src of list) {
    const g = new THREE.BufferGeometry(), n = src.geometry.attributes.position.count, p = new Float32Array(n * 3), v = new THREE.Vector3(); if (src.skeleton) src.skeleton.update();
    for (let i = 0; i < n; i++) src.getVertexPosition(i, v).applyMatrix4(src.matrixWorld).toArray(p, i * 3);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); if (src.geometry.attributes.uv) g.setAttribute('uv', src.geometry.attributes.uv.clone()); g.setIndex(src.geometry.index.clone()); g.computeVertexNormals();
    const m = new THREE.Mesh(g, src.material); m.name = src.name || (src.material.name || 'eye'); root.add(m);
  }
  root.updateMatrixWorld(true);
  return { root, measured, opts: { ground: 0, planeEps: 0.0002 }, dispose: () => c.dispose() };
}
const one = (id, label, detail, state) => ({ id, label, sub: 'land · LifeKit', family: 'human', load: loadReal, build: () => frozen(detail, state) });
export const models = [
  one('human/real', 'Człowiek III (stoi)', 1, { gait: 'idle' }),
  one('human/real-tpose', 'Człowiek III (ręce w bok)', 1, { gait: 'tpose' }),
  one('human/real-far', 'Człowiek III (wersja daleka)', 0.5, { gait: 'idle' }),
];
