#!/usr/bin/env node
// Doktor modeli bez okna (Playwright + SwiftShader): otwiera tools/doctor.html, czeka, aż każdy model zostanie zbadany,
// i wypisuje wyniki. Kończy się błędem (kod 1), gdy
//   - stanowisko testowe nie uruchamia każdej kontroli (kontrola przestała działać),
//   - odcisk modelu (trójkąty, wywołania rysowania, materiały, wymiary) albo liczby wyników różnią się od
//     tools/doctor.golden.json (zmiana niezamierzona albo zamierzona: sprawdzić, potem --update),
//   - strona zgłasza błędy.
//   node tools/doctor.mjs              # porównanie ze wzorcem
//   node tools/doctor.mjs --update     # obecny stan jako nowy wzorzec
//   node tools/doctor.mjs --shots      # także zrzut każdego modelu z zaznaczonym pierwszym wynikiem (tools/out/doctor-*.png)
//   node tools/doctor.mjs rocks/       # tylko modele, których id zaczyna się od tego (porównane ze swoją częścią
//                                      # wzorca; z --update przepisywana jest tylko ta część)
//   node tools/doctor.mjs --scene labs/mechanics.html   # zestaw: czy modele sceny strony wchodzą w siebie („clash”);
//                                      # strona ustawia window.LabScene = { prepare?() (async), root(),
//                                      # components() → [Object3D] (osobne modele), clashOk?(a, b) }
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, serve, launch, sleep } from './shared/headless.mjs';

const GOLDEN = join(ROOT, 'tools', 'doctor.golden.json');
const OUT = join(ROOT, 'tools', 'out'); mkdirSync(OUT, { recursive: true });
const CHECKS = ['nan', 'inverted', 'facing', 'seethrough', 'arc', 'zfight', 'floating', 'dangling', 'waterline', 'poke', 'budget', 'pierce', 'clash', 'body', 'uvstretch', 'hidden', 'speck', 'sliver', 'uvsmear'];
const argv = process.argv.slice(2), flag = (k) => argv.includes(k);
const sev = (s) => s[0].toUpperCase();

// zapis jak dotąd (Python json.dump, indent 1, klucze posortowane, znaki spoza ASCII jako \uXXXX) — wzorzec bez szumu w różnicach
function dump(v, ind = '') {
  if (v === null || typeof v !== 'object') return JSON.stringify(v).replace(/[\u007f-￿]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  const inner = ind + ' ';
  if (Array.isArray(v)) return v.length ? '[\n' + v.map((x) => inner + dump(x, inner)).join(',\n') + '\n' + ind + ']' : '[]';
  const k = Object.keys(v).sort();
  return k.length ? '{\n' + k.map((x) => inner + dump(x) + ': ' + dump(v[x], inner)).join(',\n') + '\n' + ind + '}' : '{}';
}
// porównanie wartości (kolejność kluczy bez znaczenia)
const same = (a, b) => dump(a ?? null) === dump(b ?? null);

async function scene(url) {
  const errs = [];
  const { srv, base } = await serve(), b = await launch();
  let rep;
  try {
    const pg = await b.newPage({ bypassCSP: true });
    pg.on('pageerror', (e) => errs.push('pageerror ' + e.message));
    pg.on('console', (m) => { if (m.type() === 'error') errs.push('error ' + m.text()); });   // jak w głównym przebiegu
    await pg.goto(base + url);
    await pg.waitForFunction('window.LabScene', null, { timeout: 600000 });
    rep = await pg.evaluate(async () => {
      const S = window.LabScene; if (S.prepare) await S.prepare();
      const D = await import('/tools/doctor/modeldoctor.js');
      const comps = S.components(), r = D.examine(S.root(), { checks: ['clash'], components: comps, clashOk: S.clashOk });
      return { n: comps.length, ms: r.stats.ms, findings: r.findings.map((f) => ({ check: f.check, severity: f.severity, detail: f.detail, parts: f.parts })) };
    });
  } finally { await b.close(); srv.close(); }
  console.log(`${url}: ${rep.n} models in the scene, ${rep.ms} ms`);
  for (const f of rep.findings) {
    console.log(`  ${sev(f.severity)} ${f.check.padEnd(10)} ${f.detail.slice(0, 200)}`);
    console.log(`               ${f.parts.join(' ; ').slice(0, 200)}`);
  }
  if (!rep.findings.length) console.log('  clean: the models do not enter each other');
  for (const e of errs) console.log('PAGE:', e.slice(0, 300));
  process.exit(errs.length ? 1 : 0);
}

const fnv = (t) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };

async function main() {
  if (flag('--scene')) return scene(argv[argv.indexOf('--scene') + 1]);
  const only = argv.find((a) => !a.startsWith('-')) || '';
  const errs = [], fails = [];
  const { srv, base } = await serve(), b = await launch();
  let rep;
  try {
    // skrypty testu odpytują stronę, a jej ścisłe CSP by ich nie wpuściło
    const pg = await b.newPage({ viewport: { width: 1280, height: 720 }, bypassCSP: true });
    pg.on('pageerror', (e) => errs.push('pageerror ' + e.message));
    pg.on('console', (m) => { if (m.type() === 'error') errs.push('error ' + m.text()); });
    await pg.goto(`${base}tools/doctor.html?all=1` + (only ? `&only=${only}` : ''));
    await pg.waitForFunction('window.doctorReport && window.doctorReport.done', null, { timeout: 3600000 });
    rep = await pg.evaluate('window.doctorReport');
    if (flag('--shots')) {
      for (const mid of Object.keys(rep.models)) {
        await pg.evaluate((id) => window.__doctor.show(id), mid);
        await pg.evaluate(() => { const x = document.querySelector('.find'); if (x) x.click(); });
        await sleep(2000);
        await pg.screenshot({ path: join(OUT, 'doctor-' + mid.replace(/\//g, '-') + '.png'), timeout: 600000 });
      }
    }
  } finally { await b.close(); srv.close(); }

  let now = {};
  for (const [mid, r] of Object.entries(rep.models)) {
    if (r.error) { fails.push(`${mid}: build/examine failed: ${String(r.error).slice(0, 300)}`); continue; }
    const counts = Object.fromEntries(Object.entries(r.counts).filter(([, n]) => n));
    // where: skrót części z każdym alarmem — zamiana alarmu na inną część przy tej samej liczbie też jest różnicą
    const where = {};
    for (const c of Object.keys(counts)) where[c] = fnv([...new Set(r.findings.filter((f) => f.check === c).flatMap((f) => f.parts))].sort().join('\n'));
    now[mid] = { fingerprint: r.fingerprint, counts, ...(Object.keys(where).length ? { where } : {}) };
    console.log(`\n${mid}  (${r.label})  ${r.stats.meshes} pieces, ${r.fingerprint.triangles.toLocaleString('en-US')} triangles, ${r.fingerprint.drawCalls} draw calls, ${r.ms} ms`);
    for (const f of r.findings) {
      console.log(`  ${sev(f.severity)} ${f.check.padEnd(9)} ${f.detail.slice(0, 150)}`);
      console.log(`              ${f.parts.join(' ; ').slice(0, 150)}` + (f.src && f.src.length ? `  [${f.src.join(' | ').slice(0, 80)}]` : ''));
    }
    if (!r.findings.length) console.log('  clean');
  }
  if (!Object.keys(now).length && !fails.length) { console.log(`no model id starts with "${only}": nothing was checked`); process.exit(1); }
  if ('test/bench'.startsWith(only)) {
    const bench = (now['test/bench'] || {}).counts || {};
    const missing = CHECKS.filter((c) => !bench[c]);
    if (missing.length) fails.push('test bench: these checks found nothing: ' + missing.join(', '));
  }
  if (errs.length) fails.push('page errors:\n  ' + errs.slice(0, 20).join('\n  '));
  // nieudany przebieg (model się nie zbudował, stanowisko testowe bez trafień, błędy strony) nie zostaje wzorcem
  if (flag('--update') && fails.length) { console.log('\nFAIL — golden file NOT written (fix these first)\n' + fails.join('\n')); process.exit(1); }
  if (flag('--update')) {
    if (only && existsSync(GOLDEN)) {   // przepisana tylko część z filtra
      const gold = Object.fromEntries(Object.entries(JSON.parse(readFileSync(GOLDEN, 'utf8'))).filter(([k]) => !k.startsWith(only)));
      now = { ...gold, ...now };
    }
    writeFileSync(GOLDEN, dump(now));
    console.log('\ngolden file written:', GOLDEN);
  } else if (existsSync(GOLDEN)) {
    const gold = JSON.parse(readFileSync(GOLDEN, 'utf8'));
    for (const mid of [...new Set([...Object.keys(gold).filter((k) => k.startsWith(only)), ...Object.keys(now)])].sort()) {
      // wzorzec sprzed pola where (zapisany starszym doktorem) — porównanie bez niego
      if (now[mid] && gold[mid] && !gold[mid].where) delete now[mid].where;
      if (!same(gold[mid], now[mid])) fails.push(`${mid}: differs from the golden file\n    golden: ${JSON.stringify(gold[mid] ?? null)}\n    now:    ${JSON.stringify(now[mid] ?? null)}`);
    }
  } else console.log('\n(no golden file yet: run with --update)');
  if (fails.length) { console.log('\nFAIL\n' + fails.join('\n')); process.exit(1); }
  console.log('\ndoctor OK');
}

main().catch((e) => { console.error(e.message); process.exit(1); });
