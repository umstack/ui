import { readdir, readFile } from 'node:fs/promises'

const headings = [['major', 'Breaking changes'], ['minor', 'Features and changes'], ['patch', 'Fixes']]
const guides = new Set(['README.md', 'AGENTS.md', 'CLAUDE.md'])

async function readOptional(read) {
  try {
    return await read()
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

/** Render one changelog section from the notes in a Changesets release plan. */
export function renderChangelogSection(version, notes, publicNames) {
  const entries = notes.flatMap(({ summary, releases }) => {
    const named = releases.filter(({ type }) => type !== 'none')
    const type = headings.map(([key]) => key).find(key => named.some(release => release.type === key))
    if (!type) return []
    const names = named.map(({ name }) => name.replace(/^@umstack\//, '')).sort()
    const label = names.length > 1 && names.length === publicNames.length ? 'all packages' : names.join(', ')
    return [{ type, line: `- **${label}:** ${summary.trim().replace(/\n(?=.)/g, '\n  ')}` }]
  })
  const groups = headings.flatMap(([type, heading]) => {
    const lines = entries.filter(entry => entry.type === type).map(entry => entry.line).sort()
    return lines.length ? [`### ${heading}\n\n${lines.join('\n')}`] : []
  })
  return [`## ${version}`, ...(groups.length ? groups : ['No changes since the previous version.'])].join('\n\n')
}

/** Put a new section above the older ones. */
export function addChangelogSection(changelog, section) {
  const firstSection = changelog.search(/^## /m)
  if (firstSection === -1) return `${changelog.trimEnd()}\n\n${section}\n`
  return `${changelog.slice(0, firstSection)}${section}\n\n${changelog.slice(firstSection)}`
}

/** List what still separates the checkout from a documented release of this version. */
export async function findReleaseNoteIssues(version, root = new URL('../', import.meta.url)) {
  const issues = []
  // Notes used by a prerelease move to .changeset/pre/, so only top-level files are unreleased.
  const files = await readOptional(() => readdir(new URL('.changeset/', root))) ?? []
  const pending = files.filter(name => name.endsWith('.md') && !guides.has(name)).sort()
  if (pending.length) issues.push(`Notes in .changeset/ are not in a version yet: ${pending.join(', ')}. Run \`pnpm version:packages\`.`)
  const changelog = await readOptional(() => readFile(new URL('CHANGELOG.md', root), 'utf8')) ?? ''
  if (!changelog.split(/\r?\n/).includes(`## ${version}`)) issues.push(`CHANGELOG.md has no "## ${version}" section.`)
  return issues
}
