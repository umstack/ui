<script setup lang="ts">
import { funnelChartView } from '@umstack/core'
import type { ChartExportFormat, FunnelChartOptions } from '@umstack/core'
import ChartShapeFrame from './ChartShapeFrame.vue'
import '@umstack/core/css/funnel-chart'

const props = withDefaults(defineProps<FunnelChartOptions>(), { showPercentages: true })
const emit = defineEmits<{ export: [format: ChartExportFormat, filename: string] }>()
const create = (id: string, width?: number) => funnelChartView(props, id, width)
</script>
<template>
  <ChartShapeFrame :create="create" @export="(f, n) => emit('export', f, n)" />
</template>
