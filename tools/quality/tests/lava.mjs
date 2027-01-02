// Próby lawy i dymu wulkanu (js/envs/land/lava-flow.js, js/render/effects/volcano/plume.js, docs/labs/land.md „Volcano”): ile wypłynęło, tyle leży,
// lawa idzie w dół i staje, ten sam czas daje tę samą, długość zgodna z pomiarami na Etnie co do rzędu, smuga rośnie z ciepłem i kładzie się z wiatrem.
export default async function tests(env) {
  const { imp } = env, L = await imp('js/envs/land/landkit.js'), R = await imp('js/envs/land/regionkit.js'), F = await imp('js/envs/land/lava-flow.js'), W = await imp('js/envs/land/lava.js'), P = await imp('js/render/effects/volcano/plume.js');
  const world = (map, biome = 'volcanic') => R.generateWorld({ ...L.TERRAIN_DEFAULTS, res: 256, seed: 7, land: 0.8, relief: 600, ...map }, { ...R.WORLD_DEFAULTS, layout: 'single', biome });
  const slope = (deg) => { const N = 400, cell = 10, h = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = 900 - Math.tan(deg * Math.PI / 180) * i * cell + 4 * Math.sin(j * 0.11 + i * 0.05); return { size: N * cell, res: N, cell, wrap: false, h, depth: 30, relief: 900, barrier: 'none', seed: 1 }; };
  return [
    { id: 'LW-01', name: 'wulkany: biom wulkanów ma stożki w miejscach szczytów, inne biomy i planety nie', run(t) {
      const T = world(), V = F.volcanoes(T); t.ok(V.length > 0, `${V.length} stożków`); for (const v of V) { const rim = L.sampleHeight(T, (v.x + v.crater * 1.1) % T.size, v.z), low = L.sampleHeight(T, (v.x + v.r * 0.6) % T.size, v.z); t.ok(rim > low, `stożek ${v.x | 0}, ${v.z | 0}: wał ${rim | 0} m, niżej ${low | 0} m`); }
      t.ok(F.volcanoes(world({}, 'temperate')).length === 0 && F.volcanoes({ ...T, shape: 'planet' }).length === 0 && F.volcanoes(null).length === 0, 'gdzie indziej żadnego');
    } },
    { id: 'LW-02', name: 'lawa: leży jej tyle, ile wypłynęło; płynie w dół, a ten sam czas w innych porcjach daje tę samą', run(t) {
      const T = slope(8), V = { x: 600, z: 2000, r: 400, crater: 30, top: 900 }, A = F.createLavaFlow(T, V, { rate: 5 }), B = F.createLavaFlow(T, V, { rate: 5 }); A.step(7200); for (let i = 0; i < 960; i++) B.step(7.5);
      t.ok(Math.abs(A.volume / 36000 - 1) < 0.01, `${A.volume | 0} m³ z 36000`); t.ok(A.map.rise.every((v, i) => v === B.map.rise[i]) && A.time === B.time, 'te same porcje'); let up = 0, down = 0; for (let k = 0; k < A.N * A.N; k++) if (A.map.rise[k] > 0.2 && !A.inLake[k]) { const x = A.x0 + (k % A.N) * A.cell - A.vent.x; if (x < -60) up++; if (x > 60) down++; } t.ok(down > 50 && up === 0, `w dół ${down} komórek, pod górę ${up}`);
      t.ok([...A.map.rise, ...A.map.vx, ...A.map.skin].every(Number.isFinite) && A.at(NaN, 0) === null && A.at(0, 0) === null, 'same liczby'); for (const rate of [0, -1, NaN, 5000]) { let e = null; try { F.createLavaFlow(T, V, { rate }); } catch (x) { e = x; } t.ok(/rate/.test(e && e.message), `rate ${rate}`); }
    } },
    { id: 'LW-03', name: 'lawa: im większy wypływ, tym dalej dochodzi — tego samego rzędu co na Etnie (Calvari i Pinkerton 1998)', run(t) {
      const T = slope(8), V = { x: 300, z: 2000, r: 400, crater: 30, top: 900 }; let last = 0; for (const rate of [1, 3]) { const A = F.createLavaFlow(T, V, { rate }); A.step(12 * 3600); const want = 10 ** 3.11 * rate ** 0.47; t.ok(A.reach > last && A.reach > want * 0.35 && A.reach < want * 1.5, `${rate} m³/s: ${A.reach | 0} m, wzór ${want | 0} m`); last = A.reach; }
      t.ok(F.viscosity(1360) > 300 && F.viscosity(1360) < 5000 && F.viscosity(1200) > 1e5 && F.yieldStress(1360) < 100 && F.yieldStress(1200) > 1e3, 'stygnąc gęstnieje'); t.ok(Math.abs(F.skinTemp(1 / 60) - 552) < 5 && Math.abs(F.skinTemp(1) - 303) < 1, 'skorupa po minucie i po godzinie');
    } },
    { id: 'LW-04', name: 'dym: wyżej przy większym cieple, niżej i dalej przy silniejszym wietrze; ustawienia erupcji odrzucają śmieci', run(t) {
      const y = (heat, w, s = 200) => P.plumeAt({ heat, r: 30 }, w, s); t.ok(y(1000, 5).y > y(100, 5).y && y(300, 10).y < y(300, 3).y && y(300, 10).x > y(300, 3).x && y(300, 5, 200).r > y(300, 5, 50).r, 'zależności'); t.ok(Number.isFinite(y(0, 0).y) && y(0, 0).y === 0, 'bez ciepła nie rośnie');
      const o = W.cleanVolcano({ on: 'x', rate: 1e9, hours: NaN, gas: -5, ash: '1', z: 1 }); t.ok(o.on === false && o.rate === 100 && o.hours === 6 && o.gas === 0 && o.ash === 0.15 && !('z' in o) && W.cleanVolcano(null).pace === 10, 'ustawienia');
    } },
  ];
}
