import type { ComponentEntry } from './registry'

export type ChangeBump = 'major' | 'minor' | 'patch' | 'none'

export interface ChangeRecord {
  readonly id: string
  readonly release: string // 'unreleased' or semver like '0.1.0'
  readonly source: 'changeset' | 'changelog'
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

const TOOL_PACKAGES = new Set(['@umstack/cli', '@umstack/mcp', '@umstack/oxlint-plugin'])

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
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
  entries: readonly Pick<ComponentEntry, 'slug' | 'name'>[],
  packages: readonly string[] = [],
): string[] {
  // A note about the CLI or the lint rules can name a component without changing it.
  if (packages.length > 0 && packages.every(name => TOOL_PACKAGES.has(name))) return []
  const matchers = buildMatchers(entries)
  const matched: string[] = []

  // Avoid false positives for very common prose words ("list", "form", "link", "code", "image", "user", "table", "menu", "card", "alert")
  // unless they appear as backticked identifiers or PascalCase component names.
  const genericSlugs = new Set([
    'form', 'input', 'select', 'list', 'link', 'code', 'image', 'user',
    'table', 'menu', 'card', 'alert', 'badge', 'tag', 'counter', 'radio',
    'switch', 'grid', 'stack', 'container', 'divider', 'spacer', 'hooks',
  ])

  for (const entry of entries) {
    const matcher = matchers.find(item => item.slug === entry.slug)!
    const slugLower = entry.slug.toLowerCase()
    if (genericSlugs.has(slugLower)) {
      // Require backticked name/slug or exact PascalCase mention in prose.
      const backticked = new RegExp('`(?:' + escapeRegExp(entry.name) + '|' + escapeRegExp(entry.slug) + '|um-' + escapeRegExp(entry.slug) + ')`', 'i')
      const pascal = new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(entry.name)}(?![A-Za-z0-9])`)
      if (backticked.test(text) || (entry.name.length >= 4 && pascal.test(text))) {
        matched.push(entry.slug)
      }
      continue
    }

    if (matcher.patterns.some(pattern => pattern.test(text))) {
      matched.push(entry.slug)
    }
  }

  return matched
}

const BREAKING = /\*\*breaking(?::\*\*|\*\*)/i

function highestBump(bumps: readonly ChangeBump[]): ChangeBump {
  if (bumps.includes('major')) return 'major'
  if (bumps.includes('minor')) return 'minor'
  if (bumps.includes('patch')) return 'patch'
  return 'none'
}

export function parseChangeset(
  id: string,
  rawMarkdown: string,
  entries: readonly Pick<ComponentEntry, 'slug' | 'name'>[],
): ChangeRecord | null {
  const match = /^---\r?\n((?:(?!---).*\r?\n)*)---\r?\n?([\s\S]*)$/.exec(rawMarkdown.trim())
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
  // An empty note records a change that users do not notice.
  if (!summary) return null

  const bump = highestBump(bumps)
  const breaking = bump === 'major' || BREAKING.test(summary)
  const componentSlugs = matchComponentsInChange(summary, entries, packages)

  return {
    id: `changeset:${id}`,
    release: 'unreleased',
    source: 'changeset',
    bump,
    breaking,
    packages,
    summary,
    componentSlugs,
  }
}

const HEADING_BUMPS: Readonly<Record<string, ChangeBump>> = {
  'breaking changes': 'major',
  'features and changes': 'minor',
  fixes: 'patch',
}

/** Name in the changelog of a change to every package. */
export const ALL_PACKAGES = 'all packages'

/** Reads the sections that `scripts/release-notes.mjs` writes: `## version`, `### kind`, `- **packages:** note`. */
export function parseChangelogMarkdown(
  rawChangelog: string,
  entries: readonly Pick<ComponentEntry, 'slug' | 'name'>[],
): ChangeRecord[] {
  const records: ChangeRecord[] = []

  for (const section of rawChangelog.split(/^## /m).slice(1)) {
    const [heading = '', ...lines] = section.split(/\r?\n/)
    const release = heading.trim().split(/\s+/)[0]!
    const notes: { bump: ChangeBump; lines: string[] }[] = []
    let bump: ChangeBump = 'none'
    let open = false
    for (const line of lines) {
      if (line.startsWith('### ')) {
        bump = HEADING_BUMPS[line.slice(4).trim().toLowerCase()] ?? 'none'
        open = false
      } else if (/^[-*]\s/.test(line)) {
        notes.push({ bump, lines: [line.slice(2)] })
        open = true
      } else if (open && /^\s+\S/.test(line)) {
        // Wrapped lines, further paragraphs and nested lists of a note are indented.
        notes.at(-1)!.lines.push(line)
      } else if (line.trim()) {
        open = false
      }
    }

    notes.forEach((note, index) => {
      const text = note.lines.join(' ').replace(/\s+/g, ' ').trim()
      const [, scope, scoped] = /^\*\*([^*:]+):\*\*\s*(.*)$/.exec(text) ?? []
      const isScope = scope !== undefined && !/^breaking$/i.test(scope)
      const summary = isScope ? scoped! : text
      const packages = !isScope ? [] : scope === ALL_PACKAGES ? [ALL_PACKAGES] : scope.split(',').map(name => `@umstack/${name.trim()}`)
      records.push({
        id: `changelog:${release}:${index}`,
        release,
        source: 'changelog',
        bump: note.bump,
        breaking: note.bump === 'major' || BREAKING.test(summary),
        packages,
        summary,
        componentSlugs: matchComponentsInChange(summary, entries, packages),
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
