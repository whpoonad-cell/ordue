export interface CategoryPaletteColor {
  name: string
  color: string
  soft: string
}

export const CATEGORY_PALETTE: CategoryPaletteColor[] = [
  { name: '焦橙', color: '#C45C26', soft: '#F8EDE6' },
  { name: '赭紅', color: '#A53D2F', soft: '#F7E8E4' },
  { name: '胡桃', color: '#6D4F3A', soft: '#F1E9E2' },
  { name: '霧綠', color: '#586B58', soft: '#EAF0E8' },
  { name: '午夜', color: '#2C3540', soft: '#E9EDF0' },
  { name: '砂金', color: '#94703A', soft: '#F4EEDF' },
]

export const nextCategoryColor = (map: Record<string, number>) => {
  const used = new Set(Object.values(map).map((value) => value % CATEGORY_PALETTE.length))
  for (let index = 0; index < CATEGORY_PALETTE.length; index += 1) {
    if (!used.has(index)) return index
  }
  return Object.keys(map).length % CATEGORY_PALETTE.length
}

export const categoryPalette = (name: string, map: Record<string, number>) => {
  let index = map[name]
  if (typeof index !== 'number') {
    let hash = 0
    for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0
    index = hash % CATEGORY_PALETTE.length
  }
  return CATEGORY_PALETTE[index % CATEGORY_PALETTE.length] ?? CATEGORY_PALETTE[0]
}


export const assignCategoryColor = (
  map: Record<string, number>,
  category: string,
): Record<string, number> => {
  if (!category || typeof map[category] === 'number') return map
  return { ...map, [category]: nextCategoryColor(map) }
}
