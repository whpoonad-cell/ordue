import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Icon, OrdueMark } from '../components/Icons'
import { Modal, ProgressRing } from '../components/ui'
import { useApp } from '../store/AppStore'
import { clock, formatDeadline, formatDuration } from '../lib/date'
import { categoryPalette } from '../lib/categories'
import { dailyQuote } from '../lib/dailyQuotes'
import { assetUrl } from '../lib/assets'
import type { Task } from '../store/types'

type Phase = 'setup' | 'running' | 'paused' | 'result'
type ResultType = 'invalid' | 'summary' | 'certificate'

interface FocusResult {
  type: ResultType
  minutes: number
  goalReached: boolean
  totalAfter: number
  day: number
  taskTitle: string
  elapsedSeconds: number
}

const DURATIONS = [10, 15, 25, 45, 60]
const WEEK_LABELS = ['一', '二', '三', '四', '五', '六', '日']

export function FocusPage() {
  const { data, recordFocus, showToast } = useApp()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const queryTaskId = searchParams.get('task') ?? ''
  const queryMinutes = Number(searchParams.get('minutes') ?? 25)
  const autoStart = searchParams.get('start') === '1'
  const initialMinutes = DURATIONS.includes(queryMinutes) ? queryMinutes : 25

  const openTasks = useMemo(() => data.tasks.filter((task) => task.status === 'open'), [data.tasks])
  const [selectedTaskId, setSelectedTaskId] = useState(
    openTasks.some((task) => task.id === queryTaskId) ? queryTaskId : '',
  )
  const [duration, setDuration] = useState(initialMinutes)
  const [phase, setPhase] = useState<Phase>(autoStart ? 'running' : 'setup')
  const [sessionSeconds, setSessionSeconds] = useState(initialMinutes * 60)
  const [remaining, setRemaining] = useState(initialMinutes * 60)
  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [durationOpen, setDurationOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [result, setResult] = useState<FocusResult | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [ambient, setAmbient] = useState(true)
  const [saving, setSaving] = useState(false)
  const endAtRef = useRef(autoStart ? Date.now() + initialMinutes * 60 * 1000 : 0)
  const finishedRef = useRef(false)
  const totalRef = useRef(initialMinutes * 60)

  const selectedTask = openTasks.find((task) => task.id === selectedTaskId)
  const reward =
    data.rewards.find((item) => !item.isPremium) ??
    data.rewards[0] ?? {
      id: 'default-reward',
      title: '專注時刻',
      quote: '把時間留給正在發光的事。',
      image: '/reward-1.svg',
      isPremium: false,
    }
  const day = Math.max(1, data.focus.streak)
  const weekIndex = (new Date().getDay() + 6) % 7
  const weekMax = Math.max(...data.focus.weekBars, 60)
  const quote = dailyQuote()

  const elapsedSecondsNow = useCallback(() => {
    if (phase === 'running') {
      return Math.max(0, sessionSeconds - Math.max(0, (endAtRef.current - Date.now()) / 1000))
    }
    if (phase === 'paused') return Math.max(0, sessionSeconds - remaining)
    return Math.max(0, sessionSeconds - remaining)
  }, [phase, remaining, sessionSeconds])

  const finishSession = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    setConfirmOpen(false)
    const elapsed = phase === 'running'
      ? Math.max(0, totalRef.current - Math.max(0, (endAtRef.current - Date.now()) / 1000))
      : Math.max(0, sessionSeconds - remaining)
    const minutes = Math.floor(elapsed / 60)
    const valid = minutes >= 10
    const { goalReached } = recordFocus({ minutes, taskId: selectedTaskId || undefined })
    const totalAfter = data.focus.todayMinutes + (valid ? minutes : 0)
    const certificateEligible = valid && totalAfter >= data.focus.dailyGoal
    const nextDay = Math.max(day, data.focus.streak + (goalReached ? 1 : 0))
    setResult({
      type: !valid ? 'invalid' : certificateEligible ? 'certificate' : 'summary',
      minutes,
      goalReached,
      totalAfter,
      day: nextDay,
      taskTitle: selectedTask?.title ?? '自由專注',
      elapsedSeconds: Math.round(elapsed),
    })
    setPhase('result')
    setRemaining(Math.max(0, sessionSeconds - elapsed))
  }, [data.focus.dailyGoal, data.focus.streak, data.focus.todayMinutes, day, phase, recordFocus, remaining, selectedTask, selectedTaskId, sessionSeconds])

  useEffect(() => {
    if (phase !== 'running') return
    const tick = () => {
      const next = Math.max(0, (endAtRef.current - Date.now()) / 1000)
      setRemaining(next)
      if (next <= 0) finishSession()
    }
    tick()
    const timer = window.setInterval(tick, 250)
    return () => window.clearInterval(timer)
  }, [phase, finishSession])

  useEffect(() => {
    if (phase === 'setup') {
      document.title = '專注 · ORDUE'
      return
    }
    if (phase === 'result') {
      document.title = '專注結算 · ORDUE'
      return
    }
    document.title = `${clock(remaining)} · ORDUE Focus`
    return () => {
      document.title = 'ORDUE'
    }
  }, [phase, remaining])

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (phase === 'running' && event.code === 'Space' && !confirmOpen) {
        event.preventDefault()
        const next = Math.max(0, (endAtRef.current - Date.now()) / 1000)
        setRemaining(next)
        setPhase('paused')
      } else if (phase === 'paused' && event.code === 'Space' && !confirmOpen) {
        event.preventDefault()
        endAtRef.current = Date.now() + remaining * 1000
        setPhase('running')
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [phase, remaining, confirmOpen])

  useEffect(() => {
    return () => {
      document.title = 'ORDUE'
    }
  }, [])

  const startSession = () => {
    const seconds = duration * 60
    totalRef.current = seconds
    sessionSecondsRef.current = seconds
    setSessionSeconds(seconds)
    setRemaining(seconds)
    endAtRef.current = Date.now() + seconds * 1000
    finishedRef.current = false
    setTaskModalOpen(false)
    setDurationOpen(false)
    setPhase('running')
  }

  const sessionSecondsRef = useRef(sessionSeconds)
  useEffect(() => {
    sessionSecondsRef.current = sessionSeconds
  }, [sessionSeconds])

  const togglePause = () => {
    if (phase === 'running') {
      const next = Math.max(0, (endAtRef.current - Date.now()) / 1000)
      setRemaining(next)
      setPhase('paused')
    } else if (phase === 'paused') {
      endAtRef.current = Date.now() + remaining * 1000
      setPhase('running')
    }
  }

  const handleBack = () => {
    if (phase === 'running' || phase === 'paused') {
      setConfirmOpen(true)
      return
    }
    navigate('/')
  }

  const resetForAnother = () => {
    setPhase('setup')
    setResult(null)
    finishedRef.current = false
    setRemaining(duration * 60)
    setConfirmOpen(false)
  }

  const changeDuration = (value: number) => {
    setDuration(value)
    setRemaining(value * 60)
    setSessionSeconds(value * 60)
    setDurationOpen(false)
  }

  const totalSeconds = sessionSeconds || duration * 60
  const progressValue = phase === 'running' || phase === 'paused' ? remaining : totalSeconds
  const elapsedMinutesNow = Math.floor(elapsedSecondsNow() / 60)

  return (
    <div className={`focus-page phase-${phase} ${result?.type === 'certificate' ? 'is-certificate' : ''}`}>
      <div className="focus-backdrop" aria-hidden="true">
        <span className="focus-backdrop-ring one" />
        <span className="focus-backdrop-ring two" />
        <span className="focus-backdrop-grain" />
      </div>

      <header className={`focus-header ${result?.type === 'certificate' ? 'on-dark' : ''}`}>
        <button type="button" className="focus-back" onClick={handleBack}>
          <Icon name="arrow-left" size={17} />
          <span>{phase === 'running' || phase === 'paused' ? '結束專注' : '返回工作台'}</span>
        </button>
        <div className="focus-brand">
          <OrdueMark size={21} color="currentColor" />
          <span>ORDUE</span>
          <i />
          <em>FOCUS</em>
        </div>
        <div className="focus-header-actions">
          {phase === 'setup' && (
            <button type="button" className="focus-quiet-btn" onClick={() => setPreviewOpen(true)}>
              <Icon name="award" size={15} />
              <span>憑證預覽</span>
            </button>
          )}
          {(phase === 'running' || phase === 'paused') && (
            <span className="quiet-status"><span className="quiet-dot" /> 請勿打擾</span>
          )}
          {phase === 'result' && result?.type !== 'certificate' && (
            <span className="quiet-status"><span className="quiet-dot" /> 已同步</span>
          )}
        </div>
      </header>

      {phase === 'setup' && (
        <div className="focus-setup">
          <section className="focus-setup-main">
            <div className="focus-kicker">
              <span className="eyebrow">
                DEEP WORK · SESSION {String(data.focus.sessions.length + 1).padStart(3, '0')}
              </span>
              <span className="focus-kicker-line" />
            </div>
            <h1 className="focus-headline">
              留一段時間，<br />
              只給眼前<span>這一件事</span>。
            </h1>

            <button type="button" className="focus-task-picker" onClick={() => setTaskModalOpen(true)}>
              <span className="focus-task-icon"><Icon name="target" size={18} /></span>
              <span className="focus-task-copy">
                <small>本次專注任務</small>
                <strong>{selectedTask?.title ?? '自由專注 · 不綁定任務'}</strong>
              </span>
              <span className="focus-task-change">更換 <Icon name="chevron-down" size={13} /></span>
            </button>

            <div className="focus-timer-wrap">
              <button
                type="button"
                className="focus-timer-button"
                onClick={() => setDurationOpen((open) => !open)}
                aria-label="調整專注時長"
              >
                <ProgressRing
                  value={progressValue}
                  max={totalSeconds}
                  size={318}
                  stroke={2}
                  track="rgba(26,26,26,.10)"
                >
                  <span className="focus-timer-digits">{clock(remaining)}</span>
                  <span className="focus-timer-caption">
                    {duration} 分鐘 · {durationOpen ? '選擇時長' : '點擊調整'}
                  </span>
                </ProgressRing>
              </button>
              <span className="focus-orbit-dot dot-a" />
              <span className="focus-orbit-dot dot-b" />
              <span className="focus-orbit-note">FOCUS<br />DEEPLY</span>
            </div>

            {durationOpen && (
              <div className="duration-panel">
                <span className="eyebrow">SESSION LENGTH</span>
                <div className="duration-options">
                  {DURATIONS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      className={duration === value ? 'is-active' : ''}
                      onClick={() => changeDuration(value)}
                    >
                      <strong>{value}</strong>
                      <small>MIN</small>
                    </button>
                  ))}
                </div>
                <p>點選時長後，按下開始專注。10 分鐘以上才計入達標。</p>
              </div>
            )}

            <div className="focus-start-row">
              <button type="button" className="focus-start-btn" onClick={startSession}>
                <span className="focus-start-icon"><Icon name="play" size={17} /></span>
                開始專注
                <span className="focus-start-meta">{duration}:00</span>
              </button>
              <button
                type="button"
                className={`focus-sound ${ambient ? 'is-on' : ''}`}
                onClick={() => setAmbient((on) => !on)}
                aria-label="切換環境音"
              >
                <Icon name="volume" size={17} />
                <span>{ambient ? '環境音 開' : '環境音 關'}</span>
              </button>
            </div>
            <p className="focus-footnote">
              <Icon name="sparkle" size={13} />
              未滿 10 分鐘的專注不會計入每日目標，但仍會被記錄。
            </p>
          </section>

          <aside className="focus-setup-aside">
            <div className="focus-aside-quote">
              <span className="eyebrow">{quote.english} · A NOTE FOR TODAY</span>
              <p>「{quote.quote}」</p>
              <span className="focus-aside-sign">{data.workspace.name.toUpperCase()}</span>
            </div>
            <div className="focus-aside-progress">
              <div className="focus-aside-progress-head">
                <span className="eyebrow">TODAY'S PROGRESS</span>
                <ProgressRing value={data.focus.todayMinutes} max={data.focus.dailyGoal} size={58} stroke={3}>
                  <span>{Math.round((data.focus.todayMinutes / data.focus.dailyGoal) * 100)}%</span>
                </ProgressRing>
              </div>
              <strong>{data.focus.todayMinutes} <small>/ {data.focus.dailyGoal} min</small></strong>
              <p>再 {Math.max(0, data.focus.dailyGoal - data.focus.todayMinutes)} 分鐘，就完成今天的專注目標。</p>
            </div>

            <div className="focus-mini-dashboard focus-streak-dashboard">
              <div className="focus-mini-dashboard-head">
                <span className="eyebrow">STREAK</span>
                <span className="focus-freeze-pill"><Icon name="sparkle" size={10} /> {data.focus.freezeCards} 張</span>
              </div>
              <div className="focus-streak-value">
                <span className="focus-flame"><Icon name="flame" size={26} /></span>
                <strong>{data.focus.streak}<small> Days</small></strong>
                <p>連續達成每日目標</p>
              </div>
              <div className="week-dots focus-week-dots">
                {WEEK_LABELS.map((label, index) => (
                  <span
                    key={label}
                    className={`week-dot ${(data.focus.weekBars[index] ?? 0) > 0 ? 'is-past' : ''} ${index === weekIndex ? 'is-today' : ''}`}
                  >
                    <i />
                    {label}
                  </span>
                ))}
              </div>
            </div>

            <div className="focus-mini-dashboard focus-week-dashboard">
              <div className="focus-mini-dashboard-head">
                <span className="eyebrow">THIS WEEK</span>
                <strong>{data.focus.weekMinutes}<small> min</small></strong>
              </div>
              <div className="week-chart focus-week-chart">
                {data.focus.weekBars.map((value, index) => (
                  <div key={index} className={`week-bar-col ${index === weekIndex ? 'is-current' : ''}`}>
                    <span className="week-bar-value">{value || ''}</span>
                    <div className="week-bar-track">
                      <span
                        className="week-bar-fill"
                        style={{ height: `${Math.max(value ? 8 : 3, (value / weekMax) * 100)}%` }}
                      />
                    </div>
                    <span className="week-bar-label">{WEEK_LABELS[index]}</span>
                  </div>
                ))}
              </div>
              <div className="week-goal-row">
                <span>週目標 {data.focus.weeklyGoal} min</span>
                <span>{Math.round((data.focus.weekMinutes / Math.max(1, data.focus.weeklyGoal)) * 100)}%</span>
              </div>
            </div>
            {reward && (
              <button type="button" className="focus-aside-reward" onClick={() => setPreviewOpen(true)}>
                <img src={assetUrl(reward.image)} alt="" />
                <span className="focus-aside-reward-copy">
                  <small>達標後解鎖</small>
                  <strong>{reward.title}</strong>
                </span>
                <Icon name="arrow-up-right" size={15} />
              </button>
            )}
          </aside>
        </div>
      )}

      {(phase === 'running' || phase === 'paused') && (
        <div className="focus-running">
          <div className="focus-running-head">
            <span className="eyebrow">{phase === 'paused' ? 'PAUSED · TAKE A BREATH' : 'IN FOCUS · DO NOT DISTURB'}</span>
            <h1>{selectedTask?.title ?? '自由專注'}</h1>
            {selectedTask && (
              <span className="focus-running-list"><span className="list-dot" />{selectedTask.list}</span>
            )}
          </div>

          <div className={`focus-running-timer ${phase === 'paused' ? 'is-paused' : ''}`}>
            <ProgressRing
              value={progressValue}
              max={totalSeconds}
              size={390}
              stroke={2.5}
              track="rgba(26,26,26,.08)"
            >
              <span className="focus-running-digits">{clock(remaining)}</span>
              <span className="focus-running-caption">
                {phase === 'paused' ? '已暫停 · 按空白鍵繼續' : `已專注 ${elapsedMinutesNow} 分鐘 / ${duration} 分鐘`}
              </span>
            </ProgressRing>
            <span className="running-orbit-label">ORDUE / DEEP WORK</span>
          </div>

          <div className="focus-controls">
            <button type="button" className="focus-control-btn secondary" onClick={togglePause}>
              <Icon name={phase === 'paused' ? 'play' : 'pause'} size={17} />
              {phase === 'paused' ? '繼續' : '暫停'}
            </button>
            <button type="button" className="focus-control-btn end" onClick={() => setConfirmOpen(true)}>
              <Icon name="stop" size={15} />
              結束
            </button>
          </div>
          <p className="focus-running-note">
            {phase === 'paused'
              ? '休息一下也沒關係，準備好再繼續。'
              : '把通知留到之後，現在只需要和這件事待在一起。'}
          </p>
        </div>
      )}

      {phase === 'result' && result && result.type !== 'certificate' && (
        <div className="focus-result">
          {result.type === 'invalid' ? (
            <div className="result-card invalid-result">
              <span className="result-icon"><Icon name="timer" size={24} /></span>
              <span className="eyebrow">SESSION ENDED</span>
              <h1>這次不列入達標，<br />但專注仍然被記錄了。</h1>
              <div className="result-number">
                {result.minutes}<span>min</span>
              </div>
              <p>
                未達 10 分鐘的有效門檻。今天的目標還差{' '}
                {Math.max(0, data.focus.dailyGoal - result.totalAfter)} 分鐘，下次再留一段完整時間就好。
              </p>
              <div className="result-meta-grid">
                <span><small>有效專注</small><strong>0 min</strong></span>
                <span><small>今日累計</small><strong>{result.totalAfter} min</strong></span>
                <span><small>連續天數</small><strong>{result.day} 天</strong></span>
              </div>
              <div className="result-actions">
                <button type="button" className="btn btn-ghost" onClick={() => navigate('/')}>返回工作台</button>
                <button type="button" className="btn btn-primary" onClick={resetForAnother}>
                  再試一次 <Icon name="arrow-right" size={15} />
                </button>
              </div>
            </div>
          ) : (
            <div className="result-card summary-result">
              <span className="result-icon success"><Icon name="check" size={24} /></span>
              <span className="eyebrow">FOCUS RECORDED</span>
              <h1>已記錄 {result.minutes} 分鐘<br />有效專注。</h1>
              <p>
                「{result.taskTitle}」又往前走了一點。
                {result.totalAfter >= data.focus.dailyGoal
                  ? ' 今天已完成專注目標，這份節奏值得被好好記住。'
                  : ` 距離今日目標還差 ${Math.max(0, data.focus.dailyGoal - result.totalAfter)} 分鐘。`}
              </p>
              <div className="result-progress">
                <div className="result-progress-head">
                  <span>今日專注進度</span>
                  <strong>{result.totalAfter} / {data.focus.dailyGoal} min</strong>
                </div>
                <div className="thin-progress large">
                  <span style={{ width: `${Math.min(100, (result.totalAfter / data.focus.dailyGoal) * 100)}%` }} />
                </div>
              </div>
              <div className="result-meta-grid">
                <span><small>本次專注</small><strong>{result.minutes} min</strong></span>
                <span><small>今日累計</small><strong>{result.totalAfter} min</strong></span>
                <span><small>連續天數</small><strong>{result.day} 天</strong></span>
              </div>
              <div className="result-actions">
                <button type="button" className="btn btn-ghost" onClick={() => navigate('/')}>返回工作台</button>
                <button type="button" className="btn btn-primary" onClick={resetForAnother}>
                  再專注一次 <Icon name="arrow-right" size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {phase === 'result' && result?.type === 'certificate' && (
        <CertificateStage
          reward={reward}
          quote={reward?.quote ?? '把時間留給正在發光的事。'}
          day={result.day}
          totalMinutes={result.totalAfter}
          date={new Date()}
          saving={saving}
          onSave={() => saveCertificate({
            rewardImage: reward?.image,
            quote: reward?.quote ?? '把時間留給正在發光的事。',
            day: result.day,
            totalMinutes: result.totalAfter,
            setSaving,
            onDone: () => showToast('憑證圖已儲存', 'success'),
          })}
          onClose={() => navigate('/')}
          label="收下並繼續"
        />
      )}

      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        eyebrow="CHOOSE A TASK"
        title="這次，要專注在哪件事上？"
        width={560}
      >
        <div className="focus-task-options">
          <button
            type="button"
            className={`focus-task-option ${!selectedTaskId ? 'is-selected' : ''}`}
            onClick={() => { setSelectedTaskId(''); setTaskModalOpen(false) }}
          >
            <span className="focus-task-option-icon"><Icon name="timer" size={17} /></span>
            <span><strong>自由專注</strong><small>不綁定任務，單純留一段時間給自己</small></span>
            {!selectedTaskId && <Icon name="check" size={16} />}
          </button>
          {openTasks.map((task) => {
            const color = categoryPalette(task.list, data.categoryColors)
            return (
              <button
                key={task.id}
                type="button"
                className={`focus-task-option ${selectedTaskId === task.id ? 'is-selected' : ''}`}
                onClick={() => { setSelectedTaskId(task.id); setTaskModalOpen(false) }}
              >
                <span className="focus-task-option-icon" style={{ background: color.soft, color: color.color }}><Icon name="tasks" size={17} /></span>
                <span>
                  <strong>{task.title}</strong>
                  <small>{task.list} · 截止 {formatDeadline(task.due, task.dueTime)}</small>
                </span>
                {selectedTaskId === task.id && <Icon name="check" size={16} />}
              </button>
            )
          })}
        </div>
      </Modal>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        className="end-confirm-modal"
        width={460}
      >
        <div className="end-confirm">
          <span className="end-confirm-icon"><Icon name="stop" size={19} /></span>
          <span className="eyebrow">END SESSION</span>
          <h2>要結束這次專注嗎？</h2>
          <p>
            {elapsedMinutesNow < 10
              ? `目前只專注了 ${elapsedMinutesNow} 分鐘。未滿 10 分鐘不計入達標進度，但仍會保留這次紀錄。`
              : `目前專注了 ${elapsedMinutesNow} 分鐘，已達到有效門檻，結束後會立即記錄。`}
          </p>
          <div className="end-confirm-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmOpen(false)}>繼續專注</button>
            <button type="button" className="btn btn-danger" onClick={finishSession}>結束並結算</button>
          </div>
        </div>
      </Modal>

      {previewOpen && reward && (
        <div className="certificate-overlay">
          <button type="button" className="certificate-overlay-close icon-btn" onClick={() => setPreviewOpen(false)} aria-label="關閉預覽">
            <Icon name="x" size={20} />
          </button>
          <CertificateCard
            reward={reward}
            quote={reward.quote}
            day={Math.max(1, data.focus.streak + 1)}
            totalMinutes={data.focus.dailyGoal}
            date={new Date()}
            preview
          />
          <p className="certificate-preview-note">憑證預覽 · 完成今日專注目標後即可收藏</p>
        </div>
      )}
    </div>
  )
}

function CertificateStage({
  reward,
  quote,
  day,
  totalMinutes,
  date,
  saving,
  onSave,
  onClose,
  label,
}: {
  reward?: { image: string; title: string } | undefined
  quote: string
  day: number
  totalMinutes: number
  date: Date
  saving: boolean
  onSave: () => void
  onClose: () => void
  label: string
}) {
  return (
    <div className="certificate-stage">
      <div className="certificate-stage-head">
        <span className="eyebrow">A MOMENT WORTH KEEPING</span>
        <h1>今天的專注，<br />值得被收藏。</h1>
      </div>
      <CertificateCard
        reward={reward ?? { image: '/reward-1.svg', title: '專注時刻' }}
        quote={quote}
        day={day}
        totalMinutes={totalMinutes}
        date={date}
      />
      <div className="certificate-actions">
        <button type="button" className="btn btn-outline-light" onClick={onSave} disabled={saving}>
          <Icon name="download" size={15} />
          {saving ? '正在儲存…' : '儲存憑證圖'}
        </button>
        <button type="button" className="btn btn-light" onClick={onClose}>
          {label}
          <Icon name="arrow-right" size={15} />
        </button>
      </div>
      <p className="certificate-stage-foot">ORDUE FOCUS · {formatDuration(totalMinutes)} · {date.getFullYear()}.{String(date.getMonth() + 1).padStart(2, '0')}.{String(date.getDate()).padStart(2, '0')}</p>
    </div>
  )
}

function CertificateCard({
  reward,
  quote,
  day,
  totalMinutes,
  date,
  preview = false,
}: {
  reward: { image: string; title: string }
  quote: string
  day: number
  totalMinutes: number
  date: Date
  preview?: boolean
}) {
  return (
    <article className={`certificate-card ${preview ? 'is-preview' : ''}`}>
      <div className="certificate-topline">
        <span>ORDUE FOCUS</span>
        <span className="certificate-line" />
        <span>DAY {String(day).padStart(2, '0')}</span>
      </div>
      <div className="certificate-photo-wrap">
        <img src={assetUrl(reward.image)} alt={`獎勵圖像：${reward.title}`} className="certificate-photo" />
        <span className="certificate-photo-index">ORDUE ARCHIVE</span>
        <span className="certificate-photo-caption">{reward.title}</span>
      </div>
      <div className="certificate-body">
        <div className="certificate-stamp">
          <OrdueMark size={23} color="var(--accent)" />
          <span>FOCUS<br />ARCHIVE</span>
        </div>
        <div className="certificate-copy">
          <p>{quote}</p>
          <span>{date.getFullYear()}.{String(date.getMonth() + 1).padStart(2, '0')}.{String(date.getDate()).padStart(2, '0')} · 今天</span>
        </div>
      </div>
      <div className="certificate-footer">
        <span>今日總專注</span>
        <strong>{totalMinutes} <small>MIN</small></strong>
        <span className="certificate-footer-note">ONE THING AT A TIME.</span>
      </div>
    </article>
  )
}

async function saveCertificate({
  rewardImage,
  quote,
  day,
  totalMinutes,
  setSaving,
  onDone,
}: {
  rewardImage?: string
  quote: string
  day: number
  totalMinutes: number
  setSaving: (saving: boolean) => void
  onDone: () => void
}) {
  setSaving(true)
  try {
    await document.fonts.ready
    const canvas = document.createElement('canvas')
    const W = 1080
    const H = 1350
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#F7F4EF'
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = '#E6E0D8'
    ctx.lineWidth = 2
    ctx.strokeRect(40, 40, W - 80, H - 80)

    ctx.fillStyle = '#C45C26'
    ctx.font = '600 22px "Noto Sans TC", "Microsoft JhengHei", sans-serif'
    ctx.letterSpacing = '4px'
    ctx.fillText('ORDUE FOCUS', 90, 120)
    ctx.fillStyle = '#6E6256'
    ctx.textAlign = 'right'
    ctx.fillText(`DAY ${String(day).padStart(2, '0')}`, W - 90, 120)
    ctx.textAlign = 'left'

    // image panel
    const x = 90
    const y = 165
    const w = W - 180
    const h = 720
    if (rewardImage) {
      try {
        const img = await loadImage(rewardImage)
        drawCover(ctx, img, x, y, w, h)
      } catch {
        ctx.fillStyle = '#DDB897'
        ctx.fillRect(x, y, w, h)
      }
    }
    ctx.fillStyle = 'rgba(26,20,16,.55)'
    ctx.fillRect(x + 24, y + h - 56, 214, 32)
    ctx.fillStyle = '#FFFCF8'
    ctx.font = '500 16px "Noto Sans TC", sans-serif'
    ctx.fillText('ORDUE FOCUS · ARCHIVE', x + 40, y + h - 34)

    ctx.fillStyle = '#1A1A1A'
    ctx.font = '500 42px "Noto Serif TC", "PMingLiU", serif'
    const lines = wrapText(ctx, quote, 760)
    lines.slice(0, 2).forEach((line, index) => {
      ctx.fillText(line, 90, 995 + index * 62)
    })

    ctx.fillStyle = '#6E6256'
    ctx.font = '400 20px "Noto Sans TC", sans-serif'
    const now = new Date()
    ctx.fillText(`${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}  ·  今天`, 90, 1175)

    ctx.strokeStyle = '#E6E0D8'
    ctx.beginPath()
    ctx.moveTo(90, 1210)
    ctx.lineTo(W - 90, 1210)
    ctx.stroke()

    ctx.fillStyle = '#6E6256'
    ctx.font = '500 19px "Noto Sans TC", sans-serif'
    ctx.fillText('今日總專注', 90, 1260)
    ctx.fillStyle = '#C45C26'
    ctx.font = '500 34px "Noto Serif TC", Georgia, serif'
    ctx.textAlign = 'right'
    ctx.fillText(`${totalMinutes} MIN`, W - 90, 1265)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#9B8E80'
    ctx.font = '400 14px "Noto Sans TC", sans-serif'
    ctx.fillText('ONE THING AT A TIME.', 90, 1300)

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `ordue-focus-day-${day}.png`
    link.click()
    URL.revokeObjectURL(url)
    onDone()
  } finally {
    setSaving(false)
  }
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const scale = Math.max(w / img.width, h / img.height)
  const sw = w / scale
  const sh = h / scale
  const sx = (img.width - sw) / 2
  const sy = (img.height - sh) / 2
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const rows: string[] = []
  let current = ''
  for (const char of text) {
    const next = current + char
    if (ctx.measureText(next).width > maxWidth && current) {
      rows.push(current)
      current = char
    } else {
      current = next
    }
  }
  if (current) rows.push(current)
  return rows
}
