// Kuźnia — mysz i klawisze

import { play as sfxPlay } from '../../audio/sfx/sfxkit.js';
import { onGestureEnd, onFocusLoss } from '../../core/gesture.js';

export function forgeControls({ renderer, shop, clamp, mouse, startSwing, BL, turnStation, audioOn }) {
/* ---------------- sterowanie ---------------- */
const keys = new Set();
const cv = renderer.domElement; let look2 = null;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointermove', (e) => {
  const r = cv.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  if (look2) { shop.cam.lx -= (e.clientX - look2.x) * 0.004; shop.cam.ly = clamp(shop.cam.ly - (e.clientY - look2.y) * 0.004, -0.7, 0.7); look2.x = e.clientX; look2.y = e.clientY; }
});
cv.addEventListener('pointerdown', (e) => { if (e.button === 2) { look2 = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); } else if (e.button === 0) startSwing(); });
onGestureEnd(cv, () => { look2 = null; });
cv.addEventListener('dblclick', () => { shop.cam.lx = shop.cam.ly = 0; });
cv.addEventListener('wheel', (e) => {
  e.preventDefault();
  // kółko — przybliżenie; Shift + kółko — przesuw kęsa w kleszczach po kowadle
  if (e.shiftKey && BL.station === 'anvil') slideBillet(Math.sign(e.deltaY || e.deltaX) * 0.006);
  else shop.cam.fov = clamp(shop.cam.fov * (e.deltaY > 0 ? 1.12 : 1 / 1.12), 12, 60);
}, { passive: false });
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  keys.add(e.code);
  if (e.code === 'KeyA') turnStation(1);
  else if (e.code === 'KeyD') turnStation(-1);
  else if (e.code === 'Space') { e.preventDefault(); startSwing(); }
  else if (e.code === 'KeyR' && BL.station === 'anvil') { BL.rot = (BL.rot + 1) % 4; }
});
addEventListener('keyup', (e) => keys.delete(e.code));
onFocusLoss(() => keys.clear());
// przy kowadle W / S — przesuw kęsa w kleszczach (W — od siebie, w stronę dalszego końca), Q / E — zamach (siła);
// w piecu i przy zbiorniku W / S — góra / dół (głębiej / płycej, wynurz / zanurz)
function slideBillet(d) {
  if (BL.place === 'horn') BL.hx -= d;   // kęs w poprzek rogu: W odsuwa go od kowala, na rogu leży miejsce bliżej kleszczy
  else BL.slide = clamp(BL.slide + d, -0.25, 0.3);
}
function controls(dt) {
  if (BL.station === 'anvil') { const f = (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0); if (f && !shop.swing) shop.hammerUp = clamp(shop.hammerUp + f * dt * 0.6, 0.03, 0.5); }
  const dir = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0); if (!dir) return;
  if (BL.station === 'anvil') slideBillet(dir * dt * 0.08);
  else if (BL.station === 'forge') BL.depth = clamp(BL.depth + dir * dt * 0.15, 0, 0.35);   // W — wsuń do pieca, S — wysuń
  else if (BL.station === 'quench') { const was = BL.dip; BL.dip = clamp(BL.dip - dir * dt * 0.4, 0, 0.3); if (was === 0 && BL.dip > 0 && audioOn()) sfxPlay({ sound: 'splash', params: { size: 0.4 } }, { at: [0.82, 0.8, 0.5], ref: 2 }); }
}

  return { controls, slideBillet };
}
