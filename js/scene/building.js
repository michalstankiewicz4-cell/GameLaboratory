// Plac budowy w scenie (prefabrykat building/site i zachowanie „budowanie”, środowisko ląd; z laboratorium materiałów
// budowlanych): płyta fundamentowa 8 × 8 m (beton, 15 cm nad gruntem), na niej mur z zasobu „masonry” (albo pusto),
// a w ▶ Graj gracz buduje dalej tymi samymi narzędziami co w laboratorium (plac budowy — js/behaviors/land/building/site.js,
// BuildKit — js/models/building/): cegły na zaprawie z przyciąganiem do siatki, deski, posadzki, tynk gipsowy (paca),
// wygładzanie, papier ścierny, wałek z farbą; tynk wiąże i schnie w czasie gry przyspieszonym 600 razy (jak domyślnie
// w laboratorium: 1 s gry = 10 min). Narzędzie — akcje 1…8, R — obrót o 90°, F — deska na sztorc, klik — postaw /
// pracuj narzędziem (przeciąganie po licu), w trybie Usuń — klik zdejmuje element.
//   buildSite(asset) → { root, kit: { group, slab, builder, list } }    prefabrykat
//   buildingBehavior                                                  wpis zachowania (BEHAVIORS.build)
// Opis: docs/scene/README.md („Plac budowy”).
import * as THREE from '../../vendor/three/three.module.js';
import * as BK from '../models/building/index.js';
import { createSite } from '../behaviors/land/building/site.js';
import { lang } from '../engine/i18n.js';   // język gry (akcje i komunikaty po polsku albo angielsku)

const SLAB = 8, SLAB_H = 0.15, SPEED = 600;

// prefabrykat: płyta i mur z listy elementów (zasób „masonry” — { els }; bez zasobu pusta płyta)
export function buildSite(asset) {
  const root = new THREE.Group(), group = new THREE.Group(); group.position.y = SLAB_H; root.add(group);
  const slab = new THREE.Mesh(BK.boxesGeometry([[0, -SLAB_H / 2, 0, SLAB, SLAB_H, SLAB]]), BK.slabMat()); slab.receiveShadow = slab.castShadow = true; slab.userData.slab = true; group.add(slab);
  const builder = BK.createBuilder({ group }), list = asset && Array.isArray(asset.els) ? asset.els : [];
  BK.placeElements(builder, list);
  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { root, kit: { group, slab, builder, list } };
}

// narzędzia (akcje 1…8): elementy z ustawień domyślnych laboratorium
const TOOLS = [
  { id: 'brick', label: 'Brick', labelPl: 'Cegła', sel: (r) => ({ kind: 'brick', type: 'full', fmt: 1, rot: r.rot }) },
  { id: 'board', label: 'Board', labelPl: 'Deska', sel: (r) => ({ kind: 'board', species: 'pine', t: 0.025, w: 0.15, L: 2, rot: r.rot, edge: r.edge }) },
  { id: 'floor', label: 'Floor tile', labelPl: 'Posadzka', sel: (r) => ({ kind: 'floor', type: 'gres60', rot: r.rot }) },
  { id: 'apply', label: 'Plaster', labelPl: 'Tynk', tool: true },
  { id: 'smooth', label: 'Smooth', labelPl: 'Wygładzanie', tool: true },
  { id: 'sand', label: 'Sandpaper', labelPl: 'Papier ścierny', tool: true },
  { id: 'paint', label: 'Paint', labelPl: 'Farba', tool: true },
  { id: 'remove', label: 'Remove', labelPl: 'Usuń' },
];
const WHY_EN = { 'Cegły układa się na płycie fundamentowej albo na cegłach.': 'Bricks are laid on the foundation slab or on bricks.', 'Pod płytą nie da się murować.': 'You cannot lay bricks below the slab.', 'Tu już leży cegła.': 'There is a brick here already.', 'Cegła nie ma podparcia — pod nią musi być cegła niższej warstwy.': 'The brick has no support — a brick of the course below must be under it.', 'Koliduje z innym elementem.': 'Collides with another element.', 'Deskę kładzie się na poziomej powierzchni (wierzch płyty, cegły, deski).': 'A board is laid on a horizontal surface (the top of the slab, a brick, a board).', 'Posadzkę układa się na płycie.': 'Floors are laid on the slab.', 'Koliduje z innym elementem (z fugą).': 'Collides with another element (with the joint).', 'Narzędzia działają na licu muru z cegieł.': 'The tools work on the face of a brick wall.', 'gips już związał — wygładzi go tylko papier ścierny': 'the plaster has set — only sandpaper will smooth it now', 'tynk jeszcze mokry — papier się zatyka': 'the plaster is still wet — the sandpaper clogs', 'tynk jeszcze mokry — farba nie zwiąże, poczekaj aż wyschnie': 'the plaster is still wet — the paint will not bond, wait until it dries' };

export const buildingBehavior = {
  label: 'Building: bricks, boards, plaster, paint', labelPl: 'Budowanie: cegły, deski, tynk, farba', env: 'land', throttle: [0, 0], lodFree: true,
  signals: ['wet'],   // reguły gry: na murze jest mokry tynk albo farba
  fits: (prefabId) => prefabId === 'building/site',
  keys: 'actions 1…8: brick, board, floor tile, plaster, smooth, sandpaper, paint, remove · R: rotate 90° · F: board on edge · mouse: click — place, drag over a wall — work with the tool',
  keysPl: 'akcje 1…8: cegła, deska, posadzka, tynk, wygładzanie, papier ścierny, farba, usuń · R: obrót o 90° · F: deska na sztorc · mysz: klik — postaw, przeciąganie po murze — praca narzędziem',
  create(obj, built) {
    const k = built.kit || {}; if (!k.builder || !k.group) return null;
    const B = k.builder, site = createSite({ group: k.group, slab: k.slab, builder: B });
    const S = { tool: 'brick', rot: 0, edge: false, why: '', simT: 0 };
    let stickPrev = 0, cand = null, working = 0;   // working — chwila ostatniego ruchu narzędziem (ms), 0 — nie pracuje
    const cur = () => TOOLS.find((t) => t.id === S.tool);
    const ghostOn = () => site.ghost(cur().sel ? cur().sel(S) : null);
    const local = (origin, dir) => {   // promień gry w układzie płyty
      k.group.updateMatrixWorld(true);
      const inv = k.group.matrixWorld.clone().invert();
      return new THREE.Ray(origin.clone().applyMatrix4(inv), dir.clone().transformDirection(inv));
    };
    const say = (why) => { S.why = why ? (lang === 'pl' ? why : WHY_EN[why] || why) : ''; };
    const rgb = [239, 233, 220];   // kolor farby jak domyślnie w laboratorium (#efe9dc)
    const thick = 0.01;            // grubość tynku jak domyślnie w laboratorium (10 mm)
    // stan na koniec: z powrotem mur ze sceny
    function restore() { B.clear(); site.clearFinish(); BK.placeElements(B, k.list); }
    ghostOn();
    return {
      state: S,
      step(dt, c) {
        S.simT += dt * SPEED; site.tick(dt * SPEED);
        const st = c.stick || 0;   // R — obrót, F — deska na sztorc (zbocze)
        if (st < -0.5 && stickPrev >= -0.5) { S.rot = (S.rot + 1) % 4; ghostOn(); }
        if (st > 0.5 && stickPrev <= 0.5) { S.edge = !S.edge; ghostOn(); }
        stickPrev = st;
      },
      hover(origin, dir) {
        const t = cur(); if (!t.sel) { site.showGhost(null); return !!site.pick(local(origin, dir), t.tool); }
        const h = site.pick(local(origin, dir)); cand = h ? B.candidate(h, t.sel(S)) : null; site.showGhost(cand);
        say(cand && !cand.ok ? cand.why : '');
        return !!h;
      },
      pointer(type, origin, dir) {
        const t = cur();
        if (type === 'down') {
          const h = site.pick(local(origin, dir), !!t.tool); if (!h) return false;
          if (t.sel) { const c2 = B.candidate(h, t.sel(S)); if (c2 && c2.ok) { B.place(c2); say(''); } else say(c2 ? c2.why : ''); site.showGhost(null); }
          else if (t.id === 'remove') { if (h.el) site.remove(h.el); }
          else { working = performance.now(); site.endStroke(); say(site.tool(h, 0.05, t.id, { thick, rgb }).why); }
          return true;
        }
        // przeciąganie narzędziem: czas pracy w miejscu — czas między ruchami myszy (jak w laboratorium, najwyżej 0,1 s)
        if (type === 'move') { if (working && origin) { const now = performance.now(), d = Math.min(0.1, (now - working) / 1000); working = now; say(site.tool(site.pick(local(origin, dir), true), d, t.id, { thick, rgb }).why); } return true; }
        working = 0; site.endStroke(); return true;
      },
      actions: () => TOOLS.map((t) => ({ id: t.id, label: lang === 'pl' ? t.labelPl : t.label, kind: 'toggle', on: S.tool === t.id })),
      act(id) { if (!TOOLS.some((t) => t.id === id)) return; if (id !== S.tool) { working = 0; site.endStroke(); }   // rozpoczęte pociągnięcie należy do poprzedniego narzędzia
        S.tool = id; ghostOn(); say(''); },
      hud: () => {
        const q = B.quantities(), f = site.finishArea(), bricks = Object.values(q.bricks).reduce((a, b) => a + b, 0);
        return { speed: 0, unit: '', machine: [['tool', (lang === 'pl' ? cur().labelPl : cur().label)], ['elements', String(B.els.length)], ['bricks', bricks.toFixed(bricks % 1 ? 2 : 0)], ['plaster', `${f.plaster.toFixed(2)} m²`], ['paint', `${f.paint.toFixed(2)} m²`], ...(S.why ? [['!', S.why]] : [])] };
      },
      signals: () => ({ wet: [...site.surfaces.values()].some((s) => s.f.wet) }),
      // zapis gry: elementy na płycie (jak zasób „masonry”) i narzędzie; tynk i farba — bez zapisu (jak w laboratorium)
      save: () => ({ els: BK.encodeElements(B.els), tool: S.tool, rot: S.rot, edge: S.edge, simT: Math.round(S.simT) }),
      load(d) {
        if (!d) return;
        if (Array.isArray(d.els)) { B.clear(); site.clearFinish(); BK.placeElements(B, d.els); }
        if (TOOLS.some((t) => t.id === d.tool)) S.tool = d.tool;
        S.rot = (+d.rot || 0) % 4; S.edge = !!d.edge; S.simT = +d.simT || 0; ghostOn();
      },
      reset() { site.ghost(null); restore(); },
    };
  },
};
