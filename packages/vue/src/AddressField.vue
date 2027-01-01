<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { AddressFieldState, connectAddressField, syncAddressField } from '@umstack/core'
import type { AddressValue } from '@umstack/core'
import type { AddressFieldProps } from './address-field-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/address-field'

const props = defineProps<AddressFieldProps>()
const emit = defineEmits<{
  'update:value': [value: AddressValue]
  valueChange: [value: AddressValue]
}>()

const id = `${useId()}-address-field`
const rootRef = ref<HTMLFieldSetElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new AddressFieldState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncAddressField(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectAddressField(rootRef.value!, state, {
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
  <fieldset
    ref="rootRef"
    class="address-field"
    :aria-label="view.groupLabel"
    :aria-labelledby="view.groupLabelledby"
    :aria-describedby="view.describedBy"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <legend v-if="label" :id="`${id}-label`" class="address-field-label">{{ label }}</legend>
    <p v-if="description" :id="`${id}-description`" class="address-field-description">{{ description }}</p>
    <div class="address-field-grid">
      <div v-for="part in view.parts" :key="part.key" class="address-field-part">
        <label :for="part.id" class="address-field-part-label">{{ part.label }}</label>
        <input
          :id="part.id"
          type="text"
          :inputmode="part.inputMode"
          :name="part.name"
          class="address-field-input"
          :data-address-part="part.key"
          :autocomplete="part.autocomplete"
          :value="part.value"
          :disabled="disabled"
          :readonly="readOnly"
          :required="view.behavior === 'native' && part.required"
          :aria-required="view.behavior === 'aria' && part.required ? 'true' : undefined"
          :aria-invalid="part.invalid ? 'true' : undefined"
          :aria-describedby="part.describedBy"
        />
      </div>
    </div>
    <p :id="`${id}-error`" class="address-field-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
  </fieldset>
</template>
