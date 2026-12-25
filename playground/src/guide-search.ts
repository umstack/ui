import { createSectionSlugger } from './section-anchors'

export interface GuideDocument {
  readonly id: string
  readonly path: string
  readonly group: 'core' | 'component'
  readonly title: string
  readonly summary: string
  readonly markdown: string
}

export interface BuiltInDocsPage {
  readonly route: string
  readonly titleEn: string
  readonly titleUk: string
  readonly summaryEn: string
  readonly summaryUk: string
  readonly keywords: readonly string[]
}

export interface GuideSearchEntry {
  readonly id: string
  readonly kind: 'page' | 'guide'
  readonly route: string
  readonly titleEn: string
  readonly titleUk?: string
  readonly sectionHeading?: string
  readonly sectionId?: string
  readonly guideId?: string
  readonly bodyText: string
  readonly searchTitleLower: string
  readonly searchHeadingLower: string
  readonly searchBodyLower: string
  readonly searchKeywordsLower: string
}

export interface GuideSearchMatch {
  readonly item: GuideSearchEntry
  readonly score: number
  readonly excerpt: string
}

export const BUILTIN_DOCS_PAGES: readonly BuiltInDocsPage[] = [
  {
    route: 'getting-started',
    titleEn: 'Getting started',
    titleUk: 'Початок роботи',
    summaryEn: 'Install an adapter, load shared CSS and theme tokens, connect MCP, and run the CLI.',
    summaryUk: 'Встановіть адаптер, підключіть спільний CSS і токени теми, налаштуйте MCP та CLI.',
    keywords: ['install', 'setup', 'css', 'mcp', 'cli', 'skills', 'pnpm', 'встановлення', 'налаштування', 'стилі'],
  },
  {
    route: 'theme-builder',
    titleEn: 'Theme builder',
    titleUk: 'Конструктор теми',
    summaryEn: 'Tune --um-* colours, contrast, corner radius, and font family for light and dark themes.',
    summaryUk: 'Налаштуйте кольори --um-*, контрастність, заокруглення та шрифт для світлої й темної тем.',
    keywords: ['theme', 'tokens', 'contrast', 'wcag', 'colors', 'radius', 'font', 'тема', 'кольори', 'контраст'],
  },
  {
    route: 'which-component',
    titleEn: 'Which component do I need?',
    titleUk: 'Який компонент мені потрібен?',
    summaryEn: 'Answer a few plain questions to pick the right umstack component for your task.',
    summaryUk: 'Дайте відповідь на кілька простих запитань, щоб підібрати потрібний компонент umstack.',
    keywords: ['chooser', 'wizard', 'decision', 'pick', 'choose', 'help', 'вибір', 'підбір', 'порада'],
  },
  {
    route: 'changelog',
    titleEn: 'Changes by component',
    titleUk: 'Зміни за компонентами',
    summaryEn: 'Browse unreleased changesets and released versions grouped by component or release.',
    summaryUk: 'Переглядайте неопубліковані зміни та випущені версії, згруповані за компонентами або релізами.',
    keywords: ['changelog', 'changes', 'changeset', 'releases', 'breaking', 'history', 'зміни', 'релізи', 'історія'],
  },
  {
    route: 'migration',
    titleEn: 'Migrate from HeroUI & React Aria',
    titleUk: 'Перехід із HeroUI та React Aria',
    summaryEn: 'Component mappings, prop renames, native HTML differences, and before/after examples from HeroUI and React Aria Components.',
    summaryUk: 'Відповідність компонентів, перейменування властивостей, відмінності нативного HTML та приклади переходу з HeroUI і React Aria Components.',
    keywords: ['migration', 'heroui', 'nextui', 'react-aria', 'rac', 'onPress', 'isDisabled', 'перехід', 'міграція'],
  },
  {
    route: 'real-apps',
    titleEn: 'In real apps',
    titleUk: 'У реальних застосунках',
    summaryEn: 'Real-application screenshot slots with invented mockups and the owner capture checklist.',
    summaryUk: 'Місця для знімків із реальних застосунків із вигаданими прикладами та списком знімків.',
    keywords: ['screenshots', 'pictures', 'real apps', 'examples', 'showcase', 'знімки', 'скріншоти', 'застосунки'],
  },
  {
    route: 'frameworks-compare',
    titleEn: 'Same screen in 7 frameworks',
    titleUk: 'Один екран у 7 фреймворках',
    summaryEn: 'Compare the same live interactive form screen across Web Components, Remix 3, React, Vue, Svelte, Solid, and Angular.',
    summaryUk: 'Порівняйте однаковий інтерактивний екран форми у Web Components, Remix 3, React, Vue, Svelte, Solid та Angular.',
    keywords: ['frameworks', 'compare', 'seven', 'web', 'remix', 'react', 'vue', 'svelte', 'solid', 'angular', 'фреймворки', 'порівняння'],
  },
  {
    route: 'guides',
    titleEn: 'All guides',
    titleUk: 'Усі посібники',
    summaryEn: 'Browse and search every architecture, accessibility, native HTML, hooks, and component contract guide.',
    summaryUk: 'Переглядайте та шукайте в усіх посібниках з архітектури, доступності, нативного HTML, хуків і контрактів.',
    keywords: ['guides', 'docs', 'documentation', 'contracts', 'accessibility', 'hooks', 'посібники', 'документація'],
  },
]

function normalize(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase().trim()
}

export function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/^<!--[\s\S]*?-->/gm, ' ')
    .replace(/```[\w-]*\n([\s\S]*?)```/g, ' $1 ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/\|/g, ' ')
    .replace(/[*_~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function extractGuideTitle(markdown: string, fallbackId: string): string {
  const heading = /^#\s+(.+)$/m.exec(markdown)
  if (heading?.[1]) return stripMarkdown(heading[1])
  return fallbackId
    .split(/[-_/]+/)
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function extractGuideSummary(markdown: string): string {
  const withoutComments = markdown.replace(/^<!--[\s\S]*?-->\s*/gm, '')
  const lines = withoutComments.split('\n')
  const paragraph: string[] = []
  let inFence = false
  for (const raw of lines) {
    const trimmed = raw.trim()
    if (trimmed.startsWith('```')) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    if (!trimmed) {
      if (paragraph.length > 0) break
      continue
    }
    if (trimmed.startsWith('#') || trimmed.startsWith('|') || trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (paragraph.length > 0) break
      continue
    }
    paragraph.push(trimmed)
  }
  const plain = stripMarkdown(paragraph.join(' '))
  return plain.length > 180 ? `${plain.slice(0, 177).trimEnd()}…` : plain
}

export function guideIdFromPath(path: string): { id: string; group: 'core' | 'component' } | null {
  const normalized = path.replace(/\\/g, '/')
  const compGuide = /\/docs\/components\/([^/]+)\.md$/i.exec(normalized)
  if (compGuide?.[1]) {
    const stem = compGuide[1].toLowerCase()
    if (stem === 'agents' || stem === 'claude') return null
    return { id: `components-${stem}`, group: 'component' }
  }
  const rootGuide = /\/docs\/([^/]+)\.md$/i.exec(normalized)
  if (rootGuide?.[1]) {
    const stem = rootGuide[1].toLowerCase()
    if (stem === 'agents' || stem === 'claude') return null
    return { id: stem, group: 'core' }
  }
  return null
}

export function parseGuideDocument(path: string, markdown: string): GuideDocument | null {
  const meta = guideIdFromPath(path)
  if (!meta) return null
  return {
    id: meta.id,
    path,
    group: meta.group,
    title: extractGuideTitle(markdown, meta.id),
    summary: extractGuideSummary(markdown),
    markdown,
  }
}

export interface ParsedGuideSection {
  readonly sectionId: string
  readonly heading: string
  readonly level: number
  readonly plainText: string
}

export function splitGuideSections(markdown: string): ParsedGuideSection[] {
  const slugger = createSectionSlugger()
  const lines = markdown.split('\n')
  const sections: { sectionId: string; heading: string; level: number; lines: string[] }[] = []
  let current = { sectionId: '', heading: '', level: 1, lines: [] as string[] }
  let inFence = false

  for (const line of lines) {
    const trimmed = line.trim()
    if (trimmed.startsWith('```')) {
      inFence = !inFence
      current.lines.push(line)
      continue
    }
    if (!inFence) {
      const headingMatch = /^(#{2,3})\s+(.+)$/.exec(trimmed)
      if (headingMatch?.[1] && headingMatch[2]) {
        if (current.lines.length > 0 || current.heading) sections.push(current)
        const headingText = stripMarkdown(headingMatch[2])
        const sectionId = slugger(headingText, 'section')
        current = { sectionId, heading: headingText, level: headingMatch[1].length, lines: [] }
        continue
      }
      if (/^#\s+/.test(trimmed) && !current.heading) {
        continue
      }
    }
    current.lines.push(line)
  }
  if (current.lines.length > 0 || current.heading) sections.push(current)

  return sections
    .map(sec => ({
      sectionId: sec.sectionId,
      heading: sec.heading,
      level: sec.level,
      plainText: stripMarkdown(sec.lines.join('\n')),
    }))
    .filter(sec => sec.heading.length > 0 || sec.plainText.length > 0)
}

export function buildGuideSearchIndex(
  documents: readonly GuideDocument[],
  pages: readonly BuiltInDocsPage[] = BUILTIN_DOCS_PAGES,
): GuideSearchEntry[] {
  const entries: GuideSearchEntry[] = []

  for (const page of pages) {
    const combinedBody = `${page.summaryEn} ${page.summaryUk}`
    entries.push({
      id: `page:${page.route}`,
      kind: 'page',
      route: page.route,
      titleEn: page.titleEn,
      titleUk: page.titleUk,
      bodyText: page.summaryEn,
      searchTitleLower: normalize(`${page.titleEn} ${page.titleUk}`),
      searchHeadingLower: '',
      searchBodyLower: normalize(combinedBody),
      searchKeywordsLower: normalize(page.keywords.join(' ')),
    })
  }

  for (const doc of documents) {
    const sections = splitGuideSections(doc.markdown)
    if (sections.length === 0) {
      entries.push({
        id: `guide:${doc.id}`,
        kind: 'guide',
        guideId: doc.id,
        route: `guide/${doc.id}`,
        titleEn: doc.title,
        bodyText: doc.summary,
        searchTitleLower: normalize(doc.title),
        searchHeadingLower: '',
        searchBodyLower: normalize(doc.summary),
        searchKeywordsLower: normalize(doc.id.replace(/-/g, ' ')),
      })
      continue
    }

    for (const section of sections) {
      const route = section.sectionId ? `guide/${doc.id}/${section.sectionId}` : `guide/${doc.id}`
      entries.push({
        id: `guide:${doc.id}:${section.sectionId || 'intro'}`,
        kind: 'guide',
        guideId: doc.id,
        route,
        titleEn: doc.title,
        sectionHeading: section.heading || undefined,
        sectionId: section.sectionId || undefined,
        bodyText: section.plainText,
        searchTitleLower: normalize(doc.title),
        searchHeadingLower: normalize(section.heading),
        searchBodyLower: normalize(section.plainText),
        searchKeywordsLower: normalize(doc.id.replace(/-/g, ' ')),
      })
    }
  }

  return entries
}

function scoreGuideToken(entry: GuideSearchEntry, token: string): number {
  if (entry.searchTitleLower === token || entry.searchHeadingLower === token) return 480
  if (entry.searchTitleLower.includes(token)) return 360
  if (entry.searchHeadingLower.includes(token)) return 320
  if (entry.searchKeywordsLower.includes(token)) return 260
  if (entry.searchBodyLower.includes(token)) return 140
  return 0
}

export function buildMatchExcerpt(text: string, rawQuery: string, maxLength = 128): string {
  const clean = text.trim()
  if (!clean) return ''
  if (clean.length <= maxLength) return clean

  const lower = clean.toLocaleLowerCase()
  const tokens = normalize(rawQuery).split(/\s+/).filter(Boolean)
  let hit = -1
  for (const token of tokens) {
    const idx = lower.indexOf(token)
    if (idx !== -1 && (hit === -1 || idx < hit)) hit = idx
  }

  if (hit === -1 || hit < 36) {
    return `${clean.slice(0, maxLength - 1).trimEnd()}…`
  }

  const start = Math.max(0, hit - 36)
  const end = Math.min(clean.length, start + maxLength)
  const prefix = start > 0 ? '…' : ''
  const suffix = end < clean.length ? '…' : ''
  return `${prefix}${clean.slice(start, end).trim()}${suffix}`
}

export function searchGuides(
  index: readonly GuideSearchEntry[],
  rawQuery: string,
  limit = 12,
): GuideSearchMatch[] {
  const query = normalize(rawQuery)
  if (!query) return []

  const tokens = query.split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return []

  const matches: { match: GuideSearchMatch; order: number }[] = []
  for (let i = 0; i < index.length; i++) {
    const item = index[i]!
    let score = 0
    if (tokens.length === 1) {
      score = scoreGuideToken(item, tokens[0]!)
    } else {
      let total = 0
      let allMatched = true
      for (const token of tokens) {
        const tokenScore = scoreGuideToken(item, token)
        if (tokenScore === 0) {
          allMatched = false
          break
        }
        total += tokenScore
      }
      if (allMatched) {
        score = Math.round(total / tokens.length)
        if (item.searchBodyLower.includes(query) || item.searchHeadingLower.includes(query)) {
          score += 60
        }
      }
    }

    if (score > 0) {
      // Built-in interactive pages get a small boost when directly matched.
      if (item.kind === 'page') score += 40
      matches.push({
        match: {
          item,
          score,
          excerpt: buildMatchExcerpt(item.bodyText, query),
        },
        order: i,
      })
    }
  }

  matches.sort((a, b) => b.match.score - a.match.score || a.order - b.order)

  // Avoid flooding results with 10 sections from the same guide; allow at most 2 per guide.
  const perGuideCount = new Map<string, number>()
  const deduped: GuideSearchMatch[] = []
  for (const { match } of matches) {
    if (deduped.length >= limit) break
    const key = match.item.guideId ?? match.item.id
    const count = perGuideCount.get(key) ?? 0
    if (count >= 2) continue
    perGuideCount.set(key, count + 1)
    deduped.push(match)
  }

  return deduped
}

export function resolveMarkdownHref(rawHref: string, currentGuidePath: string, knownGuideIds: ReadonlySet<string>): string | null {
  const href = rawHref.trim()
  if (!href) return null
  if (/^(javascript|data|vbscript):/i.test(href)) return null
  if (/^https?:\/\//i.test(href)) return href
  if (href.startsWith('#')) return null

  const [pathPart = '', hashPart = ''] = href.split('#')
  if (!pathPart.endsWith('.md')) return null

  const normalizedCurrent = currentGuidePath.replace(/\\/g, '/')
  const baseDir = normalizedCurrent.slice(0, normalizedCurrent.lastIndexOf('/') + 1)
  const segments = `${baseDir}${pathPart}`.split('/')
  const resolved: string[] = []
  for (const segment of segments) {
    if (!segment || segment === '.') continue
    if (segment === '..') resolved.pop()
    else resolved.push(segment)
  }
  const targetPath = `/${resolved.join('/')}`
  const meta = guideIdFromPath(targetPath)
  if (!meta || !knownGuideIds.has(meta.id)) return null
  return hashPart ? `#guide/${meta.id}/${hashPart}` : `#guide/${meta.id}`
}
