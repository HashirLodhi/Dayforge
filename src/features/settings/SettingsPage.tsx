import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Bell, Download, Moon, Palette, Sun, Upload, UserRound, Flame, Trophy, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../app/AuthContext'
import { useAsyncAction } from '../../hooks/useAsyncAction'
import { exportData, getProfileName, importData, updateProfileName } from '../../services/repository'
import { readReminderPreferences, requestReminderPermission, saveReminderPreferences, syncNativeHabitReminders } from '../../services/notifications'
import { getDashboard } from '../../services/repository'
import { progression } from '../../lib/progression'
import { currentStreak } from '../../lib/streaks'
import { localDateKey } from '../../lib/date'
import type { DashboardData } from '../../types/domain'
import profileAvatar from '../../../design-references/stitch_dayforge_habit_tracker/dayforge_dashboard/images/image_1.png'
import achievementArt from '../../../design-references/stitch_dayforge_habit_tracker/dayforge_mobile_profile/images/image_1.png'
import rewardArtwork from '../../../design-references/stitch_dayforge_habit_tracker/dayforge_mobile_profile/images/image_2.png'
import type { ReminderPreferences } from '../../services/notifications'
import '../../styles/settings.css'

type Theme = 'dark' | 'light'

export function SettingsPage() {
  const auth = useAuth()
  const [name, setName] = useState('')
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [theme, setTheme] = useState<Theme>(() => localStorage.getItem('dayforge-theme') === 'light' ? 'light' : 'dark')
  const [notice, setNotice] = useState('')
  const [reminders, setReminders] = useState<ReminderPreferences>(() => readReminderPreferences())
  const fileRef = useRef<HTMLInputElement>(null)
  const action = useAsyncAction()
  const refreshName = useCallback(async () => {
    const [profileName, activity] = await Promise.all([getProfileName(), getDashboard()])
    setName(profileName)
    setDashboard(activity)
  }, [])
  useEffect(() => { void refreshName().catch(error => action.setError(error instanceof Error ? error.message : 'Profile could not load.')) }, [action.setError, refreshName])
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('dayforge-theme', theme) }, [theme])

  async function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await action.run(async () => { await updateProfileName(name); setNotice('Profile saved.') })
  }

  async function toggleReminders(enabled: boolean) {
    if (enabled) {
      try {
        if (!await requestReminderPermission()) { setNotice('Notification permission was not granted.'); return }
      } catch (error) { action.setError(error instanceof Error ? error.message : 'Notifications are unavailable.'); return }
    }
    const next = { ...reminders, enabled }
    setReminders(next)
    saveReminderPreferences(next)
    if (enabled) void getDashboard().then(data => syncNativeHabitReminders(data.habits, next)).catch(error => action.setError(error instanceof Error ? error.message : 'Reminders could not be scheduled.'))
    setNotice(enabled ? 'Habit reminders enabled.' : 'Habit reminders paused.')
  }

  async function downloadBackup() {
    await action.run(async () => {
      const data = await exportData()
      const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = `dayforge-backup-${new Date().toISOString().slice(0, 10)}.json`
      link.click()
      URL.revokeObjectURL(url)
      setNotice('Backup downloaded.')
    })
  }

  async function restoreBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    await action.run(async () => {
      const data: unknown = JSON.parse(await file.text())
      if (!window.confirm('Restoring replaces all current local data. Continue?')) return
      await importData(data)
      setNotice('Backup restored.')
    })
    event.target.value = ''
  }

  function updateQuietHours(key: 'quietStart' | 'quietEnd', value: string) {
    const next = { ...reminders, [key]: value }
    setReminders(next)
    saveReminderPreferences(next)
    if (next.enabled) void getDashboard().then(data => syncNativeHabitReminders(data.habits, next)).catch(error => action.setError(error instanceof Error ? error.message : 'Reminders could not be updated.'))
  }

  const level = progression(dashboard?.xp ?? 0)
  const streak = dashboard ? currentStreak(dashboard.habits, dashboard.completions) : 0
  const today = dashboard?.weekly.find(day => day.date === localDateKey(new Date()))
  const completionRate = today?.scheduled ? Math.round(today.completed / today.scheduled * 100) : 0
  return <section className="page-wrap feature-page"><header className="page-heading"><p className="eyebrow">MAKE IT YOURS</p><h1>Settings</h1><p className="page-subtitle">Account, appearance, and your data.</p></header>{action.error && <div className="inline-error" role="alert">{action.error}</div>}{notice && <div className="inline-success" role="status">{notice}</div>}
    <section className="mobile-profile-summary" aria-label="Profile overview"><div className="mobile-profile-hero"><img src={profileAvatar} alt="" /><div><h2>{name || 'Hashir'}</h2><p>Level {level.level} · {level.name}</p><strong>{(dashboard?.xp ?? 0).toLocaleString()} XP <i>·</i> {(dashboard?.coins ?? 0).toLocaleString()} Forge Coins</strong></div></div><div className="mobile-profile-metrics"><article><small><Flame size={13} /> Current Streak</small><strong>{streak} Days</strong></article><article><small>Completion</small><strong>{completionRate}%</strong></article></div><article className="mobile-profile-achievement"><img src={achievementArt} alt="Pastel achievement medal" /><div><b>Keep your momentum</b><span>{streak ? `${streak} consecutive days completed!` : 'Every small step adds up.'}</span></div><Trophy size={17} /></article><Link className="mobile-profile-rewards" to="/rewards"><img src={rewardArtwork} alt="Pastel reward cup and gift" /><span><b>Reward Marketplace</b><small>{(dashboard?.coins ?? 0).toLocaleString()} Coins ready to spend</small></span><strong>Open <ArrowRight size={13} /></strong></Link></section>
    <div className="settings-stack">
    <section className="settings-card"><header><span><UserRound size={16} /></span><div><h2>Profile</h2><p>Your name appears across your workspace.</p></div></header><form className="settings-profile-form" onSubmit={saveName}><label className="form-field">Display name<input required maxLength={60} value={name} onChange={event => setName(event.target.value)} /></label><button className="button-primary" disabled={action.busy}>Save profile</button></form></section>
    <section className="settings-card"><header><span><Palette size={16} /></span><div><h2>Appearance</h2><p>Choose the tone that feels right.</p></div></header><div className="theme-options"><button className={theme === 'dark' ? 'theme-choice selected' : 'theme-choice'} onClick={() => setTheme('dark')}><Moon size={16} /><b>Dark</b><small>Easy on the eyes</small></button><button className={theme === 'light' ? 'theme-choice selected' : 'theme-choice'} onClick={() => setTheme('light')}><Sun size={16} /><b>Light</b><small>Bright and clear</small></button></div></section>
    <section className="settings-card"><header><span><Bell size={16} /></span><div><h2>Habit reminders</h2><p>Reminders follow scheduled habit times and quiet hours.</p></div></header><label className="setting-toggle"><span><b>Enable reminders</b><small>Uses Android local or browser notifications.</small></span><input type="checkbox" checked={reminders.enabled} onChange={event => void toggleReminders(event.target.checked)} /></label><div className="form-grid"><label className="form-field">Quiet hours start<input type="time" value={reminders.quietStart} onChange={event => updateQuietHours('quietStart', event.target.value)} /></label><label className="form-field">Quiet hours end<input type="time" value={reminders.quietEnd} onChange={event => updateQuietHours('quietEnd', event.target.value)} /></label></div></section>
    <section className="settings-card"><header><span><Download size={16} /></span><div><h2>Data portability</h2><p>Export a backup or restore a previous local file.</p></div></header><div className="data-actions"><button className="button-secondary" disabled={action.busy} onClick={() => void downloadBackup()}><Download size={14} /> Export JSON backup</button><button className="button-secondary" disabled={action.busy} onClick={() => fileRef.current?.click()}><Upload size={14} /> Restore backup</button><input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={event => void restoreBackup(event)} /></div>{auth.configured && <p className="settings-footnote">Cloud exports include your accessible Supabase records. Restoring cloud backups is disabled until an audited merge flow is available.</p>}</section>
  </div></section>
}
