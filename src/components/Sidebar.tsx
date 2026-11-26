import { useLocation, useNavigate } from 'react-router-dom'
import { Icon, OrdueMark, type IconName } from './Icons'
import { ProgressRing } from './ui'
import { useApp } from '../store/AppStore'
import { dailyQuote } from '../lib/dailyQuotes'
import type { ModuleId } from '../store/types'

const navMeta: Record<ModuleId, { label: string; icon: IconName; hint?: string }> = {
  today: { label: '今日', icon: 'sun' },
  tasks: { label: '任務', icon: 'tasks' },
  calendar: { label: '行事曆', icon: 'calendar' },
  focus: { label: '專注', icon: 'timer' },
  reports: { label: '彙報', icon: 'chart' },
  notify: { label: '提醒', icon: 'bell' },
  settings: { label: '設定', icon: 'settings' },
}

export const modulePaths: Record<ModuleId, string> = {
  today: '/',
  tasks: '/tasks',
  calendar: '/calendar',
  focus: '/focus',
  reports: '/reports',
  notify: '/notify',
  settings: '/settings',
}

export function Sidebar() {
  const { data, mobileNavOpen, setMobileNavOpen } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const openTasks = data.tasks.filter((t) => t.status === 'open').length
  const unread = data.notifications.filter((n) => !n.read).length
  const goalPct = Math.min(100, Math.round((data.focus.todayMinutes / data.focus.dailyGoal) * 100))

  const enabled = data.modules.filter((module) => module.enabled)
  const mainModules = enabled.filter((module) => module.id !== 'settings' && module.id !== 'notify')
  const utilityModules = enabled.filter((module) => module.id === 'notify')
  const settingsEnabled = enabled.some((module) => module.id === 'settings')

  const go = (id: ModuleId) => {
    navigate(modulePaths[id])
    setMobileNavOpen(false)
  }

  const navItem = (module: { id: ModuleId; enabled: boolean }, utility = false) => {
    const meta = navMeta[module.id]
    const active = location.pathname === modulePaths[module.id]
    const badge =
      module.id === 'tasks' ? openTasks : module.id === 'notify' ? unread : undefined
    return (
      <button
        key={module.id}
        type="button"
        className={`nav-item ${active ? 'is-active' : ''} ${utility ? 'is-utility' : ''}`}
        onClick={() => go(module.id)}
        aria-current={active ? 'page' : undefined}
        data-tour={module.id}
      >
        <span className="nav-indicator" />
        <Icon name={meta.icon} size={19} />
        <span className="nav-label">{meta.label}</span>
        {badge ? <span className="nav-badge">{badge}</span> : null}
      </button>
    )
  }

  const sidebar = (
    <aside className={`sidebar ${mobileNavOpen ? 'is-open' : ''}`}>
      <div className="sidebar-mobile-head">
        <span className="brand-lockup">
          <OrdueMark size={24} color="var(--accent)" />
          <span className="brand-word">ORDUE</span>
        </span>
        <button type="button" className="icon-btn" onClick={() => setMobileNavOpen(false)} aria-label="關閉選單">
          <Icon name="x" size={18} />
        </button>
      </div>

      <div className="sidebar-mode-card">
        <span className="mode-chip">
          <Icon name="sparkle" size={12} />
          {dailyQuote().english}
        </span>
        <p>{dailyQuote().short}</p>
      </div>

      <nav className="sidebar-nav" aria-label="主要導航">
        <div className="nav-section-label">WORKSPACE</div>
        {mainModules.map((module) => navItem(module))}
        {utilityModules.length > 0 && (
          <>
            <div className="nav-section-label">ACTIVITY</div>
            {utilityModules.map((module) => navItem(module, true))}
          </>
        )}
      </nav>

      <div className="sidebar-spacer" />

      <div className="sidebar-focus">
        <div className="sidebar-focus-row">
          <div>
            <span className="eyebrow">TODAY'S FOCUS</span>
            <strong>{data.focus.todayMinutes} <em>/ {data.focus.dailyGoal} min</em></strong>
          </div>
          <ProgressRing
            value={data.focus.todayMinutes}
            max={data.focus.dailyGoal}
            size={42}
            stroke={3}
          >
            <span className="sidebar-ring-label">{goalPct}%</span>
          </ProgressRing>
        </div>
        <div className="sidebar-focus-bar">
          <span style={{ width: `${goalPct}%` }} />
        </div>
        <div className="sidebar-streak">
          <Icon name="flame" size={15} />
          連續 {data.focus.streak} 天
          <span className="freeze-badge">{data.focus.freezeCards} 張凍結卡</span>
        </div>
      </div>

      {settingsEnabled && (
        <div className="sidebar-settings">
          {navItem({ id: 'settings', enabled: true })}
        </div>
      )}

      <div className="sidebar-foot">
        <span className="sync-foot"><span className="sync-dot" /> 所有變更已儲存</span>
        <span className="version">ORDUE v1.0</span>
      </div>
    </aside>
  )

  return (
    <>
      {sidebar}
      {mobileNavOpen && (
        <button
          type="button"
          className="mobile-nav-scrim"
          onClick={() => setMobileNavOpen(false)}
          aria-label="關閉選單"
        />
      )}
    </>
  )
}
