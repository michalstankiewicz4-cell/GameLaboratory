// Gotowa scena „Złomowisko” (z gry Złomowisko, repo Trash): plac jak w grze — ogrodzenie z bramą od strony +z,
// betonowa platforma z maszynami (piec na papier, zgniatarka do puszek, zgniatarka do metalu, piec indukcyjny z linią
// odlewniczą), punkt skupu za bramą, przeładowarka z chwytakiem na wolnym placu, gracz pieszo przy bramie i sterty
// śmieci wokół platformy — po 20 sztuk każdego rodzaju i stos mieszany (360 przedmiotów, ułożonych fizyką silnika przy
// tworzeniu sceny: tools/junkyard-piles.mjs → junkyard-piles.js). Układ placu: junkyard-layout.js.
// W ▶ Graj: przeładowarką (W A S D, strzałki, R / F, spacja — chwytak) przenosi się śmieci do maszyn; maszyny działają
// jak w grze (akcje 1…9: start / stop, zasilanie, przechył, rozdzielacz), przedmioty spadają, toczą się i układają.
// Zasady gry (skup, pieniądze) zostają w grze — scena ma model punktu skupu bez handlu. Gracz pieszo — wybierz go
// w drzewie przed ▶ Graj (domyślnie steruje się przeładowarką).
import { emptyScene, makeObject } from '../../../js/scene/scene-data.js';
import { PLACES } from './junkyard-layout.js';
import { PILES } from './junkyard-piles.js';
import { MODELS } from '../../../js/models/junkyard/registry.js';   // nazwy przedmiotów

const NAMES = Object.fromEntries(MODELS.map((m) => [m.id, m.name]));

export function junkyard(name) {
  const s = emptyScene(name);
  Object.assign(s.env, { surface: 'land', light: 'afternoon' });
  const put = (prefab, label, at, rot = [0, 0, 0]) => { const o = makeObject(prefab, label, at); o.rot = rot; s.objects.push(o); return o; };
  // przeładowarka pierwsza: nią steruje gracz, gdy nic nie jest wybrane
  for (const id of ['grapple-truck', 'platform', 'fence', 'buyback', 'furnace-paper', 'can-crusher', 'metal-crusher', 'induction-furnace', 'casting-line']) put('junkyard/' + id, NAMES[id], PLACES[id].pos);
  const p = put('humans/player', 'Player', PLACES.player.pos, [0, 180, 0]); p.behavior = 'walk';   // twarzą do placu (−z)
  const n = {};
  for (const [kind, x, y, z, rx, ry, rz] of PILES) { n[kind] = (n[kind] || 0) + 1; put('junkyard/' + kind, `${NAMES[kind]} ${n[kind]}`, [x, y, z], [rx, ry, rz]); }
  return s;
}
