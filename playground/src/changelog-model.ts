import type { ComponentEntry } from './registry'

export type ChangeBump = 'major' | 'minor' | 'patch' | 'none'

export interface ChangeRecord {
  readonly id: string
  readonly release: string // 'unreleased' or semver like '0.1.0'
  readonly source: 'changeset' | 'changelog'
  readonly filename?: string
  readonly bump: ChangeBump
  readonly breaking: boolean
  readonly packages: readonly string[]
  readonly summary: string
  readonly componentSlugs: readonly string[]
}

export interface ComponentChangeGroup {
  readonly slug: string
  readonly name: string
  readonly category: string
  readonly changes: readonly ChangeRecord[]
}

const SLUG_SYNONYMS: Readonly<Record<string, readonly string[]>> = {
  'scroll-area': ['scrollshadow', 'scroll-shadow'],
  breadcrumb: ['breadcrumbs'],
  list: ['listbox'],
  'file-upload': ['upload'],
  kanban: ['kanban-board', 'kanbanboard'],
  'line-chart': ['linechart', 'charts'],
  'bar-chart': ['barchart', 'charts'],
  'donut-chart': ['donutchart', 'charts'],
  'calendar-heatmap': ['calendarheatmap', 'heatmaps'],
  heatmap: ['heatmaps'],
  'chat-message': ['chatmessagelist', 'chatmessage'],
  'product-tour': ['producttour', 'featurehint', 'feature-hint'],
  'feature-hint': ['featurehint'],
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9-]+/g, '')
}

function buildMatchers(entries: readonly Pick<ComponentEntry, 'slug' | 'name'>[]) {
  return entries.map(entry => {
    const terms = new Set<string>([
      entry.slug.toLowerCase(),
      entry.name.toLowerCase(),
      entry.name.replace(/\s+/g, '').toLowerCase(),
    ])
    const extra = SLUG_SYNONYMS[entry.slug]
    if (extra) {
      for (const alias of extra) terms.add(alias.toLowerCase())
    }
    // Avoid matching ultra-short generic words like "tag" or "form" inside unrelated words; use word boundaries.
    const patterns = [...terms]
      .filter(term => term.length >= 3)
      .map(term => new RegExp(`(?<![a-z0-9-])${escapeRegExp(term)}(?![a-z0-9-])`, 'i'))
    return { slug: entry.slug, patterns }
  })
}

export function matchComponentsInChange(
  text: string,
  filename: string | undefined,
  entries: readonly Pick<ComponentEntry, 'slug' | 'name'>[],
): string[] {
  const stem = filename ? filename.replace(/^.*\//, '').replace(/\.md$/i, '') : ''
  const combined = `${stem} ${text}`
  const matchers = buildMatchers(entries)
  const matched: string[] = []

  // Avoid false positives for very common prose words ("list", "form", "link", "code", "image", "user", "table", "menu", "card", "alert")
  // unless they appear as backticked identifiers, PascalCase component names, or in the filename stem.
  const genericSlugs = new Set([
    'form', 'input', 'select', 'list', 'link', 'code', 'image', 'user',
    'table', 'menu', 'card', 'alert', 'badge', 'tag', 'counter', 'radio',
    'switch', 'grid', 'stack', 'container', 'divider', 'spacer', 'hooks',
  ])

  const stemNorm = normalizeToken(stem)

  for (const entry of entries) {
    const matcher = matchers.find(item => item.slug === entry.slug)!
    const slugLower = entry.slug.toLowerCase()
    const inStem = stemNorm === slugLower || stemNorm.includes(slugLower)
    if (inStem) {
      matched.push(entry.slug)
      continue
    }

    if (genericSlugs.has(slugLower)) {
      // Require backticked name/slug or exact PascalCase mention in prose.
      const backticked = new RegExp('`(?:' + escapeRegExp(entry.name) + '|' + escapeRegExp(entry.slug) + '|um-' + escapeRegExp(entry.slug) + ')`', 'i')
      const pascal = new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(entry.name)}(?![A-Za-z0-9])`)
      if (backticked.test(text) || (entry.name.length >= 4 && pascal.test(text))) {
        matched.push(entry.slug)
      }
      continue
    }

    if (matcher.patterns.some(pattern => pattern.test(combined))) {
      matched.push(entry.slug)
    }
  }

  return matched
}

function highestBump(bumps: readonly ChangeBump[]): ChangeBump {
  if (bumps.includes('major')) return 'major'
  if (bumps.includes('minor')) return 'minor'
  if (bumps.includes('patch')) return 'patch'
  return 'none'
}

export function parseChangeset(
  filename: string,
  rawMarkdown: string,
  entries: readonly Pick<ComponentEntry, 'slug' | 'name'>[],
): ChangeRecord | null {
  const cleanName = filename.replace(/^.*\//, '')
  if (cleanName.toLowerCase() === 'readme.md') return null

  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(rawMarkdown.trim())
  const frontmatter = match?.[1] ?? ''
  const body = (match?.[2] ?? rawMarkdown).trim()

  const packages: string[] = []
  const bumps: ChangeBump[] = []
  for (const line of frontmatter.split(/\r?\n/)) {
    const pkgMatch = /^\s*["']?([^"':\s]+)["']?\s*:\s*(major|minor|patch)\s*$/i.exec(line)
    if (pkgMatch?.[1] && pkgMatch[2]) {
      packages.push(pkgMatch[1])
      bumps.push(pkgMatch[2].toLowerCase() as ChangeBump)
    }
  }

  const summary = body.replace(/\s+/g, ' ').trim()
  if (!summary && packages.length === 0) return null

  const bump = highestBump(bumps)
  const breaking = bump === 'major' || /\*\*breaking:?\*\*/i.test(summary)
  const componentSlugs = matchComponentsInChange(summary, cleanName, entries)

  return {
    id: `changeset:${cleanName}`,
    release: 'unreleased',
    source: 'changeset',
    filename: cleanName,
    bump,
    breaking,
    packages,
    summary: summary || cleanName.replace(/\.md$/i, ''),
    componentSlugs,
  }
}

export function parseChangelogMarkdown(
  rawChangelog: string,
  entries: readonly Pick<ComponentEntry, 'slug' | 'name'>[],
): ChangeRecord[] {
  const records: ChangeRecord[] = []
  const sections = rawChangelog.split(/^##\s+/m).slice(1)

  for (const section of sections) {
    const firstNewline = section.indexOf('\n')
    const heading = (firstNewline === -1 ? section : section.slice(0, firstNewline)).trim()
    const release = heading.split(/\s+/)[0] || heading
    const body = firstNewline === -1 ? '' : section.slice(firstNewline + 1)

    // Group bullet lines (including wrapped continuation lines).
    const bullets: string[] = []
    let current = ''
    for (const line of body.split(/\r?\n/)) {
      if (/^\s*[-*]\s+/.test(line)) {
        if (current) bullets.push(current)
        current = line.replace(/^\s*[-*]\s+/, '').trim()
      } else if (current && /^\s+\S/.test(line)) {
        current = `${current} ${line.trim()}`
      } else if (!line.trim()) {
        if (current) {
          bullets.push(current)
          current = ''
        }
      }
    }
    if (current) bullets.push(current)

    bullets.forEach((bullet, index) => {
      const scopeMatch = /^\*\*([^*:]+):\*\*\s*(.*)$/.exec(bullet)
      const packages = scopeMatch?.[1]
        ? scopeMatch[1].split(',').map(part => `@umstack/${part.trim()}`)
        : []
      const summary = (scopeMatch?.[2] ?? bullet).replace(/\s+/g, ' ').trim()
      const breaking = /\*\*breaking:?\*\*/i.test(bullet)
      const componentSlugs = matchComponentsInChange(summary, undefined, entries)
      records.push({
        id: `changelog:${release}:${index}`,
        release,
        source: 'changelog',
        bump: breaking ? 'major' : 'minor',
        breaking,
        packages,
        summary,
        componentSlugs,
      })
    })
  }

  return records
}

export function groupChangesByComponent(
  records: readonly ChangeRecord[],
  entries: readonly Pick<ComponentEntry, 'slug' | 'name' | 'category'>[],
): { components: ComponentChangeGroup[]; workspace: ChangeRecord[] } {
  const bySlug = new Map<string, ChangeRecord[]>()
  const workspace: ChangeRecord[] = []

  for (const record of records) {
    if (record.componentSlugs.length === 0) {
      workspace.push(record)
      continue
    }
    for (const slug of record.componentSlugs) {
      const list = bySlug.get(slug)
      if (list) list.push(record)
      else bySlug.set(slug, [record])
    }
  }

  const components: ComponentChangeGroup[] = []
  for (const entry of entries) {
    const changes = bySlug.get(entry.slug)
    if (changes && changes.length > 0) {
      components.push({
        slug: entry.slug,
        name: entry.name,
        category: entry.category,
        changes,
      })
    }
  }

  return { components, workspace }
}

export interface ChangeFilter {
  readonly slug?: string
  readonly release?: string
  readonly query?: string
  readonly breakingOnly?: boolean
}

export function filterChanges(
  records: readonly ChangeRecord[],
  filter: ChangeFilter,
): ChangeRecord[] {
  const q = (filter.query ?? '').trim().toLocaleLowerCase()
  return records.filter(record => {
    if (filter.slug && filter.slug !== 'all') {
      if (filter.slug === '_workspace') {
        if (record.componentSlugs.length > 0) return false
      } else if (!record.componentSlugs.includes(filter.slug)) {
        return false
      }
    }
    if (filter.release && filter.release !== 'all' && record.release !== filter.release) {
      return false
    }
    if (filter.breakingOnly && !record.breaking) {
      return false
    }
    if (q) {
      const haystack = `${record.summary} ${record.release} ${record.packages.join(' ')} ${record.componentSlugs.join(' ')}`.toLocaleLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })
}
