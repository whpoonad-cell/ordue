import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createInitialData, getModulesForMode } from './seed'
import { deadlineTime, formatDeadline, nextRecurrenceDate, relativeDateKey, toDateKey } from '../lib/date'
import { assignCategoryColor } from '../lib/categories'
import type {
  ActionItem,
  AppData,
  CalendarEvent,
  FocusSession,
  Meeting,
  Member,
  Mode,
  ModuleId,
  Note,
  NotificationGroup,
  RewardCard,
  Role,
  Subtask,
  Task,
  TaskPriority,
  WorkspaceProfile,
} from './types'

const STORAGE_KEY = 'ordue-workspace-v3'

const uid = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`

export interface NewTaskInput {
  title: string
  description?: string
  due?: string
  dueTime?: string
  priority?: TaskPriority
  list?: string
  source?: Task['source']
  repeat?: Task['repeat']
  repeatUntil?: string
  subtasks?: { title: string; done?: boolean }[]
  note?: string
  noteId?: string
  assigneeIds?: string[]
}

export interface NewCalendarEventInput {
  title: string
  description?: string
  date: string
  startTime?: string
  endTime?: string
  location?: string
  notes?: string
  category?: string
}

export interface OnboardingInput {
  displayName: string
  email: string
  workspaceName: string
  dailyGoal: number
  morningDigest: boolean
  firstTask?: string
}

export interface ToastState {
  id: number
  message: string
  tone: 'default' | 'success' | 'warning'
}

interface AppContextValue {
  data: AppData
  todayKey: string
  currentUser: Member
  replaceData: (next: AppData) => void
  drawerTaskId: string | null
  notificationOpen: boolean
  mobileNavOpen: boolean
  guideOpen: boolean
  toast: ToastState | null
  lowContrast: boolean
  openTask: (id: string | null) => void
  openGuide: () => void
  closeGuide: () => void
  completeTour: () => void
  setNotificationOpen: (open: boolean) => void
  setMobileNavOpen: (open: boolean) => void
  showToast: (message: string, tone?: ToastState['tone']) => void
  dismissToast: () => void
  addTask: (input: NewTaskInput) => string
  updateTask: (id: string, patch: Partial<Task>) => void
  deleteTask: (id: string) => void
  toggleTask: (id: string) => void
  addSubtask: (taskId: string, title: string) => void
  toggleSubtask: (taskId: string, subtaskId: string) => void
  deleteSubtask: (taskId: string, subtaskId: string) => void
  reorderSubtasks: (taskId: string, from: number, to: number) => void
  addNote: () => string
  updateNote: (id: string, patch: Partial<Note>) => void
  deleteNote: (id: string) => void
  selectNote: (id: string) => void
  toggleNoteTaskLink: (noteId: string, taskId: string) => void
  updateMeeting: (id: string, patch: Partial<Meeting>) => void
  addMeeting: () => string
  addActionItem: (meetingId: string) => void
  updateActionItem: (meetingId: string, actionId: string, patch: Partial<ActionItem>) => void
  convertActionItem: (meetingId: string, actionId: string) => void
  addCalendarEvent: (input: NewCalendarEventInput) => string
  updateCalendarEvent: (id: string, patch: Partial<CalendarEvent>) => void
  deleteCalendarEvent: (id: string) => void
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void
  addNotification: (input: {
    group: 'due' | 'assigned'
    title: string
    body: string
    taskId?: string
  }) => void
  setNotifyPref: (patch: Partial<AppData['notifyPrefs']>) => void
  updateMemberRole: (id: string, role: Role) => void
  addMember: (input: { name: string; email: string; role?: Role }) => void
  setMode: (mode: Mode) => void
  switchWorkspace: (id: string) => void
  setBrand: (patch: Partial<Pick<AppData, 'color' | 'colorSoft' | 'logo'>> & { name?: string }) => void
  toggleModule: (id: ModuleId) => void
  moveModule: (from: number, to: number) => void
  updateFocusGoals: (patch: Partial<Pick<AppData['focus'], 'dailyGoal' | 'weeklyGoal'>>) => void
  updateReward: (id: string, patch: Partial<RewardCard>) => void
  addReward: () => void
  removeReward: (id: string) => void
  updatePhrase: (id: string, body: string) => void
  setReportRange: (range: 'daily' | 'weekly') => void
  completeOnboarding: (input: OnboardingInput) => void
  resetWorkspace: () => void
  recordFocus: (input: { minutes: number; taskId?: string }) => { goalReached: boolean; valid: boolean }
}

const AppContext = createContext<AppContextValue | null>(null)

const loadData = (): AppData => {
  const initial = createInitialData()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return initial
    const parsed = JSON.parse(raw) as Partial<AppData>
    if (!parsed?.workspace || !Array.isArray(parsed.tasks)) return initial
    const allowedModules: ModuleId[] = ['today', 'tasks', 'calendar', 'focus', 'reports', 'notify', 'settings']
    const savedModules = Array.isArray(parsed.modules) ? parsed.modules : initial.modules
    const modules = allowedModules.map((id) => ({
      id,
      enabled: savedModules.find((module) => module.id === id)?.enabled ?? true,
    }))
    const events = (parsed.events ?? []).map((event) => ({
      ...event,
      description: event.description || '',
      location: event.location || '',
      category: event.category || '活動',
    }))
    let categoryColors = { ...initial.categoryColors, ...(parsed.categoryColors ?? {}) }
    parsed.tasks.forEach((task) => {
      if (task.list) categoryColors = assignCategoryColor(categoryColors, task.list)
    })
    events.forEach((event) => {
      if (event.category) categoryColors = assignCategoryColor(categoryColors, event.category)
    })
    return {
      ...initial,
      ...parsed,
      workspace: { ...initial.workspace, ...parsed.workspace },
      focus: { ...initial.focus, ...parsed.focus },
      notifyPrefs: { ...initial.notifyPrefs, ...parsed.notifyPrefs },
      modules,
      events,
      categoryColors,
      notifications: (parsed.notifications ?? []).filter((item) => item.group === 'due' || item.group === 'assigned'),
    }
  } catch {
    return initial
  }
}

export const contrastRatio = (hexA: string, hexB: string) => {
  const luminance = (hex: string) => {
    const clean = hex.replace('#', '')
    const values = [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16) / 255)
    const linear = values.map((v) =>
      v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4),
    )
    return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722
  }
  const a = luminance(hexA)
  const b = luminance(hexB)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

function applyTheme(data: AppData) {
  const root = document.documentElement
  root.style.setProperty('--accent', data.color)
  root.style.setProperty('--accent-soft', data.colorSoft)
  const light = contrastRatio(data.color, '#FFFFFF') > 3.2
  root.style.setProperty('--accent-contrast', light ? '#FFFFFF' : '#1A1A1A')
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData)
  const [drawerTaskId, setDrawerTaskId] = useState<string | null>(null)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const toastTimer = useRef<number | null>(null)

  const todayKey = toDateKey(new Date())
  const currentUser = data.members.find((m) => m.id === data.currentUserId) ?? data.members[0]

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }, [data])

  useEffect(() => {
    applyTheme(data)
  }, [data.color, data.colorSoft])

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'default') => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    setToast({ id: Date.now(), message, tone })
    toastTimer.current = window.setTimeout(() => setToast(null), 3200)
  }, [])

  const dismissToast = useCallback(() => setToast(null), [])
  const openGuide = useCallback(() => setGuideOpen(true), [])
  const closeGuide = useCallback(() => setGuideOpen(false), [])
  const replaceData = useCallback((next: AppData) => setData(next), [])
  const completeTour = useCallback(() => {
    setData((prev) => ({ ...prev, tourCompleted: true }))
    setGuideOpen(false)
  }, [])

  const addTask = useCallback(
    (input: NewTaskInput) => {
      const id = uid('task')
      const task: Task = {
        id,
        title: input.title.trim(),
        description: input.description?.trim() ?? '',
        status: 'open',
        priority: input.priority ?? 'medium',
        list: input.list?.trim() || '我的任務',
        due: input.due || relativeDateKey(0),
        dueTime: deadlineTime(input.dueTime),
        source: input.source ?? 'self',
        subtasks: (input.subtasks ?? [])
          .filter((subtask) => subtask.title.trim())
          .map((subtask) => ({
            id: uid('sub'),
            title: subtask.title.trim(),
            done: Boolean(subtask.done),
          })),
        repeat: input.repeat ?? 'none',
        repeatUntil: input.repeat && input.repeat !== 'none' ? input.repeatUntil : undefined,
        note: input.note?.trim() ?? '',
        noteId: input.noteId,
        assigneeIds: input.assigneeIds?.length ? input.assigneeIds : [data.currentUserId],
        focusMinutes: 0,
        createdAt: Date.now(),
      }
      setData((prev) => ({
        ...prev,
        tasks: [task, ...prev.tasks],
        categoryColors: assignCategoryColor(prev.categoryColors, task.list),
      }))
      showToast('任務已加入清單', 'success')
      return id
    },
    [data.currentUserId, showToast],
  )

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => (task.id === id ? { ...task, ...patch } : task)),
      categoryColors:
        typeof patch.list === 'string'
          ? assignCategoryColor(prev.categoryColors, patch.list)
          : prev.categoryColors,
    }))
  }, [])

  const deleteTask = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((task) => task.id !== id),
      notes: prev.notes.map((note) => ({
        ...note,
        linkedTaskIds: note.linkedTaskIds.filter((tid) => tid !== id),
      })),
    }))
    setDrawerTaskId(null)
    showToast('任務已刪除')
  }, [showToast])

  const toggleTask = useCallback(
    (id: string) => {
      const target = data.tasks.find((task) => task.id === id)
      if (!target) return
      const completing = target.status !== 'done'
      let nextTask: Task | null = null

      if (completing && target.repeat !== 'none' && target.repeatUntil) {
        const nextDue = nextRecurrenceDate(target.due, target.repeat, todayKey)
        const alreadyCreated = data.tasks.some((task) => task.recurrenceSourceId === target.id)
        if (nextDue && nextDue <= target.repeatUntil && !alreadyCreated) {
          nextTask = {
            id: uid('task'),
            title: target.title,
            description: target.description,
            status: 'open',
            priority: target.priority,
            list: target.list,
            due: nextDue,
            dueTime: deadlineTime(target.dueTime),
            source: target.source,
            subtasks: target.subtasks.map((subtask) => ({
              id: uid('sub'),
              title: subtask.title,
              done: false,
            })),
            repeat: target.repeat,
            repeatUntil: target.repeatUntil,
            recurrenceSourceId: target.id,
            note: target.note,
            noteId: target.noteId,
            assigneeIds: [...target.assigneeIds],
            focusMinutes: 0,
            createdAt: Date.now(),
          }
        }
      }

      setData((prev) => {
        const previousTarget = prev.tasks.find((task) => task.id === id)
        if (!previousTarget) return prev
        const nextDone = previousTarget.status !== 'done'
        const delta = nextDone ? 1 : -1
        const tasks = prev.tasks.map((task) => {
          if (task.id !== id) return task
          return {
            ...task,
            status: nextDone ? ('done' as const) : ('open' as const),
            completedAt: nextDone ? Date.now() : undefined,
          }
        })
        const members = prev.members.map((member) =>
          previousTarget.assigneeIds.includes(member.id)
            ? { ...member, tasksDone: Math.max(0, member.tasksDone + delta) }
            : member,
        )
        if (nextDone && nextTask) {
          return { ...prev, tasks: [nextTask, ...tasks], members }
        }
        if (!nextDone) {
          return {
            ...prev,
            tasks: tasks.filter(
              (task) => !(task.recurrenceSourceId === id && task.status === 'open'),
            ),
            members,
          }
        }
        return { ...prev, tasks, members }
      })

      if (!completing) {
        const hadNextOccurrence = data.tasks.some(
          (task) => task.recurrenceSourceId === id && task.status === 'open',
        )
        showToast(
          hadNextOccurrence
            ? '已移回待辦，同時移除下一次重複任務'
            : '已移回待辦',
          'success',
        )
        return
      }
      if (nextTask) {
        showToast(`任務完成，已建立下一次：${formatDeadline(nextTask.due, nextTask.dueTime)}`, 'success')
      } else if (target.repeat !== 'none' && target.repeatUntil) {
        showToast('任務完成，重複週期已結束', 'success')
      } else {
        showToast('完成一件重要的事', 'success')
      }
    },
    [data.tasks, showToast, todayKey],
  )

  const addSubtask = useCallback((taskId: string, title: string) => {
    const trimmed = title.trim()
    if (!trimmed) return
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              subtasks: [...task.subtasks, { id: uid('sub'), title: trimmed, done: false }],
            }
          : task,
      ),
    }))
  }, [])

  const toggleSubtask = useCallback((taskId: string, subtaskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              subtasks: task.subtasks.map((sub) =>
                sub.id === subtaskId ? { ...sub, done: !sub.done } : sub,
              ),
            }
          : task,
      ),
    }))
  }, [])

  const deleteSubtask = useCallback((taskId: string, subtaskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId
          ? { ...task, subtasks: task.subtasks.filter((sub) => sub.id !== subtaskId) }
          : task,
      ),
    }))
  }, [])

  const reorderSubtasks = useCallback((taskId: string, from: number, to: number) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => {
        if (task.id !== taskId) return task
        const next = [...task.subtasks]
        const [moved] = next.splice(from, 1)
        if (!moved) return task
        next.splice(to, 0, moved)
        return { ...task, subtasks: next }
      }),
    }))
  }, [])

  const addNote = useCallback(() => {
    const id = uid('note')
    const note: Note = {
      id,
      title: '未命名筆記',
      content: '',
      linkedTaskIds: [],
      updatedAt: Date.now(),
    }
    setData((prev) => ({ ...prev, notes: [note, ...prev.notes], selectedNoteId: id }))
    showToast('已建立新筆記', 'success')
    return id
  }, [showToast])

  const updateNote = useCallback((id: string, patch: Partial<Note>) => {
    setData((prev) => ({
      ...prev,
      notes: prev.notes.map((note) =>
        note.id === id ? { ...note, ...patch, updatedAt: Date.now() } : note,
      ),
    }))
  }, [])

  const deleteNote = useCallback(
    (id: string) => {
      setData((prev) => {
        const notes = prev.notes.filter((note) => note.id !== id)
        return {
          ...prev,
          notes,
          selectedNoteId:
            prev.selectedNoteId === id ? (notes[0]?.id ?? '') : prev.selectedNoteId,
          tasks: prev.tasks.map((task) =>
            task.noteId === id ? { ...task, noteId: undefined } : task,
          ),
        }
      })
      showToast('筆記已刪除')
    },
    [showToast],
  )

  const selectNote = useCallback((id: string) => {
    setData((prev) => ({ ...prev, selectedNoteId: id }))
  }, [])

  const toggleNoteTaskLink = useCallback((noteId: string, taskId: string) => {
    setData((prev) => {
      const note = prev.notes.find((item) => item.id === noteId)
      const willLink = Boolean(note && !note.linkedTaskIds.includes(taskId))
      return {
        ...prev,
        notes: prev.notes.map((item) => {
          if (item.id !== noteId) return item
          return {
            ...item,
            linkedTaskIds: willLink
              ? [...item.linkedTaskIds, taskId]
              : item.linkedTaskIds.filter((id) => id !== taskId),
            updatedAt: Date.now(),
          }
        }),
        tasks: prev.tasks.map((task) =>
          task.id === taskId
            ? {
                ...task,
                noteId: willLink ? noteId : task.noteId === noteId ? undefined : task.noteId,
              }
            : task,
        ),
      }
    })
  }, [])

  const updateMeeting = useCallback((id: string, patch: Partial<Meeting>) => {
    setData((prev) => ({
      ...prev,
      meetings: prev.meetings.map((meeting) =>
        meeting.id === id ? { ...meeting, ...patch } : meeting,
      ),
    }))
  }, [])

  const addMeeting = useCallback(() => {
    const id = uid('meeting')
    const next = new Date(Date.now() + 60 * 60 * 1000)
    next.setMinutes(0, 0, 0)
    const start = `${toDateKey(next)}T${String(next.getHours()).padStart(2, '0')}:00`
    const meeting: Meeting = {
      id,
      title: '未命名會議',
      start,
      duration: 45,
      participantIds: [data.currentUserId],
      status: 'upcoming',
      objective: '',
      notes: '',
      actionItems: [],
    }
    setData((prev) => ({ ...prev, meetings: [meeting, ...prev.meetings] }))
    showToast('已建立新會議', 'success')
    return id
  }, [data.currentUserId, showToast])

  const addActionItem = useCallback((meetingId: string) => {
    setData((prev) => ({
      ...prev,
      meetings: prev.meetings.map((meeting) =>
        meeting.id === meetingId
          ? {
              ...meeting,
              actionItems: [
                ...meeting.actionItems,
                {
                  id: uid('action'),
                  text: '',
                  assigneeId: prev.currentUserId,
                  due: relativeDateKey(1),
                },
              ],
            }
          : meeting,
      ),
    }))
  }, [])

  const updateActionItem = useCallback(
    (meetingId: string, actionId: string, patch: Partial<ActionItem>) => {
      setData((prev) => ({
        ...prev,
        meetings: prev.meetings.map((meeting) =>
          meeting.id === meetingId
            ? {
                ...meeting,
                actionItems: meeting.actionItems.map((item) =>
                  item.id === actionId ? { ...item, ...patch } : item,
                ),
              }
            : meeting,
        ),
      }))
    },
    [],
  )

  const convertActionItem = useCallback(
    (meetingId: string, actionId: string) => {      const meeting = data.meetings.find((m) => m.id === meetingId)
      const item = meeting?.actionItems.find((a) => a.id === actionId)
      if (!meeting || !item) return
      if (item.taskId) {
        showToast('這條行動項已轉為任務')
        return
      }
      if (!item.text.trim()) {
        showToast('請先寫下行動項內容', 'warning')
        return
      }
      const taskId = uid('task')
      const task: Task = {
        id: taskId,
        title: item.text.trim(),
        description: `來自會議「${meeting.title}」`,
        status: 'open',
        priority: 'medium',
        list: '會議',
        due: item.due,
        dueTime: '23:59',
        source: 'meeting',
        subtasks: [],
        repeat: 'none',
        note: '',
        assigneeIds: [item.assigneeId],
        focusMinutes: 0,
        createdAt: Date.now(),
      }
      setData((prev) => ({
        ...prev,
        tasks: [task, ...prev.tasks],
        meetings: prev.meetings.map((m) =>
          m.id === meetingId
            ? {
                ...m,
                actionItems: m.actionItems.map((a) =>
                  a.id === actionId ? { ...a, taskId } : a,
                ),
              }
            : m,
        ),
      }))
      showToast('已轉為任務並指派給成員', 'success')
    },
    [data.meetings, showToast],
  )

  const addCalendarEvent = useCallback(
    (input: NewCalendarEventInput) => {
      const id = uid('event')
      const event: CalendarEvent = {
        id,
        title: input.title.trim(),
        description: input.description?.trim() ?? '',
        date: input.date,
        startTime: deadlineTime(input.startTime || '09:00'),
        endTime: deadlineTime(input.endTime || '10:00'),
        location: input.location?.trim() ?? '',
        notes: input.notes?.trim() ?? '',
        category: input.category?.trim() || '活動',
        createdAt: Date.now(),
      }
      setData((prev) => ({
        ...prev,
        events: [...prev.events, event],
        categoryColors: assignCategoryColor(prev.categoryColors, event.category),
      }))
      showToast('活動已加入行事曆', 'success')
      return id
    },
    [showToast],
  )

  const updateCalendarEvent = useCallback((id: string, patch: Partial<CalendarEvent>) => {
    setData((prev) => ({
      ...prev,
      events: prev.events.map((event) => (event.id === id ? { ...event, ...patch } : event)),
      categoryColors:
        typeof patch.category === 'string'
          ? assignCategoryColor(prev.categoryColors, patch.category)
          : prev.categoryColors,
    }))
  }, [])

  const deleteCalendarEvent = useCallback(
    (id: string) => {
      setData((prev) => ({ ...prev, events: prev.events.filter((event) => event.id !== id) }))
      showToast('活動已刪除')
    },
    [showToast],
  )

  const markNotificationRead = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n,
      ),
    }))
  }, [])
  const markAllNotificationsRead = useCallback(() => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }))
  }, [])

  const addNotification = useCallback(
    (input: { group: 'due' | 'assigned'; title: string; body: string; taskId?: string }) => {
      setData((prev) => {
        const duplicate = prev.notifications.some(
          (item) =>
            item.title === input.title &&
            item.taskId === input.taskId &&
            Date.now() - item.time < 3 * 60 * 60 * 1000,
        )
        if (duplicate) return prev
        return {
          ...prev,
          notifications: [
            {
              id: uid('notif'),
              group: input.group,
              title: input.title,
              body: input.body,
              taskId: input.taskId,
              time: Date.now(),
              read: false,
            },
            ...prev.notifications,
          ].slice(0, 60),
        }
      })
    },
    [],
  )

  const setNotifyPref = useCallback((patch: Partial<AppData['notifyPrefs']>) => {
    setData((prev) => ({ ...prev, notifyPrefs: { ...prev.notifyPrefs, ...patch } }))
  }, [])

  const updateMemberRole = useCallback(
    (id: string, role: Role) => {
      setData((prev) => ({
        ...prev,
        members: prev.members.map((member) => {
          if (member.id === id) {
            if (member.role === 'owner') return member
            return { ...member, role }
          }
          return member
        }),
      }))
      showToast('成員權限已更新', 'success')
    },
    [showToast],
  )

  const addMember = useCallback(
    (input: { name: string; email: string; role?: Role }) => {
      const name = input.name.trim()
      if (!name) return
      const role = input.role ?? 'member'
      const palette = ['#6D6258', '#6B7A5A', '#A5765B', '#596778', '#8B6B4A']
      setData((prev) => ({
        ...prev,
        members: [
          ...prev.members,
          {
            id: uid('member'),
            name,
            email: input.email.trim(),
            role,
            title: role === 'admin' ? 'Admin' : '團隊成員',
            initials: name.slice(0, 1),
            color: palette[prev.members.length % palette.length],
            tasksDone: 0,
            focusMinutes: 0,
            streak: 0,
          },
        ],
      }))
      showToast(`${name} 已加入，可以在任務與會議中指派`, 'success')
    },
    [showToast],
  )

  const setMode = useCallback((mode: Mode) => {
    setData((prev) => ({
      ...prev,
      workspace: { ...prev.workspace, mode },
      workspaces: prev.workspaces.map((ws) =>
        ws.id === prev.workspace.id ? { ...ws, mode } : ws,
      ),
      modules: getModulesForMode(mode),
    }))
  }, [])

  const switchWorkspace = useCallback(
    (id: string) => {
      const target = data.workspaces.find((ws) => ws.id === id)
      if (!target) return
      setData((prev) => ({ ...prev, workspace: target }))
      showToast(`已切換至 ${target.name}`)
    },
    [data.workspaces, showToast],
  )

  const setBrand = useCallback(
    (patch: Partial<Pick<AppData, 'color' | 'colorSoft' | 'logo'>> & { name?: string }) => {
      setData((prev) => {
        const next = { ...prev, ...patch }
        next.workspace = {
          ...prev.workspace,
          name: patch.name ?? prev.workspace.name,
        }
        next.workspaces = prev.workspaces.map((ws) =>
          ws.id === prev.workspace.id
            ? { ...ws, name: patch.name ?? ws.name }
            : ws,
        )
        return next
      })
    },
    [],
  )

  const toggleModule = useCallback((id: ModuleId) => {
    setData((prev) => ({
      ...prev,
      modules: prev.modules.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m)),
    }))
  }, [])

  const moveModule = useCallback((from: number, to: number) => {
    setData((prev) => {
      const modules = [...prev.modules]
      const [moved] = modules.splice(from, 1)
      if (!moved) return prev
      modules.splice(to, 0, moved)
      return { ...prev, modules }
    })
  }, [])

  const updateFocusGoals = useCallback(
    (patch: Partial<Pick<AppData['focus'], 'dailyGoal' | 'weeklyGoal'>>) => {
      setData((prev) => ({ ...prev, focus: { ...prev.focus, ...patch } }))
    },
    [],
  )

  const updateReward = useCallback((id: string, patch: Partial<RewardCard>) => {
    setData((prev) => ({
      ...prev,
      rewards: prev.rewards.map((reward) =>
        reward.id === id ? { ...reward, ...patch } : reward,
      ),
    }))
  }, [])

  const addReward = useCallback(() => {
    setData((prev) => ({
      ...prev,
      rewards: [
        ...prev.rewards,
        {
          id: uid('reward'),
          title: '新的獎勵',
          quote: '為今天的專注，留下一點值得記住的事。',
          image: '/reward-1.svg',
          isPremium: false,
        },
      ],
    }))
    showToast('已新增一張獎勵卡', 'success')
  }, [showToast])

  const removeReward = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        rewards: prev.rewards.filter((reward) => reward.id !== id),
      }))
      showToast('獎勵卡已移除')
    },
    [showToast],
  )

  const updatePhrase = useCallback((id: string, body: string) => {
    setData((prev) => ({
      ...prev,
      phrases: prev.phrases.map((phrase) =>
        phrase.id === id ? { ...phrase, body } : phrase,
      ),
    }))
  }, [])

  const setReportRange = useCallback((range: 'daily' | 'weekly') => {
    setData((prev) => ({ ...prev, reportRange: range }))
  }, [])

  const completeOnboarding = useCallback(
    (input: OnboardingInput) => {
      setData((prev) => {
        const displayName = input.displayName.trim() || '你'
        const email = input.email.trim()
        const workspaceName = input.workspaceName.trim() || '我的工作區'
        const firstTaskTitle = input.firstTask?.trim()
        const firstTask: Task | null = firstTaskTitle
          ? {
              id: uid('task'),
              title: firstTaskTitle,
              description: '',
              status: 'open',
              priority: 'high',
              list: '我的任務',
              due: relativeDateKey(0),
              dueTime: '23:59',
              source: 'self',
              subtasks: [],
              repeat: 'none',
              note: '',
              assigneeIds: [prev.currentUserId],
              focusMinutes: 0,
              createdAt: Date.now(),
            }
          : null

        return {
          ...prev,
          workspace: {
            ...prev.workspace,
            name: workspaceName,
            mark: workspaceName.slice(0, 1).toUpperCase(),
          },
          workspaces: [
            {
              ...prev.workspace,
              name: workspaceName,
              mark: workspaceName.slice(0, 1).toUpperCase(),
            },
          ],
          modules: getModulesForMode(prev.workspace.mode),
          members: prev.members.map((member) =>
            member.id === prev.currentUserId
              ? {
                  ...member,
                  name: displayName,
                  email,
                  initials: displayName.slice(0, 1),
                  title: '工作區擁有者',
                }
              : member,
          ),
          focus: {
            ...prev.focus,
            dailyGoal: input.dailyGoal,
            weeklyGoal: input.dailyGoal * 5,
          },
          notifyPrefs: {
            ...prev.notifyPrefs,
            morningDigest: input.morningDigest,
          },
          tasks: firstTask ? [firstTask, ...prev.tasks] : prev.tasks,
          categoryColors: firstTask
            ? assignCategoryColor(prev.categoryColors, firstTask.list)
            : prev.categoryColors,
          onboardingCompleted: true,
        }
      })
      setGuideOpen(false)
      showToast('工作區已準備好，開始你的第一個專注日', 'success')
    },
    [showToast],
  )

  const resetWorkspace = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setData(createInitialData())
    setGuideOpen(true)
    showToast('工作區已清除，重新開始設定', 'success')
  }, [showToast])

  const recordFocus = useCallback(
    ({ minutes, taskId }: { minutes: number; taskId?: string }) => {
      const valid = minutes >= 10
      const rounded = Math.max(0, Math.round(minutes))
      const nextTotal = data.focus.todayMinutes + (valid ? rounded : 0)
      const goalReached =
        valid &&
        nextTotal >= data.focus.dailyGoal &&
        data.focus.lastGoalDate !== todayKey
      const weekIndex = Math.min(6, Math.max(0, new Date().getDay() === 0 ? 6 : new Date().getDay() - 1))
      const session: FocusSession = {
        id: uid('focus'),
        taskId,
        minutes: rounded,
        startedAt: Date.now() - rounded * 60000,
        endedAt: Date.now(),
        valid,
        goalReached,
      }
      setData((prev) => {
        const weekBars = [...prev.focus.weekBars]
        weekBars[weekIndex] = (weekBars[weekIndex] ?? 0) + (valid ? rounded : 0)
        return {
          ...prev,
          focus: {
            ...prev.focus,
            todayMinutes: prev.focus.todayMinutes + (valid ? rounded : 0),
            weekMinutes: prev.focus.weekMinutes + (valid ? rounded : 0),
            weekBars,
            sessions: [session, ...prev.focus.sessions],
            streak: goalReached ? prev.focus.streak + 1 : prev.focus.streak,
            lastGoalDate: goalReached ? todayKey : prev.focus.lastGoalDate,
          },
          members: prev.members.map((member) =>
            member.id === prev.currentUserId
              ? {
                  ...member,
                  focusMinutes: member.focusMinutes + (valid ? rounded : 0),
                  streak: goalReached ? member.streak + 1 : member.streak,
                }
              : member,
          ),
          tasks: taskId
            ? prev.tasks.map((task) =>
                task.id === taskId
                  ? {
                      ...task,
                      focusMinutes: task.focusMinutes + (valid ? rounded : 0),
                    }
                  : task,
              )
            : prev.tasks,
        }
      })
      return { goalReached, valid }
    },
    [data.focus.dailyGoal, data.focus.lastGoalDate, data.focus.todayMinutes, todayKey],
  )

  const lowContrast = useMemo(() => {
    const whiteRatio = contrastRatio(data.color, '#FFFFFF')
    const darkRatio = contrastRatio(data.color, '#1A1A1A')
    return Math.max(whiteRatio, darkRatio) < 3
  }, [data.color])

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      todayKey,
      currentUser,
      replaceData,
      drawerTaskId,
      notificationOpen,
      mobileNavOpen,
      guideOpen,
      toast,
      lowContrast,
      openTask: setDrawerTaskId,
      openGuide,
      closeGuide,
      completeTour,
      setNotificationOpen,
      setMobileNavOpen,
      showToast,
      dismissToast,
      addTask,
      updateTask,
      deleteTask,
      toggleTask,
      addSubtask,
      toggleSubtask,
      deleteSubtask,
      reorderSubtasks,
      addNote,
      updateNote,
      deleteNote,
      selectNote,
      toggleNoteTaskLink,
      updateMeeting,
      addMeeting,
      addActionItem,
      updateActionItem,
      convertActionItem,
      addCalendarEvent,
      updateCalendarEvent,
      deleteCalendarEvent,
      markNotificationRead,
      markAllNotificationsRead,
      addNotification,
      setNotifyPref,
      updateMemberRole,
      addMember,
      setMode,
      switchWorkspace,
      setBrand,
      toggleModule,
      moveModule,
      updateFocusGoals,
      updateReward,
      addReward,
      removeReward,
      updatePhrase,
      setReportRange,
      completeOnboarding,
      resetWorkspace,
      recordFocus,
    }),
    [
      data,
      todayKey,
      currentUser,
      replaceData,
      drawerTaskId,
      notificationOpen,
      mobileNavOpen,
      guideOpen,
      toast,
      lowContrast,
      openGuide,
      closeGuide,
      showToast,
      dismissToast,
      addTask,
      updateTask,
      deleteTask,
      toggleTask,
      addSubtask,
      toggleSubtask,
      deleteSubtask,
      reorderSubtasks,
      addNote,
      updateNote,
      deleteNote,
      selectNote,
      toggleNoteTaskLink,
      updateMeeting,
      addMeeting,
      addActionItem,
      updateActionItem,
      convertActionItem,
      addCalendarEvent,
      updateCalendarEvent,
      deleteCalendarEvent,
      markNotificationRead,
      markAllNotificationsRead,
      addNotification,
      setNotifyPref,
      updateMemberRole,
      addMember,
      setMode,
      switchWorkspace,
      setBrand,
      toggleModule,
      moveModule,
      updateFocusGoals,
      updateReward,
      addReward,
      removeReward,
      updatePhrase,
      setReportRange,
      completeOnboarding,
      resetWorkspace,
      recordFocus,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}

export type { ModuleId, Task, Mode, NotificationGroup, WorkspaceProfile, Subtask }
