import { defaultI18nContext } from './i18n/context.js'
import type { I18nContextValue } from './i18n/context.js'
import { isRtl } from './direction.js'
import { adopt, createIcon, setAttribute, setText } from './media-dom.js'
import { safeMediaUrl } from './media-time.js'

export type ImageCompareOrientation = 'horizontal' | 'vertical'

export interface ImageCompareLabels {
  /** Default accessible name of the comparison region. */
  label: string
  /** Default visible and spoken label for the first image. */
  before: string
  /** Default visible and spoken label for the second image. */
  after: string
  /** Accessible name of the range slider. */
  slider: (before: string, after: string) => string
  /** Spoken value text for screen readers. */
  valueText: (percent: number, before: string, after: string) => string
}

export interface ImageCompareOptions {
  beforeSrc: string
  beforeAlt: string
  afterSrc: string
  afterAlt: string
  /** Visible badge label for the before image. Pass empty string to hide. */
  beforeLabel?: string
  /** Visible badge label for the after image. Pass empty string to hide. */
  afterLabel?: string
  /** Accessible name of the comparison region. */
  label?: string
  /** Controlled split position from 0 to 100. */
  position?: number
  /** Initial split position when uncontrolled (default 50). */
  defaultPosition?: number
  /** Step increment for keyboard and range input (default 1). */
  step?: number
  /** Split direction: horizontal (default) or vertical. */
  orientation?: ImageCompareOrientation
  disabled?: boolean
  readOnly?: boolean
  /** Optional form field name for native form submission and reset. */
  name?: string
  onPositionChange?: (position: number) => void
  labels?: Partial<ImageCompareLabels>
  /** Language context. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

export function imageCompareLabels(labels?: Partial<ImageCompareLabels>, i18n: I18nContextValue = defaultI18nContext()): ImageCompareLabels {
  const { t } = i18n
  return {
    label: t('imageCompare.label', 'Image comparison'),
    before: t('imageCompare.before', 'Before'),
    after: t('imageCompare.after', 'After'),
    slider: (before, after) => t('imageCompare.slider', 'Comparison position between {before} and {after}', { before, after }),
    valueText: (percent, before, after) => t('imageCompare.valueText', '{beforePercent}% {before}, {afterPercent}% {after}',
      { before, after, beforePercent: Math.round(percent), afterPercent: Math.round(100 - percent) }),
    ...labels,
  }
}

/** Clamps a comparison position to [0, 100] and snaps to `step` when finite and positive. */
export function clampComparePosition(value: number, step = 1): number {
  if (!Number.isFinite(value)) return 50
  const clamped = Math.max(0, Math.min(100, value))
  if (!Number.isFinite(step) || step <= 0) return clamped
  const snapped = Math.round(clamped / step) * step
  return Math.max(0, Math.min(100, Number(snapped.toFixed(4))))
}

/** Converts pointer coordinates within a bounding rectangle into a [0, 100] comparison percentage. */
export function comparePointerPosition(
  clientX: number,
  clientY: number,
  rect: Pick<DOMRectReadOnly, 'left' | 'top' | 'width' | 'height'>,
  orientation: ImageCompareOrientation,
  rtl: boolean,
  step = 1,
): number {
  if (orientation === 'vertical') {
    if (rect.height <= 0) return 50
    const ratio = (clientY - rect.top) / rect.height
    return clampComparePosition(ratio * 100, step)
  }
  if (rect.width <= 0) return 50
  const raw = (clientX - rect.left) / rect.width
  const ratio = rtl ? 1 - raw : raw
  return clampComparePosition(ratio * 100, step)
}

const HANDLE_ICON = 'M9 18l-6-6 6-6M15 6l6 6-6 6'

/** Pixels a finger moves before the direction is clear: along the slider or a page scroll. */
const touchSlop = 6

export interface ImageCompareSide {
  src: string | undefined
  alt: string
  /** Badge text. Empty when the badge is hidden. */
  badge: string
}

export interface ImageCompareView {
  label: string
  orientation: ImageCompareOrientation
  position: number
  step: number
  before: ImageCompareSide
  after: ImageCompareSide
  sliderLabel: string
  valueText: string
}

/** What a comparison shows at `position`, without a DOM, so that adapters can render it on the server. */
export function imageCompareView(
  options: ImageCompareOptions,
  position: number = options.position ?? options.defaultPosition ?? 50,
): ImageCompareView {
  const labels = imageCompareLabels(options.labels, options.i18n)
  const step = options.step && options.step > 0 ? options.step : 1
  const current = clampComparePosition(position, step)
  const beforeBadge = options.beforeLabel ?? labels.before
  const afterBadge = options.afterLabel ?? labels.after
  const beforeName = beforeBadge || labels.before
  const afterName = afterBadge || labels.after
  return {
    label: options.label ?? labels.label,
    orientation: options.orientation === 'vertical' ? 'vertical' : 'horizontal',
    position: current,
    step,
    before: { src: safeMediaUrl(options.beforeSrc), alt: options.beforeAlt ?? '', badge: beforeBadge },
    after: { src: safeMediaUrl(options.afterSrc), alt: options.afterAlt ?? '', badge: afterBadge },
    sliderLabel: labels.slider(beforeName, afterName),
    valueText: labels.valueText(current, beforeName, afterName),
  }
}

interface CompareDrag {
  pointerId: number
  x: number
  y: number
  /** False while a touch may still turn out to be a page scroll. */
  started: boolean
}

/** Manages native range input, pointer dragging, RTL direction, and visual clipping for ImageCompare. */
export class ImageCompareController {
  private abort: AbortController | undefined
  /** False when the adapter names the root, where the application may replace the name. */
  private namesRoot = false
  private internalPosition: number | undefined
  private initialPosition = 50
  private drag: CompareDrag | undefined
  private resetTask: ReturnType<typeof setTimeout> | undefined
  private stage!: HTMLDivElement
  private beforeImage!: HTMLImageElement
  private afterImage!: HTMLImageElement
  private beforeBadge!: HTMLSpanElement
  private afterBadge!: HTMLSpanElement
  private range!: HTMLInputElement

  constructor(
    private readonly root: HTMLElement,
    private readonly readOptions: () => ImageCompareOptions,
  ) {}

  connect() {
    if (this.abort) return
    this.abort = new AbortController()
    if (this.internalPosition === undefined) this.build()
    this.listen(this.abort.signal)
    this.sync()
  }

  disconnect() {
    this.abort?.abort()
    this.abort = undefined
    clearTimeout(this.resetTask)
    this.endDrag()
  }

  sync() {
    if (!this.abort) return
    const options = this.readOptions()
    const view = this.view(options)
    if (this.namesRoot) setAttribute(this.root, 'aria-label', view.label)
    setAttribute(this.root, 'data-orientation', view.orientation)
    setAttribute(this.root, 'data-disabled', options.disabled ? 'true' : undefined)
    setAttribute(this.root, 'data-readonly', options.readOnly ? 'true' : undefined)
    for (const [image, badge, side] of [
      [this.beforeImage, this.beforeBadge, view.before],
      [this.afterImage, this.afterBadge, view.after],
    ] as const) {
      setAttribute(image, 'src', side.src)
      setAttribute(image, 'alt', side.alt)
      setText(badge, side.badge)
      badge.hidden = !side.badge
    }
    setAttribute(this.range, 'step', view.step)
    this.range.disabled = Boolean(options.disabled)
    setAttribute(this.range, 'name', options.name || undefined)
    setAttribute(this.range, 'aria-readonly', options.readOnly ? 'true' : undefined)
    setAttribute(this.range, 'aria-orientation', view.orientation)
    setAttribute(this.range, 'aria-label', view.sliderLabel)
    this.renderPosition(view)
  }

  private build() {
    const initial = this.readOptions()
    this.initialPosition = this.internalPosition = imageCompareView(initial, initial.defaultPosition ?? 50).position
    const { root } = this
    this.namesRoot = !root.hasAttribute('aria-label')
    this.stage = adopt(root, 'div', 'image-compare-stage')
    this.afterImage = adopt(this.stage, 'img', 'image-compare-after')
    this.beforeImage = adopt(adopt(this.stage, 'div', 'image-compare-before-layer'), 'img', 'image-compare-before')
    this.beforeBadge = adopt(this.stage, 'span', 'image-compare-badge-before')
    this.afterBadge = adopt(this.stage, 'span', 'image-compare-badge-after')
    for (const badge of [this.beforeBadge, this.afterBadge]) {
      badge.classList.add('image-compare-badge')
      badge.setAttribute('aria-hidden', 'true')
    }
    const divider = adopt(this.stage, 'div', 'image-compare-divider')
    divider.setAttribute('aria-hidden', 'true')
    adopt(divider, 'span', 'image-compare-handle').append(createIcon(HANDLE_ICON))

    const rendered = this.stage.querySelector<HTMLInputElement>('input.image-compare-range')
    this.range = rendered ?? adopt(this.stage, 'input', 'image-compare-range')
    this.range.type = 'range'
    this.range.min = '0'
    this.range.max = '100'
    // Before the value: a range rounds its value to the step it has at that moment.
    this.range.step = String(imageCompareView(initial).step)
    // Someone may have moved the server-rendered slider before this script ran.
    if (rendered && Number.isFinite(rendered.valueAsNumber)) this.internalPosition = rendered.valueAsNumber
    this.range.defaultValue = String(this.initialPosition)
  }

  private listen(signal: AbortSignal) {
    const { range, stage } = this
    range.addEventListener('input', () => {
      const options = this.readOptions()
      if (options.disabled || options.readOnly) this.renderPosition(this.view(options))
      else this.request(range.valueAsNumber, options)
    }, { signal })
    range.addEventListener('keydown', event => this.handleKey(event), { signal })

    // On the root node, because the slider may move into another form later.
    range.getRootNode().addEventListener('reset', event => {
      if (event.target !== range.form) return
      clearTimeout(this.resetTask)
      // Wait for later listeners, which may cancel, and for the browser's own reset.
      this.resetTask = setTimeout(() => {
        if (event.defaultPrevented) return
        const options = this.readOptions()
        this.request(options.defaultPosition ?? this.initialPosition, options)
        this.renderPosition(this.view(options))
      }, 0)
    }, { capture: true, signal })

    // The range ignores the pointer, so this handler is the only one that maps a pointer to a position.
    stage.addEventListener('pointerdown', event => {
      const options = this.readOptions()
      if (this.drag || event.button > 0 || options.disabled || options.readOnly) return
      this.drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, started: false }
      if (event.pointerType !== 'touch') this.moveTo(event)
    }, { signal })
    // The default action would take the focus away from the range and start a text selection.
    stage.addEventListener('mousedown', event => event.preventDefault(), { signal })
    stage.addEventListener('pointermove', event => {
      const { drag } = this
      if (drag?.pointerId !== event.pointerId) return
      if (!drag.started) {
        const x = Math.abs(event.clientX - drag.x)
        const y = Math.abs(event.clientY - drag.y)
        const [along, across] = this.view(this.readOptions()).orientation === 'vertical' ? [y, x] : [x, y]
        if (along < touchSlop || along < across) return
      }
      this.moveTo(event)
    }, { signal })
    stage.addEventListener('pointerup', event => {
      if (this.drag?.pointerId !== event.pointerId) return
      // A tap: the finger was lifted before it moved.
      if (!this.drag.started && Math.hypot(event.clientX - this.drag.x, event.clientY - this.drag.y) < touchSlop) this.moveTo(event)
      this.endDrag()
    }, { signal })
    // The browser cancels the pointer when it takes the gesture for a page scroll.
    for (const type of ['pointercancel', 'lostpointercapture'] as const) {
      stage.addEventListener(type, event => { if (this.drag?.pointerId === event.pointerId) this.endDrag() }, { signal })
    }
  }

  private moveTo(event: PointerEvent) {
    const { drag, stage } = this
    if (!drag) return
    const options = this.readOptions()
    if (options.disabled || options.readOnly) return this.endDrag()
    if (!drag.started) {
      drag.started = true
      this.root.dataset.dragging = 'true'
      stage.setPointerCapture(event.pointerId)
      this.range.focus({ preventScroll: true })
    }
    const { orientation, step } = this.view(options)
    this.request(comparePointerPosition(event.clientX, event.clientY, stage.getBoundingClientRect(), orientation, isRtl(this.root), step), options)
  }

  private endDrag() {
    this.drag = undefined
    delete this.root.dataset.dragging
  }

  private handleKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const options = this.readOptions()
    const { orientation, position, step } = this.view(options)
    const vertical = orientation === 'vertical'
    const arrow = event.shiftKey ? step * 10 : step
    const page = Math.max(10, step * 10)
    // The divider moves the way the key points, so "up" lowers the share of the image above it.
    const up = vertical ? -1 : 1
    const end = !vertical && isRtl(this.root) ? -1 : 1
    const targets: Record<string, number> = {
      Home: 0,
      End: 100,
      ArrowUp: position + arrow * up,
      ArrowDown: position - arrow * up,
      ArrowRight: position + arrow * end,
      ArrowLeft: position - arrow * end,
      PageUp: position + page * up,
      PageDown: position - page * up,
    }
    const target = targets[event.key]
    if (target === undefined) return
    event.preventDefault()
    if (!options.disabled && !options.readOnly) this.request(target, options)
  }

  private view(options: ImageCompareOptions): ImageCompareView {
    return imageCompareView(options, options.position ?? this.internalPosition)
  }

  private request(target: number, options: ImageCompareOptions) {
    const { position, step } = this.view(options)
    const next = clampComparePosition(target, step)
    if (options.position === undefined) this.internalPosition = next
    // A controlled slider goes back to the owner's value until the owner accepts the new one.
    this.renderPosition(this.view(options))
    if (next !== position) options.onPositionChange?.(next)
  }

  private renderPosition({ position, valueText }: ImageCompareView) {
    this.stage.style.setProperty('--image-compare-position', `${position}%`)
    setAttribute(this.root, 'data-position', position)
    if (this.range.valueAsNumber !== position) this.range.value = String(position)
    setAttribute(this.range, 'aria-valuetext', valueText)
  }
}
