// Pasek narzędzi (Graj / Stop, cofnij / ponów, uchwyt, nowa scena, zapis i odczyt pliku, gotowe sceny) i klawisze edytora.
import { SCENES } from '../../../js/scene/ready/scenes.js';
import { installAssets } from '../../../js/scene/assets.js';
const $ = (id) => document.getElementById(id);
const { t } = window.EditorI18n;

export function createToolbar(store, controls, actions) {
  const setMode = (m) => { controls.setMode(m); [...$('mode').children].forEach((b) => b.classList.toggle('on', b.dataset.m === m)); };
  [...$('mode').children].forEach((b) => b.addEventListener('click', () => setMode(b.dataset.m)));

  // numer wyboru sceny (plik, gotowa, nowa, cofnięcie, API, ▶ Graj): wolniejszy odczyt starszego wyboru nie nadpisuje nowszego
  let openNo = 0;
  store.on((what) => { if (what === 'scene') openNo++; }); actions.play.onChange((on) => { if (on) openNo++; });
  $('newScene').addEventListener('click', () => { store.reset(t('scene.newName')); controls.frameAll(); actions.status(t('status.new')); });
  $('saveFile').addEventListener('click', () => {
    const S = store.scene, blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = (S.name || 'scene').replace(/[\\/:*?"<>|]+/g, '').trim().replace(/\s+/g, '-') + '.scene.json';
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    actions.status(t('status.saved'));
  });
  $('loadFile').addEventListener('click', () => $('fileIn').click());
  // gotowe sceny (js/scene/ready/): wybór wczytuje scenę jak plik; lista wraca do „Sceny…”
  const list = $('sceneList');
  for (const sc of SCENES) { const o = document.createElement('option'); o.value = sc.id; o.textContent = t('scenes.' + sc.id); list.append(o); }
  const openScene = (sc) => {
    const name = t('scenes.' + sc.id);
    installAssets(sc.assets);   // zasoby sceny (pogoda z tornadem…)
    // kadr po zbudowaniu modeli (przed budową scena nie ma jeszcze obrysu)
    // komunikat po zbudowaniu; błąd budowy (odrzucona obietnica) — komunikat błędu i dziennik, nie „otwarto”
    let no = ++openNo; const mine = () => no === openNo;
    const fail = (e) => { if (mine()) actions.status(t('status.openFail', { msg: (e && e.message) || String(e) })); if (window.LabLog) window.LabLog.add('error', 'Scene: ' + ((e && e.stack) || e)); };
    try { Promise.resolve(actions.build(() => { store.load(sc.build(name)); no = openNo; controls.frameAll(); })).then(() => { if (!mine()) return; controls.frameAll(); actions.status(t('status.sceneLoaded', { name })); }, fail); } catch (e) { fail(e); }
  };
  list.addEventListener('change', () => {
    const sc = SCENES.find((x) => x.id === list.value); list.value = ''; list.blur(); if (sc) openScene(sc);
  });
  // ?scene=<id> w adresie (menu Sceny na pasku menu, strona startowa): ta scena zamiast ostatniej; adres bez niego,
  // żeby odświeżenie nie wczytało jej znowu
  { const u = new URL(location.href), id = u.searchParams.get('scene'), sc = SCENES.find((x) => x.id === id);
    if (id) { u.searchParams.delete('scene'); history.replaceState(history.state, '', u.href); }
    if (sc) setTimeout(() => openScene(sc), 0); }
  // cofnij / ponów: przyciski aktywne, gdy jest co cofać
  $('undo').addEventListener('click', actions.undo); $('redo').addEventListener('click', actions.redo);
  const histState = () => { const p = actions.play.playing; $('undo').disabled = p || !store.canUndo; $('redo').disabled = p || !store.canRedo; };
  store.on(histState);
  // Graj / Stop: w grze edycja (pasek, okna Scena i Właściwości) jest wyłączona
  const playBtn = $('play');
  playBtn.addEventListener('click', () => { playBtn.blur(); actions.play.toggle(); });
  // Graj jako gra: scena z tej przeglądarki na stronie gry (play.html?saved — silnik bez edytora, js/engine/game.js);
  // nieudany zapis (pełna albo zablokowana pamięć) — komunikat i bez strony gry (otworzyłaby scenę zapisaną wcześniej)
  $('playGame').addEventListener('click', () => {
    try { localStorage.setItem('gameLab.scene.v1', JSON.stringify(store.scene)); } catch (e) { actions.status(t('status.playGameFail', { msg: (e && e.name) || String(e) })); return; }
    open('../play.html?saved', '_blank');
  });
  actions.play.onChange((on) => {
    playBtn.textContent = t(on ? 'bar.stop' : 'bar.play'); playBtn.title = t(on ? 'bar.stop.tip' : 'bar.play.tip'); playBtn.classList.toggle('on', on);
    histState();
    document.querySelectorAll('#mode button, #playGame, #newScene, #saveFile, #loadFile, #sceneList, #treeWin :is(input, select, button), #propsWin :is(input, select, button)').forEach((b) => { if (on) { b.dataset.off = b.disabled ? '1' : ''; b.disabled = true; } else { b.disabled = b.dataset.off === '1'; delete b.dataset.off; } });
    if (!on) store.select(store.selectedId);   // okna ustawiają swoje pola według obiektu (np. brak pasujących zachowań)
  });
  $('fileIn').addEventListener('change', async () => {
    const f = $('fileIn').files[0]; $('fileIn').value = ''; if (!f) return;
    let no = ++openNo; const mine = () => no === openNo;
    try { const text = await f.text(); if (!mine()) return; const data = JSON.parse(text); await Promise.resolve(actions.build(() => { store.load(data); no = openNo; controls.frameAll(); })); if (!mine()) return; controls.frameAll(); actions.status(t('status.opened', { file: f.name })); }
    catch (e) { if (mine()) actions.status(t('status.openFail', { msg: e.message })); if (window.LabLog) window.LabLog.add('error', 'Scene file: ' + e.message); }
  });

  addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, select, textarea')) return;
    const k = e.key.toLowerCase();
    // w grze klawisze ma gracz (js/engine/input.js); Esc zatrzymuje grę, chyba że weźmie go UI gry (pauza, okno, dialog)
    if (actions.play.playing) { if (k === 'escape' && !actions.play.takesEscape()) actions.play.stop(); return; }
    const mod = e.ctrlKey || e.metaKey;
    if (mod && k === 'z' && !e.shiftKey) { e.preventDefault(); actions.undo(); return; }
    if (mod && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); actions.redo(); return; }
    if (k === 'p' && !mod) actions.play.start();
    else if (k === 'w') setMode('translate'); else if (k === 'e') setMode('rotate'); else if (k === 'r') setMode('scale');
    else if (k === 'f') controls.frameSelection();
    else if ((k === 'delete' || k === 'backspace') && store.selectedId) { e.preventDefault(); actions.remove(); }
    else if (k === 'd' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); actions.duplicate(); }
    else if (k === 'escape') store.select(null);
    else if (k === 'h' && !mod) document.querySelectorAll('[data-window]').forEach((w) => w.classList.toggle('hidden-panel'));   // H chowa i pokazuje okna (jak w laboratoriach)
  });
  return { setMode };
}
