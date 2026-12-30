// Wątek głosów: składa modele Piper z plików dane/glosy/*.bin i zamienia głoski na dźwięk. Osobny wątek, żeby gra się nie zacinała.
import * as ort from '../../lib/ort/ort.wasm.min.mjs';
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL('../../lib/ort/', import.meta.url).href;
const M = {};
/** plik głosu → sesja modelu; wagi są zapisane jako liczby 8-bitowe ze skalą na kanał */
async function wczytaj(g) {
  const r = await fetch(new URL(`../dane/glosy/${g}.bin`, import.meta.url)); if (!r.ok) throw new Error(`${g}.bin: ${r.status}`); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); if (h.v !== 1) throw new Error(`${g}.bin: wersja ${h.v}`);
  let a = 4 + n, p = 0, s = 0; const R = new Uint8Array(b, a, h.reszta), out = new Uint8Array(h.dlugosc); a = Math.ceil((a + h.reszta) / 4) * 4; const sk = new Float32Array(b, a, h.skale); let q = a + h.skale * 4, z = 0;
  for (const [off, ile, d] of h.wagi) { out.set(R.subarray(z, z + off - p), p); z += off - p; const w = new Int8Array(b, q, ile), f = new Float32Array(ile), m = ile / d; q += ile; for (let c = 0; c < d; c++) { const k = sk[s++]; for (let i = c * m; i < c * m + m; i++) f[i] = w[i] * k; } out.set(new Uint8Array(f.buffer), off); p = off + ile * 4; } out.set(R.subarray(z), p);
  M[g] = { S: await ort.InferenceSession.create(out, { executionProviders: ['wasm'] }), id: h.znaki, hz: h.hz };
}
async function mow({ g, z, wolno }) {
  const m = M[g], id = [...m.id['^'], ...m.id._]; for (const c of z.normalize('NFD')) if (m.id[c]) id.push(...m.id[c], ...m.id._); id.push(...m.id.$);
  const r = await m.S.run({ input: new ort.Tensor('int64', BigInt64Array.from(id, BigInt), [1, id.length]), input_lengths: new ort.Tensor('int64', BigInt64Array.of(BigInt(id.length)), [1]), scales: new ort.Tensor('float32', Float32Array.of(.667, wolno, .8), [3]) }), x = Float32Array.from(r.output.data);
  let e = 0, n = 0; for (const v of x) if (Math.abs(v) > .02) { e += v * v; n++; } const k = n ? .13 / Math.sqrt(e / n) : 1, N = x.length; for (let i = 0; i < N; i++) x[i] = Math.max(-1, Math.min(1, x[i] * k)) * Math.min(1, i / 200, (N - 1 - i) / 200); return { x, hz: m.hz };
}
let kol = Promise.resolve();
onmessage = ({ data: d }) => { kol = kol.then(async () => { try { if (d.k === 'wczytaj') { await wczytaj(d.g); postMessage({ k: 'jest', g: d.g }); } else { const o = await mow(d); postMessage({ k: 'mowa', nr: d.nr, x: o.x, hz: o.hz }, [o.x.buffer]); } } catch (e) { postMessage({ k: 'blad', nr: d.nr, g: d.k === 'wczytaj' ? d.g : undefined, e: String(e?.message || e) }); } }); };
