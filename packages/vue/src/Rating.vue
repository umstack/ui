<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectRating, RatingState, syncRating } from '@umstack/core'
import type { RatingProps } from './rating-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/rating'

const STAR_PATH = 'M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z'

const props = defineProps<RatingProps>()
const emit = defineEmits<{
  'update:value': [value: number | null]
  valueChange: [value: number | null]
}>()

const id = `${useId()}-rating`
const rootRef = ref<HTMLFieldSetElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new RatingState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncRating(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectRating(rootRef.value!, state, {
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
    class="rating"
    :aria-label="view.groupLabel"
    :aria-labelledby="view.groupLabelledby"
    :aria-describedby="view.describedBy"
    :data-variant="view.variant"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <legend v-if="label" :id="`${id}-label`" class="rating-label">{{ label }}</legend>
    <div class="rating-row">
      <div class="rating-items">
        <label
          v-for="item in view.items"
          :key="item.value"
          :for="item.id"
          class="rating-item"
          :data-checked="item.checked ? 'true' : undefined"
          :data-filled="item.filled ? 'true' : undefined"
        >
          <input
            :id="item.id"
            type="radio"
            :name="view.inputName"
            :value="item.value"
            class="rating-input"
            :checked="item.checked"
            :disabled="disabled"
            :required="view.required"
            :aria-label="item.label"
          />
          <svg v-if="view.variant === 'star'" class="rating-star-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path :d="STAR_PATH" :fill="item.filled ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.75" />
          </svg>
          <span v-else class="rating-number" aria-hidden="true">{{ item.value }}</span>
        </label>
      </div>
      <button v-if="view.canClear" type="button" class="rating-clear" :disabled="disabled">{{ view.clearLabel }}</button>
    </div>
    <p v-if="description" :id="`${id}-description`" class="rating-description">{{ description }}</p>
    <p :id="`${id}-error`" class="rating-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="rating-status" role="status">{{ view.status }}</p>
  </fieldset>
</template>
