import type { I18nContextValue } from './i18n/context.js'
import { InputMask } from './input-mask.js'
import type { InputMaskSource, InputMaskValue } from './input-mask.js'

export interface InputMaskOptions {
  mask: InputMaskSource
  /** Raw value held by the owner. Leave it out to let the field keep its own value. */
  value?: string
  /** First raw value, and the one a form reset returns to. */
  defaultValue?: string
  /** What the form receives: `raw` (default) or the text as shown. Needs a hidden input. */
  submitValue?: 'raw' | 'masked'
  /** Browser message that blocks submission of a half-filled field. An empty string allows it. */
  incompleteMessage?: string
  i18n?: I18nContextValue
}

export interface InputMaskBinding {
  /** Submits the value in place of the visible field. */
  hiddenInput?: HTMLInputElement | null
  /** Reports each edit after the field and the hidden input hold the new value. */
  onValueChange?: (value: InputMaskValue) => void
  /** Runs after `onValueChange`. Call `update` with the current options here, so an owner can refuse an edit. */
  onSettle?: () => void
}

type Cells = ReturnType<InputMask['cells']>
interface Snapshot { cells: Cells; caret: number }

const historyLimit = 100
export const defaultIncompleteMessage = 'Fill in every character.'

/**
 * Masks a native text input. The browser performs every edit first; the controller then reads
 * what changed and rewrites the text. That keeps paste, autofill, on-screen keyboards, and
 * dictation working, because none of them have to be recognised.
 */
export class InputMaskController {
  private mask: InputMask
  private source: InputMaskSource
  private cells: Cells = []
  private text = ''
  private composing = false
  private undoStack: Snapshot[] = []
  private redoStack: Snapshot[] = []
  /** Edit that the next one may join, so undo works on runs of typing. */
  private run: { kind: 'insert' | 'delete'; caret: number } | undefined
  /** State before the newest edit, for an owner that refuses it. */
  private refusable: (Snapshot & { value: string; saved: boolean }) | undefined
  private changeText: string | undefined
  private readonly initialValue: string
  private readonly events = new AbortController()
  private readonly resets = new Set<ReturnType<typeof setTimeout>>()

  constructor(
    private readonly input: HTMLInputElement,
    private options: InputMaskOptions,
    private readonly binding: InputMaskBinding = {},
  ) {
    this.source = options.mask
    this.mask = new InputMask(options.mask)
    this.initialValue = options.defaultValue ?? ''
    // Keep what the browser restored, or what was typed before the script loaded.
    const typed = options.value === undefined && input.value && input.value !== input.defaultValue ? input.value : undefined
    this.cells = this.mask.cells(options.value ?? typed ?? this.initialValue)
    this.write()

    const { signal } = this.events
    const listen = <K extends keyof HTMLElementEventMap>(name: K, listener: (event: HTMLElementEventMap[K]) => void) =>
      input.addEventListener(name, listener, { signal })
    listen('beforeinput', event => {
      if (event.inputType !== 'historyUndo' && event.inputType !== 'historyRedo') return
      event.preventDefault()
      this.travel(event.inputType === 'historyUndo')
    })
    listen('input', event => {
      const { inputType, isComposing } = event as InputEvent
      // Rewriting text that an input method is still composing duplicates or loses characters.
      if (!this.composing && !isComposing) this.commit(inputType)
    })
    listen('compositionstart', () => { this.composing = true })
    listen('compositionend', () => {
      this.composing = false
      this.commit()
    })
    listen('keydown', event => this.onKeyDown(event))
    listen('focus', () => { this.changeText = this.text })
    listen('change', () => {
      // Some password managers set the value and report only `change`.
      this.commit()
      this.changeText = this.text
    })
    listen('blur', () => {
      this.composing = false
      this.commit()
      // Browsers skip `change` when a script rewrote the text during the edit.
      if (this.changeText !== undefined && this.changeText !== this.text) {
        input.dispatchEvent(new Event('change', { bubbles: true }))
      }
      this.changeText = undefined
    })
    // Looking the form up when it resets covers a field that moved or uses the `form` attribute.
    input.getRootNode().addEventListener('reset', event => {
      if (!input.form || event.target !== input.form) return
      // Wait for later listeners, which may cancel, and for the browser's own reset.
      const task = setTimeout(() => {
        this.resets.delete(task)
        if (!event.defaultPrevented) this.replace(this.options.value ?? this.initialValue)
      }, 0)
      this.resets.add(task)
    }, { capture: true, signal })
  }

  get value(): InputMaskValue { return this.mask.describe(this.cells) }

  /** Applies new options and shows the owner's value. An unchanged value keeps the caret and undo history. */
  update(options: InputMaskOptions) {
    const { value } = this.value
    this.options = options
    const maskChanged = options.mask !== this.source
    if (maskChanged) {
      const mask = new InputMask(options.mask)
      if (!mask.matches(this.mask)) this.clearHistory()
      this.source = options.mask
      this.mask = mask
    }
    const next = options.value ?? value
    if (maskChanged || next !== value) this.show(this.mask.cells(next), value)
    else this.syncForm()
  }

  /** Sets the raw value from code, without reporting it. */
  setValue(value: string) {
    this.replace(value)
  }

  dispose() {
    this.events.abort()
    for (const task of this.resets) clearTimeout(task)
    this.resets.clear()
  }

  private replace(value: string) {
    this.composing = false
    this.show(this.mask.cells(value), this.value.value)
  }

  private show(cells: Cells, shown: string) {
    this.cells = cells
    const { value } = this.value
    let caret: number | undefined
    if (value !== shown) {
      const { refusable } = this
      if (refusable?.value === value) {
        caret = refusable.caret
        if (refusable.saved) this.undoStack.pop()
        this.run = undefined
      } else {
        caret = Infinity
        this.clearHistory()
      }
    }
    this.refusable = undefined
    if (!this.composing) this.write(caret)
  }

  private clearHistory() {
    this.undoStack = []
    this.redoStack = []
    this.run = undefined
    this.refusable = undefined
  }

  private write(caret?: number, end = caret) {
    const { input } = this
    const { masked } = this.value
    this.text = masked
    const rewritten = input.value !== masked
    const active = (input.getRootNode() as Document | ShadowRoot).activeElement === input
    const position = input.selectionStart
    if (rewritten) input.value = masked
    // Safari moves focus to the field when its selection changes, so leave other fields alone.
    if (active && (caret !== undefined || rewritten)) {
      const at = Math.min(caret ?? position ?? masked.length, masked.length)
      input.setSelectionRange(at, Math.max(at, Math.min(end ?? at, masked.length)))
    }
    this.syncForm()
  }

  private syncForm() {
    const { value, masked, complete } = this.value
    const { hiddenInput } = this.binding
    const submitted = this.options.submitValue === 'masked' ? masked : value
    if (hiddenInput && hiddenInput.value !== submitted) hiddenInput.value = submitted
    const fallback = this.options.i18n?.t('inputMask.incomplete', defaultIncompleteMessage) ?? defaultIncompleteMessage
    this.input.setCustomValidity(masked && !complete ? this.options.incompleteMessage ?? fallback : '')
  }

  /** Works out what the browser changed and applies the same edit to the slots. */
  private commit(inputType = '') {
    const { input, text: before } = this
    const after = input.value
    if (after === before) return
    if (input.disabled || input.readOnly) return this.write()

    // The text after the caret was there before the edit. Autofill can leave the caret anywhere, so check.
    let suffix = after.length - (input.selectionStart ?? after.length)
    if (!before.endsWith(after.slice(after.length - suffix))) {
      suffix = 0
      while (suffix < Math.min(before.length, after.length) && before.at(-1 - suffix) === after.at(-1 - suffix)) suffix++
    }
    const limit = Math.min(before.length, after.length) - suffix
    let start = 0
    while (start < limit && before[start] === after[start]) start++
    const end = before.length - suffix
    let insert = after.slice(start, after.length - suffix)

    const { parse } = this.mask.definition
    const pasted = insert.length > 1
    const whole = pasted ? parse?.(after) : undefined
    if (pasted && whole === undefined) insert = parse?.(insert) ?? insert
    if (whole === '' || (pasted && !insert)) return this.write(start, end)

    const deletes = !insert && whole === undefined
    const cut = inputType === 'deleteByCut' || inputType === 'deleteByDrag'
    const edit = whole === undefined
      ? this.mask.edit(this.cells, start, end, insert, deletes && !cut ? !inputType.endsWith('Forward') : undefined)
      : { cells: this.mask.cells(whole), caret: Infinity }
    if ('rejected' in edit && edit.rejected) return this.write(start, end)

    const { value } = this.value
    if (this.mask.describe(edit.cells).value === value) return this.write(edit.caret)

    const kind = deletes ? 'delete' : 'insert'
    const single = Math.max(insert.length, end - start) === 1 && whole === undefined
    const joins = single && this.run?.kind === kind && (this.run.caret === start || this.run.caret === end)
    const snapshot = { cells: this.cells, caret: deletes ? end : start }
    this.refusable = { ...snapshot, value, saved: !joins }
    if (!joins) {
      this.undoStack.push(snapshot)
      if (this.undoStack.length > historyLimit) this.undoStack.shift()
    }
    this.redoStack = []
    this.cells = edit.cells
    this.write(edit.caret)
    this.run = single ? { kind, caret: Math.min(edit.caret, this.text.length) } : undefined
    this.report()
  }

  private report() {
    this.binding.onValueChange?.(this.value)
    this.binding.onSettle?.()
  }

  /** The browser's own undo is lost once a script writes the text, so the controller keeps one. */
  private travel(back: boolean) {
    const { input } = this
    if (input.disabled || input.readOnly || this.composing) return
    const [source, target] = back ? [this.undoStack, this.redoStack] : [this.redoStack, this.undoStack]
    const snapshot = source.pop()
    if (!snapshot) return
    target.push({ cells: this.cells, caret: input.selectionStart ?? this.text.length })
    this.cells = snapshot.cells
    this.run = undefined
    this.refusable = undefined
    this.write(snapshot.caret)
    this.report()
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: back ? 'historyUndo' : 'historyRedo' }))
  }

  private onKeyDown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey === event.metaKey) return
    // On a Ukrainian layout Ctrl+Z reports `я`, so fall back to the key position.
    const key = /^[a-z]$/i.test(event.key) ? event.key.toLowerCase() : event.code.replace('Key', '').toLowerCase()
    if (key === 'z') {
      event.preventDefault()
      this.travel(!event.shiftKey)
    } else if (key === 'y' && event.ctrlKey && this.redoStack.length) {
      event.preventDefault()
      this.travel(false)
    }
  }
}
