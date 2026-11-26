import { useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppProvider, useApp } from './store/AppStore'
import { Shell } from './components/Shell'
import { Onboarding } from './components/Onboarding'
import { FeatureTour } from './components/FeatureTour'
import { ReminderEngine } from './components/ReminderEngine'
import { AuthScreen } from './components/AuthScreen'
import { ToastView } from './components/ui'
import { TodayPage } from './pages/Today'
import { TasksPage } from './pages/Tasks'
import { FocusPage } from './pages/Focus'
import { CalendarPage } from './pages/Calendar'
import { ReportsPage } from './pages/Reports'
import { NotifyPage } from './pages/Notify'
import { SettingsPage } from './pages/Settings'
import { getAccount, getSession, type LocalAccount } from './services/localAuth'

function AppRoutes() {
  const { data, guideOpen } = useApp()
  const location = useLocation()
  const [account, setAccount] = useState<LocalAccount | null>(() => getAccount())
  const [session, setSession] = useState<string | null>(() => getSession())
  const isFocus = location.pathname === '/focus'
  const showTour = data.onboardingCompleted && (guideOpen || !data.tourCompleted)

  if (!session || !account) {
    return (
      <AuthScreen
        suggestedName={data.onboardingCompleted ? data.members.find((member) => member.id === data.currentUserId)?.name ?? '' : ''}
        suggestedEmail={data.onboardingCompleted ? data.members.find((member) => member.id === data.currentUserId)?.email ?? '' : ''}
        onAuthenticated={(next) => {
          setAccount(next)
          setSession(next.email)
        }}
      />
    )
  }

  if (!data.onboardingCompleted) {
    return (
      <>
        <Onboarding initialName={account.name} initialEmail={account.email} />
        <ToastView />
      </>
    )
  }

  const page = isFocus ? (
    <FocusPage />
  ) : (
    <Shell>
      <Routes location={location}>
        <Route path="/" element={<TodayPage />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/notify" element={<NotifyPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  )

  return (
    <>
      {page}
      <ReminderEngine />
      {showTour && <FeatureTour />}
      <ToastView />
    </>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  )
}
