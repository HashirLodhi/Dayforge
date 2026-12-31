import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Check, Pencil, Plus, Timer, Trash2 } from 'lucide-react'
import { Modal } from '../../components/Modal'
import { useAsyncAction } from '../../hooks/useAsyncAction'
import { getDashboard, listRoutines, saveRoutine, saveRoutineItem, archiveRoutine, deleteRoutineItem, routineCompletionsForToday, toggleRoutineCompletion } from '../../services/repository'
import type { Habit, Routine, RoutineCompletion, RoutineItem } from '../../types/domain'

const dayOptions = [{ label: 'S', value: 0 }, { label: 'M', value: 1 }, { label: 'T', value: 2 }, { label: 'W', value: 3 }, { label: 'T', value: 4 }, { label: 'F', value: 5 }, { label: 'S', value: 6 }]
type RoutineWithItems = Routine & { items: RoutineItem[] }

export function RoutinesPage() {
  const [routines, setRoutines] = useState<RoutineWithItems[]>([])
  const [habits, setHabits] = useState<Habit[]>([])
  const [completed, setCompleted] = useState<RoutineCompletion[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<'routine' | 'item' | null>(null)
  const [editing, setEditing] = useState<RoutineWithItems | null>(null)
  const [routineName, setRoutineName] = useState('')
  const [routineDays, setRoutineDays] = useState([0, 1, 2, 3, 4, 5, 6])
  const [itemForm, setItemForm] = useState({ routineId: '', title: '', startTime: '08:00', endTime: '08:30', habitId: '' })
  const [overlapWarning, setOverlapWarning] = useState('')
  const [overlapConfirmed, setOverlapConfirmed] = useState(false)
  const action = useAsyncAction()
  const today = new Date()

  const refresh = useCallback(async () => {
    const [items, activity, completedItems] = await Promise.all([listRoutines(), getDashboard(), routineCompletionsForToday()])
    setRoutines(items as RoutineWithItems[])
    setHabits(activity.habits)
    setCompleted(completedItems)
    setLoading(false)
  }, [])
  useEffect(() => { void refresh().catch(() => setLoading(false)) }, [refresh])

  const allItems = useMemo(() => routines.flatMap(routine => routine.items.map(item => ({ ...item, routineName: routine.name, weekdays: routine.weekdays }))).sort((a, b) => a.startTime.localeCompare(b.startTime)), [routines])
  const todayRoutines = routines.filter(routine => routine.weekdays.includes(today.getDay()))
  const todayItemIds = new Set(todayRoutines.flatMap(routine => routine.items.map(item => item.id)))
  const doneIds = new Set(completed.map(item => item.routineItemId).filter(itemId => todayItemIds.has(itemId)))
  const todayItems = allItems.filter(item => todayItemIds.has(item.id))
  const nextItem = todayItems.find(item => !doneIds.has(item.id) && item.startTime >= today.toTimeString().slice(0, 5))
  const progress = todayItems.length ? Math.round(doneIds.size / todayItems.length * 100) : 0

  async function submitRoutine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await action.run(async () => {
      await saveRoutine({ name: routineName, weekdays: routineDays }, editing?.id)
      await refresh()
      setModal(null)
      setEditing(null)
    })
  }

  async function submitItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const start = Number(itemForm.startTime.replace(':', ''))
    const end = Number(itemForm.endTime.replace(':', ''))
    if (start >= end) {
      action.setError('End time must be later than start time on the same day.')
      return
    }
    const selectedRoutine = routines.find(routine => routine.id === itemForm.routineId)
    const conflict = selectedRoutine?.items.find(item => Number(item.startTime.replace(':', '')) < end && Number(item.endTime.replace(':', '')) > start)
    if (conflict && !overlapConfirmed) {
      setOverlapWarning(`This overlaps "${conflict.title}". Save anyway?`)
      return
    }
    await action.run(async () => {
      await saveRoutineItem({ ...itemForm, habitId: itemForm.habitId || undefined })
      await refresh()
      setModal(null)
      setOverlapWarning('')
      setOverlapConfirmed(false)
      setItemForm({ routineId: routines[0]?.id ?? '', title: '', startTime: '08:00', endTime: '08:30', habitId: '' })
    })
  }

  function openRoutine(routine?: RoutineWithItems) {
    setEditing(routine ?? null)
    setRoutineName(routine?.name ?? '')
    setRoutineDays(routine?.weekdays ?? [0, 1, 2, 3, 4, 5, 6])
    action.setError('')
    setModal('routine')
  }

  function openItem(routineId = routines[0]?.id ?? '') {
    setItemForm({ routineId, title: '', startTime: '08:00', endTime: '08:30', habitId: '' })
    setOverlapWarning('')
    setOverlapConfirmed(false)
    action.setError('')
    setModal('item')
  }

  if (loading) return <section className="page-wrap feature-page"><div className="loading-skeleton" /></section>

  return <section className="page-wrap feature-page">
    <header className="page-heading feature-heading">
      <div><p className="eyebrow">GIVE THE DAY A SHAPE</p><h1>Daily Planner</h1><p className="page-subtitle">A flexible timeline for what matters today.</p></div>
      <div className="heading-actions"><button className="button-secondary" onClick={() => openRoutine()}><Plus size={14} /> Routine</button><button className="button-primary" disabled={!routines.length} onClick={() => openItem()}><Plus size={14} /> Activity</button></div>
    </header>
    <div className="routine-summary"><div><span className="routine-summary-icon"><Timer size={17} /></span><div><small>TODAY'S PLAN</small><b>{doneIds.size} <i>/</i> {todayItems.length} complete</b></div></div><div className="routine-progress"><i style={{ width: `${progress}%` }} /></div><div className="next-up"><span>NEXT UP</span><b>{nextItem ? `${nextItem.startTime} · ${nextItem.title}` : todayItems.length ? "You're all caught up" : 'No activities scheduled'}</b></div></div>
    {action.error && <p className="form-error" role="alert">{action.error}</p>}
    <div className="routine-columns">
      <section className="timeline-section">
        <header><div><p className="eyebrow">TODAY · {today.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p><h2>Timeline</h2></div><span className="routine-count">{todayItems.length} {todayItems.length === 1 ? 'activity' : 'activities'}</span></header>
        {todayItems.length ? <div className="timeline-list">{todayItems.map(item => {
          const checked = doneIds.has(item.id)
          return <article className={`timeline-item${checked ? ' done' : ''}`} key={item.id}>
            <span className="timeline-time">{item.startTime}<small>{item.endTime}</small></span><span className="timeline-rail"><i /></span>
            <button className="timeline-check" aria-label={`${checked ? 'Mark not done' : 'Complete'} ${item.title}`} onClick={() => void action.run(async () => { await toggleRoutineCompletion(item.id); await refresh() })}>{checked && <Check size={14} />}</button>
            <div className="timeline-copy"><h3>{item.title}</h3><p>{item.routineName}{item.habitId && habits.find(habit => habit.id === item.habitId) && ` · ${habits.find(habit => habit.id === item.habitId)?.name}`}</p></div>
            <button className="icon-action" aria-label={`Delete ${item.title}`} onClick={() => void action.run(async () => { await deleteRoutineItem(item.id); await refresh() })}><Trash2 size={14} /></button>
          </article>
        })}</div> : <div className="empty-panel feature-empty"><span className="empty-icon"><Timer size={17} /></span><h2>Your timeline is open.</h2><p>{routines.length ? 'Your routines have no activities scheduled for today. You can still see every saved activity in its routine.' : 'Create a routine, then add the activities that make your day feel like yours.'}</p>{routines.length ? <button className="button-primary" onClick={() => openItem()}><Plus size={14} /> Add activity</button> : <button className="button-primary" onClick={() => openRoutine()}><Plus size={14} /> Create a routine</button>}</div>}
      </section>
      <aside className="routine-aside">
        <header><div><p className="eyebrow">YOUR STRUCTURE</p><h2>Routines</h2></div><button className="icon-action" onClick={() => openRoutine()} aria-label="Add routine"><Plus size={15} /></button></header>
        {routines.length ? routines.map(routine => <article className="routine-card" key={routine.id}>
          <div className="routine-card-heading"><div><h3>{routine.name}</h3><p>{routine.weekdays.length === 7 ? 'Every day' : routine.weekdays.map(day => dayOptions.find(option => option.value === day)?.label).join(' · ')}</p></div><span>{routine.items.length}</span><button className="icon-action" aria-label={`Edit ${routine.name}`} onClick={() => openRoutine(routine)}><Pencil size={13} /></button></div>
          {routine.items.length ? <div className="routine-saved-activities" aria-label={`Activities in ${routine.name}`}>{routine.items.map(item => <div className="routine-saved-activity" key={item.id}><span>{item.startTime}–{item.endTime}</span><b>{item.title}</b><button className="icon-action" aria-label={`Delete ${item.title}`} onClick={() => void action.run(async () => { await deleteRoutineItem(item.id); await refresh() })}><Trash2 size={13} /></button></div>)}</div> : <p className="routine-no-activities">No activities yet</p>}
          <button className="routine-add-activity" onClick={() => openItem(routine.id)}><Plus size={13} /> Add activity</button>
        </article>) : <p className="aside-empty">No routines created yet.</p>}
      </aside>
    </div>
    {modal === 'routine' && <Modal title={editing ? 'Edit routine' : 'Create a routine'} onClose={() => setModal(null)} onSubmit={submitRoutine} submitLabel={action.busy ? 'Saving...' : editing ? 'Save changes' : 'Create routine'}>
      {action.error && <p className="form-error" role="alert">{action.error}</p>}
      <label className="form-field">Routine name<input required autoFocus maxLength={80} placeholder="Morning reset" value={routineName} onChange={event => setRoutineName(event.target.value)} /></label>
      <fieldset className="form-field"><legend>Repeats on</legend><div className="weekday-picker">{dayOptions.map(day => <button type="button" className={routineDays.includes(day.value) ? 'picked' : ''} aria-pressed={routineDays.includes(day.value)} key={day.value} onClick={() => setRoutineDays(routineDays.includes(day.value) ? routineDays.filter(value => value !== day.value) : [...routineDays, day.value])}>{day.label}</button>)}</div></fieldset>
      {editing && <button type="button" className="button-secondary" onClick={() => { if (!window.confirm('Archive this routine?')) return; void action.run(async () => { await archiveRoutine(editing.id); await refresh(); setModal(null) }) }}>Archive routine</button>}
    </Modal>}
    {modal === 'item' && <Modal title="Schedule an activity" onClose={() => setModal(null)} onSubmit={submitItem} submitLabel={action.busy ? 'Saving...' : 'Add to timeline'}>
      {action.error && <p className="form-error" role="alert">{action.error}</p>}
      <label className="form-field">Routine<select required value={itemForm.routineId} onChange={event => setItemForm({ ...itemForm, routineId: event.target.value })}>{routines.map(routine => <option value={routine.id} key={routine.id}>{routine.name}</option>)}</select></label>
      <label className="form-field">Activity<input required autoFocus maxLength={120} placeholder="Morning reading" value={itemForm.title} onChange={event => setItemForm({ ...itemForm, title: event.target.value })} /></label>
      <div className="form-grid"><label className="form-field">Start time<input required type="time" value={itemForm.startTime} onChange={event => setItemForm({ ...itemForm, startTime: event.target.value })} /></label><label className="form-field">End time<input required type="time" value={itemForm.endTime} onChange={event => setItemForm({ ...itemForm, endTime: event.target.value })} /></label></div>
      <label className="form-field">Linked habit (optional)<select value={itemForm.habitId} onChange={event => setItemForm({ ...itemForm, habitId: event.target.value })}><option value="">No linked habit</option>{habits.map(habit => <option key={habit.id} value={habit.id}>{habit.name}</option>)}</select></label>
      {overlapWarning && <div className="overlap-warning">{overlapWarning}<button type="button" className="button-primary" onClick={() => { setOverlapWarning(''); setOverlapConfirmed(true); document.querySelector<HTMLFormElement>('.modal-card form')?.requestSubmit() }}>Save anyway</button></div>}
    </Modal>}
  </section>
}
