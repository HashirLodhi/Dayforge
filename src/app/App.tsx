import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import { LoadingScreen } from '../components/LoadingScreen'
import { useAuth } from './AuthContext'

const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage').then(module => ({ default: module.DashboardPage })))
const HabitsPage = lazy(() => import('../features/habits/HabitsPage').then(module => ({ default: module.HabitsPage })))
const GoalsPage = lazy(() => import('../features/goals/GoalsPage').then(module => ({ default: module.GoalsPage })))
const RoutinesPage = lazy(() => import('../features/routines/RoutinesPage').then(module => ({ default: module.RoutinesPage })))
const AnalyticsPage = lazy(() => import('../features/analytics/AnalyticsPage').then(module => ({ default: module.AnalyticsPage })))
const RewardsPage = lazy(() => import('../features/rewards/RewardsPage').then(module => ({ default: module.RewardsPage })))
const SettingsPage = lazy(() => import('../features/settings/SettingsPage').then(module => ({ default: module.SettingsPage })))
const AuthPage = lazy(() => import('../features/auth/AuthPage').then(module => ({ default: module.AuthPage })))
const ResetPasswordPage = lazy(() => import('../features/auth/ResetPasswordPage').then(module => ({ default: module.ResetPasswordPage })))

export default function App() {
  const auth = useAuth()
  if (auth.loading) return <LoadingScreen />
  if (auth.configured && !auth.session) return <Suspense fallback={<LoadingScreen />}><Routes><Route path="/reset-password" element={<ResetPasswordPage />} /><Route path="*" element={<AuthPage />} /></Routes></Suspense>
  return <AppShell localMode={!auth.configured}><Suspense fallback={<div className="page-wrap feature-page"><div className="loading-skeleton" /></div>}><Routes>
    <Route path="/" element={<DashboardPage />} />
    <Route path="/habits" element={<HabitsPage />} />
    <Route path="/goals" element={<GoalsPage />} />
    <Route path="/routines" element={<RoutinesPage />} />
    <Route path="/analytics" element={<AnalyticsPage />} />
    <Route path="/rewards" element={<RewardsPage />} />
    <Route path="/settings" element={<SettingsPage />} />
    <Route path="/reset-password" element={<ResetPasswordPage />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></Suspense></AppShell>
}
