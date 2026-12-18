// Laboratorium chemiczne — przekładanie metali pęsetą i pipetą, kawałki w naczyniach (krok i obraz).
// Część laboratorium (chemistry.js): kontekst C (context.js) — nazwy innych części rozpakowane na początku,
// a te, które powstają później albo się zmieniają, jako C.nazwa; swoje udostępnia przez share.
import * as THREE from '../../../vendor/three/three.module.js';
import { ENV } from '../../behaviors/land/chem/env.js';
import { gasVolume } from '../../behaviors/land/chem/chem.js';
import { METALS, radOf, piece, ALKALI, restorePiece, volOf, stepMetals } from '../../behaviors/land/chem/metals.js';
import { T, num } from '../building-materials/lang.js';
import { share } from './context.js';

export function createMetalTransfer(C) {
  const { PIP_REST, TOP, TWZ_REST, busy, ease, emit, falling, heldMat, heldPiece, pip, qLie, qWork, scene, status,
    steam, twz } = C;
  share(C, { lightBest: () => lightBest, metalBottomVol: () => metalBottomVol, metalLight: () => metalLight,
    metalsVis: () => metalsVis, moveMetal: () => moveMetal, stepVesselMetals: () => stepVesselMetals },
    { lightBest: (v) => { lightBest = v; } });

  /* ---------------- przekładanie metali ---------------- */
  const cap1 = (t) => t[0].toUpperCase() + t.slice(1);
  // src — słoik z półki albo naczynie z metalem; kawałki pęsetą (litowce odcina się nożem na płytce i osusza z oleju
  // bibułą — tu od razu kawałek o zadanej masie), ciekłą rtęć i stopiony gal — pipetą Pasteura
  function moveMetal(src, dst, sym, grams, done) {
    const D = METALS[sym]; if (!src || !dst || !D) return false;
    if (src.inCab) C.cabHold = 8;
    if (busy()) { status(T('Poczekaj, aż skończy się poprzednia czynność.', 'Wait until the previous action finishes.')); return false; }
    if (dst.reagent || dst.burette || dst.g.def.kind === 'funnel') { status(T('Metal przekłada się do zlewki, kolby albo probówki.', 'Metal goes into a beaker, a flask or a test tube.')); return false; }
    if (dst.stopper || dst.cond) { status(T('Najpierw zdejmij korek albo chłodnicę.', 'Take the stopper or the condenser off first.')); return false; }
    if (src.stopper || src.cond) { status(T('Naczynie, z którego bierzesz metal, jest zamknięte.', 'The vessel you take the metal from is closed.')); return false; }
    for (const o of [src, dst]) if (o.cover) C.setCover(o, false);
    let p = null, liquid;
    if (src.metalJar) {
      if (grams > src.stockG) { status(T('W słoiku nie ma już tyle metalu.', 'There is not that much metal left in the jar.')); return false; }
      p = piece(sym, grams / 1000, ENV.T); liquid = p.liq > 0.5;
      if (!liquid && radOf(p) * 1.3 > dst.g.rim.r * 0.85) { status(T(`Kawałek ${num(grams, 2)} g nie zmieści się w otworze naczynia.`, `A ${num(grams, 2)} g piece will not fit through the opening.`)); return false; }
    } else {
      const cand = (src.metals || []).filter((q) => q.sym === sym); if (!cand.length) { status(T('W tym naczyniu nie ma tego metalu.', 'This vessel has none of that metal.')); return false; }
      const q = cand.sort((a, b) => Math.abs(a.m * 1000 - grams) - Math.abs(b.m * 1000 - grams))[0];
      if (q.burn || q.gas > 1e-6) { status(T('Ten kawałek reaguje albo płonie — nie da się go bezpiecznie chwycić.', 'That piece is reacting or burning — it cannot be picked up safely.')); return false; }
      liquid = q.liq > 0.5;
      if (liquid && !ALKALI.includes(sym) && grams < q.m * 1000 - 1e-6) { p = restorePiece({ ...q, m: grams / 1000 }); q.m -= grams / 1000; }   // pipetą tylko część
      else { p = q; src.metals.splice(src.metals.indexOf(q), 1); }
      if (!liquid && radOf(p) * 1.3 > dst.g.rim.r * 0.85) { src.metals.push(p); status(T('Kawałek nie zmieści się w otworze naczynia.', 'The piece will not fit through the opening.')); return false; }
    }
    const tool = liquid ? pip : twz, rest = liquid ? PIP_REST : TWZ_REST, rad = radOf(p);
    const P = (v, dy) => v.pos.clone().add(new THREE.Vector3(0, v.g.rim.y + dy, 0));
    const dip = src.metalJar ? P(src, -src.g.rim.y + 0.012) : src.pos.clone().add(new THREE.Vector3(p.x || 0, src.g.y0 + Math.max(0.003, p.y > 0 ? p.y : rad), p.z || 0));
    const legs = [[rest.clone().setY(TOP + 0.1), 0.5, 'up'], [P(src, 0.08), 0.7, 'up'], [dip, 0.6, 'grab'], [P(src, 0.09), 0.6, 'hold'], [P(dst, 0.05), 0.9, 'hold'], [P(dst, 0.05), 0.35, 'drop'], [rest.clone().setY(TOP + 0.1), 0.8, 'up'], [rest, 0.4, 'lie']];
    let i = 0, t = 0, from = tool.position.clone(), fq = tool.quaternion.clone(), gave = false;
    const col = D.col.map((c, k) => c + ((D.tarnish ? D.tarnish[k] : c) - c) * (src.metalJar ? 0.15 : p.ox));
    heldMat.color.setRGB(...col);
    if (src.metalJar) src.stockG -= grams;
    C.toolAnim = (dt) => {
      const [to, dur, what] = legs[i]; t += dt; const f = Math.min(1, t / dur), e = ease(f);
      tool.position.lerpVectors(from, to, e); tool.quaternion.slerpQuaternions(fq, what === 'lie' ? qLie : qWork, Math.min(1, e * 2));
      if (tool === twz) twz.userData.open(what === 'grab' ? 0.9 - 0.75 * e : what === 'hold' ? 0.15 : what === 'drop' ? 0.15 + 0.7 * e : 0.3);
      else pip.userData.fill(what === 'grab' ? e * 0.03 : what === 'hold' ? 0.03 : what === 'drop' ? 0.03 * (1 - e) : 0, col);
      heldPiece.visible = tool === twz && (what === 'hold' || what === 'grab' && f > 0.8 || what === 'drop' && f < 0.3);
      if (heldPiece.visible) { const a = Math.cbrt(volOf(p)); heldPiece.scale.set(a, a * 0.85, a); heldPiece.position.copy(tool.position).add(new THREE.Vector3(0, a * 0.3, 0)); }
      if (what === 'drop' && f > 0.3 && !gave) {
        gave = true; const tip = tool.position.clone(), floorY = dst.surfW ?? dst.pos.y + dst.g.y0;
        falling.add(tip, Math.max(0.0012, rad * 0.9), col, floorY, () => {
          const r0 = Math.max(0, dst.g.rAt(0.01) - rad) * 0.5, a = Math.random() * 6.283; Object.assign(p, { x: Math.cos(a) * r0 * Math.random(), z: Math.sin(a) * r0 * Math.random(), y: -1, state: 'new', vx: 0, vz: 0 });
          if (src.metalJar && D.alkali) p.ox = 0.05;   // świeżo odcięty
          dst.metals.push(p); dst.stir = Math.max(dst.stir, 0.15); C.vesselUI(); C.elemUI();
        });
      }
      if (f >= 1) { from = tool.position.clone(); fq = tool.quaternion.clone(); i++; t = 0; if (i >= legs.length) { C.toolAnim = null; tool.position.copy(rest); tool.quaternion.copy(qLie); heldPiece.visible = false; if (done) done(); } }
    };
    status(src.metalJar && D.alkali ? T(`${cap1(D.name)}: kawałek ${num(grams, 2)} g odcięty nożem na płytce, osuszony z oleju bibułą — pęsetą do naczynia.`, `${D.nameEn}: a ${num(grams, 2)} g piece cut with a knife on a tile, blotted dry of oil — into the vessel with tweezers.`) : liquid ? T('Pipetą Pasteura.', 'With a Pasteur pipette.') : T('Pęsetą.', 'With tweezers.'));
    return true;
  }
  // metale: krok naczynia (reakcje, ciepło, gaz) i obraz
  const metalLight = new THREE.PointLight(0xffffff, 0, 1.2, 2); metalLight.position.set(0, TOP + 0.3, 0); scene.add(metalLight);
  let lightBest = 0;
  function metalBottomVol(v) { let s = 0; for (const p of v.metals) if (p.state === 'sunk' || p.state === 'swim') s += volOf(p); return s; }
  function stepVesselMetals(v, cdt, dt) {
    const V = v.mix.Vtot / 1000, d = V > 2e-9 ? v.g.yAt(V + metalBottomVol(v)) : 0, head = v.head || (v.head = { O2: 0.21, H2: 0, CO2: 0.0004 });
    const Vh = Math.max(2e-6, v.g.volMax - V - metalBottomVol(v));
    const o = stepMetals({ pieces: v.metals, ash: v.ash, mix: v.mix, geo: { rAt: v.g.rAt, d, rim: v.g.rim.r, yAt: v.g.yAt, mb: metalBottomVol(v) }, head, Vh, open: !v.stopper, gasVolume, stir: v.stir }, cdt);
    const ev = v.ev; let sub = 0; v.bubbleAt = [];
    for (const p of v.metals) if (p.gas > 0 && p.state !== 'float') { sub += p.gas; v.bubbleAt.push({ x: p.x, y: p.y, z: p.z, r: radOf(p), w: p.gas }); }
    if (ev) { ev.gasMol.H2 += o.H2; ev.gasMol.O2 += o.O2; ev.gas += sub + o.O2; ev.metalGas = sub; for (const k in o.react) ev.react[k] = (ev.react[k] || 0) + o.react[k]; }
    v.mix.total.H2 += o.H2 * cdt; v.mix.total.O2 += o.O2 * cdt;
    if (o.O2used) head.O2 = Math.max(0, head.O2 - gasVolume(o.O2used, Math.min(v.mix.T, 400)) / Vh);
    if (o.hg) { v.hgVap = (v.hgVap || 0) + o.hg; emit(v, 'Hg', o.hg); }
    if (o.boom) {
      const D = METALS[o.boom.sym], c = v.pos.clone().add(new THREE.Vector3(0, v.g.y0 + d, 0)), lk = v.mix.look(v.mix.main);
      for (let k = 0; k < 40; k++) { const a = Math.random() * 6.283, sp = 0.6 + Math.random() * 1.6; falling.add(c, 0.0012 + Math.random() * 0.0015, k % 3 ? lk.T.map((x) => 0.6 + 0.4 * x) : D.flame, TOP, null, new THREE.Vector3(Math.cos(a) * sp * 0.4, sp, Math.sin(a) * sp * 0.4)); }
      steam.emit(c, 0.03, 4000, 0.05);
      status(T(`Wybuch! Płonący kawałek (${D.sym}, ${num(o.boom.m0 * 1000, 2)} g) rozprysnął się razem z wrzącym roztworem wodorotlenku — z wodą reaguje się kawałkami wielkości ziarna ryżu.`, `Explosion! The burning ${D.nameEn} piece (${num(o.boom.m0 * 1000, 2)} g) burst, spraying boiling hydroxide solution — use rice-grain-sized pieces with water.`));
    }
    // syk i dym: pływający kawałek wypycha parę i wodór, płonący na sucho dymi tlenkiem
    for (const p of v.metals) {
      const w = v.pos.clone().add(new THREE.Vector3(p.x, v.g.y0 + p.y + radOf(p), p.z));
      if (p.state === 'float' && p.gas > 0) steam.emit(w, radOf(p) * 1.5, Math.min(400, p.gas * 1.5e5), dt);
      if (p.burn && p.state === 'dry') steam.emit(w, radOf(p) * 2, 120, dt);
    }
  }
  function metalsVis(v, dt, d) {
    const r = v.mvis.update(dt, { pieces: v.metals, ash: v.ash, d });
    if (r.flame > lightBest && r.at) { lightBest = r.flame; metalLight.position.copy(r.at).add(new THREE.Vector3(0, v.g.y0 + 0.02, 0)).applyQuaternion(v.quat).add(v.pos); metalLight.color.setRGB(...r.col); }
  }
}
