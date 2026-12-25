/**
 * Converts `--um-*` CSS theme tokens into Swift (SwiftUI) and Kotlin (Jetpack Compose)
 * source files with full light/dark parity and a report of CSS-only tokens skipped.
 */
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
  let match
  if ((match = patterns.hex.exec(value))) {
    const digits = match[1].length === 3 ? match[1].replace(/./g, '$&$&') : match[1]
    return makeColor(digits.match(/../g).map(pair => parseInt(pair, 16) / 255))
  }
  if ((match = patterns.rgb.exec(value))) return makeColor(match.slice(1, 4).map(channel => Number(channel) / 255), match[4])
  if ((match = patterns.hsl.exec(value))) return makeColor(hslChannels(Number(match[1]), Number(match[2]) / 100, Number(match[3]) / 100), match[4])
  if ((match = patterns.length.exec(value))) {
    const px = round(Number(match[1]) * (match[2] === 'rem' ? rootFontSize : 1), 4)
    return { kind: 'dimension', value: px }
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

const fmtNum = value => (Number.isInteger(value) ? `${value}.0` : String(value))

function swiftColor(token) {
  const [r, g, b] = token.components
  return `Color(.sRGB, red: ${fmtNum(r)}, green: ${fmtNum(g)}, blue: ${fmtNum(b)}, opacity: ${fmtNum(token.alpha)})`
}

/** Render a SwiftUI design-tokens file from parsed CSS theme modes. */
export function renderSwiftTokens(modes) {
  const { groups } = buildNativeTokens(modes)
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
    '    public enum Colors {',
    ...groups.color.map(t =>
      `        public static let ${t.ident} = UmstackColorPair(light: ${swiftColor(t.light)}, dark: ${swiftColor(t.dark)})`),
    '    }',
    '',
    '    public enum Dimensions {',
    ...groups.dimension.map(t =>
      `        public static let ${t.ident}: CGFloat = ${fmtNum(t.light.value)}`),
    '    }',
    '',
    '    public enum Durations {',
    ...groups.duration.map(t =>
      `        public static let ${t.ident}: Double = ${fmtNum(t.light.seconds)}`),
    '    }',
    '',
    '    public enum Opacity {',
    ...groups.opacity.map(t =>
      t.light.value === t.dark.value
        ? `        public static let ${t.ident}: Double = ${fmtNum(t.light.value)}`
        : `        public static let ${t.ident}Light: Double = ${fmtNum(t.light.value)}\n        public static let ${t.ident}Dark: Double = ${fmtNum(t.dark.value)}`),
    '    }',
    '',
    '    public enum Numbers {',
    ...groups.number.map(t =>
      `        public static let ${t.ident}: Double = ${fmtNum(t.light.value)}`),
    '    }',
    '',
    '    public enum Easings {',
    ...groups.easing.map(t => {
      const [x1, y1, x2, y2] = t.light.points
      return `        public static let ${t.ident} = UmstackEasing(x1: ${fmtNum(x1)}, y1: ${fmtNum(y1)}, x2: ${fmtNum(x2)}, y2: ${fmtNum(y2)})`
    }),
    '    }',
    '}',
    '',
  ]
  return lines.join('\n')
}

/** Render a Jetpack Compose Kotlin design-tokens file from parsed CSS theme modes. */
export function renderKotlinTokens(modes) {
  const { groups } = buildNativeTokens(modes)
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
    'import androidx.compose.ui.unit.dp',
    '',
    '@Immutable',
    'data class UmstackColorScheme(',
    ...groups.color.map((t, index) => `    val ${t.ident}: Color${index === groups.color.length - 1 ? '' : ','}`),
    ')',
    '',
    'val UmstackLightColors = UmstackColorScheme(',
    ...groups.color.map((t, index) => `    ${t.ident} = Color(${t.light.argb}L)${index === groups.color.length - 1 ? '' : ','}`),
    ')',
    '',
    'val UmstackDarkColors = UmstackColorScheme(',
    ...groups.color.map((t, index) => `    ${t.ident} = Color(${t.dark.argb}L)${index === groups.color.length - 1 ? '' : ','}`),
    ')',
    '',
    'object UmstackDimensions {',
    ...groups.dimension.map(t => `    val ${t.ident}: Dp = ${fmtNum(t.light.value)}.dp`),
    '}',
    '',
    'object UmstackDurations {',
    ...groups.duration.map(t => `    const val ${t.ident}Ms: Int = ${Math.round(t.light.ms)}`),
    '}',
    '',
    'object UmstackOpacity {',
    ...groups.opacity.map(t =>
      t.light.value === t.dark.value
        ? `    const val ${t.ident}: Float = ${fmtNum(t.light.value)}f`
        : `    const val ${t.ident}Light: Float = ${fmtNum(t.light.value)}f\n    const val ${t.ident}Dark: Float = ${fmtNum(t.dark.value)}f`),
    '}',
    '',
    'object UmstackNumbers {',
    ...groups.number.map(t => `    const val ${t.ident}: Float = ${fmtNum(t.light.value)}f`),
    '}',
    '',
    'object UmstackEasings {',
    ...groups.easing.map(t => {
      const [x1, y1, x2, y2] = t.light.points
      return `    val ${t.ident} = CubicBezierEasing(${fmtNum(x1)}f, ${fmtNum(y1)}f, ${fmtNum(x2)}f, ${fmtNum(y2)}f)`
    }),
    '}',
    '',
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
