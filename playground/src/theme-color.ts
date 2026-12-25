/** Opaque sRGB colour, 0–255 per channel. */
export interface Rgb {
  readonly r: number
  readonly g: number
  readonly b: number
}

const white: Rgb = { r: 255, g: 255, b: 255 }
const black: Rgb = { r: 0, g: 0, b: 0 }

function fromHsl(hue: number, saturation: number, lightness: number): Rgb {
  const amount = saturation * Math.min(lightness, 1 - lightness)
  const channel = (offset: number) => {
    const k = (offset + hue / 30) % 12
    return 255 * (lightness - amount * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
  }
  return { r: channel(0), g: channel(8), b: channel(4) }
}

/** Parse the opaque notations core and this page use. Anything else, including translucent colours, is null. */
export function parseColor(value: string): Rgb | null {
  const hex = normalizeHex(value)
  if (hex && value.startsWith('#')) {
    const number = Number.parseInt(hex.slice(1), 16)
    return { r: number >> 16, g: (number >> 8) & 255, b: number & 255 }
  }
  const hsl = /^hsl\(\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%\s*\)$/.exec(value)
  return hsl ? fromHsl(Number(hsl[1]) % 360, Number(hsl[2]) / 100, Number(hsl[3]) / 100) : null
}

/** Accept `#abc`, `abc`, `#aabbcc` or `aabbcc` and return `#aabbcc`, or null. */
export function normalizeHex(value: string): string | null {
  const digits = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(value.trim())?.[1]?.toLowerCase()
  if (!digits) return null
  return `#${digits.length === 3 ? digits.replace(/./g, '$&$&') : digits}`
}

export function toHex({ r, g, b }: Rgb): string {
  return `#${[r, g, b].map(channel => Math.round(channel).toString(16).padStart(2, '0')).join('')}`
}

function linear(channel: number): number {
  const value = channel / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function luminance({ r, g, b }: Rgb): number {
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

/** WCAG 2 contrast ratio, from 1 to 21. */
export function contrastRatio(first: Rgb, second: Rgb): number {
  const [low, high] = [luminance(first), luminance(second)].sort((a, b) => a - b) as [number, number]
  return (high + 0.05) / (low + 0.05)
}

function lightness({ r, g, b }: Rgb): number {
  return (Math.max(r, g, b) + Math.min(r, g, b)) / 510
}

/**
 * Build one shade of `base` that sits as far towards white or black as `defaultShade` sits from
 * `defaultBase`. Core's own shades are such mixes, so the default base reproduces the default shades.
 */
export function deriveShade(base: Rgb, defaultBase: Rgb, defaultShade: Rgb): Rgb {
  const from = lightness(defaultBase)
  const to = lightness(defaultShade)
  if (from === to) return base
  const [target, amount] = to > from ? [white, (to - from) / (1 - from)] : [black, (from - to) / from]
  const mix = (start: number, end: number) => start + (end - start) * amount
  return { r: mix(base.r, target.r), g: mix(base.g, target.g), b: mix(base.b, target.b) }
}
