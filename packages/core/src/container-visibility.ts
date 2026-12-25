import { contentWidth } from './child-size.js'

export type ContainerBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
export type ContainerVisibilityMode = 'show' | 'hide'

/** Standard container inline-size thresholds in CSS pixels. */
export const containerBreakpoints: Readonly<Record<ContainerBreakpoint, number>> = {
  xs: 320,
  sm: 480,
  md: 640,
  lg: 768,
  xl: 1024,
}

export interface ContainerWidthRange {
  minWidth?: number
  maxWidth?: number
}

export interface ContainerVisibilityOptions {
  /** Named minimum container width (inclusive). */
  above?: ContainerBreakpoint
  /** Named maximum container width (exclusive). */
  below?: ContainerBreakpoint
  /** Custom minimum container width in pixels (inclusive). Overrides `above`. */
  minWidth?: number
  /** Custom maximum container width in pixels (exclusive). Overrides `below`. */
  maxWidth?: number
  /** Whether matching containers show or hide content. Defaults to "show". */
  mode?: ContainerVisibilityMode
  /** Initial visibility used during SSR when custom pixel bounds are set. Defaults to true. */
  defaultVisible?: boolean
  /** Called with the first measured visibility, and again when it changes. */
  onVisibilityChange?: (visible: boolean, width: number) => void
}

function sanitizeThreshold(value: number | undefined): number | undefined {
  if (value === undefined || !Number.isFinite(value)) return undefined
  return Math.max(0, value)
}

export function resolveContainerRange(options: ContainerVisibilityOptions): ContainerWidthRange {
  const minWidth = sanitizeThreshold(options.minWidth)
    ?? (options.above ? containerBreakpoints[options.above] : undefined)
  const maxWidth = sanitizeThreshold(options.maxWidth)
    ?? (options.below ? containerBreakpoints[options.below] : undefined)
  return { minWidth, maxWidth }
}

export function usesCustomContainerRange(options: ContainerVisibilityOptions): boolean {
  return sanitizeThreshold(options.minWidth) !== undefined || sanitizeThreshold(options.maxWidth) !== undefined
}

/**
 * Pure container-width visibility rule shared across layout components.
 * `minWidth` / `above` is inclusive (`width >= min`), `maxWidth` / `below` is
 * exclusive (`width < max`) so adjacent ranges like `below="md"` and `above="md"`
 * never overlap or leave a 1px gap.
 */
export function matchesContainerWidth(width: number, options: ContainerVisibilityOptions): boolean {
  const safeWidth = Number.isFinite(width) ? Math.max(0, width) : 0
  const { minWidth, maxWidth } = resolveContainerRange(options)
  let inRange = true
  if (minWidth !== undefined && safeWidth < minWidth) inRange = false
  if (maxWidth !== undefined && safeWidth >= maxWidth) inRange = false
  return options.mode === 'hide' ? !inRange : inRange
}

export function observeContainerVisibility(
  element: HTMLElement,
  getOptions: () => ContainerVisibilityOptions,
  onChange: (visible: boolean, width: number) => void,
): () => void {
  let lastVisible: boolean | undefined
  const evaluate = (measuredWidth?: number) => {
    const width = measuredWidth ?? contentWidth(element)
    if (width <= 0) return
    const opts = getOptions()
    const visible = matchesContainerWidth(width, opts)
    if (visible !== lastVisible) {
      lastVisible = visible
      onChange(visible, width)
      opts.onVisibilityChange?.(visible, width)
    }
  }

  let observer: ResizeObserver | undefined
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(entries => {
      const entry = entries[0]
      const inlineSize = entry?.contentBoxSize?.[0]?.inlineSize
        ?? entry?.contentRect?.width
      evaluate(inlineSize)
    })
    observer.observe(element)
  }
  evaluate()

  return () => {
    observer?.disconnect()
  }
}
