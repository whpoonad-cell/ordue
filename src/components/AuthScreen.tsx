import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { Icon, OrdueMark } from './Icons'
import { dailyQuote } from '../lib/dailyQuotes'
import { cloudErrorMessage, cloudSignIn, cloudSignUp } from '../services/cloud'
import {
  getAccount,
  loginAccount,
  registerAccount,
  type LocalAccount,
} from '../services/localAuth'

type Mode = 'login' | 'register'

export function AuthScreen({
  onAuthenticated,
  onCloudAuthenticated,
  cloud = false,
  suggestedName = '',
  suggestedEmail = '',
}: {
  onAuthenticated?: (account: LocalAccount) => void
  onCloudAuthenticated?: (user: User) => void
  cloud?: boolean
  suggestedName?: string
  suggestedEmail?: string
}) {
  const existing = cloud ? null : getAccount()
  const [mode, setMode] = useState<Mode>('register')
  const [name, setName] = useState(suggestedName)
  const [email, setEmail] = useState(existing?.email ?? suggestedEmail)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const quote = dailyQuote()

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  const submit = async () => {
    setError('')
    if (!email.trim() || !password) {
      setError('請填寫 Email 與密碼。')
      return
    }
    if (mode === 'register') {
      if (!name.trim()) {
        setError('請填寫你的名字。')
        return
      }
      if (password.length < 6) {
        setError('密碼至少需要 6 個字元。')
        return
      }
      if (password !== confirm) {
        setError('兩次輸入的密碼不一致。')
        return
      }
    }
    setBusy(true)
    try {
      if (cloud) {
        const user =
          mode === 'register'
            ? await cloudSignUp(name, email, password)
            : await cloudSignIn(email, password)
        onCloudAuthenticated?.(user)
        return
      }
      const account =
        mode === 'register'
          ? await registerAccount({ name, email, password })
          : await loginAccount({ email, password })
      onAuthenticated?.(account)
    } catch (reason) {
      setError(cloud ? cloudErrorMessage(reason) : reason instanceof Error ? reason.message : '無法完成登入，請再試一次。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-screen">
      <section className="auth-visual">
        <div className="auth-visual-top">
          <OrdueMark size={28} color="#fffaf3" />
          <span>ORDUE</span>
        </div>
        <div className="auth-visual-copy">
          <span className="eyebrow">{quote.english}</span>
          <h1>{quote.quote}</h1>
          <p>{quote.note}</p>
        </div>
        <div className="auth-visual-foot">
          <span>把時間留給重要的事。</span>
          <span className="auth-visual-mark">O</span>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-panel-inner">
          <div className="auth-brand">
            <OrdueMark size={24} color="var(--accent)" />
            <span>ORDUE</span>
            {cloud && <em className="auth-cloud-badge"><Icon name="sync" size={11} /> 跨裝置同步</em>}
          </div>
          <div className="auth-tabs">
            <button type="button" className={mode === 'login' ? 'is-active' : ''} onClick={() => { setMode('login'); setError('') }}>登入</button>
            <button type="button" className={mode === 'register' ? 'is-active' : ''} onClick={() => { setMode('register'); setError('') }}>建立帳號</button>
          </div>
          <span className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'CREATE YOUR ACCOUNT'}</span>
          <h2>{mode === 'login' ? '歡迎回來。' : '開始你的專注節奏。'}</h2>
          <p className="auth-lead">
            {cloud
              ? mode === 'login'
                ? '登入後會自動載入你在其他裝置的工作區。'
                : '建立帳號後，任務、活動與專注紀錄會同步到其他裝置。'
              : mode === 'login'
                ? '登入後繼續今天的工作。'
                : '第一次使用需要建立帳號，之後回到這裡就能繼續。'}
          </p>

          <div className="auth-form">
            {mode === 'register' && (
              <label className="field">
                <span className="field-label">名字</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="你的名字"
                  autoComplete="name"
                />
              </label>
            )}
            <label className="field">
              <span className="field-label">Email</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Email"
                autoComplete="email"
              />
            </label>
            <label className="field">
              <span className="field-label">密碼</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={mode === 'register' ? '至少 6 個字元' : '密碼'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                onKeyDown={(event) => event.key === 'Enter' && submit()}
              />
            </label>
            {mode === 'register' && (
              <label className="field">
                <span className="field-label">確認密碼</span>
                <input
                  type="password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  placeholder="再輸入一次密碼"
                  autoComplete="new-password"
                  onKeyDown={(event) => event.key === 'Enter' && submit()}
                />
              </label>
            )}
            {error && <div className="auth-error"><Icon name="lock" size={13} />{error}</div>}
            <button type="button" className="btn btn-primary auth-submit" onClick={submit} disabled={busy}>
              {busy ? '請稍候…' : mode === 'login' ? '登入' : '建立帳號'}
              <Icon name={busy ? 'sync' : 'arrow-right'} size={15} />
            </button>
          </div>
          <p className="auth-note">
            {mode === 'login' ? '還沒有帳號？' : '已經有帳號？'}
            <button type="button" className="text-btn" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>
              {mode === 'login' ? '建立一個' : '返回登入'}
            </button>
          </p>
        </div>
      </section>
    </div>
  )
}
