<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectMoneyField, MoneyFieldState, syncMoneyField } from '@umstack/core'
import type { MoneyFieldProps } from './money-field-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/number-input'
import '@umstack/core/css/money-field'

const props = withDefaults(defineProps<MoneyFieldProps>(), {
  variant: 'flat',
  color: 'default',
  size: 'md',
  labelPlacement: 'outside',
  fullWidth: true,
})
const emit = defineEmits<{
  'update:value': [value: string]
  'update:currency': [currency: string]
  valueChange: [value: string]
  currencyChange: [currency: string]
}>()

const id = `${useId()}-money-field`
const i18n = useI18n()
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const state = new MoneyFieldState(id, { ...props, locale: props.locale ?? i18n.value.locale, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, locale: props.locale ?? i18n.value.locale, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncMoneyField(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectMoneyField(rootRef.value!, state, {
    onValueChange: value => {
      emit('update:value', value)
      emit('valueChange', value)
    },
    onCurrencyChange: currency => {
      emit('update:currency', currency)
      emit('currencyChange', currency)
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
    class="number-input-wrapper money-field"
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
    <label v-if="label && labelPlacement !== 'inside'" :for="`${id}-input`" class="number-input-label">{{ label }}</label>
    <div class="number-input-field-wrapper">
      <label v-if="label && labelPlacement === 'inside'" :for="`${id}-input`" class="number-input-label">{{ label }}</label>
      <div class="number-input-inner-wrapper">
        <span v-if="!view.currencies.length && view.symbolPosition === 'start'" class="money-field-symbol" aria-hidden="true">{{ view.symbol }}</span>
        <input
          :id="`${id}-input`"
          type="text"
          inputmode="decimal"
          class="number-input money-field-input"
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
        <span v-if="!view.currencies.length && view.symbolPosition === 'end'" class="money-field-symbol" aria-hidden="true">{{ view.symbol }}</span>
        <select v-if="view.currencies.length" class="money-field-select" :aria-label="view.currencyLabel" :value="view.currency" :disabled="view.locked">
          <option v-for="option in view.currencies" :key="option.value" :value="option.value">{{ option.text }}</option>
        </select>
        <div v-if="!hideStepper && !readOnly" class="number-input-stepper-wrapper">
          <button type="button" class="number-input-stepper" data-money-step="1" :aria-label="view.increaseLabel" :disabled="disabled">
            <svg class="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M6 14l6-6 6 6" />
            </svg>
          </button>
          <button type="button" class="number-input-stepper" data-money-step="-1" :aria-label="view.decreaseLabel" :disabled="disabled">
            <svg class="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M6 10l6 6 6-6" />
            </svg>
          </button>
        </div>
      </div>
    </div>
    <div class="money-field-helper">
      <p v-if="description" :id="`${id}-description`" class="money-field-description">{{ description }}</p>
      <p :id="`${id}-error`" class="money-field-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    </div>
    <span v-if="!view.currencies.length" :id="`${id}-currency`" class="money-field-note">{{ view.currencyName }}</span>
    <p class="money-field-note money-field-status" role="status">{{ view.status }}</p>
    <input type="hidden" class="money-field-value" :name="name" :value="view.value" :disabled="disabled" />
    <input type="hidden" class="money-field-currency-value" :name="currencyName" :value="view.currency" :disabled="disabled" />
  </div>
</template>
