#!/usr/bin/env node
// Metryki kodu — narzędzie informacyjne (nie psuje przebiegu, nie stoi w CI): gdzie kod jest duży, złożony, powtórzony
// albo często zmieniany, czyli które pliki warto przejrzeć najpierw. Dla GameLaboratory i dla gry zbudowanej na
// silniku (dowolny folder z JavaScriptem). Bez zależności (Node 18+; churn — git, gdy jest).
//   node tools/metrics.mjs                     # GameLaboratory (ten folder)
//   node tools/metrics.mjs ../moja-gra         # inny folder, np. gra na silniku
//   --skip=engine,lib    pominięte foldery (zawsze: .git, node_modules, vendor, out, __pycache__)
//   --since="3 months ago"   okres zmian z gita (domyślnie 6 miesięcy)
//   --top=20             długość list w raporcie
//   --out=tools/out/metrics   folder raportu (report.md, report.json; względem mierzonego folderu albo bezwzględny)
// Raport: rozmiar i komentarze, funkcje (złożoność cyklomatyczna, długość, zagnieżdżenie, parametry), pliki najbardziej
// złożone, najczęściej używane (fan-in) i z najwięcej importami (fan-out), powtórzenia, churn i hotspoty (churn ×
// złożoność). Kod wyjścia: 0 — raport gotowy; 1 — zły folder; 2 — skaner nie przeszedł własnych próbek (liczby
// byłyby niepewne). Opis: docs/tools/metrics.md.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, isAbsolute, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { measure } from './metrics/measure.mjs';
import { selfTest } from './metrics/scan.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const a = argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const ROOT = resolve(argv.find((a) => !a.startsWith('--')) || join(dirname(fileURLToPath(import.meta.url)), '..'));
const TOP = Math.max(5, +arg('top', 20) || 20);
const outArg = arg('out', 'tools/out/metrics'), OUT = isAbsolute(outArg) ? outArg : join(ROOT, outArg);

const self = selfTest();
if (self.length) { for (const f of self) console.log('INCOMPLETE', f); process.exit(2); }
let m;
try { m = measure(ROOT, { skip: arg('skip', '').split(',').filter(Boolean), since: arg('since', '6 months ago') }); }
catch (e) { console.error(e.message); process.exit(1); }

const T = m.totals, pct = (x) => `${(x * 100).toFixed(1)} %`, top = (l, k) => [...l].sort((a, b) => b[k] - a[k]).slice(0, TOP);
const fnRow = (f) => `| ${f.cc} | ${f.length} | ${f.depth} | ${f.params} | \`${f.name}\` | ${f.path}:${f.line} |`;
const js = m.files.filter((f) => f.kind === 'js');
const hot = js.filter((f) => f.churn && f.cc).map((f) => ({ ...f, hot: f.churn * f.cc }));
const md = [
  `# Metryki kodu — ${ROOT}`, '',
  `${new Date().toISOString().slice(0, 16).replace('T', ' ')} · informacyjnie: liczby pokazują, gdzie zajrzeć najpierw, nie oceniają kodu.`, '',
  '## Całość', '',
  '| | |', '|---|---|',
  `| Pliki | ${T.files} (JS ${T.js}, HTML ${T.html}, CSS ${T.css}) |`,
  `| Wiersze | ${T.lines.toLocaleString('pl-PL')} (JS: kod ${T.jsCode.toLocaleString('pl-PL')}, same komentarze ${T.jsComment.toLocaleString('pl-PL')} — ${pct(T.jsComment / Math.max(1, T.jsCode + T.jsComment))}) |`,
  `| Funkcje | ${T.functions.toLocaleString('pl-PL')} · mediana złożoności ${T.ccMedian}, mediana długości ${T.lengthMedian} wierszy |`,
  `| Funkcje złożone | ${T.over15} ponad 15 dróg (w tym ${T.over50} ponad 50) · ${T.long80} dłuższych niż 80 wierszy |`,
  `| Powtórzenia | ${T.dupLines.toLocaleString('pl-PL')} wierszy JS w powtórzonych fragmentach (${pct(T.dupShare)} kodu) |`,
  `| Zmiany (git) | ${m.churn.ok ? `${m.churn.commits} commitów od „${m.churn.since}”` : `brak — ${m.churn.why}`} |`,
  ...(T.errors ? [`| Pliki nieprzeczytane | ${T.errors} (błąd skanera) |`] : []), '',
  '## Najbardziej złożone funkcje', '', 'Złożoność cyklomatyczna — ile różnych dróg prowadzi przez funkcję (if, pętle, case, catch, &&, ||, ??, ?:); powyżej ~15 trudno ją w pełni sprawdzić.', '',
  '| Złożoność | Wiersze | Zagnieżdżenie | Parametry | Funkcja | Miejsce |', '|---:|---:|---:|---:|---|---|', ...top(m.functions, 'cc').map(fnRow), '',
  '## Najdłuższe funkcje', '',
  '| Złożoność | Wiersze | Zagnieżdżenie | Parametry | Funkcja | Miejsce |', '|---:|---:|---:|---:|---|---|', ...top(m.functions, 'length').map(fnRow), '',
  '## Najgłębiej zagnieżdżone funkcje', '',
  '| Złożoność | Wiersze | Zagnieżdżenie | Parametry | Funkcja | Miejsce |', '|---:|---:|---:|---:|---|---|', ...top(m.functions, 'depth').map(fnRow), '',
  '## Pliki', '',
  '### Najbardziej złożone (suma złożoności funkcji)', '', '| Złożoność | Najwyższa | Funkcje | Wiersze kodu | Plik |', '|---:|---:|---:|---:|---|',
  ...top(js, 'cc').map((f) => `| ${f.cc} | ${f.maxCc} | ${f.functions} | ${f.code} | ${f.path} |`), '',
  '### Najczęściej używane (fan-in: ile plików projektu go importuje albo ładuje)', '', 'Zmiana w nich dotyka wielu miejsc naraz.', '', '| Fan-in | Fan-out | Plik |', '|---:|---:|---|',
  ...top(m.files.filter((f) => f.kind !== 'html'), 'fanIn').map((f) => `| ${f.fanIn} | ${f.fanOut} | ${f.path} |`), '',
  '### Najwięcej importów (fan-out)', '', 'Plik, który zależy od wielu innych, psuje się razem z nimi.', '', '| Fan-out | Fan-in | Plik |', '|---:|---:|---|',
  ...top(js, 'fanOut').map((f) => `| ${f.fanOut} | ${f.fanIn} | ${f.path} |`), '',
  '### Najwięcej powtórzeń', '', '| Wiersze w powtórzeniach | Wiersze kodu | Plik |', '|---:|---:|---|',
  ...top(js.filter((f) => f.dupLines), 'dupLines').map((f) => `| ${f.dupLines} | ${f.code} | ${f.path} |`), '',
  '## Hotspoty (zmiany × złożoność)', '',
  ...(m.churn.ok ? ['Pliki często zmieniane i jednocześnie złożone — statystycznie tam najczęściej pojawiają się błędy.', '', '| Hotspot | Zmiany | Złożoność | Plik |', '|---:|---:|---:|---|',
    ...top(hot, 'hot').map((f) => `| ${f.hot} | ${f.churn} | ${f.cc} | ${f.path} |`)] : [`Brak danych z gita (${m.churn.why}).`]), '',
  '## Powtórzone fragmenty (przykłady)', '', `Okna ${m.duplicates[0] ? m.duplicates[0].lines : 6} kolejnych znaczących wierszy, które występują w kilku miejscach.`, '',
  ...m.duplicates.slice(0, TOP).map((d) => `- ${d.count}× — ${d.places.map((p) => `${p.path}:${p.line}`).join(', ')}${d.count > d.places.length ? ', …' : ''}`), '',
];
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'report.md'), md.join('\n'));
writeFileSync(join(OUT, 'report.json'), JSON.stringify(m));
console.log(`${T.files} files (${T.js} JS), ${T.functions} functions · median complexity ${T.ccMedian} · ${T.over15} over 15 · ${pct(T.dupShare)} duplicated · ${m.churn.ok ? m.churn.commits + ' commits' : 'no git'}`);
console.log('most complex:', top(m.functions, 'cc').slice(0, 5).map((f) => `${f.name} (${f.cc}) ${f.path}:${f.line}`).join(' · '));
if (hot.length) console.log('hotspots:', top(hot, 'hot').slice(0, 5).map((f) => `${f.path} (${f.churn}×${f.cc})`).join(' · '));
console.log('report:', join(OUT, 'report.md'));
