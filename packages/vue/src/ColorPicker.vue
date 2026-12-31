<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { ColorPickerState, connectColorPicker, syncColorPicker } from '@umstack/core'
import type { ColorPickerProps } from './color-picker-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/color-picker'

const props = withDefaults(defineProps<ColorPickerProps>(), {
  variant: 'flat',
  size: 'md',
  fullWidth: true,
})
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
}>()

const id = `${useId()}-color-picker`
const i18n = useI18n()
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const state = new ColorPickerState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncColorPicker(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectColorPicker(rootRef.value!, state, {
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
    class="color-picker"
    role="group"
    :aria-label="view.groupLabel"
    :aria-labelledby="view.groupLabelledby"
    :data-variant="variant"
    :data-size="size"
    :data-radius="radius"
    :data-full-width="fullWidth ? 'true' : undefined"
    :data-disabled="disabled ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label" :id="`${id}-label`" :for="`${id}-input`" class="color-picker-label">{{ label }}</label>
    <div class="color-picker-field">
      <span
        class="color-picker-well"
        :data-empty="view.paint ? undefined : 'true'"
        :style="{ '--color-picker-value': view.paint }"
      >
        <input
          type="color"
          class="color-picker-native"
          :aria-label="view.nativeLabel"
          :value="view.nativeValue"
          :disabled="view.locked"
        />
      </span>
      <input
        :id="`${id}-input`"
        type="text"
        class="color-picker-input"
        dir="ltr"
        autocomplete="off"
        autocapitalize="none"
        spellcheck="false"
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
    </div>
    <label
      v-if="alpha"
      class="color-picker-opacity"
      :style="{ '--color-picker-opaque': view.paint && view.nativeValue }"
    >
      <span>{{ view.labels.opacity }}</span>
      <input
        type="range"
        class="color-picker-range"
        min="0"
        max="100"
        :value="view.opacity"
        :disabled="view.opacityLocked"
        :aria-valuetext="view.opacityText"
      />
      <span class="color-picker-opacity-value" aria-hidden="true">{{ view.opacityText }}</span>
    </label>
    <div v-if="view.swatches.length" class="color-picker-swatches" role="group" :aria-label="view.labels.swatches">
      <button
        v-for="swatch in view.swatches"
        :key="swatch.value"
        type="button"
        class="color-picker-swatch"
        :data-color-value="swatch.value"
        :style="{ '--color-picker-value': swatch.value }"
        :aria-label="swatch.label"
        :aria-pressed="swatch.selected"
        :disabled="view.locked"
      />
    </div>
    <input type="hidden" class="color-picker-value" :name="name" :value="view.value" :disabled="disabled" />
    <p v-if="description" :id="`${id}-description`" class="color-picker-description">{{ description }}</p>
    <p :id="`${id}-error`" class="color-picker-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="color-picker-status" role="status">{{ view.status }}</p>
  </div>
</template>
