import rootChangelog from '../../CHANGELOG.md?raw'
import {
  parseChangelogMarkdown,
  parseChangeset,
  type ChangeRecord,
} from './changelog-model'
import { registry } from './registry'

const rawChangesets = import.meta.glob<string>('../../.changeset/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const unreleased: ChangeRecord[] = []
for (const [path, raw] of Object.entries(rawChangesets)) {
  const parsed = parseChangeset(path, raw, registry)
  if (parsed) unreleased.push(parsed)
}
unreleased.sort((a, b) => (a.filename ?? '').localeCompare(b.filename ?? ''))

const released = parseChangelogMarkdown(rootChangelog, registry)

const allChanges: readonly ChangeRecord[] = [...unreleased, ...released]
const releases: readonly string[] = [...new Set(allChanges.map(item => item.release))]

export function getAllChanges(): readonly ChangeRecord[] {
  return allChanges
}

export function getAvailableReleases(): readonly string[] {
  return releases
}

export function getChangesForComponent(slug: string): ChangeRecord[] {
  return allChanges.filter(item => item.componentSlugs.includes(slug))
}
