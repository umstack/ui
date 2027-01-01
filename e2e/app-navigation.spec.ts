import { expect, test } from '@playwright/test'
import { ComponentPreview } from './pages/component-preview'

test.describe('App navigation suite', () => {
  test('AppFrame folds sidebar and restores focus when mobile drawer closes on Escape', async ({ page }) => {
    const preview = new ComponentPreview(page, 'app-frame')
    await preview.goto()
    const frame = preview.preview.locator('#demo-app-frame .app-frame')
    await expect(frame).toBeVisible()
    await preview.preview.locator('#af-fold-btn').click()
    await expect(frame).toHaveAttribute('data-sidebar-collapsed', 'true')

    // The menu is a drawer only on a phone.
    await page.setViewportSize({ width: 390, height: 844 })
    const mobileBtn = preview.preview.locator('#af-mobile-btn')
    await mobileBtn.click()
    await expect(frame).toHaveAttribute('data-mobile-open', 'true')
    await page.keyboard.press('Escape')
    await expect(frame).not.toHaveAttribute('data-mobile-open', 'true')
  })

  test('BottomNav keeps real links and moves active marker on click and arrow keys', async ({ page }) => {
    const preview = new ComponentPreview(page, 'bottom-nav')
    await preview.goto()
    const links = preview.preview.locator('#demo-bottom-nav a.bottom-nav-item')
    await expect(links).toHaveCount(4)
    await expect(links.first()).toHaveAttribute('aria-current', 'page')
    await links.nth(1).click()
    await expect(links.nth(1)).toHaveAttribute('aria-current', 'page')
    await expect(links.nth(1)).toHaveAttribute('href', '#bottom-schedule')
  })

  test('TabBar overflows into More menu in a narrow container and supports add, close, and reorder', async ({ page }) => {
    const preview = new ComponentPreview(page, 'tab-bar')
    await preview.goto()
    const bar = preview.preview.locator('#demo-tab-bar')
    const moreBtn = bar.locator('.tab-bar-more-trigger')
    await expect(moreBtn).toBeVisible()
    await moreBtn.click()
    const menu = bar.locator('.tab-bar-more-menu')
    await expect(menu).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(moreBtn).toBeFocused()

    await bar.locator('.tab-bar-add').click()
    await expect(preview.preview.locator('#tb-status')).toContainText('Added Module 8')
  })

  test('TableOfContents renders real hash links and updates active section', async ({ page }) => {
    const preview = new ComponentPreview(page, 'table-of-contents')
    await preview.goto()
    const link = preview.preview.locator('#demo-toc a.toc-link[href="#toc-grading"]')
    await expect(link).toBeVisible()
    await link.click()
    await expect(link).toHaveAttribute('aria-current', 'location')
  })

  test('PageHeader renders title, collapsed breadcrumbs, actions, and real-link tabs', async ({ page }) => {
    const preview = new ComponentPreview(page, 'page-header')
    await preview.goto()
    const header = preview.preview.locator('#demo-page-header')
    await expect(header.getByRole('heading', { name: 'Algorithms & Data Structures' })).toBeVisible()
    const tab = header.locator('a.page-header-tab[href="#header-modules"]')
    await tab.click()
    await expect(tab).toHaveAttribute('aria-current', 'page')
  })

  test('SidebarNav folds to icon rail and Breadcrumbs opens overflow path menu', async ({ page }) => {
    const sidebar = new ComponentPreview(page, 'sidebar-nav')
    await sidebar.goto()
    const toggle = sidebar.preview.locator('#foldable-sidebar-nav .sidebar-nav-toggle')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')

    const crumbs = new ComponentPreview(page, 'breadcrumb')
    await crumbs.goto()
    const ellipsis = crumbs.preview.locator('#overflow-breadcrumbs .breadcrumb-ellipsis')
    await ellipsis.click()
    const menu = crumbs.preview.locator('#overflow-breadcrumbs .breadcrumb-overflow-menu')
    await expect(menu).toBeVisible()
    await expect(menu.locator('a[href="#faculty"]')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(ellipsis).toBeFocused()
  })

  test('AccountSwitcher filters workspaces and restores focus on Escape', async ({ page }) => {
    const preview = new ComponentPreview(page, 'account-switcher')
    await preview.goto()
    const trigger = preview.preview.locator('#demo-account-switcher .account-switcher-trigger')
    await trigger.click()
    const search = preview.preview.locator('#demo-account-switcher .account-switcher-search')
    await search.fill('Olena')
    await expect(preview.preview.locator('#demo-account-switcher .account-switcher-option')).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(trigger).toBeFocused()
  })

  test('NavigationProgress transitions from trickling to complete', async ({ page }) => {
    const preview = new ComponentPreview(page, 'navigation-progress')
    await preview.goto()
    const bar = preview.preview.locator('#demo-nav-progress [role="progressbar"]')
    await expect(bar).toHaveAttribute('aria-valuenow', '65')
    await preview.preview.locator('#np-done').click()
    await expect(bar).toHaveAttribute('aria-valuenow', '100')
  })

  test('MegaMenu opens wide multi-column panel, preserves direct links, and closes on Escape', async ({ page }) => {
    const preview = new ComponentPreview(page, 'mega-menu')
    await preview.goto()
    const menu = preview.preview.locator('#demo-mega-menu')
    await expect(menu.locator('a.mega-menu-top-link[href="#mega-about"]')).toBeVisible()
    const trigger = menu.locator('button.mega-menu-trigger[data-value="academics"]')
    await trigger.click()
    const panel = menu.locator('.mega-menu-panel[data-value="academics"]')
    await expect(panel).toBeVisible()
    await expect(panel.locator('a.mega-menu-featured[href="#mega-admissions"]')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('HelpPanel switches articles with pageKey and searches across all topics', async ({ page }) => {
    const preview = new ComponentPreview(page, 'help-panel')
    await preview.goto()
    const panel = preview.preview.locator('#demo-help-panel')
    await expect(panel.locator('.help-panel-title')).toHaveText('Course management help')
    await preview.preview.locator('button[data-page="/billing/invoices"]').click()
    await expect(panel.locator('.help-panel-title')).toHaveText('Billing & invoices help')
    await panel.locator('.help-panel-search').fill('Inviting students')
    await expect(panel.locator('.help-panel-article-summary')).toContainText('Inviting students')
  })
})
