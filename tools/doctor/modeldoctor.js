// MODEL DOCTOR — finds the repeating mistakes in procedural models. One doctor for every model of the laboratory
// (docs/tools/doctor.md): the Space doctor (tools/doctor/modeldoctor.js) as extended in Battle — gun arcs, waterline, hull
// side, game budget. Universal: the model-specific checks run only when a model's source passes their opts.
// Examine a model built UNMERGED (ShipKit: KIT.unmerged = true) so a finding names one piece and its source line.
//
// Only solid meshes count: visible, opaque standard / physical / lambert / phong / basic materials. Glows,
// sprites, particles, lines, instanced copies and decals with polygonOffset are left out where they would mislead.
//
// Checks (finding: { check, severity, parts, detail, meshes, src, extra }):
//   nan        positions that aren't numbers — broken maths                                   error
//   inverted   a closed shape built inside-out (one-sided material: the outside is culled)    error
//   facing     an open surface (hull shell, custom mesh) whose faces point inward — seen from outside it is   error
//              see-through and you look at its inside (what `inverted` cannot see: it needs a closed shape)
//   seethrough a hole or gap: rays from viewpoints all around the model whose first hit is the BACK of a one-sided  error
//              face (you look into the model — a missing cap, a gap between surfaces)
//   arc        a gun's line of fire hits its own ship inside the mount's training arc         warning (AA: info)
//   zfight     two pieces' faces in one plane, overlapping — they flicker (not when neither writes depth)  warning
//   floating   a piece that touches nothing of the rest of the model (see-through solids hold too)      warning
//   dangling   a slanted rod (a brace, a strut) held at one end only, the other, lower end hanging in the air      warning
//              (a brace coming out of the joint instead of supporting it from below)
//   waterline  a piece above the hull reaching below the waterline (y < 0)                    warning
//   poke       a fitting sticking out through the hull side below the deck edge               warning
//   budget     the merged model is over the game's per-ship budget (triangles, draw calls)    warning
//   pierce     one collider box passes right through a thin one (a chute through a wall: what slides down     warning
//              stops at the wall) — it sticks out on both sides of the plate, inside the plate's face
//   clash      in an assembly (opts.components): a piece of one model enters a closed piece of ANOTHER model    warning
//              deeper than opts.clashDepth (bolt head in a stand, part through a housing) — models must not
//              interpenetrate; touching and fits (shaft in its bore) are fine
//   body       a physics body cannot be built from its corners (opts.bodies): more than 64 of them, or they span no      error
//              volume — in the game this would throw only when the piece breaks off
//   hidden     a piece entirely inside another one — drawn for nothing (a see-through one hides nothing)  info
//   speck      a piece too small to ever be seen — a draw call (or triangles) for nothing     info
//   sliver     long, thin triangles that shade badly (needles)                                info
//   uvstretch  the texture on a piece's surface converges or is pulled out HERE, against the rest of the piece:     warning
//              per triangle the map from the surface (metres) to the texture (UV) — texel density against the
//              median (by area) of its UV island (one continuous textured surface, ≥ 8 triangles) ×3 denser (squeezed: it converges at a pole, a pinched centre, a hollow) or
//              ×3 sparser (stretched over a bump, degenerate UVs), or smeared one way ×4 more than the island's median
//              smear; reported when it covers ≥ 0,5 % of the surface. Only pieces with a texture read through UVs and
//              at least 1 % of the model's size; UVs covering no area (triplanar, dummy attribute) are skipped
//   uvsmear    the whole piece's texture stretched one way ×4 or more, evenly (UVs 0…1 on a long face, a thin      info
//              cylinder, a torus — not in metres); a scale per axis, not a local glitch
//
// Allow-list what is meant: userData.doctorOk = 'floating' (or an array of check ids) on the piece or any
// ancestor. Part names: every ancestor with userData.part joined by " › ", then the mesh name.
//
// API: examine(root, opts) → { findings, stats }
//   opts.tolerance   fraction of the model's size for "touching" (default 0.004)
//   opts.ground      y of the ground the model stands on (streets, lamps, buildings): nothing is seen from below it —
//                    "seethrough" skips rays that meet the ground first, "facing" counts the ground as hit, "zfight"
//                    skips faces lying on it face-down
//   opts.planeEps    distance that counts as "the same plane" for zfight (default 0.06 % of the model)
//   opts.ignoreAllow true: report allow-listed pieces too
//   opts.checks      subset of CHECKS to run (default all)
//   opts.mounts      [{ name, group, train, guns: [Object3D], arc (deg, half-width), base (train zero, rad), aa }] for "arc";
//                    a gun fires along its local +z from its origin, range = its meshes' extent (or userData.len)
//   opts.waterline   true: run "waterline"; opts.below(name) → true for pieces allowed under water (hull, screws…)
//   opts.hullSide    (z, y) → half-breadth of the hull for "poke"; opts.outboard(name) → true when allowed
//   opts.budget      { triangles, drawCalls, measured: { triangles, drawCalls } } for "budget"
//   opts.colliders   [{ at: [x,y,z], half: [hx,hy,hz], rot?: [rx,ry,rz], name? }] — the model's collider boxes in its
//                    own frame, for "pierce"; opts.pierceOk(a, b) → true for crossings that are meant
//   opts.bodies      [{ name, pts, mesh? }] — convex bodies the game makes of the model's pieces (pts: [x, y, z, …] corners),
//                    for "body": built for real with js/behaviors/land/convex.js
//   opts.components  [Object3D] — the separate models of an assembly (scene) for "clash"; a piece belongs to the nearest
//                    listed ancestor; opts.clashDepth (default 0.3 mm), opts.clashOk(compA, compB) → true when meant;
//                    userData.clashWith = [name suffixes] on a part — it may enter only those models (a pin in a bore)
//
// The checks are in ./checks/ (one file per family), the list and severities in ./checks/list.js; here: collecting the pieces,
// the order of the checks and joining repeated findings. A new check = a function there, a line in STEPS and in list.js.
import * as THREE from '../../vendor/three/three.module.js';
import { CHECKS, SEVERITY } from './checks/list.js';
import { allowed, collect, isSolid, matsOf, triTree, v0 } from './checks/parts.js';
import { inverted, facing, seethrough } from './checks/surface.js';
import { zfight } from './checks/zfight.js';
import { floating, dangling } from './checks/support.js';
import { arc, waterline, poke, budget } from './checks/ship.js';
import { pierce, clash, body } from './checks/assembly.js';
import { hidden, speck, sliver } from './checks/waste.js';
import { uvstretch } from './checks/texture.js';

export { CHECKS, SEVERITY, ABOUT } from './checks/list.js';
export { partName, triTree } from './checks/parts.js';

// in this order; uvstretch also finds uvsmear
const STEPS = { inverted, facing, seethrough, arc, zfight, floating, dangling, waterline, poke, budget, pierce, clash, body, hidden, speck, sliver, uvstretch };

export function examine(root, opts = {}) {
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();
  const run = new Set(opts.checks || CHECKS);
  const meshes = [];
  root.traverse((o) => { if (isSolid(o)) { const m = collect(o, meshes.length, toRoot); if (m && m.tris) meshes.push(m); } });
  const findings = [];
  const add = (check, list, detail, extra) => {
    if (!opts.ignoreAllow && list.length && list.every((m) => allowed(m.o, check))) return;
    findings.push({ check, severity: check === 'arc' && extra && extra.aa ? 'info' : SEVERITY[check], parts: [...new Set(list.map((m) => m.name))], detail,
      meshes: list.map((m) => m.o), src: [...new Set(list.map((m) => m.src).filter(Boolean))], extra });
  };
  const all = new THREE.Box3(); meshes.forEach((m) => all.union(m.box));
  const L = all.isEmpty() ? 1 : all.getSize(v0).length();
  const tol = (opts.tolerance || 0.004) * L;
  const t0 = performance.now(), time = {};

  if (run.has('nan')) meshes.filter((m) => m.nan).forEach((m) => add('nan', [m], 'positions that are not numbers'));
  // siatka z liczbami, które nie są liczbami, ma w W zera zamiast tych wierzchołków: pozostałe kontrole jej nie biorą
  // (zgłoszona wyżej jako błąd), żeby zniekształcone trójkąty nie dawały fałszywych wyników
  for (let i = meshes.length - 1; i >= 0; i--) if (meshes[i].nan) meshes.splice(i, 1);

  // bounding-volume trees of the pieces' triangles in world space (facing, seethrough): built once, when first needed
  const treeOf = new Map(), tree = (o) => { let x = treeOf.get(o); if (!x) treeOf.set(o, x = triTree(o)); return x; };

  const model = { root, opts, meshes, findings, add, all, L, tol, toRoot, tree, run };
  for (const [id, check] of Object.entries(STEPS)) {
    if (!run.has(id) && !(id === 'uvstretch' && run.has('uvsmear'))) continue;
    const t = performance.now(); check(model); time[id] = Math.round(performance.now() - t);
  }

  // the same mistake repeated (one finding per copy of a part): one finding with "×n"
  const groups = new Map();
  for (const f of findings) {
    const key = f.check + '|' + f.parts.join(';') + '|' + f.src.join(';') + '|' + (['zfight', 'sliver', 'speck', 'facing', 'seethrough', 'uvstretch', 'uvsmear'].includes(f.check) ? '' : f.detail);
    const g = groups.get(key);
    if (g) { g.n++; g.meshes.push(...f.meshes); } else groups.set(key, Object.assign(f, { n: 1 }));
  }
  findings.length = 0;
  groups.forEach((f) => { if (f.n > 1) f.detail += ` (×${f.n})`; findings.push(f); });
  const order = { error: 0, warning: 1, info: 2 };
  findings.sort((a, b) => order[a.severity] - order[b.severity] || CHECKS.indexOf(a.check) - CHECKS.indexOf(b.check));
  return { findings, stats: { meshes: meshes.length, triangles: meshes.reduce((s, m) => s + m.tris, 0), size: L, ms: Math.round(performance.now() - t0), time } };
}

// Splits meshes whose geometry is a merge of boxes (the game's mergeBoxes marks it: geometry.userData.boxes, 36 non-indexed vertices per box)
// into one mesh per box, flagged closed, so the doctor can name and test each box.
export function explodeBoxes(root) {
  const list = [];
  root.traverse((o) => { if (o.isMesh && o.geometry.userData.boxes > 1 && !o.geometry.index && o.geometry.attributes.position.count === 36 * o.geometry.userData.boxes) list.push(o); });
  for (const o of list) {
    const g = o.geometry, k = g.attributes.position.count / 36, grp = new THREE.Group();
    grp.name = o.name || 'boxes #' + matsOf(o)[0].color.getHexString(); Object.assign(grp.userData, o.userData, { part: true });   // with the piece's own notes for the doctor
    grp.position.copy(o.position); grp.quaternion.copy(o.quaternion); grp.scale.copy(o.scale);
    for (let i = 0; i < k; i++) {
      const b = new THREE.BufferGeometry();
      for (const a of ['position', 'normal', 'uv']) {
        const at = g.attributes[a]; if (!at) continue;
        b.setAttribute(a, new THREE.BufferAttribute(at.array.slice(i * 36 * at.itemSize, (i + 1) * 36 * at.itemSize), at.itemSize));
      }
      b.userData.closed = true;
      b.computeBoundingBox();
      const c = b.boundingBox.getCenter(new THREE.Vector3());
      const m = new THREE.Mesh(b, o.material); m.name = `box ${i} @ ${c.x.toFixed(2)}, ${c.y.toFixed(2)}, ${c.z.toFixed(2)}`;
      Object.assign(m.userData, o.userData); grp.add(m);
    }
    o.parent.add(grp); o.parent.remove(o);
  }
  return list.length;
}
