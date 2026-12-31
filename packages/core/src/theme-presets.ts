import { formatGeneratedThemeCss, generateThemeFromBrand, type BrandHarmony, type GeneratedTheme } from './theme-generator.js'
import { themeScopeSelectors } from './theme-scope.js'

export const themePresetIds = ['ocean', 'forest', 'sunset', 'grape', 'rose', 'graphite', 'contrast'] as const
export type ThemePresetId = (typeof themePresetIds)[number]

export interface ThemePreset {
  readonly id: ThemePresetId
  readonly name: string
  readonly brand: string
  readonly harmony: BrandHarmony
  /** Lowest contrast of every text and of the focus ring. */
  readonly minContrast: number
  /** Corner sizes, without the `--um-` prefix. */
  readonly shared: Readonly<Record<'radius-small' | 'radius-medium' | 'radius-large', string>>
}

/** Can be given to `applyRuntimeTheme()` and `renderRuntimeThemeStyle()` as it is. */
export interface PresetTheme extends GeneratedTheme {
  readonly id: ThemePresetId
  readonly shared: ThemePreset['shared']
}

const corners = (small: number, medium: number, large: number): ThemePreset['shared'] =>
  ({ 'radius-small': `${small}px`, 'radius-medium': `${medium}px`, 'radius-large': `${large}px` })

const presets: Readonly<Record<ThemePresetId, Omit<ThemePreset, 'id'>>> = {
  ocean: { name: 'Ocean', brand: '#0369a1', harmony: 'analogous', minContrast: 4.5, shared: corners(8, 12, 14) },
  forest: { name: 'Forest', brand: '#15803d', harmony: 'triadic', minContrast: 4.5, shared: corners(6, 10, 14) },
  sunset: { name: 'Sunset', brand: '#c2410c', harmony: 'complementary', minContrast: 4.5, shared: corners(12, 16, 20) },
  grape: { name: 'Grape', brand: '#7e22ce', harmony: 'analogous', minContrast: 4.5, shared: corners(8, 14, 20) },
  rose: { name: 'Rose', brand: '#be185d', harmony: 'complementary', minContrast: 4.5, shared: corners(14, 18, 24) },
  graphite: { name: 'Graphite', brand: '#3f3f46', harmony: 'complementary', minContrast: 4.5, shared: corners(2, 4, 6) },
  contrast: { name: 'High contrast', brand: '#1d4ed8', harmony: 'triadic', minContrast: 7, shared: corners(4, 6, 8) },
}

export function themePreset(id: ThemePresetId): ThemePreset {
  if (!Object.hasOwn(presets, id)) throw new Error(`Unknown theme preset: ${id}`)
  return { id, ...presets[id] }
}

/** The colors of a ready theme in both schemes, with the report of its contrast check. */
export function createPresetTheme(id: ThemePresetId): PresetTheme {
  const { brand, harmony, minContrast, shared } = themePreset(id)
  return { id, shared, ...generateThemeFromBrand(brand, { harmony, minContrast }) }
}

/**
 * The CSS of a ready theme. Without a scope it is the content of `@umstack/core/css/themes/<id>`.
 * With one, such as `.checkout`, it changes that part of a page only.
 */
export function formatPresetThemeCss(id: ThemePresetId, options: { scopeSelector?: string } = {}): string {
  const theme = createPresetTheme(id)
  const scope = options.scopeSelector?.trim()
  const selector = scope
    ? themeScopeSelectors(scope.includes(',') ? `:is(${scope})` : scope).shared
    : ':root,\n[data-theme],\n.light,\n.dark'
  const sizes = Object.entries(theme.shared).map(([name, value]) => `  --um-${name}: ${value};`).join('\n')
  return `${selector} {\n${sizes}\n}\n\n${formatGeneratedThemeCss(theme, options)}`
}
