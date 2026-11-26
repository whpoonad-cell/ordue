import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icons'

export interface SelectOption {
  value: string
  label: string
  hint?: string
}

interface PopupRect {
  top: number
  left: number
  width: number
}

function getPopupRect(element: HTMLElement, estimatedHeight: number): PopupRect {
  const rect = element.getBoundingClientRect()
  const width = Math.max(rect.width, 190)
  const top =
    window.innerHeight - rect.bottom < estimatedHeight + 12
      ? Math.max(10, rect.top - estimatedHeight - 6)
      : rect.bottom + 6
  const left = Math.min(rect.left, window.innerWidth - width - 12)
  return { top, left: Math.max(12, left), width }
}

export function SelectMenu({
  value,
  options,
  onChange,
  placeholder = '請選擇',
  disabled = false,
  compact = false,
  label,
}: {
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  compact?: boolean
  label?: string
}) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [rect, setRect] = useState<PopupRect | null>(null)
  const selected = options.find((option) => option.value === value)

  useEffect(() => {
    if (!open) return
    const estimatedHeight = Math.min(280, options.length * 40 + 12)
    if (triggerRef.current) setRect(getPopupRect(triggerRef.current, estimatedHeight))
    const close = (event: MouseEvent) => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const closeOnMove = () => setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    window.addEventListener('resize', closeOnMove)
    window.addEventListener('scroll', closeOnMove, true)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
      window.removeEventListener('resize', closeOnMove)
      window.removeEventListener('scroll', closeOnMove, true)
    }
  }, [open, options.length])

  return (
    <div className={`select-menu ${compact ? 'is-compact' : ''}`}>
      <button
        ref={triggerRef}
        type="button"
        className={`select-menu-trigger ${open ? 'is-open' : ''}`}
        onClick={() => {
          if (disabled) return
          setOpen((current) => !current)
        }}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
      >
        <span className={selected ? '' : 'is-placeholder'}>{selected?.label ?? placeholder}</span>
        <Icon name="chevron-down" size={13} />
      </button>
      {open && rect &&
        createPortal(
          <div
            ref={menuRef}
            className="select-menu-popover"
            style={{ position: 'fixed', top: rect.top, left: rect.left, width: rect.width }}
            role="listbox"
          >
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={option.value === value}
                className={option.value === value ? 'is-selected' : ''}
                onClick={() => {
                  onChange(option.value)
                  setOpen(false)
                }}
              >
                <span>
                  <strong>{option.label}</strong>
                  {option.hint && <small>{option.hint}</small>}
                </span>
                {option.value === value && <Icon name="check" size={13} />}
              </button>
            ))}
            {options.length === 0 && <span className="select-menu-empty">沒有選項</span>}
          </div>,
          document.body,
        )}
    </div>
  )
}

export function CategoryCombobox({
  value,
  options,
  onChange,
  placeholder = '輸入或選擇類別',
  label = '任務類別',
}: {
  value: string
  options: string[]
  onChange: (value: string) => void
  placeholder?: string
  label?: string
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [rect, setRect] = useState<PopupRect | null>(null)
  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase()
    return options.filter((option) => !q || option.toLowerCase().includes(q))
  }, [options, value])

  useEffect(() => {
    if (!open) return
    if (wrapRef.current) setRect(getPopupRect(wrapRef.current, Math.min(260, filtered.length * 38 + 58)))
    const close = (event: MouseEvent) => {
      const target = event.target as Node
      if (wrapRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    window.addEventListener('resize', () => setOpen(false))
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [open, filtered.length])

  const choose = (next: string) => {
    onChange(next)
    setOpen(false)
    inputRef.current?.focus()
  }

  return (
    <div className={`category-combo ${open ? 'is-open' : ''}`} ref={wrapRef}>
      <div className="input-with-icon">
        <Icon name="folder" size={15} />
        <input
          ref={inputRef}
          value={value}
          onChange={(event) => {
            onChange(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              setOpen(false)
            }
            if (event.key === 'Escape') setOpen(false)
          }}
          placeholder={placeholder}
          aria-label={label}
          aria-autocomplete="list"
          aria-expanded={open}
        />
        <button
          type="button"
          className="category-combo-toggle"
          onClick={() => setOpen((current) => !current)}
          aria-label="選擇任務類別"
        >
          <Icon name="chevron-down" size={13} />
        </button>
      </div>
      {open && rect &&
        createPortal(
          <div
            ref={menuRef}
            className="category-combo-popover"
            style={{ position: 'fixed', top: rect.top, left: rect.left, width: rect.width }}
            role="listbox"
          >
            {filtered.map((option) => (
              <button
                key={option}
                type="button"
                className={option === value ? 'is-selected' : ''}
                onClick={() => choose(option)}
              >
                <Icon name="folder" size={13} />
                <span>{option}</span>
                {option === value && <Icon name="check" size={13} />}
              </button>
            ))}
            {filtered.length === 0 && value.trim() && (
              <button type="button" className="category-create" onClick={() => choose(value.trim())}>
                <Icon name="plus" size={13} />
                使用新類別「{value.trim()}」
              </button>
            )}
            <span className="category-combo-hint">輸入新名稱即可建立新類別</span>
          </div>,
          document.body,
        )}
    </div>
  )
}
