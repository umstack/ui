import { chromium, type FullConfig } from '@playwright/test'

/**
 * Opens pages once before the first test. A dev server that has just started compiles them on the first visit, which
 * takes longer than a test waits for an element.
 */
export default async function warmUp(config: FullConfig) {
  const [project] = config.projects
  if (!project) return
  const { baseURL, launchOptions } = project.use
  const browser = await chromium.launch(launchOptions)
  const page = await browser.newPage({ baseURL })
  for (const slug of ['input', 'switch', 'tooltip', 'button']) {
    await page.goto(`/#${slug}`, { timeout: 120_000 })
    await page.locator('.preview__mount > *').first().waitFor({ timeout: 120_000 })
    await page.waitForLoadState('networkidle', { timeout: 120_000 })
  }
  await browser.close()
}
