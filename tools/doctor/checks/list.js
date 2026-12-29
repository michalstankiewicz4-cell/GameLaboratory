// Model doctor — the list of checks: their order, severity and one line about each (docs/tools/doctor.md).
export const CHECKS = ['nan', 'inverted', 'facing', 'seethrough', 'arc', 'zfight', 'floating', 'dangling', 'waterline', 'poke', 'budget', 'pierce', 'clash', 'body', 'uvstretch', 'hidden', 'speck', 'sliver', 'uvsmear'];
export const SEVERITY = { nan: 'error', body: 'error', inverted: 'error', facing: 'error', seethrough: 'error', arc: 'warning', zfight: 'warning', floating: 'warning', dangling: 'warning', waterline: 'warning', poke: 'warning', budget: 'warning', pierce: 'warning', clash: 'warning', uvstretch: 'warning', hidden: 'info', speck: 'info', sliver: 'info', uvsmear: 'info' };
export const ABOUT = {
  nan: 'positions that are not numbers (broken maths)',
  inverted: 'closed shape built inside-out: its outside is culled',
  facing: 'open surface whose faces point inward: from outside you see through it',
  seethrough: 'a hole: looking at the model from outside you see the inside of a one-sided surface',
  arc: 'gun line of fire hits the own ship inside the training arc',
  zfight: 'faces of two pieces in one plane overlap and flicker',
  floating: 'piece touches nothing of the main body',
  dangling: 'slanted rod held at its upper end only: the lower end hangs in the air',
  waterline: 'piece above the hull reaches below the waterline',
  poke: 'fitting sticks out through the hull side',
  budget: 'over the per-ship budget of the game',
  pierce: 'a collider passes right through a thin one (things moving along it stop there)',
  clash: 'a piece of one model enters another model of the assembly',
  body: 'a physics body cannot be built from this piece',
  uvstretch: 'the texture converges (squeezed) or is pulled out (stretched, smeared) on part of the surface',
  uvsmear: 'the whole piece\'s texture stretched one way (UVs not in metres)',
  hidden: 'piece entirely inside another, drawn for nothing',
  speck: 'piece too small to ever be seen',
  sliver: 'needle triangles that shade badly',
};
