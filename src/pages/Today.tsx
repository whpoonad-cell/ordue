import { useMemo, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader, ProgressRing, EmptyState } from '../components/ui'
import { Icon } from '../components/Icons'
import { TaskRow } from '../components/TaskRow'
import { TaskComposerDrawer } from '../components/TaskComposerDrawer'
import { useApp } from '../store/AppStore'
import { greeting, deadlineTime, eventHasEnded, isOverdue, relativeDateKey } from '../lib/date'
import { categoryPalette } from '../lib/categories'
import { dailyQuote } from '../lib/dailyQuotes'

const DAY_NAMES = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

interface RhythmItem {
  key: string
  time: string
  title: string
  meta: string
  status: 'done' | 'open'
}

export function TodayPage() {
  const { data, todayKey, currentUser } = useApp()
  const navigate = useNavigate()
  const [quickOpen, setQuickOpen] = useState(false)
  const [overdueOpen, setOverdueOpen] = useState(true)

  const openTasks = data.tasks.filter((task) => task.status === 'open')
  const dueToday = data.tasks.filter((task) => task.due === todayKey)
  const completedToday = dueToday.filter((task) => task.status === 'done')
  const openToday = dueToday.filter((task) => task.status === 'open')
  const overdue = openTasks
    .filter((task) => isOverdue(task.due, task.status))
    .sort((a, b) => a.due.localeCompare(b.due))
  const completionRate = dueToday.length ? Math.round((completedToday.length / dueToday.length) * 100) : 0
  const remainingToGoal = Math.max(0, data.focus.dailyGoal - data.focus.todayMinutes)
  const now = new Date()
  const monthShort = now.toLocaleString('en', { month: 'short' }).toUpperCase()
  const dateEyebrow = `${DAY_NAMES[(now.getDay() + 6) % 7]} · ${now.getDate()} ${monthShort}`
  const isFresh = data.tasks.length === 0 && data.focus.sessions.length === 0
  const todayEvents = data.events
    .filter((event) => event.date === todayKey)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
  const quote = dailyQuote()

  const greetingLine = useMemo(() => {
    if (!data.tasks.length && data.focus.todayMinutes === 0) {
      return '今天還沒有安排。先放進一件重要的事，再開始也不遲。'
    }
    if (!openToday.length && completedToday.length) return '今天的任務都完成了，留一點時間給自己。'
    if (remainingToGoal === 0 && data.focus.todayMinutes > 0) return '今日專注目標已達成，今天的節奏很完整。'
    if (!data.focus.todayMinutes) return `今天有 ${openToday.length} 件任務。先挑一件，留 25 分鐘只給它。`
    return `還有 ${openToday.length} 件今日任務，再 ${remainingToGoal} 分鐘就能達成今天的專注目標。`
  }, [completedToday.length, data.focus.todayMinutes, data.tasks.length, openToday.length, remainingToGoal])

  const rhythmItems: RhythmItem[] = [
    ...todayEvents.map((event) => ({
      key: `event-${event.id}`,
      time: event.startTime,
      title: event.title,
      meta: `${event.category} · ${event.startTime}–${event.endTime}`,
      status: 'open' as const,
    })),
    ...dueToday.map((task) => ({
      key: `task-${task.id}`,
      time: deadlineTime(task.dueTime),
      title: task.title,
      meta: task.status === 'done' ? `${task.list} · 已完成` : `${task.list} · 今日截止`,
      status: task.status === 'done' ? ('done' as const) : ('open' as const),
    })),
  ].sort((a, b) => a.time.localeCompare(b.time)).slice(0, 4)

  return (
    <div className="page today-page">
      <PageHeader
        eyebrow={dateEyebrow}
        title={<>{greeting()}，{currentUser.name}。</>}
        subtitle={greetingLine}
      />

      <section className="stat-grid" aria-label="今日狀態摘要">
        <article
          className="stat-card completion-card"
          style={{ '--card-accent': data.color, '--card-soft': data.colorSoft } as CSSProperties}
        >
          <div className="stat-card-head">
            <span className="eyebrow">今日完成率</span>
            <span className="stat-date">{now.getDate()} {monthShort}</span>
          </div>
          <div className="stat-main-row">
            <div>
              <strong className="stat-number">
                {completedToday.length}
                <span className="stat-denominator"> / {dueToday.length}</span>
              </strong>
              <p className="stat-caption">今日任務已完成</p>
            </div>
            <span className="completion-orbit">{completionRate}%</span>
          </div>
          <div className="thin-progress">
            <span style={{ width: `${completionRate}%` }} />
          </div>
          <div className="stat-foot">
            <span>
              {!dueToday.length
                ? '今天還沒有到期任務'
                : completionRate >= 50
                  ? '節奏剛好，繼續保持。'
                  : '先從最小的一件事開始。'}
            </span>
            <button type="button" className="mini-link" onClick={() => setQuickOpen(true)}>
              <Icon name="plus" size={12} /> 新增任務
            </button>
          </div>
        </article>

        <article className="stat-card focus-stat-card">
          <div className="stat-card-head">
            <span className="eyebrow">今日有效專注</span>
            <span className="live-pill"><span className="live-dot" />LIVE</span>
          </div>
          <div className="stat-focus-body">
            <ProgressRing
              value={data.focus.todayMinutes}
              max={data.focus.dailyGoal}
              size={94}
              stroke={4.5}
            >
              <span className="ring-value">{data.focus.todayMinutes}</span>
              <span className="ring-unit">MIN</span>
            </ProgressRing>
            <div className="focus-stat-copy">
              <strong>{data.focus.todayMinutes} <span>/ {data.focus.dailyGoal} min</span></strong>
              <p>今天已累積的有效專注</p>
              <div className="focus-remaining">
                {remainingToGoal > 0 ? `還差 ${remainingToGoal} 分鐘達標` : '今日目標已達成'}
              </div>
            </div>
          </div>
          <div className="stat-foot">
            <span>專注 10 分鐘以上才計入</span>
            <button type="button" className="mini-link" onClick={() => navigate('/focus')}>
              進入專注 <Icon name="arrow-right" size={12} />
            </button>
          </div>
        </article>

        <article className="stat-card rhythm-stat-card">
          <div className="stat-card-head">
            <span className="eyebrow">TODAY'S RHYTHM</span>
            <button type="button" className="icon-btn" onClick={() => navigate('/calendar')} aria-label="前往行事曆">
              <Icon name="arrow-up-right" size={16} />
            </button>
          </div>
          <div className="rhythm-stat-head">
            <h3>今日節奏</h3>
            <span>{rhythmItems.length} 個安排</span>
          </div>
          {rhythmItems.length ? (
            <div className="rhythm-list rhythm-list-compact">
              {rhythmItems.map((item) => (
                <div key={item.key} className={`rhythm-item is-${item.status}`}>
                  <span className="rhythm-time">{item.time}</span>
                  <span className="rhythm-line"><i /></span>
                  <div>
                    <strong>{item.title}</strong>
                    <small>{item.meta}</small>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rhythm-empty rhythm-empty-compact">
              <Icon name="calendar" size={17} />
              <p>今天還沒有時間安排。</p>
            </div>
          )}
          <div className="stat-foot">
            <span>任務與活動依時間排列</span>
            <button type="button" className="mini-link" onClick={() => navigate('/calendar')}>
              打開行事曆 <Icon name="arrow-up-right" size={12} />
            </button>
          </div>
        </article>
      </section>

      <section className="today-events-section">
        <div className="section-heading">
          <span className="section-heading-left">
            <h2>今日活動</h2>
            <span className="count-pill">{todayEvents.length}</span>
          </span>
          <span className="section-heading-right">
            <button type="button" className="mini-link" onClick={() => navigate('/calendar')}>
              查看行事曆 <Icon name="arrow-up-right" size={12} />
            </button>
          </span>
        </div>
        {todayEvents.length === 0 ? (
          <div className="today-events-empty">今天沒有安排活動。</div>
        ) : (
          <div className="today-event-grid">
            {todayEvents.map((event) => {
              const color = categoryPalette(event.category, data.categoryColors)
              const ended = eventHasEnded(event.date, event.endTime)
              return (
                <button
                  key={event.id}
                  type="button"
                  className={`today-event-card ${ended ? 'is-ended' : ''}`}
                  style={{ background: color.soft, borderLeftColor: color.color }}
                  onClick={() => navigate('/calendar')}
                >
                  <span className="today-event-time" style={{ color: color.color }}>{event.startTime}<br />{event.endTime}</span>
                  <span className="today-event-copy">
                    <small style={{ color: color.color }}>{event.category}{ended ? ' · 已結束' : ''}</small>
                    <strong>{event.title}</strong>
                    {event.location && <span><Icon name="target" size={11} />{event.location}</span>}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </section>

      <div className="today-primary today-primary-full">
        {isFresh && (
          <section className="today-start-panel">
            <div className="today-start-copy">
              <span className="eyebrow"><span className="live-dot" /> 你的第一天</span>
              <h2>今天，先從一件事開始。</h2>
              <p>不用把整天填滿。放進一件重要的事，然後留一段完整的時間給它。</p>
              <div className="today-start-actions">
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setQuickOpen(true)}>
                  <Icon name="plus" size={14} /> 建立第一個任務
                </button>
              </div>
            </div>
            <div className="today-start-steps">
              <span className="start-step"><i>01</i><strong>寫下來</strong><small>把腦中的事放到清單裡</small></span>
              <span className="start-step"><i>02</i><strong>專注 25 分鐘</strong><small>一次只做眼前這一件事</small></span>
              <span className="start-step"><i>03</i><strong>達標並收藏</strong><small>讓今天的努力留下紀錄</small></span>
            </div>
          </section>
        )}

        {overdue.length > 0 && (
          <section className="task-section">
            <button
              type="button"
              className="section-heading section-toggle"
              onClick={() => setOverdueOpen((open) => !open)}
              aria-expanded={overdueOpen}
            >
              <span className="section-heading-left">
                <span className="section-danger-dot" />
                <h2>逾期未完成</h2>
                <span className="count-pill danger">{overdue.length}</span>
              </span>
              <span className="section-heading-right">
                <span>優先處理</span>
                <Icon name="chevron-down" size={16} className={overdueOpen ? '' : 'is-collapsed'} />
              </span>
            </button>
            {overdueOpen && (
              <div className="task-list">
                {overdue.map((task) => <TaskRow key={task.id} task={task} />)}
              </div>
            )}
          </section>
        )}

        {(!isFresh || openToday.length > 0) && (
          <section className="task-section">
            <div className="section-heading">
              <span className="section-heading-left">
                <h2>今日到期</h2>
                <span className="count-pill">{openToday.length}</span>
              </span>
              <span className="section-heading-right">
                <button type="button" className="mini-link" onClick={() => navigate('/tasks')}>
                  全部任務 <Icon name="arrow-up-right" size={12} />
                </button>
              </span>
            </div>
            <div className="task-list">
              {openToday.length > 0 ? (
                openToday.map((task) => <TaskRow key={task.id} task={task} />)
              ) : (
                <EmptyState
                  icon={completedToday.length ? 'check' : 'sun'}
                  title={completedToday.length ? '今天的任務都完成了' : '今天還沒有任務'}
                  body={
                    completedToday.length
                      ? '給自己一點空白，或提早開始明天最重要的事。'
                      : '把第一件事放進今天，從一個清楚的起點開始。'
                  }
                  action={
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setQuickOpen(true)}>
                      <Icon name="plus" size={14} /> 新增任務
                    </button>
                  }
                />
              )}
            </div>
          </section>
        )}

        {completedToday.length > 0 && (
          <section className="completed-section">
            <div className="completed-head">
              <span><Icon name="check" size={14} /> 今日已完成</span>
              <span className="completed-count">{completedToday.length} 件</span>
            </div>
            <div className="completed-list">
              {completedToday.map((task) => (
                <div key={task.id} className="completed-item">
                  <span className="completed-check"><Icon name="check" size={11} /></span>
                  <span>{task.title}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <section className="today-daily-quote">
        <span className="today-quote-icon"><Icon name="coffee" size={18} /></span>
        <div>
          <span className="eyebrow">{quote.english}</span>
          <p>「{quote.quote}」</p>
          <small>{quote.note}</small>
        </div>
      </section>

      <TaskComposerDrawer open={quickOpen} onClose={() => setQuickOpen(false)} defaultDate={relativeDateKey(0)} />
    </div>
  )
}
