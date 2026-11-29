const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '')
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
const RESEND_KEY = process.env.RESEND_API_KEY || ''
const FROM_EMAIL = process.env.ORDUE_FROM_EMAIL || 'ORDUE <onboarding@resend.dev>'
const APP_URL = process.env.ORDUE_APP_URL || 'https://whpoonad-cell.github.io/ordue/'
const DRY_RUN = process.env.DRY_RUN === 'true'
const FORCE_SEND = process.env.FORCE_SEND === 'true'
const PREVIEW_DIR = process.env.REPORT_PREVIEW_DIR || ''
const TIME_ZONE = 'Asia/Hong_Kong'
const fs = await import('node:fs')
const path = await import('node:path')

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.')
  process.exit(1)
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const dateKey = (date) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const get = (type) => parts.find((part) => part.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

const humanDate = (key) =>
  new Date(`${key}T12:00:00+08:00`).toLocaleDateString('zh-HK', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  })

const escapeHtml = (value = '') =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')

const getTargetTime = (key) => {
  const [year, month, day] = key.split('-').map(Number)
  // 23:59 Asia/Hong_Kong (UTC+8) = 15:59 UTC
  return Date.UTC(year, month - 1, day, 15, 59, 0, 0)
}

const maybeWaitForReportTime = async (reportDate) => {
  if (DRY_RUN || FORCE_SEND) return
  const target = getTargetTime(reportDate)
  const delay = target - Date.now()
  if (delay > 0 && delay <= 25 * 60 * 1000) {
    console.log(`Waiting until 23:59 Hong Kong time (${Math.round(delay / 60000)} min)…`)
    await wait(delay)
  }
}

const fetchAllUsers = async () => {
  const users = []
  let page = 1
  while (true) {
    const response = await fetch(
      `${SUPABASE_URL}/auth/v1/admin/users?page=${page}&per_page=1000`,
      {
        headers: {
          apikey: SERVICE_KEY,
          Authorization: `Bearer ${SERVICE_KEY}`,
        },
      },
    )
    if (!response.ok) throw new Error(`Failed to load users: ${response.status}`)
    const payload = await response.json()
    const batch = Array.isArray(payload) ? payload : payload.users ?? []
    users.push(...batch)
    if (batch.length < 1000) break
    page += 1
  }
  return users
}

const fetchWorkspaces = async () => {
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/ordue_workspaces?select=user_id,data`,
    {
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
      },
    },
  )
  if (!response.ok) throw new Error(`Failed to load workspaces: ${response.status}`)
  return response.json()
}

const maskEmail = (email = '') => {
  const [name, domain] = email.split('@')
  if (!domain) return '***'
  return `${name.slice(0, 2)}***@${domain}`
}

const makeReport = (workspace, user, reportDate) => {
  const tasks = Array.isArray(workspace.tasks) ? workspace.tasks : []
  const events = Array.isArray(workspace.events) ? workspace.events : []
  const sessions = Array.isArray(workspace.focus?.sessions) ? workspace.focus.sessions : []
  const member = workspace.members?.find((item) => item.id === workspace.currentUserId)
  const displayName = member?.name || user.user_metadata?.display_name || '你'

  const completedToday = tasks.filter(
    (task) => task.status === 'done' && task.completedAt && dateKey(new Date(task.completedAt)) === reportDate,
  )
  const dueToday = tasks.filter((task) => task.due === reportDate)
  const openToday = dueToday.filter((task) => task.status === 'open')
  const overdue = tasks
    .filter((task) => task.status === 'open' && task.due && task.due < reportDate)
    .sort((a, b) => a.due.localeCompare(b.due))
  const todayEvents = events
    .filter((event) => event.date === reportDate)
    .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''))
  const focusMinutes = sessions
    .filter((session) => session.valid && session.endedAt && dateKey(new Date(session.endedAt)) === reportDate)
    .reduce((sum, session) => sum + (Number(session.minutes) || 0), 0)

  const categories = new Map()
  ;[...completedToday, ...dueToday].forEach((task) => {
    const key = task.list || '未分類'
    categories.set(key, (categories.get(key) || 0) + 1)
  })

  const limit = (items) => items.slice(0, 20)
  const extra = (items) => Math.max(0, items.length - 20)

  const taskLine = (task, withDue = true) => {
    const meta = [
      task.list || '未分類',
      withDue && task.dueTime ? `截止 ${task.dueTime}` : '',
      task.completedAt && task.status === 'done' ? '已完成' : '',
    ].filter(Boolean).join(' · ')
    return `<tr><td style="padding:8px 0;border-bottom:1px solid #f0e9df;color:#2b2621;font-size:14px;line-height:1.6;">${escapeHtml(task.title)}<div style="font-size:11px;color:#9b8f82;margin-top:2px;">${escapeHtml(meta)}</div></td></tr>`
  }

  const listRows = (items, build) =>
    limit(items).map(build).join('') || '<tr><td style="padding:9px 0;color:#9b8f82;font-size:12px;">沒有項目</td></tr>'

  const extraLine = (items) =>
    extra(items) > 0
      ? `<tr><td style="padding:7px 0;color:#9b8f82;font-size:11px;">另有 ${extra(items)} 項</td></tr>`
      : ''

  const eventsHtml = todayEvents.length
    ? `<div style="margin-top:18px;"><div style="font-family:Georgia,serif;font-size:17px;color:#2b2621;margin-bottom:6px;">今日活動</div>${todayEvents.map((event) => `<div style="padding:9px 10px;background:#edf1ea;border-left:3px solid #5f7663;border-radius:4px;margin-bottom:5px;"><strong style="font-size:13px;color:#405548;">${escapeHtml(event.title)}</strong><div style="font-size:11px;color:#6d7f70;margin-top:2px;">${escapeHtml(event.startTime)}–${escapeHtml(event.endTime)}${event.location ? ` · ${escapeHtml(event.location)}` : ''}</div></div>`).join('')}</div>`
    : ''

  const categoryText = Array.from(categories.entries())
    .map(([name, count]) => `${name} ${count}`)
    .join(' · ')

  const html = `<!doctype html>
<html lang="zh-Hant"><body style="margin:0;padding:0;background:#f7f4ef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<div style="max-width:620px;margin:0 auto;padding:28px 16px 38px;">
  <div style="background:#fffcf8;border:1px solid #e6e0d8;border-radius:10px;overflow:hidden;">
    <div style="background:#221c17;color:#fbf3e9;padding:24px 25px;">
      <div style="font-family:Georgia,serif;letter-spacing:.18em;font-size:16px;">ORDUE</div>
      <div style="font-family:Georgia,serif;font-size:27px;line-height:1.35;margin-top:13px;">${humanDate(reportDate)}<br>每日工作彙報</div>
      <div style="font-size:11px;color:#d6c5b5;margin-top:8px;">晚安，${escapeHtml(displayName)}。這是今天留下來的軌跡。</div>
    </div>
    <div style="padding:20px 25px 8px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
        <td style="width:25%;"><div style="font-size:10px;color:#9b8f82;">完成</div><div style="font-family:Georgia,serif;font-size:26px;color:#2b2621;">${completedToday.length}</div></td>
        <td style="width:25%;"><div style="font-size:10px;color:#9b8f82;">待辦</div><div style="font-family:Georgia,serif;font-size:26px;color:#2b2621;">${openToday.length}</div></td>
        <td style="width:25%;"><div style="font-size:10px;color:#9b8f82;">專注</div><div style="font-family:Georgia,serif;font-size:26px;color:#2b2621;">${focusMinutes}<span style="font-family:sans-serif;font-size:9px;"> min</span></div></td>
        <td style="width:25%;"><div style="font-size:10px;color:#9b8f82;">逾期</div><div style="font-family:Georgia,serif;font-size:26px;color:${overdue.length ? '#b42318' : '#2b2621'};">${overdue.length}</div></td>
      </tr></table>
      ${categoryText ? `<div style="font-size:10px;color:#9b8f82;margin-top:12px;padding-top:10px;border-top:1px solid #f0e9df;">${escapeHtml(categoryText)}</div>` : ''}
    </div>
    <div style="padding:6px 25px 22px;">
      <div style="font-family:Georgia,serif;font-size:18px;color:#2b2621;margin:17px 0 1px;">今日完成</div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${listRows(completedToday, (task) => taskLine(task))}${extraLine(completedToday)}</table>
      <div style="font-family:Georgia,serif;font-size:18px;color:#2b2621;margin:22px 0 1px;">今天截止</div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${listRows(openToday, (task) => taskLine(task))}${extraLine(openToday)}</table>
      ${overdue.length ? `<div style="font-family:Georgia,serif;font-size:18px;color:#9e451b;margin:22px 0 1px;">逾期未完成</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0">${listRows(overdue, (task) => taskLine(task, false))}${extraLine(overdue)}</table>` : ''}
      ${eventsHtml}
      <div style="margin-top:25px;padding-top:15px;border-top:1px solid #e6e0d8;text-align:center;">
        <a href="${escapeHtml(APP_URL)}" style="display:inline-block;background:#c45c26;color:#fffaf3;text-decoration:none;font-size:12px;padding:10px 18px;border-radius:5px;">打開 ORDUE</a>
      </div>
    </div>
  </div>
  <div style="text-align:center;color:#9b8f82;font-size:9px;line-height:1.8;margin-top:14px;">${humanDate(reportDate)} · 23:59 自動整理<br>這封郵件由 ORDUE 寄出。</div>
</div>
</body></html>`

  const text = [
    `ORDUE 每日工作彙報 · ${humanDate(reportDate)}`,
    `晚安，${displayName}。`,
    '',
    `完成 ${completedToday.length}・待辦 ${openToday.length}・專注 ${focusMinutes} 分鐘・逾期 ${overdue.length}`,
    '',
    '今日完成',
    ...(completedToday.length ? completedToday.map((task) => `- ${task.title} (${task.list || '未分類'})`) : ['- 沒有完成項目']),
    '',
    '今天截止',
    ...(openToday.length ? openToday.map((task) => `- ${task.title} (${task.list || '未分類'})`) : ['- 沒有待辦項目']),
    '',
    overdue.length ? '逾期未完成\n' + overdue.map((task) => `- ${task.title} (${task.due})`).join('\n') : '沒有逾期任務。',
    todayEvents.length ? '\n今日活動\n' + todayEvents.map((event) => `- ${event.startTime}–${event.endTime} ${event.title}`).join('\n') : '',
    '',
    `打開 ORDUE：${APP_URL}`,
  ].join('\n')

  return {
    to: user.email,
    subject: `ORDUE 每日工作彙報 · ${reportDate.slice(5).replace('-', '/')}`,
    html,
    text,
    stats: {
      completed: completedToday.length,
      open: openToday.length,
      overdue: overdue.length,
      focusMinutes,
    },
  }
}

const sendReport = async (report) => {
  if (DRY_RUN) {
    console.log(`[dry-run] ${maskEmail(report.to)} — ${report.subject} — 完成 ${report.stats.completed} / 待辦 ${report.stats.open} / 專注 ${report.stats.focusMinutes} min`)
    if (PREVIEW_DIR) {
      fs.mkdirSync(PREVIEW_DIR, { recursive: true })
      fs.writeFileSync(path.join(PREVIEW_DIR, `${report.to.replace(/[^a-z0-9]/gi, '_')}.html`), report.html)
    }
    return true
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: FROM_EMAIL,
      to: [report.to],
      subject: report.subject,
      html: report.html,
      text: report.text,
    }),
  })
  if (!response.ok) {
    throw new Error(`Resend ${response.status}: ${(await response.text()).slice(0, 300)}`)
  }
  console.log(`Sent report to ${maskEmail(report.to)}`)
  return true
}

const markReportSent = async (user, reportDate) => {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${user.id}`, {
    method: 'PUT',
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      user_metadata: {
        ...(user.user_metadata || {}),
        ordue_last_report_date: reportDate,
      },
    }),
  })
  if (!response.ok) {
    throw new Error(`Could not mark report sent: ${response.status}`)
  }
}

const main = async () => {
  if (!RESEND_KEY && !DRY_RUN) {
    console.log('RESEND_API_KEY is not configured; skipping delivery.')
    return
  }

  const initial = new Date()
  const reportDate = dateKey(initial)
  await maybeWaitForReportTime(reportDate)

  console.log(`Building ORDUE reports for ${reportDate} (${DRY_RUN ? 'dry-run' : 'send'}).`)
  const [users, workspaces] = await Promise.all([fetchAllUsers(), fetchWorkspaces()])
  const usersById = new Map(users.map((user) => [user.id, user]))
  let sent = 0
  let skipped = 0
  let failed = 0

  for (const workspace of workspaces) {
    const user = usersById.get(workspace.user_id)
    if (!user?.email || !workspace.data?.onboardingCompleted) {
      skipped += 1
      continue
    }
    if (!DRY_RUN && user.user_metadata?.ordue_last_report_date === reportDate) {
      console.log(`Already sent for ${maskEmail(user.email)} on ${reportDate}; skipping.`)
      skipped += 1
      continue
    }
    try {
      const report = makeReport(workspace.data, user, reportDate)
      await sendReport(report)
      if (!DRY_RUN) {
        await markReportSent(user, reportDate)
        await wait(250)
      }
      sent += 1
    } catch (error) {
      failed += 1
      console.error(`Failed for ${maskEmail(user.email)}: ${error instanceof Error ? error.message : error}`)
    }
  }

  console.log(`Done. ${sent} sent, ${skipped} skipped, ${failed} failed.`)
  if (failed > 0) process.exitCode = 1
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
