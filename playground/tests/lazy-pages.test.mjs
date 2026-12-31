import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { afterEach, mock, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main id="main" tabindex="-1"></main></body></html>')
window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} })

const { setLocale } = await import('../src/i18n.ts')
await setLocale('en')
const { mountLazyView } = await import('../src/views/lazy-view.ts')

const main = document.querySelector('main')
const settle = () => new Promise(resolve => setImmediate(resolve))

afterEach(async () => {
  main.replaceChildren()
  await setLocale('en')
})

test('the first load of the site leaves out the code and texts of the docs pages', () => {
  const seen = new Set()
  const visit = file => {
    if (seen.has(file)) return
    seen.add(file)
    const source = readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8')
      .replace(/`(?:\\[^]|[^`\\])*`/g, '``') // Code samples import files that do not exist here.
    for (const [, target] of source.matchAll(/^(?:import|export)\s(?!type\b)(?:[^'"]*?\sfrom\s+)?['"](\.[^'"?]+)['"]/gm)) {
      if (/\.(?:css|json|svelte)$/.test(target)) continue
      const path = new URL(target, `file:///${file}`).pathname.slice(1)
      visit(['', '.ts', '.tsx'].map(end => path + end).find(name => /\.\w+$/.test(name) && existsSync(new URL(`../src/${name}`, import.meta.url))) ?? assert.fail(path))
    }
  }
  visit('main.ts')
  assert.ok(seen.has('views/component-page.ts'))
  const lazy = [
    'app-showcase-model.ts', 'changelog-loader.ts', 'changelog-model.ts', 'good-bad-examples.ts', 'guide-loader.ts', 'guide-markdown.ts',
    'live-sandbox-model.ts', 'migration-model.ts', 'which-component-model.ts', 'compare-code.ts', 'compare-screen-data.ts',
    'views/app-showcase.ts', 'views/changelog.ts', 'views/frameworks-compare.ts', 'views/guide-page.ts', 'views/live-sandbox.ts',
    'views/migration.ts', 'views/which-component.ts', 'views/agent-tools.ts', 'views/props-manifest.ts',
  ]
  for (const file of lazy) readFileSync(new URL(`../src/${file}`, import.meta.url))
  assert.deepEqual(lazy.filter(file => seen.has(file)), [])
})

test('a page shows that it loads, then its content, and cleans up once', async () => {
  const cleanup = mock.fn()
  const ready = mock.fn()
  const dispose = mountLazyView(main, async () => container => {
    container.append('content')
    return cleanup
  }, ready)
  assert.equal(main.querySelector('[role="status"]').textContent, 'Loading the page…')
  await settle()
  assert.equal(main.textContent, 'content')
  assert.equal(ready.mock.callCount(), 1)
  dispose()
  assert.equal(cleanup.mock.callCount(), 1)
})

test('leaving before the page arrives keeps the next page', async () => {
  let finish
  const render = mock.fn()
  const dispose = mountLazyView(main, () => new Promise(resolve => { finish = resolve }))
  dispose()
  main.replaceChildren('next page')
  finish(render)
  await settle()
  assert.equal(render.mock.callCount(), 0)
  assert.equal(main.textContent, 'next page')
})

test('a failed load explains itself, and another try works without losing the focus', async () => {
  mock.method(console, 'error', () => {})
  await setLocale('uk')
  let online = false
  mountLazyView(main, async () => {
    if (!online) throw new Error('offline')
    return container => container.append('content')
  })
  await settle()
  assert.match(main.querySelector('[role="alert"]').textContent, /Сторінка не завантажилася/)
  online = true
  const retry = main.querySelector('button')
  retry.focus()
  retry.click()
  assert.equal(document.activeElement, main)
  await settle()
  assert.equal(main.textContent, 'content')
})
