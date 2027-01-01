<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectConsentField, ConsentFieldState, syncConsentField } from '@umstack/core'
import type { ConsentRecord } from '@umstack/core'
import type { ConsentFieldProps } from './consent-field-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/consent-field'

const props = withDefaults(defineProps<ConsentFieldProps>(), {
  required: true,
})
const emit = defineEmits<{
  consentChange: [record: ConsentRecord]
}>()

const id = `${useId()}-consent-field`
const rootRef = ref<HTMLDivElement | null>(null)
const tick = ref(0)
const i18n = useI18n()
const state = new ConsentFieldState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  tick.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncConsentField(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectConsentField(rootRef.value!, state, {
    onConsentChange: record => emit('consentChange', record),
    render: () => { tick.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <div
    ref="rootRef"
    class="consent-field"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label :for="`${id}-input`" class="consent-field-row">
      <input
        :id="`${id}-input`"
        type="checkbox"
        :name="view.checkboxName"
        :value="view.checkboxValue"
        class="consent-field-input"
        :checked="view.agreed"
        :disabled="disabled"
        :required="view.behavior === 'native' && view.required"
        :aria-required="view.behavior === 'aria' && view.required ? 'true' : undefined"
        :aria-label="view.inputLabel"
        :aria-labelledby="view.labelledBy"
        :aria-describedby="view.describedBy"
        :aria-invalid="view.error ? 'true' : undefined"
      />
      <span class="consent-field-body">
        <span :id="`${id}-text`" class="consent-field-text">{{ view.text }}</span>
        <span :id="`${id}-meta`" class="consent-field-meta">{{ view.versionLabel }} · SHA-256: {{ view.hash.slice(0, 12) }}…</span>
      </span>
    </label>
    <p v-if="description" :id="`${id}-description`" class="consent-field-description">{{ description }}</p>
    <p :id="`${id}-error`" class="consent-field-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="consent-field-status" role="status">{{ view.status }}</p>
    <input type="hidden" class="consent-field-version" :name="view.versionName" :value="view.version" :disabled="!(view.agreed && !disabled)" />
    <input type="hidden" class="consent-field-hash" :name="view.hashName" :value="view.hash" :disabled="!(view.agreed && !disabled)" />
  </div>
</template>
