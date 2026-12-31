import { useEffect, useRef, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { BarChart3, Check, ChevronDown, CircleHelp, Flame, Goal, LayoutDashboard, Settings2, Timer, Trophy, Zap } from 'lucide-react'
import { useAuth } from '../../app/AuthContext'
import { getDashboard } from '../../services/repository'
import { readReminderPreferences, startBrowserReminderLoop, syncNativeHabitReminders } from '../../services/notifications'

const links = [{ label: 'Dashboard', to: '/', icon: LayoutDashboard }, { label: 'Habit Tracker', to: '/habits', icon: Check }, { label: 'Daily Planner', to: '/routines', icon: Timer }, { label: 'Goals', to: '/goals', icon: Goal }, { label: 'Rewards', to: '/rewards', icon: Trophy }, { label: 'Streaks & Analytics', to: '/analytics', icon: BarChart3 }, { label: 'Settings', to: '/settings', icon: Settings2 }]
const mobileLinks = [{ label: 'Home', to: '/', icon: LayoutDashboard }, { label: 'Habits', to: '/habits', icon: Check }, { label: 'Planner', to: '/routines', icon: Timer }, { label: 'Goals', to: '/goals', icon: Goal }, { label: 'Profile', to: '/settings', icon: Settings2 }]

export function AppShell({ children, localMode }: { children: ReactNode; localMode: boolean }) {
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const locationRef = useRef(location.pathname)
  useEffect(() => { locationRef.current = location.pathname }, [location.pathname])
  useEffect(() => {
    const stopBrowserReminders = startBrowserReminderLoop()
    return stopBrowserReminders
  }, [])
  useEffect(() => {
    let removeBackListener: (() => void) | undefined
    if (Capacitor.isNativePlatform()) {
      void import('@capacitor/app').then(({ App }) => App.addListener('backButton', () => {
        if (locationRef.current !== '/') navigate(-1)
        else void App.exitApp()
      })).then(listener => { removeBackListener = () => { void listener.remove() } })
      const preferences = readReminderPreferences()
      if (preferences.enabled) void getDashboard().then(data => syncNativeHabitReminders(data.habits, preferences)).catch(() => undefined)
    }
    return () => { removeBackListener?.() }
  }, [navigate, location.pathname])
  const userName = auth.session?.user.user_metadata.display_name || auth.session?.user.email?.split('@')[0] || 'Hashir'
  return <div className="app-frame"><aside className="sidebar"><a className="brand" href="/"><i><Zap size={16} fill="currentColor" /></i>DAY<span>FORGE</span></a><button className="workspace-switch"><b>{userName[0]?.toUpperCase()}</b><span>My workspace<small>{localMode ? 'This device only' : 'Synced account'}</small></span><ChevronDown size={14} /></button><div className="nav-label">WORKSPACE</div><nav>{links.map(({ label, to, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}><Icon size={17} /><span>{label}</span></NavLink>)}</nav><div className="sidebar-spacer" /><div className="streak-mini"><Flame size={16} /><span><b>Keep the spark</b><small>Your next streak starts today</small></span><strong>—</strong></div><button className="help-link"><CircleHelp size={15} /> Help & feedback</button><div className="profile-row"><b>{userName[0]?.toUpperCase()}</b><span><strong>{userName}</strong><small>{localMode ? 'Local profile' : 'Forge account'}</small></span>{!localMode && <button className="signout-link" onClick={() => void auth.signOut()}>Log out</button>}</div></aside><main className="main-area">{localMode && <div className="local-mode-notice"><span /> LOCAL MODE <b>Data is stored on this device. Configure Supabase to sync across devices.</b></div>}{children}</main><nav className="mobile-nav" aria-label="Mobile navigation">{mobileLinks.map(({ label, to, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'} aria-label={label} className={({ isActive }) => `mobile-nav-item${isActive ? ' active' : ''}`}><Icon size={18} /><span>{label}</span></NavLink>)}</nav></div>
}
