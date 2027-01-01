<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectFormWizard, FormWizardState, syncFormWizard } from '@umstack/core'
import type { FormWizardDraft, FormWizardValues } from '@umstack/core'
import type { FormWizardProps } from './form-wizard-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/form-wizard'

const props = withDefaults(defineProps<FormWizardProps>(), {
  linear: true,
})
const emit = defineEmits<{
  'update:activeStep': [stepId: string]
  'update:values': [values: FormWizardValues]
  activeStepChange: [stepId: string]
  valuesChange: [values: FormWizardValues]
  complete: [values: FormWizardValues]
  draftRestore: [draft: FormWizardDraft]
  draftDiscard: []
}>()

const id = `${useId()}-form-wizard`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new FormWizardState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncFormWizard(rootRef.value, view.value, state) }

onMounted(() => {
  applyView()
  disconnect = connectFormWizard(rootRef.value!, state, {
    onActiveStepChange: stepId => {
      emit('update:activeStep', stepId)
      emit('activeStepChange', stepId)
    },
    onValuesChange: values => {
      emit('update:values', values)
      emit('valuesChange', values)
    },
    onComplete: values => emit('complete', values),
    onDraftRestore: draft => emit('draftRestore', draft),
    onDraftDiscard: () => emit('draftDiscard'),
    render: () => { version.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <div
    ref="rootRef"
    class="form-wizard"
    role="group"
    :aria-label="view.label"
    :data-disabled="view.disabled ? 'true' : undefined"
  >
    <div v-if="view.draftAvailable" class="form-wizard-draft-banner" role="region" :aria-label="view.labels.draftAvailable">
      <p class="form-wizard-draft-text">{{ view.labels.draftAvailable }}</p>
      <div class="form-wizard-draft-actions">
        <button type="button" class="form-wizard-button" data-wizard-action="restore-draft" data-primary="true">{{ view.labels.restoreDraft }}</button>
        <button type="button" class="form-wizard-button" data-wizard-action="discard-draft">{{ view.labels.discardDraft }}</button>
      </div>
    </div>
    <nav class="form-wizard-nav" :aria-label="view.labels.stepsNav">
      <ol class="form-wizard-steps">
        <li
          v-for="step in view.steps"
          :key="step.id"
          class="form-wizard-step"
          :data-step-id="step.id"
          :data-current="String(step.active)"
          :data-completed="String(step.completed)"
          :data-error="String(step.errorCount > 0)"
        >
          <button
            :id="step.buttonId"
            type="button"
            class="form-wizard-step-trigger"
            :data-wizard-step-trigger="step.id"
            :disabled="step.disabled"
            :tabindex="step.tabIndex"
            :aria-label="step.ariaLabel"
            :aria-controls="step.panelId"
            :aria-current="step.active ? 'step' : undefined"
          >
            <span class="form-wizard-step-index" aria-hidden="true">{{ step.errorCount > 0 ? '!' : step.completed ? '✓' : step.index + 1 }}</span>
            <span class="form-wizard-step-meta">
              <span class="form-wizard-step-title">{{ step.title }}</span>
              <span v-if="step.description || step.optional" class="form-wizard-step-desc">{{ step.description ?? view.labels.optional }}</span>
              <span v-if="step.errorCount > 0" class="form-wizard-step-badge">{{ view.labels.stepErrorBadge(step.errorCount) }}</span>
            </span>
          </button>
        </li>
      </ol>
    </nav>
    <div class="form-wizard-errors" role="group" :aria-labelledby="view.errorsTitleId" tabindex="-1" :hidden="view.activeErrors.length === 0">
      <template v-if="view.activeErrors.length > 0">
        <p :id="view.errorsTitleId" class="form-wizard-errors-title">{{ view.labels.stepErrorsHeading(view.activeErrors.length) }}</p>
        <ul class="form-wizard-errors-list">
          <li v-for="error in view.activeErrors" :id="error.id" :key="error.id">{{ error.message }}</li>
        </ul>
      </template>
    </div>
    <form class="form-wizard-form" :action="view.action" :method="view.method" :enctype="view.encType">
      <fieldset class="form-wizard-panels" role="presentation" :disabled="view.locked"><slot /></fieldset>
      <div class="form-wizard-footer">
        <div class="form-wizard-actions-start">
          <button type="button" class="form-wizard-button" data-wizard-action="previous" :disabled="!view.canPrevious">{{ view.labels.previous }}</button>
          <button v-if="view.hasDraftKey" type="button" class="form-wizard-button" data-wizard-action="save-draft" :disabled="view.disabled || view.readOnly">{{ view.labels.saveDraft }}</button>
          <template v-if="view.draftSaved">
            <span class="form-wizard-draft-note">{{ view.labels.draftSaved }}</span>
            <button type="button" class="form-wizard-button" data-wizard-action="discard-draft">{{ view.labels.discardDraft }}</button>
          </template>
        </div>
        <div class="form-wizard-actions-end">
          <button
            type="submit"
            class="form-wizard-button"
            :data-wizard-action="view.isLastStep ? 'submit' : 'next'"
            data-primary="true"
            formnovalidate
            :disabled="view.disabled || (view.isLastStep && view.readOnly)"
          >{{ view.isLastStep ? view.labels.submit : view.labels.next }}</button>
        </div>
      </div>
    </form>
    <p class="form-wizard-status" role="status">{{ view.status }}</p>
  </div>
</template>
