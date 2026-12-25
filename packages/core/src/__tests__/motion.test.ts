// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  motionDurationNames,
  motionDurations,
  motionDurationToken,
  motionEasingNames,
  motionEasings,
  motionEasingToken,
  motionTransition,
} from '../motion.js'

const cssDir = new URL('../css/', import.meta.url)
const readCss = (name: string) => readFileSync(new URL(name, cssDir), 'utf8')
const theme = readCss('theme.css')

describe('motion tokens (item 682)', () => {
  it('declares every named speed and curve in both light and dark theme blocks with exact values', () => {
    const [light, dark] = theme.split(':where([data-theme="dark"], .dark)')
    for (const block of [light!, dark!]) {
      for (const name of motionDurationNames) {
        expect(block).toContain(`${motionDurationToken(name)}: ${motionDurations[name]}ms;`)
      }
      for (const name of motionEasingNames) {
        expect(block).toContain(`${motionEasingToken(name)}: ${motionEasings[name]};`)
      }
    }
  })

  it('uses named motion tokens across existing component CSS instead of raw matching durations', () => {
    const files = readdirSync(cssDir).filter(f =>
      f.endsWith('.css') && !['theme.css', 'animations.css', 'preflight.css', 'index.css', 'density.css', 'text-size.css'].includes(f),
    )
    let tokenUsages = 0
    const rawMatchingDurations: string[] = []
    for (const file of files) {
      const stripped = readCss(file).replace(/\/\*[\s\S]*?\*\//g, '')
      const matches = stripped.match(/var\(--um-motion-/g)
      if (matches) tokenUsages += matches.length
      // Standard transition/animation durations 100ms, 150ms, 200ms, 300ms, 500ms should use --um-motion-* tokens
      // (excluding animation-delay staggers in chat-message.css and custom var fallbacks).
      for (const line of stripped.split('\n')) {
        if (line.includes('animation-delay:') || line.includes('--um-duration-enter')) continue
        if (/\b(?:100|150|200|300|500)ms\b/.test(line)) {
          rawMatchingDurations.push(`${file}: ${line.trim()}`)
        }
      }
    }
    expect(tokenUsages).toBeGreaterThan(40)
    expect(rawMatchingDurations).toEqual([])
  })

  it('keeps the browser ease-out curve where a component already used it', () => {
    // --um-motion-ease-enter is a different curve, so these three would not look the same with it.
    expect(readCss('alert.css')).toMatch(/animation: alert-dismiss [^;]+ ease-out forwards;/)
    expect(readCss('ripple.css')).toMatch(/animation: ripple-expand [^;]+ ease-out forwards;/)
    expect(readCss('empty-state.css')).toMatch(/animation: um-empty-state-enter [^;]+ ease-out;/)
  })

  it('builds valid CSS transition shorthand strings from named tokens', () => {
    expect(motionTransition('opacity')).toBe('opacity var(--um-motion-normal) var(--um-motion-ease-standard)')
    expect(motionTransition(['opacity', 'transform'], 'slow', 'enter')).toBe(
      'opacity var(--um-motion-slow) var(--um-motion-ease-enter), transform var(--um-motion-slow) var(--um-motion-ease-enter)',
    )
  })
})
