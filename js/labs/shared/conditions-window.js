// Okno „Grunt i pora roku” (stan środowiska, js/envs/conditions.js) — laboratorium wyglądu i laboratorium lądu: dzień roku,
// o ile cieplej niż zwykle, wilgotność gruntu i śnieg na początku, tempo; wyżej stan teraz, liczony z pogody laboratorium, na
// poziomie morza i 1500 m wyżej. Strona daje puste <aside data-window="conditions">, treść wstawia to okno.
// conditionsWindow({ stage, get, set, hour, light, note }) — get / set: ustawienia; hour() — pora dnia; light() — pogoda na nowo;
//   note — zdanie na dole okna → { frame(dt), fill(), setHour(), change(o), reset(), state, opts }
import { cleanConditions, createConditions, CONDITIONS_DEFAULTS, gripOf } from '../../envs/conditions.js';

const HTML = `
  <label class="chk"><input type="checkbox" id="cnOn"> Count the temperature, moisture and snow from the weather</label>
  <label class="chk"><input type="checkbox" id="cnClock"> The clock runs: day and night, the seasons and the sun follow it</label>
  <h3>Now</h3>
  <p class="note" id="cnOff">Switched off: the scene has dry ground and the season of its plants.</p>
  <div id="cnNow" hidden>
    <div class="row"><span>Date and hour</span><output id="cnDate"></output></div>
    <div class="row"><span>Season</span><output id="cnSeason"></output></div>
    <div class="row"><span>Falling</span><output id="cnFall"></output></div>
    <div class="row"><span>By the sea</span><output id="cnSea"></output></div>
    <div class="row"><span>1500 m higher</span><output id="cnHigh"></output></div>
    <div class="row"><span>Puddles</span><output id="cnPool"></output></div>
    <div class="row"><span>Air humidity</span><output id="cnAir"></output></div>
    <div class="row"><span>Wind</span><output id="cnWind"></output></div>
    <div class="row"><span>Wheel grip</span><output id="cnGrip"></output></div>
    <p class="note">Temperature · ground moisture · snow depth. Wheel grip: 100 % on dry ground.</p>
  </div>
  <h3>Settings</h3>
  <div class="row"><span>Day of the year</span><input type="range" id="cn_day" min="1" max="365" step="1"><output id="cn_dayV"></output></div>
  <div class="row"><span>Warmer than usual</span><input type="range" id="cn_dT" min="-25" max="25" step="1"><output id="cn_dTV"></output></div>
  <div class="row"><span>Ground moisture</span><input type="range" id="cn_wet" min="0" max="1" step="0.01"><output id="cn_wetV"></output></div>
  <div class="row"><span>Snow</span><input type="range" id="cn_snow" min="0" max="200" step="1"><output id="cn_snowV"></output></div>
  <div class="row"><span>Pace</span><select id="cnPace"><option value="1">real time</option><option value="60">1 minute = 1 hour</option><option value="240">1 minute = 4 hours</option><option value="1440">1 minute = 1 day</option></select><output></output></div>
  <div class="row"><span>A day moves the calendar by</span><select id="cnLeap"><option value="1">1 day</option><option value="7">a week</option><option value="30">a month</option></select><output></output></div>
  <div class="btns"><button type="button" id="cnAgain">Start over</button><button type="button" id="cnDefault">Default settings</button></div>
  <p class="note" id="cnNote"></p>`;
const $ = (id) => document.getElementById(id);
const date = (day) => new Date(Date.UTC(2027, 0, day)).toLocaleDateString(window.LabMenu && window.LabMenu.LANG === 'pl' ? 'pl-PL' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const clockOf = (h) => { const m = Math.floor(h * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const FMT = { day: date, dT: (v) => `${v > 0 ? '+' : ''}${v} °C`, wet: (v) => Math.round(v * 100) + ' %', snow: (v) => v + ' cm' };

export function conditionsWindow({ stage, get, set, hour, light, note = '' }) {
  document.querySelector('[data-window="conditions"]').insertAdjacentHTML('beforeend', HTML); $('cnNote').textContent = note;
  let C = null, t = 0, lit = 0;
  const O = () => cleanConditions(get());
  const keep = (o) => set({ ...O(), ...o });
  function build() { const o = O(); C = o.on ? createConditions(o, { hour: hour() }) : null; stage.setConditions(C); if (C) light(); show(); }
  const line = (a) => `${a.temp.toFixed(1)}° · ${Math.round(a.wet * 100)}% · ${a.snow.toFixed(a.snow < 10 ? 1 : 0)} cm`;
  const inPools = (a) => (a.pool > 0.05 && a.snow < 1 ? `${a.pool.toFixed(1)} mm` : 'none');
  function show() {
    $('cnNow').hidden = !C; $('cnOff').hidden = !!C; if (!C) return;
    const n = C.now;
    $('cnDate').textContent = `${date(n.day)}, ${clockOf(n.hour)}`; $('cnSeason').textContent = n.season; $('cnSea').textContent = line(n); $('cnHigh').textContent = line(C.at(1500)); $('cnPool').textContent = inPools(n);
    $('cnAir').textContent = Math.round(n.humidity * 100) + ' %'; $('cnWind').textContent = n.wind.toFixed(1) + ' m/s'; $('cnGrip').textContent = Math.round(gripOf(n) * 100) + ' %';
    $('cnFall').textContent = n.rain > 0 && n.snowing > 0 ? 'rain and snow' : n.snowing > 0 ? 'snow' : n.rain > 0 ? 'rain' : 'none';
  }
  function fill() {
    const o = O(); $('cnOn').checked = o.on; $('cnClock').checked = o.clock; $('cnClock').disabled = !o.on; $('cnLeap').value = [...$('cnLeap').options].some((x) => +x.value === o.leap) ? o.leap : ''; $('cnPace').value = [...$('cnPace').options].some((x) => +x.value === o.pace) ? o.pace : '';
    for (const k of Object.keys(FMT)) { $('cn_' + k).value = o[k]; $('cn_' + k + 'V').textContent = FMT[k](o[k]); }
  }
  // zmiana ustawień: początkowa wilgotność i śnieg działają od razu, reszta stanu zostaje
  function change(o) { const was = O().on; keep(o); if (C && was && O().on) C.set(o); else build(); if (C && ('clock' in o || C.clock)) light(); fill(); show(); return O(); }
  $('cnOn').onchange = () => change({ on: $('cnOn').checked });
  $('cnClock').onchange = () => change({ clock: $('cnClock').checked });
  $('cnLeap').onchange = () => { if ($('cnLeap').value) change({ leap: +$('cnLeap').value }); };
  for (const k of Object.keys(FMT)) $('cn_' + k).addEventListener('input', () => change({ [k]: +$('cn_' + k).value }));
  $('cnPace').onchange = () => { if ($('cnPace').value) change({ pace: +$('cnPace').value }); };
  const reset = () => { if (C) C.reset(); if (C && C.clock) light(); show(); };
  $('cnAgain').onclick = reset;
  $('cnDefault').onclick = () => { change({ ...CONDITIONS_DEFAULTS, on: O().on }); reset(); };
  fill(); build();
  return {
    frame(dt) { if (!C) return; C.step(dt); t += dt; lit += dt; if (t > 0.25) { t = 0; show(); } if (C.clock && lit > 0.5) { lit = 0; light(); } },   // zegar: światło na nowo co pół sekundy, słońce między nimi suwa scena
    setHour() { if (C) C.setHour(hour()); }, fill: () => { fill(); build(); }, change, reset, get state() { return C; }, get opts() { return O(); },
  };
}
