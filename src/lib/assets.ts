export const assetUrl = (path: string) => {
  if (!path) return path
  if (/^(?:data:|blob:|https?:)/.test(path)) return path
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
}

export const appUrl = (path = '') => {
  const clean = path.replace(/^\/+/, '')
  return `${import.meta.env.BASE_URL}${clean}`
}
