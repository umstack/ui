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
import { connectFormFile, mediaFileProblem, ObjectUrlSlot, syncFileValidity } from './media-file.js'
import type { MediaFileSource } from './media-file.js'
import { SignatureStroke } from './signature.js'
import type { ValidationBehavior } from './types.js'
import { formatFileSize } from './upload.js'

export type ImageAnnotatorVariant = 'flat' | 'bordered' | 'faded'
export type AnnotationTool = 'pen' | 'arrow' | 'rect' | 'text'

/** Every picture is this wide in drawing units, whatever its pixels are. The height follows its shape. */
export const annotationWidth = 1000

export interface AnnotationColorSwatch {
  value: string
  label: string
}

export type ImageAnnotationItem =
  | { id: string; kind: 'path'; path: string; color: string; strokeWidth: number }
  | { id: string; kind: 'arrow'; x1: number; y1: number; x2: number; y2: number; color: string; strokeWidth: number }
  | { id: string; kind: 'rect'; x: number; y: number; width: number; height: number; color: string; strokeWidth: number }
  | { id: string; kind: 'text'; x: number; y: number; text: string; color: string; fontSize: number }

export interface ImageAnnotationDocument {
  /** The chosen file, or the address of a stored picture. */
  source: MediaFileSource
  /** Drawing units of the picture. The marks use the same units. */
  width: number
  height: number
  items: ImageAnnotationItem[]
}

export interface ImageAnnotatorLabels {
  field: string
  chooseImage: string
  toolPen: string
  toolArrow: string
  toolRect: string
  toolText: string
  colorGroup: string
  noteLabel: string
  notePlaceholder: string
  addNote: string
  /** Adds an arrow or a box without a pointer. */
  addShape: string
  undo: string
  redo: string
  clear: string
  penItem: (index: number) => string
  arrowItem: (index: number) => string
  rectItem: (index: number) => string
  moveItem: (label: string) => string
  removeItem: (label: string) => string
  /** Position of the middle of a mark in percent, after it moved. */
  moved: (label: string, fromLeft: number, fromTop: number) => string
  emptyImage: string
  canvasLabel: string
  /** Text alternative of the drawing. */
  drawing: (labels: readonly string[]) => string
  required: string
  invalidFile: string
  tooLarge: (limit: string) => string
  loadFailed: string
  exportBlocked: string
  loading: string
  limitReached: string
  addedPen: string
  addedArrow: string
  addedRect: string
  addedText: (text: string) => string
  removedItem: string
  cleared: string
  undone: string
  redone: string
  imageLoaded: string
}

export interface ImageAnnotatorOptions {
  /** The picture with its marks. Pass it back from `onValueChange` to control the field. `null` has no marks. */
  value?: ImageAnnotationDocument | null
  defaultValue?: ImageAnnotationDocument | null
  /** Address of a stored picture to draw on. Submitted only together with marks. */
  src?: string
  alt?: string
  /** Longest side of the submitted picture in pixels. */
  maxDimension?: number
  /** Type of the submitted picture. Defaults to the type of the chosen file, or PNG. */
  outputType?: 'image/jpeg' | 'image/png' | 'image/webp'
  /** Largest accepted file in bytes. */
  maxSize?: number
  accept?: string
  colors?: readonly AnnotationColorSwatch[]
  strokeWidth?: number
  labels?: Partial<ImageAnnotatorLabels>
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

export interface AnnotationTextLine { text: string; x: number; y: number }

/** A mark with its spoken name. */
export type ImageAnnotationViewItem = ImageAnnotationItem & {
  label: string
  /** Wrapped lines of a text note, otherwise empty. */
  lines: readonly AnnotationTextLine[]
}

export interface ImageAnnotatorView {
  value: ImageAnnotationDocument | null
  /** Address of the picture, or empty. */
  src: string
  crossOrigin: 'anonymous' | undefined
  alt: string
  hasImage: boolean
  viewBox: string
  /** Width divided by height of the picture. */
  ratio: number
  items: readonly ImageAnnotationViewItem[]
  /** Text alternative of all marks. */
  drawingLabel: string
  livePath: string
  liveShape: { kind: 'arrow'; x1: number; y1: number; x2: number; y2: number } | { kind: 'rect'; x: number; y: number; width: number; height: number } | null
  tool: AnnotationTool
  color: string
  colors: readonly AnnotationColorSwatch[]
  strokeWidth: number
  noteText: string
  accept: string
  labels: ImageAnnotatorLabels
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  behavior: ValidationBehavior
  inputRequired: boolean
  /** Why the form cannot be sent yet, or empty. */
  blocker: string
  /** The picture is loaded and marks may be added. */
  canDraw: boolean
  /** The chosen tool can add its shape without a pointer. */
  canAddShape: boolean
  canUndo: boolean
  canRedo: boolean
  canClear: boolean
  locked: boolean
  status: string
}

export const defaultAnnotatorColors: readonly AnnotationColorSwatch[] = [
  { value: '#e11d48', label: 'Red' },
  { value: '#006fee', label: 'Blue' },
  { value: '#16a34a', label: 'Green' },
  { value: '#d97706', label: 'Amber' },
  { value: '#111827', label: 'Black' },
  { value: '#ffffff', label: 'White' },
]

const colorNames = /* @__PURE__ */ labelTable<Record<string, string>>(({ t }) => ({
  Red: t('imageAnnotator.colorRed', 'Red'),
  Blue: t('imageAnnotator.colorBlue', 'Blue'),
  Green: t('imageAnnotator.colorGreen', 'Green'),
  Amber: t('imageAnnotator.colorAmber', 'Amber'),
  Black: t('imageAnnotator.colorBlack', 'Black'),
  White: t('imageAnnotator.colorWhite', 'White'),
}))

/** The default colors with names in the language of the page. */
function annotatorColors(i18n: I18nContextValue | undefined): readonly AnnotationColorSwatch[] {
  const names = colorNames(undefined, i18n)
  return defaultAnnotatorColors.map(({ value, label }) => ({ value, label: names[label] ?? label }))
}

const imageAnnotatorLabels = /* @__PURE__ */ labelTable<ImageAnnotatorLabels>(({ t }) => ({
  field: t('imageAnnotator.field', 'Image annotator'),
  chooseImage: t('imageAnnotator.chooseImage', 'Choose picture'),
  toolPen: t('imageAnnotator.toolPen', 'Draw'),
  toolArrow: t('imageAnnotator.toolArrow', 'Arrow'),
  toolRect: t('imageAnnotator.toolRect', 'Box'),
  toolText: t('imageAnnotator.toolText', 'Text'),
  colorGroup: t('imageAnnotator.colorGroup', 'Annotation color'),
  noteLabel: t('imageAnnotator.noteLabel', 'Text note on picture'),
  notePlaceholder: t('imageAnnotator.notePlaceholder', 'Type a label to place on the picture'),
  addNote: t('imageAnnotator.addNote', 'Add note'),
  addShape: t('imageAnnotator.addShape', 'Add shape'),
  undo: t('imageAnnotator.undo', 'Undo'),
  redo: t('imageAnnotator.redo', 'Redo'),
  clear: t('imageAnnotator.clear', 'Clear'),
  penItem: index => t('imageAnnotator.penItem', 'Drawing {index}', { index }),
  arrowItem: index => t('imageAnnotator.arrowItem', 'Arrow {index}', { index }),
  rectItem: index => t('imageAnnotator.rectItem', 'Box {index}', { index }),
  moveItem: label => t('imageAnnotator.moveItem', '{label}. Arrow keys move it, Shift with arrow keys changes the size.', { label }),
  moved: (label, fromLeft, fromTop) => t('imageAnnotator.moved', '{label}: {left}% from the left, {top}% from the top', { label, left: fromLeft, top: fromTop }),
  removeItem: label => t('imageAnnotator.removeItem', 'Remove {label}', { label }),
  emptyImage: t('imageAnnotator.emptyImage', 'Choose a picture to draw and write on.'),
  canvasLabel: t('imageAnnotator.canvasLabel', 'Annotated picture'),
  drawing: labels => labels.length ? t('imageAnnotator.drawing', 'Marks: {items}', { items: labels.join(', ') }) : t('imageAnnotator.noMarks', 'No marks'),
  required: t('imageAnnotator.required', 'Draw a mark or add a text note on the picture.'),
  invalidFile: t('imageAnnotator.invalidFile', 'Choose a valid image file.'),
  tooLarge: limit => t('imageAnnotator.tooLarge', 'The picture is larger than {limit}. Choose a smaller one.', { limit }),
  loadFailed: t('imageAnnotator.loadFailed', 'The picture could not be loaded. Choose another picture.'),
  exportBlocked: t('imageAnnotator.exportBlocked', 'This picture is from another site that does not allow changing it. Choose a file from your device.'),
  loading: t('imageAnnotator.loading', 'Wait until the picture is ready.'),
  limitReached: t('imageAnnotator.limitReached', 'No more marks can be added.'),
  addedPen: t('imageAnnotator.addedPen', 'Drawing stroke added'),
  addedArrow: t('imageAnnotator.addedArrow', 'Arrow added'),
  addedRect: t('imageAnnotator.addedRect', 'Highlight box added'),
  addedText: text => t('imageAnnotator.addedText', 'Text note added: {text}', { text }),
  removedItem: t('imageAnnotator.removedItem', 'Annotation removed'),
  cleared: t('imageAnnotator.cleared', 'Annotations cleared'),
  undone: t('imageAnnotator.undone', 'Last annotation undone'),
  redone: t('imageAnnotator.redone', 'Annotation restored'),
  imageLoaded: t('imageAnnotator.imageLoaded', 'Picture loaded'),
}))

const hexColorPattern = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const svgPathPattern = /^M[MLQ\d. -]+$/
const maxItems = 200
const historyLimit = 60
const noteSize = 28
const lineHeight = 1.25
/** Average width of a character of the note font, as a part of its size. */
const characterWidth = 0.58

const between = (value: number, min: number, max: number) => Math.min(Math.max(min, max), Math.max(min, value))
const round = (value: number) => Math.round(value * 10) / 10
const finite = (value: unknown, fallback: number) => typeof value === 'number' && Number.isFinite(value) ? value : fallback
const safeColor = (color: unknown, fallback = '#e11d48') =>
  typeof color === 'string' && hexColorPattern.test(color.trim()) ? color.trim() : fallback
const safeStroke = (value: unknown) => between(Math.round(finite(value, 4)), 1, 24)

function readItem(raw: unknown, id: string, size: PictureSize): ImageAnnotationItem | undefined {
  if (!raw || typeof raw !== 'object') return
  const entry = raw as Record<string, unknown>
  const color = safeColor(entry.color)
  const strokeWidth = safeStroke(entry.strokeWidth)
  const across = (value: unknown) => round(between(finite(value, 0), 0, size.width))
  const down = (value: unknown) => round(between(finite(value, 0), 0, size.height))
  switch (entry.kind) {
    case 'path':
      return typeof entry.path === 'string' && svgPathPattern.test(entry.path)
        ? { id, kind: 'path', path: entry.path, color, strokeWidth }
        : undefined
    case 'arrow':
      return { id, kind: 'arrow', x1: across(entry.x1), y1: down(entry.y1), x2: across(entry.x2), y2: down(entry.y2), color, strokeWidth }
    case 'rect': {
      const x = across(entry.x)
      const y = down(entry.y)
      const width = round(between(finite(entry.width, 0), 0, size.width - x))
      const height = round(between(finite(entry.height, 0), 0, size.height - y))
      return width && height ? { id, kind: 'rect', x, y, width, height, color, strokeWidth } : undefined
    }
    case 'text': {
      const text = typeof entry.text === 'string' ? entry.text.trim().slice(0, 140) : ''
      const fontSize = between(Math.round(finite(entry.fontSize, noteSize)), 12, 72)
      return text ? { id, kind: 'text', x: across(entry.x), y: down(entry.y), text, color, fontSize } : undefined
    }
    default:
      return undefined
  }
}

/**
 * Reads a picture with marks from outside, such as a stored one. Drops unknown marks, unsafe addresses,
 * colours and paths, and gives every mark its own id. Returns `null` for anything else.
 */
export function normalizeImageAnnotations(value: unknown): ImageAnnotationDocument | null {
  if (!value || typeof value !== 'object') return null
  const { source, items: rawItems, ...rest } = value as Partial<ImageAnnotationDocument>
  if (!(source instanceof Blob) && !(typeof source === 'string' && safeFieldUrl(source, 'image'))) return null
  if (!Array.isArray(rawItems)) return null
  const width = finite(rest.width, 0)
  const height = finite(rest.height, 0)
  if (width <= 0 || height <= 0) return null
  const items: ImageAnnotationItem[] = []
  const ids = new Set<string>()
  for (const raw of rawItems.slice(0, maxItems)) {
    const own = (raw as { id?: unknown } | null)?.id
    const id = typeof own === 'string' && own && !ids.has(own) ? own : freeId(ids)
    const item = readItem(raw, id, { width, height })
    if (!item) continue
    ids.add(id)
    items.push(item)
  }
  return { source: typeof source === 'string' ? source.trim() : source, width, height, items }
}

function freeId(ids: ReadonlySet<string>): string {
  let index = ids.size + 1
  while (ids.has(`item-${index}`)) index++
  return `item-${index}`
}

/** Splits a note into lines that stay inside the picture. */
export function annotationTextLines(item: Extract<ImageAnnotationItem, { kind: 'text' }>, size: PictureSize): AnnotationTextLine[] {
  const perLine = Math.max(4, Math.floor((size.width - item.x) / (item.fontSize * characterWidth)))
  const lines: string[] = []
  let line = ''
  for (const word of item.text.split(/\s+/)) {
    if (line && [...line, ...word].length + 1 > perLine) {
      lines.push(line)
      line = ''
    }
    let rest = [...(line ? `${line} ${word}` : word)]
    while (rest.length > perLine) {
      lines.push(rest.slice(0, perLine).join(''))
      rest = rest.slice(perLine)
    }
    line = rest.join('')
  }
  if (line) lines.push(line)
  const step = item.fontSize * lineHeight
  const first = between(item.y, item.fontSize, size.height - (lines.length - 1) * step - item.fontSize * 0.3)
  return lines.map((text, index) => ({ text, x: item.x, y: round(first + index * step) }))
}

export function arrowHeadPoints(x1: number, y1: number, x2: number, y2: number, size = 18): string {
  const angle = Math.atan2(y2 - y1, x2 - x1)
  const wing = (turn: number) => `${round(x2 - size * Math.cos(angle + turn))},${round(y2 - size * Math.sin(angle + turn))}`
  return `${x2},${y2} ${wing(-Math.PI / 6)} ${wing(Math.PI / 6)}`
}

type Box = { left: number; top: number; right: number; bottom: number }

function itemBox(item: ImageAnnotationItem): Box {
  if (item.kind === 'text') return { left: item.x, top: item.y, right: item.x, bottom: item.y }
  if (item.kind === 'rect') return { left: item.x, top: item.y, right: item.x + item.width, bottom: item.y + item.height }
  const numbers = item.kind === 'arrow' ? [item.x1, item.y1, item.x2, item.y2] : item.path.match(/-?\d+(?:\.\d+)?/g)!.map(Number)
  const xs = numbers.filter((_, index) => index % 2 === 0)
  const ys = numbers.filter((_, index) => index % 2 === 1)
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) }
}

function movedItem(item: ImageAnnotationItem, dx: number, dy: number, size: PictureSize): ImageAnnotationItem {
  const box = itemBox(item)
  const x = between(dx, -box.left, size.width - box.right)
  const y = between(dy, -box.top, size.height - box.bottom)
  if (item.kind === 'arrow') return { ...item, x1: round(item.x1 + x), y1: round(item.y1 + y), x2: round(item.x2 + x), y2: round(item.y2 + y) }
  if (item.kind !== 'path') return { ...item, x: round(item.x + x), y: round(item.y + y) }
  let index = 0
  return { ...item, path: item.path.replace(/-?\d+(?:\.\d+)?/g, number => String(round(Number(number) + (index++ % 2 ? y : x)))) }
}

function resizedItem(item: ImageAnnotationItem, dx: number, dy: number, size: PictureSize): ImageAnnotationItem {
  if (item.kind === 'arrow') return { ...item, x2: round(between(item.x2 + dx, 0, size.width)), y2: round(between(item.y2 + dy, 0, size.height)) }
  if (item.kind === 'rect') {
    return {
      ...item,
      width: round(between(item.width + dx, 10, size.width - item.x)),
      height: round(between(item.height + dy, 10, size.height - item.y)),
    }
  }
  // Up and right make a note larger.
  if (item.kind === 'text') return { ...item, fontSize: between(item.fontSize + Math.sign(dx - dy) * 2, 12, 72) }
  return item
}

function sameDocument(a: ImageAnnotationDocument | null, b: ImageAnnotationDocument | null): boolean {
  if (a === b) return true
  return !!a && !!b && a.source === b.source && a.width === b.width && a.height === b.height
    && JSON.stringify(a.items) === JSON.stringify(b.items)
}

function drawAnnotations(
  image: HTMLImageElement,
  doc: ImageAnnotationDocument,
  options: { maxDimension?: number; fontFamily?: string },
): HTMLCanvasElement | undefined {
  const natural = { width: image.naturalWidth, height: image.naturalHeight }
  const out = scaledSize(natural, pictureScale(natural, options.maxDimension))
  const target = createPictureCanvas(out)
  if (!target) return
  const { canvas, context } = target
  context.drawImage(image, 0, 0, out.width, out.height)
  context.scale(out.width / doc.width, out.height / doc.height)
  context.lineCap = context.lineJoin = 'round'
  context.direction = 'ltr'
  context.textAlign = 'left'
  for (const item of doc.items) {
    context.fillStyle = context.strokeStyle = item.color
    if (item.kind === 'text') {
      context.font = `600 ${item.fontSize}px ${options.fontFamily || 'sans-serif'}`
      for (const line of annotationTextLines(item, doc)) context.fillText(line.text, line.x, line.y)
      continue
    }
    context.lineWidth = item.strokeWidth
    if (item.kind === 'rect') context.strokeRect(item.x, item.y, item.width, item.height)
    else if (item.kind === 'path') context.stroke(new Path2D(item.path))
    else {
      context.stroke(new Path2D(`M${item.x1} ${item.y1}L${item.x2} ${item.y2}`))
      context.fill(new Path2D(`M${arrowHeadPoints(item.x1, item.y1, item.x2, item.y2).replaceAll(',', ' ').replace(/ (\S+ \S+) (\S+ \S+)$/, 'L$1L$2Z')}`))
    }
  }
  return canvas
}

/**
 * Makes the picture with its marks as a file, for sending it without a form. The result has the pixels of
 * the picture, up to about 16.7 million, and none of the hidden data of the original.
 */
export function annotationsToFile(doc: ImageAnnotationDocument, options: MediaExportOptions = {}): Promise<MediaExportResult> {
  return withPicture(doc.source, image => {
    const canvas = drawAnnotations(image, doc, options)
    return canvas ? encodePictureNow(canvas, doc.source, options) : { ok: false, reason: 'load' }
  })
}

type History = { undo: readonly (ImageAnnotationDocument | null)[]; redo: readonly (ImageAnnotationDocument | null)[] }
const noHistory: History = { undo: [], redo: [] }

/** Shared state of ImageAnnotator for every adapter. */
export class ImageAnnotatorState {
  noValidate = false
  private options: ImageAnnotatorOptions
  private readonly id: string
  private readonly urls = new ObjectUrlSlot()
  private internalValue: ImageAnnotationDocument | null
  private lastValue: ImageAnnotationDocument | null
  /** Chosen file that is not proven to be a picture yet. */
  private candidate: File | undefined
  private loaded: (PictureSize & { source: MediaFileSource }) | undefined
  /** Source that could not be loaded. */
  private broken: MediaFileSource | undefined
  /** Address that loads only without permission to copy it. */
  private protectedSource: MediaFileSource | undefined
  private toolState: AnnotationTool = 'pen'
  private colorState: string
  private noteDraft = ''
  private history: History = noHistory
  /** Change a controlled owner has not answered yet. */
  private pending: { value: ImageAnnotationDocument | null; history: History } | undefined
  /** Mark that is being moved with keys. All its steps are one undo step. */
  private moving: string | undefined
  private stroke: SignatureStroke | undefined
  private shape: { x1: number; y1: number; x2: number; y2: number } | undefined
  private touched = false
  /** Kept as a question to the labels, so that a new language changes the words of a message that is shown. */
  private fileProblem: ((labels: ImageAnnotatorLabels) => string) | undefined
  private status = ''

  constructor(id: string, options: ImageAnnotatorOptions = {}) {
    this.id = id
    this.options = options
    this.colorState = safeColor(options.colors?.[0]?.value, defaultAnnotatorColors[0]!.value)
    this.internalValue = options.defaultValue ?? null
    this.lastValue = this.value
  }

  private get fileError(): string { return this.fileProblem ? this.fileProblem(this.labels) : '' }
  private get labels(): ImageAnnotatorLabels { return imageAnnotatorLabels(this.options.labels, this.options.i18n) }
  private get accept(): string { return this.options.accept || 'image/*' }
  private get savedSrc(): string {
    const src = this.options.src
    return safeFieldUrl(src, 'image') ?? ''
  }
  private get source(): MediaFileSource | undefined { return this.candidate ?? this.value?.source ?? (this.savedSrc || undefined) }
  /** Drawing units of the shown picture, once it is loaded. */
  private get size(): PictureSize | undefined {
    const { loaded, value } = this
    if (!loaded || loaded.source !== this.source) return
    if (value && value.source === loaded.source) return { width: value.width, height: value.height }
    return { width: annotationWidth, height: Math.max(1, Math.round(annotationWidth * loaded.height / loaded.width)) }
  }
  private get strokeWidth(): number { return safeStroke(this.options.strokeWidth) }

  get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  get canDraw(): boolean { return !this.locked && !this.candidate && this.size !== undefined }
  get drawing(): boolean { return this.stroke !== undefined || this.shape !== undefined }
  get value(): ImageAnnotationDocument | null {
    return normalizeImageAnnotations(this.options.value !== undefined ? this.options.value : this.internalValue)
  }
  get tool(): AnnotationTool { return this.toolState }
  get exportBlocked(): boolean { return this.protectedSource !== undefined && this.protectedSource === this.source }

  connect(): void { this.urls.open() }
  disconnect(): void {
    this.candidate = undefined
    this.cancelPointer()
    this.urls.close()
  }

  sync(options: ImageAnnotatorOptions): void {
    this.options = options
    if (this.locked) {
      this.candidate = undefined
      this.cancelPointer()
    }
    const { value } = this
    if (sameDocument(value, this.lastValue)) return
    this.lastValue = value
    // A value the person did not ask for starts a new history.
    this.history = this.pending && sameDocument(this.pending.value, value) ? this.pending.history : noHistory
    this.pending = undefined
  }

  /** Replaces the uncontrolled value from code. */
  setValue(value: ImageAnnotationDocument | null): void {
    this.internalValue = value
    this.lastValue = this.value
    this.history = noHistory
    this.pending = undefined
    this.moving = undefined
    this.candidate = undefined
    this.cancelPointer()
  }

  setTool(tool: AnnotationTool): void { if (!this.locked) this.toolState = tool }
  setColor(color: string): void { if (!this.locked) this.colorState = safeColor(color, this.colorState) }
  setNoteDraft(text: string): void { if (!this.locked) this.noteDraft = text }

  /** Shows a chosen file. It replaces the picture when the browser proves that it is one. */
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
    this.cancelPointer()
  }

  imageLoaded(size: PictureSize): ImageAnnotationDocument | null | undefined {
    const { candidate, source } = this
    if (source === undefined) return
    this.loaded = { width: size.width, height: size.height, source }
    if (!candidate) return
    // Marks belong to the old picture. Undo brings both back.
    const units = this.size!
    this.candidate = undefined
    return this.request({ source: candidate, ...units, items: [] }, this.labels.imageLoaded)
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

  /** Coordinates are parts (0 to 1) of the shown picture. */
  startPointer(x: number, y: number): void {
    const { size } = this
    if (!this.canDraw || !size) return
    const [px, py] = this.place(x, y, size)
    if (this.toolState === 'pen') this.stroke = new SignatureStroke(px, py)
    else if (this.toolState !== 'text') this.shape = { x1: px, y1: py, x2: px, y2: py }
  }

  movePointer(x: number, y: number, final = false): void {
    const { size } = this
    if (!size) return
    const [px, py] = this.place(x, y, size)
    this.stroke?.add(px, py, final)
    if (this.shape) this.shape = { ...this.shape, x2: px, y2: py }
  }

  endPointer(): ImageAnnotationDocument | null | undefined {
    const { stroke, shape } = this
    this.cancelPointer()
    if (stroke) return this.append(id => ({ id, kind: 'path', path: stroke.path, color: this.colorState, strokeWidth: this.strokeWidth }), this.labels.addedPen)
    if (!shape) return
    // A tap instead of a drag puts a shape of the usual size there.
    return Math.hypot(shape.x2 - shape.x1, shape.y2 - shape.y1) < 4 ? this.addShape(shape.x1, shape.y1) : this.appendShape(shape)
  }

  cancelPointer(): void { this.stroke = this.shape = undefined }

  /** Adds the chosen shape around this place in drawing units, or in the middle of the picture. */
  addShape(x?: number, y?: number): ImageAnnotationDocument | null | undefined {
    const { size } = this
    if (!size) return
    const width = size.width * 0.3
    const height = size.height * 0.3
    const x1 = between((x ?? size.width / 2) - width / 2, 0, size.width - width)
    const y1 = between((y ?? size.height / 2) - height / 2, 0, size.height - height)
    return this.appendShape({ x1, y1, x2: x1 + width, y2: y1 + height })
  }

  addTextNote(text = this.noteDraft, x?: number, y?: number): ImageAnnotationDocument | null | undefined {
    const { size } = this
    const content = text.trim().slice(0, 140)
    if (!content || !size || !this.canDraw) return
    const notes = this.value?.items.filter(item => item.kind === 'text').length ?? 0
    const [px, py] = this.place(x ?? 0.06, y ?? 0.1 + notes % 8 * 0.1, size)
    const result = this.append(id => ({
      id,
      kind: 'text',
      // Room for a few characters, so that a note at the edge stays readable.
      x: round(between(px, 0, size.width - noteSize * 5)),
      y: py,
      text: content,
      color: this.colorState,
      fontSize: noteSize,
    }), this.labels.addedText(content))
    if (result !== undefined) this.noteDraft = ''
    return result
  }

  /** Moves a mark, or with `resize` changes its size. Steps are parts of the picture. */
  adjustItem(id: string, dx: number, dy: number, resize: boolean): ImageAnnotationDocument | null | undefined {
    const { value, size } = this
    const item = value?.items.find(entry => entry.id === id)
    if (!value || !item || !size || !this.canDraw) return
    const next = (resize ? resizedItem : movedItem)(item, dx * size.width, dy * size.height, size)
    const items = value.items.map(entry => entry === item ? next : entry)
    if (sameDocument(value, { ...value, items })) return
    const box = itemBox(next)
    const label = this.labelItems(value.items).find(entry => entry.id === id)!.label
    const announcement = this.labels.moved(
      label,
      Math.round((box.left + box.right) / 2 / size.width * 100),
      Math.round((box.top + box.bottom) / 2 / size.height * 100),
    )
    const continued = this.moving === id
    const result = this.apply({ ...value, items }, continued ? this.history : this.pushed(), announcement)
    this.moving = id
    return result
  }

  removeItem(id: string): ImageAnnotationDocument | null | undefined {
    const { value } = this
    if (this.locked || !value?.items.some(item => item.id === id)) return
    return this.request(this.withItems(value, value.items.filter(item => item.id !== id)), this.labels.removedItem)
  }

  undo(): ImageAnnotationDocument | null | undefined {
    const { undo, redo } = this.history
    if (this.locked || !undo.length) return
    return this.apply(undo.at(-1)!, { undo: undo.slice(0, -1), redo: [...redo, this.value] }, this.labels.undone)
  }

  redo(): ImageAnnotationDocument | null | undefined {
    const { undo, redo } = this.history
    if (this.locked || !redo.length) return
    return this.apply(redo.at(-1)!, { undo: [...undo, this.value], redo: redo.slice(0, -1) }, this.labels.redone)
  }

  clear(): ImageAnnotationDocument | null | undefined {
    const { value } = this
    if (this.locked || !value?.items.length) return
    return this.request(this.withItems(value, []), this.labels.cleared)
  }

  /** File for the form, drawn from the picture that is on the page. */
  createFile(image: HTMLImageElement | null, fontFamily?: string): File | undefined {
    const { value } = this
    if (!value || !image || !this.size || this.exportBlocked) return
    const { maxDimension, outputType: type } = this.options
    const canvas = drawAnnotations(image, value, { maxDimension, fontFamily })
    const result = canvas && encodePictureNow(canvas, value.source, { type })
    return result?.ok ? result.file : undefined
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.setValue(this.options.defaultValue ?? null)
    this.noteDraft = ''
    this.touched = false
    this.fileProblem = undefined
    this.status = ''
  }

  private place(x: number, y: number, size: PictureSize): [number, number] {
    return [round(between(x, 0, 1) * size.width), round(between(y, 0, 1) * size.height)]
  }

  /** Without marks a stored picture is unchanged, but a chosen one still has to be sent. */
  private withItems(doc: ImageAnnotationDocument, items: ImageAnnotationItem[]): ImageAnnotationDocument | null {
    return items.length || doc.source !== this.savedSrc ? { ...doc, items } : null
  }

  private appendShape(shape: { x1: number; y1: number; x2: number; y2: number }): ImageAnnotationDocument | null | undefined {
    const color = this.colorState
    const { strokeWidth, toolState } = this
    const x = Math.min(shape.x1, shape.x2)
    const y = Math.min(shape.y1, shape.y2)
    if (toolState === 'arrow') return this.append(id => ({ id, kind: 'arrow', ...shape, color, strokeWidth }), this.labels.addedArrow)
    if (toolState !== 'rect') return
    const width = Math.max(4, Math.abs(shape.x2 - shape.x1))
    const height = Math.max(4, Math.abs(shape.y2 - shape.y1))
    return this.append(id => ({ id, kind: 'rect', x, y, width, height, color, strokeWidth }), this.labels.addedRect)
  }

  private append(create: (id: string) => ImageAnnotationItem, announcement: string): ImageAnnotationDocument | null | undefined {
    const { source, size, value } = this
    if (!this.canDraw || source === undefined || !size) return
    const items = value?.items ?? []
    if (items.length >= maxItems) {
      this.status = this.labels.limitReached
      return
    }
    return this.request({ source, ...size, items: [...items, create(freeId(new Set(items.map(item => item.id))))] }, announcement)
  }

  private pushed(): History { return { undo: [...this.history.undo, this.value].slice(-historyLimit), redo: [] } }

  private request(next: ImageAnnotationDocument | null, announcement: string): ImageAnnotationDocument | null {
    return this.apply(next, this.pushed(), announcement)
  }

  private apply(next: ImageAnnotationDocument | null, history: History, announcement: string): ImageAnnotationDocument | null {
    this.moving = undefined
    this.fileProblem = undefined
    this.status = announcement
    if (this.options.value === undefined) {
      this.internalValue = this.lastValue = next
      this.history = history
    } else {
      this.pending = { value: next, history }
    }
    return next
  }

  private labelItems(items: readonly ImageAnnotationItem[]): { id: string; label: string }[] {
    const { labels } = this
    const counts = { path: 0, arrow: 0, rect: 0 }
    return items.map(item => {
      if (item.kind === 'text') return { id: item.id, label: item.text }
      const name = item.kind === 'path' ? labels.penItem : item.kind === 'arrow' ? labels.arrowItem : labels.rectItem
      return { id: item.id, label: name(++counts[item.kind]) }
    })
  }

  get view(): ImageAnnotatorView {
    const { errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required, disabled, alt, colors } = this.options
    const { labels, source, value, size, shape, canDraw } = this
    const units = size ?? value ?? { width: annotationWidth, height: annotationWidth * 0.625 }
    const names = this.labelItems(value?.items ?? [])
    const items = (value?.items ?? []).map((item, index): ImageAnnotationViewItem => ({
      ...item,
      label: names[index]!.label,
      lines: item.kind === 'text' ? annotationTextLines(item, units) : [],
    }))
    const hasImage = source !== undefined && source !== this.broken
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const problem = this.exportBlocked && value && !disabled ? labels.exportBlocked : ''
    const blocker = problem || (hasImage && !size && (this.candidate || value) ? labels.loading : '')
    const missing = required && !this.locked && items.length === 0 ? labels.required : ''
    const failed = source !== undefined && source === this.broken ? labels.loadFailed : ''
    const error = errorMessage || this.fileError || failed || problem || (this.touched || behavior === 'aria' ? missing : '')
    const visibleLabel = !ariaLabelledby && !ariaLabel && !!label
    const liveShape: ImageAnnotatorView['liveShape'] = !shape
      ? null
      : this.toolState === 'arrow'
        ? { kind: 'arrow', ...shape }
        : {
            kind: 'rect',
            x: Math.min(shape.x1, shape.x2),
            y: Math.min(shape.y1, shape.y2),
            width: Math.abs(shape.x2 - shape.x1),
            height: Math.abs(shape.y2 - shape.y1),
          }
    return {
      value,
      src: this.urls.urlOf(hasImage ? source : undefined),
      crossOrigin: needsCrossOrigin(source) && this.protectedSource !== source ? 'anonymous' : undefined,
      alt: alt ?? labels.canvasLabel,
      hasImage,
      viewBox: `0 0 ${units.width} ${units.height}`,
      ratio: units.width / units.height,
      items,
      drawingLabel: labels.drawing(items.map(item => item.label)),
      livePath: this.stroke?.path ?? '',
      liveShape,
      tool: this.toolState,
      color: this.colorState,
      colors: colors?.length ? colors : annotatorColors(this.options.i18n),
      strokeWidth: this.strokeWidth,
      noteText: this.noteDraft,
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
      canDraw,
      canAddShape: canDraw && (this.toolState === 'arrow' || this.toolState === 'rect'),
      canUndo: !this.locked && this.history.undo.length > 0,
      canRedo: !this.locked && this.history.redo.length > 0,
      canClear: !this.locked && items.length > 0,
      locked: this.locked,
      status: this.status,
    }
  }
}

export function syncImageAnnotator(root: HTMLElement, view: ImageAnnotatorView): void {
  root.querySelector<HTMLElement>('.image-annotator-stage')?.style.setProperty('--image-annotator-ratio', String(view.ratio))
  // Set here and not in the markup: a strict Content Security Policy blocks style attributes.
  for (const swatch of root.querySelectorAll<HTMLElement>('.image-annotator-color')) {
    swatch.style.backgroundColor = swatch.dataset.color ?? ''
  }
  const noteInput = root.querySelector<HTMLInputElement>('.image-annotator-note-input')
  if (noteInput && noteInput.value !== view.noteText) noteInput.value = view.noteText
  root.querySelector('.image-annotator-live')?.setAttribute('d', view.livePath)
  syncFileValidity(root.querySelector('.image-annotator-file'), view)
}

export interface ImageAnnotatorBinding {
  /** `null` when a stored picture has no marks. */
  onValueChange(value: ImageAnnotationDocument | null): void
  render(): void
}

export function connectImageAnnotator(
  root: HTMLElement,
  state: ImageAnnotatorState,
  binding: ImageAnnotatorBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events
  const fileInput = () => root.querySelector<HTMLInputElement>('.image-annotator-file')
  const noteInput = () => root.querySelector<HTMLInputElement>('.image-annotator-note-input')
  const picture = () => root.querySelector<HTMLImageElement>('.image-annotator-picture')
  const drawing = () => root.querySelector<SVGElement>('.image-annotator-svg')

  const commit = (value?: ImageAnnotationDocument | null) => {
    if (signal.aborted) return
    syncImageAnnotator(root, state.view)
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

  const place = (event: MouseEvent): [number, number] => {
    const box = drawing()?.getBoundingClientRect()
    return box?.width && box.height ? [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height] : [0, 0]
  }
  let pointer: number | undefined
  const paint = () => {
    syncImageAnnotator(root, state.view)
    // The pen paints itself. The other shapes are drawn by the framework.
    if (state.tool !== 'pen') binding.render()
  }

  root.addEventListener('pointerdown', event => {
    const surface = event.target instanceof Element ? event.target.closest('.image-annotator-stage') : null
    // A second finger must not break the stroke of the first one.
    if (!surface || pointer !== undefined || !state.canDraw || event.button !== 0 || state.tool === 'text') return
    pointer = event.pointerId
    state.startPointer(...place(event))
    surface.setPointerCapture?.(event.pointerId)
    paint()
  }, { signal })
  root.addEventListener('pointermove', event => {
    if (event.pointerId !== pointer) return
    state.movePointer(...place(event))
    paint()
  }, { signal })
  const endPointer = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return
    pointer = undefined
    if (event.type === 'pointercancel') {
      state.cancelPointer()
      commit()
      return
    }
    if (event.type === 'pointerup') state.movePointer(...place(event), true)
    commit(state.endPointer())
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) root.addEventListener(type, endPointer, { signal })

  root.addEventListener('input', event => {
    if (event.target === noteInput()) state.setNoteDraft(noteInput()!.value)
  }, { signal })

  root.addEventListener('keydown', event => {
    if (event.target === noteInput()) {
      // Enter adds the note. It must not send the form with the note left behind.
      if (event.key !== 'Enter' || event.isComposing) return
      event.preventDefault()
      commit(state.addTextNote())
      return
    }
    const item = event.target instanceof Element ? event.target.closest<HTMLElement>('.image-annotator-item') : null
    const surface = drawing()
    if (!item?.dataset.itemId || !surface) return
    // The picture is always left to right: a picture has no reading direction.
    const dx = inlineArrowStep(event.key, surface) ?? 0
    const dy = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0
    if (!dx && !dy) return
    event.preventDefault()
    commit(state.adjustItem(item.dataset.itemId, dx * 0.02, dy * 0.02, event.shiftKey))
  }, { signal })

  root.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    // A native file input ignores `readonly`, so opening it must be stopped by hand.
    if (event.target === fileInput() && state.locked) event.preventDefault()
    if (state.locked) return
    // On click and not on pointerdown: the press itself takes the focus away from the text field.
    if (state.tool === 'text' && state.canDraw && event.target.closest('.image-annotator-stage')) {
      const value = state.addTextNote(undefined, ...place(event))
      if (value === undefined) noteInput()?.focus()
      commit(value)
      return
    }
    const color = event.target.closest<HTMLElement>('.image-annotator-color')?.dataset.color
    if (color) {
      state.setColor(color)
      commit()
      return
    }
    const remove = event.target.closest<HTMLElement>('.image-annotator-remove-item')
    if (remove?.dataset.itemId) {
      // The button disappears with its mark, so the focus moves on first.
      const row = remove.closest('li')
      const next = (row?.nextElementSibling ?? row?.previousElementSibling)?.querySelector<HTMLElement>('.image-annotator-remove-item')
      ;(next ?? noteInput())?.focus()
      commit(state.removeItem(remove.dataset.itemId))
      return
    }
    const button = event.target.closest<HTMLElement>('.image-annotator-button')
    const action = button?.dataset.action
    if (action === 'choose') fileInput()?.click()
    else if (action === 'tool') {
      state.setTool(button!.dataset.tool as AnnotationTool)
      commit()
    } else if (action === 'add-shape') commit(state.addShape())
    else if (action === 'add-note') commit(state.addTextNote())
    else if (action === 'undo') commit(state.undo())
    else if (action === 'redo') commit(state.redo())
    else if (action === 'clear') commit(state.clear())
  }, { signal })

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

  connectFormFile(root, signal, fileInput, () => {
    const surface = drawing()
    return state.createFile(picture(), surface ? getComputedStyle(surface).fontFamily : undefined)
  })

  connectFieldLifecycle(root, signal, {
    leave: () => {
      if (state.drawing) return
      state.showValidation()
      commit()
    },
    invalid: () => {
      state.showValidation()
      commit()
    },
    reset: () => {
      pointer = undefined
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
    pointer = undefined
    events.abort()
    state.disconnect()
  }
}
