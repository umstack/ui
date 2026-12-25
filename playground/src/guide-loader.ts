import guides from 'virtual:umstack-guides'
import {
  buildGuideSearchIndex,
  parseGuideDocument,
  type GuideDocument,
  type GuideSearchEntry,
} from './guide-search'
import { getLocale, type Locale } from './i18n'

// The build decides which guides are public and what visitors read of them: see `playground/public-docs.ts`.
const documents: GuideDocument[] = []
for (const { path, markdown } of guides) {
  const parsed = parseGuideDocument(path, markdown)
  if (parsed) documents.push(parsed)
}

documents.sort((a, b) => {
  if (a.group !== b.group) return a.group === 'core' ? -1 : 1
  return a.title.localeCompare(b.title)
})

const documentsById = new Map<string, GuideDocument>(documents.map(doc => [doc.id, doc]))
const knownGuideIds = new Set<string>(documents.map(doc => doc.id))
let searchIndex: { locale: Locale; entries: GuideSearchEntry[] } | undefined

export function getAllGuides(): readonly GuideDocument[] {
  return documents
}

export function getGuideById(id: string): GuideDocument | undefined {
  return documentsById.get(id) ?? documentsById.get(id.toLowerCase())
}

export function getKnownGuideIds(): ReadonlySet<string> {
  return knownGuideIds
}

export function getGuideSearchIndex(): readonly GuideSearchEntry[] {
  const locale = getLocale()
  if (searchIndex?.locale !== locale) searchIndex = { locale, entries: buildGuideSearchIndex(documents) }
  return searchIndex.entries
}
