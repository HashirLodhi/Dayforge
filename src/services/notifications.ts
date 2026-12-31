import { Capacitor } from '@capacitor/core'
import { getDashboard } from './repository'
import { isScheduled, localDateKey, lastDays } from '../lib/date'
import type { Habit } from '../types/domain'

export interface ReminderPreferences {
  enabled: boolean
  quietStart: string
  quietEnd: string
}

const preferenceKey = 'dayforge-reminder-preferences'
const scheduledKey = 'dayforge-native-reminders'
const defaultPreferences: ReminderPreferences = { enabled: false, quietStart: '22:00', quietEnd: '07:00' }

export function readReminderPreferences(): ReminderPreferences {
  try {
    const stored = localStorage.getItem(preferenceKey)
    return stored ? { ...defaultPreferences, ...JSON.parse(stored) } : defaultPreferences
  } catch {
    return defaultPreferences
  }
}

export function saveReminderPreferences(preferences: ReminderPreferences) {
  localStorage.setItem(preferenceKey, JSON.stringify(preferences))
}

function isQuietNow(preferences: ReminderPreferences, date = new Date()) {
  const current = date.getHours() * 60 + date.getMinutes()
  const start = Number(preferences.quietStart.slice(0, 2)) * 60 + Number(preferences.quietStart.slice(3, 5))
  const end = Number(preferences.quietEnd.slice(0, 2)) * 60 + Number(preferences.quietEnd.slice(3, 5))
  return start === end ? false : start < end ? current >= start && current < end : current >= start || current < end
}

function reminderId(key: string) {
  let hash = 2166136261
  for (const character of key) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619)
  return (hash >>> 0) % 2147483647 || 1
}

export async function requestReminderPermission() {
  if (Capacitor.isNativePlatform()) {
    const { LocalNotifications } = await import('@capacitor/local-notifications')
    const permission = await LocalNotifications.requestPermissions()
    return permission.display === 'granted'
  }
  if (!('Notification' in window)) throw new Error('This browser does not support notifications.')
  return (await Notification.requestPermission()) === 'granted'
}

export async function syncNativeHabitReminders(habits: Habit[], preferences = readReminderPreferences()) {
  if (!Capacitor.isNativePlatform() || !preferences.enabled) return
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  const permission = await LocalNotifications.checkPermissions()
  if (permission.display !== 'granted') return
  const signature = JSON.stringify({ day: localDateKey(), quietStart: preferences.quietStart, quietEnd: preferences.quietEnd, habits: habits.map(habit => [habit.id, habit.active, habit.frequency, habit.weekdays, habit.scheduledTime]) })
  const previous = JSON.parse(localStorage.getItem(scheduledKey) ?? '{}') as { signature?: string; ids?: number[] }
  if (previous.signature === signature) return
  if (previous.ids?.length) await LocalNotifications.cancel({ notifications: previous.ids.map(notificationId => ({ id: notificationId })) })
  const notifications = lastDays(7).flatMap(date => habits.filter(habit => habit.active && isScheduled(habit.weekdays, habit.frequency, date)).flatMap(habit => {
    const [hour, minute] = habit.scheduledTime.split(':').map(Number)
    const at = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, minute)
    if (at <= new Date() || isQuietNow(preferences, at)) return []
    return [{ id: reminderId(`${habit.id}:${localDateKey(date)}`), title: `DAYFORGE · ${habit.name}`, body: `A moment for ${habit.name}. You set this intention.`, schedule: { at } }]
  }))
  if (notifications.length) await LocalNotifications.schedule({ notifications })
  localStorage.setItem(scheduledKey, JSON.stringify({ signature, ids: notifications.map(notification => notification.id) }))
}

export function startBrowserReminderLoop() {
  if (Capacitor.isNativePlatform() || !('Notification' in window)) return () => undefined
  const notified = new Set<string>()
  const check = async () => {
    const preferences = readReminderPreferences()
    if (!preferences.enabled || Notification.permission !== 'granted' || isQuietNow(preferences)) return
    const now = new Date()
    const minuteKey = `${localDateKey(now)}:${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const data = await getDashboard()
    const completed = new Set(data.completions.filter(item => item.localDate === localDateKey(now) && !item.undoneAt).map(item => item.habitId))
    for (const habit of data.habits) {
      if (completed.has(habit.id) || !isScheduled(habit.weekdays, habit.frequency, now) || habit.scheduledTime !== minuteKey.slice(11)) continue
      const eventKey = `${minuteKey}:${habit.id}`
      if (notified.has(eventKey)) continue
      notified.add(eventKey)
      new Notification(`DAYFORGE · ${habit.name}`, { body: `A moment for ${habit.name}. You set this intention.` })
    }
  }
  void check().catch(() => undefined)
  const interval = window.setInterval(() => { void check().catch(() => undefined) }, 20_000)
  return () => window.clearInterval(interval)
}
