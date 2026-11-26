import { useEffect, useState } from 'react'
import { Icon, OrdueMark } from './Icons'
import { Toggle } from './ui'
import { useApp } from '../store/AppStore'

const stepLabels = ['歡迎', '帳號', '專注目標', '第一件事']
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function Onboarding({
  initialName = '',
  initialEmail = '',
}: {
  initialName?: string
  initialEmail?: string
}) {
  const { completeOnboarding } = useApp()
  const [step, setStep] = useState(0)
  const [displayName, setDisplayName] = useState(initialName)
  const [email, setEmail] = useState(initialEmail)
  const [workspaceName, setWorkspaceName] = useState('我的工作區')
  const [dailyGoal, setDailyGoal] = useState(60)
  const [morningDigest, setMorningDigest] = useState(true)
  const [firstTask, setFirstTask] = useState('')

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  const emailValid = emailPattern.test(email.trim())
  const canContinue =
    step === 1
      ? Boolean(displayName.trim() && workspaceName.trim() && emailValid)
      : true

  const finish = () => {
    if (!canContinue) return
    completeOnboarding({
      displayName,
      email,
      workspaceName,
      dailyGoal,
      morningDigest,
      firstTask: firstTask.trim() || undefined,
    })
  }

  const next = () => {
    if (!canContinue) return
    if (step < 3) setStep((current) => current + 1)
    else finish()
  }

  return (
    <div className="onboarding">
      <div className="onboarding-backdrop" aria-hidden="true">
        <span className="onboarding-orbit one" />
        <span className="onboarding-orbit two" />
        <span className="onboarding-sun" />
      </div>

      <header className="onboarding-header">
        <div className="onboarding-brand">
          <OrdueMark size={27} color="var(--accent)" />
          <span>ORDUE</span>
          <i />
          <em>設定工作區</em>
        </div>
        <span className="onboarding-step-count">STEP {step + 1} / 4</span>
      </header>

      <div className="onboarding-progress" aria-label={`引導進度：第 ${step + 1} 步，共 4 步`}>
        {stepLabels.map((label, index) => (
          <button
            key={label}
            type="button"
            className={`onboarding-progress-step ${index === step ? 'is-active' : ''} ${index < step ? 'is-done' : ''}`}
            onClick={() => index < step && setStep(index)}
            disabled={index > step}
          >
            <span className="onboarding-progress-number">
              {index < step ? <Icon name="check" size={10} /> : String(index + 1).padStart(2, '0')}
            </span>
            <span className="onboarding-progress-label">{label}</span>
          </button>
        ))}
      </div>

      <main className="onboarding-main">
        <div className="onboarding-content" key={step}>
          {step === 0 && (
            <section className="onboarding-welcome">
              <span className="eyebrow">A QUIETER WAY TO GET THINGS DONE</span>
              <h1>把今天，<br />過成你想要的<span>樣子</span>。</h1>
              <p className="onboarding-lead">
                ORDUE 不是另一個待辦清單。它幫你把注意力留給真正重要的一件事，
                然後在完成的時候，給你一個值得收藏的回饋。
              </p>
              <div className="onboarding-loop">
                <div className="loop-step">
                  <span className="loop-index">01</span>
                  <span className="loop-icon"><Icon name="tasks" size={19} /></span>
                  <strong>記下來</strong>
                  <p>把腦中的事放下來，只留下今天真正要做的。</p>
                </div>
                <span className="loop-arrow"><Icon name="arrow-right" size={16} /></span>
                <div className="loop-step">
                  <span className="loop-index">02</span>
                  <span className="loop-icon accent"><Icon name="timer" size={19} /></span>
                  <strong>專注一件事</strong>
                  <p>一段時間，不切換、不催促，只和眼前的事待在一起。</p>
                </div>
                <span className="loop-arrow"><Icon name="arrow-right" size={16} /></span>
                <div className="loop-step">
                  <span className="loop-index">03</span>
                  <span className="loop-icon"><Icon name="award" size={19} /></span>
                  <strong>留下紀錄</strong>
                  <p>達標時收下一張憑證，讓努力有被看見的形狀。</p>
                </div>
              </div>
            </section>
          )}

          {step === 1 && (
            <section className="onboarding-form-step">
              <span className="eyebrow">01 / CREATE YOUR WORKSPACE</span>
              <h1>先認識一下你。</h1>
              <p className="onboarding-lead">
                這些資料會成為你的工作區樣貌，之後都能在設定中修改。
              </p>
              <div className="onboarding-form-card">
                <label className="field">
                  <span className="field-label">你的名字</span>
                  <input
                    autoFocus
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    placeholder="你的名字"
                    maxLength={30}
                  />
                </label>
                <div className="onboarding-email-chip">
                  <Icon name="mail" size={15} />
                  <span>{email}</span>
                  <small>登入 Email</small>
                </div>
                <label className="field">
                  <span className="field-label">工作區名稱</span>
                  <input
                    value={workspaceName}
                    onChange={(event) => setWorkspaceName(event.target.value)}
                    placeholder="工作區名稱"
                    maxLength={40}
                  />
                </label>
              </div>
              <div className="onboarding-greeting-preview">
                <span className="eyebrow">A SMALL PREVIEW</span>
                <p>
                  早安，<strong>{displayName.trim() || '你'}</strong>。
                  <br />
                  今天想先把哪一件事做好？
                </p>
                <span className="onboarding-preview-tag">{workspaceName.trim() || '我的工作區'} · 你的工作空間</span>
              </div>
            </section>
          )}

          {step === 2 && (
            <section className="onboarding-goal-step">
              <span className="eyebrow">02 / FOCUS GOAL</span>
              <h1>一天留多少時間，<br />給真正重要的事？</h1>
              <p className="onboarding-lead">不用追求滿分。先選一個你願意每天維持的節奏。</p>
              <div className="goal-choice-card">
                <div className="goal-choice-head">
                  <span className="eyebrow">DAILY FOCUS TARGET</span>
                  <span className="goal-choice-note">每段專注需滿 10 分鐘</span>
                </div>
                <div className="goal-choice-options">
                  {[25, 60, 90, 120].map((value) => (
                    <button
                      key={value}
                      type="button"
                      className={dailyGoal === value ? 'is-selected' : ''}
                      onClick={() => setDailyGoal(value)}
                    >
                      <strong>{value}</strong>
                      <span>分鐘 / 天</span>
                      {dailyGoal === value && <Icon name="check" size={14} />}
                    </button>
                  ))}
                </div>
                <div className="goal-choice-foot">
                  <span>換算成每週目標</span>
                  <strong>{dailyGoal * 5} 分鐘</strong>
                </div>
              </div>
              <div className="onboarding-digest">
                <div>
                  <strong>每天早上 09:00 收到今日摘要</strong>
                  <p>站內提醒；啟用瀏覽器通知後，也會同步顯示在裝置上。</p>
                </div>
                <Toggle checked={morningDigest} onChange={setMorningDigest} label="每日摘要" />
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="onboarding-first-task">
              <span className="eyebrow">03 / ONE THING FIRST</span>
              <h1>最後，把第一件事放進來。</h1>
              <p className="onboarding-lead">
                不用列完整清單。只要寫下一件今天最值得完成的事，我們就從這裡開始。
              </p>
              <div className="first-task-input-wrap">
                <span className="first-task-plus"><Icon name="plus" size={18} /></span>
                <input
                  autoFocus
                  value={firstTask}
                  onChange={(event) => setFirstTask(event.target.value)}
                  onKeyDown={(event) => event.key === 'Enter' && finish()}
                  placeholder="今天最重要的一件事"
                  aria-label="第一件事"
                />
                <span className="first-task-hint">選填</span>
              </div>
              <div className="onboarding-summary">
                <div><span className="eyebrow">YOUR STARTING POINT</span><strong>{workspaceName.trim() || '我的工作區'}</strong></div>
                <div><span>姓名</span><strong>{displayName || '待填寫'}</strong></div>
                <div><span>Email</span><strong>{email || '待填寫'}</strong></div>
                <div><span>每日目標</span><strong>{dailyGoal} min</strong></div>
                <div><span>第一件事</span><strong>{firstTask.trim() || '稍後再決定'}</strong></div>
              </div>
            </section>
          )}
        </div>
      </main>

      <footer className="onboarding-footer">
        <div className="onboarding-footer-left">
          {step > 0 ? (
            <button type="button" className="btn btn-ghost" onClick={() => setStep((current) => current - 1)}>
              <Icon name="arrow-left" size={14} /> 上一步
            </button>
          ) : (
            <span className="onboarding-time"><Icon name="clock" size={13} /> 約 1 分鐘完成</span>
          )}
        </div>
        <div className="onboarding-footer-right">
          <button type="button" className="btn btn-primary onboarding-next" onClick={next} disabled={!canContinue}>
            {step === 3 ? '建立工作區並開始' : step === 0 ? '開始設定' : '繼續'}
            <Icon name={step === 3 ? 'check' : 'arrow-right'} size={15} />
          </button>
        </div>
      </footer>
    </div>
  )
}
