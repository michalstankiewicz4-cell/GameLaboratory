// Katalog przedmiotów laboratorium mechaniki — audio (Elektronika i sprzęt → Audio): radio lampowe z lat 50.
// Model: js/models/mech/audio/tube-radio.js (sterowanie na modelu: klik gałki głośności — wyłącznik, przeciąganie gałek —
// głośność i strojenie, klawisze — zakresy). Dźwięk: odtwarzacz js/audio/radio.js (jeden na stronę — gra dalej po zmianie
// ustawień, milknie po wyjściu z przedmiotu). Zakresy na skali:
//   UKF — stacje internetowe (STATIONS), ŚF — nastroje MusicKit, KF — piosenki MusicKit, GRAM. — pliki z dysku
//   (wybór w oknie Ustawienia), ZAP. — muzyka zapisana w laboratorium muzyki (zasób „music”).
import { tubeRadio } from '../../../models/mech/audio/tube-radio.js';
import { createRadio, STATIONS } from '../../../audio/radio.js';
import { MusicKit } from '../../../audio/musickit/musickit.js';
import { musicParams } from '../../../scene/music.js';
import { listAssets } from '../../../scene/assets.js';
import { T } from '../lang.js';
import { portsOf } from './util.js';

let player = null, files = [], filesN = 0, last = { on: false, volume: 0.5, band: 0, dial: 0.06 }, playing = '', note = '';   // wskazówka na pierwszej stacji
function itemDial(k, m) { return m > 1 ? 0.06 + 0.88 * k / (m - 1) : 0.5; }
const P = () => player || (player = createRadio());
const SNAP = 0.045;   // jak blisko nazwy na skali trzeba nastroić (jednostki skali)

function bands() {
  return [
    { label: T('UKF', 'FM'), items: STATIONS.map((s) => s.name), src: (k) => ({ kind: 'station', id: STATIONS[k].id }) },
    { label: T('ŚF', 'MW'), items: Object.values(MusicKit.PRESETS).map((p) => p.name), src: (k) => { const id = Object.keys(MusicKit.PRESETS)[k]; return { kind: 'music', params: musicParams('mood:' + id), name: MusicKit.PRESETS[id].name }; } },
    { label: T('KF', 'SW'), items: Object.values(MusicKit.SONGS).map((s) => s.name), src: (k) => { const id = Object.keys(MusicKit.SONGS)[k]; return { kind: 'music', params: musicParams('song:' + id), name: MusicKit.SONGS[id].name }; } },
    { label: T('GRAM.', 'PHONO'), items: files.length ? files.map((f) => f.name.replace(/\.[^.]+$/, '')) : [T('— wybierz pliki —', '— choose files —')], src: (k) => (files[k] ? { kind: 'file', file: files[k], name: files[k].name } : null) },
    { label: T('ZAP.', 'SAVED'), items: listAssets('music').length ? listAssets('music') : [T('— brak zapisanej —', '— none saved —')], src: (k) => { const n = listAssets('music')[k]; return n ? { kind: 'music', params: musicParams(n), name: n } : null; } },
  ];
}
let radioModel = null;
// stan modelu → odtwarzacz: wyłączone — cisza; między nazwami na skali — cisza; nowa nazwa — strojenie
function follow(s) {
  last = s; const p = P(); p.setVolume(s.volume);
  if (!s.on) { if (playing) { p.stop(); playing = ''; } note = T('wyłączone', 'off'); return; }
  const B = bands(), it = radioModel && radioModel.userData.item(s.band, s.dial);
  if (!it || it.off > SNAP) { if (playing) { p.stop(); playing = ''; } note = T('między stacjami', 'between stations'); return; }
  const key = s.band + ':' + it.index + ':' + (s.band === 3 ? filesN : '');
  if (key === playing) return;
  const src = B[s.band].src(it.index); playing = key;
  if (!src) { p.stop(); note = it.name; return; }
  p.tune(src); note = '';
}

export const AUDIO = [
  {
    id: 'tubeRadio', name: 'Radio lampowe (lata 50.)', group: 'Audio',
    params: [{ key: 'wood', label: 'Drewno', type: 'select', options: [['walnut', T('orzech', 'walnut')], ['light', T('jasny dąb', 'light oak')]], def: 'walnut' }],
    // okno Ustawienia: pliki z dysku dla zakresu GRAM. (zostają w tej karcie przeglądarki, nigdzie nie są wysyłane)
    controls(el) {
      const inp = el('input', { type: 'file', accept: 'audio/*', multiple: true });
      const info = el('p', { className: 'note', textContent: files.length ? `${files.length} ${T('plików', 'files')}` : T('Pliki grają tylko w tej karcie — nie są nigdzie wysyłane.', 'Files play only in this tab — they are not sent anywhere.') });
      inp.onchange = () => {
        files = [...inp.files].filter((f) => f.type.startsWith('audio/') || /\.(mp3|ogg|oga|wav|flac|m4a|aac|opus)$/i.test(f.name)).slice(0, 12); filesN++;   // nowa lista — nowy klucz odtwarzania, także przy tej samej liczbie plików
        info.textContent = `${files.length} ${T('plików na zakresie GRAM.', 'files on the PHONO band')}`;
        if (radioModel) { radioModel.userData.setBands(bands()); radioModel.userData.set({ on: true, band: 3, dial: itemDial(0, files.length) }); follow(radioModel.userData.state); }
      };
      return [el('h4', { textContent: T('Własna muzyka (GRAM.)', 'Your own music (PHONO)') }), el('div', { className: 'row' }, inp), info];
    },
    build(p) {
      const g = tubeRadio({ wood: p.wood, bands: bands() }), u = g.userData; radioModel = g;
      u.set(last); u.onChange = follow;
      return {
        group: g, rest: true, controls: true, api: u.api, view: { yaw: 0.25, pitch: 0.15, zoom: 0.9 }, update() {},
        tick(dt) { const pl = player; u.setLevel(pl ? pl.level() : 0); u.tick(dt); },
        leave() { if (player) player.stop(); playing = ''; last = { ...last, on: false }; },
        info: [['Wymiary', '520 × 330 × 220 mm'], ['Masa', '8,5 kg'], ['Zasilanie', T('230 V, 45 W (lampy)', '230 V, 45 W (tubes)')], ['Zakresy', T('UKF — stacje internetowe · ŚF — nastroje MusicKit · KF — piosenki MusicKit · GRAM. — pliki z dysku · ZAP. — zapisana muzyka', 'FM — internet stations · MW — MusicKit moods · SW — MusicKit songs · PHONO — files from disk · SAVED — saved music')],
          ['Sterowanie', T('klik gałki głośności — włącz / wyłącz; przeciągnij gałki — głośność i strojenie; klawisze — zakres', 'click the volume knob — on / off; drag the knobs — volume and tuning; keys — band')]],
        live: () => { const pl = player, s = u.state; return [['Stan', !s.on ? T('wyłączone', 'off') : note || (pl ? ({ idle: T('cisza', 'silence'), loading: T('łączenie…', 'connecting…'), playing: T('gra', 'playing'), error: T('błąd: ', 'error: ') + pl.error })[pl.state] : '')],
          ['Gra', pl && pl.title ? pl.title + (pl.direct ? T(' (wprost — bez miksera)', ' (direct — not through the mixer)') : '') : '—'], ['Głośność', Math.round(s.volume * 100) + ' %']]; },
        ports: portsOf(g),
      };
    },
  },
];
