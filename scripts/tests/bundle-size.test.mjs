import assert from 'node:assert/strict'
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import { checkCssLimits, compareSizes, cssLimitFor, formatSizes, heaviestCss, limitFor } from '../bench/compare-sizes.mjs'
import { measurePackages, measuredPackages } from '../bench/measure-bundles.mjs'

const one = (size, loads) => ({ '@umstack/demo': { card: loads ? { size, loads } : { size } } })

test('growth is allowed up to the limit and fails above it with the component and amount', () => {
  assert.equal(limitFor(1000), 1150)
  assert.equal(limitFor(10_000), 10_500)
  assert.deepEqual(compareSizes(one(1000), one(1150)), { failures: [], notes: [] })
  assert.deepEqual(compareSizes(one(1000), one(1151)).failures, [
    '@umstack/demo/card grew: 1,000 B -> 1,151 B (+151 B, +15.1%), limit 1,150 B',
  ])
})

test('a component that starts loading another one fails even when its size is within the limit', () => {
  assert.deepEqual(compareSizes(one(1000, ['css/card']), one(1010, ['button', 'css/card'])).failures, [
    '@umstack/demo/card now also loads button',
  ])
  assert.deepEqual(compareSizes(one(1000, ['button', 'css/card']), one(990, ['css/card'])), { failures: [], notes: [] })
})

test('new and removed components need a recorded size; a large drop is only noted', () => {
  assert.deepEqual(compareSizes({}, one(700)).failures, ['@umstack/demo/card has no recorded size (now 700 B)'])
  assert.deepEqual(compareSizes(one(700), {}).failures, ['@umstack/demo/card has a recorded size but is no longer exported'])
  assert.deepEqual(compareSizes(one(1000), one(500)), {
    failures: [],
    notes: ['@umstack/demo/card shrank: 1,000 B -> 500 B (-500 B, -50.0%)'],
  })
})

test('recorded sizes are written in a stable order that reads back unchanged', () => {
  const sizes = { b: { z: { size: 2 }, a: { size: 1, loads: ['z'] } }, a: { x: { size: 3 } } }
  const text = formatSizes(sizes)
  assert.deepEqual(JSON.parse(text), sizes)
  assert.equal(text, '{\n  "a": {\n    "x": {"size":3}\n  },\n  "b": {\n    "a": {"size":1,"loads":["z"]},\n    "z": {"size":2}\n  }\n}\n')
})

test('measures what a consumer loads for each public entry', async t => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'umstack-size-')))
  t.after(() => rm(root, { recursive: true, force: true }))
  const write = async (file, content) => {
    await mkdir(dirname(join(root, file)), { recursive: true })
    await writeFile(join(root, file), content)
  }
  const target = (name, manifest) => ({ directory: pathToFileURL(`${join(root, name)}/`), manifest })
  const script = name => ({ types: `./dist/${name}.d.ts`, import: `./dist/${name}.js` })
  const all = [
    target('core', { name: '@umstack/core', exports: { './types': { types: './dist/types.d.ts' }, './css/card': './dist/card.css' } }),
    target('demo', {
      name: '@umstack/demo',
      dependencies: { '@umstack/core': 'workspace:*' },
      peerDependencies: { react: '*' },
      exports: { '.': script('index'), './button': script('button'), './card': script('card'), './badge': script('badge'), './board': script('board'), './list': script('list') },
    }),
    target('cli', { name: '@umstack/cli', exports: { '.': script('index') } }),
  ]
  const targets = measuredPackages(all)
  assert.deepEqual(targets.map(({ manifest }) => manifest.name), ['@umstack/core', '@umstack/demo'])
  await assert.rejects(measurePackages(targets), /@umstack\/core\/css\/card is not built .*pnpm build/)

  await write('core/dist/card.css', '.card { color: red }')
  await write('demo/dist/index.js', `export * from './button.js'\nexport * from './card.js'\nexport * from './badge.js'`)
  // A facade over a shared chunk, as the Vue build emits.
  await write('demo/dist/button.js', `import { t } from './button-Ab12.js'\nexport { t as Button }`)
  await write('demo/dist/button-Ab12.js', `import { jsx } from 'react/jsx-runtime'\nexport const t = props => jsx('button', props)`)
  await write('demo/dist/card.js', `import '../../core/dist/card.css'\nimport { t } from './button-Ab12.js'\nexport const Card = props => [t(props), 'card']`)
  await write('demo/dist/badge.js', `export const Badge = () => 'badge'`)

  // A facade that also passes on a helper from core, which other components load too.
  await write('core/dist/index.js', `export const move = items => [...items].reverse()`)
  await write('demo/dist/Board-Cd34.js', `export const Board = () => 'board'`)
  await write('demo/dist/board.js', `export { Board } from './Board-Cd34.js'\nexport { move } from '../../core/dist/index.js'`)
  await write('demo/dist/list.js', `import { move } from '../../core/dist/index.js'\nexport const List = items => move(items)`)

  const first = await measurePackages(targets)
  assert.deepEqual(await measurePackages(targets), first)
  assert.deepEqual(Object.keys(first['@umstack/core']), ['css/card'])
  const demo = first['@umstack/demo']
  assert.deepEqual(Object.keys(demo), ['.', 'button', 'card', 'badge', 'board', 'list'])
  assert.deepEqual(demo.card.loads, ['button', 'css/card'])
  assert.equal(demo.button.loads, undefined)
  assert.equal(demo.badge.loads, undefined)
  assert.equal(demo.list.loads, undefined, 'sharing core code is not loading the component that re-exports it')
  assert.ok(demo.button.size < 150, `the framework must not be counted: ${demo.button.size} B`)

  const words = Array.from({ length: 80 }, (_, index) => (index * 7919 % 9973).toString(36)).join(' ')
  await write('demo/dist/badge.js', `export const Badge = () => ${JSON.stringify(words)}`)
  const { failures } = compareSizes(first, await measurePackages(targets))
  assert.equal(failures.length, 1)
  assert.match(failures[0], /^@umstack\/demo\/badge grew: /)
})

test('checkCssLimits enforces per-component and total CSS byte caps and reports heaviest stylesheets', () => {
  assert.equal(cssLimitFor('css/button'), 2700)
  assert.equal(cssLimitFor('css'), 90_000)

  const ok = checkCssLimits({
    '@umstack/core': {
      css: { size: 36_000 },
      'css/button': { size: 1500 },
      'css/date-input': { size: 2300 },
      '.': { size: 1 },
    },
  })
  assert.deepEqual(ok.failures, [])
  assert.deepEqual(
    heaviestCss({
      '@umstack/core': {
        css: { size: 36_000 },
        'css/button': { size: 1500 },
        'css/date-input': { size: 2300 },
      },
    }, 2),
    ['@umstack/core/css/date-input 2,300 B / 2,700 B', '@umstack/core/css/button 1,500 B / 2,700 B'],
  )

  const over = checkCssLimits({
    '@umstack/core': {
      css: { size: 91_000 },
      'css/huge': { size: 2800 },
    },
  })
  assert.equal(over.failures.length, 2)
  assert.match(over.failures[0], /@umstack\/core\/css exceeds CSS limit: 91,000 B > 90,000 B/)
  assert.match(over.failures[1], /@umstack\/core\/css\/huge exceeds CSS limit: 2,800 B > 2,700 B/)
})
