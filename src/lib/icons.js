import { CODE_ALPHABET, PALETTE, TRANSPARENT } from './pixels.js'

// Logistics icons, stored exactly like a player's drawn avatar: a 10x10 grid
// of PALETTE codes as one 100-char string ('.' is transparent), so they render
// through avatarToRects() at avatar size. Rows are joined below only to keep
// the art readable here.
//
//   x #4fb8d8 court blue  6 #ffffff white  3 #8a8a8a net    u #ffd23a yellow
//   t #ffb03a orange      v #ff4d8d pink   5 #f4f4f4 shine  4 #c8c8c8 silver
export const ICONS = {
  // A padel court from above: white outline, net down the middle. Kept to 8
  // columns so it's at most a pixel wider than the ball on each side.
  court: [
    '..........',
    '..........',
    '.66666666.',
    '.6xx33xx6.',
    '.6xx33xx6.',
    '.6xx33xx6.',
    '.6xx33xx6.',
    '.66666666.',
    '..........',
    '..........',
  ].join(''),
  ball: [
    '..........',
    '..........',
    '...uuuu...',
    '..6uuuu6..',
    '..u6uu6u..',
    '..u6uu6t..',
    '..6uuut6..',
    '...tttt...',
    '..........',
    '..........',
  ].join(''),
  can: [
    '..........',
    '..........',
    '...4444...',
    '...5ttt...',
    '...5vvv...',
    '...5ttt...',
    '...5ttt...',
    '...3333...',
    '..........',
    '..........',
  ].join(''),
}

// The cool greys at the end of the neutrals (24-26), darkest first.
const GREYS = [CODE_ALPHABET[24], CODE_ALPHABET[25], CODE_ALPHABET[26]]

function luminance(hex) {
  const n = Number.parseInt(hex.slice(1), 16)
  return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)
}

// The "not yet" version of an icon: same pixels, each colour swapped for a
// grey by its brightness rank within the icon, so the shading (seams, shine)
// still reads while clearly being off.
export function greyedOut(art) {
  const codes = [...new Set([...art].filter((c) => c !== TRANSPARENT))].sort(
    (a, b) => luminance(PALETTE[CODE_ALPHABET.indexOf(a)]) - luminance(PALETTE[CODE_ALPHABET.indexOf(b)]),
  )
  const greyFor = new Map(
    codes.map((c, i) => [c, codes.length === 1 ? GREYS[1] : GREYS[Math.floor((i * GREYS.length) / codes.length)]]),
  )
  return [...art].map((c) => (c === TRANSPARENT ? c : greyFor.get(c))).join('')
}
