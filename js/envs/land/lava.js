// Lawa na terenie: wygląd i grunt (właściciel, 2027-01-02). Ile jej jest i jak gorąca, liczy js/envs/land/lava-flow.js; tu jest jej mapa
// dla shadera terenu (LandKit), żar z prawa Plancka i podniesiony grunt. Jeden GLSL dla obu rendererów. Liczby i założenia: docs/labs/land.md, „Volcano”.
//   lavaUniforms()     uniformy (wyłączone): tLava — podniesienie gruntu [m], prędkość x i z [m/s], temperatura skorupy [°C / 1000]
//   GLSL_LAVA          lavaAt(q) — q: miejsce na mapie terenu; lavaGlow(°C) — żar; lavaGround(…) — barwa, szorstkość i światło
//   VOLCANO_DEFAULTS, cleanVolcano(o) — ustawienia erupcji: rate — lawy m³/s, hours — ile godzin już trwa, pace — ile razy szybciej płynie,
//     gas — ciepło gazu z krateru [MW], ash — popiół 0…1. Erupcja na terenie: eruption.js
import * as THREE from '../../../vendor/three/three.module.js';

export const VOLCANO_DEFAULTS = { on: false, rate: 10, hours: 6, pace: 10, gas: 300, ash: 0.15 };
export const VOLCANO_RANGE = { rate: [0.5, 100], hours: [0, 48], pace: [0, 240], gas: [0, 5000], ash: [0, 1] };
export function cleanVolcano(o) {
  const s = o && typeof o === 'object' && !Array.isArray(o) ? o : {}, r = { ...VOLCANO_DEFAULTS, on: s.on === true };
  for (const [k, [a, b]] of Object.entries(VOLCANO_RANGE)) if (Object.hasOwn(s, k) && typeof s[k] === 'number' && Number.isFinite(s[k])) r[k] = Math.min(b, Math.max(a, s[k]));
  return r;
}

let blank = null;
export const NO_LAVA = () => blank || (blank = Object.assign(new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType), { needsUpdate: true }));
export const lavaUniforms = () => ({ tLava: { value: NO_LAVA() }, uLava4: { value: new THREE.Vector4(0, 0, 1, 0) }, uLavaT: { value: new THREE.Vector2(0, 0) } });   // uLava4: środek na mapie, bok [m], włączone; uLavaT: czas [s], bok mapy zawijanej (0 — z brzegiem)
// jasność żaru: L = exp(24,67 − 23697 / T) cd/m² (dopasowanie do prawa Plancka, emisyjność 0,95; js/render/forge/optics.js, glow) w jednostkach
// światła sceny, w których oświetlony słońcem grunt ma ok. 6400 cd/m²; pokazana 6 razy jaśniej, jak na zdjęciach robionych w dzień (założenie)
export const GLSL_LAVA = /* glsl */`
uniform sampler2D tLava; uniform vec4 uLava4; uniform vec2 uLavaT;
vec2 lavaUv(vec2 q) { vec2 d = q - uLava4.xy; if (uLavaT.y > 0.0) d -= floor(d / uLavaT.y + 0.5) * uLavaT.y; return d / uLava4.z + 0.5; }
vec4 lavaAt(vec2 q) { if (uLava4.w < 0.5) return vec4(0.0); vec2 u = lavaUv(q); if (min(u.x, u.y) < 0.004 || max(u.x, u.y) > 0.996) return vec4(0.0); vec4 s = textureLod(tLava, u, 0.0); return vec4(max(0.0, s.r), s.gba); }   // przy brzegu jeziora w kraterze podniesienie bywa ujemne: linię brzegu daje grunt
vec3 lavaGlow(float c) { float g = clamp((c - 600.0) * 2.27e-4, 0.0, 0.14), r = 1.0 / (0.2126 + 0.7152 * g); return vec3(r, r * g, 0.0) * exp(24.67 - 23697.0 / (max(c, 300.0) + 273.0)) * 1.97e-4; }
float lvNoise(vec2 p) { return cvNoise(p); }
// grunt pod lawą: c — barwa, rough — szorstkość; zwraca światło własne (rgb) i ile tu lawy (a)
vec4 lavaGround(inout vec3 c, inout float rough, vec2 q, float fd) {
  if (uLava4.w < 0.5) return vec4(0.0);
  vec2 u = lavaUv(q); if (min(u.x, u.y) < 0.004 || max(u.x, u.y) > 0.996) return vec4(0.0);
  vec4 s = textureLod(tLava, u, 0.0); vec3 E = vec3(0.0);
  // blask na gruncie obok: skorupa uśredniona na ok. 80 m
  float around = smoothstep(0.03, 0.5, textureLod(tLava, u, 3.0).a); E += c * lavaGlow(1000.0) * around * 0.10;
  float edge = s.r + (lvNoise(q * 0.9) - 0.5) * 0.06, on = smoothstep(0.025, 0.09, edge); if (on <= 0.0) return vec4(E, 0.0);
  // powierzchnia niesiona z prądem: dwie kopie na zmianę
  vec2 v = s.gb; float sp = length(v), a = fract(uLavaT.x * 0.12), b = fract(uLavaT.x * 0.12 + 0.5), w = abs(1.0 - 2.0 * a), near = 1.0 - smoothstep(150.0, 700.0, fd);
  vec2 pa = q - v * a / 0.12, pb = q - v * b / 0.12 + 17.3;
  #define LV_MIX(k, o) mix(lvNoise(pa * k + o), lvNoise(pb * k + o), w)
  float n1 = LV_MIX(0.11, 3.0), n2 = mix(0.5, LV_MIX(0.34, 1.3), 1.0 - smoothstep(120.0, 450.0, fd)), n3 = mix(0.5, LV_MIX(1.3, 7.7), 1.0 - smoothstep(35.0, 140.0, fd)), n4 = mix(0.5, lvNoise(q * 5.1), 1.0 - smoothstep(12.0, 50.0, fd));
  // skorupa z bazaltu: bloki i żużel; szczeliny zajmują tyle, ile skorupa odsłania (0,9·e^(−0,16·v) zakryte)
  float live = smoothstep(0.004, 0.05, sp), open = 1.0 - 0.9 * exp(-0.16 * sp);
  float line = min(abs(n1 * 0.72 + n3 * 0.2 + n4 * 0.08 - 0.5), abs(n2 * 0.75 + n3 * 0.2 + n4 * 0.05 - 0.48) * 1.5), wide = open * (0.16 + 0.1 * live) * live + 0.006, crack = 1.0 - smoothstep(wide * 0.5, wide * 1.6 + 0.004, line);
  vec3 crust = mix(vec3(0.022, 0.02, 0.02), vec3(0.062, 0.056, 0.053), n2 * 0.4 + n3 * 0.6) * (0.55 + 0.9 * n4);
  float skin = s.a * 1000.0, deg = mix(skin + (n1 - 0.5) * 180.0, mix(skin + 130.0, 1000.0 + 87.0 * live, live), crack);
  float far = 1.0 - near; deg = mix(deg, mix(skin, 1000.0, clamp(open * 1.6, 0.0, 1.0) * live), far * 0.7);   // z daleka szczeliny mniejsze niż piksel
  c = mix(c, crust, on); rough = mix(rough, 0.95, on); E = mix(E, lavaGlow(deg), on);
  return vec4(E, on);
}
`;
