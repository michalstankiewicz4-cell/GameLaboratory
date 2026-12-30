// Planeta — kilka wypieczonych modeli na jednym kawałku gruntu (js/start/globe/models/group.js): laboratoria, które łączą kilka gatunków.
//   { model: 'group', soil: 'grass', bins: [[plik z assets/globe/, x, z, obrót w stopniach, skala, wysokość], …] }
import { THREE } from './parts.js';
import { mesh } from './baked.js';
import { ground, TOP } from './ground.js';

export async function build({ R, soil, ground: gr, bins }) {
  const G = new THREE.Group(); if (soil) G.add(ground(soil, R, gr));
  let height = 0;
  for (const [bin, x, z, turn = 0, k = 1, y = 0] of bins) {
    const m = await mesh(bin); m.geometry.computeBoundingBox();
    m.position.set(x, (soil ? TOP : 0) + y, z); m.rotation.y = turn * Math.PI / 180; m.scale.setScalar(k); G.add(m);
    height = Math.max(height, m.position.y + m.geometry.boundingBox.max.y * k);
  }
  return { group: G, height };
}
