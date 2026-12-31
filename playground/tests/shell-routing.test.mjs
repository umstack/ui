import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { test } from 'node:test'

function moduleUrl(file) {
  const source = readFileSync(new URL(file, import.meta.url), 'utf8')
  return `data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`
}

const routing = await import(moduleUrl('../src/shell-routing.ts'))
const known = new Set(['button', 'input-otp', 'date-picker'])
const hasComponent = (slug) => known.has(slug)

test('parses home, getting-started, component, and unknown hashes safely', () => {
  assert.deepEqual(routing.parseRoute('', hasComponent), { kind: 'home' })
  assert.deepEqual(routing.parseRoute('#', hasComponent), { kind: 'home' })
  assert.deepEqual(routing.parseRoute('#/', hasComponent), { kind: 'home' })
  assert.deepEqual(routing.parseRoute('#getting-started', hasComponent), { kind: 'getting-started' })
  assert.deepEqual(routing.parseRoute('#Getting-Started', hasComponent), { kind: 'getting-started' })
  assert.deepEqual(routing.parseRoute('#agent-tools', hasComponent), { kind: 'agent-tools' })
  assert.deepEqual(routing.parseRoute('#Agent-Tools', hasComponent), { kind: 'agent-tools' })
  assert.deepEqual(routing.parseRoute('#props-manifest', hasComponent), { kind: 'props-manifest' })
  assert.deepEqual(routing.parseRoute('#/Props-Manifest/', hasComponent), { kind: 'props-manifest' })
  assert.deepEqual(routing.parseRoute('#developer-tools', hasComponent), { kind: 'developer-tools' })
  assert.deepEqual(routing.parseRoute('#developer-tools/codemods', hasComponent), { kind: 'developer-tools', section: 'codemods' })
  assert.deepEqual(routing.parseRoute('#button', hasComponent), { kind: 'component', slug: 'button' })
  assert.deepEqual(routing.parseRoute('#/Button/', hasComponent), { kind: 'component', slug: 'button' })
  assert.deepEqual(routing.parseRoute('#input%2Dotp', hasComponent), { kind: 'component', slug: 'input-otp' })
  assert.deepEqual(routing.parseRoute('#missing-widget', hasComponent), { kind: 'not-found', slug: 'missing-widget' })
  assert.deepEqual(routing.parseRoute('#%E0%A4%A', hasComponent), { kind: 'not-found', slug: '%E0%A4%A' })
})

test('parses a section link inside a component page', () => {
  assert.deepEqual(routing.parseRoute('#button/section-props', hasComponent), {
    kind: 'component', slug: 'button', section: 'section-props',
  })
  assert.deepEqual(routing.parseRoute(`#button/${encodeURIComponent('demo-адаптер')}`, hasComponent), {
    kind: 'component', slug: 'button', section: 'demo-адаптер',
  })
  assert.deepEqual(routing.parseRoute('#missing/section-props', hasComponent), {
    kind: 'not-found', slug: 'missing/section-props',
  })
})

test('keeps a theme link encoded for its own reader', () => {
  assert.deepEqual(routing.parseRoute('#theme-builder', hasComponent), { kind: 'theme-builder' })
  assert.deepEqual(routing.parseRoute('#/Theme-Builder/', hasComponent), { kind: 'theme-builder' })
  assert.deepEqual(routing.parseRoute('#theme-builder/light.primary=2563eb&font=A%26shades%3Doff', hasComponent), {
    kind: 'theme-builder', theme: 'light.primary=2563eb&font=A%26shades%3Doff',
  })
  assert.deepEqual(routing.parseRoute('#theme-builder-x', hasComponent), { kind: 'not-found', slug: 'theme-builder-x' })
})

test('formats consistent document titles for every route kind', () => {
  const labels = {
    appTitle: 'umstack — Component playground',
    gettingStarted: 'Getting started',
    themeBuilder: 'Theme builder',
    agentTools: 'Agent tools',
    propsManifest: 'Props manifest',
    developerTools: 'Developer tools',
    notFound: 'Component not found',
    componentName: 'Button',
  }

  assert.equal(routing.formatDocumentTitle({ kind: 'home' }, labels), 'umstack — Component playground')
  assert.equal(
    routing.formatDocumentTitle({ kind: 'getting-started' }, labels),
    'Getting started — umstack — Component playground',
  )
  assert.equal(
    routing.formatDocumentTitle({ kind: 'theme-builder' }, labels),
    'Theme builder — umstack — Component playground',
  )
  assert.equal(
    routing.formatDocumentTitle({ kind: 'agent-tools' }, labels),
    'Agent tools — umstack — Component playground',
  )
  assert.equal(
    routing.formatDocumentTitle({ kind: 'props-manifest' }, labels),
    'Props manifest — umstack — Component playground',
  )
  assert.equal(
    routing.formatDocumentTitle({ kind: 'developer-tools', section: 'doctor' }, labels),
    'Developer tools — umstack — Component playground',
  )
  assert.equal(
    routing.formatDocumentTitle({ kind: 'component', slug: 'button' }, labels),
    'Button — umstack — Component playground',
  )
  assert.equal(
    routing.formatDocumentTitle({ kind: 'not-found', slug: 'unknown' }, labels),
    'Component not found — umstack — Component playground',
  )
})

test('parses and titles docs-site routes (743-750)', () => {
  assert.deepEqual(routing.parseRoute('#which-component', hasComponent), { kind: 'which-component' })
  assert.deepEqual(routing.parseRoute('#real-apps', hasComponent), { kind: 'real-apps' })
  assert.deepEqual(routing.parseRoute('#changelog', hasComponent), { kind: 'changelog' })
  assert.deepEqual(routing.parseRoute('#changelog/button', hasComponent), { kind: 'changelog', slug: 'button' })
  assert.deepEqual(routing.parseRoute('#migration', hasComponent), { kind: 'migration' })
  assert.deepEqual(routing.parseRoute('#migration/react-aria', hasComponent), { kind: 'migration', source: 'react-aria' })
  assert.deepEqual(routing.parseRoute('#guides', hasComponent), { kind: 'guides' })
  assert.deepEqual(routing.parseRoute('#guide', hasComponent), { kind: 'guides' })
  assert.deepEqual(routing.parseRoute('#guide/hooks/reduced-motion', hasComponent), {
    kind: 'guide', id: 'hooks', section: 'reduced-motion',
  })
  assert.deepEqual(routing.parseRoute('#frameworks-compare', hasComponent), { kind: 'frameworks-compare' })

  assert.match(
    routing.formatDocumentTitle({ kind: 'which-component' }, {
      appTitle: 'umstack',
      gettingStarted: 'Start',
      themeBuilder: 'Theme',
      notFound: '404',
      whichComponent: 'Which component?',
    }),
    /^Which component\? — umstack$/,
  )
})
