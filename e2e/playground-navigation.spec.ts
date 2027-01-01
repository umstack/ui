import { expect, test } from '@playwright/test'

test.use({ locale: 'en-US' })

test.describe('Playground navigation and settings', () => {
  test('mobile navigation uses a native dialog, opens by keyboard, and restores focus when dismissed', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/#button')
    await expect(page.getByRole('heading', { name: 'Button', exact: true, level: 1 })).toBeVisible()

    const toggle = page.getByRole('button', { name: 'Components', exact: true })
    const drawer = page.locator('dialog#nav-drawer')

    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(drawer).toBeHidden()
    await toggle.focus()
    await page.keyboard.press('Enter')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(drawer).toBeVisible()
    await expect(drawer).toHaveJSProperty('open', true)
    await expect(drawer.getByRole('link', { name: 'Getting started', exact: true })).toBeVisible()
    await expect(drawer.getByRole('link', { name: 'GitHub', exact: true })).toHaveAttribute('href', 'https://github.com/umstack/ui')

    await page.keyboard.press('Escape')
    await expect(toggle).toBeFocused()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(drawer).toBeHidden()
  })

  test('mobile navigation navigates to a component, closes the dialog, and marks the active link', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/#button')
    await expect(page.getByRole('heading', { name: 'Button', exact: true, level: 1 })).toBeVisible()

    const toggle = page.getByRole('button', { name: 'Components', exact: true })
    const drawer = page.locator('dialog#nav-drawer')
    await toggle.click()
    await expect(drawer).toBeVisible()
    await drawer.getByRole('link', { name: 'Input', exact: true }).click()

    await expect(page).toHaveURL(/#input$/)
    await expect(page.getByRole('heading', { name: 'Input', exact: true, level: 1 })).toBeVisible()
    await expect(page.locator('#main')).toBeFocused()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(drawer).toBeHidden()

    await toggle.click()
    await expect(drawer.getByRole('link', { name: 'Input', exact: true })).toHaveAttribute('aria-current', 'page')
  })

  test('mobile settings open in a native popover with accessible Language and Theme controls', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/#button')
    await expect(page.getByRole('heading', { name: 'Button', exact: true, level: 1 })).toBeVisible()

    const trigger = page.getByRole('button', { name: 'Settings', exact: true })
    const popover = page.locator('#playground-settings')

    await expect(popover).toBeHidden()
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(popover).toBeVisible()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(popover.getByRole('combobox', { name: 'Language', exact: true })).toBeVisible()
    await expect(popover.getByRole('combobox', { name: 'Theme', exact: true })).toBeVisible()

    await popover.getByRole('combobox', { name: 'Theme', exact: true }).selectOption('dark')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

    await page.keyboard.press('Escape')
    await expect(popover).toBeHidden()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  test('resizing to mobile moves focus out of the now-hidden sidebar', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/#button')
    await expect(page.getByRole('heading', { name: 'Button', exact: true, level: 1 })).toBeVisible()

    const sidebar = page.locator('#sidebar')
    const buttonLink = sidebar.getByRole('link', { name: 'Button', exact: true })
    await buttonLink.focus()
    await page.setViewportSize({ width: 390, height: 844 })
    const toggle = page.getByRole('button', { name: 'Components', exact: true })
    await expect(toggle).toBeFocused()
    await expect(sidebar).toHaveJSProperty('inert', true)
    await expect(sidebar).toBeHidden()

    await page.setViewportSize({ width: 1280, height: 900 })
    await expect(sidebar).toBeVisible()
    await expect(sidebar).toHaveJSProperty('inert', false)
    await buttonLink.focus()
    await expect(buttonLink).toBeFocused()
  })

  test('the first keyboard stop skips navigation without changing the component route', async ({ page }) => {
    await page.goto('/#button')
    await expect(page.getByRole('heading', { name: 'Button', exact: true, level: 1 })).toBeVisible()

    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: 'Skip to content', exact: true })
    await expect(skip).toBeFocused()
    await expect(skip).toBeInViewport()
    await page.keyboard.press('Enter')
    await expect(page.locator('#main')).toBeFocused()
    await expect(page).toHaveURL(/#button$/)
  })

  test('desktop top bar links reach main docs pages and GitHub, and sidebar uses native details', async ({ page, context }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/#button')
    await expect(page.getByRole('heading', { name: 'Button', exact: true, level: 1 })).toBeVisible()

    const topbarNav = page.getByRole('navigation', { name: 'Primary navigation', exact: true })
    await expect(topbarNav.getByRole('link', { name: 'Getting started', exact: true })).toHaveAttribute('href', '#getting-started')
    await expect(topbarNav.getByRole('link', { name: 'Guides', exact: true })).toHaveAttribute('href', '#guides')
    await expect(topbarNav.getByRole('link', { name: 'Theme builder', exact: true })).toHaveAttribute('href', '#theme-builder')
    await expect(page.getByRole('banner').getByRole('link', { name: 'GitHub', exact: true })).toHaveAttribute('href', 'https://github.com/umstack/ui')

    const sidebar = page.getByRole('navigation', { name: 'Components', exact: true })
    const actionsGroup = sidebar.locator('details.sidebar__group').filter({ hasText: 'Actions' }).first()
    await expect(actionsGroup).toHaveJSProperty('open', true)

    const inputLink = sidebar.getByRole('link', { name: 'Input', exact: true })
    const [otherTab] = await Promise.all([
      context.waitForEvent('page'),
      inputLink.click({ modifiers: ['ControlOrMeta'] }),
    ])
    await expect(otherTab).toHaveURL(/#input$/)
    await expect(page).toHaveURL(/#button$/)
    await otherTab.close()

    await inputLink.press('Enter')
    await expect(page.getByRole('heading', { name: 'Input', exact: true, level: 1 })).toBeVisible()
    await expect(inputLink).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('main')).toBeFocused()
  })

  test('home catalog links navigate by keyboard and move focus into the loaded page', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const main = page.getByRole('main')
    const card = main.locator('#component-catalog a[href="#button"]').first()
    await expect(card).toHaveAttribute('href', '#button')
    await card.press('Enter')
    await expect(page).toHaveURL(/#button$/)
    await expect(main.getByRole('heading', { name: 'Button', exact: true, level: 1 })).toBeVisible()
    await expect(main).toBeFocused()
  })

  test('preview width constrains the demo and keyboard reset restores its initial state', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/#switch')
    await expect(page.getByRole('heading', { name: 'Switch', exact: true, level: 1 })).toBeVisible()

    const width = page.getByRole('combobox', { name: 'Preview width' })
    const viewport = page.locator('.preview__viewport')
    const control = viewport.getByRole('switch', { name: 'Unchecked', exact: true })
    const reset = page.getByRole('button', { name: 'Reset demo', exact: true })
    const feedback = page.locator('.preview__feedback')

    await expect(width).toHaveValue('full')
    await expect.poll(() => viewport.evaluate((node) => node.getBoundingClientRect().width)).toBeGreaterThan(375)
    await width.selectOption('375')
    await expect(viewport).toHaveCSS('width', '375px')
    expect(await page.evaluate(() => window.innerWidth)).toBe(1440)
    await expect(control).not.toBeChecked()
    await control.press('Space')
    await expect(control).toBeChecked()

    await expect(feedback).toHaveRole('status')
    await expect(feedback).toBeEmpty()
    await reset.press('Enter')
    await expect(control).toBeVisible()
    await expect(control).not.toBeChecked()
    await expect(reset).toBeFocused()
    await expect(width).toHaveValue('375')
    await expect(viewport).toHaveCSS('width', '375px')
    await expect(feedback).toHaveText('Demo reset to its initial state.')
  })

  test('locale changes preserve sidebar state and current route and persist across reloads', async ({ page }) => {
    await page.goto('/#button')
    await expect(page.getByRole('heading', { name: 'Button', exact: true, level: 1 })).toBeVisible()

    const language = page.getByRole('combobox', { name: 'Language', exact: true })
    await language.focus()
    await language.selectOption('uk')
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
    const translatedLanguage = page.getByRole('combobox', { name: 'Мова', exact: true })
    await expect(translatedLanguage).toBeFocused()
    await expect(page.locator('#sidebar').getByRole('link', { name: 'Button', exact: true })).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('button', { name: 'Скинути демо', exact: true })).toBeVisible()
    await expect(page).toHaveURL(/#button$/)
    await expect(page).toHaveTitle('Button — umstack — Майданчик компонентів')

    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
    await expect(page.getByRole('combobox', { name: 'Мова', exact: true })).toHaveValue('uk')
    await expect(page.getByRole('button', { name: 'Скинути демо', exact: true })).toBeVisible()
    await expect(page).toHaveURL(/#button$/)
  })

  test('system theme follows media changes while an explicit preference persists', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/#button')
    await expect(page.getByRole('heading', { name: 'Button', exact: true, level: 1 })).toBeVisible()

    const root = page.locator('html')
    const theme = page.getByRole('combobox', { name: 'Theme', exact: true })
    await expect(theme).toHaveValue('system')
    await expect(root).toHaveAttribute('data-theme', 'dark')
    await expect(root).toHaveCSS('color-scheme', 'dark')
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#11100f')
    const darkBackground = await page.locator('body').evaluate((node) => getComputedStyle(node).backgroundColor)

    await page.emulateMedia({ colorScheme: 'light' })
    await expect(root).toHaveAttribute('data-theme', 'light')
    await expect(root).toHaveCSS('color-scheme', 'light')
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f6f4f0')
    await expect(page.locator('body')).not.toHaveCSS('background-color', darkBackground)
    await theme.selectOption('dark')
    await expect(root).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('body')).toHaveCSS('background-color', darkBackground)
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.emulateMedia({ colorScheme: 'light' })
    await expect(root).toHaveAttribute('data-theme', 'dark')

    await page.reload()
    await expect(theme).toHaveValue('dark')
    await expect(root).toHaveAttribute('data-theme', 'dark')
    await theme.selectOption('system')
    await expect(root).toHaveAttribute('data-theme', 'light')
  })
})
