import { useEffect, useRef, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppProvider, useApp } from './store/AppStore'
import { Shell } from './components/Shell'
import { Onboarding } from './components/Onboarding'
import { FeatureTour } from './components/FeatureTour'
import { ReminderEngine } from './components/ReminderEngine'
import { AuthScreen } from './components/AuthScreen'
import { Icon, OrdueMark } from './components/Icons'
import { ToastView } from './components/ui'
import { TodayPage } from './pages/Today'
import { TasksPage } from './pages/Tasks'
import { FocusPage } from './pages/Focus'
import { CalendarPage } from './pages/Calendar'
import { ReportsPage } from './pages/Reports'
import { NotifyPage } from './pages/Notify'
import { SettingsPage } from './pages/Settings'
import { getAccount, getSession, type LocalAccount } from './services/localAuth'
import {
  cloudErrorMessage,
  cloudSession,
  cloudUserName,
  isCloudEnabled,
  loadCloudWorkspace,
  saveCloudWorkspace,
  supabase,
} from './services/cloud'

function CloudSplash({
  message,
  error,
  onRetry,
}: {
  message: string
  error?: string
  onRetry?: () => void
}) {
  return (
    <div className="cloud-splash">
      <div className="cloud-splash-mark">
        <OrdueMark size={34} color="var(--accent)" />
      </div>
      <span className="eyebrow">ORDUE CLOUD</span>
      <h1>{error ? '無法連接雲端' : message}</h1>
      {error ? (
        <>
          <p>{error}</p>
          {onRetry && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onRetry}>
              <Icon name="sync" size={14} /> 再試一次
            </button>
          )}
        </>
      ) : (
        <div className="cloud-splash-dots"><i /><i /><i /></div>
      )}
    </div>
  )
}

function AppRoutes() {
  const { data, guideOpen, replaceData, showToast } = useApp()
  const location = useLocation()
  const cloud = isCloudEnabled()
  const [account, setAccount] = useState<LocalAccount | null>(() => getAccount())
  const [session, setSession] = useState<string | null>(() => getSession())
  const [cloudUser, setCloudUser] = useState<User | null>(null)
  const [cloudReady, setCloudReady] = useState(!cloud)
  const [cloudHydrated, setCloudHydrated] = useState(!cloud)
  const [cloudError, setCloudError] = useState('')
  const [syncAttempt, setSyncAttempt] = useState(0)
  const dataRef = useRef(data)
  const lastRemoteRef = useRef('')
  const lastHashRef = useRef('')
  const syncFailuresRef = useRef(0)

  useEffect(() => {
    dataRef.current = data
  }, [data])

  useEffect(() => {
    if (!cloud || !supabase) return
    let active = true
    cloudSession()
      .then((current) => {
        if (!active) return
        setCloudUser(current?.user ?? null)
        setCloudReady(true)
      })
      .catch((reason) => {
        if (!active) return
        setCloudError(cloudErrorMessage(reason))
        setCloudReady(true)
      })
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setCloudUser(nextSession?.user ?? null)
      setCloudReady(true)
      if (!nextSession) {
        setCloudHydrated(false)
        setCloudError('')
      }
    })
    return () => {
      active = false
      authListener.subscription.unsubscribe()
    }
  }, [cloud])

  useEffect(() => {
    if (!cloud || !cloudUser || !supabase) return
    let active = true
    setCloudHydrated(false)
    setCloudError('')
    ;(async () => {
      try {
        const remote = await loadCloudWorkspace(cloudUser.id)
        if (!active) return
        if (remote) {
          lastRemoteRef.current = remote.updatedAt
          lastHashRef.current = JSON.stringify(remote.data)
          replaceData(remote.data)
        } else {
          const local = dataRef.current
          const updatedAt = await saveCloudWorkspace(cloudUser.id, local)
          lastRemoteRef.current = updatedAt
          lastHashRef.current = JSON.stringify(local)
        }
        if (active) setCloudHydrated(true)
      } catch (reason) {
        if (!active) return
        setCloudError(cloudErrorMessage(reason))
      }
    })()
    return () => {
      active = false
    }
  }, [cloud, cloudUser?.id, replaceData, syncAttempt])

  useEffect(() => {
    if (!cloud || !cloudUser || !cloudHydrated) return
    const serialized = JSON.stringify(data)
    if (serialized === lastHashRef.current) return
    const timer = window.setTimeout(async () => {
      try {
        const updatedAt = await saveCloudWorkspace(cloudUser.id, data)
        lastHashRef.current = serialized
        lastRemoteRef.current = updatedAt
        syncFailuresRef.current = 0
      } catch {
        syncFailuresRef.current += 1
        if (syncFailuresRef.current === 1) {
          showToast('雲端同步暫時失敗，稍後會再試一次。', 'warning')
        }
      }
    }, 900)
    return () => window.clearTimeout(timer)
  }, [cloud, cloudUser, cloudHydrated, data, showToast])

  useEffect(() => {
    if (!cloud || !cloudUser || !cloudHydrated) return
    let busy = false
    const pull = async () => {
      if (busy || document.visibilityState === 'hidden') return
      busy = true
      try {
        const remote = await loadCloudWorkspace(cloudUser.id)
        if (remote && remote.updatedAt !== lastRemoteRef.current) {
          const remoteHash = JSON.stringify(remote.data)
          lastRemoteRef.current = remote.updatedAt
          if (remoteHash !== lastHashRef.current) {
            lastHashRef.current = remoteHash
            replaceData(remote.data)
          }
        }
      } catch {
        // Keep local data; the next focus or interval will retry.
      } finally {
        busy = false
      }
    }
    const timer = window.setInterval(pull, 15_000)
    const onFocus = () => pull()
    const onVisibility = () => {
      if (document.visibilityState === 'visible') pull()
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [cloud, cloudUser, cloudHydrated, replaceData])

  const isFocus = location.pathname === '/focus'
  const showTour = data.onboardingCompleted && (guideOpen || !data.tourCompleted)
  const retryCloud = () => {
    setCloudError('')
    setSyncAttempt((value) => value + 1)
  }

  if (cloud) {
    if (!cloudReady) return <CloudSplash message="正在連接你的工作區…" />
    if (!cloudUser) {
      return <AuthScreen cloud onCloudAuthenticated={(user) => setCloudUser(user)} />
    }
    if (!cloudHydrated) {
      return (
        <CloudSplash
          message="正在同步你的工作區…"
          error={cloudError || undefined}
          onRetry={retryCloud}
        />
      )
    }
    if (!data.onboardingCompleted) {
      return (
        <>
          <Onboarding
            initialName={cloudUserName(cloudUser)}
            initialEmail={cloudUser.email ?? ''}
          />
          <ToastView />
        </>
      )
    }
  } else {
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
