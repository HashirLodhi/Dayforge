import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { database } from '../lib/database'
import { completeGoalMilestone, getBalances, listGoalMilestones, listRoutines, redeemReward, saveGoal, saveGoalMilestone, saveHabit, saveReward, saveRoutine, saveRoutineItem, toggleHabitCompletion } from './localRepository'

beforeEach(async () => {
  await database.delete()
  await database.open()
})

describe('offline ledger transactions', () => {
  it('persists routine activities and returns them with their routine', async () => {
    const routine = await saveRoutine({ name: 'Morning rhythm', weekdays: [1, 2, 3, 4, 5] })
    await saveRoutineItem({ routineId: routine.id, title: 'Read a chapter', startTime: '08:00', endTime: '08:30' })
    const saved = await listRoutines()
    expect(saved).toHaveLength(1)
    expect(saved[0].items).toMatchObject([{ title: 'Read a chapter', startTime: '08:00', endTime: '08:30', routineId: routine.id }])
  })

  it('awards a habit occurrence only once, including after undo and redo', async () => {
    const habit = await saveHabit({ name: 'Read', description: '', category: 'Education', color: '#a68af5', priority: 'medium', frequency: 'daily', weekdays: [], scheduledTime: '09:00', xpReward: 20 })
    const date = new Date(2026, 4, 12, 12)
    expect(await toggleHabitCompletion(habit.id, date)).toMatchObject({ completed: true, rewarded: true })
    expect(await toggleHabitCompletion(habit.id, date)).toMatchObject({ completed: false, rewarded: false })
    expect(await toggleHabitCompletion(habit.id, date)).toMatchObject({ completed: true, rewarded: false })
    expect(await getBalances()).toMatchObject({ xp: 60, coins: 12 })
    const xpEvents = await database.xpLedger.toArray()
    expect(xpEvents.filter(item => item.eventKey === `habit:${habit.id}:2026-05-12` && item.amount > 0)).toHaveLength(1)
    expect(xpEvents.filter(item => item.amount < 0)).toHaveLength(1)
  })

  it('uses one redemption per idempotency key and never makes the balance negative', async () => {
    const habit = await saveHabit({ name: 'Stretch', description: '', category: 'Health', color: '#a68af5', priority: 'low', frequency: 'daily', weekdays: [], scheduledTime: '09:00', xpReward: 10 })
    await toggleHabitCompletion(habit.id, new Date(2026, 4, 12, 12))
    const reward = await saveReward({ name: 'Tea break', description: '', category: 'Rest', coinCost: 13 })
    const results = await Promise.all([redeemReward(reward.id, 'stable-redemption-01'), redeemReward(reward.id, 'stable-redemption-01')])
    expect(results.filter(Boolean)).toHaveLength(1)
    expect(await getBalances()).toMatchObject({ coins: 0 })
    expect(await database.redemptions.count()).toBe(1)
    await expect(redeemReward(reward.id, 'stable-redemption-02')).rejects.toThrow('Not enough Forge Coins')
    expect(await getBalances()).toMatchObject({ coins: 0 })
  })

  it('stores and toggles ordered milestones only on active goals', async () => {
    const goal = await saveGoal({ title: 'Build a project', description: '', category: 'Career', type: 'long-term', targetDate: '2026-12-31', priority: 'high', xpReward: 40, coinReward: 5 })
    const planning = await saveGoalMilestone(goal.id, 'Plan the work')
    const build = await saveGoalMilestone(goal.id, 'Build the first version')
    expect((await listGoalMilestones(goal.id)).map(item => item.title)).toEqual(['Plan the work', 'Build the first version'])
    await completeGoalMilestone(planning.id)
    const completedSteps = await listGoalMilestones(goal.id)
    expect(completedSteps[0].completedAt).toEqual(expect.any(String))
    expect(completedSteps[1].completedAt).toBeUndefined()
    await completeGoalMilestone(planning.id)
    expect((await listGoalMilestones(goal.id))[0].completedAt).toBeUndefined()
    expect(build.order).toBe(1)
  })
})
