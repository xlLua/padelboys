// Player-drawn avatars: a 16x16 grid of palette codes stored as one 256-char
// string on players.avatar (and saved_avatars.avatar), row by row, left to
// right. The whole square is the drawing.
//
// A cell is one character: '.' is transparent, anything else is a code from
// CODE_ALPHABET naming a PALETTE entry by position.
//
// THE PALETTE IS A DATA FORMAT. Every stored string names colours by position,
// so reordering or removing an entry silently repaints avatars that are already
// out there. All 62 codes are in use, so the palette is full: changing it means
// remapping stored strings in a migration, as the 16x16 migration did
// (20261202060000_avatars_16x16_palette.sql). pixels.test.js locks the order.

export const GRID_W = 16
export const GRID_H = 16
export const CELL_COUNT = GRID_W * GRID_H
export const TRANSPARENT = '.'

export const CODE_ALPHABET =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'

// Position i is drawn with code CODE_ALPHABET[i].
export const PALETTE = [
  // 0-6 ink and neutrals
  '#140a20', '#181818', '#4a4a4a', '#8a8a8a', '#c8c8c8', '#f4f4f4', '#ffffff',
  // 7-a cool greys
  '#4a5568', '#6b7a90', '#8d9cb0', '#e6ecf5',
  // b-m browns and skin
  '#3a2a1d', '#5a3418', '#6a4a2a', '#8a3a1d', '#8a5a34', '#a05a3c', '#a06a34',
  '#c88a5a', '#e0a878', '#e0b88a', '#f0c8a0', '#ffe9cf',
  // n-u reds and oranges
  '#7a0a2e', '#d6142f', '#ff4d4d', '#ff9a8f', '#b8400a', '#ff5c1f', '#ff8a2a', '#ffb03a',
  // v-y yellows
  '#9c7a10', '#e8c84a', '#ffd23a', '#fff27a',
  // z-D greens
  '#075c3a', '#11a64b', '#3ee04a', '#7fd44f', '#c6f22a',
  // E-J teals and cyans
  '#0b4a52', '#0f7f74', '#34f0c0', '#4fb8d8', '#00e5ff', '#7fd4e8',
  // K-O blues
  '#0c1259', '#1c2db3', '#2d5bff', '#1e9bff', '#9cc8ff',
  // P-U purples
  '#45108f', '#5a3a8a', '#9333ff', '#8a5ad8', '#b18ad1', '#d53dff',
  // V-Z pinks
  '#b3127c', '#ff3dd0', '#ff4d8d', '#ff2a6d', '#ff8ccf',
]

// Only for laying the swatches out in the editor; changing these is safe.
export const PALETTE_GROUPS = [
  { label: 'INK', from: 0, to: 6 },
  { label: 'GREY', from: 7, to: 10 },
  { label: 'SKIN', from: 11, to: 22 },
  { label: 'RED', from: 23, to: 30 },
  { label: 'YELLOW', from: 31, to: 34 },
  { label: 'GREEN', from: 35, to: 39 },
  { label: 'TEAL', from: 40, to: 45 },
  { label: 'BLUE', from: 46, to: 50 },
  { label: 'PURPLE', from: 51, to: 56 },
  { label: 'PINK', from: 57, to: 61 },
]

const CODE_BY_HEX = new Map(PALETTE.map((hex, i) => [hex, CODE_ALPHABET[i]]))
const HEX_BY_CODE = new Map(PALETTE.map((hex, i) => [CODE_ALPHABET[i], hex]))

export const AVATAR_PATTERN = `^[.${CODE_ALPHABET}]{${CELL_COUNT}}$`
const AVATAR_RE = new RegExp(AVATAR_PATTERN)

export function isValidAvatar(str) {
  return typeof str === 'string' && AVATAR_RE.test(str)
}

export function hexToCode(hex) {
  return CODE_BY_HEX.get(hex) ?? null
}

export function codeToHex(code) {
  return HEX_BY_CODE.get(code) ?? null
}

// Falls back to the closest palette entry so art using an off-palette colour
// (a player's stored hair value, say) still converts instead of throwing.
export function nearestCode(hex) {
  const exact = CODE_BY_HEX.get(hex)
  if (exact) return exact
  const target = parseHex(hex)
  if (!target) return CODE_ALPHABET[0]
  let best = 0
  let bestDist = Infinity
  PALETTE.forEach((candidate, i) => {
    const c = parseHex(candidate)
    const d = (c[0] - target[0]) ** 2 + (c[1] - target[1]) ** 2 + (c[2] - target[2]) ** 2
    if (d < bestDist) {
      bestDist = d
      best = i
    }
  })
  return CODE_ALPHABET[best]
}

function parseHex(hex) {
  if (typeof hex !== 'string') return null
  let h = hex.replace('#', '')
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  if (h.length !== 6) return null
  const n = Number.parseInt(h, 16)
  if (Number.isNaN(n)) return null
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

// The grid helpers take an optional size so the 10x10 logistics icons
// (src/lib/icons.js) share the same encoding; everything else is an avatar.

export function emptyCells(w = GRID_W, h = GRID_H) {
  return Array.from({ length: h }, () => Array(w).fill(null))
}

export function encodeCells(cells, w = GRID_W, h = GRID_H) {
  let out = ''
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hex = cells[y]?.[x]
      out += hex ? nearestCode(hex) : TRANSPARENT
    }
  }
  return out
}

export function decodeCells(str, w = GRID_W, h = GRID_H) {
  const cells = emptyCells(w, h)
  if (typeof str !== 'string' || str.length !== w * h) return cells
  for (let i = 0; i < w * h; i++) {
    const code = str[i]
    if (code === TRANSPARENT) continue
    const hex = codeToHex(code)
    if (!hex) return emptyCells(w, h)
    cells[Math.floor(i / w)][i % w] = hex
  }
  return cells
}

// Greedy maximal rectangles, so drawing one avatar is a few dozen <rect>s
// instead of 256. Output is non-overlapping and pixel-identical to the input.
export function cellsToRects(cells) {
  const h = cells.length
  const w = cells[0]?.length ?? 0
  const used = Array.from({ length: h }, () => Array(w).fill(false))
  const out = []
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const fill = cells[y][x]
      if (!fill || used[y][x]) continue
      let rw = 1
      while (x + rw < w && cells[y][x + rw] === fill && !used[y][x + rw]) rw++
      let rh = 1
      grow: while (y + rh < h) {
        for (let i = 0; i < rw; i++) {
          if (cells[y + rh][x + i] !== fill || used[y + rh][x + i]) break grow
        }
        rh++
      }
      for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) used[y + j][x + i] = true
      out.push({ x, y, w: rw, h: rh, fill })
    }
  }
  return out
}

export function avatarToRects(str, w = GRID_W, h = GRID_H) {
  return cellsToRects(decodeCells(str, w, h))
}

// Builds art in the stored format from rows written as characters, with a
// local key mapping each character to a colour ('.' stays transparent). Used
// for the premade characters so their drawings stay readable in the source.
export function artFromRows(rows, key, w = GRID_W, h = GRID_H) {
  const cells = emptyCells(w, h)
  rows.forEach((row, y) => {
    ;[...row].forEach((ch, x) => {
      if (ch !== TRANSPARENT && y < h && x < w) cells[y][x] = key[ch]
    })
  })
  return encodeCells(cells, w, h)
}
