import { describe, expect, it } from 'vitest'
import { SPECIES, avatarFromSpecies, speciesArt } from './avatars.js'
import {
  CELL_COUNT,
  CODE_ALPHABET,
  codeToHex,
  PALETTE,
  PALETTE_GROUPS,
  cellsToRects,
  decodeCells,
  encodeCells,
  hexToCode,
  isValidAvatar,
  nearestCode,
} from './pixels.js'

// Every hair/skin value in the players table as of the migration. Kept here so
// a palette edit that would make an existing human avatar convert inexactly
// fails the suite instead of silently recolouring somebody.
const LIVE_PLAYER_COLORS = [
  '#3a2a1d', '#e8c84a', '#181818', '#8a3a1d', '#c8c8c8', '#5a3a8a', '#6a4a2a',
  '#e0a878', '#f0c8a0', '#c88a5a',
]

describe('palette', () => {
  it('has no duplicate colours', () => {
    expect(new Set(PALETTE).size).toBe(PALETTE.length)
  })

  it('fits inside the code alphabet', () => {
    expect(PALETTE.length).toBeLessThanOrEqual(CODE_ALPHABET.length)
  })

  // Stored strings are palette positions, so this order is a data format.
  // Changing it means remapping every stored avatar in a migration.
  it('keeps the exact 62-colour order the stored avatars use', () => {
    const listed = `0 #140a20 1 #181818 2 #4a4a4a 3 #8a8a8a 4 #c8c8c8 5 #f4f4f4 6 #ffffff
      7 #4a5568 8 #6b7a90 9 #8d9cb0 a #e6ecf5 b #3a2a1d c #5a3418 d #6a4a2a e #8a3a1d
      f #8a5a34 g #a05a3c h #a06a34 i #c88a5a j #e0a878 k #e0b88a l #f0c8a0 m #ffe9cf
      n #7a0a2e o #d6142f p #ff4d4d q #ff9a8f r #b8400a s #ff5c1f t #ff8a2a u #ffb03a
      v #9c7a10 w #e8c84a x #ffd23a y #fff27a z #075c3a A #11a64b B #3ee04a C #7fd44f
      D #c6f22a E #0b4a52 F #0f7f74 G #34f0c0 H #4fb8d8 I #00e5ff J #7fd4e8 K #0c1259
      L #1c2db3 M #2d5bff N #1e9bff O #9cc8ff P #45108f Q #5a3a8a R #9333ff S #8a5ad8
      T #b18ad1 U #d53dff V #b3127c W #ff3dd0 X #ff4d8d Y #ff2a6d Z #ff8ccf`.trim().split(/\s+/)
    for (let i = 0; i < listed.length; i += 2) {
      expect(codeToHex(listed[i]), listed[i]).toBe(listed[i + 1])
    }
    expect(PALETTE).toHaveLength(62)
  })

  // The 16x16 migration rewrote stored codes with translate(): each old code
  // went to the nearest colour in the new palette. Lock that mapping here.
  it('matches the colour mapping the 16x16 migration applied', () => {
    const OLD = [
      '#140a20', '#181818', '#4a4a4a', '#8a8a8a', '#c8c8c8', '#f4f4f4', '#ffffff',
      '#ffe0bd', '#f0c8a0', '#e0a878', '#c88a5a', '#8d5524', '#5a3418',
      '#3a2a1d', '#6a4a2a', '#8a3a1d', '#8a5a34', '#8a5a2a', '#a06a34',
      '#6b4520', '#e0b88a', '#a05a3c', '#e8c84a', '#5a3a8a',
      '#4a5568', '#6b7a90', '#8d9cb0', '#e6ecf5',
      '#ff8a2a', '#ffb03a', '#ffd23a', '#ff4d8d', '#7fd4e8', '#4fb8d8',
      '#0f7f74', '#b18ad1', '#8a5ad8', '#ffe9cf', '#7fd44f', '#ff4d4d',
    ]
    const to = '0123456mljifcbdeffhdkgwQ789atuxXJHFTSmCp'
    OLD.forEach((hex, i) => expect(nearestCode(hex), hex).toBe(to[i]))
  })

  it('covers every group range without gaps or overlap', () => {
    const covered = PALETTE_GROUPS.flatMap((g) =>
      Array.from({ length: g.to - g.from + 1 }, (_, i) => g.from + i))
    expect(covered).toEqual(PALETTE.map((_, i) => i))
  })
})

describe('isValidAvatar', () => {
  it('accepts a full-length string of valid codes', () => {
    expect(isValidAvatar('.'.repeat(CELL_COUNT))).toBe(true)
    expect(isValidAvatar('0'.repeat(CELL_COUNT))).toBe(true)
  })

  it('rejects wrong length', () => {
    expect(isValidAvatar('0'.repeat(CELL_COUNT - 1))).toBe(false)
    expect(isValidAvatar('0'.repeat(CELL_COUNT + 1))).toBe(false)
  })

  it('rejects characters outside the alphabet', () => {
    expect(isValidAvatar('!'.repeat(CELL_COUNT))).toBe(false)
    expect(isValidAvatar('#'.repeat(CELL_COUNT))).toBe(false)
  })

  it('rejects non-strings', () => {
    expect(isValidAvatar(null)).toBe(false)
    expect(isValidAvatar(undefined)).toBe(false)
    expect(isValidAvatar(48)).toBe(false)
  })
})

describe('encode / decode', () => {
  it('round-trips an arbitrary grid', () => {
    const cells = decodeCells('.'.repeat(CELL_COUNT))
    cells[0][0] = PALETTE[3]
    cells[5][7] = PALETTE[31]
    cells[2][4] = PALETTE[0]
    expect(decodeCells(encodeCells(cells))).toEqual(cells)
  })

  it('preserves transparency rather than filling it in', () => {
    const decoded = decodeCells('.'.repeat(CELL_COUNT))
    expect(decoded.flat().every((c) => c === null)).toBe(true)
  })

  it('produces exactly one character per cell', () => {
    expect(encodeCells(decodeCells('.'.repeat(CELL_COUNT))).length).toBe(CELL_COUNT)
  })

  it('decodes an invalid string to a blank grid instead of throwing', () => {
    expect(decodeCells('nope').flat().every((c) => c === null)).toBe(true)
  })
})

describe('cellsToRects', () => {
  it('merges cells back into pixel-identical rectangles', () => {
    for (const s of SPECIES) {
      const cells = rectsToCellsLocal(speciesArt(s.key, { hair: "#3a2a1d", skin: "#e0a878" }))
      expect(rectsToCellsLocal(cellsToRects(cells))).toEqual(cells)
    }
  })

  it('emits non-overlapping rectangles', () => {
    const cells = rectsToCellsLocal(speciesArt('bear', {}))
    const seen = new Set()
    for (const r of cellsToRects(cells)) {
      for (let y = r.y; y < r.y + r.h; y++) {
        for (let x = r.x; x < r.x + r.w; x++) {
          expect(seen.has(`${x},${y}`)).toBe(false)
          seen.add(`${x},${y}`)
        }
      }
    }
  })
})

describe('nearestCode', () => {
  it('returns the exact code when the colour is in the palette', () => {
    expect(nearestCode('#ff4d8d')).toBe(hexToCode('#ff4d8d'))
  })

  it('falls back to the closest palette entry for an unknown colour', () => {
    expect(nearestCode('#fe4d8e')).toBe(hexToCode('#ff4d8d'))
    expect(nearestCode('#000000')).toBe(hexToCode('#140a20'))
  })

  it('handles shorthand hex and garbage without throwing', () => {
    expect(nearestCode('#fff')).toBe(hexToCode('#ffffff'))
    expect(nearestCode('not-a-colour')).toBe(CODE_ALPHABET[0])
  })
})

describe('16x16 grid', () => {
  it('stores 256 cells: the whole 16x16 square is the drawing', () => {
    expect(CELL_COUNT).toBe(256)
  })
})

describe('premade characters', () => {
  const player = { hair: '#3a2a1d', skin: '#e0a878', accent: '#ffb03a' }

  it('uses only exact palette colours, so nothing drifts when saved', () => {
    for (const s of SPECIES) {
      for (const rect of speciesArt(s.key, player)) {
        expect(hexToCode(rect.fill), `${s.key} uses ${rect.fill}`).not.toBeNull()
      }
    }
  })

  it('has an exact palette entry for every live player hair/skin colour', () => {
    for (const hex of LIVE_PLAYER_COLORS) {
      expect(hexToCode(hex), `${hex} missing from palette`).not.toBeNull()
    }
  })

  it('round-trips every character through the stored format unchanged', () => {
    for (const s of SPECIES) {
      expect(rectsToCellsLocal(speciesArt(s.key, player)), s.key).toEqual(decodeCells(avatarFromSpecies(s.key, player)))
    }
  })

  it('gives every character a distinct, valid avatar string', () => {
    const all = SPECIES.map((s) => avatarFromSpecies(s.key, player))
    all.forEach((a) => expect(isValidAvatar(a)).toBe(true))
    expect(new Set(all).size).toBe(SPECIES.length)
  })
})

function rectsToCellsLocal(rects) {
  const cells = decodeCells('')
  for (const r of rects) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) cells[y][x] = r.fill
  return cells
}
