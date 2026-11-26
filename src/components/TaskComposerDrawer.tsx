import { useEffect, useState } from 'react'
import { Drawer, Avatar, FieldLabel } from './ui'
import { Icon } from './Icons'
import { TimeWheel } from './TimeWheel'
import { SelectMenu, CategoryCombobox } from './Selects'
import { useApp } from '../store/AppStore'
import { addDays, formatDeadline, fromDateKey, relativeDateKey, toDateKey } from '../lib/date'

const repeatLabels = {
  none: '不重複',
  daily: '每天',
  weekly: '每週',
  monthly: '每月',
  yearly: '每年',
}

const repeatOptions = Object.entries(repeatLabels).map(([value, label]) => ({ value, label }))

interface DraftSubtask {
  id: string
  title: string
  done: boolean
}

const defaultRepeatUntil = (due: string) => toDateKey(addDays(fromDateKey(due), 90))

export function TaskComposerDrawer({
  open,
  onClose,
  defaultDate,
  defaultList = '我的任務',
  onCreated,
}: {
  open: boolean
  onClose: () => void
  defaultDate?: string
  defaultList?: string
  onCreated?: (id: string) => void
}) {
  const { data, currentUser, addTask } = useApp()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [due, setDue] = useState(defaultDate ?? relativeDateKey(0))
  const [dueTime, setDueTime] = useState('23:59')
  const [list, setList] = useState(defaultList)
  const [repeat, setRepeat] = useState<'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'>('none')
  const [repeatUntil, setRepeatUntil] = useState('')
  const [assigneeIds, setAssigneeIds] = useState<string[]>([currentUser.id])
  const [subtasks, setSubtasks] = useState<DraftSubtask[]>([])
  const [subtaskDraft, setSubtaskDraft] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!open) return
    const nextDue = defaultDate ?? relativeDateKey(0)
    setTitle('')
    setDescription('')
    setDue(nextDue)
    setDueTime('23:59')
    setList(defaultList)
    setRepeat('none')
    setRepeatUntil('')
    setAssigneeIds([currentUser.id])
    setSubtasks([])
    setSubtaskDraft('')
    setNote('')
  }, [open, defaultDate, defaultList, currentUser.id])

  const listOptions = Array.from(new Set(data.tasks.map((task) => task.list).filter(Boolean)))
  const repeatInvalid = repeat !== 'none' && (!repeatUntil || repeatUntil < due)

  const changeRepeat = (next: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly') => {
    setRepeat(next)
    if (next !== 'none' && (!repeatUntil || repeatUntil < due)) {
      setRepeatUntil(defaultRepeatUntil(due))
    }
    if (next === 'none') setRepeatUntil('')
  }

  const changeDue = (nextDue: string) => {
    setDue(nextDue)
    if (repeat !== 'none' && repeatUntil && repeatUntil < nextDue) {
      setRepeatUntil(defaultRepeatUntil(nextDue))
    }
  }

  const addDraftSubtask = () => {
    const trimmed = subtaskDraft.trim()
    if (!trimmed) return
    setSubtasks((current) => [
      ...current,
      {
        id: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        title: trimmed,
        done: false,
      },
    ])
    setSubtaskDraft('')
  }

  const create = () => {
    if (!title.trim() || repeatInvalid) return
    const id = addTask({
      title,
      description,
      due,
      dueTime,
      list,
      repeat,
      repeatUntil: repeat === 'none' ? undefined : repeatUntil,
      assigneeIds,
      subtasks: subtasks.map((subtask) => ({ title: subtask.title, done: subtask.done })),
      note,
    })
    onCreated?.(id)
    onClose()
  }

  return (
    <Drawer open={open} onClose={onClose} side="right" width={442} label="新增任務">
      <div className="task-composer-drawer">
        <header className="composer-drawer-head">
          <div className="composer-drawer-topline">
            <span className="eyebrow">NEW TASK · FULL DETAILS</span>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉">
              <Icon name="x" size={18} />
            </button>
          </div>
          <h2>新增任務</h2>
          <p>填寫完整資訊，或只留下名稱與截止時間。</p>
        </header>

        <div className="composer-drawer-scroll">
          <section className="composer-section">
            <div className="composer-section-head">
              <span className="eyebrow">01 / CONTENT</span>
              <span className="muted-label">必填：任務名稱</span>
            </div>
            <label className="field">
              <FieldLabel>任務名稱</FieldLabel>
              <input
                autoFocus
                className="input-large"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="任務名稱"
              />
            </label>
            <label className="field">
              <FieldLabel optional>任務描述</FieldLabel>
              <textarea
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="補充背景、交付標準或需要的連結…"
              />
            </label>
            <div className="field">
              <FieldLabel>任務類別</FieldLabel>
              <CategoryCombobox
                value={list}
                options={listOptions}
                onChange={setList}
              />
              <span className="composer-hint">新類別會自動取得一組專屬配色。</span>
            </div>
          </section>

          <section className="composer-section">
            <div className="composer-section-head">
              <span className="eyebrow">02 / DEADLINE</span>
              <span className="muted-label">未選時間時自動設為 23:59</span>
            </div>
            <div className="field-grid two">
              <label className="field">
                <FieldLabel>截止日期</FieldLabel>
                <div className="input-with-icon">
                  <Icon name="calendar" size={15} />
                  <input type="date" value={due} onChange={(event) => changeDue(event.target.value)} />
                </div>
              </label>
              <div className="field">
                <FieldLabel>截止時間</FieldLabel>
                <TimeWheel value={dueTime} onChange={setDueTime} label="截止時間" />
              </div>
            </div>
            <div className="field">
              <FieldLabel>重複週期</FieldLabel>
              <SelectMenu
                value={repeat}
                options={repeatOptions}
                onChange={(value) => changeRepeat(value as typeof repeat)}
                label="重複週期"
              />
            </div>
            {repeat !== 'none' && (
              <label className="field">
                <FieldLabel>重複至</FieldLabel>
                <div className="input-with-icon">
                  <Icon name="calendar" size={15} />
                  <input
                    type="date"
                    min={due}
                    value={repeatUntil}
                    onChange={(event) => setRepeatUntil(event.target.value)}
                  />
                </div>
                <span className={`composer-hint ${repeatInvalid ? 'is-error' : ''}`}>
                  {repeatInvalid
                    ? '重複截止日必須晚於或等於任務截止日。'
                    : '完成任務時會自動建立下一次，直到這個日期為止。'}
                </span>
              </label>
            )}
          </section>

          <section className="composer-section">
            <div className="composer-section-head">
              <span className="eyebrow">03 / PEOPLE</span>
              <span className="muted-label">點擊切換指派成員</span>
            </div>
            <div className="assignee-picks">
              {data.members.map((member) => {
                const selected = assigneeIds.includes(member.id)
                return (
                  <button
                    key={member.id}
                    type="button"
                    className={`assignee-pick ${selected ? 'is-active' : ''}`}
                    onClick={() =>
                      setAssigneeIds((current) =>
                        selected
                          ? current.filter((id) => id !== member.id)
                          : [...current, member.id],
                      )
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

          <section className="composer-section">
            <div className="composer-section-head">
              <span className="eyebrow">04 / SUBTASKS</span>
              <span className="muted-label">{subtasks.length} 個子任務</span>
            </div>
            {subtasks.length > 0 && (
              <div className="composer-subtasks">
                {subtasks.map((subtask) => (
                  <div className="composer-subtask" key={subtask.id}>
                    <span className="task-check small" />
                    <span>{subtask.title}</span>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => setSubtasks((current) => current.filter((item) => item.id !== subtask.id))}
                      aria-label="移除子任務"
                    >
                      <Icon name="x" size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="subtask-add">
              <Icon name="plus" size={15} />
              <input
                value={subtaskDraft}
                placeholder="新增子任務…"
                onChange={(event) => setSubtaskDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    addDraftSubtask()
                  }
                }}
              />
              <button type="button" className="text-btn" onClick={addDraftSubtask}>新增</button>
            </div>
          </section>

          <section className="composer-section">
            <div className="composer-section-head">
              <span className="eyebrow">05 / NOTE</span>
              <span className="muted-label">選填</span>
            </div>
            <label className="field">
              <FieldLabel optional>備註</FieldLabel>
              <textarea
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="寫下想法、連結或需要記得的細節…"
              />
            </label>
          </section>
        </div>

        <footer className="composer-drawer-foot">
          <span className="muted-label">
            <Icon name="clock" size={12} /> {formatDeadline(due, dueTime)}
          </span>
          <div>
            <button type="button" className="btn btn-ghost" onClick={onClose}>取消</button>
            <button type="button" className="btn btn-primary" onClick={create} disabled={!title.trim() || repeatInvalid}>
              <Icon name="plus" size={15} />
              建立任務
            </button>
          </div>
        </footer>
      </div>
    </Drawer>
  )
}
