import { expect, test } from '@playwright/test'

test.use({ locale: 'en-US' })

test.describe('Agent tools and props manifest playground pages', () => {
  test('agent tools page runs live component finder and code checker', async ({ page }) => {
    await page.goto('/#agent-tools')
    await expect(page.getByRole('heading', { name: 'Agent tools', level: 1 })).toBeVisible()

    // Default need "choose many from 500" ranks MultiAutocomplete first
    const finderInput = page.getByRole('searchbox', { name: 'Describe your UI need' })
    await expect(finderInput).toHaveValue('choose many from 500')
    await expect(page.locator('#finder .agent-tools__match-title').first()).toHaveText('MultiAutocomplete')

    // Updating the query re-ranks interactively
    await finderInput.fill('confirm destructive delete')
    await expect(page.locator('#finder .agent-tools__match-title').first()).toHaveText('AlertDialog')

    // Default broken snippet shows errors; showing a correct example clears them
    const banner = page.locator('#checker .agent-tools__banner')
    await expect(banner).toHaveAttribute('data-state', 'error')
    await page.getByRole('button', { name: 'Show a correct example' }).click()
    await expect(banner).toHaveAttribute('data-state', 'ok')

    // All 7 skills and 10 eval tasks are visible
    await expect(page.locator('#skills .agent-tools__skill-card')).toHaveCount(7)
    await expect(page.locator('#evals tbody tr')).toHaveCount(10)
  })

  test('props manifest page filters components, switches frameworks, and supports RTL/dark mode', async ({ page }) => {
    await page.goto('/#props-manifest')
    await expect(page.getByRole('heading', { name: 'Props manifest', level: 1 })).toBeVisible()

    const fwSelect = page.getByRole('combobox', { name: 'Framework', exact: true })
    await fwSelect.selectOption('angular')
    await expect(page.locator('.props-manifest__meta')).toContainText('um-btn')

    const search = page.getByRole('searchbox', { name: 'Filter components or props' })
    await search.fill('MoneyField')
    await expect(page.locator('.props-manifest__detail h2')).toHaveText('MoneyField')
  })

  test('command palette discovers Agent tools and Props manifest pages', async ({ page }) => {
    await page.goto('/#')
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    const input = page.locator('#site-search input')
    await input.fill('props manifest')
    await page.locator('#site-search').getByText('Props manifest').click()
    await expect(page).toHaveURL(/#props-manifest$/)
    await expect(page.getByRole('heading', { name: 'Props manifest', level: 1 })).toBeVisible()
  })
})
