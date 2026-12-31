import { z } from 'zod'
import { database } from '../lib/database'
import { isScheduled, lastDays, localDateKey } from '../lib/date'
import { progression } from '../lib/progression'
import { goalRewards } from '../lib/goals'
import type { Achievement, DashboardData, Goal, GoalMilestone, Habit, HabitCompletion, HabitDay, LedgerEntry, Redemption, Reward, Routine, RoutineItem, UserAchievement } from '../types/domain'
import { currentStreak } from '../lib/streaks'

const habitSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).default(''),
  category: z.string().trim().min(1).max(40),
  color: z.string().regex(/^#[\da-f]{6}$/i),
  priority: z.enum(['low', 'medium', 'high']),
  frequency: z.enum(['daily', 'weekdays', 'weekends', 'custom']),
  weekdays: z.array(z.number().int().min(0).max(6)).max(7),
  scheduledTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  xpReward: z.number().int().min(1).max(100),
})

const goalSchema = z.object({
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().max(1000).default(''),
  category: z.string().trim().min(1).max(40),
  type: z.enum(['daily', 'weekly', 'monthly', 'long-term']),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  priority: z.enum(['low', 'medium', 'high']),
})

const rewardSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).default(''),
  category: z.string().trim().min(1).max(40),
  coinCost: z.number().int().min(1).max(100000),
})

function id() {
  return crypto.randomUUID()
}

async function balance(table: 'xpLedger' | 'coinLedger') {
  const entries = await database[table].toArray()
  return entries.reduce((total, entry) => total + entry.amount, 0)
}

async function writeLedger(table: 'xpLedger' | 'coinLedger', amount: number, eventKey: string, reason: string, entityId: string) {
  const existing = await database[table].where('eventKey').equals(eventKey).first()
  if (existing) return false
  const entry: LedgerEntry = { id: id(), eventKey, amount, reason, entityId, createdAt: new Date().toISOString() }
  await database[table].add(entry)
  return true
}

export async function getProfileName() {
  const profile = await database.profiles.get('local-profile')
  if (!profile) {
    await database.profiles.add({ id: 'local-profile', name: 'Hashir', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, createdAt: new Date().toISOString() })
    return 'Hashir'
  }
  return profile.name
}

export async function updateProfileName(name: string) {
  const safeName = z.string().trim().min(1).max(60).parse(name)
  const existing = await database.profiles.get('local-profile')
  await database.profiles.put({ id: 'local-profile', name: safeName, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, createdAt: existing?.createdAt ?? new Date().toISOString() })
}

export async function getDashboard(): Promise<DashboardData> {
  const today = new Date()
  const todayKey = localDateKey(today)
  const [habits, completions, goals, xp, coins] = await Promise.all([
    database.habits.filter(habit => habit.active).toArray(),
    database.completions.toArray(),
    database.goals.filter(goal => goal.status === 'active').toArray(),
    balance('xpLedger'),
    balance('coinLedger'),
  ])
  const weekly: HabitDay[] = lastDays(7, today).map(date => {
    const dateKey = localDateKey(date)
    const scheduled = habits.filter(habit => isScheduled(habit.weekdays, habit.frequency, date)).length
    const completed = completions.filter(item => item.localDate === dateKey && !item.undoneAt).length
    return { date: dateKey, scheduled, completed, percent: scheduled ? Math.round(completed / scheduled * 100) : 0 }
  })
  return { habits, completions, goals, xp, coins, today: todayKey, weekly }
}

export async function saveHabit(input: unknown, habitId?: string) {
  const data = habitSchema.parse(input)
  const existing = habitId ? await database.habits.get(habitId) : undefined
  const habit: Habit = { ...data, id: habitId ?? id(), active: existing?.active ?? true, createdAt: existing?.createdAt ?? new Date().toISOString() }
  await database.habits.put(habit)
  return habit
}

export async function archiveHabit(habitId: string) {
  const habit = await database.habits.get(habitId)
  if (habit) await database.habits.update(habitId, { active: false })
}

export async function toggleHabitCompletion(habitId: string, date = new Date(), note = '') {
  const existing = await database.completions.get(`${habitId}:${localDateKey(date)}`)
  return setHabitCompletion(habitId, !existing || Boolean(existing.undoneAt), date, note)
}

export async function setHabitCompletion(habitId: string, completed: boolean, date = new Date(), note = '') {
  const habit = await database.habits.get(habitId)
  if (!habit || !habit.active) throw new Error('This habit is no longer active.')
  const dateKey = localDateKey(date)
  if (!isScheduled(habit.weekdays, habit.frequency, date)) throw new Error('This habit is not scheduled for that day.')
  const completionId = `${habitId}:${dateKey}`
  const result = await database.transaction('rw', database.completions, database.xpLedger, database.coinLedger, async () => {
    const existing = await database.completions.get(completionId)
    if (existing && !existing.undoneAt && completed) return { completed: true, rewarded: false }
    if (existing && !existing.undoneAt && !completed) {
      const undoneAt = new Date().toISOString()
      await database.completions.update(completionId, { undoneAt })
      await writeLedger('xpLedger', -(existing.xpAwarded ?? habit.xpReward), `habit-undo:${completionId}`, `Undo: ${habit.name}`, habit.id)
      await writeLedger('coinLedger', -1, `habit-undo:${completionId}`, `Undo: ${habit.name}`, habit.id)
      return { completed: false, rewarded: false }
    }
    if (existing?.undoneAt && completed) {
      await database.completions.update(completionId, { undoneAt: undefined, note })
      return { completed: true, rewarded: false }
    }
    if (existing?.undoneAt || !completed) return { completed: false, rewarded: false }
    const now = new Date().toISOString()
    const eventKey = `habit:${completionId}`
    const transactionId = id()
    const completion: HabitCompletion = { id: completionId, habitId, localDate: dateKey, completedAt: now, note, xpTransactionId: transactionId, xpAwarded: habit.xpReward }
    await database.completions.add(completion)
    const rewarded = await writeLedger('xpLedger', habit.xpReward, eventKey, `Completed: ${habit.name}`, habitId)
    await writeLedger('coinLedger', 1, eventKey, `Completed: ${habit.name}`, habitId)
    return { completed: true, rewarded }
  })
  if (result.completed && result.rewarded) await evaluateAchievements()
  return result
}

export async function saveGoal(input: unknown, goalId?: string) {
  const data = goalSchema.parse(input)
  const existing = goalId ? await database.goals.get(goalId) : undefined
  const goal: Goal = { ...data, ...goalRewards(data.type), id: goalId ?? id(), status: existing?.status ?? 'active', createdAt: existing?.createdAt ?? new Date().toISOString(), completedAt: existing?.completedAt }
  await database.goals.put(goal)
  return goal
}

export async function completeGoal(goalId: string) {
  const result = await database.transaction('rw', database.goals, database.xpLedger, database.coinLedger, async () => {
    const goal = await database.goals.get(goalId)
    if (!goal || goal.status !== 'active') return false
    await database.goals.update(goalId, { status: 'completed', completedAt: new Date().toISOString() })
    await writeLedger('xpLedger', goal.xpReward, `goal:${goalId}`, `Completed goal: ${goal.title}`, goalId)
    await writeLedger('coinLedger', goal.coinReward, `goal:${goalId}`, `Completed goal: ${goal.title}`, goalId)
    return true
  })
  if (result) await evaluateAchievements()
  return result
}

const achievementCatalog: Achievement[] = [
  { id: 'first_steps', code: 'first_steps', name: 'First Steps', description: 'Complete your first scheduled habit.', xpReward: 10, coinReward: 2 },
  { id: 'getting_started', code: 'getting_started', name: 'Getting Started', description: 'Complete 10 scheduled habit occurrences.', xpReward: 25, coinReward: 5 },
  { id: 'consistency_7', code: 'consistency_7', name: 'Consistency', description: 'Keep a schedule-aware 7-day streak.', xpReward: 150, coinReward: 20 },
  { id: 'unstoppable_30', code: 'unstoppable_30', name: 'Unstoppable', description: 'Keep a schedule-aware 30-day streak.', xpReward: 500, coinReward: 50 },
  { id: 'century_club', code: 'century_club', name: 'Century Club', description: 'Complete 100 scheduled habit occurrences.', xpReward: 300, coinReward: 40 },
  { id: 'perfect_day', code: 'perfect_day', name: 'Perfect Day', description: 'Complete every currently scheduled habit in one day.', xpReward: 50, coinReward: 10 },
  { id: 'first_goal', code: 'first_goal', name: 'Goal Crusher', description: 'Complete your first goal.', xpReward: 40, coinReward: 5 },
  { id: 'goal_crusher_25', code: 'goal_crusher_25', name: 'Twenty-Five Wins', description: 'Complete 25 goals.', xpReward: 300, coinReward: 35 },
]

export async function evaluateAchievements() {
  await database.achievements.bulkPut(achievementCatalog)
  const [habits, completions, goals] = await Promise.all([database.habits.toArray(), database.completions.toArray(), database.goals.toArray()])
  const activeCompletions = completions.filter(item => !item.undoneAt)
  const completedGoals = goals.filter(goal => goal.status === 'completed')
  const streak = currentStreak(habits, completions)
  const firstGoal = completedGoals.length >= 1
  const perfect = [...new Set(activeCompletions.map(item => item.localDate))].some(dateKey => {
    const date = new Date(`${dateKey}T12:00:00`)
    const scheduled = habits.filter(habit => habit.active && isScheduled(habit.weekdays, habit.frequency, date))
    return scheduled.length > 0 && scheduled.every(habit => activeCompletions.some(item => item.habitId === habit.id && item.localDate === dateKey))
  })
  const earned = achievementCatalog.filter(achievement => {
    if (achievement.id === 'first_steps') return activeCompletions.length >= 1
    if (achievement.id === 'getting_started') return activeCompletions.length >= 10
    if (achievement.id === 'century_club') return activeCompletions.length >= 100
    if (achievement.id === 'consistency_7') return streak >= 7
    if (achievement.id === 'unstoppable_30') return streak >= 30
    if (achievement.id === 'perfect_day') return perfect
    if (achievement.id === 'first_goal') return firstGoal
    return achievement.id === 'goal_crusher_25' && completedGoals.length >= 25
  })
  const unlockedNow: Achievement[] = []
  await database.transaction('rw', database.userAchievements, database.xpLedger, database.coinLedger, async () => {
    for (const achievement of earned) {
      if (await database.userAchievements.get(achievement.id)) continue
      const userAchievement: UserAchievement = { id: achievement.id, achievementId: achievement.id, unlockedAt: new Date().toISOString() }
      await database.userAchievements.add(userAchievement)
      await writeLedger('xpLedger', achievement.xpReward, `achievement:${achievement.code}`, `Achievement: ${achievement.name}`, achievement.id)
      await writeLedger('coinLedger', achievement.coinReward, `achievement:${achievement.code}`, `Achievement: ${achievement.name}`, achievement.id)
      unlockedNow.push(achievement)
    }
  })
  return unlockedNow
}

export async function listAchievements() {
  await database.achievements.bulkPut(achievementCatalog)
  const [achievements, unlocked] = await Promise.all([database.achievements.toArray(), database.userAchievements.toArray()])
  return achievements.map(achievement => ({ ...achievement, unlockedAt: unlocked.find(item => item.achievementId === achievement.id)?.unlockedAt }))
}

export async function archiveGoal(goalId: string) {
  const goal = await database.goals.get(goalId)
  if (goal?.status === 'active') await database.goals.update(goalId, { status: 'archived' })
}

export async function listGoals() {
  return database.goals.orderBy('targetDate').toArray()
}

export async function listGoalMilestones(goalId: string) {
  return database.milestones.where('goalId').equals(goalId).sortBy('order')
}

export async function saveGoalMilestone(goalId: string, title: string) {
  const safeTitle = z.string().trim().min(1).max(120).parse(title)
  const goal = await database.goals.get(goalId)
  if (!goal || goal.status !== 'active') throw new Error('This goal is no longer active.')
  const existing = await listGoalMilestones(goalId)
  const milestone: GoalMilestone = { id: id(), goalId, title: safeTitle, order: existing.length }
  await database.milestones.add(milestone)
  return milestone
}

export async function completeGoalMilestone(milestoneId: string) {
  const milestone = await database.milestones.get(milestoneId)
  if (!milestone) throw new Error('Milestone not found.')
  await database.milestones.update(milestoneId, { completedAt: milestone.completedAt ? undefined : new Date().toISOString() })
}

export async function listHistory() {
  const [completions, habits] = await Promise.all([database.completions.toArray(), database.habits.toArray()])
  return completions.map(completion => ({ ...completion, habit: habits.find(habit => habit.id === completion.habitId) })).sort((a, b) => b.completedAt.localeCompare(a.completedAt))
}

export async function listRewards() {
  return database.rewards.filter(reward => reward.active).toArray()
}

export async function listRedemptions() {
  return database.redemptions.orderBy('createdAt').reverse().toArray()
}

export async function saveReward(input: unknown) {
  const data = rewardSchema.parse(input)
  const reward: Reward = { ...data, id: id(), active: true, createdAt: new Date().toISOString() }
  await database.rewards.add(reward)
  return reward
}

export async function redeemReward(rewardId: string, idempotencyKey: string = id()) {
  return database.transaction('rw', database.rewards, database.redemptions, database.coinLedger, async () => {
    const reward = await database.rewards.get(rewardId)
    if (!reward?.active) throw new Error('This reward is unavailable.')
    const eventKey = `redeem:${idempotencyKey}`
    if (await database.coinLedger.where('eventKey').equals(eventKey).first()) return null
    const currentBalance = await balance('coinLedger')
    if (currentBalance < reward.coinCost) throw new Error('Not enough Forge Coins for this reward.')
    const redemptionId = id()
    const ledgerId = id()
    await database.coinLedger.add({ id: ledgerId, eventKey, amount: -reward.coinCost, reason: `Redeemed: ${reward.name}`, entityId: reward.id, createdAt: new Date().toISOString() })
    const redemption: Redemption = { id: redemptionId, rewardId, rewardName: reward.name, coinCost: reward.coinCost, createdAt: new Date().toISOString(), ledgerId }
    await database.redemptions.add(redemption)
    return redemption
  })
}

export async function getBalances() {
  const [xp, coins] = await Promise.all([balance('xpLedger'), balance('coinLedger')])
  return { xp, coins, progression: progression(xp) }
}

export async function exportData() {
  const [profile, habits, completions, goals, milestones, xpLedger, coinLedger, rewards, redemptions, routines, routineItems, routineCompletions] = await Promise.all([
    database.profiles.toArray(), database.habits.toArray(), database.completions.toArray(), database.goals.toArray(), database.milestones.toArray(), database.xpLedger.toArray(), database.coinLedger.toArray(), database.rewards.toArray(), database.redemptions.toArray(), database.routines.toArray(), database.routineItems.toArray(), database.routineCompletions.toArray(),
  ])
  return { version: 1, exportedAt: new Date().toISOString(), profile, habits, completions, goals, milestones, xpLedger, coinLedger, rewards, redemptions, routines, routineItems, routineCompletions }
}

export async function importData(data: unknown) {
  const backup = z.object({ version: z.literal(1), profile: z.array(z.any()), habits: z.array(z.any()), completions: z.array(z.any()), goals: z.array(z.any()), milestones: z.array(z.any()).default([]), xpLedger: z.array(z.any()), coinLedger: z.array(z.any()), rewards: z.array(z.any()), redemptions: z.array(z.any()), routines: z.array(z.any()).default([]), routineItems: z.array(z.any()).default([]), routineCompletions: z.array(z.any()).default([]) }).parse(data)
  await database.transaction('rw', [database.profiles, database.habits, database.completions, database.goals, database.milestones, database.xpLedger, database.coinLedger, database.rewards, database.redemptions, database.routines, database.routineItems, database.routineCompletions], async () => {
    await Promise.all([
      database.profiles.clear(), database.habits.clear(), database.completions.clear(), database.goals.clear(),
      database.milestones.clear(), database.xpLedger.clear(), database.coinLedger.clear(), database.rewards.clear(), database.redemptions.clear(), database.routines.clear(), database.routineItems.clear(), database.routineCompletions.clear(),
    ])
    await Promise.all([
      database.profiles.bulkPut(backup.profile), database.habits.bulkPut(backup.habits), database.completions.bulkPut(backup.completions), database.goals.bulkPut(backup.goals), database.milestones.bulkPut(backup.milestones),
      database.xpLedger.bulkPut(backup.xpLedger), database.coinLedger.bulkPut(backup.coinLedger), database.rewards.bulkPut(backup.rewards), database.redemptions.bulkPut(backup.redemptions), database.routines.bulkPut(backup.routines), database.routineItems.bulkPut(backup.routineItems), database.routineCompletions.bulkPut(backup.routineCompletions),
    ])
  })
}

export async function importAndValidate(data: unknown) {
  return importData(data)
}

export async function completionState(habitId: string, date: Date) {
  const completion = await database.completions.get(`${habitId}:${localDateKey(date)}`)
  return Boolean(completion && !completion.undoneAt)
}

const routineSchema = z.object({ name: z.string().trim().min(1).max(80), weekdays: z.array(z.number().int().min(0).max(6)).min(1).max(7) })
const routineItemSchema = z.object({ routineId: z.string().min(1), title: z.string().trim().min(1).max(120), startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), habitId: z.string().optional() }).refine(value => value.startTime < value.endTime, { message: 'End time must be later than start time.' })

export async function listRoutines() {
  const [routines, items] = await Promise.all([database.routines.filter(routine => routine.active).toArray(), database.routineItems.toArray()])
  return routines.map(routine => ({ ...routine, items: items.filter(item => item.routineId === routine.id).sort((a, b) => a.startTime.localeCompare(b.startTime)) }))
}

export async function saveRoutine(input: unknown, routineId?: string) {
  const data = routineSchema.parse(input)
  const existing = routineId ? await database.routines.get(routineId) : undefined
  const routine: Routine = { ...data, id: routineId ?? id(), active: existing?.active ?? true, createdAt: existing?.createdAt ?? new Date().toISOString() }
  await database.routines.put(routine)
  return routine
}

export async function archiveRoutine(routineId: string) {
  await database.routines.update(routineId, { active: false })
}

export async function saveRoutineItem(input: unknown, itemId?: string) {
  const data = routineItemSchema.parse(input)
  const existing = itemId ? await database.routineItems.get(itemId) : undefined
  const item: RoutineItem = { ...data, id: itemId ?? id(), order: existing?.order ?? 0, createdAt: existing?.createdAt ?? new Date().toISOString() }
  await database.routineItems.put(item)
  return item
}

export async function deleteRoutineItem(itemId: string) {
  await database.transaction('rw', database.routineItems, database.routineCompletions, async () => {
    await database.routineItems.delete(itemId)
    await database.routineCompletions.where('routineItemId').equals(itemId).delete()
  })
}

export async function toggleRoutineCompletion(itemId: string, date = new Date()) {
  const dateKey = localDateKey(date)
  const completionId = `${itemId}:${dateKey}`
  return database.transaction('rw', database.routineCompletions, async () => {
    const existing = await database.routineCompletions.get(completionId)
    if (existing) {
      await database.routineCompletions.delete(completionId)
      return false
    }
    await database.routineCompletions.add({ id: completionId, routineItemId: itemId, localDate: dateKey, completedAt: new Date().toISOString() })
    return true
  })
}

export async function routineCompletionsForToday() {
  return database.routineCompletions.where('localDate').equals(localDateKey()).toArray()
}
