// Twarz Człowieka III (js/models/human/real.js): miny z kształtów MakeHuman (CC0) pod tymi samymi nazwami co w face.js, więc działają
// te same suwaki, gotowe miny, mrugnięcia i ruch ust do mowy (js/scripts/lipsync.js). Dane: assets/human/face.json, face.bin.
//   faceMorphs(face, arr) → { names, of(część, k) — atrybuty morph dla bryły 'head' | 'inner' }
//   makeFace({ morphs, meshes, eyes, eyeMaterial, jaw, strands, focus }) → API twarzy jak w face.js
import * as THREE from '../../../vendor/three/three.module.js';
import { liveFace } from './face-life.js';

const MID = { eyeBlinkMidLeft: 'eyeBlinkLeft', eyeBlinkMidRight: 'eyeBlinkRight' };   // poprawka w połowie mrugnięcia: powieka idzie po łuku gałki, nie na wprost
export function faceMorphs(face, arr) {
  const all = Object.keys(face.targets), cache = {};
  // przyrosty zapisane tylko tam, gdzie coś się rusza
  const spread = (part) => cache[part] ||= (count) => all.map((n) => {
    const t = face.targets[n], [index, move, turn] = t[part], I = arr(index, Uint16Array), M = arr(move, Int8Array), R = arr(turn, Int8Array), p = new Float32Array(count * 3), q = new Float32Array(count * 3);
    I.forEach((v, i) => { for (let c = 0; c < 3; c++) { p[v * 3 + c] = M[i * 3 + c] * t.step; q[v * 3 + c] = R[i * 3 + c] / 100; } });
    return { name: n, move: p, turn: q };
  });
  const kept = {}, deltas = (part, count) => kept[part] ||= spread(part)(count);
  return {
    names: all.filter((n) => !MID[n]), all, deltas,
    dress(geometry, part, k) {
      const D = deltas(part, geometry.attributes.position.count);
      geometry.morphTargetsRelative = true;
      geometry.morphAttributes.position = D.map((d) => { const a = new THREE.BufferAttribute(d.move.map((v) => v * k), 3); a.name = d.name; return a; });
      geometry.morphAttributes.normal = D.map((d) => { const a = new THREE.BufferAttribute(d.turn, 3); a.name = d.name; return a; });
    },
  };
}

export function makeFace({ morphs, meshes, eyes, eyeMaterial, jaw, jawAngle, teeth, strands, focus }) {
  const w = {}, rest = eyes.map((e) => e.rotation.y);
  let pitch = 0;
  const apply = (value) => {
    for (const n of morphs.names) w[n] = value(n);
    // powieki idą za wzrokiem: w dół opadają, w górę się unoszą
    for (const s of ['Left', 'Right']) {
      w['eyeBlink' + s] = Math.min(1, w['eyeBlink' + s] + Math.max(0, -pitch) * 1.1 * (1 - w['eyeBlink' + s])); w['eyeWide' + s] = Math.min(1, w['eyeWide' + s] * (1 - w['eyeBlink' + s]) + Math.max(0, pitch) * 0.9);
    }
    for (const n in MID) { const k = w[MID[n]]; w[n] = 4 * k * (1 - k); }
    for (const m of meshes) morphs.all.forEach((n, i) => { m.morphTargetInfluences[i] = w[n]; });
    for (const s of strands) s.face(w);
    jaw.rotation.x = jawAngle * w.jawOpen;
    // za zamkniętymi wargami jest ciemno: zęby jaśnieją, gdy usta się rozchylają
    const open = Math.min(1, w.jawOpen * 3.2 + (w.mouthSmileLeft + w.mouthSmileRight) * 0.12 + w.mouthPucker * 0.25); teeth.color.setScalar(0.06 + 0.94 * open * open * (3 - 2 * open));
    eyeMaterial.userData.eye.eyeLid.value.set(pitch, (w.eyeBlinkLeft + w.eyeBlinkRight) / 2);
  };
  const turn = (yaw, p) => { pitch = p; eyes.forEach((e, i) => e.rotation.set(-p, rest[i] + yaw, 0)); };
  const api = { group: focus, names: morphs.names, eyes, ...liveFace({ names: morphs.names, apply, turn }) };
  focus.name = 'face'; focus.userData.face = api;
  api.over(null);
  return api;
}
