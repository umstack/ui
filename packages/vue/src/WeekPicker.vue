<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectWeekPicker, syncWeekPicker, WeekPickerState } from '@umstack/core'
import type { WeekPickerProps } from './date-fields-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/week-picker'

const props = withDefaults(defineProps<WeekPickerProps>(), { color: 'primary' })
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
  focusChange: [date: string]
}>()

const id = `${useId()}-week-picker`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const contextI18n = useI18n()
const state = new WeekPickerState(id, { ...props, i18n: props.i18n ?? contextI18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? contextI18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncWeekPicker(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectWeekPicker(rootRef.value!, state, {
    onValueChange: value => { emit('update:value', value); emit('valueChange', value) },
    onFocusChange: date => emit('focusChange', date),
    render: () => { version.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <div
    ref="rootRef"
    class="week-picker"
    role="group"
    :aria-label="view.groupLabel"
    :aria-labelledby="ariaLabelledby"
    :aria-describedby="view.describedBy"
    :aria-disabled="disabled ? 'true' : undefined"
    :data-color="color"
    :data-disabled="disabled ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <span v-if="label" class="week-picker-label">{{ label }}</span>
    <div class="week-picker-header">
      <button type="button" class="week-picker-nav" data-week-nav="-1" :aria-label="view.previousMonthLabel" :disabled="view.previousDisabled">‹</button>
      <div class="week-picker-title" aria-live="polite" aria-atomic="true">{{ view.title }}</div>
      <button type="button" class="week-picker-nav" data-week-nav="1" :aria-label="view.nextMonthLabel" :disabled="view.nextDisabled">›</button>
    </div>
    <table class="week-picker-grid" role="grid" :aria-label="view.title" :aria-readonly="readOnly ? 'true' : undefined">
      <thead>
        <tr>
          <th scope="col" class="week-picker-week-col">{{ view.weekHeader }}</th>
          <th v-for="(wd, index) in view.weekdays" :key="index" scope="col" :abbr="wd.long">{{ wd.short }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, rowIndex) in view.rows" :key="rowIndex">
          <th scope="row" class="week-picker-week-col">
            <button
              type="button"
              class="week-picker-week-btn"
              :data-week-row="row.week"
              tabindex="-1"
              :aria-label="row.weekLabel"
              :disabled="row.disabled"
              :aria-disabled="row.disabled || row.unavailable ? 'true' : undefined"
              :data-selected="row.selected ? 'true' : undefined"
              :data-unavailable="row.unavailable ? 'true' : undefined"
            >{{ row.weekText }}</button>
          </th>
          <td v-for="day in row.days" :key="day.date" :aria-selected="day.selected ? 'true' : 'false'">
            <button
              type="button"
              class="week-picker-day"
              :data-week-date="day.date"
              :data-week="day.week"
              :tabindex="day.focused && !day.disabled ? 0 : -1"
              :disabled="day.disabled"
              :aria-disabled="day.disabled || day.unavailable ? 'true' : undefined"
              :aria-label="day.label"
              :aria-current="day.today ? 'date' : undefined"
              :data-selected="day.selected ? 'true' : undefined"
              :data-today="day.today ? 'true' : undefined"
              :data-outside="day.outside ? 'true' : undefined"
              :data-unavailable="day.unavailable ? 'true' : undefined"
            >{{ day.text }}</button>
          </td>
        </tr>
      </tbody>
    </table>
    <div v-if="view.summary || view.canClear" class="week-picker-footer">
      <span class="week-picker-summary">{{ view.summary }}</span>
      <button v-if="view.canClear" type="button" class="week-picker-clear" data-week-clear="">{{ view.clearLabel }}</button>
    </div>
    <div class="week-picker-helper">
      <p v-if="description" :id="`${id}-description`" class="week-picker-description">{{ description }}</p>
      <p :id="`${id}-error`" class="week-picker-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    </div>
    <p class="week-picker-status" role="status">{{ view.status }}</p>
    <input type="hidden" class="week-picker-value" :name="name" :value="view.value" :disabled="disabled" />
    <input type="text" class="week-picker-proxy" tabindex="-1" aria-hidden="true" :value="view.value" :disabled="disabled" :required="view.behavior === 'native' && required && !readOnly" />
  </div>
</template>
