// ORDUE Core Types
// Aligned with CTO Report Section 4 — Data Model

export type UserRole = 'owner' | 'admin' | 'member';
export type TaskStatus = 'pending' | 'in_progress' | 'completed';
export type FocusStatus = 'active' | 'paused' | 'finished';
export type ModuleId = 'tasks' | 'focus' | 'calendar' | 'notes' | 'meetings' | 'reports' | 'settings';

// --- Multi-tenant / Workspace ---
export interface Workspace {
  id: string;
  name: string;
  orgId: string;
  createdAt: number;
  updatedAt: number;
}

export interface Org {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

export interface WorkspaceMember {
  uid: string;
  role: UserRole;
  joinedAt: number;
}

// --- Tasks ---
export interface Task {
  id: string;
  workspaceId: string;
  title: string;
  description?: string;
  status: TaskStatus;
  dueDate?: number;
  createdAt: number;
  updatedAt: number;
  createdBy: string;
  assignedTo?: string[];
  focusMinutes: number;
  completedAt?: number;
}

// --- Focus Sessions ---
export interface FocusSession {
  id: string;
  workspaceId: string;
  taskId?: string;
  uid: string;
  accumulatedMinutes: number;
  validForGoal: boolean; // >= 10 minutes
  status: FocusStatus;
  startedAt: number;
  pausedAt?: number;
  endedAt?: number;
  createdAt: number;
}

// --- Streaks ---
export interface Streak {
  uid: string;
  workspaceId: string;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string; // YYYY-MM-DD
  totalActiveDays: number;
  updatedAt: number;
}

// --- Notes ---
export interface Note {
  id: string;
  workspaceId: string;
  title: string;
  content: string;
  linkedTaskIds: string[];
  createdAt: number;
  updatedAt: number;
  createdBy: string;
}

// --- Meetings (Enterprise) ---
export interface Meeting {
  id: string;
  workspaceId: string;
  title: string;
  date: number;
  minutes: string;
  actionItems: string[];
  createdAt: number;
  createdBy: string;
}

// --- Recognition Logs (Enterprise) ---
export interface RecognitionLog {
  id: string;
  workspaceId: string;
  toUid: string;
  fromUid: string;
  message: string;
  context: 'goal-achieved' | 'streak-milestone' | 'overdue-recovery' | 'consistent-effort';
  createdAt: number;
}

// --- Reports (Enterprise) ---
export interface Report {
  id: string;
  workspaceId: string;
  type: 'daily' | 'weekly';
  periodStart: number;
  periodEnd: number;
  generatedAt: number;
  taskCompleted: number;
  totalFocusMinutes: number;
  memberStats: Record<string, { tasks: number; focusMinutes: number }>;
}

// --- Settings ---
export interface BrandSettings {
  name: string;
  logo?: string;
  primaryColor?: string;
}

export interface ModuleSettings {
  tasks: boolean;
  focus: boolean;
  calendar: boolean;
  notes: boolean;
  meetings: boolean;
  reports: boolean;
}

export interface RewardPool {
  id: string;
  cards: RewardCard[];
}

export interface RewardCard {
  id: string;
  title: string;
  description: string;
  icon?: string; // optional image URL; falls back to text-only
}

export interface InviteCode {
  code: string;
  workspaceId: string;
  role: UserRole;
  expiresAt?: number;
  usedBy?: string;
  usedAt?: number;
}

export interface WorkspaceSettings {
  brand: BrandSettings;
  modules: ModuleSettings;
  rewardPool?: RewardPool;
  inviteCodes: InviteCode[];
}

// --- User Profile ---
export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  createdAt: number;
}

// --- Auth State ---
export interface AuthState {
  user: UserProfile | null;
  loading: boolean;
  error: string | null;
}

// --- Workspace State ---
export interface WorkspaceState {
  currentOrg: Org | null;
  currentWorkspace: Workspace | null;
  members: WorkspaceMember[];
  settings: WorkspaceSettings | null;
  loading: boolean;
}

// --- Offline Queue ---
export interface QueuedOperation {
  id: string;
  type: 'create' | 'update' | 'delete';
  collection: string;
  docId?: string;
  payload: Record<string, unknown>;
  path: string;
  timestamp: number;
  uid: string;
  orgId: string;
  workspaceId: string;
}

// --- Navigation ---
export interface ModuleManifest {
  id: ModuleId;
  name: string;
  nav: { label: string; path: string }[];
  routes: string[];
}