// Studio filmowe (film-studio.js) — scenariusz dla AI, lekarz filmu, storyboard i dziennik poleceń.
import { compileScript, SCRIPT_SAMPLE, SCRIPT_SAMPLE_STUDIO, SIZES, SUBJECTS } from '../../render/film/script.js';
import { autoFrame, aimTornado, doctorFilm, storyboard } from './tools.js';
import { ASPECTS } from '../../render/film/lens.js';
import { listed } from '../../models/characters/list.js';
import { loadPack, packNow, packName, lineOf } from '../../audio/voice/voice-pack.js';
import { speak } from '../../audio/speech/speechkit.js';
import { T as tx, tk, kitMsg } from '../film-camera/lang.js';
import { $, el, F } from './state.js';
import { E } from './view.js';
import { buildTimeline } from './timeline.js';
import { changedProject, notRecording, load } from './project.js';
import { showShot } from './shot-window.js';

/* ---------------- scenariusz, lekarz filmu, storyboard, dziennik ---------------- */
// scenariusz (JSON ze słowami filmowymi) → projekt; ujęcia bez obiektywu — samokadrowanie, trąba z oczu kierowcy — spojrzenie
// odcinek z nagranym głosem: najpierw nagranie (długości kwestii), potem montaż — wtedy wynik przychodzi przez Promise
// (null — w tym czasie otwarto inny film albo złożono nowszy scenariusz: ten już się nie liczy)
export function buildScript(json) {
  const v = json && json.world && json.world.set === 'studio' ? json.world.voice : null, mine = ++F.building;
  return packName(v) && !packNow(v) ? loadPack(v).then(() => (mine === F.building ? assemble(json) : null)) : assemble(json);
}
function assemble(json) {
  const heard = json && json.world && json.world.set === 'studio' ? (l) => { const H = json.world.hosts || {}, c = listed(l.who === 'hostB' ? H.B : H.A ?? 'robot-watchmaker'); const rec = lineOf(packNow(json.world.voice), l.who === 'hostB' ? H.B : H.A ?? 'robot-watchmaker', l.say || l.text); if (rec) return rec.dur; return speak(l.say || l.text, c ? c.voice : { hz: 118, size: 1 }).plan.end; } : null;
  notRecording();
  const { project, notes, frame } = compileScript(json, { seconds: heard });
  load(project);
  for (const f of frame) {
    if (f.aimTornado) { const r = aimTornado(E, F.P, f.k); notes.push(tx(`Ujęcie ${f.k + 1}: spojrzenie na trąbę ${r.look}°${r.clipped ? ' (dalej niż 60° w bok — obcięte)' : ''}`, `Shot ${f.k + 1}: a look at the tornado ${r.look}°${r.clipped ? ' (more than 60° to the side — clipped)' : ''}`)); }
    if (f.size) { const r = autoFrame(E, F.P, f.k, f.size, f.on); notes.push(tx(`Ujęcie ${f.k + 1}: ${SIZES[f.size].label} na ${SUBJECTS[f.on].toLowerCase()} — ${r.focal} mm z ${r.distance.toFixed(1)} m`, `Shot ${f.k + 1}: ${tk(SIZES[f.size].label)} on the ${tk(SUBJECTS[f.on]).toLowerCase()} — ${r.focal} mm from ${r.distance.toFixed(1)} m`)); }
  }
  changedProject();
  return { notes, project: JSON.parse(JSON.stringify(F.P)) };
}
$('scriptText').value = JSON.stringify(SCRIPT_SAMPLE, null, 2);
$('scriptSample').onclick = () => { $('scriptText').value = JSON.stringify(SCRIPT_SAMPLE, null, 2); };
$('scriptStudio').onclick = () => { $('scriptText').value = JSON.stringify(SCRIPT_SAMPLE_STUDIO, null, 2); };
$('scriptBuild').onclick = async () => {
  try { const r = await buildScript(JSON.parse($('scriptText').value)); if (r) $('scriptNotes').replaceChildren(...r.notes.map((n) => el('li', { textContent: kitMsg(n) }))); }
  catch (e) { $('scriptNotes').replaceChildren(el('li', { className: 'bad', textContent: tx('Błąd: ', 'Error: ') + kitMsg(e.message) })); }
};
// lekarz filmu
export function runDoctor() {
  notRecording();
  const r = doctorFilm(E, F.P); F.dirty = true;
  $('docList').replaceChildren(...r.map((d) => { const b = el('button', { type: 'button', className: 'doc ' + (d.level === 'błąd' ? 'err' : d.level === 'ostrzeżenie' ? 'warn' : 'info'), textContent: `${d.k != null ? (d.k + 1) + '. ' : ''}${d.msg}` });
    b.onclick = () => { if (d.k != null) { F.sel = d.k; showShot(); } F.T = Math.max(0, Math.min(F.total - 1e-3, d.T || 0)); F.playing = false; F.dirty = true; buildTimeline(); }; return b; }));
  $('docSum').textContent = tx(`${r.filter((d) => d.level === 'błąd').length} błędów, ${r.filter((d) => d.level === 'ostrzeżenie').length} ostrzeżeń`, `${r.filter((d) => d.level === 'błąd').length} errors, ${r.filter((d) => d.level === 'ostrzeżenie').length} warnings`);
  return r;
}
$('docRun').onclick = () => runDoctor();
// storyboard: klatka ze środka każdego ujęcia na arkuszu; pobieranie jako PNG
export async function showBoard() {
  notRecording();
  $('board').hidden = false; $('boardGrid').replaceChildren(el('p', { className: 'note', textContent: tx('Liczenie klatek…', 'Computing frames…') }));
  const { title, aspect } = F.P;   // arkusz opisuje film z chwili liczenia klatek, nie to, co jest w edytorze przy pobieraniu
  const b = await storyboard(E, F.P); F.dirty = true;
  $('boardGrid').replaceChildren(...b.map((x) => el('figure', { className: 'sb' }, el('img', { src: x.img, alt: '' }),
    el('figcaption', {}, el('b', { textContent: `${x.k + 1}. ${x.name}` }), el('span', { textContent: `${x.size ? tk(SIZES[x.size].label) + ' · ' : ''}${x.rig} · ${x.focal} mm f/${x.stop} · ${x.dur} s${x.in !== 'cut' ? ' · ' + tx('wejście', 'in') + ': ' + x.in : ''}${x.out !== 'cut' ? ' · ' + tx('wyjście', 'out') + ': ' + x.out : ''}` }),
      ...x.lines.map((l) => el('i', { textContent: l }))))));
  $('boardPng').onclick = () => {
    const cols = 3, cw = 480, ch = Math.round(cw / ASPECTS[aspect].a), rowH = ch + 64, c = document.createElement('canvas'); c.width = cols * (cw + 16) + 16; c.height = Math.ceil(b.length / cols) * (rowH + 16) + 60;
    const g = c.getContext('2d'); g.fillStyle = '#101317'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#f4efe6'; g.font = '600 22px "Space Grotesk", sans-serif'; g.fillText(`${title} — storyboard`, 16, 36);
    let left = b.length; const done = () => { if (--left) return; const a = el('a', { href: c.toDataURL('image/png'), download: `${(title || 'film').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().replace(/\s+/g, '-')}-storyboard.png` }); a.click(); };
    b.forEach((x, i) => { const im = new Image(), draw = (ok) => { const X = 16 + (i % cols) * (cw + 16), Y = 56 + Math.floor(i / cols) * (rowH + 16); if (ok) g.drawImage(im, X, Y, cw, ch); else { g.fillStyle = '#23282e'; g.fillRect(X, Y, cw, ch); g.fillStyle = '#9aa3ad'; g.font = '14px "Space Grotesk", sans-serif'; g.fillText(tx('brak klatki', 'no frame'), X + 16, Y + 28); }   // nieczytelna klatka: puste pole, arkusz i tak się zapisze
     
      g.fillStyle = '#f4efe6'; g.font = '600 15px "Space Grotesk", sans-serif'; g.fillText(`${x.k + 1}. ${x.name}`, X, Y + ch + 20);
      g.fillStyle = '#9aa3ad'; g.font = '12px "Space Grotesk", sans-serif'; g.fillText(`${x.size ? x.size + ' · ' : ''}${x.rig} · ${x.focal} mm · ${x.dur} s`, X, Y + ch + 38); if (x.lines[0]) g.fillText(x.lines[0].slice(0, 60), X, Y + ch + 56); done(); }; im.onload = () => draw(true); im.onerror = () => draw(false); im.src = x.img; });
  };
  return b;
}
$('boardBtn').onclick = () => showBoard(); $('boardClose').onclick = () => { $('board').hidden = true; };
// dziennik poleceń FilmStudioApi (tej karty): co, z czym, wynik; kopia JSON, powtórzenie
const JKEY = 'gameLab.filmStudio.journal';
// zapis może być cudzy albo ucięty: zostają tylko pełne wpisy
F.journal = (() => { try { const v = JSON.parse(sessionStorage.getItem(JKEY) || '[]'); return Array.isArray(v) ? v.filter((j) => j && typeof j === 'object' && typeof j.t === 'string' && typeof j.cmd === 'string' && Array.isArray(j.args)).slice(-300) : []; } catch { return []; } })();
// argumenty do dziennika; czego JSON nie zapisze (pętla odwołań, BigInt), zostaje opisem — polecenie już się wykonało
const plain = (args) => args.map((a) => { try { return JSON.parse(JSON.stringify(a, (k, v) => (typeof v === 'string' && v.length > 400 ? v.slice(0, 400) + '…' : v)) ?? 'null'); } catch { return `[${typeof a}]`; } });
export function logCmd(cmd, args, ok, info) {
  F.journal.push({ t: new Date().toISOString(), cmd, args: plain(args), ok, info: info == null ? null : String(info).slice(0, 200) });
  if (F.journal.length > 300) F.journal = F.journal.slice(-300);
  try { sessionStorage.setItem(JKEY, JSON.stringify(F.journal)); } catch { /* pełne */ }
  showJournal();
}
function showJournal() {
  $('jrList').replaceChildren(...F.journal.slice(-60).reverse().map((j) => el('li', { className: j.ok ? '' : 'bad', textContent: `${j.t.slice(11, 19)} ${j.cmd}(${JSON.stringify(j.args).slice(1, -1).slice(0, 80)})${j.ok ? '' : ' — ' + j.info}` })));
  $('jrCount').textContent = `${F.journal.length} ${tx('poleceń', 'commands')}`;
}
$('jrCopy').onclick = async () => {
  const n = F.journal.length, ok = await (async () => { await navigator.clipboard.writeText(JSON.stringify(F.journal, null, 1)); return true; })().catch(() => false);
  $('jrCount').textContent = `${n} ${ok ? tx('poleceń — skopiowano', 'commands — copied') : tx('poleceń — przeglądarka nie dała dostępu do schowka', 'commands — the browser refused access to the clipboard')}`;
};
$('jrClear').onclick = () => { F.journal = []; try { sessionStorage.removeItem(JKEY); } catch { /* nic */ } showJournal(); };
showJournal();
