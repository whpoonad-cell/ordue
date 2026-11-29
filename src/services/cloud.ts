import { createClient, type Session, type User } from '@supabase/supabase-js'
import type { AppData } from '../store/types'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isCloudEnabled = () => Boolean(url && anonKey)

export const supabase = url && anonKey
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: 'ordue-cloud-auth',
      },
    })
  : null

export interface CloudWorkspace {
  data: AppData
  updatedAt: string
}

export const cloudSession = async (): Promise<Session | null> => {
  if (!supabase) return null
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  return data.session
}

export const cloudSignUp = async (name: string, email: string, password: string): Promise<User> => {
  if (!supabase) throw new Error('雲端同步尚未設定。')
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      data: { display_name: name.trim() },
      emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}`,
    },
  })
  if (error) throw error
  if (!data.session || !data.user) {
    throw new Error('帳號已建立，但需要確認 Email 後才能登入。')
  }
  return data.user
}

export const cloudSignIn = async (email: string, password: string): Promise<User> => {
  if (!supabase) throw new Error('雲端同步尚未設定。')
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  })
  if (error) throw error
  if (!data.user) throw new Error('登入失敗，請再試一次。')
  return data.user
}

export const cloudSignOut = async () => {
  if (!supabase) return
  await supabase.auth.signOut()
}

export const cloudUserName = (user: User) => {
  const metadataName = user.user_metadata?.display_name
  if (typeof metadataName === 'string' && metadataName.trim()) return metadataName.trim()
  const email = user.email ?? ''
  return email.split('@')[0] || '你'
}

export const loadCloudWorkspace = async (userId: string): Promise<CloudWorkspace | null> => {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('ordue_workspaces')
    .select('data, updated_at')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  return {
    data: data.data as AppData,
    updatedAt: data.updated_at as string,
  }
}

export const saveCloudWorkspace = async (userId: string, workspace: AppData): Promise<string> => {
  if (!supabase) throw new Error('雲端同步尚未設定。')
  const { data, error } = await supabase
    .from('ordue_workspaces')
    .upsert({ user_id: userId, data: workspace }, { onConflict: 'user_id' })
    .select('updated_at')
    .single()
  if (error) throw error
  return data.updated_at as string
}

export const cloudErrorMessage = (reason: unknown) => {
  const message = reason instanceof Error ? reason.message : String(reason)
  if (/Invalid login credentials/i.test(message)) return 'Email 或密碼不正確。'
  if (/User already registered/i.test(message)) return '這個 Email 已經註冊，請直接登入。'
  if (/Password should be at least/i.test(message)) return '密碼至少需要 6 個字元。'
  if (/Email not confirmed/i.test(message)) return '請先到 Email 完成驗證。'
  if (/rate limit/i.test(message)) return '嘗試次數太多，請稍後再試。'
  if (/Failed to fetch|NetworkError/i.test(message)) return '目前無法連線到雲端，請檢查網路。'
  return message || '無法完成登入，請再試一次。'
}
