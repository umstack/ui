<script setup lang="ts">
import '@umstack/core/css/slider'
import { mergeAriaIds, progressPercent } from '@umstack/core'
import { computed, onMounted, onUnmounted, ref, useId, watchEffect } from 'vue'
import type { SemanticColor, Size } from '@umstack/core/types'

const fieldId = useId()

const model = defineModel<number>()

const props = withDefaults(defineProps<{
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  color?: SemanticColor
  size?: Size
  min?: number
  max?: number
  step?: number
  defaultValue?: number
  label?: string
  showValue?: boolean
  disabled?: boolean
  name?: string
}>(), {
  color: 'default',
  size: 'md',
  min: 0,
  max: 100,
  step: 1,
})

const inputRef = ref<HTMLInputElement | null>(null)
const initial = props.defaultValue ?? model.value ?? props.min

function clamp(v: number): number {
  return Math.min(props.max, Math.max(props.min, v))
}

const resolvedValue = computed(() => clamp(model.value ?? initial))
const pct = computed(() => progressPercent(resolvedValue.value, props.min, props.max))

function sync() {
  const input = inputRef.value
  if (!input) return
  input.defaultValue = String(clamp(initial))
  input.value = String(resolvedValue.value)
}

watchEffect(sync, { flush: 'post' })

let cleanup = () => {}
onMounted(() => {
  sync()
  const form = inputRef.value?.form
  if (!form) return
  let active = true
  // Wait for later listeners, which may cancel, and for the browser's own reset.
  const onReset = (event: Event) => setTimeout(() => {
    if (!active || event.defaultPrevented) return
    model.value = clamp(initial)
    sync()
  })
  form.addEventListener('reset', onReset)
  cleanup = () => { active = false; form.removeEventListener('reset', onReset) }
})
onUnmounted(() => cleanup())

function onInput(event: Event) {
  model.value = Number((event.target as HTMLInputElement).value)
}
</script>

<template>
  <div
    class="slider"
    :data-color="color"
    :data-size="size"
    :data-disabled="disabled ? 'true' : undefined"
  >
    <div v-if="label || showValue" class="slider-label-wrapper">
      <label :for="fieldId" v-if="label" class="slider-label">{{ label }}</label>
      <span v-if="showValue" class="slider-value">{{ resolvedValue }}</span>
    </div>
    <input
      ref="inputRef"
      :id="fieldId"
      :aria-label="ariaLabel"
      :aria-labelledby="ariaLabelledby"
      :aria-describedby="mergeAriaIds(ariaDescribedby)"
      class="slider-input"
      type="range"
      :name="name"
      :min="min"
      :max="max"
      :step="step"
      :value="resolvedValue"
      :disabled="disabled"
      :style="{ '--slider-percent': `${pct}%` }"
      @input="onInput"
    />
  </div>
</template>
