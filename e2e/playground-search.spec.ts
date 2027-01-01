import { expect, test, type Page } from '@playwright/test'

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

function search(page: Page, name = 'Search components & guides') {
  const dialog = page.getByRole('dialog', { name, exact: true })
  return { dialog, input: dialog.getByRole('combobox', { name, exact: true }), options: dialog.getByRole('option') }
}

test.describe('Playground search palette', () => {
  test('the shortcut opens ranked results, and Enter moves focus to the chosen page', async ({ page }) => {
    await page.goto('/#button')
    await expect(page.getByRole('heading', { name: 'Button', exact: true, level: 1 })).toBeVisible() // Shortcuts work from here on.
    const { dialog, input, options } = search(page)
    await page.keyboard.press('ControlOrMeta+K')
    await expect(input).toBeFocused()
    await expect(dialog.getByRole('group', { name: 'Overlay', exact: true })).toBeAttached()

    await input.fill('modal')
    await expect(options.first()).toHaveAccessibleName('Modal')
    await expect(options.first()).toHaveAttribute('aria-selected', 'true')
    await expect(options.first()).toContainText('Overlay ·')
    await page.keyboard.press('Enter')

    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL(/#modal$/)
    await expect(page.getByRole('heading', { name: 'Modal', exact: true, level: 1 })).toBeVisible()
    await expect(page.getByRole('main')).toBeFocused()
  })

  test('closing returns focus, and the next opening starts empty', async ({ page }) => {
    await page.goto('/#button')
    await expect(page.getByRole('heading', { name: 'Button', exact: true, level: 1 })).toBeVisible() // Shortcuts work from here on.
    const { dialog, input, options } = search(page)
    const trigger = page.locator('#search-trigger')
    await trigger.click()
    await input.fill('no-component-matches-this-query')
    await expect(options).toHaveCount(0)
    await expect(dialog.getByRole('status')).toContainText('No components or guides match “no-component-matches-this-query”.')
    await page.keyboard.press('Enter')
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(page).toHaveURL(/#button$/)

    await page.keyboard.press('ControlOrMeta+K')
    await expect(input).toHaveValue('')
    await expect(options.first()).toBeVisible()
    await page.keyboard.press('ControlOrMeta+K')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('arrow keys keep the active result inside the scrolled list', async ({ page }) => {
    await page.goto('/#button')
    await expect(page.getByRole('heading', { name: 'Button', exact: true, level: 1 })).toBeVisible() // Shortcuts work from here on.
    const { dialog, input } = search(page)
    await page.keyboard.press('ControlOrMeta+K')
    await expect(input).toBeFocused()
    const position = () => dialog.getByRole('listbox').evaluate((list) => {
      const active = list.querySelector('[aria-selected="true"]')!.getBoundingClientRect()
      const box = list.getBoundingClientRect()
      return { scrolled: list.scrollTop > 0, inside: active.top >= box.top && active.bottom <= box.bottom }
    })
    await page.keyboard.press('ArrowUp')
    await expect.poll(position).toEqual({ scrolled: true, inside: true })
    await page.keyboard.press('ArrowDown')
    await expect.poll(position).toEqual({ scrolled: false, inside: true })
    await page.keyboard.press('PageDown')
    await expect.poll(position).toEqual({ scrolled: true, inside: true })
    await expect(input).toBeFocused()
  })

  test('Ukrainian text finds components and a language change updates the palette', async ({ page }) => {
    await page.goto('/#button')
    await expect(page.getByRole('heading', { name: 'Button', exact: true, level: 1 })).toBeVisible() // Shortcuts work from here on.
    await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('uk')
    const { dialog, input, options } = search(page, 'Пошук компонентів і посібників')
    await page.locator('#search-trigger').click()
    await input.fill('накладки')
    await expect(options.filter({ hasText: 'Modal' }).first()).toContainText('Накладки ·')
    await dialog.getByRole('button', { name: 'Закрити пошук', exact: true }).click()
    await expect(dialog).toBeHidden()
  })

  test('the not-found page fills the search field for one opening', async ({ page }) => {
    await page.goto('/#butto-grop')
    const { input } = search(page)
    await page.getByRole('main').getByRole('button', { name: 'Search components', exact: true }).click()
    await expect(input).toHaveValue('butto grop')
    await page.keyboard.press('Escape')
    await page.keyboard.press('ControlOrMeta+K')
    await expect(input).toHaveValue('')
  })

  test('opening from the mobile catalog closes it and returns focus to its toggle', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/#button')
    await expect(page.getByRole('heading', { name: 'Button', exact: true, level: 1 })).toBeVisible() // Shortcuts work from here on.
    const toggle = page.getByRole('button', { name: 'Components', exact: true })
    await toggle.click()
    await expect(page.locator('#sidebar').getByRole('searchbox')).toBeFocused()
    await page.keyboard.press('ControlOrMeta+K')
    const { dialog, input } = search(page)
    await expect(input).toBeFocused()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    const box = (await dialog.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(390)
    expect(box.y + box.height).toBeLessThanOrEqual(844)
    await page.keyboard.press('Escape')
    await expect(toggle).toBeFocused()
  })
})
