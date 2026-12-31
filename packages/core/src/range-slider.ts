import { mergeAriaIds } from './a11y.js'
import type { AccessibilityProps } from './a11y.js'
import { ContentController } from './content-controller.js'
import { isRtl } from './direction.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { decimalPlaces } from './number-input.js'
import { progressPercent } from './progress.js'
import type { SemanticColor, Size } from './types.js'
import { h } from './view.js'
import type { ViewContent } from './view.js'

/** The lower and the upper value. */
export type RangeSliderValue = readonly [start: number, end: number]

export interface RangeSliderLabels {
  /** Accessible name when there is no `label` or `aria-label`. */
  field: string
  /** Name of the handle for the lower value. */
  start: string
  /** Name of the handle for the upper value. */
  end: string
  /** Text of both values. */
  range: (start: string, end: string) => string
}

export interface RangeSliderOptions extends AccessibilityProps {
  value?: RangeSliderValue
  /** Defaults to the whole range. */
  defaultValue?: RangeSliderValue
  min?: number
  max?: number
  step?: number
  /** The handles never come closer than this. Defaults to 0. */
  minDistance?: number
  /** Name of the lower value in the form. */
  startName?: string
  /** Name of the upper value in the form. */
  endName?: string
  label?: string
  description?: string
  /** Shows both values next to the label. */
  showValue?: boolean
  /** How values are shown and spoken, such as `{ style: 'currency', currency: 'UAH' }`. */
  formatOptions?: Intl.NumberFormatOptions
  color?: SemanticColor
  size?: Size
  disabled?: boolean
  /** Language of the numbers. Defaults to the language of the localization provider. */
  locale?: string
  labels?: Partial<RangeSliderLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
  /** Called for every change, also while a handle is dragged. */
  onValueChange?: (value: [number, number]) => void
  /** Called when a drag or a key press ends. Use it to load results. */
  onValueCommit?: (value: [number, number]) => void
}

const rangeSliderLabels = /* @__PURE__ */ labelTable<RangeSliderLabels>(({ t }) => ({
  field: t('rangeSlider.field', 'Range'),
  start: t('rangeSlider.start', 'From'),
  end: t('rangeSlider.end', 'To'),
  range: (start, end) => t('rangeSlider.range', '{start} – {end}', { start, end }),
}))

export type RangeSliderScale = Pick<RangeSliderOptions, 'min' | 'max' | 'step' | 'minDistance'>
type Handle = 0 | 1

function scaleOf({ min = 0, max = 100, step = 1, minDistance = 0 }: RangeSliderScale) {
  const size = step > 0 ? step : 1
  const top = Math.max(min, max)
  // A distance between two steps would stop the handles at different places.
  const distance = Math.min(Math.max(0, Math.ceil(Number((minDistance / size).toFixed(6))) * size), top - min)
  return { min, max: top, step: size, distance }
}

/** Moves a value to the nearest step inside the limits, the same way as a native range input. */
function snap(value: number, { min, max, step }: ReturnType<typeof scaleOf>): number {
  const digits = Math.max(decimalPlaces(step), decimalPlaces(min))
  const last = Math.floor(Number(((max - min) / step).toFixed(6)))
  const index = Math.max(0, Math.min(last, Math.round((value - min) / step)))
  return Number((min + index * step).toFixed(digits))
}

/** Both values on the steps, in order, and not closer than `minDistance`. */
export function clampRange(value: RangeSliderValue, options: RangeSliderScale = {}): [number, number] {
  const scale = scaleOf(options)
  const finite = value.map((item, index) => Number.isFinite(item) ? item : index === 0 ? scale.min : scale.max)
  const start = snap(Math.min(finite[0]!, finite[1]!), scale)
  const end = snap(Math.max(finite[0]!, finite[1]!), scale)
  if (end - start >= scale.distance) return [start, end]
  const wanted = snap(start + scale.distance, scale)
  return wanted - start >= scale.distance ? [start, wanted] : [snap(end - scale.distance, scale), end]
}

/** Moves one handle. The other one stays, and stops it. */
export function moveRangeHandle(value: RangeSliderValue, handle: Handle, target: number, options: RangeSliderScale = {}): [number, number] {
  const scale = scaleOf(options)
  const limit = handle === 0 ? Math.min(target, value[1] - scale.distance) : Math.max(target, value[0] + scale.distance)
  const next = snap(limit, scale)
  return handle === 0 ? [next, value[1]] : [value[0], next]
}

/** Pixels a finger moves before the direction is clear: along the slider or a page scroll. */
const touchSlop = 6

interface RangeDrag {
  pointerId: number
  x: number
  y: number
  /** Missing while the handles are at one place and the direction is not known yet. */
  handle: Handle | undefined
  before: RangeSliderValue
  /** False while a touch may still turn out to be a page scroll. */
  started: boolean
}

/** Two native range inputs on one line, for a lower and an upper value. */
export class RangeSliderController extends ContentController<RangeSliderOptions> {
  private own: RangeSliderValue | undefined
  private drag: RangeDrag | undefined

  private get labels() { return rangeSliderLabels(this.options.labels, this.options.i18n) }
  private get values(): [number, number] {
    const { options } = this
    return clampRange(options.value ?? this.own ?? this.firstValue, options)
  }
  private get firstValue(): RangeSliderValue {
    const { defaultValue, min = 0, max = 100 } = this.options
    return defaultValue ?? [min, max]
  }
  private get inputs() { return [...this.root!.querySelectorAll<HTMLInputElement>('.range-slider-input')] }
  private get track() { return this.find<HTMLElement>('range-slider-track') }

  /** Both values now. */
  get value(): [number, number] { return this.values }

  /** Replaces both values from code. Has no effect while the owner sets `value`. */
  setValue(value: RangeSliderValue): void {
    this.own = value
    this.render()
  }

  protected override adopt() {
    // Someone may have moved a handle of the server page before this script ran.
    const { inputs } = this
    if (inputs.length !== 2 || inputs.every(input => input.value === input.defaultValue)) return
    this.own = [inputs[0]!.valueAsNumber, inputs[1]!.valueAsNumber]
  }

  protected listen(root: HTMLElement, signal: AbortSignal) {
    const handleOf = (event: Event): Handle | undefined => {
      const index = this.inputs.indexOf(event.target as HTMLInputElement)
      return index < 0 ? undefined : index as Handle
    }
    root.addEventListener('input', event => {
      const handle = handleOf(event)
      if (handle !== undefined) this.request(handle, (event.target as HTMLInputElement).valueAsNumber)
    }, { signal })
    // A native range sends it when a key press ends. Drags do not reach the inputs.
    root.addEventListener('change', event => { if (handleOf(event) !== undefined) this.options.onValueCommit?.(this.values) }, { signal })
    root.addEventListener('pointerdown', event => this.press(event), { signal })
    // The default action would take the focus away from the handle and start a text selection.
    root.addEventListener('mousedown', event => { if (event.target instanceof Node && this.track?.contains(event.target)) event.preventDefault() }, { signal })
    root.addEventListener('pointermove', event => {
      const { drag } = this
      if (drag?.pointerId !== event.pointerId) return
      if (!drag.started) {
        const [along, across] = [Math.abs(event.clientX - drag.x), Math.abs(event.clientY - drag.y)]
        if (along < touchSlop || along < across) return
      }
      this.moveTo(event)
    }, { signal })
    root.addEventListener('pointerup', event => {
      const { drag } = this
      if (drag?.pointerId !== event.pointerId) return
      // A tap: the finger was lifted before it moved.
      if (!drag.started && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < touchSlop) this.moveTo(event)
      this.endDrag()
    }, { signal })
    for (const type of ['pointercancel', 'lostpointercapture'] as const) {
      root.addEventListener(type, event => { if (this.drag?.pointerId === event.pointerId) this.endDrag() }, { signal })
    }
    connectFieldLifecycle(root, signal, {
      leave() {},
      invalid() {},
      noValidateChange() {},
      reset: () => {
        this.own = undefined
        // The browser has put other values into the inputs. Drawing writes them again.
        this.render()
      },
    })
    signal.addEventListener('abort', () => { this.drag = undefined }, { once: true })
  }

  private press(event: PointerEvent) {
    const { track, options } = this
    if (this.drag || event.button > 0 || options.disabled || !(event.target instanceof Node) || !track?.contains(event.target)) return
    this.drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, handle: undefined, before: this.values, started: false }
    if (event.pointerType !== 'touch') this.moveTo(event)
  }

  private moveTo(event: PointerEvent) {
    const { drag, track, options } = this
    if (!drag || !track) return
    if (options.disabled) return this.endDrag()
    const { left, width } = track.getBoundingClientRect()
    if (width <= 0) return
    const { min = 0, max = 100 } = options
    const ratio = (event.clientX - left) / width
    const target = min + (isRtl(track) ? 1 - ratio : ratio) * (max - min)
    if (!drag.started) {
      drag.started = true
      track.setPointerCapture?.(event.pointerId)
    }
    if (drag.handle === undefined) {
      const [start, end] = this.values
      const [toStart, toEnd] = [Math.abs(target - start), Math.abs(target - end)]
      // Both handles are at one place. The first movement shows which one is meant.
      if (toStart === toEnd && start === end && target === start) return
      drag.handle = toStart < toEnd || (toStart === toEnd && target < end) ? 0 : 1
      this.inputs[drag.handle]?.focus({ preventScroll: true })
    }
    this.request(drag.handle, target)
  }

  private endDrag() {
    const { drag } = this
    this.drag = undefined
    const { values } = this
    if (drag && drag.before.some((value, index) => value !== values[index])) this.options.onValueCommit?.(values)
  }

  private request(handle: Handle, target: number) {
    const { options, values } = this
    const next = moveRangeHandle(values, handle, target, options)
    const isChanged = next.some((value, index) => value !== values[index])
    if (isChanged && options.value === undefined) this.own = next
    // Also without a change: a handle that was refused goes back.
    this.render()
    if (isChanged) options.onValueChange?.(next)
  }

  protected override rootAttributes() {
    const { color = 'primary', size = 'md', disabled } = this.options
    return { 'data-color': color, 'data-size': size, 'data-disabled': disabled ? 'true' : undefined }
  }

  protected content(): ViewContent {
    const { options, labels, values, idPrefix } = this
    const { label, description, disabled, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby } = options
    const { min, max, step } = scaleOf(options)
    const format = new Intl.NumberFormat(options.locale ?? options.i18n?.locale ?? 'en', options.formatOptions)
    const texts = values.map(value => format.format(value))
    const descriptionId = description ? idPrefix && `${idPrefix}-description` : undefined
    const percent = values.map(value => progressPercent(value, min, max))
    const input = (index: Handle, name: string | undefined, handleLabel: string) => h('input', {
      key: `handle-${index}`,
      type: 'range',
      class: 'range-slider-input',
      name,
      // Before the value: a range rounds its value to the limits and the step it has at that moment.
      min, max, step,
      value: values[index],
      disabled: Boolean(disabled),
      'aria-label': handleLabel,
      'aria-valuetext': texts[index],
      'aria-describedby': mergeAriaIds(options['aria-describedby'], descriptionId),
    })
    return [
      (label || options.showValue) && h('div', { class: 'slider-label-wrapper' },
        label && h('span', { class: 'slider-label', 'aria-hidden': 'true' }, label),
        // Each handle says its own value.
        options.showValue && h('span', { class: 'slider-value', 'aria-hidden': 'true' }, labels.range(texts[0]!, texts[1]!))),
      h('div', {
        class: 'range-slider-group',
        role: 'group',
        ...(ariaLabelledby && !ariaLabel ? { 'aria-labelledby': ariaLabelledby } : { 'aria-label': ariaLabel ?? label ?? labels.field }),
      },
      h('div', { class: 'range-slider-track', style: { '--range-start': `${percent[0]}%`, '--range-end': `${percent[1]}%` } },
        h('span', { class: 'range-slider-fill', 'aria-hidden': 'true' }),
        input(0, options.startName, labels.start),
        input(1, options.endName, labels.end))),
      description && h('p', { id: descriptionId, class: 'range-slider-description' }, description),
    ]
  }
}
