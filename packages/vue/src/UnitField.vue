<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectUnitField, syncUnitField, UnitFieldState } from '@umstack/core'
import type { UnitFieldProps } from './unit-field-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/unit-field'

const props = withDefaults(defineProps<UnitFieldProps>(), {
  variant: 'flat',
})
const emit = defineEmits<{
  'update:value': [value: string]
  'update:unit': [unit: string]
  valueChange: [value: string]
  unitChange: [unit: string]
}>()

const id = `${useId()}-unit-field`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new UnitFieldState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncUnitField(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectUnitField(rootRef.value!, state, {
    onValueChange: value => {
      emit('update:value', value)
      emit('valueChange', value)
    },
    onUnitChange: unit => {
      emit('update:unit', unit)
      emit('unitChange', unit)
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
    class="unit-field"
    :data-variant="variant"
    :data-disabled="disabled ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label" :for="`${id}-input`" class="unit-field-label">{{ label }}</label>
    <div class="unit-field-box">
      <input
        :id="`${id}-input`"
        type="text"
        inputmode="decimal"
        class="unit-field-input"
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
      <select v-if="view.units.length > 0" class="unit-field-select" :aria-label="view.unitSelectLabel" :value="view.unit" :disabled="view.locked">
        <option v-for="opt in view.units" :key="opt.value" :value="opt.value">{{ opt.symbol }}</option>
      </select>
      <span v-else-if="view.symbol" class="unit-field-symbol" aria-hidden="true">{{ view.symbol }}</span>
    </div>
    <div class="unit-field-helper">
      <p v-if="description" :id="`${id}-description`" class="unit-field-description">{{ description }}</p>
      <p :id="`${id}-error`" class="unit-field-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    </div>
    <span v-if="view.units.length === 0 && view.unitName" :id="`${id}-unit`" class="unit-field-note">{{ view.unitName }}</span>
    <p class="unit-field-status" role="status">{{ view.status }}</p>
    <input type="hidden" class="unit-field-value" :name="name" :value="view.value" :disabled="disabled" />
    <input type="hidden" class="unit-field-unit-value" :name="unitName" :value="view.unit" :disabled="disabled" />
  </div>
</template>
