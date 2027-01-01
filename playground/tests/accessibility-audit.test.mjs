import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

// Stub `../previews` so Node can mount the full component page & home views without JSX/Svelte transforms.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier === '../previews' || specifier === './previews') &&
      context.parentURL?.includes('/playground/src/')
    ) {
      return {
        url: `data:text/javascript,${encodeURIComponent(`
          export function hasPreview() { return true }
          export function disposePreview() {}
          export function renderPreview(slug, mount) {
            const section = document.createElement('section')
            section.className = 'showcase__section'
            const heading = document.createElement('h3')
            heading.className = 'showcase__label'
            heading.textContent = slug + ' demo'
            const button = document.createElement('button')
            button.type = 'button'
            button.textContent = 'Sample action'
            section.append(heading, button)
            mount.append(section)
          }
        `)}`,
        shortCircuit: true,
      }
    }
    if (
      (specifier === '../component-guide-loader' || specifier === './component-guide-loader') &&
      context.parentURL?.includes('/playground/src/')
    ) {
      return {
        url: `data:text/javascript,${encodeURIComponent(`
          export function hasComponentGuide() { return true }
          export function getCachedComponentGuide() { return {} }
          export async function loadComponentGuide() { return {} }
        `)}`,
        shortCircuit: true,
      }
    }
    return nextResolve(specifier, context)
  },
})

installPage(
  `<!doctype html><html lang="en"><body>
    <header class="topbar"><a href="#">umstack</a></header>
    <nav id="sidebar" aria-label="Components"></nav>
    <main id="main" tabindex="-1"></main>
  </body></html>`,
  'http://localhost:3000/',
)

const { auditHeadingsAndRegions, auditLabelInName } = await import('../src/accessibility-audit.ts')
const { renderHome } = await import('../src/views/home.ts')
const { renderGettingStarted } = await import('../src/views/getting-started.ts')
const { renderThemeBuilder } = await import('../src/views/theme-builder.ts')
const { renderNotFound } = await import('../src/views/not-found.ts')
const { renderComponentPage } = await import('../src/views/component-page.ts')
const { registry } = await import('../src/registry.ts')
const { setLocale } = await import('../src/i18n.ts')

const main = document.getElementById('main')
let disposeView

afterEach(async () => {
  disposeView?.()
  disposeView = undefined
  main.replaceChildren()
  await setLocale('en')
  window.localStorage.clear()
})

test('auditHeadingsAndRegions passes on well-structured headings and unique landmarks', () => {
  main.innerHTML = `
    <h1>Course settings</h1>
    <section><h2>General</h2><h3>Name</h3></section>
    <nav aria-label="Section links"><a href="#general">General</a></nav>`
  const result = auditHeadingsAndRegions(document)
  assert.equal(result.ok, true, JSON.stringify(result.issues))
  assert.deepEqual(result.headings.map(h => h.level), [1, 2, 3])
})

test('auditHeadingsAndRegions catches missing h1, skipped levels, empty headings, and unlabeled duplicate landmarks', () => {
  const host = document.createElement('div')
  host.innerHTML = `
    <main>
      <h2>Skipped straight to h2</h2>
      <h4>Skipped h3</h4>
      <h5>   </h5>
      <nav><a href="#a">A</a></nav>
      <nav><a href="#b">B</a></nav>
    </main>`
  const result = auditHeadingsAndRegions(host)
  assert.equal(result.ok, false)
  const kinds = new Set(result.issues.map(issue => issue.kind))
  assert.ok(kinds.has('missing-h1'))
  assert.ok(kinds.has('skipped-heading-level'))
  assert.ok(kinds.has('empty-heading'))
  assert.ok(kinds.has('duplicate-unlabeled-landmark'))
})

test('auditLabelInName passes when visible text is contained in spoken name and fails when overridden', () => {
  const host = document.createElement('div')
  host.innerHTML = `
    <button type="button">Save course</button>
    <button type="button" aria-label="Save course draft">Save course</button>
    <button type="button" aria-label="Close dialog"><span aria-hidden="true">×</span></button>
    <button type="button" aria-label="Confirm submission">Send form</button>`
  const result = auditLabelInName(host)
  assert.equal(result.ok, false)
  assert.equal(result.checked, 3)
  assert.equal(result.violations.length, 1)
  assert.equal(result.violations[0].visibleText, 'Send form')
  assert.equal(result.violations[0].accessibleName, 'Confirm submission')
})

test('auditLabelInName compares a field with its visible label and ignores the value it shows', () => {
  const host = document.createElement('div')
  host.innerHTML = `
    <label for="course">Course name</label><input id="course" aria-label="Title">
    <label for="year">Year</label><select id="year"><option>First year</option></select>
    <label>Card radius: <select aria-label="Card radius"><option>none</option><option>small</option></select></label>
    <label>--um-variant: <select aria-label="Parent variant"><option>flat</option></select></label>
    <input type="submit" value="Save" aria-label="Send">
    <button type="button" role="combobox" aria-label="Group">Choose a group</button>`
  document.body.append(host)
  try {
    assert.deepEqual(
      auditLabelInName(host).violations.map(item => [item.visibleText, item.accessibleName]),
      [['Course name', 'Title'], ['--um-variant:', 'Parent variant'], ['Save', 'Send']],
    )
  } finally {
    host.remove()
  }
})

test('playground shell views (home, getting-started, theme-builder, not-found) pass heading, landmark, and label-in-name checks', async () => {
  const screens = [
    ['home', () => { disposeView = renderHome(main, { onOpenSearch() {} }) }],
    ['getting-started', () => renderGettingStarted(main)],
    ['theme-builder', () => { disposeView = renderThemeBuilder(main) }],
    ['not-found', () => renderNotFound(main, { slug: 'unknown-control' })],
  ]

  for (const locale of ['en', 'uk']) for (const [name, mount] of screens) {
    await setLocale(locale)
    disposeView?.()
    disposeView = undefined
    main.replaceChildren()
    mount()

    const structure = auditHeadingsAndRegions(document)
    assert.equal(structure.ok, true, `${name} (${locale}) heading/region issues: ${JSON.stringify(structure.issues)}`)

    const labels = auditLabelInName(main)
    assert.equal(labels.ok, true, `${name} (${locale}) label-in-name issues: ${JSON.stringify(labels.violations)}`)
  }
})

test('component page shell preserves heading hierarchy, unique landmarks, and label-in-name across every registry entry', () => {
  assert.ok(registry.length > 0)

  for (const entry of registry) {
    main.replaceChildren()
    renderComponentPage(main, entry)

    const structure = auditHeadingsAndRegions(document)
    assert.equal(structure.ok, true, `${entry.slug} heading/region issues: ${JSON.stringify(structure.issues)}`)

    const labels = auditLabelInName(main)
    assert.equal(labels.ok, true, `${entry.slug} label-in-name issues: ${JSON.stringify(labels.violations)}`)
  }
})
