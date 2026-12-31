<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectMonthPicker, MonthPickerState, syncMonthPicker } from '@umstack/core'
import type { MonthPickerProps } from './date-fields-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/month-picker'

const props = withDefaults(defineProps<MonthPickerProps>(), { color: 'primary' })
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
  focusChange: [value: string]
}>()

const id = `${useId()}-month-picker`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const contextI18n = useI18n()
const state = new MonthPickerState(id, { ...props, i18n: props.i18n ?? contextI18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? contextI18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncMonthPicker(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectMonthPicker(rootRef.value!, state, {
    onValueChange: value => { emit('update:value', value); emit('valueChange', value) },
    onFocusChange: value => emit('focusChange', value),
    render: () => { version.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <div
    ref="rootRef"
    class="month-picker"
    role="group"
    :aria-label="view.groupLabel"
    :aria-labelledby="ariaLabelledby"
    :aria-describedby="view.describedBy"
    :aria-disabled="disabled ? 'true' : undefined"
    :data-color="color"
    :data-disabled="disabled ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <span v-if="label" class="month-picker-label">{{ label }}</span>
    <div class="month-picker-header">
      <button type="button" class="month-picker-nav" data-month-nav="-1" :aria-label="view.previousYearLabel" :disabled="view.previousDisabled">‹</button>
      <input type="number" class="month-picker-year" :aria-label="view.yearLabel" :min="view.minYear" :max="view.maxYear" :value="String(view.year)" :disabled="disabled" />
      <button type="button" class="month-picker-nav" data-month-nav="1" :aria-label="view.nextYearLabel" :disabled="view.nextDisabled">›</button>
    </div>
    <table class="month-picker-grid" role="grid" :aria-label="view.gridLabel" :aria-readonly="readOnly ? 'true' : undefined">
      <tbody>
        <tr v-for="(row, rowIndex) in view.rows" :key="rowIndex">
          <td v-for="cell in row" :key="cell.value" :aria-selected="cell.selected ? 'true' : 'false'">
            <button
              type="button"
              class="month-picker-cell"
              :data-month="cell.value"
              :tabindex="cell.focused && !cell.disabled ? 0 : -1"
              :disabled="cell.disabled"
              :aria-disabled="cell.disabled || cell.unavailable ? 'true' : undefined"
              :aria-label="cell.label"
              :aria-current="cell.current ? 'date' : undefined"
              :data-selected="cell.selected ? 'true' : undefined"
              :data-current="cell.current ? 'true' : undefined"
              :data-unavailable="cell.unavailable ? 'true' : undefined"
            >{{ cell.text }}</button>
          </td>
        </tr>
      </tbody>
    </table>
    <div v-if="view.canClear" class="month-picker-footer">
      <button type="button" class="month-picker-clear" data-month-clear="">{{ view.clearLabel }}</button>
    </div>
    <div class="month-picker-helper">
      <p v-if="description" :id="`${id}-description`" class="month-picker-description">{{ description }}</p>
      <p :id="`${id}-error`" class="month-picker-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    </div>
    <p class="month-picker-status" role="status">{{ view.status }}</p>
    <input type="hidden" class="month-picker-value" :name="name" :value="view.value" :disabled="disabled" />
    <input type="text" class="month-picker-proxy" tabindex="-1" aria-hidden="true" :value="view.value" :disabled="disabled" :required="view.behavior === 'native' && required && !readOnly" />
  </div>
</template>
