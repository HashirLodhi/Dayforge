import { describe, expect, it } from 'vitest'
import { progression, xpForLevel } from './progression'

describe('XP progression', () => {
  it('requires progressively more XP between levels', () => {
    expect(xpForLevel(1)).toBe(250)
    expect(xpForLevel(2)).toBe(750)
    expect(xpForLevel(3)).toBe(1500)
  })

  it('moves to the next level at the exact threshold', () => {
    expect(progression(249)).toMatchObject({ level: 1, currentXp: 249, nextLevelXp: 250 })
    expect(progression(250)).toMatchObject({ level: 2, currentXp: 0, nextLevelXp: 500, progress: 0 })
    expect(progression(900)).toMatchObject({ level: 3, currentXp: 150, nextLevelXp: 750, progress: 0.2 })
  })

  it('does not allow negative XP to regress below level one', () => {
    expect(progression(-50)).toMatchObject({ level: 1, currentXp: 0, totalXp: 0 })
  })

  it('caps level progression at legendary', () => {
    expect(progression(100000)).toMatchObject({ level: 10, name: 'The Legendary', progress: 1, nextLevelXp: 0 })
  })
})
