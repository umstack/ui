<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectWorkingHours, syncWorkingHours, WorkingHoursState } from '@umstack/core'
import type { WorkingHoursSchedule } from '@umstack/core'
import type { WorkingHoursProps } from './date-fields-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/working-hours'

const props = withDefaults(defineProps<WorkingHoursProps>(), { allowOvernight: true })
const emit = defineEmits<{
  'update:value': [value: WorkingHoursSchedule]
  valueChange: [value: WorkingHoursSchedule]
}>()

const id = `${useId()}-working-hours`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const contextI18n = useI18n()
const state = new WorkingHoursState(id, { ...props, i18n: props.i18n ?? contextI18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? contextI18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncWorkingHours(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectWorkingHours(rootRef.value!, state, {
    onValueChange: value => { emit('update:value', value); emit('valueChange', value) },
    render: () => { version.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <div
    ref="rootRef"
    class="working-hours"
    role="group"
    :aria-label="view.groupLabel"
    :aria-labelledby="ariaLabelledby"
    :aria-describedby="view.describedBy"
    :aria-disabled="disabled ? 'true' : undefined"
    :data-disabled="disabled ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <span v-if="label" class="working-hours-label">{{ label }}</span>
    <div class="working-hours-days">
      <div v-for="day in view.days" :key="day.day" class="working-hours-day" :data-day="day.day" :data-invalid="day.error ? 'true' : undefined">
        <div class="working-hours-day-head">
          <span class="working-hours-day-name">{{ day.label }}</span>
          <label class="working-hours-closed-toggle">
            <input type="checkbox" :data-wh-closed="day.day" :checked="day.closed" :disabled="view.locked" :aria-label="day.closedLabel" />
            <span>{{ view.closedText }}</span>
          </label>
          <div class="working-hours-actions">
            <button v-if="day.canAddBreak" type="button" class="working-hours-btn" :data-wh-add-break="day.day" :aria-label="day.addBreakLabel">{{ view.addBreakText }}</button>
            <button v-if="!view.locked" type="button" class="working-hours-btn" :data-wh-copy-open="day.day" :aria-label="day.copyLabel" :aria-expanded="day.copyOpen">{{ view.copyText }}</button>
          </div>
        </div>
        <div v-if="!day.closed" class="working-hours-shifts">
          <div v-for="shift in day.shifts" :key="shift.index">
            <div class="working-hours-shift-row">
              <input type="time" class="working-hours-time" data-wh-time="start" :data-wh-day="day.day" :data-wh-shift="shift.index" :value="shift.start" :disabled="disabled" :readonly="readOnly" :aria-label="shift.startLabel" />
              <span class="working-hours-dash" aria-hidden="true">–</span>
              <input type="time" class="working-hours-time" data-wh-time="end" :data-wh-day="day.day" :data-wh-shift="shift.index" :value="shift.end" :disabled="disabled" :readonly="readOnly" :aria-label="shift.endLabel" />
              <span v-if="shift.overnight" class="working-hours-badge" data-overnight="true">{{ shift.overnightBadge }}</span>
              <button v-if="shift.canRemove" type="button" class="working-hours-btn" :data-wh-day="day.day" :data-wh-remove-shift="shift.index" :aria-label="shift.removeLabel">×</button>
            </div>
            <div v-if="shift.breakAfter" class="working-hours-break">{{ shift.breakAfter }}</div>
          </div>
        </div>
        <div v-if="day.copyOpen" class="working-hours-copy-panel">
          <p class="working-hours-copy-title">{{ day.copyHeading }}</p>
          <div class="working-hours-copy-presets">
            <button type="button" class="working-hours-btn" data-wh-copy-preset="weekdays">{{ view.copyWeekdaysLabel }}</button>
            <button type="button" class="working-hours-btn" data-wh-copy-preset="weekend">{{ view.copyWeekendLabel }}</button>
            <button type="button" class="working-hours-btn" data-wh-copy-preset="all">{{ view.copyAllLabel }}</button>
          </div>
          <div class="working-hours-copy-targets">
            <label v-for="target in day.copyTargets" :key="target.day" class="working-hours-copy-option">
              <input type="checkbox" :data-wh-copy-target="target.day" :checked="target.checked" />
              <span>{{ target.shortLabel }}</span>
            </label>
          </div>
          <div class="working-hours-copy-footer">
            <button type="button" class="working-hours-btn" data-wh-copy-preset="apply">{{ view.copyApplyLabel }}</button>
            <button type="button" class="working-hours-btn" data-wh-copy-preset="cancel">{{ view.copyCancelLabel }}</button>
          </div>
        </div>
        <p v-if="day.error" :id="day.errorId" class="working-hours-day-error">{{ day.error }}</p>
      </div>
    </div>
    <div class="working-hours-helper">
      <p v-if="description" :id="`${id}-description`" class="working-hours-description">{{ description }}</p>
      <p :id="`${id}-error`" class="working-hours-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    </div>
    <p class="working-hours-status" role="status">{{ view.status }}</p>
    <input type="hidden" class="working-hours-value" :name="name" :value="view.serialized" :disabled="disabled" />
    <input type="text" class="working-hours-proxy" tabindex="-1" aria-hidden="true" :value="view.serialized" :disabled="disabled" />
  </div>
</template>
