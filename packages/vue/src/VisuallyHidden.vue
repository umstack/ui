<script setup lang="ts">
import '@umstack/core/css/visually-hidden'
import { computed } from 'vue'
import { normalizeVisuallyHiddenElement, type VisuallyHiddenOptions } from '@umstack/core'

export type VisuallyHiddenProps = VisuallyHiddenOptions

const props = withDefaults(defineProps<VisuallyHiddenProps>(), {
  as: 'span',
})

const tag = computed(() => normalizeVisuallyHiddenElement(props.as))
</script>

<template>
  <component :is="tag" class="visually-hidden" :data-focusable="focusable ? '' : undefined">
    <slot />
  </component>
</template>
