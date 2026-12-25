import { containerBreakpoints, type ContainerBreakpoint } from './container-visibility.js'
import { inlineArrowStep } from './direction.js'
import { cssLength } from './layout.js'

export type SplitSide = 'start' | 'end'
export type SplitTabsMode = 'split' | 'tabs'

export interface SplitTabsOptions {
  /** Label for the first column / tab. */
  startLabel: string
  /** Label for the second column / tab. */
  endLabel: string
  /** Accessible label for the tablist and split container. Defaults to "Panels". */
  label?: string
  /** Breakpoint preset or pixel width below which columns become tabs. Defaults to "md" (640px). */
  breakpoint?: ContainerBreakpoint | number
  /** Two-column CSS grid template ratio. Defaults to "1fr 1fr". */
  ratio?: string
  /** Gap between columns in pixels or any CSS length. Defaults to 1rem. */
  gap?: number | string
  /** Controlled active tab when stacked. */
  activeSide?: SplitSide
  /** Initial active tab when uncontrolled. Defaults to "start". */
  defaultActiveSide?: SplitSide
  /** Called when the user switches tabs. */
  onActiveSideChange?: (side: SplitSide) => void
  /** Called when container width crosses between split and tabs modes. */
  onModeChange?: (mode: SplitTabsMode) => void
}

export function resolveSplitBreakpoint(breakpoint?: ContainerBreakpoint | number): number {
  if (typeof breakpoint === 'number' && Number.isFinite(breakpoint)) {
    return Math.max(0, breakpoint)
  }
  if (typeof breakpoint === 'string' && breakpoint in containerBreakpoints) {
    return containerBreakpoints[breakpoint]
  }
  return containerBreakpoints.md
}

export function isPresetSplitBreakpoint(breakpoint?: ContainerBreakpoint | number): breakpoint is ContainerBreakpoint {
  return typeof breakpoint === 'string' && breakpoint in containerBreakpoints
}

export function splitTabsMode(width: number, breakpoint?: ContainerBreakpoint | number): SplitTabsMode {
  const safeWidth = Number.isFinite(width) ? Math.max(0, width) : 0
  return safeWidth < resolveSplitBreakpoint(breakpoint) ? 'tabs' : 'split'
}

export function splitTabsNextSide(current: SplitSide, key: string, direction: Element | boolean): SplitSide | undefined {
  if (key === 'Home') return 'start'
  if (key === 'End') return 'end'
  const step = typeof direction === 'boolean'
    ? (key === 'ArrowLeft' || key === 'ArrowRight' ? ((key === 'ArrowLeft') === direction ? 1 : -1) : undefined)
    : inlineArrowStep(key, direction)
  if (step === undefined) return undefined
  return current === 'start' ? 'end' : 'start'
}

export function splitTabsStyle({ ratio, gap }: { ratio?: string; gap?: number | string }): Record<
  '--split-ratio' | '--split-gap',
  string | undefined
> {
  return {
    '--split-ratio': ratio && ratio.trim() !== '' ? ratio : undefined,
    '--split-gap': cssLength(gap),
  }
}

export function observeSplitTabsMode(
  element: HTMLElement,
  getBreakpoint: () => ContainerBreakpoint | number | undefined,
  onChange: (mode: SplitTabsMode) => void,
): () => void {
  let lastMode: SplitTabsMode | undefined
  const evaluate = (measuredWidth?: number) => {
    const width = measuredWidth ?? element.getBoundingClientRect().width
    if (width <= 0) return
    const mode = splitTabsMode(width, getBreakpoint())
    if (mode !== lastMode) {
      lastMode = mode
      onChange(mode)
    }
  }
  let observer: ResizeObserver | undefined
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(entries => {
      const entry = entries[0]
      const width = entry?.contentBoxSize?.[0]?.inlineSize
        ?? entry?.contentRect?.width
        ?? element.getBoundingClientRect().width
      evaluate(width)
    })
    observer.observe(element)
  }
  evaluate()
  return () => observer?.disconnect()
}
