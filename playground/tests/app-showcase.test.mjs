import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#real-apps')

const { registry } = await import('../src/registry.ts')
const { setLocale } = await import('../src/i18n.ts')
await setLocale('en')
const { exampleScreens } = await import('../src/app-showcase-model.ts')
const { appPictures } = await import('../src/app-pictures.ts')
const { renderRealAppsPage } = await import('../src/views/app-showcase.ts')

const main = document.querySelector('main')
const slugs = new Set(registry.map(entry => entry.slug))

afterEach(async () => {
  main.replaceChildren()
  await setLocale('en')
})

test('every invented screen says that it is invented, in both languages, also to screen readers', async () => {
  for (const [locale, badge, drawing] of [['en', 'Invented example', /^Drawing, not a real application: \S/], ['uk', 'Вигаданий приклад', /^Малюнок, а не справжній застосунок: \S/]]) {
    await setLocale(locale)
    renderRealAppsPage(main)
    const cards = [...main.querySelectorAll('.app-shot__card')]
    assert.equal(cards.length, exampleScreens.length)
    for (const card of cards) {
      assert.equal(card.querySelector('.app-shot__badge').textContent, badge)
      assert.match(card.querySelector('svg[role="img"]').getAttribute('aria-label'), drawing)
    }
    // Notes for the people who prepare pictures belong in docs/app-screenshots.md.
    assert.doesNotMatch(main.textContent, /playground\/|\.png|1280/)
  }
})

test('screens and pictures belong to components of the catalog, and picture files exist', () => {
  assert.deepEqual(exampleScreens.filter(screen => !slugs.has(screen.slug)), [])
  for (const [slug, pictures] of Object.entries(appPictures)) {
    assert.ok(slugs.has(slug), slug)
    for (const { src, width, height, alt, caption } of pictures) {
      assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), src)
      assert.ok(width > 0 && height > 0 && alt.en && alt.uk && caption.en && caption.uk, src)
    }
  }
})
