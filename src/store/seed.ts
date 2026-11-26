import type { AppData, Mode, ModuleConfig } from './types'

const allModules: ModuleConfig['id'][] = [
  'today',
  'tasks',
  'calendar',
  'focus',
  'reports',
  'notify',
  'settings',
]

export const getModulesForMode = (_mode: Mode): ModuleConfig[] =>
  allModules.map((id) => ({ id, enabled: true }))

const defaultPhrases = [
  {
    id: 'p1',
    title: '穩定輸出',
    body: '你在「{{task}}」投入了 {{minutes}} 分鐘，這份穩定是團隊最可靠的節奏。',
  },
  {
    id: 'p2',
    title: '準時交付',
    body: '謝謝你讓「{{task}}」準時落地。可靠的交付，讓整個團隊都能更安心往前。',
  },
  {
    id: 'p3',
    title: '專注典範',
    body: '這週你累積了 {{minutes}} 分鐘的高強度專注，為團隊示範了深度工作的樣子。',
  },
  {
    id: 'p4',
    title: '即刻行動',
    body: '會議才剛結束，「{{task}}」就有了清楚的下一步。謝謝你把討論變成行動。',
  },
]

export const createInitialData = (): AppData => ({
  workspace: {
    id: 'workspace',
    name: '我的工作區',
    mode: 'personal',
    mark: 'O',
  },
  workspaces: [
    {
      id: 'workspace',
      name: '我的工作區',
      mode: 'personal',
      mark: 'O',
    },
  ],
  color: '#C45C26',
  colorSoft: '#F8EDE6',
  modules: getModulesForMode('personal'),
  tasks: [],
  notes: [],
  meetings: [],
  events: [],
  notifications: [],
  members: [
    {
      id: 'owner',
      name: '你',
      email: '',
      role: 'owner',
      title: '工作區擁有者',
      initials: '你',
      color: '#C45C26',
      tasksDone: 0,
      focusMinutes: 0,
      streak: 0,
    },
  ],
  currentUserId: 'owner',
  rewards: [],
  focus: {
    dailyGoal: 60,
    weeklyGoal: 300,
    todayMinutes: 0,
    weekMinutes: 0,
    streak: 0,
    freezeCards: 0,
    weekBars: [0, 0, 0, 0, 0, 0, 0],
    sessions: [],
  },
  categoryColors: {
    我的任務: 0,
    活動: 3,
  },
  notifyPrefs: {
    morningDigest: false,
    dueReminder: false,
    tone: 'warm',
  },
  phrases: defaultPhrases,
  selectedNoteId: '',
  reportRange: 'daily',
  onboardingCompleted: false,
  tourCompleted: false,
})
