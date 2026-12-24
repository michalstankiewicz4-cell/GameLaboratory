// VideoKit — monitor kineskopowy (CRT) z lat 80. i 90.: obudowa z tworzywa (beżowa, szara albo czarna) — ramka
// z zaokrągleniami, zwężający się tył z kratkami wentylacyjnymi i szyjką kineskopu, wypukły ekran (wycinek kuli) za szkłem
// z odbiciami, pokrętła jasności i kontrastu, wyłącznik z diodą, podstawa obrotowo-uchylna, kabel. Przekątne 12–21″,
// proporcje 4 : 3 (obszar widoczny ok. 0,9 przekątnej kineskopu).
// Obraz: ekran CRT (js/render/video/crt.js) — luminofor, linie skanowania, poświata; treść rysuje właściciel sceny.
//   crtMonitor({ inch = 14, phosphor = 'green', shell = 'beige', base = true, name }) → Group z userData:
//     crt (ekran: draw(fn), setOn, tick), screen (siatka ekranu), tick(t, dt), setOn(b) (włączenie rozmagnesowuje kineskop),
//     degauss(), power (wyłącznik — siatka do kliknięcia), on, W, H (obraz, m), center(); model.onSound — zdarzenie 'degauss'
//   Początek układu: środek podstawy na blacie, ekran patrzy w +z.
import * as THREE from '../../../../vendor/three/three.module.js';
import { createCrt } from '../../../render/video/crt.js';
import { EN, mesh } from '../common.js';
import { soundChannel, withSound } from '../../shared/sound-events.js';

// dźwięki modelu (zdarzenia — gra słuchający): rozmagnesowanie przy włączeniu i na żądanie
export const SOUNDS = { degauss: { sound: 'degauss', params: { time: 2.2, thunk: 0.7, level: 1 } } };

const SHELLS = { beige: 0xd8cdb4, grey: 0xb9bbb7, black: 0x232427 };
let MATS = new Map();
function shellMat(kind) {
  if (!MATS.has(kind)) {
    const plastic = new THREE.MeshPhysicalMaterial({ color: SHELLS[kind] || SHELLS.beige, roughness: 0.55, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.6, sheen: 0.2 });
    plastic.name = 'CRT shell (' + kind + ')';
    const dark = new THREE.MeshPhysicalMaterial({ color: 0x1a1b1d, roughness: 0.6, metalness: 0 }); dark.name = 'CRT dark plastic';
    MATS.set(kind, { plastic, dark });
  }
  return MATS.get(kind);
}
// zaokrąglony prostokąt (obrys) i pudło wyciągnięte wzdłuż z (przekrój w × h, promień r); hole — otwór (ramka)
function rrect(w, h, r, path = new THREE.Shape()) {
  const x = -w / 2, y = -h / 2;
  path.moveTo(x + r, y); path.lineTo(x + w - r, y); path.quadraticCurveTo(x + w, y, x + w, y + r); path.lineTo(x + w, y + h - r); path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h); path.quadraticCurveTo(x, y + h, x, y + h - r); path.lineTo(x, y + r); path.quadraticCurveTo(x, y, x + r, y);
  return path;
}
function rbox(w, h, d, r, bevel = 0.004, hole = null) {
  const s = rrect(w, h, r);
  if (hole) s.holes.push(rrect(hole[0], hole[1], hole[2], new THREE.Path()));
  return new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * bevel), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, bevel);
}

export function crtMonitor({ inch = 14, phosphor = 'green', shell = 'beige', base = true, name, fps = 15 } = {}) {
  const diag = inch * 0.0254 * 0.9, W = diag * 0.8, H = diag * 0.6;   // obszar widoczny 4 : 3
  const M = shellMat(shell), g = new THREE.Group();
  g.name = name || (EN ? `CRT monitor ${inch}″` : `Monitor kineskopowy ${inch}″`);
  const bw = W + 0.075, bh = H + 0.085, depth = diag * 1.05;
  const yc = (base ? 0.07 : 0) + bh / 2 + 0.01;   // środek ekranu nad blatem
  const head = new THREE.Group(); head.position.y = yc; g.add(head);
  // ramka (przód) i wnęka ekranu
  const bezel = mesh(rbox(bw, bh, 0.05, 0.022, 0.006, [W + 0.03, H + 0.03, 0.02]), M.plastic); bezel.position.z = -0.05; head.add(bezel);
  const inner = mesh(rbox(W + 0.034, H + 0.034, 0.03, 0.014, 0.003, [W - 0.004, H - 0.004, 0.012]), M.dark); inner.position.z = -0.045; head.add(inner);

  // tył: zwężające się pudło (rzut boczny trapez), kratki, szyjka kineskopu
  const back = new THREE.Group(); head.add(back);
  const taper = new THREE.BoxGeometry(bw * 0.97, bh * 0.95, depth * 0.62, 1, 1, 1);
  { const p = taper.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) { p.setX(i, p.getX(i) * 0.62); p.setY(i, p.getY(i) * 0.7 + bh * 0.06); } taper.computeVertexNormals(); }
  const tb = mesh(taper, M.plastic); tb.position.z = -0.05 - depth * 0.31; back.add(tb);
  const neck = mesh(rbox(bw * 0.42, bh * 0.45, depth * 0.25, 0.03, 0.008), M.plastic); neck.position.set(0, bh * 0.08, -0.05 - depth * 0.62 - depth * 0.25 + 0.02); back.add(neck);
  // ekran: wycinek kuli (wypukły), obraz jako świecenie, szkło z połyskiem
  const crt = typeof document !== 'undefined' ? createCrt({ w: 512, h: 384, phosphor, fps }) : null;
  const sg = new THREE.PlaneGeometry(W, H, 24, 18), Rs = diag * 1.6;
  { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sqrt(Rs * Rs - x * x - y * y) - Rs); } sg.computeVertexNormals(); }
  const scr = new THREE.MeshPhysicalMaterial({ color: 0x0b0d0c, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, emissive: 0xffffff, emissiveIntensity: 1.1, emissiveMap: crt ? crt.texture : null });
  scr.name = 'CRT screen';
  const screen = mesh(sg, scr, false); screen.position.z = -0.006; head.add(screen);
  // pokrętła i wyłącznik z diodą pod ekranem
  const knobs = []; for (let i = 0; i < 3; i++) { const k = mesh(new THREE.CylinderGeometry(0.007, 0.008, 0.012, 20).rotateX(Math.PI / 2), M.dark); k.position.set(bw / 2 - 0.03 - i * 0.025, -bh / 2 + 0.022, 0.004); head.add(k); knobs.push(k); }
  const pw = mesh(new THREE.BoxGeometry(0.02, 0.012, 0.008), M.dark); pw.position.set(-bw / 2 + 0.035, -bh / 2 + 0.022, 0.002); head.add(pw);
  const ledM = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x33ff55, emissiveIntensity: 2, roughness: 0.3 });
  const ledO = mesh(new THREE.SphereGeometry(0.0022, 10, 8), ledM, false); ledO.position.set(-bw / 2 + 0.06, -bh / 2 + 0.022, 0.002); head.add(ledO);
  const badge = mesh(new THREE.BoxGeometry(0.04, 0.008, 0.002), M.dark, false); badge.position.set(0, -bh / 2 + 0.022, 0.001); head.add(badge);
  // podstawa obrotowo-uchylna
  if (base) {
    const disc = mesh(new THREE.CylinderGeometry(bw * 0.32, bw * 0.34, 0.025, 40), M.plastic); disc.position.set(0, 0.0125, -depth * 0.3); g.add(disc);
    const col = mesh(new THREE.CylinderGeometry(bw * 0.18, bw * 0.24, 0.05, 32), M.plastic); col.position.set(0, 0.05, -depth * 0.3); g.add(col);
  }
  // kabel z tyłu na blat
  // kabel: wychodzi z wnętrza szyjki (początek schowany w obudowie) i znika pod blatem (koniec pod powierzchnią)
  const nz = -0.05 - depth * 0.62 - depth * 0.12;
  const cable = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.03, yc + bh * 0.02, nz), new THREE.Vector3(0.03, yc - bh * 0.12, nz - depth * 0.16), new THREE.Vector3(0.05, yc - bh * 0.35, -depth * 1.0), new THREE.Vector3(0.08, 0.004, -depth * 1.05), new THREE.Vector3(0.2, 0.004, -depth * 1.1), new THREE.Vector3(0.24, -0.01, -depth * 1.1)]), 32, 0.004, 8), M.dark);
  g.add(cable);
  const center = new THREE.Vector3(), snd = soundChannel(SOUNDS);
  pw.name = 'power switch';
  g.userData = {
    kind: 'crt', crt, screen, W, H, inch, phosphor,
    center: () => screen.getWorldPosition(center),
    power: pw, on: true,
    setOn(b) {
      b = !!b; const was = g.userData.on; g.userData.on = b;
      if (crt) crt.setOn(b); scr.emissiveIntensity = b ? 1.1 : 0; ledM.emissiveIntensity = b ? 2 : 0;
      if (b && !was) g.userData.degauss();   // prawdziwy kineskop rozmagnesowuje się przy każdym włączeniu
    },
    degauss() { if (!g.userData.on) return; if (crt) crt.degauss(2.2); snd.emit('degauss', screen); },
    tick(t, dt) { if (crt) crt.tick(t, dt); },
    dispose() { if (crt) crt.dispose(); scr.dispose(); ledM.dispose(); g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); },
  };
  return withSound(g, snd);
}
