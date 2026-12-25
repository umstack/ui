import '@umstack/core/css/form-wizard'
import { connectFormWizard, FormWizardState, syncFormWizard } from '@umstack/core'
import type { FormWizardDraft, FormWizardLabels, FormWizardOptions, FormWizardStep } from '@umstack/core'
import { setAttr, setData } from './dom.js'

export type { FormWizardDraft, FormWizardLabels, FormWizardStep }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string) {
  const node = document.createElement(tag)
  node.className = className
  return node
}

/** Multi-step form with per-step errors and saved drafts. Emits `um-step-change`, `um-values-change`, `um-complete`, `um-draft-restore`, and `um-draft-discard`. */
export class UmFormWizard extends HTMLElement {
  static observedAttributes = ['active-step', 'default-active-step', 'draft-key', 'linear', 'label', 'disabled', 'readonly']
  private static _counter = 0
  private readonly _baseId = `um-form-wizard-${++UmFormWizard._counter}`
  private _state: FormWizardState | undefined
  private _disconnect: (() => void) | undefined
  private _steps: readonly FormWizardStep[] = []
  private _defaultValues: Readonly<Record<string, string>> | undefined
  private _stepErrors: Readonly<Record<string, readonly string[]>> | undefined
  private _validateStep: FormWizardOptions['validateStep']
  private _draftStorage: FormWizardOptions['draftStorage']
  private _labels: Partial<FormWizardLabels> | undefined

  private readonly _root = el('div', 'form-wizard')
  private readonly _draftBanner = el('div', 'form-wizard-draft-banner')
  private readonly _draftText = el('p', 'form-wizard-draft-text')
  private readonly _draftRestoreBtn = el('button', 'form-wizard-button')
  private readonly _draftDiscardBtn = el('button', 'form-wizard-button')
  private readonly _nav = el('nav', 'form-wizard-nav')
  private readonly _stepsList = el('ol', 'form-wizard-steps')
  private readonly _errorsBox = el('div', 'form-wizard-errors')
  private readonly _errorsTitle = el('p', 'form-wizard-errors-title')
  private readonly _errorsList = el('ul', 'form-wizard-errors-list')
  private readonly _form = el('form', 'form-wizard-form')
  private readonly _panels = el('div', 'form-wizard-panels')
  private readonly _footer = el('div', 'form-wizard-footer')
  private readonly _prevBtn = el('button', 'form-wizard-button')
  private readonly _saveDraftBtn = el('button', 'form-wizard-button')
  private readonly _draftNote = el('span', 'form-wizard-draft-note')
  private readonly _nextBtn = el('button', 'form-wizard-button')
  private readonly _submitBtn = el('button', 'form-wizard-button')
  private readonly _status = el('p', 'form-wizard-status')

  connectedCallback() {
    if (!this._state) {
      this._build()
      this._state = new FormWizardState(this._baseId, this._options())
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectFormWizard(this._root, this._state, {
      onActiveStepChange: activeStep => this.dispatchEvent(new CustomEvent('um-step-change', { detail: { activeStep }, bubbles: true, composed: true })),
      onValuesChange: values => this.dispatchEvent(new CustomEvent('um-values-change', { detail: { values }, bubbles: true, composed: true })),
      onComplete: values => this.dispatchEvent(new CustomEvent('um-complete', { detail: { values }, bubbles: true, composed: true })),
      onDraftRestore: draft => this.dispatchEvent(new CustomEvent('um-draft-restore', { detail: { draft }, bubbles: true, composed: true })),
      onDraftDiscard: () => this.dispatchEvent(new CustomEvent('um-draft-discard', { bubbles: true, composed: true })),
      render: () => this._render(),
    })
  }

  disconnectedCallback() {
    this._disconnect?.()
    this._disconnect = undefined
  }

  attributeChangedCallback() {
    if (!this._state) return
    this._render()
  }

  get steps(): readonly FormWizardStep[] { return this._steps }
  set steps(steps: readonly FormWizardStep[]) {
    this._steps = steps
    this._render()
  }

  get defaultValues(): Readonly<Record<string, string>> | undefined { return this._defaultValues }
  set defaultValues(values: Readonly<Record<string, string>> | undefined) {
    this._defaultValues = values
    this._render()
  }

  get stepErrors(): Readonly<Record<string, readonly string[]>> | undefined { return this._stepErrors }
  set stepErrors(errors: Readonly<Record<string, readonly string[]>> | undefined) {
    this._stepErrors = errors
    this._render()
  }

  get validateStep(): FormWizardOptions['validateStep'] { return this._validateStep }
  set validateStep(fn: FormWizardOptions['validateStep']) {
    this._validateStep = fn
    this._render()
  }

  get draftStorage(): FormWizardOptions['draftStorage'] { return this._draftStorage }
  set draftStorage(storage: FormWizardOptions['draftStorage']) {
    this._draftStorage = storage
    if (this._state) {
      this._state = new FormWizardState(this._baseId, this._options())
      if (this.isConnected) {
        this._disconnect?.()
        this._render()
        this._disconnect = connectFormWizard(this._root, this._state, {
          onActiveStepChange: activeStep => this.dispatchEvent(new CustomEvent('um-step-change', { detail: { activeStep }, bubbles: true, composed: true })),
          onValuesChange: values => this.dispatchEvent(new CustomEvent('um-values-change', { detail: { values }, bubbles: true, composed: true })),
          onComplete: values => this.dispatchEvent(new CustomEvent('um-complete', { detail: { values }, bubbles: true, composed: true })),
          onDraftRestore: draft => this.dispatchEvent(new CustomEvent('um-draft-restore', { detail: { draft }, bubbles: true, composed: true })),
          onDraftDiscard: () => this.dispatchEvent(new CustomEvent('um-draft-discard', { bubbles: true, composed: true })),
          render: () => this._render(),
        })
      }
    }
  }

  get labels(): Partial<FormWizardLabels> { return this._labels ?? {} }
  set labels(labels: Partial<FormWizardLabels> | undefined) {
    this._labels = labels
    this._render()
  }

  get activeStep(): string { return this._state?.activeStep ?? this.getAttribute('active-step') ?? '' }
  set activeStep(stepId: string) {
    this.setAttribute('active-step', stepId)
  }

  get values(): Record<string, string> { return this._state?.values ?? {} }

  private _options(): FormWizardOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const linearAttr = attr('linear')
    return {
      steps: this._steps,
      activeStep: attr('active-step'),
      defaultActiveStep: attr('default-active-step'),
      defaultValues: this._defaultValues,
      stepErrors: this._stepErrors,
      validateStep: this._validateStep,
      linear: linearAttr === undefined ? true : linearAttr !== 'false',
      draftKey: attr('draft-key'),
      draftStorage: this._draftStorage,
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      label: attr('label'),
      labels: this._labels,
    }
  }

  private _build() {
    // Move any user-authored [data-wizard-step] children into the panels container.
    const existingChildren = [...this.childNodes]
    for (const child of existingChildren) {
      if (child !== this._root) this._panels.append(child)
    }

    this._draftBanner.setAttribute('role', 'region')
    this._draftRestoreBtn.type = 'button'
    this._draftRestoreBtn.dataset.wizardAction = 'restore-draft'
    this._draftRestoreBtn.dataset.primary = 'true'
    this._draftDiscardBtn.type = 'button'
    this._draftDiscardBtn.dataset.wizardAction = 'discard-draft'
    const draftActions = el('div', 'form-wizard-draft-actions')
    draftActions.append(this._draftRestoreBtn, this._draftDiscardBtn)
    this._draftBanner.append(this._draftText, draftActions)

    this._nav.append(this._stepsList)

    this._errorsBox.setAttribute('role', 'alert')
    this._errorsBox.tabIndex = -1
    this._errorsBox.append(this._errorsTitle, this._errorsList)

    this._form.noValidate = true
    this._prevBtn.type = 'button'
    this._prevBtn.dataset.wizardAction = 'previous'
    this._saveDraftBtn.type = 'button'
    this._saveDraftBtn.dataset.wizardAction = 'save-draft'
    this._nextBtn.type = 'button'
    this._nextBtn.dataset.wizardAction = 'next'
    this._nextBtn.dataset.primary = 'true'
    this._submitBtn.type = 'submit'
    this._submitBtn.dataset.primary = 'true'

    const startActions = el('div', 'form-wizard-actions-start')
    startActions.append(this._prevBtn, this._saveDraftBtn, this._draftNote)
    const endActions = el('div', 'form-wizard-actions-end')
    endActions.append(this._nextBtn, this._submitBtn)
    this._footer.append(startActions, endActions)

    this._form.append(this._panels, this._footer)
    this._status.setAttribute('role', 'status')
    this._root.append(this._draftBanner, this._nav, this._errorsBox, this._form, this._status)
    this.append(this._root)
  }

  private _render() {
    if (!this._state) return
    const opts = this._options()
    this._state.sync(opts)
    const view = this._state.view

    setData(this._root, 'disabled', view.disabled ? 'true' : null)
    this._root.setAttribute('aria-label', view.label)
    this._nav.setAttribute('aria-label', view.labels.stepsNav)

    this._draftBanner.hidden = !view.draftAvailable
    this._draftBanner.setAttribute('aria-label', view.labels.draftAvailable)
    this._draftText.textContent = view.labels.draftAvailable
    this._draftRestoreBtn.textContent = view.labels.restoreDraft
    this._draftDiscardBtn.textContent = view.labels.discardDraft

    const existingItems = [...this._stepsList.querySelectorAll<HTMLLIElement>('.form-wizard-step')]
    const sameSteps = existingItems.length === view.steps.length
      && view.steps.every((step, idx) => existingItems[idx]!.dataset.stepId === step.id)
    if (!sameSteps) {
      this._stepsList.replaceChildren(...view.steps.map(step => {
        const li = el('li', 'form-wizard-step')
        li.dataset.stepId = step.id
        const btn = el('button', 'form-wizard-step-trigger')
        btn.type = 'button'
        btn.dataset.wizardStepTrigger = step.id
        const idxSpan = el('span', 'form-wizard-step-index')
        idxSpan.setAttribute('aria-hidden', 'true')
        const meta = el('span', 'form-wizard-step-meta')
        const title = el('span', 'form-wizard-step-title')
        const desc = el('span', 'form-wizard-step-desc')
        const badge = el('span', 'form-wizard-step-badge')
        meta.append(title, desc, badge)
        btn.append(idxSpan, meta)
        li.append(btn)
        return li
      }))
    }

    view.steps.forEach((step, idx) => {
      const li = this._stepsList.children[idx] as HTMLLIElement
      li.dataset.current = String(step.active)
      li.dataset.completed = String(step.completed)
      li.dataset.error = String(step.errorCount > 0)
      const btn = li.querySelector<HTMLButtonElement>('.form-wizard-step-trigger')!
      btn.id = step.buttonId
      btn.disabled = step.disabled
      btn.tabIndex = step.tabIndex
      btn.setAttribute('aria-label', step.ariaLabel)
      btn.setAttribute('aria-controls', step.panelId)
      setAttr(btn, 'aria-current', step.active ? 'step' : null)
      const idxSpan = btn.querySelector<HTMLElement>('.form-wizard-step-index')!
      idxSpan.textContent = step.errorCount > 0 ? '!' : step.completed ? '✓' : String(step.index + 1)
      btn.querySelector<HTMLElement>('.form-wizard-step-title')!.textContent = step.title
      const desc = btn.querySelector<HTMLElement>('.form-wizard-step-desc')!
      desc.textContent = step.description ?? (step.optional ? view.labels.optional : '')
      desc.hidden = !desc.textContent
      const badge = btn.querySelector<HTMLElement>('.form-wizard-step-badge')!
      badge.textContent = step.errorCount > 0 ? view.labels.stepErrorBadge(step.errorCount) : ''
      badge.hidden = step.errorCount === 0
    })

    this._errorsBox.hidden = view.activeErrors.length === 0
    this._errorsTitle.textContent = view.activeErrors.length > 0 ? view.labels.stepErrorsHeading(view.activeErrors.length) : ''
    this._errorsList.replaceChildren(...view.activeErrors.map(msg => {
      const li = document.createElement('li')
      li.textContent = msg
      return li
    }))

    this._prevBtn.textContent = view.labels.previous
    this._prevBtn.disabled = !view.canPrevious
    this._saveDraftBtn.textContent = view.labels.saveDraft
    this._saveDraftBtn.hidden = !view.hasDraftKey
    this._saveDraftBtn.disabled = view.disabled || view.readOnly
    this._draftNote.textContent = view.draftSaved ? view.labels.draftSaved : ''
    this._draftNote.hidden = !view.draftSaved
    this._nextBtn.textContent = view.labels.next
    this._nextBtn.hidden = view.isLastStep
    this._nextBtn.disabled = view.disabled
    this._submitBtn.textContent = view.labels.submit
    this._submitBtn.hidden = !view.isLastStep
    this._submitBtn.disabled = view.disabled || view.readOnly
    this._status.textContent = view.status

    syncFormWizard(this._root, view)
  }
}
