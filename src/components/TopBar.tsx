import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Icon, OrdueMark } from './Icons'
import { Avatar } from './ui'
import { useApp } from '../store/AppStore'
import { relativeTime } from '../lib/date'
import { logoutAccount } from '../services/localAuth'
import { cloudSignOut, isCloudEnabled } from '../services/cloud'
import type { NotificationGroup } from '../store/types'

function useOutsideClose(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])
  return ref
}

export function TopBar() {
  const {
    data,
    currentUser,
    setMobileNavOpen,
    setNotificationOpen,
    openGuide,
  } = useApp()
  const navigate = useNavigate()
  const [workspaceOpen, setWorkspaceOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const workspaceRef = useOutsideClose(() => setWorkspaceOpen(false))
  const profileRef = useOutsideClose(() => setProfileOpen(false))
  const unread = data.notifications.filter((n) => !n.read).length

  return (
    <header className="topbar">
      <div className="topbar-brand">
        <button
          type="button"
          className="mobile-menu-btn icon-btn"
          onClick={() => setMobileNavOpen(true)}
          aria-label="開啟選單"
        >
          <Icon name="menu" size={21} />
        </button>
        <button type="button" className="brand-lockup" onClick={() => navigate('/')} aria-label="ORDUE 首頁">
          <OrdueMark size={25} color="var(--accent)" />
          <span className="brand-word">ORDUE</span>
        </button>
      </div>

      <div className="workspace-switcher" ref={workspaceRef}>
        <button
          type="button"
          className={`workspace-trigger ${workspaceOpen ? 'is-open' : ''}`}
          onClick={() => setWorkspaceOpen((open) => !open)}
        >
          <span className="workspace-avatar">{data.workspace.mark}</span>
          <span className="workspace-meta">
            <span className="workspace-name">{data.workspace.name}</span>
            <span className="workspace-mode">Workspace</span>
          </span>
          <Icon name="chevron-down" size={14} />
        </button>
        {workspaceOpen && (
          <div className="popover workspace-popover">
            <div className="popover-heading">目前工作區</div>
            <button
              type="button"
              className="workspace-option is-active"
              onClick={() => setWorkspaceOpen(false)}
            >
              <span className="workspace-avatar">{data.workspace.mark}</span>
              <span>
                <strong>{data.workspace.name}</strong>
                <small>你的工作區</small>
              </span>
              <Icon name="check" size={15} />
            </button>
            <div className="popover-sep" />
            <button type="button" className="popover-link" onClick={() => { setWorkspaceOpen(false); navigate('/settings') }}>
              <Icon name="settings" size={15} />
              品牌與工作區設定
            </button>
            <button type="button" className="popover-link" onClick={() => { setWorkspaceOpen(false); openGuide() }}>
              <Icon name="help" size={15} />
              重新觀看使用指南
            </button>
          </div>
        )}
      </div>

      <SearchBox />

      <div className="topbar-actions">
        <span className="sync-status" title="所有變更已儲存在這個瀏覽器">
          <span className="sync-dot" />
          <span className="sync-label">已儲存</span>
        </span>
        <button
          type="button"
          className="icon-btn help-btn"
          aria-label="使用指南"
          title="使用指南"
          onClick={openGuide}
        >
          <Icon name="help" size={18} />
        </button>
        <button
          type="button"
          className="icon-btn bell-btn"
          aria-label={`通知${unread ? `，${unread} 則未讀` : ''}`}
          onClick={() => setNotificationOpen(true)}
        >
          <Icon name="bell" size={19} />
          {unread > 0 && <span className="bell-dot">{unread}</span>}
        </button>
        <div className="profile-wrap" ref={profileRef}>
          <button
            type="button"
            className="profile-trigger"
            onClick={() => setProfileOpen((open) => !open)}
            aria-label="個人選單"
          >
            <Avatar member={currentUser} size={30} />
            <span className="profile-name">{currentUser.name}</span>
            <Icon name="chevron-down" size={13} />
          </button>
          {profileOpen && (
            <div className="popover profile-popover">
              <div className="profile-card">
                <Avatar member={currentUser} size={40} />
                <div>
                  <strong>{currentUser.name}</strong>
                  <small>{currentUser.email || '本機工作區'}</small>
                </div>
              </div>
              <div className="profile-stat-row">
                <span><strong>{data.focus.streak}</strong> 連續達標</span>
                <span><strong>{data.focus.todayMinutes}</strong> 今日專注</span>
              </div>
              <div className="popover-sep" />
              <button type="button" className="popover-link" onClick={() => { setProfileOpen(false); openGuide() }}>
                <Icon name="help" size={15} /> 使用指南
              </button>
              <button type="button" className="popover-link" onClick={() => { setProfileOpen(false); navigate('/settings') }}>
                <Icon name="user" size={15} /> 帳號與工作區
              </button>
              <div className="popover-sep" />
              <button type="button" className="popover-link" onClick={async () => {
                if (isCloudEnabled()) {
                  await cloudSignOut()
                  localStorage.removeItem('ordue-workspace-v3')
                }
                logoutAccount()
                window.location.reload()
              }}>
                <Icon name="logout" size={15} /> 登出
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

function SearchBox() {
  const { data, openTask, openGuide } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const wrapRef = useOutsideClose(() => setOpen(false))

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      }
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  const q = query.trim().toLowerCase()
  const results = useMemo(() => {
    if (!q) return { tasks: [] as typeof data.tasks }
    return {
      tasks: data.tasks.filter((t) => t.title.toLowerCase().includes(q) || t.list.toLowerCase().includes(q)).slice(0, 6),
    }
  }, [q, data.tasks])

  const total = results.tasks.length

  const goTask = (id: string) => {
    navigate('/tasks')
    openTask(id)
    setOpen(false)
    setQuery('')
  }

  return (
    <div className="global-search" ref={wrapRef}>
      <div className={`search-shell ${open ? 'is-open' : ''}`}>
        <Icon name="search" size={17} />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder="搜尋任務或類別"
          aria-label="全域搜尋"
        />
        <kbd>⌘ K</kbd>
      </div>
      {open && (
        <div className="search-results popover">
          {!q && (
            <div className="search-hint">
              <span className="eyebrow">QUICK START</span>
              <p>輸入關鍵字，快速找到工作區裡的任務。</p>
              <button type="button" onClick={() => { navigate('/tasks'); setOpen(false) }}>
                <Icon name="tasks" size={15} /> 前往任務
                <Icon name="arrow-up-right" size={14} />
              </button>
              <button type="button" onClick={() => { setOpen(false); openGuide() }}>
                <Icon name="help" size={15} /> 開啟功能導覽
                <Icon name="arrow-up-right" size={14} />
              </button>
              <button type="button" onClick={() => { navigate('/calendar'); setOpen(false) }}>
                <Icon name="calendar" size={15} /> 打開行事曆
                <Icon name="arrow-up-right" size={14} />
              </button>
            </div>
          )}
          {q && total === 0 && (
            <div className="search-empty">
              <Icon name="search" size={20} />
              <p>找不到「{query}」相關任務</p>
            </div>
          )}
          {results.tasks.length > 0 && (
            <SearchGroup label="任務">
              {results.tasks.map((task) => (
                <button key={task.id} type="button" className="search-result" onClick={() => goTask(task.id)}>
                  <span className="search-result-icon"><Icon name="tasks" size={15} /></span>
                  <span><strong>{task.title}</strong><small>{task.list} · {task.status === 'done' ? '已完成' : '待辦'}</small></span>
                  <Icon name="arrow-up-right" size={13} />
                </button>
              ))}
            </SearchGroup>
          )}
          {q && total > 0 && (
            <div className="search-footer">
              <span>{total} 個結果</span>
              <span><kbd>ESC</kbd> 關閉</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function SearchGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="search-group">
      <div className="search-group-label">{label}</div>
      {children}
    </div>
  )
}

const notifGroupMeta: Record<NotificationGroup, { label: string; icon: 'clock' | 'users' }> = {
  due: { label: '今日與逾期', icon: 'clock' },
  assigned: { label: '被指派的新任務', icon: 'users' },
}

export function NotificationDrawer() {
  const {
    data,
    notificationOpen,
    setNotificationOpen,
    markAllNotificationsRead,
    markNotificationRead,
    openTask,
  } = useApp()
  const navigate = useNavigate()

  useEffect(() => {
    if (!notificationOpen) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setNotificationOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [notificationOpen, setNotificationOpen])

  if (!notificationOpen) return null
  const groups: NotificationGroup[] = ['due', 'assigned']

  return (
    <div className="notif-layer">
      <button
        type="button"
        className="notif-scrim"
        onClick={() => setNotificationOpen(false)}
        aria-label="關閉通知"
      />
      <aside className="notif-drawer" aria-label="站內提醒">
        <header className="notif-head">
          <div>
            <span className="eyebrow">INBOX</span>
            <h2>提醒</h2>
          </div>
          <button type="button" className="icon-btn" onClick={() => setNotificationOpen(false)} aria-label="關閉">
            <Icon name="x" size={18} />
          </button>
        </header>
        <div className="notif-toolbar">
          <span>{data.notifications.filter((n) => !n.read).length} 則未讀</span>
          <button type="button" className="text-btn" onClick={markAllNotificationsRead}>全部標為已讀</button>
        </div>
        <div className="notif-scroll">
          {groups.map((group) => {
            const items = data.notifications.filter((n) => n.group === group)
            if (!items.length) return null
            return (
              <section className="notif-group" key={group}>
                <h3>
                  <Icon name={notifGroupMeta[group].icon} size={14} />
                  {notifGroupMeta[group].label}
                </h3>
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`notif-item ${item.read ? '' : 'is-unread'}`}
                    onClick={() => {
                      markNotificationRead(item.id)
                      if (item.taskId) {
                        setNotificationOpen(false)
                        navigate('/tasks')
                        openTask(item.taskId)
                      }
                    }}
                  >
                    <span className={`notif-indicator ${group}`} />
                    <span className="notif-copy">
                      <strong>{item.title}</strong>
                      <span>{item.body}</span>
                      <small>{relativeTime(item.time)}</small>
                    </span>
                    {!item.read && <span className="unread-dot" />}
                  </button>
                ))}
              </section>
            )
          })}
          {data.notifications.length === 0 && (
            <div className="notif-empty">目前沒有新的提醒。</div>
          )}
        </div>
        <footer className="notif-footer">
          <button type="button" className="btn btn-ghost btn-block" onClick={() => { setNotificationOpen(false); navigate('/notify') }}>
            管理通知規則
            <Icon name="arrow-right" size={15} />
          </button>
        </footer>
      </aside>
    </div>
  )
}
