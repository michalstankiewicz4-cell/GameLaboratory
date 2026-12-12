// Fizyka jądrowa — tablica nuklidów (NUBASE2020, data/nuclides/nubase2020.json; skrypt tools/atoms/build-nuclides.mjs).
// Zachowanie bez środowiska: jądro atomowe nie wie, czy jest w kosmosie, w wodzie, czy na lądzie (działa wszędzie).
//
//   const table = await loadNuclides()            — w przeglądarce (fetch); w Node: makeTable(JSON.parse(readFileSync(…)))
//   table.get(Z, A)    → { Z, A, N, dm (nadwyżka masy, MeV), est, half (s; Infinity — trwały, 0 — niezwiązany,
//                         null — nieznany), decay ({ tryb: % }), abundance (%), year } albo null (nuklid nieznany)
//   table.mass(Z, A)   — nadwyżka masy w MeV: z NUBASE, a poza nią z modelu kroplowego (Weizsäcker) dopasowanego do
//                         najbliższego znanego izotopu tego pierwiastka — reakcje mogą dojść poza linie oderwania
//   table.isotopes(Z)  — znane izotopy pierwiastka (rosnąco A); table.stable(Z) — trwałe; table.longest(Z) — najtrwalszy
//   table.separation(Z, A, 'n' | 'p' | 'd' | 't' | 'h' | 'a') — energia oderwania cząstki (MeV; ujemna — jądro niezwiązane)
//   table.q(wejście, wyjście) — ciepło reakcji Q (MeV) z nadwyżek mas: listy [Z, A]
//   table.shell(Z, A)  — poprawka powłokowa (MeV): masa z NUBASE minus masa z modelu kroplowego (ujemna przy liczbach
//                         magicznych — jądro silniej związane; z niej wysokość bariery rozszczepienia ciężkich jąder)
//   LIGHT — lekkie cząstki odparowania (n, p, d, t, h — hel-3, a — cząstka α): Z, A, spin
export const LIGHT = Object.freeze({
  n: { Z: 0, A: 1, g: 2 }, p: { Z: 1, A: 1, g: 2 }, d: { Z: 1, A: 2, g: 3 }, t: { Z: 1, A: 3, g: 2 }, h: { Z: 2, A: 3, g: 2 }, a: { Z: 2, A: 4, g: 1 },
});
const DM_H = 7.288971064, DM_N = 8.0713181;   // MeV — nadwyżki masy ¹H i neutronu

// model kroplowy (Myers–Świątecki: objętość i powierzchnia z członem asymetrii, Coulomb z poprawką dyfuzyjności,
// parowanie) — współczynniki dopasowane do zmierzonych mas NUBASE2020 (A ≥ 16, odchylenie 2,5 MeV): to, co zostaje
// (masa zmierzona − kroplowa), to poprawka powłokowa (−10,6 MeV dla ²⁰⁸Pb). Energia wiązania B(Z, A) w MeV.
const LD = { v: 15.61897, vI: 26.47842, s: 18.88632, sI: 27.72927, c: 0.72219, cd: 1.90908, p: 11.74528 };
export function ldBinding(Z, A, pairing = true) {
  if (A < 1 || Z < 0 || Z > A) return 0;
  const N = A - Z, I = (N - Z) / A, a3 = Math.cbrt(A);
  let B = (LD.v - LD.vI * I * I) * A - (LD.s - LD.sI * I * I) * a3 * a3 - LD.c * Z * Z / a3 + LD.cd * Z * Z / A;
  if (pairing && A > 1) B += (Z % 2 === 0 && N % 2 === 0 ? 1 : Z % 2 === 1 && N % 2 === 1 ? -1 : 0) * LD.p / Math.sqrt(A);
  return B;
}
export const ldMassExcess = (Z, A) => Z * DM_H + (A - Z) * DM_N - ldBinding(Z, A);

export function makeTable(data) {
  if (!data || !Array.isArray(data.rows)) throw new Error('nuclide table: expected { rows: [...] } (data/nuclides/nubase2020.json)');
  const map = new Map(), byZ = new Map(), key = (Z, A) => Z * 1000 + A;
  for (const r of data.rows) {
    const [Z, A, dmKeV, est, t, decay, ab, yr] = r;
    if (!Number.isInteger(Z) || !Number.isInteger(A) || !Number.isFinite(dmKeV)) continue;
    const n = Object.freeze({ Z, A, N: A - Z, dm: dmKeV / 1000, est: !!est, half: t === -1 ? Infinity : t, decay: decay || null, abundance: ab, year: yr });
    map.set(key(Z, A), n);
    if (!byZ.has(Z)) byZ.set(Z, []);
    byZ.get(Z).push(n);
  }
  for (const l of byZ.values()) l.sort((a, b) => a.A - b.A);
  const get = (Z, A) => map.get(key(Z, A)) || null;
  // poza tablicą: model kroplowy przesunięty tak, żeby zgadzał się z najbliższym znanym izotopem (ciągłość mas)
  const offset = new Map();
  function mass(Z, A) {
    const n = get(Z, A); if (n) return n.dm;
    if (Z === 0) return A * DM_N;   // same neutrony (nie ma takich jąder; tylko do bilansu)
    let off = offset.get(Z);
    if (off === undefined) {
      const iso = byZ.get(Z);
      off = { list: iso ? iso.map((m) => [m.A, m.dm - ldMassExcess(Z, m.A)]) : [] };
      offset.set(Z, off);
    }
    let best = null; for (const [a, o] of off.list) if (!best || Math.abs(a - A) < Math.abs(best[0] - A)) best = [a, o];
    return ldMassExcess(Z, A) + (best ? best[1] : 0);
  }
  return {
    get, mass,
    size: map.size,
    isotopes: (Z) => (byZ.get(Z) || []).slice(),
    stable: (Z) => (byZ.get(Z) || []).filter((n) => n.half === Infinity),
    longest(Z) { let b = null; for (const n of byZ.get(Z) || []) if (n.half != null && (!b || n.half > b.half)) b = n; return b; },
    separation(Z, A, x) { const p = LIGHT[x]; if (!p) throw new Error('separation: unknown particle ' + x); return mass(Z - p.Z, A - p.A) + mass(p.Z, p.A) - mass(Z, A); },
    q(ins, outs) { let q = 0; for (const [z, a] of ins) q += mass(z, a); for (const [z, a] of outs) q -= mass(z, a); return q; },
    shell: (Z, A) => mass(Z, A) - ldMassExcess(Z, A),
    all: () => [...map.values()],
  };
}

const loaded = new Map();   // adres → obietnica tabeli (inny adres — inna tabela)
export async function loadNuclides(url = new URL('../../../data/nuclides/nubase2020.json', import.meta.url)) {
  const key = String(url);
  if (!loaded.has(key)) loaded.set(key, fetch(url).then((r) => { if (!r.ok) throw new Error('nuclide table: HTTP ' + r.status); return r.json(); }).then(makeTable)
    .catch((e) => { loaded.delete(key); throw e; }));
  return loaded.get(key);
}

// tryby rozpadu (NUBASE): zmiana Z i A jądra, nazwa EN/PL
export const DECAY = Object.freeze({
  'B-': { dZ: 1, dA: 0, name: 'β⁻ decay', namePl: 'rozpad β⁻' },
  'B+': { dZ: -1, dA: 0, name: 'β⁺ decay / electron capture', namePl: 'rozpad β⁺ / wychwyt elektronu' },
  A: { dZ: -2, dA: -4, name: 'α decay', namePl: 'rozpad α' },
  p: { dZ: -1, dA: -1, name: 'proton emission', namePl: 'emisja protonu' },
  '2p': { dZ: -2, dA: -2, name: 'two-proton emission', namePl: 'emisja dwóch protonów' },
  n: { dZ: 0, dA: -1, name: 'neutron emission', namePl: 'emisja neutronu' },
  '2n': { dZ: 0, dA: -2, name: 'two-neutron emission', namePl: 'emisja dwóch neutronów' },
  'B-n': { dZ: 1, dA: -1, name: 'β⁻ delayed neutron', namePl: 'β⁻ z opóźnionym neutronem' },
  'B-2n': { dZ: 1, dA: -2, name: 'β⁻ delayed two neutrons', namePl: 'β⁻ z dwoma neutronami' },
  'B+p': { dZ: -2, dA: -1, name: 'β⁺ delayed proton', namePl: 'β⁺ z opóźnionym protonem' },
  'B+A': { dZ: -3, dA: -4, name: 'β⁺ delayed α', namePl: 'β⁺ z opóźnioną cząstką α' },
  '2B-': { dZ: 2, dA: 0, name: 'double β⁻ decay', namePl: 'podwójny rozpad β⁻' },
  '2B+': { dZ: -2, dA: 0, name: 'double β⁺ decay', namePl: 'podwójny rozpad β⁺' },
  SF: { dZ: 0, dA: 0, fission: true, name: 'spontaneous fission', namePl: 'rozszczepienie samorzutne' },
  'B+SF': { dZ: -1, dA: 0, fission: true, name: 'β⁺ delayed fission', namePl: 'rozszczepienie po β⁺' },
  'B-SF': { dZ: 1, dA: 0, fission: true, name: 'β⁻ delayed fission', namePl: 'rozszczepienie po β⁻' },
  IT: { dZ: 0, dA: 0, name: 'isomeric transition', namePl: 'przejście izomeryczne' },
  '3n': { dZ: 0, dA: -3, name: 'three-neutron emission', namePl: 'emisja trzech neutronów' },
  '3p': { dZ: -3, dA: -3, name: 'three-proton emission', namePl: 'emisja trzech protonów' },
  'B-3n': { dZ: 1, dA: -3, name: 'β⁻ delayed three neutrons', namePl: 'β⁻ z trzema neutronami' },
  'B-4n': { dZ: 1, dA: -4, name: 'β⁻ delayed four neutrons', namePl: 'β⁻ z czterema neutronami' },
  'B-p': { dZ: 0, dA: -1, name: 'β⁻ delayed proton', namePl: 'β⁻ z opóźnionym protonem' },
  'B-d': { dZ: 0, dA: -2, name: 'β⁻ delayed deuteron', namePl: 'β⁻ z opóźnionym deuteronem' },
  'B-t': { dZ: 0, dA: -3, name: 'β⁻ delayed triton', namePl: 'β⁻ z opóźnionym trytonem' },
  'B-A': { dZ: -1, dA: -4, name: 'β⁻ delayed α', namePl: 'β⁻ z opóźnioną cząstką α' },
  'B+2p': { dZ: -3, dA: -2, name: 'β⁺ delayed two protons', namePl: 'β⁺ z dwoma protonami' },
  'B+3p': { dZ: -4, dA: -3, name: 'β⁺ delayed three protons', namePl: 'β⁺ z trzema protonami' },
  'B+pA': { dZ: -4, dA: -5, name: 'β⁺ delayed proton and α', namePl: 'β⁺ z protonem i cząstką α' },
  // rozpad klastrowy (jądro wyrzuca lżejsze jądro, np. ¹⁴C); NUBASE „24Ne+26Ne” — jedno z dwóch: tu pierwsze (lżejsze)
  ...Object.fromEntries([['12C', 6], ['14C', 6], ['18O', 8], ['20O', 8], ['23F', 9], ['20Ne', 10], ['22Ne', 10], ['24Ne', 10], ['25Ne', 10],
    ['24Ne+26Ne', 10], ['28Mg', 12], ['30Mg', 12], ['28Mg+30Mg', 12], ['32Si', 14], ['34Si', 14]].map(([k, z]) => {
    const a = parseInt(k, 10), sym = k.match(/^\d+([A-Z][a-z]?)/)[1];
    return [k, { dZ: -z, dA: -a, cluster: true, name: `cluster decay (${a}${sym})`, namePl: `rozpad klastrowy (${a}${sym})` }];
  })),
});
// udziały rozpadu jako gałęzie rozłączne (do losowania): w NUBASE udział rozpadu z opóźnioną cząstką (B-n, B-2n, B-A,
// B+p, B+SF, …) jest częścią udziału B- / B+ (Li-11: B- 100 %, w tym B-n 86,3 %) — czysty β zostaje po odjęciu.
// Zwraca [[tryb, %|null]] tylko trybów z DECAY; null — udział nieznany
export function decayBranches(decay) {
  if (!decay) return [];
  const out = Object.entries(decay).filter(([k]) => DECAY[k]).map(([k, v]) => [k, v]);
  for (const parent of ['B-', 'B+']) {
    const p = out.find(([k]) => k === parent);
    if (!p || p[1] == null) continue;
    let sub = 0; for (const [k, v] of out) if (k !== parent && k.startsWith(parent) && v != null) sub += v;
    p[1] = Math.max(0, +(p[1] - sub).toPrecision(10));
  }
  return out;
}
