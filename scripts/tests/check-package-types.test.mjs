import assert from 'node:assert/strict'
import test from 'node:test'
import { relevantProblems } from '../check-package-types.mjs'

const brokenImport = (resolutionOption, fileName, moduleSpecifier) => ({
  kind: 'InternalResolutionError', resolutionOption, fileName, moduleSpecifier,
})

test('reports a declaration import that no consumer can resolve, once per file and target', () => {
  const problem = brokenImport('bundler', '/dist/Button.vue.d.ts', '../node_modules/vue/dist/vue.d.ts')
  assert.deepEqual(relevantProblems('@umstack/vue', [problem, { ...problem, pos: 90 }]), [
    'InternalResolutionError (bundler): /dist/Button.vue.d.ts cannot resolve ../node_modules/vue/dist/vue.d.ts',
  ])
})

test('requires Node resolution except in packages that need a bundler', () => {
  const problem = brokenImport('node16', '/dist/index.d.ts', './button')
  assert.equal(relevantProblems('@umstack/remix', [problem]).length, 1)
  assert.deepEqual(relevantProblems('@umstack/svelte', [problem]), [])
})

test('ignores CSS subpaths and the resolutions an ESM-only package does not support', () => {
  assert.deepEqual(relevantProblems('@umstack/core', [
    { kind: 'NoResolution', entrypoint: './css', resolutionKind: 'bundler' },
    { kind: 'NoResolution', entrypoint: './css/button', resolutionKind: 'node16-esm' },
    { kind: 'NoResolution', entrypoint: './types', resolutionKind: 'node10' },
    { kind: 'CJSResolvesToESM', entrypoint: '.', resolutionKind: 'node16-cjs' },
  ]), [])
})

test('keeps missing entry points and problems that name no resolution', () => {
  assert.deepEqual(relevantProblems('@umstack/core', [
    { kind: 'NoResolution', entrypoint: './types', resolutionKind: 'bundler' },
    { kind: 'CJSOnlyExportsDefault', fileName: '/dist/index.js' },
  ]), [
    'NoResolution (bundler): ./types',
    'CJSOnlyExportsDefault (all): /dist/index.js',
  ])
})
