import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Check, Flame, Plus, Sparkles, Sun, Trophy, Zap } from 'lucide-react'
import profileAvatar from '../../../design-references/stitch_dayforge_habit_tracker/dayforge_dashboard/images/image_1.png'
import { completeGoal, getDashboard, getProfileName, setHabitCompletion } from '../../services/repository'
import { isScheduled, localDateKey } from '../../lib/date'
import { currentStreak, longestStreak } from '../../lib/streaks'
import { progression } from '../../lib/progression'
import { useAsyncAction } from '../../hooks/useAsyncAction'
import type { DashboardData } from '../../types/domain'

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [name, setName] = useState('Hashir')
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const action = useAsyncAction()
  const today = new Date()
  const dateKey = localDateKey(today)
  const refresh = useCallback(async () => {
    const [dashboard, profileName] = await Promise.all([getDashboard(), getProfileName()])
    setData(dashboard)
    setName(profileName)
    setLoadError('')
    setLoading(false)
  }, [])
  useEffect(() => { void refresh().catch(error => { setLoadError(error instanceof Error ? error.message : 'Your dashboard could not load.'); setLoading(false) }) }, [refresh])
  const hour = today.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const date = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(today)
  const scheduledHabits = useMemo(() => (data?.habits ?? []).filter(habit => isScheduled(habit.weekdays, habit.frequency, today)), [data, dateKey])
  const completedIds = useMemo(() => new Set((data?.completions ?? []).filter(item => item.localDate === dateKey && !item.undoneAt).map(item => item.habitId)), [data, dateKey])
  const completedToday = scheduledHabits.filter(habit => completedIds.has(habit.id)).length
  const percent = scheduledHabits.length ? Math.round(completedToday / scheduledHabits.length * 100) : 0
  const current = data ? currentStreak(data.habits, data.completions, today) : 0
  const best = data ? longestStreak(data.habits, data.completions, today) : 0
  const level = progression(data?.xp ?? 0)
  const xpToday = (data?.completions ?? []).filter(item => item.localDate === dateKey && !item.undoneAt).reduce((sum, item) => sum + (item.xpAwarded ?? data?.habits.find(habit => habit.id === item.habitId)?.xpReward ?? 0), 0)
  const weeklyAverage = data?.weekly.filter(day => day.scheduled > 0).length
    ? Math.round((data?.weekly.filter(day => day.scheduled > 0).reduce((sum, day) => sum + day.percent, 0) ?? 0) / (data?.weekly.filter(day => day.scheduled > 0).length ?? 1))
    : 0

  async function toggle(habitId: string) {
    await action.run(async () => { await setHabitCompletion(habitId, !completedIds.has(habitId)); await refresh() })
  }

  async function finishGoal(goalId: string) {
    await action.run(async () => { await completeGoal(goalId); await refresh() })
  }

  if (loading) return <div className="page-wrap dashboard-page"><div className="loading-skeleton dashboard-loading" /></div>
  if (!data || loadError) return <div className="page-wrap dashboard-page"><div className="dashboard-error" role="alert"><h1>We couldn’t load your forge.</h1><p>{loadError || 'Please try again.'}</p><button className="button-primary" onClick={() => { setLoading(true); void refresh().catch(error => { setLoadError(error.message); setLoading(false) }) }}>Try again</button></div></div>

  return <div className="page-wrap dashboard-page">
    <header className="stitch-dashboard-header"><div><h1>{greeting}, {name} <Sun aria-hidden="true" /></h1><p>Make today count, one small step at a time.</p></div><div className="stitch-dashboard-date"><CalendarDays size={17} /><span>{date}</span><img src={profileAvatar} alt="" /></div></header>
    {action.error && <div className="inline-error" role="alert">{action.error}</div>}
    <div className="stitch-dashboard-grid">
      <main className="stitch-dashboard-main">
        <section className="stitch-progress-hero"><div className="stitch-ring"><svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="30" /><circle className="stitch-ring-value" cx="36" cy="36" r="30" style={{ strokeDasharray: 188.5, strokeDashoffset: 188.5 * (1 - percent / 100) }} /></svg><strong>{percent}%</strong></div><div className="stitch-hero-copy"><span>Today’s Progress</span><h2>{completedToday} of {scheduledHabits.length} habits completed</h2><p>{scheduledHabits.length ? 'You’re making wonderful progress!' : 'Start with one small promise. You’re making room for progress.'}</p><Link className="stitch-continue" to="/routines">Continue Routine <ArrowRight size={15} /></Link><small className="stitch-xp-pill"><Zap size={14} /> +{xpToday} XP earned today</small></div><span className="stitch-hero-art" aria-hidden="true" /></section>
        <section className="stitch-daily-habits"><header><div><h2>Daily Habits</h2><p>Tap any habit to log completion and collect XP</p></div><Link to="/habits">View all</Link></header>{scheduledHabits.length ? <div className="stitch-habit-list">{scheduledHabits.slice(0, 8).map((habit, index) => { const checked = completedIds.has(habit.id); return <article className={`stitch-habit-card${checked ? ' is-complete' : ''}`} data-tone={index % 5} key={habit.id}><span className="stitch-habit-icon">{index % 3 === 0 ? <Trophy size={19} /> : index % 3 === 1 ? <Zap size={19} /> : <Sparkles size={19} />}</span><div className="stitch-habit-copy"><b>{habit.name}</b><small>{habit.scheduledTime} · {habit.category}</small></div><span className="stitch-habit-xp">+{habit.xpReward} XP</span><button className="stitch-habit-check" disabled={action.busy} aria-label={`${checked ? 'Undo' : 'Complete'} ${habit.name}`} onClick={() => void toggle(habit.id)}>{checked && <Check size={17} />}</button></article> })}</div> : <div className="stitch-empty-habits"><Sparkles size={20} /><div><b>No habits scheduled today</b><p>Add a small, repeatable action to get started.</p></div><Link to="/habits" aria-label="Add a habit"><Plus size={17} /></Link></div>}</section>
      </main>
      <aside className="stitch-dashboard-rail">
        <article className="stitch-rail-card stitch-streak-card"><div className="stitch-rail-card-head"><div><small>Current Streak</small><strong>{current} {current === 1 ? 'Day' : 'Days'}</strong></div><span><Flame size={20} /></span></div><div className="stitch-level"><span>Level {level.level} · {level.name}</span><b>{data.xp.toLocaleString()} / {level.nextLevelXp.toLocaleString()} XP</b></div><div className="stitch-level-track"><i style={{ width: `${level.progress * 100}%` }} /></div><small className="stitch-best">Personal best: {best} {best === 1 ? 'day' : 'days'}</small></article>
        <article className="stitch-rail-card stitch-week-card"><header><h2>Weekly Consistency</h2><b>{weeklyAverage}%</b></header><div className="stitch-week-bars">{data.weekly.map((day, index) => <div key={day.date} title={`${day.date}: ${day.completed}/${day.scheduled}`}><i className={day.percent === 100 && day.scheduled > 0 ? 'full' : day.percent > 0 ? 'partial' : ''} style={{ height: `${Math.max(day.scheduled ? day.percent : 0, 8)}%` }} /><span>{new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'narrow' })}</span>{index === data.weekly.length - 1 && <b>{day.percent}%</b>}</div>)}</div></article>
        <article className="stitch-rail-card stitch-next-card"><header><h2>Keep building</h2><Link to="/goals">Goals <ArrowRight size={13} /></Link></header>{data.goals.filter(goal => goal.status === 'active').slice(0, 2).map(goal => <div className="stitch-goal-preview" key={goal.id}><span><b>{goal.title}</b><small>Due {new Date(`${goal.targetDate}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small></span><button className="stitch-goal-complete" disabled={action.busy} onClick={() => void finishGoal(goal.id)}><Check size={14} /> Complete</button></div>)}{!data.goals.some(goal => goal.status === 'active') && <p className="stitch-no-goals">No active goals yet. Add one meaningful next step.</p>}</article>
      </aside>
    </div>
    <footer className="stitch-dashboard-footer">Small steps. Beautiful progress.<span>DAYFORGE · {today.getFullYear()}</span></footer>
  </div>
}
