import { artFromRows, cellsToRects, decodeCells } from './pixels.js'

export const ACCENT_PALETTE = [
  '#ffb03a', '#ff4d8d', '#7fd4e8', '#0f7f74',
  '#b18ad1', '#ffe9cf', '#ffd23a', '#8a5ad8',
]

export const SPECIES = [
  { key: 'human', label: 'Human' },
  { key: 'bear', label: 'Bear' },
  { key: 'penguin', label: 'Penguin' },
  { key: 'bird', label: 'Bird' },
  { key: 'panda', label: 'Panda' },
  { key: 'wolf', label: 'Wolf' },
]

const SPECIES_KEYS = new Set(SPECIES.map((s) => s.key))

export function isValidSpecies(key) {
  return SPECIES_KEYS.has(key)
}

export function isValidAccent(hex) {
  return ACCENT_PALETTE.includes(hex)
}

const DARK = '#140a20'

// The premade characters, drawn on the 10x10 avatar grid. Each row is one line
// of pixels; the key under each drawing maps its letters to palette colours,
// '.' is transparent. The bottom two rows are shoulders in the player's own
// accent colour (A), added in speciesString().
const FIXED_ART = {
  bear: {
    rows: [
      'BB......BB',
      'BBFFFFFFBB',
      '.FFFFFFFF.',
      '.FKFFFFKF.',
      '.FFMMMMFF.',
      '.FMMBBMMF.',
      '.FFMMMMFF.',
      '..FFFFFF..',
    ],
    key: { B: '#5a3418', F: '#8a5a34', M: '#e0b88a', K: DARK },
  },
  penguin: {
    rows: [
      '..DDDDDD..',
      '.DDDDDDDD.',
      'DDWWWWWWDD',
      'DWKWWWWKWD',
      'DWWWOOWWWD',
      'DWWWWWWWWD',
      '.DWWWWWWD.',
      '..DDDDDD..',
    ],
    key: { D: '#181818', W: '#f4f4f4', O: '#ff8a2a', K: DARK },
  },
  bird: {
    rows: [
      '...BB.....',
      '..LLLLL...',
      '.LLLLLLL..',
      'LLKLLLLLL.',
      'LLLLLLLOOO',
      'LLLLLLLOO.',
      '.BLLLLLL..',
      '..BBBBB...',
    ],
    key: { L: '#7fd4e8', B: '#4fb8d8', O: '#ff8a2a', K: DARK },
  },
  panda: {
    rows: [
      'DD......DD',
      'DDWWWWWWDD',
      '.WWWWWWWW.',
      '.WDDWWDDW.',
      '.WDKWWKDW.',
      '.WWWDDWWW.',
      '.WWWWWWWW.',
      '..WWWWWW..',
    ],
    key: { D: '#181818', W: '#f4f4f4', K: DARK },
  },
  wolf: {
    rows: [
      '.G......G.',
      '.GG....GG.',
      '.PPPPPPPP.',
      '.QKQQQQKQ.',
      '.QQQQQQQQ.',
      '.QQMMMMQQ.',
      '..QMKKMQ..',
      '...MMMM...',
    ],
    key: { G: '#4a5568', P: '#6b7a90', Q: '#8d9cb0', M: '#e6ecf5', K: DARK },
  },
}

// Humans take the player's own hair and skin colours.
const HUMAN_ROWS = [
  '.HHHHHHHH.',
  'HHHHHHHHHH',
  'HHSSSSSSHH',
  'HSSSSSSSSH',
  '.SKSSSSKS.',
  '.SSSSSSSS.',
  '.SSSMMSSS.',
  '..SSSSSS..',
]

const SHOULDER_ROWS = ['.AAAAAAAA.', 'AAAAAAAAAA']

function speciesString(species, player) {
  const shirt = { A: player?.accent ?? ACCENT_PALETTE[0] }
  if (species === 'human' || !FIXED_ART[species]) {
    return artFromRows([...HUMAN_ROWS, ...SHOULDER_ROWS], {
      H: player?.hair ?? '#3a2a1d',
      S: player?.skin ?? '#e0a878',
      M: '#a05a3c',
      K: DARK,
      ...shirt,
    })
  }
  const { rows, key } = FIXED_ART[species]
  return artFromRows([...rows, ...SHOULDER_ROWS], { ...key, ...shirt })
}

export function speciesArt(species, player) {
  return cellsToRects(decodeCells(speciesString(species, player)))
}

// Seed a drawable avatar from one of the fixed characters, so the editor can
// offer them as starting points and the migration can backfill existing rows.
export function avatarFromSpecies(species, player) {
  return speciesString(species, player)
}
