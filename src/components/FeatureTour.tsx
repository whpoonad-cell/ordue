import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon, type IconName } from './Icons'
import { useApp } from '../store/AppStore'
const steps: {
  target: string
  path: string
  title: string
  description: string
  icon: IconName
}[] = [
  {
    target: 'today',
    path: '/',
    title: 'Today：今天只需要看這裡',
    description: '完成率、專注進度與今日節奏都在這一頁。右下角的「新增任務」可以快速建立今天的事。',
    icon: 'sun',
  },
  {
    target: 'tasks',
    path: '/tasks',
    title: 'Tasks：任務與重複週期',
    description: '用快速新增列記下任務；按截止日期自動分組，完成重複任務時會自動產生下一次。',
    icon: 'tasks',
  },
  {
    target: 'calendar',
    path: '/calendar',
    title: 'Calendar：任務與活動',
    description: '月曆、週視圖與 Outlook 式時間格。任務和活動會一起出現在同一張時間地圖上。',
    icon: 'calendar',
  },
  {
    target: 'focus',
    path: '/focus',
    title: 'Focus：把時間留給一件事',
    description: '選擇任務與時長後進入全螢幕專注；達標時收藏憑證，並在 Focus 頁查看連勝與本週節奏。',
    icon: 'timer',
  },
  {
    target: 'reports',
    path: '/reports',
    title: 'Reports：自動工作彙報',
    description: '系統會自動整理已完成任務、專注時間與逾期風險，讓你直接複製或寄出日報。',
    icon: 'chart',
  },
  {
    target: 'notify',
    path: '/notify',
    title: 'Notify：提醒與裝置通知',
    description: '在這裡設定摘要與到期提醒。啟用瀏覽器通知後，提醒會跳出 ORDUE，顯示在裝置上。',
    icon: 'bell',
  },
  {
    target: 'settings',
    path: '/settings',
    title: 'Settings：只留下需要的模組',
    description: '自由開啟、關閉與排序模組，調整品牌與每日目標；不用選擇固定的使用模式。',
    icon: 'settings',
  },
]

export function FeatureTour() {
  const { completeTour } = useApp()
  const navigate = useNavigate()
  const [index, setIndex] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 960)

  const step = steps[index]
  const isLast = index === steps.length - 1

  useEffect(() => {
    navigate(step.path)
    const measure = () => {
      setIsMobile(window.innerWidth < 960)
      const target = document.querySelector(`[data-tour="${step.target}"]`)
      setRect(target ? target.getBoundingClientRect() : null)
    }
    const timer = window.setTimeout(measure, 120)
    window.addEventListener('resize', measure)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', measure)
    }
  }, [index, navigate, step.path, step.target])

  const finish = () => completeTour()

  const tooltipStyle = !isMobile && rect
    ? {
        top: Math.min(Math.max(16, rect.top - 40), window.innerHeight - 310),
        left: Math.min(rect.right + 16, window.innerWidth - 374),
      }
    : !isMobile
      ? { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }
      : undefined

  return (
    <div className="feature-tour" role="dialog" aria-modal="true" aria-label="功能導覽">
      {!isMobile && rect ? (
        <span
          className="tour-spotlight"
          style={{
            top: rect.top - 5,
            left: rect.left - 5,
            width: rect.width + 10,
            height: rect.height + 10,
          }}
        />
      ) : (
        <span className="tour-screen-scrim" />
      )}
      <div className={`tour-tooltip ${isMobile ? 'is-mobile' : ''}`} style={tooltipStyle}>
        <div className="tour-tooltip-top">
          <span className="tour-icon"><Icon name={step.icon} size={18} /></span>
          <span className="eyebrow">{String(index + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}</span>
          <button type="button" className="tour-skip" onClick={finish}>跳過導覽</button>
        </div>
        <h3>{step.title}</h3>
        <p>{step.description}</p>
        <div className="tour-progress">
          {steps.map((item, itemIndex) => (
            <span key={item.target} className={itemIndex === index ? 'is-active' : itemIndex < index ? 'is-done' : ''} />
          ))}
        </div>
        <div className="tour-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setIndex((current) => Math.max(0, current - 1))}
            disabled={index === 0}
          >
            上一步
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => (isLast ? finish() : setIndex((current) => current + 1))}>
            {isLast ? '開始使用' : '下一個功能'}
            <Icon name="arrow-right" size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}
