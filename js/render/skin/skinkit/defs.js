// SkinKit: rodzaje powierzchni, ich pola, gotowe wzory i sprawdzanie opisu
// pola: [opis, min, max, krok, domyślnie]
export const FIELDS = {
  tile: ['Texture size (m)', 0.02, 2, 0.01, 0.2],
  roughness: ['Roughness', 0, 1, 0.01, 0.5],
  bump: ['Bumps', 0, 3, 0.05, 1],
  // skóra
  pores: ['Pores', 0, 1, 0.01, 0.5], freckles: ['Freckles', 0, 1, 0.01, 0.1], wrinkles: ['Wrinkles', 0, 1, 0.01, 0.2],
  blush: ['Blush', 0, 1, 0.01, 0.3], oil: ['Oily shine', 0, 1, 0.01, 0.3], scatter: ['Light through skin', 0, 1, 0.01, 0.5],
  // sierść
  length: ['Hair length (m)', 0.003, 0.15, 0.001, 0.02], density: ['Hairs per cm', 5, 80, 1, 30], shells: ['Layers', 4, 64, 1, 24],
  droop: ['Droop', 0, 1, 0.01, 0.3], patternScale: ['Pattern size (m)', 0.01, 1, 0.01, 0.12], undercoat: ['Undercoat dark', 0, 1, 0.01, 0.6],
  // pióra i łuski
  size: ['Element size (m)', 0.002, 0.2, 0.001, 0.03], iridescence: ['Iridescence', 0, 1, 0.01, 0], keel: ['Keel', 0, 1, 0.01, 0.3],
  shine: ['Shine', 0, 1, 0.01, 0.3],
  wet: ['Wetness', 0, 1, 0.01, 0],
  wounds: ['Wounds', 0, 1, 0.01, 0], blood: ['Blood', 0, 1, 0.01, 0],
};
// wybory: [wartości]
export const CHOICES = {
  furMode: ['strands', 'layers'],
  relief: ['relief', 'flat'],
  bloodAge: ['fresh', 'dried'],
  furPattern: ['none', 'stripes', 'spots', 'rosettes', 'patches'],
  featherPattern: ['plain', 'bars', 'edged', 'spots', 'eye'],
  scaleType: ['reptile', 'fish', 'dragon'],
  scalePattern: ['none', 'bands', 'blotches', 'diamonds'],
};
export const KINDS = {
  skin: { label: 'Skin', fields: ['pores', 'freckles', 'wrinkles', 'blush', 'oil', 'scatter'], choices: ['relief', 'bloodAge'] },
  fur: { label: 'Fur', fields: ['length', 'density', 'shells', 'droop', 'patternScale', 'undercoat'], choices: ['furMode', 'furPattern', 'bloodAge'] },
  feathers: { label: 'Feathers', fields: ['size', 'iridescence'], choices: ['relief', 'featherPattern', 'bloodAge'] },
  scales: { label: 'Scales', fields: ['size', 'keel', 'shine'], choices: ['relief', 'scaleType', 'scalePattern', 'bloodAge'] },
};
const COMMON = ['tile', 'roughness', 'bump', 'wet', 'wounds', 'blood'];
const DEFAULTS = { kind: 'skin', color: '#d9a78a', color2: '#7a4a32', seed: 1, furMode: 'strands', relief: 'relief', bloodAge: 'fresh', furPattern: 'none', featherPattern: 'plain', scaleType: 'reptile', scalePattern: 'none' };

export const PRESETS = {
  'skin-fair': { label: 'Skin — fair', kind: 'skin', color: '#e8bba0', color2: '#9a5a3a', tile: 0.12, roughness: 0.48, bump: 0.8, pores: 0.55, freckles: 0.35, wrinkles: 0.08, blush: 0.45, oil: 0.35, scatter: 0.6 },
  'skin-dark': { label: 'Skin — dark', kind: 'skin', color: '#6b4430', color2: '#3a2216', tile: 0.12, roughness: 0.42, bump: 0.8, pores: 0.5, freckles: 0, wrinkles: 0.08, blush: 0.15, oil: 0.45, scatter: 0.4 },
  'skin-elephant': { label: 'Elephant hide', kind: 'skin', color: '#857c76', color2: '#4f4842', tile: 0.6, roughness: 0.85, bump: 2.4, pores: 0.2, freckles: 0, wrinkles: 1, blush: 0, oil: 0, scatter: 0 },
  'fur-tiger': { label: 'Fur — tiger', kind: 'fur', color: '#d9832e', color2: '#1d140e', tile: 0.5, roughness: 0.8, bump: 0, length: 0.018, density: 34, shells: 24, droop: 0.35, furPattern: 'stripes', patternScale: 0.11, undercoat: 0.55 },
  'fur-leopard': { label: 'Fur — leopard', kind: 'fur', color: '#d8a957', color2: '#231a12', tile: 0.5, roughness: 0.8, bump: 0, length: 0.014, density: 38, shells: 20, droop: 0.3, furPattern: 'rosettes', patternScale: 0.07, undercoat: 0.5 },
  'fur-otter': { label: 'Fur — otter, wet', kind: 'fur', color: '#8a6644', color2: '#5e4430', tile: 0.4, roughness: 0.7, bump: 0, length: 0.022, density: 40, shells: 24, droop: 0.4, furPattern: 'patches', patternScale: 0.2, undercoat: 0.6, wet: 1 },
  'fur-wolf': { label: 'Fur — grey wolf', kind: 'fur', color: '#cfc7b8', color2: '#6e675c', tile: 0.6, roughness: 0.85, bump: 0, length: 0.045, density: 26, shells: 32, droop: 0.55, furPattern: 'patches', patternScale: 0.3, undercoat: 0.5 },
  'skin-wounded': { label: 'Skin — wounded, bleeding', kind: 'skin', color: '#dcae92', color2: '#9a5a3a', tile: 0.15, roughness: 0.5, bump: 1, pores: 0.5, freckles: 0.1, wrinkles: 0.08, blush: 0.3, oil: 0.3, scatter: 0.5, wounds: 0.7, blood: 0.6, bloodAge: 'fresh' },
  'feathers-owl': { label: 'Feathers — owl', kind: 'feathers', color: '#a07a52', color2: '#3e2c1c', tile: 0.25, roughness: 0.75, bump: 1.2, size: 0.035, iridescence: 0, featherPattern: 'bars' },
  'feathers-peacock': { label: 'Feathers — peacock', kind: 'feathers', color: '#1f6e4a', color2: '#1aa3a0', tile: 0.4, roughness: 0.45, bump: 1, size: 0.06, iridescence: 0.85, featherPattern: 'eye' },
  'feathers-pigeon': { label: 'Feathers — pigeon', kind: 'feathers', color: '#7c8088', color2: '#3e4148', tile: 0.2, roughness: 0.6, bump: 1, size: 0.025, iridescence: 0.4, featherPattern: 'edged' },
  'scales-python': { label: 'Scales — python', kind: 'scales', color: '#b59a5a', color2: '#4a3a22', tile: 0.15, roughness: 0.35, bump: 1.2, size: 0.009, keel: 0, shine: 0.35, scaleType: 'reptile', scalePattern: 'blotches' },
  'scales-fish': { label: 'Scales — fish', kind: 'scales', color: '#b8c4cc', color2: '#5a6e7a', tile: 0.15, roughness: 0.25, bump: 0.9, size: 0.012, keel: 0, shine: 0.85, scaleType: 'fish', scalePattern: 'bands' },
  'scales-dragon': { label: 'Scales — dragon', kind: 'scales', color: '#2f6a3a', color2: '#c9a640', tile: 0.5, roughness: 0.4, bump: 2, size: 0.045, keel: 0.8, shine: 0.45, scaleType: 'dragon', scalePattern: 'diamonds' },
};

// domyślne pola rodzaju: z pierwszego gotowego wzoru tego rodzaju (rozsądna skala elementów)
const PRESET_DEF = { skin: PRESETS['skin-fair'], fur: PRESETS['fur-tiger'], feathers: PRESETS['feathers-owl'], scales: PRESETS['scales-python'] };

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const HEX = /^#[0-9a-f]{6}$/i;
// opis sprawdzony: znane pola, liczby skończone w zakresie pola, barwy #rrggbb, wybory z listy; zły argument — błąd z opisem
export function normalize(def = {}) {
  if (!def || typeof def !== 'object' || Array.isArray(def)) throw new Error('SkinKit: the description must be an object');
  const kind = def.kind ?? DEFAULTS.kind;
  if (typeof kind !== 'string' || !Object.hasOwn(KINDS, kind)) throw new Error(`SkinKit: unknown kind "${kind}" (${Object.keys(KINDS).join(', ')})`);
  const d = { kind };
  for (const c of ['color', 'color2']) {
    const v = def[c] ?? DEFAULTS[c];
    if (typeof v !== 'string' || !HEX.test(v)) throw new Error(`SkinKit: ${c} must be a colour #rrggbb`);
    d[c] = v.toLowerCase();
  }
  const seed = def.seed ?? DEFAULTS.seed;
  if (!Number.isFinite(seed) || seed < 1 || seed > 99999) throw new Error('SkinKit: seed must be a number 1…99999');
  d.seed = Math.round(seed);
  for (const f of [...COMMON, ...KINDS[kind].fields]) {
    const [label, lo, hi, , dv] = FIELDS[f], v = def[f] ?? (PRESET_DEF[kind][f] ?? dv);
    if (!Number.isFinite(v) || v < lo || v > hi) throw new Error(`SkinKit: ${f} (${label}) must be a number ${lo}…${hi}`);
    d[f] = v;
  }
  for (const c of KINDS[kind].choices) {
    const v = def[c] ?? DEFAULTS[c];
    if (!CHOICES[c].includes(v)) throw new Error(`SkinKit: ${c} must be one of ${CHOICES[c].join(', ')}`);
    d[c] = v;
  }
  if (kind === 'fur') { d.shells = Math.round(d.shells); d.density = Math.round(d.density); }
  return d;
}

export { clamp };
