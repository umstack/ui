import { defaultI18nContext } from './i18n/context.js'
import type { I18nContextValue } from './i18n/context.js'
import { DialogController } from './dialog.js'
import { inlineArrowStep, isRtl } from './direction.js'
import { adopt, create, createButton, setAttribute, setName, setText, syncChildren } from './media-dom.js'
import { safeMediaUrl } from './media-time.js'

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
  /** Spoken name of a thumbnail. `alt` starts with the visible caption when the image has one. */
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
  /** Language context. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

export function imageGalleryLabels(labels?: Partial<ImageGalleryLabels>, i18n: I18nContextValue = defaultI18nContext()): ImageGalleryLabels {
  const { t } = i18n
  return {
    gallery: t('imageGallery.gallery', 'Image gallery'),
    fullscreen: t('imageGallery.fullscreen', 'Full-screen image viewer'),
    openImage: (index, total, alt) => alt
      ? t('imageGallery.openNamedImage', 'Open {alt} ({index} of {total})', { index, total, alt })
      : t('imageGallery.openImage', 'Open image {index} of {total}', { index, total }),
    close: t('imageGallery.close', 'Close full-screen view'),
    previous: t('imageGallery.previous', 'Previous image'),
    next: t('imageGallery.next', 'Next image'),
    zoomIn: t('imageGallery.zoomIn', 'Zoom in'),
    zoomOut: t('imageGallery.zoomOut', 'Zoom out'),
    resetZoom: t('imageGallery.resetZoom', 'Reset zoom'),
    counter: (index, total) => `${index} / ${total}`,
    imageOf: (index, total, alt) => alt
      ? t('imageGallery.namedImageOf', 'Image {index} of {total}: {alt}', { index, total, alt })
      : t('imageGallery.imageOf', 'Image {index} of {total}', { index, total }),
    zoomLevel: percent => t('imageGallery.zoomLevel', 'Zoom {percent}%', { percent }),
    thumbnails: t('imageGallery.thumbnails', 'Gallery thumbnails'),
    empty: t('imageGallery.empty', 'No images to display.'),
    loadError: t('imageGallery.loadError', 'This image could not be loaded. Check your connection and reload the page.'),
    ...labels,
  }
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

const PREV_ICON = 'M15 18l-6-6 6-6'
const NEXT_ICON = 'M9 18l6-6-6-6'
const CLOSE_ICON = 'M18 6L6 18M6 6l12 12'
const ZOOM_IN_ICON = 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.35-4.35M11 8v6M8 11h6'
const ZOOM_OUT_ICON = 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.35-4.35M8 11h6'

/** Shortest horizontal move, in pixels, that counts as a swipe. */
const swipeDistance = 40
/** Pixels an arrow key moves an enlarged image. */
const panDistance = 80

export interface ImageGalleryThumb {
  src: string | undefined
  alt: string
  /** Accessible name of the button that opens the image. */
  name: string
  caption: string
  width: number | undefined
  height: number | undefined
}

export interface ImageGalleryView {
  label: string
  empty: string
  thumbs: ImageGalleryThumb[]
}

/** The thumbnails of a gallery, without a DOM, so that adapters can render them on the server. */
export function imageGalleryView(options: Pick<ImageGalleryOptions, 'items' | 'label' | 'labels' | 'i18n'>): ImageGalleryView {
  const labels = imageGalleryLabels(options.labels, options.i18n)
  const items = options.items ?? []
  return {
    label: options.label ?? labels.gallery,
    empty: labels.empty,
    thumbs: items.map((item, index) => ({
      src: safeMediaUrl(item.src),
      alt: item.alt,
      // The caption is visible on the button, so voice control needs it in the name.
      name: labels.openImage(index + 1, items.length, [...new Set([item.caption, item.alt])].filter(Boolean).join('. ')),
      caption: item.caption ?? '',
      width: item.width,
      height: item.height,
    })),
  }
}

/** Custom properties of the root element. */
export function imageGalleryStyle(options: Pick<ImageGalleryOptions, 'columns'>): Record<string, string> {
  return options.columns && options.columns > 0 ? { '--image-gallery-columns': String(Math.round(options.columns)) } : {}
}

let galleryIdCounter = 0

/** Manages the thumbnail grid and native modal `<dialog>` full-screen viewer for ImageGallery. */
export class ImageGalleryController {
  private readonly statusId = `um-gallery-${++galleryIdCounter}-status`
  private abort: AbortController | undefined
  /** False when the adapter names the root, where the application may replace the name. */
  private namesRoot = false
  private dialogController: DialogController | undefined
  private internalIndex: number | undefined
  private internalOpen = false
  private zoom = 1
  private failed = false
  /** Identifies the image on the stage. Empty while the viewer is closed. */
  private shown = ''
  private swipe: { pointerId: number; x: number; y: number } | undefined

  private grid!: HTMLUListElement
  private empty!: HTMLParagraphElement
  private dialog!: HTMLDialogElement
  private counter!: HTMLSpanElement
  private zoomGroup!: HTMLDivElement
  private zoomOutButton!: HTMLButtonElement
  private zoomResetButton!: HTMLButtonElement
  private zoomInButton!: HTMLButtonElement
  private closeButton!: HTMLButtonElement
  private previousButton!: HTMLButtonElement
  private nextButton!: HTMLButtonElement
  private stage!: HTMLDivElement
  private scroller!: HTMLDivElement
  private image!: HTMLImageElement
  private error!: HTMLParagraphElement
  private caption!: HTMLParagraphElement
  private strip!: HTMLDivElement
  private status!: HTMLParagraphElement

  constructor(
    private readonly root: HTMLElement,
    private readonly readOptions: () => ImageGalleryOptions,
  ) {}

  connect() {
    if (this.abort) return
    this.abort = new AbortController()
    if (this.internalIndex === undefined) {
      const initial = this.readOptions()
      this.build()
      this.internalIndex = initial.defaultIndex ?? 0
      this.internalOpen = Boolean(initial.defaultOpen)
    }
    this.listen(this.abort.signal)
    this.sync()
  }

  disconnect() {
    this.abort?.abort()
    this.abort = undefined
    this.dialogController = undefined
    this.swipe = undefined
    this.shown = ''
  }

  sync() {
    if (!this.abort) return
    const options = this.readOptions()
    const labels = imageGalleryLabels(options.labels, options.i18n)
    const view = imageGalleryView(options)
    const columns = imageGalleryStyle(options)['--image-gallery-columns']
    if (this.namesRoot) setAttribute(this.root, 'aria-label', view.label)
    if (columns) this.root.style.setProperty('--image-gallery-columns', columns)
    else this.root.style.removeProperty('--image-gallery-columns')

    this.renderThumbs(view)
    setText(this.empty, view.empty)
    this.empty.hidden = view.thumbs.length > 0
    this.grid.hidden = view.thumbs.length === 0

    // The content comes first: the dialog reads its first focus and its description when it opens.
    this.renderViewer()
    const open = this.isOpen(options)
    setAttribute(this.root, 'data-open', String(open))
    this.dialogController?.update({
      open,
      dismissable: true,
      label: options.label ? `${options.label} — ${labels.fullscreen}` : labels.fullscreen,
      describedBy: this.statusId,
      initialFocus: '.image-gallery-close',
      restoreFocus: true,
      onRequestClose: () => this.requestOpen(false),
    })
    if (open) this.revealThumb()
  }

  /** Scrolls the strip to the current image. Does nothing while the dialog has no layout. */
  private revealThumb() {
    this.strip.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }

  private build() {
    this.namesRoot = !this.root.hasAttribute('aria-label')
    this.grid = adopt(this.root, 'ul', 'image-gallery-grid')
    this.grid.setAttribute('role', 'list')
    this.empty = adopt(this.root, 'p', 'image-gallery-empty')

    this.counter = create('span', 'image-gallery-counter')
    this.zoomOutButton = createButton('image-gallery-tool image-gallery-zoom-out', ZOOM_OUT_ICON)
    this.zoomResetButton = createButton('image-gallery-tool image-gallery-zoom-reset')
    this.zoomInButton = createButton('image-gallery-tool image-gallery-zoom-in', ZOOM_IN_ICON)
    this.zoomGroup = create('div', 'image-gallery-zoom-group')
    this.zoomGroup.append(this.zoomOutButton, this.zoomResetButton, this.zoomInButton)
    this.closeButton = createButton('image-gallery-tool image-gallery-close', CLOSE_ICON)
    this.closeButton.setAttribute('data-dialog-close', 'close')
    const tools = create('div', 'image-gallery-tools')
    tools.append(this.zoomGroup, this.closeButton)
    const topBar = create('div', 'image-gallery-topbar')
    topBar.append(this.counter, tools)

    this.previousButton = createButton('image-gallery-nav image-gallery-prev', PREV_ICON, 'um-mirror-rtl')
    this.nextButton = createButton('image-gallery-nav image-gallery-next', NEXT_ICON, 'um-mirror-rtl')
    this.image = create('img', 'image-gallery-full')
    this.image.decoding = 'async'
    // A dragged image would cancel the pointer and with it the swipe.
    this.image.draggable = false
    this.error = create('p', 'image-gallery-error')
    this.scroller = create('div', 'image-gallery-media-wrap')
    this.scroller.append(this.image, this.error)
    this.stage = create('div', 'image-gallery-stage')
    this.stage.append(this.previousButton, this.scroller, this.nextButton)

    this.caption = create('p', 'image-gallery-caption')
    this.strip = create('div', 'image-gallery-strip')
    this.strip.setAttribute('role', 'group')
    const footer = create('div', 'image-gallery-footer')
    footer.append(this.caption, this.strip)

    this.status = create('p', 'image-gallery-status')
    this.status.id = this.statusId
    this.status.setAttribute('role', 'status')

    this.dialog = create('dialog', 'image-gallery-dialog')
    this.dialog.append(topBar, this.stage, footer, this.status)
    this.root.append(this.dialog)
  }

  private listen(signal: AbortSignal) {
    const { dialog, grid, image, stage, strip } = this
    this.dialogController = new DialogController(dialog, this.statusId)
    this.dialogController.connect(signal)

    grid.addEventListener('click', event => {
      const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('.image-gallery-thumb') : null
      if (!button) return
      // Safari does not focus a clicked button, and the viewer returns focus to the element that had it.
      button.focus({ preventScroll: true })
      this.requestIndex([...grid.querySelectorAll('.image-gallery-thumb')].indexOf(button))
      this.requestOpen(true)
    }, { signal })
    strip.addEventListener('click', event => {
      const button = event.target instanceof Element ? event.target.closest('button') : null
      if (button) this.requestIndex([...strip.children].indexOf(button))
    }, { signal })
    this.previousButton.addEventListener('click', () => this.step(-1), { signal })
    this.nextButton.addEventListener('click', () => this.step(1), { signal })
    this.zoomInButton.addEventListener('click', () => this.setZoom(this.zoom + 0.5), { signal })
    this.zoomOutButton.addEventListener('click', () => this.setZoom(this.zoom - 0.5), { signal })
    this.zoomResetButton.addEventListener('click', () => this.setZoom(1), { signal })

    image.addEventListener('error', () => {
      if (!this.shown) return
      this.failed = true
      delete stage.dataset.loading
      this.renderViewer()
      this.announce()
    }, { signal })
    image.addEventListener('load', () => { delete stage.dataset.loading }, { signal })

    stage.addEventListener('pointerdown', event => {
      // A second finger starts a pinch, not a swipe.
      if (this.swipe || this.zoom > 1 || (event.target instanceof Element && event.target.closest('button'))) {
        this.swipe = undefined
        return
      }
      this.swipe = { pointerId: event.pointerId, x: event.clientX, y: event.clientY }
    }, { signal })
    // The pointer may be released outside the stage.
    document.addEventListener('pointerup', event => {
      const { swipe } = this
      if (!swipe || swipe.pointerId !== event.pointerId) return
      this.swipe = undefined
      const x = event.clientX - swipe.x
      if (Math.abs(x) < swipeDistance || Math.abs(x) <= Math.abs(event.clientY - swipe.y)) return
      // Content follows the finger: moving it left shows the next image, or the previous one right to left.
      this.step((x < 0) !== isRtl(dialog) ? 1 : -1)
    }, { signal })
    document.addEventListener('pointercancel', () => { this.swipe = undefined }, { signal })

    dialog.addEventListener('keydown', event => this.handleKey(event), { signal })
  }

  private handleKey(event: KeyboardEvent) {
    if (!this.shown || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    const options = this.readOptions()
    if (this.zoom > 1 && event.key.startsWith('Arrow')) {
      // Otherwise the hidden parts of an enlarged image are out of reach of a keyboard.
      if (event.key === 'ArrowLeft') this.scroller.scrollLeft -= panDistance // rtl: the key and the offset are both physical
      else if (event.key === 'ArrowRight') this.scroller.scrollLeft += panDistance // rtl: the key and the offset are both physical
      else if (event.key === 'ArrowUp') this.scroller.scrollTop -= panDistance
      else this.scroller.scrollTop += panDistance
      event.preventDefault()
      return
    }
    const step = inlineArrowStep(event.key, this.dialog)
    if (step !== undefined) this.step(step)
    else if (event.key === 'Home') this.requestIndex(0)
    else if (event.key === 'End') this.requestIndex(options.items.length - 1)
    else if (event.key === '+' || event.key === '=') this.setZoom(this.zoom + 0.5)
    else if (event.key === '-') this.setZoom(this.zoom - 0.5)
    else if (event.key === '0') this.setZoom(1)
    else return
    event.preventDefault()
  }

  private currentIndex(options: ImageGalleryOptions): number {
    return clampGalleryIndex(options.index ?? this.internalIndex ?? 0, options.items.length, options.loop ?? true)
  }

  private isOpen(options: ImageGalleryOptions): boolean {
    return options.items.length > 0 && (options.open ?? this.internalOpen)
  }

  private requestOpen(next: boolean) {
    const options = this.readOptions()
    if (next === this.isOpen(options)) return
    if (options.open === undefined) {
      this.internalOpen = next
      this.sync()
    }
    options.onOpenChange?.(next)
  }

  private requestIndex(next: number) {
    const options = this.readOptions()
    if (next === this.currentIndex(options)) return
    if (options.index === undefined) {
      this.internalIndex = next
      this.renderViewer()
    }
    options.onIndexChange?.(next)
  }

  private step(delta: number) {
    const options = this.readOptions()
    this.requestIndex(stepGalleryIndex(this.currentIndex(options), delta, options.items.length, options.loop ?? true))
  }

  private setZoom(next: number) {
    const zoom = clampGalleryZoom(next)
    const options = this.readOptions()
    if (zoom === this.zoom || this.failed || options.zoomable === false) return
    const { scroller } = this
    const half = scroller.clientWidth / 2 * (isRtl(scroller) ? -1 : 1)
    // rtl: scroll offsets count down from zero, and so does the signed half
    const centerX = (scroller.scrollLeft + half) / (scroller.scrollWidth || 1)
    const centerY = (scroller.scrollTop + scroller.clientHeight / 2) / (scroller.scrollHeight || 1)
    this.zoom = zoom
    this.renderZoom(options)
    // rtl: signed like the offset above
    scroller.scrollLeft = centerX * scroller.scrollWidth - half
    scroller.scrollTop = centerY * scroller.scrollHeight - scroller.clientHeight / 2
    this.status.textContent = imageGalleryLabels(options.labels, options.i18n).zoomLevel(Math.round(zoom * 100))
  }

  private renderThumbs(view: ImageGalleryView) {
    syncChildren(this.grid, view.thumbs, () => {
      const image = create('img', 'image-gallery-thumb-img')
      image.setAttribute('loading', 'lazy')
      image.setAttribute('decoding', 'async')
      const button = createButton('image-gallery-thumb')
      button.append(image)
      const item = create('li', 'image-gallery-item')
      item.append(button)
      return item
    }, (item, thumb) => {
      const button = item.querySelector('.image-gallery-thumb')!
      const image = button.querySelector('img')!
      setAttribute(button, 'aria-label', thumb.name)
      setAttribute(image, 'alt', thumb.alt)
      setAttribute(image, 'width', thumb.width)
      setAttribute(image, 'height', thumb.height)
      setAttribute(image, 'src', thumb.src)
      if (thumb.caption) setText(adopt(button, 'span', 'image-gallery-thumb-caption'), thumb.caption)
      else button.querySelector('.image-gallery-thumb-caption')?.remove()
    })
  }

  private renderZoom(options: ImageGalleryOptions) {
    const labels = imageGalleryLabels(options.labels, options.i18n)
    this.zoomGroup.hidden = options.zoomable === false
    this.stage.style.setProperty('--image-gallery-zoom', String(this.zoom))
    setAttribute(this.stage, 'data-zoomed', this.zoom > 1 ? 'true' : undefined)
    setName(this.zoomOutButton, labels.zoomOut)
    const percent = `${Math.round(this.zoom * 100)}%`
    setName(this.zoomResetButton, `${labels.resetZoom}, ${percent}`)
    setName(this.zoomInButton, labels.zoomIn)
    setText(this.zoomResetButton, percent)
    // Not `disabled`: a disabled button drops focus, and with it every key of the viewer.
    setAttribute(this.zoomOutButton, 'aria-disabled', this.failed || this.zoom <= 1 ? 'true' : undefined)
    setAttribute(this.zoomResetButton, 'aria-disabled', this.failed || this.zoom === 1 ? 'true' : undefined)
    setAttribute(this.zoomInButton, 'aria-disabled', this.failed || this.zoom >= 3 ? 'true' : undefined)
  }

  private announce() {
    const options = this.readOptions()
    const labels = imageGalleryLabels(options.labels, options.i18n)
    const index = this.currentIndex(options)
    const name = labels.imageOf(index + 1, options.items.length, options.items[index]?.alt ?? '')
    this.status.textContent = this.failed ? `${name}. ${labels.loadError}` : name
  }

  private renderViewer() {
    const options = this.readOptions()
    const labels = imageGalleryLabels(options.labels, options.i18n)
    const { items } = options
    const total = items.length
    const index = this.currentIndex(options)
    const item = this.isOpen(options) ? items[index] : undefined
    const source = item && safeMediaUrl(item.fullSrc ?? item.src)

    // Also covers an index or an item that the owner changed.
    const shown = item ? `${index}\u0000${source}` : ''
    const changed = shown !== this.shown
    if (changed) {
      this.shown = shown
      this.zoom = 1
      this.failed = Boolean(item && !source)
      // The full-size image loads only while it is viewed.
      setAttribute(this.image, 'src', source)
      setAttribute(this.stage, 'data-loading', source && !(this.image.complete && this.image.naturalWidth) ? 'true' : undefined)
      if (item) this.announce()
      else this.status.textContent = ''
    }

    setName(this.closeButton, labels.close)
    setName(this.previousButton, labels.previous)
    setName(this.nextButton, labels.next)
    this.previousButton.hidden = this.nextButton.hidden = this.strip.hidden = total <= 1
    const loop = options.loop ?? true
    setAttribute(this.previousButton, 'aria-disabled', !loop && index <= 0 ? 'true' : undefined)
    setAttribute(this.nextButton, 'aria-disabled', !loop && index >= total - 1 ? 'true' : undefined)

    setText(this.counter, total ? labels.counter(index + 1, total) : '')
    this.image.alt = item?.alt ?? ''
    this.image.hidden = this.failed
    setText(this.error, labels.loadError)
    this.error.hidden = !this.failed
    setText(this.caption, item?.caption ?? '')
    this.caption.hidden = !item?.caption

    setAttribute(this.strip, 'aria-label', labels.thumbnails)
    syncChildren(this.strip, items, () => {
      const image = document.createElement('img')
      image.setAttribute('loading', 'lazy')
      image.setAttribute('decoding', 'async')
      image.alt = ''
      const button = createButton('image-gallery-strip-item')
      button.append(image)
      return button
    }, (button, entry, position) => {
      setAttribute(button, 'aria-label', labels.imageOf(position + 1, total, entry.alt))
      setAttribute(button, 'aria-current', position === index ? 'true' : undefined)
      setAttribute(button.firstElementChild!, 'src', safeMediaUrl(entry.src))
    })
    if (changed && item) this.revealThumb()
    this.renderZoom(options)
  }
}
