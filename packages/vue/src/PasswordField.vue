<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectPasswordField, PasswordFieldState, syncPasswordField } from '@umstack/core'
import type { PasswordFieldProps } from './password-field-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/password-field'

const props = withDefaults(defineProps<PasswordFieldProps>(), {
  variant: 'flat',
})
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
}>()

const id = `${useId()}-password-field`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new PasswordFieldState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncPasswordField(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectPasswordField(rootRef.value!, state, {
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
    class="password-field"
    :data-variant="variant"
    :data-disabled="disabled ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label" :for="`${id}-input`" class="password-field-label">{{ label }}</label>
    <div class="password-field-box">
      <input
        :id="`${id}-input`"
        :type="view.inputType"
        :name="name"
        class="password-field-input"
        :autocomplete="view.autocomplete"
        autocapitalize="none"
        spellcheck="false"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readOnly"
        :required="view.behavior === 'native' && required"
        :aria-required="view.behavior === 'aria' && required ? 'true' : undefined"
        :aria-label="view.inputLabel"
        :aria-labelledby="ariaLabelledby"
        :aria-describedby="view.describedBy"
        :aria-invalid="view.error ? 'true' : undefined"
      />
      <button
        type="button"
        class="password-field-toggle"
        :aria-controls="`${id}-input`"
        :aria-label="view.toggleLabel"
        :disabled="disabled"
      >
        {{ view.toggleLabel }}
      </button>
    </div>
    <ul v-if="view.rules.length > 0" :id="`${id}-rules`" class="password-field-rules" :aria-label="view.rulesHeading">
      <li v-for="rule in view.rules" :key="rule.id" class="password-field-rule" :data-met="rule.met ? 'true' : 'false'">
        <span class="password-field-rule-mark" aria-hidden="true">{{ rule.met ? '✓' : '•' }}</span>
        <span class="password-field-sr-only">{{ rule.stateText }}: </span>
        <span>{{ rule.label }}</span>
      </li>
    </ul>
    <div class="password-field-helper">
      <p v-if="description" :id="`${id}-description`" class="password-field-description">{{ description }}</p>
      <p :id="`${id}-error`" class="password-field-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    </div>
    <p class="password-field-status" role="status">{{ view.status }}</p>
  </div>
</template>
