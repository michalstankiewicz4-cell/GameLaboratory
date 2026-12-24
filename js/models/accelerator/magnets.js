// AccelKit — magnesy linii wiązki: kwadrupol (ogniskuje wiązkę; cztery bieguny o profilu hiperbolicznym, cewki z miedzi
// chłodzonej wodą wychodzące poza jarzmo, szyny prądowe, przyłącza wody), dipol typu H (zakrzywia tor; dwie cewki
// siodłowe nad i pod szczeliną, komora próżniowa w szczelinie), korektor (mała ramka z czterema cewkami).
// Jarzma z blach ściągniętych śrubami. Oś wiązki x, środek w (0, 0, 0), długość wzdłuż x.
import * as THREE from '../../../vendor/three/three.module.js';
import { materials } from './materials.js';
import { TAU, mesh, box, cylX, cylY, coilGeometry, merge, at, tubeAlong } from './geo.js';

// geometria cewki w bazie (oś wiązki x, styczna v, kierunek promieniowy −u — baza prawoskrętna, inaczej cewka wychodzi na
// lewą stronę): obrys w płaszczyźnie (x, v), grubość wzdłuż u
function coilAt(a, b, r, w, t, u, v, r0) {
  const g = coilGeometry(a, b, r, w, t);
  const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), v, u.clone().negate()).setPosition(u.clone().multiplyScalar(r0));
  return g.applyMatrix4(m);
}
// końcówki cewki: dwie szyny miedziane i przyłącza wody z wężykami (do góry)
function leads(group, M, x0, pos, up = new THREE.Vector3(0, 1, 0)) {
  const bus = []; const hose = [];
  for (const s of [-1, 1]) {
    const p = pos.clone().add(new THREE.Vector3(x0, 0, s * 0.025));
    bus.push([new THREE.BoxGeometry(0.012, 0.09, 0.03), at(p.x, p.y + 0.045, p.z)]);
    const top = p.clone().add(new THREE.Vector3(0, 0.09, 0));
    hose.push(tubeAlong([top, top.clone().add(new THREE.Vector3(0, 0.06, 0)), top.clone().add(new THREE.Vector3(-Math.sign(x0) * 0.05, 0.14, 0))], 0.006, 0.04, 10));
  }
  group.add(mesh(merge(bus), M.copper));
  const h = mesh(merge(hose.map((g) => [g, new THREE.Matrix4()])), M.hoseBlue); h.name = 'cooling hoses'; group.add(h);
}

// kwadrupol: długość jarzma L, promień apertury r, rozmiar jarzma S
export function quadrupole({ L = 0.3, r = 0.045, S = 0.48, name } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = name || 'Quadrupole magnet';
  // jarzmo: ośmiokąt z otworem; z blach — żłobki (cienkie ciemne pasy) co 4 cm
  const sh = new THREE.Shape(), c = S / 2, k = S * 0.18;
  [[c - k, -c], [c, -c + k], [c, c - k], [c - k, c], [-c + k, c], [-c, c - k], [-c, -c + k], [-c + k, -c]].forEach(([y, z], i) => (i ? sh.lineTo(y, z) : sh.moveTo(y, z)));
  const hole = new THREE.Path(); hole.absarc(0, 0, S * 0.36, 0, TAU, true); sh.holes.push(hole);
  const yokeG = new THREE.ExtrudeGeometry(sh, { depth: L - 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 48 });
  yokeG.translate(0, 0, -(L - 0.008) / 2).rotateY(Math.PI / 2);   // wyciągnięcie z → x
  const yoke = mesh(yokeG, M.yokeQ); yoke.name = 'yoke'; g.add(yoke);
  // bieguny: profil hiperboliczny przybliżony klinem z zaokrągloną końcówką, cztery pod kątem 45°
  const poles = [], coils = [];
  const pw = r * 1.5, poleLen = S * 0.36 - r;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, u = new THREE.Vector3(0, Math.cos(a), Math.sin(a)), v = new THREE.Vector3(0, -Math.sin(a), Math.cos(a));
    const ps = new THREE.Shape(); ps.moveTo(-pw / 2, 0); ps.lineTo(pw / 2, 0); ps.lineTo(pw * 0.42, poleLen * 0.75); ps.quadraticCurveTo(0, poleLen * 1.04, -pw * 0.42, poleLen * 0.75); ps.lineTo(-pw / 2, 0);
    const pg = new THREE.ExtrudeGeometry(ps, { depth: L, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -L / 2);
    // obrys: x kształtu → v, y kształtu → −u (końcówka do środka), z → x
    pg.applyMatrix4(new THREE.Matrix4().makeBasis(v, u.clone().negate(), new THREE.Vector3(1, 0, 0)).setPosition(u.clone().multiplyScalar(S * 0.36)));
    poles.push([pg, new THREE.Matrix4()]);
    coils.push([coilAt(L + 0.07, pw + 0.004, 0.02, 0.034, poleLen * 0.5, u, v, r + poleLen * 0.62), new THREE.Matrix4()]);
  }
  g.add(mesh(merge(poles), M.laminations));
  const cm = mesh(merge(coils), M.copper); cm.name = 'coils'; g.add(cm);
  // płyty czołowe (cieńsze, ciemniejsze) i śruby ściągające
  const tie = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8, R = S * 0.44; tie.push([cylX(0.007, L + 0.03, 8), at(0, Math.cos(a) * R, Math.sin(a) * R)], [cylX(0.011, 0.008, 6), at(L / 2 + 0.017, Math.cos(a) * R, Math.sin(a) * R)], [cylX(0.011, 0.008, 6), at(-L / 2 - 0.017, Math.cos(a) * R, Math.sin(a) * R)]); }
  g.add(mesh(merge(tie), M.bolt));
  leads(g, M, L / 2 + 0.06, new THREE.Vector3(0, Math.SQRT1_2, Math.SQRT1_2).multiplyScalar(r + poleLen * 0.9));
  // stopy na podstawie
  const foot = mesh(box(L * 0.8, 0.04, S * 0.9, 0.004), M.yokeQ); foot.position.y = -S / 2 - 0.02; g.add(foot);
  g.userData = { kind: 'quadrupole', L, aperture: r, bottom: -S / 2 - 0.04 };
  return g;
}

// dipol typu H: jarzmo z otworem na szczelinę i cewki; kąt zakrzywienia toru angle (komora — łuk), szczelina gap
export function dipole({ L = 0.9, gap = 0.06, W = 0.75, H = 0.62, angle = 0, name } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = name || 'Dipole magnet';
  const yoke = new THREE.Group(); g.add(yoke);
  const t = 0.14, coilW = 0.09, coilH = 0.12;
  const pl = (w, h, d, x, y, z) => { const m = mesh(box(w, h, d, 0.006), M.yokeD); m.position.set(x, y, z); yoke.add(m); };
  pl(L, t, W, 0, H / 2 - t / 2, 0); pl(L, t, W, 0, -H / 2 + t / 2, 0);   // górne i dolne jarzmo
  pl(L, H - 2 * t, t, 0, 0, W / 2 - t / 2); pl(L, H - 2 * t, t, 0, 0, -W / 2 + t / 2);   // słupy boczne
  const poleH = (H - 2 * t - gap) / 2, poleW = W - 2 * t - 2 * coilW - 0.03;
  const poles = [[box(L, poleH, poleW, 0.003), at(0, gap / 2 + poleH / 2, 0)], [box(L, poleH, poleW, 0.003), at(0, -gap / 2 - poleH / 2, 0)]];
  g.add(mesh(merge(poles), M.laminations));
  // cewki: górna i dolna wokół biegunów (wystają poza jarzmo — widać łuki na czołach)
  const cg = []; for (const s of [-1, 1]) { const c = coilGeometry(L + 0.18, poleW + 0.006, 0.06, coilW, coilH).rotateX(Math.PI / 2); cg.push([c, at(0, s * (gap / 2 + coilH / 2 + 0.006), 0)]); }
  const coils = mesh(merge(cg), M.copper); coils.name = 'coils'; g.add(coils);
  const wrap = []; for (const s of [-1, 1]) for (const e of [-1, 1]) wrap.push([new THREE.BoxGeometry(0.02, coilH + 0.004, poleW * 0.8), at(e * (L / 2 + 0.115), s * (gap / 2 + coilH / 2 + 0.006), 0)]);
  g.add(mesh(merge(wrap), M.coilWrap));
  leads(g, M, L / 2 + 0.16, new THREE.Vector3(0, gap / 2 + coilH * 0.5, poleW * 0.25));
  // tabliczka z grotem pola i podstawa
  const base = mesh(box(L * 0.9, 0.05, W * 1.05, 0.006), M.black); base.position.y = -H / 2 - 0.025; g.add(base);
  const lift = []; for (const x of [-L / 3, L / 3]) lift.push([new THREE.TorusGeometry(0.03, 0.008, 8, 16), at(x, H / 2 + 0.03, 0)]);
  g.add(mesh(merge(lift), M.bolt));
  g.userData = { kind: 'dipole', L, gap, angle, bottom: -H / 2 - 0.05 };
  return g;
}

// korektor (steerer): mała ramka z czterema cewkami, poziomo i pionowo
export function steerer({ L = 0.1, S = 0.26, name } = {}) {
  const M = materials(), g = new THREE.Group(); g.name = name || 'Steering corrector';
  const sh = new THREE.Shape(); sh.moveTo(-S / 2, -S / 2); sh.lineTo(S / 2, -S / 2); sh.lineTo(S / 2, S / 2); sh.lineTo(-S / 2, S / 2); sh.lineTo(-S / 2, -S / 2);
  const h = new THREE.Path(); const q = S / 2 - 0.035; h.moveTo(-q, -q); h.lineTo(-q, q); h.lineTo(q, q); h.lineTo(q, -q); h.lineTo(-q, -q); sh.holes.push(h);
  const fg = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1 }).translate(0, 0, -L / 2).rotateY(Math.PI / 2);
  g.add(mesh(fg, M.yokeS));
  const cs = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, u = new THREE.Vector3(0, Math.cos(a), Math.sin(a)), v = new THREE.Vector3(0, -Math.sin(a), Math.cos(a)); cs.push([coilAt(L + 0.01, S * 0.45, 0.01, 0.018, 0.03, u, v, q - 0.03), new THREE.Matrix4()]); }
  g.add(mesh(merge(cs), M.copper));
  g.userData = { kind: 'steerer', L, bottom: -S / 2 };
  return g;
}
