// Upiększenia graficzne naszego dębu (labs/oak-beauty.html — laboratorium biologiczne w trybie data-mode="oak"). Drzewo, materiały,
// liście i tło zostają osobnymi częściami, a upiększenia dokładają się do nich z zewnątrz; każde można wyłączyć:
//   kora — js/render/nature/bark-relief.js · liście — leaf-light.js · łąka — js/envs/land/scenery/meadow.js · smugi — sun-shafts.js ·
//   pył i śnieg — air.js · zakamarki, głębia ostrości, barwy — potok kamery js/render/sea/look.js
// createBeauty({ stage, ground, mount, sway }) → { viewOpts(), tree(view, tree, wiek, info), frame(dt, { age, dist, wind }), all(bool), set(k, v), state }
import * as THREE from '../../../vendor/three/three.module.js';
import { LOOK_PRESETS, AutoResolution } from '../../render/sea/look.js';
import { TRANSLUCENCY } from '../../render/translucency.js';
import { NATURE } from '../../render/nature/parts.js';
import { barkRelief, barkDepth } from '../../render/nature/bark-relief.js';
import { leafLight, leafDepth, LEAF_ALPHA } from '../../render/nature/leaf-light.js';
import { createSunShafts } from '../../render/nature/sun-shafts.js';
import { createAir } from '../../render/nature/air.js';
import { createMeadow } from '../../envs/land/scenery/meadow.js';
import { loadState } from '../shared/saved.js';
import { beautySwitches } from '../shared/beauty-switches.js';
import { T } from '../building-materials/lang.js';

const KEY = 'gameLab.oak-beauty.v1';
// [klucz, nazwa, name, opis, description]
export const PARTS = [
  ['branches', 'Gładkie gałęzie', 'Smooth branches', 'Oś i kierunek pierścieni wygładzone, więcej boków; gałąź idzie dalej najgrubszym odgałęzieniem', 'The axis and the rings are smoothed, with more sides; a branch goes on along its thickest fork'],
  ['bark', 'Kora z bruzdami', 'Furrowed bark', 'Bruzdy, mech i porosty liczone dla każdego piksela, bez powtarzającego się kafla', 'Furrows, moss and lichen computed for every pixel, with no repeating tile'],
  ['leaves', 'Liście w świetle', 'Leaves in the light', 'Wiatr, jaśniejsza zieleń, ciemniejszy środek korony', 'Wind, a brighter green, a darker middle of the crown'],
  ['meadow', 'Łąka', 'Meadow', 'Trawa 3D, kwiaty, pagórki i las w oddali', '3D grass, flowers, hills and a forest in the distance'],
  ['shafts', 'Smugi słońca', 'Sun shafts', 'Światło w mgiełce między gałęziami', 'Light in the haze between the branches'],
  ['air', 'Pył i śnieg', 'Dust and snow', 'Pył w słońcu, zimą padający śnieg i śnieg na gałęziach', 'Dust in the sun; in winter falling snow and snow on the branches'],
  ['shade', 'Cienie w zakamarkach', 'Contact shade', 'Mniej światła tam, gdzie powierzchnie się stykają', 'Less light where surfaces meet'],
  ['focus', 'Głębia ostrości', 'Depth of field', 'Ostre drzewo, miękkie tło i pierwszy plan', 'A sharp tree, a soft background and foreground'],
  ['grade', 'Ciepłe barwy', 'Warm colours', 'Kontrast, poświata, winieta i lekkie ziarno', 'Contrast, glow, vignette and light grain'],
];
const DEF = Object.fromEntries(PARTS.map(([k]) => [k, true]));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sst = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const GRADE = { exposure: 1.25, contrast: 1.08, saturation: 1.06, vibrance: 0.18, temperature: 0.05, tint: 0, bloom: 0.8, vignette: 0.4, grain: 0.12, sharpen: 0.25 };

export function createBeauty({ stage, ground, mount, rebuild }) {
  const S = loadState(KEY, DEF), { scene, sun, hemi, look, renderer } = stage, relief = { value: 1 }, leafOn = { value: 1 };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
  const shafts = createSunShafts(renderer, sun), air = createAir(sun), meadow = createMeadow(), res = new AutoResolution({ target: 22, min: 0.5 });
  scene.add(air.group, meadow.group);
  const depthBark = barkDepth({ relief }), WARM = new THREE.Color(1.1, 0.97, 0.76); let time = 0, seen = null, phen = null, fog0 = scene.fog.density;
  const alpha = (view) => { const m = view.leaves && view.leaves.material; if (m) { m.alphaTest = S.leaves ? LEAF_ALPHA : 0.5; view.leafDepth.alphaTest = m.alphaTest; if (m.userData.translucency) m.userData.translucency.value.set(1.05, 1.2, 0.55).multiplyScalar(S.leaves ? 0.85 : 0.5); } };

  function apply() {
    relief.value = S.bark && S.branches ? 1 : 0; leafOn.value = S.leaves ? 1 : 0; meadow.group.visible = S.meadow; ground.visible = !S.meadow; if (!S.air) air.group.visible = false;
    look.setMid(shafts.pass, S.shafts); look.setAO(S.shade ? 0.75 : 0, 0.45); if (!S.focus) look.setDof(null);
    const L = stage.light; if (L) {   // cieplejsze słońce i lekka mgiełka w oddali; liczone zawsze od światła pogody
      const g = S.grade ? 1 : 0; sun.color.copy(L.sunColor); if (g) sun.color.multiply(WARM); sun.intensity = L.sunIntensity * (1 + 0.35 * g); hemi.intensity = L.ambient * (1 + 0.15 * g);
      scene.fog.color.copy(L.fog); if (S.meadow) { scene.fog.color.lerp(sun.color, 0.10 * L.day); scene.fog.density = Math.max(fog0, 0.0052); } else scene.fog.density = fog0;
    }
    if (seen) alpha(seen);
    look.set(S.grade ? { ...LOOK_PRESETS.clean, ...GRADE } : LOOK_PRESETS.clean);
    boxes.show();
  }
  const change = (o) => { const was = S.branches; Object.assign(S, o); save(); apply(); if (was !== S.branches) rebuild(); };
  const boxes = beautySwitches({ mount, parts: PARTS, state: S, change, all: T('Z upiększeniami albo dąb taki jak w laboratorium biologicznym', 'With the extras, or the oak as in the biology lab') });

  return {
    state: S, api: boxes.api, groundAt: (x, z) => meadow.height(x, z),
    sky() { fog0 = scene.fog.density; apply(); },   // po zmianie pogody: stage.setSky ustawiło światło i mgłę od nowa
    viewOpts: () => ({ fine: S.branches }),
    // po każdej przebudowie widoku drzewa: dopisanie do materiałów (raz na widok) i wymiary dla wiatru, korony i łąki
    tree(view, tree, age, info) {
      phen = tree.sp.phen;
      if (seen !== view) { seen = view; if (S.branches) { barkRelief(view.bark.material, { relief }); view.bark.customDepthMaterial = depthBark; } leafDepth(view.leafDepth, { on: leafOn }); view.group.userData.leaf = null; }
      if (view.leaves && view.group.userData.leaf !== view.leaves.material) { leafLight(view.leaves.material, { on: leafOn }); view.group.userData.leaf = view.leaves.material; alpha(view); }
      const y = Math.min(tree.stats.length - 1, Math.floor(age)), f = age - y, a = tree.stats[Math.max(0, y - 1)], b = tree.stats[y], mix = (k) => a[k] + (b[k] - a[k]) * f, h = info ? info.height : b.height, r = view.frame(0), crown = Math.max(0.1, mix('crown') / 2);
      NATURE.uTree.value.set(crown, Math.max(0.05, h), r ? r.r : 0.005, Math.min(mix('crownBase'), h * 0.6)); meadow.setTree({ crown, height: h, trunk: r ? r.r / 1.6 : 0.005 });
    },
    frame(dt, { age, dist, wind = 6, trunk = 0 }) {
      time += dt; NATURE.uTime.value = time; NATURE.uWind.value = clamp(0.5 + wind / 12, 0.4, 1.7);
      NATURE.uSway.value = S.leaves ? sst(1.2, 3.5, dist) : 0;   // z bliska gałąź stoi — rany i wskazanie leżą dokładnie na niej
      const d = (age - Math.floor(age)) * 365, P = phen || { burst: 0.33, flush: 0.075, autumn: 0.775, fall: [0.83, 0.93] }, o = P.burst * 365, early = d < o - 8, F0 = P.fall[0] * 365, F1 = P.fall[1] * 365;
      const snow = S.air ? (d < 90 ? 1 - sst(48, 74, d) : sst(338, 356, d)) : 0; NATURE.uSnow.value = snow;
      meadow.setSeason({ leaf: d < 60 ? 0 : sst(o, o + P.flush * 365, d) * (d > 350 ? 0 : 1), autumn: early ? 0 : sst(P.autumn * 365, P.autumn * 365 + 31, d), fall: early ? 0 : sst(F0, F1, d), litter: d < 128 ? 0.85 - 0.7 * sst(80, 128, d) : 0.15 + 0.85 * sst(F0, F1, d), dry: d < 128 ? 1 - sst(84, 126, d) : sst(262, 325, d), snow, flowers: sst(118, 142, d) * (1 - sst(236, 268, d)) });
      const cam = stage.camera, L = stage.light, day = L ? L.day : 1, clear = look.sunVisible ?? 1;
      shafts.dir.copy(stage.sunDir); shafts.strength = clear * day; air.dust.value = S.air ? (1 - snow) * clear * day : 0; air.snow.value = S.air ? (d < 90 ? 1 - sst(36, 62, d) : sst(334, 348, d)) : 0;
      if (S.air) air.update(cam, dist, look.rt ? look.rt.height : 800, L, stage.sunDir);
      if (S.meadow) meadow.update(cam, dist);
      if (S.focus) look.setDof({ aperture: clamp(0.022 + dist * 0.0035, 0.02, 0.09), focus: Math.max(0.1, dist - trunk) });
      if (dt > 0) look.setScale(res.update(dt * 1000)), meadow.quality(res.scale > 0.75 ? 1 : 0.5);
    },
    translucency: TRANSLUCENCY,
  };
}
