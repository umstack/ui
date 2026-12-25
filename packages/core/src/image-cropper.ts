import { mergeAriaIds } from './a11y.js'
import { inlineArrowStep } from './direction.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import { isSafeMediaUrl, readBlobAsDataUrl } from './media-device.js'
import type { ValidationBehavior } from './types.js'

export type ImageCropperVariant = 'flat' | 'bordered' | 'faded'
export type ImageRotation = 0 | 90 | 180 | 270

/** Normalized crop region (0..1) plus rotation, zoom, and horizontal flip. */
export interface ImageCropValue {
  src: string
  x: number
  y: number
  width: number
  height: number
  rotation: ImageRotation
  zoom: number
  flipX: boolean
}

export interface ImageCropperLabels {
  field: string
  chooseImage: string
  replaceImage: string
  removeImage: string
  rotateLeft: string
  rotateRight: string
  flipHorizontal: string
  zoom: string
  resetCrop: string
  empty: string
  stageLabel: string
  cropFrameLabel: string
  required: string
  invalidFile: string
  rotated: (degrees: number) => string
  zoomed: (percent: number) => string
  flipped: (active: boolean) => string
  loaded: string
  removed: string
  cropReset: string
}

export interface ImageCropperOptions {
  /** Serialized `ImageCropValue` JSON string, or empty when no image is chosen. */
  value?: string
  defaultValue?: string
  /** Optional initial image URL when `defaultValue` is not set. */
  src?: string
  /** Target crop width / height ratio (for example `1` for square, `16 / 9` for wide). */
  aspectRatio?: number
  minZoom?: number
  maxZoom?: number
  accept?: string
  labels?: Partial<ImageCropperLabels>
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  label?: string
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  description?: string
  errorMessage?: string
  validationBehavior?: ValidationBehavior
}

export interface ImageCropperView {
  value: string
  crop: ImageCropValue | null
  hasImage: boolean
  src: string
  rotation: ImageRotation
  zoom: number
  zoomPercent: number
  minZoom: number
  maxZoom: number
  flipX: boolean
  /** CSS percentage coordinates for the crop overlay box. */
  frameStyle: {
    insetInlineStart: string
    insetBlockStart: string
    inlineSize: string
    blockSize: string
  }
  /** CSS transform applied to the preview image. */
  imageTransform: string
  accept: string
  labels: ImageCropperLabels
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  behavior: ValidationBehavior
  inputRequired: boolean
  locked: boolean
  canEdit: boolean
  status: string
}

const defaultLabels: ImageCropperLabels = {
  field: 'Image cropper',
  chooseImage: 'Choose image',
  replaceImage: 'Replace image',
  removeImage: 'Remove',
  rotateLeft: 'Rotate left 90°',
  rotateRight: 'Rotate right 90°',
  flipHorizontal: 'Flip horizontal',
  zoom: 'Zoom',
  resetCrop: 'Reset crop',
  empty: 'No image selected. Choose an image to crop and rotate.',
  stageLabel: 'Image crop preview',
  cropFrameLabel: 'Crop area. Use arrow keys to move, Shift with arrows for larger steps.',
  required: 'Choose an image before submitting.',
  invalidFile: 'Choose a valid image file.',
  rotated: degrees => `Rotated to ${degrees}°`,
  zoomed: percent => `Zoom ${percent}%`,
  flipped: active => active ? 'Flipped horizontally' : 'Horizontal flip removed',
  loaded: 'Image ready to crop',
  removed: 'Image removed',
  cropReset: 'Crop reset',
}

const minCropSize = 0.1
const defaultMinZoom = 1
const defaultMaxZoom = 3

function round4(value: number): number {
  return Math.round(value * 10000) / 10000
}

export function normalizeRotation(degrees: number): ImageRotation {
  const normalized = ((Math.round(degrees / 90) * 90) % 360 + 360) % 360
  return (normalized === 90 || normalized === 180 || normalized === 270 ? normalized : 0)
}

/** Clamps crop coordinates, dimensions, aspect ratio, zoom, and rotation into valid bounds. */
export function clampCrop(
  crop: Partial<ImageCropValue> & { src: string },
  options: { aspectRatio?: number; minZoom?: number; maxZoom?: number } = {},
): ImageCropValue {
  const minZoom = Math.max(0.5, options.minZoom ?? defaultMinZoom)
  const maxZoom = Math.max(minZoom, options.maxZoom ?? defaultMaxZoom)
  const zoom = round4(Math.min(maxZoom, Math.max(minZoom, Number.isFinite(crop.zoom) ? crop.zoom! : 1)))
  const rotation = normalizeRotation(Number.isFinite(crop.rotation) ? crop.rotation! : 0)
  const flipX = Boolean(crop.flipX)

  let width = Number.isFinite(crop.width) ? Math.min(1, Math.max(minCropSize, crop.width!)) : 0.8
  let height = Number.isFinite(crop.height) ? Math.min(1, Math.max(minCropSize, crop.height!)) : 0.8

  if (options.aspectRatio && Number.isFinite(options.aspectRatio) && options.aspectRatio > 0) {
    const ratio = options.aspectRatio
    if (ratio >= 1) {
      width = Math.min(1, Math.max(minCropSize, width))
      height = width / ratio
      if (height > 1) {
        height = 1
        width = Math.min(1, height * ratio)
      }
    } else {
      height = Math.min(1, Math.max(minCropSize, height))
      width = height * ratio
      if (width > 1) {
        width = 1
        height = Math.min(1, width / ratio)
      }
    }
  }

  const maxX = Math.max(0, 1 - width)
  const maxY = Math.max(0, 1 - height)
  const rawX = Number.isFinite(crop.x) ? crop.x! : (1 - width) / 2
  const rawY = Number.isFinite(crop.y) ? crop.y! : (1 - height) / 2
  const x = round4(Math.min(maxX, Math.max(0, rawX)))
  const y = round4(Math.min(maxY, Math.max(0, rawY)))

  return {
    src: crop.src.trim(),
    x,
    y,
    width: round4(width),
    height: round4(height),
    rotation,
    zoom,
    flipX,
  }
}

export function defaultCropForImage(src: string, options: { aspectRatio?: number; minZoom?: number; maxZoom?: number } = {}): ImageCropValue {
  return clampCrop({ src, x: 0.1, y: 0.1, width: 0.8, height: 0.8, rotation: 0, zoom: 1, flipX: false }, options)
}

export function moveCrop(crop: ImageCropValue, dx: number, dy: number): ImageCropValue {
  return clampCrop({ ...crop, x: crop.x + dx, y: crop.y + dy })
}

export function rotateCrop(crop: ImageCropValue, deltaDegrees: 90 | -90): ImageCropValue {
  return { ...crop, rotation: normalizeRotation(crop.rotation + deltaDegrees) }
}

/** Parses a serialized JSON crop value, rejecting unsafe image URLs and malformed data. */
export function parseImageCropValue(
  raw: string | undefined | null,
  options: { aspectRatio?: number; minZoom?: number; maxZoom?: number } = {},
): ImageCropValue | null {
  if (!raw || typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = JSON.parse(trimmed) as Partial<ImageCropValue>
    if (!parsed || typeof parsed !== 'object' || typeof parsed.src !== 'string') return null
    if (!isSafeMediaUrl(parsed.src, 'image')) return null
    return clampCrop(parsed as Partial<ImageCropValue> & { src: string }, options)
  } catch {
    return null
  }
}

export function formatImageCropValue(crop: ImageCropValue | null): string {
  if (!crop || !isSafeMediaUrl(crop.src, 'image')) return ''
  return JSON.stringify(crop)
}

/** Renders a cropped and rotated image to a PNG/JPEG/WebP Blob in browsers with Canvas support. */
export async function cropImageToBlob(
  crop: ImageCropValue,
  options: { type?: string; quality?: number; maxDimension?: number } = {},
): Promise<Blob | null> {
  if (typeof document === 'undefined' || !isSafeMediaUrl(crop.src, 'image')) return null
  const image = await new Promise<HTMLImageElement | null>(resolve => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = crop.src
  })
  if (!image || !image.naturalWidth || !image.naturalHeight) return null

  const rotated90 = crop.rotation === 90 || crop.rotation === 270
  const baseWidth = rotated90 ? image.naturalHeight : image.naturalWidth
  const baseHeight = rotated90 ? image.naturalWidth : image.naturalHeight
  const rawOutWidth = Math.max(1, Math.round(baseWidth * crop.width / crop.zoom))
  const rawOutHeight = Math.max(1, Math.round(baseHeight * crop.height / crop.zoom))
  const limit = options.maxDimension && options.maxDimension > 0 ? options.maxDimension : Infinity
  const scale = Math.min(1, limit / Math.max(rawOutWidth, rawOutHeight))
  const outWidth = Math.max(1, Math.round(rawOutWidth * scale))
  const outHeight = Math.max(1, Math.round(rawOutHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = outWidth
  canvas.height = outHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.save()
  ctx.translate(outWidth / 2, outHeight / 2)
  ctx.scale((crop.flipX ? -1 : 1) * crop.zoom * scale, crop.zoom * scale)
  ctx.rotate((crop.rotation * Math.PI) / 180)
  const offsetX = (0.5 - (crop.x + crop.width / 2)) * baseWidth
  const offsetY = (0.5 - (crop.y + crop.height / 2)) * baseHeight
  ctx.drawImage(image, -image.naturalWidth / 2 + offsetX, -image.naturalHeight / 2 + offsetY)
  ctx.restore()

  return new Promise(resolve => {
    canvas.toBlob(blob => resolve(blob), options.type ?? 'image/png', options.quality)
  })
}

/** Shared state machine for ImageCropper across all seven adapters. */
export class ImageCropperState {
  noValidate = false
  private options: ImageCropperOptions
  private readonly id: string
  private internalValue: string
  private lastRawValue: string
  private touched = false
  private fileError = ''
  private status = ''

  constructor(id: string, options: ImageCropperOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = this.resolveInitial(options)
    this.lastRawValue = this.rawValue
  }

  private resolveInitial(options: ImageCropperOptions): string {
    if (options.defaultValue) {
      const parsed = parseImageCropValue(options.defaultValue, this.bounds(options))
      if (parsed) return formatImageCropValue(parsed)
    }
    if (options.src && isSafeMediaUrl(options.src, 'image')) {
      return formatImageCropValue(defaultCropForImage(options.src, this.bounds(options)))
    }
    return ''
  }

  private bounds(options: ImageCropperOptions = this.options) {
    return {
      aspectRatio: options.aspectRatio,
      minZoom: options.minZoom,
      maxZoom: options.maxZoom,
    }
  }

  private get rawValue(): string { return this.options.value ?? this.internalValue }
  private get labels(): ImageCropperLabels { return { ...defaultLabels, ...this.options.labels } }

  get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  get crop(): ImageCropValue | null { return parseImageCropValue(this.rawValue, this.bounds()) }
  get value(): string { return formatImageCropValue(this.crop) }

  sync(options: ImageCropperOptions): void {
    this.options = options
    if (this.rawValue !== this.lastRawValue) {
      this.lastRawValue = this.rawValue
    }
  }

  setValue(value: string): void {
    const parsed = parseImageCropValue(value, this.bounds())
    this.internalValue = formatImageCropValue(parsed)
    this.lastRawValue = this.rawValue
    this.fileError = ''
  }

  loadImage(src: string): string | undefined {
    if (this.locked) return
    if (!isSafeMediaUrl(src, 'image')) {
      this.fileError = this.labels.invalidFile
      this.status = this.fileError
      return
    }
    this.fileError = ''
    const next = formatImageCropValue(defaultCropForImage(src, this.bounds()))
    return this.commit(next, this.labels.loaded)
  }

  setFileError(): void {
    this.fileError = this.labels.invalidFile
    this.status = this.fileError
  }

  move(dx: number, dy: number): string | undefined {
    const current = this.crop
    if (!current || this.locked) return
    const next = clampCrop(moveCrop(current, dx, dy), this.bounds())
    return this.commit(formatImageCropValue(next))
  }

  rotate(delta: 90 | -90): string | undefined {
    const current = this.crop
    if (!current || this.locked) return
    const next = clampCrop(rotateCrop(current, delta), this.bounds())
    return this.commit(formatImageCropValue(next), this.labels.rotated(next.rotation))
  }

  toggleFlipX(): string | undefined {
    const current = this.crop
    if (!current || this.locked) return
    const next = clampCrop({ ...current, flipX: !current.flipX }, this.bounds())
    return this.commit(formatImageCropValue(next), this.labels.flipped(next.flipX))
  }

  setZoom(zoom: number): string | undefined {
    const current = this.crop
    if (!current || this.locked || !Number.isFinite(zoom)) return
    const next = clampCrop({ ...current, zoom }, this.bounds())
    return this.commit(formatImageCropValue(next), this.labels.zoomed(Math.round(next.zoom * 100)))
  }

  resetCrop(): string | undefined {
    const current = this.crop
    if (!current || this.locked) return
    const next = defaultCropForImage(current.src, this.bounds())
    return this.commit(formatImageCropValue(next), this.labels.cropReset)
  }

  remove(): string | undefined {
    if (!this.crop || this.locked) return
    this.fileError = ''
    return this.commit('', this.labels.removed)
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.internalValue = this.resolveInitial(this.options)
    this.lastRawValue = this.rawValue
    this.touched = false
    this.fileError = ''
    this.status = ''
  }

  private commit(next: string, announcement?: string): string | undefined {
    if (next === this.value) return
    if (this.options.value === undefined) {
      this.internalValue = this.lastRawValue = next
      if (announcement !== undefined) this.status = announcement
    } else if (announcement !== undefined) {
      this.status = announcement
    }
    return next
  }

  get view(): ImageCropperView {
    const {
      errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required, accept,
    } = this.options
    const labels = this.labels
    const crop = this.crop
    const hasImage = crop !== null
    const minZoom = Math.max(0.5, this.options.minZoom ?? defaultMinZoom)
    const maxZoom = Math.max(minZoom, this.options.maxZoom ?? defaultMaxZoom)
    const zoom = crop?.zoom ?? 1
    const rotation = crop?.rotation ?? 0
    const flipX = crop?.flipX ?? false
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const missing = required && !this.locked && !hasImage ? labels.required : ''
    const error = errorMessage || this.fileError || (this.touched || behavior === 'aria' ? missing : '')
    const visibleLabel = !ariaLabelledby && !ariaLabel && !!label
    const scaleX = flipX ? -zoom : zoom
    return {
      value: this.value,
      crop,
      hasImage,
      src: crop?.src ?? '',
      rotation,
      zoom,
      zoomPercent: Math.round(zoom * 100),
      minZoom,
      maxZoom,
      flipX,
      frameStyle: {
        insetInlineStart: `${(crop?.x ?? 0.1) * 100}%`,
        insetBlockStart: `${(crop?.y ?? 0.1) * 100}%`,
        inlineSize: `${(crop?.width ?? 0.8) * 100}%`,
        blockSize: `${(crop?.height ?? 0.8) * 100}%`,
      },
      imageTransform: `scale(${scaleX}, ${zoom}) rotate(${rotation}deg)`,
      accept: accept ?? 'image/*',
      labels,
      groupLabel: ariaLabelledby || visibleLabel ? undefined : ariaLabel || labels.field,
      groupLabelledby: ariaLabelledby || (visibleLabel ? `${this.id}-label` : undefined),
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      behavior,
      inputRequired: !!required && !hasImage,
      locked: this.locked,
      canEdit: !this.locked && hasImage,
      status: this.status,
    }
  }
}

export function syncImageCropper(root: HTMLElement, view: ImageCropperView): void {
  const hidden = root.querySelector<HTMLInputElement>('.image-cropper-value')
  if (hidden && hidden.value !== view.value) hidden.value = view.value
  const zoom = root.querySelector<HTMLInputElement>('.image-cropper-zoom')
  const zoomText = String(view.zoom)
  if (zoom && zoom.value !== zoomText) zoom.value = zoomText
  const frame = root.querySelector<HTMLElement>('.image-cropper-frame')
  if (frame) {
    frame.style.insetInlineStart = view.frameStyle.insetInlineStart
    frame.style.insetBlockStart = view.frameStyle.insetBlockStart
    frame.style.inlineSize = view.frameStyle.inlineSize
    frame.style.blockSize = view.frameStyle.blockSize
  }
  const preview = root.querySelector<HTMLImageElement>('.image-cropper-image')
  if (preview) {
    preview.style.transform = view.imageTransform
  }
}

export interface ImageCropperBinding {
  onValueChange(value: string): void
  render(): void
}

export function connectImageCropper(
  root: HTMLElement,
  state: ImageCropperState,
  binding: ImageCropperBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events

  const commit = (value?: string) => {
    syncImageCropper(root, state.view)
    if (value !== undefined) binding.onValueChange(value)
    binding.render()
  }

  let drag: { pointerId: number; startX: number; startY: number; rect: DOMRect } | undefined

  root.addEventListener('change', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement)) return
    if (target.classList.contains('image-cropper-file')) {
      const file = target.files?.[0]
      target.value = ''
      if (!file || state.locked) return
      if (file.type && !file.type.startsWith('image/')) {
        state.setFileError()
        commit()
        return
      }
      void readBlobAsDataUrl(file, signal).then(url => {
        if (signal.aborted) return
        if (!url) {
          state.setFileError()
          commit()
          return
        }
        commit(state.loadImage(url))
      })
    }
  }, { signal })

  root.addEventListener('input', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('image-cropper-zoom')) return
    const next = Number(target.value)
    commit(state.setZoom(next))
  }, { signal })

  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('.image-cropper-button') : null
    if (!button || state.locked) return
    const action = button.dataset.action
    if (action === 'choose') {
      root.querySelector<HTMLInputElement>('.image-cropper-file')?.click()
    } else if (action === 'rotate-left') {
      commit(state.rotate(-90))
    } else if (action === 'rotate-right') {
      commit(state.rotate(90))
    } else if (action === 'flip') {
      commit(state.toggleFlipX())
    } else if (action === 'reset') {
      commit(state.resetCrop())
    } else if (action === 'remove') {
      commit(state.remove())
    }
  }, { signal })

  root.addEventListener('keydown', event => {
    const frame = event.target instanceof Element ? event.target.closest<HTMLElement>('.image-cropper-frame') : null
    if (!frame || state.locked || !state.crop) return
    const step = event.shiftKey ? 0.1 : 0.02
    let dx = 0
    let dy = 0
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      dx = (inlineArrowStep(event.key, frame) ?? 0) * step
    } else if (event.key === 'ArrowUp') {
      dy = -step
    } else if (event.key === 'ArrowDown') {
      dy = step
    } else {
      return
    }
    event.preventDefault()
    commit(state.move(dx, dy))
  }, { signal })

  root.addEventListener('pointerdown', event => {
    const frame = event.target instanceof Element ? event.target.closest<HTMLElement>('.image-cropper-frame') : null
    const stage = root.querySelector<HTMLElement>('.image-cropper-stage')
    if (!frame || !stage || state.locked || !state.crop || event.button !== 0) return
    const rect = stage.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    drag = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, rect }
    frame.setPointerCapture?.(event.pointerId)
  }, { signal })

  root.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pointerId) return
    const dx = (event.clientX - drag.startX) / drag.rect.width
    const dy = (event.clientY - drag.startY) / drag.rect.height
    drag.startX = event.clientX
    drag.startY = event.clientY
    commit(state.move(dx, dy))
  }, { signal })

  const endDrag = (event: PointerEvent) => {
    if (drag && event.pointerId === drag.pointerId) drag = undefined
  }
  root.addEventListener('pointerup', endDrag, { signal })
  root.addEventListener('pointercancel', endDrag, { signal })
  root.addEventListener('lostpointercapture', endDrag, { signal })

  connectFieldLifecycle(root, signal, {
    leave: () => {
      state.showValidation()
      commit()
    },
    invalid: () => {
      state.showValidation()
      commit()
    },
    reset: () => {
      drag = undefined
      state.reset()
      commit()
    },
    noValidateChange: noValidate => {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      commit()
    },
  })

  return () => {
    drag = undefined
    events.abort()
  }
}
