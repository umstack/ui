import { inlineArrowStep } from './direction.js'

export interface FormWizardStep {
  id: string
  title: string
  description?: string
  optional?: boolean
  disabled?: boolean
}

export interface FormWizardDraft {
  activeStep: string
  values: Record<string, string>
  savedAt: string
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
  draftRestored: string
  draftDiscarded: string
  optional: string
  stepPosition: (current: number, total: number, title: string) => string
  stepErrorsHeading: (count: number) => string
  stepErrorBadge: (count: number) => string
  stepCompleted: string
  fixStepErrors: (title: string, count: number) => string
}

export interface FormWizardOptions {
  steps: readonly FormWizardStep[]
  /** Controlled active step ID. */
  activeStep?: string
  /** Initial active step ID when uncontrolled. */
  defaultActiveStep?: string
  /** Controlled form values keyed by field `name`. */
  values?: Readonly<Record<string, string>>
  /** Initial form values when uncontrolled. */
  defaultValues?: Readonly<Record<string, string>>
  /** External or server-side errors keyed by step ID. */
  stepErrors?: Readonly<Record<string, readonly string[]>>
  /** Custom validator invoked on Next and Submit. Return error strings or a map of fieldName -> error message. */
  validateStep?: (stepId: string, values: Readonly<Record<string, string>>) => readonly string[] | Readonly<Record<string, string>> | undefined
  /** Require validating each step before advancing past it (default `true`). */
  linear?: boolean
  /** When set, persists and offers draft recovery under this key. */
  draftKey?: string
  /** Storage backend for drafts (defaults to `globalThis.localStorage` when available). */
  draftStorage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
  disabled?: boolean
  readOnly?: boolean
  label?: string
  labels?: Partial<FormWizardLabels>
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
  errors: readonly string[]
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
  activeErrors: readonly string[]
  values: Readonly<Record<string, string>>
  canPrevious: boolean
  isLastStep: boolean
  draftAvailable: boolean
  draftSaved: boolean
  hasDraftKey: boolean
  disabled: boolean
  readOnly: boolean
  label: string
  labels: FormWizardLabels
  status: string
}

export interface FormWizardBinding {
  onActiveStepChange?: (stepId: string) => void
  onValuesChange?: (values: Record<string, string>) => void
  onComplete?: (values: Record<string, string>) => void
  onDraftRestore?: (draft: FormWizardDraft) => void
  onDraftDiscard?: () => void
  render: () => void
}

const DEFAULT_LABELS: FormWizardLabels = {
  wizard: 'Multi-step form',
  stepsNav: 'Form steps',
  previous: 'Back',
  next: 'Next',
  submit: 'Submit',
  saveDraft: 'Save draft',
  restoreDraft: 'Restore draft',
  discardDraft: 'Discard',
  draftAvailable: 'A saved draft is available for this form.',
  draftSaved: 'Draft saved.',
  draftRestored: 'Draft restored.',
  draftDiscarded: 'Draft discarded.',
  optional: 'Optional',
  stepPosition: (current, total, title) => `Step ${current} of ${total}: ${title}`,
  stepErrorsHeading: count => count === 1 ? 'Fix 1 error on this step:' : `Fix ${count} errors on this step:`,
  stepErrorBadge: count => count === 1 ? '1 error' : `${count} errors`,
  stepCompleted: 'Completed',
  fixStepErrors: (title, count) => `${title} has ${count === 1 ? '1 error' : `${count} errors`}.`,
}

const DRAFT_PREFIX = 'umstack:wizard-draft:'

function resolveStorage(custom: FormWizardOptions['draftStorage']): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined {
  if (custom === null) return undefined
  if (custom) return custom
  try {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis ? globalThis.localStorage : undefined
  } catch {
    return undefined
  }
}

/** Private draft storage helpers (ready for second-pass alignment with state-hooks). */
function readWizardDraft(
  key: string | undefined,
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined,
): FormWizardDraft | undefined {
  if (!key || !storage) return undefined
  try {
    const raw = storage.getItem(`${DRAFT_PREFIX}${key}`)
    if (!raw) return undefined
    const parsed = JSON.parse(raw) as Partial<FormWizardDraft>
    if (!parsed || typeof parsed !== 'object' || typeof parsed.values !== 'object' || !parsed.values) return undefined
    const cleanValues: Record<string, string> = {}
    for (const [field, value] of Object.entries(parsed.values)) {
      if (typeof value === 'string') cleanValues[field] = value
    }
    return {
      activeStep: typeof parsed.activeStep === 'string' ? parsed.activeStep : '',
      values: cleanValues,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : '',
    }
  } catch {
    return undefined
  }
}

function writeWizardDraft(
  key: string | undefined,
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined,
  draft: FormWizardDraft,
): boolean {
  if (!key || !storage) return false
  try {
    storage.setItem(`${DRAFT_PREFIX}${key}`, JSON.stringify(draft))
    return true
  } catch {
    return false
  }
}

function removeWizardDraft(
  key: string | undefined,
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined,
): void {
  if (!key || !storage) return
  try {
    storage.removeItem(`${DRAFT_PREFIX}${key}`)
  } catch {
    // Ignore restricted storage environments.
  }
}

function normalizeValidationResult(
  result: readonly string[] | Readonly<Record<string, string>> | undefined,
): string[] {
  if (!result) return []
  if (Array.isArray(result)) return result.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
  return Object.values(result).filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
}

/** Framework-independent state for FormWizard. */
export class FormWizardState {
  private readonly id: string
  private options: FormWizardOptions
  private internalStep: string
  private readonly initialStep: string
  private internalValues: Record<string, string>
  private readonly initialValues: Record<string, string>
  private completedSteps = new Set<string>()
  private localErrors = new Map<string, string[]>()
  private pendingDraft: FormWizardDraft | undefined
  private draftSaved = false
  private lastDraftKey: string | undefined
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
    this.pendingDraft = readWizardDraft(options.draftKey, resolveStorage(options.draftStorage))
  }

  private get labels(): FormWizardLabels {
    return { ...DEFAULT_LABELS, ...this.options.labels }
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

  get values(): Record<string, string> {
    return this.controlledValues ? { ...this.options.values } : { ...this.internalValues }
  }

  sync(options: FormWizardOptions): void {
    this.options = options
    if (options.draftKey !== this.lastDraftKey) {
      this.lastDraftKey = options.draftKey
      this.pendingDraft = readWizardDraft(options.draftKey, resolveStorage(options.draftStorage))
      this.draftSaved = false
    }
  }

  private errorsForStep(stepId: string): string[] {
    const combined: string[] = []
    const local = this.localErrors.get(stepId)
    if (local) combined.push(...local)
    const external = this.options.stepErrors?.[stepId]
    if (external) {
      for (const msg of external) {
        if (msg && !combined.includes(msg)) combined.push(msg)
      }
    }
    return combined
  }

  get view(): FormWizardView {
    const labels = this.labels
    const activeId = this.activeStep
    const steps = this.options.steps
    const activeIndex = Math.max(0, steps.findIndex(step => step.id === activeId))
    const total = steps.length

    const stepViews: FormWizardStepView[] = steps.map((step, index) => {
      const errors = this.errorsForStep(step.id)
      const active = step.id === activeId
      const completed = !errors.length && this.completedSteps.has(step.id)
      const disabled = Boolean(this.options.disabled || step.disabled)
      const parts = [labels.stepPosition(index + 1, total, step.title)]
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
      label: this.options.label ?? labels.wizard,
      labels,
      status: this.status,
    }
  }

  setStepErrors(stepId: string, errors: readonly string[]): void {
    const clean = errors.filter(Boolean)
    if (clean.length > 0) {
      this.localErrors.set(stepId, clean)
      this.completedSteps.delete(stepId)
    } else {
      this.localErrors.delete(stepId)
    }
  }

  validateStepById(stepId: string, nativeErrors: readonly string[] = []): string[] {
    const custom = normalizeValidationResult(this.options.validateStep?.(stepId, this.values))
    const external = this.options.stepErrors?.[stepId] ?? []
    const all: string[] = []
    for (const msg of [...nativeErrors, ...custom, ...external]) {
      if (msg && !all.includes(msg)) all.push(msg)
    }
    this.setStepErrors(stepId, [...nativeErrors, ...custom])
    return all
  }

  updateFieldValue(name: string, value: string): Record<string, string> | undefined {
    if (this.locked || !name) return undefined
    const next = { ...this.values, [name]: value }
    if (!this.controlledValues) this.internalValues = next
    // Clear local errors on the active step once user edits.
    if (this.localErrors.has(this.activeStep)) this.localErrors.delete(this.activeStep)
    if (this.options.draftKey) {
      this.saveDraftNow(next, this.activeStep, false)
    }
    return next
  }

  goToStep(targetId: string, nativeErrorsForCurrent: readonly string[] = []): { changed: boolean; blocked: boolean; stepId: string } {
    if (this.options.disabled) return { changed: false, blocked: true, stepId: this.activeStep }
    const steps = this.options.steps
    const currentIndex = steps.findIndex(step => step.id === this.activeStep)
    const targetIndex = steps.findIndex(step => step.id === targetId)
    if (targetIndex < 0 || steps[targetIndex]!.disabled || targetId === this.activeStep) {
      return { changed: false, blocked: false, stepId: this.activeStep }
    }

    // Moving forward in linear mode validates the current step first.
    if (this.linear && targetIndex > currentIndex) {
      const currentStep = steps[currentIndex]
      if (currentStep) {
        const errors = this.validateStepById(currentStep.id, nativeErrorsForCurrent)
        if (errors.length > 0) {
          this.status = this.labels.fixStepErrors(currentStep.title, errors.length)
          return { changed: false, blocked: true, stepId: this.activeStep }
        }
        this.completedSteps.add(currentStep.id)
      }
      // Also disallow skipping ahead over uncompleted required steps.
      for (let i = currentIndex + 1; i < targetIndex; i++) {
        const intermediate = steps[i]!
        if (!intermediate.disabled && !intermediate.optional && !this.completedSteps.has(intermediate.id)) {
          return { changed: false, blocked: true, stepId: this.activeStep }
        }
      }
    }

    if (!this.controlledStep) this.internalStep = targetId
    const targetStep = steps[targetIndex]!
    this.status = this.labels.stepPosition(targetIndex + 1, steps.length, targetStep.title)
    if (this.options.draftKey) this.saveDraftNow(this.values, targetId, false)
    return { changed: true, blocked: false, stepId: targetId }
  }

  goPrevious(): { changed: boolean; stepId: string } {
    const steps = this.options.steps
    const currentIndex = steps.findIndex(step => step.id === this.activeStep)
    for (let i = currentIndex - 1; i >= 0; i--) {
      if (!steps[i]!.disabled) {
        const result = this.goToStep(steps[i]!.id)
        return { changed: result.changed, stepId: result.stepId }
      }
    }
    return { changed: false, stepId: this.activeStep }
  }

  goNext(nativeErrorsForCurrent: readonly string[] = []): { changed: boolean; blocked: boolean; stepId: string } {
    const steps = this.options.steps
    const currentIndex = steps.findIndex(step => step.id === this.activeStep)
    for (let i = currentIndex + 1; i < steps.length; i++) {
      if (!steps[i]!.disabled) {
        return this.goToStep(steps[i]!.id, nativeErrorsForCurrent)
      }
    }
    return { changed: false, blocked: false, stepId: this.activeStep }
  }

  submitAll(nativeErrorsByStep: Readonly<Record<string, readonly string[]>>): { valid: boolean; firstInvalidStep?: string } {
    if (this.options.disabled) return { valid: false }
    let firstInvalidStep: string | undefined
    let firstInvalidTitle = ''
    let firstInvalidCount = 0

    for (const step of this.options.steps) {
      if (step.disabled) continue
      const errors = this.validateStepById(step.id, nativeErrorsByStep[step.id] ?? [])
      if (errors.length > 0) {
        if (!firstInvalidStep) {
          firstInvalidStep = step.id
          firstInvalidTitle = step.title
          firstInvalidCount = errors.length
        }
      } else {
        this.completedSteps.add(step.id)
      }
    }

    if (firstInvalidStep) {
      if (!this.controlledStep) this.internalStep = firstInvalidStep
      this.status = this.labels.fixStepErrors(firstInvalidTitle, firstInvalidCount)
      return { valid: false, firstInvalidStep }
    }

    // All steps valid -> clear saved draft.
    if (this.options.draftKey) {
      removeWizardDraft(this.options.draftKey, resolveStorage(this.options.draftStorage))
      this.pendingDraft = undefined
      this.draftSaved = false
    }
    return { valid: true }
  }

  saveDraftNow(values = this.values, step = this.activeStep, announce = true): boolean {
    if (!this.options.draftKey) return false
    const draft: FormWizardDraft = {
      activeStep: step,
      values: { ...values },
      savedAt: new Date().toISOString(),
    }
    const ok = writeWizardDraft(this.options.draftKey, resolveStorage(this.options.draftStorage), draft)
    if (ok) {
      this.draftSaved = true
      this.pendingDraft = undefined
      if (announce) this.status = this.labels.draftSaved
    }
    return ok
  }

  restoreDraft(): FormWizardDraft | undefined {
    const draft = this.pendingDraft
    if (!draft) return undefined
    if (!this.controlledValues) this.internalValues = { ...this.initialValues, ...draft.values }
    if (draft.activeStep && this.options.steps.some(step => step.id === draft.activeStep && !step.disabled)) {
      if (!this.controlledStep) this.internalStep = draft.activeStep
    }
    this.pendingDraft = undefined
    this.draftSaved = true
    this.localErrors.clear()
    this.status = this.labels.draftRestored
    return draft
  }

  discardDraft(): boolean {
    if (!this.options.draftKey) return false
    removeWizardDraft(this.options.draftKey, resolveStorage(this.options.draftStorage))
    this.pendingDraft = undefined
    this.draftSaved = false
    this.status = this.labels.draftDiscarded
    return true
  }

  reset(): void {
    this.completedSteps.clear()
    this.localErrors.clear()
    this.status = ''
    if (!this.controlledStep) this.internalStep = this.initialStep
    if (!this.controlledValues) this.internalValues = { ...this.initialValues }
    if (this.options.draftKey) {
      removeWizardDraft(this.options.draftKey, resolveStorage(this.options.draftStorage))
      this.pendingDraft = undefined
      this.draftSaved = false
    }
  }
}

/* ── DOM helpers for projected step panels ──────── */

type FormControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

function getStepPanels(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('[data-wizard-step]')].filter(
    panel => panel.closest('.form-wizard') === root,
  )
}

function getPanelControls(panel: HTMLElement): FormControl[] {
  return [...panel.querySelectorAll<FormControl>('input, textarea, select')].filter(
    control => control.type !== 'hidden' && control.type !== 'submit' && control.type !== 'button' && control.type !== 'reset',
  )
}

function controlLabelText(control: FormControl): string {
  if ('labels' in control && control.labels && control.labels.length > 0) {
    const text = control.labels[0]!.textContent?.trim()
    if (text) return text
  }
  return control.getAttribute('aria-label') || control.name || ''
}

function collectPanelNativeErrors(panel: HTMLElement | undefined): { errors: string[]; firstInvalid: FormControl | undefined } {
  if (!panel) return { errors: [], firstInvalid: undefined }
  const errors: string[] = []
  let firstInvalid: FormControl | undefined
  for (const control of getPanelControls(panel)) {
    if (control.disabled) continue
    if (!control.checkValidity()) {
      if (!firstInvalid) firstInvalid = control
      const label = controlLabelText(control)
      const msg = control.validationMessage || 'Invalid value'
      errors.push(label ? `${label}: ${msg}` : msg)
    }
  }
  return { errors, firstInvalid }
}

function readAllPanelValues(root: HTMLElement): Record<string, string> {
  const result: Record<string, string> = {}
  for (const panel of getStepPanels(root)) {
    for (const control of getPanelControls(panel)) {
      if (!control.name || control.disabled) continue
      if (control instanceof HTMLInputElement && control.type === 'checkbox') {
        result[control.name] = control.checked ? (control.value || 'on') : ''
      } else if (control instanceof HTMLInputElement && control.type === 'radio') {
        if (control.checked) result[control.name] = control.value
      } else {
        result[control.name] = control.value
      }
    }
  }
  return result
}

function applyValuesToPanels(root: HTMLElement, values: Readonly<Record<string, string>>, force = false): void {
  for (const panel of getStepPanels(root)) {
    for (const control of getPanelControls(panel)) {
      if (!control.name) continue
      const next = values[control.name]
      if (next === undefined) continue
      if (!force && document.activeElement === control) continue
      if (control instanceof HTMLInputElement && control.type === 'checkbox') {
        control.checked = Boolean(next)
      } else if (control instanceof HTMLInputElement && control.type === 'radio') {
        control.checked = control.value === next
      } else if (control.value !== next) {
        control.value = next
      }
    }
  }
}

/** Sync projected `[data-wizard-step]` panels' visibility, ARIA linkage, and restored field values. */
export function syncFormWizard(root: HTMLElement, view: FormWizardView, forceValues = false): void {
  const stepById = new Map(view.steps.map(step => [step.id, step]))
  for (const panel of getStepPanels(root)) {
    const id = panel.dataset.wizardStep ?? ''
    const step = stepById.get(id)
    if (!step) continue
    panel.id = step.panelId
    panel.setAttribute('role', 'region')
    panel.setAttribute('aria-labelledby', step.buttonId)
    panel.hidden = !step.active
    panel.dataset.active = String(step.active)
  }
  applyValuesToPanels(root, view.values, forceValues)
}

/** Connect FormWizard DOM events, per-step validation, draft restore/save/discard, keyboard navigation, and submission. */
export function connectFormWizard(root: HTMLElement, state: FormWizardState, binding: FormWizardBinding): () => void {
  const controller = new AbortController()
  const { signal } = controller

  const findPanel = (stepId: string) => getStepPanels(root).find(panel => panel.dataset.wizardStep === stepId)

  const focusStepInvalidOrPanel = (stepId: string) => {
    const panel = findPanel(stepId)
    const { firstInvalid } = collectPanelNativeErrors(panel)
    if (firstInvalid) {
      firstInvalid.focus()
      return
    }
    const alert = root.querySelector<HTMLElement>('.form-wizard-errors')
    if (alert && !alert.hidden) alert.focus()
  }

  const handleFieldChange = (event: Event) => {
    const target = event.target as HTMLElement | null
    if (!target || !target.closest('[data-wizard-step]')) return
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) {
      if (!target.name) return
      const val = target instanceof HTMLInputElement && target.type === 'checkbox'
        ? (target.checked ? (target.value || 'on') : '')
        : target.value
      const next = state.updateFieldValue(target.name, val)
      if (next) binding.onValuesChange?.(next)
      binding.render()
      syncFormWizard(root, state.view)
    }
  }

  root.addEventListener('input', handleFieldChange, { signal })
  root.addEventListener('change', handleFieldChange, { signal })

  root.addEventListener('click', event => {
    const target = event.target as Element | null
    if (!target) return

    const stepButton = target.closest<HTMLButtonElement>('[data-wizard-step-trigger]')
    if (stepButton && !stepButton.disabled && root.contains(stepButton)) {
      event.preventDefault()
      const targetId = stepButton.dataset.wizardStepTrigger!
      const { errors } = collectPanelNativeErrors(findPanel(state.activeStep))
      const result = state.goToStep(targetId, errors)
      binding.render()
      syncFormWizard(root, state.view)
      if (result.changed) binding.onActiveStepChange?.(result.stepId)
      else if (result.blocked) focusStepInvalidOrPanel(state.activeStep)
      return
    }

    const actionButton = target.closest<HTMLButtonElement>('[data-wizard-action]')
    if (!actionButton || actionButton.disabled || !root.contains(actionButton)) return
    const action = actionButton.dataset.wizardAction

    if (action === 'previous') {
      event.preventDefault()
      const result = state.goPrevious()
      binding.render()
      syncFormWizard(root, state.view)
      if (result.changed) binding.onActiveStepChange?.(result.stepId)
    } else if (action === 'next') {
      event.preventDefault()
      const { errors } = collectPanelNativeErrors(findPanel(state.activeStep))
      const result = state.goNext(errors)
      binding.render()
      syncFormWizard(root, state.view)
      if (result.changed) binding.onActiveStepChange?.(result.stepId)
      else if (result.blocked) focusStepInvalidOrPanel(state.activeStep)
    } else if (action === 'save-draft') {
      event.preventDefault()
      const merged = { ...state.values, ...readAllPanelValues(root) }
      state.saveDraftNow(merged, state.activeStep, true)
      binding.render()
      syncFormWizard(root, state.view)
    } else if (action === 'restore-draft') {
      event.preventDefault()
      const restored = state.restoreDraft()
      binding.render()
      syncFormWizard(root, state.view, true)
      if (restored) {
        binding.onValuesChange?.(state.values)
        binding.onActiveStepChange?.(state.activeStep)
        binding.onDraftRestore?.(restored)
      }
    } else if (action === 'discard-draft') {
      event.preventDefault()
      if (state.discardDraft()) {
        binding.render()
        syncFormWizard(root, state.view)
        binding.onDraftDiscard?.()
      }
    }
  }, { signal })

  // Keyboard navigation across step triggers (RTL-aware).
  root.addEventListener('keydown', event => {
    const stepButton = (event.target as Element | null)?.closest<HTMLButtonElement>('[data-wizard-step-trigger]')
    if (!stepButton || !root.contains(stepButton)) return
    const enabled = [...root.querySelectorAll<HTMLButtonElement>('[data-wizard-step-trigger]')].filter(btn => !btn.disabled)
    const index = enabled.indexOf(stepButton)
    if (index < 0) return
    const step = inlineArrowStep(event.key, root)
    let nextIndex: number | undefined
    if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = enabled.length - 1
    else if (step !== undefined) nextIndex = (index + step + enabled.length) % enabled.length
    if (nextIndex !== undefined && enabled[nextIndex]) {
      event.preventDefault()
      enabled[nextIndex]!.focus()
    }
  }, { signal })

  // Form submit validates all steps and either jumps to first failing step or calls onComplete.
  root.addEventListener('submit', event => {
    const form = (event.target as Element | null)?.closest('form')
    if (!form || !root.contains(form)) return
    event.preventDefault()
    const currentValues = { ...state.values, ...readAllPanelValues(root) }
    for (const [k, v] of Object.entries(currentValues)) {
      if (state.values[k] !== v) state.updateFieldValue(k, v)
    }
    const nativeErrorsByStep: Record<string, string[]> = {}
    for (const panel of getStepPanels(root)) {
      const id = panel.dataset.wizardStep
      if (!id) continue
      nativeErrorsByStep[id] = collectPanelNativeErrors(panel).errors
    }
    const prevStep = state.activeStep
    const result = state.submitAll(nativeErrorsByStep)
    binding.render()
    syncFormWizard(root, state.view)
    if (!result.valid) {
      if (result.firstInvalidStep && result.firstInvalidStep !== prevStep) {
        binding.onActiveStepChange?.(result.firstInvalidStep)
      }
      focusStepInvalidOrPanel(result.firstInvalidStep ?? state.activeStep)
      return
    }
    binding.onComplete?.(state.values)
  }, { signal })

  root.addEventListener('reset', event => {
    const form = (event.target as Element | null)?.closest('form')
    if (!form || !root.contains(form)) return
    setTimeout(() => {
      if (signal.aborted || event.defaultPrevented) return
      state.reset()
      binding.render()
      syncFormWizard(root, state.view, true)
      binding.onValuesChange?.(state.values)
      binding.onActiveStepChange?.(state.activeStep)
    }, 0)
  }, { signal })

  syncFormWizard(root, state.view, true)
  return () => controller.abort()
}
