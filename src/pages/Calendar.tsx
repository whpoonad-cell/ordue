import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Drawer, EmptyState, PageHeader } from '../components/ui'
import { Icon } from '../components/Icons'
import { CalendarEventModal } from '../components/CalendarEventModal'
import { useApp } from '../store/AppStore'
import {
  addDays,
  dateLabel,
  deadlineTime,
  eventHasEnded,
  fullDateLabel,
  isOverdue,
  isToday,
  monthLabel,
  monthMatrix,
  fromDateKey,
  startOfWeekSunday,
  weekDays,
  weekRangeLabel,
} from '../lib/date'
import { categoryPalette } from '../lib/categories'
import { loadHolidays, type Holiday } from '../services/holidays'
import type { CalendarEvent, Task } from '../store/types'

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']
const HOURS = Array.from({ length: 24 }, (_, index) => index)
const SLOTS = Array.from({ length: 48 }, (_, index) => index)
const formatMinutes = (value: number) =>
  `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`

type DayItem =
  | { kind: 'task'; id: string; time: string; task: Task }
  | { kind: 'event'; id: string; time: string; event: CalendarEvent }

interface Selection {
  dayKey: string
  start: number
  end: number
}

interface DragState {
  dayKey: string
  anchor: number
  pointerId: number
  startX: number
  startY: number
  active: boolean
  moved: boolean
  touch: boolean
  timer: number
}

const minutes = (time: string) => {
  const [hour, minute] = time.split(':').map(Number)
  return hour * 60 + minute
}

export function CalendarPage() {
  const { data, todayKey, openTask } = useApp()
  const navigate = useNavigate()
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month')
  const [monthDate, setMonthDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [weekStart, setWeekStart] = useState(() => startOfWeekSunday(new Date()))
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [eventOpen, setEventOpen] = useState(false)
  const [eventDate, setEventDate] = useState(todayKey)
  const [eventStart, setEventStart] = useState<string | undefined>()
  const [eventEnd, setEventEnd] = useState<string | undefined>()
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [isSelecting, setIsSelecting] = useState(false)
  const [now, setNow] = useState(new Date())
  const [holidays, setHolidays] = useState<Holiday[]>([])
  const weekScrollRef = useRef<HTMLDivElement>(null)
  const selectionRef = useRef<Selection | null>(null)
  const dragRef = useRef<DragState | null>(null)

  useEffect(() => {
    selectionRef.current = selection
  }, [selection])

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const drag = dragRef.current
      if (!drag || drag.pointerId !== event.pointerId) return
      const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY)
      if (!drag.active && distance > 7) {
        window.clearTimeout(drag.timer)
        dragRef.current = null
        return
      }
      if (!drag.active) return
      const target = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>('.week-slot')
      if (!target || target.dataset.day !== drag.dayKey) return
      const index = Number(target.dataset.index)
      if (!Number.isFinite(index)) return
      if (!drag.moved) {
        drag.moved = true
        setIsSelecting(true)
      }
      const anchor = drag.anchor
      const minute = index * 30
      const start = Math.min(anchor, minute)
      const end = Math.max(anchor, minute) + 30
      setSelection({ dayKey: drag.dayKey, start, end })
    }

    const finish = (event: PointerEvent) => {
      const drag = dragRef.current
      if (!drag || drag.pointerId !== event.pointerId) return
      window.clearTimeout(drag.timer)
      if (!drag.moved) {
        const minute = drag.anchor
        const current = selectionRef.current
        if (!current || current.dayKey !== drag.dayKey || minute < current.start || minute >= current.end) {
          setSelection({ dayKey: drag.dayKey, start: minute, end: minute + 30 })
        }
      }
      dragRef.current = null
      setIsSelecting(false)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
    }
  }, [])

  useEffect(() => {
    if (!isSelecting) return
    const preventScroll = (event: TouchEvent) => event.preventDefault()
    document.addEventListener('touchmove', preventScroll, { passive: false })
    return () => document.removeEventListener('touchmove', preventScroll)
  }, [isSelecting])

  useEffect(() => {
    let active = true
    loadHolidays().then((list) => {
      if (active) setHolidays(list)
    })
    const ticker = window.setInterval(() => setNow(new Date()), 60_000)
    return () => {
      active = false
      window.clearInterval(ticker)
    }
  }, [])

  useEffect(() => {
    if (viewMode !== 'week' || !weekScrollRef.current) return
    const current = new Date()
    const inWeek = startOfWeekSunday(current).getTime() === weekStart.getTime()
    const target = inWeek ? Math.max(0, current.getHours() * 60 + current.getMinutes() - 100) : 7 * 60
    weekScrollRef.current.scrollTop = target
  }, [viewMode, weekStart])

  const days = useMemo(() => monthMatrix(monthDate), [monthDate])
  const week = useMemo(() => weekDays(weekStart), [weekStart])
  const holidayMap = useMemo(() => {
    const map = new Map<string, Holiday[]>()
    holidays.forEach((holiday) => {
      const list = map.get(holiday.date) ?? []
      list.push(holiday)
      map.set(holiday.date, list)
    })
    return map
  }, [holidays])

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>()
    data.tasks.forEach((task) => {
      const list = map.get(task.due) ?? []
      list.push(task)
      map.set(task.due, list)
    })
    map.forEach((list) =>
      list.sort((a, b) => {
        const timeDiff = deadlineTime(a.dueTime).localeCompare(deadlineTime(b.dueTime))
        if (timeDiff !== 0) return timeDiff
        return a.createdAt - b.createdAt
      }),
    )
    return map
  }, [data.tasks])

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>()
    data.events.forEach((event) => {
      const list = map.get(event.date) ?? []
      list.push(event)
      map.set(event.date, list)
    })
    map.forEach((list) => list.sort((a, b) => a.startTime.localeCompare(b.startTime)))
    return map
  }, [data.events])

  const itemsByDate = useMemo(() => {
    const map = new Map<string, DayItem[]>()
    const keys = new Set([...tasksByDate.keys(), ...eventsByDate.keys()])
    keys.forEach((key) => {
      const taskItems: DayItem[] = (tasksByDate.get(key) ?? []).map((task) => ({
        kind: 'task',
        id: task.id,
        time: deadlineTime(task.dueTime),
        task,
      }))
      const eventItems: DayItem[] = (eventsByDate.get(key) ?? []).map((event) => ({
        kind: 'event',
        id: event.id,
        time: deadlineTime(event.startTime),
        event,
      }))
      map.set(key, [...eventItems, ...taskItems].sort((a, b) => a.time.localeCompare(b.time)))
    })
    return map
  }, [tasksByDate, eventsByDate])

  const selectedItems = selectedDate ? itemsByDate.get(selectedDate) ?? [] : []
  const selectedHolidays = selectedDate ? holidayMap.get(selectedDate) ?? [] : []
  const selectedTasks = selectedItems.filter((item) => item.kind === 'task').map((item) => item.task)
  const selectedEvents = selectedItems.filter((item) => item.kind === 'event').map((item) => item.event)

  const shiftPeriod = (delta: number) => {
    setSelection(null)
    if (viewMode === 'week') setWeekStart(addDays(weekStart, delta * 7))
    else setMonthDate(new Date(monthDate.getFullYear(), monthDate.getMonth() + delta, 1))
  }

  const jumpToday = () => {
    const today = new Date()
    setMonthDate(new Date(today.getFullYear(), today.getMonth(), 1))
    setWeekStart(startOfWeekSunday(today))
    setSelectedDate(null)
    setSelection(null)
  }

  const openNewEvent = (date: string, start?: string, end?: string) => {
    setEditingEvent(null)
    setEventDate(date)
    setEventStart(start)
    setEventEnd(end)
    setEventOpen(true)
  }

  const openEditEvent = (event: CalendarEvent) => {
    setEditingEvent(event)
    setEventDate(event.date)
    setEventStart(undefined)
    setEventEnd(undefined)
    setEventOpen(true)
  }

  const handleSlotDown = (
    event: React.PointerEvent<HTMLButtonElement>,
    dayKey: string,
    index: number,
  ) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const touch = event.pointerType !== 'mouse'
    const minute = index * 30
    const drag: DragState = {
      dayKey,
      anchor: minute,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      active: !touch,
      moved: false,
      touch,
      timer: 0,
    }
    if (touch) {
      drag.timer = window.setTimeout(() => {
        const current = dragRef.current
        if (!current || current.pointerId !== event.pointerId) return
        current.active = true
        setIsSelecting(true)
        setSelection({ dayKey, start: minute, end: minute + 30 })
        navigator.vibrate?.(10)
      }, 320)
    }
    dragRef.current = drag
  }

  const openEventFromSelection = (dayKey: string, slotIndex: number) => {
    const minute = slotIndex * 30
    const current = selection
    const chosen =
      current && current.dayKey === dayKey && minute >= current.start && minute < current.end
        ? current
        : { dayKey, start: minute, end: minute + 30 }
    setSelection(null)
    openNewEvent(dayKey, formatMinutes(chosen.start), formatMinutes(chosen.end))
  }

  const extendSelection = (dayKey: string, slotIndex: number) => {
    const drag = dragRef.current
    if (!drag || !drag.active || drag.dayKey !== dayKey) return
    drag.moved = true
    setIsSelecting(true)
    const minute = slotIndex * 30
    setSelection({
      dayKey,
      start: Math.min(drag.anchor, minute),
      end: Math.max(drag.anchor, minute) + 30,
    })
  }

  const openEventFromToolbar = () => {
    if (!selection) return
    const chosen = selection
    setSelection(null)
    openNewEvent(chosen.dayKey, formatMinutes(chosen.start), formatMinutes(chosen.end))
  }

  const eventEnded = (event: CalendarEvent) => eventHasEnded(event.date, event.endTime, now)
  const periodTitle = viewMode === 'week' ? weekRangeLabel(weekStart) : monthLabel(monthDate)
  const nowMinutes = now.getHours() * 60 + now.getMinutes()

  const renderTaskPill = (task: Task) => {
    const color = categoryPalette(task.list, data.categoryColors)
    return (
      <button
        key={`task-${task.id}`}
        type="button"
        className={`calendar-pill ${task.status === 'done' ? 'is-done' : ''}`}
        style={{ background: color.soft, color: color.color }}
        onClick={(event) => {
          event.stopPropagation()
          openTask(task.id)
        }}
        title={`${task.title} · ${task.list}`}
      >
        <span className="calendar-pill-dot" style={{ background: color.color }} />
        <span>{task.title}</span>
      </button>
    )
  }

  const renderEventPill = (event: CalendarEvent) => {
    const color = categoryPalette(event.category, data.categoryColors)
    return (
      <button
        key={`event-${event.id}`}
        type="button"
        className={`calendar-pill calendar-event-pill ${eventEnded(event) ? 'is-ended' : ''}`}
        style={{ background: color.soft, color: color.color }}
        onClick={(clickEvent) => {
          clickEvent.stopPropagation()
          openEditEvent(event)
        }}
        title={`${event.title} · ${event.category}`}
      >
        <span className="event-pill-dot" style={{ background: color.color }} />
        <span>{event.title}</span>
      </button>
    )
  }

  return (
    <div className="page calendar-page">
      <PageHeader
        eyebrow="YOUR TIME, IN VIEW"
        title="行事曆"
        subtitle="任務與活動放在同一張時間地圖上。週日是一週的開始，活動結束後會自動畫上刪除線。"
        actions={
          <>
            <button type="button" className="btn btn-ghost" onClick={jumpToday}>回到今天</button>
            <button type="button" className="btn btn-primary" onClick={() => openNewEvent(todayKey)}>
              <Icon name="plus" size={16} />
              新增活動
            </button>
          </>
        }
      />

      <div className="calendar-toolbar">
        <div className="calendar-month-nav">
          <button type="button" className="icon-btn bordered" onClick={() => shiftPeriod(-1)} aria-label={viewMode === 'week' ? '上一週' : '上個月'}>
            <Icon name="chevron-left" size={17} />
          </button>
          <h2>{periodTitle}</h2>
          <button type="button" className="icon-btn bordered" onClick={() => shiftPeriod(1)} aria-label={viewMode === 'week' ? '下一週' : '下個月'}>
            <Icon name="chevron-right" size={17} />
          </button>
        </div>
        <div className="calendar-toolbar-meta">
          <span className="calendar-legend"><span className="legend-dot high" /> 任務</span>
          <span className="calendar-legend"><span className="event-legend-dot" /> 活動</span>
          <span className="calendar-legend holiday-legend"><Icon name="star" size={11} /> 香港假期</span>
          <span className="calendar-view-switch">
            <button type="button" className={viewMode === 'month' ? 'is-active' : ''} onClick={() => { setViewMode('month'); setSelection(null) }}>
              <Icon name="layout" size={13} /> 月
            </button>
            <button type="button" className={viewMode === 'week' ? 'is-active' : ''} onClick={() => setViewMode('week')}>
              <Icon name="calendar" size={13} /> 週
            </button>
          </span>
        </div>
      </div>

      {viewMode === 'month' ? (
        <div className="month-calendar">
          <div className="weekday-row">
            {WEEKDAYS.map((day, index) => (
              <span key={day} className={index === 0 || index === 6 ? 'is-weekend' : ''}>週{day}</span>
            ))}
          </div>
          <div className="month-grid">
            {days.map((day) => {
              const items = itemsByDate.get(day.key) ?? []
              const dayHolidays = holidayMap.get(day.key) ?? []
              const isSunday = day.date.getDay() === 0
              const isHoliday = isSunday || dayHolidays.length > 0
              const visible = items.slice(0, 3)
              const extra = items.length - visible.length
              return (
                <div
                  key={day.key}
                  role="button"
                  tabIndex={0}
                  className={`month-cell ${day.inMonth ? '' : 'is-outside'} ${day.isToday ? 'is-today' : ''} ${isHoliday ? 'is-holiday' : ''} ${isSunday ? 'is-sunday' : ''}`}
                  onClick={() => setSelectedDate(day.key)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      setSelectedDate(day.key)
                    }
                  }}
                >
                  <span className="cell-top">
                    <span className="cell-date">{day.date.getDate()}</span>
                    {dayHolidays.length > 0 && <span className="holiday-dot" />}
                    {day.isToday && <span className="cell-today-label">今天</span>}
                    {items.length > 0 && <span className="cell-count">{items.length}</span>}
                  </span>
                  {dayHolidays[0] && <span className="month-holiday">{dayHolidays[0].title}</span>}
                  <span className="cell-tasks">
                    {visible.map((item) => item.kind === 'task' ? renderTaskPill(item.task) : renderEventPill(item.event))}
                    {extra > 0 && <span className="cell-more">+{extra} 更多</span>}
                  </span>
                </div>
              )
            })}
          </div>
          <div className="calendar-month-foot">
            <span>香港假期資料：1823</span>
            <span>週日為每週第一天</span>
          </div>
        </div>
      ) : (
        <>
          <div className={`week-selection-bar ${selection ? '' : 'is-empty'}`}>
            {selection ? (
              <>
                <span className="week-selection-info">
                  <Icon name="calendar" size={14} />
                  {fullDateLabel(selection.dayKey)} · {formatMinutes(selection.start)}–{formatMinutes(selection.end)}
                </span>
                <button type="button" className="text-btn" onClick={() => setSelection(null)}>取消選取</button>
                <button type="button" className="btn btn-primary btn-sm" onClick={openEventFromToolbar}>
                  <Icon name="plus" size={14} /> 新增活動
                </button>
              </>
            ) : (
              <span className="week-selection-hint">
                <Icon name="plus" size={13} /> 點擊或拖曳選取時段，雙擊新增活動
              </span>
            )}
          </div>
          <div className="week-horizontal">
            <div className="outlook-week">
              <div className="week-head-grid">
                <div className="week-time-head" />
                {week.map((day) => {
                  const dayHolidays = holidayMap.get(day.key) ?? []
                  const isSunday = day.date.getDay() === 0
                  const isHoliday = isSunday || dayHolidays.length > 0
                  return (
                    <div key={day.key} className={`week-head-cell ${day.isToday ? 'is-today' : ''} ${isHoliday ? 'is-holiday' : ''} ${isSunday ? 'is-sunday' : ''}`}>
                      <span className="week-head-weekday">週{day.weekday}</span>
                      <button type="button" className="week-head-date" onClick={() => setSelectedDate(day.key)}>
                        {day.date.getDate()}
                      </button>
                      {(dayHolidays[0] || isSunday) && (
                        <small className="week-head-holiday">{dayHolidays[0]?.title ?? '公眾假期'}</small>
                      )}
                    </div>
                  )
                })}
              </div>
            <div className="week-scroll" ref={weekScrollRef}>
              <div className="week-body-grid">
                <div className="week-time-gutter">
                  {HOURS.map((hour) => (
                    <span key={hour} style={{ top: hour * 60 }}>{String(hour).padStart(2, '0')}:00</span>
                  ))}
                </div>
                {week.map((day) => {
                  const items = itemsByDate.get(day.key) ?? []
                  const dayHolidays = holidayMap.get(day.key) ?? []
                  const isSunday = day.date.getDay() === 0
                  const isHoliday = isSunday || dayHolidays.length > 0
                  return (
                    <div
                      key={day.key}
                      className={`week-day-column ${day.isToday ? 'is-today' : ''} ${isHoliday ? 'is-holiday' : ''} ${isSunday ? 'is-sunday' : ''}`}
                    >
                      <div className="week-slot-layer">
                        {SLOTS.map((slotIndex) => {
                          const selected = Boolean(
                            selection &&
                            selection.dayKey === day.key &&
                            slotIndex * 30 >= selection.start &&
                            slotIndex * 30 < selection.end,
                          )
                          const isStart = Boolean(selection && selection.dayKey === day.key && selection.start === slotIndex * 30)
                          const isEnd = Boolean(selection && selection.dayKey === day.key && selection.end === slotIndex * 30 + 30)
                          return (
                            <button
                              key={slotIndex}
                              type="button"
                              className={`week-slot ${selected ? 'is-selected' : ''} ${isStart ? 'is-start' : ''} ${isEnd ? 'is-end' : ''}`}
                              style={{ top: slotIndex * 30 }}
                              data-day={day.key}
                              data-index={slotIndex}
                              aria-label={`${fullDateLabel(day.key)} ${formatMinutes(slotIndex * 30)}`}
                              onPointerDown={(event) => handleSlotDown(event, day.key, slotIndex)}
                              onPointerEnter={() => extendSelection(day.key, slotIndex)}
                              onMouseEnter={() => extendSelection(day.key, slotIndex)}
                              onDoubleClick={() => openEventFromSelection(day.key, slotIndex)}
                            />
                          )
                        })}
                      </div>
                      {day.isToday && (
                        <span className="now-line" style={{ top: nowMinutes }}>
                          <i />
                        </span>
                      )}
                      {items.map((item) => {
                        const sameTime = items.filter((other) => other.time === item.time)
                        const lane = sameTime.findIndex((other) => other.id === item.id)
                        const laneStyle = sameTime.length > 1
                          ? {
                              left: `calc(${(100 / sameTime.length) * lane}% + 3px)`,
                              width: `calc(${100 / sameTime.length}% - 6px)`,
                              right: 'auto',
                            }
                          : {}
                        if (item.kind === 'task') {
                          const color = categoryPalette(item.task.list, data.categoryColors)
                          const top = Math.min(minutes(deadlineTime(item.task.dueTime)), 1410)
                          return (
                            <button
                              key={item.id}
                              type="button"
                              className={`week-timed-item week-timed-task ${item.task.status === 'done' ? 'is-done' : ''}`}
                              style={{
                                ...laneStyle,
                                top,
                                height: 30,
                                background: color.soft,
                                borderLeftColor: color.color,
                                color: color.color,
                              }}
                              onClick={(event) => {
                                event.stopPropagation()
                                openTask(item.task.id)
                              }}
                              title={`${item.task.title} · ${item.task.list}`}
                            >
                              <strong>{item.task.title}</strong>
                              <span>{deadlineTime(item.task.dueTime)} · {item.task.list}</span>
                            </button>
                          )
                        }
                        const event = item.event
                        const start = Math.min(minutes(event.startTime), 1410)
                        const end = Math.max(start + 30, minutes(event.endTime))
                        const color = categoryPalette(event.category, data.categoryColors)
                        const ended = eventEnded(event)
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`week-timed-item week-timed-event ${ended ? 'is-ended' : ''}`}
                            style={{
                              ...laneStyle,
                              top: start,
                              height: Math.max(30, Math.min(end - start - 2, 1436 - start)),
                              background: color.soft,
                              borderLeftColor: color.color,
                              color: color.color,
                            }}
                            onClick={(clickEvent) => {
                              clickEvent.stopPropagation()
                              openEditEvent(event)
                            }}
                            title={`${event.title} · ${event.category}`}
                          >
                            <strong>{event.title}</strong>
                            <span>{event.startTime}–{event.endTime} · {event.category}</span>
                          </button>
                        )
                      })}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
          <p className="week-horizontal-hint">左右滑動可以查看整週 · 點擊或拖曳選取時段，雙擊新增活動</p>
        </>
      )}

      <Drawer open={Boolean(selectedDate)} onClose={() => setSelectedDate(null)} width={390} label="當日行程">
        {selectedDate && (
          <div className="day-drawer">
            <header className="day-drawer-head">
              <span className="eyebrow">DAY VIEW</span>
              <button type="button" className="icon-btn" onClick={() => setSelectedDate(null)} aria-label="關閉">
                <Icon name="x" size={18} />
              </button>
            </header>
            <div className="day-drawer-date">
              <span className="day-drawer-big">{fromDateKey(selectedDate).getDate()}</span>
              <div>
                <h2>{isToday(selectedDate) ? '今天' : dateLabel(selectedDate, true)}</h2>
                <p>{fullDateLabel(selectedDate)}</p>
              </div>
            </div>
            {selectedHolidays.map((holiday) => (
              <div className="day-holiday" key={holiday.title}>
                <Icon name="star" size={14} />
                <span>{holiday.title}</span>
              </div>
            ))}
            {selectedDate && fromDateKey(selectedDate).getDay() === 0 && selectedHolidays.length === 0 && (
              <div className="day-holiday">
                <Icon name="star" size={14} />
                <span>星期日 · 公眾假期</span>
              </div>
            )}
            <div className="day-drawer-summary">
              <span>{selectedTasks.filter((task) => task.status === 'open').length} 件待辦</span>
              <span>{selectedTasks.filter((task) => task.status === 'done').length} 件完成</span>
              <span>{selectedEvents.length} 個活動</span>
            </div>
            <div className="day-drawer-tasks">
              {selectedItems.length === 0 ? (
                <EmptyState icon="sun" title="這天沒有安排" body="留白也很好，或把今天的活動放進來。" />
              ) : (
                selectedItems.map((item) => {
                  if (item.kind === 'event') {
                    const ended = eventHasEnded(item.event.date, item.event.endTime, now)
                    const color = categoryPalette(item.event.category, data.categoryColors)
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`day-event ${ended ? 'is-ended' : ''}`}
                        style={{ borderLeftColor: color.color }}
                        onClick={() => { setSelectedDate(null); openEditEvent(item.event) }}
                      >
                        <span className="day-event-time" style={{ color: color.color }}>{item.event.startTime}<br />{item.event.endTime}</span>
                        <span className="day-event-copy">
                          <strong>{item.event.title}</strong>
                          <small>{item.event.category} 活動{ended ? ' · 已結束' : ''}</small>
                        </span>
                        <Icon name="chevron-right" size={14} />
                      </button>
                    )
                  }
                  const task = item.task
                  const color = categoryPalette(task.list, data.categoryColors)
                  return (
                    <button key={task.id} type="button" className="day-task" onClick={() => { setSelectedDate(null); openTask(task.id) }}>
                      <span className="day-task-priority" style={{ background: color.color }} />
                      <span className="day-task-copy">
                        <strong className={task.status === 'done' ? 'is-done' : ''}>{task.title}</strong>
                        <small>{task.list} · {deadlineTime(task.dueTime)} · {task.focusMinutes} min</small>
                      </span>
                      <span className="day-task-dot" style={{ background: color.color }} />
                    </button>
                  )
                })
              )}
            </div>
            <div className="day-drawer-add">
              <span className="eyebrow">ADD TO THIS DAY</span>
              <div className="day-drawer-add-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    const date = selectedDate
                    setSelectedDate(null)
                    if (date) openNewEvent(date)
                  }}
                >
                  <Icon name="plus" size={14} /> 新增活動
                </button>
              </div>
            </div>
            <div className="day-drawer-foot">
              <button type="button" className="btn btn-ghost btn-block" onClick={() => { setSelectedDate(null); navigate('/tasks') }}>
                前往任務列表
                <Icon name="arrow-right" size={15} />
              </button>
            </div>
          </div>
        )}
      </Drawer>

      <CalendarEventModal
        open={eventOpen}
        onClose={() => {
          setEventOpen(false)
          setEditingEvent(null)
        }}
        defaultDate={eventDate}
        defaultStartTime={eventStart}
        defaultEndTime={eventEnd}
        event={editingEvent}
      />
    </div>
  )
}
