// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseColor } from '../color.js'
import {
  auditChartPalette,
  colorContrastRatio,
  cvdSafeChartPalettes,
  perceptualDistance,
  simulateColorVision,
} from '../color-vision.js'

const cssDir = new URL('../css/', import.meta.url)
const readCss = (name: string) => readFileSync(new URL(name, cssDir), 'utf8')

function extractToken(source: string, name: string): string {
  const match = new RegExp(`${name}:\\s*([^;]+);`).exec(source)
  if (!match) throw new Error(`Missing CSS token ${name}`)
  return match[1]!.trim()
}

describe('colour-blind-safe chart palette (item 679)', () => {
  const theme = readCss('theme.css')
  const [lightCss, darkCss] = theme.split(':where([data-theme="dark"], .dark)')

  it('passes contrast (>= 3:1) and simulated protanopia, deuteranopia, and tritanopia separation in light and dark', () => {
    for (const [mode, source, expected] of [
      ['light', lightCss!, cvdSafeChartPalettes.light],
      ['dark', darkCss!, cvdSafeChartPalettes.dark],
    ] as const) {
      const palette = Array.from({ length: 8 }, (_, index) => extractToken(source, `--um-chart-cvd-${index + 1}`))
      expect(palette, `${mode} tokens match exported constants`).toEqual([...expected])

      const surfaces = [extractToken(source, '--um-background'), extractToken(source, '--um-content1')]
      const audit = auditChartPalette(palette, surfaces, { minContrast: 3, minDistance: 0.1 })

      expect(audit.contrastFailures, `${mode} contrast failures`).toEqual([])
      expect(audit.minContrast, `${mode} min contrast`).toBeGreaterThanOrEqual(3)
      for (const vision of ['normal', 'protanopia', 'deuteranopia', 'tritanopia'] as const) {
        expect(
          audit.visions[vision].minDistance,
          `${mode} ${vision} closest pair ${audit.visions[vision].closestPair.firstIndex + 1}-${audit.visions[vision].closestPair.secondIndex + 1}`,
        ).toBeGreaterThanOrEqual(0.1)
        expect(audit.visions[vision].passes, `${mode} ${vision}`).toBe(true)
      }
      expect(audit.passes, mode).toBe(true)
    }
  })

  it('detects confusing pairs under simulated deuteranopia and protanopia', () => {
    // Classic red/green deuteranopia confusion
    const red = parseColor('#d93829')!
    const green = parseColor('#4e9a2e')!
    expect(perceptualDistance(red, green)).toBeGreaterThan(0.2)
    expect(perceptualDistance(simulateColorVision(red, 'deuteranopia'), simulateColorVision(green, 'deuteranopia'))).toBeLessThan(0.08)

    // Gold/green protanopia confusion (the real pair found in legacy chart-4 vs chart-6)
    const gold = parseColor('hsl(40.91 100% 34.51%)')!
    const brightGreen = parseColor('hsl(130 100% 27.06%)')!
    expect(perceptualDistance(gold, brightGreen)).toBeGreaterThan(0.15)
    expect(perceptualDistance(simulateColorVision(gold, 'protanopia'), simulateColorVision(brightGreen, 'protanopia'))).toBeLessThan(0.02)

    const badAudit = auditChartPalette(['#d93829', '#4e9a2e', 'hsl(40.91 100% 34.51%)', 'hsl(130 100% 27.06%)'], ['#ffffff'], { minContrast: 3, minDistance: 0.1 })
    expect(badAudit.passes).toBe(false)
    expect(badAudit.visions.deuteranopia.passes).toBe(false)
    expect(badAudit.visions.protanopia.passes).toBe(false)
  })

  it('keeps existing textures, markers, and default --um-chart-1..8 tokens intact in chart.css', () => {
    const chartCss = readCss('chart.css')
    expect(chartCss).toContain('[data-chart-palette="colorblind"]')
    expect(chartCss).toContain('--um-chart-cvd-1')
    expect(chartCss).toContain('--um-chart-cvd-8')
    expect(chartCss).toContain('.chart-texture')
    expect(chartCss).toContain('&[data-kind="marker"]')
    expect(chartCss).toContain('--um-chart-1')
    expect(colorContrastRatio(parseColor('#000000')!, parseColor('#ffffff')!)).toBeCloseTo(21, 5)
  })
})
