// Cień przyjmowany od innych rzeczy — cecha obiektu; zmiana przebudowuje program (Three.js), stąd wariant.
export default { id: 'receiveShadow', group: 'shadow', label: 'Receives shadows', note: 'Shadows of other things and its own fall on it.', on: true, fields: {}, object(mesh, v) { mesh.receiveShadow = v.on; } };
