// Wątek StackKit: mapy z opisu (bake.js). Wiadomość: { def, res }.
import { bakeNow } from './bake.js';

self.onmessage = (e) => { const m = bakeNow(e.data.def, e.data.res); self.postMessage(m, [m.color.buffer, m.normal.buffer, m.orm.buffer]); };
