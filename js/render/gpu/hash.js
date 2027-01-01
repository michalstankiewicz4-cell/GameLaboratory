// Losowość w shaderach TSL — te same liczby co HASH_GLSL (js/core/hash.js; tam opis i uwaga o argumentach).
// hash12(vec2) → float
import { Fn, float, floatBitsToUint, uint } from '../../../vendor/three/three.tsl.js';

const mixed = (x0) => { let x = x0; x = x.bitXor(x.shiftRight(uint(16))).mul(uint(0x7feb352d)).toVar(); x = x.bitXor(x.shiftRight(uint(15))).mul(uint(0x846ca68b)).toVar(); return x.bitXor(x.shiftRight(uint(16))); };
export const hash12 = Fn(([p]) => float(mixed(floatBitsToUint(p.x).add(mixed(floatBitsToUint(p.y).add(uint(0x9e3779b9))))).shiftRight(uint(8))).div(16777216));
