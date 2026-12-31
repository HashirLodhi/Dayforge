import { describe, expect, it } from 'vitest'
import { isScheduled, lastDays, localDateKey } from './date'

describe('local calendar helpers', () => {
  it('formats calendar dates without converting through UTC', () => {
    expect(localDateKey(new Date(2026, 0, 4, 23, 50))).toBe('2026-01-04')
    expect(localDateKey(new Date(2026, 0, 5, 0, 10))).toBe('2026-01-05')
  })

  it('steps across calendar days rather than fixed 24-hour durations', () => {
    const days = lastDays(3, new Date(2026, 2, 9, 12))
    expect(days.map(localDateKey)).toEqual(['2026-03-07', '2026-03-08', '2026-03-09'])
  })

  it('respects weekday, weekend and selected-day schedules', () => {
    expect(isScheduled([], 'weekdays', new Date(2026, 0, 2))).toBe(true)
    expect(isScheduled([], 'weekdays', new Date(2026, 0, 3))).toBe(false)
    expect(isScheduled([], 'weekends', new Date(2026, 0, 4))).toBe(true)
    expect(isScheduled([1, 4], 'custom', new Date(2026, 0, 5))).toBe(true)
    expect(isScheduled([1, 4], 'custom', new Date(2026, 0, 6))).toBe(false)
  })
})
