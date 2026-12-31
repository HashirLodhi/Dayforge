import { isSupabaseConfigured, supabase } from '../lib/supabase'
import * as local from './localRepository'
import * as remote from './remoteRepository'

async function remoteMode() {
  if (!isSupabaseConfigured) return false
  const { data, error } = await supabase!.auth.getSession()
  if (error) throw error
  if (!data.session) throw new Error('Sign in to access your cloud data.')
  return true
}

export async function getProfileName() { return await remoteMode() ? remote.remoteProfileName() : local.getProfileName() }
export async function updateProfileName(name: string) { return await remoteMode() ? remote.remoteUpdateProfileName(name) : local.updateProfileName(name) }
export async function getDashboard() { return await remoteMode() ? remote.remoteDashboard() : local.getDashboard() }
export async function saveHabit(input: Parameters<typeof remote.remoteSaveHabit>[0], habitId?: string) { return await remoteMode() ? remote.remoteSaveHabit(input, habitId) : local.saveHabit(input, habitId) }
export async function archiveHabit(habitId: string) { return await remoteMode() ? remote.remoteArchiveHabit(habitId) : local.archiveHabit(habitId) }
export async function toggleHabitCompletion(habitId: string, date?: Date, note?: string) { return await remoteMode() ? remote.remoteToggleCompletion(habitId, date, note) : local.toggleHabitCompletion(habitId, date, note) }
export async function setHabitCompletion(habitId: string, completed: boolean, date?: Date, note?: string) { return await remoteMode() ? remote.remoteSetHabitCompletion(habitId, completed, date, note) : local.setHabitCompletion(habitId, completed, date, note) }
export async function completionState(habitId: string, date: Date) { return await remoteMode() ? remote.remoteCompletionState(habitId, date) : local.completionState(habitId, date) }
export async function saveGoal(input: Parameters<typeof remote.remoteSaveGoal>[0], goalId?: string) { return await remoteMode() ? remote.remoteSaveGoal(input, goalId) : local.saveGoal(input, goalId) }
export async function completeGoal(goalId: string) { return await remoteMode() ? remote.remoteCompleteGoal(goalId) : local.completeGoal(goalId) }
export async function archiveGoal(goalId: string) { return await remoteMode() ? remote.remoteArchiveGoal(goalId) : local.archiveGoal(goalId) }
export async function listGoals() { return await remoteMode() ? remote.remoteListGoals() : local.listGoals() }
export async function listGoalMilestones(goalId: string) { return await remoteMode() ? remote.remoteListGoalMilestones(goalId) : local.listGoalMilestones(goalId) }
export async function saveGoalMilestone(goalId: string, title: string) { return await remoteMode() ? remote.remoteSaveGoalMilestone(goalId, title) : local.saveGoalMilestone(goalId, title) }
export async function completeGoalMilestone(milestoneId: string) { return await remoteMode() ? remote.remoteCompleteGoalMilestone(milestoneId) : local.completeGoalMilestone(milestoneId) }
export async function listHistory() { return await remoteMode() ? remote.remoteListHistory() : local.listHistory() }
export async function listRewards() { return await remoteMode() ? remote.remoteListRewards() : local.listRewards() }
export async function listRedemptions() { return await remoteMode() ? remote.remoteListRedemptions() : local.listRedemptions() }
export async function listAchievements() { return await remoteMode() ? remote.remoteListAchievements() : local.listAchievements() }
export async function saveReward(input: Parameters<typeof remote.remoteSaveReward>[0]) { return await remoteMode() ? remote.remoteSaveReward(input) : local.saveReward(input) }
export async function redeemReward(rewardId: string, idempotencyKey: string = crypto.randomUUID()) { return await remoteMode() ? remote.remoteRedeemReward(rewardId, idempotencyKey) : local.redeemReward(rewardId, idempotencyKey) }
export async function getBalances() { return await remoteMode() ? remote.remoteBalances() : local.getBalances() }
export async function exportData() { return await remoteMode() ? remote.remoteExport() : local.exportData() }
export async function importData(data: unknown) {
  if (await remoteMode()) throw new Error('Cloud restore is not available yet. Download and keep your local backup safe before continuing.')
  return local.importData(data)
}
export async function listRoutines() { return await remoteMode() ? remote.remoteListRoutines() : local.listRoutines() }
export async function saveRoutine(input: { name: string; weekdays: number[] }, routineId?: string) { return await remoteMode() ? remote.remoteSaveRoutine(input, routineId) : local.saveRoutine(input, routineId) }
export async function archiveRoutine(routineId: string) { return await remoteMode() ? remote.remoteArchiveRoutine(routineId) : local.archiveRoutine(routineId) }
export async function saveRoutineItem(input: { routineId: string; title: string; startTime: string; endTime: string; habitId?: string }, itemId?: string) { return await remoteMode() ? remote.remoteSaveRoutineItem(input, itemId) : local.saveRoutineItem(input, itemId) }
export async function deleteRoutineItem(itemId: string) { return await remoteMode() ? remote.remoteDeleteRoutineItem(itemId) : local.deleteRoutineItem(itemId) }
export async function routineCompletionsForToday() { return await remoteMode() ? remote.remoteRoutineCompletionsForToday() : local.routineCompletionsForToday() }
export async function toggleRoutineCompletion(itemId: string) { return await remoteMode() ? remote.remoteToggleRoutineCompletion(itemId) : local.toggleRoutineCompletion(itemId) }
