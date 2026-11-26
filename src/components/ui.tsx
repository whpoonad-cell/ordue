import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon, type IconName } from './Icons'
import { useApp } from '../store/AppStore'
import type { Member, TaskPriority } from '../store/types'

export function Avatar({
  member,
  size = 32,
  className = '',
}: {
  member?: Pick<Member, 'name' | 'initials' | 'color'>
  size?: number
  className?: string
}) {
  return (
    <span
      className={`avatar ${className}`}
      style={{
        width: size,
        height: size,
        background: member?.color ?? '#C45C26',
        fontSize: Math.max(10, Math.round(size * 0.36)),
      }}
      title={member?.name}
    >
      {member?.initials ?? '?'}
    </span>
  )
}

export function AvatarGroup({ members, max = 4, size = 26 }: { members: Member[]; max?: number; size?: number }) {
  return (
    <span className="avatar-group">
      {members.slice(0, max).map((member) => (
        <Avatar key={member.id} member={member} size={size} />
      ))}
      {members.length > max && (
        <span className="avatar avatar-more" style={{ width: size, height: size, fontSize: size * 0.34 }}>
          +{members.length - max}
        </span>
      )}
    </span>
  )
}

export function ProgressRing({
  value,
  max,
  size = 88,
  stroke = 5,
  track = '#EBE4DA',
  color = 'var(--accent)',
  children,
}: {
  value: number
  max: number
  size?: number
  stroke?: number
  track?: string
  color?: string
  children?: ReactNode
}) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const progress = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  return (
    <span className="progress-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={track}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset .6s cubic-bezier(.16,1,.3,1)' }}
        />
      </svg>
      <span className="progress-ring-inner">{children}</span>
    </span>
  )
}

export function Toggle({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  disabled?: boolean
  label?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`toggle ${checked ? 'is-on' : ''}`}
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
    >
      <span className="toggle-thumb" />
    </button>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  className = '',
}: {
  value: T
  options: { value: T; label: string; badge?: number }[]
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <div className={`segmented ${className}`}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={value === option.value ? 'is-active' : ''}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {typeof option.badge === 'number' && option.badge > 0 && (
            <span className="segmented-badge">{option.badge}</span>
          )}
        </button>
      ))}
    </div>
  )
}

export function PriorityDot({ priority, withLabel = false }: { priority: TaskPriority; withLabel?: boolean }) {
  const labels: Record<TaskPriority, string> = { high: '高', medium: '中', low: '低' }
  return (
    <span className={`priority ${priority}`}>
      <span className="priority-dot" />
      {withLabel && <span className="priority-label">{labels[priority]}優先</span>}
    </span>
  )
}

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  children,
  footer,
  width = 520,
  className = '',
}: {
  open: boolean
  onClose: () => void
  title?: string
  eyebrow?: string
  children: ReactNode
  footer?: ReactNode
  width?: number
  className?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className={`modal ${className}`} style={{ width }} role="dialog" aria-modal="true" aria-label={title}>
        {(title || eyebrow) && (
          <header className="modal-head">
            <div>
              {eyebrow && <span className="eyebrow">{eyebrow}</span>}
              {title && <h2>{title}</h2>}
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉">
              <Icon name="x" size={18} />
            </button>
          </header>
        )}
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}

export function Drawer({
  open,
  onClose,
  children,
  width = 380,
  className = '',
  label = '詳情面板',
  side = 'right',
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  width?: number
  className?: string
  label?: string
  side?: 'left' | 'right'
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div
      className={`overlay overlay-drawer ${side === 'left' ? 'drawer-from-left' : ''}`}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <aside className={`drawer ${className}`} style={{ width }} role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </aside>
    </div>,
    document.body,
  )
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
}) {
  return (
    <header className="page-header">
      <div className="page-title-wrap">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  )
}

export function EmptyState({
  icon = 'sparkle',
  title,
  body,
  action,
}: {
  icon?: IconName
  title: string
  body?: string
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon name={icon} size={22} />
      </span>
      <h3>{title}</h3>
      {body && <p>{body}</p>}
      {action}
    </div>
  )
}

export function ToastView() {
  const { toast, dismissToast } = useApp()
  if (!toast) return null
  return (
    <div className={`toast toast-${toast.tone}`} role="status">
      <span className="toast-icon">
        <Icon name={toast.tone === 'warning' ? 'bell' : 'check'} size={15} />
      </span>
      <span>{toast.message}</span>
      <button type="button" className="icon-btn" onClick={dismissToast} aria-label="關閉通知">
        <Icon name="x" size={14} />
      </button>
    </div>
  )
}

export function FieldLabel({ children, optional }: { children: ReactNode; optional?: boolean }) {
  return (
    <span className="field-label">
      {children}
      {optional && <em>選填</em>}
    </span>
  )
}
