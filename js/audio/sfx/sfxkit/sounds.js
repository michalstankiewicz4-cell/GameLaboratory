// SfxKit: spis dźwięków — nazwy, kategorie, parametry z zakresami, odległość pełnej głośności; opis sprawdzony
const P = (label, min, max, step, def) => [label, min, max, step, def];
export const CATS = { boom: ['Explosions and shots', 'Wybuchy i strzały'], water: ['Water', 'Woda'], impact: ['Impacts', 'Uderzenia'],
  weather: ['Weather', 'Pogoda'], nature: ['Nature', 'Przyroda'], machine: ['Machines and city', 'Maszyny i miasto'], mech: ['Mechanisms', 'Mechanizmy'], ui: ['Interface', 'Interfejs'] };
export const SOUNDS = {
  explosion: { label: 'Explosion', labelPl: 'Wybuch', cat: 'boom', params: { size: P('Size', 0, 1, 0.01, 0.6), distance: P('Distance', 0, 1, 0.01, 0.2), debris: P('Debris', 0, 1, 0.01, 0.5) } },
  firework: { label: 'Firework', labelPl: 'Fajerwerk', cat: 'boom', params: { kind: P('Kind (lift · burst · crackle · whistle)', 0, 3, 1, 1), size: P('Size', 0, 1, 0.01, 0.5), distance: P('Distance', 0, 1, 0.01, 0.3) } },
  gunshot: { label: 'Gunshot / cannon', labelPl: 'Strzał / działo', cat: 'boom', params: { calibre: P('Calibre', 0, 1, 0.01, 0.2), distance: P('Distance', 0, 1, 0.01, 0.1), room: P('Echo', 0, 1, 0.01, 0.3) } },
  thunder: { label: 'Thunder', labelPl: 'Grzmot', cat: 'weather', params: { distance: P('Distance', 0, 1, 0.01, 0.4) } },
  splash: { label: 'Splash', labelPl: 'Plusk', cat: 'water', params: { size: P('Size', 0, 1, 0.01, 0.5) } },
  impact: { label: 'Impact', labelPl: 'Uderzenie', cat: 'impact', params: { material: P('Material (metal · wood · heavy · chain)', 0, 3, 1, 0), strength: P('Strength', 0.05, 1, 0.01, 0.7) } },
  crunch: { label: 'Crushing', labelPl: 'Zgniatanie', cat: 'impact', params: { material: P('Material (can · scrap · paper)', 0, 2, 1, 1), strength: P('Strength', 0.1, 1, 0.01, 0.7) } },
  hit: { label: 'Shell hit', labelPl: 'Trafienie', cat: 'impact', params: { armour: P('Armour', 0, 1, 0.01, 0.5), strength: P('Strength', 0, 1, 0.01, 0.6) } },
  wings: { label: 'Wing beats', labelPl: 'Uderzenia skrzydeł', cat: 'nature', params: { beats: P('Beats', 1, 20, 1, 7), rate: P('Beats per second', 3, 14, 0.1, 8) } },
  bird: { label: 'Bird', labelPl: 'Ptak', cat: 'nature', params: { species: P('Species (sparrow · tit · blackbird · gull · crow · owl · pigeon)', 0, 6, 1, 2), pitch: P('Pitch', 0.7, 1.4, 0.01, 1) } },
  door: { label: 'Door / hatch', labelPl: 'Drzwi / właz', cat: 'mech', params: { kind: P('Kind (car · hatch · bus · wooden)', 0, 3, 1, 0), action: P('Action (open · close)', 0, 1, 1, 1), force: P('Force', 0.1, 1, 0.01, 0.6) } },
  hydraulic: { label: 'Hydraulics / servo', labelPl: 'Hydraulika / serwo', cat: 'mech', params: { time: P('Time (s)', 0.3, 6, 0.1, 2), pitch: P('Pitch', 0.5, 2, 0.01, 1), lock: P('Lock at the end', 0, 1, 0.01, 0.6) } },
  ui: { label: 'Interface', labelPl: 'Interfejs', cat: 'ui', params: { kind: P('Kind (click · bell · repair · alarm · blip · tick · relay · open · close · key · confirm · deny)', 0, 11, 1, 0), pitch: P('Pitch', 0.5, 2, 0.01, 1), level: P('Level', 0.1, 1.5, 0.01, 1) } },
  wind: { label: 'Wind', labelPl: 'Wiatr', cat: 'weather', loop: true, params: { strength: P('Strength', 0, 1, 0.01, 0.4), gusts: P('Gusts', 0, 1, 0.01, 0.5) } },
  rain: { label: 'Rain', labelPl: 'Deszcz', cat: 'weather', loop: true, params: { intensity: P('Intensity', 0, 1, 0.01, 0.5) } },
  sea: { label: 'Sea waves', labelPl: 'Fale morza', cat: 'water', loop: true, params: { strength: P('Strength', 0, 1, 0.01, 0.5), period: P('Wave period (s)', 3, 14, 0.5, 7) } },
  stream: { label: 'Stream', labelPl: 'Strumień', cat: 'water', loop: true, params: { flow: P('Flow', 0, 1, 0.01, 0.5) } },
  fire: { label: 'Fire', labelPl: 'Ogień', cat: 'nature', loop: true, params: { size: P('Size', 0, 1, 0.01, 0.4) } },
  crickets: { label: 'Crickets', labelPl: 'Świerszcze', cat: 'nature', loop: true, params: { density: P('Density', 0, 1, 0.01, 0.5) } },
  city: { label: 'City traffic', labelPl: 'Ruch w mieście', cat: 'machine', loop: true, params: { traffic: P('Traffic', 0, 1, 0.01, 0.5) } },
  engine: { label: 'Engine', labelPl: 'Silnik', cat: 'machine', loop: true, params: { rpm: P('RPM', 600, 7000, 10, 1800), load: P('Load', 0, 1, 0.01, 0.4), cylinders: P('Cylinders', 1, 12, 1, 4) } },
  pump: { label: 'Hydraulic power pack', labelPl: 'Agregat hydrauliczny', cat: 'mech', loop: true, params: { load: P('Load', 0, 1, 0.01, 0.5) } },
  turbine: { label: 'Turbine', labelPl: 'Turbina', cat: 'machine', loop: true, params: { spool: P('Spool (0 idle … 1 full)', 0, 1, 0.01, 0.4), load: P('Load', 0, 1, 0.01, 0.4), size: P('Size (small gas · big steam)', 0, 1, 0.01, 0.3) } },
  rail: { label: 'Wheels on rails', labelPl: 'Koła na szynach', cat: 'machine', loop: true, params: { speed: P('Speed (m/s)', 0, 40, 0.1, 12), joint: P('Rail length (m)', 12, 60, 1, 25), bogie: P('Bogie wheelbase (m)', 1.5, 3, 0.1, 2.5), clacks: P('Joint clacks (0 — the physics gives them)', 0, 1, 1, 1) } },
  squeal: { label: 'Wheel on rail (squeal)', labelPl: 'Koło na szynie (pisk)', cat: 'machine', loop: true, params: { strength: P('Strength', 0, 1, 0.01, 0.5) } },
  degauss: { label: 'CRT degauss', labelPl: 'Rozmagnesowanie kineskopu', cat: 'machine', params: { time: P('Time (s)', 0.6, 4, 0.1, 2), thunk: P('Relay thunk', 0, 1, 0.01, 0.7), level: P('Level', 0.1, 1.5, 0.01, 1) } },
  stonesaw: { label: 'Wet stone saw', labelPl: 'Piła do kamienia na mokro', cat: 'machine', loop: true, params: { rpm: P('Blade (rpm)', 0, 3000, 10, 2900), load: P('Cutting (load)', 0, 1, 0.01, 0), water: P('Water', 0, 1, 0.01, 0.6) } },
  bigrocket: { label: 'Large rocket', labelPl: 'Duża rakieta', cat: 'machine', loop: true, params: { thrust: P('Thrust', 0, 1, 0.01, 0.8), near: P('Closeness', 0, 1, 0.01, 0.5) } },
  rocketmotor: { label: 'Small rocket motor', labelPl: 'Mały silnik rakietowy', cat: 'machine', loop: true, params: { thrust: P('Thrust', 0, 1, 0.01, 0.5) } },
  hum: { label: 'Electric hum', labelPl: 'Buczenie prądu', cat: 'machine', loop: true, params: { freq: P('Mains (Hz)', 50, 60, 10, 50), level: P('Level', 0, 1, 0.01, 0.4) } },
};
export const SOUND_IDS = Object.keys(SOUNDS);
// odległość pełnej głośności [m] dźwięku w miejscu (dalej cichnie jak 1/odległość): głośne słychać daleko, ciche —
// z bliska; reszta 6 m
export const REF = { explosion: 40, firework: 60, thunder: 60, gunshot: 25, hit: 12, impact: 8, crunch: 10, pump: 6, turbine: 25, rail: 15, splash: 10, bird: 10, ui: 3, door: 8, hydraulic: 8, degauss: 4,
  engine: 10, stonesaw: 4, fire: 6, sea: 30, wind: 30, rain: 30, stream: 10, crickets: 10, city: 40, squeal: 15 };
export const refOf = (id) => REF[id] || 6;
export const defaults = (id) => Object.fromEntries(Object.entries((SOUNDS[id] || {}).params || {}).map(([k, v]) => [k, v[4]]));
export function normalizeSound(d = {}) {
  if (!d || typeof d !== 'object') d = {};   // null, liczba, tekst — dźwięk domyślny
  // każdy parametr — skończona liczba w zakresie (NaN, tekst → wartość domyślna dźwięku)
  const id = typeof d.sound === 'string' && Object.hasOwn(SOUNDS, d.sound) ? d.sound : 'explosion', P0 = SOUNDS[id].params, def = defaults(id), p = { ...def, ...(d.params && typeof d.params === 'object' ? d.params : {}) };
  for (const [k, [, lo, hi]] of Object.entries(P0)) { const v = typeof p[k] === 'number' || typeof p[k] === 'string' ? +p[k] : NaN; p[k] = Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def[k]; }
  for (const k of Object.keys(p)) if (!Object.hasOwn(P0, k)) delete p[k];   // tylko własne parametry dźwięku (nie „constructor”)
  const g = +(d.gain ?? 1);
  return { sound: id, params: p, gain: Number.isFinite(g) ? Math.max(0, Math.min(2, g)) : 1 };
}
