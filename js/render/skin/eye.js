// Oko — materiał gałki ocznej: tęczówka leży w głębi za rogówką (nie jest namalowana na powierzchni). Promień patrzenia
// załamuje się na rogówce (współczynnik cieczy wodnistej 1,336) i trafia w płaszczyznę tęczówki, więc przy patrzeniu
// z boku źrenica przesuwa się jak w prawdziwym oku. Włókna tęczówki naciągają się, gdy źrenica się zmienia; ciemniejszy
// rąbek, jaśniejszy kołnierzyk wokół źrenicy, białko z żyłkami ku brzegom. Mokra powierzchnia: warstwa clearcoat.
// Wymiary: gałka 24 mm, tęczówka 12 mm, źrenica 2–8 mm.
// makeEye({ iris: '#5b3a1d', pupil: 4, seed: 1, size: 0.5, shade: 0 }) → MeshPhysicalMaterial; siatka: kula o środku w (0, 0, 0), biegun oka w +Z,
//   promień dowolny; size — promień tęczówki względem promienia kuli (0,5: gałka 24 mm); shade — cień powiek na gałce (0…1); pupilOf(material, mm) — zmiana średnicy źrenicy bez przeliczania shadera (2…8 mm)
// pupilFor(lux) → mm — średnica źrenicy przy danym oświetleniu (Moon i Spencer 1944; luminancja z białej ściany: lux · 0,8 / π)
import * as THREE from '../../../vendor/three/three.module.js';

export const PUPIL = [2, 8];
const clampP = (mm) => Math.max(PUPIL[0], Math.min(PUPIL[1], mm));
export const pupilFor = (lux) => { const L = Math.max(1e-6, lux * 0.8 / Math.PI); return clampP(4.9 - 3 * Math.tanh(0.4 * Math.log10(L * 0.314))); };   // cd/m² → mililamberty

const HEAD = /* glsl */`
varying vec3 vEyeP, vEyeV; uniform vec3 eyeIris; uniform float eyePupil, eyeSeed, eyeSize, eyeShade; uniform vec2 eyeLid;
float eyeH(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// szum zawinięty w kącie (okres n), ciągły dookoła tęczówki
float eyeN(float a, float r, float n){ a *= n; vec2 i = vec2(floor(a), floor(r)), f = vec2(fract(a), fract(r)); f = f * f * (3.0 - 2.0 * f);
  #define EH(ox, oy) eyeH(vec2(mod(i.x + ox, n) + eyeSeed * 17.0, i.y + oy))
  return mix(mix(EH(0.0, 0.0), EH(1.0, 0.0), f.x), mix(EH(0.0, 1.0), EH(1.0, 1.0), f.x), f.y); }
`;
const COLOR = /* glsl */`
{
  vec3 e = normalize(vEyeP), v = normalize(vEyeV);
  // załamanie na rogówce i trafienie w płaszczyznę tęczówki (promień gałki = 1; tęczówka 0,5 leży w głębi 0,80)
  float rim = sqrt(1.0 - eyeSize * eyeSize), deep = rim - 0.132 * eyeSize;   // brzeg tęczówki na kuli i jej płaszczyzna w głębi
  vec3 q = e; float front = smoothstep(deep, deep + 0.09 * eyeSize, e.z);
  if (e.z > 0.5) { vec3 t = refract(-v, e, 1.0 / 1.336); if (t.z < -0.05) q = e + t * ((e.z - deep) / -t.z); }
  float r = length(q.xy) / eyeSize, a = atan(q.y, q.x) / 6.2831853 + 0.5, pu = eyePupil / 12.0;
  float k = clamp((r - pu) / (1.0 - pu), 0.0, 1.0);                       // 0 — brzeg źrenicy, 1 — brzeg tęczówki
  float fib = eyeN(a, k * 2.5, 90.0) * 0.55 + eyeN(a, k * 5.0 + 7.0, 210.0) * 0.45, crypt = eyeN(a, k * 3.0 + 3.0, 22.0);
  vec3 ir = eyeIris * mix(0.5, 1.55, fib * fib * 1.3) * mix(0.72, 1.1, smoothstep(0.25, 0.75, crypt));
  float col = exp(-pow((k - 0.26 - 0.05 * eyeN(a, 1.0, 18.0)) / 0.10, 2.0));  // kołnierzyk: cieplejszy i jaśniejszy
  ir = mix(ir, (eyeIris + vec3(0.10, 0.055, 0.015)) * (0.9 + 0.9 * fib), col * 0.55);
  ir *= mix(1.0, 0.28, smoothstep(0.80, 1.0, k)) * mix(0.55, 1.0, smoothstep(0.0, 0.07, k));   // rąbek i brzeg źrenicy
  float aa = max(fwidth(r), 0.012);
  ir = mix(vec3(0.0035), ir, smoothstep(pu - aa, pu + aa, r));
  // białko: cieplejsze i różowsze ku brzegom, cienkie żyłki
  float side = (1.0 - smoothstep(-0.15, 0.8, e.z)), an = atan(e.y, e.x) / 6.2831853 + 0.5;
  vec3 sc = mix(vec3(0.80, 0.77, 0.72), vec3(0.70, 0.48, 0.42), side * 0.55);
  float vein = pow(1.0 - abs(eyeN(an + 0.012 * eyeN(an, e.z * 9.0, 40.0), e.z * 1.7, 26.0) * 2.0 - 1.0), 14.0);
  sc = mix(sc, vec3(0.55, 0.12, 0.10), vein * (1.0 - smoothstep(0.2, 0.75, e.z)) * 0.5);
  diffuseColor.rgb = mix(sc, ir, front * (1.0 - smoothstep(0.98, 1.04, r)));
  // cień powiek i kącików: najmocniejszy pod górną powieką (w promieniach tęczówki od środka oka)
  // (powieki nie obracają się z okiem: eyeLid — wzrok w górę w radianach i przymknięcie)
  vec2 w = vec2(e.x, e.y + eyeLid.x) / eyeSize; w.y += eyeLid.y * 0.8; float lid = (1.0 - smoothstep(-0.5, 0.95, w.y)) * 0.9 + 0.1; lid *= mix(0.55, 1.0, smoothstep(-1.15, -0.6, w.y)) * mix(0.45, 1.0, 1.0 - smoothstep(1.2, 2.5, abs(w.x)));
  diffuseColor.rgb *= mix(1.0, lid * 0.8, eyeShade);
}
`;

// uniformy należą do materiału: zwykłe skopiowanie userData nie robi z materiału oka
const eyes = new WeakMap();
export function makeEye({ iris = '#5b3a1d', pupil = 4, seed = 1, size = 0.5, shade = 0 } = {}) {
  const u = { eyeIris: { value: new THREE.Color(typeof iris === 'string' && /^#[0-9a-f]{6}$/i.test(iris) ? iris : '#5b3a1d') }, eyePupil: { value: clampP(Number.isFinite(pupil) ? pupil : 4) }, eyeSeed: { value: Number.isFinite(seed) ? seed % 97 : 1 }, eyeSize: { value: Number.isFinite(size) ? Math.max(0.2, Math.min(0.6, size)) : 0.5 }, eyeShade: { value: Number.isFinite(shade) ? Math.max(0, Math.min(1, shade)) : 0 }, eyeLid: { value: new THREE.Vector2() } };
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.38, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, specularIntensity: 0.15, envMapIntensity: 0.45 });   // odbija rogówka; połowę otoczenia zasłaniają powieki i brwi
  m.name = 'eye'; m.userData.eye = u; eyes.set(m, u);
  // kopia z własnym shaderem i własną źrenicą (Material.clone nie przenosi onBeforeCompile)
  m.clone = function () { const c = makeEye({ pupil: u.eyePupil.value, seed: u.eyeSeed.value, size: u.eyeSize.value, shade: u.eyeShade.value }), own = c.userData.eye; own.eyeIris.value.copy(u.eyeIris.value); c.copy(this); c.userData.eye = own; return c; };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEyeP, vEyeV;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vEyeP = position; vEyeV = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz - position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <color_fragment>', '#include <color_fragment>\n' + COLOR);
  };
  m.customProgramCacheKey = () => 'gameLabEye';
  return m;
}
export function pupilOf(material, mm) {
  const u = material && eyes.get(material);
  if (!u) throw new Error('pupilOf: a material from makeEye (or its clone())');
  if (!Number.isFinite(mm)) throw new Error('pupilOf: the pupil diameter in millimetres, 2…8');
  return (u.eyePupil.value = clampP(mm));
}
