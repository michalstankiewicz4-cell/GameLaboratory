// Próby biegu potoków (js/envs/land/streams.js, docs/labs/land.md „Streams”): woda płynie w dół do morza, dopływy łączą się
// z większymi, ilości się zgadzają, mapa zawijana nie ma szwu, złe argumenty nie psują strony.
export default async function tests(env) {
  const { imp } = env, L = await imp('js/envs/land/landkit.js'), R = await imp('js/envs/land/regionkit.js'), P = await imp('js/envs/land/streams.js');
  const world = (map, water) => R.generateWorld({ ...L.TERRAIN_DEFAULTS, res: 256, ...map }, { ...R.WORLD_DEFAULTS, layout: 'single', ...water });
  const cases = [['góry rzek', { shape: 'rivers', seed: 7, land: 0.8 }], ['pagórki', { shape: 'hills', seed: 5, land: 0.8 }], ['wyspy', { seed: 7, land: 0.6 }], ['ujście', {}, { layout: 'estuary' }], ['mieszany', { seed: 3, land: 0.6 }, { layout: 'mixed' }], ['sam ląd', { shape: 'rivers', land: 1, seed: 3 }], ['mapa z brzegiem', { shape: 'rivers', land: 0.9, wrap: false }]];
  return [
    { id: 'PO-01', name: 'potoki płyną w dół, zlewnia i przepływ rosną z biegiem, a ujście jest w wodzie, na większym potoku albo za brzegiem mapy', run(t) {
      for (const [n, map, water] of cases) {
        const T = world(map, water), S = P.findStreams(T), bad = new Set(); t.ok(S.streams.length > 3, `${n}: ${S.streams.length} potoków, ${(S.length / 1000).toFixed(0)} km`);
        for (const s of S.streams) {
          const e = s.n - 1;
          for (let i = 0; i <= e; i++) { if (![s.x[i], s.z[i], s.y[i], s.flow[i], s.width[i], s.depth[i], s.speed[i]].every(Number.isFinite)) bad.add('liczba'); if (i && s.y[i] > s.y[i - 1] + 1e-4) bad.add('pod górę'); if (i && s.area[i] < s.area[i - 1] - 1e-9) bad.add('zlewnia maleje'); if (Math.abs(s.width[i] * s.depth[i] * s.speed[i] / s.flow[i] - 1) > 0.01) bad.add('przepływ ≠ szerokość · głębokość · prędkość'); }
          if (s.area[0] < P.RUNOFF.from * 1e-6 * 0.99) bad.add('źródło ze zbyt małej zlewni');
          if (s.to !== null) {
            const o = S.streams[s.to], L2 = T.wrap ? T.size : 1e12, near = (d) => d - Math.round(d / L2) * L2; if (s.mouth !== 'stream' || o === s || Math.hypot(near(o.x[s.at] - s.x[e]), near(o.z[s.at] - s.z[e])) > 0.1) bad.add('dopływ nie dochodzi do większego potoku'); if (o.area[Math.min(s.at, o.n - 2)] < s.area[e]) bad.add('dopływ większy od głównego');
          } else { const h = L.sampleHeight(T, s.x[e], s.z[e]); if (s.mouth === 'edge' ? Math.min(s.x[e], s.z[e], T.size - s.x[e], T.size - s.z[e]) > T.cell : s.mouth === 'hollow' ? h > 1.5 : h > 2) bad.add(`ujście „${s.mouth}” na lądzie (${h.toFixed(1)} m)`); }
        }
        const out = S.streams.filter((s) => s.to === null).reduce((a, s) => a + s.area[s.n - 1], 0); if (out * 1e6 > S.land * 1.001) bad.add('więcej wody, niż spadło'); t.ok(!bad.size, `${n}: ${[...bad].join(', ') || 'w porządku'}`);
      }
    } },
    { id: 'PO-02', name: 'bieg nie zależy od miejsca szwu mapy zawijanej, a ten sam ląd daje ten sam wynik i zostaje nietknięty', run(t) {
      const T = world({ shape: 'rivers', seed: 7, land: 0.8 }), N = T.res, was = Float32Array.from(T.h), A = P.findStreams(T), B = P.findStreams(T); t.ok(T.h.every((v, i) => v === was[i]), 'teren bez zmian'); t.ok(JSON.stringify(A) === JSON.stringify(B), 'powtarzalny');
      const k = 97, move = (a, w) => { const r = new a.constructor(a.length); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let c = 0; c < w; c++) r[(((y + k) % N) * N + (x + k) % N) * w + c] = a[(y * N + x) * w + c]; return r; };
      const M = { ...T, h: move(T.h, 1), biomes: { ...T.biomes, w: move(T.biomes.w, T.biomes.w.length / N / N) }, regions: { ...T.regions, w: move(T.regions.w, T.regions.w.length / N / N) } }, C = P.findStreams(M); t.ok(Math.abs(C.length / A.length - 1) < 0.02 && Math.abs(C.streams.length - A.streams.length) <= 2, `${(A.length / 1000).toFixed(1)} km i ${(C.length / 1000).toFixed(1)} km po przesunięciu, ${A.streams.length} i ${C.streams.length} potoków`);
    } },
    { id: 'PO-03', name: 'najbliższy potok: wynik jak z przejrzenia wszystkich odcinków, także przez szew', run(t) {
      const T = world({ shape: 'rivers', seed: 7, land: 0.8 }), S = P.findStreams(T), L2 = T.size, near = (d) => d - Math.round(d / L2) * L2; let worst = 0, hits = 0;
      for (let q = 0; q < 300; q++) {
        const x = (q * 377.7) % L2 - (q % 3) * L2, z = (q * 911.3) % L2; let b = Infinity;
        for (const s of S.streams) for (let i = 1; i < s.n; i++) { const ax = near(s.x[i - 1] - x), az = near(s.z[i - 1] - z), dx = s.x[i] - s.x[i - 1], dz = s.z[i] - s.z[i - 1], l = dx * dx + dz * dz, u = l ? Math.min(1, Math.max(0, -(ax * dx + az * dz) / l)) : 0; b = Math.min(b, Math.hypot(ax + dx * u, az + dz * u)); }
        const r = P.streamAt(S, x, z, 300); if (b < 299) { hits++; worst = Math.max(worst, r ? Math.abs(r.dist - b) : 1e9); } else if (b > 301 && r) worst = 1e9;
      }
      t.ok(hits > 40 && worst < 0.01, `${hits} trafień, największa różnica ${worst.toFixed(4)} m`); t.ok(P.streamAt(S, NaN, 0) === null && P.streamAt(null, 0, 0) === null && P.streamAt(S, 0, 0, -1) === null, 'złe argumenty — null');
    } },
    { id: 'PO-04', name: 'pustynia i planety bez potoków, sama woda bez błędu, zła zlewnia źródła odrzucona', run(t) {
      t.ok(P.findStreams(world({ shape: 'rivers', land: 0.8 }, { biome: 'desert' })).streams.length === 0, 'pustynia'); t.ok(P.findStreams({ ...world({ seed: 7 }), shape: 'planet' }).streams.length === 0, 'planeta'); t.ok(P.findStreams(world({ land: 0 })).streams.length === 0, 'samo morze');
      for (const from of [0, -5, NaN, '9']) { let e = null; try { P.findStreams(world({ seed: 7 }), { from }); } catch (x) { e = x; } t.ok(/from/.test(e && e.message), `from ${from}`); }
      const a = P.channel(1, 0.025, 0.05), f = a.full; t.ok(Math.abs(f.width - 2.7) < 1e-9 && Math.abs(f.depth - 0.3) < 1e-9 && a.width < f.width && a.speed < f.speed, `zlewnia 1 km²: koryto ${f.width} × ${f.depth} m, woda ${a.width.toFixed(1)} × ${a.depth.toFixed(2)} m`);
    } },
  ];
}
