import type { Locator, Page } from '@playwright/test'

/**
 * Base page object for any component preview in the playground.
 * Handles navigation and scopes all locators to the preview mount.
 */
export class ComponentPreview {
  readonly page: Page
  readonly preview: Locator

  /** Pass the page of one component here, or open pages later with `open`. */
  constructor(page: Page, private slug = '') {
    this.page = page
    this.preview = page.locator('.preview__mount')
  }

  section(name: string) {
    return this.preview.locator('.showcase__section').filter({
      has: this.page.getByRole('heading', { name, exact: true }),
    })
  }

  /** Opens the page of a component and waits for its preview. */
  async open(slug: string) {
    this.slug = slug
    await this.goto()
  }

  async goto() {
    await this.page.goto(`/#${this.slug}`)
    await this.page.waitForSelector('.preview__mount')
  }
}
