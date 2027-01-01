// Kuźnia — okna: stal, praca, pomiary, ocena wyrobu i pasek stanu

import { HAMMERS } from '../../models/workshop/forge-tools.js';
import { STEELS, ALLOY, LIMITS, ELEMENT_Z, critical, flowStress, fullComp, iron } from '../../behaviors/land/forge/steel.js';
import { glow } from '../../render/forge/optics.js';
import { drawPeriodicTable } from '../../render/atoms/table.js';
import { element } from '../../models/atoms/elements.js';
import { mixer } from '../../audio/mixer.js';
import { T } from '../building-materials/lang.js';

export function forgePanel({ shop, $, el, num, BEVELS, S, save, SNAME, FG, ground, BL, newBillet, buildHammer, AIR, OVEN, envFn }) {
/* ---------------- okna ---------------- */
// barwa żaru po nazwie (tablice kowalskie) — tylko opis; obraz liczy prawo Plancka
const HEAT_NAMES = [[480, ['bez żaru', 'no glow']], [580, ['ledwo widoczna czerwień (w ciemności)', 'faint red (in the dark)']], [680, ['ciemnoczerwona', 'dark red']], [780, ['wiśniowa', 'cherry red']],
  [880, ['jasnowiśniowa', 'bright cherry']], [980, ['pomarańczowa', 'orange']], [1100, ['jasnopomarańczowa', 'bright orange']], [1200, ['żółta', 'yellow']], [1300, ['jasnożółta', 'bright yellow']], [9999, ['biała (spawalnicza)', 'white (welding)']]];
const heatName = (Tc) => { for (const [t, n] of HEAT_NAMES) if (Tc < t) return T(n[0], n[1]); return ''; };
shop.ui = {
  steelTab: 'A', elem: 'C',
  steel() {
    const box = $('steelSet'); if (!box) return;
    const key = shop.ui.steelTab === 'A' ? 'compA' : 'compB', nameKey = shop.ui.steelTab === 'A' ? 'nameA' : 'nameB', comp = fullComp(S[key]);
    const tabs = el('div', { className: 'tabs' });
    for (const t of ['A', 'B']) { const b = el('button', { type: 'button', textContent: `${T('Stal', 'Steel')} ${t}: ${S[t === 'A' ? 'nameA' : 'nameB']}`, className: t === shop.ui.steelTab ? 'on' : '' }); b.onclick = () => { shop.ui.steelTab = t; shop.ui.steel(); }; tabs.append(b); }
    const pre = el('div', { className: 'presets' });
    for (const [id, st] of Object.entries(STEELS)) { const b = el('button', { type: 'button', textContent: st.name, title: T(st.note[0], st.note[1]), className: S[nameKey] === id ? 'on' : '' }); b.onclick = () => { S[key] = { ...st.comp }; S[nameKey] = id; save(); shop.ui.steel(); }; pre.append(b); }
    // tablica: Fe (osnowa) i dodatki stopowe ze wzorów; reszta przygaszona
    const cvs = el('canvas', { className: 'ptable', width: 540, height: 312 }), allowed = new Map(Object.entries(ELEMENT_Z).map(([s, z]) => [z, s]));
    const draw = () => {
      const g = cvs.getContext('2d'); g.clearRect(0, 0, cvs.width, cvs.height);
      return drawPeriodicTable(g, { x: 2, y: 2, w: cvs.width - 4, h: cvs.height - 4, font: 'IBM Plex Mono, monospace', style: (Z) => {
        const s = allowed.get(Z); if (!s) return { fill: '#1d1f22', ink: '#3b3e42', border: null };
        const v = s === 'Fe' ? iron(comp) : comp[s]; const on = s === shop.ui.elem;
        return { fill: s === 'Fe' ? '#8e9094' : v > 0 ? '#e0b04a' : '#e9b6a8', ink: '#111', border: on ? '#ffffff' : null };
      } });
    };
    let tbl = draw();
    cvs.onclick = (ev) => { const r = cvs.getBoundingClientRect(), Z = tbl.cellAt((ev.clientX - r.left) * cvs.width / r.width, (ev.clientY - r.top) * cvs.height / r.height); const s = allowed.get(Z); if (s && s !== 'Fe') { shop.ui.elem = s; shop.ui.steel(); } };
    const e = element(ELEMENT_Z[shop.ui.elem]);
    const rg = el('input', { type: 'range', min: LIMITS[shop.ui.elem][0], max: LIMITS[shop.ui.elem][1], step: shop.ui.elem === 'C' ? 0.01 : 0.05, value: comp[shop.ui.elem] });
    const out = el('output', { textContent: `${num(comp[shop.ui.elem], 2)} %` });
    rg.oninput = () => { out.textContent = `${num(+rg.value, 2)} %`; };
    rg.onchange = () => { S[key] = { ...fullComp(S[key]), [shop.ui.elem]: +rg.value }; S[nameKey] = T('własna', 'custom'); save(); shop.ui.steel(); };
    const cr = critical(comp);
    const compTxt = `Fe ${num(iron(comp), 2)} · ` + ALLOY.filter((k) => comp[k] > 0).map((k) => `${k} ${num(comp[k], 2)}`).join(' · ');
    const rows = (list) => { const t = el('table', { className: 'specs' }); for (const [a, b] of list) t.append(el('tr', {}, el('td', { textContent: a }), el('td', { textContent: b }))); return t; };
    const pack = [];
    const ri = (label, k, min, max, step, unit, fn) => { const r = el('input', { type: 'range', min, max, step, value: S[k] }), o = el('output', { textContent: `${num(S[k], step < 1 ? 1 : 0)} ${unit}` }); r.oninput = () => { o.textContent = `${num(+r.value, step < 1 ? 1 : 0)} ${unit}`; }; r.onchange = () => { S[k] = +r.value; save(); if (fn) fn(); }; return el('div', { className: 'row' }, el('span', { textContent: label }), r, o); };
    const single = el('input', { type: 'checkbox', checked: S.single }); single.onchange = () => { S.single = single.checked; save(); shop.ui.steel(); };
    pack.push(el('label', { className: 'row' }, el('span', { textContent: T('Jedna stal (A)', 'One steel (A)') }), single, el('span')));
    if (!S.single) pack.push(ri(T('Warstw', 'Layers'), 'layers', 3, 41, 2, ''), ri(T('Grubość A', 'Thickness A'), 'tA', 0.5, 6, 0.1, 'mm'), ri(T('Grubość B', 'Thickness B'), 'tB', 0.3, 6, 0.1, 'mm'));
    else pack.push(ri(T('Grubość', 'Thickness'), 'tA', 2, 6, 0.1, '×4 mm'));
    pack.push(ri(T('Szerokość', 'Width'), 'width', 15, 60, 1, 'mm'), ri(T('Długość', 'Length'), 'length', 50, 200, 5, 'mm'));
    const go = el('button', { type: 'button', textContent: T('Nowy pakiet', 'New billet') }); go.onclick = () => newBillet();
    box.replaceChildren(el('h3', { textContent: T('Stal', 'Steel') }), tabs, pre,
      el('p', { className: 'note', textContent: T('Kliknij pierwiastek w tablicy (żelazo to osnowa; dodatki: C, Mn, Si, Ni, Cr, Mo, V) i ustaw zawartość.', 'Click an element (iron is the base; additions: C, Mn, Si, Ni, Cr, Mo, V) and set its content.') }),
      cvs, el('div', { className: 'row' }, el('span', { textContent: `${e.symbol} — ${T(e.namePl, e.name)}` }), rg, out), el('div', { className: 'comp', textContent: compTxt }),
      rows([[T('Ac1 (początek austenitu)', 'Ac1 (austenite starts)'), `${num(cr.Ac1)} °C`], [cr.hyper ? T('Acm (cementyt rozpuszczony)', 'Acm (cementite dissolved)') : T('Ac3 (sam austenit)', 'Ac3 (all austenite)'), `${num(cr.upper)} °C`],
        [T('Ms (początek martenzytu)', 'Ms (martensite start)'), `${num(cr.Ms)} °C`], [T('Chłodzenie na 90 % martenzytu', 'Cooling for 90 % martensite'), `${num(cr.Vc90, cr.Vc90 < 10 ? 1 : 0)} °C/s`],
        [T('Zgrzewanie', 'Forge welding'), `${num(cr.weld[0])}–${num(cr.weld[1])} °C`], [T('Przepalenie', 'Burning'), `> ${num(cr.burn)} °C`], [T('Twardość martenzytu', 'Martensite hardness'), `${num(Math.min(20 + 60 * Math.sqrt(comp.C), 66))} HRC`]]),
      el('h3', { textContent: T('Pakiet', 'Billet') }), ...pack, go);
  },
  live() {
    const box = $('bLive'); if (!box || !shop.billet) return;
    const s = shop.billet.stats(), cr = shop.billet.cr; shop.billet._H = s.H;
    const rows = (list) => { const t = el('table', { className: 'specs' }); for (const [a, b] of list) t.append(el('tr', {}, el('td', { textContent: a }), el('td', { textContent: b }))); return t; };
    const sw = el('span', { className: 'hot' }); { const g = glow(Math.max(s.Tmax, 300)), m = Math.max(...g.rgb) || 1, L = Math.min(1, Math.log10(1 + g.L) / 3); sw.style.backgroundColor = s.Tmax > 480 ? `rgb(${g.rgb.map((v) => Math.round(255 * Math.pow(v / m * L, 1 / 2.2))).join(',')})` : '#3a3a3a'; }
    const phase = `${num(s.a * 100)} / ${num(s.m * 100)} / ${num(s.p * 100)} %`;
    const out = [el('h3', { textContent: T('Kęs', 'Billet') }), rows([
      [T('Wymiary', 'Size'), `${num(s.L * 1000)} × ${num(s.W * 1000)} × ${num(s.H * 1000, 1)} mm (${T('typowa grubość', 'typical thickness')} ${num(s.Hmed * 1000, 1)})`], [T('Masa', 'Mass'), `${num(s.mass * 1000)} g (${T('zgorzelina', 'scale')} −${num(s.loss * 1000, 1)} g)`],
      [T('Warstwy', 'Layers'), `${s.layers}${s.ops.length > 1 ? ` (${s.ops.slice(1).map((k) => '×' + k).join(' ')})` : ''}`],
      [T('Temperatura', 'Temperature'), `${num(s.Tavg)} °C (${num(s.Tmin)}–${num(s.Tmax)})`], [T('Barwa żaru', 'Heat colour'), heatName(s.Tmax)],
      [T('Austenit / martenzyt / perlit', 'Austenite / martensite / pearlite'), phase], [T('Zgrzanie warstw', 'Layers welded'), `${num(s.weld * 100)} %${shop.billet.fluxOn ? T(' · boraks', ' · borax') : ''}`],
      [T('Twardość', 'Hardness'), s.hrcMax ? `${num(s.hrc ?? 0)} HRC (${s.hrcMin ? num(s.hrcMin) : '<20'}–${num(s.hrcMax)})` : `${num(s.hv)} HV`],
      [T('Opór pod młotem (ε̇ = 100/s)', 'Flow stress (ε̇ = 100/s)'), `${num(flowStress(shop.billet.comp.C, s.Tavg, 0.2, 100))} MPa`],
    ])];
    out[1].querySelector('tr:nth-child(5) td:last-child').prepend(sw);
    const warn = [];
    if (BL.station === 'anvil' && (s.Tavg < 600 || (shop.billet.comp.C >= 0.5 && s.Tavg < cr.Ac1 - 50))) warn.push(T('Za zimno na kucie stali wysokowęglowej — pęka.', 'Too cold to forge high-carbon steel — it cracks.'));
    if (s.Tmax > cr.burn) warn.push(T('Przepalenie: iskry, granice ziaren topią się.', 'Burning: sparks, grain boundaries melt.'));
    if (s.crack > 0.5) warn.push(T('Pęknięcia od kucia za zimno.', 'Cracks from cold forging.'));
    if (s.weld < 0.99 && s.Tmax >= cr.weld[0]) warn.push(shop.billet.fluxOn ? T('Temperatura zgrzewania — uderzaj, żeby zgrzać warstwy.', 'Welding heat — strike to weld the layers.') : T('Temperatura zgrzewania, ale bez boraksu zgorzelina przeszkadza.', 'Welding heat, but without borax the scale gets in the way.'));
    for (const w of warn) out.push(el('p', { className: 'warn', textContent: w }));
    if (shop.cutMsg) out.push(el('p', { className: shop.cutMsg.startsWith('!') ? 'warn' : 'note', textContent: shop.cutMsg.replace(/^!/, '') }));
    if (shop.lastBlow && shop.lastBlow.ok && shop.lastBlow.type === 'bend') out.push(el('p', { className: 'note', textContent: T(`Ostatnie uderzenie: gięcie na rogu o ${num(shop.lastBlow.angle, 1)}° (moment plastyczny ${num(shop.lastBlow.Mp)} N·m, σ = ${num(shop.lastBlow.sigma)} MPa w ${num(shop.lastBlow.T)} °C, promień gięcia ${num(shop.lastBlow.rho * 1000)} mm).`, `Last blow: bent on the horn by ${num(shop.lastBlow.angle, 1)}° (plastic moment ${num(shop.lastBlow.Mp)} N·m, σ = ${num(shop.lastBlow.sigma)} MPa at ${num(shop.lastBlow.T)} °C, bend radius ${num(shop.lastBlow.rho * 1000)} mm).`) }));
    else if (shop.lastBlow && shop.lastBlow.ok) out.push(el('p', { className: 'note', textContent: T(`Ostatnie uderzenie: v = ${num(shop.lastBlow.v, 1)} m/s, energia ${num(shop.lastBlow.E, 1)} J, zgniot do ${num(shop.lastBlow.eps * 100, 1)} %, σ = ${num(shop.lastBlow.sigma)} MPa w ${num(shop.lastBlow.T)} °C.`, `Last blow: v = ${num(shop.lastBlow.v, 1)} m/s, energy ${num(shop.lastBlow.E, 1)} J, reduction up to ${num(shop.lastBlow.eps * 100, 1)} %, σ = ${num(shop.lastBlow.sigma)} MPa at ${num(shop.lastBlow.T)} °C.`) }));
    // stan stanowiska (zmienia się co chwila — tu, nie w kontrolkach)
    const st = BL.station;
    if (st === 'forge') out.push(el('p', { className: 'note', textContent: T(`Piec: ${num(FG.T)} °C (dąży do ${num(FG.set)} °C). W / S — kęs głębiej / płycej (${num(BL.depth * 100)} cm w komorze).`, `Forge: ${num(FG.T)} °C (heading for ${num(FG.set)} °C). W / S — billet deeper / shallower (${num(BL.depth * 100)} cm in the chamber).`) }));
    if (st === 'anvil') out.push(el('p', { className: 'note', textContent: T(`Zamach: ${num(shop.hammerUp * 100)} cm (Q / E) → ${num(HAMMERS[S.hammer].v * Math.sqrt(shop.hammerUp / 0.5), 1)} m/s. W / S — przesuw kęsa. Kęs: obrót ${BL.rot * 90}° (R).${BL.place === 'horn' ? ` Róg: Ø ${num(S.hornD)} mm.` : ''}`, `Swing: ${num(shop.hammerUp * 100)} cm (Q / E) → ${num(HAMMERS[S.hammer].v * Math.sqrt(shop.hammerUp / 0.5), 1)} m/s. W / S — slide the billet. Billet turned ${BL.rot * 90}° (R).${BL.place === 'horn' ? ` Horn: Ø ${num(S.hornD)} mm.` : ''}`) }));
    if (st === 'quench') { let rq = 0, nq = 0; for (let c = 0; c < shop.billet.NC; c++) if (shop.billet.col.rateQ[c] > 0) { rq += shop.billet.col.rateQ[c]; nq++; }
      if (nq) out.push(el('p', { className: 'note', textContent: T(`Chłodzenie 700 → 500 °C: ${num(rq / nq)} °C/s (na 90 % martenzytu potrzeba ${num(cr.Vc90)} °C/s).`, `Cooling 700 → 500 °C: ${num(rq / nq)} °C/s (90 % martensite needs ${num(cr.Vc90)} °C/s).`) })); }
    if (st === 'quench') out.push(el('p', { className: 'note', textContent: T(`W / S — wynurz / zanurz (${num(BL.dip * 100)} cm). Hartuje się stal nagrzana powyżej ${num(cr.upper)} °C. Woda chłodzi ok. 3 razy szybciej niż olej (Grossmann H = 1 i 0,3).`, `W / S — lift / dip (${num(BL.dip * 100)} cm). Steel hardens from above ${num(cr.upper)} °C. Water cools about 3 times faster than oil (Grossmann H = 1 and 0.3).`) }));
    box.replaceChildren(...out);
  },
  billet() {
    const box = $('billetInfo'); if (!box || !shop.billet) return;
    const s = shop.billet._stats || shop.billet.stats();
    const out = [el('div', { id: 'bLive' })];
    // stanowisko
    const st = BL.station, acts = el('div', { className: 'acts' }), btn = (label, fn, on) => { const b = el('button', { type: 'button', textContent: label, className: on ? 'on' : '' }); b.onclick = fn; acts.append(b); return b; };
    out.push(el('h3', { textContent: `${T('Stanowisko', 'Station')}: ${T(...SNAME[st])}` }));
    const ri = (label, k, min, max, step, unit, fn, live) => { const r = el('input', { type: 'range', min, max, step, value: S[k] }), o = el('output', { textContent: `${num(S[k], step < 1 ? 1 : 0)} ${unit}` }); r.oninput = () => { o.textContent = `${num(+r.value, step < 1 ? 1 : 0)} ${unit}`; if (live) { S[k] = +r.value; live(); } }; r.onchange = () => { S[k] = +r.value; save(); if (fn) fn(); }; return el('div', { className: 'row' }, el('span', { textContent: label }), r, o); };
    if (st === 'forge') {
      out.push(ri(T('Zawór gazu', 'Gas valve'), 'valve', 0, 1, 0.05, '', null, () => {}));
      btn(T('Posyp boraksem', 'Add borax'), () => { if (shop.billet.stats().Tmax < 750) { shop.cutMsg = '!' + T('Boraks topi się dopiero na gorącej stali (ok. 750 °C).', 'Borax only melts on hot steel (about 750 °C).'); } else { shop.billet.flux(); shop.cutMsg = ''; } shop.ui.billet(); });
    } else if (st === 'anvil') {
      const hs = el('div', { className: 'acts' }); for (const [id, K] of Object.entries(HAMMERS)) { const b = el('button', { type: 'button', textContent: T(...K.name), className: S.hammer === id ? 'on' : '' }); b.onclick = () => { S.hammer = id; save(); buildHammer(); shop.ui.billet(); }; hs.append(b); }
      const fs = el('div', { className: 'acts' }); for (const [id, pl, en] of [['flat', 'Obuch', 'Face'], ['peen', 'Klin w poprzek', 'Peen across'], ['peenAlong', 'Klin wzdłuż', 'Peen along']]) { const b = el('button', { type: 'button', textContent: T(pl, en), className: S.face === id ? 'on' : '' }); b.onclick = () => { S.face = id; save(); shop.ui.billet(); }; fs.append(b); }
      const pl = el('div', { className: 'acts' });
      for (const [id, pl1, en] of [['face', 'Gładź', 'Face'], ['horn', 'Róg', 'Horn']]) { const b = el('button', { type: 'button', textContent: T(pl1, en), className: BL.place === id ? 'on' : '' }); b.onclick = () => setPlace(id); pl.append(b); }
      out.push(el('h3', { textContent: T('Miejsce na kowadle', 'Place on the anvil') }), pl);
      if (BL.place === 'horn') {
        out.push(ri(T('Średnica rogu pod kęsem', 'Horn diameter under the billet'), 'hornD', 16, 52, 1, 'mm', null, () => {}),
          el('p', { className: 'note', textContent: T('Kęs leży w poprzek rogu. Uderzenie nad rogiem (żółty pierścień) — wyciąganie: styk z rogiem jest wąski, stal płynie wzdłuż kęsa. Uderzenie obok rogu (niebieski) — gięcie wokół rogu: na płask zgina się w grubości, na krawędzi (R) — w płaszczyźnie głowni (łuk maczety).', 'The billet lies across the horn. A blow over the horn (yellow ring) draws out: the contact with the horn is narrow, so the steel flows along the billet. A blow beside the horn (blue) bends it around the horn: flat, it bends through the thickness; on edge (R), in the plane of the blade (the curve of a machete).') }));
      }
      out.push(el('h3', { textContent: T('Młot', 'Hammer') }), hs, fs);
      for (const k of [2, 3, 4]) btn(T(`Przetnij i złóż ×${k}`, `Cut and stack ×${k}`), () => { if (shop.billet.stats().Tmax < 750) { shop.cutMsg = '!' + T('Kęs tnie się na gorąco (przecinak na kowadle) — najpierw nagrzej.', 'The billet is cut hot (hot cut on the anvil) — heat it first.'); } else { const r = shop.billet.stackCut(k); shop.cutMsg = r.ok ? T('Złożone. Przed zgrzaniem: boraks i temperatura zgrzewania.', 'Stacked. To weld: borax and welding heat.') : '!' + T(`Części byłyby krótsze niż połowa wysokości stosu — najpierw wyciągnij kęs.`, `The pieces would be shorter than half the stack height — draw the billet out first.`); } shop.ui.billet(); });
      out.push(acts);
      const acts2 = el('div', { className: 'acts' });
      out.push(ri(T('Skręcenie', 'Twist'), 'twist', 0.5, 10, 0.5, T('obr.', 'turns')));
      const tb = el('button', { type: 'button', textContent: T('Skręć (imadło i klucz)', 'Twist (vise and wrench)') });
      tb.onclick = () => {
        const r = twistBillet(S.twist);
        shop.cutMsg = !r.ok ? '!' + T('Kęs za krótki albo za gruby na skręcenie (stal by się rwała) — najpierw go wyciągnij.', 'The billet is too short or too thick to twist (the steel would tear) — draw it out first.')
          : r.cold ? '!' + T('Za zimno — krawędzie pękają przy skręcaniu.', 'Too cold — the edges crack while twisting.')
          : r.limited ? '!' + T(`Skręcone tylko o ${num(r.turns, 1)} obr. — ciaśniej stal by się rwała (ścinanie na powierzchni ponad 10). Wyciągnij kęs, żeby skręcić mocniej.`, `Twisted only ${num(r.turns, 1)} turns — tighter, the steel would tear (surface shear above 10). Draw the billet out to twist more.`)
          : T('Skręcone. Skuj na płasko i zeszlifuj, żeby zobaczyć wzór.', 'Twisted. Forge it flat and grind to see the pattern.');
        shop.ui.billet();
      };
      acts2.append(tb); out.push(acts2);
    } else if (st === 'quench') {
      const ms = el('div', { className: 'acts' }); for (const [id, pl, en] of [['oil', 'Olej (50 °C)', 'Oil (50 °C)'], ['water', 'Woda (20 °C)', 'Water (20 °C)']]) { const b = el('button', { type: 'button', textContent: T(pl, en), className: S.medium === id ? 'on' : '' }); b.onclick = () => { S.medium = id; save(); shop.ui.billet(); }; ms.append(b); }
      out.push(ms);
      if (S.medium === 'water' && shop.billet.comp.C >= 0.6) out.push(el('p', { className: 'warn', textContent: T('Stal wysokowęglowa w wodzie często pęka od naprężeń hartowniczych.', 'High-carbon steel often cracks in water from quench stresses.') }));
    } else {
      const hot = () => { if (shop.billet.stats().Tmax > 100) { shop.cutMsg = '!' + T('Kęs jest gorący — najpierw ostudź.', 'The billet is hot — cool it first.'); shop.ui.billet(); return true; } return false; };
      const pick = (key, list) => { const d = el('div', { className: 'acts' }); for (const [id, pl1, en] of list) { const b = el('button', { type: 'button', textContent: T(pl1, en), className: S[key] === id ? 'on' : '' }); b.onclick = () => { S[key] = id; save(); shop.ui.billet(); }; d.append(b); } return d; };
      out.push(el('h3', { textContent: T('Szlifierka taśmowa', 'Belt grinder') }));
      out.push(ri(T('Szlif do grubości (0 — 80 %)', 'Grind to (0 — 80 %)'), 'grindT', 0, 30, 0.5, 'mm'));
      btn(T('Szlifuj obie strony płasko', 'Grind both sides flat'), () => { if (hot()) return; const t = S.grindT > 0 ? S.grindT / 1000 : shop.billet.stats().Hmed * 0.8; /* 0 — 80 % typowej grubości kęsa */ shop.cutMsg = ground(shop.billet.grind(t), T(`Zeszlifowane do ${num(t * 1000, 1)} mm.`, `Ground to ${num(t * 1000, 1)} mm.`)); shop.ui.billet(); });
      out.push(acts);
      out.push(el('p', { className: 'note', textContent: T('Jedna strona: bliższy i dalszy bok — tak, jak kęs leży na stole; sztych — koniec dalej od kleszczy.', 'One side: near and far edge as the billet lies on the bench; tip — the end away from the tongs.') }),
        pick('gSide', [['top', 'Wierzch', 'Top'], ['bottom', 'Spód', 'Bottom'], ['near', 'Bok bliższy', 'Near edge'], ['far', 'Bok dalszy', 'Far edge'], ['tip', 'Sztych', 'Tip end'], ['tang', 'Koniec przy kleszczach', 'Tong end']]),
        ri(T('Zdejmij', 'Remove'), 'gd', 0.1, 5, 0.1, 'mm'));
      const a1 = el('div', { className: 'acts' }); const g1 = el('button', { type: 'button', textContent: T('Szlifuj tę stronę', 'Grind this side') });
      g1.onclick = () => { if (hot()) return; const d = S.gd / 1000, sd = S.gSide, r = sd === 'top' || sd === 'bottom' ? shop.billet.grindFace(sd, d) : sd === 'near' || sd === 'far' ? shop.billet.grindSide(sd === 'far' ? 1 : -1, d) : shop.billet.grindEnd(sd === 'tip' ? 1 : -1, d); shop.cutMsg = ground(r, T(`Zeszlifowane ${num(r.d * 1000, 1)} mm.`, `Ground off ${num(r.d * 1000, 1)} mm.`)); shop.ui.billet(); };
      a1.append(g1); out.push(a1);
      // ostrze w przyrządzie kątowym
      out.push(el('h3', { textContent: T('Ostrze (przyrząd kątowy)', 'Edge bevel (angle jig)') }),
        pick('bevelSide', [[-1, 'Krawędź bliższa', 'Near edge'], [1, 'Krawędź dalsza', 'Far edge']]));
      const ang = el('div', { className: 'acts' }); for (const a of BEVELS) { const b = el('button', { type: 'button', textContent: `${num(a, a % 1 ? 1 : 0)}°`, className: S.bevelAngle === a ? 'on' : '' }); b.onclick = () => { S.bevelAngle = a; save(); shop.ui.billet(); }; ang.append(b); }
      out.push(el('p', { className: 'note', textContent: T('Kąt na stronę (od płaszczyzny środkowej głowni):', 'Angle per side (from the centre plane of the blade):') }), ang,
        pick('bevelFaces', [['both', 'Obie strony', 'Both sides'], ['top', 'Tylko wierzch', 'Top only'], ['bottom', 'Tylko spód', 'Bottom only']]),
        ri(T('Grubość krawędzi', 'Edge thickness'), 'bevelTe', 0.1, 1.5, 0.05, 'mm'));
      { const g = s.Hmed, ta = Math.tan(S.bevelAngle * Math.PI / 180), te = S.bevelTe / 1000, k = S.bevelFaces === 'both' ? 2 : 1, hb = Math.max(0, g - te) / (k * ta);
        out.push(el('p', { className: 'note', textContent: T(`Kąt zawarty ${num(S.bevelAngle * (S.bevelFaces === 'both' ? 2 : 1), 1)}°. Przy grubości ${num(g * 1000, 1)} mm wysokość skosu ≈ ${num(hb * 1000, 1)} mm${hb > s.W ? ' — więcej niż szerokość: szlif płaski na całą szerokość' : ''}.`, `Included angle ${num(S.bevelAngle * (S.bevelFaces === 'both' ? 2 : 1), 1)}°. At ${num(g * 1000, 1)} mm thickness the bevel is ≈ ${num(hb * 1000, 1)} mm high${hb > s.W ? ' — more than the width: a full flat grind' : ''}.`) })); }
      const a4 = el('div', { className: 'acts' }); const gb = el('button', { type: 'button', textContent: T('Szlifuj skos', 'Grind the bevel') });
      gb.onclick = () => { if (hot()) return; const r = shop.billet.grindBevel({ side: S.bevelSide, angle: S.bevelAngle, te: S.bevelTe / 1000, faces: S.bevelFaces }); shop.cutMsg = ground(r, T(`Skos ${num(S.bevelAngle, 1)}° na stronę, krawędź ${num(S.bevelTe, 2)} mm, wysokość skosu ok. ${num(r.height * 1000, 1)} mm.`, `Bevel ${num(S.bevelAngle, 1)}° per side, edge ${num(S.bevelTe, 2)} mm, bevel about ${num(r.height * 1000, 1)} mm high.`)); shop.ui.billet(); };
      a4.append(gb); out.push(a4);
      // ocena wyrobu
      out.push(el('h3', { textContent: T('Ocena wyrobu', 'Inspection') }));
      const a5 = el('div', { className: 'acts' }); const ib = el('button', { type: 'button', textContent: T('Oceń wyrób', 'Inspect the piece') });
      ib.onclick = () => { shop.inspection = { rev: shop.billet.rev, r: shop.billet.inspect() }; shop.ui.billet(); }; a5.append(ib); out.push(a5);
      if (shop.inspection) out.push(...inspectView(shop.inspection));
      out.push(el('h3', { textContent: T('Trawienie i odpuszczanie', 'Etching and tempering') }), ri(T('Trawienie FeCl₃', 'FeCl₃ etch'), 'etchMin', 1, 60, 1, 'min'));
      const a2 = el('div', { className: 'acts' }); const eb = el('button', { type: 'button', textContent: T('Trawić', 'Etch') }); eb.onclick = () => { if (!shop.billet.col.ground.some((g) => g)) { shop.cutMsg = '!' + T('Wzór widać dopiero na szlifie.', 'The pattern only shows on a ground face.'); } else shop.billet.etch(S.etchMin); shop.ui.billet(); }; a2.append(eb); out.push(a2);
      out.push(ri(T('Piekarnik', 'Oven'), 'ovenT', 100, 650, 10, '°C'), ri(T('Czas', 'Time'), 'ovenMin', 5, 240, 5, 'min'));
      const a3 = el('div', { className: 'acts' }); const ob = el('button', { type: 'button', textContent: T('Odpuszczaj w piekarniku', 'Temper in the oven') }); ob.onclick = () => temper(S.ovenMin); a3.append(ob); out.push(a3);
    }
    box.replaceChildren(...out); shop.ui.live();
  },
};
// skręcanie: kęs w kleszczach i w imadle, każdy uchwyt trzyma 20 % długości (najwyżej 3 cm) — po złożeniu kęs bywa
// krótszy niż 6 cm, a stałe 3 cm odwracały odcinek skręcania (cały skręt szedł skokowo, ściany wywijały się do środka)
function twistBillet(turns) {
  const L = shop.billet.stats().L, g = Math.min(0.03, 0.2 * L);
  return shop.billet.twist(-L / 2 + g, L / 2 - g, turns);
}
// miejsce na kowadle: gładź albo róg (kęs w poprzek rogu, na rogu leży miejsce 4 cm od dalszego końca)
function setPlace(id) {
  if (id === BL.place) return;
  BL.from = BL.M.clone(); BL.fade = 0; BL.place = id;
  if (id === 'horn') { const s = shop.billet.stats(); BL.hx = s.L / 2 - 0.04; }
  shop.ui.billet();
}
// Ocena wyrobu: pomiary z billet.inspect(), progi — jawne założenia (docs/labs/forge.md → „Ocena wyrobu”); kowalskich
// norm tolerancji dla ręcznie kutej głowni nie ma
const LIMITS_Q = { outline: 0.3e-3, bow: 0.5e-3, twist: 1, dent: 0.15e-3, angSpread: 1, angSides: 1, te: 1.0e-3, teSpread: 0.2e-3, crack: 0.3 };
function inspectView(I) {
  const r = I.r, Q = LIMITS_Q, out = [], mm = (v, d = 2) => `${num(v * 1000, d)} mm`;
  if (I.rev !== shop.billet.rev) out.push(el('p', { className: 'note', textContent: T('Wyrób zmienił się od oceny — oceń ponownie.', 'The piece has changed since — inspect again.') }));
  const line = (ok, pl, en) => out.push(el('p', { className: ok ? 'note' : 'warn', textContent: (ok ? '✓ ' : '✗ ') + T(pl, en) }));
  const where = (at) => T(`${num(at * 1000)} mm od sztychu`, `${num(at * 1000)} mm from the tip`);
  // obrys w rzucie (właściciel, 2026-12-21): każdy bok podzielony na proste i łuki, odchyłki od nich
  const segTxt = (g) => (g.type === 'arc'
    ? T(`łuk ${num(g.turn)}° (promień średni ${num(g.R * 1000)} mm${g.pieces > 1 ? `, najmniejszy ${num(g.Rmin * 1000)} mm` : ''}, `, `curve ${num(g.turn)}° (mean radius ${num(g.R * 1000)} mm${g.pieces > 1 ? `, smallest ${num(g.Rmin * 1000)} mm` : ''}, `)
    : T(`prosta ${num(g.len * 1000)} mm (`, `straight ${num(g.len * 1000)} mm (`)) + T(`${num(g.to * 1000)}–${num(g.from * 1000)} mm od sztychu, odchyłka ${mm(g.dev)})`, `${num(g.to * 1000)}–${num(g.from * 1000)} mm from the tip, deviation ${mm(g.dev)})`);
  const sideTxt = (o) => {
    if (o.kind === 'teeth') return T(`ząbki (${o.teeth}, głębokość do ${num(o.toothDepth * 1000, 1)} mm)`, `teeth (${o.teeth}, up to ${num(o.toothDepth * 1000, 1)} mm deep)`);
    const names = { straight: ['prosty', 'straight'], arc: ['łuk', 'one curve'], arcs2: ['dwa łuki', 'two curves'], arcsN: [`${o.arcs.length} łuki`, `${o.arcs.length} curves`] }[o.kind];
    const same = o.arcs.every((a) => a.sign === o.arcs[0].sign), dir = o.arcs.length > 1 ? T(same ? ' w tę samą stronę' : ' w przeciwne strony (esowato)', same ? ' in the same direction' : ' in opposite directions (S-shaped)') : '';
    return T(names[0], names[1]) + dir + ' — ' + o.segs.map(segTxt).join('; ');
  };
  out.push(el('p', { className: 'note', textContent: T(`Grzbiet: ${sideTxt(r.outline.spine)}.`, `Spine: ${sideTxt(r.outline.spine)}.`) }),
    el('p', { className: 'note', textContent: T(`Krawędź: ${sideTxt(r.outline.edge)}.`, `Edge: ${sideTxt(r.outline.edge)}.`) }));
  if (r.outline.spine.kind !== 'teeth' && r.outline.edge.kind !== 'teeth') {
    const od = r.outline.spine.dev >= r.outline.edge.dev ? { v: r.outline.spine.dev, at: r.outline.spine.devAt, s: T('grzbiet', 'spine') } : { v: r.outline.edge.dev, at: r.outline.edge.devAt, s: T('krawędź', 'edge') };
    line(od.v <= Q.outline, `Nierówności obrysu: największa odchyłka od prostych i łuków ${mm(od.v)} (${od.s}, ${where(od.at)}; dopuszczalne ${mm(Q.outline, 1)}).`,
      `Outline unevenness: largest deviation from the straights and curves ${mm(od.v)} (${od.s}, ${where(od.at)}; limit ${mm(Q.outline, 1)}).`);
  }
  line(r.flat.bow <= Q.bow && r.flat.twist <= Q.twist, `Boki proste: wygięcie poza płaszczyznę ${mm(r.flat.bow)} (${where(r.flat.at)}), skręt ${num(r.flat.twist, 1)}° (dopuszczalne ${mm(Q.bow, 1)} i ${num(Q.twist)}°).`,
    `Straight sides: bow out of plane ${mm(r.flat.bow)} (${where(r.flat.at)}), twist ${num(r.flat.twist, 1)}° (limits ${mm(Q.bow, 1)} and ${num(Q.twist)}°).`);
  const face = r.dents.face === 'top' ? T('wierzch', 'top') : T('spód', 'bottom');
  line(r.dents.depth <= Q.dent, `Miejscowe zagłębienia: najgłębsze ${mm(r.dents.depth)} (${face}, ${where(r.dents.at)}; dopuszczalne ${mm(Q.dent)}).`,
    `Local dents: deepest ${mm(r.dents.depth)} (${face}, ${where(r.dents.at)}; limit ${mm(Q.dent)}).`);
  // skos: obie ściany pochylone o więcej niż 2° i krawędź wyraźnie cieńsza od głowni (bez szlifu „ściany skosu” to wierzch i spód)
  const b = r.blade, hasBevel = b.top && b.bottom && Math.min(b.top.mean, b.bottom.mean) > 2 && Math.max(b.top.mean, b.bottom.mean) < 60 && b.te.mean < 0.6 * b.thick;
  if (!hasBevel) line(false, 'Ostrze: brak skosu na krawędzi (szlifierka → Ostrze).', 'Edge: no bevel on the edge (grinder → Edge bevel).');
  else {
    const spread = Math.max(b.top.max - b.top.min, b.bottom.max - b.bottom.min), sides = Math.abs(b.top.mean - b.bottom.mean), teS = b.te.max - b.te.min;
    line(spread <= Q.angSpread && sides <= Q.angSides, `Kąt skosu: wierzch ${num(b.top.mean, 1)}°, spód ${num(b.bottom.mean, 1)}° (kąt zawarty ${num(b.top.mean + b.bottom.mean, 1)}°), rozrzut wzdłuż ostrza ${num(spread, 1)}°, różnica stron ${num(sides, 1)}° (dopuszczalne ${num(Q.angSpread)}° i ${num(Q.angSides)}°).`,
      `Bevel angle: top ${num(b.top.mean, 1)}°, bottom ${num(b.bottom.mean, 1)}° (included ${num(b.top.mean + b.bottom.mean, 1)}°), spread along the edge ${num(spread, 1)}°, sides differ by ${num(sides, 1)}° (limits ${num(Q.angSpread)}° and ${num(Q.angSides)}°).`);
    line(b.te.max <= Q.te && teS <= Q.teSpread, `Grubość krawędzi: ${mm(b.te.mean)} (${mm(b.te.min)}–${mm(b.te.max)}; dopuszczalne do ${mm(Q.te, 1)}, rozrzut ${mm(Q.teSpread, 1)}).`,
      `Edge thickness: ${mm(b.te.mean)} (${mm(b.te.min)}–${mm(b.te.max)}; limit ${mm(Q.te, 1)}, spread ${mm(Q.teSpread, 1)}).`);
    line(b.crack < Q.crack, b.crack < Q.crack ? 'Krawędź bez pęknięć.' : 'Krawędź pęknięta (kucie za zimno).', b.crack < Q.crack ? 'No cracks at the edge.' : 'The edge is cracked (forged too cold).');
    out.push(el('p', { className: 'note', textContent: T(`Twardość przy krawędzi: ${b.hrc >= 20 ? `${num(b.hrc)} HRC` : `${num(b.hv)} HV`}.`, `Hardness at the edge: ${b.hrc >= 20 ? `${num(b.hrc)} HRC` : `${num(b.hv)} HV`}.`) }));
  }
  return out;
}
// odpuszczanie: piekarnik nagrzany do ustawionej temperatury, kęs w środku przez zadany czas, potem stygnie na powietrzu
function temper(minutes) {
  if (shop.billet.stats().Tmax > 100) { shop.cutMsg = '!' + T('Kęs jest gorący — najpierw ostudź (odpuszcza się stal zahartowaną do temperatury pokojowej).', 'The billet is hot — cool it first (temper steel quenched to room temperature).'); shop.ui.billet(); return; }
  OVEN.on = true; for (let t = 0; t < minutes * 60; t += 10) shop.billet.step(10, envFn()); OVEN.on = false;
  for (let t = 0; t < 1800; t += 10) shop.billet.step(10, () => AIR);
  shop.SIM.t += minutes * 60 + 1800;
  shop.cutMsg = T(`Odpuszczone ${minutes} min w ${S.ovenT} °C i ostudzone (czas w kuźni +${Math.round(minutes + 30)} min).`, `Tempered ${minutes} min at ${S.ovenT} °C and cooled (forge time +${Math.round(minutes + 30)} min).`);
  shop.ui.billet();
}

/* ---------------- pasek ---------------- */
function bar() {
  const sp = $('speed'); sp.replaceChildren();
  for (const v of [1, 5, 20]) { const b = el('button', { type: 'button', textContent: `×${v}`, title: T('Tempo czasu (ciepło i stygnięcie)', 'Time pace (heating and cooling)'), className: v === S.speed ? 'on' : '' }); b.onclick = () => { S.speed = v; save(); bar(); }; sp.append(b); }
  $('play').textContent = shop.SIM.playing ? T('Pauza', 'Pause') : T('Dalej', 'Play');
  $('sound').textContent = S.sound ? T('Dźwięk: wł.', 'Sound: on') : T('Dźwięk: wył.', 'Sound: off');
}
$('play').onclick = () => { shop.SIM.playing = !shop.SIM.playing; bar(); };
$('sound').onclick = () => { S.sound = !S.sound; save(); if (S.sound) mixer().unlock(); bar(); };
$('restart').onclick = () => newBillet();
function status() {
  const s = shop.billet._stats;
  const mm = Math.floor(shop.SIM.t / 60), ss = Math.floor(shop.SIM.t % 60);
  $('status').textContent = `${T(...SNAME[BL.station])} · ${s ? `${num(s.Tmax)} °C` : ''} · ${T('czas', 'time')} ${mm}:${String(ss).padStart(2, '0')}${S.speed > 1 ? ` (×${S.speed})` : ''}`;
}

  return { status, twistBillet, setPlace, temper, bar };
}
