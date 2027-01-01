<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { CodeFieldState, connectCodeField, syncCodeField } from '@umstack/core'
import type { CodeFieldProps } from './code-field-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/code-field'

const props = defineProps<CodeFieldProps>()
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
}>()

const id = `${useId()}-code-field`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new CodeFieldState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncCodeField(rootRef.value, view.value, state) }

onMounted(() => {
  applyView()
  disconnect = connectCodeField(rootRef.value!, state, {
    onValueChange: value => {
      emit('update:value', value)
      emit('valueChange', value)
    },
    render: () => { version.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <div
    ref="rootRef"
    class="code-field"
    :data-disabled="view.disabled ? 'true' : undefined"
    :data-required="view.required ? 'true' : undefined"
    :data-invalid="view.invalid ? 'true' : undefined"
  >
    <label v-if="label" :id="`${id}-label`" :for="`${id}-textarea`" class="code-field-label">{{ label }}</label>
    <div class="code-field-frame">
      <div class="code-field-body">
        <div class="code-field-gutter" aria-hidden="true">
          <span class="code-field-gutter-size">{{ view.lineCount }}</span>
          <div class="code-field-gutter-content">
            <div class="code-field-markers" />
            <div class="code-field-lines">{{ view.lineNumbers }}</div>
          </div>
        </div>
        <textarea
          :id="`${id}-textarea`"
          class="code-field-textarea"
          :name="name"
          :rows="view.rows"
          :placeholder="view.placeholder"
          spellcheck="false"
          autocomplete="off"
          autocapitalize="off"
          dir="ltr"
          :disabled="view.disabled"
          :readonly="view.readOnly"
          :required="view.behavior === 'native' && view.required"
          :aria-label="view.textareaLabel"
          :aria-labelledby="view.textareaLabelledby"
          :aria-describedby="view.describedBy"
          :aria-required="view.behavior === 'aria' && view.required ? 'true' : undefined"
          :aria-invalid="view.invalid ? 'true' : undefined"
        >{{ state.initialValue }}</textarea>
      </div>
      <div class="code-field-bar">
        <div class="code-field-meta">
          <span v-if="view.language" class="code-field-language">{{ view.language }}</span>
          <span :id="`${id}-summary`" class="code-field-summary">{{ view.diagnosticSummary }}</span>
        </div>
        <span class="code-field-cursor">{{ view.cursorText }}</span>
      </div>
      <ul :id="`${id}-diagnostics`" class="code-field-diagnostics" :aria-label="view.labels.diagnostics" :hidden="view.diagnostics.length === 0">
        <li v-for="diag in view.diagnostics" :key="`${diag.index}-${diag.line}-${diag.column}`">
          <button
            type="button"
            class="code-field-diagnostic-button"
            :data-severity="diag.severity"
            :data-code-diagnostic="diag.index"
            :aria-label="diag.buttonLabel"
          >
            <span class="code-field-diagnostic-badge">{{ diag.severityText }}</span>
            <span class="code-field-diagnostic-pos">{{ diag.line }}:{{ diag.column }}</span>
            <span class="code-field-diagnostic-message">{{ diag.message }}</span>
          </button>
        </li>
      </ul>
      <p class="code-field-diagnostics-more" :hidden="!view.moreDiagnostics">{{ view.moreDiagnostics }}</p>
    </div>
    <div class="code-field-helper">
      <p v-if="description" :id="`${id}-description`" class="code-field-description">{{ description }}</p>
      <p :id="`${id}-error`" class="code-field-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    </div>
    <p class="code-field-status" role="status">{{ view.status }}</p>
  </div>
</template>
