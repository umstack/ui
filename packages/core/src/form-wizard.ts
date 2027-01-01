import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { moveToolbarFocus } from './toolbar.js'

export interface FormWizardStep {
  id: string
  title: string
  description?: string
  optional?: boolean
  disabled?: boolean
}

/** One text for most fields. A list for a multiple select and for several checkboxes with the same name. */
export type FormWizardValue = string | string[]

/** Values by field `name`. Chosen files are never here: read them from the form, or use a native submit. */
export type FormWizardValues = Record<string, FormWizardValue>

export interface FormWizardDraft {
  activeStep: string
  /** Without passwords, codes, payment data and files. */
  values: FormWizardValues
  savedAt: string
}

export type FormWizardDraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** A problem of one step, and the `name` of its field when it is known. */
export interface FormWizardError {
  message: string
  field?: string
}

export interface FormWizardLabels {
  wizard: string
  stepsNav: string
  previous: string
  next: string
  submit: string
  saveDraft: string
  restoreDraft: string
  discardDraft: string
  draftAvailable: string
  draftSaved: string
  draftNotSaved: string
  draftRestored: string
  draftDiscarded: string
  optional: string
  stepPosition: (current: number, total: number, title: string) => string
  stepErrorsHeading: (count: number) => string
  stepErrorBadge: (count: number) => string
  stepCompleted: string
  fixStepErrors: (title: string, count: number) => string
  /** Used when the browser gives no text for a problem. */
  invalidField: string
}

export type FormWizardEncType = 'application/x-www-form-urlencoded' | 'multipart/form-data'

export interface FormWizardOptions {
  steps: readonly FormWizardStep[]
  /** Controlled active step ID. */
  activeStep?: string
  /** Initial active step ID when uncontrolled. */
  defaultActiveStep?: string
  /** Controlled form values keyed by field `name`. */
  values?: Readonly<FormWizardValues>
  /** Initial form values when uncontrolled. */
  defaultValues?: Readonly<FormWizardValues>
  /**
   * Errors from the server, keyed by step ID. They are only shown: a new submit is never blocked by an old answer.
   * An edit of the step hides them until the owner passes other errors.
   */
  stepErrors?: Readonly<Record<string, readonly string[]>>
  /** Custom validator invoked on Next and Submit. A map of field `name` -> message also marks the field itself. */
  validateStep?: (stepId: string, values: Readonly<FormWizardValues>) => readonly string[] | Readonly<Record<string, string | undefined>> | undefined
  /** Require validating each step before advancing past it (default `true`). */
  linear?: boolean
  /** When set, persists and offers draft recovery under this key. Put the user ID in it on shared computers. */
  draftKey?: string
  /** Days until a saved draft expires and is removed. Default 7. */
  draftMaxAgeDays?: number
  /** Names of more fields that a draft must not store. */
  draftExclude?: readonly string[]
  /** Storage backend for drafts (defaults to `globalThis.localStorage` when available). */
  draftStorage?: FormWizardDraftStorage | null
  /** Address for a native submit with the fields of all steps. Without it the page stays, and only `onComplete` runs. */
  action?: string
  /** Default `post`. */
  method?: 'get' | 'post'
  /** Needs `multipart/form-data` when a step has a file field. */
  encType?: FormWizardEncType
  disabled?: boolean
  readOnly?: boolean
  label?: string
  labels?: Partial<FormWizardLabels>
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
}

export interface FormWizardErrorView extends FormWizardError {
  id: string
}

export interface FormWizardStepView {
  id: string
  index: number
  title: string
  description: string | undefined
  optional: boolean
  active: boolean
  completed: boolean
  disabled: boolean
  errors: readonly FormWizardErrorView[]
  errorCount: number
  tabIndex: 0 | -1
  buttonId: string
  panelId: string
  ariaLabel: string
}

export interface FormWizardView {
  steps: FormWizardStepView[]
  activeStep: string
  activeIndex: number
  activeTitle: string
  activeErrors: readonly FormWizardErrorView[]
  values: Readonly<FormWizardValues>
  canPrevious: boolean
  isLastStep: boolean
  draftAvailable: boolean
  draftSaved: boolean
  hasDraftKey: boolean
  disabled: boolean
  readOnly: boolean
  /** The fields cannot be edited. The steps still open when the form is only read-only. */
  locked: boolean
  action: string | undefined
  method: 'get' | 'post'
  encType: FormWizardEncType | undefined
  errorsTitleId: string
  label: string
  labels: FormWizardLabels
  status: string
}

export interface FormWizardBinding {
  onActiveStepChange?: (stepId: string) => void
  onValuesChange?: (values: FormWizardValues) => void
  /** All steps are valid. With `action` the browser sends the form right after it. */
  onComplete?: (values: FormWizardValues) => void
  onDraftRestore?: (draft: FormWizardDraft) => void
  onDraftDiscard?: () => void
  render: () => void
}

const formWizardLabels = /* @__PURE__ */ labelTable<FormWizardLabels>(({ t }) => ({
  wizard: t('formWizard.wizard', 'Multi-step form'),
  stepsNav: t('formWizard.stepsNav', 'Form steps'),
  previous: t('formWizard.previous', 'Back'),
  next: t('formWizard.next', 'Next'),
  submit: t('formWizard.submit', 'Submit'),
  saveDraft: t('formWizard.saveDraft', 'Save draft'),
  restoreDraft: t('formWizard.restoreDraft', 'Restore draft'),
  discardDraft: t('formWizard.discardDraft', 'Discard'),
  draftAvailable: t('formWizard.draftAvailable', 'A saved draft is available for this form.'),
  draftSaved: t('formWizard.draftSaved', 'Draft saved.'),
  draftNotSaved: t('formWizard.draftNotSaved', 'The draft could not be saved in this browser. Keep this page open until you finish.'),
  draftRestored: t('formWizard.draftRestored', 'Draft restored.'),
  draftDiscarded: t('formWizard.draftDiscarded', 'Draft discarded.'),
  optional: t('formWizard.optional', 'Optional'),
  stepPosition: (current, total, title) => t('formWizard.stepPosition', 'Step {current} of {total}: {title}', { current, total, title }),
  stepErrorsHeading: count => t('formWizard.errorsHeading', { one: 'Fix {count} error on this step:', other: 'Fix {count} errors on this step:' }, { count }),
  stepErrorBadge: count => t('formWizard.errorCount', { one: '{count} error', other: '{count} errors' }, { count }),
  stepCompleted: t('formWizard.stepCompleted', 'Completed'),
  fixStepErrors: (title, count) => t('formWizard.stepErrors', '{title} has {errors}.', {
    title,
    errors: t('formWizard.errorCount', { one: '{count} error', other: '{count} errors' }, { count }),
  }),
  invalidField: t('formWizard.invalidField', 'Check this field.'),
}))

const DRAFT_PREFIX = 'umstack:wizard-draft:'

const DAY = 86_400_000

const PRIVATE_AUTOCOMPLETE = /(?:^|\s)(?:cc-[\w-]+|one-time-code|current-password|new-password)(?:\s|$)/i
/** Names that say what a field holds when the page has no `autocomplete` on it. */
const PRIVATE_NAME = /passw|passphrase|pwd|secret|cvv|cvc|csc|card.?(?:num|no\b|code|exp)|(?:^|[^a-z])otp(?:$|[^a-z])/i

/** Every payment card number passes this check, so a card in a field with any name is found. */
function isCardNumber(value: string): boolean {
  if (!/^[\d -]{13,23}$/.test(value)) return false
  const digits = value.replace(/\D/g, '')
  if (digits.length < 13 || digits.length > 19) return false
  let sum = 0
  for (let index = 0; index < digits.length; index++) {
    const digit = Number(digits.at(-1 - index)) * (index % 2 ? 2 : 1)
    sum += digit > 9 ? digit - 9 : digit
  }
  return sum % 10 === 0
}

function resolveStorage(custom: FormWizardOptions['draftStorage']): FormWizardDraftStorage | undefined {
  if (custom === null) return undefined
  if (custom) return custom
  try {
    return 'localStorage' in globalThis ? globalThis.localStorage : undefined
  } catch {
    // A browser that blocks storage throws on the first access.
    return undefined
  }
}

const cleanValue = (value: unknown): FormWizardValue | undefined =>
  typeof value === 'string' ? value
    : Array.isArray(value) && value.every(item => typeof item === 'string') ? value : undefined

const sameValue = (a: FormWizardValue | undefined, b: FormWizardValue | undefined): boolean =>
  a === b || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, index) => item === b[index]))

/** Removes a saved draft, for example when the user signs out. Blocked storage is no error. */
export function clearFormWizardDraft(key: string, storage?: FormWizardDraftStorage): void {
  try {
    resolveStorage(storage)?.removeItem(`${DRAFT_PREFIX}${key}`)
  } catch {
    // Nothing is stored where storage is blocked.
  }
}

function toErrors(result: readonly string[] | Readonly<Record<string, string | undefined>> | undefined): FormWizardError[] {
  if (!result) return []
  const errors = Array.isArray(result)
    ? (result as readonly string[]).map(message => ({ message }))
    : Object.entries(result as Readonly<Record<string, string>>).map(([field, message]) => ({ field, message }))
  return errors.filter(({ message }) => typeof message === 'string' && message.trim())
}

function addErrors(errors: FormWizardError[], more: readonly FormWizardError[]): FormWizardError[] {
  for (const error of more) {
    if (!errors.some(({ message }) => message === error.message)) errors.push(error)
  }
  return errors
}

export interface FormWizardMove {
  changed: boolean
  blocked: boolean
  stepId: string
}

/** Framework-independent state for FormWizard. */
export class FormWizardState {
  composing = false
  /** `syncFormWizard` is filling the fields, so their events are not edits. */
  writing = false
  /** Fields without a control of the browser: their value is only read. */
  readonly hiddenFields = new Set<string>()
  /** Where the focus goes once this step is on the page. Set by an action of the user, used by `syncFormWizard`. */
  focusRequest: { step: string; target: 'step' | 'errors' } | undefined
  /** The values that the fields show. Only other values are written into them. */
  shown: Readonly<FormWizardValues> | undefined
  private readonly id: string
  private options: FormWizardOptions
  private internalStep: string
  private readonly initialStep: string
  private internalValues: FormWizardValues
  private initialValues: FormWizardValues
  private readonly completedSteps = new Set<string>()
  private readonly localErrors = new Map<string, FormWizardError[]>()
  /** Text of the owner's errors that an edit made outdated. */
  private readonly dismissed = new Map<string, string>()
  private readonly announced = new Map<string, string>()
  /** Fields that a draft must not store. A name stays here, because a password field can be switched to text. */
  private readonly privateFields = new Set<string>()
  private pendingDraft: FormWizardDraft | undefined
  private draftSaved = false
  private lastDraftKey: string | undefined
  private connected = false
  private status = ''

  constructor(id: string, options: FormWizardOptions) {
    this.id = id
    this.options = options
    const firstEnabled = options.steps.find(step => !step.disabled)?.id ?? options.steps[0]?.id ?? ''
    this.initialStep = options.activeStep ?? options.defaultActiveStep ?? firstEnabled
    this.internalStep = this.initialStep
    this.initialValues = { ...(options.values ?? options.defaultValues) }
    this.internalValues = { ...this.initialValues }
    this.lastDraftKey = options.draftKey
    for (const step of options.steps) this.announced.set(step.id, this.externalKey(step.id))
  }

  /**
   * Takes the values that the fields have on their own, and looks for a saved draft. Runs after the first render:
   * a server has no storage, and its markup must match.
   */
  connect(fields: FormWizardValues): void {
    this.connected = true
    this.initialValues = { ...fields, ...this.initialValues }
    this.internalValues = { ...fields, ...this.internalValues }
    // After a move in the page, the draft in the storage is the one saved from here.
    if (!this.draftSaved) this.pendingDraft = this.readDraft()
  }

  private get labels(): FormWizardLabels {
    return formWizardLabels(this.options.labels, this.options.i18n)
  }

  get controlledStep(): boolean { return this.options.activeStep !== undefined }
  get controlledValues(): boolean { return this.options.values !== undefined }
  get linear(): boolean { return this.options.linear !== false }
  get locked(): boolean { return Boolean(this.options.disabled || this.options.readOnly) }

  get activeStep(): string {
    const desired = this.controlledStep ? this.options.activeStep! : this.internalStep
    if (this.options.steps.some(step => step.id === desired)) return desired
    return this.options.steps.find(step => !step.disabled)?.id ?? this.options.steps[0]?.id ?? ''
  }

  get values(): FormWizardValues {
    return { ...(this.options.values ?? this.internalValues) }
  }

  sync(options: FormWizardOptions): void {
    this.options = options
    if (options.draftKey !== this.lastDraftKey) {
      this.lastDraftKey = options.draftKey
      this.reloadDraft()
    }
    for (const step of options.steps) {
      const key = this.externalKey(step.id)
      if (this.dismissed.get(step.id) !== key) this.dismissed.delete(step.id)
      if ((this.announced.get(step.id) ?? '') === key) continue
      this.announced.set(step.id, key)
      const count = this.errorsForStep(step.id).length
      if (count) this.status = this.labels.fixStepErrors(step.title, count)
    }
  }

  /* Changes by an owner that has no controlled props, such as the custom element. */

  setStep(stepId: string): void {
    this.internalStep = stepId
  }

  setValues(values: Readonly<FormWizardValues>): void {
    this.internalValues = { ...values }
  }

  /** Start values that arrive after the first render. */
  setDefaultValues(values: Readonly<FormWizardValues>): void {
    this.initialValues = { ...this.initialValues, ...values }
    this.internalValues = { ...this.internalValues, ...values }
  }

  /** Looks for a draft again after the storage was replaced. */
  reloadDraft(): void {
    this.pendingDraft = this.connected ? this.readDraft() : undefined
    this.draftSaved = false
  }

  private externalKey(stepId: string): string {
    return (this.options.stepErrors?.[stepId] ?? []).filter(Boolean).join('\n')
  }

  private errorsForStep(stepId: string): FormWizardError[] {
    const errors = [...(this.localErrors.get(stepId) ?? [])]
    return this.dismissed.has(stepId) ? errors : addErrors(errors, toErrors(this.options.stepErrors?.[stepId]))
  }

  get view(): FormWizardView {
    const labels = this.labels
    const activeId = this.activeStep
    const steps = this.options.steps
    const activeIndex = Math.max(0, steps.findIndex(step => step.id === activeId))
    const total = steps.length

    const stepViews: FormWizardStepView[] = steps.map((step, index) => {
      const errors = this.errorsForStep(step.id).map((error, item) => ({ ...error, id: `${this.id}-panel-${step.id}-error-${item}` }))
      const active = step.id === activeId
      const completed = !errors.length && this.completedSteps.has(step.id)
      const disabled = Boolean(this.options.disabled || step.disabled)
      const parts = [labels.stepPosition(index + 1, total, step.title)]
      if (step.description) parts.push(step.description)
      if (step.optional) parts.push(labels.optional)
      if (errors.length > 0) parts.push(labels.stepErrorBadge(errors.length))
      else if (completed) parts.push(labels.stepCompleted)
      return {
        id: step.id,
        index,
        title: step.title,
        description: step.description,
        optional: Boolean(step.optional),
        active,
        completed,
        disabled,
        errors,
        errorCount: errors.length,
        tabIndex: active ? 0 : -1,
        buttonId: `${this.id}-step-${step.id}`,
        panelId: `${this.id}-panel-${step.id}`,
        ariaLabel: parts.join(', '),
      }
    })

    const activeStepView = stepViews[activeIndex]
    const hasPrevious = steps.slice(0, activeIndex).some(step => !step.disabled)
    const hasNext = steps.slice(activeIndex + 1).some(step => !step.disabled)

    return {
      steps: stepViews,
      activeStep: activeId,
      activeIndex,
      activeTitle: activeStepView?.title ?? '',
      activeErrors: activeStepView?.errors ?? [],
      values: this.values,
      canPrevious: hasPrevious && !this.options.disabled,
      isLastStep: !hasNext,
      draftAvailable: Boolean(this.pendingDraft && this.options.draftKey),
      draftSaved: this.draftSaved,
      hasDraftKey: Boolean(this.options.draftKey),
      disabled: Boolean(this.options.disabled),
      readOnly: Boolean(this.options.readOnly),
      locked: this.locked,
      action: this.options.action,
      // Never `get` by itself: a submit before the script runs would put the answers into the address.
      method: this.options.method ?? 'post',
      encType: this.options.encType,
      errorsTitleId: `${this.id}-errors-title`,
      label: this.options.label ?? labels.wizard,
      labels,
      status: this.status,
    }
  }

  private validate(stepId: string, native: readonly FormWizardError[], values: FormWizardValues): FormWizardError[] {
    const errors = addErrors([...native], toErrors(this.options.validateStep?.(stepId, values)))
    if (errors.length > 0) {
      this.localErrors.set(stepId, errors)
      this.completedSteps.delete(stepId)
    } else {
      this.localErrors.delete(stepId)
      this.completedSteps.add(stepId)
    }
    return errors
  }

  /**
   * Takes the values of the fields. Returns them when they differ from the known ones.
   * `editedStep` is the step where the user just typed: its answered errors go away.
   */
  updateValues(fields: FormWizardValues, editedStep?: string): FormWizardValues | undefined {
    if (this.locked) return undefined
    const before = this.values
    const changed = Object.keys(fields).filter(name => !sameValue(before[name], fields[name]))
    if (editedStep !== undefined) {
      const left = this.localErrors.get(editedStep)?.filter(({ field }) => field !== undefined && !changed.includes(field))
      if (left?.length) this.localErrors.set(editedStep, left)
      else this.localErrors.delete(editedStep)
      const external = this.externalKey(editedStep)
      if (external) this.dismissed.set(editedStep, external)
    }
    if (changed.length === 0) return undefined
    const next = { ...before, ...fields }
    if (!this.controlledValues) this.internalValues = next
    // A draft that is still offered must not be lost because the user began to type.
    if (!this.pendingDraft) this.saveDraft(next, this.activeStep)
    return next
  }

  /** `check` asks the fields themselves. It runs only when the step has to be valid, because it makes fields show errors. */
  goToStep(targetId: string, check: () => readonly FormWizardError[] = () => [], values = this.values): FormWizardMove {
    const { steps } = this.options
    const activeId = this.activeStep
    const stay = (blocked: boolean): FormWizardMove => ({ changed: false, blocked, stepId: activeId })
    if (this.options.disabled) return stay(true)
    const currentIndex = steps.findIndex(step => step.id === activeId)
    let targetIndex = steps.findIndex(step => step.id === targetId)
    if (targetIndex < 0 || steps[targetIndex]!.disabled || targetIndex === currentIndex) return stay(false)

    // Moving forward checks the current step first. Nobody can fix a form that is only shown.
    if (this.linear && !this.locked && targetIndex > currentIndex) {
      const current = steps[currentIndex]!
      const errors = this.validate(current.id, check(), values)
      if (errors.length > 0) {
        this.status = this.labels.fixStepErrors(current.title, errors.length)
        this.focusRequest = { step: current.id, target: 'errors' }
        return stay(true)
      }
      // A jump stops at the first step that still has to be filled in.
      const missing = steps.findIndex((step, index) =>
        index > currentIndex && index < targetIndex && !step.disabled && !step.optional && !this.completedSteps.has(step.id))
      if (missing >= 0) targetIndex = missing
    }

    const target = steps[targetIndex]!
    if (!this.controlledStep) this.internalStep = target.id
    this.status = this.labels.stepPosition(targetIndex + 1, steps.length, target.title)
    this.focusRequest = { step: target.id, target: 'step' }
    if (!this.pendingDraft && !this.locked) this.saveDraft(values, target.id)
    return { changed: true, blocked: false, stepId: target.id }
  }

  goPrevious(values = this.values): FormWizardMove {
    const steps = this.options.steps
    const currentIndex = steps.findIndex(step => step.id === this.activeStep)
    for (let i = currentIndex - 1; i >= 0; i--) {
      if (!steps[i]!.disabled) {
        return this.goToStep(steps[i]!.id, undefined, values)
      }
    }
    return { changed: false, blocked: false, stepId: this.activeStep }
  }

  goNext(check?: () => readonly FormWizardError[], values = this.values): FormWizardMove {
    const steps = this.options.steps
    const currentIndex = steps.findIndex(step => step.id === this.activeStep)
    for (let i = currentIndex + 1; i < steps.length; i++) {
      if (!steps[i]!.disabled) {
        return this.goToStep(steps[i]!.id, check, values)
      }
    }
    return { changed: false, blocked: false, stepId: this.activeStep }
  }

  submitAll(
    nativeByStep: Readonly<Record<string, readonly FormWizardError[]>> = {},
    values = this.values,
  ): { valid: boolean; firstInvalidStep?: string } {
    if (this.locked) return { valid: false }
    let first: { step: FormWizardStep; count: number } | undefined
    for (const step of this.options.steps) {
      if (step.disabled) continue
      const count = this.validate(step.id, nativeByStep[step.id] ?? [], values).length
      if (count > 0) first ??= { step, count }
    }
    if (first) {
      if (!this.controlledStep) this.internalStep = first.step.id
      this.status = this.labels.fixStepErrors(first.step.title, first.count)
      this.focusRequest = { step: first.step.id, target: 'errors' }
      return { valid: false, firstInvalidStep: first.step.id }
    }
    this.dismissed.clear()
    this.forgetDraft()
    return { valid: true }
  }

  /* ── Drafts ──────────────────────────────────── */

  /** Marks fields whose values must never reach the storage. */
  keepPrivate(names: Iterable<string>): void {
    for (const name of names) this.privateFields.add(name)
  }

  private draftValues(values: Readonly<FormWizardValues>): FormWizardValues {
    return Object.fromEntries(Object.entries(values).filter(([name, value]) =>
      !this.privateFields.has(name)
      && !this.options.draftExclude?.includes(name)
      && !PRIVATE_NAME.test(name)
      && ![value].flat().some(isCardNumber)))
  }

  private readDraft(): FormWizardDraft | undefined {
    const { draftKey, draftStorage, draftMaxAgeDays = 7 } = this.options
    if (!draftKey) return undefined
    try {
      const raw = resolveStorage(draftStorage)?.getItem(`${DRAFT_PREFIX}${draftKey}`)
      if (!raw) return undefined
      const draft = JSON.parse(raw) as Partial<FormWizardDraft> | null
      const age = Date.now() - Date.parse(String(draft?.savedAt))
      // A date in the future would keep a draft for ever.
      if (!draft?.values || typeof draft.values !== 'object' || !(age > -DAY && age < draftMaxAgeDays * DAY)) {
        this.forgetDraft()
        return undefined
      }
      const values: FormWizardValues = {}
      for (const [name, stored] of Object.entries(draft.values)) {
        const value = cleanValue(stored)
        if (value !== undefined) values[name] = value
      }
      return { activeStep: String(draft.activeStep ?? ''), values: this.draftValues(values), savedAt: String(draft.savedAt) }
    } catch {
      // Blocked storage and a broken entry both mean that there is no draft.
      return undefined
    }
  }

  private saveDraft(values: FormWizardValues, activeStep: string): boolean {
    const { draftKey, draftStorage } = this.options
    if (!draftKey) return false
    const draft: FormWizardDraft = { activeStep, values: this.draftValues(values), savedAt: new Date().toISOString() }
    this.draftSaved = false
    try {
      const storage = resolveStorage(draftStorage)
      storage?.setItem(`${DRAFT_PREFIX}${draftKey}`, JSON.stringify(draft))
      this.draftSaved = storage !== undefined
    } catch {
      // Storage may be blocked or full. The form works without a draft.
    }
    return this.draftSaved
  }

  private forgetDraft(): void {
    const { draftKey, draftStorage } = this.options
    if (draftKey && draftStorage !== null) clearFormWizardDraft(draftKey, draftStorage)
    this.pendingDraft = undefined
    this.draftSaved = false
  }

  /** The user asked to save, so an older draft that was only offered is replaced. */
  saveDraftNow(values = this.values): boolean {
    if (this.locked || !this.saveDraft(values, this.activeStep)) {
      this.status = this.options.draftKey ? this.labels.draftNotSaved : ''
      return false
    }
    this.pendingDraft = undefined
    this.status = this.labels.draftSaved
    return true
  }

  restoreDraft(): { draft: FormWizardDraft; values: FormWizardValues; stepId: string } | undefined {
    const draft = this.pendingDraft
    if (!draft || this.locked) return undefined
    const values = { ...this.values, ...draft.values }
    if (!this.controlledValues) this.internalValues = values
    const known = this.options.steps.some(step => step.id === draft.activeStep && !step.disabled)
    const stepId = known ? draft.activeStep : this.activeStep
    if (!this.controlledStep) this.internalStep = stepId
    this.pendingDraft = undefined
    this.draftSaved = true
    this.localErrors.clear()
    this.status = this.labels.draftRestored
    this.focusRequest = { step: stepId, target: 'step' }
    return { draft, values, stepId }
  }

  discardDraft(): boolean {
    if (!this.options.draftKey) return false
    this.forgetDraft()
    this.status = this.labels.draftDiscarded
    // The button that had the focus is gone.
    this.focusRequest = { step: this.activeStep, target: 'step' }
    return true
  }

  reset(): void {
    this.completedSteps.clear()
    this.localErrors.clear()
    this.dismissed.clear()
    this.status = ''
    this.focusRequest = undefined
    this.shown = undefined
    if (!this.controlledStep) this.internalStep = this.initialStep
    if (!this.controlledValues) this.internalValues = { ...this.initialValues }
    this.forgetDraft()
  }

  /** Values and first step after a reset, for the owner of a controlled form. */
  get initial(): { values: FormWizardValues; stepId: string } {
    return { values: { ...this.initialValues }, stepId: this.initialStep }
  }
}

/* ── The steps on the page ──────────────────────── */

type FormControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

const NOT_A_VALUE = new Set(['submit', 'button', 'reset', 'image', 'file'])

function getPanels(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('[data-wizard-step]')].filter(panel => panel.closest('.form-wizard') === root)
}

const getControls = (panel: HTMLElement): FormControl[] => [...panel.querySelectorAll<FormControl>('input, textarea, select')]

/** Unlike `checkValidity()`, asks without an `invalid` event. */
const isInvalid = (control: FormControl): boolean => control.willValidate && !control.validity.valid

const isCheck = (control: FormControl): control is HTMLInputElement => control.type === 'checkbox' || control.type === 'radio'

/** The named fields of all steps, grouped as a form sends them. */
function getFields(root: HTMLElement): Map<string, FormControl[]> {
  const fields = new Map<string, FormControl[]>()
  for (const control of getPanels(root).flatMap(getControls)) {
    if (!control.name || NOT_A_VALUE.has(control.type) || control.disabled) continue
    const group = fields.get(control.name)
    if (group) group.push(control)
    else fields.set(control.name, [control])
  }
  return fields
}

function readField(controls: readonly FormControl[]): FormWizardValue {
  const values = controls.flatMap(control => {
    if (isCheck(control)) return control.checked ? [control.value] : []
    if (control instanceof HTMLSelectElement && control.multiple) return [...control.selectedOptions].map(option => option.value)
    return [control.value]
  })
  const [first] = controls
  const list = first!.type === 'select-multiple' || (controls.length > 1 && first!.type !== 'radio')
  return list ? values : values[0] ?? ''
}

function readValues(root: HTMLElement, state: FormWizardState): FormWizardValues {
  const values: FormWizardValues = {}
  for (const [name, controls] of getFields(root)) {
    values[name] = readField(controls)
    if (controls.every(control => control.type === 'hidden')) state.hiddenFields.add(name)
    if (controls.some(control => control.type === 'password'
      || PRIVATE_AUTOCOMPLETE.test(control.getAttribute('autocomplete') ?? '')
      || control.closest('[data-wizard-no-draft]'))) state.keepPrivate([name])
  }
  // A custom field may have no hidden input when nothing is chosen.
  for (const name of state.hiddenFields) {
    if (!(name in values)) values[name] = Array.isArray(state.shown?.[name]) ? [] : ''
  }
  return values
}

/** Sets a value so that a framework that controls the field sees the change, too. */
function writeControl(control: FormControl, value: FormWizardValue): void {
  const wanted = [value].flat()
  if (isCheck(control)) {
    const checked = wanted.includes(control.value) && !(value === '' && control.type === 'checkbox')
    if (control.checked === checked) return
    // React listens to `click` for these two.
    control.click()
    if (control.checked !== checked) control.checked = checked
    return
  }
  if (control instanceof HTMLSelectElement) {
    const options = [...control.options]
    if (options.every(option => option.selected === wanted.includes(option.value))) return
    for (const option of options) option.selected = wanted.includes(option.value)
  } else {
    const next = wanted[0] ?? ''
    if (control.value === next) return
    const caret = document.activeElement === control ? control.selectionStart : null
    const prototype = control instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
    // React replaces the setter of the element, and would ignore the event below.
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(control, next)
    if (caret !== null) control.setSelectionRange(caret, caret)
    control.dispatchEvent(new Event('input', { bubbles: true }))
  }
  control.dispatchEvent(new Event('change', { bubbles: true }))
}

function controlLabel(control: FormControl): string {
  // A group is named by its legend. The label of a radio button names only one answer.
  const legend = control.type === 'radio' ? control.closest('fieldset:not(.form-wizard-panels)')?.querySelector(':scope > legend')?.textContent : undefined
  const text = legend ?? control.labels?.[0]?.textContent ?? control.getAttribute('aria-label') ?? control.name
  return text.replace(/\s*\*\s*$/, '').trim()
}

/** Problems that the browser or a field component itself reports. One for a group of radio buttons. */
function nativeErrors(panel: HTMLElement | undefined, state: FormWizardState): FormWizardError[] {
  const errors: FormWizardError[] = []
  const groups = new Set<string>()
  for (const control of panel ? getControls(panel) : []) {
    if (control.checkValidity()) continue
    if (control.type === 'radio' && control.name) {
      if (groups.has(control.name)) continue
      groups.add(control.name)
    }
    const label = controlLabel(control)
    const message = control.validationMessage || state.view.labels.invalidField
    errors.push({ message: label ? `${label}: ${message}` : message, ...control.name && { field: control.name } })
  }
  return errors
}

/** Joins the message of a field with the field itself. Messages of the field's own component stay. */
function markFields(panel: HTMLElement, errors: readonly FormWizardErrorView[]): void {
  for (const control of getControls(panel)) {
    const error = control.name ? errors.find(({ field }) => field === control.name) : undefined
    const old = control.getAttribute('aria-describedby') ?? ''
    const ids = old.split(' ').filter(id => id && !id.startsWith(`${panel.id}-error`))
    const described = [...ids, ...error ? [error.id] : []].join(' ')
    if (described !== old) {
      if (described) control.setAttribute('aria-describedby', described)
      else control.removeAttribute('aria-describedby')
    }
    // The browser reports its own problems. Only a message of `validateStep` needs the attribute.
    if (error && !isInvalid(control) && !control.hasAttribute('aria-invalid')) {
      control.setAttribute('aria-invalid', 'true')
      control.dataset.wizardInvalid = ''
    } else if (!error && control.dataset.wizardInvalid !== undefined) {
      control.removeAttribute('aria-invalid')
      delete control.dataset.wizardInvalid
    }
  }
}

function moveFocus(root: HTMLElement, panel: HTMLElement, view: FormWizardView, target: 'step' | 'errors'): void {
  if (target === 'errors') {
    const names = new Set(view.activeErrors.map(({ field }) => field))
    const invalid = getControls(panel).find(control => isInvalid(control) || (control.name && names.has(control.name)))
    invalid?.focus()
    // A field may forward the focus to its own control. A hidden one takes none.
    if (invalid && panel.contains(document.activeElement)) return
    root.querySelector<HTMLElement>('.form-wizard-errors')?.focus()
    return
  }
  const heading = panel.querySelector<HTMLElement>('h1, h2, h3, h4, h5, h6') ?? panel
  if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1
  heading.focus()
}

/** Shows the active step, writes values that the owner changed, joins errors with fields, and moves the focus. */
export function syncFormWizard(root: HTMLElement, view: FormWizardView, state: FormWizardState): void {
  const steps = new Map(view.steps.map(step => [step.id, step]))
  let active: HTMLElement | undefined
  for (const panel of getPanels(root)) {
    const step = steps.get(panel.dataset.wizardStep ?? '')
    if (!step) continue
    if (step.active) active = panel
    panel.id = step.panelId
    panel.setAttribute('role', 'region')
    panel.setAttribute('aria-labelledby', step.buttonId)
    panel.hidden = !step.active
    panel.dataset.active = String(step.active)
    markFields(panel, step.errors)
  }

  // Before `connect` the fields still have their own values, which the state has to read first.
  if (state.shown && !state.composing) {
    const before = state.shown
    state.shown = view.values
    state.writing = true
    for (const [name, controls] of getFields(root)) {
      const value = view.values[name]
      if (value === undefined || sameValue(value, before[name])) continue
      for (const control of controls) if (control.type !== 'hidden') writeControl(control, value)
    }
    state.writing = false
  }

  const { focusRequest } = state
  if (active && focusRequest?.step === view.activeStep) {
    state.focusRequest = undefined
    moveFocus(root, active, view, focusRequest.target)
  }
}

/** Connect FormWizard DOM events, per-step validation, draft restore/save/discard, keyboard navigation, and submission. */
export function connectFormWizard(root: HTMLElement, state: FormWizardState, binding: FormWizardBinding): () => void {
  const controller = new AbortController()
  const { signal } = controller
  const findPanel = (stepId: string) => getPanels(root).find(panel => panel.dataset.wizardStep === stepId)
  const ownForm = (event: Event) =>
    event.target instanceof HTMLFormElement && event.target.closest('.form-wizard') === root ? event.target : undefined

  /** The fields are the truth: a component or a password manager may fill them without an event. */
  const collect = (editedStep?: string): FormWizardValues => {
    const fields = readValues(root, state)
    state.shown = { ...state.values, ...fields }
    const next = state.updateValues(fields, editedStep)
    if (next) binding.onValuesChange?.(next)
    return next ?? { ...state.values, ...fields }
  }

  const checkActive = () => nativeErrors(findPanel(state.activeStep), state)

  const finishMove = (move: FormWizardMove) => {
    if (move.changed) binding.onActiveStepChange?.(move.stepId)
    binding.render()
  }

  const handleEdit = (event: Event) => {
    if (state.writing || state.composing || !(event.target instanceof Element)) return
    const panel = event.target.closest<HTMLElement>('[data-wizard-step]')
    if (!panel || panel.closest('.form-wizard') !== root) return
    collect(panel.dataset.wizardStep)
    binding.render()
  }
  root.addEventListener('input', handleEdit, { signal })
  root.addEventListener('change', handleEdit, { signal })
  root.addEventListener('compositionstart', () => { state.composing = true }, { signal })
  root.addEventListener('compositionend', event => {
    state.composing = false
    handleEdit(event)
  }, { signal })

  root.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    const button = event.target.closest<HTMLButtonElement>('[data-wizard-step-trigger], [data-wizard-action]')
    if (!button || button.disabled || button.closest('.form-wizard') !== root) return
    const stepId = button.dataset.wizardStepTrigger
    if (stepId !== undefined) {
      const values = collect()
      finishMove(state.goToStep(stepId, checkActive, values))
      return
    }
    switch (button.dataset.wizardAction) {
      case 'previous':
        finishMove(state.goPrevious(collect()))
        break
      case 'save-draft':
        state.saveDraftNow(collect())
        binding.render()
        break
      case 'restore-draft': {
        const restored = state.restoreDraft()
        if (!restored) return
        binding.onValuesChange?.(restored.values)
        if (restored.stepId !== state.view.activeStep) binding.onActiveStepChange?.(restored.stepId)
        binding.onDraftRestore?.(restored.draft)
        binding.render()
        break
      }
      case 'discard-draft':
        if (state.discardDraft()) binding.onDraftDiscard?.()
        binding.render()
        break
      default:
        // The second click of a double click on Next lands on Submit, which takes its place.
        if (event.detail > 1) event.preventDefault()
    }
  }, { signal })

  root.addEventListener('keydown', event => {
    const triggers = [...root.querySelectorAll<HTMLButtonElement>('[data-wizard-step-trigger]')]
    moveToolbarFocus(event, root, triggers.filter(button => !button.disabled && button.closest('.form-wizard') === root), () => {})
  }, { signal })

  // Next and Submit are both submit buttons, so Enter in a field does what the visible button does.
  root.addEventListener('submit', event => {
    if (!ownForm(event)) return
    const values = collect()
    if (!state.view.isLastStep) {
      event.preventDefault()
      finishMove(state.goNext(checkActive, values))
      return
    }
    const errors = Object.fromEntries(getPanels(root).map(panel => [panel.dataset.wizardStep ?? '', nativeErrors(panel, state)]))
    const before = state.activeStep
    const { valid, firstInvalidStep } = state.submitAll(errors, values)
    if (!valid || state.view.action === undefined) event.preventDefault()
    if (valid) binding.onComplete?.(values)
    else if (firstInvalidStep && firstInvalidStep !== before) binding.onActiveStepChange?.(firstInvalidStep)
    binding.render()
  }, { signal })

  root.addEventListener('reset', event => {
    if (!ownForm(event)) return
    // Wait for later listeners, which may cancel, and for the browser's own reset.
    setTimeout(() => {
      if (signal.aborted || event.defaultPrevented) return
      const { values, stepId } = state.initial
      const moved = state.activeStep !== stepId
      state.reset()
      state.shown = {}
      binding.onValuesChange?.(values)
      if (moved) binding.onActiveStepChange?.(stepId)
      binding.render()
    }, 0)
  }, { signal })

  const fields = readValues(root, state)
  state.connect(fields)
  state.shown = fields
  binding.render()
  return () => controller.abort()
}
