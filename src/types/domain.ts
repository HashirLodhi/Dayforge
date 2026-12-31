export type Priority = 'low' | 'medium' | 'high'
export type HabitFrequency = 'daily' | 'weekdays' | 'weekends' | 'custom'
export type GoalStatus = 'active' | 'completed' | 'archived'
export type GoalType = 'daily' | 'weekly' | 'monthly' | 'long-term'

export interface Habit {
  id: string
  name: string
  description: string
  category: string
  color: string
  priority: Priority
  frequency: HabitFrequency
  weekdays: number[]
  scheduledTime: string
  xpReward: number
  active: boolean
  createdAt: string
}

export interface HabitCompletion {
  id: string
  habitId: string
  localDate: string
  completedAt: string
  note: string
  xpTransactionId: string
  xpAwarded?: number
  undoneAt?: string
}

export interface Goal {
  id: string
  title: string
  description: string
  category: string
  type: GoalType
  targetDate: string
  priority: Priority
  status: GoalStatus
  xpReward: number
  coinReward: number
  createdAt: string
  completedAt?: string
}

export interface GoalMilestone {
  id: string
  goalId: string
  title: string
  order: number
  completedAt?: string
}

export interface LedgerEntry {
  id: string
  eventKey: string
  amount: number
  reason: string
  createdAt: string
  entityId: string
}

export interface Reward {
  id: string
  name: string
  description: string
  category: string
  coinCost: number
  active: boolean
  createdAt: string
}

export interface Redemption {
  id: string
  rewardId: string
  rewardName: string
  coinCost: number
  createdAt: string
  ledgerId: string
}

export interface Routine {
  id: string
  name: string
  weekdays: number[]
  active: boolean
  createdAt: string
}

export interface RoutineItem {
  id: string
  routineId: string
  habitId?: string
  title: string
  startTime: string
  endTime: string
  order: number
  createdAt: string
}

export interface RoutineCompletion {
  id: string
  routineItemId: string
  localDate: string
  completedAt: string
}

export interface Achievement {
  id: string
  code: string
  name: string
  description: string
  xpReward: number
  coinReward: number
}

export interface UserAchievement {
  id: string
  achievementId: string
  unlockedAt: string
}

export interface Profile {
  id: string
  name: string
  timezone: string
  createdAt: string
}

export interface HabitDay {
  date: string
  scheduled: number
  completed: number
  percent: number
}

export interface DashboardData {
  habits: Habit[]
  completions: HabitCompletion[]
  goals: Goal[]
  xp: number
  coins: number
  today: string
  weekly: HabitDay[]
}
