import { appUrl, assetUrl } from '../lib/assets'

export const notificationSupported = () =>
  typeof window !== 'undefined' && 'Notification' in window

export const notificationPermission = (): NotificationPermission | 'unsupported' => {
  if (!notificationSupported()) return 'unsupported'
  return Notification.permission
}

export const registerServiceWorker = async () => {
  if (!('serviceWorker' in navigator)) return null
  try {
    return await navigator.serviceWorker.register(appUrl('sw.js'), { scope: import.meta.env.BASE_URL })
  } catch {
    return null
  }
}

export const requestDeviceNotifications = async (): Promise<NotificationPermission | 'unsupported'> => {
  if (!notificationSupported()) return 'unsupported'
  if (Notification.permission === 'granted') return 'granted'
  const permission = await Notification.requestPermission()
  if (permission === 'granted') await registerServiceWorker()
  return permission
}

export const showDeviceNotification = async (title: string, body: string, url = 'notify') => {
  if (!notificationSupported() || Notification.permission !== 'granted') return false
  const options: NotificationOptions = {
    body,
    icon: assetUrl('favicon.svg'),
    badge: assetUrl('favicon.svg'),
    tag: `ordue-${Date.now()}`,
    data: { url: appUrl(url) },
  }
  try {
    const registration = await navigator.serviceWorker.ready
    await registration.showNotification(title, options)
    return true
  } catch {
    try {
      new Notification(title, options)
      return true
    } catch {
      return false
    }
  }
}
