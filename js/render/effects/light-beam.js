// Smuga światła reflektora w lekko zadymionym powietrzu i drobinki kurzu, które się w niej świecą.
//   lightBeam(light, { length, strength, near }) → { group, tick(t), dispose } — stożek z kąta i kierunku lampy (SpotLight);
//     jasność: rozproszenie maleje z kwadratem odległości, miękki brzeg z grubości stożka na drodze wzroku, dym płynie z czasem
//   dustMotes({ count, box: [[x0, y0, z0], [x1, y1, z1]], lamps }) → { points, tick(t), dispose } — drobinki unoszące się
//     w pudełku; świecą tyle, ile światła pada na nie z lamp (stożek i odległość)
// Wszystko z chwili t, bez pamięci (film). Wynik liniowy, dodawany do obrazu.
import * as THREE from '../../../vendor/three/three.module.js';
import { mulberry32 } from '../../core/rng.js';

const NOISE = /* glsl */`
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

export function lightBeam(light, { length = 3.2, strength = 0.05, near = 0.1 } = {}) {
  const A = light.angle * 0.92, g = new THREE.Group(), R = near + Math.tan(A) * length, geo = new THREE.CylinderGeometry(near, R, length, 64, 1, true).translate(0, -length / 2, 0).rotateX(-Math.PI / 2); g.name = 'light beam';
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { uT: { value: 0 }, uC: { value: light.color.clone().multiplyScalar(strength) }, uL: { value: length }, uN: { value: near } },
    vertexShader: 'varying vec3 vW, vN; varying float vZ; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vZ = position.z; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp float; uniform float uT, uL, uN; uniform vec3 uC; varying vec3 vW, vN; varying float vZ; ${NOISE}
      void main(){ float u = clamp(vZ / uL, 0.0, 1.0), e = abs(dot(normalize(vN), normalize(cameraPosition - vW)));
        vec3 q = vW * 2.1 + vec3(uT * 0.05, -uT * 0.035, uT * 0.02); float s = 0.55 + 0.6 * n3(q) + 0.3 * n3(q * 2.7);
        float d = 0.35 + vZ, k = e * e * smoothstep(0.0, 0.04, u) * (1.0 - smoothstep(0.45, 1.0, u)) / (d * d) * s; gl_FragColor = vec4(uC * k, 1.0); }` });
  const mesh = new THREE.Mesh(geo, m); mesh.name = 'beam'; mesh.renderOrder = 5; mesh.userData.doctorSkip = true; g.add(mesh);
  // lampa świeci ku celowi: smuga leży w jej układzie
  const a = new THREE.Vector3(), b = new THREE.Vector3(); light.updateWorldMatrix(true, false); light.target.updateWorldMatrix(true, false); a.setFromMatrixPosition(light.matrixWorld); b.setFromMatrixPosition(light.target.matrixWorld); g.position.copy(a); g.lookAt(b);
  return { group: g, tick(t) { m.uniforms.uT.value = t; }, dispose() { g.removeFromParent(); geo.dispose(); m.dispose(); } };
}

export function dustMotes({ count = 220, box = [[-2.4, 0.4, -2.2], [2.4, 3, 1.6]], lamps = [], size = 0.0028, strength = 1 } = {}) {
  const r = mulberry32(23), p = new Float32Array(count * 3), s = new Float32Array(count * 2), n = Math.min(4, lamps.length); for (let i = 0; i < count; i++) { for (let k = 0; k < 3; k++) p[i * 3 + k] = box[0][k] + r() * (box[1][k] - box[0][k]); s[i * 2] = r() * 100; s[i * 2 + 1] = 0.5 + r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 2));
  const pos = [], dir = [], col = [], a = new THREE.Vector3(), b = new THREE.Vector3(); for (const l of lamps.slice(0, 4)) { l.updateWorldMatrix(true, false); l.target.updateWorldMatrix(true, false); a.setFromMatrixPosition(l.matrixWorld); b.setFromMatrixPosition(l.target.matrixWorld); pos.push(new THREE.Vector4(a.x, a.y, a.z, Math.cos(l.angle))); dir.push(b.clone().sub(a).normalize()); col.push(new THREE.Vector3(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity)); }
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, defines: { N: n }, uniforms: { uT: { value: 0 }, uP: { value: pos }, uD: { value: dir }, uC: { value: col }, uS: { value: size }, uK: { value: strength * 0.05 }, uH: { value: 720 } },
    vertexShader: `attribute vec2 aS; uniform float uT, uS, uH, uK; ${n ? 'uniform vec4 uP[N]; uniform vec3 uD[N], uC[N];' : ''} varying vec3 vC;
      void main(){ float a = aS.x; vec3 q = position + vec3(0.16 * sin(uT * 0.13 + a) + 0.03 * sin(uT * 0.71 + a * 3.0), 0.12 * sin(uT * 0.11 + a * 1.7) + 0.02 * sin(uT * 0.9 + a), 0.15 * cos(uT * 0.1 + a * 2.3));
        vC = vec3(0.0); ${n ? 'for (int i = 0; i < N; i++) { vec3 L = q - uP[i].xyz; float d = max(0.3, length(L)), c = dot(L / d, uD[i]); vC += uC[i] * smoothstep(uP[i].w, mix(uP[i].w, 1.0, 0.5), c) / (d * d); }' : ''} vC *= uK * aS.y;
        vec4 v = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * v; float px = uS * aS.y * projectionMatrix[1][1] * uH * 0.5 / max(0.2, -v.z); gl_PointSize = max(1.0, px); vC *= min(1.0, px * px); }`,
    fragmentShader: 'precision highp float; varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vC * (1.0 - smoothstep(0.2, 0.5, d)), 1.0); }' });
  const points = new THREE.Points(g, m); points.name = 'dust'; points.frustumCulled = false; points.renderOrder = 6;
  return { points, tick(t, height) { m.uniforms.uT.value = t; if (height > 0) m.uniforms.uH.value = height; }, dispose() { points.removeFromParent(); g.dispose(); m.dispose(); } };
}
