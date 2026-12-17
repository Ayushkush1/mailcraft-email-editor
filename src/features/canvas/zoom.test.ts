import { describe, expect, it } from 'vitest'
import { computeFit, MIN_FIT } from './zoom'

describe('canvas fit', () => {
  it('never zooms in past 100%', () => {
    expect(computeFit({ width: 2000, height: 2000 }, { width: 680, height: 500 })).toBe(1)
  })
  it('shrinks a tall email to fit the visible height (minus toolbar and next-step bar)', () => {
    const fit = computeFit({ width: 1000, height: 700 }, { width: 680, height: 800 })
    expect(fit).toBe(Math.floor(((700 - 64 - 88) / 800) * 100) / 100) // rounded down to a whole percent
  })
  it('stops at a readable minimum for very long emails', () => {
    expect(computeFit({ width: 1000, height: 700 }, { width: 680, height: 5000 })).toBe(MIN_FIT)
  })
})
