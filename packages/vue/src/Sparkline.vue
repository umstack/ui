<script setup lang="ts">
import { computed } from 'vue'
import { sparklineView } from '@umstack/core'
import type { SparklineOptions } from '@umstack/core'
import ChartMarks from './ChartMarks.vue'
import ChartTable from './ChartTable.vue'
import '@umstack/core/css/chart'

const props = defineProps<SparklineOptions>()
const view = computed(() => sparklineView(props))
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
