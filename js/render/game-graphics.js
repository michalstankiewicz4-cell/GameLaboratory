// Ustawienia grafiki gry (js/core/settings.js, settings.gfx) na rendererze, potoku kamery (js/render/sea/look.js),
// scenie i poziomie jakości silnika (js/render/quality.js) — jak w Battle (js/core/app.js, „settings -> systems”).
// Bez ustawień (null) — grafika laboratoriów i edytora (pełna rozdzielczość, wygładzanie, cienie 2048, światła,
// poświata, pełna jakość).
//
// applyGraphics({ renderer, look, scene, sun, stage, camera }, gfx | null) → zmienione pola jakości silnika:
//   rozdzielczość obrazu (look.setScale), wygładzanie (look.setAA), cienie (renderer.shadowMap; przełączenie przelicza
//   materiały), cień kontaktowy (look.setContact), przyciemnienie zakamarków (look.setAO), przeświecanie liści i papieru (TRANSLUCENCY), jakość i miękkość cieni (kaskady słońca sceny bazowej: stage.setShadows), poziom jakości silnika (setQuality: szczegóły modeli, tekstury, efekty,
//   woda, zasięg, cienie drobnych części), detal wody (stage.setWaterDetail), zasięg widzenia (camera.far), potem
//   refresh(scene) — światła, cienie drobnych części, filtrowanie tekstur
// refresh(scene, gfx, maxAniso) — to, co trzeba poprawić na obiektach, które pojawiły się później (ogień, lampy,
//   nowe modele): światła dynamiczne, cienie drobnych części, filtrowanie anizotropowe tekstur
// lookParams(L, gfx) → parametry potoku kamery z ustawieniami: poświata (× siła), wyostrzanie (+), efekty kamery (wył. —
//   bez ziarna, winiety, aberracji, zniekształcenia, kropel, brudu, odblasku), jasność (× naświetlenie), nasycenie
import { setQuality, QUALITY, anisotropy } from './quality.js';
import { TRANSLUCENCY } from './translucency.js';

export const AO = 0.7;        // siła przyciemnienia zakamarków (opcja ambientOcclusion; js/render/screen-ao.js), promień 0,5 m
export const CONTACT = 0.6;   // siła cienia kontaktowego przy pełnym słońcu (js/render/sea/look.js, setContact)
const FULL = { resMode: 'manual', scale: 1, msaa: 4, shadows: true, shadowQuality: 'high', shadowSoft: true, contactShadows: true, ambientOcclusion: false, translucency: true, lights: true, bloom: true, bloomStrength: 1, sharpen: 0, camFx: true, bright: 1, sat: 1 };
const SMALL = 0.25;   // m — drobna część (promień kuli opisanej) bez cienia przy niższej jakości

export function refresh(scene, gfx, maxAniso = 8) {
  if (!scene) return;
  const on = !gfx || gfx.lights !== false, aniso = anisotropy(maxAniso);
  scene.traverse((o) => {
    if (o.isPointLight || o.isSpotLight) {   // światła dynamiczne: widoczne albo nie (słońce i niebo zostają)
      // warstwą (layers), a nie polem visible: ono należy do modelu, który może w tym czasie zgasić albo zapalić lampę
      if (!on && o.layers.mask) { o.userData.gfxLayers = o.layers.mask; o.layers.mask = 0; }
      else if (on && o.userData.gfxLayers !== undefined) { if (!o.layers.mask) o.layers.mask = o.userData.gfxLayers; delete o.userData.gfxLayers; }
      return;
    }
    if (!o.isMesh) return;
    // cienie drobnych części: małe siatki nie rzucają cienia (wraca, gdy jakość pozwala)
    // klasa z obecnego rozmiaru w świecie (model można powiększyć później); siatka, której model sam wyłączył cień, zostaje bez
    const known = o.userData.gfxCast;
    if ((known === undefined && o.castShadow) || known === 'small' || (known === 'big' && o.castShadow)) {
      const g = o.geometry; if (g && !g.boundingSphere) g.computeBoundingSphere();
      // rozmiar w świecie: skala siatki razem ze skalą rodziców (obiekt sceny skaluje grupę modelu)
      if (g && g.boundingSphere && known === undefined) o.updateWorldMatrix(true, false);   // dalej macierze świata aktualizuje rysowanie
      const r = g && g.boundingSphere ? g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() : 1;
      o.userData.gfxCast = r < SMALL ? 'small' : 'big'; if (known === 'small' && r >= SMALL) o.castShadow = true;
    }
    if (o.userData.gfxCast === 'small') o.castShadow = QUALITY.smallShadows;
    // filtrowanie tekstur (jakość tekstur)
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'bumpMap']) {
      const t = m[k]; if (!t) continue;
      if (t.userData.aniso0 === undefined) t.userData.aniso0 = t.anisotropy;   // własne filtrowanie tekstury (przy wysokiej jakości)
      const want = Math.min(t.userData.aniso0, aniso);
      if (t.anisotropy !== want) { t.anisotropy = want; t.needsUpdate = true; }
    }
  });
}
// (dawna nazwa — tylko światła)
export const lights = (scene, gfx) => refresh(scene, gfx);

export function applyGraphics({ renderer, look, scene, sun, stage, camera }, gfx) {
  const g = { ...FULL, ...(gfx || {}) };
  const changed = setQuality(gfx);
  if (look) {   // rozdzielczość: ręczna — z ustawień; automatyczna — prowadzi ją js/render/auto-graphics.js (tu tylko granica)
    if (g.resMode === 'auto') { if (look.scale > g.maxRes) look.setScale(g.maxRes); } else look.setScale(g.scale);
    look.setAA(g.msaa ?? (g.aa === false ? 0 : 4));
    if (look.setContact) look.setContact(g.shadows && g.contactShadows !== false ? CONTACT : 0);   // cień kontaktowy (ekranowy)
    if (look.setAO) look.setAO(g.ambientOcclusion ? AO : 0);   // przyciemnienie zakamarków (ekranowe)
  }
  if (renderer && renderer.shadowMap.enabled !== g.shadows) {
    renderer.shadowMap.enabled = g.shadows;   // przełączenie cieni przelicza materiały oświetlone
    if (scene) scene.traverse((o) => { const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { x.needsUpdate = true; }); });
  }
  TRANSLUCENCY.value = g.translucency !== false ? 1 : 0;   // liście i papier pod światło (bez przeliczania shaderów)
  if (stage && stage.setShadows) stage.setShadows({ level: g.shadowQuality, soft: g.shadowSoft });   // kaskady słońca (js/render/shadows.js)
  else if (sun && sun.shadow) {   // słońce bez kaskad: sama mapa
    const size = g.shadowQuality === 'low' ? 1024 : g.shadowQuality === 'ultra' ? 4096 : 2048;
    if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  }
  if (stage && stage.setWaterDetail) stage.setWaterDetail(QUALITY.water);
  if (camera) {   // zasięg widzenia: daleka płaszczyzna kamery
    if (camera.userData.farFull === undefined) camera.userData.farFull = camera.far;
    const far = camera.userData.farFull * QUALITY.view;
    if (camera.far !== far) { camera.far = far; camera.updateProjectionMatrix(); }
  }
  refresh(scene, gfx, renderer && renderer.capabilities ? renderer.capabilities.getMaxAnisotropy() : 8);
  return changed;
}

export function lookParams(L, gfx) {
  if (!gfx) return L;
  const cam = gfx.camFx === false ? { vignette: 0, grain: 0, ca: 0, distortion: 0, droplets: 0, dirt: 0, glare: 0 } : {};   // efekty kamery wyłączone
  return { ...L, ...cam, bloom: gfx.bloom === false ? 0 : (L.bloom ?? 0) * (gfx.bloomStrength ?? 1), sharpen: Math.min(1, (L.sharpen ?? 0) + (gfx.sharpen ?? 0)),
    exposure: (L.exposure ?? 1) * (gfx.bright ?? 1), saturation: (L.saturation ?? 1) * (gfx.sat ?? 1) };
}
