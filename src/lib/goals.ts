import type { GoalType } from '../types/domain'

export interface GoalRewards {
  xpReward: number
  coinReward: number
}

// Rewards are part of the progression system, not user-configurable goal data.
const rewardsByType: Record<GoalType, GoalRewards> = {
  daily: { xpReward: 10, coinReward: 2 },
  weekly: { xpReward: 30, coinReward: 5 },
  monthly: { xpReward: 75, coinReward: 15 },
  'long-term': { xpReward: 150, coinReward: 30 },
}

export function goalRewards(type: GoalType): GoalRewards {
  return rewardsByType[type]
}
