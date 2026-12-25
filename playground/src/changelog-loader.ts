import { changelog, changesets } from 'virtual:umstack-changes'
import { parseChangelogMarkdown, parseChangeset, type ChangeRecord } from './changelog-model'
import { registry } from './registry'

// A release moves the pending notes into the changelog, so either list can be empty.
const allChanges: readonly ChangeRecord[] = [
  ...changesets.flatMap((note, index) => parseChangeset(`pending-${index + 1}`, note, registry) ?? []),
  ...parseChangelogMarkdown(changelog, registry),
]
const releases: readonly string[] = [...new Set(allChanges.map(item => item.release))]

export function getAllChanges(): readonly ChangeRecord[] {
  return allChanges
}

export function getAvailableReleases(): readonly string[] {
  return releases
}

export function countChangesForComponent(slug: string): number {
  return allChanges.filter(item => item.componentSlugs.includes(slug)).length
}
