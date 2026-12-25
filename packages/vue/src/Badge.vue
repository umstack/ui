<script setup lang="ts">
import '@umstack/core/css/badge'
import type { BadgeVariant, SemanticColor, Size, BadgePlacement, BadgeShape } from '@umstack/core/types'
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  content?: string | number
  variant?: BadgeVariant
  color?: SemanticColor
  size?: Size
  placement?: BadgePlacement
  shape?: BadgeShape
  invisible?: boolean
  dot?: boolean
  showOutline?: boolean
  disableAnimation?: boolean
}>(), {
  // Vue turns a boolean that was not passed into false, which would hide the outline.
  showOutline: undefined,
})

const contentStr = computed(() => props.content != null ? String(props.content) : '')
const isOneChar = computed(() => contentStr.value.length === 1)
</script>

<template>
  <div class="badge-wrapper">
    <slot />
    <span
      class="badge"
      :data-variant="variant"
      :data-color="color"
      :data-size="size"
      :data-placement="placement"
      :data-shape="shape"
      :data-invisible="invisible ? 'true' : undefined"
      :data-show-outline="showOutline === false ? 'false' : undefined"
      :data-dot="dot ? '' : undefined"
      :data-one-char="isOneChar && !dot ? '' : undefined"
      :data-disable-animation="disableAnimation ? '' : undefined"
    ><bdi v-if="!dot">{{ contentStr }}</bdi></span>
  </div>
</template>
