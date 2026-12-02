// Układ placu sceny „Złomowisko” — z gry Złomowisko (repo Trash, js/world/yard.js i stacks.js): środek placu w (0, 0, 0),
// brama od strony +z. Położenie obiektu sceny to spód modelu (prefabrykaty junkyard/…): platforma i ogrodzenie mają
// fundament i słupki w gruncie (spód 0,18 m i 0,35 m pod ziemią — model jak w grze, z początkiem na poziomie gruntu),
// maszyny stoją na wierzchu platformy (TOP = 0,56 m), pojazd 5 cm nad gruntem. Obrót w stopniach.
// Wspólne dla sceny (editor/js/scenes/junkyard.js) i generatora stert (tools/junkyard-piles.mjs).
const TOP = 0.56;   // wierzch platformy (platform.TOP w grze)
export const PLACES = {
  platform: { pos: [0, -0.182, 0] },
  fence: { pos: [0, -0.35, 0] },
  'furnace-paper': { pos: [-9.6, TOP, -5.6] },
  'can-crusher': { pos: [-2.6, TOP, -6.4] },
  'metal-crusher': { pos: [6.4, TOP, -4.6] },
  'induction-furnace': { pos: [-7.5, TOP, 2.4] },
  'casting-line': { pos: [-7.5, TOP, 3.02] },   // przy piecu indukcyjnym (z + 0,62 m), jak w grze
  buyback: { pos: [-12, 0, 33] },
  'grapple-truck': { pos: [11, 0.05, 19] },     // przodem do wolnego placu przy bramie (rampa na platformę: x = 0)
  player: { pos: [2, 0, 31] },
};
// stosy wokół platformy, na gruncie: środek [x, z]; mixed — stos mieszany
export const STACK_KINDS = ['tire-car', 'tire-bike', 'tire-tractor', 'can', 'can-crushed', 'pot', 'newspapers', 'box', 'barrel'];
export const STACK_SPOTS = {
  'tire-car': [-20, -14], 'tire-bike': [-21, 0], 'tire-tractor': [-22, 14], can: [20, -14], 'can-crushed': [21, 0],
  pot: [20, 13], newspapers: [-6, -18], box: [6, -18], barrel: [18, 25], mixed: [-3, 24],
};
