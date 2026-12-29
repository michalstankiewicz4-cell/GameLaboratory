// Mapowanie bez UV modelu: wzór rzucony z trzech stron (x, y, z) i zmieszany według kierunku ściany.
export default {
  id: 'triplanar', group: 'uv', label: 'Without the model UV', note: 'Projects the pattern from three sides: no stretching on models without a good UV. Three times as many texture reads.', needs: 'maps',
  fields: { sharp: { label: 'Sharp edges', type: 'range', min: 1, max: 16, step: 0.5, def: 10 } },
  uniforms: () => ({ skSharp: { value: 10 } }),
  glsl: { head: 'uniform float skSharp;', map: `void skMap(vec3 P, vec3 N, vec3 V) {
  vec3 w = pow(abs(normalize(vSkNrm)), vec3(skSharp)); w /= w.x + w.y + w.z; w = max(w - 0.02, 0.0); w /= w.x + w.y + w.z;
  vec2 qx = skUv(vSkPos.zy / skTile), qy = skUv(vSkPos.xz / skTile), qz = skUv(vSkPos.xy / skTile);
  // pochodne muszą się liczyć w każdym pikselu, więc trzy płaszczyzny zawsze
  SkPoint a = skPlane(qx, P, N, V); vec3 ta = skT, ba = skB; SkPoint b = skPlane(qy, P, N, V); vec3 tb = skT, bb = skB; SkPoint c = skPlane(qz, P, N, V);
  if (w.x > max(w.y, w.z)) { skT = ta; skB = ba; } else if (w.y > w.z) { skT = tb; skB = bb; }
  sk = SkPoint(a.color * w.x + b.color * w.y + c.color * w.z, normalize(a.normal * w.x + b.normal * w.y + c.normal * w.z), a.orm * w.x + b.orm * w.y + c.orm * w.z, a.height * w.x + b.height * w.y + c.height * w.z);
}` },
  apply(m, v, U) { U.skSharp.value = v.sharp; },
};
