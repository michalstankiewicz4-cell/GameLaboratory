// Zmienna pogoda w scenie: silnik, wspólny dla edytora (▶ Graj) i gier. Gdy światło sceny (env.light) to zasób
// „weather” z laboratorium wyglądu z włączoną zmienną pogodą (pole cycle: { on, seed, hold, change, fronts, table }),
// pogoda w grze sama przechodzi między pogodami (js/envs/sky/weather-cycle.js — tabela przejść, fronty, ziarno),
// zaczynając od pogody zasobu. Pora dnia, słońce i księżyc zostają z zasobu. Cyklon (pole cyclone: { on, … },
// js/envs/sky/cyclone.js) ma pierwszeństwo: idzie dalej od miejsca z zasobu, pogoda z położenia sceny względem środka.
// createSceneWeather(apply) → { start(env), stop(), frame(dt), force(id, s?), set(on), now, params, upcoming(n), on, cyclone,
//   elapsed, advance(s), save(), restore(zapis) }   elapsed — czas pogody od startu, advance(s) — przejście naprzód o s;
//   save() → { elapsed, forces? } i restore(…) — zapis gry (wymuszenia force() odtwarzane w swoich chwilach)
//   apply(liczby | null) — gra podaje liczby niebu i światłu (edytor: world.setWeather); null — pogoda z zasobu
import { createWeatherCycle } from '../envs/sky/weather-cycle.js';
import { createCyclone } from '../envs/sky/cyclone.js';
import { getAsset } from './assets.js';

const EVERY = 0.5;   // s między podaniem liczb niebu (niebo i odbicia nie liczą się co klatkę)

export function createSceneWeather(apply, { get = getAsset } = {}) {
  let cycle = null, cyclone = null, acc = 0, base = null, elapsed = 0, forces = [];   // forces — wymuszenia w tej grze (zapis gry)
  const api = {
    get on() { return !!(cycle || cyclone); },
    get cyclone() { return cyclone ? cyclone.at : null; },
    get now() { return cycle ? cycle.now : null; },
    get params() { return cycle ? cycle.params : null; },
    get elapsed() { return elapsed; },
    advance(s) { s = +s; if (!Number.isFinite(s) || s <= 0) return; elapsed += s; if (cyclone) apply(cyclone.step(s) || cyclone.params); else if (cycle) apply(cycle.step(s)); },   // tylko skończony krok naprzód
    upcoming: (n = 6) => (cycle ? cycle.upcoming(n) : []),
    start(env = {}) {
      api.stop(); elapsed = 0; forces = [];
      const a = env.light ? get('weather', env.light) : null;
      base = a || null;
      if (a && a.cyclone && a.cyclone.on) {
        const { on, ...opts } = a.cyclone;
        cyclone = createCyclone(opts);
        acc = 0; apply(cyclone.step(0));
        return true;
      }
      if (!a || !a.cycle || !a.cycle.on) return false;
      const { on, ...opts } = a.cycle;
      cycle = createWeatherCycle({ ...opts, start: a.weather });
      acc = 0; apply(cycle.step(0));
      return true;
    },
    frame(dt) {
      elapsed += dt;
      if (cyclone) { cyclone.step(dt); acc += dt; if (acc >= EVERY) { acc = 0; apply(cyclone.params); } return; }
      if (!cycle) return;
      cycle.step(dt); acc += dt;
      if (acc >= EVERY) { acc = 0; apply(cycle.params); }
    },
    // w grze: przejście do pogody teraz (włącza zmienną pogodę, gdy zasób ją ma wyłączoną)
    force(id, seconds) {
      if (cyclone) throw new Error('the scene weather is a cyclone');
      if (!cycle) { if (!base) throw new Error('the scene light is not a weather asset'); const { on, ...opts } = base.cycle || {}; cycle = createWeatherCycle({ ...opts, start: base.weather }); }
      const n = cycle.force(id, seconds); apply(cycle.params);
      forces.push({ t: +elapsed.toFixed(3), id, s: +cycle.upcoming(1)[0].until.toFixed(3) });   // czas przejścia, jaki wypadł
      return n;
    },
    // zapis gry: czas pogody i wymuszenia; restore — ten sam przebieg: przewinięcie do każdego wymuszenia, wymuszenie, reszta
    save() { return { elapsed: +elapsed.toFixed(3), ...(forces.length ? { forces: forces.map((f) => ({ ...f })) } : {}) }; },
    restore(w) {
      const list = (Array.isArray(w && w.forces) ? w.forces : []).filter((f) => f && typeof f.id === 'string' && Number.isFinite(f.t) && f.t >= 0 && Number.isFinite(f.s) && f.s >= 1 && f.s <= 36000).sort((a, b) => a.t - b.t);
      for (const f of list) { api.advance(f.t - elapsed); try { api.force(f.id, f.s); } catch { /* pogoda zasobu się zmieniła — wymuszenie przepada */ } }
      api.advance((w && w.elapsed) - elapsed);
    },
    stop() { if (cycle || cyclone) apply(null); cycle = null; cyclone = null; },
  };
  return api;
}
