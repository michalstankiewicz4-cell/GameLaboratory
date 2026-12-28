// Strona próbna dla samosprawdzeń trybów przeglądarki (wyciek, API): podana treść pod adresem SAMPLE na serwerze narzędzia,
// więc strona ma dostęp do prawdziwych plików (/vendor/three/…).
//   withSample(browser, html) → przeglądarka, której konteksty mają tę stronę
export const SAMPLE = '__sample.html';
export const withSample = (browser, html) => ({ newContext: async (o) => { const c = await browser.newContext(o); await c.route('**/' + SAMPLE, (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: html })); return c; } });
