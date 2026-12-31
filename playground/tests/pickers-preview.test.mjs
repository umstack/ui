import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { after, afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

// Node cannot load the JSX of the Remix example, which each page adds later.
registerHooks({
  resolve: (specifier, context, next) => specifier === './remix-pickers'
    ? { url: 'data:text/javascript,export const mountRemixPicker = () => () => {}', shortCircuit: true }
    : next(specifier, context),
})
installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#mention-field')

await import('@umstack/web')
const previews = await import('../src/pickers-previews.ts')
const { setLocale } = await import('../src/i18n.ts')
const main = document.querySelector('main')
let dispose

afterEach(() => {
  dispose?.()
  dispose = undefined
  main.replaceChildren()
})
after(() => setLocale('en'))

function open(name) {
  dispose = previews[name](main)
}

const pages = {
  mentionFieldPreview: ['Review comment', 'Коментар до перевірки'],
  filterBuilderPreview: ['Course filters', 'Фільтри курсів'],
  countryPickerPreview: ['Country of residence', 'Країна проживання'],
  languagePickerPreview: ['Interface language', 'Мова інтерфейсу'],
  timeZonePickerPreview: ['Class time zone', 'Часовий пояс занять'],
  currencyPickerPreview: ['Invoice currency', 'Валюта рахунку'],
  emojiPickerPreview: ['Course icon', 'Емодзі курсу'],
}

for (const [name, [en, uk]] of Object.entries(pages)) {
  test(`${name} opens in every language of the playground`, async () => {
    for (const [locale, label] of [['en', en], ['uk', uk], ['pseudo', en]]) {
      await setLocale(locale)
      open(name)
      assert.equal(main.querySelector('um-form [label]').getAttribute('label'), label)
      dispose()
    }
  })
}

test('the Ukrainian pages show no built-in English text', async () => {
  await setLocale('uk')
  for (const name of Object.keys(pages)) {
    open(name)
    for (const node of main.querySelectorAll('[dir="rtl"]')) node.remove()
    const texts = [...main.querySelectorAll('button, label, legend, input, textarea, option, p')].flatMap(element => [
      element.closest('[lang]:not([lang="uk"])') ? '' : element.textContent,
      element.getAttribute('aria-label') ?? '',
      element.getAttribute('placeholder') ?? '',
    ])
    const english = texts.filter(text => /\b(?:choose|search|clear|condition|group|field|add|remove|match|message|skin|emoji|used)\b/i.test(text))
    assert.deepEqual(english, [], name)
    dispose()
  }
})

test('the course filter lists the matching courses in the language of the page', async () => {
  await setLocale('uk')
  open('filterBuilderPreview')
  assert.equal(main.querySelector('[data-summary]').textContent, 'Статус = Відкритий І Кредити ≥ 3 → Лінійна алгебра, Органічна хімія')
})
