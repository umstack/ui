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

test('puts a Swift or Kotlin keyword in backticks', () => {
  const css = readThemeTokens(':root { --um-default: #fff; --um-in: #000 } .dark { --um-default: #111 }')
  assert.match(renderSwiftTokens(css), /static let `default` = /)
  assert.match(renderSwiftTokens(css), /static let `in` = /)
  assert.match(renderKotlinTokens(css), /val default: Color,\n {4}val `in`: Color/)
})

test('writes both values when light and dark differ, and text sizes in sp for Kotlin', () => {
  const css = readThemeTokens(`:root { --um-gap: 4px; --um-speed: 100ms; --um-ratio: 1.5; --um-font-size-small: 0.875rem }
    .dark { --um-gap: 6px; --um-speed: 200ms; --um-ratio: 2 }`)
  const swift = renderSwiftTokens(css)
  for (const line of ['gapLight: CGFloat = 4.0', 'gapDark: CGFloat = 6.0', 'speedLight: Double = 0.1', 'speedDark: Double = 0.2', 'ratioDark: Double = 2.0']) {
    assert.ok(swift.includes(line), line)
  }
  const kotlin = renderKotlinTokens(css)
  for (const line of ['gapDark: Dp = 6.0.dp', 'speedDarkMs: Int = 200', 'fontSizeSmall: TextUnit = 14.0.sp']) assert.ok(kotlin.includes(line), line)
})

test('leaves density and text size settings of a page out', () => {
  const { groups, skipped } = buildNativeTokens(readThemeTokens(':root { --um-density-scale: 1; --um-text-scale: 1 }'))
  assert.deepEqual(Object.values(groups).flat(), [])
  assert.deepEqual(skipped.map(({ name }) => name), ['--um-density-scale', '--um-text-scale'])
})

const hasSwift = process.platform === 'darwin' && spawnSync('swiftc', ['--version']).status === 0
test('the committed Swift file compiles', { skip: hasSwift ? false : 'needs swiftc with SwiftUI' }, () => {
  const file = fileURLToPath(new URL('docs/native/UmstackTokens.swift', root))
  const result = spawnSync('swiftc', ['-typecheck', '-swift-version', '6', file], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
})

test('committed Swift and Kotlin token files pass --check', () => {
  const script = fileURLToPath(new URL('scripts/export-native-tokens.mjs', root))
  const result = spawnSync(process.execPath, [script, '--check'], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
})
