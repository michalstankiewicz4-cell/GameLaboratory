// Losowość w shaderach: liczba 0…1 z miejsca (kratki, numeru, ziarna) — jedna dla całego silnika. Liczona na bitach, na
// liczbach całkowitych, więc wychodzi tak samo na każdej karcie, na WebGL i WebGPU. Dawne fract(sin(x) * 43758.5453)
// zależało od tego, jak karta liczy sin dużej liczby, i dawało inne wzory (docs/tools/webgpu.md).
//   GLSL:  ${HASH_GLSL} w shaderze, potem hash12(vec2) · hash13(vec3) → float, hash22(vec2) → vec2
//   JS:    hash12(x, y), hash13(x, y, z), hash22(x, y) → [a, b] — te same liczby (próby, obliczenia zgodne z obrazem)
//   WebGPU: ten sam tekst — zamienia go tłumacz (js/render/gpu/glsl/)
// Uwaga: najmniejsza różnica argumentu daje zupełnie inną liczbę. Podawać numer kratki (floor) albo liczbę stałą dla całego
// obiektu, kilka liczb osobno (vec2(numer, ziarno)), nie ich sumę liczoną w dwóch miejscach. Ułamek z piksela — tylko na ziarno obrazu.
export const HASH_GLSL = /* glsl */`
#ifndef HASH_GLSL
#define HASH_GLSL
uint hashMix(uint x) { x ^= x >> 16u; x *= 0x7feb352du; x ^= x >> 15u; x *= 0x846ca68bu; return x ^ (x >> 16u); }
float hashUnit(uint x) { return float(x >> 8u) / 16777216.0; }
float hash12(vec2 p) { uvec2 q = floatBitsToUint(p); return hashUnit(hashMix(q.x + hashMix(q.y + 0x9e3779b9u))); }
float hash13(vec3 p) { uvec3 q = floatBitsToUint(p); return hashUnit(hashMix(q.x + hashMix(q.y + hashMix(q.z + 0x9e3779b9u)))); }
vec2 hash22(vec2 p) { uvec2 q = floatBitsToUint(p); uint h = hashMix(q.x + hashMix(q.y + 0x9e3779b9u)); return vec2(hashUnit(h), hashUnit(hashMix(h + 0x9e3779b9u))); }
#endif
`;

const F = new Float32Array(1), U = new Uint32Array(F.buffer), GOLD = 0x9e3779b9;
const bits = (v) => { F[0] = v; return U[0]; };
const mixed = (x) => { x = Math.imul(x ^ (x >>> 16), 0x7feb352d); x = Math.imul(x ^ (x >>> 15), 0x846ca68b); return (x ^ (x >>> 16)) >>> 0; };
const unit = (x) => (x >>> 8) / 16777216, h2 = (x, y) => mixed((bits(x) + mixed((bits(y) + GOLD) | 0)) | 0);
export const hash12 = (x, y) => unit(h2(x, y));
export const hash13 = (x, y, z) => unit(mixed((bits(x) + mixed((bits(y) + mixed((bits(z) + GOLD) | 0)) | 0)) | 0));
export const hash22 = (x, y) => { const h = h2(x, y); return [unit(h), unit(mixed((h + GOLD) | 0))]; };
