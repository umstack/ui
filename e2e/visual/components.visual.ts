import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import type { SceneActions } from '../../playground/visual/scene'

const root = resolve(import.meta.dirname, '../..')
const pageDir = join(root, 'playground/visual/dist')
const sceneDir = join(root, 'playground/visual/scenes')
const baselineDir = join(import.meta.dirname, 'baselines')
const themes = ['light', 'dark'] as const

/** The committed images must stay small: an earlier mobile suite was removed when it reached 27 MB. */
const maxBaselineBytes = 5 * 1024 * 1024

/** Stylesheets with nothing of their own to show. */
const supportStylesheets = new Set(['a11y', 'animations', 'index', 'preflight', 'ripple', 'theme'])

const scenes = readdirSync(sceneDir)
  .filter(file => file.endsWith('.tsx'))
  .flatMap(file => {
    const name = file.slice(0, -'.tsx'.length)
    const source = readFileSync(join(sceneDir, file), 'utf8')
    const own = /^ {2}own: \[(.*)\],$/m.exec(source)?.[1] ?? ''
    const renderers = ['react', 'web']
    if (/^ {2}angular:/m.test(source)) renderers.push('angular')
    return renderers.map(renderer => ({
      name,
      renderer,
      image: own.includes(`'${renderer}'`) ? `${name}--${renderer}.png` : `${name}.png`,
    }))
  })

async function openScene(page: Page, query: Record<string, string>): Promise<SceneActions> {
  await page.route('**/*', route => {
    const { pathname } = new URL(route.request().url())
    return route.fulfill({ path: join(pageDir, pathname === '/' ? 'index.html' : pathname) })
  })
  await page.clock.setFixedTime('2026-09-15T12:00:00Z')
  await page.goto(`/?${new URLSearchParams(query)}`)
  const actions = await page.waitForFunction(() => window.sceneActions)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() => Array.from(document.images).every(image => image.complete))
  return await actions.jsonValue() as SceneActions
}

for (const { name, renderer, image } of scenes) {
  test(`${name} (${renderer})`, async ({ page }, { config, project }) => {
    // React writes the shared image; the comparison that follows an update checks the others against it.
    test.skip(config.updateSnapshots !== 'none' && renderer !== 'react' && image === `${name}.png`)
    const errors: string[] = []
    page.on('pageerror', error => errors.push(String(error)))
    const { steps = [], viewport } = await openScene(page, { scene: name, renderer, theme: project.name })
    if (viewport) await page.setViewportSize(viewport)
    for (const step of steps) {
      if ('hover' in step) await page.locator(step.hover).hover()
      else if ('click' in step) await page.locator(step.click).click()
      else await page.keyboard.press(step.press)
    }
    if (viewport) await expect(page).toHaveScreenshot(image)
    else await expect(page.locator('#scene')).toHaveScreenshot(image)
    expect(errors).toEqual([])
  })
}

test.describe('baselines', () => {
  // oxlint-disable-next-line eslint/no-empty-pattern -- Playwright requires a destructured first argument
  test.beforeEach(({}, { config, project }) => {
    test.skip(config.updateSnapshots !== 'none' || project.name !== 'light', 'Checked once, when comparing')
  })

  test('every component stylesheet has a scene', () => {
    const covered = new Set(scenes.map(({ name }) => name.split('--')[0]))
    const missing = readdirSync(join(root, 'packages/core/src/css'))
      .filter(file => file.endsWith('.css'))
      .map(file => file.slice(0, -'.css'.length))
      .filter(name => !supportStylesheets.has(name) && !covered.has(name))
    expect(missing, 'Add playground/visual/scenes/<name>.tsx; see docs/visual-tests.md').toEqual([])
  })

  test('every image belongs to a scene', () => {
    const expected = themes.flatMap(theme => scenes.map(({ image }) => `${theme}/${image}`))
    const actual = themes.flatMap(theme => readdirSync(join(baselineDir, theme)).map(file => `${theme}/${file}`))
    expect(actual.filter(file => !expected.includes(file)), 'Delete images whose scene is gone').toEqual([])
  })

  test('the images stay small', () => {
    const bytes = themes
      .flatMap(theme => readdirSync(join(baselineDir, theme)).map(file => statSync(join(baselineDir, theme, file)).size))
      .reduce((total, size) => total + size, 0)
    expect(bytes).toBeLessThanOrEqual(maxBaselineBytes)
  })
})
