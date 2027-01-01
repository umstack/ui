<script setup lang="ts">
import { candlestickChartView } from '@umstack/core'
import type { CandlestickChartOptions, ChartExportFormat, ChartZoomViewport } from '@umstack/core'
import ChartShapeFrame from './ChartShapeFrame.vue'
import { useI18n } from './i18n.js'
import '@umstack/core/css/candlestick-chart'

const props = defineProps<CandlestickChartOptions>()
const emit = defineEmits<{ export: [format: ChartExportFormat, filename: string] }>()
const contextI18n = useI18n()
const create = (id: string, width?: number, zoom?: ChartZoomViewport) => {
  const i18n = props.i18n ?? contextI18n.value
  return candlestickChartView({ ...props, i18n, locale: props.locale ?? i18n.locale }, id, width, zoom)
}
</script>
<template>
  <ChartShapeFrame :create="create" @export="(f, n) => emit('export', f, n)" />
</template>
