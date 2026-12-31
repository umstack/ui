import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFile, mkdtemp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import test from 'node:test'
import { validateRelease } from '../check-release.mjs'
import { prepareNightlyWorkspace } from '../prepare-nightly.mjs'
import { addChangelogSection, findReleaseNoteIssues, renderChangelogSection } from '../release-notes.mjs'
import { replaceVersion, versionedFiles, versionPackages } from '../version-packages.mjs'
import { workspacePackages } from '../workspace-packages.mjs'

const repo = new URL('../../', import.meta.url)
const changesetBin = fileURLToPath(new URL('node_modules/@changesets/cli/bin.js', repo))

/** A small checkout with the real Changesets config and the real package manifests at version 0.1.0. */
async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'umstack-version-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const write = async (path, content) => {
    await mkdir(join(root, path, '..'), { recursive: true })
    await writeFile(join(root, path), content)
  }
  const git = (...args) => {
    const result = spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@localhost', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
  }
  const changeset = (...args) => spawnSync(process.execPath, [changesetBin, ...args], { cwd: root, encoding: 'utf8' })

  await mkdir(join(root, '.changeset'))
  await copyFile(new URL('.changeset/config.json', repo), join(root, '.changeset/config.json'))
  await copyFile(new URL('.changeset/README.md', repo), join(root, '.changeset/README.md'))
  await copyFile(new URL('pnpm-workspace.yaml', repo), join(root, 'pnpm-workspace.yaml'))
  await copyFile(new URL('playground/package.json', repo), join(await mkdir(join(root, 'playground'), { recursive: true }), 'package.json'))
  await write('package.json', '{ "name": "library", "private": true }\n')
  for (const { directory, manifest } of await workspacePackages(repo)) {
    await write(`packages/${basename(fileURLToPath(directory))}/package.json`, `${JSON.stringify({ ...manifest, version: '0.1.0' }, null, 2)}\n`)
  }
  await write('README.md', 'pnpm add umstack-core-0.1.0.tgz umstack-web-0.1.0.tgz\n')
  await write('packages/mcp/README.md', 'pnpm dlx @umstack/mcp@0.1.0\n')
  await write('playground/index.html', '<span>v0.1.0</span>\n')
  await write('docs/props-manifest.json', '{\n  "version": "0.1.0",\n  "packages": {\n    "web": {"packageName":"@umstack/web","version":"0.1.0"}\n  }\n}\n')
  await write('docs/comparison.md', 'umstack is version 0.1.0;\n\n| umstack | 0.1.0 | Web |\n')
  for (const path of ['docs/frameworks/cdn-html.md', 'examples/cdn-html/index.html', 'playground/src/registry.ts', 'playground/src/frameworks-previews.ts', 'playground/src/views/getting-started.ts']) {
    await write(path, 'https://cdn.jsdelivr.net/npm/@umstack/web@0.1.0/dist/umstack.cdn.js\n')
  }
  await write('CHANGELOG.md', '# Changelog\n\n## 0.1.0\n\nFirst.\n')
  git('init', '--quiet', '--initial-branch=main')
  git('add', '--all')
  git('commit', '--quiet', '--message', 'base')

  const read = path => readFile(join(root, path), 'utf8')
  const note = (name, releases, summary) => write(`.changeset/${name}.md`, `---\n${Object.entries(releases).map(([pkg, type]) => `"${pkg}": ${type}\n`).join('')}---\n\n${summary}\n`)
  return { root, rootUrl: pathToFileURL(`${root}/`), write, read, note, git, changeset }
}

test('notes become one lockstep version, one changelog section, and a taggable checkout', async t => {
  const { root, rootUrl, read, note } = await fixture(t)
  await note('toast', { '@umstack/core': 'patch', '@umstack/vue': 'patch' }, 'Keep focus where the user moved it.')
  await note('outline', { '@umstack/core': 'minor' }, 'Add an `outline` variant.')
  await note('refactor', {}, 'No release needed.')
  const playground = await read('playground/package.json')
  assert.match((await findReleaseNoteIssues('0.1.0', rootUrl)).join('\n'), /outline\.md, refactor\.md, toast\.md/)

  assert.equal((await versionPackages(rootUrl)).newVersion, '0.2.0')

  const packages = await workspacePackages(rootUrl)
  assert.equal(validateRelease('v0.2.0', packages).packageCount, packages.length)
  assert.deepEqual(await findReleaseNoteIssues('0.2.0', rootUrl), [])
  assert.equal(packages.find(({ manifest }) => manifest.name === '@umstack/react').manifest.dependencies['@umstack/core'], 'workspace:*')
  assert.equal(await read('playground/package.json'), playground)
  assert.equal(await read('CHANGELOG.md'), [
    '# Changelog', '## 0.2.0',
    '### Features and changes', '- **core:** Add an `outline` variant.',
    '### Fixes', '- **core, vue:** Keep focus where the user moved it.',
    '## 0.1.0', 'First.\n',
  ].join('\n\n'))
  for (const path of versionedFiles) assert.doesNotMatch(await read(path), /0\.1\.0/)
  assert.deepEqual((await readdir(join(root, '.changeset'))).sort(), ['README.md', 'config.json'])

  const nightly = await prepareNightlyWorkspace(rootUrl, { now: new Date('2026-12-24T02:17:00Z'), runId: '7', runAttempt: '1' })
  assert.equal(nightly.version, '0.2.0-nightly.20261224021700.7.1')
  const props = JSON.parse(await read('docs/props-manifest.json'))
  assert.deepEqual([props.version, props.packages.web.version], [nightly.version, nightly.version])
})

test('release candidates and the final release share the notes', async t => {
  const { rootUrl, read, note, changeset } = await fixture(t)
  await note('outline', { '@umstack/core': 'minor' }, 'Add an `outline` variant.')
  assert.equal(changeset('pre', 'enter', 'rc').status, 0)
  assert.equal((await versionPackages(rootUrl)).newVersion, '0.2.0-rc.0')
  assert.equal(validateRelease('v0.2.0-rc.0', await workspacePackages(rootUrl)).distTag, 'next')
  assert.deepEqual(await findReleaseNoteIssues('0.2.0-rc.0', rootUrl), [])

  await note('toast', { '@umstack/core': 'patch' }, 'Keep focus where the user moved it.')
  assert.equal((await versionPackages(rootUrl)).newVersion, '0.2.0-rc.1')

  assert.equal(changeset('pre', 'exit').status, 0)
  const { newVersion, section } = await versionPackages(rootUrl)
  assert.equal(newVersion, '0.2.0')
  assert.match(section, /outline[\s\S]+Keep focus/)
  assert.equal(await read('playground/index.html'), '<span>v0.2.0</span>\n')
})

test('a version step that cannot finish leaves the checkout unchanged', async t => {
  const { rootUrl, write, read, note } = await fixture(t)
  await note('refactor', {}, 'No release needed.')
  await assert.rejects(versionPackages(rootUrl), /No pending note asks for a release/)

  await note('typo', { '@umstack/cor': 'patch' }, 'Fix a typo.')
  await assert.rejects(versionPackages(rootUrl), /@umstack\/cor which is not in the workspace/)

  await note('typo', { '@umstack/core': 'patch' }, 'Fix a typo.')
  await write('playground/index.html', '<span>v9.9.9</span>\n')
  await assert.rejects(versionPackages(rootUrl), /playground\/index\.html does not mention 0\.1\.0/)

  assert.match(await read('packages/core/package.json'), /"version": "0\.1\.0"/)
  assert.match(await read('CHANGELOG.md'), /^# Changelog\n\n## 0\.1\.0/)
  assert.match(await read('.changeset/typo.md'), /Fix a typo/)
})

test('only shipped files ask for a note, and an empty note answers it', async t => {
  const { write, git, changeset } = await fixture(t)
  const ask = () => changeset('status', '--since', 'main').status
  git('switch', '--quiet', '--create', 'feature')
  for (const path of ['packages/core/src/__tests__/a.test.ts', 'packages/react/tests/a.test.tsx', 'packages/core/test-support/a.ts', 'packages/vue/README.md', 'packages/vue/AGENTS.md', 'docs/a.md', 'playground/src/a.ts']) {
    await write(path, 'x\n')
  }
  git('add', '--all')
  assert.equal(ask(), 0)

  await write('packages/core/src/css/button.css', 'x\n')
  git('add', '--all')
  assert.equal(ask(), 1)

  assert.equal(changeset('add', '--empty', '-m', 'Refactor only.').status, 0)
  git('add', '--all')
  assert.equal(ask(), 0)
})

test('changelog sections group by the strongest change and keep multi-line notes in one item', () => {
  const release = (name, type) => ({ name: `@umstack/${name}`, type })
  const section = renderChangelogSection('1.0.0', [
    { summary: 'Fix it.', releases: [release('vue', 'patch'), release('core', 'patch')] },
    { summary: 'Rename it.\n\nUse `b` now.\n', releases: [release('core', 'major'), release('vue', 'patch'), release('web', 'patch')] },
    { summary: 'Nothing.', releases: [] },
  ], ['@umstack/core', '@umstack/vue', '@umstack/web'])
  assert.equal(section, '## 1.0.0\n\n### Breaking changes\n\n- **all packages:** Rename it.\n\n  Use `b` now.\n\n### Fixes\n\n- **core, vue:** Fix it.')
  assert.equal(addChangelogSection('# Changelog\n', section), `# Changelog\n\n${section}\n`)
})

test('version replacement leaves other versions alone', () => {
  assert.equal(
    replaceVersion('@umstack/mcp@0.1.0 umstack-mcp-0.1.0.tgz <span>v0.1.0</span> "version":"0.1.0" "@umstack/core": "^0.1.0" vite@0.1.0 @umstack/mcp@0.1.0-rc.1', '0.1.0', '0.2.0'),
    '@umstack/mcp@0.2.0 umstack-mcp-0.2.0.tgz <span>v0.2.0</span> "version":"0.2.0" "@umstack/core": "^0.2.0" vite@0.1.0 @umstack/mcp@0.1.0-rc.1',
  )
})

test('every file that prints the released version is updated by the version step', async () => {
  const [{ manifest: { version } }] = (await workspacePackages(repo)).filter(({ manifest }) => !manifest.private)
  const pattern = `(@umstack/[a-z-]+@|umstack-[a-z-]+-|"@umstack/[a-z-]+": "\\^|umstack is version |\\| umstack \\| )${RegExp.escape(version.replace(/-nightly\..*$/, ''))}`
  const result = spawnSync('git', ['grep', '-lP', pattern, '--', ':!CHANGELOG.md', ':!docs/decisions', ':!docs/superpowers', ':!**/tests/**'], { cwd: fileURLToPath(repo), encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(result.stdout.trim().split('\n').filter(path => !versionedFiles.includes(path)), [])
  assert.ok(versionedFiles.includes('docs/props-manifest.json'))
})
