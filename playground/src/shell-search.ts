export interface SearchableComponent {
  name: string
  slug: string
  category: string
  description: string
  status: 'stable' | 'beta' | 'planned'
}

export interface SearchIndexItem<T extends SearchableComponent = SearchableComponent> {
  entry: T
  nameLower: string
  slugLower: string
  slugWords: string[]
  nameWords: string[]
  categoryEnLower: string
  categoryUkLower: string
  extraCategoriesLower: string[]
  descriptionEnLower: string
  descriptionUkLower: string
  combinedText: string
}

export interface SearchMatch<T extends SearchableComponent = SearchableComponent> {
  entry: T
  score: number
}

/**
 * Normalize text for cross-language search:
 * - NFKD + strip combining accents (French/Spanish/Polish/German diacritics)
 * - Fold special Latin letters (`ł` -> `l`, `ß` -> `ss`, `đ` -> `d`, `ø` -> `o`)
 * - Strip Arabic tashkeel/diacritics & tatweel (NFKD splits hamza and madda from their letter) and
 *   normalize Teh Marbuta, Alef Maksura and Alef Wasla
 */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '')
    .toLocaleLowerCase()
    .replace(/[ł]/g, 'l')
    .replace(/ß/g, 'ss')
    .replace(/[đ]/g, 'd')
    .replace(/[ø]/g, 'o')
    .replace(/ٱ/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim()
}

function splitWords(value: string): string[] {
  return normalizeSearchText(
    value
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/[-_/]+/g, ' '),
  )
    .split(/\s+/)
    .filter(Boolean)
}

export function buildSearchIndex<T extends SearchableComponent>(
  entries: readonly T[],
  localizedDescriptions: Readonly<Record<string, string>> = {},
  localizedCategories: Readonly<Record<string, string>> = {},
  extraCategoryMaps: readonly Readonly<Record<string, string>>[] = [],
): SearchIndexItem<T>[] {
  return entries.map((entry) => {
    const nameLower = normalizeSearchText(entry.name)
    const slugLower = normalizeSearchText(entry.slug)
    const categoryEnLower = normalizeSearchText(entry.category)
    const categoryUkLower = normalizeSearchText(localizedCategories[entry.category] ?? '')
    const extraCategoriesLower = [
      ...new Set(
        extraCategoryMaps
          .map(map => normalizeSearchText(map[entry.category] ?? ''))
          .filter(value => value && value !== categoryEnLower && value !== categoryUkLower),
      ),
    ]
    const descriptionEnLower = normalizeSearchText(entry.description)
    const descriptionUkLower = normalizeSearchText(localizedDescriptions[entry.description] ?? '')
    const combinedText = [
      nameLower,
      slugLower,
      categoryEnLower,
      categoryUkLower,
      ...extraCategoriesLower,
      descriptionEnLower,
      descriptionUkLower,
    ]
      .filter(Boolean)
      .join(' ')

    return {
      entry,
      nameLower,
      slugLower,
      slugWords: splitWords(entry.slug),
      nameWords: splitWords(entry.name),
      categoryEnLower,
      categoryUkLower,
      extraCategoriesLower,
      descriptionEnLower,
      descriptionUkLower,
      combinedText,
    }
  })
}

function categoryMatchScore(item: SearchIndexItem, query: string): number {
  const candidates = [item.categoryEnLower, item.categoryUkLower, ...item.extraCategoriesLower].filter(Boolean)
  for (const cat of candidates) {
    if (cat === query) return 420
  }
  for (const cat of candidates) {
    if (cat.startsWith(query)) return 360
  }
  for (const cat of candidates) {
    if (cat.includes(query)) return 300
  }
  return 0
}

function scoreSingleToken(item: SearchIndexItem, query: string): number {
  if (item.nameLower === query || item.slugLower === query) return 1000
  if (item.nameLower.startsWith(query) || item.slugLower.startsWith(query)) return 800
  if (item.nameWords.some((word) => word.startsWith(query)) || item.slugWords.some((word) => word.startsWith(query))) {
    return 650
  }
  if (item.nameLower.includes(query) || item.slugLower.includes(query)) return 500
  const catScore = categoryMatchScore(item, query)
  if (catScore > 0) return catScore
  if (item.descriptionEnLower.includes(query) || (item.descriptionUkLower && item.descriptionUkLower.includes(query))) {
    return 150
  }
  return 0
}

function scorePreparedQuery(item: SearchIndexItem, query: string, tokens: readonly string[]): number {
  const directScore = scoreSingleToken(item, query)
  if (directScore > 0) return directScore
  if (tokens.length <= 1) return 0

  let total = 0
  for (const token of tokens) {
    const tokenScore = scoreSingleToken(item, token)
    if (tokenScore === 0) return 0
    total += tokenScore
  }
  return Math.round(total / tokens.length)
}

export function scoreSearchItem(item: SearchIndexItem, rawQuery: string): number {
  const query = normalizeSearchText(rawQuery)
  if (!query) return 1

  const directScore = scoreSingleToken(item, query)
  if (directScore > 0) return directScore

  const tokens = query.split(/\s+/).filter(Boolean)
  if (tokens.length <= 1) return 0

  let total = 0
  for (const token of tokens) {
    const tokenScore = scoreSingleToken(item, token)
    if (tokenScore === 0) return 0
    total += tokenScore
  }
  return Math.round(total / tokens.length)
}

export function searchComponents<T extends SearchableComponent>(
  index: readonly SearchIndexItem<T>[],
  rawQuery: string,
): SearchMatch<T>[] {
  const query = normalizeSearchText(rawQuery)
  if (!query) {
    return index.map((item) => ({ entry: item.entry, score: 1 }))
  }

  const tokens = query.split(/\s+/).filter(Boolean)
  const matches: { match: SearchMatch<T>; order: number }[] = []
  for (let i = 0; i < index.length; i++) {
    const item = index[i]!
    const score = scorePreparedQuery(item, query, tokens)
    if (score > 0) {
      matches.push({ match: { entry: item.entry, score }, order: i })
    }
  }

  matches.sort((a, b) => b.match.score - a.match.score || a.order - b.order)
  return matches.map((item) => item.match)
}

let editPrev = new Int32Array(64)
let editCurr = new Int32Array(64)

function editDistance(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length

  const needed = b.length + 1
  if (needed > editPrev.length) {
    let capacity = editPrev.length
    while (capacity < needed) capacity *= 2
    editPrev = new Int32Array(capacity)
    editCurr = new Int32Array(capacity)
  }

  let prev = editPrev
  let curr = editCurr
  for (let j = 0; j <= b.length; j++) prev[j] = j

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i
    const aChar = a.charCodeAt(i - 1)
    for (let j = 1; j <= b.length; j++) {
      const cost = aChar === b.charCodeAt(j - 1) ? 0 : 1
      curr[j] = Math.min(prev[j]! + 1, curr[j - 1]! + 1, prev[j - 1]! + cost)
    }
    const swap = prev
    prev = curr
    curr = swap
  }
  return prev[b.length]!
}

export function suggestSimilarComponents<T extends SearchableComponent>(
  index: readonly SearchIndexItem<T>[],
  rawSlug: string,
  limit = 4,
): T[] {
  const query = normalizeSearchText(rawSlug).replace(/^\/+|\/+$/g, '')
  if (!query) return []

  const direct = searchComponents(index, query.replace(/[-_]+/g, ' '))
  if (direct.length >= limit) return direct.slice(0, limit).map((item) => item.entry)

  const seen = new Set(direct.map((item) => item.entry.slug))
  const results = direct.map((item) => item.entry)
  const matchableTokens = splitWords(query).filter((token) => token.length >= 2)
  const candidates: { entry: T; rank: number; order: number }[] = []

  for (let i = 0; i < index.length; i++) {
    const item = index[i]!
    if (seen.has(item.entry.slug)) continue

    let tokenHits = 0
    for (const token of matchableTokens) {
      if (item.slugLower.includes(token) || item.nameLower.includes(token)) tokenHits++
    }

    const maxLen = Math.max(query.length, Math.min(item.slugLower.length, item.nameLower.length))
    const threshold = Math.max(2, Math.floor(maxLen * 0.45))
    const slugLenDiff = Math.abs(query.length - item.slugLower.length)
    const nameLenDiff = Math.abs(query.length - item.nameLower.length)

    if (tokenHits === 0) {
      if (slugLenDiff > threshold && nameLenDiff > threshold) continue
      let bestDist = Infinity
      if (slugLenDiff <= threshold) {
        bestDist = editDistance(query, item.slugLower)
      }
      if (item.nameLower !== item.slugLower && nameLenDiff <= threshold && nameLenDiff < bestDist) {
        bestDist = Math.min(bestDist, editDistance(query, item.nameLower))
      }
      if (bestDist <= threshold) {
        candidates.push({ entry: item.entry, rank: -bestDist * 10, order: i })
      }
      continue
    }

    let bestDist = editDistance(query, item.slugLower)
    if (item.nameLower !== item.slugLower && nameLenDiff < bestDist) {
      bestDist = Math.min(bestDist, editDistance(query, item.nameLower))
    }
    const rank = tokenHits * 100 - bestDist * 10
    candidates.push({ entry: item.entry, rank, order: i })
  }

  candidates.sort((a, b) => b.rank - a.rank || a.order - b.order)
  for (const candidate of candidates) {
    if (results.length >= limit) break
    results.push(candidate.entry)
  }
  return results
}
