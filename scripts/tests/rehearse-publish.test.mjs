import assert from 'node:assert/strict'
import test from 'node:test'
import {
  assertLocalhostRegistry,
  assertPublishedManifestClean,
  buildVerdaccioConfig,
  collectPackageExportChecks,
} from '../rehearse-publish.mjs'

test('Verdaccio config never proxies workspace packages upstream while proxying public deps', () => {
  const yaml = buildVerdaccioConfig({
    storageDir: '/tmp/storage',
    htpasswdPath: '/tmp/htpasswd',
    packageNames: ['@umstack/core', '@umstack/cli', '@umstack/react'],
  })
  const umstackBlock = yaml.slice(yaml.indexOf("'@umstack/*'"), yaml.indexOf("'**'"))
  assert.match(umstackBlock, /publish: \$authenticated/)
  assert.doesNotMatch(umstackBlock, /proxy:/)
  const fallbackBlock = yaml.slice(yaml.indexOf("'**'"))
  assert.match(fallbackBlock, /proxy: npmjs/)
})

test('export classification separates runtime, CSS, and type-only subpaths', () => {
  const checks = collectPackageExportChecks({
    name: '@umstack/core',
    exports: {
      '.': { types: './dist/index.d.ts', import: './dist/index.js' },
      './types': { types: './dist/types.d.ts' },
      './css': './dist/index.css',
      './css/button': './dist/button.css',
      './ripple': { types: './dist/ripple.d.ts', import: './dist/ripple.js' },
      './package.json': './package.json',
    },
  })
  assert.deepEqual(checks.runtimeSubpaths.map(x => x.specifier), ['@umstack/core', '@umstack/core/ripple'])
  assert.deepEqual(checks.cssSubpaths.map(x => x.specifier), ['@umstack/core/css', '@umstack/core/css/button'])
  assert.deepEqual(checks.typeOnlySubpaths.map(x => x.specifier), ['@umstack/core/types'])
})

test('rehearsal manifest and localhost guards fail closed', () => {
  assert.doesNotThrow(() => assertPublishedManifestClean({
    name: '@umstack/react',
    dependencies: { '@umstack/core': '0.1.0' },
  }))
  assert.throws(() => assertPublishedManifestClean({
    name: '@umstack/react',
    dependencies: { '@umstack/core': 'workspace:*' },
  }), /workspace: ranges/)

  assert.equal(assertLocalhostRegistry('http://127.0.0.1:4873/'), 'http://127.0.0.1:4873')
  assert.throws(() => assertLocalhostRegistry('https://registry.npmjs.org'), /non-localhost/)
  assert.throws(() => assertLocalhostRegistry('https://npm.pkg.github.com'), /non-localhost/)
})
