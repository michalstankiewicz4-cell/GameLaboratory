// Sprawdzanie składni bez uruchamiania kodu (tools/quality.mjs, reguła js/syntax). Działa w osobnym procesie Node
// z --experimental-vm-modules: moduł ES jest parsowany przez vm.SourceTextModule (pełna składnia modułu — także to,
// czego „node --check plik.js” w Node 22 nie widzi), skrypt klasyczny — przez vm.Script. Nic się nie wykonuje.
// Wejście (stdin): JSON [{ file, as }] — as: lista sposobów, na które plik jest ładowany ('module', 'script' — każdy musi
// się powieść), pusta — „nie wiadomo” (nikt go nie podłącza wprost): wystarczy, że przejdzie jedną z dwóch prób.
// Wyjście (stdout): JSON [{ file, line, message }].
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const list = JSON.parse(readFileSync(0, 'utf8'));
const out = [];
for (const { file, as = [] } of list) {
  let src;
  try { src = readFileSync(file, 'utf8'); } catch (e) { out.push({ file, line: 0, message: 'cannot read: ' + e.message }); continue; }
  try {
    if (as.includes('module')) new vm.SourceTextModule(src, { identifier: file });
    if (as.includes('script')) new vm.Script(src, { filename: file });
    if (!as.length) { try { new vm.SourceTextModule(src, { identifier: file }); } catch { new vm.Script(src, { filename: file }); } }
  } catch (e) {
    const m = /:(\d+)\s*$/m.exec(String(e.stack || '').split('\n')[0]) || /:(\d+)/.exec(String(e.stack || ''));
    out.push({ file, line: m ? +m[1] : 0, message: `${e.name}: ${e.message}` });
  }
}
process.stdout.write(JSON.stringify(out));
