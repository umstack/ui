<script setup lang="ts">
import '@umstack/core/css/input'
import { mergeAriaIds, xIcon } from '@umstack/core'
import type { InputVariant, SemanticColor, Size, Radius, LabelPlacement } from '@umstack/core/types'
import { computed, nextTick, ref, useId, watchEffect } from 'vue'
import { useI18n } from './i18n.js'

const i18n = useI18n()

const fieldId = useId()

const model = defineModel<string>()

const props = withDefaults(defineProps<{
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  type?: string
  name?: string
  placeholder?: string
  label?: string
  labelPlacement?: LabelPlacement
  description?: string
  errorMessage?: string
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  clearable?: boolean
  autoComplete?: string
  minLength?: number
  maxLength?: number
  min?: number | string
  max?: number | string
  step?: number | string
  pattern?: string
}>(), {
  type: 'text',
  labelPlacement: 'outside',
  clearable: true,
})

const emit = defineEmits<{
  clear: []
}>()

const inputRef = ref<HTMLInputElement | null>(null)
const initial = model.value ?? ''

const isInside = computed(() => props.labelPlacement === 'inside')
const isInvalid = computed(() => !!props.errorMessage)

function syncValue() {
  const el = inputRef.value
  const next = model.value ?? ''
  if (el && el.value !== next) el.value = next
}

function onInput(event: Event) {
  model.value = (event.target as HTMLInputElement).value
  void nextTick(syncValue)
}

function clear() {
  model.value = ''
  void nextTick(syncValue)
  inputRef.value?.focus()
  emit('clear')
}

watchEffect((onCleanup) => {
  const form = inputRef.value?.form
  if (!form) return
  // Wait for later listeners, which may cancel, and for the browser's own reset.
  const reset = (event: Event) => setTimeout(() => {
    if (!inputRef.value || event.defaultPrevented) return
    model.value = initial
    void nextTick(syncValue)
  })
  form.addEventListener('reset', reset)
  onCleanup(() => form.removeEventListener('reset', reset))
})
</script>

<template>
  <div
    class="input-wrapper"
    :data-variant="variant"
    :data-color="color"
    :data-size="size"
    :data-radius="radius"
    :data-label-placement="labelPlacement"
    :data-disabled="disabled ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="isInvalid ? 'true' : undefined"
  >
    <label :for="fieldId" v-if="label && !isInside" class="input-label">{{ label }}</label>
    <div class="input-field-wrapper">
      <label :for="fieldId" v-if="label && isInside" class="input-label">{{ label }}</label>
      <div class="input-inner-wrapper">
        <slot name="start" />
        <input
        :id="fieldId"
        :aria-label="ariaLabel"
        :aria-labelledby="ariaLabelledby"
        :aria-describedby="mergeAriaIds(ariaDescribedby, (errorMessage || description) ? `${fieldId}-helper` : undefined)"
          ref="inputRef"
          class="input"
          :type="type"
          :name="name"
          :value="model"
          :placeholder="placeholder ?? ' '"
          :disabled="disabled || undefined"
          :readonly="readOnly || undefined"
          :required="required || undefined"
          :autocomplete="autoComplete"
          :minlength="minLength"
          :maxlength="maxLength"
          :min="min != null ? String(min) : undefined"
          :max="max != null ? String(max) : undefined"
          :step="step != null ? String(step) : undefined"
          :pattern="pattern"
          :aria-invalid="isInvalid || undefined"
          @input="onInput"
        />
        <button
          v-if="clearable && !disabled && !readOnly"
          type="button"
          class="input-clear-btn"
          :aria-label="i18n.t('input.clear', 'Clear input')"
          @click="clear"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path :d="xIcon" /></svg>
        </button>
        <slot name="end" />
      </div>
    </div>
    <div v-if="errorMessage || description" class="input-helper" :id="`${fieldId}-helper`">
      <p v-if="errorMessage" class="input-error">{{ errorMessage }}</p>
      <p v-else-if="description" class="input-description">{{ description }}</p>
    </div>
  </div>
</template>
