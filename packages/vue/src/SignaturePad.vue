<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectSignaturePad, SignaturePadState, syncSignaturePad } from '@umstack/core'
import type { SignaturePadProps } from './signature-pad-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/signature-pad'

const props = withDefaults(defineProps<SignaturePadProps>(), {
  variant: 'flat',
})
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
}>()

const id = `${useId()}-signature-pad`
const i18n = useI18n()
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const state = new SignaturePadState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncSignaturePad(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectSignaturePad(rootRef.value!, state, {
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
    class="signature-pad"
    role="group"
    :aria-label="view.groupLabel"
    :aria-labelledby="view.groupLabelledby"
    :data-variant="variant"
    :data-radius="radius"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label" :id="`${id}-label`" :for="`${id}-input`" class="signature-pad-label">{{ label }}</label>
    <div class="signature-pad-surface" :data-blank="view.blank ? '' : undefined">
      <svg class="signature-pad-image" viewBox="0 0 480 160" role="img" :aria-label="view.imageLabel">
        <g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <path class="signature-pad-ink" :d="view.path" />
          <path class="signature-pad-live" />
        </g>
        <text
          class="signature-pad-name"
          x="240"
          :y="view.nameY"
          text-anchor="middle"
          font-family="Segoe Script, Snell Roundhand, cursive"
          :font-size="view.nameSize"
          fill="currentColor"
        >{{ view.name }}</text>
      </svg>
      <span class="signature-pad-hint" aria-hidden="true">{{ view.labels.hint }}</span>
    </div>
    <div class="signature-pad-actions">
      <button
        type="button"
        class="signature-pad-button"
        data-action="undo"
        :disabled="view.locked"
        :aria-disabled="view.canUndo ? undefined : 'true'"
      >{{ view.labels.undo }}</button>
      <button
        type="button"
        class="signature-pad-button"
        data-action="clear"
        :disabled="view.locked"
        :aria-disabled="view.canClear ? undefined : 'true'"
      >{{ view.labels.clear }}</button>
    </div>
    <label :for="`${id}-input`" class="signature-pad-type">{{ view.labels.type }}</label>
    <input
      :id="`${id}-input`"
      type="text"
      class="signature-pad-input"
      dir="auto"
      autocomplete="name"
      spellcheck="false"
      maxlength="100"
      :value="view.text"
      :disabled="disabled"
      :readonly="readOnly"
      :required="view.behavior === 'native' && view.inputRequired"
      :aria-required="view.behavior === 'aria' && view.inputRequired ? 'true' : undefined"
      :aria-describedby="view.describedBy"
      :aria-invalid="view.error ? 'true' : undefined"
    />
    <input type="hidden" class="signature-pad-value" :name="name" :value="view.value" :disabled="disabled" />
    <p v-if="description" :id="`${id}-description`" class="signature-pad-description">{{ description }}</p>
    <p :id="`${id}-error`" class="signature-pad-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="signature-pad-status" role="status">{{ view.status }}</p>
  </div>
</template>
