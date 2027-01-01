import { mergeAriaIds } from './a11y.js'
import { inlineArrowStep } from './direction.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import {
  createPictureCanvas,
  encodePictureNow,
  needsCrossOrigin,
  pictureScale,
  scaledSize,
  withPicture,
} from './media-canvas.js'
import type { MediaExportOptions, MediaExportResult, PictureSize } from './media-canvas.js'
import { safeFieldUrl } from './media-device.js'
import { connectFormFile, emptyFormFile, mediaFileProblem, ObjectUrlSlot, syncFileValidity } from './media-file.js'
import type { MediaFileSource } from './media-file.js'
import type { ValidationBehavior } from './types.js'
import { formatFileSize } from './upload.js'

export type ImageCropperVariant = 'flat' | 'bordered' | 'faded'
export type ImageRotation = 0 | 90 | 180 | 270

/**
 * Part of a picture. `x`, `y`, `width` and `height` are fractions (0 to 1) of the picture as the person
 * sees it: first rotated clockwise by `rotation`, then mirrored when `flipX` is set.
 */
export interface ImageCropValue {
  /** The chosen file, or the address of a stored picture. */
  source: MediaFileSource
  x: number
  y: number
  width: number
  height: number
  rotation: ImageRotation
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
  /** Slider when the shape is fixed by `aspectRatio`. */
  size: string
  width: string
  height: string
  resetCrop: string
  empty: string
  stageLabel: string
  cropFrameLabel: string
  required: string
  invalidFile: string
  tooLarge: (limit: string) => string
  loadFailed: string
  exportBlocked: string
  loading: string
  /** Size of the result in pixels. */
  result: (width: number, height: number) => string
  rotated: (degrees: number) => string
  flipped: (active: boolean) => string
  loaded: string
  removed: string
  cropReset: string
}

export interface ImageCropperOptions {
  /** The current crop. Pass it back from `onValueChange` to control the field; `null` means nothing was chosen. */
  value?: ImageCropValue | null
  defaultValue?: ImageCropValue | null
  /** Address of a stored picture to crop. Shown until the person chooses or removes a picture. */
  src?: string
  /** Width divided by height of the result in pixels, for example `1` for a square. Without it any shape is possible. */
  aspectRatio?: number
  /** Longest side of the submitted picture in pixels. */
  maxDimension?: number
  /** Type of the submitted picture. Defaults to the type of the chosen file, or PNG. */
  outputType?: 'image/jpeg' | 'image/png' | 'image/webp'
  accept?: string
  /** Largest accepted file in bytes, before cropping. */
  maxSize?: number
  labels?: Partial<ImageCropperLabels>
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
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
  value: ImageCropValue | null
  hasImage: boolean
  /** Address of the picture, or empty. */
  src: string
  crossOrigin: 'anonymous' | undefined
  /** The picture is loaded, so the frame has a place. */
  ready: boolean
  rotation: ImageRotation
  flipX: boolean
  /** Width divided by height of the rotated picture. */
  ratio: number
  /** Percent of the picture, for the sliders. */
  widthPercent: number
  heightPercent: number
  maxWidthPercent: number
  /** One slider changes both sides. */
  fixedShape: boolean
  resultText: string
  accept: string
  labels: ImageCropperLabels
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  behavior: ValidationBehavior
  inputRequired: boolean
  /** Why the form cannot be sent yet, or empty. */
  blocker: string
  locked: boolean
  canEdit: boolean
  canRemove: boolean
  status: string
}

const imageCropperLabels = /* @__PURE__ */ labelTable<ImageCropperLabels>(({ t }) => ({
  field: t('imageCropper.field', 'Image cropper'),
  chooseImage: t('imageCropper.chooseImage', 'Choose image'),
  replaceImage: t('imageCropper.replaceImage', 'Replace image'),
  removeImage: t('imageCropper.removeImage', 'Remove'),
  rotateLeft: t('imageCropper.rotateLeft', 'Rotate left 90°'),
  rotateRight: t('imageCropper.rotateRight', 'Rotate right 90°'),
  flipHorizontal: t('imageCropper.flipHorizontal', 'Flip horizontal'),
  size: t('imageCropper.size', 'Crop size'),
  width: t('imageCropper.width', 'Crop width'),
  height: t('imageCropper.height', 'Crop height'),
  resetCrop: t('imageCropper.resetCrop', 'Reset crop'),
  empty: t('imageCropper.empty', 'No image selected. Choose an image to crop and rotate.'),
  stageLabel: t('imageCropper.stageLabel', 'Image crop preview'),
  cropFrameLabel: t('imageCropper.cropFrameLabel', 'Crop area. Use arrow keys to move, Shift with arrows for larger steps.'),
  required: t('imageCropper.required', 'Choose an image before submitting.'),
  invalidFile: t('imageCropper.invalidFile', 'Choose a valid image file.'),
  tooLarge: limit => t('imageCropper.tooLarge', 'The image is larger than {limit}. Choose a smaller one.', { limit }),
  loadFailed: t('imageCropper.loadFailed', 'The image could not be loaded. Choose another image.'),
  exportBlocked: t('imageCropper.exportBlocked', 'This image is from another site that does not allow changing it. Choose a file from your device.'),
  loading: t('imageCropper.loading', 'Wait until the image is ready.'),
  result: (width, height) => t('imageCropper.result', '{width} × {height} px', { width, height }),
  rotated: degrees => t('imageCropper.rotated', 'Rotated to {degrees}°', { degrees }),
  flipped: active => active ? t('imageCropper.flipped', 'Flipped horizontally') : t('imageCropper.unflipped', 'Horizontal flip removed'),
  loaded: t('imageCropper.loaded', 'Image ready to crop'),
  removed: t('imageCropper.removed', 'Image removed'),
  cropReset: t('imageCropper.cropReset', 'Crop reset'),
}))

const minPart = 0.05

export function normalizeRotation(degrees: number): ImageRotation {
  const turned = (Math.round(degrees / 90) * 90 % 360 + 360) % 360
  return turned === 90 || turned === 180 || turned === 270 ? turned : 0
}

/** Size of the picture after its rotation. */
export function rotatedPictureSize(size: PictureSize, rotation: ImageRotation): PictureSize {
  return rotation === 90 || rotation === 270 ? { width: size.height, height: size.width } : size
}

const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const finite = (value: unknown, fallback: number) => typeof value === 'number' && Number.isFinite(value) ? value : fallback

/** Largest width, as a fraction, at which the fixed shape still fits into the picture. */
function widestPart(size: PictureSize, aspectRatio: number): number {
  return Math.min(1, size.height * aspectRatio / size.width)
}

/**
 * Keeps a crop inside its picture. With `size` (the picture before rotation) it also applies `aspectRatio`
 * and moves the edges to whole pixels, so the frame on screen is exactly what is saved.
 */
export function clampCrop(
  crop: Partial<ImageCropValue> & { source: MediaFileSource },
  options: { aspectRatio?: number; size?: PictureSize } = {},
): ImageCropValue {
  const rotation = normalizeRotation(finite(crop.rotation, 0))
  let width = between(finite(crop.width, 1), minPart, 1)
  let height = between(finite(crop.height, 1), minPart, 1)
  let x = finite(crop.x, (1 - width) / 2)
  let y = finite(crop.y, (1 - height) / 2)
  if (options.size) {
    const picture = rotatedPictureSize(options.size, rotation)
    const { aspectRatio } = options
    // A new shape keeps the middle of the old one.
    const middleX = x + width / 2
    const middleY = y + height / 2
    let pixelsWide = Math.max(1, Math.round(width * picture.width))
    let pixelsHigh = Math.max(1, Math.round(height * picture.height))
    if (aspectRatio && aspectRatio > 0 && Number.isFinite(aspectRatio)) {
      const largest = Math.max(1, Math.floor(widestPart(picture, aspectRatio) * picture.width + 1e-6))
      const fits = Math.min(pixelsWide, largest)
      const high = between(Math.round(fits / aspectRatio), 1, picture.height)
      if (fits !== pixelsWide || high !== pixelsHigh) {
        pixelsWide = fits
        pixelsHigh = high
        x = middleX - fits / picture.width / 2
        y = middleY - high / picture.height / 2
      }
    }
    width = pixelsWide / picture.width
    height = pixelsHigh / picture.height
    x = between(Math.round(x * picture.width), 0, picture.width - pixelsWide) / picture.width
    y = between(Math.round(y * picture.height), 0, picture.height - pixelsHigh) / picture.height
  }
  return {
    source: crop.source,
    x: between(x, 0, 1 - width),
    y: between(y, 0, 1 - height),
    width,
    height,
    rotation,
    flipX: Boolean(crop.flipX),
  }
}

/** Turns what the person sees by a quarter. The frame turns with the picture. */
export function rotateCrop(crop: ImageCropValue, delta: 90 | -90): ImageCropValue {
  // The picture is mirrored after it is rotated, so a mirrored picture turns the other way inside.
  const rotation = normalizeRotation(crop.rotation + (crop.flipX ? -delta : delta))
  const { x, y, width, height } = crop
  return delta === 90
    ? { ...crop, rotation, x: 1 - y - height, y: x, width: height, height: width }
    : { ...crop, rotation, x: y, y: 1 - x - width, width: height, height: width }
}

export function flipCrop(crop: ImageCropValue): ImageCropValue {
  return { ...crop, flipX: !crop.flipX, x: 1 - crop.x - crop.width }
}

/** Reads a crop from outside, such as a stored one. Returns `null` for anything else and for unsafe addresses. */
export function normalizeImageCrop(value: unknown): ImageCropValue | null {
  if (!value || typeof value !== 'object') return null
  const { source } = value as { source?: unknown }
  if (source instanceof Blob) return clampCrop(value as ImageCropValue)
  if (typeof source !== 'string' || !safeFieldUrl(source, 'image')) return null
  return clampCrop({ ...value, source: source.trim() })
}

/** The part of the rotated picture in whole pixels. */
export function cropPixels(crop: ImageCropValue, size: PictureSize): { x: number; y: number; width: number; height: number } {
  const picture = rotatedPictureSize(size, crop.rotation)
  const width = between(Math.round(crop.width * picture.width), 1, picture.width)
  const height = between(Math.round(crop.height * picture.height), 1, picture.height)
  return {
    x: between(Math.round(crop.x * picture.width), 0, picture.width - width),
    y: between(Math.round(crop.y * picture.height), 0, picture.height - height),
    width,
    height,
  }
}

function drawCrop(image: HTMLImageElement, crop: ImageCropValue, maxDimension?: number): HTMLCanvasElement | undefined {
  const size = { width: image.naturalWidth, height: image.naturalHeight }
  const picture = rotatedPictureSize(size, crop.rotation)
  const part = cropPixels(crop, size)
  const out = scaledSize(part, pictureScale(part, maxDimension))
  const target = createPictureCanvas(out)
  if (!target) return
  const { canvas, context } = target
  context.scale(out.width / part.width, out.height / part.height)
  context.translate(-part.x, -part.y)
  if (crop.flipX) {
    context.translate(picture.width, 0)
    context.scale(-1, 1)
  }
  context.translate(picture.width / 2, picture.height / 2)
  context.rotate(crop.rotation * Math.PI / 180)
  context.translate(-size.width / 2, -size.height / 2)
  context.drawImage(image, 0, 0, size.width, size.height)
  return canvas
}

/**
 * Makes the cropped picture as a file, for sending it without a form. The result has exactly the pixels of
 * the frame, up to about 16.7 million, and none of the hidden data of the original.
 */
export function cropImageToFile(crop: ImageCropValue, options: MediaExportOptions = {}): Promise<MediaExportResult> {
  return withPicture(crop.source, image => {
    const canvas = drawCrop(image, crop, options.maxDimension)
    return canvas ? encodePictureNow(canvas, crop.source, options) : { ok: false, reason: 'load' }
  })
}

type LoadedPicture = PictureSize & { source: MediaFileSource }

/** Shared state of ImageCropper for every adapter. */
export class ImageCropperState {
  noValidate = false
  private options: ImageCropperOptions
  private readonly id: string
  private readonly urls = new ObjectUrlSlot()
  private internalValue: ImageCropValue | null
  /** The stored picture was removed or replaced by the person. */
  private srcRemoved = false
  /** Chosen file that is not proven to be a picture yet. */
  private candidate: File | undefined
  private loaded: LoadedPicture | undefined
  /** Source that could not be loaded. */
  private broken: MediaFileSource | undefined
  /** Address that loads only without permission to copy it. */
  private protectedSource: MediaFileSource | undefined
  private touched = false
  /** Kept as a question to the labels, so that a new language changes the words of a message that is shown. */
  private fileProblem: ((labels: ImageCropperLabels) => string) | undefined
  private status = ''

  constructor(id: string, options: ImageCropperOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = options.defaultValue ?? null
  }

  private get fileError(): string { return this.fileProblem ? this.fileProblem(this.labels) : '' }
  private get labels(): ImageCropperLabels { return imageCropperLabels(this.options.labels, this.options.i18n) }
  private get accept(): string { return this.options.accept || 'image/*' }
  private get savedSrc(): string {
    const src = this.options.src
    return safeFieldUrl(src, 'image') ?? ''
  }
  private get own(): ImageCropValue | null {
    return normalizeImageCrop(this.options.value !== undefined ? this.options.value : this.internalValue)
  }
  /** What the owner or the person set, or the stored picture, before the picture is known. */
  private get wish(): (Partial<ImageCropValue> & { source: MediaFileSource }) | null {
    return this.own ?? (!this.srcRemoved && this.savedSrc ? { source: this.savedSrc } : null)
  }
  private get source(): MediaFileSource | undefined { return this.candidate ?? this.wish?.source }

  get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  /** Size of the shown picture before rotation, once it is loaded. */
  get size(): PictureSize | undefined { return this.loaded && this.loaded.source === this.source ? this.loaded : undefined }
  get value(): ImageCropValue | null {
    const wish = this.wish
    if (!wish || wish.source === this.broken) return null
    const size = this.loaded?.source === wish.source ? this.loaded : undefined
    return size || 'width' in wish ? clampCrop(wish, { aspectRatio: this.options.aspectRatio, size }) : null
  }
  get removedStored(): boolean { return this.srcRemoved && this.savedSrc !== '' }
  get exportBlocked(): boolean { return this.protectedSource !== undefined && this.protectedSource === this.wish?.source }

  connect(): void { this.urls.open() }
  disconnect(): void {
    this.candidate = undefined
    this.urls.close()
  }

  sync(options: ImageCropperOptions): void {
    if (options.src !== this.options.src) this.srcRemoved = false
    this.options = options
    if (this.locked) this.candidate = undefined
  }

  /** Replaces the uncontrolled crop from code. */
  setValue(value: ImageCropValue | null): void {
    this.internalValue = value
    this.candidate = undefined
    this.fileProblem = undefined
  }

  /** Shows a chosen file. It becomes the value when the browser proves that it is a picture. */
  chooseFile(file: File): void {
    if (this.locked) return
    const { maxSize } = this.options
    const problem = mediaFileProblem(file, { accept: this.accept, maxSize })
    if (problem) {
      this.fileProblem = labels => problem === 'size' && maxSize !== undefined
        ? labels.tooLarge(formatFileSize(maxSize))
        : labels.invalidFile
      return
    }
    this.fileProblem = undefined
    this.broken = undefined
    this.candidate = file
  }

  imageLoaded(size: PictureSize): ImageCropValue | undefined {
    const { candidate, source } = this
    if (source === undefined) return
    this.loaded = { width: size.width, height: size.height, source }
    if (!candidate) return
    this.candidate = undefined
    this.srcRemoved = true
    this.status = this.labels.loaded
    return this.commit(clampCrop({ source: candidate }, { aspectRatio: this.options.aspectRatio, size }))
  }

  imageFailed(): void {
    const { source } = this
    if (this.candidate) {
      this.candidate = undefined
      this.fileProblem = labels => labels.invalidFile
    } else if (needsCrossOrigin(source) && this.protectedSource !== source) {
      // The other site may only forbid copies. Load it again as a plain picture to know.
      this.protectedSource = source
    } else {
      this.broken = source
      this.protectedSource = undefined
    }
  }

  move(dx: number, dy: number): ImageCropValue | undefined {
    const current = this.editable
    return current ? this.change({ ...current, x: current.x + dx, y: current.y + dy }) : undefined
  }

  /** Puts the middle of the frame at this place, given as parts (0 to 1) of the shown picture. */
  center(x: number, y: number): ImageCropValue | undefined {
    const current = this.editable
    return current ? this.change({ ...current, x: x - current.width / 2, y: y - current.height / 2 }) : undefined
  }

  /** Changes the size around the middle of the frame. With a fixed shape the height follows. */
  resize(side: 'width' | 'height', part: number): ImageCropValue | undefined {
    const current = this.editable
    if (!current || !Number.isFinite(part)) return
    const next = { ...current, [side]: between(part, minPart, 1) }
    next.x += (current.width - next.width) / 2
    next.y += (current.height - next.height) / 2
    return this.change(next)
  }

  /** Puts the corner opposite to the start of the frame at this place, for a drag. */
  dragCorner(start: ImageCropValue, dx: number, dy: number): ImageCropValue | undefined {
    const { size } = this
    if (!this.editable || !size) return
    const width = between(start.width + dx, minPart, 1 - start.x)
    const { aspectRatio } = this.options
    if (!aspectRatio) return this.change({ ...start, width, height: between(start.height + dy, minPart, 1 - start.y) })
    const picture = rotatedPictureSize(size, start.rotation)
    const heightFor = picture.width / aspectRatio / picture.height
    const fits = Math.min(width, (1 - start.y) / heightFor)
    return this.change({ ...start, width: fits, height: fits * heightFor })
  }

  moveTo(start: ImageCropValue, dx: number, dy: number): ImageCropValue | undefined {
    return this.editable ? this.change({ ...start, x: start.x + dx, y: start.y + dy }) : undefined
  }

  rotate(delta: 90 | -90): ImageCropValue | undefined {
    const current = this.editable
    if (!current) return
    const next = rotateCrop(current, delta)
    this.status = this.labels.rotated(next.rotation)
    if (!this.options.aspectRatio) return this.change(next)
    // A fixed shape does not turn. The frame keeps its size in pixels and its middle.
    const { width, height } = cropPixels(current, this.size!)
    const picture = rotatedPictureSize(this.size!, next.rotation)
    const part = { width: width / picture.width, height: height / picture.height }
    return this.change({
      ...next,
      ...part,
      x: next.x + (next.width - part.width) / 2,
      y: next.y + (next.height - part.height) / 2,
    })
  }

  toggleFlipX(): ImageCropValue | undefined {
    const current = this.editable
    if (!current) return
    this.status = this.labels.flipped(!current.flipX)
    return this.change(flipCrop(current))
  }

  resetCrop(): ImageCropValue | undefined {
    const current = this.editable
    if (!current) return
    this.status = this.labels.cropReset
    return this.change({ source: current.source })
  }

  remove(): null | undefined {
    if (this.locked || this.source === undefined) return
    this.candidate = undefined
    this.fileProblem = undefined
    this.srcRemoved = true
    this.status = this.labels.removed
    return this.commit(null)
  }

  /** File for the form, drawn from the picture that is on the page. */
  createFile(image: HTMLImageElement | null): File | undefined {
    const { value } = this
    // The server already has an untouched stored picture. A new copy on every save would also lose quality.
    if (!this.own) return this.removedStored ? emptyFormFile() : undefined
    if (!value || !image || !this.size || this.exportBlocked) return undefined
    const { maxDimension, outputType: type } = this.options
    const canvas = drawCrop(image, value, maxDimension)
    const result = canvas && encodePictureNow(canvas, value.source, { type })
    return result?.ok ? result.file : undefined
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.internalValue = this.options.defaultValue ?? null
    this.candidate = undefined
    this.srcRemoved = false
    this.touched = false
    this.fileProblem = undefined
    this.status = ''
  }

  private get editable(): ImageCropValue | null {
    return this.locked || !this.size || this.candidate || this.exportBlocked ? null : this.value
  }

  private change(next: Partial<ImageCropValue> & { source: MediaFileSource }): ImageCropValue | undefined {
    const current = this.value
    const crop = clampCrop(next, { aspectRatio: this.options.aspectRatio, size: this.size })
    if (current && (['x', 'y', 'width', 'height', 'rotation', 'flipX'] as const).every(key => current[key] === crop[key])) return
    return this.commit(crop)
  }

  private commit<Value extends ImageCropValue | null>(next: Value): Value {
    if (this.options.value === undefined) this.internalValue = next
    return next
  }

  get view(): ImageCropperView {
    const { errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required, disabled, aspectRatio } = this.options
    const { labels, source, value, size } = this
    const ready = size !== undefined
    const hasImage = source !== undefined && source !== this.broken
    const picture = rotatedPictureSize(size ?? { width: 16, height: 10 }, value?.rotation ?? 0)
    const result = value && size ? cropPixels(value, size) : undefined
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const problem = this.exportBlocked && !disabled ? labels.exportBlocked : ''
    // A stored picture that nobody changed stays as it is on the server, so it must not stop the form.
    const blocker = (this.own && problem) || (hasImage && !ready ? labels.loading : '')
    const missing = required && !this.locked && !hasImage ? labels.required : ''
    const failed = source !== undefined && source === this.broken ? labels.loadFailed : ''
    const error = errorMessage || this.fileError || failed || problem || (this.touched || behavior === 'aria' ? missing : '')
    const visibleLabel = !ariaLabelledby && !ariaLabel && !!label
    return {
      value,
      hasImage,
      src: hasImage ? this.urls.urlOf(source) : this.urls.urlOf(undefined),
      crossOrigin: needsCrossOrigin(source) && this.protectedSource !== source ? 'anonymous' : undefined,
      ready,
      rotation: value?.rotation ?? 0,
      flipX: value?.flipX ?? false,
      ratio: picture.width / picture.height,
      widthPercent: Math.round((value?.width ?? 1) * 100),
      heightPercent: Math.round((value?.height ?? 1) * 100),
      maxWidthPercent: aspectRatio && aspectRatio > 0 ? Math.max(5, Math.round(widestPart(picture, aspectRatio) * 100)) : 100,
      fixedShape: !!aspectRatio && aspectRatio > 0,
      resultText: result ? labels.result(result.width, result.height) : '',
      accept: this.accept,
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
      inputRequired: !!missing,
      blocker,
      locked: this.locked,
      canEdit: this.editable !== null,
      canRemove: !this.locked && source !== undefined,
      status: this.status,
    }
  }
}

const percent = (value: number) => `${value * 100}%`

export function syncImageCropper(root: HTMLElement, view: ImageCropperView): void {
  const canvas = root.querySelector<HTMLElement>('.image-cropper-canvas')
  canvas?.style.setProperty('--image-cropper-ratio', String(view.ratio))
  const image = root.querySelector<HTMLImageElement>('.image-cropper-image')
  if (image) {
    const turned = view.rotation === 90 || view.rotation === 270
    // A picture lying on its side is as wide as the box is high.
    image.style.inlineSize = turned ? percent(1 / view.ratio) : '100%'
    image.style.blockSize = turned ? percent(view.ratio) : '100%'
    image.style.transform = `${view.flipX ? 'scaleX(-1) ' : ''}rotate(${view.rotation}deg)`
  }
  const frame = root.querySelector<HTMLElement>('.image-cropper-frame')
  if (frame && view.value) {
    frame.style.insetInlineStart = percent(view.value.x)
    frame.style.insetBlockStart = percent(view.value.y)
    frame.style.inlineSize = percent(view.value.width)
    frame.style.blockSize = percent(view.value.height)
  }
  for (const [side, value] of [['width', view.widthPercent], ['height', view.heightPercent]] as const) {
    const slider = root.querySelector<HTMLInputElement>(`.image-cropper-size[data-side="${side}"]`)
    if (slider && slider.value !== String(value)) slider.value = String(value)
  }
  syncFileValidity(root.querySelector('.image-cropper-file'), view)
}

export interface ImageCropperBinding {
  /** `null` after the picture was removed. */
  onValueChange(value: ImageCropValue | null): void
  render(): void
}

export function connectImageCropper(
  root: HTMLElement,
  state: ImageCropperState,
  binding: ImageCropperBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events
  const fileInput = () => root.querySelector<HTMLInputElement>('.image-cropper-file')
  const picture = () => root.querySelector<HTMLImageElement>('.image-cropper-image')

  const commit = (value?: ImageCropValue | null) => {
    if (signal.aborted) return
    syncImageCropper(root, state.view)
    if (value !== undefined) binding.onValueChange(value)
    binding.render()
  }

  const pictureLoaded = () => {
    const image = picture()
    // A late event of the previous picture must not describe the new one.
    if (!image || !image.getAttribute('src') || image.getAttribute('src') !== state.view.src) return
    if (image.naturalWidth && image.naturalHeight) {
      commit(state.imageLoaded({ width: image.naturalWidth, height: image.naturalHeight }))
    } else {
      state.imageFailed()
      commit()
    }
  }
  // `load` and `error` do not bubble.
  root.addEventListener('load', event => { if (event.target === picture()) pictureLoaded() }, { capture: true, signal })
  root.addEventListener('error', event => {
    if (event.target !== picture() || picture()!.getAttribute('src') !== state.view.src) return
    state.imageFailed()
    commit()
  }, { capture: true, signal })

  root.addEventListener('change', event => {
    const input = fileInput()
    if (!input || event.target !== input) return
    const file = input.files?.[0]
    // The field adds the result to the form itself, so choosing the same file again must count as a change.
    input.value = ''
    if (!file) return
    state.chooseFile(file)
    commit()
  }, { signal })

  root.addEventListener('input', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('image-cropper-size')) return
    commit(state.resize(target.dataset.side === 'height' ? 'height' : 'width', Number(target.value) / 100))
  }, { signal })

  root.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    // A native file input ignores `readonly`, so opening it must be stopped by hand.
    if (event.target === fileInput() && state.locked) event.preventDefault()
    // For people who cannot drag. The click that ends a drag lands on the frame.
    const canvas = event.target.closest('.image-cropper-canvas')
    if (canvas && !event.target.closest('.image-cropper-frame')) {
      const box = canvas.getBoundingClientRect()
      if (box.width && box.height) commit(state.center((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height))
      return
    }
    const button = event.target.closest<HTMLElement>('.image-cropper-button')
    if (!button || state.locked) return
    const action = button.dataset.action
    if (action === 'choose') fileInput()?.click()
    else if (action === 'rotate-left') commit(state.rotate(-90))
    else if (action === 'rotate-right') commit(state.rotate(90))
    else if (action === 'flip') commit(state.toggleFlipX())
    else if (action === 'reset') commit(state.resetCrop())
    else if (action === 'remove') commit(state.remove())
  }, { signal })

  root.addEventListener('keydown', event => {
    const frame = event.target instanceof Element ? event.target.closest('.image-cropper-frame') : null
    const { value, size } = state
    if (!frame || !value || !size) return
    const { width, height } = rotatedPictureSize(size, value.rotation)
    const step = event.shiftKey ? 0.1 : 0.01
    // The picture box is always left to right: a picture has no reading direction.
    const dx = inlineArrowStep(event.key, frame) ?? 0
    const dy = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0
    if (!dx && !dy) return
    event.preventDefault()
    commit(state.move(dx * Math.max(step, 1 / width), dy * Math.max(step, 1 / height)))
  }, { signal })

  let drag: { pointerId: number; x: number; y: number; box: DOMRect; corner: boolean; start: ImageCropValue } | undefined
  root.addEventListener('pointerdown', event => {
    const target = event.target instanceof Element ? event.target : null
    const frame = target?.closest<HTMLElement>('.image-cropper-frame')
    const box = root.querySelector('.image-cropper-canvas')?.getBoundingClientRect()
    if (!frame || drag || event.button !== 0 || !box?.width || !box.height || !state.view.canEdit) return
    const corner = target!.closest('.image-cropper-handle') !== null
    drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, box, corner, start: state.value! }
    frame.setPointerCapture?.(event.pointerId)
  }, { signal })
  root.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pointerId) return
    // Measured from the start of the drag, so rounding to whole pixels never adds up.
    const dx = (event.clientX - drag.x) / drag.box.width
    const dy = (event.clientY - drag.y) / drag.box.height
    commit(drag.corner ? state.dragCorner(drag.start, dx, dy) : state.moveTo(drag.start, dx, dy))
  }, { signal })
  const endDrag = (event: PointerEvent) => { if (event.pointerId === drag?.pointerId) drag = undefined }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) root.addEventListener(type, endDrag, { signal })

  connectFormFile(root, signal, fileInput, () => state.createFile(picture()))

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

  state.connect()
  // A file gets its address only now, and a picture from the server may have loaded before this script ran.
  if (picture()?.complete) pictureLoaded()
  commit()

  return () => {
    drag = undefined
    events.abort()
    state.disconnect()
  }
}
