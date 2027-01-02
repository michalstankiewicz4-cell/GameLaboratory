// Okno „Wulkan” laboratorium lądu: erupcja najwyższego stożka (stage.setVolcano, js/envs/land/eruption.js) — ile lawy, od kiedy płynie, tempo, gaz
// i popiół; wyżej liczby teraz. volcanoWindow({ stage, get, set }) → { fill() — kontrolki z ustawień, show() — liczby i dostępność }
import { cleanVolcano } from '../../envs/land/lava.js';

const $ = (id) => document.getElementById(id), el = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
const km = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`), big = (v) => (v < 1e6 ? `${Math.round(v / 1e3)} 000 m³` : `${(v / 1e6).toFixed(2)} M m³`);
const FMT = { rate: (v) => `${v} m³/s`, hours: (v) => `${v} h`, gas: (v) => (v ? `${v} MW` : 'none'), ash: (v) => `${Math.round(v * 100)} %` };

export function volcanoWindow({ stage, get, set }) {
  let timer = 0;
  function fill() {
    const o = cleanVolcano(get()); $('voOn').checked = o.on; $('voPace').value = [...$('voPace').options].some((x) => +x.value === o.pace) ? o.pace : '';
    for (const k of Object.keys(FMT)) { $('vo_' + k).value = o[k]; $('vo_' + k + 'V').textContent = FMT[k](o[k]); }
  }
  function show() {
    const v = stage.volcano, o = cleanVolcano(get()); $('voNone').hidden = !(o.on && !v); $('voStats').hidden = !v; if (!v) return;
    const rows = [['Flowing for', `${Math.floor(v.time / 3600)} h ${String(Math.floor(v.time / 60) % 60).padStart(2, '0')} min`], ['Reached', km(v.reach)], ['Covered', `${(v.covered / 1e4).toFixed(0)} ha`], ['Lava', big(v.volume)]];
    $('voStats').replaceChildren(...rows.flatMap(([a, b]) => [el('span', a), el('b', b)]));
  }
  // zmiana: erupcja od nowa (lawa liczy się z ustawień od początku), chwilę po ostatnim ruchu suwaka
  const change = (o) => { set(cleanVolcano({ ...get(), ...o })); fill(); clearTimeout(timer); timer = setTimeout(() => { if (stage.land) stage.land.volcano = get(); stage.setVolcano(get()); show(); }, 300); };
  $('voOn').onchange = () => change({ on: $('voOn').checked });
  for (const k of Object.keys(FMT)) $('vo_' + k).addEventListener('input', () => change({ [k]: +$('vo_' + k).value }));
  $('voPace').onchange = () => { if ($('voPace').value !== '') change({ pace: +$('voPace').value }); };
  $('voAgain').onclick = () => { stage.resetVolcano(); show(); };
  fill();
  return { fill, show };
}
