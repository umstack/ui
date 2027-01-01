<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectSlugField, SlugFieldState, syncSlugField } from '@umstack/core'
import type { SlugFieldProps } from './slug-field-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/slug-field'

const props = withDefaults(defineProps<SlugFieldProps>(), {
  variant: 'flat',
})
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
}>()

const id = `${useId()}-slug-field`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new SlugFieldState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncSlugField(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectSlugField(rootRef.value!, state, {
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
    class="slug-field"
    :data-variant="variant"
    :data-disabled="disabled ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label" :for="`${id}-input`" class="slug-field-label">{{ label }}</label>
    <div class="slug-field-box">
      <span v-if="view.prefix" :id="`${id}-prefix`" class="slug-field-prefix">{{ view.prefix }}</span>
      <input
        :id="`${id}-input`"
        type="text"
        :name="name"
        class="slug-field-input"
        autocomplete="off"
        spellcheck="false"
        :value="view.value"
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
      <button v-if="view.canFollowAgain" type="button" class="slug-field-follow" :disabled="disabled">{{ view.followLabel }}</button>
    </div>
    <div class="slug-field-helper">
      <p v-if="description" :id="`${id}-description`" class="slug-field-description">{{ description }}</p>
      <p :id="`${id}-error`" class="slug-field-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    </div>
    <p class="slug-field-status" role="status">{{ view.status }}</p>
  </div>
</template>
