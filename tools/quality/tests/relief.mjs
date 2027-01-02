// Próby drobnej rzeźby (js/envs/land/relief.js, fineground.js, docs/labs/land.md „Fine relief”): każde miejsce zawsze takie samo, bez szwów i bez uskoków,
// morze nietknięte, obraz i fizyka z tych samych liczb, stare mapy bez zmian.
export default async function tests(env) {
  const { imp } = env, L = await imp('js/envs/land/landkit.js'), R = await imp('js/envs/land/regionkit.js'), F = await imp('js/envs/land/relief.js'), G = await imp('js/envs/land/fineground.js'), B = await imp('js/envs/land/streambed.js');
  const world = (map, water = {}) => R.generateWorld({ ...L.TERRAIN_DEFAULTS, shape: 'rivers', res: 256, size: 25600, seed: 7, land: 0.7, relief: 1200, ...map }, { ...R.WORLD_DEFAULTS, layout: 'single', ...water });
  const sum = (a) => { let h = 2166136261; const v = new Uint32Array(a.buffer, a.byteOffset, a.length); for (const x of v) h = Math.imul(h ^ x, 16777619) >>> 0; return h; };
  let T0 = null; const T = () => T0 || (T0 = world({ fine: true }));
  return [
    { id: 'DR-01', name: 'drobna rzeźba: to samo miejsce daje to samo niezależnie od kolejności; na mapie zawijanej bez szwu; bez uskoków; morze bez zmian', run(t) {
      const W = T(), again = F.fineRelief(W), S = W.size; let bad = 0, seam = 0, jump = 0, sea = 0, some = 0;
      for (let k = 0; k < 4000; k++) {
        const x = (k * 7919.37) % S, z = (k * 104729.91) % S, y = W.grain(x, z); if (!Number.isFinite(y) || y !== again(x, z)) bad++; if (Math.abs(y - W.grain(x + S, z - S)) > 1e-6) seam++; if (Math.abs(y) > 0.2) some++;
        jump = Math.max(jump, Math.abs(L.sampleHeight(W, x + 0.05, z) - L.sampleHeight(W, x, z))); if (F.mapHeight(W, x, z) < 0 && y !== 0) sea++;
      }
      for (let c = 1; c < 200; c++) { const x = (c + 0.5) * W.cell, z = S * 0.41 + c; jump = Math.max(jump, Math.abs(L.sampleHeight(W, x - 0.01, z) - L.sampleHeight(W, x + 0.01, z))); }   // krawędzie oczek mapy
      t.ok(bad === 0 && seam === 0 && sea === 0, `różnic ${bad}, szwów ${seam}, na morzu ${sea}`); t.ok(some > 800, `szczegół w ${some} miejscach z 4000`); t.ok(jump < 0.35, `na 5 cm najwyżej ${jump.toFixed(2)} m`);
    } },
    { id: 'DR-02', name: 'poziomy szczegółu: okno przesuwane brzegami jest takie samo jak policzone od nowa, a gęste punkty — jak grunt pod kołami', run(t) {
      const W = T(), A = G.createFineGround(W), C = G.createFineGround(W), x = W.size * 0.5, z = W.size * 0.45; A.update(x, z, 0, true); for (const [a, b] of [[9, 0], [25, -17], [70, 31], [55, 60]]) A.update(x + a, z + b, 0, true); C.update(x + 55, z + 60, 0, true);
      const p = A.texture.image.data, q = C.texture.image.data; let bad = 0; for (let k = 0; k < p.length; k++) if (p[k] !== q[k]) bad++; t.ok(bad === 0, `${bad} różnic w pamięci poziomów`);
      const N = G.LEVEL_N, V = A.levels[0], m = (v) => ((v % N) + N) % N; let off = 0; for (let k = 0; k < 300; k++) { const i = V.i - 200 + k, j = V.j + 150 - k, h = L.sampleHeight(W, i * V.step, j * V.step); off = Math.max(off, Math.abs(p[(m(j) * N + m(i)) * 4] - h)); } t.ok(off < 1e-3, `obraz i fizyka różnią się o ${off.toFixed(4)} m`);
      A.update(x + 55, z + 60, 900, true); t.ok(A.uniforms.uFine.value[0].w === 0 && A.uniforms.uFine.value[G.LEVELS - 1].w === 1, 'z wysoka tylko rzadkie poziomy'); A.dispose(); C.dispose();
    } },
    { id: 'DR-03', name: 'potoki na mapie z drobną rzeźbą: grunt przy wodzie leży przy niej, a nie wiele metrów wyżej albo niżej', run(t) {
      const W = T(), b = B.createBeds(W, W.courses); let n = 0, far = 0; W.courses.streams.forEach((s, i) => { if (i % 5) return; const q = b.build(s.id); for (let j = 0; j < q.n; j += 7) { if (q.pond[j] >= 0) continue; n++; const d = L.sampleHeight(W, q.x[j], q.z[j]) - q.y[j]; if (d < -1.5 || d > 4) far++; } }); t.ok(n > 1000 && far / n < 0.03, `${far} z ${n} punktów`);
    } },
    { id: 'DR-04', name: 'mapy bez drobnej rzeźby są takie jak przedtem', run(t) {
      const W = world({}), O = world({ shape: 'islands', res: 128, size: 8000 }); t.ok(!W.grain && !W.calm, 'nic nie dodane'); t.ok(sum(W.h) === 199113646 && sum(O.h) === 1538376313, `sumy map ${sum(W.h)}, ${sum(O.h)}`); t.ok(L.sampleHeight(W, 1234.5, 6543.2) === F.mapHeight(W, 1234.5, 6543.2), 'wysokość z samej mapy');
    } },
  ];
}
