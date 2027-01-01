// Warsztat — okno z częściami i pomiarami

import { WS_PARTS, partDef } from '../../../models/mech/workshop/catalog.js';
import { T, tr } from '../lang.js';
import { listAssets, removeAsset } from '../../../scene/assets.js';
import { onGestureEnd, onFocusLoss } from '../../../core/gesture.js';
import { TAU } from './grid.js';

export function workshopPanel({
  el, shop, links, isSoft, name, rebuild, dropLink, link, save, fmt, parts, make, ELC, FLU, OPT, remove, saveAs, loadAs, dropPlace, clear,
  exampleLin, exampleElec, exampleLight, exampleFluid, example, pressDev, rotateSel, startLink,
}) {
  /* ---------------- okno ---------------- */
  const box = document.getElementById('wsPanel');
  let typeSel = WS_PARTS[0].type, newParams = {};
  // kontrolka parametru: lista albo suwak; onInput — na bieżąco, onCommit — po puszczeniu (przebudowa części)
  function paramRow(q, v, onInput, onCommit, disabled = false) {
    const fmtV = (x) => (q.unit === '%' ? `${Math.round(x * 100)} %` : q.unit === 'mm' ? `${Math.round(x * 1000)} mm` : q.unit ? `${String(x).replace('.', T(',', '.'))} ${q.unit}` : String(x));
    let c, o = null;
    if (q.type === 'select') { c = el('select', {}); c.append(...q.options.map(([k, t]) => el('option', { value: String(k), textContent: t }))); c.value = String(v); c.onchange = () => { const x = isNaN(+c.value) ? c.value : +c.value; if (onInput) onInput(x); if (onCommit) onCommit(x); }; }
    else { c = el('input', { type: 'range', min: q.min, max: q.max, step: q.step, value: v }); o = el('output', { textContent: fmtV(v) }); c.oninput = () => { o.textContent = fmtV(+c.value); if (onInput) onInput(+c.value); }; c.onchange = () => { if (onCommit) onCommit(+c.value); }; }
    c.disabled = disabled; if (disabled) c.title = 'Ustawiane przez połączenie';
    return el('div', { className: 'row' }, el('span', { textContent: q.label }), c, ...(o ? [o] : []));
  }
  // zmiana parametru ustawionej części: przebudowa i ponowne dopasowanie jej połączeń mechanicznych (kable zostają)
  function editPart(pt, key, v) {
    const mine = links.filter((l) => (l.a === pt || l.b === pt) && !isSoft(l)); mine.forEach(dropLink);
    rebuild(pt, key, v); pt.params[key] = v;
    const fails = [];
    for (const l of mine) { const r = link(l.b, l.a); if (!links.some((x) => (x.a === l.a && x.b === l.b) || (x.a === l.b && x.b === l.a))) fails.push(`${name(l.a === pt ? l.b : l.a)}: ${r}`); }
    shop.msg = fails.length ? T(`Zmieniono ${name(pt)}. Rozłączone, bo już nie pasują — ${fails.join('; ')}`, `Changed ${name(pt)}. Disconnected because they no longer fit — ${fails.join('; ')}`) : mine.length ? T(`Zmieniono ${name(pt)} — połączenia dopasowane na nowo.`, `Changed ${name(pt)} — connections refitted.`) : T(`Zmieniono ${name(pt)}.`, `Changed ${name(pt)}.`);
    shop.sel = pt; shop.dirty = true; save(); buildUI();
  }
  function buildUI() {
    if (!box) return;
    const def = partDef(typeSel), kids = [];
    kids.push(el('h3', { textContent: 'Katalog' }));
    const ts = el('select', {}); ts.append(...WS_PARTS.map((d) => el('option', { value: d.type, textContent: d.name }))); ts.value = typeSel; ts.onchange = () => { typeSel = ts.value; newParams = {}; buildUI(); };
    kids.push(el('div', { className: 'row' }, el('span', { textContent: 'Część' }), ts));
    for (const q of def.params) kids.push(paramRow(q, newParams[q.key] ?? q.def, (v) => { newParams[q.key] = v; }));
    const ins = el('button', { type: 'button', textContent: 'Wstaw na stół' }); ins.onclick = () => { dropPlace(); shop.place = make(typeSel, newParams); shop.msg = T('Wskaż miejsce na stole i kliknij (Esc — anuluj).', 'Point to a place on the table and click (Esc — cancel).'); buildUI(); };
    kids.push(el('div', { className: 'btns' }, ins));
    kids.push(el('h3', { textContent: 'Napęd' }));
    const run = el('button', { type: 'button', textContent: shop.running ? 'Zatrzymaj' : 'Uruchom', className: shop.running ? 'on' : '' }); run.onclick = () => { shop.running = !shop.running; buildUI(); };
    const ex = el('button', { type: 'button', textContent: 'Przykład: obrót' }); ex.onclick = example;
    const ex2 = el('button', { type: 'button', textContent: 'Przykład: przesuw' }); ex2.onclick = exampleLin;
    const ex3 = el('button', { type: 'button', textContent: 'Przykład: prąd' }); ex3.onclick = exampleElec;
    const ex4 = el('button', { type: 'button', textContent: 'Przykład: płyn' }); ex4.onclick = exampleFluid;
    const ex5 = el('button', { type: 'button', textContent: 'Przykład: światło' }); ex5.onclick = exampleLight;
    const feed = ELC.feed;
    if (feed && feed.mode === 'dol') { run.disabled = true; run.title = 'Silnik zasilany bezpośrednio przez stycznik — uruchamiasz go przyciskiem START.'; }
    else if (feed) run.title = 'RUN / STOP falownika (zadawanie z suwaka „Falownik”).';
    const cl = el('button', { type: 'button', textContent: 'Wyczyść stół' }); cl.onclick = () => clear(true);
    kids.push(el('div', { className: 'btns' }, run, ex, ex2, ex3, ex4, ex5, cl));
    const rr = el('input', { type: 'range', min: -1500, max: 1500, step: 10, value: shop.rpm }), ro = el('output', { textContent: `${shop.rpm} ${T('obr/min', 'rpm')}` }); rr.oninput = () => { shop.rpm = +rr.value; ro.textContent = `${shop.rpm} ${T('obr/min', 'rpm')}`; save(); };
    const br = el('input', { type: 'range', min: 0, max: 100, step: 1, value: shop.brake }), bo = el('output', { textContent: `${shop.brake} N·m` }); br.oninput = () => { shop.brake = +br.value; bo.textContent = `${shop.brake} N·m`; save(); };
    kids.push(el('div', { className: 'row' }, el('span', { textContent: 'Falownik' }), rr, ro), el('div', { className: 'row' }, el('span', { textContent: 'Hamulec' }), br, bo));
    kids.push(el('h3', { textContent: shop.sel ? name(shop.sel) : 'Kliknij część na stole' }));
    if (shop.sel) {
      kids.push(el('div', { className: 'stats' }, ...shop.sel.b.props.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: String(b) })])));
      // edycja ustawionej części: parametry z katalogu; połączenia dopasowują się na nowo (parametr z połączenia — zablokowany)
      const pt = shop.sel, conn = links.some((l) => l.a === pt || l.b === pt);
      if (pt.def.params.length) kids.push(el('p', { className: 'sub', textContent: 'Parametry' }));
      for (const q of pt.def.params) kids.push(paramRow(q, pt.params[q.key], null, (v) => editPart(pt, q.key, v), q.auto && conn));
      if (pt.b.el === 'src') { const b = el('button', { type: 'button', textContent: pt.b.api.on ? 'Wyłącznik: WŁ' : 'Wyłącznik: WYŁ', className: pt.b.api.on ? 'on' : '' }); b.onclick = () => { pt.b.api.press('power'); buildUI(); }; kids.push(el('div', { className: 'btns' }, b)); }
      if (pt.b.op === 'laser' || pt.b.op === 'led') { const b = el('button', { type: 'button', textContent: OPT.isOn(pt) ? 'Wyłącz źródło' : 'Włącz źródło', className: OPT.isOn(pt) ? 'on' : '' }); b.onclick = () => { OPT.toggle(pt); buildUI(); }; kids.push(el('div', { className: 'btns' }, b)); }
      if (pt.b.fl === 'valve') { const b = el('button', { type: 'button', textContent: pt.params.open > 0.5 ? 'Zamknij zawór' : 'Otwórz zawór' }); b.onclick = () => { pressDev(pt, true); buildUI(); }; kids.push(el('div', { className: 'btns' }, b)); }
      if (pt.b.fl === 'tank') { const b = el('button', { type: 'button', textContent: 'Dolej wody do 90 %' }); b.onclick = () => { FLU.refill(pt); }; kids.push(el('div', { className: 'btns' }, b)); }
      if (pt.b.fl === 'bucket') { const b = el('button', { type: 'button', textContent: 'Wylej do zbiornika' }); b.onclick = () => { const m = FLU.pourBack(pt, parts.filter((p) => p.b.fl === 'tank')); shop.msg = m === false ? T('Na stole nie ma zbiornika.', 'There is no tank on the table.') : T(`Wylano ${fmt(m * 1000, 2)} l do zbiornika.`, `Poured ${fmt(m * 1000, 2)} l into the tank.`); buildUI(); }; kids.push(el('div', { className: 'btns' }, b)); }
      if (pt.b.el === 'btn') {
        const b = el('button', { type: 'button', textContent: pt.b.kind === 'estop' ? (pt.b.api.latched ? 'Odblokuj grzybek' : 'Wciśnij grzybek') : 'Naciśnij (przytrzymaj)' });
        // puszcza też gest przerwany (pointercancel), utrata okna i przebudowa panelu pod palcem — słucha całe okno
        b.onpointerdown = () => {
          pressDev(pt, true); if (pt.b.kind === 'estop') { buildUI(); return; }
          const up = () => { offs.forEach((f) => f()); if (shop.pressing === pt) pressDev(pt, false); }, offs = [onGestureEnd(window, up, { capture: true }), onFocusLoss(up)];
          b.onpointerleave = up;
        };
        kids.push(el('div', { className: 'btns' }, b));
      }
      const lk = el('button', { type: 'button', textContent: shop.linkFrom ? 'Wskaż drugą część…' : 'Połącz z… (L)', className: shop.linkFrom ? 'on' : '' }); lk.onclick = startLink;
      const rt = el('button', { type: 'button', textContent: 'Obróć 90° (R)' }); rt.onclick = rotateSel;
      const rm = el('button', { type: 'button', textContent: 'Usuń (Del)' }); rm.onclick = () => { remove(shop.sel); save(); buildUI(); };
      kids.push(el('div', { className: 'btns' }, lk, rt, rm));
      const my = links.filter((l) => l.a === shop.sel || l.b === shop.sel);
      if (my.length) kids.push(el('ul', { className: 'ports' }, ...my.map((l) => { const o = l.a === shop.sel ? l.b : l.a, li = el('li', { textContent: `${shop.KIND[l.kind] ? tr(shop.KIND[l.kind]) : l.kind} — ${name(o)} ` }), x = el('button', { type: 'button', textContent: '✕', title: 'Rozłącz' }); x.onclick = () => { dropLink(l); save(); buildUI(); }; li.append(x); return li; })));
    }
    if (shop.msg) kids.push(el('p', { className: 'note', textContent: shop.msg }));
    kids.push(el('div', { className: 'stats', id: 'wsStats' }));
    if (parts.length) {   // wszystkie części na stole: klik — wybór, ✕ — usunięcie
      kids.push(el('h3', { textContent: `${T('Na stole', 'On the table')} (${parts.length})` }));
      kids.push(el('ul', { className: 'ports list' }, ...parts.map((p) => { const li = el('li', { textContent: name(p), className: p === shop.sel ? 'cur' : '' }), x = el('button', { type: 'button', textContent: '✕', title: 'Usuń (Del)' }); li.onclick = () => { shop.sel = p; buildUI(); }; x.onclick = (e) => { e.stopPropagation(); remove(p); save(); buildUI(); }; li.append(x); return li; })));
    }
    kids.push(el('p', { className: 'note', textContent: 'Obsługa: wybierz część w katalogu → Wstaw → kliknij na stole. Kliknij część → „Połącz z…” → kliknij drugą: pierwsza dopasuje się do drugiej (piasta na wał, wał w sprzęgło, łożysko pod wał, koło do koła, łańcuch, pas). Niepołączoną część można przeciągać. R — obrót, Del — usunięcie, Esc — anulowanie. Prąd: połącz urządzenia kablami (zasilanie → przyciski → stycznik, zasilanie → stycznik → falownik → silnik); kliknięcie podłączonego przycisku albo zasilania obsługuje je. Płyn: zbiornik → pompa → zawór → dysza wężami, dysza z wiadrem (staje nad nim); pompę zasila się jak silnik, kliknięcie zaworu go otwiera i zamyka. Światło: „Połącz z…” ustawia element optyczny na wiązce wychodzącej z drugiego (źródła, soczewki, lustra, pryzmatu); kąt na stole — parametr „Obrót na stole”. Parametry wybranej części można zmieniać.' }));
    // zapis pod nazwą
    kids.push(el('h3', { textContent: T('Zapis', 'Save') }));
    const names = listAssets('machine'), sv = el('select', { title: T('Maszyny zapisane pod nazwą: wybór wczytuje', 'Machines saved under a name: pick one to load it') });
    sv.append(el('option', { value: '', textContent: names.length ? '—' : T('jeszcze brak', 'none yet') }), ...names.map((n) => el('option', { value: n, textContent: n }))); sv.value = names.includes(shop.savedName) ? shop.savedName : '';
    sv.onchange = () => { if (!sv.value) return; try { loadAs(sv.value); shop.msg = T(`Wczytano „${sv.value}”.`, `Loaded "${sv.value}".`); } catch (e) { shop.msg = e.message; } buildUI(); };
    const nm = el('input', { type: 'text', maxLength: 40, value: shop.savedName });
    const bs = el('button', { type: 'button', textContent: T('Zapisz pod tą nazwą', 'Save under this name') });
    bs.onclick = () => { try { const n = saveAs(nm.value); shop.msg = T(`Zapisano „${n}”.`, `Saved "${n}".`); } catch (e) { shop.msg = e.message; } buildUI(); };
    const bd = el('button', { type: 'button', textContent: T('Usuń zapisaną', 'Delete saved') });
    bd.onclick = () => { const n = sv.value || nm.value.trim(); if (!n) return; if (!removeAsset('machine', n)) { shop.msg = T('Nie usunięto: przeglądarka nie pozwoliła zapisać (pamięć pełna albo zablokowana).', 'Not deleted: the browser did not let me save (storage full or blocked).'); buildUI(); return; } if (shop.savedName === n) shop.savedName = ''; shop.msg = T(`Usunięto „${n}”.`, `Deleted "${n}".`); buildUI(); };
    kids.push(el('div', { className: 'row' }, el('span', { textContent: T('Zapisane', 'Saved') }), sv), el('div', { className: 'row' }, el('span', { textContent: T('Nazwa', 'Name') }), nm), el('div', { className: 'btns' }, bs, bd),
      el('p', { className: 'note', textContent: T('Zapisana maszyna (części, połączenia, kable, węże) to zasób z nazwą: w edytorze sceny wybierz ją dla modelu Maszyna z Warsztatu (Maszyny). W scenie stoi jako model.', 'A saved machine (parts, links, cables, hoses) is a named asset: in the scene editor pick it for a Workshop machine model (Machines). In the scene it stands as a model.') }));
    box.replaceChildren(...kids);
    renderStats();
  }
  shop.KIND = { hose: 'wąż przezroczysty 12 × 3', pour: 'dysza nad wiadrem', ctl: 'przewód sterowniczy 3 × 1 mm²', pwr: 'przewód zasilający 5G2,5', mot: 'przewód silnikowy', mount: 'osadzenie', support: 'podpora (łożysko)', mesh: 'zazębienie', chain: 'łańcuch', belt: 'pas', rack: 'listwa zębata', screw: 'śruba — nakrętka', crank: 'korbowód' };
  function renderStats() {
    const s = document.getElementById('wsStats'); if (!s) return;
    const rows = [];
    if (shop.solved && shop.solved.motor && shop.drive) {
      const st = shop.drive.state, mo = shop.drive.els.get(shop.solved.motor.id);
      rows.push(['Silnik', `${fmt(st.omega * 60 / TAU, 0)} ${T('obr/min', 'rpm')} · ${fmt(st.Tm, 2)} N·m · ${fmt(st.P, 0)} W`]);
      if (shop.solved.brakeP) { const e = shop.drive.els.get(shop.solved.brakeP.id); rows.push(['Wyjście (hamulec)', `${fmt(e.omega * 60 / TAU, 1)} ${T('obr/min', 'rpm')} · ${T('przełożenie', 'ratio')} 1 : ${fmt(Math.abs(1 / (e.r || 1e-9)), 2)} · ${fmt(st.Pout || 0, 0)} W`]); }
      rows.push(['Bezwładność zredukowana', `${fmt(st.Jeff * 1e4, 2)} kg·cm²`]);
      rows.push(...ELC.stats(st, shop.solved.motor.b));
      void mo;
    }
    rows.push(...FLU.stats(), ...OPT.stats());
    const w = shop.solved ? shop.solved.warn || [] : [];
    s.replaceChildren(...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })]), ...w.map((x) => el('p', { className: 'warn', textContent: '⚠ ' + x })));
  }

  return { buildUI, renderStats, editPart };
}
