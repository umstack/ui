import { mergeAriaIds } from './a11y.js'
import type { I18nContextValue } from './i18n/context.js'
import { formatSignature, parseSignature, signatureHeight, signatureNameLayout, SignatureStroke, signatureWidth } from './signature.js'
import type { Signature } from './signature.js'
import type { ValidationBehavior } from './types.js'

export type SignaturePadVariant = 'flat' | 'bordered' | 'faded'

/** Every string the component adds. Replace them to translate the control. */
export interface SignaturePadLabels {
  /** Name of the field when the application supplies none. */
  field: string
  /** Shown on the empty pad. */
  hint: string
  /** Label of the text field for people who do not draw. */
  type: string
  undo: string
  clear: string
  empty: string
  drawn: string
  /** Spoken before the typed name. */
  typed: string
  required: string
}

export interface SignaturePadOptions {
  /** A value this component produced earlier. Anything else is treated as no signature. */
  value?: string
  defaultValue?: string
  labels?: Partial<SignaturePadLabels>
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
  i18n?: I18nContextValue
}

/** Everything an adapter renders. DOM properties are applied by `syncSignaturePad`. */
export interface SignaturePadView {
  /** Submitted value: an SVG document, or empty without a signature. */
  value: string
  /** Accepted drawing as path data. Empty when nothing is drawn. */
  path: string
  /** Accepted typed name, painted on the pad. */
  name: string
  nameSize: number
  nameY: number
  /** Stroke being drawn right now. `syncSignaturePad` paints it, so a pointer move needs no render. */
  live: string
  /** Text field content. */
  text: string
  /** True while the pad shows neither a signature nor a stroke. */
  blank: boolean
  /** Spoken description of the pad. */
  imageLabel: string
  labels: SignaturePadLabels
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  behavior: ValidationBehavior
  /** Whether the text field is still needed to satisfy `required`. */
  inputRequired: boolean
  canUndo: boolean
  canClear: boolean
  locked: boolean
  /** Polite announcement of the last completed change. */
  status: string
}

const defaultLabels: SignaturePadLabels = {
  field: 'Signature',
  hint: 'Sign here',
  type: 'Or type your name',
  undo: 'Undo',
  clear: 'Clear',
  empty: 'No signature',
  drawn: 'Drawn signature',
  typed: 'Typed signature',
  required: 'Draw your signature or type your name.',
}

const historyLimit = 100

/** Drawing, typed name, undo history, and validation shared by every adapter. */
export class SignaturePadState {
  /** True while the owning form has `novalidate`. */
  noValidate = false
  private options: SignaturePadOptions
  private readonly id: string
  private internalValue: string
  private lastRawValue: string
  /** Earlier values, oldest first. */
  private history: string[] = []
  /** Change a controlled owner has not answered yet. */
  private pending: { value: string; history: string[] } | undefined
  private draft: string | undefined
  /** One typing session is one undo step. */
  private typing = false
  private stroke: SignatureStroke | undefined
  private announcing: string | undefined
  private touched = false
  private status = ''

  constructor(id: string, options: SignaturePadOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = options.defaultValue ?? ''
    this.lastRawValue = this.rawValue
  }

  private get rawValue() { return this.options.value ?? this.internalValue }
  private get signature(): Signature { return parseSignature(this.rawValue) ?? { kind: 'empty' } }
  private get labels(): SignaturePadLabels {
    const { i18n, labels } = this.options
    if (!i18n) return { ...defaultLabels, ...labels }
    return {
      field: labels?.field ?? i18n.t('signaturePad.field', defaultLabels.field),
      hint: labels?.hint ?? i18n.t('signaturePad.hint', defaultLabels.hint),
      type: labels?.type ?? i18n.t('signaturePad.type', defaultLabels.type),
      undo: labels?.undo ?? i18n.t('signaturePad.undo', defaultLabels.undo),
      clear: labels?.clear ?? i18n.t('signaturePad.clear', defaultLabels.clear),
      empty: labels?.empty ?? i18n.t('signaturePad.empty', defaultLabels.empty),
      drawn: labels?.drawn ?? i18n.t('signaturePad.drawn', defaultLabels.drawn),
      typed: labels?.typed ?? i18n.t('signaturePad.typed', defaultLabels.typed),
      required: labels?.required ?? i18n.t('signaturePad.required', defaultLabels.required),
    }
  }

  get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  get drawing(): boolean { return this.stroke !== undefined }
  /** Canonical accepted value. */
  get value(): string { return formatSignature(this.signature) }

  sync(options: SignaturePadOptions): void {
    this.options = options
    if (this.locked) this.stroke = undefined
    if (this.rawValue !== this.lastRawValue) {
      this.lastRawValue = this.rawValue
      if (this.pending?.value === this.rawValue) this.history = this.pending.history
      else {
        this.history = []
        this.draft = undefined
        this.typing = false
      }
      this.pending = undefined
    }
    this.settleStatus()
  }

  /** Replaces the uncontrolled value from code. */
  setValue(value: string): void {
    this.internalValue = value
    this.lastRawValue = this.rawValue
    this.history = []
    this.draft = this.pending = this.stroke = undefined
    this.typing = false
  }

  startStroke(x: number, y: number): void {
    if (!this.locked) this.stroke = new SignatureStroke(x, y)
  }

  extendStroke(x: number, y: number, final = false): void { this.stroke?.add(x, y, final) }

  /** Adds the stroke to the drawing. A first stroke replaces a typed name, and undo brings the name back. */
  endStroke(): string | undefined {
    const { stroke, signature } = this
    this.stroke = undefined
    if (!stroke) return
    this.finishTyping()
    return this.request(formatSignature({ kind: 'drawn', path: (signature.kind === 'drawn' ? signature.path : '') + stroke.path }))
  }

  cancelStroke(): void { this.stroke = undefined }

  /** Records the typed name. It replaces a drawing, and undo brings the drawing back. */
  input(text: string): string | undefined {
    if (this.locked) return
    this.draft = text
    this.announcing = undefined
    const next = formatSignature({ kind: 'typed', name: text })
    // Blank text next to a drawing changes nothing.
    if (!next && this.signature.kind === 'drawn') return
    const value = this.request(next, this.typing)
    if (value !== undefined) this.typing = true
    return value
  }

  undo(): string | undefined {
    const previous = this.history.at(-1)
    if (previous === undefined || this.locked) return
    this.finishTyping()
    return this.apply(previous, this.history.slice(0, -1))
  }

  clear(): string | undefined {
    if (this.locked) return
    this.finishTyping()
    return this.request('')
  }

  /** Ends a text edit: the field shows the accepted name again. */
  finishTyping(): void {
    this.draft = undefined
    this.typing = false
  }

  /** Announces the finished change, once a controlled owner has accepted it. */
  announce(): void {
    this.announcing = this.pending?.value ?? this.value
    this.settleStatus()
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.setValue(this.options.defaultValue ?? '')
    this.announcing = undefined
    this.touched = false
    this.status = ''
  }

  get view(): SignaturePadView {
    const { errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required } = this.options
    const { labels, signature, locked } = this
    const name = signature.kind === 'typed' ? signature.name : ''
    const layout = signatureNameLayout(name)
    const live = this.stroke?.path ?? ''
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const inputRequired = !!required && signature.kind !== 'drawn'
    const missing = required && !locked && signature.kind === 'empty' ? labels.required : ''
    const error = errorMessage || (this.touched || behavior === 'aria' ? missing : '')
    const visibleLabel = !ariaLabelledby && !ariaLabel && !!label
    return {
      value: this.value,
      path: signature.kind === 'drawn' ? signature.path : '',
      name,
      nameSize: layout.size,
      nameY: layout.y,
      live,
      text: this.draft ?? name,
      blank: signature.kind === 'empty' && !live,
      imageLabel: this.describe(signature, labels),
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
      inputRequired,
      canUndo: !locked && this.history.length > 0,
      canClear: !locked && signature.kind !== 'empty',
      locked,
      status: this.status,
    }
  }

  private request(next: string, sameStep = false): string | undefined {
    const current = this.value
    if (next === current) {
      this.pending = undefined
      return
    }
    const history = sameStep ? this.pending?.history ?? this.history : [...this.history, current].slice(-historyLimit)
    return this.apply(next, history)
  }

  private apply(next: string, history: string[]): string {
    if (this.options.value === undefined) {
      this.internalValue = this.lastRawValue = next
      this.history = history
    } else this.pending = { value: next, history }
    return next
  }

  private describe(signature: Signature, labels: SignaturePadLabels): string {
    if (signature.kind === 'typed') return `${labels.typed}: ${signature.name}`
    return signature.kind === 'drawn' ? labels.drawn : labels.empty
  }

  private settleStatus() {
    if (this.announcing === undefined || this.announcing !== this.value) return
    this.status = this.describe(this.signature, this.labels)
    this.announcing = undefined
  }
}

/** Applies live values after a render. Attributes alone do not update an edited input. */
export function syncSignaturePad(root: HTMLElement, view: SignaturePadView): void {
  for (const [name, value] of [['input', view.text], ['value', view.value]] as const) {
    const input = root.querySelector<HTMLInputElement>(`.signature-pad-${name}`)
    if (input && input.value !== value) input.value = value
  }
  paintStroke(root, view)
}

function paintStroke(root: HTMLElement, view: SignaturePadView) {
  root.querySelector('.signature-pad-live')?.setAttribute('d', view.live)
  root.querySelector<HTMLElement>('.signature-pad-surface')?.toggleAttribute('data-blank', view.blank)
}

export interface SignaturePadBinding {
  /** Reports a requested value. The native form value is already up to date. */
  onValueChange(value: string): void
  /** Renders `state.view` again. */
  render(): void
}

/** Connects the pad, text field, and buttons rendered inside `root` to the shared state. Returns the cleanup. */
export function connectSignaturePad(root: HTMLElement, state: SignaturePadState, binding: SignaturePadBinding): () => void {
  const events = new AbortController()
  const { signal } = events
  const resets = new Set<ReturnType<typeof setTimeout>>()
  const update = (value?: string) => {
    syncSignaturePad(root, state.view)
    if (value !== undefined) binding.onValueChange(value)
    binding.render()
  }
  const part = <T extends Element>(event: Event, name: string) =>
    event.target instanceof Element ? event.target.closest<T>(`.signature-pad-${name}`) : null

  let pen: { id: number; type: string; surface: Element } | undefined
  /** Position in drawing units. The box keeps its proportions, so extra room is split evenly. */
  const position = (event: PointerEvent, surface: Element): [number, number] => {
    const box = surface.querySelector('svg')!.getBoundingClientRect()
    const scale = Math.min(box.width / signatureWidth, box.height / signatureHeight) || 1
    return [
      (event.clientX - box.left - (box.width - signatureWidth * scale) / 2) / scale,
      (event.clientY - box.top - (box.height - signatureHeight * scale) / 2) / scale,
    ]
  }
  const finish = (event: PointerEvent) => {
    if (event.pointerId !== pen?.id) return
    if (event.type === 'pointerup') state.extendStroke(...position(event, pen.surface), true)
    pen = undefined
    const value = state.endStroke()
    if (value !== undefined) state.announce()
    update(value)
  }

  root.addEventListener('pointerdown', event => {
    const surface = part(event, 'surface')
    if (!surface || state.locked || event.button !== 0) return
    // A pen takes over from the palm that touched the screen first. Any other second pointer is ignored.
    if (pen && !(event.pointerType === 'pen' && pen.type === 'touch')) return
    pen = { id: event.pointerId, type: event.pointerType, surface }
    state.startStroke(...position(event, surface))
    paintStroke(root, state.view)
    surface.setPointerCapture?.(event.pointerId)
  }, { signal })
  root.addEventListener('pointermove', event => {
    if (event.pointerId !== pen?.id) return
    // Browsers merge fast moves into one event. The merged positions keep quick curves round.
    const moves = event.getCoalescedEvents?.() ?? []
    for (const move of moves.length ? moves : [event]) state.extendStroke(...position(move, pen.surface))
    paintStroke(root, state.view)
  }, { signal })
  root.addEventListener('pointerup', finish, { signal })
  root.addEventListener('lostpointercapture', finish, { signal })
  root.addEventListener('pointercancel', event => {
    if (event.pointerId !== pen?.id) return
    pen = undefined
    state.cancelStroke()
    paintStroke(root, state.view)
  }, { signal })

  root.addEventListener('input', event => {
    const input = part<HTMLInputElement>(event, 'input')
    if (input) update(state.input(input.value))
  }, { signal })
  root.addEventListener('change', event => {
    if (!part(event, 'input')) return
    state.finishTyping()
    state.showValidation()
    state.announce()
    update()
  }, { signal })
  root.addEventListener('click', event => {
    const button = part<HTMLElement>(event, 'button')
    if (!button) return
    const value = button.dataset.action === 'undo' ? state.undo() : state.clear()
    if (value === undefined) return
    state.announce()
    update(value)
  }, { signal })
  root.addEventListener('focusout', event => {
    if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return
    queueMicrotask(() => {
      // Switching windows keeps the same active element, and a stroke moves focus out of the text field.
      if (signal.aborted || root.contains(document.activeElement) || state.drawing) return
      state.finishTyping()
      state.showValidation()
      update()
    })
  }, { signal })
  // `invalid` does not bubble. The browser still focuses the field and shows its own message.
  root.addEventListener('invalid', () => {
    state.showValidation()
    update()
  }, { capture: true, signal })

  const form = root.closest('form')
  if (form) {
    form.addEventListener('reset', event => {
      // Wait for later listeners, which may cancel, and for the browser's own reset.
      const task = setTimeout(() => {
        resets.delete(task)
        if (event.defaultPrevented) return
        pen = undefined
        state.reset()
        update()
      }, 0)
      resets.add(task)
    }, { signal })
    const readNoValidate = () => {
      if (state.noValidate === form.noValidate) return
      state.noValidate = form.noValidate
      update()
    }
    const observer = new MutationObserver(readNoValidate)
    observer.observe(form, { attributes: true, attributeFilter: ['novalidate'] })
    signal.addEventListener('abort', () => observer.disconnect(), { once: true })
    readNoValidate()
  }

  return () => {
    events.abort()
    state.cancelStroke()
    for (const task of resets) clearTimeout(task)
    resets.clear()
  }
}
