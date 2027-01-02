// Próby koryt potoków (js/envs/land/streambed.js, docs/labs/land.md „Water in the streams”): woda nigdy pod górę ani nad gruntem,
// progi i rozlewiska, koryto tylko obniża teren, mapa zawijana bez szwu, stare lądy bez zmian.
export default async function tests(env) {
  const { imp } = env, L = await imp('js/envs/land/landkit.js'), R = await imp('js/envs/land/regionkit.js'), P = await imp('js/envs/land/streams.js'), B = await imp('js/envs/land/streambed.js');
  const world = (map, water) => R.generateWorld({ ...L.TERRAIN_DEFAULTS, res: 256, ...map }, { ...R.WORLD_DEFAULTS, layout: 'single', ...water });
  const cases = [['góry rzek', { shape: 'rivers', seed: 7, land: 0.8, relief: 900 }], ['pagórki', { shape: 'hills', seed: 5, land: 0.8 }], ['wyspy', { seed: 7, land: 0.6 }], ['mapa z brzegiem', { shape: 'highlands', seed: 3, land: 0.8, wrap: false }]];
  const make = (map, water) => { const T = world(map, water), S = P.findStreams(T), K = B.createBeds(T, S); return { T, S, K, all: S.streams.map((s) => K.build(s.id)) }; };
  return [
    { id: 'KP-01', name: 'lustro potoku nie rośnie z biegiem, leży pod gruntem, a dopływ kończy się na lustrze większego potoku', run(t) {
      for (const [n, map] of cases) {
        const { T, S, K, all } = make(map), bad = new Set(); let over = 0, falls = 0, high = 0, all1 = 0;
        for (const b of all) {
          falls += b.falls.length; for (let j = 0; j < b.n; j++) {
            if (![b.x[j], b.z[j], b.y[j], b.hw[j], b.depth[j], b.free[j], b.steep[j], b.wide[j], b.foam[j]].every(Number.isFinite)) bad.add('liczba'); if (j && b.y[j] > b.y[j - 1] + 1e-4) bad.add('pod górę');
            const h = K.height(b.x[j], b.z[j]); if (b.pond[j] < 0 && h > 0.5) { all1++; if (b.y[j] > h) high++; over = Math.max(over, b.y[j] - h); }
          }
          for (const f of b.falls) if (!(f.drop >= B.STEPS.least && f.drop < B.STEPS.most + 5)) bad.add(`próg ${f.drop}`);
          const to = S.streams[b.id].to; if (to !== null) { const e = b.n - 1, l = K.at(b.x[e], b.z[e]), m = all[to]; let d = 1e9, y = 0; for (let j = 0; j < m.n; j++) { let dx = m.x[j] - b.x[e], dz = m.z[j] - b.z[e]; if (T.wrap) { dx -= Math.round(dx / T.size) * T.size; dz -= Math.round(dz / T.size) * T.size; } const q = Math.hypot(dx, dz); if (q < d) { d = q; y = m.y[j]; } } if (d > 2 || Math.abs(y - b.y[e]) > 0.05 && l) bad.add(`dopływ: ${d.toFixed(1)} m obok, ${(b.y[e] - y).toFixed(2)} m różnicy`); }
        }
        t.ok(falls > 20 && !bad.size && over < 0.5 && high < all1 * 0.002, `${n}: ${falls} progów, woda nad gruntem najwyżej ${over.toFixed(2)} m, ${[...bad].slice(0, 3).join(', ') || 'w porządku'}`);
      }
    } },
    { id: 'KP-02', name: 'koryto tylko obniża teren: na środku jest pod wodą, 20 m dalej go nie ma; teren i bieg zostają nietknięte', run(t) {
      const { T, K, all } = make(...cases[0].slice(1)), was = Float32Array.from(T.h); let wet = 0, far = 0, n = 0, neg = 0;
      for (const b of all) for (let j = 5; j < b.n - 5; j += 23) {
        if (b.pond[j] >= 0 || b.y[j] < 0.3) continue; n++; const c = K.cut(b.x[j], b.z[j]), h = K.height(b.x[j], b.z[j]); if (h - c < b.y[j] && Math.abs(K.level(b.x[j], b.z[j]) - b.y[j]) < 0.01) wet++; if (c < 0) neg++;
        const a = K.at(b.x[j] - b.tz[j] * 20, b.z[j] + b.tx[j] * 20); if (a && a.edge > 15 && a.cut > 0) far++;
      }
      t.ok(n > 300 && wet / n > 0.98 && !neg && !far, `${n} miejsc: pod wodą ${wet}, ujemnych ${neg}, za daleko ${far}`); t.ok(T.h.every((v, i) => v === was[i]), 'teren bez zmian');
    } },
    { id: 'KP-03', name: 'rozlewiska: lustro poniżej progu, przez który się przelewają, i ponad dnem; na mapie zawijanej wynik nie zależy od okrążenia', run(t) {
      const { T, S, K } = make(...cases[2].slice(1)); t.ok(S.ponds.length > 3, `${S.ponds.length} rozlewisk`);
      for (const p of K.ponds) { K.settle(p); const c = [...p.cells].sort((a, b) => T.h[a] - T.h[b])[0], x = (c % T.res + 0.5) * T.cell, z = (Math.floor(c / T.res) + 0.5) * T.cell; if (!(p.y < p.spill && p.y > p.spill - 1.5)) t.ok(false, `lustro ${p.y.toFixed(2)} przy progu ${p.spill.toFixed(2)}`); const a = K.level(x, z), b = K.level(x + T.size, z - T.size); if (p.y > T.h[c] + 0.05 && (a === null || a !== b)) t.ok(false, `poziom ${a} i ${b}`); }
      t.ok(K.level(NaN, 0) === null && K.at(0, Infinity) === null && K.cut(NaN, NaN) === 0 && K.around(NaN, 0, 10).length === 0, 'złe miejsca bez błędu');
    } },
    { id: 'KP-04', name: 'woda w potokach jest wyłączona, dopóki ląd o nią nie poprosi (stare sceny wyglądają jak dotąd)', run(t) {
      t.ok(world({ seed: 7 }).streamWater === false && world({ seed: 7 }, { streams: 'yes' }).streamWater === false && world({ seed: 7 }, { streams: true }).streamWater === true, 'pole streams');
    } },
  ];
}
