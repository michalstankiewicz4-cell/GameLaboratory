// Zepsute zapisy gry (tools/quality.mjs, tryb 'saves'): każda gotowa scena na stronie gry (play.html?scene=<id>) —
// gra rusza, robi zapis, potem wczytuje jego kopie z popsutymi polami (po jednej części naraz: stan zachowania obiektu,
// świat, reguły, pogoda, UI, kamera, czas — reszta zapisu poprawna, żeby wczytanie doszło do tej części). Popsucie jak
// w trybie 'mutate' (null, '__proto__', 1e300, zły typ). Dobra odpowiedź: wczytanie albo { ok: false, error } z opisem.
// Zgłasza:
//   save/internal-error — wczytanie skończyło się TypeError / ReferenceError / przepełnionym stosem (także w opisie
//     błędu, który restore() zwraca) — zapis nie został sprawdzony przed użyciem;
//   save/pageerror — wyjątek strony w klatkach po wczytaniu (np. NaN dalej w pętli gry);
//   save/no-save — gra nie zapisała się (sprawdzenie tej sceny niepełne);
//   save/partial — po MAX_FOUND zgłoszeniach dalsze popsute zapisy tej sceny pominięte (niepełne: historia nie uznaje
//     wtedy nieobecnych błędów za naprawione); zapis poprawny na końcu jest sprawdzany zawsze.
//   probeSaves({ browser, base, scene, timeout, log }) → findings
import { openContext } from '../shared/headless.mjs';
import { mutate } from './probe.mjs';

const KINDS = [0, 1, 2, 5];   // indeksy rodzajów popsucia w mutate(): null, '__proto__', 1e300, zły typ
const MAX_PARTS = 40;         // najwyżej tyle części zapisu na scenę (czas przebiegu); więcej — zgłoszenie save/partial
const MAX_FOUND = 6;          // jedna scena — najwyżej tyle zgłoszeń z popsutych zapisów
const INTERNAL = /\b(TypeError|ReferenceError)\b|is not a function|Cannot read propert|Cannot set propert|is not iterable|Cannot convert|Maximum call stack|Invalid array length|is not a constructor/;

export async function probeSaves({ browser, base, scene, timeout = 60000, log = () => {} }) {
  const url = `play.html?scene=${scene}`, page0 = `editor/index.html?scene=${scene}`;
  const out = [], add = (rule, msg, level = 'error') => out.push({ rule, level, page: page0, mode: 'saves', msg: String(msg).slice(0, 400) });
  const ctx = await openContext(browser, { viewport: { width: 1100, height: 700 }, bypassCSP: true });   // popsucie w stronie — new Function z mutate()
  const page = await ctx.newPage();
  let errs = [], tally = { ok: 0, rejected: 0 }, note = '';
  page.on('pageerror', (e) => errs.push(e.message));
  try {
    await page.goto(base + url, { waitUntil: 'domcontentloaded', timeout });
    await page.waitForFunction(() => window.game && window.game.scene, null, { timeout });
    await page.waitForFunction(() => !document.querySelector('.labLoad'), null, { timeout }).catch(() => {});
    const parts = await page.evaluate(async (MAX) => {
      const g = window.game; g.start();
      await new Promise((r) => setTimeout(r, 1500));
      const r = g.save('quick', 'quality', true);
      if (!r || !r.ok || !r.data) return { error: (r && r.error) || 'no save' };
      window.__qSave = r.data;
      // części do popsucia: stan każdego zachowania (po jednym obiekcie na rodzaj), światy, reszta pól
      const S = r.data, list = [], seen = new Set();
      // pola całej gry i światy najpierw: przy limicie odpadają dalsze zachowania, a nie całe grupy
      for (const k of ['rules', 'weather', 'ui', 'camera', 'time', 'phase', 'player']) if (S[k] !== undefined) list.push([k]);
      for (const k of Object.keys(S.worlds || {})) list.push(['worlds', k]);
      for (const [id, o] of Object.entries(S.objects || {})) if (o && !seen.has(o.behavior)) { seen.add(o.behavior); list.push(['objects', id, 'state']); }
      return { parts: list.slice(0, MAX), total: list.length };
    }, MAX_PARTS);
    if (parts.error) { add('save/no-save', `the game did not save: ${parts.error}`, 'incomplete'); return out; }
    if (parts.total > parts.parts.length) add('save/partial', `${parts.parts.length} of ${parts.total} parts of the save chosen for breaking`, 'incomplete');
    if (errs.length) { add('save/pageerror', `before loading: ${errs[0]}`); errs = []; }
    let done = 0; const all = parts.parts.length * KINDS.length;
    broken: for (const path of parts.parts) {
      for (const k of KINDS) {
        const res = await page.evaluate(async ({ path, k, src }) => {
          const S = JSON.parse(JSON.stringify(window.__qSave));
          // eslint-disable-next-line no-new-func
          const mut = new Function('return ' + src)();
          let o = S; for (let i = 0; i < path.length - 1; i++) o = o[path[i]];
          o[path[path.length - 1]] = mut(o[path[path.length - 1]], k);
          let r;
          try { r = window.game.restore(S); } catch (e) { return { threw: `${e && e.name}: ${e && e.message}` }; }
          await new Promise((ok) => setTimeout(ok, 350));   // kilka klatek gry po wczytaniu
          return { ok: !!(r && r.ok), error: r && r.error ? String(r.error) : '' };
        }, { path, k, src: mutate.toString() });
        done++; if (res.ok) tally.ok++; else tally.rejected++;
        const where = `${path.join('.')} (${['null', "'__proto__'", '1e300', '0', '-1', 'a wrong type'][k]})`;
        if (res.threw) add('save/internal-error', `game.restore threw with a broken ${where}: ${res.threw}`);
        else if (!res.ok && INTERNAL.test(res.error)) add('save/internal-error', `loading a save with a broken ${where} failed inside: ${res.error}`);
        if (errs.length) { add('save/pageerror', `after loading a save with a broken ${where}: ${errs[0]}`); errs = []; }
        if (out.filter((f) => f.level === 'error').length >= MAX_FOUND && done < all) { add('save/partial', `stopped after ${out.length} findings: ${done} of ${all} broken saves tried`, 'incomplete'); break broken; }
      }
    }
    // na koniec zapis poprawny: musi się wczytać (sprawdzenie, że popsute wczytania nie zostawiły gry w złym stanie)
    const fin = await page.evaluate(async () => { try { const r = window.game.restore(JSON.parse(JSON.stringify(window.__qSave))); if (!(r && r.ok)) return String(r && r.error); await new Promise((ok) => setTimeout(ok, 350)); return ''; } catch (e) { return `${e.name}: ${e.message}`; } });
    if (fin) add('save/internal-error', `the good save did not load after the broken ones: ${fin}`);
    if (errs.length) { add('save/pageerror', `after loading the good save at the end: ${errs[0]}`); errs = []; }
    note = ` — ${parts.parts.length} part(s), ${done} of ${all} broken saves, loaded ${tally.ok}, refused ${tally.rejected}`;
  } catch (e) {
    add('save/no-save', `the scene did not open or start: ${String(e.message).split('\n')[0]}`, 'incomplete');
  } finally {
    await ctx.close();
  }
  log(`${out.some((f) => f.level === 'error') ? 'FAIL' : 'ok  '} saves  ${page0}${out.length ? ` (${out.length})` : ''}${note}`);
  return out;
}
