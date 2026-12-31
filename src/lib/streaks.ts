import { isScheduled, lastDays, localDateKey } from './date'
import type { Habit, HabitCompletion } from '../types/domain'

function dayCounts(date: Date, habits: Habit[], completions: HabitCompletion[]) {
  const key = localDateKey(date)
  const scheduled = habits.filter(habit => habit.active && isScheduled(habit.weekdays, habit.frequency, date))
  const completedIds = new Set(completions.filter(item => item.localDate === key && !item.undoneAt).map(item => item.habitId))
  return { scheduled: scheduled.length, completed: scheduled.filter(habit => completedIds.has(habit.id)).length }
}

function calendarSpan(completions: HabitCompletion[], today: Date) {
  const earliest = completions.map(item => item.localDate).sort()[0]
  if (!earliest) return 0
  const [year, month, day] = earliest.split('-').map(Number)
  const [currentYear, currentMonth, currentDay] = localDateKey(today).split('-').map(Number)
  const firstUtcDay = Date.UTC(year, month - 1, day)
  const lastUtcDay = Date.UTC(currentYear, currentMonth - 1, currentDay)
  return Math.max(1, Math.floor((lastUtcDay - firstUtcDay) / 86400000) + 1)
}

export function currentStreak(habits: Habit[], completions: HabitCompletion[], today = new Date()) {
  if (!habits.some(habit => habit.active)) return 0
  let streak = 0
  for (const date of lastDays(calendarSpan(completions, today), today).reverse()) {
    const counts = dayCounts(date, habits, completions)
    if (counts.scheduled === 0) continue
    if (counts.completed !== counts.scheduled) {
      if (localDateKey(date) === localDateKey(today)) continue
      break
    }
    streak += 1
  }
  return streak
}

export function longestStreak(habits: Habit[], completions: HabitCompletion[], from = new Date()) {
  let best = 0
  let current = 0
  for (const date of lastDays(calendarSpan(completions, from), from)) {
    const counts = dayCounts(date, habits, completions)
    if (counts.scheduled === 0) continue
    current = counts.completed === counts.scheduled ? current + 1 : 0
    best = Math.max(best, current)
  }
  return best
}
