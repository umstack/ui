<script setup lang="ts">
import type { TimelineProps } from './layout-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/timeline'

const i18n = useI18n()

defineProps<TimelineProps>()
</script>

<template>
  <ol class="timeline" role="list" :aria-label="label || i18n.t('timeline.label', 'Timeline')">
    <slot />
  </ol>
</template>
