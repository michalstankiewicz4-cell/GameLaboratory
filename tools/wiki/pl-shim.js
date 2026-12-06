// Słowniki stron laboratoriów (ui/i18n/pl/) zbierane w jeden do tłumaczenia nazw w wiki (tools/wiki/collect.js)
window.__PL = {};
window.LabPL = { add(d) { Object.assign(window.__PL, d); }, tr: (s) => window.__PL[s] || s };
