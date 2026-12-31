import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { addChangelogSection, renderChangelogSection } from './release-notes.mjs'
import { workspacePackages } from './workspace-packages.mjs'

const changesetBin = fileURLToPath(new URL('../node_modules/@changesets/cli/bin.js', import.meta.url))

/** Files outside the manifests that print the released version. */
export const versionedFiles = [
  'README.md',
  'docs/comparison.md',
  'docs/frameworks/cdn-html.md',
  'docs/props-manifest.json',
  'examples/cdn-html/index.html',
  'packages/mcp/README.md',
  'playground/index.html',
  'playground/src/frameworks-previews.ts',
  'playground/src/registry.ts',
  'playground/src/views/getting-started.ts',
]

function runChangeset(root, args) {
  const result = spawnSync(process.execPath, [changesetBin, ...args], { cwd: fileURLToPath(root), encoding: 'utf8' })
  if (result.error) throw result.error
  if (result.status !== 0) {
    throw new Error(`changeset ${args[0]} failed:\n${result.stdout}${result.stderr}`)
  }
}

/** Let Changesets validate the pending notes and calculate the next version, without writing to the checkout. */
async function readReleasePlan(root) {
  const directory = await mkdtemp(join(tmpdir(), 'umstack-release-plan-'))
  try {
    const output = join(directory, 'plan.json')
    runChangeset(root, ['status', '--output', output])
    return JSON.parse(await readFile(output, 'utf8'))
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

/** Replace the current version in install commands, tarball names, dependency ranges, the props list, and the texts that name it. */
export function replaceVersion(source, oldVersion, newVersion) {
  const pattern = new RegExp(`(@umstack/[a-z-]+@|umstack-[a-z-]+-|"@umstack/[a-z-]+": "\\^|"version": ?"|umstack is version |\\| umstack \\| |<span>v)${RegExp.escape(oldVersion)}(?![\\w-])`, 'g')
  return source.replace(pattern, (_, prefix) => `${prefix}${newVersion}`)
}

/** Turn the pending notes into one lockstep version bump and one changelog section. */
export async function versionPackages(root = new URL('../', import.meta.url)) {
  const publicPackages = (await workspacePackages(root)).map(({ manifest }) => manifest).filter(manifest => !manifest.private)
  const oldVersions = [...new Set(publicPackages.map(manifest => manifest.version))]
  if (oldVersions.length !== 1) throw new Error(`Public package versions must match before a release: ${oldVersions.join(', ')}`)
  const [oldVersion] = oldVersions

  const plan = await readReleasePlan(root)
  if (!plan.releases.length) throw new Error('No pending note asks for a release. Add one with `pnpm changeset`.')
  const newVersion = plan.releases[0].newVersion
  const planned = new Map(plan.releases.map(release => [release.name, release.newVersion]))
  const outOfStep = publicPackages.filter(({ name }) => planned.get(name) !== newVersion)
  if (outOfStep.length) {
    throw new Error(`Every public package must move to ${newVersion}. Check "fixed" in .changeset/config.json: ${outOfStep.map(({ name }) => name).join(', ')}`)
  }

  // Prepare every edit first, so a problem here leaves the checkout unchanged.
  const changelogUrl = new URL('CHANGELOG.md', root)
  const section = renderChangelogSection(newVersion, plan.changesets, publicPackages.map(({ name }) => name))
  const edits = [[changelogUrl, addChangelogSection(await readFile(changelogUrl, 'utf8'), section)]]
  for (const path of versionedFiles) {
    const url = new URL(path, root)
    const source = await readFile(url, 'utf8')
    const updated = replaceVersion(source, oldVersion, newVersion)
    if (updated === source) throw new Error(`${path} does not mention ${oldVersion}. Fix it, or update versionedFiles in scripts/version-packages.mjs.`)
    edits.push([url, updated])
  }

  runChangeset(root, ['version'])
  for (const [url, content] of edits) await writeFile(url, content)
  return { oldVersion, newVersion, packageCount: publicPackages.length, section }
}

if (import.meta.main) {
  const { oldVersion, newVersion, packageCount, section } = await versionPackages()
  console.log(`${packageCount} packages: ${oldVersion} -> ${newVersion}\n\n${section}\n`)
  console.log(`Review the diff, commit it, then tag that commit v${newVersion}. See docs/publishing.md.`)
}
