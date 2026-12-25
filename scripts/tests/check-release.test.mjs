import assert from 'node:assert/strict'
import { copyFile, mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import test from 'node:test'
import {
  resolveReleaseTag,
  validatePackageFiles,
  validatePackageMetadata,
  validateRelease,
} from '../check-release.mjs'
import { workspacePackages } from '../workspace-packages.mjs'

const entry = (name, version, extra = {}) => ({ manifest: { name, version, ...extra } })

const validManifest = (name, version = '1.2.3', extra = {}) => ({
  name,
  version,
  description: 'Package description',
  license: 'MIT',
  keywords: ['umstack', 'ui'],
  publishConfig: { access: 'public' },
  repository: { type: 'git', url: 'git+https://github.com/umstack/umstack.git' },
  homepage: 'https://github.com/umstack/umstack#readme',
  bugs: { url: 'https://github.com/umstack/umstack/issues' },
  exports: { '.': { types: './dist/index.d.ts', import: './dist/index.js' } },
  ...extra,
})

test('stable releases use latest and ignore private package versions', () => {
  assert.deepEqual(validateRelease('v1.2.3', [entry('core', '1.2.3'), entry('site', '0.0.0', { private: true })]), {
    version: '1.2.3', distTag: 'latest', packageCount: 1,
  })
})

test('prereleases never update the stable npm channel', () => {
  for (const version of ['1.2.3-rc.1', '0.0.0-beta', '1.2.3-0', '1.2.3-0alpha']) {
    assert.equal(validateRelease(`v${version}`, [entry('core', version)]).distTag, 'next')
  }
})

test('invalid or ambiguous tags fail closed', () => {
  for (const tag of [undefined, '', '1.2.3', 'v1', 'v1.2.3.4', 'v01.2.3', 'v1.2.3-01', 'v1.2.3-rc..1', 'v1.2.3+build', 'v1.2.3\n']) {
    assert.throws(() => validateRelease(tag, [entry('core', '1.2.3')]), /Expected a release tag/)
  }
})

test('all mismatched public packages are reported before any publish', () => {
  assert.throws(() => validateRelease('v1.2.3', [entry('core', '1.2.3'), entry('web', '1.2.2'), entry('cli', '2.0.0')]),
    /web: 1\.2\.2\ncli: 2\.0\.0/)
  assert.throws(() => validateRelease('v1.2.3', [entry('private', '1.2.3', { private: true })]), /No public packages/)
})

test('metadata validation enforces required fields, types condition ordering, and repo URLs', () => {
  const clean = validatePackageMetadata([{ manifest: validManifest('@umstack/core') }])
  assert.deepEqual(clean, { errors: [], ownerSetupIssues: [] })

  const broken = validatePackageMetadata([{
    manifest: {
      name: '@umstack/core',
      version: '1.2.3',
      exports: { '.': { import: './dist/index.js', types: './dist/index.d.ts' } },
      repository: { type: 'git', url: 'https://github.com/owner/repo.git' },
      homepage: 'https://example.com/todo',
      bugs: 'not-a-url',
    },
  }])
  assert.match(broken.errors.join('\n'), /missing non-empty "description"/)
  assert.match(broken.errors.join('\n'), /missing non-empty "license"/)
  assert.match(broken.errors.join('\n'), /missing non-empty "keywords"/)
  assert.match(broken.errors.join('\n'), /publishConfig\.access/)
  assert.match(broken.errors.join('\n'), /must list "types" first/)
  assert.equal(broken.ownerSetupIssues.length, 3)
})

test('package file validation requires LICENSE and README.md on disk', async t => {
  const root = await mkdtemp(join(tmpdir(), 'umstack-files-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const pkgDir = join(root, 'packages', 'core')
  await mkdir(pkgDir, { recursive: true })
  const pkg = [{ directory: pathToFileURL(`${pkgDir}/`), manifest: validManifest('@umstack/core') }]
  const missing = await validatePackageFiles(pkg)
  assert.equal(missing.length, 2)
  await writeFile(join(pkgDir, 'LICENSE'), 'MIT\n')
  await writeFile(join(pkgDir, 'README.md'), '# core\n')
  assert.deepEqual(await validatePackageFiles(pkg), [])
})

test('resolveReleaseTag prefers CLI tag, then env tag, then manifest version in dry-run', () => {
  const pkgs = [entry('@umstack/core', '0.1.0')]
  assert.equal(resolveReleaseTag({ cliTag: 'v2.0.0', envTag: 'v1.0.0', dryRun: true, packages: pkgs }), 'v2.0.0')
  assert.equal(resolveReleaseTag({ cliTag: '', envTag: 'v1.0.0', dryRun: false, packages: pkgs }), 'v1.0.0')
  assert.equal(resolveReleaseTag({ cliTag: '', envTag: '', dryRun: true, packages: pkgs }), 'v0.1.0')
  assert.equal(resolveReleaseTag({ cliTag: '', envTag: '', dryRun: false, packages: pkgs }), '')
})

test('package discovery ignores non-packages and surfaces malformed manifests', async t => {
  const root = await mkdtemp(join(tmpdir(), 'umstack-packages-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  await mkdir(join(root, 'packages', 'core'), { recursive: true })
  await mkdir(join(root, 'packages', 'scratch'))
  await writeFile(join(root, 'packages', 'README.md'), 'not a package')
  await writeFile(join(root, 'packages', 'core', 'package.json'), JSON.stringify({ name: 'core', version: '1.2.3' }))
  const rootUrl = pathToFileURL(`${root}/`)
  const packages = await workspacePackages(rootUrl)
  assert.equal(packages.length, 1)
  assert.equal(packages[0].manifest.name, 'core')
  assert.equal(packages[0].directory.href, pathToFileURL(`${root}/packages/core/`).href)
  await writeFile(join(root, 'packages', 'scratch', 'package.json'), '{ broken')
  await assert.rejects(workspacePackages(rootUrl), SyntaxError)
})

test('CLI validates release, handles dry-run owner setup warnings, and leaves output untouched on failure', async t => {
  const root = await mkdtemp(join(tmpdir(), 'umstack-release-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const output = join(root, 'output')
  const pkgDir = join(root, 'packages', 'core')
  await mkdir(join(root, 'scripts'))
  await mkdir(pkgDir, { recursive: true })
  await writeFile(join(pkgDir, 'LICENSE'), 'MIT\n')
  await writeFile(join(pkgDir, 'README.md'), '# @umstack/core\n')
  await writeFile(join(pkgDir, 'package.json'), JSON.stringify(validManifest('@umstack/core', '1.2.3')))
  await writeFile(join(root, 'CHANGELOG.md'), '# Changelog\n\n## 1.2.3\n')
  for (const file of ['check-release.mjs', 'release-notes.mjs', 'workspace-packages.mjs']) {
    await copyFile(new URL(`../${file}`, import.meta.url), join(root, 'scripts', file))
  }
  const run = (tag, extraArgs = []) => spawnSync(process.execPath, [join(root, 'scripts', 'check-release.mjs'), ...extraArgs], {
    encoding: 'utf8', env: { ...process.env, GITHUB_REF_NAME: tag, GITHUB_OUTPUT: output },
  })

  const success = run('v1.2.3')
  assert.equal(success.status, 0, success.stderr)
  const content = await readFile(output, 'utf8')
  assert.equal(content, 'dist-tag=latest\nversion=1.2.3\n')

  const failure = run('v999.0.0')
  assert.notEqual(failure.status, 0)
  assert.match(failure.stderr, /does not match package versions/)
  assert.equal(await readFile(output, 'utf8'), content)

  // A note that is not in a version yet stops a real release, but only warns in --dry-run.
  const note = join(root, '.changeset', 'late-fix.md')
  await mkdir(join(root, '.changeset'))
  await writeFile(note, '---\n"@umstack/core": patch\n---\n\nLate fix.\n')
  const pendingNote = run('v1.2.3')
  assert.notEqual(pendingNote.status, 0)
  assert.match(pendingNote.stderr, /late-fix\.md/)
  assert.equal(await readFile(output, 'utf8'), content)
  const pendingDryRun = run('', ['--dry-run'])
  assert.equal(pendingDryRun.status, 0, pendingDryRun.stderr)
  assert.match(pendingDryRun.stderr, /DRY RUN WARNING.*Release notes/)
  assert.equal(run('', ['--metadata-only']).stderr, '')
  await rm(note)
  await writeFile(output, content)

  // Missing repository/homepage/bugs fails closed in real release mode, but warns in --dry-run.
  const withoutRepo = validManifest('@umstack/core', '1.2.3')
  delete withoutRepo.repository
  delete withoutRepo.homepage
  delete withoutRepo.bugs
  await writeFile(join(pkgDir, 'package.json'), JSON.stringify(withoutRepo))

  const strictRepoFail = run('v1.2.3')
  assert.notEqual(strictRepoFail.status, 0)
  assert.match(strictRepoFail.stderr, /Owner setup required/)
  assert.equal(await readFile(output, 'utf8'), content)

  const dryRunPass = run('', ['--dry-run'])
  assert.equal(dryRunPass.status, 0, dryRunPass.stderr)
  assert.match(dryRunPass.stderr, /DRY RUN WARNING/)

  const metadataOnlyPass = run('', ['--metadata-only', '--dry-run'])
  assert.equal(metadataOnlyPass.status, 0, metadataOnlyPass.stderr)
})
