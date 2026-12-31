import { describe, expect, it } from 'vitest'
import { currentStreak, longestStreak } from './streaks'
import { localDateKey } from './date'
import type { Habit, HabitCompletion } from '../types/domain'

const habit: Habit = { id: 'habit-a', name: 'Walk', description: '', category: 'Health', color: '#a68af5', priority: 'medium', frequency: 'weekdays', weekdays: [], scheduledTime: '09:00', xpReward: 10, active: true, createdAt: '2026-01-01T00:00:00.000Z' }
const completion = (date: Date): HabitCompletion => ({ id: `habit-a:${localDateKey(date)}`, habitId: 'habit-a', localDate: localDateKey(date), completedAt: date.toISOString(), note: '', xpTransactionId: 'xp' })

describe('schedule-aware streaks', () => {
  it('does not break a weekday streak across an unscheduled weekend', () => {
    const today = new Date(2026, 0, 5, 12)
    const records = [new Date(2026, 0, 2, 12), new Date(2026, 0, 5, 12)].map(completion)
    expect(currentStreak([habit], records, today)).toBe(2)
  })

  it('does not count an incomplete scheduled day', () => {
    const today = new Date(2026, 0, 6, 12)
    const records = [new Date(2026, 0, 5, 12)].map(completion)
    expect(currentStreak([habit], records, today)).toBe(1)
  })

  it('ignores an incomplete current day but retains the prior streak', () => {
    const today = new Date(2026, 0, 6, 9)
    const records = [new Date(2026, 0, 5, 12)].map(completion)
    expect(currentStreak([habit], records, today)).toBe(1)
  })

  it('does not count undone completions', () => {
    const date = new Date(2026, 0, 5, 12)
    expect(currentStreak([habit], [{ ...completion(date), undoneAt: date.toISOString() }], date)).toBe(0)
  })

  it('reports the longest run over the calendar records', () => {
    const records = [new Date(2026, 0, 1, 12), new Date(2026, 0, 2, 12), new Date(2026, 0, 5, 12)].map(completion)
    expect(longestStreak([habit], records, new Date(2026, 0, 5, 12))).toBe(3)
  })

  it('does not cap a continuous streak at one year', () => {
    const dailyHabit = { ...habit, frequency: 'daily' as const }
    const today = new Date(2026, 5, 1, 12)
    const records = Array.from({ length: 400 }, (_, index) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - index, 12)
      return completion(date)
    })
    expect(currentStreak([dailyHabit], records, today)).toBe(400)
    expect(longestStreak([dailyHabit], records, today)).toBe(400)
  })
})
