import * as THREE from 'three/webgpu';
import { bake, height, CAR, canopyAt, streamMap, river } from './world.js';
import { makeWater } from './woda.js';
import { makeThicket } from './zielen.js';
import { makeTrails } from './sciezki.js';
import { makeWeather } from './pogoda.js';
import { makeApparitions } from './zjawy.js';
import { makeTextures } from './textures.js';
import { setMaps, U, SunShadows } from './shading.js';
import { makeForest } from './trees.js';
import { makeTerrain, makeGrass, makeLitter, makeUndergrowth } from './ground.js';
import { makeHouse } from './house.js';
import { makeCar } from './car.js';
import { makeProps } from './props.js';
import { makeSlime } from './slime.js';
import { makeFaces } from './faces.js';
import { makeCamera } from './aparat.js';
import { makeDrone } from './dron.js';
import { makeFox } from './lis.js';
import { makeSky } from './sky.js';
import { makePost } from './post.js';
import { makePlayer } from './player.js';
import { makeAudio } from './audio.js';
import { tick } from './util.js';

const $ = id => document.getElementById(id);
// scale = ułamek rozdzielczości, reszta to gęstości i koszt efektów
const Q = {
  low: { name: 'Niska', scale: 0.62, max: 1, grass: 0.4, litter: 0.4, trees: 0.75, lod: [16, 48], sh: [1024, 1024, 1024], ao: false, rays: 5, blur: 4 },
  mid: { name: 'Średnia', scale: 0.8, max: 1, grass: 0.72, litter: 0.75, trees: 1, lod: [23, 62], sh: [2048, 2048, 1024], ao: true, rays: 7, blur: 6 },
  high: { name: 'Wysoka', scale: 1, max: 1, grass: 1, litter: 1, trees: 1, lod: [32, 84], sh: [2048, 2048, 2048], ao: true, rays: 9, blur: 7 },
  ultra: { name: 'Ultra', scale: 1, max: 1.5, grass: 1.5, litter: 1.5, trees: 1.15, lod: [46, 120], sh: [4096, 4096, 2048], ao: true, rays: 14, blur: 10 },
};
let saved; try { saved = localStorage.getItem('gameLab.pokazy.skraj-lasu.jakosc'); } catch { }
const phone = matchMedia('(pointer:coarse)').matches, qName = Q[saved] ? saved : phone ? 'low' : 'mid', opt = Q[qName];
const say = (t, f) => { $('msg').textContent = t; if (f != null) $('bar').style.width = `${f * 100}%`; };

async function boot() {
  if (!navigator.gpu) throw new Error('Ta scena wymaga WebGPU. Otwórz ją w aktualnym Chrome lub Edge albo w Safari 26.');
  const renderer = new THREE.WebGPURenderer({ antialias: false, powerPreference: 'high-performance' });
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) throw new Error('Przeglądarka nie udostępniła karty graficznej przez WebGPU. Włącz akcelerację sprzętową i odśwież stronę.');
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping;
  document.body.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(74, 1, 0.06, 900); camera.layers.enable(1);

  say('Rzeźbię teren i ścieżkę', 0.03); await tick();
  const trails = makeTrails(Date.now() & 0xffff), world = bake(); say('Maluję korę, liście i ściółkę', 0.12); await tick();
  const T = await makeTextures(f => say('Maluję korę, liście i ściółkę', 0.12 + f * 0.4)); setMaps(world, T.noise);
  say('Sadzę las', 0.54); await tick();
  const cube = new THREE.CubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const S = makeSky(scene), { sky, sun } = S; sun.shadow.shadowNode = null;
  const shadows = new SunShadows(sun, opt.sh, true); sun.shadow.shadowNode = shadows;
  const floor = makeTerrain(T, scene), forest = makeForest(T, scene, opt); say('Sieję trawę i paprocie', 0.68); await tick();
  makeGrass(T, scene, opt); makeLitter(T, scene, opt); const logs = makeUndergrowth(T, scene, forest);
  say('Stawiam domek i auto', 0.76); await tick();
  const before = scene.children.length; makeHouse(T, scene, cube.texture); makeCar(scene, cube.texture); const extras = makeProps(T, scene);
  const audio = makeAudio(), solid = [...forest.solids, ...logs, ...extras], player = makePlayer(camera, renderer.domElement, [...logs, ...extras], audio.step, forest.around);
  const slime = makeSlime(scene, cube.texture, shadows, audio, solid), faces = makeFaces(T, scene, forest, audio), ghosts = makeApparitions(T, scene, forest, audio);
  const water = makeWater(T, scene), thicket = makeThicket(T, scene, camera, forest, change), fox = makeFox(scene, forest, audio);
  const envs = new Set(); scene.traverse(o => { for (const m of [o.material].flat()) if (m?.envMap === cube.texture) envs.add(m); }); const weather = makeWeather(scene, S, [...envs]);

  // odbicia w lakierze i szybach: jednorazowe zdjęcie otoczenia auta
  say('Fotografuję odbicia do lakieru i szyb', 0.82); await tick();
  const cp = new THREE.Vector3(CAR.x, height(CAR.x, CAR.z) + 1.5, CAR.z), dir = new THREE.Vector3(0, 0, -1);
  U.cam.value.copy(cp); floor(cp); sky.position.copy(cp); forest.update(cp, true); shadows.update(cp, dir, true);
  const cc = new THREE.CubeCamera(0.3, 900, cube); cc.position.copy(cp); scene.add(cc);
  const late = scene.children.slice(before); late.forEach(o => { o.userData.v = o.visible; o.visible = false; });
  cc.update(renderer, scene); late.forEach(o => { o.visible = o.userData.v; }); scene.remove(cc); cube.texture.needsPMREMUpdate = true;

  const post = makePost(renderer, scene, camera, shadows, opt);
  const app = { forest, ghosts, faces, slime, fox, weather, audio }, photo = app.photo = makeCamera(renderer, post, camera, renderer.domElement, player, app), drone = makeDrone(renderer, scene, player, app);
  let k = 1; const resize = () => { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, opt.max) * opt.scale * k); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize(); forest.update(new THREE.Vector3(player.x, player.y, player.z), true);

  const look = new THREE.Vector3(); let frame = 0;
  // poza kadrem: za plecami albo bardzo daleko; tylko tam świat wolno zmieniać
  const hidden = (x, z, far = 95) => { const dx = x - player.x, dz = z - player.z, d = Math.hypot(dx, dz); return d > far || (d > 5 && (-Math.sin(player.cy) * dx - Math.cos(player.cy) * dz) / d < 0.2 && (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d < 0.2); };
  // przejście przez gęstą zieleń: gdy liście zasłonią kadr, zmienia się prawie wszystko
  function change() {
    trails.reroute(player.x, player.z); forest.reseed(camera.position); weather.jump(); ghosts.shuffle(player); trails.changed.length = 0;
  }
  // skąd słychać rzeczkę: najbliższe miejsce nurtu w promieniu 20 m
  let brook = null, brookWait = 0; const listen = dt => { if ((brookWait -= dt) > 0) return; brookWait = 0.4; let best = 21; brook = null; if (player.x > -90) return; for (let i = 0; i < 40; i++) { const a = i * 2.4, d = Math.sqrt(i / 40) * 20, x = player.x + Math.cos(a) * d, z = player.z + Math.sin(a) * d, w = river(x, z); if (w[1] > 0.2 && w[0] < 3 && d < best) { best = d; brook = [x, z]; } } };
  function step(dt) {
    player.update(dt); photo.update(dt); drone.update(dt); slime.update(dt, player); faces.update(dt, player); weather.update(dt); weather.show();
    const grown = trails.update(dt, player.x, player.z, hidden); if (trails.changed.length) { forest.touch(trails.changed); trails.changed.length = 0; }
    if (grown) grown.forEach((p, i) => { if (i % 3 === 1) forest.grow(i % 2 ? 'hazel' : 'juniper', p[0] + Math.sin(i * 7) * 0.5, p[1] + Math.cos(i * 5) * 0.5, 0.5 + (i * 0.37 % 0.5)); }); // dawna ścieżka zarasta
    for (const g of trails.gates.splice(0)) forest.thicket(...g); listen(dt);
    thicket.update(dt, player); if (thicket.covered) streamMap(renderer, player.x, player.z, 12, () => true); else if (!forest.busy) streamMap(renderer, player.x, player.z, 2, hidden); ghosts.update(dt, player, hidden); fox.update(dt, player, hidden);
    camera.updateMatrixWorld(); U.cam.value.copy(camera.position); U.frame.value = frame++ % 64; sky.position.copy(camera.position); floor(camera.position); water(camera.position);
    camera.getWorldDirection(look); look.y = 0; look.normalize(); forest.update(camera.position, false, hidden); shadows.update(camera.position, look, frame < 3, dt);
    post.lens.yawRate.value = Math.max(-0.05, Math.min(0.05, player.vyaw * 0.007)); photo.render(dt);
    audio.update(dt, { x: camera.position.x, y: camera.position.y, z: camera.position.z, gy: player.y, yaw: player.cy, pitch: player.cp, t: player.t, hour: weather.hour, forest: canopyAt(player.x, player.z), breath: player.breath, brook, wind: weather.wind, rain: weather.rain, wet: weather.wet, thunder: weather.thunder, dread: ghosts.dread, trees: forest.trees });
  }
  window.__app = { THREE, trails, weather, ghosts, hidden, thicket, change, fox, photo, drone, streamMap, renderer, scene, camera, player, slime, faces, forest, shadows, post, step, U, opt };
  say('Kompiluję shadery', 0.9); await tick(); await tick();
  if (location.hash === '#test') { window.__ready = true; return; }
  step(0.016); await tick(); step(0.016); say('', 1);
  $('load').hidden = true; $('go').hidden = false; $('start').classList.add('ready');

  const locked = () => document.pointerLockElement === renderer.domElement;
  const play = () => { player.active = true; document.body.classList.add('on'); audio.start(); if (!phone) { try { renderer.domElement.requestPointerLock()?.catch?.(() => { }); } catch { } } };
  $('go').onclick = play; renderer.domElement.addEventListener('click', () => { if (player.active && !phone && !locked()) play(); });
  document.addEventListener('pointerlockchange', () => { if (!locked() && player.active && !phone) { player.active = false; document.body.classList.remove('on'); $('go').textContent = 'Wróć na ścieżkę'; } });
  document.querySelectorAll('[data-q]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.q === qName); b.onclick = () => { try { localStorage.setItem('gameLab.pokazy.skraj-lasu.jakosc', b.dataset.q); } catch { } location.reload(); }; });
  addEventListener('keydown', e => { if (e.code === 'KeyM') audio.toggle(); if (e.code === 'KeyH') $('hud').hidden = !$('hud').hidden; if (e.code === 'KeyF') { const f = post.lens.fx; f.value = f.value ? 0 : 1; post.lens.k.value = f.value ? 0.42 : 0.05; } });

  // zegar kamery i pilnowanie płynności: obraz schodzi z rozdzielczości, zanim zacznie rwać
  let last = performance.now(), acc = 0, n = 0, hold = 0;
  renderer.setAnimationLoop(now => {
    const raw = (now - last) / 1000; last = now; const dt = Math.min(0.05, Math.max(0.001, raw)); step(dt);
    if (raw < 0.5) { acc += raw; n++; }
    if (acc > 1.5) { const ms = acc / n * 1000; $('fps').textContent = `${Math.round(1000 / ms)} kl./s`; if (hold > 0) hold--; else if (ms > 25 && k > 0.55) { k *= 0.87; resize(); hold = 2; } acc = n = 0; }
    $('clock').textContent = weather.text();
  });
}
boot().catch(e => { console.error(e); $('load').hidden = true; $('err').hidden = false; $('err').textContent = e.message; });
