// Laboratorium chemiczne — ruch naczyń: lot, przelewanie strugą, krople, sypanie, palnik, mieszanie, łyżeczka.
// Część laboratorium (chemistry.js): kontekst C (context.js) — nazwy innych części rozpakowane na początku,
// a te, które powstają później albo się zmieniają, jako C.nazwa; swoje udostępnia przez share.
import * as THREE from '../../../vendor/three/three.module.js';
import { createJet } from '../../render/fluid/liquid.js';
import { ENV } from '../../behaviors/land/chem/env.js';
import { REAGENTS, SOLIDS } from '../../behaviors/land/chem/chem.js';
import { piece } from '../../behaviors/land/chem/metals.js';
import { T, num } from '../building-materials/lang.js';
import { share } from './context.js';

export function createPouring(C) {
  const { SPAT_REST, TOP, TRIPOD, UP, falling, freeSpot, radiusOf, refill, scene, shelfV, spat, status, vessels } = C;
  share(C, { addReagent: () => addReagent, buretteJet: () => buretteJet, busy: () => busy, ease: () => ease,
    flight: () => flight, pour: () => pour, stir: () => stir, stopWork: () => stopWork, toBurner: () => toBurner });

  /* ---------------- ruch naczyń (animacje) ---------------- */
  const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
  // przelot: z pozycji a do b łukiem nad stołem (bezpieczna wysokość), w czasie dur
  // wait — ile sekund naczynie stoi, zanim ruszy (już zajęte: v.anim)
  function flight(v, to, toQuat, dur = 1.1, then, wait = 0) {
    const from = v.pos.clone(), fq = v.quat.clone(), lift = Math.max(from.y, to.y) + 0.12 + (v.reagent ? 0.05 : 0);
    v.anim = { kind: 'fly', t: -wait, dur, step(dt) {
      this.t += dt; if (this.t < 0) return; const f = Math.min(1, this.t / this.dur), e = ease(f);
      v.pos.lerpVectors(from, to, e); v.pos.y = from.y + (to.y - from.y) * e + Math.sin(Math.PI * e) * (lift - Math.max(from.y, to.y));
      v.quat.slerpQuaternions(fq, toQuat || fq, e);
      if (f >= 1) { v.anim = null; if (then) then(); }
    } };
  }
  const busy = () => vessels.some((v) => v.anim) || !!C.spatAnim || !!C.splAnim || !!C.toolAnim;

  // przelewanie: źródło nad celem, obrót wokół dzióbka; ml — ile przelać (Infinity — wszystko)
  const jets = [createJet({ d: 0.006 }), createJet({ d: 0.006 })]; for (const j of jets) scene.add(j.group);
  const buretteJet = createJet({ d: 0.0014, drops: 60 }); scene.add(buretteJet.group);
  // przerwanie pracy (czyszczenie stołu z API): naczynia stają, struga wolna, krople i narzędzia odkładane
  function stopWork() {
    for (const v of vessels) if (v.anim) { v.anim = null; v.pos.copy(v.home); v.quat.identity(); if (v.reagent) refill(v); }
    for (const j of jets) { if (j.busy) j.update(1 / 60, { origin: new THREE.Vector3(), dir: new THREE.Vector3(0, -1, 0), v: 0, on: false }); j.busy = false; }
    if (C.spatAnim) { C.spatAnim = null; spat.position.copy(SPAT_REST); }
    falling.clear();
  }
  const roomIn = (v) => v.g.volMax - v.mix.Vtot / 1000 >= 4e-6;
  function pour(src, dst, ml, done) {
    if (src.anim || dst.anim) return status(T('Naczynie jest w ruchu.', 'The vessel is moving.'));
    if (src.mix.Vtot <= 1e-6) return status(T('W naczyniu nic nie ma.', 'The vessel is empty.'));
    if (src.stopper || dst.stopper) return status(T('Najpierw zdejmij korek.', 'Take the stopper off first.'));
    for (const o of [src, dst]) if (o.cover) C.setCover(o, false);   // szkiełko zdejmuje się przed przelaniem
    if (src.burette) return status(T('Z biurety ciecz wypływa kurkiem.', 'Liquid leaves a burette through the stopcock.'));
    if (src.cond || dst.cond) return status(T('Najpierw zdejmij chłodnicę.', 'Take the condenser off first.'));
    if (dst.lying) return status(T('Wstaw lejek w pierścień statywu albo w naczynie.', 'Put the funnel into a stand ring or into a vessel.'));
    if (dst.g.def.kind !== 'funnel' && !roomIn(dst)) return status(T('Naczynie, do którego lejesz, jest pełne.', 'The vessel you pour into is full.'));
    if (src.g.def.kind === 'funnel') return status(T('Z lejka ciecz przecieka przez sączek.', 'Liquid leaves a funnel through the filter.'));
    const jet = jets.find((j) => !j.busy) || jets[0]; jet.busy = true;
    const want = Math.min(ml / 1000, src.mix.Vtot), dstC = dst.pos.clone().setY(dst.pos.y + dst.g.rim.y);
    const u = new THREE.Vector3(src.pos.x - dst.pos.x, 0, src.pos.z - dst.pos.z); if (u.lengthSq() < 1e-6) u.set(-1, 0, 0); u.normalize();
    // obrót wokół pionu: dzióbek (lokalne +x) w stronę celu (−u)
    const qYaw = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(u.z, -u.x));
    // dzióbek nad otworem celu, tak wysoko, żeby przechylone naczynie nie zahaczyło o cel
    const spoutW = dstC.clone().addScaledVector(u, dst.g.rim.r * 0.55).add(new THREE.Vector3(0, 0.02 + src.g.def.D * 0.55, 0));
    const poseAt = (th) => { const q = qYaw.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -th)); const p = spoutW.clone().sub(src.g.spout.clone().applyQuaternion(q)); return { p, q }; };
    const home = src.pos.clone(), homeQ = src.quat.clone(), start = poseAt(0.35);
    let poured = 0, th = 0.35, phase = 'tilt', still = 0, waited = 0;
    const b = src.g.def.kind === 'beaker' ? 0.012 : src.g.def.kind === 'cylinder' ? 0.008 : src.g.rim.r * 1.1;
    flight(src, start.p, start.q, 1.0, () => {
      src.anim = { kind: 'pour', step(dt) {
        // wysokość lustra nad dzióbkiem (w świecie)
        const surf = src.surfW !== undefined ? src.surfW : -1, sp = src.g.spout.clone().applyQuaternion(src.quat).add(src.pos), h = surf - sp.y;
        let Q = h > 0 ? 0.6 * (2 / 3) * (b + 1.5 * h) * Math.sqrt(2 * 9.81) * h ** 1.5 : 0;
        Q = Math.min(Q, src.mix.Vtot / 1000 / Math.max(dt, 1e-3), (want - poured) / 1000 / Math.max(dt, 1e-3));
        // w celu musi być miejsce (lejek: czekamy, aż ciecz przecieknie przez sączek)
        const room = dst.g.volMax - dst.mix.Vtot / 1000, full = room < 4e-6; if (full) Q = 0;
        // pełne zwykłe naczynie nic już nie przyjmie: koniec z tym, co weszło; lejek przecieka — czeka się najwyżej minutę bez przepływu
        waited = full ? waited + dt : 0; if (phase === 'tilt' && full && (dst.g.def.kind !== 'funnel' || waited > 60)) phase = 'back';
        if (phase === 'tilt') {
          const target = 2.5e-5 * Math.max(0.3, Math.min(1.6, src.mix.Vtot * 1000 / 100));   // m³/s — ok. 25 ml/s
          th += (full ? -0.4 : Q < target ? 0.75 : -0.25) * dt * (Q > target * 2 ? 3 : 1); th = Math.min(1.53, Math.max(0.3, th));
          if (poured >= want - 1e-7 || src.mix.Vtot < 1e-7) phase = 'back';
          if (th >= 1.52 && Q < 2e-7 && !full) { still += dt; if (still > 0.6) phase = 'back'; }
        } else { th -= dt * 1.6; if (src.metals && src.metals.length && src.mix.Vtot < 1e-7 && dst.metals) { for (const p of src.metals) { p.y = -1; p.state = 'new'; dst.metals.push(p); } src.metals.length = 0; } if (th <= 0.3) { src.anim = null; jet.update(dt, { origin: sp, dir: new THREE.Vector3(1, 0, 0), v: 0, on: false }); jet.busy = false; flight(src, home, homeQ, 1.0, () => { if (src.reagent) refill(src); if (done) done(poured); }); return; } }
        const pose = poseAt(th); src.pos.copy(pose.p); src.quat.copy(pose.q);
        const dV = Q * dt * 1000;   // L
        if (dV > 0) { const parcel = src.mix.take(dV); dst.mix.pourIn(parcel); poured += parcel ? parcel.V : 0; dst.stir = Math.max(dst.stir, 0.35); }
        // struga: prędkość wylotu z wysokości lustra, kierunek w stronę celu
        const vOut = Math.sqrt(2 * 9.81 * Math.max(0, h)) * 0.7 + 0.03, dir = u.clone().negate().multiplyScalar(0.3).add(new THREE.Vector3(0, -0.3, 0)).normalize();
        const look = src.mix.look(src.mix.main), att = look.T.map((x) => Math.max(0.02, x) ** 0.12);
        jet.material.attenuationColor.setRGB(...att); jet.material.attenuationDistance = 0.01; jet.material.thickness = 0.01; jet.material.transmission = 1 - look.turb * 0.8; jet.material.color.setRGB(...look.tcol.map((c) => 1 + (c - 1) * look.turb));
        jet.update(dt, { origin: sp, dir, v: Q > 1e-7 ? Math.max(vOut, 0.12) : 0, on: Q > 1e-7, floorY: dst.surfW !== undefined && dst.mix.Vtot > 1e-6 ? dst.surfW : dst.pos.y + dst.g.y0 });
      } };
    });
  }
  // krople z wkraplacza: pipeta (korek z gruszką) nad naczyniem
  function drops(src, dst, n, done) {
    if (src.anim || dst.anim) return;
    const cap = src.cap, R = REAGENTS[src.reagent]; let left = n, t = 0;
    const from = src.pos.clone(), over = dst.pos.clone().setY(dst.pos.y + dst.g.rim.y + 0.1);
    flight(src, over.clone().setY(over.y - src.g.rim.y - 0.0), null, 1.0, () => {
      src.anim = { kind: 'drops', step(dt) {
        t += dt; if (cap) cap.position.y = src.g.rim.y + 0.03 * Math.min(1, t * 2);
        if (left > 0 && t > 0.4) { t = 0.15; left--; const look = src.mix.look(src.mix.main), tip = src.pos.clone().setY(src.pos.y + src.g.rim.y - 0.03);
          falling.add(tip, 0.0018, look.T.map((x) => 0.4 + 0.6 * x), (dst.surfW ?? dst.pos.y + dst.g.y0), () => { dst.mix.add(src.reagent, 0.00005); dst.stir = Math.max(dst.stir, 0.15); }); }
        if (left <= 0 && !falling.busy) { src.anim = null; if (cap) cap.position.y = src.g.rim.y; flight(src, from, null, 1.0, () => { refill(src); if (done) done(); }); }
      } };
    });
    void R;
  }
  // ciało stałe: słoik nad naczyniem, proszek (soda) albo wstążka (magnez)
  // ciało stałe ze słoika: szpatułką (proszek albo wstążka magnezu)
  function solid(src, dst, grams, done) {
    if (src.anim || dst.anim || C.spatAnim) return;
    if (src.inCab) C.cabHold = 8;   // szafa otwiera się na czas sięgnięcia po słoik
    scoop(src, dst, grams, done);
  }
  // dolanie odczynnika z półki: butelka (ml), wkraplacz (krople), słoik (g)
  function addReagent(dst, key, amount, done) {
    const src = shelfV.find((v) => v.reagent === key); if (!src || !dst) return;
    if (dst.lying) return status(T('Wstaw lejek w pierścień statywu albo w naczynie.', 'Put the funnel into a stand ring or into a vessel.'));
    if (dst.stopper) return status(T('Najpierw zdejmij korek.', 'Take the stopper off first.'));
    if (dst.cover) C.setCover(dst, false);
    const R = REAGENTS[key];
    // w zimnej pracowni ciecz w butelce zamarza (temperatura krzepnięcia z jej składu) — nie da się jej wylać
    if (!R.solid && src.mix.V > 1e-7) { const tf = src.mix.freezeT(); if (ENV.T < tf) return status(T(`${R.name}: zamarzło w butelce (krzepnie w ${num(tf, 1)} °C, w pracowni ${ENV.T} °C).`, `${R.nameEn}: frozen in the bottle (freezes at ${num(tf, 1)} °C, the lab is at ${ENV.T} °C).`)); }
    if (R.solid) solid(src, dst, amount, done); else if (R.drops) drops(src, dst, Math.max(1, Math.round(amount)), done); else pour(src, dst, amount, done);
  }
  // przestawienie na palnik i z powrotem
  function toBurner(v, on = true) {
    if (v.anim) return;
    if (on) { const o = vessels.find((x) => x !== v && x.onBurner); if (o) toBurner(o, false); v.onBurner = true; v.before = v.pos.clone(); flight(v, TRIPOD.clone(), null, 1.1); }
    else { v.onBurner = false; const b = v.before, p = b && vessels.every((o) => o === v || o.reagent || o.pos.distanceTo(b) > radiusOf(o) + radiusOf(v)) ? b : freeSpot(radiusOf(v)); v.home.copy(p); flight(v, p, null, 1.1); }
  }
  // mieszanie ręczne: szklana bagietka albo szpatułka krąży w naczyniu
  const rodGeo = new THREE.CylinderGeometry(0.0025, 0.0025, 0.25, 12);
  function stir(v, sec = 4, tool = 'rod') {
    if (!v.rod) { const b = new THREE.Mesh(rodGeo, (v.g.group.children[1] || v.g.group.children[0]).material); b.renderOrder = 15; v.rod = b; v.group.add(b); }
    if (tool === 'spatula') { if (C.spatAnim) return; v.rod.visible = false; v.useSpat = true; } else v.useSpat = false;
    v.stirT = sec;
  }
  // szpatułka: nabiera proszek ze słoika i wysypuje nad naczyniem (dst), potem wraca na blat
  function scoop(jar, dst, grams, done) {
    const P = (v, dy) => v.pos.clone().add(new THREE.Vector3(0, v.g.rim.y + dy, 0)), R = REAGENTS[jar.reagent], col = SOLIDS[R.solid].col;
    const legs = [[P(jar, 0.08), 0.6, 0], [P(jar, 0.01), 0.4, 0], [P(jar, 0.09), 0.4, 0], [P(dst, 0.07), 0.8, 0], [P(dst, 0.07), 0.5, 1], [SPAT_REST.clone().setY(TOP + 0.08), 0.8, 0], [SPAT_REST, 0.4, 0]];
    let i = 0, t = 0, from = spat.position.clone(), given = 0;
    const qFlat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.4, Math.PI / 2)), qUp = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, 0, 0.1)), qTip = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, 0, 1.35));
    C.spatAnim = (dt) => {
      const [to, dur, tip] = legs[i]; t += dt; const f = Math.min(1, t / dur), e = ease(f);
      spat.position.lerpVectors(from, to, e).add(new THREE.Vector3(0, -0.11, 0).multiplyScalar(i < legs.length - 1 ? 1 : 1 - e));
      spat.quaternion.copy(i === legs.length - 1 ? qUp.clone().slerp(qFlat, e) : tip ? qUp.clone().slerp(qTip, e) : qUp);
      if (tip && f > 0.4 && given < grams) { const floorY = dst.surfW ?? dst.pos.y + dst.g.y0, g = R.solid === 'Mg' ? grams : Math.min(grams - given, grams * dt / 0.3); given += g;
        // wstążka magnezu to kawałek metalu (metals.js: reakcje z kwasem i wodą z potencjału i powierzchni paska)
        if (R.solid === 'Mg') falling.add(spat.position.clone(), 0.004, col, floorY, () => { const p = piece('Mg', grams / 1000, dst.mix.T); p.form = 'ribbon'; (dst.metals = dst.metals || []).push(p); dst.stir = Math.max(dst.stir, 0.2); });
        else { for (let k = 0; k < 3; k++) falling.add(spat.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.01, -0.005, (Math.random() - 0.5) * 0.01)), 0.0011, col, floorY, null); dst.mix.add(jar.reagent, g); dst.stir = Math.max(dst.stir, 0.25); } }
      if (f >= 1) { from = spat.position.clone(); i++; t = 0; if (i >= legs.length) { C.spatAnim = null; spat.position.copy(SPAT_REST); spat.quaternion.copy(qFlat); if (done) done(); } }
    };
  }
}
