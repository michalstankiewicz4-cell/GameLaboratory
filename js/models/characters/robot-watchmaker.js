// Robot-zegarmistrz — postać Claude'a #1 do blogów w postaci filmu (właściciel, 2026-12-24/25: awatar złożony z części,
// które da się oglądać osobno i rozkładać). Kulista mosiężna głowa z ciepłym światłem za kratką: gdy mówi, światło
// faluje. Jedno oko — lupa zegarmistrzowska, wysuwa się, gdy patrzy na coś z bliska. W głowie mechanizm zegarowy
// (koła ClockKit), na skórzanym fartuchu kieszeń ze zgniecioną puszką ze Złomowiska (JunkKit).
// buildRobot({ light = true }) → { group, parts, pose(p), animate(t, o), explode(k), show(id | null), eye(v), info, dispose }
//   pose — ustawienie wprost (wszystko opcjonalne): sit 0…1, yaw, look [obrót, pochylenie] głowy (rad), tilt (przechylenie),
//     lean (tułów w przód), feet (rad — cofnięcie goleni na siedząco), loupe 0…1 (wysunięcie), lid 0…1 (1 — zamknięte), brow −1…1, talk 0…1 (siła fali), handL / handR
//     { p: [x, y, z] nadgarstka w układzie bioder, r: [x, y, z] (rad), curl 0…1 }, t — czas (koła, fala)
//   animate(t, { sit, gesture, plan, at, seed }) — zachowanie jako funkcja czasu, bez pamięci (film pyta o dowolną chwilę):
//     from, blend 0…1 — przejście z gestu from do gesture (0 — jeszcze from); look — [obrót, pochylenie] dodane do ruchu głowy;
//     walk — { s: droga [m], k: 0…1 (siła chodu) }; stopa podparcia stoi w miejscu, bo krok liczy się z drogi, nie z czasu;
//     point — [x, y, z] cel gestu „point” w układzie postaci; reach — { p: [x, y, z], k } sięganie prawą ręką (np. po kartkę)
//     plan — plan ust SpeechKit / VoiceKit, at — chwila w wypowiedzi (s); gesture: jeden z GESTURES
//   explode(k) — części rozsunięte (0 — złożony, 1 — rozłożony); show(id) — tylko jedna część (null — wszystkie)
// Metry, y w górę, przód ku +z; początek układu na podłodze pod biodrami. Stoi: 1,60 m, siedzi na fotelu 0,47 m: oko 1,2 m.
import * as THREE from '../../../vendor/three/three.module.js';
import { PRESETS, makeMaterial } from '../../render/materials/matkit.js';
import { metricUV } from '../../render/materials/metric-uv.js';
import { mesh, rbox, rod } from '../studio/common.js';
import { mergeStatic } from '../../render/merge-static.js';
import { clockWheel, pinion, arbor } from '../mech/clock/wheels.js';
import { ratchet } from '../mech/clock/ratchet.js';
import { build as crushedCan } from '../junkyard/items/can-crushed.js';
import { mouthAt } from '../../scripts/lipsync.js';
import { blinkAt } from '../../render/video/crt-face.js';
import { GESTURES, listed } from './list.js';

export const info = { id: 'robot-watchmaker', name: listed('robot-watchmaker').name, namePl: listed('robot-watchmaker').namePl, version: '1.2.0', height: 1.6 };
export { GESTURES };
const D = { ankle: 0.075, shin: 0.4, thigh: 0.38, hipX: 0.085, shX: 0.19, shY: 0.375, arm: 0.26, fore: 0.25, neck: 0.44, head: 0.62, seat: 0.55, R: 0.125 };
const STAND = D.ankle + D.shin + D.thigh, WARM = 0xffa04a, PI = Math.PI, TAU = PI * 2, rad = (d) => d * PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), fin = (v, d) => (Number.isFinite(v) ? v : d), mix = (a, b, k) => a + (b - a) * k, sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

let MATS = null;
function materials() {
  if (MATS) return MATS;
  const mk = (d, name) => { const { label, ...def } = d, m = makeMaterial(def, { res: 512 }).material; m.name = name; return m; }, st = (o, name) => { const m = new THREE.MeshStandardMaterial(o); m.name = name; return m; };
  MATS = {
    brass: mk({ ...PRESETS.copper, color: '#c99b48', tile: 0.5, roughness: 0.24, brushed: 0.03, wear: 0.04, dirt: 0.04, bump: 0.3 }, 'brass'),
    dark: mk({ ...PRESETS.copper, color: '#7d5a2c', tile: 0.4, roughness: 0.4, brushed: 0.2, wear: 0.2, dirt: 0.2 }, 'aged brass'),
    steel: mk({ ...PRESETS.brushed, color: '#aab0b5', tile: 0.4, roughness: 0.3, brushed: 0.4, wear: 0.1 }, 'steel'),
    leather: mk({ ...PRESETS.plaster, color: '#6e4224', color2: '#4f2c16', tile: 0.35, trowel: 0.35, roughness: 0.62, bump: 0.5, wear: 0.05, dirt: 0.15 }, 'apron leather'),
    black: st({ color: 0x15161a, roughness: 0.38, metalness: 0.15 }, 'black (loupe)'), rubber: st({ color: 0x1b1b1c, roughness: 0.85 }, 'rubber'),
    blued: st({ color: 0x1f3a86, roughness: 0.22, metalness: 1 }, 'blued steel'), stitch: st({ color: 0xd9b27a, roughness: 0.8 }, 'stitches'),
  };
  return MATS;
}

/* ---------------- geometria ---------------- */
// zamknięty wycinek czaszy kuli: promień zewn. R, wewn. r, kąt od góry th0…th1, kąt wokół osi ph0…ph1 (0 — przód, +z);
// pełny obrót — bez ścian bocznych, przy biegunie — bez obręczy
function patch(R, r, th0, th1, ph0 = 0, ph1 = TAU, nt = 16, np = 48) {
  const P = [], N = [], I = [], full = ph1 - ph0 > TAU - 1e-6, dir = (th, ph) => [Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)];
  const at = (i, j) => dir(th0 + (th1 - th0) * i / nt, ph0 + (ph1 - ph0) * j / np);
  const grid = (nu, nv, f) => { const b = P.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const [p, n] = f(i, j); P.push(...p); N.push(...n); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b + i * (nv + 1) + j, c = a + nv + 1; I.push(a, c, a + 1, a + 1, c, c + 1); } };
  const s = (d, k) => d.map((x) => x * k);
  grid(nt, np, (i, j) => { const d = at(i, j); return [s(d, R), d]; });
  grid(nt, np, (i, j) => { const d = at(i, np - j); return [s(d, r), s(d, -1)]; });
  if (th0 > 1e-4) grid(1, np, (i, j) => { const d = at(0, j); return [s(d, i ? R : r), dir(th0 - PI / 2, ph0 + (ph1 - ph0) * j / np)]; });
  if (th1 < PI - 1e-4) grid(1, np, (i, j) => { const d = at(nt, j); return [s(d, i ? r : R), dir(th1 + PI / 2, ph0 + (ph1 - ph0) * j / np)]; });
  if (!full) { grid(nt, 1, (i, j) => { const d = at(i, 0); return [s(d, j ? R : r), [-Math.cos(ph0), 0, Math.sin(ph0)]]; }); grid(nt, 1, (i, j) => { const d = at(i, np); return [s(d, j ? r : R), [Math.cos(ph1), 0, -Math.sin(ph1)]]; }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); return g;
}
// bryła toczona wokół y: profil [r, y] od dołu osi do góry osi (zamknięta)
const turned = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
// obręcz toczona wokół y o przekroju prostokąta z fazą
const ring = (ri, ro, h, seg = 48, f = 0.0015) => turned([[ri, -h / 2], [ro - f, -h / 2], [ro, -h / 2 + f], [ro, h / 2 - f], [ro - f, h / 2], [ri, h / 2], [ri, -h / 2]], seg);
// gięty płat skóry: x — szerokość, y — od góry w dół, wygięty na walcu o promieniu q (środek wygięcia za płatem)
function sheet(w0, w1, h, q, t, nx = 24, ny = 14, bend = () => 0) {
  const P = [], I = [], row = nx + 1, S = (ny + 1) * row;
  for (const o of [t, 0]) for (let i = 0; i <= ny; i++) for (let j = 0; j <= nx; j++) { const v = i / ny, a = (j / nx - 0.5) * mix(w0, w1, sm(v * 1.3)) / q; P.push(Math.sin(a) * (q + o), -v * h, Math.cos(a) * (q + o) - q + bend(v)); }
  const quad = (a, b, c, d) => I.push(a, b, c, c, b, d);
  for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) { const a = i * row + j; quad(a, a + row, a + 1, a + row + 1); quad(S + a + 1, S + a + row + 1, S + a, S + a + row); }
  for (let j = 0; j < nx; j++) { quad(S + j, j, S + j + 1, j + 1); const b = ny * row + j; quad(b, S + b, b + 1, S + b + 1); }
  for (let i = 0; i < ny; i++) { const a = i * row, b = a + nx; quad(S + a, S + a + row, a, a + row); quad(b, b + row, S + b, S + b + row); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const capsule = (r, L) => new THREE.CapsuleGeometry(r, L, 6, 14).rotateX(PI / 2).translate(0, 0, L / 2);   // wzdłuż +z od stawu

/* ---------------- światło mowy i oko: jeden shader na płaskiej tarczy / czaszy ---------------- */
// fala: u — kąt wokół głowy (−1…1), v — wysokość w szczelinie (−1…1); uTalk 0 — równe ciepłe światło, 1 — fala
function voiceMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ color: 0x050302, emissive: 0xff8a2a, emissiveIntensity: 1, roughness: 0.6 }); m.name = 'voice light';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRob;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRob = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRob; uniform float uTalk, uTime, uRound;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec3 q = normalize(vRob); float u = atan(q.x, q.z) / 1.0, v = (acos(clamp(q.y, -1.0, 1.0)) - 1.99) / 0.25;
  float env = exp(-u * u * mix(1.6, 5.0, uRound)), y = env * uTalk * (0.55 * sin(u * 9.0 - uTime * 13.0) + 0.35 * sin(u * 17.0 + uTime * 21.0) + 0.2 * sin(u * 29.0 - uTime * 33.0));
  float w = 0.13 + 0.17 * uTalk * env, line = exp(-pow((v - y * 1.15) / w, 2.0)), calm = exp(-v * v * 3.0 - u * u * 1.2) * (0.55 + 0.05 * sin(uTime * 1.7));
  totalEmissiveRadiance *= mix(2.2 * calm, 0.25 * calm + 7.0 * line, clamp(uTalk * 3.0, 0.0, 1.0)); }`);
  };
  m.customProgramCacheKey = () => 'robot-voice'; return m;
}
// oko za szkłem lupy: ciemna tarcza, bursztynowa tęczówka z żebrami przesłony, ciemna źrenica, powieki (dwie zasuwy)
function eyeMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ color: 0x0b0806, emissive: WARM, emissiveIntensity: 1, roughness: 0.5 }); m.name = 'eye';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vEye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = position.xy / 0.031;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vEye; uniform float uLid, uPupil; uniform vec2 uGaze;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec2 p = vEye - uGaze; float r = length(p), a = atan(p.y, p.x), pu = uPupil;
  float iris = smoothstep(pu, pu + 0.05, r) * (1.0 - smoothstep(0.66, 0.74, r)), blades = 0.72 + 0.28 * smoothstep(0.0, 0.25, abs(fract((a + r * 1.4) * 9.0 / 6.2831853) - 0.5) * 2.0);
  float spark = 1.0 - smoothstep(0.03, 0.09, length(p - vec2(-0.13, 0.15)));
  float open = 1.0 - uLid, lid = 1.0 - smoothstep(open * 1.02 - 0.03, open * 1.02 + 0.01, abs(vEye.y + 0.12 * uLid));
  totalEmissiveRadiance *= lid * (iris * blades * mix(2.6, 0.9, clamp((r - pu) / 0.45, 0.0, 1.0)) + spark * 2.5);
  diffuseColor.rgb = mix(vec3(0.30, 0.21, 0.09), diffuseColor.rgb, lid); }`);
  };
  m.customProgramCacheKey = () => 'robot-eye'; return m;
}

export function buildRobot({ light = true } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = 'watchmaker robot';
  const J = {}, joint = (id, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.name = 'joint ' + id; o.position.set(x, y, z); parent.add(o); J[id] = o; o.userData.base = o.position.clone(); return o; };
  // część: grupa w układzie swojego stawu; out — dokąd odjeżdża przy rozkładaniu (m)
  const parts = [], part = (id, name, namePl, parent, out, ...objs) => { const o = new THREE.Group(); o.name = name; o.add(...objs); parent.add(o); parts.push({ id, name, namePl, obj: o, out: new THREE.Vector3(...out) }); return o; };
  const slide = [];   // stawy, które przy rozkładaniu odsuwają się razem ze wszystkim, co na nich wisi
  const UV = { uTalk: { value: 0 }, uTime: { value: 0 }, uRound: { value: 0 } }, UE = { uLid: { value: 0 }, uPupil: { value: 0.3 }, uGaze: { value: new THREE.Vector2() } }, voice = voiceMaterial(UV), eyeM = eyeMaterial(UE);

  const hips = joint('hips', g, 0, STAND, 0), spine = joint('spine', hips, 0, 0.03, 0);
  /* ---------- biodra i tułów (toczone, spłaszczone przód–tył) ---------- */
  const flat = (geo, k = 0.8) => geo.scale(1, 1, k);   // normalne przelicza BufferGeometry.scale
  part('pelvis', 'Pelvis', 'Biodra', hips, [0, 0, -0.32], mesh(flat(turned([[0, -0.055], [0.07, -0.055], [0.105, -0.03], [0.12, 0.01], [0.112, 0.045], [0, 0.045]])), M.dark));
  const T = [[0, 0.0], [0.1, 0.0], [0.108, 0.006], [0.112, 0.02], [0.128, 0.09], [0.148, 0.18], [0.156, 0.25], [0.15, 0.31], [0.128, 0.355], [0.09, 0.385], [0.055, 0.395], [0, 0.395]];
  const torso = part('torso', 'Torso', 'Tułów', spine, [0, 0, -0.12], mesh(flat(turned(T, 64)), M.brass));
  for (const [y, r] of [[0.03, 0.1155], [0.2, 0.151], [0.335, 0.141]]) torso.add(mesh(flat(ring(r - 0.012, r + 0.003, 0.009, 64)).translate(0, y, 0), M.dark));
  // śruby na obręczy piersi
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; torso.add(mesh(new THREE.SphereGeometry(0.0045, 10, 8), M.steel, Math.sin(a) * 0.1545, 0.2, Math.cos(a) * 0.1545 * 0.8)); }
  /* ---------- fartuch: przód, paski, kieszeń z puszką i narzędziami ---------- */
  const bib = mesh(sheet(0.2, 0.25, 0.27, 0.135, 0.003, 28, 12, (v) => 0.016 * Math.sin(v * PI) - 0.018 * v * v), M.leather, 0, 0.3, 0.127), band = [];
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([[0.082, 0.292, 0.109], [0.092, 0.335, 0.086], [0.093, 0.377, 0.045], [0.088, 0.391, 0], [0.078, 0.377, -0.05], [0.055, 0.32, -0.112], [0.02, 0.24, -0.124]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z))), b = mesh(new THREE.TubeGeometry(c, 40, 0.0065, 8), M.leather); band.push(b); for (const u of [0, 1]) { const p = c.getPoint(u); band.push(mesh(new THREE.SphereGeometry(0.0095, 12, 10), M.dark, p.x, p.y, p.z)); } }
  part('apron', 'Apron', 'Fartuch', spine, [0, 0, 0.3], bib, ...band);
  const pocket = new THREE.Group(); pocket.position.set(0.035, 0.115, 0.146); pocket.rotation.x = 0.1;
  pocket.add(mesh(rbox(0.108, 0.078, 0.03, 0.009, 3), M.leather), mesh(rbox(0.112, 0.014, 0.034, 0.005, 2), M.leather, 0, 0.034, 0)); for (const x of [-0.049, 0.049]) pocket.add(mesh(new THREE.SphereGeometry(0.0038, 10, 8), M.dark, x, 0.034, 0.017));
  const can = crushedCan(0, 2); can.position.set(0.018, 0.048, -0.001); can.rotation.set(PI / 2 - 0.12, 0.3, 0.25, 'YXZ'); can.scale.setScalar(0.78);
  part('pocket', 'Pocket', 'Kieszeń', spine, [0.02, -0.02, 0.48], pocket);
  const canAt = new THREE.Group(); canAt.position.copy(pocket.position); canAt.rotation.copy(pocket.rotation); canAt.add(can); part('can', 'Crushed can', 'Zgnieciona puszka', spine, [0.03, 0.12, 0.5], canAt);
  const tools = new THREE.Group(); tools.position.copy(pocket.position); tools.rotation.copy(pocket.rotation);
  for (const [x, h, m] of [[-0.036, 0.075, M.blued], [-0.022, 0.063, M.steel]]) { tools.add(rod([x, 0, 0], [x, h - 0.02, 0], 0.0032, M.brass, 12), rod([x, h - 0.02, 0], [x, h, 0], 0.0045, m, 14), mesh(new THREE.SphereGeometry(0.0045, 12, 8), M.brass, x, h, 0)); }
  part('tools', 'Screwdrivers', 'Śrubokręty', spine, [-0.05, 0.14, 0.48], tools);
  const skirt = joint('skirt', hips, 0, 0.045, 0.1);
  part('skirt', 'Apron skirt', 'Dół fartucha', skirt, [0, -0.05, 0.28], mesh(sheet(0.25, 0.3, 0.36, 0.17, 0.003, 28, 10), M.leather), mesh(sheet(0.256, 0.256, 0.03, 0.172, 0.005, 24, 2), M.leather, 0, 0.012, 0.001));

  /* ---------- szyja i głowa ---------- */
  const neck = joint('neck', spine, 0, D.neck - 0.05, 0), nk = [rod([0, -0.01, 0], [0, 0.085, 0], 0.02, M.steel, 24)]; for (let i = 0; i < 4; i++) nk.push(mesh(ring(0.018, 0.036 - Math.abs(i - 1.5) * 0.002, 0.011), i % 2 ? M.dark : M.brass, 0, 0.012 + i * 0.0165, 0));
  part('neck', 'Neck', 'Szyja', neck, [0, 0.02, -0.1], ...nk); slide.push([neck, [0, 0.12, 0]]);
  const head = joint('head', neck, 0, D.head - D.neck + 0.02, 0); slide.push([head, [0, 0.12, 0]]);
  const R = D.R, r = R - 0.005, a0 = rad(100), a1 = rad(128), slit = rad(44);
  part('skull', 'Head shell', 'Czasza głowy', head, [0, 0.24, 0], mesh(patch(R, r, 0, a0 - 0.012, 0, TAU, 28, 72), M.brass), mesh(ring(R - 0.006, R + 0.0035, 0.01, 72), M.dark, 0, Math.cos(a0) * R + 0.004, 0));
  part('jaw', 'Jaw', 'Szczęka', head, [0, -0.02, -0.26], mesh(patch(R, r, a0, a1, slit, TAU - slit, 8, 60), M.brass), mesh(patch(R, r, a1, PI, 0, TAU, 14, 72), M.brass));
  // kratka: trzy poziome listewki w szczelinie (jak głośnik) i obwódka
  const bars = []; for (let i = 1; i <= 3; i++) { const th = mix(a0 - 0.012, a1, i / 4); bars.push(mesh(patch(R - 0.001, R - 0.009, th - 0.006, th + 0.006, -slit - 0.022, slit + 0.022, 2, 40), M.dark)); }
  bars.push(mesh(patch(R + 0.003, R - 0.006, a1 - 0.012, a1 + 0.035, -slit - 0.05, slit + 0.05, 2, 40), M.dark)); for (const q of [-1, 1]) bars.push(mesh(patch(R + 0.003, R - 0.006, a0 - 0.02, a1 + 0.028, q * slit - 0.035, q * slit + 0.035, 10, 3), M.dark));
  part('grille', 'Voice grille', 'Kratka głosu', head, [0, -0.02, 0.3], ...bars);
  const lamp = part('voice', 'Voice light', 'Światło głosu', head, [0, -0.02, 0.16], mesh(patch(0.107, 0.103, a0 - 0.08, a1 + 0.3, -slit - 0.08, slit + 0.08, 10, 40), voice, 0, 0, 0, false));
  let glow = null; if (light) { glow = new THREE.PointLight(WARM, 0.12, 1.6, 2); glow.name = 'voice glow'; glow.position.set(0, -0.045, 0.16); glow.userData.noShadow = true; lamp.add(glow); }

  /* ---------- oko: lupa z trzech rur, szkło, brew ---------- */
  const eye = joint('eye', head, 0, 0.03, 0.098), zc = (geo) => geo.rotateX(PI / 2);   // tuleje toczone wokół y → oś z
  const tube = (ri, ro, z0, z1, m) => mesh(zc(turned([[ri, z0], [ro - 0.0015, z0], [ro, z0 + 0.0015], [ro, z1 - 0.0015], [ro - 0.0015, z1], [ri, z1], [ri, z0]], 56)), m);
  part('mount', 'Loupe mount', 'Oprawa lupy', eye, [0, 0.03, 0.12], tube(0.0425, 0.058, -0.012, 0.014, M.dark), tube(0.042, 0.052, 0.013, 0.032, M.black));
  const t1 = joint('t1', eye, 0, 0, 0), t2 = joint('t2', t1, 0, 0, 0); slide.push([t1, [0, 0, 0.2]], [t2, [0, 0, 0.1]]);
  part('tube1', 'Loupe tube 1', 'Tubus lupy 1', t1, [0, 0, 0], tube(0.0365, 0.0418, 0.0, 0.0405, M.black), tube(0.0372, 0.0432, 0.037, 0.042, M.brass));
  part('tube2', 'Loupe tube 2', 'Tubus lupy 2', t2, [0, 0, 0], tube(0.0315, 0.0363, 0.0, 0.0515, M.black), tube(0.0305, 0.0385, 0.046, 0.053, M.brass));
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.5, iridescenceIOR: 1.6, depthWrite: false, side: THREE.DoubleSide }); glass.name = 'loupe glass';
  const lens = mesh(new THREE.SphereGeometry(0.06, 40, 10, 0, TAU, 0, Math.asin(0.0312 / 0.06)).rotateX(PI / 2), glass, 0, 0, -0.0036, false);
  part('lens', 'Lens', 'Soczewka', t2, [0, 0, 0.12], lens);
  part('eye', 'Eye', 'Oko', t2, [0, 0, 0.05], mesh(new THREE.CylinderGeometry(0.0312, 0.0312, 0.003, 48).rotateX(PI / 2), eyeM, 0, 0, 0.036, false));
  const brow = joint('brow', eye, 0, 0, 0.016), bg = new THREE.Shape(); { const b0 = rad(38), b1 = rad(142); bg.absarc(0, 0, 0.064, b0, b1, false); bg.absarc(0, 0, 0.0575, b1, b0, true); bg.closePath(); }
  part('brow', 'Brow', 'Brew', brow, [0, 0.12, 0.1], mesh(new THREE.ExtrudeGeometry(bg, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 2, curveSegments: 28 }).translate(0, 0, -0.004), M.brass));

  /* ---------- uszy: koła zapadkowe pod osłoną; koronka na czubku ---------- */
  const earWheels = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(), w = ratchet({ z: 24, R: 0.031, t: 0.005 }), wheel = w.children[0]; w.remove(...w.children); e.position.set(s * 0.119, 0.012, 0); e.rotation.y = s * PI / 2; wheel.position.z = 0.0165; earWheels.push([wheel, s]);
    e.add(mesh(zc(turned([[0, -0.006], [0.04, -0.006], [0.04, 0.008], [0.037, 0.011], [0, 0.011]], 40)), M.dark), wheel, mesh(zc(turned([[0, 0.01], [0.0085, 0.01], [0.0085, 0.022], [0.006, 0.025], [0, 0.025]], 24)), M.blued));
    part(s < 0 ? 'earR' : 'earL', s < 0 ? 'Right ear' : 'Left ear', s < 0 ? 'Prawe ucho' : 'Lewe ucho', head, [s * 0.16, 0.04, 0], e);
  }
  const crownJ = joint('crown', head, 0, R - 0.002, 0), kn = new THREE.Shape(); for (let i = 0; i < 28 * 4; i++) { const a = i / 112 * TAU, q = 0.0185 + (i % 4 < 2 ? 0.0013 : 0); i ? kn.lineTo(Math.cos(a) * q, Math.sin(a) * q) : kn.moveTo(q, 0); } kn.closePath();
  part('crown', 'Winding crown', 'Koronka', crownJ, [0, 0.36, 0], mesh(turned([[0, -0.006], [0.02, -0.006], [0.014, 0.004], [0.0085, 0.009], [0.0085, 0.02], [0, 0.02]], 32), M.dark), mesh(new THREE.ExtrudeGeometry(kn, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.001, bevelSegments: 2 }).rotateX(-PI / 2).translate(0, 0.016, 0), M.brass), mesh(new THREE.SphereGeometry(0.0145, 24, 8, 0, TAU, 0, PI / 2).scale(1, 0.35, 1), M.brass, 0, 0.0331, 0));

  /* ---------- mechanizm w głowie: płyta, przekładnia o wspólnym module, balans ---------- */
  const mm = 0.0011, mv = new THREE.Group(); mv.position.set(0, 0.035, -0.03);
  mv.add(mesh(zc(turned([[0, -0.0015], [0.068, -0.0015], [0.068, 0.0015], [0, 0.0015]], 56)), M.steel));
  const place = (o, x, y, z) => { o.position.set(x, y, z); mv.add(o); return o; }, w1 = place(clockWheel({ z: 60, m: mm, t: 0.002, arms: 5 }), 0, -0.024, 0.006), aw = Math.PI * 0.62, c12 = mm * (60 + 12) / 2;
  const p2 = [Math.cos(aw) * c12, -0.024 + Math.sin(aw) * c12], g2 = place(new THREE.Group(), ...p2, 0); const pn = pinion({ z: 12, m: mm, len: 0.004 }); pn.position.z = 0.006; const w2 = clockWheel({ z: 40, m: mm, t: 0.002, arms: 4 }); w2.position.z = 0.0115; g2.add(pn, w2, arbor(0.001, 0.015, 0.0035, 0.002, 0.002));
  const bal = place(new THREE.Group(), 0.036, 0.022, 0.0115); bal.add(mesh(zc(ring(0.0165, 0.0195, 0.003, 48, 0.0005)), M.brass), rod([-0.017, 0, 0], [0.017, 0, 0], 0.0012, M.brass, 8), rod([0, 0, -0.0105], [0, 0, 0.004], 0.0014, M.steel, 10));
  mv.add(arbor(0.001, 0.013, 0.004, 0.002, 0.002).translateY(-0.024)); part('movement', 'Movement', 'Mechanizm', head, [0, 0.06, 0], mv);

  /* ---------- ręce ---------- */
  const hands = {};
  for (const [k, s, n, np] of [['L', 1, 'Left', 'Lew'], ['R', -1, 'Right', 'Praw']]) {
    const sh = joint('sh' + k, spine, s * D.shX, D.shY - 0.06, 0), el = joint('el' + k, sh, 0, -D.arm, 0), wr = joint('wr' + k, el, 0, -D.fore, 0);
    slide.push([sh, [s * 0.16, 0, 0]], [el, [0, -0.09, 0]], [wr, [0, -0.09, 0]]);
    part('upper' + k, n + ' upper arm', np + 'e ramię', sh, [0, 0, 0], mesh(new THREE.SphereGeometry(0.04, 28, 18), M.steel), mesh(turned([[0, -D.arm + 0.022], [0.021, -D.arm + 0.022], [0.0245, -D.arm + 0.05], [0.027, -0.07], [0.033, -0.032], [0.03, -0.026], [0, -0.026]], 32), M.brass));
    part('fore' + k, n + ' forearm', np + 'e przedramię', el, [0, 0, 0], mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.044, 32).rotateZ(PI / 2), M.steel), mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 20).rotateZ(PI / 2), M.dark), mesh(turned([[0, -D.fore + 0.014], [0.0185, -D.fore + 0.014], [0.0225, -D.fore + 0.03], [0.029, -0.075], [0.026, -0.03], [0.02, -0.018], [0, -0.018]], 32), M.brass), mesh(ring(0.018, 0.0255, 0.012, 32), M.dark, 0, -D.fore + 0.034, 0));
    // dłoń: palce ku +z, wnętrze w dół; trzy palce i kciuk po wewnętrznej stronie, po dwa człony
    const hd = part('hand' + k, n + ' hand', np + 'a dłoń', wr, [0, 0, 0], mesh(new THREE.SphereGeometry(0.0175, 20, 14), M.steel), mesh(rbox(0.062, 0.022, 0.066, 0.009, 3), M.brass, 0, 0, 0.044)), F = [];
    for (const [x, L] of [[-0.021, 0.036], [0, 0.04], [0.021, 0.035]]) { const f1 = new THREE.Group(), f2 = new THREE.Group(); f1.position.set(x, 0.001, 0.078); f2.position.z = L; f1.add(mesh(capsule(0.0088, L), M.steel), f2); f2.add(mesh(capsule(0.0078, L * 0.8), M.dark)); hd.add(f1); F.push([f1, f2, 1]); }
    { const f1 = new THREE.Group(), f2 = new THREE.Group(); f1.position.set(-s * 0.031, -0.003, 0.026); f1.rotation.order = 'YXZ'; f1.rotation.y = -s * 0.85; f2.position.z = 0.03; f1.add(mesh(capsule(0.009, 0.03), M.steel), f2); f2.add(mesh(capsule(0.008, 0.024), M.dark)); hd.add(f1); F.push([f1, f2, 0.5]); }
    hands[k] = { s, sh, el, wr, F };
  }
  /* ---------- nogi ---------- */
  const legs = [];
  for (const [k, s, n, np] of [['L', 1, 'Left', 'Lew'], ['R', -1, 'Right', 'Praw']]) {
    const th = joint('th' + k, hips, s * D.hipX, 0, 0), kn2 = joint('kn' + k, th, 0, -D.thigh, 0), an = joint('an' + k, kn2, 0, -D.shin, 0); slide.push([th, [s * 0.07, -0.1, 0]], [kn2, [0, -0.09, 0]], [an, [0, -0.09, 0]]);
    part('thigh' + k, n + ' thigh', np + 'e udo', th, [0, 0, 0], mesh(new THREE.SphereGeometry(0.043, 28, 18), M.steel), mesh(turned([[0, -D.thigh + 0.028], [0.029, -D.thigh + 0.028], [0.034, -D.thigh + 0.07], [0.04, -0.09], [0.036, -0.03], [0, -0.03]], 32), M.brass));
    part('shin' + k, n + ' shin', np + 'a goleń', kn2, [0, 0, 0], mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.054, 36).rotateZ(PI / 2), M.steel), mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.062, 20).rotateZ(PI / 2), M.dark), mesh(turned([[0, -D.shin + 0.018], [0.023, -D.shin + 0.018], [0.028, -D.shin + 0.06], [0.036, -0.12], [0.031, -0.03], [0, -0.03]], 32), M.brass));
    part('foot' + k, n + ' foot', np + 'a stopa', an, [0, 0, 0], mesh(new THREE.SphereGeometry(0.027, 24, 16), M.steel), mesh(rbox(0.088, 0.042, 0.19, 0.019, 4), M.brass, 0, -0.037, 0.035), mesh(rbox(0.094, 0.018, 0.2, 0.007, 2), M.rubber, 0, -D.ankle + 0.009, 0.035));
    legs.push({ th, kn: kn2, an });
  }

  metricUV(g); g.updateMatrixWorld(true);
  // w każdej części nieruchome siatki o tym samym materiale w jednej (141 → około połowy wywołań rysowania)
  for (const m of [w1, g2, bal, ...earWheels.map(([w]) => w), ...Object.values(hands).flatMap((h) => h.F.flatMap(([a, b]) => [a, b]))]) m.userData.moves = true;
  for (const p of parts) mergeStatic(p.obj, { patched: true });
  const P0 = parts.map((p) => p.obj.position.clone());

  /* ---------------- ustawienie ---------------- */
  const S = new THREE.Vector3(), W = new THREE.Vector3(), E = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qh = new THREE.Quaternion(), eu = new THREE.Euler(), inv = new THREE.Quaternion();
  // ręka: dwa człony do nadgarstka (układ bioder), łokieć w dół, na zewnątrz i do tyłu; poza zasięgiem — ręka wyprostowana
  function arm(k, h) {
    const H = hands[k], s = H.s; spine.updateMatrix(); m4.copy(spine.matrix).invert(); inv.copy(spine.quaternion).invert();
    W.fromArray(h.p).applyMatrix4(m4); S.copy(H.sh.userData.base); u.subVectors(W, S); const L = clamp(u.length(), 0.06, D.arm + D.fore - 0.002); u.normalize(); W.copy(S).addScaledVector(u, L);
    const c = (L * L + D.arm ** 2 - D.fore ** 2) / (2 * L), e = Math.sqrt(Math.max(0, D.arm ** 2 - c * c));
    v.set(s * 0.55, -0.8, -0.45); v.addScaledVector(u, -v.dot(u)); if (v.lengthSq() < 1e-6) v.set(0, 0, -1).addScaledVector(u, u.z); v.normalize(); E.copy(S).addScaledVector(u, c).addScaledVector(v, e);
    Y.subVectors(S, E).normalize(); n.subVectors(W, E); X.crossVectors(n, Y).negate(); if (X.lengthSq() < 1e-9) X.set(1, 0, 0); X.normalize(); Z.crossVectors(X, Y); H.sh.quaternion.setFromRotationMatrix(m4.makeBasis(X, Y, Z));
    n.normalize().applyQuaternion(q.copy(H.sh.quaternion).invert()); H.el.rotation.set(Math.atan2(-n.z, -n.y), 0, 0);
    // dłoń ustawiana w układzie bioder, nie przedramienia (leży płasko na stole przy każdym ugięciu)
    qh.setFromEuler(eu.set(h.r[0], h.r[1], h.r[2], 'YXZ')); H.wr.quaternion.copy(H.el.quaternion).invert().multiply(q).multiply(inv).multiply(qh);
    const cu = clamp(h.curl, 0, 1); for (const [f1, f2, w] of H.F) { f1.rotation.x = cu * 1.15 * w; f2.rotation.x = cu * 1.35 * w + 0.12; }
  }
  const hand = (h, d) => { const o = h && typeof h === 'object' ? h : {}, vec = (a, b) => (Array.isArray(a) && a.length === 3 && a.every(Number.isFinite) ? a : b); return { p: vec(o.p, d.p), r: vec(o.r, d.r), curl: fin(o.curl, d.curl) }; };
  const restHand = (s, sit) => ({ p: [mix(s * 0.235, s * 0.12, sit), mix(-0.09, 0.235, sit), mix(0.03, 0.31, sit)], r: [mix(1.35, 0, sit), mix(0, -s * 0.5, sit), 0], curl: mix(0.35, 0.18, sit) });
  const ex = new Map(slide.map(([j]) => [j, new THREE.Vector3()]));   // przesunięcie stawów przy rozkładaniu
  // średnia dwóch ustawień (liczby i listy liczb; pola tylko w jednym — z drugiej strony spoczynek 0)
  const between = (a, b, k) => { const r = {}; for (const f of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[f], y = b[f]; r[f] = Array.isArray(x) || Array.isArray(y) ? (x || y).map((_, i) => mix(x ? x[i] : 0, y ? y[i] : 0, k)) : typeof (x ?? y) === 'number' ? mix(x ?? (f === 'pupil' ? 0.3 : 0), y ?? (f === 'pupil' ? 0.3 : 0), k) : x && y && typeof x === 'object' ? between(x, y, k) : y ?? x; } return r; };
  let cur = {}, lift = 0;
  function pose(p = {}) {
    cur = p; const sit = clamp(fin(p.sit, 0), 0, 1), t = fin(p.t, 0), lk = Array.isArray(p.look) ? p.look : [0, 0], fb = clamp(fin(p.feet, 0.2), -0.3, 0.7), drop = Math.asin(clamp((D.seat - D.ankle - D.shin * Math.cos(fb)) / D.thigh, -0.9, 0.9));
    g.rotation.y = fin(p.yaw, g.rotation.y); hips.position.y = mix(STAND, D.seat, sit) + lift;
    // nogi: na siedząco udo opada o drop, goleń cofnięta o fb (stopy bliżej fotela), stopa płasko na podłodze
    const hip = sit * (PI / 2 - drop), wk = p.walk && typeof p.walk === 'object' ? clamp(fin(p.walk.k, 0), 0, 1) * (1 - sit) : 0; let apron = hip;
    if (wk > 0) {   // chód: krok 0,5 m, podparcie 62 % cyklu; kąty z położenia stopy (dwie kości), biodra niżej i kołyszą się dwa razy na cykl
      const STEP = 0.5, DUTY = 0.62, ph = fin(p.walk.s, 0) / (2 * STEP), a = DUTY * STEP; hips.position.y = STAND + lift - wk * (0.05 + 0.012 * Math.cos(ph * TAU * 2)); apron = 0;
      legs.forEach((L, i) => {
        const c = (((ph + i * 0.5) % 1) + 1) % 1, st = c < DUTY, u = st ? c / DUTY : sm((c - DUTY) / (1 - DUTY)), z = wk * a * (st ? 1 - 2 * u : 2 * u - 1), y = st ? 0 : wk * 0.085 * Math.sin(PI * (c - DUTY) / (1 - DUTY)), dy = hips.position.y - lift - D.ankle - y;
        const d = clamp(Math.hypot(z, dy), 0.2, D.thigh + D.shin - 0.001), al = Math.acos(clamp((D.thigh ** 2 + d * d - D.shin ** 2) / (2 * D.thigh * d), -1, 1)), kn = PI - Math.acos(clamp((D.thigh ** 2 + D.shin ** 2 - d * d) / (2 * D.thigh * D.shin), -1, 1)), th = Math.atan2(z, dy) + al;
        L.th.rotation.x = -th; L.kn.rotation.x = kn; L.an.rotation.x = th - kn; apron = Math.max(apron, th);
      });
    } else for (const L of legs) { L.th.rotation.x = -hip; L.kn.rotation.x = hip + fb * sit; L.an.rotation.x = -fb * sit; }
    J.skirt.rotation.x = -apron * 0.97; J.skirt.position.z = J.skirt.userData.base.z + 0.0 * sit;
    spine.rotation.set(clamp(fin(p.lean, 0), -0.4, 0.6), clamp(fin(p.twist, 0), -0.6, 0.6), 0);
    const ty = clamp(fin(lk[0], 0), -1.2, 1.2), tx = clamp(fin(lk[1], 0), -0.5, 0.6), tz = clamp(fin(p.tilt, 0), -0.4, 0.4);
    neck.rotation.set(tx * 0.35, ty * 0.35, tz * 0.4); head.rotation.set(tx * 0.65, ty * 0.65, tz * 0.6);
    const ext = clamp(fin(p.loupe, 0), 0, 1); t1.position.z = t1.userData.base.z + 0.0 + ext * 0.03 + ex.get(t1).z; t2.position.z = t2.userData.base.z + 0.006 + ext * 0.034 + ex.get(t2).z;
    const b = clamp(fin(p.brow, 0), -1, 1); brow.position.y = brow.userData.base.y + 0.003 + Math.max(0, b) * 0.014; brow.rotation.set(-0.12 * b, 0, fin(p.browTilt, 0) * 0.35);
    UE.uLid.value = clamp(fin(p.lid, 0), 0, 1); UE.uPupil.value = clamp(fin(p.pupil, 0.3), 0.12, 0.55); const gz = Array.isArray(p.gaze) ? p.gaze : [0, 0]; UE.uGaze.value.set(clamp(fin(gz[0], 0), -0.3, 0.3), clamp(fin(gz[1], 0), -0.3, 0.3));
    const talk = clamp(fin(p.talk, 0), 0, 1); UV.uTalk.value = talk; UV.uTime.value = t; UV.uRound.value = clamp(fin(p.round, 0), 0, 1); if (glow) glow.intensity = 0.07 + 0.16 * talk;
    // mechanizm: koło napędowe i zębnik z kołem — obroty odwrotnie do liczby zębów; balans 2,5 Hz; koronka i uszy z myślenia
    const wd = fin(p.wind, 0); w1.rotation.z = t * 0.25; g2.rotation.z = -t * 0.25 * 60 / 12 + aw * (1 + 60 / 12) + (12 % 2 ? 0 : PI / 12); bal.rotation.z = 2.4 * Math.sin(t * TAU * 2.5);
    for (const [w, s] of earWheels) w.rotation.z = s * (Math.floor(t * 2) + sm((t * 2 % 1) * 5)) * TAU / 24; crownJ.rotation.y = wd;
    arm('L', hand(p.handL, restHand(1, sit))); arm('R', hand(p.handR, restHand(-1, sit)));
  }

  /* ---------------- zachowanie jako funkcja czasu ---------------- */
  // wygładzona głośność z planu ust: średnia otwarcia szczęki w oknie ±w (film pyta o dowolną chwilę — bez pamięci)
  const loud = (plan, at, w) => { let s = 0; for (let i = -3; i <= 3; i++) s += mouthAt(plan, at + i / 3 * w).jawOpen; return s / 7 / 0.4; };
  const okPlan = (pl) => !!pl && Array.isArray(pl.ev) && Number.isFinite(pl.end);
  function animate(t, o = {}) {
    t = fin(t, 0); const sit = clamp(fin(o.sit, 0), 0, 1), seed = fin(o.seed, 1), known = (v) => (typeof v === 'string' && Object.hasOwn(GESTURES, v) ? v : 'rest'), says = okPlan(o.plan) && Number.isFinite(o.at) && o.at > -0.1 && o.at < o.plan.end + 0.3;
    const mo = says ? mouthAt(o.plan, o.at) : null, talk = says ? clamp(mo.jawOpen / 0.5, 0, 1) : 0, beat = says ? clamp(loud(o.plan, o.at, 0.14), 0, 1) : 0, on = says ? sm((o.at + 0.1) / 0.4) * sm((o.plan.end + 0.3 - o.at) / 0.4) : 0;
    const hipY = mix(STAND, D.seat, sit), wkK = o.walk && typeof o.walk === 'object' ? clamp(fin(o.walk.k, 0), 0, 1) * (1 - sit) : 0;
    const sw = (f, a, ph) => a * Math.sin(t * f + ph + seed), up = mix(0.02, 0, sit);
    // ustawienie dla jednego gestu; przejście między gestami to średnia dwóch ustawień
    const act = (ge) => {
    const L = restHand(1, sit), Rh = restHand(-1, sit), p = { t, sit, talk, round: mo ? mo.mouthPucker : 0, lean: 0.02 + sw(0.6, 0.012, 0), twist: sw(0.37, 0.03, 1), look: [sw(0.41, 0.09, 2) + sw(0.93, 0.03, 0), sw(0.53, 0.035, 1) + beat * 0.07 * on], tilt: sw(0.29, 0.04, 3), lid: blinkAt(t, seed + 3), brow: 0.15 + beat * 0.55 * on, loupe: 0.12, gaze: [sw(0.7, 0.05, 0), sw(0.5, 0.03, 2)], handL: L, handR: Rh, yaw: o.yaw, walk: o.walk };
    if (wkK > 0) { const a = Math.sin(fin(o.walk.s, 0) / 1 * TAU) * wkK; L.p[2] -= 0.13 * a; Rh.p[2] += 0.13 * a; L.p[1] += 0.03 * Math.abs(a); Rh.p[1] += 0.03 * Math.abs(a); p.twist += 0.08 * a; p.lean += 0.03 * wkK; }
    if (Array.isArray(o.look)) { p.look[0] += fin(o.look[0], 0); p.look[1] += fin(o.look[1], 0); }
    const to = (h, P, r, c) => { h.p = P; h.r = r; h.curl = c; };
    if (ge === 'explain') { const k = 0.5 + 0.5 * Math.sin(t * 2.1 + seed), k2 = 0.5 + 0.5 * Math.sin(t * 1.7 + seed + 1.3); to(Rh, [-0.2 - 0.05 * k, 0.33 + up + 0.05 * k + 0.03 * beat, 0.33], [-0.55 - 0.2 * k, 0.35, 1.1 + 0.2 * k], 0.15 + 0.2 * k2); if (k2 > 0) to(L, [0.17 + 0.03 * k2, 0.27 + up + 0.05 * k2, 0.33], [-0.25 * k2, -0.4, -0.7 * k2], 0.2); p.tilt += 0.06; }
    if (ge === 'think') { to(Rh, [-0.05, 0.43, 0.205], [-1.05, 0.5, 0.55], 0.55 + 0.1 * Math.sin(t * 3)); p.look[0] += 0.22; p.look[1] -= 0.16; p.tilt += 0.13; p.browTilt = 0.5; p.brow = 0.5; p.gaze = [0.14, 0.16]; p.wind = t * 1.4; p.loupe = 0.05; }
    if (ge === 'inspect') { to(Rh, [-0.045, 0.4, 0.36], [-0.7, 0.25, 0.9], 0.62); to(L, [0.07, 0.31 + up, 0.3], [-0.2, -0.5, -1.1], 0.4); p.look[1] += 0.3; p.loupe = 0.9 + sw(0.8, 0.08, 0); p.lean += 0.12; p.brow = -0.3; p.pupil = 0.42; }
    if (ge === 'wave') { to(Rh, [-0.29, 0.54, 0.17], [-1.45, 0, 0.35 * Math.sin(t * 7)], 0.04); p.look[0] -= 0.08; p.tilt += 0.08; p.brow = 0.8; }
    // kartka w prawej dłoni obok twarzy: palce za kartką, wnętrze dłoni do widza
    if (ge === 'show') { to(Rh, [-0.25, 0.34, 0.33], [-1.68, 0.12, 0.08 + sw(0.9, 0.02, 0)], 0.06); p.tilt += 0.1; p.look[0] -= 0.05; p.brow = 0.6; p.lean += 0.04; }
    if (ge === 'point') {   // otwarta dłoń ku celowi (z tej strony, po której jest cel)
      const g0 = Array.isArray(o.point) && o.point.length === 3 && o.point.every(Number.isFinite) ? o.point : [-1, 0.6, 0.4], s = g0[0] > 0 ? 1 : -1, S0 = [s * D.shX, D.shY, 0], hy = g0[1] - hipY, dir = [g0[0] - S0[0], hy - S0[1], g0[2] - S0[2]], n = Math.hypot(...dir) || 1, r = 0.42 + 0.02 * beat;
      to(s > 0 ? L : Rh, dir.map((d, i) => S0[i] + d / n * r), [-Math.asin(clamp(dir[1] / n, -1, 1)), Math.atan2(dir[0], dir[2]), s * 1.1], 0.08); p.twist += s * 0.14; p.brow = 0.5;
    }
    return p; };
    const rc = o.reach && Array.isArray(o.reach.p) && o.reach.p.every(Number.isFinite) ? clamp(fin(o.reach.k, 0), 0, 1) : 0, withReach = (p) => { if (rc > 0) { const h = p.handR, q = [o.reach.p[0], o.reach.p[1] - hipY, o.reach.p[2]]; h.p = h.p.map((v, i) => mix(v, q[i], rc)); h.r = h.r.map((v, i) => mix(v, i ? 0 : 0.25, rc)); h.curl = mix(h.curl, 0.5, rc); p.lean += 0.12 * rc; } return p; };
    const to1 = act(known(o.gesture)), k = o.from === undefined ? 1 : sm(clamp(fin(o.blend, 1), 0, 1));
    pose(withReach(k < 1 ? between(act(known(o.from)), to1, k) : to1));
  }

  /* ---------------- rozkładanie i oglądanie części ---------------- */
  function explode(k) {
    k = clamp(fin(k, 0), 0, 1); lift = 0.3 * k; parts.forEach((p, i) => p.obj.position.copy(P0[i]).addScaledVector(p.out, k));
    for (const [j, out] of slide) { ex.get(j).set(...out).multiplyScalar(k); j.position.copy(j.userData.base).add(ex.get(j)); } pose(cur);
  }
  function show(id = null) { if (id !== null && !parts.some((p) => p.id === id)) throw new Error(`robot: no part "${String(id)}" (there are: ${parts.map((p) => p.id).join(', ')})`); for (const p of parts) p.obj.visible = id === null || p.id === id; }
  pose({}); g.userData.info = info;
  return {
    group: g, parts, joints: J, pose, animate, explode, show, info,
    eye(out = new THREE.Vector3()) { t2.updateWorldMatrix(true, false); return out.set(0, 0, 0.05).applyMatrix4(t2.matrixWorld); },
    hand(k = 'R') { return hands[k === 'L' ? 'L' : 'R'].wr; },   // nadgarstek: palce ku +z, wnętrze dłoni w dół (rekwizyt w ręce)
    head: head,
    tick(t) { animate(t, {}); },
    dispose() { g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); voice.dispose(); eyeM.dispose(); glass.dispose(); },
  };
}
