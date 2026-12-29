// Cień rzucany na otoczenie — cecha obiektu, nie materiału; tu dla wygody razem z resztą.
export default { id: 'castShadow', group: 'shadow', label: 'Casts a shadow', note: 'A property of the object, kept here for convenience.', on: true, fields: {}, object(mesh, v) { mesh.castShadow = v.on; } };
