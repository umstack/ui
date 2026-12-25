<script setup lang="ts">
import '@umstack/core/css/typography'
import { computed } from 'vue'
import { normalizeTextElement, typographyStyle, type TextOptions } from '@umstack/core'

export type TextProps = TextOptions

const props = withDefaults(defineProps<TextProps>(), {
  as: 'p',
  size: 'md',
})

const tag = computed(() => normalizeTextElement(props.as))
const style = computed(() => typographyStyle({ clamp: props.clamp }))
const hasClamp = computed(() => style.value['--typography-clamp'] !== undefined)
</script>

<template>
  <component
    :is="tag"
    class="typography-text"
    :data-size="size"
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
