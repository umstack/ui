import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import './support/source-modules.mjs'
import { installPage } from './support/page-dom.mjs'

const { registry } = await import('../src/registry.ts')
const { findMissingGoodBadExamples, goodBadExamples } = await import('../src/good-bad-examples.ts')

const side = (subject, code) => ({
  title: { en: `Write about ${subject}`, uk: `Пишіть про ${subject}` },
  reason: { en: `This explains clearly why ${subject} matters.`, uk: `Це пояснює, чому важливо саме ${subject}.` },
  code,
})
const example = (subject) => ({
  good: side(`${subject} one`, `<um-button>${subject} one</um-button>`),
  bad: side(`${subject} two`, `<um-button>${subject} two</um-button>`),
})
const issuesOf = (examples) => Object.fromEntries(findMissingGoodBadExamples(
  Object.keys(examples).map(slug => ({ slug, name: slug })), examples,
).map(item => [item.slug, item.issues]))

test('every component has its own good and bad example in English and Ukrainian', () => {
  assert.deepEqual(findMissingGoodBadExamples(registry), [])
  const known = new Set(registry.map(entry => entry.slug))
  assert.deepEqual(Object.keys(goodBadExamples).filter(slug => !known.has(slug)), [])
})

test('the check names a new component without examples', () => {
  const missing = findMissingGoodBadExamples([...registry, { slug: 'future-widget', name: 'FutureWidget' }])
  assert.deepEqual(missing, [{ slug: 'future-widget', name: 'FutureWidget', issues: ['missing good and bad example'] }])
})

test('guides and whole screens need no example, but a component beside them does', () => {
  const missing = findMissingGoodBadExamples([
    { slug: 'some-guide', name: 'Guide', category: 'Frameworks' }, { slug: 'density', name: 'Density', category: 'Layout' },
    { slug: 'some-layout', name: 'SomeLayout', category: 'Layout' },
  ])
  assert.deepEqual(missing.map(item => item.slug), ['some-layout'])
})

test('the check accepts complete examples and rejects empty, short and untranslated text', () => {
  assert.deepEqual(issuesOf({ a: example('tabs'), b: example('links') }), {})

  const broken = example('tabs')
  broken.good.title.uk = '  '
  broken.good.reason = { en: 'Because', uk: 'It is better this way for everyone.' }
  broken.bad.title.en = 'Погана назва для вкладок'
  broken.bad.code = '\n'
  assert.deepEqual(issuesOf({ broken }).broken, [
    'good.title.uk is empty',
    'good.reason.en is too short to explain anything',
    'good.reason.uk is not Ukrainian',
    'bad.title.en is not English',
    'bad.code is empty',
  ])
})

test('the check rejects comments in place of code and the same code on both sides', () => {
  const comment = example('tabs')
  comment.good.code = '<um-tabs><!-- 15 tabs in one row --></um-tabs>'
  comment.bad.code = '// 15 tabs in one row'
  const same = example('links')
  same.bad.code = same.good.code.replace('>', '>\n  ')
  same.good.code = same.good.code.replace('>', '> ')
  const issues = issuesOf({ comment, same })
  assert.deepEqual(issues.comment, ['good.code has a comment in place of markup', 'bad.code is only a comment'])
  assert.deepEqual(issues.same, ['good.code and bad.code must differ'])
})

test('the check rejects filler that is repeated in another component', () => {
  const first = example('tabs')
  const second = example('links')
  second.good.reason.en = first.good.reason.en.toUpperCase()
  second.bad.code = first.good.code
  assert.deepEqual(issuesOf({ first, second }), {
    first: ['good.reason.en is repeated in second', 'good.code is repeated in second'],
    second: ['good.reason.en is repeated in first', 'bad.code is repeated in first'],
  })
})

/** Examples that show another element, or a script, because the component is a composition. */
const elementOf = {
  'umsystem-workflow': 'form', 'icon-button': 'um-button', toggle: 'um-toggle-button', radio: 'um-radio-group',
  'file-upload': 'um-upload', 'scroll-area': 'um-scroll-shadow', tag: 'um-chip', counter: 'um-number-input',
  list: 'um-listbox', breadcrumb: 'um-breadcrumbs', toast: null, hooks: null, 'chart-zoom': null, 'chart-export': null,
  'settings-showcase': 'form', 'dashboard-showcase': 'um-stat', 'data-workbench': 'um-search-input',
}
const htmlAttributes = /^(?:id|class|style|slot|hidden|dir|lang|role|tabindex|on\w+|aria-[\w-]+|data-[\w-]+)$/

test('examples use elements and attributes that exist in the Web package', async () => {
  const window = installPage('<!doctype html><html><body><main></main></body></html>')
  await import('@umstack/web')
  const root = new URL('../../packages/web/src/', import.meta.url)
  const sources = readdirSync(new URL('elements/', root)).filter(name => name.endsWith('.ts'))
    .map(name => readFileSync(new URL(`elements/${name}`, root), 'utf8'))
  const classOf = Object.fromEntries([...readFileSync(new URL('register.ts', root), 'utf8')
    .matchAll(/define\('([\w-]+)', (\w+)\)/g)].map(match => [match[1], match[2]]))
  const accepts = (tag, name) => {
    if (window.customElements.get(tag).observedAttributes?.includes(name)) return true
    // Attributes that are read once are not observed: look for them in the source of the element.
    const source = sources.find(text => text.includes(`class ${classOf[tag]} `)) ?? ''
    return source.includes(`'${name}'`)
      || (name.startsWith('default-') && source.includes('`default-${name}`') && accepts(tag, name.slice('default-'.length)))
  }

  const problems = []
  for (const [slug, item] of Object.entries(goodBadExamples)) {
    for (const [kind, { code }] of Object.entries(item)) {
      const template = document.createElement('template')
      template.innerHTML = code
      const tag = slug in elementOf ? elementOf[slug] : `um-${slug}`
      if (kind === 'good' && tag && !template.content.querySelector(tag)) problems.push(`${slug}: the good example has no <${tag}>`)
      for (const element of template.content.querySelectorAll('*')) {
        if (!element.localName.startsWith('um-')) continue
        if (!window.customElements.get(element.localName)) { problems.push(`${slug} ${kind}: <${element.localName}> does not exist`); continue }
        for (const { name, value } of element.attributes) {
          if (!htmlAttributes.test(name) && !accepts(element.localName, name)) problems.push(`${slug} ${kind}: <${element.localName} ${name}> does not exist`)
          if (/^[[{]/.test(value)) try { JSON.parse(value) } catch { problems.push(`${slug} ${kind}: ${name} is not valid JSON`) }
        }
      }
    }
  }
  assert.deepEqual(problems, [])
})
