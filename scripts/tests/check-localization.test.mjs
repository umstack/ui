import assert from 'node:assert/strict'
import test from 'node:test'
import {
  checkLocalePacks,
  checkLocalization,
  checkMessageUse,
  findHardcodedTexts,
  findMissingLanguage,
  localizedExports,
  parseLocalePack,
  parseMessageKeys,
} from '../check-localization.mjs'

test('all built-in locale packs are complete with valid plural forms and placeholders', async () => {
  const result = await checkLocalePacks(new URL('../../', import.meta.url))
  assert.ok(result.localesChecked >= 4, `expected at least 4 locales, found ${result.localesChecked}`)
  assert.ok(result.keysChecked > 150, `expected full key catalog, found ${result.keysChecked}`)
  assert.deepEqual(result.failures, [])
})

test('parseLocalePack parses string and plural entries accurately', () => {
  const keys = parseMessageKeys(`
    export interface LocalizedMessages {
      readonly 'demo.close': string
      readonly 'demo.items': PluralMessage
    }
  `)
  assert.equal(keys.get('demo.close'), 'string')
  assert.equal(keys.get('demo.items'), 'plural')

  const parsed = parseLocalePack(`
    export const uk = defineLocale('uk', {
      'demo.close': 'Закрити',
      'demo.items': {
        one: '{count} елемент',
        few: '{count} елементи',
        many: '{count} елементів',
        other: '{count} елемента',
      },
    })
  `)
  assert.equal(parsed?.locale, 'uk')
  assert.equal(parsed?.entries.get('demo.close')?.value, 'Закрити')
  assert.equal(parsed?.entries.get('demo.items')?.forms.get('few'), '{count} елементи')
})

test('flags hard-coded English aria-label, custom validity, and fallback labels', () => {
  assert.equal(findHardcodedTexts('a.tsx', '<button aria-label="Close">x</button>').length, 1)
  assert.equal(findHardcodedTexts('a.ts', "btn.setAttribute('aria-label', 'Dismiss alert')").length, 1)
  assert.equal(findHardcodedTexts('a.ts', "input.setCustomValidity('Please enter a date.')").length, 1)
  assert.equal(findHardcodedTexts('a.tsx', "const closeLabel = props.closeLabel ?? 'Close'").length, 1)
  assert.equal(findHardcodedTexts('a.tsx', "const ariaLabel = props.label || 'Notifications'").length, 1)
})

test('accepts localized i18n.t(...) calls and non-text ARIA tokens', () => {
  assert.deepEqual(findHardcodedTexts('a.tsx', "<button aria-label={i18n.t('dialog.close', 'Close')}>x</button>"), [])
  assert.deepEqual(findHardcodedTexts('a.ts', "btn.setAttribute('aria-label', i18n.t('alert.dismiss', 'Dismiss'))"), [])
  assert.deepEqual(findHardcodedTexts('a.tsx', "const closeLabel = props.closeLabel ?? i18n.t('dialog.close', 'Close')"), [])
  assert.deepEqual(findHardcodedTexts('a.tsx', '<div role="dialog" aria-label=""></div>'), [])
  assert.deepEqual(findHardcodedTexts('a.ts', "input.setCustomValidity('')"), [])
  assert.deepEqual(findHardcodedTexts('a.vue', '<button :aria-label="closeLabel">x</button>'), [])
})

test('flags label tables and English fallbacks that no language can change', () => {
  const table = "const defaultLabels: DemoLabels = {\n  open: 'Open menu',\n  count: n => `${n} items left`,\n}\n"
  assert.deepEqual(findHardcodedTexts('packages/core/src/demo.ts', table).map(({ line, text }) => ({ line, text })), [{ line: 2, text: 'Open menu' }])
  assert.deepEqual(findHardcodedTexts('packages/core/src/demo.ts', `${table}const open = i18n.t('demo.open', defaultLabels.open)`), [])
  assert.deepEqual(findHardcodedTexts('packages/core/src/demo.ts', `${table}const all = names.map(name => t(\`demo.\${name}\`, defaultLabels[name]))`), [])
  const functions = "const demoLabels = {\n  remove: name => `Remove ${name}`,\n  range: (from, to) => `${from} – ${to}`,\n}\nconst close = t('demo.close', 'Close')\n"
  assert.deepEqual(findHardcodedTexts('packages/core/src/demo.ts', functions).map(({ line, text }) => ({ line, text })), [{ line: 2, text: 'Remove ${name}' }])
  assert.equal(findHardcodedTexts('a.tsx', "export function A({\n  label = 'Panels',\n})").length, 1)
  assert.equal(findHardcodedTexts('a.ts', "  readonly label = input('Panels')").length, 1)
  assert.equal(findHardcodedTexts('a.vue', "<span>{{ labels?.closed ?? 'Closed' }}</span>").length, 1)
  assert.equal(findHardcodedTexts('a.tsx', "const copyText = props.labels?.copy ?? 'Copy to other days'").length, 1)
})

test('accepts translated fallbacks, codes and developer errors', () => {
  assert.deepEqual(findHardcodedTexts('a.ts', "const text = i18n?.t('demo.open', 'Open menu') ?? 'Open menu'"), [])
  assert.deepEqual(findHardcodedTexts('a.ts', "const day = spec.weekday ?? 'MO'"), [])
  assert.deepEqual(findHardcodedTexts('a.ts', "const unit = props.unit ?? 'px'"), [])
})

test('flags a fallback that differs from the English pack, an unknown key and an unused key', () => {
  const english = parseLocalePack(`export const en = defineLocale('en', {
    'demo.open': 'Open menu',
    'demo.items': { one: '{count} item', other: '{count} items' },
    'demo.old': 'Not used',
  })`).entries
  const use = (...sources) => checkMessageUse(english, sources.map((source, index) => ({ path: `f${index}.ts`, source })))
  const all = "t('demo.open', 'Open menu'); i18n.t('demo.items', { one: '{count} item', other: '{count} items' }, { count }); raw('demo.old')"
  assert.deepEqual(use(all), [])
  assert.deepEqual(use("t('demo.open', 'Open menu'); t(`demo.${name}`, base[name])"), [])
  assert.match(use(all, "t('demo.open', 'Open the menu')").join(), /f1\.ts:1: .*demo\.open.*differs/)
  assert.match(use(all, "t('demo.items', { one: '{count} item', other: '{count} things' }, { count })").join(), /demo\.items.*differs/)
  assert.match(use(all, "t('demo.missing', 'Missing')").join(), /demo\.missing.*not in LocalizedMessages/)
  assert.match(use("t('demo.open', 'Open menu'); t('demo.items', texts)").join(), /demo\.old.*never used/)
})

test('keeps reading a file after a string that looks like the start of a comment', () => {
  const source = "accept.endsWith('/*')\nconst closeLabel = props.closeLabel ?? 'Close'\n/* a real comment: ?? 'Ignored' */"
  assert.deepEqual(findHardcodedTexts('a.ts', source).map(({ line, text }) => ({ line, text })), [{ line: 2, text: 'Close' }])
})

test('compares a text that comes from a label table with the English pack', () => {
  const english = new Map([['sample.close', { kind: 'string', value: 'Close' }]])
  const source = text => `const defaultLabels = {\n  close: '${text}',\n}\nconst label = i18n.t('sample.close', defaultLabels.close)\n`
  assert.deepEqual(checkMessageUse(english, [{ path: 'a.ts', source: source('Close') }]), [])
  assert.match(checkMessageUse(english, [{ path: 'a.ts', source: source('Shut') }])[0], /"sample\.close" differs/)
})

test('flags a sentence in a ready-made object of core, but not one that only a developer reads', () => {
  const rule = "rules.push({\n  label: `At least ${min} characters`,\n})\nthrow new Error('Give the field a name.')\n"
  assert.deepEqual(findHardcodedTexts('packages/core/src/demo.ts', rule).map(({ line, text }) => ({ line, text })), [{ line: 2, text: 'At least ${min} characters' }])
  assert.deepEqual(findHardcodedTexts('packages/core/src/demo.ts', "rules.push({ label: t('demo.min', 'At least {min} characters', { min }) })"), [])
  assert.deepEqual(findHardcodedTexts('packages/core/src/figma-import.ts', "const message = 'Use a number.'\nreport({ message: 'Use a number.' })"), [])
})

test('flags a component that does not pass the language of the page to core', () => {
  const names = localizedExports([
    {
      path: 'packages/core/src/demo.ts',
      source: [
        'export interface DemoOptions {', '  label?: string', '  i18n?: I18nContextValue', '}',
        'export interface PlainOptions {', '  label?: string', '}',
        'export class DemoState {', '  constructor(id: string, options: DemoOptions = {}) {', '    this.id = id', '  }', '}',
        'export function demoView(options: DemoOptions, id: string) {', '}',
        'export function plainView(options: PlainOptions) {', '}',
      ].join('\n'),
    },
    { path: 'packages/react/src/other.ts', source: 'export interface OtherOptions {\n  i18n?: I18nContextValue\n}\nexport function other(options: OtherOptions) {}' },
  ])
  assert.deepEqual([...names].sort(), ['DemoState', 'demoView'])

  const component = "import { DemoState, demoView } from '@umstack/core'\nconst state = new DemoState(id, props)\n"
  assert.deepEqual(findMissingLanguage(component, names).map(({ line, name }) => ({ line, name })), [{ line: 2, name: 'DemoState' }])
  assert.deepEqual(findMissingLanguage(component.replace('props)', '{ ...props, i18n: useI18n() })'), names), [])
  assert.deepEqual(findMissingLanguage(`${component}const view = useView(props)`, names), [])
  assert.deepEqual(findMissingLanguage("import { plainView } from '@umstack/core'\nplainView(props)", names), [])
  assert.deepEqual(findMissingLanguage('class Counter { run() { this.demoView(1) } }', names), [])
})

test('the repository passes', async () => {
  const { failures } = await checkLocalization(new URL('../../', import.meta.url))
  assert.deepEqual(failures, [])
})
