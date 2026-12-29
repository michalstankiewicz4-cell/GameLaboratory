// Głębia (parallax occlusion mapping): wzrok idzie krokami w głąb wzoru, aż trafi na jego wysokość — fuga ma dno, a brzeg
// cegły ją zasłania. Głębokość w metrach. Obrys modelu się nie zmienia.
export default {
  id: 'depth', group: 'relief', label: 'Depth (parallax)', note: 'The joints are really deep and the edges hide what is behind them. Reads the texture once per step.', needs: 'maps',
  fields: { depth: { label: 'Depth', type: 'range', min: 0, max: 0.2, step: 0.005, def: 0.04, unit: ' m' }, steps: { label: 'Steps', type: 'range', min: 8, max: 64, step: 4, def: 24 } },
  uniforms: () => ({ skDepth: { value: 0.04 }, skSteps: { value: 24 } }),
  glsl: { head: 'uniform float skDepth, skSteps;', march: `vec2 skMarch(vec2 q, vec3 T, vec3 B, vec3 N, vec3 V) {
  float nv = dot(N, V); vec3 side = V - N * nv; nv = max(nv, 0.12);   // pod bardzo ostrym kątem krócej: bez smug
  vec2 d = -vec2(dot(side, T) / max(dot(T, T), 1e-9), dot(side, B) / max(dot(B, B), 1e-9)) / nv * skDepth;
  float n = ceil(mix(skSteps, skSteps * 0.4, nv)), st = 1.0 / n, t = 0.0, h = 1.0 - skHeight(q), was = h;
  for (int i = 0; i < 64; i++) { if (t >= h || float(i) >= n) break; t += st; was = h; h = 1.0 - skHeight(q + d * t); }
  if (t == 0.0) return q;
  float a = was - (t - st), b = t - h; return q + d * (t - st + st * clamp(a / max(a + b, 1e-5), 0.0, 1.0));
}` },
  apply(m, v, U) { U.skDepth.value = v.depth; U.skSteps.value = v.steps; },
};
