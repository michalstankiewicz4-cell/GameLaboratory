// Wejście strony, na której wypiekają się modele planety (tools/globe/bake-start.js; woła ją ./bake.mjs przez window.Bake).
import * as THREE from '../../vendor/three/three.module.js';
import { RECIPES } from './recipes.js';
import { paint, triangles } from './bake-page.js';

const b64 = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
const f32 = (s) => new Float32Array(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
let made = null, renderer = null;
window.Bake = {
  names: () => Object.keys(RECIPES),
  async start(name) {
    const { options = {}, build } = RECIPES[name]; made = await build(); renderer = new THREE.WebGLRenderer(); const { P, parts } = triangles(made.root, made);
    return { P: b64(P), parts, options };
  },
  paint(p, n, tol) { const r = paint(renderer, made.root, f32(p), f32(n), { skip: made.skip, tol }); return { C: b64(r.C), miss: r.miss, picture: r.picture }; },
};
