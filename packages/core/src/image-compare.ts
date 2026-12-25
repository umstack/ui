import { isRtl } from './direction.js'
import { isSafeMediaUrl } from './media-time.js'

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
}

const defaultCompareLabels: ImageCompareLabels = {
  label: 'Image comparison',
  before: 'Before',
  after: 'After',
  slider: (before, after) => `Comparison position between ${before} and ${after}`,
  valueText: (percent, before, after) => `${Math.round(percent)}% ${before}, ${Math.round(100 - percent)}% ${after}`,
}

export function imageCompareLabels(labels?: Partial<ImageCompareLabels>): ImageCompareLabels {
  return { ...defaultCompareLabels, ...labels }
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

const SVG_NS = 'http://www.w3.org/2000/svg'

function createHandleIcon(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  const path = document.createElementNS(SVG_NS, 'path')
  path.setAttribute('d', 'M9 18l-6-6 6-6M15 6l6 6-6 6')
  svg.append(path)
  return svg
}

/** Manages native range input, pointer dragging, RTL direction, and visual clipping for ImageCompare. */
export class ImageCompareController {
  private abort: AbortController | undefined
  private internalPosition: number | undefined
  private initialDefault = 50
  private dragging = false
  private activePointerId: number | undefined
  private stageEl: HTMLDivElement | undefined
  private afterImg: HTMLImageElement | undefined
  private beforeWrap: HTMLDivElement | undefined
  private beforeImg: HTMLImageElement | undefined
  private beforeBadge: HTMLSpanElement | undefined
  private afterBadge: HTMLSpanElement | undefined
  private dividerEl: HTMLDivElement | undefined
  private rangeInput: HTMLInputElement | undefined
  private formCleanup: (() => void) | undefined
  private boundForm: HTMLFormElement | null = null

  constructor(
    private readonly root: HTMLElement,
    private readonly readOptions: () => ImageCompareOptions,
  ) {}

  connect() {
    if (this.abort) return
    this.abort = new AbortController()
    const { signal } = this.abort
    const initial = this.readOptions()
    const step = initial.step && initial.step > 0 ? initial.step : 1
    this.initialDefault = clampComparePosition(initial.defaultPosition ?? 50, step)
    if (this.internalPosition === undefined) this.internalPosition = this.initialDefault

    const stage = document.createElement('div')
    stage.className = 'image-compare-stage'

    const afterImg = document.createElement('img')
    afterImg.className = 'image-compare-after'
    afterImg.draggable = false

    const beforeWrap = document.createElement('div')
    beforeWrap.className = 'image-compare-before-layer'
    const beforeImg = document.createElement('img')
    beforeImg.className = 'image-compare-before'
    beforeImg.draggable = false
    beforeWrap.append(beforeImg)

    const beforeBadge = document.createElement('span')
    beforeBadge.className = 'image-compare-badge image-compare-badge-before'
    beforeBadge.setAttribute('aria-hidden', 'true')

    const afterBadge = document.createElement('span')
    afterBadge.className = 'image-compare-badge image-compare-badge-after'
    afterBadge.setAttribute('aria-hidden', 'true')

    const divider = document.createElement('div')
    divider.className = 'image-compare-divider'
    divider.setAttribute('aria-hidden', 'true')
    const handle = document.createElement('span')
    handle.className = 'image-compare-handle'
    handle.append(createHandleIcon())
    divider.append(handle)

    const range = document.createElement('input')
    range.type = 'range'
    range.className = 'image-compare-range'
    range.min = '0'
    range.max = '100'
    range.defaultValue = String(this.initialDefault)

    stage.append(afterImg, beforeWrap, beforeBadge, afterBadge, divider, range)
    this.root.replaceChildren(stage)

    this.stageEl = stage
    this.afterImg = afterImg
    this.beforeWrap = beforeWrap
    this.beforeImg = beforeImg
    this.beforeBadge = beforeBadge
    this.afterBadge = afterBadge
    this.dividerEl = divider
    this.rangeInput = range

    range.addEventListener('input', () => {
      const options = this.readOptions()
      if (options.disabled || options.readOnly) {
        this.applyPosition(this.currentPosition(options), options)
        return
      }
      const stepVal = options.step && options.step > 0 ? options.step : 1
      const next = clampComparePosition(Number(range.value), stepVal)
      this.requestPosition(next, options)
    }, { signal })

    range.addEventListener('keydown', event => {
      const options = this.readOptions()
      if (options.disabled || options.readOnly) {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) {
          event.preventDefault()
        }
        return
      }
      const baseStep = options.step && options.step > 0 ? options.step : 1
      const current = this.currentPosition(options)
      const orientation = options.orientation ?? 'horizontal'
      const rtl = orientation === 'horizontal' && isRtl(this.root)
      let next: number | undefined

      if (event.key === 'Home') next = 0
      else if (event.key === 'End') next = 100
      else if (event.key === 'PageUp') next = current + Math.max(10, baseStep * 10)
      else if (event.key === 'PageDown') next = current - Math.max(10, baseStep * 10)
      else if (event.shiftKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        const bigStep = baseStep * 10
        if (event.key === 'ArrowRight') next = current + (rtl ? -bigStep : bigStep)
        else if (event.key === 'ArrowLeft') next = current + (rtl ? bigStep : -bigStep)
        else if (event.key === 'ArrowUp') next = current + (orientation === 'vertical' ? -bigStep : bigStep)
        else if (event.key === 'ArrowDown') next = current + (orientation === 'vertical' ? bigStep : -bigStep)
      }

      if (next !== undefined) {
        event.preventDefault()
        this.requestPosition(clampComparePosition(next, baseStep), options)
      }
    }, { signal })

    stage.addEventListener('pointerdown', event => {
      if (event.button !== 0 && event.pointerType === 'mouse') return
      const options = this.readOptions()
      if (options.disabled || options.readOnly) return
      this.dragging = true
      this.activePointerId = event.pointerId
      this.root.dataset.dragging = 'true'
      try { stage.setPointerCapture?.(event.pointerId) } catch { /* jsdom / synthetic pointer */ }
      this.updateFromPointer(event, options)
      range.focus({ preventScroll: true })
    }, { signal })

    stage.addEventListener('pointermove', event => {
      if (!this.dragging || (this.activePointerId !== undefined && event.pointerId !== this.activePointerId)) return
      const options = this.readOptions()
      if (options.disabled || options.readOnly) return
      this.updateFromPointer(event, options)
    }, { signal })

    const endDrag = (event: PointerEvent) => {
      if (!this.dragging) return
      if (this.activePointerId !== undefined && event.pointerId !== this.activePointerId) return
      this.dragging = false
      this.activePointerId = undefined
      delete this.root.dataset.dragging
      try { stage.releasePointerCapture?.(event.pointerId) } catch { /* ignore */ }
    }
    stage.addEventListener('pointerup', endDrag, { signal })
    stage.addEventListener('pointercancel', endDrag, { signal })

    this.sync()
  }

  disconnect() {
    this.formCleanup?.()
    this.formCleanup = undefined
    this.boundForm = null
    this.abort?.abort()
    this.abort = undefined
    this.dragging = false
    this.activePointerId = undefined
    delete this.root.dataset.dragging
  }

  sync() {
    if (!this.abort || !this.afterImg || !this.beforeImg || !this.beforeBadge || !this.afterBadge || !this.rangeInput || !this.beforeWrap || !this.dividerEl) return
    const options = this.readOptions()
    const labels = imageCompareLabels(options.labels)
    const orientation: ImageCompareOrientation = options.orientation === 'vertical' ? 'vertical' : 'horizontal'
    const step = options.step && options.step > 0 ? options.step : 1
    const beforeText = options.beforeLabel !== undefined ? options.beforeLabel : labels.before
    const afterText = options.afterLabel !== undefined ? options.afterLabel : labels.after
    const regionLabel = options.label ?? labels.label

    this.root.setAttribute('aria-label', regionLabel)
    this.root.dataset.orientation = orientation
    if (options.disabled) this.root.dataset.disabled = 'true'
    else delete this.root.dataset.disabled
    if (options.readOnly) this.root.dataset.readonly = 'true'
    else delete this.root.dataset.readonly

    this.syncImage(this.beforeImg, options.beforeSrc, options.beforeAlt)
    this.syncImage(this.afterImg, options.afterSrc, options.afterAlt)

    this.beforeBadge.textContent = beforeText
    this.beforeBadge.hidden = !beforeText
    this.afterBadge.textContent = afterText
    this.afterBadge.hidden = !afterText

    this.rangeInput.step = String(step)
    this.rangeInput.disabled = Boolean(options.disabled)
    if (options.readOnly) this.rangeInput.setAttribute('aria-readonly', 'true')
    else this.rangeInput.removeAttribute('aria-readonly')
    if (options.name) this.rangeInput.name = options.name
    else this.rangeInput.removeAttribute('name')
    this.rangeInput.setAttribute('aria-orientation', orientation)
    this.rangeInput.setAttribute('aria-label', labels.slider(beforeText || labels.before, afterText || labels.after))

    this.bindFormReset()
    this.applyPosition(this.currentPosition(options), options)
  }

  private syncImage(img: HTMLImageElement, src: string, alt: string) {
    const safe = isSafeMediaUrl(src) ? src.trim() : ''
    if (safe) {
      if (img.getAttribute('src') !== safe) img.setAttribute('src', safe)
    } else {
      img.removeAttribute('src')
    }
    img.alt = alt ?? ''
  }

  private bindFormReset() {
    const form = this.rangeInput?.form ?? null
    if (form === this.boundForm) return
    this.formCleanup?.()
    this.boundForm = form
    if (!form) {
      this.formCleanup = undefined
      return
    }
    const onReset = (event: Event) => {
      queueMicrotask(() => {
        if (event.defaultPrevented || !this.abort) return
        const options = this.readOptions()
        if (options.position !== undefined) {
          this.applyPosition(this.currentPosition(options), options)
          return
        }
        const step = options.step && options.step > 0 ? options.step : 1
        this.internalPosition = clampComparePosition(options.defaultPosition ?? this.initialDefault, step)
        this.applyPosition(this.internalPosition, options)
        options.onPositionChange?.(this.internalPosition)
      })
    }
    form.addEventListener('reset', onReset)
    this.formCleanup = () => form.removeEventListener('reset', onReset)
  }

  private currentPosition(options: ImageCompareOptions): number {
    const step = options.step && options.step > 0 ? options.step : 1
    if (options.position !== undefined) return clampComparePosition(options.position, step)
    return clampComparePosition(this.internalPosition ?? this.initialDefault, step)
  }

  private requestPosition(next: number, options: ImageCompareOptions) {
    const previous = this.currentPosition(options)
    if (options.position === undefined) {
      this.internalPosition = next
      this.applyPosition(next, options)
    } else {
      // Revert visual input until controlled owner accepts and re-syncs.
      this.applyPosition(previous, options)
    }
    if (next !== previous) options.onPositionChange?.(next)
  }

  private updateFromPointer(event: PointerEvent, options: ImageCompareOptions) {
    if (!this.stageEl) return
    const rect = this.stageEl.getBoundingClientRect()
    const orientation: ImageCompareOrientation = options.orientation === 'vertical' ? 'vertical' : 'horizontal'
    const step = options.step && options.step > 0 ? options.step : 1
    const rtl = orientation === 'horizontal' && isRtl(this.root)
    const next = comparePointerPosition(event.clientX, event.clientY, rect, orientation, rtl, step)
    this.requestPosition(next, options)
  }

  private applyPosition(position: number, options: ImageCompareOptions) {
    const labels = imageCompareLabels(options.labels)
    const beforeText = options.beforeLabel !== undefined ? options.beforeLabel : labels.before
    const afterText = options.afterLabel !== undefined ? options.afterLabel : labels.after
    this.root.style.setProperty('--image-compare-position', `${position}%`)
    this.root.dataset.position = String(position)
    if (this.rangeInput) {
      this.rangeInput.value = String(position)
      this.rangeInput.setAttribute('aria-valuenow', String(position))
      this.rangeInput.setAttribute('aria-valuetext', labels.valueText(position, beforeText || labels.before, afterText || labels.after))
    }
  }
}
