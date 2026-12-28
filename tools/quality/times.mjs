#!/usr/bin/env node
// Czasy zadań pełnej kontroli (tools/quality/times.json) z dziennika przebiegu na GitHubie: czas zadania to odstęp między
// jego wierszem a poprzednim w tej samej części. Plan (tools/quality/plan.mjs) dzieli według nich strony na równe części.
//   gh run view <numer> --log > dziennik.txt && node tools/quality/times.mjs dziennik.txt
// Zadania, których w dzienniku nie ma, zostają ze starym czasem.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { TIMES, loadTimes } from './plan.mjs';

export function timesFromLog(text) {
  const last = new Map(), out = {};
  for (const l of text.split('\n')) {
    const c = l.split('\t'), job = c.length > 2 ? c[0] : '', m = /(\d{4}-\d\d-\d\dT[\d:.]+Z)\s+(.*)$/.exec(c.at(-1)); if (!m) continue;
    const t = Date.parse(m[1]), s = m[2]; if (/^(browser: \d+ pages|shard \d|self-test done)/.test(s)) { last.set(job, t); continue; }
    const r = /^(?:ok|warn|FAIL|skip)\s+(clean|values|json|mutate|api|saves|leak|tests|race)\s+(\S+)/.exec(s); if (!r || !last.has(job)) continue;
    const k = `${r[1]} ${r[2]}`, d = (t - last.get(job)) / 1000; last.set(job, t); (out[k] ||= []).push(d);
  }
  return Object.fromEntries(Object.entries(out).map(([k, l]) => [k, Math.round(Math.max(...l) * 10) / 10]));   // ta sama strona w kilku częściach — najdłuższy
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = process.argv.slice(2); if (!files.length) { console.error('node tools/quality/times.mjs <log of a run…>  (gh run view <id> --log > log.txt)'); process.exit(2); }
  const got = Object.assign({}, ...files.map((f) => timesFromLog(readFileSync(f, 'utf8')))), n = Object.keys(got).length; if (!n) { console.error('no timed lines in the log'); process.exit(2); }
  const all = { ...loadTimes(), ...got }, seconds = Object.fromEntries(Object.keys(all).sort().map((k) => [k, all[k]]));
  writeFileSync(TIMES, JSON.stringify({ note: 'seconds per page and mode on the GitHub runner; refreshed by tools/quality/times.mjs', seconds }, null, 1) + '\n');
  console.log(`${n} times read, ${Object.keys(all).length} kept, ${Math.round(Object.values(all).reduce((a, b) => a + b, 0) / 60)} min in all`);
}
