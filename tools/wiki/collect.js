// Wiki — zbieranie wpisów z silnika (uruchamiane w przeglądarce przez tools/wiki/build.mjs): laboratoria, narzędzia,
// sceny (ui/data/catalog.js), modele (prefabrykaty js/scene/prefabs.js z danymi gatunków roślin, rodzajów skał, typów
// budynków), materiały (MatKit), powierzchnie ciała (SkinKit), filtry kamery (LookPipeline), pogoda i pory dnia
// (SkyKit, scena bazowa), wygląd wody (WaterKit), biomy (RegionKit), efekty (EffectKit, FireKit), zachowania
// (js/scene/behaviors.js), dźwięki (SfxKit), kity. Nazwy polskie — z pól *Pl rejestrów, a gdy ich nie ma — ze słowników
// stron laboratoriów (ui/i18n/pl/, te same tłumaczenia, które widać w oknach). Każdy wpis: id, kategoria, grupa, nazwa
// EN/PL, krótki opis EN/PL, laboratorium (adres), dane, powiązania, przepis na miniaturę (shot).
import { PREFABS, FAMILIES } from '../../js/scene/prefabs.js';
import { PRESETS as MAT } from '../../js/render/materials/matkit.js';
import { PRESETS as SKIN, KINDS as SKIN_KINDS } from '../../js/render/skin/skinkit.js';
import { LOOK_PRESETS, LOOK_DEFAULTS } from '../../js/render/sea/look.js';
import { WEATHER } from '../../js/envs/sky/skykit.js';
import { LIGHTS } from '../../js/labs/shared/stage.js';
import { LOOKS } from '../../js/envs/water/waterkit.js';
import { BIOMES } from '../../js/envs/land/regionkit.js';
import { SPECIES } from '../../js/models/plants/plantkit.js';
import { ROCK_KINDS } from '../../js/models/rocks/rockkit.js';
import { FX_KINDS } from '../../js/render/effects/effects.js';
import { FUELS } from '../../js/render/effects/fire/firekit.js';
import { BEHAVIORS } from '../../js/scene/behaviors.js';
import { SOUNDS } from '../../js/audio/sfx/sfxkit.js';

const CAT = window.GameLabCatalog, PL = window.__PL || {};
const tr = (s) => (s && PL[s]) || s;
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const labOf = (file) => [...CAT.labs, ...CAT.tools].find((c) => c.file === file.split('?')[0]) || null;
const ENV = { sea: ['water', 'woda'], water: ['water', 'woda'], land: ['land', 'ląd'], air: ['air', 'powietrze'], space: ['space', 'kosmos'], any: ['any', 'każde'] };

export function collect() {
  const E = [];
  const add = (e) => { if (!e.namePl) e.namePl = tr(e.name); E.push(e); return e; };

  // laboratoria i narzędzia (opis z katalogu), sceny
  for (const c of CAT.labs.filter((x) => x.kind !== 'wiki')) add({ id: 'lab/' + slug(c.file), cat: 'labs', group: c.cat, name: c.name, namePl: c.namePl, text: c.desc, textPl: c.descPl, lab: c.file, kit: c.kit || '', doc: c.doc || '', phrases: c.phrases || [], shot: { kind: 'page', file: c.file } });
  for (const c of CAT.tools) add({ id: 'tool/' + slug(c.file), cat: 'tools', name: c.name, namePl: c.namePl, text: c.desc, textPl: c.descPl, lab: c.file, kit: c.kit || '', doc: c.doc || '', shot: { kind: 'page', file: c.file } });
  for (const s of CAT.scenes || []) add({ id: 'scene/' + s.id, cat: 'scenes', name: s.name, namePl: s.namePl, text: s.desc || '', textPl: s.descPl || '', lab: 'editor/index.html?scene=' + s.id, shot: { kind: 'image', src: s.img } });

  // modele — prefabrykaty sceny (każdy ma rodzinę, środowisko i laboratorium)
  for (const p of PREFABS) {
    const fam = FAMILIES[p.family] || { label: p.family, labelPl: p.family }, lab = labOf(p.lab || '');
    const env = ENV[p.surface] || [p.surface, p.surface];
    const e = add({ id: 'model/' + p.id, cat: 'models', group: p.family, name: p.label, namePl: tr(p.label), lab: p.lab || '', prefab: p.id,
      text: `A model of the family "${fam.label}"${lab ? ` — ${lab.name}` : ''}. Environment: ${env[0]}.${p.lod ? ' Has a far version (LOD).' : ''}${p.instanced ? ' Drawn as instances when many.' : ''} In a scene: prefab "${p.id}".`,
      textPl: `Model z rodziny „${fam.labelPl}”${lab ? ` — ${lab.namePl}` : ''}. Środowisko: ${env[1]}.${p.lod ? ' Ma wersję daleką (LOD).' : ''}${p.instanced ? ' W dużej liczbie rysowany instancjami.' : ''} W scenie: prefabrykat „${p.id}”.`,
      data: [['Prefab', 'Prefabrykat', p.id], ['Family', 'Rodzina', fam.label, fam.labelPl], ['Environment', 'Środowisko', env[0], env[1]]],
      shot: { kind: 'prefab', id: p.id } });
    if (p.family === 'plants' && SPECIES[p.id.split('/')[1]]) {
      const s = SPECIES[p.id.split('/')[1]];
      e.latin = s.latin; e.text = `${s.name} (${s.latin}). ${s.note || ''} Height ${s.height[0]}–${s.height[1]} m.`; e.textPl = `${tr(s.name)} (${s.latin}). ${s.notePl || tr(s.note || '') || ''} Wysokość ${s.height[0]}–${s.height[1]} m.`;
      e.data.push(['Latin name', 'Nazwa łacińska', s.latin], ['Height', 'Wysokość', `${s.height[0]}–${s.height[1]} m`], ['Biomes', 'Biomy', (s.biomes || []).join(', ')]);
      e.links = (s.biomes || []).map((b) => 'biome/' + b);
    }
    if (p.family === 'rocks' && ROCK_KINDS[p.id.split('/')[1]]) {
      const k = ROCK_KINDS[p.id.split('/')[1]];
      e.namePl = k.namePl || e.namePl; e.text = `${k.name}: ${k.note}`; e.textPl = `${k.namePl}: ${k.notePl || k.note}`;
      e.data.push(['Density', 'Gęstość', `${k.density} kg/m³`]);
    }
  }

  // materiały (MatKit): opis z pól wzoru
  for (const [id, m] of Object.entries(MAT)) {
    const feats = [['wear', 'worn edges', 'starte krawędzie'], ['dirt', 'dirt', 'brud'], ['rust', 'rust', 'rdza'], ['panels', 'panels', 'panele'], ['rivets', 'rivets', 'nity'], ['brushed', 'brushed grain', 'szlif']].filter(([k]) => m[k] > 0.05);
    add({ id: 'material/' + id, cat: 'materials', group: m.kind, name: m.label, namePl: tr(m.label), lab: 'labs/materials.html',
      text: `A MatKit material: ${m.metalness > 0.5 ? 'a metal' : 'a non-metal'}, roughness ${(+m.roughness).toFixed(2)}${feats.length ? '; ' + feats.map((f) => f[1]).join(', ') : ''}. Its maps (colour, normals, roughness, metalness) are generated from this short description, seamless.`,
      textPl: `Materiał MatKit: ${m.metalness > 0.5 ? 'metal' : 'niemetal'}, szorstkość ${(+m.roughness).toFixed(2)}${feats.length ? '; ' + feats.map((f) => f[2]).join(', ') : ''}. Mapy (barwa, normalne, szorstkość, metaliczność) generują się z tego krótkiego opisu, bez szwów.`,
      data: [['Kind', 'Rodzaj', m.kind], ['Roughness', 'Szorstkość', (+m.roughness).toFixed(2)], ['Metalness', 'Metaliczność', (+m.metalness).toFixed(2)], ['Texture size', 'Wielkość tekstury', `${m.tile} m`]],
      links: ['tech/pbr', 'tech/procedural-textures'], shot: { kind: 'material', key: id } });
  }

  // powierzchnie ciała (SkinKit)
  for (const [id, s] of Object.entries(SKIN)) {
    const K = SKIN_KINDS[s.kind];
    add({ id: 'surface/' + id, cat: 'surfaces', group: s.kind, name: s.label, namePl: tr(s.label), lab: 'labs/skin.html',
      text: `A SkinKit surface (${K.label.toLowerCase()}).${s.kind === 'fur' ? ' Real hairs, each a strand from its root; droops, moves in the wind and swings when the body turns.' : ' With relief: the height map is traced along the line of sight.'}${s.wet ? ' Wet.' : ''}${s.wounds ? ' With wounds and blood.' : ''}`,
      textPl: `Powierzchnia SkinKit (${tr(K.label).toLowerCase()}).${s.kind === 'fur' ? ' Prawdziwe włosy, każdy osobno od nasady; opada, rusza się na wietrze i kołysze, gdy ciało się obraca.' : ' Z reliefem: mapa wysokości śledzona wzdłuż linii wzroku.'}${s.wet ? ' Mokra.' : ''}${s.wounds ? ' Z ranami i krwią.' : ''}`,
      data: [['Kind', 'Rodzaj', K.label, tr(K.label)], ['Texture size', 'Wielkość tekstury', `${s.tile} m`]],
      links: s.kind === 'fur' ? ['tech/hair'] : ['tech/relief'], shot: { kind: 'skin', key: id } });
  }

  // filtry kamery: gotowe wyglądy i pojedyncze filtry potoku (opisy filtrów — tools/wiki/articles.js)
  for (const [id, p] of Object.entries(LOOK_PRESETS)) add({ id: 'filter/preset-' + id, cat: 'filters', group: 'presets', name: p.label, namePl: tr(p.label), lab: 'labs/filters.html', text: '', textPl: '', links: ['tech/post'], shot: { kind: 'look', preset: id } });
  for (const k of Object.keys(LOOK_DEFAULTS)) if (k !== 'autoTarget') add({ id: 'filter/' + k, cat: 'filters', group: 'filters', name: k, namePl: k, lab: 'labs/filters.html', text: '', textPl: '', links: ['tech/post'], shot: { kind: 'look', effect: k } });

  // pogoda, pory dnia (scena bazowa), wygląd wody, biomy
  for (const [id, w] of Object.entries(WEATHER)) add({ id: 'weather/' + id, cat: 'weather', group: 'weather', name: w.label, namePl: tr(w.label), lab: 'labs/look.html',
    text: `SkyKit weather: clouds cover ${Math.round(w.coverage * 100)} % of the sky, wind ${w.wind} m/s, visibility ${w.vis} km${w.rain ? ', rain' : ''}${w.lightning ? ', lightning' : ''}. Sets the sun's light, haze, fog and the sea's waves.`,
    textPl: `Pogoda SkyKit: chmury zakrywają ${Math.round(w.coverage * 100)} % nieba, wiatr ${w.wind} m/s, widoczność ${w.vis} km${w.rain ? ', deszcz' : ''}${w.lightning ? ', błyskawice' : ''}. Ustawia światło słońca, zamglenie, mgłę i fale morza.`,
    data: [['Cloud cover', 'Zachmurzenie', `${Math.round(w.coverage * 100)} %`], ['Wind', 'Wiatr', `${w.wind} m/s`], ['Visibility', 'Widoczność', `${w.vis} km`]], links: ['tech/sky'], shot: { kind: 'weather', key: id } });
  for (const [id, l] of Object.entries(LIGHTS)) add({ id: 'light/' + id, cat: 'weather', group: 'light', name: l.label, namePl: tr(l.label), lab: 'labs/look.html',
    text: `A light of the labs' base stage: weather "${(WEATHER[l.weather] || {}).label || l.weather}"${l.time != null ? `, ${Math.floor(l.time)}:${String(Math.round((l.time % 1) * 60)).padStart(2, '0')}` : ''}.`,
    textPl: `Światło sceny bazowej laboratoriów: pogoda „${tr((WEATHER[l.weather] || {}).label || l.weather)}”${l.time != null ? `, ${Math.floor(l.time)}:${String(Math.round((l.time % 1) * 60)).padStart(2, '0')}` : ''}.`,
    links: ['weather/' + l.weather, 'tech/sky'], shot: { kind: 'light', key: id } });
  for (const [id, w] of Object.entries(LOOKS)) add({ id: 'water/' + id, cat: 'water', group: 'water', name: w.label, namePl: tr(w.label), lab: 'labs/water.html',
    text: `A WaterKit sea look: the colour of deep water and of light scattered under the surface, sun glitter, ripples and foam on the crests.`,
    textPl: `Wygląd morza WaterKit: barwa głębokiej wody i światła rozproszonego pod powierzchnią, odblask słońca, zmarszczki i piana na grzbietach.`,
    data: [['Deep colour', 'Barwa głębi', w.deep], ['Scatter colour', 'Barwa rozproszenia', w.scatter]], links: ['tech/waves'], shot: { kind: 'water', key: id } });
  for (const [id, b] of Object.entries(BIOMES)) {
    const [name, rest] = b.label.split(' (');
    const plants = Object.entries(SPECIES).filter(([, s]) => (s.biomes || []).includes(id)).map(([k]) => 'model/plants/' + k);
    add({ id: 'biome/' + id, cat: 'biomes', group: 'biomes', name, namePl: tr(name), lab: 'labs/land.html',
      text: `A RegionKit biome${rest ? ': ' + rest.replace(/\)$/, '') : ''}. Decides the ground's colours, the height of the land and which plants grow there.`,
      textPl: `Biom RegionKit${rest ? ': ' + tr(b.label).split(' (').slice(1).join(' (').replace(/\)$/, '') : ''}. Decyduje o barwach gruntu, ukształtowaniu terenu i o tym, jakie rośliny tu rosną.`,
      links: plants, shot: { kind: 'biome', key: id } });
  }

  // efekty, ogień, zachowania, dźwięki
  for (const [id, f] of Object.entries(FX_KINDS)) add({ id: 'effect/' + id, cat: 'effects', group: 'space', name: f.label, namePl: f.labelPl || tr(f.label), lab: 'labs/effects.html', text: `An EffectKit effect (${f.badges.join(', ')}); in a scene it needs: ${f.needs}.`, textPl: `Efekt EffectKit (${f.badges.join(', ')}); w scenie potrzebuje: ${f.needs}.`, links: ['tech/particles'], shot: { kind: 'lab', file: 'labs/effects.html', js: `EffectsApi.play(${JSON.stringify(id)})`, wait: 700 } });
  for (const [id, f] of Object.entries(FUELS)) add({ id: 'effect/fire-' + id, cat: 'effects', group: 'fire', name: 'Fire: ' + f.label, namePl: 'Ogień: ' + (f.labelPl || tr(f.label)), lab: 'labs/effects-land.html', text: `FireKit fire burning ${f.label.toLowerCase()}: flames, smoke and embers of its own colour and amount.`, textPl: `Ogień FireKit — pali się ${(f.labelPl || f.label).toLowerCase()}: płomienie, dym i iskry o własnej barwie i ilości.`, links: ['tech/particles'], shot: { kind: 'lab', file: 'labs/effects-land.html', js: `FireApi.set({ fuel: ${JSON.stringify(id)} }); FireApi.light()`, wait: 5000 } });
  for (const [id, b] of Object.entries(BEHAVIORS)) {
    const fits = PREFABS.filter((p) => { try { return b.fits && b.fits(p.id); } catch { return false; } }).map((p) => 'model/' + p.id);
    const env = ENV[b.env] || [b.env || 'any', b.env || 'każde'];
    add({ id: 'behavior/' + id, cat: 'behaviors', group: b.env || 'any', name: b.label || id, namePl: b.labelPl || tr(b.label || id), lab: 'editor/index.html',
      text: `A behaviour that moves a model in a scene (environment: ${env[0]}).${b.keys ? ' Keys: ' + b.keys + '.' : ''} Fits ${fits.length} model${fits.length === 1 ? '' : 's'}.`,
      textPl: `Zachowanie, które porusza modelem w scenie (środowisko: ${env[1]}).${b.keysPl || b.keys ? ' Klawisze: ' + (b.keysPl || b.keys) + '.' : ''} Pasuje do ${fits.length} model${fits.length === 1 ? 'u' : 'i'}.`,
      links: fits.slice(0, 24), shot: fits.length ? { kind: 'ref', id: fits[0] } : null });
  }
  for (const [id, s] of Object.entries(SOUNDS)) add({ id: 'sound/' + id, cat: 'sounds', group: s.cat || 'other', name: s.label, namePl: s.labelPl || tr(s.label), lab: 'labs/sound-effects.html',
    text: `A SfxKit sound made by code (no sound files): ${Object.values(s.params || {}).map((p) => (Array.isArray(p) ? p[0] : p.label || '')).filter(Boolean).join(', ').toLowerCase() || 'one setting'}.`,
    textPl: `Dźwięk SfxKit tworzony kodem (bez plików dźwiękowych): ${Object.values(s.params || {}).map((p) => tr(Array.isArray(p) ? p[0] : p.label || '')).filter(Boolean).join(', ').toLowerCase() || 'jedno ustawienie'}.`,
    links: ['tech/sound'], shot: null });

  // kity: z katalogu (który laboratorium jest na którym kicie)
  const kits = {};
  for (const c of CAT.labs) for (const k of String(c.kit || '').match(/\b[A-Z][A-Za-z]*Kit\b/g) || []) (kits[k] = kits[k] || []).push(c.file);
  for (const [k, files] of Object.entries(kits)) add({ id: 'kit/' + slug(k), cat: 'kits', group: 'kits', name: k, namePl: k, lab: files[0], labs: files, text: '', textPl: '', links: files.map((f) => 'lab/' + slug(f)), shot: { kind: 'ref', id: 'lab/' + slug(files[0]) } });

  return { entries: E, families: FAMILIES };
}
