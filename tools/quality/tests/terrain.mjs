// Próby naprawionych błędów: ląd, woda przy lądzie, okręt na falach, cyklon, ulice, budowle
// i bloki z cieczą i gazem. Numery — zgłoszenia
// z audytu P-01–P-398. Na kodzie sprzed naprawy wykazują błąd (sprawdzone na 0.204.10, commit e686622). Laboratoria: pages.mjs.
const caught = (fn) => { try { return { v: fn() }; } catch (e) { return { e }; } };

export default async function tests(env) {
  const { imp, THREE } = env;
  const L = await imp('js/envs/land/landkit.js'), R = await imp('js/envs/land/regionkit.js'), W = await imp('js/envs/water/waterkit.js'), K = await imp('js/models/streets/streetkit.js'), G = await imp('js/models/streets/geom.js');
  const flat = (o) => { const N = o.res, T = { size: 100, wrap: false, barrier: 'none', depth: 30, relief: 100, cell: (o.size || 100) / N, h: new Float32Array(N * N), ...o }; return T; };
  const spans = (g) => { const p = g.attributes.position, x = Array.from({ length: p.count }, (_, i) => p.getX(i)); return [Math.min(...x), Math.max(...x)]; };

  return [
    { id: 'RZ-01', name: 'dawne kształty lądu dają z tego samego ziarna te same wysokości (gotowe sceny i zapisane lądy)', run(t) {
      const was = {'islands': [-14.74, -70.3, -31.74, 21.1], 'archipelago': [-69.68, -60.3, -48.24, 46.03], 'coast': [-47.2, -70.3, -23.08, 0.61], 'fjords': [271.36, -68.67, -20.91, 41.49], 'highlands': [228.34, -70.3, 327.82, -7.42]};
      for (const [shape, v] of Object.entries(was)) { const T = L.generateTerrain({ shape, seed: 7, res: 64 }), now = [0, 1000, 2080, 3333].map((i) => T.h[i]); t.ok(now.every((h, i) => Math.abs(h - v[i]) < 0.05), `${shape}: ${now.map((h) => h.toFixed(2)).join(', ')}`); }
    } },
    { id: 'RZ-02', name: 'ląd rzeźbiony przez rzeki: z każdego miejsca woda spływa do morza, mapa bez szwu i powtarzalna z ziarna', run(t) {
      for (const shape of ['rivers', 'hills']) for (const q of [{}, { land: 1 }, { land: 0 }, { relief: 1500, size: 4000 }, { wrap: false }, { res: 100 }]) {
        const o = { shape, seed: 5, res: 128, erosion: 1, ...q }, T = L.generateTerrain(o), N = T.res, at = (x, y) => T.h[((y + N) % N) * N + (x + N) % N], name = `${shape} ${JSON.stringify(q)}`; let pits = 0, seam = 0, step = 0;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const z = at(x, y); step = Math.max(step, Math.abs(z - at(x + 1, y))); if (x === N - 1) seam = Math.max(seam, Math.abs(z - at(0, y))); else if (x && y && y < N - 1 && z > 0) { let low = true; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && at(x + a, y + b) <= z) low = false; if (low) pits++; } }
        t.ok(T.h.every(Number.isFinite) && T.maxH <= T.relief + 7, `${name}: najwyżej ${T.maxH.toFixed(0)} m`); t.ok(!pits, `${name}: ${pits} dołków bez odpływu`); if (T.wrap) t.ok(seam <= step, `${name}: na szwie ${seam.toFixed(1)} m`);
        if (!Object.keys(q).length) { const B = L.generateTerrain(o), C = L.generateTerrain({ ...o, seed: 6 }); t.ok(B.h.every((v, i) => v === T.h[i]), 'to samo ziarno — ten sam ląd'); t.ok(C.h.some((v, i) => Math.abs(v - T.h[i]) > 20), 'inne ziarno — inny ląd'); }
      }
    } },
    { id: 'P-149', name: 'biom za krawędzią powtarzalnej mapy jest ten sam co po drugiej stronie', run(t) {
      const N = 4, n = R.BIOME_ORDER.length, w = new Float32Array(N * N * n); for (let k = 0; k < N * N; k++) w[k * n + (k % N < 2 ? 0 : 1)] = 1;
      const at = (wrap, x, z = 5) => Object.entries(R.biomeAt({ res: N, cell: 5, wrap, biomes: { w } }, x, z)).find((e) => e[1] === 1)[0];
      for (const [a, b] of [[5, 25], [15, -5], [5, 65], [12, -8]]) t.ok(at(true, a) === at(true, b), `x = ${a} i ${b}: ${at(true, a)}, ${at(true, b)}`); t.ok(at(false, 25) === at(false, 19) && at(false, -5) === at(false, 1), 'mapa ograniczona: brzeg');
    } },
    { id: 'P-150', name: 'mała mapa nie ma boi zamiast błędu (też P-151)', run(t) {
      for (const [s, n] of [[60, 0], [100, 0], [119, 0], [200, 4]]) { const r = caught(() => L.barrierBuoys({ size: s })); t.ok(!r.e && r.v.count === n, `mapa ${s} m: ${r.e ? r.e.message : r.v.count + ' boi'}`); }
      t.ok(caught(() => L.barrierBuoys({ size: 400 }, 0)).e, 'zerowy rozstaw'); t.ok(/res/.test((caught(() => L.generateTerrain({ res: 1, erosion: 0 })).e || {}).message || ''), 'jedna próbka to błąd'); t.ok(L.generateTerrain({ res: 2, erosion: 0 }).h.every(Number.isFinite), 'dwie próbki — liczby skończone');
    } },
    { id: 'P-188', name: 'za narożnikiem mapy fizyka liczy odległość jak shader', run(t) {
      const T = flat({ size: 4, res: 4, depth: 100 }), glsl = (x, z) => { const c = (v) => Math.min(1 - 0.125, Math.max(0.125, v / 4)), off = Math.hypot((x / 4 - c(x)) * 4, (z / 4 - c(z)) * 4); return -100 * Math.min(1, off / 300); };
      for (const [x, z] of [[-150, -150], [-150, 2], [200, 90], [2, 2]]) t.ok(Math.abs(L.sampleHeight(T, x, z) - glsl(x, z)) < 0.01, `(${x}, ${z}): ${L.sampleHeight(T, x, z).toFixed(2)} m, shader ${glsl(x, z).toFixed(2)} m`);
    } },
    { id: 'P-190', name: 'bariera górska działa w każdym układzie wód', run(t) {
      for (const layout of ['single', 'estuary', 'fjord', 'harbour'].filter((k) => R.LAYOUTS[k])) { const T = R.generateWorld({ ...L.TERRAIN_DEFAULTS, res: 64, size: 4000, relief: 250, wrap: false, barrier: 'mountains', erosion: 0 }, { layout }), edge = L.sampleHeight(T, 20, 2000), out = L.sampleHeight(T, -400, 2000); t.ok(T.barrier === 'mountains' && edge > 150 && out > 250, `${layout}: ${T.barrier}, przy krawędzi ${edge.toFixed(0)} m, za mapą ${out.toFixed(0)} m`); }
    } },
    { id: 'P-191', name: 'biom nie zmienia wysokości wycinka planety', run(t) {
      const N = 16, h = Float32Array.from({ length: N * N }, (_, i) => 20 + (i * 37) % 300); for (const biome of ['desert', 'taiga', 'temperate', 'climate']) { const T = R.generateWorld({ res: N, size: 1600, relief: 320, depth: 50, seed: 3, heights: { h: Float32Array.from(h) } }, { layout: 'planet', biome }); let d = 0; T.h.forEach((v, i) => { d = Math.max(d, Math.abs(v - h[i])); }); t.ok(d === 0 && T.biomes.w.some((v) => v > 0), `${biome}: największa zmiana ${d.toFixed(1)} m`); }
    } },
    { id: 'P-189', name: 'fizyka dostaje fale osłabione na płyciźnie i w osłoniętej wodzie, jak je widać', run(t) {
      const N = 4, n = R.BODY_ORDER.length, map = (depth, body) => { const w = new Float32Array(N * N * n); for (let k = 0; k < N * N; k++) w[k * n + R.BODY_ORDER.indexOf(body)] = 1; return flat({ res: N, h: new Float32Array(N * N).fill(-depth), regions: { w } }); };
      const wave = [{ k: 0.1, dx: 1, dz: 0, w: 1, ph: Math.PI / 2 - 5, A: 2, Q: 0 }], y = (T) => W.heightAt(wave, 50, 50, 0, 0, T ? (x, z) => R.calmAt(T, x, z) : null); t.ok(typeof R.calmAt === 'function', 'calmAt');
      for (const [d, body, want] of [[60, 'ocean', 2], [0.5, 'ocean', 0.24], [0.5, 'harbour', 0.036], [60, 'harbour', 0.3], [60, 'ice', 2 * 0.6 * (1 - 0.7 * 0.75)]]) t.ok(Math.abs(y(map(d, body)) - want) < 0.005, `${body}, głębokość ${d} m: fala ${y(map(d, body)).toFixed(3)} m, w shaderze ${want.toFixed(3)} m`); t.ok(Math.abs(y(null) - 2) < 1e-6, 'otwarte morze bez zmian');
    } },
    { id: 'P-183', name: 'okręt kołysze się na fali w swoim miejscu', async run(t) {
      const { BEHAVIORS } = await imp('js/scene/behaviors.js'), lvl = (x) => (x > 50 ? 2 : 0), world = { waves: [], waterAt: lvl, isWater: () => true };
      const go = (x) => { const o = { prefab: 'sea/x', pos: [x, 0, 0], rot: [0, 0, 0] }, root = new THREE.Object3D(), b = BEHAVIORS.ship.create(o, { kit: { length: 20, beam: 4 }, root }, world); for (let i = 0; i < 1200; i++) b.step(1 / 30, {}, i / 30); return b.state.heave; }; t.ok(Math.abs(go(0)) < 0.05 && Math.abs(go(200) - 2) < 0.05, `zanurzenie przy x = 0: ${go(0).toFixed(2)} m, przy 200: ${go(200).toFixed(2)} m`);
      const { createShip } = await imp('js/behaviors/water/ship.js'), s = createShip({ mass: 1e6, power: 1e6, vmax: 10, turnR: 100, length: 100, beam: 10, bow: 50, stern: -50 }, { th: Math.PI / 2 }); for (let i = 0; i < 1200; i++) s.step(1 / 30, {}, (x) => x * 0.02, i / 30); t.ok(s.state.pitch > 0.015, `kurs na wschód, woda wyżej na wschodzie: dziób w górę (${s.state.pitch.toFixed(3)} rad)`);
    } },
    { id: 'P-200', name: 'zmiana odczytanych liczb cyklonu nie zmienia cyklonu', async run(t) {
      const { createCyclone } = await imp('js/envs/sky/cyclone.js'), c = createCyclone({ spouts: true }); for (const p of [c.params, c.step(1)]) { p.windDir[0] = 7; p.cyclone.moving = 'x'; t.ok(c.params.windDir[0] !== 7 && c.params.cyclone.moving !== 'x', `po zmianie kopii: wiatr ${c.params.windDir[0].toFixed(2)}, wędrówka ${c.params.cyclone.moving}`); }
    } },
    { id: 'P-135', name: 'kreska linii przerywanej ma swoją długość, a pasy jednej jezdni są rozdzielone (też P-136)', run(t) {
      for (const [kind, per] of [['dashed', 6], ['long', 9]]) { const S = G.sample([[0, 0], [24.3, 0]], 0.5), d = G.line(S, 0, 0.12, kind).map(spans); t.ok(d.length === Math.ceil(24.3 / per) && d.every(([a, b], i) => Math.abs(a - i * per) < 0.01 && Math.abs(b - Math.min(24.3, i * per + 3)) < 0.01), `${kind}: ${d.map((q) => q.map((v) => v.toFixed(2)).join('–')).join(', ')}`); }
      const arc = G.line(G.sample([[0, 0], [10, 3], [18, 10]], 0.5), 0, 0.12, 'dashed')[0].attributes.position; t.ok(arc.count > 8, 'na łuku kreska ma punkty pośrednie');
      for (const lanes of [2, 3, 4]) { const base = K.buildStreet([[0, 0], [30, 0]], { ...K.PROFILES.city, lanes }, { marks: false }).group.children.length, g = K.buildStreet([[0, 0], [30, 0]], { ...K.PROFILES.city, lanes }).group, m = g.children.map((c) => { const p = c.geometry.attributes.position; let lo = 1e9, hi = -1e9; for (let i = 0; i < p.count; i++) { lo = Math.min(lo, p.getZ(i)); hi = Math.max(hi, p.getZ(i)); } return hi - lo < 0.13 && hi - lo > 0.11 ? ((lo + hi) / 2).toFixed(2) : null; }).filter(Boolean), at = [...new Set(m.map((v) => +v))].sort((a, b) => a - b), want = Array.from({ length: lanes - 1 }, (_, i) => (i + 1 - lanes / 2) * 3.25); t.ok(base > 0 && at.length === want.length && at.every((v, i) => Math.abs(v - want[i]) < 0.01), `${lanes} pasy: linie w ${at}, ma być ${want}`); }
    } },
    { id: 'P-137', name: 'skrzyżowanie bez poboczy, skarpy wiaduktu licem w górę, słupki co 100 m (też P-140, P-141)', run(t) {
      for (const arms of [3, 4]) { const r = caught(() => K.buildCrossing({ ...K.PROFILES.city, strips: [] }, { arms })); t.ok(!r.e, `${arms} wloty bez poboczy: ${r.e ? r.e.message : 'jest'}`); }
      for (const line of [[[0, 0, 3], [20, 0, 3]], [[0, 0, 3], [20, 6, 3], [30, 20, 3]]]) { const g = K.buildViaduct(line, K.VIADUCT_PROFILE).group, up = []; g.traverse((m) => { if (m.isMesh && m.material.side === THREE.DoubleSide) up.push(m.geometry.attributes.normal.getY(0)); }); t.ok(up.length === 2 && up.every((v) => v > 0.5), `skarpy: normalna w górę ${up.map((v) => v.toFixed(2))}`); }
      t.ok(caught(() => K.buildMileposts([[0, 0], [300, 0]], { start: 12550, every: 50 })).e, 'krok 50 m to błąd'); const n = K.buildMileposts([[0, 0], [600, 0]], { start: 12550 }).group.children.map((c) => c.name.split(' ').at(-1)); t.ok(new Set(n).size === n.length && n.includes('13') && n.includes('12+900'), `słupki: ${n}`);
    } },
    { id: 'P-346', name: 'ścianka szczelna kończy się tam, gdzie nabrzeże, a falochron kesonowy ma mur tylko przy krawędzi (też P-347, P-352)', async run(t) {
      const { buildStructure } = await imp('js/models/structures/index.js'), hit = (g, x, z) => { g.updateMatrixWorld(true); const r = new THREE.Raycaster(V(x, 60, z), V(0, -1, 0)), h = r.intersectObject(g, true); return h.length ? h[0].point.y : null; }, V = (...a) => new THREE.Vector3(...a);
      for (const length of [60, 70, 240]) { const g = buildStructure('quay', { kind: 'sheetpile', length }).parts['quay wall'], b = new THREE.Box3(); g.traverse((m) => { if (m.isMesh && m.geometry.attributes.position.count > 200) b.expandByObject(m); }); t.ok(b.max.z <= length / 2 + 0.01 && b.max.z > length / 2 - 0.2, `nabrzeże ${length} m: ścianka do ${b.max.z.toFixed(2)} m`); }
      const s = buildStructure('breakwater', { kind: 'caisson' }), g = s.parts.caissons; for (const x of [-9, 0, 5, 7.5, 9]) { const y = hit(g, x, 3), h = s.heightAt(x, 3); t.ok(Math.abs(y - h) < 0.12, `x = ${x}: model ${y.toFixed(2)} m, mapa ${h.toFixed(2)} m`); }
      const heli = () => { let m = null; buildStructure('super300', { detail: 0.3 }).group.traverse((o) => { for (const x of [].concat(o.material || [])) if (x.map && x.map.isCanvasTexture) m = x.map; }); return m; }; const a = heli(); t.ok(a && a === heli(), 'tekstura lądowiska jest jedna dla wszystkich platform (P-352 nieprawdziwe)');
    } },
    { id: 'P-337', name: 'ugryzienie i promień w powiększonej bryle liczą metry świata, a promień nie omija narożników (też P-338)', async run(t) {
      const { buildBody } = await imp('js/models/blocks/blockkit.js'), V = (...a) => new THREE.Vector3(...a), body = buildBody({ shape: 'sphere', radius: 4, voxel: 1, seed: 2, layers: [{ kind: 'rock', where: 'everywhere', amount: 100 }] });
      body.group.scale.setScalar(3); body.group.updateMatrixWorld(true); const at = body.raycast(V(0.3, 60, 0.4), V(0, -1, 0)), out = body.bite(at, 3), far = Math.max(...out.map((v) => Math.hypot(v.x - at.x, v.y - at.y, v.z - at.z))); t.ok(out.length > 0 && far <= 3, `${out.length} bloków, najdalszy ${far.toFixed(2)} m od środka przy promieniu 3 m`);
      body.group.scale.setScalar(1); body.group.position.set(1, -2, 0.5); body.group.updateMatrixWorld(true); let seed = 5, miss = 0, late = 0, hits = 0; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 400; k++) { const a = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(9), b = V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(9), o = a.clone().add(body.group.position), d = b.sub(a).normalize(); let first = null; const p = V(0, 0, 0); for (let s = 0; s < 20; s += 0.004) { p.copy(o).addScaledVector(d, s); if (body.isSolid(p)) { first = s; break; } } const h = body.raycast(o, d, 20); if (first == null) continue; hits++; if (!h) miss++; else if (!body.isSolid(h) || h.distanceTo(o) > first + 0.01) late++; } t.ok(hits > 100 && !miss && !late, `${hits} promieni w bryłę: ominęło ${miss}, dalszy blok ${late}`);
    } },
    { id: 'P-339', name: 'krople i gaz: styk dwóch cieczy niezależny od kolejności, limit rozmiaru, brak przeskoku przez blok (też P-340, P-341)', async run(t) {
      const { Liquids } = await imp('js/behaviors/space/liquids.js'), { Gases } = await imp('js/behaviors/space/gases.js'), { LIQUIDS, GAS } = await imp('js/models/blocks/blockkit.js'), cfg = JSON.parse(JSON.stringify(LIQUIDS)); Object.assign(cfg.water, { reach: 0.2, rest: 0.1, speed: 0 }); Object.assign(cfg.lava, { reach: 1, rest: 0.6, speed: 0 });
      const pair = (a, b) => { const l = new Liquids(new THREE.Scene(), cfg, 8); l.spill(a, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }); l.spill(b, { x: 0.3, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }); l.step(null); const w = a === 'water' ? 0 : 1; return [Math.abs(l.vel[w * 3]), Math.abs(l.vel[(1 - w) * 3])]; }, p = pair('water', 'lava'), q = pair('lava', 'water'); t.ok(p.every((v, i) => Math.abs(v - q[i]) < 1e-9) && p[0] > 0, `prędkości ${p.map((v) => v.toFixed(5))} i ${q.map((v) => v.toFixed(5))}`);
      const g = new Gases(new THREE.Scene(), { ...GAS, size: 1.85, maxSize: 1.9, grow: 0.2, speed: 0 }, 60); for (let i = 0; i < 50; i++) g.spill({ x: i * 9, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }); const top = () => Math.max(...g.size.subarray(0, 50)); const s0 = top(); g.step(null); g.step(null); t.ok(s0 <= 1.9 + 1e-6 && top() <= 1.9 + 1e-6, `rozmiar na początku ${s0.toFixed(2)}, po wzroście ${top().toFixed(2)}, limit 1.9`);
      const wall = { alive: true, voxel: 0.2, isSolid: (v) => v.x >= 0 && v.x < 0.2 }; for (const [name, k, spill] of [['ciecz', new Liquids(new THREE.Scene(), cfg, 4), (l) => l.spill('water', { x: -0.1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 })], ['gaz', new Gases(new THREE.Scene(), { ...GAS, maxSpeed: 9, stir: 0 }, 4), (l) => l.spill({ x: -0.1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 })]]) { spill(k); k.vel.set([0.5, 0, 0]); k.step(wall); t.ok(k.pos[0] < 0 && k.vel[0] < 0, `${name}: x = ${k.pos[0].toFixed(2)} m, prędkość ${k.vel[0].toFixed(2)}`); }
    } },
  ];
}
