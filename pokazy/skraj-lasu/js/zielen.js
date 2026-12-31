// Przejście przez gęstą zieleń: gałązki przesuwają się po obiektywie, a gdy zasłaniają kadr, las zmienia się cały.
import * as THREE from 'three/webgpu';
import { Fn, float, vec2, vec3, vec4, uniform, attribute, texture, uv, positionLocal, normalLocal, mix, smoothstep, sin, cos, cameraWorldMatrix, varying } from 'three/tsl';
import { LeafMaterial, flatNormal, instMesh, canopyAO } from './shading.js';
import { rng, smooth } from './util.js';

export function makeThicket(T, scene, camera, forest, onChange) {
  const r = rng(77), N = 60, a = new Float32Array(N * 4), b = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const c = i % 10, w = (i / 10 | 0); a.set([(c - 4.5) * 0.15 + r.range(-0.05, 0.05), (w - 2.5) * 0.14 + r.range(-0.04, 0.04), r(), r()], i * 4); b.set([r() * 6.283, r.range(0.8, 1.25), r(), 0], i * 4); }
  const p = uniform(-1), sideU = uniform(1), m = new LeafMaterial({ side: THREE.DoubleSide }, 1.0, 0.05), ip = attribute('iPos', 'vec4'), ir = attribute('iRot', 'vec4');
  m.positionNode = Fn(() => { // każda gałązka nadlatuje z przodu, zatrzymuje się na szkle i mija obiektyw bokiem
    const t = p.mul(1.5).sub(ip.z.mul(0.5)).clamp(0, 1).toVar(), c = cos(ir.x.add(t.sub(0.5).mul(0.9))), s = sin(ir.x.add(t.sub(0.5).mul(0.9))), q = positionLocal.xy.mul(ir.y).mul(0.36), k = t.sub(0.5).mul(2), slide = k.mul(k).mul(k);
    const l = vec3(q.x.mul(c).sub(q.y.mul(s)).add(ip.x).add(slide.mul(sideU).mul(0.95)), q.x.mul(s).add(q.y.mul(c)).add(ip.y).sub(k.min(0).pow(2).mul(0.25)), float(-0.36).sub(ip.w.mul(0.12)).sub(k.min(0).pow(2).mul(0.7)));
    normalLocal.assign(cameraWorldMatrix.mul(vec4(0, 0.5, 0.85, 0)).xyz); return cameraWorldMatrix.mul(vec4(l, 1)).xyz;
  })();
  const u0 = uv(), tx = texture(T.hazel, vec2(u0.x.mul(0.496).add(0.502), u0.y)), v = varying(ir.z); m.colorNode = Fn(() => { tx.a.lessThan(0.35).discard(); return tx.rgb.mul(v.mul(0.5).add(0.6)); })(); m.normalNode = flatNormal(); m.aoNode = canopyAO(1).mul(0.8);
  const mesh = instMesh(new THREE.PlaneGeometry(1, 1), new THREE.InstancedBufferAttribute(a, 4), new THREE.InstancedBufferAttribute(b, 4), N, m, false); mesh.layers.set(1); mesh.receiveShadow = false; scene.add(mesh);
  const s = { t: -1, wait: 8, changed: 0, frames: 0, covered: false, start() { if (s.t < 0) { s.t = 0; s.did = false; sideU.value = r() < 0.5 ? 1 : -1; } } };
  s.update = (dt, pl) => {
    s.wait -= dt; s.covered = false; if (s.frames++ < 3) { mesh.visible = true; return; }
    if (s.t < 0) { mesh.visible = false; if (s.wait < 0 && pl.speed > 0.5) forest.around(pl.x, pl.z, 1.1, t => { if ((t.gate || (t.kind === 'hazel' && t.s > 0.7)) && Math.hypot(t.x - pl.x, t.z - pl.z) < 0.95) s.start(); }); if (s.t < 0) return; }
    s.t += dt / 1.15; mesh.visible = true; p.value = s.t; s.covered = s.t > 0.40 && s.t < 0.62; if (!s.did && s.t > 0.44) { s.did = true; s.changed++; onChange(); } if (s.t >= 1) { s.t = -1; s.wait = 14; }
  };
  return s;
}
