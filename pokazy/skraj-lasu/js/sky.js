// Niebo: dzień, zmierzch i noc, chmury zależne od pogody, gwiazdy i księżyc; światło słońca, księżyca i nieba.
import * as THREE from 'three/webgpu';
import { Fn, normalWorld, float, vec3, positionLocal, mix, smoothstep, dot, floor, fract, time, sin } from 'three/tsl';
import { SUN } from './world.js';
import { U, noiseLod, hash } from './shading.js';

export const skyColor = d => Fn(() => {
  const y = d.y.max(0), s = dot(d, U.sunD).clamp(), mo = dot(d, U.moonD).clamp(), up = smoothstep(-0.02, 0.06, U.sunD.y), night = U.day.oneMinus();
  const c = mix(vec3(1.45, 1.75, 2.1), vec3(0.2, 0.52, 1.35), y.pow(0.42)).mul(U.day).toVar();
  c.addAssign(mix(vec3(0.020, 0.027, 0.048), vec3(0.006, 0.010, 0.026), y.pow(0.5)).mul(night));
  // zmierzch i świt: łuna po stronie słońca, różowy pas naprzeciwko
  const side = dot(d.xz.normalize(), U.sunD.xz.normalize()).mul(0.5).add(0.5), glow = U.dusk.mul(side.pow(2.5).mul(0.9).add(0.12)).toVar();
  c.addAssign(mix(vec3(2.3, 0.72, 0.16), vec3(0.42, 0.16, 0.34), smoothstep(0.0, 0.34, y)).mul(glow).mul(smoothstep(0.75, 0.0, y)));
  c.addAssign(vec3(1.5, 1.2, 0.85).mul(s.pow(7).mul(0.55)).mul(U.day)); c.addAssign(mix(vec3(3.0, 1.2, 0.3), vec3(3.2, 2.7, 2.0), U.day).mul(s.pow(70)).mul(up));
  // gwiazdy i księżyc
  const g = d.mul(130), id = floor(g), h = hash(id.xy.add(id.z.mul(17.3))), st = smoothstep(0.42, 0.05, fract(g).sub(0.5).length()).mul(smoothstep(0.986, 1.0, h)).mul(sin(time.mul(2.2).add(h.mul(900))).mul(0.25).add(0.8));
  const disc = smoothstep(0.99986, 0.99991, mo), crater = noiseLod(d.xz.sub(U.moonD.xz).mul(9).add(0.4)).r;
  c.addAssign(vec3(0.75, 0.85, 1.0).mul(st).mul(0.55).mul(night.pow(2)).mul(smoothstep(0.02, 0.25, y)));
  c.addAssign(vec3(0.95, 0.97, 1.0).mul(disc.mul(crater.mul(1.3).add(0.25)).mul(3.2).add(mo.pow(900).mul(0.10)).add(mo.pow(40).mul(0.012))).mul(night));
  const p = d.xz.div(y.add(0.13)).mul(0.055).add(time.mul(0.0011)), q = U.sunD.xz.mul(0.012), e0 = mix(0.70, 0.23, U.cloud);
  const f = v => noiseLod(v).a.mul(0.62).add(noiseLod(v.mul(3.1).add(0.3)).r.mul(0.27)).add(noiseLod(v.mul(9.3)).b.mul(0.11));
  const a = f(p), b = f(p.add(q)), k = smoothstep(e0, e0.add(0.165), a), lit = smoothstep(-0.05, 0.075, a.sub(b)).mul(0.55).add(0.55).sub(k.mul(0.14)), heavy = smoothstep(0.6, 1, U.cloud);
  const cc = mix(vec3(1.35, 1.5, 1.75), vec3(5.4, 5.1, 4.7), lit).add(vec3(5, 4.4, 3.6).mul(s.pow(9)).mul(k.oneMinus())).mul(mix(float(1), lit.mul(0.18).add(0.16), heavy)).mul(U.day).toVar();
  cc.addAssign(vec3(0.016, 0.02, 0.032).mul(lit.add(0.4)).add(vec3(0.25, 0.28, 0.33).mul(mo.pow(24)).mul(lit).mul(0.35)).mul(night));
  cc.addAssign(mix(vec3(0.55, 0.16, 0.16), vec3(2.6, 0.85, 0.28), side.mul(lit)).mul(U.dusk).mul(heavy.mul(-0.75).add(1)).mul(0.6));
  cc.addAssign(vec3(3.0, 3.4, 4.6).mul(U.flash).mul(a.mul(1.6)));
  c.assign(mix(c, cc, k.mul(smoothstep(0.02, 0.16, y)).mul(mix(0.92, 1, heavy))));
  c.addAssign(mix(vec3(1, 0.45, 0.16), vec3(1, 0.92, 0.78), U.day).mul(smoothstep(0.99965, 0.9999, s)).mul(900).mul(k.oneMinus()).mul(up));
  return c;
})();

// Od three r188 światło półkuli daje też odbicia (jednakowe w cieniu drzew i na polu) — ściółka i kora robiły się od nich
// szare. Tu niebo tylko oświetla; odbicia daje słońce, księżyc i latarka.
class SkyLightNode extends THREE.HemisphereLightNode {
  setup(builder) {
    const up = normalWorld.dot(this.lightDirectionNode).mul(0.5).add(0.5);
    builder.context.irradiance.addAssign(mix(this.groundColorNode, this.colorNode, up));
  }
}
THREE.HemisphereLight.registerNode(SkyLightNode);

export function makeSky(scene) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  m.colorNode = skyColor(positionLocal.normalize());
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 40, 24), m); sky.frustumCulled = false; sky.renderOrder = -10; sky.layers.enable(2); scene.add(sky);
  const sun = new THREE.DirectionalLight(0xffffff, 1); sun.color.copy(U.sunColor.value); sun.position.copy(SUN).multiplyScalar(100); sun.castShadow = true; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(new THREE.Color(0.62, 0.8, 1.15), new THREE.Color(0.34, 0.32, 0.15), 2.3); scene.add(hemi);
  return { sky, sun, hemi };
}
