import type { CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { AvatarGroup } from './ui'
import { Icon } from './Icons'
import { useApp } from '../store/AppStore'
import { formatDeadline, isOverdue } from '../lib/date'
import { categoryPalette } from '../lib/categories'
import type { Task } from '../store/types'

const repeatLabel: Record<Task['repeat'], string> = {
  none: '',
  daily: '每天',
  weekly: '每週',
  biweekly: '雙週',
  monthly: '每月',
  yearly: '每年',
}

export function TaskRow({ task, compact = false }: { task: Task; compact?: boolean }) {
  const { data, toggleTask, openTask } = useApp()
  const navigate = useNavigate()
  const completed = task.subtasks.filter((sub) => sub.done).length
  const assignees = data.members.filter((member) => task.assigneeIds.includes(member.id))
  const overdue = isOverdue(task.due, task.status)
  const category = categoryPalette(task.list, data.categoryColors)
  const categoryStyle = {
    '--task-color': category.color,
    '--task-soft': category.soft,
  } as CSSProperties

  return (
    <div
      className={`task-row ${task.status === 'done' ? 'is-done' : ''} ${compact ? 'is-compact' : ''}`}
      style={categoryStyle}
      onClick={() => openTask(task.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          openTask(task.id)
        }
      }}
    >
      <span className="task-priority-bar" />
      <button
        type="button"
        className={`task-check ${task.status === 'done' ? 'is-done' : ''}`}
        aria-label={task.status === 'done' ? '標記為未完成' : '標記為完成'}
        onClick={(event) => {
          event.stopPropagation()
          toggleTask(task.id)
        }}
      >
        {task.status === 'done' && <Icon name="check" size={16} />}
      </button>
      <div className="task-main">
        <div className="task-title-line">
          <span className="task-title">{task.title}</span>
        </div>
        <div className="task-meta-line">
          <span className="list-tag" style={{ color: category.color, background: category.soft }}>
            <span className="list-dot" style={{ background: category.color }} />
            {task.list}
          </span>
          <span className={`due-text ${overdue ? 'is-overdue' : ''}`} title={`截止 ${formatDeadline(task.due, task.dueTime)}`}>
            <Icon name="clock" size={12} />
            {formatDeadline(task.due, task.dueTime)}
            {overdue && <em>逾期</em>}
          </span>
          {task.subtasks.length > 0 && (
            <span className="subtask-progress">
              <Icon name="check" size={11} />
              {completed}/{task.subtasks.length} 子任務
            </span>
          )}
          {task.repeat !== 'none' && (
            <span className="repeat-chip" title={`重複至 ${task.repeatUntil ?? '未設定'}（完成後自動建立下一次）`}>
              <Icon name="repeat" size={11} />
              {repeatLabel[task.repeat]}
              {task.repeatUntil ? ` · 至 ${task.repeatUntil.slice(5).replace('-', '/')}` : ''}
            </span>
          )}
          {!compact && assignees.length > 0 && (
            <span className="task-assignees">
              <AvatarGroup members={assignees} max={3} size={20} />
            </span>
          )}
        </div>
      </div>
      <div className="task-actions" onClick={(event) => event.stopPropagation()}>
        {task.focusMinutes > 0 && <span className="focus-total">{task.focusMinutes} min</span>}
        <button
          type="button"
          className="focus-button"
          onClick={() => navigate(`/focus?task=${task.id}&start=1`)}
        >
          <Icon name="timer" size={15} />
          <span>開始 Focus</span>
        </button>
        <button
          type="button"
          className="icon-btn task-more"
          onClick={() => openTask(task.id)}
          aria-label="任務詳情"
        >
          <Icon name="more" size={17} />
        </button>
      </div>
    </div>
  )
}
