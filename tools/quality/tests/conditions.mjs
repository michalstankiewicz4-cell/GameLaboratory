// Próby stanu środowiska (js/envs/conditions.js, docs/scene/conditions.md): liczby zgodne ze źródłami, skutki pogody,
// zapis gry, przyczepność kół. Scena bez stanu środowiska ma działać jak przedtem.
export default async function tests(env) {
  const { imp } = env, C = await imp('js/envs/conditions.js'), { WEATHER } = await imp('js/envs/sky/skykit.js');
  const go = (o, list) => { const c = C.createConditions({ on: true, ...o }, { hour: 12 }); for (const [w, s] of list) c.step(s, WEATHER[w]); return c; };
  return [
    { id: 'SR-01', name: 'temperatura zgodna z normami IMGW-PIB 1991–2020 (styczeń −1,2, marzec 3,2, czerwiec 16,8, rok 8,7 °C) i chłodniej w górach', run(t) {
      const mean = (a, b) => { let s = 0, n = 0; for (let d = a; d <= b; d++) for (let h = 0; h < 24; h++) { s += C.airTemp(d, h); n++; } return s / n; };
      for (const [n, a, b, v] of [['styczeń', 1, 31, -1.2], ['marzec', 60, 90, 3.2], ['czerwiec', 152, 181, 16.8], ['rok', 1, 365, 8.7]]) { const m = mean(a, b); t.ok(Math.abs(m - v) < 0.4, `${n}: ${m.toFixed(1)} °C, norma ${v}`); }
      t.ok(Math.abs(C.airTemp(196, 12, 0, 0) - C.airTemp(196, 12, 0, 1000) - 6.5) < 1e-9, '1000 m wyżej: o 6,5 °C mniej');
    } },
    { id: 'SR-02', name: 'pogoda zmienia grunt: deszcz moczy, słońce suszy, mróz daje śnieg, ciepło go topi, w górach leży dłużej', run(t) {
      const wet = go({ wet: 0.1 }, [['rain', 60]]).now.wet, dry = go({ wet: 0.1 }, [['rain', 60], ['clear', 600]]).now.wet; t.ok(wet > 0.9 && dry < 0.5, `po ulewie ${wet.toFixed(2)}, po 10 min słońca ${dry.toFixed(2)}`);
      const w = go({ day: 15, dT: -5 }, [['rain', 60]]), n = w.now; t.ok(n.snow > 10 && n.snowing > 0 && n.rain === 0, `mróz ${n.temp.toFixed(1)} °C: ${n.snow.toFixed(0)} cm śniegu`);
      const m = go({ day: 80, snow: 20 }, [['fair', 900]]); t.ok(m.now.snow === 0 && m.at(1500).snow > 5, `marzec: w dolinie ${m.now.snow.toFixed(1)} cm, na 1500 m ${m.at(1500).snow.toFixed(1)} cm`);
      const a = go({ pace: 0, snow: 7, wet: 0.4 }, [['storm', 1000]]).now; t.ok(Math.abs(a.snow - 7) < 1e-9 && a.wet === 0.4, 'tempo 0 — stan stoi');
    } },
    { id: 'SR-03', name: 'złe ustawienia, pogoda i zapis nie psują stanu, a zapis go odtwarza', run(t) {
      for (const bad of [null, [], 'x', { day: NaN, dT: Infinity, wet: '1', snow: -5, pace: 1e9, on: 'yes' }, { __proto__: { snow: 50 } }]) { const c = C.createConditions(bad, { hour: NaN }); c.step(NaN, { rain: NaN, wind: 'x' }); c.step(1e12, WEATHER.storm); const n = c.now, g = c.at(NaN); t.ok([n.temp, n.wet, n.snow, n.humidity, g.temp, c.grip(1e9)].every(Number.isFinite) && n.wet >= 0 && n.wet <= 1 && c.opts.on === false, JSON.stringify(bad)); }
      const a = go({ day: 30, snow: 12 }, [['rain', 40], ['fair', 30]]), b = C.createConditions({ on: true, day: 30 }, { hour: 12 }), s = JSON.parse(JSON.stringify(a.save())); t.ok(b.load(s), 'wczytany'); b.weather(WEATHER.fair);
      t.ok(Math.abs(a.now.snow - b.now.snow) < 0.02 && Math.abs(a.now.wet - b.now.wet) < 0.001, `śnieg ${a.now.snow.toFixed(2)} i ${b.now.snow.toFixed(2)} cm`);
      for (const bad of [null, {}, { bands: [] }, { bands: s.bands.map(() => [2, 0, 100]) }, { bands: s.bands.map(() => [0.5, null, 100]) }]) t.ok(b.load(bad) === false, 'zły zapis odrzucony: ' + JSON.stringify(bad));
    } },
    { id: 'SR-04', name: 'koła: na śniegu dłuższa droga hamowania, bez stanu środowiska jazda co do liczby ta sama, gąsienice bez zmian', async run(t) {
      const { createDrive } = await imp('js/behaviors/land/drive.js'), car = { mass: 1400, power: 90000, maxSpeed: 45, turnRadius: 5.5, wheelbase: 2.6, length: 4.4, width: 1.8, height: 1.5 };
      const stop = (def, grip) => { const d = createDrive(def), g = { height: () => 0, water: () => null, ...(grip ? { grip: () => grip } : {}) }; d.state.u = 14; for (let i = 0; i < 3000 && d.state.u > 0.01; i++) d.step(1 / 60, { brake: 1 }, g); return d.state.z; };
      const dry = stop(car), snow = stop(car, C.gripOf({ snow: 10 })), wet = stop(car, C.gripOf({ wet: 1 }));
      t.ok(dry === stop(car, 1), 'mnożnik 1 to to samo co jego brak'); t.ok(wet > dry * 1.15 && wet < dry * 1.3 && snow > dry * 2.8 && snow < dry * 3.8, `z 50 km/h: sucho ${dry.toFixed(1)} m, mokro ${wet.toFixed(1)} m, śnieg ${snow.toFixed(1)} m`);
      const tank = { ...car, mass: 20000, turnRadius: 0 }; t.ok(stop(tank) === stop(tank, 0.3), 'gąsienice');
    } },
    { id: 'SR-05', name: 'pogoda sceny: stan rusza z grą, wraca na starcie, jest w zapisie, a stary zapis się wczytuje', async run(t) {
      const { createSceneWeather } = await imp('js/scene/weather.js'), K = C.createConditions({ on: true, day: 15, dT: -5 }), W = createSceneWeather(() => {}, { get: () => ({ weather: 'rain' }), conditions: () => K });
      K.weather(WEATHER.rain); W.start({ light: 'x' }); for (let i = 0; i < 60; i++) W.frame(1); const snow = K.now.snow, s = JSON.parse(JSON.stringify(W.save())); t.ok(snow > 10 && s.conditions, `po minucie ${snow.toFixed(0)} cm`);
      W.stop(); t.ok(K.now.snow === 0, 'po zatrzymaniu od początku'); W.start({ light: 'x' }); W.restore(s); t.ok(Math.abs(K.now.snow - snow) < 0.05, `z zapisu ${K.now.snow.toFixed(1)} cm`);
      const N = createSceneWeather(() => {}, { get: () => null }); N.start({}); N.frame(1); N.restore({ elapsed: 5 }); t.ok(N.conditions === null && !('conditions' in N.save()), 'scena bez stanu środowiska');
    } },
  ];
}
