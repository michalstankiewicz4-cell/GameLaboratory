// AudioKit — radio lampowe z lat 50.: drewniana skrzynka z zaokrąglonymi górnymi narożami (orzech, lakier), z lewej
// głośnik za materiałem w mosiężnej ramce z trzema listwami, z prawej szklana skala z podświetleniem i czerwoną
// wskazówką, magiczne oko (lampa EM84 — zielony wachlarz, który zwęża się przy głośnym sygnale), dwie bakelitowe gałki
// (głośność z wyłącznikiem, strojenie) i klawisze zakresów z kości słoniowej; z tyłu płyta pilśniowa z otworami.
// Wymiary jak prawdziwe: 520 × 330 × 220 mm, ok. 8,5 kg. Model nie gra dźwięku — mówi, co ustawiono (onChange), a gra
// odtwarzacz (js/audio/radio.js); poziom sygnału wraca do magicznego oka przez setLevel.
//   tubeRadio({ wood = 'walnut' | 'light', bands: [{ label, items: [nazwy] }] (do 5), name }) → Group z userData:
//     api { press(c), release(c), drag(c, dy, dx) — sterowanie na modelu: c = 'volume' | 'tuning' | 'key:<n>' },
//     state { on, volume 0…1, band (numer klawisza), dial 0…1 }, set(patch), onChange(state) — ustaw z zewnątrz,
//     setBands(bands) — napisy na skali, setLevel(0…1) — magiczne oko, tick(dt), item(band, dial) — pozycja na skali
//     (najbliższa nazwa i odległość), mass, ports
//   Początek układu: środek spodu (na stopkach), front patrzy w +z.
import * as THREE from '../../../../vendor/three/three.module.js';
import { makeMaterial, PRESETS } from '../../../render/materials/matkit.js';
import { metricUV } from '../../../render/materials/metric-uv.js';
import { EN, mesh, port, plastic } from '../common.js';
import { DOMAIN } from '../base.js';

const W = 0.52, H = 0.33, D = 0.22, R = 0.07, FOOT = 0.012;
const WOODS = { walnut: ['#6a4528', '#2f1d10'], light: ['#a77a4c', '#5b3d22'] };
const mats = new Map();
const mk = (key, def) => { if (!mats.has(key)) { const m = makeMaterial(def, { res: 512 }).material; m.name = def.label || key; mats.set(key, m); } return mats.get(key); };

// skala: pasy zakresów (od góry), w każdym nazwy na pozycjach 0,1…0,9 skali; podświetlana od tyłu (emissiveMap)
function drawScale(ctx, bands, w, h) {
  ctx.fillStyle = '#efe2c0'; ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(120,80,30,0.10)'); g.addColorStop(1, 'rgba(120,80,30,0.22)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const n = Math.max(1, bands.length), rowH = (h - 24) / n;
  ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 2; ctx.strokeRect(6, 6, w - 12, h - 12);
  bands.forEach((b, i) => {
    const y0 = 12 + i * rowH, yc = y0 + rowH / 2;
    ctx.fillStyle = '#7a1e12'; ctx.font = `bold ${Math.round(rowH * 0.28)}px serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(b.label, 14, yc);
    ctx.strokeStyle = 'rgba(58,42,24,0.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(w * 0.1, y0 + rowH - 2); ctx.lineTo(w * 0.95, y0 + rowH - 2); ctx.stroke();
    for (let k = 0; k <= 40; k++) { const x = w * (0.1 + 0.85 * k / 40); ctx.beginPath(); ctx.moveTo(x, y0 + rowH - 2); ctx.lineTo(x, y0 + rowH - (k % 5 ? 6 : 12)); ctx.stroke(); }
    const items = b.items || [], m = items.length;
    ctx.fillStyle = '#1e1208'; ctx.font = `bold ${Math.round(rowH * 0.27)}px serif`; ctx.textAlign = 'center';
    items.forEach((t, k) => { const x = w * (0.1 + 0.85 * (m > 1 ? 0.06 + 0.88 * k / (m - 1) : 0.5)); ctx.save(); ctx.translate(x, yc - rowH * 0.08); ctx.rotate(-0.45); ctx.fillText(String(t).slice(0, 18), 0, 0); ctx.restore(); });
  });
}
// pozycja nazwy na skali (0…1) — ta sama co w drawScale
export const itemPos = (k, m) => (m > 1 ? 0.06 + 0.88 * k / (m - 1) : 0.5);

export function tubeRadio({ wood = 'walnut', bands = [], name } = {}) {
  const g = new THREE.Group(); g.name = name || (EN ? 'Tube radio (1950s)' : 'Radio lampowe (lata 50.)');
  const [c1, c2] = WOODS[wood] || WOODS.walnut;
  const woodM = mk('wood ' + wood, { ...PRESETS.planks, label: EN ? 'Walnut veneer, lacquered' : 'Fornir orzechowy, lakierowany', color: c1, color2: c2, tile: 0.6, planks: 2, grain: 0.85, roughness: 0.3, wear: 0.06, dirt: 0.06 });
  const cloth = mk('cloth', { ...PRESETS.canvas, label: EN ? 'Speaker cloth' : 'Materiał głośnika', color: '#b49a6c', color2: '#6f5a3a', tile: 0.12, threads: 60, dirt: 0.15 });
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xc9a258, metalness: 1, roughness: 0.3, clearcoat: 0.4 }); brass.name = 'brass trim';
  const bakelite = new THREE.MeshPhysicalMaterial({ color: 0x2a1a10, roughness: 0.35, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.2 }); bakelite.name = 'bakelite';
  const ivory = new THREE.MeshPhysicalMaterial({ color: 0xeee3c8, roughness: 0.3, metalness: 0, clearcoat: 0.5 }); ivory.name = 'ivory plastic';
  const back = new THREE.MeshStandardMaterial({ color: 0x3b2f24, roughness: 0.9 }); back.name = 'hardboard';
  const dark = plastic(0x0c0b0a, 0.8);
  const y0 = FOOT, zf = D / 2;
  // skrzynka: zarys przodu (prostokąt z zaokrąglonymi górnymi narożami) wyciągnięty w głąb, z fazką
  const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H - R); sh.absarc(W / 2 - R, H - R, R, 0, Math.PI / 2, false); sh.lineTo(-W / 2 + R, H); sh.absarc(-W / 2 + R, H - R, R, Math.PI / 2, Math.PI, false); sh.closePath();
  const box = mesh(new THREE.ExtrudeGeometry(sh, { depth: D - 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelOffset: -0.006, bevelSegments: 3, curveSegments: 16 }).translate(0, 0, -(D - 0.012) / 2), woodM);
  box.name = 'cabinet'; box.position.y = y0; g.add(box);
  for (const [x, z] of [[-W / 2 + 0.04, zf - 0.03], [W / 2 - 0.04, zf - 0.03], [-W / 2 + 0.04, -zf + 0.03], [W / 2 - 0.04, -zf + 0.03]]) { const f = mesh(new THREE.CylinderGeometry(0.012, 0.014, FOOT, 16), bakelite); f.name = 'foot'; f.position.set(x, FOOT / 2, z); g.add(f); }
  const front = (geo, m, x, y, dz = 0.002, nm) => { const o = mesh(geo, m); o.position.set(x, y0 + y, zf + dz); if (nm) o.name = nm; g.add(o); return o; };
  // głośnik: materiał w mosiężnej ramce, trzy pionowe listwy, tabliczka
  const cx = -0.1, cy = 0.18, cw = 0.26, ch = 0.21;
  front(new THREE.PlaneGeometry(cw, ch), cloth, cx, cy, 0.001, 'speaker cloth');
  for (const [w, h, x, y] of [[cw + 0.016, 0.008, cx, cy + ch / 2 + 0.004], [cw + 0.016, 0.008, cx, cy - ch / 2 - 0.004], [0.008, ch, cx - cw / 2 - 0.004, cy], [0.008, ch, cx + cw / 2 + 0.004, cy]]) front(new THREE.BoxGeometry(w, h, 0.006), brass, x, y, 0.003, 'cloth frame');
  for (const x of [-0.06, 0, 0.06]) front(new THREE.BoxGeometry(0.008, ch - 0.01, 0.008), woodM, cx + x, cy, 0.005, 'grille slat');
  front(new THREE.BoxGeometry(0.07, 0.018, 0.003), brass, cx, cy - ch / 2 + 0.03, 0.0095, 'name plate');
  // skala: szkło z napisami (podświetlana), wskazówka, ramka
  const dx = 0.145, dy = 0.235, dw = 0.16, dh = 0.11;
  const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null; if (cv) { cv.width = 512; cv.height = 352; }
  const scaleTex = cv ? new THREE.CanvasTexture(cv) : null; if (scaleTex) { scaleTex.colorSpace = THREE.SRGBColorSpace; scaleTex.userData.owned = true; }
  const scaleM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: scaleTex, emissive: 0xffc070, emissiveMap: scaleTex, emissiveIntensity: 0, roughness: 0.4 }); scaleM.name = 'dial scale';
  front(new THREE.PlaneGeometry(dw, dh), scaleM, dx, dy, 0.001, 'dial scale');
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false }); glass.name = 'dial glass';
  front(new THREE.PlaneGeometry(dw, dh), glass, dx, dy, 0.009, 'dial glass').castShadow = false;
  for (const [w, h, x, y] of [[dw + 0.014, 0.007, dx, dy + dh / 2 + 0.0035], [dw + 0.014, 0.007, dx, dy - dh / 2 - 0.0035], [0.007, dh, dx - dw / 2 - 0.0035, dy], [0.007, dh, dx + dw / 2 + 0.0035, dy]]) front(new THREE.BoxGeometry(w, h, 0.012), brass, x, y, 0.004, 'dial frame');
  const pointerM = new THREE.MeshStandardMaterial({ color: 0xb01810, emissive: 0x500000, emissiveIntensity: 0.4, roughness: 0.5 }); pointerM.name = 'dial pointer';
  const pointer = front(new THREE.BoxGeometry(0.0022, dh - 0.008, 0.0015), pointerM, dx, dy, 0.005, 'dial pointer');
  // magiczne oko: ciemna tarcza, zielony wachlarz (kąt przerwy maleje z sygnałem)
  const eyeY = 0.145, eyeR = 0.016;
  front(new THREE.CylinderGeometry(eyeR + 0.005, eyeR + 0.005, 0.008, 32).rotateX(Math.PI / 2), brass, dx, eyeY, 0.0, 'magic eye bezel');
  front(new THREE.CircleGeometry(eyeR, 32), dark, dx, eyeY, 0.0045, 'magic eye');
  const eyeM = new THREE.MeshStandardMaterial({ color: 0x103b18, emissive: 0x3dff6a, emissiveIntensity: 0, roughness: 0.4, side: THREE.DoubleSide }); eyeM.name = 'magic eye glow';
  const eye = front(new THREE.CircleGeometry(eyeR * 0.92, 32, 0, Math.PI * 2), eyeM, dx, eyeY, 0.005, 'magic eye fan'); eye.castShadow = false;
  front(new THREE.CircleGeometry(eyeR * 0.3, 20), dark, dx, eyeY, 0.0055, 'magic eye cap');
  // gałki: głośność z wyłącznikiem (lewa) i strojenie (prawa) — bakelit z rowkami i mosiężnym pierścieniem
  const knob = (x, nm) => {
    const k = new THREE.Group(); k.name = nm; k.position.set(x, y0 + 0.085, zf); g.add(k);
    const body = mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.024, 24).rotateX(Math.PI / 2), bakelite); body.position.z = 0.014; body.name = 'knob'; k.add(body);
    const ring = mesh(new THREE.CylinderGeometry(0.0225, 0.0225, 0.004, 24).rotateX(Math.PI / 2), brass); ring.position.z = 0.003; ring.name = 'knob ring'; k.add(ring);
    const mark = mesh(new THREE.BoxGeometry(0.003, 0.014, 0.002), ivory); mark.position.set(0, 0.01, 0.0265); mark.name = 'knob mark'; k.add(mark);
    k.traverse((o) => { if (o.isMesh) o.userData.control = nm; });
    return k;
  };
  const kVol = knob(dx - 0.055, 'volume'), kTune = knob(dx + 0.055, 'tuning');
  // klawisze zakresów pod głośnikiem: wciśnięty — schowany 6 mm
  const keys = [];
  const KN = 5, kw = 0.042;
  for (let i = 0; i < KN; i++) {
    const kg = new THREE.Group(); kg.name = 'band key ' + i; kg.position.set(cx - (KN - 1) / 2 * (kw + 0.006) + i * (kw + 0.006), y0 + 0.042, zf); g.add(kg);
    const kb = mesh(new THREE.BoxGeometry(kw, 0.024, 0.02), ivory); kb.position.z = 0.01; kb.name = 'band key'; kb.userData.control = 'key:' + i; kg.add(kb);
    keys.push(kg);
  }
  // tył: płyta pilśniowa z otworami (ciemne krążki — przez nie widać żarzenie lamp)
  const bp = mesh(new THREE.PlaneGeometry(W - 0.04, H - 0.06), back); bp.rotation.y = Math.PI; bp.position.set(0, y0 + (H - 0.06) / 2 + 0.02, -zf - 0.001); bp.name = 'back panel'; g.add(bp);
  const glowM = new THREE.MeshStandardMaterial({ color: 0x140a04, emissive: 0xff7a20, emissiveIntensity: 0, roughness: 0.9 }); glowM.name = 'tube glow';
  for (let i = 0; i < 18; i++) { const h = mesh(new THREE.CircleGeometry(0.008, 16), glowM); h.rotation.y = Math.PI; h.position.set(-0.16 + (i % 9) * 0.04, y0 + 0.16 + Math.floor(i / 9) * 0.05, -zf - 0.002); h.name = 'back vent'; g.add(h); }

  // ---------- stan i sterowanie ----------
  let B = bands.slice(0, KN);
  const state = { on: false, volume: 0.5, band: 1, dial: 0.5 };
  let level = 0, shown = 0, eyeGap = -1;
  const redraw = () => { if (cv) { drawScale(cv.getContext('2d'), B, cv.width, cv.height); scaleTex.needsUpdate = true; } };
  function apply() {
    pointer.position.x = dx - dw / 2 + dw * (0.1 + 0.85 * state.dial) * 0.98;
    kVol.rotation.z = -(state.on ? state.volume : -0.06) * 4.6; kTune.rotation.z = -state.dial * 5.5;
    keys.forEach((k, i) => { k.position.z = zf - (i === state.band ? 0.006 : 0); });
    scaleM.emissiveIntensity = state.on ? 0.55 : 0; eyeM.emissiveIntensity = state.on ? 1.6 : 0; glowM.emissiveIntensity = state.on ? 1.2 : 0;
  }
  const changed = () => { apply(); if (g.userData.onChange) g.userData.onChange({ ...state }); };
  const set = (p) => {
    if (typeof p.on === 'boolean') state.on = p.on;
    if (Number.isFinite(p.volume)) state.volume = Math.min(1, Math.max(0, p.volume));
    if (Number.isInteger(p.band) && p.band >= 0 && p.band < KN) state.band = p.band;
    if (Number.isFinite(p.dial)) state.dial = Math.min(1, Math.max(0, p.dial));
    apply();
  };
  // pozycja skali → najbliższa nazwa zakresu (i jak daleko od niej, w jednostkach skali)
  const item = (band = state.band, dial = state.dial) => {
    const its = (B[band] && B[band].items) || [], m = its.length; if (!m) return null;
    let best = 0, bd = Infinity; for (let k = 0; k < m; k++) { const d = Math.abs(itemPos(k, m) - dial); if (d < bd) { bd = d; best = k; } }
    return { index: best, name: its[best], off: bd };
  };
  const api = {
    press(c) {
      if (c === 'volume') { state.on = !state.on; changed(); }   // klik gałki głośności — wyłącznik
      else if (c && c.startsWith('key:')) { const i = +c.slice(4); if (i >= 0 && i < KN) { state.band = i; if (!state.on) state.on = true; changed(); } }
    },
    release() {},
    drag(c, dy, dx2 = 0) {
      const d = -(dy || 0) * 0.004 + (dx2 || 0) * 0.004;
      if (c === 'volume') { state.volume = Math.min(1, Math.max(0, state.volume + d)); changed(); }
      if (c === 'tuning') { state.dial = Math.min(1, Math.max(0, state.dial + d * 0.5)); changed(); }
    },
    tick() {},
  };
  g.userData = {
    api, get state() { return { ...state }; }, set, item, onChange: null,
    setBands(b) { B = (b || []).slice(0, KN); redraw(); },
    setLevel(l) { level = Math.min(1, Math.max(0, l || 0)); },
    tick(dt) {   // magiczne oko: wachlarz zamyka się z poziomem sygnału (wygładzone)
      shown += (level - shown) * Math.min(1, (dt || 0.016) * 12);
      const gap = state.on ? Math.max(0.12, 1.6 * (1 - shown)) : 1.6;
      if (Math.abs(gap - eyeGap) > 0.02) { eyeGap = gap; eye.geometry.dispose(); eye.geometry = new THREE.CircleGeometry(eyeR * 0.92, 32, Math.PI / 2 + gap / 2, Math.PI * 2 - gap); }
    },
    mass: 8.5, W, H: H + FOOT, D,
    ports: { mains: port(EN ? 'Mains 230 V, 45 W' : 'Sieć 230 V, 45 W', DOMAIN.el, EN ? 'cable' : 'przewód'), out: port(EN ? 'Loudspeaker (sound)' : 'Głośnik (dźwięk)', DOMAIN.sig, EN ? 'sound' : 'dźwięk') },
  };
  redraw(); apply(); g.userData.tick(1);
  metricUV(g);   // UV w metrach dla drewna i materiału (MatKit)
  return g;
}
