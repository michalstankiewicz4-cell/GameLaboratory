// Scena bazowa laboratoriów (filtry, scena) z grafiką z Battle: niebo (SkyKit) z oświetleniem i mapą otoczenia z tego
// samego nieba, morze (WaterKit) albo płaski grunt. Sceny (scenes/*.js) stawiają na niej model.
import * as THREE from '../../vendor/three/three.module.js';
import { WEATHER, skyUniforms, GLSL_SKY, skyDome, applySky, skyEnvironment, sunAt } from '../envs/sky/skykit.js';
import { heightTexture, terrainMeshes, sampleHeight, barrierBuoys, landUniforms, setLand as setLandTex, GLSL_LAND } from '../envs/land/landkit.js';
import { worldFor } from '../envs/land/planet.js';
import { findStreams, streamAt } from '../envs/land/streams.js';
import { createBeds } from '../envs/land/streambed.js';   // koryta potoków: progi, lustro wody
import { createCutWindow } from '../envs/land/bedcut.js';
import { createStreamWater } from '../envs/water/streamwater.js';
import { createEruption, volcanoOf } from '../envs/land/eruption.js';   // wulkan: lawa
import { cleanVolcano } from '../envs/land/lava.js';
import { createPlume } from '../render/effects/volcano/plume.js';   // i dym
import { biomeTexture, regionTextures, regionUniforms, setRegions, calmAt, GLSL_REGIONS } from '../envs/land/regionkit.js';
import { waveSet, heightAt, waterUniforms, setWaves, polarGrid, waterMaterial, hullTexture, LOOKS, SEAS } from '../envs/water/waterkit.js';
import { createVegetation } from '../models/plants/vegetation.js';
import { createRockField } from '../models/rocks/rockfield.js';
import { createTornado, tornadoWind } from '../envs/sky/tornado.js';
import { cycloneAt, cycloneWind, relOf } from '../envs/sky/cyclone.js';
import { createCycloneSky } from '../envs/sky/cyclone-sky.js';
import { G, AIR } from '../core/units.js';   // stałe fizyczne i skala silnika
import { createSun, applyShadows, SHADOW_DEFAULT } from '../render/shadows.js';   // kaskady i miękki półcień
import { makeMaterial, PRESETS as MAT_PRESETS } from '../render/materials/matkit.js';   // trawa gruntu (MatKit)
import { sunVector } from '../envs/sky/skykit.js';
import { createCover, coverMaterial } from '../envs/land/cover.js';
import { envOnlyReflections } from '../render/env-reflections.js';
import { HASH_GLSL } from '../core/hash.js';

envOnlyReflections();   // światło nieba odbija się raz — w mapie otoczenia

// oświetlenie do sprawdzania filtrów: pogoda z SkyKit + pora dnia (55° N, koniec października, jak w laboratorium wyglądu)
export const LIGHTS = {
  afternoon: { label: 'Afternoon, fair', weather: 'fair', time: 15.2 },
  noon: { label: 'Noon, broken clouds', weather: 'broken', time: 12 },
  dusk: { label: 'Dusk', weather: 'fair', time: 17.25 },
  overcast: { label: 'Overcast', weather: 'overcast', time: 13 },
};

// opts: envEvery — co ile sekund najwcześniej odświeżać mapę otoczenia z nieba (0,3 s); skyRadius — promień kopuły
// nieba (4000 m); seaRadius — zasięg siatki morza (6000 m); clouds — dryf chmur [x, y] (na wiatr 3,3 m/s, gdy stage.wind
// ustawiony); shiftSpeed — przesuwanie fal z prądem (4 m/s); fogHeight — mgła rzednie z wysokością kamery (mgła leży
// nisko: z góry patrzy się przez cieńszą warstwę); seaBothSides — morze widać też spod wody (laboratorium budowli)
export function createStage(renderer, scene, opts = {}) {
  const envEvery = opts.envEvery ?? 0.3, clouds = opts.clouds || [0.004, 0.002], shiftSpeed = opts.shiftSpeed ?? 4;
  const skyU = skyUniforms(), sky = skyDome(skyU, opts.skyRadius || 4000); scene.add(sky);
  if (opts.skyRadius) sky.renderOrder = -1;
  scene.fog = new THREE.FogExp2(0xc9d7e2, 0.0005);
  const hemi = new THREE.HemisphereLight(0xdfe6ec, 0x2a3a46, 0.8);
  const sun = createSun(0xfff0d8, 3);   // kaskady cieni (js/render/shadows.js): ostre przy kamerze, zasięg — jakość cieni
  sun.castShadow = true; sun.shadow.normalBias = 0.05;
  scene.add(hemi, sun, sun.target);
  let shadowSet = { ...SHADOW_DEFAULT };
  applyShadows({ renderer, scene, sun }, shadowSet);

  // morze
  const WU = Object.assign(waterUniforms(), skyU);
  const SEA_SKY = '#define SKY_NO_STARS\n' + GLSL_SKY;   // bez gwiazd w morzu: rozbite falami migałyby jak szum
  // materiał morza: bez lądu, z płyciznami (land) albo z terenem i wodami RegionKit (land i regions)
  const seaMaterial = (o = {}) => { const m = waterMaterial(WU, { sky: SEA_SKY, ...o }); if (opts.seaBothSides) m.side = THREE.DoubleSide; return m; };
  const water = new THREE.Mesh(polarGrid(192, 160, 0.6, opts.seaRadius || 6000), seaMaterial());
  water.frustumCulled = false; water.renderOrder = 1; scene.add(water);
  // morze domyślne: umiarkowane, północny Atlantyk; setSea(zasób „morze” z laboratorium wody) zmienia je
  const SEA0 = { Hs: 1.2, Lp: 34, chop: 0.5, spread: 35, n: 12, dir: 30 }, L0 = LOOKS.atlantic;
  let waves = null, shine0 = L0.shine, seaDef = {};
  let waterDetail = true, ripples0 = WU.uRipples.value;   // detal wody (setWaterDetail)
  function setSea(p = {}) {
    seaDef = p;
    if (land && land.T.lavaSea) p = { ...SEAS.lava, ...LOOKS.lava, dir: 30 };   // morze lawy planety: zawsze lawa
    const q = { ...SEA0, ...L0, reflect: 1, ...p };
    waves = waveSet({ Hs: q.Hs, Lp: q.Lp, chop: q.chop, spread: q.spread, n: q.n }, q.dir + 180, 7);
    if (land) {   // teren: fale powtarzają się co rozmiar mapy (świat zawinięty bez szwu) — wektor każdej fali na całe okresy mapy
      const K = 2 * Math.PI / land.T.size;
      for (const w of waves) {
        let kx = Math.round(w.k * w.dx / K) * K, kz = Math.round(w.k * w.dz / K) * K;
        if (kx === 0 && kz === 0) kz = K;
        w.k = Math.hypot(kx, kz); w.dx = kx / w.k; w.dz = kz / w.k; w.w = Math.sqrt(G * w.k); w.L = 2 * Math.PI / w.k;
      }
    }
    setWaves(WU, waves);
    WU.uDeep.value.set(q.deep); WU.uScatter.value.set(q.scatter); ripples0 = q.ripples; WU.uRipples.value = ripples0 * (waterDetail ? 1 : 0.5); WU.uCrest.value = q.crest;
    if (WU.uReflect) WU.uReflect.value = q.reflect;
    shine0 = q.shine; WU.uShine.value = shine0 * 1.8; envDirty = true;
  }
  WU.uShipFx.value.set(0, 0, 0, 0);

  // grunt (sceny lądowe bez terenu): trawa MatKit (właściciel, 2026-12-18; wcześniej jednolita zieleń) — UV w metrach
  // podzielonych przez kafelek trawy (3 m), mapy liczone w wątku MatKit (do tego czasu barwa trawy)
  const grass = makeMaterial(MAT_PRESETS.grass), groundGeo = new THREE.CircleGeometry(3000, 64).rotateX(-Math.PI / 2);
  { const p = groundGeo.attributes.position, uv = groundGeo.attributes.uv, tile = grass.material.userData.tile || 3; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile); }
  // powtarzanie kafelka rozbija duża zmienność w położeniu świata (szum dwóch skal, ok. 25 i 90 m): łany jaśniejsze
  // i ciemniejsze, bujniejsze i suchsze — jak łąka z daleka; z bliska zostają źdźbła z tekstury
  grass.material.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGrassW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvGrassW = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vGrassW;
${HASH_GLSL}
      float gNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      { float a = gNoise(vGrassW / 25.0), b = gNoise(vGrassW / 90.0 + 7.3), c = gNoise(vGrassW / 6.0 + 3.1);
        float lush = a * 0.55 + b * 0.45;
        diffuseColor.rgb *= 0.74 + 0.42 * lush + 0.1 * (c - 0.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.08, 0.78), smoothstep(0.55, 0.85, b) * 0.6); }`);
  };
  grass.material.customProgramCacheKey = () => 'baseGrass';
  const cover = createCover(); coverMaterial(grass.material, cover.uniforms);   // mokra ziemia, kałuże, śnieg i zaspy ze stanu środowiska
  // woda w potokach (setStreamWater; pole streams wód terenu): koryta wcięte w teren, woda i rozlewiska
  const cut = createCutWindow(); let beds = null, brooks = null;
  let lava = null, plume = null, crater = null;   // erupcja (setVolcano): lawa, dym i para
  // grunt terenu razem z korytem potoku i zaspą (przy wodzie zaspy nie ma — jak landY w LandKit)
  const surf = (x, z) => {
    let y = sampleHeight(land.T, x, z); if (lava) { const r = lava.lift(x, z); if (r > 0.5) return y + r; y += r; }
    if (y <= 0) return y; const lift = cond ? cover.lift(land.T, x, z, y) : 0; if (!beds) return y + lift;
    const b = beds.at(x, z); if (!b) return y + lift; const e = Math.min(1, Math.max(0, (b.edge - 0.5) / 3.5)); return y - b.cut + lift * e * e * (3 - 2 * e);
  };
  const brookAt = (x, z) => { if (!beds || !land || surfaceKind !== 'land') return null; const y = beds.level(x, z); return y > 0.02 && !(lava && lava.lift(x, z) > 0.3) ? y : null; };   // lustro potoku albo rozlewiska; przy morzu — morze
  const ground = new THREE.Mesh(groundGeo, grass.material);
  ground.receiveShadow = true; ground.visible = false; scene.add(ground);

  let envRT = null, envDirty = true, envT = 0, t = 0, shift = 0, sunDir = new THREE.Vector3(0, 1, 0), sunSeen = 1, fogBase = 0.0005;
  // niebo i powierzchnia są niezależne: skyMode 'day' — niebo dzienne SkyKit (pora dnia, pogoda, mgła, odbicia z nieba),
  // 'space' — niebo kosmosu (tło daje strona, np. BodyKit): słońce bez atmosfery, bez mgły, odbicia setSpaceEnvironment
  let hullTex = null;   // profil kadłuba z setShip — zwalniany przy następnym
  let space = false, spaceEnv = null, lightId = 'afternoon', surfaceKind = 'sea';
  let land = null;   // teren (setLand / setWorld): { T, tm, tex, btex, rtex, buoys } — mapa, siatki LandKit, tekstury; morze zna teren
  // tekstury świata: komplet albo nic (gdy któraś się nie uda, zrobione wcześniej są zwalniane)
  function worldTextures(T) {
    const done = [], keep = (t) => { done.push(t); return t; };
    try { const tex = keep(heightTexture(T)), btex = keep(biomeTexture(T)), rtex = regionTextures(T); return { tex, btex, rtex }; } catch (e) { for (const t of done) t.dispose(); throw e; }
  }
  // boje bariery: InstancedMesh — macierze instancji zwalnia dopiero mesh.dispose() (sama geometria ich nie zwalnia)
  function dropBuoys() { scene.remove(land.buoys); land.buoys.geometry.dispose(); land.buoys.material.dispose(); land.buoys.dispose(); land.buoys = null; }
  let shore = null;   // płycizny z wysokości modelu (setShore): { T, tex } — morze zna dno, terenu się nie rysuje
  let rocks = null, rocksDef = null;   // skały na terenie (setRocks, js/models/rocks/rockfield.js)
  let veg = null, vegDef = null, lastDt = 0, windNow = 6, vegWindOwn = null;   // roślinność na terenie (setVegetation, js/models/plants/vegetation.js)
  let tornado = null;   // trąba powietrzna / tornado z pogody (pole tornado: { strength, kind }; js/envs/sky/tornado.js)
  let tornadoDriven = false;   // trąbą steruje laboratorium (stage.tornadoControl): pogoda jej nie stawia, tick jej nie liczy
  let cyc = null, cycA = null, cycG = 0, cycSky = null, windDir = null;   // cyklon z pogody (pole cyclone; js/envs/sky/cyclone.js): pasma i ściana oka na niebie, wiatr
  const CW = [0, 0, 0];
  const courses = new WeakMap();   // bieg potoków lądu — liczony przy pierwszym pytaniu, raz na ląd (js/envs/land/streams.js)
  let sunShines = true, leafSeen = 0;   // świeci słońce (nie księżyc); kolor liści podany roślinom
  let cond = null;   // stan środowiska (setConditions, js/envs/conditions.js): temperatura, wilgotność, śnieg, pora roku — same dane
  // drzewa i trawa (PlantKit) z wiatrem pogody: siła z w.wind, kierunek — wiatr cyklonu (windDir) albo dryf chmur (chmury
  // idą w stronę −clouds, bo przesunięcie wzoru rośnie o clouds — patrz tick)
  // wiatr roślin ustawiony przez laboratorium (setVegetationWind) ma pierwszeństwo przed pogodą
  const vegWind = () => {
    if (vegWindOwn) { veg.wind(vegWindOwn[0], vegWindOwn[1]); return; }
    const d = windDir || [-clouds[0], -clouds[1]]; veg.wind(windNow, Math.atan2(d[0], d[1]) * 180 / Math.PI);
  };
  setSea();
  // atmosfera planety (ląd z planety, T.atmo): niebo dzienne przebarwione na odcień jej atmosfery (Ziemia 205°), tym
  // bledsze i ciemniejsze, im rzadsza atmosfera; bez atmosfery — niebo kosmosu (tryb nieba ustawia strona)
  let atmo = null;
  const EARTH_HUE = 205, hsl = {};
  function tintAtmosphere(a) {
    const dh = (a.hue - EARTH_HUE) / 360, k = Math.min(1, a.density / 0.6), thin = 0.35 + 0.65 * k;
    const tint = (c) => { c.getHSL(hsl); c.setHSL((hsl.h + dh + 1) % 1, hsl.s * (0.4 + 0.6 * k), hsl.l * thin); };
    for (const c of [skyU.uSkyHor.value, skyU.uSkyZen.value, skyU.uSkyLow.value, hemi.color, scene.fog.color, WU.uFogCol.value]) tint(c);
    scene.fog.density *= 0.3 + 0.7 * k; fogBase = scene.fog.density; WU.uFogDen.value = fogBase;   // rzadka atmosfera — mniej mgiełki
  }
  // detal wody (jakość silnika, js/render/quality.js): siatka morza 192 × 160 albo 96 × 80, drobne zmarszczki × 1 / × 0,5
  function setWaterDetail(on) {
    if (on === waterDetail) return;
    waterDetail = on; const old = water.geometry;
    water.geometry = on ? polarGrid(192, 160, 0.6, opts.seaRadius || 6000) : polarGrid(96, 80, 0.6, opts.seaRadius || 6000); old.dispose();
    WU.uRipples.value = ripples0 * (on ? 1 : 0.5);
  }
  // roślinność: na terenie lądu (nie na płaskim gruncie ani morzu); bez ustawień — usunięta
  function applyVeg() {
    if (!vegDef || !land) { if (veg) { veg.dispose(); veg = null; } if (land) land.tm.setForest(null); return; }
    if (!veg) veg = createVegetation(renderer, scene); veg.ground(beds); veg.lava(lava);
    if (cond) leafSeen = cond.now.leaf;
    veg.set({ T: land.T, uniforms: land.tm.uniforms, btex: land.btex }, cond ? { ...vegDef, season: cond.now.leaf } : vegDef);   // liście z pory roku sceny
    veg.visible = surfaceKind === 'land';
    land.tm.setForest(veg.forestTex, veg.def ? veg.def.season : 0);   // ściółka pod lasami
    veg.light(sun, hemi, scene.fog, scene.environmentIntensity); vegWind();
  }
  // skały: na terenie lądu, jak roślinność; bez ustawień — usunięte
  function applyRocks() {
    if (!rocksDef || !land) { if (rocks) { rocks.dispose(); rocks = null; } return; }
    if (!rocks) rocks = createRockField(scene); rocks.ground(beds);
    rocks.set({ T: land.T }, rocksDef);
    rocks.visible = surfaceKind === 'land';
  }
  // płycizny z wysokości modelu bez terenu: wysokości wypalone w teksturę, morze czyta je jak teren (płycizny, przybój,
  // spokojniejsza woda za falochronem); poza obszarem — otwarte morze na głębokości depth
  function clearShore() {
    if (!shore) return;
    shore.tex.dispose(); shore = null;
    if (!land) { const m = water.material; water.material = seaMaterial(); m.dispose(); }
  }
  // to samo tłumienie fal co w shaderze wody: teren albo płycizny budowli (mapa = świat + uLandOff)
  const calm = (x, z) => { const o = WU.uLandOff.value; return calmAt(land ? land.T : shore.T, x + o.x, z + o.y); };
  const seaAt = (x, z) => heightAt(waves, x, z, t, shift, land || shore ? calm : null);
  // dym z krateru i para znad lawy w morzu: z wiatrem pogody
  function blowPlume(camera) {
    const on = surfaceKind === 'land' && !space; plume.visible = on; if (!on) return;
    const F = lava.flow, o = land.tm.uniforms.uLandOff.value, L = land.T.wrap ? land.T.size : 0, near = (v, c) => (L ? v - Math.round((v - c) / L) * L : v), at = (x, y, z) => [near(x - o.x, camera.position.x), y, near(z - o.y, camera.position.z)];
    plume.set([{ at: at(F.lake.x, F.lake.y + F.lake.r * 0.5, F.lake.z), r: Math.max(12, F.lake.r * 0.45), heat: lava.opts.gas, ash: lava.opts.ash, glow: 1, life: 260, puffs: 360 },
      ...lava.steam().map((s) => ({ at: at(s.x, 1, s.z), r: 14, heat: 2 * Math.min(40, s.cells), ash: 0, glow: 0.25, life: 120, puffs: 110 }))]);
    plume.update(t, camera, stage.weatherWind(WIND3) && [WIND3[0], WIND3[2]]);
  }
  const WIND3 = [0, 0, 0];
  const stage = {
    skyU, WU, sun, hemi, water, ground, sky, setSea, setWaterDetail, get waterDetail() { return waterDetail; },
    // wiatr [m/s] dla dryfu chmur (null — stały, wolny dryf)
    wind: null,
    get time() { return t; }, get shift() { return shift; },
    get waves() { return waves; },
    get sunDir() { return sunDir; }, get sunSeen() { return sunSeen; },
    // powierzchnia: 'sea' | 'land' | 'ground' | 'space' (brak — bez wody i gruntu); groundY: wysokość płaskiego gruntu.
    // 'ground' — płaski grunt także wtedy, gdy scena ma teren (teren, roślinność i skały schowane, zostają na później:
    // laboratorium roślin, widok Okaz). Niebo osobno (setSkyMode); bez drugiego argumentu kosmos dostaje niebo kosmosu,
    // morze i ląd — dzienne
    setSurface(kind, groundY = 0) {
      surfaceKind = kind;
      water.visible = kind === 'sea' || (kind === 'land' && !!land && !land.T.noSea);   // planeta bez mórz: bez wody wokół wycinka
      ground.visible = (kind === 'land' && !land) || kind === 'ground'; ground.position.y = groundY;
      if (land) { land.tm.group.visible = kind === 'land'; if (land.buoys) land.buoys.visible = kind === 'land'; }
      if (veg) veg.visible = kind === 'land'; if (rocks) rocks.visible = kind === 'land'; if (brooks) brooks.visible = kind === 'land';
    },
    get surface() { return surfaceKind; },
    // płycizny z wysokości modelu (budowle nabrzeża: nabrzeże, falochron, platforma): { heightAt(x, z) — wysokość dna
    // i budowli [m], bounds: { x0, x1, z0, z1 } — obszar modelu, depth — głębokość otwartego morza, margin (80 m) — pas
    // wokół obszaru, res (384) — rozdzielczość tekstury } albo null — otwarte morze. Terenu nie rysuje; przy terenie
    // (setLand / setWorld) nie działa — morze zna wtedy teren.
    setShore(def) {
      if (!def || land) { clearShore(); return; }
      if (typeof def.heightAt !== 'function') throw new Error('setShore: heightAt(x, z) must be a function');
      const b = def.bounds || {}, num = (v) => Number.isFinite(v);
      if (![b.x0, b.x1, b.z0, b.z1].every(num) || b.x1 <= b.x0 || b.z1 <= b.z0) throw new Error('setShore: bounds { x0 < x1, z0 < z1 } must be finite numbers');
      const depth = num(def.depth) && def.depth > 0 ? def.depth : 30, margin = num(def.margin) && def.margin >= 0 ? def.margin : 80;
      const N = Math.max(16, Math.min(1024, Math.round(num(def.res) ? def.res : 384)));
      const size = Math.max(b.x1 - b.x0, b.z1 - b.z0) + margin, h = new Float32Array(N * N);
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const v = def.heightAt(cx - size / 2 + (i + 0.5) * size / N, cz - size / 2 + (j + 0.5) * size / N);
        h[j * N + i] = num(v) ? v : -depth;
      }
      const T = { size, res: N, cell: size / N, wrap: false, depth, relief: 10, barrier: 'none', h }, tex = heightTexture(T);
      if (shore) { shore.tex.dispose(); setLandTex(WU, T, tex); }
      else { Object.assign(WU, landUniforms(T, tex)); const m = water.material; water.material = seaMaterial({ land: GLSL_LAND }); m.dispose(); }
      WU.uLandOff.value.set(size / 2 - cx, size / 2 - cz);
      shore = { T, tex };
    },
    get shore() { return shore ? shore.T : null; },
    setSkyMode(mode) {
      const was = space; space = mode === 'space'; sky.visible = !space;
      if (space !== was) { if (space) scene.environment = spaceEnv; else envDirty = true; stage.setLight(lightId); }
    },
    get skyMode() { return space ? 'space' : 'day'; },
    get space() { return space; },
    // ląd: teren z laboratorium lądu ({ map, water } — ustawienia LandKit i RegionKit, zasób „land”) albo null — płaski
    // grunt. Teren z wodami (morze, fiordy, jeziora, rzeki) i biomami; morze sceny zna teren (płycizny, przybój, fale
    // gasnące przy brzegu, barwy i prądy wód RegionKit, lód, olej). Generowanie trwa (siatka 512² — około sekundy).
    // ląd z planety (def.map.planet = 'grupa/ciało', js/envs/land/planet.js) — potrzebuje BodyKit (loadSpace())
    setLand(def) { const T = def ? worldFor(renderer, def.map || {}, def.water || {}) : null; if (T && def.volcano) T.volcano = def.volcano; stage.setWorld(T); },
    // świat już wygenerowany (generateWorld z RegionKit) albo null; ten sam świat ponownie — tylko odświeżenie tekstur
    setWorld(T) {
      if (T) clearShore();
      if (!T || !land || land.T !== T) { stage.setStreamWater(false); stage.setVolcano(null); }
      if (!T) {
        if (land) {
          scene.remove(land.tm.group); land.tm.dispose(); land.tm.group.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
          land.tex.dispose(); land.btex.dispose(); land.rtex.a.dispose(); land.rtex.b.dispose(); if (land.buoys) dropBuoys();
          land = null;
          const m = water.material; water.material = seaMaterial(); m.dispose();
        }
      } else if (!land) {
        const { tex, btex, rtex } = worldTextures(T);
        const tm = terrainMeshes(T, tex, { biome: btex, cover: cover.uniforms, cut }); scene.add(tm.group);
        Object.assign(WU, tm.uniforms, regionUniforms(rtex));
        const m = water.material; water.material = seaMaterial({ land: GLSL_LAND, regions: GLSL_REGIONS }); m.dispose();
        land = { T, tm, tex, btex, rtex, buoys: null };
      } else {
        const next = worldTextures(T), old = [land.tex, land.btex, land.rtex.a, land.rtex.b];   // cały komplet przed wymianą: błąd zostawia poprzedni ląd
        Object.assign(land, next, { T }); land.tm.set(T, land.tex); setRegions(WU, land.rtex); land.tm.setBiome(land.btex);
        for (const t of old) t.dispose();
      }
      if (land) {
        const sh = T.regions.share;
        WU.uIce.value.set(sh.ice > 0.001 ? 1 : 0, 18, 0.35, 0); WU.uOil.value = sh.harbour > 0.001 ? 1 : 0;
        if (land.buoys) dropBuoys();
        if (!T.wrap && T.barrier === 'buoys') { land.buoys = barrierBuoys(T); scene.add(land.buoys); }
      } else { WU.uIce.value.set(0, 18, 0.35, 1); WU.uOil.value = 0; }
      setSea(seaDef);   // fale zawinięte z mapą albo nie
      // planeta z morzem lawy (Cinder, Magma): morze — lawa (WaterKit uLava, fale i wygląd lawy)
      WU.uLava.value = land && land.T.lavaSea ? 1 : 0;
      const was = atmo; atmo = land && land.T.atmo && !land.T.atmo.airless ? land.T.atmo : null;
      stage.setSurface(surfaceKind);
      if (was !== atmo) stage.setLight(lightId);
      if (T) { stage.setStreamWater(!!T.streamWater); stage.setVolcano(T.volcano || null); }
      if (veg || vegDef) applyVeg();
      if (rocks || rocksDef) applyRocks();
    },
    // woda w potokach na terenie lądu: koryta, progi, wodospady, rozlewiska (js/envs/land/streambed.js, js/envs/water/streamwater.js).
    // Teren włącza ją polem streams wód (RegionKit); tu — przełącznik w miejscu
    setStreamWater(on) {
      if (!on || !land) { if (!beds) return; beds = null; cut.set(null, null); if (brooks) { brooks.dispose(); brooks = null; } }
      else {
        if (beds) return; const S = courses.get(land.T) || land.T.courses || findStreams(land.T); courses.set(land.T, S); if (!S.streams.length) return;
        beds = createBeds(land.T, S); cut.set(land.T, beds); brooks = createStreamWater(scene, { uniforms: WU, sky: GLSL_SKY, land: land.tm.uniforms }); brooks.set(land.T, beds); brooks.visible = surfaceKind === 'land';
      }
      if (veg) veg.ground(beds); if (rocks) rocks.ground(beds);   // rośliny i kamienie: na brzegach, nie w wodzie
    },
    // erupcja wulkanu na terenie z biomem wulkanów: { on, rate, hours, pace, gas, ash } (js/envs/land/lava.js) albo null. Lawa podnosi grunt (terrainAt),
    // zalewa potoki i rośliny; zwraca true, gdy na tym lądzie jest co wybuchać
    setVolcano(def) {
      const o = def ? cleanVolcano(def) : null, V = o && o.on && land ? volcanoOf(land.T) : null;
      if (V && lava && crater.x === V.x && crater.z === V.z && lava.opts.rate === o.rate && lava.opts.hours === o.hours) {   // tempo, gaz i popiół — w miejscu, lawa płynie dalej
        Object.assign(lava.opts, o); if (plume && !(o.gas > 0)) { plume.dispose(); plume = null; } else if (!plume && o.gas > 0) plume = createPlume(scene, { uniforms: WU }); return true;
      }
      if (lava) { lava.dispose(); lava = null; } if (plume) { plume.dispose(); plume = null; } crater = null;
      if (V) { lava = createEruption(land.T, V, o); crater = V; if (o.gas > 0) plume = createPlume(scene, { uniforms: WU }); }
      if (land) land.tm.setLava(lava); if (veg) veg.lava(lava);
      return !!V;
    },
    get volcano() { return lava ? { ...lava.opts, x: crater.x, z: crater.z, vent: lava.flow.vent, lake: lava.flow.lake, reach: lava.flow.reach, volume: lava.flow.volume, covered: lava.covered * lava.flow.cell ** 2, time: lava.time, puffs: plume ? plume.count : 0 } : null; },
    resetVolcano() { if (lava) lava.reset(); },          // ▶ Graj i Stop: od stanu z ustawień
    seekVolcano(s) { if (lava) lava.seek(s); },         // zapis gry: czas erupcji [s]
    // lawa w miejscu: { rise, depth [m], temp, skin [°C], speed [m/s], flow } albo null
    lavaAt: (x, z) => (lava && surfaceKind === 'land' ? lava.at(x, z) : null),
    get streamWater() { return beds ? { ...brooks.counts } : null; },
    brookAt,   // lustro wody w potoku albo rozlewisku w tym miejscu [m] albo null
    // roślinność krajobrazu na terenie lądu: zasób „vegetation” z laboratorium roślin ({ density, grass, … }) albo null;
    // gatunki z biomów terenu, miejsca z gruntu; lasy w kafelkach wokół kamery (pełne modele blisko, impostory dalej), trawa
    setVegetation(def) { vegDef = def || null; applyVeg(); },
    // wiatr roślin z laboratorium: (m/s, kierunek° — dokąd wieje: 0° +z, 90° +x) albo null — znów wiatr pogody
    setVegetationWind(mps, dirDeg) {
      if (mps == null) vegWindOwn = null;
      else {
        if (!Number.isFinite(mps) || mps < 0 || !Number.isFinite(dirDeg)) throw new Error('setVegetationWind: speed ≥ 0 and direction must be finite numbers');
        vegWindOwn = [mps, dirDeg];
      }
      if (veg) vegWind();
    },
    // stan środowiska sceny (createConditions, js/envs/conditions.js) albo null; pogodę dostaje z setLight, krok liczy gra
    // albo laboratorium. Odczytują: roślinność (liście z pory roku), pojazdy (gripAt), zachowania (world.conditions)
    setConditions(c) { cond = c || null; if (veg) applyVeg(); if (cond) stage.setLight(lightId); },
    get conditions() { return cond; },
    get coverUniforms() { return cover.uniforms; },   // dla własnego gruntu strony: coverMaterial(materiał, stage.coverUniforms) — js/envs/land/cover.js
    // mnożnik przyczepności kół w miejscu: 1 — suchy grunt albo scena bez stanu środowiska
    gripAt(x, z) { return cond && surfaceKind === 'land' ? cond.grip(stage.terrainAt(x, z) ?? 0) : 1; },
    // bieg potoków na terenie lądu (same dane, js/envs/land/streams.js) albo null bez terenu; najbliższy potok: streamAt(x, z, max m)
    get streams() { if (!land || surfaceKind !== 'land') return null; let s = courses.get(land.T); if (!s) courses.set(land.T, s = findStreams(land.T)); return s; },
    streamAt: (x, z, max) => streamAt(stage.streams, x, z, max),
    get vegetationWind() { return vegWindOwn ? { speed: vegWindOwn[0], dir: vegWindOwn[1] } : null; },
    // skały na terenie (zasób „rocks” z laboratorium skał) albo null
    setRocks(def) { rocksDef = def || null; applyRocks(); },
    get rocks() { return rocks ? rocks.counts : null; },
    // wiatr trąby powietrznej / tornada w punkcie (m/s, świat) — fizyka środowiska (zachowania w ▶ Graj); bez wiru — zero
    windAt(x, y, z, out = [0, 0, 0]) {
      tornadoWind(tornado && tornado.state, x, y, z, out);
      if (cyc) { cycloneWind(cyc, (cyc.t || 0) + cycG, CW, cycA); const k = Math.max(0, Math.min(1, (y + 2) / 12)) * 0.3 + 0.7; out[0] += CW[0] * k; out[2] += CW[2] * k; }   // cyklon: wiatr jednakowy w scenie, przy samej ziemi słabszy
      return out;
    },
    // wiatr pogody przy gruncie [m/s] (Strandbeest w scenie, js/scene/strandbeest.js): siła z pola wind pogody, kierunek
    // jak dryf chmur i roślinność (windDir — dokąd wieje [x, z]); bez trąby i cyklonu — te daje windAt (przy cyklonie zero)
    weatherWind(out = [0, 0, 0]) {
      out[0] = out[1] = out[2] = 0;
      if (space || cycA) return out;
      const d = windDir || [-clouds[0], -clouds[1]], l = Math.hypot(d[0], d[1]) || 1;
      out[0] = windNow * d[0] / l; out[2] = windNow * d[1] / l; return out;
    },
    get cyclone() { return cycA; },
    // trąba sterowana przez laboratorium (laboratorium miasta, tryb Destruction — jedna trąba ze sceną bazową):
    // drive(wir | null) — wir z liczb zamiast z pogody; step(dt, at, env) — krok i położenie liczone przez laboratorium
    // (pauza, zwolnienie, symulacja bez rysowania; env: camera, groundAt, isWater, light) → stan trąby; release() — znów pogoda; state
    tornadoControl: {
      drive(d) { tornadoDriven = true; if (d && !tornado) tornado = createTornado(scene); if (tornado) tornado.set(d); },
      step(dt, at, env = {}) {
        if (!tornado) return null;
        tornado.update(dt, env.camera, { at, groundAt: env.groundAt || ((x, z) => stage.groundAt(x, z)), isWater: env.isWater || ((x, z) => stage.isWater(x, z, 0.5)), light: env.light ?? WU.uLight.value, fog: scene.fog });
        if (!tornado.state) { tornado.dispose(); tornado = null; return null; }
        return tornado.state;
      },
      release() { tornadoDriven = false; if (tornado) { tornado.dispose(); tornado = null; } stage.setLight(lightId); },
      get state() { return tornado ? tornado.state : null; },
    },
    // trąba od początku (▶ Graj i Stop w scenie): nowy wir z bieżącej pogody — w miejscu startu (pole at) albo przed kamerą
    resetTornado() { if (tornado) { tornado.dispose(); tornado = null; } stage.setLight(lightId); },
    get tornado() { return tornado && tornado.state ? { x: tornado.state.x, z: tornado.state.z, kind: tornado.kind, vmax: tornado.state.vmax * tornado.state.fade, rc: tornado.state.rc } : null; },
    get vegetation() { return veg ? veg.counts : null; },
    get land() { return land ? land.T : null; },
    get terrain() { return land ? land.tm : null; },
    // prawa lądu: grawitacja [m/s²] i gęstość powietrza [kg/m³] — z planety (ląd z planety) albo ziemskie
    get gravity() { return land && land.T.gravity != null ? land.T.gravity : G; },
    // słońce sceny z kierunku (kosmos: ciało „słońce” w scenie): światło kierunkowe, blask na wodzie
    aimSun(dir) { sunDir.copy(dir); sun.position.copy(dir).multiplyScalar(220); WU.uSun.value.copy(dir); },
    get lava() { return WU.uLava.value > 0; },   // morze lawy (planeta lawowa)
    get airDensity() { return land && land.T.air != null ? land.T.air : AIR; },
    get airless() { return !!(land && land.T.atmo && land.T.atmo.airless); },   // ląd z planety bez atmosfery: strona daje niebo kosmosu   // siatki terenu LandKit (trójkąty, update)
    // wysokość gruntu albo poziomu morza (samolot: koła, zderzenie z ziemią)
    groundAt: (x, z) => (land && surfaceKind === 'land' ? Math.max(0, surf(x, z)) : ground.visible ? ground.position.y : 0),
    // grunt bez wody (pojazdy lądowe): teren, dno pod wodą ujemne; płaski grunt; morze — dno głęboko (30 m);
    // kosmos — null (brak gruntu); waterLevel — poziom wody (0) albo null, gdzie wody nie ma
    terrainAt: (x, z) => (surfaceKind === 'land' ? (land ? surf(x, z) : ground.position.y) : surfaceKind === 'ground' ? ground.position.y : surfaceKind === 'sea' ? -30 : null),
    // powierzchnia wody z falami — takimi, jakie widać (słabsze na płyciźnie i w osłoniętych wodach) — albo null
    waterAt: (x, z) => brookAt(x, z) ?? (water.visible ? seaAt(x, z) : null),
    waterLevel: (x, z) => brookAt(x, z) ?? (surfaceKind === 'sea' || (surfaceKind === 'land' && land) ? 0 : null),
    // woda pod punktem (okręty: mielizna, brzeg): morze — wszędzie, teren — tam, gdzie dno jest głębiej niż depth
    isWater: (x, z, depth = 2) => (surfaceKind === 'sea' ? true : surfaceKind === 'land' && land ? surf(x, z) < (brookAt(x, z) ?? 0) - depth : false),
    setSpaceEnvironment(tex) { spaceEnv = tex; if (space) scene.environment = tex; },
    // kadłub wycięty z wody (statki z ShipKit morskiego)
    setShip(lines, beam) {   // profil kadłuba (tekstura) — ostatni zbudowany tutaj w hullTex
      if (!lines) { WU.uShipFx.value.set(0, 0, 0, 0); return; }
      const h = hullTexture(lines); if (hullTex) hullTex.dispose(); hullTex = WU.uHull.value = h.tex; WU.uHullZ.value.set(h.z0, h.z1, h.max, 0);   // poprzedni profil kadłuba — z karty
      WU.uShip.value.set(4, lines.zBow, lines.zStern, beam / 2); WU.uShipFx.value.set(1, 1, 1, 0);
    },
    // światło: id z LIGHTS albo pogoda wprost — { coverage, density, haze, rain, vis, sunEl, sunAz, moon, … } (zasób
    // „weather” z laboratorium wyglądu, js/scene/assets.js); sama pogoda bez słońca bierze je z pory dnia (time)
    setLight(id) {
      lightId = id;
      let w;
      if (id && typeof id === 'object') { w = { ...(WEATHER[id.weather] || WEATHER.fair), ...id }; if (w.sunEl == null || w.sunAz == null) Object.assign(w, sunAt(w.time ?? 15.2)); }
      else { const p = LIGHTS[id] || LIGHTS.afternoon; w = { ...WEATHER[p.weather], ...sunAt(p.time) }; }
      delete w.label;
      if (cond && cond.clock && !space) Object.assign(w, cond.sun(), { time: cond.now.hour });   // zegar stanu środowiska prowadzi słońce
      const L = applySky(skyU, w); sunShines = L.sunDir.y > -0.05 && w.sunEl > -1.5;
      if (cond && veg && Math.abs(cond.now.leaf - leafSeen) > 0.02) applyVeg();   // liście żółkną i zielenieją z kalendarzem
      sunDir = L.sunDir.clone(); sunSeen = Math.max(0, 1 - w.coverage * (0.4 + w.density * 0.6)) * L.sunSeen;
      sun.position.copy(L.sunDir).multiplyScalar(220); sun.color.copy(L.sunColor); sun.intensity = L.sunIntensity;
      hemi.intensity = L.ambient; hemi.color.copy(L.sky); hemi.groundColor.copy(L.ground);
      scene.fog.color.copy(L.fog); scene.fog.density = L.fogDensity; WU.uFogDen.value = L.fogDensity; fogBase = L.fogDensity;
      WU.uLight.value = 0.03 + 0.97 * L.day;
      WU.uSun.value.copy(L.sunDir); WU.uSunCol.value.copy(L.glitterColor).multiplyScalar(1.1 * (1 - w.coverage * w.density * 0.8) * L.sunSeen * L.sunSeen);
      WU.uFogCol.value.copy(L.fog); WU.uFogFar.value = L.fogFar; WU.uShine.value = shine0 * 1.8;
      scene.environmentIntensity = 0.85 - w.coverage * w.density * 0.45;
      envDirty = true;
      if (atmo && !space && surfaceKind === 'land') tintAtmosphere(atmo);   // niebo planety: barwa i gęstość jej atmosfery
      windNow = w.wind ?? 6;
      if (cond) cond.weather(w);
      // trąba powietrzna / tornado: z pogody (siła > 0, nie w kosmosie); bez — gaśnie
      const tw = !space && w.tornado && w.tornado.on !== false && w.tornado.strength > 0 ? w.tornado : null;
      if (!tornadoDriven) { if (tw && !tornado) tornado = createTornado(scene); if (tornado) tornado.set(tw); }
      // cyklon: niebo (pasma, ściana oka) i wiatr z jego położenia; kierunek wiatru niesie chmury
      cyc = !space && w.cyclone && w.cyclone.on ? { ...w.cyclone } : null;
      cycA = cyc ? cycloneAt(cyc) : null; cycG = 0;   // stan cyklonu na chwilę podania pogody; porywy liczą się dalej w tick
      if (cyc && !cycSky) cycSky = createCycloneSky(scene);
      windDir = w.windDir || (cycA ? cycA.dir : null);
      if (veg) { veg.light(sun, hemi, scene.fog, scene.environmentIntensity); vegWind(); }
      if (space) {   // niebo kosmosu: słońce białe i pełne (bez atmosfery i chmur), kierunek z pory dnia; prawie bez rozproszonego
        sunSeen = 1; sun.color.setRGB(1, 0.97, 0.92); sun.intensity = 3.2;
        hemi.intensity = 0.04; hemi.color.setRGB(0.6, 0.65, 0.8); hemi.groundColor.setRGB(0.05, 0.05, 0.07);
        scene.fog.density = 0; fogBase = 0; scene.environmentIntensity = 0.5; envDirty = false;
        // woda pod niebem kosmosu: odbija czarne niebo (niebo dzienne bez słońca, bez chmur i mgiełki) i ostry blask
        // białego słońca; bez mgły nad wodą
        applySky(skyU, { ...w, sunEl: -30, coverage: 0, haze: 0, rain: 0, vis: 25, moon: 0 });
        WU.uFogDen.value = 0; WU.uFogCol.value.setRGB(0.002, 0.002, 0.004); WU.uFogFar.value = 6000; WU.uLight.value = 0.35;   // daleka woda gaśnie w czerń nieba
        WU.uSun.value.copy(L.sunDir); WU.uSunCol.value.setRGB(1, 0.97, 0.92).multiplyScalar(0.55);
      }
      return L;
    },
    // cienie wokół modelu rozmiaru s (m): kaskady idą za kamerą — tu zasięg cieni (mały model: krótki zasięg, ostrzejsza
    // bliska kaskada; najwyżej zasięg jakości cieni) i kierunek słońca
    fitShadow(center, s) {
      sun.shadow.camera.far = Math.min(sun.userData.shadowDist || 400, Math.max(25, s * 4));
      sun.target.position.copy(center); sun.position.copy(center).addScaledVector(sunDir, 220 + s);
    },
    // jakość cieni { level: 'low' | 'medium' | 'high' | 'ultra', soft } (js/render/shadows.js); ustawienia gracza — js/render/game-graphics.js
    setShadows(o) { shadowSet = { ...shadowSet, ...o }; applyShadows({ renderer, scene, sun }, shadowSet); },
    get shadows() { return { ...shadowSet }; },
    heightAt: (x, z) => {
      if (land && surfaceKind === 'land') { const g = surf(x, z); return g > 0 ? g : seaAt(x, z); }
      return water.visible ? seaAt(x, z) : ground.position.y;
    },
    // krok czasu: fale, przesunięcie, dryf chmur (laboratorium z własną kamerą woła tick, potem follow)
    tick(dt) {
      // zegar: między kolejnymi setLight (co pół sekundy — barwy i odbicia) słońce sunie płynnie
      if (cond && cond.clock && sunShines && !space) { const s = cond.sun(); sunVector(s.sunEl, s.sunAz, sunDir); sun.position.copy(sun.target.position).addScaledVector(sunDir, 220); WU.uSun.value.copy(sunDir); skyU.uSkySun.value.copy(sunDir); }
      if (lava && surfaceKind === 'land') lava.tick(dt);
      t += dt; shift += shiftSpeed * dt; lastDt = dt; cycG += dt;
      WU.uTime.value = t; WU.uShift.value = shift;
      const k = stage.wind == null ? 1 : stage.wind * 0.3;
      // przesunięcie wzoru chmur rośnie, więc chmury na niebie idą w przeciwną stronę (p = d.xz + uCloudOff): z wiatrem — odjąć
      if (windDir) { const m = Math.hypot(clouds[0], clouds[1]) * 1.4; skyU.uCloudOff.value.x -= dt * windDir[0] * m * k; skyU.uCloudOff.value.y -= dt * windDir[1] * m * k; }   // chmury z wiatrem (cyklon)
      else { skyU.uCloudOff.value.x += dt * clouds[0] * k; skyU.uCloudOff.value.y += dt * clouds[1] * k; }
      envT += dt;
      return t;
    },
    // niebo i woda za kamerą, teren, mapa otoczenia z nieba (now — mapa otoczenia od razu po zmianie pogody, bez czekania envEvery)
    follow(camera, now = false) {
      sky.position.copy(camera.position);
      water.position.set(Math.round(camera.position.x / 2) * 2, 0, Math.round(camera.position.z / 2) * 2);
      if (cond || cover.uniforms.uCvOn.value) cover.set(space ? null : cond, land && surfaceKind === 'land' ? land.T : null, windDir || [-clouds[0], -clouds[1]]);
      if (land && land.tm.group.visible) land.tm.update(camera);
      if (brooks) brooks.update(camera);
      if (plume) blowPlume(camera);
      if (veg && surfaceKind === 'land') veg.update(camera, lastDt);
      if (rocks && surfaceKind === 'land') rocks.update(camera, lastDt);
      if (opts.fogHeight && !space) { const f = fogBase / (1 + Math.max(0, camera.position.y - 40) / 300); scene.fog.density = f; WU.uFogDen.value = f; }
      if (veg) veg.fog(scene.fog.density);
      if (cycSky) {
        cycSky.update(camera, cyc ? { rel: relOf(cyc), Rm: cyc.eye, sign: cyc.hemisphere === 'south' ? -1 : 1, at: cycA, ct: (cyc.t || 0) + cycG } : null, { light: WU.uLight.value, fog: scene.fog, sunDir, t });
        if (!cyc) { cycSky.dispose(); cycSky = null; }
      }
      if (tornado && !tornadoDriven) {
        tornado.update(lastDt, camera, { isWater: (x, z) => stage.isWater(x, z, 0.5), groundAt: (x, z) => (land && surfaceKind === 'land' ? sampleHeight(land.T, x, z) : 0), light: WU.uLight.value, fog: scene.fog });
        if (!tornado.state) { tornado.dispose(); tornado = null; }
      }
      if (envDirty && !space && (now || !envRT || envT > envEvery)) { const old = envRT; envRT = skyEnvironment(renderer, skyU, old); if (old && old !== envRT) old.dispose(); scene.environment = envRT.texture; envDirty = false; envT = 0; }
    },
    update(dt, camera) { stage.tick(dt); stage.follow(camera); return t; },
  };
  return stage;
}
