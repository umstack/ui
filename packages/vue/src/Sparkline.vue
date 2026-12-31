<script setup lang="ts">
import { computed } from 'vue'
import { sparklineView } from '@umstack/core'
import type { SparklineOptions } from '@umstack/core'
import ChartMarks from './ChartMarks.vue'
import ChartTable from './ChartTable.vue'
import { useI18n } from './i18n.js'
import '@umstack/core/css/chart'

const props = defineProps<SparklineOptions>()
const i18n = useI18n()
const view = computed(() => sparklineView({ ...props, locale: props.locale ?? i18n.value.locale, i18n: props.i18n ?? i18n.value }))
</script>
<template>
  <div class="sparkline">
    <svg class="sparkline-image" role="img" :aria-label="view.imageLabel" :viewBox="view.viewBox" preserveAspectRatio="none">
      <ChartMarks :marks="view.marks" />
    </svg>
    <span v-if="view.empty" class="sparkline-empty" aria-hidden="true">{{ view.empty }}</span>
    <ChartTable v-if="view.table" :label="view.tableLabel" :table="view.table" />
  </div>
</template>
