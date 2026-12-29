// Wyciek pamięci karty graficznej (tools/quality.mjs, tryb 'leak'): laboratorium otwarte z licznikiem żywych obiektów
// WebGL (bufory, tekstury, bufory ramki i renderbufory — create… minus delete… na każdym kontekście strony), potem
// przełączane listami wyboru na pasku narzędzi i w panelach (kilka list, kilka pozycji każdej — zwykle model, wariant,
// tryb): cztery pełne obejścia tej samej drogi. Pierwsze wypełnia pamięci podręczne (czasem i drugie — efekty tworzone
// przy pierwszym użyciu, strzały w locie), dalej stan powinien stać — wzrost po każdym z dwóch ostatnich obejść to
// obiekty, których przebudowa nie zwalnia.
//   leak/gpu — po drugim, trzecim i czwartym obejściu przybywało za każdym razem więcej niż próg (każdy rodzaj osobno),
//     a cztery dalsze obejścia to potwierdziły;
//   leak/material — ostrzeżenie: tak samo rośnie liczba materiałów Three.js narysowanych i nie zwolnionych (dispose). Karta ich
//     nie liczy (programy są wspólne), ale każdy trzyma swój program i wpis w rendererze — N-356, N-358, N-380;
//   leak/no-switch — sprawdzenie nie ruszyło (niepełne); strona bez list do przełączania — nic do sprawdzenia, bez zgłoszenia.
//   probeLeak({ browser, base, url, timeout, log }) → findings; leakSelfTest(browser, base) → [niepowodzenia]
import { openContext } from '../shared/headless.mjs';
import { SAMPLE, withSample } from './sample.mjs';

const MAX_SELECTS = 3, MAX_OPTIONS = 6, PASSES = 4, WAIT = 350;

// licznik w stronie: przed jej skryptami, na prototypach obu kontekstów WebGL
function hookGL() {
  const live = (window.__glLive = { buffer: 0, texture: 0, framebuffer: 0, renderbuffer: 0 });
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue;
    for (const k of Object.keys(live)) {
      const name = k[0].toUpperCase() + k.slice(1), mk = C.prototype['create' + name], del = C.prototype['delete' + name];
      if (!mk || mk.__q) continue;
      C.prototype['create' + name] = function (...a) { const o = mk.apply(this, a); if (o) live[k]++; return o; };
      C.prototype['delete' + name] = function (o, ...a) { if (o && !o.__qGone) { o.__qGone = true; live[k]--; } return del.call(this, o, ...a); };
      C.prototype['create' + name].__q = true;
    }
  }
}

// materiały: renderer słucha „dispose” każdego materiału, który pierwszy raz rysuje — od tej chwili do dispose() żyje
async function hookMaterials() {
  try {
    const { Material } = await import(new URL('/vendor/three/three.module.js', location.href).href), P = Material.prototype, add = P.addEventListener, end = P.dispose, on = new WeakSet(), live = window.__glLive;
    live.material = 0;
    P.addEventListener = function (type, fn) { if (type === 'dispose' && !on.has(this)) { on.add(this); live.material++; } return add.call(this, type, fn); };
    P.dispose = function () { if (on.delete(this)) live.material--; return end.call(this); };
  } catch { /* strona bez Three.js — bez licznika */ }
}

// strona próbna: każda zmiana listy buduje trzy bryły od nowa; good — stare materiały zwolnione
const sample = (good) => `<!doctype html><select id="s"><option>a</option><option>b</option><option>c</option></select><script type="module">
import * as T from '/vendor/three/three.module.js'; const R = new T.WebGLRenderer(), S = new T.Scene(), C = new T.PerspectiveCamera(50, 1, 0.1, 10); C.position.z = 5; document.body.append(R.domElement);
const build = () => { for (const m of [...S.children]) { S.remove(m); m.geometry.dispose(); if (${good}) m.material.dispose(); } for (let i = 0; i < 3; i++) S.add(new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial())); }; build(); s.onchange = build; R.setAnimationLoop(() => R.render(S, C));</script>`;
export async function leakSelfTest(browser, base) {
  const fails = [];
  for (const good of [false, true]) {
    const f = await probeLeak({ browser: withSample(browser, sample(good)), base, url: SAMPLE, timeout: 30000 }), hit = f.some((x) => x.rule === 'leak/material');
    if (good ? f.length : !hit || f.length > 1) fails.push(`leak/material: ${good ? 'flagged its good sample' : 'missed its bad sample'}${f[0] ? ` (${f[0].rule}: ${f[0].msg.slice(0, 120)})` : ''}`);
  }
  return fails;
}

export async function probeLeak({ browser, base, url, timeout = 60000, log = () => {} }) {
  const out = [], add = (rule, msg, level = 'error') => out.push({ rule, level, page: url, mode: 'leak', msg: String(msg).slice(0, 400) });
  const ctx = await openContext(browser, { viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(hookGL);
  const page = await ctx.newPage();
  let note = '';
  try {
    await page.goto(base + url, { waitUntil: 'domcontentloaded', timeout });
    await page.waitForFunction(() => !document.querySelector('.labLoad'), null, { timeout }).catch(() => {});
    await page.waitForTimeout(1500);
    await page.evaluate(hookMaterials);
    const r = await page.evaluate(async ({ MAX_SELECTS, MAX_OPTIONS, PASSES, WAIT, BUDGET }) => {
      // listy: widoczne, 2+ pozycje, bez wyboru języka i jakości zapisu; pasek narzędzi najpierw, potem panele
      const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
      const sel = [...document.querySelectorAll('.bar select, [data-window] select, .panel select, select')]
        .filter((s, i, a) => a.indexOf(s) === i && vis(s) && !s.disabled && s.options.length >= 2 && !/lang|quality|preset|theme/i.test(s.id + ' ' + s.name))
        .slice(0, MAX_SELECTS);
      if (!sel.length) return { none: true };
      const settle = async () => {
        await new Promise((ok) => setTimeout(ok, WAIT));
        for (let i = 0; i < 60 && document.querySelector('.labLoad'); i++) await new Promise((ok) => setTimeout(ok, 250));   // długa przebudowa
        await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      };
      const pick = async (s, i) => { s.selectedIndex = i; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); await settle(); };
      const start = sel.map((s) => s.selectedIndex), snaps = [];
      // czas jednej zmiany (próbna zmiana pierwszej listy tam i z powrotem): wolne laboratorium (teren, sceny) dostaje
      // mniej pozycji na listę, żeby cztery obejścia zmieściły się w budżecie strony — droga każdego obejścia ta sama
      const t0 = performance.now(); await pick(sel[0], (start[0] + 1) % sel[0].options.length); await pick(sel[0], start[0]);
      const per = (performance.now() - t0) / 2;
      // przebudowa po kilkanaście sekund (bryły z bloków): mniej list, najmniej jedna
      while (sel.length > 1 && per * PASSES * 3 * sel.length > BUDGET * 1.5) sel.pop();
      const picks = Math.max(sel.length * 3, Math.floor(BUDGET / per / PASSES));
      let cnt = MAX_OPTIONS; while (cnt > 2 && sel.reduce((a, s) => a + Math.min(cnt, s.options.length) + 1, 0) > picks) cnt--;
      const pass = async () => {
        for (let n = 0; n < sel.length; n++) {
          const s = sel[n], cnt0 = Math.min(cnt, s.options.length);
          for (let i = 0; i < cnt0; i++) if (!s.options[i].disabled) await pick(s, i);
          await pick(s, start[n]);   // z powrotem — ten sam stan na końcu każdego obejścia
        }
        snaps.push({ ...window.__glLive });
      };
      for (let p = 0; p < PASSES; p++) await pass();
      // rośnie po każdym obejściu? Laboratorium efektów ma w chwili pomiaru raz mniej, raz więcej żywych wybuchów, więc
      // podejrzenie potwierdzają cztery dalsze obejścia: wyciek jest wtedy zawsze powyżej wszystkich poprzednich
      const lim = (v) => Math.max(4, Math.round(v * 0.02)), grew = (k) => [1, 2].every((i) => snaps[i + 1][k] - snaps[i][k] > lim(snaps[i][k]));
      let leaks = Object.keys(snaps[0]).filter(grew);
      if (leaks.length) {
        for (let p = 0; p < PASSES; p++) await pass();
        const top = (k) => Math.max(...snaps.slice(1, PASSES).map((x) => x[k]));
        leaks = leaks.filter((k) => Math.min(...snaps.slice(PASSES).map((x) => x[k])) > top(k) + lim(top(k)));
      }
      return { snaps, leaks, cnt, lists: sel.map((s) => s.id || s.name || s.options[0].text) };
    }, { MAX_SELECTS, MAX_OPTIONS, PASSES, WAIT, BUDGET: Math.max(60000, timeout * 1.5) });
    if (r.none) { note = ' — no lists to switch'; out.skip = 'no lists to switch: the counters were not compared'; }
    else {   // bez list do przełączania — nic do sprawdzenia (bez zgłoszenia)
      note = ` — ${r.lists.length} list(s) × ${r.cnt}, buffers ${r.snaps.map((x) => x.buffer).join('→')}, textures ${r.snaps.map((x) => x.texture).join('→')}${r.snaps[0].material == null ? '' : `, materials ${r.snaps.map((x) => x.material).join('→')}`}`;
      for (const k of r.leaks) {
        if (k === 'material') { add('leak/material', `materials drawn and not disposed: ${r.snaps.map((x) => x[k]).join(' → ')} — growing after every identical pass over the lists ${r.lists.join(', ')}: a rebuild disposes geometry but not its own materials`, 'warning'); continue; }
        add('leak/gpu', `${k}s: ${r.snaps.map((x) => x[k]).join(' → ')} — growing after every identical pass over the lists ${r.lists.join(', ')}: something rebuilt is not disposed`);
      }
    }
  } catch (e) {
    if (/Execution context was destroyed|navigation/i.test(e.message)) { note = ' — a list opens another page: nothing to compare'; if (!out.length) out.skip = 'a list opens another page: the counters were not compared'; }   // lista-nawigacja (np. wybór obrazu przez adres)
    else add('leak/no-switch', `the leak check did not run: ${String(e.message).split('\n')[0]}`, 'incomplete');
  } finally {
    await ctx.close();
  }
  log(`${out.some((f) => f.level === 'error') ? 'FAIL' : out.skip ? 'skip' : 'ok  '} leak   ${url}${out.filter((f) => f.level === 'error').length ? ` (${out.length})` : ''}${note}`);
  return out;
}
