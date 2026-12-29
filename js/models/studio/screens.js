// Ekran studia: ścienny panel 16 : 9 z obrazem rysowanym na płótnie (treść rozmowy) — draw(fn), jak ekran CRT.
import * as THREE from '../../../vendor/three/three.module.js';
import { materials, mesh, rbox } from './common.js';

// plansza kontrolna: paski barwne 75 %, skala szarości i czas
function bars(c, w, h, t) {
  const B = ['#bfbfbf', '#bfbf00', '#00bfbf', '#00bf00', '#bf00bf', '#bf0000', '#0000bf']; B.forEach((k, i) => { c.fillStyle = k; c.fillRect(Math.floor(i * w / 7), 0, Math.ceil(w / 7), h * 0.68); });
  for (let i = 0; i < 11; i++) { const v = Math.round(i * 25.5); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(Math.floor(i * w / 11), h * 0.68, Math.ceil(w / 11), h * 0.12); }
  c.fillStyle = '#101214'; c.fillRect(0, h * 0.8, w, h * 0.2); c.fillStyle = '#e8ebee'; c.font = `600 ${Math.round(h * 0.085)}px "IBM Plex Mono", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const s = Math.max(0, Math.floor(t)), z = (x) => String(x).padStart(2, '0'); c.fillText(`${z(Math.floor(s / 3600))}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`, w / 2, h * 0.905);
}
export function wallScreen({ w = 2.2, bright = 1.1 } = {}) {
  const M = materials(), g = new THREE.Group(), h = w * 9 / 16, b = 0.012, D = 0.045; g.name = 'wall screen';
  const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; const cx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.35, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: bright }); mat.name = 'screen';
  g.add(mesh(rbox(w + 2 * b, h + 2 * b, D, 0.008), M.black, 0, 0, -D / 2 - 0.001));
  const scr = mesh(new THREE.PlaneGeometry(w, h), mat, 0, 0, 0.0005, false); scr.name = 'picture'; scr.userData.own = true; g.add(scr);
  g.add(mesh(rbox(w * 0.5, h * 0.5, 0.03, 0.004), M.steel, 0, 0, -D - 0.0155));   // uchwyt ścienny
  // światło ekranu na twarzach i stole: tylko przed ekran (ekran nie oświetla sam siebie), gaśnie ku krawędzi jak płaska
  // świecąca powierzchnia; średnia jasność obrazu jest umiarkowana
  const L = new THREE.SpotLight(0xdfe8ff, 0.8 * w, 6, 1.45, 1, 2); L.position.z = 0.02; L.target.position.z = 1; g.add(L.target); L.name = 'screen light'; L.userData.noShadow = true; g.add(L);
  let fn = bars, on = true, acc = 1, fps = 15, shown = null;
  // błąd funkcji rysującej nie zostawia zapisanego stanu płótna
  const paint = (t) => { cx.save(); try { fn(cx, 1280, 720, t); } finally { cx.restore(); } tex.needsUpdate = true; };
  return { group: g, canvas: cv, size: [w, h], light: L,
    draw(f, rate = 15) { if (f !== null && typeof f !== 'function') throw new Error('screen.draw: a function (ctx, w, h, t) or null'); if (!(Number.isFinite(rate) && rate > 0)) throw new Error('screen.draw: rate — pictures per second, a finite number above 0'); fn = f || bars; fps = rate; acc = 1; shown = null; },
    // obraz z chwili t (film: ta sama chwila — ten sam obraz, bez pamięci); drugi raz ta sama klatka — bez rysowania
    showAt(t) { const k = Math.floor(t * fps + 1e-6); if (k === shown || !on) return; paint(k / fps); shown = k; },
    setBright(v) { if (Number.isFinite(v) && v >= 0 && v <= 10) { bright = v; if (on) mat.emissiveIntensity = v; } },   // jasność obrazu (1,1 — jak w sali)
    setOn(v) { on = !!v; mat.emissiveIntensity = on ? bright : 0; L.visible = on; },
    tick(t, dt = 0.016) { acc += dt; if (!on || acc < 1 / fps - 1e-9) return; acc = acc > 2 / fps ? 0 : Math.max(0, acc - 1 / fps); shown = null; paint(t); } };   // reszta czasu zostaje; po przerwie bez nadrabiania
}
