import { parseColor, type RgbaColor } from './color.js'

export const colorVisionTypes = ['normal', 'protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'] as const
export type ColorVisionType = (typeof colorVisionTypes)[number]

export type DichromacyType = Exclude<ColorVisionType, 'normal'>

/**
 * Machado (2009) severity-1.0 linear-sRGB simulation matrices for dichromacy,
 * plus Rec. 709 luminance weights for achromatopsia.
 */
const simulationMatrices: Readonly<Record<DichromacyType, readonly [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]]>> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  achromatopsia: [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
}

function srgbToLinear(channel255: number): number {
  const c = Math.max(0, Math.min(1, channel255 / 255))
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function linearToSrgb(linear: number): number {
  const c = Math.max(0, Math.min(1, linear))
  const srgb = c <= 0.0031308 ? 12.92 * c : 1.055 * (c ** (1 / 2.4)) - 0.055
  return Math.round(Math.max(0, Math.min(255, srgb * 255)))
}

/** WCAG 2.1 relative luminance (0–1). */
export function relativeLuminance(color: RgbaColor): number {
  return 0.2126 * srgbToLinear(color.red) + 0.7152 * srgbToLinear(color.green) + 0.0722 * srgbToLinear(color.blue)
}

/** WCAG 2.1 contrast ratio between two opaque colors (1–21). */
export function colorContrastRatio(first: RgbaColor, second: RgbaColor): number {
  const l1 = relativeLuminance(first)
  const l2 = relativeLuminance(second)
  const high = Math.max(l1, l2)
  const low = Math.min(l1, l2)
  return (high + 0.05) / (low + 0.05)
}

/** Simulate how an sRGB color appears under a given color-vision deficiency. */
export function simulateColorVision(color: RgbaColor, vision: ColorVisionType): RgbaColor {
  if (vision === 'normal') return { ...color }
  const r = srgbToLinear(color.red)
  const g = srgbToLinear(color.green)
  const b = srgbToLinear(color.blue)
  const [rowR, rowG, rowB] = simulationMatrices[vision]
  return {
    red: linearToSrgb(rowR[0] * r + rowR[1] * g + rowR[2] * b),
    green: linearToSrgb(rowG[0] * r + rowG[1] * g + rowG[2] * b),
    blue: linearToSrgb(rowB[0] * r + rowB[1] * g + rowB[2] * b),
    alpha: color.alpha,
  }
}

/** Convert sRGB to OKLab [L, a, b] for perceptually uniform distance measurement. */
export function rgbToOklab(color: RgbaColor): readonly [number, number, number] {
  const r = srgbToLinear(color.red)
  const g = srgbToLinear(color.green)
  const b = srgbToLinear(color.blue)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

/** Euclidean OKLab perceptual distance between two colors (0 = identical, ~0.10+ = clearly distinct). */
export function perceptualDistance(first: RgbaColor, second: RgbaColor): number {
  const [l1, a1, b1] = rgbToOklab(first)
  const [l2, a2, b2] = rgbToOklab(second)
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2)
}

export interface PalettePairDistance {
  readonly firstIndex: number
  readonly secondIndex: number
  readonly distance: number
}

export interface VisionAuditResult {
  readonly vision: ColorVisionType
  readonly minDistance: number
  readonly closestPair: PalettePairDistance
  readonly confusingPairs: readonly PalettePairDistance[]
  readonly passes: boolean
}

export interface SurfaceContrastFailure {
  readonly colorIndex: number
  readonly surfaceIndex: number
  readonly ratio: number
}

export interface ChartPaletteAudit {
  readonly passes: boolean
  readonly minContrast: number
  readonly contrastFailures: readonly SurfaceContrastFailure[]
  readonly visions: Readonly<Record<'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia', VisionAuditResult>>
}

export interface ChartPaletteAuditOptions {
  /** Minimum WCAG non-text contrast against surfaces (default 3.0). */
  minContrast?: number
  /** Minimum OKLab perceptual distance between any two series under simulated CVD (default 0.09). */
  minDistance?: number
}

function toRgba(value: string | RgbaColor): RgbaColor {
  if (typeof value !== 'string') return value
  const parsed = parseColor(value)
  if (!parsed) throw new Error(`Invalid color in chart palette: ${value}`)
  return parsed
}

/**
 * Audit a categorical chart palette against surface contrast and simulated color-vision
 * deficiencies (normal, protanopia, deuteranopia, tritanopia).
 */
export function auditChartPalette(
  palette: readonly (string | RgbaColor)[],
  surfaces: readonly (string | RgbaColor)[],
  options: ChartPaletteAuditOptions = {},
): ChartPaletteAudit {
  const minContrastThreshold = options.minContrast ?? 3
  const minDistanceThreshold = options.minDistance ?? 0.09
  const colors = palette.map(toRgba)
  const bgSurfaces = surfaces.map(toRgba)

  let minContrast = Number.POSITIVE_INFINITY
  const contrastFailures: SurfaceContrastFailure[] = []
  for (let colorIndex = 0; colorIndex < colors.length; colorIndex++) {
    for (let surfaceIndex = 0; surfaceIndex < bgSurfaces.length; surfaceIndex++) {
      const ratio = colorContrastRatio(colors[colorIndex]!, bgSurfaces[surfaceIndex]!)
      if (ratio < minContrast) minContrast = ratio
      if (ratio < minContrastThreshold) {
        contrastFailures.push({ colorIndex, surfaceIndex, ratio })
      }
    }
  }
  if (!Number.isFinite(minContrast)) minContrast = 0

  const auditedVisions = ['normal', 'protanopia', 'deuteranopia', 'tritanopia'] as const
  const visions = {} as Record<(typeof auditedVisions)[number], VisionAuditResult>
  for (const vision of auditedVisions) {
    const simulated = colors.map(color => simulateColorVision(color, vision))
    let closestPair: PalettePairDistance = { firstIndex: 0, secondIndex: 0, distance: Number.POSITIVE_INFINITY }
    const confusingPairs: PalettePairDistance[] = []
    for (let i = 0; i < simulated.length; i++) {
      for (let j = i + 1; j < simulated.length; j++) {
        const distance = perceptualDistance(simulated[i]!, simulated[j]!)
        const pair: PalettePairDistance = { firstIndex: i, secondIndex: j, distance }
        if (distance < closestPair.distance) closestPair = pair
        if (distance < minDistanceThreshold) confusingPairs.push(pair)
      }
    }
    if (!Number.isFinite(closestPair.distance)) {
      closestPair = { firstIndex: 0, secondIndex: 0, distance: 0 }
    }
    visions[vision] = {
      vision,
      minDistance: closestPair.distance,
      closestPair,
      confusingPairs,
      passes: confusingPairs.length === 0,
    }
  }

  const passes = contrastFailures.length === 0 && auditedVisions.every(v => visions[v].passes)
  return { passes, minContrast, contrastFailures, visions }
}

/** Colour-blind-safe 8-slot chart palettes matching `--um-chart-cvd-1..8` in `theme.css`. */
export const cvdSafeChartPalettes = {
  light: [
    'hsl(227 99% 42%)',
    'hsl(32 100% 42%)',
    'hsl(180 84% 15%)',
    'hsl(52 100% 21%)',
    'hsl(318 42% 46%)',
    'hsl(209 79% 50%)',
    'hsl(256 75% 22%)',
    'hsl(0 50% 12%)',
  ],
  dark: [
    'hsl(212 97% 56%)',
    'hsl(39 80% 56%)',
    'hsl(168 78% 29%)',
    'hsl(48 95% 64%)',
    'hsl(325 76% 58%)',
    'hsl(195 98% 74%)',
    'hsl(236 70% 78%)',
    'hsl(114 54% 88%)',
  ],
} as const
