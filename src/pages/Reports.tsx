import { useEffect, useMemo, useState } from 'react'
import { PageHeader, Segmented } from '../components/ui'
import { Icon } from '../components/Icons'
import { useApp } from '../store/AppStore'
import { deadlineTime, formatDeadline, isOverdue, relativeDateKey } from '../lib/date'

type Range = 'daily' | 'weekly'

export function ReportsPage() {
  const { data, currentUser, setReportRange, showToast } = useApp()
  const range = data.reportRange
  const [sections, setSections] = useState({ done: '', progress: '', risk: '' })

  const report = useMemo(() => {
    const days = range === 'weekly' ? 7 : 1
    const rangeStart = Date.now() - (days - 1) * 24 * 60 * 60 * 1000
    const completed = data.tasks.filter(
      (task) => task.status === 'done' && task.completedAt && task.completedAt >= rangeStart,
    )
    const inRange = data.tasks.filter((task) => {
      if (range === 'daily') return task.due === relativeDateKey(0)
      return task.due >= relativeDateKey(-6) && task.due <= relativeDateKey(0)
    })
    const open = inRange.filter((task) => task.status === 'open')
    const overdue = data.tasks.filter((task) => task.status === 'open' && isOverdue(task.due, task.status))
    const focusMinutes = data.focus.sessions
      .filter((session) => {
        const date = new Date(session.endedAt)
        return days === 1
          ? date.toDateString() === new Date().toDateString()
          : date.getTime() >= Date.now() - 6 * 24 * 60 * 60 * 1000
      })
      .reduce((sum, session) => sum + session.minutes, 0)
    const categories = new Map<string, number>()
    inRange.forEach((task) => categories.set(task.list, (categories.get(task.list) ?? 0) + 1))
    const title = range === 'daily'
      ? `${new Date().getFullYear()} 年 ${new Date().getMonth() + 1} 月 ${new Date().getDate()} 日 · 每日工作彙報`
      : `${relativeDateKey(-6).replaceAll('-', '/')} – ${relativeDateKey(0).replaceAll('-', '/')} · 每週工作彙報`
    const doneList = (completed.length ? completed : data.tasks.filter((task) => task.status === 'done').slice(0, 6))
      .map((task) => `・${task.title}（${task.list}，${formatDeadline(task.due, task.dueTime)}）`)
      .join('\n')
    const progressList = open
      .slice(0, 8)
      .map((task) => `・${task.title}（${task.list}，截止 ${formatDeadline(task.due, task.dueTime)}）`)
      .join('\n')
    const riskList = overdue
      .slice(0, 8)
      .map((task) => `・${task.title}（截止 ${formatDeadline(task.due, task.dueTime)}）`)
      .join('\n')
    return {
      title,
      completedCount: completed.length,
      openCount: open.length,
      overdueCount: overdue.length,
      focusMinutes,
      categories: Array.from(categories.entries()),
      sections: {
        done: doneList || '這段時間沒有完成的任務。',
        progress: progressList || '目前沒有進行中的任務。',
        risk: riskList || '沒有逾期任務，節奏良好。',
      },
    }
  }, [data.focus.sessions, data.tasks, range])

  useEffect(() => {
    setSections(report.sections)
  }, [report])

  const fullText = `【${report.title}】\n\n已完成 ${report.completedCount} 項，進行中 ${report.openCount} 項，逾期 ${report.overdueCount} 項。\n有效專注 ${report.focusMinutes} 分鐘。\n\n一、今日完成\n${sections.done}\n\n二、進行中\n${sections.progress}\n\n三、風險與待跟進\n${sections.risk}\n\n— 由 ORDUE 自動整理`

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fullText)
      showToast('工作彙報已複製', 'success')
    } catch {
      showToast('無法存取剪貼簿，請手動選取內容', 'warning')
    }
  }

  const mailto = `mailto:${currentUser.email || ''}?subject=${encodeURIComponent(report.title)}&body=${encodeURIComponent(fullText)}`

  return (
    <div className="page reports-page">
      <PageHeader
        eyebrow="AUTO WORK REPORT"
        title="彙報"
        subtitle="系統自動整理任務、專注與風險，讓你不用回想今天做了什麼。"
        actions={
          <>
            <Segmented<Range>
              value={range}
              onChange={(value) => setReportRange(value)}
              options={[
                { value: 'daily', label: '日報' },
                { value: 'weekly', label: '週報' },
              ]}
            />
            <button type="button" className="btn btn-ghost" onClick={copy}>
              <Icon name="copy" size={15} /> 複製
            </button>
          </>
        }
      />

      <div className="report-layout">
        <main className="report-sheet">
          <div className="report-head">
            <div>
              <span className="eyebrow">ORDUE / WORK LOG</span>
              <h2>{report.title}</h2>
              <p>給 {currentUser.name} 的自動工作彙報 · 每天 23:59 整理</p>
            </div>
            <span className="report-stamp"><Icon name="sparkle" size={16} /> AUTO</span>
          </div>
          <div className="report-metrics">
            <div><span>已完成</span><strong>{report.completedCount}</strong><small>tasks</small></div>
            <div><span>進行中</span><strong>{report.openCount}</strong><small>tasks</small></div>
            <div><span>有效專注</span><strong>{report.focusMinutes}</strong><small>minutes</small></div>
            <div><span>逾期</span><strong>{report.overdueCount}</strong><small>tasks</small></div>
          </div>
          <div className="report-categories">
            {report.categories.map(([name, count]) => (
              <span key={name}>{name} · {count}</span>
            ))}
          </div>
          {([
            ['done', '一、今日完成', 'check'],
            ['progress', '二、進行中', 'timer'],
            ['risk', '三、風險與待跟進', 'zap'],
          ] as const).map(([key, title, icon]) => (
            <section className="report-section" key={key}>
              <div className="report-section-head">
                <Icon name={icon} size={15} />
                <h3>{title}</h3>
                <button type="button" className="text-btn" onClick={() => navigator.clipboard?.writeText(sections[key]).then(() => showToast('段落已複製', 'success'))}>
                  複製段落
                </button>
              </div>
              <textarea
                rows={key === 'done' ? 6 : 4}
                value={sections[key]}
                onChange={(event) => setSections((current) => ({ ...current, [key]: event.target.value }))}
              />
            </section>
          ))}
          <div className="report-signature">
            <span>由 ORDUE 自動整理 · {new Date().toLocaleString('zh-HK')}</span>
            <span>{currentUser.name} · {currentUser.email || '未設定 Email'}</span>
          </div>
        </main>

        <aside className="report-aside">
          <section className="report-delivery-card">
            <span className="eyebrow">DAILY DELIVERY</span>
            <div className="report-delivery-title-row">
              <h3>每日 23:59 自動寄送</h3>
              <span className="report-scheduled-pill"><span className="sync-dot" /> 已排程</span>
            </div>
            <p>彙報會寄到你在建立帳號時留下的 Email；每個帳號每天只寄一次。</p>
            <div className="report-email-box">
              <Icon name="bell" size={15} />
              <span>{currentUser.email || '尚未設定 Email'}</span>
            </div>
            <a className="btn btn-primary btn-block" href={mailto}>
              <Icon name="arrow-up-right" size={15} /> 立即以郵件開啟
            </a>
            <small className="report-delivery-note">
              由 GitHub Actions 於香港時間 23:59 自動整理並寄出。
            </small>
          </section>
          <section className="report-summary-card">
            <span className="eyebrow">WHAT'S INCLUDED</span>
            <div className="report-included"><Icon name="check" size={14} /> 已完成任務與類別</div>
            <div className="report-included"><Icon name="check" size={14} /> 進行中任務與截止時間</div>
            <div className="report-included"><Icon name="check" size={14} /> 逾期風險與建議</div>
            <div className="report-included"><Icon name="check" size={14} /> 當日有效專注分鐘</div>
          </section>
        </aside>
      </div>
    </div>
  )
}
