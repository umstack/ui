import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import { isSafeMediaUrl, readBlobAsDataUrl } from './media-device.js'
import { SignatureStroke } from './signature.js'
import type { ValidationBehavior } from './types.js'

export type ImageAnnotatorVariant = 'flat' | 'bordered' | 'faded'
export type AnnotationTool = 'pen' | 'arrow' | 'rect' | 'text'

export const annotatorWidth = 800
export const annotatorHeight = 500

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
  src: string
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
  undo: string
  redo: string
  clear: string
  removeItem: (label: string) => string
  emptyImage: string
  canvasLabel: string
  required: string
  invalidFile: string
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
  /** Serialized `ImageAnnotationDocument` JSON string, or empty when no annotations exist. */
  value?: string
  defaultValue?: string
  /** Picture URL or data URL shown underneath the annotations. */
  src?: string
  alt?: string
  accept?: string
  colors?: readonly AnnotationColorSwatch[]
  strokeWidth?: number
  labels?: Partial<ImageAnnotatorLabels>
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

export interface ImageAnnotatorView {
  value: string
  src: string
  alt: string
  hasImage: boolean
  items: readonly ImageAnnotationItem[]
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

const defaultLabels: ImageAnnotatorLabels = {
  field: 'Image annotator',
  chooseImage: 'Choose picture',
  toolPen: 'Draw',
  toolArrow: 'Arrow',
  toolRect: 'Box',
  toolText: 'Text',
  colorGroup: 'Annotation color',
  noteLabel: 'Text note on picture',
  notePlaceholder: 'Type a label to place on the picture',
  addNote: 'Add note',
  undo: 'Undo',
  redo: 'Redo',
  clear: 'Clear',
  removeItem: label => `Remove ${label}`,
  emptyImage: 'Choose a picture to draw and write on.',
  canvasLabel: 'Annotated picture',
  required: 'Draw a mark or add a text note on the picture.',
  invalidFile: 'Choose a valid image file.',
  addedPen: 'Drawing stroke added',
  addedArrow: 'Arrow added',
  addedRect: 'Highlight box added',
  addedText: text => `Text note added: ${text}`,
  removedItem: 'Annotation removed',
  cleared: 'Annotations cleared',
  undone: 'Last annotation undone',
  redone: 'Annotation restored',
  imageLoaded: 'Picture loaded',
}

const hexColorPattern = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const svgPathPattern = /^[MLQ0-9.\s-]+$/
const maxItems = 200
const historyLimit = 60

function safeColor(color: unknown, fallback = '#e11d48'): string {
  return typeof color === 'string' && hexColorPattern.test(color.trim()) ? color.trim() : fallback
}

function clampCoord(value: unknown, max: number): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : 0
  return Math.round(Math.min(max, Math.max(0, num)) * 10) / 10
}

function sanitizeItem(raw: unknown, index: number): ImageAnnotationItem | null {
  if (!raw || typeof raw !== 'object') return null
  const entry = raw as Record<string, unknown>
  const id = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim().slice(0, 48) : `ann-${index + 1}`
  const color = safeColor(entry.color)
  const strokeWidth = typeof entry.strokeWidth === 'number' && Number.isFinite(entry.strokeWidth)
    ? Math.min(24, Math.max(1, Math.round(entry.strokeWidth)))
    : 4

  if (entry.kind === 'path' && typeof entry.path === 'string' && svgPathPattern.test(entry.path.trim())) {
    return { id, kind: 'path', path: entry.path.trim(), color, strokeWidth }
  }
  if (entry.kind === 'arrow') {
    return {
      id,
      kind: 'arrow',
      x1: clampCoord(entry.x1, annotatorWidth),
      y1: clampCoord(entry.y1, annotatorHeight),
      x2: clampCoord(entry.x2, annotatorWidth),
      y2: clampCoord(entry.y2, annotatorHeight),
      color,
      strokeWidth,
    }
  }
  if (entry.kind === 'rect') {
    const x = clampCoord(entry.x, annotatorWidth)
    const y = clampCoord(entry.y, annotatorHeight)
    const width = clampCoord(entry.width, annotatorWidth - x)
    const height = clampCoord(entry.height, annotatorHeight - y)
    if (width < 2 || height < 2) return null
    return { id, kind: 'rect', x, y, width, height, color, strokeWidth }
  }
  if (entry.kind === 'text' && typeof entry.text === 'string') {
    const text = entry.text.trim().slice(0, 140)
    if (!text) return null
    const fontSize = typeof entry.fontSize === 'number' && Number.isFinite(entry.fontSize)
      ? Math.min(48, Math.max(12, Math.round(entry.fontSize)))
      : 22
    return {
      id,
      kind: 'text',
      x: clampCoord(entry.x, annotatorWidth),
      y: clampCoord(entry.y, annotatorHeight),
      text,
      color,
      fontSize,
    }
  }
  return null
}

export function parseImageAnnotations(raw: string | undefined | null): ImageAnnotationDocument | null {
  if (!raw || typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = JSON.parse(trimmed) as Partial<ImageAnnotationDocument>
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) return null
    const src = typeof parsed.src === 'string' && isSafeMediaUrl(parsed.src, 'image') ? parsed.src.trim() : ''
    const items: ImageAnnotationItem[] = []
    for (let i = 0; i < Math.min(parsed.items.length, maxItems); i++) {
      const clean = sanitizeItem(parsed.items[i], i)
      if (clean) items.push(clean)
    }
    if (items.length === 0) return null
    return { src, width: annotatorWidth, height: annotatorHeight, items }
  } catch {
    return null
  }
}

export function formatImageAnnotations(doc: ImageAnnotationDocument | null): string {
  if (!doc || doc.items.length === 0) return ''
  return JSON.stringify({
    src: doc.src && isSafeMediaUrl(doc.src, 'image') ? doc.src : '',
    width: annotatorWidth,
    height: annotatorHeight,
    items: doc.items,
  })
}

export function describeAnnotationItem(item: ImageAnnotationItem, index: number): string {
  if (item.kind === 'text') return item.text
  if (item.kind === 'arrow') return `Arrow ${index + 1}`
  if (item.kind === 'rect') return `Box ${index + 1}`
  return `Stroke ${index + 1}`
}

export function arrowHeadPoints(x1: number, y1: number, x2: number, y2: number, size = 14): string {
  const angle = Math.atan2(y2 - y1, x2 - x1)
  const leftX = Math.round((x2 - size * Math.cos(angle - Math.PI / 6)) * 10) / 10
  const leftY = Math.round((y2 - size * Math.sin(angle - Math.PI / 6)) * 10) / 10
  const rightX = Math.round((x2 - size * Math.cos(angle + Math.PI / 6)) * 10) / 10
  const rightY = Math.round((y2 - size * Math.sin(angle + Math.PI / 6)) * 10) / 10
  return `${x2},${y2} ${leftX},${leftY} ${rightX},${rightY}`
}

/** Shared state machine for ImageAnnotator across all seven adapters. */
export class ImageAnnotatorState {
  noValidate = false
  private options: ImageAnnotatorOptions
  private readonly id: string
  private internalValue: string
  private lastRawValue: string
  private customSrc = ''
  private toolState: AnnotationTool = 'pen'
  private colorState: string
  private noteDraft = ''
  private undoStack: string[] = []
  private redoStack: string[] = []
  private pending: { value: string; undo: string[]; redo: string[] } | undefined
  private stroke: SignatureStroke | undefined
  private shapeOrigin: [number, number] | undefined
  private shapeEnd: [number, number] | undefined
  private itemCounter = 0
  private touched = false
  private fileError = ''
  private status = ''

  constructor(id: string, options: ImageAnnotatorOptions = {}) {
    this.id = id
    this.options = options
    this.colorState = safeColor(options.colors?.[0]?.value, defaultAnnotatorColors[0]!.value)
    this.internalValue = formatImageAnnotations(parseImageAnnotations(options.defaultValue))
    this.lastRawValue = this.rawValue
  }

  private get rawValue(): string { return this.options.value ?? this.internalValue }
  private get labels(): ImageAnnotatorLabels { return { ...defaultLabels, ...this.options.labels } }
  private get doc(): ImageAnnotationDocument | null { return parseImageAnnotations(this.rawValue) }
  private get activeSrc(): string {
    if (this.customSrc) return this.customSrc
    const fromDoc = this.doc?.src
    if (fromDoc) return fromDoc
    return this.options.src && isSafeMediaUrl(this.options.src, 'image') ? this.options.src.trim() : ''
  }

  get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  get drawing(): boolean { return this.stroke !== undefined || this.shapeOrigin !== undefined }
  get value(): string { return formatImageAnnotations(this.doc) }
  get tool(): AnnotationTool { return this.toolState }
  get strokeWidth(): number {
    const w = this.options.strokeWidth
    return w !== undefined && Number.isFinite(w) ? Math.min(24, Math.max(1, Math.round(w))) : 4
  }

  sync(options: ImageAnnotatorOptions): void {
    this.options = options
    if (this.locked) {
      this.stroke = undefined
      this.shapeOrigin = this.shapeEnd = undefined
    }
    if (this.rawValue !== this.lastRawValue) {
      this.lastRawValue = this.rawValue
      if (this.pending?.value === this.rawValue) {
        this.undoStack = this.pending.undo
        this.redoStack = this.pending.redo
      } else {
        this.undoStack = []
        this.redoStack = []
      }
      this.pending = undefined
    }
  }

  setValue(value: string): void {
    this.internalValue = formatImageAnnotations(parseImageAnnotations(value))
    this.lastRawValue = this.rawValue
    this.undoStack = []
    this.redoStack = []
    this.pending = undefined
    this.stroke = undefined
    this.shapeOrigin = this.shapeEnd = undefined
  }

  setTool(tool: AnnotationTool): void {
    if (this.locked) return
    this.toolState = tool
  }

  setColor(color: string): void {
    if (this.locked) return
    this.colorState = safeColor(color, this.colorState)
  }

  setNoteDraft(text: string): void {
    if (this.locked) return
    this.noteDraft = text
  }

  loadImage(src: string): void {
    if (this.locked) return
    if (!isSafeMediaUrl(src, 'image')) {
      this.fileError = this.labels.invalidFile
      this.status = this.fileError
      return
    }
    this.fileError = ''
    this.customSrc = src.trim()
    this.status = this.labels.imageLoaded
  }

  setFileError(): void {
    this.fileError = this.labels.invalidFile
    this.status = this.fileError
  }

  startPointer(x: number, y: number): void {
    if (this.locked) return
    const cx = clampCoord(x, annotatorWidth)
    const cy = clampCoord(y, annotatorHeight)
    if (this.toolState === 'pen') {
      this.stroke = new SignatureStroke(cx, cy)
    } else if (this.toolState === 'arrow' || this.toolState === 'rect') {
      this.shapeOrigin = [cx, cy]
      this.shapeEnd = [cx, cy]
    }
  }

  movePointer(x: number, y: number, final = false): void {
    const cx = clampCoord(x, annotatorWidth)
    const cy = clampCoord(y, annotatorHeight)
    if (this.stroke) {
      this.stroke.add(cx, cy, final)
    } else if (this.shapeOrigin) {
      this.shapeEnd = [cx, cy]
    }
  }

  endPointer(): string | undefined {
    if (this.locked) {
      this.cancelPointer()
      return
    }
    if (this.stroke) {
      const path = this.stroke.path
      this.stroke = undefined
      if (!path) return
      return this.appendItem(
        { id: `item-${++this.itemCounter}`, kind: 'path', path, color: this.colorState, strokeWidth: this.strokeWidth },
        this.labels.addedPen,
      )
    }
    if (this.shapeOrigin && this.shapeEnd) {
      const [x1, y1] = this.shapeOrigin
      const [x2, y2] = this.shapeEnd
      this.shapeOrigin = this.shapeEnd = undefined
      const dx = Math.abs(x2 - x1)
      const dy = Math.abs(y2 - y1)
      if (dx < 3 && dy < 3) return
      if (this.toolState === 'arrow') {
        return this.appendItem(
          { id: `item-${++this.itemCounter}`, kind: 'arrow', x1, y1, x2, y2, color: this.colorState, strokeWidth: this.strokeWidth },
          this.labels.addedArrow,
        )
      }
      if (this.toolState === 'rect') {
        return this.appendItem(
          {
            id: `item-${++this.itemCounter}`,
            kind: 'rect',
            x: Math.min(x1, x2),
            y: Math.min(y1, y2),
            width: Math.max(4, dx),
            height: Math.max(4, dy),
            color: this.colorState,
            strokeWidth: this.strokeWidth,
          },
          this.labels.addedRect,
        )
      }
    }
    return undefined
  }

  cancelPointer(): void {
    this.stroke = undefined
    this.shapeOrigin = this.shapeEnd = undefined
  }

  /** Adds a text annotation (works both from clicking the image in text mode and via the keyboard note input). */
  addTextNote(text?: string, x?: number, y?: number): string | undefined {
    if (this.locked) return
    const content = (text ?? this.noteDraft).trim().slice(0, 140)
    if (!content) return
    const existingCount = this.doc?.items.length ?? 0
    const px = x !== undefined ? clampCoord(x, annotatorWidth) : clampCoord(80 + (existingCount % 4) * 140, annotatorWidth - 40)
    const py = y !== undefined ? clampCoord(y, annotatorHeight) : clampCoord(80 + Math.floor(existingCount / 4) * 56, annotatorHeight - 24)
    this.noteDraft = ''
    return this.appendItem(
      { id: `item-${++this.itemCounter}`, kind: 'text', x: px, y: py, text: content, color: this.colorState, fontSize: 22 },
      this.labels.addedText(content),
    )
  }

  removeItem(id: string): string | undefined {
    if (this.locked) return
    const current = this.doc
    if (!current) return
    const nextItems = current.items.filter(item => item.id !== id)
    if (nextItems.length === current.items.length) return
    const next = formatImageAnnotations(nextItems.length ? { ...current, items: nextItems } : null)
    return this.request(next, this.labels.removedItem)
  }

  undo(): string | undefined {
    if (this.locked || this.undoStack.length === 0) return
    const previous = this.undoStack.at(-1)!
    const nextUndo = this.undoStack.slice(0, -1)
    const nextRedo = [...this.redoStack, this.value].slice(-historyLimit)
    return this.apply(previous, nextUndo, nextRedo, this.labels.undone)
  }

  redo(): string | undefined {
    if (this.locked || this.redoStack.length === 0) return
    const next = this.redoStack.at(-1)!
    const nextRedo = this.redoStack.slice(0, -1)
    const nextUndo = [...this.undoStack, this.value].slice(-historyLimit)
    return this.apply(next, nextUndo, nextRedo, this.labels.redone)
  }

  clear(): string | undefined {
    if (this.locked || !this.doc?.items.length) return
    return this.request('', this.labels.cleared)
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.cancelPointer()
    this.customSrc = ''
    this.noteDraft = ''
    this.internalValue = formatImageAnnotations(parseImageAnnotations(this.options.defaultValue))
    this.lastRawValue = this.rawValue
    this.undoStack = []
    this.redoStack = []
    this.pending = undefined
    this.touched = false
    this.fileError = ''
    this.status = ''
  }

  private appendItem(item: ImageAnnotationItem, announcement: string): string | undefined {
    const items = [...(this.doc?.items ?? []), item].slice(-maxItems)
    const next = formatImageAnnotations({
      src: this.activeSrc,
      width: annotatorWidth,
      height: annotatorHeight,
      items,
    })
    return this.request(next, announcement)
  }

  private request(next: string, announcement: string): string | undefined {
    const current = this.value
    if (next === current) {
      this.pending = undefined
      return
    }
    const nextUndo = [...this.undoStack, current].slice(-historyLimit)
    return this.apply(next, nextUndo, [], announcement)
  }

  private apply(next: string, undo: string[], redo: string[], announcement: string): string {
    if (this.options.value === undefined) {
      this.internalValue = this.lastRawValue = next
      this.undoStack = undo
      this.redoStack = redo
    } else {
      this.pending = { value: next, undo, redo }
    }
    this.status = announcement
    return next
  }

  get view(): ImageAnnotatorView {
    const {
      errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required, accept, alt, colors,
    } = this.options
    const labels = this.labels
    const doc = this.doc
    const items = doc?.items ?? []
    const src = this.activeSrc
    const hasImage = src.length > 0
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const missing = required && !this.locked && items.length === 0 ? labels.required : ''
    const error = errorMessage || this.fileError || (this.touched || behavior === 'aria' ? missing : '')
    const visibleLabel = !ariaLabelledby && !ariaLabel && !!label
    let liveShape: ImageAnnotatorView['liveShape'] = null
    if (this.shapeOrigin && this.shapeEnd) {
      const [x1, y1] = this.shapeOrigin
      const [x2, y2] = this.shapeEnd
      if (this.toolState === 'arrow') {
        liveShape = { kind: 'arrow', x1, y1, x2, y2 }
      } else if (this.toolState === 'rect') {
        liveShape = {
          kind: 'rect',
          x: Math.min(x1, x2),
          y: Math.min(y1, y2),
          width: Math.abs(x2 - x1),
          height: Math.abs(y2 - y1),
        }
      }
    }
    return {
      value: this.value,
      src,
      alt: alt ?? labels.canvasLabel,
      hasImage,
      items,
      livePath: this.stroke?.path ?? '',
      liveShape,
      tool: this.toolState,
      color: this.colorState,
      colors: colors?.length ? colors : defaultAnnotatorColors,
      strokeWidth: this.strokeWidth,
      noteText: this.noteDraft,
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
      inputRequired: !!required && items.length === 0,
      canUndo: !this.locked && this.undoStack.length > 0,
      canRedo: !this.locked && this.redoStack.length > 0,
      canClear: !this.locked && items.length > 0,
      locked: this.locked,
      status: this.status,
    }
  }
}

export function syncImageAnnotator(root: HTMLElement, view: ImageAnnotatorView): void {
  const hidden = root.querySelector<HTMLInputElement>('.image-annotator-value')
  if (hidden && hidden.value !== view.value) hidden.value = view.value
  const noteInput = root.querySelector<HTMLInputElement>('.image-annotator-note-input')
  if (noteInput && noteInput.value !== view.noteText) noteInput.value = view.noteText
  const live = root.querySelector('.image-annotator-live')
  if (live) live.setAttribute('d', view.livePath)
}

export interface ImageAnnotatorBinding {
  onValueChange(value: string): void
  render(): void
}

export function connectImageAnnotator(
  root: HTMLElement,
  state: ImageAnnotatorState,
  binding: ImageAnnotatorBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events

  const commit = (value?: string) => {
    syncImageAnnotator(root, state.view)
    if (value !== undefined) binding.onValueChange(value)
    binding.render()
  }

  let activePointer: { id: number; surface: Element } | undefined

  const point = (event: PointerEvent, surface: Element): [number, number] => {
    const svg = surface.querySelector('svg')
    const box = (svg ?? surface).getBoundingClientRect()
    const scaleX = box.width > 0 ? annotatorWidth / box.width : 1
    const scaleY = box.height > 0 ? annotatorHeight / box.height : 1
    return [(event.clientX - box.left) * scaleX, (event.clientY - box.top) * scaleY]
  }

  const finishPointer = (event: PointerEvent) => {
    if (!activePointer || event.pointerId !== activePointer.id) return
    if (event.type === 'pointerup') {
      const [x, y] = point(event, activePointer.surface)
      state.movePointer(x, y, true)
    }
    activePointer = undefined
    commit(state.endPointer())
  }

  root.addEventListener('pointerdown', event => {
    const surface = event.target instanceof Element ? event.target.closest('.image-annotator-stage') : null
    if (!surface || state.locked || event.button !== 0) return
    if (state.tool === 'text') {
      const [x, y] = point(event, surface)
      const note = state.view.noteText.trim()
      if (note) {
        commit(state.addTextNote(note, x, y))
      } else {
        root.querySelector<HTMLInputElement>('.image-annotator-note-input')?.focus()
      }
      return
    }
    activePointer = { id: event.pointerId, surface }
    const [x, y] = point(event, surface)
    state.startPointer(x, y)
    surface.setPointerCapture?.(event.pointerId)
    syncImageAnnotator(root, state.view)
    if (state.tool !== 'pen') binding.render()
  }, { signal })

  root.addEventListener('pointermove', event => {
    if (!activePointer || event.pointerId !== activePointer.id) return
    const [x, y] = point(event, activePointer.surface)
    state.movePointer(x, y)
    syncImageAnnotator(root, state.view)
    if (state.tool !== 'pen') binding.render()
  }, { signal })

  root.addEventListener('pointerup', finishPointer, { signal })
  root.addEventListener('lostpointercapture', finishPointer, { signal })
  root.addEventListener('pointercancel', event => {
    if (!activePointer || event.pointerId !== activePointer.id) return
    activePointer = undefined
    state.cancelPointer()
    commit()
  }, { signal })

  root.addEventListener('input', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('image-annotator-note-input')) return
    state.setNoteDraft(target.value)
  }, { signal })

  root.addEventListener('keydown', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('image-annotator-note-input')) return
    if (event.key === 'Enter') {
      event.preventDefault()
      commit(state.addTextNote(target.value))
    }
  }, { signal })

  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('.image-annotator-button, .image-annotator-color, .image-annotator-remove-item') : null
    if (!button || state.locked) return
    if (button.classList.contains('image-annotator-color') && button.dataset.color) {
      state.setColor(button.dataset.color)
      commit()
      return
    }
    if (button.classList.contains('image-annotator-remove-item') && button.dataset.itemId) {
      commit(state.removeItem(button.dataset.itemId))
      return
    }
    const action = button.dataset.action
    if (action === 'choose') {
      root.querySelector<HTMLInputElement>('.image-annotator-file')?.click()
    } else if (action === 'tool' && button.dataset.tool) {
      state.setTool(button.dataset.tool as AnnotationTool)
      commit()
    } else if (action === 'add-note') {
      const noteInput = root.querySelector<HTMLInputElement>('.image-annotator-note-input')
      commit(state.addTextNote(noteInput?.value))
    } else if (action === 'undo') {
      commit(state.undo())
    } else if (action === 'redo') {
      commit(state.redo())
    } else if (action === 'clear') {
      commit(state.clear())
    }
  }, { signal })

  root.addEventListener('change', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('image-annotator-file')) return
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
      state.loadImage(url)
      commit()
    })
  }, { signal })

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
      activePointer = undefined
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
    activePointer = undefined
    state.cancelPointer()
    events.abort()
  }
}
