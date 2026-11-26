import { useEffect, useMemo, useRef, useState } from 'react'
import { PageHeader, Segmented, EmptyState } from '../components/ui'
import { Icon } from '../components/Icons'
import { TaskRow } from '../components/TaskRow'
import { TimeWheel } from '../components/TimeWheel'
import { CategoryCombobox } from '../components/Selects'
import { useApp } from '../store/AppStore'
import { dateLabel, deadlineTime, fullDateLabel, isOverdue, relativeDateKey } from '../lib/date'

type StatusFilter = 'open' | 'done' | 'all'

export function TasksPage() {
  const { data, todayKey, addTask } = useApp()
  const [status, setStatus] = useState<StatusFilter>('open')
  const [quickTitle, setQuickTitle] = useState('')
  const [quickDue, setQuickDue] = useState(todayKey)
  const [quickTime, setQuickTime] = useState('23:59')
  const [quickList, setQuickList] = useState('我的任務')
  const [dateOpen, setDateOpen] = useState(false)
  const dateRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      if (dateRef.current && !dateRef.current.contains(event.target as Node)) setDateOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  const listOptions = useMemo(
    () => Array.from(new Set(['我的任務', ...data.tasks.map((task) => task.list).filter(Boolean)])),
    [data.tasks],
  )

  const filtered = useMemo(
    () => data.tasks.filter((task) => (status === 'all' ? true : task.status === status)),
    [data.tasks, status],
  )

  const groups = useMemo(() => {
    const byDate = new Map<string, typeof filtered>()
    filtered.forEach((task) => {
      const key = task.due
      const group = byDate.get(key) ?? []
      group.push(task)
      byDate.set(key, group)
    })
    return Array.from(byDate.entries())
      .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
      .map(([date, tasks]) => {
        const sorted = [...tasks].sort((a, b) => {
          const timeDiff = deadlineTime(a.dueTime).localeCompare(deadlineTime(b.dueTime))
          if (timeDiff !== 0) return timeDiff
          return a.createdAt - b.createdAt
        })
        return {
          date,
          tasks: sorted,
          hasOverdue: sorted.some((task) => isOverdue(task.due, task.status)),
        }
      })
  }, [filtered])

  const openCount = data.tasks.filter((task) => task.status === 'open').length
  const doneCount = data.tasks.filter((task) => task.status === 'done').length

  const submitQuick = () => {
    if (!quickTitle.trim()) return
    addTask({
      title: quickTitle,
      due: quickDue,
      dueTime: quickTime,
      list: quickList,
    })
    setQuickTitle('')
    setDateOpen(false)
  }

  return (
    <div className="page tasks-page">
      <PageHeader
        eyebrow="TASK MANAGEMENT"
        title="任務"
        subtitle={`${openCount} 件待辦 · ${doneCount} 件已完成。所有任務依截止日期分組，並按當日截止時間排序。`}
      />

      <div className="task-toolbar task-toolbar-simple">
        <Segmented<StatusFilter>
          value={status}
          onChange={setStatus}
          options={[
            { value: 'open', label: '待辦', badge: openCount },
            { value: 'done', label: '已完成' },
            { value: 'all', label: '全部' },
          ]}
        />
      </div>

      <div className="quick-add-bar">
        <span className="quick-add-plus"><Icon name="plus" size={18} /></span>
        <input
          id="quick-add-input"
          value={quickTitle}
          onChange={(event) => setQuickTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) submitQuick()
          }}
          placeholder="快速新增任務，按 Enter 加入清單…"
          aria-label="快速新增任務"
        />
        <div className="quick-add-controls">
          <CategoryCombobox
            value={quickList}
            options={listOptions}
            onChange={setQuickList}
            placeholder="類別"
            label="任務類別"
          />
          <div className="quick-control-wrap" ref={dateRef}>
            <button
              type="button"
              className={`quick-control ${dateOpen ? 'is-open' : ''}`}
              onClick={() => setDateOpen((open) => !open)}
            >
              <Icon name="calendar" size={14} />
              {quickDue === todayKey ? '今天' : quickDue.slice(5).replace('-', '/')}
              <Icon name="chevron-down" size={12} />
            </button>
            {dateOpen && (
              <div className="quick-menu">
                <button type="button" onClick={() => { setQuickDue(todayKey); setDateOpen(false) }}>
                  今天<span>{dateLabel(todayKey)}</span>
                </button>
                <button type="button" onClick={() => { setQuickDue(relativeDateKey(1)); setDateOpen(false) }}>
                  明天<span>{dateLabel(relativeDateKey(1))}</span>
                </button>
                <label className="quick-menu-date">
                  自訂日期
                  <input
                    type="date"
                    value={quickDue}
                    onChange={(event) => { setQuickDue(event.target.value); setDateOpen(false) }}
                  />
                </label>
              </div>
            )}
          </div>
          <TimeWheel value={quickTime} onChange={setQuickTime} compact label="快速新增截止時間" />
          <button type="button" className="quick-submit" onClick={submitQuick} disabled={!quickTitle.trim()} aria-label="新增任務">
            <Icon name="arrow-right" size={16} />
          </button>
        </div>
      </div>

      <div className="task-groups">
        {groups.length === 0 && (
          <EmptyState
            icon="tasks"
            title={status === 'done' ? '還沒有已完成的任務' : '這裡還沒有任務'}
            body="使用上方快速新增列，寫下第一件要完成的事。"
          />
        )}
        {groups.map((group) => (
          <section className={`task-group ${group.hasOverdue ? 'danger' : ''}`} key={group.date}>
            <div className="task-group-head">
              <div>
                {group.hasOverdue && <span className="section-danger-dot" />}
                <h2>{fullDateLabel(group.date)}</h2>
                <span className="count-pill">{group.tasks.length}</span>
                {group.hasOverdue && <span className="date-overdue-badge">已逾期</span>}
              </div>
              <span className="group-note">
                {group.tasks.length} 項任務 · 依截止時間排序
              </span>
            </div>
            <div className="task-list">
              {group.tasks.map((task) => <TaskRow key={task.id} task={task} />)}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
