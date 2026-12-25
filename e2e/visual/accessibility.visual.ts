import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import type { SceneActions } from '../../playground/visual/scene'

/**
 * Items 653 & 654: Picture tests in high-contrast mode (forced-colors: active) and
 * with reduced motion (prefers-reduced-motion: reduce).
 *
 * Discovers every scene from playground/visual/scenes/*.tsx automatically so newly added
 * components are covered without changing this spec.
 */
const root = resolve(import.meta.dirname, '../..')
const pageDir = join(root, 'playground/visual/dist')
const sceneDir = join(root, 'playground/visual/scenes')

const scenes = readdirSync(sceneDir)
  .filter(file => file.endsWith('.tsx'))
  .sort()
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
    test.skip(config.updateSnapshots !== 'none' && renderer !== 'react' && image === `${name}.png`)
    const errors: string[] = []
    page.on('pageerror', error => errors.push(String(error)))

    const theme = project.name === 'forced-colors' ? 'dark' : 'light'
    const { steps = [], viewport } = await openScene(page, { scene: name, renderer, theme })
    if (viewport) await page.setViewportSize(viewport)
    for (const step of steps) {
      if ('hover' in step) await page.locator(step.hover).hover()
      else if ('click' in step) await page.locator(step.click).click()
      else await page.keyboard.press(step.press)
    }

    if (project.name === 'reduced-motion') {
      // Do NOT let Playwright disable animations: prove our CSS itself stops motion.
      const runningAnimations = await page.locator('#scene').evaluate(rootNode => {
        const active: { tag: string; className: string; animation: string }[] = []
        for (const node of [rootNode, ...rootNode.querySelectorAll('*')]) {
          const style = getComputedStyle(node)
          if (style.animationName !== 'none' && Number.parseFloat(style.animationDuration) > 0.0001) {
            active.push({
              tag: node.tagName.toLowerCase(),
              className: typeof (node as HTMLElement).className === 'string' ? (node as HTMLElement).className : '',
              animation: `${style.animationName} (${style.animationDuration})`,
            })
          }
        }
        return active
      })
      expect(runningAnimations, `Active CSS animations under prefers-reduced-motion: reduce in ${name}`).toEqual([])
    }

    const screenshotOptions = project.name === 'reduced-motion'
      ? { animations: 'allow' as const }
      : { animations: 'disabled' as const }

    if (viewport) await expect(page).toHaveScreenshot(image, screenshotOptions)
    else await expect(page.locator('#scene')).toHaveScreenshot(image, screenshotOptions)
    expect(errors).toEqual([])
  })
}
