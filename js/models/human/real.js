// Człowiek III: realistyczny dorosły mężczyzna w slipach (właściciel, 2027-01-02). Opis i źródła: docs/labs/human.md.
// Ciało to siatka MakeHuman (CC0) z wymyśloną twarzą, zapisana w pozie spoczynkowej MakeHuman (ręce skosem). Kości są takie jak
// u innych ludzi LifeKit (osie postaci, zero — stanie z rękami wzdłuż ciała), więc rusza nim ten sam chód (walk.js);
// różnica póz siedzi w odwrotnościach wiązania z pliku. Do tego palce dłoni i stóp oraz kości połówkowe: w barku, łokciu,
// biodrze i kolanie obrót w połowie drogi między rodzicem a dzieckiem, żeby zgięcie nie zapadało się do środka.
// Włosy, brwi, rzęsy, zarost i owłosienie to osobne pasma przypięte do kości (js/render/hair/strands.js); włosy na głowie lekko
// bujają się, gdy głowa przyspiesza.
// Dane (assets/human/, ok. 6 MB) wczytują się dopiero, gdy ktoś wybierze tego człowieka: loadReal() → Promise; potem
// LifeKit.build('humanReal', { height }) działa od razu.
import * as THREE from '../../../vendor/three/three.module.js';
import '../life/lifekit.js';
import './walk.js';
import { makeEye } from '../../render/skin/eye.js';
import { translucent } from '../../render/translucency.js';
import { skinLight } from '../../render/skin/skin-light.js';
import { boneTexture, makeStrands } from '../../render/hair/strands.js';
import { faceMorphs, makeFace } from './real-face.js';
import { cottonKnit } from '../../render/materials/cotton-knit.js';

const LK = window.LifeKit, BASE = new URL('../../../assets/human/', import.meta.url);
const ARR = { i16: Int16Array, u16: Uint16Array, u8: Uint8Array, i8: Int8Array };
const MAPS = ['head-color', 'head-normal', 'head-orm', 'body-color', 'body-normal', 'body-orm', 'far-color'];
let data = null, loading = null;

export function loadReal(step = null) {
  if (data) return Promise.resolve(data);
  return (loading ||= (async () => {
    const get = async (f) => { const r = await fetch(new URL(f, BASE)); if (!r.ok) throw new Error(`human: ${f} — ${r.status}`); return r; };
    const done = { n: 0 }, tick = async (p) => { const v = await p; done.n++; if (step) step('Human III', done.n / (MAPS.length + 8)); return v; };
    const loader = new THREE.TextureLoader();
    const pack = (i, b) => ({ info: i, arr: (n) => { const [at, len, type] = i.arrays[n]; return new ARR[type](b, at, len); } });
    const json = (f) => tick(get(f).then((r) => r.json())), buf = (f) => tick(get(f).then((r) => r.arrayBuffer()));
    const [info, bin, hair, hairBin, face, faceBin, far, farBin, ...tex] = await Promise.all([json('body.json'), buf('body.bin'), json('hair.json'), buf('hair.bin'), json('face.json'), buf('face.bin'), json('far.json'), buf('far.bin'),
      ...MAPS.map((n) => tick(loader.loadAsync(new URL(n + '.webp', BASE).href)))]);
    const maps = {};
    tex.forEach((t, i) => { t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; if (MAPS[i].endsWith('color')) t.colorSpace = THREE.SRGBColorSpace; maps[MAPS[i]] = t; });
    const faceArr = ([at, len], Type) => new Type(faceBin, at, len);
    return (data = { ...pack(info, bin), far: pack(far, farBin), maps, hair, face, faceArr, morphs: faceMorphs(face, faceArr), strands: ([at, len], Type) => new Type(hairBin, at, len) });
  })().catch((e) => { loading = null; throw e; }));   // nieudane wczytanie można powtórzyć
}

// normalne po 4 bajty (karta czyta wyrównane); barwy w pliku jako pierwiastek — więcej stopni w ciemnych
function normalOf(N) {
  const n = new Int8Array(N.length / 3 * 4);
  for (let i = 0, j = 0; i < N.length; i += 3, j += 4) { n[j] = N[i]; n[j + 1] = N[i + 1]; n[j + 2] = N[i + 2]; }
  return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(n, 4), 3, 0, true);
}
const colorOf = (C) => new THREE.BufferAttribute(Float32Array.from({ length: C.length / 4 * 3 }, (_, i) => (C[(i / 3 | 0) * 4 + i % 3] / 255) ** 2), 3);
// bryła na kościach: położenia z zapisu w metrach razy skala wzrostu
function geometryOf(name, k, { info, arr } = data) {
  const P = arr(name + 'P'), pos = new Float32Array(P.length), u = info.unit * k, g = new THREE.BufferGeometry();
  for (let i = 0; i < P.length; i++) pos[i] = P[i] * u;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', normalOf(arr(name + 'N')));
  if (info.arrays[name + 'U']) g.setAttribute('uv', new THREE.BufferAttribute(arr(name + 'U'), 2, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(arr(name + 'B'), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(arr(name + 'W'), 4, true));
  g.setIndex(new THREE.BufferAttribute(arr(name + 'I'), 1));
  return g;
}
function skinMaterial(part) {
  const m = new THREE.MeshPhysicalMaterial({ map: data.maps[part + '-color'], normalMap: data.maps[part + '-normal'], roughnessMap: data.maps[part + '-orm'], aoMap: data.maps[part + '-orm'],
    color: new THREE.Color(0.78, 0.77, 0.77), roughness: 1, metalness: 0, ior: 1.4, sheen: 0.18, sheenColor: new THREE.Color(1, 0.62, 0.5), sheenRoughness: 0.55 });
  m.name = 'skin-' + part;
  // szparę ust zamykają ścianki widziane od środka: bez nich przez usta widać na wylot tło za głową
  if (part === 'head') { m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide; }
  // w głębokich zakamarkach (szpara ust, nozdrza) nie ma połysku: światło tam nie dochodzi, a nie każda lampa rzuca cień
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
	float cavity = smoothstep( 0.12, 0.55, texture2D( aoMap, vAoMapUv ).r );
	material.specularColor *= cavity; material.specularColorBlended *= cavity; material.specularF90 *= cavity; material.sheenColor *= cavity;`);
  };
  m.customProgramCacheKey = () => 'gameLabRealSkin';
  return skinLight(translucent(m, { amount: part === 'head' ? 0.16 : 0.04, tint: [1.1, 0.5, 0.38] }), { width: [0.20, 0.11, 0.08] });
}

// szkielet w pozie zerowej i to, czego potrzebuje chód (walk.js): kości po nazwach, wymiary nóg
function skeletonOf(height) {
  const { info } = data, D = info.dims, k = height / D.height;
  const group = new THREE.Group(); group.name = 'human-real';
  const bones = [], by = {}, inverse = [];
  for (const [name, parent, at, inv] of info.bones) {
    const b = new THREE.Bone(); b.name = name;
    const p = parent < 0 ? [0, 0, 0] : info.bones[parent][2];
    b.position.set((at[0] - p[0]) * k, (at[1] - p[1]) * k, (at[2] - p[2]) * k); b.userData.rest = b.position.clone();
    if (parent >= 0) bones[parent].add(b);
    bones.push(b); by[name] = b;
    inverse.push(new THREE.Matrix4().set(inv[0], inv[1], inv[2], inv[3] * k, inv[4], inv[5], inv[6], inv[7] * k, inv[8], inv[9], inv[10], inv[11] * k, 0, 0, 0, 1));
  }
  group.add(bones[0]);
  const two = (n) => [by[n + 'L'], by[n + 'R']];
  const rig = { pelvis: by.pelvis, spine: by.spine, chest: by.chest, neck: by.neck, head: by.head, upperArm: two('upperArm'), forearm: two('forearm'), hand: two('hand'), thigh: two('thigh'), shin: two('shin'), foot: two('foot') };
  const dims = { s: height / 1.75, H: height, armA: D.armA };
  for (const n of ['thigh', 'shin', 'ankle', 'heel', 'ball', 'pelvisY', 'hipY']) dims[n] = D[n] * k;
  const half = info.half.map(([h, c]) => [by[h], by[c]]), toes = two('toes');
  // po pozie chodu: kości połówkowe i palce stóp, które zostają na ziemi, gdy pięta się unosi
  const settle = () => {
    for (const [h, c] of half) h.quaternion.identity().slerp(c.quaternion, 0.5);
    toes.forEach((t, i) => { const pitch = -(rig.foot[i].rotation.x + rig.shin[i].rotation.x + rig.thigh[i].rotation.x + rig.pelvis.rotation.x); t.rotation.x = Math.max(-0.9, Math.min(0, pitch)); });
  };
  return { info, k, group, by, inverse, rig, dims, settle, skeleton: new THREE.Skeleton(bones, inverse) };
}
// wskazywanie i zderzenia: kapsuła zamiast skóry (liczenie skóry na procesorze przy każdym ruchu myszy byłoby za wolne)
function pickShape(height) {
  const r = 0.23, m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.1, height - 2 * r), 4, 12), new THREE.MeshBasicMaterial({ visible: false })); m.position.y = height / 2; m.name = 'pick'; return m;
}
const boxOf = (height) => new THREE.Box3(new THREE.Vector3(-0.19 * height, 0, -0.09 * height), new THREE.Vector3(0.19 * height, height, 0.11 * height));

// wersja daleka (detail < 0,75): jedna siatka ok. 9 tys. trójkątów na tych samych kościach; fryzura, zarost, oczy i slipy są w bryle i teksturze
function buildFar(P) {
  const S = skeletonOf(P.height), mat = new THREE.MeshStandardMaterial({ name: 'human-far', map: data.maps['far-color'], color: new THREE.Color(0.86, 0.85, 0.85), roughness: 0.62, metalness: 0 });
  const mesh = new THREE.SkinnedMesh(geometryOf('far', S.k, data.far), mat), pick = pickShape(P.height);
  mesh.name = 'far'; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.boundingBox = boxOf(P.height); mesh.bind(S.skeleton, new THREE.Matrix4());
  S.group.add(mesh, pick);
  return { group: S.group, rig: S.rig, dims: S.dims, skeleton: S.skeleton, meshes: [mesh], bones: S.by, settle: S.settle, mats: { mat, dispose() { mat.dispose(); pick.material.dispose(); } } };
}

function build(P, { detail = 1 } = {}) {
  if (!data) throw new Error('humanReal: loadReal() first — its data is a file (assets/human/)');
  if (detail < 0.75) return buildFar(P);
  const { info, k, group, by, inverse, rig, dims, settle, skeleton } = skeletonOf(P.height);
  const mats = { head: skinMaterial('head'), body: skinMaterial('body'), briefs: cottonKnit({ unit: info.unit }), eye: null };
  mats.inner = new THREE.MeshPhysicalMaterial({ name: 'mucosa', vertexColors: true, roughness: 0.8, metalness: 0, specularIntensity: 0.1, envMapIntensity: 0.15, side: THREE.DoubleSide });
  mats.teeth = new THREE.MeshPhysicalMaterial({ name: 'teeth', vertexColors: true, roughness: 0.3, metalness: 0, specularIntensity: 0.5, envMapIntensity: 0.25 });
  for (const m of [mats.inner, mats.teeth]) dimInside(m);
  const meshes = ['head', 'body', 'briefs', 'inner'].map((name) => {
    const g = geometryOf(name, k);
    if (name === 'head' || name === 'inner') data.morphs.dress(g, name, k);
    if (name === 'inner') g.setAttribute('color', colorOf(data.arr('innerC')));
    if (name === 'briefs') {   // miejsce na materiale (poza spoczynkowa) i odległości od pasa i od nogawki, w metrach
      const R = new THREE.InterleavedBuffer(aligned(data.arr('briefsR')), 8);
      g.setAttribute('aRest', new THREE.InterleavedBufferAttribute(R, 3, 0, true)); g.setAttribute('aEdge', new THREE.InterleavedBufferAttribute(R, 2, 4, true));
    }
    const m = new THREE.SkinnedMesh(g, mats[name]); m.name = name; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    m.bind(skeleton, new THREE.Matrix4()); group.add(m); return m;
  });
  // oczy na kości głowy; patrzą lekko do siebie, jak na coś w odległości 2 m
  const r = info.eyes[0][3], ball = new THREE.SphereGeometry(1, 48, 32).rotateX(Math.PI / 2);
  mats.eye = makeEye({ iris: '#33454e', pupil: 3.6, seed: 4, shade: 0.8, size: 0.006 / r });
  const eyes = info.eyes.map(([x, y, z, rad]) => {
    const e = new THREE.Mesh(ball, mats.eye); e.scale.setScalar(rad * k); e.position.set(x * k, y * k, z * k); e.rotation.y = -Math.atan2(x, 2); e.receiveShadow = true; by.head.add(e); return e;
  });
  // zęby, dziąsła i język: górne na kości głowy, dolne na szczęce, która obraca się jak cel „jawOpen”
  const toHead = new THREE.Matrix4().copy(inverse[info.bones.findIndex((b) => b[0] === 'head')]), pivot = new THREE.Vector3(...data.face.jaw.pivot).multiplyScalar(k), jaw = new THREE.Group(), mouth = new THREE.Group();
  toHead.decompose(mouth.position, mouth.quaternion, mouth.scale); by.head.add(mouth); jaw.position.copy(pivot); mouth.add(jaw);
  for (const n of ['upper', 'lower']) {
    const t = data.face.mouth[n], P0 = data.faceArr(t.move, Int16Array), at = n === 'lower' ? pivot : new THREE.Vector3(), g = new THREE.BufferGeometry(), p = new Float32Array(P0.length);
    for (let i = 0; i < p.length; i += 3) { p[i] = P0[i] * info.unit * k - at.x; p[i + 1] = P0[i + 1] * info.unit * k - at.y; p[i + 2] = P0[i + 2] * info.unit * k - at.z; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', normalOf(data.faceArr(t.normal, Int8Array))); g.setAttribute('color', colorOf(data.faceArr(t.color, Uint8Array))); g.setIndex(new THREE.BufferAttribute(data.faceArr(t.index, Uint16Array), 1));
    const m = new THREE.Mesh(g, mats.teeth); m.name = 'teeth-' + n; m.receiveShadow = true; (n === 'lower' ? jaw : mouth).add(m);
  }
  // pasma: kości jako tekstura, liczona po każdej pozie
  const boneTex = boneTexture(skeleton, group), sway = { value: new THREE.Vector3() }, { sets } = data.hair, hair = {};
  const eyeAt = info.eyes.map(([x, y, z]) => new THREE.Vector3(x * k, y * k, z * k).applyMatrix4(toHead.clone().invert()));   // środki oczu w pozie spoczynkowej
  for (const n in sets) hair[n] = makeStrands({ set: sets[n], arr: data.strands, unit: data.hair.unit, scale: k, bones: boneTex.texture, morph: data.face.near[n] && { near: data.faceArr(data.face.near[n], Uint16Array), deltas: data.morphs.deltas('head', meshes[0].geometry.attributes.position.count), pivots: n === 'lashes' ? eyeAt : null } });
  const dark = [0.028, 0.0155, 0.0095], strands = {
    head: hair.head.mesh({ color: dark, solid: true, width: 1.15, sway }), headSoft: hair.head.mesh({ color: dark, soft: true, width: 1.15, count: 0.7, far: 10, sway }),
    brows: hair.brows.mesh({ color: [0.020, 0.0115, 0.0075], soft: true, width: 0.95, far: 20 }), lashes: hair.lashes.mesh({ color: [0.008, 0.006, 0.005], soft: true, width: 0.75, far: 4 }),
    beard: hair.beard.mesh({ color: [0.026, 0.0135, 0.0080], width: 1.35, far: 12 }), body: hair.body.mesh({ color: [0.028, 0.0165, 0.0105], soft: true, width: 1.7, far: 6 }) };
  for (const n in strands) { strands[n].name = 'hair-' + n; strands[n].receiveShadow = n === 'beard' || n === 'body'; group.add(strands[n]); }
  // cień fryzury: niewidoczna powłoka głowy odsunięta o grubość włosów (same pasma cienia nie rzucają — zasłaniałyby siebie)
  const cast = new THREE.SkinnedMesh(hairShell(meshes[0].geometry, k), (mats.cast = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })));
  cast.name = 'hair-shadow'; cast.castShadow = true; cast.frustumCulled = false; cast.raycast = () => {}; cast.boundingBox = boxOf(P.height); cast.bind(skeleton, new THREE.Matrix4()); group.add(cast);
  const swing = hairSwing(by.head, group, k);
  const focus = new THREE.Object3D(); focus.position.set(0, info.eyes[0][1] * k - 0.03 * k, info.eyes[0][2] * k); by.head.add(focus);
  const face = makeFace({ morphs: data.morphs, meshes: [meshes[0], meshes[3]], eyes, eyeMaterial: mats.eye, jaw, jawAngle: data.face.jaw.angle, teeth: mats.teeth, strands: [hair.brows, hair.lashes, hair.beard], focus });
  const pick = pickShape(P.height); group.add(pick);
  for (const m of meshes) { m.raycast = () => {}; m.boundingBox = boxOf(P.height); }
  return { group, rig, dims, skeleton, meshes, face, eyes, strands, focus, bones: by,
    settle(t, dt) {
      settle();
      boneTex.update(); swing(dt, sway.value);
    },
    mats: { ...mats, dispose() { for (const m of [mats.head, mats.body, mats.briefs, mats.eye, mats.cast, mats.inner, mats.teeth, pick.material]) m.dispose(); for (const n in hair) hair[n].dispose(); boneTex.dispose(); } } };
}
function hairShell(head, k) {
  const lift = data.strands(data.hair.lift, Uint8Array), g = new THREE.BufferGeometry(), P = head.attributes.position, N = head.attributes.normal, pos = new Float32Array(P.array), ix = head.index.array, out = [];
  for (let i = 0; i < lift.length; i++) { const h = lift[i] / 4000 * k; pos[i * 3] += N.getX(i) * h; pos[i * 3 + 1] += N.getY(i) * h; pos[i * 3 + 2] += N.getZ(i) * h; }
  for (let i = 0; i < ix.length; i += 3) if (lift[ix[i]] && lift[ix[i + 1]] && lift[ix[i + 2]]) out.push(ix[i], ix[i + 1], ix[i + 2]);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); for (const a of ['normal', 'skinIndex', 'skinWeight']) g.setAttribute(a, head.attributes[a]);
  g.setIndex(out); return g;
}

// bujanie włosów: końce pasm jak masa na sprężynie (ok. 6 drgań na sekundę, tłumione — krótka, sztywna fryzura), którą pcha przyspieszenie czubka głowy;
// wynik w układzie postaci, najwyżej 8 mm na końcu najdłuższego pasma
function hairSwing(head, group, k) {
  const p = new THREE.Vector3(), was = new THREE.Vector3(), v = new THREE.Vector3(), vWas = new THREE.Vector3(), a = new THREE.Vector3(), o = new THREE.Vector3(), ov = new THREE.Vector3(), q = new THREE.Quaternion();
  let warm = 0;
  return (dt, out) => {
    if (!(dt > 0)) return;
    p.set(0, 0.16 * k, 0).applyMatrix4(head.matrixWorld);
    if (warm && p.distanceTo(was) > 0.5) warm = 0;   // przestawiona postać to nie przyspieszenie
    v.copy(p).sub(was).divideScalar(dt); was.copy(p);
    if (warm < 2) { warm++; vWas.copy(v); o.set(0, 0, 0); ov.set(0, 0, 0); } else {
      const f = Math.min(1, 1 - Math.exp(-dt * 30)); a.copy(v).sub(vWas).multiplyScalar(f / dt).clampLength(0, 15); vWas.lerp(v, f);   // przyspieszenie wygładzone na ok. 1/30 s
      const n = Math.ceil(Math.min(dt, 0.1) / 0.008), s = Math.min(dt, 0.1) / n;   // krótkie kroki: sprężyna jest sztywna
      for (let i = 0; i < n; i++) { ov.addScaledVector(o, -1600 * s).multiplyScalar(1 - 30 * s).addScaledVector(a, -s); o.addScaledVector(ov, s).clampLength(0, 0.008 * k); }
    }
    out.copy(o).applyQuaternion(group.getWorldQuaternion(q).invert());
  };
}

// w głębi ust (ciemna barwa wierzchołka) nie ma też połysku: lampa bez cienia zza głowy nie zaświeci na języku
function dimInside(m) {
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
	float lit = clamp( diffuseColor.r * 1.6 - 0.25, 0.0, 1.0 ); material.specularColor *= lit; material.specularColorBlended *= lit; material.specularF90 *= lit;`); };
  m.customProgramCacheKey = () => 'gameLabMouth';
}

// zapis ma 5 liczb na punkt (miejsce, dwie odległości); karta chce, żeby każda grupa zaczynała się co 4 bajty: [x y z –][pas nogawka – –]
function aligned(a) {
  const n = a.length / 5, o = new Int16Array(n * 8);
  for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) o[i * 8 + j] = a[i * 5 + j]; o[i * 8 + 4] = a[i * 5 + 3]; o[i * 8 + 5] = a[i * 5 + 4]; }
  return o;
}

LK.register({
  id: 'humanReal', name: 'Human III', group: 'Humanoids', media: ['land'], moves: ['walk'],
  blurb: 'A realistic adult man in briefs, an invented person. The body is the MakeHuman base mesh (CC0), on the same bones and gaits as the others.',
  params: [{ key: 'height', name: 'Height', min: 1.5, max: 2.05, step: 0.01, value: 1.85, fmt: (v) => v.toFixed(2) + ' m' }],
  load: loadReal, build,
});
