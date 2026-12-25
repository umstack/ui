import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { buildFigmaTokens } from '../figma-tokens.mjs'
import { readThemeTokens } from '../theme-tokens.mjs'

const root = new URL('../../', import.meta.url)
const css = (await Promise.all(['theme.css', 'animations.css']
  .map(file => readFile(new URL(`packages/core/src/css/${file}`, root), 'utf8')))).join('\n')

const build = (light, dark = '') => buildFigmaTokens(readThemeTokens(
  `@layer base { :where(:root, .light) { ${light} } :where([data-theme="dark"], .dark) { ${dark} } }`))

test('the reader keeps modes apart, lets dark inherit root values, and ignores comments', () => {
  const { light, dark } = readThemeTokens(`
    :root { /* --um-old: 1px; */ --um-a: 1px; --um-b: 2px; color: var(--um-a) }
    .dark { --um-b: 3px }
  `)
  assert.deepEqual([...light], [['--um-a', '1px'], ['--um-b', '2px']])
  assert.deepEqual([...dark], [['--um-a', '1px'], ['--um-b', '3px']])
})

test('the reader rejects declarations it cannot assign to a mode', () => {
  assert.throws(() => readThemeTokens('@media (pointer: coarse) { :root { --um-a: 1px } }'), /--um-a.*@media/)
  assert.throws(() => readThemeTokens(':root { .card { --um-a: 1px } }'), /--um-a/)
})

test('the reader leaves out the reading direction', () => {
  const { light, dark } = readThemeTokens(':root { --um-a: 1px } :where(:root, [dir="ltr"]) { --um-sign: 1 } [dir="rtl"] { --um-sign: -1 }')
  assert.deepEqual([[...light], [...dark]], [[['--um-a', '1px']], [['--um-a', '1px']]])
})

test('values use the units and scales Figma imports', () => {
  const { light, dark, skipped } = build(
    `--um-primary: hsl(212.02 100% 46.67%); --um-divider: hsl(0 0% 6.67% / 0.15); --um-white: #fff; --um-tint: rgb(243 18 96);
     --um-font-size-small: 0.875rem; --um-radius-none: 0; --um-duration-enter: 500ms; --um-opacity-hover: .8; --um-scale: 1.5;`,
    '--um-divider: hsl(0 0% 100% / 0.15); --um-opacity-hover: .9;',
  )
  assert.deepEqual(skipped, [])
  assert.deepEqual(light.color.primary, {
    $type: 'color',
    $value: { colorSpace: 'srgb', components: [0, 0.4353, 0.9334], alpha: 1, hex: '#006FEE' },
  })
  assert.equal(light.color.divider.$value.hex, '#111111')
  assert.equal(light.color.divider.$value.alpha, 0.15)
  assert.equal(dark.color.divider.$value.hex, '#FFFFFF')
  assert.equal(light.color.white.$value.hex, '#FFFFFF')
  assert.equal(light.color.tint.$value.hex, '#F31260')
  assert.deepEqual(light.dimension['font-size-small'].$value, { value: 14, unit: 'px' })
  assert.deepEqual(light.dimension['radius-none'].$value, { value: 0, unit: 'px' })
  assert.deepEqual(light.duration['duration-enter'].$value, { value: 0.5, unit: 's' })
  assert.equal(light.number['opacity-hover'].$value, 80)
  assert.equal(dark.number['opacity-hover'].$value, 90)
  assert.equal(light.number.scale.$value, 1.5)
})

test('a value that fails in one mode is reported and left out of both files', () => {
  const { light, dark, skipped } = build(
    `--um-a: 1px; --um-b: #000; --um-c: #000; --um-link: var(--um-a); --um-shadow-small: 0 0 1px #000;
     --um-ease: ease; --um-lost: var(--um-gone); --um-loop: var(--um-loop); --um-kept: 1px;`,
    '--um-a: calc(1px + 1rem); --um-b: color-mix(in srgb, red, blue); --um-c: 2px; --um-extra: 1px;',
  )
  assert.deepEqual(light, { dimension: { kept: { $type: 'dimension', $value: { value: 1, unit: 'px' } } } })
  assert.deepEqual(dark, light)
  assert.deepEqual(skipped.map(({ name }) => name).sort(), [
    '--um-a', '--um-b', '--um-c', '--um-ease', '--um-extra', '--um-link', '--um-loop', '--um-lost', '--um-shadow-small',
  ])
  assert.deepEqual(skipped.find(({ name }) => name === '--um-b'), {
    name: '--um-b',
    light: '#000',
    dark: 'color-mix(in srgb, red, blue)',
    reason: 'The browser computes this value, so there is no fixed value to export.',
  })
})

test('a reference is skipped when its target fails only in the other mode', () => {
  const { light, dark, skipped } = build(
    '--um-a: 1px; --um-b: 2px; --um-link: var(--um-a);',
    '--um-a: calc(1px + 1rem); --um-link: var(--um-b);',
  )
  assert.deepEqual(Object.keys(light.dimension), ['b'])
  assert.deepEqual(Object.keys(dark.dimension), ['b'])
  assert.equal(skipped.find(({ name }) => name === '--um-link').reason, 'It refers to --um-a, which is not exported.')
})

test('every theme value is exported in both modes or reported', () => {
  const { light, dark, skipped } = buildFigmaTokens(readThemeTokens(css))
  const list = tokens => Object.entries(tokens).flatMap(([group, entries]) =>
    Object.entries(entries).map(([name, token]) => ({ path: `${group}.${name}`, name: `--um-${name}`, ...token })))
  const theme = css.replace(/:where\([^{}]*\[dir=[^{}]*\{[^{}]*\}/g, '')
  const declared = new Set([...theme.matchAll(/^\s*(--um-[\w-]+):/gm)].map(match => match[1]))
  const modes = [list(light), list(dark)]

  for (const tokens of modes) {
    assert.deepEqual([...tokens, ...skipped].map(({ name }) => name).sort(), [...declared].sort())
    const types = new Map(tokens.map(({ path, $type }) => [path, $type]))
    for (const { path, $type, $value } of tokens) {
      if (typeof $value === 'string') {
        assert.equal(types.get($value.slice(1, -1)), $type, `${path} refers to a missing or different type`)
      } else if ($type === 'color') {
        const fromComponents = $value.components.map(channel => Math.round(channel * 255).toString(16).padStart(2, '0')).join('')
        assert.equal($value.hex, `#${fromComponents}`.toUpperCase(), path)
      }
    }
  }
  assert.deepEqual(modes[0].map(({ path, $type }) => [path, $type]), modes[1].map(({ path, $type }) => [path, $type]))
  assert.equal(light.color['danger-solid'].$value, '{color.danger-600}')
  assert.equal(dark.color['danger-solid'].$value, '{color.danger-300}')
  assert.equal(light.color.background.$value.hex, '#FFFFFF')
  assert.equal(dark.color.background.$value.hex, '#000000')
})

test('the committed Figma files match the CSS', () => {
  const script = fileURLToPath(new URL('scripts/export-figma-tokens.mjs', root))
  const result = spawnSync(process.execPath, [script, '--check'], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
})
