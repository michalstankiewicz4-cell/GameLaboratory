// Rdzeń strony gołębia: wspólny rdzeń (js/labs/shared/nature-core.js) z ustawieniami tej strony.
import { R, V3, createNatureCore, lerp, sst } from '../shared/nature-core.js';

export const pick = (a) => a[Math.floor(R() * a.length)];

/* --- teren --- */
const pondD = (x, z) => { const dx = (x - 4) / 34, dz = (z - 92) / 27, a = Math.atan2(dz, dx); return Math.hypot(dx, dz) * (1 + .1 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 5)); };
export function height(x, z) {
  const t = sst(34, 62, z);
  let h = t * (2 + 1.2 * Math.sin(x * .045 + .7) * Math.cos(z * .04) + .5 * Math.sin(x * .12 + z * .08) + .22 * Math.sin(x * .31 - z * .27));
  h += t * (sst(80, 240, Math.abs(x)) * 20 + sst(205, 290, z) * 16);
  return lerp(-2.8, h, sst(.72, 1.3, pondD(x, z)));
}

export const { SKY, SUNVIS, U, WORLD, aimShadow, bakeClouds, bakeEnv, camera, canvas, depthMat, fsMat, fsPass, patch, renderer, scene, sun, sunNear } = createNatureCore({
  fov: 45, fog: ['.0027', '1.35'], near: { half: 4.2, depth: 60, bias: -0.0005, normalBias: 0.006 },
  uniforms: { uPelC: { value: new V3() } },
  height, map: (x, z, h) => [sst(35, 42, z) * sst(.05, .5, h), .5 + .5 * Math.sin(x * .07 + 2) * Math.cos(z * .09), 1],
});
export { C, NOISE, R, SUN, V3, box, clamp, clean, cyl, instGeo, lerp, merge, mergeGeometries, outward, paint, seed, sst, surf } from '../shared/nature-core.js';
