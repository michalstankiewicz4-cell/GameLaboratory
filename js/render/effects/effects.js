// EffectKit — efekty z Hive Hunger w jednym miejscu: strzał, kula plazmy, odłamki, błyskawica, piorun łańcuchowy,
// kula cieczy, czarna dziura. Każdy efekt to dane (FX_DEFAULTS: liczby z gry, na klatkę 60 Hz) — laboratorium
// efektów zmienia je suwakami i zapisuje pod nazwą (zasób „effect”, js/scene/assets.js). Kosmos: bez grawitacji — poza
// dymem i iskrami na lądzie (smokeLand, sparksLand — land.js, z aTrain: wypór, opór powietrza, grawitacja, grunt; w metrach).
//
// createEffects(scene, { scale, settings }) → fx
//   scale — metry na jednostkę gry (w Hive Hunger blok = 0.5): wszystko rysuje się w grupie fx.root o tej skali,
//           położenia podaje się w metrach sceny
//   settings — { shot, orb, debris, bolt, zap, bubble, hole } nadpisanie liczb (np. z zasobu „effect”)
// fx.play(kind, opts) — jeden efekt: { from, to } (shot, orb, bubble), { at, dir?, color?, n? } (debris),
//   { path: [[x,y,z], …] } (bolt, zap), { at } (hole), { at, vel?, load? } (smokeLand), { at, vel?, ground?, n? }
//   (sparksLand); punkty jako [x, y, z] albo Vector3; zwraca true
// fx.step(camera) — jedna klatka gry (1/60 s; wołać stałym krokiem), fx.render(renderer, scene, camera, draw) —
//   obraz z soczewkami czarnych dziur i kul cieczy (draw(target) — rysowanie sceny, np. LookPipeline)
// fx.set(kind, values), fx.counts(), fx.clear(), fx.dispose()
import * as THREE from '../../../vendor/three/three.module.js';
import { Shots } from './shots.js';
import { Orbs } from './orbs.js';
import { Debris3D } from './debris.js';
import { Lightning3D } from './lightning.js';
import { Zaps } from './zaps.js';
import { Bubbles } from './bubbles.js';
import { BlackHoles } from './black-holes.js';
import { createSwarmEffects, SWARM_DEFAULTS, SWARM_KINDS } from './swarm-fx.js';
import { DamageFx, DAMAGE_DEFAULTS } from './damage.js';
import { LandFx, LAND_DEFAULTS } from './land.js';
import { QUALITY, fxCount } from '../quality.js';
// liczba cząstek zdarzenia: skończona, 1–2000 (zły argument API — wartość z ustawień); pętle emisji zawsze się kończą
const count = (n, def) => { n = Math.round(+n); return Number.isFinite(n) && n >= 1 ? Math.min(2000, n) : def; };

export const STEP = 1 / 60;
// pola liczby cząstek w ustawieniach efektów (gęstość efektów — QUALITY.fx)
const DENSE = ['n', 'tailPerFrame', 'streaks', 'count', 'particles', 'perFrame'];
const VOXEL = 0.5;   // blok Hive Hunger: rozmiary efektów są w tych jednostkach

// liczby z Hive Hunger (js/config.js: swarm.sniper, swarm.orb, debris, Swarm3D storm, swarm.support, swarm.splasher, holes)
export const FX_DEFAULTS = {
  shot: { speed: 0.05, accel: 1.05, shotSize: [0.07, 0.07, 0.5], shotColor: 0xeaffff, shockRadius: 0.14, shockLength: 0.45, shockColor: 0xff9a3c, shockCore: 0xfff4d8, wake: 0.6, flashFrames: 10, flashSize: 1.6 },
  orb: { speed: 0.045, color: 0xff3ed8, glowColor: 0xff5ae6, glowSize: 3.2, pulse: 0.25, flashFrames: 14, flashSize: 6, tailPerFrame: 3, tailFrames: 22, tailSize: 1.6, tailJitter: 0.12, tailMax: 4000 },
  debris: { max: 4000, minSpeed: 0.06, maxSpeed: 0.28, jitter: 0.18, friction: 0.98, fade: 0.012, size: 0.28, n: 120, color: 0x8a7d70 },
  bolt: { life: 20, jag: 0.35, pieces: 5, glowPx: 2, color: 0x6fbaff },
  zap: { color: 0xffffff, glowColor: 0xdfe8ff, life: 90, fadeOut: 25, points: 24, bend: 0.09, jag: 0.025, glowPx: 4, branchGlowPx: 2, branches: 3, branchLength: 1.6, branchBrightness: 0.6, flowWaves: 3, flowSpeed: 0.05 },
  bubble: { speed: 0.07, size: 1.5, wobble: 0.08 },
  hole: { grow: 60, hold: 120, shrink: 60, size: 2.2, range: 7.5, core: 0.9, pullDebris: 0.004, pullPieces: 0.0015, maxPieceSpeed: 0.05, ringColor: 0xc9a0ff },
  ...DAMAGE_DEFAULTS,  // dym, iskry, wybuch, spalenizna, ognik (damage.js, z ShipKit)
  ...LAND_DEFAULTS,    // dym i iskry na lądzie: wypór, opór powietrza, grawitacja, odbicie od gruntu (land.js, z aTrain)
  ...SWARM_DEFAULTS,   // laser, przebijacz, burza, holowanie, cięcie, pole, skok, znacznik, tunel, skan (swarm-fx.js)
};
export const FX_KINDS = {
  shot: { label: 'Shot', labelPl: 'Strzał', needs: 'from, to', badges: ['flight', 'point'] },
  orb: { label: 'Plasma orb', labelPl: 'Kula plazmy', needs: 'from, to', badges: ['flight', 'point', 'area'] },
  debris: { label: 'Debris', labelPl: 'Odłamki', needs: 'at', badges: ['spot', 'area'] },
  bolt: { label: 'Lightning', labelPl: 'Błyskawica', needs: 'path', badges: ['flight', 'point'] },
  zap: { label: 'Chain lightning', labelPl: 'Piorun łańcuchowy', needs: 'path', badges: ['flight', 'point'] },
  bubble: { label: 'Liquid bubble', labelPl: 'Kula cieczy', needs: 'from, to', badges: ['flight', 'point', 'area'] },
  hole: { label: 'Black hole', labelPl: 'Czarna dziura', needs: 'at', badges: ['spot', 'area'] },
  ...SWARM_KINDS,
  smoke: { label: 'Smoke', labelPl: 'Dym', needs: 'at, dir', badges: ['spot', 'area'] },
  sparks: { label: 'Sparks', labelPl: 'Iskry', needs: 'at, dir', badges: ['spot', 'area'] },
  smokeLand: { label: 'Smoke (land)', labelPl: 'Dym (ląd)', needs: 'at, vel?, load?', badges: ['spot', 'area'] },
  sparksLand: { label: 'Sparks (land)', labelPl: 'Iskry (ląd)', needs: 'at, vel?, ground?, n?', badges: ['spot', 'area'] },
  explosion: { label: 'Explosion', labelPl: 'Wybuch', needs: 'at, radius', badges: ['spot', 'area'] },
  scorch: { label: 'Scorch mark', labelPl: 'Spalenizna', needs: 'at, dir', badges: ['spot', 'point'] },
  ember: { label: 'Ember', labelPl: 'Ognik', needs: 'at, dir', badges: ['spot', 'point'] },
};
// odznaki efektów (właściciel, 2026-11-14): gdzie gra — lot (z punktu do punktu: from → to, ścieżka) albo w miejscu
// (at); jak duży — punktowy albo obszarowy (chmura, pole, fala, rozwidlenie, wachlarz, płaszczyzna). Mogą się
// pokrywać: kula plazmy leci (lot) i wybucha u celu (obszarowy), tunel jest w miejscu, punktem i szerokim lejkiem
export const FX_BADGES = {
  flight: { label: 'Flight', labelPl: 'Lot', title: 'From a point to a point (from → to)' },
  spot: { label: 'In place', labelPl: 'W miejscu', title: 'At one point (at)' },
  point: { label: 'Point', labelPl: 'Punktowy', title: 'A point, a line or a small thing' },
  area: { label: 'Area', labelPl: 'Obszarowy', title: 'Covers an area: a cloud, a field, a wave, a fan, a sheet' },
};
const clone = (o) => JSON.parse(JSON.stringify(o));

export function createEffects(scene, { scale = 1, settings = {} } = {}) {
  const root = new THREE.Group(); root.name = 'effects'; root.scale.setScalar(scale); scene.add(root);
  const S = clone(FX_DEFAULTS); for (const k of Object.keys(S)) Object.assign(S[k], settings[k] || {});
  // gęstość efektów silnika (js/render/quality.js): liczby cząstek mniejsze przy niższej jakości (zbudowane od nowa
  // po zmianie: lib.dispose / fx.clear)
  if (QUALITY.fx < 1) for (const c of Object.values(S)) for (const k of DENSE) if (typeof c[k] === 'number') c[k] = fxCount(c[k]);
  let fx = null;
  const v = (p) => (p && p.isVector3 ? p.clone() : new THREE.Vector3(...(p || [0, 0, 0]))).divideScalar(scale);   // metry sceny → jednostki efektów
  function make() {
    if (fx) drop();
    fx = {
      shot: new Shots(root, S.shot, VOXEL), orb: new Orbs(root, S.orb, VOXEL), debris: new Debris3D(root, S.debris),
      bolt: new Lightning3D(root, S.bolt), zap: new Zaps(root, S.zap), bubble: new Bubbles(S.bubble), hole: new BlackHoles(S.hole),
      swarm: createSwarmEffects(root, S), damage: new DamageFx(root, S), smokes: [], marks: [],
      land: new LandFx(scene, S), landSmokes: [],   // w metrach sceny (bez skali root): grawitacja i grunt są w metrach
    };
  }
  function drop() {
    fx.swarm.dispose(); fx.damage.dispose(); fx.land.dispose(); fx.shot.dispose(); fx.orb.dispose(); fx.bolt.clear(); fx.zap.clear(); fx.bubble.clear(); fx.hole.dispose();
    root.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) [].concat(m.material).forEach((x) => x.dispose()); });
    root.clear();
  }
  make();
  const rgb = (c) => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };
  // piorun łańcuchowy skacze między „statkami roju”: tu — punkty ścieżki jako ich położenia
  const chain = (pts) => ({ pos: Float32Array.from(pts.flatMap((p) => v(p).toArray())), count: pts.length });

  const api = {
    root, get settings() { return clone(S); },
    get lensing() { return fx.hole.holes.length > 0 || fx.bubble.list.length > 0; },   // soczewki: obraz przez render()
    play(kind, o = {}) {
      switch (kind) {
        case 'shot': case 'orb': case 'bubble': fx[kind].fire(v(o.from), v(o.to)); return true;
        case 'debris': { const at = v(o.at); fx.debris.emit(at, rgb(o.color != null ? o.color : S.debris.color), Math.round(o.n || S.debris.n), o.dir ? v(o.dir) : at.lengthSq() ? at : new THREE.Vector3(0, 1, 0)); return true; }
        case 'bolt': { const p = (o.path || []).flatMap((q) => v(q).toArray()); if (p.length < 6) return false; fx.bolt.show(p, o.color != null ? o.color : S.bolt.color, o.strength || 1); return true; }
        case 'zap': { const pts = o.path || []; if (pts.length < 2) return false; fx.zap.add(chain(pts), pts.map((_, i) => i), (Math.random() * 1e9) | 0); return true; }
        case 'hole': fx.hole.add(v(o.at)); return true;
        case 'smoke': fx.smokes.push({ at: v(o.at), dir: o.dir ? v(o.dir).normalize() : new THREE.Vector3(0, 1, 0), age: 0, frames: o.frames || S.smoke.frames }); return true;
        case 'sparks': fx.damage.sparks(v(o.at), o.dir ? v(o.dir).normalize() : new THREE.Vector3(0, 1, 0), count(o.n, S.sparks.n)); return true;
        case 'smokeLand': { const p = (q, d) => (q ? (q.isVector3 ? q.toArray() : [...q]) : d);   // kopia: źródło żyje dłużej niż to wywołanie
          const load = Number.isFinite(+o.load) && o.load !== null ? Math.max(0, Math.min(1, +o.load)) : 0.5;   // obciążenie 0–1 (Infinity: emisja bez końca)
          fx.landSmokes.push({ at: p(o.at, [0, 0, 0]), vel: p(o.vel, [0, 0, 0]), load, age: 0, frames: o.frames || S.smokeLand.frames, acc: 0 }); return true; }
        case 'sparksLand': { const p = (q, d) => (q ? (q.isVector3 ? q.toArray() : q) : d), at = p(o.at, [0, 0, 0]), vel = p(o.vel, [0, 0, 0]);
          for (let j = 0, n = count(o.n, S.sparksLand.n); j < n; j++) fx.land.sparks(at, vel, o.ground ?? -Infinity); return true; }
        case 'explosion': fx.damage.blast(v(o.at), o.radius != null ? o.radius / scale : S.explosion.radius); return true;
        case 'scorch': case 'ember': {   // znak na powierzchni: kotwica w `at`, +z wzdłuż `dir` (normalna powierzchni)
          const a = new THREE.Object3D(); a.position.copy(v(o.at)); a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), o.dir ? v(o.dir).normalize() : new THREE.Vector3(0, 0, 1)); root.add(a);
          fx.damage.mark(a, { on: true, ember: kind === 'ember', scorch: kind === 'scorch', size: o.size || S.scorch.size, damage: 1 });
          fx.marks.push({ a, kind, age: 0, frames: o.frames || S[kind].frames }); return true;
        }
        default: if (SWARM_KINDS[kind]) return fx.swarm.play(kind, o, v); throw new Error(`unknown effect "${kind}" (${Object.keys(FX_KINDS).join(', ')})`);
      }
    },
    step(camera) {
      // kamera w jednostkach efektu (root ma skalę): pasy i poświaty obracają się do niej
      const lc = scale === 1 ? camera : { position: camera.position.clone().divideScalar(scale), fov: camera.fov };
      fx.swarm.step(lc, camera);
      // dym, iskry, wybuchy, znaki (damage.js): dym z grających źródeł, znaki po swoim czasie znikają
      fx.smokes = fx.smokes.filter((e) => ++e.age <= e.frames);
      fx.damage.smoke(fx.smokes.map((e) => ({ at: e.at, dir: e.dir, alpha: 1 })));
      fx.marks = fx.marks.filter((m) => { if (++m.age <= m.frames) return true; fx.damage.unmark(m.a); root.remove(m.a); return false; });
      fx.damage.step();
      // dym i iskry na lądzie (land.js): źródła dymu wyrzucają kłęby z szybkością zależną od obciążenia
      fx.landSmokes = fx.landSmokes.filter((e) => {
        e.acc += STEP * (S.smokeLand.rate + S.smokeLand.rateLoad * e.load);
        while (e.acc >= 1) { e.acc -= 1; fx.land.smoke(e.at, e.vel, e.load); }
        return ++e.age <= e.frames;
      });
      fx.land.step(STEP);
      camera = lc;
      fx.shot.update(); fx.orb.update(); fx.bubble.update((b) => fx.debris.emit(b.pos.clone(), [0.55, 0.8, 1], 10));   // rozbryzg u celu (splashColor, splash z gry)
      fx.hole.update(fx.debris); fx.debris.update(); fx.bolt.update(camera); fx.zap.update(camera);
    },
    // soczewki (czarne dziury, kule cieczy) potrzebują obrazu sceny: rysują ją do celu i zaginają; bez nich — zwykły obraz
    // others — zestawy, których soczewki rysują się w tym samym przebiegu (jeden przebieg na klatkę)
    lenses: () => ({ drops: fx.bubble.lenses().map((l) => ({ ...l, pos: l.pos.clone().multiplyScalar(scale), radius: l.radius * scale })), holes: fx.hole.holes.map((h) => ({ pos: h.pos.clone().multiplyScalar(scale), size: fx.hole.cfg.size * scale, ring: fx.hole.cfg.ringColor, s: fx.hole.strength(h) })) }),
    render(renderer, sc, camera, draw, others = []) {
      const all = [api, ...others].map((k) => k.lenses()); fx.hole.render(renderer, sc, camera, all.flatMap((l) => l.drops), null, draw, all.flatMap((l) => l.holes));
    },
    set(kind, values) { Object.assign(S[kind], values); make(); },
    counts: () => ({ shot: fx.shot.list.length, orb: fx.orb.list.length, debris: fx.debris.count, bolt: fx.bolt.bolts.length, zap: fx.zap.list.length, bubble: fx.bubble.list.length, hole: fx.hole.holes.length, ...fx.swarm.counts(), ...fx.land.counts, smoke: fx.smokes.length, sparks: fx.damage.counts.sparks, explosion: fx.damage.counts.blasts, scorch: fx.marks.filter((m) => m.kind === 'scorch').length, ember: fx.marks.filter((m) => m.kind === 'ember').length }),   // każdy rodzaj osobno
    clear() { make(); },
    dispose() { drop(); scene.remove(root); },
  };
  return api;
}

// Strzał pojazdu jako efekt: { from, to, dir } (świat, metry; np. model.onShot ShipKit) → opcje play() dla rodzaju
// efektu — strzał, kula plazmy, kula cieczy lecą od lufy do celu; błyskawica i piorun łańcuchowy — ścieżka lufa → cel;
// odłamki, dym, iskry, wybuch, znaki i czarna dziura — u celu; kierunek — normalna trafienia (s.normal), a bez niej w stronę strzału.
export function shotOptions(kind, s) {
  const p = (q) => (q && q.toArray ? q.toArray() : q);
  if (kind === 'bolt' || kind === 'zap') return { path: [p(s.from), p(s.to)] };
  if (['debris', 'smoke', 'sparks', 'smokeLand', 'sparksLand', 'explosion'].includes(kind)) return { at: p(s.to), dir: s.dir ? p(s.dir).map((x) => -x) : undefined };
  if (kind === 'scorch' || kind === 'ember') { const n = p(s.normal), a = p(s.from), b = p(s.to); return { at: b, dir: n || (s.dir ? p(s.dir).map((x) => -x) : a.map((x, i) => x - b[i])) }; }
  if (kind === 'hole' || kind === 'field' || kind === 'marker' || kind === 'portal' || kind === 'scan') return { at: p(s.to) };
  if (kind === 'warp') return { from: p(s.from), dir: s.dir ? p(s.dir) : undefined, to: p(s.to) };
  return { from: p(s.from), to: p(s.to) };
}

// Biblioteka efektów sceny: wybór to rodzaj efektu (FX_KINDS) albo nazwa zapisanego efektu (zasób „effect”:
// { kind, scale, values }); jeden EffectKit na wybór. getAsset(kind, name) — js/scene/assets.js.
// lib.play(wybór, opcje), lib.shot(wybór, strzał), lib.step(camera), lib.lensing, lib.render(renderer, scene, camera,
// draw), lib.kindOf(wybór), lib.clear(), lib.dispose()
export function createEffectLibrary(scene, getAsset) {
  const kits = new Map();
  function entry(choice) {
    const c = choice || 'shot';
    if (kits.has(c)) return kits.get(c);
    const a = FX_KINDS[c] ? null : getAsset('effect', c);
    if (!FX_KINDS[c] && !(a && FX_KINDS[a.kind])) throw new Error(`no effect "${c}" (${Object.keys(FX_KINDS).join(', ')} or a saved effect)`);
    const kind = a ? a.kind : c, kit = createEffects(scene, { scale: a ? +a.scale || 1 : 1, settings: a ? { [kind]: a.values || {} } : {} });
    const e = { kind, kit }; kits.set(c, e); return e;
  }
  return {
    kindOf: (choice) => entry(choice).kind,
    play(choice, o) { const e = entry(choice); return e.kit.play(e.kind, o); },
    shot(choice, s) { const e = entry(choice); return e.kit.play(e.kind, shotOptions(e.kind, s)); },
    step(camera) { kits.forEach((e) => e.kit.step(camera)); },
    get lensing() { return [...kits.values()].some((e) => e.kit.lensing); },
    render(renderer, sc, camera, draw) { const [e, ...more] = [...kits.values()].filter((x) => x.kit.lensing).map((x) => x.kit); if (e) e.render(renderer, sc, camera, draw, more); else draw(null); },
    forget(choice) { const e = kits.get(choice); if (e) { e.kit.dispose(); kits.delete(choice); } },   // zasób zapisany na nowo
    clear() { kits.forEach((e) => e.kit.clear()); },
    dispose() { kits.forEach((e) => e.kit.dispose()); kits.clear(); },
  };
}
