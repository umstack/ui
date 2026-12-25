import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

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
          export function renderPreview() {}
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
  'http://localhost:3000/#button',
)

const { registry } = await import('../src/registry.ts')
const { getComponentKeyboardSpec } = await import('../src/accessibility-keyboard.ts')
const { getComponentAccessibilityStatus } = await import('../src/accessibility-status.ts')
const { renderComponentPage } = await import('../src/views/component-page.ts')
const { setLocale } = await import('../src/i18n.ts')

const main = document.getElementById('main')

afterEach(() => {
  setLocale('en')
  main.replaceChildren()
  window.localStorage.clear()
})

test('every component in the registry has a documented keyboard spec with English and Ukrainian text', () => {
  assert.ok(registry.length > 0)
  for (const entry of registry) {
    const spec = getComponentKeyboardSpec(entry.slug)
    assert.notEqual(spec.kind, 'undocumented', `Missing keyboard table for registry slug "${entry.slug}"`)
    if (spec.kind === 'interactive') {
      assert.ok(spec.bindings.length > 0, `Interactive component "${entry.slug}" must declare at least one key binding`)
      for (const binding of spec.bindings) {
        assert.ok(binding.keys.length > 0, `${entry.slug} has an empty key binding`)
        assert.ok(binding.action.trim().length > 0, `${entry.slug} missing English action`)
        assert.ok(binding.actionUk.trim().length > 0, `${entry.slug} missing Ukrainian action`)
      }
    } else {
      assert.ok(spec.summary?.trim(), `${entry.slug} missing English non-interactive summary`)
      assert.ok(spec.summaryUk?.trim(), `${entry.slug} missing Ukrainian non-interactive summary`)
    }
  }
})

test('unknown future registry slugs fall back safely without throwing or fabricating status', () => {
  const unknownKeyboard = getComponentKeyboardSpec('future-widget-999')
  assert.equal(unknownKeyboard.kind, 'undocumented')
  assert.deepEqual(unknownKeyboard.bindings, [])

  const rows = getComponentAccessibilityStatus('future-widget-999')
  const byId = new Map(rows.map(row => [row.id, row]))
  assert.equal(byId.get('keyboard-table')?.state, 'not-checked')
  assert.equal(byId.get('unit-tests')?.state, 'not-checked')
  assert.equal(byId.get('target-size')?.state, 'not-checked')
  assert.equal(byId.get('voice-control')?.state, 'not-checked')
  assert.equal(byId.get('one-switch-phone')?.state, 'not-checked')
})

test('accessibility status reports only proven results and keeps unrun browser and manual checks as not-checked', () => {
  const kanbanRows = new Map(getComponentAccessibilityStatus('kanban').map(row => [row.id, row]))
  assert.equal(kanbanRows.get('keyboard-table')?.state, 'passed')
  assert.equal(kanbanRows.get('unit-tests')?.state, 'passed')
  assert.equal(kanbanRows.get('drag-alternative')?.state, 'passed')
  assert.equal(kanbanRows.get('target-size')?.state, 'not-checked')
  assert.equal(kanbanRows.get('reflow-400')?.state, 'not-checked')
  assert.equal(kanbanRows.get('text-spacing')?.state, 'not-checked')
  assert.equal(kanbanRows.get('visual-high-contrast-reduced-motion')?.state, 'not-checked')
  assert.equal(kanbanRows.get('voice-control')?.state, 'not-checked')
  assert.equal(kanbanRows.get('one-switch-phone')?.state, 'not-checked')

  const badgeRows = new Map(getComponentAccessibilityStatus('badge').map(row => [row.id, row]))
  assert.equal(badgeRows.get('keyboard-table')?.state, 'not-applicable')
  assert.equal(badgeRows.get('drag-alternative')?.state, 'not-applicable')
})

test('accessibility status reflects recorded human test runs accurately when present', () => {
  const mockManifest = {
    browserChecksExecuted: false,
    visualChecksExecuted: false,
    manualResults: {
      voiceControl: {
        windows: { runs: [], components: { button: { status: 'passed', date: '2026-12-26' } } },
        mac: { runs: [], components: { button: { status: 'passed', date: '2026-12-26' } } },
      },
      oneSwitchPhone: {
        ios: { runs: [], components: { button: { status: 'issue', date: '2026-12-26', notes: 'Focus skipped' } } },
        android: { runs: [], components: {} },
      },
    },
    components: {},
  }
  const rows = new Map(getComponentAccessibilityStatus('button', mockManifest).map(row => [row.id, row]))
  assert.equal(rows.get('voice-control')?.state, 'passed')
  assert.match(rows.get('voice-control')?.detail ?? '', /Windows Voice Access.*macOS Voice Control/)
  assert.equal(rows.get('one-switch-phone')?.state, 'issue')
  assert.match(rows.get('one-switch-phone')?.detail ?? '', /Focus skipped/)
})

test('component page renders keyboard table, accessibility status, TOC links, and Ukrainian localization', () => {
  const tabs = registry.find(entry => entry.slug === 'tabs')
  assert.ok(tabs)
  renderComponentPage(main, tabs)

  const kbSection = main.querySelector('#section-keyboard')
  assert.ok(kbSection, 'Keyboard section should render')
  assert.ok(kbSection.querySelectorAll('kbd.a11y-kbd').length >= 4)
  assert.match(kbSection.textContent ?? '', /right-to-left/i)

  const a11ySection = main.querySelector('#section-accessibility')
  assert.ok(a11ySection, 'Accessibility status section should render')
  const badges = [...a11ySection.querySelectorAll('[data-a11y-state]')]
  assert.ok(badges.length >= 8)
  assert.ok(badges.some(node => node.getAttribute('data-a11y-state') === 'not-checked'))

  const tocHrefs = [...main.querySelectorAll('.page__toc-link')].map(link => link.getAttribute('href'))
  assert.ok(tocHrefs.includes('#tabs/section-keyboard'))
  assert.ok(tocHrefs.includes('#tabs/section-accessibility'))

  // Switch to Ukrainian and confirm both sections localize cleanly.
  setLocale('uk')
  main.replaceChildren()
  renderComponentPage(main, tabs)
  assert.match(main.querySelector('#section-keyboard h2')?.textContent ?? '', /Клавіатура/)
  assert.match(main.querySelector('#section-accessibility h2')?.textContent ?? '', /Стан доступності/)
  assert.match(main.querySelector('#section-accessibility')?.textContent ?? '', /Не перевірено/)
})
