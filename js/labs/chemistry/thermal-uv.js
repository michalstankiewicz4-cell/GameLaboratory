// Laboratorium chemiczne — kamera termowizyjna i lampa UV.
// Część laboratorium (chemistry.js): kontekst C (context.js) — nazwy innych części rozpakowane na początku,
// a te, które powstają później albo się zmieniają, jako C.nazwa; swoje udostępnia przez share.
import * as THREE from '../../../vendor/three/three.module.js';
import { UVU } from '../../render/chem/vessel-liquid.js';
import { UV_LAMPS, fluoOf } from '../../behaviors/land/chem/fluo.js';
import { ENV } from '../../behaviors/land/chem/env.js';
import { createThermal, THERMAL_CSS } from '../../render/chem/thermal.js';
import { T } from '../building-materials/lang.js';
import { share } from './context.js';

export function createThermalUv(C) {
  const { $, TOP, burner, byId, camera, cv, falling, foam, lit, orbit, rigs, scene, splint, stage, steam, stirrers,
    vessels } = C;
  share(C, { setUV: () => setUV, stepUV: () => stepUV, thermal: () => thermal, uv: () => uv });

  /* ---------------- kamera termowizyjna ---------------- */
  // temperatura obiektu: kawałki metalu i płomienie (userData.T), naczynia (ścianka ≈ zawartość), mieszadło (płyta),
  // termometr, palnik (płomień, trójnóg z siatką — z żarzenia), łuczywko, para; reszta — temperatura pokoju, niebo zimne
  function tempOf(o) {
    if (o.userData.gpuShape) return null;   // bąble liczone w shaderze — z płaskim materiałem kamery straciłyby kształt
    if (o === steam.points) return null;   // para — w tej kamerze pomijana (cząstki bez kształtu w podczerwieni)
    if (o === foam.mesh) { let t = 25; for (const v of vessels) if (!v.reagent && (v.foamV > 1e-6 || v.foamOut)) t = Math.max(t, v.mix.T); return t; }   // piana ma temperaturę naczynia, z którego wyszła
    if (o === falling.mesh) return 25;
    if (o.geometry && (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)).radius > 40) return -30;
    for (let x = o; x; x = x.parent) {
      if (x.userData.T != null) return x.userData.T;
      if (x.userData.vid != null) { const v = byId(x.userData.vid); if (v) { if (v.reagent) return ENV.T; const g = v.grad; if (!g || (g.b < 0.3 && g.t < 0.3) || v.mix.V < 1e-7) return v.mix.T;
        // gradient: dno T + b, środek T − (b + t)/4 (średnia się zgadza w przybliżeniu), wierzch T + t; wysokość w świecie
        const y0 = v.pos.y + v.g.y0, y1 = y0 + (v.g.yAt(v.mix.Vtot / 1000) || 0.01); return { T: v.mix.T, grad: [v.mix.T + g.b, v.mix.T - (g.b + g.t) / 4, v.mix.T + g.t], y0, y1 }; } }
      if (x.userData.stirId) { const m = stirrers.find((q) => q.id === x.userData.stirId); return m ? m.T : ENV.T; }
      if (x.userData.thermoId) { const th = rigs.thermos.find((q) => q.id === x.userData.thermoId); return th ? th.T : ENV.T; }
      if (x === burner.flame) return lit() ? 1400 : null;
      if (x === burner.group) { const m = o.material; return m && m.emissive && (m.emissive.r + m.emissive.g) > 0.1 ? ENV.T + burner.glow() * 700 : ENV.T + burner.glow() * 120; }   // siatka z ceramicznym środkiem żarzy się, trójnóg i rura nagrzewają się słabiej
      if (x === splint.group) return C.splState === 'burning' ? 700 : C.splState === 'glowing' ? 450 : ENV.T;
    }
    return ENV.T;
  }
  const thermal = createThermal(scene, tempOf);
  $('thermoBar').style.background = THERMAL_CSS;
  $('thermo').onchange = () => { const v = $('thermo').value; if (!v) { thermal.set(false); $('thermoLegend').hidden = true; return; } const r = v.split(',').map(Number); thermal.set(true, r); $('thermoMin').textContent = `${r[0]} °C`; $('thermoMax').textContent = `${r[1]} °C`; $('thermoLegend').hidden = false; };

  /* ---------------- lampa UV ---------------- */
  // pracownia w ciemności (światło dzienne, oprawy, dygestorium, niebo — wyłączone; płomienie świecą dalej), latarka
  // w ręce przy kamerze świeci w stronę kursora; snop nierównomierny (tekstura jak z odbłyśnika diody); ciecze świecą
  // z danych fluorescencji (fluo.js) tam, gdzie pada snop — UV-A przechodzi przez szkło, UV-C tylko przez otwór
  const uv = { lam: 0, spot: null, cam: new THREE.PerspectiveCamera(30, 1, 0.02, 8), saved: null, ndc: new THREE.Vector2(0, -0.2), cookie: null, tB: 0 };
  function uvCookie() {
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), img = g.createImageData(N, N);
    let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const blobs = Array.from({ length: 9 }, () => ({ x: (rnd() - 0.5) * 0.9, y: (rnd() - 0.5) * 0.9, r: 0.08 + rnd() * 0.18, k: (rnd() - 0.5) * 0.35 }));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / N * 2 - 1, y = (j + 0.5) / N * 2 - 1, r = Math.hypot(x, y);
      // gorący środek, pierścień odbłyśnika, łagodny brzeg i słabe koncentryczne prążki, do tego plamy nierówności
      let v = 0.55 * Math.exp(-((r / 0.28) ** 2)) + 0.38 * Math.exp(-(((r - 0.62) / 0.12) ** 2)) + 0.22 * Math.max(0, 1 - r) + 0.05 * Math.cos(r * 38);
      for (const b of blobs) v *= 1 + b.k * Math.exp(-(((x - b.x) ** 2 + (y - b.y) ** 2) / (b.r * b.r)));
      v *= 1 - Math.min(1, Math.max(0, (r - 0.82) / 0.18)) ** 1.5;
      const o = (j * N + i) * 4, q = Math.max(0, Math.min(255, v * 255)); img.data[o] = img.data[o + 1] = img.data[o + 2] = q; img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
  }
  function setUV(lam) {
    lam = UV_LAMPS[lam] ? +lam : 0; if (lam === uv.lam) return; const was = uv.lam; uv.lam = lam; $('uvLamp').value = String(lam);
    if (!uv.cookie) uv.cookie = uvCookie();
    if (lam && !was) {
      // zgaszenie pracowni (zapamiętane do przywrócenia)
      const L = []; scene.traverse((o) => { if ((o.isSpotLight || o.isDirectionalLight || o.isHemisphereLight) && o !== uv.spot) L.push([o, o.intensity]); });
      uv.saved = { L, env: scene.environmentIntensity, bg: scene.background, fog: scene.fog ? scene.fog.color.clone() : null, sky: stage.sky.visible, sunShadow: stage.sun.castShadow };
      for (const [o] of L) o.intensity = o.isHemisphereLight ? 0.015 : 0;
      scene.environmentIntensity = 0.012; scene.background = new THREE.Color(0x020304); stage.sky.visible = false; stage.sun.castShadow = false; if (scene.fog) scene.fog.color.set(0x020304);
      if (!uv.spot) {
        uv.spot = new THREE.SpotLight(0xffffff, 1, 0, 0.3, 0.25, 2); uv.spot.map = uv.cookie; uv.spot.castShadow = true; uv.spot.shadow.mapSize.set(1024, 1024);
        uv.spot.shadow.camera.near = 0.03; uv.spot.shadow.camera.far = 6; uv.spot.shadow.bias = -0.0004; scene.add(uv.spot, uv.spot.target);
        // nowe światło z cieniem zmienia shadery wszystkich materiałów — kompilacja z kartą ładowania zamiast klatkowania
        if (window.LabLoad) window.LabLoad.run(T('Lampa UV…', 'UV lamp…'), async (step) => { await step(T('Kompilacja shaderów', 'Compiling shaders'), 0.5); await stage.renderer.compileAsync(scene, camera); });
      }
      uv.spot.visible = true;
    } else if (!lam && was) {
      const sv = uv.saved; if (sv) { for (const [o, i] of sv.L) o.intensity = i; scene.environmentIntensity = sv.env; scene.background = sv.bg; stage.sky.visible = sv.sky; stage.sun.castShadow = sv.sunShadow; if (sv.fog) scene.fog.color.copy(sv.fog); }
      uv.spot.visible = false; UVU.uvOn.value = 0; for (const v of vessels) v.vis.glow(null, null, null), v.uvF = null;
    }
    if (lam) { const P = UV_LAMPS[lam]; uv.spot.color.setRGB(...P.col); uv.spot.intensity = P.I; uv.tB = 0; }
  }
  const uvRay = new THREE.Raycaster(), uvTmp = new THREE.Vector3();
  function stepUV(dt) {
    if (!uv.lam) return;
    // latarka w prawej ręce (przy kamerze), snop w stronę kursora: na blat albo w głąb na odległość kamery od celu
    uvRay.setFromCamera(uv.ndc, camera); const o = uvRay.ray.origin, d = uvRay.ray.direction;
    const t = d.y < -0.02 ? (TOP - o.y) / d.y : Infinity, tgt = o.clone().addScaledVector(d, t > 0 && t < 4 ? t : orbit.dist);
    const hand = new THREE.Vector3(0.12, -0.1, -0.05).applyQuaternion(camera.quaternion).add(camera.position);
    uv.spot.position.copy(hand); uv.spot.target.position.copy(tgt); uv.spot.target.updateMatrixWorld();
    uv.cam.fov = THREE.MathUtils.RAD2DEG * 2 * uv.spot.angle; uv.cam.position.copy(hand); uv.cam.up.set(0, 1, 0); uv.cam.lookAt(tgt); uv.cam.updateProjectionMatrix(); uv.cam.updateMatrixWorld();
    UVU.uvSpotM.value.multiplyMatrices(uv.cam.projectionMatrix, uv.cam.matrixWorldInverse); UVU.uvCookie.value = uv.cookie; UVU.uvOn.value = 1;
    // jasność fluorescencji z chemii — co 0,3 s (zmienia się powoli); natężenie ze odległości i drogi przez szkło — co klatkę
    const P = UV_LAMPS[uv.lam], fresh = (uv.tB -= dt) <= 0; if (fresh) uv.tB = 0.3;
    for (const v of vessels) {
      if (fresh || !v.uvF) v.uvF = fluoOf(v.mix, uv.lam);
      const F = v.uvF; if (!F.aq && !F.top && !F.bot) { v.vis.glow(null, null, null); continue; }
      uvTmp.copy(v.pos).y += 0.03; const dist = uvTmp.distanceTo(hand), dir = uvTmp.sub(hand).normalize();
      let E = (0.5 / Math.max(0.15, dist)) ** 2 * P.glass;
      if (uv.lam === 254) { const open = !v.reagent && !v.stopper && !v.cover && !v.cond && !v.metalJar; if (open) E = Math.max(E, (0.5 / Math.max(0.15, dist)) ** 2 * Math.max(0, -dir.y)); }
      const k = E * 3, c = (f) => (f ? f.rgb.map((x) => x * k) : null);
      v.vis.glow(c(F.aq), c(F.top), c(F.bot));
    }
  }
  if (cv) cv.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); uv.ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); });
  $('uvLamp').onchange = () => setUV(+$('uvLamp').value);
}
