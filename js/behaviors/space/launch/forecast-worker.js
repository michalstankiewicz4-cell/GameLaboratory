// Wątek prognozy dużych rakiet: { id, kind, D } → cały lot policzony z góry (js/behaviors/space/launch/flight.js).
import { forecast } from './forecast.js';
onmessage = (m) => { const { id, kind, D } = m.data; postMessage({ id, ...forecast({ kind, D }) }); };
