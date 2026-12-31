import { isPlainKey } from './content-controller.js'
import { inlineArrowStep, isRtl } from './direction.js'
import { labelTable } from './i18n/labels.js'
import { SlotController, writeAttributes } from './slot-controller.js'
import type { SlotOptions } from './slot-controller.js'

export type SplitterOrientation = 'horizontal' | 'vertical'

export interface SplitterLabels {
  /** Accessible name of the border between the panels. */
  handle: string
  /** Spoken size of the first panel. */
  value: (percent: number) => string
}

export interface SplitterOptions extends SlotOptions {
  /** `horizontal` puts the panels side by side, `vertical` one above the other. Defaults to `horizontal`. */
  orientation?: SplitterOrientation
  /** Controlled size of the first panel, in percent. */
  size?: number
  /** Initial size of the first panel, in percent. Defaults to 50. */
  defaultSize?: number
  /** Smallest size of the first panel, in percent. Defaults to 10. */
  minSize?: number
  /** Largest size of the first panel, in percent. Defaults to 90. */
  maxSize?: number
  /** Percent for one press of an arrow key. Defaults to 5. */
  step?: number
  /** Lets people close the first panel. Its size is then 0. */
  collapsible?: boolean
  disabled?: boolean
  /** Accessible name of the border. Say what it resizes, such as "Size of the file list". */
  label?: string
  labels?: Partial<SplitterLabels>
  /** Called for every change, also while the border is dragged. */
  onSizeChange?: (size: number) => void
  /** Called when a drag or a key press ends. Use it to save the size. */
  onSizeCommit?: (size: number) => void
}

const splitterLabels = /* @__PURE__ */ labelTable<SplitterLabels>(({ t }) => ({
  handle: t('splitter.handle', 'Panel size'),
  value: percent => t('splitter.value', '{percent}%', { percent }),
}))

const finite = (value: number | undefined, fallback: number) => value !== undefined && Number.isFinite(value) ? value : fallback
const percent = (value: number) => Math.max(0, Math.min(100, value))

export type SplitterLimits = Pick<SplitterOptions, 'minSize' | 'maxSize' | 'collapsible'>

/** Keeps a size between its limits. A collapsible panel closes when less than half of its smallest size is left. */
export function clampSplitterSize(value: number, { minSize, maxSize, collapsible }: SplitterLimits = {}): number {
  const min = percent(finite(minSize, 10))
  const max = Math.max(min, percent(finite(maxSize, 90)))
  const size = finite(value, 50)
  if (collapsible && (size <= 0 || size < min / 2)) return 0
  return Math.round(Math.max(min, Math.min(max, size)) * 100) / 100
}

/** Pixels a pointer may move in a press that is not a drag. */
const pressSlop = 3

interface SplitterDrag {
  pointerId: number
  start: number
  /** Size of the first panel when the drag began. */
  size: number
  moved: boolean
}

/** Two panels with a border that a pointer or the arrow keys move. */
export class SplitterController extends SlotController<SplitterOptions> {
  private own: number | undefined
  /** Size to go back to when a closed panel opens. */
  private opened: number | undefined
  private drag: SplitterDrag | undefined

  private get isVertical(): boolean { return this.options.orientation === 'vertical' }
  private get size(): number {
    const { options } = this
    return clampSplitterSize(options.size ?? this.own ?? options.defaultSize ?? 50, options)
  }

  protected rootAttributes() {
    return {
      style: { '--splitter-size': this.size },
      'data-orientation': this.isVertical ? 'vertical' : 'horizontal',
      'data-collapsed': this.size === 0,
      'data-disabled': Boolean(this.options.disabled),
      'data-dragging': Boolean(this.drag?.moved),
    }
  }

  protected updated() {
    const { options, size } = this
    const labels = splitterLabels(options.labels, options.i18n)
    const start = this.part('splitter-start')
    const handle = this.part('splitter-handle')
    if (!start || !handle) return
    if (size > 0) this.opened = size
    start.id ||= `${this.idPrefix}-start`
    // A closed panel has no width, but its links could still take focus.
    if (size === 0 && start.contains(document.activeElement)) handle.focus({ preventScroll: true })
    writeAttributes(start, { inert: size === 0 })
    writeAttributes(handle, {
      role: 'separator',
      tabindex: options.disabled ? undefined : 0,
      'aria-label': options.label ?? labels.handle,
      'aria-controls': start.id,
      // The line itself stands upright between panels that are side by side.
      'aria-orientation': this.isVertical ? 'horizontal' : 'vertical',
      'aria-valuemin': options.collapsible ? 0 : clampSplitterSize(0, options),
      'aria-valuemax': clampSplitterSize(100, options),
      'aria-valuenow': Math.round(size),
      'aria-valuetext': labels.value(Math.round(size)),
      'aria-disabled': options.disabled || undefined,
    })
  }

  protected listen(_root: HTMLElement, signal: AbortSignal) {
    const handle = this.part('splitter-handle')
    if (!handle) return
    handle.addEventListener('keydown', event => this.keydown(event, handle), { signal })
    handle.addEventListener('pointerdown', event => {
      if (event.button > 0 || this.drag || this.options.disabled) return
      // No text selection. The focus has to move by hand then.
      event.preventDefault()
      handle.focus({ preventScroll: true })
      handle.setPointerCapture?.(event.pointerId)
      this.drag = { pointerId: event.pointerId, start: this.position(event), size: this.size, moved: false }
    }, { signal })
    handle.addEventListener('pointermove', event => {
      const { drag } = this
      if (drag?.pointerId !== event.pointerId) return
      if (this.options.disabled) return this.endDrag()
      const distance = this.position(event) - drag.start
      if (!drag.moved && Math.abs(distance) <= pressSlop) return
      drag.moved = true
      const length = this.length(handle)
      if (length > 0) this.request(drag.size + distance / length * 100)
      this.render()
    }, { signal })
    handle.addEventListener('pointerup', event => {
      const { drag } = this
      if (drag?.pointerId !== event.pointerId) return
      this.endDrag()
      if (!drag.moved) this.press()
      this.commit(drag.size)
    }, { signal })
    for (const type of ['pointercancel', 'lostpointercapture'] as const) {
      handle.addEventListener(type, event => {
        const { drag } = this
        if (drag?.pointerId !== event.pointerId) return
        this.endDrag()
        this.commit(drag.size)
      }, { signal })
    }
    signal.addEventListener('abort', () => { this.drag = undefined }, { once: true })
  }

  /** Pixels from the start of the reading direction. */
  private position(event: PointerEvent): number {
    if (this.isVertical) return event.clientY
    return isRtl(this.root!) ? -event.clientX : event.clientX
  }
  /** Pixels that both panels share. */
  private length(handle: HTMLElement): number {
    const [outer, inner] = [this.root!.getBoundingClientRect(), handle.getBoundingClientRect()]
    return this.isVertical ? outer.height - inner.height : outer.width - inner.width
  }

  private endDrag() {
    this.drag = undefined
    this.render()
  }

  private request(target: number) {
    const { options, size } = this
    const next = clampSplitterSize(target, options)
    if (next === size) return
    if (options.size === undefined) this.own = next
    this.render()
    options.onSizeChange?.(next)
  }
  private commit(before: number) {
    if (this.size !== before) this.options.onSizeCommit?.(this.size)
  }

  private toggle() { this.request(this.size === 0 ? this.opened ?? this.options.defaultSize ?? 50 : 0) }

  /** The way without dragging: a press closes or opens the panel, or goes on to the next of three sizes. */
  private press() {
    const { options, size } = this
    if (options.collapsible) return this.toggle()
    const sizes = [clampSplitterSize(options.defaultSize ?? 50, options), clampSplitterSize(100, options), clampSplitterSize(0, options)]
    this.request(sizes[(sizes.indexOf(size) + 1) % sizes.length]!)
  }

  private keydown(event: KeyboardEvent, handle: HTMLElement) {
    if (event.target !== handle || event.shiftKey || !isPlainKey(event) || this.options.disabled) return
    const { options, size, isVertical } = this
    const step = options.step && options.step > 0 ? options.step : 5
    const arrow = isVertical ? { ArrowUp: -1, ArrowDown: 1 }[event.key] : inlineArrowStep(event.key, this.root!)
    const min = clampSplitterSize(options.minSize ?? 10, { ...options, collapsible: false })
    if (arrow) {
      // From a closed panel one step opens it, and from the smallest size one step closes it.
      const next = size + arrow * step
      if (options.collapsible && arrow > 0 && size === 0) this.request(Math.max(min, next))
      else if (options.collapsible && arrow < 0 && size <= min) this.request(0)
      else this.request(Math.max(min, next))
    } else if (event.key === 'Home') this.request(options.collapsible ? 0 : min)
    else if (event.key === 'End') this.request(100)
    else if (event.key === 'Enter' && options.collapsible) {
      if (!event.repeat) this.toggle()
    } else return
    event.preventDefault()
    this.commit(size)
  }
}
