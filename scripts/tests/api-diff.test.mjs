import assert from 'node:assert/strict'
import test from 'node:test'
import {
  collectApiSnapshot,
  diffApiSnapshots,
  extractCssTokens,
  extractModuleExports,
  formatMarkdown,
} from '../api-diff.mjs'

function memoryReader(files) {
  const map = new Map(Object.entries(files))
  return {
    listDir(rel) {
      const prefix = rel.endsWith('/') ? rel : `${rel}/`
      const names = new Set()
      for (const key of map.keys()) {
        if (!key.startsWith(prefix)) continue
        const first = key.slice(prefix.length).split('/')[0]
        if (first) names.add(first)
      }
      return [...names].sort()
    },
    read: rel => map.get(rel) ?? null,
  }
}

test('extractModuleExports parses named, type, declaration, and star re-exports', () => {
  const reader = memoryReader({
    'packages/demo/src/index.ts': `
      export { Button, type ButtonProps } from './button.js'
      export * from './helpers.js'
      export interface PublicConfig { enabled: boolean }
      export const VERSION = '1.0.0'
    `,
    'packages/demo/src/helpers.ts': `
      export function cls(...parts: string[]) { return parts.join(' ') }
      export type HelperKind = 'a' | 'b'
    `,
  })

  const { values, types } = extractModuleExports('packages/demo/src/index.ts', reader.read)
  assert.deepEqual([...values].sort(), ['Button', 'VERSION', 'cls'])
  assert.deepEqual([...types].sort(), ['ButtonProps', 'HelperKind', 'PublicConfig'])
})

test('extractCssTokens collects sorted --um-* custom properties', () => {
  const tokens = extractCssTokens(`
    /* --um-commented: red; */
    :root {
      --um-primary: #2563eb;
      --um-radius-md: 12px;
      --other-var: 1px;
    }
  `)
  assert.deepEqual(tokens, ['--um-primary', '--um-radius-md'])
})

test('diffApiSnapshots categorizes added, removed/breaking, changed, and CSS token changes', () => {
  const before = collectApiSnapshot(memoryReader({
    'packages/core/package.json': JSON.stringify({
      name: '@umstack/core',
      exports: { '.': './dist/index.js', './css/button': './dist/button.css' },
    }),
    'packages/core/src/index.ts': `
      export function oldFn() {}
      export function keptFn() {}
      export type TurnedValue = string
    `,
    'packages/core/src/css/theme.css': `:root { --um-primary: blue; --um-removed: red; }`,
  }))

  const after = collectApiSnapshot(memoryReader({
    'packages/core/package.json': JSON.stringify({
      name: '@umstack/core',
      exports: { '.': './dist/index.js', './css/button': './dist/button.css', './testing': './dist/testing.js' },
    }),
    'packages/core/src/index.ts': `
      export function keptFn() {}
      export function newFn() {}
      export const TurnedValue = 'ok'
    `,
    'packages/core/src/testing.ts': `export function chooseInSelect() {}`,
    'packages/core/src/css/theme.css': `:root { --um-primary: blue; --um-added: green; }`,
  }))

  const diff = diffApiSnapshots(before, after)
  assert.deepEqual(diff.breaking, [
    { package: '@umstack/core', kind: 'value', name: 'oldFn' },
    { package: '@umstack/core', kind: 'css-token', name: '--um-removed' },
  ])
  assert.deepEqual(diff.changed, [
    { package: '@umstack/core', kind: 'symbol', name: 'TurnedValue', detail: 'type -> value' },
  ])
  assert.deepEqual(diff.added, [
    { package: '@umstack/core', kind: 'subpath', name: './testing' },
    { package: '@umstack/core', kind: 'value', name: 'newFn' },
    { package: '@umstack/core', kind: 'value', name: './testing#chooseInSelect' },
    { package: '@umstack/core', kind: 'css-token', name: '--um-added' },
  ])

  const md = formatMarkdown(diff, { base: 'origin/main', head: 'HEAD' })
  assert.match(md, /## Public API changes/)
  assert.match(md, /### Breaking \/ Removed \(2\)/)
  assert.match(md, /### Added \(4\)/)
  assert.match(md, /\.\/testing#chooseInSelect/)
})
