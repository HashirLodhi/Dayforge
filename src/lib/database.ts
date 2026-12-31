import Dexie, { type EntityTable } from 'dexie'
import { goalRewards } from './goals'
import type { Achievement, Goal, GoalMilestone, Habit, HabitCompletion, LedgerEntry, Profile, Redemption, Reward, Routine, RoutineCompletion, RoutineItem, UserAchievement } from '../types/domain'

export class DayforgeDatabase extends Dexie {
  profiles!: EntityTable<Profile, 'id'>
  habits!: EntityTable<Habit, 'id'>
  completions!: EntityTable<HabitCompletion, 'id'>
  goals!: EntityTable<Goal, 'id'>
  xpLedger!: EntityTable<LedgerEntry, 'id'>
  coinLedger!: EntityTable<LedgerEntry, 'id'>
  rewards!: EntityTable<Reward, 'id'>
  redemptions!: EntityTable<Redemption, 'id'>
  routines!: EntityTable<Routine, 'id'>
  routineItems!: EntityTable<RoutineItem, 'id'>
  routineCompletions!: EntityTable<RoutineCompletion, 'id'>
  achievements!: EntityTable<Achievement, 'id'>
  userAchievements!: EntityTable<UserAchievement, 'id'>
  milestones!: EntityTable<GoalMilestone, 'id'>

  constructor() {
    super('dayforge-local')
    this.version(1).stores({
      profiles: 'id',
      habits: 'id, active, createdAt',
      completions: 'id, habitId, localDate, &[habitId+localDate]',
      goals: 'id, status, targetDate',
      xpLedger: 'id, &eventKey, createdAt, entityId',
      coinLedger: 'id, &eventKey, createdAt, entityId',
      rewards: 'id, active',
      redemptions: 'id, rewardId, createdAt',
    })
    this.version(2).stores({
      routines: 'id, active, createdAt',
      routineItems: 'id, routineId, startTime',
      routineCompletions: 'id, routineItemId, localDate, &[routineItemId+localDate]',
      achievements: 'id, &code',
      userAchievements: 'id, achievementId, unlockedAt',
    })
    this.version(3).stores({ milestones: 'id, goalId, order' })
    this.version(4).upgrade(transaction => transaction.table('goals').toCollection().modify(goal => Object.assign(goal, goalRewards(goal.type))))
  }
}

export const database = new DayforgeDatabase()
