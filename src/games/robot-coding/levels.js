// Robot Coding levels
// # wall · . floor · R robot · B battery · F flag. cap = how many blocks fit; par = the fewest you need.
export const LEVELS = [
  { name: 'Hello, Bolt!', cap: 6, par: 4, map: ['#######', '#R...F#', '#######'], hint: 'Press ➡️ four times, then Run!' },
  { name: 'Around the corner', cap: 8, par: 6, map: ['#####', '#R###', '#.###', '#.###', '#...F', '#####'] },
  { name: 'Battery!', cap: 10, par: 8, map: ['######', '#R..B#', '###.##', '###.##', '###.F#', '######'], hint: 'Grab the 🔋 battery before you reach the flag.' },
  { name: 'Zig zag', cap: 10, par: 7, map: ['#######', '#R.####', '##..###', '###..##', '####.F#', '#######'] },
  { name: 'The long way', cap: 14, par: 10, map: ['#######', '#R...B#', '####..#', '#F....#', '#######'] },
  { name: 'Two batteries', cap: 14, par: 10, map: ['#######', '#R..B.#', '#####.#', '#F..B.#', '#######'] },
  { name: 'Repeat it!', cap: 4, par: 4, map: ['###########', '#R.......F#', '###########'], hint: 'Only 4 blocks fit! Put 🔁4 in front of ➡️ to do it 4 times.' },
  { name: 'Big corner', cap: 6, par: 4, map: ['#########', '#R......#', '#######.#', '#######.#', '#######.#', '#######.#', '#######F#', '#########'] },
  { name: 'Battery road', cap: 8, par: 6, map: ['#########', '#R...B..#', '#######.#', '#F..B...#', '#########'] },
  { name: 'The spiral', cap: 16, par: 14, map: ['#########', '#R......#', '#######.#', '#B....#.#', '#.###.#.#', '#.#F..#.#', '#.#####.#', '#.......#', '#########'] },
]
