// Wspólny kawałek shadera StackKit: skąd bierze się barwa, wzniesienie i normalna w pikselu. Klocki układu (uv, mapowanie
// z trzech stron, ukrywanie powtórzeń, głębia) podmieniają funkcje o stałych nazwach; bez klocka jest wersja najprostsza.
//   skUv(q)                układ kafelków: obrót, rozciągnięcie, przesunięcie
//   skCells(q)             do trzech przesunięć kafelka i ich wagi (skO, skW)
//   skMarch(q, T, B, N, V) miejsce, w które trafia wzrok w głąb wzoru
//   skMap(P, N, V)         złożenie: jedna płaszczyzna według UV modelu albo trzy
// q — położenie w kafelkach (metry UV podzielone przez kafelek), T i B — ile metrów ma krok q (układ kamery).
const HEAD = (c) => `
uniform sampler2D skColor, skNormal, skOrm; uniform float skTile;
varying vec2 vSkUv; varying vec3 vSkPos; varying vec3 vSkNrm;
struct SkPoint { vec3 color; vec3 normal; vec3 orm; float height; };
SkPoint sk; vec2 skDx, skDy; vec3 skT, skB;
${c.cells ? 'vec3 skW; vec2 skO[3];' : ''}
${c.head}
${c.uv || 'vec2 skUv(vec2 q) { return q; }'}
${c.cells || 'void skCells(vec2 q) {}'}
vec4 skTap(sampler2D t, vec2 q) {
${c.cells ? '  vec4 s = vec4(0.0); for (int i = 0; i < 3; i++) if (skW[i] > 0.004) s += skW[i] * textureGrad(t, q + skO[i], skDx, skDy); return s;' : '  return textureGrad(t, q, skDx, skDy);'}
}
float skHeight(vec2 q) { return skTap(skNormal, q).a; }
${c.march || 'vec2 skMarch(vec2 q, vec3 T, vec3 B, vec3 N, vec3 V) { return q; }'}
${c.bump ? '' : 'const float skBump = 0.0;'}
// jedna płaszczyzna: kierunki z pochodnych, głębia, odczyt map
SkPoint skPlane(vec2 q, vec3 P, vec3 N, vec3 V) {
  skDx = dFdx(q); skDy = dFdy(q); vec3 px = dFdx(P), py = dFdy(P); float det = skDx.x * skDy.y - skDx.y * skDy.x;
  float k = abs(det) > 1e-14 ? 1.0 / det : 0.0;
  vec3 T = (px * skDy.y - py * skDx.y) * k, B = (py * skDx.x - px * skDy.x) * k;
  skT = dot(T, T) > 1e-12 ? normalize(T) : vec3(1.0, 0.0, 0.0); skB = dot(B, B) > 1e-12 ? normalize(B) : vec3(0.0, 1.0, 0.0);
  skCells(q); if (k != 0.0) q = skMarch(q, T, B, N, V);
  vec4 n = skTap(skNormal, q); vec2 t = (n.xy * 2.0 - 1.0) * skBump;
  return SkPoint(skTap(skColor, q).rgb, normalize(skT * t.x + skB * t.y + N * max(n.z * 2.0 - 1.0, 0.05)), skTap(skOrm, q).rgb, n.a);
}
${c.map || 'void skMap(vec3 P, vec3 N, vec3 V) { sk = skPlane(skUv(vSkUv / skTile), P, N, V); }'}
`;

const swap = (src, from, to) => { if (!src.includes(from)) throw new Error('StackKit: shader Three.js bez ' + from); return src.replace(from, () => to); };

/** Dopisuje shader klocków do materiału m. Bez map i bez klocków z kodem materiał zostaje zwykły. */
export function surface(m, list, U, maps, key, d) {
  const part = (k) => list.map((b) => b.glsl && (typeof b.glsl === 'function' ? b.glsl(d.blocks[b.id]) : b.glsl)[k]).filter(Boolean), one = (k) => part(k).join('\n');
  const c = { head: one('head'), uv: one('uv'), cells: one('cells'), march: one('march'), map: one('map'), bump: list.some((b) => b.id === 'bumps') }, emissive = one('emissive'), radiance = one('radiance'), ao = one('ao');
  const turned = list.some((b) => b.id === 'uv' || b.id === 'triplanar');   // wzór ma inny kierunek niż styczne modelu
  if (!maps && !radiance) return m;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U); let f = sh.fragmentShader;
    if (maps) {
      sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec2 vSkUv; varying vec3 vSkPos; varying vec3 vSkNrm;'), '#include <begin_vertex>', '#include <begin_vertex>\n  vSkUv = uv; vSkPos = position; vSkNrm = normal;');
      f = swap(f, '#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + HEAD(c));
      f = swap(f, '#include <map_fragment>', '  skMap(-vViewPosition, normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0), normalize(vViewPosition)); diffuseColor.rgb = sk.color;');
      f = swap(f, '#include <roughnessmap_fragment>', '  float roughnessFactor = sk.orm.g;');
      f = swap(f, '#include <metalnessmap_fragment>', '  float metalnessFactor = sk.orm.b;');
      f = swap(f, '#include <normal_fragment_maps>', '  normal = sk.normal;\n  #if defined( USE_ANISOTROPY )' + (turned ? '' : ' && ! defined( USE_TANGENT )') + '\n  tbn[0] = skT; tbn[1] = skB;\n  #endif');
      if (emissive) f = swap(f, '#include <emissivemap_fragment>', emissive);
      if (ao) f = swap(f, '#include <aomap_fragment>', ao);
    } else if (one('head')) f = swap(f, '#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + list.filter((b) => b.needs !== 'maps' && b.glsl).map((b) => (typeof b.glsl === 'function' ? b.glsl(d.blocks[b.id]) : b.glsl).head || '').join('\n'));
    if (radiance) f = swap(f, '#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + radiance);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'stack|' + key;
  return m;
}
