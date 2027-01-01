import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main id="main" tabindex="-1"></main></body></html>')
window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
window.Element.prototype.scrollIntoView = () => {}

// The live demos and the framework examples need Vite, and these tests are about the rest of the page.
const replacements = {
  '../previews': 'export const hasPreview = () => false; export const renderPreview = () => {}; export const disposePreview = () => {}',
  '../component-guide-loader': 'export const hasComponentGuide = () => false; export const getCachedComponentGuide = () => null; export const loadComponentGuide = async () => null',
}
registerHooks({
  resolve: (specifier, context, next) => specifier in replacements
    ? { url: `data:text/javascript,${encodeURIComponent(replacements[specifier])}`, shortCircuit: true }
    : next(specifier, context),
})

const { setLocale } = await import('../src/i18n.ts')
await setLocale('en')
const { getBySlug, registry } = await import('../src/registry.ts')
const { componentGithubUrl, renderComponentPage } = await import('../src/views/component-page.ts')
const { getAppPictures, renderAppPictures } = await import('../src/app-pictures.ts')

const main = document.querySelector('main')

afterEach(async () => {
  window.dispatchEvent(new window.Event('hashchange'))
  main.replaceChildren()
  await setLocale('en')
})

async function until(read) {
  for (let i = 0; i < 400; i++) {
    const value = read()
    if (value) return value
    await new Promise(resolve => setTimeout(resolve, 5))
  }
  assert.fail(`Nothing appeared for ${read}`)
}

test('a component page shows its good and bad example and its changes', async () => {
  await setLocale('uk')
  renderComponentPage(main, getBySlug('carousel'))
  // The section is there at once, so a link to it works before the examples arrive.
  assert.ok(main.querySelector('#section-good-bad h2'))
  await until(() => main.querySelector('.good-bad__card--bad'))
  assert.deepEqual([...main.querySelectorAll('.good-bad__badge')].map(node => node.textContent), ['Робіть так', 'Не робіть так'])
  const link = await until(() => main.querySelector('.page__changelog-pill'))
  assert.equal(link.getAttribute('href'), '#changelog/carousel')
})

test('a component without a real picture has no empty section for pictures', () => {
  assert.deepEqual(getAppPictures('button'), [])
  renderComponentPage(main, getBySlug('button'))
  assert.equal(main.querySelector('#section-in-apps'), null)
  assert.doesNotMatch(main.querySelector('.page__toc').textContent, /real apps/i)
})

test('a real picture keeps its size, alternative text and caption', async () => {
  await setLocale('uk')
  const picture = { src: '/app-shots/a.webp', width: 1280, height: 720, alt: { en: 'A form', uk: 'Форма' }, caption: { en: 'Caption', uk: 'Підпис' } }
  main.append(renderAppPictures(getAppPictures('form', { form: [picture] })))
  const image = main.querySelector('img')
  assert.deepEqual(['src', 'width', 'height', 'alt'].map(name => image.getAttribute(name)), ['/app-shots/a.webp', '1280', '720', 'Форма'])
  assert.equal(main.querySelector('figcaption').textContent, 'Підпис')
})

test('the example editor loads only after a visitor opens it', async () => {
  renderComponentPage(main, getBySlug('button'))
  const editor = main.querySelector('details.live-editor')
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(main.querySelector('iframe, textarea'), null)
  editor.open = true
  const frame = await until(() => main.querySelector('iframe'))
  assert.match(frame.srcdoc, /<um-button/)
  assert.equal(frame.getAttribute('sandbox').includes('allow-same-origin'), false)
})

test('a page whose example has no markup offers no editor', () => {
  renderComponentPage(main, getBySlug('hooks'))
  assert.equal(main.querySelector('details.live-editor'), null)
  assert.ok(main.querySelector('#section-example'))
})

test('every source link on GitHub points to a folder of this repository', () => {
  const root = new URL('../../', import.meta.url)
  const missing = registry
    .map(({ slug }) => componentGithubUrl(slug))
    .filter(({ url, repoPath }) => repoPath === null ? url !== 'https://github.com/umstack/ui' : !existsSync(new URL(repoPath, root)))
  assert.deepEqual(missing, [])
})

test('a link to a closed section opens it', async () => {
  const closed = () => [...main.querySelectorAll('details.page__section-details')].map(details => { details.open = false; return details })
  renderComponentPage(main, getBySlug('button'), 'section-props')
  const details = main.querySelector('#section-props details.page__section-details')
  closed()
  await until(() => details.open)

  const keyboard = main.querySelector('#section-keyboard details.page__section-details')
  assert.equal(keyboard.open, false)
  main.querySelector('.page__toc a[href$="section-keyboard"]').click()
  assert.equal(keyboard.open, true)
})
