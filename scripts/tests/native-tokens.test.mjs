import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { buildNativeTokens, renderKotlinTokens, renderSwiftTokens, toCamelCase } from '../native-tokens.mjs'
import { readThemeTokens } from '../theme-tokens.mjs'

const root = new URL('../../', import.meta.url)
const css = (await Promise.all(['theme.css', 'animations.css']
  .map(file => readFile(new URL(`packages/core/src/css/${file}`, root), 'utf8')))).join('\n')

const modes = readThemeTokens(css)

test('converts CSS token names to camelCase identifiers cleanly', () => {
  assert.equal(toCamelCase('primary-500'), 'primary500')
  assert.equal(toCamelCase('danger-solid-foreground'), 'dangerSolidForeground')
  assert.equal(toCamelCase('motion-ease-spring'), 'motionEaseSpring')
})

test('exports colors, dimensions, durations, opacities, numbers, and easings for Swift and Kotlin', () => {
  const { groups, skipped } = buildNativeTokens(modes)
  const exported = Object.values(groups).flat()
  const declared = new Set([...modes.light.keys(), ...modes.dark.keys()])
  assert.deepEqual([...exported.map(t => t.cssName), ...skipped.map(t => t.name)].sort(), [...declared].sort())

  const primary = groups.color.find(t => t.key === 'primary')
  assert.equal(primary.light.argb, '0xFF006FEE')
  const divider = groups.color.find(t => t.key === 'divider')
  assert.equal(divider.light.alpha, 0.15)
  assert.equal(divider.light.argb, '0x26111111')
  assert.equal(divider.dark.argb, '0x26FFFFFF')

  const swift = renderSwiftTokens(modes)
  assert.match(swift, /public enum UmstackTokens/)
  assert.match(swift, /public static let primary = UmstackColorPair/)
  assert.match(swift, /public static let radiusMedium: CGFloat = 12\.0/)
  assert.match(swift, /public static let motionNormal: Double = 0\.2/)
  assert.match(swift, /public static let motionEaseSpring = UmstackEasing/)

  const kotlin = renderKotlinTokens(modes)
  assert.match(kotlin, /data class UmstackColorScheme/)
  assert.match(kotlin, /primary = Color\(0xFF006FEEL\)/)
  assert.match(kotlin, /val radiusMedium: Dp = 12\.0\.dp/)
  assert.match(kotlin, /const val motionNormalMs: Int = 200/)
  assert.match(kotlin, /val motionEaseSpring = CubicBezierEasing/)
})

test('committed Swift and Kotlin token files pass --check', () => {
  const script = fileURLToPath(new URL('scripts/export-native-tokens.mjs', root))
  const result = spawnSync(process.execPath, [script, '--check'], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
})
