import { expect, test } from '@playwright/test'
import { ComponentPreview } from './pages/component-preview'

test('density changes spacing on any parent and nested scopes override cleanly (674)', async ({ page }) => {
  const preview = new ComponentPreview(page, 'density')
  await preview.goto()
  const scope = preview.preview.locator('[data-density-scope]')
  const saveButton = scope.locator('um-button', { hasText: 'Save' }).locator('button')
  const nestedButton = scope.locator('[data-density="comfortable"] um-button button')

  const defaultBox = await saveButton.boundingBox()
  await preview.preview.locator('[data-set-density="compact"]').click()
  await expect(scope).toHaveAttribute('data-density', 'compact')
  const compactBox = await saveButton.boundingBox()
  const nestedBox = await nestedButton.boundingBox()

  expect(compactBox!.height).toBeLessThan(defaultBox!.height)
  expect(compactBox!.height).toBeGreaterThanOrEqual(24)
  expect(nestedBox!.height).toBeGreaterThan(compactBox!.height)

  await preview.preview.locator('[data-set-density="comfortable"]').click()
  await expect(scope).toHaveAttribute('data-density', 'comfortable')
  const comfortableBox = await saveButton.boundingBox()
  expect(comfortableBox!.height).toBeGreaterThan(defaultBox!.height)
})

test('user text size holds component layouts without horizontal clipping at xl (678)', async ({ page }) => {
  await page.goto('/#theme-builder')
  await page.getByRole('tab', { name: 'Shape and text' }).click()
  await page.getByLabel('Text size scale').selectOption('xl')
  const lightPane = page.locator('.theme-preview[data-theme="light"]')
  await expect(lightPane).toHaveAttribute('data-text-size', 'xl')

  const overflow = await lightPane.evaluate(node => node.scrollWidth - node.clientWidth)
  expect(overflow).toBeLessThanOrEqual(2)
  const buttonBox = await lightPane.locator('um-button button').first().boundingBox()
  expect(buttonBox!.height).toBeGreaterThanOrEqual(40)
})

test('brand theme generation and runtime tenant validation work in Theme Builder (675, 677, 683)', async ({ page }) => {
  await page.goto('/#theme-builder')
  await page.getByLabel('Brand colour hex').fill('#0f766e')
  await page.getByRole('button', { name: 'Generate theme' }).click()
  await expect(page.getByText(/contrast pairs pass AA/)).toBeVisible()

  await page.getByRole('tab', { name: 'Runtime & Figma' }).click()
  await page.getByRole('button', { name: 'Acme FinTech' }).click()
  await expect(page.getByText(/Applied customer theme "acme-fintech"/)).toBeVisible()
  await page.getByRole('button', { name: 'Preview diff' }).click()
  await expect(page.getByText(/--um-radius-medium: 12px → 16px/)).toBeVisible()
})

test('chart colour-blind palette switches colours while preserving textures and markers (679)', async ({ page }) => {
  const preview = new ComponentPreview(page, 'chart-colorblind')
  await preview.goto()
  await expect(preview.preview.locator('[data-chart-palette="colorblind"]')).toBeVisible()
  await expect(preview.preview.locator('.chart-image [fill^="url(#"]').first()).toBeVisible()
  await preview.preview.getByLabel('Simulated colour vision').selectOption('deuteranopia')
  await expect(preview.preview.getByText(/PASS >= 0\.10/)).toBeVisible()
})

test('empty-state theme-colored illustrations and @umstack/icons RTL mirroring render cleanly (680, 681)', async ({ page }) => {
  const emptyPreview = new ComponentPreview(page, 'empty-state')
  await emptyPreview.goto()
  await expect(emptyPreview.preview.locator('.empty-state-illustration[data-illustration="no-results"] svg')).toBeVisible()

  const iconsPreview = new ComponentPreview(page, 'icons')
  await iconsPreview.goto()
  await iconsPreview.preview.getByRole('button', { name: 'Direction: LTR' }).click()
  await expect(iconsPreview.preview.locator('[dir="rtl"] svg.um-mirror-rtl').first()).toBeVisible()
})
