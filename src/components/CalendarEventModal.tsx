import { useEffect, useState } from 'react'
import { Drawer, FieldLabel } from './ui'
import { Icon } from './Icons'
import { TimeWheel } from './TimeWheel'
import { CategoryCombobox } from './Selects'
import { useApp } from '../store/AppStore'
import { deadlineTime, fullDateLabel } from '../lib/date'
import { categoryPalette } from '../lib/categories'
import type { CalendarEvent } from '../store/types'

const nextHour = (time: string) => {
  const [hour, minute] = time.split(':').map(Number)
  const next = (hour + 1) % 24
  return `${String(next).padStart(2, '0')}:${String(minute || 0).padStart(2, '0')}`
}

const defaultStart = () => {
  const now = new Date()
  const hour = Math.min(23, now.getHours() + 1)
  return `${String(hour).padStart(2, '0')}:00`
}

export function CalendarEventModal({
  open,
  onClose,
  defaultDate,
  defaultStartTime,
  defaultEndTime,
  event,
}: {
  open: boolean
  onClose: () => void
  defaultDate: string
  defaultStartTime?: string
  defaultEndTime?: string
  event?: CalendarEvent | null
}) {
  const { data, addCalendarEvent, updateCalendarEvent, deleteCalendarEvent } = useApp()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('10:00')
  const [location, setLocation] = useState('')
  const [notes, setNotes] = useState('')
  const [category, setCategory] = useState('活動')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const categoryOptions = Array.from(
    new Set([
      '活動',
      ...data.tasks.map((item) => item.list),
      ...data.events.map((item) => item.category),
    ]),
  ).filter(Boolean)
  const color = categoryPalette(category, data.categoryColors)
  const invalidTime = endTime <= startTime

  useEffect(() => {
    if (!open) return
    setConfirmDelete(false)
    if (event) {
      setTitle(event.title)
      setDescription(event.description || '')
      setDate(event.date)
      setStartTime(deadlineTime(event.startTime))
      setEndTime(deadlineTime(event.endTime))
      setLocation(event.location || '')
      setNotes(event.notes)
      setCategory(event.category || '活動')
      return
    }
    const start = defaultStartTime ?? defaultStart()
    setTitle('')
    setDescription('')
    setDate(defaultDate)
    setStartTime(start)
    setEndTime(defaultEndTime ?? (start === '23:00' ? '23:59' : nextHour(start)))
    setLocation('')
    setNotes('')
    setCategory('活動')
  }, [open, defaultDate, defaultStartTime, defaultEndTime, event])

  const canSave = Boolean(title.trim()) && !invalidTime

  const save = () => {
    if (!canSave) return
    if (event) {
      updateCalendarEvent(event.id, {
        title,
        description,
        date,
        startTime,
        endTime,
        location,
        notes,
        category,
      })
    } else {
      addCalendarEvent({
        title,
        description,
        date,
        startTime,
        endTime,
        location,
        notes,
        category,
      })
    }
    onClose()
  }

  return (
    <Drawer open={open} onClose={onClose} side="right" width={442} label={event ? '編輯活動' : '新增活動'}>
      <div className="task-composer-drawer">
        <header className="composer-drawer-head">
          <div className="composer-drawer-topline">
            <span className="eyebrow">{event ? 'EDIT EVENT · DETAILS' : 'NEW EVENT · DETAILS'}</span>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉">
              <Icon name="x" size={18} />
            </button>
          </div>
          <h2>{event ? '編輯活動' : '新增活動'}</h2>
          <p>安排一段時間，讓行事曆替你記得。</p>
        </header>

        <div className="composer-drawer-scroll">
          <section className="composer-section">
            <div className="composer-section-head">
              <span className="eyebrow">01 / CONTENT</span>
              <span className="category-color-note">
                <i style={{ background: color.color }} />
                {category}
              </span>
            </div>
            <label className="field">
              <FieldLabel>活動名稱</FieldLabel>
              <input
                autoFocus
                className="input-large"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="活動名稱"
              />
            </label>
            <label className="field">
              <FieldLabel optional>描述</FieldLabel>
              <textarea
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="補充活動內容或需要準備的事"
              />
            </label>
            <div className="field">
              <FieldLabel>類別</FieldLabel>
              <CategoryCombobox
                value={category}
                options={categoryOptions}
                onChange={setCategory}
                placeholder="活動類別"
                label="活動類別"
              />
            </div>
          </section>

          <section className="composer-section">
            <div className="composer-section-head">
              <span className="eyebrow">02 / TIME</span>
              <span className="muted-label">半小時為一格</span>
            </div>
            <label className="field">
              <FieldLabel>日期</FieldLabel>
              <div className="input-with-icon">
                <Icon name="calendar" size={15} />
                <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
              </div>
            </label>
            <div className="field-grid two">
              <div className="field">
                <FieldLabel>開始時間</FieldLabel>
                <TimeWheel
                  value={startTime}
                  onChange={(value) => {
                    setStartTime(value)
                    if (endTime <= value) {
                      const next = nextHour(value)
                      setEndTime(next > value ? next : '23:59')
                    }
                  }}
                  label="開始時間"
                />
              </div>
              <div className="field">
                <FieldLabel>結束時間</FieldLabel>
                <TimeWheel value={endTime} onChange={setEndTime} label="結束時間" />
              </div>
            </div>
            {invalidTime && (
              <span className="composer-hint is-error">結束時間必須晚於開始時間。</span>
            )}
            <label className="field">
              <FieldLabel optional>地點</FieldLabel>
              <div className="input-with-icon">
                <Icon name="target" size={15} />
                <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="地點" />
              </div>
            </label>
          </section>

          <section className="composer-section">
            <div className="composer-section-head">
              <span className="eyebrow">03 / NOTE</span>
              <span className="muted-label">選填</span>
            </div>
            <label className="field">
              <FieldLabel optional>備註</FieldLabel>
              <textarea
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="寫下需要記得的事"
              />
            </label>
          </section>
        </div>

        <footer className="composer-drawer-foot">
          <div className="composer-drawer-foot-left">
            {event ? (
              <button
                type="button"
                className={`btn btn-sm ${confirmDelete ? 'btn-danger' : 'btn-ghost'}`}
                onClick={() => {
                  if (!confirmDelete) {
                    setConfirmDelete(true)
                    return
                  }
                  deleteCalendarEvent(event.id)
                  onClose()
                }}
              >
                <Icon name="trash" size={14} />
                {confirmDelete ? '確認刪除' : '刪除'}
              </button>
            ) : (
              <span className="muted-label">{fullDateLabel(date)}</span>
            )}
          </div>
          <div className="composer-drawer-foot-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>取消</button>
            <button type="button" className="btn btn-primary" onClick={save} disabled={!canSave}>
              <Icon name="check" size={14} />
              {event ? '儲存活動' : '建立活動'}
            </button>
          </div>
        </footer>
      </div>
    </Drawer>
  )
}
