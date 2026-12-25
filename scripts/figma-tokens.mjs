/**
 * Converts `--um-*` values to the subset of the Design Tokens format (2025.10)
 * that Figma's own variable import documents:
 * https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables
 */
import { isPageSetting } from './theme-tokens.mjs'

const rootFontSize = 16
const number = '[+-]?(?:\\d+\\.?\\d*|\\.\\d+)'
const patterns = {
  reference: /^var\(\s*(--um-[\w-]+)\s*\)$/,
  hex: /^#([\da-f]{3}|[\da-f]{6})$/i,
  rgb: new RegExp(`^rgb\\((${number}) (${number}) (${number})(?: / (${number}))?\\)$`),
  hsl: new RegExp(`^hsl\\((${number}) (${number})% (${number})%(?: / (${number}))?\\)$`),
  length: new RegExp(`^(${number})(px|rem)$`),
  time: new RegExp(`^(${number})(ms|s)$`),
  number: new RegExp(`^${number}$`),
  easing: /^(?:cubic-bezier|steps|linear)\(|^(?:ease|ease-in|ease-out|ease-in-out|linear)$/,
  computed: /\b(?:calc|min|max|clamp|color-mix|light-dark)\(/,
}

const round = value => Number(value.toFixed(4))

function color(channels, alpha = '1') {
  const hex = channels.map(channel => Math.round(channel * 255).toString(16).padStart(2, '0')).join('')
  return {
    $type: 'color',
    $value: { colorSpace: 'srgb', components: channels.map(round), alpha: Number(alpha), hex: `#${hex}`.toUpperCase() },
  }
}

function hslChannels(hue, saturation, lightness) {
  const chroma = saturation * Math.min(lightness, 1 - lightness)
  return [0, 8, 4].map(offset => {
    const k = (offset + hue / 30) % 12
    return lightness - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1))
  })
}

const dimension = value => ({ $type: 'dimension', $value: { value: round(value), unit: 'px' } })

function convertLiteral(name, value) {
  if (isPageSetting(name)) return { skipped: 'A page setting for density or text size, not a design value.' }
  let match
  if ((match = patterns.hex.exec(value))) {
    const digits = match[1].length === 3 ? match[1].replace(/./g, '$&$&') : match[1]
    return color(digits.match(/../g).map(pair => parseInt(pair, 16) / 255))
  }
  if ((match = patterns.rgb.exec(value))) return color(match.slice(1, 4).map(channel => channel / 255), match[4])
  if ((match = patterns.hsl.exec(value))) return color(hslChannels(Number(match[1]), match[2] / 100, match[3] / 100), match[4])
  if ((match = patterns.length.exec(value))) return dimension(match[1] * (match[2] === 'rem' ? rootFontSize : 1))
  if ((match = patterns.time.exec(value))) {
    return { $type: 'duration', $value: { value: round(match[1] / (match[2] === 'ms' ? 1000 : 1)), unit: 's' } }
  }
  if (patterns.number.test(value)) {
    // Figma reads opacity variables as 0-100, not 0-1.
    if (name.startsWith('--um-opacity-')) return { $type: 'number', $value: round(value * 100) }
    // A bare 0 is how CSS writes a zero length, such as --um-radius-none.
    return Number(value) === 0 ? dimension(0) : { $type: 'number', $value: Number(value) }
  }
  return { skipped: skipReason(name, value) }
}

function skipReason(name, value) {
  if (name.startsWith('--um-shadow-')) return 'Figma variables cannot hold a shadow. Create an effect style.'
  if (name.startsWith('--um-animation-')) return 'A CSS animation has no Figma variable type.'
  if (patterns.easing.test(value)) return 'Figma file import does not accept easing. Create an easing variable by hand.'
  if (patterns.computed.test(value)) return 'The browser computes this value, so there is no fixed value to export.'
  return 'This exporter does not know how to convert the value.'
}

const tokenKey = name => name.slice('--um-'.length)

function convert(name, tokens, visited = []) {
  const value = tokens.get(name)
  if (value === undefined) return { skipped: `${name} has no value in this mode.` }
  const target = patterns.reference.exec(value)?.[1]
  if (!target) return convertLiteral(name, value)
  if (visited.includes(name)) return { skipped: 'The reference points back to itself.' }
  const resolved = convert(target, tokens, [...visited, name])
  if (resolved.skipped) return resolved
  return { $type: resolved.$type, $value: `{${resolved.$type}.${tokenKey(target)}}` }
}

/**
 * Figma imports a token only when every file has it with the same type, so a
 * token that fails in one mode is skipped, and reported, for both.
 */
export function buildFigmaTokens(modes) {
  const files = { light: {}, dark: {} }
  const skipped = []
  // Aliases to a skipped token must be skipped too, so settle each name's outcome first.
  const outcomes = new Map()
  for (const name of new Set([...modes.light.keys(), ...modes.dark.keys()])) {
    const light = convert(name, modes.light)
    const dark = convert(name, modes.dark)
    const reason = light.skipped ?? dark.skipped
      ?? (light.$type === dark.$type ? undefined : 'Light and dark use different value types.')
    outcomes.set(name, { light, dark, reason })
  }
  const reasonFor = name => {
    const { reason } = outcomes.get(name)
    if (reason) return reason
    for (const mode of [modes.light, modes.dark]) {
      const target = patterns.reference.exec(mode.get(name))?.[1]
      const targetReason = target && reasonFor(target)
      if (targetReason) return `It refers to ${target}, which is not exported.`
    }
  }
  for (const [name, { light, dark }] of outcomes) {
    const reason = reasonFor(name)
    if (reason) {
      skipped.push({ name, light: modes.light.get(name), dark: modes.dark.get(name), reason })
      continue
    }
    for (const [mode, token] of [['light', light], ['dark', dark]]) {
      files[mode][token.$type] ??= {}
      files[mode][token.$type][tokenKey(name)] = token
    }
  }
  return { ...files, skipped }
}

const cell = value => value === undefined ? 'not set' : `\`${value.replaceAll('|', '\\|')}\``

function renderSkipped(skipped, exportedCount) {
  return [
    '<!-- Generated by scripts/export-figma-tokens.mjs. Edit packages/core/src/css/ and run pnpm tokens:figma. -->',
    '# Theme values that are not in the Figma files',
    `The [import guide](README.md) explains how to bring the other ${exportedCount} values into Figma.`,
    [
      '| CSS property | Light | Dark | Why |',
      '| --- | --- | --- | --- |',
      ...skipped.map(({ name, light, dark, reason }) =>
        `| \`${name}\` | ${cell(light)} | ${dark === light ? 'same' : cell(dark)} | ${reason} |`),
    ].join('\n'),
  ].join('\n\n') + '\n'
}

/** Returns the generated files as `[file name, content]` pairs. */
export function renderFigmaFiles(modes) {
  const { light, dark, skipped } = buildFigmaTokens(modes)
  const exportedCount = Object.values(light).reduce((count, group) => count + Object.keys(group).length, 0)
  const json = tokens => `${JSON.stringify(tokens, null, 2)}\n`
  return [
    ['light.tokens.json', json(light)],
    ['dark.tokens.json', json(dark)],
    ['not-exported.md', renderSkipped(skipped, exportedCount)],
  ]
}
