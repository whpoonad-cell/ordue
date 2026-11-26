export interface LocalAccount {
  name: string
  email: string
  passwordHash: string
  createdAt: number
}

const ACCOUNT_KEY = 'ordue-account-v1'
const SESSION_KEY = 'ordue-session-v1'

const digest = async (email: string, password: string) => {
  const source = `${email.trim().toLowerCase()}::${password}::ordue-local-v1`
  if (globalThis.crypto?.subtle) {
    const bytes = new TextEncoder().encode(source)
    const hash = await crypto.subtle.digest('SHA-256', bytes)
    return Array.from(new Uint8Array(hash)).map((byte) => byte.toString(16).padStart(2, '0')).join('')
  }
  let value = 0
  for (let index = 0; index < source.length; index += 1) {
    value = (value * 31 + source.charCodeAt(index)) >>> 0
  }
  return `fallback-${value.toString(16)}`
}

export const getAccount = (): LocalAccount | null => {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as LocalAccount
    return parsed?.email && parsed?.passwordHash ? parsed : null
  } catch {
    return null
  }
}

export const getSession = (): string | null => {
  try {
    const email = localStorage.getItem(SESSION_KEY)
    const account = getAccount()
    return email && account?.email === email ? email : null
  } catch {
    return null
  }
}

export const registerAccount = async (input: {
  name: string
  email: string
  password: string
}): Promise<LocalAccount> => {
  const email = input.email.trim().toLowerCase()
  const existing = getAccount()
  if (existing) throw new Error('此裝置已經有帳號，請直接登入。')
  const account: LocalAccount = {
    name: input.name.trim(),
    email,
    passwordHash: await digest(email, input.password),
    createdAt: Date.now(),
  }
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account))
  localStorage.setItem(SESSION_KEY, email)
  return account
}

export const loginAccount = async (input: { email: string; password: string }): Promise<LocalAccount> => {
  const account = getAccount()
  if (!account) throw new Error('此裝置還沒有帳號，請先建立帳號。')
  const email = input.email.trim().toLowerCase()
  const passwordHash = await digest(email, input.password)
  if (account.email !== email || account.passwordHash !== passwordHash) {
    throw new Error('Email 或密碼不正確。')
  }
  localStorage.setItem(SESSION_KEY, email)
  return account
}

export const logoutAccount = () => {
  localStorage.removeItem(SESSION_KEY)
}
