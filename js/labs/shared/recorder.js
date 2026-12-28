// Nagrywanie dźwięku laboratorium do pliku (muzyka, głosy postaci): jedno nagranie naraz, format taki, jaki wybrała
// przeglądarka (typ i rozszerzenie pliku z rejestratora), każdy błąd wraca do strony.
//   createRecorder({ onState }) → { active, start(stream, { name, limit }), stop() }
//     onState(stan, opis): 'rec' — sekundy, 'saved' — nazwa pliku, 'error' — opis błędu; po 'saved' i 'error' można nagrać od nowa
//     limit — najdłużej tyle sekund (0 — bez limitu)
const EXT = [['webm', 'webm'], ['ogg', 'ogg'], ['mp4', 'm4a'], ['mpeg', 'mp3'], ['wav', 'wav']];
export const extOf = (type) => (EXT.find(([k]) => String(type).includes(k)) || [0, 'webm'])[1];
export function createRecorder({ onState = () => {} } = {}) {
  let cur = null;
  const end = (me, state, info) => { if (cur !== me) return; clearInterval(me.timer); cur = null; onState(state, info); };
  return {
    get active() { return !!cur; },
    start(stream, { name = 'recording', limit = 0 } = {}) {
      if (cur) return false;
      const me = { rec: null, timer: 0 }, chunks = [];
      try {
        if (!stream) throw new Error('this browser gives no stream to record');
        const want = 'audio/webm;codecs=opus';
        me.rec = MediaRecorder.isTypeSupported(want) ? new MediaRecorder(stream, { mimeType: want }) : new MediaRecorder(stream);
        me.rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        me.rec.onerror = (e) => { const m = (e.error && e.error.message) || 'recording failed'; end(me, 'error', m); try { me.rec.stop(); } catch { /* już */ } };
        me.rec.onstop = () => {
          if (cur !== me) return;
          const type = (me.rec.mimeType || (chunks[0] && chunks[0].type) || 'audio/webm').split(';')[0], file = `${name}.${extOf(type)}`, a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob(chunks, { type })); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
          end(me, 'saved', file);
        };
        me.rec.start(250);
      } catch (e) { onState('error', e.message); return false; }
      cur = me;
      const t0 = performance.now();
      onState('rec', 0);
      me.timer = setInterval(() => { const ms = performance.now() - t0; if (limit && ms >= limit * 1000) { this.stop(); return; } onState('rec', Math.floor(ms / 1000)); }, 100);
      return true;
    },
    stop() { if (!cur) return; clearInterval(cur.timer); if (cur.rec.state !== 'inactive') cur.rec.stop(); else end(cur, 'error', 'the recorder stopped by itself'); },
  };
}
