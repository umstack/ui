import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#migration')

const { registry } = await import('../src/registry.ts')
const { setLocale } = await import('../src/i18n.ts')
await setLocale('en')
const { MIGRATION_GUIDES, filterMigrationMappings } = await import('../src/migration-model.ts')
const { renderMigrationPage } = await import('../src/views/migration.ts')

const main = document.querySelector('main')
const guides = Object.entries(MIGRATION_GUIDES)

afterEach(async () => {
  main.replaceChildren()
  await setLocale('en')
})

/** Reports type errors of files that exist only here, next to the real packages. */
function typeErrors(files) {
  const folder = fileURLToPath(new URL('../src/', import.meta.url))
  const sources = new Map(Object.entries(files).map(([name, code]) => [`${folder}__${name}.tsx`, code]))
  const options = {
    strict: true, noEmit: true, skipLibCheck: true, types: [],
    target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, jsxImportSource: 'react',
  }
  const host = ts.createCompilerHost(options)
  const { fileExists, readFile, getSourceFile } = host
  host.fileExists = name => sources.has(name) || fileExists(name)
  host.readFile = name => sources.get(name) ?? readFile(name)
  host.getSourceFile = (name, target, ...rest) => sources.has(name)
    ? ts.createSourceFile(name, sources.get(name), target)
    : getSourceFile(name, target, ...rest)
  return ts.getPreEmitDiagnostics(ts.createProgram([...sources.keys()], options, host))
    .map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, ' '))
}

test('every component, prop and code sample exists in @umstack/react', () => {
  const components = new Set(guides.flatMap(([, guide]) => guide.componentMap.flatMap(row => row.umstack)))
  const props = guides.flatMap(([, guide]) => guide.propMap.flatMap(({ uses }) =>
    Object.entries(uses).flatMap(([component, names]) => names.map(name => [component, name]))))
  const names = `import type { ComponentProps } from 'react'
import * as U from '@umstack/react'
void [${[...components].map(name => `U.${name}`).join(', ')}]
export const props = [
${props.map(([component, name]) => `  '${name}' satisfies keyof ComponentProps<typeof U.${component}>,`).join('\n')}
]`
  const samples = guides.flatMap(([source, guide]) => guide.examples.map((example, index) =>
    [`${source}${index}`, example.afterCode.replace("import '@umstack/core/css'\n", '')]))
  assert.deepEqual(typeErrors({ names, ...Object.fromEntries(samples) }), [])
})

test('the type check of this test notices a wrong prop and a missing component', () => {
  const errors = typeErrors({
    wrong: `import { Input, AlertDialog, Label } from '@umstack/react'
export const a = <Input invalid />
export const b = <AlertDialog confirmLabel="Yes" />
void Label`,
  })
  assert.equal(errors.length, 3, errors.join('\n'))
})

test('every row leads to a page of the catalog, and a prop row says where the new name works', () => {
  const known = new Set(registry.map(entry => entry.slug))
  for (const [source, { componentMap, propMap }] of guides) {
    assert.deepEqual(componentMap.filter(row => row.slugs.length === 0 || row.umstack.length === 0), [], source)
    assert.deepEqual(componentMap.flatMap(row => row.slugs).filter(slug => !known.has(slug)), [], source)
    assert.equal(new Set(componentMap.map(row => row.source)).size, componentMap.length, source)
    for (const row of propMap) {
      const used = new Set(Object.values(row.uses).flat())
      const named = row.after.split(', ').map(name => name.replace(/=.*/, '')).filter(name => !name.startsWith('--'))
      assert.deepEqual(named.filter(name => !used.has(name)), [], `${row.before} → ${row.after}`)
    }
  }
})

test('components that people know from the old libraries are listed', () => {
  const missing = (source, names) => {
    const listed = MIGRATION_GUIDES[source].componentMap.flatMap(row => row.source.split(', '))
    return names.filter(name => !listed.includes(name))
  }
  assert.deepEqual(missing('heroui', [
    'Accordion', 'Alert', 'Autocomplete', 'Avatar', 'Badge', 'Breadcrumbs', 'Button', 'ButtonGroup', 'Calendar', 'Card', 'Checkbox',
    'CheckboxGroup', 'Chip', 'CircularProgress', 'Code', 'DateInput', 'DatePicker', 'DateRangePicker', 'Divider', 'Drawer', 'Dropdown',
    'Form', 'Image', 'Input', 'InputOtp', 'Kbd', 'Link', 'Listbox', 'Modal', 'Navbar', 'NumberInput', 'Pagination', 'Popover', 'Progress',
    'RadioGroup', 'RangeCalendar', 'ScrollShadow', 'Select', 'Skeleton', 'Slider', 'Snippet', 'Spacer', 'Spinner', 'Switch', 'Table',
    'Tabs', 'Textarea', 'TimeInput', 'ToastProvider', 'Tooltip', 'User',
  ]), [])
  assert.deepEqual(missing('react-aria', [
    'Breadcrumbs', 'Button', 'Calendar', 'Checkbox', 'CheckboxGroup', 'ColorPicker', 'ComboBox', 'DateField', 'DatePicker', 'DateRangePicker',
    'Dialog', 'Disclosure', 'DropZone', 'FileTrigger', 'Form', 'Link', 'ListBox', 'Menu', 'Meter', 'Modal', 'NumberField', 'Popover',
    'ProgressBar', 'RadioGroup', 'RangeCalendar', 'SearchField', 'Select', 'Separator', 'Slider', 'Switch', 'Table', 'Tabs', 'TagGroup',
    'TextField', 'TimeField', 'ToggleButton', 'Toolbar', 'Tooltip', 'Tree',
  ]), [])
})

test('the filter finds old names, new names and words of a note in both languages', () => {
  const sources = (source, query) => filterMigrationMappings(MIGRATION_GUIDES[source].componentMap, query, registry).map(row => row.source)
  assert.deepEqual(sources('react-aria', 'combobox'), ['ComboBox'])
  assert.deepEqual(sources('react-aria', 'TreeView'), ['Tree, TreeItem'])
  assert.deepEqual(sources('heroui', ' діапазон дат '), [])
  assert.deepEqual(sources('heroui', 'діапазону дат'), ['DateRangePicker, RangeCalendar'])
})

test('the page changes the library with the keyboard, keeps it in the address and says how many rows were found', () => {
  renderMigrationPage(main, 'heroui')
  const [heroui, reactAria] = main.querySelectorAll('[role="tab"]')
  assert.equal(heroui.getAttribute('aria-selected'), 'true')

  heroui.focus()
  heroui.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
  assert.equal(document.activeElement, reactAria)
  assert.equal(reactAria.getAttribute('aria-selected'), 'true')
  assert.equal(location.hash, '#migration/react-aria')
  assert.match(main.querySelector('.migration__summary').textContent, /React Aria Components/)

  const filter = main.querySelector('.migration__filter')
  const search = (value) => {
    filter.value = value
    filter.dispatchEvent(new window.Event('input', { bubbles: true }))
  }
  const found = main.querySelector('[role="status"]')
  search('combobox')
  assert.equal(found.textContent, 'Rows found: 1')
  search('zzzz')
  assert.equal(main.querySelector('.migration__empty').textContent, 'Nothing matches “zzzz”.')
  search('')
  assert.equal(found.textContent, '')
})

test('the page is translated and every scrolling area has its own name', async () => {
  await setLocale('uk')
  renderMigrationPage(main, 'react-aria')
  assert.equal(main.querySelector('h1').textContent, 'Перехід із HeroUI або React Aria')
  const names = [...main.querySelectorAll('[tabindex="0"][role="region"]')].map(item => item.getAttribute('aria-label'))
  assert.equal(names.length, 6)
  assert.equal(new Set(names).size, 6)
  assert.ok(names.every(name => /[а-яіїєґ]/i.test(name)))
})
