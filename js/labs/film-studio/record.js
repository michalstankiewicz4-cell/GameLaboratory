// Studio filmowe (film-studio.js) — nagranie całego filmu do MP4.
import { saveFilm } from '../../render/film/library.js';
import { ASPECTS } from '../../render/film/lens.js';
import { canRecord, frameSize, RESOLUTIONS, BITRATES } from '../../render/film/record.js';
import { T as tx, kitMsg } from '../film-camera/lang.js';
import { $, CHOICES, S, saveUI, F } from './state.js';
import { E, renderer, prog, tc } from './view.js';
import { buildTimeline } from './timeline.js';
import { opt } from './controls.js';

/* ---------------- nagranie całego filmu ---------------- */
F.rec = null;
const even = (x) => Math.round(x / 2) * 2;
const BUSY = ['pLoad', 'pSampleGo', 'scriptBuild', 'docRun', 'boardBtn'];   // przyciski zablokowane w czasie nagrania
export async function record() {
  if (F.rec) return null;
  if (!canRecord()) { $('recMsg').textContent = tx('Ta przeglądarka nie ma WebCodecs — nagrywanie działa w Chrome, Edge i Firefox 130+.', 'This browser has no WebCodecs — recording works in Chrome, Edge and Firefox 130+.'); return null; }
  const { w, h } = frameSize(+S.recW, ASPECTS[F.P.aspect].a), fps = F.P.fps, n = Math.max(1, Math.round(F.total * fps));
  const ac = new AbortController(); F.rec = { abort: () => ac.abort() };
  const was = { T: F.T, playing: F.playing };
  F.playing = false; $('recGo').disabled = true; $('recBar').disabled = true; $('recStop').disabled = false; for (const b of BUSY) $(b).disabled = true; $('recLink').hidden = true; prog.hidden = false;
  const msg = (x) => { $('recMsg').textContent = x; prog.lastChild.textContent = x; };
  const started = performance.now();
  let poster = null;
  try {
    const r = await E.record({ width: even(w), height: even(h), samples: S.recSamples, bitrate: S.recRate * 1e6, audio: S.recAudio, signal: ac.signal,
      onProgress(i, N) {
        prog.children[1].value = i / N; const e = (performance.now() - started) / 1000; msg(tx(`Klatka ${i} / ${N} · ${tc(i / fps)} · zostało ok. ${Math.round(e / i * (N - i))} s`, `Frame ${i} / ${N} · ${tc(i / fps)} · about ${Math.round(e / i * (N - i))} s left`));
        if (i === Math.max(1, Math.round(N * 0.4)) && !poster) poster = thumb(renderer.domElement, 320);   // okładka do galerii
      },
      onAudio: () => msg(tx('Dźwięk…', 'Sound…')) });
    $('recStop').disabled = true;   // plik gotowy — zostaje tylko zapis
    const d = new Date(), z = (x) => String(x).padStart(2, '0'), base = (F.P.title || 'film').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().replace(/\s+/g, '-') || 'film';
    const name = `${base}-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.mp4`, url = URL.createObjectURL(r.blob), a = $('recLink');
    if (a.href) URL.revokeObjectURL(a.href);
    a.href = url; a.download = name; a.textContent = `${tx('Pobierz', 'Download')} ${name} (${(r.blob.size / 1048576).toFixed(1)} MB)`; a.hidden = false;
    // do galerii playera (IndexedDB w tej przeglądarce)
    const kept = await saveFilm({ name, title: F.P.title, blob: r.blob, poster, width: w, height: h, seconds: r.seconds, fps, video: r.video, audio: r.audio }).then(() => true, () => false);
    msg(tx(`Gotowe: ${w} × ${h}, ${r.frames} kl. (${r.seconds.toFixed(1)} s), obraz ${r.video}${r.audio ? ', dźwięk ' + r.audio : ''}, ${((performance.now() - started) / 1000).toFixed(0)} s liczenia.${kept ? ' Film jest też w galerii playera (Narzędzia → Player filmów).' : ''}`,
      `Done: ${w} × ${h}, ${r.frames} frames (${r.seconds.toFixed(1)} s), picture ${r.video}${r.audio ? ', sound ' + r.audio : ''}, ${((performance.now() - started) / 1000).toFixed(0)} s of computing.${kept ? ' The film is also in the player gallery (Tools → Film player).' : ''}`));
    a.click();
    return { size: r.blob.size, video: r.video, audio: r.audio, frames: r.frames, width: w, height: h, url, name, gallery: kept };
  } catch (e) {
    msg(e.name === 'AbortError' ? tx('Przerwano nagrywanie.', 'Recording stopped.') : tx('Błąd: ', 'Error: ') + kitMsg(e.message || String(e)));
    if (e.name !== 'AbortError' && window.LabLog) window.LabLog.add('error', tx('Nagrywanie MP4: ', 'MP4 recording: ') + (e.message || e));
    return { error: e.message || String(e) };
  } finally {
    F.T = was.T; F.playing = was.playing; F.dirty = true; F.rec = null; prog.hidden = true;
    $('recGo').disabled = false; $('recBar').disabled = false; $('recStop').disabled = true; for (const b of BUSY) $(b).disabled = false;
    F.set = E.set; buildTimeline(); recInfo();   // zmiany zrobione w czasie nagrania
  }
}
// miniatura płótna (JPEG, szerokość w px) — okładka filmu w galerii
function thumb(canvas, w) { try { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * canvas.height / canvas.width); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.8); } catch { return null; } }
opt($('recW'), Object.entries(RESOLUTIONS)); opt($('recRate'), Object.entries(BITRATES));
export function recInfo() {
  $('recW').value = String(S.recW); $('recRate').value = String(S.recRate); $('recAudio').checked = S.recAudio; if (document.activeElement !== $('recSamples')) $('recSamples').value = S.recSamples;
  const { w, h } = frameSize(+S.recW, ASPECTS[F.P.aspect].a); $('recSize').textContent = `${w} × ${h} · ${Math.round(F.total * F.P.fps)} ${tx('kl.', 'frames')} · ${F.P.fps} ${tx('kl./s', 'fps')} · ${F.total.toFixed(1)} s`;
}
$('recW').onchange = () => { S.recW = +$('recW').value; recInfo(); saveUI(); };
$('recRate').onchange = () => { S.recRate = +$('recRate').value; saveUI(); };
$('recSamples').oninput = () => { const x = Math.round(+$('recSamples').value); if (CHOICES.recSamples(x)) { S.recSamples = x; recInfo(); saveUI(); } };
$('recAudio').onchange = () => { S.recAudio = $('recAudio').checked; saveUI(); };
$('recGo').onclick = () => record(); $('recStop').onclick = () => F.rec && F.rec.abort();
$('recBar').onclick = () => { if (window.LabWindows) window.LabWindows.show('record', true); record(); };
