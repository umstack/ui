/**
 * Converts `--um-*` CSS theme tokens into Swift (SwiftUI) and Kotlin (Jetpack Compose)
 * source files with full light/dark parity and a report of CSS-only tokens skipped.
 */
import { isPageSetting } from './theme-tokens.mjs'

const rootFontSize = 16
const numberPattern = '[+-]?(?:\\d+\\.?\\d*|\\.\\d+)'
const patterns = {
  reference: /^var\(\s*(--um-[\w-]+)\s*\)$/,
  hex: /^#([\da-f]{3}|[\da-f]{6})$/i,
  rgb: new RegExp(`^rgb\\((${numberPattern}) (${numberPattern}) (${numberPattern})(?: / (${numberPattern}))?\\)$`),
  hsl: new RegExp(`^hsl\\((${numberPattern}) (${numberPattern})% (${numberPattern})%(?: / (${numberPattern}))?\\)$`),
  length: new RegExp(`^(${numberPattern})(px|rem)$`),
  time: new RegExp(`^(${numberPattern})(ms|s)$`),
  number: new RegExp(`^${numberPattern}$`),
  easing: /^(?:cubic-bezier|steps|linear)\(|^(?:ease|ease-in|ease-out|ease-in-out|linear)$/,
  computed: /\b(?:calc|min|max|clamp|color-mix|light-dark)\(/,
}

const round = (value, digits = 4) => Number(value.toFixed(digits))

function hslChannels(hue, saturation, lightness) {
  const chroma = saturation * Math.min(lightness, 1 - lightness)
  return [0, 8, 4].map(offset => {
    const k = (offset + (((hue % 360) + 360) % 360) / 30) % 12
    return lightness - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1))
  })
}

function makeColor(channels, alpha = '1') {
  const clamped = channels.map(c => Math.max(0, Math.min(1, c)))
  const a = Math.max(0, Math.min(1, Number(alpha)))
  const bytes = clamped.map(c => Math.round(c * 255))
  const alphaByte = Math.round(a * 255)
  const argb = [alphaByte, ...bytes].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase()
  return {
    kind: 'color',
    components: clamped.map(c => round(c, 4)),
    alpha: round(a, 4),
    argb: `0x${argb}`,
  }
}

function skipReason(name, value) {
  if (name.startsWith('--um-shadow-')) return 'Layered CSS box-shadows map to platform elevation/shadow helpers rather than a single token.'
  if (name.startsWith('--um-animation-')) return 'CSS @keyframes shorthands have no direct native constant.'
  if (patterns.computed.test(value)) return 'The browser computes this value dynamically.'
  return 'This exporter does not know how to convert the value.'
}

function convertLiteral(name, value) {
  if (isPageSetting(name)) return { skipped: 'A web page setting for density or text size, not a design value.' }
  let match
  if ((match = patterns.hex.exec(value))) {
    const digits = match[1].length === 3 ? match[1].replace(/./g, '$&$&') : match[1]
    return makeColor(digits.match(/../g).map(pair => parseInt(pair, 16) / 255))
  }
  if ((match = patterns.rgb.exec(value))) return makeColor(match.slice(1, 4).map(channel => Number(channel) / 255), match[4])
  if ((match = patterns.hsl.exec(value))) return makeColor(hslChannels(Number(match[1]), Number(match[2]) / 100, Number(match[3]) / 100), match[4])
  if ((match = patterns.length.exec(value))) {
    const px = round(Number(match[1]) * (match[2] === 'rem' ? rootFontSize : 1), 4)
    // Compose measures text in sp, so that it follows the font size the user chose on the phone.
    return { kind: 'dimension', value: px, text: /^--um-(?:font-size|line-height)-/.test(name) }
  }
  if ((match = patterns.time.exec(value))) {
    const ms = round(Number(match[1]) * (match[2] === 's' ? 1000 : 1), 2)
    return { kind: 'duration', ms, seconds: round(ms / 1000, 4) }
  }
  if (patterns.number.test(value)) {
    const num = Number(value)
    if (name.startsWith('--um-opacity-')) return { kind: 'opacity', value: round(num, 4) }
    if (num === 0) return { kind: 'dimension', value: 0 }
    return { kind: 'number', value: round(num, 4) }
  }
  if (patterns.easing.test(value)) {
    const bezier = /^cubic-bezier\(\s*([^,]+),\s*([^,]+),\s*([^,]+),\s*([^)]+)\s*\)$/.exec(value)
    if (bezier) return { kind: 'easing', points: bezier.slice(1, 5).map(Number) }
    const presets = {
      linear: [0, 0, 1, 1],
      ease: [0.25, 0.1, 0.25, 1],
      'ease-in': [0.42, 0, 1, 1],
      'ease-out': [0, 0, 0.58, 1],
      'ease-in-out': [0.42, 0, 0.58, 1],
    }
    if (presets[value]) return { kind: 'easing', points: presets[value] }
  }
  return { skipped: skipReason(name, value) }
}

const tokenKey = name => name.slice('--um-'.length)

export function toCamelCase(name) {
  return name.replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase())
}

function resolveToken(name, tokens, visited = []) {
  const value = tokens.get(name)
  if (value === undefined) return { skipped: `${name} has no value in this mode.` }
  const target = patterns.reference.exec(value)?.[1]
  if (!target) return convertLiteral(name, value)
  if (visited.includes(name)) return { skipped: 'The reference points back to itself.' }
  return resolveToken(target, tokens, [...visited, name])
}

/** Build normalized light/dark native token groups and a list of skipped CSS-only tokens. */
export function buildNativeTokens(modes) {
  const groups = {
    color: [],
    dimension: [],
    duration: [],
    opacity: [],
    number: [],
    easing: [],
  }
  const skipped = []

  for (const name of new Set([...modes.light.keys(), ...modes.dark.keys()])) {
    const light = resolveToken(name, modes.light)
    const dark = resolveToken(name, modes.dark)
    const reason = light.skipped ?? dark.skipped
      ?? (light.kind === dark.kind ? undefined : 'Light and dark use different value types.')
    if (reason) {
      skipped.push({ name, light: modes.light.get(name), dark: modes.dark.get(name), reason })
      continue
    }
    groups[light.kind].push({
      cssName: name,
      key: tokenKey(name),
      ident: toCamelCase(tokenKey(name)),
      light,
      dark,
    })
  }
  return { groups, skipped }
}

/** Words that cannot name a property. The other token names contain a digit or a capital letter. */
const reservedWords = {
  swift: new Set(['case', 'class', 'default', 'extension', 'in', 'is', 'as', 'for', 'if', 'return', 'self', 'static', 'switch', 'true', 'false', 'var', 'let', 'where', 'while']),
  kotlin: new Set(['as', 'class', 'false', 'for', 'fun', 'if', 'in', 'is', 'null', 'object', 'return', 'super', 'this', 'throw', 'true', 'try', 'typeof', 'val', 'var', 'when', 'while']),
}
const identifier = (language, name) => reservedWords[language].has(name) ? `\`${name}\`` : name

/** One line per token, or two when the themes have different values. */
const perTheme = (tokens, render) => tokens.flatMap(({ ident, light, dark }) =>
  JSON.stringify(light) === JSON.stringify(dark)
    ? [render(ident, light)]
    : [render(`${ident}Light`, light), render(`${ident}Dark`, dark)])

/** A named block, or nothing when there is no token to put in it. */
const section = (heading, lines) => lines.length > 0 ? [`${heading} {`, ...lines] : []

const fmtNum = value => (Number.isInteger(value) ? `${value}.0` : String(value))

function swiftColor(token) {
  const [r, g, b] = token.components
  return `Color(.sRGB, red: ${fmtNum(r)}, green: ${fmtNum(g)}, blue: ${fmtNum(b)}, opacity: ${fmtNum(token.alpha)})`
}

/** Render a SwiftUI design-tokens file from parsed CSS theme modes. */
export function renderSwiftTokens(modes) {
  const { groups } = buildNativeTokens(modes)
  const constant = (name, type, value) => `        public static let ${identifier('swift', name)}${type} = ${value}`
  const double = field => (name, token) => constant(name, ': Double', fmtNum(token[field]))
  const sections = [
    section('    public enum Colors', groups.color.map(t =>
      constant(t.ident, '', `UmstackColorPair(light: ${swiftColor(t.light)}, dark: ${swiftColor(t.dark)})`))),
    section('    public enum Dimensions', perTheme(groups.dimension, (name, token) => constant(name, ': CGFloat', fmtNum(token.value)))),
    section('    public enum Durations', perTheme(groups.duration, double('seconds'))),
    section('    public enum Opacity', perTheme(groups.opacity, double('value'))),
    section('    public enum Numbers', perTheme(groups.number, double('value'))),
    section('    public enum Easings', perTheme(groups.easing, (name, { points: [x1, y1, x2, y2] }) =>
      constant(name, '', `UmstackEasing(x1: ${fmtNum(x1)}, y1: ${fmtNum(y1)}, x2: ${fmtNum(x2)}, y2: ${fmtNum(y2)})`))),
  ].filter(lines => lines.length > 0)
  const lines = [
    '// Generated by scripts/export-native-tokens.mjs. Do not edit by hand.',
    '// Source: packages/core/src/css/theme.css and packages/core/src/css/animations.css',
    '// Run `pnpm tokens:native` after changing theme tokens.',
    '',
    'import SwiftUI',
    '',
    'public struct UmstackColorPair: Sendable, Hashable {',
    '    public let light: Color',
    '    public let dark: Color',
    '',
    '    public init(light: Color, dark: Color) {',
    '        self.light = light',
    '        self.dark = dark',
    '    }',
    '',
    '    public func resolved(for colorScheme: ColorScheme) -> Color {',
    '        colorScheme == .dark ? dark : light',
    '    }',
    '}',
    '',
    'public struct UmstackEasing: Sendable, Hashable {',
    '    public let x1: Double',
    '    public let y1: Double',
    '    public let x2: Double',
    '    public let y2: Double',
    '',
    '    public func animation(duration: Double) -> Animation {',
    '        .timingCurve(x1, y1, x2, y2, duration: duration)',
    '    }',
    '}',
    '',
    'public enum UmstackTokens {',
    ...sections.flatMap((lines, index) => [...(index > 0 ? [''] : []), ...lines, '    }']),
    '}',
    '',
  ]
  return lines.join('\n')
}

/** Render a Jetpack Compose Kotlin design-tokens file from parsed CSS theme modes. */
export function renderKotlinTokens(modes) {
  const { groups } = buildNativeTokens(modes)
  const name = ident => identifier('kotlin', ident)
  const float = (ident, token) => `    const val ${name(ident)}: Float = ${fmtNum(token.value)}f`
  const sections = [
    section('object UmstackDimensions', perTheme(groups.dimension, (ident, token) => token.text
      ? `    val ${name(ident)}: TextUnit = ${fmtNum(token.value)}.sp`
      : `    val ${name(ident)}: Dp = ${fmtNum(token.value)}.dp`)),
    section('object UmstackDurations', perTheme(groups.duration, (ident, token) => `    const val ${ident}Ms: Int = ${Math.round(token.ms)}`)),
    section('object UmstackOpacity', perTheme(groups.opacity, float)),
    section('object UmstackNumbers', perTheme(groups.number, float)),
    section('object UmstackEasings', perTheme(groups.easing, (ident, { points }) =>
      `    val ${name(ident)} = CubicBezierEasing(${points.map(point => `${fmtNum(point)}f`).join(', ')})`)),
  ].filter(lines => lines.length > 0)
  const lines = [
    '// Generated by scripts/export-native-tokens.mjs. Do not edit by hand.',
    '// Source: packages/core/src/css/theme.css and packages/core/src/css/animations.css',
    '// Run `pnpm tokens:native` after changing theme tokens.',
    '',
    'package dev.umstack.tokens',
    '',
    'import androidx.compose.animation.core.CubicBezierEasing',
    'import androidx.compose.runtime.Immutable',
    'import androidx.compose.ui.graphics.Color',
    'import androidx.compose.ui.unit.Dp',
    'import androidx.compose.ui.unit.TextUnit',
    'import androidx.compose.ui.unit.dp',
    'import androidx.compose.ui.unit.sp',
    '',
    '@Immutable',
    'data class UmstackColorScheme(',
    ...groups.color.map((t, index) => `    val ${name(t.ident)}: Color${index === groups.color.length - 1 ? '' : ','}`),
    ')',
    '',
    'val UmstackLightColors = UmstackColorScheme(',
    ...groups.color.map((t, index) => `    ${name(t.ident)} = Color(${t.light.argb}L)${index === groups.color.length - 1 ? '' : ','}`),
    ')',
    '',
    'val UmstackDarkColors = UmstackColorScheme(',
    ...groups.color.map((t, index) => `    ${name(t.ident)} = Color(${t.dark.argb}L)${index === groups.color.length - 1 ? '' : ','}`),
    ')',
    '',
    ...sections.flatMap(lines => [...lines, '}', '']),
  ]
  return lines.join('\n')
}

const cell = value => (value === undefined ? 'not set' : `\`${value.replaceAll('|', '\\|')}\``)

function renderSkipped(skipped, exportedCount) {
  return [
    '<!-- Generated by scripts/export-native-tokens.mjs. Edit packages/core/src/css/ and run pnpm tokens:native. -->',
    '# Theme values not exported to Swift and Kotlin',
    `The [native export guide](README.md) explains how to use the other ${exportedCount} tokens in SwiftUI and Jetpack Compose.`,
    [
      '| CSS property | Light | Dark | Why |',
      '| --- | --- | --- | --- |',
      ...skipped.map(({ name, light, dark, reason }) =>
        `| \`${name}\` | ${cell(light)} | ${dark === light ? 'same' : cell(dark)} | ${reason} |`),
    ].join('\n'),
  ].join('\n\n') + '\n'
}

/** Returns the generated native token files as `[file name, content]` pairs. */
export function renderNativeFiles(modes) {
  const { groups, skipped } = buildNativeTokens(modes)
  const exportedCount = Object.values(groups).reduce((sum, list) => sum + list.length, 0)
  return [
    ['UmstackTokens.swift', renderSwiftTokens(modes)],
    ['UmstackTokens.kt', renderKotlinTokens(modes)],
    ['not-exported.md', renderSkipped(skipped, exportedCount)],
  ]
}
