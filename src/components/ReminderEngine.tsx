import { useEffect } from 'react'
import { useApp } from '../store/AppStore'
import { deadlineTime, formatDeadline } from '../lib/date'
import {
  registerServiceWorker,
  showDeviceNotification,
} from '../services/deviceNotifications'

const STORAGE_KEY = 'ordue-reminders-v1'

interface ReminderState {
  sentTasks: Record<string, number>
  lastDigest?: string
}

const readState = (): ReminderState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { sentTasks: {} }
    const parsed = JSON.parse(raw) as ReminderState
    return {
      sentTasks: parsed.sentTasks && typeof parsed.sentTasks === 'object' ? parsed.sentTasks : {},
      lastDigest: parsed.lastDigest,
    }
  } catch {
    return { sentTasks: {} }
  }
}

const saveState = (state: ReminderState) => {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        lastDigest: state.lastDigest,
        sentTasks: Object.fromEntries(
          Object.entries(state.sentTasks).filter(([, time]) => Date.now() - time < 7 * 24 * 60 * 60 * 1000),
        ),
      }),
    )
  } catch {
    // Reminder history is optional.
  }
}

export function ReminderEngine() {
  const { data, todayKey, currentUser, addNotification } = useApp()

  useEffect(() => {
    registerServiceWorker()
  }, [])

  useEffect(() => {
    if (!data.onboardingCompleted) return
    let cancelled = false

    const check = async () => {
      if (cancelled) return
      const now = new Date()
      const state = readState()
      let changed = false
      const send = async (title: string, body: string, taskId?: string) => {
        addNotification({ group: 'due', title, body, taskId })
        await showDeviceNotification(title, body, taskId ? `tasks?task=${taskId}` : 'notify')
      }

      if (data.notifyPrefs.morningDigest && now.getHours() >= 9 && state.lastDigest !== todayKey) {
        const openToday = data.tasks.filter((task) => task.status === 'open' && task.due === todayKey).length
        await send(
          `早安，${currentUser.name}。`,
          openToday
            ? `今天有 ${openToday} 件任務，先挑一件開始就好。`
            : '今天還沒有排定任務，留一點空白也很好。',
        )
        state.lastDigest = todayKey
        changed = true
      }

      if (data.notifyPrefs.dueReminder) {
        for (const task of data.tasks) {
          if (task.status !== 'open') continue
          const key = `${task.id}:${task.due}:${deadlineTime(task.dueTime)}`
          if (state.sentTasks[key]) continue
          const dueAt = new Date(`${task.due}T${deadlineTime(task.dueTime)}:00`).getTime()
          const diff = dueAt - Date.now()
          if (diff <= 30 * 60 * 1000 && diff >= -10 * 60 * 1000) {
            await send(
              '任務即將到期',
              `${task.title} · ${formatDeadline(task.due, task.dueTime)}`,
              task.id,
            )
            state.sentTasks[key] = Date.now()
            changed = true
          }
        }
      }

      if (changed) saveState(state)
    }

    check()
    const timer = window.setInterval(check, 30_000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [
    addNotification,
    currentUser.name,
    data.notifyPrefs.dueReminder,
    data.notifyPrefs.morningDigest,
    data.onboardingCompleted,
    data.tasks,
    todayKey,
  ])

  return null
}
