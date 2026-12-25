<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectPhoneField, PhoneFieldState, syncPhoneField } from '@umstack/core'
import type { PhoneFieldProps } from './phone-field-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/phone-field'

const props = withDefaults(defineProps<PhoneFieldProps>(), {
  variant: 'flat',
  size: 'md',
  fullWidth: true,
  autoComplete: 'tel',
})
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
  countryChange: [country: string | undefined]
}>()

const id = `${useId()}-phone-field`
const i18n = useI18n()
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const state = new PhoneFieldState(id, { ...props, locale: props.locale ?? i18n.value.locale, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, locale: props.locale ?? i18n.value.locale, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncPhoneField(rootRef.value, state) }

onMounted(() => {
  applyView()
  disconnect = connectPhoneField(rootRef.value!, state, {
    onValueChange: value => {
      emit('update:value', value)
      emit('valueChange', value)
    },
    onCountryChange: country => emit('countryChange', country),
    render: () => { version.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <div
    ref="rootRef"
    class="phone-field"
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
    <label v-if="label" :id="`${id}-label`" :for="`${id}-input`" class="phone-field-label">{{ label }}</label>
    <div class="phone-field-control">
      <button
        type="button"
        class="phone-field-country"
        :aria-label="view.countryLabel"
        aria-haspopup="dialog"
        :aria-expanded="view.open"
        :aria-controls="`${id}-popup`"
        :disabled="view.locked"
      >
        <span dir="ltr">{{ view.countryText }}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div :id="`${id}-popup`" class="phone-field-popup" :dir="i18n.hasProvider ? i18n.direction : undefined" popover="manual" role="dialog" :aria-label="view.labels.country">
        <input
          type="text"
          class="phone-field-search"
          role="combobox"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          enterkeyhint="go"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          :aria-expanded="view.entries.length > 0"
          :aria-controls="`${id}-list`"
          :aria-activedescendant="view.activeId"
          :aria-label="view.labels.search"
          :placeholder="view.labels.search"
        />
        <div :id="`${id}-list`" class="phone-field-list" role="listbox" :aria-label="view.labels.country" :hidden="!view.entries.length">
          <div
            v-for="entry in view.entries"
            :id="entry.id"
            :key="entry.code"
            class="phone-field-option"
            role="option"
            :aria-selected="entry.selected"
            :data-country="entry.code"
            :data-active="entry.active ? 'true' : undefined"
          >
            <span class="phone-field-option-name">{{ entry.name }}</span>
            <span class="phone-field-option-code" dir="ltr">{{ entry.callingCode }}</span>
          </div>
        </div>
        <p class="phone-field-empty" aria-hidden="true" :hidden="view.entries.length > 0">{{ view.labels.empty }}</p>
      </div>
      <input
        :id="`${id}-input`"
        type="tel"
        class="phone-field-input"
        dir="ltr"
        :autocomplete="autoComplete"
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
    <input type="hidden" class="phone-field-value" :name="name" :value="view.value" :disabled="disabled" />
    <p v-if="description" :id="`${id}-description`" class="phone-field-description">{{ description }}</p>
    <p :id="`${id}-error`" class="phone-field-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="phone-field-status" role="status">{{ view.status }}</p>
  </div>
</template>
