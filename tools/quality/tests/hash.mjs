// Próby losowości w shaderach (js/core/hash.js): liczby stałe (od nich zależą wzory kamieni, trawy, kry…), równy rozkład,
// bez powtarzających się wzorów, i pilnowanie, żeby losowość z sin() nie wróciła do shaderów (docs/tools/webgpu.md).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const REF = [0.6813888549804688, 0.6527833342552185, 0.8281870484352112, 0.832484245300293];

export default async function tests(env) {
  const { imp, root } = env, H = await imp('js/core/hash.js');
  return [
    { id: 'LS-01', name: 'losowość shaderów: te same liczby co zawsze, rozkład równy, sąsiednie kratki niezależne', run(t) {
      const near = (a, b) => Math.abs(a - b) < 1e-6; t.ok(near(H.hash12(0, 0), REF[0]) && near(H.hash12(3, -7), REF[1]) && near(H.hash13(1, 2, 3), REF[2]) && near(H.hash22(5, 9)[1], REF[3]), `wzorzec: ${[H.hash12(0, 0), H.hash12(3, -7), H.hash13(1, 2, 3), H.hash22(5, 9)[1]].join(', ')}`);
      const N = 256, a = new Float64Array(N * N); let m = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) m += a[y * N + x] = H.hash12(x - 100, y - 100); m /= N * N;
      let v = 0; const bins = new Array(16).fill(0); for (const q of a) { v += (q - m) ** 2; bins[Math.floor(q * 16)]++; } v /= N * N;
      const cor = (dx, dy) => { let s = 0, n = 0; for (let y = 0; y < N - 8; y++) for (let x = 0; x < N - 8; x++) { s += (a[y * N + x] - m) * (a[(y + dy) * N + x + dx] - m); n++; } return Math.abs(s / n / v); };
      t.ok(Math.abs(m - 0.5) < 0.01 && Math.abs(v * 12 - 1) < 0.02 && Math.min(...bins) > N * N / 16 * 0.9, `średnia ${m.toFixed(3)}, wariancja ${(v * 12).toFixed(3)}/12`); const c = Math.max(cor(1, 0), cor(0, 1), cor(1, 1), cor(2, 0), cor(0, 8)); t.ok(c < 0.02, `największa zależność sąsiadów ${c.toFixed(4)}`);
      t.ok(a.every((q) => q >= 0 && q < 1), 'zawsze od 0 do 1');
    } },
    { id: 'LS-02', name: 'w shaderach nie ma losowości z sin() — na każdej karcie wychodziłby inny wzór', run(t) {
      const bad = [], walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (n.endsWith('.js') && readFileSync(p, 'utf8').split('\n').some((l) => !/^\s*\/\//.test(l) && /fract\(\s*sin\(/.test(l))) bad.push(p.slice(root.length + 1)); } };
      walk(join(root, 'js')); t.ok(!bad.length, bad.join(', ') || 'brak');
    } },
  ];
}
