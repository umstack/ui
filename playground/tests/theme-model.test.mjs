import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import './support/source-modules.mjs'

const { readDefaultFont, readThemeTokens } = await import('../src/theme-tokens.ts')
const { contrastRatio, deriveShade, parseColor, toHex } = await import('../src/theme-color.ts')
const { createDraft, labelShadeSteps, parseFonts, ThemeModel } = await import('../src/theme-model.ts')

const coreCss = name => readFileSync(new URL(`../../packages/core/src/css/${name}.css`, import.meta.url), 'utf8')
const tokens = readThemeTokens(coreCss('theme'))
const model = new ThemeModel(tokens)

test('reads every core token with its light and dark value', () => {
  // The reading direction and the density and text size of a page are not part of a theme.
  const theme = coreCss('theme')
    .replace(/:where\([^{}]*\[dir=[^{}]*\{[^{}]*\}/g, '')
    .replace(/:where\(:root\) \{[^{}]*\}/, '')
  const declared = new Set(theme.match(/--um-[\w-]+(?=\s*:)/g))
  assert.deepEqual(new Set(tokens.map(token => `--um-${token.name}`)), declared)
  assert.deepEqual(tokens.find(token => token.name === 'danger-solid'), {
    name: 'danger-solid', light: 'var(--um-danger-600)', dark: 'var(--um-danger-300)',
  })
  assert.throws(() => readThemeTokens(':root { --um-primary: #fff; }'), /no light or dark/)
  assert.match(readDefaultFont(coreCss('preflight')), /^ui-sans-serif, system-ui, sans-serif/)
})

test('offers each fill that core pairs with a text colour, and sizes that have a real scale', () => {
  assert.deepEqual(model.pairs.map(pair => pair.name), [
    'background', 'content1', 'content2', 'content3', 'content4',
    'default', 'primary', 'secondary', 'success', 'warning', 'danger', 'danger-solid',
  ])
  assert.deepEqual(model.sizeGroups.flatMap(group => group.tokens.map(token => token.name)), [
    'radius-small', 'radius-medium', 'radius-large',
    'font-size-tiny', 'font-size-small', 'font-size-medium', 'font-size-large',
    'line-height-tiny', 'line-height-small', 'line-height-medium', 'line-height-large',
  ])
})

test('checks the label shades that core uses for bordered buttons', () => {
  const bordered = /&\[data-variant="bordered"\] \{([\s\S]*?)\n {4}\}/.exec(coreCss('button'))[1]
  const used = Object.fromEntries([...bordered.matchAll(/ color: var\(--um-(\w+)-(\d+)\)/g)].map(match => [match[1], match[2]]))
  assert.deepEqual(used, { ...labelShadeSteps })
})

test('computes WCAG contrast', () => {
  const ratio = (a, b) => contrastRatio(parseColor(a), parseColor(b))
  assert.equal(ratio('#000', '#ffffff'), 21)
  assert.ok(Math.abs(ratio('#777777', '#ffffff') - 4.478) < 0.001)
  assert.equal(parseColor('hsl(0 0% 6.67% / 0.15)'), null)
})

test('derived shades reproduce core shades for the default colours', () => {
  const byName = new Map(tokens.map(token => [token.name, token]))
  for (const scheme of ['light', 'dark']) {
    const base = parseColor(byName.get('primary')[scheme])
    for (const step of ['100', '300', '700', '800']) {
      const expected = parseColor(byName.get(`primary-${step}`)[scheme])
      const actual = deriveShade(base, base, expected)
      for (const channel of ['r', 'g', 'b']) {
        assert.ok(Math.abs(actual[channel] - expected[channel]) < 10, `${scheme} ${step} ${toHex(actual)} ${toHex(expected)}`)
      }
    }
  }
})

test('outputs nothing for the default theme and only changed values otherwise', () => {
  const draft = createDraft()
  assert.equal(model.toCss(draft), '')
  assert.equal(model.encode(draft), '')

  draft.shades = false
  assert.ok(model.setColor(draft, 'light', 'primary', '#0F766E'))
  assert.ok(model.setSize(draft, 'radius-medium', 4))
  assert.equal(model.toCss(draft), `:root,
[data-theme],
.light,
.dark {
  --um-radius-medium: 4px;
}

:root:not([data-theme="dark"], .dark),
[data-theme="light"],
.light {
  --um-primary: #0f766e;
}`)

  // Choosing the default again is not a change.
  assert.ok(model.setColor(draft, 'light', 'primary', '#006fee'))
  assert.ok(model.setSize(draft, 'radius-medium', 12))
  assert.equal(model.toCss(draft), '')
})

test('a colour that is the same in both schemes is written once', () => {
  const draft = createDraft()
  draft.shades = false
  model.setColor(draft, 'light', 'primary', '#0f766e')
  model.setColor(draft, 'dark', 'primary', '#0f766e')
  assert.equal(model.toCss(draft).match(/--um-primary/g).length, 1)
  assert.match(model.toCss(draft), /^:root,\n\[data-theme\]/)
})

test('changed colours carry their shades, and tokens that point at a shade follow', () => {
  const draft = createDraft()
  const before = model.resolve(draft, 'light').hex('danger-solid')
  model.setColor(draft, 'light', 'danger', '#7c3aed')
  const colors = model.resolve(draft, 'light')
  assert.equal(colors.overrides.has('danger-700'), true)
  assert.equal(colors.overrides.has('danger-solid'), false)
  assert.notEqual(colors.hex('danger-solid'), before)
  assert.equal(colors.hex('danger-solid'), colors.hex('danger-600'))
  assert.equal(model.resolve(draft, 'dark').overrides.size, 0)

  // Choosing what the shade already gives adds nothing to the CSS.
  model.setColor(draft, 'light', 'danger-solid', colors.hex('danger-600'))
  assert.equal(model.resolve(draft, 'light').overrides.has('danger-solid'), false)

  draft.shades = false
  assert.deepEqual([...model.resolve(draft, 'light').overrides.keys()], ['danger', 'danger-solid'])
})

test('low contrast is reported and the chosen colour is kept', () => {
  const draft = createDraft()
  model.setColor(draft, 'light', 'primary', '#ffee00')
  const colors = model.resolve(draft, 'light')
  assert.ok(colors.contrast('primary-foreground', 'primary') < 4.5)
  assert.equal(colors.hex('primary'), '#ffee00')
  assert.equal(colors.hex('primary-foreground'), '#ffffff')
})

test('fonts are quoted, and names that could leave the string are refused', () => {
  const draft = createDraft()
  draft.fonts = parseFonts('Inter, "Source  Sans 3", inherit, sans-serif')
  assert.equal(model.sharedOverrides(draft).get('font-sans'), '"Inter", "Source Sans 3", "inherit", sans-serif')
  assert.match(model.toCss(draft), /button, input, select, textarea/)
  for (const value of ['a"; } body { color: red', 'url(x)', 'A\\', 'A,,B', 'A\nB', '</style>', 'x'.repeat(61)]) {
    assert.equal(parseFonts(value), null, value)
  }
})

test('a theme survives encoding', () => {
  const draft = createDraft()
  model.setColor(draft, 'light', 'primary', '#0f766e')
  model.setColor(draft, 'dark', 'content1-foreground', '#eeeeee')
  model.setSize(draft, 'font-size-small', 0.9375)
  draft.fonts = ['Source Sans 3', 'sans-serif']
  draft.shades = false
  assert.deepEqual(model.decode(model.encode(draft)), { draft, ignored: 0 })
})

test('an address can only set known tokens to valid values', () => {
  const hostile = new URLSearchParams([
    ['light.primary', 'red;}body{display:none'],
    ['light.primary', 'url(https://example.com)'],
    ['light.shadow-small', 'ffffff'],
    ['light.__proto__', 'ffffff'],
    ['neon.primary', 'ffffff'],
    ['radius-small', '4px;color:red'],
    ['radius-small', '9999'],
    ['radius-full', '3'],
    ['font', 'x";}*{color:red'],
    ['shades', 'on'],
    ['constructor', '1'],
  ])
  const { draft, ignored } = model.decode(`${hostile}&dark.primary=22c55e`)
  assert.equal(ignored, 11)
  assert.deepEqual([...draft.colors.dark], [['primary', '#22c55e']])
  model.setColor(draft, 'dark', 'primary', '#006fee')
  assert.equal(model.toCss(draft), '')

  assert.deepEqual(model.decode('light.primary=22c55e&'.repeat(1000)), { draft: createDraft(), ignored: 1 })
  assert.doesNotThrow(() => model.decode('%E0%A4%A&%&=&=='))
})
