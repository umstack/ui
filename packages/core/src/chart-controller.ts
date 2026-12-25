import type { ChartView } from './chart.js'
import { observeElementSize } from './element-size.js'
import { observeInteractOutside } from './interact-outside.js'

export interface ChartState {
  /** Point the range input stands on. */
  index: number
  /** Whether that point's values and highlight are visible. */
  active: boolean
  /** Measured plot width; undefined on the server and before the first measurement. */
  width?: number
}

/** State of the first render, on the server and in the browser. */
export const initialChartState: ChartState = { index: 0, active: false }

// rtl: the plot is always left to right, so arrows move the way they point.
const explorationKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])

/**
 * Pointer, keyboard, and size handling for a rendered `.chart`.
 * The adapter owns the state and renders it; listeners are delegated, so rendered nodes may change.
 */
export class ChartController {
  private readonly events = new AbortController()
  private readonly plot: HTMLElement
  private state = initialChartState
  private stopSize: (() => void) | undefined
  private stopActive: (() => void) | undefined

  constructor(
    root: Element,
    private readonly view: () => ChartView,
    private readonly onStateChange: (state: ChartState) => void,
  ) {
    const plot = root.querySelector<HTMLElement>('.chart-plot')
    if (!plot) throw new Error('A chart needs a .chart-plot element')
    this.plot = plot
    const listen = <K extends keyof HTMLElementEventMap>(type: K, listener: (event: HTMLElementEventMap[K]) => void) =>
      plot.addEventListener(type, listener, { signal: this.events.signal })

    listen('input', event => {
      // Exploring a chart is not a form edit.
      event.stopPropagation()
      this.set({ index: Number(this.cursor()?.value ?? 0), active: true })
    })
    listen('change', event => event.stopPropagation())
    listen('focusin', () => this.set({ active: true }))
    listen('focusout', () => this.set({ active: false }))
    listen('keydown', event => {
      const next = event.altKey || event.metaKey
        ? undefined
        : view().move?.(Math.min(this.state.index, view().lastIndex), event.key, event.ctrlKey)
      if (next !== undefined) {
        event.preventDefault()
        this.set({ index: next, active: true })
        return
      }
      // At either end the value does not change, so a dismissed readout would stay hidden.
      if (explorationKeys.has(event.key)) this.set({ active: true })
    })
    // A press moves the focus to the page, which would hide the readout that it should show.
    listen('mousedown', event => { if (this.focused()) event.preventDefault() })
    listen('pointermove', event => this.explore(event))
    listen('pointerdown', event => this.explore(event))
    listen('pointerleave', event => {
      // A finger always leaves on release; a press elsewhere closes the readout instead.
      if (event.pointerType !== 'touch') this.release()
    })

    if (view().type !== 'donut') {
      this.resize(plot.clientWidth)
      this.stopSize = observeElementSize(plot, ({ width }) => this.resize(width))
    }
  }

  dispose() {
    this.events.abort()
    this.stopSize?.()
    this.stopActive?.()
    this.stopActive = undefined
  }

  private cursor() { return this.plot.querySelector<HTMLInputElement>('.chart-cursor') }

  private focused() {
    const cursor = this.cursor()
    return cursor !== null && cursor.ownerDocument.activeElement === cursor
  }

  private explore(event: PointerEvent) {
    // The pointer can rest on the readout, for example to read it with a magnifier.
    if (event.target instanceof Element && event.target.closest('.chart-tooltip')) return
    const image = this.plot.querySelector('.chart-image')
    if (!image) return
    const box = image.getBoundingClientRect()
    const { width, height, indexAt } = this.view()
    const scale = Math.min(box.width / width, box.height / height)
    if (!(scale > 0)) return
    const index = indexAt(
      (event.clientX - box.left - (box.width - width * scale) / 2) / scale,
      (event.clientY - box.top - (box.height - height * scale) / 2) / scale,
    )
    if (index === undefined) this.release()
    else if (index !== null) this.set({ index, active: true })
  }

  /** Stop following the pointer, but keep the readout for keyboard focus. */
  private release() {
    if (!this.focused()) this.set({ active: false })
  }

  private resize(measured: number) {
    const width = Math.round(measured)
    if (width > 0) this.set({ width })
  }

  private set(change: Partial<ChartState>) {
    const next = { ...this.state, ...change }
    if (next.index === this.state.index && next.active === this.state.active && next.width === this.state.width) return
    this.state = next
    if (next.active) this.watchDismissal()
    else {
      this.stopActive?.()
      this.stopActive = undefined
    }
    this.onStateChange(next)
  }

  /** While values are visible, Escape or a press elsewhere hides them, also when nothing has focus. */
  private watchDismissal() {
    if (this.stopActive) return
    const events = new AbortController()
    this.plot.ownerDocument.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented || this.view().count === 0) return
      // One press closes one layer: a dialog around the chart stays open.
      event.preventDefault()
      this.set({ active: false })
    }, { capture: true, signal: events.signal })
    const stopOutside = observeInteractOutside(() => [this.plot], () => this.release())
    this.stopActive = () => { events.abort(); stopOutside() }
  }
}
