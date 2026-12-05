// AccelKit — urządzenia linii wiązki:
//  - rfCavity — zbiornik akceleratora liniowego z dryfującymi rurami (DTL): stalowy walec pokryty miedzią, płyty czołowe
//    na wieńcu śrub, falowód w.cz. z góry (aluminium, kołnierze), strojniki z napędami, króćce próżni, siodła;
//  - ionSource — źródło jonów na platformie wysokiego napięcia: szafa, kolumna izolatorów z pierścieniami ekranującymi,
//    butla gazu;
//  - gateValve — zawór zasuwowy z siłownikiem pneumatycznym i wskaźnikiem położenia;
//  - ionPump — pompa jonowa (magnesy, kabel wysokiego napięcia); turboPump — pompa turbomolekularna z żebrami
//    i sterownikiem; gauge — głowica próżniomierza;
//  - targetChamber — komora tarczy: walec z wieloma króćcami CF40, dwa okna, pokrywa z uchem, uchwyt tarczy (przepust
//    obrotowy z kołem tarcz);
//  - detector — detektor germanowy HPGe w osłonie: dewar z ciekłym azotem, zimny palec, przedwzmacniacz, kable;
//  - faradayCup — puszka Faradaya (pomiar prądu wiązki) z siłownikiem.
// Oś wiązki x w y = 0; każde urządzenie od x = −L/2 do L/2 (czoła z kołnierzami tam, gdzie łączy się z rurą).
import * as THREE from '../../../vendor/three/three.module.js';
import { materials, led } from './materials.js';
import { TAU, mesh, box, latheX, cylX, cylY, cylZ, merge, at, tubeAlong } from './geo.js';
import { flangeGeometry, boltRing, cf, port } from './parts.js';

// wieniec śrub na płycie (oś x): n śrub o średnicy d na promieniu R, łby po stronie +x (side = 1) albo −x
function boltCircle(n, R, d, x, side = 1) {
  const s = d * 1.6, k = d * 0.68, list = [];
  const hex = new THREE.CylinderGeometry(s / Math.sqrt(3), s / Math.sqrt(3), k, 6).rotateZ(-Math.PI / 2), wsh = cylX(d * 1.05, d * 0.2, 16);
  for (let i = 0; i < n; i++) { const a = (i + 0.5) * TAU / n, y = Math.cos(a) * R, z = Math.sin(a) * R; list.push([wsh, at(x + side * d * 0.1, y, z)], [hex, at(x + side * (d * 0.2 + k / 2), y, z, a, 0, 0)]); }
  return merge(list);
}

export function rfCavity({ L = 1.6, R = 0.3, name } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = name || 'RF cavity (drift-tube linac tank)';
  const tankL = L - 0.12;
  g.add(mesh(cylX(R, tankL, 64), M.copperRF));
  // pierścienie wzmacniające i płyty czołowe z wieńcem śrub
  const rings = []; for (let i = 1; i < 4; i++) rings.push([latheX([[R, -0.02], [R + 0.018, -0.014], [R + 0.018, 0.014], [R, 0.02]], 64), at(-tankL / 2 + tankL * i / 4, 0, 0)]);
  g.add(mesh(merge(rings), M.stainless));
  for (const e of [-1, 1]) {
    const plate = mesh(latheX([[0.05, 0], [R + 0.04, 0], [R + 0.04, 0.035], [0.05, 0.035]], 64), M.stainless); plate.position.x = e > 0 ? tankL / 2 : -tankL / 2 - 0.035; g.add(plate);
    g.add(mesh(boltCircle(24, R + 0.02, 0.012, e > 0 ? tankL / 2 + 0.035 : -tankL / 2 - 0.035, e), M.bolt));
    const neck = mesh(cylX(cf(63).pipe / 2, 0.06, 24), M.stainless); neck.position.x = e * (tankL / 2 + 0.035 + 0.03 - 0.005); g.add(neck);
  }
  // falowód w.cz. (prostokątny, aluminiowy) z góry, z kołnierzem i śrubami, zakręt pod sufit
  const wg = new THREE.Group(); g.add(wg);
  const ww = 0.25, wh = 0.12;
  const w1 = mesh(box(ww, 0.5, wh, 0.004), M.alu); w1.position.set(0, R + 0.25, 0); wg.add(w1);
  const fl = mesh(box(ww + 0.06, 0.02, wh + 0.06, 0.003), M.alu); fl.position.set(0, R + 0.04, 0); wg.add(fl);
  const fl2 = fl.clone(); fl2.position.y = R + 0.5; wg.add(fl2);
  const w2 = mesh(box(ww, 0.5, wh, 0.004), M.alu); w2.position.set(0, R + 0.76, 0); wg.add(w2);
  const fb = []; for (const y of [R + 0.04, R + 0.5]) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, x = Math.cos(a) * (ww / 2 + 0.018), z = Math.sin(a) * (wh / 2 + 0.018); fb.push([cylY(0.006, 0.03, 6), at(x, y, z)]); }
  wg.add(mesh(merge(fb), M.bolt));
  // strojniki: walce z silnikami po bokach
  for (const [x, s] of [[-tankL * 0.3, 1], [tankL * 0.3, -1]]) {
    const t = mesh(cylZ(0.05, 0.16, 24), M.stainless); t.position.set(x, 0, s * (R + 0.08)); g.add(t);
    const mot = mesh(box(0.1, 0.1, 0.14, 0.01), M.black); mot.position.set(x, 0, s * (R + 0.23)); g.add(mot);
    const fl3 = mesh(cylZ(0.075, 0.018, 32), M.stainless); fl3.position.set(x, 0, s * (R + 0.01)); g.add(fl3);
  }
  // pompa jonowa pod zbiornikiem
  const p = ionPump(); p.position.set(0, -R - 0.32, 0); g.add(p);
  const pn = mesh(cylY(0.035, 0.2, 24), M.stainless); pn.position.set(0, -R - 0.1, 0); g.add(pn);
  // siodła
  for (const x of [-tankL * 0.35, tankL * 0.35]) { const s = mesh(box(0.14, 0.12, R * 1.5, 0.006), M.stand); s.position.set(x, -R - 0.02, 0); g.add(s); }
  g.userData = { kind: 'rf', L, bottom: -R - 0.08 };
  return g;
}

export function ionSource({ name } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = name || 'Ion source on a high-voltage platform';
  // szafa platformy (tył), okienko z diodami
  const cab = mesh(box(0.7, 1.5, 0.7, 0.02), M.grey); cab.position.set(-0.65, -0.45, 0); g.add(cab);
  const door = mesh(box(0.012, 1.3, 0.6, 0.004), M.grey); door.position.set(-0.29, -0.45, 0); g.add(door);
  const ledRow = []; for (let i = 0; i < 5; i++) ledRow.push([new THREE.SphereGeometry(0.008, 8, 6), at(-0.282, 0.05, -0.12 + i * 0.06)]);
  g.add(mesh(merge(ledRow), led(0x33ff66), false));
  const handle = mesh(box(0.02, 0.2, 0.02, 0.005), M.bolt); handle.position.set(-0.275, -0.4, 0.22); g.add(handle);
  // głowica źródła (komora plazmy) i kolumna izolatorów z pierścieniami ekranującymi
  const head = mesh(cylX(0.11, 0.22, 40), M.stainless); head.position.set(-0.18, 0, 0); g.add(head);
  const fl = mesh(flangeGeometry(160), M.stainless); fl.position.set(-0.07, 0, 0); fl.rotation.y = Math.PI; g.add(fl);
  const ins = []; for (let i = 0; i < 9; i++) ins.push([latheX([[0.06, 0], [0.085, 0.006], [0.085, 0.018], [0.06, 0.024]], 32), at(-0.06 + i * 0.026, 0, 0)]);
  g.add(mesh(merge(ins), M.ceramic));
  const corona = []; for (const x of [-0.07, 0.17]) corona.push([new THREE.TorusGeometry(0.15, 0.025, 16, 48).rotateY(Math.PI / 2), at(x, 0, 0)]);
  g.add(mesh(merge(corona), M.alu));
  const out = mesh(flangeGeometry(63), M.stainless); out.position.set(0.18, 0, 0); g.add(out);
  // butla z gazem (hel) na wsporniku i przewód
  const bottle = mesh(latheX([[0, 0], [0.07, 0.01], [0.075, 0.08], [0.075, 0.6], [0.05, 0.68], [0.02, 0.72], [0.02, 0.76], [0, 0.76]], 32).rotateZ(Math.PI / 2), M.warn); bottle.position.set(-0.65, -1.15, 0.5); g.add(bottle);
  const valve = mesh(cylY(0.02, 0.05, 12), M.bolt); valve.position.set(-0.65, -0.37, 0.5); g.add(valve);
  g.add(mesh(tubeAlong([[-0.65, -0.35, 0.5], [-0.65, -0.2, 0.5], [-0.3, -0.2, 0.3], [-0.2, 0, 0.12]], 0.004, 0.05, 8), M.stainlessDull));
  g.userData = { kind: 'source', L: 0.4, bottom: -1.2 };
  return g;
}

export function gateValve({ dn = 63, name } = {}) {
  const M = materials(), g = new THREE.Group(), c = cf(dn); g.name = name || `Gate valve ${c.name}`;
  const L = 0.08, body = mesh(box(L, c.od + 0.06, c.od + 0.02, 0.008), M.stainlessDull); body.position.y = 0.03; g.add(body);
  for (const e of [-1, 1]) { const f = mesh(flangeGeometry(dn), M.stainless); f.position.x = e * L / 2; f.rotation.y = e < 0 ? Math.PI : 0; f.scale.x = 0.4; g.add(f); }
  const bonnet = mesh(box(0.06, 0.16, c.od * 0.6, 0.006), M.stainlessDull); bonnet.position.y = c.od / 2 + 0.14; g.add(bonnet);
  const cyl = mesh(cylY(0.035, 0.14, 24), M.alu); cyl.position.y = c.od / 2 + 0.29; g.add(cyl);
  const cap = mesh(cylY(0.038, 0.02, 24), M.black); cap.position.y = c.od / 2 + 0.37; g.add(cap);
  const ind = mesh(box(0.02, 0.025, 0.04, 0.004), M.warn); ind.position.set(0.035, c.od / 2 + 0.25, 0); g.add(ind);
  const air = []; for (const y of [0.24, 0.34]) air.push([cylZ(0.006, 0.03, 8), at(0, c.od / 2 + y, 0.045)]);
  g.add(mesh(merge(air), M.bolt));
  g.add(mesh(tubeAlong([[0, c.od / 2 + 0.24, 0.06], [0, c.od / 2 + 0.24, 0.12], [0, c.od / 2 + 0.55, 0.15]], 0.004, 0.04, 8), M.hoseBlue));
  g.userData = { kind: 'valve', L, dn };
  return g;
}

export function ionPump({ name } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = name || 'Ion pump';
  g.add(mesh(box(0.22, 0.2, 0.16, 0.012), M.stainlessDull));
  for (const s of [-1, 1]) { const mag = mesh(box(0.2, 0.18, 0.03, 0.006), M.black); mag.position.z = s * 0.095; g.add(mag); }
  const hv = mesh(cylX(0.018, 0.05, 16), M.black); hv.position.set(0.13, -0.04, 0); g.add(hv);
  g.add(mesh(tubeAlong([[0.155, -0.04, 0], [0.22, -0.04, 0], [0.26, -0.12, 0.05], [0.3, -0.3, 0.1]], 0.007, 0.05, 8), M.cableRed));
  const fl = mesh(flangeGeometry(63), M.stainless); fl.rotation.z = -Math.PI / 2; fl.position.y = 0.1; g.add(fl);
  return g;
}

export function turboPump({ name } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = name || 'Turbomolecular pump';
  g.add(mesh(cylY(0.07, 0.2, 40), M.alu));
  const fins = []; for (let i = 0; i < 6; i++) fins.push([latheX([[0.07, 0], [0.078, 0.004], [0.078, 0.008], [0.07, 0.012]], 40).rotateZ(Math.PI / 2), at(0, -0.08 + i * 0.03, 0)]);
  g.add(mesh(merge(fins), M.alu));
  const top = mesh(flangeGeometry(100), M.stainless); top.rotation.z = -Math.PI / 2; top.position.y = 0.12; g.add(top);
  const base = mesh(cylY(0.065, 0.04, 40), M.black); base.position.y = -0.12; g.add(base);
  const ctrl = mesh(box(0.12, 0.08, 0.1, 0.008), M.grey); ctrl.position.set(0, -0.08, 0.12); g.add(ctrl);
  const l = mesh(new THREE.SphereGeometry(0.006, 8, 6), led(0x33ff66), false); l.position.set(0.03, -0.06, 0.171); g.add(l);
  return g;
}

export function gauge({ name } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = name || 'Vacuum gauge';
  g.add(mesh(cylY(0.022, 0.07, 24), M.stainless));
  const head = mesh(box(0.06, 0.09, 0.05, 0.008), M.black); head.position.y = 0.08; g.add(head);
  const disp = mesh(new THREE.PlaneGeometry(0.036, 0.016), led(0xff5522), false); disp.position.set(0, 0.095, 0.0255); g.add(disp);
  g.add(mesh(tubeAlong([[0, 0.125, 0], [0, 0.2, 0], [0.08, 0.26, 0.04]], 0.004, 0.04, 8), M.cable));
  return g;
}

export function targetChamber({ R = 0.22, H = 0.42, name } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = name || 'Target chamber';
  g.add(mesh(cylY(R, H, 64), M.stainless));
  const lidY = H / 2;
  const lid = mesh(latheX([[0, 0], [R + 0.03, 0], [R + 0.03, 0.03], [0.06, 0.04], [0, 0.04]], 64).rotateZ(Math.PI / 2), M.stainless); lid.position.y = lidY; g.add(lid);
  const lb = []; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; lb.push([cylY(0.008, 0.02, 6), at(Math.cos(a) * (R + 0.015), lidY + 0.04, Math.sin(a) * (R + 0.015))]); }
  g.add(mesh(merge(lb), M.bolt));
  const eye = mesh(new THREE.TorusGeometry(0.035, 0.01, 10, 24), M.bolt); eye.position.y = lidY + 0.09; g.add(eye);
  const bot = mesh(cylY(R + 0.03, 0.03, 64), M.stainless); bot.position.y = -H / 2 - 0.015; g.add(bot);
  // wejście i wyjście wiązki (CF63 na osi x) oraz króćce boczne CF40 pod różnymi kątami
  for (const e of [-1, 1]) { const n = mesh(cylX(cf(63).pipe / 2, 0.12, 24), M.stainless); n.position.x = e * (R + 0.04); g.add(n); const f = mesh(flangeGeometry(63), M.stainless); f.position.x = e * (R + 0.1); f.rotation.y = e < 0 ? Math.PI : 0; g.add(f); }
  for (const a of [Math.PI / 4, -Math.PI / 4, (3 * Math.PI) / 4]) { const p = port({ dn: 40, len: 0.14, dir: [Math.cos(a), 0, Math.sin(a)], from: R - 0.01 }); p.rotation.set(0, 0, 0); p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), 0, Math.sin(a))); g.add(p); }
  // okna (szkło w kołnierzu) — z przodu i od góry pod kątem; za szkłem świecąca tarcza „widoku do środka” (błysk)
  const windows = [];
  for (const [a, y] of [[Math.PI / 2, 0.05], [-Math.PI / 2, -0.02]]) {
    const d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), w = new THREE.Group(); w.position.copy(d.clone().multiplyScalar(R + 0.02)).setY(y); w.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d); g.add(w);
    w.add(mesh(cylX(0.06, 0.04, 32), M.stainless));
    const f = mesh(flangeGeometry(100), M.stainless); f.position.x = 0.06; w.add(f);
    const gl = mesh(cylX(0.045, 0.006, 32), M.glass, false); gl.position.x = 0.062; w.add(gl);
    const br = boltRing(100); br.position.x = 0.06; w.add(br);
    const view = new THREE.Mesh(new THREE.CircleGeometry(0.044, 32).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0a0c10, map: glowTex() }));
    view.position.x = 0.058; view.name = 'window view'; w.add(view);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: FLASH_COL, map: glowTex(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    halo.position.x = 0.075; halo.name = 'window glow'; halo.userData.noCollide = true; w.add(halo);
    windows.push({ view, halo });
  }
  // przepust obrotowy z kołem tarcz (widać przez okno) i silnik krokowy
  const wheel = new THREE.Group(); wheel.name = 'target wheel'; g.add(wheel);
  wheel.add(mesh(cylZ(0.12, 0.004, 48), M.alu));
  const frames = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; frames.push([new THREE.TorusGeometry(0.022, 0.004, 6, 20), at(Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0.003)]); }
  wheel.add(mesh(merge(frames), M.bolt));
  wheel.position.set(0, 0.0, 0); wheel.rotation.y = Math.PI / 2;
  const shaft = mesh(cylY(0.01, 0.2, 12), M.bolt); shaft.position.y = lidY - 0.05; g.add(shaft);
  const motor = mesh(box(0.08, 0.1, 0.08, 0.008), M.black); motor.position.y = lidY + 0.15; g.add(motor);
  g.add(mesh(tubeAlong([[0.04, lidY + 0.16, 0], [0.12, lidY + 0.16, 0], [0.2, lidY + 0.3, 0.1]], 0.004, 0.04, 8), M.cable));
  const tp = turboPump(); tp.position.set(0, -H / 2 - 0.16, 0); tp.rotation.z = Math.PI; g.add(tp);
  // błysk w komorze (strzał wiązki w tarczę): rozżarzony punkt tarczy, kula poświaty widoczna przez okna, iskry rozbiegające
  // się od tarczy i światło, które wychodzi przez okna na salę; flash(siła 0…1, czas s) — rozbłysk i gasnąca poświata,
  // beam(on) — słaba poświata, gdy wiązka trafia w tarczę; update(dt) w klatce
  const fx = flashFx(R, H, windows); g.add(fx.group);
  g.userData = { kind: 'target', L: 2 * (R + 0.1), wheel, bottom: -H / 2 - 0.3, flash: fx.flash, beam: fx.beam, updateFx: fx.update };
  return g;
}

const FLASH_COL = new THREE.Color(0.75, 0.85, 1.0);
let GLOW_TEX = null;   // plamka: jasny środek, miękki brzeg (okno komory i poświata przed nim)
function glowTex() {
  if (GLOW_TEX || typeof document === 'undefined') return GLOW_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, '#d8e4ff'); g.addColorStop(0.6, 'rgba(120,150,220,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); GLOW_TEX = new THREE.CanvasTexture(c); GLOW_TEX.colorSpace = THREE.SRGBColorSpace; return GLOW_TEX;
}
function flashFx(R, H, windows = []) {
  const dark = new THREE.Color(0x0a0c10), wc = new THREE.Color();
  const group = new THREE.Group(); group.name = 'flash';
  const add = new THREE.MeshBasicMaterial({ color: FLASH_COL, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 12), add.clone()); core.name = 'beam spot'; group.add(core);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(R * 0.85, 24, 16), add.clone()); halo.name = 'glow'; halo.material.side = THREE.BackSide; group.add(halo);
  const N = 60, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pm = new THREE.PointsMaterial({ color: 0xcfe2ff, size: 0.012, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const sparks = new THREE.Points(pg, pm); sparks.frustumCulled = false; sparks.name = 'sparks'; group.add(sparks);
  const light = new THREE.PointLight(FLASH_COL, 0, 6, 2); light.name = 'flash light'; group.add(light);
  for (const o of [core, halo, sparks]) o.userData.noCollide = true;
  let e = 0, decay = 1, beamOn = false, t = 0;
  const spawn = (n) => { for (let i = 0, k = 0; i < N && k < n; i++) { if (life[i] > 0) continue; k++; life[i] = 0.25 + Math.random() * 0.5; pos.set([0, 0, 0], i * 3);
    const u = Math.random() * 2 - 1, f = Math.random() * Math.PI * 2, s = 0.4 + Math.random() * 0.9, q = Math.sqrt(1 - u * u); vel.set([Math.cos(f) * q * s, u * s, Math.sin(f) * q * s], i * 3); } };
  return {
    group,
    flash(strength = 1, dur = 2.5) { strength = Number.isFinite(strength) ? Math.max(0, Math.min(1, strength)) : 1; e = Math.max(e, 0.35 + 0.65 * strength); decay = Number.isFinite(dur) && dur > 0.1 ? Math.min(10, dur) : 2.5; spawn(Math.round(20 + 40 * strength)); },
    beam(on) { beamOn = !!on; },
    update(dt) {
      t += dt; const glow = beamOn ? 0.12 + 0.04 * Math.sin(t * 40) : 0;
      e = Math.max(0, e - e * dt * (3 / decay) - dt * 0.02);
      const v = Math.max(e, glow), flick = 0.85 + 0.15 * Math.sin(t * 73) * Math.sin(t * 31);
      core.material.opacity = Math.min(1, v * 2) * flick; core.scale.setScalar(1 + v * 3);
      halo.material.opacity = v * 0.35 * flick; light.intensity = v * 25 * flick;
      wc.copy(dark).lerp(FLASH_COL, Math.min(1, v * 1.4) * flick).multiplyScalar(1 + v * 2); for (const w of windows) { w.view.material.color.copy(wc); w.halo.material.opacity = Math.min(1, v * 0.9) * flick; }   // okna świecą błyskiem, poświata przed nimi
      let alive = 0;
      for (let i = 0; i < N; i++) { if (life[i] <= 0) continue; life[i] -= dt; alive++;
        for (let c = 0; c < 3; c++) { pos[i * 3 + c] += vel[i * 3 + c] * dt; vel[i * 3 + c] *= 1 - dt * 1.5; }
        if (Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]) > R * 0.95) life[i] = 0;
        if (life[i] <= 0) pos.set([0, 0, 0], i * 3); }
      if (beamOn && Math.random() < dt * 6) spawn(1);
      pg.attributes.position.needsUpdate = true; pm.opacity = alive ? 0.9 : 0;
    },
  };
}

// detektor germanowy: kriostat z dewarem (obok komory, oś detektora wzdłuż dir od punktu tarczy)
export function detector({ name } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = name || 'HPGe detector with LN₂ dewar';
  const cap = mesh(cylX(0.04, 0.22, 32), M.alu); cap.position.x = 0.11; g.add(cap);
  const endcap = mesh(latheX([[0, 0], [0.038, 0], [0.04, 0.004]], 32), M.black); g.add(endcap);
  const pre = mesh(box(0.1, 0.06, 0.08, 0.006), M.black); pre.position.set(0.18, 0.06, 0); g.add(pre);
  const dewar = mesh(latheX([[0, 0], [0.13, 0.01], [0.15, 0.06], [0.15, 0.4], [0.13, 0.44], [0.05, 0.46], [0.04, 0.5], [0, 0.5]], 40).rotateZ(Math.PI / 2), M.stainless); dewar.position.set(0.32, -0.3, 0); g.add(dewar);
  const neck = mesh(cylY(0.022, 0.14, 16), M.alu); neck.position.set(0.32, 0.17, 0); g.add(neck);
  g.add(mesh(tubeAlong([[0.22, 0.06, 0], [0.4, 0.08, 0.05], [0.45, 0.2, 0.2], [0.5, 0.7, 0.3]], 0.005, 0.06, 8), M.cable));
  const frost = mesh(cylY(0.028, 0.02, 16), M.ceramic); frost.position.set(0.32, 0.25, 0); g.add(frost);
  const cart = mesh(box(0.42, 0.04, 0.36, 0.006), M.stand); cart.position.set(0.32, -0.32, 0); g.add(cart);
  return g;
}

export function faradayCup({ name } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = name || 'Faraday cup';
  g.add(mesh(cylX(cf(63).pipe / 2, 0.12, 24), M.stainless));
  const cross = mesh(cylY(0.035, 0.22, 24), M.stainless); cross.position.y = 0.1; g.add(cross);
  const fl = mesh(flangeGeometry(40), M.stainless); fl.rotation.z = Math.PI / 2; fl.position.y = 0.21; g.add(fl);
  const act = mesh(cylY(0.03, 0.2, 24), M.alu); act.position.y = 0.33; g.add(act);
  const bnc = mesh(cylX(0.008, 0.03, 12), M.bolt); bnc.position.set(0.04, 0.4, 0); g.add(bnc);
  g.add(mesh(tubeAlong([[0.055, 0.4, 0], [0.12, 0.4, 0], [0.18, 0.55, 0.05]], 0.003, 0.03, 8), M.cable));
  g.userData = { kind: 'faraday', L: 0.12 };
  return g;
}
