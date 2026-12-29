/* bryły liczą się w osobnym wątku, żeby strona nie stawała */
import { budujDz } from './dziuplak.js';
import { budujGa } from './gasnik.js';
import { budujKr } from './krawcowa.js';
const BUD = { dziuplak: budujDz, gasnik: budujGa, krawcowa: budujKr };
self.onmessage = (e) => { self.postMessage(BUD[e.data]()); };
