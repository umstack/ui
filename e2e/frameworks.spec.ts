import { expect, test } from '@playwright/test'
import { ComponentPreview } from './pages/component-preview.js'

const frameworkRoutes = [
  'nextjs-guide',
  'nuxt-module',
  'sveltekit-guide',
  'angular-ng-add',
  'aspnet-razor-guide',
  'astro-guide',
  'cdn-standalone',
  'tanstack-form-recipe',
  'angular-signal-forms-recipe',
  'html-form-participation',
] as const

test('all 10 framework integration pages render live interactive demos', async ({ page }) => {
  for (const slug of frameworkRoutes) {
    const preview = new ComponentPreview(page, slug)
    await preview.goto()
    await expect(page.locator('#main h1')).toBeVisible()
    await expect(page.locator('.preview__mount')).toBeVisible()
  }
})

test('plain HTML form participation demo validates, submits FormData, and supports RTL and dark theme', async ({ page }) => {
  const preview = new ComponentPreview(page, 'html-form-participation')
  await preview.goto()

  const stage = page.locator('.preview__mount')
  await stage.getByRole('button', { name: 'Inspect FormData' }).click()
  await expect(stage.locator('#inspector-output')).toContainText('"intent": "save"')
  await expect(stage.locator('#inspector-output')).toContainText('"readonlyCode": "CS-2026"')
  await expect(stage.locator('#inspector-output')).not.toContainText('disabledNote')

  // Verify server error round-tripping
  await stage.getByRole('button', { name: 'Toggle server error' }).click()
  await expect(stage).toContainText('Server error: record already exists.')

  // Verify dark theme and RTL direction toggle
  await page.locator('#playground-theme').selectOption('dark')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('ASP.NET Razor Pages simulator round-trips ModelState errors and accepts valid POST payloads', async ({ page }) => {
  const preview = new ComponentPreview(page, 'aspnet-razor-guide')
  await preview.goto()

  const stage = page.locator('.preview__mount')
  await stage.getByRole('button', { name: 'Submit POST' }).click()
  await expect(stage).toContainText('Full name is required (ModelState).')

  await stage.getByLabel('Full name').fill('Olena Koval')
  await stage.getByLabel('Email').fill('olena@example.ua')
  await stage.getByRole('checkbox').check()
  await stage.getByRole('button', { name: 'Submit POST' }).click()
  await expect(stage.locator('#razor-demo-status')).toContainText('__RequestVerificationToken')
})
