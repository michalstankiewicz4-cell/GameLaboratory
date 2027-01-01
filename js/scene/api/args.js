// API sceny — sprawdzanie argumentów poleceń

import { TRIGGERS, CONDITIONS, EFFECTS } from '../rules.js';

export function apiArgs({ prefabs, fail, store, behaviorsFor }) {
  const prefabOf = (id) => prefabs.find((p) => p.id === id) || fail(`unknown prefab "${id}" (see {"cmd":"prefabs"})`, 'unknown-prefab', 'prefab');
  // liczby tylko jako liczby JSON (bez zamiany null, "", true, "12" na liczbę — zły typ to błąd, nie inna zmiana sceny)
  const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
  const vec3 = (v, what) => (Array.isArray(v) && v.length === 3 && Array.from(v).every(isNum) ? v.slice() : fail(`${what} must be [x, y, z] numbers`, 'bad-type', what));
  // reguły podane w poleceniu: nieczytelne „when”, „if” albo „then” to błąd polecenia, a nie po cichu wyłączona reguła
  // (reguła już wcześniej tak oznaczona i wyłączona przechodzi — można poprawić inną)
  const readable = (list, given) => {
    const src = (Array.isArray(given) ? given : []).filter((r) => r && typeof r === 'object');
    list.forEach((r, k) => { if (r.bad && !(src[k] && src[k].off && src[k].bad)) fail(`rule "${r.name}": ${r.bad.join(', ')} — not a known trigger, condition or effect, or a wrong value (when: ${TRIGGERS.join(', ')}; if: ${CONDITIONS.join(', ')}; then: ${EFFECTS.join(', ')})`, 'invalid', r.bad[0].split(' ')[0]); });
  };
  const num = (v, what) => (isNum(v) ? v : fail(`${what} must be a number`, 'bad-type', what));
  function target(c) {
    const S = store.scene;
    if (c.id != null) return S.objects.find((o) => o.id === String(c.id)) || fail(`no object with id "${c.id}"`, 'unknown-object', 'id');
    if (c.name != null) {
      const n = String(c.name).toLowerCase(), all = S.objects.filter((o) => o.name.toLowerCase() === n);
      if (all.length > 1) fail(`${all.length} objects are named "${c.name}": use the id`, 'ambiguous-object', 'name');
      return all[0] || fail(`no object named "${c.name}"`, 'unknown-object', 'name');
    }
    return fail('give the object: "id" or "name"', 'missing', 'id');
  }
  function behavior(prefabId, b) {
    if (b == null) return undefined;
    const fit = behaviorsFor(prefabId);
    if (b !== '' && !fit.includes(b)) fail(`behaviour "${b}" does not fit ${prefabId} (fits: ${fit.join(', ') || 'none'}; "" — none)`, 'not-fitting', 'behavior');
    return String(b);
  }

  return { vec3, num, target, behavior, prefabOf, readable };
}
