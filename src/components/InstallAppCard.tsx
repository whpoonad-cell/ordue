import { useEffect, useState } from 'react'
import { Icon } from './Icons'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const isStandalone = () => {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  )
}

export function InstallAppCard() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(isStandalone)
  const [installing, setInstalling] = useState(false)

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setPromptEvent(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = async () => {
    if (!promptEvent) return
    setInstalling(true)
    try {
      await promptEvent.prompt()
      const choice = await promptEvent.userChoice
      if (choice.outcome === 'accepted') setInstalled(true)
      setPromptEvent(null)
    } finally {
      setInstalling(false)
    }
  }

  return (
    <section className="settings-block install-app-card">
      <div className="install-app-copy">
        <span className="install-app-icon"><Icon name="download" size={18} /></span>
        <div>
          <h3>{installed ? 'ORDUE 已安裝' : '安裝到手機主畫面'}</h3>
          <p>
            {installed
              ? '你正在使用已安裝的 ORDUE。'
              : '像 App 一樣全螢幕開啟，不用每次輸入網址。'}
          </p>
        </div>
      </div>
      {installed ? (
        <span className="install-app-status"><Icon name="check" size={13} /> 已安裝</span>
      ) : promptEvent ? (
        <button type="button" className="btn btn-primary btn-sm" onClick={install} disabled={installing}>
          <Icon name="download" size={14} />
          {installing ? '安裝中…' : '安裝 ORDUE'}
        </button>
      ) : (
        <span className="install-app-hint">Chrome 選單 →「安裝應用程式」或「加到主畫面」</span>
      )}
    </section>
  )
}
