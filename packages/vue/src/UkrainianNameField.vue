<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectUkrainianNameField, syncUkrainianNameField, UkrainianNameFieldState } from '@umstack/core'
import type { UkrainianNameValue } from '@umstack/core'
import type { UkrainianNameFieldProps } from './ukrainian-name-field-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/ukrainian-name-field'

const props = defineProps<UkrainianNameFieldProps>()
const emit = defineEmits<{
  'update:value': [value: UkrainianNameValue]
  valueChange: [value: UkrainianNameValue]
}>()

const id = `${useId()}-uk-name`
const rootRef = ref<HTMLFieldSetElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new UkrainianNameFieldState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncUkrainianNameField(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectUkrainianNameField(rootRef.value!, state, {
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
    class="uk-name-field"
    :aria-label="view.groupLabel"
    :aria-labelledby="view.groupLabelledby"
    :aria-describedby="view.describedBy"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <legend v-if="label" :id="`${id}-label`" class="uk-name-label">{{ label }}</legend>
    <p v-if="description" :id="`${id}-description`" class="uk-name-description">{{ description }}</p>
    <div class="uk-name-parts">
      <div v-for="part in view.parts" :key="part.key" class="uk-name-part">
        <label :for="part.id" class="uk-name-part-label">
          <span>{{ part.label }}</span>
          <span v-if="part.hint" class="uk-name-part-hint">{{ part.hint }}</span>
        </label>
        <input
          :id="part.id"
          type="text"
          :name="part.name"
          class="uk-name-input"
          :data-name-part="part.key"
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
    <p :id="`${id}-error`" class="uk-name-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <div class="uk-name-notice">
      <p class="uk-name-status" role="status">{{ view.status }}</p>
      <button v-if="view.canUndo" type="button" class="uk-name-undo">{{ view.undoLabel }}</button>
    </div>
  </fieldset>
</template>
