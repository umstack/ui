export const densities = ['compact', 'default', 'comfortable'] as const
export type Density = (typeof densities)[number]

export interface DensityScale {
  readonly scale: number
  readonly spaceX: number
  readonly spaceY: number
  readonly controlScale: number
}

/** Multipliers applied by `density.css` for each density mode. */
export const densityScales: Readonly<Record<Density, DensityScale>> = {
  compact: { scale: 0.8, spaceX: 0.75, spaceY: 0.75, controlScale: 0.85 },
  default: { scale: 1, spaceX: 1, spaceY: 1, controlScale: 1 },
  comfortable: { scale: 1.15, spaceX: 1.25, spaceY: 1.25, controlScale: 1.125 },
}

export function isDensity(value: unknown): value is Density {
  return typeof value === 'string' && (densities as readonly string[]).includes(value)
}

/**
 * Apply a density mode to any container element (or `document.documentElement`).
 * Passing `'default'` removes `data-density` unless `explicitDefault` is true, so nested
 * containers inside a compact/comfortable parent can reset back to default sizing.
 */
export function applyDensity(
  target: HTMLElement | null | undefined,
  density: Density,
  options: { explicitDefault?: boolean } = {},
): boolean {
  if (!target || !isDensity(density)) return false
  // From here on the density is the caller's choice, not the default of a customer theme.
  target.removeAttribute('data-um-theme-density')
  if (density === 'default' && !options.explicitDefault) {
    target.removeAttribute('data-density')
  } else {
    target.setAttribute('data-density', density)
  }
  return true
}

/** Read the effective density from the nearest `[data-density]` ancestor, defaulting to `'default'`. */
export function readDensity(target: Element | null | undefined): Density {
  if (!target) return 'default'
  const scoped = target.closest('[data-density]')
  const raw = scoped?.getAttribute('data-density')
  return isDensity(raw) ? raw : 'default'
}
