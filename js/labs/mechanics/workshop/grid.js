// Warsztat — siatka stołu i osie

import * as THREE from '../../../../vendor/three/three.module.js';

const TAU = Math.PI * 2, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), KEY = 'gameLab.mechanics.workshop', GRID = 0.01;
const snap = (v) => Math.round(v / GRID) * GRID;

export { KEY, TAU, X, Y, snap };
