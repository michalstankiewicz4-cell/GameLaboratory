// Kuźnia — iskry, zgorzelina i para

import * as THREE from '../../../vendor/three/three.module.js';

export function forgeParticles({ scene, shop }) {
/* ---------------- cząstki: płatki zgorzeliny, iskry, para ---------------- */
const NP = 600, pGeo = new THREE.BufferGeometry(), pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3);
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.4, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
const hotPts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.006, map: dot, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
hotPts.frustumCulled = false; scene.add(hotPts);
const PT = Array.from({ length: NP }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), T: 0, life: -1, kind: '' }));
const steamGeo = new THREE.BufferGeometry(), sPos = new Float32Array(200 * 3); steamGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
const steam = new THREE.Points(steamGeo, new THREE.PointsMaterial({ size: 0.06, map: dot, color: 0xdfe3e6, transparent: true, opacity: 0.25, depthWrite: false })); steam.frustumCulled = false; scene.add(steam);
const ST = Array.from({ length: 200 }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: -1 }));
function spawn(p, v, Tp, kind) { const o = PT.find((q) => q.life < 0); if (!o) return; o.p.copy(p); o.v.copy(v); o.T = Tp; o.life = 0; o.kind = kind; }
function particles(dt) {
  for (let i = 0; i < NP; i++) {
    const o = PT[i];
    if (o.life >= 0) {
      o.life += dt; o.v.y -= 9.81 * dt; o.p.addScaledVector(o.v, dt);
      // płatek stygnie (cienki: ok. 0,1 mm — sekunda), iskra (spalające się żelazo) świeci jasno do końca lotu
      o.T -= dt * (o.kind === 'spark' ? 150 : 600);
      if (o.p.y < 0.01 || o.life > 2 || o.T < 450) o.life = -1;
    }
    if (o.life < 0) { pPos[i * 3 + 1] = -10; continue; }
    pPos[i * 3] = o.p.x; pPos[i * 3 + 1] = o.p.y; pPos[i * 3 + 2] = o.p.z;
    const g = shop.view.glowAt(o.kind === 'spark' ? Math.max(o.T, 1400) : o.T), m = 1 / (1 + Math.max(...g) * 0.2);
    pCol[i * 3] = g[0] * m; pCol[i * 3 + 1] = g[1] * m; pCol[i * 3 + 2] = g[2] * m;
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
  for (let i = 0; i < 200; i++) {
    const o = ST[i];
    if (o.life >= 0) { o.life += dt; o.p.addScaledVector(o.v, dt); o.v.multiplyScalar(Math.exp(-dt)); if (o.life > 2.5) o.life = -1; }
    sPos[i * 3] = o.p.x; sPos[i * 3 + 1] = o.life >= 0 ? o.p.y : -10; sPos[i * 3 + 2] = o.p.z;
  }
  steamGeo.attributes.position.needsUpdate = true;
}

  return { spawn, ST, particles };
}
