<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectNaturalDateInput, NaturalDateInputState, syncNaturalDateInput, xIcon } from '@umstack/core'
import type { NaturalDateInputProps } from './natural-date-input-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/natural-date-input'

const props = withDefaults(defineProps<NaturalDateInputProps>(), {
  variant: 'flat',
  color: 'default',
  size: 'md',
  fullWidth: true,
})
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
}>()

const id = `${useId()}-natural-date-input`
const contextI18n = useI18n()
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const resolveOptions = () => {
  const resolvedI18n = props.i18n ?? contextI18n.value
  return { ...props, locale: props.locale ?? resolvedI18n.locale, i18n: resolvedI18n }
}
const state = new NaturalDateInputState(id, resolveOptions())

const view = computed(() => {
  version.value
  state.sync(resolveOptions())
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncNaturalDateInput(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectNaturalDateInput(rootRef.value!, state, {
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
    class="natural-date-input"
    :data-variant="variant"
    :data-color="color"
    :data-size="size"
    :data-radius="radius"
    :data-full-width="fullWidth ? 'true' : undefined"
    :data-disabled="disabled ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label" :for="`${id}-input`" class="natural-date-input-label">{{ label }}</label>
    <div class="natural-date-input-frame">
      <input
        :id="`${id}-input`"
        type="text"
        class="natural-date-input-field"
        autocomplete="off"
        :value="view.text"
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
        v-if="view.showClear"
        type="button"
        class="natural-date-input-clear"
        data-natural-date-clear="true"
        :aria-label="view.clearLabel"
        :disabled="view.locked"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path :d="xIcon" />
        </svg>
      </button>
    </div>
    <div
      v-if="view.pending"
      :id="`${id}-preview`"
      class="natural-date-input-preview"
      :data-invalid="view.pending.canAccept ? undefined : 'true'"
    >
      <div class="natural-date-input-preview-body">
        <span class="natural-date-input-preview-text">{{ view.pending.label }}</span>
        <span class="natural-date-input-preview-meta">
          <code class="natural-date-input-preview-iso">{{ view.pending.iso }}</code>
          <span class="natural-date-input-preview-hint">{{ view.pending.problem || view.hint }}</span>
        </span>
      </div>
      <button
        type="button"
        class="natural-date-input-accept"
        data-natural-date-accept="true"
        :disabled="!view.pending.canAccept"
      >
        {{ view.acceptLabel }}
      </button>
    </div>
    <div class="natural-date-input-helper">
      <p v-if="description" :id="`${id}-description`" class="natural-date-input-description">{{ description }}</p>
      <p :id="`${id}-error`" class="natural-date-input-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    </div>
    <p class="natural-date-input-status" role="status">{{ view.status }}</p>
    <input type="hidden" class="natural-date-input-value" :name="name" :value="view.value" :disabled="disabled" />
  </div>
</template>
