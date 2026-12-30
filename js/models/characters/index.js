// Postacie prowadzących blogi w postaci filmu. Ta sama lista służy edytorowi stworów (postacie), studiu filmowemu
// (kto siedzi w fotelu), edytorowi sceny (rodzina „Postacie”) i doktorowi modeli: nowa postać = wpis w list.js (nazwa,
// głos) i jej funkcja w BUILD. Każda daje ten sam zestaw: { group, parts, pose, animate, explode, show, eye, info,
// dispose } — opis docs/models/characters.md.
import { CHARACTER_LIST, GESTURES } from './list.js';
import { buildRobot } from './robot-watchmaker.js';
import { buildStudioRobot } from './studio-robot.js';

const BUILD = { 'robot-watchmaker': buildRobot, 'studio-robot': buildStudioRobot };
export { GESTURES };
export const CHARACTERS = CHARACTER_LIST.filter((c) => Object.hasOwn(BUILD, c.id)).map((c) => ({ ...c, build: BUILD[c.id] }));
export const character = (id) => CHARACTERS.find((c) => c.id === id) || null;
