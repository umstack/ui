<script setup lang="ts">
import '@umstack/core/css/radio'
import type { SemanticColor, Size, Orientation } from '@umstack/core/types'
import { computed, onMounted, onUnmounted, provide, useId, useTemplateRef } from 'vue'

const model = defineModel<string>()

const props = withDefaults(defineProps<{
  name?: string
  color?: SemanticColor
  size?: Size
  orientation?: Orientation
  disabled?: boolean
  required?: boolean
}>(), {})

const fallbackName = `radio-group-${useId()}`
const resolvedName = computed(() => props.name ?? fallbackName)

provide('um-radio-group', {
  props,
  model,
  name: resolvedName,
})

const root = useTemplateRef<HTMLDivElement>('root')
const initial = model.value
let cleanup = () => {}
onMounted(() => {
  const form = root.value?.closest('form')
  if (!form) return
  let active = true
  // Wait for later listeners, which may cancel, and for the browser's own reset.
  const reset = (event: Event) => setTimeout(() => {
    if (active && !event.defaultPrevented) model.value = initial
  })
  form.addEventListener('reset', reset)
  cleanup = () => { active = false; form.removeEventListener('reset', reset) }
})
onUnmounted(() => cleanup())
</script>

<template>
  <div
    ref="root"
    class="radio-group"
    role="radiogroup"
    :aria-orientation="orientation ?? 'vertical'"
    :aria-required="required ? 'true' : undefined"
    :data-orientation="orientation"
    :data-disabled="disabled ? 'true' : undefined"
  >
    <slot />
  </div>
</template>
