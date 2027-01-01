// PlantKit: growers — one per species, from a seed to trunk, branches and foliage (used by growPlant in plantkit.js)
import { Geo, V, card, dirAt, limb, perp, tube, tuft } from './geometry.js';

/* ---------------- growers ---------------- */
// sway in metres at full wind for a point at height y of a tree H tall, plus how far out along a branch it is
const swayAt = (y, H, out = 0) => 0.035 * H * Math.pow(Math.max(0, y) / H, 1.6) + out * 0.08;

const GROW = {
  spruce(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), R0 = H * 0.017, lean = V((r() - 0.5) * 0.02, 1, (r() - 0.5) * 0.02).normalize();
    const trunk = []; for (let i = 0; i <= 10; i++) trunk.push(lean.clone().multiplyScalar(H * i / 10));
    tube(bark, trunk, trunk.map((_, i) => R0 * (1 - i / 10) + 0.02), Math.max(5, Math.round(9 * d)), (t) => [swayAt(t * H, H), 0, r()]);
    const cb = H * (0.08 + r() * 0.06), step = 0.55 / Math.max(0.6, d); let rot = r() * 6;
    for (let y = cb; y < H - 0.4; y += step * (0.85 + r() * 0.3)) {
      const rel = (y - cb) / (H - cb), L = Math.min(5, (H - y) * 0.36 + 0.4) * (0.85 + r() * 0.3), n = 4 + Math.floor(r() * 2);
      rot += 0.9;
      for (let k = 0; k < n; k++) {
        const yaw = rot + k / n * 6.283 + (r() - 0.5) * 0.4, pitch = -0.25 + rel * 0.55 + (r() - 0.5) * 0.15;
        const p0 = lean.clone().multiplyScalar(y), d0 = dirAt(yaw, pitch);
        const pts = limb(p0, d0, L, 3, V(0, -1, 0), 0.18 * (1 - rel));
        const tip = pts[pts.length - 1], w = (t) => [swayAt(y, H, t * L), 0, r()];
        if (d >= 0.75 || L > 1.6) tube(bark, pts, pts.map((_, i) => 0.06 * (1 - i / pts.length) * (0.5 + 0.5 * (1 - rel)) + 0.01), 3, w);
        // hanging sprays along the outer two thirds, one lying along the branch, one hanging below it
        const sp = Math.max(0.4, 0.5 / Math.max(0.6, d));
        for (let s = L * 0.2; s < L; s += sp) {
          const t = s / L, c = pts[0].clone().lerp(tip, t), side = perp(d0), nrm = V(d0.x, 0.35, d0.z).normalize(), size = 1.3 + 0.8 * (1 - rel);
          card(leaf, c.clone().addScaledVector(d0, -size * 0.3), d0, side, size * 0.9, size * 1.1, nrm, [swayAt(y, H, s), 1, r()]);
          card(leaf, c.clone().add(V(0, 0.1, 0)), V(d0.x * 0.4, -1, d0.z * 0.4).normalize(), side, size * 0.8, size * 0.9, nrm, [swayAt(y, H, s), 1, r()]);
        }
      }
    }
    for (let k = 0; k < 3; k++) card(leaf, lean.clone().multiplyScalar(H - 1.4), V(0, 1, 0), dirAt(k * 2.1, 0), 0.9, 1.6, V(0, 1, 0), [swayAt(H, H), 1, r()]);
    return { bark, leaf, H, R: H * 0.2, crown: V(0, H * 0.45, 0) };
  },
  pine(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), R0 = H * 0.016, trunk = [];
    let p = V(), dir = V((r() - 0.5) * 0.06, 1, (r() - 0.5) * 0.06).normalize();
    for (let i = 0; i <= 12; i++) { trunk.push(p.clone()); if (i % 4 === 3) dir.add(V((r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.12)).normalize(); p = p.clone().addScaledVector(dir, H * 0.92 / 12); }
    tube(bark, trunk, trunk.map((_, i) => R0 * (1 - i / 13) + 0.03), Math.max(5, Math.round(9 * d)), (t) => [swayAt(t * H, H), 0, r()]);
    const top = trunk[trunk.length - 1], crownC = V(top.x, H * 0.8, top.z);
    for (let i = 1; i < 5; i++) { const y = H * (0.15 + i * 0.1), at = trunk[Math.round(y / H * 12)]; tube(bark, [at, at.clone().add(dirAt(r() * 6.28, -0.2).multiplyScalar(0.4))], [0.05, 0.02], 3, () => [swayAt(y, H), 0, 0]); }   // dead stubs
    const nb = 6 + Math.floor(r() * 4);
    const clump = (c, rad, n, out) => { for (let k = 0; k < n; k++) { const nd = dirAt(r() * 6.28, (r() - 0.3) * 1.2), p = c.clone().addScaledVector(nd, rad * r() * 0.6), sz = 1.3 + r() * 0.7; tuft(leaf, p, sz, p.clone().sub(crownC).add(V(0, 1.2, 0)).normalize(), [swayAt(c.y, H, out), 1, r()], r); } };
    for (let k = 0; k < nb; k++) {
      const y = H * (0.6 + 0.35 * (k / nb)) , at = trunk[Math.min(12, Math.round(y / H * 12))], yaw = r() * 6.28, L = H * (0.18 + 0.12 * r()) * (1 - (k / nb) * 0.5);
      const pts = limb(at, dirAt(yaw, 0.5 + r() * 0.5), L, 4, V(0, 1, 0), 0.25);
      tube(bark, pts, pts.map((_, i) => 0.11 * (1 - i / 5) + 0.02), 4, (t) => [swayAt(y, H, t * L), 0, r()]);
      for (let s = 0; s < 3; s++) {
        const a0 = pts[2 + (s % 3)], sub = limb(a0, dirAt(yaw + (r() - 0.5) * 1.8, 0.3 + r() * 0.4), L * 0.45, 2, V(0, 1, 0), 0.3);
        if (d >= 0.75) tube(bark, sub, [0.05, 0.03, 0.015], 3, (t) => [swayAt(a0.y, H, L * 0.5 + t * L * 0.4), 0, r()]);
        clump(sub[2], 1.2, Math.round(5 * Math.min(1.3, d)), L);
      }
      clump(pts[pts.length - 1], 1.4, Math.round(6 * Math.min(1.3, d)), L);
    }
    clump(top, 1.3, 8, 0);
    return { bark, leaf, H, R: H * 0.22, crown: crownC };
  },
  birch(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), R0 = H * 0.012, trunk = [];
    const bend = V((r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8);
    for (let i = 0; i <= 10; i++) { const t = i / 10; trunk.push(V(bend.x * Math.sin(t * Math.PI), H * t, bend.z * Math.sin(t * Math.PI))); }
    tube(bark, trunk, trunk.map((_, i) => R0 * (1 - i / 11) + 0.02), Math.max(5, Math.round(8 * d)), (t) => [swayAt(t * H, H), 0, r()], 0.8, 2.4);
    const crownC = V(0, H * 0.62, 0), nb = Math.round(16 * Math.min(1.2, d) + r() * 6);
    for (let k = 0; k < nb; k++) {
      const y = H * (0.3 + 0.62 * k / nb), at = trunk[Math.round(y / H * 10)], rel = (y - H * 0.3) / (H * 0.7);
      const yaw = k * 2.4 + r() * 0.6, L = (H * 0.32 * (1 - rel * 0.75) + 1) * (0.8 + 0.4 * r());
      const pts = limb(at, dirAt(yaw, 0.75 + r() * 0.25), L, 4, V(0, -1, 0), 0.22);
      tube(bark, pts, pts.map((_, i) => 0.06 * (1 - i / 5) + 0.012), 3, (t) => [swayAt(y, H, t * L), 0, r()], 0.8, 2.4);
      for (let s = 0.15; s < 1.0; s += 0.07 / Math.max(0.6, d)) {
        const i0 = Math.min(pts.length - 2, Math.floor(s * (pts.length - 1))), c = pts[i0].clone().lerp(pts[i0 + 1], s * (pts.length - 1) - i0).add(V((r() - 0.5) * 1.2, (r() - 0.5) * 0.6, (r() - 0.5) * 1.2));
        const nrm = c.clone().sub(crownC).normalize(), side = perp(V(0, -1, 0)).applyAxisAngle(V(0, 1, 0), r() * 6.28), sz = 1.2 + r() * 0.6;
        if (r() < 0.55) card(leaf, c.clone().add(V(0, 0.3, 0)), V((r() - 0.5) * 0.4, -1, (r() - 0.5) * 0.4).normalize(), side, sz * 0.55, sz * 1.5, nrm, [swayAt(c.y, H, s * L), 1, r()]);
        else tuft(leaf, c, sz, nrm, [swayAt(c.y, H, s * L), 1, r()], r);
      }
    }
    return { bark, leaf, H, R: H * 0.25, crown: crownC };
  },
  oak(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), R0 = H * 0.034, crownC = V(0, H * 0.6, 0);
    const split = H * (0.22 + 0.1 * r()), trunk = [V(), V((r() - 0.5) * 0.3, split * 0.5, (r() - 0.5) * 0.3), V((r() - 0.5) * 0.4, split, (r() - 0.5) * 0.4)];
    tube(bark, trunk, [R0 * 1.25, R0, R0 * 0.85], Math.max(6, Math.round(10 * d)), (t) => [swayAt(t * split, H), 0, r()]);
    const grow = (p0, dir, L, rad, lvl, out) => {
      const pts = limb(p0, dir, L, 3, V(0, 1, 0), 0.12 + lvl * 0.04);
      tube(bark, pts, pts.map((_, i) => rad * (1 - i / 4 * 0.55)), Math.max(3, Math.round((7 - lvl * 2) * d)), (t) => [swayAt(p0.y, H, out + t * L), 0, r()]);
      const end = pts[pts.length - 1];
      if (lvl >= 2 || rad < 0.05) {                                    // leaf clusters at the twig ends
        const n = Math.round(6 * Math.min(1.3, d));
        for (let k = 0; k < n; k++) {
          const nd = dirAt(r() * 6.28, (r() - 0.3) * 1.4), c = end.clone().addScaledVector(nd, r() * 2.2), sz = 2.2 + r() * 1.0;
          tuft(leaf, c, sz, c.clone().sub(crownC).add(V(0, H * 0.15, 0)).normalize(), [swayAt(c.y, H, out + L), 1, r()], r);
        }
        return;
      }
      const kids = 2 + Math.floor(r() * 2);
      for (let k = 0; k < kids; k++) {
        const nd = dir.clone().applyAxisAngle(perp(dir), (r() - 0.5) * 1.3).applyAxisAngle(V(0, 1, 0), (k - (kids - 1) / 2) * 1.0 + (r() - 0.5) * 0.4);
        nd.y = Math.max(-0.2, nd.y); nd.normalize();
        grow(end, nd, L * (0.6 + r() * 0.2), rad * 0.55, lvl + 1, out + L);
      }
      // a few twig clusters along the limb too, to fill the crown
      if (lvl >= 1) for (let k = 0; k < 3; k++) { const c = pts[1 + (k % 3)].clone().add(V((r() - 0.5) * 1.5, (r() - 0.5), (r() - 0.5) * 1.5)), sz = 2.0 + r() * 0.8; tuft(leaf, c, sz, c.clone().sub(crownC).add(V(0, H * 0.15, 0)).normalize(), [swayAt(c.y, H, out), 1, r()], r); }
    };
    const limbs = 3 + Math.floor(r() * 3), top = trunk[2];
    for (let k = 0; k < limbs; k++) grow(top, dirAt(k / limbs * 6.28 + r() * 0.5, 0.5 + r() * 0.45), H * (0.3 + 0.1 * r()), R0 * 0.6, 0, 0);
    return { bark, leaf, H, R: H * 0.45, crown: crownC };
  },
  palm(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), lean = (r() - 0.5) * 0.25, ly = r() * 6.28, trunk = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; trunk.push(V(Math.sin(ly) * lean * H * t * t, H * t, Math.cos(ly) * lean * H * t * t)); }
    tube(bark, trunk, trunk.map((_, i) => (i === 0 ? 0.48 : 0.34 - 0.04 * i / 12)), Math.max(6, Math.round(10 * d)), (t) => [swayAt(t * H, H) * 1.3, 0, r()], 0.7, 1.4);
    const top = trunk[12], crownC = top.clone().add(V(0, 0.5, 0));
    // a frond: a ribbon along an arching rachis, folded in a shallow V (two halves)
    const frond = (yaw, pitch, L, dead) => {
      const n = Math.max(5, Math.round(9 * d)), dir = dirAt(yaw, pitch), pts = limb(top.clone().add(V(0, 0.3, 0)), dir, L, n, V(0, -1, 0), dead ? 0.1 : 0.32);
      const uv0 = dead ? 0.5 : 0;
      for (const side of [-1, 1]) {
        const b = leaf.count;
        for (let i = 0; i <= n; i++) {
          const p = pts[i], t = i / n, tg = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), sd = perp(tg), up = tg.clone().cross(sd).normalize();
          if (up.y < 0) up.negate();
          const w = 0.5 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.95) + 0.06, fold = sd.clone().multiplyScalar(side * w).addScaledVector(up, w * 0.35), wind = [swayAt(H, H) * 1.2 + t * L * 0.05, 0.6 + t * 0.4, r()];
          const nrm = up.clone().add(V(0, 0.5, 0)).normalize();
          leaf.vert(p, nrm, uv0 + 0.25, t, wind); leaf.vert(p.clone().add(fold), nrm, uv0 + 0.25 + side * 0.25, t, wind);
        }
        for (let i = 0; i < n; i++) { const a = b + i * 2; leaf.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
    };
    const nf = Math.round(24 + r() * 8);
    for (let k = 0; k < nf; k++) frond(k * 2.4 + r() * 0.3, 1.1 - 1.3 * (k / nf) + (r() - 0.5) * 0.2, 4 + r() * 1.5, false);
    for (let k = 0; k < 10; k++) frond(k * 0.63 + r() * 0.3, -1.25 + (r() - 0.5) * 0.25, 2.8 + r(), true);      // the dry skirt
    return { bark, leaf, H: H + 2.5, R: 5.5, crown: crownC };
  },
  acacia(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), R0 = 0.16 + H * 0.02, split = 1.2 + r() * 1.2, top = H - 0.6, crownC = V(0, top, 0);
    tube(bark, [V(), V((r() - 0.5) * 0.3, split, (r() - 0.5) * 0.3)], [R0, R0 * 0.85], Math.max(5, Math.round(8 * d)), (t) => [swayAt(t * split, H), 0, r()]);
    const base = V(0, split, 0), limbs = 3 + Math.floor(r() * 3), CR = H * (0.85 + r() * 0.3);
    for (let k = 0; k < limbs; k++) {
      const yaw = k / limbs * 6.28 + r() * 0.6, out = CR * (0.35 + r() * 0.35), end = V(Math.sin(yaw) * out, top - 0.5 - r() * 0.8, Math.cos(yaw) * out);
      const mid = base.clone().lerp(end, 0.5).add(V(0, -0.4, 0)), pts = [base.clone(), base.clone().lerp(mid, 0.5), mid, mid.clone().lerp(end, 0.5), end];
      tube(bark, pts, pts.map((_, i) => R0 * 0.6 * (1 - i / 5)), Math.max(3, Math.round(5 * d)), (t) => [swayAt(split + t * (top - split), H), 0, r()]);
      for (let s = 0; s < 3; s++) { const e2 = end.clone().add(V((r() - 0.5) * CR * 0.5, 0.3 + r() * 0.4, (r() - 0.5) * CR * 0.5)); tube(bark, [end, e2], [R0 * 0.2, 0.02], 3, () => [swayAt(top, H, 1), 0, r()]); }
    }
    // the flat umbrella: overlapping, almost horizontal leaf cards in a thin layer
    const n = Math.round(130 * Math.min(1.3, d) * (CR / 8));
    for (let k = 0; k < n; k++) {
      const a = r() * 6.28, rr = Math.sqrt(r()) * CR, y = top + (r() - 0.5) * 1.5 - (rr / CR) ** 2 * 0.8, c = V(Math.sin(a) * rr, y, Math.cos(a) * rr), sz = 1.6 + r() * 0.8;
      const nd = V((r() - 0.5) * 1.4, 1, (r() - 0.5) * 1.4).normalize(), side = perp(nd), ax = nd.clone().cross(side).normalize();   // a layer about 1.5 m thick, the cards tilted every way
      card(leaf, c.clone().addScaledVector(ax, -sz / 2), ax, side, sz, sz, V(c.x / CR * 0.5, 1, c.z / CR * 0.5).normalize(), [swayAt(y, H, rr * 0.3), 1, r()]);
    }
    return { bark, leaf, H: H + 0.4, R: CR, crown: crownC };
  },
  juniper(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), crownC = V(0, H * 0.5, 0), W = H * (0.25 + r() * 0.35), stems = 4 + Math.floor(r() * 4);
    for (let k = 0; k < stems; k++) {
      const yaw = r() * 6.28, top = V(Math.sin(yaw) * W * 0.5, H * (0.7 + r() * 0.3), Math.cos(yaw) * W * 0.5);
      tube(bark, [V(Math.sin(yaw) * 0.08, 0, Math.cos(yaw) * 0.08), top.clone().multiplyScalar(0.5), top], [0.06, 0.04, 0.01], 3, (t) => [swayAt(t * top.y, H), 0, r()]);
    }
    const n = Math.round(26 * Math.min(1.3, d) * H / 3);
    for (let k = 0; k < n; k++) {
      const a = r() * 6.28, y = H * (0.08 + 0.9 * r()), rr = W * Math.sqrt(1 - ((y - H * 0.5) / (H * 0.55)) ** 2) * (0.5 + 0.5 * r()), c = V(Math.sin(a) * rr, y, Math.cos(a) * rr);
      tuft(leaf, c, 0.6 + r() * 0.5, c.clone().sub(crownC).add(V(0, H * 0.2, 0)).normalize(), [swayAt(y, H), 1, r()], r);
    }
    return { bark, leaf, H, R: W + 0.4, crown: crownC };
  },
  saltbush(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), W = H * (0.9 + r() * 0.6), crownC = V(0, H * 0.3, 0), n = Math.round(34 * Math.min(1.3, d));
    for (let k = 0; k < n; k++) {
      const a = r() * 6.28, e = r() * 1.4, c = V(Math.sin(a) * Math.cos(e) * W, Math.sin(e) * H * 0.9 + 0.05, Math.cos(a) * Math.cos(e) * W).multiplyScalar(0.55 + 0.45 * r());
      tuft(leaf, c, 0.5 + r() * 0.4, c.clone().sub(crownC).add(V(0, 0.3, 0)).normalize(), [swayAt(c.y, H) + 0.03, 1, r()], r);
    }
    return { bark, leaf, H, R: W + 0.3, crown: crownC };
  },
  // a shrub of many stems from one base, arching outwards; leaf tufts along the upper two thirds (hazel, creosote)
  hazel(r, H, d) { return stemShrub(r, H, d, { stems: [7, 14], spread: 0.55, arch: 0.18, tuft: [0.9, 0.6], fill: 1, rad: 0.035 }); },
  creosote(r, H, d) { return stemShrub(r, H, d, { stems: [12, 22], spread: 0.45, arch: 0.02, tuft: [0.5, 0.35], fill: 0.55, rad: 0.015 }); },
  // dense rounded crowns of twiggy, thorny stems (hawthorn: a short trunk; blackthorn and desert thorn: a low thicket)
  hawthorn(r, H, d) { return thicket(r, H, d, { trunk: H * 0.35, width: 0.75, n: 60, tuft: [1.0, 0.6], rad: 0.09 }); },
  blackthorn(r, H, d) { return thicket(r, H, d, { trunk: 0, width: 1.1, n: 46, tuft: [0.8, 0.5], rad: 0.035 }); },
  thornbush(r, H, d) { return thicket(r, H, d, { trunk: 0, width: 1.0, n: 26, tuft: [0.6, 0.4], rad: 0.03 }); },
  // dwarf shrubs: a low mound of leafy tufts (bilberry carpets, heather cushions)
  blueberry(r, H, d) { return mound(r, H, d, { width: 1.6, n: 22, tuft: [0.35, 0.2] }); },
  heather(r, H, d) { return mound(r, H, d, { width: 1.3, n: 20, tuft: [0.4, 0.25] }); },
  fern(r, H, d) {                                                       // bracken: fronds rising from the ground, bending out almost level
    const leaf = new Geo(), n = 6 + Math.floor(r() * 6), crownC = V(0, H * 0.5, 0);
    for (let k = 0; k < n; k++) {
      const yaw = k / n * 6.28 + (r() - 0.5) * 0.6, L = H * (0.9 + r() * 0.5), steps = Math.max(4, Math.round(7 * d));
      const pts = limb(V((r() - 0.5) * 0.15, 0, (r() - 0.5) * 0.15), dirAt(yaw, 1.15 - r() * 0.3), L, steps, V(Math.sin(yaw), -0.6, Math.cos(yaw)).normalize(), 0.55);
      ribbon(leaf, pts, (t) => 0.32 * L * Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.92) + 0.03, (t) => [0.04 * L * t, 0.4 + 0.6 * t, r()], 0.5, true);
    }
    return { bark: new Geo(), leaf, H, R: H * 1.1, crown: crownC };
  },
  spinifex(r, H, d) {                                                   // a hummock: crossed fans of spiky blades, densest in a ring
    const leaf = new Geo(), W = H * (1.4 + r() * 0.8), n = Math.round(14 * Math.min(1.3, d)), crownC = V(0, H * 0.4, 0);
    for (let k = 0; k < n; k++) {
      const a = r() * 6.28, rr = W * 0.5 * Math.sqrt(0.25 + 0.75 * r()), c = V(Math.sin(a) * rr, 0, Math.cos(a) * rr), yaw = r() * 6.28, sz = H * (0.8 + r() * 0.4);
      for (let q = 0; q < 2; q++) card(leaf, c, V(0, 1, 0), dirAt(yaw + q * 1.57, 0), sz * 1.2, sz, V(c.x, W * 0.5, c.z).normalize(), [0.03 * sz, 0.4, r()]);
    }
    return { bark: new Geo(), leaf, H, R: W * 0.6, crown: crownC };
  },
  mugo(r, H, d) {                                                       // a creeping pine: stems along the ground turning up, needle tufts at the ends
    const bark = new Geo(), leaf = new Geo(), W = H * (1.4 + r() * 0.8), stems = 8 + Math.floor(r() * 7), crownC = V(0, H * 0.5, 0);
    for (let k = 0; k < stems; k++) {
      const yaw = k / stems * 6.28 + (r() - 0.5) * 0.7, out = W * (0.15 + r() * 0.3), base = V(Math.sin(yaw) * 0.1, 0.05, Math.cos(yaw) * 0.1);
      const knee = V(Math.sin(yaw) * out, 0.15 + r() * 0.25, Math.cos(yaw) * out), tip = knee.clone().add(V(Math.sin(yaw) * 0.4, H * (0.6 + r() * 0.4), Math.cos(yaw) * 0.4));
      const pts = [base, base.clone().lerp(knee, 0.5).add(V(0, 0.1, 0)), knee, knee.clone().lerp(tip, 0.5), tip];
      tube(bark, pts, [0.06, 0.05, 0.04, 0.03, 0.012], 4, (t) => [swayAt(t * H, H) * 0.6, 0, r()]);
      // needles all along: on the creeping part too, so the thicket is green down to the ground
      for (let q = 0; q < Math.round(12 * Math.min(1.3, d)); q++) {
        const t = r(), c = (t < 0.4 ? base.clone().lerp(knee, 0.3 + t / 0.4 * 0.7) : knee.clone().lerp(tip, (t - 0.4) / 0.6)).add(V((r() - 0.5) * 0.7, (r() - 0.2) * 0.4, (r() - 0.5) * 0.7));
        tuft(leaf, c, 0.9 + r() * 0.5, c.clone().sub(crownC).add(V(0, 1, 0)).normalize(), [swayAt(c.y, H) * 0.6, 1, r()], r);
      }
    }
    return { bark, leaf, H, R: W * 0.8, crown: crownC };
  },
  saguaro(r, H, d) {                                                    // a ribbed column with arms that grow out and turn up; flowers at the tips
    const bark = new Geo(), leaf = new Geo(), R = 0.28 + H * 0.012, segs = Math.max(16, Math.round(32 * d)), crownC = V(0, H * 0.6, 0);
    const col = []; for (let i = 0; i <= 12; i++) { const t = i / 12; col.push(V(0, H * t, 0)); }
    tube(bark, col, col.map((_, i) => R * (i === 12 ? 0.55 : i === 11 ? 0.9 : 1)), segs, (t) => [0.004 * H * t, 0, r()], 0.25, 0.8, 16, 0.14);
    const arms = H < 5.5 || r() < 0.15 ? 0 : 1 + Math.floor(r() * Math.min(4, (H - 5.5) / 1.5 + 1));   // the first arms come late; some saguaros never grow any
    const tips = [col[12]];
    for (let k = 0; k < arms; k++) {
      const yaw = k * 2.3 + r() * 0.8, y0 = H * (0.35 + r() * 0.3), out = R * 2.4 + r() * 0.7, up = H * (0.25 + r() * 0.3), ar = R * (0.65 + r() * 0.15);
      const dir = V(Math.sin(yaw), 0, Math.cos(yaw)), p0 = V(0, y0, 0);
      const pts = [p0.clone().addScaledVector(dir, R * 0.5), p0.clone().addScaledVector(dir, out * 0.6).add(V(0, 0.05, 0)), p0.clone().addScaledVector(dir, out).add(V(0, out * 0.4, 0)),
        p0.clone().addScaledVector(dir, out * 1.05).add(V(0, out * 0.4 + up * 0.5, 0)), p0.clone().addScaledVector(dir, out * 1.05).add(V(0, out * 0.4 + up, 0))];
      tube(bark, pts, pts.map((_, i) => ar * (i === 4 ? 0.55 : 1)), Math.max(12, Math.round(24 * d)), () => [0.004 * H, 0, r()], 0.25, 0.8, 14, 0.14);
      tips.push(pts[4]);
    }
    for (const t of tips) for (let q = 0; q < 2; q++) card(leaf, t.clone().add(V(0, -0.05, 0)), V(0, 1, 0), dirAt(q * 1.57 + r(), 0), 0.45, 0.25, V(0, 1, 0), [0.004 * H, 0.2, r()]);
    return { bark, leaf, H, R: 1.8, crown: crownC };
  },
  larch(r, H, d) {                                                      // a narrow, airy cone: level branches in a loose spiral, upturned tips, sprays of short shoots
    const bark = new Geo(), leaf = new Geo(), R0 = H * 0.016, lean = V((r() - 0.5) * 0.03, 1, (r() - 0.5) * 0.03).normalize(), crownC = V(0, H * 0.55, 0);
    const trunk = []; for (let i = 0; i <= 10; i++) trunk.push(lean.clone().multiplyScalar(H * i / 10));
    tube(bark, trunk, trunk.map((_, i) => R0 * (1 - i / 10) + 0.02), Math.max(5, Math.round(9 * d)), (t) => [swayAt(t * H, H), 0, r()]);
    const cb = H * (0.18 + r() * 0.12), step = 0.42 / Math.max(0.6, d); let rot = r() * 6;
    for (let y = cb; y < H - 0.5; y += step * (0.7 + r() * 0.6)) {
      const rel = (y - cb) / (H - cb), L = Math.min(5.5, (H - y) * 0.3 + 0.5) * (0.75 + r() * 0.5);
      rot += 2.4;                                                       // a loose spiral, not whorls
      const yaw = rot + (r() - 0.5) * 0.5, d0 = dirAt(yaw, -0.18 + rel * 0.45 + (r() - 0.5) * 0.2), p0 = lean.clone().multiplyScalar(y);
      const pts = limb(p0, d0, L, 4, V(0, 1, 0), 0.12), w = (t) => [swayAt(y, H, t * L), 0, r()];
      if (d >= 0.75 || L > 1.6) tube(bark, pts, pts.map((_, i) => 0.055 * (1 - i / pts.length) * (0.5 + 0.5 * (1 - rel)) + 0.01), 3, w);
      // sprays along the outer three quarters: one along the branch, one crossing it (the crown stays see-through)
      const sp = Math.max(0.4, 0.5 / Math.max(0.6, d));
      for (let s = L * 0.2; s < L; s += sp) {
        const i0 = Math.min(pts.length - 2, Math.floor(s / L * (pts.length - 1))), c = pts[i0].clone().lerp(pts[i0 + 1], s / L * (pts.length - 1) - i0), side = perp(d0), size = 1.5 + 0.9 * (1 - rel);
        const nrm = c.clone().sub(crownC).add(V(0, 1, 0)).normalize(), wd = [swayAt(c.y, H, s), 1, r()];
        card(leaf, c.clone().addScaledVector(d0, -size * 0.35), d0, side, size, size * 1.1, nrm, wd);
        card(leaf, c.clone().addScaledVector(d0, -size * 0.35), d0, d0.clone().cross(side).normalize(), size * 0.8, size * 1.1, nrm, wd);
      }
    }
    for (let k = 0; k < 3; k++) card(leaf, lean.clone().multiplyScalar(H - 1.2), V(0, 1, 0), dirAt(k * 2.1, 0), 0.7, 1.4, V(0, 1, 0), [swayAt(H, H), 1, r()]);
    return { bark, leaf, H, R: H * 0.17, crown: crownC };
  },
  // a low, spreading shrub of thin stems lying out from the base, small leaf tufts along them
  dwarfbirch(r, H, d) { return stemShrub(r, H, d, { stems: [8, 16], spread: 0.95, arch: 0.3, tuft: [0.28, 0.2], fill: 1.4, rad: 0.008, wide: 1.6 }); },
  stipa(r, H, d) {                                                      // a tussock: crossed cards bending from the base, the awns swing in the wind
    const leaf = new Geo(), n = Math.round(6 * Math.min(1.3, d)) + 2, crownC = V(0, H * 0.5, 0);
    for (let k = 0; k < n; k++) {
      const yaw = k / n * Math.PI + (r() - 0.5) * 0.4, side = dirAt(yaw, 0), ax = V(0, 1, 0).addScaledVector(side.clone().cross(V(0, 1, 0)), (r() - 0.5) * 0.3).normalize();
      bendCard(leaf, V((r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.06), ax, side, H * 0.9, H, V(side.z, 0.8, -side.x).normalize(), [0, 0.1, r()], [0.07 * H, 0.9, r()]);
    }
    return { bark: new Geo(), leaf, H, R: H * 0.5, crown: crownC };
  },
  baobab(r, H, d) {                                                     // a bottle trunk and a sparse crown of thick crooked branches like roots
    const bark = new Geo(), leaf = new Geo(), R0 = 0.35 + H * 0.085, split = H * (0.42 + r() * 0.15), crownC = V(0, H * 0.82, 0);
    const lean = V((r() - 0.5) * 0.1, 1, (r() - 0.5) * 0.1).normalize(), trunk = [], rads = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; trunk.push(lean.clone().multiplyScalar(split * t)); rads.push(R0 * (i === 0 ? 1.12 : 1 + 0.06 * Math.sin(t * Math.PI * 0.9) - 0.42 * Math.pow(t, 2.2))); }
    tube(bark, trunk, rads, Math.max(10, Math.round(18 * d)), (t) => [swayAt(t * split, H) * 0.2, 0, r()], 1.4, 2.4);
    const top = trunk[8], limbs = 5 + Math.floor(r() * 4), Rt = rads[8];
    const ends = (p, dir, L, rad, lvl) => {
      const pts = limb(p, dir, L, 4, V(0, 1, 0), lvl ? 0.22 : 0.07);
      tube(bark, pts, pts.map((_, i) => rad * (1 - i / 5 * 0.6)), Math.max(4, Math.round((9 - lvl * 3) * d)), (t) => [swayAt(p.y, H, t * L) * 0.4, 0, r()], 0.9, 1.8);
      const end = pts[pts.length - 1];
      if (lvl >= 1) {                                                   // a sparse cluster of leaves at the twig ends
        for (let k = 0; k < Math.round(3 * Math.min(1.3, d)); k++) { const c = end.clone().add(V((r() - 0.5) * 1.6, r() * 0.9, (r() - 0.5) * 1.6)), sz = 1.6 + r() * 0.8; tuft(leaf, c, sz, c.clone().sub(crownC).add(V(0, 2, 0)).normalize(), [swayAt(c.y, H, L) * 0.5, 1, r()], r); }
        return;
      }
      for (let k = 0; k < 2 + Math.floor(r() * 2); k++) { const nd = dir.clone().applyAxisAngle(V(0, 1, 0), (r() - 0.5) * 1.6); nd.y = Math.max(0.05, nd.y + 0.1 + r() * 0.25); nd.normalize(); ends(end, nd, L * (0.45 + r() * 0.2), rad * 0.45, lvl + 1); }
    };
    for (let k = 0; k < limbs; k++) {
      const yaw = k / limbs * 6.28 + (r() - 0.5) * 0.5, d0 = dirAt(yaw, 0.08 + r() * 0.3), p0 = top.clone().addScaledVector(V(d0.x, 0, d0.z).normalize(), Rt * 0.5).add(V(0, -0.2, 0));
      ends(p0, d0, H * (0.22 + r() * 0.14), Rt * (0.32 + r() * 0.12), 0);
    }
    return { bark, leaf, H, R: Math.max(R0 + 1, H * 0.42), crown: crownC };
  },
  reed(r, H, d) {                                                       // a stand: crossed cards of stems bending from the base, densest in the middle
    const leaf = new Geo(), W = 0.4 + r() * 0.7, n = Math.round(9 * Math.min(1.3, d) * (0.6 + W)), crownC = V(0, H * 0.6, 0);
    for (let k = 0; k < n; k++) {
      const a = r() * 6.28, rr = W * Math.sqrt(r()), c = V(Math.sin(a) * rr, 0, Math.cos(a) * rr), yaw = r() * 6.28, h = H * (0.75 + 0.3 * r()) * (1 - 0.25 * rr / W);
      for (let q = 0; q < 2; q++) {
        const side = dirAt(yaw + q * 1.57, 0), ax = V((r() - 0.5) * 0.12, 1, (r() - 0.5) * 0.12).normalize();
        bendCard(leaf, c, ax, side, h * 0.38, h, V(c.x, W, c.z).normalize(), [0, 0.1, r()], [0.05 * h, 0.7, r()]);
      }
    }
    return { bark: new Geo(), leaf, H, R: W + H * 0.2, crown: crownC };
  },
  coconut(r, H, d) {                                                    // a slender ringed trunk curving and leaning; drooping feather leaves; coconuts below the crown
    const bark = new Geo(), leaf = new Geo(), lean = 0.18 + r() * 0.3, ly = r() * 6.28, trunk = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14, k = lean * H * (0.6 * t * t + 0.4 * t) - lean * H * 0.25 * t * t * t; trunk.push(V(Math.sin(ly) * k, H * t * (1 - lean * 0.15), Math.cos(ly) * k)); }   // a bow: leans out, the top turns back up
    tube(bark, trunk, trunk.map((_, i) => (i === 0 ? 0.3 : 0.19 - 0.03 * i / 14)), Math.max(6, Math.round(9 * d)), (t) => [swayAt(t * H, H) * 1.5, 0, r()], 0.6, 1.4);
    const top = trunk[14], crownC = top.clone().add(V(0, 0.3, 0));
    const frond = (yaw, pitch, L) => {
      const n = Math.max(5, Math.round(9 * d)), dir = dirAt(yaw, pitch), pts = limb(top.clone().add(V(0, 0.2, 0)), dir, L, n, V(0, -1, 0), 0.42);
      for (const side of [-1, 1]) {
        const b = leaf.count;
        for (let i = 0; i <= n; i++) {
          const p = pts[i], t = i / n, tg = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), sd = perp(tg), up = tg.clone().cross(sd).normalize();
          if (up.y < 0) up.negate();
          const w = 0.75 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.95) + 0.06, fold = sd.clone().multiplyScalar(side * w).addScaledVector(up, -w * 0.6), wind = [swayAt(H, H) * 1.4 + t * L * 0.06, 0.7 + t * 0.3, r()];
          const nrm = up.clone().add(V(0, 0.5, 0)).normalize();
          leaf.vert(p, nrm, 0.25, t, wind); leaf.vert(p.clone().add(fold), nrm, 0.25 + side * 0.25, t, wind);
        }
        for (let i = 0; i < n; i++) { const a = b + i * 2; leaf.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
    };
    const nf = Math.round(24 + r() * 6);
    for (let k = 0; k < nf; k++) frond(k * 2.4 + r() * 0.3, 0.9 - 1.5 * (k / nf) + (r() - 0.5) * 0.2, 4.6 + r() * 1.6);
    for (let k = 0; k < 3; k++) card(leaf, top.clone().add(V(0, -1.1, 0)), V(0, 1, 0), dirAt(k * 2.1 + r(), 0), 1.2, 1.2, V(0, 1, 0), [swayAt(H, H), 0.2, r()], [0.5, 0.2, 1, 0.8]);   // the coconuts
    return { bark, leaf, H: top.y + 2, R: 6, crown: crownC };
  },
  banana(r, H, d) {                                                     // a clump: a false stem with a crown of paddle leaves, and a few shorter shoots around it
    const bark = new Geo(), leaf = new Geo(), crownC = V(0, H * 0.75, 0), stems = [[V(), H]];
    for (let k = 0, n = Math.floor(r() * 3); k < n; k++) { const a = r() * 6.28, o = 0.4 + r() * 0.4; stems.push([V(Math.sin(a) * o, 0, Math.cos(a) * o), H * (0.35 + r() * 0.4)]); }
    for (const [base, h] of stems) {
      const top = base.clone().add(V((r() - 0.5) * 0.2, h * 0.62, (r() - 0.5) * 0.2)), R0 = 0.08 + h * 0.025;
      tube(bark, [base, base.clone().lerp(top, 0.5), top], [R0 * 1.15, R0, R0 * 0.8], Math.max(6, Math.round(8 * d)), (t) => [swayAt(t * h * 0.62, h) * 0.8, 0, r()], 0.4, 1.0);
      const nl = Math.round((8 + r() * 4) * Math.min(1.2, d) * (h / H + 0.3));
      for (let k = 0; k < nl; k++) {
        const L = h * (0.5 + r() * 0.15) + 0.4, pts = limb(top.clone().add(V(0, 0.1 * k / nl, 0)), dirAt(k * 2.4 + r() * 0.4, 1.25 - 0.9 * (k / nl) + (r() - 0.5) * 0.3), L, Math.max(4, Math.round(7 * d)), V(0, -1, 0), 0.25);
        ribbon(leaf, pts, (t) => (t < 0.18 ? 0.03 : 0.36 * L / 2.5 * Math.sin(Math.min(1, (t - 0.18) / 0.82 * 1.02) * Math.PI * 0.97) + 0.03), (t) => [swayAt(top.y, h) + 0.05 * L * t, 0.5 + 0.5 * t, r()], 0.5);
      }
    }
    return { bark, leaf, H: H * 1.05, R: H * 0.5, crown: crownC };
  },
  treefern(r, H, d) {                                                   // a slender fibrous trunk, a shuttlecock of fronds arching out from the top
    const bark = new Geo(), leaf = new Geo(), lean = V((r() - 0.5) * 0.15, 1, (r() - 0.5) * 0.15).normalize(), trunk = [];
    for (let i = 0; i <= 8; i++) trunk.push(lean.clone().multiplyScalar(H * i / 8).add(V(Math.sin(i * 0.9) * 0.04, 0, 0)));
    tube(bark, trunk, trunk.map((_, i) => 0.16 - 0.04 * i / 8 + (i === 0 ? 0.08 : 0)), Math.max(6, Math.round(8 * d)), (t) => [swayAt(t * H, H), 0, r()], 0.5, 1.0);
    const top = trunk[8], crownC = top.clone(), n = Math.round((12 + r() * 6) * Math.min(1.2, d));
    for (let k = 0; k < n; k++) {
      const L = 2 + H * 0.2 + r() * 1.2, pts = limb(top.clone(), dirAt(k * 2.4 + r() * 0.3, 0.9 - 0.7 * r()), L, Math.max(5, Math.round(8 * d)), V(0, -1, 0), 0.55);
      ribbon(leaf, pts, (t) => 0.28 * L * Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.92) + 0.03, (t) => [swayAt(top.y, H) + 0.04 * L * t, 0.4 + 0.6 * t, r()], 0.5, true);
    }
    return { bark, leaf, H: H + 1, R: 3 + H * 0.15, crown: crownC };
  },
  kapok(r, H, d) {                                                      // a straight trunk on plank buttresses, bare to high up; a wide flat crown in tiers
    const bark = new Geo(), leaf = new Geo(), R0 = 0.5 + H * 0.022, crownB = H * (0.62 + r() * 0.1), crownC = V(0, H * 0.85, 0), trunk = [];
    for (let i = 0; i <= 8; i++) trunk.push(V((r() - 0.5) * 0.15, crownB * i / 8, (r() - 0.5) * 0.15));
    tube(bark, trunk, trunk.map((_, i) => R0 * (1 - 0.35 * i / 8)), Math.max(8, Math.round(12 * d)), (t) => [swayAt(t * crownB, H) * 0.4, 0, r()], 1.0, 2.0);
    const nb = 4 + Math.floor(r() * 3);                                 // the buttresses: thin walls running down and out from the trunk
    for (let k = 0; k < nb; k++) {
      const a = k / nb * 6.28 + (r() - 0.5) * 0.4, dx = Math.sin(a), dz = Math.cos(a), out = R0 * (2.5 + r() * 2), up = 2.5 + r() * 3;
      for (let q = 0; q < 4; q++) { const f = q / 3, o = R0 * 0.6 + (out - R0 * 0.6) * (1 - f); tube(bark, [V(dx * R0 * 0.6, up * f + 0.3, dz * R0 * 0.6), V(dx * o, 0.02 + up * f * 0.15, dz * o)], [0.16, 0.1], 4, () => [0, 0, 0], 0.6, 1.2); }
    }
    const tiers = 2 + Math.floor(r() * 2);
    for (let tq = 0; tq < tiers; tq++) {
      const y = crownB + (H - crownB) * 0.3 * tq, nl = 4 + Math.floor(r() * 3);
      for (let k = 0; k < nl; k++) {
        const yaw = k / nl * 6.28 + tq * 0.7 + (r() - 0.5) * 0.4, L = H * (0.36 - 0.08 * tq) * (0.8 + 0.4 * r()), p0 = V(0, y, 0);
        const pts = limb(p0, dirAt(yaw, 0.12 + r() * 0.18), L, 4, V(0, 1, 0), 0.012);
        tube(bark, pts, pts.map((_, i) => R0 * 0.3 * (1 - i / 5 * 0.7)), Math.max(4, Math.round(6 * d)), (t) => [swayAt(y, H, t * L) * 0.5, 0, r()], 0.8, 1.6);
        for (let s2 = 0.25; s2 <= 1.0; s2 += 0.13 / Math.max(0.6, d)) {   // leaf clusters along the outer part, a flat layer on top
          const i0 = Math.min(pts.length - 2, Math.floor(s2 * (pts.length - 1))), c = pts[i0].clone().lerp(pts[i0 + 1], s2 * (pts.length - 1) - i0).add(V((r() - 0.5) * 2, 0.6 + r() * 1.2, (r() - 0.5) * 2)), sz = 2.4 + r() * 1.2;
          tuft(leaf, c, sz, c.clone().sub(crownC).add(V(0, 4, 0)).normalize(), [swayAt(c.y, H, s2 * L) * 0.6, 1, r()], r);
        }
      }
    }
    return { bark, leaf, H: H + 2, R: H * 0.4, crown: crownC };
  },
  opuntia(r, H, d) {                                                    // pads: each grows from the rim of another, in a loose fan
    const bark = new Geo(), leaf = new Geo(), crownC = V(0, H * 0.5, 0), pads = [];
    tube(bark, [V(), V(0, 0.25, 0)], [0.1, 0.08], 8, () => [0, 0, 0]);     // the woody base
    const grow = (base, yaw, tilt, s, lvl) => {
      const side = V(Math.cos(yaw), 0, -Math.sin(yaw)), up = V(0, Math.cos(tilt), 0).addScaledVector(side, Math.sin(tilt)).normalize(), h = 0.38 * s;   // leans in its own plane: a fan
      card(leaf, base, up, side, h * 0.8, h, side.clone().cross(up).normalize(), [0.01, 0.1, r()]);
      pads.push(1);
      if (lvl >= 4 || base.y + up.y * h > H) return;
      const kids = lvl === 0 ? 2 + (r() < 0.6 ? 1 : 0) : 1 + (r() < 0.75 ? 1 : 0);
      for (let k = 0; k < kids; k++) {
        const along = 0.7 + r() * 0.25, offs = (k - (kids - 1) / 2) * 0.35;
        grow(base.clone().addScaledVector(up, h * along).addScaledVector(side, offs * h * 0.9), yaw + (r() - 0.5) * 1.4, Math.max(-0.9, Math.min(1.2, tilt + (k - (kids - 1) / 2) * 0.8 + (r() - 0.5) * 0.8)), s * (0.85 + r() * 0.2), lvl + 1);
      }
    };
    grow(V(0, 0.2, 0), r() * 6.28, 0.1, 1 + H * 0.2, 0);
    return { bark, leaf, H, R: H * 0.7, crown: crownC };
  },
};
// shrubs from one base: straight stems fanning out and arching, tufts along them
function stemShrub(r, H, d, o) {
  const bark = new Geo(), leaf = new Geo(), crownC = V(0, H * 0.55, 0), n = o.stems[0] + Math.floor(r() * (o.stems[1] - o.stems[0]));
  for (let k = 0; k < n; k++) {
    const yaw = r() * 6.28, L = H * (0.75 + r() * 0.35) * (o.wide || 1), pts = limb(V((r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2), dirAt(yaw, 1.5 - o.spread * (0.4 + r() * 0.8)), L, 4, V(Math.sin(yaw), -0.3, Math.cos(yaw)).normalize(), o.arch);
    tube(bark, pts, pts.map((_, i) => o.rad * (1 - i / 5) + 0.006), 3, (t) => [swayAt(t * L, H) * 1.5, 0, r()]);
    const nt = Math.max(1, Math.round(4 * o.fill * Math.min(1.3, d) * (L / 2.5 + 0.5)));
    for (let q = 0; q < nt; q++) {
      const t = 0.35 + 0.65 * (q + r()) / nt, i0 = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1))), c = pts[i0].clone().lerp(pts[i0 + 1], t * (pts.length - 1) - i0);
      tuft(leaf, c, o.tuft[0] + r() * o.tuft[1], c.clone().sub(crownC).add(V(0, H * 0.3, 0)).normalize(), [swayAt(c.y, H) * 1.5, 1, r()], r);
    }
  }
  return { bark, leaf, H, R: H * 0.6 * (o.wide || 1), crown: crownC };
}
// a dense, rounded crown of short crooked stems (thorny shrubs), optionally on a short trunk
function thicket(r, H, d, o) {
  const bark = new Geo(), leaf = new Geo(), W = H * o.width * (0.8 + r() * 0.4) * 0.5, cy = o.trunk ? o.trunk + (H - o.trunk) * 0.5 : H * 0.5, crownC = V(0, cy, 0);
  if (o.trunk) tube(bark, [V(), V((r() - 0.5) * 0.2, o.trunk * 0.5, 0), V((r() - 0.5) * 0.3, o.trunk, (r() - 0.5) * 0.3)], [o.rad, o.rad * 0.85, o.rad * 0.7], 6, (t) => [swayAt(t * o.trunk, H), 0, r()]);
  const n = Math.round(o.n * Math.min(1.3, d) * Math.max(0.6, H / 3));
  const ry = (H - (o.trunk || 0)) * 0.55;
  for (let k = 0; k < n; k++) {
    const a = r() * 6.28, e = (r() - 0.25) * 1.5, c = V(Math.sin(a) * Math.cos(e) * W, cy + Math.sin(e) * ry, Math.cos(a) * Math.cos(e) * W).multiplyScalar(1).lerp(crownC, 0.25 * r());
    c.y = Math.max(0.15, c.y);
    if (k % 3 === 0) { const from = o.trunk ? V(0, o.trunk, 0) : V((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3); tube(bark, [from, from.clone().lerp(c, 0.5).add(V((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4)), c], [o.rad * 0.5, o.rad * 0.35, 0.008], 3, (t) => [swayAt(c.y * t, H), 0, r()]); }
    tuft(leaf, c, o.tuft[0] + r() * o.tuft[1], c.clone().sub(crownC).add(V(0, H * 0.2, 0)).normalize(), [swayAt(c.y, H) * 1.3, 1, r()], r);
  }
  return { bark, leaf, H, R: W + 0.4, crown: crownC };
}
// a low mound of tufts (dwarf shrubs)
function mound(r, H, d, o) {
  const bark = new Geo(), leaf = new Geo(), W = H * o.width * (0.8 + r() * 0.5), crownC = V(0, H * 0.3, 0), n = Math.round(o.n * Math.min(1.3, d));
  for (let k = 0; k < n; k++) {
    const a = r() * 6.28, rr = W * Math.sqrt(r()), c = V(Math.sin(a) * rr, H * (0.35 + 0.5 * (1 - (rr / W) ** 2)) * (0.7 + 0.3 * r()), Math.cos(a) * rr);
    tuft(leaf, c, H * (o.tuft[0] / 0.35) * (0.8 + r() * 0.5) * 0.5 + o.tuft[1] * r() * H, c.clone().sub(crownC).add(V(0, H, 0)).normalize(), [0.02 + 0.02 * H, 1, r()], r);
  }
  return { bark, leaf, H, R: W + 0.1, crown: crownC };
}
// a card whose base stays put and whose top swings: grass blades, reeds (w0 — wind at the base, w1 — at the top)
function bendCard(G, c, ax, side, w, h, nrm, w0, w1) {
  const b = G.count, p = (sx, t) => c.clone().addScaledVector(side, sx * w / 2).addScaledVector(ax, t * h);
  G.vert(p(-1, 0), nrm, 0, 0, w0); G.vert(p(1, 0), nrm, 1, 0, w0); G.vert(p(-1, 1), nrm, 0, 1, w1); G.vert(p(1, 1), nrm, 1, 1, w1);
  G.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
}
// a leafy ribbon along a curved axis, lying flat (normal up), its width by t — fern fronds; uv across 0…1, along 0…1
function ribbon(G, pts, width, wind, uvW = 1, flat = false) {
  const n = pts.length - 1, b = G.count;
  for (let i = 0; i <= n; i++) {
    const t = i / n, tg = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), sd = perp(tg), up = tg.clone().cross(sd).normalize();
    if (up.y < 0) up.negate();
    const w = width(t), nrm = up.clone().add(V(0, flat ? 0.6 : 0.3, 0)).normalize(), wd = wind(t);
    G.vert(pts[i].clone().addScaledVector(sd, -w), nrm, 0, t, wd); G.vert(pts[i].clone().addScaledVector(sd, w), nrm, uvW * 2 > 1 ? 1 : uvW * 2, t, wd);
  }
  for (let i = 0; i < n; i++) { const a = b + i * 2; G.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
}

export { GROW };
