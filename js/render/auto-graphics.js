// Grafika samoczynna w czasie gry (jak preset AUTO i rozdzielczość automatyczna w Space — js/scene/resolution.js):
//   rozdzielczość idzie za klatkami — w dół po 1,5 s wolnych klatek, w górę po 4 s szybkich (AutoResolution z potoku
//   kamery), między 0,5 a górną granicą gracza (gfx.maxRes; powyżej 1 — nadpróbkowanie: drobne szczegóły nie migają);
//   preset AUTO dodatkowo schodzi stopień niżej (MIN), gdy nawet najniższa rozdzielczość nie trzyma klatek przez 6 s,
//   i wraca wyżej po 20 s zapasu na najwyższej (przy limicie klatek albo odświeżaniu ekranu zapasu nie widać — wtedy po
//   20 s równych klatek próbuje; gdy próba się nie uda, następna czeka dwa razy dłużej). Pierwsze 6 s bez zmian (shadery się kompilują — to nic nie mówi
//   o klatkach); po zmianie stopnia — znowu 6 s.
// createAutoGraphics({ look, settings }) → { frame(), reset() } — frame co klatkę gry (czas klatki mierzy sam, zegarem
//   strony — krok gry bywa przycięty); zmiany stopnia zapisuje
//   w ustawieniach (gfx.autoTier i wartości stopnia — bez tych, które przebudowują świat albo przeliczają shadery)
import { AutoResolution } from './sea/look.js';
import { GFX_TIERS, AUTO_KEEP } from '../core/settings.js';

const WARMUP = 6, TIER_DOWN = 6, TIER_UP = 20, ORDER = ['min', 'normal', 'max'];

export function createAutoGraphics({ look, settings }) {
  let res = null, warm = 0, low = 0, high = 0, key = '', prev = 0, wait = 1, tried = 0;   // wait — mnożnik czasu do następnej próby, tried — ile jeszcze trwa ostatnia [s]
  const reset = () => { res = null; warm = 0; low = high = 0; prev = 0; wait = 1; tried = 0; };
  function frame() {
    const now = performance.now(), dtMs = prev ? Math.min(1000, now - prev) : 16.7; prev = now;
    const g = settings.data.gfx;
    if (g.resMode !== 'auto') { if (res) reset(); return; }
    const cap = g.fpsCap ? 1000 / g.fpsCap : 0, target = Math.max(1000 / g.targetFps, cap);
    const k = `${g.targetFps}|${g.maxRes}|${g.fpsCap}`;
    if (!res || k !== key) { key = k; res = new AutoResolution({ target, min: 0.5, max: g.maxRes }); res.scale = Math.min(g.maxRes, look.scale || 1); warm = 0; low = high = 0; }   // nowy cel: rozgrzewka i liczniki od zera
    if ((warm += dtMs / 1000) < WARMUP) return;
    const s = res.update(dtMs);
    if (Math.abs(s - look.scale) > 1e-3) look.setScale(s);
    if (g.preset !== 'auto') { low = high = 0; return; }
    const dt = dtMs / 1000, tier = ORDER.indexOf(g.autoTier);
    low = s <= res.min + 1e-3 && res.avg > target * 1.12 ? low + dt : 0;
    const spare = res.avg < target * 0.7;
    high = s >= res.max - 1e-3 && (spare || res.steady) ? high + dt : 0;
    if (tried && (tried -= dt) <= 0) { tried = 0; wait = 1; }
    let next = null;
    if (low > TIER_DOWN && tier > 0) next = ORDER[tier - 1];
    else if (high > TIER_UP * (spare ? 1 : wait) && tier < ORDER.length - 1) next = ORDER[tier + 1];
    if (!next) return;
    if (ORDER.indexOf(next) > tier) tried = 60; else if (tried) { wait = Math.min(32, wait * 2); tried = 0; }
    low = high = 0; warm = 0;
    const patch = { ...GFX_TIERS[next] }; AUTO_KEEP.forEach((x) => { delete patch[x]; });
    settings.update((d) => { Object.assign(d.gfx, patch, { autoTier: next, preset: 'auto' }); });
  }
  return { frame, reset };
}
