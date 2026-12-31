<script setup lang="ts">
import { liveChartView } from '@umstack/core'
import type { ChartExportFormat, ChartZoomViewport, LiveChartMemory, LiveChartOptions } from '@umstack/core'
import ChartShapeFrame from './ChartShapeFrame.vue'
import '@umstack/core/css/live-chart'

// Vue reads an absent boolean prop as false, which would take the pause away from the reader.
const props = withDefaults(defineProps<LiveChartOptions>(), { paused: undefined })
const emit = defineEmits<{
  'update:paused': [paused: boolean]
  pausedChange: [paused: boolean]
  export: [format: ChartExportFormat, filename: string]
}>()
const create = (id: string, width?: number, zoom?: ChartZoomViewport, memory?: LiveChartMemory, paused?: boolean) =>
  liveChartView(props, id, width, zoom, memory, paused)
</script>
<template>
  <ChartShapeFrame
    :create="create"
    @update:paused="v => emit('update:paused', v)"
    @paused-change="v => emit('pausedChange', v)"
    @export="(f, n) => emit('export', f, n)"
  />
</template>
