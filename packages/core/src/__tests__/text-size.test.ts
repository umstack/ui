// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  applyTextSize,
  createTextSizePreference,
  isTextSize,
  parseTextSize,
  readTextSize,
  renderTextSizeInitScript,
  textSizes,
  textSizeScales,
} from '../text-size.js'

const readCss = (name: string) => readFileSync(resolve(__dirname, '../css', name), 'utf8')

afterEach(() => {
  document.documentElement.removeAttribute('data-text-size')
  document.body.innerHTML = ''
  window.localStorage.clear()
})

describe('user text size preference (item 678)', () => {
  it('defines monotonically increasing text size scales and layout-holding rules at lg/xl', () => {
    expect(textSizeScales.sm).toBeLessThan(textSizeScales.md)
    expect(textSizeScales.md).toBe(1)
    expect(textSizeScales.lg).toBeGreaterThan(textSizeScales.md)
    expect(textSizeScales.xl).toBeGreaterThan(textSizeScales.lg)

    const css = readCss('text-size.css')
    for (const size of textSizes) {
      expect(css).toContain(`[data-text-size="${size}"]`)
    }
    // Layouts must hold at lg/xl: allow height growth, wrapping, and safe overflow handling
    expect(css).toContain(':is([data-text-size="lg"], [data-text-size="xl"])')
    expect(css).toContain('height: auto;')
    expect(css).toContain('overflow-wrap: anywhere;')
    expect(css).toContain('flex-wrap: wrap;')
    expect(readCss('index.css')).toContain("@import './text-size.css';")
  })

  it('remembers the chosen text size across instances and syncs the DOM attribute', () => {
    const storageKey = 'umstack.test.text-size'
    const pref1 = createTextSizePreference({ storageKey })
    expect(pref1.get()).toBe('md')
    expect(document.documentElement.hasAttribute('data-text-size')).toBe(false)

    const seen: string[] = []
    const unsub = pref1.subscribe(size => seen.push(size))

    pref1.set('xl')
    expect(pref1.get()).toBe('xl')
    expect(document.documentElement.getAttribute('data-text-size')).toBe('xl')
    expect(window.localStorage.getItem(storageKey)).toBe('xl')
    expect(seen).toEqual(['xl'])

    // A second instance reads the remembered preference immediately
    const pref2 = createTextSizePreference({ storageKey })
    expect(pref2.get()).toBe('xl')

    // Resetting returns to default and removes storage + attribute
    pref2.reset()
    expect(pref1.get()).toBe('md')
    expect(window.localStorage.getItem(storageKey)).toBeNull()
    expect(document.documentElement.hasAttribute('data-text-size')).toBe(false)
    expect(seen).toEqual(['xl', 'md'])

    unsub()
  })

  it('supports scoped containers, falls back on corrupt storage, and ignores invalid values', () => {
    const key = 'umstack.test.corrupt'
    window.localStorage.setItem(key, 'huge"><script>')
    const box = document.createElement('div')
    document.body.append(box)

    const pref = createTextSizePreference({ storageKey: key, target: box })
    expect(pref.get()).toBe('md')
    expect(box.hasAttribute('data-text-size')).toBe(false)

    pref.set('invalid' as never)
    expect(pref.get()).toBe('md')

    pref.set('lg')
    expect(box.getAttribute('data-text-size')).toBe('lg')
    expect(readTextSize(box)).toBe('lg')
    expect(applyTextSize(box, 'md', { explicitDefault: true })).toBe(true)
    expect(box.getAttribute('data-text-size')).toBe('md')

    expect(isTextSize('xl')).toBe(true)
    expect(isTextSize('xxl')).toBe(false)
    expect(parseTextSize('"sm"')).toBe('sm')
    expect(parseTextSize('bogus', 'lg')).toBe('lg')
  })

  it('produces a safe synchronous init script for SSR and rejects unsafe storage keys', () => {
    const script = renderTextSizeInitScript('umstack.text-size')
    expect(script).toContain('localStorage.getItem("umstack.text-size")')
    expect(script).toContain('data-text-size')
    expect(() => renderTextSizeInitScript('bad</script>key')).toThrow(/Invalid text size storage key/)

    // Execute the generated script with a saved value and verify no-flash attribute sync
    window.localStorage.setItem('umstack.text-size', 'xl')
    new Function(script)()
    expect(document.documentElement.getAttribute('data-text-size')).toBe('xl')
  })
})
