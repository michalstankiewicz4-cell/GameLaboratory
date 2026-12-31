// Strona gry (play.html): silnik gra scenę bez edytora — js/engine/game.js. Skąd scena:
//   ?scene=<id>  gotowa scena edytora (js/scene/ready/scenes.js; nazwa z katalogu ui/data/catalog.js „scenes”),
//   ?saved       scena z edytora w tej przeglądarce (gameLab.scene.v1; przycisk „Graj jako gra” w edytorze),
//   plik .json   wybrany albo upuszczony na stronę (format gamelab-scene, js/scene/scene-data.js);
// bez niczego — scena z edytora, jeśli jest. Kliknięcie startuje grę (i dźwięk — przeglądarka wymaga gestu), Esc
// ją zatrzymuje (chyba że weźmie go UI gry sceny: pauza, okno, dialog). Wygląd i język jak na stronach laboratoriów
// (gamelab.theme, gamelab.lang). API strony dla AI i testów: window.game (js/engine/game.js).
import { createGame } from './game.js';
import { t, lang } from './i18n.js';
import { SCENES } from '../scene/ready/scenes.js';
import { installAssets } from '../scene/assets.js';
import { texturesReady } from '../render/materials/matkit.js';

const $ = (id) => document.getElementById(id);
document.documentElement.lang = lang;
// motyw: dzień / noc jak na stronach z paskiem menu (ui/shell/menubar.js) — tu bez paska, sam odczyt
{
  let c = 'auto'; try { c = localStorage.getItem('gamelab.theme') || 'auto'; } catch { /* zablokowane */ }
  const light = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
  document.documentElement.dataset.theme = c === 'day' || c === 'night' ? c : light ? 'day' : 'night';
}
const card = $('card'), go = $('go'), msg = $('msg'), title = $('title'), edit = $('edit');
$('openTxt').textContent = t('game.open'); edit.textContent = t('game.editor');
const status = (s) => { $('status').textContent = s || ''; };
let ready = false;
const game = createGame($('view'), {
  status,
  // reguły gry: następna scena (gotowa scena edytora) — wczytana i od razu w grze; liczby z „keep” przechodzą do jej reguł
  async onNext({ scene, keep }) {
    const sc = SCENES.find((x) => x.id === scene);
    if (!sc) { status(t('game.noNext', { scene })); return; }
    installAssets(sc.assets);
    const s = sc.build(catalogName(sc.id));
    if (s.rules && keep) for (const [k, v] of Object.entries(keep)) if (k in s.rules.vars) s.rules.vars[k] = v;
    if (!await open(s, { editorHref: 'editor/index.html?scene=' + sc.id })) return;   // nie wczytała się albo w tym czasie wybrano inną: adres i gra należą do tamtej
    const u = new URLSearchParams(location.search); u.set('scene', sc.id); u.delete('saved');   // reszta adresu (język) zostaje
    history.replaceState(null, '', '?' + u);
    game.start();
  },
  onPlay(on) {
    card.hidden = on;
    if (!on && ready) { msg.textContent = t('game.paused'); go.hidden = false; }
  },
});
window.game = game;

const catalogName = (id) => { const c = window.GameLabCatalog && window.GameLabCatalog.scenes.find((s) => s.id === id); return c ? (lang === 'pl' ? c.namePl || c.name : c.name) : id; };
let opening = 0;   // numer ostatniego open(): starsze po swoich await nie ruszają już karty (scena już inna)
// → true, gdy ta scena jest wczytana i nadal aktualna; my — numer zajęty wcześniej (wybór pliku, zanim się odczyta)
async function open(data, { editorHref = 'editor/index.html', my = ++opening } = {}) {
  ready = false; go.hidden = true; card.hidden = false; msg.textContent = t('game.loading');
  try {
    const s = await game.load(data);
    await Promise.race([texturesReady(), new Promise((ok) => setTimeout(ok, 20000))]);   // tekstury MatKit z wątków (najwyżej 20 s)
    if (my !== opening) return false;
    title.textContent = s.name; document.title = s.name + ' | GameLaboratory';
    msg.textContent = ''; go.textContent = t('game.start'); go.hidden = false; ready = true;
    edit.hidden = !editorHref; if (editorHref) edit.href = editorHref;
    return true;
  } catch (e) {
    if ((e && e.superseded) || my !== opening) return false;   // w trakcie przyszła następna scena — kartę ustawia jej wczytanie
    title.textContent = 'GameLaboratory'; msg.textContent = t('game.bad', { error: e.message });
    return false;
  }
}
go.addEventListener('click', () => { go.blur(); game.start(); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && game.playing && !game.takesEscape()) { e.preventDefault(); game.stop(); }
});
// plik sceny: wybrany albo upuszczony
async function fromFile(f) {
  if (!f) return;
  const my = ++opening; let text;   // liczy się plik wybrany ostatnio, nie odczytany ostatnio
  game.stop(); ready = false; go.hidden = true; card.hidden = false; msg.textContent = t('game.loading');   // Start poprzedniej sceny znika od razu
  try { text = await f.text(); } catch (e) { if (my === opening) { card.hidden = false; go.hidden = true; ready = false; msg.textContent = t('game.bad', { error: e.message }); } return; }
  if (my === opening) open(text, { editorHref: null, my });
}
$('file').addEventListener('change', () => { const f = $('file').files[0]; $('file').value = ''; fromFile(f); });
addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('drop'); });
addEventListener('dragleave', () => document.body.classList.remove('drop'));
addEventListener('drop', (e) => { e.preventDefault(); document.body.classList.remove('drop'); fromFile(e.dataTransfer.files[0]); });

// pierwsza scena: z adresu albo z edytora
const q = new URLSearchParams(location.search), id = q.get('scene'), sc = SCENES.find((x) => x.id === id);
let saved = null; try { saved = localStorage.getItem('gameLab.scene.v1'); } catch { /* zablokowane */ }
if (sc) {
  installAssets(sc.assets);   // zasoby sceny (pogoda z tornadem…)
  open(sc.build(catalogName(sc.id)), { editorHref: 'editor/index.html?scene=' + sc.id });
} else if (saved && (q.has('saved') || !id)) open(saved);
else { title.textContent = 'GameLaboratory'; msg.textContent = t('game.noScene'); edit.hidden = false; }
