// Ukrywanie powtórzeń: płaszczyzna w trójkątach, każdy wierzchołek bierze kafelek w innym miejscu, a między nimi obraz
// się miesza (teksturowanie stochastyczne: Heitz i Neyret 2018; ostre wagi — Mikkelsen 2022). Wzory z fugami przesuwają
// się o całe cegły, płyty czy deski, więc fugi zostają na miejscu.
import { period } from './pattern.js';
export default {
  id: 'norepeat', group: 'uv', label: 'Hide the repeats', note: 'Every spot takes the tile from another place, so a big wall does not look copied. Three reads instead of one.', needs: 'maps',
  fields: { cells: { label: 'Patches per tile', type: 'range', min: 0.3, max: 4, step: 0.1, def: 1.2 }, edge: { label: 'Sharp joins', type: 'range', min: 1, max: 12, step: 0.5, def: 6 } },
  uniforms: () => ({ skCellN: { value: 1 }, skEdge: { value: 6 }, skSnap: { value: [0, 0] } }),
  glsl: { head: 'uniform float skCellN, skEdge; uniform vec2 skSnap;', cells: `vec2 skHash(vec2 p) {
  vec3 a = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); a += dot(a, a.yzx + 33.33); vec2 h = fract((a.xx + a.yz) * a.zy);
  return vec2(skSnap.x > 0.0 ? floor(h.x / skSnap.x) * skSnap.x : h.x, skSnap.y > 0.0 ? floor(h.y / skSnap.y) * skSnap.y : h.y);
}
void skCells(vec2 q) {
  vec2 s = mat2(1.0, 0.0, -0.57735027, 1.15470054) * (q * skCellN), b = floor(s); vec3 t = vec3(fract(s), 0.0); t.z = 1.0 - t.x - t.y;
  float f = step(0.0, -t.z), g = 2.0 * f - 1.0; skW = pow(max(vec3(-t.z * g, f - t.y * g, f - t.x * g), 0.0), vec3(skEdge)); skW /= skW.x + skW.y + skW.z;
  skO[0] = skHash(b + f); skO[1] = skHash(b + vec2(f, 1.0 - f)); skO[2] = skHash(b + vec2(1.0 - f, f));
}` },
  apply(m, v, U, d) { U.skCellN.value = v.cells; U.skEdge.value = v.edge; U.skSnap.value = d.blocks.pattern.on ? period(d.blocks.pattern) : [0, 0]; },
};
