// Maszyna z Warsztatu laboratorium mechaniki w scenie (prefabrykat mech/workshop, zasób „machine”; zachowanie „workshop”,
// środowisko ląd): stół warsztatowy z częściami MechKit, łańcuchami, pasami, korbowodami, kablami i wężami — budowa
// z zapisu Warsztatu bez interfejsu laboratorium (js/models/mech/workshop/parts.js, ten sam kod co w Warsztacie). Stół
// przesunięty tak, że jego środek jest w punkcie obiektu (w laboratorium stoi w C0).
// W ▶ Graj maszyna działa jak w Warsztacie (js/behaviors/land/mech/workshop/machine.js): napęd od silnika, obwód
// (zasilanie, przyciski, stycznik, falownik), pompa, zawory i strumień z dyszy, promienie światła. Obsługa myszą na modelach:
// klik — wyłącznik zasilania, przycisk (wciśnięty, dopóki trzymany), dźwignia zaworu; akcja „Uruchom” — jak przycisk
// „Uruchom” Warsztatu (falownik RUN, silnik bez kabla zasilany umownie). Obroty zadane i hamulec — z zapisu maszyny.
//   buildWorkshopScene(data) → { group, parts, links }    bez zapisu — pusty stół
//   workshopBehavior                                      wpis zachowania (BEHAVIORS.workshop)
import * as THREE from '../../vendor/three/three.module.js';
import { buildMachine, WS } from '../models/mech/workshop/parts.js';
import { createWorkshopSim } from '../behaviors/land/mech/workshop/machine.js';

const TAU = Math.PI * 2;

export function buildWorkshopScene(data) {
  let m;
  try { m = buildMachine(data, { table: true }); } catch (e) {   // zły zapis maszyny: pusty stół i ostrzeżenie (scena się wczytuje)
    if (typeof window !== 'undefined' && window.LabLog) window.LabLog.add('warn', 'workshop: ' + e.message);
    m = buildMachine(null, { table: true }); data = null;
  }
  m.group.position.set(-WS.C0.x, 0, -WS.C0.z);
  return { ...m, data: data || null };
}

export const workshopBehavior = {
  label: 'Machine: drive, wiring, water and light', labelPl: 'Maszyna: napęd, obwód, woda i światło', env: 'land', throttle: [0, 0], lodFree: true,
  signals: ['powered', 'running', 'pumping', 'full', 'lit', 'limit'],   // reguły gry (js/behaviors/land/mech/workshop/machine.js: signals())
  fits: (prefabId) => prefabId === 'mech/workshop',
  keys: 'mouse: click the supply switch, the buttons (held while pressed) and the valve levers · action: Run', keysPl: 'myszą: klik — wyłącznik zasilania, przyciski (wciśnięte, dopóki trzymane), dźwignie zaworów · akcja: Uruchom',
  create(obj, built) {
    const k = built.kit || {}; if (!k.group || !k.parts || !k.parts.length) return null;
    const { group, parts, links } = k, data = k.data || {};
    group.updateMatrixWorld(true);
    // to, co maszyna rysuje we współrzędnych świata (wiązki, strumień), w grupie, która cofa położenie obiektu
    const fx = new THREE.Group(); fx.matrixAutoUpdate = false; group.add(fx);
    const place = () => { group.updateMatrixWorld(true); fx.matrix.copy(group.matrixWorld).invert(); fx.updateMatrixWorld(true); };
    place();
    const topWorld = new THREE.Vector3(0, WS.TOP, 0).applyMatrix4(group.matrixWorld).y;   // blat w świecie (poziom wody w zbiorniku)
    const sim = createWorkshopSim({ group, TOP: WS.TOP, C0: WS.C0, parts, links, name: (pt) => `${pt.def.name} #${pt.n}`, fx, topWorld });
    sim.rebuild();
    const ctl = { running: false, rpm: data.rpm ?? 1000, brake: data.brake ?? 5 }, ray = new THREE.Raycaster();
    let held = null, note = '';
    // część pod promieniem, którą da się obsłużyć (przycisk, wyłącznik, zawór)
    function partAt(origin, dir) {
      ray.set(origin, dir);
      for (const h of ray.intersectObjects(parts.map((p) => p.pivot), true)) {
        let o = h.object; while (o && !o.userData.wsPart) o = o.parent;
        const pt = o && o.userData.wsPart;
        if (pt && (pt.b.fl === 'valve' || pt.b.el === 'btn' || pt.b.el === 'src')) return pt;
        if (pt) return null;   // najbliższa trafiona część zasłania dalsze
      }
      return null;
    }
    const motor = sim.solved && sim.solved.motor;
    return {
      state: {},
      step(dt) {
        place();
        const m = sim.step(Math.min(0.05, dt), ctl); if (m) note = m;
      },
      // mysz w grze: 'down' (promień) → czy coś złapano; 'up' — puszczenie (przycisk wraca)
      pointer(type, origin, dir) {
        if (type === 'down') { const pt = partAt(origin, dir); if (!pt || !sim.press(pt, true)) return false; held = pt; return true; }
        if (!held) return false;
        if (type === 'up') { sim.press(held, false); held = null; }
        return true;
      },
      hover: (origin, dir) => !!partAt(origin, dir),
      actions: () => (motor || parts.some((p) => p.b.el === 'vfd') ? [{ id: 'run', label: 'Run', labelPl: 'Uruchom', kind: 'toggle', on: ctl.running }] : []),
      act(id, on) { if (id === 'run') { ctl.running = on == null ? !ctl.running : !!on; if (ctl.running) note = ''; } },
      hud() {
        const rows = [];
        if (motor && sim.drive) rows.push(['motor', `${Math.round(sim.drive.state.omega * 60 / TAU)} rpm`]);
        if (sim.solved && sim.solved.brakeP && sim.drive) { const e = sim.drive.els.get(sim.solved.brakeP.id); if (e) rows.push(['output', `${Math.round(e.omega * 60 / TAU)} rpm`]); }
        const f = sim.FLU.flow; if (f && f.n > 1) rows.push(['pump', `${Math.round(f.n)} rpm · ${(f.Q * 60000).toFixed(2)} l/min`]);
        if (note) rows.push(['note', note]);
        return { speed: 0, unit: '', throttle: 0, machine: rows };
      },
      signals: () => sim.signals(),
      save: () => ({ ...sim.save(), running: ctl.running }),
      load(d) { sim.load(d); ctl.running = !!d.running; },
      reset() { if (held) { sim.press(held, false); held = null; } group.remove(fx); },
    };
  },
};
