import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react'
import { cls, connectFormWizard, FormWizardState, syncFormWizard } from '@umstack/core'
import type { FormWizardDraft, FormWizardLabels, FormWizardOptions, FormWizardStep, FormWizardValues } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/form-wizard'

export type { FormWizardDraft, FormWizardLabels, FormWizardStep, FormWizardValues }

export interface FormWizardProps extends FormWizardOptions {
  children?: ReactNode
  onActiveStepChange?: (stepId: string) => void
  onValuesChange?: (values: FormWizardValues) => void
  onComplete?: (values: FormWizardValues) => void
  onDraftRestore?: (draft: FormWizardDraft) => void
  onDraftDiscard?: () => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function FormWizard({
  children,
  onActiveStepChange,
  onValuesChange,
  onComplete,
  onDraftRestore,
  onDraftDiscard,
  className,
  ref,
  ...wizard
}: FormWizardProps) {
  'use no memo'
  const id = `um-fw-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options = { ...wizard, i18n: wizard.i18n ?? contextI18n }
  const [state] = useState(() => new FormWizardState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbacksRef = useRef({ onActiveStepChange, onValuesChange, onComplete, onDraftRestore, onDraftDiscard })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbacksRef.current = { onActiveStepChange, onValuesChange, onComplete, onDraftRestore, onDraftDiscard }
    if (rootRef.current) syncFormWizard(rootRef.current, view, state)
  })

  useEffect(() => {
    if (!rootRef.current) return
    return connectFormWizard(rootRef.current, state, {
      onActiveStepChange: stepId => callbacksRef.current.onActiveStepChange?.(stepId),
      onValuesChange: values => callbacksRef.current.onValuesChange?.(values),
      onComplete: values => callbacksRef.current.onComplete?.(values),
      onDraftRestore: draft => callbacksRef.current.onDraftRestore?.(draft),
      onDraftDiscard: () => callbacksRef.current.onDraftDiscard?.(),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('form-wizard', className)}
      role="group"
      aria-label={view.label}
      data-disabled={view.disabled ? 'true' : undefined}
    >
      {view.draftAvailable && (
        <div className="form-wizard-draft-banner" role="region" aria-label={view.labels.draftAvailable}>
          <p className="form-wizard-draft-text">{view.labels.draftAvailable}</p>
          <div className="form-wizard-draft-actions">
            <button type="button" className="form-wizard-button" data-wizard-action="restore-draft" data-primary="true">
              {view.labels.restoreDraft}
            </button>
            <button type="button" className="form-wizard-button" data-wizard-action="discard-draft">
              {view.labels.discardDraft}
            </button>
          </div>
        </div>
      )}
      <nav className="form-wizard-nav" aria-label={view.labels.stepsNav}>
        <ol className="form-wizard-steps">
          {view.steps.map(step => (
            <li
              key={step.id}
              className="form-wizard-step"
              data-step-id={step.id}
              data-current={String(step.active)}
              data-completed={String(step.completed)}
              data-error={String(step.errorCount > 0)}
            >
              <button
                id={step.buttonId}
                type="button"
                className="form-wizard-step-trigger"
                data-wizard-step-trigger={step.id}
                disabled={step.disabled}
                tabIndex={step.tabIndex}
                aria-label={step.ariaLabel}
                aria-controls={step.panelId}
                aria-current={step.active ? 'step' : undefined}
              >
                <span className="form-wizard-step-index" aria-hidden="true">
                  {step.errorCount > 0 ? '!' : step.completed ? '✓' : step.index + 1}
                </span>
                <span className="form-wizard-step-meta">
                  <span className="form-wizard-step-title">{step.title}</span>
                  {(step.description || step.optional) && (
                    <span className="form-wizard-step-desc">{step.description ?? view.labels.optional}</span>
                  )}
                  {step.errorCount > 0 && (
                    <span className="form-wizard-step-badge">{view.labels.stepErrorBadge(step.errorCount)}</span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <div className="form-wizard-errors" role="group" aria-labelledby={view.errorsTitleId} tabIndex={-1} hidden={view.activeErrors.length === 0}>
        {view.activeErrors.length > 0 && (
          <>
            <p id={view.errorsTitleId} className="form-wizard-errors-title">{view.labels.stepErrorsHeading(view.activeErrors.length)}</p>
            <ul className="form-wizard-errors-list">
              {view.activeErrors.map(error => <li key={error.id} id={error.id}>{error.message}</li>)}
            </ul>
          </>
        )}
      </div>
      <form className="form-wizard-form" action={view.action} method={view.method} encType={view.encType}>
        <fieldset className="form-wizard-panels" role="presentation" disabled={view.locked}>{children}</fieldset>
        <div className="form-wizard-footer">
          <div className="form-wizard-actions-start">
            <button type="button" className="form-wizard-button" data-wizard-action="previous" disabled={!view.canPrevious}>
              {view.labels.previous}
            </button>
            {view.hasDraftKey && (
              <button type="button" className="form-wizard-button" data-wizard-action="save-draft" disabled={view.disabled || view.readOnly}>
                {view.labels.saveDraft}
              </button>
            )}
            {view.draftSaved && (
              <>
                <span className="form-wizard-draft-note">{view.labels.draftSaved}</span>
                <button type="button" className="form-wizard-button" data-wizard-action="discard-draft">{view.labels.discardDraft}</button>
              </>
            )}
          </div>
          <div className="form-wizard-actions-end">
            <button
              type="submit"
              className="form-wizard-button"
              data-wizard-action={view.isLastStep ? 'submit' : 'next'}
              data-primary="true"
              formNoValidate
              disabled={view.disabled || (view.isLastStep && view.readOnly)}
            >
              {view.isLastStep ? view.labels.submit : view.labels.next}
            </button>
          </div>
        </div>
      </form>
      <p className="form-wizard-status" role="status">{view.status}</p>
    </div>
  )
}
