import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

const window = installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/')
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
globalThis.matchMedia = window.matchMedia
globalThis.ResizeObserver = globalThis.IntersectionObserver = window.ResizeObserver = window.IntersectionObserver =
  class { observe() {} unobserve() {} disconnect() {} }

await import('@umstack/web')

const { registry } = await import('../src/registry.ts')
const { catalogUk } = await import('../src/catalog-uk.ts')
const { resolveDocSlug } = await import('../src/component-docs.ts')
const { withCatalogPreview } = await import('../src/framework-catalog.ts')
const { settingsShowcasePreview } = await import('../src/settings-showcase.ts')
const { dashboardShowcasePreview } = await import('../src/dashboard-showcase.ts')
const { workbenchShowcasePreview } = await import('../src/workbench-showcase.ts')
const { angularKinds } = await import('../src/angular-catalog-examples.ts')

const SHOWCASE_ENTRIES = [
  ['settings-showcase', 'settingsShowcasePreview'],
  ['dashboard-showcase', 'dashboardShowcasePreview'],
  ['data-workbench', 'workbenchShowcasePreview'],
]
const NEW_CATALOG_KINDS = ['button', 'input', 'select', 'switch', 'tabs', 'accordion', 'alert', 'badge', 'slider', 'progress']

const main = document.querySelector('main')
let cleanup

afterEach(() => {
  cleanup?.()
  cleanup = undefined
  main.replaceChildren()
})

test('the 3 new showcase screens are registered with Ukrainian translations and previews', () => {
  const workflowEntry = registry.find(entry => entry.slug === 'umsystem-workflow')
  assert.ok(workflowEntry)
  const previewsSource = readFileSync(new URL('../src/previews.ts', import.meta.url), 'utf8')

  for (const [slug, previewFn] of SHOWCASE_ENTRIES) {
    const entry = registry.find(item => item.slug === slug)
    assert.ok(entry, `Missing registry entry for ${slug}`)
    assert.equal(entry.category, workflowEntry.category)
    assert.ok(catalogUk[entry.description]?.trim(), `Missing UK translation for ${slug}`)
    assert.notEqual(catalogUk[entry.description], entry.description)
    assert.equal(resolveDocSlug(slug), null)
    assert.ok(
      previewsSource.includes(`'${slug}':`) && previewsSource.includes(`m.${previewFn}`),
      `Expected previews.ts to lazily map '${slug}' to ${previewFn}`,
    )
  }
})

test('all 10 foundational CatalogKind entries are wired across previews and all 5 framework modules', () => {
  const catalogDataSource = readFileSync(new URL('../src/catalog-example-data.ts', import.meta.url), 'utf8')
  const previewsSource = readFileSync(new URL('../src/previews.ts', import.meta.url), 'utf8')
  const reactSource = readFileSync(new URL('../src/react-catalog-examples.tsx', import.meta.url), 'utf8')
  const vueSource = readFileSync(new URL('../src/vue-catalog-examples.ts', import.meta.url), 'utf8')
  const svelteSource = readFileSync(new URL('../src/SvelteCatalogExample.svelte', import.meta.url), 'utf8')
  const solidSource = readFileSync(new URL('../src/solid-catalog-examples.tsx', import.meta.url), 'utf8')

  for (const kind of NEW_CATALOG_KINDS) {
    assert.ok(catalogDataSource.includes(`'${kind}'`), `Missing CatalogKind '${kind}' in catalog-example-data.ts`)
    assert.ok(
      previewsSource.includes(`(m) => m.${kind}Preview, '${kind}'`),
      `Expected previews.ts to lazily wrap ${kind}Preview with lazyCatalog`,
    )
    assert.ok(angularKinds.includes(kind), `Missing Angular catalog kind: ${kind}`)
    assert.ok(reactSource.includes(`case '${kind}':`), `Missing React catalog kind: ${kind}`)
    assert.ok(vueSource.includes(`kind === '${kind}'`), `Missing Vue catalog kind: ${kind}`)
    assert.ok(svelteSource.includes(`kind === '${kind}'`), `Missing Svelte catalog kind: ${kind}`)
    assert.ok(solidSource.includes(`props.kind === '${kind}'`), `Missing Solid catalog kind: ${kind}`)

    const wrapped = withCatalogPreview(target => {
      target.innerHTML = `<div data-base="${kind}"></div>`
    }, kind)
    cleanup = wrapped(main)
    const select = main.querySelector('select.framework-selector__select')
    assert.ok(select, `Expected framework selector for ${kind}`)
    const frameworks = [...select.options].map(option => option.value).filter(Boolean)
    assert.deepEqual(frameworks, ['React', 'Vue', 'Svelte', 'Solid', 'Angular'])
    cleanup()
    cleanup = undefined
    main.replaceChildren()
  }
})

test('settings-showcase supports tab switching, dirty state, saving with inline alert, reset, and cleanup', async () => {
  cleanup = settingsShowcasePreview(main)
  await Promise.resolve()

  const root = main.querySelector('[data-testid="settings-showcase"]')
  assert.ok(root)

  const dirtyBadge = root.querySelector('[data-dirty-badge]')
  const alertWrap = root.querySelector('[data-save-alert-wrap]')
  const status = root.querySelector('[role="status"]')
  const saveBtn = root.querySelector('[data-action="save"]')
  const resetBtn = root.querySelector('[data-action="reset"]')

  assert.equal(dirtyBadge.hasAttribute('invisible'), true)
  assert.equal(alertWrap.hidden, true)
  assert.equal(saveBtn.hasAttribute('disabled'), true)

  // Switch to Appearance tab
  const appearanceTab = root.querySelector('um-tab[tab-id="appearance"] button')
  appearanceTab.click()
  await Promise.resolve()
  assert.equal(appearanceTab.getAttribute('aria-selected'), 'true')
  assert.equal(root.querySelector('um-tab-panel[tab-id="appearance"]').hasAttribute('hidden'), false)

  // Edit input, switch, and slider
  const nameInput = root.querySelector('[data-field="workspaceName"] input')
  nameInput.value = 'Kyiv Engineering Workspace'
  nameInput.dispatchEvent(new window.Event('input', { bubbles: true }))

  const motionSwitch = root.querySelector('[data-field="reducedMotion"] input[role="switch"]')
  motionSwitch.checked = true
  motionSwitch.dispatchEvent(new window.Event('change', { bubbles: true }))

  const fontSlider = root.querySelector('[data-field="fontSize"] input[type="range"]')
  fontSlider.value = '18'
  fontSlider.dispatchEvent(new window.Event('input', { bubbles: true }))

  assert.equal(dirtyBadge.hasAttribute('invisible'), false)
  assert.equal(dirtyBadge.getAttribute('content'), '3')
  assert.equal(saveBtn.hasAttribute('disabled'), false)
  assert.match(status.textContent, /3 unsaved changes/)

  // Save changes
  saveBtn.click()
  assert.equal(alertWrap.hidden, false)
  assert.equal(dirtyBadge.hasAttribute('invisible'), true)
  assert.equal(saveBtn.hasAttribute('disabled'), true)
  assert.match(status.textContent, /Kyiv Engineering Workspace/)
  assert.match(status.textContent, /18px/)

  // Reset back to defaults
  resetBtn.click()
  assert.equal(alertWrap.hidden, true)
  assert.equal(dirtyBadge.hasAttribute('invisible'), true)
  assert.equal(root.querySelector('[data-field="workspaceName"] input').value, 'UMSystem Learning Lab')
  assert.equal(root.querySelector('[data-field="reducedMotion"] input[role="switch"]').checked, false)
  assert.equal(root.querySelector('[data-field="fontSize"]').value, 15)
  assert.match(status.textContent, /reset to defaults/i)

  // Cleanup removes listeners
  cleanup()
  cleanup = undefined
  nameInput.value = 'After Dispose'
  nameInput.dispatchEvent(new window.Event('input', { bubbles: true }))
  assert.equal(dirtyBadge.hasAttribute('invisible'), true)
})

test('dashboard-showcase switches periods dynamically and cleans up listeners', () => {
  cleanup = dashboardShowcasePreview(main)

  const root = main.querySelector('[data-testid="dashboard-showcase"]')
  assert.ok(root)

  const usersStat = root.querySelector('[data-kpi="users"]')
  const lineChart = root.querySelector('[data-traffic-chart]')
  const barChart = root.querySelector('[data-channel-chart]')
  const donutChart = root.querySelector('[data-plan-chart]')
  const firstGoalProgress = root.querySelector('[data-goal-row="0"] [data-goal-progress]')
  const periodChipText = root.querySelector('[data-period-chip-text]')
  const status = root.querySelector('[role="status"]')

  // Default 30d state
  assert.equal(usersStat.getAttribute('value'), '48,920')
  assert.equal(periodChipText.textContent, 'Last 30 days')
  assert.deepEqual(lineChart.categories, ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'])
  assert.equal(firstGoalProgress.getAttribute('value'), '89')

  // Switch to 7 days
  const btn7d = root.querySelector('[data-period="7d"]')
  btn7d.click()
  assert.equal(btn7d.getAttribute('aria-pressed'), 'true')
  assert.equal(usersStat.getAttribute('value'), '12,480')
  assert.equal(periodChipText.textContent, 'Last 7 days')
  assert.deepEqual(lineChart.categories, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
  assert.equal(firstGoalProgress.getAttribute('value'), '84')
  assert.match(status.textContent, /Last 7 days.*12,480/)

  // Switch to 90 days
  const btn90d = root.querySelector('[data-period="90d"]')
  btn90d.click()
  assert.equal(btn90d.getAttribute('aria-pressed'), 'true')
  assert.equal(btn7d.getAttribute('aria-pressed'), 'false')
  assert.equal(usersStat.getAttribute('value'), '138,400')
  assert.equal(barChart.series[0].values[0], 4920)
  assert.equal(donutChart.items[0].value, 64)
  assert.equal(firstGoalProgress.getAttribute('value'), '93')

  // Dispose stops updates
  cleanup()
  cleanup = undefined
  btn7d.click()
  assert.equal(usersStat.getAttribute('value'), '138,400')
})

test('data-workbench supports search, status filter, row selection, bulk archive, pagination, empty-state recovery, and cleanup', () => {
  cleanup = workbenchShowcasePreview(main)

  const root = main.querySelector('[data-testid="data-workbench"]')
  assert.ok(root)

  const searchInput = root.querySelector('[data-workbench-search] input')
  const statusSelect = root.querySelector('[data-workbench-status] select')
  const selectionBadge = root.querySelector('[data-selection-badge]')
  const archiveBtn = root.querySelector('[data-action="archive-selected"]')
  const tableRegion = root.querySelector('[data-table-region]')
  const emptyRegion = root.querySelector('[data-empty-region]')
  const pagination = root.querySelector('[data-workbench-pagination]')
  const status = root.querySelector('[role="status"]')

  const visibleRowIds = () => [...root.querySelectorAll('um-table-row[data-record-id]')].map(row => row.dataset.recordId)

  // Initial page 1 of 3 (4 rows)
  assert.equal(visibleRowIds().length, 4)
  assert.equal(pagination.total, 3)
  assert.equal(pagination.page, 1)

  // Paginate to page 2
  const page2Btn = pagination.querySelector('button[data-page="2"]')
  assert.ok(page2Btn)
  page2Btn.click()
  assert.equal(pagination.page, 2)
  assert.deepEqual(visibleRowIds(), ['rec-05', 'rec-06', 'rec-07', 'rec-08'])

  // Search filtering
  searchInput.value = 'Database'
  searchInput.dispatchEvent(new window.Event('input', { bubbles: true }))
  assert.deepEqual(visibleRowIds(), ['rec-06'])
  assert.equal(pagination.total, 1)

  // Clear search and filter by status = draft (3 rows)
  searchInput.value = ''
  searchInput.dispatchEvent(new window.Event('input', { bubbles: true }))
  statusSelect.value = 'draft'
  statusSelect.dispatchEvent(new window.Event('change', { bubbles: true }))
  assert.equal(visibleRowIds().length, 3)

  // Select 2 rows and archive them
  const rowCheckboxes = [...root.querySelectorAll('um-checkbox[data-row-select] input[type="checkbox"]')]
  rowCheckboxes[0].checked = true
  rowCheckboxes[0].dispatchEvent(new window.Event('change', { bubbles: true }))
  const updatedCheckboxes = [...root.querySelectorAll('um-checkbox[data-row-select] input[type="checkbox"]')]
  updatedCheckboxes[1].checked = true
  updatedCheckboxes[1].dispatchEvent(new window.Event('change', { bubbles: true }))

  assert.equal(selectionBadge.hasAttribute('invisible'), false)
  assert.equal(selectionBadge.getAttribute('content'), '2')
  assert.equal(archiveBtn.hasAttribute('disabled'), false)

  archiveBtn.click()
  assert.equal(selectionBadge.hasAttribute('invisible'), true)
  assert.equal(visibleRowIds().length, 1)
  assert.match(status.textContent, /Archived 2 records/)

  // Empty state and recovery via Clear filters
  searchInput.value = 'zzz-no-match'
  searchInput.dispatchEvent(new window.Event('input', { bubbles: true }))
  assert.equal(tableRegion.hidden, true)
  assert.equal(emptyRegion.hidden, false)

  const clearFiltersBtn = root.querySelector('[data-action="clear-filters"]')
  clearFiltersBtn.click()
  assert.equal(emptyRegion.hidden, true)
  assert.equal(tableRegion.hidden, false)
  assert.equal(pagination.total, 3)
  assert.equal(visibleRowIds().length, 4)
  assert.match(status.textContent, /Filters cleared/)

  // Cleanup removes listeners
  cleanup()
  cleanup = undefined
  searchInput.value = 'zzz-no-match'
  searchInput.dispatchEvent(new window.Event('input', { bubbles: true }))
  assert.equal(tableRegion.hidden, false)
})
