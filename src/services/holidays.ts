export interface Holiday {
  date: string
  title: string
}

const ICS_URL = 'https://www.1823.gov.hk/common/ical/gc/tc.ics'
const CACHE_KEY = 'ordue-hk-holidays-v1'
const CACHE_TTL = 12 * 60 * 60 * 1000

const FALLBACK: Holiday[] = [
  { date: '2026-01-01', title: '一月一日' },
  { date: '2026-02-17', title: '農曆年初一' },
  { date: '2026-02-18', title: '農曆年初二' },
  { date: '2026-02-19', title: '農曆年初三' },
  { date: '2026-04-03', title: '耶穌受難節' },
  { date: '2026-04-04', title: '耶穌受難節翌日' },
  { date: '2026-04-06', title: '清明節翌日' },
  { date: '2026-04-07', title: '復活節星期一翌日' },
  { date: '2026-05-01', title: '勞動節' },
  { date: '2026-05-25', title: '佛誕翌日' },
  { date: '2026-06-19', title: '端午節' },
  { date: '2026-07-01', title: '香港特別行政區成立紀念日' },
  { date: '2026-09-26', title: '中秋節翌日' },
  { date: '2026-10-01', title: '國慶日' },
  { date: '2026-10-19', title: '重陽節翌日' },
  { date: '2026-12-25', title: '聖誕節' },
  { date: '2026-12-26', title: '聖誕節後第一個周日' },
  { date: '2027-01-01', title: '一月一日' },
  { date: '2027-02-06', title: '農曆年初一' },
  { date: '2027-02-08', title: '農曆年初三' },
  { date: '2027-02-09', title: '農曆年初四' },
  { date: '2027-03-26', title: '耶穌受難節' },
  { date: '2027-03-27', title: '耶穌受難節翌日' },
  { date: '2027-03-29', title: '復活節星期一' },
  { date: '2027-04-05', title: '清明節' },
  { date: '2027-05-01', title: '勞動節' },
  { date: '2027-05-13', title: '佛誕' },
  { date: '2027-06-09', title: '端午節' },
  { date: '2027-07-01', title: '香港特別行政區成立紀念日' },
  { date: '2027-09-16', title: '中秋節翌日' },
  { date: '2027-10-01', title: '國慶日' },
  { date: '2027-10-08', title: '重陽節' },
  { date: '2027-12-25', title: '聖誕節' },
  { date: '2027-12-27', title: '聖誕節後第一個周日' },
]

const parseIcs = (text: string): Holiday[] => {
  const unfolded = text.replace(/\r?\n[ \t]/g, '')
  const blocks = unfolded.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g) ?? []
  return blocks
    .map((block) => {
      const date = block.match(/DTSTART(?:;VALUE=DATE)?:(\d{8})/)?.[1]
      const title = block.match(/SUMMARY:(.+)/)?.[1]?.trim()
      if (!date || !title) return null
      return {
        date: `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`,
        title,
      }
    })
    .filter((item): item is Holiday => Boolean(item))
}

const fromCache = (): Holiday[] | null => {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { fetchedAt: number; data: Holiday[] }
    if (!Array.isArray(parsed.data) || Date.now() - parsed.fetchedAt > CACHE_TTL) return null
    return parsed.data
  } catch {
    return null
  }
}

const saveCache = (data: Holiday[]) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), data }))
  } catch {
    // Cache is optional.
  }
}

const fetchIcs = async (url: string) => {
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const text = await response.text()
  if (!text.includes('BEGIN:VCALENDAR')) throw new Error('Invalid calendar')
  return parseIcs(text)
}

let memory: Holiday[] | null = null

export const loadHolidays = async (): Promise<Holiday[]> => {
  if (memory) return memory
  const cached = fromCache()
  if (cached) {
    memory = cached
    return cached
  }
  const sources = [
    '/api/holidays',
    `https://api.allorigins.win/raw?url=${encodeURIComponent(ICS_URL)}`,
  ]
  for (const source of sources) {
    try {
      const data = await fetchIcs(source)
      if (data.length) {
        memory = data
        saveCache(data)
        return data
      }
    } catch {
      // Try the next source.
    }
  }
  memory = FALLBACK
  return FALLBACK
}
