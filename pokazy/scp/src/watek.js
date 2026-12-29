/* bryła liczy się w osobnym wątku, żeby strona nie stawała */
import { budujWs } from './wstydliwy.js';
self.onmessage = () => { self.postMessage(budujWs()); };
