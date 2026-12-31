import { isScheduled, lastDays, localDateKey } from '../lib/date'
import { progression } from '../lib/progression'
import { goalRewards } from '../lib/goals'
import { supabase } from '../lib/supabase'
import type { DashboardData, Goal, GoalMilestone, Habit, HabitDay, Reward } from '../types/domain'

function client() {
  if (!supabase) throw new Error('Supabase is not configured.')
  return supabase
}

function habitFromRow(row: any): Habit {
  return { id: row.id, name: row.name, description: row.description, category: row.category, color: row.color, priority: row.priority, frequency: row.frequency, weekdays: row.weekdays ?? [], scheduledTime: String(row.scheduled_time).slice(0, 5), xpReward: row.xp_reward, active: row.active, createdAt: row.created_at }
}

function goalFromRow(row: any): Goal {
  return { id: row.id, title: row.title, description: row.description, category: row.category, type: row.goal_type, targetDate: row.target_date, priority: row.priority, status: row.status, xpReward: row.xp_reward, coinReward: row.coin_reward, createdAt: row.created_at, completedAt: row.completed_at ?? undefined }
}

function rewardFromRow(row: any): Reward {
  return { id: row.id, name: row.name, description: row.description, category: row.category, coinCost: row.coin_cost, active: row.active, createdAt: row.created_at }
}

export async function remoteProfileName() {
  const { data, error } = await client().from('profiles').select('display_name').single()
  if (error) throw error
  return data.display_name
}

export async function remoteUpdateProfileName(name: string) {
  const { error } = await client().from('profiles').update({ display_name: name, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }).eq('id', (await client().auth.getUser()).data.user?.id)
  if (error) throw error
}

export async function remoteDashboard(): Promise<DashboardData> {
  const today = new Date()
  const todayKey = localDateKey(today)
  const start = localDateKey(lastDays(366, today)[0])
  const api = client()
  const [habitResult, completionResult, goalResult, xpResult, coinResult] = await Promise.all([
    api.from('habits').select('*').eq('active', true).order('scheduled_time'),
    api.from('habit_completions').select('*').gte('local_date', start).lte('local_date', todayKey),
    api.from('goals').select('*').eq('status', 'active').order('target_date'),
    api.from('xp_transactions').select('amount'),
    api.from('coin_transactions').select('amount'),
  ])
  const error = habitResult.error ?? completionResult.error ?? goalResult.error ?? xpResult.error ?? coinResult.error
  if (error) throw error
  const habits = (habitResult.data ?? []).map(habitFromRow)
  const completions = (completionResult.data ?? []).map((row: any) => ({ id: row.id, habitId: row.habit_id, localDate: row.local_date, completedAt: row.completed_at, note: row.note, xpTransactionId: '', xpAwarded: row.xp_awarded, undoneAt: row.undone_at ?? undefined }))
  const weekly: HabitDay[] = lastDays(7, today).map(date => {
    const key = localDateKey(date)
    const scheduled = habits.filter(habit => isScheduled(habit.weekdays, habit.frequency, date)).length
    const completed = completions.filter(item => item.localDate === key && !item.undoneAt).length
    return { date: key, scheduled, completed, percent: scheduled ? Math.round(completed / scheduled * 100) : 0 }
  })
  return { habits, completions, goals: (goalResult.data ?? []).map(goalFromRow), xp: (xpResult.data ?? []).reduce((sum: number, row: any) => sum + row.amount, 0), coins: (coinResult.data ?? []).reduce((sum: number, row: any) => sum + row.amount, 0), today: todayKey, weekly }
}

export async function remoteSaveHabit(input: Omit<Habit, 'id' | 'active' | 'createdAt'>, habitId?: string) {
  const api = client()
  const user = (await api.auth.getUser()).data.user
  if (!user) throw new Error('Please sign in again to continue.')
  const row = { user_id: user.id, name: input.name, description: input.description, category: input.category, color: input.color, priority: input.priority, frequency: input.frequency, weekdays: input.weekdays, scheduled_time: input.scheduledTime, xp_reward: input.xpReward }
  const result = habitId ? await api.from('habits').update(row).eq('id', habitId).select().single() : await api.from('habits').insert(row).select().single()
  if (result.error) throw result.error
  return habitFromRow(result.data)
}

export async function remoteArchiveHabit(habitId: string) {
  const { error } = await client().from('habits').update({ active: false }).eq('id', habitId)
  if (error) throw error
}

export async function remoteToggleCompletion(habitId: string, date = new Date(), note = '') {
  const current = await remoteCompletionState(habitId, date)
  return remoteSetHabitCompletion(habitId, !current, date, note)
}

export async function remoteSetHabitCompletion(habitId: string, completed: boolean, date = new Date(), note = '') {
  const api = client()
  const key = localDateKey(date)
  const { data, error } = await api.from('habit_completions').select('id,undone_at').eq('habit_id', habitId).eq('local_date', key).maybeSingle()
  if (error) throw error
  if (data && !data.undone_at && !completed) {
    const result = await api.rpc('undo_habit_completion', { p_habit_id: habitId, p_local_date: key })
    if (result.error) throw result.error
    return { completed: false, rewarded: false }
  }
  if (data && !data.undone_at && completed) return { completed: true, rewarded: false }
  if (data?.undone_at) {
    if (!completed) return { completed: false, rewarded: false }
    const result = await api.rpc('restore_habit_completion', { p_habit_id: habitId, p_local_date: key })
    if (result.error) throw result.error
    return { completed: Boolean(result.data), rewarded: false }
  }
  if (!completed) return { completed: false, rewarded: false }
  const result = await api.rpc('complete_habit', { p_habit_id: habitId, p_local_date: key, p_note: note })
  if (result.error) throw result.error
  return { completed: true, rewarded: Boolean(result.data?.rewarded) }
}

export async function remoteCompletionState(habitId: string, date: Date) {
  const { data, error } = await client().from('habit_completions').select('undone_at').eq('habit_id', habitId).eq('local_date', localDateKey(date)).maybeSingle()
  if (error) throw error
  return Boolean(data && !data.undone_at)
}

export async function remoteSaveGoal(input: Omit<Goal, 'id' | 'status' | 'createdAt' | 'completedAt' | 'xpReward' | 'coinReward'>, goalId?: string) {
  const api = client()
  const user = (await api.auth.getUser()).data.user
  if (!user) throw new Error('Please sign in again to continue.')
  const rewards = goalRewards(input.type)
  const row = { user_id: user.id, title: input.title, description: input.description, category: input.category, goal_type: input.type, target_date: input.targetDate, priority: input.priority, xp_reward: rewards.xpReward, coin_reward: rewards.coinReward }
  const result = goalId ? await api.from('goals').update(row).eq('id', goalId).select().single() : await api.from('goals').insert(row).select().single()
  if (result.error) throw result.error
  return goalFromRow(result.data)
}

export async function remoteCompleteGoal(goalId: string) {
  const { data, error } = await client().rpc('complete_goal', { p_goal_id: goalId })
  if (error) throw error
  return Boolean(data)
}

export async function remoteArchiveGoal(goalId: string) {
  const { error } = await client().from('goals').update({ status: 'archived' }).eq('id', goalId).eq('status', 'active')
  if (error) throw error
}

export async function remoteListGoals() {
  const { data, error } = await client().from('goals').select('*').order('target_date')
  if (error) throw error
  return (data ?? []).map(goalFromRow)
}

export async function remoteListGoalMilestones(goalId: string): Promise<GoalMilestone[]> {
  const { data, error } = await client().from('goal_milestones').select('*').eq('goal_id', goalId).order('sort_order')
  if (error) throw error
  return (data ?? []).map((row: any) => ({ id: row.id, goalId: row.goal_id, title: row.title, order: row.sort_order, completedAt: row.completed_at ?? undefined }))
}

export async function remoteSaveGoalMilestone(goalId: string, title: string) {
  const api = client()
  const user = (await api.auth.getUser()).data.user
  if (!user) throw new Error('Please sign in again to continue.')
  const milestones = await remoteListGoalMilestones(goalId)
  const { data, error } = await api.from('goal_milestones').insert({ user_id: user.id, goal_id: goalId, title: title.trim(), sort_order: milestones.length }).select().single()
  if (error) throw error
  return { id: data.id, goalId: data.goal_id, title: data.title, order: data.sort_order, completedAt: data.completed_at ?? undefined }
}

export async function remoteCompleteGoalMilestone(milestoneId: string) {
  const api = client()
  const { data, error } = await api.from('goal_milestones').select('completed_at').eq('id', milestoneId).single()
  if (error) throw error
  const { error: updateError } = await api.from('goal_milestones').update({ completed_at: data.completed_at ? null : new Date().toISOString() }).eq('id', milestoneId)
  if (updateError) throw updateError
}

export async function remoteListHistory() {
  const api = client()
  const [completionResult, habitResult] = await Promise.all([api.from('habit_completions').select('*').order('completed_at', { ascending: false }), api.from('habits').select('id,name,category,color')])
  if (completionResult.error) throw completionResult.error
  if (habitResult.error) throw habitResult.error
  return (completionResult.data ?? []).map((row: any) => ({ id: row.id, habitId: row.habit_id, localDate: row.local_date, completedAt: row.completed_at, note: row.note, xpTransactionId: '', xpAwarded: row.xp_awarded, undoneAt: row.undone_at ?? undefined, habit: (habitResult.data ?? []).find((habit: any) => habit.id === row.habit_id) }))
}

export async function remoteListRewards() {
  const { data, error } = await client().from('rewards').select('*').eq('active', true).order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map(rewardFromRow)
}

export async function remoteSaveReward(input: Omit<Reward, 'id' | 'active' | 'createdAt'>) {
  const user = (await client().auth.getUser()).data.user
  if (!user) throw new Error('Please sign in again to continue.')
  const { data, error } = await client().from('rewards').insert({ user_id: user.id, name: input.name, description: input.description, category: input.category, coin_cost: input.coinCost }).select().single()
  if (error) throw error
  return rewardFromRow(data)
}

export async function remoteRedeemReward(rewardId: string, idempotencyKey: string) {
  const { data, error } = await client().rpc('redeem_reward', { p_reward_id: rewardId, p_idempotency_key: idempotencyKey })
  if (error) throw error
  return data
}

export async function remoteListRedemptions() {
  const { data, error } = await client().from('reward_redemptions').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map((row: any) => ({ id: row.id, rewardId: row.reward_id ?? '', rewardName: row.reward_name, coinCost: row.coin_cost, createdAt: row.created_at, ledgerId: '' }))
}

export async function remoteListAchievements() {
  const api = client()
  const [catalog, earned] = await Promise.all([api.from('achievements').select('*').order('name'), api.from('user_achievements').select('*')])
  if (catalog.error) throw catalog.error
  if (earned.error) throw earned.error
  return (catalog.data ?? []).map((item: any) => {
    const unlocked = (earned.data ?? []).find((record: any) => record.achievement_id === item.id)
    return { id: item.id, code: item.code, name: item.name, description: item.description, xpReward: item.xp_reward, coinReward: item.coin_reward, unlockedAt: unlocked?.unlocked_at }
  })
}

export async function remoteBalances() {
  const api = client()
  const [xpResult, coinResult] = await Promise.all([api.from('xp_transactions').select('amount'), api.from('coin_transactions').select('amount')])
  if (xpResult.error) throw xpResult.error
  if (coinResult.error) throw coinResult.error
  const xp = (xpResult.data ?? []).reduce((total: number, row: any) => total + row.amount, 0)
  const coins = (coinResult.data ?? []).reduce((total: number, row: any) => total + row.amount, 0)
  return { xp, coins, progression: progression(xp) }
}

export async function remoteExport() {
  const api = client()
  const tables = ['profiles', 'habits', 'habit_completions', 'goals', 'goal_milestones', 'routines', 'routine_items', 'xp_transactions', 'coin_transactions', 'rewards', 'reward_redemptions'] as const
  const records = await Promise.all(tables.map(async table => {
    const { data, error } = await api.from(table).select('*')
    if (error) throw error
    return [table, data]
  }))
  return { version: 1, exportedAt: new Date().toISOString(), ...Object.fromEntries(records) }
}

export async function remoteListRoutines() {
  const api = client()
  const [routineResult, itemResult] = await Promise.all([api.from('routines').select('*').eq('active', true).order('created_at'), api.from('routine_items').select('*').order('starts_at')])
  if (routineResult.error) throw routineResult.error
  if (itemResult.error) throw itemResult.error
  return (routineResult.data ?? []).map((routine: any) => ({ id: routine.id, name: routine.name, weekdays: routine.weekdays ?? [], active: routine.active, createdAt: routine.created_at, items: (itemResult.data ?? []).filter((item: any) => item.routine_id === routine.id).map((item: any) => ({ id: item.id, routineId: item.routine_id, habitId: item.habit_id ?? undefined, title: item.title, startTime: String(item.starts_at).slice(0, 5), endTime: String(item.ends_at).slice(0, 5), order: item.sort_order, createdAt: item.created_at })) }))
}

export async function remoteSaveRoutine(input: { name: string; weekdays: number[] }, routineId?: string) {
  const user = (await client().auth.getUser()).data.user
  if (!user) throw new Error('Please sign in again to continue.')
  const result = routineId ? await client().from('routines').update({ name: input.name, weekdays: input.weekdays }).eq('id', routineId).select().single() : await client().from('routines').insert({ user_id: user.id, name: input.name, weekdays: input.weekdays }).select().single()
  if (result.error) throw result.error
  return { id: result.data.id, name: result.data.name, weekdays: result.data.weekdays ?? [], active: result.data.active, createdAt: result.data.created_at }
}

export async function remoteArchiveRoutine(routineId: string) {
  const { error } = await client().from('routines').update({ active: false }).eq('id', routineId)
  if (error) throw error
}

export async function remoteSaveRoutineItem(input: { routineId: string; title: string; startTime: string; endTime: string; habitId?: string }, itemId?: string) {
  const api = client()
  const user = (await api.auth.getUser()).data.user
  if (!user) throw new Error('Please sign in again to continue.')
  const row = { user_id: user.id, routine_id: input.routineId, title: input.title, starts_at: input.startTime, ends_at: input.endTime, habit_id: input.habitId ?? null }
  const result = itemId ? await api.from('routine_items').update(row).eq('id', itemId).select().single() : await api.from('routine_items').insert(row).select().single()
  if (result.error) throw result.error
  return { id: result.data.id, routineId: result.data.routine_id, habitId: result.data.habit_id ?? undefined, title: result.data.title, startTime: String(result.data.starts_at).slice(0, 5), endTime: String(result.data.ends_at).slice(0, 5), order: result.data.sort_order, createdAt: result.data.created_at }
}

export async function remoteDeleteRoutineItem(itemId: string) {
  const { error } = await client().from('routine_items').delete().eq('id', itemId)
  if (error) throw error
}

export async function remoteRoutineCompletionsForToday() {
  const { data, error } = await client().from('routine_completions').select('*').eq('local_date', localDateKey())
  if (error) throw error
  return (data ?? []).map((row: any) => ({ id: row.id, routineItemId: row.routine_item_id, localDate: row.local_date, completedAt: row.completed_at }))
}

export async function remoteToggleRoutineCompletion(itemId: string) {
  const api = client()
  const today = localDateKey()
  const existing = await api.from('routine_completions').select('id').eq('routine_item_id', itemId).eq('local_date', today).maybeSingle()
  if (existing.error) throw existing.error
  if (existing.data) {
    const result = await api.from('routine_completions').delete().eq('id', existing.data.id)
    if (result.error) throw result.error
    return false
  }
  const user = (await api.auth.getUser()).data.user
  if (!user) throw new Error('Please sign in again to continue.')
  const result = await api.from('routine_completions').insert({ user_id: user.id, routine_item_id: itemId, local_date: today })
  if (result.error) throw result.error
  return true
}
