// Dwie szybkie zmiany (tools/quality.mjs, tryb 'race') — rodzina „starszy wynik zastępuje nowszy” (audyt GPT, P-02, P-06,
// P-21, P-53, P-121, P-284): laboratorium zaczyna liczyć pierwszy wybór, zaraz potem drugi, a gdy pierwszy skończy później,
// zostaje na ekranie, choć lista pokazuje drugi. Próba przełącza listy wyboru strony: A, potem od razu B, i patrzy, co zostało.
//   Podpis stanu: obraz — suma narysowanych wierzchołków w klatce (na prototypach WebGL), tekst — okna laboratorium bez
//   Wydajności. Najpierw spokojnie: B, A, B; podpis liczy się tylko wtedy, gdy B wyszło dwa razy tak samo i inaczej niż A
//   (losowe i ruchome sceny odpadają same). Potem szybko: A i B — naraz i w kilku chwilach liczenia A.
//   Cisza liczy się w klatkach, nie w samym czasie: gdy maszyna liczy klatkę sekundami, na ekranie jest jeszcze poprzedni
//   wybór (fałszywy alarm na maszynie CI: ciała niebieskie, 0.204.7) — bez trzech nowych klatek nie ma wyniku.
//   race/stale — po szybkiej zmianie na B stan jest taki jak po A, powtórzone dwa razy;
//   race/no-switch — sprawdzenie nie ruszyło (niepełne); strona bez list albo bez porównywalnych podpisów — bez zgłoszenia.
//   probeRace({ browser, base, url, timeout, log }) → findings
//   raceSelfTest(browser) → [niepowodzenia] — strona próbna z tym błędem musi wypaść, taka sama z numerem żądania — przejść
import { openContext } from '../shared/headless.mjs';

const MAX_SELECTS = 4, PATIENCE = 20000,   // najdłuższe czekanie na spokój po jednej zmianie (ms; ciężka strona na wolnej maszynie liczy klatkę sekundami)
   GAPS = [0, 0.35, 0.65, 0.9];   // przerwa przed drugą zmianą: ułamek czasu, jaki zajmuje pierwsza (także tuż przed jej końcem)

// licznik wierzchołków w klatce: przed skryptami strony, na prototypach obu kontekstów
function hookDraws() {
  const s = (window.__draws = { now: 0, last: 0, ticks: 0 });
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue;
    for (const [name, i, n] of [['drawArrays', 2, -1], ['drawElements', 1, -1], ['drawArraysInstanced', 2, 3], ['drawElementsInstanced', 1, 4]]) {
      const f = C.prototype[name]; if (!f) continue;
      C.prototype[name] = function (...a) { s.now += a[i] * (n < 0 ? 1 : a[n]); return f.apply(this, a); };
    }
  }
  const tick = () => { s.ticks++; if (s.now) { s.last = s.now; s.now = 0; } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
}

// strona próbna: dwie pozycje, pierwsza liczy się dłużej; guard — wynik starszego żądania odrzucany
const sample = (guard) => `<!doctype html><div class="panel"><select id="s"><option>slow</option><option>fast</option></select><p id="o">slow</p></div>
<script>let no = 0; s.onchange = () => { const v = s.options[s.selectedIndex].text, my = ++no; setTimeout(() => { if (${guard} && my !== no) return; o.textContent = 'result: ' + v; }, v === 'slow' ? 900 : 100); };</script>`;
export async function raceSelfTest(browser) {
  const fails = [];
  for (const guard of [false, true]) {
    const f = await probeRace({ browser, base: 'data:text/html,', url: encodeURIComponent(sample(guard)), timeout: 30000 });
    if (guard ? f.length : !f.some((x) => x.rule === 'race/stale')) fails.push(`race/stale: ${guard ? 'flagged its good sample' : 'missed its bad sample'}${f[0] ? ` (${f[0].msg.slice(0, 120)})` : ''}`);
  }
  return fails;
}

export async function probeRace({ browser, base, url, timeout = 60000, log = () => {} }) {
  const out = [], add = (rule, msg, level = 'error') => out.push({ rule, level, page: url, mode: 'race', msg: String(msg).slice(0, 400) });
  const ctx = await openContext(browser, { viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(hookDraws);
  const page = await ctx.newPage(); let note = '';
  try {
    await page.goto(base + url, { waitUntil: 'domcontentloaded', timeout });
    await page.waitForFunction(() => !document.querySelector('.labLoad'), null, { timeout }).catch(() => {});
    await page.waitForTimeout(1500);
    const r = await page.evaluate(async ({ MAX_SELECTS, GAPS, BUDGET, PATIENCE }) => {
      const t0 = performance.now(), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
      const lists = [...document.querySelectorAll('.bar select, [data-window] select, .panel select, select')]
        .filter((s, i, a) => a.indexOf(s) === i && vis(s) && !s.disabled && [...s.options].filter((o) => !o.disabled).length >= 2 && !/lang|quality|preset|theme/i.test(s.id + ' ' + s.name)).slice(0, MAX_SELECTS);
      if (!lists.length) return { none: true };
      const text = () => [...document.querySelectorAll('[data-window], .panel, #status')].filter((e) => vis(e) && !e.closest('[data-std="perf"]') && !e.querySelector('[data-std="perf"]')).map((e) => e.innerText).join('\n').replace(/\d+([.,]\d+)?\s*(ms|s|fps|kl\.\/s)\b/g, '');
      const sign = () => ({ draw: window.__draws.last, text: text() });
      const eq = (a, b) => ({ draw: a.draw === b.draw, text: a.text === b.text });
      // stan spokojny: bez karty ładowania i podpis bez zmian przez 1,25 s (strona może liczyć po cichu) albo koniec cierpliwości
      const settle = async () => {
        const t = performance.now(), n0 = window.__draws.ticks, fresh = () => window.__draws.ticks - n0 >= 3; await wait(250); let a = sign(), took = 0, quiet = 0, n = n0;
        for (let i = 0; i < 80 && performance.now() - t < PATIENCE; i++) { await wait(250); if (document.querySelector('.labLoad')) { took = performance.now() - t; quiet = 0; continue; }
          const b = sign(), e = eq(a, b), moved = window.__draws.ticks !== n; a = b; n = window.__draws.ticks; if (e.draw && e.text) { if (moved && fresh() && ++quiet >= 5) break; } else { quiet = 0; took = performance.now() - t; } }
        return Object.assign(a, { took: Math.max(took, 120), fresh: fresh() });   // took — do ostatniej zmiany na stronie
      };
      const pick = (s, i) => { s.selectedIndex = i; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); };
      const stale = [], done = [], late = () => performance.now() - t0 > BUDGET;
      for (const s of lists) {
        if (late() || !s.isConnected || s.options.length < 2) break;
        const first = s.selectedIndex, usable = [...s.options].map((o, i) => i).filter((i) => !s.options[i].disabled), other = usable.find((i) => i !== first && i > first) ?? usable.find((i) => i !== first);
        if (other == null) continue;
        for (const [A, B] of [[first, other], [other, first]]) {   // wolniejszy może być każdy z dwóch
          if (late()) break;
          pick(s, B); const b1 = await settle(); if (late()) break; pick(s, A); const a1 = await settle(); if (late()) break; pick(s, B); const b2 = await settle();
          const same = eq(b1, b2), diff = eq(a1, b1), use = ['draw', 'text'].filter((k) => same[k] && !diff[k] && b1[k]);
          if (!use.length) continue;
          done.push(s.id || s.name || s.options[0].text);
          for (const gap of GAPS) {
            if (late()) break;
            const quick = async () => { pick(s, A); if (gap) await wait(gap * a1.took); pick(s, B); const x = await settle(), e = eq(x, a1); return x.fresh ? use.filter((k) => e[k]) : []; };
            const bad = await quick(); if (!bad.length || s.selectedIndex !== B) continue;
            const again = await quick();
            if (again.length && s.selectedIndex === B) { stale.push({ list: s.id || s.name || '?', a: s.options[A].text, b: s.options[B].text, gap: Math.round(gap * a1.took), by: again }); break; }
          }
        }
        if (s.isConnected && s.selectedIndex !== first) { pick(s, first); await settle(); }
      }
      return { stale, done: [...new Set(done)], lists: lists.map((s) => s.id || s.name || s.options[0].text) };
    }, { MAX_SELECTS, GAPS, PATIENCE, BUDGET: Math.min(90000, Math.max(60000, timeout)) });
    if (r.none) note = ' — no lists to switch';
    else {
      note = ` — compared: ${r.done.join(', ') || 'nothing (random or moving views)'} of ${r.lists.join(', ')}`;
      for (const x of r.stale) add('race/stale', `list "${x.list}": "${x.a}", then ${x.gap ? `${x.gap} ms later` : 'at once'} "${x.b}" — the list says "${x.b}", but the ${x.by.map((k) => (k === 'draw' ? 'picture' : 'text')).join(' and ')} is still that of "${x.a}": an older result replaced the newer one (keep a request number and drop late results)`);
    }
  } catch (e) {
    if (/Execution context was destroyed|navigation/i.test(e.message)) note = ' — a list opens another page: nothing to compare';
    else add('race/no-switch', `the race check did not run: ${String(e.message).split('\n')[0]}`, 'incomplete');
  } finally { await ctx.close(); }
  log(`${out.some((f) => f.level === 'error') ? 'FAIL' : 'ok  '} race   ${url}${note}`);
  return out;
}
