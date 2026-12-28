// Skrypty modelu w działaniu: attachScripts(root, defs, { materials, wheels, sound }) → kit.scripts
//   sound — kanał dźwięku modelu (soundChannel, js/models/shared/sound-events.js) dla skryptu „dźwięk ruchu”
//   defs: [{ script: 'hinge', id?, ...cfg }] — dane modelu (który skrypt, do której części, z jakim kanałem)
//   channels — wspólne wartości (tip, gate, eject, speed, steer, lights, brake, busy, work…), które ustawia model,
//   laboratorium albo zachowanie; update(dt, { joints }) — skrypty liczą części (joints: tylko zawiasy i przesuwy —
//   np. 240 razy na sekundę dla zderzaczy fizyki); enable(id, on) — zachowanie z fizyką wyłącza skrypt, który zastępuje
//   (np. „podwozie”, „sekwencja”); physics.add(entry) / remove — zachowanie dopisuje się, gdy działa (panel Skrypty);
//   describe() → wpisy dla panelu: skrypty modelu i fizyka, z plikiem, częściami i wartościami.
import { SCRIPTS } from './registry.js';

export function attachScripts(root, defs, { materials = {}, wheels = [], sound = null } = {}) {
  // nazwa powtórzona w modelu — część niejednoznaczna: skrypt, który jej szuka, dostaje błąd zamiast pierwszej z brzegu
  const byName = new Map(), twice = new Set(); root.traverse((o) => { if (!o.name) return; if (byName.has(o.name)) twice.add(o.name); else byName.set(o.name, o); });
  const ctx = {
    root, materials, wheels, sound,
    part(name) { const o = byName.get(name); if (!o) throw new Error(`script: no part named "${name}" in the model`); if (twice.has(name)) throw new Error(`script: several parts are named "${name}" — give the one the script moves its own name`); return o; },
  };
  const channels = {}, physics = new Map();
  const list = defs.map((d, i) => {
    const def = d && typeof d.script === 'string' && Object.hasOwn(SCRIPTS, d.script) ? SCRIPTS[d.script] : null; if (!def) throw new Error(d && typeof d === 'object' ? `script: unknown script "${d.script}" (entry ${i})` : `script: entry ${i} is not an object { script, … }`);
    return { id: d.id || `${d.script}-${i}`, def, cfg: d, run: def.create(ctx, d), on: true };
  });
  return {
    channels, list,
    set(values) { Object.assign(channels, values); return this; },
    update(dt = 0, { joints = false } = {}) {
      for (const s of list) if (s.on && (!joints || s.def.joint)) s.run.update(channels, dt);
    },
    enable(id, on) { for (const s of list) if (s.id === id || s.def.id === id) s.on = !!on; },
    physics: { add(e) { physics.set(e.id, e); }, remove(id) { physics.delete(id); } },
    describe() {
      const out = list.map((s) => ({ id: s.id, kind: s.def.kind, icon: s.def.icon, file: s.def.file, name: s.def.name, namePl: s.def.namePl,
        desc: s.def.desc, descPl: s.def.descPl, targets: s.run.targets || [], on: s.on, info: s.run.info ? s.run.info() : [] }));
      for (const e of physics.values()) out.push({ ...e, kind: 'physics', on: true, info: e.info ? e.info() : [] });
      return out;
    },
  };
}
