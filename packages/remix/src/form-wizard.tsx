import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { cls, connectFormWizard, FormWizardState, syncFormWizard } from '@umstack/core'
import type { FormWizardDraft, FormWizardLabels, FormWizardOptions, FormWizardStep } from '@umstack/core'
import '@umstack/core/css/form-wizard'

export type { FormWizardDraft, FormWizardLabels, FormWizardStep }

export interface FormWizardProps extends FormWizardOptions {
  children?: RemixNode
  onActiveStepChange?: (stepId: string) => void
  onValuesChange?: (values: Record<string, string>) => void
  onComplete?: (values: Record<string, string>) => void
  onDraftRestore?: (draft: FormWizardDraft) => void
  onDraftDiscard?: () => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function FormWizard(handle: Handle<FormWizardProps>) {
  const id = `${handle.id}-form-wizard`
  const state = new FormWizardState(id, handle.props)
  let root: HTMLDivElement | undefined

  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectFormWizard(node, state, {
      onActiveStepChange: stepId => handle.props.onActiveStepChange?.(stepId),
      onValuesChange: values => handle.props.onValuesChange?.(values),
      onComplete: values => handle.props.onComplete?.(values),
      onDraftRestore: draft => handle.props.onDraftRestore?.(draft),
      onDraftDiscard: () => handle.props.onDraftDiscard?.(),
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      disconnect()
      root = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    state.sync(props)
    const view = state.view
    handle.queueTask(() => { if (root) syncFormWizard(root, view) })

    return (
      <div
        class={cls('form-wizard', props.class)}
        aria-label={view.label}
        data-disabled={view.disabled ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {view.draftAvailable && (
          <div class="form-wizard-draft-banner" role="region" aria-label={view.labels.draftAvailable}>
            <p class="form-wizard-draft-text">{view.labels.draftAvailable}</p>
            <div class="form-wizard-draft-actions">
              <button type="button" class="form-wizard-button" data-wizard-action="restore-draft" data-primary="true">
                {view.labels.restoreDraft}
              </button>
              <button type="button" class="form-wizard-button" data-wizard-action="discard-draft">
                {view.labels.discardDraft}
              </button>
            </div>
          </div>
        )}
        <nav class="form-wizard-nav" aria-label={view.labels.stepsNav}>
          <ol class="form-wizard-steps">
            {view.steps.map(step => (
              <li
                key={step.id}
                class="form-wizard-step"
                data-step-id={step.id}
                data-current={String(step.active)}
                data-completed={String(step.completed)}
                data-error={String(step.errorCount > 0)}
              >
                <button
                  id={step.buttonId}
                  type="button"
                  class="form-wizard-step-trigger"
                  data-wizard-step-trigger={step.id}
                  disabled={step.disabled}
                  tabIndex={step.tabIndex}
                  aria-label={step.ariaLabel}
                  aria-controls={step.panelId}
                  aria-current={step.active ? 'step' : undefined}
                >
                  <span class="form-wizard-step-index" aria-hidden="true">
                    {step.errorCount > 0 ? '!' : step.completed ? '✓' : step.index + 1}
                  </span>
                  <span class="form-wizard-step-meta">
                    <span class="form-wizard-step-title">{step.title}</span>
                    {(step.description || step.optional) && (
                      <span class="form-wizard-step-desc">{step.description ?? view.labels.optional}</span>
                    )}
                    {step.errorCount > 0 && (
                      <span class="form-wizard-step-badge">{view.labels.stepErrorBadge(step.errorCount)}</span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <div class="form-wizard-errors" role="alert" tabIndex={-1} hidden={view.activeErrors.length === 0}>
          {view.activeErrors.length > 0 && (
            <>
              <p class="form-wizard-errors-title">{view.labels.stepErrorsHeading(view.activeErrors.length)}</p>
              <ul class="form-wizard-errors-list">
                {view.activeErrors.map((msg, idx) => <li key={`${idx}-${msg}`}>{msg}</li>)}
              </ul>
            </>
          )}
        </div>
        <form class="form-wizard-form" noValidate>
          <div class="form-wizard-panels">{props.children}</div>
          <div class="form-wizard-footer">
            <div class="form-wizard-actions-start">
              <button type="button" class="form-wizard-button" data-wizard-action="previous" disabled={!view.canPrevious}>
                {view.labels.previous}
              </button>
              {view.hasDraftKey && (
                <button type="button" class="form-wizard-button" data-wizard-action="save-draft" disabled={view.disabled || view.readOnly}>
                  {view.labels.saveDraft}
                </button>
              )}
              {view.draftSaved && <span class="form-wizard-draft-note">{view.labels.draftSaved}</span>}
            </div>
            <div class="form-wizard-actions-end">
              {!view.isLastStep && (
                <button type="button" class="form-wizard-button" data-wizard-action="next" data-primary="true" disabled={view.disabled}>
                  {view.labels.next}
                </button>
              )}
              {view.isLastStep && (
                <button type="submit" class="form-wizard-button" data-primary="true" disabled={view.disabled || view.readOnly}>
                  {view.labels.submit}
                </button>
              )}
            </div>
          </div>
        </form>
        <p class="form-wizard-status" role="status">{view.status}</p>
      </div>
    )
  }
}
