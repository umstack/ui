import { DialogController } from './dialog.js'
import { inlineArrowStep, isRtl } from './direction.js'
import { isSafeMediaUrl } from './media-time.js'

export interface ImageGalleryItem {
  /** Thumbnail or primary image URL. */
  src: string
  /** Optional higher-resolution image URL loaded only when the full-screen view opens. */
  fullSrc?: string
  /** Accessible alternative text describing the image. */
  alt: string
  /** Optional caption shown under the image in the full-screen view. */
  caption?: string
  width?: number
  height?: number
}

export interface ImageGalleryLabels {
  gallery: string
  fullscreen: string
  openImage: (index: number, total: number, alt: string) => string
  close: string
  previous: string
  next: string
  zoomIn: string
  zoomOut: string
  resetZoom: string
  counter: (index: number, total: number) => string
  imageOf: (index: number, total: number, alt: string) => string
  zoomLevel: (percent: number) => string
  thumbnails: string
  empty: string
  loadError: string
}

export interface ImageGalleryOptions {
  items: readonly ImageGalleryItem[]
  /** Accessible name of the gallery region. */
  label?: string
  /** Fixed number of columns on wide containers. Omit for responsive auto-fill. */
  columns?: number
  /** Controlled active image index (0-based). */
  index?: number
  /** Initial active image index when uncontrolled (default 0). */
  defaultIndex?: number
  /** Controlled full-screen lightbox open state. */
  open?: boolean
  /** Initial full-screen state when uncontrolled (default false). */
  defaultOpen?: boolean
  /** Wrap around from last to first image and back (default true). */
  loop?: boolean
  /** Allow zooming in and out in the full-screen view (default true). */
  zoomable?: boolean
  onIndexChange?: (index: number) => void
  onOpenChange?: (open: boolean) => void
  labels?: Partial<ImageGalleryLabels>
}

const defaultGalleryLabels: ImageGalleryLabels = {
  gallery: 'Image gallery',
  fullscreen: 'Full-screen image viewer',
  openImage: (index, total, alt) => alt ? `Open ${alt} (${index} of ${total})` : `Open image ${index} of ${total}`,
  close: 'Close full-screen view',
  previous: 'Previous image',
  next: 'Next image',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  resetZoom: 'Reset zoom',
  counter: (index, total) => `${index} / ${total}`,
  imageOf: (index, total, alt) => alt ? `Image ${index} of ${total}: ${alt}` : `Image ${index} of ${total}`,
  zoomLevel: percent => `Zoom ${percent}%`,
  thumbnails: 'Gallery thumbnails',
  empty: 'No images to display.',
  loadError: 'This image could not be loaded.',
}

export function imageGalleryLabels(labels?: Partial<ImageGalleryLabels>): ImageGalleryLabels {
  return { ...defaultGalleryLabels, ...labels }
}

/** Clamps or wraps an index within `[0, length - 1]`. Returns 0 when empty. */
export function clampGalleryIndex(index: number, length: number, loop = true): number {
  if (length <= 0 || !Number.isFinite(index)) return 0
  const int = Math.trunc(index)
  if (loop) return ((int % length) + length) % length
  return Math.max(0, Math.min(length - 1, int))
}

/** Moves from `current` by `delta`, clamping or wrapping depending on `loop`. */
export function stepGalleryIndex(current: number, delta: number, length: number, loop = true): number {
  if (length <= 0) return 0
  return clampGalleryIndex(current + delta, length, loop)
}

/** Clamps lightbox zoom between 1x and 3x in 0.5x steps. */
export function clampGalleryZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1
  const snapped = Math.round(zoom * 2) / 2
  return Math.max(1, Math.min(3, snapped))
}

const SVG_NS = 'http://www.w3.org/2000/svg'

function svgIcon(pathData: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  const path = document.createElementNS(SVG_NS, 'path')
  path.setAttribute('d', pathData)
  svg.append(path)
  return svg
}

const PREV_ICON = 'M15 18l-6-6 6-6'
const NEXT_ICON = 'M9 18l6-6-6-6'
const CLOSE_ICON = 'M18 6L6 18M6 6l12 12'
const ZOOM_IN_ICON = 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.35-4.35M11 8v6M8 11h6'
const ZOOM_OUT_ICON = 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.35-4.35M8 11h6'

let galleryIdCounter = 0

/** Manages the thumbnail grid and native modal `<dialog>` full-screen viewer for ImageGallery. */
export class ImageGalleryController {
  private readonly instanceId = `um-gallery-${++galleryIdCounter}`
  private abort: AbortController | undefined
  private dialogController: DialogController | undefined
  private internalIndex = 0
  private internalOpen = false
  private zoom = 1
  private stageError = false
  private swipeStartX: number | undefined
  private swipePointerId: number | undefined
  private lastItemsKey = ''

  private gridEl: HTMLUListElement | undefined
  private emptyEl: HTMLParagraphElement | undefined
  private dialogEl: HTMLDialogElement | undefined
  private counterEl: HTMLSpanElement | undefined
  private zoomGroup: HTMLDivElement | undefined
  private zoomOutBtn: HTMLButtonElement | undefined
  private zoomResetBtn: HTMLButtonElement | undefined
  private zoomInBtn: HTMLButtonElement | undefined
  private closeBtn: HTMLButtonElement | undefined
  private prevBtn: HTMLButtonElement | undefined
  private nextBtn: HTMLButtonElement | undefined
  private fullImg: HTMLImageElement | undefined
  private stageErrorEl: HTMLParagraphElement | undefined
  private captionEl: HTMLParagraphElement | undefined
  private stripEl: HTMLDivElement | undefined
  private statusEl: HTMLParagraphElement | undefined

  constructor(
    private readonly root: HTMLElement,
    private readonly readOptions: () => ImageGalleryOptions,
  ) {}

  connect() {
    if (this.abort) return
    this.abort = new AbortController()
    const { signal } = this.abort
    const initial = this.readOptions()
    const len = initial.items.length
    this.internalIndex = clampGalleryIndex(initial.defaultIndex ?? 0, len, initial.loop ?? true)
    this.internalOpen = Boolean(initial.defaultOpen && len > 0)
    this.zoom = 1

    const grid = document.createElement('ul')
    grid.className = 'image-gallery-grid'
    grid.setAttribute('role', 'list')

    const empty = document.createElement('p')
    empty.className = 'image-gallery-empty'
    empty.hidden = true

    const dialog = document.createElement('dialog')
    dialog.className = 'image-gallery-dialog'
    // jsdom lacks native HTMLDialogElement.prototype.showModal/close; browsers always have them.
    if (typeof dialog.showModal !== 'function') {
      dialog.showModal = () => { dialog.setAttribute('open', '') }
    }
    if (typeof dialog.close !== 'function') {
      dialog.close = (returnValue?: string) => {
        if (returnValue !== undefined) dialog.returnValue = returnValue
        dialog.removeAttribute('open')
        dialog.dispatchEvent(new Event('close'))
      }
    }

    const topBar = document.createElement('div')
    topBar.className = 'image-gallery-topbar'

    const counter = document.createElement('span')
    counter.className = 'image-gallery-counter'

    const tools = document.createElement('div')
    tools.className = 'image-gallery-tools'

    const zoomGroup = document.createElement('div')
    zoomGroup.className = 'image-gallery-zoom-group'
    const zoomOutBtn = document.createElement('button')
    zoomOutBtn.type = 'button'
    zoomOutBtn.className = 'image-gallery-tool image-gallery-zoom-out'
    zoomOutBtn.append(svgIcon(ZOOM_OUT_ICON))

    const zoomResetBtn = document.createElement('button')
    zoomResetBtn.type = 'button'
    zoomResetBtn.className = 'image-gallery-tool image-gallery-zoom-reset'

    const zoomInBtn = document.createElement('button')
    zoomInBtn.type = 'button'
    zoomInBtn.className = 'image-gallery-tool image-gallery-zoom-in'
    zoomInBtn.append(svgIcon(ZOOM_IN_ICON))
    zoomGroup.append(zoomOutBtn, zoomResetBtn, zoomInBtn)

    const closeBtn = document.createElement('button')
    closeBtn.type = 'button'
    closeBtn.className = 'image-gallery-tool image-gallery-close'
    closeBtn.setAttribute('data-dialog-close', 'close')
    closeBtn.append(svgIcon(CLOSE_ICON))

    tools.append(zoomGroup, closeBtn)
    topBar.append(counter, tools)

    const stage = document.createElement('div')
    stage.className = 'image-gallery-stage'

    const prevBtn = document.createElement('button')
    prevBtn.type = 'button'
    prevBtn.className = 'image-gallery-nav image-gallery-prev'
    const prevIcon = svgIcon(PREV_ICON)
    prevIcon.setAttribute('class', 'um-mirror-rtl')
    prevBtn.append(prevIcon)

    const mediaWrap = document.createElement('div')
    mediaWrap.className = 'image-gallery-media-wrap'
    const fullImg = document.createElement('img')
    fullImg.className = 'image-gallery-full'
    fullImg.decoding = 'async'
    const stageErrorEl = document.createElement('p')
    stageErrorEl.className = 'image-gallery-error'
    stageErrorEl.hidden = true
    mediaWrap.append(fullImg, stageErrorEl)

    const nextBtn = document.createElement('button')
    nextBtn.type = 'button'
    nextBtn.className = 'image-gallery-nav image-gallery-next'
    const nextIcon = svgIcon(NEXT_ICON)
    nextIcon.setAttribute('class', 'um-mirror-rtl')
    nextBtn.append(nextIcon)

    stage.append(prevBtn, mediaWrap, nextBtn)

    const footer = document.createElement('div')
    footer.className = 'image-gallery-footer'
    const caption = document.createElement('p')
    caption.className = 'image-gallery-caption'
    caption.hidden = true
    const strip = document.createElement('div')
    strip.className = 'image-gallery-strip'
    strip.setAttribute('role', 'group')
    footer.append(caption, strip)

    const status = document.createElement('p')
    status.className = 'image-gallery-status'
    status.setAttribute('role', 'status')

    dialog.append(topBar, stage, footer, status)
    this.root.replaceChildren(grid, empty, dialog)

    this.gridEl = grid
    this.emptyEl = empty
    this.dialogEl = dialog
    this.counterEl = counter
    this.zoomGroup = zoomGroup
    this.zoomOutBtn = zoomOutBtn
    this.zoomResetBtn = zoomResetBtn
    this.zoomInBtn = zoomInBtn
    this.closeBtn = closeBtn
    this.prevBtn = prevBtn
    this.nextBtn = nextBtn
    this.fullImg = fullImg
    this.stageErrorEl = stageErrorEl
    this.captionEl = caption
    this.stripEl = strip
    this.statusEl = status

    this.dialogController = new DialogController(dialog, this.instanceId)
    this.dialogController.connect(signal)

    grid.addEventListener('click', event => {
      const btn = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-gallery-index]') : null
      if (!btn) return
      const index = Number(btn.dataset.galleryIndex)
      this.selectIndex(index, true)
      this.requestOpen(true)
    }, { signal })

    strip.addEventListener('click', event => {
      const btn = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-strip-index]') : null
      if (!btn) return
      const index = Number(btn.dataset.stripIndex)
      this.selectIndex(index, true)
    }, { signal })

    prevBtn.addEventListener('click', () => this.step(-1), { signal })
    nextBtn.addEventListener('click', () => this.step(1), { signal })
    zoomInBtn.addEventListener('click', () => this.setZoom(this.zoom + 0.5), { signal })
    zoomOutBtn.addEventListener('click', () => this.setZoom(this.zoom - 0.5), { signal })
    zoomResetBtn.addEventListener('click', () => this.setZoom(1), { signal })

    fullImg.addEventListener('error', () => {
      if (!this.effectiveOpen()) return
      this.stageError = true
      this.updateLightboxContent()
    }, { signal })
    fullImg.addEventListener('load', () => {
      this.stageError = false
      if (this.stageErrorEl) this.stageErrorEl.hidden = true
      if (this.fullImg) this.fullImg.hidden = false
    }, { signal })

    // Horizontal touch/pointer swipe inside lightbox when unzoomed
    stage.addEventListener('pointerdown', event => {
      if (this.zoom > 1) return
      if (event.target instanceof Element && event.target.closest('button')) return
      this.swipeStartX = event.clientX
      this.swipePointerId = event.pointerId
    }, { signal })
    stage.addEventListener('pointerup', event => {
      if (this.swipeStartX === undefined || this.swipePointerId !== event.pointerId) return
      const dx = event.clientX - this.swipeStartX
      this.swipeStartX = undefined
      this.swipePointerId = undefined
      if (Math.abs(dx) < 40) return
      const rtl = isRtl(dialog)
      // Swiping left (dx < 0) advances in LTR, moves back in RTL.
      const delta = (dx < 0) !== rtl ? 1 : -1
      this.step(delta)
    }, { signal })
    stage.addEventListener('pointercancel', () => {
      this.swipeStartX = undefined
      this.swipePointerId = undefined
    }, { signal })

    dialog.addEventListener('keydown', event => {
      if (!this.effectiveOpen() || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      const options = this.readOptions()
      const step = inlineArrowStep(event.key, dialog)
      if (step !== undefined) {
        event.preventDefault()
        this.step(step)
      } else if (event.key === 'Home') {
        event.preventDefault()
        this.selectIndex(0, true)
      } else if (event.key === 'End') {
        event.preventDefault()
        this.selectIndex(options.items.length - 1, true)
      } else if (options.zoomable !== false && (event.key === '+' || event.key === '=')) {
        event.preventDefault()
        this.setZoom(this.zoom + 0.5)
      } else if (options.zoomable !== false && event.key === '-') {
        event.preventDefault()
        this.setZoom(this.zoom - 0.5)
      } else if (options.zoomable !== false && event.key === '0') {
        event.preventDefault()
        this.setZoom(1)
      }
    }, { signal })

    this.lastItemsKey = ''
    this.sync()
  }

  disconnect() {
    this.abort?.abort()
    this.abort = undefined
    this.dialogController = undefined
  }

  sync() {
    if (!this.abort || !this.gridEl || !this.emptyEl || !this.dialogEl || !this.stripEl) return
    const options = this.readOptions()
    const labels = imageGalleryLabels(options.labels)
    const items = options.items ?? []
    this.root.setAttribute('aria-label', options.label ?? labels.gallery)
    if (options.columns && options.columns > 0) {
      this.root.style.setProperty('--image-gallery-columns', String(Math.round(options.columns)))
    } else {
      this.root.style.removeProperty('--image-gallery-columns')
    }

    const itemsKey = items.map(i => `${i.src}\u0000${i.fullSrc ?? ''}\u0000${i.alt}\u0000${i.caption ?? ''}`).join('\u0001')
    if (itemsKey !== this.lastItemsKey) {
      this.lastItemsKey = itemsKey
      this.rebuildGridAndStrip(items, labels)
    }

    this.emptyEl.textContent = labels.empty
    this.emptyEl.hidden = items.length > 0
    this.gridEl.hidden = items.length === 0
    this.stripEl.setAttribute('aria-label', labels.thumbnails)

    const isOpen = this.effectiveOpen(options) && items.length > 0
    this.root.dataset.open = isOpen ? 'true' : 'false'
    this.dialogController?.update({
      open: isOpen,
      dismissable: true,
      label: options.label ? `${options.label} — ${labels.fullscreen}` : labels.fullscreen,
      initialFocus: '.image-gallery-close',
      restoreFocus: true,
      onRequestClose: () => this.requestOpen(false),
    })

    this.updateLightboxContent()
  }

  private effectiveIndex(options = this.readOptions()): number {
    const len = options.items.length
    if (len === 0) return 0
    const raw = options.index !== undefined ? options.index : this.internalIndex
    return clampGalleryIndex(raw, len, options.loop ?? true)
  }

  private effectiveOpen(options = this.readOptions()): boolean {
    if (options.items.length === 0) return false
    return options.open !== undefined ? options.open : this.internalOpen
  }

  private requestOpen(next: boolean) {
    const options = this.readOptions()
    const current = this.effectiveOpen(options)
    if (next === current) return
    if (!next) {
      this.zoom = 1
      this.stageError = false
    }
    if (options.open === undefined) {
      this.internalOpen = next
      this.sync()
    }
    options.onOpenChange?.(next)
  }

  private selectIndex(target: number, announce: boolean) {
    const options = this.readOptions()
    const len = options.items.length
    if (len === 0) return
    const next = clampGalleryIndex(target, len, options.loop ?? true)
    const current = this.effectiveIndex(options)
    this.zoom = 1
    this.stageError = false
    if (options.index === undefined) {
      this.internalIndex = next
      this.updateLightboxContent()
    }
    if (next !== current) options.onIndexChange?.(next)
    if (announce && this.statusEl) {
      const labels = imageGalleryLabels(options.labels)
      const item = options.items[next]
      if (item) this.statusEl.textContent = labels.imageOf(next + 1, len, item.alt)
    }
  }

  private step(delta: number) {
    const options = this.readOptions()
    const len = options.items.length
    if (len <= 1) return
    const loop = options.loop ?? true
    const current = this.effectiveIndex(options)
    const next = stepGalleryIndex(current, delta, len, loop)
    if (next === current) return
    this.selectIndex(next, true)
  }

  private setZoom(next: number) {
    const clamped = clampGalleryZoom(next)
    if (clamped === this.zoom) return
    this.zoom = clamped
    this.updateZoomUi()
    if (this.statusEl) {
      const labels = imageGalleryLabels(this.readOptions().labels)
      this.statusEl.textContent = labels.zoomLevel(Math.round(clamped * 100))
    }
  }

  private rebuildGridAndStrip(items: readonly ImageGalleryItem[], labels: ImageGalleryLabels) {
    if (!this.gridEl || !this.stripEl) return
    const total = items.length
    const gridNodes = items.map((item, idx) => {
      const li = document.createElement('li')
      li.className = 'image-gallery-item'
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'image-gallery-thumb'
      btn.dataset.galleryIndex = String(idx)
      btn.setAttribute('aria-label', labels.openImage(idx + 1, total, item.alt))

      const img = document.createElement('img')
      img.className = 'image-gallery-thumb-img'
      img.setAttribute('loading', 'lazy')
      img.setAttribute('decoding', 'async')
      img.alt = item.alt
      if (item.width) img.width = item.width
      if (item.height) img.height = item.height
      if (isSafeMediaUrl(item.src)) img.setAttribute('src', item.src.trim())
      btn.append(img)

      if (item.caption) {
        const cap = document.createElement('span')
        cap.className = 'image-gallery-thumb-caption'
        cap.textContent = item.caption
        btn.append(cap)
      }
      li.append(btn)
      return li
    })
    this.gridEl.replaceChildren(...gridNodes)

    const stripNodes = items.map((item, idx) => {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'image-gallery-strip-item'
      btn.dataset.stripIndex = String(idx)
      btn.setAttribute('aria-label', labels.imageOf(idx + 1, total, item.alt))
      const img = document.createElement('img')
      img.setAttribute('loading', 'lazy')
      img.setAttribute('decoding', 'async')
      img.alt = ''
      if (isSafeMediaUrl(item.src)) img.setAttribute('src', item.src.trim())
      btn.append(img)
      return btn
    })
    this.stripEl.replaceChildren(...stripNodes)
  }

  private updateZoomUi() {
    if (!this.fullImg || !this.zoomGroup || !this.zoomInBtn || !this.zoomOutBtn || !this.zoomResetBtn) return
    const options = this.readOptions()
    const labels = imageGalleryLabels(options.labels)
    const zoomable = options.zoomable !== false
    this.zoomGroup.hidden = !zoomable
    this.fullImg.style.setProperty('--image-gallery-zoom', String(this.zoom))
    this.fullImg.dataset.zoomed = this.zoom > 1 ? 'true' : 'false'

    this.zoomOutBtn.setAttribute('aria-label', labels.zoomOut)
    this.zoomOutBtn.title = labels.zoomOut
    this.zoomOutBtn.disabled = this.zoom <= 1

    this.zoomInBtn.setAttribute('aria-label', labels.zoomIn)
    this.zoomInBtn.title = labels.zoomIn
    this.zoomInBtn.disabled = this.zoom >= 3

    this.zoomResetBtn.textContent = `${Math.round(this.zoom * 100)}%`
    this.zoomResetBtn.setAttribute('aria-label', labels.resetZoom)
    this.zoomResetBtn.title = labels.resetZoom
    this.zoomResetBtn.disabled = this.zoom === 1
  }

  private updateLightboxContent() {
    if (!this.counterEl || !this.closeBtn || !this.prevBtn || !this.nextBtn || !this.fullImg
      || !this.stageErrorEl || !this.captionEl || !this.stripEl) return
    const options = this.readOptions()
    const labels = imageGalleryLabels(options.labels)
    const items = options.items ?? []
    const total = items.length
    const idx = this.effectiveIndex(options)
    const open = this.effectiveOpen(options)
    const loop = options.loop ?? true

    this.closeBtn.setAttribute('aria-label', labels.close)
    this.closeBtn.title = labels.close
    this.prevBtn.setAttribute('aria-label', labels.previous)
    this.prevBtn.title = labels.previous
    this.nextBtn.setAttribute('aria-label', labels.next)
    this.nextBtn.title = labels.next

    this.prevBtn.hidden = total <= 1
    this.nextBtn.hidden = total <= 1
    this.prevBtn.disabled = !loop && idx <= 0
    this.nextBtn.disabled = !loop && idx >= total - 1
    this.stripEl.hidden = total <= 1

    const item = items[idx]
    if (!item || !open) {
      // Unload full-resolution source when lightbox is closed so heavy images load only when viewed.
      this.fullImg.removeAttribute('src')
      this.fullImg.alt = ''
      this.counterEl.textContent = total > 0 ? labels.counter(idx + 1, total) : ''
      this.captionEl.textContent = ''
      this.captionEl.hidden = true
      this.stageErrorEl.hidden = true
      this.updateZoomUi()
      return
    }

    this.counterEl.textContent = labels.counter(idx + 1, total)
    const targetSrc = item.fullSrc ?? item.src
    const safeSrc = isSafeMediaUrl(targetSrc) ? targetSrc.trim() : ''
    if (safeSrc) {
      if (this.fullImg.getAttribute('src') !== safeSrc) this.fullImg.setAttribute('src', safeSrc)
    } else {
      this.fullImg.removeAttribute('src')
      this.stageError = true
    }
    this.fullImg.alt = item.alt
    this.fullImg.hidden = this.stageError
    this.stageErrorEl.textContent = labels.loadError
    this.stageErrorEl.hidden = !this.stageError

    if (item.caption) {
      this.captionEl.textContent = item.caption
      this.captionEl.hidden = false
    } else {
      this.captionEl.textContent = ''
      this.captionEl.hidden = true
    }

    const stripBtns = this.stripEl.querySelectorAll<HTMLButtonElement>('.image-gallery-strip-item')
    stripBtns.forEach((btn, i) => {
      if (i === idx) btn.setAttribute('aria-current', 'true')
      else btn.removeAttribute('aria-current')
    })

    this.updateZoomUi()
  }
}
