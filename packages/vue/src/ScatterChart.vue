<script setup lang="ts">
import { scatterChartView } from '@umstack/core'
import type { ChartExportFormat, ChartZoomViewport, ScatterChartOptions } from '@umstack/core'
import ChartShapeFrame from './ChartShapeFrame.vue'
import '@umstack/core/css/scatter-chart'

const props = defineProps<ScatterChartOptions>()
const emit = defineEmits<{ export: [format: ChartExportFormat, filename: string] }>()
const create = (id: string, width?: number, zoom?: ChartZoomViewport) => scatterChartView(props, id, width, zoom)
</script>
<template>
  <ChartShapeFrame :create="create" @export="(f, n) => emit('export', f, n)" />
</template>
