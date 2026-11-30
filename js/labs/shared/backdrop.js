// Tło laboratorium zależne od motywu strony (Dzień / Noc — przycisk wyglądu na pasku menu, ui/shell/menubar.js):
// kopuła wokół sceny w kolorze tła strony (--bg z ui/style/tokens.css) i mgła w tym samym kolorze — podłoga znika
// w tle bez szwu przy każdym ustawieniu kamery. Kopuła jest rysowana jak każdy materiał (to samo mapowanie tonów co mgła
// na podłodze), dlatego nie scene.background. Zmiana motywu — od razu (zdarzenie „gamelab-theme”).
// Z mapowaniem tonów ACES (renderer podany w opcjach) kolor kopuły i mgły jest odwrotnością ACES koloru strony — po
// mapowaniu tonów scena przy horyzoncie ma ten sam kolor co strona (jasny papier w dzień, granat w nocy), nie szary.
//   themeBackdrop(THREE, scene, { renderer, style, radius, onTheme }) → { day, style, setStyle('flat' | 'gradient'), dispose() }
//     style   'gradient' (domyślny, właściciel 2026-11-30) — od koloru tła przy horyzoncie do jaśniejszego (Dzień) albo ciemniejszego
//             (Noc) nieba u góry, jak tło studia fotograficznego; 'flat' — jeden kolor
//     radius  promień kopuły (między końcem mgły a dalekim cięciem kamery)
//     onTheme(day) — laboratorium przerysowuje swoje (np. podłogę) przy zmianie motywu
//   drawStudioFloor(canvas, day, { speckle }) — podłoga studia z kratą w barwach motywu (edytor stworów, studio życia
//     i człowieka): Noc — granat z niebieską kratą, Dzień — beż z pomarańczową; speckle — drobny pył na podłodze
const isDay = () => document.documentElement.dataset.theme === 'day';
const token = (name, fb) => (getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb);
// ACES jak w three.js r186 (tonemapping_pars_fragment): macierze kolumnami, ekspozycja / 0,6
const IN = [[0.59719, 0.35458, 0.04823], [0.07600, 0.90834, 0.01566], [0.02840, 0.13383, 0.83777]];
const OUT = [[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]];
const mul = (M, v) => M.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const fit = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081);
const aces = (c, exp) => mul(OUT, mul(IN, c.map((x) => x * exp / 0.6)).map(fit)).map((x) => Math.min(1, Math.max(0, x)));
// kolor wejścia, który po ACES daje cel (liniowy): poprawki mnożnikowe, kanał po kanale
function unAces(t, exp) {
  const x = t.slice();
  for (let i = 0; i < 40; i++) { const y = aces(x, exp); for (let k = 0; k < 3; k++) x[k] = Math.max(1e-5, x[k] * Math.min(4, Math.max(0.25, (t[k] + 1e-5) / (y[k] + 1e-5)))); }
  return x;
}

export function themeBackdrop(THREE, scene, { renderer = null, style = 'gradient', radius = 150, onTheme = null } = {}) {
  const geo = new THREE.SphereGeometry(radius, 48, 24), n = geo.attributes.position.count;
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
  const dome = new THREE.Mesh(geo, mat); dome.renderOrder = -1; dome.frustumCulled = false; dome.userData.doctorOk = 'backdrop';
  scene.add(dome);
  const api = { day: isDay(), style };
  const horizon = new THREE.Color(), top = new THREE.Color(), c = new THREE.Color();
  function paint() {
    api.day = isDay();
    horizon.set(token('--bg', api.day ? '#f5f0e9' : '#13161c'));
    top.copy(horizon).lerp(new THREE.Color(api.day ? 0xffffff : 0x000000), api.day ? 0.7 : 0.6);
    if (renderer && renderer.toneMapping === THREE.ACESFilmicToneMapping) {
      const exp = renderer.toneMappingExposure;
      for (const col of [horizon, top]) { const v = unAces([col.r, col.g, col.b], exp); col.setRGB(v[0], v[1], v[2]); }
    }
    const pos = geo.attributes.position, col = geo.attributes.color;
    for (let i = 0; i < n; i++) {
      const y = pos.getY(i) / radius, k = api.style === 'gradient' ? Math.pow(Math.max(0, y), 0.6) : 0;   // pod horyzontem — kolor mgły
      c.copy(horizon).lerp(top, k); col.setXYZ(i, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
    if (scene.fog) scene.fog.color.copy(horizon);
    scene.background = null;
    if (onTheme) onTheme(api.day);
  }
  const follow = (e) => paint();
  window.addEventListener('gamelab-theme', follow);
  // kopuła idzie za kamerą (zawsze wokół niej, nawet daleko od środka)
  dome.onBeforeRender = (r, s, cam) => { dome.position.copy(cam.position); dome.updateMatrixWorld(); };
  api.setStyle = (s) => { api.style = s === 'gradient' ? 'gradient' : 'flat'; paint(); return api.style; };
  api.dispose = () => { window.removeEventListener('gamelab-theme', follow); scene.remove(dome); geo.dispose(); mat.dispose(); };
  paint();
  return api;
}

// podłoga studia: kafel 5 × 5 linii (co piąta mocniejsza), przerysowywany przy zmianie motywu
export function drawStudioFloor(canvas, day, { speckle = false } = {}) {
  const S = canvas.width, x = canvas.getContext('2d'), ln = day ? '244,125,80' : '143,164,255';
  const [a0, a1] = day ? [0.95, 0.55] : [0.55, 0.22];   // na jasnym tle krata mocniejsza (inaczej ginie)
  x.fillStyle = day ? '#b8ab99' : '#2a2f3a'; x.fillRect(0, 0, S, S);
  if (speckle) for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${day ? '0,0,0' : '255,255,255'},${Math.random() * 0.025})`; x.fillRect(Math.random() * S, Math.random() * S, 2, 2); }
  for (let k = 0; k <= 5; k++) {
    x.strokeStyle = `rgba(${ln},${k === 0 || k === 5 ? a0 : a1})`; x.lineWidth = k === 0 || k === 5 ? 3 : 1.5;
    const p = k * S / 5; x.beginPath(); x.moveTo(p, 0); x.lineTo(p, S); x.moveTo(0, p); x.lineTo(S, p); x.stroke();
  }
}
