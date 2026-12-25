import assert from 'node:assert/strict'
import test from 'node:test'
import {
  checkLocalePacks,
  findHardcodedTexts,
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
