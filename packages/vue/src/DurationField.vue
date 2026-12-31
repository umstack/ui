<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectDurationField, DurationFieldState, syncDurationField } from '@umstack/core'
import type { DurationFieldProps } from './date-fields-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/number-input'
import '@umstack/core/css/duration-field'

const props = withDefaults(defineProps<DurationFieldProps>(), {
  variant: 'flat',
  color: 'default',
  size: 'md',
  labelPlacement: 'outside',
  fullWidth: true,
  allowZero: true,
})
const emit = defineEmits<{
  'update:value': [value: string]
  'update:minutes': [minutes: number | null]
  valueChange: [value: string, minutes: number | null]
  minutesChange: [minutes: number | null]
}>()

const id = `${useId()}-duration-field`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const contextI18n = useI18n()
const state = new DurationFieldState(id, { ...props, i18n: props.i18n ?? contextI18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? contextI18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncDurationField(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectDurationField(rootRef.value!, state, {
    onValueChange: (value, minutes) => {
      emit('update:value', value)
      emit('valueChange', value, minutes)
    },
    onMinutesChange: minutes => {
      emit('update:minutes', minutes)
      emit('minutesChange', minutes)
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
    class="number-input-wrapper duration-field"
    :data-variant="variant"
    :data-color="color"
    :data-size="size"
    :data-radius="radius"
    :data-label-placement="labelPlacement"
    :data-full-width="fullWidth ? 'true' : undefined"
    :data-disabled="disabled ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label && labelPlacement !== 'inside'" :for="`${id}-hours`" class="number-input-label">{{ label }}</label>
    <div class="number-input-field-wrapper">
      <label v-if="label && labelPlacement === 'inside'" :for="`${id}-hours`" class="number-input-label">{{ label }}</label>
      <div class="number-input-inner-wrapper">
        <div class="duration-field-segments" role="group" :aria-label="view.groupLabel" :aria-labelledby="ariaLabelledby">
          <input
            :id="`${id}-hours`"
            type="text"
            inputmode="numeric"
            role="spinbutton"
            class="duration-field-part"
            data-duration-part="hours"
            autocomplete="off"
            placeholder="0"
            :value="view.hoursText"
            :disabled="disabled"
            :readonly="readOnly"
            :aria-label="view.hoursLabel"
            :aria-describedby="view.describedBy"
            :aria-invalid="view.error ? 'true' : undefined"
            :aria-required="view.behavior === 'aria' && required ? 'true' : undefined"
            aria-valuemin="0"
            :aria-valuenow="view.minutes !== null ? view.hoursValue : undefined"
          />
          <span class="duration-field-unit" aria-hidden="true">{{ view.hoursUnit }}</span>
          <input
            :id="`${id}-minutes`"
            type="text"
            inputmode="numeric"
            role="spinbutton"
            class="duration-field-part"
            data-duration-part="minutes"
            autocomplete="off"
            placeholder="00"
            :value="view.minutesPartText"
            :disabled="disabled"
            :readonly="readOnly"
            :aria-label="view.minutesLabel"
            :aria-describedby="view.describedBy"
            :aria-invalid="view.error ? 'true' : undefined"
            :aria-required="view.behavior === 'aria' && required ? 'true' : undefined"
            aria-valuemin="0"
            aria-valuemax="59"
            :aria-valuenow="view.minutes !== null ? view.minutesValue : undefined"
          />
          <span class="duration-field-unit" aria-hidden="true">{{ view.minutesUnit }}</span>
        </div>
        <button v-if="view.canClear" type="button" class="duration-field-clear" data-duration-clear="" :aria-label="view.clearLabel">×</button>
        <div v-if="!hideStepper && !readOnly" class="number-input-stepper-wrapper">
          <button type="button" class="number-input-stepper" data-duration-step="1" :aria-label="view.increaseLabel" :disabled="disabled">
            <svg class="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 14l6-6 6 6" /></svg>
          </button>
          <button type="button" class="number-input-stepper" data-duration-step="-1" :aria-label="view.decreaseLabel" :disabled="disabled">
            <svg class="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10l6 6 6-6" /></svg>
          </button>
        </div>
      </div>
    </div>
    <div class="duration-field-helper">
      <p v-if="description" :id="`${id}-description`" class="duration-field-description">{{ description }}</p>
      <p :id="`${id}-error`" class="duration-field-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    </div>
    <p class="duration-field-status" role="status">{{ view.status }}</p>
    <input type="hidden" class="duration-field-value" :name="name" :value="view.value" :disabled="disabled" />
    <input type="hidden" class="duration-field-minutes-value" :name="minutesName" :value="view.minutesText" :disabled="disabled" />
    <input type="text" class="duration-field-proxy" tabindex="-1" aria-hidden="true" :value="view.value" :disabled="disabled" :required="view.behavior === 'native' && required && !readOnly" />
  </div>
</template>
