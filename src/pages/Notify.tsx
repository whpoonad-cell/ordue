import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EmptyState, PageHeader, Segmented, Toggle } from '../components/ui'
import { Icon } from '../components/Icons'
import { useApp } from '../store/AppStore'
import { relativeTime, deadlineTime } from '../lib/date'
import {
  notificationPermission,
  notificationSupported,
  requestDeviceNotifications,
  showDeviceNotification,
} from '../services/deviceNotifications'
import type { NotificationGroup } from '../store/types'

const groupMeta: Record<NotificationGroup, { label: string; icon: 'clock' | 'users' }> = {
  due: { label: '今日與逾期', icon: 'clock' },
  assigned: { label: '被指派的新任務', icon: 'users' },
}

export function NotifyPage() {
  const {
    data,
    todayKey,
    currentUser,
    markAllNotificationsRead,
    markNotificationRead,
    openTask,
    setNotifyPref,
    showToast,
  } = useApp()
  const navigate = useNavigate()
  const [permission, setPermission] = useState(notificationPermission())
  const unread = data.notifications.filter((item) => !item.read).length
  const groups: NotificationGroup[] = ['due', 'assigned']
  const tone = data.notifyPrefs.tone
  const nextDueTask = data.tasks
    .filter((task) => task.status === 'open' && task.due === todayKey)
    .sort((a, b) => deadlineTime(a.dueTime).localeCompare(deadlineTime(b.dueTime)))[0]

  const enableDeviceNotifications = async () => {
    const next = await requestDeviceNotifications()
    setPermission(next)
    if (next === 'granted') {
      await showDeviceNotification('ORDUE 提醒已啟用', '之後任務快到期時，會在這裡通知你。')
      showToast('裝置通知已啟用', 'success')
    } else if (next === 'denied') {
      showToast('瀏覽器已封鎖通知，請在網站設定中重新允許', 'warning')
    }
  }

  const testReminder = async () => {
    if (permission !== 'granted') {
      await enableDeviceNotifications()
      return
    }
    await showDeviceNotification('測試提醒', '這是一則來自 ORDUE 的裝置通知。')
    showToast('已發送測試通知', 'success')
  }

  const toggle = (key: 'morningDigest' | 'dueReminder', value: boolean) => {
    setNotifyPref({ [key]: value })
    showToast(value ? '通知已開啟' : '通知已關閉', 'success')
  }

  return (
    <div className="page notify-page">
      <PageHeader
        eyebrow="GENTLE NUDGES"
        title="提醒"
        subtitle="在重要的事情被錯過之前，輕輕提醒你。不製造焦慮，只留下該看見的事。"
        actions={
          <>
            <button type="button" className="btn btn-ghost" onClick={testReminder}>
              <Icon name="bell" size={15} />
              測試提醒
            </button>
            <button type="button" className="btn btn-primary" onClick={markAllNotificationsRead}>
              <Icon name="check" size={15} />
              全部標為已讀
            </button>
          </>
        }
      />

      <div className="notify-stats">
        <div className="notify-stat-card">
          <div>
            <span className="eyebrow">UNREAD</span>
            <strong>{unread}<small> 則未讀</small></strong>
          </div>
          <span className="notify-stat-icon"><Icon name="bell" size={22} /></span>
        </div>
        <div className="notify-stat-card">
          <div>
            <span className="eyebrow">NEXT DIGEST</span>
            <strong>
              {data.notifyPrefs.morningDigest ? '09:00' : '—'}
              <small> {data.notifyPrefs.morningDigest ? '明日早晨' : '摘要已關閉'}</small>
            </strong>
          </div>
          <span className="notify-stat-icon soft"><Icon name="sun" size={22} /></span>
        </div>
        <div className="notify-stat-card summary-preview-card">
          <span className="eyebrow">DAILY NOTE</span>
          <p>
            {tone === 'warm'
              ? `早安，${currentUser.name}。今天有 ${data.tasks.filter((task) => task.status === 'open' && task.due === todayKey).length} 件事等你，先深呼吸，再開始。`
              : `09:00 摘要：${data.tasks.filter((task) => task.status === 'open').length} 項待辦。`}
          </p>
        </div>
      </div>

      <div className="notify-layout">
        <section className="notify-feed-panel">
          <div className="notify-feed-head">
            <div>
              <span className="eyebrow">INBOX</span>
              <h2>你的提醒</h2>
            </div>
            <span className="muted-label">依時間排序</span>
          </div>
          {data.notifications.length === 0 ? (
            <EmptyState icon="bell" title="目前沒有提醒" body="這是一個安靜的時刻，好好享受。" />
          ) : (
            <div className="notify-feed">
              {groups.map((group) => {
                const items = data.notifications.filter((item) => item.group === group)
                if (!items.length) return null
                return (
                  <div className="notify-feed-group" key={group}>
                    <div className="notify-feed-group-head">
                      <Icon name={groupMeta[group].icon} size={15} />
                      <h3>{groupMeta[group].label}</h3>
                      <span>{items.filter((item) => !item.read).length || ''}</span>
                    </div>
                    {items.map((item) => (
                      <article className={`notify-feed-item ${item.read ? '' : 'is-unread'}`} key={item.id}>
                        <span className={`notify-feed-marker ${group}`} />
                        <button
                          type="button"
                          className="notify-feed-content"
                          onClick={() => {
                            markNotificationRead(item.id)
                            if (item.taskId) {
                              navigate('/tasks')
                              openTask(item.taskId)
                            }
                          }}
                        >
                          <div className="notify-feed-title">
                            <strong>{item.title}</strong>
                            {!item.read && <span className="unread-dot" />}
                          </div>
                          <p>{item.body}</p>
                          <span className="notify-feed-time">{relativeTime(item.time)}</span>
                        </button>
                        {item.taskId ? (
                          <button type="button" className="icon-btn notify-open" onClick={() => { markNotificationRead(item.id); navigate('/tasks'); openTask(item.taskId!) }} aria-label="查看任務">
                            <Icon name="arrow-up-right" size={16} />
                          </button>
                        ) : null}
                      </article>
                    ))}
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <aside className="notify-settings">
          <section className="notify-settings-card">
            <div className="notify-settings-head">
              <div>
                <span className="eyebrow">NOTIFICATION RULES</span>
                <h2>提醒規則</h2>
              </div>
              <span className="settings-status"><span className="sync-dot" /> 已儲存</span>
            </div>

            <div className="notify-rule">
              <div className="notify-rule-copy">
                <span className="notify-rule-icon"><Icon name="sun" size={18} /></span>
                <div>
                  <strong>每日早上 09:00 推送今日摘要</strong>
                  <p>用一分鐘知道今天要做什麼、還差多少分鐘達標。</p>
                </div>
              </div>
              <Toggle
                checked={data.notifyPrefs.morningDigest}
                onChange={(next) => toggle('morningDigest', next)}
                label="每日摘要"
              />
            </div>

            <div className="notify-rule">
              <div className="notify-rule-copy">
                <span className="notify-rule-icon"><Icon name="clock" size={18} /></span>
                <div>
                  <strong>任務到期前 30 分鐘提醒</strong>
                  <p>除了站內提醒，也會嘗試顯示在裝置通知中心。</p>
                </div>
              </div>
              <Toggle
                checked={data.notifyPrefs.dueReminder}
                onChange={(next) => toggle('dueReminder', next)}
                label="到期提醒"
              />
            </div>

            <div className="device-notify-card">
              <span className="notify-rule-icon">
                <Icon name={permission === 'granted' ? 'check' : 'bell'} size={18} />
              </span>
              <div>
                <strong>裝置通知</strong>
                <p>
                  {!notificationSupported()
                    ? '這個瀏覽器不支援通知。'
                    : permission === 'granted'
                      ? '已允許。提醒會跳出 ORDUE，顯示在裝置上。'
                      : permission === 'denied'
                        ? '已被瀏覽器封鎖，請到網站設定重新允許。'
                        : '允許後，提醒可以跳出這個平台，顯示在裝置上。'}
                </p>
              </div>
              {permission !== 'granted' && notificationSupported() && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={enableDeviceNotifications}>
                  啟用
                </button>
              )}
              {permission === 'granted' && <span className="device-permission-pill">已啟用</span>}
            </div>

            <div className="notify-tone">
              <span className="field-label">提醒語氣</span>
              <Segmented
                value={tone}
                onChange={(next) => setNotifyPref({ tone: next })}
                options={[
                  { value: 'warm', label: '溫暖陪伴' },
                  { value: 'business', label: '商務簡潔' },
                ]}
              />
              <div className={`tone-preview ${tone}`}>
                <span className="tone-preview-icon"><Icon name={tone === 'warm' ? 'coffee' : 'bell'} size={16} /></span>
                <p>
                  {tone === 'warm'
                    ? '早安。今天不用急，先挑一件最重要的事，留 25 分鐘給它。'
                    : '今日摘要：3 項待辦。最近截止：ORDUE 原型 17:00。'}
                </p>
              </div>
            </div>

            <div className="notify-schedule">
              <span className="eyebrow">SCHEDULE</span>
              <div className="schedule-row">
                <span>下次摘要</span>
                <strong>明天 09:00</strong>
              </div>
              <div className="schedule-row">
                <span>最近到期提醒</span>
                <strong>
                  {nextDueTask
                    ? `今天 ${deadlineTime(nextDueTask.dueTime)} · ${nextDueTask.title}`
                    : '目前沒有今日到期任務'}
                </strong>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}
