// Przedmioty na lądzie — pary, które mogą się stykać, i budzenie sąsiadów

import { G } from '../../../core/units.js';

export function itemPairs({ st, order, active, activeG, activeS, pairs, list, statics, moving }) {
  // pary przedmiotów do sprawdzenia: przedziały [x − r, x + r] po osi x (kolejność z poprzedniego kroku, sortowanie
  // przez wstawianie — prawie posortowane), potem w kolejności listy (i < j), jak przy sprawdzaniu każdej pary
  st.sweepAx = 'x'; st.groupsN = 0; st.freeN = 0; st.solidN = 0; st.fresh = false; st.tick = 0; st.coarseN = 0;
  const act = [], actP = [];   // bryły liczone w tym kroku (bez czekających w rzadszym kroku); actP — z nich te, które mogą mieć pary
  const NONE = [];
  const groupSet = new Set(), gLimit = new Map(), gCount = new Map(), gFull = new Set();
  function candidatePairs(act) {
    // kolejność z poprzedniego kroku; zmiana składu (dodane, usunięte, bryły w rzadszym kroku) — od nowa, sortowaniem
    // stabilnym (ten sam wynik co przez wstawianie, bez kosztu n² przy wielu bryłach)
    if (order.length !== act.length || order.some((it) => it.removed || it._inAct !== st.tick)) { order.length = 0; order.push(...act); st.fresh = true; }
    // oś zamiatania: ta, wzdłuż której przedmioty są najbardziej rozrzucone (stosy w rzędzie wzdłuż z nie dają par z całego rzędu)
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const it of act) { const p = it.p; if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.z < z0) z0 = p.z; if (p.z > z1) z1 = p.z; }
    const ax = z1 - z0 > (x1 - x0) * 1.25 ? 'z' : x1 - x0 > (z1 - z0) * 1.25 ? 'x' : st.sweepAx; st.sweepAx = ax;   // z zapasem — oś nie skacze
    for (let i = 0; i < act.length; i++) { const it = act[i], c = it.p[ax]; it._i = i; it._lo = c - it.hull.r; it._hi = c + it.hull.r + 1e-6; }
    if (st.fresh && order.length > 64) { order.sort((a, b) => a._lo - b._lo); st.fresh = false; }
    else { st.fresh = false; for (let i = 1; i < order.length; i++) { const x = order[i]; let j = i - 1; while (j >= 0 && order[j]._lo > x._lo) { order[j + 1] = order[j]; j--; } order[j + 1] = x; } }
    // bryły w grupie (gruz) nie zderzają się z bryłami tej samej grupy: osobna lista czynnych, przeglądana tylko przez
    // bryły spoza grupy (albo z innej grupy) — kupa gruzu nie daje par każdy z każdym; _gx — grupa wykluczenia w tym kroku
    // (null: bryła zderza się ze wszystkimi — bez grupy albo grupa poniżej limitu); bryły solid tej samej grupy zderzają się
    // ze sobą — trzecia lista (duże odłamki: płyty i belki układają się na sobie, drobnica dalej przez nie przenika)
    active.length = 0; activeG.length = 0; activeS.length = 0; pairs.length = 0;
    const n = act.length;
    const pair = (a, it) => { if ((a.sleep2 || a.held) && (it.sleep2 || it.held)) return; pairs.push(a._i < it._i ? a._i * n + it._i : it._i * n + a._i); };   // dwa śpiące — bez pary
    for (const it of order) {
      let w = 0; for (let k = 0; k < active.length; k++) if (active[k]._hi >= it._lo) active[w++] = active[k];
      active.length = w;
      for (const a of active) pair(a, it);
      if (!it._gx || st.groupsN > 1) {   // lista grupy czyszczona tylko wtedy, gdy się ją przegląda (przedziały rosną po osi)
        w = 0; for (let k = 0; k < activeG.length; k++) if (activeG[k]._hi >= it._lo) activeG[w++] = activeG[k];
        activeG.length = w;
        for (const a of activeG) if (a._gx !== it._gx) pair(a, it);
      }
      if (it._gx && it.solid) {
        w = 0; for (let k = 0; k < activeS.length; k++) if (activeS[k]._hi >= it._lo) activeS[w++] = activeS[k];
        activeS.length = w;
        for (const a of activeS) if (a._gx === it._gx) pair(a, it);
        activeS.push(it);
      }
      (it._gx ? activeG : active).push(it);
    }
    pairs.sort((x, y) => x - y);
    return pairs;
  }

  // rzadszy krok (coarseStep bryły, np. gruz DestructKit 1/60 s w świecie 1/240 s): bryła w grupie, do której w oknie K
  // kroków nic spoza jej grupy nie może dosięgnąć (inne bryły, prostopadłościany nieruchome i ruchome — z ich prędkością
  // i zapasem), liczy się raz na okno krokiem K·h: grunt, wiatr, grawitacja — te same prawa, krok jak w świecie
  // zniszczeń. Bliżej czegoś — wraca do kroku świata na całe okno. Wybór na początku okna, siatką 4 m.
  const CELL = 4, cellGrid = new Map();
  st.gridTick = -1;
  const cellKey = (i, j) => i * 73856093 ^ j * 19349663;
  function gridAdd(x, z, r, o) {
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
      const k = cellKey(i, j); let a = cellGrid.get(k); if (!a) cellGrid.set(k, a = []); a.push(o);
    }
  }
  function buildGrid(T) {
    st.gridTick = st.tick; cellGrid.clear();
    for (const o of list) if (!o.coarseStep || !o._gx || o.solid) { const r = o.hull.r + o.v.length() * T; gridAdd(o.p.x, o.p.z, r, { p: o.p, r, g: o._gx, s: o.solid }); }
    for (const o of statics) gridAdd(o.c.x, o.c.z, o.e[0] + o.e[1] + o.e[2], { p: o.c, r: o.e[0] + o.e[1] + o.e[2], g: null, s: false });
    for (const o of moving) { const r = o.e[0] + o.e[1] + o.e[2] + (o.v ? o.v.length() * T : 0); gridAdd(o.c.x, o.c.z, r, { p: o.c, r, g: null, s: false }); }
  }
  function isolated(it, T) {
    if (it.held || it.fixed || !it._gx) return false;
    const r = it.hull.r + it.v.length() * T + 0.5 * G * T * T + 0.05;
    // bryły innej grupy w świecie: też ich rzadszy krok (lista w siatce tylko bez coarseStep); inne grupy z rzadszym — nie
    if (st.groupsN > 1) return false;
    for (let i = Math.floor((it.p.x - r) / CELL); i <= Math.floor((it.p.x + r) / CELL); i++) for (let j = Math.floor((it.p.z - r) / CELL); j <= Math.floor((it.p.z + r) / CELL); j++) {
      const a = cellGrid.get(cellKey(i, j)); if (!a) continue;
      for (const o of a) { if (o.p === it.p || (o.g && o.g === it._gx && !(o.s && it.solid))) continue; const d = r + o.r; if (o.p.distanceToSquared(it.p) < d * d) return false; }
    }
    return true;
  }
  // krok bryły (_hb): czas od jej ostatniego liczenia — krok świata albo całe okno; przerwane okno oddaje czas, który minął
  const hOf = (it) => it._hb;
  // zmiana w otoczeniu w środku okna: bryła nowa, puszczona albo chwycona (held zmieniają też inni — chwytak, trąba).
  // Sąsiedzi w jej zasięgu wracają do kroku świata; bryły śpiące oparte o chwyconą budzą się (jak przy remove)
  const changed = [];
  function changes(h) {
    for (const it of changed) {
      if (it.held) { it.sleep2 = false; it.sleep = 0; wakeAround(it); }
      if (st.coarseN && !(it._gx && !it.solid && st.groupsN === 1)) for (const o of list) {
        if (o === it || !o._coarse || (it._gx && it._gx === o._gx && !(it.solid && o.solid))) continue;
        const T = Math.max(o.coarseStep, h), d = o.hull.r + it.hull.r + (o.v.length() + it.v.length()) * T + 0.5 * G * T * T + 0.05;
        if (o.p.distanceToSquared(it.p) < d * d) o._coarse = false;
      }
    }
    changed.length = 0;
  }
  // śpiące bryły przy tej, która znika albo jest zabierana: mogły na niej leżeć — budzą się (dalej liczy fizyka: stoją, gdy
  // mają inną podporę); bryły jednej grupy się nie podpierają (nie zderzają się ze sobą)
  const free = [];   // bryły spoza grup i duże (solid) z ostatniego kroku — tylko one mogą leżeć na drobnym gruzie
  function wakeAround(it) {
    const r = radius(it) + 0.05, c = it.hull ? it.hull.c : it.p;   // hull.c — miejsce z ostatniego kroku (chwycona mogła już odjechać)
    for (const o of it._gx && !it.solid && st.groupsN === 1 ? free : list) {
      if (!o.sleep2 || o === it || o.removed || (it.group && it.group === o.group && !(it.solid && o.solid) && !gFull.has(it.group))) continue;
      const d = r + radius(o); if (o.p.distanceToSquared(c) < d * d) { o.sleep2 = false; o.sleep = 0; }
    }
  }
  const radius = (it) => (it.hull ? it.hull.r : Math.hypot(...it.half));

  return { act, actP, NONE, groupSet, gLimit, gCount, gFull, candidatePairs, buildGrid, isolated, hOf, changed, changes, free, wakeAround };
}
