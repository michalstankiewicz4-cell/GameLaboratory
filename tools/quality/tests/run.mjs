#!/usr/bin/env node
// Próby naprawionych błędów bez przeglądarki (kilka sekund): każda odtwarza dawny błąd i sprawdza, że go nie ma.
//   node tools/quality/tests/run.mjs [folder] [--only=P-61] [--json]
//   folder — inny katalog GameLaboratory (np. kopia sprzed naprawy: próba powinna wtedy zgłosić błąd); domyślnie ten
// Uruchamia je też tools/quality.mjs (część statyczna) — osobny proces, bo próby podstawiają atrapy document i Worker.
// Kod: 0 — wszystkie przeszły, 1 — nie. Nowa próba: wpis { id, name, run(t) } w destruct.mjs, state.mjs, scene.mjs, world.mjs, film.mjs, render.mjs, terrain.mjs, audio.mjs, vehicles.mjs, tools.mjs, gameui.mjs, numbered.mjs, p401.mjs, p529.mjs albo p610.mjs; t.ok(warunek,
// opis z liczbami). Próby w przeglądarce: pages.mjs (tryb „tests”). Opis: docs/tools/quality.md.
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createEnv } from './env.mjs';
import destruct from './destruct.mjs';
import state from './state.mjs';
import scene from './scene.mjs';
import world from './world.mjs';
import film from './film.mjs';
import render from './render.mjs';
import terrain from './terrain.mjs';
import audio from './audio.mjs';
import vehicles from './vehicles.mjs';
import tools from './tools.mjs';
import gameui from './gameui.mjs';
import numbered from './numbered.mjs';
import p401 from './p401.mjs';
import p529 from './p529.mjs';
import p610 from './p610.mjs';
import review202701 from './review-2027-01.mjs';
import conditions from './conditions.mjs';
import streams from './streams.mjs';
import streambed from './streambed.mjs';
import lava from './lava.mjs';
import relief from './relief.mjs';
import hash from './hash.mjs';
import glsl from './glsl.mjs';

const args = process.argv.slice(2), json = args.includes('--json'), only = (args.find((a) => a.startsWith('--only=')) || '').slice(7);
const root = resolve(args.find((a) => !a.startsWith('--')) || join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..'));
const log = console.log, out = [];
console.log = console.warn = () => {};   // moduły silnika; wynik wypisuje ten plik
const env = await createEnv(root);
let now = null; process.on('unhandledRejection', (e) => { if (now) now.push({ good: false, info: `nieobsłużony błąd: ${String((e && e.message) || e)}` }); });
for (const [file, make] of [['destruct.mjs', destruct], ['state.mjs', state], ['scene.mjs', scene], ['world.mjs', world], ['film.mjs', film], ['render.mjs', render], ['terrain.mjs', terrain], ['conditions.mjs', conditions], ['streams.mjs', streams], ['streambed.mjs', streambed], ['lava.mjs', lava], ['relief.mjs', relief], ['hash.mjs', hash], ['glsl.mjs', glsl], ['audio.mjs', audio], ['vehicles.mjs', vehicles], ['tools.mjs', tools], ['gameui.mjs', gameui], ['numbered.mjs', numbered], ['p401.mjs', p401], ['p529.mjs', p529], ['p610.mjs', p610], ['review-2027-01.mjs', review202701]]) for (const T of await make(env)) {
  if (only && T.id !== only) continue;
  const lines = now = [], t = { ok: (good, info) => lines.push({ good: !!good, info }) };
  try { await T.run(t); } catch (e) { lines.push({ good: false, info: `wyjątek: ${String(e.stack || e).split('\n').slice(0, 2).join(' ')}` }); }
  if (!lines.length) lines.push({ good: false, info: 'próba niczego nie sprawdziła' });
  out.push({ id: T.id, name: T.name, file: 'tools/quality/tests/' + file, ok: lines.every((l) => l.good), lines });
}
const code = out.length && out.every((r) => r.ok) ? 0 : 1;
if (json) process.stdout.write(JSON.stringify(out) + '\n', () => process.exit(code));   // wyjście dopiero po zapisaniu całości: potok mieści 64 kB naraz
else {
  for (const r of out) { log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.id} ${r.name}`); for (const l of r.lines) if (!r.ok || only) log(`       ${l.good ? '+' : '-'} ${l.info}`); }
  log(`${out.filter((r) => r.ok).length} z ${out.length} prób przeszło`);
  process.exit(code);
}
