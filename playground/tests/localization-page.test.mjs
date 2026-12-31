import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#localization')
class NoObserver { observe() {} unobserve() {} disconnect() {} }
window.ResizeObserver = globalThis.ResizeObserver = NoObserver
window.matchMedia = globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })

await import('@umstack/web')
const { setLocale } = await import('../src/i18n.ts')
const { docsPageTitle } = await import('../src/docs-pages.ts')
const { parseRoute } = await import('../src/shell-routing.ts')
const { renderPageText } = await import('../src/views/page-text.ts')
const { buildLocalizationCatalog, renderLocalizationPage } = await import('../src/views/localization.ts')
const { localePreview } = await import('../src/locale-preview.ts')

const main = document.querySelector('main')
let dispose
/** Element updates that follow a language change run in microtasks. */
const settle = () => new Promise(resolve => setImmediate(resolve))
async function open(locale) {
  await setLocale(locale)
  dispose = renderPageText(main, renderLocalizationPage)
  await settle()
}
const stage = () => main.querySelector('.localization-demo__stage')
const cards = () => [...stage().querySelector('.localization-demo__grid').querySelectorAll('.localization-demo__card-value')].map(card => card.textContent.replace(/\s/g, ' '))
const field = label => [...main.querySelectorAll('input[type="search"]')].find(input => input.getAttribute('aria-label') === label)
function type(input, value) {
  input.value = value
  input.dispatchEvent(new window.Event('input', { bubbles: true }))
}

afterEach(() => { dispose?.(); main.replaceChildren() })

test('the address of the page opens it', () => {
  assert.deepEqual(parseRoute('#localization', () => false), { kind: 'localization' })
})

test('the catalog lists every built-in text in seven languages without a gap', () => {
  const { rows, stats } = buildLocalizationCatalog()
  assert.ok(rows.length > 800)
  assert.deepEqual(stats.map(({ code, gaps, source, nativeChecked }) => [code, gaps, source, nativeChecked]), [
    ['en', 0, 'built-in', true], ['uk', 0, 'built-in', true], ['pl', 0, 'built-in', false], ['de', 0, 'built-in', false],
    ['fr', 0, 'app', false], ['es', 0, 'app', false], ['ar', 0, 'app', false],
  ])
})

test('dates, numbers, order, names of buttons and direction change with the language, and typed text stays', async () => {
  await open('en')
  const next = () => stage().querySelector('um-pagination button:last-of-type').getAttribute('aria-label')
  assert.equal(cards()[1], 'Mar 15, 2026')
  assert.equal(cards()[2], '12,345.67')
  const englishNext = next()
  const number = stage().querySelector('um-number-input input')
  assert.equal(number.value, '12.5')
  number.value = '40'

  await setLocale('de')
  await settle()
  assert.equal(cards()[1], '15.03.2026')
  assert.equal(cards()[2], '12.345,67')
  assert.equal(cards()[4], 'gestern')
  assert.notEqual(next(), englishNext)
  assert.equal(stage().querySelector('um-number-input input'), number)
  assert.equal(number.value, '40')

  await setLocale('ar')
  await settle()
  assert.match(cards()[0], /^ar \(RTL\)$/)
  assert.equal(stage().closest('um-locale').getAttribute('dir'), 'rtl')
  // Six plural forms give six different texts for 0, 1, 2, 5, 11 and 100; the card shows the first five.
  assert.equal(new Set(cards()[7].split(' · ').slice(0, 5).map(text => text.replace(/[\d٠-٩]+/g, '#'))).size, 5)
})

test('search ignores accents, and the order follows the language', async () => {
  await open('en')
  const words = field('Search words')
  const found = () => words.nextElementSibling.textContent
  type(words, 'cafe')
  assert.equal(found(), 'Café')
  type(words, 'strasse')
  assert.equal(found(), 'Straße')
  type(words, 'nothing like this')
  assert.equal(found(), 'No words found.')

  await setLocale('uk')
  type(words, '')
  const list = found()
  assert.ok(list.indexOf('Ґалаґан') < list.indexOf('Єнот') && list.indexOf('Єнот') < list.indexOf('Їжак'), list)
})

test('a language of the app replaces its own texts and keeps English for the others', async () => {
  await open('uk')
  const own = main.querySelector('um-locale um-locale')
  const names = [...own.querySelectorAll('button[aria-label]')].map(button => button.getAttribute('aria-label'))
  assert.ok(names.includes('Pagina successiva') && names.includes('Aumenta valore'), names.join(' | '))
  assert.ok(!names.some(name => /[а-яіїєґ]/i.test(name)), names.join(' | '))
})

test('the table of texts is filtered without accents, also in Arabic', async () => {
  await open('en')
  const filter = field('Filter by key or text…')
  const keys = () => [...main.querySelectorAll('.localization-catalog__key')].map(cell => cell.textContent)
  const all = keys().length
  type(filter, 'DIALOG.close')
  assert.ok(keys().includes('dialog.close') && keys().length < all / 10)
  type(filter, 'schliessen')
  assert.ok(keys().includes('dialog.close'))
  type(filter, 'إغلاق')
  const exact = keys()
  assert.ok(exact.length > 0)
  type(filter, 'اغلاق')
  assert.deepEqual(keys(), exact)
})

test('without a translation the text is English and marked as English, under a title in the chosen language', async () => {
  await open('ar')
  const page = main.querySelector('.page-text')
  const heading = main.querySelector('h1')
  assert.deepEqual([page.lang, page.dir], ['en', 'ltr'])
  assert.equal(main.querySelectorAll('[role="note"]').length, 1)
  assert.equal(heading.textContent, docsPageTitle('localization'))
  assert.deepEqual([heading.lang, heading.dir], ['ar', 'rtl'])
  dispose()

  await open('uk')
  assert.equal(main.querySelector('.page-text'), null)
  assert.equal(main.querySelector('h1').textContent, 'Локалізація')
})

test('the guides cover the whole topic, for people and for agents, in both languages', async () => {
  for (const locale of ['en', 'uk']) {
    await open(locale)
    const guides = [...main.querySelectorAll('h3')].filter(heading => /^\d\d \//.test(heading.textContent))
    assert.equal(guides.length, 10)
    for (const guide of guides) {
      assert.ok(guide.nextElementSibling.textContent.length > 60)
      assert.equal(guide.nextElementSibling.nextElementSibling.dir, 'ltr')
    }
    dispose()
    main.replaceChildren()
  }
})

test('the demo of the provider has a pack of the library, a pack of the app and one replaced text', async () => {
  await setLocale('en')
  dispose = localePreview(main)
  const next = scope => [...main.querySelectorAll(`${scope} um-pagination button`)].map(button => button.getAttribute('aria-label'))
  for (let turn = 0; turn < 50 && !next('[lang="ar"]').some(name => /[\u0600-\u06ff]/.test(name)); turn++) await settle()
  assert.ok(next('[lang="uk"]').includes('Наступна сторінка'), next('[lang="uk"]').join())
  assert.ok(next('[lang="ar"]').some(name => /[\u0600-\u06ff]/.test(name)))
  assert.equal(main.querySelector('um-locale[lang="ar"]').getAttribute('dir'), 'rtl')
  assert.ok(next('[data-own-text]').includes('More courses') && next('[data-own-text]').includes('Previous page'))
})
