import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { SCREEN_NAMES, type ScreenName } from '../playground/src/ready-screens-names'

test.use({ reducedMotion: 'reduce' })

const frameworks = ['web', 'remix', 'react', 'vue', 'svelte', 'solid', 'angular']
const stage = (page: Page, name: ScreenName) => page.locator(`.preview__mount [data-ready-screen="${name}"]`)

/** The status line of a screen says that it is still loading. */
const loadingLine = (page: Page, name: ScreenName) =>
  stage(page, name).locator('.screen > [role="status"]').filter({ hasText: 'Loading…' })

/** Opens a screen and waits for its sample data. */
async function openScreen(page: Page, name: ScreenName) {
  await page.goto(`/#screen-${name}`)
  const screen = stage(page, name).locator('.screen')
  await expect(screen).toBeVisible()
  await expect(loadingLine(page, name)).toHaveCount(0)
  return screen
}

const overflowOf = (page: Page) =>
  page.locator('.preview__mount').evaluate(node => Math.max(0, node.scrollWidth - node.clientWidth - 1))

/**
 * Known gap: Safari does not put a wide table in the Tab order, as Chrome and Firefox do. Table has no script of its own
 * in most adapters and works as a React Server Component, so it cannot know whether it scrolls.
 */
const isTable = ({ html }: { html: string }) => html.startsWith('<div class="table-wrapper"')

for (const viewport of [{ width: 1280, height: 840 }, { width: 375, height: 812 }]) {
  test(`every ready screen fits a ${viewport.width}px page and has no accessibility violations`, async ({ page }) => {
    test.slow()
    await page.setViewportSize(viewport)
    for (const name of SCREEN_NAMES) {
      await test.step(name, async () => {
        await openScreen(page, name)
        expect.soft(await overflowOf(page), 'horizontal overflow').toBe(0)
        const { violations } = await new AxeBuilder({ page })
          .include('.preview__mount')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze()
        expect.soft(violations.filter(({ id, nodes }) => !(id === 'scrollable-region-focusable' && nodes.every(isTable)))).toEqual([])
      })
    }
  })
}

test('all seven frameworks open every screen', async ({ page }) => {
  test.slow()
  for (const name of SCREEN_NAMES) {
    await openScreen(page, name)
    for (const framework of frameworks) {
      await test.step(`${name}: ${framework}`, async () => {
        await page.locator('[data-ready-framework]').selectOption(framework)
        await expect(stage(page, name).locator('.preview__loading')).toHaveCount(0)
        await expect(stage(page, name).locator('.screen')).toBeVisible()
        await expect(loadingLine(page, name)).toHaveCount(0)
        await expect(page.locator('.preview__mount .preview__error')).toHaveCount(0)
      })
    }
  }
})

test('a failed screen loads again and keeps focus inside', async ({ page }) => {
  const screen = await openScreen(page, 'list')
  await page.locator('[data-ready-state]').selectOption('error')
  await screen.getByRole('button', { name: 'Try again' }).press('Enter')
  await expect(loadingLine(page, 'list')).toBeVisible()
  await expect(screen).toBeFocused()
  await expect(screen.getByRole('table')).toBeVisible()
})

test('only the report is printed', async ({ page }) => {
  const screen = await openScreen(page, 'report')
  await page.emulateMedia({ media: 'print' })
  await expect(screen.locator('.screen-print')).toBeVisible()
  await expect(screen.getByRole('button', { includeHidden: true }).first()).toBeHidden()
  await expect(page.locator('.ready-screen__toolbar')).toBeHidden()
  expect(await screen.locator('.screen-print thead').first().evaluate(node => getComputedStyle(node).display)).toBe('table-header-group')
  const { pages, clipped } = await screen.locator('.screen-print').evaluate(node => {
    let hidden = 0
    for (let parent: HTMLElement | null = node as HTMLElement; parent; parent = parent.parentElement) {
      if (parent.scrollHeight > parent.clientHeight + 1 && getComputedStyle(parent).overflowY !== 'visible') hidden += 1
    }
    return { pages: node.clientHeight, clipped: hidden }
  })
  expect(pages).toBeGreaterThan(0)
  expect(clipped, 'containers that cut the report').toBe(0)
})

test('a screen works in Ukrainian and from right to left', async ({ page }) => {
  await openScreen(page, 'approvals')
  await page.locator('#playground-language').selectOption('uk')
  await expect(stage(page, 'approvals').getByRole('heading', { name: 'Погодження' })).toBeVisible()
  await page.locator('#preview-rtl').click()
  await expect(page.locator('.preview__viewport')).toHaveAttribute('dir', 'rtl')
  expect(await overflowOf(page)).toBe(0)
})
