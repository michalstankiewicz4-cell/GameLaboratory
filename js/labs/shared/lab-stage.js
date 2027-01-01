// Scena bazowa laboratorium z własnym rendererem (laboratoria z Tornado.io: chemia, materiały budowlane): renderer
// z cieniami w wolnym środku (window.LabView), potok kamery LookPipeline i wspólna scena bazowa (js/scene/stage.js:
// niebo SkyKit, światło z pogodą, mgła, płaski grunt).
// createLabStage(viewEl, { far, near, surface, groundY }) → { renderer, scene, camera, look, base, sun, sky (kopuła nieba),
//   setSky({ weather, sunEl, sunAz }) → światło (light), follow(target, radius) — cień wokół punktu, render(dt),
//   prepare(cam) — niebo, mapa otoczenia i słońce na ekranie przed własnym rysowaniem (kamera filmowa rysuje sama,
//   z podklatek — js/render/film/shoot.js — i woła tylko to; bez kroku czasu: chmury stoją, obraz zależy tylko od chwili),
//   studio({ env, envK, ambient, background }) — wnętrze bez nieba, słońca i mgły: własna mapa otoczenia i tło, cienie lamp filtrem PCF,
//   resize(), hold(bool) — rozmiar płótna trzyma nagranie, size() }
// surface: 'land' (płaski grunt na wysokości groundY) albo 'none' (bez gruntu i wody — wnętrze z własną podłogą).
import * as THREE from '../../../vendor/three/three.module.js';
import { createStage } from '../../scene/stage.js';
import { LookPipeline, LOOK_PRESETS } from '../../render/sea/look.js';
import { viewSize, fitTo } from './view.js';
import { createRenderer } from '../../render/renderer.js';

export { WEATHER } from '../../envs/sky/skykit.js';

export function createLabStage(viewEl, { far = 6000, near = 0.05, surface = 'land', groundY = 0 } = {}) {
  const renderer = createRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  viewEl.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, near, far);
  const look = new LookPipeline(renderer); look.set(LOOK_PRESETS.clean);
  const base = createStage(renderer, scene, { skyRadius: Math.min(6000, far * 0.6) });
  base.setSurface(surface, groundY);   // cienie: kaskady sceny bazowej (js/render/shadows.js)
  let last = performance.now(), light = null;
  // hold(true) — rozmiar płótna trzyma nagranie filmu (zmiana okna albo paneli nie zmienia klatek pliku); hold(false) wraca do widoku
  let held = false;
  const resize = () => { if (!held) fitTo(renderer, camera, look); };
  addEventListener('resize', resize); resize();
  return {
    renderer, scene, camera, look, base, sun: base.sun, sky: base.sky,
    hemi: base.hemi,
    get sunDir() { return base.sunDir; },
    get light() { return light; },
    // słońce na ekranie (blask potoku kamery) tak widoczne, jak przez chmury pogody — jak w scenie edytora i laboratoriach
    // ze wspólną sceną bazową (stage.sunSeen); wcześniej pełne także przy całkowitym zachmurzeniu
    setSky({ weather, sunEl, sunAz }) { light = base.setLight({ weather, sunEl, sunAz }); look.sunVisible = base.sunSeen; return light; },
    prepare(cam = camera) { base.follow(cam, true); look.sun(cam, base.sunDir); },
    studio({ env = null, envK = 1, ambient = 0, background = 0x0e1012 } = {}) {
      base.setSkyMode('space'); base.setShadows({ soft: false }); base.sun.visible = false; base.sun.castShadow = false;
      base.hemi.intensity = ambient; base.hemi.color.set(0xdfe6ec); base.hemi.groundColor.set(0x2a3a46);
      scene.fog = null; scene.environment = env; scene.environmentIntensity = envK; scene.background = new THREE.Color(background); look.sunVisible = 0;
    },
    follow: (target, r = 40) => base.fitShadow(target, r),
    // render(dt) — krok nieba (chmury) i obraz; bez dt — czas od poprzedniej klatki
    render(dt) {
      const now = performance.now(); if (dt == null) dt = Math.min(0.1, (now - last) / 1000); last = now;
      base.update(dt, camera); look.sun(camera, base.sunDir);
      if (window.LabPerf) window.LabPerf.begin(renderer);
      look.render(scene, camera);
      if (window.LabPerf) window.LabPerf.end(renderer);
    },
    resize, hold(on) { held = !!on; if (!held) resize(); },
    size: viewSize,
  };
}
