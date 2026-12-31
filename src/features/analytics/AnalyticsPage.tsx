import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, CalendarCheck, Flame, Zap } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getDashboard, listHistory, listGoals } from '../../services/repository'
import { isScheduled, lastDays, localDateKey } from '../../lib/date'
import type { Goal, Habit, HabitCompletion } from '../../types/domain'

type Range = 7 | 30 | 90
const dateLabel = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export function AnalyticsPage() {
  const [range, setRange] = useState<Range>(30)
  const [habits, setHabits] = useState<Habit[]>([])
  const [history, setHistory] = useState<Awaited<ReturnType<typeof listHistory>>>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [xp, setXp] = useState(0)
  const [loading, setLoading] = useState(true)
  const refresh = useCallback(async () => {
    const [dashboard, records, goalRecords] = await Promise.all([getDashboard(), listHistory(), listGoals()])
    setHabits(dashboard.habits)
    setHistory(records)
    setGoals(goalRecords)
    setXp(dashboard.xp)
    setLoading(false)
  }, [])
  useEffect(() => { void refresh().catch(() => setLoading(false)) }, [refresh])
  const records = history as (HabitCompletion & { habit?: { category?: string } })[]
  const { chart, categories, completedCount, average, missed, bestDay } = useMemo(() => {
    const days = lastDays(range)
    const items = days.map(date => {
      const key = localDateKey(date)
      const scheduled = habits.filter(habit => isScheduled(habit.weekdays, habit.frequency, date)).length
      const completed = records.filter(item => item.localDate === key && !item.undoneAt).length
      return { date: key, label: range === 7 ? date.toLocaleDateString(undefined, { weekday: 'short' }) : dateLabel(key), percent: scheduled ? Math.round(completed / scheduled * 100) : 0, completed, scheduled }
    })
    const scheduledDays = items.filter(day => day.scheduled > 0)
    const completedTotal = items.reduce((sum, day) => sum + day.completed, 0)
    const scheduledTotal = items.reduce((sum, day) => sum + day.scheduled, 0)
    const categoryMap = new Map<string, number>()
    for (const record of records) {
      if (!record.undoneAt && record.localDate >= (days[0] ? localDateKey(days[0]) : '')) {
        const category = record.habit?.category ?? 'Other'
        categoryMap.set(category, (categoryMap.get(category) ?? 0) + 1)
      }
    }
    const cats = [...categoryMap].map(([category, value]) => ({ category, completed: value })).sort((a, b) => b.completed - a.completed)
    return { chart: items, categories: cats, completedCount: completedTotal, average: scheduledDays.length ? Math.round(scheduledDays.reduce((sum, day) => sum + day.percent, 0) / scheduledDays.length) : 0, missed: Math.max(0, scheduledTotal - completedTotal), bestDay: [...scheduledDays].sort((a, b) => b.percent - a.percent)[0]?.label ?? '—' }
  }, [habits, range, records])
  const completedGoals = goals.filter(goal => goal.status === 'completed').length

  if (loading) return <section className="page-wrap feature-page"><div className="loading-skeleton" /></section>
  if (!history.length && !habits.length && !goals.length) return <section className="page-wrap feature-page"><header className="page-heading"><p className="eyebrow">LEARN FROM YOUR REPS</p><h1>Analytics</h1><p className="page-subtitle">Your actual activity, turned into useful signals.</p></header><div className="empty-panel feature-empty"><span className="empty-icon"><Activity size={17} /></span><h2>The picture starts with one day.</h2><p>Once you create habits and log activity, trends will appear here. No placeholder stats, promise.</p></div></section>

  return <section className="page-wrap feature-page"><header className="page-heading feature-heading"><div><p className="eyebrow">LEARN FROM YOUR REPS</p><h1>Analytics</h1><p className="page-subtitle">Trends from your logged activity. No made-up numbers.</p></div><div className="range-tabs">{([7, 30, 90] as const).map(value => <button className={range === value ? 'active' : ''} key={value} onClick={() => setRange(value)}>Last {value} days</button>)}</div></header><div className="analytics-metrics"><article><span><CalendarCheck size={15} /></span><small>COMPLETED</small><b>{completedCount}</b><i>in the selected range</i></article><article><span><Activity size={15} /></span><small>CONSISTENCY</small><b>{average}%</b><i>average scheduled-day rate</i></article><article><span className="warning"><Flame size={15} /></span><small>MISSED</small><b>{missed}</b><i>scheduled occurrences</i></article><article><span className="gold"><Zap size={15} /></span><small>XP EARNED</small><b>{xp.toLocaleString()}</b><i>all-time ledger total</i></article></div><div className="analytics-grid"><article className="panel analytics-chart"><header><div><p className="eyebrow">DAILY CONSISTENCY</p><h2>Completion rate</h2></div><span className="chart-legend"><i /> Scheduled habits</span></header><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chart} margin={{ top: 12, right: 8, left: -24, bottom: 0 }}><defs><linearGradient id="analyticsFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#aa91f7" stopOpacity={0.25} /><stop offset="100%" stopColor="#aa91f7" stopOpacity={0.01} /></linearGradient></defs><CartesianGrid stroke="#26262c" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#7d7c87', fontSize: 10 }} interval={range === 90 ? 13 : range === 30 ? 4 : 0} /><YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: '#777', fontSize: 9 }} tickFormatter={value => `${value}%`} /><Tooltip contentStyle={{ background: '#202025', border: '1px solid #34343c', borderRadius: 9, fontSize: 11 }} formatter={(value, _name, item) => [`${value}% · ${item.payload.completed}/${item.payload.scheduled}`, 'Completion']} /><Area type="monotone" dataKey="percent" stroke="#ad95f7" strokeWidth={2} fill="url(#analyticsFill)" activeDot={{ r: 4 }} /></AreaChart></ResponsiveContainer></div></article><article className="panel category-chart"><header><div><p className="eyebrow">WHERE THE WORK GOES</p><h2>By category</h2></div></header>{categories.length ? <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={categories} layout="vertical" margin={{ top: 12, right: 15, left: 8, bottom: 0 }}><CartesianGrid stroke="#26262c" strokeDasharray="3 5" horizontal={false} /><XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: '#777', fontSize: 9 }} allowDecimals={false} /><YAxis type="category" dataKey="category" axisLine={false} tickLine={false} tick={{ fill: '#a5a3ad', fontSize: 9 }} width={105} /><Tooltip contentStyle={{ background: '#202025', border: '1px solid #34343c', borderRadius: 9, fontSize: 11 }} /><Bar dataKey="completed" fill="#7cc9a1" radius={[0, 5, 5, 0]} /></BarChart></ResponsiveContainer></div> : <div className="chart-empty-state">Complete an activity to see your category split.</div>}</article></div><div className="analytics-footnotes"><span>Best-performing day <b>{bestDay}</b></span><span>Goals completed <b>{completedGoals}</b></span></div></section>
}
