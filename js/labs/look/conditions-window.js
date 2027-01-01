// Laboratorium wyglądu — okno „Ground and season” (stan środowiska, js/envs/conditions.js): dzień roku, o ile cieplej
// niż zwykle, wilgotność gruntu i śnieg na początku, tempo; niżej stan teraz, liczony z pogody laboratorium, na poziomie
// morza i 1500 m wyżej. Ustawienia — S.sky.conditions (zapis z pogodą dla sceny). Obrazu jeszcze nie zmienia.
// conditionsWindow({ stage, get, set, hour, light }) — get / set: ustawienia; hour() — pora dnia; light() — pogoda na nowo
//   → { frame(dt), fill(), setHour(), on(b), change(o), reset(), state }
import { cleanConditions, createConditions, CONDITIONS_DEFAULTS, gripOf } from '../../envs/conditions.js';

const $ = (id) => document.getElementById(id);
const date = (day) => new Date(Date.UTC(2027, 0, day)).toLocaleDateString(window.LabMenu && window.LabMenu.LANG === 'pl' ? 'pl-PL' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const FMT = { day: date, dT: (v) => `${v > 0 ? '+' : ''}${v} °C`, wet: (v) => Math.round(v * 100) + ' %', snow: (v) => v + ' cm' };

export function conditionsWindow({ stage, get, set, hour, light }) {
  let C = null, t = 0;
  const O = () => cleanConditions(get());
  const keep = (o) => set({ ...O(), ...o });
  function build() { const o = O(); C = o.on ? createConditions(o, { hour: hour() }) : null; stage.setConditions(C); if (C) light(); show(); }
  const line = (a) => `${a.temp.toFixed(1)}° · ${Math.round(a.wet * 100)}% · ${a.snow.toFixed(a.snow < 10 ? 1 : 0)} cm`;
  function show() {
    $('cnNow').hidden = !C; $('cnOff').hidden = !!C; if (!C) return;
    const n = C.now;
    $('cnSeason').textContent = n.season; $('cnSea').textContent = line(n); $('cnHigh').textContent = line(C.at(1500));
    $('cnAir').textContent = Math.round(n.humidity * 100) + ' %'; $('cnWind').textContent = n.wind.toFixed(1) + ' m/s'; $('cnGrip').textContent = Math.round(gripOf(n) * 100) + ' %';
    $('cnFall').textContent = n.rain > 0 && n.snowing > 0 ? 'rain and snow' : n.snowing > 0 ? 'snow' : n.rain > 0 ? 'rain' : 'none';
  }
  function fill() {
    const o = O(); $('cnOn').checked = o.on; $('cnPace').value = [...$('cnPace').options].some((x) => +x.value === o.pace) ? o.pace : '';
    for (const k of Object.keys(FMT)) { $('cn_' + k).value = o[k]; $('cn_' + k + 'V').textContent = FMT[k](o[k]); }
  }
  // zmiana ustawień: początkowa wilgotność i śnieg działają od razu, reszta stanu zostaje
  function change(o) { const was = O().on; keep(o); if (C && was && O().on) C.set(o); else build(); fill(); show(); return O(); }
  $('cnOn').onchange = () => change({ on: $('cnOn').checked });
  for (const k of Object.keys(FMT)) $('cn_' + k).addEventListener('input', () => change({ [k]: +$('cn_' + k).value }));
  $('cnPace').onchange = () => { if ($('cnPace').value) change({ pace: +$('cnPace').value }); };
  const reset = () => { if (C) C.reset(); show(); };
  $('cnAgain').onclick = reset;
  $('cnDefault').onclick = () => { change({ ...CONDITIONS_DEFAULTS, on: O().on }); reset(); };
  fill(); build();
  return {
    frame(dt) { if (!C) return; C.step(dt); t += dt; if (t > 0.25) { t = 0; show(); } },
    setHour() { if (C) C.setHour(hour()); }, fill: () => { fill(); build(); }, change, reset, get state() { return C; }, get opts() { return O(); },
  };
}
