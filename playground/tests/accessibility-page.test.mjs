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
  'http://localhost:3000/#button',
)

const { registry } = await import('../src/registry.ts')
const { getComponentKeyboardSpec } = await import('../src/accessibility-keyboard.ts')
const { getComponentAccessibilityStatus } = await import('../src/accessibility-status.ts')
const { renderComponentPage } = await import('../src/views/component-page.ts')
const { setLocale } = await import('../src/i18n.ts')
const { keyboardTablesToWrite } = await import('./support/keyboard-tables-to-write.mjs')

const main = document.getElementById('main')

afterEach(async () => {
  await setLocale('en')
  main.replaceChildren()
  window.localStorage.clear()
})

test('every component in the registry has a documented keyboard spec with English and Ukrainian text', () => {
  assert.ok(registry.length > 0)
  for (const entry of registry) {
    const spec = getComponentKeyboardSpec(entry.slug)
    if (keyboardTablesToWrite.has(entry.slug)) {
      assert.equal(spec.kind, 'undocumented', `"${entry.slug}" has a keyboard table now: remove it from the list`)
      continue
    }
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

const rowsOf = (slug, evidence) => new Map(getComponentAccessibilityStatus(slug, evidence).map(row => [row.id, row]))
const noManual = {
  voiceControl: { windows: { runs: [], components: {} }, mac: { runs: [], components: {} } },
  oneSwitchPhone: { ios: { runs: [], components: {} }, android: { runs: [], components: {} } },
}

test('a component without any evidence has no passed or not-applicable row', () => {
  const unknown = getComponentKeyboardSpec('future-widget-999')
  assert.equal(unknown.kind, 'undocumented')
  assert.deepEqual(unknown.bindings, [])
  for (const [id, row] of rowsOf('future-widget-999')) assert.equal(row.state, 'not-checked', id)

  // The same must happen to a known component when its proofs disappear.
  const empty = { browserResults: {}, manualResults: noManual, components: {} }
  for (const [id, row] of rowsOf('kanban', empty)) assert.equal(row.state, 'not-checked', id)
})

test('the keyboard row passes only while every key of the component in its table is proven', () => {
  const evidence = keyboard => ({
    browserResults: {}, manualResults: noManual, components: { tabs: { keyboard, structure: [], drag: null, reflowException: false } },
  })
  const state = keyboard => rowsOf('tabs', evidence(keyboard)).get('keyboard-table').state
  assert.equal(state(['ArrowLeft', 'ArrowRight', 'Home', 'End']), 'passed')
  assert.equal(state(['ArrowLeft', 'ArrowRight', 'Home']), 'not-checked')
  assert.equal(rowsOf('button').get('keyboard-table').state, 'not-checked', 'Browser keys are not claimed as tested')
  assert.equal(rowsOf('badge').get('keyboard-table').state, 'not-applicable')
})

test('the other rows need their own evidence', () => {
  const components = { slider: { keyboard: [], structure: ['en'], drag: null, reflowException: false } }
  const rows = rowsOf('slider', {
    browserResults: { targetSize: { date: '2026-12-26', components: ['slider'] }, reflow: { date: '2026-12-26', components: ['button'] } },
    manualResults: noManual,
    components,
  })
  assert.equal(rows.get('headings-regions-names').state, 'not-checked', 'One language is not enough')
  assert.equal(rows.get('target-size').state, 'passed')
  assert.match(rows.get('target-size').detail, /2026-12-26/)
  assert.equal(rows.get('reflow-400').state, 'not-checked', 'Another component passed, not this one')
  assert.equal(rows.get('text-spacing').state, 'not-checked')
  assert.match(rows.get('drag-alternative').detail, /slider of the browser/)
})

test('accessibility status reflects recorded human test runs accurately when present', () => {
  const evidence = {
    browserResults: {},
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
  const rows = rowsOf('button', evidence)
  assert.equal(rows.get('voice-control')?.state, 'passed')
  assert.match(rows.get('voice-control')?.detail ?? '', /Windows Voice Access.*macOS Voice Control/)
  assert.equal(rows.get('one-switch-phone')?.state, 'issue')
  assert.match(rows.get('one-switch-phone')?.detail ?? '', /Focus skipped/)
})

test('component page renders keyboard table, accessibility status, TOC links, and Ukrainian localization', async () => {
  const tabs = registry.find(entry => entry.slug === 'tabs')
  assert.ok(tabs)
  renderComponentPage(main, tabs)

  const kbSection = main.querySelector('#section-keyboard')
  assert.ok(kbSection, 'Keyboard section should render')
  assert.ok(kbSection.querySelectorAll('kbd.a11y-kbd').length >= 4)
  assert.match(kbSection.textContent ?? '', /right-to-left/i)
  assert.match(kbSection.querySelector('tbody tr')?.textContent ?? '', /^Tab.*\(browser\)$/)
  assert.doesNotMatch(kbSection.querySelectorAll('tbody tr')[1]?.textContent ?? '', /browser/)

  const a11ySection = main.querySelector('#section-accessibility')
  assert.ok(a11ySection, 'Accessibility status section should render')
  const badges = [...a11ySection.querySelectorAll('[data-a11y-state]')]
  assert.equal(badges.length, 9)
  assert.ok(badges.some(node => node.getAttribute('data-a11y-state') === 'not-checked'))

  const tocHrefs = [...main.querySelectorAll('.page__toc-link')].map(link => link.getAttribute('href'))
  assert.ok(tocHrefs.includes('#tabs/section-keyboard'))
  assert.ok(tocHrefs.includes('#tabs/section-accessibility'))

  // Switch to Ukrainian and confirm both sections localize cleanly.
  await setLocale('uk')
  main.replaceChildren()
  renderComponentPage(main, tabs)
  assert.match(main.querySelector('#section-keyboard h2')?.textContent ?? '', /Клавіатура/)
  assert.match(main.querySelector('#section-accessibility h2')?.textContent ?? '', /Стан доступності/)
  assert.match(main.querySelector('#section-accessibility')?.textContent ?? '', /Не перевірено/)
})
