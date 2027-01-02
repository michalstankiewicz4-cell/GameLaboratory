// Zmienna pogoda w scenie: silnik, wspólny dla edytora (▶ Graj) i gier. Gdy światło sceny (env.light) to zasób
// „weather” z laboratorium wyglądu z włączoną zmienną pogodą (pole cycle: { on, seed, hold, change, fronts, table }),
// pogoda w grze sama przechodzi między pogodami (js/envs/sky/weather-cycle.js — tabela przejść, fronty, ziarno),
// zaczynając od pogody zasobu. Pora dnia, słońce i księżyc zostają z zasobu, chyba że stan środowiska ma włączony zegar (conditions.clock):
// wtedy światło podaje się na nowo co EVERY także bez zmiennej pogody, a słońce bierze scena z zegara. Cyklon (pole cyclone: { on, … },
// js/envs/sky/cyclone.js) ma pierwszeństwo: idzie dalej od miejsca z zasobu, pogoda z położenia sceny względem środka.
// Stan środowiska sceny (pole conditions zasobu, js/envs/conditions.js) liczy się tu z pogody: krok w każdej klatce, na
// starcie i po zatrzymaniu — od stanu początkowego; conditions() — skąd go wziąć (gra: world.stage.conditions).
// createSceneWeather(apply, { get, conditions }) → { start(env), stop(), frame(dt), force(id, s?), set(on), now, params, upcoming(n), on, cyclone,
//   elapsed, advance(s), save(), restore(zapis) }   elapsed — czas pogody od startu, advance(s) — przejście naprzód o s;
//   save() → { elapsed, cycle?, conditions? } i restore(…) — zapis gry (stan cyklu: kolejka pogód i miejsce w losowaniu; starsze zapisy
//   miały wymuszenia „forces”, odtwarzane w swoich chwilach)
//   apply(liczby | null) — gra podaje liczby niebu i światłu (edytor: world.setWeather); null — pogoda z zasobu
import { createWeatherCycle } from '../envs/sky/weather-cycle.js';
import { createCyclone } from '../envs/sky/cyclone.js';
import { getAsset } from './assets.js';

const EVERY = 0.5;   // s między podaniem liczb niebu (niebo i odbicia nie liczą się co klatkę)

export function createSceneWeather(apply, { get = getAsset, conditions = () => null } = {}) {
  let cycle = null, cyclone = null, acc = 0, base = null, elapsed = 0;
  const DAY = 86400, SPAN = DAY * 36500;   // cykl i cyklon robią najwyżej dobę w kroku; dłuższe przejście — w krokach (razem do 100 lat)
  const newCycle = () => { const { on, ...opts } = base.cycle || {}; return createWeatherCycle({ ...opts, start: base.weather }); };
  const api = {
    get on() { return !!(cycle || cyclone); },
    get cyclone() { return cyclone ? cyclone.at : null; },
    get conditions() { return conditions(); },
    get now() { return cycle ? cycle.now : null; },
    get params() { return cycle ? cycle.params : null; },
    get elapsed() { return elapsed; },
    advance(s) { s = +s; if (!Number.isFinite(s) || s <= 0) return; s = Math.min(s, SPAN); elapsed += s; const c = cyclone || cycle, K = conditions(); if (c) { for (let left = s; left > 0; left -= DAY) c.step(Math.min(left, DAY)); apply(c.params); } if (K) K.step(s); },   // tylko skończony krok naprzód
    upcoming: (n = 6) => (cycle ? cycle.upcoming(n) : []),
    start(env = {}) {
      api.stop(); elapsed = 0;
      const a = env.light ? get('weather', env.light) : null;
      base = a || null;
      if (a && a.cyclone && a.cyclone.on) {
        cyclone = createCyclone(a.cyclone);   // z polem on: scena po nim poznaje, że ma niebo i wiatr cyklonu
        acc = 0; apply(cyclone.step(0));
        return true;
      }
      if (!a || !a.cycle || !a.cycle.on) return false;
      cycle = newCycle();
      acc = 0; apply(cycle.step(0));
      return true;
    },
    frame(dt) {
      elapsed += dt;
      const K = conditions(); if (K) K.step(dt);
      if (cyclone) { cyclone.step(dt); acc += dt; if (acc >= EVERY) { acc = 0; apply(cyclone.params); } return; }
      if (!cycle) { if (K && K.clock) { acc += dt; if (acc >= EVERY) { acc = 0; apply(null); } } return; }
      cycle.step(dt); acc += dt;
      if (acc >= EVERY) { acc = 0; apply(cycle.params); }
    },
    // w grze: przejście do pogody teraz (włącza zmienną pogodę, gdy zasób ją ma wyłączoną)
    force(id, seconds) {
      if (cyclone) throw new Error('the scene weather is a cyclone');
      if (!cycle && !base) throw new Error('the scene light is not a weather asset');
      const c = cycle || newCycle(), n = c.force(id, seconds);   // odrzucone polecenie nie włącza cyklu
      cycle = c; apply(cycle.params); return n;
    },
    // zapis gry: czas pogody i stan cyklu; starszy zapis — przewinięcie do każdego wymuszenia, wymuszenie, reszta
    // (wymuszenie późniejsze niż czas zapisu jest sprzeczne — pominięte)
    save() { return { elapsed: +elapsed.toFixed(3), ...(cycle ? { cycle: cycle.save() } : {}), ...(conditions() ? { conditions: conditions().save() } : {}) }; },
    restore(w) { back(w); const K = conditions(); if (K && w && w.conditions) K.load(w.conditions); },
    stop() { const had = !!(cycle || cyclone), K = conditions(); cycle = null; cyclone = null; if (K) K.reset(); if (had || (K && K.clock)) apply(null); },
  };
  function back(w) {
    const end = Number.isFinite(w && w.elapsed) && w.elapsed > 0 ? Math.min(w.elapsed, SPAN) : 0;
    if (w && w.cycle && !cyclone && base) { const c = newCycle(); if (c.load(w.cycle)) { cycle = c; elapsed = end; acc = 0; apply(cycle.params); return; } }
    const list = (Array.isArray(w && w.forces) ? w.forces : []).filter((f) => f && typeof f.id === 'string' && Number.isFinite(f.t) && f.t >= 0 && f.t <= end && Number.isFinite(f.s) && f.s >= 1 && f.s <= 36000).sort((a, b) => a.t - b.t);
    for (const f of list) { api.advance(f.t - elapsed); try { api.force(f.id, f.s); } catch { /* pogoda zasobu się zmieniła — wymuszenie przepada */ } }
    api.advance(end - elapsed);
  }
  return api;
}
