/* bryły liczą się w osobnym wątku, żeby strona nie stawała */
import { budujDz } from './dziuplak.js';
import { budujGa } from './gasnik.js';
self.onmessage = (e) => { const b = e.data === 'dziuplak' ? budujDz() : budujGa(); self.postMessage(b); };
