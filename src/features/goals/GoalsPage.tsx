import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Archive, ArrowUpRight, Check, Circle, Flag, Plus, Target } from 'lucide-react'
import { Modal } from '../../components/Modal'
import { useAsyncAction } from '../../hooks/useAsyncAction'
import { goalRewards } from '../../lib/goals'
import { archiveGoal, completeGoal, completeGoalMilestone, listGoalMilestones, listGoals, saveGoal, saveGoalMilestone } from '../../services/repository'
import type { Goal, GoalMilestone, GoalType, Priority } from '../../types/domain'
import '../../styles/goals.css'

const emptyGoal = { title: '', description: '', category: 'Personal Development', type: 'long-term' as GoalType, targetDate: '', priority: 'medium' as Priority }
const types: GoalType[] = ['daily', 'weekly', 'monthly', 'long-term']

export function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [milestones, setMilestones] = useState<Record<string, GoalMilestone[]>>({})
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [create, setCreate] = useState(false)
  const [showCompleted, setShowCompleted] = useState(false)
  const [form, setForm] = useState(emptyGoal)
  const action = useAsyncAction()
  const refresh = useCallback(async () => {
    const nextGoals = await listGoals()
    const milestoneEntries = await Promise.all(nextGoals.map(async goal => [goal.id, await listGoalMilestones(goal.id)] as const))
    setGoals(nextGoals)
    setMilestones(Object.fromEntries(milestoneEntries))
    setLoading(false)
  }, [])
  useEffect(() => { void refresh().catch(error => { action.setError(error instanceof Error ? error.message : 'Goals could not load.'); setLoading(false) }) }, [action.setError, refresh])
  const active = goals.filter(goal => goal.status === 'active')
  const completed = goals.filter(goal => goal.status === 'completed')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await action.run(async () => { await saveGoal(form); await refresh(); setCreate(false); setForm(emptyGoal) })
  }

  async function addMilestone(goalId: string) {
    const title = drafts[goalId]?.trim()
    if (!title) return
    await action.run(async () => { await saveGoalMilestone(goalId, title); setDrafts({ ...drafts, [goalId]: '' }); await refresh() })
  }

  return <section className="page-wrap feature-page"><header className="page-heading feature-heading"><div><p className="eyebrow">AIM WITH INTENTION</p><h1>Goals</h1><p className="page-subtitle">Big things get lighter when you give them a next step.</p></div><button className="button-primary" onClick={() => setCreate(true)}><Plus size={15} /> Add goal</button></header><div className="stat-strip"><div><span><Target size={15} /></span><b>{active.length}<small>in progress</small></b></div><div><span className="warm"><Flag size={15} /></span><b>{completed.length}<small>completed</small></b></div><div><span><ArrowUpRight size={15} /></span><b>{active.filter(goal => goal.targetDate < new Date().toISOString().slice(0, 10)).length}<small>past target date</small></b></div></div><div className="tab-row"><button className={!showCompleted ? 'selected' : ''} onClick={() => setShowCompleted(false)}>In progress <span>{active.length}</span></button><button className={showCompleted ? 'selected' : ''} onClick={() => setShowCompleted(true)}>Completed <span>{completed.length}</span></button></div>{action.error && <div className="inline-error" role="alert">{action.error}</div>}{loading ? <div className="loading-skeleton" /> : (showCompleted ? completed : active).length ? <div className="goal-grid">{(showCompleted ? completed : active).map(goal => {
    const steps = milestones[goal.id] ?? []
    const done = steps.filter(step => step.completedAt).length
    return <article className={`goal-card priority-${goal.priority}`} key={goal.id}><div className="goal-card-top"><span className="goal-type">{goal.type}</span><span className="goal-xp">+{goal.xpReward} XP · {goal.coinReward} coins</span></div><h2>{goal.title}</h2>{goal.description && <p>{goal.description}</p>}<div className="goal-card-meta"><span>{goal.category}</span><span>Due {new Date(`${goal.targetDate}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span></div>{steps.length > 0 && <div className="goal-milestones"><div className="goal-milestone-progress">Milestones <span>{done}/{steps.length}</span></div>{steps.map(step => <button key={step.id} disabled={action.busy || goal.status !== 'active'} className={`goal-milestone${step.completedAt ? ' complete' : ''}`} onClick={() => void action.run(async () => { await completeGoalMilestone(step.id); await refresh() })}><span>{step.completedAt ? <Check size={12} /> : <Circle size={12} />}</span>{step.title}</button>)}</div>}{goal.status === 'active' ? <>{<form className="milestone-add" onSubmit={event => { event.preventDefault(); void addMilestone(goal.id) }}><input maxLength={120} aria-label={`New milestone for ${goal.title}`} placeholder="Add a milestone" value={drafts[goal.id] ?? ''} onChange={event => setDrafts({ ...drafts, [goal.id]: event.target.value })} /><button className="icon-action" disabled={action.busy || !drafts[goal.id]?.trim()} aria-label="Add milestone"><Plus size={14} /></button></form>}<div className="goal-actions"><button className="button-primary" disabled={action.busy} onClick={() => void action.run(async () => { await completeGoal(goal.id); await refresh() })}><Check size={14} /> Complete goal</button><button className="icon-action" aria-label={`Archive ${goal.title}`} onClick={() => void action.run(async () => { await archiveGoal(goal.id); await refresh() })}><Archive size={14} /></button></div></> : <div className="goal-finished"><Check size={14} /> Completed {goal.completedAt ? new Date(goal.completedAt).toLocaleDateString() : ''}</div>}</article>
    })}</div> : <div className="empty-panel feature-empty"><span className="empty-icon"><Circle size={17} /></span><h2>{showCompleted ? 'Your wins will collect here.' : 'Give something a finish line.'}</h2><p>{showCompleted ? 'Completed goals stay here as proof of your progress.' : 'Choose an outcome that matters, then make the next step visible.'}</p>{!showCompleted && <button className="button-primary" onClick={() => setCreate(true)}><Plus size={15} /> Create a goal</button>}</div>}{create && <Modal title="Set a goal" onClose={() => setCreate(false)} onSubmit={submit} submitLabel={action.busy ? 'Saving...' : 'Save goal'}><label className="form-field">Goal title<input required autoFocus maxLength={100} placeholder="Ship my portfolio project" value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} /></label><label className="form-field">Description<textarea maxLength={1000} placeholder="What does success look like?" value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} /></label><div className="form-grid"><label className="form-field">Goal type<select value={form.type} onChange={event => setForm({ ...form, type: event.target.value as GoalType })}>{types.map(type => <option key={type} value={type}>{type === 'long-term' ? 'Long-term' : type[0].toUpperCase() + type.slice(1)}</option>)}</select></label><label className="form-field">Category<input required maxLength={40} value={form.category} onChange={event => setForm({ ...form, category: event.target.value })} /></label><label className="form-field">Target date<input required type="date" min={new Date().toISOString().slice(0, 10)} value={form.targetDate} onChange={event => setForm({ ...form, targetDate: event.target.value })} /></label><label className="form-field">Priority<select value={form.priority} onChange={event => setForm({ ...form, priority: event.target.value as Priority })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label></div><div className="goal-reward-preview"><strong>Automatic reward</strong><span>+{goalRewards(form.type).xpReward} XP · {goalRewards(form.type).coinReward} coins</span><small>Rewards are set automatically based on goal type.</small></div></Modal>}</section>
}
