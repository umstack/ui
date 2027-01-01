import { createEffect, createMemo, createSignal, createUniqueId, flush, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectFormWizard, FormWizardState, syncFormWizard } from '@umstack/core'
import type { FormWizardDraft, FormWizardLabels, FormWizardOptions, FormWizardStep, FormWizardValues, I18nContextValue } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/form-wizard'

export type { FormWizardDraft, FormWizardLabels, FormWizardStep, FormWizardValues }

export interface FormWizardProps
  extends FormWizardOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'role' | keyof FormWizardOptions> {
  onActiveStepChange?: (stepId: string) => void
  onValuesChange?: (values: FormWizardValues) => void
  onComplete?: (values: FormWizardValues) => void
  onDraftRestore?: (draft: FormWizardDraft) => void
  onDraftDiscard?: () => void
}

const wizardOptions = (props: FormWizardProps, i18n: I18nContextValue): FormWizardOptions => ({
  steps: props.steps,
  activeStep: props.activeStep,
  defaultActiveStep: props.defaultActiveStep,
  values: props.values,
  defaultValues: props.defaultValues,
  stepErrors: props.stepErrors,
  validateStep: props.validateStep,
  linear: props.linear,
  draftKey: props.draftKey,
  draftStorage: props.draftStorage,
  draftMaxAgeDays: props.draftMaxAgeDays,
  draftExclude: props.draftExclude,
  action: props.action,
  method: props.method,
  encType: props.encType,
  disabled: props.disabled,
  readOnly: props.readOnly,
  label: props.label,
  labels: props.labels,
  i18n,
})

export function FormWizard(props: FormWizardProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'steps', 'activeStep', 'defaultActiveStep', 'values', 'defaultValues', 'stepErrors', 'validateStep',
    'linear', 'draftKey', 'draftStorage', 'draftMaxAgeDays', 'draftExclude', 'action', 'method', 'encType', 'disabled', 'readOnly', 'label', 'labels', 'i18n', 'children',
    'onActiveStepChange', 'onValuesChange', 'onComplete', 'onDraftRestore', 'onDraftDiscard', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-form-wizard`
  const state = untrack(() => new FormWizardState(id, wizardOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(wizardOptions(props, i18n()))
    return state.view
  })

  const stepIds = createMemo(
    () => view().steps.map(step => step.id),
    { equals: (a, b) => a.length === b.length && a.every((item, i) => item === b[i]) },
  )

  createEffect(view, current => { if (root) syncFormWizard(root, current, state) })
  onSettled(() => {
    // The first render request comes from here, where Solid processes the write by itself.
    let settling = true
    const disconnect = connectFormWizard(root!, state, {
      onActiveStepChange: stepId => props.onActiveStepChange?.(stepId),
      onValuesChange: values => props.onValuesChange?.(values),
      onComplete: values => props.onComplete?.(values),
      onDraftRestore: draft => props.onDraftRestore?.(draft),
      onDraftDiscard: () => props.onDraftDiscard?.(),
      render: () => {
        setVersion(v => v + 1)
        if (!settling) flush()
      },
    })
    settling = false
    return disconnect
  })

  return (
    <div
      {...rest}
      ref={node => {
        root = node
        untrack(() => { if (typeof props.ref === 'function') props.ref(node) })
      }}
      class={['form-wizard', props.class]}
      role="group"
      aria-label={view().label}
      data-disabled={view().disabled ? 'true' : undefined}
    >
      <Show when={view().draftAvailable}>
        <div class="form-wizard-draft-banner" role="region" aria-label={view().labels.draftAvailable}>
          <p class="form-wizard-draft-text">{view().labels.draftAvailable}</p>
          <div class="form-wizard-draft-actions">
            <button type="button" class="form-wizard-button" data-wizard-action="restore-draft" data-primary="true">
              {view().labels.restoreDraft}
            </button>
            <button type="button" class="form-wizard-button" data-wizard-action="discard-draft">
              {view().labels.discardDraft}
            </button>
          </div>
        </div>
      </Show>
      <nav class="form-wizard-nav" aria-label={view().labels.stepsNav}>
        <ol class="form-wizard-steps">
          <For each={stepIds()}>
            {(stepId, idx) => {
              const step = () => view().steps[idx()]!
              return (
                <li
                  class="form-wizard-step"
                  data-step-id={stepId}
                  data-current={String(step().active)}
                  data-completed={String(step().completed)}
                  data-error={String(step().errorCount > 0)}
                >
                  <button
                    id={step().buttonId}
                    type="button"
                    class="form-wizard-step-trigger"
                    data-wizard-step-trigger={stepId}
                    disabled={step().disabled}
                    tabindex={step().tabIndex}
                    aria-label={step().ariaLabel}
                    aria-controls={step().panelId}
                    aria-current={step().active ? 'step' : undefined}
                  >
                    <span class="form-wizard-step-index" aria-hidden="true">
                      {step().errorCount > 0 ? '!' : step().completed ? '✓' : step().index + 1}
                    </span>
                    <span class="form-wizard-step-meta">
                      <span class="form-wizard-step-title">{step().title}</span>
                      <Show when={step().description || step().optional}>
                        <span class="form-wizard-step-desc">{step().description ?? view().labels.optional}</span>
                      </Show>
                      <Show when={step().errorCount > 0}>
                        <span class="form-wizard-step-badge">{view().labels.stepErrorBadge(step().errorCount)}</span>
                      </Show>
                    </span>
                  </button>
                </li>
              )
            }}
          </For>
        </ol>
      </nav>
      <div class="form-wizard-errors" role="group" aria-labelledby={view().errorsTitleId} tabindex={-1} hidden={view().activeErrors.length === 0}>
        <Show when={view().activeErrors.length > 0}>
          <p id={view().errorsTitleId} class="form-wizard-errors-title">{view().labels.stepErrorsHeading(view().activeErrors.length)}</p>
          <ul class="form-wizard-errors-list">
            <For each={view().activeErrors}>{error => <li id={error.id}>{error.message}</li>}</For>
          </ul>
        </Show>
      </div>
      <form class="form-wizard-form" action={view().action} method={view().method} enctype={view().encType}>
        <fieldset class="form-wizard-panels" role="presentation" disabled={view().locked}>{props.children}</fieldset>
        <div class="form-wizard-footer">
          <div class="form-wizard-actions-start">
            <button type="button" class="form-wizard-button" data-wizard-action="previous" disabled={!view().canPrevious}>
              {view().labels.previous}
            </button>
            <Show when={view().hasDraftKey}>
              <button type="button" class="form-wizard-button" data-wizard-action="save-draft" disabled={view().disabled || view().readOnly}>
                {view().labels.saveDraft}
              </button>
            </Show>
            <Show when={view().draftSaved}>
              <span class="form-wizard-draft-note">{view().labels.draftSaved}</span>
              <button type="button" class="form-wizard-button" data-wizard-action="discard-draft">{view().labels.discardDraft}</button>
            </Show>
          </div>
          <div class="form-wizard-actions-end">
            <button
              type="submit"
              class="form-wizard-button"
              data-wizard-action={view().isLastStep ? 'submit' : 'next'}
              data-primary="true"
              formnovalidate
              disabled={view().disabled || (view().isLastStep && view().readOnly)}
            >
              {view().isLastStep ? view().labels.submit : view().labels.next}
            </button>
          </div>
        </div>
      </form>
      <p class="form-wizard-status" role="status">{view().status}</p>
    </div>
  )
}
