// Cięcie kamienia w scenie (prefabrykat workshop/stone-cut i zachowanie „stoneCut”, środowisko ląd; z Tornado.io —
// laboratorium labs/stone-cut.html, decyzja właściciela 2026-12-18: scena edytora; gracz stoi przy pile): kąt warsztatu
// (podłoga, dwie ściany, stół z desek, lampa), piła do kamienia na mokro (js/models/workshop/stone-saw.js), imadło
// (saw-vise.js), agat w dwóch połówkach złożonych w bryłę (js/models/rocks/agate.js — shape.point / contains), ręce
// z przegubami (js/models/human/fps-hands.js), woda z dysz (LiquidKit js/render/fluid/liquid.js), rozbryzg, szlam.
// W ▶ Graj: kamera w oczach stojącego przy pile (z boku linii tarczy), mysz — rozglądanie (kliknięcie widoku łapie wskaźnik).
// Przebieg (scenariusz: włączenie, chwyt, pchanie stołu przez tarczę, cofnięcie, wyłączenie, połówki do oczu) albo samemu:
//   W / S — pchaj / cofaj stół (z trzymanym kamieniem), spacja — połówki do oczu / odłóż;
//   czynności (klawisze 1…): piła wł./wył., chwyć / puść (w imadle: zaciśnij / poluzuj korbką), połówki do oczu,
//   przebieg / samemu, palcami / w imadle, odmiana agatu, tempo, od nowa.
// Dźwięk zachowania: piła „stonesaw” w miejscu tarczy (obroty, obciążenie, woda), kliknięcia przycisków, krople o blat
// (js/scene/sounds.js — dźwięk w podanym miejscu).
// Czas skrócony: prawdziwe cięcie agatu 10 cm trwa kilka–kilkanaście minut, tu ok. 10 s. Liczby i fizyka — jak na
// poligonie (opis: docs/scene/stone-cut.md).
//   buildStoneCutPrefab() → { root, kit, dispose }        prefabrykat (stoi: kamień na stole piły, ręce schowane)
//   stoneCutBehavior                                      wpis zachowania (BEHAVIORS.stoneCut)
import * as THREE from '../../vendor/three/three.module.js';
import { PRESETS, makeMaterial } from '../render/materials/matkit.js';
import { createJet, waterMaterial, tickLiquids } from '../render/fluid/liquid.js';
import { G } from '../core/units.js';
import { makeStoneSaw, worldUV, SAW } from '../models/workshop/stone-saw.js';
import { makeSawVise } from '../models/workshop/saw-vise.js';
import { makeArm, POSES, lerpPose } from '../models/human/fps-hands.js';
import { AGATE_KINDS, makeAgate } from '../models/rocks/agate.js';
import { disposeObject } from '../render/dispose.js';

const pageLang = () => (typeof window !== 'undefined' && window.LabMenu && window.LabMenu.LANG) || (typeof document !== 'undefined' && document.documentElement.lang) || 'en';
const T = (pl, en) => (pageLang() === 'pl' ? pl : en);
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const seg = (t, a, b) => ease((t - a) / (b - a));
const BENCH = 0.8;   // wysokość blatu stołu warsztatowego [m]
const DEF = { kind: 'brazil', seed: 7, size: 0.09 };   // kamień jak na starcie poligonu (agat brazylijski, 9 cm)
const KINDS = Object.keys(AGATE_KINDS), SPEEDS = [0.5, 1, 2];
const SIZES = [0.06, 0.07, 0.08, 0.09, 0.1], SEED_MAX = 999;   // kamień: wielkość 6–10 cm (tarcza wystaje 9,5 cm), nr 1–999 — jak okno poligonu
const MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1);
const RY = (a) => new THREE.Matrix4().makeRotationY(a);
const UP = new THREE.Vector3(0, 1, 0);
function basis(X, Y, Z, o) { return new THREE.Matrix4().makeBasis(X.clone().normalize(), Y.clone().normalize(), Z.clone().normalize()).setPosition(o); }

/* ---------------- prefabrykat ---------------- */
export function buildStoneCutPrefab() {
  const root = new THREE.Group(), own = [];   // own — materiały i tekstury tej kopii (zwalniane z prefabrykatem)
  const mat = (key, over = {}) => { const m = makeMaterial({ ...PRESETS[key], ...over }); own.push(m); return m.material; };
  const MATS = { concrete: mat('concrete'), plaster: mat('plaster'), planks: mat('planks', { tile: 1, planks: 8 }), painted: mat('hull', { color: '#2f5fa8', color2: '#1d3a66', wear: 0.3, dirt: 0.3, rust: 0.05 }),
    steel: mat('brushed'), alu: mat('aluminium'), dark: mat('plate', { color: '#3a3d42', color2: '#24272b' }), canvas: mat('canvas', { color: '#3e5568', color2: '#2a3a48' }) };
  const plane = (w, h, m, tile) => { const o = new THREE.Mesh(worldUV(new THREE.PlaneGeometry(w, h), tile), m); o.receiveShadow = true; return o; };
  // kąt warsztatu: podłoga, ściana za stołem i z boku, stół z desek na nogach z profili, półka, lampa LED
  const floor = plane(4, 4, MATS.concrete, 3); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.001, 0.6); floor.name = 'podłoga'; root.add(floor);
  const wall = plane(4, 3.2, MATS.plaster, 2); wall.position.set(0, 1.6, -0.75); wall.name = 'ściana'; root.add(wall);
  const side = plane(2.7, 3.2, MATS.plaster, 2); side.rotation.y = Math.PI / 2; side.position.set(-1.6, 1.6, 0.6); side.name = 'ściana boczna'; root.add(side);
  const top = new THREE.Mesh(worldUV(new THREE.BoxGeometry(1.6, 0.04, 0.75), 2), MATS.planks); top.position.set(0, BENCH - 0.02, -0.05); top.castShadow = top.receiveShadow = true; top.name = 'blat'; root.add(top);
  const legGeo = worldUV(new THREE.BoxGeometry(0.05, BENCH - 0.04, 0.05), 1);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(legGeo, MATS.dark); l.position.set(sx * 0.74, (BENCH - 0.04) / 2, -0.05 + sz * 0.32); l.castShadow = true; l.name = 'noga stołu'; root.add(l); }
  const shelf = new THREE.Mesh(worldUV(new THREE.BoxGeometry(1.5, 0.025, 0.66), 2), MATS.planks); shelf.position.set(0, 0.18, -0.05); shelf.receiveShadow = shelf.castShadow = true; shelf.name = 'półka'; root.add(shelf);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.03, 0.12), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e6, emissiveIntensity: 4 })); lamp.position.set(0, 2.25, -0.1); lamp.name = 'lampa'; root.add(lamp);
  // światło: lampa nad stołem (kierunkowe z cieniem, jak na poligonie) i rozproszone z pomieszczenia
  const sun = new THREE.DirectionalLight(0xfff2e2, 2.4); sun.position.set(0.4, 2.3, 0.5); sun.target.position.set(0, BENCH, -0.05);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -0.7, right: 0.7, top: 0.7, bottom: -0.7, near: 0.5, far: 4 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.01;
  root.add(sun, sun.target, new THREE.HemisphereLight(0xdfe6ee, 0x2a2622, 0.45));

  // piła, woda w wannie
  const saw = makeStoneSaw({ mats: { painted: MATS.painted, steel: MATS.steel, alu: MATS.alu } });
  saw.group.position.set(0, BENCH + 0.012, -0.08); root.add(saw.group);
  const tub = new THREE.Mesh(saw.waterGeo, waterMaterial({ repeat: 4, tint: 0x9a9c90, depth: 0.035, normal: 0.25 })); tub.position.set(0, saw.waterY, 0); tub.renderOrder = 1; tub.name = 'woda w wannie'; saw.group.add(tub);
  // szlam na macie stołu: płótno nad matą (przesuwa się ze stołem), szczelina na tarczę zostaje czysta
  const deposit = (() => {
    const W = 512, cv = document.createElement('canvas'); cv.width = cv.height = W; const x = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.userData.owned = true;
    const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const L = SAW.tableL - 0.02, Wd = SAW.tableW - 0.01, p = new THREE.Mesh(new THREE.PlaneGeometry(Wd, L).rotateX(-Math.PI / 2), m);
    p.position.y = saw.tableTop + 0.0026; p.renderOrder = 2; p.receiveShadow = true; p.name = 'szlam na macie'; p.userData.doctorOk = 'zfight'; saw.table.add(p);
    const uv = (lx, lz) => [(lx / Wd + 0.5) * W, (lz / L + 0.5) * W];
    let dirty = false;
    return {
      clear() { x.clearRect(0, 0, W, W); tex.needsUpdate = true; },
      splat(lx, lz, r, a = 0.35) {
        if (Math.abs(lx) < SAW.slot / 2 + 0.004 || Math.abs(lx) > Wd / 2 || Math.abs(lz) > L / 2) return;
        const [u, v] = uv(lx, lz), R = r / Wd * W, g = x.createRadialGradient(u, v, 0, u, v, R);
        g.addColorStop(0, `rgba(190,189,182,${a})`); g.addColorStop(0.7, `rgba(182,181,174,${a * 0.6})`); g.addColorStop(1, 'rgba(182,181,174,0)');
        x.fillStyle = g; x.beginPath(); x.arc(u, v, R, 0, Math.PI * 2); x.fill(); dirty = true;
      },
      flush() { if (dirty) { tex.needsUpdate = true; dirty = false; } },
    };
  })();
  // strugi z dysz (kręgi na wodzie wyłączone — struga trafia w wieniec tarczy, nie w lustro wody)
  const jets = saw.nozzles.map(() => { const j = createJet({ d: 0.004, drops: 90 }); for (const c of j.group.children) if (c.isGroup) c.visible = false; root.add(j.group); return j; });
  // rozbryzg i krople z kamienia: kulki wydłużone wzdłuż prędkości, woda mętna od pyłu
  const NDROP = 1600, dropMat = new THREE.MeshPhysicalMaterial({ color: 0xe9ecec, roughness: 0.06, transmission: 0.45, thickness: 0.002, ior: 1.33, clearcoat: 1, transparent: true, opacity: 0.9 });
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), dropMat, NDROP); drops.frustumCulled = false; drops.name = 'krople'; root.add(drops);
  { const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < NDROP; i++) drops.setMatrixAt(i, z); }

  // ręce (schowane do ▶ Graj): skóra ze szlamem (plamy z szumu w układzie części dłoni, zasięg uMud), przedramię bez
  const MUD_U = { uMud: { value: 0 } };
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xc58c63, roughness: 0.5, sheen: 0.5, sheenColor: 0xff9e80, sheenRoughness: 0.55, clearcoat: 0.05 });
  skin.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, MUD_U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMudP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMudP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMudP; uniform float uMud; float mudGrit = 0.0;
      float mh(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float mn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(mh(i), mh(i + vec3(1,0,0)), f.x), mix(mh(i + vec3(0,1,0)), mh(i + vec3(1,1,0)), f.x), f.y), mix(mix(mh(i + vec3(0,0,1)), mh(i + vec3(1,0,1)), f.x), mix(mh(i + vec3(0,1,1)), mh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float n = mn(vMudP * 180.0) * 0.55 + mn(vMudP * 700.0) * 0.45; mudGrit = smoothstep(1.0 - uMud, 1.25 - uMud, n) * step(0.001, uMud);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.73, 0.69), mudGrit * 0.5); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.35, mudGrit);');   // mokry szlam błyszczy
  };
  skin.customProgramCacheKey = () => 'skinMud';   // ton „Medium” z LifeKit
  const nail = new THREE.MeshPhysicalMaterial({ color: 0xe6b9a8, roughness: 0.3, clearcoat: 0.6 });
  const sleeve = MATS.canvas; for (const t of ['map', 'normalMap', 'roughnessMap']) if (sleeve[t]) { sleeve[t].wrapS = sleeve[t].wrapT = THREE.RepeatWrapping; sleeve[t].repeat.set(4, 5); }
  const armSkin = skin.clone(); armSkin.onBeforeCompile = () => {}; armSkin.customProgramCacheKey = () => 'armSkin';
  const arms = [makeArm({ side: 1, skin, armSkin, nail, sleeve }), makeArm({ side: -1, skin, armSkin, nail, sleeve })];
  for (const a of arms) { a.group.visible = false; root.add(a.group); }

  // kamień: dwie połówki (prawa — model, lewa — odbicie), imadło na stole piły; rzaz na skorupie z shadera
  const KERF = { kCut: { value: 1 }, kOn: { value: 0 }, kY: { value: 0 }, kR: { value: 0.125 }, kHalf: { value: 0.0011 } };
  const stone = { lift: 0, depth: 0.045, zOn: 0.05, halfW: 0.045, halves: [], vise: null, note: '', spec: { ...DEF } };
  function buildStone(spec) {
    for (const h of stone.halves) { root.remove(h.holder); h.built.dispose(); disposeObject(h.holder); }
    stone.spec = { ...DEF, ...spec };
    stone.halves = [0, 1].map((i) => {
      const built = makeAgate({ kind: stone.spec.kind, seed: stone.spec.seed, size: stone.spec.size, detail: 0.8 }, T), holder = new THREE.Group();
      holder.matrixAutoUpdate = false; holder.add(built.group); root.add(holder);
      built.group.traverse((o) => { if (o.isMesh) { o.castShadow = o.name !== 'quartz'; o.receiveShadow = true; } });
      return { built, holder, side: i === 0 ? 1 : -1, rind: built.group.getObjectByName('rind') };
    });
    stone.note = stone.halves[0].built.note;
    for (const h of stone.halves) {
      const m = h.rind.material;
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, KERF);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKm = position;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKm; uniform float kCut, kOn, kY, kR, kHalf;')
          .replace('#include <color_fragment>', `#include <color_fragment>
          if (kOn > 0.5) { float yr = vKm.y - kY, w = sqrt(max(0.0, kR * kR - yr * yr));
            float cut = step(kCut + vKm.x, w) * step(0.0, w - 0.0001), band = 1.0 - smoothstep(kHalf * 0.6, kHalf * 1.6, abs(vKm.z));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.05, 0.055), cut * band); }`);
      };
      m.customProgramCacheKey = () => 'rindKerf'; m.needsUpdate = true;
    }
    // dół bryły na macie stołu; środek nad szczeliną (płaszczyzna cięcia x = 0)
    const p = stone.halves[0].rind.geometry.attributes.position; let minY = 0, minX = 0, maxX = 0, minZ = 0;
    for (let i = 0; i < p.count; i++) { minY = Math.min(minY, p.getY(i)); minX = Math.min(minX, p.getX(i)); maxX = Math.max(maxX, p.getX(i)); minZ = Math.min(minZ, p.getZ(i)); }
    stone.lift = -minY + 0.003; stone.depth = (maxX - minX) / 2; stone.halfW = -minZ;
    KERF.kY.value = SAW.bladeY - saw.tableTop - stone.lift; KERF.kR.value = saw.bladeR; KERF.kHalf.value = saw.kerf / 2;
    if (stone.vise) { saw.table.remove(stone.vise.group); disposeObject(stone.vise.group); }
    stone.vise = makeSawVise({ halfW: stone.halfW, cy: stone.lift, mats: { alu: MATS.alu, steel: MATS.steel } });
    stone.vise.group.position.set(0, saw.tableTop + 0.0025, stone.zOn); stone.vise.group.visible = false; saw.table.add(stone.vise.group);
    wet(0);
  }
  function wet(w) { for (const h of stone.halves) { const m = h.rind.material; m.color.setScalar(1 - 0.35 * w); m.roughness = 0.93 - 0.5 * w; } }
  // połówka na stole piły (w układzie prefabrykatu): R — przekrój do −x, L — odbicie; model −x = od operatora
  function onTable(h, sep) {
    saw.group.updateMatrix(); saw.table.updateMatrix();
    const M = new THREE.Matrix4().multiplyMatrices(saw.group.matrix, saw.table.matrix).multiply(new THREE.Matrix4().makeTranslation(h.side * sep, saw.tableTop + stone.lift, stone.zOn));
    return h.side > 0 ? M.multiply(RY(-Math.PI / 2)) : M.multiply(RY(Math.PI / 2)).multiply(MIRROR);
  }
  buildStone(DEF);
  for (const h of stone.halves) { h.holder.matrix.copy(onTable(h, 0)); h.holder.matrixWorldNeedsUpdate = true; }

  const kit = { saw, tub, deposit, jets, drops, NDROP, arms, MUD_U, KERF, stone, buildStone, wet, onTable, MATS };
  return {
    root, kit,
    dispose() {
      for (const h of stone.halves) h.built.dispose();
      for (const j of jets) if (j.dispose) j.dispose();
      disposeObject(root, { materials: false });
      for (const m of own) m.dispose();
      for (const m of [skin, armSkin, nail, dropMat, tub.material, lamp.material]) m.dispose();
    },
  };
}

/* ---------------- zachowanie ---------------- */
// stanowisko z boku linii tarczy (zasada przy pile: nie stać w linii cięcia) — tarcza widoczna z ukosa; ciało zwrócone
// lekko w prawo, ku kamieniowi (współrzędne w układzie prefabrykatu)
const EYE = new THREE.Vector3(-0.12, 1.62, 0.44);
const BODY = new THREE.Matrix4().makeTranslation(EYE.x, EYE.y, EYE.z).multiply(new THREE.Matrix4().makeRotationY(-0.2));
const bodyPt = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(BODY);
const SHOULDER = (side) => bodyPt(side * 0.2, -0.29, 0.08), POLE = (side) => new THREE.Vector3(side * 0.75, -1, 0.35).normalize();
// chwyty połówki (w układzie modelu): pchanie — dłonie po bokach, palce do przodu, kciuki na wierzchu, opuszki ≥ 2 cm od
// płaszczyzny cięcia; oglądanie — dłoń z boku u dołu, wskazujący i środkowy z tyłu, kciuk na brzegu przekroju
const GRIPS = { push: { dp: [0.5, 0, -1], F: [-1, -0.25, 0], gap: 0.026, zMax: -0.02 },
  show: { dp: [0.75, -0.5, -0.45], F: [-0.25, 1, -0.2], gap: 0.012, zMax: 0.004, thumbFace: true, start: { f: [POSES.flat.f[0], POSES.flat.f[1], [1.3, 1.5, 0.9, -0.04], [1.35, 1.5, 0.9, -0.08]], t: [0.4, 0.1, 0.1, 0.1] } } };
// przebieg (s): palcami albo w imadle
const TLS = {
  hands: { swOn: [0.8, 1.8, 2.25, 2.7], grabR: [2.7, 3.9], grabL: [1.6, 3.2], push: [4.2, 14.2], back: [14.4, 16.2], swOff: [16.4, 17.4, 17.85, 18.3], regrabR: [18.3, 19.4], lift: [19.8, 22.8], end: 31 },
  vise: { crankR: [0.8, 1.8], clamp: [1.9, 3.1], knobL: [1.0, 2.2], swOn: [3.3, 4.2, 4.65, 5.1], grabR: [5.1, 6.0], push: [6.4, 16.4], back: [16.6, 18.4], swOff: [18.6, 19.6, 20.05, 20.5],
    crankR2: [20.5, 21.3], unclamp: [21.4, 22.4], regrabR: [22.4, 23.4], grabL: [22.2, 23.4], lift: [23.8, 26.8], end: 34 },
};
const VOPEN = 0.008, VCLOSE = -0.0012, VPITCH = 0.006;   // imadło: rozwarcie szczęk, docisk (guma), skok gwintu
const KNOB_P = lerpPose(POSES.relaxed, POSES.fist, 0.75), CRANK_P = lerpPose(POSES.relaxed, POSES.fist, 0.85);
const PALM_C = new THREE.Vector3(0, 0.05, 0.0185);   // środek wnętrza dłoni w układzie dłoni

export const stoneCutBehavior = {
  label: 'Stone cutting (first person)', labelPl: 'Cięcie kamienia (pierwsza osoba)', env: 'land', throttle: [-1, 1], lever: false, firstPerson: true, lodFree: true,
  signals: ['running', 'cutting', 'cut'],   // reguły gry: piła się kręci, tarcza tnie kamień, kamień przecięty
  fits: (prefabId) => prefabId === 'workshop/stone-cut',
  keys: 'the sequence plays by itself · by yourself (4): W / S: push / pull the table · Space: halves to the eyes · mouse: look around (click the view)',
  keysPl: 'przebieg sam · samemu (4): W / S: pchaj / cofaj stół · spacja: połówki do oczu · mysz: rozglądanie (kliknij widok)',
  create(obj, built) {
    const k = built.kit || {}; if (!k.saw || !k.stone) return null;
    const root = built.root, { saw, deposit, jets, drops, NDROP, arms, MUD_U, KERF, stone, onTable } = k;
    const S = { hold: 'hands', ctrl: 'script', speed: 1, kind: stone.spec.kind, seed: stone.spec.seed, size: stone.spec.size };
    let TL = TLS[S.hold], grip = null;
    const SAWO = () => saw.group.position, toL = (v) => v.clone().add(SAWO());   // piła nie jest obrócona w prefabrykacie
    const inv = new THREE.Matrix4();
    const localOf = (o) => o.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);   // punkt części w układzie prefabrykatu
    const halves = () => stone.halves;

    // chwyt połówki opuszkami (rozwiązanie w układzie modelu, dłoń prawa)
    function makeGrip(shape, g) {
      const dp = new THREE.Vector3(...g.dp).normalize(), s = shape.point(dp);
      const e = 0.02, a = shape.point(dp.clone().add(new THREE.Vector3(e, 0, 0))).sub(s), b = shape.point(dp.clone().add(new THREE.Vector3(0, e, 0))).sub(s);
      let n = new THREE.Vector3().crossVectors(a, b).normalize(); if (n.dot(dp) < 0) n.negate();
      const F = new THREE.Vector3(...g.F), Z = n.clone().negate(), Y = F.clone().addScaledVector(Z, -F.dot(Z)).normalize(), X = new THREE.Vector3().crossVectors(Y, Z);
      const R = new THREE.Matrix4().makeBasis(X, Y, Z), o = s.clone().addScaledVector(n, g.gap).sub(PALM_C.clone().applyMatrix4(R));
      const Gm = R.clone().setPosition(o);
      const hand = arms[0].hand, keep = hand.root.matrix.clone(), local = (p) => p.clone().applyMatrix4(Gm);
      const pose = hand.solveGrip((p, r) => { const q = local(p); return q.z > g.zMax + r || shape.contains(q, r); }, g.start || { f: POSES.flat.f, t: [0.2, 0.1, 0.1, 0.1] }, undefined,
        g.thumbFace ? (p, r) => shape.contains(local(p), r) : undefined);
      hand.root.matrix.copy(keep);
      return { M: Gm, pose };
    }
    const grips = () => { const shape = stone.halves[0].built.shape; grip = { push: makeGrip(shape, GRIPS.push), show: makeGrip(shape, GRIPS.show) }; };

    function restM(side) {
      const Y = new THREE.Vector3(-0.25, -0.35, -1).normalize(), Z = new THREE.Vector3(-0.55, -0.8, 0.1); Z.addScaledVector(Y, -Z.dot(Y)).normalize();
      const M = basis(new THREE.Vector3().crossVectors(Y, Z), Y, Z, bodyPt(0.17, -0.5, -0.3));
      return side > 0 ? M : new THREE.Matrix4().copy(MIRROR).multiply(M).multiply(MIRROR);
    }
    const pointTip = (() => { const h = arms[0].hand, keep = h.current; h.pose(POSES.point); const t = h.points().tips[0]; h.pose(keep); return t; })();
    function switchM(name, press) {
      const b = saw.buttons[name], at = b.at.clone().add(new THREE.Vector3(0, 0, 0.004 * (1 - press) - 0.003 * press)).applyMatrix4(b.mesh.parent.matrixWorld).applyMatrix4(inv);
      const Y = new THREE.Vector3(-0.1, -0.5, -1).normalize(), X = new THREE.Vector3(-1, 0, 0.1); X.addScaledVector(Y, -X.dot(Y)).normalize(); const Z = new THREE.Vector3().crossVectors(X, Y);
      const R = basis(X, Y, Z, new THREE.Vector3()); return R.setPosition(at.sub(pointTip.clone().applyMatrix4(R)));
    }
    const _p = [new THREE.Vector3(), new THREE.Vector3()], _q = [new THREE.Quaternion(), new THREE.Quaternion()], _s = new THREE.Vector3();
    function blendM(A, B, s, side) {
      const a = side < 0 ? A.clone().multiply(MIRROR) : A, b = side < 0 ? B.clone().multiply(MIRROR) : B;
      a.decompose(_p[0], _q[0], _s); b.decompose(_p[1], _q[1], _s);
      const M = new THREE.Matrix4().compose(_p[0].lerp(_p[1], s), _q[0].slerp(_q[1], s), new THREE.Vector3(1, 1, 1));
      return side < 0 ? M.multiply(MIRROR) : M;
    }
    const regrip = (tt) => (S.ctrl === 'self' ? Math.min(1, SELF.lift / 0.75) : seg(tt, TL.lift[0], TL.lift[1] - 0.6));
    const gripM = (h, tt) => new THREE.Matrix4().copy(h.holder.matrix).multiply(blendM(grip.push.M, grip.show.M, regrip(tt), 1));
    const gripP = (tt) => lerpPose(grip.push.pose, grip.show.pose, regrip(tt));
    const viseOpen = (tt) => (S.hold !== 'vise' ? VOPEN : VOPEN + (VCLOSE - VOPEN) * (seg(tt, TL.clamp[0], TL.clamp[1]) - seg(tt, TL.unclamp[0], TL.unclamp[1])));
    const crankA = (tt) => (VOPEN - viseOpen(tt)) / VPITCH * Math.PI * 2;
    const Z0 = 0.13, ZEND = -0.055 - stone.zOn + 0.05;   // stół: początek (kamień przed tarczą) i koniec (za osią tarczy)
    let t = 0, motorOn = false, pumpOn = false, rps = 0, cutDone = false, wetness = 0, cutLoad = 0;
    const clicked = { on: false, off: false }, shots = [];
    function tableZ(tt) {
      if (tt < TL.push[0]) return Z0;
      if (tt < TL.push[1]) return Z0 + (ZEND - Z0) * ((tt - TL.push[0]) / (TL.push[1] - TL.push[0]) * 0.92 + seg(tt, TL.push[0], TL.push[1]) * 0.08);
      return ZEND + (Z0 - ZEND) * seg(tt, TL.back[0], TL.back[1]);
    }
    function showM(h, tt) {
      const sway = Math.sin((tt - TL.lift[1]) * 0.9) * 0.12 * seg(tt, TL.lift[1], TL.lift[1] + 1.5);
      const pos = bodyPt(h.side * 0.068, -0.07, -0.27), toEye = EYE.clone().sub(pos).normalize();
      const Z = toEye.applyAxisAngle(UP, h.side * 0.18 + sway), Y = new THREE.Vector3(0, 1, 0).addScaledVector(Z, -Z.y).normalize(), X = new THREE.Vector3().crossVectors(Y, Z);
      const M = basis(X, Y, Z, pos); return h.side > 0 ? M : M.multiply(MIRROR);
    }
    function placePalm(X, Y, Z, at) { const R = basis(X, Y, Z, new THREE.Vector3()); return R.setPosition(at.clone().sub(PALM_C.clone().applyMatrix4(R))); }
    function knobM(side) {
      const at = localOf(stone.vise.knobs.R).add(new THREE.Vector3(0, 0.004, 0.004));
      const M = placePalm(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, -0.25, -1).normalize(), new THREE.Vector3(0, -1, 0.25).normalize(), at);
      return side > 0 ? M : new THREE.Matrix4().copy(MIRROR).multiply(M).multiply(MIRROR);
    }
    function crankM() { const at = localOf(stone.vise.crankKnob).add(new THREE.Vector3(0.016, 0, 0)); return placePalm(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0), new THREE.Vector3(-1, 0, 0), at); }
    function follow(track, tt, side) {
      let i = 0; while (i + 1 < track.length && track[i + 1].t0 <= tt) i++;
      const c = track[i]; if (i === 0) return { M: c.M(tt), P: c.P(tt) };
      const p = track[i - 1], s = seg(tt, c.t0, c.t1);
      return s >= 1 ? { M: c.M(tt), P: c.P(tt) } : { M: blendM(p.M(tt), c.M(tt), s, side), P: lerpPose(p.P(tt), c.P(tt), s) };
    }
    function tracks(pOn, pOff) {
      const kk = (t0, t1, M, P) => ({ t0, t1, M, P: typeof P === 'function' ? P : () => P });
      const rest = (sd) => kk(0, 0, () => restM(sd), POSES.relaxed), swOn = (a) => kk(a[0], a[1], () => switchM('on', pOn), POSES.point), swOff = (a) => kk(a[0], a[1], () => switchM('off', pOff), POSES.point);
      const gr = (h, a) => kk(a[0], a[1], (tt) => gripM(h, tt), gripP), [h0, h1] = halves();
      if (S.hold === 'vise') return {
        R: [rest(1), kk(TL.crankR[0], TL.crankR[1], crankM, CRANK_P), swOn(TL.swOn), kk(TL.grabR[0], TL.grabR[1], () => knobM(1), KNOB_P), swOff(TL.swOff), kk(TL.crankR2[0], TL.crankR2[1], crankM, CRANK_P), gr(h0, TL.regrabR)],
        L: [rest(-1), kk(TL.knobL[0], TL.knobL[1], () => knobM(-1), KNOB_P), gr(h1, TL.grabL)],
      };
      return { R: [rest(1), swOn(TL.swOn), gr(h0, TL.grabR), swOff(TL.swOff), gr(h0, TL.regrabR)], L: [rest(-1), gr(h1, TL.grabL)] };
    }
    const lookAt = new THREE.Vector3(0, BENCH + 0.15, 0), lookCur = lookAt.clone();
    let yawOff = 0, pitchOff = 0, tableMin = 1;
    function kerfTick(onT, sep) { tableMin = Math.min(tableMin, saw.table.position.z); KERF.kCut.value = tableMin + stone.zOn; KERF.kOn.value = onT && sep < 0.0005 ? 1 : 0; }
    function press(pOn, pOff) {
      saw.press('on', pOn); saw.press('off', pOff);
      if (pOn > 0.9 && !clicked.on) { clicked.on = true; shots.push({ sound: 'ui', params: { kind: 0 }, at: localOf(saw.buttons.on.mesh).applyMatrix4(root.matrixWorld).toArray() }); } if (pOn < 0.2) clicked.on = false;
      if (pOff > 0.9 && !clicked.off) { clicked.off = true; shots.push({ sound: 'ui', params: { kind: 0 }, at: localOf(saw.buttons.off.mesh).applyMatrix4(root.matrixWorld).toArray() }); } if (pOff < 0.2) clicked.off = false;
    }
    // przebieg: stan w chwili tt
    function step(tt, dt) {
      const pOn = seg(tt, TL.swOn[1], TL.swOn[2]) * (1 - seg(tt, TL.swOn[2], TL.swOn[3])), pOff = seg(tt, TL.swOff[1], TL.swOff[2]) * (1 - seg(tt, TL.swOff[2], TL.swOff[3]));
      press(pOn, pOff);
      motorOn = tt >= (TL.swOn[1] + TL.swOn[2]) / 2 && tt < (TL.swOff[1] + TL.swOff[2]) / 2; pumpOn = motorOn;
      const target = motorOn ? SAW.rpm / 60 : 0; rps += (target - rps) * (1 - Math.exp(-dt / (motorOn ? 0.5 : 2.5))); if (!motorOn && rps < 0.05) rps = 0;
      saw.setSpin(rps); saw.tick(dt); saw.setTable(tableZ(tt));
      const sep = (cutDone ? 0.5 * saw.kerf : 0) + 0.003 * seg(tt, TL.back[0], TL.back[1]);
      kerfTick(tt < TL.lift[0], sep);
      for (const h of halves()) {
        const Mt = onTable(h, sep);
        if (tt < TL.lift[0]) h.holder.matrix.copy(Mt);
        else { const s = seg(tt, TL.lift[0], TL.lift[1]), A = Mt.clone().premultiply(new THREE.Matrix4().makeTranslation(0, 0.12 * Math.sin(Math.PI * Math.min(1, s * 1.6)) * (1 - s), 0)); h.holder.matrix.copy(blendM(A, showM(h, tt), s, h.side)); }
        h.holder.matrixWorldNeedsUpdate = true;
      }
      root.updateMatrixWorld(true);
      if (stone.vise) { stone.vise.setOpen(viseOpen(tt)); stone.vise.setCrank(crankA(tt)); stone.vise.group.updateMatrixWorld(true); }
      const [hR, hL] = halves(), tr = tracks(pOn, pOff), a = follow(tr.R, tt, 1), b = follow(tr.L, tt, -1);
      arms[0].hand.pose(a.P); arms[1].hand.pose(b.P);
      arms[0].update(SHOULDER(1), a.M, POLE(1)); arms[1].update(SHOULDER(-1), b.M, POLE(-1));
      const swW = localOf(saw.buttons.on.mesh), stoneW = new THREE.Vector3().setFromMatrixPosition(hR.holder.matrix).add(new THREE.Vector3(-0.02, 0.01, -0.02)), showW = bodyPt(0, -0.07, -0.27);
      if (tt < TL.swOn[0] - 0.3) lookAt.copy(stoneW);
      else if (S.hold === 'vise' && tt >= TL.swOff[1] + 0.5 && tt < TL.regrabR[0]) lookAt.copy(stoneW).add(new THREE.Vector3(0.05, 0.03, 0.04));
      else if (tt < TL.grabR[0]) lookAt.copy(swW).lerp(stoneW, 0.6);
      else if (tt < TL.swOff[0] - 0.2) lookAt.copy(stoneW).lerp(toL(saw.bladeC.clone().setY(saw.bladeC.y + saw.bladeR * 0.6)), 0.4);
      else if (tt < TL.regrabR[0]) lookAt.copy(swW).lerp(stoneW, 0.65);
      else if (tt < TL.lift[0] + 0.3) lookAt.copy(stoneW);
      else { const mid = new THREE.Vector3().setFromMatrixPosition(hR.holder.matrix).add(new THREE.Vector3().setFromMatrixPosition(hL.holder.matrix)).multiplyScalar(0.5); lookAt.copy(mid).lerp(showW, seg(tt, TL.lift[1] - 0.5, TL.lift[1] + 0.5)); }
    }

    /* woda: dysze, rozbryzg z cięcia, krople z kamienia (wszystko w układzie prefabrykatu) */
    const D = Array.from({ length: NDROP }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0, life: -1, floor: 0 }));
    const clearDrops = () => { for (const o of D) o.life = -1; for (let i = 0; i < NDROP; i++) drops.setMatrixAt(i, _m.makeScale(0, 0, 0)); drops.instanceMatrix.needsUpdate = true; };   // stan i obraz razem
    const spawn = (p, v, r, floor, drip = false) => { const o = D.find((x) => x.life < 0); if (!o) return; o.p.copy(p); o.v.copy(v); o.r = r; o.life = 0; o.floor = floor; o.drip = drip; };
    const MUD = { water: 0, hands: 0 }, TUB0 = { dist: 0.035, col: new THREE.Color(0x9a9c90) }, TUB1 = { dist: 0.004, col: new THREE.Color(0xd9d8d0) }, MILK = new THREE.Color(0xc4c3bb);
    function mudWater(m) { MUD.water = m; const w = k.tub.material, q = Math.min(1, m * 1.5); w.transmission = 1 - 0.8 * q; w.color.setRGB(1, 1, 1).lerp(MILK, q); w.attenuationDistance = TUB0.dist + (TUB1.dist - TUB0.dist) * q; w.attenuationColor.copy(TUB0.col).lerp(TUB1.col, q); w.roughness = 0.02 + 0.1 * q; }
    const bladeL = () => toL(saw.bladeC);
    function rimContact(h) {
      const hinv = new THREE.Matrix4().copy(h.holder.matrix).invert(), c = bladeL(), R = saw.bladeR, out = [], free = [], p = new THREE.Vector3();
      let prev = false, any = false;
      for (let th = -2; th <= 2; th += 0.02) {
        p.set(0.0006, c.y + R * Math.cos(th), c.z + R * Math.sin(th)).applyMatrix4(hinv);
        const ins = h.built.shape.contains(p); any = any || ins;
        if (prev && !ins) out.push(th);
        else if (!ins && th > -0.7 && th < 1.0 && c.y + R * Math.cos(th) > SAWO().y + saw.tableTop + 0.004) free.push(th);
        prev = ins;
      }
      return { exits: out, free, any };
    }
    const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q2 = new THREE.Quaternion(), _sc = new THREE.Vector3();
    let feedNow = 0, lastTable = 0, contactNow = false;
    const onTableNow = (tt) => (S.ctrl === 'self' ? SELF.lift === 0 : tt < TL.lift[0]);
    function water(tt, dt) {
      feedNow = dt > 0 ? Math.abs(saw.table.position.z - lastTable) / dt : 0; lastTable = saw.table.position.z;
      const vRim = 2 * Math.PI * saw.bladeR * rps, O = SAWO();
      const stoneTopAt = (x, z) => { const h = halves()[0], hinv = new THREE.Matrix4().copy(h.holder.matrix).invert(); for (let y = O.y + saw.tableTop + 0.11; y > O.y + saw.tableTop; y -= 0.002) { if (h.built.shape.contains(_v.set(Math.abs(x) + 0.0006, y, z).applyMatrix4(hinv))) return y; } return -Infinity; };
      saw.nozzles.forEach((nz, i) => {
        const o = toL(nz.origin), hitY = Math.max(O.y + nz.hitY, onTableNow(tt) ? stoneTopAt(o.x * 0.5, o.z - 0.012) : -Infinity);
        jets[i].update(dt, { origin: o, dir: nz.dir, v: pumpOn ? 1.2 : 0, floorY: hitY, on: pumpOn, g: G });
      });
      if (!(rps > 2 && onTableNow(tt))) cutLoad = 0;
      contactNow = false;
      if (rps > 2 && onTableNow(tt)) {
        const { exits, free, any } = rimContact(halves()[0]); contactNow = any; if (any) SELF.touched = true;
        if (any && wetness < 1) { wetness = Math.min(1, wetness + dt * 0.8); k.wet(wetness); }
        cutLoad += ((any ? 0.55 + 0.45 * Math.min(1, feedNow / 0.019) : 0) - cutLoad) * Math.min(1, dt * 12);
        if (any) {
          mudWater(Math.min(1, MUD.water + cutLoad * dt * 0.12)); MUD.hands = Math.min(0.45, MUD.hands + cutLoad * dt * 0.05); MUD_U.uMud.value = MUD.hands;
          if (Math.random() < dt * 20) for (const sx of [-1, 1]) deposit.splat(sx * (0.008 + Math.random() * stone.depth * 0.6), stone.zOn + (Math.random() - 0.5) * stone.depth * 1.6, 0.004 + Math.random() * 0.008, 0.12);
        }
        const c = bladeL(), R = saw.bladeR, rate = Math.min(1, rps / 48) * 1500 * dt;
        for (const th of exits) for (let q = 0; q < rate / Math.max(1, exits.length); q++) {
          const p = new THREE.Vector3((Math.random() - 0.5) * 0.004, c.y + R * Math.cos(th), c.z + R * Math.sin(th)), tang = new THREE.Vector3(0, -Math.sin(th), Math.cos(th));
          const sp = vRim * (0.05 + Math.random() * 0.1), v = tang.multiplyScalar(sp).add(new THREE.Vector3((Math.random() - 0.5) * 1.6, Math.random() * 0.8, (Math.random() - 0.5) * 0.8));
          spawn(p, v, 0.0006 + Math.random() * 0.0014, O.y + saw.waterY);
          if (Math.random() < 0.35) spawn(p.clone().add(new THREE.Vector3((Math.random() < 0.5 ? -1 : 1) * 0.003, 0, 0)), new THREE.Vector3((Math.random() - 0.5) * 2.4, Math.random() * 1.2, (Math.random() - 0.3) * 1.2), 0.0002 + Math.random() * 0.0003, O.y + saw.waterY);
        }
        const film = Math.min(1, rps / 48) * 520 * dt;
        for (let q = 0; q < film && free.length; q++) {
          const th = free[Math.floor(Math.random() * free.length)], p = new THREE.Vector3((Math.random() - 0.5) * 0.003, c.y + R * Math.cos(th), c.z + R * Math.sin(th)), tang = new THREE.Vector3(0, -Math.sin(th), Math.cos(th));
          spawn(p, tang.multiplyScalar(vRim * (0.03 + Math.random() * 0.05)).add(new THREE.Vector3((Math.random() - 0.5) * 0.5, Math.random() * 0.4, 0)), 0.0004 + Math.random() * 0.0008, O.y + saw.waterY);
        }
      }
      if (!cutDone && (S.ctrl === 'self' ? SELF.touched && onTableNow(tt) : tt > TL.push[0] + 2) && rimContact(halves()[0]).any === false) cutDone = true;
      if (wetness > 0.5 && !onTableNow(tt)) for (const h of halves()) if (Math.random() < dt * 2) {
        const rp = h.rind.geometry.attributes.position; let lo = null;
        for (let q = 0; q < 40; q++) { const i = Math.floor(Math.random() * rp.count); const w = new THREE.Vector3().fromBufferAttribute(rp, i).applyMatrix4(h.holder.matrix); if (!lo || w.y < lo.y) lo = w; }
        spawn(lo, new THREE.Vector3(0, -0.05, 0), 0.0016 + Math.random() * 0.0008, BENCH, true);
      }
      for (let i = 0; i < NDROP; i++) {
        const o = D[i];
        if (o.life < 0) continue;
        o.life += dt; o.v.y -= G * dt; o.v.multiplyScalar(Math.exp(-dt * (o.r < 0.001 ? 3 : 0.6))); o.p.addScaledVector(o.v, dt);
        if (!o.drip && o.v.y < 0 && o.p.y < O.y + saw.tableTop + 0.003 && o.p.y > O.y + saw.tableTop - 0.01) {
          const lx = o.p.x - O.x, lz = o.p.z - O.z - saw.table.position.z;
          if (Math.abs(lx) > SAW.slot / 2 && Math.abs(lx) < SAW.tableW / 2 && Math.abs(lz) < SAW.tableL / 2) { deposit.splat(lx, lz, o.r * 4 + 0.003, 0.12); o.life = 4; }
        }
        if (o.p.y < o.floor || o.life > 3) {
          if (o.drip && o.p.y < o.floor && Math.random() < 0.6) shots.push({ sound: 'splash', params: { size: 0.02 }, at: o.p.clone().applyMatrix4(root.matrixWorld).toArray(), gain: 0.25 });
          o.life = -1; _m.makeScale(0, 0, 0); drops.setMatrixAt(i, _m); continue;
        }
        const sp = o.v.length(), st = 1 + Math.min(2, sp * 0.4); _q2.setFromUnitVectors(UP, sp > 1e-4 ? _v.copy(o.v).divideScalar(sp) : UP);
        _m.compose(o.p, _q2, _sc.set(o.r / Math.sqrt(st), o.r * st, o.r / Math.sqrt(st))); drops.setMatrixAt(i, _m);
      }
      drops.instanceMatrix.needsUpdate = true;
      deposit.flush();
      tickLiquids(dt);
    }

    /* sterowanie samemu: W / S — pchaj / cofaj stół, czynności — piła, chwyt / imadło, połówki do oczu */
    const SELF = { z: Z0, motor: false, lift: 0, liftTo: 0, grip: false, clamp: 0, touched: false, msg: '', msgT: 0, hand: { R: null, L: null }, act: null, liftKey: false };
    const say = (pl, en) => { SELF.msg = T(pl, en); SELF.msgT = 2.5; };
    function aim(side, M, P, dur = 0.7) {
      const a = arms[side > 0 ? 0 : 1], cur = SELF.hand[side > 0 ? 'R' : 'L'];
      const from = cur ? { M: a.hand.root.matrix.clone(), P: a.hand.current } : { M: M(), P: P() };
      SELF.hand[side > 0 ? 'R' : 'L'] = { from, M, P, t: 0, dur };
    }
    const holdTarget = (side) => {
      if (SELF.lift > 0 || SELF.liftTo > 0 || (S.hold === 'hands' && SELF.grip)) return [() => gripM(halves()[side > 0 ? 0 : 1], 0), () => gripP(0)];
      if (S.hold === 'vise' && SELF.clamp > 0.99) return [() => knobM(side), () => KNOB_P];
      return [() => restM(side), () => POSES.relaxed];
    };
    const home = (side, dur) => { const [M, P] = holdTarget(side); aim(side, M, P, dur); };
    function selfSwitch() { if (SELF.act) return; SELF.act = { kind: 'switch', name: SELF.motor ? 'off' : 'on', t: 0 }; aim(1, () => switchM(SELF.act ? SELF.act.name : 'on', (SELF.act && SELF.act.press) || 0), () => POSES.point, 0.6); }
    function selfGrip() {
      if (SELF.act) return;
      if (SELF.lift > 0) return say('Najpierw odłóż połówki (spacja).', 'Put the halves down first (Space).');
      if (S.hold === 'hands') { SELF.grip = !SELF.grip; home(1); home(-1); }
      else if (SELF.z < 0.12 && !cutDone && SELF.clamp > 0.99) say('Najpierw cofnij kamień od tarczy (S).', 'Pull the stone back from the blade first (S).');
      else { SELF.act = { kind: 'crank', to: SELF.clamp > 0.5 ? 0 : 1, t: 0 }; aim(1, crankM, () => CRANK_P, 0.6); aim(-1, () => knobM(-1), () => KNOB_P, 0.6); }
    }
    function selfLift() {
      if (SELF.act) return;
      if (!cutDone) return say('Kamień jeszcze nie jest przecięty.', 'The stone is not cut through yet.');
      if (rps > 3 && SELF.lift === 0) return say('Poczekaj, aż tarcza stanie.', 'Wait for the blade to stop.');
      if (S.hold === 'vise' && SELF.clamp > 0.01) return say('Najpierw poluzuj imadło.', 'Loosen the vise first.');
      SELF.liftTo = SELF.liftTo > 0 ? 0 : 1; SELF.grip = true; home(1, 0.5); home(-1, 0.5);
    }
    function stepSelf(dt, push) {
      const A = SELF.act; let pOn = 0, pOff = 0;
      if (A) {
        A.t += dt;
        if (A.kind === 'switch') {
          A.press = seg(A.t, 0.6, 0.85) * (1 - seg(A.t, 0.9, 1.2)); if (A.name === 'on') pOn = A.press; else pOff = A.press;
          if (A.t > 0.85 && !A.done) { A.done = true; SELF.motor = A.name === 'on'; }
          if (A.t > 1.2) { SELF.act = null; home(1, 0.6); }
        } else if (A.kind === 'crank') {
          if (A.t > 0.7) SELF.clamp += (A.to > SELF.clamp ? 1 : -1) * dt / 1.2;
          SELF.clamp = Math.max(0, Math.min(1, SELF.clamp));
          if (A.t > 0.7 && SELF.clamp === A.to) { SELF.act = null; home(1, 0.6); home(-1, 0.6); }
        }
      }
      press(pOn, pOff);
      motorOn = pumpOn = SELF.motor;
      const held = SELF.lift === 0 && !SELF.act && (S.hold === 'hands' ? SELF.grip : SELF.clamp > 0.99);
      let v = held ? push * (push < 0 ? 0.015 : 0.04) : 0;   // pchanie 15 mm/s, cofanie 40 mm/s
      if (v < 0 && contactNow && rps < 15) { v = 0; if (SELF.msgT <= 0) say('Tarcza nie tnie — włącz piłę albo cofnij (S).', 'The blade is not cutting — switch it on or pull back (S).'); }
      SELF.z = Math.max(ZEND - 0.02, Math.min(Z0, SELF.z + v * dt));
      const loadDrop = contactNow ? Math.min(0.45, Math.max(0, -v) / 0.015 * 0.08) : 0;
      const target = SELF.motor ? SAW.rpm / 60 * (1 - loadDrop) : 0; rps += (target - rps) * (1 - Math.exp(-dt / (SELF.motor ? 0.5 : 2.5))); if (!SELF.motor && rps < 0.05) rps = 0;
      saw.setSpin(rps); saw.tick(dt); saw.setTable(SELF.z);
      if (stone.vise) { const d = VOPEN + (VCLOSE - VOPEN) * SELF.clamp; stone.vise.setOpen(d); stone.vise.setCrank((VOPEN - d) / VPITCH * Math.PI * 2); }
      SELF.lift += Math.sign(SELF.liftTo - SELF.lift) * Math.min(Math.abs(SELF.liftTo - SELF.lift), dt / 2.6);
      const sep = cutDone ? 0.5 * saw.kerf + 0.002 : 0, sL = ease(SELF.lift);
      kerfTick(SELF.lift === 0, sep);
      for (const h of halves()) {
        const Mt = onTable(h, sep);
        if (SELF.lift <= 0) h.holder.matrix.copy(Mt);
        else { const A2 = Mt.clone().premultiply(new THREE.Matrix4().makeTranslation(0, 0.12 * Math.sin(Math.PI * Math.min(1, sL * 1.6)) * (1 - sL), 0)); h.holder.matrix.copy(blendM(A2, showM(h, t), sL, h.side)); }
        h.holder.matrixWorldNeedsUpdate = true;
      }
      root.updateMatrixWorld(true);
      for (const [side, key, arm] of [[1, 'R', arms[0]], [-1, 'L', arms[1]]]) {
        if (!SELF.hand[key]) home(side, 0.01);
        const H = SELF.hand[key]; H.t += dt; const s = ease(H.t / H.dur);
        const M = s >= 1 ? H.M() : blendM(H.from.M, H.M(), s, side), P = s >= 1 ? H.P() : lerpPose(H.from.P, H.P(), s);
        arm.hand.pose(P); arm.update(SHOULDER(side), M, POLE(side));
      }
      const stoneW = new THREE.Vector3().setFromMatrixPosition(halves()[0].holder.matrix).add(new THREE.Vector3(-0.02, 0.01, -0.02));
      if (SELF.act && SELF.act.kind === 'switch') lookAt.copy(localOf(saw.buttons.on.mesh)).lerp(stoneW, 0.6);
      else if (SELF.lift > 0) { const mid = new THREE.Vector3().setFromMatrixPosition(halves()[0].holder.matrix).add(new THREE.Vector3().setFromMatrixPosition(halves()[1].holder.matrix)).multiplyScalar(0.5); lookAt.copy(mid).lerp(bodyPt(0, -0.07, -0.27), seg(SELF.lift, 0.7, 1)); }
      else lookAt.copy(stoneW);
      if (SELF.msgT > 0) SELF.msgT -= dt;
    }

    // od nowa: rebuild — nowy kamień (odmiana, trzymanie)
    function restart(rebuild) {
      TL = TLS[S.hold];
      if (rebuild) k.buildStone({ kind: S.kind, seed: S.seed, size: S.size });
      else k.wet(0);
      grips();
      if (stone.vise) stone.vise.group.visible = S.hold === 'vise';
      t = 0; rps = 0; cutDone = false; wetness = 0; cutLoad = 0; yawOff = pitchOff = 0; tableMin = 1;
      mudWater(0); MUD.hands = 0; MUD_U.uMud.value = 0; deposit.clear();
      clearDrops();
      Object.assign(SELF, { z: Z0, motor: false, lift: 0, liftTo: 0, grip: false, clamp: 0, touched: false, msg: '', msgT: 0, act: null, hand: { R: null, L: null } });
      root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
      if (S.ctrl === 'self') stepSelf(0, 0); else step(0, 0); lookCur.copy(lookAt);
    }
    for (const a of arms) a.group.visible = true;
    restart(false);

    const camRot = new THREE.Vector3();
    const ACTIONS = () => [
      { id: 'saw', label: T('Piła wł. / wył.', 'Saw on / off'), kind: 'toggle', on: S.ctrl === 'self' ? SELF.motor : motorOn },
      { id: 'grip', label: S.hold === 'vise' ? T('Imadło: zaciśnij / poluzuj', 'Vise: clamp / loosen') : T('Chwyć / puść kamień', 'Grip / let go'), kind: 'toggle', on: S.hold === 'vise' ? SELF.clamp > 0.5 : SELF.grip },
      { id: 'lift', label: T('Połówki do oczu / odłóż', 'Halves to the eyes / put down'), kind: 'toggle', on: SELF.liftTo > 0 },
      { id: 'ctrl', label: S.ctrl === 'self' ? T('Samemu (przełącz na przebieg)', 'By yourself (switch to the sequence)') : T('Przebieg (przełącz na samemu)', 'Sequence (switch to by yourself)'), kind: 'toggle', on: S.ctrl === 'self' },
      { id: 'hold', label: S.hold === 'vise' ? T('W imadle (przełącz na palcami)', 'In a vise (switch to by hand)') : T('Palcami (przełącz na imadło)', 'By hand (switch to the vise)'), kind: 'toggle', on: S.hold === 'vise' },
      { id: 'kind', label: T(`Agat: ${AGATE_KINDS[S.kind].namePl} (następny)`, `Agate: ${AGATE_KINDS[S.kind].name} (next)`), kind: 'once' },
      { id: 'stone', label: T(`Kamień nr ${S.seed} (następny)`, `Stone no. ${S.seed} (next)`), kind: 'once' },
      { id: 'size', label: T(`Wielkość ${Math.round(S.size * 100)} cm (następna)`, `Size ${Math.round(S.size * 100)} cm (next)`), kind: 'once' },
      { id: 'restart', label: T('Od nowa', 'Start over'), kind: 'once' },
      { id: 'speed', label: T(`Tempo ×${String(S.speed).replace('.', ',')}`, `Pace ×${S.speed}`), kind: 'once' },
    ];
    return {
      step(dt, c = {}) {
        root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
        // rozglądanie: mysz obraca głowę względem miejsca, w które patrzy (jak na poligonie, bez obrotu ciała)
        yawOff -= c.lookX || 0; pitchOff = Math.max(-0.8, Math.min(0.8, pitchOff - (c.lookY || 0)));
        const sdt = dt * S.speed;
        if (S.ctrl === 'self') {
          if (c.lift && !SELF.liftKey) selfLift();
          SELF.liftKey = !!c.lift;
          t += sdt; stepSelf(sdt, (c.throttle || 0) > 0.1 ? -1 : (c.throttle || 0) < -0.1 ? 1 : 0);
        } else { t = Math.min(TL.end, t + sdt); step(t, sdt); }
        water(t, sdt);
        lookCur.lerp(lookAt, 1 - Math.exp(-dt * 3));
      },
      camera(cam, target) {
        const eye = EYE.clone().add(new THREE.Vector3(0, Math.sin(t * 1.6) * 0.003, 0)).applyMatrix4(root.matrixWorld);
        cam.position.copy(eye); cam.lookAt(lookCur.clone().applyMatrix4(root.matrixWorld));
        cam.rotateOnWorldAxis(UP, yawOff); cam.rotateX(pitchOff);
        target.copy(eye).add(cam.getWorldDirection(camRot).multiplyScalar(0.1));
      },
      hud: () => ({ speed: rps * 60, unit: 'min⁻¹', text: `${T('posuw', 'feed')} ${(feedNow * 1000).toFixed(0)} mm/s${cutDone ? ' · ' + T('przecięty', 'cut through') : ''}${SELF.msgT > 0 ? ' · ' + SELF.msg : ''}` }),
      signals: () => ({ running: rps > 1, cutting: contactNow && rps > 2, cut: cutDone }),
      sound() {
        const out = { loops: [{ key: 'saw', sound: 'stonesaw', params: { rpm: rps * 60, load: cutLoad, water: pumpOn ? 1 : Math.min(0.4, rps / 48) }, level: 1, at: bladeL().applyMatrix4(root.matrixWorld).toArray() }], shots: shots.splice(0) };
        return out;
      },
      actions: ACTIONS,
      act(id) {
        if (id === 'saw') { if (S.ctrl !== 'self') { S.ctrl = 'self'; restart(false); } selfSwitch(); }
        else if (id === 'grip') { if (S.ctrl !== 'self') { S.ctrl = 'self'; restart(false); } selfGrip(); }
        else if (id === 'lift') { if (S.ctrl !== 'self') { S.ctrl = 'self'; restart(false); } selfLift(); }
        else if (id === 'ctrl') { S.ctrl = S.ctrl === 'self' ? 'script' : 'self'; restart(false); }
        else if (id === 'hold') { S.hold = S.hold === 'vise' ? 'hands' : 'vise'; restart(true); }
        else if (id === 'kind') { S.kind = KINDS[(KINDS.indexOf(S.kind) + 1) % KINDS.length]; restart(true); }
        else if (id === 'stone') { S.seed = S.seed % SEED_MAX + 1; restart(true); }
        else if (id === 'size') { S.size = SIZES[(SIZES.indexOf(S.size) + 1) % SIZES.length]; restart(true); }
        else if (id === 'speed') { S.speed = SPEEDS[(SPEEDS.indexOf(S.speed) + 1) % SPEEDS.length]; }
        else if (id === 'restart') restart(false);
        else return undefined;
        const a = ACTIONS().find((x) => x.id === id); return a && a.kind === 'toggle' ? a.on : undefined;
      },
      state: () => ({ t, rps, rpm: Math.round(rps * 60), load: cutLoad, motorOn, pumpOn, cutDone, wetness, table: saw.table.position.z, drops: D.filter((o) => o.life >= 0).length, mud: { ...MUD }, ...S }),
      save: () => ({ hold: S.hold, ctrl: S.ctrl, speed: S.speed, kind: S.kind, seed: S.seed, size: S.size }),
      load(d) {
        if (!d || typeof d !== 'object') return;
        if (d.hold === 'hands' || d.hold === 'vise') S.hold = d.hold;
        if (d.ctrl === 'script' || d.ctrl === 'self') S.ctrl = d.ctrl;
        if (SPEEDS.includes(d.speed)) S.speed = d.speed;
        if (typeof d.kind === 'string' && Object.hasOwn(AGATE_KINDS, d.kind)) S.kind = d.kind;
        if (Number.isInteger(d.seed) && d.seed >= 1 && d.seed <= SEED_MAX) S.seed = d.seed;
        if (SIZES.includes(d.size)) S.size = d.size;
        restart(true);
      },
      reset() {
        // po grze: kamień na stole, ręce schowane, piła stoi, woda czysta
        S.hold = 'hands'; S.ctrl = 'script'; S.speed = 1;
        if (S.kind !== DEF.kind || S.seed !== DEF.seed || S.size !== DEF.size) { Object.assign(S, { kind: DEF.kind, seed: DEF.seed, size: DEF.size }); k.buildStone(DEF); }
        restart(false);
        saw.setSpin(0); saw.press('on', 0); saw.press('off', 0); saw.setTable(Z0);
        for (const h of halves()) { h.holder.matrix.copy(onTable(h, 0)); h.holder.matrixWorldNeedsUpdate = true; }
        KERF.kOn.value = 0;
        for (const j of jets) j.update(0, { origin: new THREE.Vector3(), dir: new THREE.Vector3(0, -1, 0), v: 0, floorY: 0, on: false, g: G });
        for (const a of arms) a.group.visible = false;
      },
    };
  },
};
