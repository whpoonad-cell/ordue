export interface DailyQuote {
  day: string
  english: string
  quote: string
  note: string
  short: string
}

export const DAILY_QUOTES: DailyQuote[] = [
  {
    day: '星期日',
    english: 'SUNDAY',
    quote: '星期天留一點空白，讓下週的你謝謝今天的你。',
    note: '不用急著把週末填滿，留白也是準備的一部分。',
    short: '留一點空白，下週的你會謝謝今天。',
  },
  {
    day: '星期一',
    english: 'MONDAY',
    quote: '星期一有點辛苦是正常的。先完成一件小事，讓今天不是空白。',
    note: '不必一次進入全速狀態，先找到第一個可以前進的動作。',
    short: '星期一不用英勇，只要開始就好。',
  },
  {
    day: '星期二',
    english: 'TUESDAY',
    quote: '星期二沒有週一的慌張，也沒有週五的鬆懈，正好用來安靜推進。',
    note: '進度通常在沒有掌声的日子裡，悄悄長出來。',
    short: '沒有掌声的日子，進度正在悄悄長大。',
  },
  {
    day: '星期三',
    english: 'WEDNESDAY',
    quote: '星期三是一週的屋脊。站穩一點，兩邊都還來得及。',
    note: '回頭看已完成的事，再決定剩下兩天要把力氣放在哪裡。',
    short: '站穩週三，兩邊都還來得及。',
  },
  {
    day: '星期四',
    english: 'THURSDAY',
    quote: '星期四開始有點累了。把最重要的事收好，其他可以明天再說。',
    note: '疲憊不是失敗，是提醒你把力氣留給真正重要的地方。',
    short: '累了就收好最重要的事，明天再繼續。',
  },
  {
    day: '星期五',
    english: 'FRIDAY',
    quote: '星期五適合收尾。完成一件，就替這一週留一個乾淨的句點。',
    note: '不用把每件事做完，完成一件也值得好好收下。',
    short: '替這一週，留一個乾淨的句點。',
  },
  {
    day: '星期六',
    english: 'SATURDAY',
    quote: '星期六可以慢一點。休息不是偷懶，是把電充回來。',
    note: '今天不急著證明什麼，好好吃飯、好好睡覺，也是一種完成。',
    short: '慢一點也沒關係，把電充回來。',
  },
]

export const dailyQuote = (date = new Date()) => DAILY_QUOTES[date.getDay()]
