import {
  buildGuideSearchIndex,
  parseGuideDocument,
  type GuideDocument,
  type GuideSearchEntry,
} from './guide-search'

const rawGuideModules = import.meta.glob<string>(
  ['../../docs/*.md', '../../docs/components/*.md'],
  { query: '?raw', import: 'default', eager: true },
)

const documents: GuideDocument[] = []
for (const [path, markdown] of Object.entries(rawGuideModules)) {
  const parsed = parseGuideDocument(path, markdown)
  if (parsed) documents.push(parsed)
}

documents.sort((a, b) => {
  if (a.group !== b.group) return a.group === 'core' ? -1 : 1
  return a.title.localeCompare(b.title)
})

const documentsById = new Map<string, GuideDocument>(documents.map(doc => [doc.id, doc]))
const knownGuideIds = new Set<string>(documents.map(doc => doc.id))
const guideSearchIndex: GuideSearchEntry[] = buildGuideSearchIndex(documents)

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
  return guideSearchIndex
}
