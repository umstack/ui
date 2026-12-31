import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

function moduleUrl(file) {
  const source = readFileSync(new URL(file, import.meta.url), 'utf8')
  // The URL goes into a single-quoted import, and encodeURIComponent keeps apostrophes.
  return `data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source)).replaceAll("'", '%27')}`
}

const storageKey = 'umstack-playground-locale'
const codes = ['en', 'uk', 'pl', 'de', 'fr', 'es', 'ar']
const { registry } = await import(moduleUrl('../src/registry.ts'))
const { catalogUk } = await import('../src/catalog-uk.ts')
const bundles = Object.fromEntries(await Promise.all(codes.map(async code => [code, (await import(`../src/ui-locales/${code}.ts`)).uiLocale])))
const packs = {
  en: (await import('@umstack/core/locales/en')).en,
  uk: (await import('@umstack/core/locales/uk')).uk,
  pl: (await import('@umstack/core/locales/pl')).pl,
  de: (await import('@umstack/core/locales/de')).de,
  fr: (await import('../src/locales/fr.ts')).fr,
  es: (await import('../src/locales/es.ts')).es,
  ar: (await import('../src/locales/ar.ts')).ar,
}

let visit = 0
/** A new visit: its own module state, address, storage and browser languages. */
async function open({ saved = null, languages = ['en-US'], search = '', blocked = false } = {}) {
  const window = installPage('<!doctype html><html lang="en"><body></body></html>', `http://localhost:3000/${search}#button`)
  // `installPage` keeps the globals of an earlier page, and a new visit has its own address.
  Object.assign(globalThis, { location: window.location, history: window.history })
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { languages } })
  if (saved) window.localStorage.setItem(storageKey, saved)
  if (blocked) {
    const refuse = () => { throw new Error('Storage blocked') }
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: refuse, setItem: refuse } })
  }
  return import(`../src/i18n.ts?visit=${++visit}`)
}
const page = () => [document.documentElement.lang, document.documentElement.dir]
const saved = () => window.localStorage.getItem(storageKey)

const placeholders = value => [...new Set((typeof value === 'string' ? value : Object.values(value).join(' ')).match(/\{\w+\}/g) ?? [])].sort()

/** Every text of one language exists, is not empty, has the placeholders of English and every plural form of the language. */
function checkTexts(code, texts, english) {
  assert.deepEqual(Object.keys(texts).sort(), Object.keys(english).sort(), `${code}: other keys than English`)
  // French and Spanish have one more form from a million on, where the general form is used.
  const rules = new Intl.PluralRules(code)
  const forms = new Set([1.5, ...Array(200).keys()].map(count => rules.select(count)))
  for (const [key, value] of Object.entries(texts)) {
    assert.equal(typeof value, typeof english[key], `${code} ${key}`)
    assert.deepEqual(placeholders(value), placeholders(english[key]), `${code} ${key}: other placeholders than English`)
    if (typeof value === 'string') assert.ok(value.trim(), `${code} ${key} is empty`)
    else for (const form of forms) assert.ok(value[form]?.trim(), `${code} ${key} has no form "${form}"`)
  }
}

// Words that are the same in both languages.
const sameAsEnglish = {
  uk: ['preview.rtl'],
  pl: ['status.beta', 'preview.tablet', 'preview.rtl', 'page.import'],
  de: ['theme.system', 'status.beta', 'preview.tablet', 'preview.rtl', 'page.import'],
  fr: ['status.stable', 'preview.mobile', 'preview.direction', 'preview.rtl', 'page.type', 'page.description', 'page.import', 'page.keyboardAction', 'docs.guides.title'],
  es: ['status.beta', 'preview.rtl'],
  ar: ['preview.rtl'],
}

for (const code of codes) {
  test(`${code}: every text of the interface and of the components is there`, () => {
    checkTexts(code, bundles[code].messages, bundles.en.messages)
    checkTexts(code, bundles[code].plurals, bundles.en.plurals)
    checkTexts(code, bundles[code].categories, bundles.en.categories)
    checkTexts(code, packs[code].messages, packs.en.messages)
    if (code === 'en') return
    const english = Object.keys(bundles.en.messages).filter(key => bundles[code].messages[key] === bundles.en.messages[key])
    assert.deepEqual(english, sameAsEnglish[code], `${code}: texts that are still English`)
  })
}

test('every category of the catalog has a name in every language', () => {
  for (const category of new Set(registry.map(entry => entry.category))) {
    for (const code of codes) assert.ok(bundles[code].categories[category], `${code}: ${category}`)
  }
})

test('counts use the plural forms of the language', async () => {
  const { componentCount, setLocale } = await open()
  const expected = {
    en: { 1: '1 component', 5: '5 components' },
    uk: { 1: '1 компонент', 2: '2 компоненти', 5: '5 компонентів', 21: '21 компонент' },
    pl: { 1: '1 komponent', 2: '2 komponenty', 5: '5 komponentów', 22: '22 komponenty' },
    ar: { 1: 'one', 2: 'two', 3: 'few', 11: 'many', 100: 'other' },
  }
  for (const [code, counts] of Object.entries(expected)) {
    assert.ok(await setLocale(code))
    for (const [count, text] of Object.entries(counts)) {
      const shown = code === 'ar' ? bundles.ar.plurals.componentCount[text].replace('{count}', new Intl.NumberFormat('ar').format(count)) : text
      assert.equal(componentCount(Number(count)), shown)
    }
  }
})

test('the first visit follows the link, then the saved choice, then the browser, then English', async () => {
  const cases = [
    [{ search: '?lang=pl', saved: 'uk', languages: ['de'] }, 'pl'],
    [{ search: '?lang=xx', saved: 'uk', languages: ['de'] }, 'uk'],
    [{ saved: 'xx', languages: ['de-AT', 'uk'] }, 'de'],
    [{ languages: ['ja', 'UK-ua'] }, 'uk'],
    [{ languages: ['ja'] }, 'en'],
    [{ blocked: true, languages: ['es-MX'] }, 'es'],
  ]
  const script = /<script>([\s\S]+?)<\/script>/.exec(readFileSync(new URL('../index.html', import.meta.url), 'utf8'))[1]
  for (const [options, expected] of cases) {
    const locale = await open(options)
    assert.ok(await locale.initLocale())
    assert.equal(locale.getLocale(), expected, JSON.stringify(options))
    assert.equal(locale.t('settings.language'), bundles[expected].messages['settings.language'])
    const loaded = page()

    // The script in the page sets the same language before anything is drawn.
    document.documentElement.lang = ''
    runInNewContext(script, { document, location, navigator, localStorage, URLSearchParams, matchMedia: () => ({ matches: false }) })
    assert.deepEqual(page(), loaded)
  }
})

test('a chosen language stays after a reload and in the address, and a detected one is not saved', async () => {
  const first = await open({ search: '?page=2', languages: ['uk'] })
  await first.initLocale()
  assert.equal(saved(), null)
  assert.equal(location.search, '?page=2')

  let updates = 0
  const unsubscribe = first.subscribeLocale(() => { updates++ })
  assert.ok(await first.setLocale('ar'))
  assert.ok(updates > 0)
  assert.deepEqual(page(), ['ar', 'rtl'])
  assert.equal(saved(), 'ar')
  assert.equal(location.search, '?page=2&lang=ar')
  assert.equal(location.hash, '#button')

  unsubscribe()
  updates = 0
  await first.setLocale('fr')
  assert.equal(updates, 0)
  assert.deepEqual(page(), ['fr', 'ltr'])

  const reloaded = await open({ saved: 'ar' })
  await reloaded.initLocale()
  assert.equal(reloaded.getLocale(), 'ar')
})

test('blocked storage does not stop a change of the language', async () => {
  const locale = await open({ blocked: true, languages: ['uk-UA'] })
  await locale.initLocale()
  assert.ok(await locale.setLocale('en'))
  assert.equal(locale.getLocale(), 'en')
})

test('only the language in use is loaded, and only once', async () => {
  const locale = await open({ saved: 'ar' })
  const loads = []
  const load = (kind, result) => async code => { loads.push(`${kind} ${code}`); return result(code) }
  locale.configureLocaleLoaders({
    loadUi: load('ui', code => bundles[code]),
    loadComponentPack: load('components', code => packs[code]),
    loadCatalogDescriptions: load('descriptions', () => null),
  })
  await locale.initLocale()
  assert.deepEqual(loads.sort(), ['components ar', 'descriptions ar', 'ui ar'])
  assert.deepEqual(locale.getActiveDemoI18n(), { locale: 'ar', direction: 'rtl', locales: [packs.ar] })

  loads.length = 0
  await locale.setLocale('pl')
  await locale.setLocale('ar')
  assert.deepEqual(loads.filter(name => name.startsWith('ui')), ['ui pl'])
})

test('a language that does not load leaves the page as it is, says so, and can be tried again', async () => {
  const locale = await open({ saved: 'uk' })
  await locale.initLocale()
  let online = false
  locale.configureLocaleLoaders({ loadUi: async code => { if (!online) throw new Error('No connection'); return bundles[code] } })

  assert.equal(await locale.setLocale('ar'), false)
  assert.deepEqual(locale.getLocaleLoadError(), { locale: 'ar', label: 'العربية', message: 'No connection' })
  assert.equal(locale.isLocaleLoading(), false)
  assert.equal(locale.getLocale(), 'uk')
  assert.deepEqual(page(), ['uk', 'ltr'])
  assert.equal(saved(), 'uk')
  assert.equal(locale.t('locale.retry'), bundles.uk.messages['locale.retry'])

  online = true
  assert.ok(await locale.retryLocaleLoad())
  assert.equal(locale.getLocaleLoadError(), null)
  assert.deepEqual(page(), ['ar', 'rtl'])
  assert.equal(saved(), 'ar')
})

test('the first language of a visit falls back to English when it does not load', async () => {
  const locale = await open({ saved: 'ar' })
  locale.configureLocaleLoaders({ loadUi: async code => { if (code === 'ar') throw new Error('No connection'); return bundles[code] } })
  assert.equal(await locale.initLocale(), false)
  assert.equal(locale.getLocale(), 'en')
  assert.deepEqual(page(), ['en', 'ltr'])
  assert.equal(locale.t('settings.language'), bundles.en.messages['settings.language'])
  assert.equal(locale.getLocaleLoadError().label, 'العربية')
  assert.equal(saved(), 'ar', 'The next visit tries the chosen language again')
})

test('the last choice wins when an earlier language loads later', async () => {
  const locale = await open()
  await locale.initLocale()
  let finishPolish
  const polish = new Promise(resolve => { finishPolish = () => resolve(bundles.pl) })
  locale.configureLocaleLoaders({ loadUi: code => code === 'pl' ? polish : Promise.resolve(bundles[code]) })
  const first = locale.setLocale('pl')
  assert.ok(await locale.setLocale('de'))
  finishPolish()
  assert.equal(await first, false)
  assert.equal(locale.getLocale(), 'de')
  assert.equal(saved(), 'de')
})

test('the direction switch of the demos works in both directions and does not turn the page', async () => {
  const locale = await open()
  await locale.setLocale('ar')
  assert.equal(locale.getPreviewDirection(), 'rtl')
  locale.setPreviewDirection('ltr')
  assert.equal(locale.getActiveDemoI18n().direction, 'ltr')
  assert.deepEqual(page(), ['ar', 'rtl'])
  await locale.setLocale('en')
  locale.setPreviewDirection('rtl')
  assert.equal(locale.getActiveDemoI18n().direction, 'rtl')
  assert.deepEqual(page(), ['en', 'ltr'])
  // Back to the direction of the language: the next language decides again.
  locale.setPreviewDirection('ltr')
  await locale.setLocale('ar')
  assert.equal(locale.getPreviewDirection(), 'rtl')
})

test('long descriptions are Ukrainian, or English and marked so in the other languages', async () => {
  const locale = await open({ saved: 'uk' })
  await locale.initLocale()
  const { category, description } = registry.find(entry => entry.slug === 'search-input')
  const untranslated = 'A newly added description with no catalog translation.'
  assert.equal(locale.categoryLabel(category), 'Форми')
  assert.equal(locale.categoryLabel('Custom category'), 'Custom category')
  assert.equal(locale.translateDescription(description), catalogUk[description])
  assert.equal(locale.translateDescription(untranslated), untranslated)
  assert.ok(locale.hasTranslatedDescriptions() && locale.hasPageTexts())

  await locale.setLocale('pl')
  assert.equal(locale.categoryLabel(category), 'Formularze')
  assert.equal(locale.translateDescription(description), description)
  assert.ok(!locale.hasTranslatedDescriptions() && !locale.hasPageTexts())
  assert.equal(locale.getContentLocale(), 'en')
})

test('every current catalog and prop description has a Ukrainian translation', () => {
  const descriptions = new Set(registry.flatMap(entry => [entry.description, ...(entry.props ?? []).map(prop => prop.description)]))
  for (const description of descriptions) {
    assert.ok(catalogUk[description]?.trim(), `Missing translation: ${description}`)
    assert.notEqual(catalogUk[description], description)
  }
})

test('the test language stretches texts, keeps placeholders and sets its own page language', async () => {
  const locale = await open()
  await locale.setLocale('pseudo')
  assert.deepEqual(page(), ['qps-ploc', 'ltr'])
  const title = locale.t('page.codeExample', { name: 'Input' })
  assert.ok(title.startsWith('⟪') && title.endsWith('⟫'))
  assert.ok(title.includes('Input'))
  assert.ok(title.length > 'Input code example'.length + 10)
  assert.ok(locale.categoryLabel('Forms').startsWith('⟪'))
})
