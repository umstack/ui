<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectFormWizard, FormWizardState, syncFormWizard } from '@umstack/core'
  import type { FormWizardOptions } from '@umstack/core'
  import type { FormWizardProps } from './form-wizard.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/form-wizard'

  let {
    steps,
    activeStep,
    defaultActiveStep,
    values,
    defaultValues,
    stepErrors,
    validateStep,
    linear = true,
    draftKey,
    draftStorage,
    draftMaxAgeDays,
    draftExclude,
    action,
    method,
    encType,
    disabled,
    readOnly,
    label,
    labels,
    i18n: propsI18n,
    children,
    onActiveStepChange,
    onValuesChange,
    onComplete,
    onDraftRestore,
    onDraftDiscard,
    class: className,
    ...rest
  }: FormWizardProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-form-wizard`

  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function wizardOptions(): FormWizardOptions {
    return {
      steps,
      activeStep,
      defaultActiveStep,
      values,
      defaultValues,
      stepErrors,
      validateStep,
      linear,
      draftKey,
      draftStorage,
      draftMaxAgeDays,
      draftExclude,
      action,
      method,
      encType,
      disabled,
      readOnly,
      label,
      labels,
      i18n,
    }
  }

  const wizardState = new FormWizardState(id, untrack(wizardOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    wizardState.sync(wizardOptions())
    return wizardState.view
  })

  $effect(() => {
    if (root) syncFormWizard(root, view, wizardState)
  })

  onMount(() => connectFormWizard(root!, wizardState, {
    onActiveStepChange: (next) => onActiveStepChange?.(next),
    onValuesChange: (next) => onValuesChange?.(next),
    onComplete: (next) => onComplete?.(next),
    onDraftRestore: (draft) => onDraftRestore?.(draft),
    onDraftDiscard: () => onDraftDiscard?.(),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('form-wizard', className as string | undefined)}
  role="group"
  aria-label={view.label}
  data-disabled={view.disabled ? 'true' : undefined}
>
  {#if view.draftAvailable}
    <div class="form-wizard-draft-banner" role="region" aria-label={view.labels.draftAvailable}>
      <p class="form-wizard-draft-text">{view.labels.draftAvailable}</p>
      <div class="form-wizard-draft-actions">
        <button type="button" class="form-wizard-button" data-wizard-action="restore-draft" data-primary="true">{view.labels.restoreDraft}</button>
        <button type="button" class="form-wizard-button" data-wizard-action="discard-draft">{view.labels.discardDraft}</button>
      </div>
    </div>
  {/if}
  <nav class="form-wizard-nav" aria-label={view.labels.stepsNav}>
    <ol class="form-wizard-steps">
      {#each view.steps as step (step.id)}
        <li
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
            tabindex={step.tabIndex}
            aria-label={step.ariaLabel}
            aria-controls={step.panelId}
            aria-current={step.active ? 'step' : undefined}
          >
            <span class="form-wizard-step-index" aria-hidden="true">{step.errorCount > 0 ? '!' : step.completed ? '✓' : step.index + 1}</span>
            <span class="form-wizard-step-meta">
              <span class="form-wizard-step-title">{step.title}</span>
              {#if step.description || step.optional}
                <span class="form-wizard-step-desc">{step.description ?? view.labels.optional}</span>
              {/if}
              {#if step.errorCount > 0}
                <span class="form-wizard-step-badge">{view.labels.stepErrorBadge(step.errorCount)}</span>
              {/if}
            </span>
          </button>
        </li>
      {/each}
    </ol>
  </nav>
  <div class="form-wizard-errors" role="group" aria-labelledby={view.errorsTitleId} tabindex="-1" hidden={view.activeErrors.length === 0}>
    {#if view.activeErrors.length > 0}
      <p id={view.errorsTitleId} class="form-wizard-errors-title">{view.labels.stepErrorsHeading(view.activeErrors.length)}</p>
      <ul class="form-wizard-errors-list">
        {#each view.activeErrors as error (error.id)}
          <li id={error.id}>{error.message}</li>
        {/each}
      </ul>
    {/if}
  </div>
  <form class="form-wizard-form" action={view.action} method={view.method} enctype={view.encType}>
    <fieldset class="form-wizard-panels" role="presentation" disabled={view.locked}>{@render children?.()}</fieldset>
    <div class="form-wizard-footer">
      <div class="form-wizard-actions-start">
        <button type="button" class="form-wizard-button" data-wizard-action="previous" disabled={!view.canPrevious}>{view.labels.previous}</button>
        {#if view.hasDraftKey}
          <button type="button" class="form-wizard-button" data-wizard-action="save-draft" disabled={view.disabled || view.readOnly}>{view.labels.saveDraft}</button>
        {/if}
        {#if view.draftSaved}
          <span class="form-wizard-draft-note">{view.labels.draftSaved}</span>
          <button type="button" class="form-wizard-button" data-wizard-action="discard-draft">{view.labels.discardDraft}</button>
        {/if}
      </div>
      <div class="form-wizard-actions-end">
        <button
          type="submit"
          class="form-wizard-button"
          data-wizard-action={view.isLastStep ? 'submit' : 'next'}
          data-primary="true"
          formnovalidate
          disabled={view.disabled || (view.isLastStep && view.readOnly)}
        >
          {view.isLastStep ? view.labels.submit : view.labels.next}
        </button>
      </div>
    </div>
  </form>
  <p class="form-wizard-status" role="status">{view.status}</p>
</div>
