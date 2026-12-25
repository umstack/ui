<script setup lang="ts">
import { liveChartView } from '@umstack/core'
import type { ChartZoomViewport, LiveChartOptions } from '@umstack/core'
import ChartShapeFrame from './ChartShapeFrame.vue'
import '@umstack/core/css/live-chart'

const props = withDefaults(defineProps<LiveChartOptions>(), { paused: undefined })
const emit = defineEmits<{
  'update:paused': [paused: boolean]
  pausedChange: [paused: boolean]
  export: [format: 'svg' | 'png' | 'csv', filename: string]
}>()
const create = (id: string, width?: number, zoom?: ChartZoomViewport, previousDomain?: readonly [number, number]) =>
  liveChartView(props, id, width, zoom, previousDomain)
</script>
<template>
  <ChartShapeFrame
    :create="create"
    :paused="props.paused"
    @update:paused="v => emit('update:paused', v)"
    @paused-change="v => emit('pausedChange', v)"
    @export="(f, n) => emit('export', f, n)"
  />
</template>
