import { describe, expect, it } from 'vitest'
import { GREYS, ICONS, ICON_SIZE, greyedOut } from './icons.js'
import { TRANSPARENT, decodeCells } from './pixels.js'

const GREY_CODES = new Set(GREYS)
// Same encoding as avatars, on the icons' own 10x10 grid.
const isValidIcon = (art) =>
  typeof art === 'string' && art.length === ICON_SIZE * ICON_SIZE && decodeCells(art, ICON_SIZE, ICON_SIZE).flat().some(Boolean)

describe('logistics icons', () => {
  it.each(Object.keys(ICONS))('%s is stored in the avatar encoding', (name) => {
    expect(isValidIcon(ICONS[name])).toBe(true)
  })

  it.each(Object.keys(ICONS))('%s greys out pixel for pixel', (name) => {
    const art = ICONS[name]
    const grey = greyedOut(art)
    expect(isValidIcon(grey)).toBe(true)
    expect([...grey].map((c) => c === TRANSPARENT)).toEqual([...art].map((c) => c === TRANSPARENT))
    expect([...grey].filter((c) => c !== TRANSPARENT).every((c) => GREY_CODES.has(c))).toBe(true)
  })

  it('keeps the seams visible on the greyed-out ball', () => {
    expect(new Set([...greyedOut(ICONS.ball)].filter((c) => c !== TRANSPARENT)).size).toBeGreaterThanOrEqual(2)
  })
})
