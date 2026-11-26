export type Mode = 'personal' | 'creator' | 'enterprise'
export type ModuleId =
  | 'today'
  | 'tasks'
  | 'calendar'
  | 'focus'
  | 'reports'
  | 'notify'
  | 'settings'

export type TaskPriority = 'high' | 'medium' | 'low'
export type TaskStatus = 'open' | 'done'
export type TaskSource = 'self' | 'meeting' | 'creator'

export interface Subtask {
  id: string
  title: string
  done: boolean
}

export interface Task {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  list: string
  due: string // YYYY-MM-DD
  dueTime?: string
  source: TaskSource
  subtasks: Subtask[]
  repeat: 'none' | 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'yearly'
  repeatUntil?: string
  recurrenceSourceId?: string
  note: string
  noteId?: string
  assigneeIds: string[]
  focusMinutes: number
  createdAt: number
  completedAt?: number
}

export type Role = 'owner' | 'admin' | 'member'

export interface Member {
  id: string
  name: string
  email: string
  role: Role
  title: string
  initials: string
  color: string
  tasksDone: number
  focusMinutes: number
  streak: number
}

export interface ActionItem {
  id: string
  text: string
  assigneeId: string
  due: string
  taskId?: string
}

export interface Meeting {
  id: string
  title: string
  start: string // ISO-like local datetime YYYY-MM-DDTHH:mm
  duration: number
  participantIds: string[]
  status: 'upcoming' | 'ended'
  objective: string
  notes: string
  actionItems: ActionItem[]
}

export interface Note {
  id: string
  title: string
  content: string
  linkedTaskIds: string[]
  updatedAt: number
}

export interface CalendarEvent {
  id: string
  title: string
  description: string
  date: string
  startTime: string
  endTime: string
  location: string
  notes: string
  category: string
  createdAt: number
}

export type NotificationGroup = 'due' | 'assigned'

export interface NotificationItem {
  id: string
  group: NotificationGroup
  title: string
  body: string
  time: number
  read: boolean
  taskId?: string
}

export interface RewardCard {
  id: string
  title: string
  quote: string
  image: string
  isPremium: boolean
}

export interface FocusSession {
  id: string
  taskId?: string
  minutes: number
  startedAt: number
  endedAt: number
  valid: boolean
  goalReached: boolean
}

export interface WorkspaceProfile {
  id: string
  name: string
  mode: Mode
  mark: string
}

export interface ModuleConfig {
  id: ModuleId
  enabled: boolean
}

export interface PhraseTemplate {
  id: string
  title: string
  body: string
}

export interface AppData {
  workspace: WorkspaceProfile
  workspaces: WorkspaceProfile[]
  color: string
  colorSoft: string
  logo?: string
  modules: ModuleConfig[]
  tasks: Task[]
  notes: Note[]
  meetings: Meeting[]
  events: CalendarEvent[]
  notifications: NotificationItem[]
  members: Member[]
  currentUserId: string
  rewards: RewardCard[]
  focus: {
    dailyGoal: number
    weeklyGoal: number
    todayMinutes: number
    weekMinutes: number
    streak: number
    freezeCards: number
    weekBars: number[]
    sessions: FocusSession[]
    lastGoalDate?: string
  }
  categoryColors: Record<string, number>
  notifyPrefs: {
    morningDigest: boolean
    dueReminder: boolean
    tone: 'warm' | 'business'
  }
  phrases: PhraseTemplate[]
  selectedNoteId: string
  reportRange: 'daily' | 'weekly'
  onboardingCompleted: boolean
  tourCompleted: boolean
}
