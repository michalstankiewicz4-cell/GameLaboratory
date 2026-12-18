// Laboratorium chemiczne — tablica pierwiastków i okno Pierwiastki.
// Część laboratorium (chemistry.js): kontekst C (context.js) — nazwy innych części rozpakowane na początku,
// a te, które powstają później albo się zmieniają, jako C.nazwa; swoje udostępnia przez share.
import { wlRGB } from '../../behaviors/land/chem/fluo.js';
import { FLAME_SALTS, SPECIES as SP0 } from '../../behaviors/land/chem/chem.js';
import { METALS, SHELF, OXIDANTS, nice } from '../../behaviors/land/chem/metals.js';
import { drawPeriodicTable } from '../../render/atoms/table.js';
import { CATS } from '../../models/atoms/elements.js';
import { props, phaseAt } from '../../models/atoms/props.js';
import { ION_FLUO } from '../../models/atoms/fluorescence.js';
import { T, num } from '../building-materials/lang.js';
import { share } from './context.js';

export function createElements(C) {
  const { $, byId, el, glassOf, metalJar, moveMetal, opt, statRows, status, swatch, vessels } = C;
  share(C, { elemSel: () => elemSel, elemUI: () => elemUI, ptUI: () => ptUI });

  /* ---------------- tablica pierwiastków ---------------- */
  // 118 pierwiastków (AtomKit + właściwości chemiczne): barwa kafelka według wybranej właściwości, stan skupienia
  // w zadanej temperaturze (z temperatur topnienia i wrzenia), szczegóły klikniętego pierwiastka i przewidywanie z reguł
  const PT = { mode: 'cat', T: 20, Z: 11 };
  const FLAME_OF = { Na: 'NaCl', K: 'KCl', Li: 'LiCl', Sr: 'SrCl2', Ca: 'CaCl2', Cu: 'CuCl2', Ba: 'BaCl2' };
  const lerpCol = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t)))).join(',')})`;
  const ramp = (t) => (t < 0.5 ? lerpCol([46, 94, 200], [235, 235, 225], t * 2) : lerpCol([235, 235, 225], [210, 60, 40], (t - 0.5) * 2));
  function ptStyle(Z) {
    const e = props(Z), m = PT.mode, none = { fill: '#2a2d31', ink: '#7a7f86', border: null };
    if (m === 'cat') return { fill: CATS[e.cat] ? CATS[e.cat].color : '#888', ink: '#111', border: Z === PT.Z ? '#ffb648' : null };
    let s = none;
    if (m === 'phase') { const p = phaseAt(e, PT.T); s = p === 'solid' ? { fill: '#8fa3b8', ink: '#111' } : p === 'liquid' ? { fill: '#3d7fd6', ink: '#fff' } : p === 'gas' ? { fill: '#e8eef4', ink: '#333' } : none; }
    else if (m === 'en' && e.en != null) s = { fill: ramp((e.en - 0.7) / 3.3), ink: '#111' };
    else if (m === 'redox' && e.redox) s = { fill: ramp((e.redox.E + 3.1) / 4.6), ink: '#111' };
    else if (m === 'density' && e.density != null) s = { fill: ramp(Math.log10(Math.max(1e-4, e.density) / 1e-4) / Math.log10(22.6 / 1e-4)), ink: '#111' };
    else if (m === 'ie' && e.ie[0] != null) s = { fill: ramp((e.ie[0] - 370) / 2000), ink: '#111' };
    else if (m === 'color') s = e.color ? { fill: e.color, ink: '#111' } : e.phase === 'gas' ? { fill: '#f4f6f8', ink: '#555' } : none;
    return { ...s, border: Z === PT.Z ? '#ffb648' : null };
  }
  function ptUI() {
    const box = $('ptBox'); if (!box) return;
    const MODES = { cat: T('Kategoria', 'Category'), phase: T('Stan skupienia w temperaturze', 'State at temperature'), en: T('Elektroujemność', 'Electronegativity'), redox: T('Potencjał standardowy E°', 'Standard potential E°'), ie: T('Energia jonizacji', 'Ionisation energy'), density: T('Gęstość', 'Density'), color: T('Barwa substancji prostej', 'Colour of the element') };
    const ms = el('select', {}); ms.append(...Object.entries(MODES).map(([k, t]) => opt(k, t))); ms.value = PT.mode; ms.onchange = () => { PT.mode = ms.value; ptUI(); };
    const kids = [el('div', { className: 'chemRow' }, ms)];
    if (PT.mode === 'phase') {
      const ts = el('input', { type: 'range', min: -273, max: 4000, step: 1, value: PT.T }), to = el('output', { textContent: `${PT.T} °C` });
      ts.oninput = () => { PT.T = +ts.value; to.textContent = `${PT.T} °C`; draw(); }; kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: 'T' }), ts, to));
    }
    const cvs = el('canvas', { className: 'chemPT', width: 900, height: 520 }), legend = el('div', { className: 'chemLegend' });
    const LEG = { phase: [T('stały', 'solid'), T('ciekły', 'liquid'), T('gaz', 'gas')], en: ['0,7', '4,0'], redox: ['−3,1 V', '+1,5 V'], ie: ['370', '2370 kJ/mol'], density: ['0,1 g/l', '22,6 g/cm³'] }[PT.mode];
    if (LEG) legend.append(...LEG.map((t) => el('span', { textContent: t })));
    let tbl = null; const draw = () => { const g = cvs.getContext('2d'); g.clearRect(0, 0, cvs.width, cvs.height); tbl = drawPeriodicTable(g, { x: 2, y: 2, w: cvs.width - 4, h: cvs.height - 4, style: ptStyle, font: 'IBM Plex Mono, monospace' }); };
    cvs.onclick = (ev) => { const r = cvs.getBoundingClientRect(), Z = tbl && tbl.cellAt((ev.clientX - r.left) * cvs.width / r.width, (ev.clientY - r.top) * cvs.height / r.height); if (Z) { PT.Z = Z; ptUI(); } };
    kids.push(cvs, legend); draw();
    // szczegóły
    const e = props(PT.Z);
    const ph = phaseAt(e, PT.T), PHN = { solid: T('stały', 'solid'), liquid: T('ciekły', 'liquid'), gas: T('gaz', 'gas') };
    kids.push(el('h3', { className: 'chemH chemKeep', textContent: `${e.Z} · ${e.symbol} — ${T(e.namePl, e.name)}` }));
    const fl = FLAME_OF[e.symbol] && FLAME_SALTS[FLAME_OF[e.symbol]];
    kids.push(statRows([
      [T('Masa atomowa', 'Atomic mass'), `${num(e.mass, 4)} u`], [T('Konfiguracja', 'Configuration'), e.config || '—'], [T('Grupa / okres / blok', 'Group / period / block'), `${e.group || '—'} / ${e.period} / ${e.block}`],
      [T('Wygląd', 'Appearance'), T(e.look || e.lookEn || '—', e.lookEn || '—')],
      [T(`Stan w ${PT.T} °C`, `State at ${PT.T} °C`), ph ? PHN[ph] : '—'],
      [T('Topnienie / wrzenie', 'Melts / boils'), `${e.melt != null ? num(e.melt - 273.15, 1) : '—'} / ${e.boil != null ? num(e.boil - 273.15, 0) : '—'} °C`],
      [T('Gęstość', 'Density'), e.density != null ? `${num(e.density, e.density < 1 ? 4 : 3)} ${e.phase === 'gas' ? 'g/l' : 'g/cm³'}` : '—'],
      [T('Elektroujemność', 'Electronegativity'), e.en != null ? num(e.en, 2) : '—'], [T('Energia jonizacji I / II / III', 'Ionisation energy I / II / III'), e.ie.map((x) => (x == null ? '—' : num(x, 0))).join(' / ') + ' kJ/mol'],
      [T('Powinowactwo elektronowe', 'Electron affinity'), e.ea != null ? `${num(e.ea, 1)} kJ/mol` : '—'], [T('Promień atomowy', 'Atomic radius'), e.radius != null ? `${e.radius} pm` : '—'],
      [T('Ciepło molowe', 'Molar heat capacity'), e.cpMol != null ? `${num(e.cpMol, 1)} J/(mol·K)` : '—'], [T('Stopnie utlenienia', 'Oxidation states'), e.ox || '—'],
      [T('Para redoks', 'Redox couple'), e.redox ? `${e.redox.label}  E° = ${e.redox.E >= 0 ? '+' : '−'}${num(Math.abs(e.redox.E), 2)} V` : '—'],
      ...(fl ? [[T('Barwa płomienia', 'Flame colour'), el('b', {}, swatch(fl.col), document.createTextNode(`${fl.nm} nm`))]] : []),
      // luminescencja jonów pod UV (dane: fluorescence.js)
      ...(ION_FLUO[e.symbol] || []).map((f) => [T(`Pod UV: ${f.ion}`, `Under UV: ${f.ion}`), el('b', {}, ...(f.vis ? [swatch(wlRGB(f.nm))] : []), document.createTextNode(`${f.nm} nm — ${T(f.pl, f.en)}`))]),
    ]));
    // przewidywanie z reguł dla metali (para M^n+/M): z wodą przy pH 7 i z kwasem, względem wodoru
    if (e.redox && e.redox.n) {
      const E = e.redox.E, w = -0.414 - E, a = -E;
      kids.push(el('h3', { className: 'chemH', textContent: T('Z reguł (bez kinetyki)', 'From the rules (without kinetics)') }));
      kids.push(statRows([[T('Z wodą (pH 7)', 'With water (pH 7)'), w > 0 ? T(`może wypierać wodór (siła napędowa ${num(w, 2)} V; o szybkości decyduje kinetyka, warstewki tlenku i wodorotlenku)`, `can displace hydrogen (driving force ${num(w, 2)} V; the rate depends on kinetics and oxide or hydroxide films)`) : T('nie wypiera wodoru', 'does not displace hydrogen')],
        [T('Z kwasem (pH 0)', 'With acid (pH 0)'), a > 0 ? T(`wypiera wodór (${num(a, 2)} V)`, `displaces hydrogen (${num(a, 2)} V)`) : T('nie wypiera wodoru (szlachetniejszy od wodoru)', 'does not displace hydrogen (nobler than hydrogen)')]]));
    }
    if (METALS[e.symbol]) { const b = el('button', { type: 'button', textContent: T('Weź z półki (okno Pierwiastki)', 'Take from the shelf (Elements window)') }); b.onclick = () => { elemSel.sym = e.symbol; elemSel.src = ''; elemUI(); if (window.LabWindows) window.LabWindows.show('elements', true); }; kids.push(el('div', { className: 'btns' }, b)); }
    box.replaceChildren(...kids);
  }

  /* ---------------- okno Pierwiastki ---------------- */
  const elemSel = { sym: 'Na', src: '', g: {} };
  const GR = { Li: [0.02, 0.5, 0.01, 0.05], Na: [0.02, 2, 0.01, 0.1], K: [0.02, 1, 0.01, 0.08], Ca: [0.05, 2, 0.05, 0.2], Mg: [0.05, 2, 0.05, 0.2], Al: [0.05, 2, 0.05, 0.3], Zn: [0.1, 5, 0.1, 1], Fe: [0.1, 5, 0.1, 1], Cu: [0.1, 5, 0.1, 1], Ga: [0.2, 10, 0.1, 2], Hg: [0.5, 30, 0.5, 5] };
  function elemUI() {
    const box = $('elemBox'); if (!box) return;
    const sym = elemSel.sym, D = METALS[sym], kids = [];
    const es = el('select', {}); es.append(...SHELF.map((k) => opt(k, `${k} — ${T(METALS[k].name, METALS[k].nameEn)}`))); es.value = sym; es.onchange = () => { elemSel.sym = es.value; elemSel.src = ''; elemUI(); };
    kids.push(el('div', { className: 'chemRow' }, es));
    kids.push(statRows([[T('Masa molowa', 'Molar mass'), `${num(D.M * 1000, 2)} g/mol`], [T('Gęstość', 'Density'), `${num(D.rhoS / 1000, 3)} g/cm³${D.rhoL ? ` (${T('ciecz', 'liquid')} ${num(D.rhoL / 1000, 3)})` : ''}`], [T('Topnienie / wrzenie', 'Melts / boils'), `${num(D.mp, 1)} / ${num(D.bp, 0)} °C`], ...(metalJar(sym) ? [[T('W słoiku', 'In the jar'), `${num(metalJar(sym).stockG, 1)} g`]] : [])]));
    const srcs = vessels.filter((v) => v.metals && v.metals.some((p) => p.sym === sym));
    const ss = el('select', {}); ss.append(opt('', T('z półki (słoik)', 'from the shelf (jar)')), ...srcs.map((v) => opt(v.id, `${T('z', 'from')} ${v.name} #${v.id}`))); ss.value = srcs.some((v) => String(v.id) === elemSel.src) ? elemSel.src : ''; ss.onchange = () => { elemSel.src = ss.value; elemUI(); };
    const dsts = glassOf().filter((v) => !v.burette && v.g.def.kind !== 'funnel' && String(v.id) !== ss.value);
    const ds = el('select', {}); ds.append(...dsts.map((v) => opt(v.id, `${T('do', 'into')} ${v.name} #${v.id}`))); const dk = dsts.find((v) => v.id === elemSel.dst) || (C.selected && dsts.includes(C.selected) ? C.selected : null); if (dk) ds.value = String(dk.id); ds.onchange = () => { elemSel.dst = +ds.value; };
    const [lo, hi, step, def] = GR[sym], am = el('input', { type: 'range', min: lo, max: hi, step, value: elemSel.g[sym] ?? def }), ao = el('output', { textContent: `${num(+am.value, step < 0.1 ? 2 : 1)} g` });
    am.oninput = () => { elemSel.g[sym] = +am.value; ao.textContent = `${num(+am.value, step < 0.1 ? 2 : 1)} g`; };
    const go = el('button', { type: 'button', textContent: D.alkali || sym === 'Ga' && !ss.value ? T('Przełóż pęsetą', 'Move with tweezers') : T('Przenieś (pęseta / pipeta)', 'Move (tweezers / pipette)') });
    go.onclick = () => { const src = ss.value ? byId(+ss.value) : metalJar(sym), dst = byId(+ds.value); if (!dst) return status(T('Dodaj naczynie (okno Sprzęt), np. probówkę.', 'Add a vessel (Equipment window), e.g. a test tube.')); moveMetal(src, dst, sym, +am.value); };
    kids.push(el('div', { className: 'chemRow' }, ss), el('div', { className: 'chemRow' }, ds), el('div', { className: 'chemRow' }, am, ao, go));
    const NOTE = {
      Li: ['Najlżejszy metal (0,53 g/cm³) — pływa nawet po oleju i etanolu. Z wodą reaguje spokojnie, nie topi się (topnieje w 180,5 °C); płomień karminowy.', 'The lightest metal (0.53 g/cm³) — floats even on oil and ethanol. Reacts calmly with water and does not melt (melts at 180.5 °C); crimson flame.'],
      Na: ['Na wodzie topi się od ciepła reakcji w srebrną kulkę i krąży pchany wodorem; duży kawałek albo przyciśnięty do ścianki może się zapalić (żółty płomień), za duży wybucha. W etanolu tonie i reaguje powoli.', 'On water the heat of reaction melts it into a silver ball that skates around pushed by hydrogen; a large piece, or one pinned to the wall, may ignite (yellow flame), a too large one explodes. In ethanol it sinks and reacts slowly.'],
      K: ['Najbardziej reaktywny z trzech: na wodzie od razu się zapala (fioletowy płomień), w etanolu reaguje wyraźnie. Na powietrzu matowieje w kilka sekund; topi się w 63,5 °C.', 'The most reactive of the three: on water it ignites at once (lilac flame), in ethanol it reacts clearly. In air it tarnishes within seconds; melts at 63.5 °C.'],
      Ga: ['Topi się w 29,8 °C (w dłoni); ciekły łatwo się przechładza i potrafi zostać ciekły w temperaturze pokojowej, dopóki nie zarodkuje (wtedy krzepnie i ogrzewa się do 29,8 °C). Przy krzepnięciu rozszerza się. Z wodą i etanolem nie reaguje.', 'Melts at 29.8 °C (in the hand); the liquid supercools easily and can stay liquid at room temperature until it nucleates (then it freezes and warms to 29.8 °C). Expands on freezing. Does not react with water or ethanol.'],
      Hg: ['Ciekła w temperaturze pokojowej, bardzo ciężka (13,5 g/cm³) — tonie pod wodą i etanolem, nie zwilża szkła (wypukły menisk). Nie reaguje z wodą ani etanolem. Paruje (opary trujące), tym szybciej, im cieplej; wrze w 356,7 °C. Pod wodą nie paruje.', 'Liquid at room temperature, very heavy (13.5 g/cm³) — sinks under water and ethanol, does not wet glass (convex meniscus). Does not react with water or ethanol. Evaporates (toxic vapour), faster when warmer; boils at 356.7 °C. It does not evaporate under water.'],
    };
    // przewidywanie z reguł: potencjał metalu względem wodoru (z nadnapięciem) i jonów w roztworze
    if (D.E !== null && D.ion) {
      const EH7 = -0.414, gW = EH7 - D.E - (D.eta || 0), gA = -D.E - (D.eta || 0), disp = OXIDANTS.filter((X) => X.ion !== D.ion && X.E > D.E + 0.02 && D.kd).map((X) => SP0[X.ion] ? SP0[X.ion].f : X.ion);
      const v = (x) => `${x >= 0 ? '+' : '−'}${num(Math.abs(x), 2)} V`;
      kids.push(el('h3', { className: 'chemH', textContent: T('Z reguł (E° i nadnapięcie wodoru)', 'From the rules (E° and hydrogen overpotential)') }));
      kids.push(statRows([[T('Para redoks', 'Redox couple'), `${nice(D.ion + '(aq)')}/${sym}  E° = ${v(D.E)}`],
        [T('Z wodą (pH 7)', 'With water (pH 7)'), gW > 0 ? (D.passive ? T('chroni go warstewka tlenku', 'protected by an oxide film') : D.film < 0.1 ? T('wypiera wodór, ale hamuje go warstewka wodorotlenku (szybciej na gorąco)', 'displaces hydrogen, slowed by a hydroxide film (faster when hot)') : T('wypiera wodór', 'displaces hydrogen')) : T('nie reaguje', 'no reaction')],
        [T('Z kwasem (1 mol/dm³)', 'With acid (1 mol/dm³)'), gA > 0 ? (D.passive ? T('wypiera wodór po rozpuszczeniu tlenku', 'displaces hydrogen once the oxide dissolves') : T('wypiera wodór', 'displaces hydrogen')) : T('nie reaguje (szlachetniejszy od wodoru)', 'no reaction (nobler than hydrogen)')],
        ...(disp.length ? [[T('Wypiera z roztworu', 'Displaces from solution'), disp.join(', ')]] : [])]));
    }
    if (NOTE[sym]) kids.push(el('p', { className: 'note', textContent: T(...NOTE[sym]) }));
    kids.push(el('p', { className: 'note', textContent: T('Grzanie: naczynie na trójnogu nad palnikiem, w łapie statywu nad płomieniem albo na płycie mieszadła. Wodę i etanol 96 % dolewa się z półki (okno Naczynie): z butelki albo kroplami z zakraplacza (0,05 ml na kroplę).', 'Heating: the vessel on the tripod over the burner, in a stand clamp over the flame or on the stirrer hotplate. Water and 96 % ethanol are added from the shelf (Vessel window): from a bottle or drop by drop from a dropper (0.05 ml a drop).') }));
    box.replaceChildren(...kids);
  }
}
