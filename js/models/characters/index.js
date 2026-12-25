// Postacie prowadzących blogi w postaci filmu. Ta sama lista służy edytorowi stworów (postacie), studiu filmowemu
// (kto siedzi w fotelu), edytorowi sceny (rodzina „Postacie”) i doktorowi modeli: nowa postać = wpis tutaj.
// Każda daje ten sam zestaw: { group, parts, pose, animate, explode, show, eye, info, dispose } — opis w robot-watchmaker.js.
import { buildRobot, info as robot, GESTURES } from './robot-watchmaker.js';

export { GESTURES };
export const CHARACTERS = [{ id: robot.id, name: robot.name, namePl: robot.namePl, voice: { hz: 118, size: 0.96, tension: 1.05, breath: 0.12, melody: 1.1 }, build: buildRobot }];
export const character = (id) => CHARACTERS.find((c) => c.id === id) || null;
