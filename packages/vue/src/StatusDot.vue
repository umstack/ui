<script setup lang="ts">
import { computed } from 'vue'
import { resolveStatusDot } from '@umstack/core'
import type { StatusDotProps } from './small-display-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/status-dot'

const props = withDefaults(defineProps<StatusDotProps>(), {
  size: 'md',
})

const i18n = useI18n()
const view = computed(() => resolveStatusDot({ ...props, i18n: props.i18n ?? i18n.value }))
</script>

<template>
  <span
    class="status-dot"
    :data-status="view.status"
    :data-tone="view.tone"
    :data-shape="view.shape"
    :data-size="size"
    :data-pulse="view.pulse ? '' : undefined"
    :data-disable-animation="disableAnimation ? '' : undefined"
    :role="view.role"
    :aria-live="view.ariaLive"
  >
    <span class="status-dot-indicator" aria-hidden="true" />
    <span class="status-dot-label"><slot>{{ view.label }}</slot></span>
  </span>
</template>
