import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { componentStylesheets, parseCss, renderDensityCss, renderTextSizeCss, subjectClasses } from '../css-scales.mjs'

const directory = new URL('../../packages/core/src/css/', import.meta.url)
const read = name => readFile(new URL(name, directory), 'utf8')
const files = await Promise.all(componentStylesheets(await read('index.css')).map(async name => ({ name, css: await read(name) })))

const scaleNames = /\s*\* var\(--um-(?:density-[\w-]+|text-scale)\)/g

/** Every declaration with its selectors, as `path { property: value }`. */
function flatten(nodes, path = []) {
  return nodes.flatMap(node => node.property
    ? [{ path, property: node.property, value: node.value }]
    : flatten(node.children, node.prelude === '@layer components' ? path : [...path, node.prelude]))
}

const scoped = css => flatten(parseCss(css))
  .filter(({ path }) => path[0] === ':is([data-density], [data-density] *)' || path[0] === ':is([data-text-size], [data-text-size] *)')
  .map(entry => ({ ...entry, path: entry.path.slice(1) }))

/** What a value is when every multiplier is 1. */
const atDefault = value => value.replace(', unset)', ')').replace(scaleNames, '').replace(/calc\(([\d.]+rem)\)/g, '$1').replace(/max\(1\.5rem, ([\d.]+rem)\)/g, '$1')

const example = css => scoped(renderDensityCss([{ name: 'example.css', css }]))
  .map(({ path, property, value }) => `${path.join(' ')} { ${property}: ${value.replace(/var\(--um-density-([\w-]+)\)/g, '$1')} }`)

test('the committed density and text size styles match the component stylesheets', async () => {
  const hint = 'Run `pnpm css:scales` and commit the two files'
  assert.equal(await read('density.css'), renderDensityCss(files), hint)
  assert.equal(await read('text-size.css'), renderTextSizeCss(files), hint)
})

test('normal density repeats every padding and gap of every component unchanged', () => {
  const spacing = ({ property }) => /^(?:padding[\w-]*|(?:row-|column-)?gap)$/.test(property)
  const plain = value => value.replace(/^(\S+)$/, '$1 $1')
  const source = files.flatMap(({ css }) => flatten(parseCss(css))).filter(entry => spacing(entry) && !entry.path.some(part => part.startsWith('@keyframes')))
  const repeated = scoped(renderDensityCss(files)).filter(spacing)
  assert.ok(source.length > 300)
  assert.deepEqual(
    repeated.map(({ property, value }) => [property, property === 'padding' ? plain(atDefault(value)) : atDefault(value)]),
    source.map(({ property, value }) => [property, property === 'padding' ? plain(value) : value]),
  )
})

test('no control gets smaller than 24px in any density or text size', () => {
  const sizes = [...scoped(renderDensityCss(files)), ...scoped(renderTextSizeCss(files))]
    .filter(({ property, value }) => /height|block-size/.test(property) && value.includes('var(--um-'))
    .filter(({ value }) => /density-control-scale/.test(value))
  assert.ok(sizes.length > 80)
  for (const { path, value } of sizes) assert.match(value, /^max\(1\.5rem, /, `${path.join(' ')} { ${value} }`)
})

test('touch targets keep 44px in every density and text size', () => {
  const touch = files.flatMap(({ css }) => flatten(parseCss(css)))
    .filter(({ property, value }) => /height|block-size/.test(property) && value === '2.75rem')
  assert.ok(touch.length > 20)
  for (const css of [renderDensityCss(files), renderTextSizeCss(files)]) assert.doesNotMatch(css, /2\.75rem \*/)
})

test('a rule keeps its selector and gets the scope on the element it styles', () => {
  assert.deepEqual(example(`
    .field[data-size="sm"] .field-control, .field-control:not([data-size]) { padding: 0.5rem 1rem; }
    .table td { padding: 1rem; }
    .btn { gap: 0.5rem; &[data-size="lg"] { min-height: 3rem; } .group & { gap: 0; } }
  `), [
    '.field[data-size="sm"] &.field-control, &.field-control:not([data-size]) { padding: calc(0.5rem * space-y) calc(1rem * space-x) }',
    '.table &:is(td) { padding: calc(1rem * space-y) calc(1rem * space-x) }',
    '&.btn { gap: calc(0.5rem * scale) }',
    '&.btn &[data-size="lg"] { min-height: max(1.5rem, 3rem * control-scale) }',
    '&.btn .group & { gap: 0 }',
  ])
})

test('a rule inside @scope names the density itself, because `&` is the root of that scope', () => {
  const css = '@layer components { @scope (.box) to (:scope .box) { :scope .box-body { padding: 1rem; } } }'
  assert.deepEqual(example(css), [
    '@scope (.box) to (:scope .box) :scope :is([data-density], [data-density] *).box-body { padding: calc(1rem * space-y) calc(1rem * space-x) }',
  ])
})

test('room for a close button, small icon buttons, touch rules and decorations keep their size', () => {
  assert.deepEqual(example(`
    .alert { padding-inline-end: 2.5rem; padding-top: 0.125rem; }
    .chip-close { padding: 0.25rem; }
    .avatar { height: 2.5rem; }
    .btn { min-height: 1.25rem; }
    @media (pointer: coarse) { .btn { padding: 1rem; min-height: 3rem; } }
  `), [
    '&.alert { padding-inline-end: 2.5rem }',
    '&.alert { padding-top: 0.125rem }',
    '&.chip-close { padding: 0.25rem }',
    '&.btn { min-height: 1.25rem }',
    '@media (pointer: coarse) &.btn { padding: 1rem }',
    '@media (pointer: coarse) &.btn { min-height: 3rem }',
  ])
})

test('larger text can make a control taller and never sets the size of 1rem', () => {
  const css = renderTextSizeCss([{ name: 'example.css', css: '.tab { height: 2rem; font-size: 1.25rem; } .kbd { font-size: 16px; }' }])
  assert.deepEqual(scoped(css).map(({ property, value }) => `${property}: ${value}`), [
    'height: auto',
    'min-height: max(1.5rem, 2rem * var(--um-text-scale) * var(--um-density-control-scale))',
    'font-size: calc(1.25rem * var(--um-text-scale))',
    'font-size: 16px',
  ])
  assert.match(css, /:where\(\[data-text-size\]:not\(:root\), :root\[data-text-size\] > body\) \{ font-size/)
})

test('the parser reads the class names a selector styles', () => {
  assert.deepEqual(subjectClasses('.card:not(.x) > .btn[data-a="b, .c"], .tab:hover'), ['btn', 'tab'])
  assert.deepEqual(subjectClasses('&[data-size="lg"]', ['btn']), ['btn'])
  assert.deepEqual(subjectClasses('.btn::before'), [])
})
