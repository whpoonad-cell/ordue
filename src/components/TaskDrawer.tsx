import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Drawer, FieldLabel } from './ui'
import { Avatar } from './ui'
import { Icon } from './Icons'
import { TimeWheel } from './TimeWheel'
import { SelectMenu, CategoryCombobox } from './Selects'
import { useApp } from '../store/AppStore'
import { addDays, formatDeadline, fromDateKey, isOverdue, toDateKey } from '../lib/date'

const repeatLabels = {
  none: '不重複',
  daily: '每天',
  weekly: '每週',
  monthly: '每月',
  yearly: '每年',
}

const repeatOptions = Object.entries(repeatLabels).map(([value, label]) => ({ value, label }))

export function TaskDrawer() {
  const {
    data,
    drawerTaskId,
    openTask,
    toggleTask,
    updateTask,
    deleteTask,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    reorderSubtasks,
  } = useApp()
  const navigate = useNavigate()
  const task = data.tasks.find((item) => item.id === drawerTaskId)
  const [subtaskDraft, setSubtaskDraft] = useState('')
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    setSubtaskDraft('')
    setConfirmDelete(false)
    setDragIndex(null)
  }, [drawerTaskId])

  if (!task) return null
  const completedSubs = task.subtasks.filter((sub) => sub.done).length
  const listOptions = Array.from(new Set(data.tasks.map((item) => item.list).filter(Boolean)))
  const repeatInvalid = task.repeat !== 'none' && (!task.repeatUntil || task.repeatUntil < task.due)
  const defaultRepeatUntil = toDateKey(addDays(fromDateKey(task.due), 90))
  const changeRepeat = (value: string) => {
    const next = value as typeof task.repeat
    updateTask(task.id, {
      repeat: next,
      repeatUntil:
        next === 'none'
          ? undefined
          : task.repeatUntil ?? defaultRepeatUntil,
    })
  }

  return (
    <Drawer open={Boolean(task)} onClose={() => openTask(null)} width={410} label="任務詳情" side="right">
      <div className="task-drawer">
        <header className="task-drawer-head">
          <div className="task-drawer-eyebrow">
            <span className="eyebrow">TASK · {task.list.toUpperCase()}</span>
            <button type="button" className="icon-btn" onClick={() => openTask(null)} aria-label="關閉">
              <Icon name="x" size={18} />
            </button>
          </div>
          <div className="task-title-row">
            <button
              type="button"
              className={`task-check large ${task.status === 'done' ? 'is-done' : ''}`}
              onClick={() => toggleTask(task.id)}
              aria-label={task.status === 'done' ? '標記為未完成' : '標記為完成'}
            >
              {task.status === 'done' && <Icon name="check" size={15} />}
            </button>
            <textarea
              className={`drawer-task-title ${task.status === 'done' ? 'is-done' : ''}`}
              value={task.title}
              rows={2}
              onChange={(event) => updateTask(task.id, { title: event.target.value })}
              aria-label="任務標題"
            />
          </div>
          <div className="drawer-title-meta">
            <span className={`status-pill ${task.status}`}>
              {task.status === 'done' ? '已完成' : isOverdue(task.due, task.status) ? '已逾期' : '進行中'}
            </span>
            <span className="auto-save"><span className="sync-dot" /> 自動儲存</span>
          </div>
        </header>

        <div className="drawer-scroll">
          <section className="drawer-section">
            <div className="drawer-section-head">
              <h3>排程</h3>
              <span className="muted-label">截止 {formatDeadline(task.due, task.dueTime)}</span>
            </div>
            <div className="field-grid two">
              <label className="field">
                <FieldLabel>截止日期</FieldLabel>
                <div className="input-with-icon">
                  <Icon name="calendar" size={15} />
                  <input
                    type="date"
                    value={task.due}
                    onChange={(event) => {
                      const nextDue = event.target.value
                      const nextUntil =
                        task.repeat !== 'none' && task.repeatUntil && task.repeatUntil < nextDue
                          ? toDateKey(addDays(fromDateKey(nextDue), 90))
                          : task.repeatUntil
                      updateTask(task.id, { due: nextDue, repeatUntil: nextUntil })
                    }}
                  />
                </div>
              </label>
              <div className="field">
                <FieldLabel>時間</FieldLabel>
                <TimeWheel
                  value={task.dueTime ?? '23:59'}
                  onChange={(value) => updateTask(task.id, { dueTime: value })}
                  label="截止時間"
                />
              </div>
            </div>
            <div className="field-grid two">
              <div className="field">
                <FieldLabel>重複週期</FieldLabel>
                <SelectMenu
                  value={task.repeat}
                  options={repeatOptions}
                  onChange={changeRepeat}
                  label="重複週期"
                />
              </div>
              <div className="field">
                <FieldLabel>任務類別</FieldLabel>
                <CategoryCombobox
                  value={task.list}
                  options={listOptions}
                  onChange={(value) => updateTask(task.id, { list: value })}
                />
              </div>
            </div>
            {task.repeat !== 'none' && (
              <label className="field">
                <FieldLabel>重複至</FieldLabel>
                <div className="input-with-icon">
                  <Icon name="calendar" size={15} />
                  <input
                    type="date"
                    min={task.due}
                    value={task.repeatUntil ?? ''}
                    onChange={(event) => updateTask(task.id, { repeatUntil: event.target.value || undefined })}
                  />
                </div>
                <span className={`composer-hint ${repeatInvalid ? 'is-error' : ''}`}>
                  {repeatInvalid
                    ? '請設定不早於截止日的重複截止日。'
                    : '完成此任務時會自動建立下一次任務。'}
                </span>
              </label>
            )}
          </section>

          <section className="drawer-section">
            <div className="drawer-section-head">
              <h3>指派成員</h3>
              <span className="muted-label">點擊切換</span>
            </div>
            <div className="assignee-picks">
              {data.members.map((member) => {
                const selected = task.assigneeIds.includes(member.id)
                return (
                  <button
                    key={member.id}
                    type="button"
                    className={`assignee-pick ${selected ? 'is-active' : ''}`}
                    onClick={() =>
                      updateTask(task.id, {
                        assigneeIds: selected
                          ? task.assigneeIds.filter((id) => id !== member.id)
                          : [...task.assigneeIds, member.id],
                      })
                    }
                  >
                    <Avatar member={member} size={26} />
                    <span>{member.name}</span>
                    {selected && <Icon name="check" size={13} />}
                  </button>
                )
              })}
            </div>
          </section>

          <section className="drawer-section">
            <div className="drawer-section-head">
              <h3>子任務</h3>
              <span className="muted-label">{completedSubs}/{task.subtasks.length} 完成</span>
            </div>
            {task.subtasks.length > 0 && (
              <div className="mini-progress">
                <span style={{ width: `${task.subtasks.length ? (completedSubs / task.subtasks.length) * 100 : 0}%` }} />
              </div>
            )}
            <div className="subtask-list">
              {task.subtasks.map((subtask, index) => (
                <div
                  key={subtask.id}
                  className={`subtask-row ${subtask.done ? 'is-done' : ''} ${dragIndex === index ? 'is-dragging' : ''}`}
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null) reorderSubtasks(task.id, dragIndex, index)
                    setDragIndex(null)
                  }}
                  onDragEnd={() => setDragIndex(null)}
                >
                  <span className="subtask-grip" aria-hidden="true">
                    <Icon name="grip" size={15} />
                  </span>
                  <button
                    type="button"
                    className={`task-check small ${subtask.done ? 'is-done' : ''}`}
                    onClick={() => toggleSubtask(task.id, subtask.id)}
                    aria-label="切換子任務"
                  >
                    {subtask.done && <Icon name="check" size={11} />}
                  </button>
                  <span className="subtask-title">{subtask.title}</span>
                  <button
                    type="button"
                    className="subtask-delete icon-btn"
                    onClick={() => deleteSubtask(task.id, subtask.id)}
                    aria-label="刪除子任務"
                  >
                    <Icon name="x" size={13} />
                  </button>
                </div>
              ))}
            </div>
            <div className="subtask-add">
              <Icon name="plus" size={15} />
              <input
                value={subtaskDraft}
                placeholder="新增子任務…"
                onChange={(event) => setSubtaskDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && subtaskDraft.trim()) {
                    addSubtask(task.id, subtaskDraft)
                    setSubtaskDraft('')
                  }
                }}
              />
              <button
                type="button"
                className="text-btn"
                onClick={() => {
                  if (subtaskDraft.trim()) {
                    addSubtask(task.id, subtaskDraft)
                    setSubtaskDraft('')
                  }
                }}
              >
                新增
              </button>
            </div>
          </section>

          <section className="drawer-section">
            <div className="drawer-section-head">
              <h3>備註</h3>
            </div>
            <textarea
              className="drawer-notes"
              rows={4}
              placeholder="寫下想法、連結或需要記得的細節…"
              value={task.note}
              onChange={(event) => updateTask(task.id, { note: event.target.value })}
            />
          </section>
        </div>

        <footer className="drawer-footer">
          <div className="drawer-footer-left">
            {confirmDelete ? (
              <button type="button" className="text-btn danger" onClick={() => deleteTask(task.id)}>
                確認刪除
              </button>
            ) : (
              <button type="button" className="icon-btn" onClick={() => setConfirmDelete(true)} aria-label="刪除任務">
                <Icon name="trash" size={17} />
              </button>
            )}
            <span className="muted-label">專注累計 {task.focusMinutes} min</span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              openTask(null)
              navigate(`/focus?task=${task.id}&start=1`)
            }}
          >
            <Icon name="timer" size={15} />
            開始專注
          </button>
        </footer>
      </div>
    </Drawer>
  )
}
