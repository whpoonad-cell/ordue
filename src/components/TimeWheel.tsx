import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icons'

interface PopupRect {
  top: number
  left: number
  width: number
}

const hourOptions = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, '0'))
const minuteOptions = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, '0'))

function getPopupRect(element: HTMLElement): PopupRect {
  const rect = element.getBoundingClientRect()
  const width = 236
  const height = 292
  const top =
    window.innerHeight - rect.bottom < height + 12
      ? Math.max(10, rect.top - height - 6)
      : rect.bottom + 6
  return {
    top,
    left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)),
    width,
  }
}

function WheelColumn({
  values,
  value,
  onChange,
  label,
}: {
  values: string[]
  value: string
  onChange: (value: string) => void
  label: string
}) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = scrollRef.current
    if (!container) return
    const selected = container.querySelector<HTMLElement>('[data-selected="true"]')
    if (selected) {
      container.scrollTop = selected.offsetTop - container.clientHeight / 2 + selected.offsetHeight / 2
    }
  }, [])

  return (
    <div className="time-wheel-column">
      <span className="time-wheel-label">{label}</span>
      <div className="time-wheel-scroll" ref={scrollRef}>
        {values.map((item) => (
          <button
            key={item}
            type="button"
            data-selected={item === value}
            className={item === value ? 'is-selected' : ''}
            onClick={() => onChange(item)}
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  )
}

export function TimeWheel({
  value,
  onChange,
  label = '時間',
  compact = false,
}: {
  value: string
  onChange: (value: string) => void
  label?: string
  compact?: boolean
}) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [rect, setRect] = useState<PopupRect | null>(null)
  const [hour, minute] = value.split(':')

  useEffect(() => {
    if (!open) return
    if (triggerRef.current) setRect(getPopupRect(triggerRef.current))
    const close = (event: MouseEvent) => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  const setHour = (nextHour: string) => onChange(`${nextHour}:${minute}`)
  const setMinute = (nextMinute: string) => onChange(`${hour}:${nextMinute}`)

  return (
    <div className={`time-wheel ${compact ? 'is-compact' : ''}`}>
      <button
        ref={triggerRef}
        type="button"
        className={`time-wheel-trigger ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label}
      >
        <Icon name="clock" size={compact ? 12 : 14} />
        <span>{value}</span>
        <Icon name="chevron-down" size={11} />
      </button>
      {open && rect &&
        createPortal(
          <div
            ref={panelRef}
            className="time-wheel-popover"
            style={{ position: 'fixed', top: rect.top, left: rect.left, width: rect.width }}
            role="dialog"
            aria-label={`${label}滾輪選擇器`}
          >
            <div className="time-wheel-head">
              <span className="eyebrow">SELECT TIME</span>
              <strong>{value}</strong>
            </div>
            <div className="time-wheel-columns">
              <WheelColumn values={hourOptions} value={hour} onChange={setHour} label="時" />
              <span className="time-wheel-colon">:</span>
              <WheelColumn values={minuteOptions} value={minute} onChange={setMinute} label="分" />
            </div>
            <div className="time-wheel-foot">
              <button
                type="button"
                className="text-btn"
                onClick={() => {
                  const now = new Date()
                  onChange(
                    `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
                  )
                }}
              >
                現在時間
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>
                完成
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
