import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Archive, Check, Clock3, Flame, History, Plus, Repeat2, X } from 'lucide-react'
import { Modal } from '../../components/Modal'
import { useAsyncAction } from '../../hooks/useAsyncAction'
import { localDateKey } from '../../lib/date'
import { currentStreak } from '../../lib/streaks'
import { archiveHabit, getDashboard, listHistory, saveHabit, setHabitCompletion } from '../../services/repository'
import type { Habit, HabitCompletion, HabitFrequency, Priority } from '../../types/domain'

const weekdays = [{ label: 'S', value: 0 }, { label: 'M', value: 1 }, { label: 'T', value: 2 }, { label: 'W', value: 3 }, { label: 'T', value: 4 }, { label: 'F', value: 5 }, { label: 'S', value: 6 }]
const blankHabit = { name: '', description: '', category: 'Health', color: '#a68af5', priority: 'medium' as Priority, frequency: 'daily' as HabitFrequency, weekdays: [1, 2, 3, 4, 5, 6, 0], scheduledTime: '09:00', xpReward: 10 }

export function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([])
  const [completions, setCompletions] = useState<HabitCompletion[]>([])
  const [history, setHistory] = useState<Awaited<ReturnType<typeof listHistory>>>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [tab, setTab] = useState<'today' | 'history'>('today')
  const [form, setForm] = useState(blankHabit)
  const action = useAsyncAction()
  const today = new Date()
  const todayKey = localDateKey(today)
  const refresh = useCallback(async () => {
    const [data, items] = await Promise.all([getDashboard(), listHistory()])
    setHabits(data.habits)
    setCompletions(data.completions)
    setHistory(items)
    setLoading(false)
  }, [])
  useEffect(() => { void refresh().catch(() => setLoading(false)) }, [refresh])
  const completed = useMemo(() => new Set(completions.filter(item => item.localDate === todayKey && !item.undoneAt).map(item => item.habitId)), [completions, todayKey])
  const streak = currentStreak(habits, completions)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const done = await action.run(async () => { await saveHabit(form); await refresh(); setShowCreate(false); setForm(blankHabit) })
    if (!done) return
  }

  async function toggle(habit: Habit) {
    await action.run(async () => { await setHabitCompletion(habit.id, !completed.has(habit.id)); await refresh() })
  }

  async function archive(habit: Habit) {
    if (!window.confirm(`Archive “${habit.name}”? Its history will be kept.`)) return
    await action.run(async () => { await archiveHabit(habit.id); await refresh() })
  }

  return <section className="page-wrap feature-page"><header className="page-heading feature-heading"><div><p className="eyebrow">SHOW UP, REPEAT</p><h1>Habits</h1><p className="page-subtitle">Build evidence that you can trust yourself.</p></div><button className="button-primary" onClick={() => setShowCreate(true)}><Plus size={15} /> Add habit</button></header>
    <div className="stat-strip"><div><span><Check size={15} /></span><b>{completed.size}<small>completed today</small></b></div><div><span className="warm"><Flame size={15} /></span><b>{streak}<small>day consistency streak</small></b></div><div><span><Repeat2 size={15} /></span><b>{habits.length}<small>active habits</small></b></div></div>
    <div className="tab-row"><button className={tab === 'today' ? 'selected' : ''} onClick={() => setTab('today')}>Today <span>{habits.length}</span></button><button className={tab === 'history' ? 'selected' : ''} onClick={() => setTab('history')}><History size={14} /> History</button></div>
    {action.error && <div className="inline-error" role="alert">{action.error}</div>}
    {loading ? <div className="loading-skeleton" /> : tab === 'today' ? habits.length ? <div className="habit-list">{habits.map(habit => { const checked = completed.has(habit.id); return <article className={`habit-row${checked ? ' completed' : ''}`} key={habit.id}><button className="habit-check" disabled={action.busy} aria-label={`${checked ? 'Undo' : 'Complete'} ${habit.name}`} onClick={() => void toggle(habit)}>{checked && <Check size={15} />}</button><div className="habit-color" style={{ background: habit.color }} /><div className="habit-copy"><h2>{habit.name}</h2><p>{habit.category} <i>·</i> {habit.priority} priority {habit.description && <> <i>·</i> {habit.description}</>}</p></div><div className="habit-meta"><span><Clock3 size={13} /> {habit.scheduledTime}</span><b>+{habit.xpReward} XP</b><button onClick={() => void archive(habit)} aria-label={`Archive ${habit.name}`}><Archive size={14} /></button></div></article> })}</div> : <div className="empty-panel feature-empty"><span className="empty-icon"><Plus size={17} /></span><h2>Start with one promise.</h2><p>Make it small enough to keep, then let consistency do its work.</p><button className="button-primary" onClick={() => setShowCreate(true)}><Plus size={15} /> Create your first habit</button></div> : <div className="history-list">{history.length ? history.map(item => <article className={`history-row${item.undoneAt ? ' undone' : ''}`} key={item.id}><span className="history-check">{item.undoneAt ? <X size={14} /> : <Check size={14} />}</span><div><b>{item.habit?.name ?? 'Habit'}</b><small>{item.localDate}{item.note ? ` · ${item.note}` : ''}</small></div><strong>{item.undoneAt ? 'Undone' : 'Completed'}</strong></article>) : <div className="empty-panel feature-empty"><span className="empty-icon"><History size={17} /></span><h2>Your history starts here.</h2><p>Every kept promise will appear here.</p></div>}</div>}
    {showCreate && <Modal title="Create a habit" onClose={() => setShowCreate(false)} onSubmit={submit} submitLabel={action.busy ? 'Saving…' : 'Save habit'}><label className="form-field">Habit name<input autoFocus required maxLength={80} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="Read for 20 minutes" /></label><label className="form-field">What will this help you do?<textarea maxLength={500} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} placeholder="A little context, if useful" /></label><div className="form-grid"><label className="form-field">Category<select value={form.category} onChange={event => setForm({ ...form, category: event.target.value })}>{['Education', 'Health', 'Fitness', 'Productivity', 'Personal Development', 'Career', 'Spirituality', 'Other'].map(item => <option key={item}>{item}</option>)}</select></label><label className="form-field">Priority<select value={form.priority} onChange={event => setForm({ ...form, priority: event.target.value as Priority })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label><label className="form-field">Repeat<select value={form.frequency} onChange={event => setForm({ ...form, frequency: event.target.value as HabitFrequency })}><option value="daily">Every day</option><option value="weekdays">Weekdays</option><option value="weekends">Weekends</option><option value="custom">Selected days</option></select></label><label className="form-field">Reminder time<input type="time" value={form.scheduledTime} onChange={event => setForm({ ...form, scheduledTime: event.target.value })} /></label></div>{form.frequency === 'custom' && <div className="weekday-picker" aria-label="Choose scheduled weekdays">{weekdays.map(day => <button type="button" className={form.weekdays.includes(day.value) ? 'picked' : ''} key={day.value} aria-pressed={form.weekdays.includes(day.value)} onClick={() => setForm({ ...form, weekdays: form.weekdays.includes(day.value) ? form.weekdays.filter(value => value !== day.value) : [...form.weekdays, day.value] })}>{day.label}</button>)}</div>}<div className="form-grid reward-fields"><label className="form-field">XP reward<input type="number" min="1" max="100" value={form.xpReward} onChange={event => setForm({ ...form, xpReward: Number(event.target.value) })} /></label><label className="form-field">Card color<input type="color" value={form.color} onChange={event => setForm({ ...form, color: event.target.value })} /></label></div></Modal>}
  </section>
}
