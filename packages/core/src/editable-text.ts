import { mergeAriaIds } from './a11y.js'
import type { AccessibilityProps } from './a11y.js'
import { ContentController } from './content-controller.js'
import { connectFieldLifecycle, redirectProxyFocus } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { isPromise } from './overlay-parts.js'
import { h } from './view.js'
import type { ViewContent, ViewElement } from './view.js'

export interface EditableTextLabels {
  /** Accessible name of the input when there is no `label` or `aria-label`. */
  field: string
  /** Accessible name of the button that shows the text. It starts with the text. */
  edit: (value: string, label: string | undefined) => string
  save: string
  cancel: string
  /** Shown instead of an empty text. */
  empty: string
  /** Spoken while a save is running. */
  saving: string
  /** Spoken after a save. */
  saved: string
  /** Shown when the promise from `onSave` rejects. */
  failed: string
  /** Shown when a required text is empty. */
  required: string
}

/** What `onSave` returns to refuse a text. The message is shown, and the input stays open with the typed text. */
export interface EditableTextRefusal {
  error: string
}

export type EditableTextSaveResult = void | undefined | EditableTextRefusal

export interface EditableTextOptions extends AccessibilityProps {
  value?: string
  defaultValue?: string
  /** Shows the input. Leave it out to let the component open and close it. */
  editing?: boolean
  /** Name of the saved text in the form. */
  name?: string
  label?: string
  description?: string
  /** A message of the application, such as an answer of the server to the whole form. */
  errorMessage?: string
  /** Shown while the text is empty. */
  placeholder?: string
  maxLength?: number
  /** Refuses an empty text. */
  required?: boolean
  disabled?: boolean
  /** Shows the text without a way to change it. */
  readOnly?: boolean
  /** What happens to a changed text when the focus leaves the field. Defaults to `save`. */
  blurBehavior?: 'save' | 'cancel'
  labels?: Partial<EditableTextLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
  /**
   * Stores the new text. Return a promise to keep the input open and busy until it is stored. A rejected promise and
   * `{ error: 'message' }` keep the input open with the typed text.
   */
  onSave?: (value: string) => EditableTextSaveResult | Promise<EditableTextSaveResult>
  /** Called after the new text is saved. */
  onValueChange?: (value: string) => void
  onEditingChange?: (editing: boolean) => void
}

const editableTextLabels = /* @__PURE__ */ labelTable<EditableTextLabels>(({ t }) => ({
  field: t('editableText.field', 'Text'),
  edit: (value, label) => label
    ? t('editableText.editNamed', '{value}, edit {label}', { value, label })
    : t('editableText.edit', '{value}, edit', { value }),
  save: t('editableText.save', 'Save'),
  cancel: t('editableText.cancel', 'Cancel'),
  empty: t('editableText.empty', 'Empty'),
  saving: t('editableText.saving', 'Saving…'),
  saved: t('editableText.saved', 'Saved'),
  failed: t('editableText.failed', 'Not saved. Try again.'),
  required: t('editableText.required', 'Enter a text.'),
}))

/** An input has one line and drops line breaks without a space. */
const oneLine = (text: string) => text.replace(/\s*[\r\n]+\s*/g, ' ')

const icon = (className: string, path: string): ViewElement => h('svg', {
  class: className, 'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
}, h('path', { d: path }))

const isRefusal = (answer: unknown): answer is EditableTextRefusal =>
  typeof answer === 'object' && answer !== null && 'error' in answer && typeof answer.error === 'string'

/** Why the input stays open. The labels give the text, so that it follows the language of the page. */
type Problem = 'required' | 'failed' | EditableTextRefusal

/** A text that turns into an input in place. */
export class EditableTextController extends ContentController<EditableTextOptions> {
  private own: string | undefined
  private ownEditing = false
  /** What is typed now. Missing while the text is only shown. */
  private draft: string | undefined
  private problem: Problem | undefined
  /** The browser refused the form because of the empty text. */
  private isRejected = false
  private isPending = false
  private run = 0
  private progress: 'saving' | 'saved' | undefined
  private openInput: HTMLInputElement | null = null

  private get labels() { return editableTextLabels(this.options.labels, this.options.i18n) }
  private get wantsEditing() { return this.options.editing ?? this.ownEditing }
  private get input() { return this.find<HTMLInputElement>('editable-text-input') }
  private get display() { return this.find<HTMLButtonElement>('editable-text-display') }

  /** The saved text. */
  get value(): string { return this.options.value ?? this.own ?? this.options.defaultValue ?? '' }
  get editing(): boolean { return this.wantsEditing && !this.options.disabled && !this.options.readOnly }

  /** Replaces the saved text from code. Has no effect while the owner sets `value`. */
  setValue(value: string): void {
    this.own = value
    this.render()
  }

  /** Opens the input, or closes it without saving. Has no effect while the owner sets `editing`. */
  setEditing(editing: boolean): void {
    if (editing === this.ownEditing) return
    this.ownEditing = editing
    if (editing) this.progress = undefined
    this.render()
  }

  protected override adopt() {
    // Someone may have typed into the page of the server before this script ran.
    const { input } = this
    if (input && input.value !== input.defaultValue) this.draft = input.value
  }

  protected listen(root: HTMLElement, signal: AbortSignal) {
    const pressed = (event: Event, part: string) => event.target instanceof Element && event.target.closest(`.editable-text-${part}`) !== null
    root.addEventListener('click', event => {
      if (pressed(event, 'display')) this.requestEditing(true)
      else if (pressed(event, 'save')) this.save(true)
      else if (pressed(event, 'cancel')) this.cancel()
    }, { signal })
    // A press on a button must not take the focus from the input: that would count as leaving the field.
    root.addEventListener('mousedown', event => { if (pressed(event, 'actions')) event.preventDefault() }, { signal })
    root.addEventListener('input', event => {
      const { input } = this
      if (!input || event.target !== input) return
      this.draft = input.value
      this.problem = undefined
      this.render()
    }, { signal })
    root.addEventListener('keydown', event => this.keydown(event), { signal })
    redirectProxyFocus(root, '.editable-text-form-value', signal, () => this.input ?? this.display)
    connectFieldLifecycle(root, signal, {
      leave: () => this.leave(),
      invalid: () => {
        this.isRejected = true
        this.render()
      },
      reset: () => {
        const wasEditing = this.wantsEditing
        this.run++
        this.isPending = false
        this.isRejected = false
        this.own = undefined
        this.ownEditing = false
        this.draft = undefined
        this.problem = undefined
        this.progress = undefined
        this.render()
        if (wasEditing) this.options.onEditingChange?.(false)
      },
      noValidateChange() {},
    })
  }

  private keydown(event: KeyboardEvent) {
    // Safari reports the key that ends a composition with `isComposing: false` and key code 229.
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return
    if (event.key === 'Enter' && event.target === this.display) {
      // The Enter that saved is still held down. It must not open the input again.
      if (event.repeat) event.preventDefault()
      return
    }
    if (!this.editing) return
    if (event.key === 'Escape') {
      event.preventDefault()
      // A dialog around the text must stay open.
      event.stopPropagation()
      this.cancel()
    } else if (event.key === 'Enter' && event.target === this.input) {
      // It would send the form around the text.
      event.preventDefault()
      if (!event.repeat) this.save(true)
    }
  }

  private requestEditing(editing: boolean) {
    const { options } = this
    if (options.editing === undefined) this.ownEditing = editing
    if (editing) this.progress = undefined
    this.render()
    options.onEditingChange?.(editing)
  }

  private cancel() {
    // The text is already on its way. Nobody can call it back.
    if (!this.isPending) this.requestEditing(false)
  }

  private leave() {
    // A text that could not be saved waits for the person to come back.
    if (!this.editing || this.isPending || this.problem) return
    if (this.options.blurBehavior === 'cancel') this.cancel()
    else this.save(false)
  }

  /** `isAsked` is false when the focus left the field. */
  private save(isAsked: boolean) {
    if (!this.editing || this.isPending) return
    const { options, value } = this
    const draft = this.input?.value ?? this.draft ?? ''
    const next = draft.trim()
    const isMissing = Boolean(options.required) && next === ''
    if ((draft === oneLine(value) || next === value) && !(isAsked && isMissing)) return this.requestEditing(false)
    if (isMissing) {
      this.problem = 'required'
      this.render()
      if (isAsked) this.input?.focus()
      return
    }
    const result = options.onSave?.(next)
    if (!isPromise(result)) return this.settle(next, result)
    const run = ++this.run
    this.isPending = true
    this.problem = undefined
    this.progress = 'saving'
    this.render()
    const finish = (answer: EditableTextSaveResult | 'failed') => {
      if (run !== this.run) return
      this.isPending = false
      this.settle(next, answer)
    }
    result.then(finish, () => finish('failed'))
  }

  private settle(next: string, answer: EditableTextSaveResult | 'failed') {
    if (answer === 'failed' || isRefusal(answer)) {
      this.problem = answer
      this.progress = undefined
      this.render()
      return
    }
    const { options, connected } = this
    if (options.value === undefined) this.own = next
    if (options.editing === undefined) this.ownEditing = false
    this.problem = undefined
    this.progress = 'saved'
    this.render()
    // The component can be gone by now. `onSave` of the application has its answer in any case.
    if (!connected) return
    options.onValueChange?.(next)
    options.onEditingChange?.(false)
  }

  protected override prepare() {
    if (!this.wantsEditing) {
      this.draft = undefined
      this.problem = undefined
    } else this.draft ??= oneLine(this.value)
  }

  protected override updated() {
    const { input } = this
    if (input && input !== this.openInput) {
      input.focus()
      input.select()
    }
    this.openInput = input
  }

  protected override fallbackFocus() { return this.display }

  private get error(): string | undefined {
    const { labels, options, problem } = this
    if (typeof problem === 'object') return problem.error || labels.failed
    if (problem) return labels[problem]
    return options.errorMessage || (this.isRejected && options.required && this.value === '' ? labels.required : undefined)
  }

  protected override rootAttributes() {
    const { disabled, readOnly, required } = this.options
    const flag = (isOn: unknown) => isOn ? 'true' : undefined
    return {
      'data-editing': flag(this.editing), 'data-pending': flag(this.isPending), 'data-disabled': flag(disabled),
      'data-readonly': flag(readOnly), 'data-required': flag(required), 'data-invalid': flag(this.error),
    }
  }

  // Only phrasing elements, so that the whole component can stand inside a heading or a paragraph.
  protected content(): ViewContent {
    const { options, labels, value, error, idPrefix, editing, isPending } = this
    const { label, description, disabled, readOnly, required, name, 'aria-label': ariaLabel } = options
    const id = (part: string) => idPrefix && `${idPrefix}-${part}`
    const labelledby = ariaLabel ? undefined : options['aria-labelledby']
    const ownLabel = ariaLabel ?? label
    const describedby = mergeAriaIds(options['aria-describedby'], description ? id('description') : undefined, error ? id('error') : undefined)
    const isFixed = Boolean(disabled || readOnly)
    const shown = value || (!isFixed && options.placeholder) || labels.empty
    const text = (attributes = {}) => h('span', { id: id('value'), class: 'editable-text-value', 'data-empty': value === '', ...attributes }, shown)

    const body = editing
      ? h('span', { class: 'editable-text-editor' },
        h('input', {
          type: 'text',
          class: 'editable-text-input',
          value: this.draft ?? '',
          placeholder: options.placeholder,
          maxlength: options.maxLength,
          autocomplete: 'off',
          enterkeyhint: 'done',
          // Not `disabled`, which would drop the focus.
          readonly: isPending,
          'aria-required': required ? true : undefined,
          'aria-invalid': error ? true : undefined,
          ...(labelledby ? { 'aria-labelledby': labelledby } : { 'aria-label': ownLabel ?? labels.field }),
          'aria-describedby': describedby,
        }),
        h('span', { class: 'editable-text-actions' },
          h('button', {
            type: 'button', class: 'editable-text-save', 'aria-label': labels.save,
            'aria-disabled': isPending ? true : undefined, 'aria-busy': isPending ? true : undefined,
          }, isPending ? h('span', { class: 'editable-text-spinner', 'aria-hidden': 'true' }) : icon('editable-text-icon', 'm5 12 5 5L20 7')),
          h('button', {
            type: 'button', class: 'editable-text-cancel', 'aria-label': labels.cancel, 'aria-disabled': isPending ? true : undefined,
          }, icon('editable-text-icon', 'M18 6 6 18M6 6l12 12'))))
      : readOnly
        ? text(labelledby || ariaLabel ? { role: 'group', ...(labelledby ? { 'aria-labelledby': labelledby } : { 'aria-label': ariaLabel }) } : {})
        : h('button', {
          type: 'button',
          class: 'editable-text-display',
          disabled: Boolean(disabled),
          ...(labelledby ? { 'aria-labelledby': mergeAriaIds(labelledby, id('value')) } : { 'aria-label': labels.edit(shown, ownLabel) }),
          'aria-describedby': describedby,
        }, text(), icon('editable-text-icon', 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4'))

    return [
      // The input and the button say the label themselves.
      label && h('span', { class: 'editable-text-label', 'aria-hidden': readOnly && !ariaLabel ? undefined : 'true' }, label),
      body,
      // Carries the saved text, and stops a form with an empty required one.
      (name || required) && h('input', {
        type: 'text', class: 'editable-text-form-value', name, value, disabled: Boolean(disabled), required: Boolean(required) && !isFixed,
        tabindex: -1, 'aria-hidden': 'true', autocomplete: 'off',
      }),
      description && h('span', { id: id('description'), class: 'editable-text-description' }, description),
      error && h('span', { id: id('error'), class: 'editable-text-error', role: 'alert' }, error),
      h('span', { class: 'editable-text-status', role: 'status' }, this.progress && labels[this.progress]),
    ]
  }
}
