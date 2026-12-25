// @vitest-environment node
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const read = (name: string) => readFileSync(new URL(`../css/${name}.css`, import.meta.url), 'utf8')

function luminance(source: string, token: string): number {
  const [, hue, saturation, lightness] = new RegExp(`${token}: hsl\\(([\\d.]+) ([\\d.]+)% ([\\d.]+)%\\)`).exec(source)!.map(Number)
  const l = lightness! / 100
  const a = (saturation! / 100) * Math.min(l, 1 - l)
  const [red, green, blue] = [0, 8, 4].map(offset => {
    const k = (offset + hue! / 30) % 12
    const channel = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!
}

it('keeps every palette color at 3:1 against the page and card surfaces in both themes', () => {
  const [light, dark] = read('theme').split(':where([data-theme="dark"], .dark)')
  for (const theme of [light!, dark!]) {
    for (const surface of ['--um-background', '--um-content1']) {
      const background = luminance(theme, surface)
      for (let slot = 1; slot <= 8; slot++) {
        const color = luminance(theme, `--um-chart-${slot}`)
        const contrast = (Math.max(color, background) + 0.05) / (Math.min(color, background) + 0.05)
        expect(contrast, `${surface} / ${slot}`).toBeGreaterThanOrEqual(3)
      }
    }
  }
})

it('paints marks with system colors in forced-colors mode and never animates', () => {
  const css = read('chart')
  const forced = css.slice(css.indexOf('@media (forced-colors: active)'))
  expect(forced).toMatch(/--chart-surface: Canvas/)
  expect(forced).toMatch(/fill: CanvasText/)
  // The theme's baseline rule is more specific than a plain grid rule.
  expect(forced).toMatch(/\.chart-grid\[data-baseline\] \{ stroke: CanvasText/)
  expect(forced).not.toMatch(/--um-/)
  expect(css).not.toMatch(/animation|transition/)
})
