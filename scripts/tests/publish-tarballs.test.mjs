import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildPublishArgs,
  encodeRegistryPackageName,
  findWorkspaceRanges,
  isAlreadyPublishedError,
  isLocalhostRegistry,
  lookupVersion,
  normalizeRegistryUrl,
  npmrcRegistryKey,
  orderPackagesTopologically,
  selectPackagesForRegistry,
} from '../publish-tarballs.mjs'

test('localhost registry guard accepts loopback URLs and rejects public registries', () => {
  for (const url of ['http://127.0.0.1:4873', 'http://localhost:4873/', 'http://[::1]:4873', 'https://localhost:8443']) {
    assert.equal(isLocalhostRegistry(url), true)
    assert.equal(normalizeRegistryUrl(url, { localhostOnly: true }).endsWith('/'), false)
  }
  for (const url of ['https://registry.npmjs.org', 'https://npm.pkg.github.com', 'http://192.168.1.5:4873', 'ftp://localhost:4873']) {
    assert.equal(isLocalhostRegistry(url), false)
    assert.throws(() => normalizeRegistryUrl(url, { localhostOnly: true }))
  }
  assert.equal(normalizeRegistryUrl('https://registry.npmjs.org/'), 'https://registry.npmjs.org')
})

test('npmrc registry key and package name encoding handle scoped and unscoped names', () => {
  assert.equal(npmrcRegistryKey('https://npm.pkg.github.com'), '//npm.pkg.github.com/:_authToken')
  assert.equal(npmrcRegistryKey('http://127.0.0.1:4873/custom'), '//127.0.0.1:4873/custom/:_authToken')
  assert.equal(encodeRegistryPackageName('@umstack/cli'), '@umstack%2Fcli')
  assert.equal(encodeRegistryPackageName('umstack'), 'umstack')
})

test('workspace range detector flags leaked workspace: specifiers in runtime dependency fields', () => {
  assert.deepEqual(findWorkspaceRanges({
    name: '@umstack/react',
    dependencies: { '@umstack/core': '0.1.0' },
    peerDependencies: { react: '^19.3.1' },
  }), [])

  assert.deepEqual(findWorkspaceRanges({
    name: '@umstack/react',
    dependencies: { '@umstack/core': 'workspace:*' },
    optionalDependencies: { '@umstack/web': 'workspace:^' },
    peerDependencies: { '@umstack/core': 'workspace:0.1.0' },
  }), [
    '@umstack/react dependencies.@umstack/core: workspace:*',
    '@umstack/react optionalDependencies.@umstack/web: workspace:^',
    '@umstack/react peerDependencies.@umstack/core: workspace:0.1.0',
  ])
})

test('scope-owner selection keeps matching scoped packages uniformly and explains exclusions', () => {
  const entries = [
    { manifest: { name: '@umstack/core', version: '0.1.0' } },
    { manifest: { name: '@umstack/cli', version: '0.1.0' } },
    { manifest: { name: '@other/pkg', version: '0.1.0' } },
    { manifest: { name: 'unscoped-pkg', version: '0.1.0' } },
  ]

  const all = selectPackagesForRegistry(entries)
  assert.equal(all.included.length, 4)
  assert.equal(all.excluded.length, 0)

  const gpr = selectPackagesForRegistry(entries, { scopeOwner: 'UMStack' })
  assert.deepEqual(gpr.included.map(e => e.manifest.name), ['@umstack/core', '@umstack/cli'])
  assert.equal(gpr.excluded.length, 2)
  assert.match(gpr.excluded[0].reason, /does not match repository owner "@umstack"/)
  assert.match(gpr.excluded[1].reason, /<unscoped>/)
})

test('topological ordering publishes internal dependencies first and rejects cycles', () => {
  const ordered = orderPackagesTopologically([
    { manifest: { name: '@umstack/web', dependencies: { '@umstack/core': '0.1.0' } } },
    { manifest: { name: '@umstack/cli' } },
    { manifest: { name: '@umstack/react', dependencies: { '@umstack/core': '0.1.0' } } },
    { manifest: { name: '@umstack/core' } },
  ])
  const names = ordered.map(e => e.manifest.name)
  assert.ok(names.indexOf('@umstack/core') < names.indexOf('@umstack/react'))
  assert.ok(names.indexOf('@umstack/core') < names.indexOf('@umstack/web'))
  assert.deepEqual(names, ['@umstack/cli', '@umstack/core', '@umstack/react', '@umstack/web'])

  assert.throws(() => orderPackagesTopologically([
    { manifest: { name: '@umstack/a', dependencies: { '@umstack/b': '0.1.0' } } },
    { manifest: { name: '@umstack/b', dependencies: { '@umstack/a': '0.1.0' } } },
  ]), /Circular dependency/)
})

test('registry version check handles 404, existing/missing version, auth header, and HTTP errors', async () => {
  const calls = []
  const mockFetch = (status, body) => async (url, init) => {
    calls.push({ url, headers: init.headers })
    return { status, ok: status >= 200 && status < 300, json: async () => body }
  }

  assert.equal(await lookupVersion('http://127.0.0.1:4873', '@umstack/core', '0.1.0', {
    fetchImpl: mockFetch(404, {}),
  }), 'missing-package')
  assert.equal(calls[0].url, 'http://127.0.0.1:4873/@umstack%2Fcore')
  assert.equal(calls[0].headers.authorization, undefined)

  assert.equal(await lookupVersion('http://127.0.0.1:4873', '@umstack/core', '0.1.0', {
    authToken: 'tok-123',
    fetchImpl: mockFetch(200, { versions: { '0.1.0': {} } }),
  }), 'published')
  assert.equal(calls[1].headers.authorization, 'Bearer tok-123')

  assert.equal(await lookupVersion('http://127.0.0.1:4873', '@umstack/core', '0.2.0', {
    fetchImpl: mockFetch(200, { versions: { '0.1.0': {} } }),
  }), 'missing-version')

  await assert.rejects(lookupVersion('http://127.0.0.1:4873', '@umstack/core', '0.1.0', {
    fetchImpl: mockFetch(500, {}),
  }), /HTTP 500/)
})

test('already-published conflict detection and publish argument builder', () => {
  assert.equal(isAlreadyPublishedError('npm error 403 You cannot publish over the previously published versions: 0.1.0.'), true)
  assert.equal(isAlreadyPublishedError('ERR_PNPM_EPUBLISHCONFLICT'), true)
  assert.equal(isAlreadyPublishedError('E503 service unavailable'), false)

  assert.deepEqual(buildPublishArgs({
    tarballPath: '/tmp/pkg.tgz',
    registryUrl: 'https://registry.npmjs.org',
    tag: 'latest',
    access: 'public',
    provenance: true,
    dryRun: true,
    npmrcPath: '/tmp/.npmrc',
  }), [
    'publish',
    '/tmp/pkg.tgz',
    '--registry',
    'https://registry.npmjs.org',
    '--no-git-checks',
    '--ignore-scripts',
    '--tag',
    'latest',
    '--access',
    'public',
    '--provenance',
    '--dry-run',
    '--npmrc-auth-file',
    '/tmp/.npmrc',
  ])
})
