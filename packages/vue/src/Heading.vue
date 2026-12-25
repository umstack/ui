<script setup lang="ts">
import '@umstack/core/css/typography'
import { computed } from 'vue'
import {
  normalizeHeadingLevel,
  resolveHeadingSize,
  typographyStyle,
  type HeadingOptions,
} from '@umstack/core'

export type HeadingProps = HeadingOptions

const props = withDefaults(defineProps<HeadingProps>(), {
  level: 2,
})

const safeLevel = computed(() => normalizeHeadingLevel(props.level))
const tag = computed(() => `h${safeLevel.value}`)
const resolvedSize = computed(() => resolveHeadingSize(safeLevel.value, props.size))
const style = computed(() => typographyStyle({ clamp: props.clamp }))
const hasClamp = computed(() => style.value['--typography-clamp'] !== undefined)
</script>

<template>
  <component
    :is="tag"
    class="typography-heading"
    :data-size="resolvedSize"
    :data-weight="weight"
    :data-tone="tone && tone !== 'default' ? tone : undefined"
    :data-align="align"
    :data-wrap="wrap"
    :data-truncate="truncate ? '' : undefined"
    :data-clamp="hasClamp ? '' : undefined"
    :style="style"
  >
    <slot />
  </component>
</template>
