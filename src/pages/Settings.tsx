import { useRef, useState } from 'react'
import { PageHeader, Toggle } from '../components/ui'
import { Icon, type IconName } from '../components/Icons'
import { SelectMenu } from '../components/Selects'
import { ImageCropperModal } from '../components/ImageCropperModal'
import { InstallAppCard } from '../components/InstallAppCard'
import { useApp } from '../store/AppStore'
import { CATEGORY_PALETTE } from '../lib/categories'
import type { ModuleId, Role } from '../store/types'

type Tab = 'general' | 'modules' | 'rewards' | 'members'

const moduleMeta: Record<ModuleId, { label: string; desc: string; icon: IconName }> = {
  today: { label: 'Today', desc: '今日總覽、完成率與今日節奏', icon: 'sun' },
  tasks: { label: 'Tasks', desc: '快速新增任務與重複任務', icon: 'tasks' },
  calendar: { label: 'Calendar', desc: '月曆、週視圖、時間格與活動', icon: 'calendar' },
  focus: { label: 'Focus', desc: '沉浸計時、連勝與本週專注', icon: 'timer' },
  reports: { label: 'Reports', desc: '自動工作彙報', icon: 'chart' },
  notify: { label: 'Notify', desc: '提醒與裝置通知', icon: 'bell' },
  settings: { label: 'Settings', desc: '品牌、模組與成員', icon: 'settings' },
}

const tabs: { id: Tab; label: string; desc: string; icon: IconName }[] = [
  { id: 'general', label: '品牌與外觀', desc: '名稱、主題色與預覽', icon: 'layout' },
  { id: 'modules', label: '模組管理', desc: '開啟、關閉與排序', icon: 'tasks' },
  { id: 'rewards', label: '目標與獎勵', desc: '專注目標與獎勵卡', icon: 'award' },
  { id: 'members', label: '成員與權限', desc: '協作名單與角色', icon: 'users' },
]

const roleOptions: { value: Role; label: string }[] = [
  { value: 'owner', label: 'Owner' },
  { value: 'admin', label: 'Admin' },
  { value: 'member', label: 'Member' },
]

export function SettingsPage() {
  const {
    data,
    currentUser,
    setBrand,
    toggleModule,
    moveModule,
    updateFocusGoals,
    updateReward,
    addReward,
    removeReward,
    updateMemberRole,
    addMember,
    openGuide,
    resetWorkspace,
    showToast,
  } = useApp()
  const [tab, setTab] = useState<Tab>('general')
  const [brandName, setBrandName] = useState(data.workspace.name)
  const [memberName, setMemberName] = useState('')
  const [memberEmail, setMemberEmail] = useState('')
  const [memberRole, setMemberRole] = useState<Role>('member')
  const [cropSrc, setCropSrc] = useState('')
  const [cropTarget, setCropTarget] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const saveBrandName = () => {
    if (!brandName.trim()) return
    setBrand({ name: brandName.trim() })
    showToast('工作區名稱已更新', 'success')
  }

  const submitMember = () => {
    if (!memberName.trim()) return
    addMember({ name: memberName, email: memberEmail, role: memberRole })
    setMemberName('')
    setMemberEmail('')
    setMemberRole('member')
  }

  const uploadRewardImage = (rewardId: string) => {
    setCropTarget(rewardId)
    if (fileRef.current) {
      fileRef.current.value = ''
      fileRef.current.click()
    }
  }

  const readRewardImage = (file: File | null) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') setCropSrc(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const saveCroppedImage = (dataUrl: string) => {
    if (!cropTarget) return
    updateReward(cropTarget, { image: dataUrl })
    showToast('獎勵卡圖片已更新', 'success')
    setCropTarget(null)
    setCropSrc('')
  }

  return (
    <div className="page settings-page">
      <PageHeader
        eyebrow="MAKE IT YOURS"
        title="設定"
        subtitle="調整工作區的樣貌、需要的模組，以及屬於你的專注節奏。"
        actions={
          <button type="button" className="btn btn-ghost" onClick={openGuide}>
            <Icon name="help" size={15} />
            功能導覽
          </button>
        }
      />

      <div className="settings-layout">
        <aside className="settings-nav">
          <div className="settings-nav-head">
            <span className="eyebrow">WORKSPACE</span>
            <strong>{data.workspace.name}</strong>
          </div>
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`settings-nav-item ${tab === item.id ? 'is-active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <span className="settings-nav-icon"><Icon name={item.icon} size={17} /></span>
              <span>
                <strong>{item.label}</strong>
                <small>{item.desc}</small>
              </span>
              <Icon name="chevron-right" size={14} />
            </button>
          ))}
          <div className="settings-nav-foot">
            <Icon name="lock" size={13} />
            <p>{currentUser.email || '尚未設定 Email'}</p>
          </div>
        </aside>

        <div className="settings-content">
          {tab === 'general' && (
            <div className="settings-pane is-active">
              <div className="settings-pane-head">
                <div>
                  <span className="eyebrow">GENERAL & BRANDING</span>
                  <h2>品牌與外觀</h2>
                  <p>選擇一組主題色，ORDUE 會把主色與淺色底延伸到整個工作區。</p>
                </div>
              </div>
              <div className="settings-brand-grid">
                <div className="settings-form">
                  <section className="settings-block">
                    <div className="settings-block-head">
                      <h3>工作區身份</h3>
                      <p>顯示在側欄、Focus 憑證與每日彙報。</p>
                    </div>
                    <div className="brand-identity-row">
                      <span className="workspace-mark-preview" style={{ background: data.color }}>{data.workspace.mark}</span>
                      <label className="field">
                        <span className="field-label">工作區名稱</span>
                        <input value={brandName} onChange={(event) => setBrandName(event.target.value)} maxLength={40} />
                      </label>
                      <button type="button" className="btn btn-primary" onClick={saveBrandName}>儲存</button>
                    </div>
                  </section>

                  <section className="settings-block">
                    <div className="settings-block-head">
                      <h3>主題色</h3>
                      <p>6 組主題，每組包含主色與淺色底。分類與卡片會跟著使用。</p>
                    </div>
                    <div className="theme-pair-grid">
                      {CATEGORY_PALETTE.map((color) => (
                        <button
                          key={color.name}
                          type="button"
                          className={`theme-pair ${data.color === color.color ? 'is-active' : ''}`}
                          onClick={() => setBrand({ color: color.color, colorSoft: color.soft })}
                        >
                          <span className="theme-pair-colors">
                            <i style={{ background: color.color }} />
                            <i style={{ background: color.soft }} />
                          </span>
                          <span className="theme-pair-copy">
                            <strong>{color.name}</strong>
                            <small>{color.color}</small>
                          </span>
                          {data.color === color.color && <Icon name="check" size={13} />}
                        </button>
                      ))}
                    </div>
                    <div className="color-fields">
                      <label>
                        <span className="field-label">自訂主色</span>
                        <div className="color-input-row">
                          <input type="color" value={data.color} onChange={(event) => setBrand({ color: event.target.value })} />
                          <input value={data.color.toUpperCase()} onChange={(event) => setBrand({ color: event.target.value })} />
                        </div>
                      </label>
                      <label>
                        <span className="field-label">自訂淺色底</span>
                        <div className="color-input-row">
                          <input type="color" value={data.colorSoft} onChange={(event) => setBrand({ colorSoft: event.target.value })} />
                          <input value={data.colorSoft.toUpperCase()} onChange={(event) => setBrand({ colorSoft: event.target.value })} />
                        </div>
                      </label>
                    </div>
                  </section>

                  <section className="settings-block">
                    <div className="settings-block-head">
                      <h3>工作區</h3>
                      <p>重新開始會清除任務、活動與專注紀錄。</p>
                    </div>
                    <button type="button" className="btn btn-danger btn-sm" onClick={resetWorkspace}>重設工作區</button>
                  </section>

                  <InstallAppCard />
                </div>

                <aside className="brand-preview">
                  <span className="eyebrow">BRAND PREVIEW</span>
                  <h3>你的工作區</h3>
                  <div className="brand-preview-frame" style={{ background: data.colorSoft }}>
                    <div className="brand-preview-top">
                      <span className="brand-preview-logo" style={{ background: data.color }}>{data.workspace.mark}</span>
                      <strong style={{ color: data.color }}>{data.workspace.name}</strong>
                    </div>
                    <div className="brand-preview-body">
                      <div className="preview-mini-card" style={{ borderLeftColor: data.color }}>
                        <small>今日節奏</small>
                        <strong>把重要的事，留給完整的時間。</strong>
                      </div>
                      <div className="preview-mini-row">
                        <span style={{ background: data.color }} />
                        <span>今日完成率</span>
                        <strong>68%</strong>
                      </div>
                      <div className="preview-mini-row">
                        <span style={{ background: data.color, opacity: 0.55 }} />
                        <span>今日有效專注</span>
                        <strong>45 min</strong>
                      </div>
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          )}

          {tab === 'modules' && (
            <div className="settings-pane is-active">
              <div className="settings-pane-head">
                <div>
                  <span className="eyebrow">MODULES</span>
                  <h2>模組管理</h2>
                  <p>只留下你需要的功能。Settings 會一直保留。</p>
                </div>
              </div>
              <div className="settings-block">
                <div className="module-list">
                  {data.modules.map((module, index) => {
                    const meta = moduleMeta[module.id]
                    return (
                      <div className={`module-row ${module.enabled ? '' : 'is-disabled'}`} key={module.id}>
                        <span className={`module-icon ${module.enabled ? 'is-on' : ''}`}><Icon name={meta.icon} size={18} /></span>
                        <div className="module-copy">
                          <strong>{meta.label}</strong>
                          <p>{meta.desc}</p>
                        </div>
                        <div className="module-row-actions">
                          <button type="button" className="icon-btn" disabled={index === 0} onClick={() => moveModule(index, index - 1)} aria-label="向上移動">
                            <Icon name="arrow-left" size={14} className="icon-up" />
                          </button>
                          <button type="button" className="icon-btn" disabled={index === data.modules.length - 1} onClick={() => moveModule(index, index + 1)} aria-label="向下移動">
                            <Icon name="arrow-left" size={14} className="icon-down" />
                          </button>
                          <Toggle
                            checked={module.enabled}
                            onChange={() => module.id !== 'settings' && toggleModule(module.id)}
                            label={`${meta.label} 模組`}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'rewards' && (
            <div className="settings-pane is-active">
              <div className="settings-pane-head">
                <div>
                  <span className="eyebrow">FOCUS & REWARDS</span>
                  <h2>目標與獎勵</h2>
                  <p>設定每日節奏，並用自己喜歡的圖片做一張達標獎勵卡。</p>
                </div>
              </div>
              <section className="settings-block">
                <div className="settings-block-head">
                  <h3>專注目標</h3>
                  <p>每日目標會影響達標憑證；每週目標作為進度參考。</p>
                </div>
                <div className="goal-settings-grid">
                  <label className="field">
                    <span className="field-label">每日目標（分鐘）</span>
                    <input type="number" min={10} max={600} value={data.focus.dailyGoal} onChange={(event) => updateFocusGoals({ dailyGoal: Math.max(10, Number(event.target.value) || 10) })} />
                  </label>
                  <label className="field">
                    <span className="field-label">每週目標（分鐘）</span>
                    <input type="number" min={10} max={3000} value={data.focus.weeklyGoal} onChange={(event) => updateFocusGoals({ weeklyGoal: Math.max(10, Number(event.target.value) || 10) })} />
                  </label>
                </div>
              </section>

              <section className="settings-block">
                <div className="settings-block-head settings-block-head-row">
                  <div>
                    <h3>獎勵卡</h3>
                    <p>上傳圖片後可拖曳與縮放，以 4:3 固定比例裁切。</p>
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={addReward}>
                    <Icon name="plus" size={14} /> 新增獎勵卡
                  </button>
                </div>
                <div className="reward-settings-grid">
                  {data.rewards.map((reward) => (
                    <div className="reward-settings-card" key={reward.id}>
                      <div className="reward-image-wrap">
                        <img src={reward.image} alt="" />
                        <button type="button" className="reward-upload" onClick={() => uploadRewardImage(reward.id)}>
                          <Icon name="upload" size={12} /> 更換圖片
                        </button>
                      </div>
                      <div className="reward-settings-fields">
                        <input
                          className="reward-title-input"
                          value={reward.title}
                          onChange={(event) => updateReward(reward.id, { title: event.target.value })}
                          aria-label="獎勵卡標題"
                        />
                        <textarea
                          value={reward.quote}
                          onChange={(event) => updateReward(reward.id, { quote: event.target.value })}
                          aria-label="獎勵卡句子"
                          rows={2}
                        />
                        <div className="reward-settings-foot">
                          <span className="muted-label">4:3 圖片</span>
                          <button type="button" className="icon-btn" onClick={() => removeReward(reward.id)} aria-label="刪除獎勵卡">
                            <Icon name="trash" size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === 'members' && (
            <div className="settings-pane is-active">
              <div className="settings-pane-head">
                <div>
                  <span className="eyebrow">MEMBERS</span>
                  <h2>成員與權限</h2>
                  <p>名單只存放在這個工作區，用於任務指派。</p>
                </div>
              </div>
              <section className="settings-block">
                <div className="settings-block-head">
                  <h3>協作名單</h3>
                </div>
                <div className="member-settings-list">
                  {data.members.map((member) => (
                    <div className="member-settings-row" key={member.id}>
                      <span className="member-settings-avatar" style={{ background: member.color }}>{member.initials}</span>
                      <div className="member-settings-copy">
                        <strong>{member.name}{member.id === currentUser.id ? '（你）' : ''}</strong>
                        <small>{member.email || '尚未填寫 Email'}</small>
                      </div>
                      {member.role === 'owner' ? (
                        <span className="role-static">Owner</span>
                      ) : (
                        <SelectMenu value={member.role} options={roleOptions} onChange={(value) => updateMemberRole(member.id, value as Role)} compact label={`${member.name} 的角色`} />
                      )}
                    </div>
                  ))}
                </div>
              </section>
              <section className="settings-block">
                <div className="settings-block-head">
                  <h3>加入成員</h3>
                </div>
                <div className="member-add-form">
                  <input value={memberName} onChange={(event) => setMemberName(event.target.value)} placeholder="名字" />
                  <input value={memberEmail} onChange={(event) => setMemberEmail(event.target.value)} placeholder="Email" type="email" />
                  <SelectMenu value={memberRole} options={roleOptions.filter((role) => role.value !== 'owner')} onChange={(value) => setMemberRole(value as Role)} label="成員角色" />
                  <button type="button" className="btn btn-primary" onClick={submitMember} disabled={!memberName.trim()}>加入</button>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => readRewardImage(event.target.files?.[0] ?? null)}
      />
      <ImageCropperModal
        open={Boolean(cropSrc)}
        src={cropSrc}
        onClose={() => { setCropSrc(''); setCropTarget(null) }}
        onSave={saveCroppedImage}
      />
    </div>
  )
}
