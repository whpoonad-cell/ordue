export const pad = (n: number) => String(n).padStart(2, '0')

export const toDateKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export const fromDateKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (date: Date, days: number) => {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export const relativeDateKey = (offset: number) => toDateKey(addDays(new Date(), offset))

export const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate())

export const isSameDayKey = (key: string, date = new Date()) => key === toDateKey(date)

export const isToday = (key: string) => isSameDayKey(key)

export const isOverdue = (key: string, status?: string) =>
  status !== 'done' && fromDateKey(key).getTime() < startOfDay(new Date()).getTime()

export const dateLabel = (key: string, withYear = false) => {
  const date = fromDateKey(key)
  const today = toDateKey(new Date())
  const tomorrow = relativeDateKey(1)
  const yesterday = relativeDateKey(-1)
  if (key === today) return '今天'
  if (key === tomorrow) return '明天'
  if (key === yesterday) return '昨天'
  const prefix = withYear ? `${date.getFullYear()}年` : ''
  return `${prefix}${date.getMonth() + 1}月${date.getDate()}日`
}

export const fullDateLabel = (key: string) => {
  const date = fromDateKey(key)
  const week = '日一二三四五六'[date.getDay()]
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日 · 週${week}`
}

export const deadlineTime = (time?: string) => time?.trim() || '23:59'

export const formatDeadline = (key: string, time?: string) => {
  const date = fromDateKey(key)
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())} ${deadlineTime(time)}`
}

export const deadlineSortValue = (key: string, time?: string) => `${key}T${deadlineTime(time)}`

const addMonthsClamped = (date: Date, months: number) => {
  const day = date.getDate()
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(day, lastDay))
  return target
}

export const nextRecurrenceDate = (
  due: string,
  repeat: 'none' | 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'yearly',
  afterDateKey = toDateKey(new Date()),
) => {
  if (repeat === 'none') return null
  const advance = (date: Date) => {
    if (repeat === 'daily') return addDays(date, 1)
    if (repeat === 'weekly') return addDays(date, 7)
    if (repeat === 'biweekly') return addDays(date, 14)
    if (repeat === 'yearly') return addMonthsClamped(date, 12)
    return addMonthsClamped(date, 1)
  }
  let next = advance(fromDateKey(due))
  let guard = 0
  while (toDateKey(next) <= afterDateKey && guard < 500) {
    next = advance(next)
    guard += 1
  }
  return toDateKey(next)
}

export const startOfWeekSunday = (date: Date) => {
  const next = startOfDay(date)
  next.setDate(next.getDate() - next.getDay())
  return next
}

export const weekDays = (start: Date) =>
  Array.from({ length: 7 }, (_, index) => {
    const date = addDays(start, index)
    return {
      date,
      key: toDateKey(date),
      isToday: isToday(toDateKey(date)),
      weekday: '日一二三四五六'[date.getDay()],
    }
  })

export const weekRangeLabel = (start: Date) => {
  const end = addDays(start, 6)
  if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
    return `${start.getFullYear()} 年 ${start.getMonth() + 1} 月 ${start.getDate()} – ${end.getDate()} 日`
  }
  if (start.getFullYear() === end.getFullYear()) {
    return `${start.getFullYear()} 年 ${start.getMonth() + 1} 月 ${start.getDate()} 日 – ${end.getMonth() + 1} 月 ${end.getDate()} 日`
  }
  return `${start.getFullYear()} 年 ${start.getMonth() + 1} 月 ${start.getDate()} 日 – ${end.getFullYear()} 年 ${end.getMonth() + 1} 月 ${end.getDate()} 日`
}

export const eventHasEnded = (dateKey: string, endTime: string, now = new Date()) => {
  const end = new Date(`${dateKey}T${deadlineTime(endTime)}:00`)
  return end.getTime() < now.getTime()
}

export const weekdayShort = (key: string) => {
  const date = fromDateKey(key)
  return '日一二三四五六'[date.getDay()]
}

export const monthLabel = (date: Date) => `${date.getFullYear()} 年 ${date.getMonth() + 1} 月`

export const monthMatrix = (monthDate: Date) => {
  const year = monthDate.getFullYear()
  const month = monthDate.getMonth()
  const first = new Date(year, month, 1)
  const startOffset = first.getDay()
  const gridStart = addDays(first, -startOffset)
  return Array.from({ length: 42 }, (_, i) => {
    const date = addDays(gridStart, i)
    return {
      date,
      key: toDateKey(date),
      inMonth: date.getMonth() === month,
      isToday: isToday(toDateKey(date)),
    }
  })
}

export const formatTime = (date: Date) =>
  `${pad(date.getHours())}:${pad(date.getMinutes())}`

export const formatDuration = (minutes: number) => {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${h} 小時 ${m} 分` : `${h} 小時`
}

export const clock = (seconds: number) => {
  const safe = Math.max(0, Math.round(seconds))
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${pad(m)}:${pad(s)}`
}

export const greeting = () => {
  const hour = new Date().getHours()
  if (hour < 6) return '夜深了'
  if (hour < 11) return '早安'
  if (hour < 14) return '午安'
  if (hour < 18) return '下午好'
  return '晚安'
}

export const minutesSince = (timestamp: number) =>
  Math.max(1, Math.round((Date.now() - timestamp) / 60000))

export const relativeTime = (timestamp: number) => {
  const diff = Date.now() - timestamp
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return '剛剛'
  if (mins < 60) return `${mins} 分鐘前`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} 小時前`
  const days = Math.floor(hours / 24)
  return `${days} 天前`
}
