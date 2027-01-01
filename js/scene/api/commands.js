// API sceny — polecenia: jedno wejście run1({ cmd, … })

import { normalize, clone, misfits } from '../scene-data.js';
import { describe as graphicsCatalog, sceneHas, optionsFor } from '../../core/graphics-options.js';
import { normalizeRules, renameRule, MAX_RULES, TRIGGERS, CONDITIONS, EFFECTS, PLAY_CMDS } from '../rules.js';
import { normalizeSaveSettings, saveSettingsOf, AUTO_KINDS } from '../save.js';
import { CODES, COMMANDS } from './codes.js';

export function apiCommands({
  store, hooks, vec3, target, prefabs, behaviorsFor, lights, assets, st, build, fail, prefabOf, readable, num, patch, slotsFor,
}) {
  // punkt: [x, y, z] m albo obiekt (id albo nazwa) — jego położenie teraz (w grze: tam, gdzie go niesie zachowanie)
  const place = (p, f) => (Array.isArray(p) ? vec3(p, f) : (() => { const o = target(store.scene.objects.some((q) => q.id === p) ? { id: p } : { name: p }); return hooks.objectPos ? hooks.objectPos(o) : o.pos; })());
  const summary = (o) => clone({ id: o.id, name: o.name, prefab: o.prefab, pos: o.pos, rot: o.rot, scale: o.scale, ...(o.behavior != null ? { behavior: o.behavior } : {}), ...(o.orbit ? { orbit: o.orbit } : {}), ...(o.asset ? { asset: o.asset } : {}), ...(o.materials ? { materials: o.materials } : {}), ...(o.shot ? { shot: o.shot } : {}), ...(o.sound ? { sound: o.sound } : {}), ...(o.soundRange ? { soundRange: o.soundRange } : {}), ...(o.dna ? { dna: o.dna } : {}) });

  const run1 = {
    help: () => ({ commands: COMMANDS, codes: CODES, notes: 'Units: metres, degrees. Y is up; heading 0 looks along +Z. An object is named by "id" or "name". A list of commands runs in order (one undo step). A batch { "commands": [ … ], "dry": true } tries the commands on a copy of the scene and tells what would change; "atomic": true — all or nothing (the first error undoes the batch). A failed command returns { ok: false, code, field, error } — code is one of codes.' }),
    graphicsOptions: () => {
      const S = store.scene, has = sceneHas({ surface: S.env.surface, space: S.env.surface === 'space', sea: S.env.surface === 'sea' || S.env.surface === 'land', shadows: S.env.surface !== 'underground', cameraChoice: S.env.cameraChoice === true });
      return { ...graphicsCatalog(), forScene: optionsFor(has).map((o) => o.id) };
    },
    describe: () => {
      const S = store.scene;
      return { scene: clone(S), summary: `${S.name}: ${S.env.surface}, ${S.env.light}${S.env.look ? ', look ' + S.env.look : ''}; ${S.objects.length} object(s)${hooks.playing && hooks.playing() ? '; playing' : ''}` };
    },
    prefabs: (c) => ({ prefabs: prefabs.filter((p) => !c.family || p.family === c.family).map((p) => ({ id: p.id, name: p.label, family: p.family, stands: p.surface, behaviors: behaviorsFor(p.id), ...(p.assetKind ? { asset: p.assetKind } : {}), ...(p.shoots ? { shoots: true } : {}), ...(p.dna ? { dna: true } : {}) })) }),
    add: (c) => {
      const p = prefabOf(c.prefab), x = patch({ ...c, newName: null }, p.id);
      let pos = x.pos || [0, p.surface === 'air' ? 30 : 0, 0];   // statek kosmiczny: na wysokości 0, jak inne
      if (c.ground) {   // na gruncie: punkt zaczepienia modelu na wysokości gruntu pod nim (jak poprawka lekarza sceny); y z pos — nad gruntem
        if (st.dry && JSON.stringify(store.scene.env) !== st.dry.env) fail('ground: the environment changed earlier in this dry run — the ground cannot be measured before it is applied', 'not-in-dry-run', 'ground');
        const g = hooks.groundAt ? hooks.groundAt(pos[0], pos[2]) : null;
        if (g == null) fail(`ground: the scene has no ground here (surface ${store.scene.env.surface}); give pos with y`, 'no-ground', 'ground');
        pos = [pos[0], +(g + (x.pos ? pos[1] : p.surface === 'air' ? 30 : 0)).toFixed(3), pos[2]];
      }
      let id = null;   // id podane (odtwarzanie dziennika, stałe id dla AI): litery, cyfry, _ i -, wolne
      if (c.id != null) {
        id = String(c.id); if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) fail('id: 1–40 letters, digits, _ or -', 'bad-type', 'id');
        if (store.scene.objects.some((q) => q.id === id)) fail(`an object with id "${id}" already exists`, 'id-taken', 'id');
      }
      if (x.materials) x.materials = slotsFor({}, { prefab: p.id, asset: x.asset }, x.materials);
      let o; build(() => { o = store.add(p.id, c.name != null ? String(c.name).slice(0, 60) : p.label, pos, id); delete x.pos; if (Object.keys(x).length) store.update(o.id, x); });
      return { id: o.id, object: summary(o), ...(x.materials ? { unchecked: ['materials'] } : {}) };   // gniazda zna dopiero zbudowany model — potem mówi o nich „check”
    },
    set: (c) => {
      const o = target(c), pf = c.prefab != null ? prefabOf(c.prefab).id : o.prefab;
      const x = patch({ ...c, newName: c.newName ?? (c.id != null ? c.name : undefined) }, pf);   // z id: "name" to nowa nazwa
      if (pf !== o.prefab) x.prefab = pf;
      if (x.orbit) x.orbit = { ...(o.orbit || {}), ...x.orbit };
      // gniazda materiałów zna dopiero zbudowany model — przy zmianie prefabrykatu nie ma ich jeszcze (stare by skłamały)
      if (x.materials && x.prefab) fail('materials: change the prefab first, then set materials in the next command (slots come from the built model)', 'conflict', 'materials');
      let unchecked = false;
      if (x.materials) {   // gniazda tego modelu (zbudowanego; null — jeszcze niezbudowany); pozostałe gniazda zostają. "" zdejmuje też wpis bez gniazda
        const slots = hooks.materialSlots ? hooks.materialSlots(o) : null, bad = slots && Object.keys(x.materials).filter((k) => !slots.includes(k) && !(x.materials[k] === '' && o.materials && o.materials[k]));
        if (bad && bad.length) fail(`materials: ${o.name} has no slot ${bad.join(', ')} (slots: ${slots.join(', ') || 'none — its model has no MatKit materials yet'})`, 'not-fitting', 'materials');
        unchecked = !slots; x.materials = slotsFor(o.materials || {}, x.materials);
      }
      if (!Object.keys(x).length) fail('nothing to change', 'missing');
      // inny model: pola, których nie obsługuje, wracają do domyślnych (podane w poleceniu już sprawdził patch)
      const off = x.prefab ? misfits(o, prefabOf(pf), behaviorsFor) : null, dropped = off ? off.dropped.filter((k) => !(k in x)) : [];
      build(() => store.update(o.id, { ...(off ? off.patch : {}), ...x }));
      return { object: summary(o), ...(dropped.length ? { dropped } : {}), ...(unchecked ? { unchecked: ['materials'] } : {}) };
    },
    materials: (c) => {
      const o = target(c), ok = hooks.materialChoices ? hooks.materialChoices() : [];
      return { object: o.id, slots: (hooks.materialSlots && hooks.materialSlots(o)) || [], now: { ...o.materials }, ready: ok.filter((v) => v.startsWith('preset:')), saved: ok.filter((v) => !v.startsWith('preset:')) };
    },
    move: (c) => { const o = target(c), d = vec3(c.by, 'by'); store.update(o.id, { pos: o.pos.map((v, i) => +(v + d[i]).toFixed(3)) }); return { object: summary(o) }; },
    remove: (c) => { const o = target(c); store.remove(o.id); return { removed: o.id }; },
    env: (c) => {
      const e = {};
      if (c.surface != null) e.surface = ['sea', 'land', 'space', 'underground'].includes(c.surface) ? c.surface : fail('surface: sea | land | space | underground', 'unknown-choice', 'surface');
      if (c.camera != null) e.camera = ['perspective', 'iso', 'top'].includes(c.camera) ? c.camera : fail('camera: perspective | iso | top', 'unknown-choice', 'camera');   // kamera w grze
      if (c.cameraChoice != null) e.cameraChoice = typeof c.cameraChoice === 'boolean' ? c.cameraChoice : fail('cameraChoice: true | false', 'bad-type', 'cameraChoice');   // gracz może ją zmienić
      if (c.caveGlow != null) e.caveGlow = typeof c.caveGlow === 'boolean' ? c.caveGlow : fail('caveGlow: true | false', 'bad-type', 'caveGlow');   // podziemie: poświata (false — ciemność)
      if (c.cave != null) { const n = String(c.cave), all = assets.list('cave'); e.cave = n === '' || n === 'none' || all.includes(n) ? n : fail(`no cave "${n}" (caves: ${all.join(', ') || 'none yet — save one in the cave lab'}; "" — the default cave, "none" — no cave)`, 'unknown-choice', 'cave'); }
      if (c.light != null) { const n = String(c.light), wx = assets.list('weather'); e.light = lights.includes(n) || wx.includes(n) ? n : fail(`light: ${lights.join(' | ')}${wx.length ? ' or a saved weather: ' + wx.join(', ') : ''}`, 'unknown-choice', 'light'); }
      if (c.look != null) { const n = String(c.look), all = assets.list('look'); e.look = n === '' || all.includes(n) ? n : fail(`no camera look "${n}" (looks: ${all.join(', ') || 'none yet — save one in the filters lab'})`, 'unknown-choice', 'look'); }
      if (c.sea != null) { const n = String(c.sea), all = assets.list('sea'); e.sea = n === '' || all.includes(n) ? n : fail(`no sea asset "${n}" (seas: ${all.join(', ') || 'none yet — save one in the water lab'})`, 'unknown-choice', 'sea'); }
      if (c.land != null) { const n = String(c.land), all = assets.list('land'); e.land = n === '' || all.includes(n) ? n : fail(`no land "${n}" (lands: ${all.join(', ') || 'none yet — save one in the land lab'}; "" — the plain ground)`, 'unknown-choice', 'land'); }
      if (c.vegetation != null) { const n = String(c.vegetation), all = assets.list('vegetation'); e.vegetation = n === '' || all.includes(n) ? n : fail(`no vegetation "${n}" (saved: ${all.join(', ') || 'none yet — save one in the plants lab, Landscape'}; "" — none)`, 'unknown-choice', 'vegetation'); }
      if (c.rocks != null) { const n = String(c.rocks), all = assets.list('rocks'); e.rocks = n === '' || all.includes(n) ? n : fail(`no rocks "${n}" (saved: ${all.join(', ') || 'none yet — save one in the rocks lab, Field'}; "" — none)`, 'unknown-choice', 'rocks'); }
      if (c.ui != null) { const n = String(c.ui), all = assets.list('ui'); e.ui = n === '' || all.includes(n) ? n : fail(`no game UI "${n}" (UIs: ${all.join(', ') || 'none yet — save one in the game UI lab'}; "" — none)`, 'unknown-choice', 'ui'); }
      if (c.sky != null) {
        const n = String(c.sky), all = assets.list('sky'), ready = (assets.skyPresets || []).map((id) => 'preset:' + id);
        e.sky = n === '' || n === 'day' || all.includes(n) || ready.includes(n) || (n.startsWith('preset:') && !ready.length) ? n
          : fail(`no sky "${n}" ("day", ready: ${ready.join(', ') || 'preset:deep, preset:quiet, preset:crimson, preset:emerald, preset:core, preset:black'}; saved: ${all.join(', ') || 'none yet — save one in the celestial bodies lab'})`, 'unknown-choice', 'sky');
      }
      for (const f of ['music', 'musicAction']) if (c[f] != null) {   // muzyka (js/scene/music.js): nastrój, piosenka albo zasób „music”
        const n = String(c[f]), all = hooks.musicNames ? hooks.musicNames() : null;
        e[f] = n === '' || !all || all.includes(n) ? n : fail(`${f}: one of ${all.join(', ')}; "" — none`, 'unknown-choice', f);
      }
      if (!Object.keys(e).length) fail('nothing to change (surface, light, look, land, sea, sky, ui, music, musicAction)', 'missing');
      store.setEnv(e); return { env: clone(store.scene.env) };
    },
    assets: (c) => {
      const kinds = c.kind ? [c.kind] : assets.kinds;
      kinds.forEach((k) => { if (!assets.kinds.includes(k)) fail(`unknown asset kind "${k}" (kinds: ${assets.kinds.join(', ')})`, 'unknown-choice', 'kind'); });
      return { assets: Object.fromEntries(kinds.map((k) => [k, assets.list(k)])), readySkies: (assets.skyPresets || []).map((id) => 'preset:' + id) };
    },
    select: (c) => { const o = c.id == null && c.name == null ? null : target(c); store.select(o ? o.id : null); return { selected: o ? o.id : null }; },
    camera: (c) => {
      if (!hooks.camera) fail('the camera is not available here', 'not-available');
      const want = {};
      if (c.pos != null) want.pos = vec3(c.pos, 'pos');
      if (c.target != null) want.target = place(c.target, 'target');
      if (c.fov != null) { want.fov = num(c.fov, 'fov'); if (!(want.fov >= 10 && want.fov <= 120)) fail('fov: 10…120 (degrees)', 'out-of-range', 'fov'); }
      return { camera: hooks.camera(want) };
    },
    new: (c) => {
      if (c.uid != null && !/^[a-z0-9]{1,16}$/.test(String(c.uid))) fail('uid: 1–16 letters a-z and digits', 'bad-type', 'uid');
      store.reset(String(c.name || 'New scene'), c.uid != null ? String(c.uid) : undefined); return { scene: store.scene.name, uid: store.scene.uid };
    },
    load: (c) => { const s = normalize(c.scene); build(() => store.load(s)); st.loaded.push(clone(store.scene)); return { objects: s.objects.length }; },
    play: () => { if (!hooks.play) fail('play is not available here', 'not-available'); hooks.play(); return { playing: !!(hooks.playing && hooks.playing()) }; },
    stop: () => { if (hooks.stop) hooks.stop(); return { playing: false }; },
    act: (c) => {
      if (!hooks.act || !(hooks.playing && hooks.playing())) fail('not playing: {"cmd":"play"} first', 'not-playing');
      const o = target(c); if (c.action == null) fail('action: one of {"cmd":"actions"}', 'missing', 'action');
      const r = hooks.act(o, String(c.action), c.on); if (!r.ok) fail(r.error, 'action-failed', 'action'); return { object: o.id, ...r };
    },
    actions: (c) => {
      if (!hooks.actionsOf || !(hooks.playing && hooks.playing())) fail('not playing: {"cmd":"play"} first', 'not-playing');
      const o = target(c); return { object: o.id, actions: hooks.actionsOf(o) };
    },
    ui: (c) => {
      const u = hooks.gameUI && hooks.gameUI(); if (!u) fail('no game UI: set env.ui (a UI saved in the game UI lab) and {"cmd":"play"}', 'not-available', 'env.ui');
      const acts = ['say', 'log', 'banner', 'show', 'hide', 'open', 'close'].filter((k) => c[k] != null && c[k] !== false);
      if (acts.length > 1) fail(`one action per command (given: ${acts.join(', ')}) — use a list of commands`, 'conflict', acts[1]);
      if (c.say) { u.say(c.say); return { said: true }; }
      if (c.log != null) { u.log(String(c.log), c.kind); return { logged: true }; }
      if (c.banner != null) { u.banner(String(c.banner), c.sub || ''); return { banner: true }; }
      if (c.show != null) { if (!u.show(String(c.show))) fail(`no screen "${c.show}" (screens: ${Object.keys(u.def.screens).join(', ')})`, 'unknown-choice', 'show'); return { screen: c.show }; }
      if (c.hide) { u.hide(); return { screen: null }; }
      if (c.open != null) { if (!u.open(String(c.open))) fail(`no window "${c.open}"`, 'unknown-choice', 'open'); return { window: c.open }; }
      if (c.close != null) { const wins = (u.def.windows || []).map((w) => w.id); if (!wins.includes(String(c.close))) fail(`no window "${c.close}" (windows: ${wins.join(', ') || 'none'})`, 'unknown-choice', 'close'); u.close(String(c.close)); return { closed: c.close }; }
      return fail('one of: say, log, banner, show, hide, open, close', 'missing');
    },
    effect: (c) => {
      if (!hooks.effect) fail('effects are not available here', 'not-available');
      const n = String(c.effect || ''), kinds = hooks.effectKinds || [], saved = assets.list('effect');
      const e = saved.includes(n) ? { asset: n } : kinds.includes(n) ? { kind: n } : fail(`effect: one of ${kinds.join(', ')}${saved.length ? ' or a saved effect: ' + saved.join(', ') : ''}`, 'unknown-choice', 'effect');
      // punkt: [x, y, z] m albo obiekt (id albo nazwa) — jego położenie teraz (w grze: tam, gdzie go niesie zachowanie)
      const pt = place;
      // pola wymagane przez rodzaj (FX_KINDS.needs, bez „?”) — brak to błąd, nie efekt w początku układu
      const needs = String((hooks.effectNeeds && hooks.effectNeeds(n)) || '').split(',').map((s) => s.trim()).filter((s) => s && !s.endsWith('?'));
      for (const f of needs) if (c[f] == null) fail(`effect ${n} needs: ${needs.join(', ')} (missing ${f})`, 'missing', f);
      for (const f of ['from', 'to', 'at', 'dir']) if (c[f] != null) e[f] = f === 'dir' ? vec3(c[f], f) : pt(c[f], f);
      for (const f of ['radius', 'n', 'size', 'frames']) if (c[f] != null) e[f] = num(c[f], f);   // wybuch, iskry, znak, czas
      if (c.path != null) { if (!Array.isArray(c.path) || c.path.length < 2) fail('path: at least two points', 'bad-type', 'path'); e.path = c.path.map((p, i) => pt(p, 'path[' + i + ']')); }
      hooks.effect(e); return { effect: n, ...e };
    },
    sound: (c) => {
      if (!hooks.sound) fail('sound is not available here', 'not-available');
      if (c.at == null) fail('at: [x, y, z] m or an object id | name', 'missing', 'at');
      const n = String(c.sound || ''), at = place(c.at, 'at');
      try { hooks.sound(n, at); } catch (e) { fail(`${e.message} (ready: ${(hooks.soundNames ? hooks.soundNames() : []).join(', ')})`, 'unknown-choice', 'sound'); }
      return { sound: n, at };
    },
    music: (c) => {
      if (!hooks.music || !(hooks.playing && hooks.playing())) fail('during play only: {"cmd":"play"} first', 'not-playing');
      if (c.action) { if (hooks.music.action() === false) fail('the scene has no action music: set env.musicAction', 'not-available', 'action'); return { music: 'action' }; }
      if (c.play == null) fail('play (a music name, "" — silence) or action: true', 'missing', 'play');
      try { hooks.music.play(String(c.play)); } catch (e) { fail(`${e.message} (${(hooks.musicNames ? hooks.musicNames() : []).join(', ')})`, 'unknown-choice', 'play'); }
      return { music: String(c.play) };
    },
    check: (c) => {
      if (!hooks.check) fail('the scene doctor is not available here', 'not-available');
      const b = c.budget;
      if (b != null) {   // budżet: { tris, draws } — liczby ≥ 0; inne pola i typy to błąd (zły próg ukryłby przekroczenie)
        if (typeof b !== 'object' || Array.isArray(b)) fail('budget: { tris, draws } numbers', 'bad-type', 'budget');
        for (const k of Object.keys(b)) {
          if (k !== 'tris' && k !== 'draws') fail(`budget: only tris and draws (not "${k}")`, 'bad-type', 'budget.' + k);
          if (!(num(b[k], 'budget.' + k) >= 0)) fail(`budget.${k} must be ≥ 0`, 'out-of-range', 'budget.' + k);
        }
      }
      return hooks.check({ budget: b });
    },
    // reguły gry (js/scene/rules.js): odczyt, całość, części; jedna reguła; sygnały obiektu; stan gry w grze
    rules: (c) => {
      const keys = ['set', 'vars', 'hud', 'end', 'list'].filter((k) => c[k] !== undefined);
      if (!keys.length) return { rules: clone(store.scene.rules || null), kinds: { when: TRIGGERS, if: CONDITIONS, then: EFFECTS, cmd: PLAY_CMDS } };
      if (hooks.playing && hooks.playing()) fail('the scene is playing: {"cmd":"stop"} first', 'scene-playing');
      const cur = store.scene.rules || { vars: {}, hud: [], end: 'stop', list: [] };
      if (c.set != null && (typeof c.set !== 'object' || Array.isArray(c.set))) fail('set: { vars, hud, end, list } or null — no rules', 'bad-type', 'set');
      const next = c.set !== undefined ? c.set : { ...cur, ...Object.fromEntries(keys.map((k) => [k, c[k]])) };
      const r = next == null ? null : normalizeRules(next);
      if (next != null && c.set !== undefined && !r && (next.list || []).length) fail('no valid rule in set.list (see {"cmd":"help"} — rules)', 'invalid', 'set');
      if (r && (c.set !== undefined || c.list !== undefined)) readable(r.list, next.list);
      store.setRules(r); return { rules: clone(r) };
    },
    rule: (c) => {
      const cur = store.scene.rules || { vars: {}, hud: [], end: 'stop', list: [] }, list = clone(cur.list);
      const byName = (n) => { const i = list.findIndex((r) => r.name.toLowerCase() === String(n).toLowerCase()); if (i < 0) fail(`no rule "${n}" (rules: ${list.map((r) => r.name).join(', ') || 'none'})`, 'unknown-choice', 'name'); return i; };
      const ops = ['add', 'remove', 'set'].filter((k) => c[k] != null);
      if (ops.length > 1) fail(`one of: add, remove, set (given: ${ops.join(', ')}) — use a list of commands`, 'conflict', ops[1]);
      if (c.add) {
        if (typeof c.add !== 'object' || Array.isArray(c.add) || !c.add.then) fail('add: { name, when, then: [ … ] }', 'missing', 'add');
        if (list.length >= MAX_RULES) fail(`the scene has ${MAX_RULES} rules — no room for another`, 'out-of-range', 'add');
        list.push(clone(c.add));
      }
      else if (c.remove != null) list.splice(byName(c.remove), 1);
      else if (c.set != null) { const i = byName(c.set); const patch = {}; for (const k of ['when', 'if', 'then', 'once', 'off']) if (c[k] !== undefined) patch[k] = c[k]; const was = (list[i].bad || []).filter((x) => patch[x.split(' ')[0]] === undefined); list[i] = { ...list[i], ...patch, bad: was }; if (!was.length) delete list[i].bad; }
      else fail('one of: add, remove, set', 'missing');
      if (c.set != null && c.newName !== undefined) renameRule(list, list[byName(c.set)], c.newName);   // odwołania (enable, disable) idą za nazwą
      const r = normalizeRules({ ...cur, list }); if (r && c.remove == null) readable(r.list, list);
      store.setRules(r);
      return { rules: r ? r.list.map((x) => x.name) : [], ...(c.add && r ? { rule: clone(r.list[r.list.length - 1]) } : {}) };
    },
    signals: (c) => {
      const o = target(c), names = hooks.signalsOf ? hooks.signalsOf(o) : null;
      if (names == null) fail(`${o.name} has no behaviour (no signals)`, 'not-fitting');
      const now = hooks.playing && hooks.playing() && hooks.signalStates ? hooks.signalStates(o) : null;
      return { object: o.id, signals: names, ...(now ? { now } : {}) };
    },
    vars: () => {
      if (!(hooks.playing && hooks.playing())) fail('not playing: {"cmd":"play"} first', 'not-playing');
      const s = hooks.rulesState ? hooks.rulesState() : null; if (!s) fail('the scene has no game rules ({"cmd":"rules"})', 'not-available');
      return s;
    },
    events: (c) => ({ events: hooks.events ? hooks.events(c.n > 0 ? Math.min(200, +c.n) : 20) : [] }),
    // zapis gry (js/scene/save.js): ustawienia sceny; zapis, wczytanie i lista slotów w grze
    saveSettings: (c) => {
      const keys = ['slots', 'auto', 'every', 'keys'].filter((k) => c[k] !== undefined);
      if (c.set === null) { store.setSave(null); return { save: saveSettingsOf(store.scene), defaults: true }; }
      if (!keys.length) return { save: clone(saveSettingsOf(store.scene)), auto: AUTO_KINDS };
      const v = normalizeSaveSettings({ ...saveSettingsOf(store.scene), ...Object.fromEntries(keys.map((k) => [k, c[k]])) });
      store.setSave(v); return { save: clone(v) };
    },
    save: (c) => {
      if (!hooks.save || !(hooks.playing && hooks.playing())) fail('during play only: {"cmd":"play"} first', 'not-playing');
      return hooks.save(c.slot != null ? String(c.slot) : 'quick', c.label != null ? String(c.label) : '', !!c.data);
    },
    restore: (c) => {
      if (!hooks.restore || !(hooks.playing && hooks.playing())) fail('during play only: {"cmd":"play"} first', 'not-playing');
      if (c.slot == null && !c.data) fail('slot or data (a save)', 'missing', 'slot');
      return hooks.restore(c.data || String(c.slot));
    },
    saves: () => { if (!hooks.saves) fail('saves are not available here', 'not-available'); return { saves: hooks.saves() }; },
  };

  return { run1, summary };
}
