import { describe, expect, it } from 'vitest'
import { ICONS, greyedOut } from './icons.js'
import { CODE_ALPHABET, TRANSPARENT, isValidAvatar } from './pixels.js'

const GREY_CODES = new Set([CODE_ALPHABET[24], CODE_ALPHABET[25], CODE_ALPHABET[26]])

describe('logistics icons', () => {
  it.each(Object.keys(ICONS))('%s is stored in the avatar format', (name) => {
    expect(isValidAvatar(ICONS[name])).toBe(true)
  })

  it.each(Object.keys(ICONS))('%s greys out pixel for pixel', (name) => {
    const art = ICONS[name]
    const grey = greyedOut(art)
    expect(isValidAvatar(grey)).toBe(true)
    expect([...grey].map((c) => c === TRANSPARENT)).toEqual([...art].map((c) => c === TRANSPARENT))
    expect([...grey].filter((c) => c !== TRANSPARENT).every((c) => GREY_CODES.has(c))).toBe(true)
  })

  it('keeps the seams visible on the greyed-out ball', () => {
    expect(new Set([...greyedOut(ICONS.ball)].filter((c) => c !== TRANSPARENT)).size).toBeGreaterThanOrEqual(2)
  })
})
